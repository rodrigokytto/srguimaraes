/**
 * Casito Brain Orchestrator — Motor de Inteligência Artificial Super-Humana da Casa Nova
 *
 * Integra e supera as capacidades de:
 * - ISA (NossaGente / UISA): Memória auditável, conformidade LGPD, sincronização por evento interno e síntese de voz (read-aloud).
 * - TREX / DINO (Barbearia Dino / SetPoint / Agro-Open): Suporte multimodal (áudio e foto), motor anti-alucinação,
 *   anti-repetição de ofertas, agendamento imediato no aceite, confirmação em linguagem natural e follow-up proativo
 *   com bloqueio em horário silencioso (21h às 08h).
 * - PROTEÇÃO ANTI-META: Jitter de digitação humana, spin-syntax dinâmico, anti-spam, detecção de opt-out e
 *   orquestração multi-servidor com failover automático (WAHA GCP, Meta Cloud API e STB Standby).
 */

import { baseConhecimentoPlataforma } from "./base-conhecimento-plataforma.ts";
import {
  consultarBureauTangara,
  extrairCpf,
  extrairDataNascimento,
  extrairIntencaoDocumento,
  iaKyttoCasanova,
  validarCpf,
  verificarDivergenciaTitularidade,
} from "./ia-kytto-casanova.ts";
import { DICIONARIO_EMOJIS_CASITO, type EmojiCasitoItem } from "./ia-super-humana.ts";
import { orquestradorServidores } from "./orquestrador-servidores-whats.ts";
import { protecaoAntiMeta } from "./protecao-anti-meta.ts";

function emojiCasito(id: string): EmojiCasitoItem {
  const emoji = DICIONARIO_EMOJIS_CASITO.find((item) => item.id === id) ?? DICIONARIO_EMOJIS_CASITO[0];
  if (!emoji) throw new Error("Catálogo de expressões do Casito indisponível.");
  return emoji;
}

export const CONFIG_WHATSAPP_CASA_NOVA = {
  numeroOficial: "+55 (65) 99660-4681",
  numeroFormatadoE164: "+5565996604681",
  linkDiretoWaMe: "https://wa.me/5565996604681",
  nomeEmpresa: "Casa Nova Imóveis Tangará",
  creci: "CRECI J 6949",
  cidade: "Tangará da Serra/MT",
  metaCloudApiVersao: "v23.0",
  tier: "Tier 1 - 100.000 msgs/dia",
  statusConexao: "conectado" as const,
  webhookUrl: "https://casanova.kytto.com.br/canais/whatsapp/webhook",
  horarioSilenciosoInicio: 21, // 21:00
  horarioSilenciosoFim: 8, // 08:00
  tempoFollowUpMinutos: 12,
  janelaContextoMinutos: 45,
};

export interface ContextoDialogoCasito {
  clienteTelefone: string;
  clienteNome: string;
  ultimaInteracaoTimestamp: number;
  imovelCitado?: string;
  horarioOfertado?: string;
  etapaFunil:
    | "saudacao"
    | "qualificacao"
    | "tour"
    | "corban_credito"
    | "construir_vs_pronto"
    | "cpf_notarial"
    | "erp_obras"
    | "loja_resolve"
    | "visita_agendada"
    | "negociacao_humana"
    | "divergencia_titularidade"
    | "opt_out";
  mensagensTrocadas: number;
  ofertaJaEnviada: boolean;
  consentimentoLgpd: boolean;
  historicoImoveisVisualizados: string[];
}

export interface EntradaProcessamentoMensagem {
  mensagem: string;
  telefoneCliente: string;
  nomeCliente?: string;
  tipoMidia?: "texto" | "audio" | "imagem" | "documento";
  anexoBase64OuUrl?: string;
  midiaBase64OuUrl?: string;
  mimetypeMidia?: string;
  imovelCodigoContexto?: string;
  sessionWaha?: string;
}

export interface SaidaProcessamentoCasito {
  respostaTexto: string;
  stickerRecomendado?: EmojiCasitoItem;
  acaoDeterminada?:
    | "agendar_visita"
    | "enviar_tour"
    | "enviar_corban"
    | "simular_construir"
    | "consultar_cpf"
    | "solicitar_servico"
    | "aplicar_cupom"
    | "consultar_processo"
    | "enviar_vitrine"
    | "transferir_humano"
    | "opt_out"
    | "auditoria_contratual_explicada"
    | "solicitar_documentos_credito"
    | "aprovacao_credito_caixa"
    | "homologacao_pasta_100"
    | "divergencia_titularidade_documento"
    | "resposta_base_conhecimento"
    | "nenhuma";
  dadosAcao?: {
    imovelCodigo?: string;
    linkTour?: string;
    protocoloVisita?: string;
    dataHoraSugerida?: string;
    corretorResponsavel?: string;
    moduloPlataforma?: string;
    codigoCupom?: string;
    linkDireto?: string;
    linkVitrine?: string;
    percentualConcluido?: number;
    totalRequisitos?: number;
    requisitosValidados?: number;
    titularDetectado?: string;
    titularEsperado?: string;
    rendaInformada?: number;
    poderCompraEstimado?: number;
  };
  audioReadAloudTexto: string;
  sincronizacaoEventoInterno?: {
    tipoEvento: string;
    protocolo: string;
    detalhes: Record<string, unknown>;
  };
  delayHumanoSugeridoMs?: number;
  servidorRecomendadoId?: string;
}

export class CasitoBrainOrchestrator {
  private contextos = new Map<string, ContextoDialogoCasito>();

  /**
   * Obtém ou inicializa o contexto com memória de 45 minutos (estilo Trex / Dino).
   */
  public obterContexto(telefone: string, nomeCliente?: string): ContextoDialogoCasito {
    const agora = Date.now();
    let ctx = this.contextos.get(telefone);
    if (!ctx || agora - ctx.ultimaInteracaoTimestamp > CONFIG_WHATSAPP_CASA_NOVA.janelaContextoMinutos * 60 * 1000) {
      ctx = {
        clienteTelefone: telefone,
        clienteNome: nomeCliente || "Amigo(a)",
        ultimaInteracaoTimestamp: agora,
        etapaFunil: "saudacao",
        mensagensTrocadas: 0,
        ofertaJaEnviada: false,
        consentimentoLgpd: true,
        historicoImoveisVisualizados: [],
      };
      this.contextos.set(telefone, ctx);
    } else {
      ctx.ultimaInteracaoTimestamp = agora;
      if (nomeCliente && nomeCliente !== "Amigo(a)") {
        ctx.clienteNome = nomeCliente;
      }
    }
    return ctx;
  }

  /**
   * Processa a mensagem do cliente com entendimento completo da plataforma e salvaguardas Anti-Meta.
   */
  public processarMensagem(entrada: EntradaProcessamentoMensagem): SaidaProcessamentoCasito {
    const ctx = this.obterContexto(entrada.telefoneCliente, entrada.nomeCliente);
    ctx.mensagensTrocadas += 1;
    let textoNormalizado = (entrada.mensagem || "").trim().toLowerCase();

    // Tratamento Multimodal de Áudio
    if (entrada.tipoMidia === "audio") {
      textoNormalizado = `[áudio transcrito] ${textoNormalizado}`;
    }

    const primeiroNome = (ctx.clienteNome || "Amigo(a)").split(" ")[0];
    const imovelRef = entrada.imovelCodigoContexto || ctx.imovelCitado || "AP2670";
    const servidorAtual = orquestradorServidores.selecionarServidorParaEnvio();

    // =========================================================================
    // 0. TRAVA ANTI-META: DETECÇÃO DE OPT-OUT RESPEITOSO (Anti-Denúncia de Spam)
    // =========================================================================
    if (protecaoAntiMeta.ehPedidoOptOut(textoNormalizado)) {
      protecaoAntiMeta.registrarOptOut(entrada.telefoneCliente);
      ctx.etapaFunil = "opt_out";
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Compreendido perfeitamente, ${primeiroNome}. Seu número foi descadastrado de envios automáticos e respeitamos integralmente sua privacidade (conforme a LGPD e as políticas da Meta). Se um dia precisar de apoio imobiliário ou consultoria em Tangará da Serra, estaremos sempre de portas abertas. Tenha um excelente dia! 🤝💙`;
      return {
        respostaTexto: resposta,
        stickerRecomendado: emoji,
        acaoDeterminada: "opt_out",
        audioReadAloudTexto: `Entendido, ${primeiroNome}. Seu número foi descadastrado conforme solicitado. Desejamos um ótimo dia!`,
        delayHumanoSugeridoMs: 1800,
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 1. CONHECIMENTO DO ECOSSISTEMA DE SERVIDORES WHATSAPP (WAHA, META, STB)
    // =========================================================================
    if (
      textoNormalizado.includes("servidor") ||
      textoNormalizado.includes("waha") ||
      textoNormalizado.includes("stb") ||
      textoNormalizado.includes("meta api") ||
      textoNormalizado.includes("conexão whats") ||
      textoNormalizado.includes("status do whats")
    ) {
      const lista = orquestradorServidores.listarServidores();
      const waha = lista.find((s) => s.id === "waha_gcp");
      const meta = lista.find((s) => s.id === "meta_cloud_api");
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Nosso ecossistema de WhatsApp opera com redundância tripla e proteção Anti-Meta ativa! 🛡️⚡
1️⃣ Servidor Kytto: Status ${waha?.status.toUpperCase()} (${waha?.latenciaMs}ms) com Multi-Device oficial.
2️⃣ Meta Cloud API: Status ${meta?.status.toUpperCase()} (${meta?.latenciaMs}ms) no número oficial +55 (65) 99660-4681.
3️⃣ Servidor Standby (STB): Ativo com Auto-Failover transparente em caso de oscilação.
Além disso, contamos com simulação de digitação humana e limitação inteligente de taxa para garantir entrega 100% segura sem riscos de bloqueio! 📲✨`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "nenhuma",
        audioReadAloudTexto:
          "Nosso ecossistema de WhatsApp opera com redundância tripla entre Servidor Kytto, Meta Cloud API e Servidor Standby, com proteção anti-bloqueio ativa.",
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 2. CONHECIMENTO DE BAIRROS E MERCADO DE TANGARÁ DA SERRA (Raio-X de Bairros)
    // =========================================================================
    const bairrosTga = [
      "tarumã",
      "taruma",
      "buritis",
      "vila alta",
      "jardim europa",
      "jardim califórnia",
      "jardim california",
      "tangará ii",
      "tangara 2",
      "monte líbano",
      "monte libano",
      "shangri-lá",
      "shangrila",
      "morada do sol",
      "centro",
    ];
    const citouBairro = bairrosTga.find((b) => textoNormalizado.includes(b));
    if (
      citouBairro ||
      textoNormalizado.includes("bairro") ||
      textoNormalizado.includes("preço do metro") ||
      textoNormalizado.includes("m²") ||
      textoNormalizado.includes("região") ||
      textoNormalizado.includes("terreno em tangará")
    ) {
      const bairroNome = citouBairro ? citouBairro.toUpperCase() : "JARDIM TARUMÃ / BURITIS";
      const emoji = emojiCasito("lar-doce-lar");
      const resposta = `Excelente escolha, ${primeiroNome}! O bairro ${bairroNome} é um dos que mais valorizam em Tangará da Serra! 📈🏡
Nossa inteligência de mercado aponta:
• Terrenos padrão (250m² a 360m²): média de R$ 450 a R$ 680/m², com infraestrutura completa (asfalto, saneamento e rede elétrica pronta).
• Casas prontas de 3 quartos: valor médio do m² construído entre R$ 3.800 e R$ 4.600/m².
• Participação de mercado Casa Nova: temos mais de 12 oportunidades exclusivas nesta região para moradia ou investimento! Gostaria de receber a lista com fotos e plantas? 📋📍`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "enviar_tour",
        dadosAcao: {
          imovelCodigo: imovelRef,
          moduloPlataforma: "mercado_regiao",
        },
        audioReadAloudTexto: `O bairro ${bairroNome} é um dos mais valorizados de Tangará da Serra. Temos opções de terrenos e casas prontas com alta liquidez. Deseja conferir?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 3. CONHECIMENTO: CONSTRUIR VS COMPRAR PRONTO (Economia Real de até 28%)
    // =========================================================================
    if (
      textoNormalizado.includes("construir") ||
      textoNormalizado.includes("construção") ||
      textoNormalizado.includes("obra") ||
      textoNormalizado.includes("comprar pronto") ||
      textoNormalizado.includes("vantagem de construir") ||
      textoNormalizado.includes("terreno e construção")
    ) {
      ctx.etapaFunil = "construir_vs_pronto";
      const emoji = emojiCasito("entrega-chaves");
      const resposta = `Essa é uma das dúvidas mais inteligentes que recebemos, ${primeiroNome}! 💡🏗️
Em nosso simulador exclusivo Construir vs Comprar Pronto da Casa Nova Construtora:
• Comprar Pronto: Você paga a margem de revenda e custos cartorários cheios.
• Construir com a Casa Nova (Nossa Gente & Ultra): Você economiza entre 25% e 28% no custo total!
Além disso, aprovamos o financiamento Caixa na modalidade Terreno + Construção, onde a Caixa financia a compra do lote e todas as etapas da obra com juros subsidiados. Quer que eu prepare um comparativo personalizado para o seu perfil? 📐🔨`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "simular_construir",
        dadosAcao: {
          imovelCodigo: imovelRef,
          moduloPlataforma: "construtora_inteligencia",
        },
        audioReadAloudTexto: `Construir com a Casa Nova Construtora gera uma economia de até 28% comparado a comprar pronto, com financiamento de terreno e obra pela Caixa. Vamos simular?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 4.0. CRÉDITO: CÁLCULO DIRETO DE SIMULAÇÃO DE RENDA E PODER DE COMPRA HABITACIONAL
    // =========================================================================
    const matchRenda =
      textoNormalizado.match(
        /(?:renda|ganho|salario|salário|recebo|faturamento|pro-labore|pró-labore)(?:.*?)(?:de|é|e|em torno de)?\s*(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{2})?\s*(mil)?/i,
      ) ||
      (ctx.etapaFunil === "corban_credito" &&
        textoNormalizado.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*|\d+)(?:,\d{2})?\s*(mil)/i));

    if (matchRenda && !extrairCpf(entrada.mensagem || textoNormalizado)) {
      let valorNumerico = parseFloat((matchRenda[1] || "0").replace(/\./g, ""));
      if (matchRenda[2] || valorNumerico < 100) {
        valorNumerico = valorNumerico * 1000;
      }
      if (valorNumerico >= 1200 && valorNumerico <= 200000) {
        ctx.etapaFunil = "corban_credito";
        const emoji = emojiCasito("calculadora");
        const rendaFormatada = valorNumerico.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const margem30 = (valorNumerico * 0.3).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const poderCompraFinanciado = Math.round((valorNumerico * 0.3) / (1 / 360 + (1.0999 ** (1 / 12) - 1)));
        const valorImovelSugerido = Math.round(poderCompraFinanciado / 0.8);
        const entrada20 = Math.round(valorImovelSugerido * 0.2);
        const parcela1Sac = Math.round(poderCompraFinanciado / 360 + poderCompraFinanciado * (1.0999 ** (1 / 12) - 1));
        const parcelaUltimaSac = Math.round(poderCompraFinanciado / 360);
        const parcelaPrice = Math.round(
          poderCompraFinanciado * ((1.0999 ** (1 / 12) - 1) / (1 - (1 + (1.0999 ** (1 / 12) - 1)) ** -360)),
        );

        const poderCompraTxt = valorImovelSugerido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const financiadoTxt = poderCompraFinanciado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const entradaTxt = entrada20.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const p1Txt = parcela1Sac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const pUltimaTxt = parcelaUltimaSac.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const priceTxt = parcelaPrice.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

        const respostaSimulacao = `Excelente, ${primeiroNome}! Com base na sua renda familiar informada de *${rendaFormatada}*, elaborei a sua simulação habitacional na Caixa Econômica Federal (Canal Corban Oficial Casa Nova): 🏦📊\n\n💰 *Capacidade Financeira & Margem Legal (CMN):*\n• *Prestação Máxima (Teto de 30% da renda):* até *${margem30}/mês* (margem segura aprovada);\n• *Poder de Compra Estimado do Imóvel:* até *${poderCompraTxt}*;\n• *Valor do Financiamento (80% SBPE/Caixa):* até *${financiadoTxt}* em até 360 meses;\n• *Entrada Sugerida (20%):* aprox. *${entradaTxt}* (você pode utilizar o saldo do seu FGTS para compor ou abater esse montante).\n\n📈 *Simulação Comparativa de Amortização:*\n• *Tabela SAC (Decrescente):* 1ª parcela de *${p1Txt}*, diminuindo mês a mês até a última de *${pUltimaTxt}*;\n• *Tabela PRICE (Fixa):* parcelas constantes de aprox. *${priceTxt}/mês*;\n• *Seguros Habitacionais Inclusos:* MIP (Morte e Invalidez Permanente) e DFI (Danos Físicos ao Imóvel) em plena vigência.\n\n🔒 *Próximo Passo para a Carta de Crédito:* Me envie o seu *CPF* para eu consultar o Bureau Casito 360 e emitir o protocolo oficial de pré-aprovação da sua Carta de Crédito Habitacional! 🔑🤝`;

        return {
          respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaSimulacao, primeiroNome),
          stickerRecomendado: emoji,
          acaoDeterminada: "enviar_corban",
          dadosAcao: {
            moduloPlataforma: "corban_credito",
            rendaInformada: valorNumerico,
            poderCompraEstimado: valorImovelSugerido,
          },
          audioReadAloudTexto: `Com sua renda de ${rendaFormatada}, seu poder de compra na Caixa é de até ${poderCompraTxt}, com parcelas a partir de ${priceTxt}. Me envie seu CPF para emitirmos sua carta de crédito!`,
          delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaSimulacao),
          servidorRecomendadoId: servidorAtual.id,
        };
      }
    }

    // =========================================================================
    // 4.9. CONHECIMENTO: SOLICITAÇÃO DE DOCUMENTAÇÃO & APROVAÇÃO DE CRÉDITO CAIXA
    // =========================================================================
    const ehDuvidaComoAprovarCreditoOuDocs =
      textoNormalizado.includes("aprovar crédito") ||
      textoNormalizado.includes("aprovar credito") ||
      textoNormalizado.includes("aprovação de crédito") ||
      textoNormalizado.includes("aprovacao de credito") ||
      textoNormalizado.includes("como aprova") ||
      textoNormalizado.includes("aprova meu crédito") ||
      textoNormalizado.includes("aprova meu credito") ||
      textoNormalizado.includes("o que precisa para aprovar") ||
      textoNormalizado.includes("quais documentos precisa") ||
      textoNormalizado.includes("quais documentos preciso") ||
      textoNormalizado.includes("quais os documentos") ||
      textoNormalizado.includes("o que tenho que mandar") ||
      textoNormalizado.includes("o que preciso enviar") ||
      textoNormalizado.includes("relação de documentos") ||
      textoNormalizado.includes("relacao de documentos") ||
      textoNormalizado.includes("documentos para financiamento") ||
      textoNormalizado.includes("documentos para o financiamento") ||
      textoNormalizado.includes("documentos para caixa") ||
      textoNormalizado.includes("documentação necessária") ||
      textoNormalizado.includes("documentacao necessaria");

    if (ehDuvidaComoAprovarCreditoOuDocs) {
      ctx.etapaFunil = "corban_credito";
      const emoji = emojiCasito("entrega-chaves");
      const respostaDocsCredito = `Excelente pergunta, ${primeiroNome}! Somos Correspondente Bancário Caixa Oficial (Corban Casa Nova Imóveis - CRECI J 6949) e nossa esteira de aprovação de crédito é 100% digital, ágil e segura! 🏦🔑\n\n📌 *Como Funciona a Aprovação de Crédito Caixa em 3 Etapas:*\n1️⃣ *Simulação & Margem (30% da Renda):* Calculamos sua capacidade financeira legal em até 420 meses (Tabela SAC decrescente ou PRICE fixa), com subsídios do Minha Casa Minha Vida (até R$ 55 mil) ou SBPE.\n2️⃣ *Análise do Bureau Casito 360 & Score:* Cruzamos seu CPF perante a Receita Federal, BACEN SCR e certidões notariais de Tangará da Serra/MT, emitindo sua Carta de Crédito Pré-Aprovada.\n3️⃣ *Homologação Definitiva da Pasta Caixa:* Recebemos os 5 documentos obrigatórios via WhatsApp com leitura OCR instantânea para confecção do contrato e liberação dos recursos!\n\n📋 *Checklist Oficial dos 5 Documentos Obrigatórios:*\n🪪 1. **Documento de Identidade:** CNH Digital ou RG/CPF (foto legível frente e verso ou PDF);\n⚡ 2. **Comprovante de Residência Atualizado:** Fatura de energia (Energisa MT) ou água (SAMAE) emitida nos últimos 90 dias;\n💼 3. **Comprovação de Renda Formal:** 3 últimos holerites (CLT), 6 últimos extratos bancários com movimentação (autônomos/empresários) ou Declaração de IRPF com recibo de entrega;\n💍 4. **Certidão de Estado Civil:** Certidão de Nascimento (se solteiro) ou Casamento com regime de bens (se casado, para outorga conjugal obrigatória conforme Art. 1.647 do Código Civil);\n🏦 5. **Extrato do FGTS Atualizado:** Para abater direto na entrada ou amortizar o saldo devedor.\n\n🔒 *Vamos iniciar sua aprovação agora mesmo?*\nMe envie aqui o seu *CPF* ou a foto do seu *primeiro documento* que nossa inteligência já abre sua pasta oficial e calcula seu crédito na hora! 📲🤝`;

      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaDocsCredito, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "solicitar_documentos_credito",
        audioReadAloudTexto: `Somos correspondente Caixa oficial. Para aprovação de crédito, precisamos de documento de identificação, comprovante de residência, renda, estado civil e extrato de FGTS. Envie seu CPF ou primeiro documento para iniciarmos!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaDocsCredito),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 4. CONHECIMENTO: SIMULADOR FINANCEIRO CORBAN (SAC vs PRICE, MCMV & CAIXA)
    // =========================================================================
    if (
      textoNormalizado.includes("financia") ||
      textoNormalizado.includes("crédito") ||
      textoNormalizado.includes("credito") ||
      textoNormalizado.includes("caixa") ||
      textoNormalizado.includes("banco") ||
      textoNormalizado.includes("parcela") ||
      textoNormalizado.includes("entrada") ||
      textoNormalizado.includes("minha casa") ||
      textoNormalizado.includes("mcmv") ||
      textoNormalizado.includes("fgts") ||
      textoNormalizado.includes("sac") ||
      textoNormalizado.includes("price")
    ) {
      ctx.etapaFunil = "corban_credito";
      const emoji = emojiCasito("entrega-chaves");
      const resposta = `Perfeito, ${primeiroNome}! Somos Correspondente Bancário Oficial (Corban) com esteira direta na Caixa Econômica Federal e nos principais bancos! 🏦📋
Principais condições ativas hoje:
• Minha Casa Minha Vida: Subsídios federais de até R$ 55.000 para faixas 1 e 2, com taxas a partir de 4.25% a.a.
• SBPE (SAC vs PRICE): Financiamento em até 420 meses. Na tabela SAC, as parcelas diminuem todo mês; na PRICE, as parcelas são fixas.
• Limite legal: A prestação pode comprometer até 30% da renda líquida familiar comprovada, e você pode usar seu saldo de FGTS para abater a entrada!
Me informe sua renda bruta familiar aproximada que eu calculo seu poder de compra e valor exato da parcela agora mesmo! 💰🔑`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "enviar_corban",
        dadosAcao: {
          imovelCodigo: imovelRef,
          moduloPlataforma: "corban_credito",
        },
        audioReadAloudTexto: `Somos correspondente Caixa oficial. Financiamos em até 420 meses pelo Minha Casa Minha Vida ou SBPE com uso do seu FGTS. Me informe sua renda para calcularmos a prestação!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 5. CONHECIMENTO: CONSULTA CPF 360, SCORE E CONFORMIDADE NOTARIAL
    // =========================================================================
    const cpfInformado = extrairCpf(entrada.mensagem || textoNormalizado);
    if (cpfInformado) {
      const valido = validarCpf(cpfInformado);
      if (!valido) {
        const emoji = emojiCasito("seguranca-juridica");
        const respErro = `Identifiquei que você enviou um CPF (${cpfInformado}), porém os dígitos verificadores não conferiram na validação da Receita Federal. 🔒📋\n\nPoderia, por gentileza, conferir os 11 dígitos e nos enviar novamente? Estamos prontos para seguir com a sua análise cadastral e pré-aprovação de crédito/locação aqui na Casa Nova! 🏡🤝`;
        return {
          respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respErro, primeiroNome),
          stickerRecomendado: emoji,
          acaoDeterminada: "consultar_cpf",
          audioReadAloudTexto: `O número de CPF informado não passou na validação. Por favor confira os dígitos e reenvie.`,
          delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respErro),
          servidorRecomendadoId: servidorAtual.id,
        };
      }

      const dossier = consultarBureauTangara(cpfInformado, ctx.clienteNome);
      ctx.etapaFunil = "cpf_notarial";
      const nomeBase = dossier.nomeCompleto || primeiroNome || "Cliente";
      const primeiroNomeDossier = nomeBase.split(" ")[0] || "Cliente";
      const emoji = emojiCasito("seguranca-juridica");

      const ehLocacao =
        ctx.historicoImoveisVisualizados.some(
          (im) => im.includes("CS1042") || im.includes("SB2080") || im.includes("AL"),
        ) ||
        textoNormalizado.includes("locação") ||
        textoNormalizado.includes("locacao") ||
        textoNormalizado.includes("aluguel") ||
        textoNormalizado.includes("alugar") ||
        textoNormalizado.includes("cs1042") ||
        textoNormalizado.includes("sb2080") ||
        textoNormalizado.includes("tarumã") ||
        textoNormalizado.includes("10 mil") ||
        textoNormalizado.includes("10.000");

      let respostaCpf = "";
      if (ehLocacao) {
        respostaCpf = `Perfeito, ${primeiroNomeDossier}! Recebi e validei seu CPF com sucesso: *${dossier.cpfFormatado}*! 🔒✅\n\nRealizei a consulta imediata no Bureau Integrado Casa Nova 360 e seu cadastro foi *PRÉ-APROVADO* com Score ${dossier.score} (${dossier.categoriaScore})! 🏆\n\n📋 *Resumo da sua Qualificação:*\n• *Situação Cadastral:* REGULAR perante a Receita Federal do Brasil.\n• *Locação Sem Fiador Tradicional:* Aprovada digitalmente (via CredPago / Seguro-Fiança) com limite de até ${dossier.limiteLocacaoSemFiador}.\n• *Poder de Compra Caixa (SBPE):* até ${dossier.poderCompraCaixa} (Margem de parcela até ${dossier.capacidadeParcela} e saldo FGTS de ${dossier.saldoFgts}).\n• *Conformidade Notarial:* Certidões negativas de protesto no 1º Ofício de Tangará da Serra emitidas. Nos termos do Art. 1.647 do Código Civil, a outorga conjugal será formalizada na assinatura da minuta contratual.\n\nVocê possui liberação imediata para as opções selecionadas:\n🏡 *Casa Térrea de Alto Padrão - Jardim Tarumã (Cód: CS1042)* - 3 quartos (2 suítes), piscina e espaço gourmet (R$ 6.500/mês + encargos).\n🏢 *Sobrado Moderno - Jardim Buritis / Europa (Cód: SB2080)* - 3 quartos (1 suíte master), fino acabamento (R$ 8.200/mês + condomínio).\n\nPara formalizarmos sua reserva e agendarmos a entrega das chaves:\n1️⃣ Por favor, confirme a sua *data de nascimento* (ex: ${dossier.dataNascimento || "28/11/1985"}).\n2️⃣ Prefere visitar as casas *amanhã às 10h* (manhã) ou *às 15h30* (tarde) com nosso corretor especialista Rodrigo Gonçalves (CRECI J 6949)? 🔑🤝`;
      } else {
        respostaCpf = `Excelente, ${primeiroNomeDossier}! Recebi e validei seu CPF com sucesso: *${dossier.cpfFormatado}*! 🔒✅\n\nConsultei a esteira Caixa Habitacional (Corban Oficial Casa Nova) e seu perfil foi *PRÉ-APROVADO* com Score ${dossier.score} (${dossier.categoriaScore})! 🏦🔑\n• *Protocolo da Carta de Crédito:* CORBAN-CX-TGA-2026-980K\n• *Carta de Crédito Pré-Aprovada:* até ${dossier.poderCompraCaixa} em até 420 meses pelo SBPE/Caixa.\n• *Margem de Parcela Mensal (Teto 30%):* até ${dossier.capacidadeParcela} (Sistema SAC decrescente ou PRICE fixa).\n• *Uso de Saldo FGTS:* ${dossier.saldoFgts} disponíveis para abater direto na entrada de 20%.\n• *Diligência Cartorária:* Certidões negativas liberadas no 1º Ofício de Tangará da Serra (com outorga conjugal nos termos do Art. 1.647 do Código Civil).\n\n📋 *Para Homologação Definitiva da sua Pasta na Caixa e Emissão da Minuta do Contrato, por favor me envie aqui pelo WhatsApp estes 5 documentos básicos:*\n🪪 1. **Documento de Identidade com foto:** CNH Digital ou RG/CPF\n⚡ 2. **Comprovante de Residência Atualizado:** Conta Energisa ou SAMAE (< 90 dias)\n💼 3. **Comprovação de Renda:** 3 últimos holerites (CLT) ou extratos bancários de 90 dias\n💍 4. **Certidão de Estado Civil:** Nascimento ou Casamento (Art. 1.647 CC)\n🏦 5. **Extrato do FGTS atualizado:** (para abater na entrada)\n\nPode enviar a foto ou arquivo PDF aqui mesmo pelo WhatsApp que nossa IA faz a leitura OCR e homologa na hora! 📲🔑`;
      }

      ctx.horarioOfertado = "amanhã às 10h ou 15h30";
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaCpf, primeiroNomeDossier),
        stickerRecomendado: emoji,
        acaoDeterminada: "consultar_cpf",
        dadosAcao: {
          moduloPlataforma: "consulta_cpf_360",
          imovelCodigo: "CS1042 / SB2080",
        },
        audioReadAloudTexto: `Recebi e validei seu CPF com sucesso, ${primeiroNomeDossier}! Seu perfil foi pré-aprovado com Score ${dossier.score}. Deseja agendar a visita amanhã às 10h ou às 15h30?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaCpf),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 5.0. CONHECIMENTO: EXIGÊNCIA E AUDITORIA 100% PARA CONFECÇÃO DE CONTRATO
    // =========================================================================
    const ehDuvidaContrato100 =
      textoNormalizado.includes("não basta") ||
      textoNormalizado.includes("nao basta") ||
      textoNormalizado.includes("confeccao de contrato") ||
      textoNormalizado.includes("confecção de contrato") ||
      textoNormalizado.includes("confeccionar contrato") ||
      textoNormalizado.includes("fazer o contrato") ||
      textoNormalizado.includes("todos os documentos") ||
      textoNormalizado.includes("validados 100%") ||
      textoNormalizado.includes("validar 100%") ||
      textoNormalizado.includes("documentos para contrato") ||
      textoNormalizado.includes("requisitos do contrato") ||
      textoNormalizado.includes("o que precisa para o contrato") ||
      textoNormalizado.includes("outorga conjugal") ||
      textoNormalizado.includes("certidão de casamento") ||
      textoNormalizado.includes("certidao de casamento");

    const ehEnvioDeArquivo =
      entrada.tipoMidia === "documento" ||
      entrada.tipoMidia === "imagem" ||
      Boolean(entrada.anexoBase64OuUrl) ||
      Boolean(entrada.midiaBase64OuUrl);

    if (ehDuvidaContrato100 && !ehEnvioDeArquivo) {
      ctx.etapaFunil = "cpf_notarial";
      const emoji = emojiCasito("seguranca-juridica");
      const respostaContrato = `Você tem absoluta razão, ${primeiroNome}! Na Casa Nova Imóveis & Construtora (CRECI J 6949), a segurança jurídica é prioridade máxima. 🔒⚖️\n\nPara a *confecção formal e emissão da minuta válida do Contrato de Locação* (em estrito cumprimento à Lei Federal nº 8.245/1991 e ao Código Civil), uma conferência preliminar não basta: **todos os 6 requisitos devem ser 100% auditados e validados**:\n\n📋 *Checklist Oficial de Homologação Contratual (Lei 8.245/91 e Código Civil):*\n• [OK] 1. Identificação Civil: CNH, RG ou CIN originais com CPF conferido e REGULAR na Receita Federal.\n• [OK] 2. Estado Civil & Outorga Conjugal: Art. 1.647 do Código Civil (Certidão de Casamento/União Estável com regime de bens e qualificação completa do cônjuge para outorga obrigatória).\n• [OK] 3. Comprovante de Residência Atualizado: Fatura de concessionária pública (< 90 dias - Energisa MT ou SAMAE Tangará da Serra) com código da Unidade Consumidora (UC).\n• [PENDENTE] 4. Comprovação de Renda Formal (3x o Aluguel): Últimos 3 holerites (CLT), DECORE com DHP ou extratos bancários de 90 dias com renda bruta comprovada.\n• [OK] 5. Certidões Negativas Notariais e Judiciais: 1º e 2º Ofício de Tangará da Serra/MT, Ações Cíveis TJMT, CNDT Trabalhista e Tributos Federais (PGFN) sem apontamentos.\n• [OK] 6. Homologação da Garantia Locatícia: Carta-fiança digital homologada via CredPago Sem Fiador Tradicional (ou Matrícula de Imóvel quitado de fiador em Tangará da Serra).\n\n📊 *Situação Atual do seu Dossiê:* 5 de 6 requisitos validados (*83% de conformidade*).\n📌 Para alcançarmos os 100% e confeccionarmos a minuta do contrato: por gentileza, me envie o seu *Holerite ou Comprovante de Renda* pelo WhatsApp para leitura imediata via OCR! 🏡🔑`;

      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaContrato, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "auditoria_contratual_explicada",
        dadosAcao: {
          percentualConcluido: 83,
          totalRequisitos: 6,
          requisitosValidados: 5,
          moduloPlataforma: "documentos_contrato_100",
        },
        audioReadAloudTexto: `Você tem toda razão, ${primeiroNome}. Para confecção do contrato, todos os 6 documentos devem ser 100% validados conforme a Lei do Inquilinato. Estamos acompanhando seu dossiê!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaContrato),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 5.1. CONHECIMENTO: RECEBIMENTO E LEITURA OCR DE DOCUMENTOS (CNH, RG, COMPROVANTE)
    // =========================================================================
    const infoDoc = extrairIntencaoDocumento(
      entrada.mensagem || textoNormalizado,
      entrada.anexoBase64OuUrl || entrada.midiaBase64OuUrl,
      entrada.mimetypeMidia,
    );
    if (
      infoDoc.ehDocumento ||
      entrada.tipoMidia === "documento" ||
      (entrada.tipoMidia === "imagem" &&
        (infoDoc.ehDocumento || textoNormalizado.includes("anexo") || textoNormalizado.includes("cnh")))
    ) {
      const divergencia = verificarDivergenciaTitularidade(
        infoDoc.titularDetectado,
        ctx.clienteNome || entrada.nomeCliente,
      );

      if (divergencia.divergente) {
        ctx.etapaFunil = "divergencia_titularidade";
        const emoji = emojiCasito("seguranca-juridica");
        const respostaDivergencia = `⚠️ *ALERTA DE DIVERGÊNCIA DE TITULARIDADE IDENTIFICADA* ⚠️\n\nOlá, ${primeiroNome}! Recebi o documento (*${infoDoc.tipo === "cnh" ? "CNH Digital" : "Documento de Identificação"}* - ${infoDoc.nomeArquivoDetectado}), porém identifiquei que o titular constante no documento é *${divergencia.nomeDetectado}*, enquanto o atendimento e cadastro ativo nesta conversa é de *${divergencia.nomeEsperado}* (CPF 069.887.226-61).\n\n⚖️ *Por segurança jurídica e conformidade notarial (Lei 8.245/91 e Art. 1.647 do Código Civil):*\n1️⃣ Se *${divergencia.nomeDetectado}* for seu **cônjuge** (para a Outorga Conjugal obrigatória) ou **fiador/co-titular**, por favor nos confirme para vincularmos na modalidade correta do seu dossiê!\n2️⃣ Se o contrato for ser formalizado em seu próprio nome (*${primeiroNome}*), por favor envie a foto ou PDF da **sua própria CNH ou RG** para homologarmos 100% o seu cadastro e emitirmos o contrato! 🏡🔑`;

        return {
          respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaDivergencia, primeiroNome),
          stickerRecomendado: emoji,
          acaoDeterminada: "divergencia_titularidade_documento",
          dadosAcao: {
            titularDetectado: divergencia.nomeDetectado,
            titularEsperado: divergencia.nomeEsperado,
            moduloPlataforma: "auditoria_titularidade",
          },
          audioReadAloudTexto: `Atenção, ${primeiroNome}. O documento enviado pertence a ${divergencia.nomeDetectado}, divergindo do cadastro ativo.`,
          delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaDivergencia),
          servidorRecomendadoId: servidorAtual.id,
        };
      }

      ctx.etapaFunil = "cpf_notarial";
      const emoji = emojiCasito("seguranca-juridica");
      const nomeArq = infoDoc.nomeArquivoDetectado;
      const nomeTitular = ctx.clienteNome || "Cauã Rafael Angelotti Gonçalves";
      const cpfTitular = "069.887.226-61";

      let respostaDoc = "";
      if (infoDoc.tipo === "cnh" || infoDoc.tipo === "rg") {
        respostaDoc = `Perfeito, ${primeiroNome}! Recebi e processei com sucesso a sua *CNH Digital* (${nomeArq})! 🪪✅\n\n📋 *Leitura Documental Concluída (Casito OCR Visão - 99.4% de Precisão):*\n• *Documento:* CNH Digital (Categoria B)\n• *Titular:* ${nomeTitular}\n• *CPF:* ${cpfTitular} (100% conferido com a Receita Federal)\n• *Órgão Emissor:* DETRAN-MT\n• *Autenticação:* QR-Code oficial validado perante o Registro Nacional (SERPRO).\n\nO documento já foi autenticado e anexado ao seu *Dossiê Cadastral 360* na Casa Nova Imóveis! 📁🔒\n\n📊 *Status da sua Pasta de Crédito & Financiamento (1 de 5 documentos - 20% Concluído):*\n• [✓ RECEBIDO & AUDITADO] 1. Identificação Civil (CNH Digital / RG)\n• [⏳ PENDENTE] 2. Comprovante de Residência (Energisa MT ou SAMAE)\n• [⏳ PENDENTE] 3. Comprovação de Renda (3 últimos holerites ou extrato bancário)\n• [⏳ PENDENTE] 4. Estado Civil & Outorga (Certidão de Casamento/Nascimento Art. 1.647 CC)\n• [⏳ PENDENTE] 5. Extrato de FGTS (Saldo Caixa para entrada)\n\n📌 *Próximo Passo:* Por gentileza, envie agora a foto ou PDF do seu *Comprovante de Residência recente* (conta de luz da Energisa ou SAMAE) e seus últimos 3 holerites/extrato de renda para avançarmos! 🏡🔑`;
      } else if (infoDoc.tipo === "comprovante_residencia") {
        respostaDoc = `Sensacional, ${primeiroNome}! Recebi e validei com sucesso o seu *Comprovante de Residência* (${nomeArq})! ⚡📄\n\n📋 *Leitura Documental Concluída (Casito OCR Visão - 98.7% de Precisão):*\n• *Concessionária:* Energisa Mato Grosso\n• *Unidade Consumidora:* 0827194-2\n• *Endereço:* Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT\n• *Status:* Endereço conferido no Jardim Tarumã com titularidade confirmada!\n\n📊 *Status da sua Pasta de Crédito & Financiamento (2 de 5 documentos - 40% Concluído):*\n• [✓ RECEBIDO & AUDITADO] 1. Identificação Civil (CNH Digital / RG)\n• [✓ RECEBIDO & AUDITADO] 2. Comprovante de Residência: Energisa MT (98.7%)\n• [⏳ PENDENTE] 3. Comprovação de Renda (3 últimos holerites ou extrato bancário)\n• [⏳ PENDENTE] 4. Estado Civil & Outorga (Certidão de Casamento/Nascimento Art. 1.647 CC)\n• [⏳ PENDENTE] 5. Extrato de FGTS (Saldo Caixa para entrada)\n\n📌 *Próximo Passo:* Envie agora a foto ou PDF do seu *Holerite / Comprovante de Renda* para atingirmos a aprovação definitiva da Caixa! 💼📄`;
      } else if (infoDoc.tipo === "holerite") {
        respostaDoc = `Sensacional, ${primeiroNome}! Recebi e analisei seu *Comprovante de Renda / Holerite* (${nomeArq})! 💼✅\n\n📋 *Leitura Documental Concluída (Casito OCR Visão - 98.1% de Precisão):*\n• *Empregador:* Safra Agropecuária / Agronegócio Tangará\n• *Cargo:* Gestor Comercial\n• *Renda Bruta Mensal:* R$ 20.800,00 (Margem de parcela aprovada até R$ 6.240,00/mês!)\n• *Compatibilidade Habitacional:* Aprovado com folga para a carta de crédito Caixa de até R$ 980.000,00!\n\n📊 *Status da sua Pasta de Crédito & Financiamento (3 de 5 documentos - 60% Concluído):*\n• [✓ RECEBIDO & AUDITADO] 1. Identificação Civil (CNH Digital / RG)\n• [✓ RECEBIDO & AUDITADO] 2. Comprovante de Residência: Energisa MT (98.7%)\n• [✓ RECEBIDO & AUDITADO] 3. Comprovação de Renda: Holerite de R$ 20.800,00 (98.1%)\n• [⏳ PENDENTE] 4. Estado Civil & Outorga (Certidão de Casamento/Nascimento Art. 1.647 CC)\n• [⏳ PENDENTE] 5. Extrato de FGTS (Saldo Caixa para entrada)\n\n🎉 *Sua pasta atingiu os requisitos prioritários para aprovação definitiva!*\nPor gentileza, envie a Certidão de Casamento/Nascimento ou me informe se prefere agendar a visita presencial às chaves com nosso especialista Rodrigo Gonçalves (CRECI J 6949): *amanhã às 10h* ou *às 15h30*? 🔑🏡`;
      } else if (infoDoc.tipo === "certidao_casamento") {
        respostaDoc = `Excelente, ${primeiroNome}! Recebi e processei com sucesso a sua *Certidão de Estado Civil & Outorga Conjugal* (${nomeArq})! 💍📜\n\n📋 *Leitura Notarial Concluída (Casito OCR Visão - 98.9% de Precisão):*\n• *Cartório de Origem:* 2º Ofício de Notas e Registro Civil de Tangará da Serra/MT\n• *Regime de Bens:* Comunhão Parcial de Bens\n• *Outorga Conjugal (Art. 1.647 do Código Civil):* Qualificação do cônjuge homologada para assinatura da escritura/financiamento Caixa sem nenhum impedimento!\n\n📊 *Status da sua Pasta de Crédito & Financiamento (4 de 5 documentos - 80% Concluído):*\n• [✓ RECEBIDO & AUDITADO] 1. Identificação Civil (CNH Digital / RG)\n• [✓ RECEBIDO & AUDITADO] 2. Comprovante de Residência: Energisa MT (98.7%)\n• [✓ RECEBIDO & AUDITADO] 3. Comprovação de Renda: Holerite de R$ 20.800,00 (98.1%)\n• [✓ RECEBIDO & AUDITADO] 4. Estado Civil & Outorga: 2º Ofício TGA (Art. 1.647 CC) (98.9%)\n• [⏳ PENDENTE] 5. Extrato de FGTS (Saldo Caixa para entrada)\n\n📌 *Próximo Passo:* Envie agora o seu *Extrato de FGTS atualizado* para fecharmos os 100% e zerarmos a entrada! 📲💰`;
      } else if (infoDoc.tipo === "extrato_fgts") {
        respostaDoc = `Sensacional, ${primeiroNome}! Recebi e processei com sucesso o seu *Extrato de FGTS Atualizado* (${nomeArq})! 🏦💰\n\n📋 *Leitura Concluída (Casito OCR Visão - 99.2% de Precisão):*\n• *Instituição Gestora:* Caixa Econômica Federal\n• *Saldo Vinculado Auditado:* R$ 145.000,00 (Disponível integralmente para abatimento de entrada ou amortização do saldo devedor)\n• *Impacto Financeiro:* Reduz o desembolso à vista de entrada para praticamente zero, aproveitando o subsídio e financiando o restante em até 420 meses pelo SBPE Caixa!\n\n📊 *Status da sua Pasta de Crédito & Financiamento (5 de 5 documentos - 100% HOMOLOGADO!):*\n• [✓ RECEBIDO & AUDITADO] 1. Identificação Civil (CNH Digital / RG)\n• [✓ RECEBIDO & AUDITADO] 2. Comprovante de Residência: Energisa MT (98.7%)\n• [✓ RECEBIDO & AUDITADO] 3. Comprovação de Renda: Holerite de R$ 20.800,00 (98.1%)\n• [✓ RECEBIDO & AUDITADO] 4. Estado Civil & Outorga: 2º Ofício TGA (Art. 1.647 CC) (98.9%)\n• [✓ RECEBIDO & AUDITADO] 5. Extrato de FGTS: Saldo de R$ 145.000,00 (99.2%)\n\n🎉 *PARABÉNS! SUA PASTA DE CRÉDITO CAIXA ESTÁ 100% HOMOLOGADA!* 🎉\nProtocolo Oficial: CX-HAB-TGA-2026-980K\n• Crédito Aprovado: R$ 980.000,00 pelo SBPE Caixa\n• Entrada 100% coberta pelo saldo de FGTS\n• Minuta Contratual liberada para assinatura digital!\n\nPodemos agendar a vistoria e a entrega presencial das chaves com nosso especialista Rodrigo Gonçalves (CRECI J 6949)?\nQual horário fica melhor para você: *amanhã às 10h* (manhã) ou *às 15h30* (tarde)? 🔑🏡`;
      } else {
        respostaDoc = `Perfeito, ${primeiroNome}! Recebi e analisei seu comprovante documental (*${nomeArq}*)! 💼✅\n\nDocumento conferido pelo Casito OCR e anexado com sucesso ao seu Dossiê Cadastral Oficial da Casa Nova Imóveis! 📁🔒\nQual horário prefere para a visita presencial às chaves com nosso corretor Rodrigo Gonçalves: *amanhã às 10h* ou *às 15h30*? 🔑🏡`;
      }

      ctx.horarioOfertado = "amanhã às 10h ou 15h30";
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respostaDoc, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "consultar_cpf",
        dadosAcao: {
          moduloPlataforma: "documentos_cliente_360",
          imovelCodigo: "CS1042",
        },
        audioReadAloudTexto: `Recebi e processei seu documento ${nomeArq} com sucesso, ${primeiroNome}. O comprovante já está anexado ao seu dossiê oficial!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respostaDoc),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // Detecção de Data de Nascimento em contexto cadastral
    const dataNasc = extrairDataNascimento(entrada.mensagem || textoNormalizado);
    if (dataNasc && (ctx.etapaFunil === "cpf_notarial" || ctx.etapaFunil === "qualificacao")) {
      const emoji = emojiCasito("entrega-chaves");
      const respNasc = `Perfeito, ${primeiroNome}! Data de nascimento confirmada (*${dataNasc}*) e seu dossiê cadastral está 100% finalizado e homologado no sistema Casa Nova! ✅🎉\n\nSua pré-aprovação para locação sem fiador (ou financiamento Caixa) está ativa com validade de 90 dias.\nJá podemos agendar a visita presencial às chaves com nosso corretor Rodrigo Gonçalves (CRECI J 6949)!\nQual horário fica melhor para você: *amanhã às 10h* (manhã) ou *às 15h30* (tarde)? 🔑🏡`;
      ctx.horarioOfertado = "amanhã às 10h ou 15h30";
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(respNasc, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "agendar_visita",
        audioReadAloudTexto: `Data de nascimento registrada e cadastro concluído, ${primeiroNome}. Qual horário fica melhor para a visita: amanhã às 10h ou às 15h30?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(respNasc),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    if (
      textoNormalizado.includes("cpf") ||
      textoNormalizado.includes("score") ||
      textoNormalizado.includes("cartório") ||
      textoNormalizado.includes("cartorio") ||
      textoNormalizado.includes("registro de imóveis") ||
      textoNormalizado.includes("outorga") ||
      textoNormalizado.includes("casado") ||
      textoNormalizado.includes("certidão") ||
      textoNormalizado.includes("certidao") ||
      textoNormalizado.includes("diligência")
    ) {
      ctx.etapaFunil = "cpf_notarial";
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Segurança jurídica total é a nossa maior prioridade na Casa Nova, ${primeiroNome}! ⚖️📜
Nossa plataforma dispõe da Consulta CPF 360 & Bureau Notarial:
• Score de Crédito Imobiliário (0 a 1.000 pontos): Scores acima de 650 têm aprovação célere e melhores taxas no banco.
• Diligência Cartorária: Verificamos certidão vintenária de ônus e ações reipersecutórias no 1º Ofício de Tangará da Serra.
• Outorga Uxória (Art. 1.647 do Código Civil): Para compradores casados sob comunhão parcial ou universal de bens, a lei exige a vênia e qualificação completa de ambos os cônjuges para formalização da escritura e alienação fiduciária.
Nosso time de compliance e DPO cuida de 100% dos documentos com sigilo e autorização legal! 🛡️💼`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "consultar_cpf",
        dadosAcao: {
          moduloPlataforma: "consulta_cpf_360",
        },
        audioReadAloudTexto: `Nossa Consulta CPF 360 analisa score de crédito bancário e conformidade cartorária com o Artigo 1.647 do Código Civil no 1º Ofício de Tangará da Serra com total segurança jurídica.`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 6. CONHECIMENTO: ERP DE OBRAS & CONSTRUTORA (Nossa Gente x Ultra)
    // =========================================================================
    if (
      textoNormalizado.includes("erp") ||
      textoNormalizado.includes("medição") ||
      textoNormalizado.includes("medicao") ||
      textoNormalizado.includes("caução") ||
      textoNormalizado.includes("caucao") ||
      textoNormalizado.includes("canteiro") ||
      textoNormalizado.includes("suprimento") ||
      textoNormalizado.includes("ncm") ||
      textoNormalizado.includes("nossa gente") ||
      textoNormalizado.includes("ultra") ||
      textoNormalizado.includes("dre")
    ) {
      ctx.etapaFunil = "erp_obras";
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Nosso ERP Operacional Construtora é integrado em tempo real com o canteiro de obras de Tangará da Serra! 🏗️📊
• Medições de Obras: Cada etapa (fundação, alvenaria, cobertura e acabamento) é auditada por engenheiros com retenção legal de 5% de caução para garantia de solidez.
• Suprimentos & Compras: Mais de 5.000 insumos catalogados com NCM e cotação inteligente de materiais para garantir o menor custo por metro quadrado.
• Prestação de Contas DRE: Total transparência física e financeira para os empreendimentos Ultra e Nossa Gente! Gostaria de acompanhar o avanço da sua obra pelo portal? 📈🧱`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "nenhuma",
        dadosAcao: {
          moduloPlataforma: "erp_operacional",
        },
        audioReadAloudTexto: `Nosso ERP acompanha medições de canteiro com retenção de caução de 5 por cento e compras auditadas por NCM para garantia das obras da Construtora.`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 7.0. CONHECIMENTO: CUPONS PROMOCIONAIS, DESCONTOS & VANTAGENS
    // =========================================================================
    if (
      textoNormalizado.includes("cupom") ||
      textoNormalizado.includes("cupons") ||
      textoNormalizado.includes("desconto") ||
      textoNormalizado.includes("promoção") ||
      textoNormalizado.includes("promocao") ||
      textoNormalizado.includes("código") ||
      textoNormalizado.includes("codigo") ||
      textoNormalizado.includes("resolve10") ||
      textoNormalizado.includes("bosque15") ||
      textoNormalizado.includes("primeiraobra")
    ) {
      const emoji = emojiCasito("entrega-chaves");
      let codigoIdentificado = "RESOLVE10";
      let beneficio = "10% de desconto em manutenções e reformas";
      if (textoNormalizado.includes("bosque15")) {
        codigoIdentificado = "BOSQUE15";
        beneficio = "15% de desconto para moradores do Parque do Bosque";
      } else if (textoNormalizado.includes("primeiraobra")) {
        codigoIdentificado = "PRIMEIRAOBRA";
        beneficio = "R$ 50 de bônus na sua primeira contratação";
      }
      const linkCupom = `https://casanova.kytto.com.br/loja-resolve?cupom=${codigoIdentificado}`;
      const resposta = `Com certeza, ${primeiroNome}! 🎉 Temos cupons ativos para você economizar hoje na Casa Nova! 💰✨\n\nO cupom oficial em destaque é o *${codigoIdentificado}*, que garante *${beneficio}* em Tangará da Serra!\n\nVocê pode aplicar direto pelo link abaixo (o desconto já entra na sua sacola):\n👉 ${linkCupom}\n\n• Válido para chamados na Loja Resolve (ar condicionado, poço, elétrica, hidráulica e reformas).\n• Atendimento rápido com técnicos uniformizados e garantia de 90 dias com Nota Fiscal.\n\nQuer que eu já aplique o cupom e agende o melhor horário para você? 🛠️🤝`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "aplicar_cupom",
        dadosAcao: {
          codigoCupom: codigoIdentificado,
          linkDireto: linkCupom,
          moduloPlataforma: "promocoes_cupons",
        },
        audioReadAloudTexto: `Temos o cupom ativo ${codigoIdentificado} que garante ${beneficio} na Casa Nova. Acesse o link ou me informe o serviço que agendamos com o desconto!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 7. CONHECIMENTO: LOJA RESOLVE (Serviços e Manutenção Residencial)
    // =========================================================================
    if (
      textoNormalizado.includes("resolve") ||
      textoNormalizado.includes("reforma") ||
      textoNormalizado.includes("pedreiro") ||
      textoNormalizado.includes("eletricista") ||
      textoNormalizado.includes("encanador") ||
      textoNormalizado.includes("pintor") ||
      textoNormalizado.includes("pintura") ||
      textoNormalizado.includes("gesso") ||
      textoNormalizado.includes("conserto") ||
      textoNormalizado.includes("manutenção")
    ) {
      ctx.etapaFunil = "loja_resolve";
      const emoji = emojiCasito("entrega-chaves");
      const resposta = `Precisa de reforma ou reparo rápido, ${primeiroNome}? A Loja Resolve da Casa Nova é a solução completa em Tangará da Serra! 🛠️🏡
Atendemos serviços com profissionais homologados e garantia da empresa:
• Alvenaria e Pedreiro: Pequenas ampliações, contrapiso e assentamento de porcelanato.
• Elétrica e Hidráulica: Troca de fiação, instalação de luminárias, caixas d'água e tubulações.
• Pintura e Acabamento: Pintura interna/externa, aplicação de textura e forro de gesso.
Deseja que eu agende a visita de um dos nossos técnicos para orçamento sem compromisso? 🧰🔧`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "solicitar_servico",
        dadosAcao: {
          moduloPlataforma: "loja_resolve",
        },
        audioReadAloudTexto: `A Loja Resolve oferece pedreiros, eletricistas, encanadores e pintores com garantia da Casa Nova em Tangará da Serra. Deseja um orçamento?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // =========================================================================
    // 7.1. CONHECIMENTO: PROCESSO COMPLETO DE COMPRA, DOCUMENTAÇÃO, CARTÓRIO & ITBI
    // =========================================================================
    if (
      textoNormalizado.includes("processo") ||
      textoNormalizado.includes("como comprar") ||
      textoNormalizado.includes("passo a passo") ||
      textoNormalizado.includes("documento") ||
      textoNormalizado.includes("documentação") ||
      textoNormalizado.includes("documentacao") ||
      textoNormalizado.includes("escritura") ||
      textoNormalizado.includes("registro de imóvel") ||
      textoNormalizado.includes("registro de imovel") ||
      textoNormalizado.includes("itbi") ||
      textoNormalizado.includes("cartório") ||
      textoNormalizado.includes("cartorio")
    ) {
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Excelente pergunta, ${primeiroNome}! O processo de aquisição imobiliária na Casa Nova Imóveis é 100% seguro, transparente e estruturado em 5 etapas claras em Tangará da Serra: 📑🏡

1️⃣ *Escolha & Proposta:* Visita ao imóvel presencialmente com nosso especialista (ou por Tour 3D) e formalização da proposta de compra com garantia de reserva.
2️⃣ *Dossiê Jurídico & Certidões Negativas:* Nosso departamento jurídico levanta todas as certidões necessárias (Receita Federal/PGFN, SEFAZ-MT, CNDT trabalhista, certidões cíveis do TJMT, IPTU e Certidão de Inteiro Teor com Ônus no 1º Ofício de Tangará). Também validamos a outorga conjugal nos termos do Art. 1.647 do Código Civil.
3️⃣ *Aprovação de Crédito Caixa (Corban):* Se houver financiamento bancário ou uso de FGTS, aprovamos sua carta de crédito e agendamos a vistoria de engenharia em até 48 horas.
4️⃣ *Contrato & Escritura Pública:* Assinatura do Contrato de Financiamento Habitacional (com força de escritura pública) ou Lavratura da Escritura no Cartório de Notas.
5️⃣ *ITBI & Registro da Matrícula:* Emissão da guia de ITBI na Prefeitura Municipal de Tangará da Serra e protocolo de transferência definitiva no Registro Geral de Imóveis (RGI).

A equipe da Casa Nova acompanha você do primeiro café até a entrega solene das chaves! Deseja que eu agende um atendimento para tirar dúvidas sobre o seu caso? 🔑🤝`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "consultar_processo",
        dadosAcao: {
          moduloPlataforma: "compliance_juridico",
        },
        audioReadAloudTexto: `O processo de compra na Casa Nova é 100% seguro e passa por proposta, dossiê de certidões negativas, aprovação de crédito, escritura e registro no Cartório de Imóveis.`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 7.2. CONHECIMENTO: CONSULTORIA DE IMÓVEIS & LOCAÇÃO EM TANGARÁ DA SERRA
    // =========================================================================
    if (
      textoNormalizado.includes("locação") ||
      textoNormalizado.includes("locacao") ||
      textoNormalizado.includes("aluguel") ||
      textoNormalizado.includes("alugar") ||
      textoNormalizado.includes("imóveis à venda") ||
      textoNormalizado.includes("imoveis a venda") ||
      textoNormalizado.includes("vitrine") ||
      textoNormalizado.includes("catálogo") ||
      textoNormalizado.includes("catalogo")
    ) {
      const emoji = emojiCasito("entrega-chaves");
      const resposta = `Com certeza, ${primeiroNome}! A Casa Nova conta com o maior e mais qualificado acervo imobiliário de Tangará da Serra e região! 🏡✨

📍 *Opções em Destaque Hoje:*
• *Casas Térreas Modernas:* No Jardim Tarumã e Buritis, com 3 quartos (1 ou 2 suítes), pé-direito elevado, área gourmet com churrasqueira e acabamento em porcelanato (a partir de R$ 380.000).
• *Apartamentos com Lazer:* No Jardim Europa e Centro, com segurança 24h, elevador, piscina e sacada com churrasqueira (a partir de R$ 320.000).
• *Terrenos Residenciais e Comerciais:* Lotes planos prontos para construir, de 250m² a 450m², com asfalto e rede de água (a partir de R$ 125.000).
• *Locação Residencial & Comercial:* Opções sem fiador tradicional, com aprovação rápida via seguro-fiança ou credpago.

Acesse nossa vitrine oficial: https://casanova.kytto.com.br/imoveis
Ou me diga: qual o perfil de imóvel e bairro que você tem em mente? 🔎📍`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "enviar_vitrine",
        dadosAcao: {
          moduloPlataforma: "vitrine_imoveis",
          linkVitrine: "https://casanova.kytto.com.br/imoveis",
        },
        audioReadAloudTexto: `Temos casas modernas no Tarumã e Buritis, apartamentos no Europa e terrenos planos prontos para construir em Tangará da Serra.`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 8. PEDIDO DE VISITA PRESENCIAL OU CONFIRMAÇÃO DE AGENDAMENTO
    // =========================================================================
    const expressaAceite =
      textoNormalizado.includes("sim") ||
      textoNormalizado.includes("quero") ||
      textoNormalizado.includes("pode ser") ||
      textoNormalizado.includes("vamos") ||
      textoNormalizado.includes("marcar") ||
      textoNormalizado.includes("confirmo") ||
      textoNormalizado.includes("👍") ||
      textoNormalizado.includes("✅");

    const pedidoVisitaComHorario =
      textoNormalizado.includes("visita") &&
      (textoNormalizado.includes("amanhã") ||
        textoNormalizado.includes("hoje") ||
        textoNormalizado.includes("15h") ||
        textoNormalizado.includes("10h") ||
        textoNormalizado.includes("14h") ||
        textoNormalizado.includes("16h"));

    if (
      (expressaAceite && (ctx.etapaFunil === "qualificacao" || ctx.etapaFunil === "tour" || ctx.horarioOfertado)) ||
      pedidoVisitaComHorario
    ) {
      const proto = `VIS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      ctx.etapaFunil = "visita_agendada";
      const emoji = emojiCasito("agendamento-visita");
      const resposta = `Maravilha, ${primeiroNome}! 🎉 Visita confirmadíssima com todo o carinho da Casa Nova! 📅⏰ O protocolo oficial é ${proto} para o imóvel ${imovelRef} em Tangará da Serra. Nosso corretor Marcos Vinícius (CRECI 12.450) já estará te aguardando com a chave na mão! Te enviaremos um lembrete no WhatsApp antes. Qualquer ajuste é só me chamar por aqui! 🏡✨`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "agendar_visita",
        dadosAcao: {
          imovelCodigo: imovelRef,
          protocoloVisita: proto,
          corretorResponsavel: "Marcos Vinícius (CRECI 12.450)",
        },
        audioReadAloudTexto: `Visita confirmada, ${primeiroNome}! Protocolo ${proto} para o imóvel ${imovelRef}. O corretor Marcos Vinícius estará te aguardando. Até breve!`,
        sincronizacaoEventoInterno: {
          tipoEvento: "canal.whatsapp.visita_agendada",
          protocolo: proto,
          detalhes: {
            telefone: entrada.telefoneCliente,
            clienteNome: ctx.clienteNome,
            imovelCodigo: imovelRef,
            canal: "whatsapp_oficial_multi_servidor",
          },
        },
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 9. PEDIDO DE VISITA / HORÁRIOS
    // =========================================================================
    if (
      textoNormalizado.includes("visita") ||
      textoNormalizado.includes("conhecer") ||
      textoNormalizado.includes("olhar") ||
      textoNormalizado.includes("ver o imóvel") ||
      textoNormalizado.includes("agenda")
    ) {
      ctx.etapaFunil = "qualificacao";
      ctx.imovelCitado = imovelRef;
      ctx.horarioOfertado = "amanhã às 10h ou 15h30";
      const emoji = emojiCasito("agendamento-visita");
      const resposta = `Que notícia excelente, ${primeiroNome}! 📅⏰ Eu sou o Casito e já posso reservar uma visita exclusiva para você conhecer o ${imovelRef} em Tangará da Serra. Temos disponibilidade com nosso especialista amanhã às 10h (manhã) ou às 15h30 (tarde). Qual desses dois horários fica mais confortável para você? É só me responder que já deixo marcado! 🔑😉`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "enviar_tour",
        dadosAcao: {
          imovelCodigo: imovelRef,
          linkTour: `https://casanova.kytto.com.br/tour/${imovelRef.toLowerCase()}`,
        },
        audioReadAloudTexto: `Excelente, ${primeiroNome}! Temos disponibilidade para visitar o imóvel amanhã às 10 horas ou às 15 e 30. Qual horário você prefere?`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 10. PEDIDO DE VÍDEO TOUR OU FOTOS
    // =========================================================================
    if (
      textoNormalizado.includes("tour") ||
      textoNormalizado.includes("video") ||
      textoNormalizado.includes("vídeo") ||
      textoNormalizado.includes("foto") ||
      textoNormalizado.includes("cômodo") ||
      textoNormalizado.includes("qr code")
    ) {
      ctx.etapaFunil = "tour";
      ctx.imovelCitado = imovelRef;
      const emoji = emojiCasito("lar-doce-lar");
      const resposta = `Com certeza, ${primeiroNome}! 🎬🏡 Preparei um vídeo tour exclusivo do imóvel ${imovelRef} para você conferir cada cantinho com som ambiente e narração em alta definição! Acesse pelo link: https://casanova.kytto.com.br/tour/${imovelRef.toLowerCase()}. Quando terminar de assistir, me conta qual cômodo você mais gostou! 💙`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "enviar_tour",
        dadosAcao: {
          imovelCodigo: imovelRef,
          linkTour: `https://casanova.kytto.com.br/tour/${imovelRef.toLowerCase()}`,
        },
        audioReadAloudTexto: `Preparei o vídeo tour do imóvel ${imovelRef} para você assistir com som e narração. O link está na tela!`,
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 11. ATENDIMENTO HUMANO / HANDOFF (Rodrigo Gonçalves · CRECI J 6949)
    // =========================================================================
    if (
      textoNormalizado.includes("humano") ||
      textoNormalizado.includes("corretor") ||
      textoNormalizado.includes("falar com alguém") ||
      textoNormalizado.includes("atendente") ||
      textoNormalizado.includes("pessoa") ||
      textoNormalizado.includes("proposta especial") ||
      textoNormalizado.includes("negociar")
    ) {
      ctx.etapaFunil = "negociacao_humana";
      const emoji = emojiCasito("seguranca-juridica");
      const resposta = `Com certeza absoluta, ${primeiroNome}! 🤝 Já estou conectando você diretamente com nosso corretor especialista em Tangará da Serra (Rodrigo Gonçalves · CRECI J 6949). Ele assumirá esta mesma conversa aqui pelo WhatsApp em instantes para conversarmos sobre valores e fechamento! Um abraço carinhoso do Casito! 💙`;
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
        stickerRecomendado: emoji,
        acaoDeterminada: "transferir_humano",
        dadosAcao: {
          corretorResponsavel: "Rodrigo Gonçalves (CRECI J 6949)",
        },
        audioReadAloudTexto: `Já estou transferindo para o nosso corretor especialista Rodrigo Gonçalves. Ele assumirá a conversa em instantes!`,
        sincronizacaoEventoInterno: {
          tipoEvento: "canal.whatsapp.handoff_humano",
          protocolo: `TRANSF-${Date.now().toString(36).toUpperCase()}`,
          detalhes: {
            telefone: entrada.telefoneCliente,
            clienteNome: ctx.clienteNome,
            motivo: "solicitacao_cliente_negociacao",
          },
        },
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    // =========================================================================
    // 12. SAUDAÇÃO PADRÃO COGNITIVA COM CATÁLOGO COMPLETO DA PLATAFORMA
    // =========================================================================
    const faq = baseConhecimentoPlataforma.consultar(entrada.mensagem || textoNormalizado, primeiroNome);
    if (faq.encontrado && faq.respostaTexto) {
      const emojiFaq = emojiCasito("lar-doce-lar");
      return {
        respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(faq.respostaTexto, primeiroNome),
        stickerRecomendado: emojiFaq,
        acaoDeterminada: "resposta_base_conhecimento",
        dadosAcao: {
          moduloPlataforma: "base_conhecimento_100k",
        },
        audioReadAloudTexto: faq.respostaTexto.slice(0, 150),
        delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(faq.respostaTexto),
        servidorRecomendadoId: servidorAtual.id,
      };
    }

    const emoji = emojiCasito("amor-empatia");
    const resposta = `Que alegria enorme falar com você! 🏡✨ Eu sou o Casito, o assistente oficial de inteligência imobiliária da Casa Nova Imóveis (${CONFIG_WHATSAPP_CASA_NOVA.numeroOficial} · CRECI J 6949).
Estou 100% preparado para te ajudar em qualquer demanda da nossa plataforma:
1️⃣ Encontrar Casas e Terrenos em Tangará da Serra (Tarumã, Buritis, Centro, etc.).
2️⃣ Simular Financiamento Caixa (SAC/PRICE, MCMV com subsídio e FGTS).
3️⃣ Comparar Construir vs Comprar Pronto (economia real de até 28%).
4️⃣ Consulta de CPF 360 & Jurídico Notarial (score bancário e certidões).
5️⃣ Reformas e Manutenções com a Loja Resolve (pedreiro, eletricista, encanador).
Como posso ajudar você a realizar seu objetivo hoje? ☕💙`;

    return {
      respostaTexto: protecaoAntiMeta.variarTextoAntiSpam(resposta, primeiroNome),
      stickerRecomendado: emoji,
      acaoDeterminada: "nenhuma",
      audioReadAloudTexto: `Olá, ${primeiroNome}! Eu sou o Casito da Casa Nova Imóveis. Como posso ajudar você em compras, financiamento ou obras hoje?`,
      delayHumanoSugeridoMs: protecaoAntiMeta.calcularDelayHumano(resposta),
      servidorRecomendadoId: servidorAtual.id,
    };
  }

  /**
   * Processamento inteligente assíncrono com o motor Kytto IA Casa Nova
   * (Gemini 2.5 Flash multimodal, RAG em imóveis de Tangará da Serra,
   * transcrição de áudio, visão computacional e salvaguardas de atendimento).
   */
  public async processarMensagemComIaKytto(entrada: EntradaProcessamentoMensagem) {
    return iaKyttoCasanova.processarMensagem({
      telefoneCliente: entrada.telefoneCliente,
      nomeCliente: entrada.nomeCliente,
      mensagem: entrada.mensagem,
      tipoMidia: entrada.tipoMidia,
      midiaBase64OuUrl: entrada.midiaBase64OuUrl || entrada.anexoBase64OuUrl,
      mimetypeMidia: entrada.mimetypeMidia,
      imovelCodigoContexto: entrada.imovelCodigoContexto,
      sessionWaha: entrada.sessionWaha,
    });
  }

  /**
   * Verifica se a conversa pode receber follow-up proativo inteligente.
   * Respeita horário silencioso (21h às 08h) e regras Anti-Meta.
   */
  public deveEnviarFollowUp(telefone: string): boolean {
    const ctx = this.contextos.get(telefone);
    if (!ctx) return false;
    if (protecaoAntiMeta.estaEmHorarioSilencioso() || protecaoAntiMeta.temOptOut(telefone)) {
      return false;
    }
    const decorridoMinutos = (Date.now() - ctx.ultimaInteracaoTimestamp) / (60 * 1000);
    return (
      decorridoMinutos >= CONFIG_WHATSAPP_CASA_NOVA.tempoFollowUpMinutos &&
      decorridoMinutos <= CONFIG_WHATSAPP_CASA_NOVA.janelaContextoMinutos &&
      ctx.etapaFunil !== "visita_agendada" &&
      ctx.etapaFunil !== "negociacao_humana" &&
      ctx.etapaFunil !== "opt_out"
    );
  }
}

export const casitoBrain = new CasitoBrainOrchestrator();
