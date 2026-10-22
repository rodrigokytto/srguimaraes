import { expect, it } from "vitest";
import { serializarRequisicao } from "./privacidade-http.ts";

it("não grava contatos da query nos logs HTTP", () => {
  const r = serializarRequisicao({ method: "GET", url: "/trpc/consulta?input=contato-ficticio%40example.org" });
  expect(r).toEqual({ method: "GET", url: "/trpc/consulta" });
  expect(JSON.stringify(r)).not.toContain("example.org");
});
