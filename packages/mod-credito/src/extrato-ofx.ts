/**
 * Extrato bancário em OFX (Open Financial Exchange), o formato que os bancos brasileiros exportam no internet
 * banking. É o caminho próprio, sem receptora: a pessoa baixa o extrato e envia pelo link ou entrega ao analista.
 *
 * - Lê OFX 1.x (SGML, tags sem fechamento) e 2.x (XML). Só conta corrente/poupança (STMTTRN) e cartão (CCSTMT).
 * - O arquivo é lido na memória e descartado. Fica no dossiê só o resumo do motor (`resumirOpenFinance`).
 * - Limites: até 3 MB, até 13 meses e até 20 mil lançamentos, para não virar porta de abuso.
 */
import { ErroOpenFinance, resumirOpenFinance, type TransacaoOf } from "./open-finance.ts";

const MAX_BYTES = 3 * 1024 * 1024;

/** Valor de uma tag OFX, aceitando `<TAG>valor` (SGML) e `<TAG>valor</TAG>` (XML). */
function tag(bloco: string, nome: string) {
  const m = bloco.match(new RegExp(`<${nome}>\\s*([^<\\r\\n]*)`, "i"));
  return m?.[1]?.trim() ?? "";
}
/** "20261015120000[-3:BRT]" → "2026-10-15". */
function dataOfx(v: string) {
  const m = v.match(/^(\d{4})(\d{2})(\d{2})/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : "";
}
/** "-1.234,56", "-1234.56" → centavos. */
function valorOfx(v: string) {
  const s = v.replace(/\s/g, "");
  const n = Number(/,\d{1,2}$/.test(s) ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : Number.NaN;
}

export interface ExtratoLido {
  instituicao: string;
  transacoes: TransacaoOf[];
  saldoFinalCentavos: number;
  inicio: string;
  fim: string;
  meses: number;
}

export function lerOfx(texto: string): ExtratoLido {
  if (texto.length > MAX_BYTES) throw new ErroOpenFinance("Extrato grande demais: envie até 3 MB.");
  if (!/<OFX>/i.test(texto)) throw new ErroOpenFinance("O arquivo não é um extrato OFX. Baixe no banco em 'OFX'.");
  const blocos = texto.split(/<STMTTRN>/i).slice(1);
  if (blocos.length > 20_000) throw new ErroOpenFinance("Extrato com lançamentos demais: envie até 13 meses.");
  const transacoes: TransacaoOf[] = [];
  for (const b of blocos) {
    const corpo = b.split(/<\/STMTTRN>/i)[0] ?? b;
    const data = dataOfx(tag(corpo, "DTPOSTED"));
    const valor = valorOfx(tag(corpo, "TRNAMT"));
    if (!data || Number.isNaN(valor) || valor === 0) continue;
    transacoes.push({
      data,
      valorCentavos: valor,
      categoria: null,
      tipo: valor > 0 ? "credito" : "debito",
      descricao: [tag(corpo, "NAME"), tag(corpo, "MEMO")].filter(Boolean).join(" ").slice(0, 120) || null,
    });
  }
  if (!transacoes.length) throw new ErroOpenFinance("Não achamos lançamentos no extrato. Confira o período.");
  const datas = transacoes.map((t) => t.data).sort();
  const inicio = datas[0] ?? "";
  const fim = datas.at(-1) ?? "";
  const meses = new Set(datas.map((d) => d.slice(0, 7))).size;
  if (meses > 13) throw new ErroOpenFinance("Extrato com mais de 13 meses: envie só os últimos meses.");
  const ledger = texto.match(/<LEDGERBAL>([\s\S]*?)(<\/LEDGERBAL>|<AVAILBAL>|<\/STMTRS>|$)/i)?.[1] ?? "";
  const saldo = valorOfx(tag(ledger, "BALAMT"));
  const org = tag(texto, "ORG") || tag(texto, "BANKID");
  return {
    instituicao: org ? `banco ${org}`.slice(0, 40) : "banco não identificado",
    transacoes,
    saldoFinalCentavos: Number.isNaN(saldo) ? 0 : saldo,
    inicio,
    fim,
    meses,
  };
}

/** Decodifica o arquivo enviado em base64 (OFX antigo costuma vir em Windows-1252). */
export function textoDoArquivo(base64: string) {
  const buf = Buffer.from(base64, "base64");
  if (buf.length > MAX_BYTES) throw new ErroOpenFinance("Extrato grande demais: envie até 3 MB.");
  const cabecalho = buf.subarray(0, 400).toString("latin1");
  const utf8 = /ENCODING:\s*UTF-8|encoding="utf-8"/i.test(cabecalho);
  return buf.toString(utf8 ? "utf8" : "latin1");
}

/** Resumo do extrato pelo motor próprio, pronto para o dossiê. */
export function resumirExtratoOfx(base64: string): Record<string, string | number | boolean> {
  const e = lerOfx(textoDoArquivo(base64));
  const r = resumirOpenFinance(
    {
      instituicoes: [e.instituicao],
      saldoContasCentavos: e.saldoFinalCentavos,
      transacoes: e.transacoes,
      emprestimos: [],
      cartoes: [],
      investimentosCentavos: 0,
      consentimentoAtivo: true,
    },
    e.meses,
  );
  return { ...r, origem: "extrato_ofx", periodoInicio: e.inicio, periodoFim: e.fim, lancamentos: e.transacoes.length };
}
