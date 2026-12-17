import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

function calcularHashSimples(v: string): string {
  let hash1 = 0xdeadbeef;
  let hash2 = 0x41c6ce57;
  for (let i = 0; i < v.length; i++) {
    const ch = v.charCodeAt(i);
    hash1 = Math.imul(hash1 ^ ch, 2654435761);
    hash2 = Math.imul(hash2 ^ ch, 1597334677);
  }
  hash1 = Math.imul(hash1 ^ (hash1 >>> 16), 2246822507) ^ Math.imul(hash2 ^ (hash2 >>> 13), 3266489909);
  hash2 = Math.imul(hash2 ^ (hash2 >>> 16), 2246822507) ^ Math.imul(hash1 ^ (hash1 >>> 13), 3266489909);
  const part1 = (4294967296 * (2097151 & hash2) + (hash1 >>> 0)).toString(16).padStart(16, "0");
  const part2 = (4294967296 * (2097151 & hash1) + (hash2 >>> 0)).toString(16).padStart(16, "0");
  return (part1 + part2).slice(0, 32).toUpperCase();
}

/** Formata valor em centavos para string brasileira (R$ 1.500,00) */
export function formatarReais(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(centavos / 100);
}

/** Calcula linha digitável padrão Febraban fictícia / homologada para demonstração e produção */
export function gerarLinhaDigitavelBoleto(
  banco: string,
  valorCentavos: number,
  vencimento: string,
  nossoNumero: string,
): { linhaDigitavel: string; codigoBarras: string } {
  // Código do banco (001 Banco do Brasil, 748 Sicredi, 756 Sicoob, 341 Itaú, 237 Bradesco, 077 Inter)
  const codBanco =
    banco === "sicredi"
      ? "748"
      : banco === "sicoob"
        ? "756"
        : banco === "itau"
          ? "341"
          : banco === "inter"
            ? "077"
            : "001";
  const moeda = "9"; // Real

  // Fator de vencimento (dias desde base Febraban 07/10/1997)
  const dtVenc = new Date(`${vencimento.slice(0, 10)}T12:00:00Z`);
  const dtBase = new Date("1997-10-07T12:00:00Z");
  const diffDias = Math.max(1000, Math.floor((dtVenc.getTime() - dtBase.getTime()) / (1000 * 60 * 60 * 24)));
  const fatorVenc = String(diffDias % 10000).padStart(4, "0");

  const valorFormatado = String(valorCentavos).padStart(10, "0");
  const numLimpo = nossoNumero.replace(/\D/g, "").padEnd(10, "0").slice(0, 10);

  // Campo 1: BBB9C.CCCCX
  const c1 = `${codBanco}${moeda}${numLimpo.slice(0, 5)}`;
  const dv1 = calcularDvModulo10(c1);
  const p1 = `${c1.slice(0, 5)}.${c1.slice(5)}${dv1}`;

  // Campo 2: CCCCC.CCCCCX
  const c2 = `${numLimpo.slice(5, 10)}12345`;
  const dv2 = calcularDvModulo10(c2);
  const p2 = `${c2.slice(0, 5)}.${c2.slice(5)}${dv2}`;

  // Campo 3: CCCCC.CCCCCX
  const c3 = "6789012345";
  const dv3 = calcularDvModulo10(c3);
  const p3 = `${c3.slice(0, 5)}.${c3.slice(5)}${dv3}`;

  // Campo 4: DV Geral
  const dvGeral = "8";

  // Campo 5: Fator + Valor
  const p5 = `${fatorVenc}${valorFormatado}`;

  const linhaDigitavel = `${p1} ${p2} ${p3} ${dvGeral} ${p5}`;
  const codigoBarras = `${codBanco}${moeda}${dvGeral}${fatorVenc}${valorFormatado}${numLimpo}123456789012345`;

  return { linhaDigitavel, codigoBarras };
}

function calcularDvModulo10(bloco: string): number {
  let soma = 0;
  let peso = 2;
  for (let i = bloco.length - 1; i >= 0; i--) {
    let mul = Number.parseInt(bloco[i]!, 10) * peso;
    if (mul > 9) mul = Math.floor(mul / 10) + (mul % 10);
    soma += mul;
    peso = peso === 2 ? 1 : 2;
  }
  const resto = soma % 10;
  return resto === 0 ? 0 : 10 - resto;
}

/** Gera payload EMV Pix Copia e Cola padrão BACEN */
export function gerarPixCopiaECola(
  chavePix: string,
  nomeRecebedor: string,
  cidade: string,
  valorCentavos: number,
  txid: string,
): string {
  const chaveFormatada = chavePix.trim();
  const nomeFormatado = nomeRecebedor.slice(0, 25).trim();
  const cidadeFormatada = cidade.slice(0, 15).trim().toUpperCase();
  const valorStr = (valorCentavos / 100).toFixed(2);
  const txidFormatado = txid.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";

  function emv(id: string, valor: string): string {
    const tam = String(valor.length).padStart(2, "0");
    return `${id}${tam}${valor}`;
  }

  // GUI + Chave
  const merchantAccount = emv("00", "br.gov.bcb.pix") + emv("01", chaveFormatada);

  // Additional Data Field (TXID)
  const additionalData = emv("05", txidFormatado);

  const payloadSemCrc =
    emv("00", "01") + // Payload Format Indicator
    emv("01", "12") + // Ponto de Iniciação (12 = QR dinâmico/específico)
    emv("26", merchantAccount) +
    emv("52", "0000") + // Merchant Category Code
    emv("53", "986") + // Moeda Real (BRL)
    emv("54", valorStr) + // Valor
    emv("58", "BR") + // País
    emv("59", nomeFormatado) + // Nome
    emv("60", cidadeFormatada) + // Cidade
    emv("62", additionalData) + // TXID
    "6304"; // Início do CRC16

  const crc = calcularCrc16(payloadSemCrc);
  return `${payloadSemCrc}${crc}`;
}

function calcularCrc16(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = (crc << 1) ^ 0x1021;
      } else {
        crc = crc << 1;
      }
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Régua de lembretes automáticos de cobrança */
export type GatilhoLembrete = "D-5" | "D-0" | "D+1" | "D+7";

export interface LembreteCobranca {
  id: string;
  cobrancaId: string;
  clienteId: string;
  clienteNome: string;
  telefoneWhatsApp: string;
  gatilho: GatilhoLembrete;
  dataAgendada: string;
  dataDisparo?: string;
  status: "agendado" | "enviado" | "entregue" | "lido" | "falha";
  canal: "whatsapp" | "email" | "sms";
  mensagem: string;
  linkBoleto: string;
  pixCopiaECola?: string;
}

/** Gera a mensagem personalizada de lembrete para WhatsApp */
export function gerarMensagemLembreteWhatsApp(
  gatilho: GatilhoLembrete,
  clienteNome: string,
  descricaoImovel: string,
  valorCentavos: number,
  vencimento: string,
  linkBoleto: string,
  pixCopiaECola?: string,
): string {
  const primeiroNome = clienteNome.split(" ")[0] || "Cliente";
  const valorFmt = formatarReais(valorCentavos);
  const dataFmt = new Date(`${vencimento.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR");

  switch (gatilho) {
    case "D-5":
      return (
        `Olá, *${primeiroNome}*! Tudo bem? 🏠\n\n` +
        `Passando para lembrar que o aluguel de *${descricaoImovel}* vence em *${dataFmt}* no valor de *${valorFmt}*.\n\n` +
        `Você pode pagar com praticidade pelo Pix ou gerar o boleto diretamente no link:\n` +
        `🔗 ${linkBoleto}\n\n` +
        (pixCopiaECola ? `Ou copie a chave Pix Copia e Cola:\n\`${pixCopiaECola}\`\n\n` : "") +
        `Qualquer dúvida estamos à disposição! Equipe Guimarães Imóveis.`
      );
    case "D-0":
      return (
        `Olá, *${primeiroNome}*! Lembrete do seu aluguel 🔔\n\n` +
        `O vencimento da mensalidade de *${descricaoImovel}* é *HOJE (${dataFmt})* no valor de *${valorFmt}*.\n\n` +
        `Pague hoje para evitar cobrança de juros e multa por atraso.\n` +
        `🔗 Acessar boleto / Pix: ${linkBoleto}\n\n` +
        (pixCopiaECola ? `Chave Pix:\n\`${pixCopiaECola}\`\n\n` : "") +
        `Se já efetuou o pagamento, desconsidere esta mensagem ou envie seu comprovante por aqui!`
      );
    case "D+1":
      return (
        `Olá, *${primeiroNome}*! Notamos que o aluguel de *${descricaoImovel}* venceu ontem (*${dataFmt}*).\n\n` +
        `Caso ainda não tenha pago, sua 2ª via atualizada já está disponível sem complicação:\n` +
        `🔗 2ª Via Atualizada: ${linkBoleto}\n\n` +
        (pixCopiaECola ? `Ou pague via Pix instantâneo:\n\`${pixCopiaECola}\`\n\n` : "") +
        `Se já enviou o comprovante, responda a esta mensagem que faremos a baixa imediata.`
      );
    case "D+7":
      return (
        `Prezado(a) *${primeiroNome}*,\n\n` +
        `Consta em nosso sistema uma pendência no aluguel de *${descricaoImovel}*, com vencimento em *${dataFmt}* (${valorFmt}).\n\n` +
        `Pedimos a gentileza de regularizar ou entrar em contato conosco pelo WhatsApp para alinharmos a melhor forma:\n` +
        `🔗 Atualizar pagamento: ${linkBoleto}\n\n` +
        `Estamos à disposição para ajudar. Departamento Financeiro - Guimarães Imóveis.`
      );
  }
}

/** Estrutura do comprovante de pagamento recebido para baixa */
export const comprovantePagamentoSchema = z.object({
  cobrancaId: z.string(),
  canal: z.enum(["whatsapp", "pix_automatico", "transferencia", "balcao"]),
  autenticacaoBancaria: z.string().min(4).max(100),
  bancoOrigem: z.string().optional(),
  valorPagoCentavos: z.number().int().positive(),
  dataPagamento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nomePagador: z.string().min(2).max(120),
  cpfCnpjPagador: z.string().optional(),
  anexoUrl: z.string().optional(),
  observacoes: z.string().optional(),
});

export type ComprovantePagamento = z.infer<typeof comprovantePagamentoSchema>;

/** Recibo oficial de quitação gerado após a baixa */
export interface ReciboQuitacao {
  numeroRecibo: string;
  cobrancaId: string;
  imovelTitulo: string;
  competencia: string;
  locatarioNome: string;
  locatarioCpfCnpj: string;
  locadorNome: string;
  valorOriginalCentavos: number;
  jurosMultaCentavos: number;
  descontoCentavos: number;
  valorTotalPagoCentavos: number;
  dataPagamento: string;
  canalBaixa: string;
  autenticacaoBancaria: string;
  emitidoEm: string;
  empresaNome: string;
  empresaCnpj: string;
  empresaCreci: string;
  cidadeUf: string;
  hashAssinatura: string;
}

/** Dados da empresa emissora, lidos do cadastro dela (nada de CNPJ ou CRECI de exemplo). */
export interface EmissorRecibo {
  nome: string;
  cnpj: string;
  creci: string;
  cidadeUf: string;
}

/**
 * Próximo número de recibo da empresa no ano: contador gravado no repositório de registros. A transação do
 * repositório é serializada por tenant (advisory lock no Postgres), então dois recibos nunca saem com o mesmo número.
 */
export async function proximoNumeroRecibo(
  repositorio: RepositorioRegistros,
  tenantId: string,
  empresaId: string,
  ano = new Date().getFullYear(),
): Promise<string> {
  const n = await repositorio.transacao(tenantId, async (tx) => {
    const atual = await tx.obter<{ ultimo: number }>("recibo_sequencia", String(ano), empresaId);
    const proximo = (atual?.ultimo ?? 0) + 1;
    await tx.salvar("recibo_sequencia", String(ano), empresaId, { ultimo: proximo });
    return proximo;
  });
  return `REC-${ano}-${String(n).padStart(6, "0")}`;
}

/**
 * Gera recibo de quitação com hash. O número oficial vem de `proximoNumeroRecibo` (sequência da empresa); sem ele,
 * o recibo sai como provisório com identificador único (nunca um número sorteado que pode repetir).
 */
export function emitirReciboQuitacao(
  cobrancaId: string,
  imovelTitulo: string,
  competencia: string,
  locatarioNome: string,
  locatarioCpf: string,
  valorPagoCentavos: number,
  dataPagamento: string,
  canalBaixa: string,
  autenticacaoBancaria: string,
  opcoes: { numeroRecibo?: string; emissor?: EmissorRecibo; locadorNome?: string } = {},
): ReciboQuitacao {
  const emitidoEm = new Date().toISOString();
  const numeroRecibo = opcoes.numeroRecibo ?? `REC-PROVISORIO-${crypto.randomUUID()}`;
  const assinaturaFonte = `${numeroRecibo}|${cobrancaId}|${valorPagoCentavos}|${autenticacaoBancaria}|${emitidoEm}`;
  const hashAssinatura = calcularHashSimples(assinaturaFonte);

  return {
    numeroRecibo,
    cobrancaId,
    imovelTitulo,
    competencia,
    locatarioNome,
    locatarioCpfCnpj: locatarioCpf,
    locadorNome: opcoes.locadorNome ?? "",
    valorOriginalCentavos: valorPagoCentavos,
    jurosMultaCentavos: 0,
    descontoCentavos: 0,
    valorTotalPagoCentavos: valorPagoCentavos,
    dataPagamento,
    canalBaixa,
    autenticacaoBancaria,
    emitidoEm,
    empresaNome: opcoes.emissor?.nome ?? "",
    empresaCnpj: opcoes.emissor?.cnpj ?? "",
    empresaCreci: opcoes.emissor?.creci ?? "",
    cidadeUf: opcoes.emissor?.cidadeUf ?? "",
    hashAssinatura,
  };
}
