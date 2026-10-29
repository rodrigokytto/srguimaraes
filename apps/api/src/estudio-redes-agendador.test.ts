import Fastify from "fastify";
import { expect, it, vi } from "vitest";
import { registrarAgendadorRedes } from "./estudio-redes-agendador.ts";

it("agendamento exige identidade Google, conta exata, audiência e validade", async () => {
  const app = Fastify(),
    conta = "agendador-ficticio@projeto-ficticio.iam.gserviceaccount.com",
    audiencia = "https://site-ficticio.example/api/estudio/redes/agendar";
  const processar = vi.fn(async () => false),
    verificar = vi.fn(async (token: string) => ({
      email: token === "conta-correta" ? conta : "outra@projeto-ficticio.iam.gserviceaccount.com",
      email_verified: true,
      aud: audiencia,
      iss: "https://accounts.google.com",
      exp: Math.floor(Date.now() / 1000) + 600,
    }));
  await registrarAgendadorRedes(app, { conta, audiencia, habilitado: () => true, processar, verificar });
  expect((await app.inject({ method: "POST", url: "/api/estudio/redes/agendar" })).statusCode).toBe(401);
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/api/estudio/redes/agendar",
        headers: { authorization: "Bearer outra-conta" },
      })
    ).statusCode,
  ).toBe(403);
  expect(processar).not.toHaveBeenCalled();
  expect(
    (
      await app.inject({
        method: "POST",
        url: "/api/estudio/redes/agendar",
        headers: { authorization: "Bearer conta-correta" },
      })
    ).statusCode,
  ).toBe(200);
  expect(processar).toHaveBeenCalledOnce();
  await app.close();
});
