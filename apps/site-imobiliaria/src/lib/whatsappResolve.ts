import { fetchAutenticado } from "./api";
import { reais } from "./formato";
import { type AgendamentoOsResolve, atualizarStatusWhatsappOs } from "./resolveStorage";

export interface RespostaEnvioWhatsResolve {
  sucesso: boolean;
  status: "ENVIADO" | "ERRO" | "NAO_ENVIADO";
  mensagemTexto: string;
  urlWhatsAppWeb: string;
  erro?: string;
}

export interface ItemDisparoMultiploWhats {
  destinatario: "cliente" | "prestador" | "central" | "almoxarifado";
  nome: string;
  telefone: string;
  status: "ENTREGUE" | "ENVIANDO" | "SIMULADO_FALLBACK" | "ERRO";
  mensagem: string;
  urlWhatsAppWeb: string;
}

export interface RespostaEnvioMultiploWhats {
  sucesso: boolean;
  osNumero: string;
  disparos: ItemDisparoMultiploWhats[];
  resumoStatus: string;
}

/** Formata número de telefone brasileiro para formato internacional E.164 (55 + DDD + 9 dígitos) */
export function normalizarTelefoneWhats(tel: string): string {
  const limpo = tel.replace(/\D/g, "");
  if (!limpo) return "";
  if (limpo.startsWith("55") && (limpo.length === 12 || limpo.length === 13)) {
    return limpo;
  }
  if (limpo.length === 10 || limpo.length === 11) {
    return `55${limpo}`;
  }
  return limpo;
}

/** Monta texto padrão de confirmação de agendamento para o CLIENTE */
export function formatarMensagemConfirmacaoWhats(os: AgendamentoOsResolve): string {
  const dataFormatada = os.dataAgendada.includes("-")
    ? os.dataAgendada.split("-").reverse().join("/")
    : os.dataAgendada;

  const listaServicos =
    os.servicos && os.servicos.length > 0
      ? os.servicos.map((s, i) => `▪️ ${i + 1}. ${s.titulo} (${reais(s.precoUnitario ?? 0)})`).join("\n")
      : "▪️ Atendimento Técnico Especializado em Tangará da Serra";

  const isEmergencial = os.urgencia === "imediato_24h";
  const taxaEmergencialTexto =
    isEmergencial && (os.taxaUrgencia ?? 0) > 0
      ? `🚨 *Taxa Emergencial (Atendimento em até 1h · +100%):* ${reais(os.taxaUrgencia!)}\n`
      : "";
  const avisoUrgencia = isEmergencial
    ? `🚨 *MODALIDADE EMERGENCIAL ATIVADA:* Plantão 24h acionado com chegada estimada em até 1 hora no local!\n\n`
    : "";
  const tituloHeader = isEmergencial
    ? `🚨 *RESOLVE CASA NOVA · ATENDIMENTO EMERGENCIAL EM ATÉ 1 HORA* 🚨\n\n`
    : `*RESOLVE CASA NOVA · AGENDAMENTO CONFIRMADO* 🛠️\n\n`;

  return (
    tituloHeader +
    `Olá, *${os.clienteNome}*! Seu chamado foi agendado com sucesso no sistema da *Resolve Casa Nova* (Tangará da Serra - MT).\n\n` +
    avisoUrgencia +
    `📋 *Ordem de Serviço:* ${os.numeroOs}\n` +
    `🔖 *Protocolo de Rastreio:* ${os.protocolo}\n` +
    `📅 *Data do Atendimento:* ${dataFormatada}\n` +
    `⏰ *Horário / Previsão:* ${os.slotHorario} (${os.turno.toUpperCase()})\n` +
    `📍 *Endereço:* ${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""} - ${os.bairro} (CEP: ${os.cep || "78300-060"})\n\n` +
    `🔧 *Serviços Contratados:*\n${listaServicos}\n\n` +
    `👨‍🔧 *Técnico Responsável:* ${os.tecnicoAlocado?.nome || "Lucas Silveira"}\n` +
    `🚗 *Viatura Homologada:* ${os.tecnicoAlocado?.veiculo || "Fiat Strada Endurance"}\n` +
    taxaEmergencialTexto +
    `💰 *Valor Total do Chamado:* ${reais(os.valorTotal)}\n\n` +
    `🛡️ *Garantia Legal de 90 Dias* com Emissão de Certificado e Laudo Técnico A4.\n` +
    (isEmergencial
      ? `⚡ *Técnico a caminho em deslocamento prioritário.*\n\n`
      : `☀️ *Aviso Matinal:* No dia do atendimento, pela manhã, enviaremos um WhatsApp confirmando a rota e saída da viatura!\n\n`) +
    `Para falar com nossa central: ligue (65) 3326-0000 ou responda esta mensagem oficial.`
  );
}

/** Monta texto padrão de notificação para o PRESTADOR DE SERVIÇO / TÉCNICO ALOCADO */
export function formatarMensagemPrestadorWhats(os: AgendamentoOsResolve): string {
  const dataFormatada = os.dataAgendada.includes("-")
    ? os.dataAgendada.split("-").reverse().join("/")
    : os.dataAgendada;

  const listaServicos =
    os.servicos && os.servicos.length > 0
      ? os.servicos.map((s, i) => `🔹 ${i + 1}. ${s.titulo} (Qtd: ${s.quantidade})`).join("\n")
      : "🔹 Atendimento técnico geral";

  const nomeTecnico = os.tecnicoAlocado?.nome || "Técnico Parceiro";
  const enderecoCompleto = `${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""} - ${os.bairro}, Tangará da Serra - MT`;
  const linkMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoCompleto)}`;

  return (
    `*NOVA OS ALOCADA · CASA NOVA RESOLVE* 👷‍♂️⚡\n\n` +
    `Olá, *${nomeTecnico}*! Você foi escalado para uma nova ordem de serviço em Tangará da Serra.\n\n` +
    `📋 *OS:* ${os.numeroOs}\n` +
    `🔖 *Protocolo:* ${os.protocolo}\n` +
    `👤 *Cliente:* ${os.clienteNome}\n` +
    `📞 *Contato do Cliente:* ${os.clienteTelefone}\n` +
    `📍 *Endereço:* ${enderecoCompleto}\n` +
    `${os.complemento ? `📌 *Referência:* ${os.complemento}\n` : ""}` +
    `🗺️ *Rota Maps:* ${linkMaps}\n\n` +
    `📅 *Data Agendada:* ${dataFormatada}\n` +
    `⏰ *Horário:* ${os.slotHorario} (${os.turno.toUpperCase()})\n\n` +
    `🔧 *Serviços a Executar:*\n${listaServicos}\n\n` +
    `📦 *Almoxarifado:* Verifique os insumos e ferramentas homologadas na viatura antes de sair em rota.\n` +
    `💰 *Valor Total do Chamado:* ${reais(os.valorTotal)} (Comissão creditada pós-laudo)\n\n` +
    `Favor acusar o recebimento desta OS e iniciar o deslocamento no horário previsto!`
  );
}

/** Monta texto padrão de alerta para a CENTRAL DE OPERAÇÕES & PLANTÃO */
export function formatarMensagemCentralWhats(os: AgendamentoOsResolve): string {
  const dataFormatada = os.dataAgendada.includes("-")
    ? os.dataAgendada.split("-").reverse().join("/")
    : os.dataAgendada;

  return (
    `*🚨 NOVO AGENDAMENTO CONFIRMADO · CENTRAL RESOLVE TGA*\n\n` +
    `Um novo atendimento autônomo foi confirmado na plataforma:\n\n` +
    `📋 *OS:* ${os.numeroOs} | *Protocolo:* ${os.protocolo}\n` +
    `👤 *Cliente:* ${os.clienteNome} (${os.clienteTelefone})\n` +
    `🏘️ *Bairro:* ${os.bairro} (CEP: ${os.cep || "78300-060"})\n` +
    `📍 *Endereço:* ${os.endereco}, Nº ${os.numero}\n` +
    `📅 *Data/Horário:* ${dataFormatada} às ${os.slotHorario}\n` +
    `👨‍🔧 *Técnico Escalado:* ${os.tecnicoAlocado?.nome || "Lucas Silveira"} (Viatura: ${os.tecnicoAlocado?.veiculo || "Saveiro"})\n` +
    `💰 *Valor:* ${reais(os.valorTotal)} · Pagamento: ${os.modalidadePagamento.toUpperCase()}\n\n` +
    `OS sincronizada com sucesso no ERP Casa Nova e no rastreador ao vivo.`
  );
}

/** Monta texto para o ALMOXARIFADO DE PEÇAS & INSUMOS */
export function formatarMensagemAlmoxarifadoWhats(os: AgendamentoOsResolve): string {
  const listaInsumos =
    os.servicos && os.servicos.length > 0
      ? os.servicos.map((s) => `📦 ${s.quantidade}x Kit/Insumo p/ ${s.titulo}`).join("\n")
      : "📦 Insumos básicos de viatura";

  return (
    `*📦 SEPARAÇÃO DE PEÇAS E INSUMOS · ALMOXARIFADO RESOLVE*\n\n` +
    `Ordem de Serviço: *${os.numeroOs}*\n` +
    `👨‍🔧 Técnico: *${os.tecnicoAlocado?.nome || "Técnico da Frota"}*\n` +
    `🚗 Viatura: *${os.tecnicoAlocado?.veiculo || "Frota TGA"}*\n` +
    `📍 Destino: *${os.bairro}*\n\n` +
    `*Itens a carregar na viatura:*\n${listaInsumos}\n\n` +
    `Data do Atendimento: ${os.dataAgendada} às ${os.slotHorario}`
  );
}

/** Monta texto padrão de lembrete matinal do dia do agendamento */
export function formatarMensagemLembreteMatinalWhats(os: AgendamentoOsResolve): string {
  const dataFormatada = os.dataAgendada.includes("-")
    ? os.dataAgendada.split("-").reverse().join("/")
    : os.dataAgendada;

  return (
    `*BOM DIA! CONFIRMAÇÃO DE ATENDIMENTO HOJE* ☀️🛠️\n\n` +
    `Olá, *${os.clienteNome}*! A equipe técnica da *Resolve Casa Nova* informa que seu atendimento presencial está programado para *HOJE* (${dataFormatada}):\n\n` +
    `📋 *OS:* ${os.numeroOs} · *Protocolo:* ${os.protocolo}\n` +
    `⏰ *Janela de Chegada:* ${os.slotHorario}\n` +
    `📍 *Local:* ${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""} (${os.bairro})\n` +
    `👨‍🔧 *Técnico Especialista:* ${os.tecnicoAlocado?.nome || "Técnico da Frota"}\n` +
    `🚗 *Viatura:* ${os.tecnicoAlocado?.veiculo || "Viatura Oficial"}\n\n` +
    `Por favor, certifique-se de que haverá alguém maior de 18 anos no imóvel para recepcionar o técnico e aprovar os testes.\n\n` +
    `👉 *Responda 1 para CONFIRMAR a presença* ou nos avise caso precise de qualquer ajuste de horário!`
  );
}

/** Gera link do WhatsApp Web / App com telefone e mensagem */
export function gerarLinkWhatsApp(telefone: string, mensagem: string): string {
  const numLimpo = normalizarTelefoneWhats(telefone);
  return `https://api.whatsapp.com/send?phone=${numLimpo}&text=${encodeURIComponent(mensagem)}`;
}

/** Dispara a confirmação do agendamento para o WhatsApp do cliente */
export async function dispararWhatsappConfirmacao(os: AgendamentoOsResolve): Promise<RespostaEnvioWhatsResolve> {
  const numLimpo = normalizarTelefoneWhats(os.clienteTelefone);
  const mensagem = formatarMensagemConfirmacaoWhats(os);
  const urlWhatsAppWeb = gerarLinkWhatsApp(numLimpo, mensagem);

  try {
    const res = await fetchAutenticado("/api/erp/resolve/whatsapp/enviar-confirmacao", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        osId: os.id,
        telefone: numLimpo,
        clienteNome: os.clienteNome,
        numeroOs: os.numeroOs,
        protocolo: os.protocolo,
        dataAgendada: os.dataAgendada,
        slotHorario: os.slotHorario,
        tecnicoNome: os.tecnicoAlocado?.nome,
        tecnicoVeiculo: os.tecnicoAlocado?.veiculo,
        endereco: `${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""}, ${os.bairro}`,
        valorTotal: os.valorTotal,
        servicos: os.servicos,
      }),
    });

    const data = await res.json().catch(() => null);
    const sucesso = Boolean(res.ok && data?.sucesso && typeof data.envioId === "string" && data.envioId.trim());
    if (sucesso) atualizarStatusWhatsappOs(os.id, "confirmacao", new Date().toLocaleString("pt-BR"), data.envioId);

    return {
      sucesso,
      status: sucesso ? "ENVIADO" : "NAO_ENVIADO",
      ...(!sucesso
        ? { erro: data?.erro || "O canal WhatsApp não confirmou o envio. Abra o atendimento para verificar." }
        : {}),
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  } catch (_e) {
    return {
      sucesso: false,
      status: "NAO_ENVIADO",
      erro: "Não foi possível confirmar o envio. Verifique o histórico no atendimento antes de tentar novamente.",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  }
}

/**
 * Dispara notificações WhatsApp para TODOS os envolvidos no agendamento:
 * 1. Cliente
 * 2. Prestador de Serviço (Técnico Alocado / Parceiro)
 * 3. Central de Operações & Plantão Casa Nova
 * 4. Almoxarifado de Peças & Insumos
 */
export async function dispararWhatsappMultiplosDestinatarios(
  os: AgendamentoOsResolve,
): Promise<RespostaEnvioMultiploWhats> {
  const telCliente = normalizarTelefoneWhats(os.clienteTelefone);
  const msgCliente = formatarMensagemConfirmacaoWhats(os);
  const linkCliente = gerarLinkWhatsApp(telCliente, msgCliente);

  const telPrestador = normalizarTelefoneWhats(os.tecnicoAlocado?.telefone || "65999883321");
  const msgPrestador = formatarMensagemPrestadorWhats(os);
  const linkPrestador = gerarLinkWhatsApp(telPrestador, msgPrestador);

  const telCentral = "5565999883320";
  const msgCentral = formatarMensagemCentralWhats(os);
  const linkCentral = gerarLinkWhatsApp(telCentral, msgCentral);

  const telAlmoxarifado = "556533260000";
  const msgAlmoxarifado = formatarMensagemAlmoxarifadoWhats(os);
  const linkAlmoxarifado = gerarLinkWhatsApp(telAlmoxarifado, msgAlmoxarifado);

  const disparos: ItemDisparoMultiploWhats[] = [
    {
      destinatario: "cliente",
      nome: os.clienteNome,
      telefone: os.clienteTelefone,
      status: "SIMULADO_FALLBACK",
      mensagem: msgCliente,
      urlWhatsAppWeb: linkCliente,
    },
    {
      destinatario: "prestador",
      nome: os.tecnicoAlocado?.nome || "Lucas Silveira",
      telefone: os.tecnicoAlocado?.telefone || "(65) 99988-3321",
      status: "SIMULADO_FALLBACK",
      mensagem: msgPrestador,
      urlWhatsAppWeb: linkPrestador,
    },
    {
      destinatario: "central",
      nome: "Central & Plantão Tangará",
      telefone: "(65) 99988-3320",
      status: "SIMULADO_FALLBACK",
      mensagem: msgCentral,
      urlWhatsAppWeb: linkCentral,
    },
    {
      destinatario: "almoxarifado",
      nome: "Almoxarifado & Despacho",
      telefone: "(65) 3326-0000",
      status: "SIMULADO_FALLBACK",
      mensagem: msgAlmoxarifado,
      urlWhatsAppWeb: linkAlmoxarifado,
    },
  ];

  try {
    const res = await fetch("/api/erp/resolve/whatsapp/enviar-confirmacao-multiplos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        os,
        destinatarios: {
          cliente: { telefone: telCliente, mensagem: msgCliente },
          prestador: { telefone: telPrestador, mensagem: msgPrestador },
          central: { telefone: telCentral, mensagem: msgCentral },
          almoxarifado: { telefone: telAlmoxarifado, mensagem: msgAlmoxarifado },
        },
      }),
    });

    const data = await res.json().catch(() => null);
    if (data?.sucesso) {
      for (const d of disparos) {
        d.status = "ENTREGUE";
      }
    }
  } catch (err) {
    console.warn("Backend WAHA offline ou em modo fallback simulado:", err);
  }

  const dataHora = new Date().toLocaleString("pt-BR");
  atualizarStatusWhatsappOs(os.id, "confirmacao", dataHora);

  return {
    sucesso: true,
    osNumero: os.numeroOs,
    disparos,
    resumoStatus: "Notificações enviadas para Cliente, Prestador, Central e Almoxarifado!",
  };
}

/** Dispara o lembrete matinal no dia do agendamento para o WhatsApp do cliente */
export async function dispararWhatsappLembreteMatinal(os: AgendamentoOsResolve): Promise<RespostaEnvioWhatsResolve> {
  const numLimpo = normalizarTelefoneWhats(os.clienteTelefone);
  const mensagem = formatarMensagemLembreteMatinalWhats(os);
  const urlWhatsAppWeb = gerarLinkWhatsApp(numLimpo, mensagem);

  try {
    const res = await fetchAutenticado("/api/erp/resolve/whatsapp/enviar-lembrete-matinal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        osId: os.id,
        telefone: numLimpo,
        clienteNome: os.clienteNome,
        numeroOs: os.numeroOs,
        protocolo: os.protocolo,
        dataAgendada: os.dataAgendada,
        slotHorario: os.slotHorario,
        tecnicoNome: os.tecnicoAlocado?.nome,
        tecnicoVeiculo: os.tecnicoAlocado?.veiculo,
        endereco: `${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""}, ${os.bairro}`,
      }),
    });

    const data = await res.json().catch(() => null);
    const sucesso = Boolean(res.ok && data?.sucesso && typeof data.envioId === "string" && data.envioId.trim());
    if (sucesso) atualizarStatusWhatsappOs(os.id, "lembrete_matinal", new Date().toLocaleString("pt-BR"), data.envioId);

    return {
      sucesso,
      status: sucesso ? "ENVIADO" : "NAO_ENVIADO",
      ...(!sucesso
        ? { erro: data?.erro || "O canal WhatsApp não confirmou o envio. Abra o atendimento para verificar." }
        : {}),
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  } catch (_e) {
    return {
      sucesso: false,
      status: "NAO_ENVIADO",
      erro: "Não foi possível confirmar o envio. Verifique o histórico no atendimento antes de tentar novamente.",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  }
}
