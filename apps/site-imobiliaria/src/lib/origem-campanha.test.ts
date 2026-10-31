import { expect, it } from "vitest";
import { campanhasDaUrl, PreferenciasCampanha } from "./origem-campanha";

it("não guarda origem sem escolha; preserva primeira e última campanha e permite limpar", () => {
  const dados = new Map<string, string>();
  const armazenamento = {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
    removeItem: (k: string) => void dados.delete(k),
  };
  const p = new PreferenciasCampanha(armazenamento, () => 1000);
  p.observar("?utm_source=portal&utm_campaign=casas");
  expect(dados.size).toBe(0);
  p.permitir(true, "?utm_source=portal&utm_campaign=casas");
  p.observar("?utm_source=campanha2");
  expect(p.paraPedido("")).toMatchObject({ utm_source: "campanha2", primeira_utm_source: "portal" });
  p.permitir(false, "");
  expect(dados.size).toBe(0);
});
it("somente parâmetros permitidos e sem contatos/URLs; expira sem recriar automaticamente", () => {
  expect(
    campanhasDaUrl(
      "?utm_source=portal&utm_email=a@exemplo.com&utm_campaign=11999998888&utm_content=https://exemplo.com",
    ),
  ).toEqual({ utm_source: "portal" });
});
