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
export type VisaoAgenda = "dia" | "semana" | "mes";
const isoDia = (data: Date) => data.toISOString().slice(0, 10);
function dataAgenda(dia: string) {
  const data = new Date(`${dia}T12:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !Number.isFinite(data.getTime()) || isoDia(data) !== dia)
    throw Error("Data da agenda inválida.");
  return data;
}
export function periodoAgenda(dia: string, visao: VisaoAgenda) {
  const inicio = dataAgenda(dia);
  if (visao === "semana") inicio.setUTCDate(inicio.getUTCDate() - ((inicio.getUTCDay() + 6) % 7));
  if (visao === "mes") inicio.setUTCDate(1);
  const fim = new Date(inicio);
  if (visao === "semana") fim.setUTCDate(fim.getUTCDate() + 6);
  if (visao === "mes") fim.setUTCMonth(fim.getUTCMonth() + 1, 0);
  return { inicio: isoDia(inicio), fim: isoDia(fim) };
}
export function moverAgenda(dia: string, visao: VisaoAgenda, direcao: -1 | 1) {
  const data = dataAgenda(dia);
  if (visao === "mes") data.setUTCMonth(data.getUTCMonth() + direcao, 1);
  else data.setUTCDate(data.getUTCDate() + direcao * (visao === "semana" ? 7 : 1));
  return isoDia(data);
}
export function diasAgenda(dia: string, visao: VisaoAgenda, itens: AcaoCampo[], agora: Date) {
  const periodo = periodoAgenda(dia, visao);
  const contagens = new Map<string, { total: number; vencidas: number }>();
  for (const item of itens) {
    const chave = diaComercial(item.prazo);
    const contagem = contagens.get(chave) ?? { total: 0, vencidas: 0 };
    contagem.total++;
    if (!["concluido", "suspenso"].includes(item.etapa) && Date.parse(item.prazo) < agora.getTime())
      contagem.vencidas++;
    contagens.set(chave, contagem);
  }
  const dias = [];
  const data = dataAgenda(periodo.inicio);
  while (isoDia(data) <= periodo.fim) {
    const chave = isoDia(data);
    dias.push({
      dia: chave,
      coluna: ((data.getUTCDay() + 6) % 7) + 1,
      total: contagens.get(chave)?.total ?? 0,
      vencidas: contagens.get(chave)?.vencidas ?? 0,
    });
    data.setUTCDate(data.getUTCDate() + 1);
  }
  return dias;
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
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casa Nova//Agenda do Corretor//PT-BR",
    "CALSCALE:GREGORIAN",
  ];
  for (const i of itens) {
    const data = new Date(i.prazo);
    if (!Number.isFinite(data.getTime()))
      throw Error("Há uma ação com prazo inválido. Confira a ficha antes de exportar.");
    const instante = data
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");
    linhas.push(
      "BEGIN:VEVENT",
      `UID:${escapar(i.id)}@casanova.kytto.com.br`,
      `DTSTAMP:${new Date()
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}Z$/, "Z")}`,
      `DTSTART:${instante}`,
      `SUMMARY:${escapar(i.proximaAcao)}`,
      `DESCRIPTION:${escapar("Ação de acompanhamento; não equivale a visita confirmada. Confira a ficha na plataforma antes de abordar.")}`,
      "END:VEVENT",
    );
  }
  linhas.push("END:VCALENDAR");
  return `${linhas.map(dobrar).join("\r\n")}\r\n`;
}

export type FocoAgenda = "todas" | "ativas" | "vencidas" | "hoje";
const normalizarBusca = (valor: string) =>
  valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
export function filtrarAcoes<T extends AcaoCampo>(
  itens: T[],
  nomes: Map<string, string>,
  busca: string,
  foco: FocoAgenda,
  agora: Date,
): T[] {
  const termos = normalizarBusca(busca).trim().split(/\s+/).filter(Boolean);
  return itens.filter((item) => {
    const ativa = !["concluido", "suspenso"].includes(item.etapa);
    if (foco !== "todas" && !ativa) return false;
    if (foco === "vencidas" && !(Date.parse(item.prazo) < agora.getTime())) return false;
    if (foco === "hoje" && diaComercial(item.prazo) !== diaComercial(agora)) return false;
    const texto = normalizarBusca(`${nomes.get(item.pessoaId) ?? ""} ${item.proximaAcao}`);
    return termos.every((termo) => texto.includes(termo));
  });
}
