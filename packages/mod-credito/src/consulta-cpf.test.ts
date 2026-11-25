import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { CATALOGO_FONTES, criarModuloCredito, type FonteConsulta, TIPOS_CONSULTA } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000021";

function montar(consentiu: boolean, fontes: FonteConsulta[]) {
  const servicos = new RegistroServicos();
  const consent: ServicoConsentimentos = { possuiBase: async () => consentiu };
  servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, consent);
  const m = criarModuloCredito({
    repositorio: new RegistrosMemoria(),
    fontes,
    agora: () => new Date("2026-11-25T12:00:00Z"),
  });
  const ctx: ContextoPlataforma = {
    tenantId: T,
    usuarioId: "analista",
    permissoes: new Set(["credito.ler", "credito.analisar"]),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos,
  };
  return m.router.createCaller(ctx);
}
const fonte = (tipo: FonteConsulta["tipo"], resumo: Record<string, string | number | boolean>): FonteConsulta => ({
  tipo,
  nome: `Fonte ${tipo}`,
  consultar: async () => ({ resumo }),
});

describe("Consulta CPF pelo dossiê", () => {
  it("o catálogo cobre todos os tipos de consulta", () => {
    expect(new Set(CATALOGO_FONTES.map((c) => c.tipo))).toEqual(new Set(TIPOS_CONSULTA));
  });

  it("abre dossiê de consulta, reaproveita na segunda vez e roda só as fontes ligadas", async () => {
    const api = montar(true, [fonte("pep_sancoes", { pep: false }), fonte("sancoes_onu", { correspondencias: 0 })]);
    const a = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    const b = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    expect(a.novo).toBe(true);
    expect(b).toMatchObject({ dossieId: a.dossieId, novo: false });
    const r = await api.consultaCpf.consultarTodas({ id: a.dossieId, pessoaId: P });
    expect(r.map((c) => [c.tipo, c.situacao])).toEqual([
      ["pep_sancoes", "realizada"],
      ["sancoes_onu", "realizada"],
    ]);
    const s = await api.consultaCpf.situacao({ pessoaId: P });
    expect(s.consentimentoAnaliseCredito).toBe(true);
    expect(s.dossies).toHaveLength(1);
    expect(s.fontes.find((f) => f.tipo === "processos_judiciais")).toMatchObject({ ligada: false });
  });

  it("sem consentimento, nenhuma fonte é chamada e a consulta fica bloqueada (nunca 'nada consta')", async () => {
    let chamou = false;
    const api = montar(false, [
      {
        tipo: "obito",
        nome: "Óbito",
        consultar: async () => {
          chamou = true;
          return { resumo: { obitoConsta: false } };
        },
      },
    ]);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "financiamento_imobiliario" });
    const r = await api.consultaCpf.consultarTodas({ id: dossieId, pessoaId: P, tipos: ["obito", "biro"] });
    expect(chamou).toBe(false);
    expect(r.map((c) => c.situacao)).toEqual(["bloqueada_sem_consentimento", "bloqueada_sem_consentimento"]);
    expect(r.every((c) => c.resumo === null)).toBe(true);
  });

  it("fonte desligada aparece como desconectada", async () => {
    const api = montar(true, []);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "financiamento_imobiliario" });
    const [c] = await api.consultaCpf.consultarTodas({ id: dossieId, pessoaId: P, tipos: ["processos_judiciais"] });
    expect(c).toMatchObject({ situacao: "bloqueada_fonte_desconectada", resumo: null });
  });

  it("painel de fontes mostra ligada e uso no mês", async () => {
    const api = montar(true, [fonte("pep_sancoes", { pep: false })]);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    await api.consultaCpf.consultarTodas({ id: dossieId, pessoaId: P });
    const cat = await api.fontes.catalogo();
    expect(cat.find((f) => f.tipo === "pep_sancoes")).toMatchObject({ ligada: true, usoNoMes: { realizadas: 1 } });
    expect(cat.find((f) => f.tipo === "biro")).toMatchObject({ ligada: false });
  });
});

describe("ferramenta de agente da equipe", () => {
  it("diligência do dossiê: situação por fonte, o que falta e restrições, sem consultar nem expor dado pessoal", async () => {
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, { possuiBase: async () => true } satisfies ServicoConsentimentos);
    let chamadas = 0;
    const m = criarModuloCredito({
      repositorio: new RegistrosMemoria(),
      fontes: [
        {
          tipo: "sancoes_onu",
          nome: "ONU",
          consultar: async () => {
            chamadas++;
            return { resumo: { correspondencias: 1, correspondenciaForte: true, referenciasOnu: "QDi.900" } };
          },
        },
        { tipo: "obito", nome: "Óbito", consultar: async () => ({ resumo: { obitoConsta: false } }) },
      ],
      agora: () => new Date("2026-11-25T12:00:00Z"),
    });
    const ctx: ContextoPlataforma = {
      tenantId: T,
      usuarioId: "analista",
      permissoes: new Set(["credito.ler", "credito.analisar"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos,
    };
    const api = m.router.createCaller(ctx);
    const d = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    await api.consultaCpf.consultarTodas({ id: d.dossieId, pessoaId: P, tipos: ["sancoes_onu"] });
    const f = m.modulo.ferramentas?.find((x) => x.nome === "credito_diligencia_dossie");
    const r = (await f?.executar({ ...ctx, tenantId: T }, { numero: d.numero })) as {
      restricoes: string[];
      participantes: { fontes: { fonte: string; situacao: string }[]; faltam: { fonte: string }[] }[];
    };
    expect(chamadas).toBe(1);
    expect(r.restricoes.join(" ")).toContain("ONU");
    expect(r.participantes[0]?.faltam.map((x) => x.fonte)).toEqual(["Óbito"]);
    expect(JSON.stringify(r)).not.toContain(P);
    await expect(
      f?.executar({ ...ctx, tenantId: T, permissoes: new Set(["credito.ler"]) }, { numero: d.numero }),
    ).rejects.toThrow("credito.analisar");
  });
});

describe("SCR pelo Registrato", () => {
  const entrada = {
    dataBase: "2026-10",
    aVencerCentavos: 12_000_000,
    vencidoCentavos: 0,
    prejuizoCentavos: 0,
    limiteCentavos: 1_500_000,
    instituicoes: 3,
    codigoAutenticidade: "ABC-123",
    autenticidadeConferida: true,
  };
  it("registra só os totais, com a origem e a trilha", async () => {
    const api = montar(true, []);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    const c = await api.consultaCpf.registrarScr({ id: dossieId, pessoaId: P, ...entrada });
    expect(c).toMatchObject({
      tipo: "scr",
      situacao: "realizada",
      resumo: { origem: "registrato_entregue_pela_pessoa", endividamentoCentavos: 12_000_000, instituicoes: 3 },
    });
  });
  it("sem consentimento, não registra", async () => {
    const api = montar(false, []);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    await expect(api.consultaCpf.registrarScr({ id: dossieId, pessoaId: P, ...entrada })).rejects.toThrow(
      "consentimento",
    );
  });
  it("recusa data-base fora do formato", async () => {
    const api = montar(true, []);
    const { dossieId } = await api.consultaCpf.abrir({ pessoaId: P, operacao: "locacao_fiador" });
    await expect(
      api.consultaCpf.registrarScr({ id: dossieId, pessoaId: P, ...entrada, dataBase: "10/2026" }),
    ).rejects.toThrow();
  });
});
