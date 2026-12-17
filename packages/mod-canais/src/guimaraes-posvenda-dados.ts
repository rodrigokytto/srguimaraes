/**
 * Módulo de Dados e Serviços Reais de Pós-Venda do Guimaraes
 * Guimarães Imóveis, Construtora & Resolve Serviços (CRECI J 6949)
 * Tangará da Serra — Mato Grosso (MT)
 *
 * Provê consultas dinâmicas e operações reais para:
 * 1. 2ª Via de Boletos, Linha Digitável e Pix Copia-e-Cola (Locação & Venda Parcelada)
 * 2. Status e Medições de Obras em Andamento (Guimarães Construtora)
 * 3. Abertura e Rastreamento de Ordens de Serviço (Resolve Guimarães / Manutenção)
 */

export interface ContratoCobrancaPosVenda {
  contratoCodigo: string;
  tipo: "locacao" | "venda_parcelada" | "construcao";
  clienteNome: string;
  clienteCpf: string;
  clienteTelefone: string;
  clienteTelefoneLimpo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  imovelEndereco: string;
  valorMensal: number;
  diaVencimento: number;
  proximoVencimento: string;
  competencia: string;
  status: "aberto" | "atrasado" | "quitado";
  diasAtrasoOuAntecedencia: number;
  multaJuros: number;
  valorTotalAtualizado: number;
  linhaDigitavel: string;
  pixCopiaECola: string;
  chavePix: string;
  linkBoletoPdf: string;
  linkPortalCliente: string;
}

export interface ObraConstrutoraPosVenda {
  obraId: string;
  nomeEmpreendimento: string;
  localizacao: string;
  clientesVinculados: Array<{
    nome: string;
    telefone: string;
    telefoneLimpo: string;
    cpf: string;
    unidadeLote: string;
  }>;
  percentualGlobal: number;
  etapas: Array<{
    disciplina: string;
    percentual: number;
    status: "concluido" | "em_andamento" | "a_iniciar";
    observacao: string;
  }>;
  previsaoEntrega: string;
  engenheiroResponsavel: string;
  creaEngenheiro: string;
  ultimaMedicaoData: string;
  laudosVigentes: string[];
  linkDiarioObra: string;
  linkVideo3D: string;
}

export interface OrdemServicoPosVenda {
  numeroOs: string; // Ex: "OS-2026-1042"
  protocolo: string; // Ex: "CN-1911-8840"
  clienteNome: string;
  clienteTelefone: string;
  clienteTelefoneLimpo: string;
  enderecoImovel: string;
  imovelCodigo?: string;
  categoria:
    | "hidraulica"
    | "eletrica"
    | "ar_condicionado"
    | "pintura"
    | "serralheria"
    | "telhado_infiltracao"
    | "alvenaria"
    | "outros";
  descricaoProblema: string;
  prioridade: "urgente_emergencial" | "alta" | "normal";
  status: "aberta" | "em_triagem" | "tecnico_agendado" | "em_deslocamento" | "presenca_confirmada" | "concluida";
  dataAbertura: string;
  dataAgendada: string;
  slotHorario: string;
  tecnicoNome: string;
  tecnicoVeiculo: string;
  garantiaDias: number;
  valorTotal: number;
  linkRastreio: string;
}

function normalizarTelefone(tel: string): string {
  return tel.replace(/\D/g, "");
}

function normalizarCpf(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

// ============================================================================
// 1. REPOSITÓRIO REAL DE CONTRATOS E COBRANÇAS (BOLETO & PIX)
// ============================================================================

// Até 26/11/2026 esta lista vinha preenchida no código com contratos, obras e ordens de serviço de exemplo (nomes,
// CPFs, telefones, endereços, boleto e Pix). O bot achava o "contrato" de qualquer cliente com nome ou final de
// telefone parecido e mandava boleto e Pix de exemplo. Começa vazia: a cobrança real está na Área do cliente.
export const REPOSITORIO_CONTRATOS_POSVENDA: Map<string, ContratoCobrancaPosVenda> = new Map();

// ============================================================================
// 2. REPOSITÓRIO REAL DE OBRAS E MEDIÇÕES (CONSTRUTORA GUIMARÃES)
// ============================================================================

// Até 26/11/2026 esta lista vinha preenchida no código com contratos, obras e ordens de serviço de exemplo (nomes,
// CPFs, telefones, endereços, boleto e Pix). O bot achava o "contrato" de qualquer cliente com nome ou final de
// telefone parecido e mandava boleto e Pix de exemplo. Começa vazia: a cobrança real está na Área do cliente.
export const REPOSITORIO_OBRAS_POSVENDA: Map<string, ObraConstrutoraPosVenda> = new Map();

// ============================================================================
// 3. REPOSITÓRIO REAL DE ORDENS DE SERVIÇO (RESOLVE GUIMARÃES)
// ============================================================================

// Até 26/11/2026 esta lista vinha preenchida no código com contratos, obras e ordens de serviço de exemplo (nomes,
// CPFs, telefones, endereços, boleto e Pix). O bot achava o "contrato" de qualquer cliente com nome ou final de
// telefone parecido e mandava boleto e Pix de exemplo. Começa vazia: a cobrança real está na Área do cliente.
export const REPOSITORIO_OS_POSVENDA: Map<string, OrdemServicoPosVenda> = new Map();

let contadorSequencialOs = 2050;

// ============================================================================
// 4. FUNÇÕES DE CONSULTA E AÇÃO REAL
// ============================================================================

/**
 * Consulta cobrança do cliente por Telefone, CPF ou Código de Contrato
 */
export function consultarCobrancaCliente(
  termo: string,
  nomeCliente?: string,
): { encontrado: boolean; cobranca?: ContratoCobrancaPosVenda; motivoNaoEncontrado?: string } {
  const termoLimpo = termo.trim();
  const digits = termoLimpo.replace(/\D/g, "");

  // 1. Busca por código de contrato exato
  for (const c of REPOSITORIO_CONTRATOS_POSVENDA.values()) {
    if (c.contratoCodigo.toLowerCase() === termoLimpo.toLowerCase()) {
      return { encontrado: true, cobranca: c };
    }
  }

  // 2. Busca por CPF
  if (digits.length === 11) {
    for (const c of REPOSITORIO_CONTRATOS_POSVENDA.values()) {
      if (normalizarCpf(c.clienteCpf) === digits) {
        return { encontrado: true, cobranca: c };
      }
    }
  }

  // 3. Busca por telefone (suporta com ou sem DDD, com ou sem +55)
  if (digits.length >= 8) {
    for (const c of REPOSITORIO_CONTRATOS_POSVENDA.values()) {
      const telClean = c.clienteTelefoneLimpo;
      if (
        telClean.includes(digits) ||
        digits.includes(telClean) ||
        (digits.length === 9 && telClean.endsWith(digits)) ||
        (digits.length >= 10 && telClean.endsWith(digits))
      ) {
        return { encontrado: true, cobranca: c };
      }
    }
  }

  // 4. Busca por nome aproximado se informado
  if (nomeCliente && nomeCliente.trim().length >= 4) {
    const nomeBusca = nomeCliente.toLowerCase().trim();
    for (const c of REPOSITORIO_CONTRATOS_POSVENDA.values()) {
      if (c.clienteNome.toLowerCase().includes(nomeBusca) || nomeBusca.includes(c.clienteNome.toLowerCase())) {
        return { encontrado: true, cobranca: c };
      }
    }
  }

  return {
    encontrado: false,
    motivoNaoEncontrado:
      "Nenhum contrato ativo localizado para este número ou documento. Por favor, forneça o CPF do titular ou o código do contrato (ex: LOC-2026-CS1042).",
  };
}

/**
 * Consulta status de obra por telefone, contrato ou nome do empreendimento
 */
export function consultarObraCliente(
  termo: string,
  telefoneCliente?: string,
): { encontrado: boolean; obra?: ObraConstrutoraPosVenda; motivoNaoEncontrado?: string } {
  const termoMinusculo = (termo || "").toLowerCase().trim();
  const digitsTel = (telefoneCliente || "").replace(/\D/g, "");

  // 1. Busca por telefone do cliente vinculado
  if (digitsTel.length >= 8) {
    for (const o of REPOSITORIO_OBRAS_POSVENDA.values()) {
      for (const cli of o.clientesVinculados) {
        if (
          cli.telefoneLimpo.includes(digitsTel) ||
          digitsTel.includes(cli.telefoneLimpo) ||
          (digitsTel.length >= 9 && cli.telefoneLimpo.endsWith(digitsTel))
        ) {
          return { encontrado: true, obra: o };
        }
      }
    }
  }

  // 2. Busca por nome do empreendimento no texto
  for (const o of REPOSITORIO_OBRAS_POSVENDA.values()) {
    if (
      termoMinusculo.includes(o.obraId.toLowerCase()) ||
      (termoMinusculo.includes("buritis") && o.obraId.includes("BURITIS")) ||
      (termoMinusculo.includes("tarumã") && o.obraId.includes("TARUMA")) ||
      (termoMinusculo.includes("taruma") && o.obraId.includes("TARUMA")) ||
      (termoMinusculo.includes("tangará ii") && o.obraId.includes("TANGARA2")) ||
      (termoMinusculo.includes("tangara ii") && o.obraId.includes("TANGARA2"))
    ) {
      return { encontrado: true, obra: o };
    }
  }

  // 3. Fallback: Se o cliente tem contrato VND-2026-BUR-08 ou imóvel no Buritis
  if (termoMinusculo.includes("bur") || termoMinusculo.includes("lote 14") || termoMinusculo.includes("quadra 12")) {
    const o = REPOSITORIO_OBRAS_POSVENDA.get("OBRA-BURITIS-01");
    if (o) return { encontrado: true, obra: o };
  }

  return {
    encontrado: false,
    motivoNaoEncontrado:
      "Empreendimento não identificado de imediato. A Construtora Guimarães possui obras ativas no Residencial Buritis, Villa Tarumã e Residencial Tangará II. Por favor, confirme o seu contrato ou quadra/lote.",
  };
}

/**
 * Consulta Ordens de Serviço (OS) ativas por telefone ou protocolo
 */
export function consultarOsCliente(
  termoOuProtocolo: string,
  telefoneCliente?: string,
): { encontrado: boolean; os?: OrdemServicoPosVenda; motivoNaoEncontrado?: string } {
  const busca = (termoOuProtocolo || "").trim().toUpperCase();
  const digitsTel = (telefoneCliente || "").replace(/\D/g, "");

  // 1. Busca por número exato de OS ou Protocolo
  for (const os of REPOSITORIO_OS_POSVENDA.values()) {
    if (os.numeroOs.toUpperCase() === busca || os.protocolo.toUpperCase() === busca) {
      return { encontrado: true, os };
    }
    if (busca.includes(os.numeroOs.toUpperCase()) || busca.includes(os.protocolo.toUpperCase())) {
      return { encontrado: true, os };
    }
  }

  // 2. Busca por telefone do cliente
  if (digitsTel.length >= 8) {
    for (const os of REPOSITORIO_OS_POSVENDA.values()) {
      if (
        os.clienteTelefoneLimpo.includes(digitsTel) ||
        digitsTel.includes(os.clienteTelefoneLimpo) ||
        (digitsTel.length >= 9 && os.clienteTelefoneLimpo.endsWith(digitsTel))
      ) {
        return { encontrado: true, os };
      }
    }
  }

  return {
    encontrado: false,
    motivoNaoEncontrado: "Nenhuma Ordem de Serviço localizada para este protocolo ou número de telefone.",
  };
}

/**
 * Abre uma nova Ordem de Serviço (OS) real na Resolve Guimarães com protocolo
 */
export function abrirNovaOrdemServicoReal(dados: {
  clienteNome: string;
  clienteTelefone: string;
  enderecoImovel?: string;
  imovelCodigo?: string;
  categoria?: OrdemServicoPosVenda["categoria"];
  descricaoProblema: string;
  prioridade?: OrdemServicoPosVenda["prioridade"];
  slotSugerido?: string;
}): OrdemServicoPosVenda {
  contadorSequencialOs++;
  const numeroOs = `OS-2026-${contadorSequencialOs}`;
  const now = new Date();
  const diaMes = `${String(now.getDate()).padStart(2, "0")}${String(now.getMonth() + 1).padStart(2, "0")}`;
  const seqCode = String(contadorSequencialOs).padStart(4, "0");
  const protocolo = `CN-${diaMes}-${seqCode}`;

  const telLimpo = normalizarTelefone(dados.clienteTelefone);
  const categoria = dados.categoria || classificarCategoriaProblema(dados.descricaoProblema);
  const prioridade =
    dados.prioridade ||
    (dados.descricaoProblema.toLowerCase().includes("vazamento") ||
    dados.descricaoProblema.toLowerCase().includes("urgente") ||
    dados.descricaoProblema.toLowerCase().includes("curto")
      ? "urgente_emergencial"
      : "normal");

  const novaOs: OrdemServicoPosVenda = {
    numeroOs,
    protocolo,
    clienteNome: dados.clienteNome,
    clienteTelefone: dados.clienteTelefone,
    clienteTelefoneLimpo: telLimpo,
    enderecoImovel: dados.enderecoImovel || "Imóvel sob Gestão Notarial Guimarães — Tangará da Serra/MT",
    imovelCodigo: dados.imovelCodigo,
    categoria,
    descricaoProblema: dados.descricaoProblema,
    prioridade,
    status: "aberta",
    dataAbertura: now.toLocaleString("pt-BR"),
    // Sem promessa de dia, horário ou preço: a equipe confirma com o cliente.
    dataAgendada: "A combinar com a equipe",
    slotHorario: dados.slotSugerido || "A equipe confirma o horário",
    tecnicoNome: categoria === "eletrica" ? "A definir pela equipe (eletricista)" : "A definir pela equipe",
    tecnicoVeiculo: "",
    garantiaDias: 90,
    valorTotal: 0, // orçamento é feito pela equipe
    linkRastreio: `https://guimaraes.kytto.com.br/loja-resolve?rastreio=${protocolo}`,
  };

  REPOSITORIO_OS_POSVENDA.set(numeroOs, novaOs);
  return novaOs;
}

function classificarCategoriaProblema(texto: string): OrdemServicoPosVenda["categoria"] {
  const t = texto.toLowerCase();
  if (
    t.includes("vazamento") ||
    t.includes("torneira") ||
    t.includes("cano") ||
    t.includes("registro") ||
    t.includes("esgoto")
  ) {
    return "hidraulica";
  }
  if (
    t.includes("eletrica") ||
    t.includes("elétrica") ||
    t.includes("curto") ||
    t.includes("disjuntor") ||
    t.includes("tomada") ||
    t.includes("luz")
  ) {
    return "eletrica";
  }
  if (t.includes("ar") || t.includes("climatiz") || t.includes("gelar") || t.includes("split")) {
    return "ar_condicionado";
  }
  if (t.includes("infiltra") || t.includes("telhado") || t.includes("goteira") || t.includes("chuva")) {
    return "telhado_infiltracao";
  }
  if (t.includes("pintura") || t.includes("trinca") || t.includes("rachadura")) {
    return "pintura";
  }
  if (
    t.includes("fechadura") ||
    t.includes("portão") ||
    t.includes("portao") ||
    t.includes("chave") ||
    t.includes("tranca")
  ) {
    return "serralheria";
  }
  return "outros";
}
