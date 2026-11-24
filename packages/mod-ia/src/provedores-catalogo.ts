/**
 * Catálogo dos provedores de IA que a empresa pode ligar na tela "Cérebro e IA › Provedores".
 *
 * Ordem de preferência do grupo: modelo próprio (dados no ambiente do grupo) → Vertex AI (GCP, cobrado na conta
 * do GCP) → APIs externas pagas (Claude, ChatGPT, Gemini API paga, outros) → planos gratuitos.
 *
 * Política de dados (decisão do responsável em 24/11/2026):
 * - "gcp": o dado fica no GCP do grupo ou no servidor da empresa. Vale para qualquer tarefa.
 * - "externo": o dado sai para o fornecedor, que não treina com ele pelo contrato da API paga. Exige autorização
 *   registrada (quem, quando e por quê) ao cadastrar.
 * - "gratuito_pode_treinar": plano gratuito. O fornecedor pode usar o conteúdo para melhorar produtos (os termos
 *   da Gemini API dizem isso do uso sem cobrança). Só em tarefa sem dado pessoal (TAREFAS_SEM_DADO_PESSOAL).
 *
 * Os nomes de modelo são sugestões: mudam com frequência. A tela deixa digitar outro e testar antes de usar.
 */
import type { TipoProvedor } from "./provedores.ts";

export type PoliticaDados = "gcp" | "externo" | "gratuito_pode_treinar";

export interface ItemCatalogoProvedor {
  chave: string;
  nome: string;
  tipo: TipoProvedor;
  /** Endereço padrão da API (tipos "compativel"); a tela deixa trocar. */
  baseURL?: string;
  /** Endereço obrigatório e informado pela empresa (modelo próprio, Ollama). */
  pedeEndereco?: boolean;
  precisaChave: boolean;
  politica: PoliticaDados;
  custo: string;
  ondeObter?: string;
  modelosSugeridos: string[];
  aviso?: string;
}

export const TAREFAS_SEM_DADO_PESSOAL = ["redacao_anuncio", "ordenacao_catalogo"] as const;

export const CATALOGO_PROVEDORES: ItemCatalogoProvedor[] = [
  {
    chave: "proprio",
    nome: "Modelo próprio (llama.cpp ou vLLM com Qwen, Gemma, Llama)",
    tipo: "compativel",
    pedeEndereco: true,
    precisaChave: false,
    politica: "gcp",
    custo: "Sem custo por chamada; paga a máquina (Cloud Run com GPU ou servidor da empresa).",
    ondeObter: "pnpm ia:subir e docs/IA-LOCAL.md",
    modelosSugeridos: ["qwen3.5-9b", "qwen3.5-35b-a3b"],
  },
  {
    chave: "ollama",
    nome: "Ollama (modelos abertos gratuitos no servidor da empresa)",
    tipo: "compativel",
    baseURL: "http://localhost:11434/v1",
    pedeEndereco: true,
    precisaChave: false,
    politica: "gcp",
    custo: "Gratuito; roda na máquina da empresa.",
    ondeObter: "https://ollama.com",
    modelosSugeridos: ["qwen3", "gemma3", "llama3.2"],
    aviso: "Use o endereço do servidor da empresa. localhost só funciona com o Ollama na mesma máquina da API.",
  },
  {
    chave: "vertex",
    nome: "Gemini pela Vertex AI (GCP do grupo)",
    tipo: "vertex",
    precisaChave: false,
    politica: "gcp",
    custo: "Cobrado na conta do GCP; sem chave (a conta de serviço do Cloud Run autentica).",
    ondeObter: "scripts/ia/instalar-vertex.sh e docs/IA-PROVEDORES.md",
    modelosSugeridos: ["gemini-3.5-flash"],
    aviso: "A linha Gemini 2.5 saiu da Vertex. Confira os nomes atuais no Model Garden antes de salvar.",
  },
  {
    chave: "claude",
    nome: "Claude (Anthropic)",
    tipo: "anthropic",
    precisaChave: true,
    politica: "externo",
    custo: "Pago por uso, na conta da Anthropic.",
    ondeObter: "https://console.anthropic.com",
    modelosSugeridos: ["claude-sonnet-5-5", "claude-haiku-5-5", "claude-opus-5-5"],
  },
  {
    chave: "chatgpt",
    nome: "ChatGPT (OpenAI)",
    tipo: "openai",
    precisaChave: true,
    politica: "externo",
    custo: "Pago por uso, na conta da OpenAI.",
    ondeObter: "https://platform.openai.com/api-keys",
    modelosSugeridos: ["gpt-6.2-sol", "gpt-5.4-mini"],
  },
  {
    chave: "gemini-pago",
    nome: "Gemini API paga (Google AI Studio com faturamento)",
    tipo: "google",
    precisaChave: true,
    politica: "externo",
    custo: "Pago por uso; só é plano pago com projeto do Cloud com faturamento ativo.",
    ondeObter: "https://aistudio.google.com/apikey",
    modelosSugeridos: ["gemini-3.5-flash"],
  },
  {
    chave: "gemini-gratuito",
    nome: "Gemini API gratuita (Google AI Studio, sem faturamento)",
    tipo: "google",
    precisaChave: true,
    politica: "gratuito_pode_treinar",
    custo: "Gratuito com limite de uso.",
    ondeObter: "https://aistudio.google.com/apikey",
    modelosSugeridos: ["gemini-3.5-flash"],
    aviso:
      "No plano gratuito o Google usa o que é enviado para melhorar os produtos e pode haver revisão humana. Só serve para tarefas sem dado pessoal (anúncio, ordenação do catálogo).",
  },
  {
    chave: "groq",
    nome: "Groq (modelos abertos, tem plano gratuito)",
    tipo: "compativel",
    baseURL: "https://api.groq.com/openai/v1",
    precisaChave: true,
    politica: "gratuito_pode_treinar",
    custo: "Plano gratuito com limite; plano pago por uso.",
    ondeObter: "https://console.groq.com/keys",
    modelosSugeridos: [],
    aviso:
      "Tratado como plano gratuito: só em tarefas sem dado pessoal. Use 'Listar modelos' depois de salvar a chave.",
  },
  {
    chave: "openrouter",
    nome: "OpenRouter (vários modelos, alguns gratuitos)",
    tipo: "compativel",
    baseURL: "https://openrouter.ai/api/v1",
    precisaChave: true,
    politica: "gratuito_pode_treinar",
    custo: "Modelos gratuitos com limite e modelos pagos por uso.",
    ondeObter: "https://openrouter.ai/keys",
    modelosSugeridos: [],
    aviso: "Os modelos gratuitos podem registrar o conteúdo: só em tarefas sem dado pessoal.",
  },
  {
    chave: "mistral",
    nome: "Mistral AI (Europa)",
    tipo: "compativel",
    baseURL: "https://api.mistral.ai/v1",
    precisaChave: true,
    politica: "externo",
    custo: "Pago por uso.",
    ondeObter: "https://console.mistral.ai",
    modelosSugeridos: [],
  },
  {
    chave: "deepseek",
    nome: "DeepSeek",
    tipo: "compativel",
    baseURL: "https://api.deepseek.com/v1",
    precisaChave: true,
    politica: "externo",
    custo: "Pago por uso.",
    ondeObter: "https://platform.deepseek.com",
    modelosSugeridos: [],
    aviso: "Servidores fora do Brasil, sob outra jurisdição. Avalie a transferência internacional (LGPD, art. 33).",
  },
  {
    chave: "outro",
    nome: "Outra API compatível com a da OpenAI",
    tipo: "compativel",
    pedeEndereco: true,
    precisaChave: false,
    politica: "externo",
    custo: "Conforme o fornecedor.",
    modelosSugeridos: [],
  },
];

export const itemCatalogo = (chave: string) => CATALOGO_PROVEDORES.find((c) => c.chave === chave);

/** O provedor pode atender a tarefa pela política de dados? Devolve o motivo quando não pode. */
export function motivoBloqueioTarefa(politica: PoliticaDados, tarefa: string): string | null {
  if (politica === "gratuito_pode_treinar" && !(TAREFAS_SEM_DADO_PESSOAL as readonly string[]).includes(tarefa))
    return `Plano gratuito só atende tarefas sem dado pessoal (${TAREFAS_SEM_DADO_PESSOAL.join(", ")}).`;
  return null;
}
