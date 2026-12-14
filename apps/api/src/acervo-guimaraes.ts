import { createHash } from "node:crypto";
import {
  DEMO_EMPRESA_GUIMARAES,
  DEMO_TENANT_GUIMARAES,
  gerarCodigo,
  gerarSlug,
  type Imovel,
  type StatusImovel,
} from "@plataforma/mod-imobiliaria";

/**
 * Acervo inicial da Guimarães Construtora & Engenharia.
 *
 * A Guimarães atua com construção civil, engenharia e compra e venda de imóveis
 * (não trabalha com locação), então todo o acervo é de venda, lançamento ou
 * terreno para construir. Os registros são identificados como demonstração e
 * servem de base para a equipe cadastrar os imóveis reais na plataforma.
 */

const AVISO =
  "\n\nRegistro de demonstração da plataforma Guimarães: ajuste fotos, valores e dados do imóvel antes de publicar em definitivo.";

const FOTOS = {
  altoPadrao: [
    "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=70",
    "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=70",
    "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=70",
  ],
  sobrado: [
    "https://images.unsplash.com/photo-1568605114967-8130f3a36994?auto=format&fit=crop&w=1400&q=70",
    "https://images.unsplash.com/photo-1493809842364-78817add7ffb?auto=format&fit=crop&w=1400&q=70",
  ],
  casa: [
    "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1400&q=70",
    "https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=1400&q=70",
  ],
  terreno: ["https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=70"],
  apartamento: [
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=70",
    "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1400&q=70",
  ],
  comercial: ["https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=70"],
};

const fotos = (lista: string[]) => lista.map((url, ordem) => ({ url, ordem }));

type Empreendimento = Omit<
  Imovel,
  "id" | "slug" | "criadoEm" | "atualizadoEm" | "publicadoEm" | "tenantId" | "empresaId"
> & { diasAtras: number; coord?: [number, number] };

const EMPREENDIMENTOS: Empreendimento[] = [
  {
    codigo: gerarCodigo("casa", 1101),
    tipo: "casa",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Casa alto padrão assinada pela Guimarães no Jardim Itália",
    descricao:
      "Residência de 340 m² em terreno de 600 m², com projeto estrutural e acabamento executados pela equipe técnica da Guimarães Construtora. " +
      "Quatro suítes, espaço gourmet integrado, piscina com borda infinita, automação de iluminação e infraestrutura pronta para energia solar." +
      AVISO,
    bairro: "Jardim Itália",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 1850000,
    quartos: 4,
    suites: 4,
    banheiros: 5,
    vagas: 4,
    areaConstruida: 340,
    areaTerreno: 600,
    caracteristicas: ["Piscina", "Espaço gourmet", "Automação", "Energia solar", "Home office"],
    fotos: fotos(FOTOS.altoPadrao),
    destaque: true,
    aceitaFinanciamento: true,
    aceitaPermuta: true,
    mcmv: false,
    visualizacoes: 184,
    latitude: -14.6255,
    longitude: -57.5003,
    diasAtras: 4,
  },
  {
    codigo: gerarCodigo("sobrado", 1102),
    tipo: "sobrado",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Sobrado em obra pela Guimarães com entrega em 10 meses",
    descricao:
      "Sobrado de 210 m² em terreno de 300 m² na Vila Alta, com fundação em estacas, laje protendida e acompanhamento de obra pelo portal do cliente. " +
      "Três suítes, varanda gourmet, elevador opcional e previsão de entrega em 10 meses após a assinatura." +
      AVISO,
    bairro: "Vila Alta",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 920000,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 2,
    areaConstruida: 210,
    areaTerreno: 300,
    caracteristicas: ["Varanda gourmet", "Laje protendida", "Elevador opcional", "Obra acompanhada"],
    fotos: fotos(FOTOS.sobrado),
    destaque: true,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 143,
    latitude: -14.6201,
    longitude: -57.4932,
    diasAtras: 9,
  },
  {
    codigo: gerarCodigo("apartamento", 1103),
    tipo: "apartamento",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Lançamento Residencial Meandro · 3 quartos com suíte",
    descricao:
      "Lançamento da Guimarães com 14 pavimentos, dois elevadores dimensionados pela NBR NM 207 e área de lazer completa. " +
      "Plantas de 92 m² e 118 m², com suíte, sacada gourmet e vaga coberta. Condições de pré-lançamento com correção pelo INCC." +
      AVISO,
    bairro: "Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 640000,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 1,
    areaConstruida: 92,
    areaTerreno: 0,
    nomeCondominio: "Residencial Meandro",
    valorCondominio: 450,
    caracteristicas: ["Lançamento", "Sacada gourmet", "Piscina", "Salão de festas", "Portaria 24h"],
    fotos: fotos(FOTOS.apartamento),
    destaque: true,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 312,
    latitude: -14.6231,
    longitude: -57.4977,
    diasAtras: 2,
  },
  {
    codigo: gerarCodigo("casa", 1104),
    tipo: "casa",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Casa térrea 3 quartos pronta para morar no Jardim Acapulco",
    descricao:
      "Casa de 150 m² em terreno de 360 m², executada com alvenaria estrutural, telhado em laje impermeabilizada e esquadrias em alumínio. " +
      "Três quartos (uma suíte), cozinha planejada e quintal com churrasqueira." +
      AVISO,
    bairro: "Jardim Acapulco",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 615000,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    areaConstruida: 150,
    areaTerreno: 360,
    caracteristicas: ["Churrasqueira", "Cozinha planejada", "Alvenaria estrutural", "Aceita financiamento"],
    fotos: fotos(FOTOS.casa),
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 97,
    latitude: -14.648,
    longitude: -57.52,
    diasAtras: 16,
  },
  {
    codigo: gerarCodigo("terreno", 1105),
    tipo: "terreno",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Terreno 480 m² pronto para construir no Parque do Bosque",
    descricao:
      "Lote plano de 480 m² com 12 m de frente, rede de água, esgoto e energia na rua. " +
      "Estudo de viabilidade e projeto arquitetônico podem ser contratados junto à equipe de engenharia da Guimarães." +
      AVISO,
    bairro: "Parque do Bosque",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 245000,
    quartos: 0,
    suites: 0,
    banheiros: 0,
    vagas: 0,
    areaConstruida: 0,
    areaTerreno: 480,
    caracteristicas: ["Plano", "Rua asfaltada", "Água e esgoto", "Projeto sob medida"],
    fotos: fotos(FOTOS.terreno),
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: true,
    mcmv: false,
    visualizacoes: 76,
    latitude: -14.636,
    longitude: -57.511,
    diasAtras: 22,
  },
  {
    codigo: gerarCodigo("sala_comercial", 1106),
    tipo: "sala_comercial",
    finalidades: ["venda"],
    status: "publicado" as StatusImovel,
    titulo: "Sala comercial no Centro Empresarial Guimarães",
    descricao:
      "Sala de 58 m² no Centro Empresarial Guimarães, com recepção compartilhada, elevador, ar-condicionado central e duas vagas cobertas. " +
      "Ideal para escritórios de engenharia, contabilidade e advocacia." +
      AVISO,
    bairro: "Centro",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 390000,
    quartos: 0,
    suites: 0,
    banheiros: 1,
    vagas: 2,
    areaConstruida: 58,
    areaTerreno: 0,
    caracteristicas: ["Ar-condicionado central", "Elevador", "Recepção compartilhada", "Vagas cobertas"],
    fotos: fotos(FOTOS.comercial),
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 58,
    latitude: -14.623,
    longitude: -57.499,
    diasAtras: 31,
  },
];

/** UUID estável: o mesmo empreendimento mantém id entre reinícios do servidor. */
function idDoCodigo(codigo: string): string {
  const h = createHash("sha256").update(`guimaraes:${codigo}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-b${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function acervoGuimaraes(agora = new Date()): Imovel[] {
  return EMPREENDIMENTOS.map(({ diasAtras, coord, ...dados }) => {
    const data = new Date(agora.getTime() - diasAtras * 86_400_000);
    const imovel: Imovel = {
      ...dados,
      id: idDoCodigo(dados.codigo),
      tenantId: DEMO_TENANT_GUIMARAES,
      empresaId: DEMO_EMPRESA_GUIMARAES,
      slug: "",
      criadoEm: data,
      atualizadoEm: data,
      publicadoEm: dados.status === "rascunho" ? null : data,
      latitude: coord?.[0],
      longitude: coord?.[1],
    };
    imovel.slug = gerarSlug(imovel);
    return imovel;
  });
}
