import { z } from "zod";

/**
 * Módulo de IA de Atendimento Especialista em Lançamentos Imobiliários (Corretor Digital)
 * Guimarães Engenharia & Construção
 *
 * Funcionalidades:
 * - Catálogo completo de empreendimentos (fotos, plantas, memorial descritivo, localização);
 * - Consulta em tempo real ao espelho de vendas (unidades disponíveis, reservadas, vendidas);
 * - Motor de conversação estruturado para responder dúvidas técnicas e comerciais;
 * - Simulação instantânea de fluxo de pagamento na planta (sinal, mensais de obra, balões e chaves);
 * - Geração de proposta comercial oficial personalizada pronta para envio por WhatsApp ou e-mail.
 */

export const UnidadeEspelhoVendasSchema = z.object({
  id: z.string(),
  numeroUnidade: z.string(), // "Casa 08", "Apt 402 Torre A"
  empreendimentoId: z.string(),
  tipologia: z.string(), // "3 quartos com suíte (88m²)"
  areaPrivativaM2: z.number().positive(),
  vagasGaragem: z.number().int().nonnegative(),
  posicaoSolar: z.enum(["sol_da_manha", "sol_da_tarde"]),
  valorTabelaCentavos: z.number().positive(),
  status: z.enum(["disponivel", "reservada", "vendida", "bloqueada_diretoria"]),
});
export type UnidadeEspelhoVendas = z.infer<typeof UnidadeEspelhoVendasSchema>;

export const EmpreendimentoLancamentoSchema = z.object({
  id: z.string(),
  nome: z.string(), // Ex: "Residencial Morada do Sol"
  bairroCidade: z.string(), // "Jardim Europa, Tangará da Serra/MT"
  estagioObra: z.enum(["breve_lancamento", "lancamento", "em_obras", "pronto_para_morar"]),
  dataPrevisaoEntrega: z.string(), // AAAA-MM
  registroIncorporacaoArt: z.string(), // Ex: "R.I. R-04/18.924 - 1º Ofício Tangará da Serra"
  descricaoComercial: z.string(),
  diferenciais: z.array(z.string()),
  unidades: z.array(UnidadeEspelhoVendasSchema),
});
export type EmpreendimentoLancamento = z.infer<typeof EmpreendimentoLancamentoSchema>;

export interface RespostaAtendimentoIa {
  textoResposta: string;
  unidadesSugeridas: UnidadeEspelhoVendas[];
  simulacaoPagamento?: {
    unidadeSelecionada: string;
    valorTotalCentavos: number;
    sinalCentavos: number;
    parcelasMensaisCentavos: number;
    quantidadeMensais: number;
    saldoChavesFinanciamentoCentavos: number;
  };
  linkMemorialDescritivoPdf: string;
  propostaWhatsTextoPronto?: string;
}

/**
 * Motor da IA de Atendimento para Lançamentos da Construtora
 */
export function responderAtendimentoLancamentoIa(params: {
  mensagemCliente: string;
  empreendimento: EmpreendimentoLancamento;
  clienteNome?: string;
}): RespostaAtendimentoIa {
  const msg = params.mensagemCliente.toLowerCase();
  const nomeCliente = params.clienteNome || "Cliente";
  const disponiveis = params.empreendimento.unidades.filter((u) => u.status === "disponivel");

  let textoResposta = "";
  let unidadesSugeridas: UnidadeEspelhoVendas[] = [];
  let simulacao: RespostaAtendimentoIa["simulacaoPagamento"] | undefined;

  // 1. Pergunta sobre valores / preços / simulação
  if (
    msg.includes("preço") ||
    msg.includes("valor") ||
    msg.includes("quanto custa") ||
    msg.includes("simula") ||
    msg.includes("parcela")
  ) {
    const unidadeDestaque = disponiveis[0] || params.empreendimento.unidades[0]!;
    unidadesSugeridas = disponiveis.slice(0, 3);

    const valorTotal = unidadeDestaque.valorTabelaCentavos;
    const sinal = Math.round(valorTotal * 0.1); // 10%
    const chaves = Math.round(valorTotal * 0.7); // 70%
    const totalMensais = valorTotal - sinal - chaves;
    const mensais = Math.round(totalMensais / 24);

    simulacao = {
      unidadeSelecionada: unidadeDestaque.numeroUnidade,
      valorTotalCentavos: valorTotal,
      sinalCentavos: sinal,
      parcelasMensaisCentavos: mensais,
      quantidadeMensais: 24,
      saldoChavesFinanciamentoCentavos: chaves,
    };

    const valorReais = (valorTotal / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const sinalReais = (sinal / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const mensalReais = (mensais / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const chavesReais = (chaves / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    textoResposta =
      `Olá ${nomeCliente}! No ${params.empreendimento.nome}, temos unidades disponíveis a partir de ${valorReais}. ` +
      `Uma condição especial para a unidade ${unidadeDestaque.numeroUnidade} (${unidadeDestaque.tipologia}): ` +
      `Sinal de ato de ${sinalReais}, 24 parcelas mensais de obra de ${mensalReais} e saldo nas chaves de ${chavesReais} financiado pela Caixa Econômica Federal.`;
  }
  // 2. Pergunta sobre plantas / tipologias / metragem
  else if (
    msg.includes("planta") ||
    msg.includes("metragem") ||
    msg.includes("quarto") ||
    msg.includes("suíte") ||
    msg.includes("tamanho")
  ) {
    unidadesSugeridas = disponiveis;
    textoResposta =
      `Olá ${nomeCliente}! O ${params.empreendimento.nome} conta com plantas inteligentes projetadas para máximo conforto térmico em Tangará da Serra. ` +
      `Temos opções de ${params.empreendimento.unidades[0]?.tipologia} com acabamentos de alto padrão (piso porcelanato, bancadas em granito e infraestrutura completa para ar-condicionado split).`;
  }
  // 3. Pergunta sobre localização e entrega
  else if (
    msg.includes("onde") ||
    msg.includes("local") ||
    msg.includes("bairro") ||
    msg.includes("entrega") ||
    msg.includes("prazo")
  ) {
    textoResposta =
      `O ${params.empreendimento.nome} está localizado estrategicamente no bairro ${params.empreendimento.bairroCidade}, com fácil acesso a escolas, supermercados e vias principais. ` +
      `A previsão contratual de entrega é ${params.empreendimento.dataPrevisaoEntrega}, com registro de incorporação sob o nº ${params.empreendimento.registroIncorporacaoArt}.`;
  }
  // 4. Resposta padrão cordial com opções
  else {
    unidadesSugeridas = disponiveis.slice(0, 2);
    textoResposta =
      `Olá ${nomeCliente}, seja bem-vindo ao atendimento da Guimarães Engenharia! O ${params.empreendimento.nome} é nosso mais novo lançamento em ${params.empreendimento.bairroCidade}. ` +
      `Temos ${disponiveis.length} unidades disponíveis no espelho de vendas neste momento. Deseja receber a tabela de preços ou agendar uma visita ao decorado?`;
  }

  // Gera texto formatado para envio direto por WhatsApp
  let whatsPronto = "";
  if (simulacao) {
    whatsPronto =
      `*Proposta Comercial Guimarães Engenharia*\n` +
      `Empreendimento: ${params.empreendimento.nome}\n` +
      `Unidade: ${simulacao.unidadeSelecionada}\n` +
      `Valor: R$ ${(simulacao.valorTotalCentavos / 100).toLocaleString("pt-BR")}\n` +
      `• Entrada / Sinal: R$ ${(simulacao.sinalCentavos / 100).toLocaleString("pt-BR")}\n` +
      `• 24x Mensais de Obra: R$ ${(simulacao.parcelasMensaisCentavos / 100).toLocaleString("pt-BR")}\n` +
      `• Saldo nas Chaves: R$ ${(simulacao.saldoChavesFinanciamentoCentavos / 100).toLocaleString("pt-BR")} (Financiamento Caixa)\n` +
      `Registro de Incorporação: ${params.empreendimento.registroIncorporacaoArt}`;
  }

  return {
    textoResposta,
    unidadesSugeridas,
    simulacaoPagamento: simulacao,
    linkMemorialDescritivoPdf: `/docs/memorial-${params.empreendimento.id}.pdf`,
    propostaWhatsTextoPronto: whatsPronto || undefined,
  };
}
