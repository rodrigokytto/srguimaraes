import { describe, expect, it } from "vitest";
import { analisarImobiliaria, calcularCapacidade, valorFinanciavel } from "./analise-imobiliaria.ts";
import { calcularIndicadores, parcelaPrice, sac, taxaMensal, type ValoresDossie } from "./calculos.ts";
import type { Consulta, Participante } from "./servico.ts";

const TIT = "00000000-0000-4000-8000-0000000000a1";
const FIA = "00000000-0000-4000-8000-0000000000a2";
const valores = (v: Partial<ValoresDossie> = {}): ValoresDossie => ({
  valorBemCentavos: 40_000_000,
  entradaCentavos: 10_000_000,
  prazoMeses: 360,
  taxaAnualPercent: 11,
  sistema: "SAC",
  aluguelCentavos: 0,
  compromissosMensaisCentavos: 0,
  ...v,
});
const titular = (renda: number): Participante => ({
  pessoaId: TIT,
  papel: "titular",
  rendaMensalCentavos: renda,
  tipoRenda: "formal",
});
let n = 0;
const consulta = (tipo: Consulta["tipo"], pessoaId: string, resumo: Consulta["resumo"]): Consulta => ({
  id: `c${++n}`,
  tipo,
  pessoaId,
  situacao: "realizada",
  fonte: `Fonte ${tipo}`,
  resumo,
  por: "analista",
  em: `2026-11-14T12:00:${String(n).padStart(2, "0")}Z`,
});

describe("análise imobiliária", () => {
  it("valor financiável inverte a parcela inicial do SAC e da Price", () => {
    const i = taxaMensal(11);
    expect(sac(valorFinanciavel(500_000, 360, 11, "SAC"), 360, i).primeira).toBeCloseTo(500_000, 0);
    expect(parcelaPrice(valorFinanciavel(500_000, 360, 11, "PRICE"), 360, i)).toBeCloseTo(500_000, 0);
    expect(valorFinanciavel(1000, 10, 0, "PRICE")).toBe(10_000);
  });

  it("sem consultas, só os fatores com dado no dossiê contam e a faixa é dados insuficientes", () => {
    const op = "financiamento_imobiliario";
    const ind = calcularIndicadores(op, valores(), [titular(1_500_000)]);
    const a = analisarImobiliaria(op, valores(), [titular(1_500_000)], [], ind);
    expect(a.fatores.filter((f) => f.situacao === "avaliado").map((f) => f.id)).toEqual(["capacidade", "garantia"]);
    expect(a.fatores.find((f) => f.id === "identidade")).toMatchObject({
      pontos: 0,
      situacao: "nao_consultado",
      fonte: null,
    });
    expect(a.faixa).toBe("dados_insuficientes");
    expect(a.cobertura).toBe(0.4);
    expect(a.aviso).toContain("decisão é da mesa");
  });

  it("com Receita, PEP, vínculo e histórico bons, nota alta e cada fator com fonte e data", () => {
    const op = "financiamento_imobiliario";
    const ps = [titular(1_500_000)];
    const ind = calcularIndicadores(op, valores(), ps);
    const cs = [
      consulta("cadastro_receita", TIT, { encontrado: true, regular: true, nomeConfere: true, situacao: "Regular" }),
      consulta("pep_sancoes", TIT, { pep: false, sancoesVigentes: 0, sancoesHistoricas: 0 }),
      consulta("vinculo_empregaticio", TIT, { tempoVinculoMeses: 48, rendaMensalCentavos: 1_500_000 }),
      consulta("historico_locacao", TIT, {
        possuiHistorico: true,
        competencias: 24,
        emDia: 24,
        atraso1a30: 0,
        atrasoMais30: 0,
        emAberto: 0,
      }),
    ];
    const a = analisarImobiliaria(op, valores(), ps, cs, ind);
    expect(a.cobertura).toBe(1);
    expect(a.faixa).toMatch(/^[AB]$/);
    expect(a.restricoes).toEqual([]);
    expect(a.fatores.find((f) => f.id === "identidade")).toMatchObject({
      pontos: 150,
      fonte: "Fonte cadastro_receita",
    });
    expect(a.fatores.every((f) => f.motivo.length > 10)).toBe(true);
  });

  it("CPF irregular e sanção vigente viram restrições; PEP vira alerta sem tirar pontos", () => {
    const op = "financiamento_imobiliario";
    const ps = [titular(1_500_000)];
    const ind = calcularIndicadores(op, valores(), ps);
    const a = analisarImobiliaria(
      op,
      valores(),
      ps,
      [
        consulta("cadastro_receita", TIT, { encontrado: true, regular: false, situacao: "Suspensa" }),
        consulta("pep_sancoes", TIT, {
          pep: true,
          pepFuncao: "Vereador",
          sancoesVigentes: 1,
          sancoesCadastros: "CEIS: Impedimento",
        }),
      ],
      ind,
    );
    expect(a.restricoes).toHaveLength(2);
    expect(a.restricoes[0]).toContain("Suspensa");
    expect(a.pep).toBe(true);
    expect(a.alertas.some((x) => x.includes("exposta politicamente"))).toBe(true);
  });

  it("vale a consulta mais recente e renda declarada acima da do RH gera alerta", () => {
    const op = "financiamento_imobiliario";
    const ps = [titular(2_000_000)];
    const ind = calcularIndicadores(op, valores(), ps);
    const a = analisarImobiliaria(
      op,
      valores(),
      ps,
      [
        consulta("cadastro_receita", TIT, { encontrado: true, regular: false, situacao: "Pendente de regularização" }),
        consulta("cadastro_receita", TIT, { encontrado: true, regular: true, nomeConfere: true }),
        consulta("vinculo_empregaticio", TIT, { tempoVinculoMeses: 30, rendaMensalCentavos: 1_000_000 }),
      ],
      ind,
    );
    expect(a.restricoes).toEqual([]);
    expect(a.alertas.some((x) => x.includes("acima do salário no RH"))).toBe(true);
    expect(a.fatores.find((f) => f.id === "estabilidade")!.pontos).toBe(60);
  });

  it("capacidade respeita comprometimento e LTV da política", () => {
    const op = "financiamento_imobiliario";
    const v = valores({ compromissosMensaisCentavos: 100_000 });
    const ind = calcularIndicadores(op, v, [titular(1_000_000)]);
    const c = calcularCapacidade(op, v, ind);
    expect(c.parcelaMaximaCentavos).toBe(200_000); // 30% de 10 mil menos 1 mil de dívidas
    expect(c.valorMaximoBemCentavos).toBeLessThanOrEqual(10_000_000 / 0.2 + 1);
    expect(c.folgaMensalCentavos).toBe(200_000 - ind.parcelaInicialCentavos);
  });

  it("locação: aluguel máximo, fiador e garantia sugerida dentro da Lei do Inquilinato", () => {
    const op = "locacao_fiador";
    const v = valores({ aluguelCentavos: 300_000, prazoMeses: 30 });
    const ps: Participante[] = [
      titular(1_200_000),
      { pessoaId: FIA, papel: "fiador", rendaMensalCentavos: 2_000_000, tipoRenda: "formal" },
    ];
    const ind = calcularIndicadores(op, v, ps);
    const a = analisarImobiliaria(op, v, ps, [], ind);
    expect(a.capacidade.aluguelMaximoCentavos).toBe(400_000);
    expect(a.fatores.find((f) => f.id === "garantia")!.pontos).toBe(150);
    expect(a.garantiaSugerida).toContain("art. 38");
    const sem = analisarImobiliaria(
      op,
      valores({ aluguelCentavos: 800_000 }),
      [titular(1_200_000)],
      [],
      calcularIndicadores(op, valores({ aluguelCentavos: 800_000 }), [titular(1_200_000)]),
    );
    expect(sem.garantiaSugerida).toContain("título de capitalização");
    expect(sem.alertas.some((x) => x.includes("vezes o aluguel"))).toBe(true);
  });
});

describe("diligências complementares na análise", () => {
  const op = "financiamento_imobiliario";
  const ind = calcularIndicadores(op, valores(), [titular(1_500_000)]);
  it("lista da ONU e óbito viram restrição; processos, certidões e dívida ativa viram alerta", () => {
    const a = analisarImobiliaria(
      op,
      valores(),
      [titular(1_500_000)],
      [
        consulta("sancoes_onu", TIT, { correspondencias: 1, correspondenciaForte: true, referenciasOnu: "QDi.900" }),
        consulta("obito", TIT, { obitoConsta: true }),
        consulta("processos_judiciais", TIT, { despejosComoReu: 1, execucoesComoReu: 2 }),
        consulta("certidao_trabalhista", TIT, { debitoTrabalhista: true }),
        consulta("cnd_estadual", TIT, { debitoEstadual: true, ufCertidao: "MT" }),
        consulta("divida_ativa_uniao", TIT, { dividaAtivaEmCobranca: 1 }),
      ],
      ind,
    );
    expect(a.restricoes.some((r) => r.includes("sanções da ONU") && r.includes("QDi.900"))).toBe(true);
    expect(a.restricoes.some((r) => r.includes("óbito"))).toBe(true);
    expect(a.alertas.join(" ")).toMatch(/despejo.*execução|execução.*despejo/s);
    expect(a.alertas.join(" ")).toContain("CNDT");
    expect(a.alertas.join(" ")).toContain("MT");
    expect(a.alertas.join(" ")).toContain("dívida ativa");
  });

  it("diligência limpa não cria restrição nem alerta", () => {
    const a = analisarImobiliaria(
      op,
      valores(),
      [titular(1_500_000)],
      [
        consulta("sancoes_onu", TIT, { correspondencias: 0, correspondenciaForte: false }),
        consulta("obito", TIT, { obitoConsta: false }),
        consulta("processos_judiciais", TIT, { despejosComoReu: 0, execucoesComoReu: 0 }),
      ],
      ind,
    );
    expect(a.restricoes).toEqual([]);
    expect(a.alertas).toEqual([]);
  });
});
