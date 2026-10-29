import { z } from "zod";

/**
 * Configuração editável de cada integração, por empresa.
 * Nenhum segredo é guardado aqui: o campo do tipo "segredo" recebe só o NOME do segredo no cofre
 * (Secret Manager), e a validação recusa o que parece uma chave de verdade.
 */

export type TipoCampo = "texto" | "url" | "numero" | "email" | "selecao" | "segredo";
export interface CampoConfig {
  chave: string;
  rotulo: string;
  tipo: TipoCampo;
  obrigatorio?: boolean;
  ajuda?: string;
  opcoes?: string[];
}

/** Campos que toda integração tem. */
export const CAMPOS_PADRAO: CampoConfig[] = [
  {
    chave: "ambiente",
    rotulo: "Ambiente",
    tipo: "selecao",
    opcoes: ["teste", "producao"],
    obrigatorio: true,
    ajuda: "Comece em teste; mude para produção depois da homologação.",
  },
  {
    chave: "urlBase",
    rotulo: "Endereço da API",
    tipo: "url",
    ajuda: "Só HTTPS. Deixe vazio para usar o endereço oficial do fornecedor.",
  },
  { chave: "conta", rotulo: "Conta, cliente ou CNPJ no fornecedor", tipo: "texto" },
  {
    chave: "segredo",
    rotulo: "Nome do segredo no cofre",
    tipo: "segredo",
    ajuda: "Ex.: casanova-rdstation-token. A chave fica no Secret Manager; aqui vai só o nome dela.",
  },
  { chave: "contatoSuporte", rotulo: "E-mail do suporte do fornecedor", tipo: "email" },
];

/** Campos próprios de algumas integrações do catálogo. */
export const CAMPOS_ESPECIFICOS: Record<string, CampoConfig[]> = {
  "meta-leads": [
    { chave: "paginaId", rotulo: "ID da página no Facebook", tipo: "texto", obrigatorio: true },
    { chave: "formularios", rotulo: "Formulários de lead (IDs separados por vírgula)", tipo: "texto" },
  ],
  whatsapp: [
    { chave: "numeroId", rotulo: "Phone number ID (Cloud API)", tipo: "texto", obrigatorio: true },
    { chave: "contaNegocio", rotulo: "WhatsApp Business Account ID", tipo: "texto", obrigatorio: true },
  ],
  "google-reviews": [{ chave: "placeId", rotulo: "Place ID da empresa no Google", tipo: "texto", obrigatorio: true }],
  rdstation: [{ chave: "funil", rotulo: "Funil de destino no RD Station", tipo: "texto" }],
  imovelweb: [{ chave: "codigoAnunciante", rotulo: "Código do anunciante", tipo: "texto", obrigatorio: true }],
  vrsync: [
    {
      chave: "portais",
      rotulo: "Portais que leem o feed",
      tipo: "texto",
      ajuda: "Ex.: ZAP, Viva Real, OLX. A URL do feed com a senha não aparece aqui.",
    },
  ],
  "pix-bancos": [
    { chave: "banco", rotulo: "Banco ou PSP", tipo: "texto", obrigatorio: true },
    { chave: "certificado", rotulo: "Nome do certificado no cofre", tipo: "segredo", obrigatorio: true },
  ],
  efi: [{ chave: "certificado", rotulo: "Nome do certificado .p12 no cofre", tipo: "segredo", obrigatorio: true }],
  "serpro-cnpj": [{ chave: "contrato", rotulo: "Número do contrato SERPRO", tipo: "texto" }],
  nfse: [
    { chave: "municipio", rotulo: "Município emissor (código IBGE)", tipo: "numero", obrigatorio: true },
    { chave: "inscricaoMunicipal", rotulo: "Inscrição municipal", tipo: "texto", obrigatorio: true },
  ],
  assinatura: [{ chave: "remetente", rotulo: "E-mail que envia os documentos", tipo: "email" }],
};

export const camposDa = (id: string, extras: CampoConfig[] = []): CampoConfig[] => {
  const porChave = new Map<string, CampoConfig>();
  for (const c of [...CAMPOS_PADRAO, ...(CAMPOS_ESPECIFICOS[id] ?? []), ...extras])
    if (!porChave.has(c.chave)) porChave.set(c.chave, c);
  return [...porChave.values()];
};

/** Endereço de documentação ou repositório: só http(s), para nunca virar link `javascript:` na tela. */
export const urlWeb = z
  .string()
  .url()
  .max(400)
  .refine((u) => /^https?:\/\//i.test(u), "Use um endereço que comece com http:// ou https://.");

/** Campos do cartão que a equipe pode reescrever. */
export const personalizacao = z.object({
  nome: z.string().trim().min(3).max(120),
  categoria: z.string().trim().min(2).max(60),
  capacidade: z.string().trim().min(3).max(300),
  detalhe: z.string().trim().max(1000),
  via: z.string().trim().max(120),
  frequencia: z.string().trim().max(120),
  baseLegal: z.string().trim().max(300),
  dominios: z.array(z.string().trim().min(2).max(40)).max(10),
  documentacao: z.array(urlWeb).max(20),
  referenciasGit: z.array(urlWeb).max(20),
  pendencias: z.array(z.string().trim().min(2).max(300)).max(30),
});
export type Personalizacao = z.infer<typeof personalizacao>;

export interface ConfigIntegracao {
  id: string;
  ligada: boolean;
  valores: Record<string, string>;
  personalizacao: Partial<Personalizacao>;
  passosConcluidos: string[];
  notas: string;
  versao: number;
  atualizadoEm: string;
  autor: string;
}

export interface HistoricoConfig {
  integracaoId: string;
  quando: string;
  autor: string;
  acao: "configurada" | "restaurada" | "testada" | "adicionada" | "arquivada";
  campos: string[];
  resumo: string;
}

/** Nome de segredo aceito: palavras com hífen, ponto ou sublinhado; nada que pareça uma chave de verdade. */
export function nomeDeSegredoValido(v: string): boolean {
  if (!/^[a-z0-9][a-z0-9._-]{2,79}$/i.test(v)) return false;
  // Trecho longo sem separador (20+ letras/dígitos) é cara de token, não de nome.
  return !v.split(/[._-]/).some((parte) => parte.length >= 20);
}

export function validarValores(campos: CampoConfig[], valores: Record<string, string>): string[] {
  const erros: string[] = [];
  for (const c of campos) {
    const v = (valores[c.chave] ?? "").trim();
    if (!v) {
      if (c.obrigatorio) erros.push(`${c.rotulo}: obrigatório.`);
      continue;
    }
    if (v.length > 400) erros.push(`${c.rotulo}: até 400 caracteres.`);
    if (c.tipo === "url" && !/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v))
      erros.push(`${c.rotulo}: use um endereço HTTPS.`);
    if (c.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) erros.push(`${c.rotulo}: e-mail inválido.`);
    if (c.tipo === "numero" && !/^\d+([.,]\d+)?$/.test(v)) erros.push(`${c.rotulo}: só números.`);
    if (c.tipo === "selecao" && c.opcoes && !c.opcoes.includes(v)) erros.push(`${c.rotulo}: opção inválida.`);
    if (c.tipo === "segredo" && !nomeDeSegredoValido(v))
      erros.push(`${c.rotulo}: informe só o nome do segredo no cofre (ex.: casanova-fornecedor-token), nunca a chave.`);
  }
  const chaves = new Set(campos.map((c) => c.chave));
  for (const k of Object.keys(valores)) if (!chaves.has(k)) erros.push(`Campo desconhecido: ${k}.`);
  return erros;
}

/** Faltas que impedem considerar a integração configurada. */
export function faltasObrigatorias(campos: CampoConfig[], valores: Record<string, string>): string[] {
  return campos.filter((c) => c.obrigatorio && !(valores[c.chave] ?? "").trim()).map((c) => c.rotulo);
}

export const slugIntegracao = (nome: string) =>
  `p-${nome
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 34)}`;
