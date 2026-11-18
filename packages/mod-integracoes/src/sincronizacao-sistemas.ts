import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos, EventoDominio } from "@plataforma/modulo-sdk";
import { z } from "zod";

/**
 * Eventos oficiais trocados de forma assíncrona e orientada a eventos internos
 * entre os subsistemas Diretório Interno e Ultra, preservando isolamento por tenant.
 */
export const EVENTOS_SISTEMAS = {
  nossaGenteColaborador: "sistema.nossagente.colaborador.atualizado",
  nossaGenteEscala: "sistema.nossagente.escala.atualizada",
  nossaGenteBeneficiario: "sistema.nossagente.beneficiario.sincronizado",
  ultraOperacao: "sistema.ultra.operacao.sincronizada",
  ultraSuprimento: "sistema.ultra.suprimento.entregue",
  ultraCompradorTerreno: "sistema.ultra.comprador_terreno.sincronizado",
} as const;

export type TipoEventoSistema = (typeof EVENTOS_SISTEMAS)[keyof typeof EVENTOS_SISTEMAS];

export const esquemaColaboradorNossaGente = z.object({
  colaboradorId: z.string().min(2).max(100),
  nome: z.string().min(2).max(150),
  cargo: z.string().min(2).max(100),
  departamento: z.enum(["engenharia", "suprimentos", "comercial", "operacoes", "diretoria"]),
  registroProfissional: z.string().max(50).optional(),
  unidadeAlocada: z.string().min(2).max(100),
  ativo: z.boolean(),
  atualizadoEm: z.string(),
});

export const esquemaEscalaNossaGente = z.object({
  escalaId: z.string().min(2).max(100),
  local: z.string().min(2).max(120),
  tipo: z.enum(["plantao_imobiliario", "fiscalizacao_canteiro", "recebimento_suprimentos"]),
  colaboradoresIds: z.array(z.string().min(2).max(100)).min(1),
  inicioEm: z.string(),
  terminoEm: z.string(),
});

export const esquemaOperacaoUltra = z.object({
  operacaoId: z.string().min(2).max(100),
  empreendimentoId: z.string().min(2).max(100),
  nomeEmpreendimento: z.string().min(2).max(150),
  tipo: z.enum(["loteamento", "edificacao_residencial", "obra_comercial"]),
  avancoFisicoPercentual: z.number().min(0).max(100),
  medicaoFinanceiraReais: z.number().min(0),
  unidadesDisponiveis: z.number().int().min(0),
  unidadesVendidas: z.number().int().min(0),
  dataMedicao: z.string(),
});

export const esquemaSuprimentoUltra = z.object({
  suprimentoId: z.string().min(2).max(100),
  pedidoId: z.string().min(2).max(100),
  obraDestino: z.string().min(2).max(120),
  fornecedorNome: z.string().min(2).max(150),
  cnpjFornecedor: z.string().max(20).optional(),
  itensEntregues: z.array(
    z.object({
      codigoItem: z.string().min(1).max(50),
      descricao: z.string().min(2).max(200),
      ncm: z.string().max(12).optional(),
      quantidade: z.number().positive(),
      unidade: z.string().max(10),
      conferido: z.boolean(),
    }),
  ),
  notaFiscal: z.string().max(50).optional(),
  recebidoEm: z.string(),
  conferenteId: z.string().max(100),
  imagemComprovanteHash: z.string().max(64).optional(),
});

export const esquemaBeneficiarioNossaGente = z.object({
  beneficiarioId: z.string().min(2).max(100),
  nome: z.string().min(2).max(150),
  cpf: z.string().min(11).max(18),
  cargo: z.string().min(2).max(100),
  departamento: z.string().min(2).max(100),
  empresaVinculo: z.string().min(2).max(120),
  rendaMensalComprovada: z.number().positive(),
  potencialCreditoHabitacional: z.number().positive(),
  elegivelMcmvOuSbpe: z.enum(["MCMV_FAIXA_3", "SBPE_SAC", "SBPE_PRICE"]),
  cidadeLotacao: z.string().min(2).max(100),
  sincronizadoEm: z.string(),
});

export const esquemaCompradorTerrenoUltra = z.object({
  compradorId: z.string().min(2).max(100),
  nome: z.string().min(2).max(150),
  cpf: z.string().min(11).max(18),
  telefone: z.string().min(8).max(25),
  empreendimentoNome: z.string().min(2).max(150),
  identificacaoLote: z.string().min(2).max(100),
  areaLoteM2: z.number().positive(),
  valorAquisicaoLote: z.number().positive(),
  dataAquisicao: z.string(),
  perfilDemanda: z.enum(["construir_casa_propria", "investimento_locacao", "reforma_ampliacao"]),
  potencialOrcamentoConstrucao: z.number().positive(),
  sincronizadoEm: z.string(),
});

export interface RegistroCopiaSegura {
  id: string;
  tenantId: string;
  empresaId: string;
  sistemaOrigem: "nossa_gente" | "ultra";
  tipoDado: string;
  idReferencia: string;
  hashSha256: string;
  tamanhoBytes: number;
  metadados: Record<string, unknown>;
  armazenadoEm: string;
  autorId: string;
}

export interface StatusSincronizacaoInterna {
  ativo: boolean;
  modo: string;
  totalEventosTrafegados: number;
  totalCopiasArmazenadas: number;
  ultimoEvento: {
    tipo: string;
    sistema: string;
    ocorridoEm: string;
  } | null;
  metricasPorSistema: {
    nossaGente: {
      eventos: number;
      colaboradoresAtivos: number;
      beneficiariosCredito: number;
    };
    ultra: {
      eventos: number;
      operacoesSincronizadas: number;
      suprimentosConferidos: number;
      compradoresTerrenos: number;
    };
  };
  verificadoEm: string;
}

export class ServicoSincronizacaoInterna {
  private readonly repositorio: RepositorioRegistros;
  private readonly eventos: BarramentoEventos;
  private readonly agora: () => Date;

  constructor(repositorio: RepositorioRegistros, eventos: BarramentoEventos, agora: () => Date = () => new Date()) {
    this.repositorio = repositorio;
    this.eventos = eventos;
    this.agora = agora;
  }

  /**
   * Armazena cópia segura de dados e metadados de imagens com cálculo de hash criptográfico
   * garantindo proveniência, idempotência e integridade sem perda de dados.
   */
  async armazenarCopiaSegura(
    tenantId: string,
    empresaId: string,
    sistemaOrigem: "nossa_gente" | "ultra",
    tipoDado: string,
    idReferencia: string,
    conteudo: unknown,
    autorId = "sistema",
  ): Promise<RegistroCopiaSegura> {
    const jsonStr = JSON.stringify(conteudo);
    const hash = createHash("sha256").update(jsonStr).digest("hex");
    const bytes = Buffer.byteLength(jsonStr, "utf8");
    const agoraStr = this.agora().toISOString();
    const id = `copia_${sistemaOrigem}_${createHash("sha256").update(`${tenantId}:${empresaId}:${idReferencia}:${hash}`).digest("hex").slice(0, 16)}`;

    const registro: RegistroCopiaSegura = {
      id,
      tenantId,
      empresaId,
      sistemaOrigem,
      tipoDado,
      idReferencia,
      hashSha256: hash,
      tamanhoBytes: bytes,
      metadados:
        typeof conteudo === "object" && conteudo !== null ? (conteudo as Record<string, unknown>) : { conteudo },
      armazenadoEm: agoraStr,
      autorId,
    };

    await this.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("copia_segura_sistemas", `${empresaId}:${id}`, empresaId, registro);
    });

    return registro;
  }

  /**
   * Emite evento interno no barramento com proveniência estrita do subsistema emissor.
   */
  async sincronizarNossaGenteColaborador(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaColaboradorNossaGente>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaColaboradorNossaGente.parse(dados);
    await this.armazenarCopiaSegura(
      tenantId,
      empresaId,
      "nossa_gente",
      "colaborador",
      validado.colaboradorId,
      validado,
      autorId,
    );

    return this.eventos.publicar(
      EVENTOS_SISTEMAS.nossaGenteColaborador,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.colaboradorId,
        proveniencia: {
          sistema: "nossa_gente",
          registroId: validado.colaboradorId,
          versao: validado.atualizadoEm,
        },
      },
    );
  }

  async sincronizarNossaGenteEscala(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaEscalaNossaGente>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaEscalaNossaGente.parse(dados);
    await this.armazenarCopiaSegura(tenantId, empresaId, "nossa_gente", "escala", validado.escalaId, validado, autorId);

    return this.eventos.publicar(
      EVENTOS_SISTEMAS.nossaGenteEscala,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.escalaId,
        proveniencia: {
          sistema: "nossa_gente",
          registroId: validado.escalaId,
        },
      },
    );
  }

  async sincronizarUltraOperacao(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaOperacaoUltra>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaOperacaoUltra.parse(dados);
    await this.armazenarCopiaSegura(tenantId, empresaId, "ultra", "operacao", validado.operacaoId, validado, autorId);

    return this.eventos.publicar(
      EVENTOS_SISTEMAS.ultraOperacao,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.operacaoId,
        proveniencia: {
          sistema: "ultra",
          registroId: validado.operacaoId,
          versao: validado.dataMedicao,
        },
      },
    );
  }

  async sincronizarUltraSuprimento(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaSuprimentoUltra>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaSuprimentoUltra.parse(dados);
    await this.armazenarCopiaSegura(
      tenantId,
      empresaId,
      "ultra",
      "suprimento",
      validado.suprimentoId,
      validado,
      autorId,
    );

    return this.eventos.publicar(
      EVENTOS_SISTEMAS.ultraSuprimento,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.suprimentoId,
        proveniencia: {
          sistema: "ultra",
          registroId: validado.suprimentoId,
        },
      },
    );
  }

  /**
   * Consulta status operacional e auditoria da sincronização entre subsistemas.
   */
  async sincronizarNossaGenteBeneficiario(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaBeneficiarioNossaGente>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaBeneficiarioNossaGente.parse(dados);
    await this.armazenarCopiaSegura(
      tenantId,
      empresaId,
      "nossa_gente",
      "beneficiario",
      validado.beneficiarioId,
      validado,
      autorId,
    );
    return this.eventos.publicar(
      EVENTOS_SISTEMAS.nossaGenteBeneficiario,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.beneficiarioId,
        proveniencia: {
          sistema: "nossa_gente",
          registroId: validado.beneficiarioId,
          versao: validado.sincronizadoEm,
        },
      },
    );
  }

  async sincronizarUltraCompradorTerreno(
    tenantId: string,
    empresaId: string,
    dados: z.infer<typeof esquemaCompradorTerrenoUltra>,
    autorId = "sistema",
  ): Promise<EventoDominio> {
    const validado = esquemaCompradorTerrenoUltra.parse(dados);
    await this.armazenarCopiaSegura(
      tenantId,
      empresaId,
      "ultra",
      "comprador_terreno",
      validado.compradorId,
      validado,
      autorId,
    );
    return this.eventos.publicar(
      EVENTOS_SISTEMAS.ultraCompradorTerreno,
      tenantId,
      {
        empresaId,
        ...validado,
      },
      {
        id: randomUUID(),
        aggregateId: validado.compradorId,
        proveniencia: {
          sistema: "ultra",
          registroId: validado.compradorId,
          versao: validado.dataAquisicao,
        },
      },
    );
  }

  async obterStatus(tenantId: string, empresaId: string): Promise<StatusSincronizacaoInterna> {
    const copias = await this.repositorio.transacao(tenantId, (tx) =>
      tx.listar<RegistroCopiaSegura>("copia_segura_sistemas", empresaId),
    );

    const nossaGenteCopias = copias.filter((c) => c.sistemaOrigem === "nossa_gente");
    const ultraCopias = copias.filter((c) => c.sistemaOrigem === "ultra");

    const ordenadas = [...copias].sort((a, b) => b.armazenadoEm.localeCompare(a.armazenadoEm));
    const maisRecente = ordenadas[0] ?? null;

    return {
      ativo: true,
      modo: this.repositorio.modo,
      totalEventosTrafegados: copias.length,
      totalCopiasArmazenadas: copias.length,
      ultimoEvento: maisRecente
        ? {
            tipo: maisRecente.tipoDado,
            sistema: maisRecente.sistemaOrigem === "nossa_gente" ? "Diretório Interno" : "Ultra",
            ocorridoEm: maisRecente.armazenadoEm,
          }
        : null,
      metricasPorSistema: {
        nossaGente: {
          eventos: nossaGenteCopias.length,
          colaboradoresAtivos: nossaGenteCopias.filter((c) => c.tipoDado === "colaborador").length,
          beneficiariosCredito: nossaGenteCopias.filter((c) => c.tipoDado === "beneficiario").length,
        },
        ultra: {
          eventos: ultraCopias.length,
          operacoesSincronizadas: ultraCopias.filter((c) => c.tipoDado === "operacao").length,
          suprimentosConferidos: ultraCopias.filter((c) => c.tipoDado === "suprimento").length,
          compradoresTerrenos: ultraCopias.filter((c) => c.tipoDado === "comprador_terreno").length,
        },
      },
      verificadoEm: this.agora().toISOString(),
    };
  }
}
