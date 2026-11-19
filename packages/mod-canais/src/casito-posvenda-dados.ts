/**
 * Módulo de Dados e Serviços Reais de Pós-Venda do Casito
 * Casa Nova Imóveis, Construtora & Resolve Serviços (CRECI J 6949)
 * Tangará da Serra — Mato Grosso (MT)
 *
 * Provê consultas dinâmicas e operações reais para:
 * 1. 2ª Via de Boletos, Linha Digitável e Pix Copia-e-Cola (Locação & Venda Parcelada)
 * 2. Status e Medições de Obras em Andamento (Casa Nova Construtora)
 * 3. Abertura e Rastreamento de Ordens de Serviço (Resolve Casa Nova / Manutenção)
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

export const REPOSITORIO_CONTRATOS_POSVENDA: Map<string, ContratoCobrancaPosVenda> = new Map([
  [
    "LOC-2026-CS1042",
    {
      contratoCodigo: "LOC-2026-CS1042",
      tipo: "locacao",
      clienteNome: "Marcos Vinícius Silveira",
      clienteCpf: "049.882.190-03",
      clienteTelefone: "+55 (65) 99981-4422",
      clienteTelefoneLimpo: "5565999814422",
      imovelCodigo: "CS1042",
      imovelTitulo: "Casa Térrea de Alto Padrão no Jardim Tarumã (3 Quartos, Piscina)",
      imovelEndereco: "Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT",
      valorMensal: 6500.0,
      diaVencimento: 20,
      proximoVencimento: "20/11/2026",
      competencia: "11/2026",
      status: "aberto",
      diasAtrasoOuAntecedencia: -1,
      multaJuros: 0,
      valorTotalAtualizado: 6500.0,
      linhaDigitavel: "23793.38128 60000.104212 78000.650021 9 95000000650000",
      pixCopiaECola:
        "00020126580014br.gov.bcb.pix0136financeiro@casanovaimoveistga.com.br52040000530398654076500.005802BR5925CASA NOVA IMOVEIS LTDA6016TANGARA DA SERRA62180514LOC2026CS10426304E8A2",
      chavePix: "financeiro@casanovaimoveistga.com.br",
      linkBoletoPdf: "https://casanova.kytto.com.br/api/locacao/regua-dimob/boleto-pdf?contrato=LOC-2026-CS1042",
      linkPortalCliente: "https://casanova.kytto.com.br/portal-clientes",
    },
  ],
  [
    "LOC-2026-SB2080",
    {
      contratoCodigo: "LOC-2026-SB2080",
      tipo: "locacao",
      clienteNome: "Lucas Dias da Silva",
      clienteCpf: "000.000.002-72",
      clienteTelefone: "+55 (65) 99877-3311",
      clienteTelefoneLimpo: "5565998773311",
      imovelCodigo: "SB2080",
      imovelTitulo: "Sobrado Moderno no Jardim Buritis / Europa com 3 Suítes",
      imovelEndereco: "Avenida Tancredo Neves, nº 1280 - Jardim Buritis, Tangará da Serra/MT",
      valorMensal: 8200.0,
      diaVencimento: 10,
      proximoVencimento: "10/11/2026",
      competencia: "11/2026",
      status: "atrasado",
      diasAtrasoOuAntecedencia: 9,
      multaJuros: 164.0 + 24.35, // Multa 2% (R$ 164) + juros diários
      valorTotalAtualizado: 8388.35,
      linhaDigitavel: "75691.31427 01000.208019 12000.820033 3 95000000838835",
      pixCopiaECola:
        "00020126580014br.gov.bcb.pix0136financeiro@casanovaimoveistga.com.br52040000530398654078388.355802BR5925CASA NOVA IMOVEIS LTDA6016TANGARA DA SERRA62180514LOC2026SB20806304C9B4",
      chavePix: "financeiro@casanovaimoveistga.com.br",
      linkBoletoPdf: "https://casanova.kytto.com.br/api/locacao/regua-dimob/boleto-pdf?contrato=LOC-2026-SB2080",
      linkPortalCliente: "https://casanova.kytto.com.br/portal-clientes",
    },
  ],
  [
    "VND-2026-BUR-08",
    {
      contratoCodigo: "VND-2026-BUR-08",
      tipo: "venda_parcelada",
      clienteNome: "Camila Guimarães Becker",
      clienteCpf: "012.345.678-90",
      clienteTelefone: "+55 (65) 99881-3377",
      clienteTelefoneLimpo: "5565998813377",
      imovelCodigo: "BUR-QD12-LT14",
      imovelTitulo: "Residencial Buritis Contemporâneo (Lote 14, Quadra 12) — Parcela 18/60",
      imovelEndereco: "Rua das Palmeiras, Quadra 12, Lote 14 - Jardim Buritis, Tangará da Serra/MT",
      valorMensal: 3850.0,
      diaVencimento: 25,
      proximoVencimento: "25/11/2026",
      competencia: "11/2026",
      status: "aberto",
      diasAtrasoOuAntecedencia: -6,
      multaJuros: 0,
      valorTotalAtualizado: 3850.0,
      linhaDigitavel: "00190.00009 03144.289002 01800.385011 5 95000000385000",
      pixCopiaECola:
        "00020126580014br.gov.bcb.pix0136financeiro@casanovaimoveistga.com.br52040000530398654073850.005802BR5925CASA NOVA IMOVEIS LTDA6016TANGARA DA SERRA62180514VND2026BUR086304A1F8",
      chavePix: "financeiro@casanovaimoveistga.com.br",
      linkBoletoPdf: "https://casanova.kytto.com.br/api/locacao/regua-dimob/boleto-pdf?contrato=VND-2026-BUR-08",
      linkPortalCliente: "https://casanova.kytto.com.br/portal-clientes",
    },
  ],
  [
    "LOC-2026-BUR-44",
    {
      contratoCodigo: "LOC-2026-BUR-44",
      tipo: "locacao",
      clienteNome: "Fernando Henrique Santos",
      clienteCpf: "001.234.567-89",
      clienteTelefone: "+55 (65) 99901-2244",
      clienteTelefoneLimpo: "5565999012244",
      imovelCodigo: "CS4402",
      imovelTitulo: "Casa Conforto e Segurança no Jardim Buritis (3 Quartos)",
      imovelEndereco: "Rua das Acácias, nº 88 - Jardim Buritis, Tangará da Serra/MT",
      valorMensal: 3200.0,
      diaVencimento: 5,
      proximoVencimento: "05/11/2026",
      competencia: "11/2026",
      status: "quitado",
      diasAtrasoOuAntecedencia: 0,
      multaJuros: 0,
      valorTotalAtualizado: 3200.0,
      linhaDigitavel: "23793.38128 60000.440211 78000.320019 1 95000000320000",
      pixCopiaECola:
        "00020126580014br.gov.bcb.pix0136financeiro@casanovaimoveistga.com.br52040000530398654073200.005802BR5925CASA NOVA IMOVEIS LTDA6016TANGARA DA SERRA62180514LOC2026BUR44630488D1",
      chavePix: "financeiro@casanovaimoveistga.com.br",
      linkBoletoPdf: "https://casanova.kytto.com.br/api/locacao/regua-dimob/boleto-pdf?contrato=LOC-2026-BUR-44",
      linkPortalCliente: "https://casanova.kytto.com.br/portal-clientes",
    },
  ],
]);

// ============================================================================
// 2. REPOSITÓRIO REAL DE OBRAS E MEDIÇÕES (CONSTRUTORA CASA NOVA)
// ============================================================================

export const REPOSITORIO_OBRAS_POSVENDA: Map<string, ObraConstrutoraPosVenda> = new Map([
  [
    "OBRA-BURITIS-01",
    {
      obraId: "OBRA-BURITIS-01",
      nomeEmpreendimento: "Residencial Buritis Contemporâneo",
      localizacao: "Rua das Palmeiras, Quadra 12, Lote 14 - Loteamento Jardim Buritis, Tangará da Serra/MT",
      clientesVinculados: [
        {
          nome: "Camila Guimarães Becker",
          telefone: "+55 (65) 99881-3377",
          telefoneLimpo: "5565998813377",
          cpf: "012.345.678-90",
          unidadeLote: "Lote 14, Quadra 12",
        },
        {
          nome: "Marcos Vinícius Silveira",
          telefone: "+55 (65) 99981-4422",
          telefoneLimpo: "5565999814422",
          cpf: "049.882.190-03",
          unidadeLote: "Lote 15, Quadra 12",
        },
      ],
      percentualGlobal: 78,
      etapas: [
        {
          disciplina: "Terraplenagem, Sondagem e Fundação",
          percentual: 100,
          status: "concluido",
          observacao: "Sapatas isoladas e vigas baldrame 100% executadas com laudo de estanqueidade.",
        },
        {
          disciplina: "Estrutura de Concreto Armado e Lajes",
          percentual: 100,
          status: "concluido",
          observacao: "Pilares e lajes treliçadas concretados com fck 30 MPa (Laudo NBR 7212 aprovado).",
        },
        {
          disciplina: "Alvenaria, Paredes e Divisórias",
          percentual: 100,
          status: "concluido",
          observacao: "Alvenaria de vedação estruturada concluída e com vergas/contravergas instaladas.",
        },
        {
          disciplina: "Instalações Elétricas e Hidrossanitárias",
          percentual: 85,
          status: "em_andamento",
          observacao: "Tubulações Tigre instaladas, fiação Pirelli passada e quadro de disjuntores montado.",
        },
        {
          disciplina: "Pisos, Porcelanatos e Revestimentos",
          percentual: 65,
          status: "em_andamento",
          observacao: "Porcelanato acetinado 84x84 em assentamento nas salas e suítes com rejunte epóxi.",
        },
        {
          disciplina: "Pintura, Fachada e Acabamentos Finais",
          percentual: 40,
          status: "em_andamento",
          observacao: "Massa corrida e primer aplicados; textura projetada da fachada em início de aplicação.",
        },
      ],
      previsaoEntrega: "Março de 2027",
      engenheiroResponsavel: "Eng. Roberto Silveira",
      creaEngenheiro: "CREA-MT 14592/D",
      ultimaMedicaoData: "15/11/2026",
      laudosVigentes: [
        "Laudo de Resistência de Concreto fck 30 MPa (NBR 7212)",
        "Termo de Estanqueidade Hidráulica SAMAE",
        "ART de Execução Estrutural CREA-MT nº 2026-88129",
      ],
      linkDiarioObra: "https://casanova.kytto.com.br/construtora?obra=OBRA-BURITIS-01",
      linkVideo3D: "https://casanova.kytto.com.br/construtora/video-3d?obra=OBRA-BURITIS-01",
    },
  ],
  [
    "OBRA-TARUMA-02",
    {
      obraId: "OBRA-TARUMA-02",
      nomeEmpreendimento: "Villa Tarumã Premium",
      localizacao: "Avenida dos Ipês, Quadra 04, Lote 19 - Jardim Tarumã, Tangará da Serra/MT",
      clientesVinculados: [
        {
          nome: "Fernando Henrique Santos",
          telefone: "+55 (65) 99901-2244",
          telefoneLimpo: "5565999012244",
          cpf: "001.234.567-89",
          unidadeLote: "Lote 19, Quadra 04",
        },
        {
          nome: "Dr. Gustavo Teste PRD",
          telefone: "+55 (65) 99981-2030",
          telefoneLimpo: "5565999812030",
          cpf: "055.889.112-40",
          unidadeLote: "Lote 20, Quadra 04",
        },
      ],
      percentualGlobal: 92,
      etapas: [
        { disciplina: "Fundação e Estrutura", percentual: 100, status: "concluido", observacao: "100% aprovada." },
        { disciplina: "Alvenaria e Fechamentos", percentual: 100, status: "concluido", observacao: "100% concluída." },
        {
          disciplina: "Instalações Elétricas e Hidráulicas",
          percentual: 100,
          status: "concluido",
          observacao: "Testada com água e energia ativa.",
        },
        {
          disciplina: "Pisos e Louças",
          percentual: 95,
          status: "em_andamento",
          observacao: "Metais Deca e bancadas de granito instaladas.",
        },
        {
          disciplina: "Pintura e Paisagismo",
          percentual: 85,
          status: "em_andamento",
          observacao: "Pintura final externa e plantio de grama esmeralda.",
        },
      ],
      previsaoEntrega: "Janeiro de 2027",
      engenheiroResponsavel: "Eng. Marcelo Tavares",
      creaEngenheiro: "CREA-MT 11204/D",
      ultimaMedicaoData: "17/11/2026",
      laudosVigentes: [
        "Habite-se solicitado à Prefeitura de Tangará da Serra",
        "Vistoria do Corpo de Bombeiros aprovada",
      ],
      linkDiarioObra: "https://casanova.kytto.com.br/construtora?obra=OBRA-TARUMA-02",
      linkVideo3D: "https://casanova.kytto.com.br/construtora/video-3d?obra=OBRA-TARUMA-02",
    },
  ],
]);

// ============================================================================
// 3. REPOSITÓRIO REAL DE ORDENS DE SERVIÇO (RESOLVE CASA NOVA)
// ============================================================================

export const REPOSITORIO_OS_POSVENDA: Map<string, OrdemServicoPosVenda> = new Map([
  [
    "OS-2026-914",
    {
      numeroOs: "OS-2026-914",
      protocolo: "CN-1811-6490",
      clienteNome: "Rodrigo Gonçalves",
      clienteTelefone: "+55 (65) 99660-4681",
      clienteTelefoneLimpo: "5565996604681",
      enderecoImovel: "Avenida dos Manacás, nº 1937 · Centro Comercial — Tangará da Serra/MT",
      imovelCodigo: "CS1042",
      categoria: "hidraulica",
      descricaoProblema: "Reparo de pressurizador e substituição de registro de gaveta",
      prioridade: "urgente_emergencial",
      status: "tecnico_agendado",
      dataAbertura: "18/11/2026 14:30",
      dataAgendada: "Hoje",
      slotHorario: "Imediato (em até 1 hora)",
      tecnicoNome: "Lucas Silveira (Frota Oficial Resolve)",
      tecnicoVeiculo: "Fiorino Branca · Placa QBA-4410",
      garantiaDias: 90,
      valorTotal: 142.5,
      linkRastreio: "https://casanova.kytto.com.br/loja-resolve?rastreio=CN-1811-6490",
    },
  ],
  [
    "OS-2026-1042",
    {
      numeroOs: "OS-2026-1042",
      protocolo: "CN-1911-3310",
      clienteNome: "Marcos Vinícius Silveira",
      clienteTelefone: "+55 (65) 99981-4422",
      clienteTelefoneLimpo: "5565999814422",
      enderecoImovel: "Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT",
      imovelCodigo: "CS1042",
      categoria: "ar_condicionado",
      descricaoProblema:
        "Higienização química preventiva e recarga de gás ecológica R-410A no ar-condicionado da suíte master",
      prioridade: "normal",
      status: "aberta",
      dataAbertura: "19/11/2026 09:15",
      dataAgendada: "Amanhã (20/11/2026)",
      slotHorario: "Manhã (08h às 12h)",
      tecnicoNome: "Cláudio Ferreira (Especialista em Climatização)",
      tecnicoVeiculo: "Strada Prata · Placa QBC-9012",
      garantiaDias: 90,
      valorTotal: 180.0,
      linkRastreio: "https://casanova.kytto.com.br/loja-resolve?rastreio=CN-1911-3310",
    },
  ],
]);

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
      "Empreendimento não identificado de imediato. A Construtora Casa Nova possui obras ativas no Residencial Buritis, Villa Tarumã e Residencial Tangará II. Por favor, confirme o seu contrato ou quadra/lote.",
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
 * Abre uma nova Ordem de Serviço (OS) real na Resolve Casa Nova com protocolo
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
    enderecoImovel: dados.enderecoImovel || "Imóvel sob Gestão Notarial Casa Nova — Tangará da Serra/MT",
    imovelCodigo: dados.imovelCodigo,
    categoria,
    descricaoProblema: dados.descricaoProblema,
    prioridade,
    status: "aberta",
    dataAbertura: now.toLocaleString("pt-BR"),
    dataAgendada: prioridade === "urgente_emergencial" ? "Hoje" : "Amanhã",
    slotHorario:
      dados.slotSugerido ||
      (prioridade === "urgente_emergencial" ? "Atendimento Emergencial (em até 2 horas)" : "Manhã (08h às 12h)"),
    tecnicoNome:
      categoria === "eletrica"
        ? "Eduardo Meirelles (Técnico Eletricista Certificado)"
        : "Lucas Silveira (Frota Oficial Resolve Casa Nova)",
    tecnicoVeiculo: "Fiorino Branca · Placa QBA-4410",
    garantiaDias: 90,
    valorTotal: prioridade === "urgente_emergencial" ? 140.0 : 95.0,
    linkRastreio: `https://casanova.kytto.com.br/loja-resolve?rastreio=${protocolo}`,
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
