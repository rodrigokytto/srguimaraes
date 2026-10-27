import { expect, it } from "vitest";
import { avaliarFonte, conferirFiscal, prioridadeNegocio } from "./prioridades-operacao";

const agora = "2026-10-27T02:00:00Z";
it("prioriza falha atual sem apagar a evidência do último sucesso", () => {
  expect(
    avaliarFonte(
      "coleta_diaria",
      [
        { estado: "falha", iniciadaEm: "2026-10-27T01:00:00Z", detalhe: "Acesso negado" },
        { estado: "concluida", iniciadaEm: "2026-10-26T10:00:00Z", recebidos: 7 },
      ],
      agora,
    ),
  ).toMatchObject({ estado: "Atenção: última tentativa falhou", sucesso: { recebidos: 7 } });
});
it("distingue consulta antiga, execução travada, ausência e acesso pendente", () => {
  expect(
    avaliarFonte("coleta_diaria", [{ estado: "concluida", iniciadaEm: "2026-10-24T10:00:00Z" }], agora).estado,
  ).toBe("Coleta desatualizada");
  expect(
    avaliarFonte("coleta_diaria", [{ estado: "executando", iniciadaEm: "2026-10-26T10:00:00Z" }], agora).estado,
  ).toBe("Execução precisa de conferência");
  expect(avaliarFonte("coleta_diaria", [], agora).estado).toBe("Sem coleta registrada");
  expect(avaliarFonte("aguardando_acesso_autorizado", [], agora).estado).toBe("Aguardando acesso autorizado");
});
const negocio = {
  etapa: "qualificada",
  ativa: true,
  revisaoPendente: false,
  responsavelId: "u",
  observadoEm: agora,
  frente: "recuperar_carteira",
};
it("usa dia de Cuiabá e não declara prazo de recebimento a partir de prazo comercial", () => {
  expect(prioridadeNegocio({ ...negocio, prazo: "2026-10-26" }, agora)?.motivo).toBe("Prazo comercial vence hoje");
  expect(prioridadeNegocio({ ...negocio, etapa: "contratada", prazo: "2026-10-20" }, agora)?.motivo).toBe(
    "Acompanhar recebimentos e custos documentados",
  );
  expect(prioridadeNegocio({ ...negocio, etapa: "recebida" }, agora)).toBeNull();
});
it("revisão e validade da fonte vêm antes da oportunidade financeira", () => {
  expect(prioridadeNegocio({ ...negocio, revisaoPendente: true }, agora)?.ordem).toBe(0);
  expect(
    prioridadeNegocio({ ...negocio, frente: "licitacao", prazoFonteEm: "2026-10-27T01:00:00Z" }, agora)?.motivo,
  ).toContain("Fonte vencida");
  expect(prioridadeNegocio({ ...negocio, responsavelId: undefined }, agora)?.motivo).toBe(
    "Definir responsável e próxima ação",
  );
});
it("mantém aceite do servidor separado de entrega e destaca conciliação incerta", () => {
  expect(
    conferirFiscal({
      emailDisponivel: true,
      cadastroDisponivel: true,
      modo: "postgres",
      perfil: {},
      pendenciasNfse: [],
      notas: [{ estado: "incerta" }],
      entregas: [{ estado: "aceito" }, { estado: "incerto" }, { estado: "sem_email" }],
    }),
  ).toMatchObject({ notasConferir: 1, entregasConferir: 2, aceitas: 1, entregues: 0 });
});

it("importação manual mostra sua data sem ser confundida com coleta diária", () => {
  expect(
    avaliarFonte("importacao_autorizada", [{ estado: "concluida", iniciadaEm: "2026-10-01T10:00:00Z" }], agora).estado,
  ).toBe("Última importação registrada");
  expect(
    avaliarFonte("importacao_autorizada", [{ estado: "concluida", iniciadaEm: "2026-11-01T10:00:00Z" }], agora).estado,
  ).toBe("Data da importação precisa de conferência");
});
