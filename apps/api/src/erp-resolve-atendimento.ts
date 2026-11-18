import { createHash } from "node:crypto";
import type { Canal, Conversa, Envio, Mensagem, ServicoCanais } from "@plataforma/mod-canais";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import type { ServicoAvisosEquipe } from "./avisos-equipe.ts";

export type ResolveAtendimentoSessao = {
  tenantId?: string;
  usuarioId?: string;
  permissoes: string[];
};

export type ResolveAtendimentoDependencias = {
  canais?: {
    servico: Pick<
      ServicoCanais,
      | "listarCanais"
      | "listarConversas"
      | "conversa"
      | "mensagens"
      | "abrir"
      | "alterar"
      | "criarContato"
      | "enviarTextoPersistido"
      | "listarEnvios"
    >;
    /** Exposto pelo módulo real; sem ele não se afirma que o bot está operacional. */
    central?: { iaConfigurada: boolean };
  };
  avisosEquipe?: Pick<ServicoAvisosEquipe, "enviarWhatsAppCliente">;
};

type ResolveRequest = FastifyRequest & { erpSessao?: ResolveAtendimentoSessao };
type ResolveConversa = Conversa & { sla?: string; janelaAberta?: boolean };
type ResolveMensagem = Mensagem;

type ConversaApi = {
  id: string;
  empresa: "resolve";
  empresaId: string;
  canalId: string;
  clienteNome: string;
  nome: string;
  telefone: string;
  telefoneExibicao: string;
  status: "humano" | "ia" | "encerrado";
  estado: Conversa["estado"];
  modoAtendimento: "humano" | "ia_casito" | "encerrado";
  assigned: boolean;
  responsavel: string | null;
  responsavelId: string | null;
  isMine: boolean;
  precisaAtendente: boolean;
  naoLidas: number;
  horarioUltimaMensagem: string;
  ultimaMensagem: string;
  sla?: string;
  janelaAberta?: boolean;
  mensagens?: Array<{
    id: string;
    remetente: "cliente" | "trex" | "equipe";
    texto: string;
    horario: string;
    dataHoraIso: string;
    statusEnvio?: Envio["estado"];
    resultadoIncerto?: boolean;
  }>;
};

class ErroResolveAtendimento extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ErroResolveAtendimento";
  }
}

function permissao(sessao: ResolveAtendimentoSessao, nome: string): boolean {
  return sessao.permissoes.includes("*") || sessao.permissoes.includes(nome);
}

function texto(body: Record<string, unknown>, campo: string, limite: number): string {
  const valor = String(body[campo] ?? "")
    .trim()
    .replace(/\p{Cc}/gu, " ");
  if (!valor) throw new ErroResolveAtendimento(400, `Informe ${campo}.`);
  if (valor.length > limite) throw new ErroResolveAtendimento(400, `${campo} excede o tamanho permitido.`);
  return valor;
}

function telefone(valor: unknown): string {
  let numero = String(valor ?? "").replace(/\D/g, "");
  if (numero.startsWith("0")) numero = numero.slice(1);
  if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
  if (!/^55\d{10,11}$/.test(numero))
    throw new ErroResolveAtendimento(400, "Número de telefone WhatsApp com DDD e DDI válido é obrigatório.");
  return numero;
}

function canalResolve(canal: Canal): boolean {
  return canal.ativo && /resolve/i.test(`${canal.empresaNome} ${canal.nome} ${canal.siteChave ?? ""}`);
}

function atorDa(req: ResolveRequest): { tenant: string; usuario: string; sessao: ResolveAtendimentoSessao } {
  const sessao = req.erpSessao;
  if (!sessao) throw new ErroResolveAtendimento(401, "Entre no painel da equipe.");
  if (!sessao.tenantId) throw new ErroResolveAtendimento(403, "Sessão sem tenant operacional para o atendimento.");
  if (!sessao.usuarioId) throw new ErroResolveAtendimento(403, "Sessão sem usuário operacional para o atendimento.");
  return { tenant: sessao.tenantId, usuario: sessao.usuarioId, sessao };
}

function exigirEscopo(req: ResolveRequest, nome: string): ReturnType<typeof atorDa> {
  const resultado = atorDa(req);
  if (!permissao(resultado.sessao, nome))
    throw new ErroResolveAtendimento(403, `A permissão ${nome} é necessária para este atendimento.`);
  return resultado;
}

function erroMensagem(erro: unknown): { status: number; erro: string } {
  if (erro instanceof ErroResolveAtendimento) return { status: erro.status, erro: erro.message };
  const codigo =
    erro instanceof Error && erro.constructor.name === "ErroCanais" ? (erro as { codigo?: string }).codigo : undefined;
  if (
    erro instanceof Error &&
    erro.constructor.name === "ErroCanais" &&
    ["BAD_REQUEST", "NOT_FOUND", "FORBIDDEN", "PRECONDITION_FAILED", "CONFLICT"].includes(codigo ?? "")
  ) {
    const status =
      codigo === "NOT_FOUND"
        ? 404
        : codigo === "FORBIDDEN"
          ? 403
          : codigo === "CONFLICT" || codigo === "PRECONDITION_FAILED"
            ? 409
            : 400;
    return { status, erro: erro.message };
  }
  return { status: 503, erro: "Não foi possível concluir a operação de atendimento." };
}

function responderErro(reply: FastifyReply, erro: unknown) {
  const resposta = erroMensagem(erro);
  return reply.code(resposta.status).send({ ok: false, sucesso: false, erro: resposta.erro });
}

async function canaisResolve(deps: ResolveAtendimentoDependencias, tenant: string): Promise<Canal[]> {
  if (!deps.canais) throw new ErroResolveAtendimento(503, "Atendimento WhatsApp oficial indisponível.");
  let canais: Canal[];
  try {
    canais = await deps.canais.servico.listarCanais(tenant);
  } catch {
    throw new ErroResolveAtendimento(503, "Não foi possível consultar os canais oficiais da Resolve.");
  }
  const resolve = canais.filter(canalResolve);
  if (!resolve.length) throw new ErroResolveAtendimento(503, "Canal WhatsApp oficial da Resolve não configurado.");
  return resolve;
}

async function conversaResolve(
  deps: ResolveAtendimentoDependencias,
  tenant: string,
  id: string,
): Promise<{ conversa: ResolveConversa; canal: Canal }> {
  if (!deps.canais) throw new ErroResolveAtendimento(503, "Atendimento WhatsApp oficial indisponível.");
  const canais = await canaisResolve(deps, tenant);
  const conversa = (await deps.canais.servico.conversa(tenant, id)) as ResolveConversa | null;
  if (!conversa) throw new ErroResolveAtendimento(404, "Conversa Resolve não encontrada.");
  const canal = canais.find((item) => item.id === conversa.canalId);
  if (!canal || canal.empresaId !== conversa.empresaId)
    throw new ErroResolveAtendimento(404, "Conversa não pertence ao canal Resolve deste tenant.");
  return { conversa, canal };
}

function statusDa(c: ResolveConversa): ConversaApi["status"] {
  if (c.estado === "encerrada") return "encerrado";
  return c.estado === "bot" ? "ia" : "humano";
}

function remetenteDa(m: ResolveMensagem): "cliente" | "trex" | "equipe" {
  if (m.direcao === "entrada") return "cliente";
  if (m.autor === "bot" || m.direcao === "sugestao") return "trex";
  return "equipe";
}

function mensagemApi(m: ResolveMensagem, envios: Envio[] = []) {
  const envio = m.envioId
    ? envios.find((item) => item.id === m.envioId || item.mensagemId === m.id)
    : envios.find((item) => item.mensagemId === m.id);
  return {
    id: m.id,
    remetente: remetenteDa(m),
    texto: m.texto ?? "",
    horario: m.em,
    dataHoraIso: m.em,
    ...(m.direcao === "saida" && envio
      ? { statusEnvio: envio.estado, resultadoIncerto: envio.resultadoIncerto === true }
      : {}),
  };
}

function conversaApi(
  c: ResolveConversa,
  usuario: string,
  mensagens?: ResolveMensagem[],
  envios: Envio[] = [],
): ConversaApi {
  const status = statusDa(c);
  const mensagensApi = mensagens?.map((mensagem) => mensagemApi(mensagem, envios));
  const ultima = mensagensApi?.at(-1);
  return {
    id: c.id,
    empresa: "resolve",
    empresaId: c.empresaId,
    canalId: c.canalId,
    clienteNome: c.nomePerfil ?? "Cliente Resolve",
    nome: c.nomePerfil ?? "Cliente Resolve",
    telefone: c.telefone,
    telefoneExibicao: c.telefone,
    status,
    estado: c.estado,
    modoAtendimento: status === "encerrado" ? "encerrado" : status === "ia" ? "ia_casito" : "humano",
    assigned: c.responsavelId !== null,
    responsavel: c.responsavelId,
    responsavelId: c.responsavelId,
    isMine: c.responsavelId === usuario,
    precisaAtendente: status !== "encerrado" && (c.estado === "na_fila" || c.naoLidas > 0),
    naoLidas: c.naoLidas,
    horarioUltimaMensagem: c.ultimaMensagemEm,
    ultimaMensagem: ultima?.texto ?? "",
    ...(c.sla ? { sla: c.sla } : {}),
    ...(c.janelaAberta !== undefined ? { janelaAberta: c.janelaAberta } : {}),
    ...(mensagensApi ? { mensagens: mensagensApi } : {}),
  };
}

function exigirResponsavel(c: Conversa, sessao: ResolveAtendimentoSessao) {
  if (c.responsavelId && c.responsavelId !== sessao.usuarioId && !permissao(sessao, "canais.supervisionar"))
    throw new ErroResolveAtendimento(403, "Esta conversa está com outro responsável.");
}

function exigirAberta(c: Conversa) {
  if (c.estado === "encerrada") throw new ErroResolveAtendimento(409, "Conversa encerrada.");
}

function chaveEnvio(conversaId: string, valor: unknown, textoEnviado: string): string {
  const fornecida = String(valor ?? "").trim();
  const base = fornecida || createHash("sha256").update(textoEnviado).digest("hex").slice(0, 32);
  return `resolve:atendimento:${conversaId}:${base}`.slice(0, 190);
}

async function enviar(
  deps: ResolveAtendimentoDependencias,
  tenant: string,
  usuario: string,
  conversa: Conversa,
  textoEnviado: string,
  chave: string,
  permitirForaJanela: boolean,
) {
  if (!deps.canais || !deps.avisosEquipe)
    throw new ErroResolveAtendimento(503, "Integração oficial de atendimento não está disponível.");
  const envio = await deps.canais.servico.enviarTextoPersistido(
    tenant,
    {
      conversaId: conversa.id,
      chave,
      texto: textoEnviado,
      autor: usuario,
      permitirForaJanela,
    },
    ({ telefone: destino, texto: corpo }) =>
      deps.avisosEquipe!.enviarWhatsAppCliente(tenant, conversa.empresaId, destino, corpo),
  );
  return envio;
}

function respostaEnvio(reply: FastifyReply, envio: Envio, textoEnviado: string) {
  const wamid = typeof envio.wamid === "string" && envio.wamid.trim() ? envio.wamid : null;
  const confirmado = ["enviado", "entregue", "lido"].includes(envio.estado) && wamid !== null;
  if (!confirmado) {
    reply.code(502);
    return {
      ok: false,
      sucesso: false,
      status: "NAO_ENVIADO",
      erro: envio.resultadoIncerto
        ? "O provedor não confirmou o envio; não reenvie sem conciliar o histórico."
        : envio.ultimoErro || "O provedor não confirmou o envio.",
      registroEnvioId: envio.id,
      conversaId: envio.conversaId,
      mensagemTexto: textoEnviado,
      envio,
    };
  }
  return {
    ok: true,
    sucesso: true,
    status: "ENVIADO",
    statusProvedor: envio.estado === "lido" ? "read" : envio.estado === "entregue" ? "delivered" : "accepted",
    envioId: wamid,
    registroEnvioId: envio.id,
    conversaId: envio.conversaId,
    mensagemTexto: textoEnviado,
    envio,
  };
}

async function selecionarCanalNovo(
  deps: ResolveAtendimentoDependencias,
  tenant: string,
  body: Record<string, unknown>,
): Promise<Canal> {
  const canais = await canaisResolve(deps, tenant);
  const canalId = String(body.canalId ?? "").trim();
  const empresaId = String(body.empresaId ?? "").trim();
  const candidatos = canais.filter(
    (canal) => (!canalId || canal.id === canalId) && (!empresaId || canal.empresaId === empresaId),
  );
  if (candidatos.length !== 1)
    throw new ErroResolveAtendimento(
      409,
      "Informe uma empresa/canal Resolve com configuração única para iniciar o contato.",
    );
  return candidatos[0]!;
}

export async function registrarResolveAtendimento(
  app: FastifyInstance,
  deps: ResolveAtendimentoDependencias,
): Promise<void> {
  const rota = "/api/erp/resolve/atendimento";

  app.get(`${rota}/conversas`, async (req, reply) => {
    try {
      const { tenant, usuario } = exigirEscopo(req as ResolveRequest, "canais.ler");
      if (!deps.canais) throw new ErroResolveAtendimento(503, "Atendimento WhatsApp oficial indisponível.");
      const q = (req.query ?? {}) as Record<string, unknown>;
      const filtroEstado = String(q.estado ?? q.status ?? "");
      const estado =
        filtroEstado === "encerrado" ? "encerrada" : filtroEstado === "em_andamento" ? "abertas" : undefined;
      const resolve = new Set((await canaisResolve(deps, tenant)).map((canal) => canal.id));
      const conversas = (await deps.canais.servico.listarConversas(tenant, { estado }, usuario)).filter((c) =>
        resolve.has(c.canalId),
      );
      const envios = await deps.canais.servico.listarEnvios(tenant);
      const itens = await Promise.all(
        conversas.map(async (c) =>
          conversaApi(
            c as ResolveConversa,
            usuario,
            await deps.canais!.servico.mensagens(tenant, c.id),
            envios.filter((envio) => envio.conversaId === c.id),
          ),
        ),
      );
      return { ok: true, empresa: "resolve", conversas: itens };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.get(`${rota}/conversas/:id`, async (req, reply) => {
    try {
      const { tenant, usuario } = exigirEscopo(req as ResolveRequest, "canais.ler");
      const id = String((req.params as { id?: string }).id ?? "").trim();
      if (!id) throw new ErroResolveAtendimento(400, "Informe o identificador da conversa.");
      const { canal } = await conversaResolve(deps, tenant, id);
      if (!deps.canais) throw new ErroResolveAtendimento(503, "Atendimento WhatsApp oficial indisponível.");
      const aberta = await deps.canais.servico.abrir(tenant, id, usuario);
      return {
        ok: true,
        empresa: "resolve",
        conversa: conversaApi(
          aberta.conversa as ResolveConversa,
          usuario,
          aberta.mensagens as ResolveMensagem[],
          aberta.envios as Envio[],
        ),
        mensagens: (aberta.mensagens as ResolveMensagem[]).map((mensagem) =>
          mensagemApi(mensagem, aberta.envios as Envio[]),
        ),
        envios: (aberta.envios as Envio[]).filter((envio) => envio.canalId === canal.id),
      };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/conversas/:id/assumir`, async (req, reply) => {
    try {
      const { tenant, usuario, sessao } = exigirEscopo(req as ResolveRequest, "canais.atender");
      const id = String((req.params as { id?: string }).id ?? "").trim();
      const { conversa } = await conversaResolve(deps, tenant, id);
      exigirResponsavel(conversa, sessao);
      exigirAberta(conversa);
      const atualizada = await deps.canais!.servico.alterar(tenant, id, usuario, "assumida", (c) => {
        c.responsavelId = usuario;
        c.estado = "em_atendimento";
        c.motivoFila = null;
      });
      return { ok: true, conversa: conversaApi(atualizada as ResolveConversa, usuario) };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/conversas/:id/devolver`, async (req, reply) => {
    try {
      const { tenant, usuario, sessao } = exigirEscopo(req as ResolveRequest, "canais.atender");
      const id = String((req.params as { id?: string }).id ?? "").trim();
      const { conversa, canal } = await conversaResolve(deps, tenant, id);
      exigirResponsavel(conversa, sessao);
      exigirAberta(conversa);
      if (!canal.botAtivo || !deps.canais?.central?.iaConfigurada)
        throw new ErroResolveAtendimento(
          503,
          "Bot real da Resolve não está configurado para este canal; a conversa não foi devolvida.",
        );
      const atualizada = await deps.canais.servico.alterar(
        tenant,
        id,
        usuario,
        "devolvida_bot",
        (c) => {
          c.responsavelId = null;
          c.estado = "bot";
          c.motivoFila = null;
        },
        "modo compat pipeline bot; novas entradas serão processadas pelo bot configurado do canal.",
      );
      return { ok: true, modo: "bot", conversa: conversaApi(atualizada as ResolveConversa, usuario) };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/conversas/:id/encerrar`, async (req, reply) => {
    try {
      const { tenant, usuario, sessao } = exigirEscopo(req as ResolveRequest, "canais.atender");
      const id = String((req.params as { id?: string }).id ?? "").trim();
      const { conversa } = await conversaResolve(deps, tenant, id);
      exigirResponsavel(conversa, sessao);
      if (conversa.estado === "encerrada") return { ok: true, conversa: conversaApi(conversa, usuario) };
      const atualizada = await deps.canais!.servico.alterar(tenant, id, usuario, "encerrada", (c) => {
        c.estado = "encerrada";
        c.responsavelId ??= usuario;
      });
      return { ok: true, conversa: conversaApi(atualizada as ResolveConversa, usuario) };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/conversas/:id/enviar`, async (req, reply) => {
    try {
      const { tenant, usuario, sessao } = exigirEscopo(req as ResolveRequest, "canais.atender");
      const id = String((req.params as { id?: string }).id ?? "").trim();
      const body = ((req.body as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
      const textoEnviado = texto(body, "texto", 4096);
      const { conversa } = await conversaResolve(deps, tenant, id);
      exigirResponsavel(conversa, sessao);
      exigirAberta(conversa);
      const envio = await enviar(
        deps,
        tenant,
        usuario,
        conversa,
        textoEnviado,
        chaveEnvio(id, body.chave ?? body.idempotencyKey, textoEnviado),
        true,
      );
      if (!conversa.responsavelId)
        await deps.canais!.servico.alterar(tenant, id, usuario, "respondida", (c) => {
          c.responsavelId = usuario;
          c.estado = "aguardando_cliente";
          c.motivoFila = null;
        });
      return respostaEnvio(reply, envio, textoEnviado);
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/iniciar`, async (req, reply) => {
    try {
      const { tenant, usuario, sessao } = exigirEscopo(req as ResolveRequest, "canais.atender");
      const body = ((req.body as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
      const numero = telefone(body.telefone);
      const nome = texto(body, "nome", 160);
      const textoInicial = texto(body, "texto", 4096);
      const canal = await selecionarCanalNovo(deps, tenant, body);
      const criado = await deps.canais!.servico.criarContato(tenant, canal, {
        telefone: numero,
        nomePerfil: nome,
        estadoInicial: "em_atendimento",
        autor: usuario,
        responsavelId: usuario,
      });
      exigirResponsavel(criado.conversa, sessao);
      exigirAberta(criado.conversa);
      const envio = await enviar(
        deps,
        tenant,
        usuario,
        criado.conversa,
        textoInicial,
        chaveEnvio(criado.conversa.id, body.chave ?? body.idempotencyKey, textoInicial),
        true,
      );
      const resposta = respostaEnvio(reply, envio, textoInicial);
      return { ...resposta, conversa: conversaApi(criado.conversa, usuario), novo: criado.nova };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });

  app.post(`${rota}/resolver`, async (req, reply) => {
    try {
      const { tenant } = exigirEscopo(req as ResolveRequest, "canais.ler");
      if (!deps.canais) throw new ErroResolveAtendimento(503, "Atendimento WhatsApp oficial indisponível.");
      const body = ((req.body as Record<string, unknown> | null) ?? {}) as Record<string, unknown>;
      const numero = telefone(body.telefone);
      const resolve = new Set((await canaisResolve(deps, tenant)).map((canal) => canal.id));
      const conversas = (await deps.canais.servico.listarConversas(tenant, {}, null)).filter(
        (c) => resolve.has(c.canalId) && telefone(c.telefone) === numero,
      );
      const abertas = conversas.filter((c) => c.estado !== "encerrada");
      if (abertas.length > 1)
        throw new ErroResolveAtendimento(409, "Mais de uma conversa Resolve aberta corresponde ao telefone.");
      const escolhida = (abertas[0] ??
        [...conversas].sort((a, b) => b.ultimaMensagemEm.localeCompare(a.ultimaMensagemEm))[0]) as Conversa | undefined;
      if (!escolhida) throw new ErroResolveAtendimento(404, "Conversa Resolve não encontrada para este telefone.");
      return { ok: true, conversaId: escolhida.id, empresa: "resolve" };
    } catch (erro) {
      return responderErro(reply, erro);
    }
  });
}
