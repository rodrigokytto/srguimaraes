import type { DossieCredito } from "@plataforma/api/catalogo";

type Operacao = Pick<DossieCredito, "situacao" | "documentos" | "instituicoes" | "prazo">;

const dataCivil = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Cuiaba",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function hojeMesa(agora = new Date()) {
  const partes = dataCivil.formatToParts(agora);
  return ["year", "month", "day"].map((tipo) => partes.find((p) => p.type === tipo)?.value).join("-");
}

export function etapaOperacional(dossie: Operacao) {
  if (dossie.instituicoes.some((i) => i.situacao === "liberada")) return "encerrado";
  switch (dossie.situacao) {
    case "documentacao":
      return dossie.documentos.some((d) => d.situacao === "pendente") ? "documentos" : "parecer";
    case "revisao":
      return "revisao";
    case "aprovada_internamente":
      return "instituicoes";
    default:
      return "encerrado";
  }
}

export function acompanhamento(dossie: Operacao, hoje: string) {
  if (etapaOperacional(dossie) === "encerrado") return "encerrado";
  if (!dossie.prazo?.trim()) return "sem_prazo";
  if (dossie.prazo < hoje) return "vencido";
  return dossie.prazo === hoje ? "vence_hoje" : "em_dia";
}

/** Registros legados sem prazo ficam após os prazos conhecidos, sem inventar uma data. */
export function compararPrazos(a: string | null | undefined, b: string | null | undefined) {
  const primeiro = a?.trim() ?? "";
  const segundo = b?.trim() ?? "";
  return Number(!primeiro) - Number(!segundo) || primeiro.localeCompare(segundo);
}
