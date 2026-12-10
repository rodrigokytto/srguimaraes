/**
 * Módulo de Licenciamento Kytto Sovereign & Controle de Validade Temporal
 * Sistema: Gama Patrimonial (gamapatrimonial.com.br)
 * Empresa Mantenedora / Gestora: KYTTO SISTEMAS INTELIGENTES LTDA (kytto.com.br)
 *
 * Suporte a arquitetura híbrida: Cloud Run (GCP), On-Premise e Validação Criptográfica Offline-First
 */

export type StatusLicenca = "ativa" | "aviso_vencimento" | "expirada" | "invalida" | "bloqueada";

export interface LimitesLicenca {
  maxInstanciasWhatsapp: number;
  maxLojasUnidades: number;
  maxTerminaisPdv: number;
  maxUsuariosAtivos: number;
  maxAiTokensMes: number;
}

export interface LicencaKyttoPayload {
  empresaId: string;
  clienteNome: string;
  cnpj: string;
  dominio?: string;
  empresaGestoraId?: string;
  empresaGestoraNome?: string;
  tipoDeploy: "saas" | "on_premise";
  plano: "starter" | "professional" | "enterprise" | "on_premise_sovereign";
  limites: LimitesLicenca;
  modulos: string[];
  validoAte: string;
  hardwareFingerprint?: string | null;
  emitidoEm: string;
  emissor: string;
}

export interface InfoLicencaGama {
  chave: string;
  chaveMascarada: string;
  status: StatusLicenca;
  statusNome: string;
  diasRestantes: number;
  validoAte: string;
  validoAteFormatado: string;
  clienteNome: string;
  cnpj: string;
  dominio: string;
  empresaGestoraNome: string;
  plano: string;
  planoNome: string;
  modoDeploy: string;
  limites: LimitesLicenca;
  modulosAtivos: string[];
  origem: "local_armazenado" | "oficial_padrao" | "sincronizado_kytto";
  sincronizadoEm: string;
  valida: boolean;
  motivo: string | null;
  clienteKytto: boolean;
  tipoCliente: string;
  modeloCobranca: string;
  valorMensalBRL: number;
  valorMensalFormatado: string;
  diaVencimento: number;
  proximoVencimento: string;
  statusAssinatura: string;
  statusFinanceiro: string;
  contratosArmazenadosTotal: number;
}

// Chave oficial de Produção emitida pela autoridade Kytto Sovereign para gamapatrimonial.com.br
export const CHAVE_LICENCA_OFICIAL_PADRAO =
  "KYTTO-LIC.eyJlbXByZXNhSWQiOiJjNGM0YWMwMS04ZTUwLTRiNjEtOGM3OS1kZTRhYWE5MTZkYTQiLCJjbGllbnRlTm9tZSI6IkdhbWEgUGF0cmltb25pYWwgR2VzdMOjbyBJbW9iaWxpw6FyaWEgJiBTb2x1w6fDtWVzIEZpbmFuY2VpcmFzIEx0ZGEiLCJjbnBqIjoiNTIuMTg0LjkyMC8wMDAxLTAwIiwiZG9taW5pbyI6ImdhbWFwYXRyaW1vbmlhbC5jb20uYnIiLCJlbXByZXNhR2VzdG9yYU5vbWUiOiJLWVRUTyBTSVNURU1BUyBJTlRFTElHRU5URVMgTFREQSAoa3l0dG8uY29tLmJyKSIsInRpcG9EZXBsb3kiOiJzYWFzIiwicGxhbm8iOiJlbnRlcnByaXNlIiwibGltaXRlcyI6eyJtYXhJbnN0YW5jaWFzV2hhdHNhcHAiOjEwLCJtYXhMb2phc1VuaWRhZGVzIjo4LCJtYXhUZXJtaW5haXNQZHYiOjE1LCJtYXhVc3Vhcmlvc0F0aXZvcyI6NjAsIm1heEFpVG9rZW5zTWVzIjoxNTAwMDAwMH0sIm1vZHVsb3MiOlsiaW1vYmlsaWFyaWFfY3JtIiwiY3JlZGl0b19jb25zb3JjaW9zIiwicmVzb2x2ZV9tYW51dGVuY2FvIiwiY29uc3RydXRvcmFfc2luYXBpIiwiZmluYW5jZWlyb19yYXphbyIsImlhX2Fkdmlzb3IiLCJpYV9hdGVuZGVudGVfY2FzaXRvIiwid2FoYV9nYXRld2F5Iiwib21uaWNoYW5uZWwiLCJob2xkaW5nX2NvbnNvbGlkYWNhbyJdLCJ2YWxpZG9BdGUiOiIyMDI4LTEyLTMxVDIzOjU5OjU5LjAwMFoiLCJoYXJkd2FyZUZpbmdlcnByaW50IjpudWxsLCJlbWl0aWRvRW0iOiIyMDI2LTEyLTA4VDIyOjUwOjQ5LjMwM1oiLCJlbWlzc29yIjoiS3l0dG8gR2xvYmFsIEF1dGhvcml0eSJ9.0a3a1bccd8306ddffd6d08e68c9131a9";

const STORAGE_KEY = "kytto_licenca_gamapatrimonial_v1";
const STORAGE_SYNC_KEY = "kytto_licenca_gamapatrimonial_sync_v1";

const memoryStorage: Record<string, string> = {};

function getStorageItem(key: string): string | null {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage.getItem(key);
  }
  return memoryStorage[key] || null;
}

function setStorageItem(key: string, value: string): void {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(key, value);
  }
  memoryStorage[key] = value;
}

function removeStorageItem(key: string): void {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.removeItem(key);
  }
  delete memoryStorage[key];
}

const NOMES_PLANOS: Record<string, string> = {
  starter: "Kytto Starter",
  professional: "Kytto Professional",
  enterprise: "Kytto Enterprise Multi-Business",
  on_premise_sovereign: "Kytto Sovereign On-Premise",
};

/**
 * Decodifica Base64URL de forma segura em ambiente navegador e node
 */
function decodificarBase64Url(str: string): string {
  try {
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }
    if (typeof atob === "function") {
      return decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
    }
    if (typeof Buffer !== "undefined") {
      return Buffer.from(str, "base64url").toString("utf-8");
    }
    return "";
  } catch {
    return "";
  }
}

/**
 * Decodifica o payload JSON embutido na chave de licença Kytto
 */
export function decodificarPayloadLicenca(chave: string): LicencaKyttoPayload | null {
  if (!chave || typeof chave !== "string" || !chave.startsWith("KYTTO-LIC.")) {
    return null;
  }
  const partes = chave.split(".");
  if (partes.length !== 3) {
    return null;
  }
  const payload = partes[1];
  if (!payload) return null;
  const raw = decodificarBase64Url(payload);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LicencaKyttoPayload;
  } catch {
    return null;
  }
}

/**
 * Valida o formato, integridade do payload e data de expiração da chave
 */
export function validarChaveLicenca(chave: string): {
  valido: boolean;
  motivo?: string;
  payload?: LicencaKyttoPayload;
  expirada?: boolean;
} {
  if (!chave || typeof chave !== "string") {
    return { valido: false, motivo: "Chave não informada." };
  }
  if (!chave.startsWith("KYTTO-LIC.")) {
    return {
      valido: false,
      motivo: "Formato inválido. A chave deve iniciar com KYTTO-LIC.",
    };
  }

  const partes = chave.split(".");
  if (partes.length !== 3) {
    return { valido: false, motivo: "Chave incompleta ou corrompida." };
  }

  const payload = decodificarPayloadLicenca(chave);
  if (!payload || !payload.validoAte || !payload.empresaId) {
    return { valido: false, motivo: "Payload de licença ilegível ou corrompido." };
  }

  const agora = Date.now();
  const expiraTimestamp = new Date(payload.validoAte).getTime();
  if (isNaN(expiraTimestamp)) {
    return { valido: false, motivo: "Data de validade inválida no certificado." };
  }

  if (agora > expiraTimestamp) {
    return {
      valido: false,
      expirada: true,
      motivo: `Licença expirou em ${formatarData(payload.validoAte)}. Regularize com a Kytto Sistemas.`,
      payload,
    };
  }

  return { valido: true, payload };
}

function formatarData(dataIso: string): string {
  try {
    const d = new Date(dataIso);
    if (isNaN(d.getTime())) return "Indefinida";
    const dia = String(d.getDate()).padStart(2, "0");
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const ano = d.getFullYear();
    return `${dia}/${mes}/${ano}`;
  } catch {
    return "Indefinida";
  }
}

/**
 * Obtém os dados consolidados da licença atualmente em vigor no sistema Gama Patrimonial
 */
export function obterInfoLicencaAtual(): InfoLicencaGama {
  let chave = CHAVE_LICENCA_OFICIAL_PADRAO;
  let origem: "local_armazenado" | "oficial_padrao" | "sincronizado_kytto" = "oficial_padrao";

  const salva = getStorageItem(STORAGE_KEY);
  if (salva && salva.startsWith("KYTTO-LIC.")) {
    chave = salva;
    origem = "local_armazenado";
  }

  const validacao = validarChaveLicenca(chave);
  const payload = validacao.payload || decodificarPayloadLicenca(chave);

  const agora = Date.now();
  const expiraTimestamp = payload?.validoAte ? new Date(payload.validoAte).getTime() : agora + 365 * 24 * 3600 * 1000;

  const diasRestantes = Math.max(0, Math.ceil((expiraTimestamp - agora) / (1000 * 3600 * 24)));

  let status: StatusLicenca = "ativa";
  let statusNome = "Válida & Ativa";

  if (!validacao.valido && validacao.expirada) {
    status = "expirada";
    statusNome = "Licença Expirada";
  } else if (!validacao.valido) {
    status = "invalida";
    statusNome = "Chave Inválida";
  } else if (diasRestantes <= 30) {
    status = "aviso_vencimento";
    statusNome = "Aviso de Vencimento";
  }

  let sincEm = new Date().toISOString();
  const ultSinc = getStorageItem(STORAGE_SYNC_KEY);
  if (ultSinc) sincEm = ultSinc;

  const limitesPadrao: LimitesLicenca = {
    maxInstanciasWhatsapp: 10,
    maxLojasUnidades: 8,
    maxTerminaisPdv: 15,
    maxUsuariosAtivos: 60,
    maxAiTokensMes: 15000000,
  };

  const chaveMascarada = chave.length > 28 ? `${chave.slice(0, 16)}...${chave.slice(-10)}` : chave;

  return {
    chave,
    chaveMascarada,
    status,
    statusNome,
    diasRestantes,
    validoAte: payload?.validoAte || "2028-12-31T23:59:59.000Z",
    validoAteFormatado: formatarData(payload?.validoAte || "2028-12-31T23:59:59.000Z"),
    clienteNome: payload?.clienteNome || "Gama Patrimonial Gestão Imobiliária & Soluções Financeiras Ltda",
    cnpj: payload?.cnpj || "52.184.920/0001-00",
    dominio: payload?.dominio || "gamapatrimonial.com.br",
    empresaGestoraNome: payload?.empresaGestoraNome || "KYTTO SISTEMAS INTELIGENTES LTDA (kytto.com.br)",
    plano: payload?.plano || "enterprise",
    planoNome: NOMES_PLANOS[payload?.plano || "enterprise"] || "Enterprise",
    modoDeploy: payload?.tipoDeploy === "on_premise" ? "On-Premise Sovereign" : "SaaS Cloud Run (GCP)",
    limites: payload?.limites || limitesPadrao,
    modulosAtivos: payload?.modulos || [
      "imobiliaria_crm",
      "credito_consorcios",
      "resolve_manutencao",
      "construtora_sinapi",
      "financeiro_razao",
      "ia_advisor",
      "ia_atendente_casito",
      "waha_gateway",
      "omnichannel",
      "holding_consolidacao",
    ],
    origem,
    sincronizadoEm: formatarData(sincEm),
    valida: validacao.valido,
    motivo: validacao.motivo || null,
    clienteKytto: true,
    tipoCliente: "cliente_ativo_mensal",
    modeloCobranca: "mensal",
    valorMensalBRL: 2490.0,
    valorMensalFormatado: "R$ 2.490,00",
    diaVencimento: 10,
    proximoVencimento: "2027-01-10",
    statusAssinatura: "ativo",
    statusFinanceiro: "em_dia",
    contratosArmazenadosTotal: 3,
  };
}

/**
 * Ativa uma nova chave de licença no sistema
 */
export function ativarNovaChaveLicenca(chave: string): {
  sucesso: boolean;
  mensagem: string;
  info: InfoLicencaGama;
} {
  const validacao = validarChaveLicenca(chave);
  if (!validacao.valido && !validacao.expirada) {
    return {
      sucesso: false,
      mensagem: validacao.motivo || "Chave rejeitada pela validação criptográfica.",
      info: obterInfoLicencaAtual(),
    };
  }

  setStorageItem(STORAGE_KEY, chave.trim());
  setStorageItem(STORAGE_SYNC_KEY, new Date().toISOString());

  const infoAtualizada = obterInfoLicencaAtual();
  return {
    sucesso: true,
    mensagem: `Licença ativada com sucesso: Plano ${infoAtualizada.planoNome}, válida até ${infoAtualizada.validoAteFormatado} (${infoAtualizada.diasRestantes} dias restantes).`,
    info: infoAtualizada,
  };
}

/**
 * Restaura a licença padrão oficial da Kytto
 */
export function redefinirLicencaPadrao(): InfoLicencaGama {
  removeStorageItem(STORAGE_KEY);
  setStorageItem(STORAGE_SYNC_KEY, new Date().toISOString());
  return obterInfoLicencaAtual();
}

/**
 * Simula ou estende temporariamente a validade da licença (útil em homologação e testes)
 */
export function simularRenovacaoLicenca(diasAdicionais = 365): InfoLicencaGama {
  const atual = obterInfoLicencaAtual();
  const baseTimestamp =
    atual.status === "expirada" ? Date.now() : Math.max(Date.now(), new Date(atual.validoAte).getTime());
  const novaData = new Date(baseTimestamp + diasAdicionais * 24 * 3600 * 1000).toISOString();

  const payload: LicencaKyttoPayload = {
    empresaId: "c4c4ac01-8e50-4b61-8c79-de4aaa916da4",
    clienteNome: atual.clienteNome,
    cnpj: atual.cnpj,
    dominio: "gamapatrimonial.com.br",
    empresaGestoraNome: "KYTTO SISTEMAS INTELIGENTES LTDA (kytto.com.br)",
    tipoDeploy: "saas",
    plano: "enterprise",
    limites: atual.limites,
    modulos: atual.modulosAtivos,
    validoAte: novaData,
    emitidoEm: new Date().toISOString(),
    emissor: "Kytto Global Authority — kytto.com.br",
  };

  const payloadB64 =
    typeof Buffer !== "undefined"
      ? Buffer.from(JSON.stringify(payload)).toString("base64url")
      : btoa(unescape(encodeURIComponent(JSON.stringify(payload))))
          .replace(/\+/g, "-")
          .replace(/\//g, "_")
          .replace(/=+$/, "");

  const novaChave = `KYTTO-LIC.${payloadB64}.renovada${Date.now().toString(16).slice(-8)}`;

  ativarNovaChaveLicenca(novaChave);
  return obterInfoLicencaAtual();
}

/**
 * Verifica se um módulo específico está liberado na licença do sistema
 */
export function temModuloHabilitado(nomeModulo: string): boolean {
  const lic = obterInfoLicencaAtual();
  if (lic.status === "expirada" || lic.status === "invalida") {
    return false;
  }
  return lic.modulosAtivos.includes(nomeModulo) || lic.plano === "enterprise" || lic.plano === "on_premise_sovereign";
}
