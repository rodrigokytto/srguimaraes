import * as api from "./api.js";
import * as dados from "./dados.js";
import {
  avaliarPosicao,
  conferirPin,
  doUsuario,
  ehGestor,
  formatarMoeda,
  gerarHashPin,
  lerResultadoSincronizacao,
  lerSessaoDoToken,
  mensagemErroGps,
  minutosBloqueado,
  montarLotes,
  normalizarTelefone,
  novoRegistro,
  paraNumero,
  problemaPin,
  ROTULO_PERFIL,
  ROTULO_TIPO,
  referenciasAnexo,
  registrarFalhaPin,
  resumoFila,
  separarFotos,
  separarPorAutor,
  simular,
  TIPOS_REGISTRO,
  validarCaptacao,
  validarCliente,
  validarVistoria,
} from "./logica.js";

export const VERSAO = "5.6.0";
const $ = (sel) => document.querySelector(sel);
const estado = {
  sessao: null,
  online: false,
  sincronizando: false,
  ultimaSinc: null,
  precisaRetentar: false,
  editando: null,
};

// ---------- utilidades de tela (sempre textContent: nada digitado vira HTML) ----------

function el(tag, atributos = {}, ...filhos) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(atributos)) {
    if (k === "class") n.className = v;
    else if (k === "texto") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null && v !== undefined) n.setAttribute(k, v === true ? "" : String(v));
  }
  for (const f of filhos) if (f !== null && f !== undefined) n.append(f);
  return n;
}

let timerAviso;
function avisar(texto, tipo = "ok", tempoMs = 12000) {
  const a = $("#aviso");
  a.textContent = texto;
  a.className = `aviso aviso-${tipo}`;
  a.hidden = false;
  a.onclick = () => {
    a.hidden = true;
  };
  clearTimeout(timerAviso);
  timerAviso = setTimeout(
    () => {
      a.hidden = true;
    },
    tipo === "ok" ? tempoMs : Math.max(tempoMs, 16000),
  );
}

function mostrarErros(lista, erros) {
  lista.replaceChildren(...erros.map((e) => el("li", { texto: e })));
}

const dataHora = (iso) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";

// ---------- GPS real ----------

function lerGps() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Este aparelho não oferece GPS ao app."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          latitude: Number(p.coords.latitude.toFixed(6)),
          longitude: Number(p.coords.longitude.toFixed(6)),
          precisaoMetros: Math.round(p.coords.accuracy),
          capturadaEm: new Date(p.timestamp || Date.now()).toISOString(),
        }),
      (e) => reject(new Error(mensagemErroGps(e.code))),
      { enableHighAccuracy: true, timeout: 30_000, maximumAge: 0 },
    );
  });
}

// ---------- fotos: reduzidas no aparelho para caber na sincronização ----------

async function reduzirFoto(arquivo, lado = 1280) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(`Não foi possível ler a foto ${arquivo.name}.`));
      i.src = url;
    });
    const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * escala);
    c.height = Math.round(img.naturalHeight * escala);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.72, 0.6, 0.5, 0.4]) {
      const d = c.toDataURL("image/jpeg", q);
      if (d.length <= 650_000) return d;
    }
    return reduzirFotoDeCanvas(c);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function reduzirFotoDeCanvas(c) {
  const m = document.createElement("canvas");
  m.width = Math.round(c.width / 2);
  m.height = Math.round(c.height / 2);
  m.getContext("2d").drawImage(c, 0, 0, m.width, m.height);
  return m.toDataURL("image/jpeg", 0.6);
}

async function lerFotos(input, maximo = 6) {
  const arquivos = [...(input.files ?? [])];
  if (arquivos.length > maximo) throw new Error(`No máximo ${maximo} fotos.`);
  const fotos = [];
  for (const a of arquivos) fotos.push(await reduzirFoto(a));
  return fotos;
}

// ---------- sessão (login da plataforma; o perfil vem do servidor) ----------

async function carregarSessao() {
  const s = await dados.lerConfig("sessao");
  if (!s?.token) return null;
  const lida = lerSessaoDoToken(s.token);
  if (!lida || lida.expiraEm < Date.now()) {
    // Sessão vencida não abre o app: entra de novo, ou usa o modo offline com PIN (quem é fica registrado).
    estado.avisoLogin = "Sua sessão expirou. Entre de novo ou continue sem internet com o seu PIN.";
    return null;
  }
  return {
    ...s,
    permissoes: lida.permissoes ?? s.permissoes ?? [],
    usuarioId: lida.usuarioId ?? s.usuarioId ?? null,
    expirada: false,
    modoOffline: false,
  };
}

// ---------- modo offline com PIN: só quem já entrou neste aparelho, e sempre identificado ----------

async function identidadesOffline() {
  return (await dados.lerConfig("identidadesOffline")) ?? {};
}

async function prepararBlocoOffline() {
  const ids = Object.values(await identidadesOffline());
  $("#bloco-offline").hidden = ids.length === 0;
  $("#offline-usuario").replaceChildren(
    ...ids.map((i) =>
      el("option", { value: i.usuarioId, texto: `${i.usuario} (${ROTULO_PERFIL[i.perfil] ?? i.perfil})` }),
    ),
  );
}

async function entrarOffline(usuarioId, pin) {
  const todas = await identidadesOffline();
  const ident = todas[usuarioId];
  if (!ident) throw new Error("Este usuário não tem PIN neste aparelho. Entre com usuário e senha.");
  const minutos = minutosBloqueado(ident);
  if (minutos) throw new Error(`PIN bloqueado por tentativas erradas. Tente de novo em ${minutos} min.`);
  if (!(await conferirPin(pin, ident.pin))) {
    todas[usuarioId] = registrarFalhaPin(ident);
    await dados.gravarConfig("identidadesOffline", todas);
    const bloq = minutosBloqueado(todas[usuarioId]);
    throw new Error(bloq ? `PIN errado. Bloqueado por ${bloq} min.` : "PIN errado.");
  }
  todas[usuarioId] = { ...ident, falhas: 0, bloqueadoAte: 0 };
  await dados.gravarConfig("identidadesOffline", todas);
  estado.sessao = {
    token: null,
    usuario: ident.usuario,
    usuarioId: ident.usuarioId,
    perfil: ident.perfil,
    perfis: [ident.perfil],
    permissoes: ident.permissoes,
    expirada: false,
    modoOffline: true,
  };
}

async function salvarPin(pin) {
  const s = estado.sessao;
  const todas = await identidadesOffline();
  todas[s.usuarioId] = {
    usuarioId: s.usuarioId,
    usuario: s.usuario,
    perfil: s.perfil,
    permissoes: s.permissoes,
    pin: await gerarHashPin(pin),
    falhas: 0,
    bloqueadoAte: 0,
    criadoEm: new Date().toISOString(),
  };
  await dados.gravarConfig("identidadesOffline", todas);
}

async function aplicarLogin(resposta) {
  const lida = lerSessaoDoToken(resposta.token);
  const sessao = {
    token: resposta.token,
    usuario: resposta.usuario,
    perfil: resposta.perfilAtivo ?? resposta.perfil,
    perfis: resposta.perfis ?? [resposta.perfil],
    usuarioId: lida?.usuarioId ?? null,
    permissoes: lida?.permissoes ?? [],
  };
  await dados.gravarConfig("sessao", sessao);
  estado.sessao = {
    ...sessao,
    expirada: false,
    modoOffline: false,
  };
}

function iniciais(nome) {
  const partes = String(nome ?? "")
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (!partes.length) return "?";
  const a = partes[0].charAt(0);
  const b = partes.length > 1 ? partes[partes.length - 1].charAt(0) : partes[0].charAt(1);
  return `${a}${b}`.toUpperCase();
}

function montarCabecalho() {
  const s = estado.sessao;
  if (!s) return;
  $("#usuario-nome").textContent = s.usuario ?? "";
  $("#conta-iniciais").textContent = iniciais(s.usuario);
  const sel = $("#perfil-ativo");
  const perfis = [...new Set(s.perfis?.length ? s.perfis : [s.perfil])];
  sel.replaceChildren(
    ...perfis.map((p) => {
      const rotulo = ROTULO_PERFIL[p] ?? p.charAt(0).toUpperCase() + p.slice(1);
      return el("option", { value: p, texto: rotulo });
    }),
  );
  sel.value = s.perfil;
  sel.disabled = perfis.length < 2;
  $("#bloco-perfil").hidden = perfis.length < 2;
  // Equipe (só gestor) fica dentro de "Enviar", sem aba própria.
  $("#aba-equipe").hidden = !ehGestor(s.permissoes);

  $("#banner-offline").hidden = !s.modoOffline;
  $("#banner-offline-nome").textContent = s.usuario ?? "";
  // No modo sem internet o botão continua ativo: ao tocar, ele explica que é preciso entrar com usuário e senha.
}

async function mostrarTelas() {
  const s = estado.sessao;
  const precisaPin = !!(
    s?.token &&
    s.usuarioId &&
    !(await dados.lerConfig(`pinDispensado:${s.usuarioId}`)) &&
    !(await identidadesOffline())[s.usuarioId]
  );
  $("#tela-login").hidden = !!s;
  $("#tela-pin").hidden = !precisaPin;
  $("#tela-app").hidden = !s || precisaPin;
  $("#topo-acoes").hidden = !s || precisaPin;
  $("#abas").hidden = !s || precisaPin;
  document.body.classList.toggle("com-menu", !!s && !precisaPin);
  if (!s) {
    fecharConta();
    await prepararBlocoOffline();
    if (estado.avisoLogin) {
      $("#erro-login").textContent = estado.avisoLogin;
      estado.avisoLogin = null;
    }
    return;
  }
  if (precisaPin) return;
  montarCabecalho();
  await atualizarPendencias();
  await desenharCheckins();
  await desenharAgenda();
}

// ---------- abas (um ouvinte por botão, sem onclick em HTML) ----------

function abrirAba(nome) {
  for (const b of document.querySelectorAll("#abas .aba")) {
    const ativa = b.dataset.aba === nome;
    b.classList.toggle("ativa", ativa);
    b.setAttribute("aria-selected", String(ativa));
  }
  for (const p of document.querySelectorAll(".painel")) p.hidden = p.id !== `aba-${nome}`;
  window.scrollTo({ top: 0 });
  if (nome === "sincronizacao") {
    desenharSincronizacao();
    if (ehGestor(estado.sessao?.permissoes)) desenharEquipe();
  }
  if (nome === "rota") desenharCheckins();
}

function abrirCadastro(qual) {
  for (const b of document.querySelectorAll("[data-cadastro]")) {
    const ativo = b.dataset.cadastro === qual;
    b.classList.toggle("ativo", ativo);
    b.setAttribute("aria-pressed", String(ativo));
  }
  $("#form-captacao").hidden = qual !== "captacao";
  $("#form-cliente").hidden = qual !== "cliente";
}

// ---------- conta (nome, perfil, versão e sair) ----------

function abrirConta() {
  const d = $("#dialogo-conta");
  $("#conta-conexao").textContent = $("#status-conexao").textContent;
  if (typeof d.showModal === "function") d.showModal();
  else d.setAttribute("open", "");
}

function fecharConta() {
  const d = $("#dialogo-conta");
  if (!d.open) return;
  if (typeof d.close === "function") d.close();
  else d.removeAttribute("open");
}

// ---------- botão de fotos: mostra quantas foram escolhidas ----------

function ligarBotaoFotos(input) {
  const texto = input.closest(".botao-arquivo")?.querySelector(".botao-arquivo-texto");
  if (!texto) return;
  const atualizar = () => {
    const n = input.files?.length ?? 0;
    texto.textContent = n
      ? `📷 ${n} foto${n === 1 ? "" : "s"} escolhida${n === 1 ? "" : "s"} (toque para trocar)`
      : texto.dataset.padrao;
    input.closest(".botao-arquivo").classList.toggle("com-arquivo", n > 0);
  };
  input.addEventListener("change", atualizar);
  input.form?.addEventListener("reset", () => setTimeout(atualizar, 0));
}

// ---------- conexão real ----------

async function conferirConexao(tentativas = 2) {
  const selo = $("#status-conexao");
  let online = false;
  if (navigator.onLine) {
    for (let i = 0; i < tentativas; i++) {
      online = await api.plataformaNoAr();
      if (online) break;
      if (i < tentativas - 1) await new Promise((res) => setTimeout(res, 800));
    }
  }
  estado.online = online;
  selo.textContent = online ? "Plataforma conectada" : navigator.onLine ? "Plataforma fora do ar" : "Sem internet";
  // A faixa só aparece quando há problema: conectado, o topo fica limpo.
  $("#faixa-conexao").hidden = online || !estado.sessao;
  $("#conta-conexao").textContent = selo.textContent;
  return online;
}

// ---------- registros de quem está usando (P0: aparelho compartilhado) ----------

const meuId = () => estado.sessao?.usuarioId ?? null;
const chaveDoUsuario = (base) => `${base}:${meuId()}`;
async function meusRegistros() {
  return doUsuario(await dados.listarRegistros(), meuId());
}

async function atualizarPendencias() {
  const r = resumoFila(await meusRegistros());
  const selo = $("#status-pendencias");
  selo.textContent = r.pendentes === 0 ? "Tudo enviado" : `${r.pendentes} pendente${r.pendentes === 1 ? "" : "s"}`;
  selo.className = `selo ${r.pendentes === 0 ? "selo-ok" : "selo-alerta"}`;
  const contador = $("#contador-pendentes");
  contador.textContent = String(r.pendentes);
  contador.hidden = r.pendentes === 0;
  return r;
}

// ---------- gravação local ----------

/** Grava no aparelho com as fotos à parte. Na correção de um recusado, o registro mantém o mesmo id. */
async function salvarLocal(tipo, conteudoBruto, rotulo) {
  if (!meuId()) throw new Error("Entre com seu usuário (ou PIN) antes de registrar.");
  const { conteudo, anexos } = await separarFotos(conteudoBruto);
  for (const a of anexos) await dados.guardarAnexo({ ...a, usuarioId: meuId() });
  const ed = estado.editando?.tipo === tipo ? estado.editando : null;
  const registro = ed
    ? await novoRegistro(tipo, conteudo, new Date(ed.criadoEm), ed.mesmoId ? ed.id : undefined)
    : await novoRegistro(tipo, conteudo);
  if (ed && !ed.mesmoId) await dados.removerRegistro(ed.id);
  await dados.guardarRegistro({
    ...registro,
    rotulo,
    usuarioId: meuId(),
    corrigidoEm: ed ? new Date().toISOString() : null,
  });
  if (ed) encerrarCorrecao();
  await atualizarPendencias();
  return { registro, corrigido: !!ed };
}

/** Versões até 5.4 guardavam as fotos dentro do registro: separa antes de enviar, sem trocar o id. */
async function migrarFotosAntigas(r) {
  const { conteudo, anexos } = await separarFotos(r.conteudo);
  if (!anexos.length) return r;
  for (const a of anexos) await dados.guardarAnexo({ ...a, usuarioId: r.usuarioId });
  const novo = await novoRegistro(r.tipo, conteudo, new Date(r.criadoEm), r.id);
  const atualizado = { ...r, conteudo: novo.conteudo, sha256: novo.sha256 };
  await dados.atualizarRegistro(atualizado);
  return atualizado;
}

/** Fotos ainda não enviadas, uma por pedido. Retomável: a que já foi fica marcada e não sobe de novo. */
async function enviarFotos(r) {
  for (const sha of referenciasAnexo(r.conteudo)) {
    const a = await dados.lerAnexo(sha);
    if (!a) {
      const e = new Error(
        "Uma foto deste registro não está mais no aparelho. Use Corrigir e escolha as fotos de novo.",
      );
      e.definitivo = true;
      throw e;
    }
    if (a.enviada) continue;
    try {
      await api.enviarAnexo(estado.sessao.token, sha, a.dados);
    } catch (e) {
      if (e.status >= 400 && e.status < 500 && e.status !== 401 && e.status !== 408 && e.status !== 429)
        e.definitivo = true;
      throw e;
    }
    await dados.marcarAnexoEnviado(sha);
  }
}

/** Depois de confirmado na plataforma, a foto sai do aparelho (se nenhum outro registro na fila a usa). */
async function limparFotosEnviadas() {
  const todos = await dados.listarRegistros();
  const emUso = new Set(
    todos.filter((r) => r.situacao !== "sincronizado").flatMap((r) => referenciasAnexo(r.conteudo)),
  );
  for (const r of todos.filter((x) => x.situacao === "sincronizado"))
    for (const sha of referenciasAnexo(r.conteudo)) if (!emUso.has(sha)) await dados.removerAnexo(sha);
}

// ---------- sincronização real ----------

/**
 * Envia os pendentes de quem está logado: primeiro as fotos (uma a uma), depois as fichas em lotes pequenos.
 * Só muda de situação o que a plataforma confirmou, registro por registro. `automatico` = sem perguntas e
 * sem aviso quando não há o que contar (volta da internet, nova tentativa).
 */
async function sincronizarAgora({ automatico = false } = {}) {
  if (estado.sincronizando) return;
  if (!estado.sessao?.token || estado.sessao?.expirada) {
    if (!automatico)
      avisar(
        "Para enviar à plataforma, entre de novo com usuário e senha. Os registros continuam seguros no aparelho.",
        "alerta",
        14000,
      );
    return;
  }
  estado.sincronizando = true;
  const botao = $("#botao-sincronizar");
  botao.disabled = true;
  botao.textContent = "Enviando…";
  const placar = { gravados: 0, recusados: 0, aguardando: 0, semConfirmacao: 0, interrompidos: 0 };
  let falhaTemporaria = null;
  try {
    const online = await conferirConexao(3);
    if (!online) {
      estado.precisaRetentar = true;
      if (!automatico)
        avisar("Sem conexão com a plataforma. Os registros continuam salvos no aparelho.", "alerta", 14000);
      return;
    }
    const pendentes = (await dados.listarRegistros()).filter((r) => r.situacao === "pendente");
    // Cada registro vai com o login de quem o fez: os de outro usuário esperam o login dele.
    const { meus, semAutor, deOutros } = separarPorAutor(pendentes, meuId());
    if (
      !automatico &&
      semAutor.length &&
      confirm(
        `${semAutor.length} registro(s) foram feitos numa versão anterior sem identificar quem usava o aparelho. Foram feitos por você? Se sim, eles vão em seu nome.`,
      )
    ) {
      for (const r of semAutor) {
        const assumido = { ...r, usuarioId: meuId() };
        await dados.atualizarRegistro(assumido);
        meus.push(assumido);
      }
    }
    if (!meus.length) {
      if (!automatico)
        avisar(
          deOutros.length
            ? `Nada seu para enviar. ${deOutros.length} registro(s) de outra pessoa esperam o login dela neste aparelho.`
            : "Nada pendente seu para enviar.",
          "ok",
          9000,
        );
      return;
    }

    // 1) Fotos, registro por registro. Queda de rede interrompe; o que subiu não sobe de novo.
    const prontos = [];
    for (const original of meus) {
      const r = await migrarFotosAntigas(original);
      try {
        await enviarFotos(r);
        prontos.push(r);
      } catch (e) {
        if (e.status === 401) throw e;
        if (e.definitivo) {
          placar.recusados++;
          await dados.atualizarRegistro({ ...r, situacao: "rejeitado", motivo: e.message });
        } else {
          falhaTemporaria = e;
          placar.interrompidos++;
          await dados.atualizarRegistro({ ...r, motivo: `Envio interrompido: ${e.message} Tenta de novo sozinho.` });
          break;
        }
      }
    }

    // 2) Fichas (já sem as fotos), com confirmação individual.
    const dispositivo = await dados.idDispositivo();
    for (const lote of montarLotes(prontos)) {
      const envio = lote.map(({ id, tipo, criadoEm, conteudo, sha256 }) => ({ id, tipo, criadoEm, conteudo, sha256 }));
      let resp;
      try {
        resp = await api.sincronizar(estado.sessao.token, dispositivo, envio);
      } catch (e) {
        if (e.status === 401) throw e;
        falhaTemporaria = e;
        placar.interrompidos += lote.length;
        break;
      }
      const { porId, semConfirmacao } = lerResultadoSincronizacao(lote, resp);
      const agora = new Date().toISOString();
      for (const local of lote) {
        const res = porId.get(local.id);
        if (!res) continue;
        if (res.situacao === "sincronizado") {
          placar.gravados++;
          await dados.atualizarRegistro({ ...local, situacao: "sincronizado", motivo: null, sincronizadoEm: agora });
        } else if (res.situacao === "rejeitado") {
          placar.recusados++;
          await dados.atualizarRegistro({ ...local, situacao: "rejeitado", motivo: res.motivo });
        } else {
          // A plataforma não tem todas as fotos: marca para subir de novo e o registro continua na fila.
          placar.aguardando++;
          for (const sha of referenciasAnexo(local.conteudo)) await dados.marcarAnexoEnviado(sha, false);
          await dados.atualizarRegistro({ ...local, motivo: res.motivo });
        }
      }
      for (const id of semConfirmacao) {
        placar.semConfirmacao++;
        const local = lote.find((l) => l.id === id);
        await dados.atualizarRegistro({ ...local, motivo: "A plataforma não confirmou o recebimento; vai de novo." });
      }
    }
    await limparFotosEnviadas();
    if (placar.gravados) {
      estado.ultimaSinc = new Date().toISOString();
      await dados.gravarConfig(chaveDoUsuario("ultimaSinc"), estado.ultimaSinc);
    }
    estado.precisaRetentar = !!(falhaTemporaria || placar.aguardando || placar.semConfirmacao);

    const partes = [];
    if (placar.gravados) partes.push(`${placar.gravados} registro(s) enviados com sucesso para a plataforma!`);
    if (placar.recusados) partes.push(`${placar.recusados} recusado(s): veja em Enviar e use Corrigir.`);
    if (placar.aguardando) partes.push(`${placar.aguardando} aguardando fotos; o app tenta de novo.`);
    if (placar.semConfirmacao)
      partes.push(`${placar.semConfirmacao} sem confirmação da plataforma; continuam na fila.`);
    if (falhaTemporaria) partes.push(`Envio interrompido (${falhaTemporaria.message}); continua quando a rede voltar.`);
    const problema = placar.recusados || placar.aguardando || placar.semConfirmacao || falhaTemporaria;
    if (partes.length && (!automatico || placar.gravados || placar.recusados))
      avisar(partes.join(" "), problema ? "alerta" : "ok", 15000);
    else if (!partes.length && !automatico)
      avisar("Nada foi confirmado pela plataforma. Os registros continuam na fila.", "alerta");
    if (ehGestor(estado.sessao.permissoes)) desenharEquipe().catch(() => {});
  } catch (e) {
    if (e.status === 401) {
      estado.sessao.expirada = true;
      avisar("Sessão expirada na plataforma. Entre novamente para enviar.", "alerta", 14000);
      await mostrarTelas();
    } else {
      estado.precisaRetentar = true;
      if (!automatico)
        avisar(`Envio não concluído: ${e.message} Os registros continuam guardados no aparelho.`, "alerta", 14000);
    }
  } finally {
    estado.sincronizando = false;
    botao.disabled = false;
    botao.textContent = "Enviar agora";
    await atualizarPendencias();
    if (!$("#aba-sincronizacao").hidden) await desenharSincronizacao();
  }
}

/** Nova tentativa sozinha: quando a internet volta e a cada 3 min enquanto houver falha temporária. */
function envioAutomatico() {
  if (!estado.sessao?.token || estado.sessao.expirada || estado.sincronizando) return;
  sincronizarAgora({ automatico: true }).catch(() => {});
}

async function desenharSincronizacao() {
  const todos = await dados.listarRegistros();
  const meus = doUsuario(todos, meuId());
  const r = resumoFila(meus);
  $("#sinc-tabela").replaceChildren(
    ...TIPOS_REGISTRO.map((t) =>
      el(
        "tr",
        {},
        el("td", { texto: ROTULO_TIPO[t] }),
        el("td", { texto: String(r.porTipo[t].pendente) }),
        el("td", { texto: String(r.porTipo[t].sincronizado) }),
        el("td", { texto: String(r.porTipo[t].rejeitado) }),
      ),
    ),
  );
  const ultima = estado.ultimaSinc ?? (await dados.lerConfig(chaveDoUsuario("ultimaSinc")));
  const deOutros = todos.filter((x) => x.situacao === "pendente" && x.usuarioId && x.usuarioId !== meuId()).length;
  $("#sinc-situacao").textContent = `${r.pendentes} para enviar. Último envio: ${dataHora(ultima)}. ${
    estado.online ? "Plataforma conectada." : "Sem conexão com a plataforma agora."
  }${deOutros ? ` ${deOutros} registro(s) de outra pessoa aguardam o login dela.` : ""}`;

  // Fila: o que ainda não foi confirmado, com o motivo (fotos, rede, sem confirmação).
  const fila = meus.filter((x) => x.situacao === "pendente").sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  $("#sinc-fila").replaceChildren(
    ...(fila.length
      ? fila.map((x) =>
          el(
            "li",
            {},
            el("strong", { texto: `${ROTULO_TIPO[x.tipo]} · ${x.rotulo ?? ""}` }),
            el("span", {
              class: "sub",
              texto: ` ${dataHora(x.criadoEm)}${referenciasAnexo(x.conteudo).length ? ` · ${referenciasAnexo(x.conteudo).length} foto(s)` : ""}${x.motivo ? ` · ${x.motivo}` : " · aguardando envio"}`,
            }),
          ),
        )
      : [el("li", { class: "sub", texto: "Nada na fila." })]),
  );

  const recusados = meus.filter((x) => x.situacao === "rejeitado");
  $("#sinc-recusados").replaceChildren(
    ...(recusados.length
      ? recusados.map((x) =>
          el(
            "li",
            {},
            el("strong", { texto: `${ROTULO_TIPO[x.tipo]} · ${x.rotulo ?? ""}` }),
            el("span", { class: "sub", texto: ` ${x.motivo ?? ""}` }),
            el(
              "div",
              { class: "acoes-linha" },
              el("button", {
                type: "button",
                class: "botao botao-pequeno botao-primario",
                texto: x.tipo === "checkin" ? "Enviar de novo" : "Corrigir",
                onclick: () => corrigir(x),
              }),
              el("button", {
                type: "button",
                class: "botao botao-pequeno",
                texto: "Descartar",
                onclick: async () => {
                  if (!confirm("Descartar este registro recusado? Ele será apagado deste aparelho.")) return;
                  await dados.removerRegistro(x.id);
                  await limparFotosOrfas();
                  await desenharSincronizacao();
                  await atualizarPendencias();
                },
              }),
            ),
          ),
        )
      : [el("li", { class: "sub", texto: "Nenhum." })]),
  );

  // Confirmados: código do registro na plataforma e quando foi confirmado.
  const enviados = meus
    .filter((x) => x.situacao === "sincronizado")
    .sort((a, b) => (b.sincronizadoEm ?? "").localeCompare(a.sincronizadoEm ?? ""))
    .slice(0, 10);
  $("#sinc-enviados").replaceChildren(
    ...(enviados.length
      ? enviados.map((x) =>
          el(
            "li",
            {},
            el("strong", { texto: `${ROTULO_TIPO[x.tipo]} · ${x.rotulo ?? ""}` }),
            el("span", {
              class: "sub",
              texto: ` Confirmado em ${dataHora(x.sincronizadoEm)} · nº ${x.id.slice(0, 8).toUpperCase()}`,
            }),
          ),
        )
      : [el("li", { class: "sub", texto: "Nenhum ainda." })]),
  );
}

/** Fotos que nenhum registro usa mais (ex.: depois de descartar). */
async function limparFotosOrfas() {
  const todos = await dados.listarRegistros();
  const emUso = new Set(todos.flatMap((r) => referenciasAnexo(r.conteudo)));
  for (const a of await dados.listarAnexos()) if (!emUso.has(a.sha256)) await dados.removerAnexo(a.sha256);
}

// ---------- corrigir um recusado (P0: preserva as fotos e reenvia o mesmo registro) ----------

async function corrigir(x) {
  if (x.usuarioId !== meuId()) return;
  if (x.tipo === "checkin") {
    await dados.atualizarRegistro({ ...x, situacao: "pendente", motivo: null });
    await atualizarPendencias();
    await desenharSincronizacao();
    envioAutomatico();
    return;
  }
  // Se a recusa foi por id repetido com outro conteúdo, a correção vai com id novo.
  estado.editando = {
    id: x.id,
    tipo: x.tipo,
    criadoEm: x.criadoEm,
    mesmoId: !/outro conteúdo/.test(x.motivo ?? ""),
    assinatura: x.conteudo.assinaturaAcompanhante ?? null,
  };
  $("#correcao-motivo").textContent = x.motivo ?? "";
  $("#faixa-correcao").hidden = false;
  const c = x.conteudo;
  const fotosGuardadas = (input, refs) => {
    input.dataset.fotos = JSON.stringify(refs ?? []);
    const texto = input.closest(".botao-arquivo")?.querySelector(".botao-arquivo-texto");
    if (texto && refs?.length) texto.textContent = `📷 ${refs.length} foto(s) guardada(s) (toque para trocar)`;
  };
  if (x.tipo === "captacao") {
    abrirAba("cadastro");
    abrirCadastro("captacao");
    const f = $("#form-captacao");
    for (const k of ["proprietarioNome", "endereco", "bairro", "tipo", "finalidade", "observacoes"])
      f[k].value = c[k] ?? "";
    f.proprietarioTelefone.value = c.proprietarioTelefone ?? "";
    for (const k of ["valorPretendido", "quartos", "areaM2"]) f[k].value = c[k] ?? "";
    f.autorizacaoProprietario.checked = !!c.autorizacaoProprietario;
    f.registrarPosicao.checked = !!c.posicao;
    estado.editando.posicao = c.posicao ?? null;
    f.querySelector("details.mais").open = true;
    fotosGuardadas(f.fotos, c.fotos);
  } else if (x.tipo === "cliente") {
    abrirAba("cadastro");
    abrirCadastro("cliente");
    const f = $("#form-cliente");
    f.nome.value = c.nome ?? "";
    f.telefone.value = c.telefone ?? "";
    f.interesse.value = c.interesse ?? "";
    f.consentimentoContato.checked = !!c.consentimentoContato;
    f.consentimentoGrupo.checked = !!c.consentimentoGrupo;
  } else if (x.tipo === "vistoria") {
    abrirAba("vistoria");
    const f = $("#form-vistoria");
    f.tipo.value = c.tipo;
    f.imovelReferencia.value = c.imovelReferencia ?? "";
    f.acompanhanteNome.value = c.acompanhanteNome ?? "";
    f.registrarPosicao.checked = !!c.posicao;
    estado.editando.posicao = c.posicao ?? null;
    $("#ambientes").replaceChildren();
    for (const a of c.ambientes ?? []) {
      const bloco = adicionarAmbiente(a.nome, { focar: false });
      bloco.querySelector('[name="amb-estado"]').value = a.estado;
      bloco.querySelector('[name="amb-obs"]').value = a.observacao ?? "";
      fotosGuardadas(bloco.querySelector('[name="amb-fotos"]'), a.fotos);
    }
    $("#aviso-assinatura-guardada").hidden = !estado.editando.assinatura;
  }
  avisar("Corrija o que a plataforma apontou e salve. As fotos guardadas continuam no registro.", "alerta", 10000);
}

function encerrarCorrecao() {
  estado.editando = null;
  $("#faixa-correcao").hidden = true;
  $("#aviso-assinatura-guardada").hidden = true;
  for (const i of document.querySelectorAll("input[type=file][data-fotos]")) delete i.dataset.fotos;
}

/** Fotos do campo: as escolhidas agora ou, na correção, as que já estavam guardadas. */
async function fotosDoCampo(input, maximo = 6) {
  if (input.files?.length) return lerFotos(input, maximo);
  return input.dataset.fotos ? JSON.parse(input.dataset.fotos) : [];
}

/** Evita duplo toque em Salvar e mantém o formulário preenchido se a gravação falhar. */
async function comTrava(form, listaErros, acao) {
  const botao = form.querySelector('button[type="submit"]');
  if (botao.disabled) return;
  const rotulo = botao.textContent;
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    await acao();
  } catch (e) {
    mostrarErros(listaErros, [
      `Não foi possível salvar: ${e.message} Os dados continuam no formulário; tente de novo.`,
    ]);
  } finally {
    botao.disabled = false;
    botao.textContent = rotulo;
  }
}

// ---------- rota e check-in ----------

async function fazerCheckin({ visitaId = null, referencia, observacao = "" }) {
  avisar("Lendo o GPS…");
  let posicao;
  try {
    posicao = await lerGps();
  } catch (e) {
    avisar(`Check-in não registrado: ${e.message}`, "erro");
    return false;
  }
  const av = avaliarPosicao(posicao);
  if (!av.valida) {
    avisar(`Check-in não registrado: ${av.aviso}`, "erro");
    return false;
  }
  try {
    await salvarLocal("checkin", { visitaId, referencia, posicao, observacao }, referencia);
  } catch (e) {
    avisar(`Check-in não salvo: ${e.message} Tente de novo.`, "erro");
    return false;
  }
  avisar(
    `Check-in salvo: ${posicao.latitude.toFixed(5)}, ${posicao.longitude.toFixed(5)} (±${posicao.precisaoMetros} m).${
      av.aviso ? ` ${av.aviso}` : ""
    }`,
    av.aviso ? "alerta" : "ok",
  );
  await desenharCheckins();
  return true;
}

async function desenharAgenda() {
  const lista = $("#lista-visitas");
  // Agenda guardada por usuário: no aparelho compartilhado, ninguém vê a agenda do outro.
  let visitas = (await dados.lerConfig(chaveDoUsuario("agenda"))) ?? null;
  let origem = "Agenda guardada no aparelho.";
  try {
    if (!estado.sessao?.token) throw new Error("sem login de rede");
    const r = await api.agenda(estado.sessao.token);
    visitas = r.visitas;
    await dados.gravarConfig(chaveDoUsuario("agenda"), visitas);
    await dados.gravarConfig(chaveDoUsuario("agendaEm"), new Date().toISOString());
    origem = `Agenda da plataforma, atualizada ${dataHora(new Date().toISOString())}.`;
  } catch (e) {
    const em = await dados.lerConfig(chaveDoUsuario("agendaEm"));
    origem = visitas
      ? `Sem conexão: mostrando a agenda guardada em ${dataHora(em)}.`
      : `Agenda indisponível: ${e.message}`;
  }
  $("#agenda-origem").textContent = origem;
  if (!visitas?.length) {
    lista.replaceChildren(el("li", { class: "sub", texto: "Nenhuma visita agendada para você." }));
    return;
  }
  lista.replaceChildren(
    ...visitas.map((v) => {
      const quando = v.inicio
        ? dataHora(v.inicio)
        : `${v.data ?? ""} ${v.periodo ? `(${v.periodo})` : ""}`.trim() || "Sem horário";
      const ref = v.imovelCodigo ?? v.protocolo;
      return el(
        "li",
        {},
        el("strong", { texto: `${quando} · ${v.imovelTitulo ?? ref}` }),
        el("span", {
          class: "sub",
          texto: ` ${[v.bairro, v.imovelCodigo, v.clientePrimeiroNome && `Cliente: ${v.clientePrimeiroNome}`]
            .filter(Boolean)
            .join(" · ")}`,
        }),
        el("button", {
          type: "button",
          class: "botao botao-pequeno botao-primario",
          texto: "Check-in",
          onclick: () => fazerCheckin({ visitaId: v.id, referencia: ref }),
        }),
      );
    }),
  );
}

async function desenharCheckins() {
  const todos = (await meusRegistros())
    .filter((r) => r.tipo === "checkin")
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .slice(0, 10);
  $("#lista-checkins").replaceChildren(
    ...(todos.length
      ? todos.map((r) =>
          el(
            "li",
            {},
            el("strong", { texto: `${dataHora(r.criadoEm)} · ${r.conteudo.referencia}` }),
            el("span", {
              class: "sub",
              texto: ` ${r.conteudo.posicao.latitude.toFixed(5)}, ${r.conteudo.posicao.longitude.toFixed(5)} (±${r.conteudo.posicao.precisaoMetros} m) · ${
                r.situacao === "sincronizado" ? "sincronizado" : r.situacao === "rejeitado" ? "recusado" : "pendente"
              }`,
            }),
          ),
        )
      : [el("li", { class: "sub", texto: "Nenhum check-in ainda." })]),
  );
}

// ---------- vistoria ----------

function nomeLivre(base) {
  if (!base) return "";
  const usados = [...document.querySelectorAll('#ambientes [name="amb-nome"]')].map((i) => i.value.trim());
  if (!usados.includes(base)) return base;
  let n = 2;
  while (usados.includes(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

function adicionarAmbiente(nome = "", { focar = true } = {}) {
  const fotos = el("input", {
    name: "amb-fotos",
    type: "file",
    accept: "image/*",
    capture: "environment",
    multiple: true,
  });
  const bloco = el(
    "fieldset",
    { class: "ambiente" },
    el(
      "div",
      { class: "grade-2 grade-compacta" },
      el(
        "label",
        {},
        "Ambiente ",
        el("input", { name: "amb-nome", maxlength: 80, value: nomeLivre(nome), placeholder: "Ex.: Quarto 1" }),
      ),
      el(
        "label",
        {},
        "Estado ",
        el(
          "select",
          { name: "amb-estado" },
          el("option", { value: "bom", texto: "Bom" }),
          el("option", { value: "regular", texto: "Regular" }),
          el("option", { value: "ruim", texto: "Ruim" }),
        ),
      ),
    ),
    el("label", {}, "Observação ", el("textarea", { name: "amb-obs", maxlength: 1000, rows: 2 })),
    el(
      "label",
      { class: "botao-arquivo" },
      el("span", {
        class: "botao-arquivo-texto",
        "data-padrao": "📷 Fotos do ambiente (até 6)",
        texto: "📷 Fotos do ambiente (até 6)",
      }),
      fotos,
    ),
    el("button", {
      type: "button",
      class: "botao botao-pequeno botao-texto",
      texto: "Remover ambiente",
      onclick: (ev) => ev.currentTarget.closest("fieldset").remove(),
    }),
  );
  $("#ambientes").append(bloco);
  ligarBotaoFotos(fotos);
  if (!nome && focar) bloco.querySelector('[name="amb-nome"]').focus();
  return bloco;
}

function prepararAssinatura() {
  const c = $("#assinatura");
  const ctx = c.getContext("2d");
  let desenhando = false;
  c.dataset.vazia = "1";
  const ponto = (e) => {
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height };
  };
  c.addEventListener("pointerdown", (e) => {
    desenhando = true;
    c.setPointerCapture(e.pointerId);
    const p = ponto(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  });
  c.addEventListener("pointermove", (e) => {
    if (!desenhando) return;
    const p = ponto(e);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f172a";
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    c.dataset.vazia = "0";
  });
  const parar = () => {
    desenhando = false;
  };
  c.addEventListener("pointerup", parar);
  c.addEventListener("pointercancel", parar);
  $("#botao-limpar-assinatura").addEventListener("click", () => {
    ctx.clearRect(0, 0, c.width, c.height);
    c.dataset.vazia = "1";
  });
}

/** Posição do GPS: na correção de um recusado, vale a que já estava gravada (a pessoa pode não estar no imóvel). */
async function posicaoDoFormulario(f) {
  if (!f.registrarPosicao.checked) return null;
  if (estado.editando?.posicao) return estado.editando.posicao;
  return lerGps();
}

async function salvarVistoria(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-vistoria");
  await comTrava(f, erros, async () => {
    const ambientes = [];
    for (const fs of f.querySelectorAll("fieldset.ambiente"))
      ambientes.push({
        nome: fs.querySelector('[name="amb-nome"]').value.trim(),
        estado: fs.querySelector('[name="amb-estado"]').value,
        observacao: fs.querySelector('[name="amb-obs"]').value.trim(),
        fotos: await fotosDoCampo(fs.querySelector('[name="amb-fotos"]')),
      });
    const assinaturaNova = $("#assinatura").dataset.vazia === "1" ? null : $("#assinatura").toDataURL("image/png");
    const conteudo = {
      tipo: f.tipo.value,
      imovelReferencia: f.imovelReferencia.value.trim(),
      ambientes,
      acompanhanteNome: f.acompanhanteNome.value.trim(),
      assinaturaAcompanhante: assinaturaNova ?? estado.editando?.assinatura ?? null,
      posicao: null,
    };
    const problemas = validarVistoria(conteudo);
    if (problemas.length) {
      mostrarErros(erros, ["Falta preencher:", ...problemas]);
      return;
    }
    try {
      conteudo.posicao = await posicaoDoFormulario(f);
    } catch (e) {
      mostrarErros(erros, [`GPS: ${e.message} Desmarque "Registrar a posição" para salvar sem GPS.`]);
      return;
    }
    const { corrigido } = await salvarLocal("vistoria", conteudo, conteudo.imovelReferencia);
    mostrarErros(erros, []);
    f.reset();
    $("#ambientes").replaceChildren();
    adicionarAmbiente("Sala", { focar: false });
    $("#botao-limpar-assinatura").click();
    avisar(
      corrigido
        ? "Correção salva. A vistoria voltou para a fila de envio com as mesmas fotos."
        : "Vistoria salva no aparelho. Ela vai para a plataforma no próximo envio.",
    );
  });
}

// ---------- captação e cliente ----------

/** Número digitado: vazio = null; texto que não é número vira erro (não some em silêncio). */
function numeroDoCampo(input, rotulo, problemas) {
  const bruto = input.value.trim();
  if (!bruto) return null;
  const n = paraNumero(bruto);
  if (n === null) problemas.push(`${rotulo}: digite só números.`);
  return n;
}

async function salvarCaptacao(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-captacao");
  await comTrava(f, erros, async () => {
    const problemasNumero = [];
    const conteudo = {
      proprietarioNome: f.proprietarioNome.value.trim(),
      proprietarioTelefone: normalizarTelefone(f.proprietarioTelefone.value),
      autorizacaoProprietario: f.autorizacaoProprietario.checked,
      endereco: f.endereco.value.trim(),
      bairro: f.bairro.value.trim(),
      tipo: f.tipo.value,
      finalidade: f.finalidade.value,
      valorPretendido: numeroDoCampo(f.valorPretendido, "Valor pretendido", problemasNumero),
      quartos: numeroDoCampo(f.quartos, "Quartos", problemasNumero),
      areaM2: numeroDoCampo(f.areaM2, "Área", problemasNumero),
      observacoes: f.observacoes.value.trim(),
      posicao: null,
      fotos: [],
    };
    const problemas = [
      ...validarCaptacao({ ...conteudo, proprietarioTelefone: f.proprietarioTelefone.value }),
      ...problemasNumero,
    ];
    if (problemas.length) {
      if (problemas.some((p) => /Valor|Quartos|Área/.test(p))) f.querySelector("details.mais").open = true;
      mostrarErros(erros, ["Confira:", ...problemas]);
      return;
    }
    try {
      conteudo.fotos = await fotosDoCampo(f.fotos);
      conteudo.posicao = await posicaoDoFormulario(f);
    } catch (e) {
      mostrarErros(erros, [`${e.message} Desmarque "Registrar a posição" para salvar sem GPS.`]);
      return;
    }
    const { corrigido } = await salvarLocal("captacao", conteudo, `${conteudo.endereco} · ${conteudo.bairro}`);
    mostrarErros(erros, []);
    f.reset();
    avisar(
      corrigido
        ? "Correção salva. A captação voltou para a fila de envio com as mesmas fotos."
        : "Captação salva no aparelho. Ela vai para a plataforma no próximo envio.",
    );
  });
}

async function salvarCliente(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-cliente");
  await comTrava(f, erros, async () => {
    const conteudo = {
      nome: f.nome.value.trim(),
      telefone: normalizarTelefone(f.telefone.value),
      interesse: f.interesse.value.trim(),
      consentimentoContato: f.consentimentoContato.checked,
      consentimentoGrupo: f.consentimentoGrupo.checked,
    };
    const problemas = validarCliente({ ...conteudo, telefone: f.telefone.value });
    if (problemas.length) {
      mostrarErros(erros, ["Falta preencher:", ...problemas]);
      return;
    }
    const { corrigido } = await salvarLocal("cliente", conteudo, conteudo.nome.split(/\s+/)[0]);
    mostrarErros(erros, []);
    f.reset();
    avisar(
      corrigido
        ? "Correção salva. O cliente voltou para a fila de envio."
        : "Cliente salvo no aparelho. Ele vai para a plataforma no próximo envio.",
    );
  });
}

// ---------- simulador ----------

function simularNaTela(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const r = simular({
    valorImovel: paraNumero(f.valorImovel.value),
    entrada: paraNumero(f.entrada.value),
    taxaAnualPct: paraNumero(f.taxa.value),
    prazoMeses: paraNumero(f.prazo.value),
    sistema: f.sistema.value,
  });
  const alvo = $("#resultado-simulacao");
  if (r.erros.length) {
    alvo.replaceChildren(
      el("h2", { texto: "Resultado" }),
      el("ul", { class: "erro" }, ...r.erros.map((e) => el("li", { texto: e }))),
    );
    return;
  }
  const linha = (rotulo, valor) =>
    el("div", { class: "kpi" }, el("span", { texto: rotulo }), el("strong", { texto: valor }));
  alvo.replaceChildren(
    el("h2", { texto: `Resultado (${f.sistema.value})` }),
    el(
      "div",
      { class: "kpis" },
      linha("Valor financiado", formatarMoeda(r.financiado)),
      linha("Primeira parcela", formatarMoeda(r.primeiraParcela)),
      linha("Última parcela", formatarMoeda(r.ultimaParcela)),
      linha("Total de juros", formatarMoeda(r.totalJuros)),
      linha("Taxa mensal equivalente", `${r.taxaMensalPct.toFixed(4).replace(".", ",")}%`),
    ),
    el("ul", { class: "avisos" }, ...r.avisos.map((a) => el("li", { texto: a }))),
  );
}

// ---------- equipe (gestor) ----------

async function desenharEquipe() {
  const alvo = $("#equipe-conteudo");
  try {
    const r = await api.resumoEquipe(estado.sessao.token, 7);
    const tabela = el(
      "table",
      { class: "tabela" },
      el("thead", {}, el("tr", {}, el("th", { texto: "Tipo" }), el("th", { texto: "Recebidos" }))),
      el(
        "tbody",
        {},
        ...TIPOS_REGISTRO.map((t) =>
          el("tr", {}, el("td", { texto: ROTULO_TIPO[t] }), el("td", { texto: String(r.porTipo?.[t] ?? 0) })),
        ),
      ),
    );
    const autores = Object.keys(r.porAutor ?? {}).length;
    alvo.replaceChildren(
      tabela,
      el("p", { class: "sub", texto: `${autores} pessoa(s) da equipe registraram no período.` }),
    );
  } catch (e) {
    alvo.replaceChildren(el("p", { class: "erro", texto: `Não foi possível carregar: ${e.message}` }));
  }
}

// ---------- início ----------

async function iniciar() {
  $("#versao-app").textContent = VERSAO;
  for (const b of document.querySelectorAll("#abas .aba")) b.addEventListener("click", () => abrirAba(b.dataset.aba));
  for (const b of document.querySelectorAll("[data-cadastro]"))
    b.addEventListener("click", () => abrirCadastro(b.dataset.cadastro));
  for (const b of document.querySelectorAll("#chips-ambiente [data-ambiente]"))
    b.addEventListener("click", () => adicionarAmbiente(b.dataset.ambiente));
  for (const i of document.querySelectorAll('.botao-arquivo input[type="file"]')) ligarBotaoFotos(i);
  $("#status-pendencias").addEventListener("click", () => abrirAba("sincronizacao"));
  $("#botao-conta").addEventListener("click", abrirConta);
  $("#botao-fechar-conta").addEventListener("click", fecharConta);
  $("#dialogo-conta").addEventListener("click", (ev) => {
    // Toque fora do quadro fecha.
    if (ev.target === ev.currentTarget) fecharConta();
  });

  $("#form-login").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const erro = $("#erro-login");
    erro.textContent = "Verificando credenciais na plataforma…";
    erro.className = "aviso-neutro";
    const botao = f.querySelector("button[type=submit]");
    botao.disabled = true;
    botao.textContent = "Verificando…";
    try {
      const r = await api.entrar(f.usuario.value.trim(), f.senha.value, f.codigo.value.trim());
      await aplicarLogin(r);
      f.reset();
      erro.textContent = "";
      await mostrarTelas();
      conferirConexao();
    } catch (e) {
      erro.textContent = e.message || "Confira usuário, senha e dados informados.";
      erro.className = "erro";
    } finally {
      botao.disabled = false;
      botao.textContent = "Entrar";
    }
  });

  $("#btn-modo-offline").addEventListener("click", () => {
    $("#form-offline").hidden = false;
    $("#form-offline").pin.focus();
  });
  $("#form-offline").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const erro = $("#erro-offline");
    erro.textContent = "";
    try {
      await entrarOffline(f.usuarioId.value, f.pin.value);
      f.reset();
      f.hidden = true;
      await mostrarTelas();
      avisar(`Sem internet, como ${estado.sessao.usuario}. Para enviar, entre com usuário e senha.`, "alerta", 10000);
    } catch (e) {
      erro.textContent = e.message;
      f.pin.value = "";
    }
  });

  $("#form-pin").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const erro = $("#erro-pin");
    const problema = problemaPin(f.pin.value) ?? (f.pin.value === f.pin2.value ? null : "Os dois PINs não são iguais.");
    if (problema) {
      erro.textContent = problema;
      return;
    }
    await salvarPin(f.pin.value);
    f.reset();
    erro.textContent = "";
    await mostrarTelas();
    avisar("PIN salvo. Sem internet, use-o para continuar trabalhando neste aparelho.");
  });
  $("#botao-pular-pin").addEventListener("click", async () => {
    await dados.gravarConfig(`pinDispensado:${estado.sessao.usuarioId}`, true);
    await mostrarTelas();
  });

  $("#perfil-ativo").addEventListener("change", async (ev) => {
    const novo = ev.currentTarget.value;
    try {
      const r = await api.mudarPerfil(estado.sessao.token, novo);
      await aplicarLogin(r);
      montarCabecalho();
      avisar(`Perfil ativo: ${ROTULO_PERFIL[novo] ?? novo}.`);
    } catch (e) {
      ev.currentTarget.value = estado.sessao.perfil;
      avisar(`Não foi possível trocar o perfil: ${e.message}`, "erro");
    }
  });

  $("#botao-sair").addEventListener("click", async () => {
    fecharConta();
    encerrarCorrecao();
    const r = await atualizarPendencias();
    if (
      r.pendentes &&
      !confirm(
        `Há ${r.pendentes} registro(s) pendentes. Eles ficam no aparelho e serão enviados quando você entrar de novo. Sair?`,
      )
    )
      return;
    await dados.apagarConfig("sessao");
    await dados.apagarConfig("agenda");
    estado.sessao = null;
    abrirAba("rota");
    await mostrarTelas();
  });

  $("#botao-sincronizar").addEventListener("click", () => sincronizarAgora());
  $("#botao-cancelar-correcao").addEventListener("click", () => {
    encerrarCorrecao();
    for (const f of document.querySelectorAll("#form-captacao, #form-cliente, #form-vistoria")) f.reset();
    $("#ambientes").replaceChildren();
    adicionarAmbiente("Sala", { focar: false });
    abrirAba("sincronizacao");
  });
  $("#botao-atualizar-agenda").addEventListener("click", desenharAgenda);
  $("#botao-atualizar-equipe").addEventListener("click", desenharEquipe);
  $("#form-checkin-livre").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const referencia = f.referencia.value.trim();
    if (!referencia) {
      avisar("Informe o código do imóvel ou o endereço.", "erro");
      return;
    }
    // Só limpa o formulário se o check-in foi gravado; senão a pessoa tenta de novo sem redigitar.
    if (await fazerCheckin({ referencia, observacao: f.observacao.value.trim() })) {
      f.reset();
      $("#bloco-checkin-livre").open = false;
    }
  });
  $("#form-vistoria").addEventListener("submit", salvarVistoria);
  $("#form-captacao").addEventListener("submit", salvarCaptacao);
  $("#form-cliente").addEventListener("submit", salvarCliente);
  $("#form-simulador").addEventListener("submit", simularNaTela);
  adicionarAmbiente("Sala");
  prepararAssinatura();

  // Volta da internet: confere a plataforma e tenta enviar o que está na fila, sem perguntar.
  window.addEventListener("online", async () => {
    if (await conferirConexao()) envioAutomatico();
  });
  window.addEventListener("offline", conferirConexao);
  setInterval(conferirConexao, 60_000);
  setInterval(() => {
    if (estado.precisaRetentar && navigator.onLine) envioAutomatico();
  }, 180_000);

  await dados.pedirArmazenamentoPersistente();
  // Versões até 5.5.0 guardavam a agenda numa chave comum a todos do aparelho: apaga.
  await dados.apagarConfig("agenda");
  await dados.apagarConfig("agendaEm");
  estado.sessao = await carregarSessao();
  await mostrarTelas();
  await conferirConexao();
}

iniciar().catch((e) => avisar(`Erro ao abrir o app: ${e.message}`, "erro"));
