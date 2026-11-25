/**
 * Leitura determinística de documentos brasileiros: boleto (linha digitável), conta de consumo/tributo
 * (arrecadação), chave de acesso de NF-e/NFC-e/CT-e e PIX Copia e Cola (BR Code / EMV).
 *
 * Tudo é conferido pelos dígitos verificadores e pelo CRC do próprio documento, sem OCR e sem rede.
 * Use antes de qualquer leitura por IA: se o código confere, o valor, o vencimento e o emissor vêm daqui,
 * com zero erro de leitura; a IA fica só para o que não tem código.
 */

const UF_POR_CODIGO_IBGE: Record<string, string> = {
  "11": "RO",
  "12": "AC",
  "13": "AM",
  "14": "RR",
  "15": "PA",
  "16": "AP",
  "17": "TO",
  "21": "MA",
  "22": "PI",
  "23": "CE",
  "24": "RN",
  "25": "PB",
  "26": "PE",
  "27": "AL",
  "28": "SE",
  "29": "BA",
  "31": "MG",
  "32": "ES",
  "33": "RJ",
  "35": "SP",
  "41": "PR",
  "42": "SC",
  "43": "RS",
  "50": "MS",
  "51": "MT",
  "52": "GO",
  "53": "DF",
};

const MODELOS_DFE: Record<string, string> = {
  "55": "NF-e",
  "65": "NFC-e",
  "57": "CT-e",
  "67": "CT-e OS",
  "58": "MDF-e",
  "59": "CF-e SAT",
};

const soDigitos = (v: string) => (v ?? "").replace(/\D/g, "");

/** Módulo 10 (pesos 2 e 1 da direita para a esquerda, somando os algarismos de cada produto). */
export function modulo10(numero: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    let p = Number(numero[i]) * peso;
    if (p > 9) p = Math.floor(p / 10) + (p % 10);
    soma += p;
    peso = peso === 2 ? 1 : 2;
  }
  return (10 - (soma % 10)) % 10;
}

/** Soma ponderada do módulo 11 (pesos 2 a 9 da direita para a esquerda). Aceita letras (valor ASCII − 48). */
function somaModulo11(numero: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = numero.length - 1; i >= 0; i--) {
    soma += (numero.charCodeAt(i) - 48) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  return soma;
}

/** DV geral do código de barras de boleto bancário: 11 − resto; 0, 10 e 11 viram 1. */
function dvBoleto(numero43: string): number {
  const dv = 11 - (somaModulo11(numero43) % 11);
  return dv === 0 || dv === 10 || dv === 11 ? 1 : dv;
}

/** DV de arrecadação e de chave de DF-e: resto 0 ou 1 → 0; senão 11 − resto. */
function dvModulo11Zero(numero: string): number {
  const r = somaModulo11(numero) % 11;
  return r === 0 || r === 1 ? 0 : 11 - r;
}

const DIA_MS = 86_400_000;
const BASE_FATOR_ANTIGA = Date.UTC(1997, 9, 7); // 07/10/1997: fator 0 do ciclo original
const BASE_FATOR_NOVA = Date.UTC(2025, 1, 22); // 22/02/2025: fator volta a 1000 (FEBRABAN)

/**
 * Data do fator de vencimento. O fator chegou a 9999 em 21/02/2025 e reiniciou em 1000 no dia seguinte;
 * boletos emitidos hoje estão no ciclo novo. Fator 0 = boleto sem vencimento.
 */
export function vencimentoPorFator(fator: number, cicloAntigo = false): string | null {
  if (!Number.isInteger(fator) || fator <= 0) return null;
  if (fator < 1000) return null;
  const ms = cicloAntigo ? BASE_FATOR_ANTIGA + fator * DIA_MS : BASE_FATOR_NOVA + (fator - 1000) * DIA_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

export interface BoletoBancario {
  tipo: "bancario";
  banco: string;
  moeda: string;
  codigoBarras: string;
  fatorVencimento: number;
  vencimento: string | null;
  valorCentavos: number;
  campoLivre: string;
}

export interface BoletoArrecadacao {
  tipo: "arrecadacao";
  segmento: string;
  segmentoDescricao: string;
  codigoBarras: string;
  /** Presente quando o identificador indica valor efetivo em reais (6 ou 8). */
  valorCentavos: number | null;
  /** Identificação da empresa/órgão: 4 dígitos (FEBRABAN) ou CNPJ base de 8 dígitos (segmento 6). */
  identificacaoEmpresa: string;
}

export type ResultadoBoleto = { ok: true; boleto: BoletoBancario | BoletoArrecadacao } | { ok: false; erro: string };

const SEGMENTOS_ARRECADACAO: Record<string, string> = {
  "1": "Prefeituras",
  "2": "Saneamento",
  "3": "Energia elétrica e gás",
  "4": "Telecomunicações",
  "5": "Órgãos governamentais",
  "6": "Carnês e assemelhados (CNPJ)",
  "7": "Multas de trânsito",
  "9": "Uso exclusivo do banco",
};

function lerBancario47(ld: string): ResultadoBoleto {
  const campos: Array<[number, number, number]> = [
    [0, 9, 9],
    [10, 20, 20],
    [21, 31, 31],
  ];
  for (const [ini, fim, posDv] of campos) {
    if (modulo10(ld.slice(ini, fim)) !== Number(ld[posDv]))
      return { ok: false, erro: "Linha digitável com dígito verificador de campo inválido. Confira a digitação." };
  }
  const campoLivre = ld.slice(4, 9) + ld.slice(10, 20) + ld.slice(21, 31);
  const codigoBarras = ld.slice(0, 4) + ld[32] + ld.slice(33, 47) + campoLivre;
  return lerBancario44(codigoBarras);
}

function lerBancario44(cb: string): ResultadoBoleto {
  if (dvBoleto(cb.slice(0, 4) + cb.slice(5)) !== Number(cb[4]))
    return { ok: false, erro: "Código de barras com dígito verificador geral inválido." };
  const fator = Number(cb.slice(5, 9));
  return {
    ok: true,
    boleto: {
      tipo: "bancario",
      banco: cb.slice(0, 3),
      moeda: cb.charAt(3) === "9" ? "BRL" : cb.charAt(3),
      codigoBarras: cb,
      fatorVencimento: fator,
      vencimento: vencimentoPorFator(fator),
      valorCentavos: Number(cb.slice(9, 19)),
      campoLivre: cb.slice(19),
    },
  };
}

function lerArrecadacao44(cb: string): ResultadoBoleto {
  const id = cb[2];
  const calc = id === "6" || id === "7" ? modulo10 : id === "8" || id === "9" ? dvModulo11Zero : null;
  if (!calc) return { ok: false, erro: "Identificador de valor da arrecadação desconhecido." };
  if (calc(cb.slice(0, 3) + cb.slice(4)) !== Number(cb[3]))
    return { ok: false, erro: "Código de arrecadação com dígito verificador geral inválido." };
  const segmento = cb.charAt(1);
  return {
    ok: true,
    boleto: {
      tipo: "arrecadacao",
      segmento,
      segmentoDescricao: SEGMENTOS_ARRECADACAO[segmento] ?? "Outro",
      codigoBarras: cb,
      valorCentavos: id === "6" || id === "8" ? Number(cb.slice(4, 15)) : null,
      identificacaoEmpresa: segmento === "6" ? cb.slice(15, 23) : cb.slice(15, 19),
    },
  };
}

function lerArrecadacao48(ld: string): ResultadoBoleto {
  const id = ld[2];
  const calc = id === "6" || id === "7" ? modulo10 : id === "8" || id === "9" ? dvModulo11Zero : null;
  if (!calc) return { ok: false, erro: "Identificador de valor da arrecadação desconhecido." };
  let cb = "";
  for (let b = 0; b < 4; b++) {
    const bloco = ld.slice(b * 12, b * 12 + 11);
    if (calc(bloco) !== Number(ld[b * 12 + 11]))
      return { ok: false, erro: `Bloco ${b + 1} da linha de arrecadação com dígito verificador inválido.` };
    cb += bloco;
  }
  return lerArrecadacao44(cb);
}

/**
 * Lê boleto bancário (linha digitável de 47 dígitos ou código de barras de 44) e guia de arrecadação
 * (48 dígitos ou código de 44 começando por 8). Recusa qualquer código com dígito verificador errado.
 */
export function lerBoleto(entrada: string): ResultadoBoleto {
  const d = soDigitos(entrada);
  if (d.length === 47) return lerBancario47(d);
  if (d.length === 48 && d[0] === "8") return lerArrecadacao48(d);
  if (d.length === 44) return d[0] === "8" ? lerArrecadacao44(d) : lerBancario44(d);
  return { ok: false, erro: "Informe a linha digitável (47 ou 48 dígitos) ou o código de barras (44 dígitos)." };
}

export interface ChaveDfe {
  chave: string;
  uf: string | null;
  codigoUf: string;
  anoMesEmissao: string;
  /** CNPJ (ou CPF com zeros à esquerda) do emitente; pode ser alfanumérico a partir de 2026. */
  documentoEmitente: string;
  modelo: string;
  modeloDescricao: string;
  serie: number;
  numero: number;
  tipoEmissao: string;
  codigoNumerico: string;
}

/** Confere e decompõe a chave de acesso de 44 posições (NF-e, NFC-e, CT-e, MDF-e). */
export function lerChaveDfe(entrada: string): { ok: true; chave: ChaveDfe } | { ok: false; erro: string } {
  const c = (entrada ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (!/^[0-9]{6}[0-9A-Z]{12}[0-9]{26}$/.test(c))
    return { ok: false, erro: "A chave de acesso tem 44 posições (só o CNPJ do emitente pode ter letras)." };
  if (dvModulo11Zero(c.slice(0, 43)) !== Number(c[43]))
    return { ok: false, erro: "Chave de acesso com dígito verificador inválido." };
  const mes = Number(c.slice(4, 6));
  if (mes < 1 || mes > 12) return { ok: false, erro: "Chave de acesso com mês de emissão inválido." };
  const modelo = c.slice(20, 22);
  return {
    ok: true,
    chave: {
      chave: c,
      codigoUf: c.slice(0, 2),
      uf: UF_POR_CODIGO_IBGE[c.slice(0, 2)] ?? null,
      anoMesEmissao: `20${c.slice(2, 4)}-${c.slice(4, 6)}`,
      documentoEmitente: c.slice(6, 20),
      modelo,
      modeloDescricao: MODELOS_DFE[modelo] ?? "Documento fiscal",
      serie: Number(c.slice(22, 25)),
      numero: Number(c.slice(25, 34)),
      tipoEmissao: c.charAt(34),
      codigoNumerico: c.slice(35, 43),
    },
  };
}

/** CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF), como exige o BR Code do PIX. */
export function crc16Pix(texto: string): string {
  let crc = 0xffff;
  const bytes = new TextEncoder().encode(texto);
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function lerTlv(texto: string): Map<string, string> | null {
  const campos = new Map<string, string>();
  let i = 0;
  while (i < texto.length) {
    const id = texto.slice(i, i + 2);
    const tam = Number(texto.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !Number.isInteger(tam) || i + 4 + tam > texto.length) return null;
    campos.set(id, texto.slice(i + 4, i + 4 + tam));
    i += 4 + tam;
  }
  return campos;
}

export interface PixCopiaECola {
  /** Chave PIX (pagamento estático) ou null quando o QR é dinâmico (usa `url`). */
  chave: string | null;
  url: string | null;
  dinamico: boolean;
  valorCentavos: number | null;
  nomeRecebedor: string;
  cidadeRecebedor: string;
  txid: string | null;
  descricao: string | null;
}

/** Lê e confere (CRC16) um PIX Copia e Cola / BR Code. Não inicia pagamento nem consulta o banco. */
export function lerPixCopiaECola(entrada: string): { ok: true; pix: PixCopiaECola } | { ok: false; erro: string } {
  const t = (entrada ?? "").trim();
  if (!t.startsWith("000201") || t.length < 30 || t.length > 512)
    return { ok: false, erro: "Não parece um PIX Copia e Cola (deve começar com 000201)." };
  const posCrc = t.lastIndexOf("6304");
  if (posCrc < 0 || posCrc + 8 !== t.length) return { ok: false, erro: "PIX sem CRC no final." };
  if (crc16Pix(t.slice(0, posCrc + 4)) !== t.slice(posCrc + 4).toUpperCase())
    return { ok: false, erro: "PIX com CRC inválido: o código foi alterado ou copiado pela metade." };
  const campos = lerTlv(t);
  if (!campos) return { ok: false, erro: "PIX com estrutura inválida." };
  const conta = lerTlv(campos.get("26") ?? "");
  if (!conta || (conta.get("00") ?? "").toLowerCase() !== "br.gov.bcb.pix")
    return { ok: false, erro: "PIX sem o identificador br.gov.bcb.pix." };
  const adicionais = lerTlv(campos.get("62") ?? "") ?? new Map<string, string>();
  const valor = campos.get("54");
  const txid = adicionais.get("05") ?? null;
  return {
    ok: true,
    pix: {
      chave: conta.get("01") ?? null,
      url: conta.get("25") ?? null,
      dinamico: campos.get("01") === "12" || conta.has("25"),
      valorCentavos: valor && /^\d+(\.\d{1,2})?$/.test(valor) ? Math.round(Number(valor) * 100) : null,
      nomeRecebedor: campos.get("59") ?? "",
      cidadeRecebedor: campos.get("60") ?? "",
      txid: txid && txid !== "***" ? txid : null,
      descricao: conta.get("02") ?? null,
    },
  };
}

export type LeituraDocumento =
  | { tipo: "boleto"; boleto: BoletoBancario | BoletoArrecadacao }
  | { tipo: "chave_dfe"; chave: ChaveDfe }
  | { tipo: "pix"; pix: PixCopiaECola };

/**
 * Procura, num texto qualquer (OCR, PDF convertido, mensagem), os códigos que podem ser conferidos
 * matematicamente. Devolve só o que passou nos dígitos verificadores / CRC.
 */
export function extrairCodigosVerificaveis(texto: string): LeituraDocumento[] {
  const achados: LeituraDocumento[] = [];
  const vistos = new Set<string>();
  const t = texto ?? "";
  for (const m of t.matchAll(/000201[\s\S]{20,500}?6304[0-9A-Fa-f]{4}/g)) {
    // O nome e a cidade do recebedor podem ter espaços: só quebras de linha (PDF/OCR) são removidas.
    let r = lerPixCopiaECola(m[0]);
    if (!r.ok) r = lerPixCopiaECola(m[0].replace(/[\r\n]+/g, ""));
    if (r.ok && !vistos.has(m[0])) {
      vistos.add(m[0]);
      achados.push({ tipo: "pix", pix: r.pix });
    }
  }
  for (const m of t.matchAll(/(?:\d[\s.-]?){43,47}\d/g)) {
    const d = soDigitos(m[0]);
    if (vistos.has(d)) continue;
    if (d.length === 44) {
      const chave = lerChaveDfe(d);
      if (chave.ok) {
        vistos.add(d);
        achados.push({ tipo: "chave_dfe", chave: chave.chave });
        continue;
      }
    }
    const boleto = lerBoleto(d);
    if (boleto.ok) {
      vistos.add(d);
      achados.push({ tipo: "boleto", boleto: boleto.boleto });
    }
  }
  return achados;
}
