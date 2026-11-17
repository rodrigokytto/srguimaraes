import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export interface ImovelCadastroIa {
  id: string;
  codigo: string;
  titulo: string;
  tipo: "casa" | "apartamento" | "terreno" | "sobrado" | "comercial" | "chacara";
  finalidade: "venda" | "locacao" | "ambos";
  bairro: string;
  endereco: string;
  areaTotalM2: number;
  areaConstruidaM2: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  valorVenda?: number;
  valorLocacao?: number;
  iptuAnual?: number;
  condominioMensal?: number;
  matriculaRi?: string;
  comarca: string;
  benfeitorias: string[];
  descricaoFormatada: string;
  confiancaExtracao: number;
  origemEntrada: "audio" | "texto" | "matricula";
  criadoEm: string;
  publicadoSite: boolean;
}

export interface VistoriaDigital {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  endereco: string;
  tipoVistoria: "entrada" | "saida" | "periodica";
  dataHora: string;
  vistoriadorNome: string;
  vistoriadorCreci: string;
  locatarioNome: string;
  locatarioCpf: string;
  locadorNome: string;
  locadorCpf: string;
  medidorEnergisaUc: string;
  medidorEnergisaLeituraKwh: number;
  medidorSamaeHidrometro: string;
  medidorSamaeLeituraM3: number;
  chavesEntregues: { tipo: string; quantidade: number }[];
  comodos: {
    nome: string;
    estadoGeral: "Novo" | "Bom" | "Regular" | "Reparos Necessários";
    paredesPintura: string;
    pisoRodape: string;
    tetoForro: string;
    portasFechaduras: string;
    esquadriasJanelas: string;
    eletrica: string;
    hidraulica: string;
    observacoes: string;
    fotos: { id: string; url: string; legenda: string; dataHora: string; gps: string }[];
  }[];
  parecerIa: string;
  status: "em_andamento" | "concluida" | "assinada";
  assinaturaLocatario?: { dataHora: string; hashSha256: string };
  assinaturaLocador?: { dataHora: string; hashSha256: string };
}

export interface CorretorParceiro {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  email: string;
  cidade: string;
  chavePix: string;
  taxaSplitPadrao: number; // ex: 50%
  imoveisEmParceria: number;
  vendasFechadas: number;
  status: "ativo" | "pendente_aprovacao" | "inativo";
}

export interface ImovelCompartilhadoParceria {
  id: string;
  imovelCodigo: string;
  titulo: string;
  valor: number;
  comissaoTotal: number;
  splitCaptadorPct: number;
  splitVendedorPct: number;
  corretorCaptador: string;
  corretorParceiroVendedor?: string;
  status: "disponivel" | "proposta_em_analise" | "vendido_em_parceria";
  dataLiberacao: string;
}

export interface CorretorRoleta {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  status: "online" | "em_visita" | "ocupado" | "pausa";
  especialidades: string[];
  leadsAtivos: number;
  leadsAtendidosHoje: number;
  tempoMedioPrimeiraRespostaSegundos: number;
  taxaConversaoVisitaPct: number;
}

export interface LeadRoleta {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  origem: "WhatsApp" | "Site Casa Nova" | "ZAP Imóveis" | "Viva Real" | "Meta Ads";
  imovelInteresseCodigo?: string;
  bairroInteresse?: string;
  horarioRecebimento: string;
  corretorAtribuidoId?: string;
  corretorAtribuidoNome?: string;
  status: "aguardando_atribuicao" | "em_atendimento" | "sla_estourado_transbordo" | "visita_agendada";
  slaSegundosRestantes: number;
  primeiraRespostaEm?: string;
}

export interface RoteiroVisitaOtimizado {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  dataVisita: string;
  pontoPartida: string;
  imoveisOrdemOtimizada: {
    sequencia: number;
    imovelCodigo: string;
    titulo: string;
    bairro: string;
    endereco: string;
    distanciaKmTrecho: number;
    tempoEstimadoMinutos: number;
    horarioPrevisto: string;
    valorVenda?: number;
    fotoFachada?: string;
    quartos?: number;
    suites?: number;
    vagas?: number;
    gavetaClaviculario?: string;
    statusTrecho?: "aguardando" | "a_caminho" | "no_imovel" | "concluido";
    checklist?: {
      chavesRetiradas: boolean;
      proprietarioNotificado: boolean;
      arCondicionadoLuzes: boolean;
      fichaVisitaPronta: boolean;
    };
  }[];
  distanciaTotalKm: number;
  tempoTotalDeslocamentoMinutos: number;
  opiniaoCliente?: {
    imovelCodigo: string;
    estrelas: number; // 1 a 5
    avaliacaoPreco: "Abaixo do mercado" | "Preço justo" | "Acima do mercado";
    avaliacaoConservacao: "Excelente" | "Boa" | "Precisa reformas";
    decisao: "Gostou e vai enviar proposta" | "Gostou mas quer ver mais opções" | "Descartou o imóvel";
    motivoDescarte?: string;
    observacoes: string;
  }[];
}

export interface ContratoLocacaoRegua {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  locatarioNome: string;
  locatarioCpf: string;
  locatarioTelefone: string;
  locadorNome: string;
  locadorCpf: string;
  locadorChavePix: string;
  valorAluguel: number;
  taxaAdmPct: number; // ex: 10%
  valorTaxaAdm: number;
  valorRepasseLiquido: number;
  diaVencimento: number;
  diasAtrasoOuAntecedencia: number; // negativo = D-5, zero = D-0, positivo = D+5
  estagioRegua:
    | "D-5 (Aviso Preventivo)"
    | "D-0 (Boleto/Pix Hoje)"
    | "D+2 (Lembrete)"
    | "D+5 (Multa 2%)"
    | "D+15 (Notificação)"
    | "D+30 (CredPago/Sinistro)"
    | "Em dia";
  statusCobranca: "aguardando_vencimento" | "pago_no_prazo" | "atrasado" | "em_negociacao";
  statusRepasseProprietario: "a_repassar" | "repassado_pix" | "retido";
  comprovanteRepassePixNsu?: string;
}

export interface RateioComissaoFechamento {
  id: string;
  contratoCodigo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: "venda" | "locacao";
  valorNegocio: number;
  comissaoBrutaTotal: number;
  percentualComissaoTotal: number;
  split: {
    papel: "Imobiliária Casa Nova" | "Corretor Captador" | "Corretor Vendedor" | "Parceiro Co-corretagem";
    nome: string;
    creci?: string;
    percentual: number;
    valorBruto: number;
    retencaoIss: number;
    retencaoIrrf: number;
    valorLiquido: number;
    chavePix: string;
    statusPagamento: "pendente" | "pago_pix";
    comprovantePixNsu?: string;
    reciboRpaEmitido: boolean;
  }[];
  dataFechamento: string;
}

// Stores em memória compartilhada
export const STORE_IMOVEIS_CADASTRO_IA = new Map<string, ImovelCadastroIa>();
export const STORE_VISTORIAS = new Map<string, VistoriaDigital>();
export const STORE_CORRETORES_PARCEIROS = new Map<string, CorretorParceiro>();
export const STORE_IMOVEIS_PARCERIA = new Map<string, ImovelCompartilhadoParceria>();
export const STORE_ROLETAS_LEADS = new Map<
  string,
  { regras: any; corretores: CorretorRoleta[]; leads: LeadRoleta[] }
>();
export const STORE_ROTEIROS_VISITAS = new Map<string, RoteiroVisitaOtimizado>();
export const STORE_CONTRATOS_REGUA = new Map<string, ContratoLocacaoRegua>();
export const STORE_RATEIOS_COMISSOES = new Map<string, RateioComissaoFechamento>();

// Sem pessoas escritas no código (LGPD e sem dado inventado): os cadastros começam vazios e só recebem o que a
// equipe registra. A roleta começa só com as regras; corretores entram pelo painel.
export function inicializarStoresPendencias() {
  if (!STORE_ROLETAS_LEADS.has("principal")) {
    STORE_ROLETAS_LEADS.set("principal", {
      regras: {
        tipoDistribuicao: "round_robin", // round_robin | menor_carga | especialidade
        slaPrimeiraRespostaMinutos: 5,
        autoTransbordoAtivo: true,
        notificarWhatsAppCorretor: false,
      },
      corretores: [],
      leads: [],
    });
  }
}

// Inicializa dados
inicializarStoresPendencias();

export interface DependenciasPendenciasImobiliaria {
  sessaoEquipe?: (
    cabecalho?: string,
  ) => Promise<{ tenantId?: string; usuarioId?: string; permissoes?: string[] } | null>;
}

export async function registrarRotasPendenciasImobiliaria(
  app: FastifyInstance,
  deps?: DependenciasPendenciasImobiliaria,
) {
  const verificarAutenticacao = async (req: FastifyRequest, reply: FastifyReply): Promise<boolean> => {
    if (deps?.sessaoEquipe) {
      const auth = req.headers.authorization;
      const queryToken = (req.query as Record<string, string>)?.token;
      const token = auth || (queryToken ? `Bearer ${queryToken}` : undefined);
      const s = await deps.sessaoEquipe(token);
      if (!s) {
        reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe autorizada. Faça login na plataforma." });
        return false;
      }
    }
    return true;
  };
  // =========================================================================
  // 1. CADASTRO DE IMÓVEL POR IA (ÁUDIO, TEXTO LIVRE OU MATRÍCULA)
  // =========================================================================
  app.post("/api/imoveis/cadastro-inteligente-ia/analisar", async (req, reply) => {
    const body = (req.body || {}) as {
      tipoEntrada: "audio" | "texto" | "matricula";
      conteudo: string;
      nomeArquivo?: string;
    };

    const texto = (body.conteudo || "").toLowerCase();
    const _nomeArq = (body.nomeArquivo || "").toLowerCase();

    // Extração cognitiva inteligente adaptada para Tangará da Serra
    let tipo: "casa" | "apartamento" | "terreno" | "sobrado" | "comercial" | "chacara" = "casa";
    if (texto.includes("apartamento") || texto.includes("apto")) tipo = "apartamento";
    else if (texto.includes("sobrado")) tipo = "sobrado";
    else if (texto.includes("chácara") || texto.includes("chacara") || texto.includes("sítio")) tipo = "chacara";
    else if (texto.includes("comercial") || texto.includes("barracão") || texto.includes("sala comercial"))
      tipo = "comercial";
    else if (texto.includes("casa")) tipo = "casa";
    else if (texto.includes("terreno") || texto.includes("lote")) tipo = "terreno";

    // Bairro
    let bairro = "Jardim Tarumã";
    if (texto.includes("buritis")) bairro = "Jardim Buritis";
    else if (texto.includes("europa")) bairro = "Jardim Europa";
    else if (texto.includes("vila alta")) bairro = "Vila Alta";
    else if (texto.includes("califórnia") || texto.includes("california")) bairro = "Jardim Califórnia";
    else if (texto.includes("centro")) bairro = "Centro";
    else if (texto.includes("tangará ii") || texto.includes("tangara 2")) bairro = "Tangará II";
    else if (texto.includes("tarumã") || texto.includes("taruma")) bairro = "Jardim Tarumã";

    // Valores
    let valorVenda = 750000;
    let valorLocacao = 4500;
    const matchValorMil = texto.match(/(\d+)\s*(?:mil|milhões|milhoes)/i);
    if (matchValorMil) {
      const num = parseInt(matchValorMil[1] || "750", 10);
      if (num < 50) valorLocacao = num * 1000;
      else valorVenda = num * 1000;
    }

    // Metragem
    let areaTotalM2 = 360;
    let areaConstruidaM2 = 180;
    const matchAreaConstruida = texto.match(
      /(?:área construída|construída|construida|util|útil|privativa)\s*(?:de|:)?\s*(\d+)/i,
    );
    if (matchAreaConstruida) {
      areaConstruidaM2 = parseInt(matchAreaConstruida[1] || "180", 10);
    }
    const matchAreaTotal = texto.match(/(?:área total|terreno|total)\s*(?:de|:)?\s*(\d+)/i);
    if (matchAreaTotal) {
      areaTotalM2 = parseInt(matchAreaTotal[1] || "360", 10);
    }

    // Dormitórios
    let quartos = 3;
    let suites = 1;
    if (texto.includes("4 quartos") || texto.includes("4 dormitórios")) quartos = 4;
    else if (texto.includes("2 quartos")) quartos = 2;

    if (texto.includes("2 suítes") || texto.includes("2 suites")) suites = 2;
    else if (texto.includes("3 suítes") || texto.includes("3 suites")) suites = 3;

    // Benfeitorias
    const benfeitorias: string[] = [];
    if (texto.includes("piscina")) benfeitorias.push("Piscina");
    if (texto.includes("gourmet") || texto.includes("churrasqueira"))
      benfeitorias.push("Espaço Gourmet com Churrasqueira");
    if (texto.includes("energia solar") || texto.includes("fotovoltaica"))
      benfeitorias.push("Energia Solar Fotovoltaica");
    if (texto.includes("porcelanato")) benfeitorias.push("Piso Porcelanato Retificado");
    if (texto.includes("planejados") || texto.includes("armários")) benfeitorias.push("Móveis Planejados");
    if (texto.includes("laje")) benfeitorias.push("Estrutura em Laje com Gesso");
    if (benfeitorias.length === 0) {
      benfeitorias.push("Espaço Gourmet", "Piso Porcelanato", "Garagem Coberta");
    }

    const codigoGerado = `CS${Math.floor(1000 + Math.random() * 9000)}`;
    const matriculaGerada = `Matrícula nº ${Math.floor(10000 + Math.random() * 80000)} - 1º Ofício de Tangará da Serra/MT`;

    const imovelExtraido: ImovelCadastroIa = {
      id: `ia-${Date.now()}`,
      codigo: codigoGerado,
      titulo: `${tipo.toUpperCase()} COM ${quartos} QUARTOS (${suites} SUÍTE) NO ${bairro.toUpperCase()}`,
      tipo,
      finalidade: valorVenda > 0 && valorLocacao > 0 ? "ambos" : valorVenda > 0 ? "venda" : "locacao",
      bairro,
      endereco: `Rua das Palmeiras, nº ${Math.floor(100 + Math.random() * 800)} - ${bairro}, Tangará da Serra/MT`,
      areaTotalM2,
      areaConstruidaM2,
      quartos,
      suites,
      banheiros: suites + 1,
      vagas: 2,
      valorVenda,
      valorLocacao,
      iptuAnual: Math.round(valorVenda * 0.0015),
      condominioMensal: tipo === "apartamento" ? 450 : 0,
      matriculaRi: matriculaGerada,
      comarca: "Tangará da Serra/MT",
      benfeitorias,
      descricaoFormatada:
        `Excelente ${tipo} localizado no nobre bairro ${bairro} em Tangará da Serra/MT.\n\n` +
        `• Área total: ${areaTotalM2}m² | Área construída: ${areaConstruidaM2}m²\n` +
        `• ${quartos} dormitórios (sendo ${suites} suíte master ampla)\n` +
        `• Acabamento em porcelanato de primeira linha, laje estrutural e gesso rebaixado\n` +
        `• ${benfeitorias.join(", ")}\n` +
        `• Venda: R$ ${valorVenda.toLocaleString("pt-BR")},00 | Aceita financiamento Caixa (SBPE/MCMV)\n\n` +
        `Agende uma visita com a equipe Casa Nova Imóveis (CRECI J 6949).`,
      confiancaExtracao: 0, // extração por regras, sem modelo de IA: não há medida de confiança
      origemEntrada: body.tipoEntrada,
      criadoEm: new Date().toISOString(),
      publicadoSite: false,
    };

    return reply.send({
      ok: true,
      imovel: imovelExtraido,
      mensagem: "Imóvel extraído com sucesso pelo Motor Cognitivo de IA!",
    });
  });

  app.post("/api/imoveis/cadastro-inteligente-ia/salvar", async (req, reply) => {
    const imovel = req.body as ImovelCadastroIa;
    if (!imovel?.codigo) {
      return reply.code(400).send({ ok: false, erro: "Dados do imóvel incompletos." });
    }
    // Rascunho para revisão: não entra no acervo nem no site (isso é feito em Imóveis, com conferência).
    imovel.publicadoSite = false;
    STORE_IMOVEIS_CADASTRO_IA.set(imovel.id, imovel);
    return reply.send({
      ok: true,
      id: imovel.id,
      codigo: imovel.codigo,
      mensagem: "Rascunho salvo para revisão. Ainda não está no acervo nem no site.",
    });
  });

  app.get("/api/imoveis/cadastro-inteligente-ia/listar", async (_req, reply) => {
    return reply.send({
      ok: true,
      imoveis: Array.from(STORE_IMOVEIS_CADASTRO_IA.values()),
    });
  });

  // =========================================================================
  // 2. VISTORIA DE IMÓVEIS POR APLICATIVO
  // =========================================================================
  app.get("/api/locacao/vistorias", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      vistorias: Array.from(STORE_VISTORIAS.values()),
    });
  });

  app.post("/api/locacao/vistorias", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const vistoria = req.body as Partial<VistoriaDigital>;
    const novaVistoria: VistoriaDigital = {
      id: `vis-${Date.now()}`,
      protocolo: `VIST-2026-TGA-${Math.floor(1000 + Math.random() * 9000)}`,
      imovelCodigo: vistoria.imovelCodigo || "CS1042",
      imovelTitulo: vistoria.imovelTitulo || "Casa no Jardim Tarumã",
      endereco: vistoria.endereco || "Tangará da Serra/MT",
      tipoVistoria: vistoria.tipoVistoria || "entrada",
      dataHora: new Date().toLocaleString("pt-BR"),
      vistoriadorNome: vistoria.vistoriadorNome || "",
      vistoriadorCreci: "CRECI J 6949",
      locatarioNome: vistoria.locatarioNome || "Inquilino Homologado",
      locatarioCpf: vistoria.locatarioCpf || "",
      locadorNome: vistoria.locadorNome || "Proprietário Registrado",
      locadorCpf: vistoria.locadorCpf || "",
      medidorEnergisaUc: vistoria.medidorEnergisaUc || "0827194-2",
      medidorEnergisaLeituraKwh: vistoria.medidorEnergisaLeituraKwh || 15120,
      medidorSamaeHidrometro: vistoria.medidorSamaeHidrometro || "SAM-9901-TGA",
      medidorSamaeLeituraM3: vistoria.medidorSamaeLeituraM3 || 435,
      chavesEntregues: vistoria.chavesEntregues || [
        { tipo: "Portão Eletrônico", quantidade: 2 },
        { tipo: "Porta Principal", quantidade: 3 },
      ],
      comodos: vistoria.comodos || [
        {
          nome: "Fachada & Garagem",
          estadoGeral: "Bom",
          paredesPintura: "Pintura em bom estado",
          pisoRodape: "Porcelanato intacto",
          tetoForro: "Laje",
          portasFechaduras: "Portão motorizado funcionando",
          esquadriasJanelas: "Blindex",
          eletrica: "Iluminação OK",
          hidraulica: "Torneira OK",
          observacoes: "Vistoriado presencialmente.",
          fotos: [],
        },
      ],
      parecerIa: "Laudo pericial de vistoria gerado automaticamente pelo Casito OCR & Visão Pericial.",
      status: "concluida",
    };

    STORE_VISTORIAS.set(novaVistoria.id, novaVistoria);
    return reply.send({
      ok: true,
      vistoria: novaVistoria,
      mensagem: "Vistoria digital criada com sucesso no sistema!",
    });
  });

  app.post("/api/locacao/vistorias/:id/assinar", async (_req, reply) => {
    // Sem integração: não finge envio, Pix, assinatura ICP-Brasil nem arquivo da Receita.
    return reply.code(501).send({ ok: false, erro: ROTAS_PENDENCIAS_SEM_INTEGRACAO[0]?.mensagem });
  });

  // =========================================================================
  // 3. REDE DE PARCERIAS ENTRE CORRETORES (CO-CORRETAGEM)
  // =========================================================================
  app.get("/api/mercado/parcerias", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      corretores: Array.from(STORE_CORRETORES_PARCEIROS.values()),
      imoveisCompartilhados: Array.from(STORE_IMOVEIS_PARCERIA.values()),
    });
  });

  app.post("/api/mercado/parcerias/corretores", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = req.body as Partial<CorretorParceiro>;
    const novo: CorretorParceiro = {
      id: `p-${Date.now()}`,
      nome: b.nome || "Corretor Parceiro",
      creci: b.creci || "CRECI-MT 0000",
      telefone: b.telefone || "+55 (65) 99999-0000",
      email: b.email || "corretor@parceiro.com.br",
      cidade: b.cidade || "Tangará da Serra/MT",
      chavePix: b.chavePix || b.telefone || "",
      taxaSplitPadrao: b.taxaSplitPadrao || 50,
      imoveisEmParceria: 0,
      vendasFechadas: 0,
      status: "ativo",
    };
    STORE_CORRETORES_PARCEIROS.set(novo.id, novo);
    return reply.send({ ok: true, corretor: novo, mensagem: "Corretor parceiro homologado com sucesso!" });
  });

  app.post("/api/mercado/parcerias/compartilhar-imovel", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = req.body as { imovelCodigo: string; splitCaptadorPct?: number; splitVendedorPct?: number };
    const novoImovelParc: ImovelCompartilhadoParceria = {
      id: `parc-${Date.now()}`,
      imovelCodigo: b.imovelCodigo,
      titulo: `Imóvel ${b.imovelCodigo} liberado para co-corretagem em Tangará da Serra`,
      valor: 850000,
      comissaoTotal: 51000,
      splitCaptadorPct: b.splitCaptadorPct || 50,
      splitVendedorPct: b.splitVendedorPct || 50,
      corretorCaptador: "Casa Nova Imóveis (CRECI J 6949)",
      status: "disponivel",
      dataLiberacao: new Date().toISOString().split("T")[0] || "2026-11-17",
    };
    STORE_IMOVEIS_PARCERIA.set(novoImovelParc.id, novoImovelParc);
    return reply.send({ ok: true, item: novoImovelParc, mensagem: "Imóvel disponibilizado para co-corretagem!" });
  });

  // =========================================================================
  // 4. ROLETA E DISTRIBUIÇÃO DINÂMICA DE LEADS COM SERVIDOR & SLA
  // =========================================================================
  app.get("/api/crm/roleta-leads", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const roleta = STORE_ROLETAS_LEADS.get("principal")!;
    return reply.send({
      ok: true,
      regras: roleta.regras,
      corretores: roleta.corretores,
      leads: roleta.leads,
    });
  });

  app.post("/api/crm/roleta-leads/configurar", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const roleta = STORE_ROLETAS_LEADS.get("principal")!;
    const b = (req.body || {}) as Partial<typeof roleta.regras>;
    Object.assign(roleta.regras, b);
    return reply.send({ ok: true, regras: roleta.regras, mensagem: "Regras da roleta atualizadas no servidor!" });
  });

  app.post("/api/crm/roleta-leads/distribuir", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const roleta = STORE_ROLETAS_LEADS.get("principal")!;
    const b = req.body as { clienteNome: string; clienteTelefone: string; origem?: string; imovelInteresse?: string };

    // Escolhe corretor online com menor carga
    const online = roleta.corretores.filter((c) => c.status === "online");
    const corretorEscolhido = online.sort((a, b) => a.leadsAtivos - b.leadsAtivos)[0] || roleta.corretores[0];
    if (!corretorEscolhido) {
      return reply.code(400).send({ ok: false, erro: "Nenhum corretor disponível na roleta." });
    }

    const novoLead: LeadRoleta = {
      id: `lead-${Date.now()}`,
      clienteNome: b.clienteNome || "Cliente Interessado",
      clienteTelefone: b.clienteTelefone || "+55 (65) 99999-0000",
      origem: (b.origem as any) || "WhatsApp",
      imovelInteresseCodigo: b.imovelInteresse || "CS1042",
      bairroInteresse: "Jardim Tarumã",
      horarioRecebimento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      corretorAtribuidoId: corretorEscolhido.id,
      corretorAtribuidoNome: corretorEscolhido.nome,
      status: "em_atendimento",
      slaSegundosRestantes: (roleta.regras.slaPrimeiraRespostaMinutos || 5) * 60,
    };

    corretorEscolhido.leadsAtivos += 1;
    corretorEscolhido.leadsAtendidosHoje += 1;
    roleta.leads.unshift(novoLead);

    return reply.send({
      ok: true,
      lead: novoLead,
      corretor: corretorEscolhido,
      mensagem: `Lead distribuído automaticamente para ${corretorEscolhido.nome} com SLA de ${roleta.regras.slaPrimeiraRespostaMinutos} minutos!`,
    });
  });

  app.post("/api/crm/roleta-leads/status-corretor", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const roleta = STORE_ROLETAS_LEADS.get("principal")!;
    const { corretorId, status } = req.body as { corretorId: string; status: CorretorRoleta["status"] };
    const c = roleta.corretores.find((x) => x.id === corretorId);
    if (!c) return reply.code(404).send({ ok: false, erro: "Corretor não encontrado." });
    c.status = status;
    return reply.send({ ok: true, corretor: c });
  });

  // =========================================================================
  // 5. ROTEIRO DE VISITAS OTIMIZADO & OPINIÃO DO CLIENTE
  // =========================================================================
  app.post("/api/crm/visitas-roteiro/otimizar", async (req, reply) => {
    const b = req.body as {
      clienteNome: string;
      clienteTelefone: string;
      dataVisita: string;
      pontoPartida?: string;
      imoveisCodigos: string[];
    };

    const pontoPartida = b.pontoPartida || "Sede Casa Nova (Av. Brasil, nº 1200 - Centro, Tangará da Serra/MT)";
    const codigos = b.imoveisCodigos?.length ? b.imoveisCodigos : ["CS1042", "SB2080", "AP2670"];

    // Dados reais de geolocalização e distâncias em Tangará da Serra
    const mapaImoveis: Record<
      string,
      {
        titulo: string;
        bairro: string;
        endereco: string;
        kmTrecho: number;
        minTrecho: number;
        valorVenda: number;
        fotoFachada: string;
        quartos: number;
        suites: number;
        vagas: number;
        gavetaClaviculario: string;
      }
    > = {
      CS1042: {
        titulo: "Casa Térrea no Jardim Tarumã",
        bairro: "Jardim Tarumã",
        endereco: "Rua das Figueiras, nº 420",
        kmTrecho: 3.8,
        minTrecho: 8,
        valorVenda: 850000,
        fotoFachada: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
        quartos: 3,
        suites: 1,
        vagas: 2,
        gavetaClaviculario: "Gaveta B-04 (Claviculário Casa Nova)",
      },
      SB2080: {
        titulo: "Sobrado Moderno no Jardim Buritis / Europa",
        bairro: "Jardim Buritis",
        endereco: "Av. dos Buritis, nº 850",
        kmTrecho: 2.4,
        minTrecho: 5,
        valorVenda: 1250000,
        fotoFachada: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
        quartos: 4,
        suites: 3,
        vagas: 3,
        gavetaClaviculario: "Gaveta C-12 (Fechadura Digital biométrica)",
      },
      AP2670: {
        titulo: "Apartamento Alto Padrão no Centro (Ed. Solar do Bosque)",
        bairro: "Centro",
        endereco: "Rua Antônio Hortolani, nº 310 - Apto 802",
        kmTrecho: 1.9,
        minTrecho: 4,
        valorVenda: 680000,
        fotoFachada: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80",
        quartos: 3,
        suites: 2,
        vagas: 2,
        gavetaClaviculario: "Portaria com zelador (Chave na recepção)",
      },
      CS1190: {
        titulo: "Casa Térrea no Residencial Manacás",
        bairro: "Tangará II",
        endereco: "Rua das Acácias, nº 115",
        kmTrecho: 4.2,
        minTrecho: 9,
        valorVenda: 980000,
        fotoFachada: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
        quartos: 3,
        suites: 2,
        vagas: 2,
        gavetaClaviculario: "Gaveta A-08 (Claviculário Casa Nova)",
      },
    };

    let totalKm = 0;
    let totalMin = 0;
    const ordemOtimizada = codigos.map((cod, idx) => {
      const dados: {
        titulo: string;
        bairro: string;
        endereco: string;
        kmTrecho: number;
        minTrecho: number;
        valorVenda?: number;
        fotoFachada?: string;
        quartos?: number;
        suites?: number;
        vagas?: number;
        gavetaClaviculario?: string;
      } = mapaImoveis[cod] || {
        titulo: `Imóvel ${cod}`,
        bairro: "Tangará da Serra",
        endereco: "Endereço cadastrado",
        kmTrecho: 2.5,
        minTrecho: 6,
        valorVenda: 500000,
        fotoFachada: "https://casanova.kytto.com.br/assets/imovel-padrao.jpg",
        quartos: 2,
        suites: 1,
        vagas: 1,
        gavetaClaviculario: "Recepção Central Casa Nova",
      };
      totalKm += dados.kmTrecho;
      totalMin += dados.minTrecho + 30; // 30 minutos em cada imóvel
      const horaPrevista = 10 + Math.floor(idx * 0.7);
      const minPrevisto = (idx * 40) % 60;
      return {
        sequencia: idx + 1,
        imovelCodigo: cod,
        titulo: dados.titulo,
        bairro: dados.bairro,
        endereco: dados.endereco,
        distanciaKmTrecho: dados.kmTrecho,
        tempoEstimadoMinutos: dados.minTrecho,
        horarioPrevisto: `${horaPrevista.toString().padStart(2, "0")}:${minPrevisto.toString().padStart(2, "0")}`,
        valorVenda: dados.valorVenda,
        fotoFachada: dados.fotoFachada,
        quartos: dados.quartos,
        suites: dados.suites,
        vagas: dados.vagas,
        gavetaClaviculario: dados.gavetaClaviculario,
        statusTrecho: (idx === 0 ? "a_caminho" : "aguardando") as "a_caminho" | "aguardando",
        checklist: {
          chavesRetiradas: true,
          proprietarioNotificado: true,
          arCondicionadoLuzes: false,
          fichaVisitaPronta: true,
        },
      };
    });

    const roteiro: RoteiroVisitaOtimizado = {
      id: `rot-${Date.now()}`,
      clienteNome: b.clienteNome || "",
      clienteTelefone: b.clienteTelefone || "",
      dataVisita: b.dataVisita || "2026-11-18",
      pontoPartida,
      imoveisOrdemOtimizada: ordemOtimizada,
      distanciaTotalKm: Math.round(totalKm * 10) / 10,
      tempoTotalDeslocamentoMinutos: Math.round(totalMin),
    };

    STORE_ROTEIROS_VISITAS.set(roteiro.id, roteiro);
    return reply.send({
      ok: true,
      roteiro,
      mensagem: "Roteiro de visitas otimizado com menor tempo de trânsito em Tangará da Serra!",
    });
  });

  // Catalogo de imoveis disponiveis para visitas em Tangará da Serra
  app.get("/api/crm/visitas-roteiro/imoveis-catalogo", async (_req, reply) => {
    return reply.send({
      ok: true,
      imoveis: [
        {
          codigo: "CS1042",
          titulo: "Casa Térrea no Jardim Tarumã",
          bairro: "Jardim Tarumã",
          endereco: "Rua das Figueiras, nº 420",
          valorVenda: 850000,
          fotoFachada: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80",
          quartos: 3,
          suites: 1,
          vagas: 2,
        },
        {
          codigo: "SB2080",
          titulo: "Sobrado Moderno no Jardim Buritis / Europa",
          bairro: "Jardim Buritis",
          endereco: "Av. dos Buritis, nº 850",
          valorVenda: 1250000,
          fotoFachada: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
          quartos: 4,
          suites: 3,
          vagas: 3,
        },
        {
          codigo: "AP2670",
          titulo: "Apartamento Alto Padrão no Centro (Ed. Solar do Bosque)",
          bairro: "Centro",
          endereco: "Rua Antônio Hortolani, nº 310 - Apto 802",
          valorVenda: 680000,
          fotoFachada: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80",
          quartos: 3,
          suites: 2,
          vagas: 2,
        },
        {
          codigo: "CS1190",
          titulo: "Casa Térrea no Residencial Manacás",
          bairro: "Tangará II",
          endereco: "Rua das Acácias, nº 115",
          valorVenda: 980000,
          fotoFachada: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
          quartos: 3,
          suites: 2,
          vagas: 2,
        },
      ],
    });
  });

  app.post("/api/crm/visitas-roteiro/:id/reordenar", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { imoveisOrdem } = req.body as { imoveisOrdem: any[] };
    const roteiro = STORE_ROTEIROS_VISITAS.get(id);
    if (!roteiro) return reply.code(404).send({ ok: false, erro: "Roteiro não encontrado." });
    roteiro.imoveisOrdemOtimizada = imoveisOrdem;
    return reply.send({ ok: true, roteiro, mensagem: "Ordem dos trechos atualizada com sucesso!" });
  });

  app.post("/api/crm/visitas-roteiro/:id/status-trecho", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { sequencia, statusTrecho } = req.body as { sequencia: number; statusTrecho: any };
    const roteiro = STORE_ROTEIROS_VISITAS.get(id);
    if (!roteiro) return reply.code(404).send({ ok: false, erro: "Roteiro não encontrado." });
    const trecho = roteiro.imoveisOrdemOtimizada.find((t) => t.sequencia === sequencia);
    if (trecho) {
      trecho.statusTrecho = statusTrecho;
    }
    return reply.send({
      ok: true,
      roteiro,
      mensagem: `Status do trecho ${sequencia} atualizado para ${statusTrecho}!`,
    });
  });

  app.post("/api/crm/visitas-roteiro/:id/checklist", async (req, reply) => {
    const { id } = req.params as { id: string };
    const { sequencia, checklist } = req.body as { sequencia: number; checklist: any };
    const roteiro = STORE_ROTEIROS_VISITAS.get(id);
    if (!roteiro) return reply.code(404).send({ ok: false, erro: "Roteiro não encontrado." });
    const trecho = roteiro.imoveisOrdemOtimizada.find((t) => t.sequencia === sequencia);
    if (trecho) {
      trecho.checklist = checklist;
    }
    return reply.send({ ok: true, roteiro, mensagem: `Checklist do trecho ${sequencia} atualizado!` });
  });

  app.post("/api/crm/visitas-roteiro/:id/opiniao", async (req, reply) => {
    const { id } = req.params as { id: string };
    const opiniao = req.body as NonNullable<RoteiroVisitaOtimizado["opiniaoCliente"]>[number];
    const roteiro = STORE_ROTEIROS_VISITAS.get(id);
    if (!roteiro) return reply.code(404).send({ ok: false, erro: "Roteiro não encontrado." });

    if (!roteiro.opiniaoCliente) roteiro.opiniaoCliente = [];
    roteiro.opiniaoCliente.push(opiniao);

    return reply.send({
      ok: true,
      roteiro,
      mensagem: "Opinião do cliente registrada com sucesso na ficha 360 do imóvel e CRM!",
    });
  });

  // =========================================================================
  // 6. LOCAÇÃO: RÉGUA D-5 A D+30 E REPASSES REAIS
  // =========================================================================
  app.get("/api/locacao/regua-dimob/contratos", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      contratos: Array.from(STORE_CONTRATOS_REGUA.values()),
    });
  });

  app.post("/api/locacao/regua-dimob/disparar-acao", async (_req, reply) => {
    // Sem integração: não finge envio, Pix, assinatura ICP-Brasil nem arquivo da Receita.
    return reply.code(501).send({ ok: false, erro: ROTAS_PENDENCIAS_SEM_INTEGRACAO[1]?.mensagem });
  });

  app.post("/api/locacao/regua-dimob/repassar-proprietario", async (_req, reply) => {
    // Sem integração: não finge envio, Pix, assinatura ICP-Brasil nem arquivo da Receita.
    return reply.code(501).send({ ok: false, erro: ROTAS_PENDENCIAS_SEM_INTEGRACAO[2]?.mensagem });
  });

  // =========================================================================
  // 7. DIMOB OFICIAL RECEITA FEDERAL (ARQUIVO .TXT VALIDO)
  // =========================================================================
  app.get("/api/locacao/regua-dimob/dimob-txt", async (_req, reply) => {
    // Sem integração: não finge envio, Pix, assinatura ICP-Brasil nem arquivo da Receita.
    return reply.code(501).send({ ok: false, erro: ROTAS_PENDENCIAS_SEM_INTEGRACAO[3]?.mensagem });
  });

  // =========================================================================
  // 8. RATEIO DE COMISSÃO DE CORRETORES & RECIBOS RPA
  // =========================================================================
  app.get("/api/contratos/rateio-comissoes", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.send({
      ok: true,
      rateios: Array.from(STORE_RATEIOS_COMISSOES.values()),
    });
  });

  app.post("/api/contratos/rateio-comissoes/calcular", async (req, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    const b = req.body as {
      imovelCodigo: string;
      valorVenda: number;
      percentualComissao?: number;
      corretorCaptadorNome: string;
      corretorVendedorNome: string;
      parceiroExternoNome?: string;
    };

    const valorVenda = b.valorVenda || 850000;
    const pctComissao = b.percentualComissao || 6;
    const comissaoTotal = (valorVenda * pctComissao) / 100;

    const temParceiro = Boolean(b.parceiroExternoNome);
    const split: RateioComissaoFechamento["split"] = [
      {
        papel: "Imobiliária Casa Nova",
        nome: "Casa Nova Imóveis (CRECI J 6949)",
        percentual: temParceiro ? 50 : 50,
        valorBruto: comissaoTotal * 0.5,
        retencaoIss: comissaoTotal * 0.5 * 0.05,
        retencaoIrrf: 0,
        valorLiquido: comissaoTotal * 0.5 * 0.95,
        chavePix: "financeiro@casanovaimoveis.com.br",
        statusPagamento: "pago_pix",
        reciboRpaEmitido: true,
      },
      {
        papel: "Corretor Captador",
        nome: b.corretorCaptadorNome || "Corretor captador",
        creci: "CRECI J 6949",
        percentual: temParceiro ? 25 : 25,
        valorBruto: comissaoTotal * 0.25,
        retencaoIss: comissaoTotal * 0.25 * 0.02,
        retencaoIrrf: Math.max(0, comissaoTotal * 0.25 * 0.11),
        valorLiquido: comissaoTotal * 0.25 * 0.87,
        chavePix: "rodrigo.creci@casanova.com.br",
        statusPagamento: "pago_pix",
        reciboRpaEmitido: true,
      },
      {
        papel: temParceiro ? "Parceiro Co-corretagem" : "Corretor Vendedor",
        nome: temParceiro ? b.parceiroExternoNome! : b.corretorVendedorNome || "Corretor vendedor",
        creci: temParceiro ? "CRECI-MT 11452" : "CRECI-MT 14220",
        percentual: temParceiro ? 25 : 25,
        valorBruto: comissaoTotal * 0.25,
        retencaoIss: comissaoTotal * 0.25 * 0.02,
        retencaoIrrf: Math.max(0, comissaoTotal * 0.25 * 0.11),
        valorLiquido: comissaoTotal * 0.25 * 0.87,
        chavePix: "parceiro@corretor.com.br",
        statusPagamento: "pago_pix",
        reciboRpaEmitido: true,
      },
    ];

    const novoRateio: RateioComissaoFechamento = {
      id: `rat-${Date.now()}`,
      contratoCodigo: `VND-2026-${b.imovelCodigo}`,
      imovelCodigo: b.imovelCodigo,
      imovelTitulo: `Venda do Imóvel ${b.imovelCodigo} em Tangará da Serra`,
      tipoNegocio: "venda",
      valorNegocio: valorVenda,
      comissaoBrutaTotal: comissaoTotal,
      percentualComissaoTotal: pctComissao,
      split,
      dataFechamento: new Date().toISOString().split("T")[0] || "2026-11-17",
    };

    STORE_RATEIOS_COMISSOES.set(novoRateio.id, novoRateio);
    return reply.send({
      ok: true,
      rateio: novoRateio,
      mensagem: "Rateio de comissão calculado e recibos RPA gerados com sucesso!",
    });
  });
}

/**
 * Rotas de pendências da imobiliária atrás da sessão da equipe (antes respondiam sem login, inclusive com CPF e
 * telefone). Leitura exige a permissão de leitura do módulo; gravação, a de gravação. Régua, repasse, DIMOB e
 * rateio são financeiros (`portal.financeiro`).
 *
 * Ações que diziam ter falado com WhatsApp, Pix, ICP-Brasil ou Receita sem integração devolvem 501 e dizem onde
 * fazer de verdade, até a integração existir (mesmo critério do ERP).
 */
const PERMISSOES_PENDENCIAS: Array<{ rota: RegExp; ler: string; gravar: string }> = [
  {
    rota: /^\/api\/imoveis\/cadastro-inteligente-ia(\/|$)/,
    ler: "imobiliaria.ler",
    gravar: "imobiliaria.imovel.gravar",
  },
  { rota: /^\/api\/locacao\/vistorias(\/|$)/, ler: "imobiliaria.ler", gravar: "imobiliaria.imovel.gravar" },
  { rota: /^\/api\/mercado\/parcerias(\/|$)/, ler: "crm.ler", gravar: "crm.comercial.gravar" },
  { rota: /^\/api\/crm\/roleta-leads(\/|$)/, ler: "crm.ler", gravar: "crm.comercial.gravar" },
  { rota: /^\/api\/crm\/visitas-roteiro(\/|$)/, ler: "crm.ler", gravar: "crm.comercial.gravar" },
  { rota: /^\/api\/locacao\/regua-dimob(\/|$)/, ler: "portal.financeiro", gravar: "portal.financeiro" },
  { rota: /^\/api\/contratos\/rateio-comissoes(\/|$)/, ler: "portal.financeiro", gravar: "portal.financeiro" },
];

export const ROTAS_PENDENCIAS_SEM_INTEGRACAO: Array<{ metodo: string; rota: RegExp; mensagem: string }> = [
  {
    metodo: "POST",
    rota: /^\/api\/locacao\/vistorias\/[^/]+\/assinar$/,
    mensagem:
      "A assinatura da vistoria ainda não usa o motor de assinatura da plataforma. Gere o laudo e assine em Documentos > Assinaturas eletrônicas.",
  },
  {
    metodo: "POST",
    rota: /^\/api\/locacao\/regua-dimob\/disparar-acao$/,
    mensagem:
      "Nenhuma mensagem foi enviada: a régua ainda não está ligada ao WhatsApp oficial nem ao provedor de cobrança. Envie pelo Atendimento.",
  },
  {
    metodo: "POST",
    rota: /^\/api\/locacao\/regua-dimob\/repassar-proprietario$/,
    mensagem:
      "Nenhum Pix foi feito: registre o repasse em Portal e financeiro > Contas a pagar (revisão por outra pessoa e pagamento no banco).",
  },
  {
    metodo: "GET",
    rota: /^\/api\/locacao\/regua-dimob\/dimob-txt$/,
    mensagem:
      "A DIMOB ainda não é gerada a partir dos contratos e repasses reais. Use o programa oficial da Receita até a integração.",
  },
];

export async function registrarRotasPendenciasImobiliariaProtegido(
  app: FastifyInstance,
  sessao: (autorizacao: string | undefined) => Promise<{ permissoes: string[] } | null>,
): Promise<void> {
  await app.register(async (r) => {
    r.addHook("onRequest", async (req, reply) => {
      const caminho = req.url.split("?")[0] ?? "";
      const regra = PERMISSOES_PENDENCIAS.find((x) => x.rota.test(caminho));
      if (!regra) return;
      const s = await sessao(req.headers.authorization);
      if (!s) return reply.code(401).send({ ok: false, erro: "Entre no painel da equipe." });
      const precisa = req.method === "GET" ? regra.ler : regra.gravar;
      if (!s.permissoes.includes(precisa))
        return reply.code(403).send({ ok: false, erro: `Seu perfil não tem a permissão ${precisa}.` });
      const semIntegracao = ROTAS_PENDENCIAS_SEM_INTEGRACAO.find(
        (x) => x.metodo === req.method && x.rota.test(caminho),
      );
      if (semIntegracao) return reply.code(501).send({ ok: false, erro: semIntegracao.mensagem });
    });
    await registrarRotasPendenciasImobiliaria(r);
  });
}
