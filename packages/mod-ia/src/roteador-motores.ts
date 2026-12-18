/**
 * Roteador real de motores de IA (KyttoIA): Gemini → Claude → GPT → Groq → Cerebras → Together → SambaNova → OpenRouter → NVIDIA → Mistral → Hugging Face → Cloudflare →
 *   GitHub Models → Pollinations (sem chave, último recurso externo) → servidor próprio.
 * Cada motor tem modelos de reserva: se o modelo principal recusar (modelo desativado, cota por modelo), tenta os reservas antes de passar ao próximo motor. GitHub Models → servidor próprio.
 *
 * Regras:
 * - Todo motor é chamado de verdade, pela API pública do fornecedor (AI SDK) ou pelo servidor próprio
 *   compatível com a API da OpenAI. Nada de resposta simulada: sem chave ou sem servidor, o motor
 *   aparece como "sem credencial" e não responde.
 * - Todos os motores recebem as mesmas instruções de sistema.
 * - O guardião (mascaramento de CPF/CNPJ/e-mail/telefone e moderação externa, quando ligada) roda
 *   antes de a resposta chegar ao cliente. O que sai para motor externo vai mascarado.
 * - O motor que respondeu fica gravado em cada mensagem (histórico), junto com as tentativas que falharam.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { generateText } from "ai";
import { mascarar, temDadoPessoal } from "./mascara.ts";
import { type ConfigProvedor, criarModelo, type TipoProvedor } from "./provedores.ts";

export type IdMotor =
  | "gemini"
  | "claude"
  | "gpt"
  | "groq"
  | "cerebras"
  | "together"
  | "sambanova"
  | "openrouter"
  | "nvidia"
  | "mistral"
  | "huggingface"
  | "cloudflare"
  | "github"
  | "pollinations"
  | "proprio";

export interface DefinicaoMotor {
  id: IdMotor;
  nome: string;
  tipo: TipoProvedor;
  baseURL?: string;
  /** Endereço que a empresa pode trocar (servidor próprio). */
  enderecoEditavel?: boolean;
  /** Variável de ambiente que guarda a chave (quando existe). */
  envChave?: string;
  envModelo?: string;
  modeloPadrao: string;
  /** Modelos tentados em seguida quando o principal falha (na ordem). */
  modelosReserva?: string[];
  /** Motor que funciona sem chave de API (chave opcional eleva a cota). */
  semChave?: boolean;
  /** "gcp": não sai para terceiros; "externo": dado mascarado antes de enviar. */
  politica: "gcp" | "externo";
  ondeObter: string;
}

/** Ordem de resposta do grupo. */
export const ORDEM_MOTORES: DefinicaoMotor[] = [
  {
    id: "gemini",
    nome: "Gemini (Google)",
    tipo: "google",
    envChave: "GEMINI_API_KEY",
    envModelo: "IA_MODELO_GEMINI",
    modeloPadrao: "gemini-2.5-flash",
    modelosReserva: ["gemini-3.1-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash"],
    politica: "externo",
    ondeObter: "https://aistudio.google.com/apikey",
  },
  {
    id: "claude",
    nome: "Claude (Anthropic)",
    tipo: "anthropic",
    envChave: "ANTHROPIC_API_KEY",
    envModelo: "IA_MODELO_CLAUDE",
    modeloPadrao: "claude-sonnet-4-5",
    politica: "externo",
    ondeObter: "https://console.anthropic.com/settings/keys",
  },
  {
    id: "gpt",
    nome: "GPT (OpenAI)",
    tipo: "openai",
    envChave: "OPENAI_IA_API_KEY",
    envModelo: "IA_MODELO_GPT",
    modeloPadrao: "gpt-4.1-mini",
    politica: "externo",
    ondeObter: "https://platform.openai.com/api-keys",
  },
  {
    id: "groq",
    nome: "Groq",
    tipo: "compativel",
    baseURL: "https://api.groq.com/openai/v1",
    envChave: "GROQ_API_KEY",
    envModelo: "IA_MODELO_GROQ",
    modeloPadrao: "openai/gpt-oss-120b",
    modelosReserva: ["openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
    politica: "externo",
    ondeObter: "https://console.groq.com/keys",
  },
  {
    id: "cerebras",
    nome: "Cerebras (modelos abertos, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://api.cerebras.ai/v1",
    envChave: "CEREBRAS_API_KEY",
    envModelo: "IA_MODELO_CEREBRAS",
    modeloPadrao: "gpt-oss-120b",
    politica: "externo",
    ondeObter: "https://cloud.cerebras.ai (API Keys)",
  },
  {
    id: "together",
    nome: "Together AI",
    tipo: "compativel",
    baseURL: "https://api.together.xyz/v1",
    envChave: "TOGETHER_API_KEY",
    envModelo: "IA_MODELO_TOGETHER",
    modeloPadrao: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    politica: "externo",
    ondeObter: "https://api.together.ai/settings/api-keys",
  },
  {
    id: "sambanova",
    nome: "SambaNova Cloud (modelos abertos, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://api.sambanova.ai/v1",
    envChave: "SAMBANOVA_API_KEY",
    envModelo: "IA_MODELO_SAMBANOVA",
    modeloPadrao: "Meta-Llama-3.3-70B-Instruct",
    politica: "externo",
    ondeObter: "https://cloud.sambanova.ai/apis",
  },
  {
    id: "openrouter",
    nome: "OpenRouter (modelos abertos, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://openrouter.ai/api/v1",
    envChave: "OPENROUTER_API_KEY",
    envModelo: "IA_MODELO_OPENROUTER",
    modeloPadrao: "nvidia/nemotron-3-ultra-550b-a55b:free",
    modelosReserva: [
      "z-ai/glm-5.3:free",
      "google/gemma-4-31b-it:free",
      "nvidia/nemotron-3.5-lightning:free",
      "nvidia/nemotron-3.5-super-vl:free",
      "google/gemma-4-26b-a4b-it:free",
    ],
    politica: "externo",
    ondeObter: "https://openrouter.ai/keys",
  },
  {
    id: "nvidia",
    nome: "NVIDIA NIM (build.nvidia.com, créditos gratuitos)",
    tipo: "compativel",
    baseURL: "https://integrate.api.nvidia.com/v1",
    envChave: "NVIDIA_API_KEY",
    envModelo: "IA_MODELO_NVIDIA",
    modeloPadrao: "meta/llama-3.3-70b-instruct",
    politica: "externo",
    ondeObter: "https://build.nvidia.com (Generate API Key)",
  },
  {
    id: "mistral",
    nome: "Mistral (La Plateforme, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://api.mistral.ai/v1",
    envChave: "MISTRAL_API_KEY",
    envModelo: "IA_MODELO_MISTRAL",
    modeloPadrao: "mistral-small-latest",
    politica: "externo",
    ondeObter: "https://console.mistral.ai/api-keys",
  },
  {
    id: "huggingface",
    nome: "Hugging Face Inference Router (modelos abertos)",
    tipo: "compativel",
    baseURL: "https://router.huggingface.co/v1",
    envChave: "HF_TOKEN",
    envModelo: "IA_MODELO_HUGGINGFACE",
    modeloPadrao: "meta-llama/Llama-3.3-70B-Instruct",
    politica: "externo",
    ondeObter: "https://huggingface.co/settings/tokens (token com permissão de leitura e inferência)",
  },
  {
    id: "cloudflare",
    nome: "Cloudflare Workers AI (modelos abertos, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://api.cloudflare.com/client/v4/accounts/985687620046f84b1ccb474e88734145/ai/v1",
    enderecoEditavel: true,
    envChave: "CF_AI_TOKEN",
    envModelo: "IA_MODELO_CLOUDFLARE",
    modeloPadrao: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    modelosReserva: [
      "@cf/openai/gpt-oss-120b",
      "@cf/zai-org/glm-5.3",
      "@cf/qwen/qwen3.8-27b",
      "@cf/google/gemma-4-26b-a4b-it",
    ],
    politica: "externo",
    ondeObter:
      "https://dash.cloudflare.com/profile/api-tokens (token com a permissão Workers AI: Read). O endereço leva o ID da conta.",
  },
  {
    id: "github",
    nome: "GitHub Models (modelos abertos, plano gratuito)",
    tipo: "compativel",
    baseURL: "https://models.github.ai/inference",
    envChave: "GITHUB_MODELS_TOKEN",
    envModelo: "IA_MODELO_GITHUB",
    modeloPadrao: "meta/Llama-3.3-70B-Instruct",
    modelosReserva: ["openai/gpt-4.1-mini", "openai/gpt-4o-mini"],
    politica: "externo",
    ondeObter: "https://github.com/settings/tokens (PAT com permissão models:read)",
  },
  {
    id: "pollinations",
    nome: "Pollinations (modelos abertos, sem chave)",
    tipo: "compativel",
    baseURL: "https://text.pollinations.ai/openai",
    envChave: "POLLINATIONS_API_KEY",
    envModelo: "IA_MODELO_POLLINATIONS",
    modeloPadrao: "openai",
    modelosReserva: ["openai-fast"],
    semChave: true,
    politica: "externo",
    ondeObter:
      "Funciona sem chave (limite: 1 resposta a cada 45 s por IP). Chave opcional e sem limite em https://enter.pollinations.ai",
  },
  {
    id: "proprio",
    nome: "Servidor próprio (vLLM, SGLang ou Ollama)",
    tipo: "compativel",
    envChave: "IA_COMPATIVEL_CHAVE",
    envModelo: "IA_MODELO_COMPATIVEL",
    modeloPadrao: "qwen2.5:32b",
    enderecoEditavel: true,
    politica: "gcp",
    ondeObter: "Endereço da API compatível com OpenAI do seu servidor (ex.: https://ia.suaempresa.com/v1)",
  },
];

/** Motor que existe fora da ordem de resposta (usado só por chamadas explícitas). */
export const MOTOR_PADRAO_ID: IdMotor = "gemini";

export const INSTRUCOES_SISTEMA_PADRAO =
  "Você é o KyttoIA da Guimarães Construtora & Engenharia (Tangará da Serra/MT). Responda em português do Brasil, " +
  "com precisão técnica de engenharia e gestão de obras. Não invente números, normas ou preços: quando não souber, diga. " +
  "Dados marcados como [CPF], [CNPJ], [e-mail] ou [telefone] foram mascarados pelo guardião: não tente adivinhar.";

export interface EstadoMotorGravado {
  id: IdMotor;
  ativo: boolean;
  modelo?: string;
  baseURL?: string;
  chaveCifrada?: string;
  chaveFinal?: string;
  atualizadoPor?: string;
  atualizadoEm?: string;
}

export interface ResultadoTeste {
  motorId: IdMotor;
  em: string;
  ok: boolean;
  ms: number;
  modelo: string;
  resposta?: string;
  erro?: string;
}

export interface TentativaMotor {
  motorId: IdMotor;
  motor: string;
  modelo: string;
  ok: boolean;
  ms: number;
  erro?: string;
  pulado?: string;
}

export interface MensagemRoteador {
  id: string;
  em: string;
  autor: string;
  prompt: string;
  resposta: string;
  motorRespondido: IdMotor | null;
  modeloRespondido: string | null;
  ms: number;
  tokensEntrada: number;
  tokensSaida: number;
  tentativas: TentativaMotor[];
  guardiao: {
    piiEntrada: number;
    piiSaida: number;
    entradaMascarada: boolean;
    moderacao?: string;
    bloqueado?: boolean;
  };
}

export interface ArmazemMotores {
  carregar(tenantId: string): Promise<Record<string, EstadoMotorGravado>>;
  salvar(tenantId: string, estado: EstadoMotorGravado): Promise<void>;
  registrarTeste(tenantId: string, teste: ResultadoTeste): Promise<void>;
  ultimosTestes(tenantId: string): Promise<Record<string, ResultadoTeste>>;
  registrarMensagem(tenantId: string, mensagem: MensagemRoteador): Promise<void>;
  historico(tenantId: string, limite: number): Promise<MensagemRoteador[]>;
}

export function armazemMemoria(): ArmazemMotores {
  const estados = new Map<string, Map<string, EstadoMotorGravado>>();
  const testes = new Map<string, ResultadoTeste[]>();
  const msgs = new Map<string, MensagemRoteador[]>();
  const lista = <T>(m: Map<string, T[]>, t: string) => m.get(t) ?? (m.set(t, []).get(t) as T[]);
  const mapa = (t: string) => estados.get(t) ?? (estados.set(t, new Map()).get(t) as Map<string, EstadoMotorGravado>);
  return {
    async carregar(t) {
      return Object.fromEntries(mapa(t));
    },
    async salvar(t, e) {
      mapa(t).set(e.id, structuredClone(e));
    },
    async registrarTeste(t, r) {
      const l = lista(testes, t);
      l.push(structuredClone(r));
      if (l.length > 200) l.splice(0, l.length - 200);
    },
    async ultimosTestes(t) {
      const out: Record<string, ResultadoTeste> = {};
      for (const r of lista(testes, t)) out[r.motorId] = r;
      return out;
    },
    async registrarMensagem(t, m) {
      const l = lista(msgs, t);
      l.push(structuredClone(m));
      if (l.length > 300) l.splice(0, l.length - 300);
    },
    async historico(t, limite) {
      return lista(msgs, t).slice(-limite).reverse();
    },
  };
}

export interface MotorPublico {
  id: IdMotor;
  nome: string;
  tipo: TipoProvedor;
  modelo: string;
  baseURL?: string;
  enderecoEditavel: boolean;
  ativo: boolean;
  /** true quando há chave (ambiente ou gravada) ou o servidor próprio tem endereço. */
  configurado: boolean;
  origemChave: "ambiente" | "painel" | "nenhuma";
  chaveMascara?: string;
  /** Funciona sem chave (ex.: Pollinations, com cota por IP). */
  semChave?: boolean;
  politica: "gcp" | "externo";
  ondeObter: string;
  ultimoTeste?: ResultadoTeste;
}

export interface RespostaRoteador {
  ok: boolean;
  texto: string;
  motorRespondido: IdMotor | null;
  modeloRespondido: string | null;
  ms: number;
  tokensEntrada: number;
  tokensSaida: number;
  tentativas: TentativaMotor[];
  guardiao: MensagemRoteador["guardiao"];
}

function cifrar(segredo: string, texto: string): string {
  const chave = createHash("sha256").update(`roteador-motores:${segredo}`).digest();
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave, iv);
  const dado = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return ["v1", iv.toString("base64"), c.getAuthTag().toString("base64"), dado.toString("base64")].join(":");
}

function decifrar(segredo: string, pacote: string): string {
  const [v, iv, tag, dado] = pacote.split(":");
  if (v !== "v1" || !iv || !tag || !dado) throw new Error("Chave gravada em formato desconhecido.");
  const chave = createHash("sha256").update(`roteador-motores:${segredo}`).digest();
  const d = createDecipheriv("aes-256-gcm", chave, Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(dado, "base64")), d.final()]).toString("utf8");
}

export function mascaraChave(chave: string): string {
  if (chave.length <= 8) return "••••";
  return `${chave.slice(0, 4)}••••${chave.slice(-4)}`;
}

export function enderecoInvalido(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:" && u.protocol !== "http:") return "Endereço precisa começar com http:// ou https://.";
    const h = u.hostname.toLowerCase();
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === "localhost" || h === "127.0.0.1")
      return "Endereço de rede interna: o servidor da nuvem não alcança essa rede. Informe um endereço público ou uma VPN ligada à API.";
    if (h === "169.254.169.254" || h.endsWith(".internal")) return "Endereço de metadados da nuvem não é permitido.";
    return null;
  } catch {
    return "Endereço inválido.";
  }
}

/**
 * Ordem de tentativa dinâmica (velocidade + confiabilidade):
 * 1) motores ativos e com credencial cujo último teste respondeu, do mais rápido ao mais lento;
 * 2) motores ativos e com credencial ainda não testados, na ordem padrão;
 * 2.5) motores cujo último teste falhou;
 * 3) motores desligados ou sem credencial (seriam pulados de qualquer jeito);
 * 4) o servidor próprio fica sempre por último (é o último recurso).
 * A ordenação é estável: empates e motores sem histórico preservam a ordem original.
 */
export function ordenarPorVelocidade(lista: MotorPublico[]): MotorPublico[] {
  const grupo = (m: MotorPublico): number => {
    if (m.id === "proprio") return 4;
    if (m.id === "pollinations" && m.semChave) return 4; // sem chave: só como último recurso externo
    if (!m.ativo || !m.configurado) return 3;
    const t = m.ultimoTeste;
    if (t && t.ok && t.ms > 0) return 0;
    if (t && !t.ok) return 2; // falhou no último teste: tenta depois dos ainda não testados
    return 1;
  };
  return lista
    .map((m, i) => ({ m, i }))
    .sort((a, b) => {
      const ga = grupo(a.m);
      const gb = grupo(b.m);
      if (ga !== gb) return ga - gb;
      if (ga === 0) {
        const d = (a.m.ultimoTeste?.ms ?? 0) - (b.m.ultimoTeste?.ms ?? 0);
        if (d !== 0) return d;
      }
      return a.i - b.i;
    })
    .map((x) => x.m);
}

export interface DecisaoGuardaTexto {
  acao: "seguir" | "revisar" | "bloquear";
  motivo?: string;
}

export class RoteadorMotores {
  private readonly env: Record<string, string | undefined>;
  private readonly armazem: ArmazemMotores;
  private readonly segredo: string | undefined;
  private readonly agora: () => number;
  private readonly moderar?: (papel: "entrada" | "saida", texto: string) => Promise<DecisaoGuardaTexto>;
  private readonly gerar: typeof generateText;

  constructor(deps: {
    armazem: ArmazemMotores;
    env?: Record<string, string | undefined>;
    segredo?: string;
    agora?: () => number;
    moderar?: (papel: "entrada" | "saida", texto: string) => Promise<DecisaoGuardaTexto>;
    gerar?: typeof generateText;
  }) {
    this.env = deps.env ?? process.env;
    this.armazem = deps.armazem;
    this.segredo = deps.segredo && deps.segredo.length >= 16 ? deps.segredo : undefined;
    this.agora = deps.agora ?? Date.now;
    this.moderar = deps.moderar;
    this.gerar = deps.gerar ?? generateText;
  }

  private def(id: string): DefinicaoMotor {
    const d = ORDEM_MOTORES.find((m) => m.id === id);
    if (!d) throw new Error(`Motor ${id} não existe.`);
    return d;
  }

  private chaveDe(
    d: DefinicaoMotor,
    estado?: EstadoMotorGravado,
  ): { chave?: string; origem: MotorPublico["origemChave"] } {
    if (d.semChave) {
      const gravada = this.chaveDeSemPadrao(d, estado);
      return gravada ?? { chave: "sem-chave", origem: "nenhuma" };
    }
    return this.chaveDeSemPadrao(d, estado) ?? { origem: "nenhuma" };
  }

  private chaveDeSemPadrao(
    d: DefinicaoMotor,
    estado?: EstadoMotorGravado,
  ): { chave?: string; origem: MotorPublico["origemChave"] } | undefined {
    if (estado?.chaveCifrada && this.segredo) {
      try {
        return { chave: decifrar(this.segredo, estado.chaveCifrada), origem: "painel" };
      } catch {
        // Chave gravada com outro segredo: cai para o ambiente.
      }
    }
    const doEnv = d.envChave ? this.env[d.envChave]?.trim() : "";
    return doEnv ? { chave: doEnv, origem: "ambiente" } : undefined;
  }

  private modeloDe(d: DefinicaoMotor, estado?: EstadoMotorGravado): string {
    return estado?.modelo?.trim() || (d.envModelo ? this.env[d.envModelo]?.trim() : "") || d.modeloPadrao;
  }

  private enderecoDe(d: DefinicaoMotor, estado?: EstadoMotorGravado): string | undefined {
    return (
      estado?.baseURL?.trim() || d.baseURL || (d.id === "proprio" ? this.env.IA_COMPATIVEL_URL?.trim() : undefined)
    );
  }

  async motores(tenantId: string): Promise<MotorPublico[]> {
    const gravados = await this.armazem.carregar(tenantId);
    const testes = await this.armazem.ultimosTestes(tenantId);
    return ORDEM_MOTORES.map((d) => {
      const est = gravados[d.id];
      const { chave, origem } = this.chaveDe(d, est);
      const endereco = this.enderecoDe(d, est);
      const configurado = d.id === "proprio" ? Boolean(endereco) && !enderecoInvalido(endereco!) : Boolean(chave);
      return {
        id: d.id,
        nome: d.nome,
        tipo: d.tipo,
        modelo: this.modeloDe(d, est),
        ...(endereco ? { baseURL: endereco } : {}),
        enderecoEditavel: Boolean(d.enderecoEditavel),
        ativo: est?.ativo ?? true,
        configurado,
        origemChave: origem,
        ...(chave && d.semChave ? { semChave: true } : chave ? { chaveMascara: mascaraChave(chave) } : {}),
        politica: d.politica,
        ondeObter: d.ondeObter,
        ...(testes[d.id] ? { ultimoTeste: testes[d.id] } : {}),
      };
    });
  }

  async configurar(
    tenantId: string,
    id: string,
    entrada: { chave?: string; removerChave?: boolean; modelo?: string; baseURL?: string; ativo?: boolean },
    autor: string,
  ) {
    const d = this.def(id);
    const gravados = await this.armazem.carregar(tenantId);
    const atual: EstadoMotorGravado = { ...(gravados[d.id] ?? { id: d.id, ativo: true }) };
    if (entrada.removerChave) delete atual.chaveCifrada;
    if (entrada.chave?.trim()) {
      if (!this.segredo) throw new Error("Defina IA_SEGREDO_CHAVES no servidor para guardar chaves pelo painel.");
      const limpa = entrada.chave.trim();
      if (limpa.length < 8 || /\s/.test(limpa)) throw new Error("Chave inválida.");
      atual.chaveCifrada = cifrar(this.segredo, limpa);
      atual.chaveFinal = limpa.slice(-4);
    }
    if (entrada.modelo !== undefined) {
      const m = entrada.modelo.trim();
      if (m.length > 120) throw new Error("Nome do modelo longo demais.");
      if (m) atual.modelo = m;
      else delete atual.modelo;
    }
    if (entrada.baseURL !== undefined) {
      if (!d.enderecoEditavel && d.tipo !== "compativel") throw new Error(`${d.nome} não aceita endereço próprio.`);
      const u = entrada.baseURL.trim();
      if (u) {
        const problema = enderecoInvalido(u);
        if (problema) throw new Error(problema);
        atual.baseURL = u;
      } else delete atual.baseURL;
    }
    if (entrada.ativo !== undefined) atual.ativo = entrada.ativo;
    atual.atualizadoPor = autor.slice(0, 120);
    atual.atualizadoEm = new Date(this.agora()).toISOString();
    await this.armazem.salvar(tenantId, atual);
    return (await this.motores(tenantId)).find((m) => m.id === d.id)!;
  }

  private async chamar(
    d: DefinicaoMotor,
    estado: EstadoMotorGravado | undefined,
    sistema: string,
    prompt: string,
    opcoes: { maxTokens: number; temperatura?: number; timeoutMs: number },
  ) {
    const { chave } = this.chaveDe(d, estado);
    const modelo = this.modeloDe(d, estado);
    const escolhidoNoPainel = Boolean(estado?.modelo?.trim() || (d.envModelo ? this.env[d.envModelo]?.trim() : ""));
    const candidatos = escolhidoNoPainel ? [modelo] : [modelo, ...(d.modelosReserva ?? []).filter((x) => x !== modelo)];
    const endereco = this.enderecoDe(d, estado);
    const cfg: ConfigProvedor = {
      id: d.id,
      tipo: d.tipo,
      nome: d.nome,
      segredoRef: "roteador",
      ativo: true,
      ...(endereco ? { baseURL: endereco } : {}),
    };
    let ultimoErro: unknown = new Error("Sem modelos para tentar.");
    for (const modelo of candidatos) {
      try {
        return await this.gerarUma(cfg, modelo, chave, sistema, prompt, opcoes);
      } catch (e) {
        ultimoErro = e;
        if (erroPermanente(e)) break; // chave recusada/limite global: não adianta trocar de modelo
      }
    }
    throw ultimoErro;
  }

  private async gerarUma(
    cfg: ConfigProvedor,
    modelo: string,
    chave: string | undefined,
    sistema: string,
    prompt: string,
    opcoes: { maxTokens: number; temperatura?: number; timeoutMs: number },
  ) {
    const modeloConcreto = await criarModelo(cfg, modelo, async () => chave ?? "");
    const inicio = this.agora();
    const r = await this.gerar({
      model: modeloConcreto,
      system: sistema,
      prompt,
      temperature: opcoes.temperatura ?? 0.2,
      // Piso de 256 tokens: modelos de raciocínio (ex.: gpt-oss no Groq) gastam tokens no raciocínio antes do texto.
      maxOutputTokens: Math.max(opcoes.maxTokens, 256),
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(opcoes.timeoutMs),
    });
    const texto = (r.text ?? "").trim();
    if (!texto) throw new Error("Resposta vazia do motor.");
    return {
      texto,
      modelo,
      ms: this.agora() - inicio,
      tokensEntrada: r.usage?.inputTokens ?? 0,
      tokensSaida: r.usage?.outputTokens ?? 0,
    };
  }

  /** Chamada real de um motor específico (teste de conexão). */
  async testar(tenantId: string, id: string): Promise<ResultadoTeste> {
    const d = this.def(id);
    const gravados = await this.armazem.carregar(tenantId);
    const est = gravados[d.id];
    const { chave, origem } = this.chaveDe(d, est);
    const modelo = this.modeloDe(d, est);
    const em = new Date(this.agora()).toISOString();
    const endereco = this.enderecoDe(d, est);
    if (d.id === "proprio") {
      if (!endereco)
        return this.salvarTeste(tenantId, {
          motorId: d.id,
          em,
          ok: false,
          ms: 0,
          modelo,
          erro: "Sem endereço do servidor próprio.",
        });
      const problema = enderecoInvalido(endereco);
      if (problema) return this.salvarTeste(tenantId, { motorId: d.id, em, ok: false, ms: 0, modelo, erro: problema });
    } else if (!chave && !d.semChave) {
      return this.salvarTeste(tenantId, {
        motorId: d.id,
        em,
        ok: false,
        ms: 0,
        modelo,
        erro: `Sem chave de API (nem ${d.envChave} no ambiente, nem chave gravada no painel). Obtenha em ${d.ondeObter}.`,
      });
    }
    void origem;
    const inicio = this.agora();
    try {
      const r = await this.chamar(d, est, "Teste de conexão.", "Responda somente com a palavra OK.", {
        maxTokens: 16,
        temperatura: 0,
        timeoutMs: 30_000,
      });
      return this.salvarTeste(tenantId, {
        motorId: d.id,
        em,
        ok: true,
        ms: r.ms,
        modelo: r.modelo,
        resposta: r.texto.slice(0, 80),
      });
    } catch (e) {
      return this.salvarTeste(tenantId, {
        motorId: d.id,
        em,
        ok: false,
        ms: this.agora() - inicio,
        modelo,
        erro: resumirErro(e),
      });
    }
  }

  private async salvarTeste(tenantId: string, t: ResultadoTeste) {
    await this.armazem.registrarTeste(tenantId, t);
    return t;
  }

  /** Executa o prompt na ordem de resposta, com fallback e guardião. */
  async executar(
    tenantId: string,
    entrada: { prompt: string; instrucoes?: string; autor: string; maxTokens?: number; temperatura?: number },
  ): Promise<RespostaRoteador> {
    const prompt = entrada.prompt.trim();
    if (prompt.length < 1) throw new Error("Informe o prompt.");
    if (prompt.length > 20_000) throw new Error("Prompt longo demais (máximo 20.000 caracteres).");
    const sistema = entrada.instrucoes?.trim() || INSTRUCOES_SISTEMA_PADRAO;
    const gravados = await this.armazem.carregar(tenantId);
    const lista = await this.motores(tenantId);
    const inicioTotal = this.agora();
    const guardiao: MensagemRoteador["guardiao"] = {
      piiEntrada: temDadoPessoal(prompt) ? 1 : 0,
      piiSaida: 0,
      entradaMascarada: false,
    };

    if (this.moderar) {
      try {
        const m = await this.moderar("entrada", prompt);
        if (m.acao === "bloquear") {
          guardiao.moderacao = `entrada bloqueada: ${m.motivo ?? "política"}`;
          guardiao.bloqueado = true;
          const resposta: RespostaRoteador = {
            ok: false,
            texto: "Não consigo ajudar com esse pedido. Se quiser, chamo uma pessoa da equipe para continuar.",
            motorRespondido: null,
            modeloRespondido: null,
            ms: this.agora() - inicioTotal,
            tokensEntrada: 0,
            tokensSaida: 0,
            tentativas: [],
            guardiao,
          };
          await this.registrar(tenantId, entrada.autor, prompt, resposta, lista);
          return resposta;
        }
        guardiao.moderacao = `entrada: ${m.acao}${m.motivo ? ` (${m.motivo})` : ""}`;
      } catch {
        guardiao.moderacao = "moderação indisponível";
      }
    }

    const tentativas: TentativaMotor[] = [];
    let resultado: RespostaRoteador | null = null;
    const ordem = this.env.IA_ORDEM_DINAMICA === "0" ? lista : ordenarPorVelocidade(lista);
    for (const m of ordem) {
      if (!m.ativo) {
        tentativas.push({ motorId: m.id, motor: m.nome, modelo: m.modelo, ok: false, ms: 0, pulado: "desligado" });
        continue;
      }
      if (!m.configurado) {
        tentativas.push({ motorId: m.id, motor: m.nome, modelo: m.modelo, ok: false, ms: 0, pulado: "sem credencial" });
        continue;
      }
      const externo = m.politica === "externo";
      const promptEnviado = externo ? mascarar(prompt) : prompt;
      const sistemaEnviado = externo ? mascarar(sistema) : sistema;
      if (promptEnviado !== prompt) guardiao.entradaMascarada = true;
      try {
        const d = this.def(m.id);
        const r = await this.chamar(d, gravados[m.id], sistemaEnviado, promptEnviado, {
          maxTokens: Math.min(Math.max(entrada.maxTokens ?? 1200, 64), 8000),
          ...(entrada.temperatura !== undefined ? { temperatura: entrada.temperatura } : {}),
          timeoutMs: 90_000,
        });
        let texto = r.texto;
        const mascarado = mascarar(texto);
        if (mascarado !== texto) {
          guardiao.piiSaida = 1;
          texto = mascarado;
        }
        tentativas.push({ motorId: m.id, motor: m.nome, modelo: r.modelo, ok: true, ms: r.ms });
        let bloqueado = false;
        if (this.moderar) {
          try {
            const s = await this.moderar("saida", texto);
            guardiao.moderacao = `${guardiao.moderacao ? `${guardiao.moderacao}; ` : ""}saida: ${s.acao}`;
            if (s.acao === "bloquear") {
              texto = "A resposta gerada foi barrada pelo guardião. Uma pessoa da equipe vai revisar o pedido.";
              bloqueado = true;
              guardiao.bloqueado = true;
            }
          } catch {
            guardiao.moderacao = `${guardiao.moderacao ? `${guardiao.moderacao}; ` : ""}moderação de saída indisponível`;
          }
        }
        resultado = {
          ok: !bloqueado,
          texto,
          motorRespondido: m.id,
          modeloRespondido: r.modelo,
          ms: this.agora() - inicioTotal,
          tokensEntrada: r.tokensEntrada,
          tokensSaida: r.tokensSaida,
          tentativas,
          guardiao,
        };
        break;
      } catch (e) {
        const ms = this.agora() - inicioTotal;
        void ms;
        tentativas.push({ motorId: m.id, motor: m.nome, modelo: m.modelo, ok: false, ms: 0, erro: resumirErro(e) });
      }
    }

    if (!resultado) {
      resultado = {
        ok: false,
        texto: "Nenhum motor de IA respondeu. Veja o estado dos motores na tela Integrações de IA.",
        motorRespondido: null,
        modeloRespondido: null,
        ms: this.agora() - inicioTotal,
        tokensEntrada: 0,
        tokensSaida: 0,
        tentativas,
        guardiao,
      };
    }
    await this.registrar(tenantId, entrada.autor, prompt, resultado, lista);
    return resultado;
  }

  private async registrar(
    tenantId: string,
    autor: string,
    prompt: string,
    r: RespostaRoteador,
    _lista: MotorPublico[],
  ) {
    const em = new Date(this.agora()).toISOString();
    const id = `${em}-${randomBytes(4).toString("hex")}`;
    await this.armazem.registrarMensagem(tenantId, {
      id,
      em,
      autor: autor.slice(0, 120),
      prompt: mascarar(prompt).slice(0, 2000),
      resposta: r.texto.slice(0, 4000),
      motorRespondido: r.motorRespondido,
      modeloRespondido: r.modeloRespondido,
      ms: r.ms,
      tokensEntrada: r.tokensEntrada,
      tokensSaida: r.tokensSaida,
      tentativas: r.tentativas,
      guardiao: r.guardiao,
    });
  }

  async historico(tenantId: string, limite = 50) {
    return this.armazem.historico(tenantId, Math.min(Math.max(limite, 1), 200));
  }

  /** Bateria real: testa cada motor configurado e devolve o resultado medido agora. */
  async validarTodos(tenantId: string) {
    const lista = await this.motores(tenantId);
    const resultados: ResultadoTeste[] = [];
    for (const m of lista) {
      if (!m.configurado) {
        resultados.push({
          motorId: m.id,
          em: new Date(this.agora()).toISOString(),
          ok: false,
          ms: 0,
          modelo: m.modelo,
          erro: m.id === "proprio" ? "Sem endereço do servidor próprio." : "Sem chave de API.",
        });
        continue;
      }
      if (!m.ativo) {
        resultados.push({
          motorId: m.id,
          em: new Date(this.agora()).toISOString(),
          ok: false,
          ms: 0,
          modelo: m.modelo,
          erro: "Desligado no painel.",
        });
        continue;
      }
      resultados.push(await this.testar(tenantId, m.id));
    }
    const testados = resultados.filter((r) => r.ok || r.ms > 0 || !/Sem |Desligado/.test(r.erro ?? ""));
    const aprovados = resultados.filter((r) => r.ok).length;
    return {
      em: new Date(this.agora()).toISOString(),
      total: resultados.length,
      testadosDeVerdade: testados.length,
      aprovados,
      reprovados: testados.length - aprovados,
      semCredencial: resultados.filter((r) => /Sem (chave|endereço|cota)/.test(r.erro ?? "")).length,
      resultados,
    };
  }

  /** Primeiro motor ligado e configurado na ordem de resposta (decisão real, sem texto fixo). */
  async primeiroDisponivel(tenantId: string) {
    const lista = await this.motores(tenantId);
    return lista.find((m) => m.ativo && m.configurado) ?? null;
  }
}

/** Erros em que trocar de modelo no mesmo motor não resolve (chave, crédito, cota da conta). */
export function erroPermanente(e: unknown): boolean {
  const msg = `${e instanceof Error ? e.message : String(e)} ${(e as { cause?: { message?: string } })?.cause?.message ?? ""}`;
  if (/FREE_LIMIT/i.test(msg)) return true;
  return /purchase pre-?paid|insufficient|credits|billing|quota|rate.?limit|429|401|403|invalid.?api.?key|unauthor|authentication/i.test(
    msg,
  );
}

export function resumirErro(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  const causa = (e as { cause?: { message?: string } })?.cause?.message;
  const texto = [msg, causa].filter(Boolean).join(" — ").trim();
  if (!texto) return "Fornecedor recusou sem detalhe (geralmente falta de crédito, cota ou permissão do token).";
  if (/free.?limit|payment required|\b402\b/i.test(texto))
    return `Sem cota gratuita do fornecedor agora: ${texto.slice(0, 300)}`;
  if (/purchase pre-?paid|credits|billing|quota|rate.?limit|429/i.test(texto))
    return `Fornecedor sem crédito ou cota: ${texto.slice(0, 300)}`;
  if (/401|403|invalid.?api.?key|unauthor|authentication/i.test(texto))
    return `Chave recusada pelo fornecedor: ${texto.slice(0, 300)}`;
  if (/timeout|aborted|timed out/i.test(texto)) return `Tempo esgotado (${texto.slice(0, 200)})`;
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|EAI_AGAIN/i.test(texto))
    return `Servidor inalcançável da nuvem: ${texto.slice(0, 200)}`;
  if (/invalid model or alias/i.test(texto))
    return `Instabilidade do fornecedor (alias de modelo quebrado no provedor): ${texto.slice(0, 300)}`;
  if (/404|not found|model/i.test(texto)) return `Modelo ou endereço não encontrado: ${texto.slice(0, 300)}`;
  return texto.slice(0, 400);
}
