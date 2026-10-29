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
  "certidao_casamento",
  "conta_consumo",
  "iptu",
  "comprovante_bancario",
  "procuracao",
  "autorizacao",
  "ficha_captacao",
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
  cnh: {
    rotulo: "CNH",
    categoria: "pessoal",
    retencaoAnos: 5,
    campos: ["nome", "cpf", "data_nascimento", "validade", "numero_registro"],
  },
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
    campos: [
      "numero_matricula",
      "cartorio",
      "endereco_imovel",
      "proprietario",
      "cpf_proprietario",
      "area_terreno",
      "area_construida",
      "onus",
      "data_emissao",
      "codigo_verificacao",
    ],
  },
  certidao: {
    rotulo: "Certidão",
    categoria: "juridico",
    retencaoAnos: 2,
    campos: ["especie", "nome", "cpf", "resultado", "data_emissao", "validade", "codigo_verificacao"],
  },
  contrato: {
    rotulo: "Contrato",
    categoria: "juridico",
    retencaoAnos: 10,
    campos: ["partes", "objeto", "data_assinatura"],
  },
  certidao_casamento: {
    rotulo: "Certidão de casamento",
    categoria: "pessoal",
    retencaoAnos: 5,
    campos: ["nome_conjuge_1", "nome_conjuge_2", "regime_bens", "data_casamento", "averbacoes", "data_emissao"],
  },
  conta_consumo: {
    rotulo: "Conta de luz ou água (unidade consumidora)",
    categoria: "imovel",
    retencaoAnos: 2,
    campos: ["nome", "concessionaria", "unidade_consumidora", "endereco", "data_emissao"],
  },
  iptu: {
    rotulo: "Carnê ou certidão de IPTU",
    categoria: "imovel",
    retencaoAnos: 5,
    campos: ["inscricao_imobiliaria", "contribuinte", "endereco", "exercicio", "valor_venal"],
  },
  comprovante_bancario: {
    rotulo: "Comprovante de conta bancária / Pix",
    categoria: "financeiro",
    retencaoAnos: 5,
    campos: ["titular", "cpf", "banco", "agencia", "conta", "pix"],
  },
  procuracao: {
    rotulo: "Procuração",
    categoria: "juridico",
    retencaoAnos: 10,
    campos: ["outorgante", "outorgado", "cpf_outorgado", "poderes", "data_emissao", "cartorio"],
  },
  autorizacao: {
    rotulo: "Autorização de venda ou locação assinada",
    categoria: "juridico",
    retencaoAnos: 10,
    campos: ["partes", "imovel", "comissao", "data_assinatura"],
  },
  ficha_captacao: {
    rotulo: "Ficha de captação (venda ou locação) preenchida",
    // O original pode conter conta/Pix; acesso segue a mesma política do comprovante bancário.
    categoria: "financeiro",
    retencaoAnos: 5,
    campos: [
      "tipo_negocio",
      "data_captacao",
      "captador",
      "proprietario_nome",
      "proprietario_cpf",
      "proprietario_rg",
      "proprietario_estado_civil",
      "proprietario_regime_bens",
      "proprietario_profissao",
      "proprietario_telefone",
      "proprietario_email",
      "proprietario_endereco",
      "conjuge_nome",
      "conjuge_cpf",
      "conjuge_rg",
      "conjuge_profissao",
      "conjuge_telefone",
      "imovel_endereco",
      "imovel_matricula",
      "imovel_cartorio",
      "imovel_area_terreno",
      "imovel_area_construida",
      "imovel_inscricao_iptu",
      "imovel_descricao",
      "uc_energia",
      "uc_agua",
      "valor_condominio",
      "valor_venda",
      "forma_pagamento",
      "comissao_percentual",
      "proposta",
      "valor_aluguel",
      "percentual_primeiro_aluguel",
      "percentual_administracao",
      "percentual_renovacao",
      "iptu_responsavel",
      "ir_responsavel",
      "regra_pintura",
      "banco",
      "agencia",
      "conta",
      "pix",
      "titular_conta_cpf",
    ],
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
