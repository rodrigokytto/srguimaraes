import { criarServidorFontes } from "./fontes-publicas.ts";

const app = criarServidorFontes();
await app.listen({ host: "0.0.0.0", port: Number(process.env.PORT ?? 8080) });
for (const sinal of ["SIGINT", "SIGTERM"] as const)
  process.once(sinal, () => {
    void app.close();
  });
