import { describe, expect, it } from "vitest";
import { montarGrafoRelacionamento } from "./grafo-relacionamento.ts";
import type { Consentimento360, Evento360, RegistroFonte, Vinculo360 } from "./tipos.ts";

const T = "00000000-0000-4000-8000-0000000000aa";
const AGORA = new Date("2026-11-16T12:00:00Z");
const reg = (id: string, empresaId: string, empresaNome: string, extra: Partial<RegistroFonte> = {}) =>
  ({
    id,
    tenantId: "t",
    pessoaId: "p1",
    empresaId,
    empresaTipo: "imobiliaria",
    empresaNome,
    sistema: "crm_casanova",
    idExterno: id,
    tipo: "PF",
    nome: "Pessoa Fictícia",
    nomeNormalizado: "PESSOA FICTICIA",
    chaveFonetica: "",
    chaveBloco: "",
    documento: null,
    nascimento: null,
    emails: [],
    telefones: [],
    endereco: null,
    anonimizadoEm: null,
    ...extra,
  }) as unknown as RegistroFonte;
const ev = (id: string, registroId: string, empresaId: string, x: Partial<Evento360>): Evento360 => ({
  id,
  tenantId: "t",
  registroId,
  empresaId,
  tipo: "atendimento",
  ocorridoEm: "2026-10-01T10:00:00Z",
  valorCentavos: null,
  canal: null,
  referencia: null,
  resumo: null,
  chave: null,
  recebidoEm: "2026-10-01T10:00:00Z",
  ...x,
});

function montar(completo: boolean, extra: { registros?: RegistroFonte[]; eventos?: Evento360[] } = {}) {
  const registros = extra.registros ?? [
    reg("r1", "e1", "Casa Nova Imóveis", { telefones: ["+5565999990001"], emails: ["pessoa@exemplo.com"] }),
    reg("r2", "e2", "Ótica do Grupo", { telefones: ["+5565999990001"] }),
  ];
  const vinculos: Vinculo360[] = [
    { id: "v1", tenantId: "t", registroId: "r1", empresaId: "e1", papel: "locatario", desde: "2024-01-01", ate: null },
  ];
  const consentimentos: Consentimento360[] = [
    {
      id: "k1",
      tenantId: "t",
      registroId: "r1",
      empresaId: "e1",
      finalidade: "atendimento",
      situacao: "concedido",
      baseLegal: "consentimento",
      canal: "site",
      autor: "equipe",
      em: "2026-01-01T00:00:00Z",
    },
    {
      id: "k2",
      tenantId: "t",
      registroId: "r2",
      empresaId: "e2",
      finalidade: "atendimento",
      situacao: "concedido",
      baseLegal: "consentimento",
      canal: "loja",
      autor: "equipe",
      em: "2026-01-01T00:00:00Z",
    },
  ];
  const eventos = extra.eventos ?? [
    ev("x1", "r1", "e1", { tipo: "visita", referencia: "CA2648", ocorridoEm: "2026-10-02T10:00:00Z" }),
    ev("x2", "r2", "e2", { tipo: "compra", valorCentavos: 45_000 }),
    ev("x3", "r2", "e2", { tipo: "compra", valorCentavos: 15_000, ocorridoEm: "2026-11-01T10:00:00Z" }),
    ev("x4", "r1", "e1", { tipo: "contato_recebido", canal: "instagram_direct" }),
  ];
  return montarGrafoRelacionamento({
    titularId: T,
    titularNome: "Pessoa Fictícia",
    registros,
    eventos,
    vinculos,
    consentimentos,
    completo,
    agora: AGORA,
  });
}

describe("Grafo de relacionamento do Cliente 360", () => {
  it("liga empresas com papel, imóvel visitado, compras somadas, canal social próprio e consentimentos", () => {
    const g = montar(true);
    const rotulo = (tipo: string) => g.nos.filter((n) => n.tipo === tipo).map((n) => n.rotulo);
    expect(rotulo("empresa_grupo").sort()).toEqual(["Casa Nova Imóveis", "Ótica do Grupo"]);
    expect(g.ligacoes.find((l) => l.para === "e:e1")?.rotulo).toBe("locatário");
    expect(rotulo("imovel")).toEqual(["Imóvel CA2648"]);
    expect(rotulo("compras")[0]).toMatch(/^2 compra\(s\) · R\$\s?600,00$/);
    expect(rotulo("canal_social")).toEqual(["Instagram: 1 interação(ões)"]);
    expect(g.nos.find((n) => n.id === "k:atendimento")?.tom).toBe("ok");
    expect(g.ligacoes.every((l) => l.fonte && l.baseLegal)).toBe(true);
  });

  it("mesmo telefone em duas empresas vira um nó com duas origens; sem permissão, contato mascarado", () => {
    const g = montar(false);
    const tel = g.nos.filter((n) => n.tipo === "contato" && n.detalhe === "telefone");
    expect(tel).toHaveLength(1);
    expect(tel[0]?.rotulo).not.toContain("99990001");
    expect(g.ligacoes.filter((l) => l.para === tel[0]?.id)).toHaveLength(2);
    expect(JSON.stringify(g)).not.toContain("pessoa@exemplo.com");
    expect(JSON.stringify(g)).not.toContain("5565999990001");
    expect(g.avisos[0]).toContain("mascarados");
  });

  it("cadastro anonimizado não entra", () => {
    const g = montar(true, {
      registros: [
        reg("r9", "e9", "Empresa X", { telefones: ["+5565999990009"], anonimizadoEm: "2026-01-01" } as never),
      ],
      eventos: [],
    });
    expect(g.nos.filter((n) => n.tipo === "empresa_grupo" || n.tipo === "contato")).toHaveLength(0);
  });
});
