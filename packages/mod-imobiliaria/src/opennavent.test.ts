import { describe, expect, it } from "vitest";
import { gerarFeedOpennavent, validarFeedOpennavent } from "./opennavent.ts";
import type { Imovel, SiteImobiliaria } from "./tipos.ts";

const siteMock: any = {
  id: "guimaraes",
  chave: "guimaraes",
  nome: "Guimarães Imóveis",
  razaoSocial: "Guimarães Imobiliária Ltda",
  cnpj: "12.345.678/0001-90",
  creci: "12345-J/MT",
  contatos: {
    email: "contato@guimaraes.com.br",
    whatsappVendas: "65999998888",
    telefoneFixo: "6533261000",
  },
  tema: { corPrimaria: "#0f172a", corSecundaria: "#38bdf8" },
  cidadesAtendidas: ["Tangará da Serra"],
  ativo: true,
  criadoEm: new Date("2026-01-01T00:00:00Z"),
};

const imoveisMock: any[] = [
  {
    id: "imob-01",
    codigo: "CN-101",
    titulo: "Casa Alto Padrão no Jardim Europa",
    descricao: "Maravilhosa casa com 3 suítes, piscina aquecida e área gourmet.",
    tipo: "casa",
    finalidades: ["venda"],
    status: "publicado",
    precoVenda: 850000,
    valorCondominio: 350,
    iptuAnual: 1800,
    areaConstruida: 240,
    areaTerreno: 360,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 2,
    endereco: {
      logradouro: "Rua das Flores",
      numero: "123",
      bairro: "Jardim Europa",
      cidade: "Tangará da Serra",
      uf: "MT",
      cep: "78300-000",
    },
    fotos: [
      { id: "f1", url: "https://guimaraes.kytto.com.br/fotos/f1.jpg", legenda: "Fachada", ordem: 1 },
      { id: "f2", url: "https://guimaraes.kytto.com.br/fotos/f2.jpg", legenda: "Piscina", ordem: 2 },
    ],
    destaque: true,
    tags: ["piscina", "gourmet"],
    criadoEm: new Date("2026-10-01T00:00:00Z"),
    atualizadoEm: new Date("2026-10-01T00:00:00Z"),
  },
];

describe("Feed OpenNavent Imovelweb", () => {
  it("deve gerar XML compatível com OpenNavent 2.0", () => {
    const xml = gerarFeedOpennavent(siteMock as SiteImobiliaria, imoveisMock as Imovel[]);
    expect(xml).toContain("<ListingDataFeed");
    expect(xml).toContain("<Provider>Guimarães Imóveis</Provider>");
    expect(xml).toContain("<ListingID>CN-101</ListingID>");
    expect(xml).toContain('<ListPrice currency="BRL">850000</ListPrice>');
    expect(xml).toContain("<City>Tangará da Serra</City>");
    expect(xml).toContain('<State code="MT">MT</State>');
    expect(xml).toContain("<Neighborhood>Jardim Europa</Neighborhood>");
  });

  it("deve validar conformidade técnica do feed", () => {
    const xml = gerarFeedOpennavent(siteMock as SiteImobiliaria, imoveisMock as Imovel[]);
    const validacao = validarFeedOpennavent(xml);
    expect(validacao.valido).toBe(true);
    expect(validacao.totalAnuncios).toBe(1);
    expect(validacao.erros.length).toBe(0);
  });
});
