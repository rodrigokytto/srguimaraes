import * as api from "./api.js";
import * as dados from "./dados.js";
import {
  avaliarPosicao,
  conferirPin,
  ehGestor,
  formatarMoeda,
  gerarHashPin,
  lerSessaoDoToken,
  LIMITE_REGISTRO_BYTES,
  mensagemErroGps,
  minutosBloqueado,
  montarLotes,
  normalizarTelefone,
  novoRegistro,
  paraNumero,
  problemaPin,
  registrarFalhaPin,
  resultadoSincronizacao,
  resumoFila,
  ROTULO_PERFIL,
  ROTULO_TIPO,
  simular,
  tamanhoRegistro,
  TIPOS_REGISTRO,
  validarCaptacao,
  validarCliente,
  validarVistoria,
} from "./logica.js";

export const VERSAO = "5.5.1";
const $ = (sel) => document.querySelector(sel);
const estado = { sessao: null, online: false, sincronizando: false };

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

// ---------- modo offline com PIN: só quem já entrou neste tablet, e sempre identificado ----------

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
  if (!ident) throw new Error("Este usuário não tem PIN neste tablet. Entre com usuário e senha.");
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

function montarCabecalho() {
  const s = estado.sessao;
  if (!s) return;
  $("#usuario-nome").textContent = s.usuario ?? "";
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
  const gestor = ehGestor(s.permissoes);
  $("[data-aba=equipe]").hidden = !gestor;
  if (!gestor && !$("#aba-equipe").hidden) abrirAba("rota");

  $("#banner-offline").hidden = !s.modoOffline;
  $("#banner-offline-nome").textContent = s.usuario ?? "";
  $("#botao-sincronizar").disabled = !s.token;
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
  if (!s) {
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
  if (s.token) await desenharAgenda();
}

// ---------- abas (um ouvinte por botão, sem onclick em HTML) ----------

function abrirAba(nome) {
  for (const b of document.querySelectorAll("#abas .aba")) {
    const ativa = b.dataset.aba === nome;
    b.classList.toggle("ativa", ativa);
    b.setAttribute("aria-selected", String(ativa));
  }
  for (const p of document.querySelectorAll(".painel")) p.hidden = p.id !== `aba-${nome}`;
  if (nome === "sincronizacao") desenharSincronizacao();
  if (nome === "equipe") desenharEquipe();
  if (nome === "rota") desenharCheckins();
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
  selo.className = `selo ${online ? "selo-ok" : "selo-alerta"}`;
  return online;
}

async function registrosDaConta(usuarioId = estado.sessao?.usuarioId) {
  if (!usuarioId) return [];
  return (await dados.listarRegistros()).filter((registro) => registro.usuarioId === usuarioId);
}

async function atualizarPendencias() {
  const sessao = estado.sessao;
  const todos = await registrosDaConta(sessao?.usuarioId);
  const r = resumoFila(todos);
  if (estado.sessao !== sessao) return r;
  const selo = $("#status-pendencias");
  if (r.pendentes) selo.textContent = `${r.pendentes} pendente${r.pendentes === 1 ? "" : "s"}`;
  else selo.textContent = r.rejeitados ? `${r.rejeitados} recusado(s)` : "Sem pendências";
  selo.className = `selo ${r.pendentes === 0 && !r.rejeitados ? "selo-ok" : "selo-alerta"}`;
  return r;
}

// ---------- gravação local ----------

async function salvarLocal(tipo, conteudo, rotulo) {
  const sessao = estado.sessao;
  if (!sessao?.usuarioId) throw new Error("Entre com seu usuário (ou PIN) antes de registrar.");
  const registro = await novoRegistro(tipo, conteudo);
  if (tamanhoRegistro(registro) > LIMITE_REGISTRO_BYTES)
    throw new Error("O registro ultrapassou o limite de envio. Reduza a quantidade de fotos e salve novamente.");
  await dados.guardarRegistro({ ...registro, rotulo, usuarioId: sessao.usuarioId });
  await atualizarPendencias();
  return registro;
}

// ---------- sincronização real ----------

async function sincronizarAgora() {
  if (estado.sincronizando) return;
  if (!estado.sessao?.token || estado.sessao?.expirada) {
    avisar(
      "Para enviar à nuvem, acerte seu login de rede na tela de entrada. Os registros continuam seguros no tablet.",
      "alerta",
      14000,
    );
    return;
  }
  const sessao = estado.sessao;
  estado.sincronizando = true;
  const botao = $("#botao-sincronizar");
  botao.disabled = true;
  botao.textContent = "Sincronizando…";
  try {
    const online = await conferirConexao(3);
    if (!online && !navigator.onLine) {
      avisar("Sem conexão com a plataforma. Os registros continuam salvos no tablet.", "alerta", 14000);
      return;
    }
    const todos = await registrosDaConta(sessao.usuarioId);
    const meus = todos.filter((r) => r.situacao === "pendente");
    if (!meus.length) {
      avisar("Nada pendente nesta conta.", "ok", 8000);
      return;
    }
    const dispositivo = await dados.idDispositivo();
    let gravados = 0;
    let recusados = 0;
    let semConfirmacao = 0;
    const enviaveis = meus.filter((registro) => tamanhoRegistro(registro) <= LIMITE_REGISTRO_BYTES);
    const grandes = meus.length - enviaveis.length;
    for (const lote of montarLotes(enviaveis)) {
      const envio = lote.map(({ id, tipo, criadoEm, conteudo, sha256 }) => ({ id, tipo, criadoEm, conteudo, sha256 }));
      const resp = await api.sincronizar(sessao.token, dispositivo, envio);
      const agora = new Date().toISOString();
      for (const local of lote) {
        const r = resultadoSincronizacao(resp.resultados, local.id);
        if (!r) {
          semConfirmacao++;
          continue;
        }
        if (r.situacao === "gravado" || r.situacao === "ja_sincronizado") {
          gravados++;
          await dados.atualizarRegistro({ ...local, situacao: "sincronizado", motivo: null, sincronizadoEm: agora });
        } else {
          recusados++;
          await dados.atualizarRegistro({ ...local, situacao: "rejeitado", motivo: r.motivo ?? "Recusado." });
        }
      }
    }
    if (gravados) {
      const ultima = new Date().toISOString();
      await dados.gravarConfig(`ultimaSinc:${sessao.usuarioId}`, ultima);
    }
    const pendencias = recusados + semConfirmacao + grandes;
    avisar(
      `${gravados} confirmado(s), ${recusados} recusado(s), ${semConfirmacao} sem confirmação, ${grandes} acima do limite.`,
      pendencias ? "alerta" : "ok",
      15000,
    );
    if (estado.sessao === sessao && ehGestor(sessao.permissoes)) {
      desenharEquipe().catch(() => {});
    }
  } catch (e) {
    if (e.status === 401 && estado.sessao === sessao) {
      estado.sessao.expirada = true;
      avisar("Sessão expirada na plataforma. Entre novamente para sincronizar.", "alerta", 14000);
      await mostrarTelas();
    } else {
      avisar(`Sincronização não concluída: ${e.message} Os registros continuam guardados no tablet.`, "alerta", 14000);
    }
  } finally {
    estado.sincronizando = false;
    botao.disabled = false;
    botao.textContent = "Sincronizar";
    await atualizarPendencias();
    if (!$("#aba-sincronizacao").hidden) await desenharSincronizacao();
  }
}

async function desenharSincronizacao() {
  const sessao = estado.sessao;
  const todos = await registrosDaConta(sessao?.usuarioId);
  if (estado.sessao !== sessao) return;
  const r = resumoFila(todos);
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
  const ultima = await dados.lerConfig(`ultimaSinc:${sessao?.usuarioId}`);
  if (estado.sessao !== sessao) return;
  $("#sinc-situacao").textContent = `${r.total} registro(s) neste tablet. Última sincronização: ${dataHora(ultima)}. ${
    estado.online ? "Plataforma conectada." : "Sem conexão com a plataforma agora."
  }`;
  const recusados = todos.filter((x) => x.situacao === "rejeitado");
  $("#sinc-recusados").replaceChildren(
    ...(recusados.length
      ? recusados.map((x) =>
          el(
            "li",
            {},
            el("strong", { texto: `${ROTULO_TIPO[x.tipo]} · ${x.rotulo ?? ""}` }),
            el("span", { class: "sub", texto: ` ${x.motivo ?? ""}` }),
            el("button", {
              type: "button",
              class: "botao botao-pequeno",
              texto: "Voltar à fila",
              onclick: async (ev) => {
                if (estado.sessao !== sessao || estado.sincronizando) return;
                ev.currentTarget.disabled = true;
                try {
                  await dados.guardarRegistro(x);
                  await desenharSincronizacao();
                  await atualizarPendencias();
                } catch (erro) {
                  avisar(`Não foi possível recuperar o registro: ${erro.message}`, "erro");
                  await desenharSincronizacao();
                }
              },
            }),
            el("button", {
              type: "button",
              class: "botao botao-pequeno",
              texto: "Descartar",
              onclick: async () => {
                if (estado.sessao !== sessao || estado.sincronizando) return;
                if (!confirm("Apagar definitivamente este registro recusado do tablet?")) return;
                await dados.removerRegistro(x.id);
                await desenharSincronizacao();
                await atualizarPendencias();
              },
            }),
          ),
        )
      : [el("li", { class: "sub", texto: "Nenhum." })]),
  );
}

// ---------- rota e check-in ----------

async function fazerCheckin({ visitaId = null, referencia, observacao = "" }) {
  avisar("Lendo o GPS do tablet…");
  let posicao;
  try {
    posicao = await lerGps();
  } catch (e) {
    avisar(`Check-in não registrado: ${e.message}`, "erro");
    return;
  }
  const av = avaliarPosicao(posicao);
  if (!av.valida) {
    avisar(`Check-in não registrado: ${av.aviso}`, "erro");
    return;
  }
  if (estado.sessao !== sessao) return false;
  try {
    await salvarLocal("checkin", { visitaId, referencia, posicao, observacao }, referencia);
  } catch (erro) {
    avisar(erro.message, "erro");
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
  const sessao = estado.sessao;
  if (!sessao?.usuarioId) return;
  const chave = `agenda:${sessao.usuarioId}:${sessao.perfil}`;
  let cache = await dados.lerConfig(chave);
  let visitas = cache?.visitas ?? null;
  let origem = "Agenda guardada no tablet.";
  try {
    if (!sessao.token) throw new Error("Entre com sua conta para atualizar.");
    const r = await api.agenda(sessao.token);
    if (!Array.isArray(r.visitas)) throw new Error("Resposta de agenda inválida.");
    visitas = r.visitas;
    cache = { visitas, atualizadoEm: new Date().toISOString() };
    await dados.gravarConfig(chave, cache);
    origem = `Agenda da plataforma, atualizada ${dataHora(new Date().toISOString())}.`;
  } catch (e) {
    const em = cache?.atualizadoEm;
    origem = visitas
      ? `Sem conexão: mostrando a agenda guardada em ${dataHora(em)}.`
      : `Agenda indisponível: ${e.message}`;
  }
  if (estado.sessao !== sessao) return;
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
        v.imovelCodigo &&
          el("button", {
            type: "button",
            class: "botao botao-pequeno",
            texto: "Abrir vistoria",
            onclick: async () => {
              await abrirAba("vistoria");
              const campo = $("#form-vistoria").imovelReferencia;
              if (!campo.value.trim()) campo.value = v.imovelCodigo;
              campo.focus();
            },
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
  const sessao = estado.sessao;
  const todos = (await registrosDaConta(sessao?.usuarioId))
    .filter((r) => r.tipo === "checkin")
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .slice(0, 10);
  if (estado.sessao !== sessao) return;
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

let contadorAmbiente = 0;
function adicionarAmbiente(nome = "") {
  contadorAmbiente++;
  const n = contadorAmbiente;
  const bloco = el(
    "fieldset",
    { class: "ambiente" },
    el("legend", { texto: `Ambiente ${n}` }),
    el("label", {}, "Nome ", el("input", { name: "amb-nome", maxlength: 80, value: nome })),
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
    el("label", {}, "Observação ", el("textarea", { name: "amb-obs", maxlength: 1000, rows: 2 })),
    el(
      "label",
      {},
      "Fotos (até 6) ",
      el("input", { name: "amb-fotos", type: "file", accept: "image/*", capture: "environment", multiple: true }),
    ),
    el("button", {
      type: "button",
      class: "botao botao-pequeno",
      texto: "Remover ambiente",
      onclick: (ev) => ev.currentTarget.closest("fieldset").remove(),
    }),
  );
  $("#ambientes").append(bloco);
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

async function salvarVistoria(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-vistoria");
  try {
    const ambientes = [];
    for (const fs of f.querySelectorAll("fieldset.ambiente"))
      ambientes.push({
        nome: fs.querySelector('[name="amb-nome"]').value.trim(),
        estado: fs.querySelector('[name="amb-estado"]').value,
        observacao: fs.querySelector('[name="amb-obs"]').value.trim(),
        fotos: await lerFotos(fs.querySelector('[name="amb-fotos"]')),
      });
    const conteudo = {
      tipo: f.tipo.value,
      imovelReferencia: f.imovelReferencia.value.trim(),
      ambientes,
      acompanhanteNome: f.acompanhanteNome.value.trim(),
      assinaturaAcompanhante: $("#assinatura").dataset.vazia === "1" ? null : $("#assinatura").toDataURL("image/png"),
      posicao: null,
    };
    const problemas = validarVistoria(conteudo);
    if (problemas.length) {
      mostrarErros(erros, ["Falta preencher:", ...problemas]);
      return;
    }
    if (f.registrarPosicao.checked) {
      try {
        conteudo.posicao = await lerGps();
      } catch (e) {
        mostrarErros(erros, [`GPS: ${e.message} Desmarque "Registrar a posição" para salvar sem GPS.`]);
        return;
      }
    }
    await salvarLocal("vistoria", conteudo, conteudo.imovelReferencia);
    mostrarErros(erros, []);
    f.reset();
    $("#ambientes").replaceChildren();
    contadorAmbiente = 0;
    adicionarAmbiente("Sala");
    $("#botao-limpar-assinatura").click();
    avisar("Vistoria salva no tablet. Ela vai para a plataforma na próxima sincronização.");
  } catch (e) {
    mostrarErros(erros, [e.message]);
  }
}

// ---------- captação e cliente ----------

async function salvarCaptacao(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-captacao");
  const conteudo = {
    proprietarioNome: f.proprietarioNome.value.trim(),
    proprietarioTelefone: normalizarTelefone(f.proprietarioTelefone.value),
    autorizacaoProprietario: f.autorizacaoProprietario.checked,
    endereco: f.endereco.value.trim(),
    bairro: f.bairro.value.trim(),
    tipo: f.tipo.value,
    finalidade: f.finalidade.value,
    valorPretendido: paraNumero(f.valorPretendido.value),
    quartos: paraNumero(f.quartos.value),
    areaM2: paraNumero(f.areaM2.value),
    observacoes: f.observacoes.value.trim(),
    posicao: null,
    fotos: [],
  };
  const problemas = validarCaptacao({ ...conteudo, proprietarioTelefone: f.proprietarioTelefone.value });
  if (problemas.length) {
    mostrarErros(erros, ["Falta preencher:", ...problemas]);
    return;
  }
  try {
    conteudo.fotos = await lerFotos(f.fotos);
    if (f.registrarPosicao.checked) conteudo.posicao = await lerGps();
  } catch (e) {
    mostrarErros(erros, [`${e.message} Desmarque "Registrar a posição" para salvar sem GPS.`]);
    return;
  }
  try {
    await salvarLocal("captacao", conteudo, `${conteudo.endereco} · ${conteudo.bairro}`);
  } catch (e) {
    mostrarErros(erros, [e.message]);
    return;
  }
  mostrarErros(erros, []);
  f.reset();
  avisar("Captação salva no tablet. Ela vai para a plataforma na próxima sincronização.");
}

async function salvarCliente(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-cliente");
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
  try {
    await salvarLocal("cliente", conteudo, conteudo.nome.split(/\s+/)[0]);
  } catch (e) {
    mostrarErros(erros, [e.message]);
    return;
  }
  mostrarErros(erros, []);
  f.reset();
  avisar("Cliente salvo no tablet. Ele vai para a plataforma na próxima sincronização.");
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

let gravandoFormulario = false;
function aoSalvarFormulario(salvar) {
  return async (ev) => {
    ev.preventDefault();
    if (gravandoFormulario) return;
    gravandoFormulario = true;
    const botao = ev.submitter;
    if (botao) botao.disabled = true;
    try {
      await salvar(ev);
    } catch (erro) {
      avisar(erro.message, "erro");
    } finally {
      gravandoFormulario = false;
      if (botao) botao.disabled = false;
    }
  };
}

async function iniciar() {
  $("#versao-app").textContent = ` v${VERSAO}`;
  for (const b of document.querySelectorAll("#abas .aba")) b.addEventListener("click", () => abrirAba(b.dataset.aba));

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
    avisar("PIN salvo. Sem internet, use-o para continuar trabalhando neste tablet.");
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
    if (gravandoFormulario || estado.sincronizando) {
      avisar("Aguarde a operação atual para sair.", "alerta");
      return;
    }
    const r = await atualizarPendencias();
    if (
      r.pendentes &&
      !confirm(
        `Há ${r.pendentes} registro(s) pendentes. Eles ficam no tablet e serão enviados quando você entrar de novo. Sair?`,
      )
    )
      return;
    await dados.apagarConfig("sessao");
    $("#lista-visitas").replaceChildren();
    $("#lista-checkins").replaceChildren();
    $("#sinc-recusados").replaceChildren();
    estado.sessao = null;
    window.location.reload();
  });

  $("#botao-sincronizar").addEventListener("click", sincronizarAgora);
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
    if (await fazerCheckin({ referencia, observacao: f.observacao.value.trim() })) f.reset();
  });
  $("#form-vistoria").addEventListener("submit", aoSalvarFormulario(salvarVistoria));
  $("#botao-novo-ambiente").addEventListener("click", () => adicionarAmbiente());
  $("#form-captacao").addEventListener("submit", aoSalvarFormulario(salvarCaptacao));
  $("#form-cliente").addEventListener("submit", aoSalvarFormulario(salvarCliente));
  $("#form-simulador").addEventListener("submit", simularNaTela);
  adicionarAmbiente("Sala");
  prepararAssinatura();

  window.addEventListener("online", async () => {
    if (!(await conferirConexao()) || !estado.sessao?.token || estado.sessao.expirada) return;
    if ((await registrosDaConta()).some((registro) => registro.situacao === "pendente")) await sincronizarAgora();
  });
  window.addEventListener("offline", () => conferirConexao());
  setInterval(conferirConexao, 60_000);

  await dados.pedirArmazenamentoPersistente();
  await dados.apagarConfig("agenda");
  await dados.apagarConfig("agendaEm");
  estado.sessao = await carregarSessao();
  await mostrarTelas();
  await conferirConexao();
}

iniciar().catch((e) => avisar(`Erro ao abrir o app: ${e.message}`, "erro"));
