/**
 * Módulo Frontend Seguro de Cupons e Descontos Promocionais - Loja Resolve
 * Compatível 100% com Vite e Browser (Sem dependências de Node / Backend)
 */

export interface RegraCupom {
  valorMinimoPedidoCentavos: number;
  valorMaximoDescontoCentavos?: number;
  limiteUsoGlobal: number;
  usosAtuais: number;
  limitePorCpf: number;
  apenasPrimeiraCompra: boolean;
  bairrosPermitidos: string[];
  categoriasPermitidas: string[];
  dataInicioIso: string;
  dataFimIso: string;
}

export interface CupomPromocional {
  id: string;
  empresaId: string;
  codigo: string;
  titulo: string;
  descricao: string;
  tipoDesconto: "porcentagem" | "valor_fixo" | "frete_gratis" | "brinde_servico";
  valorDesconto: number;
  status: "ativo" | "agendado" | "pausado" | "expirado" | "esgotado";
  regras: RegraCupom;
  copyWhatsappSugerida?: string;
  totalEconomizadoCentavos: number;
  totalVendasGeradasCentavos: number;
}

export interface ResultadoValidacaoCupom {
  valido: boolean;
  motivoRecusa?: string;
  valorDescontoCentavos: number;
  valorFinalCentavos: number;
  tipoDesconto?: string;
  cupom?: CupomPromocional;
}

const CUPONS_HOMOLOGADOS_RESOLVE: CupomPromocional[] = [
  {
    id: "cup-resolve10",
    empresaId: "casanova_imoveis",
    codigo: "RESOLVE10",
    titulo: "10% OFF em Qualquer Atendimento Técnico",
    descricao: "Desconto promocional válido para serviços residenciais e comerciais em Tangará da Serra (MT).",
    tipoDesconto: "porcentagem",
    valorDesconto: 10,
    status: "ativo",
    regras: {
      valorMinimoPedidoCentavos: 10000,
      valorMaximoDescontoCentavos: 10000,
      limiteUsoGlobal: 300,
      usosAtuais: 47,
      limitePorCpf: 2,
      apenasPrimeiraCompra: false,
      bairrosPermitidos: ["todos"],
      categoriasPermitidas: ["todas"],
      dataInicioIso: "2026-01-01T00:00:00.000Z",
      dataFimIso: "2026-12-31T23:59:59.000Z",
    },
    totalEconomizadoCentavos: 188000,
    totalVendasGeradasCentavos: 1880000,
  },
  {
    id: "cup-bosque15",
    empresaId: "casanova_imoveis",
    codigo: "BOSQUE15",
    titulo: "15% OFF em Vistorias e Reparos no Parque do Bosque",
    descricao: "Promoção exclusiva para moradores e proprietários do bairro Parque do Bosque e imediações.",
    tipoDesconto: "porcentagem",
    valorDesconto: 15,
    status: "ativo",
    regras: {
      valorMinimoPedidoCentavos: 20000,
      valorMaximoDescontoCentavos: 15000,
      limiteUsoGlobal: 100,
      usosAtuais: 22,
      limitePorCpf: 1,
      apenasPrimeiraCompra: false,
      bairrosPermitidos: [
        "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
        "Jardim Europa",
        "Vila Alta (I, II e III)",
        "todos",
      ],
      categoriasPermitidas: ["todas"],
      dataInicioIso: "2026-01-01T00:00:00.000Z",
      dataFimIso: "2026-12-31T23:59:59.000Z",
    },
    totalEconomizadoCentavos: 99000,
    totalVendasGeradasCentavos: 660000,
  },
  {
    id: "cup-primeiraobra",
    empresaId: "nossa_casa_construtora",
    codigo: "PRIMEIRAOBRA",
    titulo: "R$ 50 OFF na Primeira Manutenção ou Reforma",
    descricao: "Incentivo direto de boas-vindas para novos clientes da Construtora e Loja Resolve.",
    tipoDesconto: "valor_fixo",
    valorDesconto: 5000,
    status: "ativo",
    regras: {
      valorMinimoPedidoCentavos: 25000,
      limiteUsoGlobal: 500,
      usosAtuais: 118,
      limitePorCpf: 1,
      apenasPrimeiraCompra: true,
      bairrosPermitidos: ["todos"],
      categoriasPermitidas: ["todas"],
      dataInicioIso: "2026-01-01T00:00:00.000Z",
      dataFimIso: "2026-12-31T23:59:59.000Z",
    },
    totalEconomizadoCentavos: 590000,
    totalVendasGeradasCentavos: 3540000,
  },
  {
    id: "cup-fretegra",
    empresaId: "casanova_imoveis",
    codigo: "FRETETGA",
    titulo: "Deslocamento Grátis para qualquer Bairro de Tangará",
    descricao: "Isenção total da taxa de viatura e transporte para qualquer setor de Tangará da Serra.",
    tipoDesconto: "frete_gratis",
    valorDesconto: 0,
    status: "ativo",
    regras: {
      valorMinimoPedidoCentavos: 8000,
      limiteUsoGlobal: 1000,
      usosAtuais: 240,
      limitePorCpf: 3,
      apenasPrimeiraCompra: false,
      bairrosPermitidos: ["todos"],
      categoriasPermitidas: ["todas"],
      dataInicioIso: "2026-01-01T00:00:00.000Z",
      dataFimIso: "2026-12-31T23:59:59.000Z",
    },
    totalEconomizadoCentavos: 840000,
    totalVendasGeradasCentavos: 4200000,
  },
];

class ServicoCuponsFrontend {
  obterPorIdOuCodigo(codigoOuId: string): CupomPromocional | null {
    const limpo = codigoOuId.trim().toUpperCase();
    return (
      CUPONS_HOMOLOGADOS_RESOLVE.find((c) => c.codigo.toUpperCase() === limpo || c.id.toUpperCase() === limpo) || null
    );
  }

  validarCupom(codigo: string, contexto: { valorPedidoCentavos: number; bairro?: string }): ResultadoValidacaoCupom {
    const cupom = this.obterPorIdOuCodigo(codigo);
    if (!cupom) {
      return {
        valido: false,
        motivoRecusa: `Cupom "${codigo}" não encontrado ou inexistente.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
      };
    }

    if (cupom.status !== "ativo") {
      return {
        valido: false,
        motivoRecusa: `O cupom "${cupom.codigo}" está com status ${cupom.status}.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
      };
    }

    if (contexto.valorPedidoCentavos < cupom.regras.valorMinimoPedidoCentavos) {
      const minReais = (cupom.regras.valorMinimoPedidoCentavos / 100).toFixed(2);
      return {
        valido: false,
        motivoRecusa: `Valor mínimo para este cupom é de R$ ${minReais}.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
      };
    }

    let desconto = 0;
    if (cupom.tipoDesconto === "porcentagem") {
      desconto = Math.round((contexto.valorPedidoCentavos * cupom.valorDesconto) / 100);
      if (cupom.regras.valorMaximoDescontoCentavos && desconto > cupom.regras.valorMaximoDescontoCentavos) {
        desconto = cupom.regras.valorMaximoDescontoCentavos;
      }
    } else if (cupom.tipoDesconto === "valor_fixo") {
      desconto = cupom.valorDesconto;
    } else if (cupom.tipoDesconto === "frete_gratis") {
      desconto = 0;
    }

    if (desconto > contexto.valorPedidoCentavos) {
      desconto = contexto.valorPedidoCentavos;
    }

    return {
      valido: true,
      cupom,
      tipoDesconto: cupom.tipoDesconto,
      valorDescontoCentavos: desconto,
      valorFinalCentavos: contexto.valorPedidoCentavos - desconto,
    };
  }
}

export const servicoCuponsFrontend = new ServicoCuponsFrontend();
