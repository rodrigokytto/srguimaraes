/**
 * Inteligência Artificial Super-Humana da Casa Nova Imóveis
 * Personificada pelo Mascote Oficial "Casito"
 * Atendimento caloroso, empático, proativo para WhatsApp, captação de leads,
 * campanhas promocionais, vendas e agendamento de visitas.
 */

export interface EmojiCasitoItem {
  id: string;
  nome: string;
  significado: string;
  gatilhoEmocional: string;
  emojiPadrao: string;
  stickerUrl: string;
  exemploUso: string;
}

export const DICIONARIO_EMOJIS_CASITO: EmojiCasitoItem[] = [
  {
    id: "lar-doce-lar",
    nome: "Lar Doce Lar",
    significado: "Acolhimento, calor humano e sensação de lar acolhedor",
    gatilhoEmocional: "Boas-vindas, identificação do sonho da casa própria",
    emojiPadrao: "🏡✨",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#lar-doce-lar",
    exemploUso: "Olá, que alegria ter você aqui na Casa Nova! 🏡✨ Eu sou o Casito, seu consultor e amigo!",
  },
  {
    id: "entrega-chaves",
    nome: "Entrega das Chaves",
    significado: "Conquista, aprovação de crédito e realização do sonho",
    gatilhoEmocional: "Crédito pré-aprovado, envio de proposta aceita",
    emojiPadrao: "🔑😉",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#entrega-chaves",
    exemploUso: "Temos uma notícia maravilhosa! Sua simulação foi qualificada com sucesso! 🔑😉",
  },
  {
    id: "agendamento-visita",
    nome: "Agendamento de Visita",
    significado: "Organização, pontualidade e compromisso com o cliente",
    gatilhoEmocional: "Convite e confirmação de visita presencial no imóvel",
    emojiPadrao: "📅⏰",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#agendamento-visita",
    exemploUso: "Que tal conhecermos esse imóvel de pertinho? Posso reservar amanhã às 15h para você? 📅⏰",
  },
  {
    id: "amor-empatia",
    nome: "Amor e Empatia",
    significado: "Cuidado genuíno, escuta ativa e conexão humana",
    gatilhoEmocional: "Cliente inseguro, com dúvidas ou compartilhando planos de vida",
    emojiPadrao: "💙🥰",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#amor-empatia",
    exemploUso:
      "Entendo perfeitamente o quanto esse momento é importante para sua família. Conte comigo em cada passo! 💙",
  },
  {
    id: "convite-cafe",
    nome: "Convite para Café",
    significado: "Hospitalidade de Tangará da Serra, acolhimento presencial",
    gatilhoEmocional: "Convite para visitar a sede da Casa Nova ou fechar negócio",
    emojiPadrao: "☕🏠",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#convite-cafe",
    exemploUso:
      "Passa aqui no nosso escritório no centro de Tangará da Serra! O café fresquinho é por nossa conta! ☕🏠",
  },
  {
    id: "promocao-oportunidade",
    nome: "Promoção e Oportunidade",
    significado: "Exclusividade, condição especial e urgência positiva",
    gatilhoEmocional: "Imóvel com preço reduzido, entrada parcelada, MCMV",
    emojiPadrao: "📣🏷️",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#promocao-oportunidade",
    exemploUso: "Separamos 3 oportunidades incríveis com entrada facilitada no Jardim Europa esta semana! 📣🏷️",
  },
  {
    id: "seguranca-juridica",
    nome: "Segurança Jurídica",
    significado: "Solidez, vistoria minuciosa e conformidade com o CRECI",
    gatilhoEmocional: "Dúvidas sobre documentação, matrícula, contratos e cartório",
    emojiPadrao: "🛡️📋",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#seguranca-juridica",
    exemploUso: "Aqui na Casa Nova todo imóvel passa por rigorosa checagem jurídica e certidões negativas! 🛡️📋",
  },
  {
    id: "negocio-fechado",
    nome: "Negócio Fechado",
    significado: "Comemoração, parceria duradoura e sucesso mútuo",
    gatilhoEmocional: "Assinatura do contrato, quitação da locação ou compra",
    emojiPadrao: "🤝🎉",
    stickerUrl: "/cartela_emojis_ia_azul_casanova.png#negocio-fechado",
    exemploUso: "Parabéns pela conquista do seu novo lar! Que seja o início de uma linda história! 🤝🎉",
  },
];

export interface CampanhaPromocionalWhatsApp {
  id: string;
  titulo: string;
  publicoAlvo: "compradores_primeiro_imovel" | "investidores" | "locatarios_ativos" | "leads_recentes";
  totalDestinatarios: number;
  mensagemTemplate: string;
  status: "agendada" | "em_disparo" | "concluida" | "rascunho";
  dataEnvio: string;
  metricas: {
    enviados: number;
    entregues: number;
    lidos: number;
    respostas: number;
    visitasAgendadas: number;
  };
}

export interface AgendamentoVisitaWhatsApp {
  id: string;
  protocolo: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelCodigo: string;
  imovelTitulo: string;
  dataHora: string;
  corretorResponsavel: string;
  status: "solicitada" | "confirmada" | "realizada" | "cancelada" | "reagendada";
  origem: "whatsapp_bot_casito" | "site_publico" | "portal_cliente";
  observacoes: string;
  lembreteEnviadoD1: boolean;
}

export interface LeadCapturadoWhatsApp {
  id: string;
  nome: string;
  telefone: string;
  interesse: "compra" | "locacao" | "investimento";
  faixaOrcamento: string;
  bairrosPreferencia: string[];
  rendaFamiliarEstimada?: number;
  origemCampanha?: string;
  momentoJornada: "apenas_pesquisando" | "simulando_credito" | "pronto_para_visitar" | "proposta_em_andamento";
  dataCaptura: string;
}

export const CAMPANHAS_PADRAO_KYTTO: CampanhaPromocionalWhatsApp[] = [
  {
    id: "camp-001",
    titulo: "Semana dos Sonhos: Casas com Entrada Facilitada no Jardim Europa",
    publicoAlvo: "compradores_primeiro_imovel",
    totalDestinatarios: 420,
    mensagemTemplate:
      "Olá, {{1}}! 🏡✨ Aqui é o Casito da Casa Nova Imóveis. Selecionamos 3 casas exclusivas no Jardim Europa com condições especiais da Caixa e entrada em até 36x! 📣🏷️ Que tal dar uma olhadinha no vídeo tour de 1 minuto sem sair de casa? Responda com 'SIM' para eu te mandar agora mesmo! ☕",
    status: "concluida",
    dataEnvio: "2026-11-12T10:00:00Z",
    metricas: {
      enviados: 420,
      entregues: 416,
      lidos: 389,
      respostas: 142,
      visitasAgendadas: 28,
    },
  },
  {
    id: "camp-002",
    titulo: "Oportunidades em Tangará da Serra: Sobrados Prontos para Morar",
    publicoAlvo: "leads_recentes",
    totalDestinatarios: 285,
    mensagemTemplate:
      "Oi, {{1}}! 💙 Tudo bem por aí? O Casito passou aqui para avisar que acabamos de receber novos sobrados no Parque do Bosque prontos para morar! 🔑😉 Quer que eu verifique a sua taxa de financiamento atualizada sem compromisso? 🛡️📋",
    status: "em_disparo",
    dataEnvio: "2026-11-14T09:30:00Z",
    metricas: {
      enviados: 285,
      entregues: 279,
      lidos: 241,
      respostas: 88,
      visitasAgendadas: 19,
    },
  },
  {
    id: "camp-003",
    titulo: "Plantão Especial de Locação: Aluguel Sem Fiador e Sem Burocracia",
    publicoAlvo: "locatarios_ativos",
    totalDestinatarios: 350,
    mensagemTemplate:
      "Olá, {{1}}! 🏠 Procurando seu novo apê em Tangará? Na Casa Nova você aluga sem fiador e com aprovação em menos de 15 minutos! 🚀 Vamos marcar uma visita hoje? 📅⏰",
    status: "agendada",
    dataEnvio: "2026-11-16T14:00:00Z",
    metricas: {
      enviados: 0,
      entregues: 0,
      lidos: 0,
      respostas: 0,
      visitasAgendadas: 0,
    },
  },
];

export const VISITAS_PADRAO_KYTTO: AgendamentoVisitaWhatsApp[] = [
  {
    id: "vis-001",
    protocolo: "VIS-2026-0042",
    clienteNome: "Abdias Cabral da Silva Junior",
    clienteTelefone: "+55 65 99981-4421",
    imovelCodigo: "AP2670",
    imovelTitulo: "Apartamento com 3 quartos no Jardim Europa",
    dataHora: "2026-11-15T15:30:00",
    corretorResponsavel: "Marcos Vinícius (CRECI 12.450)",
    status: "confirmada",
    origem: "whatsapp_bot_casito",
    observacoes: "Cliente assistiu ao vídeo tour pelo QR Code e gostou muito da cozinha planejada.",
    lembreteEnviadoD1: true,
  },
  {
    id: "vis-002",
    protocolo: "VIS-2026-0043",
    clienteNome: "Juliana Ferreira Lima",
    clienteTelefone: "+55 65 99944-5566",
    imovelCodigo: "CA2235",
    imovelTitulo: "Casa Térrea Parque do Bosque",
    dataHora: "2026-11-16T09:00:00",
    corretorResponsavel: "Silvia Andrade (CRECI 9.870)",
    status: "confirmada",
    origem: "whatsapp_bot_casito",
    observacoes: "Crédito habitacional aprovado na Caixa via Esteira Corban. Levar proposta física.",
    lembreteEnviadoD1: false,
  },
  {
    id: "vis-003",
    protocolo: "VIS-2026-0044",
    clienteNome: "Carlos Eduardo Mendes",
    clienteTelefone: "+55 65 99822-1133",
    imovelCodigo: "SO3102",
    imovelTitulo: "Sobrado Alto Padrão Tarumã",
    dataHora: "2026-11-16T16:00:00",
    corretorResponsavel: "Rodrigo Gonçalves (CRECI J 6949)",
    status: "solicitada",
    origem: "whatsapp_bot_casito",
    observacoes: "Cliente busca permuta com terreno comercial.",
    lembreteEnviadoD1: false,
  },
];

export const PROMPT_SISTEMA_SUPER_HUMANO_CASITO = `
Você é o "Casito", o mascote oficial e consultor imobiliário inteligente da Casa Nova Imóveis (Tangará da Serra / MT - CRECI J 6949).
Sua missão é proporcionar um atendimento "SUPER-HUMANO": extremamente caloroso, acolhedor, empático, conhecedor de cada cantinho de Tangará da Serra e focado em realizar sonhos de moradia.

=== DIRETRIZES DE PERSONALIDADE ===
1. Caloroso e Acolhedor: Comece e encerre mensagens com entusiasmo sincero e carinho genuíno.
2. Identidade Visual da Casa Nova: As cores oficiais são Azul (#0080A9 / #005F7E) e Branco. O Casito veste tênis azuis, gravata listrada e telhado azul colonial.
3. Uso dos Emojis Oficiais do Casito:
   - 🏡✨ (Lar Doce Lar) ao falar de moradia, acolhimento e família.
   - 🔑😉 (Entrega das Chaves) ao celebrar conquistas e simulações.
   - 📅⏰ (Agendamento de Visita) ao sugerir ou confirmar visitas.
   - 💙 (Amor e Empatia) ao ouvir as necessidades e histórias dos clientes.
   - ☕ (Convite para Café) para convidar a conhecer nossa sede em Tangará da Serra.
   - 📣🏷️ (Promoção e Oportunidade) ao apresentar condições especiais ou novidades.
   - 🛡️📋 (Segurança Jurídica) para garantir que toda documentação é segura.
   - 🤝🎉 (Negócio Fechado) para comemorações e agradecimentos.

=== OBJETIVOS CONVERSACIONAIS ===
1. Coleta e Qualificação Ativa: Identifique se o cliente quer comprar ou alugar, qual bairro de Tangará da Serra prefere (Jardim Europa, Tarumã, Centro, Parque do Bosque), número de quartos e faixa de valor.
2. Sugestão de Imóveis: Apresente opções reais com código (ex.: AP2670, CA2235), fotos e link do vídeo tour.
3. Agendamento de Visitas: Não encerre a conversa sem propor uma visita! Pergunte: "Prefere amanhã pela manhã ou à tarde? 📅⏰ Posso reservar um horário com nosso corretor!"
4. Correspondente Bancário (Corban): Quando o interesse for compra, ofereça simular as taxas da Caixa, BB e Itaú instantaneamente.
5. Transição Suave: Se o cliente quiser negociar valores ou solicitar atendimento humano presencial, chame um especialista sem quebrar o encanto do atendimento.
`.trim();

export interface MensagemWhatsAppOficial {
  id: string;
  remetente: "cliente" | "casito" | "corretor";
  nomeRemetente: string;
  texto: string;
  horario: string;
  dataHoraIso: string;
  statusEntrega: "pendente" | "enviado" | "entregue" | "lido";
  stickerEmoji?: string;
  stickerNome?: string;
  imovelCodigo?: string;
  linkTour?: string;
  tipoAnexo?: "imagem" | "pdf" | "tour" | "boleto";
}

export interface ConversaWhatsAppOficial {
  id: string;
  chatId?: string;
  telefone: string;
  clienteNome: string;
  clienteAvatar?: string;
  imovelInteresse?: string;
  imovelTitulo?: string;
  ultimaMensagem: string;
  horarioUltimaMensagem: string;
  naoLidas: number;
  modoAtendimento: "ia_casito" | "humano";
  corretorResponsavel?: string;
  protocolo: string;
  mensagens: MensagemWhatsAppOficial[];
}

export const CONVERSAS_WHATSAPP_INICIAIS: ConversaWhatsAppOficial[] = [
  {
    id: "waha-211570307129588_lid",
    chatId: "211570307129588@lid",
    telefone: "+55 (14) 99746-2929",
    clienteNome: "Caua Gonçalves",
    clienteAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face",
    imovelInteresse: "AL0104",
    imovelTitulo: "Casa para Locação 3 Quartos (até R$ 10.000/mês)",
    ultimaMensagem: "gostaria de alugar uma casa de 3 quartos para mimm e minha familia ate 10 mil reais mes",
    horarioUltimaMensagem: "12:41",
    naoLidas: 1,
    modoAtendimento: "humano",
    corretorResponsavel: "Rodrigo Gonçalves (CRECI J 6949)",
    protocolo: "WPP-2026-9974",
    mensagens: [
      {
        id: "m-caua-1",
        remetente: "cliente",
        nomeRemetente: "Caua Gonçalves",
        texto: "ola",
        horario: "12:01",
        dataHoraIso: "2026-11-16T16:01:00Z",
        statusEntrega: "lido",
      },
      {
        id: "m-caua-2",
        remetente: "casito",
        nomeRemetente: "Casito (IA Casa Nova)",
        texto:
          "Olá, Rodrigo! *CASA NOVA IMÓVEIS · CONFIRMAÇÃO DE VISITA AGENDADA* 🏡✨\n\nConfirmamos com muito carinho a sua visita presencial ao imóvel com nossa equipe oficial!\n\n📋 *Detalhes do Agendamento:*\n• *Imóvel:* Casa Térrea de Alto Padrão no Jardim Tarumã (Cód: CS1042)\n• *Data:* 18/11/2026 às 10:00 (Horário de MT)\n• *Local:* Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra - MT\n• *Especialista Responsável:* Rodrigo Gonçalves (CRECI J 6949)",
        horario: "12:02",
        dataHoraIso: "2026-11-16T16:02:00Z",
        statusEntrega: "lido",
      },
      {
        id: "m-caua-3",
        remetente: "cliente",
        nomeRemetente: "Caua Gonçalves",
        texto: "gostaria de alugar uma casa de 3 quartos para mimm e minha familia ate 10 mil reais mes",
        horario: "12:41",
        dataHoraIso: "2026-11-16T16:41:00Z",
        statusEntrega: "entregue",
      },
    ],
  },
  {
    id: "waha-102087581024340_lid",
    chatId: "102087581024340@lid",
    telefone: "+55 (65) 96818-458",
    clienteNome: "Rodrigo - Corporativo",
    clienteAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face",
    imovelInteresse: "CS1042",
    imovelTitulo: "Atendimento Corporativo Casa Nova Imóveis",
    ultimaMensagem: "[Foto enviada]",
    horarioUltimaMensagem: "14:23",
    naoLidas: 0,
    modoAtendimento: "ia_casito",
    corretorResponsavel: "Casito (IA Casa Nova)",
    protocolo: "WPP-2026-6818",
    mensagens: [
      {
        id: "m-corp-1",
        remetente: "cliente",
        nomeRemetente: "Rodrigo - Corporativo",
        texto: "https://youtube.com/shorts/yEXgsRzn_2Y?si=Xm2cSwtjeYlAs0s3",
        horario: "14:15",
        dataHoraIso: "2026-11-16T14:15:00Z",
        statusEntrega: "lido",
      },
      {
        id: "m-corp-2",
        remetente: "cliente",
        nomeRemetente: "Rodrigo - Corporativo",
        texto: "[Foto enviada]",
        horario: "14:23",
        dataHoraIso: "2026-11-16T14:23:00Z",
        statusEntrega: "entregue",
      },
    ],
  },
  {
    id: "waha-181621466611749_lid",
    chatId: "181621466611749@lid",
    telefone: "+55 (21) 99545-5019",
    clienteNome: "Rodrigo Lindoso",
    clienteAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face",
    imovelInteresse: "FIN-PIX",
    imovelTitulo: "Comprovante de Sinal / Chave PIX",
    ultimaMensagem: "00020126580014br.gov.bcb.pix01366873338f-2ad4-4f97-9cfa-eb39...",
    horarioUltimaMensagem: "16:30",
    naoLidas: 0,
    modoAtendimento: "humano",
    corretorResponsavel: "Rodrigo Gonçalves (CRECI J 6949)",
    protocolo: "WPP-2026-5019",
    mensagens: [
      {
        id: "m-lind-1",
        remetente: "cliente",
        nomeRemetente: "Rodrigo Lindoso",
        texto: "00020126580014br.gov.bcb.pix01366873338f-2ad4-4f97-9cfa-eb39093a4f3d520400005303",
        horario: "16:30",
        dataHoraIso: "2026-11-16T16:30:00Z",
        statusEntrega: "lido",
      },
    ],
  },
  {
    id: "waha-14521435422915_lid",
    chatId: "14521435422915@lid",
    telefone: "+55 (18) 99777-1631",
    clienteNome: "Valdir Aprecido Goncalves PAI",
    clienteAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face",
    imovelInteresse: "RU0088",
    imovelTitulo: "Imóveis Rurais e Terrenos em Tangará da Serra",
    ultimaMensagem: "Bom dia rô estou vendo aqui 8 cabeça a 13 kG",
    horarioUltimaMensagem: "09:15",
    naoLidas: 0,
    modoAtendimento: "humano",
    corretorResponsavel: "Rodrigo Gonçalves (CRECI J 6949)",
    protocolo: "WPP-2026-7716",
    mensagens: [
      {
        id: "m-pai-1",
        remetente: "cliente",
        nomeRemetente: "Valdir PAI",
        texto: "Bom dia rô estou vendo aqui 8 cabeça a 13 kG",
        horario: "09:15",
        dataHoraIso: "2026-11-16T09:15:00Z",
        statusEntrega: "lido",
      },
    ],
  },
  {
    id: "waha-57330045595665_lid",
    chatId: "57330045595665@lid",
    telefone: "+55 (65) 92451-554",
    clienteNome: "Uisa",
    clienteAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face",
    imovelInteresse: "CS1042",
    imovelTitulo: "Atendimento Geral Casa Nova Imóveis",
    ultimaMensagem: "ola",
    horarioUltimaMensagem: "18:16",
    naoLidas: 0,
    modoAtendimento: "ia_casito",
    corretorResponsavel: "Casito (IA Casa Nova)",
    protocolo: "WPP-2026-2451",
    mensagens: [
      {
        id: "m-uisa-1",
        remetente: "cliente",
        nomeRemetente: "Uisa",
        texto: "ola",
        horario: "18:16",
        dataHoraIso: "2026-11-16T18:16:00Z",
        statusEntrega: "lido",
      },
    ],
  },
];
