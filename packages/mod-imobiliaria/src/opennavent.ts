import { XMLParser } from "fast-xml-parser";
import { precoReferencia } from "./regras.ts";
import { type DadosImovel, type Imovel, type SiteImobiliaria, STATUS_VISIVEIS, type TipoImovel } from "./tipos.ts";

/**
 * Feed no padrão oficial OpenNavent (Imovelweb / Navent / QuintoAndar Group).
 * A Imovelweb lê a URL XML periodicamente para indexar e atualizar o acervo.
 * O endereço exato é preservado sob sigilo com displayAddress="Neighborhood".
 */
const TIPO_OPENNAVENT: Record<TipoImovel, string> = {
  casa: "Residential / Home",
  casa_condominio: "Residential / Gated Community Home",
  sobrado: "Residential / Sobrado",
  apartamento: "Residential / Apartment",
  kitnet: "Residential / Studio Kitnet",
  terreno: "Residential / Land Lot",
  chacara: "Rural / Farm Ranch",
  sitio: "Rural / Small Farm Sitio",
  fazenda: "Commercial / Agricultural Farm",
  sala_comercial: "Commercial / Office",
  barracao: "Commercial / Industrial Warehouse",
  predio_comercial: "Commercial / Building",
  outro: "Residential / Home",
};

function esc(valor: string | undefined | null): string {
  if (!valor) return "";
  return String(valor).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function cdata(valor: string): string {
  return `<![CDATA[${valor.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function transacaoNavent(imovel: Imovel): string {
  const venda = imovel.finalidades.includes("venda");
  const aluguel = imovel.finalidades.includes("aluguel");
  return venda && aluguel ? "Sale/Rent" : venda ? "For Sale" : "For Rent";
}

export function gerarFeedOpennavent(site: SiteImobiliaria, imoveis: Imovel[], agora = new Date()): string {
  const telefone = site.contatos.telefoneFixo ?? site.contatos.whatsappVendas ?? "";
  const anuncios = imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status) && i.fotos.length > 0)
    .map((i) => {
      const fotos = [...i.fotos]
        .sort((a, b) => a.ordem - b.ordem)
        .map(
          (f, n) =>
            `        <Item medium="image" caption="${esc(f.legenda ?? "")}"${n === 0 ? ' primary="true"' : ""}>${esc(f.url)}</Item>`,
        )
        .join("\n");

      const venda = precoReferencia(i, "venda");
      const aluguel = precoReferencia(i, "aluguel");

      const detalhes = [
        `        <PropertyType>${TIPO_OPENNAVENT[i.tipo]}</PropertyType>`,
        `        <Title>${esc(i.titulo)}</Title>`,
        `        <Description>${cdata(i.descricao)}</Description>`,
        venda ? `        <ListPrice currency="BRL">${Math.round(venda)}</ListPrice>` : "",
        aluguel ? `        <RentalPrice currency="BRL" period="Monthly">${Math.round(aluguel)}</RentalPrice>` : "",
        i.valorCondominio
          ? `        <PropertyAdministrationFee currency="BRL">${Math.round(i.valorCondominio)}</PropertyAdministrationFee>`
          : "",
        i.iptuAnual ? `        <YearlyTax currency="BRL">${Math.round(i.iptuAnual)}</YearlyTax>` : "",
        i.areaConstruida ? `        <LivingArea unit="square metres">${Math.round(i.areaConstruida)}</LivingArea>` : "",
        i.areaTerreno ? `        <LotArea unit="square metres">${Math.round(i.areaTerreno)}</LotArea>` : "",
        i.quartos ? `        <Bedrooms>${i.quartos}</Bedrooms>` : "",
        i.banheiros ? `        <Bathrooms>${i.banheiros}</Bathrooms>` : "",
        i.suites ? `        <Suites>${i.suites}</Suites>` : "",
        i.vagas ? `        <Garage type="Parking Space">${i.vagas}</Garage>` : "",
      ].filter(Boolean);

      return [
        "    <Listing>",
        `      <ListingID>${esc(i.codigo)}</ListingID>`,
        `      <Title>${esc(i.titulo)}</Title>`,
        `      <TransactionType>${transacaoNavent(i)}</TransactionType>`,
        ...detalhes,
        '      <Location displayAddress="Neighborhood">',
        '        <Country code="BR">Brasil</Country>',
        (() => {
          const uf = i.uf || (i as any).endereco?.uf || "MT";
          const cid = i.cidade || (i as any).endereco?.cidade || "Tangará da Serra";
          const bai = i.bairro || (i as any).endereco?.bairro || "";
          return `        <State code="${esc(uf)}">${esc(uf)}</State>\n        <City>${esc(cid)}</City>\n        <Neighborhood>${esc(bai)}</Neighborhood>`;
        })(),

        "      </Location>",
        "      <Media>",
        fotos,
        "      </Media>",
        "      <ContactInfo>",
        `        <Name>${esc(site.marca?.nome || (site as any).nome || "Casa Nova")}</Name>`,
        `        <Email>${esc(site.contatos?.email || (site.contatos as any)?.emailPrincipal || "")}</Email>`,
        telefone ? `        <Telephone>${esc(telefone)}</Telephone>` : "",
        site.contatos.whatsappVendas ? `        <WhatsApp>${esc(site.contatos.whatsappVendas)}</WhatsApp>` : "",
        "      </ContactInfo>",
        "    </Listing>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<ListingDataFeed xmlns="http://www.navent.com" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    "  <Header>",
    `    <Provider>${esc(site.marca?.nome || (site as any).nome || "Casa Nova")}</Provider>`,
    `    <Email>${esc(site.contatos?.email || (site.contatos as any)?.emailPrincipal || "")}</Email>`,
    `    <ContactPhone>${esc(telefone)}</ContactPhone>`,
    `    <Date>${agora.toISOString()}</Date>`,
    "    <SoftwareHouse>Kytto Technologies / Casa Nova Imóveis</SoftwareHouse>",
    "    <StandardVersion>OpenNavent-2.0</StandardVersion>",
    "  </Header>",
    "  <Listings>",
    anuncios,
    "  </Listings>",
    "</ListingDataFeed>",
  ].join("\n");
}

export function validarFeedOpennavent(xml: string): { valido: boolean; totalAnuncios: number; erros: string[] } {
  try {
    const parser = new XMLParser({ ignoreAttributes: false });
    const parsed = parser.parse(xml);
    const feed = parsed.ListingDataFeed;
    if (!feed) return { valido: false, totalAnuncios: 0, erros: ["Tag raiz ListingDataFeed ausente."] };
    if (!feed.Header || !feed.Listings)
      return { valido: false, totalAnuncios: 0, erros: ["Header ou Listings ausentes."] };

    const listingsRaw = feed.Listings.Listing;
    const listings = Array.isArray(listingsRaw) ? listingsRaw : listingsRaw ? [listingsRaw] : [];
    return { valido: true, totalAnuncios: listings.length, erros: [] };
  } catch (err) {
    return { valido: false, totalAnuncios: 0, erros: [(err as Error).message] };
  }
}
