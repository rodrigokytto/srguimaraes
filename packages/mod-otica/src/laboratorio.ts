import { z } from "zod";
import { diasEntre, hojeCuiaba, somarDias } from "./datas.ts";
import type { EtapaOs, Historico } from "./dominio.ts";
import type { TipoLente } from "./optica.ts";

// ---------- Laboratórios ----------

export const laboratorioEntrada = z
  .object({
    id: z.string().uuid().optional(),
    nome: z.string().trim().min(2).max(120),
    cidade: z.string().trim().max(80).optional(),
    /** Dias úteis entre o envio e o recebimento, por tipo de lente. */
    prazoMonofocalDias: z.number().int().min(1).max(60),
    prazoMultifocalDias: z.number().int().min(1).max(60),
    /** Aceita o arquivo de pedido no padrão OMA/DCS (The Vision Council). */
    aceitaOma: z.boolean().default(false),
    /** Canal de pedido do laboratório (portal, e-mail comercial). Não é dado de cliente. */
    canalPedido: z.string().trim().max(200).optional(),
    ativo: z.boolean().default(true),
  })
  .strict();
export type Laboratorio = Omit<z.output<typeof laboratorioEntrada>, "id"> & {
  id: string;
  empresaId: string;
  autor: string;
  atualizadoEm: string;
};

// ---------- Dias úteis ----------

/** Feriados nacionais de data fixa (Lei 662/1949, Lei 6.802/1980 e Lei 14.759/2023). */
const FERIADOS_FIXOS = ["01-01", "04-21", "05-01", "09-07", "10-12", "11-02", "11-15", "11-20", "12-25"];
const diaDaSemana = (data: string) => new Date(`${data}T12:00:00Z`).getUTCDay();
export const diaUtil = (data: string) => {
  const d = diaDaSemana(data);
  return d !== 0 && d !== 6 && !FERIADOS_FIXOS.includes(data.slice(5));
};
export function somarDiasUteis(data: string, dias: number): string {
  let atual = data;
  let restantes = dias;
  while (restantes > 0) {
    atual = somarDias(atual, 1);
    if (diaUtil(atual)) restantes--;
  }
  return atual;
}
export function diasUteisEntre(inicio: string, fim: string): number {
  if (fim <= inicio) return 0;
  let n = 0;
  let atual = inicio;
  while (atual < fim) {
    atual = somarDias(atual, 1);
    if (diaUtil(atual)) n++;
  }
  return n;
}

/**
 * Prazo a prometer ao cliente: 1 dia útil para enviar, o prazo do laboratório para o tipo de lente,
 * mais 1 dia útil para conferir na loja.
 */
export function prazoSugerido(
  hoje: string,
  lab: Pick<Laboratorio, "prazoMonofocalDias" | "prazoMultifocalDias">,
  tipo: TipoLente,
) {
  const dias = 1 + (tipo === "multifocal" ? lab.prazoMultifocalDias : lab.prazoMonofocalDias) + 1;
  return { data: somarDiasUteis(hoje, dias), diasUteis: dias };
}

// ---------- Tempo em cada etapa ----------

export interface SituacaoEtapa {
  etapa: EtapaOs;
  desde: string;
  /** Dias úteis na etapa (para "aguardando retirada", dias corridos). */
  dias: number;
  limite: number;
  parada: boolean;
  texto: string;
}

const NOME_ETAPA: Record<EtapaOs, string> = {
  aberta: "aberta na loja",
  enviada_laboratorio: "no laboratório",
  recebida: "recebida na loja",
  conferida: "pronta para retirada",
  entregue: "entregue",
};

/** Quanto tempo a OS está na etapa atual e se passou do limite combinado. */
export function situacaoDaEtapa(
  os: { status: EtapaOs; historico: Historico[]; criadaEm: string },
  hoje: string,
  prazoLaboratorioDias: number,
): SituacaoEtapa | null {
  if (os.status === "entregue") return null;
  const entrada = [...os.historico].reverse().find((h) => h.acao === os.status)?.em ?? os.criadaEm;
  const desde = hojeCuiaba(new Date(entrada));
  const corridos = os.status === "conferida";
  const dias = corridos ? Math.max(0, diasEntre(desde, hoje)) : diasUteisEntre(desde, hoje);
  const limite = os.status === "enviada_laboratorio" ? prazoLaboratorioDias : os.status === "conferida" ? 7 : 1;
  const parada = dias > limite;
  const texto = parada
    ? os.status === "conferida"
      ? `Pronta há ${dias} dias e o cliente não retirou: lembre o cliente.`
      : `${NOME_ETAPA[os.status]} há ${dias} dia(s) útil(eis); o combinado é ${limite}.`
    : `${NOME_ETAPA[os.status]} há ${dias} dia(s)${corridos ? "" : " útil(eis)"}.`;
  return { etapa: os.status, desde, dias, limite, parada, texto };
}

// ---------- Remontagem ----------

export const MOTIVOS_REMONTAGEM = [
  "medida",
  "laboratorio",
  "adaptacao",
  "receita",
  "armacao",
  "quebra_na_montagem",
  "outro",
] as const;
export type MotivoRemontagem = (typeof MOTIVOS_REMONTAGEM)[number];
export const NOME_MOTIVO_REMONTAGEM: Record<MotivoRemontagem, string> = {
  medida: "Erro de medida (DNP, altura, centragem)",
  laboratorio: "Erro do laboratório (grau, tratamento, surfaçagem)",
  adaptacao: "Cliente não se adaptou",
  receita: "Receita trocada ou revista pelo profissional",
  armacao: "Armação não serviu ou foi trocada",
  quebra_na_montagem: "Lente quebrou na montagem",
  outro: "Outro motivo",
};
export const remontagemEntrada = z
  .object({
    id: z.string().uuid(),
    chave: z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/),
    motivo: z.enum(MOTIVOS_REMONTAGEM),
    detalhe: z.string().trim().min(5).max(500),
    prazoPrometido: z.string().date().optional(),
  })
  .strict();

// ---------- Arquivo de pedido OMA/DCS ----------

export interface DadosPedidoOma {
  protocolo: string;
  od: { esferico: number; cilindrico: number; eixo: number; adicao: number | null; dnp: number; altura: number | null };
  oe: { esferico: number; cilindrico: number; eixo: number; adicao: number | null; dnp: number; altura: number | null };
  medidas: { aroHorizontalMm: number; aroVerticalMm: number; ponteMm: number; diagonalMaiorMm: number };
  lentes: { codigo: string; descricao: string }[];
}

const n2 = (v: number) => v.toFixed(2);
const n1 = (v: number) => v.toFixed(1);
const par = (a: string, b: string) => `${a};${b}`;

/**
 * Registros de um pedido no padrão OMA/DCS (Data Communication Standard da The Vision Council): rótulo=OD;OE.
 * Leva só o protocolo — nada que identifique o cliente. É um subconjunto comum (receita, centragem e
 * caixa da armação): confirme com cada laboratório quais registros ele exige antes de usar.
 */
export function arquivoOma(p: DadosPedidoOma): string {
  const linhas = [
    `JOB=${p.protocolo}`,
    "DO=B",
    `SPH=${par(n2(p.od.esferico), n2(p.oe.esferico))}`,
    `CYL=${par(n2(p.od.cilindrico), n2(p.oe.cilindrico))}`,
    `AX=${par(String(p.od.eixo), String(p.oe.eixo))}`,
  ];
  if ((p.od.adicao ?? 0) > 0 || (p.oe.adicao ?? 0) > 0)
    linhas.push(`ADD=${par(n2(p.od.adicao ?? 0), n2(p.oe.adicao ?? 0))}`);
  linhas.push(`IPD=${par(n1(p.od.dnp), n1(p.oe.dnp))}`);
  if (p.od.altura && p.oe.altura) linhas.push(`SEGHT=${par(n1(p.od.altura), n1(p.oe.altura))}`);
  linhas.push(
    `HBOX=${par(n1(p.medidas.aroHorizontalMm), n1(p.medidas.aroHorizontalMm))}`,
    `VBOX=${par(n1(p.medidas.aroVerticalMm), n1(p.medidas.aroVerticalMm))}`,
    `DBL=${n1(p.medidas.ponteMm)}`,
    `FED=${par(n1(p.medidas.diagonalMaiorMm), n1(p.medidas.diagonalMaiorMm))}`,
  );
  const lente = p.lentes[0];
  if (lente) linhas.push(`LNAM=${par(lente.codigo, lente.codigo)}`);
  return `${linhas.join("\r\n")}\r\n`;
}
