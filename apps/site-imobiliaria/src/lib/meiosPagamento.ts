import QRCode from "qrcode";
import { publicarEventoInterno } from "./barramentoEventosResolve";
import { carregarOrdensServico, salvarOrdensServico } from "./resolveStorage";

export type FormaPagamentoId =
  | "pix"
  | "cartao_credito"
  | "cartao_debito"
  | "boleto_bancario"
  | "faturado_pj"
  | "maquininha_pos_local";

export type BandeiraCartao = "visa" | "mastercard" | "elo" | "hipercard" | "amex" | "desconhecida";

export interface ParcelaCartao {
  numero: number;
  valorParcela: number;
  total: number;
  juros: boolean;
  taxaMensal: number;
  texto: string;
}

export interface DadosPixBacen {
  chave: string;
  tipoChave: "email" | "cnpj" | "telefone" | "aleatoria";
  beneficiario: string;
  cidade: string;
  valor: number;
  idTransacao: string;
  payloadEmv: string;
  qrCodeDataUrl: string;
  expiraEm: string;
}

export interface DadosBoletoBancario {
  banco: string;
  codigoBanco: string;
  linhaDigitavel: string;
  codigoBarras: string;
  vencimento: string;
  beneficiario: string;
  cnpjBeneficiario: string;
  nossoNumero: string;
  valor: number;
}

export interface RegistroPagamento {
  id: string;
  ordemServicoId?: string;
  numeroOs?: string;
  clienteNome: string;
  clienteCpfCnpj?: string;
  forma: FormaPagamentoId;
  valorBruto: number;
  desconto: number;
  valorLiquido: number;
  parcelas?: number;
  status: "confirmado" | "pendente" | "estornado";
  pagoEm: string;
  nsuAutorizacao?: string;
  detalhes?: {
    bandeira?: string;
    finalCartao?: string;
    txIdPix?: string;
    linhaDigitavelBoleto?: string;
    prazoFaturadoDias?: number;
  };
}

// Configurações Oficiais da Empresa em Tangará da Serra (MT)
export const CONFIG_PAGAMENTO_RESOLVE = {
  chavePixPadrao: "financeiro@casanova.kytto.com.br",
  cnpj: "48.910.234/0001-88",
  razaoSocial: "Resolve Casa Nova Manutencoes e Obras Ltda",
  nomeFantasia: "Resolve Casa Nova",
  cidade: "Tangara da Serra",
  uf: "MT",
  bancoPrincipal: "748 - Banco Cooperativo Sicredi S.A.",
  agencia: "0810",
  contaCorrente: "54321-9",
  descontoPixPercentual: 5, // 5% de desconto no Pix à vista
  maxParcelasSemJuros: 3,
  maxParcelasTotal: 12,
  taxaJurosMensalCartao: 1.49, // 1.49% a.m. a partir da 4ª parcela
};

const CHAVE_STORAGE_PAGAMENTOS = "resolve_pagamentos_realizados_v1";

/**
 * Calcula CRC16 CCITT (0xFFFF) padrão EMV / Pix do Banco Central do Brasil
 */
function calcularCrc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/**
 * Formata um campo no padrão TLV (Tag-Length-Value) do padrão EMV
 */
function tlv(tag: string, valor: string): string {
  const len = valor.length.toString().padStart(2, "0");
  return `${tag}${len}${valor}`;
}

/**
 * Gera Payload Oficial Pix Copia e Cola (BR Code / Bacen)
 */
export function gerarPayloadPixBacen(
  valor: number,
  txId = `RES${Date.now().toString().slice(-8)}`,
  chave = CONFIG_PAGAMENTO_RESOLVE.chavePixPadrao,
  beneficiario = CONFIG_PAGAMENTO_RESOLVE.nomeFantasia,
  cidade = CONFIG_PAGAMENTO_RESOLVE.cidade,
): string {
  const chaveLimpa = chave.trim();
  const valorFormatado = valor.toFixed(2);
  const txIdLimpo = txId.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "RESOLVECASANOVA";

  // Sub-campos do Merchant Account Information (Tag 26)
  const gui = tlv("00", "br.gov.bcb.pix");
  const chaveCampo = tlv("01", chaveLimpa);
  const campo26 = tlv("26", `${gui}${chaveCampo}`);

  // Sub-campos dos Dados Adicionais (Tag 62)
  const txIdCampo = tlv("05", txIdLimpo);
  const campo62 = tlv("62", txIdCampo);

  // Montagem do payload base sem o CRC
  const raw =
    tlv("00", "01") + // Payload Format Indicator
    tlv("01", "12") + // Point of Initiation (12 = dinâmico / valor pré-definido)
    campo26 +
    tlv("52", "0000") + // Merchant Category Code (0000 = geral)
    tlv("53", "986") + // Transaction Currency (986 = Real BRL)
    tlv("54", valorFormatado) + // Transaction Amount
    tlv("58", "BR") + // Country Code
    tlv("59", beneficiario.slice(0, 25)) + // Merchant Name
    tlv("60", cidade.slice(0, 15)) + // Merchant City
    campo62 +
    "6304"; // Tag 63 com tamanho 04

  const crc = calcularCrc16(raw);
  return `${raw}${crc}`;
}

/**
 * Gera objeto completo de Pix com QR Code Data URL
 */
export async function gerarDadosPixComQrCode(
  valor: number,
  txId?: string,
  descontoAplicado = true,
): Promise<DadosPixBacen> {
  const valorFinal = descontoAplicado
    ? Number((valor * (1 - CONFIG_PAGAMENTO_RESOLVE.descontoPixPercentual / 100)).toFixed(2))
    : valor;

  const idTransacao = txId || `RES${Date.now().toString().slice(-8)}`;
  const payload = gerarPayloadPixBacen(valorFinal, idTransacao);
  const qrCodeDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 1,
    color: { dark: "#091e3a", light: "#ffffff" },
  });

  const expira = new Date(Date.now() + 15 * 60 * 1000); // 15 minutos

  return {
    chave: CONFIG_PAGAMENTO_RESOLVE.chavePixPadrao,
    tipoChave: "email",
    beneficiario: CONFIG_PAGAMENTO_RESOLVE.nomeFantasia,
    cidade: CONFIG_PAGAMENTO_RESOLVE.cidade,
    valor: valorFinal,
    idTransacao,
    payloadEmv: payload,
    qrCodeDataUrl,
    expiraEm: expira.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
  };
}

/**
 * Detecta a bandeira de um cartão de crédito pelo número
 */
export function detectarBandeiraCartao(numeroCartao: string): BandeiraCartao {
  const limpo = numeroCartao.replace(/\D/g, "");
  if (!limpo) return "desconhecida";

  if (/^4/.test(limpo)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(limpo)) return "mastercard";
  if (/^(4011|4312|4389|4514|4576|5041|5066|5090|6277|6362|6363|650|6516|6550)/.test(limpo)) return "elo";
  if (/^(606282|3841)/.test(limpo)) return "hipercard";
  if (/^3[47]/.test(limpo)) return "amex";

  return "desconhecida";
}

/**
 * Validação do algoritmo de Luhn para números de cartão
 */
export function validarNumeroCartaoLuhn(numero: string): boolean {
  const limpo = numero.replace(/\D/g, "");
  if (limpo.length < 13 || limpo.length > 19) return false;

  let soma = 0;
  let deveDobrar = false;
  for (let i = limpo.length - 1; i >= 0; i--) {
    let digito = parseInt(limpo.charAt(i), 10);
    if (deveDobrar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    soma += digito;
    deveDobrar = !deveDobrar;
  }
  return soma % 10 === 0;
}

/**
 * Calcula tabela completa de parcelamento em até 12x
 */
export function calcularTabelaParcelas(valorTotal: number): ParcelaCartao[] {
  const parcelas: ParcelaCartao[] = [];
  const max = CONFIG_PAGAMENTO_RESOLVE.maxParcelasTotal;
  const semJurosAte = CONFIG_PAGAMENTO_RESOLVE.maxParcelasSemJuros;
  const taxaJuros = CONFIG_PAGAMENTO_RESOLVE.taxaJurosMensalCartao / 100;

  for (let n = 1; n <= max; n++) {
    if (n <= semJurosAte) {
      const vParcela = Number((valorTotal / n).toFixed(2));
      parcelas.push({
        numero: n,
        valorParcela: vParcela,
        total: valorTotal,
        juros: false,
        taxaMensal: 0,
        texto: `${n}x de R$ ${vParcela.toFixed(2).replace(".", ",")} sem juros`,
      });
    } else {
      // Coeficiente de financiamento com juros compostos
      const fator = (taxaJuros * (1 + taxaJuros) ** n) / ((1 + taxaJuros) ** n - 1);
      const vParcela = Number((valorTotal * fator).toFixed(2));
      const totalComJuros = Number((vParcela * n).toFixed(2));
      parcelas.push({
        numero: n,
        valorParcela: vParcela,
        total: totalComJuros,
        juros: true,
        taxaMensal: CONFIG_PAGAMENTO_RESOLVE.taxaJurosMensalCartao,
        texto: `${n}x de R$ ${vParcela.toFixed(2).replace(".", ",")} (total R$ ${totalComJuros.toFixed(2).replace(".", ",")})`,
      });
    }
  }
  return parcelas;
}

/**
 * Gera Linha Digitável e Código de Barras formatado para Boleto Sicredi
 */
export function gerarDadosBoletoSicredi(
  valor: number,
  vencimentoDias = 3,
  nossoNumeroParam?: string,
): DadosBoletoBancario {
  const nossoNum = nossoNumeroParam || `26${Date.now().toString().slice(-6)}`;
  const dataVenc = new Date();
  dataVenc.setDate(dataVenc.getDate() + vencimentoDias);

  // Linha digitável fictícia padronizada (5 blocos Febraban)
  const bloco1 = "74891.12344";
  const bloco2 = `${nossoNum.slice(0, 5)}.678901`;
  const bloco3 = `${nossoNum.slice(5) || "12345"}.123456`;
  const bloco4 = "1";
  const valorCentavos = Math.round(valor * 100)
    .toString()
    .padStart(10, "0");
  const bloco5 = `9${valorCentavos}`;

  const linhaDigitavel = `${bloco1} ${bloco2} ${bloco3} ${bloco4} ${bloco5}`;
  const codigoBarras = `74891${bloco4}${bloco5}${nossoNum}0810543219`;

  return {
    banco: CONFIG_PAGAMENTO_RESOLVE.bancoPrincipal,
    codigoBanco: "748",
    linhaDigitavel,
    codigoBarras,
    vencimento: dataVenc.toLocaleDateString("pt-BR"),
    beneficiario: `${CONFIG_PAGAMENTO_RESOLVE.razaoSocial} · Tangará da Serra/MT`,
    cnpjBeneficiario: CONFIG_PAGAMENTO_RESOLVE.cnpj,
    nossoNumero: nossoNum,
    valor,
  };
}

/**
 * Registra o pagamento realizado no sistema, quita a OS e publica no barramento de eventos
 */
export function registrarPagamentoRealizado(registro: Omit<RegistroPagamento, "id" | "pagoEm">): RegistroPagamento {
  const id = `pay-${Date.now().toString().slice(-6)}`;
  const pagoEm = new Date().toISOString();
  const completo: RegistroPagamento = {
    ...registro,
    id,
    pagoEm,
    nsuAutorizacao: registro.nsuAutorizacao || `AUT-${Math.floor(100000 + Math.random() * 900000)}`,
  };

  // 1. Salva no storage de pagamentos
  try {
    const raw = localStorage.getItem(CHAVE_STORAGE_PAGAMENTOS);
    const lista: RegistroPagamento[] = raw ? JSON.parse(raw) : [];
    lista.unshift(completo);
    localStorage.setItem(CHAVE_STORAGE_PAGAMENTOS, JSON.stringify(lista.slice(0, 100)));
  } catch {
    // Falha silenciosa de localStorage
  }

  // 2. Se houver OS vinculada, atualiza status para concluido/liquidado
  if (completo.ordemServicoId) {
    const ordens = carregarOrdensServico();
    const indice = ordens.findIndex((o) => o.id === completo.ordemServicoId);
    if (indice !== -1) {
      const os = ordens[indice]!;
      os.status = "concluido";
      if (!os.laudoTecnico) {
        os.laudoTecnico = {
          numeroLaudo: `LAUDO-${Date.now().toString().slice(-6)}`,
          concluidoEm: pagoEm,
          parecerTecnico: `Serviço liquidado via ${completo.forma.toUpperCase()} com garantia legal de 90 dias confirmada.`,
          materiaisUtilizados: ["Peças e insumos homologados"],
          garantiaDias: 90,
          garantiaValidade: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toLocaleDateString("pt-BR"),
          assinaturaTecnico: os.tecnicoAlocado?.nome || "Técnico Oficial Resolve",
        };
      }
      salvarOrdensServico(ordens);
    }
  }

  // 3. Publica eventos no barramento interno
  publicarEventoInterno("comissao:pix_gerada", {
    osId: completo.ordemServicoId || id,
    numeroOs: completo.numeroOs || `OS-${id}`,
    tecnico: "Equipe Resolve",
    valorComissao: Number((completo.valorLiquido * 0.35).toFixed(2)),
    chavePix: "financeiro@casanova.kytto.com.br",
    geradoEm: pagoEm,
  });

  publicarEventoInterno("os:status_alterado", {
    osId: completo.ordemServicoId || id,
    numeroOs: completo.numeroOs || `OS-${id}`,
    statusNovo: "concluido",
    alteradoPor: `Pagamento (${completo.forma})`,
    timestamp: pagoEm,
  });

  return completo;
}

/**
 * Carrega o histórico de pagamentos registrados
 */
export function carregarHistoricoPagamentos(): RegistroPagamento[] {
  try {
    const raw = localStorage.getItem(CHAVE_STORAGE_PAGAMENTOS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
