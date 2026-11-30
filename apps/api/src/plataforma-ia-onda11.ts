/**
 * Plataforma e IA (onda 11): rotas que substituem as respostas fixas das ondas 33 e 34.
 *
 * - SDR no WhatsApp: envio real pelo canal oficial do grupo (Servidor Kytto/WAHA; Cloud API da Meta só se
 *   configurada), com consentimento vigente e limite de contato do grupo (diário único do CRM: 4 contatos
 *   ativos em 30 dias, 48 h entre contatos). Sem canal ou sem como conferir o limite, 503; nada de "enviado".
 * - Pós-venda: agente com ferramentas reais (andamento da OS da ótica, protocolo da Resolve, segunda via da
 *   cobrança pelo Asaas quando houver). O texto final sai do Cérebro quando há IA; sem IA, por regra marcada
 *   (`origem: "regra"`). A ferramenta escolhida e o resultado vêm do dado gravado, nunca de texto fixo.
 * - Especialistas com plano e aprovação humana: o especialista de estoque da ótica e o comitê de crédito leem o
 *   dado gravado (estoque inteligente; análise do dossiê), propõem um plano (justificativa pelo Cérebro ou por
 *   regra marcada) e nada executa antes da aprovação de outra pessoa com a permissão do especialista.
 * - Modelos abertos próprios: catálogo de vendor/modelos.tsv (licença dos pesos e revisão) e saúde de cada
 *   endpoint configurado (IA_COMPATIVEL_URL, IA_EMBEDDINGS_URL...) medida na hora, com timeout; o resultado e a
 *   data ficam gravados. Sem endpoint, "não configurado"; nada de custo, latência ou região escritos no código.
 *   A inferência de teste vai ao Cérebro; sem IA, 503.
 * - Meta Lead Ads: os leads recebidos pelo webhook oficial (meta-leads.ts) com o score gravado no Cliente 360
 *   (nada de "leadScore 88" fixo); sem pessoa ou sem score calculado, null.
 * - Publicação nas redes: a situação real do Estúdio (aplicativo Meta/TikTok, contas conectadas e a fila com o ID
 *   do post devolvido pela rede). Sem aplicativo configurado, 503; nenhum ID de post é montado aqui.
 * - Radar de mercado: com sessão, calculado da última fotografia gravada pela rotina de mercado (mod-leiloes,
 *   `mercado_rotina` e `mercado_tarefa`); sem rotina executada, "sem dados".
 * - Agentes: a lista vem só dos agentes declarados pelos módulos ligados (`agentes` do contrato do modulo-sdk).
 *   O Fotógrafo de acervo mostra as análises gravadas pelo modelo de visão (nada de nota ou foto fixa).
 *
 * Toda rota exige sessão da equipe (401), permissão (403) e grava por tenant e empresa.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { DocumentosDaPessoa, Dossie, ServicoCredito } from "@plataforma/mod-credito";
import type { Imovel, Lead, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import type { SnapshotDia, TarefaPreco } from "@plataforma/mod-leiloes";
import { inteligenciaEstoque, type ServicoOtica } from "@plataforma/mod-otica";
import type { AgenteDeclarado } from "@plataforma/modulo-sdk";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { CanalLembrete, DiarioContatosGrupo } from "./imobiliaria-exclusivas-2.ts";

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
const dataBr = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso;

const TIPO = {
  envioSdr: "plataforma_sdr_envio",
  posVenda: "plataforma_pos_venda",
  plano: "plataforma_plano_especialista",
  auditoria: "plataforma_ia_auditoria",
  saudeModelo: "plataforma_ia_saude_modelo",
};

export type PapelModelo = "llm" | "guarda" | "embeddings" | "rerank" | "voz" | "visao" | "texto";
export interface EndpointModelo {
  papel: PapelModelo;
  /** Variável de ambiente que configura o endpoint (o valor não é exposto). */
  variavel: string;
  url: string | undefined;
  /** Caminho da sonda de saúde (llama.cpp e TEI: /health; compatível OpenAI: /models). */
  caminhoSaude: string;
}
export interface LinhaModelo {
  uso: string;
  modelo: string;
  revisao: string;
  licencaPesos: string;
  papel: string;
  tratamento: string;
}

/** Lê o vendor/modelos.tsv (uso, modelo, revisão, licença dos pesos, papel, tratamento). */
export function lerCatalogoModelos(tsv: string): LinhaModelo[] {
  return tsv
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => l.split("\t"))
    .filter((c) => c.length >= 5)
    .map(([uso, modelo, revisao, licencaPesos, papel, tratamento]) => ({
      uso: uso ?? "",
      modelo: modelo ?? "",
      revisao: revisao ?? "",
      licencaPesos: licencaPesos ?? "",
      papel: papel ?? "",
      tratamento: tratamento && tratamento !== "-" ? tratamento : "",
    }));
}

/** Endpoints dos modelos próprios a partir do ambiente (mesmas variáveis do mod-ia). */
export function endpointsModelosDoAmbiente(env: Record<string, string | undefined>): EndpointModelo[] {
  return [
    { papel: "llm", variavel: "IA_COMPATIVEL_URL", url: env.IA_COMPATIVEL_URL, caminhoSaude: "/models" },
    { papel: "guarda", variavel: "IA_GUARDA_URL", url: env.IA_GUARDA_URL, caminhoSaude: "/health" },
    { papel: "embeddings", variavel: "IA_EMBEDDINGS_URL", url: env.IA_EMBEDDINGS_URL, caminhoSaude: "/health" },
    { papel: "rerank", variavel: "IA_RERANK_URL", url: env.IA_RERANK_URL, caminhoSaude: "/health" },
    { papel: "voz", variavel: "IA_TRANSCRICAO_URL", url: env.IA_TRANSCRICAO_URL, caminhoSaude: "/health" },
  ];
}

/** Cérebro da plataforma (mod-ia): executa a tarefa com moderação, rastro e custo. */
export type ExecutarCerebro = (p: {
  tenantId: string;
  tarefa: string;
  prompt: string;
}) => Promise<{ texto: string; bloqueado?: boolean }>;

export interface StatusOsOtica {
  protocolo: string;
  loja: string | null;
  laboratorio: string | null;
  status: string;
  prazoPrometido: string;
  atrasada: boolean;
  diasAtraso: number;
}
export interface AndamentoResolve {
  protocolo: string;
  status: string;
  agendamento: { data: string; faixa: string } | null;
  pago: boolean;
}
export interface SegundaVia {
  cobrancaId: string;
  vencimento: string;
  valorCentavos: number;
  pago: boolean;
  /** Links atuais do Asaas (consultados na hora); null quando a cobrança não foi emitida lá. */
  boletoUrl: string | null;
  faturaUrl: string | null;
}

export class ErroHttp extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, m: string, extra?: Record<string, unknown>) {
    super(m);
    this.status = status;
    this.extra = extra;
  }
}

export interface DepsPlataformaIaOnda11 {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  registros: RepositorioRegistros;
  /** Leitura dos pedidos (leads) da imobiliária. */
  leads?: { obterLead: (tenantId: string, id: string) => Promise<Lead | null> };
  /** Canal oficial do grupo para mensagem ao cliente (WAHA; Meta como alternativa). Sem ele, o SDR responde 503. */
  canalWhatsapp?: CanalLembrete;
  /** Pessoa do Cliente 360 ligada ao lead. */
  pessoaDoLead?: (tenantId: string, empresaId: string, lead: Lead) => Promise<string | null>;
  /** Consentimento vigente no Core: a revogação registrada lá vence o aceite antigo do pedido. */
  consentimentoCore?: (
    tenantId: string,
    empresaId: string,
    pessoaId: string,
    finalidade: "marketing_proprio" | "compartilhamento_grupo",
  ) => Promise<boolean>;
  /** Diário único de contatos do grupo (`crm.contatos`): é ele que aplica o limite de 4 em 30 dias e 48 h. */
  diarioContatos?: DiarioContatosGrupo;
  /** Ferramentas do pós-venda (cada uma só lê o dado gravado do próprio tenant e empresa). */
  posVenda?: {
    statusOsOtica?: (tenantId: string, protocolo: string) => Promise<StatusOsOtica | null>;
    andamentoResolve?: (tenantId: string, protocolo: string) => Promise<AndamentoResolve | null>;
    segundaVia?: (tenantId: string, empresaId: string, cobrancaId: string) => Promise<SegundaVia | null>;
  };
  /** Cérebro (mod-ia). Sem ele, as respostas saem por regra e dizem isso. */
  cerebro?: ExecutarCerebro;
  /** Módulos ligados neste servidor, com os agentes que cada um declara. */
  modulos?: () => { nome: string; descricao?: string; agentes?: AgenteDeclarado[] }[];
  /** Acervo da imobiliária, para o Fotógrafo listar as análises de fotos gravadas e registrar a capa aceita. */
  acervo?: {
    listarImoveis: (tenantId: string, empresaId: string) => Promise<Imovel[]>;
    obterImovelPorChave: (tenantId: string, empresaId: string, chave: string) => Promise<Imovel | null>;
    salvarImovel: (imovel: Imovel) => Promise<unknown>;
  };
  /** Registros da rotina diária de mercado (mod-leiloes/rotina-mercado.ts) e a empresa do radar. */
  rotinaMercado?: {
    repositorio: RepositorioRegistros;
    /** Empresa do radar para a sessão; por padrão, a empresa da sessão. */
    empresa?: (tenantId: string, empresaSessao: string) => Promise<string | null>;
  };
  /** Estúdio de redes (estudio-redes.ts): aplicativos, contas e fila de publicação reais. */
  redes?: {
    visao: (
      tenantId: string,
      empresaId: string,
    ) => Promise<{
      aplicativos: { meta: { configurado: boolean }; tiktok: { configurado: boolean } };
      contas: { id: string; rede: string; nome: string }[];
      publicacoes: {
        id: string;
        rede: string;
        estado: string;
        post?: string;
        url?: string;
        criadoEm: string;
        atualizadoEm: string;
      }[];
    }>;
  };
  /** Leads do Meta (entradas gravadas pelo webhook) e os scores do Cliente 360. */
  metaLeads?: {
    entradas: RepositorioRegistros;
    pessoaDaFonte: (tenantId: string, empresaId: string, sistema: string, idExterno: string) => Promise<string | null>;
    scores: (
      tenantId: string,
      pessoaId: string,
    ) => Promise<{ tipo: string; escopo: string; valor: number; faixa: string; calculadoEm: string }[]>;
  };
  /** Modelos abertos: conteúdo do vendor/modelos.tsv e endpoints configurados. */
  modelosAbertos?: {
    catalogo: () => Promise<string>;
    endpoints: EndpointModelo[];
    requisitar?: typeof fetch;
    tempoLimiteMs?: number;
  };
  /** Modelo de visão configurado (IMOB_LEITOR_FOTOS); null quando não há. */
  leitorFotos?: { descricao: string } | null;
  /** Dados e executores dos especialistas. Sem um deles, a rota daquele especialista responde 503. */
  especialistas?: {
    otica?: {
      estoque: (tenantId: string) => Promise<EstoqueOtica>;
      /** Transferência entre lojas (mod-otica); só roda depois da aprovação. */
      transferir?: (
        tenantId: string,
        autor: string,
        t: { origemId: string; destinoId: string; produtoId: string; quantidade: number; referencia: string },
      ) => Promise<unknown>;
    };
    comite?: {
      analisar: (tenantId: string, dossieId: string) => Promise<AnaliseDossie | null>;
      /** Decisão no dossiê (mod-credito), sempre em nome de quem aprovou o plano. */
      decidir?: (
        tenantId: string,
        autor: string,
        e: { id: string; versaoRegistro: number; resultado: "aprovar" | "recusar" | "devolver"; motivo: string },
      ) => Promise<unknown>;
    };
  };
  agora?: () => Date;
}

export interface EstoqueOtica {
  itens: {
    lojaId: string;
    produtoId: string;
    codigo: string;
    descricao: string;
    saldo: number;
    pontoPedido: number;
    comprarSugerido: number;
    diasSemVenda: number | null;
    valorParadoCentavos: number;
    situacao: "falta" | "repor" | "ok" | "excesso" | "parado" | "sem_giro";
  }[];
  transferencias: {
    produtoId: string;
    codigo: string;
    descricao: string;
    origemId: string;
    destinoId: string;
    quantidade: number;
    motivo: string;
  }[];
}
/** Resumo da análise do dossiê, sem nome, CPF ou contato do cliente. */
export interface AnaliseDossie {
  numero: string;
  etapa: string;
  operacao: string;
  versaoRegistro: number;
  alcada: string;
  impedimentos: string[];
  checklistCompleto: boolean;
  documentosDisponiveis: boolean;
  indicadores: Record<string, unknown>;
}

type IdEspecialista = "otica_estoque" | "comite_credito";
interface AcaoPlano {
  tipo: "transferir" | "comprar" | "promover" | "decidir_credito";
  descricao: string;
  /** Executada pela plataforma depois da aprovação; senão, fica para a equipe fazer (e o plano diz isso). */
  executavel: boolean;
  parametros: Record<string, unknown>;
}
export interface PlanoEspecialista {
  id: string;
  especialista: IdEspecialista;
  titulo: string;
  contexto: Record<string, unknown>;
  acoes: AcaoPlano[];
  justificativa: string;
  origem: "ia" | "regra";
  /** aprovado_manual: aprovado, mas as ações são para a equipe fazer (nenhuma tem executor na plataforma). */
  estado: "aguardando_aprovacao" | "recusado" | "executado" | "executado_parcial" | "aprovado_manual";
  autor: string;
  criadoEm: string;
  decisao?: { por: string; em: string; motivo: string; decisao: "aprovar" | "recusar" };
  execucao?: { em: string; resultados: { acao: number; ok: boolean; detalhe: string }[] };
}
const PERMISSOES_ESPECIALISTA: Record<IdEspecialista, { ler: string; propor: string; aprovar: string }> = {
  otica_estoque: { ler: "otica.ler", propor: "otica.estoque", aprovar: "otica.estoque" },
  comite_credito: { ler: "credito.ler", propor: "credito.analisar", aprovar: "credito.decidir" },
};

export interface EscopoEquipe {
  tenantId: string;
  empresaId: string;
  usuarioId: string;
  permissoes: string[];
}

export async function registrarPlataformaIaOnda11(app: FastifyInstance, deps: DepsPlataformaIaOnda11) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;

  const escopo = async (req: FastifyRequest, permissao: string | null): Promise<EscopoEquipe> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (permissao && !s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, permissoes: s.permissoes };
  };
  const pode = (e: EscopoEquipe, permissao: string) => e.permissoes.includes("*") || e.permissoes.includes(permissao);
  const auditar = (e: EscopoEquipe, acao: string, alvo: string, detalhe?: string) =>
    repo.transacao(e.tenantId, (tx) =>
      tx.salvar(TIPO.auditoria, randomUUID(), e.empresaId, {
        acao,
        alvo,
        ator: e.usuarioId,
        em: agora().toISOString(),
        ...(detalhe ? { detalhe } : {}),
      }),
    );
  /** Texto pelo Cérebro quando há IA e ele respondeu; senão o texto da regra, marcado como regra. */
  const redigir = async (
    tenantId: string,
    tarefa: string,
    prompt: string,
    regra: string,
  ): Promise<{ texto: string; origem: "ia" | "regra" }> => {
    if (!deps.cerebro) return { texto: regra, origem: "regra" };
    const r = await deps.cerebro({ tenantId, tarefa, prompt }).catch(() => null);
    return r && !r.bloqueado && r.texto.trim()
      ? { texto: r.texto.trim(), origem: "ia" }
      : { texto: regra, origem: "regra" };
  };
  const rota =
    (permissao: string | null, fn: (e: EscopoEquipe, req: FastifyRequest) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        const e = await escopo(req, permissao);
        return reply.send(await fn(e, req));
      } catch (err) {
        if (err instanceof ErroHttp) return reply.code(err.status).send({ ok: false, erro: err.message, ...err.extra });
        if (err instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: err.issues });
        throw err;
      }
    };

  // -----------------------------------------------------------------------------------------------------------
  // SDR no WhatsApp: envio real pelo canal oficial, com consentimento e limite de contato do grupo
  // -----------------------------------------------------------------------------------------------------------
  app.post(
    "/api/plataforma/atendimento/sdr/enviar",
    rota("imobiliaria.lead.gravar", async (e, req) => {
      const b = z
        .object({ leadId: z.string().min(1).max(80), mensagem: z.string().trim().min(2).max(1000) })
        .parse(req.body ?? {});
      if (!deps.leads) throw new ErroHttp(503, "Pedidos da imobiliária indisponíveis neste servidor.");
      const lead = await deps.leads.obterLead(e.tenantId, b.leadId);
      if (!lead || lead.empresaId !== e.empresaId) throw new ErroHttp(404, "Pedido não encontrado.");
      const canal = deps.canalWhatsapp;
      if (!canal || !(await canal.disponivel(e.tenantId, e.empresaId)))
        throw new ErroHttp(503, "Canal WhatsApp oficial (Servidor Kytto/WAHA ou Cloud API) não configurado.");
      // Consentimento: o Core (Cliente 360) decide quando a pessoa é conhecida; senão vale o aceite do pedido.
      const pessoaId = deps.pessoaDoLead
        ? await deps.pessoaDoLead(e.tenantId, e.empresaId, lead).catch(() => {
            throw new ErroHttp(503, "Não foi possível identificar o cliente no Cliente 360.");
          })
        : null;
      let consentido: boolean;
      if (pessoaId && deps.consentimentoCore) {
        consentido = await deps.consentimentoCore(e.tenantId, e.empresaId, pessoaId, "marketing_proprio").catch(() => {
          throw new ErroHttp(503, "Não foi possível conferir o consentimento no Cliente 360.");
        });
      } else consentido = lead.consentimentoContato === true;
      if (!consentido)
        throw new ErroHttp(409, "Sem consentimento vigente para o contato.", { bloqueio: "consentimento" });
      // Limite do grupo: só o diário único sabe dos contatos das outras empresas. Sem ele, não dá para garantir.
      if (!deps.diarioContatos || !pessoaId)
        throw new ErroHttp(
          503,
          "Limite de contato do grupo indisponível (diário do CRM ou cliente no Cliente 360): envio não feito.",
          { bloqueio: "limite_indisponivel" },
        );
      const chave = `sdr:${e.empresaId}:${lead.id}:${randomUUID()}`;
      const reserva = await deps.diarioContatos.reservar(e.tenantId, {
        pessoaId,
        empresaId: e.empresaId,
        chave,
        canal: "whatsapp",
      });
      if (!reserva.permitido)
        throw new ErroHttp(409, reserva.motivo ?? "Limite de contato do grupo atingido.", {
          bloqueio: "limite",
          liberadoEm: reserva.liberadoEm?.toISOString() ?? null,
        });
      let enviado: { canal: string; idMensagem: string | null };
      try {
        enviado = await canal.enviar(e.tenantId, e.empresaId, lead, b.mensagem);
      } catch (err) {
        await deps.diarioContatos.cancelar(e.tenantId, chave).catch(() => undefined);
        throw new ErroHttp(502, err instanceof Error ? err.message : "Envio não confirmado pelo canal.");
      }
      await deps.diarioContatos.confirmar(e.tenantId, chave);
      const registro = {
        id: randomUUID(),
        leadId: lead.id,
        canal: enviado.canal,
        idMensagem: enviado.idMensagem,
        caracteres: b.mensagem.length,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.envioSdr, registro.id, e.empresaId, registro));
      return { ok: true, envio: registro };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Pós-venda pela IA: ferramenta real escolhida pelo protocolo/pedido; texto pelo Cérebro ou por regra
  // -----------------------------------------------------------------------------------------------------------
  app.post(
    "/api/plataforma/atendimento/pos-venda/perguntar",
    rota("canais.atender", async (e, req) => {
      const b = z
        .object({
          pergunta: z.string().trim().min(3).max(1000),
          protocolo: z.string().trim().toUpperCase().max(40).optional(),
          cobrancaId: z.string().trim().min(1).max(80).optional(),
        })
        .parse(req.body ?? {});
      const texto = `${b.protocolo ?? ""} ${b.pergunta}`.toUpperCase();
      const os = /\bOS-\d{4}-\d{6}\b/.exec(texto)?.[0];
      const res = /\bRES-\d{4}-\d{6}\b/.exec(texto)?.[0];
      const querSegundaVia = !!b.cobrancaId || /SEGUNDA VIA|2[ªA] VIA|BOLETO|FATURA/.test(texto);
      const ferramentas = deps.posVenda ?? {};
      let ferramenta: "otica_status_os" | "resolve_andamento" | "asaas_segunda_via" | null = null;
      let resultado: StatusOsOtica | AndamentoResolve | SegundaVia | null = null;
      let regra: string;
      if (os) {
        ferramenta = "otica_status_os";
        if (!ferramentas.statusOsOtica) throw new ErroHttp(503, "Consulta de OS da ótica indisponível neste servidor.");
        const r = await ferramentas.statusOsOtica(e.tenantId, os);
        resultado = r;
        regra = r
          ? `A OS ${r.protocolo} está na etapa "${r.status}"${r.laboratorio ? ` (laboratório ${r.laboratorio})` : ""}, com prazo prometido para ${dataBr(r.prazoPrometido)}${r.atrasada ? `, atrasada ${r.diasAtraso} dia(s)` : ""}.`
          : `Não encontramos a OS ${os}. Confira o número no comprovante.`;
      } else if (res) {
        ferramenta = "resolve_andamento";
        if (!ferramentas.andamentoResolve) throw new ErroHttp(503, "Consulta de protocolo da Resolve indisponível.");
        const r = await ferramentas.andamentoResolve(e.tenantId, res);
        resultado = r;
        regra = r
          ? `O pedido ${r.protocolo} está "${r.status}"${r.agendamento ? `, com visita em ${dataBr(r.agendamento.data)} (${r.agendamento.faixa})` : ""}${r.pago ? "; pagamento confirmado" : ""}.`
          : `Não encontramos o protocolo ${res}.`;
      } else if (querSegundaVia) {
        ferramenta = "asaas_segunda_via";
        if (!b.cobrancaId) throw new ErroHttp(400, "Informe a cobrança para a segunda via.");
        if (!ferramentas.segundaVia)
          throw new ErroHttp(503, "Segunda via indisponível: cobrança (Asaas) não configurada.");
        const r = await ferramentas.segundaVia(e.tenantId, e.empresaId, b.cobrancaId);
        resultado = r;
        regra = !r
          ? "Não encontramos esta cobrança."
          : r.pago
            ? `A cobrança de ${dataBr(r.vencimento)} (${reais(r.valorCentavos)}) já está paga.`
            : r.boletoUrl || r.faturaUrl
              ? `Segunda via da cobrança de ${dataBr(r.vencimento)} (${reais(r.valorCentavos)}): ${r.boletoUrl ?? r.faturaUrl}`
              : `A cobrança de ${dataBr(r.vencimento)} não foi emitida no Asaas; a segunda via sai pela equipe financeira.`;
      } else {
        regra =
          "Para consultar, informe o número da OS da ótica (OS-AAAA-NNNNNN), o protocolo da Resolve (RES-AAAA-NNNNNN) ou a cobrança da segunda via.";
      }
      let resposta = regra;
      let origem: "ia" | "regra" = "regra";
      if (deps.cerebro && ferramenta) {
        const r = await deps
          .cerebro({
            tenantId: e.tenantId,
            tarefa: "atendimento_whatsapp",
            prompt: [
              "Responda ao cliente em português do Brasil, em até 3 frases, usando só os dados da ferramenta abaixo.",
              "Não invente prazo, valor nem status. Se o resultado for nulo, diga que não encontrou.",
              `Pergunta: ${b.pergunta}`,
              `Ferramenta ${ferramenta}: ${JSON.stringify(resultado)}`,
            ].join("\n"),
          })
          .catch(() => null);
        if (r && !r.bloqueado && r.texto.trim()) {
          resposta = r.texto.trim();
          origem = "ia";
        }
      }
      const registro = {
        id: randomUUID(),
        ferramenta,
        encontrado: !!resultado,
        origem,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.posVenda, registro.id, e.empresaId, registro));
      return { ok: true, resposta, origem, ferramenta, resultado, registroId: registro.id };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Especialistas com plano e aprovação humana (ótica: estoque; crédito: comitê)
  // -----------------------------------------------------------------------------------------------------------
  const estoqueOtica = async (tenantId: string) => {
    const o = deps.especialistas?.otica;
    if (!o) throw new ErroHttp(503, "Estoque da ótica indisponível neste servidor.");
    return o.estoque(tenantId);
  };
  const resumoEstoque = (est: EstoqueOtica) => ({
    itens: est.itens.length,
    falta: est.itens.filter((i) => i.situacao === "falta").length,
    repor: est.itens.filter((i) => i.situacao === "repor").length,
    parados: est.itens.filter((i) => i.situacao === "parado").length,
    valorParadoCentavos: est.itens.reduce((t, i) => t + (i.situacao === "parado" ? i.valorParadoCentavos : 0), 0),
    transferencias: est.transferencias.length,
  });

  /** Painel do especialista de estoque da ótica, calculado do estoque gravado (listas vazias sem dado). */
  app.get(
    "/api/otica/estoque/especialista-ia",
    rota("otica.ler", async (e) => {
      const est = await estoqueOtica(e.tenantId);
      return {
        ok: true,
        especialistaNome: "Especialista de estoque da ótica",
        origem: "estoque_gravado",
        resumo: resumoEstoque(est),
        analiseGiroEstoque: {
          armaçoesParadasMais90Dias: est.itens
            .filter((i) => (i.diasSemVenda ?? 0) > 90 && i.saldo > 0)
            .sort((a, b) => (b.diasSemVenda ?? 0) - (a.diasSemVenda ?? 0))
            .slice(0, 20)
            .map((i) => ({
              modelo: `${i.descricao} (${i.codigo})`,
              diasEstoque: i.diasSemVenda,
              acaoSugerida: "Propor no plano do especialista (aprovação humana).",
            })),
          alertaReposicaoLentesGiroRapido: est.itens
            .filter((i) => i.situacao === "falta" || i.situacao === "repor")
            .slice(0, 20)
            .map((i) => ({
              grau: `${i.descricao} (${i.codigo})`,
              estoqueAtual: i.saldo,
              estoqueMinimo: i.pontoPedido,
              status: i.situacao === "falta" ? "COMPRAR_URGENTE" : "REPOR",
            })),
          // Sem venda por marca no estoque inteligente: lista vazia em vez de percentuais inventados.
          marcasMaisVendidasCurvaA: [] as string[],
        },
        transferenciasSugeridas: est.transferencias,
      };
    }),
  );

  app.post(
    "/api/otica/estoque/perguntar-ia",
    rota("otica.ler", async (e, req) => {
      const b = z.object({ pergunta: z.string().trim().min(3).max(1000) }).parse(req.body ?? {});
      const est = await estoqueOtica(e.tenantId);
      const r = resumoEstoque(est);
      const regra = `Estoque gravado: ${r.itens} itens; ${r.falta} em falta, ${r.repor} para repor, ${r.parados} parados (${reais(r.valorParadoCentavos)} parados) e ${r.transferencias} transferências sugeridas entre lojas. Gere um plano do especialista para propor as ações.`;
      const t = await redigir(
        e.tenantId,
        "copiloto",
        [
          "Você é o especialista de estoque da ótica. Responda em português do Brasil usando só os dados abaixo.",
          "Não fale de receita, grau ou dados de saúde de clientes. Não invente número.",
          `Pergunta: ${b.pergunta}`,
          `Resumo do estoque: ${JSON.stringify(r)}`,
          `Itens em falta ou para repor: ${JSON.stringify(
            est.itens
              .filter((i) => i.situacao === "falta" || i.situacao === "repor")
              .slice(0, 15)
              .map((i) => ({
                codigo: i.codigo,
                descricao: i.descricao,
                saldo: i.saldo,
                pontoPedido: i.pontoPedido,
                comprarSugerido: i.comprarSugerido,
              })),
          )}`,
        ].join("\n"),
        regra,
      );
      return {
        ok: true,
        especialistaNome: "Especialista de estoque da ótica",
        pergunta: b.pergunta,
        resposta: t.texto,
        origem: t.origem,
      };
    }),
  );

  const salvarPlano = (e: EscopoEquipe, p: PlanoEspecialista) =>
    repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.plano, p.id, e.empresaId, p));

  app.post(
    "/api/plataforma/ia/especialistas/:especialista/planos",
    rota(null, async (e, req) => {
      const especialista = z
        .enum(["otica_estoque", "comite_credito"])
        .parse((req.params as { especialista: string }).especialista);
      if (!pode(e, PERMISSOES_ESPECIALISTA[especialista].propor))
        throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
      let titulo: string;
      let contexto: Record<string, unknown>;
      let acoes: AcaoPlano[];
      let regra: string;
      let prompt: string;
      let tarefa: string;
      if (especialista === "otica_estoque") {
        const est = await estoqueOtica(e.tenantId);
        const podeTransferir = !!deps.especialistas?.otica?.transferir;
        acoes = [
          ...est.transferencias.slice(0, 15).map(
            (t): AcaoPlano => ({
              tipo: "transferir",
              descricao: `Transferir ${t.quantidade} un. de ${t.descricao} (${t.codigo}) entre lojas: ${t.motivo}`,
              executavel: podeTransferir,
              parametros: {
                origemId: t.origemId,
                destinoId: t.destinoId,
                produtoId: t.produtoId,
                quantidade: t.quantidade,
              },
            }),
          ),
          ...est.itens
            .filter((i) => (i.situacao === "falta" || i.situacao === "repor") && i.comprarSugerido > 0)
            .slice(0, 15)
            .map(
              (i): AcaoPlano => ({
                tipo: "comprar",
                descricao: `Comprar ${i.comprarSugerido} un. de ${i.descricao} (${i.codigo}): saldo ${i.saldo}, ponto de pedido ${i.pontoPedido}`,
                executavel: false,
                parametros: { produtoId: i.produtoId, lojaId: i.lojaId, quantidade: i.comprarSugerido },
              }),
            ),
          ...est.itens
            .filter((i) => i.situacao === "parado")
            .slice(0, 10)
            .map(
              (i): AcaoPlano => ({
                tipo: "promover",
                descricao: `Girar ${i.descricao} (${i.codigo}): parado há ${i.diasSemVenda ?? "?"} dias, ${reais(i.valorParadoCentavos)} em estoque`,
                executavel: false,
                parametros: { produtoId: i.produtoId, lojaId: i.lojaId },
              }),
            ),
        ];
        if (!acoes.length) throw new ErroHttp(409, "O estoque gravado não pede nenhuma ação agora.");
        contexto = resumoEstoque(est);
        titulo = `Plano de estoque da ótica: ${acoes.length} ações`;
        regra = `Plano montado pelas regras do estoque inteligente (ponto de pedido, cobertura e itens parados há mais de 180 dias): ${contexto.transferencias} transferências antes de comprar, ${contexto.falta} itens em falta e ${contexto.repor} para repor.`;
        tarefa = "copiloto";
        prompt = [
          "Você é o especialista de estoque da ótica. Justifique em até 5 frases, em português do Brasil, o plano abaixo.",
          "Use só os dados fornecidos; não invente número nem fale de dados de saúde.",
          `Resumo: ${JSON.stringify(contexto)}`,
          `Ações: ${JSON.stringify(acoes.map((a) => a.descricao))}`,
        ].join("\n");
      } else {
        const b = z.object({ dossieId: z.string().min(1).max(80) }).parse(req.body ?? {});
        const c = deps.especialistas?.comite;
        if (!c) throw new ErroHttp(503, "Mesa de crédito indisponível neste servidor.");
        const a = await c.analisar(e.tenantId, b.dossieId);
        if (!a) throw new ErroHttp(404, "Dossiê não encontrado.");
        if (a.etapa !== "analise" && a.etapa !== "decisao")
          throw new ErroHttp(409, "O dossiê não está aguardando decisão.");
        const resultado = a.impedimentos.length ? "recusar" : !a.checklistCompleto ? "devolver" : "aprovar";
        acoes = [
          {
            tipo: "decidir_credito",
            descricao: `Registrar "${resultado}" no dossiê ${a.numero} (alçada ${a.alcada})`,
            executavel: !!c.decidir,
            parametros: { dossieId: b.dossieId, versaoRegistro: a.versaoRegistro, resultado },
          },
        ];
        contexto = { ...a };
        titulo = `Comitê de crédito: dossiê ${a.numero}`;
        regra = a.impedimentos.length
          ? `Recusar pela política de crédito: ${a.impedimentos.join("; ")}.`
          : !a.checklistCompleto
            ? a.documentosDisponiveis
              ? "Devolver: faltam documentos obrigatórios aprovados na revisão."
              : "Devolver: a situação dos documentos não pôde ser conferida neste servidor."
            : `Aprovar: checklist completo e sem impedimentos na política (alçada ${a.alcada}).`;
        tarefa = "parecer_credito";
        prompt = [
          "Você apoia o comitê de crédito. Em até 5 frases, em português do Brasil, justifique a recomendação abaixo",
          "usando só os indicadores e regras fornecidos. A decisão final é de uma pessoa; não prometa aprovação.",
          `Recomendação pelas regras: ${resultado}`,
          `Análise: ${JSON.stringify(a)}`,
        ].join("\n");
      }
      const j = await redigir(e.tenantId, tarefa, prompt, regra);
      const plano: PlanoEspecialista = {
        id: randomUUID(),
        especialista,
        titulo,
        contexto,
        acoes,
        justificativa: j.texto,
        origem: j.origem,
        estado: "aguardando_aprovacao",
        autor: e.usuarioId,
        criadoEm: agora().toISOString(),
      };
      await salvarPlano(e, plano);
      await auditar(e, "especialista.plano.proposto", plano.id, especialista);
      return { ok: true, plano };
    }),
  );

  app.get(
    "/api/plataforma/ia/especialistas/planos",
    rota(null, async (e) => {
      const planos = await repo.transacao(e.tenantId, (tx) => tx.listar<PlanoEspecialista>(TIPO.plano, e.empresaId));
      return {
        ok: true,
        planos: planos
          .filter((p) => pode(e, PERMISSOES_ESPECIALISTA[p.especialista].ler))
          .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
          .slice(0, 200),
      };
    }),
  );

  app.post(
    "/api/plataforma/ia/especialistas/planos/:id/decidir",
    rota(null, async (e, req) => {
      const b = z
        .object({ decisao: z.enum(["aprovar", "recusar"]), motivo: z.string().trim().max(500).default("") })
        .parse(req.body ?? {});
      const id = (req.params as { id: string }).id;
      const plano = await repo.transacao(e.tenantId, (tx) => tx.obter<PlanoEspecialista>(TIPO.plano, id, e.empresaId));
      if (!plano) throw new ErroHttp(404, "Plano não encontrado.");
      if (!pode(e, PERMISSOES_ESPECIALISTA[plano.especialista].aprovar))
        throw new ErroHttp(403, "Seu perfil não tem permissão para aprovar este plano.");
      if (plano.estado !== "aguardando_aprovacao") throw new ErroHttp(409, "Este plano já foi decidido.");
      if (plano.autor === e.usuarioId && b.decisao === "aprovar")
        throw new ErroHttp(409, "A aprovação precisa ser de outra pessoa, não de quem pediu o plano.");
      if (b.motivo.length < (b.decisao === "recusar" ? 3 : plano.especialista === "comite_credito" ? 10 : 0))
        throw new ErroHttp(400, "Informe o motivo da decisão.");
      const em = agora().toISOString();
      plano.decisao = { por: e.usuarioId, em, motivo: b.motivo, decisao: b.decisao };
      if (b.decisao === "recusar") {
        plano.estado = "recusado";
      } else {
        const resultados: { acao: number; ok: boolean; detalhe: string }[] = [];
        for (const [i, a] of plano.acoes.entries()) {
          if (!a.executavel) {
            resultados.push({
              acao: i,
              ok: false,
              detalhe: "Ação para a equipe executar (sem executor na plataforma).",
            });
            continue;
          }
          try {
            if (a.tipo === "transferir" && deps.especialistas?.otica?.transferir) {
              await deps.especialistas.otica.transferir(e.tenantId, e.usuarioId, {
                ...(a.parametros as { origemId: string; destinoId: string; produtoId: string; quantidade: number }),
                referencia: `Plano ${plano.id.slice(0, 8)} aprovado`,
              });
              resultados.push({ acao: i, ok: true, detalhe: "Transferência registrada no estoque da ótica." });
            } else if (a.tipo === "decidir_credito" && deps.especialistas?.comite?.decidir) {
              const p = a.parametros as {
                dossieId: string;
                versaoRegistro: number;
                resultado: "aprovar" | "recusar" | "devolver";
              };
              await deps.especialistas.comite.decidir(e.tenantId, e.usuarioId, {
                id: p.dossieId,
                versaoRegistro: p.versaoRegistro,
                resultado: p.resultado,
                motivo: b.motivo,
              });
              resultados.push({ acao: i, ok: true, detalhe: `Decisão "${p.resultado}" registrada no dossiê.` });
            } else resultados.push({ acao: i, ok: false, detalhe: "Executor indisponível." });
          } catch (err) {
            resultados.push({ acao: i, ok: false, detalhe: err instanceof Error ? err.message : String(err) });
          }
        }
        plano.execucao = { em, resultados };
        const executaveis = plano.acoes.filter((a) => a.executavel).length;
        const feitas = resultados.filter((r) => r.ok).length;
        // Executado só quando todas as ações foram feitas pela plataforma; ações da equipe deixam o plano parcial.
        plano.estado =
          executaveis === 0 ? "aprovado_manual" : feitas === plano.acoes.length ? "executado" : "executado_parcial";
      }
      await salvarPlano(e, plano);
      await auditar(e, `especialista.plano.${b.decisao === "aprovar" ? "aprovado" : "recusado"}`, plano.id, b.motivo);
      return { ok: true, plano };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Agentes: só os declarados pelos módulos ligados; Fotógrafo com as análises gravadas
  // -----------------------------------------------------------------------------------------------------------
  app.get(
    "/api/plataforma/ia/agentes",
    rota(null, async () => {
      const agentes = (deps.modulos?.() ?? []).flatMap((m) => (m.agentes ?? []).map((a) => ({ ...a, modulo: m.nome })));
      return { ok: true, origem: "modulos_declarados", total: agentes.length, agentes };
    }),
  );

  const analiseDe = (i: Imovel) => i.analiseFotos;

  app.get(
    "/api/imoveis/fotografo-ia/acervo",
    rota("imobiliaria.ler", async (e) => {
      if (!deps.acervo) throw new ErroHttp(503, "Acervo indisponível neste servidor.");
      const imoveis = await deps.acervo.listarImoveis(e.tenantId, e.empresaId);
      const fotos = imoveis.flatMap((i) => {
        const a = analiseDe(i);
        if (!a?.fotos?.length) return [];
        const capa = a.fotoCapaAceitaId ?? a.fotoCapaSugeridaId;
        return a.fotos.map((f) => ({
          id: f.id,
          imovelCodigo: i.codigo,
          imovelTitulo: i.titulo,
          ambiente: f.ambiente,
          // Nota do modelo de visão para a foto enviada; a versão tratada (sharp) não é reavaliada.
          notaOriginal: f.nota,
          notaPosIa: f.nota,
          ehCapaRecomendada: capa === f.id,
          capaAceita: a.fotoCapaAceitaId === f.id,
          statusIa: f.melhoriasAplicadas?.length ? "melhorada" : "analisada",
          problemasDetectados: f.problemas,
          melhoriasAplicadas: f.melhoriasAplicadas ?? [],
          urlAntes: f.urlOriginal ?? null,
          urlDepois: f.urlMelhorada ?? f.urlOriginal ?? null,
          modelo: a.modelo,
          analisadaEm: a.em,
        }));
      });
      const media = fotos.length
        ? Math.round((fotos.reduce((t, f) => t + f.notaOriginal, 0) / fotos.length) * 10) / 10
        : null;
      return {
        ok: true,
        motorAtivo: deps.leitorFotos?.descricao ?? null,
        resumoQualidade: {
          totalFotosAuditadas: fotos.length,
          mediaNotaAntes: media,
          mediaNotaDepois: media,
          // Sem medição de cliques nos portais: não há número para mostrar.
          aumentoCliquesAnunciosPct: null,
        },
        fotos,
      };
    }),
  );

  app.post(
    "/api/imoveis/fotografo-ia/definir-capa",
    rota("imobiliaria.imovel.gravar", async (e, req) => {
      const b = z
        .object({ fotoId: z.string().min(1).max(80), imovelCodigo: z.string().min(1).max(40) })
        .parse(req.body ?? {});
      if (!deps.acervo) throw new ErroHttp(503, "Acervo indisponível neste servidor.");
      const imovel = await deps.acervo.obterImovelPorChave(e.tenantId, e.empresaId, b.imovelCodigo);
      if (!imovel || imovel.empresaId !== e.empresaId) throw new ErroHttp(404, "Imóvel não encontrado.");
      const a = analiseDe(imovel);
      if (!a?.fotos?.some((f) => f.id === b.fotoId))
        throw new ErroHttp(404, "Foto não encontrada nas análises gravadas deste imóvel.");
      await deps.acervo.salvarImovel({
        ...imovel,
        analiseFotos: {
          ...a,
          fotoCapaAceitaId: b.fotoId,
          capaAceitaPor: e.usuarioId,
          capaAceitaEm: agora().toISOString(),
        },
        atualizadoEm: agora(),
      });
      await auditar(e, "fotografo.capa.aceita", `${b.imovelCodigo}:${b.fotoId}`);
      return { ok: true, mensagem: `Capa do imóvel ${b.imovelCodigo} registrada.` };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Modelos abertos próprios: catálogo com licença dos pesos e saúde medida do endpoint configurado
  // -----------------------------------------------------------------------------------------------------------
  type SaudeEndpoint = {
    papel: PapelModelo;
    variavel: string;
    estado: "nao_configurado" | "no_ar" | "fora_do_ar";
    http: number | null;
    latenciaMs: number | null;
    verificadoEm: string | null;
    detalhe: string;
  };
  const sondar = async (ep: EndpointModelo): Promise<SaudeEndpoint> => {
    const base = { papel: ep.papel, variavel: ep.variavel };
    if (!ep.url)
      return {
        ...base,
        estado: "nao_configurado",
        http: null,
        latenciaMs: null,
        verificadoEm: null,
        detalhe: `${ep.variavel} não definida.`,
      };
    const requisitar = deps.modelosAbertos?.requisitar ?? fetch;
    const inicio = performance.now();
    const em = agora().toISOString();
    try {
      const r = await requisitar(`${ep.url.replace(/\/+$/, "")}${ep.caminhoSaude}`, {
        redirect: "error",
        signal: AbortSignal.timeout(deps.modelosAbertos?.tempoLimiteMs ?? 5_000),
      });
      const latenciaMs = Math.round(performance.now() - inicio);
      return {
        ...base,
        estado: r.ok ? "no_ar" : "fora_do_ar",
        http: r.status,
        latenciaMs,
        verificadoEm: em,
        detalhe: r.ok ? `Respondeu HTTP ${r.status}.` : `Respondeu HTTP ${r.status}.`,
      };
    } catch (err) {
      return {
        ...base,
        estado: "fora_do_ar",
        http: null,
        latenciaMs: null,
        verificadoEm: em,
        detalhe: err instanceof Error && err.name === "TimeoutError" ? "Sem resposta no tempo limite." : "Sem conexão.",
      };
    }
  };

  app.get(
    "/api/ia/governanca/modelos-abertos",
    rota("ia.ler", async (e) => {
      const m = deps.modelosAbertos;
      if (!m) throw new ErroHttp(503, "Catálogo de modelos abertos indisponível neste servidor.");
      const linhas = lerCatalogoModelos(await m.catalogo().catch(() => ""));
      const saude = await Promise.all(m.endpoints.map(sondar));
      await repo.transacao(e.tenantId, async (tx) => {
        for (const s of saude.filter((x) => x.verificadoEm))
          await tx.salvar(TIPO.saudeModelo, `${s.papel}:${s.verificadoEm}`, e.empresaId, s);
      });
      const porPapel = new Map(saude.map((s) => [s.papel, s]));
      const ROTULO: Record<SaudeEndpoint["estado"], string> = {
        nao_configurado: "Endpoint não configurado",
        no_ar: "Endpoint no ar",
        fora_do_ar: "Endpoint fora do ar",
      };
      return {
        ok: true,
        origem: "vendor/modelos.tsv + sonda dos endpoints",
        endpoints: saude,
        totalModelos: linhas.length,
        modelos: linhas.map((l) => {
          const s = porPapel.get(l.uso as PapelModelo);
          return {
            id: `${l.uso}:${l.modelo}`,
            nome: l.modelo,
            familia: l.uso,
            parametros: `Pesos ${l.licencaPesos}`,
            versao: l.revisao.slice(0, 12),
            licencaPesos: l.licencaPesos,
            hardwareGcp: s ? `${ROTULO[s.estado]} (${s.variavel})` : "Sem endpoint próprio nesta instalação",
            latenciaMediaMs: s?.latenciaMs ?? null,
            tokensPorSegundo: null,
            custoPorToken: null,
            status: s?.estado ?? "nao_configurado",
            casosDeUso: [l.papel, ...(l.tratamento ? [l.tratamento] : [])],
          };
        }),
      };
    }),
  );

  app.post(
    "/api/ia/governanca/inferencia",
    rota("ia.usar", async (e, req) => {
      const b = z
        .object({ prompt: z.string().trim().min(1).max(4000), modeloId: z.string().max(200).optional() })
        .parse(req.body ?? {});
      if (!deps.cerebro) throw new ErroHttp(503, "IA não configurada: nenhum provedor ligado ao Cérebro.");
      const inicio = performance.now();
      const r = await deps.cerebro({ tenantId: e.tenantId, tarefa: "copiloto", prompt: b.prompt });
      const latenciaMs = Math.round(performance.now() - inicio);
      if (r.bloqueado) throw new ErroHttp(422, "A moderação bloqueou este pedido.");
      return {
        ok: true,
        resposta: r.texto,
        latenciaMs,
        provedorExecucao: "Cérebro da plataforma (rota da tarefa copiloto)",
        // O modelo escolhido na tela não muda a rota: quem decide é a configuração da tarefa no Cérebro.
        modeloSolicitado: b.modeloId ?? null,
      };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Meta Lead Ads: leads recebidos pelo webhook oficial com o score real do Cliente 360
  // -----------------------------------------------------------------------------------------------------------
  app.get(
    "/api/plataforma/leads/meta/recentes",
    rota("crm.ler", async (e) => {
      const m = deps.metaLeads;
      if (!m) throw new ErroHttp(503, "Entrada de leads do Meta não configurada (META_LEADS_*).");
      const entradas = (
        await m.entradas.transacao(e.tenantId, (tx) =>
          tx.listar<{ id: string; estado: string; formularioId: string; atualizadoEm: string }>(
            "meta_lead_entrada",
            e.empresaId,
          ),
        )
      )
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
        .slice(0, 100);
      const leads = await Promise.all(
        entradas.map(async (x) => {
          let pessoaId: string | null = null;
          let score: { tipo: string; valor: number; faixa: string; calculadoEm: string } | null = null;
          if (x.estado === "entregue") {
            // Mesmo id que a ponte do Meta usa ao identificar a pessoa no Cliente 360.
            const h = x.id.slice(0, 32);
            const leadId = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
            pessoaId = await m.pessoaDaFonte(e.tenantId, e.empresaId, "meta-leads", leadId).catch(() => null);
            if (pessoaId) {
              const scores = await m.scores(e.tenantId, pessoaId).catch(() => []);
              const daEmpresa = scores.filter((s) => s.escopo === e.empresaId || s.escopo === "grupo");
              const melhor = daEmpresa.sort((a, b) => b.valor - a.valor)[0];
              score = melhor
                ? { tipo: melhor.tipo, valor: melhor.valor, faixa: melhor.faixa, calculadoEm: melhor.calculadoEm }
                : null;
            }
          }
          return {
            entrada: x.id.slice(0, 12),
            formularioId: x.formularioId,
            estado: x.estado,
            recebidoEm: x.atualizadoEm,
            pessoaId,
            score,
          };
        }),
      );
      return { ok: true, origem: "webhook_meta + cliente_360", leads };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Publicação nas redes: estado real do Estúdio; ID do post só o que a rede devolveu
  // -----------------------------------------------------------------------------------------------------------
  app.post(
    "/api/plataforma/marketing/publicacao-social-multiplataforma",
    rota("imobiliaria.midia.publicar", async (e, req) => {
      const b = z
        .object({
          redesDestino: z
            .array(z.enum(["instagram", "facebook", "tiktok"]))
            .min(1)
            .max(3),
        })
        .passthrough()
        .parse(req.body ?? {});
      if (!deps.redes) throw new ErroHttp(503, "Estúdio de redes indisponível neste servidor.");
      const v = await deps.redes.visao(e.tenantId, e.empresaId);
      const app = (rede: string) => (rede === "tiktok" ? v.aplicativos.tiktok : v.aplicativos.meta).configurado;
      if (!b.redesDestino.some(app))
        throw new ErroHttp(503, "Aplicativo da Meta/TikTok não configurado ou não aprovado: nada foi publicado.");
      const redes = b.redesDestino.map((rede) => ({
        rede,
        aplicativoConfigurado: app(rede),
        contas: v.contas.filter((c) => c.rede === rede).map((c) => ({ id: c.id, nome: c.nome })),
        publicacoes: v.publicacoes
          .filter((p) => p.rede === rede)
          .slice(0, 20)
          .map((p) => ({
            id: p.id,
            estado: p.estado,
            idPostagemExterna: p.post ?? null,
            url: p.url ?? null,
            criadoEm: p.criadoEm,
            atualizadoEm: p.atualizadoEm,
          })),
      }));
      return {
        ok: true,
        // A publicação sai pela fila do Estúdio (vídeo renderizado → regras → rede); esta rota não publica sozinha.
        publicacao: "fila_do_estudio",
        semConta: redes.filter((r) => r.aplicativoConfigurado && r.contas.length === 0).map((r) => r.rede),
        redes,
      };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Radar de mercado: calculado do que a rotina de mercado grava; sem rotina, "sem dados"
  // -----------------------------------------------------------------------------------------------------------
  app.get(
    "/api/inteligencia/competitiva/radar-brechas",
    rota("imobiliaria.ler", async (e) => {
      const r = deps.rotinaMercado;
      if (!r) throw new ErroHttp(503, "Rotina de mercado indisponível neste servidor.");
      const empresa = r.empresa ? await r.empresa(e.tenantId, e.empresaId) : e.empresaId;
      if (!empresa) throw new ErroHttp(404, "Radar indisponível para esta empresa.");
      const [rotinas, tarefas] = await Promise.all([
        r.repositorio.transacao(e.tenantId, (tx) =>
          tx.listar<{ dia: string; snapshot: SnapshotDia; executadaEm: string }>("mercado_rotina", empresa),
        ),
        r.repositorio.transacao(e.tenantId, (tx) => tx.listar<TarefaPreco>("mercado_tarefa", empresa)),
      ]);
      const ultima = rotinas.sort((a, b) => b.dia.localeCompare(a.dia))[0];
      if (!ultima)
        return { ok: true, semDados: true, mensagem: "Sem dados: a rotina do radar de mercado ainda não rodou." };
      const u = ultima.snapshot.unidades;
      const contar = (posicao: string) => u.filter((x) => x.posicao === posicao).length;
      return {
        ok: true,
        semDados: false,
        origem: "rotina_mercado",
        dia: ultima.dia,
        executadaEm: ultima.executadaEm,
        mercado: {
          anunciosMonitorados: ultima.snapshot.mercado.anuncios,
          novosNoDia: ultima.snapshot.mercado.novosHoje,
          quedasDePrecoNoDia: ultima.snapshot.mercado.quedasHoje,
          anunciosPorFonte: ultima.snapshot.mercado.porFonte,
          fontesMonitoradas: Object.keys(ultima.snapshot.mercado.porFonte).length,
        },
        nossoAcervo: {
          unidadesComparadas: u.length,
          acimaDaFaixa: contar("acima"),
          dentroDaFaixa: contar("dentro"),
          abaixoDaFaixa: contar("abaixo"),
          semAmostra: u.filter((x) => x.posicao === null).length,
        },
        unidadesAcimaDaFaixa: u
          .filter((x) => x.posicao === "acima")
          .sort((a, b) => b.diasAcima - a.diasAcima)
          .slice(0, 20)
          .map((x) => ({
            imovelId: x.imovelId,
            titulo: x.titulo,
            bairro: x.bairro,
            preco: x.preco,
            diferencaMedianaPct: x.diferencaMedianaPct,
            diasAcima: x.diasAcima,
            amostra: x.amostra,
          })),
        tarefasDePrecoPendentes: tarefas.filter((t) => t.estado === "pendente").length,
      };
    }),
  );

  app.get(
    "/api/plataforma/atendimento/sdr/envios",
    rota("imobiliaria.lead.ler", async (e) => {
      const envios = await repo.transacao(e.tenantId, (tx) =>
        tx.listar<{ id: string; em: string }>(TIPO.envioSdr, e.empresaId),
      );
      return { ok: true, envios: envios.sort((a, b) => b.em.localeCompare(a.em)).slice(0, 200) };
    }),
  );
}

/**
 * Ferramentas do pós-venda montadas a partir dos serviços do servidor: andamento da OS da ótica (sem receita nem
 * cliente), ordem da Resolve pelo protocolo e segunda via da cobrança (links atuais do Asaas quando emitida lá).
 */
export function depsPosVendaDoServidor(f: {
  statusOs: (tenantId: string, protocolo: string) => Promise<StatusOsOtica | null>;
  ordensResolve: (tenantId: string) => Promise<
    {
      protocolo: string;
      status: string;
      agendamento?: { data: string; faixa: string } | null;
      pagamento?: unknown;
    }[]
  >;
  cobrancas: RepositorioRegistros;
  asaas?: { consultar?: (asaasId: string) => Promise<{ bankSlipUrl: string; invoiceUrl: string } | null> };
}): NonNullable<DepsPlataformaIaOnda11["posVenda"]> {
  return {
    statusOsOtica: f.statusOs,
    andamentoResolve: async (tenantId, protocolo) => {
      const o = (await f.ordensResolve(tenantId)).find((x) => x.protocolo === protocolo);
      return o
        ? {
            protocolo: o.protocolo,
            status: o.status,
            agendamento: o.agendamento ? { data: o.agendamento.data, faixa: o.agendamento.faixa } : null,
            pago: !!o.pagamento,
          }
        : null;
    },
    segundaVia: async (tenantId, empresaId, cobrancaId) => {
      const dados = await f.cobrancas.transacao(tenantId, async (tx) => {
        const c = await tx.obter<{
          id: string;
          valorCentavos: number;
          vencimento: string;
          cancelada: boolean;
          dadosProvedor?: { asaasId?: string; bankSlipUrl?: string; invoiceUrl?: string };
        }>("cobranca", cobrancaId, empresaId);
        if (!c || c.cancelada) return null;
        const movs = (
          await tx.listar<{ cobrancaId: string; tipo: string; valorCentavos: number }>("movimento", empresaId)
        ).filter((m) => m.cobrancaId === cobrancaId);
        const liquidado = movs.reduce((t, m) => t + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
        return { c, pago: liquidado >= c.valorCentavos };
      });
      if (!dados) return null;
      const { c, pago } = dados;
      let boleto = c.dadosProvedor?.bankSlipUrl || null;
      let fatura = c.dadosProvedor?.invoiceUrl || null;
      if (!pago && c.dadosProvedor?.asaasId && f.asaas?.consultar) {
        const atual = await f.asaas.consultar(c.dadosProvedor.asaasId).catch(() => null);
        if (atual) {
          boleto = atual.bankSlipUrl || boleto;
          fatura = atual.invoiceUrl || fatura;
        }
      }
      return {
        cobrancaId: c.id,
        vencimento: c.vencimento,
        valorCentavos: c.valorCentavos,
        pago,
        boletoUrl: pago ? null : boleto,
        faturaUrl: pago ? null : fatura,
      };
    },
  };
}

/** Especialista da ótica montado do módulo: estoque inteligente gravado e transferência entre lojas. */
export function especialistaOticaDoModulo(
  otica: Pick<ServicoOtica, "hoje" | "listarProdutos" | "saldosCrus" | "todosMovimentos" | "transferir">,
  empresaDe: (tenantId: string) => string,
  prazoReposicaoDias = 15,
): NonNullable<NonNullable<DepsPlataformaIaOnda11["especialistas"]>["otica"]> {
  return {
    estoque: async (tenantId) => {
      const empresa = empresaDe(tenantId);
      return inteligenciaEstoque({
        hoje: otica.hoje(),
        produtos: await otica.listarProdutos(tenantId, empresa),
        saldos: await otica.saldosCrus(tenantId, empresa),
        movimentos: await otica.todosMovimentos(tenantId, empresa),
        prazoReposicaoDias,
      });
    },
    transferir: (tenantId, autor, t) => otica.transferir(tenantId, empresaDe(tenantId), autor, t),
  };
}

/** Comitê de crédito montado do módulo: análise do dossiê gravado e decisão pela regra do próprio módulo. */
export function especialistaComiteDoModulo(
  credito: Pick<ServicoCredito, "obter" | "analise" | "decidir">,
  documentosDe: (tenantId: string) => DocumentosDaPessoa,
): NonNullable<NonNullable<DepsPlataformaIaOnda11["especialistas"]>["comite"]> {
  return {
    analisar: async (tenantId, dossieId) => {
      const d: Dossie | null = await credito.obter(tenantId, dossieId).catch(() => null);
      if (!d) return null;
      const a = await credito.analise(tenantId, d, documentosDe(tenantId));
      return {
        numero: d.numero,
        etapa: d.etapa,
        operacao: d.operacao,
        versaoRegistro: d.versaoRegistro,
        alcada: a.regras.alcada,
        impedimentos: a.regras.impedimentos,
        checklistCompleto: a.checklistCompleto,
        documentosDisponiveis: a.documentosDisponiveis,
        indicadores: { ...a.indicadores },
      };
    },
    decidir: (tenantId, autor, e) => credito.decidir(tenantId, autor, e, documentosDe(tenantId)),
  };
}
