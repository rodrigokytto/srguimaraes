import { expect, it, vi } from "vitest";
import { requisitarPublico } from "./leitura-publica.ts";

it("repete uma única vez falha transitória de leitura e libera resposta anterior", async () => {
  const cancelar = vi.fn();
  const primeira = new Response("indisponível", { status: 503 });
  primeira.body!.cancel = cancelar;
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(primeira).mockResolvedValueOnce(new Response("válida"));
  const esperar = vi.fn().mockResolvedValue(undefined);
  expect((await requisitarPublico(fetcher, "https://exemplo.test/", {}, esperar)).status).toBe(200);
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(cancelar).toHaveBeenCalledTimes(1);
  expect(esperar).toHaveBeenCalledWith(500);
});
it.each([401, 403, 404, 429])("não insiste em HTTP %s nem ignora restrições da fonte", async (status) => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("bloqueio", { status }));
  await requisitarPublico(fetcher, "https://exemplo.test/", {});
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it("não repete escrita, resposta com Retry-After ou falha persistente indefinidamente", async () => {
  const fetcher = vi.fn<typeof fetch>().mockImplementation(async () => new Response("erro", { status: 503 }));
  await requisitarPublico(fetcher, "https://exemplo.test/", {}, async () => {});
  expect(fetcher).toHaveBeenCalledTimes(2);
  fetcher.mockClear();
  await requisitarPublico(fetcher, "https://exemplo.test/", { method: "POST" });
  expect(fetcher).toHaveBeenCalledTimes(1);
  fetcher
    .mockClear()
    .mockImplementation(async () => new Response("erro", { status: 503, headers: { "retry-after": "120" } }));
  await requisitarPublico(fetcher, "https://exemplo.test/", {});
  expect(fetcher).toHaveBeenCalledTimes(1);
});
