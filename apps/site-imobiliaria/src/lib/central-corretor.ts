export type AcaoCampo = {
  id: string;
  pessoaId: string;
  objetivo: string;
  etapa: string;
  proximaAcao: string;
  prazo: string;
  vencida: boolean;
  responsavelId: string;
  analise?: { totalCompativeis: number; perguntas: string[]; captacao: boolean };
};
export function diaComercial(data: string | Date) {
  const partes = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(data));
  return ["year", "month", "day"].map((t) => partes.find((p) => p.type === t)?.value).join("-");
}
export function indicadoresCampo(itens: AcaoCampo[], agora: Date) {
  const ativas = itens.filter((i) => !["concluido", "suspenso"].includes(i.etapa)),
    hoje = diaComercial(agora);
  return {
    total: itens.length,
    ativas: ativas.length,
    vencidas: ativas.filter((i) => Date.parse(i.prazo) < agora.getTime()).length,
    hoje: ativas.filter((i) => diaComercial(i.prazo) === hoje).length,
    propostas: ativas.filter((i) => i.etapa === "proposta").length,
    comOpcoes: ativas.filter((i) => !i.analise?.captacao && (i.analise?.totalCompativeis ?? 0) > 0).length,
    comPendencias: ativas.filter((i) => (i.analise?.perguntas.length ?? 0) > 0).length,
  };
}
const escapar = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/\r/g, "").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
function dobrar(s: string) {
  const linhas: string[] = [];
  let atual = "",
    bytes = 0;
  for (const c of s) {
    const n = new TextEncoder().encode(c).length;
    if (bytes + n > 75) {
      linhas.push(atual);
      atual = " ";
      bytes = 1;
    }
    atual += c;
    bytes += n;
  }
  linhas.push(atual);
  return linhas.join("\r\n");
}
export function gerarAgendaIcs(itens: AcaoCampo[]) {
  return gerarCompromissosIcs(
    itens.map((i) => ({
      id: i.id,
      inicio: i.prazo,
      titulo: i.proximaAcao,
      descricao:
        "Ação de acompanhamento; não equivale a visita confirmada. Confira a ficha na plataforma antes de abordar.",
    })),
  );
}

const instanteIcs = (data: Date) =>
  data
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

export function gerarCompromissosIcs(
  itens: { id: string; inicio: string; fim?: string; titulo: string; descricao: string }[],
) {
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Guimarães Construtora//Agenda do Corretor//PT-BR",
    "CALSCALE:GREGORIAN",
  ];
  for (const i of itens) {
    const inicio = new Date(i.inicio);
    const fim = i.fim ? new Date(i.fim) : null;
    if (!Number.isFinite(inicio.getTime()) || (fim && !(fim.getTime() > inicio.getTime())))
      throw Error("Há uma ação com prazo inválido. Confira a ficha antes de exportar.");
    linhas.push(
      "BEGIN:VEVENT",
      `UID:${escapar(i.id)}@guimaraes.kytto.com.br`,
      `DTSTAMP:${instanteIcs(new Date())}`,
      `DTSTART:${instanteIcs(inicio)}`,
      ...(fim ? [`DTEND:${instanteIcs(fim)}`] : []),
      `SUMMARY:${escapar(i.titulo)}`,
      `DESCRIPTION:${escapar(i.descricao)}`,
      "END:VEVENT",
    );
  }
  linhas.push("END:VCALENDAR");
  return `${linhas.map(dobrar).join("\r\n")}\r\n`;
}
