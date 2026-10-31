import { expect, it } from "vitest";
import { RetomadaVideo } from "./retomada-video";

it("retoma apenas o mesmo arquivo/contexto e expira metadados opacos sem guardar arquivo ou credencial", () => {
  const dados = new Map<string, string>(),
    storage = {
      getItem: (k: string) => dados.get(k) ?? null,
      setItem: (k: string, v: string) => void dados.set(k, v),
      removeItem: (k: string) => void dados.delete(k),
    };
  let agora = 1000;
  const r = new RetomadaVideo(storage, () => agora),
    a = { name: "arquivo.mp4", size: 12345, lastModified: 999 };
  r.guardar("site:imovel", a, "00000000-0000-4000-8000-000000000001");
  expect(r.obter("site:imovel", a)).toBeTruthy();
  expect(r.obter("outro:imovel", a)).toBeNull();
  expect(r.obter("site:imovel", { ...a, size: 100 })).toBeNull();
  expect(JSON.stringify([...dados])).not.toContain("arquivo.mp4");
  agora += 86400001;
  expect(r.obter("site:imovel", a)).toBeNull();
});
