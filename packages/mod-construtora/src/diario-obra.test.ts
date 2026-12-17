import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria } from "@plataforma/modulo-sdk";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoDiarioObra } from "./diario-obra.ts";

describe("Boletim Diário de Obra (BDO) Assinado - Onda 1 Construtora", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  const empresaId = "emp-guimaraes-construtora-01";
  let repo: RegistrosMemoria;
  let barramento: BarramentoMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    barramento = new BarramentoMemoria();
    ServicoDiarioObra.configurar(repo, barramento);
  });

  it("deve carregar diários iniciais quando vazio em modo teste", async () => {
    const lista = await ServicoDiarioObra.listar(tenantId);
    expect(lista.length).toBeGreaterThanOrEqual(2);
    expect(lista[0]?.obraId).toBe("obra-taruma-01");
    expect(lista[0]?.status).toBe("assinado");
    expect(lista[0]?.assinatura).toBeDefined();
    expect(lista[0]?.assinatura?.registroProfissional).toBe("CREA-MT 12345/D");
  });

  it("deve criar um novo diário de obra com hash de conteúdo SHA-256 e status submetido", async () => {
    const novo = await ServicoDiarioObra.criar(tenantId, empresaId, {
      obraId: "obra-manaca-02",
      obraNome: "Residencial Manacá",
      data: "2026-11-16",
      climaManha: "limpo",
      climaTarde: "nublado",
      condicaoTrabalho: "praticavel",
      efetivo: [
        { categoria: "proprio", funcao: "Pedreiro", quantidade: 4 },
        { categoria: "proprio", funcao: "Servente", quantidade: 5 },
      ],
      equipamentos: [{ equipamento: "Betoneira 400L", quantidade: 1, status: "operando" }],
      servicosExecutados: [{ etapa: "Fundação", descricao: "Escavação de 6 sapatas isoladas", percentualAvancoDia: 5 }],
      ocorrencias: [],
      fotos: [],
      responsavelTecnico: {
        nome: "Engenheiro Fiscal",
        cargo: "Engenheiro de Obra",
        registroProfissional: "CREA-MT 98765/D",
      },
    });

    expect(novo.id).toBeDefined();
    expect(novo.sequencial).toBe(1);
    expect(novo.numeroBdo).toContain("BDO-OBRA-MANAC");
    expect(novo.status).toBe("submetido");
    expect(novo.sha256Conteudo).toBeDefined();
    expect(novo.sha256Conteudo?.length).toBe(64);
  });

  it("deve assinar eletronicamente o diário com assinatura avançada (Lei 14.063/2020)", async () => {
    const novo = await ServicoDiarioObra.criar(tenantId, empresaId, {
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã",
      data: "2026-11-15",
      climaManha: "limpo",
      climaTarde: "limpo",
      condicaoTrabalho: "praticavel",
      efetivo: [{ categoria: "proprio", funcao: "Encarregado", quantidade: 1 }],
      equipamentos: [],
      servicosExecutados: [{ etapa: "Alvenaria", descricao: "Vergas e contravergas", percentualAvancoDia: 1 }],
      ocorrencias: [],
      fotos: [],
      responsavelTecnico: {
        nome: "Engenheiro Residente",
        cargo: "Responsável Técnico",
        registroProfissional: "CREA-MT 12345/D",
      },
    });

    expect(novo.status).toBe("submetido");

    const assinado = await ServicoDiarioObra.assinar(tenantId, novo.id, {
      id: novo.id,
      assinadoPor: "Engenheiro Residente",
      cargo: "Responsável Técnico",
      registroProfissional: "CREA-MT 12345/D",
      ipOrigem: "189.40.10.22",
    });

    expect(assinado.status).toBe("assinado");
    expect(assinado.assinatura).toBeDefined();
    expect(assinado.assinatura?.assinadoPor).toBe("Engenheiro Residente");
    expect(assinado.assinatura?.registroProfissional).toBe("CREA-MT 12345/D");
    expect(assinado.assinatura?.hashSha256.length).toBe(64);
    expect(assinado.assinatura?.certificadoTipo).toBe("avancada_lei_14063");
  });

  it("deve gerar resumo consolidado da obra com indicadores de conformidade e acidentes", async () => {
    const resumo = await ServicoDiarioObra.obterResumoObra(tenantId, "obra-taruma-01");
    expect(resumo.obraId).toBe("obra-taruma-01");
    expect(resumo.totalDiariosRegistrados).toBeGreaterThanOrEqual(2);
    expect(resumo.diariosAssinados).toBeGreaterThanOrEqual(2);
    expect(resumo.taxaConformidadeAssinaturaPercentual).toBeGreaterThanOrEqual(90);
    expect(resumo.acidentesRegistrados).toBe(0);
    expect(resumo.totalHomensDia).toBeGreaterThan(0);
  });
});
