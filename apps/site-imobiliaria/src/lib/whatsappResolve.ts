import { fetchAutenticado } from "./api";
import { reais } from "./formato";
import { type AgendamentoOsResolve, atualizarStatusWhatsappOs } from "./resolveStorage";

export interface RespostaEnvioWhatsResolve {
  sucesso: boolean;
  status: "ENTREGUE" | "ERRO" | "NAO_ENVIADO";
  mensagemTexto: string;
  urlWhatsAppWeb: string;
  erro?: string;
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

/** Monta texto padrão de confirmação de agendamento */
export function formatarMensagemConfirmacaoWhats(os: AgendamentoOsResolve): string {
  const dataFormatada = os.dataAgendada.includes("-")
    ? os.dataAgendada.split("-").reverse().join("/")
    : os.dataAgendada;

  const listaServicos =
    os.servicos && os.servicos.length > 0
      ? os.servicos
          .map((s, i) => `▪️ ${i + 1}. ${s.titulo} (${reais(s.precoUnitario ?? (s as any).preco ?? 0)})`)
          .join("\n")
      : "▪️ Atendimento Técnico Especializado em Tangará da Serra";

  return (
    `*RESOLVE CASA NOVA · AGENDAMENTO CONFIRMADO* 🛠️\n\n` +
    `Olá, *${os.clienteNome}*! Seu chamado foi agendado com sucesso no sistema da *Resolve Casa Nova* (Tangará da Serra - MT).\n\n` +
    `📋 *Ordem de Serviço:* ${os.numeroOs}\n` +
    `🔖 *Protocolo de Rastreio:* ${os.protocolo}\n` +
    `📅 *Data Agendada:* ${dataFormatada}\n` +
    `⏰ *Horário / Turno:* ${os.slotHorario} (${os.turno.toUpperCase()})\n` +
    `📍 *Endereço:* ${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""} - ${os.bairro} (CEP: ${os.cep || "78300-060"})\n\n` +
    `🔧 *Serviços Contratados:*\n${listaServicos}\n\n` +
    `👨‍🔧 *Técnico Responsável:* ${os.tecnicoAlocado?.nome || "Márcio Roberto Silva"}\n` +
    `🚗 *Viatura Homologada:* ${os.tecnicoAlocado?.veiculo || "Saveiro Robust com Guincho"}\n` +
    `💰 *Valor Total do Chamado:* ${reais(os.valorTotal)}\n\n` +
    `🛡️ *Garantia Legal de 90 Dias* com Emissão de Certificado e Laudo Técnico A4.\n` +
    `☀️ *Aviso Matinal:* No dia do atendimento, pela manhã, enviaremos um WhatsApp confirmando a rota e saída da viatura!\n\n` +
    `Para falar com nossa central: ligue (65) 3326-0000 ou responda esta mensagem oficial.`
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
    const dataHora = new Date().toLocaleString("pt-BR");
    atualizarStatusWhatsappOs(os.id, "confirmacao", dataHora);

    return {
      sucesso: !!(res.ok && data?.sucesso),
      status: res.ok && data?.sucesso ? "ENTREGUE" : "NAO_ENVIADO",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  } catch (_e) {
    // Fallback local se backend estiver inacessível
    const dataHora = new Date().toLocaleString("pt-BR");
    atualizarStatusWhatsappOs(os.id, "confirmacao", dataHora);

    return {
      sucesso: false,
      status: "NAO_ENVIADO",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  }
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
        telefone: numLimpo,
        clienteNome: os.clienteNome,
        numeroOs: os.numeroOs,
        slotHorario: os.slotHorario,
        tecnicoNome: os.tecnicoAlocado?.nome,
        tecnicoVeiculo: os.tecnicoAlocado?.veiculo,
        endereco: `${os.endereco}${os.numero ? `, Nº ${os.numero}` : ""}, ${os.bairro}`,
      }),
    });

    const data = await res.json().catch(() => null);
    const dataHora = new Date().toLocaleString("pt-BR");
    atualizarStatusWhatsappOs(os.id, "lembrete_matinal", dataHora);

    return {
      sucesso: !!(res.ok && data?.sucesso),
      status: res.ok && data?.sucesso ? "ENTREGUE" : "NAO_ENVIADO",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  } catch (_e) {
    const dataHora = new Date().toLocaleString("pt-BR");
    atualizarStatusWhatsappOs(os.id, "lembrete_matinal", dataHora);

    return {
      sucesso: false,
      status: "NAO_ENVIADO",
      mensagemTexto: mensagem,
      urlWhatsAppWeb,
    };
  }
}
