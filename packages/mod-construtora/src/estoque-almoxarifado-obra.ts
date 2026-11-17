import { z } from "zod";

/**
 * Módulo de Gestão de Estoque e Almoxarifado de Canteiro por Obra
 * Casa Nova Engenharia & Construção
 *
 * Funcionalidades:
 * - Controle de saldo físico e reservado por canteiro de obras;
 * - Entrada automática via XML de NF-e aprovada na conferência 3-Way Match;
 * - Requisição de saída por etapa da EAP/tarefa do cronograma com identificação do mestre de obras;
 * - Ficha Kardex com saldo físico, saídas, entradas e custo médio ponderado;
 * - Ponto de ressuprimento (estoque mínimo) com alerta e solicitação automática de compra;
 * - Rastreabilidade de lotes com validade e certificados (cimento, concreto, aço).
 */

export const ItemEstoqueSchema = z.object({
  id: z.string(),
  obraId: z.string(),
  codigoMaterial: z.string(), // Código interno ou SINAPI
  descricao: z.string(),
  unidadeMedida: z.string(), // "SC" (saco 50kg), "M3", "KG", "UN", "BARRA"
  categoria: z.enum([
    "cimento_agregados",
    "aco_armacao",
    "alvenaria_tijolos",
    "hidraulica",
    "eletrica",
    "acabamentos",
    "epi_ferramentas",
  ]),
  saldoFisico: z.number().nonnegative(),
  saldoReservado: z.number().nonnegative().default(0),
  saldoDisponivel: z.number(), // saldoFisico - saldoReservado
  estoqueMinimo: z.number().nonnegative(),
  pontoRessuprimento: z.number().nonnegative(),
  custoMedioUnitario: z.number().nonnegative(),
  localizacaoFisicaAlmoxarifado: z.string().optional(), // Ex: "Galpão A - Prateleira 3"
  loteAtual: z.string().optional(),
  dataValidadeLote: z.string().optional(),
  requerInspecaoRecebimento: z.boolean().default(false),
});
export type ItemEstoque = z.infer<typeof ItemEstoqueSchema>;

export const MovimentoKardexSchema = z.object({
  id: z.string(),
  obraId: z.string(),
  materialId: z.string(),
  tipoMovimento: z.enum(["entrada_nfe", "saida_requisicao_eap", "devolucao_sobra", "ajuste_inventario"]),
  dataHora: z.string(),
  quantidade: z.number(),
  custoUnitario: z.number(),
  custoTotal: z.number(),
  saldoAposMovimento: z.number(),
  custoMedioAposMovimento: z.number(),
  documentoReferencia: z.string(), // Número da NF-e (44 dígitos) ou Número da Requisição
  responsavelNome: z.string(),
  etapaEapDestino: z.string().optional(),
  unidadeDestino: z.string().optional(), // Ex: "Casa 08"
});
export type MovimentoKardex = z.infer<typeof MovimentoKardexSchema>;

export const RequisicaoSaidaMaterialSchema = z.object({
  id: z.string(),
  numeroRequisicao: z.string(),
  obraId: z.string(),
  etapaEap: z.string(),
  unidadeObra: z.string(), // Ex: "Casa 05" ou "Bloco B - Pavimento 2"
  solicitanteNome: z.string(), // Ex: "Mestre de Obras Antônio"
  dataSolicitacao: z.string(),
  itens: z.array(
    z.object({
      materialId: z.string(),
      quantidadeSolicitada: z.number().positive(),
      quantidadeEntregue: z.number().nonnegative(),
    }),
  ),
  status: z.enum(["pendente", "atendida_parcial", "atendida_total", "cancelada"]),
});
export type RequisicaoSaidaMaterial = z.infer<typeof RequisicaoSaidaMaterialSchema>;

export interface AlertaRessuprimento {
  materialId: string;
  codigoMaterial: string;
  descricao: string;
  obraId: string;
  saldoDisponivel: number;
  estoqueMinimo: number;
  pontoRessuprimento: number;
  quantidadeSugeridaCompra: number;
  urgencia: "baixa" | "media" | "alta" | "critica_paralisa_obra";
}

/**
 * Registra a entrada de materiais vinda de NF-e aprovada
 */
export function processarEntradaNfeAlmoxarifado(params: {
  itemAtual: ItemEstoque;
  quantidadeRecebida: number;
  custoUnitarioNfe: number;
  chaveNfe: string;
  responsavelNome: string;
  lote?: string;
  dataValidade?: string;
}): { itemAtualizado: ItemEstoque; movimento: MovimentoKardex } {
  const qtdAnterior = params.itemAtual.saldoFisico;
  const custoTotalAnterior = qtdAnterior * params.itemAtual.custoMedioUnitario;

  const novaQtd = qtdAnterior + params.quantidadeRecebida;
  const novoCustoTotal = custoTotalAnterior + params.quantidadeRecebida * params.custoUnitarioNfe;
  const novoCustoMedio = novaQtd > 0 ? Number((novoCustoTotal / novaQtd).toFixed(4)) : params.custoUnitarioNfe;

  const itemAtualizado: ItemEstoque = {
    ...params.itemAtual,
    saldoFisico: novaQtd,
    saldoDisponivel: novaQtd - params.itemAtual.saldoReservado,
    custoMedioUnitario: novoCustoMedio,
    loteAtual: params.lote ?? params.itemAtual.loteAtual,
    dataValidadeLote: params.dataValidade ?? params.itemAtual.dataValidadeLote,
  };

  const movimento: MovimentoKardex = {
    id: `kdx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    obraId: params.itemAtual.obraId,
    materialId: params.itemAtual.id,
    tipoMovimento: "entrada_nfe",
    dataHora: new Date().toISOString(),
    quantidade: params.quantidadeRecebida,
    custoUnitario: params.custoUnitarioNfe,
    custoTotal: Number((params.quantidadeRecebida * params.custoUnitarioNfe).toFixed(2)),
    saldoAposMovimento: novaQtd,
    custoMedioAposMovimento: novoCustoMedio,
    documentoReferencia: params.chaveNfe,
    responsavelNome: params.responsavelNome,
  };

  return { itemAtualizado, movimento };
}

/**
 * Processa a requisição de saída de material para frente de serviço no canteiro
 */
export function processarSaidaMaterialAlmoxarifado(params: {
  itemAtual: ItemEstoque;
  quantidadeRetirada: number;
  numeroRequisicao: string;
  etapaEap: string;
  unidadeObra: string;
  mestreObrasNome: string;
}): { itemAtualizado: ItemEstoque; movimento: MovimentoKardex } {
  if (params.quantidadeRetirada > params.itemAtual.saldoDisponivel) {
    throw new Error(
      `Saldo insuficiente para '${params.itemAtual.descricao}'. Solicitado: ${params.quantidadeRetirada}, Disponível: ${params.itemAtual.saldoDisponivel} ${params.itemAtual.unidadeMedida}.`,
    );
  }

  const novaQtd = params.itemAtual.saldoFisico - params.quantidadeRetirada;
  const itemAtualizado: ItemEstoque = {
    ...params.itemAtual,
    saldoFisico: novaQtd,
    saldoDisponivel: novaQtd - params.itemAtual.saldoReservado,
  };

  const movimento: MovimentoKardex = {
    id: `kdx-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    obraId: params.itemAtual.obraId,
    materialId: params.itemAtual.id,
    tipoMovimento: "saida_requisicao_eap",
    dataHora: new Date().toISOString(),
    quantidade: -params.quantidadeRetirada,
    custoUnitario: params.itemAtual.custoMedioUnitario,
    custoTotal: -Number((params.quantidadeRetirada * params.itemAtual.custoMedioUnitario).toFixed(2)),
    saldoAposMovimento: novaQtd,
    custoMedioAposMovimento: params.itemAtual.custoMedioUnitario,
    documentoReferencia: params.numeroRequisicao,
    responsavelNome: params.mestreObrasNome,
    etapaEapDestino: params.etapaEap,
    unidadeDestino: params.unidadeObra,
  };

  return { itemAtualizado, movimento };
}

/**
 * Varre os itens de estoque e gera alertas de ponto de ressuprimento
 */
export function verificarAlertasRessuprimento(itens: ItemEstoque[]): AlertaRessuprimento[] {
  const alertas: AlertaRessuprimento[] = [];

  for (const item of itens) {
    if (item.saldoDisponivel <= item.pontoRessuprimento) {
      let urgencia: AlertaRessuprimento["urgencia"] = "baixa";
      if (item.saldoDisponivel <= 0) {
        urgencia = "critica_paralisa_obra";
      } else if (item.saldoDisponivel <= item.estoqueMinimo) {
        urgencia = "alta";
      } else {
        urgencia = "media";
      }

      // Sugestão de lote econômico de compra: trazer de volta a 2x o estoque mínimo
      const quantidadeSugerida = Math.max(10, item.estoqueMinimo * 2 - item.saldoDisponivel);

      alertas.push({
        materialId: item.id,
        codigoMaterial: item.codigoMaterial,
        descricao: item.descricao,
        obraId: item.obraId,
        saldoDisponivel: item.saldoDisponivel,
        estoqueMinimo: item.estoqueMinimo,
        pontoRessuprimento: item.pontoRessuprimento,
        quantidadeSugeridaCompra: quantidadeSugerida,
        urgencia,
      });
    }
  }

  return alertas;
}
