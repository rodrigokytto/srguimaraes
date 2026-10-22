import { describe, expect, it } from "vitest";
import { avaliar, ErroRegra, pertence, validarRegra } from "./jsonlogic.ts";
import { encontrarDadoSaude, mascararDocumento, mascararEmail, mascararNascimento, mascararTelefone } from "./lgpd.ts";
import {
  calcularScores,
  type DadosPessoa,
  efetivosPorEmpresa,
  permissaoUso,
  propensaoRecompraOtica,
  proximasAcoes,
  rfm,
} from "./scores.ts";
import type { Consentimento360, Evento360, RegistroFonte } from "./tipos.ts";

describe("JsonLogic", () => {
  const dados = { empresas: ["otica", "imobiliaria"], rfm: { valor: 73 }, cidade: "Tangará da Serra", nada: [] };
  it("avalia comparações, listas e lógica", () => {
    expect(avaliar({ in: ["otica", { var: "empresas" }] }, dados)).toBe(true);
    expect(avaliar({ ">=": [{ var: "rfm.valor" }, 70] }, dados)).toBe(true);
    expect(avaliar({ "<": [10, { var: "rfm.valor" }, 80] }, dados)).toBe(true);
    expect(avaliar({ and: [true, { "==": ["73", { var: "rfm.valor" }] }] }, dados)).toBe(true);
    expect(avaliar({ or: [false, { var: "nada" }] }, dados)).toEqual([]);
    expect(pertence({ "!": { var: "nada" } }, dados)).toBe(true);
    expect(avaliar({ if: [{ ">": [{ var: "rfm.valor" }, 90] }, "a", "b"] }, dados)).toBe("b");
    expect(avaliar({ var: ["inexistente", "padrão"] }, dados)).toBe("padrão");
    expect(avaliar({ some: [{ var: "empresas" }, { "==": [{ var: "" }, "otica"] }] }, dados)).toBe(true);
    expect(avaliar({ missing: ["cidade", "uf"] }, dados)).toEqual(["uf"]);
    expect(avaliar({ "+": [1, 2, 3] }, {})).toBe(6);
    expect(avaliar({ "/": [1, 0] }, {})).toBeNull();
  });
  it("recusa operador desconhecido, acesso a protótipo e regra grande demais", () => {
    expect(() => validarRegra({ eval: ["1+1"] })).toThrow(ErroRegra);
    expect(() => validarRegra({ var: "__proto__.polluted" })).toThrow(ErroRegra);
    expect(() => validarRegra({ var: "constructor" })).toThrow(ErroRegra);
    expect(() => validarRegra({ "==": [1, 1], "!=": [1, 2] })).toThrow(ErroRegra);
    let profunda: unknown = true;
    for (let i = 0; i < 20; i++) profunda = { "!": profunda };
    expect(() => validarRegra(profunda)).toThrow(/níveis/);
    expect(avaliar({ var: "toString" }, {})).toBeNull();
  });
});

const agora = new Date("2026-10-21T12:00:00.000Z");
const atras = (dias: number) => new Date(agora.getTime() - dias * 86_400_000).toISOString();
const reg = (id: string, empresaId: string, empresaTipo: RegistroFonte["empresaTipo"]): RegistroFonte => ({
  id,
  tenantId: "t",
  pessoaId: "p",
  empresaId,
  empresaTipo,
  empresaNome: empresaTipo,
  sistema: "s",
  idExterno: id,
  tipo: "PF",
  nome: "Fulano",
  nomeNormalizado: "fulano",
  chaveFonetica: "",
  chaveBloco: "",
  documento: null,
  nascimento: null,
  emails: [],
  telefones: [],
  endereco: null,
  chaveEndereco: null,
  recebidoEm: atras(900),
  atualizadoEm: atras(10),
  anonimizadoEm: null,
});
let k = 0;
const ev = (
  registroId: string,
  empresaId: string,
  tipo: Evento360["tipo"],
  dias: number,
  valorCentavos: number | null = null,
): Evento360 => ({
  id: `e${++k}`,
  tenantId: "t",
  registroId,
  empresaId,
  tipo,
  ocorridoEm: atras(dias),
  valorCentavos,
  canal: null,
  referencia: null,
  resumo: null,
  chave: null,
  recebidoEm: atras(dias),
});
const con = (
  registroId: string,
  empresaId: string,
  finalidade: Consentimento360["finalidade"],
  situacao: Consentimento360["situacao"],
  dias: number,
): Consentimento360 => ({
  id: `c${++k}`,
  tenantId: "t",
  registroId,
  empresaId,
  finalidade,
  situacao,
  baseLegal: "consentimento",
  canal: "loja",
  autor: "x",
  em: atras(dias),
});

describe("RFM com números conferidos", () => {
  it("R 5, F 3, M 3 → 73 pontos (regular)", () => {
    const eventos = [
      ev("r1", "E1", "compra", 20, 100_000),
      ev("r1", "E1", "compra", 100, 300_000),
      ev("r1", "E1", "devolucao", 50, 50_000),
      ev("r1", "E1", "compra", 400, 900_000),
      ev("r1", "E1", "visita", 5),
    ];
    const r = rfm(eventos, agora)!;
    expect(r.detalhes).toEqual({ r: 5, f: 3, m: 3, recenciaDias: 20, frequencia12m: 2, monetario12mCentavos: 350_000 });
    expect(r.valor).toBe(73);
    expect(r.faixa).toBe("regular");
    expect(r.motivos).toEqual([
      "Última compra ou locação há 20 dia(s) (R 5)",
      "2 compra(s) ou locação(ões) em 12 meses (F 3)",
      `${(3500).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 })} em 12 meses (M 3)`,
    ]);
    expect(rfm([ev("r1", "E1", "visita", 1)], agora)).toBeNull();
  });
  it("campeão: recente e frequente", () => {
    const eventos = [10, 40, 80, 120, 200].map((d) => ev("r1", "E1", "compra", d, 1_500_000));
    expect(rfm(eventos, agora)).toMatchObject({ faixa: "campeao", detalhes: { r: 5, f: 4, m: 5 } });
  });
});

describe("propensões e churn", () => {
  it("recompra da ótica: 3 motivos e pontos somados", () => {
    const d: DadosPessoa = {
      pessoaId: "p",
      registros: [reg("r1", "OT", "otica")],
      eventos: [
        ev("r1", "OT", "compra", 400, 120_000),
        ev("r1", "OT", "compra", 900, 90_000),
        ev("r1", "OT", "contato_recebido", 30),
      ],
      vinculos: [],
      consentimentos: [],
    };
    const s = propensaoRecompraOtica(d, agora)!;
    // 45 (400 dias) + 20 (2 compras) + 10 (ticket R$ 1.050) + 15 (procurou) = 90
    expect(s.valor).toBe(90);
    expect(s.faixa).toBe("alta");
    expect(s.motivos).toHaveLength(3);
    expect(s.motivos[0]).toMatch(/400 dias.*\(\+45\)/);
  });
  it("todos os scores trazem exatamente 3 motivos", () => {
    const d: DadosPessoa = {
      pessoaId: "p",
      registros: [reg("r1", "OT", "otica"), reg("r2", "IM", "imobiliaria")],
      eventos: [ev("r1", "OT", "compra", 500, 50_000), ev("r2", "IM", "locacao_fim", 30)],
      vinculos: [],
      consentimentos: [],
    };
    const scores = calcularScores("t", d, agora);
    expect(scores.map((s) => `${s.tipo}:${s.escopo}`).sort()).toEqual([
      "compra_locacao:imobiliaria",
      "recompra_otica:otica",
      "rfm:OT",
      "rfm:grupo",
      "risco_churn:grupo",
    ]);
    for (const s of scores) expect(s.motivos).toHaveLength(3);
  });
});

describe("consentimento por empresa", () => {
  const registros = [reg("r1", "OT", "otica"), reg("r2", "OT", "otica"), reg("r3", "IM", "imobiliaria")];
  it("nunca é herdado entre empresas", () => {
    const d = { registros, consentimentos: [con("r1", "OT", "marketing_proprio", "concedido", 10)] };
    expect(permissaoUso(d, "OT", "marketing_proprio").permitido).toBe(true);
    expect(permissaoUso(d, "IM", "marketing_proprio")).toMatchObject({ permitido: false });
    // Empresa onde a pessoa não tem cadastro: só com compartilhamento no grupo.
    expect(permissaoUso(d, "CO", "compartilhamento_grupo").permitido).toBe(false);
  });
  it("no conflito entre cadastros da mesma empresa vale o mais restritivo", () => {
    const d = {
      registros,
      consentimentos: [
        con("r1", "OT", "marketing_proprio", "concedido", 5),
        con("r2", "OT", "marketing_proprio", "revogado", 30),
      ],
    };
    const e = efetivosPorEmpresa(d).find((x) => x.empresaId === "OT")!;
    expect(e).toMatchObject({ situacao: "revogado", divergente: true });
    expect(permissaoUso(d, "OT", "marketing_proprio").permitido).toBe(false);
  });
  it("o último registro do mesmo cadastro vale (revogar depois de conceder)", () => {
    const d = {
      registros,
      consentimentos: [
        con("r3", "IM", "marketing_proprio", "concedido", 30),
        con("r3", "IM", "marketing_proprio", "revogado", 2),
      ],
    };
    expect(permissaoUso(d, "IM", "marketing_proprio").permitido).toBe(false);
  });
  it("compartilhamento no grupo negado em qualquer empresa bloqueia a oferta cruzada", () => {
    const d = {
      registros,
      consentimentos: [
        con("r1", "OT", "compartilhamento_grupo", "concedido", 30),
        con("r3", "IM", "compartilhamento_grupo", "negado", 3),
      ],
    };
    expect(permissaoUso(d, "CO", "compartilhamento_grupo")).toMatchObject({ permitido: false });
  });
});

describe("próximas ações", () => {
  it("respeitam consentimento e o limite de contato do grupo (48 h)", () => {
    const d: DadosPessoa = {
      pessoaId: "p",
      registros: [reg("r1", "OT", "otica")],
      eventos: [
        ev("r1", "OT", "compra", 400, 120_000),
        ev("r1", "OT", "compra", 900, 90_000),
        ev("r1", "OT", "contato_ativo", 1),
      ],
      vinculos: [],
      consentimentos: [con("r1", "OT", "marketing_proprio", "concedido", 100)],
    };
    const scores = calcularScores("t", d, agora);
    const [acao] = proximasAcoes(d, scores, [], agora);
    expect(acao).toMatchObject({ codigo: "convite_otica", permitida: false });
    expect(acao!.bloqueios.join(" ")).toMatch(/48h/);
    expect(acao!.motivos).toHaveLength(3);
    // Sem o contato de ontem, a ação fica liberada.
    const livre = { ...d, eventos: d.eventos.filter((e) => e.tipo !== "contato_ativo") };
    expect(proximasAcoes(livre, calcularScores("t", livre, agora), [], agora)[0]).toMatchObject({ permitida: true });
  });
  it("oferta cruzada exige compartilhamento no grupo", () => {
    const d: DadosPessoa = {
      pessoaId: "p",
      registros: [reg("r1", "OT", "otica")],
      eventos: [
        ev("r1", "OT", "compra", 10, 2_000_000),
        ...[30, 60, 90, 120].map((x) => ev("r1", "OT", "compra", x, 2_000_000)),
      ],
      vinculos: [],
      consentimentos: [con("r1", "OT", "marketing_proprio", "concedido", 100)],
    };
    const empresas = [{ empresaId: "CO", empresaTipo: "construtora" as const, empresaNome: "Construtora" }];
    const acao = proximasAcoes(d, calcularScores("t", d, agora), empresas, agora).find(
      (a) => a.codigo === "lancamento_construtora",
    )!;
    expect(acao).toMatchObject({ ofertaCruzada: true, permitida: false });
    const com = {
      ...d,
      consentimentos: [...d.consentimentos, con("r1", "OT", "compartilhamento_grupo", "concedido", 5)],
    };
    expect(
      proximasAcoes(com, calcularScores("t", com, agora), empresas, agora).find(
        (a) => a.codigo === "lancamento_construtora",
      ),
    ).toMatchObject({ permitida: true });
  });
});

describe("LGPD: máscara e barreira de saúde", () => {
  it("mascara CPF, telefone, e-mail e nascimento", () => {
    expect(mascararDocumento("52998224725")).toBe("***.982.247-**");
    expect(mascararTelefone("+5565999991234")).toBe("(65) 9****-1234");
    expect(mascararEmail("mariana@exemplo.com")).toBe("m******@exemplo.com");
    expect(mascararNascimento("1988-04-12")).toBe("**/**/1988");
  });
  it("encontra campo ou texto de saúde em qualquer profundidade", () => {
    expect(encontrarDadoSaude({ nome: "Ana", extra: { olhoDireito: { esferico: 1 } } })).toBe("$.extra.olhoDireito");
    expect(encontrarDadoSaude({ itens: [{ receita_id: "x" }] })).toBe("$.itens[0].receita_id");
    expect(encontrarDadoSaude({ resumo: "cliente com miopia alta" })).toBe("$.resumo");
    expect(encontrarDadoSaude({ nome: "Ana", resumo: "comprou armação" })).toBeNull();
  });
});
