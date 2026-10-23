import { z } from "zod";
import type { TipoMensagem } from "./meta.ts";
import type { EstadoConversa, EstadoEnvio } from "./regras.ts";

export const TIPOS_EMPRESA = ["imobiliaria", "otica", "construtora", "outra"] as const;
export const CATEGORIAS_TEMPLATE = ["marketing", "utilidade", "autenticacao"] as const;
export const SITUACOES_TEMPLATE = ["aprovado", "pendente", "rejeitado"] as const;

/** Número de WhatsApp de uma empresa do grupo. O token fica fora do banco: só o nome da variável. */
export interface Canal {
  id: string;
  empresaId: string;
  empresaTipo: (typeof TIPOS_EMPRESA)[number];
  empresaNome: string;
  nome: string;
  phoneNumberId: string;
  numeroExibicao: string;
  /** Nome da variável de ambiente / segredo do Secret Manager com o token de acesso (ex.: WHATSAPP_TOKEN_OTICA_CENTRO). */
  tokenRef: string;
  botAtivo: boolean;
  ativo: boolean;
  /** Site da imobiliária ligado ao número (as ferramentas da imobiliária pedem a chave do site). */
  siteChave: string | null;
  exemplo?: boolean;
  atualizadoEm: string;
  autor: string;
}

export const canalEntrada = z.object({
  id: z.string().uuid().optional(),
  empresaId: z.string().uuid(),
  empresaTipo: z.enum(TIPOS_EMPRESA),
  empresaNome: z.string().trim().min(2).max(120),
  nome: z.string().trim().min(2).max(120),
  phoneNumberId: z.string().regex(/^\d{6,30}$/, "phone_number_id tem só dígitos (veja no painel da Meta)."),
  numeroExibicao: z.string().trim().min(8).max(30),
  tokenRef: z
    .string()
    .regex(
      /^WHATSAPP_TOKEN_[A-Z0-9_]{1,60}$/,
      "Informe o NOME da variável, no formato WHATSAPP_TOKEN_<EMPRESA>, nunca o token.",
    ),
  botAtivo: z.boolean().default(false),
  ativo: z.boolean().default(true),
  siteChave: z.string().trim().min(2).max(120).nullable().default(null),
});

/** Template aprovado na Meta (o cadastro aqui espelha o que foi aprovado lá). */
export interface Template {
  id: string;
  canalId: string | null;
  nome: string;
  idioma: string;
  categoria: (typeof CATEGORIAS_TEMPLATE)[number];
  situacao: (typeof SITUACOES_TEMPLATE)[number];
  corpo: string;
  variaveis: number;
  atualizadoEm: string;
  autor: string;
}
export const templateEntrada = z.object({
  id: z.string().uuid().optional(),
  canalId: z.string().uuid().nullable().default(null),
  nome: z.string().regex(/^[a-z0-9_]{1,512}$/, "Nome do template como na Meta: minúsculas, números e _."),
  idioma: z
    .string()
    .regex(/^[a-z]{2,3}(_[A-Z]{2})?$/)
    .default("pt_BR"),
  categoria: z.enum(CATEGORIAS_TEMPLATE),
  situacao: z.enum(SITUACOES_TEMPLATE),
  corpo: z.string().trim().min(2).max(1024),
});

export interface Configuracao {
  /** Dias que as mensagens de conversas encerradas ficam guardadas antes do expurgo do conteúdo. */
  retencaoDias: number;
  slaPrimeiraRespostaMin: number;
  atualizadoEm: string | null;
  autor: string | null;
}
export const configuracaoEntrada = z.object({
  retencaoDias: z.number().int().min(30).max(3650),
  slaPrimeiraRespostaMin: z.number().int().min(1).max(1440),
});
export const CONFIGURACAO_PADRAO: Configuracao = {
  retencaoDias: 180,
  slaPrimeiraRespostaMin: 15,
  atualizadoEm: null,
  autor: null,
};

export interface EventoConversa {
  em: string;
  acao: string;
  autor: string;
  detalhe?: string;
}

export interface Conversa {
  id: string;
  protocolo: string;
  canalId: string;
  /** Empresa que atende agora (muda na transferência entre empresas). */
  empresaId: string;
  telefone: string;
  waId: string;
  nomePerfil: string | null;
  pessoaId: string | null;
  estado: EstadoConversa;
  responsavelId: string | null;
  motivoFila: string | null;
  abertaEm: string;
  primeiraRespostaEm: string | null;
  ultimaEntradaEm: string | null;
  ultimaMensagemEm: string;
  encerradaEm: string | null;
  totalMensagens: number;
  naoLidas: number;
  historico: EventoConversa[];
  expurgada?: boolean;
  exemplo?: boolean;
}

export type DirecaoMensagem = "entrada" | "saida" | "nota" | "sugestao";
export interface Mensagem {
  id: string;
  conversaId: string;
  seq: number;
  direcao: DirecaoMensagem;
  tipo: TipoMensagem | "template";
  texto: string | null;
  midiaId: string | null;
  transcrita?: boolean;
  /** "saude": parece receita oftalmológica — fica só na conversa, fora da IA, de eventos e de agentes. */
  sensivel: "saude" | null;
  wamid: string | null;
  envioId: string | null;
  autor: string;
  em: string;
  expurgada?: boolean;
}

export interface Envio {
  id: string;
  chave: string;
  conversaId: string;
  canalId: string;
  mensagemId: string;
  tipo: "texto" | "template";
  template: { nome: string; idioma: string; variaveis: string[]; categoria: Template["categoria"] } | null;
  /** Mensagem ativa (marketing): passou por consentimento, descadastro e limite de contato do grupo. */
  ativo: boolean;
  resultadoIncerto?: boolean;
  pessoaIdContato?: string | null;
  empresaIdContato?: string;
  estado: EstadoEnvio;
  tentativas: number;
  proximaTentativaEm: string | null;
  reservadoEm: string | null;
  wamid: string | null;
  ultimoErro: string | null;
  autor: string;
  criadoEm: string;
  atualizadoEm: string;
  historico: { em: string; estado: EstadoEnvio; detalhe?: string; autor?: string }[];
  reprocessos: { por: string; em: string }[];
}

export interface Leitura {
  id: string;
  conversaId: string;
  usuarioId: string;
  em: string;
}

export const conteudoEnvio = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("texto"), texto: z.string().trim().min(1).max(4096) }),
  z.object({
    tipo: z.literal("template"),
    templateId: z.string().uuid(),
    variaveis: z.array(z.string().trim().min(1).max(500)).max(20).default([]),
  }),
]);
export type ConteudoEnvio = z.infer<typeof conteudoEnvio>;

export class ErroCanais extends Error {
  readonly codigo: "BAD_REQUEST" | "NOT_FOUND" | "FORBIDDEN" | "PRECONDITION_FAILED" | "CONFLICT";
  constructor(codigo: ErroCanais["codigo"], mensagem: string) {
    super(mensagem);
    this.codigo = codigo;
  }
}
