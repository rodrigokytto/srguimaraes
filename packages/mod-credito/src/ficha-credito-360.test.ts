import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { montarFichaCredito360 } from "./ficha-credito-360.ts";
import {
  type ClienteOpenFinance,
  type DadosOpenFinance,
  FonteOpenFinance,
  resumirOpenFinance,
  ServicoConexoesOpenFinance,
} from "./open-finance.ts";
import { FontePatrimonioRegistro, ServicoPatrimonio } from "./patrimonio.ts";
import { type ClienteProtestos, FonteProtestos } from "./protestos.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000002";
const D = "00000000-0000-4000-8000-000000000003";
const AGORA = new Date("2026-11-16T12:00:00Z");
const dados = async () => ({ tipo: "PF" as const, nome: "Fulana", documento: "000.000.012-44", nascimento: null });

describe("Ficha de crédito 360", () => {
  it("usa a consulta realizada mais recente por assunto, marca validade e não inventa o resto", () => {
    const f = montarFichaCredito360({
      pessoaId: P,
      agora: AGORA,
      fontesLigadas: new Set(["cadastro_receita", "pep_sancoes"]),
      dossies: [
        {
          id: D,
          numero: "CR-2026-000001",
          consultas: [
            {
              id: "1",
              tipo: "cadastro_receita",
              pessoaId: P,
              situacao: "realizada",
              fonte: "SERPRO",
              resumo: { regular: true },
              em: "2026-11-10T10:00:00Z",
            },
            {
              id: "2",
              tipo: "cadastro_receita",
              pessoaId: P,
              situacao: "bloqueada_sem_consentimento",
              fonte: null,
              resumo: null,
              em: "2026-11-15T10:00:00Z",
            },
            {
              id: "3",
              tipo: "pep_sancoes",
              pessoaId: P,
              situacao: "realizada",
              fonte: "CGU",
              resumo: { pep: false },
              em: "2026-10-01T10:00:00Z",
            },
            {
              id: "4",
              tipo: "protestos",
              pessoaId: "outra",
              situacao: "realizada",
              fonte: "x",
              resumo: {},
              em: "2026-11-15T10:00:00Z",
            },
          ],
        },
      ],
    });
    const bloco = (k: string) => f.blocos.find((b) => b.chave === k);
    expect(bloco("identidade")).toMatchObject({ situacao: "atualizado", fonte: "SERPRO", dados: { regular: true } });
    expect(bloco("listas")?.situacao).toBe("desatualizado");
    expect(bloco("protestos")).toMatchObject({ situacao: "fonte_desligada", dados: null });
    expect(bloco("redes_sociais")?.situacao).toBe("fora_da_politica");
    expect(f.completude).toEqual({ comDado: 2, total: 15 });
  });
});

describe("Protestos", () => {
  it("resume sem guardar CPF, com cache curto, e recusa CPF inválido", async () => {
    const cliente: ClienteProtestos = {
      fornecedor: "teste",
      consultar: vi.fn(async () => ({ constam: true, quantidade: 2, valorTotalCentavos: 150_000, ufs: ["MT", "SP"] })),
    };
    const repo = new RegistrosMemoria();
    const fonte = new FonteProtestos({ repositorio: repo, cliente, dados, agora: () => AGORA });
    const r = (await fonte.consultar(T, P)).resumo;
    expect(r).toMatchObject({ constamProtestos: true, quantidadeProtestos: 2, ufsProtesto: "MT, SP", doCache: false });
    expect(JSON.stringify(r)).not.toContain("00000001244");
    expect((await fonte.consultar(T, P)).resumo.doCache).toBe(true);
    expect(cliente.consultar).toHaveBeenCalledTimes(1);
    const invalida = new FonteProtestos({
      repositorio: repo,
      cliente,
      dados: async () => ({ tipo: "PF", nome: "X", documento: "111.111.111-11", nascimento: null }),
    });
    await expect(invalida.consultar(T, P)).rejects.toThrow(/inválidos/);
  });
});

describe("Patrimônio (ONR)", () => {
  it("separa ocorrências de matrículas conferidas e responde 'não pesquisado' sem registro", async () => {
    const s = new ServicoPatrimonio(new RegistrosMemoria(), () => AGORA);
    const fonte = new FontePatrimonioRegistro(s);
    expect((await fonte.consultar(T, P)).resumo.pesquisado).toBe(false);
    await s.registrar(T, "analista", {
      pessoaId: P,
      protocolo: "PNB-123",
      pesquisadoEm: "2026-11-15",
      ufsPesquisadas: ["MT"],
      ocorrencias: 3,
      matriculasProprietario: [
        { cartorio: "1º RI Tangará", matricula: "12345", municipio: "Tangará da Serra", onus: true },
      ],
    });
    expect((await fonte.consultar(T, P)).resumo).toMatchObject({
      ocorrenciasRegistro: 3,
      matriculasProprietario: 1,
      matriculasComOnus: 1,
      comprovanteAnexado: false,
    });
    await expect(s.registrar(T, "a", { pessoaId: P, protocolo: "x" })).rejects.toThrow();
  });
});

describe("Open Finance", () => {
  const base: DadosOpenFinance = {
    instituicoes: ["Banco A"],
    saldoContasCentavos: 50_000,
    consentimentoAtivo: true,
    investimentosCentavos: 1_000_000,
    emprestimos: [{ saldoDevedorCentavos: 2_000_000, parcelaMensalCentavos: 80_000, atrasado: false }],
    cartoes: [{ faturaAbertaCentavos: 120_000, limiteCentavos: 500_000 }],
    transacoes: [
      { data: "2026-09-05", valorCentavos: 600_000, categoria: "Salary", tipo: "credito" },
      { data: "2026-10-05", valorCentavos: 600_000, categoria: "Salary", tipo: "credito" },
      { data: "2026-11-05", valorCentavos: 600_000, categoria: "Salary", tipo: "credito" },
      { data: "2026-11-06", valorCentavos: 900_000, categoria: "Same person transfer", tipo: "credito" },
      { data: "2026-11-07", valorCentavos: -300_000, categoria: "Supermercado", tipo: "debito" },
      { data: "2026-11-08", valorCentavos: -100_000, categoria: "Restaurantes", tipo: "debito" },
    ],
  };
  it("renda média só com categorias de renda; transferência própria não conta; gastos em percentual", () => {
    const r = resumirOpenFinance(base, 3);
    expect(r.rendaMediaCentavos).toBe(600_000);
    expect(r.outrasEntradasMediaCentavos).toBe(0);
    expect(r.principaisGastos).toBe("Supermercado 75%; Restaurantes 25%");
    expect(r.dividaEmprestimosCentavos).toBe(2_000_000);
    expect(r.parcelasEmprestimosCentavos).toBe(80_000);
  });
  it("sem conexão ou com consentimento revogado no banco, a fonte explica o que fazer", async () => {
    const conexoes = new ServicoConexoesOpenFinance(new RegistrosMemoria(), () => AGORA);
    const cliente: ClienteOpenFinance = { receptora: "teste", dados: vi.fn(async () => base) };
    const fonte = new FonteOpenFinance({ conexoes, cliente, agora: () => AGORA });
    await expect(fonte.consultar(T, P)).rejects.toThrow(/link de autorização/);
    await conexoes.vincular(T, "analista", { pessoaId: P, itemId: "item-12345678" });
    expect((await fonte.consultar(T, P)).resumo.rendaMediaCentavos).toBe(600_000);
    expect(cliente.dados).toHaveBeenCalledWith(["item-12345678"], "2026-08-18");
    await conexoes.revogar(T, P, "item-12345678");
    await expect(fonte.consultar(T, P)).rejects.toThrow(/link de autorização/);
    const revogado = new FonteOpenFinance({
      conexoes,
      cliente: { receptora: "t", dados: async () => ({ ...base, consentimentoAtivo: false }) },
    });
    await conexoes.vincular(T, "analista", { pessoaId: P, itemId: "item-87654321" });
    await expect(revogado.consultar(T, P)).rejects.toThrow(/expirou ou foi revogado/);
  });
});
