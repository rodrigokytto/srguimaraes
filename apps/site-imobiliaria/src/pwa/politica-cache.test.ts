import { expect, it } from "vitest";
import { podeGuardarEstatico } from "./politica-cache";

it("cache aceita somente arquivos conhecidos sem autorização e sem consultas", () => {
  const origem = "https://ficticio.invalid",
    arquivos = ["/assets/app-123.js"];
  const conferir = (p: string, auth = false) => podeGuardarEstatico(new URL(p, origem), origem, auth, arquivos);
  expect(conferir("/assets/app-123.js")).toBe(true);
  for (const p of [
    "/trpc/crm.fichas.painel",
    "/painel/sessao",
    "/api/documentos/privado",
    "/assets/nao-listado.js",
    "/assets/app-123.js?cpf=ficticio",
    "https://externo.invalid/assets/app-123.js",
  ])
    expect(conferir(p)).toBe(false);
  expect(conferir("/assets/app-123.js", true)).toBe(false);
});
