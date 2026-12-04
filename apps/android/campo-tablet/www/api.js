// Chamadas à plataforma. O app roda na mesma origem da plataforma (https://casanova.kytto.com.br), servido
// de dentro do APK; por isso as rotas são relativas e não há CORS. Sem rede, as chamadas falham e o app avisa.
import { saudeValida } from "./logica.js";

const TEMPO_LIMITE = 20_000;

class ErroApi extends Error {
  constructor(mensagem, status = 0) {
    super(mensagem);
    this.status = status;
  }
}

async function chamar(caminho, { metodo = "GET", corpo, token, tempo = TEMPO_LIMITE } = {}) {
  const controle = new AbortController();
  const timer = setTimeout(() => controle.abort(), tempo);
  try {
    const r = await fetch(caminho, {
      method: metodo,
      headers: {
        ...(corpo ? { "content-type": "application/json" } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
      cache: "no-store",
      credentials: "omit",
    });
    let dados = null;
    try {
      dados = await r.json();
    } catch {
      dados = null;
    }
    if (!r.ok) throw new ErroApi(dados?.erro ?? `A plataforma respondeu ${r.status}.`, r.status);
    // 200 com HTML (portal de Wi-Fi, página de erro do proxy) não é resposta da plataforma.
    if (!dados || typeof dados !== "object") throw new ErroApi("A plataforma não respondeu como esperado.", 0);
    return dados;
  } catch (e) {
    if (e instanceof ErroApi) throw e;
    throw new ErroApi(
      controle.signal.aborted ? "A plataforma não respondeu a tempo." : "Sem conexão com a plataforma.",
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Confere se a plataforma responde de verdade (não basta o Wi-Fi estar ligado). */
export async function plataformaNoAr() {
  try {
    return saudeValida(await chamar("/saude", { tempo: 8000 }));
  } catch {
    return false;
  }
}

/**
 * Login com até 30 s de espera e uma nova tentativa automática quando a falha é de rede ou de tempo
 * (instância da plataforma acordando, sinal fraco). Senha errada (401) não é repetida.
 */
export async function entrar(usuario, senha, codigo) {
  const pedido = () =>
    chamar("/painel/entrar", {
      metodo: "POST",
      corpo: { site: "casanova", usuario, senha, ...(codigo ? { codigo } : {}) },
      tempo: 30_000,
    });
  try {
    return await pedido();
  } catch (e) {
    if (e.status) throw e;
    await new Promise((r) => setTimeout(r, 1500));
    return pedido();
  }
}

export const mudarPerfil = (token, perfil) =>
  chamar("/painel/mudar-perfil", { metodo: "POST", token, corpo: { perfil } });

export const agenda = (token) => chamar("/api/imobiliaria/app-campo/agenda", { token });

export const resumoEquipe = (token, dias = 7) => chamar(`/api/imobiliaria/app-campo/resumo?dias=${dias}`, { token });

/** Uma foto por pedido (até ~650 KB), endereçada pelo SHA-256: reenviar a mesma foto não duplica. */
export const enviarAnexo = (token, sha256, dados) =>
  chamar("/api/imobiliaria/app-campo/anexos", { metodo: "POST", token, corpo: { sha256, dados }, tempo: 60_000 });

export const sincronizar = (token, dispositivoId, registros) =>
  chamar("/api/imobiliaria/app-campo/sincronizar", {
    metodo: "POST",
    token,
    corpo: { dispositivoId, registros },
    tempo: 60_000,
  });

// ---------- v5.7 ----------

/** Imóveis da empresa (código, título, bairro), guardados no aparelho para buscar sem internet. */
export const base = (token) => chamar("/api/imobiliaria/app-campo/base", { token, tempo: 30_000 });

/** Já existe captação no endereço ou cliente com o telefone (só a contagem)? Vai no corpo, nunca na URL. */
export const duplicidade = (token, corpo) =>
  chamar("/api/imobiliaria/app-campo/duplicidade", { metodo: "POST", token, corpo, tempo: 10_000 });

/** Conta ao gestor quantos registros estão parados neste aparelho (sem conteúdo). */
export const informarAparelho = (token, situacao) =>
  chamar("/api/imobiliaria/app-campo/aparelho", { metodo: "POST", token, corpo: situacao, tempo: 10_000 });

/** Link temporário (10 min) da ficha em PDF de um registro confirmado. */
export const pedirFicha = (token, id, assinada = false) =>
  chamar(`/api/imobiliaria/app-campo/ficha/${encodeURIComponent(id)}${assinada ? "?versao=assinada" : ""}`, {
    metodo: "POST",
    token,
  });

const caminhoAssinaturaFicha = (id) => `/api/imobiliaria/app-campo/assinatura/${encodeURIComponent(id)}`;
export const situacaoAssinaturaFicha = (token, id) => chamar(caminhoAssinaturaFicha(id), { token });
export const prepararAssinaturaFicha = (token, id, corpo) =>
  chamar(caminhoAssinaturaFicha(id), { metodo: "POST", token, corpo });
