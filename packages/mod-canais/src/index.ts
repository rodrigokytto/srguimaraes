import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { NOME_SERVICO_CONTATOS, type ServicoContatos } from "@plataforma/mod-crm";
import {
  type ContextoPlataforma,
  type DependenciasModulo,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CentralAtendimento, type DependenciasCentral } from "./atendimento.ts";
import type { CerebroAtendimento } from "./bot.ts";
import { casitoBrain } from "./casito-brain-orchestrator.ts";
import { carregarExemplo } from "./exemplo.ts";
import type { AdaptadorWhatsApp } from "./meta.ts";
import { ESTADOS_CONVERSA, janelaAberta, janelaFechaEm, situacaoSla } from "./regras.ts";
import type { Roteamento } from "./roteamento.ts";
import { ServicoCanais } from "./servico.ts";
import {
  type ConteudoEnvio,
  type Conversa,
  canalEntrada,
  configuracaoEntrada,
  conteudoEnvio,
  ErroCanais,
  templateEntrada,
} from "./tipos.ts";

/** Serviço de avisos de serviço para outros módulos (ver ServicoCanais.avisar). */
export const NOME_SERVICO_AVISOS = "canais.avisos";

export { CentralAtendimento, MENSAGEM_OPTOUT, MENSAGEM_TRANSFERENCIA } from "./atendimento.ts";
export {
  baseConhecimentoPlataforma,
  type ResultadoConsultaConhecimento,
  TOPICOS_CANONICOS,
  type TopicoConhecimentoCanonica,
} from "./base-conhecimento-plataforma.ts";
export {
  AGENTE_ATENDENTE,
  type CerebroAtendimento,
  FERRAMENTAS_ATENDENTE,
  type MensagemModelo,
  PERMISSOES_AGENTE_ATENDENTE,
} from "./bot.ts";
export {
  CasitoBrainOrchestrator,
  CONFIG_WHATSAPP_CASA_NOVA,
  type ContextoDialogoCasito,
  casitoBrain,
  type EntradaProcessamentoMensagem,
  type SaidaProcessamentoCasito,
} from "./casito-brain-orchestrator.ts";
export {
  CasitoCerebroCognitivo,
  casitoCerebroCognitivo,
  type EventoLinhaDoTempoCliente,
  type FatoAprendidoCliente,
  type PerguntaCruzadaCluster,
  type ProntuarioCognitivoCliente,
  type ProximaMelhorAcaoCliente,
  type RegraPlaybookAutonomo,
  type StatusCerebroCasito,
} from "./casito-cerebro-cognitivo.ts";
export {
  CATALOGO_RESOLVE_SERVICOS,
  type ItemCatalogoResolveServicos,
  PROJETOS_CONSTRUTORA_CASA_NOVA,
  PRONTUARIOS_REAIS_INICIAIS,
  type ProjetoConstrutoraCasaNova,
} from "./casito-dados-reais.ts";
export {
  calcularSimulacaoCaixa,
  emitirOrdemServicoResolve,
  type ParametrosCalculoCaixa,
  type ParametrosOrdemServicoResolve,
  type ResultadoOrdemServicoResolve,
  type ResultadoSimulacaoCaixa,
} from "./casito-operacoes-reais.ts";
export {
  abrirNovaOrdemServicoReal,
  type ContratoCobrancaPosVenda,
  consultarCobrancaCliente,
  consultarObraCliente,
  consultarOsCliente,
  type ObraConstrutoraPosVenda,
  type OrdemServicoPosVenda,
  REPOSITORIO_CONTRATOS_POSVENDA,
  REPOSITORIO_OBRAS_POSVENDA,
  REPOSITORIO_OS_POSVENDA,
} from "./casito-posvenda-dados.ts";
export {
  analisarHomonimosEDiligenciaIa,
  BASE_HOMONIMOS_E_DILIGENCIA_IA,
  CATALOGO_PADRAO_TANGARA,
  type CandidatoHomonimoIa,
  type CertidoesDiligenciaIa,
  consultarBureauTangara,
  DOSSIES_BUREAU_TANGARA,
  type DocumentoOcrExtraido,
  type EstadoConversaIa,
  extrairCpf,
  extrairDataNascimento,
  extrairHorarioVisita,
  extrairIntencaoDocumento,
  extrairNomeTitularDocumento,
  formatarCpf,
  IaKyttoCasanova,
  type ImovelCatalogoKytto,
  type IntencaoDocumentoDetectada,
  iaKyttoCasanova,
  type MensagemEntradaIa,
  type PerguntaRefinamentoIa,
  type RegraAprendizadoHomologadaIa,
  type ResultadoDesambiguacaoIa,
  type ResultadoIaKytto,
  type VinculoCnpjIa,
  validarCpf,
  verificarDivergenciaTitularidade,
} from "./ia-kytto-casanova.ts";
export {
  type AgendamentoVisitaWhatsApp,
  CAMPANHAS_PADRAO_KYTTO,
  type CampanhaPromocionalWhatsApp,
  CONVERSAS_WHATSAPP_INICIAIS,
  type ConversaWhatsAppOficial,
  DICIONARIO_EMOJIS_CASITO,
  type EmojiCasitoItem,
  type LeadCapturadoWhatsApp,
  type MensagemWhatsAppOficial,
  PROMPT_SISTEMA_SUPER_HUMANO_CASITO,
  VISITAS_PADRAO_KYTTO,
} from "./ia-super-humana.ts";
export { type AdaptadorWhatsApp, ClienteCloudApi, type ResultadoEnvio, type SaidaMeta } from "./meta.ts";
export {
  type ConfigOrquestradorServidores,
  OrquestradorServidoresWhats,
  orquestradorServidores,
  type ServidorWhatsAppInfo,
} from "./orquestrador-servidores-whats.ts";
export {
  type MetricasProtecaoAntiMeta,
  ProtecaoAntiMetaEngine,
  protecaoAntiMeta,
  type ResultadoProcessamentoAntiMeta,
} from "./protecao-anti-meta.ts";
export * from "./regras.ts";
export { type Roteamento, RoteamentoMemoria, RoteamentoPostgres } from "./roteamento.ts";
export { ServicoCanais } from "./servico.ts";
export type { Canal, Conversa, Envio, Mensagem, Template } from "./tipos.ts";
export {
  type ConfigWaha,
  type EnvioRespostaWaha,
  type PareamentoCodigoRespostaWaha,
  type QrCodeRespostaWaha,
  type StatusSessaoWaha,
  WahaCliente,
  wahaCliente,
} from "./waha-cliente.ts";

export const PERMISSOES_CANAIS = ["canais.ler", "canais.atender", "canais.supervisionar", "canais.configurar"] as const;
export const EVENTOS_CANAIS = [
  "canais.mensagem.recebida",
  "canais.atendimento.encerrado",
  "canais.contato.optout",
] as const;

export interface ConfigCanais {
  repositorio: RepositorioRegistros;
  roteamento: Roteamento;
  /** Envio pela Cloud API. Nos testes, um adaptador falso; nunca a Meta real. */
  adaptador: AdaptadorWhatsApp;
  /** Leitura de segredo por nome (padrão: variável de ambiente). */
  segredo?: (nome: string) => string | undefined;
  cerebro?: CerebroAtendimento;
  transcrever?: (audio: Blob) => Promise<string>;
  /** Ferramentas dos módulos habilitados (o bot usa só as de leitura da lista do atendente). */
  ferramentas?: () => FerramentaAgente[];
  identificarPessoa?: DependenciasCentral["identificarPessoa"];
  /** Dados de exemplo identificados no primeiro acesso (só em memória). */
  exemplo?: boolean;
  agora?: () => Date;
}

type Ctx = ContextoPlataforma & { tenantId: string };
const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
const autorDe = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";

async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroCanais) throw new TRPCError({ code: e.codigo, message: e.message });
    if (e instanceof Error && e.message.includes("outra instalação"))
      throw new TRPCError({ code: "CONFLICT", message: e.message });
    throw e;
  }
}

export function criarModuloCanais(config: ConfigCanais) {
  const agora = config.agora ?? (() => new Date());
  const servico = new ServicoCanais(config.repositorio, agora);
  const segredo = config.segredo ?? ((nome: string) => process.env[nome] || undefined);
  let ferramentasPlataforma: FerramentaAgente[] = [];
  const central = new CentralAtendimento({
    servico,
    roteamento: config.roteamento,
    adaptador: config.adaptador,
    segredo,
    cerebro: config.cerebro,
    transcrever: config.transcrever,
    ferramentas: config.ferramentas ?? (() => ferramentasPlataforma),
    identificarPessoa: config.identificarPessoa,
    agora,
  });
  let listarAtendentes: (tenantId: string) => Promise<{ id: string; nome: string }[]> = async () => [];

  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria";
  const carregando = new Map<string, Promise<void>>();
  const preparar = async (t: string) => {
    if (!exemplo) return;
    let p = carregando.get(t);
    if (!p) {
      p = servico.listarCanais(t).then((c) => (c.length ? undefined : carregarExemplo(servico, t, agora())));
      carregando.set(t, p);
    }
    await p;
  };

  const conversa = async (t: string, id: string) => {
    const c = await servico.conversa(t, id);
    if (!c) throw new TRPCError({ code: "NOT_FOUND", message: "Conversa não encontrada." });
    return c;
  };
  /** Atendimento tem responsável: só ele (ou supervisão) age numa conversa já atribuída. */
  const exigirResponsavel = (ctx: Ctx, c: Conversa) => {
    if (c.responsavelId && c.responsavelId !== ctx.usuarioId && !tem(ctx, "canais.supervisionar"))
      throw new TRPCError({ code: "FORBIDDEN", message: "Esta conversa está com outro responsável." });
  };

  /** Resposta da equipe (tela ou agente com permissão): fila de saída + responsável + estado. */
  async function responder(ctx: Ctx, entrada: { id: string; chave: string; conteudo: ConteudoEnvio }) {
    const c = await conversa(ctx.tenantId, entrada.id);
    exigirResponsavel(ctx, c);
    if (c.estado === "encerrada") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Conversa encerrada." });
    let ativo = false;
    if (entrada.conteudo.tipo === "template") {
      const id = entrada.conteudo.templateId;
      const tpl = (await servico.listarTemplates(ctx.tenantId)).find((x) => x.id === id);
      if (tpl?.categoria === "marketing") {
        const existente = (await servico.listarEnvios(ctx.tenantId)).find((e) => e.chave === entrada.chave);
        if (existente && existente.conversaId !== c.id)
          throw new TRPCError({ code: "CONFLICT", message: "Chave pertence a outra conversa." });
        // O despacho sempre revalida consentimento. Replay da própria chave não é um novo contato.
        const v = existente ? { permitido: true } : await central.verificarAtivo(ctx.tenantId, c);
        if (!v.permitido)
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: `Mensagem ativa bloqueada: ${v.motivo}` });
        ativo = true;
      }
    }
    const autor = autorDe(ctx);
    const r = await regra(() =>
      servico.enfileirar(ctx.tenantId, {
        conversaId: c.id,
        chave: entrada.chave,
        conteudo: entrada.conteudo,
        autor,
        ativo,
      }),
    );
    if (r.novo)
      await servico.alterar(ctx.tenantId, c.id, autor, "respondida", (x) => {
        x.responsavelId ??= autor;
        x.estado = "aguardando_cliente";
        x.motivoFila = null;
      });
    const [enviado] = await central.processarFila(ctx.tenantId, r.envio.id);
    return enviado ?? r.envio;
  }

  const idConversa = z.object({ id: z.string().uuid() });
  const canaisRouter = router({
    resumo: procedimentoComPermissao("canais.ler").query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      const canais = await servico.listarCanais(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        exemplo,
        usuarioId: ctx.usuarioId,
        iaConfigurada: central.iaConfigurada,
        transcricaoConfigurada: central.transcricaoConfigurada,
        webhook: central.webhookConfigurado(),
        // Só o nome da referência do token; o valor nunca sai do servidor.
        canais: canais.map((c) => ({ ...c, configurado: central.canalConfigurado(c) })),
        templates: await servico.listarTemplates(ctx.tenantId),
        configuracao: await servico.configuracao(ctx.tenantId),
        atendentes: await listarAtendentes(ctx.tenantId).catch(() => []),
        estados: ESTADOS_CONVERSA,
        permissoes: {
          atender: tem(ctx, "canais.atender"),
          supervisionar: tem(ctx, "canais.supervisionar"),
          configurar: tem(ctx, "canais.configurar"),
        },
      };
    }),
    conversas: router({
      listar: procedimentoComPermissao("canais.ler")
        .input(
          z
            .object({
              empresaId: z.string().uuid().optional(),
              estado: z.enum([...ESTADOS_CONVERSA, "abertas"]).optional(),
              responsavel: z.string().min(1).max(100).optional(),
              sla: z.enum(["cumprido", "dentro", "vencendo", "estourado", "nao_se_aplica"]).optional(),
            })
            .optional(),
        )
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          // A lista mostra só o necessário para a fila: telefone mascarado, sem conteúdo de mensagem.
          return (await servico.listarConversas(ctx.tenantId, input ?? {}, ctx.usuarioId)).map((c) => ({
            id: c.id,
            protocolo: c.protocolo,
            canalId: c.canalId,
            empresaId: c.empresaId,
            nome: c.nomePerfil,
            telefoneFinal: c.telefone ? c.telefone.slice(-4) : "",
            estado: c.estado,
            responsavelId: c.responsavelId,
            motivoFila: c.motivoFila,
            abertaEm: c.abertaEm,
            ultimaMensagemEm: c.ultimaMensagemEm,
            naoLidas: c.naoLidas,
            sla: c.sla,
            janelaAberta: c.janelaAberta,
            pessoaVinculada: !!c.pessoaId,
            exemplo: !!c.exemplo,
          }));
        }),
      /** Abre a conversa: grava quem leu e quando (auditoria LGPD). */
      abrir: procedimentoComPermissao("canais.ler")
        .input(idConversa)
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.abrir(ctx.tenantId, input.id, autorDe(ctx)));
          const cfg = await servico.configuracao(ctx.tenantId);
          const now = agora();
          return {
            ...r,
            janela: {
              aberta: janelaAberta(r.conversa.ultimaEntradaEm, now),
              fechaEm: janelaFechaEm(r.conversa.ultimaEntradaEm),
            },
            sla: situacaoSla(r.conversa, cfg.slaPrimeiraRespostaMin, now),
          };
        }),
      leituras: procedimentoComPermissao("canais.supervisionar")
        .input(idConversa)
        .query(({ ctx, input }) => servico.leituras(ctx.tenantId, input.id)),
      assumir: procedimentoComPermissao("canais.atender")
        .input(idConversa)
        .mutation(async ({ ctx, input }) => {
          const c = await conversa(ctx.tenantId, input.id);
          exigirResponsavel(ctx, c);
          if (c.estado === "encerrada")
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Conversa encerrada." });
          return servico.alterar(ctx.tenantId, c.id, autorDe(ctx), "assumida", (x) => {
            x.responsavelId = autorDe(ctx);
            x.estado = "em_atendimento";
            x.motivoFila = null;
          });
        }),
      transferir: procedimentoComPermissao("canais.atender")
        .input(
          idConversa.extend({
            paraUsuarioId: z.string().min(1).max(100).nullable(),
            paraEmpresaId: z.string().uuid().optional(),
            motivo: z.string().trim().min(3).max(300),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const c = await conversa(ctx.tenantId, input.id);
          exigirResponsavel(ctx, c);
          if (c.estado === "encerrada")
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Conversa encerrada." });
          if (input.paraEmpresaId) {
            const empresas = new Set((await servico.listarCanais(ctx.tenantId)).map((x) => x.empresaId));
            if (!empresas.has(input.paraEmpresaId))
              throw new TRPCError({ code: "BAD_REQUEST", message: "Empresa sem número de atendimento cadastrado." });
          }
          const destino = [
            input.paraUsuarioId ? `responsável ${input.paraUsuarioId}` : "fila",
            input.paraEmpresaId && input.paraEmpresaId !== c.empresaId ? "outra empresa" : "",
          ]
            .filter(Boolean)
            .join(", ");
          return servico.alterar(
            ctx.tenantId,
            c.id,
            autorDe(ctx),
            "transferida",
            (x) => {
              x.responsavelId = input.paraUsuarioId;
              x.empresaId = input.paraEmpresaId ?? x.empresaId;
              x.estado = input.paraUsuarioId ? "em_atendimento" : "na_fila";
              x.motivoFila = input.paraUsuarioId ? null : input.motivo;
            },
            `${destino}: ${input.motivo}`,
          );
        }),
      encerrar: procedimentoComPermissao("canais.atender")
        .input(idConversa)
        .mutation(async ({ ctx, input }) => {
          const c = await conversa(ctx.tenantId, input.id);
          exigirResponsavel(ctx, c);
          if (c.estado === "encerrada") return c;
          const r = await servico.alterar(ctx.tenantId, c.id, autorDe(ctx), "encerrada", (x) => {
            x.estado = "encerrada";
            x.responsavelId ??= autorDe(ctx);
          });
          await ctx.eventos.publicar("canais.atendimento.encerrado", ctx.tenantId, {
            conversaId: r.id,
            canalId: r.canalId,
            empresaId: r.empresaId,
          });
          return r;
        }),
      nota: procedimentoComPermissao("canais.atender")
        .input(idConversa.extend({ texto: z.string().trim().min(1).max(2000) }))
        .mutation(async ({ ctx, input }) =>
          regra(() =>
            servico.anexarMensagem(ctx.tenantId, input.id, {
              direcao: "nota",
              tipo: "texto",
              texto: input.texto,
              midiaId: null,
              sensivel: null,
              wamid: null,
              envioId: null,
              autor: autorDe(ctx),
              em: agora().toISOString(),
            }),
          ),
        ),
      responder: procedimentoComPermissao("canais.atender")
        .input(idConversa.extend({ chave: z.string().min(8).max(100), conteudo: conteudoEnvio }))
        .mutation(({ ctx, input }) => responder(ctx, input)),
      simularRecebimento: procedimentoComPermissao("canais.atender")
        .input(
          z.object({
            canalId: z.string().uuid(),
            telefone: z.string().min(8).max(25),
            nomePerfil: z.string().min(1).max(100),
            texto: z.string().min(1).max(4096),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const canal = await servico.canal(ctx.tenantId, input.canalId);
          if (!canal) throw new TRPCError({ code: "NOT_FOUND", message: "Canal não encontrado." });
          const agoraStr = agora().toISOString();
          const wamid = `wamid.HBgL${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
          const waIdLimpo = input.telefone.replace(/\D/g, "");
          const r = await servico.receber(
            ctx.tenantId,
            canal,
            {
              phoneNumberId: canal.phoneNumberId,
              wamid,
              waId: waIdLimpo,
              nomePerfil: input.nomePerfil,
              em: agoraStr,
              tipo: "texto",
              texto: input.texto,
              midiaId: null,
            },
            {
              estadoInicial: "bot",
              pessoaId: null,
              sensivel: null,
            },
          );

          // Gera a resposta inteligente do Casito Super-Humano se o bot estiver ativo
          if (canal.botAtivo) {
            const saidaCasito = casitoBrain.processarMensagem({
              mensagem: input.texto,
              telefoneCliente: input.telefone,
              nomeCliente: input.nomePerfil,
            });
            await servico.anexarMensagem(ctx.tenantId, r.conversa.id, {
              wamid: `wamid.bot_${Date.now()}`,
              direcao: "saida",
              tipo: "texto",
              texto: saidaCasito.respostaTexto,
              midiaId: null,
              autor: "bot",
              em: new Date(Date.now() + 1000).toISOString(),
              sensivel: null,
              envioId: null,
              transcrita: false,
              expurgada: false,
            });
            await servico.alterar(ctx.tenantId, r.conversa.id, "bot", "respondida", (c) => {
              c.estado = "aguardando_cliente";
              c.primeiraRespostaEm ??= new Date(Date.now() + 1000).toISOString();
            });
          }

          const convAtualizada = await servico.conversa(ctx.tenantId, r.conversa.id);
          return { conversa: convAtualizada ?? r.conversa, mensagem: r.mensagem };
        }),
      iniciar: procedimentoComPermissao("canais.atender")
        .input(
          z.object({
            canalId: z.string().uuid(),
            telefone: z.string().min(8).max(25),
            nomePerfil: z.string().min(1).max(100),
            chave: z.string().min(8).max(100),
            conteudo: conteudoEnvio,
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const canal = await servico.canal(ctx.tenantId, input.canalId);
          if (!canal) throw new TRPCError({ code: "NOT_FOUND", message: "Canal não encontrado." });
          const agoraStr = agora().toISOString();
          const wamidInit = `wamid.init_${Date.now()}`;
          const r = await servico.receber(
            ctx.tenantId,
            canal,
            {
              phoneNumberId: canal.phoneNumberId,
              wamid: wamidInit,
              waId: input.telefone.replace(/\D/g, ""),
              nomePerfil: input.nomePerfil,
              em: agoraStr,
              tipo: "texto",
              texto: "[Atendimento iniciado pela equipe Casa Nova]",
              midiaId: null,
            },
            {
              estadoInicial: "em_atendimento",
              pessoaId: null,
              sensivel: null,
            },
          );
          const autor = autorDe(ctx);
          const rEnvio = await servico.enfileirar(ctx.tenantId, {
            conversaId: r.conversa.id,
            chave: input.chave,
            conteudo: input.conteudo,
            autor,
            ativo: false,
          });
          await servico.alterar(ctx.tenantId, r.conversa.id, autor, "iniciada", (x) => {
            x.responsavelId = autor;
            x.estado = "aguardando_cliente";
          });
          const [enviado] = await central.processarFila(ctx.tenantId, rEnvio.envio.id);
          return { conversa: r.conversa, envio: enviado ?? rEnvio.envio };
        }),
      sugerirRespostaIa: procedimentoComPermissao("canais.atender")
        .input(idConversa)
        .mutation(async ({ ctx, input }) => {
          const conv = await servico.conversa(ctx.tenantId, input.id);
          const msgs = await servico.mensagens(ctx.tenantId, input.id);
          const ultimaMsgEntrada = [...msgs].reverse().find((m) => m.direcao === "entrada")?.texto ?? "";

          const saida = casitoBrain.processarMensagem({
            mensagem:
              ultimaMsgEntrada || "Olá, gostaria de saber sobre as casas e terrenos da Casa Nova em Tangará da Serra.",
            telefoneCliente: conv?.telefone ?? "65900000001",
            nomeCliente: conv?.nomePerfil ?? "Cliente",
          });

          return {
            sugestao: saida.respostaTexto,
            acao: saida.acaoDeterminada ?? "nenhuma",
            audioTexto: saida.audioReadAloudTexto,
          };
        }),
      responderComIa: procedimentoComPermissao("canais.atender")
        .input(idConversa)
        .mutation(async ({ ctx, input }) => {
          const conv = await servico.conversa(ctx.tenantId, input.id);
          if (!conv) throw new TRPCError({ code: "NOT_FOUND", message: "Conversa não encontrada." });
          const msgs = await servico.mensagens(ctx.tenantId, input.id);
          const ultimaMsgEntrada =
            [...msgs].reverse().find((m) => m.direcao === "entrada")?.texto ??
            "Olá! Gostaria de informações sobre os imóveis e financiamento em Tangará da Serra.";

          const saida = casitoBrain.processarMensagem({
            mensagem: ultimaMsgEntrada,
            telefoneCliente: conv.telefone,
            nomeCliente: conv.nomePerfil ?? "Cliente",
          });

          const chave = `ia-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const rEnvio = await servico.enfileirar(ctx.tenantId, {
            conversaId: conv.id,
            chave,
            conteudo: { tipo: "texto", texto: saida.respostaTexto },
            autor: "bot",
            ativo: false,
          });
          await servico.alterar(ctx.tenantId, conv.id, "bot", "respondida", (c) => {
            c.estado = "aguardando_cliente";
            c.primeiraRespostaEm ??= agora().toISOString();
          });
          await central.processarFila(ctx.tenantId, rEnvio.envio.id);
          return {
            respostaTexto: saida.respostaTexto,
            acao: saida.acaoDeterminada ?? "nenhuma",
            audioTexto: saida.audioReadAloudTexto,
          };
        }),
    }),
    envios: router({
      conciliar: procedimentoComPermissao("canais.supervisionar")
        .input(
          z.object({
            id: z.string().uuid(),
            resultado: z.enum(["enviado", "nao_enviado"]),
            evidencia: z.string().trim().min(10).max(300),
            wamid: z.string().min(3).max(200).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const envio = await servico.conciliar(
            ctx.tenantId,
            input.id,
            input.resultado,
            input.evidencia,
            autorDe(ctx),
            input.wamid,
          );
          if (envio.ativo) {
            const contatos = ctx.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS);
            if (input.resultado === "enviado") await contatos.confirmar(ctx.tenantId, `canais:${envio.id}`);
            else await contatos.cancelar(ctx.tenantId, `canais:${envio.id}`);
          }
          return envio;
        }),
      listar: procedimentoComPermissao("canais.ler")
        .input(
          z
            .object({ estado: z.enum(["pendente", "enviando", "enviado", "entregue", "lido", "falhou"]).optional() })
            .optional(),
        )
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          const conversas = new Map(
            (await servico.listarConversas(ctx.tenantId, {}, ctx.usuarioId)).map((c) => [c.id, c.protocolo]),
          );
          return (await servico.listarEnvios(ctx.tenantId, input ?? {})).map((e) => ({
            ...e,
            protocolo: conversas.get(e.conversaId) ?? "",
          }));
        }),
      reprocessar: procedimentoComPermissao("canais.supervisionar")
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          await regra(() => servico.reprocessar(ctx.tenantId, input.id, autorDe(ctx)));
          const [r] = await central.processarFila(ctx.tenantId, input.id);
          return r ?? (await servico.listarEnvios(ctx.tenantId)).find((e) => e.id === input.id);
        }),
      processar: procedimentoComPermissao("canais.supervisionar").mutation(async ({ ctx }) => ({
        processados: (await central.processarFila(ctx.tenantId)).length,
      })),
    }),
    configuracao: router({
      salvarCanal: procedimentoComPermissao("canais.configurar")
        .input(canalEntrada)
        .mutation(({ ctx, input }) =>
          regra(async () => {
            const id = input.id ?? randomUUID();
            const atual = input.id ? await servico.canal(ctx.tenantId, input.id) : null;
            if (input.id && !atual) throw new ErroCanais("NOT_FOUND", "Canal não encontrado.");
            if (atual?.exemplo) throw new ErroCanais("BAD_REQUEST", "Canal de exemplo não pode ser alterado.");
            // Roteamento antes: número de outra instalação é recusado sem gravar o canal.
            await config.roteamento.registrar(ctx.tenantId, input.phoneNumberId, id);
            return servico.salvarCanal(ctx.tenantId, autorDe(ctx), input, id);
          }),
        ),
      salvarTemplate: procedimentoComPermissao("canais.configurar")
        .input(templateEntrada)
        .mutation(({ ctx, input }) => regra(() => servico.salvarTemplate(ctx.tenantId, autorDe(ctx), input))),
      salvar: procedimentoComPermissao("canais.configurar")
        .input(configuracaoEntrada)
        .mutation(({ ctx, input }) => servico.salvarConfiguracao(ctx.tenantId, autorDe(ctx), input)),
      expurgar: procedimentoComPermissao("canais.configurar").mutation(({ ctx }) => servico.expurgar(ctx.tenantId)),
      validarConexaoMeta: procedimentoComPermissao("canais.configurar")
        .input(
          z.object({
            phoneNumberId: z.string().regex(/^\d{6,30}$/, "phone_number_id deve conter apenas dígitos."),
            token: z.string().min(10, "Token deve ter no mínimo 10 caracteres."),
          }),
        )
        .mutation(async ({ input }) => {
          if (config.adaptador.consultarNumero) {
            return config.adaptador.consultarNumero({
              phoneNumberId: input.phoneNumberId,
              token: input.token,
            });
          }
          return { ok: false, erro: "A consulta de número na Graph API não está disponível neste ambiente." };
        }),
    }),
  });

  const ferramentaEnviar: FerramentaAgente = {
    nome: "canais_enviar_resposta",
    descricao:
      "Envia uma resposta de texto ao cliente numa conversa de WhatsApp aberta, só dentro da janela de 24 h desde a última mensagem dele. Fora da janela, recusa (exige template, escolhido por uma pessoa).",
    entrada: z.object({
      conversaId: z.string().uuid(),
      chave: z.string().min(8).max(100),
      texto: z.string().trim().min(1).max(4096),
    }),
    permissao: "canais.atender",
    efeitoColateral: true,
    async executar(ctx, bruto) {
      if (!tem(ctx, "canais.atender"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: canais.atender" });
      const e = bruto as { conversaId: string; chave: string; texto: string };
      const envio = await responder(ctx, {
        id: e.conversaId,
        chave: e.chave,
        conteudo: { tipo: "texto", texto: e.texto },
      });
      await ctx.eventos.publicar("agente.acao.executada", ctx.tenantId, {
        ator: ctx.usuarioId ?? "agente",
        acao: "canais_enviar_resposta",
        alvo: e.conversaId,
      });
      return { envioId: envio.id, estado: envio.estado };
    },
  };
  const ferramentaProtocolo: FerramentaAgente = {
    nome: "canais_status_protocolo",
    descricao:
      "Consulta a situação de um atendimento de WhatsApp pelo protocolo (ATD-AAAA-NNNNNN): estado, se tem responsável e datas. Não devolve mensagens nem telefone.",
    entrada: z.object({ protocolo: z.string().regex(/^ATD-\d{4}-\d{6}$/) }),
    permissao: "canais.ler",
    efeitoColateral: false,
    async executar(ctx, bruto) {
      if (!tem(ctx, "canais.ler"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: canais.ler" });
      const c = await servico.conversaPorProtocolo(ctx.tenantId, (bruto as { protocolo: string }).protocolo);
      if (!c) return { encontrado: false };
      return {
        encontrado: true,
        protocolo: c.protocolo,
        estado: c.estado,
        comResponsavel: !!c.responsavelId,
        abertaEm: c.abertaEm,
        encerradaEm: c.encerradaEm,
      };
    },
  };

  const comercial = {
    async preparar(
      ctx: Ctx,
      empresaId: string,
      pessoaId: string,
    ): Promise<{ disponivel: boolean; motivo: string; conversaId?: string }> {
      if (!tem(ctx, "canais.ler") || !tem(ctx, "canais.atender"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária para preparar atendimento WhatsApp." });
      const conversas = await servico.listarConversas(ctx.tenantId, { empresaId, estado: "abertas" }, ctx.usuarioId);
      const c = conversas.find(
        (c) =>
          c.pessoaId === pessoaId &&
          !c.expurgada &&
          (!c.responsavelId || c.responsavelId === ctx.usuarioId || tem(ctx, "canais.supervisionar")),
      );
      if (!c)
        return {
          disponivel: false,
          motivo:
            "Não há conversa aberta desta empresa disponível para seu usuário. Abra ou atribua o atendimento na central; nada foi enviado.",
        };
      const canal = await servico.canal(ctx.tenantId, c.canalId);
      if (!canal || !central.canalConfigurado(canal) || canal.exemplo)
        return {
          disponivel: false,
          motivo: "Canal oficial ainda não configurado para esta empresa; nada foi enviado.",
        };
      const modelos = (await servico.listarTemplates(ctx.tenantId)).filter(
        (m) => m.situacao === "aprovado" && m.categoria === "marketing" && (!m.canalId || m.canalId === c.canalId),
      );
      if (!modelos.length)
        return {
          disponivel: false,
          motivo: "Cadastre e homologue um template de marketing na Meta para esta empresa. Nenhum envio foi criado.",
        };
      const autorizacao = await central.verificarAtivo(ctx.tenantId, c);
      if (!autorizacao.permitido)
        return { disponivel: false, motivo: autorizacao.motivo ?? "Contato ativo não autorizado." };
      return {
        disponivel: true,
        conversaId: c.id,
        motivo:
          "Atendimento disponível. Escolha e confira o template aprovado antes de enviar; nenhuma mensagem foi enviada por esta preparação.",
      };
    },
  };

  return {
    servico,
    central,
    comercial,
    router: canaisRouter,
    /** Permite à API informar quem pode receber conversas (usuários com canais.atender). */
    definirAtendentes(fn: (tenantId: string) => Promise<{ id: string; nome: string }[]>) {
      listarAtendentes = fn;
    },
    http: {
      verificar: (q: Record<string, unknown>) => central.verificar(q),
      receber: (corpo: Buffer, assinatura: string | undefined) => central.receber(corpo, assinatura),
      processarFila: (tenantId: string) => central.processarFila(tenantId),
    },
    modulo: definirModulo({
      nome: "canais",
      versao: "0.1.0",
      descricao:
        "Atendimento WhatsApp pela Cloud API oficial da Meta: webhook assinado, conversas e fila humana, templates, janela de 24 h e bot moderado",
      dependeDe: ["core", "pessoas"],
      permissoes: [...PERMISSOES_CANAIS],
      eventosPublicados: [...EVENTOS_CANAIS],
      router: canaisRouter,
      ferramentas: [ferramentaEnviar, ferramentaProtocolo],
      iniciar(deps: DependenciasModulo) {
        central.deps = deps;
        deps.servicos.registrar("canais.comercial", comercial);
        deps.servicos.registrar("canais.contatos", {
          listar: (t: string, pessoas: string[]) => servico.historicoContatos(t, pessoas),
        });
        // Avisos de serviço pedidos por outros módulos (ótica, construtora...), sempre por template aprovado.
        deps.servicos.registrar(NOME_SERVICO_AVISOS, {
          avisar: (tenantId: string, p: Parameters<ServicoCanais["avisar"]>[1]) => servico.avisar(tenantId, p),
        });
      },
    }),
    /** Lista de ferramentas da plataforma, quando o chamador não informa `ferramentas` na configuração. */
    definirFerramentas(lista: FerramentaAgente[]) {
      ferramentasPlataforma = lista;
    },
  };
}
