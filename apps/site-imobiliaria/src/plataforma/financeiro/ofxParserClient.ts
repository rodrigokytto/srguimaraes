/**
 * Parser de arquivos OFX/QFX para Extratos Bancários com suporte a todos os bancos brasileiros.
 * Funciona de forma 100% nativa no navegador sem dependências externas.
 */

export interface TransacaoExtratoOfx {
  fitid: string; // NSU / Código único da transação bancária
  data: string; // YYYY-MM-DD
  valor: number; // Valor numérico absoluto
  tipo: "DEBIT" | "CREDIT";
  descricao: string;
  documento?: string;
  memoOriginal?: string;
  categoriaSugerida?: string;
}

export interface ExtratoBancarioOfx {
  bancoCodigo: string;
  bancoNome: string;
  agencia?: string;
  conta?: string;
  dataInicio?: string;
  dataFim?: string;
  saldoFinal?: number;
  transacoes: TransacaoExtratoOfx[];
  totalCreditos: number;
  totalDebitos: number;
  qtdCreditos: number;
  qtdDebitos: number;
}

export const BANCOS_BRASIL: Record<string, string> = {
  "748": "Sicredi (748)",
  "756": "Sicoob (756)",
  "001": "Banco do Brasil (001)",
  "1": "Banco do Brasil (001)",
  "104": "Caixa Econômica Federal (104)",
  "237": "Banco Bradesco (237)",
  "341": "Itaú Unibanco (341)",
  "033": "Banco Santander (033)",
  "33": "Banco Santander (033)",
  "077": "Banco Inter (077)",
  "77": "Banco Inter (077)",
  "260": "Nubank / Nu Pagamentos (260)",
  "336": "Banco C6 (336)",
  "208": "Banco BTG Pactual (208)",
  "422": "Banco Safra (422)",
  "041": "Banrisul (041)",
  "41": "Banrisul (041)",
  "070": "BRB - Banco de Brasília (070)",
  "70": "BRB - Banco de Brasília (070)",
  "212": "Banco Original (212)",
  "655": "Banco Votorantim / Neon (655)",
  "429": "Stone Pagamentos (429)",
  "290": "PagSeguro / PagBank (290)",
  "380": "PicPay Bank (380)",
};

function extrairTag(bloco: string, tag: string): string | undefined {
  // Tags fechadas <TAG>valor</TAG>
  const matchFechada = bloco.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "i"));
  if (matchFechada?.[1]) return matchFechada[1].trim();

  // Tags abertas SGML <TAG>valor
  const matchAberta = bloco.match(new RegExp(`<${tag}>([^<\\r\\n]+)`, "i"));
  if (matchAberta?.[1]) return matchAberta[1].trim();

  return undefined;
}

function parseDataOfx(raw?: string): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  const limpo = raw.trim().replace(/\[.*\]$/, "");
  if (limpo.length >= 8) {
    const ano = limpo.slice(0, 4);
    const mes = limpo.slice(4, 6);
    const dia = limpo.slice(6, 8);
    return `${ano}-${mes}-${dia}`;
  }
  return new Date().toISOString().slice(0, 10);
}

export function identificarBanco(bancoCodigo?: string, textoCompleto?: string): { codigo: string; nome: string } {
  if (bancoCodigo && BANCOS_BRASIL[bancoCodigo]) {
    return { codigo: bancoCodigo, nome: BANCOS_BRASIL[bancoCodigo] };
  }

  const textoUpper = (textoCompleto || "").toUpperCase();

  if (textoUpper.includes("SICREDI")) return { codigo: "748", nome: "Sicredi (748)" };
  if (textoUpper.includes("SICOOB")) return { codigo: "756", nome: "Sicoob (756)" };
  if (textoUpper.includes("BANCO DO BRASIL") || textoUpper.includes("BB.COM.BR"))
    return { codigo: "001", nome: "Banco do Brasil (001)" };
  if (textoUpper.includes("CAIXA") || textoUpper.includes("CEF"))
    return { codigo: "104", nome: "Caixa Econômica Federal (104)" };
  if (textoUpper.includes("BRADESCO")) return { codigo: "237", nome: "Banco Bradesco (237)" };
  if (textoUpper.includes("ITAU") || textoUpper.includes("ITAÚ")) return { codigo: "341", nome: "Itaú Unibanco (341)" };
  if (textoUpper.includes("SANTANDER")) return { codigo: "033", nome: "Banco Santander (033)" };
  if (textoUpper.includes("INTER") || textoUpper.includes("BANCO INTER"))
    return { codigo: "077", nome: "Banco Inter (077)" };
  if (textoUpper.includes("NUBANK") || textoUpper.includes("NU PAGAMENTOS"))
    return { codigo: "260", nome: "Nubank (260)" };
  if (textoUpper.includes("C6 BANK") || textoUpper.includes("BANCO C6"))
    return { codigo: "336", nome: "Banco C6 (336)" };
  if (textoUpper.includes("BTG PACTUAL")) return { codigo: "208", nome: "Banco BTG Pactual (208)" };
  if (textoUpper.includes("STONE")) return { codigo: "429", nome: "Stone Pagamentos (429)" };
  if (textoUpper.includes("PAGSEGURO") || textoUpper.includes("PAGBANK"))
    return { codigo: "290", nome: "PagBank / PagSeguro (290)" };

  return {
    codigo: bancoCodigo || "999",
    nome: bancoCodigo ? `Banco Código ${bancoCodigo}` : "Extrato Bancário Nacional",
  };
}

export function parseOfxClient(conteudoTexto: string): ExtratoBancarioOfx {
  const bancoIdTag = extrairTag(conteudoTexto, "BANKID");
  const orgTag = extrairTag(conteudoTexto, "ORG");
  const infoBanco = identificarBanco(bancoIdTag, `${conteudoTexto.slice(0, 1000)} ${orgTag || ""}`);

  const agencia = extrairTag(conteudoTexto, "BRANCHID");
  const conta = extrairTag(conteudoTexto, "ACCTID");

  const dtStart = extrairTag(conteudoTexto, "DTSTART");
  const dtEnd = extrairTag(conteudoTexto, "DTEND");
  const balAmt = extrairTag(conteudoTexto, "BALAMT");

  const transacoes: TransacaoExtratoOfx[] = [];
  const blocosTrn = conteudoTexto.split(/<STMTTRN>/i).slice(1);
  const fitidsVistos = new Set<string>();

  let totalCreditos = 0;
  let totalDebitos = 0;
  let qtdCreditos = 0;
  let qtdDebitos = 0;

  for (const bloco of blocosTrn) {
    const trecho = (bloco.split(/<\/STMTTRN>/i)[0] ?? "").trim();

    const trntype = extrairTag(trecho, "TRNTYPE")?.toUpperCase() || "OTHER";
    const dtposted = extrairTag(trecho, "DTPOSTED");
    const trnamt = extrairTag(trecho, "TRNAMT");
    const fitid = extrairTag(trecho, "FITID") || `OFX-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const memo = extrairTag(trecho, "MEMO") || extrairTag(trecho, "NAME") || "Transação Bancária";
    const checknum = extrairTag(trecho, "CHECKNUM");

    if (!dtposted || !trnamt) continue;
    if (fitidsVistos.has(fitid)) continue;
    fitidsVistos.add(fitid);

    const valorRaw = Number(trnamt.replace(",", "."));
    const valorAbs = Math.abs(valorRaw);
    const ehDebito = valorRaw < 0 || trntype === "DEBIT";
    const tipo: "DEBIT" | "CREDIT" = ehDebito ? "DEBIT" : "CREDIT";

    if (ehDebito) {
      totalDebitos += valorAbs;
      qtdDebitos++;
    } else {
      totalCreditos += valorAbs;
      qtdCreditos++;
    }

    // Sugere categoria por palavras-chave bancárias
    let categoriaSugerida = "Operacional Diversos";
    const memoUpper = memo.toUpperCase();
    if (memoUpper.includes("PIX") || memoUpper.includes("TRANSF")) categoriaSugerida = "Transferências & PIX";
    else if (
      memoUpper.includes("TAR") ||
      memoUpper.includes("TARIFA") ||
      memoUpper.includes("IOF") ||
      memoUpper.includes("MANUT")
    )
      categoriaSugerida = "Tarifas Bancárias";
    else if (memoUpper.includes("FOLHA") || memoUpper.includes("SALAR") || memoUpper.includes("REMUN"))
      categoriaSugerida = "Folha de Pagamento";
    else if (memoUpper.includes("ALUG") || memoUpper.includes("LOCACAO")) categoriaSugerida = "Locação e Imóveis";
    else if (memoUpper.includes("TINTA") || memoUpper.includes("MATERIA") || memoUpper.includes("OBRA"))
      categoriaSugerida = "CPV - Materiais de Construção";

    transacoes.push({
      fitid,
      data: parseDataOfx(dtposted),
      valor: valorAbs,
      tipo,
      descricao: memo.replace(/\s+/g, " ").trim(),
      documento: checknum,
      memoOriginal: memo,
      categoriaSugerida,
    });
  }

  return {
    bancoCodigo: infoBanco.codigo,
    bancoNome: infoBanco.nome,
    agencia,
    conta,
    dataInicio: dtStart ? parseDataOfx(dtStart) : undefined,
    dataFim: dtEnd ? parseDataOfx(dtEnd) : undefined,
    saldoFinal: balAmt ? Number(balAmt.replace(",", ".")) : undefined,
    transacoes,
    totalCreditos,
    totalDebitos,
    qtdCreditos,
    qtdDebitos,
  };
}
