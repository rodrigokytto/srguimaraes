import { createHash } from "node:crypto";

export interface TransacaoOfx {
  fitid: string;
  data: string; // YYYY-MM-DD
  valor: number; // valor absoluto > 0
  tipo: "DEBIT" | "CREDIT";
  descricao: string;
  documento?: string;
}

export interface ExtratoOfxResultado {
  bancoCodigo?: string;
  agencia?: string;
  conta?: string;
  inicio?: string;
  fim?: string;
  saldoFinal?: number;
  transacoes: TransacaoOfx[];
  sha256: string;
}

function parseDataOfx(raw: string): string {
  const limpo = raw.trim().replace(/\[.*\]$/, "");
  if (limpo.length >= 8) {
    const ano = limpo.slice(0, 4);
    const mes = limpo.slice(4, 6);
    const dia = limpo.slice(6, 8);
    return `${ano}-${mes}-${dia}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function extrairTag(conteudo: string, tag: string): string | undefined {
  const regexFechada = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i");
  const matchFechada = conteudo.match(regexFechada);
  if (matchFechada?.[1]) return matchFechada[1].trim();

  const regexAberta = new RegExp(`<${tag}>([^<\\r\\n]+)`, "i");
  const matchAberta = conteudo.match(regexAberta);
  if (matchAberta?.[1]) return matchAberta[1].trim();

  return undefined;
}

export function parseOFX(conteudoTexto: string): ExtratoOfxResultado {
  const sha256 = createHash("sha256").update(conteudoTexto).digest("hex");

  const bancoCodigo = extrairTag(conteudoTexto, "BANKID");
  const agencia = extrairTag(conteudoTexto, "BRANCHID");
  const conta = extrairTag(conteudoTexto, "ACCTID");

  const inicioRaw = extrairTag(conteudoTexto, "DTSTART");
  const fimRaw = extrairTag(conteudoTexto, "DTEND");
  const saldoRaw = extrairTag(conteudoTexto, "BALAMT");

  const inicio = inicioRaw ? parseDataOfx(inicioRaw) : undefined;
  const fim = fimRaw ? parseDataOfx(fimRaw) : undefined;
  const saldoFinal = saldoRaw ? Number(saldoRaw.replace(",", ".")) : undefined;

  const transacoes: TransacaoOfx[] = [];
  const blocosTrn = conteudoTexto.split(/<STMTTRN>/i).slice(1);
  const fitidsVistos = new Set<string>();

  for (const bloco of blocosTrn) {
    const trecho = (bloco.split(/<\/STMTTRN>/i)[0] ?? "").trim();

    const trntype = extrairTag(trecho, "TRNTYPE")?.toUpperCase() || "OTHER";
    const dtposted = extrairTag(trecho, "DTPOSTED");
    const trnamt = extrairTag(trecho, "TRNAMT");
    const fitid = extrairTag(trecho, "FITID");
    const memo = extrairTag(trecho, "MEMO") || extrairTag(trecho, "NAME") || "Sem descrição";
    const checknum = extrairTag(trecho, "CHECKNUM");

    if (!fitid || !dtposted || !trnamt) continue;
    if (fitidsVistos.has(fitid)) continue;
    fitidsVistos.add(fitid);

    const valorNum = Number(trnamt.replace(",", "."));
    const tipo: "DEBIT" | "CREDIT" = valorNum < 0 || trntype === "DEBIT" ? "DEBIT" : "CREDIT";
    const valor = Math.abs(valorNum);

    transacoes.push({
      fitid,
      data: parseDataOfx(dtposted),
      valor,
      tipo,
      descricao: memo.replace(/\s+/g, " ").trim(),
      documento: checknum,
    });
  }

  return {
    bancoCodigo,
    agencia,
    conta,
    inicio,
    fim,
    saldoFinal,
    transacoes,
    sha256,
  };
}
