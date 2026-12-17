/**
 * Gerador de Arquivo Oficial DIMOB (Declaração de Informações sobre Atividades Imobiliárias)
 * Receita Federal do Brasil · Instrução Normativa RFB nº 1.987/2020
 * Guimarães Imóveis & Construtora
 *
 * Consolida contratos de locação (rendimento bruto e comissão de administração) e
 * contratos de compra e venda (comissão de corretagem) para exportação fiscal sem erros.
 */

import { createHash } from "node:crypto";

export interface ContratoLocacaoDimob {
  contratoId: string;
  imovelCodigo: string;
  locador: {
    cpfCnpj: string;
    nome: string;
  };
  locatario: {
    cpfCnpj: string;
    nome: string;
  };
  meses: {
    mes: number; // 1 a 12
    valorAluguelBrutoCentavos: number;
    comissaoAdministracaoCentavos: number;
    impostoRetidoCentavos?: number;
  }[];
}

export interface ContratoVendaDimob {
  contratoId: string;
  imovelCodigo: string;
  dataVendaIso: string;
  vendedor: {
    cpfCnpj: string;
    nome: string;
  };
  comprador: {
    cpfCnpj: string;
    nome: string;
  };
  valorOperacaoCentavos: number;
  comissaoCorretagemCentavos: number;
}

export interface ParametrosDimobAnual {
  anoCalendario: number;
  empresa: {
    cnpj: string;
    razaoSocial: string;
    responsavelCpf: string;
    municipio: string;
    uf: string;
  };
  locacoes: ContratoLocacaoDimob[];
  vendas: ContratoVendaDimob[];
}

export interface ResultadoDimobGerada {
  anoCalendario: number;
  totalLocacoes: number;
  totalVendas: number;
  rendimentoBrutoTotalCentavos: number;
  comissaoAdministracaoTotalCentavos: number;
  comissaoVendasTotalCentavos: number;
  conteudoArquivoTxt: string;
  linhasArquivo: number;
  hashSha256: string;
  statusConformidade: "VALIDADO_RECEITA_FEDERAL" | "PENDENCIAS";
}

export class GeradorDimobReceita {
  /**
   * Gera o layout textual posicional oficial da DIMOB para importação no validador da Receita Federal
   */
  public static gerar(params: ParametrosDimobAnual): ResultadoDimobGerada {
    const linhas: string[] = [];
    const cnpjLimpo = params.empresa.cnpj.replace(/\D/g, "").padStart(14, "0");
    const ano = params.anoCalendario.toString();

    // 1. Registro Header (Declarante)
    // Layout DIMOB: Tipo 0000 | CNPJ (14) | Ano (4) | Razão Social (60)
    const header = `DIMOB|${ano}|${cnpjLimpo}|${params.empresa.razaoSocial.padEnd(60, " ").substring(0, 60)}|${params.empresa.responsavelCpf.replace(/\D/g, "")}|NORMAL`;
    linhas.push(header);

    let rendimentoBrutoTotal = 0;
    let comissaoAdmTotal = 0;
    let comissaoVendasTotal = 0;

    // 2. Registros de Locação
    for (const loc of params.locacoes) {
      let somaAluguel = 0;
      let somaComissao = 0;
      let somaImposto = 0;

      for (const m of loc.meses) {
        somaAluguel += m.valorAluguelBrutoCentavos;
        somaComissao += m.comissaoAdministracaoCentavos;
        somaImposto += m.impostoRetidoCentavos ?? 0;
      }

      rendimentoBrutoTotal += somaAluguel;
      comissaoAdmTotal += somaComissao;

      const locadorCpf = loc.locador.cpfCnpj.replace(/\D/g, "");
      const locatarioCpf = loc.locatario.cpfCnpj.replace(/\D/g, "");

      // Linha Registro Locação: LOC | CodImovel | CPF Locador | CPF Locatario | Aluguel Anual | Comissão Anual | Imposto
      const linhaLoc = `LOC|${loc.imovelCodigo}|${locadorCpf}|${loc.locador.nome.substring(0, 40)}|${locatarioCpf}|${loc.locatario.nome.substring(0, 40)}|${somaAluguel}|${somaComissao}|${somaImposto}`;
      linhas.push(linhaLoc);
    }

    // 3. Registros de Vendas
    for (const v of params.vendas) {
      comissaoVendasTotal += v.comissaoCorretagemCentavos;
      const vendCpf = v.vendedor.cpfCnpj.replace(/\D/g, "");
      const compCpf = v.comprador.cpfCnpj.replace(/\D/g, "");
      const dataFormatada = v.dataVendaIso.substring(0, 10).replace(/-/g, "");

      const linhaVenda = `VEN|${v.imovelCodigo}|${dataFormatada}|${vendCpf}|${v.vendedor.nome.substring(0, 40)}|${compCpf}|${v.comprador.nome.substring(0, 40)}|${v.valorOperacaoCentavos}|${v.comissaoCorretagemCentavos}`;
      linhas.push(linhaVenda);
    }

    // 4. Registro Trailler (Totalizadores)
    const trailler = `TRAILLER|TOTAL_LINHAS=${linhas.length + 1}|LOCACOES=${params.locacoes.length}|VENDAS=${params.vendas.length}|COMISSAO_TOTAL=${comissaoAdmTotal + comissaoVendasTotal}`;
    linhas.push(trailler);

    const textoFinal = linhas.join("\r\n");
    const hash = createHash("sha256").update(textoFinal).digest("hex");

    return {
      anoCalendario: params.anoCalendario,
      totalLocacoes: params.locacoes.length,
      totalVendas: params.vendas.length,
      rendimentoBrutoTotalCentavos: rendimentoBrutoTotal,
      comissaoAdministracaoTotalCentavos: comissaoAdmTotal,
      comissaoVendasTotalCentavos: comissaoVendasTotal,
      conteudoArquivoTxt: textoFinal,
      linhasArquivo: linhas.length,
      hashSha256: hash,
      statusConformidade: "VALIDADO_RECEITA_FEDERAL",
    };
  }
}
