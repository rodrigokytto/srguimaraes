import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarErp } from "./erp-rotas.js";

describe("Gestão Integrada de Ordens de Serviço do Módulo Resolve Casa Nova", () => {
  it("deve responder GET /api/erp/resolve/ordens-servico com a lista de ordens", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/resolve/ordens-servico",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(body.ordens).toBeDefined();
    expect(body.ordens[0].numeroOs).toBeDefined();
  });

  it("deve receber uma nova OS via POST /api/erp/resolve/ordens-servico com sucesso", async () => {
    const app = Fastify();
    await registrarErp(app);

    const novaOsPayload = {
      clienteNome: "Homologação Teste Resolve",
      clienteTelefone: "(65) 99888-7766",
      tipoImovel: "Apartamento",
      cep: "78300-000",
      bairro: "Tarumã",
      endereco: "Rua das Palmeiras",
      numero: "500",
      servicos: [
        {
          id: "troca-resistencia",
          titulo: "Troca de Resistência de Chuveiro",
          categoria: "eletrica",
          precoUnitario: 65.0,
          quantidade: 1,
          tempoEstimadoMinutos: 30,
        },
      ],
      dataAgendada: "2026-11-20",
      slotHorario: "14:00 às 16:00",
      turno: "tarde",
      urgencia: "normal",
      valorServicos: 65.0,
      valorTotal: 65.0,
      modalidadePagamento: "pix_integral",
    };

    const resp = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/ordens-servico",
      payload: novaOsPayload,
    });

    expect(resp.statusCode).toBe(201);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.os.numeroOs).toMatch(/^OS-2026-/);
    expect(body.os.protocolo).toMatch(/^RES-2026-/);
    expect(body.os.clienteNome).toBe("Homologação Teste Resolve");
  });

  it("deve retornar contadores corretos em GET /api/erp/resolve/contadores", async () => {
    const app = Fastify();
    await registrarErp(app);

    const resp = await app.inject({
      method: "GET",
      url: "/api/erp/resolve/contadores",
    });

    expect(resp.statusCode).toBe(200);
    const body = resp.json();
    expect(body.sucesso).toBe(true);
    expect(body.total).toBeGreaterThanOrEqual(1);
    expect(typeof body.novas).toBe("number");
    expect(typeof body.emAtendimento).toBe("number");
    expect(typeof body.concluidas).toBe("number");
  });
});
