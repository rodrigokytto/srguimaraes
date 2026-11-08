import { expect, it } from "vitest";
import {
  diaComercial,
  diasAgenda,
  gerarAgendaIcs,
  indicadoresCampo,
  moverAgenda,
  periodoAgenda,
} from "./central-corretor";

const item = {
  id: "ficticio",
  pessoaId: "ficticio",
  objetivo: "comprar",
  etapa: "busca",
  proximaAcao: "Conferir opções",
  prazo: "2026-10-31T02:00:00Z",
  vencida: false,
  responsavelId: "ficticio",
};
it("agenda usa semana de segunda a domingo e atravessa mês e ano", () => {
  expect(periodoAgenda("2027-01-01", "semana")).toEqual({ inicio: "2026-12-28", fim: "2027-01-03" });
  expect(periodoAgenda("2026-11-08", "dia")).toEqual({ inicio: "2026-11-08", fim: "2026-11-08" });
  expect(moverAgenda("2026-12-31", "dia", 1)).toBe("2027-01-01");
  expect(moverAgenda("2027-01-01", "semana", -1)).toBe("2026-12-25");
});
it("agenda mensal respeita fevereiro bissexto sem saltar meses", () => {
  expect(periodoAgenda("2028-02-15", "mes")).toEqual({ inicio: "2028-02-01", fim: "2028-02-29" });
  expect(moverAgenda("2028-01-31", "mes", 1)).toBe("2028-02-01");
  expect(moverAgenda("2027-01-31", "mes", -1)).toBe("2026-12-01");
  expect(() => periodoAgenda("2027-02-30", "mes")).toThrow("Data da agenda inválida");
});
it("calendário agrupa por Cuiabá e não marca fichas encerradas como vencidas", () => {
  const dias = diasAgenda(
    "2026-10-30",
    "mes",
    [item, { ...item, id: "encerrada", etapa: "concluido" }],
    new Date("2026-11-01T12:00:00Z"),
  );
  expect(dias).toHaveLength(31);
  expect(dias[0]).toMatchObject({ dia: "2026-10-01", coluna: 4, total: 0 });
  expect(dias.find((d) => d.dia === "2026-10-30")).toMatchObject({ total: 2, vencidas: 1 });
  expect(dias.find((d) => d.dia === "2026-10-31")).toMatchObject({ total: 0, vencidas: 0 });
  expect(diasAgenda("2028-02-29", "mes", [], new Date())).toHaveLength(29);
});
it("considera a data comercial de Cuiabá e não conta encerrados como atrasados", () => {
  expect(diaComercial(item.prazo)).toBe("2026-10-30");
  const d = indicadoresCampo(
    [item, { ...item, id: "outro", etapa: "concluido", prazo: "2026-10-28T12:00:00Z" }],
    new Date("2026-10-30T22:00:00Z"),
  );
  expect(d.hoje).toBe(1);
  expect(d.vencidas).toBe(0);
  expect(d.ativas).toBe(1);
  expect(d.total).toBe(2);
});
it("exporta tarefas sem permitir injeção de eventos e recusa datas inválidas", () => {
  const ics = gerarAgendaIcs([{ ...item, proximaAcao: "Conferir\nBEGIN:VEVENT,teste;privado" }]);
  expect(ics.match(/\r\nBEGIN:VEVENT\r\n/g)).toHaveLength(1);
  expect(ics).toContain("DTSTART:20261031T020000Z");
  expect(ics).toContain("Conferir\\nBEGIN:VEVENT\\,teste\\;privado");
  expect(() => gerarAgendaIcs([{ ...item, prazo: "inválida" }])).toThrow();
});
