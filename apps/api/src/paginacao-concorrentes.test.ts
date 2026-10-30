import { expect, it } from "vitest";
import { paginasConcorrente } from "./paginacao-concorrentes.ts";

it("segue paginação da listagem sem ampliar origem, caminho ou parâmetros", () => {
  const html = `<a href="/imoveis?pagina=2">2</a><a href="/imoveis?pagina=2">2</a><a href="/imoveis/page/3/">3</a><a href="https://outro.com/imoveis?pagina=2">4</a><a href="/admin?pagina=2">4</a><a href="/imoveis?pagina=2&amp;token=segredo">5</a>`;
  expect(paginasConcorrente(html, "https://example.com", ["/imoveis"])).toEqual([
    "/imoveis?pagina=2",
    "/imoveis/page/3/",
  ]);
});

it("ignora aberturas malformadas sem engolir o próximo link válido", () => {
  const html = '<a href="/imoveis?pagina=999" '.repeat(10000) + '<a href="/imoveis?pagina=2">2</a>';
  expect(paginasConcorrente(html, "https://example.com", ["/imoveis"])).toEqual(["/imoveis?pagina=2"]);
});
