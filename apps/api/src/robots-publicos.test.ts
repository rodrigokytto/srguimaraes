import { expect, it } from "vitest";
import { permiteRobo } from "./robots-publicos.ts";

it("respeita grupos, curingas, precedência e caminho com query sem confundir bots", () => {
  expect(permiteRobo("User-agent: *\nAllow: /\nUser-agent: sitebot\nDisallow: /", "/imovel/")).toBe(true);
  expect(permiteRobo("User-agent: *\nDisallow: /privado\nAllow: /privado/publico", "/privado/x")).toBe(false);
  expect(permiteRobo("User-agent: *\nDisallow: /*?*token=*", "/imoveis?token=x")).toBe(false);
  expect(permiteRobo("User-agent: *\nDisallow: /*?*token=*", "/imoveis?o=2")).toBe(true);
  expect(permiteRobo("User-agent: GuimaraesRadar\nDisallow: /\nUser-agent: *\nAllow: /", "/imoveis")).toBe(false);
});
