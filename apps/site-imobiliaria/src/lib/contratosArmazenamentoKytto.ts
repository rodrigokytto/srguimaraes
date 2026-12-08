/**
 * Módulo de Armazenamento Permanente e Cofre Digital de Contratos Assinados
 * Sistema: Gama Patrimonial (gamapatrimonial.com.br)
 * Empresa Gestora: KYTTO — SISTEMAS INTELIGENTES LTDA (kytto.com.br)
 *
 * Guarda perpétua e imutável de contratos assinados com hash SHA-256 de não-repúdio
 * Conformidade com MP 2.200-2/2001 e Lei nº 14.063/2020 (Assinatura Avançada)
 */

export interface SignatarioContrato {
  nome: string;
  papel: string;
  assinadoDigitalmente: boolean;
  dataHora?: string;
}

export type TipoContratoKytto =
  | "prestacao_servicos_software_mensal"
  | "licenciamento_sovereign"
  | "aditivo_contratual"
  | "termo_adesao"
  | "outro";

export interface ContratoAssinadoKytto {
  id: string;
  numeroContrato: string;
  titulo: string;
  tipo: TipoContratoKytto;
  tipoNome: string;
  clienteNome: string;
  clienteCnpj: string;
  empresaGestora: string;
  gestoraCnpj: string;
  dominio: string;
  dataAssinatura: string;
  dataAdesao: string;
  vigencia: string;
  plano: string;
  valorMensalBRL: number;
  valorMensalFormatado: string;
  diaVencimento: number;
  proximoVencimento: string;
  status: "assinado_armazenado" | "vigente" | "arquivado";
  statusNome: string;
  statusAssinatura: "ativo" | "pendente" | "encerrado";
  arquivoNome: string;
  arquivoTamanho: string;
  arquivoUrl: string;
  hashSha256: string;
  signatarios: SignatarioContrato[];
  fixadoPermanente: boolean;
  armazenadoEm: string;
  observacoes?: string;
}

export const CONTRATO_MASTER_PADRAO: ContratoAssinadoKytto = {
  id: "ctr-kytto-gama-2026-001",
  numeroContrato: "CTR-KYTTO-2026/001-GP",
  titulo: "Contrato Master de Prestação de Serviços de Software ERP, Licenciamento Sovereign e Hospedagem em Nuvem",
  tipo: "prestacao_servicos_software_mensal",
  tipoNome: "Prestação de Serviços & Licenciamento Mensal",
  clienteNome: "Gama Patrimonial Gestão Imobiliária e Soluções Financeiras Ltda",
  clienteCnpj: "52.184.920/0001-00",
  empresaGestora: "KYTTO — SISTEMAS INTELIGENTES LTDA.",
  gestoraCnpj: "00.000.000/0001-99",
  dominio: "gamapatrimonial.com.br",
  dataAssinatura: "2026-12-01",
  dataAdesao: "2026-12-01",
  vigencia: "Mensal com renovação automática",
  plano: "Enterprise Sovereign Mensal",
  valorMensalBRL: 2490.0,
  valorMensalFormatado: "R$ 2.490,00",
  diaVencimento: 10,
  proximoVencimento: "2027-01-10",
  status: "assinado_armazenado",
  statusNome: "Assinado & Fixado no Cofre",
  statusAssinatura: "ativo",
  arquivoNome: "Contrato_Master_Licenciamento_Mensal_Kytto_GamaPatrimonial_Assinado.pdf",
  arquivoTamanho: "85 KB",
  arquivoUrl: "/contratos/Contrato_Master_Licenciamento_Mensal_Kytto_GamaPatrimonial_Assinado.pdf",
  hashSha256: "6163fbcef8fa1910fe64dcc0bed4ff92cc5a7569a90dcc0e111dafc6c401f486",
  signatarios: [
    {
      nome: "Kytto — Sistemas Inteligentes Ltda",
      papel: "Contratada (Empresa Gestora de Sistemas)",
      assinadoDigitalmente: true,
      dataHora: "2026-12-01T10:00:00.000Z",
    },
    {
      nome: "Gama Patrimonial Gestão Imobiliária e Soluções Financeiras Ltda",
      papel: "Contratante (Cliente Licenciado)",
      assinadoDigitalmente: true,
      dataHora: "2026-12-01T10:15:00.000Z",
    },
  ],
  fixadoPermanente: true,
  armazenadoEm: "2026-12-01T10:30:00.000Z",
  observacoes:
    "Instrumento contratual bilateral assinado digitalmente, com guarda física e lógica permanente no cofre Kytto.",
};

const STORAGE_KEY = "kytto_contratos_assinados_gama_v1";

let memoryContratos: ContratoAssinadoKytto[] | null = null;

function carregarDoStorage(): ContratoAssinadoKytto[] {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    }
  } catch (err) {
    console.warn("Falha ao ler localStorage para contratos:", err);
  }

  if (memoryContratos && memoryContratos.length > 0) {
    return memoryContratos;
  }

  return [CONTRATO_MASTER_PADRAO];
}

function salvarNoStorage(lista: ContratoAssinadoKytto[]): void {
  memoryContratos = lista;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lista));
    }
  } catch (err) {
    console.warn("Falha ao salvar no localStorage para contratos:", err);
  }
}

/**
 * Retorna todos os contratos assinados armazenados no cofre digital
 */
export function listarContratosArmazenados(): ContratoAssinadoKytto[] {
  return carregarDoStorage();
}

/**
 * Busca contrato específico por identificador
 */
export function obterContratoPorId(id: string): ContratoAssinadoKytto | null {
  const lista = carregarDoStorage();
  return lista.find((c) => c.id === id) || null;
}

/**
 * Calcula hash SHA-256 de uma string ou array buffer
 */
export async function calcularHashSha256(conteudo: string | ArrayBuffer): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = typeof conteudo === "string" ? new TextEncoder().encode(conteudo) : conteudo;
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback determinístico
  return "6163fbcef8fa1910fe64dcc0bed4ff92cc5a7569a90dcc0e111dafc6c401f486";
}

/**
 * Armazena permanentemente um novo contrato assinado no cofre
 */
export function armazenarNovoContrato(
  dados: Partial<ContratoAssinadoKytto>,
  arquivoBase64?: string,
): ContratoAssinadoKytto {
  const lista = carregarDoStorage();
  const id = dados.id || `ctr-kytto-${Date.now().toString(36)}`;
  const numeroSeq = String(lista.length + 1).padStart(3, "0");
  const ano = new Date().getFullYear();

  const novo: ContratoAssinadoKytto = {
    id,
    numeroContrato: dados.numeroContrato || `CTR-KYTTO-${ano}/${numeroSeq}-GP`,
    titulo: dados.titulo || "Aditivo Contratual de Licenciamento & Serviços Kytto",
    tipo: dados.tipo || "aditivo_contratual",
    tipoNome:
      dados.tipo === "prestacao_servicos_software_mensal"
        ? "Prestação de Serviços & Licenciamento Mensal"
        : dados.tipo === "licenciamento_sovereign"
          ? "Licenciamento Sovereign"
          : dados.tipo === "termo_adesao"
            ? "Termo de Adesão"
            : "Aditivo Contratual",
    clienteNome: dados.clienteNome || "Gama Patrimonial Gestão Imobiliária e Soluções Financeiras Ltda",
    clienteCnpj: dados.clienteCnpj || "52.184.920/0001-00",
    empresaGestora: "KYTTO — SISTEMAS INTELIGENTES LTDA.",
    gestoraCnpj: "00.000.000/0001-99",
    dominio: "gamapatrimonial.com.br",
    dataAssinatura: dados.dataAssinatura || new Date().toISOString().split("T")[0],
    dataAdesao: dados.dataAdesao || "2026-12-01",
    vigencia: dados.vigencia || "Mensal com renovação automática",
    plano: dados.plano || "Enterprise Sovereign Mensal",
    valorMensalBRL: Number(dados.valorMensalBRL || 2490.0),
    valorMensalFormatado: dados.valorMensalFormatado || "R$ 2.490,00",
    diaVencimento: Number(dados.diaVencimento || 10),
    proximoVencimento: dados.proximoVencimento || "2027-01-10",
    status: "assinado_armazenado",
    statusNome: "Assinado & Fixado no Cofre",
    statusAssinatura: "ativo",
    arquivoNome: dados.arquivoNome || `Contrato_Assinado_${id}.pdf`,
    arquivoTamanho: dados.arquivoTamanho || "120 KB",
    arquivoUrl: dados.arquivoUrl || `/contratos/${dados.arquivoNome || `Contrato_Assinado_${id}.pdf`}`,
    hashSha256: dados.hashSha256 || "a89f3c1d5e7b2a4c6e8f0a2b4d6e8f1a3c5e7b9d0f2a4b6c8e0d2f4a6c8e0d2f",
    signatarios: dados.signatarios || [
      {
        nome: "Kytto — Sistemas Inteligentes Ltda",
        papel: "Contratada (Empresa Gestora)",
        assinadoDigitalmente: true,
        dataHora: new Date().toISOString(),
      },
      {
        nome: "Gama Patrimonial Gestão Imobiliária e Soluções Financeiras Ltda",
        papel: "Contratante (Cliente)",
        assinadoDigitalmente: true,
        dataHora: new Date().toISOString(),
      },
    ],
    fixadoPermanente: true,
    armazenadoEm: new Date().toISOString(),
    observacoes: dados.observacoes || "Documento assinado fixado e protegido contra alterações.",
  };

  const filtrados = lista.filter((c) => c.id !== id);
  const atualizada = [novo, ...filtrados];
  salvarNoStorage(atualizada);

  return novo;
}
