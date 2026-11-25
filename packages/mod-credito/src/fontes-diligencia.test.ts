import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  ErroDiligencia,
  FonteBiro,
  FonteCertidaoTrabalhista,
  FonteCndEstadual,
  FonteDividaAtiva,
  FonteIdentidadeDatavalid,
  FonteObito,
  FonteProcessosJudiciais,
  FonteSancoesOfac,
  FonteSancoesOnu,
  normalizarNome,
  type RegistroOnu,
} from "./fontes-diligencia.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const PESSOA = "00000000-0000-4000-8000-000000000021";
// Dígitos válidos, gerado para teste; não é de cliente.
const CPF = "52998224725";
const nome = faker.person.fullName().toUpperCase();
const dados =
  (doc: string | null = CPF, nascimento: string | null = "1980-04-12") =>
  async () => ({
    tipo: "PF" as const,
    nome,
    documento: doc,
    nascimento,
  });
const repo = () => new RegistrosMemoria();
const agora = () => new Date("2026-11-25T12:00:00Z");

describe("lista de sanções do Conselho de Segurança da ONU (Lei 13.810/2019)", () => {
  const lista = (registros: RegistroOnu[]) => ({
    async obter() {
      return { geradaEm: "2026-11-24T00:00:00Z", registros };
    },
  });
  it("sem correspondência: lista consultada e nada encontrado, com a data da lista", async () => {
    const f = new FonteSancoesOnu({
      cliente: lista([
        { referencia: "QDi.001", tipo: "individuo", nomes: ["FULANO DE TAL"], nascimentos: [], documentos: [] },
      ]),
      dados: dados(),
      agora,
    });
    const r = await f.consultar(TENANT, PESSOA);
    expect(r.resumo).toMatchObject({
      listaConsultada: true,
      correspondencias: 0,
      listaGeradaEm: "2026-11-24T00:00:00Z",
    });
    expect(JSON.stringify(r.resumo)).not.toContain(CPF);
  });

  it("nome igual (sem acento e em outra ordem) é correspondência; com nascimento igual fica forte", async () => {
    const partes = nome.split(" ");
    const invertido = [...partes].reverse().join(" ").toLowerCase().replace("a", "á");
    const f = new FonteSancoesOnu({
      cliente: lista([
        {
          referencia: "QDi.900",
          tipo: "individuo",
          nomes: ["OUTRO NOME", invertido],
          nascimentos: ["1980-04-12"],
          documentos: [],
        },
      ]),
      dados: dados(),
      agora,
    });
    const r = await f.consultar(TENANT, PESSOA);
    expect(r.resumo).toMatchObject({ correspondencias: 1, correspondenciaForte: true, referenciasOnu: "QDi.900" });
  });

  it("documento igual é correspondência forte mesmo com nome diferente", async () => {
    const f = new FonteSancoesOnu({
      cliente: lista([
        { referencia: "QDi.901", tipo: "individuo", nomes: ["X Y"], nascimentos: [], documentos: [CPF] },
      ]),
      dados: dados(),
      agora,
    });
    expect((await f.consultar(TENANT, PESSOA)).resumo).toMatchObject({
      correspondencias: 1,
      correspondenciaForte: true,
    });
  });

  it("baixa a lista uma vez e reaproveita por 12 horas", async () => {
    let chamadas = 0;
    const f = new FonteSancoesOnu({
      cliente: {
        async obter() {
          chamadas++;
          return { geradaEm: "2026-11-24T00:00:00Z", registros: [] };
        },
      },
      dados: dados(),
      agora,
    });
    await f.consultar(TENANT, PESSOA);
    await f.consultar(TENANT, PESSOA);
    expect(chamadas).toBe(1);
  });

  it("normaliza acento, caixa, pontuação e espaço", () => {
    expect(normalizarNome("  José  da   Silva-Souza ")).toBe("JOSE DA SILVA SOUZA");
  });
});

describe("fontes por fornecedor", () => {
  it("processos: resumo por quantidade, polo e classe, sem número do processo nem nome de terceiro", async () => {
    const f = new FonteProcessosJudiciais({
      repositorio: repo(),
      cliente: {
        fornecedor: "Fornecedor de teste",
        async consultar() {
          return {
            total: 3,
            processos: [
              {
                classe: "Execução de Título Extrajudicial",
                polo: "passivo",
                segmento: "Cível",
                ativo: true,
                valorCentavos: 1_000_000,
              },
              {
                classe: "Despejo por Falta de Pagamento",
                polo: "passivo",
                segmento: "Cível",
                ativo: true,
                valorCentavos: 500_000,
              },
              {
                classe: "Reclamação Trabalhista",
                polo: "ativo",
                segmento: "Trabalhista",
                ativo: false,
                valorCentavos: 0,
              },
            ],
          };
        },
      },
      dados: dados(),
      agora,
    });
    const r = (await f.consultar(TENANT, PESSOA)).resumo;
    expect(r).toMatchObject({
      processosTotal: 3,
      processosPoloPassivo: 2,
      processosAtivos: 2,
      execucoesComoReu: 1,
      despejosComoReu: 1,
      valorPassivoAtivoCentavos: 1_500_000,
    });
    expect(JSON.stringify(r)).not.toMatch(new RegExp(`${CPF}|${nome}`));
  });

  it("óbito: consta ou não consta", async () => {
    const f = new FonteObito({
      repositorio: repo(),
      cliente: { fornecedor: "F", consultar: async () => ({ consta: false, ano: null }) },
      dados: dados(),
      agora,
    });
    expect((await f.consultar(TENANT, PESSOA)).resumo).toMatchObject({ obitoConsta: false });
  });

  it("CNDT e CND estadual: certidão, débito e validade", async () => {
    const cndt = new FonteCertidaoTrabalhista({
      repositorio: repo(),
      cliente: {
        fornecedor: "F",
        consultar: async () => ({
          emitida: true,
          possuiDebito: true,
          quantidade: 2,
          validade: "2027-05-20",
          numero: "123",
        }),
      },
      dados: dados(),
      agora,
    });
    expect((await cndt.consultar(TENANT, PESSOA)).resumo).toMatchObject({
      debitoTrabalhista: true,
      processosTrabalhistasDevedor: 2,
      certidaoValidaAte: "2027-05-20",
    });
    const cnd = new FonteCndEstadual({
      repositorio: repo(),
      uf: "MT",
      cliente: {
        fornecedor: "F",
        consultar: async (_doc: string, uf: string) => ({
          emitida: true,
          possuiDebito: false,
          quantidade: 0,
          validade: uf === "MT" ? "2027-01-10" : null,
          numero: "9",
        }),
      },
      dados: dados(),
      agora,
    });
    expect((await cnd.consultar(TENANT, PESSOA)).resumo).toMatchObject({ debitoEstadual: false, ufCertidao: "MT" });
  });

  it("dívida ativa da União: quantidade e valor consolidado", async () => {
    const f = new FonteDividaAtiva({
      repositorio: repo(),
      cliente: {
        fornecedor: "SERPRO",
        consultar: async () => ({ inscricoes: 2, valorCentavos: 4_200_000, emCobranca: 1 }),
      },
      dados: dados(),
      agora,
    });
    expect((await f.consultar(TENANT, PESSOA)).resumo).toMatchObject({
      dividaAtivaInscricoes: 2,
      dividaAtivaEmCobranca: 1,
      dividaAtivaValorCentavos: 4_200_000,
    });
  });

  it("birô: score e pendências do contrato; nunca inventa sem cliente", async () => {
    const f = new FonteBiro({
      repositorio: repo(),
      cliente: {
        fornecedor: "Birô de teste",
        consultar: async () => ({ score: 640, faixa: "C", pendencias: 1, valorPendenciasCentavos: 35_000 }),
      },
      dados: dados(),
      agora,
    });
    expect((await f.consultar(TENANT, PESSOA)).resumo).toMatchObject({ score: 640, pendenciasFinanceiras: 1 });
  });

  it("Datavalid: confere nome e nascimento na base oficial", async () => {
    const f = new FonteIdentidadeDatavalid({
      cliente: { validar: async () => ({ nomeConfere: true, nascimentoConfere: false, similaridadeFace: null }) },
      dados: dados(),
      agora,
    });
    expect((await f.consultar(TENANT, PESSOA)).resumo).toMatchObject({
      nomeConfereDatavalid: true,
      nascimentoConfereDatavalid: false,
    });
  });

  it("recusa CPF inválido ou ausente antes de gastar consulta", async () => {
    let gastou = false;
    const f = new FonteObito({
      repositorio: repo(),
      cliente: {
        fornecedor: "F",
        consultar: async () => {
          gastou = true;
          return { consta: false, ano: null };
        },
      },
      dados: dados("11111111111"),
      agora,
    });
    await expect(f.consultar(TENANT, PESSOA)).rejects.toBeInstanceOf(ErroDiligencia);
    expect(gastou).toBe(false);
  });

  it("reaproveita o resultado dentro do prazo do cache", async () => {
    let chamadas = 0;
    const f = new FonteObito({
      repositorio: repo(),
      cliente: {
        fornecedor: "F",
        consultar: async () => {
          chamadas++;
          return { consta: false, ano: null };
        },
      },
      dados: dados(),
      agora,
    });
    await f.consultar(TENANT, PESSOA);
    const r = await f.consultar(TENANT, PESSOA);
    expect(chamadas).toBe(1);
    expect(r.resumo.doCache).toBe(true);
  });
});

describe("lista SDN da OFAC", () => {
  it("usa o mesmo cruzamento da ONU, com referências próprias", async () => {
    const f = new FonteSancoesOfac({
      cliente: {
        async obter() {
          return {
            geradaEm: "2026-11-20",
            registros: [{ referencia: "OFAC-123", tipo: "individuo", nomes: [nome], nascimentos: [], documentos: [] }],
          };
        },
      },
      dados: dados(),
      agora,
    });
    const r = (await f.consultar(TENANT, PESSOA)).resumo;
    expect(r).toMatchObject({ correspondencias: 1, correspondenciaForte: false, referenciasOfac: "OFAC-123" });
    expect(r).not.toHaveProperty("referenciasOnu");
  });
});
