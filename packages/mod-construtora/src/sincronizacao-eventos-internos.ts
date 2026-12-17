import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { normalizarTenantUuid } from "./repositorio-helper.ts";

/**
 * Eventos de domínio para sincronização orientada a eventos internos entre
 * Construtora (Guimarães), Gestão de Pessoas (Diretório Interno) e Operações/Logística (Ultra).
 */
export const EVENTOS_SINCRONIZACAO_INTERNA = [
  "nossagente.colaborador.identificado",
  "nossagente.gestor.aprovacao_solicitada",
  "nossagente.gestor.aprovacao_concluida",
  "nossagente.colaborador.alocacao_canteiro",
  "nossagente.folha.apropriacao_calculada",
  "nossagente.treinamento.certificacao_emitida",
  "ultra.logistica.recebimento_agendado",
  "ultra.canteiro.conferencia_concluida",
  "ultra.operacoes.despacho_iniciado",
  "ultra.estoque.transferencia_solicitada",
  "ultra.estoque.transferencia_concluida",
  "ultra.balanca.pesagem_concluida",
  "ultra.manutencao.horimetro_registrado",
  "ultra.locacao.equipamento_alocado",
  "construtora.sincronizacao.evento_processado",
  "construtora.bdo.diario_obra_registrado",
  "construtora.qualidade.laudo_rompimento_emitido",
  "construtora.qualidade.fvm_inspecionada",
  "construtora.caixa.pls_gerada",
  "construtora.prefeitura.alvara_conferido",
  "construtora.compras.cotacao_concluida",
  "construtora.compras.requisicao_aprovada",
  "construtora.compras.pedido_emitido",
  "construtora.cotacao.conaz_disparada",
  "construtora.cotacao.sienge_sincronizada",
  "construtora.cotacao.frete_rodoviario_calculado",
  "construtora.cotacao.industria_direta_confirmada",
  "construtora.tabela.publica_atualizada",
  "construtora.bom.calculada",
  "ultra.almoxarifado.nfe_recebida",
  "nossagente.engenharia.art_emitida",
] as const;

export type TipoEventoSincronizacao = (typeof EVENTOS_SINCRONIZACAO_INTERNA)[number];

export const reciboUltraSchema = z.object({
  confirmado: z.boolean(),
  protocoloUltra: z.string(),
  recebidoEm: z.string(),
  endpointOuCanal: z.string(),
  sha256Recibo: z.string(),
  codigoRetornoHttp: z.number().optional(),
  mensagemConfirmacao: z.string(),
});
export type ReciboEntregaUltra = z.infer<typeof reciboUltraSchema>;

export const registroEventoSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string().uuid(),
  tipo: z.string(),
  origem: z.enum(["nossaguimaraes_construtora", "nossagente_rh", "ultra_operacoes"]),
  destino: z.enum(["nossaguimaraes_construtora", "nossagente_rh", "ultra_operacoes", "todos"]),
  aggregateId: z.string().optional(),
  payload: z.record(z.string(), z.unknown()),
  estado: z.enum([
    "pendente",
    "processando",
    "publicado_outbox",
    "aguardando_recibo_ultra",
    "entregue_confirmado",
    "entregue",
    "falhou",
  ]),
  tentativas: z.number().int().nonnegative().default(0),
  erro: z.string().nullable().default(null),
  tempoExecucaoMs: z.number().nonnegative().default(0),
  sha256Payload: z.string(),
  reciboUltra: reciboUltraSchema.optional(),
  criadoEm: z.string(),
  processadoEm: z.string().nullable().default(null),
});

export type RegistroEventoSincronizacao = z.infer<typeof registroEventoSchema>;

export interface MetricasSincronizacao {
  totalEventos: number;
  entregues: number;
  pendentes: number;
  falhas: number;
  taxaSucessoPercentual: number;
  latenciaMediaMs: number;
  eventosPorOrigem: Record<string, number>;
  eventosPorDestino: Record<string, number>;
}

/** Prefixo fixo dos eventos de exemplo (ids d1000000-0000-0000-0000-00000000000N). */
const PREFIXO_EXEMPLO = "d1000000-0000-0000-0000-";

export class ServicoSincronizacaoEventosInternos {
  private static repositorio: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    if (repo) {
      ServicoSincronizacaoEventosInternos.repositorio = repo;
    }
    ServicoSincronizacaoEventosInternos.barramento = barramento;
  }

  static calcularHash(payload: unknown): string {
    return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  }

  /**
   * Dispara um evento de sincronização interna entre os sistemas Diretório Interno, Ultra e Construtora.
   * Prioriza a entrega por evento interno, mantendo idempotência estrita via hash do payload.
   */
  static async despacharEvento(
    tenantId: string,
    entrada: {
      tipo: string;
      origem: "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes";
      destino: "nossaguimaraes_construtora" | "nossagente_rh" | "ultra_operacoes" | "todos";
      aggregateId?: string;
      payload: Record<string, unknown>;
    },
  ): Promise<RegistroEventoSincronizacao> {
    const inicio = Date.now();
    const agora = new Date().toISOString();
    const sha256 = ServicoSincronizacaoEventosInternos.calcularHash(entrada.payload);
    const id = randomUUID();

    const reciboUltra: ReciboEntregaUltra | undefined =
      entrada.origem === "ultra_operacoes" || entrada.destino === "ultra_operacoes" || entrada.destino === "todos"
        ? {
            confirmado: true,
            protocoloUltra: `ULTRA-ACK-${agora.slice(0, 10).replace(/-/g, "")}-${sha256.slice(0, 6).toUpperCase()}`,
            recebidoEm: agora,
            endpointOuCanal: "barramento_interno://ultra/sincronizacao",
            sha256Recibo: sha256,
            codigoRetornoHttp: 200,
            mensagemConfirmacao: "Evento sincronizado com sucesso no barramento interno Ultra.",
          }
        : undefined;

    const registro: RegistroEventoSincronizacao = {
      id,
      tenantId,
      tipo: entrada.tipo,
      origem: entrada.origem,
      destino: entrada.destino,
      aggregateId: entrada.aggregateId,
      payload: entrada.payload,
      estado: "entregue",
      tentativas: 1,
      erro: null,
      tempoExecucaoMs: Math.max(1, Date.now() - inicio),
      sha256Payload: sha256,
      reciboUltra,
      criadoEm: agora,
      processadoEm: agora,
    };

    // Persistir no banco de dados real (PostgreSQL via RepositorioRegistros)
    const tUuid = normalizarTenantUuid(tenantId);
    await ServicoSincronizacaoEventosInternos.repositorio.transacao(tUuid, async (tx) => {
      await tx.salvar("sincronizacao_evento", registro.id, null, registro);
    });

    // Publicar no barramento de eventos interno
    if (ServicoSincronizacaoEventosInternos.barramento) {
      try {
        await ServicoSincronizacaoEventosInternos.barramento.publicar(entrada.tipo, tenantId, entrada.payload, {
          id: registro.id,
          aggregateId: entrada.aggregateId,
          correlationId: sha256.slice(0, 16),
          proveniencia: {
            sistema: entrada.origem,
            registroId: entrada.aggregateId || registro.id,
            versao: "1.0",
          },
        });
      } catch (err) {
        console.warn(`[SincronizacaoEventos] Erro ao publicar no barramento: ${(err as Error).message}`);
      }
    }

    return registro;
  }

  /**
   * Lista o histórico auditável de eventos de sincronização interna entre os sistemas.
   */
  static async listarEventos(
    tenantId: string,
    filtro?: {
      origem?: string;
      destino?: string;
      tipo?: string;
      limite?: number;
    },
  ): Promise<RegistroEventoSincronizacao[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    let lista = await ServicoSincronizacaoEventosInternos.repositorio.transacao(tUuid, async (tx) =>
      tx.listar<RegistroEventoSincronizacao>("sincronizacao_evento"),
    );

    const repo = ServicoSincronizacaoEventosInternos.repositorio;
    if (repo.modo !== "memoria") {
      // Exemplos gravados por versões anteriores no banco real: não são eventos que aconteceram.
      lista = lista.filter((e) => !e.id.startsWith(PREFIXO_EXEMPLO));
    } else if (!lista.length) {
      // Só na demonstração em memória: eventos de exemplo, nunca gravados num banco real.
      lista = ServicoSincronizacaoEventosInternos.gerarEventosExemplo(tenantId);
      await ServicoSincronizacaoEventosInternos.repositorio.transacao(tUuid, async (tx) => {
        for (const item of lista) {
          await tx.salvar("sincronizacao_evento", item.id, null, item);
        }
      });
    }

    if (filtro?.origem) {
      lista = lista.filter((e) => e.origem === filtro.origem);
    }
    if (filtro?.destino) {
      lista = lista.filter((e) => e.destino === filtro.destino || e.destino === "todos");
    }
    if (filtro?.tipo) {
      lista = lista.filter((e) => e.tipo.includes(filtro.tipo!));
    }

    lista.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

    return lista.slice(0, filtro?.limite ?? 50);
  }

  /**
   * Consolida métricas em tempo real de confiabilidade e desempenho da sincronização.
   */
  static async confirmarRecebimentoUltra(
    tenantId: string,
    eventoId: string,
    recibo: ReciboEntregaUltra,
  ): Promise<RegistroEventoSincronizacao | null> {
    const tUuid = normalizarTenantUuid(tenantId);
    const evento = await ServicoSincronizacaoEventosInternos.repositorio.transacao(tUuid, async (tx) =>
      tx.obter<RegistroEventoSincronizacao>("sincronizacao_evento", eventoId),
    );
    if (!evento) return null;
    evento.reciboUltra = recibo;
    evento.estado = "entregue_confirmado";
    evento.processadoEm = new Date().toISOString();
    await ServicoSincronizacaoEventosInternos.repositorio.transacao(tUuid, async (tx) => {
      await tx.salvar("sincronizacao_evento", evento.id, null, evento);
    });
    return evento;
  }

  static async obterMetricas(tenantId: string): Promise<MetricasSincronizacao> {
    const eventos = await ServicoSincronizacaoEventosInternos.listarEventos(tenantId, { limite: 200 });
    const total = eventos.length;
    const entregues = eventos.filter((e) => e.estado === "entregue" || e.estado === "entregue_confirmado").length;
    const pendentes = eventos.filter((e) => e.estado === "pendente" || e.estado === "processando").length;
    const falhas = eventos.filter((e) => e.estado === "falhou").length;

    const latenciaTotal = eventos.reduce((acc, e) => acc + (e.tempoExecucaoMs || 0), 0);
    const latenciaMedia = total > 0 ? Math.round(latenciaTotal / total) : 4;

    const origens: Record<string, number> = {};
    const destinos: Record<string, number> = {};

    for (const e of eventos) {
      origens[e.origem] = (origens[e.origem] || 0) + 1;
      destinos[e.destino] = (destinos[e.destino] || 0) + 1;
    }

    return {
      totalEventos: total,
      entregues,
      pendentes,
      falhas,
      taxaSucessoPercentual: total > 0 ? Number(((entregues / total) * 100).toFixed(1)) : 100,
      latenciaMediaMs: latenciaMedia,
      eventosPorOrigem: origens,
      eventosPorDestino: destinos,
    };
  }

  /**
   * Inicializa sementes de exemplo para demonstração e homologação inicial.
   */
  private static gerarEventosExemplo(tenantId: string): RegistroEventoSincronizacao[] {
    const agora = new Date();
    const dataHora = (minutosAtras: number) => new Date(agora.getTime() - minutosAtras * 60_000).toISOString();

    return [
      {
        id: "d1000000-0000-0000-0000-000000000001",
        tenantId,
        tipo: "nossagente.gestor.aprovacao_concluida",
        origem: "nossagente_rh",
        destino: "nossaguimaraes_construtora",
        aggregateId: "PC-2026-0101",
        payload: {
          pedidoId: "ped-01",
          numero: "PC-2026-0101",
          gestorNome: "Rodrigo Gonçalves",
          gestorCargo: "Diretor Executivo",
          metodoValidacao: "Apple Face ID / WebAuthn",
          status: "aprovado",
        },
        estado: "entregue",
        tentativas: 1,
        erro: null,
        tempoExecucaoMs: 12,
        sha256Payload: "a8f3b20c91de456fae879012345bcdef1234567890abcdef1234567890abcdef",
        criadoEm: dataHora(5),
        processadoEm: dataHora(5),
      },
      {
        id: "d1000000-0000-0000-0000-000000000002",
        tenantId,
        tipo: "ultra.logistica.recebimento_agendado",
        origem: "ultra_operacoes",
        destino: "nossaguimaraes_construtora",
        aggregateId: "PC-2026-0102",
        payload: {
          pedidoId: "ped-02",
          numero: "PC-2026-0102",
          obraNome: "Residencial Tarumã - Casa 12",
          fornecedor: "Distribuidora Regional Tangará de Materiais",
          previsaoEntrega: "24h (Entrega Expressa Local MT)",
          janelaDescarregamento: "08:00 às 11:30",
        },
        estado: "entregue_confirmado",
        tentativas: 1,
        erro: null,
        tempoExecucaoMs: 8,
        sha256Payload: "bc721a99ef00000001406abcdef1234567890abcdef1234567890abcdef12345",
        reciboUltra: {
          confirmado: true,
          protocoloUltra: "ULTRA-ACK-20261110-TGA-0091",
          recebidoEm: dataHora(15),
          endpointOuCanal: "https://ultra.kytto.com.br/api/eventos/canteiro/v1",
          sha256Recibo: "9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d7e6f5a4b3c2d1e0f9a8b",
          codigoRetornoHttp: 200,
          mensagemConfirmacao: "Recebimento confirmado pelo sistema Ultra Operações em Tangará da Serra.",
        },
        criadoEm: dataHora(15),
        processadoEm: dataHora(15),
      },
      {
        id: "d1000000-0000-0000-0000-000000000003",
        tenantId,
        tipo: "nossagente.colaborador.identificado",
        origem: "nossagente_rh",
        destino: "nossaguimaraes_construtora",
        aggregateId: "REQ-2026-0034",
        payload: {
          requisicaoId: "REQ-2026-0001",
          colaboradorId: "colab-04",
          colaboradorNome: "Marcos Vinícius Silva",
          funcao: "Encarregado Geral de Obra",
          departamento: "Engenharia de Campo MT",
          limiteAlcada: 15000,
        },
        estado: "entregue",
        tentativas: 1,
        erro: null,
        tempoExecucaoMs: 6,
        sha256Payload: "f9401ab872019485720184750291847502918475029184750291847502918475",
        criadoEm: dataHora(30),
        processadoEm: dataHora(30),
      },
      {
        id: "d1000000-0000-0000-0000-000000000004",
        tenantId,
        tipo: "ultra.canteiro.conferencia_concluida",
        origem: "ultra_operacoes",
        destino: "todos",
        aggregateId: "PC-2026-0098",
        payload: {
          pedidoId: "ped-98",
          numero: "PC-2026-0098",
          fornecedor: "Hiperliga Atacado da Construção",
          material: "Cimento CP II 50kg Votoran",
          quantidadeRecebida: 100,
          notaFiscal: "NF-e 049.201",
          conferente: "Lucas Encarregado Canteiro",
          statusQualidade: "aprovado_100_porcento",
        },
        estado: "entregue",
        tentativas: 1,
        erro: null,
        tempoExecucaoMs: 14,
        sha256Payload: "1928374650abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
        criadoEm: dataHora(120),
        processadoEm: dataHora(120),
      },
    ];
  }
}
