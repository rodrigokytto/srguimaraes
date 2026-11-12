import { fakerPT_BR as faker } from "@faker-js/faker";
import { describe, expect, it } from "vitest";
import { ClienteCloudApi } from "./meta.ts";

describe("resultado incerto da Cloud API", () => {
  it.each(["timeout", "sucesso-sem-id", "servidor"])("não autoriza retry automático em %s", async (caso) => {
    const cliente = new ClienteCloudApi({
      fetch: async () => {
        if (caso === "timeout") throw new Error("Timeout simulado");
        return new Response("{}", { status: caso === "servidor" ? 503 : 200 });
      },
    });
    const resultado = await cliente.enviar(
      { phoneNumberId: "100000000001", token: "token-ficticio" },
      {
        tipo: "texto",
        para: `55659${faker.string.numeric(8)}`,
        texto: "Mensagem sintética",
      },
    );
    expect(resultado).toMatchObject({ ok: false, retentavel: false, incerto: true });
  });
});

describe("consulta de número na Graph API da Meta", () => {
  it("retorna dados verificados do número quando credenciais são válidas", async () => {
    const cliente = new ClienteCloudApi({
      fetch: async () =>
        new Response(
          JSON.stringify({
            id: "105928374619283",
            display_phone_number: "+55 65 99999-9999",
            verified_name: "Casa Nova Empreendimentos Imobiliários",
            quality_rating: "GREEN",
            code_verification_status: "VERIFIED",
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    });

    const res = await cliente.consultarNumero({
      phoneNumberId: "105928374619283",
      token: "EAABtesttoken123",
    });

    expect(res.ok).toBe(true);
    expect(res.dados?.verified_name).toBe("Casa Nova Empreendimentos Imobiliários");
    expect(res.dados?.quality_rating).toBe("GREEN");
  });

  it("retorna erro amigável quando a Meta rejeita a consulta", async () => {
    const cliente = new ClienteCloudApi({
      fetch: async () =>
        new Response(
          JSON.stringify({
            error: { message: "Invalid OAuth access token.", code: 190 },
          }),
          { status: 401, headers: { "content-type": "application/json" } },
        ),
    });

    const res = await cliente.consultarNumero({
      phoneNumberId: "105928374619283",
      token: "token_invalido",
    });

    expect(res.ok).toBe(false);
    expect(res.erro).toContain("Invalid OAuth access token");
  });
});
