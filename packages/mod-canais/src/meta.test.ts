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
