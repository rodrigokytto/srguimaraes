import { describe, expect, it } from "vitest";
import { agrupar, atribuirIds, consolidar } from "./agrupamento.ts";
import { normalizarTelefone } from "./contatos.ts";
import { chaveEndereco, type Endereco } from "./endereco.ts";
import { cpfFicticio } from "./exemplo.ts";
import { decidirPar, NIVEIS, PRIOR, peso, pontuarPar } from "./pontuacao.ts";
import type { Julgamento, RegistroFonte } from "./tipos.ts";

let n = 0;
function registro(dados: Partial<RegistroFonte> & { nome: string; endereco?: Endereco | null }): RegistroFonte {
  n++;
  return {
    id: `r${String(n).padStart(3, "0")}`,
    tenantId: "t",
    pessoaId: null,
    empresaId: "e",
    empresaTipo: "otica",
    empresaNome: "Ótica",
    sistema: "teste",
    idExterno: String(n),
    tipo: "PF",
    nomeNormalizado: "",
    chaveFonetica: "",
    chaveBloco: "",
    documento: null,
    nascimento: null,
    emails: [],
    telefones: [],
    chaveEndereco: chaveEndereco(dados.endereco ?? null),
    recebidoEm: "2026-01-01T00:00:00.000Z",
    atualizadoEm: `2026-01-0${(n % 9) + 1}T00:00:00.000Z`,
    anonimizadoEm: null,
    ...dados,
    endereco: dados.endereco ?? null,
  };
}
const tel = (t: string) => normalizarTelefone(t)!.e164;
const flores: Endereco = { logradouro: "R. das Flores", numero: "120", complemento: "Qd. 3 Lt. 4", cep: "78300-100" };

describe("pesos do modelo", () => {
  it("peso = log2(m/u) e prior λ = 1/2000", () => {
    expect(peso(NIVEIS.nome.exato)).toBeCloseTo(10.73, 2);
    expect(peso(NIVEIS.endereco.igual)).toBeCloseTo(8.97, 2);
    expect(Math.log2(PRIOR / (1 - PRIOR))).toBeCloseTo(-10.965, 2);
  });
});

describe("decisão do par", () => {
  it("mesmo CPF válido é a mesma pessoa; CPFs diferentes nunca", () => {
    const cpf = cpfFicticio("123456789");
    expect(
      decidirPar(registro({ nome: "Ana", documento: cpf }), registro({ nome: "Ana Lima", documento: cpf })),
    ).toMatchObject({
      decisao: "mesma",
      origem: "regra",
    });
    expect(
      decidirPar(
        registro({ nome: "Ana Lima", documento: cpf }),
        registro({ nome: "Ana Lima", documento: cpfFicticio("987654321") }),
      ),
    ).toMatchObject({ decisao: "nao_e", origem: "regra" });
  });

  it("Luiz/Luis com o mesmo celular, com e sem o 9º dígito: regra", () => {
    const d = decidirPar(
      registro({ nome: "Luiz Henrique Batista", telefones: [tel("(65) 99933-5005")] }),
      registro({ nome: "Luis Henrique Batista", telefones: [tel("65 9933-5005")] }),
    );
    expect(d).toMatchObject({ decisao: "mesma", origem: "regra", motivo: "Mesmo telefone e mesmo primeiro nome" });
  });

  it("Comercial Silva LTDA × Comercial Silva ME com o mesmo telefone: mesma empresa", () => {
    const d = decidirPar(
      registro({ nome: "Comercial Silva LTDA", tipo: "PJ", telefones: [tel("(65) 3326-4004")] }),
      registro({ nome: "Comercial Silva - ME", tipo: "PJ", telefones: [tel("65 3326-4004")] }),
    );
    expect(d).toMatchObject({ decisao: "mesma", motivo: "Mesmo telefone e mesmo nome de empresa" });
  });

  it("Thiago/Tiago no mesmo endereço sem documento cai na faixa cinza (revisão)", () => {
    const a = registro({ nome: "Thiago Souza Lima", endereco: flores });
    const b = registro({
      nome: "Tiago Sousa Lima",
      endereco: { ...flores, logradouro: "Rua das Flores", complemento: "Quadra 3 Lote 4" },
    });
    const p = pontuarPar(a, b);
    expect(p.contribuicoes.map((c) => `${c.campo}:${c.nivel}`)).toEqual(["nome:fonetico", "endereco:igual"]);
    expect(p.pesoTotal).toBeCloseTo(4.32, 1);
    expect(p.probabilidade).toBeCloseTo(0.952, 2);
    expect(decidirPar(a, b)).toMatchObject({ decisao: "incerto", origem: "modelo" });
    // Com a mesma data de nascimento, o modelo une sozinho.
    expect(decidirPar({ ...a, nascimento: "1990-01-02" }, { ...b, nascimento: "1990-01-02" })).toMatchObject({
      decisao: "mesma",
      origem: "modelo",
    });
  });

  it("pai e filho (Filho) com o mesmo telefone vão para revisão, não para união automática", () => {
    const d = decidirPar(
      registro({ nome: "José Ribeiro", telefones: [tel("65 99999-1234")] }),
      registro({ nome: "José Ribeiro Filho", telefones: [tel("65 99999-1234")] }),
    );
    expect(d?.decisao).toBe("incerto");
  });

  it("família no mesmo telefone com nomes diferentes não une", () => {
    const d = decidirPar(
      registro({ nome: "Ana Paula Ferreira", telefones: [tel("65 99922-3003")] }),
      registro({ nome: "Pedro Ferreira", telefones: [tel("65 99922-3003")] }),
    );
    expect(d === null || d.decisao !== "mesma").toBe(true);
  });
});

const j = (
  a: string,
  b: string,
  decisao: Julgamento["decisao"],
  origem: Julgamento["origem"],
  criadoEm = "2026-01-01T00:00:00.000Z",
): Julgamento => ({
  id: `${a}${b}${criadoEm}`,
  tenantId: "t",
  registroA: a < b ? a : b,
  registroB: a < b ? b : a,
  decisao,
  origem,
  autor: "x",
  motivo: "x",
  pontuacao: null,
  detalhes: [],
  criadoEm,
});

describe("agrupamento com julgamentos", () => {
  it("'não é a mesma pessoa' impede a união mesmo com cadeia de 'mesma'", () => {
    const { grupos, bloqueios } = agrupar(
      ["a", "b", "c"],
      [j("a", "b", "mesma", "regra"), j("b", "c", "mesma", "modelo"), j("a", "c", "nao_e", "humano")],
    );
    expect(grupos).toEqual([["a", "b"], ["c"]]);
    expect(bloqueios).toHaveLength(1);
  });
  it("decisão humana mais recente vale sobre a automática", () => {
    expect(
      agrupar(["a", "b"], [j("a", "b", "mesma", "regra", "2026-02-01T00:00:00.000Z"), j("a", "b", "nao_e", "humano")])
        .grupos,
    ).toHaveLength(2);
    expect(
      agrupar(["a", "b"], [j("a", "b", "nao_e", "humano"), j("a", "b", "mesma", "humano", "2026-03-01T00:00:00.000Z")])
        .grupos,
    ).toHaveLength(1);
  });
  it("id estável: o grupo fica com a pessoa que tinha mais cadastros; a outra é fundida; grupo novo ganha id novo", () => {
    let k = 0;
    const r = atribuirIds(
      [["a", "b", "c"], ["d"]],
      new Map([
        ["a", "P1"],
        ["b", "P1"],
        ["c", "P2"],
        ["d", "P2"],
      ]),
      new Map([
        ["P1", "2026-01-01"],
        ["P2", "2025-01-01"],
      ]),
      () => `N${++k}`,
    );
    expect(r.ids).toEqual(["P1", "P2"]);
    const s = atribuirIds(
      [["a", "b"], ["c"]],
      new Map([
        ["a", "P1"],
        ["b", "P1"],
        ["c", "P1"],
      ]),
      new Map(),
      () => `N${++k}`,
    );
    expect(s.ids).toEqual(["P1", "N1"]);
    expect(s.novos.has("N1")).toBe(true);
  });
  it("consolida com origem de cada campo", () => {
    const cpf = cpfFicticio("111222333");
    const c = consolidar([
      registro({ nome: "Mariana", empresaNome: "Imobiliária", sistema: "crm", nascimento: "1988-04-12" }),
      registro({ nome: "Mariana Alves Ribeiro", documento: cpf, sistema: "pdv", nascimento: "1988-04-12" }),
    ]);
    expect(c).toMatchObject({ nome: "Mariana Alves Ribeiro", documento: cpf, nascimento: "1988-04-12" });
    expect(c.campos.nome).toMatchObject({ sistema: "pdv", regra: "cadastro_com_documento" });
    expect(c.campos.nascimento?.regra).toBe("mais_frequente");
  });
});
