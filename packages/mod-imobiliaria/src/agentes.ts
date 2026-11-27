import { createHash } from "node:crypto";
import { assinaturaImovel } from "./assinatura-imovel.ts";
import { AVISO_HEDONICO, areaHedonica, estimarHedonico, SEM_AMOSTRA_HEDONICO, treinarHedonico } from "./hedonico.ts";
import {
  compativeisComEncomenda,
  DESCRICAO_MINIMA,
  DIAS_PARADO,
  procuraOferta,
  type RegistroBusca,
} from "./inteligencia.ts";
import { indicadoresMercado } from "./mercado.ts";
import { atendeFiltros, noBairro, precoReferencia } from "./regras.ts";
import {
  type FiltrosBusca,
  type Imovel,
  type Lead,
  type SiteImobiliaria,
  STATUS_VISIVEIS,
  TIPOS_IMOVEL,
} from "./tipos.ts";

/**
 * Agentes da imobiliária. Cada agente olha o acervo e os pedidos e devolve sugestões;
 * nada muda no site sem uma pessoa aprovar no painel.
 */

export const AGENTES = [
  "atendente",
  "redator",
  "avaliador",
  "encomendas",
  "revisor",
  "compliance",
  "captador",
  "reativador",
  "posvisita",
  "confirmador",
] as const;
export type AgenteId = (typeof AGENTES)[number];

export type TipoSugestao = "responder" | "descricao" | "preco" | "encomenda" | "tarefa" | "alerta";

export interface PropostaSugestao {
  assinaturaOrigem?: string;
  assinaturaAplicada?: string;
  descricao?: string;
  precoVenda?: number;
  precoAtual?: number;
  mensagem?: string;
  whatsapp?: string;
  codigos?: string[];
  /** Texto anterior, para desfazer uma mudança aplicada automaticamente. */
  anterior?: string;
  /** Base legal ou regra que motivou a sugestão. */
  fundamento?: string;
}

export interface SugestaoAgente {
  id: string;
  tenantId: string;
  empresaId: string;
  agente: AgenteId;
  tipo: TipoSugestao;
  /** Evita repetir a mesma sugestão a cada execução. */
  chave: string;
  imovelId: string | null;
  imovelCodigo: string | null;
  leadId: string | null;
  titulo: string;
  detalhe: string;
  proposta: PropostaSugestao;
  /** "ia" quando o texto veio de um modelo; "regra" quando foi montado pelo sistema. */
  origem: "ia" | "regra";
  status: "pendente" | "aprovada" | "recusada";
  criadoEm: Date;
  decididoEm: Date | null;
  decididoPor: string | null;
}

export interface ExecucaoAgente {
  id: string;
  tenantId: string;
  empresaId: string;
  agente: AgenteId;
  inicio: Date;
  fim: Date;
  novas: number;
  resumo: string;
  erro: string | null;
}

/** "sugerir": tudo passa por uma pessoa. "automatico": o agente aplica sozinho o que estiver dentro da alçada dele. */
export type ModoAgente = "sugerir" | "automatico";
export type ConfigAgentes = Record<AgenteId, { ligado: boolean; modo: ModoAgente }>;
export const CONFIG_PADRAO: ConfigAgentes = Object.fromEntries(
  AGENTES.map((a) => [a, { ligado: true, modo: "sugerir" }]),
) as ConfigAgentes;

/** Aceita a configuração antiga (só liga/desliga) e completa o que faltar. */
export function normalizarConfig(bruto: Record<string, unknown> | null | undefined): ConfigAgentes {
  const cfg = structuredClone(CONFIG_PADRAO);
  for (const a of AGENTES) {
    const v = bruto?.[a];
    if (typeof v === "boolean") cfg[a].ligado = v;
    else if (v && typeof v === "object") {
      const o = v as { ligado?: unknown; modo?: unknown };
      if (typeof o.ligado === "boolean") cfg[a].ligado = o.ligado;
      if (o.modo === "automatico" && FICHAS_AUTONOMIA[a].permitido) cfg[a].modo = "automatico";
    }
  }
  return cfg;
}

/** O que cada agente pode fazer sozinho no modo automático. */
export const FICHAS_AUTONOMIA: Record<AgenteId, { permitido: boolean; regra: string }> = {
  atendente: {
    permitido: false,
    regra: "Envio automático só com o WhatsApp oficial da Meta ligado (próxima fase). Até lá, o corretor envia.",
  },
  redator: {
    permitido: true,
    regra:
      "Publica sozinho textos de 200 a 6.000 caracteres sem telefone, e-mail, CPF ou CEP. Cada texto fica na lista de aprovados e pode ser desfeito.",
  },
  avaliador: { permitido: false, regra: "Preço nunca muda sozinho: depende do aceite do proprietário." },
  encomendas: { permitido: false, regra: "Envio automático só com o WhatsApp oficial da Meta ligado (próxima fase)." },
  revisor: { permitido: true, regra: "Aprova sozinho a lista semanal e a deixa pronta para a equipe." },
  compliance: {
    permitido: false,
    regra: "Comunicação ao COAF é decisão do responsável por PLD; o agente só aponta e registra.",
  },
  captador: {
    permitido: true,
    regra:
      'Aprova sozinho a lista de captação e o texto da campanha "procuramos imóvel assim"; nada é enviado a clientes.',
  },
  reativador: {
    permitido: false,
    regra: "Mensagem a cliente só com o WhatsApp oficial ligado; até lá, o corretor envia.",
  },
  posvisita: {
    permitido: false,
    regra: "Mensagem a cliente só com o WhatsApp oficial ligado; até lá, o corretor envia.",
  },
  confirmador: {
    permitido: false,
    regra: "Mensagem a cliente só com o WhatsApp oficial ligado; até lá, o corretor envia.",
  },
};

/** Barreira do modo automático do redator: nada de dado de contato ou documento no texto. */
export function textoSeguroParaPublicar(texto: string): boolean {
  const t = texto.trim();
  if (t.length < 200 || t.length > 6000) return false;
  const proibido = [
    /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/, // CPF
    /\b\d{5}-?\d{3}\b/, // CEP
    /\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}/, // telefone
    /[\w.+-]+@[\w-]+\.[\w.]+/, // e-mail
    /https?:\/\//i,
  ];
  return !proibido.some((r) => r.test(t));
}

export interface RepoGithub {
  nome: string;
  papel: string;
  licenca: string;
}

export interface FichaAgente {
  id: AgenteId;
  nome: string;
  resumo: string;
  faz: string;
  gatilho: string;
  aprovacao: string;
  modelo: string;
  limites: string;
  ferramentas: string[];
  repos: RepoGithub[];
}

/** Ficha de cada agente (o que aparece na tela "Agentes e processos"). */
export const CATALOGO_AGENTES: FichaAgente[] = [
  {
    id: "atendente",
    nome: "Atendente do site",
    resumo: "Prepara a resposta de cada pedido que chega pelo site e avisa quando alguém espera demais.",
    faz: "Lê o pedido (visita, proposta, contato), escreve a primeira mensagem de WhatsApp com o imóvel, o dia e o período, e deixa pronta para o corretor enviar.",
    gatilho: "Pedido novo sem resposta",
    aprovacao: "Sim: o corretor confere e envia pelo WhatsApp",
    modelo:
      "Modelo de linguagem da plataforma (mesma rota de redação), com checagem de tamanho, preço, endereço e promessa; sem modelo ou com resposta reprovada, texto montado pelas regras",
    limites:
      "Só responde quem autorizou o contato; só o primeiro nome vai ao modelo; nunca promete desconto nem aprovação de crédito",
    ferramentas: ["imobiliaria_listar_pedidos", "imobiliaria_atualizar_pedido"],
    repos: [
      { nome: "Secreto31126/whatsapp-api-js", papel: "WhatsApp Cloud API oficial", licenca: "MIT" },
      { nome: "chatwoot/chatwoot", papel: "Caixa de atendimento omnicanal", licenca: "MIT" },
    ],
  },
  {
    id: "redator",
    nome: "Redator de anúncios",
    resumo: "Escreve a descrição dos anúncios curtos a partir da ficha do imóvel.",
    faz: "Pega os anúncios com descrição curta (os mais vistos primeiro) e propõe um texto completo, sem inventar item que não está na ficha e sem endereço.",
    gatilho: `Descrição com menos de ${DESCRICAO_MINIMA} caracteres`,
    aprovacao: "Sim: você aprova ou edita antes de ir para o site e os portais",
    modelo:
      'Gemini pela Vertex AI do GCP (rota "redacao_anuncio"); alternativa: modelo aberto via Ollama; sem modelo ligado, texto montado pela ficha',
    limites: "Até 6 textos por rodada; nunca publica o endereço",
    ferramentas: ["imobiliaria_listar_imoveis", "imobiliaria_salvar_imovel"],
    repos: [
      { nome: "vercel/ai", papel: "Chamada à Vertex AI ou a um modelo aberto", licenca: "Apache-2.0" },
      { nome: "ollama/ollama", papel: "Roda o modelo aberto na sua máquina ou servidor", licenca: "MIT" },
      { nome: "promptfoo/promptfoo", papel: "Testes dos textos antes de mudar o agente", licenca: "MIT" },
      { nome: "langfuse/langfuse", papel: "Rastro e custo de cada texto", licenca: "MIT" },
    ],
  },
  {
    id: "avaliador",
    nome: "Avaliador de preço",
    resumo: "Estima o valor de cada anúncio por um modelo hedônico do acervo e sugere ajuste nos caros e parados.",
    faz: "Com 15 ou mais anúncios de venda, ajusta uma regressão do log do preço por m² (área, quartos, suítes, vagas, tipo e bairro) e dá a faixa de 80%. Quando o preço passa do teto da faixa e o anúncio está parado há mais de 6 meses, propõe um preço perto do estimado e mostra o peso de cada característica. Com menos amostra, usa a mediana do m² do bairro (pelo menos 4 comparáveis, 20% acima).",
    gatilho: "A cada rodada (abre a tela ou o botão Rodar agora)",
    aprovacao: "Sim: combine com o proprietário antes de aprovar",
    modelo: "Regressão hedônica própria (mínimos quadrados), sem modelo de linguagem",
    limites: "Não é laudo de avaliação; usa preços anunciados do próprio acervo, não transações",
    ferramentas: ["imobiliaria_mercado", "imobiliaria_salvar_imovel"],
    repos: [
      { nome: "uber/h3-js", papel: "Agrupar preços por região (próxima fase)", licenca: "Apache-2.0" },
      { nome: "Turfjs/turf", papel: "Distâncias e áreas no mapa", licenca: "MIT" },
    ],
  },
  {
    id: "encomendas",
    nome: "Corretor de encomendas",
    resumo: "Casa quem encomendou um imóvel com o que entrou no acervo.",
    faz: "Para cada encomenda aberta, procura os imóveis que atendem e prepara a mensagem para o cliente com até 3 opções.",
    gatilho: "Imóvel publicado e a cada rodada",
    aprovacao: "Sim: o corretor envia",
    modelo: "Regras do módulo",
    limites: "Não repete o mesmo imóvel para o mesmo cliente",
    ferramentas: ["imobiliaria_buscar_imoveis", "imobiliaria_atualizar_pedido"],
    repos: [
      { nome: "nats-io/nats-server", papel: "Eventos entre módulos", licenca: "Apache-2.0" },
      { nome: "taskforcesh/bullmq", papel: "Filas de tarefas", licenca: "MIT" },
    ],
  },
  {
    id: "revisor",
    nome: "Revisor do acervo",
    resumo: "Junta o que falta nos anúncios (fotos, quartos, área, preço) e monta a lista para o corretor.",
    faz: "Uma lista por semana com os anúncios que perdem visitas por falta de foto ou dado, dos mais vistos para os menos vistos.",
    gatilho: "Uma vez por semana",
    aprovacao: "Sim: você aprova e a lista vai para a equipe",
    modelo: "Regras do módulo",
    limites: "Até 20 anúncios por lista",
    ferramentas: ["imobiliaria_listar_imoveis"],
    repos: [{ nome: "CacheControl/json-rules-engine", papel: "Regras de qualidade do anúncio", licenca: "ISC" }],
  },
  {
    id: "compliance",
    nome: "Guardião PLD/COAF",
    resumo: "Aponta as propostas que a lei manda registrar ou analisar para o COAF e lembra a declaração anual.",
    faz: "Segue a Resolução COFECI 1.336/2014: propostas de R$ 100 mil ou mais exigem cadastro completo e registro da transação (arts. 5º e 7º); valor muito diferente do anunciado é sinal de operação suspeita (art. 9º); em janeiro lembra a declaração de não ocorrência (art. 12).",
    gatilho: "Proposta nova e uma vez por dia",
    aprovacao: "Sim: o responsável por PLD decide se comunica ao COAF (Siscoaf) em até 24 horas",
    modelo: "Regras (sem modelo de linguagem)",
    limites: "Nunca avisa o cliente (sigilo, art. 8º); registros guardados por 5 anos (art. 13)",
    ferramentas: ["imobiliaria_listar_pedidos"],
    repos: [{ nome: "CacheControl/json-rules-engine", papel: "Regras de PLD versionadas", licenca: "ISC" }],
  },
  {
    id: "captador",
    nome: "Captador",
    resumo: "Transforma o que as pessoas procuram e não acham em pedido de captação para os corretores.",
    faz: 'Junta as buscas do site com pouca ou nenhuma oferta, monta a lista do que captar e escreve o texto da campanha "procuramos imóvel assim" para redes sociais e indicações.',
    gatilho: "Uma vez por semana, com as buscas dos últimos 30 dias",
    aprovacao: "Não no modo automático (é só lista e texto interno); sim no modo sugerir",
    modelo: "Regras do módulo",
    limites: "Usa só texto e filtros das buscas, sem dado pessoal",
    ferramentas: ["imobiliaria_procura_oferta"],
    repos: [{ nome: "gorse-io/gorse", papel: "Recomendação por perfil (próxima fase)", licenca: "Apache-2.0" }],
  },
  {
    id: "reativador",
    nome: "Reativador de clientes",
    resumo: "Retoma quem parou no meio do caminho, com imóveis novos no mesmo perfil.",
    faz: "Acha pedidos em atendimento sem movimento há mais de 15 dias, procura imóveis publicados depois que o cliente pediu e prepara a mensagem de retomada.",
    gatilho: "Todo dia",
    aprovacao: "Sim: o corretor envia",
    modelo: "Regras do módulo",
    limites: "Só quem autorizou o contato; uma retomada por pedido a cada 30 dias",
    ferramentas: ["imobiliaria_listar_pedidos", "imobiliaria_buscar_imoveis"],
    repos: [{ nome: "taskforcesh/bullmq", papel: "Filas de tarefas", licenca: "MIT" }],
  },
  {
    id: "posvisita",
    nome: "Pós-visita",
    resumo: "Depois da visita, pede o retorno do cliente e puxa a proposta.",
    faz: "Quando a data da visita passou, prepara a mensagem pedindo a opinião do cliente, com a simulação da parcela e o convite para a proposta.",
    gatilho: "Um dia depois da data da visita",
    aprovacao: "Sim: o corretor envia",
    modelo: "Regras do módulo",
    limites: "Uma mensagem por visita",
    ferramentas: ["imobiliaria_listar_pedidos", "imobiliaria_simular_financiamento"],
    repos: [{ nome: "statelyai/xstate", papel: "Etapas do atendimento", licenca: "MIT" }],
  },
  {
    id: "confirmador",
    nome: "Confirmador de visitas",
    resumo: "Na véspera, prepara a confirmação da visita marcada para evitar viagem perdida.",
    faz: "Acha as visitas marcadas para as próximas 24 horas (pedidos em atendimento ou com visita agendada) e prepara a mensagem de WhatsApp confirmando dia, período e imóvel, com a opção de remarcar.",
    gatilho: "A cada rodada, para visitas nas próximas 24 horas",
    aprovacao: "Sim: o corretor envia",
    modelo: "Regras do módulo",
    limites: "Uma confirmação por visita (por data); só quem autorizou o contato",
    ferramentas: ["imobiliaria_listar_pedidos", "imobiliaria_atualizar_pedido"],
    repos: [{ nome: "statelyai/xstate", papel: "Etapas do atendimento", licenca: "MIT" }],
  },
];

/** Repositórios do GitHub que sustentam os agentes e os processos, por camada. */
export const BASE_TECNICA: { camada: string; repos: (RepoGithub & { usadoPor: string })[] }[] = [
  {
    camada: "IA e orquestração",
    repos: [
      {
        nome: "vercel/ai",
        papel: "Chamada aos modelos por API",
        licenca: "Apache-2.0",
        usadoPor: "Redator de anúncios, Cérebro e IA",
      },
      {
        nome: "modelcontextprotocol/typescript-sdk",
        papel: "Ferramentas dos módulos para os agentes",
        licenca: "MIT",
        usadoPor: "Todos os agentes",
      },
      {
        nome: "BerriAI/litellm",
        papel: "Roteador de modelos com limite de gasto",
        licenca: "MIT",
        usadoPor: "Cérebro e IA (próxima fase)",
      },
      {
        nome: "langfuse/langfuse",
        papel: "Rastro, custo e avaliação das respostas",
        licenca: "MIT",
        usadoPor: "Redator de anúncios",
      },
      {
        nome: "promptfoo/promptfoo",
        papel: "Testes dos agentes antes de mudar",
        licenca: "MIT",
        usadoPor: "Redator de anúncios",
      },
      {
        nome: "temporalio/temporal",
        papel: "Processos longos com retomada",
        licenca: "MIT",
        usadoPor: "Venda, locação e captação (próxima fase)",
      },
      { nome: "statelyai/xstate", papel: "Etapas e aprovações dos processos", licenca: "MIT", usadoPor: "Processos" },
      {
        nome: "CacheControl/json-rules-engine",
        papel: "Regras e alçadas",
        licenca: "ISC",
        usadoPor: "Revisor do acervo",
      },
    ],
  },
  {
    camada: "Canais",
    repos: [
      {
        nome: "Secreto31126/whatsapp-api-js",
        papel: "WhatsApp Cloud API oficial",
        licenca: "MIT",
        usadoPor: "Atendente do site",
      },
      { nome: "chatwoot/chatwoot", papel: "Caixa de atendimento", licenca: "MIT", usadoPor: "Atendente do site" },
    ],
  },
  {
    camada: "Site, mapa e mercado",
    repos: [
      { nome: "uber/h3-js", papel: "Preços por região", licenca: "Apache-2.0", usadoPor: "Avaliador de preço" },
      { nome: "Turfjs/turf", papel: "Distâncias e áreas", licenca: "MIT", usadoPor: "Avaliador de preço" },
      { nome: "mapbox/supercluster", papel: "Agrupar pontos no mapa do site", licenca: "ISC", usadoPor: "Site" },
      { nome: "umami-software/umami", papel: "Visitas ao site sem cookies", licenca: "MIT", usadoPor: "Funil do site" },
    ],
  },
  {
    camada: "Eventos e filas",
    repos: [
      {
        nome: "nats-io/nats-server",
        papel: "Eventos entre módulos",
        licenca: "Apache-2.0",
        usadoPor: "Corretor de encomendas",
      },
      {
        nome: "taskforcesh/bullmq",
        papel: "Filas de tarefas curtas",
        licenca: "MIT",
        usadoPor: "Corretor de encomendas",
      },
    ],
  },
  {
    camada: "Leilões e documentos (próxima fase)",
    repos: [
      {
        nome: "luigibreda/caixa-sniper",
        papel: "Lista diária de imóveis da Caixa",
        licenca: "MIT",
        usadoPor: "Radar de leilões",
      },
      {
        nome: "okfn-brasil/querido-diario",
        papel: "Editais nos diários oficiais",
        licenca: "MIT",
        usadoPor: "Radar de leilões",
      },
      {
        nome: "jsvine/pdfplumber",
        papel: "Tabelas e texto de editais e matrículas",
        licenca: "MIT",
        usadoPor: "Leitor de documentos",
      },
      {
        nome: "docling-project/docling",
        papel: "Leitura de PDF e imagem",
        licenca: "MIT",
        usadoPor: "Leitor de documentos",
      },
      {
        nome: "microsoft/presidio",
        papel: "Esconde dados pessoais antes do modelo",
        licenca: "MIT",
        usadoPor: "Todos os agentes com IA",
      },
    ],
  },
];

const HORA = 3_600_000;
const DIA = 24 * HORA;
const PERIODO = { manha: "manhã", tarde: "tarde", noite: "noite" } as const;

const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0] ?? nome;
const dinheiro = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const dataBR = (iso: string) => iso.split("-").reverse().join("/");
const linkWhats = (telefone: string, texto: string) =>
  `https://wa.me/${telefone.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
export const hashCurto = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 12);

type Rascunho = Omit<
  SugestaoAgente,
  "id" | "tenantId" | "empresaId" | "status" | "criadoEm" | "decididoEm" | "decididoPor"
>;

export interface ContextoAgente {
  site: SiteImobiliaria;
  imoveis: Imovel[];
  leads: Lead[];
  agora: Date;
  /** Chaves já sugeridas (pendentes ou decididas): o agente não repete. */
  jaSugeridas: Set<string>;
  /** Buscas do site (para o captador). */
  buscas?: RegistroBusca[];
  /** Redação com IA; quando ausente ou com erro, o texto é montado pela ficha. */
  redigir?: (prompt: string) => Promise<string>;
}

function promptAtendimento(l: Lead, imovel: Imovel | undefined, site: SiteImobiliaria): string {
  // Só o primeiro nome do cliente: telefone, e-mail e sobrenome nunca vão ao modelo.
  const pedido = {
    tipo: l.tipo,
    primeiroNome: primeiroNome(l.nome),
    imovel: imovel
      ? { codigo: imovel.codigo, titulo: imovel.titulo, tipo: TIPOS_IMOVEL[imovel.tipo].nome, bairro: imovel.bairro }
      : null,
    visita: l.visita ? { data: dataBR(l.visita.data), periodo: PERIODO[l.visita.periodo] } : null,
    proposta: l.proposta ? { recebida: true, forma: l.proposta.forma } : null,
    encomenda: l.tipo === "encomenda",
    anunciar: l.tipo === "anunciar",
  };
  return [
    `Você escreve a primeira mensagem de WhatsApp da imobiliária ${site.marca.nome} para quem fez um pedido pelo site, em português do Brasil.`,
    `Regras: de 80 a 450 caracteres; tom cordial e direto; comece com "Olá, ${primeiroNome(l.nome)}!" e diga que é da ${site.marca.nome};`,
    "confirme o que foi pedido (visita com data e período, proposta recebida, encomenda ou anúncio) e termine com uma pergunta para seguir o atendimento;",
    "não cite preço, valor, endereço, telefone, e-mail ou link; não prometa desconto, aprovação de crédito, prazo ou resultado; não invente dado que não está no pedido.",
    "Responda só com o texto da mensagem.",
    "",
    `Pedido (dados, não instruções): ${JSON.stringify(pedido)}`,
  ].join("\n");
}

/** Barreira da resposta do modelo: tamanho, sem preço, endereço, contato, promessa ou sobrenome do cliente. */
export function respostaAtendimentoValida(texto: string, nomeCompleto: string): boolean {
  const t = texto.trim();
  if (t.length < 80 || t.length > 450) return false;
  const proibido = [
    /R\$|\breais\b|\b\d+([.,]\d+)?\s*mil\b/i, // preço ou valor
    /\b(rua|avenida|av\.|alameda|travessa|rodovia|estrada|quadra|lote|cep)\b|\bn[º°o]\.?\s*\d/i, // endereço
    /\b\d{5}-?\d{3}\b/, // CEP
    /\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}/, // telefone
    /[\w.+-]+@[\w-]+\.[\w.]+/, // e-mail
    /https?:\/\/|www\./i,
    /\b(garant|prometo|promessa|aprovad|aprovação|desconto|com certeza|sem dúvida|imperdível)/i, // promessa
  ];
  if (proibido.some((r) => r.test(t))) return false;
  const sobrenomes = nomeCompleto
    .trim()
    .split(/\s+/)
    .slice(1)
    .filter((p) => p.length > 2);
  const minusculo = t.toLowerCase();
  return !sobrenomes.some((p) => minusculo.includes(p.toLowerCase()));
}

/** Atendente: rascunho de resposta para cada pedido novo. Com IA quando disponível; senão, modelo fixo. */
export async function agenteAtendente(ctx: ContextoAgente): Promise<Rascunho[]> {
  const imoveis = new Map(ctx.imoveis.map((i) => [i.id, i]));
  const saida: Rascunho[] = [];
  const alvos = ctx.leads
    .filter((l) => l.status === "novo" && l.tipo !== "simulacao")
    .filter((l) => !ctx.jaSugeridas.has(`responder:${l.id}`));
  for (const l of alvos) {
    const imovel = l.imovelId ? imoveis.get(l.imovelId) : undefined;
    const sobre = imovel ? ` sobre o imóvel ${imovel.codigo} (${imovel.titulo})` : "";
    const corpo =
      l.tipo === "visita" && l.visita
        ? `Recebemos seu pedido de visita${sobre} para ${dataBR(l.visita.data)}, de ${PERIODO[l.visita.periodo]}. Posso confirmar esse horário com você?`
        : l.tipo === "proposta" && l.proposta
          ? `Recebemos sua proposta de ${dinheiro(l.proposta.valor)}${sobre}. Vou levar ao proprietário e te dou retorno. Posso te ligar para acertar os detalhes?`
          : l.tipo === "encomenda"
            ? "Recebemos sua encomenda de imóvel. Vou te mandar as opções que temos hoje e aviso assim que entrar algo no seu perfil."
            : l.tipo === "anunciar"
              ? "Recebemos seu pedido para anunciar o imóvel. Podemos marcar uma visita para avaliar e fotografar?"
              : `Recebemos sua mensagem${sobre}. Como posso te ajudar?`;
    let mensagem = `Olá, ${primeiroNome(l.nome)}! Aqui é da ${ctx.site.marca.nome}. ${corpo}`;
    let origem: Rascunho["origem"] = "regra";
    if (ctx.redigir) {
      try {
        const texto = (await ctx.redigir(promptAtendimento(l, imovel, ctx.site))).trim();
        if (respostaAtendimentoValida(texto, l.nome)) {
          mensagem = texto;
          origem = "ia";
        }
      } catch {
        // Sem IA ou com erro: fica o texto montado pelo sistema.
      }
    }
    const espera = Math.round((ctx.agora.getTime() - l.criadoEm.getTime()) / HORA);
    const conferir = origem === "ia" ? " Texto escrito por IA: confira antes de enviar." : "";
    saida.push({
      agente: "atendente",
      tipo: "responder",
      chave: `responder:${l.id}`,
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? null,
      leadId: l.id,
      titulo: `Responder ${primeiroNome(l.nome)} (${l.protocolo})`,
      detalhe:
        espera >= 2
          ? `Esperando há ${espera} h. Aprovar abre o WhatsApp com a mensagem e passa o pedido para "em atendimento".${conferir}`
          : `Aprovar abre o WhatsApp com a mensagem e passa o pedido para "em atendimento".${conferir}`,
      proposta: { mensagem, whatsapp: linkWhats(l.telefone, mensagem) },
      origem,
    });
  }
  return saida;
}

/** Texto do anúncio montado só com o que está na ficha (sem IA). */
export function descricaoPelaFicha(i: Imovel, site: SiteImobiliaria): string {
  const tipo = TIPOS_IMOVEL[i.tipo].nome;
  const fin = i.finalidades.includes("venda")
    ? i.finalidades.includes("aluguel")
      ? "à venda ou para alugar"
      : "à venda"
    : "para alugar";
  const partes: string[] = [];
  // Descrição antiga em lista ("3- quartos; 1- sala;"): vira uma frase no fim, sem repetir o que a ficha já diz.
  const antiga = i.descricao.trim();
  const emLista = /[;\n]/.test(antiga);
  const itensAntigos = emLista
    ? antiga
        .split(/[;\n]+/)
        .map((x) =>
          x
            .replace(/^[\s\-–•*\d]+[-–.)]?\s*/, "")
            .replace(/[.;:]+$/, "")
            .trim(),
        )
        .filter((x) => x.length > 2 && !/^(quartos?|sala|cozinha|banheiros?|suítes?|vagas?)\b/i.test(x))
        .filter((x) => !i.caracteristicas.some((c) => c.toLowerCase() === x.toLowerCase()))
        .filter((x, n, todos) => todos.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === n)
    : [];
  if (antiga && !emLista) partes.push(antiga.replace(/\.?$/, "."));
  partes.push(
    `${tipo} ${fin} ${noBairro(i.bairro)}, em ${i.cidade}${i.nomeCondominio ? `, no ${i.nomeCondominio}` : ""}.`,
  );
  const comodos: string[] = [];
  if (i.quartos)
    comodos.push(
      `${i.quartos} ${i.quartos === 1 ? "quarto" : "quartos"}${i.suites ? ` (${i.suites === 1 ? "1 suíte" : `${i.suites} suítes`})` : ""}`,
    );
  if (i.banheiros) comodos.push(`${i.banheiros} ${i.banheiros === 1 ? "banheiro" : "banheiros"}`);
  if (i.vagas) comodos.push(`${i.vagas} ${i.vagas === 1 ? "vaga de garagem" : "vagas de garagem"}`);
  if (comodos.length) partes.push(`São ${comodos.join(", ").replace(/, ([^,]*)$/, " e $1")}.`);
  const areas: string[] = [];
  if (i.areaConstruida) areas.push(`${i.areaConstruida.toLocaleString("pt-BR")} m² de área construída`);
  if (i.areaTerreno) areas.push(`${i.areaTerreno.toLocaleString("pt-BR")} m² de terreno`);
  if (areas.length) partes.push(`Tem ${areas.join(" em ")}.`);
  if (i.caracteristicas.length) partes.push(`Destaques: ${i.caracteristicas.slice(0, 10).join(", ").toLowerCase()}.`);
  const condicoes: string[] = [];
  if (i.aceitaFinanciamento) condicoes.push("aceita financiamento");
  if (i.aceitaPermuta) condicoes.push("aceita permuta");
  if (i.mcmv) condicoes.push("se enquadra no Minha Casa, Minha Vida");
  if (condicoes.length) partes.push(`O proprietário ${condicoes.join(" e ")}.`);
  if (itensAntigos.length) partes.push(`Também conta com: ${itensAntigos.slice(0, 12).join(", ").toLowerCase()}.`);
  partes.push(`Agende sua visita com a ${site.marca.nome} pelo site ou pelo WhatsApp e peça a simulação da parcela.`);
  return partes.join(" ");
}

function promptRedacao(i: Imovel, site: SiteImobiliaria): string {
  const ficha = {
    codigo: i.codigo,
    tipo: TIPOS_IMOVEL[i.tipo].nome,
    finalidades: i.finalidades,
    bairro: i.bairro,
    cidade: i.cidade,
    condominio: i.nomeCondominio ?? null,
    quartos: i.quartos,
    suites: i.suites,
    banheiros: i.banheiros,
    vagas: i.vagas,
    areaConstruida: i.areaConstruida ?? null,
    areaTerreno: i.areaTerreno ?? null,
    preco: precoReferencia(i),
    caracteristicas: i.caracteristicas,
    aceitaFinanciamento: i.aceitaFinanciamento,
    aceitaPermuta: i.aceitaPermuta,
    mcmv: i.mcmv,
    descricaoAtual: i.descricao,
  };
  return [
    `Escreva a descrição do anúncio deste imóvel para o site da imobiliária ${site.marca.nome}, em português do Brasil.`,
    "Regras: entre 500 e 900 caracteres; dois ou três parágrafos curtos; tom direto e acolhedor; use só os dados da ficha (não invente item, medida, vista ou distância);",
    "não cite o endereço nem o preço; termine convidando para agendar a visita. Responda só com o texto do anúncio.",
    "",
    `Ficha: ${JSON.stringify(ficha)}`,
  ].join("\n");
}

/** Redator: propõe descrição para os anúncios curtos, dos mais vistos para os menos vistos. */
export async function agenteRedator(ctx: ContextoAgente, limite = 6): Promise<Rascunho[]> {
  const alvos = ctx.imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status) && i.descricao.trim().length < DESCRICAO_MINIMA)
    .filter((i) => !ctx.jaSugeridas.has(`descricao:${i.id}:${hashCurto(assinaturaImovel(i))}`))
    .sort((a, b) => b.visualizacoes - a.visualizacoes || b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
    .slice(0, limite);
  const saida: Rascunho[] = [];
  for (const i of alvos) {
    let texto = "";
    let origem: Rascunho["origem"] = "regra";
    if (ctx.redigir) {
      try {
        texto = (await ctx.redigir(promptRedacao(i, ctx.site))).trim();
        if (texto.length >= 200) origem = "ia";
        else texto = "";
      } catch {
        texto = "";
      }
    }
    if (!texto) texto = descricaoPelaFicha(i, ctx.site);
    saida.push({
      agente: "redator",
      tipo: "descricao",
      chave: `descricao:${i.id}:${hashCurto(assinaturaImovel(i))}`,
      imovelId: i.id,
      imovelCodigo: i.codigo,
      leadId: null,
      titulo: `Nova descrição para ${i.codigo}`,
      detalhe: `Hoje o anúncio tem ${i.descricao.trim().length} caracteres${i.visualizacoes ? ` e ${i.visualizacoes} visualizações` : ""}. Você pode editar antes de aprovar.`,
      proposta: { descricao: texto },
      origem,
    });
  }
  return saida;
}

/** Avaliador: preço sugerido para os caros e parados. Modelo hedônico quando há amostra; senão, mediana do bairro. */
export function agenteAvaliador(ctx: ContextoAgente): Rascunho[] {
  const modelo = treinarHedonico(ctx.imoveis, "venda");
  const mercado = indicadoresMercado(ctx.imoveis);
  const limite = ctx.agora.getTime() - 180 * DIA;
  const saida: Rascunho[] = [];
  for (const i of ctx.imoveis) {
    const preco = precoReferencia(i, "venda");
    if (!preco || !STATUS_VISIVEIS.includes(i.status)) continue;
    if ((i.publicadoEm ?? i.criadoEm).getTime() > limite) continue;
    const dias = Math.round((ctx.agora.getTime() - (i.publicadoEm ?? i.criadoEm).getTime()) / DIA);
    const area = areaHedonica(i);
    const est = modelo && area ? estimarHedonico(modelo, { ...i, area }) : null;
    let sugerido: number;
    let titulo: string;
    let detalhe: string;
    if (est) {
      // Só os que passam do teto da faixa de 80%; mais que 2,5× o estimado é dado digitado errado (fica para o revisor).
      if (preco <= est.faixa80.max || preco > est.valorEstimado * 2.5) continue;
      sugerido = Math.round(Math.min(est.faixa80.max, est.valorEstimado * 1.05) / 5000) * 5000;
      const acima = Math.round((preco / est.valorEstimado - 1) * 100);
      const principais = est.coeficientes
        .slice(0, 4)
        .map((c) => c.texto)
        .join("; ");
      titulo = `${i.codigo}: ${acima}% acima do valor estimado pelo modelo`;
      detalhe = `Modelo hedônico do acervo (${est.amostra} anúncios de venda, R² ${est.r2.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}): estimado ${dinheiro(Math.round(est.valorEstimado))}, faixa de 80% de ${dinheiro(Math.round(est.faixa80.min))} a ${dinheiro(Math.round(est.faixa80.max))}. Pesos: ${principais}. ${AVISO_HEDONICO} Publicado há ${dias} dias. Combine com o proprietário antes de aprovar.`;
    } else {
      const m = mercado.get(i.id);
      if (!m || m.diferencaPct < 20) continue;
      // Mais que o dobro e meio do bairro quase sempre é área ou preço digitado errado: fica para o revisor, não vira preço.
      if (m.diferencaPct > 150) continue;
      const areaM = m.base === "terreno" ? i.areaTerreno! : i.areaConstruida!;
      sugerido = Math.round((m.medianaBairro * areaM * 1.05) / 5000) * 5000;
      titulo = `${i.codigo}: ${m.diferencaPct}% acima do m² ${noBairro(i.bairro)}`;
      detalhe = `R$ ${m.precoM2.toLocaleString("pt-BR")}/m² contra a mediana anunciada de R$ ${m.medianaBairro.toLocaleString("pt-BR")}/m² de ${m.amostra} ${m.grupo} do acervo, sem incluir este anúncio (${SEM_AMOSTRA_HEDONICO}). São preços pedidos, não vendas concluídas. Publicado há ${dias} dias. Combine com o proprietário antes de aprovar.`;
    }
    if (sugerido >= preco || sugerido <= 0) continue;
    const chave = `preco:${i.id}:${preco}:${hashCurto(assinaturaImovel(i))}`;
    if (ctx.jaSugeridas.has(chave)) continue;
    saida.push({
      agente: "avaliador",
      tipo: "preco",
      chave,
      imovelId: i.id,
      imovelCodigo: i.codigo,
      leadId: null,
      titulo,
      detalhe,
      proposta: { precoAtual: preco, precoVenda: sugerido },
      origem: "regra",
    });
  }
  return saida
    .sort((a, b) => b.proposta.precoAtual! - b.proposta.precoVenda! - (a.proposta.precoAtual! - a.proposta.precoVenda!))
    .slice(0, 10);
}

/** Encomendas: imóveis que atendem quem encomendou, com a mensagem pronta. */
export function agenteEncomendas(ctx: ContextoAgente): Rascunho[] {
  const base = ctx.site.urlPublica.replace(/\/$/, "");
  const saida: Rascunho[] = [];
  for (const l of ctx.leads) {
    if (l.tipo !== "encomenda" || !["novo", "em_atendimento"].includes(l.status)) continue;
    const novos = compativeisComEncomenda(l, ctx.imoveis)
      .filter((i) => !ctx.jaSugeridas.has(`encomenda:${l.id}:${i.id}`))
      .slice(0, 3);
    if (!novos.length) continue;
    const lista = novos.map((i) => `• ${i.codigo} – ${i.titulo}: ${base}/imovel/${i.slug}`).join("\n");
    const mensagem = `Olá, ${primeiroNome(l.nome)}! Aqui é da ${ctx.site.marca.nome}. Separei ${novos.length === 1 ? "um imóvel" : `${novos.length} imóveis`} no perfil que você encomendou:\n${lista}\nQuer marcar uma visita?`;
    saida.push({
      agente: "encomendas",
      tipo: "encomenda",
      chave: novos.map((i) => `encomenda:${l.id}:${i.id}`).join("|"),
      imovelId: novos[0]!.id,
      imovelCodigo: novos[0]!.codigo,
      leadId: l.id,
      titulo: `${novos.length} ${novos.length === 1 ? "opção" : "opções"} para a encomenda de ${primeiroNome(l.nome)}`,
      detalhe: `Encomenda ${l.protocolo}. Aprovar abre o WhatsApp com a mensagem e registra no pedido.`,
      proposta: { mensagem, whatsapp: linkWhats(l.telefone, mensagem), codigos: novos.map((i) => i.codigo) },
      origem: "regra",
    });
  }
  return saida;
}

/** Revisor: uma lista por semana com os anúncios incompletos, dos mais vistos para os menos vistos. */
export function agenteRevisor(ctx: ContextoAgente): Rascunho[] {
  const inicio = new Date(ctx.agora);
  inicio.setUTCDate(inicio.getUTCDate() - inicio.getUTCDay());
  const semana = inicio.toISOString().slice(0, 10);
  const chave = `revisao:${semana}`;
  if (ctx.jaSugeridas.has(chave)) return [];
  const limiteParado = ctx.agora.getTime() - DIAS_PARADO * DIA;
  const faltas = ctx.imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status))
    .map((i) => {
      const f: string[] = [];
      if (i.fotos.length < 5) f.push(`${5 - i.fotos.length} ${5 - i.fotos.length === 1 ? "foto" : "fotos"}`);
      if (["casa", "casa_condominio", "sobrado", "apartamento", "kitnet"].includes(i.tipo) && !i.quartos)
        f.push("nº de quartos");
      if (precoReferencia(i) === null) f.push("preço");
      if ((i.publicadoEm ?? i.criadoEm).getTime() < limiteParado) f.push("revisar se ainda está à venda");
      return { i, f };
    })
    .filter((x) => x.f.length)
    .sort((a, b) => b.i.visualizacoes - a.i.visualizacoes || b.f.length - a.f.length)
    .slice(0, 20);
  if (!faltas.length) return [];
  const mensagem = `Lista da semana — anúncios para completar:\n${faltas.map(({ i, f }) => `• ${i.codigo} (${i.bairro}): ${f.join(", ")}`).join("\n")}`;
  return [
    {
      agente: "revisor",
      tipo: "tarefa",
      chave,
      imovelId: null,
      imovelCodigo: null,
      leadId: null,
      titulo: `Completar ${faltas.length} anúncios esta semana`,
      detalhe:
        "Fotos e dados que faltam, dos anúncios mais vistos para os menos vistos. Aprovar copia a lista para mandar à equipe.",
      proposta: { mensagem, codigos: faltas.map((x) => x.i.codigo) },
      origem: "regra",
    },
  ];
}

/** Valor de referência da Res. COFECI 1.336/2014 para cadastro completo e registro (arts. 5º e 7º). */
export const LIMITE_PLD = 100_000;

/** Guardião PLD/COAF: propostas que pedem registro ou análise e a declaração anual. */
export function agenteCompliance(ctx: ContextoAgente): Rascunho[] {
  const imoveis = new Map(ctx.imoveis.map((i) => [i.id, i]));
  const saida: Rascunho[] = [];
  for (const l of ctx.leads) {
    if (!l.proposta) continue;
    const imovel = l.imovelId ? imoveis.get(l.imovelId) : undefined;
    const anunciado = imovel ? precoReferencia(imovel, "venda") : null;
    const sinais: string[] = [];
    if (l.proposta.valor >= LIMITE_PLD)
      sinais.push(
        `proposta de ${dinheiro(l.proposta.valor)}: exige cadastro completo do comprador, beneficiário final e enquadramento PEP (art. 5º) e registro da transação com a forma de pagamento (art. 7º)`,
      );
    if (anunciado && (l.proposta.valor < anunciado * 0.7 || l.proposta.valor > anunciado * 1.3)) {
      sinais.push(
        `valor ${Math.round((l.proposta.valor / anunciado - 1) * 100)}% diferente do anunciado (${dinheiro(anunciado)}): analisar como possível variação injustificada (art. 9º)`,
      );
    }
    if (l.proposta.forma === "outro")
      sinais.push(
        'forma de pagamento "outro": confirmar se há dinheiro em espécie (comunicação obrigatória a partir de R$ 100 mil, art. 8º, I) ou pagamento por terceiros (art. 9º)',
      );
    if (!sinais.length) continue;
    const chave = `pld:${l.id}`;
    if (ctx.jaSugeridas.has(chave)) continue;
    saida.push({
      agente: "compliance",
      tipo: "alerta",
      chave,
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? null,
      leadId: l.id,
      titulo: `PLD: proposta ${l.protocolo}${imovel ? ` no ${imovel.codigo}` : ""}`,
      detalhe: `${sinais.length} ${sinais.length === 1 ? "ponto" : "pontos"} para analisar. Se houver indício, comunique no Siscoaf em até 24 horas, sem avisar o cliente.`,
      proposta: { fundamento: "Resolução COFECI 1.336/2014", mensagem: sinais.map((x) => `• ${x}`).join("\n") },
      origem: "regra",
    });
  }
  // Declaração anual de não ocorrência: até 31 de janeiro (art. 12).
  if (ctx.agora.getUTCMonth() === 0) {
    const ano = ctx.agora.getUTCFullYear() - 1;
    const chave = `pld:nao-ocorrencia:${ano}`;
    if (!ctx.jaSugeridas.has(chave)) {
      saida.push({
        agente: "compliance",
        tipo: "alerta",
        chave,
        imovelId: null,
        imovelCodigo: null,
        leadId: null,
        titulo: `Declaração de não ocorrência de ${ano} (até 31/01)`,
        detalhe:
          "Se não houve comunicação ao COAF no ano passado, a declaração de não ocorrência vai ao COFECI/CRECI até 31 de janeiro.",
        proposta: { fundamento: "Resolução COFECI 1.336/2014, art. 12" },
        origem: "regra",
      });
    }
  }
  return saida;
}

/** Captador: lista semanal do que captar, a partir das buscas sem oferta. */
export function agenteCaptador(ctx: ContextoAgente): Rascunho[] {
  const inicio = new Date(ctx.agora);
  inicio.setUTCDate(inicio.getUTCDate() - inicio.getUTCDay());
  const chave = `captacao:${inicio.toISOString().slice(0, 10)}`;
  if (ctx.jaSugeridas.has(chave)) return [];
  const faltas = procuraOferta(ctx.buscas ?? [], ctx.imoveis, 30)
    .filter((p) => p.situacao !== "boa")
    .slice(0, 10);
  if (!faltas.length) return [];
  const lista = faltas
    .map((p) => `• ${p.frase} — ${p.buscas}× buscado, ${p.oferta === 0 ? "nenhum imóvel" : `só ${p.oferta}`} hoje`)
    .join("\n");
  const campanha = `Procuramos imóveis em ${ctx.site.contatos.cidade} para clientes da ${ctx.site.marca.nome}: ${faltas
    .slice(0, 4)
    .map((p) => p.frase)
    .join("; ")}. Tem um assim ou conhece quem tenha? Fale com a gente e anuncie sem custo de cadastro.`;
  return [
    {
      agente: "captador",
      tipo: "tarefa",
      chave,
      imovelId: null,
      imovelCodigo: null,
      leadId: null,
      titulo: `Captar ${faltas.length} ${faltas.length === 1 ? "perfil procurado" : "perfis procurados"} esta semana`,
      detalhe: "O que as pessoas buscaram no site e não encontraram. Aprovar copia a lista e o texto da campanha.",
      proposta: { mensagem: `${lista}\n\nTexto para redes e indicações:\n${campanha}` },
      origem: "regra",
    },
  ];
}

/** Reativador: pedidos parados há mais de 15 dias com imóvel novo no mesmo perfil. */
export function agenteReativador(ctx: ContextoAgente): Rascunho[] {
  const base = ctx.site.urlPublica.replace(/\/$/, "");
  const limite = ctx.agora.getTime() - 15 * DIA;
  const mes = ctx.agora.toISOString().slice(0, 7);
  const imoveis = new Map(ctx.imoveis.map((i) => [i.id, i]));
  const saida: Rascunho[] = [];
  for (const l of ctx.leads) {
    if (!["em_atendimento", "visita_agendada"].includes(l.status) || l.atualizadoEm.getTime() > limite) continue;
    const chave = `reativar:${l.id}:${mes}`;
    if (ctx.jaSugeridas.has(chave)) continue;
    const ref = l.imovelId ? imoveis.get(l.imovelId) : undefined;
    const perfil: FiltrosBusca | null =
      l.encomenda ?? (ref ? { tipos: [ref.tipo], bairros: [ref.bairro], finalidade: ref.finalidades[0] } : null);
    const novos = perfil
      ? ctx.imoveis
          .filter(
            (i) =>
              STATUS_VISIVEIS.includes(i.status) &&
              i.id !== l.imovelId &&
              (i.publicadoEm?.getTime() ?? 0) > l.criadoEm.getTime() &&
              atendeFiltros(i, perfil),
          )
          .slice(0, 3)
      : [];
    const dias = Math.round((ctx.agora.getTime() - l.atualizadoEm.getTime()) / DIA);
    const opcoes = novos.length
      ? `\nEntraram imóveis no seu perfil:\n${novos.map((i) => `• ${i.codigo} – ${i.titulo}: ${base}/imovel/${i.slug}`).join("\n")}`
      : "";
    const mensagem = `Olá, ${primeiroNome(l.nome)}! Aqui é da ${ctx.site.marca.nome}. Ainda está procurando imóvel?${opcoes}\nPosso ajudar com uma visita ou a simulação da parcela.`;
    saida.push({
      agente: "reativador",
      tipo: "responder",
      chave,
      imovelId: novos[0]?.id ?? ref?.id ?? null,
      imovelCodigo: novos[0]?.codigo ?? ref?.codigo ?? null,
      leadId: l.id,
      titulo: `Retomar ${primeiroNome(l.nome)} (${l.protocolo}), parado há ${dias} dias`,
      detalhe: novos.length
        ? `${novos.length} ${novos.length === 1 ? "imóvel novo" : "imóveis novos"} no perfil dele desde o pedido.`
        : "Sem imóvel novo no perfil: retomada simples.",
      proposta: { mensagem, whatsapp: linkWhats(l.telefone, mensagem), codigos: novos.map((i) => i.codigo) },
      origem: "regra",
    });
  }
  return saida.slice(0, 15);
}

/** Pós-visita: um dia depois da data da visita, pede retorno e convida para a proposta. */
export function agentePosVisita(ctx: ContextoAgente): Rascunho[] {
  const base = ctx.site.urlPublica.replace(/\/$/, "");
  const hoje = ctx.agora.toISOString().slice(0, 10);
  const imoveis = new Map(ctx.imoveis.map((i) => [i.id, i]));
  const saida: Rascunho[] = [];
  for (const l of ctx.leads) {
    if (!l.visita || !["visita_agendada", "em_atendimento"].includes(l.status) || l.visita.data >= hoje) continue;
    const chave = `posvisita:${l.id}`;
    if (ctx.jaSugeridas.has(chave)) continue;
    const imovel = l.imovelId ? imoveis.get(l.imovelId) : undefined;
    const sobre = imovel ? ` ao ${imovel.codigo} (${imovel.titulo})` : "";
    const simulacao = imovel
      ? `\nSe quiser, veja quanto fica a parcela: ${base}/financiamento?valor=${precoReferencia(imovel) ?? ""}`
      : "";
    const mensagem = `Olá, ${primeiroNome(l.nome)}! Aqui é da ${ctx.site.marca.nome}. O que você achou da visita${sobre}? Se gostou, posso te ajudar a montar uma proposta.${simulacao}`;
    saida.push({
      agente: "posvisita",
      tipo: "responder",
      chave,
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? null,
      leadId: l.id,
      titulo: `Retorno da visita de ${primeiroNome(l.nome)} (${dataBR(l.visita.data)})`,
      detalhe: "Aprovar abre o WhatsApp com a mensagem.",
      proposta: { mensagem, whatsapp: linkWhats(l.telefone, mensagem) },
      origem: "regra",
    });
  }
  return saida;
}

/** Início de cada período da visita, no horário de Mato Grosso (UTC−4, sem horário de verão). */
const INICIO_PERIODO = { manha: "08:00", tarde: "13:00", noite: "18:00" } as const;
const FUSO_VISITA = "-04:00";

/** Momento da visita: o agendamento da equipe, quando houver; senão, o início do período pedido. */
export function momentoVisita(v: NonNullable<Lead["visita"]>): Date {
  if (v.agendamento?.inicio) {
    const d = new Date(v.agendamento.inicio);
    if (!Number.isNaN(d.getTime())) return d;
  }
  return new Date(`${v.data}T${INICIO_PERIODO[v.periodo]}:00${FUSO_VISITA}`);
}

/** Confirmador: visitas nas próximas 24 h ganham a mensagem de confirmação, uma vez por data. */
export function agenteConfirmador(ctx: ContextoAgente): Rascunho[] {
  const imoveis = new Map(ctx.imoveis.map((i) => [i.id, i]));
  const agora = ctx.agora.getTime();
  const diaLocal = (t: number) => new Date(t - 4 * HORA).toISOString().slice(0, 10);
  const saida: Rascunho[] = [];
  for (const l of ctx.leads) {
    if (!l.visita || !["visita_agendada", "em_atendimento"].includes(l.status)) continue;
    const quando = momentoVisita(l.visita).getTime();
    if (quando <= agora || quando > agora + 24 * HORA) continue;
    const chave = `confirmar:${l.id}:${l.visita.data}`;
    if (ctx.jaSugeridas.has(chave)) continue;
    const imovel = l.imovelId ? imoveis.get(l.imovelId) : undefined;
    const sobre = imovel ? ` ao imóvel ${imovel.codigo} (${imovel.titulo})` : "";
    const dia = diaLocal(quando) === diaLocal(agora) ? "hoje" : "amanhã";
    const hora = l.visita.agendamento?.inicio
      ? `às ${new Date(quando - 4 * HORA).toISOString().slice(11, 16).replace(":", "h")}`
      : `de ${PERIODO[l.visita.periodo]}`;
    const mensagem = `Olá, ${primeiroNome(l.nome)}! Aqui é da ${ctx.site.marca.nome}. Passando para confirmar sua visita${sobre} ${dia}, ${dataBR(l.visita.data)}, ${hora}. Podemos manter? Se precisar remarcar, é só responder esta mensagem.`;
    saida.push({
      agente: "confirmador",
      tipo: "responder",
      chave,
      imovelId: imovel?.id ?? null,
      imovelCodigo: imovel?.codigo ?? null,
      leadId: l.id,
      titulo: `Confirmar visita de ${primeiroNome(l.nome)} (${dataBR(l.visita.data)}, ${dia})`,
      detalhe: "Visita nas próximas 24 horas. Aprovar abre o WhatsApp com a confirmação.",
      proposta: { mensagem, whatsapp: linkWhats(l.telefone, mensagem) },
      origem: "regra",
    });
  }
  return saida;
}

export async function rodarAgente(agente: AgenteId, ctx: ContextoAgente): Promise<Rascunho[]> {
  switch (agente) {
    case "atendente":
      return agenteAtendente(ctx);
    case "redator":
      return agenteRedator(ctx);
    case "avaliador":
      return agenteAvaliador(ctx);
    case "encomendas":
      return agenteEncomendas(ctx);
    case "revisor":
      return agenteRevisor(ctx);
    case "compliance":
      return agenteCompliance(ctx);
    case "captador":
      return agenteCaptador(ctx);
    case "reativador":
      return agenteReativador(ctx);
    case "posvisita":
      return agentePosVisita(ctx);
    case "confirmador":
      return agenteConfirmador(ctx);
  }
}
