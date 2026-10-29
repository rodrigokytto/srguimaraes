/** Tipos de documento aceitos, categoria de acesso e prazo de retenção. */

export const TIPOS_DOCUMENTO = [
  "rg",
  "cnh",
  "cin",
  "comprovante_renda",
  "extrato_bancario",
  "comprovante_residencia",
  "matricula_imovel",
  "certidao",
  "contrato",
  "comprovante_bancario",
  "foto_imovel",
  "foto_medidor",
  "outros",
] as const;
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];

export const PROCESSOS = ["credito", "locacao", "venda", "obra"] as const;
export type TipoProcesso = (typeof PROCESSOS)[number];

/**
 * Categoria define quem pode abrir o arquivo e os campos:
 * - "pessoal": quem tem `documentos.ler`;
 * - "financeiro" (renda e extrato): além de `documentos.ler`, precisa de `documentos.revisar` ou `credito.analisar`.
 */
export type Categoria = "pessoal" | "financeiro" | "imovel" | "juridico" | "outros";

interface DefinicaoTipo {
  rotulo: string;
  categoria: Categoria;
  /** Anos de guarda contados do recebimento; depois o arquivo é descartado (fica só o metadado mínimo). */
  retencaoAnos: number;
  /** Campos que a extração procura (a revisão pode acrescentar outros). */
  campos: string[];
}

/**
 * Prazos iniciais, a validar pelo jurídico/DPO do grupo. Referências: cadastro de cliente em operação imobiliária
 * é guardado por 5 anos (Lei 9.613/1998, art. 10; Res. COFECI 1.336/2014); contrato e matrícula por 10 anos
 * (prazo geral do Código Civil, art. 205); comprovante de residência e certidões perdem utilidade rápido.
 */
export const DEFINICAO_TIPO: Record<TipoDocumento, DefinicaoTipo> = {
  rg: {
    rotulo: "RG",
    categoria: "pessoal",
    retencaoAnos: 5,
    campos: ["nome", "cpf", "rg", "data_nascimento", "data_emissao"],
  },
  cnh: { rotulo: "CNH", categoria: "pessoal", retencaoAnos: 5, campos: ["nome", "cpf", "data_nascimento", "validade"] },
  cin: {
    rotulo: "Carteira de Identidade Nacional (CIN)",
    categoria: "pessoal",
    retencaoAnos: 5,
    campos: ["nome", "cpf", "data_nascimento", "data_emissao"],
  },
  comprovante_renda: {
    rotulo: "Comprovante de renda / holerite",
    categoria: "financeiro",
    retencaoAnos: 5,
    campos: ["nome", "cpf", "cnpj_empregador", "competencia", "renda_bruta", "renda_liquida"],
  },
  extrato_bancario: {
    rotulo: "Extrato bancário",
    categoria: "financeiro",
    retencaoAnos: 5,
    campos: ["nome", "periodo_inicio", "periodo_fim", "saldo_final"],
  },
  comprovante_residencia: {
    rotulo: "Comprovante de residência",
    categoria: "pessoal",
    retencaoAnos: 2,
    campos: ["nome", "endereco", "data_emissao"],
  },
  matricula_imovel: {
    rotulo: "Matrícula do imóvel",
    categoria: "imovel",
    retencaoAnos: 10,
    campos: ["numero_matricula", "cartorio", "proprietario", "data_emissao"],
  },
  certidao: {
    rotulo: "Certidão",
    categoria: "juridico",
    retencaoAnos: 2,
    campos: ["especie", "nome", "data_emissao", "validade"],
  },
  contrato: {
    rotulo: "Contrato",
    categoria: "juridico",
    retencaoAnos: 10,
    campos: ["partes", "objeto", "data_assinatura"],
  },
  comprovante_bancario: {
    rotulo: "Dados bancários para repasse de aluguel",
    categoria: "financeiro",
    retencaoAnos: 5,
    campos: ["titular", "banco", "agencia", "conta", "pix"],
  },
  foto_imovel: { rotulo: "Foto do imóvel", categoria: "imovel", retencaoAnos: 1, campos: [] },
  foto_medidor: {
    rotulo: "Foto do medidor de energia",
    categoria: "imovel",
    retencaoAnos: 1,
    campos: ["unidade_consumidora"],
  },
  outros: { rotulo: "Outros", categoria: "outros", retencaoAnos: 1, campos: [] },
};

/** Tipos que o usuário às vezes tenta enviar e que são dado de saúde (LGPD art. 11): vão para a ótica, não para cá. */
export const TERMOS_SAUDE =
  /\b(receita|receitu[aá]rio|prescri[cç][aã]o|laudo|exame|atestado|prontu[aá]rio|oftalm|optometr|grau)\b/i;
export const MENSAGEM_SAUDE =
  "Documento com dado de saúde (receita, laudo, exame) não é aceito na central de documentos. Receita oftalmológica é registrada na Ótica, em área isolada e com permissão própria.";

export const MIMES = ["application/pdf", "image/jpeg", "image/png"] as const;
export type Mime = (typeof MIMES)[number];
/** 8 MB por arquivo (o corpo da requisição em base64 fica abaixo de 12 MB). */
export const LIMITE_BYTES = 8 * 1024 * 1024;

/** Confere o tipo pelo conteúdo (assinatura do arquivo), não só pelo que o navegador declarou. */
export function mimePeloConteudo(conteudo: Uint8Array): Mime | null {
  const b = conteudo;
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d)
    return "application/pdf";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (
    b.length >= 8 &&
    b[0] === 0x89 &&
    b[1] === 0x50 &&
    b[2] === 0x4e &&
    b[3] === 0x47 &&
    b[4] === 0x0d &&
    b[5] === 0x0a
  )
    return "image/png";
  return null;
}
