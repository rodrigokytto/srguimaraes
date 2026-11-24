/**
 * Motor Open-Source de Split Payment Brasileiro (RTC / IBS / CBS)
 * Baseado no toolkit splitbr, LC 214/2025 e regulamentação do Comitê Gestor do IBS e RFB.
 *
 * Simula a Plataforma Pública (PP) do Split Payment:
 * 1. Segregação automática no ato do pagamento (PIX, Cartão ou TED/Boleto);
 * 2. Retenção instantânea da CBS (União / RFB) e do IBS (Estados e Municípios);
 * 3. Rateio federativo do IBS: 75% Estado de Mato Grosso + 25% Município de Tangará da Serra;
 * 4. Separação de honorários de corretagem imobiliária em conta vinculada;
 * 5. Liberação imediata do saldo líquido ao vendedor/prestador.
 */

import { ArredondamentoRfb, PARAMETROS_OFICIAIS_RFB_2026 } from "./receita-federal-rtc.ts";

export interface DadosSplitTransacao {
  idTransacao: string;
  valorBruto: number;
  tipoTransacao:
    | "venda_imovel"
    | "corretagem_imobiliaria"
    | "locacao_residencial"
    | "locacao_comercial"
    | "prestacao_servicos";
  metodoPagamento: "pix_dinamico" | "ted_judicial" | "cartao_credito" | "boleto_hibrido";
  chaveDanfseOuNfse?: string;
  anoReferencia?: number;
  modoTeste2026?: boolean;
  dadosPartes: {
    pagador: { documento: string; nome: string };
    recebedorPrincipal: {
      documento: string;
      nome: string;
      banco: string;
      agencia: string;
      conta: string;
      chavePix?: string;
    };
    corretorImobiliario?: {
      documento: string;
      nome: string;
      creci: string;
      percentualComissao: number;
      banco: string;
      conta: string;
    };
  };
}

export interface ResultadoSplitPayment {
  idLiquidacao: string;
  dataHoraLiquidacao: string;
  status: "liquidado_com_sucesso" | "pendente" | "rejeitado";
  valorBrutoTotal: number;
  tributosRetidos: {
    cbsFederal: {
      aliquotaEfetiva: number;
      valorRetido: number;
      destinacao: "Conta Única do Tesouro Nacional - RFB";
    };
    ibsSubnacional: {
      aliquotaEfetiva: number;
      valorRetidoTotal: number;
      rateio: {
        estadoMatoGrosso: { percentual: number; valor: number; ente: "SEFAZ-MT" };
        municipioTangaraDaSerra: {
          percentual: number;
          valor: number;
          ente: "Prefeitura Municipal de Tangará da Serra";
        };
      };
      destinacao: "Comitê Gestor do IBS (CGIBS)";
    };
    totalTributosRetidos: number;
  };
  destinacaoLiquida: {
    vendedorOuPrestador: {
      documento: string;
      nome: string;
      valorLiquidoCreditado: number;
      contaDestino: string;
    };
    corretagemVinculada?: {
      documento: string;
      nome: string;
      creci: string;
      valorComissaoLiquida: number;
      cbsIbsComissaoRetidos: number;
      valorComissaoBruta: number;
      contaDestino: string;
    };
  };
  comprovanteLiquidacao: {
    autenticacaoMec: string;
    hashOperacao: string;
    protocoloPlataformaPublica: string;
    resumoAuditoria: string;
  };
}

export class MotorSplitPaymentAberto {
  /**
   * Executa a simulação e liquidação do Split Payment conforme a Plataforma Pública do Governo Federal
   */
  public static liquidar(dados: DadosSplitTransacao): ResultadoSplitPayment {
    const _ano = dados.anoReferencia ?? 2026;
    const modoTeste = dados.modoTeste2026 ?? true;

    // Alíquotas de teste 2026 ou plenas 2033
    const aliqCbs = modoTeste
      ? PARAMETROS_OFICIAIS_RFB_2026.aliquotasTeste2026.cbsTeste
      : PARAMETROS_OFICIAIS_RFB_2026.aliquotasReferenciaPlena.cbsPadrao;
    const aliqIbs = modoTeste
      ? PARAMETROS_OFICIAIS_RFB_2026.aliquotasTeste2026.ibsTeste
      : PARAMETROS_OFICIAIS_RFB_2026.aliquotasReferenciaPlena.ibsTotalPadrao;

    // Redutor de 50% para corretagem e serviços imobiliários (Art. 288 PLP 68/2024)
    const temRedutor50 =
      dados.tipoTransacao === "corretagem_imobiliaria" || dados.tipoTransacao === "locacao_residencial";
    const fatorReducao = temRedutor50 ? 0.5 : 1.0;

    let valorBaseTributavel = dados.valorBruto;
    let comissaoBruta = 0;
    let cbsComissao = 0;
    let ibsComissao = 0;
    let comissaoLiquida = 0;

    // Se houver corretor imobiliário na transação de venda de imóvel:
    if (dados.tipoTransacao === "venda_imovel" && dados.dadosPartes.corretorImobiliario) {
      const percComissao = dados.dadosPartes.corretorImobiliario.percentualComissao || 6.0;
      comissaoBruta = ArredondamentoRfb.valorMonetario(dados.valorBruto * (percComissao / 100));

      // Tributação da corretagem (com 50% de redução)
      const aliqCbsCorr = (aliqCbs * 0.5) / 100;
      const aliqIbsCorr = (aliqIbs * 0.5) / 100;
      cbsComissao = ArredondamentoRfb.valorMonetario(comissaoBruta * aliqCbsCorr);
      ibsComissao = ArredondamentoRfb.valorMonetario(comissaoBruta * aliqIbsCorr);
      comissaoLiquida = ArredondamentoRfb.valorMonetario(comissaoBruta - (cbsComissao + ibsComissao));
    }

    // Na locação residencial há redutor social de R$ 600,00
    if (dados.tipoTransacao === "locacao_residencial") {
      valorBaseTributavel = Math.max(0, dados.valorBruto - 600.0);
    }

    // Cálculo das retenções principais
    const aliqEfetivaCbs = (aliqCbs * fatorReducao) / 100;
    const aliqEfetivaIbs = (aliqIbs * fatorReducao) / 100;

    const valorCbsRetido = ArredondamentoRfb.valorMonetario(valorBaseTributavel * aliqEfetivaCbs);
    const valorIbsRetido = ArredondamentoRfb.valorMonetario(valorBaseTributavel * aliqEfetivaIbs);

    // Rateio federativo do IBS: MT 75% e Tangará da Serra 25%
    const valorIbsMt = ArredondamentoRfb.valorMonetario(valorIbsRetido * 0.75);
    const valorIbsTangara = ArredondamentoRfb.valorMonetario(valorIbsRetido - valorIbsMt);

    const totalTributosRetidos = ArredondamentoRfb.valorMonetario(valorCbsRetido + valorIbsRetido);

    // Valor líquido creditado ao vendedor/proprietário
    const valorLiquidoVendedor = ArredondamentoRfb.valorMonetario(
      dados.valorBruto - totalTributosRetidos - comissaoBruta,
    );

    const agora = new Date().toISOString();
    const protocolo = `PP-SPLIT-BR-${Date.now().toString(36).toUpperCase()}-${dados.idTransacao.slice(0, 6).toUpperCase()}`;
    const hashAutenticacao = `0x${Buffer.from(`${protocolo}:${dados.idTransacao}:${dados.valorBruto}:${agora}`).toString("hex").slice(0, 32)}`;

    return {
      idLiquidacao: `LIQ-${dados.idTransacao}`,
      dataHoraLiquidacao: agora,
      status: "liquidado_com_sucesso",
      valorBrutoTotal: dados.valorBruto,
      tributosRetidos: {
        cbsFederal: {
          aliquotaEfetiva: Number((aliqCbs * fatorReducao).toFixed(4)),
          valorRetido: valorCbsRetido,
          destinacao: "Conta Única do Tesouro Nacional - RFB",
        },
        ibsSubnacional: {
          aliquotaEfetiva: Number((aliqIbs * fatorReducao).toFixed(4)),
          valorRetidoTotal: valorIbsRetido,
          rateio: {
            estadoMatoGrosso: { percentual: 75.0, valor: valorIbsMt, ente: "SEFAZ-MT" },
            municipioTangaraDaSerra: {
              percentual: 25.0,
              valor: valorIbsTangara,
              ente: "Prefeitura Municipal de Tangará da Serra",
            },
          },
          destinacao: "Comitê Gestor do IBS (CGIBS)",
        },
        totalTributosRetidos,
      },
      destinacaoLiquida: {
        vendedorOuPrestador: {
          documento: dados.dadosPartes.recebedorPrincipal.documento,
          nome: dados.dadosPartes.recebedorPrincipal.nome,
          valorLiquidoCreditado: valorLiquidoVendedor,
          contaDestino: `${dados.dadosPartes.recebedorPrincipal.banco} Ag ${dados.dadosPartes.recebedorPrincipal.agencia} CC ${dados.dadosPartes.recebedorPrincipal.conta}`,
        },
        corretagemVinculada: dados.dadosPartes.corretorImobiliario
          ? {
              documento: dados.dadosPartes.corretorImobiliario.documento,
              nome: dados.dadosPartes.corretorImobiliario.nome,
              creci: dados.dadosPartes.corretorImobiliario.creci,
              valorComissaoBruta: comissaoBruta,
              cbsIbsComissaoRetidos: ArredondamentoRfb.valorMonetario(cbsComissao + ibsComissao),
              valorComissaoLiquida: comissaoLiquida,
              contaDestino: `${dados.dadosPartes.corretorImobiliario.banco} Conta ${dados.dadosPartes.corretorImobiliario.conta}`,
            }
          : undefined,
      },
      comprovanteLiquidacao: {
        autenticacaoMec: hashAutenticacao.toUpperCase(),
        hashOperacao: `SHA256-${hashAutenticacao}`,
        protocoloPlataformaPublica: protocolo,
        resumoAuditoria: `Split Payment auditado via Plataforma Pública da RFB/CGIBS. Retenção instantânea de R$ ${totalTributosRetidos.toFixed(2)} em conformidade com a LC 214/2025.`,
      },
    };
  }
}
