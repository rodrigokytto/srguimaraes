import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { obterRegiaoFiscalRfb, registrarConsultaCpf360Rotas, validarCpfModulo11 } from "./consulta-cpf-360-rotas.ts";

// CPFs fictícios de teste (dígitos válidos, sem pessoa real).
const montar = async (permissoes: string[] | null) => {
  const app = Fastify();
  await registrarConsultaCpf360Rotas(app, {
    sessao: async (aut) => (aut === "Bearer ok" && permissoes ? { permissoes } : null),
  });
  return app;
};

describe("consulta-cpf-360-rotas", () => {
  it("confere os dígitos do CPF (módulo 11) e a região fiscal pelo 9º dígito", () => {
    expect(validarCpfModulo11("529.982.247-25").valido).toBe(true);
    expect(validarCpfModulo11("52998224700").valido).toBe(false);
    expect(validarCpfModulo11("11111111111").valido).toBe(false);
    expect(obterRegiaoFiscalRfb("11144477735").regiao).toBe("7ª Região Fiscal");
    expect(obterRegiaoFiscalRfb("10987654357").ufs).toContain("CE");
  });

  it("sem login, todas as rotas respondem 401; sem permissão de crédito, 403", async () => {
    const app = await montar(["imobiliaria.ler"]);
    for (const [method, url] of [
      ["POST", "/api/cpf-360/consultar"],
      ["POST", "/api/cpf-360/diligencia-cartoraria"],
      ["POST", "/api/cpf-360/osint-imprensa"],
      ["GET", "/api/cpf-360/fontes-catalogo"],
    ] as const) {
      expect((await app.inject({ method, url, payload: method === "POST" ? {} : undefined })).statusCode, url).toBe(
        401,
      );
      expect(
        (
          await app.inject({
            method,
            url,
            headers: { authorization: "Bearer ok" },
            payload: method === "POST" ? {} : undefined,
          })
        ).statusCode,
        url,
      ).toBe(403);
    }
  });

  it("com login: consulta, diligência e OSINT dizem 'não integrado' (501), sem inventar resultado", async () => {
    const app = await montar(["credito.analisar"]);
    for (const url of ["/api/cpf-360/consultar", "/api/cpf-360/diligencia-cartoraria", "/api/cpf-360/osint-imprensa"]) {
      const r = await app.inject({
        method: "POST",
        url,
        headers: { authorization: "Bearer ok" },
        payload: { cpf: "52998224725" },
      });
      expect(r.statusCode, url).toBe(501);
      const corpo = r.json();
      expect(corpo.sucesso).toBe(false);
      expect(JSON.stringify(corpo)).not.toMatch(/linkedin|instagram|HOMOLOGADO|scoreConsistencia/i);
    }
  });

  it("o catálogo é o real da ficha de crédito 360, com base legal", async () => {
    const app = await montar(["credito.analisar"]);
    const r = await app.inject({
      method: "GET",
      url: "/api/cpf-360/fontes-catalogo",
      headers: { authorization: "Bearer ok" },
    });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.fontes.length).toBe(8);
    expect(corpo.fontes.every((f: { baseLegal: string }) => f.baseLegal.length > 10)).toBe(true);
  });
});
