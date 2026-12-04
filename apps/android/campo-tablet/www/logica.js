// Regras puras do app de campo (sem DOM, sem rede): testadas em test/logica.test.js.

export const TIPOS_REGISTRO = ["checkin", "captacao", "cliente", "vistoria", "desfecho"];
export const ROTULO_TIPO = {
  checkin: "Check-ins",
  captacao: "Captações",
  cliente: "Clientes",
  vistoria: "Vistorias",
  desfecho: "Desfechos",
};

// ---------- busca na base da imobiliária (v5.7) ----------

/** Texto comparável: sem acento, minúsculo, só letras e números. */
export const normalizarBusca = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** Imóveis da base que batem com o termo (código, título ou bairro). Código exato vem primeiro. */
export function buscarImoveis(lista, termo, maximo = 8) {
  const t = normalizarBusca(termo);
  if (t.length < 2) return [];
  const partes = t.split(" ");
  const pontuados = [];
  for (const i of lista ?? []) {
    const codigo = normalizarBusca(i.codigo);
    const texto = `${codigo} ${normalizarBusca(i.titulo)} ${normalizarBusca(i.bairro)}`;
    if (!partes.every((p) => texto.includes(p))) continue;
    const nota = codigo === t ? 0 : codigo.startsWith(t) ? 1 : 2;
    pontuados.push({ i, nota });
  }
  return pontuados
    .sort((a, b) => a.nota - b.nota || a.i.codigo.localeCompare(b.i.codigo))
    .slice(0, maximo)
    .map((x) => x.i);
}

/** Endereço comparável (igual ao da API): "R. das Flores nº 120" = "Rua das Flores, 120". */
export function normalizarEndereco(t) {
  return String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\b(rua|r|avenida|av|travessa|tv|alameda|al|estrada|rodovia|rod)\b\.?/g, "")
    .replace(/\b(n|no|numero|nº)\b\.?/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// ---------- fluxo da visita (v5.7) ----------

export const RESULTADOS_DESFECHO = {
  realizada: "Visita realizada",
  proposta: "Cliente vai fazer proposta",
  reagendar: "Reagendar",
  cliente_faltou: "Cliente não compareceu",
  sem_interesse: "Cliente sem interesse",
};

export function validarDesfecho(d) {
  const erros = [];
  if (!RESULTADOS_DESFECHO[d.resultado]) erros.push("Escolha o que aconteceu na visita.");
  if (d.resultado === "reagendar" && !/^\d{4}-\d{2}-\d{2}$/.test(d.novaData ?? "")) erros.push("Nova data da visita.");
  if (!d.referencia?.trim()) erros.push("Imóvel da visita.");
  return erros;
}

/** Link de rota no mapa pelo imóvel (título, bairro e cidade; nunca dado do cliente). */
export function linkRota(v) {
  const alvo = [v.imovelTitulo, v.bairro, v.cidade].filter(Boolean).join(", ") || v.imovelCodigo || "";
  return alvo ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(alvo)}` : null;
}

/** Em que pé está a visita, pelos registros do próprio aparelho. */
export function etapasVisita(visitaId, registros) {
  const daVisita = (registros ?? []).filter((r) => r.conteudo?.visitaId === visitaId);
  const ultimo = (tipo) =>
    daVisita.filter((r) => r.tipo === tipo).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))[0] ?? null;
  return { checkin: ultimo("checkin"), vistoria: ultimo("vistoria"), desfecho: ultimo("desfecho") };
}

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatarMoeda = (v) => moeda.format(Number.isFinite(v) ? v : 0);

/** Lê número digitado em pt-BR ("1.234,56", "450000", "8,5"). Vazio ou inválido vira null. */
export function paraNumero(texto) {
  if (texto === null || texto === undefined) return null;
  let t = String(texto)
    .trim()
    .replace(/[R$\s%]/g, "");
  if (!t) return null;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** Telefone só com dígitos, com DDD (10 a 13 dígitos). */
export function normalizarTelefone(texto) {
  const d = String(texto ?? "").replace(/\D/g, "");
  return d.length >= 10 && d.length <= 13 ? d : null;
}

/**
 * Simulação SAC ou PRICE. A taxa e a entrada vêm sempre do usuário: o app não inventa taxa nem entrada.
 * Retorna { erros } quando não dá para simular.
 */
export function simular({ valorImovel, entrada, taxaAnualPct, prazoMeses, sistema }) {
  const erros = [];
  if (!(valorImovel > 0)) erros.push("Informe o valor do imóvel.");
  if (entrada === null || entrada === undefined || !(entrada >= 0)) erros.push("Informe a entrada (pode ser R$ 0).");
  if (valorImovel > 0 && entrada >= valorImovel) erros.push("A entrada precisa ser menor que o valor do imóvel.");
  if (!(taxaAnualPct > 0 && taxaAnualPct < 50)) erros.push("Informe a taxa de juros anual do banco (ex.: 10,5).");
  if (!(Number.isInteger(prazoMeses) && prazoMeses >= 12 && prazoMeses <= 420))
    erros.push("Prazo entre 12 e 420 meses.");
  if (sistema !== "SAC" && sistema !== "PRICE") erros.push("Escolha SAC ou PRICE.");
  if (erros.length) return { erros };

  const financiado = valorImovel - entrada;
  const i = (1 + taxaAnualPct / 100) ** (1 / 12) - 1;
  const n = prazoMeses;
  let primeira;
  let ultima;
  let total;
  if (sistema === "SAC") {
    const amort = financiado / n;
    primeira = amort + financiado * i;
    ultima = amort + amort * i;
    total = financiado + (i * amort * n * (n + 1)) / 2;
  } else {
    const pmt = (financiado * i) / (1 - (1 + i) ** -n);
    primeira = pmt;
    ultima = pmt;
    total = pmt * n;
  }
  const avisos = [];
  const pctEntrada = entrada / valorImovel;
  if (pctEntrada < 0.2)
    avisos.push(
      `Entrada de ${(pctEntrada * 100).toFixed(1).replace(".", ",")}% do valor. Muitas linhas exigem entrada mínima (em geral 20% no SBPE); confirme a regra do banco.`,
    );
  avisos.push("Simulação sem seguros (MIP/DFI) e taxas de administração. O valor final é o do banco.");
  return {
    erros: [],
    financiado,
    taxaMensalPct: i * 100,
    primeiraParcela: primeira,
    ultimaParcela: ultima,
    totalPago: total,
    totalJuros: total - financiado,
    avisos,
  };
}

/** Validações dos formulários: devolve a lista de problemas (vazia = pode salvar). */
export function validarCaptacao(d) {
  const erros = [];
  if (!d.proprietarioNome?.trim()) erros.push("Nome do proprietário.");
  if (!normalizarTelefone(d.proprietarioTelefone)) erros.push("Telefone do proprietário com DDD.");
  if (!d.endereco?.trim()) erros.push("Endereço do imóvel.");
  if (!d.bairro?.trim()) erros.push("Bairro.");
  if (!d.tipo) erros.push("Tipo do imóvel.");
  if (!d.finalidade) erros.push("Finalidade (venda ou aluguel).");
  if (d.autorizacaoProprietario !== true) erros.push("Autorização do proprietário para o cadastro e o contato.");
  erros.push(...problemasNumeros(d));
  return erros;
}

/** Faixas dos números da captação (as mesmas da API): nada negativo, quartos inteiros. */
export function problemasNumeros(d) {
  const erros = [];
  const v = d.valorPretendido;
  if (v !== null && v !== undefined && !(Number.isFinite(v) && v >= 0 && v <= 1_000_000_000))
    erros.push("Valor pretendido: use um valor de R$ 0 a R$ 1 bilhão.");
  const q = d.quartos;
  if (q !== null && q !== undefined && !(Number.isInteger(q) && q >= 0 && q <= 50))
    erros.push("Quartos: número inteiro de 0 a 50.");
  const a = d.areaM2;
  if (a !== null && a !== undefined && !(Number.isFinite(a) && a > 0 && a <= 10_000_000))
    erros.push("Área: maior que zero.");
  return erros;
}

export function validarCliente(d) {
  const erros = [];
  if (!d.nome?.trim()) erros.push("Nome do cliente.");
  if (!normalizarTelefone(d.telefone)) erros.push("Telefone com DDD.");
  if (d.consentimentoContato !== true) erros.push("Consentimento do cliente para ser contatado.");
  return erros;
}

export function validarVistoria(d) {
  const erros = [];
  if (!d.imovelReferencia?.trim()) erros.push("Código ou endereço do imóvel.");
  if (!d.ambientes?.length) erros.push("Pelo menos um ambiente.");
  for (const [k, a] of (d.ambientes ?? []).entries()) if (!a.nome?.trim()) erros.push(`Nome do ambiente ${k + 1}.`);
  return erros;
}

/** Leitura do GPS do aparelho para o check-in. Sem posição real, não há check-in. */
export function avaliarPosicao(p) {
  if (!p || !Number.isFinite(p.latitude) || !Number.isFinite(p.longitude) || !Number.isFinite(p.precisaoMetros))
    return { valida: false, aviso: "Sem posição do GPS." };
  if (p.precisaoMetros > 100)
    return {
      valida: true,
      aviso: `Precisão baixa (±${Math.round(p.precisaoMetros)} m). Se puder, vá para área aberta e tente de novo.`,
    };
  return { valida: true, aviso: null };
}

export function mensagemErroGps(codigo) {
  if (codigo === 1)
    return "Permissão de localização negada. Libere em Configurações > Apps > Casa Nova Campo > Permissões.";
  if (codigo === 2) return "GPS sem sinal ou desligado. Ative a localização do aparelho e tente de novo.";
  if (codigo === 3) return "O GPS demorou para responder. Tente de novo em área aberta.";
  return "Não foi possível ler o GPS.";
}

/** Contadores da tela de sincronização, calculados dos registros guardados no tablet. */
export function resumoFila(registros) {
  const porTipo = Object.fromEntries(TIPOS_REGISTRO.map((t) => [t, { pendente: 0, sincronizado: 0, rejeitado: 0 }]));
  for (const r of registros) {
    const linha = porTipo[r.tipo];
    if (linha && linha[r.situacao] !== undefined) linha[r.situacao]++;
  }
  const pendentes = registros.filter((r) => r.situacao === "pendente").length;
  const rejeitados = registros.filter((r) => r.situacao === "rejeitado").length;
  return { porTipo, pendentes, rejeitados, total: registros.length };
}

/** Resumo para o botão no topo e contador, incluindo o que já foi recusado. */
export function statusFila({ pendentes, rejeitados }) {
  const partes = [];
  if (pendentes) partes.push(`${pendentes} a enviar`);
  if (rejeitados) partes.push(`${rejeitados} para corrigir`);
  return { texto: partes.join(" · ") || "Tudo enviado", emAberto: pendentes + rejeitados };
}

/** Agrupa pendências em lotes que cabem no limite do servidor (bytes e quantidade). */
export function montarLotes(registros, limiteBytes = 6_000_000, limiteQtd = 50) {
  const lotes = [];
  let atual = [];
  let tamanho = 0;
  for (const r of registros) {
    const t = JSON.stringify(r).length;
    if (atual.length && (tamanho + t > limiteBytes || atual.length >= limiteQtd)) {
      lotes.push(atual);
      atual = [];
      tamanho = 0;
    }
    atual.push(r);
    tamanho += t;
  }
  if (atual.length) lotes.push(atual);
  return lotes;
}

/** JSON com chaves em ordem, igual ao do servidor (apps/api/src/imobiliaria-app-campo.ts). */
export function canonico(valor) {
  if (Array.isArray(valor)) return `[${valor.map(canonico).join(",")}]`;
  if (valor && typeof valor === "object")
    return `{${Object.keys(valor)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonico(valor[k])}`)
      .join(",")}}`;
  return JSON.stringify(valor ?? null);
}

export async function sha256Hex(texto, sutil = globalThis.crypto.subtle) {
  const bytes = new TextEncoder().encode(texto);
  const hash = await sutil.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Monta o registro com id, data e SHA-256 do conteúdo canônico. */
export async function novoRegistro(tipo, conteudo, agora = new Date(), id = globalThis.crypto.randomUUID()) {
  const base = { id, tipo, criadoEm: agora.toISOString(), conteudo };
  return { ...base, sha256: await sha256Hex(canonico(base)) };
}

// ---------- fotos fora do registro (P0: vistoria com muitas fotos não cabe num pedido só) ----------

const FOTO_DADOS = /^data:image\/(jpeg|png|webp);base64,/;
export const REF_ANEXO = /^anexo:([0-9a-f]{64})$/;

/**
 * Troca cada foto (data URL) do conteúdo por "anexo:<sha256>" e devolve as fotos à parte, para irem uma a
 * uma. Fotos já trocadas ficam como estão. Não altera o objeto recebido.
 */
export async function separarFotos(conteudo) {
  const anexos = new Map();
  const visitar = async (v) => {
    if (typeof v === "string" && FOTO_DADOS.test(v)) {
      const sha = await sha256Hex(v);
      anexos.set(sha, v);
      return `anexo:${sha}`;
    }
    if (Array.isArray(v)) {
      // Em ordem: as fotos sobem na mesma sequência em que aparecem na ficha.
      const lista = [];
      for (const x of v) lista.push(await visitar(x));
      return lista;
    }
    if (v && typeof v === "object") {
      const novo = {};
      for (const [k, x] of Object.entries(v)) novo[k] = k === "assinaturaAcompanhante" ? x : await visitar(x);
      return novo;
    }
    return v;
  };
  const novo = await visitar(conteudo);
  return { conteudo: novo, anexos: [...anexos].map(([sha256, dados]) => ({ sha256, dados })) };
}

/** sha256 das fotos que o conteúdo cita. */
export function referenciasAnexo(conteudo) {
  const achadas = new Set();
  const visitar = (v) => {
    if (typeof v === "string") {
      const m = REF_ANEXO.exec(v);
      if (m) achadas.add(m[1]);
    } else if (Array.isArray(v)) v.forEach(visitar);
    else if (v && typeof v === "object") Object.values(v).forEach(visitar);
  };
  visitar(conteudo);
  return [...achadas];
}

// ---------- respostas da plataforma (P1: não confiar em resposta que não é a esperada) ----------

/** /saude só conta como "conectada" se vier o JSON da plataforma (uma página HTML com 200 não conta). */
export const saudeValida = (dados) => !!dados && typeof dados === "object" && dados.ok === true;

/**
 * Lê a resposta da sincronização registro a registro. Só muda de situação quem veio confirmado; o resto
 * continua pendente. Devolve { porId: Map(id -> {situacao, motivo}), semConfirmacao: [ids] }.
 */
export function lerResultadoSincronizacao(enviados, resposta) {
  const porId = new Map();
  const lista = Array.isArray(resposta?.resultados) ? resposta.resultados : [];
  const ids = new Set(enviados.map((r) => r.id));
  for (const r of lista) {
    if (!r || typeof r !== "object" || !ids.has(r.id) || porId.has(r.id)) continue;
    if (r.situacao === "gravado" || r.situacao === "ja_sincronizado")
      porId.set(r.id, { situacao: "sincronizado", motivo: null });
    else if (r.situacao === "rejeitado")
      porId.set(r.id, { situacao: "rejeitado", motivo: String(r.motivo ?? "Recusado pela plataforma.") });
    else if (r.situacao === "aguardando_fotos")
      porId.set(r.id, { situacao: "pendente", motivo: String(r.motivo ?? "Aguardando fotos.") });
  }
  const semConfirmacao = enviados.filter((r) => !porId.has(r.id)).map((r) => r.id);
  return { porId, semConfirmacao };
}

/** Registros de quem está usando o app (P0: no aparelho compartilhado, ninguém vê o do outro). */
export const doUsuario = (registros, usuarioId) => registros.filter((r) => !!usuarioId && r.usuarioId === usuarioId);

/** Perfis da plataforma que veem o painel da equipe no app. */
export function ehGestor(permissoes) {
  return Array.isArray(permissoes) && (permissoes.includes("*") || permissoes.includes("acesso.gerenciar"));
}

/** Lê a sessão do token do painel (corpo base64 antes do ponto). Não valida assinatura: o servidor valida. */
export function lerSessaoDoToken(token) {
  try {
    let corpo = String(token).split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    while (corpo.length % 4) corpo += "=";
    const bytes = Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0));
    const json = JSON.parse(new TextDecoder().decode(bytes));
    return { permissoes: json.permissoes ?? [], expiraEm: json.expiraEm ?? 0, usuarioId: json.usuarioId ?? null };
  } catch {
    return null;
  }
}

export const ROTULO_PERFIL = {
  administrador: "Administrador",
  gerente: "Gestor",
  corretor: "Corretor",
  vistoriador: "Vistoriador",
  vendedor: "Vendedor",
  cliente: "Cliente",
  operacao: "Operação",
  atendente: "Atendente",
  analista_credito: "Analista de crédito",
  keyuser_imoveis: "Cadastro de imóveis",
  keyuser_resolve: "Key User Resolve",
  gestor_ia: "Gestor IA",
  financeiro: "Financeiro",
  consulta: "Consulta",
};

// ---------- modo offline com PIN (só para quem já entrou neste tablet) ----------

const PIN_ITERACOES = 150_000;
const PIN_MAX_FALHAS = 5;
const PIN_BLOQUEIO_MS = 15 * 60_000;

const paraHex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const deHex = (hex) => Uint8Array.from(hex.match(/../g) ?? [], (h) => Number.parseInt(h, 16));

/** PIN de 4 a 8 dígitos, sem todos os dígitos iguais nem sequência simples (1234, 4321). */
export function problemaPin(pin) {
  const p = String(pin ?? "");
  if (!/^\d{4,8}$/.test(p)) return "O PIN precisa ter de 4 a 8 números.";
  if (/^(\d)\1+$/.test(p)) return "O PIN não pode ter todos os números iguais.";
  const sobe = "0123456789012345";
  const desce = "9876543210987654";
  if (sobe.includes(p) || desce.includes(p)) return "O PIN não pode ser uma sequência (como 1234).";
  return null;
}

/** Guarda só o hash PBKDF2-SHA256 do PIN, com sal aleatório. O PIN em si nunca é gravado. */
export async function gerarHashPin(
  pin,
  sal = globalThis.crypto.getRandomValues(new Uint8Array(16)),
  iteracoes = PIN_ITERACOES,
) {
  const sutil = globalThis.crypto.subtle;
  const chave = await sutil.importKey("raw", new TextEncoder().encode(String(pin)), "PBKDF2", false, ["deriveBits"]);
  const bits = await sutil.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: sal, iterations: iteracoes },
    chave,
    256,
  );
  return { sal: paraHex(sal), iteracoes, hash: paraHex(bits) };
}

export async function conferirPin(pin, registro) {
  if (!registro?.sal || !registro?.hash) return false;
  const calculado = await gerarHashPin(pin, deHex(registro.sal), registro.iteracoes);
  let diferenca = 0;
  for (let i = 0; i < registro.hash.length; i++)
    diferenca |= registro.hash.charCodeAt(i) ^ calculado.hash.charCodeAt(i);
  return diferenca === 0 && registro.hash.length === calculado.hash.length;
}

/** Bloqueio após tentativas erradas seguidas. Devolve quantos minutos faltam (0 = liberado). */
export function minutosBloqueado(identidade, agora = Date.now()) {
  const ate = identidade?.bloqueadoAte ?? 0;
  return ate > agora ? Math.ceil((ate - agora) / 60_000) : 0;
}

export function registrarFalhaPin(identidade, agora = Date.now()) {
  const falhas = (identidade.falhas ?? 0) + 1;
  return falhas >= PIN_MAX_FALHAS
    ? { ...identidade, falhas: 0, bloqueadoAte: agora + PIN_BLOQUEIO_MS }
    : { ...identidade, falhas, bloqueadoAte: identidade.bloqueadoAte ?? 0 };
}

/**
 * Separa os pendentes por autor para a sincronização: só vão os do usuário logado; os sem autor (versões
 * antigas) só vão se ele assumir; os de outro usuário esperam o login dele.
 */
export function separarPorAutor(pendentes, usuarioId) {
  const meus = [];
  const semAutor = [];
  const deOutros = [];
  for (const r of pendentes) {
    if (!r.usuarioId) semAutor.push(r);
    else if (r.usuarioId === usuarioId) meus.push(r);
    else deOutros.push(r);
  }
  return { meus, semAutor, deOutros };
}
