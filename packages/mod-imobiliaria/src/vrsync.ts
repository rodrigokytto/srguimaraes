import { XMLParser } from "fast-xml-parser";
import { precoReferencia } from "./regras.ts";
import { type DadosImovel, type Imovel, type SiteImobiliaria, STATUS_VISIVEIS, type TipoImovel } from "./tipos.ts";

/**
 * Feed no padrão VRSync (Grupo OLX: ZAP Imóveis, Viva Real e OLX).
 * Os portais leem a URL do feed periodicamente. O endereço nunca é publicado:
 * o anúncio mostra só bairro e cidade (displayAddress="Neighborhood").
 *
 * Conferir os valores de PropertyType e o leiaute com a documentação atual do
 * Grupo OLX antes de ativar a integração.
 */
const TIPO_VRSYNC: Record<TipoImovel, string> = {
  casa: "Residential / Home",
  casa_condominio: "Residential / Condo",
  sobrado: "Residential / Sobrado",
  apartamento: "Residential / Apartment",
  kitnet: "Residential / Kitnet",
  terreno: "Residential / Land Lot",
  chacara: "Residential / Farm Ranch",
  sitio: "Residential / Farm Ranch",
  fazenda: "Commercial / Agricultural",
  sala_comercial: "Commercial / Office",
  barracao: "Commercial / Industrial",
  predio_comercial: "Commercial / Building",
  outro: "Residential / Home",
};

const TIPO_DE_VRSYNC: Record<string, TipoImovel> = {
  "residential / home": "casa",
  "residential / condo": "casa_condominio",
  "residential / sobrado": "sobrado",
  "residential / apartment": "apartamento",
  "residential / flat": "apartamento",
  "residential / penthouse": "apartamento",
  "residential / kitnet": "kitnet",
  "residential / land lot": "terreno",
  "commercial / land lot": "terreno",
  "residential / farm ranch": "chacara",
  "commercial / agricultural": "fazenda",
  "commercial / office": "sala_comercial",
  "commercial / business": "sala_comercial",
  "commercial / industrial": "barracao",
  "commercial / building": "predio_comercial",
};

const UF_NOME: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AP: "Amapá",
  AM: "Amazonas",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  MG: "Minas Gerais",
  PA: "Pará",
  PB: "Paraíba",
  PR: "Paraná",
  PE: "Pernambuco",
  PI: "Piauí",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RS: "Rio Grande do Sul",
  RO: "Rondônia",
  RR: "Roraima",
  SC: "Santa Catarina",
  SP: "São Paulo",
  SE: "Sergipe",
  TO: "Tocantins",
};

function esc(valor: string): string {
  return valor.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function cdata(valor: string): string {
  return `<![CDATA[${valor.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function tipoTransacao(imovel: Imovel): string {
  const venda = imovel.finalidades.includes("venda");
  const aluguel = imovel.finalidades.includes("aluguel");
  return venda && aluguel ? "Sale/Rent" : venda ? "For Sale" : "For Rent";
}

export function gerarFeedVrsync(site: Partial<SiteImobiliaria>, imoveis: Imovel[], agora = new Date()): string {
  const providerNome = site?.marca?.nome ?? (site as { razaoSocial?: string })?.razaoSocial ?? "Imobiliária";
  const email = site?.contatos?.email ?? "";
  const telefone = site?.contatos?.telefoneFixo ?? site?.contatos?.whatsappVendas ?? "";
  const anuncios = imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status))
    .map((i) => {
      const fotos = [...(i.fotos ?? [])]
        .sort((a, b) => a.ordem - b.ordem)
        .map(
          (f, n) =>
            `        <Item medium="image" caption="${esc(f.legenda ?? "")}"${n === 0 ? ' primary="true"' : ""}>${esc(f.url)}</Item>`,
        )
        .join("\n");
      const venda = precoReferencia(i, "venda");
      const aluguel = precoReferencia(i, "aluguel");
      const detalhes = [
        `        <PropertyType>${TIPO_VRSYNC[i.tipo]}</PropertyType>`,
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
        `      <Title>${cdata(i.titulo)}</Title>`,
        `      <TransactionType>${tipoTransacao(i)}</TransactionType>`,
        `      <PublicationType>${i.destaque ? "PREMIUM" : "STANDARD"}</PublicationType>`,
        `      <DetailViewUrl>${esc(`${(site.urlPublica ?? "https://imobiliarialocal.com.br").replace(/\/$/, "")}/imovel/${i.slug}`)}</DetailViewUrl>`,
        "      <Media>",
        fotos,
        "      </Media>",
        "      <Details>",
        ...detalhes,
        "      </Details>",
        i.mostrarEndereco === true
          ? [
              '      <Location displayAddress="All">',
              '        <Country abbreviation="BR">Brasil</Country>',
              `        <State abbreviation="${esc(i.uf)}">${esc(UF_NOME[i.uf] ?? i.uf)}</State>`,
              `        <City>${esc(i.cidade)}</City>`,
              `        <Neighborhood>${esc(i.bairro)}</Neighborhood>`,
              i.logradouro ? `        <Address>${esc(i.logradouro)}</Address>` : "",
              i.numero ? `        <StreetNumber>${esc(i.numero)}</StreetNumber>` : "",
              i.cep ? `        <PostalCode>${esc(i.cep)}</PostalCode>` : "",
              "      </Location>",
            ]
              .filter(Boolean)
              .join("\n")
          : [
              '      <Location displayAddress="Neighborhood">',
              '        <Country abbreviation="BR">Brasil</Country>',
              `        <State abbreviation="${esc(i.uf)}">${esc(UF_NOME[i.uf] ?? i.uf)}</State>`,
              `        <City>${esc(i.cidade)}</City>`,
              `        <Neighborhood>${esc(i.bairro)}</Neighborhood>`,
              "      </Location>",
            ].join("\n"),
        "      <ContactInfo>",
        `        <Name>${esc(providerNome)}</Name>`,
        `        <Email>${esc(email)}</Email>`,
        `        <Telephone>${esc(telefone)}</Telephone>`,
        "      </ContactInfo>",
        "    </Listing>",
      ].join("\n");
    });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<ListingDataFeed xmlns="http://www.vivareal.com/schemas/1.0/VRSync" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">',
    "  <Header>",
    `    <Provider>${esc(providerNome)}</Provider>`,
    `    <Email>${esc(email)}</Email>`,
    `    <ContactName>${esc(providerNome)}</ContactName>`,
    `    <PublishDate>${agora.toISOString()}</PublishDate>`,
    `    <Telephone>${esc(telefone)}</Telephone>`,
    "  </Header>",
    "  <Listings>",
    ...anuncios,
    "  </Listings>",
    "</ListingDataFeed>",
    "",
  ].join("\n");
}

export interface ImovelImportado {
  codigoOrigem: string;
  dados: DadosImovel;
}

/**
 * Lê um feed VRSync (exportação do sistema atual da imobiliária) para migrar o acervo.
 * Devolve os dados prontos para o cadastro e os anúncios que não puderam ser lidos.
 */
export function lerFeedVrsync(xml: string): {
  imoveis: ImovelImportado[];
  erros: { codigo: string; motivo: string }[];
} {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: "@",
    textNodeName: "#texto",
    cdataPropName: false,
    isArray: (nome: string) => ["Listing", "Item", "Feature"].includes(nome),
  });
  const raiz = parser.parse(xml);
  const lista: unknown[] = raiz?.ListingDataFeed?.Listings?.Listing ?? [];
  const texto = (v: unknown): string => {
    if (v === undefined || v === null) return "";
    if (typeof v === "object") return String((v as Record<string, unknown>)["#texto"] ?? "");
    return String(v);
  };
  const numero = (v: unknown): number | undefined => {
    const n = Number(texto(v).replace(",", "."));
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const imoveis: ImovelImportado[] = [];
  const erros: { codigo: string; motivo: string }[] = [];
  for (const bruto of lista) {
    const l = bruto as Record<string, unknown>;
    const codigo = texto(l.ListingID).trim();
    try {
      const d = (l.Details ?? {}) as Record<string, unknown>;
      const loc = (l.Location ?? {}) as Record<string, unknown>;
      const transacao = texto(l.TransactionType).toLowerCase();
      const finalidades: ("venda" | "aluguel")[] = [];
      if (transacao.includes("sale")) finalidades.push("venda");
      if (transacao.includes("rent")) finalidades.push("aluguel");
      if (!finalidades.length) throw new Error("tipo de transação desconhecido");
      const tipo = TIPO_DE_VRSYNC[texto(d.PropertyType).trim().toLowerCase()] ?? "outro";
      const state = loc.State as Record<string, unknown> | undefined;
      const uf = texto(state?.["@abbreviation"] ?? "").toUpperCase() || "MT";
      const fotos = (((l.Media as Record<string, unknown>)?.Item ?? []) as unknown[])
        .map((item, ordem) => ({ url: texto(item).trim(), ordem }))
        .filter((f) => /^https?:\/\//.test(f.url));
      const features = d.Features as Record<string, unknown> | undefined;
      const caracteristicas = ((features?.Feature ?? []) as unknown[]).map(texto).filter(Boolean);
      imoveis.push({
        codigoOrigem: codigo,
        dados: {
          tipo,
          finalidades,
          titulo: texto(l.Title).trim().slice(0, 120) || `Imóvel ${codigo}`,
          descricao: texto(d.Description).trim(),
          bairro: texto(loc.Neighborhood).trim() || "Não informado",
          cidade: texto(loc.City).trim() || "Não informada",
          uf: uf.length === 2 ? uf : "MT",
          precoVenda: numero(d.ListPrice),
          precoAluguel: numero(d.RentalPrice),
          valorCondominio: numero(d.PropertyAdministrationFee),
          iptuAnual: numero(d.YearlyTax),
          quartos: Math.round(numero(d.Bedrooms) ?? 0),
          suites: Math.round(numero(d.Suites) ?? 0),
          banheiros: Math.round(numero(d.Bathrooms) ?? 0),
          vagas: Math.round(numero(d.Garage) ?? 0),
          areaConstruida: numero(d.LivingArea),
          areaTerreno: numero(d.LotArea),
          caracteristicas,
          fotos,
          destaque: texto(l.PublicationType).toUpperCase() !== "STANDARD" && texto(l.PublicationType) !== "",
          aceitaFinanciamento: false,
          aceitaPermuta: false,
          mcmv: false,
        },
      });
    } catch (erro) {
      erros.push({ codigo: codigo || "(sem código)", motivo: (erro as Error).message });
    }
  }
  return { imoveis, erros };
}

const TIPO_IMOVELWEB: Record<TipoImovel, { tipo: string; categoria: string }> = {
  casa: { tipo: "Casa", categoria: "Residencial" },
  casa_condominio: { tipo: "Casa em Condomínio", categoria: "Residencial" },
  sobrado: { tipo: "Sobrado", categoria: "Residencial" },
  apartamento: { tipo: "Apartamento", categoria: "Residencial" },
  kitnet: { tipo: "Kitnet", categoria: "Residencial" },
  terreno: { tipo: "Terreno", categoria: "Terreno" },
  chacara: { tipo: "Chácara", categoria: "Rural" },
  sitio: { tipo: "Sítio", categoria: "Rural" },
  fazenda: { tipo: "Fazenda", categoria: "Rural" },
  sala_comercial: { tipo: "Sala Comercial", categoria: "Comercial" },
  barracao: { tipo: "Galpão", categoria: "Comercial" },
  predio_comercial: { tipo: "Prédio Inteiro", categoria: "Comercial" },
  outro: { tipo: "Outro", categoria: "Residencial" },
};

/**
 * Feed no padrão Imovelweb / Navent.
 * Os portais leem periodicamente a URL do feed XML. O endereço nunca é publicado:
 * o anúncio mostra só bairro, cidade e UF sem expor endereço privado.
 */
export function gerarFeedImovelweb(_site: Partial<SiteImobiliaria>, imoveis: Imovel[], agora = new Date()): string {
  const anuncios = imoveis
    .filter((i) => STATUS_VISIVEIS.includes(i.status))
    .map((i) => {
      const mapeamento = TIPO_IMOVELWEB[i.tipo] ?? { tipo: "Casa", categoria: "Residencial" };
      const venda = precoReferencia(i, "venda");
      const aluguel = precoReferencia(i, "aluguel");
      const fotosXml = [...(i.fotos ?? [])]
        .sort((a, b) => a.ordem - b.ordem)
        .map((f, n) =>
          [
            "          <Foto>",
            `            <NomeArquivo>${n + 1}</NomeArquivo>`,
            `            <URLArquivo>${esc(f.url)}</URLArquivo>`,
            `            <Principal>${n === 0 ? "1" : "0"}</Principal>`,
            `            <Descricao>${esc(f.legenda ?? "")}</Descricao>`,
            "          </Foto>",
          ].join("\n"),
        )
        .join("\n");

      const camposOpcionais = [
        venda ? `      <PrecoVenda>${Math.round(venda)}</PrecoVenda>` : "",
        aluguel ? `      <PrecoLocacao>${Math.round(aluguel)}</PrecoLocacao>` : "",
        i.valorCondominio ? `      <PrecoCondominio>${Math.round(i.valorCondominio)}</PrecoCondominio>` : "",
        i.iptuAnual ? `      <ValorIPTU>${Math.round(i.iptuAnual)}</ValorIPTU>` : "",
        i.areaConstruida ? `      <AreaUtil>${Math.round(i.areaConstruida)}</AreaUtil>` : "",
        i.areaTerreno ? `      <AreaTotal>${Math.round(i.areaTerreno)}</AreaTotal>` : "",
        i.quartos ? `      <QtdDormitorios>${i.quartos}</QtdDormitorios>` : "",
        i.suites ? `      <QtdSuites>${i.suites}</QtdSuites>` : "",
        i.banheiros ? `      <QtdBanheiros>${i.banheiros}</QtdBanheiros>` : "",
        i.vagas ? `      <QtdVagas>${i.vagas}</QtdVagas>` : "",
      ].filter(Boolean);

      return [
        "    <Imovel>",
        `      <CodigoImovel>${esc(i.codigo)}</CodigoImovel>`,
        `      <TipoImovel>${esc(mapeamento.tipo)}</TipoImovel>`,
        `      <SubTipoImovel>Padrão</SubTipoImovel>`,
        `      <CategoriaImovel>${esc(mapeamento.categoria)}</CategoriaImovel>`,
        `      <Titulo>${cdata(i.titulo)}</Titulo>`,
        `      <Observacao>${cdata(i.descricao)}</Observacao>`,
        ...camposOpcionais,
        `      <UF>${esc(i.uf)}</UF>`,
        `      <Cidade>${esc(i.cidade)}</Cidade>`,
        `      <Bairro>${esc(i.bairro)}</Bairro>`,
        "      <Fotos>",
        fotosXml,
        "      </Fotos>",
        "    </Imovel>",
      ].join("\n");
    });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Carga xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema">',
    `  <DataHora>${agora.toISOString()}</DataHora>`,
    "  <Imoveis>",
    ...anuncios,
    "  </Imoveis>",
    "</Carga>",
    "",
  ].join("\n");
}
