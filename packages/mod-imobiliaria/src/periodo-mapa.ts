/** Datas civis UTC, inclusivas. Não confundir com horário local de visitas. */
export function periodoMapa(e: { dias: number; inicio?: string; fim?: string }, agora: Date) {
  const dia = 86400000;
  let inicio = new Date(agora.getTime() - e.dias * dia),
    fim = agora;
  if (e.inicio || e.fim) {
    const data = (v?: string) => {
      if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw Error("Informe as duas datas do período.");
      const d = new Date(`${v}T00:00:00.000Z`);
      if (!Number.isFinite(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw Error("Informe datas válidas.");
      return d;
    };
    inicio = data(e.inicio);
    const ultimoDia = data(e.fim);
    if (inicio > ultimoDia || ultimoDia > agora || ultimoDia.getTime() - inicio.getTime() >= 180 * dia)
      throw Error("Escolha um período de até 180 dias, em ordem e sem datas futuras.");
    fim = new Date(Math.min(agora.getTime(), ultimoDia.getTime() + dia - 1));
  }
  return { inicio, fim, consultarDesde: new Date(inicio.getTime() - (fim.getTime() - inicio.getTime())) };
}
