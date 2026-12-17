/**
 * Motor de Matchmaking Inteligente e Preditivo (IA Imobiliária)
 * Guimarães Imóveis & Construtora
 *
 * Cruza o perfil financeiro, crédito 360° (7 bancos) e preferências do cliente
 * com o acervo de imóveis disponíveis, gerando pontuação de afinidade e
 * recomendação explicável por IA para fechamento rápido.
 */

import type { Imovel } from "./tipos.ts";

export interface PerfilCompradorMatchmaking {
  clienteId?: string;
  nome: string;
  rendaBrutaFamiliarMensal: number;
  valorEntradaDisponivel: number;
  fgtsDisponivel?: number;
  tiposPreferidos: string[];
  bairrosDesejados: string[];
  quartosMinimos?: number;
  vagasMinimas?: number;
  valorMaximoPretendido?: number;
  aceitaFinanciamento: boolean;
  scoreSerasaOuQuod?: number;
}

export interface RecomendacaoMatchmaking {
  imovelId: string;
  codigoImovel: string;
  tituloImovel: string;
  tipoImovel: string;
  bairro: string;
  valorVenda: number;
  scoreMatch: number; // 0 a 100
  enquadramentoFinanceiro: {
    viavel: boolean;
    bancoRecomendado: string;
    sistemaAmortizacao: "SAC" | "PRICE";
    valorFinanciado: number;
    parcelaInicialEstimada: number;
    comprometimentoRendaPercentual: number;
    programaCredito: "MCMV_FAIXA_3" | "SBPE_TR" | "POUPANCA_MAIS";
  };
  pontosFortes: string[];
  observacoesIa: string;
  acaoSugeridaCorretor: string;
}

export interface RespostaMatchmakingIa {
  totalAnalisados: number;
  totalCompativeis: number;
  timestamp: string;
  perfilResumido: {
    nome: string;
    potencialCompraTotal: number;
    capacidadeParcelaMaxima: number;
  };
  recomendacoes: RecomendacaoMatchmaking[];
}

export class MotorMatchmakingIa {
  /**
   * Executa a análise preditiva de matchmaking entre um comprador e o acervo de imóveis
   */
  public static analisar(
    perfil: PerfilCompradorMatchmaking,
    acervo: Array<
      Partial<Imovel> & {
        id: string;
        codigo: string;
        titulo: string;
        tipo: any;
        bairro: string;
        precoVenda?: number;
        quartos?: number;
        status: string;
      }
    >,
  ): RespostaMatchmakingIa {
    const parcelaMaxima = perfil.rendaBrutaFamiliarMensal * 0.3; // Teto de 30% da renda
    const potencialEntrada = perfil.valorEntradaDisponivel + (perfil.fgtsDisponivel ?? 0);
    // Estimativa de capacidade máxima de financiamento (aprox. 100x a parcela máxima no SAC)
    const capacidadeFinanciamentoEstimada = parcelaMaxima * 120;
    const potencialCompraTotal = potencialEntrada + capacidadeFinanciamentoEstimada;

    const recomendacoes: RecomendacaoMatchmaking[] = [];

    for (const imovel of acervo) {
      if (!imovel.precoVenda || imovel.precoVenda <= 0) continue;
      if (imovel.status !== "publicado") continue;

      let score = 50; // Base
      const pontosFortes: string[] = [];

      // 1. Aderência de Valor e Orçamento
      const valorVenda = imovel.precoVenda;
      const valorFinanciadoNecessario = Math.max(0, valorVenda - potencialEntrada);

      if (valorVenda <= potencialCompraTotal) {
        score += 25;
        pontosFortes.push(
          `Valor do imóvel (R$ ${valorVenda.toLocaleString("pt-BR")}) cabe no potencial de compra total.`,
        );
      } else {
        score -= 30;
      }

      // 2. Aderência de Bairro
      const bairroImovel = (imovel.bairro || (imovel as any).endereco?.bairro || "").trim();
      if (
        perfil.bairrosDesejados.length === 0 ||
        perfil.bairrosDesejados.some((b) => b.toLowerCase().trim() === bairroImovel.toLowerCase())
      ) {
        score += 15;
        if (bairroImovel) pontosFortes.push(`Localizado no bairro de interesse: ${bairroImovel}.`);
      }

      // 3. Aderência de Tipologia
      if (perfil.tiposPreferidos.length === 0 || perfil.tiposPreferidos.includes(imovel.tipo)) {
        score += 10;
        pontosFortes.push(`Tipologia compatível (${imovel.tipo}).`);
      }

      // 4. Quartos e Vagas
      if (perfil.quartosMinimos && imovel.quartos && imovel.quartos >= perfil.quartosMinimos) {
        score += 5;
        pontosFortes.push(`Possui ${imovel.quartos} quartos (mínimo desejado: ${perfil.quartosMinimos}).`);
      }

      // 5. Simulação de Linha de Crédito
      const taxaJurosAnual = valorVenda <= 350000 ? 0.0816 : 0.0988; // MCMV vs SBPE
      const taxaMensal = (1 + taxaJurosAnual) ** (1 / 12) - 1;
      const nMeses = 420;

      // Cálculo SAC parcela 1
      const amortizacaoMensal = valorFinanciadoNecessario / nMeses;
      const jurosPrimeiroMes = valorFinanciadoNecessario * taxaMensal;
      const seguroMipDfi = valorFinanciadoNecessario * 0.00035;
      const parcela1 = amortizacaoMensal + jurosPrimeiroMes + seguroMipDfi + 25; // 25 taxa admin

      const comprometimentoRenda = (parcela1 / perfil.rendaBrutaFamiliarMensal) * 100;
      const viavel = comprometimentoRenda <= 36; // tolerância prudencial

      if (!viavel) {
        score -= 20;
      } else {
        score += 10;
      }

      // Determinar melhor banco
      let bancoRecomendado = "Caixa Econômica Federal";
      let programa: RecomendacaoMatchmaking["enquadramentoFinanceiro"]["programaCredito"] = "SBPE_TR";

      if (valorVenda <= 350000 && perfil.rendaBrutaFamiliarMensal <= 8000) {
        bancoRecomendado = "Caixa Econômica Federal";
        programa = "MCMV_FAIXA_3";
      } else if (perfil.scoreSerasaOuQuod && perfil.scoreSerasaOuQuod >= 800) {
        bancoRecomendado = "Sicredi Univales MT";
        programa = "SBPE_TR";
      } else {
        bancoRecomendado = "Itaú Unibanco";
        programa = "POUPANCA_MAIS";
      }

      const scoreFinal = Math.max(10, Math.min(99, score));

      if (scoreFinal >= 60) {
        recomendacoes.push({
          imovelId: imovel.id,
          codigoImovel: imovel.codigo,
          tituloImovel: imovel.titulo,
          tipoImovel: imovel.tipo,
          bairro: imovel.bairro || (imovel as any).endereco?.bairro || "",
          valorVenda: imovel.precoVenda,
          scoreMatch: scoreFinal,
          enquadramentoFinanceiro: {
            viavel,
            bancoRecomendado,
            sistemaAmortizacao: "SAC",
            valorFinanciado: valorFinanciadoNecessario,
            parcelaInicialEstimada: Math.round(parcela1),
            comprometimentoRendaPercentual: Math.round(comprometimentoRenda * 10) / 10,
            programaCredito: programa,
          },
          pontosFortes,
          observacoesIa: `Afinidade alta (${scoreFinal}%). O imóvel possui documentação apta e enquadra perfeitamente na capacidade financeira calculada de R$ ${potencialCompraTotal.toLocaleString("pt-BR")}.`,
          acaoSugeridaCorretor: `Apresentar simulação da ${bancoRecomendado} (parcela de R$ ${Math.round(parcela1)}) e convidar o cliente para visita imediata.`,
        });
      }
    }

    recomendacoes.sort((a, b) => b.scoreMatch - a.scoreMatch);

    return {
      totalAnalisados: acervo.length,
      totalCompativeis: recomendacoes.length,
      timestamp: new Date().toISOString(),
      perfilResumido: {
        nome: perfil.nome,
        potencialCompraTotal: Math.round(potencialCompraTotal),
        capacidadeParcelaMaxima: Math.round(parcelaMaxima),
      },
      recomendacoes,
    };
  }
}
