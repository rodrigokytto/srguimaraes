import { describe, expect, it } from "vitest";
import { type ImovelSeo, injetarMeta, metaDaPagina, type SiteSeo } from "./seo-publico.ts";

const site: SiteSeo = {
  nome: "Guimarães Imóveis",
  creci: "CRECI J 0000",
  cidade: "Tangará da Serra",
  uf: "MT",
  telefone: "(65) 3000-0000",
  endereco: "Rua Fictícia, 100, Centro",
  logoUrl: "/marcas/guimaraes/logo.png",
};
const origem = "https://exemplo.kytto.com.br";
const imovel: ImovelSeo = {
  slug: "casa-venda-jardim-teste-ca0001",
  codigo: "CA0001",
  titulo: "Casa térrea com 3 quartos",
  descricao: 'Casa com piscina </script><script>alert("x")</script> e espaço gourmet.',
  tipo: "casa",
  finalidades: ["venda"],
  bairro: "Jardim Teste",
  cidade: "Tangará da Serra",
  uf: "MT",
  precoVenda: 650000,
  quartos: 3,
  banheiros: 2,
  vagas: 2,
  areaConstruida: 140,
  fotos: [{ url: "https://storage.exemplo/foto1.jpg" }],
};
const INDEX = `<!doctype html><html lang="pt-BR"><head><title>Guimarães</title>
<meta name="description" content="genérica" /></head><body><div id="raiz"></div></body></html>`;

describe("metadados das páginas públicas", () => {
  it("dá título, preço, prévia com foto e canônica à página do imóvel", () => {
    const m = metaDaPagina(`/imovel/${imovel.slug}?utm_source=whatsapp`, site, origem, imovel);
    expect(m.titulo).toContain("Casa à venda no Jardim Teste");
    expect(m.titulo).toContain("650.000");
    expect(m.canonica).toBe(`${origem}/imovel/${imovel.slug}`);
    expect(m.imagem).toBe("https://storage.exemplo/foto1.jpg");
    expect(m.descricao.length).toBeLessThanOrEqual(160);
    const saida = injetarMeta(INDEX, m, site.nome);
    expect(saida).toContain('property="og:image" content="https://storage.exemplo/foto1.jpg"');
    expect(saida).toContain('"@type":"RealEstateListing"');
    expect(saida).toContain('"price":650000');
    expect(saida.match(/<title>/g)).toHaveLength(1);
    expect(saida).not.toContain("genérica");
  });

  it("não deixa o texto do anúncio fechar a tag nem injetar HTML", () => {
    const saida = injetarMeta(INDEX, metaDaPagina(`/imovel/${imovel.slug}`, site, origem, imovel), site.nome);
    expect(saida).not.toMatch(/<\/script><script>alert/);
    expect(saida).not.toContain('alert("x")</script>');
  });

  it("usa a finalidade na lista e a página inicial em rota desconhecida", () => {
    expect(metaDaPagina("/imoveis?finalidade=aluguel", site, origem).titulo).toBe(
      "Imóveis para alugar em Tangará da Serra · Guimarães Imóveis",
    );
    expect(metaDaPagina("/imoveis?finalidade=aluguel", site, origem).canonica).toBe(
      `${origem}/imoveis?finalidade=aluguel`,
    );
    const inicio = metaDaPagina("/", site, origem);
    expect(inicio.jsonLd).toHaveLength(1);
    expect(metaDaPagina("/rota-que-nao-existe", site, origem).titulo).toBe(inicio.titulo);
  });
});
