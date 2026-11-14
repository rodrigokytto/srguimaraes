function reais(valor: number): string {
  return `R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

import {
  AlertTriangle,
  Building2,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Flame,
  Hammer,
  HardHat,
  Home,
  MapPin,
  MessageCircle,
  Paintbrush,
  PhoneCall,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  SunMedium,
  Umbrella,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

export type CategoriaResolve =
  | "poco_bomba"
  | "climatizacao"
  | "telhados_calhas"
  | "limpeza_pressao"
  | "seguranca"
  | "eletrica"
  | "hidraulica"
  | "alvenaria"
  | "pintura"
  | "montagem"
  | "diarias";

export interface PlanoResolve {
  id: string;
  nome: string;
  subtitulo: string;
  precoMensal: number;
  precoAnual: number;
  destaque?: boolean;
  destaqueTexto?: string;
  corBorda: string;
  beneficios: string[];
  publicoAlvo: string;
  sla: string;
}

export const PLANOS_RESOLVE: PlanoResolve[] = [
  {
    id: "plano-essencial",
    nome: "Residencial Essencial",
    subtitulo: "Segurança preventiva e pequenos reparos para manter sua casa sempre funcionando.",
    precoMensal: 89.9,
    precoAnual: 899.0,
    corBorda: "#cbd5e1",
    publicoAlvo: "Casas e Apartamentos de Tangará da Serra",
    sla: "Atendimento em até 24 horas úteis",
    beneficios: [
      "1 Visita preventiva bimestral (revisão de disjuntores, sifões e teste de pressão d'água)",
      "2 Atendimentos emergenciais inclusos por ano (isenção de taxa de visita técnica)",
      "15% de desconto automático na mão de obra de qualquer serviço avulso da tabela",
      "Fila preferencial de agendamento em todos os bairros de Tangará da Serra",
      "Garantia estendida de 120 dias em todas as instalações realizadas",
    ],
  },
  {
    id: "plano-premium",
    nome: "Residencial Premium & Clima TGA",
    subtitulo: "Proteção completa para o calor de até 42°C de Tangará, chuvas fortes e poço artesiano.",
    precoMensal: 179.9,
    precoAnual: 1799.0,
    destaque: true,
    destaqueTexto: "Mais Escolhido em Tangará da Serra",
    corBorda: "#f97316",
    publicoAlvo: "Famílias, Casas com Piscina e Sobrados em TGA",
    sla: "Atendimento prioritário em até 6 horas úteis",
    beneficios: [
      "Tudo do Plano Residencial Essencial incluso",
      "2 Higienizações completas com bactericida de Ar-Condicionado Split/Inverter por ano",
      "1 Limpeza e desinfecção técnica geral de Caixa d'Água anual",
      "Atendimentos de emergência ilimitados sem nenhuma cobrança de taxa de visita",
      "20% de desconto em peças e insumos originais fornecidos pela Resolve Casa Nova",
      "Canal direto VIP com o Mestre de Obras e Engenheiro Eletricista via WhatsApp",
    ],
  },
  {
    id: "plano-pro-condominio",
    nome: "Comercial & Condominial Pro",
    subtitulo: "Gestão técnica contínua para lojas da Av. Brasil, clínicas, escritórios e condomínios.",
    precoMensal: 490.0,
    precoAnual: 4900.0,
    destaqueTexto: "Empresas & Condomínios",
    corBorda: "#0284c7",
    publicoAlvo: "Lojas, Clínicas, Galerias Comerciais e Prédios de TGA",
    sla: "SLA de emergência em até 2 horas na área urbana",
    beneficios: [
      "SLA garantido de chegada em até 2 horas para interrupções elétricas ou vazamentos",
      "Vistoria mensal preventiva com laudo assinado para conformidade com Bombeiros",
      "Revisão técnica mensal de bombas de recalque d'água e bombas de poço artesiano",
      "Regulagem contínua de molas de piso, portas de vidro temperado e portões automáticos",
      "Atendimento estendido noturno (antes ou após o fechamento do comércio)",
      "Faturamento mensal consolidado via Boleto ou Pix com Nota Fiscal NFS-e TGA",
    ],
  },
];

interface ProblemaComodo {
  id: string;
  problema: string;
  solucao: string;
  preco: number;
  tempo: string;
  servicoId: string;
}

const DIAGNOSTICO_COMODOS: Record<
  string,
  { nome: string; iconeNome: string; descricao: string; problemas: ProblemaComodo[] }
> = {
  cozinha: {
    nome: "Cozinha & Lavanderia",
    iconeNome: "Flame",
    descricao: "Reparos essenciais para hidráulica, vazamentos de esgoto, torneiras gourmet e circuitos 220V.",
    problemas: [
      {
        id: "coz-1",
        problema: "Pingadeira contínua em torneira gourmet ou misturador",
        solucao: "Substituição do cartucho cerâmico MVS e vedantes de alta pressão",
        preco: 95,
        tempo: "40 min",
        servicoId: "hid-torneiras",
      },
      {
        id: "coz-2",
        problema: "Mau cheiro ou lentidão no escoamento do sifão da pia",
        solucao: "Troca por sifão articulado anti-odor com bolsa sanfonada e desentupimento químico",
        preco: 110,
        tempo: "50 min",
        servicoId: "hid-desentupimento",
      },
      {
        id: "coz-3",
        problema: "Tomada esquentando com micro-ondas, forno ou airfryer",
        solucao: "Instalação de circuito independente 20A com disjuntor dedicado no quadro",
        preco: 180,
        tempo: "1h 30min",
        servicoId: "ele-tomadas-20a",
      },
      {
        id: "coz-4",
        problema: "Instalação e pressurização de purificador ou lava-louças",
        solucao: "Derivação de ponto de água fria com niple duplo e registro esfera 1/2",
        preco: 140,
        tempo: "1h",
        servicoId: "hid-maquina-lavar",
      },
    ],
  },
  banheiro: {
    nome: "Banheiro & Lavabo",
    iconeNome: "Droplets",
    descricao: "Chuveiros que desarmam disjuntor, vazamentos de vaso sanitário e regulagem de box blindex.",
    problemas: [
      {
        id: "ban-1",
        problema: "Chuveiro desarmando disjuntor ou derretendo fios",
        solucao: "Troca para condutor de 6mm/10mm e conector cerâmico/engate rápido blindado",
        preco: 140,
        tempo: "1h",
        servicoId: "ele-chuveiro",
      },
      {
        id: "ban-2",
        problema: "Vaso sanitário vazando água direto na bacia (caixa acoplada)",
        solucao: "Troca do mecanismo de entrada master e torre de saída com obturador de silicone",
        preco: 130,
        tempo: "45 min",
        servicoId: "hid-caixa-acoplada",
      },
      {
        id: "ban-3",
        problema: "Box de vidro blindex emperrado, duro ou frouxo no trilho",
        solucao: "Substituição de roldanas blindadas, regulagem de batedores e vedação com silicone PU",
        preco: 150,
        tempo: "1h 15min",
        servicoId: "seg-regulagem-portas",
      },
      {
        id: "ban-4",
        problema: "Pouca pressão de água no banho (chuveiro muito fraco)",
        solucao: "Instalação de pressurizador elétrico silencioso acoplado à rede de água",
        preco: 220,
        tempo: "2h",
        servicoId: "hid-bomba-submersa",
      },
    ],
  },
  quartos_sala: {
    nome: "Quarto & Sala de Estar",
    iconeNome: "Home",
    descricao: "Ar-condicionado contra calor de 42°C de MT, cortinas, suportes de TV e iluminação LED.",
    problemas: [
      {
        id: "qrt-1",
        problema: "Ar-condicionado Split pingando água para dentro do quarto",
        solucao: "Desobstrução do dreno, nivelamento da evaporadora e aspersão bactericida",
        preco: 160,
        tempo: "1h 20min",
        servicoId: "cli-higienizacao-split",
      },
      {
        id: "qrt-2",
        problema: "Ar split ligado não gela durante as tardes quentes de Tangará",
        solucao: "Carga de fluido refrigerante ecológico R410A/R32 com teste de estanqueidade",
        preco: 280,
        tempo: "2h",
        servicoId: "cli-instalacao-split",
      },
      {
        id: "qrt-3",
        problema: "Instalação de Smart TV pesada (55 a 85 pol) na parede ou painel",
        solucao: "Fixação com suporte articulado reforçado e buchas especiais basculantes",
        preco: 120,
        tempo: "50 min",
        servicoId: "mon-cortinas-quadros",
      },
      {
        id: "qrt-4",
        problema: "Instalação de ventilador de teto silencioso com controle de parede",
        solucao: "Passagem de cabo de comando, fixação em teto estrutural e balanceamento de pás",
        preco: 160,
        tempo: "1h 30min",
        servicoId: "ele-ventilador-teto",
      },
    ],
  },
  poco_telhado: {
    nome: "Poço Artesiano, Calhas & Telhado",
    iconeNome: "Umbrella",
    descricao: "Soluções vitais para captação de água própria de TGA e proteção contra temporais severos.",
    problemas: [
      {
        id: "poc-1",
        problema: "Bomba do poço parou de puxar água e caixa d'água secou",
        solucao: "Diagnóstico elétrico de capacitor, chave de partida e acionamento de bomba submersa",
        preco: 380,
        tempo: "3h",
        servicoId: "hid-bomba-submersa",
      },
      {
        id: "poc-2",
        problema: "Água com excesso de calcário endurecendo torneiras e chuveiros",
        solucao: "Instalação de filtro central lavável de alta vazão com elemento de polipropileno",
        preco: 320,
        tempo: "2h 30min",
        servicoId: "hid-filtro-calcario",
      },
      {
        id: "poc-3",
        problema: "Goteiras na laje ou forro durante chuvas torrenciais de verão",
        solucao: "Impermeabilização com manta asfáltica aluminizada e reposição de telhas quebradas",
        preco: 340,
        tempo: "3h 30min",
        servicoId: "alv-telhado-calhas",
      },
      {
        id: "poc-4",
        problema: "Calhas entupidas de folhas transbordando para dentro do beiral",
        solucao: "Limpeza completa, raspagem, aplicação de selante PU e tela protetora anti-folhas",
        preco: 190,
        tempo: "2h",
        servicoId: "alv-telhado-calhas",
      },
    ],
  },
  comercio: {
    nome: "Lojas & Ambientes Comerciais",
    iconeNome: "Building2",
    descricao: "Atendimento prioritário para lojas da Av. Brasil, consultórios e condomínios de Tangará.",
    problemas: [
      {
        id: "com-1",
        problema: "Mola de piso de porta de vidro blindex batendo forte ou raspando",
        solucao: "Substituição por mola hidráulica regulável com ajuste de duas velocidades e alinhamento",
        preco: 280,
        tempo: "2h",
        servicoId: "seg-regulagem-portas",
      },
      {
        id: "com-2",
        problema: "Iluminação em trilho eletrificado e spots direcionais para vitrine",
        solucao: "Montagem de trilho blindado, instalação de spots LED 3000K e cabeamento embutido",
        preco: 260,
        tempo: "2h 30min",
        servicoId: "ele-lampadas-led",
      },
      {
        id: "com-3",
        problema: "Câmeras de segurança (CFTV) sem sinal de vídeo ou com ruído na imagem",
        solucao: "Revisão de fonte de alimentação colmeia 12V, conectores BNC e crimpagem de cabos",
        preco: 220,
        tempo: "2h",
        servicoId: "seg-cameras-cftv",
      },
      {
        id: "com-4",
        problema: "Cerca elétrica disparando alarmes falsos em dias de vento",
        solucao: "Reestiramento de fios de aço inox, troca de hastes e medição de choque perimetral",
        preco: 190,
        tempo: "2h",
        servicoId: "seg-cerca-eletrica",
      },
    ],
  },
};

interface RastreioChamado {
  protocolo: string;
  cliente: string;
  bairro: string;
  cidade: string;
  servicos: string;
  status: "a_caminho" | "em_execucao" | "agendado" | "concluido";
  statusTexto: string;
  etapaNumero: number;
  tecnicoNome: string;
  tecnicoCargo: string;
  veiculo: string;
  previsaoChegada: string;
  previsaoTermino: string;
  telefoneTecnico: string;
  checkinGps: string;
}

const RASTREIOS_EXEMPLO: Record<string, RastreioChamado> = {
  "RES-2026-101": {
    protocolo: "RES-2026-101",
    cliente: "Dra. Beatriz Albuquerque",
    bairro: "Centro (Ed. Tangará Center)",
    cidade: "Tangará da Serra/MT",
    servicos: "Adequação de Quadro DIN, DPS anti-raio e troca de chuveiros blindados",
    status: "em_execucao",
    statusTexto: "Técnico executando o serviço no imóvel",
    etapaNumero: 4,
    tecnicoNome: "Carlos Eduardo Santos",
    tecnicoCargo: "Eletrotécnico Master · Especialista em Redes e Clima",
    veiculo: "Moto Honda NXR 160 Bros · Placa QBA-4J82 (Oficial Resolve)",
    previsaoChegada: "Chegou às 08:42",
    previsaoTermino: "11:45 (Aproximadamente 40 min restantes)",
    telefoneTecnico: "(65) 99988-3320",
    checkinGps: "Check-in GPS validado: -14.6225, -57.4912 (Av. Brasil)",
  },
  "RES-2026-104": {
    protocolo: "RES-2026-104",
    cliente: "Ricardo Toledo Mendes",
    bairro: "Jardim Europa (Rua Sebastião Barreto)",
    cidade: "Tangará da Serra/MT",
    servicos: "Troca de 4 torneiras Docol, reparo de caixa acoplada Deca e suportes de TV",
    status: "a_caminho",
    statusTexto: "Técnico a caminho com kit de ferramentas e peças",
    etapaNumero: 3,
    tecnicoNome: "Lucas Ferreira Lima",
    tecnicoCargo: "Especialista em Hidráulica e Montagem Pesada",
    veiculo: "Pickup Fiat Strada Endurance · Placa RRT-2E19 (Oficial Resolve)",
    previsaoChegada: "12 minutos (Deslocando pela Av. Tancredo Neves)",
    previsaoTermino: "Previsão de conclusão às 13:30",
    telefoneTecnico: "(65) 99988-3320",
    checkinGps: "GPS Ativo em tempo real no app do técnico",
  },
  "RES-2026-106": {
    protocolo: "RES-2026-106",
    cliente: "Dra. Juliana Prado",
    bairro: "Vila Alta (Condomínio Manacás)",
    cidade: "Tangará da Serra/MT",
    servicos: "Instalação de Fechadura Digital Biométrica Intelbras e Olho Mágico Wi-Fi",
    status: "agendado",
    statusTexto: "Peças separadas no almoxarifado · Saída programada às 13:40",
    etapaNumero: 2,
    tecnicoNome: "Rodrigo Martins Pinheiro",
    tecnicoCargo: "Técnico em Segurança Eletrônica e Fechaduras Digitais",
    veiculo: "Moto Honda CG 160 Cargo · Placa NJW-7104 (Oficial Resolve)",
    previsaoChegada: "Atendimento agendado para 14:00",
    previsaoTermino: "15:30",
    telefoneTecnico: "(65) 99988-3320",
    checkinGps: "Aguardando horário de partida da base Av. Brasil",
  },
};

const FAQS_TANGARA = [
  {
    pergunta: "Qual é a garantia oferecida para os serviços em Tangará da Serra?",
    resposta:
      "Todos os serviços executados pela Resolve Casa Nova contam com Garantia Formal de 90 dias (podendo chegar a 120 dias para assinantes do Resolve Club). Se qualquer problema de vazamento, disjuntor ou acabamento reaparecer dentro do período, nossa equipe retorna sem nenhum custo adicional em até 24 horas.",
  },
  {
    pergunta: "A empresa emite Nota Fiscal de Serviços (NFS-e) da Prefeitura de Tangará da Serra?",
    resposta:
      "Sim, 100% dos serviços são faturados legalmente com Nota Fiscal de Serviços Eletrônica emitida sob o código tributário da Prefeitura Municipal de Tangará da Serra (MT), com recolhimento regular de ISSQN de 2,00%. Para empresas e condomínios, emitimos relatórios fiscais consolidados para prestação de contas.",
  },
  {
    pergunta: "Como funciona a segurança e identificação dos técnicos que entram no meu imóvel?",
    resposta:
      "Todos os técnicos da Resolve Casa Nova são colaboradores registrados sob regime CLT, com antecedentes cíveis e criminais verificados, portando crachá com foto e QR Code oficial, uniforme completo e veículos identificados. Antes da visita, você recebe o nome e foto do profissional no seu WhatsApp.",
  },
  {
    pergunta: "Vocês atendem fazendas, chácaras e sítios no entorno de Tangará da Serra?",
    resposta:
      "Sim! Atendemos toda a malha rural, chácaras do Rio Sepotuba, condomínios de lazer e propriedades rurais da região com agendamento prévio de diária ou meia diária de marido de aluguel e equipe técnica de poços/bombas.",
  },
  {
    pergunta: "Como é feito o descarte de entulho e materiais retirados da obra?",
    resposta:
      "Seguimos rigorosamente as normas ambientais de Mato Grosso. Pequenos volumes são ensacados e recolhidos pela nossa própria viatura. Para reformas maiores e demolições, realizamos o gerenciamento de caçambas licenciadas destinadas ao aterro apropriado de Tangará da Serra, garantindo obra 100% limpa ao final de cada dia.",
  },
  {
    pergunta: "Quais são as formas de pagamento aceitas?",
    resposta:
      "Aceitamos Pix à vista com 5% de desconto automático na mão de obra, cartões de crédito em até 12x (Mastercard, Visa, Elo) com máquina própria levada pelo técnico, e para clientes cadastrados (condomínios e empresas), faturamento por boleto bancário quinzenal ou mensal com prazo de até 30 dias.",
  },
];

export interface ServicoResolve {
  id: string;
  categoria: CategoriaResolve;
  categoriaNome: string;
  titulo: string;
  descricao: string;
  incluso: string[];
  tempoEstimado: string;
  preco: number;
  tipoPreco: "fixo" | "a_partir" | "hora" | "diaria" | "m2";
  destaque?: boolean;
  popular?: boolean;
  iconeRegional?: string;
}

export interface BairroTga {
  id: string;
  nome: string;
  zona: "Central" | "Norte" | "Sul" | "Leste" | "Oeste" | "Rural";
  tempoMedioMin: number;
  taxaDeslocamento: number;
  tecnicosNaRegiao: number;
  destaque?: string;
}

export const BAIRROS_TANGARA: BairroTga[] = [
  {
    id: "centro",
    nome: "Centro Comercial (Av. Brasil / Av. Tancredo Neves)",
    zona: "Central",
    tempoMedioMin: 15,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 4,
    destaque: "Base Central",
  },
  {
    id: "vila-alta",
    nome: "Vila Alta (I, II e III)",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 3,
    destaque: "Alta Cobertura",
  },
  {
    id: "jd-europa",
    nome: "Jardim Europa",
    zona: "Oeste",
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  { id: "jd-taruma", nome: "Jardim Tarumã", zona: "Sul", tempoMedioMin: 22, taxaDeslocamento: 0, tecnicosNaRegiao: 2 },
  {
    id: "morada-sol",
    nome: "Morada do Sol",
    zona: "Leste",
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "jd-ipes",
    nome: "Jardim dos Ipês",
    zona: "Oeste",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "cidade-alta",
    nome: "Cidade Alta",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "vila-esmeralda",
    nome: "Vila Esmeralda",
    zona: "Leste",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "monte-libano",
    nome: "Monte Líbano",
    zona: "Norte",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "parque-gemas",
    nome: "Parque das Gemas",
    zona: "Sul",
    tempoMedioMin: 22,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "barcelona",
    nome: "Jardim Barcelona",
    zona: "Oeste",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  { id: "tangara-2", nome: "Tangará II", zona: "Sul", tempoMedioMin: 25, taxaDeslocamento: 0, tecnicosNaRegiao: 1 },
  {
    id: "jd-paraiso",
    nome: "Jardim Paraíso",
    zona: "Central",
    tempoMedioMin: 18,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "alto-boa-vista",
    nome: "Alto da Boa Vista",
    zona: "Norte",
    tempoMedioMin: 25,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 1,
  },
  {
    id: "vila-goias",
    nome: "Vila Goiás / São Cristóvão",
    zona: "Sul",
    tempoMedioMin: 20,
    taxaDeslocamento: 0,
    tecnicosNaRegiao: 2,
  },
  {
    id: "chacaras-anel",
    nome: "Chácaras / Anel Viário / Progresso",
    zona: "Rural",
    tempoMedioMin: 40,
    taxaDeslocamento: 35,
    tecnicosNaRegiao: 1,
    destaque: "Atendimento Rural",
  },
  {
    id: "distrito-sao-joaquim",
    nome: "Distrito de São Joaquim / Fazendas",
    zona: "Rural",
    tempoMedioMin: 55,
    taxaDeslocamento: 50,
    tecnicosNaRegiao: 1,
    destaque: "Atendimento Rural",
  },
];

export const SERVICOS_RESOLVE: ServicoResolve[] = [
  // POÇO ARTESIANO, BOMBAS & FILTRAGEM MT
  {
    id: "srv-030",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Manutenção e Troca de Bomba Submersa (Palito / Ebara / Schneider)",
    descricao:
      "Diagnóstico completo em poço artesiano ou semi-artesiano em Tangará da Serra. Teste de isolamento de bobina, quadro de comando e substituição de bomba com içamento seguro.",
    incluso: [
      "Medição de corrente/amperagem no painel",
      "Teste de vazão e recalque",
      "Conexões elétricas subaquáticas com fita autofusão",
      "Garantia 90 dias",
    ],
    tempoEstimado: "2h a 4h",
    preco: 380,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-031",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação de Filtro Central Anti-Calcário e Retenção de Sedimentos",
    descricao:
      "Tratamento na entrada da rede para eliminar a dureza da água calcária e partículas de areia típicas do solo de Tangará da Serra, protegendo chuveiros, torneiras e máquinas de lavar.",
    incluso: [
      "Instalação com registro de by-pass",
      "Elemento filtrante de polipropileno + carvão ativado",
      "Teste de pressão pós-filtro",
      "Garantia contra entupimentos prematuros",
    ],
    tempoEstimado: "1h 45min",
    preco: 220,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-032",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Limpeza e Desinfecção de Caixa d'Água (até 5.000L)",
    descricao:
      "Esgotamento técnico, higienização das paredes com solução sanitizante aprovada, remoção de lodo/terra vermelha e vedação anti-insetos/dengue com tela de proteção.",
    incluso: [
      "Desinfecção bactericida padrão sanitário",
      "Revisão e regulagem da torneira de boia",
      "Emissão de certificado de limpeza semestral",
      "Até 3 caixas no mesmo imóvel",
    ],
    tempoEstimado: "2h",
    preco: 180,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-033",
    categoria: "poco_bomba",
    categoriaNome: "Poço Artesiano & Bombas",
    titulo: "Instalação de Pressurizador de Água Automático (Rede SAMAE / Caixa)",
    descricao:
      "Fim do banho fraco e torneiras sem pressão em bairros de cota alta em Tangará (Vila Alta, Jardim Europa, Monte Líbano). Instalação de pressurizador silencioso Lorenzetti/Komeco.",
    incluso: [
      "Quadro elétrico com disjuntor exclusivo",
      "Válvula de retenção em latão",
      "Ajuste do fluxostato de acionamento automático",
      "Teste de estanqueidade",
    ],
    tempoEstimado: "1h 30min",
    preco: 195,
    tipoPreco: "fixo",
  },

  // CLIMATIZAÇÃO & AR CONDICIONADO MT (ATÉ 42°C)
  {
    id: "srv-024",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Higienização Profunda com Bactericida Hospitalar para Ar Split",
    descricao:
      "Limpeza completa de evaporadora e condensadora sem sujar a parede ou piso. Eliminação de ácaros, fungos e cheiro de mofo com bactericida específico para o calor mato-grossense.",
    incluso: [
      "Bolsa coletora de água vedada",
      "Limpeza de filtros, serpentinas e turbina",
      "Desobstrução da mangueira de dreno",
      "Ganho de até 25% na economia de energia",
    ],
    tempoEstimado: "1h 15min",
    preco: 160,
    tipoPreco: "fixo",
    popular: true,
    destaque: true,
  },
  {
    id: "srv-025",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação Completa de Ar Condicionado Split Inverter (9k a 18k BTUs)",
    descricao:
      "Instalação técnica com tubulação de cobre puro classe A, isolamento térmico duplo, buchas estruturais e vácuo mecânico de 500 microns para máxima durabilidade do compressor.",
    incluso: [
      "Até 3 metros de linha frigorígena de cobre",
      "Suporte galvanizado anti-corrosão para condensadora",
      "Teste estanque com nitrogênio e bomba de vácuo",
      "Garantia estendida da instalação",
    ],
    tempoEstimado: "3h",
    preco: 450,
    tipoPreco: "a_partir",
    popular: true,
  },
  {
    id: "srv-034",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação de Ar Split Comercial de Alta Capacidade (24k a 36k BTUs / Piso Teto)",
    descricao:
      "Ideal para grandes salas, lojas da Av. Brasil, consultórios e sedes de fazendas. Fixação reforçada em viga/laje, fiação padrão Energisa e teste de ciclo reverso.",
    incluso: [
      "Linha de cobre reforçada",
      "Dreno rígido em PVC tigre",
      "Ligação em disjuntor curva C dedicado",
      "Balanceamento de temperatura",
    ],
    tempoEstimado: "4h",
    preco: 650,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-035",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Recarga de Gás Refrigerante (R410A / R32) com Teste Eletrônico de Vazamento",
    descricao:
      "Localização eletrônica de microfissuras na tubulação e serpentina, correção de porcas flange e recarga de fluido refrigerante por balança de precisão.",
    incluso: [
      "Detecção ultra-sônica de vazamento",
      "Re-flangeamento técnico com graxa POE",
      "Carga completa por peso nominal de fábrica",
      "Teste de superaquecimento e sub-resfriamento",
    ],
    tempoEstimado: "1h 30min",
    preco: 240,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-036",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação de Cortina de Ar para Portas Comerciais (Lojas e Farmácias)",
    descricao:
      "Bloqueia a entrada de ar quente e poeira vermelha em lojas da Av. Brasil e Av. Tancredo Neves, mantendo o ambiente climatizado e reduzindo a conta de luz.",
    incluso: [
      "Fixação nivelada com buchas de ancoragem",
      "Instalação de sensor magnético na porta",
      "Ligação elétrica em circuito protegido",
      "Garantia 90 dias",
    ],
    tempoEstimado: "1h 30min",
    preco: 180,
    tipoPreco: "fixo",
  },

  // TELHADOS, CALHAS & PROTEÇÃO ANTI-TEMPORAL DO CERRADO
  {
    id: "srv-037",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Limpeza, Desobstrução e Impermeabilização de Calhas e Rufos",
    descricao:
      "Prevenção contra transbordamento e infiltrações graves causadas pelos temporais de primavera/verão em MT. Retirada de terra acumulada, folhas e vedação com PU estrutural.",
    incluso: [
      "Desobstrução de todos os bocais e condutores",
      "Calafetação de emendas com selante PU anti-UV",
      "Aplicação de fita asfáltica aluminizada onde necessário",
      "Teste de escoamento com água",
    ],
    tempoEstimado: "2h a 3h",
    preco: 250,
    tipoPreco: "a_partir",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-038",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Substituição de Telhas Quebradas e Reforço Anti-Vento de Cumeeiras",
    descricao:
      "Amarração técnica e fixação de telhas cerâmicas, concreto ou fibrocimento para resistir às rajadas de vento e temporais frequentes em Tangará da Serra.",
    incluso: [
      "Substituição de até 15 telhas danificadas",
      "Emboço e fixação com argamassa polimérica de cumeeiras",
      "Alinhamento das fiadas",
      "Garantia anti-goteiras",
    ],
    tempoEstimado: "2h 30min",
    preco: 290,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-039",
    categoria: "telhados_calhas",
    categoriaNome: "Telhados & Calhas",
    titulo: "Instalação de Manta Térmica Foil Subcobertura (Redução de até 8°C)",
    descricao:
      "Isolamento térmico de alto impacto para diminuir o calor insuportável irradiado pelas telhas no verão mato-grossense e eliminar qualquer risco de vazamento.",
    incluso: [
      "Manta dupla face com malha anti-rasgo",
      "Fixação sob ripas com contra-caibro",
      "Fita adesiva aluminizada em 100% das sobreposições",
      "Orçamento por metro quadrado",
    ],
    tempoEstimado: "Por m²",
    preco: 28,
    tipoPreco: "m2",
  },

  // LAVAGEM PRESSURIZADA & REMOÇÃO DE POEIRA VERMELHA
  {
    id: "srv-040",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Lavagem Técnica de Fachadas, Muros e Calçadas com VAP Industrial (Poeira Vermelha)",
    descricao:
      "Remoção profunda da impregnação de terra e poeira vermelha em calçadas de pedra miracema, concreto estampado, pisos externos e fachadas residenciais e comerciais de Tangará.",
    incluso: [
      "Lavadora de alta pressão Kärcher de 2.500 PSI com bico turbo",
      "Detergente desincrustante biodegradável",
      "Remoção de lodo e fungos de chuva",
      "Recuperação do tom original das superfícies",
    ],
    tempoEstimado: "Meio período / diária",
    preco: 280,
    tipoPreco: "a_partir",
    popular: true,
    destaque: true,
  },
  {
    id: "srv-041",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Lavagem Especializada e Descontaminação de Placas Solares Fotovoltaicas",
    descricao:
      "A poeira vermelha de MT cria uma crosta sobre as placas solares que reduz a geração de energia em até 35%. Limpeza com água tratada e vassouras rotativas de cerdas macias.",
    incluso: [
      "Água purificada sem resíduo mineral/calcário",
      "Técnico treinado com cinto de segurança e NR-35",
      "Inspeção visual de conectores e fiação MC4",
      "Aumento imediato na produção de KWh",
    ],
    tempoEstimado: "1h 30min a 3h",
    preco: 190,
    tipoPreco: "a_partir",
    popular: true,
  },
  {
    id: "srv-042",
    categoria: "limpeza_pressao",
    categoriaNome: "Lavagem VAP Anti-Poeira",
    titulo: "Aplicação de Resina Impermeabilizante Anti-Manchas em Tijolo e Pedras",
    descricao:
      "Selamento de muros de tijolo ecológico, calçadas e pedras decorativas para repelir a água da chuva e impedir a penetração da terra vermelha.",
    incluso: [
      "Limpeza prévia com ácido suave neutralizado",
      "Aplicação de 2 demãos de resina acrílica base solvente",
      "Acabamento com brilho molhado ou fosco natural",
      "Proteção de longa duração",
    ],
    tempoEstimado: "Por m²",
    preco: 22,
    tipoPreco: "m2",
  },

  // SEGURANÇA PERIMETRAL, CERCAS ELÉTRICAS & CFTV
  {
    id: "srv-021",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Instalação de Fechadura Digital / Biométrica / Senha",
    descricao:
      "Usinagem precisa na folha da porta, instalação da fechadura eletrônica smart e configuração dos usuários e tags.",
    incluso: [
      "Furação com gabarito profissional",
      "Configuração de senhas e biometrias",
      "Instalação das pilhas e instrução",
      "Garantia 90 dias",
    ],
    tempoEstimado: "1h 30min",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-043",
    categoria: "seguranca",
    categoriaNome: "Segurança & Cercas Elétricas",
    titulo: "Instalação e Manutenção de Cerca Elétrica (6 Fios / Haste de Alumínio) com Central e Sirene",
    descricao:
      "Proteção perimetral contra invasões com choque pulsativo de alta voltagem não-letal. Ajuste de esticadores, isoladores anti-sol e aterramento dedicado contra descargas em temporais.",
    incluso: [
      "Central de choque com arme/desarme por controle e Wi-Fi",
      "Sirene de alta potência 120dB",
      "Bateria selada no-break para queda de luz",
      "Homologação e placa de advertência ABNT",
    ],
    tempoEstimado: "3h a 6h",
    preco: 390,
    tipoPreco: "a_partir",
    destaque: true,
  },
  {
    id: "srv-044",
    categoria: "seguranca",
    categoriaNome: "Segurança & Câmeras CFTV",
    titulo: "Instalação e Configuração de Câmeras de Segurança Wi-Fi / CFTV HD (Intelbras / Hikvision)",
    descricao:
      "Monitoramento em tempo real no seu celular de qualquer lugar do mundo. Câmeras com visão noturna colorida, detecção de humanos por IA e gravação em nuvem ou cartão micro-SD.",
    incluso: [
      "Fixação em ponto estratégico",
      "Passagem de cabo de rede ou configuração no Wi-Fi 2.4/5GHz",
      "Aplicativo configurado no smartphone do cliente",
      "Ajuste de zonas de alerta",
    ],
    tempoEstimado: "1h 30min",
    preco: 140,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-045",
    categoria: "seguranca",
    categoriaNome: "Segurança & Motores de Portão",
    titulo: "Instalação de Motor de Portão Eletrônico Rápido (Jet Flex / Rossi / PPA 4s)",
    descricao:
      "Abertura do portão em apenas 4 segundos para evitar assaltos e abordagens noturnas ao chegar em casa em Tangará. Instalação mecânica, cremalheiras e ligação elétrica.",
    incluso: [
      "Cremalheiras de nylon de alta durabilidade",
      "2 controles remotos anticlonagem codificados",
      "Configuração de parada suave e antiesmagamento",
      "Garantia mecânica de 1 ano",
    ],
    tempoEstimado: "2h 30min",
    preco: 280,
    tipoPreco: "fixo",
  },
  {
    id: "srv-022",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Troca de Fechadura Convencional, Travas Tetra e Miolo",
    descricao: "Substituição de fechaduras emperradas ou com chave quebrada de portas de entrada, quartos e banheiros.",
    incluso: ["Ajuste da contra-testa", "Lubrificação com grafite seco", "Entrega com cópias de chave"],
    tempoEstimado: "45 min",
    preco: 80,
    tipoPreco: "fixo",
  },
  {
    id: "srv-023",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Regulagem de Portas, Dobradiças e Instalação de Mola Aérea Comercial",
    descricao:
      "Ajuste de portas arrastando no chão, colocação de batedores, travas magnéticas e molas hidráulicas para lojas da Av. Brasil.",
    incluso: [
      "Aplainamento leve da base da porta",
      "Aperto ou troca de dobradiças",
      "Regulagem da força de fechamento",
    ],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },

  // ELÉTRICA & ILUMINAÇÃO (PADRÃO ENERGISA-MT)
  {
    id: "srv-001",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Troca e Instalação de Lâmpadas, Plafons e Fitas LED",
    descricao: "Substituição de lâmpadas queimadas, instalação de luminárias, painéis de LED embutidos e fitas de LED.",
    incluso: [
      "Até 5 pontos no mesmo chamado",
      "Teste de tensão com multímetro",
      "Descarte correto das lâmpadas antigas",
    ],
    tempoEstimado: "45 min",
    preco: 60,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-002",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Chuveiro Elétrico + Fiação Segura 220V Energisa-MT",
    descricao:
      "Troca ou instalação completa de chuveiro elétrico convencional ou eletrônico blindado, conferindo bitola de fios (6mm² / 10mm²) e aterramento.",
    incluso: [
      "Conectores de porcelana ou WAGO",
      "Veda rosca técnico",
      "Teste de aquecimento e corrente",
      "Garantia 90 dias",
    ],
    tempoEstimado: "50 min",
    preco: 95,
    tipoPreco: "fixo",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-003",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Troca de Disjuntores e Adequação de Quadro Elétrico + DPS Anti-Raios",
    descricao:
      "Identificação de sobrecarga, substituição de disjuntores antigos ou desarmando e instalação de Dispositivo Protetor de Surtos (DPS) contra descargas atmosféricas típicas de tempestades em MT.",
    incluso: [
      "Disjuntor bipolar/unipolar DIN",
      "Instalação de DPS classe II",
      "Termografia rápida de conexões",
      "Etiquetagem dos circuitos",
    ],
    tempoEstimado: "1h 30min",
    preco: 140,
    tipoPreco: "a_partir",
    destaque: true,
  },
  {
    id: "srv-004",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Tomadas e Interruptores (Novo Padrão NBR 14136)",
    descricao:
      "Substituição de tomadas antigas, instalação de pontos adicionais 10A/20A 110V ou 220V com acabamento perfeito.",
    incluso: ["Até 4 tomadas/interruptores", "Teste de polaridade e fase", "Placas e módulos de alta qualidade"],
    tempoEstimado: "1h",
    preco: 80,
    tipoPreco: "fixo",
  },
  {
    id: "srv-005",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Ventilador de Teto com Controle de Parede / Remoto",
    descricao:
      "Montagem, balanceamento e ligação elétrica segura de ventilador de teto em laje ou estrutura reforçada de madeira.",
    incluso: [
      "Fixação com buchas estruturais",
      "Ligação na chave de parede ou controle remoto",
      "Balanceamento de pás contra ruído",
    ],
    tempoEstimado: "1h 45min",
    preco: 150,
    tipoPreco: "fixo",
    popular: true,
  },

  // HIDRÁULICA & PADRÃO SAMAE TANGARÁ DA SERRA
  {
    id: "srv-006",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Troca de Torneiras, Sifões e Válvulas de Pia",
    descricao:
      "Substituição de torneiras de cozinha, lavatório, tanques, sifões flexíveis ou rígidos e eliminação definitiva de pinga-pinga.",
    incluso: ["Vedação com teflon alta performance", "Ajuste de sifão anti-odor", "Teste de vazão e estanqueidade"],
    tempoEstimado: "45 min",
    preco: 85,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-007",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Reparo de Caixa Acoplada e Válvula Hydra (Economia de Água)",
    descricao:
      "Conserto de vaso com vazamento contínuo, troca de torre de entrada, mecanismo de saída ou reparo de válvula Hydra.",
    incluso: [
      "Regulagem de nível de água",
      "Substituição da boia e vedante",
      "Eliminação do desperdício na conta do SAMAE",
    ],
    tempoEstimado: "1h 15min",
    preco: 120,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-008",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Desentupimento Técnico Mecânico de Ralos, Pias e Esgoto",
    descricao: "Desobstrução técnica mecânica com mola rotativa sem quebrar pisos ou danificar louças sanitárias.",
    incluso: [
      "Máquina desentupidora profissional",
      "Limpeza de caixa de gordura ou sifão",
      "Higienização final com desinfetante",
    ],
    tempoEstimado: "1h 30min",
    preco: 160,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-009",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Instalação e Conexão de Máquina de Lavar e Lava-Louças",
    descricao:
      "Ligação dos pontos de alimentação de água, escoamento de esgoto com sifão anti-retorno e nivelamento dos pés.",
    incluso: ["Torneira dupla ou niple adaptador", "Mangueira de drenagem fixada", "Teste completo de lavagem e ciclo"],
    tempoEstimado: "1h",
    preco: 95,
    tipoPreco: "fixo",
  },

  // OBRAS PESADAS, REFORMAS & LOJAS COMERCIAIS
  {
    id: "srv-010",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Assentamento de Porcelanato Retificado e Pisos Cerâmicos",
    descricao:
      "Mão de obra de pedreiro especialista para colocação de porcelanato retificado, régua amadeirada ou piso vinílico com niveladores.",
    incluso: [
      "Nivelamento e espaçadores niveladores",
      "Cortes retos e especiais com riscadeira profissional",
      "Aplicação de rejunte epóxi ou acrílico",
    ],
    tempoEstimado: "Por m² (estimativa 15m²/dia)",
    preco: 55,
    tipoPreco: "m2",
    destaque: true,
  },
  {
    id: "srv-011",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Reforma Completa de Banheiro Residencial / Comercial",
    descricao:
      "Transformação do piso ao teto: demolição, impermeabilização de box, nova hidráulica, piso, louças e iluminação.",
    incluso: [
      "Equipe com pedreiro mestre e encanador",
      "Descarte e caçamba de entulho",
      "Garantia estrutural de 1 ano",
    ],
    tempoEstimado: "5 a 8 dias úteis",
    preco: 2400,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-012",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Paredes e Forros em Drywall (Gesso Acartonado) e Divisórias Comerciais",
    descricao:
      "Divisórias acústicas para escritórios, fechamentos de ambientes residenciais ou rebaixamento de forro com tabica para iluminação embutida.",
    incluso: [
      "Estrutura de aço galvanizado FVS",
      "Placas ST ou RU (resistentes à umidade)",
      "Tratamento de juntas com fita e massa",
    ],
    tempoEstimado: "Por m²",
    preco: 75,
    tipoPreco: "m2",
  },
  {
    id: "srv-013",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Demolição, Quebra-Quebra, Abertura de Vãos e Caçamba de Entulho",
    descricao:
      "Remoção de paredes não-estruturais, retirada de azulejos antigos e abertura de vãos para portas e janelas.",
    incluso: [
      "Isolamento com lona contra poeira",
      "Armazenamento em sacos de ráfia",
      "Equipe experiente com EPI e segurança",
    ],
    tempoEstimado: "Diária de equipe",
    preco: 450,
    tipoPreco: "diaria",
  },

  // PINTURA PROFISSIONAL & TEXTURAS TÉRMICAS
  {
    id: "srv-014",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura Residencial Completa de Cômodo (Teto + Paredes)",
    descricao:
      "Lixamento técnico, correção de imperfeições com massa corrida e aplicação de 2 a 3 demãos de tinta látex acrílica lavável Suvinil/Coral.",
    incluso: [
      "Proteção de pisos e rodapés com fita crepe e lona plástica",
      "Emassamento de furos e fissuras",
      "Limpeza impecável ao finalizar",
    ],
    tempoEstimado: "1 dia útil",
    preco: 380,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-015",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Aplicação de Textura Projetada, Grafiato e Efeito Cimento Queimado",
    descricao:
      "Acabamentos sofisticados para fachadas, muros ou paredes de destaque com produtos impermeabilizantes de alta durabilidade contra sol e chuva de MT.",
    incluso: [
      "Fundo preparador de paredes",
      "Aplicação com desempenadeira de aço",
      "Resistência máxima contra intempéries",
    ],
    tempoEstimado: "Por m²",
    preco: 38,
    tipoPreco: "m2",
  },
  {
    id: "srv-016",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura de Grades, Portões e Esquadrias Metálicas Anti-Ferrugem",
    descricao:
      "Tratamento antiferrugem com lixa de ferro e aplicação de esmalte sintético com pistola ou rolo especial.",
    incluso: [
      "Remoção de tinta descascada",
      "Zarcão ou convertedor de ferrugem",
      "Acabamento brilhante, acetinado ou fosco",
    ],
    tempoEstimado: "1 a 2 dias",
    preco: 290,
    tipoPreco: "a_partir",
  },

  // MONTAGEM & INSTALAÇÕES GERAIS
  {
    id: "srv-017",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Suporte de TV em Parede ou Painel (até 85 polegadas)",
    descricao:
      "Fixação nivelada com laser, buchas especiais para alvenaria ou drywall e organização dos cabos de vídeo e energia.",
    incluso: [
      "Nivelamento milimétrico a laser",
      "Buchas Fischer SX ou UX de alta carga",
      "Configuração e teste de estabilidade",
    ],
    tempoEstimado: "45 min",
    preco: 95,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-018",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Montagem e Desmontagem de Guarda-Roupas e Armários Modulados",
    descricao:
      "Montagem de móveis comprados na internet ou desmontagem e remontagem para mudanças residenciais em Tangará da Serra.",
    incluso: [
      "Montador profissional com parafusadeiras",
      "Regulagem de dobradiças e corrediças de gavetas",
      "Fixação anti-tombamento",
    ],
    tempoEstimado: "2h a 4h",
    preco: 180,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-019",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Cortinas, Persianas, Quadros e Espelhos Grandes",
    descricao:
      "Instalação de varões simples e duplos, trilhos suíços, persianas horizontais/verticais e espelhos bisotados pesados com segurança.",
    incluso: ["Até 3 itens no mesmo atendimento", "Buchas de ancoragem seguras", "Alinhamento com nível laser"],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },
  {
    id: "srv-020",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Varal de Teto com Manivela ou Parede Reforçado",
    descricao:
      "Fixação de varal em laje ou teto de gesso com estrutura reforçada e passagem de cordas resistentes de polipropileno.",
    incluso: ["Carretilhas e buchas inclusas", "Corda trançada de alta resistência", "Teste com carga de roupas"],
    tempoEstimado: "1h",
    preco: 100,
    tipoPreco: "fixo",
  },

  // DIÁRIAS COMPLETAS DE MARIDO DE ALUGUEL
  {
    id: "srv-026",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Meia Diária Marido de Aluguel (4 Horas de Reparos Ilimitados)",
    descricao:
      "Você faz uma lista de tudo o que precisa ser consertado ou instalado e o profissional realiza sem limite de tarefas no período de 4 horas.",
    incluso: [
      "4 horas corridas de trabalho técnico",
      "Ferramental completo profissional",
      "Elétrica, hidráulica, montagens e pequenos reparos",
      "Garantia 90 dias",
    ],
    tempoEstimado: "4 horas (manhã ou tarde)",
    preco: 220,
    tipoPreco: "diaria",
    destaque: true,
    popular: true,
  },
  {
    id: "srv-027",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Diária Completa Marido de Aluguel (8 Horas de Reparos Ilimitados)",
    descricao:
      "Dia inteiro de manutenção total para colocar sua casa, apartamento ou loja em ordem perfeita com atendimento prioritário em Tangará.",
    incluso: [
      "8 horas de trabalho técnico especializado",
      "Revisão geral do imóvel",
      "Solução da lista completa do cliente",
      "Relatório de conformidade entregue",
    ],
    tempoEstimado: "8 horas (dia inteiro)",
    preco: 380,
    tipoPreco: "diaria",
    destaque: true,
  },
];

export const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços (TGA)", icone: Wrench },
  { id: "poco_bomba", label: "Poço Artesiano & Bombas (MT)", icone: Droplets },
  { id: "climatizacao", label: "Climatização & Ar Split (42°C)", icone: SunMedium },
  { id: "telhados_calhas", label: "Telhados & Calhas (Anti-Temporal)", icone: Umbrella },
  { id: "limpeza_pressao", label: "Lavagem VAP Anti-Poeira Vermelha", icone: Sparkles },
  { id: "seguranca", label: "Cercas Elétricas & CFTV", icone: ShieldCheck },
  { id: "eletrica", label: "Elétrica & Padrão Energisa-MT", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & Padrão SAMAE", icone: Flame },
  { id: "alvenaria", label: "Obras Pesadas, Reformas & Lojas", icone: Hammer },
  { id: "pintura", label: "Pintura & Texturas Térmicas", icone: Paintbrush },
  { id: "montagem", label: "Montagem & Marcenaria", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
];

export default function LojaResolvePublica() {
  // Estados de navegação avançada, planos, diagnósticos e rastreamento
  const [comodoAtivo, setComodoAtivo] = useState<string>("cozinha");
  const [protocoloBusca, setProtocoloBusca] = useState<string>("RES-2026-101");
  const [planoModal, setPlanoModal] = useState<PlanoResolve | null>(null);
  const [periodicidadePlano, setPeriodicidadePlano] = useState<"mensal" | "anual">("mensal");
  const [nomeAssinante, setNomeAssinante] = useState<string>("");
  const [whatsappAssinante, setWhatsappAssinante] = useState<string>("");
  const [enderecoAssinante, setEnderecoAssinante] = useState<string>("");
  const [planoSucesso, setPlanoSucesso] = useState<string | null>(null);
  const [faqAberto, setFaqAberto] = useState<number | null>(0);

  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todas");
  const [busca, setBusca] = useState<string>("");
  const [servicoSelecionado, setServicoSelecionado] = useState<ServicoResolve | null>(null);
  const [modalAgendamento, setModalAgendamento] = useState<boolean>(false);
  const [sucessoAgendamento, setSucessoAgendamento] = useState<string | null>(null);
  const [modalPix, setModalPix] = useState<ServicoResolve | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [pixPago, setPixPago] = useState(false);
  const [buscaTabela, setBuscaTabela] = useState("");

  // Bairro selecionado em Tangará da Serra
  const [bairroSelecionadoId, setBairroSelecionadoId] = useState<string>("centro");
  const bairroSelecionado = BAIRROS_TANGARA.find((b) => b.id === bairroSelecionadoId) || BAIRROS_TANGARA[0]!;

  // Calculadora Inteligente de Orçamentos TGA
  const [calcTipoImovel, setCalcTipoImovel] = useState<"casa" | "apartamento" | "comercio" | "rural">("casa");
  const [calcItens, setCalcItens] = useState<{ id: string; qtd: number }[]>([
    { id: "srv-002", qtd: 1 }, // Chuveiro elétrico 220V
    { id: "srv-024", qtd: 1 }, // Higienização de Ar Split
    { id: "srv-006", qtd: 1 }, // Torneira/sifão
  ]);

  const toggleCalcItem = (srvId: string) => {
    setCalcItens((prev) => {
      const existe = prev.find((it) => it.id === srvId);
      if (existe) {
        return prev.filter((it) => it.id !== srvId);
      }
      return [...prev, { id: srvId, qtd: 1 }];
    });
  };

  const alterarQtdCalc = (srvId: string, delta: number) => {
    setCalcItens((prev) =>
      prev
        .map((it) => {
          if (it.id === srvId) {
            const novaQtd = Math.max(1, it.qtd + delta);
            return { ...it, qtd: novaQtd };
          }
          return it;
        })
        .filter((it) => it.qtd > 0),
    );
  };

  const adicionarServicoPeloId = (servicoId: string) => {
    setCalcItens((prev) => {
      const existe = prev.some((it) => it.id === servicoId);
      if (existe) return prev;
      return [...prev, { id: servicoId, qtd: 1 }];
    });
    const el = document.getElementById("calculadora");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // Totais da calculadora
  const resumoCalc = useMemo(() => {
    let subtotal = 0;
    let minutosTotal = 0;
    const itensDetalhados = calcItens.map((it) => {
      const srv = SERVICOS_RESOLVE.find((s) => s.id === it.id);
      const precoUnit = srv?.preco ?? 0;
      const valorTotal = precoUnit * it.qtd;
      subtotal += valorTotal;
      minutosTotal += 45 * it.qtd;
      return {
        ...it,
        titulo: srv?.titulo ?? "Serviço Selecionado",
        precoUnit,
        valorTotal,
      };
    });

    const taxaDeslocamento = bairroSelecionado.taxaDeslocamento;
    const descontoPix = Math.round(subtotal * 0.05); // 5% de desconto no Pix à vista
    const totalGeralPix = Math.max(0, subtotal - descontoPix + taxaDeslocamento);
    const totalGeralPadrao = subtotal + taxaDeslocamento;

    return {
      subtotal,
      taxaDeslocamento,
      descontoPix,
      totalGeralPix,
      totalGeralPadrao,
      minutosTotal,
      itensDetalhados,
    };
  }, [calcItens, bairroSelecionado]);

  // Modal Pix Checkout
  const abrirCheckoutPix = (srv: ServicoResolve) => {
    setModalPix(srv);
    setPixCopiado(false);
    setPixPago(false);
  };

  // Campos do formulário de agendamento rápido
  const [nomeCliente, setNomeCliente] = useState("");
  const [telefoneCliente, setTelefoneCliente] = useState("");
  const [tipoImovel, setTipoImovel] = useState("casa");
  const [enderecoImovel, setEnderecoImovel] = useState("");
  const [dataDesejada, setDataDesejada] = useState("");
  const [turnoDesejado, setTurnoDesejado] = useState("manha");
  const [observacoes, setObservacoes] = useState("");

  const servicosFiltrados = useMemo(() => {
    return SERVICOS_RESOLVE.filter((s) => {
      const atendeCategoria = categoriaAtiva === "todas" || s.categoria === categoriaAtiva;
      const atendeBusca =
        !busca ||
        s.titulo.toLowerCase().includes(busca.toLowerCase()) ||
        s.descricao.toLowerCase().includes(busca.toLowerCase()) ||
        s.categoriaNome.toLowerCase().includes(busca.toLowerCase());
      return atendeCategoria && atendeBusca;
    });
  }, [categoriaAtiva, busca]);

  const abrirAgendamento = (srv: ServicoResolve) => {
    setServicoSelecionado(srv);
    setModalAgendamento(true);
    setSucessoAgendamento(null);
  };

  const confirmarAgendamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeCliente || !telefoneCliente || !enderecoImovel) {
      alert("Por favor, preencha seu nome, WhatsApp e endereço em Tangará da Serra.");
      return;
    }

    const protocolo = `TGA-${Math.floor(100000 + Math.random() * 900000)}`;
    setSucessoAgendamento(protocolo);

    const msg = encodeURIComponent(
      `Olá! Acabei de solicitar o serviço "${servicoSelecionado?.titulo}" na Loja Resolve Casa Nova (Tangará da Serra).\n\n` +
        `📋 Protocolo: *${protocolo}*\n` +
        `👤 Nome: ${nomeCliente}\n` +
        `📱 WhatsApp: ${telefoneCliente}\n` +
        `🏘️ Bairro: ${bairroSelecionado.nome}\n` +
        `📍 Endereço: ${enderecoImovel}\n` +
        `🏠 Tipo de Imóvel: ${tipoImovel.toUpperCase()}\n` +
        `📅 Data: ${dataDesejada || "Imediato / O mais rápido possível"}\n` +
        `⏰ Turno: ${turnoDesejado === "manha" ? "Manhã (08h às 12h)" : turnoDesejado === "tarde" ? "Tarde (13h às 18h)" : "Emergencial / Imediato"}\n` +
        (observacoes ? `📝 Detalhes: ${observacoes}\n` : "") +
        `💰 Valor: R$ ${servicoSelecionado?.preco},00\n` +
        `⚡ Tempo estimado de chegada da equipe: ~${bairroSelecionado.tempoMedioMin} minutos.`,
    );

    setTimeout(() => {
      window.open(`https://wa.me/5565999883320?text=${msg}`, "_blank");
    }, 1200);
  };

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", fontFamily: "inherit", color: "#0f172a" }}>
      {/* Topo Oficial Grupo Casa Nova */}
      <div
        style={{
          background: "#091e3a",
          color: "#94a3b8",
          fontSize: "12px",
          padding: "8px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#38bdf8", fontWeight: 700 }}>
            <Building2 size={14} /> GRUPO CASA NOVA
          </span>
          <span>·</span>
          <span style={{ color: "#f8fafc", fontWeight: 600 }}>Tangará da Serra e Região · MT</span>
          <span>·</span>
          <span style={{ color: "#10b981", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
            ● {bairroSelecionado.tecnicosNaRegiao} Técnicos na Região ({bairroSelecionado.nome})
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <a
            href="tel:6533260000"
            style={{
              color: "#cbd5e1",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: 600,
            }}
          >
            <PhoneCall size={13} color="#38bdf8" /> (65) 3326-0000
          </a>
          <a
            href="https://wa.me/5565999883320"
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#38bdf8",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              fontWeight: 600,
            }}
          >
            <MessageCircle size={13} /> Plantão: (65) 99988-3320
          </a>
          <Link
            to="/plataforma/erp"
            style={{
              color: "#ffffff",
              background: "rgba(255,255,255,0.12)",
              padding: "3px 10px",
              borderRadius: "4px",
              textDecoration: "none",
              fontWeight: 600,
              fontSize: "11px",
            }}
          >
            Acesso ERP Backoffice →
          </Link>
        </div>
      </div>

      {/* PLANTÃO DE EMERGÊNCIA 24 HORAS TANGARÁ DA SERRA */}
      <div
        style={{
          background: "linear-gradient(90deg, #991b1b 0%, #b91c1c 50%, #dc2626 100%)",
          color: "#ffffff",
          padding: "10px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          boxShadow: "0 2px 8px rgba(185,28,28,0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", fontWeight: 700 }}>
          <span
            style={{
              background: "#ffffff",
              color: "#b91c1c",
              padding: "2px 8px",
              borderRadius: "4px",
              fontWeight: 900,
              fontSize: "11px",
              letterSpacing: "0.05em",
            }}
          >
            URGÊNCIA 24H TGA
          </span>
          <span>Cano Mestre Estourado SAMAE? Curto-Circuito após Temporal Energisa? Fechadura Travada?</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "12px", color: "#fecaca" }}>Chegada em até 25 minutos em Tangará</span>
          <a
            href={`https://wa.me/5565999883320?text=${encodeURIComponent(`EMERGÊNCIA 24H TANGARÁ DA SERRA: Preciso de atendimento imediato no bairro ${bairroSelecionado.nome}! Solicito plantonista urgente.`)}`}
            target="_blank"
            rel="noreferrer"
            style={{
              background: "#ffffff",
              color: "#991b1b",
              fontWeight: 900,
              fontSize: "12px",
              padding: "6px 14px",
              borderRadius: "6px",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.15)",
            }}
          >
            <AlertTriangle size={14} color="#dc2626" /> Acionar Plantão 24h Agora
          </a>
        </div>
      </div>

      {/* Header com Logomarca Oficial e Busca */}
      <header
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          position: "sticky",
          top: 0,
          zIndex: 40,
          boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "20px",
            flexWrap: "wrap",
          }}
        >
          {/* Logo e Nome Oficial */}
          <Link
            to="/loja-resolve"
            style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "14px" }}
          >
            <img
              src="/assets/logo-resolve.png"
              alt="Resolve Casa Nova - Reparos e Reformas Tangará da Serra"
              style={{
                height: "50px",
                width: "auto",
                objectFit: "contain",
                filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.08))",
              }}
            />
            <div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 900,
                  color: "#091e3a",
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                }}
              >
                Resolve Casa Nova
              </div>
              <div
                style={{
                  fontSize: "11px",
                  color: "#64748b",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                }}
              >
                Marido de Aluguel · Reformas · Tangará da Serra - MT
              </div>
            </div>
          </Link>

          {/* Barra de Busca de Serviços */}
          <div
            style={{
              flex: "1 1 340px",
              maxWidth: "520px",
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <Search size={18} color="#94a3b8" style={{ position: "absolute", left: "14px", pointerEvents: "none" }} />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="O que você precisa consertar em Tangará? Ex: poço, ar condicionado, telhado, calha, chuveiro, pintura..."
              style={{
                width: "100%",
                padding: "12px 16px 12px 42px",
                borderRadius: "10px",
                border: "1.5px solid #cbd5e1",
                fontSize: "14px",
                outline: "none",
                background: "#f8fafc",
                transition: "border-color 0.2s",
              }}
              onFocus={(e) => (e.target.style.borderColor = "#0284c7")}
              onBlur={(e) => (e.target.style.borderColor = "#cbd5e1")}
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca("")}
                style={{
                  position: "absolute",
                  right: "12px",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#94a3b8",
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* Botões de Ação Rápida */}
          <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
            <Link
              to="/resolve/tecnico"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f1f5f9",
                color: "#091e3a",
                padding: "9px 14px",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "12px",
                textDecoration: "none",
                border: "1px solid #cbd5e1",
              }}
            >
              <HardHat size={15} color="#f59e0b" /> App do Técnico (Campo)
            </Link>
            <a
              href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Gostaria de um orçamento da Resolve Casa Nova para o bairro ${bairroSelecionado.nome} em Tangará da Serra.`)}`}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "#25d366",
                color: "#ffffff",
                padding: "10px 18px",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
                boxShadow: "0 4px 12px rgba(37,211,102,0.25)",
              }}
            >
              <MessageCircle size={16} /> WhatsApp: (65) 99988-3320
            </a>
          </div>
        </div>
      </header>

      {/* Hero Banner Vibrante com Mascote 3D e Tangará da Serra */}
      <section
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
          color: "#ffffff",
          padding: "48px 24px 60px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div style={{ maxWidth: "1280px", margin: "0 auto", position: "relative", zIndex: 2 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "40px",
              alignItems: "center",
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "rgba(56, 189, 248, 0.2)",
                  border: "1px solid rgba(56, 189, 248, 0.4)",
                  padding: "5px 14px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#38bdf8",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: "16px",
                }}
              >
                <Sparkles size={14} /> Soluções Residenciais, Comerciais & Rurais em Tangará da Serra
              </div>
              <h1
                style={{
                  fontSize: "36px",
                  fontWeight: 900,
                  margin: "0 0 16px",
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                }}
              >
                Do poço artesiano ao ar condicionado: em Tangará da Serra, a Casa Nova Resolve.
              </h1>
              <p
                style={{
                  fontSize: "16px",
                  color: "#cbd5e1",
                  lineHeight: 1.6,
                  margin: "0 0 24px",
                }}
              >
                Serviço completo de marido de aluguel e reformas para{" "}
                <strong>casas, apartamentos, condomínios, lojas na Av. Brasil e chácaras</strong>. Especialistas em
                bombas de poço, calcário, poeira vermelha, ar split para 42°C, telhados anti-temporal, elétrica
                Energisa-MT e hidráulica SAMAE. Tabela de preços clara, nota fiscal e{" "}
                <strong>garantia de 90 dias</strong>.
              </p>

              {/* Destaques Regionais */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "12px",
                }}
              >
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "13px" }}>
                    <ShieldCheck size={16} color="#10b981" /> Garantia 90 Dias
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>
                    Certificado e nota fiscal em cada chamado.
                  </div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "13px" }}>
                    <Clock size={16} color="#38bdf8" /> Chegada em ~{bairroSelecionado.tempoMedioMin} min
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>
                    Tempo médio no bairro {bairroSelecionado.nome}.
                  </div>
                </div>
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "13px" }}>
                    <Zap size={16} color="#f59e0b" /> Padrão Energisa & SAMAE
                  </div>
                  <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "3px" }}>
                    Técnicos certificados NR-10 e NR-35.
                  </div>
                </div>
              </div>
            </div>

            {/* Card com Mascote 3D 'Resolve Bob' */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                background: "radial-gradient(circle, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.02) 70%)",
                borderRadius: "24px",
                padding: "24px",
                border: "1px solid rgba(255,255,255,0.15)",
                backdropFilter: "blur(8px)",
              }}
            >
              <img
                src="/assets/mascote-resolve.png"
                alt="Resolve Bob - Especialista em Manutenção Tangará da Serra"
                style={{
                  width: "100%",
                  maxWidth: "280px",
                  height: "auto",
                  objectFit: "contain",
                  filter: "drop-shadow(0 15px 30px rgba(0,0,0,0.4))",
                }}
              />
              <div
                style={{
                  marginTop: "12px",
                  background: "#ffffff",
                  color: "#091e3a",
                  padding: "8px 18px",
                  borderRadius: "20px",
                  fontWeight: 800,
                  fontSize: "13px",
                  boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Star size={16} color="#f59e0b" fill="#f59e0b" /> Olá! Eu sou o Bob, técnico da Casa Nova em TGA!
              </div>
              <div style={{ color: "#cbd5e1", fontSize: "12px", marginTop: "8px" }}>
                Equipe uniformizada, com ferramentas homologadas e identificação.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* SELETOR INTERATIVO DE BAIRROS DE TANGARÁ DA SERRA                         */}
      {/* ========================================================================= */}
      <section style={{ background: "#ffffff", borderBottom: "1px solid #e2e8f0", padding: "20px 24px" }}>
        <div style={{ maxWidth: "1280px", margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  background: "#e0f2fe",
                  color: "#0284c7",
                  padding: "8px",
                  borderRadius: "8px",
                  display: "flex",
                }}
              >
                <MapPin size={20} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#091e3a" }}>
                  Selecione seu Bairro em Tangará da Serra para estimativa precisa:
                </div>
                <div style={{ fontSize: 12, color: "#64748b" }}>
                  Atendimento com taxa zero de deslocamento na área urbana e tempo estimado em tempo real.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <select
                value={bairroSelecionadoId}
                onChange={(e) => setBairroSelecionadoId(e.target.value)}
                style={{
                  padding: "10px 16px",
                  borderRadius: "8px",
                  border: "2px solid #0284c7",
                  background: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#091e3a",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                {BAIRROS_TANGARA.map((b) => (
                  <option key={b.id} value={b.id}>
                    📍 {b.nome} ({b.zona}) · ~{b.tempoMedioMin} min{" "}
                    {b.taxaDeslocamento > 0 ? `· Taxa R$ ${b.taxaDeslocamento}` : "· Deslocamento GRÁTIS"}
                  </option>
                ))}
              </select>

              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 12,
                  color: "#166534",
                  fontWeight: 700,
                }}
              >
                <CheckCircle2 size={16} color="#16a34a" />
                Tempo de Chegada: ~{bairroSelecionado.tempoMedioMin} min ({bairroSelecionado.tecnicosNaRegiao} técnicos
                de plantão)
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* CALCULADORA INTELIGENTE DE ORÇAMENTO ONLINE TANGARÁ DA SERRA               */}
      {/* ========================================================================= */}
      <section
        style={{
          maxWidth: "1280px",
          margin: "32px auto 0",
          padding: "0 24px",
        }}
      >
        <div
          style={{
            background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
            color: "#ffffff",
            borderRadius: "16px",
            padding: "32px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.12)",
            border: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 16,
              marginBottom: 24,
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  background: "rgba(56,189,248,0.2)",
                  color: "#38bdf8",
                  padding: "4px 10px",
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                <Calculator size={13} /> Simulador Instantâneo de Serviços
              </div>
              <h2 style={{ fontSize: 24, fontWeight: 900, margin: 0, color: "#ffffff" }}>
                Calculadora de Orçamento Resolve Tangará da Serra
              </h2>
              <p style={{ fontSize: 13, color: "#94a3b8", margin: "4px 0 0" }}>
                Selecione os consertos e instalações que você precisa e veja o valor total na hora com desconto de 5% no
                Pix.
              </p>
            </div>

            {/* Tipo de Imóvel */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(
                [
                  { id: "casa", label: "Casa Térrea / Sobrado" },
                  { id: "apartamento", label: "Apartamento" },
                  { id: "comercio", label: "Loja Comercial (Av. Brasil)" },
                  { id: "rural", label: "Chácara / Fazenda" },
                ] as const
              ).map((tipo) => (
                <button
                  key={tipo.id}
                  type="button"
                  onClick={() => setCalcTipoImovel(tipo.id)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    border: calcTipoImovel === tipo.id ? "1.5px solid #38bdf8" : "1px solid rgba(255,255,255,0.15)",
                    background: calcTipoImovel === tipo.id ? "rgba(56,189,248,0.25)" : "rgba(255,255,255,0.05)",
                    color: calcTipoImovel === tipo.id ? "#38bdf8" : "#cbd5e1",
                    cursor: "pointer",
                  }}
                >
                  {tipo.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 24 }}>
            {/* Lista de Seleção de Serviços Rápidos */}
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: "#94a3b8",
                  textTransform: "uppercase",
                  marginBottom: 12,
                }}
              >
                1. Escolha ou adicione serviços à sua lista de reparos:
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: "320px",
                  overflowY: "auto",
                  paddingRight: 6,
                }}
              >
                {SERVICOS_RESOLVE.slice(0, 16).map((srv) => {
                  const selecionado = calcItens.some((it) => it.id === srv.id);
                  const item = calcItens.find((it) => it.id === srv.id);
                  return (
                    <div
                      key={srv.id}
                      style={{
                        background: selecionado ? "rgba(56,189,248,0.12)" : "rgba(255,255,255,0.04)",
                        border: selecionado ? "1px solid #38bdf8" : "1px solid rgba(255,255,255,0.08)",
                        borderRadius: "8px",
                        padding: "10px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <label
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          cursor: "pointer",
                          flex: 1,
                          fontSize: 13,
                          fontWeight: 600,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selecionado}
                          onChange={() => toggleCalcItem(srv.id)}
                          style={{ cursor: "pointer", width: 16, height: 16 }}
                        />
                        <span>{srv.titulo}</span>
                      </label>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: "#38bdf8", whiteSpace: "nowrap" }}>
                          R$ {srv.preco}
                        </span>
                        {selecionado && item && (
                          <div
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              background: "rgba(0,0,0,0.3)",
                              borderRadius: 6,
                              padding: "2px 6px",
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => alterarQtdCalc(srv.id, -1)}
                              style={{
                                background: "none",
                                border: "none",
                                color: "#ffffff",
                                fontWeight: 900,
                                cursor: "pointer",
                                width: 18,
                              }}
                            >
                              -
                            </button>
                            <span style={{ fontSize: 12, fontWeight: 700, minWidth: 16, textAlign: "center" }}>
                              {item.qtd}
                            </span>
                            <button
                              type="button"
                              onClick={() => alterarQtdCalc(srv.id, 1)}
                              style={{
                                background: "none",
                                border: "none",
                                color: "#ffffff",
                                fontWeight: 900,
                                cursor: "pointer",
                                width: 18,
                              }}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Painel de Resumo do Orçamento e Ação */}
            <div
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: "12px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#94a3b8",
                    textTransform: "uppercase",
                    marginBottom: 12,
                  }}
                >
                  2. Resumo da Proposta de Serviços ({bairroSelecionado.nome}):
                </div>
                {resumoCalc.itensDetalhados.length === 0 ? (
                  <div style={{ color: "#94a3b8", fontSize: 13, padding: "20px 0", textAlign: "center" }}>
                    Nenhum serviço selecionado. Marque os itens ao lado para simular.
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                    {resumoCalc.itensDetalhados.map((it) => (
                      <div key={it.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                        <span style={{ color: "#cbd5e1" }}>
                          {it.qtd}x {it.titulo}
                        </span>
                        <span style={{ fontWeight: 700, color: "#f8fafc" }}>R$ {it.valorTotal}</span>
                      </div>
                    ))}
                    <div
                      style={{
                        borderTop: "1px solid rgba(255,255,255,0.1)",
                        paddingTop: 10,
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "#94a3b8",
                      }}
                    >
                      <span>Subtotal Mão de Obra:</span>
                      <span>R$ {resumoCalc.subtotal}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}>
                      <span>Deslocamento ({bairroSelecionado.nome}):</span>
                      <span
                        style={{ color: resumoCalc.taxaDeslocamento === 0 ? "#10b981" : "#f8fafc", fontWeight: 700 }}
                      >
                        {resumoCalc.taxaDeslocamento === 0
                          ? "GRÁTIS (Zona Urbana TGA)"
                          : `R$ ${resumoCalc.taxaDeslocamento}`}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: 12,
                        color: "#10b981",
                        fontWeight: 700,
                      }}
                    >
                      <span>Desconto 5% no Pix à Vista:</span>
                      <span>- R$ {resumoCalc.descontoPix}</span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div
                  style={{
                    background: "rgba(16,185,129,0.15)",
                    border: "1px solid rgba(16,185,129,0.3)",
                    borderRadius: "10px",
                    padding: "14px",
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <div>
                      <div style={{ fontSize: 11, color: "#86efac", fontWeight: 700, textTransform: "uppercase" }}>
                        Valor Final com Desconto Pix:
                      </div>
                      <div style={{ fontSize: 26, fontWeight: 900, color: "#10b981" }}>
                        R$ {resumoCalc.totalGeralPix}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: "#94a3b8" }}>Cartão / Faturado:</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#cbd5e1" }}>
                        R$ {resumoCalc.totalGeralPadrao}
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 4 }}>
                    ⏱️ Estimativa de Execução: ~{Math.ceil(resumoCalc.minutosTotal / 60)}h · Garantia 90 dias com Nota
                    Fiscal
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <a
                    href={`https://wa.me/5565999883320?text=${encodeURIComponent(
                      `Olá! Simulei um orçamento na Loja Resolve Casa Nova para o bairro ${bairroSelecionado.nome} em Tangará da Serra:\n\n` +
                        resumoCalc.itensDetalhados
                          .map((it) => `• ${it.qtd}x ${it.titulo} - R$ ${it.valorTotal}`)
                          .join("\n") +
                        `\n\n📍 Bairro: ${bairroSelecionado.nome}\n` +
                        `🏠 Tipo de Imóvel: ${calcTipoImovel.toUpperCase()}\n` +
                        `💰 Total no Pix: R$ ${resumoCalc.totalGeralPix} (com 5% de desconto)\n` +
                        `Gostaria de agendar a visita da equipe técnica!`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      flex: 1,
                      textAlign: "center",
                      background: "#25d366",
                      color: "#ffffff",
                      padding: "12px",
                      borderRadius: "8px",
                      fontWeight: 800,
                      fontSize: "13px",
                      textDecoration: "none",
                      boxShadow: "0 4px 15px rgba(37,211,102,0.3)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <MessageCircle size={16} /> Contratar via WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      if (resumoCalc.itensDetalhados.length === 0) {
                        alert("Selecione ao menos um serviço para prosseguir ao Pix.");
                        return;
                      }
                      abrirCheckoutPix({
                        id: "calc-combo",
                        categoria: "diarias",
                        categoriaNome: "Orçamento Personalizado TGA",
                        titulo: `Pacote de Reparos (${resumoCalc.itensDetalhados.length} itens) - ${bairroSelecionado.nome}`,
                        descricao: resumoCalc.itensDetalhados.map((it) => `${it.qtd}x ${it.titulo}`).join(", "),
                        incluso: ["Mão de obra profissional", "Garantia 90 dias", "Nota fiscal emitida"],
                        tempoEstimado: `~${Math.ceil(resumoCalc.minutosTotal / 60)}h`,
                        preco: resumoCalc.totalGeralPix,
                        tipoPreco: "fixo",
                      });
                    }}
                    style={{
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      padding: "12px 18px",
                      borderRadius: "8px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Zap size={16} /> Pagar Entrada no Pix
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Navegação de Categorias de Serviços */}
      <section style={{ maxWidth: "1280px", margin: "32px auto 0", padding: "0 24px" }}>
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "flex",
            gap: "10px",
            overflowX: "auto",
            paddingBottom: "4px",
            scrollbarWidth: "none",
          }}
        >
          {CATEGORIAS.map((cat) => {
            const Icone = cat.icone;
            const ativa = categoriaAtiva === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaAtiva(cat.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 18px",
                  borderRadius: "30px",
                  border: ativa ? "2px solid #0284c7" : "1px solid #e2e8f0",
                  background: ativa ? "#0284c7" : "#ffffff",
                  color: ativa ? "#ffffff" : "#475569",
                  fontWeight: ativa ? 700 : 600,
                  fontSize: "13px",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s",
                  boxShadow: ativa ? "0 4px 12px rgba(2,132,199,0.25)" : "none",
                }}
              >
                <Icone size={16} />
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Grid de Serviços Disponíveis */}
      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "32px 24px 40px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "24px" }}>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#091e3a" }}>
              Catálogo de Serviços de Manutenção & Reparos Tangará da Serra
            </h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "14px" }}>
              Exibindo <strong>{servicosFiltrados.length}</strong> serviços homologados para atendimento no bairro{" "}
              {bairroSelecionado.nome}
            </p>
          </div>
          {categoriaAtiva !== "todas" && (
            <button
              type="button"
              onClick={() => setCategoriaAtiva("todas")}
              style={{
                background: "none",
                border: "none",
                color: "#0284c7",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Ver todas as categorias →
            </button>
          )}
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
            gap: "20px",
          }}
        >
          {servicosFiltrados.map((srv) => (
            <article
              key={srv.id}
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                border: srv.destaque ? "2px solid #0284c7" : "1px solid #e2e8f0",
                padding: "24px",
                boxShadow: srv.destaque ? "0 8px 24px rgba(2,132,199,0.12)" : "0 2px 8px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                position: "relative",
                transition: "transform 0.2s, box-shadow 0.2s",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "12px",
                  }}
                >
                  <span
                    style={{
                      background: "#f1f5f9",
                      color: "#0369a1",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                    }}
                  >
                    {srv.categoriaNome}
                  </span>
                  {srv.popular && (
                    <span
                      style={{
                        background: "#fef3c7",
                        color: "#b45309",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "4px 8px",
                        borderRadius: "6px",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Star size={12} fill="#b45309" /> Mais Pedido em TGA
                    </span>
                  )}
                </div>

                <h3
                  style={{
                    fontSize: "17px",
                    fontWeight: 800,
                    margin: "0 0 8px",
                    color: "#091e3a",
                    lineHeight: 1.3,
                  }}
                >
                  {srv.titulo}
                </h3>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#64748b",
                    margin: "0 0 16px",
                    lineHeight: 1.5,
                  }}
                >
                  {srv.descricao}
                </p>

                <div
                  style={{
                    background: "#f8fafc",
                    borderRadius: "8px",
                    padding: "12px",
                    marginBottom: "16px",
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      marginBottom: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CheckCircle2 size={13} color="#10b981" /> O que está incluso no atendimento:
                  </div>
                  <ul
                    style={{
                      margin: 0,
                      paddingLeft: "16px",
                      fontSize: "12px",
                      color: "#64748b",
                      lineHeight: 1.6,
                    }}
                  >
                    {srv.incluso.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    paddingTop: "14px",
                    borderTop: "1px solid #f1f5f9",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600 }}>
                      <Clock size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />
                      Estimativa: {srv.tempoEstimado}
                    </div>
                    <div style={{ fontSize: "24px", fontWeight: 900, color: "#091e3a", marginTop: "2px" }}>
                      {srv.tipoPreco === "a_partir" && (
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>a partir de </span>
                      )}
                      R$ {srv.preco}
                      {srv.tipoPreco === "m2" && (
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>/m²</span>
                      )}
                      {srv.tipoPreco === "diaria" && (
                        <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>/diária</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "#10b981", fontWeight: 700 }}>
                      ⚡ Desconto no Pix à vista
                    </span>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>Nota Fiscal Inclusa</span>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => abrirCheckoutPix(srv)}
                    style={{
                      background: "#10b981",
                      color: "#ffffff",
                      border: "none",
                      padding: "10px",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      boxShadow: "0 2px 8px rgba(16,185,129,0.2)",
                    }}
                  >
                    <Zap size={14} /> Pagar no Pix
                  </button>

                  <button
                    type="button"
                    onClick={() => abrirAgendamento(srv)}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      padding: "10px",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "12px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                    }}
                  >
                    Agendar Visita
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* TABELA COMPLETA DE PREÇOS TRANSPARENTES DE TANGARÁ DA SERRA */}
        <div style={{ marginTop: "64px" }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <span
              style={{
                background: "#e0f2fe",
                color: "#0369a1",
                fontSize: "12px",
                fontWeight: 800,
                padding: "4px 12px",
                borderRadius: "20px",
                textTransform: "uppercase",
              }}
            >
              Transparência Total Casa Nova
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, margin: "10px 0 6px", color: "#091e3a" }}>
              Tabela Oficial de Serviços e Preços · Tangará da Serra (MT)
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "680px", margin: "0 auto" }}>
              Sem surpresas na hora de pagar. Valores tabelados para mão de obra com garantia, emissão de NFS-e da
              Prefeitura de Tangará e peças com preço de atacado.
            </p>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 16px rgba(0,0,0,0.03)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div style={{ position: "relative", minWidth: "280px" }}>
                <Search
                  size={16}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#94a3b8",
                  }}
                />
                <input
                  type="text"
                  value={buscaTabela}
                  onChange={(e) => setBuscaTabela(e.target.value)}
                  placeholder="Filtrar serviço na tabela de Tangará..."
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    fontSize: 13,
                  }}
                />
              </div>
              <div style={{ fontSize: 13, color: "#64748b" }}>
                Exibindo{" "}
                <strong>
                  {
                    SERVICOS_RESOLVE.filter(
                      (s) => !buscaTabela || s.titulo.toLowerCase().includes(buscaTabela.toLowerCase()),
                    ).length
                  }
                </strong>{" "}
                serviços tabelados em Tangará da Serra
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "2px solid #e2e8f0",
                      textAlign: "left",
                      color: "#475569",
                    }}
                  >
                    <th style={{ padding: "12px 16px", fontWeight: 700 }}>Serviço / Reparo</th>
                    <th style={{ padding: "12px 16px", fontWeight: 700 }}>Categoria</th>
                    <th style={{ padding: "12px 16px", fontWeight: 700 }}>Tempo Médio</th>
                    <th style={{ padding: "12px 16px", fontWeight: 700 }}>Mão de Obra</th>
                    <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Ação Rápida</th>
                  </tr>
                </thead>
                <tbody>
                  {SERVICOS_RESOLVE.filter(
                    (s) => !buscaTabela || s.titulo.toLowerCase().includes(buscaTabela.toLowerCase()),
                  ).map((srv, idx) => (
                    <tr
                      key={srv.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: idx % 2 === 0 ? "#ffffff" : "#fcfcfd",
                      }}
                    >
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#091e3a" }}>{srv.titulo}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>{srv.descricao.slice(0, 85)}...</div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            background: "#f1f5f9",
                            color: "#0369a1",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          {srv.categoriaNome}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "#64748b" }}>{srv.tempoEstimado}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 800, color: "#091e3a" }}>
                        {srv.tipoPreco === "a_partir" && (
                          <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>a partir </span>
                        )}
                        R$ {srv.preco}
                        {srv.tipoPreco === "m2" && (
                          <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>/m²</span>
                        )}
                        {srv.tipoPreco === "diaria" && (
                          <span style={{ fontSize: 11, fontWeight: 500, color: "#64748b" }}>/diária</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => abrirCheckoutPix(srv)}
                            style={{
                              background: "#10b981",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: 6,
                              padding: "6px 12px",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Pagar Pix
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirAgendamento(srv)}
                            style={{
                              background: "#091e3a",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: 6,
                              padding: "6px 12px",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Agendar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* SEÇÃO: PLANOS DE MANUTENÇÃO PREVENTIVA RESIDENCIAL & COMERCIAL            */}
        {/* ========================================================================= */}
        <div style={{ marginTop: "64px" }}>
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span
              style={{
                background: "#fef3c7",
                color: "#b45309",
                fontSize: "12px",
                fontWeight: 800,
                padding: "4px 12px",
                borderRadius: "20px",
                textTransform: "uppercase",
              }}
            >
              Assinaturas de Tranquilidade em Tangará da Serra
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, margin: "10px 0 6px", color: "#091e3a" }}>
              Planos de Manutenção Preventiva Casa Nova
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Tenha um marido de aluguel e equipe técnica à disposição todo mês em Tangará para você nunca mais se
              preocupar com vazamentos, lâmpadas, ar condicionado ou telhados.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
            {/* Plano 1: Casa Tranquila */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                border: "1px solid #e2e8f0",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
                  Residencial Essencial TGA
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 900, margin: "6px 0 10px", color: "#091e3a" }}>
                  Casa Tranquila
                </h3>
                <div style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", marginBottom: "14px" }}>
                  R$ 149<span style={{ fontSize: "14px", color: "#64748b", fontWeight: 500 }}>/mês</span>
                </div>
                <ul
                  style={{
                    margin: "0 0 20px",
                    paddingLeft: "18px",
                    fontSize: "13px",
                    color: "#475569",
                    lineHeight: 1.6,
                  }}
                >
                  <li>
                    <strong>2 visitas preventivas</strong> ou corretivas no mês
                  </li>
                  <li>Troca ilimitada de lâmpadas, tomadas e torneiras</li>
                  <li>Limpeza semestral de caixa d'água e filtros de poço</li>
                  <li>Revisão de telhados antes da época de chuvas de MT</li>
                  <li>Atendimento preferencial no bairro {bairroSelecionado.nome}</li>
                </ul>
              </div>
              <a
                href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Quero assinar o Plano Casa Tranquila (R$ 149/mês) para minha residência no bairro ${bairroSelecionado.nome} em Tangará da Serra.`)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  textAlign: "center",
                  background: "#091e3a",
                  color: "#ffffff",
                  padding: "12px",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              >
                Contratar para Minha Casa
              </a>
            </div>

            {/* Plano 2: Condomínio em Dia */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                border: "2px solid #0284c7",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                position: "relative",
                boxShadow: "0 8px 24px rgba(2,132,199,0.12)",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: "-12px",
                  left: "50%",
                  transform: "translateX(-50%)",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "3px 12px",
                  borderRadius: "20px",
                  textTransform: "uppercase",
                }}
              >
                Mais Recomendado
              </span>
              <div>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
                  Predial & Condomínios TGA
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 900, margin: "6px 0 10px", color: "#091e3a" }}>
                  Condomínio em Dia
                </h3>
                <div style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", marginBottom: "14px" }}>
                  R$ 890<span style={{ fontSize: "14px", color: "#64748b", fontWeight: 500 }}>/mês</span>
                </div>
                <ul
                  style={{
                    margin: "0 0 20px",
                    paddingLeft: "18px",
                    fontSize: "13px",
                    color: "#475569",
                    lineHeight: 1.6,
                  }}
                >
                  <li>
                    <strong>Visitas semanais</strong> nas áreas comuns do condomínio
                  </li>
                  <li>Revisão contínua de bombas, caixas de água e portões</li>
                  <li>Limpeza de calhas e condutores antes de tempestades</li>
                  <li>Pequenos reparos de alvenaria e pintura corretiva</li>
                  <li>Plantão emergencial com chegada em até 20 minutos</li>
                  <li>Relatório técnico mensal para prestação de contas do síndico</li>
                </ul>
              </div>
              <a
                href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Quero uma vistoria técnica gratuita para o Plano Condomínio em Dia em Tangará da Serra.`)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  textAlign: "center",
                  background: "#0284c7",
                  color: "#ffffff",
                  padding: "12px",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              >
                Solicitar Vistoria Gratuita
              </a>
            </div>

            {/* Plano 3: Empresa & Loja 24h */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                border: "1px solid #e2e8f0",
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
                  Comércio & Av. Brasil
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 900, margin: "6px 0 10px", color: "#091e3a" }}>
                  Loja Sempre Nova
                </h3>
                <div style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", marginBottom: "14px" }}>
                  R$ 450<span style={{ fontSize: "14px", color: "#64748b", fontWeight: 500 }}>/mês</span>
                </div>
                <ul
                  style={{
                    margin: "0 0 20px",
                    paddingLeft: "18px",
                    fontSize: "13px",
                    color: "#475569",
                    lineHeight: 1.6,
                  }}
                >
                  <li>
                    <strong>4 atendimentos no mês</strong> em horário comercial ou noturno
                  </li>
                  <li>Manutenção de portas de vidro, molas de piso e vitrines</li>
                  <li>Iluminação de vitrine, refletores e quadros de força</li>
                  <li>Higienização periódica de aparelhos de ar-condicionado</li>
                  <li>Nota fiscal PJ com retenção e faturamento em 30 dias</li>
                </ul>
              </div>
              <a
                href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Quero contratar o Plano Loja Sempre Nova para minha empresa na Av. Brasil / Tangará da Serra.`)}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  textAlign: "center",
                  background: "#091e3a",
                  color: "#ffffff",
                  padding: "12px",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              >
                Contratar para Minha Empresa
              </a>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* DEPOIMENTOS DE CLIENTES REAIS DE TANGARÁ DA SERRA                         */}
        {/* ========================================================================= */}
        <div style={{ marginTop: "64px" }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <span
              style={{
                background: "#f0fdf4",
                color: "#166534",
                fontSize: "12px",
                fontWeight: 800,
                padding: "4px 12px",
                borderRadius: "20px",
                textTransform: "uppercase",
              }}
            >
              Avaliação 4.95 / 5 estrelas
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, margin: "10px 0 6px", color: "#091e3a" }}>
              O que dizem os clientes de Tangará da Serra
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Atendimento com pontualidade, nota fiscal e zero retrabalho em residências, consultórios e fazendas da
              região.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
            <div style={{ background: "#ffffff", padding: "24px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={`s-${s}`} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, margin: "0 0 16px" }}>
                "Após um temporal de vento com raios na Vila Alta, nosso disjuntor geral queimou e ficamos sem água. O
                técnico Lucas chegou em menos de 25 minutos, trocou o DPS, conferiu o aterramento e tudo voltou ao
                normal."
              </p>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#091e3a" }}>Marcos Alencar</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>Residência · Bairro Vila Alta, Tangará da Serra</div>
            </div>

            <div style={{ background: "#ffffff", padding: "24px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={`s-${s}`} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, margin: "0 0 16px" }}>
                "A água do nosso poço no Jardim Europa estava muito calcária, estragando as torneiras da clínica. A Casa
                Nova instalou o filtro central e regulou o pressurizador. O resultado foi imediato e o custo foi muito
                justo."
              </p>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#091e3a" }}>Dra. Camila Nogueira</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>Clínica Médica · Jardim Europa, Tangará da Serra</div>
            </div>

            <div style={{ background: "#ffffff", padding: "24px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 12 }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={`s-${s}`} size={16} fill="#f59e0b" color="#f59e0b" />
                ))}
              </div>
              <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.6, margin: "0 0 16px" }}>
                "Contratamos o plano para nossa loja na Av. Brasil. Eles fazem a manutenção da mola da porta de vidro,
                trocam lâmpadas da vitrine e limpam os 4 ares-condicionados. Não temos mais nenhuma dor de cabeça com
                manutenção."
              </p>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#091e3a" }}>Roberto Silveira</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Comércio Varejista · Av. Brasil (Centro), Tangará da Serra
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* SEÇÃO 3: DIAGNÓSTICO INTERATIVO POR CÔMODO               */}
        {/* ========================================================= */}
        <section
          id="diagnostico-comodos"
          style={{
            maxWidth: "1280px",
            margin: "0 auto 60px",
            padding: "0 20px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#f97316",
                background: "rgba(249,115,22,0.1)",
                padding: "6px 14px",
                borderRadius: "20px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Simulador Inteligente de Ambientes
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", margin: "12px 0 8px" }}>
              Qual cômodo da sua casa ou comércio precisa de conserto?
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "680px", margin: "0 auto" }}>
              Identifique rapidamente os problemas mais comuns na estrutura de Tangará da Serra e resolva com um clique.
            </p>
          </div>

          {/* Abas dos Cômodos */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "30px",
            }}
          >
            {Object.entries(DIAGNOSTICO_COMODOS).map(([chave, dados]) => {
              const ativo = comodoAtivo === chave;
              return (
                <button
                  key={chave}
                  type="button"
                  onClick={() => setComodoAtivo(chave)}
                  style={{
                    padding: "12px 20px",
                    borderRadius: "12px",
                    border: ativo ? "2px solid #f97316" : "1px solid #e2e8f0",
                    background: ativo ? "#fff7ed" : "#ffffff",
                    color: ativo ? "#c2410c" : "#334155",
                    fontWeight: ativo ? 800 : 600,
                    fontSize: "14px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    transition: "all 0.2s ease",
                    boxShadow: ativo ? "0 4px 12px rgba(249,115,22,0.15)" : "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <span>{dados.nome}</span>
                </button>
              );
            })}
          </div>

          {/* Card do Cômodo Ativo */}
          {DIAGNOSTICO_COMODOS[comodoAtivo] && (
            <div
              style={{
                background: "#ffffff",
                borderRadius: "16px",
                border: "1px solid #e2e8f0",
                padding: "32px",
                boxShadow: "0 10px 25px -5px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ marginBottom: "24px" }}>
                <h3 style={{ fontSize: "20px", fontWeight: 800, color: "#091e3a", margin: "0 0 6px" }}>
                  {DIAGNOSTICO_COMODOS[comodoAtivo].nome}
                </h3>
                <p style={{ color: "#64748b", fontSize: "14px", margin: 0 }}>
                  {DIAGNOSTICO_COMODOS[comodoAtivo].descricao}
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: "20px",
                }}
              >
                {DIAGNOSTICO_COMODOS[comodoAtivo].problemas.map((prob) => (
                  <div
                    key={prob.id}
                    style={{
                      border: "1px solid #f1f5f9",
                      borderRadius: "12px",
                      padding: "20px",
                      background: "#f8fafc",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          color: "#dc2626",
                          fontSize: 13,
                          fontWeight: 700,
                          marginBottom: 8,
                        }}
                      >
                        <AlertTriangle size={15} />
                        <span>Problema Típico</span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: "15px", color: "#0f172a", marginBottom: "8px" }}>
                        {prob.problema}
                      </div>
                      <div style={{ color: "#475569", fontSize: "13px", lineHeight: 1.5, marginBottom: "16px" }}>
                        {prob.solucao}
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase" }}>
                            A partir de
                          </span>
                          <div style={{ fontSize: "18px", fontWeight: 900, color: "#091e3a" }}>{reais(prob.preco)}</div>
                        </div>
                        <div
                          style={{ fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: 4 }}
                        >
                          <Clock size={13} />
                          <span>{prob.tempo}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => adicionarServicoPeloId(prob.servicoId)}
                        style={{
                          width: "100%",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "none",
                          background: "#091e3a",
                          color: "#ffffff",
                          fontSize: "13px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          transition: "all 0.2s",
                        }}
                      >
                        <Calculator size={14} />
                        <span>Adicionar ao Orçamento</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 4: PLANOS DE ASSINATURA RESOLVE CLUB TANGARÁ        */}
        {/* ========================================================= */}
        <section
          id="planos-resolve"
          style={{
            maxWidth: "1280px",
            margin: "0 auto 60px",
            padding: "0 20px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#0284c7",
                background: "rgba(2,132,199,0.1)",
                padding: "6px 14px",
                borderRadius: "20px",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Resolve Club · Manutenção Preventiva Recorrente
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", margin: "12px 0 8px" }}>
              Assinaturas de Manutenção para Casa, Comércio e Condomínio
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "680px", margin: "0 auto" }}>
              Economize até 40% ao ano, tenha visitas preventivas agendadas, atendimento de emergência sem taxa de
              visita e suporte VIP em Tangará da Serra.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "24px",
              alignItems: "stretch",
            }}
          >
            {PLANOS_RESOLVE.map((plano) => {
              const ehDestaque = plano.destaque;
              return (
                <div
                  key={plano.id}
                  style={{
                    background: ehDestaque ? "linear-gradient(180deg, #fffaf5 0%, #ffffff 100%)" : "#ffffff",
                    borderRadius: "16px",
                    border: ehDestaque ? "2px solid #f97316" : "1px solid #e2e8f0",
                    padding: "32px 24px",
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    boxShadow: ehDestaque ? "0 12px 30px rgba(249,115,22,0.18)" : "0 4px 12px rgba(0,0,0,0.05)",
                  }}
                >
                  {plano.destaqueTexto && (
                    <div
                      style={{
                        position: "absolute",
                        top: -12,
                        left: "50%",
                        transform: "translateX(-50%)",
                        background: ehDestaque ? "#f97316" : "#0284c7",
                        color: "#ffffff",
                        padding: "4px 16px",
                        borderRadius: "20px",
                        fontSize: "11px",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                      }}
                    >
                      {plano.destaqueTexto}
                    </div>
                  )}

                  <div>
                    <h3 style={{ fontSize: "22px", fontWeight: 900, color: "#091e3a", margin: "0 0 6px" }}>
                      {plano.nome}
                    </h3>
                    <p style={{ color: "#64748b", fontSize: "13px", margin: "0 0 20px", minHeight: "38px" }}>
                      {plano.subtitulo}
                    </p>

                    <div style={{ marginBottom: "20px", padding: "16px", background: "#f8fafc", borderRadius: "12px" }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                        <span style={{ fontSize: "14px", fontWeight: 700, color: "#64748b" }}>R$</span>
                        <span style={{ fontSize: "36px", fontWeight: 900, color: "#091e3a" }}>
                          {plano.precoMensal.toFixed(2).replace(".", ",")}
                        </span>
                        <span style={{ fontSize: "13px", color: "#64748b" }}>/mês</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 700, marginTop: "4px" }}>
                        Ou {reais(plano.precoAnual)}/ano (Ganhe 2 meses grátis)
                      </div>
                    </div>

                    <div style={{ marginBottom: "20px" }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 800,
                          color: "#475569",
                          textTransform: "uppercase",
                          marginBottom: "12px",
                        }}
                      >
                        O que está incluso:
                      </div>
                      <ul
                        style={{
                          listStyle: "none",
                          padding: 0,
                          margin: 0,
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        {plano.beneficios.map((ben) => (
                          <li
                            key={ben}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: "10px",
                              fontSize: "13px",
                              color: "#334155",
                              lineHeight: 1.4,
                            }}
                          >
                            <CheckCircle2 size={16} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{ben}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "20px" }}>
                    <div
                      style={{
                        fontSize: "12px",
                        color: "#64748b",
                        marginBottom: 12,
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Clock size={14} color="#0284c7" />
                      <span>{plano.sla}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setPlanoModal(plano);
                        setPlanoSucesso(null);
                      }}
                      style={{
                        width: "100%",
                        padding: "14px",
                        borderRadius: "10px",
                        border: "none",
                        background: ehDestaque ? "#f97316" : "#091e3a",
                        color: "#ffffff",
                        fontSize: "14px",
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        transition: "all 0.2s",
                        boxShadow: ehDestaque ? "0 6px 16px rgba(249,115,22,0.3)" : "none",
                      }}
                    >
                      <ShieldCheck size={16} />
                      <span>Quero Assinar o {plano.nome}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 5: RASTREAMENTO EM TEMPO REAL ("ONDE ESTÁ O BOB?") */}
        {/* ========================================================= */}
        <section
          id="rastreamento-gps"
          style={{
            maxWidth: "1280px",
            margin: "0 auto 60px",
            padding: "0 20px",
          }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #091e3a 0%, #1e293b 100%)",
              borderRadius: "20px",
              padding: "40px",
              color: "#ffffff",
              boxShadow: "0 15px 35px rgba(9,30,58,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 20,
                marginBottom: 30,
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#38bdf8",
                    background: "rgba(56,189,248,0.15)",
                    padding: "4px 12px",
                    borderRadius: "20px",
                    textTransform: "uppercase",
                  }}
                >
                  Radar Tangará da Serra
                </span>
                <h2 style={{ fontSize: "26px", fontWeight: 900, margin: "8px 0 4px" }}>
                  Onde está meu técnico? (Rastreamento ao Vivo)
                </h2>
                <p style={{ color: "#94a3b8", fontSize: "14px", margin: 0 }}>
                  Acompanhe em tempo real o deslocamento da viatura oficial e o status da sua ordem de serviço.
                </p>
              </div>

              {/* Botões de Protocolos Rápidos para Testar */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: "12px", color: "#cbd5e1" }}>Exemplos em rota:</span>
                {Object.keys(RASTREIOS_EXEMPLO).map((proto) => (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => setProtocoloBusca(proto)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: protocoloBusca === proto ? "2px solid #38bdf8" : "1px solid rgba(255,255,255,0.2)",
                      background: protocoloBusca === proto ? "rgba(56,189,248,0.2)" : "rgba(255,255,255,0.05)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {proto}
                  </button>
                ))}
              </div>
            </div>

            {/* Input de Protocolo */}
            <div style={{ display: "flex", gap: 10, maxWidth: "500px", marginBottom: 30 }}>
              <input
                type="text"
                value={protocoloBusca}
                onChange={(e) => setProtocoloBusca(e.target.value.toUpperCase())}
                placeholder="Digite o código da OS (Ex: RES-2026-101)"
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "rgba(255,255,255,0.08)",
                  color: "#ffffff",
                  fontSize: "14px",
                  outline: "none",
                }}
              />
            </div>

            {/* Cartão de Detalhes do Chamado */}
            {RASTREIOS_EXEMPLO[protocoloBusca] ? (
              (() => {
                const r = RASTREIOS_EXEMPLO[protocoloBusca]!;
                return (
                  <div
                    style={{
                      background: "rgba(255,255,255,0.05)",
                      borderRadius: "16px",
                      border: "1px solid rgba(255,255,255,0.1)",
                      padding: "24px",
                    }}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: 20,
                        marginBottom: 24,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>Protocolo & Cliente</div>
                        <div style={{ fontSize: "18px", fontWeight: 800, color: "#38bdf8", marginTop: 2 }}>
                          {r.protocolo} · {r.cliente}
                        </div>
                        <div style={{ fontSize: "13px", color: "#cbd5e1", marginTop: 4 }}>
                          📍 {r.bairro}, {r.cidade}
                        </div>
                        <div style={{ fontSize: "12px", color: "#f97316", marginTop: 6, fontWeight: 700 }}>
                          Serviço: {r.servicos}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>Técnico Especialista em Campo</div>
                        <div style={{ fontSize: "16px", fontWeight: 800, color: "#ffffff", marginTop: 2 }}>
                          👷‍♂️ {r.tecnicoNome}
                        </div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>{r.tecnicoCargo}</div>
                        <div style={{ fontSize: "12px", color: "#38bdf8", marginTop: 4 }}>🚗 {r.veiculo}</div>
                      </div>

                      <div>
                        <div style={{ fontSize: "12px", color: "#94a3b8" }}>Previsão & Telemetria</div>
                        <div style={{ fontSize: "16px", fontWeight: 800, color: "#22c55e", marginTop: 2 }}>
                          ⏱️ {r.previsaoChegada}
                        </div>
                        <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: 4 }}>🏁 {r.previsaoTermino}</div>
                        <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: 6 }}>📡 {r.checkinGps}</div>
                      </div>
                    </div>

                    {/* Timeline de 5 Etapas */}
                    <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 20 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 800,
                          color: "#94a3b8",
                          textTransform: "uppercase",
                          marginBottom: 16,
                        }}
                      >
                        Linha do Tempo da Operação:
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                          gap: 12,
                        }}
                      >
                        {[
                          { passo: 1, titulo: "Agendado", desc: "Triagem no sistema" },
                          { passo: 2, titulo: "Almoxarifado", desc: "Peças separadas" },
                          { passo: 3, titulo: "Em Deslocamento", desc: "Viatura em rota" },
                          { passo: 4, titulo: "Em Execução", desc: "Atendimento no local" },
                          { passo: 5, titulo: "Concluído", desc: "Laudo & Garantia 90d" },
                        ].map((etapa) => {
                          const completado = r.etapaNumero >= etapa.passo;
                          const atual = r.etapaNumero === etapa.passo;
                          return (
                            <div
                              key={etapa.passo}
                              style={{
                                background: atual
                                  ? "rgba(56,189,248,0.2)"
                                  : completado
                                    ? "rgba(34,197,94,0.15)"
                                    : "rgba(255,255,255,0.03)",
                                border: atual
                                  ? "1px solid #38bdf8"
                                  : completado
                                    ? "1px solid rgba(34,197,94,0.4)"
                                    : "1px solid rgba(255,255,255,0.06)",
                                borderRadius: "10px",
                                padding: "12px",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                                {completado ? (
                                  <CheckCircle2 size={16} color="#22c55e" />
                                ) : (
                                  <Clock size={16} color="#64748b" />
                                )}
                                <span
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: 800,
                                    color: atual ? "#38bdf8" : completado ? "#22c55e" : "#94a3b8",
                                  }}
                                >
                                  {etapa.passo}. {etapa.titulo}
                                </span>
                              </div>
                              <div style={{ fontSize: "11px", color: "#94a3b8" }}>{etapa.desc}</div>
                            </div>
                          );
                        })}
                      </div>

                      <div style={{ display: "flex", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
                        <a
                          href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Gostaria de falar sobre o andamento da minha OS ${r.protocolo} com o técnico ${r.tecnicoNome}.`)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            padding: "10px 18px",
                            borderRadius: "8px",
                            background: "#22c55e",
                            color: "#ffffff",
                            textDecoration: "none",
                            fontWeight: 800,
                            fontSize: "13px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <MessageCircle size={16} />
                          <span>Falar com a Central / Técnico no WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })()
            ) : (
              <div
                style={{
                  padding: "20px",
                  background: "rgba(255,255,255,0.05)",
                  borderRadius: "12px",
                  color: "#cbd5e1",
                  fontSize: "14px",
                }}
              >
                Nenhum chamado encontrado com o código "{protocoloBusca}". Teste clicar em um dos códigos acima (Ex:{" "}
                <strong>RES-2026-101</strong>).
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 6: PERGUNTAS FREQUENTES & GARANTIA TANGARÁ          */}
        {/* ========================================================= */}
        <section
          id="garantia-faq"
          style={{
            maxWidth: "1280px",
            margin: "0 auto 60px",
            padding: "0 20px",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#16a34a",
                background: "rgba(22,163,74,0.1)",
                padding: "6px 14px",
                borderRadius: "20px",
                textTransform: "uppercase",
              }}
            >
              Garantia Formal & Transparência
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#091e3a", margin: "12px 0 8px" }}>
              Perguntas Frequentes sobre a Resolve Casa Nova
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "680px", margin: "0 auto" }}>
              Tudo o que você precisa saber sobre prazos, faturamento com NFS-e, segurança da equipe e atendimento em
              Tangará da Serra.
            </p>
          </div>

          <div style={{ maxWidth: "860px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "12px" }}>
            {FAQS_TANGARA.map((faq, idx) => {
              const aberto = faqAberto === idx;
              return (
                <div
                  key={faq.pergunta}
                  style={{
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: aberto ? "1px solid #f97316" : "1px solid #e2e8f0",
                    overflow: "hidden",
                    transition: "all 0.2s ease",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setFaqAberto(aberto ? null : idx)}
                    style={{
                      width: "100%",
                      padding: "18px 24px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 12,
                      background: aberto ? "#fffaf5" : "#ffffff",
                      border: "none",
                      textAlign: "left",
                      cursor: "pointer",
                      fontWeight: 800,
                      fontSize: "15px",
                      color: aberto ? "#c2410c" : "#0f172a",
                    }}
                  >
                    <span>{faq.pergunta}</span>
                    {aberto ? <ChevronUp size={20} color="#f97316" /> : <ChevronDown size={20} color="#64748b" />}
                  </button>

                  {aberto && (
                    <div
                      style={{
                        padding: "0 24px 20px",
                        background: "#fffaf5",
                        color: "#475569",
                        fontSize: "14px",
                        lineHeight: 1.6,
                        borderTop: "1px solid #fed7aa",
                      }}
                    >
                      <p style={{ margin: "14px 0 0" }}>{faq.resposta}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* MODAL DE CHECKOUT PIX INSTANTÂNEO COM QR CODE */}
      {modalPix && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <button
            type="button"
            aria-label="Fechar modal Pix"
            onClick={() => setModalPix(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(9, 30, 58, 0.75)",
              border: "none",
              cursor: "pointer",
            }}
          />
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: "relative",
              zIndex: 1,
              background: "#ffffff",
              borderRadius: "16px",
              padding: "28px",
              maxWidth: "460px",
              width: "100%",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
              textAlign: "center",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "4px 8px",
                  borderRadius: 6,
                  textTransform: "uppercase",
                }}
              >
                Pix Bacen Instantâneo
              </span>
              <button
                type="button"
                onClick={() => setModalPix(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8" }}
              >
                <X size={20} />
              </button>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 900, color: "#091e3a", margin: "0 0 6px" }}>{modalPix.titulo}</h3>
            <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 16px" }}>
              Atendimento em Tangará da Serra · Garantia de 90 dias com Nota Fiscal
            </p>

            <div
              style={{
                background: "#f8fafc",
                borderRadius: 12,
                padding: "16px",
                border: "1px solid #e2e8f0",
                marginBottom: 20,
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>Valor total a pagar:</div>
              <div style={{ fontSize: 32, fontWeight: 900, color: "#10b981", margin: "4px 0" }}>
                R$ {modalPix.preco},00
              </div>
              <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700 }}>
                ✓ Chave Pix Registrada: financeiro@casanova.com.br (Banco do Brasil S.A.)
              </div>
            </div>

            {!pixPago ? (
              <div>
                {/* QR Code Pix */}
                <div
                  style={{
                    display: "inline-block",
                    padding: 12,
                    background: "#ffffff",
                    border: "2px dashed #10b981",
                    borderRadius: 12,
                    marginBottom: 16,
                  }}
                >
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(`00020126580014br.gov.bcb.pix0136financeiro@casanova.com.br520400005303986540${modalPix.preco}.005802BR5917RESOLVE CASANOVA6016TANGARA DA SERRA62070503***6304`)}`}
                    alt="QR Code Pix Bacen"
                    style={{ width: 180, height: 180, display: "block" }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText("financeiro@casanova.com.br");
                      setPixCopiado(true);
                      setTimeout(() => setPixCopiado(false), 3000);
                    }}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: pixCopiado ? "#ecfdf5" : "#f1f5f9",
                      color: pixCopiado ? "#047857" : "#334155",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    {pixCopiado ? (
                      <>
                        <CheckCircle2 size={15} color="#10b981" /> Chave Pix Copiada com Sucesso!
                      </>
                    ) : (
                      "Copiar Chave Pix: financeiro@casanova.com.br"
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPixPago(true)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: 8,
                    border: "none",
                    background: "#10b981",
                    color: "#ffffff",
                    fontSize: 14,
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 4px 15px rgba(16,185,129,0.3)",
                  }}
                >
                  Confirmar Pagamento e Emitir Recibo
                </button>
              </div>
            ) : (
              <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: 12, padding: "20px" }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
                <h4 style={{ fontSize: 16, fontWeight: 800, color: "#166534", margin: "0 0 6px" }}>
                  Pagamento Confirmado no Pix Bacen!
                </h4>
                <p style={{ fontSize: 13, color: "#15803d", margin: "0 0 16px" }}>
                  Sua Ordem de Serviço foi gerada. Nossa central em Tangará da Serra e o técnico de plantão no bairro{" "}
                  {bairroSelecionado.nome} foram notificados para atendimento prioritário.
                </p>
                <a
                  href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Acabei de pagar o Pix de R$ ${modalPix.preco} para o serviço: ${modalPix.titulo} no bairro ${bairroSelecionado.nome} em Tangará da Serra. Gostaria de agendar o horário!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-block",
                    width: "100%",
                    padding: "12px",
                    borderRadius: 8,
                    background: "#25d366",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: 13,
                    textDecoration: "none",
                  }}
                >
                  Abrir WhatsApp para Agendar Horário →
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal de Agendamento Online Rápido */}
      {modalAgendamento && servicoSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "540px",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "#0284c7",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  Agendamento Tangará da Serra
                </span>
                <h3 style={{ margin: "2px 0 0", fontSize: "18px", fontWeight: 800, color: "#091e3a" }}>
                  {servicoSelecionado.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAgendamento(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: "#64748b",
                }}
              >
                <X size={16} />
              </button>
            </div>

            {sucessoAgendamento ? (
              <div style={{ padding: "32px 24px", textAlign: "center" }}>
                <div
                  style={{
                    width: "56px",
                    height: "56px",
                    borderRadius: "50%",
                    background: "#ecfdf5",
                    color: "#10b981",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                  }}
                >
                  <CheckCircle2 size={32} />
                </div>
                <h4 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 8px", color: "#091e3a" }}>
                  Solicitação Registrada com Sucesso!
                </h4>
                <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 16px" }}>
                  Protocolo de Atendimento: <strong>{sucessoAgendamento}</strong>
                </p>
                <p style={{ color: "#475569", fontSize: "13px", lineHeight: 1.5, margin: "0 0 24px" }}>
                  Redirecionando para o canal oficial de atendimento via WhatsApp para confirmação do horário com a
                  nossa central em Tangará da Serra...
                </p>
                <button
                  type="button"
                  onClick={() => setModalAgendamento(false)}
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 24px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar Janela
                </button>
              </div>
            ) : (
              <form onSubmit={confirmarAgendamento} style={{ padding: "24px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#334155",
                        marginBottom: "4px",
                      }}
                    >
                      Seu Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeCliente}
                      onChange={(e) => setNomeCliente(e.target.value)}
                      placeholder="Ex: João da Silva"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        WhatsApp para Contato *
                      </label>
                      <input
                        type="tel"
                        required
                        value={telefoneCliente}
                        onChange={(e) => setTelefoneCliente(e.target.value)}
                        placeholder="(65) 99999-9999"
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "14px",
                          outline: "none",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        Tipo de Imóvel *
                      </label>
                      <select
                        value={tipoImovel}
                        onChange={(e) => setTipoImovel(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "14px",
                          outline: "none",
                          background: "#ffffff",
                        }}
                      >
                        <option value="casa">Casa Residencial</option>
                        <option value="apartamento">Apartamento</option>
                        <option value="comercial">Loja Comercial / Escritório</option>
                        <option value="condominio">Condomínio</option>
                        <option value="rural">Chácara / Fazenda</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#334155",
                        marginBottom: "4px",
                      }}
                    >
                      Bairro e Endereço em Tangará da Serra *
                    </label>
                    <input
                      type="text"
                      required
                      value={enderecoImovel}
                      onChange={(e) => setEnderecoImovel(e.target.value)}
                      placeholder={`Ex: Rua 26, nº 450 - ${bairroSelecionado.nome}`}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        Data de Preferência
                      </label>
                      <input
                        type="date"
                        value={dataDesejada}
                        onChange={(e) => setDataDesejada(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "14px",
                          outline: "none",
                          background: "#ffffff",
                        }}
                      />
                    </div>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: "4px",
                        }}
                      >
                        Turno Desejado
                      </label>
                      <select
                        value={turnoDesejado}
                        onChange={(e) => setTurnoDesejado(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "14px",
                          outline: "none",
                          background: "#ffffff",
                        }}
                      >
                        <option value="manha">Manhã (08h às 12h)</option>
                        <option value="tarde">Tarde (13h às 18h)</option>
                        <option value="urgente">Urgência / Imediato</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#334155",
                        marginBottom: "4px",
                      }}
                    >
                      Observações ou detalhes do defeito:
                    </label>
                    <textarea
                      rows={3}
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      placeholder="Ex: Torneira da cozinha vazando muito, trazer fita veda rosca..."
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                        resize: "vertical",
                      }}
                    />
                  </div>

                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "8px",
                      padding: "12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "11px", color: "#166534", fontWeight: 700, textTransform: "uppercase" }}>
                        Valor Estimado (Mão de Obra):
                      </div>
                      <div style={{ fontSize: "20px", fontWeight: 900, color: "#15803d" }}>
                        R$ {servicoSelecionado.preco},00
                      </div>
                    </div>
                    <div style={{ textAlign: "right", fontSize: "11px", color: "#166534" }}>
                      <div>✓ Garantia 90 dias</div>
                      <div>✓ Técnico de Tangará da Serra</div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    style={{
                      background: "#25d366",
                      color: "#ffffff",
                      border: "none",
                      padding: "14px",
                      borderRadius: "8px",
                      fontWeight: 800,
                      fontSize: "15px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      boxShadow: "0 4px 14px rgba(37,211,102,0.3)",
                      marginTop: "4px",
                    }}
                  >
                    <MessageCircle size={18} /> Confirmar e Enviar para WhatsApp
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Rodapé Oficial da Resolve Casa Nova Tangará da Serra */}
      <footer style={{ background: "#091e3a", color: "#ffffff", padding: "48px 24px 24px", marginTop: "80px" }}>
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "36px",
            marginBottom: "36px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
              <img
                src="/assets/logo-resolve.png"
                alt="Logo Resolve Casa Nova"
                style={{ height: "42px", width: "auto" }}
              />
              <span style={{ fontWeight: 900, fontSize: "18px" }}>Resolve Casa Nova</span>
            </div>
            <p style={{ color: "#94a3b8", fontSize: "13px", lineHeight: 1.6, margin: 0 }}>
              Unidade oficial de manutenções, reformas e marido de aluguel do Grupo Casa Nova. Atendimento de alta
              confiabilidade em Tangará da Serra e região do Médio-Norte de Mato Grosso.
            </p>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: "15px", marginBottom: "12px" }}>Atendimento Tangará da Serra</div>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📍 Base Operacional: Av. Brasil, 450-W, Centro, Tangará da Serra - MT, CEP 78300-000
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📞 Central Telefônica: (65) 3326-0000
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📱 WhatsApp Plantão: (65) 99988-3320
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: 0 }}>
              ⏰ Segunda a Sábado das 07h às 19h (Plantão Noturno & Domingo 24h)
            </p>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: "15px", marginBottom: "12px" }}>Ecossistema Casa Nova</div>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                fontSize: "13px",
                color: "#94a3b8",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              <li>
                <Link to="/plataforma" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → Plataforma Casa Nova Imóveis
                </Link>
              </li>
              <li>
                <Link to="/plataforma/erp" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → Kytto ERP 360 Backoffice
                </Link>
              </li>
              <li>
                <Link to="/resolve/tecnico" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → App do Técnico em Campo (Mobilidade)
                </Link>
              </li>
              <li>
                <Link to="/plataforma/construtora" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → Construtora Casa Nova
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            paddingTop: "20px",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            fontSize: "12px",
            color: "#64748b",
          }}
        >
          <div>© 2026 Resolve Casa Nova · Todos os direitos reservados. Tangará da Serra - MT.</div>
          <div>Desenvolvido com Kytto Enterprise Sovereign ERP</div>
        </div>
      </footer>

      {/* MODAL DE ADESÃO AO PLANO RESOLVE CLUB */}
      {planoModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
            background: "rgba(9, 30, 58, 0.75)",
            backdropFilter: "blur(6px)",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "20px",
              maxWidth: "540px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              padding: "32px",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setPlanoModal(null)}
              style={{
                position: "absolute",
                top: 18,
                right: 18,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
              }}
            >
              <X size={24} />
            </button>

            {!planoSucesso ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                  <ShieldCheck size={28} color="#f97316" />
                  <h3 style={{ margin: 0, fontSize: "22px", fontWeight: 900, color: "#091e3a" }}>
                    Assinar {planoModal.nome}
                  </h3>
                </div>

                <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 20px" }}>{planoModal.subtitulo}</p>

                {/* Seleção Mensal ou Anual */}
                <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                  <button
                    type="button"
                    onClick={() => setPeriodicidadePlano("mensal")}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "10px",
                      border: periodicidadePlano === "mensal" ? "2px solid #f97316" : "1px solid #e2e8f0",
                      background: periodicidadePlano === "mensal" ? "#fff7ed" : "#f8fafc",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "12px", color: "#64748b" }}>Cobrança Mensal</div>
                    <div style={{ fontSize: "18px", fontWeight: 900, color: "#091e3a" }}>
                      R$ {planoModal.precoMensal.toFixed(2).replace(".", ",")}/mês
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPeriodicidadePlano("anual")}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "10px",
                      border: periodicidadePlano === "anual" ? "2px solid #16a34a" : "1px solid #e2e8f0",
                      background: periodicidadePlano === "anual" ? "#f0fdf4" : "#f8fafc",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "11px", color: "#16a34a", fontWeight: 800 }}>ECONOMIZE 2 MESES</div>
                    <div style={{ fontSize: "18px", fontWeight: 900, color: "#091e3a" }}>
                      {reais(planoModal.precoAnual)}/ano
                    </div>
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!nomeAssinante || !whatsappAssinante || !enderecoAssinante) {
                      alert("Por favor, preencha todos os campos para emissão do contrato.");
                      return;
                    }
                    const numContrato = `CLUB-${Math.floor(100000 + Math.random() * 900000)}`;
                    setPlanoSucesso(numContrato);
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: 14 }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Seu Nome Completo ou Razão Social
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeAssinante}
                      onChange={(e) => setNomeAssinante(e.target.value)}
                      placeholder="Ex: João da Silva ou Clínica Santa Clara"
                      style={{
                        width: "100%",
                        padding: "12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      WhatsApp para Atendimento Prioritário
                    </label>
                    <input
                      type="tel"
                      required
                      value={whatsappAssinante}
                      onChange={(e) => setWhatsappAssinante(e.target.value)}
                      placeholder="(65) 99999-9999"
                      style={{
                        width: "100%",
                        padding: "12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Endereço do Imóvel em Tangará da Serra (Bairro e Rua)
                    </label>
                    <input
                      type="text"
                      required
                      value={enderecoAssinante}
                      onChange={(e) => setEnderecoAssinante(e.target.value)}
                      placeholder="Ex: Rua Sebastião Barreto, 412 - Jardim Europa"
                      style={{
                        width: "100%",
                        padding: "12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        outline: "none",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      marginTop: 10,
                      width: "100%",
                      padding: "14px",
                      borderRadius: "10px",
                      border: "none",
                      background: "#f97316",
                      color: "#ffffff",
                      fontSize: "15px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>Confirmar Assinatura do Resolve Club</span>
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={54} color="#16a34a" style={{ margin: "0 auto 16px" }} />
                <h3 style={{ fontSize: "22px", fontWeight: 900, color: "#091e3a", margin: "0 0 8px" }}>
                  Assinatura Confirmada!
                </h3>
                <p style={{ color: "#64748b", fontSize: "14px", margin: "0 0 16px" }}>
                  Seu contrato <strong>{planoSucesso}</strong> do plano <strong>{planoModal.nome}</strong> foi ativado.
                  Nossa central de Tangará da Serra entrará em contato para agendar sua primeira visita preventiva.
                </p>

                <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", marginBottom: "20px" }}>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>Chave Pix para Ativação:</div>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "#091e3a", marginTop: 4 }}>
                    resolve@kytto.com.br
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPlanoModal(null)}
                  style={{
                    padding: "12px 24px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#091e3a",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar Janela
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
