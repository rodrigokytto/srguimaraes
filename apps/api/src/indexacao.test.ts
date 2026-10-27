import { expect, it } from "vitest";
import { politicaIndexacao } from "./indexacao.ts";

it("permite só o site comercial canônico e bloqueia candidata, administração e parâmetros privados", () => {
  expect(politicaIndexacao("casanova.kytto.com.br", "/imoveis", false).indexavel).toBe(true);
  expect(politicaIndexacao("nossacasa.kytto.com.br", "/imoveis", false).indexavel).toBe(false);
  expect(politicaIndexacao("unificada---casanova-teste-nedqnqyahq-uc.a.run.app", "/", false).indexavel).toBe(false);
  expect(politicaIndexacao("casanova.kytto.com.br", "/plataforma", false).indexavel).toBe(false);
  expect(politicaIndexacao("casanova.kytto.com.br", "/api/site?site=casanova", false).indexavel).toBe(false);
  expect(politicaIndexacao("casanova.kytto.com.br", "/proprietario?token=privado", false).indexavel).toBe(false);
  expect(politicaIndexacao("casanova.kytto.com.br", "/", true).indexavel).toBe(false);
  expect(politicaIndexacao("casanova.kytto.com.br", "/", false).origemCanonica).toBe("https://casanova.kytto.com.br");
});
