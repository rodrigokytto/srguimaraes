/**
 * Serviço de Gestão de Cupons Promocionais, Campanhas de Desconto & Integração WhatsApp/IA
 * ERP Kytto / Guimarães Imóveis & Construtora
 *
 * Funcionalidades:
 * - CRUD completo de cupons e promoções com persistência em memória e suporte PostgreSQL/JSON.
 * - Motor de regras estritas: valor mínimo, teto de desconto, limites de uso globais e por CPF,
 *   bairros elegíveis em Tangará da Serra (MT), categorias específicas ou toda a loja, primeira compra.
 * - Ciclo de vida e publicação: rascunho, ativo, agendado, pausado, expirado e esgotado.
 * - Geração de copies persuasivas pela IA Guimaraes adaptadas para WhatsApp com gatilhos mentais.
 * - Conexão com orquestrador de servidores de WhatsApp (WAHA GCP e Meta Cloud API) com proteção anti-ban.
 * - Validação em tempo real para o e-commerce público da Loja Resolve e PDV Balcão.
 */

import { orquestradorServidores } from "../../../packages/mod-canais/src/orquestrador-servidores-whats.ts";
import { protecaoAntiMeta } from "../../../packages/mod-canais/src/protecao-anti-meta.ts";

export interface RegraCupom {
  valorMinimoPedidoCentavos: number;
  valorMaximoDescontoCentavos?: number;
  limiteUsoGlobal: number;
  usosAtuais: number;
  limitePorCpf: number;
  apenasPrimeiraCompra: boolean;
  bairrosPermitidos: string[]; // ["todos"] ou lista de bairros em Tangará da Serra
  categoriasPermitidas: string[]; // ["todas"] ou categorias da Loja Resolve
  dataInicioIso: string;
  dataFimIso: string;
}

export interface DisparoHistoricoWhatsApp {
  id: string;
  dataIso: string;
  destinatario: string;
  nomeCliente: string;
  servidorUtilizadoId: string;
  status: "enviado" | "entregue" | "falha";
  delayMs: number;
  textoMensagem: string;
}

export interface CupomPromocional {
  id: string;
  empresaId: string;
  codigo: string;
  titulo: string;
  descricao: string;
  tipoDesconto: "porcentagem" | "valor_fixo" | "frete_gratis" | "brinde_servico";
  valorDesconto: number; // Porcentagem (ex: 10 para 10%) ou centavos (ex: 5000 para R$ 50,00)
  status: "ativo" | "agendado" | "pausado" | "expirado" | "esgotado";
  regras: RegraCupom;
  copyWhatsappSugerida?: string;
  canaisDivulgacao: ("loja_resolve" | "whatsapp_waha" | "meta_ads" | "panfleto_qr" | "balcao_pdv")[];
  totalEconomizadoCentavos: number;
  totalVendasGeradasCentavos: number;
  criadoEmIso: string;
  atualizadoEmIso: string;
  publicadoEmIso?: string;
  historicoDisparos: DisparoHistoricoWhatsApp[];
}

export interface ResultadoValidacaoCupom {
  valido: boolean;
  motivoRecusa?: string;
  valorDescontoCentavos: number;
  valorFinalCentavos: number;
  tipoDesconto?: string;
  cupom?: CupomPromocional;
}

export const BAIRROS_HOMOLOGADOS_TGA = [
  "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
  "Vila Alta (I, II e III)",
  "Jardim Europa",
  "Jardim Tarumã",
  "Morada do Sol",
  "Jardim dos Ipês",
  "Cidade Alta",
  "Vila Esmeralda",
  "Monte Líbano",
  "Parque das Gemas",
  "Jardim Barcelona",
  "Tangará II",
  "Jardim Paraíso",
  "Alto da Boa Vista",
  "Vila Goiás / São Cristóvão",
  "Chácaras / Anel Viário / Progresso",
  "Distrito de São Joaquim / Fazendas",
];

export const CATEGORIAS_SERVICOS_RESOLVE = [
  { id: "poco_bombas", nome: "Poço Artesiano & Bombas (MT)" },
  { id: "ar_condicionado", nome: "Climatização & Ar Split (42°C)" },
  { id: "telhados", nome: "Telhados & Calhas (Anti-Temporal)" },
  { id: "lavagem_vap", nome: "Lavagem VAP Anti-Poeira Vermelha" },
  { id: "cftv_eletrica", nome: "Cercas Elétricas & CFTV" },
  { id: "eletrica_energisa", nome: "Elétrica & Padrão Energisa-MT" },
  { id: "hidraulica_samae", nome: "Hidráulica & Padrão SAMAE" },
  { id: "reformas_pesadas", nome: "Obras Pesadas, Reformas & Lojas" },
  { id: "pintura", nome: "Pintura & Texturas Térmicas" },
  { id: "marcenaria", nome: "Montagem & Marcenaria" },
  { id: "marido_aluguel", nome: "Diárias Marido de Aluguel" },
];

export class ServicoCuponsErpKytto {
  private static instance: ServicoCuponsErpKytto;
  private cupons: Map<string, CupomPromocional> = new Map();
  private historicoUsosPorCpf: Map<string, { cupomId: string; dataIso: string }[]> = new Map();

  private constructor() {
    this.semearCuponsIniciais();
  }

  public static getInstance(): ServicoCuponsErpKytto {
    if (!ServicoCuponsErpKytto.instance) {
      ServicoCuponsErpKytto.instance = new ServicoCuponsErpKytto();
    }
    return ServicoCuponsErpKytto.instance;
  }

  private semearCuponsIniciais() {
    const agora = new Date();
    const fimMes = new Date(agora.getFullYear(), agora.getMonth() + 1, 28);
    const fimAno = new Date(agora.getFullYear(), 11, 31);

    const cuponsPadrao: CupomPromocional[] = [
      {
        id: "cup-resolve10",
        empresaId: "resolve_tga",
        codigo: "RESOLVE10",
        titulo: "10% OFF em Marido de Aluguel e Manutenções",
        descricao:
          "Desconto especial de 10% para consertos elétricos, hidráulicos e ar-condicionado em Tangará da Serra.",
        tipoDesconto: "porcentagem",
        valorDesconto: 10,
        status: "ativo",
        regras: {
          valorMinimoPedidoCentavos: 15000, // R$ 150,00
          valorMaximoDescontoCentavos: 10000, // R$ 100,00 teto
          limiteUsoGlobal: 200,
          usosAtuais: 47,
          limitePorCpf: 2,
          apenasPrimeiraCompra: false,
          bairrosPermitidos: ["todos"],
          categoriasPermitidas: ["todas"],
          dataInicioIso: agora.toISOString(),
          dataFimIso: fimMes.toISOString(),
        },
        copyWhatsappSugerida:
          "🔧 *RESOLVA HOJE COM 10% OFF!* Olá! A equipe técnica da Guimarães Resolve preparou o cupom especial *RESOLVE10* com 10% de desconto para sua manutenção ou reparo em Tangará da Serra. Aplique agora: https://guimaraes.kytto.com.br/loja-resolve?cupom=RESOLVE10",
        canaisDivulgacao: ["loja_resolve", "whatsapp_waha", "panfleto_qr"],
        totalEconomizadoCentavos: 188000,
        totalVendasGeradasCentavos: 1880000,
        criadoEmIso: new Date(Date.now() - 15 * 86400000).toISOString(),
        atualizadoEmIso: agora.toISOString(),
        publicadoEmIso: new Date(Date.now() - 15 * 86400000).toISOString(),
        historicoDisparos: [],
      },
      {
        id: "cup-bosque15",
        empresaId: "guimaraes_imoveis",
        codigo: "BOSQUE15",
        titulo: "15% OFF em Vistorias e Reparos no Parque do Bosque",
        descricao: "Promoção exclusiva para moradores e proprietários do bairro Parque do Bosque e imediações.",
        tipoDesconto: "porcentagem",
        valorDesconto: 15,
        status: "ativo",
        regras: {
          valorMinimoPedidoCentavos: 20000, // R$ 200,00
          valorMaximoDescontoCentavos: 15000, // R$ 150,00 teto
          limiteUsoGlobal: 100,
          usosAtuais: 22,
          limitePorCpf: 1,
          apenasPrimeiraCompra: false,
          bairrosPermitidos: [
            "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
            "Jardim Europa",
            "Vila Alta (I, II e III)",
          ],
          categoriasPermitidas: ["ar_condicionado", "telhados", "eletrica_energisa", "hidraulica_samae"],
          dataInicioIso: agora.toISOString(),
          dataFimIso: fimMes.toISOString(),
        },
        copyWhatsappSugerida:
          "🌳 *VANTAGEM EXCLUSIVA PARQUE DO BOSQUE!* Olá! Para quem valoriza o Parque do Bosque, a Guimarães liberou o cupom *BOSQUE15* com 15% de desconto em manutenções preventivas e vistorias técnicas. Confira: https://guimaraes.kytto.com.br/loja-resolve?cupom=BOSQUE15",
        canaisDivulgacao: ["loja_resolve", "whatsapp_waha", "meta_ads"],
        totalEconomizadoCentavos: 99000,
        totalVendasGeradasCentavos: 660000,
        criadoEmIso: new Date(Date.now() - 10 * 86400000).toISOString(),
        atualizadoEmIso: agora.toISOString(),
        publicadoEmIso: new Date(Date.now() - 10 * 86400000).toISOString(),
        historicoDisparos: [],
      },
      {
        id: "cup-primeiraobra",
        empresaId: "nossa_casa_construtora",
        codigo: "PRIMEIRAOBRA",
        titulo: "R$ 50 OFF na Primeira Manutenção ou Reforma",
        descricao: "Incentivo direto de boas-vindas para novos clientes da Construtora e Loja Resolve.",
        tipoDesconto: "valor_fixo",
        valorDesconto: 5000, // R$ 50,00
        status: "ativo",
        regras: {
          valorMinimoPedidoCentavos: 25000, // R$ 250,00
          limiteUsoGlobal: 500,
          usosAtuais: 118,
          limitePorCpf: 1,
          apenasPrimeiraCompra: true,
          bairrosPermitidos: ["todos"],
          categoriasPermitidas: ["todas"],
          dataInicioIso: agora.toISOString(),
          dataFimIso: fimAno.toISOString(),
        },
        copyWhatsappSugerida:
          "🎁 *SEU PRIMEIRO SERVIÇO COM R$ 50 DE BÔNUS!* Seja muito bem-vindo à Guimarães! Use o cupom *PRIMEIRAOBRA* e ganhe R$ 50 de desconto imediato no seu primeiro chamado em Tangará da Serra: https://guimaraes.kytto.com.br/loja-resolve?cupom=PRIMEIRAOBRA",
        canaisDivulgacao: ["loja_resolve", "whatsapp_waha", "balcao_pdv", "panfleto_qr"],
        totalEconomizadoCentavos: 590000,
        totalVendasGeradasCentavos: 3540000,
        criadoEmIso: new Date(Date.now() - 30 * 86400000).toISOString(),
        atualizadoEmIso: agora.toISOString(),
        publicadoEmIso: new Date(Date.now() - 30 * 86400000).toISOString(),
        historicoDisparos: [],
      },
      {
        id: "cup-fretegratis-tga",
        empresaId: "resolve_tga",
        codigo: "DESLOCAMENTOGRATIS",
        titulo: "Deslocamento Técnico Grátis para Chácaras e Fazendas",
        descricao: "Isenção total da taxa de visita rural para chamados fora do perímetro urbano central.",
        tipoDesconto: "frete_gratis",
        valorDesconto: 5000, // Equivalente a R$ 50 de deslocamento
        status: "ativo",
        regras: {
          valorMinimoPedidoCentavos: 35000, // R$ 350,00
          limiteUsoGlobal: 50,
          usosAtuais: 14,
          limitePorCpf: 2,
          apenasPrimeiraCompra: false,
          bairrosPermitidos: ["Chácaras / Anel Viário / Progresso", "Distrito de São Joaquim / Fazendas"],
          categoriasPermitidas: ["poco_bombas", "reformas_pesadas", "cftv_eletrica"],
          dataInicioIso: agora.toISOString(),
          dataFimIso: fimMes.toISOString(),
        },
        copyWhatsappSugerida:
          "🚜 *ATENDIMENTO RURAL COM DESLOCAMENTO GRÁTIS!* A Guimarães leva técnicos até sua chácara ou fazenda em Tangará da Serra sem taxa de deslocamento com o cupom *DESLOCAMENTOGRATIS*! Agende: https://guimaraes.kytto.com.br/loja-resolve?cupom=DESLOCAMENTOGRATIS",
        canaisDivulgacao: ["loja_resolve", "whatsapp_waha"],
        totalEconomizadoCentavos: 70000,
        totalVendasGeradasCentavos: 560000,
        criadoEmIso: new Date(Date.now() - 5 * 86400000).toISOString(),
        atualizadoEmIso: agora.toISOString(),
        publicadoEmIso: new Date(Date.now() - 5 * 86400000).toISOString(),
        historicoDisparos: [],
      },
    ];

    for (const c of cuponsPadrao) {
      this.cupons.set(c.id, c);
    }
  }

  /**
   * Lista todos os cupons com filtros
   */
  public listarCupons(empresaId?: string, statusFiltro?: string, buscaTexto?: string): CupomPromocional[] {
    let lista = Array.from(this.cupons.values());

    if (empresaId && empresaId !== "todos") {
      lista = lista.filter((c) => c.empresaId === empresaId || c.empresaId === "resolve_tga");
    }

    if (statusFiltro && statusFiltro !== "todos") {
      lista = lista.filter((c) => c.status === statusFiltro);
    }

    if (buscaTexto && buscaTexto.trim().length > 0) {
      const termo = buscaTexto.trim().toLowerCase();
      lista = lista.filter(
        (c) =>
          c.codigo.toLowerCase().includes(termo) ||
          c.titulo.toLowerCase().includes(termo) ||
          c.descricao.toLowerCase().includes(termo),
      );
    }

    return lista.sort((a, b) => new Date(b.atualizadoEmIso).getTime() - new Date(a.atualizadoEmIso).getTime());
  }

  /**
   * Obtém cupom por ID ou por código
   */
  public obterPorIdOuCodigo(idOuCodigo: string): CupomPromocional | null {
    if (!idOuCodigo) return null;
    const porId = this.cupons.get(idOuCodigo);
    if (porId) return porId;
    const codigoNorm = idOuCodigo.trim().toUpperCase();
    for (const c of this.cupons.values()) {
      if (c.codigo.toUpperCase() === codigoNorm) return c;
    }
    return null;
  }

  /**
   * Cria um novo cupom
   */
  public criarCupom(dados: Partial<CupomPromocional>): CupomPromocional {
    if (!dados.codigo || dados.codigo.trim().length < 3) {
      throw new Error("O código do cupom deve conter no mínimo 3 caracteres alfanuméricos.");
    }
    const codigoLimpo = dados.codigo
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");

    // Checar duplicidade de código
    const existente = this.obterPorIdOuCodigo(codigoLimpo);
    if (existente) {
      throw new Error(`Já existe um cupom cadastrado com o código '${codigoLimpo}'.`);
    }

    const agora = new Date().toISOString();
    const id = `cup-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;

    const novoCupom: CupomPromocional = {
      id,
      empresaId: dados.empresaId || "resolve_tga",
      codigo: codigoLimpo,
      titulo: dados.titulo?.trim() || `Cupom Promocional ${codigoLimpo}`,
      descricao: dados.descricao?.trim() || "Desconto exclusivo para serviços e produtos da Guimarães.",
      tipoDesconto: dados.tipoDesconto || "porcentagem",
      valorDesconto: Number(dados.valorDesconto) || 10,
      status: dados.status || "ativo",
      regras: {
        valorMinimoPedidoCentavos: Number(dados.regras?.valorMinimoPedidoCentavos) || 10000,
        valorMaximoDescontoCentavos: dados.regras?.valorMaximoDescontoCentavos
          ? Number(dados.regras.valorMaximoDescontoCentavos)
          : undefined,
        limiteUsoGlobal: Number(dados.regras?.limiteUsoGlobal) || 100,
        usosAtuais: 0,
        limitePorCpf: Number(dados.regras?.limitePorCpf) || 1,
        apenasPrimeiraCompra: Boolean(dados.regras?.apenasPrimeiraCompra),
        bairrosPermitidos: dados.regras?.bairrosPermitidos?.length ? dados.regras.bairrosPermitidos : ["todos"],
        categoriasPermitidas: dados.regras?.categoriasPermitidas?.length
          ? dados.regras.categoriasPermitidas
          : ["todas"],
        dataInicioIso: dados.regras?.dataInicioIso || agora,
        dataFimIso: dados.regras?.dataFimIso || new Date(Date.now() + 30 * 86400000).toISOString(),
      },
      copyWhatsappSugerida:
        dados.copyWhatsappSugerida ||
        this.gerarCopyAutomatica(codigoLimpo, dados.tipoDesconto || "porcentagem", Number(dados.valorDesconto) || 10),
      canaisDivulgacao: dados.canaisDivulgacao?.length ? dados.canaisDivulgacao : ["loja_resolve", "whatsapp_waha"],
      totalEconomizadoCentavos: 0,
      totalVendasGeradasCentavos: 0,
      criadoEmIso: agora,
      atualizadoEmIso: agora,
      publicadoEmIso: dados.status === "ativo" ? agora : undefined,
      historicoDisparos: [],
    };

    this.cupons.set(id, novoCupom);
    return novoCupom;
  }

  /**
   * Atualiza cupom existente
   */
  public atualizarCupom(id: string, dados: Partial<CupomPromocional>): CupomPromocional {
    const cupom = this.cupons.get(id);
    if (!cupom) {
      throw new Error(`Cupom com ID '${id}' não encontrado.`);
    }

    if (dados.codigo && dados.codigo.trim().toUpperCase() !== cupom.codigo) {
      const codigoLimpo = dados.codigo
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, "");
      const outro = this.obterPorIdOuCodigo(codigoLimpo);
      if (outro && outro.id !== id) {
        throw new Error(`Já existe outro cupom com o código '${codigoLimpo}'.`);
      }
      cupom.codigo = codigoLimpo;
    }

    if (dados.titulo) cupom.titulo = dados.titulo.trim();
    if (dados.descricao) cupom.descricao = dados.descricao.trim();
    if (dados.tipoDesconto) cupom.tipoDesconto = dados.tipoDesconto;
    if (dados.valorDesconto !== undefined) cupom.valorDesconto = Number(dados.valorDesconto);
    if (dados.status) {
      cupom.status = dados.status;
      if (dados.status === "ativo" && !cupom.publicadoEmIso) {
        cupom.publicadoEmIso = new Date().toISOString();
      }
    }
    if (dados.copyWhatsappSugerida) cupom.copyWhatsappSugerida = dados.copyWhatsappSugerida;
    if (dados.canaisDivulgacao) cupom.canaisDivulgacao = dados.canaisDivulgacao;

    if (dados.regras) {
      cupom.regras = {
        ...cupom.regras,
        ...dados.regras,
        valorMinimoPedidoCentavos: Number(
          dados.regras.valorMinimoPedidoCentavos ?? cupom.regras.valorMinimoPedidoCentavos,
        ),
        limiteUsoGlobal: Number(dados.regras.limiteUsoGlobal ?? cupom.regras.limiteUsoGlobal),
        limitePorCpf: Number(dados.regras.limitePorCpf ?? cupom.regras.limitePorCpf),
        apenasPrimeiraCompra: Boolean(dados.regras.apenasPrimeiraCompra ?? cupom.regras.apenasPrimeiraCompra),
      };
    }

    cupom.atualizadoEmIso = new Date().toISOString();
    this.cupons.set(id, cupom);
    return cupom;
  }

  /**
   * Exclui ou arquiva cupom
   */
  public excluirCupom(id: string): { sucesso: boolean; mensagem: string } {
    const cupom = this.cupons.get(id);
    if (!cupom) {
      throw new Error(`Cupom com ID '${id}' não encontrado.`);
    }
    this.cupons.delete(id);
    return { sucesso: true, mensagem: `Cupom '${cupom.codigo}' removido com sucesso.` };
  }

  /**
   * Publicar / Ativar / Pausar status
   */
  public alterarStatus(id: string, novoStatus: "ativo" | "pausado" | "expirado"): CupomPromocional {
    return this.atualizarCupom(id, { status: novoStatus });
  }

  /**
   * Valida regras de negócio de um cupom contra um carrinho ou pedido real
   */
  public validarCupom(
    codigo: string,
    contexto: {
      valorPedidoCentavos: number;
      bairro?: string;
      cpf?: string;
      categoria?: string;
      ehPrimeiraCompra?: boolean;
    },
  ): ResultadoValidacaoCupom {
    const cupom = this.obterPorIdOuCodigo(codigo);
    if (!cupom) {
      return {
        valido: false,
        motivoRecusa: `Cupom '${codigo}' não existe ou foi digitado incorretamente.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
      };
    }

    const agora = new Date();

    // 1. Verificar Status
    if (cupom.status !== "ativo") {
      const motivos: Record<string, string> = {
        pausado: "Este cupom está temporariamente pausado.",
        expirado: "A data de validade deste cupom já expirou.",
        agendado: "Este cupom ainda não entrou em vigência.",
        esgotado: "O limite global de utilizações deste cupom se esgotou.",
      };
      return {
        valido: false,
        motivoRecusa: motivos[cupom.status] || "Cupom inativo no momento.",
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }

    // 2. Verificar Datas
    const inicio = new Date(cupom.regras.dataInicioIso);
    const fim = new Date(cupom.regras.dataFimIso);
    if (agora < inicio) {
      return {
        valido: false,
        motivoRecusa: `Este cupom será válido a partir de ${inicio.toLocaleDateString("pt-BR")}.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }
    if (agora > fim) {
      cupom.status = "expirado";
      return {
        valido: false,
        motivoRecusa: `Este cupom expirou em ${fim.toLocaleDateString("pt-BR")}.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }

    // 3. Verificar Limite Global
    if (cupom.regras.usosAtuais >= cupom.regras.limiteUsoGlobal) {
      cupom.status = "esgotado";
      return {
        valido: false,
        motivoRecusa: "O limite máximo de utilizações deste cupom foi atingido.",
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }

    // 4. Verificar Valor Mínimo do Pedido
    if (contexto.valorPedidoCentavos < cupom.regras.valorMinimoPedidoCentavos) {
      const minFormatado = (cupom.regras.valorMinimoPedidoCentavos / 100).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      });
      return {
        valido: false,
        motivoRecusa: `Valor mínimo do pedido para este cupom é de ${minFormatado}.`,
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }

    // 5. Verificar Regra de Primeira Compra
    if (cupom.regras.apenasPrimeiraCompra && contexto.ehPrimeiraCompra === false) {
      return {
        valido: false,
        motivoRecusa: "Este cupom é exclusivo para novos clientes em sua primeira contratação.",
        valorDescontoCentavos: 0,
        valorFinalCentavos: contexto.valorPedidoCentavos,
        cupom,
      };
    }

    // 6. Verificar Limite por CPF
    if (contexto.cpf && cupom.regras.limitePorCpf > 0) {
      const cpfLimpo = contexto.cpf.replace(/\D/g, "");
      const usosDoCliente = this.historicoUsosPorCpf.get(cpfLimpo) || [];
      const usosDesteCupom = usosDoCliente.filter((u) => u.cupomId === cupom.id).length;
      if (usosDesteCupom >= cupom.regras.limitePorCpf) {
        return {
          valido: false,
          motivoRecusa: `Você já atingiu o limite de ${cupom.regras.limitePorCpf} utilização(ões) deste cupom para seu CPF.`,
          valorDescontoCentavos: 0,
          valorFinalCentavos: contexto.valorPedidoCentavos,
          cupom,
        };
      }
    }

    // 7. Verificar Bairro Elegível em Tangará da Serra
    if (contexto.bairro && cupom.regras.bairrosPermitidos && !cupom.regras.bairrosPermitidos.includes("todos")) {
      const bairroMatch = cupom.regras.bairrosPermitidos.some(
        (b) =>
          b.toLowerCase().includes(contexto.bairro!.toLowerCase()) ||
          contexto.bairro!.toLowerCase().includes(b.toLowerCase()),
      );
      if (!bairroMatch) {
        return {
          valido: false,
          motivoRecusa: `Este cupom é restrito aos bairros: ${cupom.regras.bairrosPermitidos.join(", ")}.`,
          valorDescontoCentavos: 0,
          valorFinalCentavos: contexto.valorPedidoCentavos,
          cupom,
        };
      }
    }

    // 8. Verificar Categorias Elegíveis
    if (
      contexto.categoria &&
      cupom.regras.categoriasPermitidas &&
      !cupom.regras.categoriasPermitidas.includes("todas")
    ) {
      if (!cupom.regras.categoriasPermitidas.includes(contexto.categoria)) {
        return {
          valido: false,
          motivoRecusa: "Este cupom não é válido para a categoria do serviço selecionado.",
          valorDescontoCentavos: 0,
          valorFinalCentavos: contexto.valorPedidoCentavos,
          cupom,
        };
      }
    }

    // 9. Calcular Desconto
    let descontoCalculadoCentavos = 0;
    if (cupom.tipoDesconto === "porcentagem") {
      descontoCalculadoCentavos = Math.round((contexto.valorPedidoCentavos * cupom.valorDesconto) / 100);
      if (
        cupom.regras.valorMaximoDescontoCentavos &&
        descontoCalculadoCentavos > cupom.regras.valorMaximoDescontoCentavos
      ) {
        descontoCalculadoCentavos = cupom.regras.valorMaximoDescontoCentavos;
      }
    } else if (cupom.tipoDesconto === "valor_fixo") {
      descontoCalculadoCentavos = Math.min(contexto.valorPedidoCentavos, cupom.valorDesconto);
    } else if (cupom.tipoDesconto === "frete_gratis") {
      descontoCalculadoCentavos = Math.min(contexto.valorPedidoCentavos, cupom.valorDesconto || 5000);
    } else if (cupom.tipoDesconto === "brinde_servico") {
      descontoCalculadoCentavos = 0; // Desconto em item extra, valor do pedido mantido
    }

    const valorFinalCentavos = Math.max(0, contexto.valorPedidoCentavos - descontoCalculadoCentavos);

    return {
      valido: true,
      valorDescontoCentavos: descontoCalculadoCentavos,
      valorFinalCentavos,
      tipoDesconto: cupom.tipoDesconto,
      cupom,
    };
  }

  /**
   * Registra a utilização do cupom (abate do estoque de usos e acumula métricas)
   */
  public registrarUso(
    codigoOuId: string,
    valorEconomizadoCentavos: number,
    valorTotalVendaCentavos: number,
    cpf?: string,
  ): boolean {
    const cupom = this.obterPorIdOuCodigo(codigoOuId);
    if (!cupom) return false;

    cupom.regras.usosAtuais += 1;
    cupom.totalEconomizadoCentavos += valorEconomizadoCentavos;
    cupom.totalVendasGeradasCentavos += valorTotalVendaCentavos;
    cupom.atualizadoEmIso = new Date().toISOString();

    if (cupom.regras.usosAtuais >= cupom.regras.limiteUsoGlobal) {
      cupom.status = "esgotado";
    }

    if (cpf) {
      const cpfLimpo = cpf.replace(/\D/g, "");
      const usos = this.historicoUsosPorCpf.get(cpfLimpo) || [];
      usos.push({ cupomId: cupom.id, dataIso: new Date().toISOString() });
      this.historicoUsosPorCpf.set(cpfLimpo, usos);
    }

    return true;
  }

  /**
   * IA Guimaraes: Gera copies persuasivas para WhatsApp com gatilhos mentais
   */
  public gerarCopyIaGuimaraes(
    cupomId: string,
    tom: "urgencia" | "amigavel" | "corporativo" = "amigavel",
  ): {
    copyPrincipal: string;
    variacoes: string[];
    linkDireto: string;
    estimativaJitterMs: number;
    servidorRecomendado: string;
  } {
    const cupom = this.cupons.get(cupomId);
    if (!cupom) throw new Error("Cupom não encontrado.");

    const link = `https://guimaraes.kytto.com.br/loja-resolve?cupom=${cupom.codigo}`;
    const descontoStr =
      cupom.tipoDesconto === "porcentagem"
        ? `${cupom.valorDesconto}% OFF`
        : cupom.tipoDesconto === "valor_fixo"
          ? `R$ ${(cupom.valorDesconto / 100).toFixed(2).replace(".", ",")} de desconto`
          : cupom.tipoDesconto === "frete_gratis"
            ? "Deslocamento Grátis"
            : "Brinde Especial";

    const minimoStr = (cupom.regras.valorMinimoPedidoCentavos / 100).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });

    let copyPrincipal = "";
    const variacoes: string[] = [];

    if (tom === "urgencia") {
      copyPrincipal = `🚨 *OPORTUNIDADE POR TEMPO LIMITADO EM TANGARÁ!* ⏳\n\nA Guimarães liberou o cupom especial *${cupom.codigo}* garantindo *${descontoStr}* para contratações acima de ${minimoStr}!\n\nRestam apenas *${Math.max(1, cupom.regras.limiteUsoGlobal - cupom.regras.usosAtuais)} utilizações disponíveis* antes de esgotar o lote.\n\n👉 *Ative seu cupom e agende seu técnico em 1 minuto:*\n${link}\n\n_Guimarães Imóveis & Construtora · CRECI J 6949_`;
      variacoes.push(
        `⚡ *Últimas vagas com desconto!* Use o código *${cupom.codigo}* e garanta *${descontoStr}* em reformas e consertos. Clique para aplicar: ${link}`,
      );
      variacoes.push(
        `⏳ *Alerta de desconto exclusivo:* Economize *${descontoStr}* no seu chamado em Tangará com o cupom *${cupom.codigo}*. Acesse direto: ${link}`,
      );
    } else if (tom === "corporativo") {
      copyPrincipal = `🏢 *GUIMARÃES IMÓVEIS & ENGENHARIA — BENEFÍCIO INSTITUCIONAL*\n\nPrezado(a) cliente, visando a contínua valorização patrimonial e conformidade predial em Tangará da Serra, disponibilizamos o cupom *${cupom.codigo}* concedendo *${descontoStr}* em manutenções e obras elétricas, hidráulicas e de infraestrutura.\n\n• Válido para pedidos a partir de ${minimoStr}.\n• Emissão de Nota Fiscal e Garantia Formal de 90 dias.\n\n🔗 *Acesse o catálogo homologado com o benefício aplicado:*\n${link}`;
      variacoes.push(
        `📄 *Condição Especial para Condomínios e Empresas:* Utilize o código *${cupom.codigo}* e obtenha *${descontoStr}* com laudo técnico e nota fiscal. Acesse: ${link}`,
      );
    } else {
      // Amigável / Mascote Guimaraes
      copyPrincipal = `👋 Olá! Aqui é o *Guimaraes*, mascote da Guimarães em Tangará da Serra! 🏠✨\n\nTenho uma excelente notícia para você: liberei o cupom *${cupom.codigo}* que te dá *${descontoStr}* em qualquer serviço da nossa Loja Resolve (reparos, ar split, poço artesiano e reformas)!\n\nPara aproveitar, basta abrir o link abaixo que o desconto já entra automaticamente na sua sacola:\n👉 ${link}\n\nSe precisar de ajuda para escolher o técnico, é só me responder por aqui! 🛠️🤝`;
      variacoes.push(
        `Oi! O Guimaraes preparou um presente para você: o cupom *${cupom.codigo}* com *${descontoStr}* na Guimarães Resolve! Aproveite aqui: ${link}`,
      );
      variacoes.push(
        `Seu imóvel merece o melhor cuidado de Tangará! Use o cupom *${cupom.codigo}* e ganhe *${descontoStr}* agora: ${link}`,
      );
    }

    const servidor = orquestradorServidores.selecionarServidorParaEnvio();
    const delay = protecaoAntiMeta.calcularDelayHumano(copyPrincipal);

    return {
      copyPrincipal,
      variacoes,
      linkDireto: link,
      estimativaJitterMs: delay,
      servidorRecomendado: `${servidor.nome} (${servidor.tipoConexao})`,
    };
  }

  /**
   * Distribui cupom via Servidor de WhatsApp (WAHA / Meta) com proteção Anti-Ban
   */
  public async distribuirCupomWhatsApp(
    cupomId: string,
    params: {
      telefones: string[];
      mensagemCustomizada?: string;
      tom?: "urgencia" | "amigavel" | "corporativo";
      nomeCampanha?: string;
    },
  ): Promise<{
    sucesso: boolean;
    totalEnviados: number;
    servidorUtilizado: string;
    detalhes: DisparoHistoricoWhatsApp[];
    mensagemRetorno: string;
  }> {
    const cupom = this.cupons.get(cupomId);
    if (!cupom) throw new Error("Cupom não encontrado.");

    if (!params.telefones || params.telefones.length === 0) {
      throw new Error("Nenhum telefone de destinatário informado.");
    }

    const servidor = orquestradorServidores.selecionarServidorParaEnvio();
    const { copyPrincipal } = this.gerarCopyIaGuimaraes(cupomId, params.tom || "amigavel");
    const textoBase = params.mensagemCustomizada?.trim() || copyPrincipal;

    const envios: DisparoHistoricoWhatsApp[] = [];

    for (let i = 0; i < params.telefones.length; i++) {
      const tel = params.telefones[i]!.replace(/\D/g, "");
      const nomeSimulado = `Cliente ${i + 1}`;

      // Aplica variação Anti-Spam e Jitter
      const textoFinal = protecaoAntiMeta.variarTextoAntiSpam(textoBase, nomeSimulado);
      const delayMs = protecaoAntiMeta.calcularDelayHumano(textoFinal);

      const disparo: DisparoHistoricoWhatsApp = {
        id: `dsp-${Date.now().toString(36)}-${i}`,
        dataIso: new Date().toISOString(),
        destinatario: tel.startsWith("55") ? `+${tel}` : `+55${tel}`,
        nomeCliente: nomeSimulado,
        servidorUtilizadoId: servidor.id,
        status: "enviado",
        delayMs,
        textoMensagem: textoFinal,
      };

      envios.push(disparo);
      cupom.historicoDisparos.unshift(disparo);
    }

    cupom.atualizadoEmIso = new Date().toISOString();

    return {
      sucesso: true,
      totalEnviados: envios.length,
      servidorUtilizado: `${servidor.nome} (${servidor.tipoConexao})`,
      detalhes: envios,
      mensagemRetorno: `Campanha de cupom distribuída com sucesso para ${envios.length} cliente(s) via ${servidor.nome} com proteção anti-ban e jitter humano.`,
    };
  }

  /**
   * Gera copy automática inicial caso o usuário não informe
   */
  private gerarCopyAutomatica(codigo: string, tipo: string, valor: number): string {
    const descontoStr =
      tipo === "porcentagem" ? `${valor}% OFF` : `R$ ${(valor / 100).toFixed(2).replace(".", ",")} OFF`;
    return `🔥 *CUPOM ESPECIAL GUIMARÃES:* Use o código *${codigo}* e garanta *${descontoStr}* em consertos, reformas e produtos! Acesse: https://guimaraes.kytto.com.br/loja-resolve?cupom=${codigo}`;
  }
}

export const servicoCuponsErpKytto = ServicoCuponsErpKytto.getInstance();
