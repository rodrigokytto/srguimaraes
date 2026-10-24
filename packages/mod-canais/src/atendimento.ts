/**
 * Central do atendimento: liga webhook, conversas, bot, fila humana e fila de saída.
 * Rede (Meta, IA) só fora das transações do repositório.
 */
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { NOME_SERVICO_CONTATOS, type ServicoContatos } from "@plataforma/mod-crm";
import {
  BarramentoMemoria,
  type ContextoPlataforma,
  type DependenciasModulo,
  type FerramentaAgente,
  RegistroServicos,
} from "@plataforma/modulo-sdk";
import { AGENTE_ATENDENTE, type CerebroAtendimento, decidirBot, PERMISSOES_AGENTE_ATENDENTE } from "./bot.ts";
import { type AdaptadorWhatsApp, lerWebhook, type MensagemRecebida, type SaidaMeta } from "./meta.ts";
import { assinaturaValida, janelaAberta, pareceReceita, pedidoHumano, pedidoOptOut, textoIgual } from "./regras.ts";
import type { Roteamento } from "./roteamento.ts";
import type { ServicoCanais } from "./servico.ts";
import { type Canal, type Conversa, ErroCanais } from "./tipos.ts";

const SEGREDO_APP = "WHATSAPP_APP_SECRET";
const SEGREDO_VERIFICACAO = "WHATSAPP_VERIFY_TOKEN";
const SERVICO_VINCULOS = "pessoas.vinculos";
interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}

export const MENSAGEM_TRANSFERENCIA = (protocolo: string) =>
  `Certo! Vou chamar uma pessoa da nossa equipe para continuar o atendimento. Seu protocolo é ${protocolo}.`;
export const MENSAGEM_OPTOUT =
  "Pronto, você não vai mais receber mensagens de ofertas por aqui. Se precisar de atendimento, é só escrever.";

export interface DependenciasCentral {
  servico: ServicoCanais;
  roteamento: Roteamento;
  adaptador: AdaptadorWhatsApp;
  /** Lê um segredo pelo nome (variável de ambiente montada do Secret Manager). Nunca do banco. */
  segredo: (nome: string) => string | undefined;
  cerebro?: CerebroAtendimento;
  /** Transcrição de áudio (ServicosIA.transcrever), quando o serviço de transcrição estiver ligado. */
  transcrever?: (audio: Blob) => Promise<string>;
  ferramentas: () => FerramentaAgente[];
  /** Busca a pessoa (Cliente 360) pelo telefone E.164; só um resultado exato vincula. */
  identificarPessoa?: (deps: DependenciasModulo, tenantId: string, telefone: string) => Promise<string | null>;
  agora?: () => Date;
}

export class CentralAtendimento {
  private readonly d: DependenciasCentral;
  deps: DependenciasModulo = { db: null, eventos: new BarramentoMemoria(), servicos: new RegistroServicos() };
  private readonly agora: () => Date;
  constructor(d: DependenciasCentral) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }
  get servico() {
    return this.d.servico;
  }
  get iaConfigurada() {
    return !!this.d.cerebro;
  }
  get transcricaoConfigurada() {
    return !!this.d.transcrever;
  }
  webhookConfigurado() {
    return { appSecret: !!this.d.segredo(SEGREDO_APP), tokenVerificacao: !!this.d.segredo(SEGREDO_VERIFICACAO) };
  }
  /** Canal configurado = token presente no ambiente + app secret do webhook. O valor nunca sai daqui. */
  canalConfigurado(canal: Canal): boolean {
    return !canal.exemplo && !!this.d.segredo(canal.tokenRef) && !!this.d.segredo(SEGREDO_APP);
  }
  private credencial(canal: Canal) {
    const token = canal.exemplo ? undefined : this.d.segredo(canal.tokenRef);
    return token ? { phoneNumberId: canal.phoneNumberId, token } : null;
  }

  // ---------- webhook ----------

  /** GET de verificação da Meta: devolve hub.challenge se o token conferir. */
  verificar(q: Record<string, unknown>): { status: number; corpo: string } {
    const esperado = this.d.segredo(SEGREDO_VERIFICACAO);
    if (!esperado) return { status: 503, corpo: "Webhook não configurado." };
    const modo = q["hub.mode"];
    const token = q["hub.verify_token"];
    const desafio = q["hub.challenge"];
    if (modo === "subscribe" && typeof token === "string" && typeof desafio === "string" && textoIgual(token, esperado))
      return { status: 200, corpo: desafio };
    return { status: 403, corpo: "Token de verificação inválido." };
  }

  /** POST do webhook: confere a assinatura no corpo bruto antes de qualquer leitura. */
  async receber(
    corpoBruto: Buffer,
    assinatura: string | undefined,
  ): Promise<{ status: number; corpo: Record<string, number | string> }> {
    const segredo = this.d.segredo(SEGREDO_APP);
    if (!segredo) return { status: 503, corpo: { erro: "Webhook não configurado." } };
    if (!assinaturaValida(corpoBruto, assinatura, segredo))
      return { status: 401, corpo: { erro: "Assinatura inválida." } };
    let json: unknown;
    try {
      json = JSON.parse(corpoBruto.toString("utf8"));
    } catch {
      return { status: 400, corpo: { erro: "Corpo inválido." } };
    }
    const { mensagens, status } = lerWebhook(json);
    const contagem = { recebidas: 0, duplicadas: 0, status: 0, ignoradas: 0 };
    const tenants = new Set<string>();
    for (const m of mensagens) {
      const destino = await this.destino(m.phoneNumberId);
      if (!destino) {
        contagem.ignoradas += 1;
        continue;
      }
      tenants.add(destino.tenantId);
      const r = await this.processarMensagem(destino.tenantId, destino.canal, m);
      contagem[r === "duplicada" ? "duplicadas" : "recebidas"] += 1;
    }
    for (const s of status) {
      const destino = await this.destino(s.phoneNumberId);
      if (!destino) {
        contagem.ignoradas += 1;
        continue;
      }
      tenants.add(destino.tenantId);
      await this.d.servico.registrarStatus(destino.tenantId, s);
      contagem.status += 1;
    }
    for (const t of tenants) await this.processarFila(t);
    return { status: 200, corpo: contagem };
  }

  private async destino(phoneNumberId: string) {
    const rota = await this.d.roteamento.tenantDoNumero(phoneNumberId);
    if (!rota) return null;
    const canal = await this.d.servico.canal(rota.tenantId, rota.canalId);
    if (!canal?.ativo || canal.phoneNumberId !== phoneNumberId) return null;
    return { tenantId: rota.tenantId, canal };
  }

  private ctxAgente(tenantId: string): ContextoPlataforma & { tenantId: string } {
    return {
      tenantId,
      usuarioId: AGENTE_ATENDENTE,
      permissoes: new Set(PERMISSOES_AGENTE_ATENDENTE),
      db: this.deps.db,
      eventos: this.deps.eventos,
      servicos: this.deps.servicos,
    };
  }

  /** Mensagem do cliente: registra (idempotente), descadastro, bot ou fila humana. */
  async processarMensagem(t: string, canal: Canal, m: MensagemRecebida): Promise<"duplicada" | "registrada"> {
    let pessoaId: string | null = null;
    if (this.d.identificarPessoa) {
      try {
        pessoaId = await this.d.identificarPessoa(this.deps, t, `+${m.waId.replace(/\D/g, "")}`);
      } catch {
        pessoaId = null;
      }
    }
    const midiaDeOtica = canal.empresaTipo === "otica" && (m.tipo === "imagem" || m.tipo === "documento");
    const sensivel: "saude" | null = (m.texto && pareceReceita(m.texto)) || midiaDeOtica ? "saude" : null;
    const bot = !!this.d.cerebro && canal.botAtivo;
    const r = await this.d.servico.receber(t, canal, m, { estadoInicial: bot ? "bot" : "na_fila", pessoaId, sensivel });
    if (r.duplicada) return "duplicada";
    // Evento só com ids: o conteúdo da mensagem não sai do módulo.
    await this.deps.eventos.publicar("canais.mensagem.recebida", t, {
      conversaId: r.conversa.id,
      mensagemId: r.mensagem.id,
      canalId: canal.id,
      empresaId: r.conversa.empresaId,
      pessoaId: r.conversa.pessoaId,
    });

    let texto = m.texto;
    let ehSensivel: "saude" | null = sensivel;
    if (m.tipo === "audio" && m.midiaId && this.d.transcrever) {
      const cred = this.credencial(canal);
      if (cred && this.d.adaptador.baixarMidia) {
        try {
          texto = (await this.d.transcrever(await this.d.adaptador.baixarMidia(cred, m.midiaId))).trim() || null;
          if (texto) {
            ehSensivel = pareceReceita(texto) ? "saude" : null;
            await this.d.servico.anotarTranscricao(t, r.conversa.id, r.mensagem.id, texto, ehSensivel);
          }
        } catch {
          texto = null;
        }
      }
    }

    if (texto && pedidoOptOut(texto)) {
      await this.d.servico.registrarOptOut(t, r.conversa.telefone, r.conversa.pessoaId, canal.id);
      await this.deps.eventos.publicar("canais.contato.optout", t, {
        conversaId: r.conversa.id,
        pessoaId: r.conversa.pessoaId,
        finalidades: ["marketing_proprio", "compartilhamento_grupo"],
      });
      await this.d.servico.alterar(t, r.conversa.id, "cliente", "descadastro", () => {}, "mensagens ativas revogadas");
      await this.responder(t, r.conversa.id, `optout:${m.wamid}`, MENSAGEM_OPTOUT, "sistema");
      return "registrada";
    }
    if (r.conversa.estado !== "bot") return "registrada";

    if (ehSensivel) {
      await this.paraFila(
        t,
        r.conversa,
        "Mensagem com possível receita/dado de saúde: só atendimento humano.",
        AGENTE_ATENDENTE,
      );
      await this.responder(
        t,
        r.conversa.id,
        `transferencia:${m.wamid}`,
        MENSAGEM_TRANSFERENCIA(r.conversa.protocolo),
        "bot",
      );
      return "registrada";
    }
    if (!texto || m.tipo === "imagem" || m.tipo === "documento") {
      // Imagem e documento ficam só como referência (id da mídia): a IA não vê.
      await this.paraFila(t, r.conversa, "Mensagem com mídia ou sem texto: atendimento humano.", AGENTE_ATENDENTE);
      return "registrada";
    }
    if (pedidoHumano(texto)) {
      await this.paraFila(t, r.conversa, "Cliente pediu para falar com uma pessoa.", "cliente");
      await this.responder(
        t,
        r.conversa.id,
        `transferencia:${m.wamid}`,
        MENSAGEM_TRANSFERENCIA(r.conversa.protocolo),
        "bot",
      );
      return "registrada";
    }
    const cerebro = this.d.cerebro;
    if (!cerebro) {
      await this.paraFila(t, r.conversa, "Sem IA configurada: atendimento humano.", "sistema");
      return "registrada";
    }
    const decisao = await decidirBot({
      tenantId: t,
      canal,
      conversa: r.conversa,
      mensagens: await this.d.servico.mensagens(t, r.conversa.id),
      cerebro,
      ferramentas: this.d.ferramentas(),
      ctx: this.ctxAgente(t),
    });
    if (decisao.tipo === "responder") {
      await this.responder(t, r.conversa.id, `bot:${m.wamid}`, decisao.texto, "bot");
      return "registrada";
    }
    await this.paraFila(t, r.conversa, decisao.motivo, AGENTE_ATENDENTE);
    if (decisao.sugestao)
      await this.d.servico.anexarMensagem(t, r.conversa.id, {
        direcao: "sugestao",
        tipo: "texto",
        texto: decisao.sugestao,
        midiaId: null,
        sensivel: null,
        wamid: null,
        envioId: null,
        autor: AGENTE_ATENDENTE,
        em: this.agora().toISOString(),
      });
    return "registrada";
  }

  private async paraFila(t: string, c: Conversa, motivo: string, autor: string) {
    await this.d.servico.alterar(
      t,
      c.id,
      autor,
      "transferida_para_fila",
      (x) => {
        if (x.estado === "bot") x.estado = "na_fila";
        x.motivoFila = motivo;
      },
      motivo,
    );
  }

  /** Resposta automática (bot/sistema) dentro da janela. Falha de janela não derruba o webhook. */
  private async responder(t: string, conversaId: string, chave: string, texto: string, autor: string) {
    try {
      await this.d.servico.enfileirar(t, {
        conversaId,
        chave,
        conteudo: { tipo: "texto", texto },
        autor,
        ativo: false,
      });
    } catch (e) {
      if (!(e instanceof ErroCanais)) throw e;
    }
  }

  // ---------- mensagens ativas ----------

  /**
   * Mensagem ativa (template de marketing / oferta): exige pessoa identificada, sem descadastro,
   * consentimento (marketing próprio, ou compartilhamento no grupo quando a pessoa não tem vínculo
   * com a empresa) e limite de contato do grupo (4 em 30 dias, 48 h entre contatos).
   */
  async verificarAtivo(t: string, c: Conversa): Promise<{ permitido: boolean; motivo?: string }> {
    const autorizacao = await this.verificarConsentimentoAtivo(t, c);
    if (!autorizacao.permitido || !c.pessoaId) return autorizacao;
    try {
      return await this.deps.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(t, c.pessoaId);
    } catch {
      return { permitido: false, motivo: "Serviço global de contatos indisponível: mensagem ativa bloqueada." };
    }
  }

  /** Revalida autorização no despacho sem contar a reserva do próprio envio como novo contato. */
  private async verificarConsentimentoAtivo(t: string, c: Conversa): Promise<{ permitido: boolean; motivo?: string }> {
    if (!c.pessoaId)
      return { permitido: false, motivo: "Contato sem cadastro no Cliente 360: não há consentimento verificável." };
    if (await this.d.servico.temOptOut(t, c.telefone))
      return { permitido: false, motivo: "O cliente pediu para não receber mensagens ativas (descadastro)." };
    const s = this.deps.servicos;
    if (!s.existe(NOME_SERVICO_CONSENTIMENTOS))
      return { permitido: false, motivo: "Serviço de consentimentos indisponível: mensagem ativa bloqueada." };
    try {
      const vinculos = s.existe(SERVICO_VINCULOS)
        ? await s.obter<ServicoVinculos>(SERVICO_VINCULOS).empresasDaPessoa(t, c.pessoaId)
        : [];
      const finalidade = vinculos.includes(c.empresaId) ? "marketing_proprio" : "compartilhamento_grupo";
      const ok = await s
        .obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
        .possuiBase(t, c.pessoaId, finalidade, c.empresaId);
      if (!ok)
        return {
          permitido: false,
          motivo:
            finalidade === "compartilhamento_grupo"
              ? "Oferta de outra empresa do grupo sem consentimento de compartilhamento."
              : "Sem consentimento para mensagens de marketing.",
        };
    } catch {
      return { permitido: false, motivo: "Não foi possível conferir o consentimento: mensagem ativa bloqueada." };
    }
    return { permitido: true };
  }

  // ---------- fila de saída ----------

  /** Envia o que está pronto. Sem token configurado, nada sai: o envio falha com motivo e pode ser reprocessado. */
  async processarFila(t: string, envioId?: string) {
    // O diário do grupo (CRM) nunca derruba a fila: falha aqui é recuperada na próxima passada
    // e, no pior caso, a reserva conta como contato depois de 24 h.
    const diario = async (acao: "confirmar" | "cancelar", envioId: string) => {
      if (!this.deps.servicos.existe(NOME_SERVICO_CONTATOS)) return;
      try {
        await this.deps.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS)[acao](t, `canais:${envioId}`);
      } catch {
        // Sem dados pessoais em log; o envio segue e a conciliação recupera.
      }
    };
    // Recupera confirmação local cujo registro global falhou (inclusive webhook tardio), só dos últimos 7 dias.
    const desde = this.agora().getTime() - 7 * 86_400_000;
    for (const e of await this.d.servico.listarEnvios(t)) {
      if (e.ativo && ["enviado", "entregue", "lido"].includes(e.estado) && Date.parse(e.atualizadoEm) >= desde)
        await diario("confirmar", e.id);
    }
    const lote = await this.d.servico.reservar(t, 20, envioId);
    const resultados = [];
    for (const { envio, conversa, mensagem } of lote) {
      const liberarReserva = async () => {
        if (envio.ativo) await diario("cancelar", envio.id);
      };
      const canal = await this.d.servico.canal(t, envio.canalId);
      const cred = canal ? this.credencial(canal) : null;
      if (!canal || !cred || !canal.ativo) {
        await liberarReserva();
        resultados.push(
          await this.d.servico.concluir(t, envio.id, {
            ok: false,
            retentavel: false,
            erro:
              canal && !canal.ativo
                ? "Canal desativado: nada foi enviado."
                : canal?.exemplo
                  ? "Canal de exemplo: nada é enviado."
                  : "Canal não configurado (token ausente no ambiente): nada foi enviado.",
          }),
        );
        continue;
      }
      if (envio.ativo) {
        // Consentimento e limite do grupo são conferidos abaixo, na reserva do diário único do CRM.
        const modelos = await this.d.servico.listarTemplates(t);
        if (
          !envio.template ||
          !modelos.some(
            (m) =>
              m.nome === envio.template!.nome &&
              m.idioma === envio.template!.idioma &&
              m.situacao === "aprovado" &&
              m.categoria === "marketing" &&
              (!m.canalId || m.canalId === conversa.canalId),
          )
        ) {
          await liberarReserva();
          resultados.push(
            await this.d.servico.concluir(t, envio.id, {
              ok: false,
              retentavel: false,
              erro: "Template de marketing não está aprovado para este canal.",
            }),
          );
          continue;
        }
      }
      if (envio.tipo === "texto" && !janelaAberta(conversa.ultimaEntradaEm, this.agora())) {
        resultados.push(
          await this.d.servico.concluir(t, envio.id, {
            ok: false,
            retentavel: false,
            erro: "Janela de 24 h fechou antes do envio: use um template.",
          }),
        );
        continue;
      }
      if (envio.ativo) {
        const autorizacao = await this.verificarConsentimentoAtivo(t, conversa);
        if (!autorizacao.permitido) {
          await liberarReserva();
          resultados.push(
            await this.d.servico.concluir(t, envio.id, {
              ok: false,
              retentavel: false,
              erro: autorizacao.motivo ?? "Mensagem ativa sem autorização vigente.",
            }),
          );
          continue;
        }
        try {
          const reserva = await this.deps.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).reservar(t, {
            pessoaId: conversa.pessoaId!,
            empresaId: conversa.empresaId,
            chave: `canais:${envio.id}`,
            canal: "whatsapp",
          });
          if (!reserva.permitido || reserva.estado === "confirmado") {
            // Tentativa anterior desta mesma chave não pode ficar reservando a pessoa.
            if (!reserva.permitido) await liberarReserva();
            resultados.push(
              await this.d.servico.concluir(t, envio.id, {
                ok: false,
                retentavel: false,
                erro:
                  reserva.estado === "confirmado"
                    ? "Contato já confirmado no grupo: concilie o status sem reenviar."
                    : (reserva.motivo ?? "Limite global bloqueou a mensagem."),
              }),
            );
            continue;
          }
        } catch {
          resultados.push(
            await this.d.servico.concluir(t, envio.id, {
              ok: false,
              retentavel: false,
              erro: "Não foi possível reservar o limite global: nada foi enviado.",
            }),
          );
          continue;
        }
      }
      const saida: SaidaMeta =
        envio.tipo === "template" && envio.template
          ? {
              tipo: "template",
              para: conversa.telefone,
              nome: envio.template.nome,
              idioma: envio.template.idioma,
              variaveis: envio.template.variaveis,
            }
          : { tipo: "texto", para: conversa.telefone, texto: mensagem.texto ?? "" };
      let r: Awaited<ReturnType<AdaptadorWhatsApp["enviar"]>>;
      // Se o processo morrer após a chamada externa, a incerteza já está persistida.
      await this.d.servico.marcarIncerto(t, envio.id);
      try {
        r = await this.d.adaptador.enviar(cred, saida);
      } catch {
        r = {
          ok: false,
          retentavel: false,
          incerto: true,
          erro: "Resultado do envio incerto: concilie com o provedor antes de reenviar.",
        };
        await this.d.servico.marcarIncerto(t, envio.id);
      }
      if (!r.ok && r.incerto) {
        await this.d.servico.marcarIncerto(t, envio.id);
        r = { ...r, retentavel: false };
      }
      const concluido = await this.d.servico.concluir(t, envio.id, r);
      resultados.push(concluido);
      if (envio.ativo && r.ok) await diario("confirmar", envio.id);
      // Falha definitiva (inclusive quando acabam as tentativas automáticas) libera a reserva; incerteza não.
      else if (
        envio.ativo &&
        !r.ok &&
        !r.incerto &&
        !concluido.resultadoIncerto &&
        (!r.retentavel || concluido.estado === "falhou")
      )
        await diario("cancelar", envio.id);
    }
    return resultados;
  }
}
