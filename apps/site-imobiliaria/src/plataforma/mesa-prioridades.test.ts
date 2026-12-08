import type { DossieCredito } from "@plataforma/api/catalogo";
import { expect, it } from "vitest";
import { acompanhamento, compararPrazos, etapaOperacional, hojeMesa } from "./mesa-prioridades";

type Operacao = Pick<DossieCredito, "situacao" | "documentos" | "instituicoes" | "prazo">;
const pendente: Operacao = {
  situacao: "documentacao",
  documentos: [{ tipo: "renda", situacao: "pendente" }],
  instituicoes: [],
  prazo: "2026-11-09",
};
const hoje = "2026-11-09";

it("considera o dia civil de Tangará da Serra ao sinalizar os prazos", () => {
  expect(hojeMesa(new Date("2026-11-10T02:00:00Z"))).toBe(hoje);
  expect(acompanhamento(pendente, hoje)).toBe("vence_hoje");
  expect(acompanhamento({ ...pendente, prazo: "2026-11-08" }, hoje)).toBe("vencido");
  expect(acompanhamento({ ...pendente, prazo: "2026-11-10" }, hoje)).toBe("em_dia");
  expect(acompanhamento({ ...pendente, situacao: "cancelada", prazo: "2026-11-08" }, hoje)).toBe("encerrado");
});

it("usa o próximo trabalho permitido pelo estado já registrado", () => {
  expect(etapaOperacional(pendente)).toBe("documentos");
  expect(etapaOperacional({ ...pendente, documentos: [{ tipo: "imovel", situacao: "dispensado" }] })).toBe("parecer");
  expect(etapaOperacional({ ...pendente, situacao: "revisao" })).toBe("revisao");
  const aprovada: Operacao = { ...pendente, situacao: "aprovada_internamente" };
  expect(etapaOperacional(aprovada)).toBe("instituicoes");
  const liberada: Operacao = {
    ...aprovada,
    instituicoes: [
      {
        instituicao: "Banco fictício",
        situacao: "liberada",
        protocolo: "FAKE",
        evidencia: "Evidência fictícia",
        registradoPor: "equipe",
        registradoEm: "2026-11-09T13:00:00Z",
      },
    ],
  };
  expect(etapaOperacional(liberada)).toBe("encerrado");
  expect(acompanhamento(liberada, hoje)).toBe("encerrado");
});

it("ordena prazos ausentes após datas conhecidas e não os apresenta como em dia", () => {
  const prazos = [undefined, "2026-11-10", null, "2026-11-08", ""];
  expect(prazos.sort(compararPrazos)).toEqual(["2026-11-08", "2026-11-10", null, "", undefined]);
  expect(compararPrazos(undefined, null)).toBe(0);
  expect(compararPrazos(undefined, "2026-11-08")).toBeGreaterThan(0);
  expect(compararPrazos("2026-11-08", undefined)).toBeLessThan(0);
  expect(acompanhamento({ ...pendente, prazo: "" }, hoje)).toBe("sem_prazo");
});
