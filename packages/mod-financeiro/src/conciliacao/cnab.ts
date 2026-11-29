/**
 * Leitor de arquivo de retorno de cobrança CNAB (layouts FEBRABAN 240 e 400).
 *
 * - CNAB 240: junta o segmento T (nosso número, documento, vencimento, valor do título, tarifa) com o segmento U
 *   seguinte (juros, valor pago, valor líquido, data da ocorrência e do crédito).
 * - CNAB 400: as posições de ocorrência, datas e valores seguem a convenção comum; o nosso número muda de banco para
 *   banco, então só os bancos mapeados abaixo são lidos (os demais são recusados, sem chute).
 * - Nome e CPF/CNPJ do pagador nunca saem do leitor (LGPD): o casamento é por nosso número, documento, valor e data.
 */

export interface TituloRetornoCnab {
  nossoNumero: string;
  numeroDocumento: string;
  /** Campo "uso da empresa" (identificação do título na empresa), quando o banco devolve. */
  usoEmpresa: string;
  codigoOcorrencia: string;
  descricaoOcorrencia: string;
  /** Ocorrência de liquidação (o título foi pago). */
  liquidacao: boolean;
  vencimento: string | null;
  valorTitulo: number;
  valorPago: number;
  valorLiquido: number;
  tarifa: number;
  jurosMulta: number;
  dataOcorrencia: string | null;
  dataCredito: string | null;
}

export interface RetornoCnab {
  layout: "cnab240" | "cnab400";
  banco: string;
  dataGeracao: string | null;
  titulos: TituloRetornoCnab[];
}

/** Códigos de movimento de retorno do CNAB 240 (FEBRABAN) mais usados. */
const OCORRENCIAS_240: Record<string, string> = {
  "02": "Entrada confirmada",
  "03": "Entrada rejeitada",
  "06": "Liquidação",
  "09": "Baixa",
  "12": "Confirmação de abatimento",
  "14": "Confirmação de alteração de vencimento",
  "17": "Liquidação após baixa ou título não registrado",
  "19": "Confirmação de protesto",
  "23": "Remessa a cartório",
  "28": "Débito de tarifas/custas",
};
const LIQUIDACAO_240 = new Set(["06", "17"]);

/** CNAB 400: conjunto comum de ocorrências; a descrição exata varia por banco. */
const OCORRENCIAS_400: Record<string, string> = {
  "02": "Entrada confirmada",
  "03": "Entrada rejeitada",
  "06": "Liquidação normal",
  "07": "Liquidação por conta/parcial",
  "08": "Liquidação em cartório",
  "09": "Baixa",
  "10": "Baixa por solicitação",
  "15": "Liquidação em cartório",
  "16": "Liquidação",
  "17": "Liquidação após baixa",
  "28": "Débito de tarifas/custas",
};
const LIQUIDACAO_400 = new Set(["06", "07", "08", "15", "16", "17"]);

/** Posições (1-indexadas, inclusivas) que mudam por banco no CNAB 400. */
interface MapaBanco400 {
  nossoNumero: [number, number];
  dataCredito: [number, number];
  tarifa: [number, number];
}
const PADRAO_400 = { dataCredito: [296, 301] as [number, number], tarifa: [176, 188] as [number, number] };
const BANCOS_400: Record<string, MapaBanco400> = {
  "001": { nossoNumero: [64, 80], dataCredito: [176, 181], tarifa: [182, 188] }, // Banco do Brasil
  "237": { nossoNumero: [71, 82], ...PADRAO_400 }, // Bradesco
  "341": { nossoNumero: [63, 70], ...PADRAO_400 }, // Itaú
  "748": { nossoNumero: [48, 62], ...PADRAO_400 }, // Sicredi
  "756": { nossoNumero: [63, 74], ...PADRAO_400 }, // Sicoob
};

const campo = (l: string, ini: number, fim: number) => l.slice(ini - 1, fim);
const valor = (l: string, ini: number, fim: number) => (Number.parseInt(campo(l, ini, fim), 10) || 0) / 100;
const redondo = (v: number) => Math.round(v * 100) / 100;

function data8(s: string): string | null {
  // DDMMAAAA
  if (!/^\d{8}$/.test(s) || s === "00000000") return null;
  return `${s.slice(4, 8)}-${s.slice(2, 4)}-${s.slice(0, 2)}`;
}
function data6(s: string): string | null {
  // DDMMAA
  if (!/^\d{6}$/.test(s) || s === "000000") return null;
  return `20${s.slice(4, 6)}-${s.slice(2, 4)}-${s.slice(0, 2)}`;
}

export function lerRetornoCnab(conteudo: string): RetornoCnab {
  const linhas = conteudo
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+$/, ""))
    .filter((l) => l.length > 0);
  const h = linhas[0] ?? "";
  if (linhas.length >= 2 && /^\d{3}0000/.test(h) && campo(h, 8, 8) === "0") return ler240(linhas);
  if (linhas.length >= 2 && /^02RETORNO/i.test(h)) return ler400(linhas);
  throw new Error("Arquivo não parece um retorno CNAB 240 ou 400.");
}

function ler240(linhas: string[]): RetornoCnab {
  const l240 = linhas.map((l) => l.padEnd(240));
  const header = l240[0]!;
  const titulos: TituloRetornoCnab[] = [];
  for (let i = 0; i < l240.length; i++) {
    const t = l240[i]!;
    if (campo(t, 8, 8) !== "3" || campo(t, 14, 14) !== "T") continue;
    const u = l240[i + 1];
    const temU = !!u && campo(u, 8, 8) === "3" && campo(u, 14, 14) === "U";
    const ocorr = campo(t, 16, 17);
    const valorTitulo = valor(t, 82, 96);
    const tarifa = valor(t, 199, 213);
    const valorPago = temU ? valor(u, 78, 92) : 0;
    titulos.push({
      nossoNumero: campo(t, 38, 57).trim(),
      numeroDocumento: campo(t, 59, 73).trim(),
      usoEmpresa: campo(t, 106, 130).trim(),
      codigoOcorrencia: ocorr,
      descricaoOcorrencia: OCORRENCIAS_240[ocorr] ?? `Ocorrência ${ocorr}`,
      liquidacao: LIQUIDACAO_240.has(ocorr),
      vencimento: data8(campo(t, 74, 81)),
      valorTitulo,
      valorPago,
      valorLiquido: temU ? valor(u, 93, 107) : 0,
      tarifa,
      jurosMulta: temU ? valor(u, 18, 32) : 0,
      dataOcorrencia: temU ? data8(campo(u, 138, 145)) : null,
      dataCredito: temU ? data8(campo(u, 146, 153)) : null,
    });
    if (temU) i++;
  }
  return { layout: "cnab240", banco: campo(header, 1, 3), dataGeracao: data8(campo(header, 144, 151)), titulos };
}

function ler400(linhas: string[]): RetornoCnab {
  const l400 = linhas.map((l) => l.padEnd(400));
  const header = l400[0]!;
  const banco = campo(header, 77, 79);
  const mapa = BANCOS_400[banco];
  if (!mapa)
    throw new Error(`Banco ${banco} não mapeado para retorno CNAB 400: use o CNAB 240 ou o extrato OFX desse banco.`);
  const titulos: TituloRetornoCnab[] = [];
  for (const l of l400) {
    if (campo(l, 1, 1) !== "1") continue;
    const ocorr = campo(l, 109, 110);
    const valorPago = valor(l, 254, 266);
    const tarifa = valor(l, ...mapa.tarifa);
    titulos.push({
      nossoNumero: campo(l, ...mapa.nossoNumero).trim(),
      numeroDocumento: campo(l, 117, 126).trim(),
      usoEmpresa: campo(l, 38, 62).trim(),
      codigoOcorrencia: ocorr,
      descricaoOcorrencia: OCORRENCIAS_400[ocorr] ?? `Ocorrência ${ocorr}`,
      liquidacao: LIQUIDACAO_400.has(ocorr),
      vencimento: data6(campo(l, 147, 152)),
      valorTitulo: valor(l, 153, 165),
      valorPago,
      valorLiquido: redondo(valorPago - tarifa),
      tarifa,
      jurosMulta: valor(l, 267, 279),
      dataOcorrencia: data6(campo(l, 111, 116)),
      dataCredito: data6(campo(l, ...mapa.dataCredito)),
    });
  }
  return { layout: "cnab400", banco, dataGeracao: data6(campo(header, 95, 100)), titulos };
}
