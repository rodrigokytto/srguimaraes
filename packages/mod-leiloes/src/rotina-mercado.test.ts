import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import type { AnuncioComparavel, ParametrosComparativo } from "./comparativo.ts";
import {
  analisarDia,
  montarAlerta,
  montarResumo,
  type Notificador,
  RotinaMercado,
  sentinelaFontes,
} from "./rotina-mercado.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
let n = 0;
const anuncio = (agora: Date, p: Partial<AnuncioComparavel> = {}): AnuncioComparavel => ({
  id: `a${++n}`,
  fonte: "kcf",
  referencia: `r${n}`,
  titulo: `Casa ${n}`,
  url: `https://www.exemplo.com.br/imovel/${n}`,
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  tipo: "casa",
  operacao: "venda",
  preco: 400_000,
  area: 100,
  baseArea: "construida",
  observadoEm: agora.toISOString(),
  ...p,
});
const parametros = (agora: Date): ParametrosComparativo => ({
  agora,
  taxaAa: 11.5,
  taxaReferencia: "09/2026",
  custoM2: 2137,
  custoM2Referencia: "09/2026",
});

describe("sentinela das fontes", () => {
  it("aponta falha, ausência de coleta e queda de volume contra a mediana dos últimos dias", () => {
    const ex = (fonte: string, dia: string, recebidos: number, estado: "concluida" | "falha" = "concluida") => ({
      fonte,
      dia,
      estado,
      recebidos,
      detalhe: estado === "falha" ? "Estrutura pública mudou." : null,
    });
    const alertas = sentinelaFontes({
      dia: "2026-10-23",
      fontes: ["kcf", "olx", "denilson"],
      execucoes: [
        ex("kcf", "2026-10-20", 100),
        ex("kcf", "2026-10-21", 110),
        ex("kcf", "2026-10-22", 105),
        ex("kcf", "2026-10-23", 30),
        ex("olx", "2026-10-23", 0, "falha"),
      ],
    });
    expect(alertas.map((a) => [a.fonte, a.tipo])).toEqual([
      ["kcf", "queda_volume"],
      ["olx", "falha"],
      ["denilson", "sem_coleta"],
    ]);
    expect(alertas[1]!.texto).toMatch(/Estrutura pública mudou/);
  });
  it("fonte em rodízio aceita a coleta de ontem e só acusa falta depois disso", () => {
    const ex = (dia: string) => ({ fonte: "golin", dia, estado: "concluida" as const, recebidos: 20, detalhe: null });
    expect(
      sentinelaFontes({ dia: "2026-10-23", fontes: ["golin"], execucoes: [ex("2026-10-22")], rotativas: ["golin"] }),
    ).toEqual([]);
    expect(sentinelaFontes({ dia: "2026-10-23", fontes: ["golin"], execucoes: [ex("2026-10-22")] })[0]?.tipo).toBe(
      "sem_coleta",
    );
    expect(
      sentinelaFontes({ dia: "2026-10-23", fontes: ["golin"], execucoes: [ex("2026-10-21")], rotativas: ["golin"] })[0]
        ?.texto,
    ).toMatch(/24 a 48 h/);
  });
});

describe("analista de mercado", () => {
  const agora = new Date("2026-10-23T11:00:00Z");
  const mercado = [
    anuncio(agora, { preco: 380_000 }),
    anuncio(agora, { preco: 400_000, primeiraVezEm: agora.toISOString() }),
    anuncio(agora, {
      preco: 420_000,
      historico: [
        { em: "2026-10-01T10:00:00Z", preco: 450_000 },
        { em: "2026-10-23T10:00:00Z", preco: 420_000 },
      ],
    }),
  ];
  const nosso = anuncio(agora, { id: "imovel-1", fonte: "acervo", titulo: "CA2615", preco: 520_000 });
  it.each(["2026-10-20", "2026-10-21"])(
    "interrupção depois de %s reinicia os dias seguidos e não propõe ajuste",
    (diaAnterior) => {
      const entrada = {
        dia: "2026-10-23",
        agora,
        nossos: [nosso],
        mercado,
        anterior: null,
        parametros: parametros(agora),
        tarefasAbertas: [],
      };
      const inicial = analisarDia(entrada);
      const resultado = analisarDia({
        ...entrada,
        anterior: {
          ...inicial.snapshot,
          dia: diaAnterior,
          unidades: [{ ...inicial.snapshot.unidades[0]!, diasAcima: 6 }],
        },
      });
      expect(resultado.snapshot.unidades[0]?.diasAcima).toBe(1);
      expect(resultado.tarefas).toHaveLength(0);
    },
  );
  it("conta dias acima da faixa, registra a mudança e só cria tarefa depois de 7 dias e 15%", () => {
    const d1 = analisarDia({
      dia: "2026-10-23",
      agora,
      nossos: [nosso],
      mercado,
      anterior: null,
      parametros: parametros(agora),
      tarefasAbertas: [],
    });
    expect(d1.snapshot.unidades[0]).toMatchObject({ posicao: "acima", diasAcima: 1, diferencaMedianaPct: 30 });
    expect(d1.snapshot.mercado).toMatchObject({ novosHoje: 1, quedasHoje: 1 });
    expect(d1.tarefas).toHaveLength(0);
    // Ontem estava dentro: hoje vira mudança "saiu da faixa".
    const d2 = analisarDia({
      dia: "2026-10-23",
      agora,
      nossos: [nosso],
      mercado,
      anterior: {
        ...d1.snapshot,
        dia: "2026-10-22",
        unidades: [{ ...d1.snapshot.unidades[0]!, posicao: "dentro", diasAcima: 0 }],
      },
      parametros: parametros(agora),
      tarefasAbertas: [],
    });
    expect(d2.mudancas.map((m) => m.texto).join(" ")).toMatch(/CA2615 saiu da faixa/);
    // Sexto dia seguido acima → hoje é o sétimo: tarefa com preço sugerido no teto da faixa.
    const d7 = analisarDia({
      dia: "2026-10-23",
      agora,
      nossos: [nosso],
      mercado,
      anterior: { ...d1.snapshot, dia: "2026-10-22", unidades: [{ ...d1.snapshot.unidades[0]!, diasAcima: 6 }] },
      parametros: parametros(agora),
      tarefasAbertas: [],
    });
    expect(d7.tarefas).toHaveLength(1);
    expect(d7.tarefas[0]).toMatchObject({
      estado: "pendente",
      diasAcima: 7,
      precoAtual: 520_000,
      precoSugerido: 410_000,
    });
    expect(d7.tarefas[0]!.justificativa).toMatch(/o corretor confere/);
    // Com tarefa pendente igual, não duplica.
    const dup = analisarDia({
      dia: "2026-10-23",
      agora,
      nossos: [nosso],
      mercado,
      anterior: { ...d1.snapshot, dia: "2026-10-22", unidades: [{ ...d1.snapshot.unidades[0]!, diasAcima: 6 }] },
      parametros: parametros(agora),
      tarefasAbertas: d7.tarefas,
    });
    expect(dup.tarefas).toHaveLength(0);
  });
  it("templates próprios: WhatsApp curto e e-mail com escape e sem dado pessoal", () => {
    const d = analisarDia({
      dia: "2026-10-23",
      agora,
      nossos: [{ ...nosso, titulo: "CA<2615>" }],
      mercado,
      anterior: null,
      parametros: parametros(agora),
      tarefasAbertas: [],
    });
    const m = montarResumo({
      dia: "2026-10-23",
      snapshot: d.snapshot,
      mudancas: [{ nivel: "atencao", texto: "CA<2615> saiu da faixa" }],
      alertas: [],
      tarefasPendentes: [],
      linkBase: "https://nossaguimaraes.kytto.com.br/",
    });
    expect(m.chave).toBe("resumo:2026-10-23");
    expect(m.texto).toMatch(/^\*Radar de mercado · 23\/10\/2026\*/);
    expect(m.texto).toMatch(/https:\/\/nossaguimaraes\.kytto\.com\.br\/plataforma\/mercado/);
    expect(m.texto.length).toBeLessThan(1500);
    expect(m.html).toContain("CA&lt;2615&gt;");
    expect(m.html).not.toContain("CA<2615>");
    const a = montarAlerta({
      dia: "2026-10-23",
      alertas: [{ fonte: "olx", tipo: "falha", texto: "olx: falhou." }],
      linkBase: "https://x.com.br",
    });
    expect(a.chave).toBe("alerta:2026-10-23:olx-falha");
  });
});

describe("rotina com persistência e envio idempotente", () => {
  it("envia resumo e alerta uma vez por dia, guarda tarefas e permite decidir uma vez", async () => {
    let agora = new Date("2026-10-23T11:00:00Z");
    const enviar = vi.fn<Notificador["enviar"]>().mockResolvedValue([{ canal: "email", ok: true, detalhe: "enviado" }]);
    const rotina = new RotinaMercado({
      repositorio: new RegistrosMemoria(),
      agora: () => agora,
      notificador: { canais: () => ["email", "whatsapp"], enviar },
    });
    const base = {
      tenant: T,
      empresa: E,
      fontes: ["kcf"],
      execucoes: [{ fonte: "kcf", dia: "2026-10-22", estado: "falha" as const, recebidos: 0, detalhe: null }],
      nossos: [anuncio(agora, { id: "imovel-1", fonte: "acervo", titulo: "CA2615", preco: 520_000 })],
      mercado: [
        anuncio(agora, { preco: 380_000 }),
        anuncio(agora, { preco: 400_000 }),
        anuncio(agora, { preco: 420_000 }),
      ],
      parametros: parametros(agora),
      linkBase: "https://nossaguimaraes.kytto.com.br",
    };
    const r1 = await rotina.executar(base);
    expect(r1.alertas.map((a) => a.tipo)).toEqual(["sem_coleta"]);
    expect(enviar).toHaveBeenCalledTimes(2); // alerta + resumo
    await rotina.executar(base);
    expect(enviar).toHaveBeenCalledTimes(2); // mesmo dia: não reenvia
    // Sete dias seguidos acima da faixa geram a tarefa.
    for (let i = 1; i <= 6; i++) {
      agora = new Date(Date.parse("2026-10-23T11:00:00Z") + i * 86_400_000);
      const mercadoHoje = base.mercado.map((a) => ({ ...a, observadoEm: agora.toISOString() }));
      await rotina.executar({ ...base, mercado: mercadoHoje, parametros: parametros(agora) });
    }
    const tarefas = await rotina.tarefas(T, E);
    expect(tarefas).toHaveLength(1);
    const t = await rotina.decidir(T, E, tarefas[0]!.id, "aprovada", "gestor", "Ajustar no portal.");
    expect(t).toMatchObject({ estado: "aprovada", decididaPor: "gestor" });
    await expect(rotina.decidir(T, E, tarefas[0]!.id, "recusada", "outro")).rejects.toThrow(/já decidida/);
    expect((await rotina.ultimoResumo(T, E))?.dia).toBe("2026-10-29");
    // Outra empresa não vê nada.
    expect(await rotina.tarefas(T, "00000000-0000-4000-8000-000000000099")).toEqual([]);
  });
  it("sem notificador configurado, roda a análise e não tenta enviar", async () => {
    const agora = new Date("2026-10-23T11:00:00Z");
    const rotina = new RotinaMercado({ repositorio: new RegistrosMemoria(), agora: () => agora });
    const r = await rotina.executar({
      tenant: T,
      empresa: E,
      fontes: [],
      execucoes: [],
      nossos: [],
      mercado: [],
      parametros: parametros(agora),
      linkBase: "https://x.com.br",
    });
    expect(r.envios).toEqual([]);
    expect(r.resumo.texto).toMatch(/Radar de mercado/);
  });
});
