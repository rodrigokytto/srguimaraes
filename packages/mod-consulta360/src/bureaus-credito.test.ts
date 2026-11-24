import { describe, expect, it, vi } from "vitest";
import { ConectorBureausCredito } from "./bureaus-credito.ts";
import { CATALOGO_BUREAUS } from "./catalogo-bureaus.ts";

describe("bureaus sem contratação e homologação", () => {
  it("não fabrica score nem ausência de dívidas e não executa chamadas externas", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");
    try {
      const conector = new ConectorBureausCredito();
      expect(await conector.consultarBureaus("00000000000", "PF")).toBeUndefined();
      expect(await conector.consultarBureaus("00000000000000", "PJ")).toBeUndefined();
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      fetch.mockRestore();
    }
  });

  it("mantém provedores pendentes sem permitir consulta", () => {
    expect(CATALOGO_BUREAUS.map((p) => p.id)).toEqual(["serasa", "equifax", "spc", "quod"]);
    for (const p of CATALOGO_BUREAUS) {
      expect(p.consultaDisponivel).toBe(false);
      expect(p.estado).toBe("aguardando_contratacao");
      expect(p.emailCadastro).toBe("rodrigo.goncalves@kytto.com.br");
      expect(p.url).toMatch(/^https:\/\//);
    }
  });
});
