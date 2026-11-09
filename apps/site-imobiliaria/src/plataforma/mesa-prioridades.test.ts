import type { DossieCredito } from "@plataforma/api/catalogo";
import { expect, it } from "vitest";
import { acompanhamento, etapaOperacional, hojeMesa } from "./mesa-prioridades";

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
