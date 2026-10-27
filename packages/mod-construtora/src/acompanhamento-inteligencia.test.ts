import { expect, it } from "vitest";
import { construirAcompanhamento } from "./acompanhamento-inteligencia.ts";
import { type ProjetoPublico, projetarSinais } from "./sinais-publicos.ts";

const agora = new Date("2026-10-26T12:00:00Z");
const projeto = (p: Partial<ProjetoPublico>): ProjetoPublico => ({
  id: "obra",
  fonte: "obrasgov",
  municipios: [{ codigoIbge: "5107958", cidade: "Tangará da Serra" }],
  objeto: "Escola fictícia",
  orgao: "Órgão fictício",
  etapa: "Em execução",
  referencia: null,
  previsao: null,
  valor: null,
  naturezaValor: "Global",
  execucaoPct: 90,
  execucaoEm: "2026-01-01",
  url: "https://obrasgov.gestao.gov.br",
  compraId: null,
  projetoObrasgovId: null,
  ...p,
});
it("prioriza prazo futuro e preserva evidência, sem reativar edital vencido", () => {
  const sinais = projetarSinais(null, () => true, agora);
  sinais.editais = [
    {
      id: "prazo",
      cidade: "Tangará da Serra",
      codigoIbge: "5107958",
      objeto: "Escola",
      orgao: "Órgão",
      modalidade: "Concorrência",
      valorEstimado: null,
      publicadoEm: "2026-10-20",
      encerraEm: "2026-10-28T12:00:00Z",
      url: "https://pncp.gov.br/app/editais/1",
    },
    {
      id: "vencido",
      cidade: "Tangará da Serra",
      codigoIbge: "5107958",
      objeto: "Escola",
      orgao: "Órgão",
      modalidade: "Concorrência",
      valorEstimado: null,
      publicadoEm: "2026-10-20",
      encerraEm: agora.toISOString(),
      url: "https://pncp.gov.br",
    },
  ];
  const r = construirAcompanhamento(sinais, agora);
  expect(r).toHaveLength(1);
  expect(r[0]?.prioridade).toBe("Prazo próximo");
  expect(r[0]?.url).toBe(sinais.editais[0]?.url);
  expect(r[0]?.confirmarAtualidade).toBe(true);
});
it("distingue etapa declarada, execução antiga, vigência e planejamento; não infere atraso", () => {
  const sinais = projetarSinais(null, () => true, agora);
  sinais.projetos = [
    projeto({ id: "parada", etapa: "Paralisada", execucaoPct: 100 }),
    projeto({ id: "antiga" }),
    projeto({ id: "contrato", fonte: "contratos", previsao: "2026-10-20" }),
    projeto({ id: "planejamento", fonte: "pca", previsao: "2026-12-01" }),
    projeto({ id: "passado", fonte: "pca", previsao: "2026-01-01" }),
    projeto({ id: "concluida", etapa: "Concluída" }),
  ];
  const r = construirAcompanhamento(sinais, agora);
  expect(r.map((x) => x.tipo).sort()).toEqual(["etapa", "execucao", "planejamento", "vigencia"]);
  expect(r.every((x) => x.confirmarAtualidade)).toBe(true);
  expect(r.find((x) => x.tipo === "vigencia")?.acao).toContain("aditivos");
  expect(JSON.stringify(r)).not.toMatch(/obra atrasada|receita garantida/);
});
it("execução recente e planejamento além de 180 dias não entram; janela usa data de Cuiabá", () => {
  const sinais = projetarSinais(null, () => true, agora);
  sinais.projetos = [
    projeto({ execucaoEm: "2026-10-25", observadoEm: agora.toISOString() }),
    projeto({ id: "futuro", fonte: "pca", previsao: "2027-12-01" }),
    projeto({ id: "hoje", fonte: "pca", previsao: "2026-10-25" }),
  ];
  const r = construirAcompanhamento(sinais, new Date("2026-10-26T02:00:00Z"));
  expect(r.map((x) => x.registroId)).toEqual(["hoje"]);
});
