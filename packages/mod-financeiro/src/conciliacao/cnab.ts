/**
 * Leitor do arquivo de retorno de cobrança (CNAB) enviado pelo banco.
 *
 * - CNAB 240 (FEBRABAN): segmentos T (título) e U (valores e datas). O layout é o mesmo em todos os bancos.
 * - CNAB 400: cada banco tem o seu layout. Só o do Bradesco (237) é lido; para outro banco o leitor recusa
 *   o arquivo em vez de adivinhar posições (peça o retorno em CNAB 240 ao banco).
 *
 * O leitor só interpreta o arquivo: quem decide baixar um título é a conciliação do razão.
 */
import { createHash } from "node:crypto";

export interface TituloRetornoCnab {
  nossoNumero: string;
  numeroDocumento: string;
  /** Código de ocorrência (movimento) do banco, por exemplo "06" = liquidação. */
  ocorrencia: string;
  /** Verdadeiro quando a ocorrência é de pagamento (dinheiro entra na conta). */
  liquidacao: boolean;
  valorTitulo: number;
  valorPago: number;
  /** Valor líquido creditado (CNAB 240); no CNAB 400 é o valor pago. */
  valorCreditado: number;
  dataOcorrencia: string | null;
  dataCredito: string | null;
}

export interface RetornoCnab {
  formato: "240" | "400";
  banco: string;
  sha256: string;
  titulos: TituloRetornoCnab[];
}

/** Ocorrências de liquidação. 240 (FEBRABAN): 06 e 17. 400 Bradesco: 06, 15 (em cartório) e 17 (após baixa). */
const LIQUIDACAO_240 = new Set(["06", "17"]);
const LIQUIDACAO_400_BRADESCO = new Set(["06", "15", "17"]);

const campo = (l: string, ini: number, fim: number) => l.slice(ini - 1, fim);
const valor = (l: string, ini: number, fim: number) => {
  const t = campo(l, ini, fim).trim();
  return /^\d+$/.test(t) ? Number(t) / 100 : 0;
};

/** DDMMAAAA (240) ou DDMMAA (400) para AAAA-MM-DD; zeros ou vazio dão null. */
function dataCnab(t: string): string | null {
  const s = t.trim();
  if (!/^\d+$/.test(s) || /^0+$/.test(s)) return null;
  const iso =
    s.length === 8
      ? `${s.slice(4, 8)}-${s.slice(2, 4)}-${s.slice(0, 2)}`
      : s.length === 6
        ? `20${s.slice(4, 6)}-${s.slice(2, 4)}-${s.slice(0, 2)}`
        : null;
  // Data que não existe no calendário (31/02, mês 13) vira null em vez de entrar no razão.
  if (!iso || Number.isNaN(Date.parse(`${iso}T00:00:00Z`))) return null;
  return new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
}

export function lerRetornoCnab(conteudo: string): RetornoCnab {
  const linhas = conteudo
    .split(/\r?\n/)
    .map((l) => l.replace(/\r$/, ""))
    .filter((l) => l.trim().length > 0);
  const largura = linhas[0]?.length ?? 0;
  if (!linhas.length || (largura !== 240 && largura !== 400) || linhas.some((l) => l.length !== largura))
    throw new Error("Arquivo não é um retorno CNAB 240 ou 400 (linhas de largura fixa).");
  // O primeiro registro tem de ser o header do arquivo: tipo 0 na posição 8 (240) ou na posição 1 (400).
  const primeira = linhas[0] as string;
  if ((largura === 240 ? campo(primeira, 8, 8) : campo(primeira, 1, 1)) !== "0")
    throw new Error("Retorno CNAB sem o registro de header do arquivo na primeira linha.");
  const sha256 = createHash("sha256").update(conteudo).digest("hex");
  return largura === 240 ? ler240(linhas, sha256) : ler400(linhas, sha256);
}

function ler240(linhas: string[], sha256: string): RetornoCnab {
  const banco = campo(linhas[0] as string, 1, 3);
  const titulos: TituloRetornoCnab[] = [];
  let atual: TituloRetornoCnab | null = null;
  for (const l of linhas) {
    if (campo(l, 8, 8) !== "3") continue;
    const segmento = campo(l, 14, 14);
    if (segmento === "T") {
      atual = {
        nossoNumero: campo(l, 38, 57).trim(),
        numeroDocumento: campo(l, 59, 73).trim(),
        ocorrencia: campo(l, 16, 17),
        liquidacao: LIQUIDACAO_240.has(campo(l, 16, 17)),
        valorTitulo: valor(l, 82, 96),
        valorPago: 0,
        valorCreditado: 0,
        dataOcorrencia: null,
        dataCredito: null,
      };
      titulos.push(atual);
    } else if (segmento === "U" && atual) {
      atual.valorPago = valor(l, 78, 92);
      atual.valorCreditado = valor(l, 93, 107);
      atual.dataOcorrencia = dataCnab(campo(l, 138, 145));
      atual.dataCredito = dataCnab(campo(l, 146, 153));
      atual = null;
    }
  }
  return { formato: "240", banco, sha256, titulos };
}

function ler400(linhas: string[], sha256: string): RetornoCnab {
  const banco = campo(linhas[0] as string, 77, 79);
  if (banco !== "237")
    throw new Error(`O layout CNAB 400 do banco ${banco} ainda não é lido. Peça ao banco o retorno em CNAB 240.`);
  const titulos: TituloRetornoCnab[] = [];
  for (const l of linhas) {
    if (campo(l, 1, 1) !== "1") continue;
    const ocorrencia = campo(l, 109, 110);
    const pago = valor(l, 254, 266);
    titulos.push({
      nossoNumero: campo(l, 71, 82).trim(),
      numeroDocumento: campo(l, 117, 126).trim(),
      ocorrencia,
      liquidacao: LIQUIDACAO_400_BRADESCO.has(ocorrencia),
      valorTitulo: valor(l, 153, 165),
      valorPago: pago,
      valorCreditado: pago,
      dataOcorrencia: dataCnab(campo(l, 111, 116)),
      dataCredito: dataCnab(campo(l, 296, 301)),
    });
  }
  return { formato: "400", banco, sha256, titulos };
}
