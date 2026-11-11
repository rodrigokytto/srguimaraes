/**
 * Módulo Central de Formatação, Máscaras, Validação Matemática (Módulo 11 RFB / SEFAZ)
 * e Consulta BrasilAPI (CEP / CNPJ) com Cache em Memória e Fallback Manual.
 * Fuso Horário Oficial: America/Cuiaba (Mato Grosso).
 */

export const FUSO_HORARIO_CUIABA = "America/Cuiaba" as const;

const formatadorMoedaBrl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatadorPercentual1Casa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const formatadorBalanca3Casas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const formatadorDataCuiaba = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_HORARIO_CUIABA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const formatadorDataHoraCuiaba = new Intl.DateTimeFormat("pt-BR", {
  timeZone: FUSO_HORARIO_CUIABA,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/**
 * Formata valor numérico em moeda brasileira (R$ 1.234,56).
 * Se `opcoes.emCentavos` for `true`, divide o valor por 100 antes de formatar.
 */
export function formatarMoeda(valor: number, opcoes?: { emCentavos?: boolean }): string {
  if (!Number.isFinite(valor)) return formatadorMoedaBrl.format(0);
  const valorReais = opcoes?.emCentavos ? valor / 100 : valor;
  return formatadorMoedaBrl.format(valorReais);
}

/**
 * Formata valor inteiro em centavos para moeda brasileira (R$ 1.234,56).
 */
export function formatarMoedaCentavos(centavos: number): string {
  return formatarMoeda(centavos, { emCentavos: true });
}

/**
 * Formata percentual com 1 casa decimal no padrão brasileiro (ex.: 15,8%).
 */
export function formatarPercentual(valor: number, casasDecimais = 1): string {
  if (!Number.isFinite(valor)) return "0,0%";
  if (casasDecimais === 1) {
    return `${formatadorPercentual1Casa.format(valor)}%`;
  }
  return `${new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  }).format(valor)}%`;
}

/**
 * Formata quantidade de balança / medição física com 3 casas decimais (ex.: 12,500 ou 12,500 t).
 */
export function formatarQuantidadeBalanca(valor: number, unidade?: string): string {
  const numFormatado = Number.isFinite(valor) ? formatadorBalanca3Casas.format(valor) : "0,000";
  return unidade ? `${numFormatado} ${unidade.trim()}` : numFormatado;
}

/**
 * Formata data no fuso horário de Mato Grosso (America/Cuiaba): DD/MM/AAAA.
 */
export function formatarDataCuiaba(data: Date | string | number): string {
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return "";
  return formatadorDataCuiaba.format(d);
}

/**
 * Formata data e hora no fuso horário de Mato Grosso (America/Cuiaba): DD/MM/AAAA, HH:mm:ss.
 */
export function formatarDataHoraCuiaba(data: Date | string | number): string {
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return "";
  return formatadorDataHoraCuiaba.format(d);
}

/**
 * Alias compatível para formatação de data no fuso oficial America/Cuiaba (DD/MM/AAAA).
 */
export function formatarData(data: Date | string | number): string {
  return formatarDataCuiaba(data);
}

/**
 * Alias compatível para formatação de data e hora no fuso oficial America/Cuiaba (DD/MM/AAAA, HH:mm:ss).
 */
export function formatarDataHora(data: Date | string | number): string {
  return formatarDataHoraCuiaba(data);
}

// ============================================================================
// CPF (Módulo 11 Receita Federal)
// ============================================================================

export function validarCpf(cpf: string): boolean {
  const limpo = String(cpf ?? "").replace(/\D/g, "");
  if (limpo.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(limpo)) return false;

  let soma1 = 0;
  for (let i = 0; i < 9; i++) {
    soma1 += Number(limpo[i]) * (10 - i);
  }
  const resto1 = (soma1 * 10) % 11;
  const dv1 = resto1 === 10 ? 0 : resto1;
  if (dv1 !== Number(limpo[9])) return false;

  let soma2 = 0;
  for (let i = 0; i < 10; i++) {
    soma2 += Number(limpo[i]) * (11 - i);
  }
  const resto2 = (soma2 * 10) % 11;
  const dv2 = resto2 === 10 ? 0 : resto2;
  return dv2 === Number(limpo[10]);
}

export function mascararCpf(cpf: string): string {
  const d = String(cpf ?? "")
    .replace(/\D/g, "")
    .slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

// ============================================================================
// CNPJ Numérico e Alfanumérico 2026 (IN RFB nº 2.229/2024 - Módulo 11 Oficial)
// ============================================================================

const PESOS_CNPJ_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;
const PESOS_CNPJ_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] as const;

/**
 * Converte um caractere alfanumérico (0-9, A-Z) para seu valor no cálculo do DV do CNPJ
 * conforme Nota Técnica da Receita Federal (ASCII code - 48).
 */
function valorCaractereCnpj(char: string): number {
  return char.charCodeAt(0) - 48;
}

/**
 * Calcula os 2 dígitos verificadores (Módulo 11 RFB) para uma base de 12 caracteres
 * (numérica ou alfanumérica 2026).
 */
export function calcularDigitosCnpj(base12: string): string {
  const limpa = String(base12 ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  if (limpa.length !== 12) {
    throw new Error("A base do CNPJ deve conter exatamente 12 caracteres alfanuméricos.");
  }

  let soma1 = 0;
  for (let i = 0; i < 12; i++) {
    soma1 += valorCaractereCnpj(limpa[i]!) * PESOS_CNPJ_1[i]!;
  }
  const resto1 = soma1 % 11;
  const dv1 = resto1 < 2 ? 0 : 11 - resto1;

  const base13 = `${limpa}${dv1}`;
  let soma2 = 0;
  for (let i = 0; i < 13; i++) {
    soma2 += valorCaractereCnpj(base13[i]!) * PESOS_CNPJ_2[i]!;
  }
  const resto2 = soma2 % 11;
  const dv2 = resto2 < 2 ? 0 : 11 - resto2;

  return `${dv1}${dv2}`;
}

/**
 * Valida CNPJ numérico tradicional ou CNPJ alfanumérico 2026 (12 alfanuméricos + 2 dígitos numéricos)
 * usando o algoritmo oficial Módulo 11 da Receita Federal.
 */
export function validarCnpj(cnpj: string): boolean {
  const limpo = String(cnpj ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  if (limpo.length !== 14) return false;

  // Os 12 primeiros podem ser [0-9A-Z], os 2 últimos (DVs) devem ser numéricos [0-9]
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(limpo)) return false;

  // Rejeita sequências com todos os 14 caracteres idênticos (ex.: 00000000000000, 11111111111111)
  if (/^([0-9A-Z])\1{13}$/.test(limpo)) return false;
  // Rejeita raiz + ordem toda zerada com DV 00
  if (limpo === "00000000000000") return false;

  const base12 = limpo.slice(0, 12);
  const dvInformado = limpo.slice(12, 14);
  const dvCalculado = calcularDigitosCnpj(base12);
  return dvInformado === dvCalculado;
}

export function validarCnpjAlfanumerico(cnpj: string): boolean {
  return validarCnpj(cnpj);
}

export function mascararCnpj(cnpj: string): string {
  const limpo = String(cnpj ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "")
    .slice(0, 14);
  if (limpo.length <= 2) return limpo;
  if (limpo.length <= 5) return `${limpo.slice(0, 2)}.${limpo.slice(2)}`;
  if (limpo.length <= 8) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5)}`;
  if (limpo.length <= 12) return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8)}`;
  return `${limpo.slice(0, 2)}.${limpo.slice(2, 5)}.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-${limpo.slice(12, 14)}`;
}

// ============================================================================
// CEP, Telefone com DDD e Placa Mercosul
// ============================================================================

export function validarCep(cep: string): boolean {
  const limpo = String(cep ?? "").replace(/\D/g, "");
  return /^\d{8}$/.test(limpo) && limpo !== "00000000";
}

export function mascararCep(cep: string): string {
  const d = String(cep ?? "")
    .replace(/\D/g, "")
    .slice(0, 8);
  if (d.length <= 5) return d;
  return `${d.slice(0, 5)}-${d.slice(5, 8)}`;
}

export function validarTelefone(telefone: string): boolean {
  let d = String(telefone ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) {
    d = d.slice(2);
  }
  if (d.length !== 10 && d.length !== 11) return false;
  const ddd = Number(d.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  if (d.length === 11 && d[2] !== "9") return false;
  return true;
}

export function mascararTelefone(telefone: string): string {
  let d = String(telefone ?? "").replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) {
    d = d.slice(2);
  }
  d = d.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7, 11)}`;
}

export function validarPlacaMercosul(placa: string): boolean {
  const limpa = String(placa ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  // Aceita padrão Mercosul (ABC1D23) e padrão brasileiro anterior (ABC1234)
  return /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/.test(limpa);
}

export function mascararPlacaMercosul(placa: string): string {
  const limpa = String(placa ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 7);
  if (/^[A-Z]{3}[0-9]{4}$/.test(limpa)) {
    return `${limpa.slice(0, 3)}-${limpa.slice(3)}`;
  }
  return limpa;
}

// ============================================================================
// Chave PIX (CPF, CNPJ, E-mail, Telefone, EVP Aleatória ou BR Code EMV)
// ============================================================================

export interface ResultadoValidacaoChavePix {
  valida: boolean;
  tipo?: "cpf" | "cnpj" | "email" | "telefone" | "aleatoria_evp" | "emv_copia_cola";
  chaveFormatada?: string;
  motivo?: string;
}

export function validarChavePix(chave: string): ResultadoValidacaoChavePix {
  const valor = String(chave ?? "").trim();
  if (!valor) {
    return { valida: false, motivo: "Chave PIX vazia." };
  }

  // EMV Copia e Cola
  if (valor.startsWith("000201") && valor.includes("br.gov.bcb.pix")) {
    return { valida: true, tipo: "emv_copia_cola", chaveFormatada: valor };
  }

  // UUID / Chave aleatória EVP
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(valor)) {
    return { valida: true, tipo: "aleatoria_evp", chaveFormatada: valor.toLowerCase() };
  }

  // E-mail
  if (valor.includes("@")) {
    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor) && valor.length <= 77;
    return emailValido
      ? { valida: true, tipo: "email", chaveFormatada: valor.toLowerCase() }
      : { valida: false, motivo: "E-mail inválido para chave PIX." };
  }

  const apenasDigitos = valor.replace(/\D/g, "");
  const alfanum = valor.toUpperCase().replace(/[^0-9A-Z]/g, "");

  // CPF (quando não começa com +55 e passa no DV de CPF)
  if (!valor.startsWith("+") && apenasDigitos.length === 11 && validarCpf(apenasDigitos)) {
    return { valida: true, tipo: "cpf", chaveFormatada: mascararCpf(apenasDigitos) };
  }

  // CNPJ numérico ou alfanumérico 2026
  if (alfanum.length === 14 && validarCnpj(alfanum)) {
    return { valida: true, tipo: "cnpj", chaveFormatada: mascararCnpj(alfanum) };
  }

  // Telefone
  if (validarTelefone(valor)) {
    return { valida: true, tipo: "telefone", chaveFormatada: mascararTelefone(valor) };
  }

  return { valida: false, motivo: "Formato ou dígito verificador da chave PIX inválido." };
}

export function mascararChavePix(chave: string): string {
  const res = validarChavePix(chave);
  return res.chaveFormatada ?? String(chave ?? "").trim();
}

// ============================================================================
// Chave de Acesso NF-e de 44 Dígitos (Módulo 11 SEFAZ) e NCM / CEST
// ============================================================================

export function calcularDigitoChaveNfe44(base43: string): number {
  const limpa = String(base43 ?? "").replace(/\D/g, "");
  if (limpa.length !== 43) {
    throw new Error("A base da chave NF-e deve possuir 43 dígitos.");
  }
  let peso = 2;
  let soma = 0;
  for (let i = 42; i >= 0; i--) {
    soma += Number(limpa[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  const resto = soma % 11;
  return resto === 0 || resto === 1 ? 0 : 11 - resto;
}

export interface ResultadoValidacaoChaveNfe44 {
  valida: boolean;
  chaveLimpa: string;
  uf?: string;
  aamm?: string;
  cnpjEmitente?: string;
  modelo?: string;
  serie?: string;
  numeroNota?: string;
  digitoInformado?: number;
  digitoCalculado?: number;
  motivo?: string;
}

export function validarChaveNfe44(chave: string): ResultadoValidacaoChaveNfe44 {
  const chaveLimpa = String(chave ?? "").replace(/\D/g, "");
  if (chaveLimpa.length !== 44) {
    return {
      valida: false,
      chaveLimpa,
      motivo: `Chave NF-e deve ter exatamente 44 dígitos (informado: ${chaveLimpa.length}).`,
    };
  }

  const uf = chaveLimpa.slice(0, 2);
  const aamm = chaveLimpa.slice(2, 6);
  const cnpjEmitente = chaveLimpa.slice(6, 20);
  const modelo = chaveLimpa.slice(20, 22);
  const serie = chaveLimpa.slice(22, 25);
  const numeroNota = chaveLimpa.slice(25, 34);
  const digitoInformado = Number(chaveLimpa.slice(43, 44));
  const digitoCalculado = calcularDigitoChaveNfe44(chaveLimpa.slice(0, 43));

  if (digitoInformado !== digitoCalculado) {
    return {
      valida: false,
      chaveLimpa,
      uf,
      aamm,
      cnpjEmitente,
      modelo,
      serie,
      numeroNota,
      digitoInformado,
      digitoCalculado,
      motivo: `Dígito verificador Módulo 11 inválido (informado ${digitoInformado}, calculado ${digitoCalculado}).`,
    };
  }

  return {
    valida: true,
    chaveLimpa,
    uf,
    aamm,
    cnpjEmitente,
    modelo,
    serie,
    numeroNota,
    digitoInformado,
    digitoCalculado,
  };
}

export function mascararChaveNfe44(chave: string): string {
  const limpo = String(chave ?? "")
    .replace(/\D/g, "")
    .slice(0, 44);
  const blocos: string[] = [];
  for (let i = 0; i < limpo.length; i += 4) {
    blocos.push(limpo.slice(i, i + 4));
  }
  return blocos.join(" ");
}

export function validarNcm(ncm: string): boolean {
  const limpo = String(ncm ?? "").replace(/\D/g, "");
  return /^\d{8}$/.test(limpo) && limpo !== "00000000";
}

export function mascararNcm(ncm: string): string {
  const d = String(ncm ?? "")
    .replace(/\D/g, "")
    .slice(0, 8);
  if (d.length <= 4) return d;
  if (d.length <= 6) return `${d.slice(0, 4)}.${d.slice(4)}`;
  return `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}`;
}

export function validarCest(cest: string): boolean {
  const limpo = String(cest ?? "").replace(/\D/g, "");
  return /^\d{7}$/.test(limpo) && limpo !== "0000000";
}

export function mascararCest(cest: string): string {
  const d = String(cest ?? "")
    .replace(/\D/g, "")
    .slice(0, 7);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 7)}`;
}

export function formatarCpf(cpf: string): string {
  return mascararCpf(cpf);
}

export function formatarCnpj(cnpj: string): string {
  return mascararCnpj(cnpj);
}

export function formatarCep(cep: string): string {
  return mascararCep(cep);
}

export function formatarTelefone(telefone: string): string {
  return mascararTelefone(telefone);
}

export function formatarPlacaMercosul(placa: string): string {
  return mascararPlacaMercosul(placa);
}

export function formatarChavePix(chave: string): string {
  return mascararChavePix(chave);
}

export function formatarChaveNfe44(chave: string): string {
  return mascararChaveNfe44(chave);
}

export function formatarNcm(ncm: string): string {
  return mascararNcm(ncm);
}

export function formatarCest(cest: string): string {
  return mascararCest(cest);
}

// ============================================================================
// Consulta BrasilAPI (CEP v2 e CNPJ v1) com Cache em Memória e Fallback Manual
// ============================================================================

export interface DadosCepBrasilApi {
  cep: string;
  state: string;
  city: string;
  neighborhood: string;
  street: string;
  service?: string;
}

export interface ResultadoConsultaCep {
  sucesso: boolean;
  origem: "cache" | "brasilapi" | "fallback_manual";
  permitirDigitacaoManual: boolean;
  dados?: DadosCepBrasilApi;
  erro?: string;
}

export interface DadosCnpjBrasilApi {
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  uf: string;
  municipio: string;
  bairro?: string;
  logradouro?: string;
  numero?: string;
  cep?: string;
  descricao_situacao_cadastral?: string;
}

export interface ResultadoConsultaCnpj {
  sucesso: boolean;
  origem: "cache" | "brasilapi" | "fallback_manual";
  permitirDigitacaoManual: boolean;
  dados?: DadosCnpjBrasilApi;
  erro?: string;
}

const cacheCepMemoria = new Map<string, DadosCepBrasilApi>();
const cacheCnpjMemoria = new Map<string, DadosCnpjBrasilApi>();

export function limparCacheBrasilApi(): void {
  cacheCepMemoria.clear();
  cacheCnpjMemoria.clear();
}

export async function consultarCepBrasilApi(
  cep: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<ResultadoConsultaCep> {
  const cepLimpo = String(cep ?? "").replace(/\D/g, "");
  if (!validarCep(cepLimpo)) {
    return {
      sucesso: false,
      origem: "fallback_manual",
      permitirDigitacaoManual: true,
      erro: "CEP inválido (informe 8 dígitos numéricos).",
    };
  }

  const emCache = cacheCepMemoria.get(cepLimpo);
  if (emCache) {
    return {
      sucesso: true,
      origem: "cache",
      permitirDigitacaoManual: false,
      dados: emCache,
    };
  }

  try {
    const resposta = await fetchImpl(`https://brasilapi.com.br/api/cep/v2/${cepLimpo}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!resposta.ok) {
      return {
        sucesso: false,
        origem: "fallback_manual",
        permitirDigitacaoManual: true,
        erro: `BrasilAPI CEP retornou status ${resposta.status}. Preencha o endereço manualmente.`,
      };
    }
    const json = (await resposta.json()) as DadosCepBrasilApi;
    const normalizado: DadosCepBrasilApi = {
      cep: mascararCep(json.cep || cepLimpo),
      state: json.state || "MT",
      city: json.city || "",
      neighborhood: json.neighborhood || "",
      street: json.street || "",
      service: json.service,
    };
    cacheCepMemoria.set(cepLimpo, normalizado);
    return {
      sucesso: true,
      origem: "brasilapi",
      permitirDigitacaoManual: false,
      dados: normalizado,
    };
  } catch (err) {
    return {
      sucesso: false,
      origem: "fallback_manual",
      permitirDigitacaoManual: true,
      erro: err instanceof Error ? err.message : "Falha de conexão com BrasilAPI CEP. Preencha manualmente.",
    };
  }
}

export async function consultarCnpjBrasilApi(
  cnpj: string,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<ResultadoConsultaCnpj> {
  const cnpjLimpo = String(cnpj ?? "")
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, "");
  if (!validarCnpj(cnpjLimpo)) {
    return {
      sucesso: false,
      origem: "fallback_manual",
      permitirDigitacaoManual: true,
      erro: "CNPJ inválido pelo cálculo de dígito verificador (Módulo 11 RFB).",
    };
  }

  const emCache = cacheCnpjMemoria.get(cnpjLimpo);
  if (emCache) {
    return {
      sucesso: true,
      origem: "cache",
      permitirDigitacaoManual: false,
      dados: emCache,
    };
  }

  try {
    const resposta = await fetchImpl(`https://brasilapi.com.br/api/cnpj/v1/${cnpjLimpo}`, {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!resposta.ok) {
      return {
        sucesso: false,
        origem: "fallback_manual",
        permitirDigitacaoManual: true,
        erro: `BrasilAPI CNPJ retornou status ${resposta.status}. Preencha os dados cadastrais manualmente.`,
      };
    }
    const json = (await resposta.json()) as DadosCnpjBrasilApi;
    const normalizado: DadosCnpjBrasilApi = {
      cnpj: mascararCnpj(json.cnpj || cnpjLimpo),
      razao_social: json.razao_social || "",
      nome_fantasia: json.nome_fantasia || "",
      uf: json.uf || "",
      municipio: json.municipio || "",
      bairro: json.bairro,
      logradouro: json.logradouro,
      numero: json.numero,
      cep: json.cep,
      descricao_situacao_cadastral: json.descricao_situacao_cadastral,
    };
    cacheCnpjMemoria.set(cnpjLimpo, normalizado);
    return {
      sucesso: true,
      origem: "brasilapi",
      permitirDigitacaoManual: false,
      dados: normalizado,
    };
  } catch (err) {
    return {
      sucesso: false,
      origem: "fallback_manual",
      permitirDigitacaoManual: true,
      erro: err instanceof Error ? err.message : "Falha de conexão com BrasilAPI CNPJ. Preencha manualmente.",
    };
  }
}
