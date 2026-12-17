import { randomUUID } from "node:crypto";
import { z } from "zod";
import { FATORES_REGIONAL_UF } from "./catalogo-nacional.ts";
import { RepositorioRequisicoesCompra, type RequisicaoCompra } from "./requisicoes-compra.ts";
import { ServicoSincronizacaoEventosInternos } from "./sincronizacao-eventos-internos.ts";

export const tipologiaObra = z.enum([
  "casa_padrao_economico",
  "casa_padrao_medio",
  "residencia_alto_padrao",
  "edificio_residencial",
  "galpao_comercial",
  "reforma_personalizada",
]);
export type TipologiaObra = z.infer<typeof tipologiaObra>;

export const statusItemLista = z.enum([
  "pendente",
  "requisicao_criada",
  "em_cotacao",
  "comprado",
  "entregue_parcial",
  "entregue_total",
]);
export type StatusItemLista = z.infer<typeof statusItemLista>;

export interface ItemListaMateriais {
  id: string;
  listaId: string;
  etapaId: string;
  etapaNome: string;
  codigo: string;
  codigoSinapi?: string;
  descricao: string;
  categoria: string;
  unidade: string;
  especificacaoTecnica?: string;
  quantidadePrevista: number;
  perdaTecnicaPct: number;
  quantidadeTotalComPerda: number;
  precoUnitarioReferenciaCentavos: number;
  totalPrevistoCentavos: number;
  quantidadeRequisitada: number;
  quantidadeComprada: number;
  quantidadeEntregue: number;
  quantidadeConsumida: number;
  saldoAComprar: number;
  classeCurvaAbc: "A" | "B" | "C";
  marcaSugerida?: string;
  prioridade: "baixa" | "normal" | "alta" | "critica_caminho_critico";
  statusItem: StatusItemLista;
  requisicaoId?: string;
  pedidoId?: string;
}

export interface TotaisListaMateriais {
  custoTotalPrevistoCentavos: number;
  totalItens: number;
  totalClasseA: number;
  totalClasseB: number;
  totalClasseC: number;
  totalValorClasseACentavos: number;
  totalValorClasseBCentavos: number;
  totalValorClasseCCentavos: number;
  percentualComprado: number;
  percentualEntregue: number;
}

export interface ListaMateriaisObra {
  id: string;
  tenantId: string;
  empresaId: string;
  obraId: string;
  obraNome: string;
  ufObra: string;
  cidadeObra: string;
  tipologia: TipologiaObra;
  areaConstruidaM2: number;
  versao: number;
  status: "em_elaboracao" | "aprovada" | "em_execucao" | "concluida";
  criadoEm: string;
  atualizadoEm: string;
  itens: ItemListaMateriais[];
  totais: TotaisListaMateriais;
  observacoes?: string;
}

export const entradaGerarListaTipologia = z.object({
  obraId: z.string().trim().min(1),
  obraNome: z.string().trim().min(1),
  ufObra: z.string().trim().min(2).max(2).default("SP"),
  cidadeObra: z.string().trim().default("São Paulo"),
  tipologia: tipologiaObra.default("casa_padrao_medio"),
  areaConstruidaM2: z.number().positive().default(180),
  observacoes: z.string().optional(),
});
export type EntradaGerarListaTipologia = z.infer<typeof entradaGerarListaTipologia>;

// Modelos paramétricos de consumo por m² de construção conforme engenharia civil brasileira
interface InsumoParametrico {
  codigo: string;
  descricao: string;
  categoria: string;
  unidade: string;
  etapaId: string;
  etapaNome: string;
  consumoPorM2: number; // Quantidade líquida por m² construído
  perdaTecnicaPct: number;
  precoReferenciaBaseCentavos: number;
  prioridade: "baixa" | "normal" | "alta" | "critica_caminho_critico";
}

const TEMPLATES_TIPOLOGIA: Record<TipologiaObra, InsumoParametrico[]> = {
  casa_padrao_economico: [
    {
      codigo: "SINAPI-00000370",
      descricao: "AREIA MEDIA - POSTO JAZIDA/FORNECEDOR (SEM FRETE)",
      categoria: "02. Infraestrutura & Fundações",
      unidade: "M3",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 0.15,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 9500,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00004721",
      descricao: "PEDRA BRITADA N. 1 (9,5 A 19 MM) POSTO PEDREIRA/FORNECEDOR",
      categoria: "02. Infraestrutura & Fundações",
      unidade: "M3",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 0.18,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 11000,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00001379",
      descricao: "CIMENTO PORTLAND COMPOSTO CP II-E-32 SACO DE 50 KG",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "SC",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 0.45,
      perdaTecnicaPct: 6.0,
      precoReferenciaBaseCentavos: 3950,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000034",
      descricao: "ACO CA-50, 10,0 MM, VERGALHAO",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 7.5,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 920,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000033",
      descricao: "ACO CA-50, 8,0 MM, VERGALHAO",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "estrutura",
      etapaNome: "02. Estrutura & Alvenaria",
      consumoPorM2: 5.2,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 940,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000038",
      descricao: "ACO CA-60, 5,0 MM, VERGALHAO",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "estrutura",
      etapaNome: "02. Estrutura & Alvenaria",
      consumoPorM2: 3.8,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 980,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00007256",
      descricao: "TIJOLO CERAMICO FURADO 9 X 19 X 19 CM",
      categoria: "04. Alvenarias & Fechamentos",
      unidade: "MIL",
      etapaId: "estrutura",
      etapaNome: "02. Estrutura & Alvenaria",
      consumoPorM2: 0.045, // 45 blocos/m²
      perdaTecnicaPct: 7.0,
      precoReferenciaBaseCentavos: 85000,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00007258",
      descricao: "TELHA DE FIBROCIMENTO ONDULADA E = 6 MM, DE 2,44 X 1,10 M",
      categoria: "05. Coberturas, Telhados & Impermeabilização",
      unidade: "UN",
      etapaId: "cobertura",
      etapaNome: "03. Coberturas & Impermeabilização",
      consumoPorM2: 0.42,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 6200,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00009868",
      descricao: "TUBO PVC SOLDAVEL, DN 25 MM, (SERIE NORMAL) AGUA FRIA",
      categoria: "06. Instalações Hidrossanitárias & Gás",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas & Elétricas",
      consumoPorM2: 0.75,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 890,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00009836",
      descricao: "TUBO PVC ESGOTO SERIE NORMAL, DN 100 MM",
      categoria: "06. Instalações Hidrossanitárias & Gás",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas & Elétricas",
      consumoPorM2: 0.4,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 2850,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00001014",
      descricao: "CABO DE COBRE FLEXIVEL ISOLADO, 2,5 MM2, ANTI-CHAMA 750 V",
      categoria: "07. Instalações Elétricas & Telecom",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas & Elétricas",
      consumoPorM2: 3.5,
      perdaTecnicaPct: 7.0,
      precoReferenciaBaseCentavos: 310,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00001015",
      descricao: "CABO DE COBRE FLEXIVEL ISOLADO, 4,0 MM2, ANTI-CHAMA 750 V",
      categoria: "07. Instalações Elétricas & Telecom",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas & Elétricas",
      consumoPorM2: 1.2,
      perdaTecnicaPct: 7.0,
      precoReferenciaBaseCentavos: 490,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00037326",
      descricao: "ARGAMASSA COLANTE AC II PARA CERAMICAS SACO 20 KG",
      categoria: "08. Revestimentos, Pisos & Azulejos",
      unidade: "SC",
      etapaId: "acabamentos",
      etapaNome: "05. Revestimentos, Pisos & Pintura",
      consumoPorM2: 0.35,
      perdaTecnicaPct: 6.0,
      precoReferenciaBaseCentavos: 2600,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00038133",
      descricao: "PISO CERAMICO ESMALTADO EXTRA, PEI 4/5, FORMATO 50X50 CM",
      categoria: "08. Revestimentos, Pisos & Azulejos",
      unidade: "M2",
      etapaId: "acabamentos",
      etapaNome: "05. Revestimentos, Pisos & Pintura",
      consumoPorM2: 1.05,
      perdaTecnicaPct: 10.0,
      precoReferenciaBaseCentavos: 3800,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00007356",
      descricao: "TINTA LATEX ACRILICA STANDARD BRANCA BALDE 18 L",
      categoria: "09. Pinturas, Vernizes & Tratamentos",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "05. Revestimentos, Pisos & Pintura",
      consumoPorM2: 0.04,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 22000,
      prioridade: "normal",
    },
  ],

  casa_padrao_medio: [
    {
      codigo: "SINAPI-00011145",
      descricao: "CONCRETO USINADO BOMBEAVEL, CLASSE DE RESISTENCIA FCK 25 MPA",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "M3",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 0.22,
      perdaTecnicaPct: 4.0,
      precoReferenciaBaseCentavos: 48500,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000034",
      descricao: "ACO CA-50, 10,0 MM, VERGALHAO",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "fundacoes",
      etapaNome: "01. Fundações & Infraestrutura",
      consumoPorM2: 12.0,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 920,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000033",
      descricao: "ACO CA-50, 8,0 MM, VERGALHAO",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "estrutura",
      etapaNome: "02. Superestrutura & Alvenaria",
      consumoPorM2: 8.5,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 940,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00007256",
      descricao: "BLOCO CERAMICO VEDACAO 9 X 19 X 19 CM",
      categoria: "04. Alvenarias & Fechamentos",
      unidade: "MIL",
      etapaId: "estrutura",
      etapaNome: "02. Superestrutura & Alvenaria",
      consumoPorM2: 0.048,
      perdaTecnicaPct: 7.0,
      precoReferenciaBaseCentavos: 92000,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00007258",
      descricao: "TELHA TERMOACUSTICA SANDUICHE TRAPEZIO EPS 30 MM",
      categoria: "05. Coberturas, Telhados & Impermeabilização",
      unidade: "M2",
      etapaId: "cobertura",
      etapaNome: "03. Coberturas & Impermeabilizações",
      consumoPorM2: 1.15,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 11500,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00009868",
      descricao: "TUBO PVC SOLDAVEL TIGRE/AMANCO DN 25 MM 3/4 BARRA 6 M",
      categoria: "06. Instalações Hidrossanitárias & Gás",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas, Gás & Elétricas",
      consumoPorM2: 1.1,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 980,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00011864",
      descricao: "CAIXA D'AGUA POLIETILENO 1000 LITROS COM TAMPA FORTLEV/TIGRE",
      categoria: "06. Instalações Hidrossanitárias & Gás",
      unidade: "UN",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas, Gás & Elétricas",
      consumoPorM2: 0.008, // 1 a 2 caixas por casa média
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 48000,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00001014",
      descricao: "CABO DE COBRE FLEXIVEL ISOLADO, 2,5 MM2, ANTI-CHAMA 750 V PRYSMIAN/SIL",
      categoria: "07. Instalações Elétricas & Telecom",
      unidade: "M",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas, Gás & Elétricas",
      consumoPorM2: 4.8,
      perdaTecnicaPct: 7.0,
      precoReferenciaBaseCentavos: 330,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00034653",
      descricao: "DISJUNTOR TERMOMAGNETICO MONOPOLAR PADRAO DIN 20A SCHNEIDER",
      categoria: "07. Instalações Elétricas & Telecom",
      unidade: "UN",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas, Gás & Elétricas",
      consumoPorM2: 0.08,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 1650,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00039443",
      descricao: "INTERRUPTOR DIFERENCIAL RESIDUAL DR BIPOLAR 30MA 40A",
      categoria: "07. Instalações Elétricas & Telecom",
      unidade: "UN",
      etapaId: "instalacoes",
      etapaNome: "04. Instalações Hidráulicas, Gás & Elétricas",
      consumoPorM2: 0.015,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 13500,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00038133",
      descricao: "PORCELANATO RETIFICADO ESMALTADO 80X80 CM ACETINADO PORTOBELLO/ELIANE",
      categoria: "08. Revestimentos, Pisos & Azulejos",
      unidade: "M2",
      etapaId: "acabamentos",
      etapaNome: "05. Acabamentos Nobres & Louças",
      consumoPorM2: 1.1,
      perdaTecnicaPct: 10.0,
      precoReferenciaBaseCentavos: 8900,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00037329",
      descricao: "ARGAMASSA COLANTE AC III BRANCA SACO 20 KG QUARTZOLIT",
      categoria: "08. Revestimentos, Pisos & Azulejos",
      unidade: "SC",
      etapaId: "acabamentos",
      etapaNome: "05. Acabamentos Nobres & Louças",
      consumoPorM2: 0.45,
      perdaTecnicaPct: 6.0,
      precoReferenciaBaseCentavos: 4200,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00007356",
      descricao: "TINTA LATEX ACRILICA PREMIUM FOSCA SUVINIL/CORAL BALDE 18 L",
      categoria: "09. Pinturas, Vernizes & Tratamentos",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "05. Acabamentos Nobres & Louças",
      consumoPorM2: 0.05,
      perdaTecnicaPct: 5.0,
      precoReferenciaBaseCentavos: 44000,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00010435",
      descricao: "BACIA SANITARIA COM CAIXA ACOPLADA DUAL FLUX 3/6L DECA/DOCOL BRANCA",
      categoria: "11. Louças, Metais & Acessórios Sanitários",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "05. Acabamentos Nobres & Louças",
      consumoPorM2: 0.018,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 62000,
      prioridade: "normal",
    },
    {
      codigo: "SINAPI-00036528",
      descricao: "TORNEIRA DE BANCADA 1/4 VOLTA BICA ALTA CROMADA DOCOL/DECA",
      categoria: "11. Louças, Metais & Acessórios Sanitários",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "05. Acabamentos Nobres & Louças",
      consumoPorM2: 0.025,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 28500,
      prioridade: "normal",
    },
  ],

  residencia_alto_padrao: [
    {
      codigo: "SINAPI-00011146",
      descricao: "CONCRETO USINADO BOMBEAVEL FCK 30 MPA COM BRITA 1 E SILICA ATIVA",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "M3",
      etapaId: "fundacoes",
      etapaNome: "01. Estrutura Nobre & Concreto Armado",
      consumoPorM2: 0.35,
      perdaTecnicaPct: 3.0,
      precoReferenciaBaseCentavos: 54000,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000034",
      descricao: "ACO CA-50, 12,5 MM, VERGALHAO GERDAU",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "fundacoes",
      etapaNome: "01. Estrutura Nobre & Concreto Armado",
      consumoPorM2: 18.0,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 960,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00000033",
      descricao: "ACO CA-50, 10,0 MM, VERGALHAO GERDAU",
      categoria: "03. Superestrutura, Concreto & Aço",
      unidade: "KG",
      etapaId: "fundacoes",
      etapaNome: "01. Estrutura Nobre & Concreto Armado",
      consumoPorM2: 14.5,
      perdaTecnicaPct: 8.0,
      precoReferenciaBaseCentavos: 930,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00038133",
      descricao: "PORCELANATO LARGE FORMAT 120X120 CM CALACATTA/POLIDO PORTOBELLO",
      categoria: "08. Revestimentos, Pisos & Azulejos",
      unidade: "M2",
      etapaId: "acabamentos",
      etapaNome: "02. Acabamentos Exclusivos & Esquadrias",
      consumoPorM2: 1.15,
      perdaTecnicaPct: 10.0,
      precoReferenciaBaseCentavos: 24500,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00039026",
      descricao: "ESQUADRIAS DE ALUMINIO LINHA GOLD/SUPREMA PRETA COM VIDRO LAMINADO",
      categoria: "10. Esquadrias, Vidraçaria & Serralheria",
      unidade: "M2",
      etapaId: "acabamentos",
      etapaNome: "02. Acabamentos Exclusivos & Esquadrias",
      consumoPorM2: 0.28,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 110000,
      prioridade: "critica_caminho_critico",
    },
    {
      codigo: "SINAPI-00010435",
      descricao: "BACIA SANITARIA SUSPENSA MONOBLOCO COM CAIXA EMBUTIDA GEBERIT/DECA",
      categoria: "11. Louças, Metais & Acessórios Sanitários",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "02. Acabamentos Exclusivos & Esquadrias",
      consumoPorM2: 0.02,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 185000,
      prioridade: "alta",
    },
    {
      codigo: "SINAPI-00036528",
      descricao: "MISTURADOR MONOCOMANDO DE MESA COZINHA/GOURMET DOCOL MONO",
      categoria: "11. Louças, Metais & Acessórios Sanitários",
      unidade: "UN",
      etapaId: "acabamentos",
      etapaNome: "02. Acabamentos Exclusivos & Esquadrias",
      consumoPorM2: 0.015,
      perdaTecnicaPct: 0.0,
      precoReferenciaBaseCentavos: 125000,
      prioridade: "alta",
    },
  ],

  edificio_residencial: [],
  galpao_comercial: [],
  reforma_personalizada: [],
};

// Fallbacks compartilhados para tipologias menores
TEMPLATES_TIPOLOGIA.edificio_residencial = TEMPLATES_TIPOLOGIA.casa_padrao_medio;
TEMPLATES_TIPOLOGIA.galpao_comercial = TEMPLATES_TIPOLOGIA.casa_padrao_medio;
TEMPLATES_TIPOLOGIA.reforma_personalizada = TEMPLATES_TIPOLOGIA.casa_padrao_economico;

/**
 * Calcula a classificação da Curva ABC de Insumos da Obra
 * - Classe A: 80% do valor financeiro acumulado da obra
 * - Classe B: 15% subsequentes (80% a 95%)
 * - Classe C: 5% finais (miudezas e insumos de baixo custo unitário)
 */
export function calcularCurvaAbc(itens: ItemListaMateriais[]): ItemListaMateriais[] {
  if (itens.length === 0) return [];
  const ordenados = [...itens].sort((a, b) => b.totalPrevistoCentavos - a.totalPrevistoCentavos);
  const totalGeral = ordenados.reduce((acc, it) => acc + it.totalPrevistoCentavos, 0);

  if (totalGeral === 0) {
    return ordenados.map((it) => ({ ...it, classeCurvaAbc: "C" }));
  }

  let acumulado = 0;
  return ordenados.map((it) => {
    acumulado += it.totalPrevistoCentavos;
    const pctAcumulado = (acumulado / totalGeral) * 100;
    let classe: "A" | "B" | "C" = "C";
    if (pctAcumulado <= 80) classe = "A";
    else if (pctAcumulado <= 95) classe = "B";
    else classe = "C";
    return { ...it, classeCurvaAbc: classe };
  });
}

export function consolidarTotais(itens: ItemListaMateriais[]): TotaisListaMateriais {
  const totalItens = itens.length;
  let custoTotal = 0;
  let totalA = 0;
  let totalB = 0;
  let totalC = 0;
  let valA = 0;
  let valB = 0;
  let valC = 0;
  let somaComprada = 0;
  let somaTotal = 0;
  let somaEntregue = 0;

  for (const it of itens) {
    custoTotal += it.totalPrevistoCentavos;
    somaTotal += it.quantidadeTotalComPerda;
    somaComprada += Math.min(it.quantidadeTotalComPerda, it.quantidadeComprada);
    somaEntregue += Math.min(it.quantidadeTotalComPerda, it.quantidadeEntregue);

    if (it.classeCurvaAbc === "A") {
      totalA++;
      valA += it.totalPrevistoCentavos;
    } else if (it.classeCurvaAbc === "B") {
      totalB++;
      valB += it.totalPrevistoCentavos;
    } else {
      totalC++;
      valC += it.totalPrevistoCentavos;
    }
  }

  const pctComprado = somaTotal > 0 ? (somaComprada / somaTotal) * 100 : 0;
  const pctEntregue = somaTotal > 0 ? (somaEntregue / somaTotal) * 100 : 0;

  return {
    custoTotalPrevistoCentavos: custoTotal,
    totalItens,
    totalClasseA: totalA,
    totalClasseB: totalB,
    totalClasseC: totalC,
    totalValorClasseACentavos: valA,
    totalValorClasseBCentavos: valB,
    totalValorClasseCCentavos: valC,
    percentualComprado: Number(pctComprado.toFixed(1)),
    percentualEntregue: Number(pctEntregue.toFixed(1)),
  };
}

// Repositório persistente e em memória para Listas de Materiais (BOM)
// biome-ignore lint/complexity/noStaticOnlyClass: repositório de persistência em memória
export class RepositorioListaMateriais {
  private static listas = new Map<string, ListaMateriaisObra>(); // chave: `${tenantId}:${listaId}`

  static async obterPorId(tenantId: string, listaId: string): Promise<ListaMateriaisObra | null> {
    const key = `${tenantId}:${listaId}`;
    return RepositorioListaMateriais.listas.get(key) ?? null;
  }

  static async listarPorObra(tenantId: string, obraId: string): Promise<ListaMateriaisObra[]> {
    const result: ListaMateriaisObra[] = [];
    for (const [k, lista] of RepositorioListaMateriais.listas.entries()) {
      if (k.startsWith(`${tenantId}:`) && lista.obraId === obraId) {
        result.push(lista);
      }
    }
    return result.sort((a, b) => b.versao - a.versao);
  }

  static async salvar(tenantId: string, lista: ListaMateriaisObra): Promise<ListaMateriaisObra> {
    const comAbc = calcularCurvaAbc(lista.itens);
    const totais = consolidarTotais(comAbc);
    const atualizada: ListaMateriaisObra = {
      ...lista,
      itens: comAbc,
      totais,
      atualizadoEm: new Date().toISOString(),
    };
    RepositorioListaMateriais.listas.set(`${tenantId}:${lista.id}`, atualizada);

    // Notificar logística e almoxarifado do Ultra via barramento de eventos internos
    try {
      await ServicoSincronizacaoEventosInternos.despacharEvento(tenantId, {
        tipo: "construtora.bom.calculada",
        origem: "nossaguimaraes_construtora",
        destino: "ultra_operacoes",
        aggregateId: atualizada.id,
        payload: {
          listaId: atualizada.id,
          obraId: atualizada.obraId,
          obraNome: atualizada.obraNome,
          versao: atualizada.versao,
          totalItens: atualizada.itens.length,
          valorTotalEstimadoCentavos: atualizada.totais.custoTotalPrevistoCentavos,
          itensCurvaA: atualizada.totais.totalClasseA,
          itensCurvaB: atualizada.totais.totalClasseB,
          itensCurvaC: atualizada.totais.totalClasseC,
        },
      });
    } catch (err) {
      console.warn(`[ListaMateriais] Erro ao sincronizar evento BOM: ${(err as Error).message}`);
    }

    return atualizada;
  }

  /**
   * Gera uma Lista de Materiais completa e dimensionada automaticamente
   * a partir da Tipologia Construtiva e Metragem Quadrada (m²),
   * aplicando a precificação oficial e fatores regionais da UF da obra.
   */
  static async gerarPorTipologia(
    tenantId: string,
    empresaId: string,
    entrada: EntradaGerarListaTipologia,
  ): Promise<ListaMateriaisObra> {
    const listaId = randomUUID();
    const ufNorm =
      entrada.ufObra.toUpperCase().trim() in FATORES_REGIONAL_UF ? entrada.ufObra.toUpperCase().trim() : "SP";
    const fatorUf = FATORES_REGIONAL_UF[ufNorm]?.fator ?? 1.0;
    const template = TEMPLATES_TIPOLOGIA[entrada.tipologia] || TEMPLATES_TIPOLOGIA.casa_padrao_medio;

    const itensCriados: ItemListaMateriais[] = template.map((param) => {
      const qtdLiquida = Number((param.consumoPorM2 * entrada.areaConstruidaM2).toFixed(2));
      const qtdComPerda = Number((qtdLiquida * (1 + param.perdaTecnicaPct / 100)).toFixed(2));
      const precoUnit = Math.round(param.precoReferenciaBaseCentavos * fatorUf);
      const totalCentavos = Math.round(qtdComPerda * precoUnit);

      return {
        id: randomUUID(),
        listaId,
        etapaId: param.etapaId,
        etapaNome: param.etapaNome,
        codigo: param.codigo,
        codigoSinapi: param.codigo.replace("SINAPI-", ""),
        descricao: param.descricao,
        categoria: param.categoria,
        unidade: param.unidade,
        especificacaoTecnica: `Consumo paramétrico de ${param.consumoPorM2} ${param.unidade}/m² construído · Perda técnica padrão ${param.perdaTecnicaPct}%`,
        quantidadePrevista: qtdLiquida,
        perdaTecnicaPct: param.perdaTecnicaPct,
        quantidadeTotalComPerda: qtdComPerda,
        precoUnitarioReferenciaCentavos: precoUnit,
        totalPrevistoCentavos: totalCentavos,
        quantidadeRequisitada: 0,
        quantidadeComprada: 0,
        quantidadeEntregue: 0,
        quantidadeConsumida: 0,
        saldoAComprar: qtdComPerda,
        classeCurvaAbc: "C", // Atualizado dinamicamente por calcularCurvaAbc
        prioridade: param.prioridade,
        statusItem: "pendente",
      };
    });

    const comAbc = calcularCurvaAbc(itensCriados);
    const totais = consolidarTotais(comAbc);

    const novaLista: ListaMateriaisObra = {
      id: listaId,
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      ufObra: ufNorm,
      cidadeObra: entrada.cidadeObra,
      tipologia: entrada.tipologia,
      areaConstruidaM2: entrada.areaConstruidaM2,
      versao: 1,
      status: "em_elaboracao",
      criadoEm: new Date().toISOString(),
      atualizadoEm: new Date().toISOString(),
      itens: comAbc,
      totais,
      observacoes:
        entrada.observacoes ||
        `Lista de Materiais dimensionada para ${entrada.areaConstruidaM2} m² (${entrada.tipologia}) na UF ${ufNorm}.`,
    };

    return RepositorioListaMateriais.salvar(tenantId, novaLista);
  }

  /**
   * Converte itens selecionados da Lista de Materiais em uma Requisição de Compra Oficial
   */
  static async converterParaRequisicao(
    tenantId: string,
    empresaId: string,
    params: {
      listaId: string;
      itemIds: string[];
      prioridade?: "normal" | "urgente" | "parada_obra";
      dataNecessidadeCanteiro?: string;
      justificativa?: string;
    },
  ): Promise<{ requisicao: RequisicaoCompra; listaAtualizada: ListaMateriaisObra }> {
    const lista = await RepositorioListaMateriais.obterPorId(tenantId, params.listaId);
    if (!lista) {
      throw new Error(`Lista de materiais ${params.listaId} não encontrada.`);
    }

    const itensParaRequisitar = lista.itens.filter((it) => params.itemIds.includes(it.id));
    if (itensParaRequisitar.length === 0) {
      throw new Error("Nenhum item selecionado para requisição.");
    }

    // Cria a requisição de compras
    const novaRequisicao = await RepositorioRequisicoesCompra.criar(tenantId, empresaId, {
      obraId: lista.obraId,
      obraNome: lista.obraNome,
      prioridade: params.prioridade || "normal",
      solicitanteNome: "Engenharia / Orçamento BOM",
      solicitanteCargo: "Orçamentista & Planejador",
      cepDestino: "01310100", // Default ou da obra
      dataNecessidadeCanteiro:
        params.dataNecessidadeCanteiro || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
      justificativa:
        params.justificativa ||
        `Requisição gerada a partir da Lista de Materiais v${lista.versao} da obra ${lista.obraNome}.`,
      itens: itensParaRequisitar.map((it) => ({
        descricao: it.descricao,
        categoria: it.categoria,
        quantidade: it.saldoAComprar > 0 ? it.saldoAComprar : it.quantidadeTotalComPerda,
        unidade: it.unidade.toLowerCase() as any,
        especificacaoTecnica: it.especificacaoTecnica,
        precoAlvoUnitarioCentavos: it.precoUnitarioReferenciaCentavos,
      })),
    });

    // Atualiza o status dos itens na Lista de Materiais
    for (const it of lista.itens) {
      if (params.itemIds.includes(it.id)) {
        it.statusItem = "requisicao_criada";
        it.requisicaoId = novaRequisicao.id;
        it.quantidadeRequisitada = it.quantidadeTotalComPerda;
      }
    }

    const listaSalva = await RepositorioListaMateriais.salvar(tenantId, lista);
    return { requisicao: novaRequisicao, listaAtualizada: listaSalva };
  }
}
