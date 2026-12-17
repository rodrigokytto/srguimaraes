import { expect, it } from "vitest";
import { politicaIndexacao } from "./indexacao.ts";

it("permite só o site comercial canônico e bloqueia candidata, administração e parâmetros privados", () => {
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/imoveis", false).indexavel).toBe(true);
  expect(politicaIndexacao("guimaraes.kytto.com.br", "/imoveis", false).indexavel).toBe(false);
  expect(politicaIndexacao("unificada---guimaraes-teste-nedqnqyahq-uc.a.run.app", "/", false).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/plataforma", false).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/assinar/token-ficticio", false).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/verificar-assinatura/FICTICIO", false).indexavel).toBe(
    false,
  );
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/api/site?site=guimaraes", false).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/proprietario?token=privado", false).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/", true).indexavel).toBe(false);
  expect(politicaIndexacao("nossaguimaraes.kytto.com.br", "/", false).origemCanonica).toBe(
    "https://nossaguimaraes.kytto.com.br",
  );
});
