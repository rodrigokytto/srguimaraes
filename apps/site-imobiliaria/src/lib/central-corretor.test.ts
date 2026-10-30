import { expect, it } from "vitest";
import { diaComercial, gerarAgendaIcs, indicadoresCampo } from "./central-corretor";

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
