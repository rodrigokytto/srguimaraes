import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { DEMO_EMPRESA_CASA_NOVA, DEMO_TENANT } from "./casanova.ts";
import { gerarCodigo, gerarSlug } from "./regras.ts";
import type { DadosImovel, Imovel, StatusImovel } from "./tipos.ts";
import { TIPOS_IMOVEL } from "./tipos.ts";
import type { ImovelConvertido } from "./widesys.ts";

export * from "./casanova.ts";

const U = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
const FOTOS = {
  casaModerna: [
    U("photo-1600596542815-ffad4c1539a9"),
    U("photo-1600607687939-ce8a6c25118c"),
    U("photo-1600566753190-17f0baa2a6c3"),
    U("photo-1484154218962-a197022b5858"),
  ],
  casaClassica: [
    U("photo-1568605114967-8130f3a36994"),
    U("photo-1493809842364-78817add7ffb"),
    U("photo-1484154218962-a197022b5858"),
  ],
  casaJardim: [
    U("photo-1570129477492-45c003edd2be"),
    U("photo-1600566753190-17f0baa2a6c3"),
    U("photo-1493809842364-78817add7ffb"),
  ],
  alto: [
    U("photo-1512917774080-9991f1c4c750"),
    U("photo-1600607687939-ce8a6c25118c"),
    U("photo-1600566753190-17f0baa2a6c3"),
    U("photo-1484154218962-a197022b5858"),
  ],
  casaFrente: [U("photo-1600585154340-be6161a56a0c"), U("photo-1493809842364-78817add7ffb")],
  apartamento: [
    U("photo-1502672260266-1c1ef2d93688"),
    U("photo-1484154218962-a197022b5858"),
    U("photo-1493809842364-78817add7ffb"),
  ],
  terreno: [U("photo-1500382017468-9049fed747ef")],
  sala: [U("photo-1497366216548-37526070297c")],
};
const fotos = (lista: string[]) => lista.map((url, ordem) => ({ url, ordem }));

type Exemplo = Partial<DadosImovel> &
  Pick<DadosImovel, "tipo" | "finalidades" | "titulo" | "bairro"> & {
    seq: number;
    status?: StatusImovel;
    diasAtras: number;
    coord?: [number, number];
  };

const AVISO = "\n\nImóvel de demonstração: dados ilustrativos para apresentar o novo site.";

const EXEMPLOS: Exemplo[] = [
  {
    seq: 2615,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa térrea com 3 quartos e espaço gourmet",
    bairro: "Parque do Bosque",
    precoVenda: 700000,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    areaConstruida: 160,
    areaTerreno: 360,
    caracteristicas: ["Espaço gourmet", "Piscina", "Ar-condicionado", "Portão eletrônico"],
    fotos: fotos(FOTOS.casaModerna),
    destaque: true,
    aceitaFinanciamento: true,
    diasAtras: 3,
    coord: [-14.6345, -57.5089],
  },
  {
    seq: 2623,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa nova com suíte e quintal amplo",
    bairro: "Parque do Bosque",
    precoVenda: 720000,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    areaConstruida: 150,
    areaTerreno: 300,
    caracteristicas: ["Quintal", "Área de serviço", "Cozinha planejada"],
    fotos: fotos(FOTOS.casaClassica),
    destaque: true,
    aceitaFinanciamento: true,
    diasAtras: 5,
    coord: [-14.6352, -57.5101],
  },
  {
    seq: 2634,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa alto padrão com piscina na Vila Alta",
    bairro: "Vila Alta",
    precoVenda: 1380000,
    quartos: 4,
    suites: 3,
    banheiros: 4,
    vagas: 3,
    areaConstruida: 280,
    areaTerreno: 450,
    caracteristicas: ["Piscina", "Espaço gourmet", "Energia solar", "Closet", "Ar-condicionado"],
    fotos: fotos(FOTOS.alto),
    destaque: true,
    aceitaFinanciamento: true,
    aceitaPermuta: true,
    diasAtras: 8,
    coord: [-14.6201, -57.4932],
  },
  {
    seq: 2644,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa com 3 suítes e área de lazer completa",
    bairro: "Jardim Tanaka",
    precoVenda: 1450000,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 4,
    areaConstruida: 260,
    areaTerreno: 480,
    caracteristicas: ["Piscina", "Churrasqueira", "Energia solar"],
    fotos: fotos(FOTOS.casaJardim),
    destaque: true,
    aceitaFinanciamento: true,
    diasAtras: 12,
    coord: [-14.611, -57.487],
  },
  {
    seq: 2648,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Residência de alto padrão no Jardim Itália",
    bairro: "Jardim Itália",
    precoVenda: 1800000,
    quartos: 4,
    suites: 4,
    banheiros: 5,
    vagas: 4,
    areaConstruida: 340,
    areaTerreno: 600,
    caracteristicas: ["Piscina", "Home office", "Automação", "Espaço gourmet"],
    fotos: fotos(FOTOS.alto),
    destaque: true,
    aceitaFinanciamento: true,
    diasAtras: 15,
    coord: [-14.6255, -57.5003],
  },
  {
    seq: 2660,
    tipo: "casa_condominio",
    finalidades: ["venda"],
    titulo: "Casa em condomínio fechado com segurança 24h",
    bairro: "Reserva do Parque",
    nomeCondominio: "Reserva do Parque",
    precoVenda: 730000,
    valorCondominio: 380,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    areaConstruida: 140,
    areaTerreno: 300,
    caracteristicas: ["Portaria 24h", "Área verde", "Playground"],
    fotos: fotos(FOTOS.casaFrente),
    aceitaFinanciamento: true,
    diasAtras: 2,
    coord: [-14.6402, -57.515],
  },
  {
    seq: 2568,
    tipo: "casa_condominio",
    finalidades: ["venda"],
    titulo: "Casa de luxo no Condomínio Garden Ville",
    bairro: "Condomínio Garden Ville",
    nomeCondominio: "Garden Ville",
    precoVenda: 2500000,
    valorCondominio: 650,
    quartos: 4,
    suites: 4,
    banheiros: 6,
    vagas: 4,
    areaConstruida: 420,
    areaTerreno: 800,
    caracteristicas: ["Piscina", "Sauna", "Espaço gourmet", "Energia solar", "Automação"],
    fotos: fotos(FOTOS.casaModerna),
    destaque: true,
    aceitaPermuta: true,
    diasAtras: 30,
    coord: [-14.605, -57.48],
  },
  {
    seq: 1734,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa com 3 quartos pronta para morar",
    bairro: "Tarumã",
    precoVenda: 750000,
    quartos: 3,
    suites: 2,
    banheiros: 2,
    vagas: 2,
    areaConstruida: 170,
    areaTerreno: 360,
    caracteristicas: ["Cozinha planejada", "Ar-condicionado"],
    fotos: fotos(FOTOS.casaClassica),
    aceitaFinanciamento: true,
    diasAtras: 40,
    coord: [-14.63, -57.495],
  },
  {
    seq: 2672,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa compacta ideal para primeira moradia",
    bairro: "Jardim Acapulco",
    precoVenda: 370000,
    quartos: 2,
    suites: 1,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 78,
    areaTerreno: 250,
    caracteristicas: ["Quintal", "Área de serviço"],
    fotos: fotos(FOTOS.casaFrente),
    aceitaFinanciamento: true,
    mcmv: true,
    diasAtras: 1,
    coord: [-14.648, -57.52],
  },
  {
    seq: 2675,
    tipo: "casa",
    finalidades: ["venda"],
    titulo: "Casa geminada com 2 quartos no Alto da Boa Vista",
    bairro: "Alto da Boa Vista",
    precoVenda: 360000,
    quartos: 2,
    suites: 0,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 70,
    areaTerreno: 200,
    caracteristicas: ["Área de serviço"],
    fotos: fotos(FOTOS.casaJardim),
    aceitaFinanciamento: true,
    mcmv: true,
    diasAtras: 4,
    coord: [-14.655, -57.499],
  },
  {
    seq: 2677,
    tipo: "terreno",
    finalidades: ["venda"],
    titulo: "Terreno plano de 300 m² pronto para construir",
    bairro: "Jardim Buritis II",
    precoVenda: 125000,
    areaTerreno: 300,
    caracteristicas: ["Plano", "Rua asfaltada"],
    fotos: fotos(FOTOS.terreno),
    aceitaFinanciamento: true,
    diasAtras: 6,
    coord: [-14.66, -57.53],
  },
  {
    seq: 2681,
    tipo: "chacara",
    finalidades: ["venda"],
    titulo: "Pesqueiro com tanques e casa sede",
    bairro: "Zona Rural",
    precoVenda: 850000,
    quartos: 3,
    banheiros: 2,
    areaConstruida: 120,
    areaTerreno: 48400,
    caracteristicas: ["Tanques de peixe", "Poço artesiano", "Energia"],
    fotos: fotos(FOTOS.terreno),
    aceitaPermuta: true,
    diasAtras: 9,
  },
  {
    seq: 2690,
    tipo: "apartamento",
    finalidades: ["aluguel"],
    titulo: "Apartamento mobiliado com 3 quartos no Jardim Europa",
    bairro: "Jardim Europa",
    precoAluguel: 2800,
    valorCondominio: 250,
    quartos: 3,
    suites: 1,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 85,
    caracteristicas: ["Mobiliado", "Ar-condicionado", "Sacada"],
    fotos: fotos(FOTOS.apartamento),
    destaque: true,
    diasAtras: 2,
    coord: [-14.628, -57.488],
  },
  {
    seq: 2692,
    tipo: "casa",
    finalidades: ["aluguel"],
    titulo: "Casa com 2 quartos e garagem coberta",
    bairro: "Parque do Bosque",
    precoAluguel: 1800,
    quartos: 2,
    suites: 1,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 80,
    areaTerreno: 250,
    caracteristicas: ["Garagem coberta", "Quintal"],
    fotos: fotos(FOTOS.casaFrente),
    diasAtras: 3,
    coord: [-14.636, -57.511],
  },
  {
    seq: 2695,
    tipo: "casa",
    finalidades: ["aluguel"],
    titulo: "Casa aconchegante no Jardim Paraíso",
    bairro: "Jardim Paraíso",
    precoAluguel: 1300,
    quartos: 2,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 65,
    areaTerreno: 200,
    caracteristicas: ["Quintal"],
    fotos: fotos(FOTOS.casaJardim),
    diasAtras: 7,
    coord: [-14.642, -57.489],
  },
  {
    seq: 2697,
    tipo: "casa",
    finalidades: ["aluguel"],
    titulo: "Casa com 2 quartos perto do comércio",
    bairro: "Jardim Tarumã",
    precoAluguel: 1800,
    quartos: 2,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 75,
    areaTerreno: 250,
    caracteristicas: ["Área de serviço"],
    fotos: fotos(FOTOS.casaClassica),
    diasAtras: 10,
    coord: [-14.631, -57.497],
  },
  {
    seq: 2699,
    tipo: "barracao",
    finalidades: ["venda", "aluguel"],
    titulo: "Barracão comercial com escritório e pé-direito alto",
    bairro: "Vila Goiânia",
    precoVenda: 850000,
    precoAluguel: 4000,
    banheiros: 2,
    vagas: 4,
    areaConstruida: 400,
    areaTerreno: 600,
    caracteristicas: ["Pé-direito alto", "Escritório", "Entrada para caminhão"],
    fotos: fotos(FOTOS.sala),
    diasAtras: 14,
    coord: [-14.615, -57.505],
  },
  {
    seq: 2701,
    tipo: "sala_comercial",
    finalidades: ["aluguel"],
    titulo: "Sala comercial térrea no Jardim Tarumã",
    bairro: "Jardim Tarumã",
    precoAluguel: 1700,
    banheiros: 1,
    vagas: 1,
    areaConstruida: 45,
    caracteristicas: ["Térrea", "Vitrine"],
    fotos: fotos(FOTOS.sala),
    diasAtras: 11,
    coord: [-14.632, -57.496],
  },
  {
    seq: 2703,
    tipo: "terreno",
    finalidades: ["aluguel"],
    titulo: "Terreno comercial no Centro",
    bairro: "Centro",
    precoAluguel: 4000,
    areaTerreno: 900,
    caracteristicas: ["Esquina", "Avenida principal"],
    fotos: fotos(FOTOS.terreno),
    diasAtras: 20,
    coord: [-14.623, -57.498],
  },
  {
    seq: 2705,
    tipo: "sala_comercial",
    finalidades: ["aluguel"],
    titulo: "Sala comercial na Vila Alta",
    bairro: "Vila Alta",
    banheiros: 1,
    areaConstruida: 38,
    caracteristicas: ["Ar-condicionado"],
    fotos: fotos(FOTOS.sala),
    status: "reservado",
    diasAtras: 25,
    coord: [-14.621, -57.494],
  },
  {
    seq: 2710,
    tipo: "sobrado",
    finalidades: ["venda"],
    titulo: "Sobrado com 3 suítes e varanda gourmet",
    bairro: "Parque da Mata",
    precoVenda: 590000,
    quartos: 3,
    suites: 3,
    banheiros: 4,
    vagas: 2,
    areaConstruida: 180,
    areaTerreno: 250,
    caracteristicas: ["Varanda gourmet", "Sacada"],
    fotos: fotos(FOTOS.casaModerna),
    aceitaFinanciamento: true,
    diasAtras: 0,
    status: "rascunho",
  },
];

const DESCRICAO = (e: Exemplo) =>
  `${TIPOS_IMOVEL[e.tipo].nome} no bairro ${e.bairro}, em Tangará da Serra.` +
  (e.quartos
    ? ` São ${e.quartos} quartos${e.suites ? `, sendo ${e.suites} suíte${e.suites > 1 ? "s" : ""}` : ""}`
    : "") +
  (e.areaConstruida ? `, com ${e.areaConstruida} m² de área construída` : "") +
  (e.areaTerreno ? ` em terreno de ${e.areaTerreno.toLocaleString("pt-BR")} m²` : "") +
  "." +
  (e.caracteristicas?.length ? ` Destaques: ${e.caracteristicas.join(", ").toLowerCase()}.` : "") +
  " Agende uma visita com a nossa equipe." +
  AVISO;

/** Acervo de demonstração, inspirado nos tipos e bairros que a Casa Nova anuncia hoje. */
export function imoveisDemonstracao(agora = new Date()): Imovel[] {
  return EXEMPLOS.map((e, n) => {
    const { seq, status, diasAtras, coord, ...dados } = e;
    const data = new Date(agora.getTime() - diasAtras * 86_400_000);
    const imovel: Imovel = {
      descricao: DESCRICAO(e),
      cidade: "Tangará da Serra",
      uf: "MT",
      quartos: 0,
      suites: 0,
      banheiros: 0,
      vagas: 0,
      caracteristicas: [],
      fotos: [],
      destaque: false,
      aceitaFinanciamento: false,
      aceitaPermuta: false,
      mcmv: false,
      ...dados,
      latitude: coord?.[0],
      longitude: coord?.[1],
      id: `00000000-0000-4000-9000-${String(n + 1).padStart(12, "0")}`,
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_CASA_NOVA,
      codigo: gerarCodigo(e.tipo, seq),
      slug: "",
      status: status ?? "publicado",
      visualizacoes: Math.round(20 + ((seq * 7) % 90)),
      criadoEm: data,
      atualizadoEm: data,
      publicadoEm: (status ?? "publicado") === "rascunho" ? null : data,
    };
    imovel.slug = gerarSlug(imovel);
    return imovel;
  });
}

/** UUID estável a partir do código, para os links e pedidos não mudarem a cada carga. */
function idDoCodigo(codigo: string): string {
  const h = createHash("sha256").update(`casanova:${codigo}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

/**
 * Acervo real da Casa Nova, coletado do site atual em 21/10/2026
 * (dados/casanova-acervo.json, gerado por scripts/gerar-acervo-casanova.ts).
 * As fotos continuam no armazenamento do fornecedor atual até a migração.
 */
export const ORIGEM_FOTOS_CASANOVA = "https://widesysw1255.s3.sa-east-1.amazonaws.com/images/widesys/produtos/";

/**
 * @param fotosBase Endereço das fotos já copiadas para o nosso armazenamento
 *   (ex.: https://storage.googleapis.com/meu-bucket/casanova/). Sem ele, usa o do fornecedor atual.
 */
export function acervoCasaNova(opcoes: { fotosBase?: string } = {}): Imovel[] {
  const base = opcoes.fotosBase ? opcoes.fotosBase.replace(/\/?$/, "/") : null;
  const arquivo = JSON.parse(readFileSync(new URL("../dados/casanova-acervo.json", import.meta.url), "utf8")) as {
    imoveis: ImovelConvertido[];
  };
  return arquivo.imoveis.map((i) => {
    const publicado = i.publicadoEm ? new Date(i.publicadoEm) : new Date("2026-10-21T12:00:00Z");
    const fotos = base
      ? i.dados.fotos.map((f) => ({ ...f, url: f.url.replace(ORIGEM_FOTOS_CASANOVA, base) }))
      : i.dados.fotos;
    const imovel: Imovel = {
      ...i.dados,
      fotos,
      id: idDoCodigo(i.codigo),
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_CASA_NOVA,
      codigo: i.codigo,
      slug: "",
      status: "publicado",
      visualizacoes: 0,
      criadoEm: publicado,
      atualizadoEm: publicado,
      publicadoEm: publicado,
    };
    imovel.slug = gerarSlug(imovel);
    return imovel;
  });
}

/** Arquivo histórico de observações externas. Nunca converte ofertas em imóveis do portfólio. */
export function ofertasMercado() {
  const arquivo = esquemaOfertasMercado.parse(
    JSON.parse(readFileSync(new URL("../dados/ofertas-mercado.json", import.meta.url), "utf8")),
  );
  if (arquivo.total !== arquivo.imoveis.length) throw new Error("Quantidade de ofertas divergente do arquivo.");
  const codigos = new Set(arquivo.imoveis.map((i) => i.codigo));
  const urls = new Set(arquivo.imoveis.map((i) => i.urlOrigem));
  if (codigos.size !== arquivo.total || urls.size !== arquivo.total) throw new Error("Oferta repetida no arquivo.");
  return arquivo;
}
const esquemaOfertasMercado = z.object({
  coletadoEm: z.string().datetime(),
  total: z.number().int().nonnegative(),
  imoveis: z.array(
    z.object({
      codigo: z.string().regex(/^MERC-[0-9]+$/),
      urlOrigem: z
        .string()
        .url()
        .refine((s) => {
          const u = new URL(s);
          return (
            u.protocol === "https:" &&
            u.hostname === "www.vivareal.com.br" &&
            !u.search &&
            !u.hash &&
            !u.username &&
            !u.password &&
            !u.port
          );
        }),
      dados: z.object({
        tipo: z.string(),
        titulo: z.string(),
        cidade: z.string(),
        uf: z.literal("MT"),
        precoVenda: z.number().positive(),
        areaUtil: z.number().positive(),
      }),
    }),
  ),
});
