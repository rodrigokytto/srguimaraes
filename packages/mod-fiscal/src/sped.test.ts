import { describe, expect, it } from "vitest";
import { type EmpresaSped, gerarEcd, gerarEfdContribuicoes, type LancamentoContabil } from "./sped.ts";

const EMPRESA: EmpresaSped = {
  razaoSocial: "EMPRESA SINTETICA DE TESTE LTDA",
  cnpj: "11222333000181",
  uf: "MT",
  codigoMunicipioIbge: "5107958",
  municipio: "Tangará da Serra",
  inscricaoEstadual: "131234567",
  regimeTributario: "normal",
  apuracaoPisCofins: "cumulativo",
  contador: { nome: "Contador Sintético", cpf: "00000000191", crc: "MT-000000/O" },
};

const lanc = (extra: Partial<LancamentoContabil>): LancamentoContabil => ({
  id: `lan-${Math.abs(JSON.stringify(extra).length)}-${extra.descricao ?? "x"}`,
  tipo: "receita",
  categoria: "Serviços prestados",
  descricao: "Serviço",
  valor: 1000,
  competencia: "2026-11-10",
  status: "pago",
  dataPagamento: "2026-11-10",
  documentoRef: null,
  ...extra,
});
const LANCAMENTOS = [
  lanc({ descricao: "Ordem RES-1", valor: 1500, documentoRef: "RES-1" }),
  lanc({ descricao: "Aluguel do escritório", tipo: "despesa", categoria: "Aluguel", valor: 800 }),
  lanc({ descricao: "Cancelada", status: "cancelado", valor: 999 }),
  lanc({ descricao: "Fora do período", competencia: "2026-10-01", dataPagamento: "2026-10-01", valor: 50 }),
  lanc({ descricao: "Pendente", status: "pendente", dataPagamento: null, valor: 300 }),
];

const registros = (txt: string) =>
  txt
    .trim()
    .split("\r\n")
    .map((l) => l.split("|")[1]);
const conferirBloco9 = (txt: string) => {
  const linhas = txt.trim().split("\r\n");
  const ultimo = linhas.at(-1)!.split("|");
  expect(ultimo[1]).toBe("9999");
  expect(Number(ultimo[2])).toBe(linhas.length);
  for (const l of linhas.filter((x) => x.startsWith("|9900|"))) {
    const [, , reg, qtd] = l.split("|");
    expect(registros(txt).filter((r) => r === reg).length, reg).toBe(Number(qtd));
  }
};

describe("SPED a partir do razão do ERP", () => {
  it("EFD-Contribuições: cadastro da empresa no 0000/0140, receitas do período em F100 e bloco 9 fechado", () => {
    const a = gerarEfdContribuicoes(EMPRESA, LANCAMENTOS, "2026-11-01", "2026-11-30");
    const linhas = a.conteudo.trim().split("\r\n");
    expect(linhas[0]).toBe(
      "|0000|006|0|||01112026|30112026|EMPRESA SINTETICA DE TESTE LTDA|11222333000181|MT|5107958||00|9|",
    );
    expect(a.conteudo).toContain("|0140||EMPRESA SINTETICA DE TESTE LTDA|11222333000181|MT|131234567|5107958|||");
    const f100 = linhas.filter((l) => l.startsWith("|F100|"));
    // Só a receita do período que não foi cancelada (a pendente de competência conta; cancelada e outubro não).
    expect(f100).toHaveLength(2);
    expect(f100[0]).toContain("|1500,00|01|1500,00|0,6500|9,75|01|1500,00|3,0000|45,00|");
    expect(a.conteudo).not.toContain("34567890000112");
    expect(a.nome).toBe("EFD-Contribuicoes_11222333000181_202611.txt");
    conferirBloco9(a.conteudo);
    expect(registros(a.conteudo)).toEqual(
      expect.arrayContaining(["0000", "0100", "0110", "C001", "F001", "I001", "9999"]),
    );
  });

  it("EFD-Contribuições: Simples Nacional não entrega; sem contador ou sem apuração, 409", () => {
    expect(() =>
      gerarEfdContribuicoes({ ...EMPRESA, regimeTributario: "simples_nacional" }, [], "2026-11-01", "2026-11-30"),
    ).toThrow(/Simples/);
    expect(() => gerarEfdContribuicoes({ ...EMPRESA, contador: undefined }, [], "2026-11-01", "2026-11-30")).toThrow(
      /contador/,
    );
    expect(() => gerarEfdContribuicoes(null, [], "2026-11-01", "2026-11-30")).toThrow(/Cadastre/);
    expect(() =>
      gerarEfdContribuicoes({ ...EMPRESA, apuracaoPisCofins: undefined }, [], "2026-11-01", "2026-11-30"),
    ).toThrow(/apuração/);
  });

  it("ECD: plano de contas pelas categorias, partidas dobradas dos pagos no período e saldos mensais", () => {
    const a = gerarEcd(EMPRESA, LANCAMENTOS, "2026-01-01", "2026-12-31");
    const linhas = a.conteudo.trim().split("\r\n");
    expect(linhas[0]).toContain(
      "|0000|LECD|01012026|31122026|EMPRESA SINTETICA DE TESTE LTDA|11222333000181|MT|131234567|5107958|",
    );
    expect(a.conteudo).toContain("|I050|01012026|04|A|3|4.1.001|4.1|SERVICOS PRESTADOS|");
    expect(a.conteudo).toContain("|I050|01012026|04|A|3|4.2.001|4.2|ALUGUEL|");
    const i200 = linhas.filter((l) => l.startsWith("|I200|"));
    const i250 = linhas.filter((l) => l.startsWith("|I250|"));
    // Pagos: RES-1 (nov), aluguel (nov), fora do período (out, mas dentro do ano) = 3; pendente e cancelada não.
    expect(i200).toHaveLength(3);
    expect(i250).toHaveLength(6);
    const debitos = i250
      .filter((l) => l.split("|")[5] === "D")
      .reduce((s, l) => s + Number(l.split("|")[4]!.replace(",", ".")), 0);
    const creditos = i250
      .filter((l) => l.split("|")[5] === "C")
      .reduce((s, l) => s + Number(l.split("|")[4]!.replace(",", ".")), 0);
    expect(debitos).toBe(creditos);
    const i030 = linhas.find((l) => l.startsWith("|I030|"))!.split("|");
    expect(Number(i030[5])).toBe(linhas.length);
    expect(linhas.filter((l) => l.startsWith("|I150|"))).toHaveLength(2);
    conferirBloco9(a.conteudo);
  });
});
