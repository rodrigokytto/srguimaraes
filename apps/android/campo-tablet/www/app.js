import * as api from "./api.js";
import * as dados from "./dados.js";
import {
  avaliarPosicao,
  buscarImoveis,
  conferirPin,
  doUsuario,
  ehGestor,
  etapasVisita,
  formatarMoeda,
  gerarHashPin,
  lerResultadoSincronizacao,
  lerSessaoDoToken,
  linkRota,
  mensagemErroGps,
  minutosBloqueado,
  montarLotes,
  normalizarEndereco,
  normalizarTelefone,
  novoRegistro,
  paraNumero,
  problemaPin,
  RESULTADOS_DESFECHO,
  ROTULO_PERFIL,
  ROTULO_TIPO,
  referenciasAnexo,
  registrarFalhaPin,
  resumoFila,
  separarFotos,
  separarPorAutor,
  simular,
  statusFila,
  TIPOS_REGISTRO,
  validarCaptacao,
  validarCliente,
  validarDesfecho,
  validarVistoria,
} from "./logica.js";
import { ligarLeituraDocumento } from "./ocr-campo.js";

export const VERSAO = "5.7.1";
const $ = (sel) => document.querySelector(sel);
const estado = {
  sessao: null,
  online: false,
  sincronizando: false,
  gravacoes: 0,
  trocandoConta: false,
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
  const arquivos = arquivosDoCampo(input);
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
  await carregarBase();
  await restaurarRascunhos();
  await desenharAgenda();
  atualizarBase().then(() => informarAparelho());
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
  if (nome === "rota") {
    desenharCheckins();
    desenharVisitas();
  }
  gravarRascunhosPendentes().catch(relatarFalhaRascunho);
}

function abrirCadastro(qual) {
  for (const b of document.querySelectorAll("[data-cadastro]")) {
    const ativo = b.dataset.cadastro === qual;
    b.classList.toggle("ativo", ativo);
    b.setAttribute("aria-pressed", String(ativo));
  }
  $("#form-captacao").hidden = qual !== "captacao";
  $("#form-cliente").hidden = qual !== "cliente";
  gravarRascunhosPendentes().catch(relatarFalhaRascunho);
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

const arquivosDoCampo = (input) => input._arquivosRascunho ?? [...(input.files ?? [])];

function ligarBotaoFotos(input) {
  const texto = input.closest(".botao-arquivo")?.querySelector(".botao-arquivo-texto");
  if (!texto) return;
  const atualizar = () => {
    const n = arquivosDoCampo(input).length;
    const guardadas = input.dataset.fotos ? JSON.parse(input.dataset.fotos).length : 0;
    texto.textContent = n
      ? `📷 ${n} foto${n === 1 ? "" : "s"} escolhida${n === 1 ? "" : "s"} (toque para trocar)`
      : guardadas
        ? `📷 ${guardadas} foto(s) guardada(s) (toque para trocar)`
        : texto.dataset.padrao;
    input.closest(".botao-arquivo").classList.toggle("com-arquivo", n > 0 || guardadas > 0);
    desenharPrevias(input);
    input._atualizarOcr?.();
  };
  input.addEventListener("change", () => {
    delete input._arquivosRascunho;
    atualizar();
    agendarRascunho(input.form, { imediato: true });
  });
  input.form?.addEventListener("reset", () => {
    delete input._arquivosRascunho;
    setTimeout(atualizar, 0);
  });
  input._atualizar = atualizar;
}

/** Revisão antes de salvar: miniaturas do que foi escolhido (ou já guardado), cada uma com Remover. */
async function desenharPrevias(input) {
  const caixa = input.closest(".botao-arquivo")?.nextElementSibling;
  if (!caixa?.classList.contains("previas")) return;
  for (const u of caixa._urls ?? []) URL.revokeObjectURL(u);
  caixa._urls = [];
  const itens = [];
  const novas = arquivosDoCampo(input);
  if (novas.length) {
    for (const [i, a] of novas.entries()) {
      const url = URL.createObjectURL(a);
      caixa._urls.push(url);
      itens.push({ src: url, remover: () => removerArquivo(input, i) });
    }
  } else if (input.dataset.fotos) {
    const refs = JSON.parse(input.dataset.fotos);
    for (const [i, ref] of refs.entries()) {
      const sha = /^anexo:([0-9a-f]{64})$/.exec(ref)?.[1];
      const a = sha ? await dados.lerAnexo(sha) : null;
      itens.push({
        src: a?.dados ?? "",
        remover: () => {
          refs.splice(i, 1);
          input.dataset.fotos = JSON.stringify(refs);
          input._atualizar?.();
        },
      });
    }
  }
  caixa.replaceChildren(
    ...itens.map((it, i) =>
      el(
        "figure",
        { class: "previa" },
        it.src ? el("img", { src: it.src, alt: `Foto ${i + 1}` }) : el("span", { class: "sub", texto: "foto enviada" }),
        el("button", {
          type: "button",
          class: "previa-remover",
          "aria-label": `Remover foto ${i + 1}`,
          texto: "✕",
          onclick: it.remover,
        }),
      ),
    ),
  );
}

function removerArquivo(input, indice) {
  input._arquivosRascunho = arquivosDoCampo(input).filter((_, i) => i !== indice);
  input.value = "";
  input._atualizar?.();
  agendarRascunho(input.form, { imediato: true });
}

// ---------- base da imobiliária: busca de imóvel (funciona sem internet) ----------

async function carregarBase() {
  const sessao = estado.sessao;
  if (!sessao?.usuarioId) return;
  const cache = await dados.lerConfig(chaveDoPerfil("baseImoveis", sessao));
  if (estado.sessao === sessao) estado.base = cache?.imoveis ?? [];
}

async function atualizarBase() {
  const sessao = estado.sessao;
  if (!sessao?.token) return;
  try {
    const r = await api.base(sessao.token);
    if (Array.isArray(r.imoveis)) {
      await dados.gravarConfig(chaveDoPerfil("baseImoveis", sessao), { em: r.atualizadoEm, imoveis: r.imoveis });
      if (estado.sessao === sessao) estado.base = r.imoveis;
    }
  } catch {
    /* sem rede: fica a base guardada */
  }
}

function ligarBuscaImovel(input) {
  const lista = $(`#${input.dataset.buscaImovel}`);
  const form = input.form;
  const fechar = () => {
    lista.hidden = true;
  };
  input.addEventListener("input", () => {
    if (form.imovelCodigo) form.imovelCodigo.value = "";
    if (form.visitaId?.value) {
      form.visitaId.value = "";
      mostrarVinculoVistoria("");
    }
    const achados = buscarImoveis(estado.base, input.value);
    lista.replaceChildren(
      ...achados.map((i) =>
        el(
          "li",
          {},
          el(
            "button",
            {
              type: "button",
              class: "sugestao",
              onclick: () => {
                input.value = `${i.codigo} · ${i.titulo}`;
                if (form.imovelCodigo) form.imovelCodigo.value = i.codigo;
                fechar();
                input.dispatchEvent(new Event("change", { bubbles: true }));
              },
            },
            el("strong", { texto: i.codigo }),
            el("span", { texto: ` ${i.titulo} · ${i.bairro}` }),
          ),
        ),
      ),
    );
    lista.hidden = !achados.length;
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fechar();
  });
  input.addEventListener("blur", () => setTimeout(fechar, 250));
}

// ---------- duplicidade: aviso antes de criar outro registro igual ----------

async function conferirDuplicidade(tipo) {
  const aviso = $(`#aviso-duplicidade-${tipo}`);
  const f = $(tipo === "captacao" ? "#form-captacao" : "#form-cliente");
  let corpo;
  let iguaisLocais;
  const meus = (await meusRegistros()).filter((r) => r.tipo === tipo && r.id !== estado.editando?.id);
  if (tipo === "captacao") {
    const endereco = f.endereco.value.trim();
    const bairro = f.bairro.value.trim();
    if (!endereco || !bairro) {
      aviso.hidden = true;
      return;
    }
    corpo = { tipo, endereco, bairro };
    iguaisLocais = meus.filter(
      (r) =>
        normalizarEndereco(r.conteudo.endereco) === normalizarEndereco(endereco) &&
        normalizarEndereco(r.conteudo.bairro) === normalizarEndereco(bairro),
    );
  } else {
    const telefone = normalizarTelefone(f.telefone.value);
    if (!telefone) {
      aviso.hidden = true;
      return;
    }
    corpo = { tipo, telefone };
    iguaisLocais = meus.filter((r) => r.conteudo.telefone === telefone);
  }
  let naPlataforma = 0;
  let ultimoEm = null;
  if (estado.sessao?.token && estado.online) {
    try {
      const r = await api.duplicidade(estado.sessao.token, corpo);
      naPlataforma = r.iguais ?? 0;
      ultimoEm = r.ultimoEm ?? null;
    } catch {
      /* sem rede: vale só o que está no aparelho */
    }
  }
  const total = Math.max(naPlataforma, 0) + iguaisLocais.filter((r) => r.situacao !== "sincronizado").length;
  if (!total) {
    aviso.hidden = true;
    return;
  }
  const oque = tipo === "captacao" ? "captação neste endereço" : "cliente com este telefone";
  aviso.textContent = `Atenção: já existe ${total} ${oque}${ultimoEm ? ` (última em ${dataHora(ultimoEm)})` : ""}. Confira antes de salvar outro.`;
  aviso.hidden = false;
}

// ---------- rascunho por usuário e formulário ----------

const CAMPOS_RASCUNHO = {
  "form-captacao": [
    "proprietarioNome",
    "proprietarioTelefone",
    "endereco",
    "bairro",
    "tipo",
    "finalidade",
    "valorPretendido",
    "quartos",
    "areaM2",
    "observacoes",
    "registrarPosicao",
    "autorizacaoProprietario",
    "fotos",
    "documentos",
  ],
  "form-cliente": ["nome", "telefone", "interesse", "consentimentoContato", "consentimentoGrupo", "documentos"],
  "form-vistoria": ["tipo", "imovelReferencia", "imovelCodigo", "visitaId", "acompanhanteNome", "registrarPosicao"],
};
const chaveRascunho = (id) => chaveDoUsuario(`rascunho:${id}`);
const timersRascunho = new Map();
const gravacoesRascunho = new Map();
const bytesRascunho = new WeakMap();

function empacotarArquivo(arquivo) {
  if (!bytesRascunho.has(arquivo))
    bytesRascunho.set(
      arquivo,
      arquivo.arrayBuffer().then((bytes) => ({ nome: arquivo.name, tipo: arquivo.type, bytes })),
    );
  return bytesRascunho.get(arquivo);
}

function restaurarArquivo(arquivo) {
  return arquivo instanceof Blob ? arquivo : new File([arquivo.bytes], arquivo.nome, { type: arquivo.tipo });
}

async function empacotarRascunho(d) {
  // O IndexedDB do WebKit pode cancelar a gravação de File. Guarde os bytes e remonte o arquivo ao abrir.
  const dados = { ...d };
  for (const nome of ["fotos", "documentos"])
    if (Array.isArray(d[nome])) dados[nome] = await Promise.all(d[nome].map(empacotarArquivo));
  if (Array.isArray(d.ambientes))
    dados.ambientes = await Promise.all(
      d.ambientes.map(async (a) => ({
        ...a,
        fotos: await Promise.all(a.fotos.map(empacotarArquivo)),
      })),
    );
  return dados;
}

function valorRascunho(campo) {
  if (campo.type === "file") return arquivosDoCampo(campo);
  if (campo.type === "checkbox") return campo.checked;
  return campo.value;
}

function campoAlterado(campo, valor) {
  if (campo.type === "file") return valor.length > 0;
  if (campo.type === "checkbox") return valor !== campo.defaultChecked;
  if (campo.tagName === "SELECT")
    return valor !== ([...campo.options].find((o) => o.defaultSelected) ?? campo.options[0])?.value;
  return !!valor.trim();
}

function lerFormularioRascunho(f) {
  const d = {};
  for (const n of CAMPOS_RASCUNHO[f.id]) d[n] = valorRascunho(f.elements[n]);
  let alterado = CAMPOS_RASCUNHO[f.id].some((n) => campoAlterado(f.elements[n], d[n]));
  if (f.id === "form-vistoria") {
    d.ambientes = [...f.querySelectorAll("fieldset.ambiente")].map((fs) => ({
      nome: fs.querySelector('[name="amb-nome"]').value,
      estado: fs.querySelector('[name="amb-estado"]').value,
      observacao: fs.querySelector('[name="amb-obs"]').value,
      fotos: arquivosDoCampo(fs.querySelector('[name="amb-fotos"]')),
    }));
    d.assinatura = imagemAssinatura();
    const primeiro = d.ambientes[0];
    alterado ||=
      !!d.assinatura ||
      d.ambientes.length !== 1 ||
      primeiro.nome !== "Sala" ||
      primeiro.estado !== "bom" ||
      !!primeiro.observacao.trim() ||
      primeiro.fotos.length > 0;
  }
  return alterado ? d : null;
}

function limparTimerRascunho(f) {
  clearTimeout(timersRascunho.get(f));
  timersRascunho.delete(f);
}

function persistirRascunho(f) {
  limparTimerRascunho(f);
  const chave = chaveRascunho(f.id);
  const d = lerFormularioRascunho(f);
  const anterior = gravacoesRascunho.get(chave) ?? Promise.resolve();
  const atual = anterior
    .catch(() => {})
    .then(async () => {
      if (d) await dados.gravarConfig(chave, { em: new Date().toISOString(), d: await empacotarRascunho(d) });
      else await dados.apagarConfig(chave);
    });
  gravacoesRascunho.set(chave, atual);
  const liberar = () => {
    if (gravacoesRascunho.get(chave) === atual) gravacoesRascunho.delete(chave);
  };
  void atual.then(liberar, liberar);
  return atual;
}

function relatarFalhaRascunho(e) {
  avisar(
    `Rascunho não gravado neste aparelho. Mantenha o app aberto e tente salvar novamente. ${e?.message ?? ""}`,
    "erro",
  );
}

function agendarRascunho(f, { imediato = false } = {}) {
  if (!meuId() || !CAMPOS_RASCUNHO[f?.id] || formularioEmCorrecao(f)) return;
  limparTimerRascunho(f);
  if (imediato) persistirRascunho(f).catch(relatarFalhaRascunho);
  else
    timersRascunho.set(
      f,
      setTimeout(() => persistirRascunho(f).catch(relatarFalhaRascunho), 350),
    );
}

function gravarRascunhosPendentes() {
  for (const f of timersRascunho.keys()) persistirRascunho(f);
  return Promise.all(gravacoesRascunho.values());
}

async function apagarRascunho(f) {
  limparTimerRascunho(f);
  const chave = chaveRascunho(f.id);
  await gravacoesRascunho.get(chave)?.catch(() => {});
  await dados.apagarConfig(chave);
  f.querySelector(".aviso-rascunho")?.remove();
}

function restaurarCampoRascunho(campo, valor) {
  if (campo.type === "file") {
    campo._arquivosRascunho = valor.map(restaurarArquivo);
    campo._atualizar?.();
  } else if (campo.type === "checkbox") campo.checked = valor;
  else campo.value = valor;
}

function mostrarVinculoVistoria(visitaId) {
  const vinc = $("#vinculo-vistoria");
  const visita = estado.visitas?.find((v) => v.id === visitaId);
  vinc.hidden = !visitaId;
  vinc.textContent = visita ? `Vinculada à visita de ${quandoVisita(visita)}.` : "Vinculada à visita da agenda.";
}

async function restaurarRascunho(f) {
  const usuario = meuId();
  if (!usuario) return;
  const r = await dados.lerConfig(chaveRascunho(f.id));
  if (meuId() !== usuario || !r?.d || lerFormularioRascunho(f)) return;
  for (const n of CAMPOS_RASCUNHO[f.id]) if (r.d[n] !== undefined) restaurarCampoRascunho(f.elements[n], r.d[n]);
  if (f.id === "form-vistoria") {
    mostrarVinculoVistoria(f.visitaId.value);
    if (Array.isArray(r.d.ambientes)) {
      $("#ambientes").replaceChildren();
      for (const a of r.d.ambientes) {
        const b = adicionarAmbiente(a.nome, { focar: false });
        b.querySelector('[name="amb-nome"]').value = a.nome;
        b.querySelector('[name="amb-estado"]').value = a.estado;
        b.querySelector('[name="amb-obs"]').value = a.observacao;
        restaurarCampoRascunho(b.querySelector('[name="amb-fotos"]'), a.fotos ?? []);
      }
    }
    if (r.d.assinatura) {
      f.querySelector("details").open = true;
      await restaurarAssinatura(r.d.assinatura);
    }
  }
  f.querySelector(".aviso-rascunho")?.remove();
  f.querySelector("h2").after(
    el(
      "p",
      { class: "aviso-faixa aviso-rascunho", role: "status" },
      `Rascunho de ${dataHora(r.em)} recuperado. `,
      el("button", {
        type: "button",
        class: "botao botao-pequeno",
        texto: "Descartar rascunho",
        onclick: async () => {
          await apagarRascunho(f);
          limparFormulario(f);
        },
      }),
    ),
  );
}

async function restaurarRascunhos() {
  for (const id of Object.keys(CAMPOS_RASCUNHO)) await restaurarRascunho($(`#${id}`));
}

function limparFormulario(f) {
  f.reset();
  if (f.id === "form-vistoria") {
    f.imovelCodigo.value = "";
    f.visitaId.value = "";
    mostrarVinculoVistoria("");
    $("#ambientes").replaceChildren();
    adicionarAmbiente("Sala", { focar: false });
    limparAssinatura();
  }
}

const formularioEmCorrecao = (f) => f?.id === `form-${estado.editando?.tipo}`;

// ---------- ficha em PDF e situação do aparelho ----------

async function abrirFicha(x, assinada = false) {
  if (!estado.sessao?.token) {
    avisar("Para abrir a ficha, entre com usuário e senha (a ficha vem da plataforma).", "alerta");
    return;
  }
  try {
    const r = await api.pedirFicha(estado.sessao.token, x.id, assinada);
    // O link vale 10 minutos e não leva dado pessoal. No app instalado, o PDF abre fora (leitor do aparelho).
    window.open(r.url, "_blank", "noopener");
  } catch (e) {
    avisar(`Não foi possível abrir a ficha: ${e.message}`, "erro");
  }
}

const ESTADOS_ASSINATURA = {
  enviado: "Aguardando assinatura",
  concluido: "Assinatura confirmada",
  cancelado: "Assinatura cancelada",
  recusado: "Assinatura recusada",
  expirado: "Prazo de assinatura expirado",
};

function camposCanalAssinatura() {
  const f = $("#form-assinatura-ficha");
  const email = f.canal.value === "email";
  $("#email-assinatura-ficha").hidden = !email;
  $("#telefone-assinatura-ficha").hidden = email;
  f.email.required = email;
  f.telefone.required = !email;
}

function exibirAssinaturaFicha(dados) {
  const f = $("#form-assinatura-ficha");
  const e = dados.envelope;
  const canais = dados.canais ?? {};
  for (const opt of f.canal.options) opt.disabled = !canais[opt.value];
  if (canais.email || canais.whatsapp) f.canal.value = canais.email ? "email" : "whatsapp";
  camposCanalAssinatura();
  const podeCriar = !["enviado", "concluido"].includes(e?.estado);
  f.hidden = !podeCriar || !dados.novosEnvelopes || !(canais.email || canais.whatsapp);
  $("#renovar-assinatura-ficha").hidden = e?.estado !== "enviado";
  $("#pdf-assinatura-ficha").hidden = e?.estado !== "concluido" || !e.pdfPronto;
  $("#convite-assinatura-ficha").hidden = !dados.link;
  $("#copiar-assinatura-ficha").hidden = !dados.link;
  $("#link-assinatura-ficha").value = dados.link ?? "";
  const partes = [];
  if (e) partes.push(`${ESTADOS_ASSINATURA[e.estado] ?? e.estado}. Código da ficha ${e.codigo}.`);
  if (e?.estado === "enviado") partes.push(`Disponível até ${dataHora(e.expiraEm)}.`);
  if (e?.estado === "concluido" && !e.pdfPronto) partes.push("O PDF final está em preparação.");
  if (podeCriar && f.hidden) partes.push("A assinatura ainda precisa de um canal de código configurado pela equipe.");
  if (dados.link) partes.push("Copie o link e compartilhe apenas com o signatário.");
  $("#assinatura-ficha-status").textContent = partes.join(" ");
}

async function abrirAssinaturaFicha(registro) {
  const sessao = estado.sessao;
  if (!sessao?.token || sessao.expirada) {
    avisar("Entre com seu usuário e senha para preparar a assinatura.", "alerta");
    return;
  }
  const d = $("#dialogo-assinatura-ficha");
  const f = $("#form-assinatura-ficha");
  const atual = { registro, sessao };
  estado.assinaturaFicha = atual;
  f.reset();
  exibirAssinaturaFicha({});
  $("#assinatura-ficha-status").textContent = "Consultando a assinatura…";
  d.showModal();
  try {
    const dados = await api.situacaoAssinaturaFicha(sessao.token, registro.id);
    if (estado.assinaturaFicha !== atual) return;
    f.nome.value = registro.conteudo.proprietarioNome || registro.conteudo.acompanhanteNome || "";
    exibirAssinaturaFicha(dados);
  } catch (e) {
    if (estado.assinaturaFicha === atual) $("#assinatura-ficha-status").textContent = e.message;
  }
}

async function prepararLinkFicha(entrada) {
  const atual = estado.assinaturaFicha;
  if (!atual || atual.sessao !== estado.sessao || atual.enviando) return;
  atual.enviando = true;
  const f = $("#form-assinatura-ficha");
  const preparar = f.querySelector('button[type="submit"]');
  preparar.disabled = true;
  $("#renovar-assinatura-ficha").disabled = true;
  $("#assinatura-ficha-status").textContent = "Preparando o link privado…";
  try {
    const dados = await api.prepararAssinaturaFicha(atual.sessao.token, atual.registro.id, entrada);
    if (estado.assinaturaFicha === atual) {
      f.reset();
      exibirAssinaturaFicha(dados);
    }
  } catch (e) {
    if (estado.assinaturaFicha === atual) $("#assinatura-ficha-status").textContent = e.message;
  } finally {
    atual.enviando = false;
    preparar.disabled = false;
    $("#renovar-assinatura-ficha").disabled = false;
  }
}

/** Conta ao gestor quantos registros estão parados neste aparelho (só números). */
async function informarAparelho() {
  if (!estado.sessao?.token || estado.sessao.expirada || !estado.online) return;
  try {
    const r = resumoFila(await meusRegistros());
    await api.informarAparelho(estado.sessao.token, {
      dispositivoId: await dados.idDispositivo(),
      versao: VERSAO,
      pendentes: r.pendentes,
      recusados: r.rejeitados,
      ultimoEnvio: estado.ultimaSinc ?? (await dados.lerConfig(chaveDoUsuario("ultimaSinc"))) ?? null,
    });
  } catch {
    /* informativo: falha não atrapalha o trabalho */
  }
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
const chaveDoPerfil = (base, sessao) => `${base}:${sessao?.usuarioId}:${sessao?.perfil}`;
async function meusRegistros() {
  return doUsuario(await dados.listarRegistros(), meuId());
}

async function atualizarPendencias() {
  const r = resumoFila(await meusRegistros());
  const { texto, emAberto } = statusFila(r);
  const selo = $("#status-pendencias");
  selo.textContent = texto;
  selo.className = `selo ${emAberto ? "selo-alerta" : "selo-ok"}`;
  const contador = $("#contador-pendentes");
  contador.textContent = String(emAberto);
  contador.hidden = emAberto === 0;
  return r;
}

// ---------- gravação local ----------

/** Grava no aparelho com as fotos à parte. Na correção de um recusado, o registro mantém o mesmo id. */
async function salvarLocal(tipo, conteudoBruto, rotulo, formulario) {
  const sessao = estado.sessao;
  if (!sessao?.usuarioId) throw new Error("Entre com seu usuário (ou PIN) antes de registrar.");
  const ed = estado.editando?.tipo === tipo ? estado.editando : null;
  const { conteudo, anexos } = await separarFotos(conteudoBruto);
  const registro = ed
    ? await novoRegistro(tipo, conteudo, new Date(ed.criadoEm), ed.mesmoId ? ed.id : undefined)
    : await novoRegistro(tipo, conteudo);
  if (estado.sessao !== sessao) throw new Error("A sessão mudou. Volte à sua conta antes de salvar.");
  const rascunho = formulario && !ed ? chaveRascunho(formulario.id) : undefined;
  if (rascunho) {
    limparTimerRascunho(formulario);
    await gravacoesRascunho.get(rascunho)?.catch(() => {});
  }
  try {
    await dados.guardarRegistro(
      { ...registro, rotulo, usuarioId: sessao.usuarioId, corrigidoEm: ed ? new Date().toISOString() : null },
      { anexos, substitui: ed && !ed.mesmoId ? ed.id : undefined, rascunho },
    );
  } catch (e) {
    if (rascunho) agendarRascunho(formulario);
    throw e;
  }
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
  if (estado.sincronizando || estado.trocandoConta) return;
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
    informarAparelho();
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
  $("#sinc-situacao").textContent =
    `${r.pendentes} para enviar e ${r.rejeitados} para corrigir. Último envio: ${dataHora(ultima)}. ${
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
            x.tipo === "vistoria" || x.tipo === "captacao"
              ? el("button", {
                  type: "button",
                  class: "botao botao-pequeno",
                  texto: "Ficha (PDF)",
                  onclick: () => abrirFicha(x),
                })
              : null,
            x.tipo === "vistoria" || x.tipo === "captacao"
              ? el("button", {
                  type: "button",
                  class: "botao botao-pequeno",
                  texto: "Assinatura",
                  onclick: () => abrirAssinaturaFicha(x),
                })
              : null,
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
  if (estado.editando) {
    avisar("Conclua ou cancele a correção aberta.", "alerta");
    return;
  }
  const alvo = $(`#form-${x.tipo}`);
  if (CAMPOS_RASCUNHO[alvo?.id] && timersRascunho.has(alvo)) await persistirRascunho(alvo);
  if (CAMPOS_RASCUNHO[alvo?.id]) {
    alvo.querySelector(".aviso-rascunho")?.remove();
    limparFormulario(alvo);
  }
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
    input._atualizar?.();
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
    fotosGuardadas(f.documentos, c.documentos);
  } else if (x.tipo === "cliente") {
    abrirAba("cadastro");
    abrirCadastro("cliente");
    const f = $("#form-cliente");
    f.nome.value = c.nome ?? "";
    f.telefone.value = c.telefone ?? "";
    f.interesse.value = c.interesse ?? "";
    f.consentimentoContato.checked = !!c.consentimentoContato;
    f.consentimentoGrupo.checked = !!c.consentimentoGrupo;
    fotosGuardadas(f.documentos, c.documentos);
  } else if (x.tipo === "vistoria") {
    abrirAba("vistoria");
    const f = $("#form-vistoria");
    f.tipo.value = c.tipo;
    f.imovelReferencia.value = c.imovelReferencia ?? "";
    f.acompanhanteNome.value = c.acompanhanteNome ?? "";
    f.imovelCodigo.value = c.imovelCodigo ?? "";
    f.visitaId.value = c.visitaId ?? "";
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
  } else if (x.tipo === "desfecho") {
    preencherDesfecho(c, x.rotulo);
  }
  avisar("Corrija o que a plataforma apontou e salve. As fotos guardadas continuam no registro.", "alerta", 10000);
}

function encerrarCorrecao() {
  estado.editando = null;
  $("#faixa-correcao").hidden = true;
  $("#aviso-assinatura-guardada").hidden = true;
  for (const i of document.querySelectorAll("input[type=file][data-fotos]")) {
    delete i.dataset.fotos;
    i._atualizar?.();
  }
}

/** Fotos do campo: as escolhidas agora ou, na correção, as que já estavam guardadas. */
async function fotosDoCampo(input, maximo = 6) {
  if (arquivosDoCampo(input).length) return lerFotos(input, maximo);
  return input.dataset.fotos ? JSON.parse(input.dataset.fotos) : [];
}

/** Evita duplo toque em Salvar e mantém o formulário preenchido se a gravação falhar. */
async function comTrava(form, listaErros, acao) {
  const botao = form.querySelector('button[type="submit"]');
  if (botao.disabled || estado.trocandoConta) return;
  const rotulo = botao.textContent;
  estado.gravacoes++;
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    await acao();
  } catch (e) {
    mostrarErros(listaErros, [
      `Não foi possível salvar: ${e.message} Os dados continuam no formulário; tente de novo.`,
    ]);
  } finally {
    estado.gravacoes--;
    botao.disabled = false;
    botao.textContent = rotulo;
  }
}

// ---------- rota e check-in ----------

async function fazerCheckin({ visitaId = null, imovelCodigo = null, referencia, observacao = "" }) {
  const sessao = estado.sessao;
  if (!sessao?.usuarioId || estado.checkinEmCurso || estado.trocandoConta) return false;
  estado.checkinEmCurso = true;
  try {
    return await registrarCheckin({ sessao, visitaId, imovelCodigo, referencia, observacao });
  } finally {
    estado.checkinEmCurso = false;
  }
}

async function registrarCheckin({ sessao, visitaId, imovelCodigo, referencia, observacao }) {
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
  if (estado.sessao !== sessao) return false;
  try {
    await salvarLocal("checkin", { visitaId, imovelCodigo, referencia, posicao, observacao }, referencia);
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
  const sessao = estado.sessao;
  if (!sessao?.usuarioId) return;
  const chave = chaveDoPerfil("agenda", sessao);
  let cache = await dados.lerConfig(chave);
  // O cache anterior era por usuário, sem perfil. Não o reutilizar com o perfil de corretor.
  let origem;
  try {
    if (!sessao.token) throw new Error("sem login de rede");
    const r = await api.agenda(sessao.token);
    if (!Array.isArray(r.visitas)) throw new Error("resposta da agenda inválida");
    cache = { visitas: r.visitas, em: new Date().toISOString() };
    await dados.gravarConfig(chave, cache);
    origem = `Agenda da plataforma, atualizada ${dataHora(cache.em)}.`;
  } catch (e) {
    origem = cache
      ? `Sem conexão: mostrando a agenda guardada em ${dataHora(cache.em)}.`
      : `Agenda indisponível: ${e.message}`;
  }
  if (estado.sessao !== sessao) return;
  const visitas = cache?.visitas;
  $("#agenda-origem").textContent = origem;
  estado.visitas = visitas ?? [];
  await desenharVisitas();
}

const quandoVisita = (v) =>
  v.inicio ? dataHora(v.inicio) : `${v.data ?? ""} ${v.periodo ? `(${v.periodo})` : ""}`.trim() || "Sem horário";
const referenciaVisita = (v) => [v.imovelCodigo ?? v.protocolo, v.imovelTitulo].filter(Boolean).join(" · ");

/** Ações da visita, na ordem do trabalho: rota → check-in → vistoria → desfecho. */
function acoesVisita(v, etapas) {
  const rota = linkRota(v);
  const concluida = (r) => !!r && r.situacao !== "rejeitado";
  const destaque = !concluida(etapas.checkin) ? "checkin" : !concluida(etapas.vistoria) ? "vistoria" : "desfecho";
  const classe = (tipo) =>
    `botao botao-pequeno${destaque === tipo && !concluida(etapas[tipo]) ? " botao-primario" : ""}`;
  return el(
    "div",
    { class: "acoes-visita" },
    rota
      ? el("a", { class: "botao botao-pequeno", href: rota, target: "_blank", rel: "noopener", texto: "🧭 Rota" })
      : null,
    el("button", {
      type: "button",
      class: classe("checkin"),
      texto: "Check-in",
      disabled: concluida(etapas.checkin) ? "" : null,
      onclick: async () => {
        if (
          await fazerCheckin({
            visitaId: v.id,
            imovelCodigo: v.imovelCodigo,
            referencia: v.imovelCodigo ?? v.protocolo,
          })
        )
          await desenharVisitas();
      },
    }),
    el("button", {
      type: "button",
      class: classe("vistoria"),
      texto: "Vistoria",
      onclick: () => vistoriaDaVisita(v),
    }),
    el("button", { type: "button", class: classe("desfecho"), texto: "Desfecho", onclick: () => abrirDesfecho(v) }),
  );
}

function etapasTexto(etapas) {
  const partes = [];
  if (etapas.checkin) partes.push(`✓ Check-in ${dataHora(etapas.checkin.criadoEm)}`);
  if (etapas.vistoria) partes.push("✓ Vistoria");
  if (etapas.desfecho) partes.push(`✓ ${RESULTADOS_DESFECHO[etapas.desfecho.conteudo.resultado] ?? "Desfecho"}`);
  return partes.join(" · ");
}

async function desenharVisitas() {
  const lista = $("#lista-visitas");
  const sessao = estado.sessao;
  const visitas = estado.visitas ?? [];
  $("#agenda-vazia").hidden = visitas.length > 0;
  if (!visitas.length) {
    lista.replaceChildren();
    $("#detalhe-visita").hidden = true;
    return;
  }
  const meus = await meusRegistros();
  if (estado.sessao !== sessao || visitas !== estado.visitas) return;
  lista.replaceChildren(
    ...visitas.map((v, indice) => {
      const etapas = etapasVisita(v.id, meus);
      const feito = etapasTexto(etapas);
      return el(
        "li",
        {
          class: `cartao-visita${estado.visitaSel === v.id ? " selecionada" : ""}`,
          "data-visita": v.id,
          onclick: (ev) => {
            if (ev.target.closest("button, a")) return;
            estado.visitaSel = v.id;
            desenharVisitas();
          },
        },
        indice === 0 ? el("span", { class: "sub", texto: "Próxima visita" }) : null,
        el("strong", { texto: `${quandoVisita(v)} · ${v.imovelTitulo ?? referenciaVisita(v)}` }),
        el("span", {
          class: "sub",
          texto: [v.bairro, v.imovelCodigo, v.clientePrimeiroNome && `Cliente: ${v.clientePrimeiroNome}`]
            .filter(Boolean)
            .join(" · "),
        }),
        feito ? el("span", { class: "etapas", texto: feito }) : null,
        acoesVisita(v, etapas),
      );
    }),
  );
  desenharDetalheVisita(visitas.find((v) => v.id === estado.visitaSel) ?? visitas[0], meus);
}

/** Tela larga deitada: a visita escolhida fica aberta ao lado, com o histórico e o próximo passo. */
function desenharDetalheVisita(v, meus) {
  const caixa = $("#detalhe-visita");
  if (!v) {
    caixa.hidden = true;
    return;
  }
  caixa.hidden = false;
  const historico = meus
    .filter((r) => r.conteudo?.visitaId === v.id)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  const ultimoDesfecho = historico.find((r) => r.tipo === "desfecho");
  // Filtra os itens vazios (null viraria o texto "null" na tela).
  const partes = [
    el("h3", { texto: v.imovelTitulo ?? referenciaVisita(v) }),
    el("p", { class: "sub", texto: `${quandoVisita(v)} · ${[v.bairro, v.imovelCodigo].filter(Boolean).join(" · ")}` }),
    v.clientePrimeiroNome ? el("p", { texto: `Cliente: ${v.clientePrimeiroNome}` }) : null,
    ultimoDesfecho?.conteudo.proximoPasso
      ? el("p", { class: "aviso-faixa", texto: `Próximo passo: ${ultimoDesfecho.conteudo.proximoPasso}` })
      : null,
    acoesVisita(v, etapasVisita(v.id, meus)),
    el("h4", { texto: "Nesta visita" }),
    el(
      "ul",
      { class: "lista" },
      ...(historico.length
        ? historico.map((r) =>
            el(
              "li",
              {},
              el("strong", {
                texto: `${dataHora(r.criadoEm)} · ${
                  r.tipo === "desfecho"
                    ? (RESULTADOS_DESFECHO[r.conteudo.resultado] ?? "Desfecho")
                    : ROTULO_TIPO[r.tipo].replace(/s$/, "")
                }`,
              }),
              el("span", {
                class: "sub",
                texto: ` ${r.situacao === "sincronizado" ? "enviado" : r.situacao === "rejeitado" ? "recusado" : "na fila"}`,
              }),
            ),
          )
        : [el("li", { class: "sub", texto: "Nada registrado ainda." })]),
    ),
  ];
  caixa.replaceChildren(...partes.filter(Boolean));
}

/** Vistoria a partir da visita: já vinculada ao imóvel e à visita. */
function vistoriaDaVisita(v) {
  abrirAba("vistoria");
  const f = $("#form-vistoria");
  if (f.visitaId.value === v.id) return;
  if (formularioEmCorrecao(f) || lerFormularioRascunho(f)) {
    avisar("Conclua ou descarte a vistoria aberta antes de iniciar outra visita.", "alerta");
    return;
  }
  f.imovelReferencia.value = referenciaVisita(v);
  f.imovelCodigo.value = v.imovelCodigo ?? "";
  f.visitaId.value = v.id;
  mostrarVinculoVistoria(v.id);
  agendarRascunho(f, { imediato: true });
}

// ---------- desfecho da visita ----------

function abrirDesfecho(v) {
  if (estado.editando?.tipo === "desfecho") return;
  preencherDesfecho(
    { visitaId: v.id, referencia: v.imovelCodigo ?? v.protocolo },
    `${quandoVisita(v)} · ${v.imovelTitulo ?? referenciaVisita(v)}`,
  );
}

function preencherDesfecho(conteudo, titulo) {
  const d = $("#dialogo-desfecho");
  const f = $("#form-desfecho");
  f.reset();
  for (const n of ["visitaId", "referencia", "resultado", "proximoPasso", "novaData", "observacao"])
    if (conteudo[n] != null) f.elements[n].value = conteudo[n];
  $("#desfecho-imovel").textContent = titulo;
  $("#bloco-nova-data").hidden = f.resultado.value !== "reagendar";
  mostrarErros($("#erros-desfecho"), []);
  if (typeof d.showModal === "function") d.showModal();
  else d.setAttribute("open", "");
}

function fecharDesfecho() {
  const d = $("#dialogo-desfecho");
  if (typeof d.close === "function") d.close();
  else d.removeAttribute("open");
  if (estado.editando?.tipo === "desfecho") encerrarCorrecao();
}

async function salvarDesfecho(ev) {
  ev.preventDefault();
  const f = ev.currentTarget;
  const erros = $("#erros-desfecho");
  await comTrava(f, erros, async () => {
    const conteudo = {
      visitaId: f.visitaId.value || null,
      referencia: f.referencia.value.trim(),
      resultado: f.resultado.value,
      proximoPasso: f.proximoPasso.value.trim(),
      novaData: f.resultado.value === "reagendar" ? f.novaData.value || null : null,
      observacao: f.observacao.value.trim(),
    };
    const problemas = validarDesfecho(conteudo);
    if (problemas.length) {
      mostrarErros(erros, ["Falta preencher:", ...problemas]);
      return;
    }
    await salvarLocal("desfecho", conteudo, `${RESULTADOS_DESFECHO[conteudo.resultado]} · ${conteudo.referencia}`);
    fecharDesfecho();
    avisar(
      conteudo.resultado === "reagendar"
        ? "Desfecho salvo. O pedido de reagendamento vai para a plataforma no próximo envio."
        : "Desfecho salvo. Ele vai para a plataforma no próximo envio.",
    );
    await desenharVisitas();
  });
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
    el("div", { class: "previas" }),
    el("button", {
      type: "button",
      class: "botao botao-pequeno botao-texto",
      texto: "Remover ambiente",
      onclick: (ev) => {
        ev.currentTarget.closest("fieldset").remove();
        agendarRascunho($("#form-vistoria"));
      },
    }),
  );
  $("#ambientes").append(bloco);
  ligarBotaoFotos(fotos);
  if (!nome && focar) bloco.querySelector('[name="amb-nome"]').focus();
  return bloco;
}

function imagemAssinatura() {
  const c = $("#assinatura");
  return c.dataset.vazia === "1" ? null : c.toDataURL("image/png");
}

function limparAssinatura() {
  const c = $("#assinatura");
  c.getContext("2d").clearRect(0, 0, c.width, c.height);
  c.dataset.vazia = "1";
}

async function restaurarAssinatura(src) {
  const imagem = new Image();
  imagem.src = src;
  await imagem.decode();
  const c = $("#assinatura");
  c.getContext("2d").drawImage(imagem, 0, 0);
  c.dataset.vazia = "0";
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
    if (desenhando) agendarRascunho($("#form-vistoria"), { imediato: true });
    desenhando = false;
  };
  c.addEventListener("pointerup", parar);
  c.addEventListener("pointercancel", parar);
  $("#botao-limpar-assinatura").addEventListener("click", () => {
    limparAssinatura();
    agendarRascunho($("#form-vistoria"), { imediato: true });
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
    const assinaturaNova = imagemAssinatura();
    const conteudo = {
      tipo: f.tipo.value,
      imovelReferencia: f.imovelReferencia.value.trim(),
      // v5.7: imóvel escolhido na base e visita de origem (vazios = null).
      imovelCodigo: f.imovelCodigo.value || null,
      visitaId: f.visitaId.value || null,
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
    const { corrigido } = await salvarLocal("vistoria", conteudo, conteudo.imovelReferencia, f);
    mostrarErros(erros, []);
    if (!corrigido) f.querySelector(".aviso-rascunho")?.remove();
    limparFormulario(f);
    if (corrigido) await restaurarRascunho(f);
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
      const documentos = await fotosDoCampo(f.documentos, 10);
      if (documentos.length) conteudo.documentos = documentos;
      conteudo.posicao = await posicaoDoFormulario(f);
    } catch (e) {
      mostrarErros(erros, [`${e.message} Desmarque "Registrar a posição" para salvar sem GPS.`]);
      return;
    }
    const { corrigido } = await salvarLocal("captacao", conteudo, `${conteudo.endereco} · ${conteudo.bairro}`, f);
    mostrarErros(erros, []);
    if (!corrigido) f.querySelector(".aviso-rascunho")?.remove();
    limparFormulario(f);
    if (corrigido) await restaurarRascunho(f);
    $("#aviso-duplicidade-captacao").hidden = true;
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
    try {
      const documentos = await fotosDoCampo(f.documentos, 10);
      if (documentos.length) conteudo.documentos = documentos;
    } catch (e) {
      mostrarErros(erros, [e.message]);
      return;
    }
    const { corrigido } = await salvarLocal("cliente", conteudo, conteudo.nome.split(/\s+/)[0], f);
    mostrarErros(erros, []);
    if (!corrigido) f.querySelector(".aviso-rascunho")?.remove();
    limparFormulario(f);
    if (corrigido) await restaurarRascunho(f);
    $("#aviso-duplicidade-cliente").hidden = true;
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
      el("p", {
        class: "sub",
        texto: `${autores} pessoa(s) da equipe registraram no período. Fotos recebidas: ${r.fotos ?? 0}.`,
      }),
    );
    const aparelhos = r.aparelhos ?? [];
    $("#lista-aparelhos").replaceChildren(
      ...(aparelhos.length
        ? aparelhos.map((a) =>
            el(
              "li",
              {},
              el("strong", {
                texto: `${a.autorNome ?? "Usuário"} · ${a.pendentes} na fila · ${a.recusados} recusado(s)`,
              }),
              el("span", {
                class: "sub",
                texto: ` Último contato ${dataHora(a.contatoEm)} · último envio ${dataHora(a.ultimoEnvio)} · app ${a.versao}`,
              }),
            ),
          )
        : [el("li", { class: "sub", texto: "Nenhum aparelho com registro parado." })]),
    );
  } catch (e) {
    alvo.replaceChildren(el("p", { class: "erro", texto: `Não foi possível carregar: ${e.message}` }));
  }
}

// ---------- início ----------

function podeTrocarConta() {
  if (estado.trocandoConta || estado.checkinEmCurso || estado.sincronizando || estado.gravacoes) {
    avisar("Aguarde a operação em andamento antes de trocar de conta ou perfil.", "alerta");
    return false;
  }
  return true;
}

async function sairDaConta() {
  fecharConta();
  const r = await atualizarPendencias();
  if (
    r.pendentes &&
    !confirm(
      `Há ${r.pendentes} registro(s) pendentes. Eles ficam no aparelho e serão enviados quando você entrar de novo. Sair?`,
    )
  )
    return;
  try {
    await gravarRascunhosPendentes();
  } catch (e) {
    relatarFalhaRascunho(e);
    return;
  }
  encerrarCorrecao();
  await dados.apagarConfig("sessao");
  // Aparelho compartilhado: o que estava na tela (formulários, agenda, prévias) não fica para o próximo.
  for (const id of [...Object.keys(CAMPOS_RASCUNHO), "form-checkin-livre"]) limparFormulario($(`#${id}`));
  for (const n of document.querySelectorAll(".aviso-rascunho")) n.remove();
  for (const id of ["#aviso-duplicidade-captacao", "#aviso-duplicidade-cliente", "#vinculo-vistoria"])
    $(id).hidden = true;
  for (const lista of document.querySelectorAll(".sugestoes")) {
    lista.replaceChildren();
    lista.hidden = true;
  }
  $("#lista-visitas").replaceChildren();
  $("#detalhe-visita").hidden = true;
  estado.visitas = [];
  estado.base = [];
  estado.ultimaSinc = null;
  estado.precisaRetentar = false;
  estado.visitaSel = null;
  estado.sessao = null;
  abrirAba("rota");
  await mostrarTelas();
}

async function iniciar() {
  $("#versao-app").textContent = VERSAO;
  for (const b of document.querySelectorAll("#abas .aba")) b.addEventListener("click", () => abrirAba(b.dataset.aba));
  for (const b of document.querySelectorAll("[data-cadastro]"))
    b.addEventListener("click", () => abrirCadastro(b.dataset.cadastro));
  for (const b of document.querySelectorAll("#chips-ambiente [data-ambiente]"))
    b.addEventListener("click", () => {
      adicionarAmbiente(b.dataset.ambiente);
      agendarRascunho($("#form-vistoria"));
    });
  for (const i of document.querySelectorAll('.botao-arquivo input[type="file"]')) ligarBotaoFotos(i);
  for (const id of ["form-captacao", "form-cliente"]) {
    const form = $(`#${id}`);
    ligarLeituraDocumento(form, () => arquivosDoCampo(form.documentos));
  }
  $("#status-pendencias").addEventListener("click", async () => {
    abrirAba("sincronizacao");
    if ((await atualizarPendencias()).rejeitados) $("#titulo-recusados").focus();
  });
  $("#atalho-captacao").addEventListener("click", () => {
    abrirAba("cadastro");
    abrirCadastro("captacao");
  });
  $("#atalho-cliente").addEventListener("click", () => {
    abrirAba("cadastro");
    abrirCadastro("cliente");
  });
  $("#botao-conta").addEventListener("click", abrirConta);
  $("#botao-fechar-conta").addEventListener("click", fecharConta);
  $("#dialogo-conta").addEventListener("click", (ev) => {
    // Toque fora do quadro fecha.
    if (ev.target === ev.currentTarget) fecharConta();
  });

  $("#fechar-assinatura-ficha").addEventListener("click", () => $("#dialogo-assinatura-ficha").close());
  $("#dialogo-assinatura-ficha").addEventListener("close", () => {
    estado.assinaturaFicha = null;
    $("#form-assinatura-ficha").reset();
    $("#link-assinatura-ficha").value = "";
  });
  $("#canal-assinatura-ficha").addEventListener("change", camposCanalAssinatura);
  $("#form-assinatura-ficha").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget;
    const canal = f.canal.value;
    const base = { canal, nome: f.nome.value.trim(), cpf: f.cpf.value.trim() };
    prepararLinkFicha(canal === "email" ? { ...base, email: f.email.value } : { ...base, telefone: f.telefone.value });
  });
  $("#renovar-assinatura-ficha").addEventListener("click", () => {
    if (confirm("Gerar um novo link invalida o anterior. Continuar?")) prepararLinkFicha({ canal: "renovar" });
  });
  $("#copiar-assinatura-ficha").addEventListener("click", async () => {
    const campo = $("#link-assinatura-ficha");
    try {
      await navigator.clipboard.writeText(campo.value);
      $("#assinatura-ficha-status").textContent = "Link privado copiado.";
    } catch {
      campo.select();
      $("#assinatura-ficha-status").textContent = "Selecione o link e use a opção Copiar do aparelho.";
    }
  });
  $("#pdf-assinatura-ficha").addEventListener("click", () => {
    if (estado.assinaturaFicha) abrirFicha(estado.assinaturaFicha.registro, true);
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
    const seletor = ev.currentTarget;
    const novo = seletor.value;
    if (!podeTrocarConta()) {
      seletor.value = estado.sessao.perfil;
      return;
    }
    estado.trocandoConta = true;
    seletor.disabled = true;
    try {
      const r = await api.mudarPerfil(estado.sessao.token, novo);
      await aplicarLogin(r);
      estado.visitas = [];
      estado.visitaSel = null;
      estado.base = [];
      montarCabecalho();
      await desenharVisitas();
      await carregarBase();
      await desenharAgenda();
      atualizarBase();
      avisar(`Perfil ativo: ${ROTULO_PERFIL[novo] ?? novo}.`);
    } catch (e) {
      seletor.value = estado.sessao.perfil;
      avisar(`Não foi possível trocar o perfil: ${e.message}`, "erro");
    } finally {
      estado.trocandoConta = false;
      seletor.disabled = estado.sessao.perfis.length < 2;
    }
  });

  $("#botao-sair").addEventListener("click", async () => {
    if (!podeTrocarConta()) return;
    estado.trocandoConta = true;
    try {
      await sairDaConta();
    } catch (e) {
      avisar(`Não foi possível sair: ${e.message}`, "erro");
    } finally {
      estado.trocandoConta = false;
    }
  });

  $("#botao-sincronizar").addEventListener("click", () => sincronizarAgora());
  // v5.7: busca na base, rascunho, duplicidade e desfecho.
  for (const i of document.querySelectorAll("[data-busca-imovel]")) ligarBuscaImovel(i);
  for (const id of Object.keys(CAMPOS_RASCUNHO)) {
    const f = $(`#${id}`);
    f.addEventListener("input", () => agendarRascunho(f));
    f.addEventListener("change", (ev) => {
      if (ev.target.type !== "file") agendarRascunho(f);
    });
  }
  for (const n of ["endereco", "bairro"])
    $("#form-captacao")[n].addEventListener("change", () => conferirDuplicidade("captacao"));
  $("#form-cliente").telefone.addEventListener("change", () => conferirDuplicidade("cliente"));
  $("#form-desfecho").addEventListener("submit", salvarDesfecho);
  $("#form-desfecho").resultado.addEventListener("change", (ev) => {
    $("#bloco-nova-data").hidden = ev.currentTarget.value !== "reagendar";
  });
  $("#botao-fechar-desfecho").addEventListener("click", fecharDesfecho);
  $("#dialogo-desfecho").addEventListener("close", () => {
    if (estado.editando?.tipo === "desfecho") encerrarCorrecao();
  });
  $("#dialogo-desfecho").addEventListener("click", (ev) => {
    if (ev.target === ev.currentTarget) fecharDesfecho();
  });
  $("#botao-cancelar-correcao").addEventListener("click", async () => {
    const f = $(`#form-${estado.editando?.tipo}`);
    encerrarCorrecao();
    if (CAMPOS_RASCUNHO[f?.id]) {
      limparFormulario(f);
      await restaurarRascunho(f);
    }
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
    if (
      await fazerCheckin({
        imovelCodigo: f.imovelCodigo.value || null,
        referencia,
        observacao: f.observacao.value.trim(),
      })
    ) {
      f.reset();
      f.imovelCodigo.value = "";
      $("#bloco-checkin-livre").open = false;
    }
  });
  $("#form-vistoria").addEventListener("submit", salvarVistoria);
  $("#form-captacao").addEventListener("submit", salvarCaptacao);
  $("#form-cliente").addEventListener("submit", salvarCliente);
  $("#form-simulador").addEventListener("submit", simularNaTela);
  adicionarAmbiente("Sala");
  prepararAssinatura();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) gravarRascunhosPendentes().catch(relatarFalhaRascunho);
  });
  window.addEventListener("pagehide", () => gravarRascunhosPendentes().catch(relatarFalhaRascunho));

  // Volta da internet: confere a plataforma e tenta enviar o que está na fila, sem perguntar.
  window.addEventListener("online", async () => {
    if (await conferirConexao()) envioAutomatico();
  });
  window.addEventListener("offline", conferirConexao);
  setInterval(async () => {
    const estavaOnline = estado.online;
    if ((await conferirConexao()) && !estavaOnline) envioAutomatico();
  }, 60_000);
  setInterval(() => {
    if (estado.precisaRetentar && navigator.onLine) envioAutomatico();
  }, 180_000);

  await dados.pedirArmazenamentoPersistente();
  // Versões até 5.5.0 guardavam a agenda numa chave comum a todos do aparelho: apaga.
  await dados.apagarConfig("agenda");
  await dados.apagarConfig("agendaEm");
  await dados.apagarConfig("baseImoveis");
  estado.sessao = await carregarSessao();
  await mostrarTelas();
  await conferirConexao();
}

iniciar().catch((e) => avisar(`Erro ao abrir o app: ${e.message}`, "erro"));
