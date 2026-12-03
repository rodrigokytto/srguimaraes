import { describe, expect, it } from "vitest";
import { emAppNativo } from "./app-nativo";

describe("emAppNativo", () => {
  it("reconhece a casca Android oficial pelo user agent", () => {
    expect(
      emAppNativo("Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile CasaNovaApp/br.com.kytto.casanova.clientes"),
    ).toBe(true);
    expect(emAppNativo("Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile Safari/537.36")).toBe(false);
  });
});
