import type { RotaTarefa } from "./cerebro.ts";
import type { ConfigModuloIA } from "./modulo.ts";
import type { ConfigProvedor } from "./provedores.ts";
import { configSaudePorAmbiente } from "./saude.ts";
import { servicosPorAmbiente } from "./servicos.ts";

export * from "./aprovacoes.ts";
export * from "./avaliacoes.ts";
export * from "./cerebro.ts";
export * from "./configuracao.ts";
export * from "./dotprompt.ts";
export * from "./grafo.ts";
export * from "./mascara.ts";
export * from "./memoria.ts";
export * from "./moderacao.ts";
export * from "./modulo.ts";
export * from "./prometheus.ts";
export * from "./provedores.ts";
export * from "./rede.ts";
export * from "./saude.ts";
export * from "./servicos.ts";
export * from "./telemetria.ts";
export * from "./uso.ts";

/**
 * Configuração inicial a partir das variáveis de ambiente — o jeito mais simples de ligar
 * os provedores numa instalação nova. Depois, a tela "Cérebro e IA" grava a configuração no banco.
 *
 *   IA_VERTEX_PROJETO, IA_VERTEX_REGIAO, IA_MODELO_VERTEX   (Gemini pela Vertex AI do GCP, sem chave; padrão gemini-3.5-flash na região global; a linha 2.5 saiu da Vertex em 20/10/2026)
 *   ANTHROPIC_API_KEY, IA_MODELO_CLAUDE        (padrão: claude-sonnet-5-5)
 *   GOOGLE_GENERATIVE_AI_API_KEY, IA_MODELO_GEMINI
 *   OPENAI_API_KEY, IA_MODELO_GPT
 *   IA_COMPATIVEL_URL, IA_COMPATIVEL_CHAVE, IA_MODELO_COMPATIVEL   (modelo próprio: llama.cpp ou vLLM com Qwen3.5)
 *   IA_COMPATIVEL_URL_FUNDO, IA_MODELO_COMPATIVEL_FUNDO            (modelo próprio maior para os agentes de fundo; opcional)
 *   IA_EMBEDDINGS_URL, IA_RERANK_URL, IA_TRANSCRICAO_URL, IA_GUARDA_URL, IA_GUARDA_MODELO   (serviços locais, ver servicos.ts)
 *
 * Regra do projeto (sem custo de licença nem API paga fora do GCP): quando há modelo próprio, ele é o
 * principal de todas as tarefas e o Vertex AI fica de reserva. Infraestrutura em infra/ia e docs/IA-LOCAL.md.
 *
 * Os nomes de modelo do Gemini e do GPT não têm padrão de propósito: mudam com frequência
 * e devem ser escolhidos por quem administra a conta.
 */
export function configPorAmbiente(env: Record<string, string | undefined> = process.env): ConfigModuloIA {
  const provedores: ConfigProvedor[] = [];
  const candidatos: Array<{
    id: string;
    tipo: ConfigProvedor["tipo"];
    nome: string;
    chave: string;
    modelo?: string;
    baseURL?: string;
  }> = [];
  // Modelo próprio primeiro: sem custo de licença e sem dado saindo do ambiente do grupo.
  if (env.IA_COMPATIVEL_URL && env.IA_MODELO_COMPATIVEL)
    candidatos.push({
      id: "proprio",
      tipo: "compativel",
      nome: "Modelo próprio",
      chave: "IA_COMPATIVEL_CHAVE",
      modelo: env.IA_MODELO_COMPATIVEL,
      baseURL: env.IA_COMPATIVEL_URL,
    });
  // Vertex AI (GCP): cobrado na conta do GCP, sem chave — a conta de serviço do Cloud Run autentica.
  if (env.IA_VERTEX_PROJETO)
    candidatos.push({
      id: "vertex",
      tipo: "vertex",
      nome: "Gemini (Vertex AI)",
      chave: `${env.IA_VERTEX_PROJETO}/${env.IA_VERTEX_REGIAO ?? "global"}`,
      modelo: env.IA_MODELO_VERTEX ?? "gemini-3.5-flash",
    });
  if (env.ANTHROPIC_API_KEY)
    candidatos.push({
      id: "claude",
      tipo: "anthropic",
      nome: "Claude",
      chave: "ANTHROPIC_API_KEY",
      modelo: env.IA_MODELO_CLAUDE ?? "claude-sonnet-5-5",
    });
  if (env.GOOGLE_GENERATIVE_AI_API_KEY && env.IA_MODELO_GEMINI)
    candidatos.push({
      id: "gemini",
      tipo: "google",
      nome: "Gemini",
      chave: "GOOGLE_GENERATIVE_AI_API_KEY",
      modelo: env.IA_MODELO_GEMINI,
    });
  if (env.OPENAI_API_KEY && env.IA_MODELO_GPT)
    candidatos.push({ id: "gpt", tipo: "openai", nome: "GPT", chave: "OPENAI_API_KEY", modelo: env.IA_MODELO_GPT });
  // Modelo próprio maior (ex.: Qwen3.5-35B-A3B) só para os agentes de fundo; não entra na fila de reserva.
  const fundo =
    env.IA_MODELO_COMPATIVEL_FUNDO && (env.IA_COMPATIVEL_URL_FUNDO || env.IA_COMPATIVEL_URL)
      ? {
          id: "proprio-fundo",
          tipo: "compativel" as const,
          nome: "Modelo próprio (agentes de fundo)",
          chave: "IA_COMPATIVEL_CHAVE",
          modelo: env.IA_MODELO_COMPATIVEL_FUNDO,
          baseURL: env.IA_COMPATIVEL_URL_FUNDO || env.IA_COMPATIVEL_URL,
        }
      : undefined;

  for (const c of fundo ? [...candidatos, fundo] : candidatos)
    provedores.push({
      id: c.id,
      tipo: c.tipo,
      nome: c.nome,
      segredoRef: c.tipo === "vertex" ? c.chave : `env:${c.chave}`,
      baseURL: c.baseURL,
      ativo: true,
    });

  const [principal, reserva] = candidatos;
  const alvo = (c: (typeof candidatos)[number] | undefined) =>
    c ? { provedorId: c.id, modeloId: c.modelo! } : undefined;
  const rota = (
    tarefa: string,
    instrucoes: string,
    opcoes: { exigeAprovacao?: boolean; moderada?: boolean; deFundo?: boolean } = {},
  ): RotaTarefa | null => {
    if (!principal) return null;
    const usarFundo = opcoes.deFundo && fundo;
    return {
      tarefa,
      instrucoes,
      principal: alvo(usarFundo ? fundo : principal)!,
      reserva: alvo(usarFundo ? principal : reserva),
      exigeAprovacao: opcoes.exigeAprovacao ?? false,
      ...(opcoes.moderada ? { moderada: true } : {}),
    };
  };
  const rotas = [
    rota(
      "atendimento_whatsapp",
      "Você atende clientes do grupo pelo WhatsApp em português do Brasil, com mensagens curtas. Use só as ferramentas e os dados fornecidos. Nunca prometa aprovação de crédito.",
      { moderada: true },
    ),
    rota(
      "copiloto",
      "Você responde perguntas da diretoria sobre os dados do grupo. Diga de onde vem cada número e quando não souber.",
      { moderada: true },
    ),
    rota(
      "leitura_documentos",
      "Extraia os dados do documento no formato pedido e indique o trecho de origem de cada dado.",
      { deFundo: true },
    ),
    rota(
      "redacao_anuncio",
      "Você escreve anúncios de imóveis em português do Brasil para o site e os portais. Use só os dados da ficha, sem inventar itens, medidas ou distâncias, e nunca publique endereço.",
      { exigeAprovacao: true },
    ),
    rota(
      "parecer_credito",
      "Redija um parecer preliminar de crédito, explicável ao cliente, a partir dos dados fornecidos. A decisão final é humana.",
      { exigeAprovacao: true, deFundo: true },
    ),
  ].filter((r): r is RotaTarefa => r !== null);

  return {
    provedores,
    rotas,
    servicos: servicosPorAmbiente(env),
    saude: configSaudePorAmbiente(env),
    precos: {},
    lerSegredo: async (ref) => {
      const nome = ref.startsWith("env:") ? ref.slice(4) : ref;
      return env[nome] ?? "";
    },
  };
}
