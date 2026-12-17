import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { normalizarTenantUuid } from "./repositorio-helper.ts";

export const CLIMA_CONDICOES = ["limpo", "nublado", "chuvoso"] as const;
export type ClimaCondicao = (typeof CLIMA_CONDICOES)[number];

export const CONDICOES_TRABALHO = ["praticavel", "impraticavel", "parcial"] as const;
export type CondicaoTrabalho = (typeof CONDICOES_TRABALHO)[number];

export const STATUS_DIARIO_OBRA = ["rascunho", "submetido", "assinado"] as const;
export type StatusDiarioObra = (typeof STATUS_DIARIO_OBRA)[number];

export const efetivoDiarioSchema = z.object({
  categoria: z.enum(["proprio", "terceirizado"]),
  funcao: z.string().trim().min(2),
  quantidade: z.number().int().positive(),
  empresa: z.string().trim().optional(),
});
export type EfetivoDiario = z.infer<typeof efetivoDiarioSchema>;

export const equipamentoDiarioSchema = z.object({
  equipamento: z.string().trim().min(2),
  quantidade: z.number().int().positive(),
  status: z.enum(["operando", "ocioso", "manutencao"]),
});
export type EquipamentoDiario = z.infer<typeof equipamentoDiarioSchema>;

export const servicoExecutadoDiarioSchema = z.object({
  etapa: z.string().trim().min(2),
  descricao: z.string().trim().min(3),
  percentualAvancoDia: z.number().min(0).max(100).optional(),
});
export type ServicoExecutadoDiario = z.infer<typeof servicoExecutadoDiarioSchema>;

export const ocorrenciaDiarioSchema = z.object({
  tipo: z.enum(["acidente", "visita_fiscalizacao", "atraso_entrega", "vistoria", "geral"]),
  descricao: z.string().trim().min(3),
  acaoTomada: z.string().trim().optional(),
});
export type OcorrenciaDiario = z.infer<typeof ocorrenciaDiarioSchema>;

export const fotoDiarioSchema = z.object({
  id: z.string().default(() => randomUUID()),
  descricao: z.string().trim().min(2),
  urlOuBase64: z.string().optional(),
  sha256: z.string().optional(),
});
export type FotoDiario = z.infer<typeof fotoDiarioSchema>;

export const assinaturaDiarioSchema = z.object({
  assinadoPor: z.string().trim().min(2),
  cargo: z.string().trim().min(2),
  registroProfissional: z.string().trim().min(2),
  dataHoraUtc: z.string(),
  hashSha256: z.string(),
  certificadoTipo: z.enum(["avancada_lei_14063", "icp_brasil"]).default("avancada_lei_14063"),
  ipOrigem: z.string().optional(),
});
export type AssinaturaDiario = z.infer<typeof assinaturaDiarioSchema>;

export const diarioObraSchema = z.object({
  id: z.string().default(() => randomUUID()),
  sequencial: z.number().int().positive(),
  numeroBdo: z.string(),
  tenantId: z.string(),
  empresaId: z.string(),
  obraId: z.string(),
  obraNome: z.string().trim().min(1),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  climaManha: z.enum(CLIMA_CONDICOES),
  climaTarde: z.enum(CLIMA_CONDICOES),
  condicaoTrabalho: z.enum(CONDICOES_TRABALHO),
  efetivo: z.array(efetivoDiarioSchema).default([]),
  equipamentos: z.array(equipamentoDiarioSchema).default([]),
  servicosExecutados: z.array(servicoExecutadoDiarioSchema).default([]),
  ocorrencias: z.array(ocorrenciaDiarioSchema).default([]),
  fotos: z.array(fotoDiarioSchema).default([]),
  responsavelTecnico: z.object({
    nome: z.string().trim().min(2),
    cargo: z.string().trim().min(2),
    registroProfissional: z.string().trim().optional(),
  }),
  status: z.enum(STATUS_DIARIO_OBRA).default("rascunho"),
  assinatura: assinaturaDiarioSchema.optional(),
  sha256Conteudo: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type DiarioObra = z.infer<typeof diarioObraSchema>;

export const entradaCriarDiarioObra = z.object({
  obraId: z.string().trim().min(1),
  obraNome: z.string().trim().min(1),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  climaManha: z.enum(CLIMA_CONDICOES).default("limpo"),
  climaTarde: z.enum(CLIMA_CONDICOES).default("limpo"),
  condicaoTrabalho: z.enum(CONDICOES_TRABALHO).default("praticavel"),
  efetivo: z.array(efetivoDiarioSchema).default([]),
  equipamentos: z.array(equipamentoDiarioSchema).default([]),
  servicosExecutados: z.array(servicoExecutadoDiarioSchema).default([]),
  ocorrencias: z.array(ocorrenciaDiarioSchema).default([]),
  fotos: z.array(fotoDiarioSchema).default([]),
  responsavelTecnico: z.object({
    nome: z.string().trim().min(2),
    cargo: z.string().trim().default("Engenheiro Civil Residente"),
    registroProfissional: z.string().trim().optional(),
  }),
});
export type EntradaCriarDiarioObra = z.infer<typeof entradaCriarDiarioObra>;

export const entradaAssinarDiarioObra = z.object({
  id: z.string().uuid(),
  assinadoPor: z.string().trim().min(2),
  cargo: z.string().trim().min(2),
  registroProfissional: z.string().trim().min(2),
  ipOrigem: z.string().optional(),
});
export type EntradaAssinarDiarioObra = z.infer<typeof entradaAssinarDiarioObra>;

export interface ResumoDiarioObra {
  obraId: string;
  obraNome: string;
  totalDiariosRegistrados: number;
  diariosAssinados: number;
  diasPraticaveis: number;
  diasImpraticaveis: number;
  diasParciais: number;
  totalHomensDia: number;
  acidentesRegistrados: number;
  ultimoDiarioData?: string;
  taxaConformidadeAssinaturaPercentual: number;
}

// biome-ignore lint/complexity/noStaticOnlyClass: serviço singleton com repositório estático
export class ServicoDiarioObra {
  private static repositorio: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    if (repo) {
      ServicoDiarioObra.repositorio = repo;
    }
    ServicoDiarioObra.barramento = barramento;
  }

  static calcularHashConteudo(diario: Omit<DiarioObra, "assinatura" | "sha256Conteudo">): string {
    const canonico = JSON.stringify({
      sequencial: diario.sequencial,
      numeroBdo: diario.numeroBdo,
      obraId: diario.obraId,
      data: diario.data,
      climaManha: diario.climaManha,
      climaTarde: diario.climaTarde,
      condicaoTrabalho: diario.condicaoTrabalho,
      efetivo: diario.efetivo,
      equipamentos: diario.equipamentos,
      servicosExecutados: diario.servicosExecutados,
      ocorrencias: diario.ocorrencias,
      responsavelTecnico: diario.responsavelTecnico,
    });
    return createHash("sha256").update(canonico).digest("hex");
  }

  static async listar(
    tenantId: string,
    filtros?: {
      obraId?: string;
      dataInicio?: string;
      dataFim?: string;
      status?: StatusDiarioObra;
    },
  ): Promise<DiarioObra[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const doBanco = await ServicoDiarioObra.repositorio.transacao(tUuid, async (tx) =>
      tx.listar<DiarioObra>("construtora_diario_obra"),
    );

    let lista = doBanco;
    if (lista.length === 0 && process.env.NODE_ENV === "test" && ServicoDiarioObra.repositorio.modo === "memoria") {
      lista = ServicoDiarioObra.gerarIniciais(tenantId);
      await ServicoDiarioObra.repositorio.transacao(tUuid, async (tx) => {
        for (const item of lista) {
          await tx.salvar("construtora_diario_obra", item.id, item.empresaId, item);
        }
      });
    }

    if (filtros?.obraId) {
      lista = lista.filter((d) => d.obraId === filtros.obraId);
    }
    if (filtros?.status) {
      lista = lista.filter((d) => d.status === filtros.status);
    }
    if (filtros?.dataInicio) {
      lista = lista.filter((d) => d.data >= filtros.dataInicio!);
    }
    if (filtros?.dataFim) {
      lista = lista.filter((d) => d.data <= filtros.dataFim!);
    }

    return lista.sort((a, b) => b.data.localeCompare(a.data) || b.sequencial - a.sequencial);
  }

  static async obterPorId(tenantId: string, id: string): Promise<DiarioObra | undefined> {
    const lista = await ServicoDiarioObra.listar(tenantId);
    return lista.find((d) => d.id === id);
  }

  static async criar(tenantId: string, empresaId: string, entrada: EntradaCriarDiarioObra): Promise<DiarioObra> {
    const anteriores = await ServicoDiarioObra.listar(tenantId, { obraId: entrada.obraId });
    const sequencial = anteriores.length + 1;
    const dataLimpa = entrada.data.replace(/-/g, "");
    const numeroBdo = `BDO-${entrada.obraId.toUpperCase().slice(0, 10)}-${dataLimpa}-#${String(sequencial).padStart(3, "0")}`;
    const agora = new Date().toISOString();
    const id = randomUUID();

    const dadosParciais = {
      id,
      sequencial,
      numeroBdo,
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      data: entrada.data,
      climaManha: entrada.climaManha,
      climaTarde: entrada.climaTarde,
      condicaoTrabalho: entrada.condicaoTrabalho,
      efetivo: entrada.efetivo,
      equipamentos: entrada.equipamentos,
      servicosExecutados: entrada.servicosExecutados,
      ocorrencias: entrada.ocorrencias,
      fotos: entrada.fotos,
      responsavelTecnico: entrada.responsavelTecnico,
      status: "submetido" as StatusDiarioObra,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    const sha256 = ServicoDiarioObra.calcularHashConteudo(dadosParciais);
    const diario: DiarioObra = {
      ...dadosParciais,
      sha256Conteudo: sha256,
    };

    const tUuid = normalizarTenantUuid(tenantId);
    await ServicoDiarioObra.repositorio.transacao(tUuid, async (tx) => {
      await tx.salvar("construtora_diario_obra", diario.id, empresaId, diario);
    });

    if (ServicoDiarioObra.barramento) {
      try {
        await ServicoDiarioObra.barramento.publicar("construtora.bdo.diario_obra_registrado", tenantId, {
          diarioId: diario.id,
          numeroBdo: diario.numeroBdo,
          obraId: diario.obraId,
          data: diario.data,
          status: diario.status,
          sha256: sha256,
        });
      } catch (err) {
        console.warn(`[DiarioObra] Erro ao publicar no barramento: ${(err as Error).message}`);
      }
    }

    return diario;
  }

  static async assinar(tenantId: string, id: string, entrada: EntradaAssinarDiarioObra): Promise<DiarioObra> {
    const diario = await ServicoDiarioObra.obterPorId(tenantId, id);
    if (!diario) {
      throw new Error(`Diário de obra ${id} não encontrado.`);
    }
    if (diario.status === "assinado" && diario.assinatura) {
      return diario;
    }

    const agora = new Date().toISOString();
    const shaBase = diario.sha256Conteudo || ServicoDiarioObra.calcularHashConteudo(diario);
    const hashAssinatura = createHash("sha256")
      .update(`${shaBase}:${entrada.assinadoPor}:${entrada.registroProfissional}:${agora}`)
      .digest("hex");

    const diarioAssinado: DiarioObra = {
      ...diario,
      status: "assinado",
      assinatura: {
        assinadoPor: entrada.assinadoPor,
        cargo: entrada.cargo,
        registroProfissional: entrada.registroProfissional,
        dataHoraUtc: agora,
        hashSha256: hashAssinatura,
        certificadoTipo: "avancada_lei_14063",
        ipOrigem: entrada.ipOrigem || "127.0.0.1",
      },
      atualizadoEm: agora,
    };

    const tUuid = normalizarTenantUuid(tenantId);
    await ServicoDiarioObra.repositorio.transacao(tUuid, async (tx) => {
      await tx.salvar("construtora_diario_obra", diarioAssinado.id, diarioAssinado.empresaId, diarioAssinado);
    });

    if (ServicoDiarioObra.barramento) {
      try {
        await ServicoDiarioObra.barramento.publicar("construtora.bdo.diario_obra_assinado", tenantId, {
          diarioId: diarioAssinado.id,
          numeroBdo: diarioAssinado.numeroBdo,
          obraId: diarioAssinado.obraId,
          assinadoPor: entrada.assinadoPor,
          registroProfissional: entrada.registroProfissional,
          hashAssinatura,
        });
      } catch (err) {
        console.warn(`[DiarioObra] Erro ao publicar assinatura no barramento: ${(err as Error).message}`);
      }
    }

    return diarioAssinado;
  }

  static async obterResumoObra(tenantId: string, obraId: string): Promise<ResumoDiarioObra> {
    const diarios = await ServicoDiarioObra.listar(tenantId, { obraId });
    const totalDiarios = diarios.length;
    const assinados = diarios.filter((d) => d.status === "assinado").length;
    const praticaveis = diarios.filter((d) => d.condicaoTrabalho === "praticavel").length;
    const impraticaveis = diarios.filter((d) => d.condicaoTrabalho === "impraticavel").length;
    const parciais = diarios.filter((d) => d.condicaoTrabalho === "parcial").length;

    let totalHomensDia = 0;
    let acidentes = 0;
    for (const d of diarios) {
      for (const ef of d.efetivo) {
        totalHomensDia += ef.quantidade;
      }
      for (const oc of d.ocorrencias) {
        if (oc.tipo === "acidente") {
          acidentes += 1;
        }
      }
    }

    const obraNome = diarios[0]?.obraNome || "Obra Guimarães";
    const ultimoDiario = diarios[0]?.data;
    const taxa = totalDiarios > 0 ? Math.round((assinados / totalDiarios) * 1000) / 10 : 0;

    return {
      obraId,
      obraNome,
      totalDiariosRegistrados: totalDiarios,
      diariosAssinados: assinados,
      diasPraticaveis: praticaveis,
      diasImpraticaveis: impraticaveis,
      diasParciais: parciais,
      totalHomensDia,
      acidentesRegistrados: acidentes,
      ultimoDiarioData: ultimoDiario,
      taxaConformidadeAssinaturaPercentual: taxa,
    };
  }

  static gerarIniciais(tenantId: string): DiarioObra[] {
    const empresaId = "emp-guimaraes-construtora-01";
    return [
      {
        id: "d1000000-0000-0000-0000-000000000001",
        sequencial: 1,
        numeroBdo: "BDO-TARUMA-20261110-#001",
        tenantId,
        empresaId,
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Bloco A",
        data: "2026-11-10",
        climaManha: "limpo",
        climaTarde: "limpo",
        condicaoTrabalho: "praticavel",
        efetivo: [
          {
            categoria: "proprio",
            funcao: "Encarregado Geral",
            quantidade: 1,
            empresa: "Guimarães Construtora & Engenharia",
          },
          { categoria: "proprio", funcao: "Pedreiro", quantidade: 6, empresa: "Guimarães Construtora & Engenharia" },
          { categoria: "proprio", funcao: "Servente", quantidade: 8, empresa: "Guimarães Construtora & Engenharia" },
          { categoria: "terceirizado", funcao: "Armador", quantidade: 4, empresa: "Aço & Forma Estruturas" },
        ],
        equipamentos: [
          { equipamento: "Betoneira 400L", quantidade: 2, status: "operando" },
          { equipamento: "Guincho de Coluna 500kg", quantidade: 1, status: "operando" },
          { equipamento: "Vibrador de Imersão", quantidade: 3, status: "operando" },
        ],
        servicosExecutados: [
          {
            etapa: "Superestrutura",
            descricao: "Concretagem de 4 pilares do 2º pavimento com concreto FCK 25 MPa",
            percentualAvancoDia: 2.5,
          },
          {
            etapa: "Alvenaria",
            descricao: "Levantamento de alvenaria de vedação no térreo (apartamentos 101 e 102)",
            percentualAvancoDia: 3.0,
          },
        ],
        ocorrencias: [
          {
            tipo: "vistoria",
            descricao: "Vistoria técnica de armaduras aprovada sem ressalvas pelo calculista estrutural.",
          },
        ],
        fotos: [
          {
            id: "f1",
            descricao: "Concretagem dos pilares P12 e P13",
            urlOuBase64: "https://guimaraes.kytto.com.br/fotos/bdo-taruma-p12.jpg",
          },
        ],
        responsavelTecnico: {
          nome: "Engenheiro Civil Residente",
          cargo: "Responsável Técnico da Obra",
          registroProfissional: "CREA-MT 12345/D",
        },
        status: "assinado",
        assinatura: {
          assinadoPor: "Engenheiro Civil Residente",
          cargo: "Responsável Técnico da Obra",
          registroProfissional: "CREA-MT 12345/D",
          dataHoraUtc: "2026-11-10T18:30:00.000Z",
          hashSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
          certificadoTipo: "avancada_lei_14063",
          ipOrigem: "177.100.20.15",
        },
        sha256Conteudo: "a4f89d912389fedcba09876543210123456789abcdef0123456789abcdef0123",
        criadoEm: "2026-11-10T17:45:00.000Z",
        atualizadoEm: "2026-11-10T18:30:00.000Z",
      },
      {
        id: "d1000000-0000-0000-0000-000000000002",
        sequencial: 2,
        numeroBdo: "BDO-TARUMA-20261111-#002",
        tenantId,
        empresaId,
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Bloco A",
        data: "2026-11-11",
        climaManha: "nublado",
        climaTarde: "chuvoso",
        condicaoTrabalho: "parcial",
        efetivo: [
          {
            categoria: "proprio",
            funcao: "Encarregado Geral",
            quantidade: 1,
            empresa: "Guimarães Construtora & Engenharia",
          },
          { categoria: "proprio", funcao: "Pedreiro", quantidade: 5, empresa: "Guimarães Construtora & Engenharia" },
          { categoria: "proprio", funcao: "Servente", quantidade: 6, empresa: "Guimarães Construtora & Engenharia" },
        ],
        equipamentos: [
          { equipamento: "Betoneira 400L", quantidade: 2, status: "ocioso" },
          { equipamento: "Guincho de Coluna 500kg", quantidade: 1, status: "operando" },
        ],
        servicosExecutados: [
          {
            etapa: "Instalações Hidráulicas",
            descricao: "Passagem de tubulação de esgoto e água fria no térreo (área coberta)",
            percentualAvancoDia: 1.8,
          },
        ],
        ocorrencias: [
          {
            tipo: "geral",
            descricao: "Chuva intensa no período vespertino (14h às 17h); equipe remanejada para instalações internas.",
          },
        ],
        fotos: [],
        responsavelTecnico: {
          nome: "Engenheiro Civil Residente",
          cargo: "Responsável Técnico da Obra",
          registroProfissional: "CREA-MT 12345/D",
        },
        status: "assinado",
        assinatura: {
          assinadoPor: "Engenheiro Civil Residente",
          cargo: "Responsável Técnico da Obra",
          registroProfissional: "CREA-MT 12345/D",
          dataHoraUtc: "2026-11-11T18:15:00.000Z",
          hashSha256: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
          certificadoTipo: "avancada_lei_14063",
          ipOrigem: "177.100.20.15",
        },
        sha256Conteudo: "c8e3123456789abcdef0123456789abcdef0123456789abcdef0123456789abc",
        criadoEm: "2026-11-11T17:30:00.000Z",
        atualizadoEm: "2026-11-11T18:15:00.000Z",
      },
    ];
  }
}
