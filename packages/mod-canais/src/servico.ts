/**
 * Domínio do atendimento sobre o registro do schema `canais`. Cada método é uma transação por tenant
 * (serializada), então idempotência por wamid/chave e numeração de protocolo não disputam entre si.
 * Nenhuma chamada de rede acontece aqui dentro.
 */

import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { respeitaLimiteContato } from "@plataforma/mod-crm";
import type { MensagemRecebida, StatusRecebido } from "./meta.ts";
import {
  aplicarStatus,
  chaveTelefone,
  type EstadoConversa,
  formatarProtocolo,
  janelaAberta,
  MAXIMO_TENTATIVAS,
  paraE164,
  preencherTemplate,
  proximaTentativa,
  type SituacaoSla,
  situacaoSla,
  variaveisTemplate,
} from "./regras.ts";
import {
  type Canal,
  CONFIGURACAO_PADRAO,
  type Configuracao,
  type ConteudoEnvio,
  type Conversa,
  type Envio,
  ErroCanais,
  type Leitura,
  type Mensagem,
  type Template,
} from "./tipos.ts";

const T = {
  canal: "canal",
  template: "template",
  config: "config",
  conversa: "conversa",
  aberta: "conversa_aberta",
  wamid: "wamid",
  statusVisto: "status_visto",
  statusOrfao: "status_orfao",
  envio: "envio",
  envioChave: "envio_chave",
  optout: "optout",
  contatoAtivo: "contato_ativo",
  sequencia: "sequencia",
  msg: (conversaId: string) => `msg:${conversaId}`,
  leitura: (conversaId: string) => `leitura:${conversaId}`,
} as const;

/** Reserva de envio que passou disso sem resposta (processo caiu) volta para a fila. */

export interface ResultadoRecebimento {
  duplicada: boolean;
  conversa: Conversa;
  mensagem: Mensagem;
  nova: boolean;
}

export interface FiltroConversas {
  empresaId?: string;
  estado?: EstadoConversa | "abertas";
  responsavel?: "meus" | "sem" | string;
  sla?: SituacaoSla;
}

export class ServicoCanais {
  readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  private iso() {
    return this.agora().toISOString();
  }

  // ---------- configuração ----------

  async configuracao(t: string): Promise<Configuracao> {
    return this.repo.transacao(
      t,
      async (tx) => (await tx.obter<Configuracao>(T.config, "geral")) ?? CONFIGURACAO_PADRAO,
    );
  }
  async salvarConfiguracao(t: string, autor: string, e: { retencaoDias: number; slaPrimeiraRespostaMin: number }) {
    const c: Configuracao = { ...e, atualizadoEm: this.iso(), autor };
    await this.repo.transacao(t, (tx) => tx.salvar(T.config, "geral", null, c));
    return c;
  }

  async listarCanais(t: string): Promise<Canal[]> {
    return this.repo.transacao(t, (tx) => tx.listar<Canal>(T.canal));
  }
  async canal(t: string, id: string): Promise<Canal | null> {
    return this.repo.transacao(t, (tx) => tx.obter<Canal>(T.canal, id));
  }
  async canalPorNumero(t: string, phoneNumberId: string): Promise<Canal | null> {
    return (await this.listarCanais(t)).find((c) => c.phoneNumberId === phoneNumberId) ?? null;
  }
  async salvarCanal(
    t: string,
    autor: string,
    e: Omit<Canal, "id" | "atualizadoEm" | "autor"> & { id?: string },
    idNovo?: string,
  ) {
    return this.repo.transacao(t, async (tx) => {
      const todos = await tx.listar<Canal>(T.canal);
      const id = e.id ?? idNovo ?? randomUUID();
      if (e.id && !todos.some((c) => c.id === e.id)) throw new ErroCanais("NOT_FOUND", "Canal não encontrado.");
      if (todos.some((c) => c.phoneNumberId === e.phoneNumberId && c.id !== id))
        throw new ErroCanais("CONFLICT", "Este phone_number_id já está cadastrado em outro canal.");
      const canal: Canal = { ...e, id, atualizadoEm: this.iso(), autor };
      await tx.salvar(T.canal, id, canal.empresaId, canal);
      return canal;
    });
  }

  async listarTemplates(t: string): Promise<Template[]> {
    return this.repo.transacao(t, (tx) => tx.listar<Template>(T.template));
  }
  async salvarTemplate(
    t: string,
    autor: string,
    e: Omit<Template, "id" | "variaveis" | "atualizadoEm" | "autor"> & { id?: string },
  ) {
    return this.repo.transacao(t, async (tx) => {
      const todos = await tx.listar<Template>(T.template);
      const id = e.id ?? randomUUID();
      if (e.id && !todos.some((x) => x.id === e.id)) throw new ErroCanais("NOT_FOUND", "Template não encontrado.");
      if (todos.some((x) => x.id !== id && x.nome === e.nome && x.idioma === e.idioma && x.canalId === e.canalId))
        throw new ErroCanais("CONFLICT", "Já existe template com este nome e idioma.");
      const tpl: Template = { ...e, id, variaveis: variaveisTemplate(e.corpo), atualizadoEm: this.iso(), autor };
      await tx.salvar(T.template, id, null, tpl);
      return tpl;
    });
  }

  // ---------- recebimento ----------

  private async proximoProtocolo(tx: TransacaoRegistros) {
    const ano = this.agora().getUTCFullYear();
    const seq = (await tx.obter<{ n: number }>(T.sequencia, `protocolo:${ano}`)) ?? { n: 0 };
    seq.n += 1;
    await tx.salvar(T.sequencia, `protocolo:${ano}`, null, seq);
    return formatarProtocolo(ano, seq.n);
  }

  private async anexar(
    tx: TransacaoRegistros,
    c: Conversa,
    m: Omit<Mensagem, "id" | "seq" | "conversaId">,
  ): Promise<Mensagem> {
    c.totalMensagens += 1;
    const msg: Mensagem = { ...m, id: randomUUID(), conversaId: c.id, seq: c.totalMensagens };
    await tx.salvar(T.msg(c.id), msg.id, c.empresaId, msg);
    return msg;
  }

  private async gravar(tx: TransacaoRegistros, c: Conversa) {
    await tx.salvar(T.conversa, c.id, c.empresaId, c);
  }

  /**
   * Registra uma mensagem do cliente. Idempotente por wamid: a Meta reentrega o mesmo webhook
   * e a mensagem repetida devolve `duplicada` sem criar nada.
   */
  async receber(
    t: string,
    canal: Canal,
    m: MensagemRecebida,
    opcoes: { estadoInicial: EstadoConversa; pessoaId: string | null; sensivel: "saude" | null },
  ): Promise<ResultadoRecebimento> {
    return this.repo.transacao(t, async (tx) => {
      const visto = await tx.obter<{ conversaId: string; mensagemId: string }>(T.wamid, m.wamid);
      if (visto) {
        const conversa = await tx.obter<Conversa>(T.conversa, visto.conversaId);
        const mensagem = await tx.obter<Mensagem>(T.msg(visto.conversaId), visto.mensagemId);
        if (conversa && mensagem) return { duplicada: true, conversa, mensagem, nova: false };
      }
      const chave = `${canal.id}|${m.waId}`;
      const aberta = await tx.obter<{ conversaId: string | null }>(T.aberta, chave);
      let c = aberta?.conversaId ? await tx.obter<Conversa>(T.conversa, aberta.conversaId) : null;
      let nova = false;
      if (!c || c.estado === "encerrada") {
        nova = true;
        c = {
          id: randomUUID(),
          protocolo: await this.proximoProtocolo(tx),
          canalId: canal.id,
          empresaId: canal.empresaId,
          telefone: paraE164(m.waId),
          waId: m.waId,
          nomePerfil: m.nomePerfil,
          pessoaId: opcoes.pessoaId,
          estado: opcoes.estadoInicial,
          responsavelId: null,
          motivoFila: opcoes.estadoInicial === "na_fila" ? "Sem atendimento automático: aguardando a equipe." : null,
          abertaEm: m.em,
          primeiraRespostaEm: null,
          ultimaEntradaEm: null,
          ultimaMensagemEm: m.em,
          encerradaEm: null,
          totalMensagens: 0,
          naoLidas: 0,
          historico: [{ em: this.iso(), acao: "aberta", autor: "cliente" }],
          ...(canal.exemplo ? { exemplo: true } : {}),
        };
        await tx.salvar(T.aberta, chave, canal.empresaId, { conversaId: c.id });
      }
      if (!c.pessoaId && opcoes.pessoaId) c.pessoaId = opcoes.pessoaId;
      if (m.nomePerfil) c.nomePerfil = m.nomePerfil;
      if (!c.ultimaEntradaEm || m.em > c.ultimaEntradaEm) c.ultimaEntradaEm = m.em;
      if (m.em > c.ultimaMensagemEm) c.ultimaMensagemEm = m.em;
      c.naoLidas += 1;
      if (c.estado === "aguardando_cliente") c.estado = c.responsavelId ? "em_atendimento" : "na_fila";
      const mensagem = await this.anexar(tx, c, {
        direcao: "entrada",
        tipo: m.tipo,
        texto: m.texto,
        midiaId: m.midiaId,
        sensivel: opcoes.sensivel,
        wamid: m.wamid,
        envioId: null,
        autor: "cliente",
        em: m.em,
      });
      await this.gravar(tx, c);
      await tx.salvar(T.wamid, m.wamid, c.empresaId, { conversaId: c.id, mensagemId: mensagem.id, direcao: "entrada" });
      return { duplicada: false, conversa: c, mensagem, nova };
    });
  }

  /**
   * Abre um contato iniciado pela equipe sem fabricar recebimento do cliente.
   * A chave conversa_aberta é a única fonte de verdade para não abrir duas conversas
   * do mesmo telefone no mesmo canal; a primeira mensagem, se houver, é gravada pelo
   * fluxo de saída depois desta transação.
   */
  async criarContato(
    t: string,
    canal: Canal,
    entrada: {
      telefone: string;
      nomePerfil?: string | null;
      pessoaId?: string | null;
      estadoInicial?: EstadoConversa;
      autor?: string;
      responsavelId?: string | null;
    },
  ): Promise<{ conversa: Conversa; nova: boolean }> {
    const waId = entrada.telefone.replace(/\D/g, "");
    if (!waId) throw new ErroCanais("BAD_REQUEST", "Telefone do contato é obrigatório.");
    return this.repo.transacao(t, async (tx) => {
      const chave = `${canal.id}|${waId}`;
      const aberta = await tx.obter<{ conversaId: string | null }>(T.aberta, chave);
      if (aberta?.conversaId) {
        const existente = await tx.obter<Conversa>(T.conversa, aberta.conversaId);
        if (existente && existente.estado !== "encerrada") return { conversa: existente, nova: false };
      }

      const agora = this.iso();
      const autor = entrada.autor ?? "equipe";
      const conversa: Conversa = {
        id: randomUUID(),
        protocolo: await this.proximoProtocolo(tx),
        canalId: canal.id,
        empresaId: canal.empresaId,
        telefone: paraE164(waId),
        waId,
        nomePerfil: entrada.nomePerfil ?? null,
        pessoaId: entrada.pessoaId ?? null,
        estado: entrada.estadoInicial ?? "em_atendimento",
        responsavelId: entrada.responsavelId ?? null,
        motivoFila: null,
        abertaEm: agora,
        primeiraRespostaEm: null,
        ultimaEntradaEm: null,
        ultimaMensagemEm: agora,
        encerradaEm: null,
        totalMensagens: 0,
        naoLidas: 0,
        historico: [{ em: agora, acao: "aberta", autor }],
        ...(canal.exemplo ? { exemplo: true } : {}),
      };
      await tx.salvar(T.aberta, chave, canal.empresaId, { conversaId: conversa.id });
      await this.gravar(tx, conversa);
      return { conversa, nova: true };
    });
  }

  /** Completa a mensagem com a transcrição do áudio (feita fora da transação). */
  async anotarTranscricao(t: string, conversaId: string, mensagemId: string, texto: string, sensivel: "saude" | null) {
    await this.repo.transacao(t, async (tx) => {
      const m = await tx.obter<Mensagem>(T.msg(conversaId), mensagemId);
      if (!m) return;
      await tx.salvar(T.msg(conversaId), mensagemId, null, {
        ...m,
        texto,
        transcrita: true,
        sensivel: sensivel ?? m.sensivel,
      });
    });
  }

  /**
   * Status de entrega. Idempotente por (wamid, status) e tolerante a ordem: "read" antes de "delivered"
   * não volta o estado; status de wamid ainda desconhecido fica guardado e é aplicado quando o envio registra o wamid.
   */
  async registrarStatus(t: string, s: StatusRecebido): Promise<{ aplicado: boolean; duplicado: boolean }> {
    return this.repo.transacao(t, async (tx) => {
      const chave = `${s.wamid}|${s.status}`;
      if (await tx.obter(T.statusVisto, chave)) return { aplicado: false, duplicado: true };
      await tx.salvar(T.statusVisto, chave, null, { em: s.em });
      const ref = await tx.obter<{ envioId?: string }>(T.wamid, s.wamid);
      if (!ref?.envioId) {
        const orfaos = (await tx.obter<{ itens: StatusRecebido[] }>(T.statusOrfao, s.wamid)) ?? { itens: [] };
        orfaos.itens.push(s);
        await tx.salvar(T.statusOrfao, s.wamid, null, orfaos);
        return { aplicado: false, duplicado: false };
      }
      const envio = await tx.obter<Envio>(T.envio, ref.envioId);
      if (!envio) return { aplicado: false, duplicado: false };
      this.aplicarNoEnvio(envio, s);
      await tx.salvar(T.envio, envio.id, null, envio);
      return { aplicado: true, duplicado: false };
    });
  }

  private aplicarNoEnvio(envio: Envio, s: StatusRecebido) {
    const antes = envio.estado;
    envio.estado = aplicarStatus(envio.estado, s.status);
    if (envio.estado === "falhou" && s.erro) envio.ultimoErro = `Meta informou falha: ${s.erro}`.slice(0, 300);
    if (envio.estado !== antes) {
      envio.historico.push({ em: s.em, estado: envio.estado, detalhe: `status ${s.status} da Meta` });
      envio.atualizadoEm = this.iso();
    }
  }

  // ---------- conversas ----------

  async listarConversas(t: string, filtro: FiltroConversas, usuarioId: string | null) {
    const cfg = await this.configuracao(t);
    const agora = this.agora();
    const todas = await this.repo.transacao(t, (tx) => tx.listar<Conversa>(T.conversa));
    return todas
      .map((c) => ({
        ...c,
        sla: situacaoSla(c, cfg.slaPrimeiraRespostaMin, agora),
        janelaAberta: janelaAberta(c.ultimaEntradaEm, agora),
      }))
      .filter((c) => !filtro.empresaId || c.empresaId === filtro.empresaId)
      .filter((c) =>
        !filtro.estado ? true : filtro.estado === "abertas" ? c.estado !== "encerrada" : c.estado === filtro.estado,
      )
      .filter((c) =>
        !filtro.responsavel
          ? true
          : filtro.responsavel === "meus"
            ? c.responsavelId !== null && c.responsavelId === usuarioId
            : filtro.responsavel === "sem"
              ? c.responsavelId === null
              : c.responsavelId === filtro.responsavel,
      )
      .filter((c) => !filtro.sla || c.sla === filtro.sla)
      .sort((a, b) => b.ultimaMensagemEm.localeCompare(a.ultimaMensagemEm));
  }

  async conversa(t: string, id: string): Promise<Conversa | null> {
    return this.repo.transacao(t, (tx) => tx.obter<Conversa>(T.conversa, id));
  }
  async conversaPorProtocolo(t: string, protocolo: string): Promise<Conversa | null> {
    return this.repo.transacao(
      t,
      async (tx) => (await tx.listar<Conversa>(T.conversa)).find((c) => c.protocolo === protocolo) ?? null,
    );
  }

  async mensagens(t: string, conversaId: string): Promise<Mensagem[]> {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<Mensagem>(T.msg(conversaId))).sort((a, b) => a.seq - b.seq),
    );
  }

  /** Abre a conversa para uma pessoa da equipe: zera não lidas e registra a leitura (LGPD). */
  async abrir(t: string, conversaId: string, usuarioId: string) {
    return this.repo.transacao(t, async (tx) => {
      const c = await tx.obter<Conversa>(T.conversa, conversaId);
      if (!c) throw new ErroCanais("NOT_FOUND", "Conversa não encontrada.");
      const leitura: Leitura = { id: randomUUID(), conversaId, usuarioId, em: this.iso() };
      await tx.salvar(T.leitura(conversaId), leitura.id, c.empresaId, leitura);
      if (c.naoLidas) {
        c.naoLidas = 0;
        await this.gravar(tx, c);
      }
      const mensagens = (await tx.listar<Mensagem>(T.msg(conversaId))).sort((a, b) => a.seq - b.seq);
      const envios = (await tx.listar<Envio>(T.envio)).filter((e) => e.conversaId === conversaId);
      return { conversa: c, mensagens, envios };
    });
  }

  async leituras(t: string, conversaId: string): Promise<Leitura[]> {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<Leitura>(T.leitura(conversaId))).sort((a, b) => a.em.localeCompare(b.em)),
    );
  }

  /** Muda a conversa dentro de uma transação, registrando o evento no histórico. */
  async alterar(
    t: string,
    conversaId: string,
    autor: string,
    acao: string,
    mudar: (c: Conversa) => void,
    detalhe?: string,
  ): Promise<Conversa> {
    return this.repo.transacao(t, async (tx) => {
      const c = await tx.obter<Conversa>(T.conversa, conversaId);
      if (!c) throw new ErroCanais("NOT_FOUND", "Conversa não encontrada.");
      mudar(c);
      c.historico.push({ em: this.iso(), acao, autor, ...(detalhe ? { detalhe } : {}) });
      if (c.estado === "encerrada") {
        c.encerradaEm ??= this.iso();
        await tx.salvar(T.aberta, `${c.canalId}|${c.waId}`, c.empresaId, { conversaId: null });
      }
      await this.gravar(tx, c);
      return c;
    });
  }

  async anexarMensagem(t: string, conversaId: string, m: Omit<Mensagem, "id" | "seq" | "conversaId">) {
    return this.repo.transacao(t, async (tx) => {
      const c = await tx.obter<Conversa>(T.conversa, conversaId);
      if (!c) throw new ErroCanais("NOT_FOUND", "Conversa não encontrada.");
      const msg = await this.anexar(tx, c, m);
      await this.gravar(tx, c);
      return msg;
    });
  }

  // ---------- descadastro e contatos ativos ----------

  async registrarOptOut(t: string, telefone: string, pessoaId: string | null, canalId: string) {
    await this.repo.transacao(t, (tx) =>
      tx.salvar(T.optout, chaveTelefone(telefone), null, { em: this.iso(), pessoaId, canalId }),
    );
  }
  async temOptOut(t: string, telefone: string): Promise<boolean> {
    return this.repo.transacao(t, async (tx) => !!(await tx.obter(T.optout, chaveTelefone(telefone))));
  }
  /** Contatos ativos (marketing) feitos pelo atendimento, para o limite do grupo. */
  async contatosAtivos(t: string, pessoaId: string) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<{ pessoaId: string; empresaId: string; em: string }>(T.contatoAtivo))
        .filter((x) => x.pessoaId === pessoaId)
        .map((x) => ({ pessoaId: x.pessoaId, empresaId: x.empresaId, ocorridaEm: new Date(x.em) })),
    );
  }

  // ---------- avisos de outros módulos ----------

  /**
   * Aviso de serviço pedido por outro módulo (ex.: "seus óculos estão prontos"): template de UTILIDADE já
   * aprovado na Meta, só para quem já conversou com a empresa e não pediu para sair. Não é mensagem ativa de
   * marketing. Idempotente pela referência: o mesmo aviso não sai duas vezes.
   */
  async avisar(
    t: string,
    p: { pessoaId: string; empresaId: string; modelo: string; variaveis: string[]; referencia: string },
  ): Promise<{ enviado: boolean; enfileirado?: boolean; motivo: string }> {
    const tpl = (await this.listarTemplates(t)).find(
      (x) => x.nome === p.modelo && x.situacao === "aprovado" && x.categoria === "utilidade",
    );
    if (!tpl)
      return {
        enviado: false,
        motivo: `O template "${p.modelo}" ainda não está aprovado na Meta: avise o cliente por telefone.`,
      };
    if (tpl.variaveis !== p.variaveis.length)
      return {
        enviado: false,
        motivo: `O template "${p.modelo}" pede ${tpl.variaveis} variável(is): revise o cadastro.`,
      };
    const conversas = await this.repo.transacao(t, async (tx) =>
      (await tx.listar<Conversa>(T.conversa))
        .filter((c) => c.pessoaId === p.pessoaId && !c.expurgada && (!tpl.canalId || c.canalId === tpl.canalId))
        .sort((a, b) => b.ultimaMensagemEm.localeCompare(a.ultimaMensagemEm)),
    );
    const conversa = conversas.find((c) => c.empresaId === p.empresaId);
    if (!conversa)
      return {
        enviado: false,
        motivo: "O cliente ainda não conversou com a empresa pelo WhatsApp: avise por telefone.",
      };
    if (await this.temOptOut(t, conversa.telefone))
      return { enviado: false, motivo: "O cliente pediu para não receber mensagens no WhatsApp: avise por telefone." };
    const r = await this.enfileirar(t, {
      conversaId: conversa.id,
      chave: `aviso:${p.referencia}`.slice(0, 200),
      conteudo: { tipo: "template", templateId: tpl.id, variaveis: p.variaveis },
      autor: "sistema",
      ativo: false,
    });
    const enviado = ["enviado", "entregue", "lido"].includes(r.envio.estado);
    const enfileirado = ["pendente", "enviando"].includes(r.envio.estado);
    return {
      enviado,
      enfileirado,
      motivo: enviado
        ? "Envio do aviso confirmado pelo WhatsApp."
        : enfileirado
          ? r.novo
            ? "Aviso na fila do WhatsApp."
            : "Aviso já está na fila do WhatsApp."
          : "O aviso falhou: consulte a fila de envios antes de reprocessar.",
    };
  }

  // ---------- fila de saída ----------

  /**
   * Põe uma mensagem na fila de saída. Idempotente pela chave: a mesma chave devolve o mesmo envio.
   * Fora da janela de 24 h só passa template aprovado.
   */
  async enfileirar(
    t: string,
    e: {
      conversaId: string;
      chave: string;
      conteudo: ConteudoEnvio;
      autor: string;
      ativo: boolean;
      /** WAHA oficial aceita lembretes de atendimento fora da janela da Meta. */
      permitirTextoForaJanela?: boolean;
    },
  ): Promise<{ envio: Envio; novo: boolean }> {
    return this.repo.transacao(t, async (tx) => {
      const existente = await tx.obter<{ envioId: string }>(T.envioChave, e.chave);
      if (existente) {
        const envio = await tx.obter<Envio>(T.envio, existente.envioId);
        if (envio) return { envio, novo: false };
      }
      const c = await tx.obter<Conversa>(T.conversa, e.conversaId);
      if (!c) throw new ErroCanais("NOT_FOUND", "Conversa não encontrada.");
      if (c.expurgada) throw new ErroCanais("PRECONDITION_FAILED", "Conversa expurgada pela retenção: não há destino.");
      if (e.ativo) {
        if (!c.pessoaId) throw new ErroCanais("PRECONDITION_FAILED", "Contato sem pessoa identificada.");
        if (await tx.obter(T.optout, chaveTelefone(c.telefone)))
          throw new ErroCanais("PRECONDITION_FAILED", "O cliente pediu descadastro.");
        const registrados = await tx.listar<{ pessoaId: string; empresaId: string; em: string; envioId?: string }>(
          T.contatoAtivo,
        );
        const contatos = [];
        for (const i of registrados) {
          // Envio que falhou de vez, sem incerteza, não abordou ninguém: não conta no limite.
          const envio = i.envioId ? await tx.obter<Envio>(T.envio, i.envioId) : null;
          if (envio && envio.estado === "falhou" && !envio.resultadoIncerto && envio.wamid === null) continue;
          contatos.push({ ...i, ocorridaEm: new Date(i.em) });
        }
        const limite = respeitaLimiteContato(contatos, c.pessoaId, this.agora());
        if (!limite.permitido)
          throw new ErroCanais("PRECONDITION_FAILED", limite.motivo ?? "Limite de contato do grupo.");
      }
      let texto: string;
      let template: Envio["template"] = null;
      if (e.conteudo.tipo === "texto") {
        if (!e.permitirTextoForaJanela && !janelaAberta(c.ultimaEntradaEm, this.agora()))
          throw new ErroCanais(
            "PRECONDITION_FAILED",
            "Fora da janela de 24 h desde a última mensagem do cliente: só é possível enviar template aprovado.",
          );
        texto = e.conteudo.texto;
      } else {
        const id = e.conteudo.templateId;
        const tpl = await tx.obter<Template>(T.template, id);
        if (!tpl) throw new ErroCanais("NOT_FOUND", "Template não encontrado.");
        if (tpl.situacao !== "aprovado")
          throw new ErroCanais("PRECONDITION_FAILED", "Template ainda não aprovado na Meta.");
        if (tpl.canalId && tpl.canalId !== c.canalId)
          throw new ErroCanais("BAD_REQUEST", "Template cadastrado para outro número.");
        if (e.conteudo.variaveis.length !== tpl.variaveis)
          throw new ErroCanais("BAD_REQUEST", `O template pede ${tpl.variaveis} variável(is).`);
        if (tpl.categoria === "marketing" && !e.ativo)
          throw new ErroCanais(
            "PRECONDITION_FAILED",
            "Template de marketing é mensagem ativa: passe pelas verificações.",
          );
        texto = preencherTemplate(tpl.corpo, e.conteudo.variaveis);
        template = { nome: tpl.nome, idioma: tpl.idioma, variaveis: e.conteudo.variaveis, categoria: tpl.categoria };
      }
      const agora = this.iso();
      const id = randomUUID();
      const msg = await this.anexar(tx, c, {
        direcao: "saida",
        tipo: template ? "template" : "texto",
        texto,
        midiaId: null,
        sensivel: null,
        wamid: null,
        envioId: id,
        autor: e.autor,
        em: agora,
      });
      const envio: Envio = {
        id,
        chave: e.chave,
        conversaId: c.id,
        canalId: c.canalId,
        mensagemId: msg.id,
        tipo: template ? "template" : "texto",
        template,
        ativo: e.ativo,
        pessoaIdContato: c.pessoaId,
        empresaIdContato: c.empresaId,
        estado: "pendente",
        tentativas: 0,
        proximaTentativaEm: agora,
        reservadoEm: null,
        wamid: null,
        ultimoErro: null,
        autor: e.autor,
        criadoEm: agora,
        atualizadoEm: agora,
        historico: [{ em: agora, estado: "pendente", autor: e.autor }],
        reprocessos: [],
      };
      c.ultimaMensagemEm = agora;
      if (!c.primeiraRespostaEm && c.ultimaEntradaEm) c.primeiraRespostaEm = agora;
      if (e.ativo && c.pessoaId)
        await tx.salvar(T.contatoAtivo, id, c.empresaId, {
          pessoaId: c.pessoaId,
          empresaId: c.empresaId,
          em: agora,
          envioId: id,
        });
      await this.gravar(tx, c);
      await tx.salvar(T.envio, id, c.empresaId, envio);
      await tx.salvar(T.envioChave, e.chave, null, { envioId: id });
      return { envio, novo: true };
    });
  }

  /**
   * Registra, despacha e conclui um texto pelo provedor oficial do canal.
   * A mensagem entra no histórico antes da rede; resultado incerto nunca vira sucesso.
   */
  async enviarTextoPersistido(
    t: string,
    e: {
      conversaId: string;
      chave: string;
      texto: string;
      autor: string;
      permitirForaJanela?: boolean;
    },
    despachar: (entrada: {
      telefone: string;
      texto: string;
    }) => Promise<{ ok: true; wamid: string } | { ok: false; erro: string; incerto?: boolean }>,
  ): Promise<Envio> {
    const criado = await this.enfileirar(t, {
      conversaId: e.conversaId,
      chave: e.chave,
      conteudo: { tipo: "texto", texto: e.texto },
      autor: e.autor,
      ativo: false,
      permitirTextoForaJanela: e.permitirForaJanela,
    });
    const mensagemGravada = await this.repo.transacao(t, (tx) =>
      tx.obter<Mensagem>(T.msg(criado.envio.conversaId), criado.envio.mensagemId),
    );
    if (criado.envio.conversaId !== e.conversaId || !mensagemGravada || mensagemGravada.texto !== e.texto)
      throw new ErroCanais("CONFLICT", "A chave de envio já pertence a outra conversa ou conteúdo.");
    const [reservado] = await this.reservar(t, 1, criado.envio.id);
    if (!reservado) {
      const existente = (await this.listarEnvios(t)).find((x) => x.id === criado.envio.id);
      if (existente) return existente;
      throw new ErroCanais("CONFLICT", "Envio não está disponível para despacho.");
    }

    await this.marcarIncerto(t, reservado.envio.id);
    let resultado: { ok: true; wamid: string } | { ok: false; retentavel: boolean; erro: string; incerto?: boolean };
    try {
      const resposta = await despachar({
        telefone: reservado.conversa.telefone,
        texto: reservado.mensagem.texto ?? "",
      });
      const wamid = "wamid" in resposta && typeof resposta.wamid === "string" ? resposta.wamid.trim() : "";
      if (resposta.ok && wamid) resultado = { ok: true, wamid };
      else
        resultado = {
          ok: false,
          retentavel: false,
          // Um provider que diz ok sem identificador não confirmou o envio:
          // conservar a mensagem e exigir conciliação antes de qualquer reenvio.
          incerto: resposta.ok ? true : resposta.incerto === true,
          erro: resposta.ok
            ? "O provedor não devolveu identificador do envio."
            : resposta.erro || "O provedor recusou o envio.",
        };
    } catch {
      resultado = {
        ok: false,
        retentavel: false,
        incerto: true,
        erro: "Resultado do envio incerto: concilie com o provedor antes de reenviar.",
      };
    }
    return this.concluir(t, reservado.envio.id, resultado);
  }

  /** Reserva pendentes. Processamento interrompido exige conciliação: não reenviar às cegas. */
  async reservar(t: string, limite = 20, envioId?: string) {
    return this.repo.transacao(t, async (tx) => {
      const agora = this.agora();
      const prontos = (await tx.listar<Envio>(T.envio))
        .filter((e) => !envioId || e.id === envioId)
        .filter((e) => e.estado === "pendente" && (!e.proximaTentativaEm || new Date(e.proximaTentativaEm) <= agora))
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
        .slice(0, limite);
      const saida: { envio: Envio; conversa: Conversa; mensagem: Mensagem }[] = [];
      for (const e of prontos) {
        const conversa = await tx.obter<Conversa>(T.conversa, e.conversaId);
        const mensagem = await tx.obter<Mensagem>(T.msg(e.conversaId), e.mensagemId);
        if (!conversa || !mensagem) continue;
        e.estado = "enviando";
        e.reservadoEm = agora.toISOString();
        e.tentativas += 1;
        await tx.salvar(T.envio, e.id, null, e);
        saida.push({ envio: e, conversa, mensagem });
      }
      return saida;
    });
  }

  /** Grava o resultado da tentativa: wamid em caso de sucesso, ou erro com nova tentativa/falha. */
  async concluir(
    t: string,
    envioId: string,
    r: { ok: true; wamid: string } | { ok: false; retentavel: boolean; erro: string; incerto?: boolean },
  ): Promise<Envio> {
    return this.repo.transacao(t, async (tx) => {
      const e = await tx.obter<Envio>(T.envio, envioId);
      if (!e) throw new ErroCanais("NOT_FOUND", "Envio não encontrado.");
      const agora = this.iso();
      e.reservadoEm = null;
      e.atualizadoEm = agora;
      if (r.ok) {
        e.resultadoIncerto = false;
        e.wamid = r.wamid;
        e.estado = "enviado";
        e.ultimoErro = null;
        e.proximaTentativaEm = null;
        e.historico.push({ em: agora, estado: "enviado", detalhe: `tentativa ${e.tentativas}` });
        const msg = await tx.obter<Mensagem>(T.msg(e.conversaId), e.mensagemId);
        if (msg) await tx.salvar(T.msg(e.conversaId), msg.id, null, { ...msg, wamid: r.wamid });
        await tx.salvar(T.wamid, r.wamid, null, { conversaId: e.conversaId, mensagemId: e.mensagemId, envioId: e.id });
        // Status que chegou antes de sabermos o wamid.
        const orfaos = await tx.obter<{ itens: StatusRecebido[] }>(T.statusOrfao, r.wamid);
        for (const s of orfaos?.itens ?? []) this.aplicarNoEnvio(e, s);
      } else {
        e.resultadoIncerto = r.incerto === true;
        e.ultimoErro = r.erro.slice(0, 300);
        const proxima =
          r.retentavel && e.tentativas < MAXIMO_TENTATIVAS ? proximaTentativa(e.tentativas, this.agora()) : null;
        e.estado = proxima ? "pendente" : "falhou";
        e.proximaTentativaEm = proxima;
        e.historico.push({
          em: agora,
          estado: e.estado,
          detalhe: `tentativa ${e.tentativas}: ${e.ultimoErro}${proxima ? " — nova tentativa agendada" : ""}`,
        });
      }
      await tx.salvar(T.envio, e.id, null, e);
      return e;
    });
  }

  async listarEnvios(t: string, filtro: { estado?: Envio["estado"] } = {}) {
    return this.repo.transacao(t, async (tx) =>
      (await tx.listar<Envio>(T.envio))
        .filter((e) => !filtro.estado || e.estado === filtro.estado)
        .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)),
    );
  }

  async marcarIncerto(t: string, envioId: string) {
    await this.repo.transacao(t, async (tx) => {
      const e = await tx.obter<Envio>(T.envio, envioId);
      if (e) await tx.salvar(T.envio, e.id, null, { ...e, resultadoIncerto: true });
    });
  }

  async conciliar(
    t: string,
    id: string,
    resultado: "enviado" | "nao_enviado",
    evidencia: string,
    autor: string,
    wamid?: string,
  ) {
    return this.repo.transacao(t, async (tx) => {
      const e = await tx.obter<Envio>(T.envio, id);
      if (!e) throw new ErroCanais("NOT_FOUND", "Envio não encontrado.");
      if (["enviado", "entregue", "lido"].includes(e.estado)) {
        if (resultado === "nao_enviado") throw new ErroCanais("CONFLICT", "Envio confirmado não pode ser cancelado.");
        return e;
      }
      if (
        resultado === "nao_enviado" &&
        e.estado === "falhou" &&
        e.resultadoIncerto === false &&
        e.historico.some((h) => h.detalhe?.startsWith("Conciliação nao_enviado:"))
      )
        return e;
      if (e.estado === "enviando" && e.reservadoEm && this.agora().getTime() - Date.parse(e.reservadoEm) < 5 * 60_000)
        throw new ErroCanais("PRECONDITION_FAILED", "A tentativa ainda está em processamento.");
      if (e.estado !== "enviando" && !e.resultadoIncerto)
        throw new ErroCanais("PRECONDITION_FAILED", "Envio não possui resultado incerto para conciliar.");
      if (resultado === "enviado" && !wamid)
        throw new ErroCanais("BAD_REQUEST", "Informe o identificador confirmado pelo provedor.");
      e.resultadoIncerto = false;
      e.estado = resultado === "enviado" ? "enviado" : "falhou";
      e.reservadoEm = null;
      e.proximaTentativaEm = null;
      e.atualizadoEm = this.iso();
      e.ultimoErro = resultado === "enviado" ? null : "Não enviado, confirmado na conciliação.";
      if (resultado === "enviado") {
        const ref = await tx.obter<{ envioId?: string }>(T.wamid, wamid!);
        if (ref && ref.envioId !== id)
          throw new ErroCanais("CONFLICT", "Identificador do provedor pertence a outro envio.");
        e.wamid = wamid!;
        await tx.salvar(T.wamid, wamid!, null, { conversaId: e.conversaId, mensagemId: e.mensagemId, envioId: e.id });
        const msg = await tx.obter<Mensagem>(T.msg(e.conversaId), e.mensagemId);
        if (msg) await tx.salvar(T.msg(e.conversaId), msg.id, null, { ...msg, wamid: wamid! });
      }
      e.historico.push({ em: this.iso(), estado: e.estado, autor, detalhe: `Conciliação ${resultado}: ${evidencia}` });
      await tx.salvar(T.envio, id, null, e);
      return e;
    });
  }

  async historicoContatos(t: string, pessoas: string[]) {
    return this.repo.transacao(t, async (tx) => {
      const conversas = new Map((await tx.listar<Conversa>(T.conversa)).map((c) => [c.id, c]));
      return (await tx.listar<Envio>(T.envio))
        .filter((e) => e.ativo && e.tentativas > 0)
        .flatMap((e) => {
          const c = conversas.get(e.conversaId);
          const pessoaId = e.pessoaIdContato ?? c?.pessoaId;
          if (!pessoaId || !pessoas.includes(pessoaId)) return [];
          const confirmado =
            ["enviado", "entregue", "lido"].includes(e.estado) ||
            e.historico.some((h) => ["enviado", "entregue", "lido"].includes(h.estado));
          if (!confirmado && e.estado === "falhou" && e.resultadoIncerto === false) return [];
          // Falha sem confirmação é conservadoramente incerta até haver reconciliação explícita.
          return [
            {
              chave: `canais:${e.id}`,
              pessoaId,
              empresaId: e.empresaIdContato ?? c!.empresaId,
              ocorridaEm: new Date(e.historico.find((h) => h.estado === "enviado")?.em ?? e.criadoEm),
              pendente: !confirmado,
            },
          ];
        });
    });
  }

  /** Reprocesso manual de envio falho, com quem pediu e quando. Zera as tentativas automáticas. */
  async reprocessar(t: string, envioId: string, por: string): Promise<Envio> {
    return this.repo.transacao(t, async (tx) => {
      const e = await tx.obter<Envio>(T.envio, envioId);
      if (!e) throw new ErroCanais("NOT_FOUND", "Envio não encontrado.");
      if (e.estado !== "falhou")
        throw new ErroCanais("PRECONDITION_FAILED", "Só envio com falha pode ser reprocessado.");
      if (e.resultadoIncerto)
        throw new ErroCanais("PRECONDITION_FAILED", "Resultado incerto: concilie com o provedor antes de reenviar.");
      const c = await tx.obter<Conversa>(T.conversa, e.conversaId);
      if (e.tipo === "texto" && !janelaAberta(c?.ultimaEntradaEm, this.agora()))
        throw new ErroCanais(
          "PRECONDITION_FAILED",
          "A janela de 24 h fechou: reenviar texto livre não é aceito pela Meta. Envie um template.",
        );
      const agora = this.iso();
      e.estado = "pendente";
      e.tentativas = 0;
      e.proximaTentativaEm = agora;
      e.reprocessos.push({ por, em: agora });
      e.historico.push({ em: agora, estado: "pendente", autor: por, detalhe: "reprocesso manual" });
      e.atualizadoEm = agora;
      await tx.salvar(T.envio, e.id, null, e);
      return e;
    });
  }

  // ---------- retenção ----------

  /**
   * Expurgo pela retenção: conversas encerradas há mais de N dias perdem o conteúdo das mensagens,
   * o telefone e o nome. Ficam só metadados (protocolo, datas, estados) para estatística e auditoria.
   */
  async expurgar(t: string): Promise<{ conversas: number; mensagens: number }> {
    const cfg = await this.configuracao(t);
    return this.repo.transacao(t, async (tx) => {
      const limite = this.agora().getTime() - cfg.retencaoDias * 86_400_000;
      let conversas = 0;
      let mensagens = 0;
      for (const c of await tx.listar<Conversa>(T.conversa)) {
        if (c.expurgada || c.estado !== "encerrada" || !c.encerradaEm || new Date(c.encerradaEm).getTime() > limite)
          continue;
        for (const m of await tx.listar<Mensagem>(T.msg(c.id))) {
          if (m.expurgada) continue;
          await tx.salvar(T.msg(c.id), m.id, c.empresaId, { ...m, texto: null, midiaId: null, expurgada: true });
          mensagens += 1;
        }
        await this.gravar(tx, {
          ...c,
          telefone: "",
          waId: "",
          nomePerfil: null,
          expurgada: true,
          historico: [...c.historico, { em: this.iso(), acao: "expurgada", autor: "retencao" }],
        });
        conversas += 1;
      }
      return { conversas, mensagens };
    });
  }
}
