import { randomUUID } from "node:crypto";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloCrm } from "./index.ts";
import { CRITERIOS_FRENTE } from "./negocios.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011",
  U = "00000000-0000-4000-8000-000000000021";
function preparar() {
  const m = criarModuloCrm({
    agora: () => new Date("2026-10-26T15:00:00Z"),
    negocios: {
      empresas: async () => [{ id: E, nome: "Empresa fictícia", origem: "imobiliaria" }],
      responsaveis: async () => [{ id: U, nome: "Responsável fictício" }],
      fontes: async () => [],
    },
  });
  const ctx = {
    tenantId: T,
    usuarioId: U,
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  return {
    m,
    admin: m.router.createCaller({ ...ctx, permissoes: new Set(["*"]) }),
    leitor: m.router.createCaller({ ...ctx, permissoes: new Set(["crm.comercial.ler"]) }),
    financeiro: m.router.createCaller({ ...ctx, permissoes: new Set(["portal.financeiro"]) }),
    ctx,
  };
}
const entrada = () => ({
  chave: randomUUID(),
  versao: "v1",
  frente: "recuperar_carteira" as const,
  titulo: "Negócio fictício documentado",
  descricao: "Oportunidade fictícia com fonte declarada",
  cidade: "Tangará da Serra",
  referencia: "Documento fictício",
  url: "/plataforma/negocios",
  observadoEm: "2026-10-26T12:00:00Z",
  natureza: "manual" as const,
  pendencias: [],
});
describe("Autorização das oportunidades", () => {
  it("bloqueia empresa alheia, pessoa sem vínculo, responsável inativo e escrita por leitor", async () => {
    const { admin, leitor } = preparar();
    await expect(admin.negocios.painel({ empresaId: U })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(leitor.negocios.criar({ empresaId: E, dados: entrada() })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(admin.negocios.criar({ empresaId: E, dados: { ...entrada(), pessoaId: U } })).rejects.toThrow(
      "Cadastro não vinculado",
    );
    const n = await admin.negocios.criar({ empresaId: E, dados: entrada() });
    await expect(
      admin.negocios.qualificar({
        empresaId: E,
        id: n.id,
        dados: { versao: n.versao, responsavelId: E, prazo: "2026-11-01", criterios: [] },
      }),
    ).rejects.toThrow("Responsável");
    await expect(admin.negocios.criar({ empresaId: E, dados: { ...entrada(), frente: "licitacao" } })).rejects.toThrow(
      "Frente incompatível",
    );
  });
  it("retira livro financeiro da resposta de leitura e exige permissão financeira para movimentos", async () => {
    const { admin, leitor, financeiro } = preparar();
    let n = await admin.negocios.criar({ empresaId: E, dados: entrada() });
    n = await admin.negocios.qualificar({
      empresaId: E,
      id: n.id,
      dados: {
        versao: n.versao,
        responsavelId: U,
        prazo: "2026-11-01",
        criterios: CRITERIOS_FRENTE.recuperar_carteira.map((chave) => ({
          chave,
          evidencia: "Conferência fictícia documentada",
        })),
      },
    });
    n = await admin.negocios.propor({
      empresaId: E,
      id: n.id,
      dados: {
        versao: n.versao,
        referencia: "Proposta fictícia",
        evidencia: "Proposta fictícia conferida",
        receitaEstimadaCentavos: 10000,
        custoEstimadoCentavos: 0,
        validade: "2026-11-01",
      },
    });
    n = await financeiro.negocios.contratar({
      empresaId: E,
      id: n.id,
      dados: {
        versao: n.versao,
        referencia: "Contrato fictício",
        evidencia: "Contrato fictício conferido",
        data: "2026-10-26",
        receitaCentavos: 10000,
        naturezaReceita: "comissao",
        modo: "manual",
      },
    });
    n = await admin.negocios.movimentar({
      empresaId: E,
      id: n.id,
      dados: {
        versao: n.versao,
        chave: randomUUID(),
        tipo: "recebimento",
        valorCentavos: 1000,
        data: "2026-10-26",
        evidencia: "Comprovante fictício PRIVADO",
      },
    });
    const p = await leitor.negocios.painel({ empresaId: E });
    expect(p.financeiro).toBeNull();
    expect(p.oportunidades[0]!.movimentos).toEqual([]);
    expect(p.oportunidades[0]!.contrato).not.toHaveProperty("receitaCentavos");
    expect(JSON.stringify(p)).not.toContain("PRIVADO");
    await expect(
      leitor.negocios.movimentar({
        empresaId: E,
        id: n.id,
        dados: {
          versao: n.versao,
          chave: randomUUID(),
          tipo: "custo",
          valorCentavos: 1000,
          data: "2026-10-26",
          evidencia: "Comprovante fictício",
        },
      }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
  it("não expõe erro SQL nem permite fonte manual fingir integração pública", async () => {
    const { admin } = preparar();
    await expect(
      admin.negocios.criar({ empresaId: E, dados: { ...entrada(), natureza: "referencia_publica" } }),
    ).rejects.toThrow("natureza manual");
  });
});
it("parceria externa exige autorização documentada antes de qualificar", async () => {
  const { admin } = preparar();
  const n = await admin.negocios.criar({ empresaId: E, dados: { ...entrada(), frente: "parceria_mercado" } });
  await expect(
    admin.negocios.qualificar({
      empresaId: E,
      id: n.id,
      dados: {
        versao: n.versao,
        responsavelId: U,
        prazo: "2026-11-01",
        proximaAcao: "Conferir parceria fictícia",
        criterios: ["interesse", "disponibilidade", "documentacao"].map((chave) => ({
          chave: chave as "interesse" | "disponibilidade" | "documentacao",
          evidencia: "Conferência fictícia documentada",
        })),
      },
    }),
  ).rejects.toThrow("Confira todos os critérios");
});
