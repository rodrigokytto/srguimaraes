function _reais(valor: number): string {
  return `R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

import {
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
  MessageCircle,
  Paintbrush,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  SunMedium,
  Trash2,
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
  const [_periodicidadePlano, _setPeriodicidadePlano] = useState<"mensal" | "anual">("mensal");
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
  const [_buscaTabela, _setBuscaTabela] = useState("");

  // Bairro selecionado em Tangará da Serra
  const [bairroSelecionadoId, setBairroSelecionadoId] = useState<string>("centro");
  const bairroSelecionado = BAIRROS_TANGARA.find((b) => b.id === bairroSelecionadoId) || BAIRROS_TANGARA[0]!;

  // Calculadora Inteligente de Orçamentos TGA
  const [_calcTipoImovel, _setCalcTipoImovel] = useState<"casa" | "apartamento" | "comercio" | "rural">("casa");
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
  const [tipoImovel, _setTipoImovel] = useState("casa");
  const [enderecoImovel, setEnderecoImovel] = useState("");
  const [dataDesejada, setDataDesejada] = useState("");
  const [turnoDesejado, setTurnoDesejado] = useState("manha");
  const [observacoes, _setObservacoes] = useState("");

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

  // Estado do Drawer/Modal da Sacola de Orçamento
  const [modalSacolaAberta, setModalSacolaAberta] = useState(false);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f8fafc",
        color: "#0f172a",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <style>{`
        .resolve-nav { display: flex; align-items: center; gap: 24px; font-size: 14px; font-weight: 600; }
        .resolve-hero-grid { display: grid; grid-template-columns: 1.2fr 0.8fr; gap: 40px; align-items: center; }
        @media (max-width: 900px) {
          .resolve-nav { display: none !important; }
          .resolve-bairro-top { display: none !important; }
          .resolve-hero-grid { grid-template-columns: 1fr !important; gap: 24px !important; }
          .resolve-whatsapp-text { display: none !important; }
        }
        @media (max-width: 600px) {
          .resolve-h1 { font-size: 28px !important; }
        }
      `}</style>
      {/* 1. TOPO DISCRETO & MINIMALISTA */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          background: "rgba(255, 255, 255, 0.95)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 20px",
            height: "72px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          {/* Logo e Tagline */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <Link to="/loja-resolve" style={{ display: "flex", alignItems: "center", textDecoration: "none" }}>
              <img
                src="/assets/logo-resolve.png"
                alt="Resolve Casa Nova"
                style={{ height: "46px", objectFit: "contain" }}
              />
            </Link>
            <div style={{ display: "none", flexDirection: "column" }} className="sm-flex">
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#f97316",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Tangará da Serra · MT
              </span>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Marido de Aluguel & Reformas</span>
            </div>
          </div>

          {/* Links Centrais de Navegação Rápida */}
          <nav className="resolve-nav">
            <a href="#catalogo" style={{ color: "#334155", textDecoration: "none", transition: "color 0.2s" }}>
              Serviços
            </a>
            <a href="#diagnostico" style={{ color: "#334155", textDecoration: "none", transition: "color 0.2s" }}>
              Ambientes
            </a>
            <a href="#planos" style={{ color: "#334155", textDecoration: "none", transition: "color 0.2s" }}>
              Resolve Club
            </a>
            <a href="#rastreamento" style={{ color: "#334155", textDecoration: "none", transition: "color 0.2s" }}>
              Rastrear OS
            </a>
            <a href="#faq" style={{ color: "#334155", textDecoration: "none", transition: "color 0.2s" }}>
              Garantia & Dúvidas
            </a>
          </nav>

          {/* Ações da Direita: Bairro + WhatsApp */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {/* Seletor Minimalista de Bairro */}
            <div className="resolve-bairro-top" style={{ position: "relative" }}>
              <select
                value={bairroSelecionadoId}
                onChange={(e) => setBairroSelecionadoId(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: "20px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "#0f172a",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                {BAIRROS_TANGARA.map((b) => (
                  <option key={b.id} value={b.id}>
                    📍 {b.nome} {b.taxaDeslocamento === 0 ? "(Grátis)" : `(+R$ ${b.taxaDeslocamento})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Botão WhatsApp Clean */}
            <a
              href="https://wa.me/5565999883320?text=Olá!%20Gostaria%20de%20solicitar%20um%20serviço%20da%20Resolve%20Casa%20Nova%20em%20Tangará%20da%20Serra."
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 16px",
                borderRadius: "20px",
                background: "#16a34a",
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 700,
                textDecoration: "none",
                transition: "background 0.2s",
              }}
            >
              <MessageCircle size={15} />
              <span className="resolve-whatsapp-text">Plantão (65) 99988-3320</span>
              <span className="resolve-whatsapp-mobile" style={{ display: "none" }}>
                WhatsApp
              </span>
            </a>

            {/* Link para o App do Técnico */}
            <Link
              to="/resolve/tecnico"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "20px",
                border: "1px solid #e2e8f0",
                background: "#ffffff",
                color: "#475569",
                fontSize: "12px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <HardHat size={14} color="#f97316" />
              <span>Sou Técnico</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. HERO CLEAN, AREJADO E LUMINOSO */}
      <section
        style={{
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          borderBottom: "1px solid #e2e8f0",
          padding: "60px 20px 50px",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",

            gap: "40px",
            alignItems: "center",
          }}
        >
          {/* Lado Esquerdo: Mensagem e Busca */}
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "#fff7ed",
                border: "1px solid #ffedd5",
                borderRadius: "20px",
                padding: "6px 14px",
                marginBottom: "20px",
              }}
            >
              <Sparkles size={15} color="#ea580c" />
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#c2410c" }}>
                Soluções para Casas, Lojas e Condomínios em Tangará da Serra
              </span>
            </div>

            <h1
              className="resolve-h1"
              style={{
                fontSize: "44px",
                fontWeight: 900,
                lineHeight: 1.15,
                color: "#0f172a",
                letterSpacing: "-0.5px",
                margin: "0 0 16px",
              }}
            >
              Reparos e reformas sem dor de cabeça em Tangará da Serra.
            </h1>

            <p
              style={{
                fontSize: "17px",
                lineHeight: 1.6,
                color: "#475569",
                margin: "0 0 30px",
                maxWidth: "600px",
              }}
            >
              Do poço artesiano ao ar-condicionado. Eletricistas, encanadores, pintores e marido de aluguel homologados
              com tabela clara, nota fiscal e <strong>garantia formal de 90 dias</strong>.
            </p>

            {/* Barra de Busca Minimalista Estilo Airbnb */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "14px",
                padding: "8px 14px",
                boxShadow: "0 10px 25px -5px rgba(0,0,0,0.06)",
                maxWidth: "620px",
                marginBottom: "20px",
              }}
            >
              <Search size={20} color="#94a3b8" style={{ marginRight: 10, flexShrink: 0 }} />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Qual conserto você precisa hoje? (ex: chuveiro, ar split, poço, torneira...)"
                style={{
                  flex: 1,
                  border: "none",
                  outline: "none",
                  fontSize: "15px",
                  color: "#0f172a",
                  background: "transparent",
                }}
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#94a3b8", padding: 4 }}
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Tags rápidas */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                flexWrap: "wrap",
                fontSize: "13px",
                color: "#64748b",
              }}
            >
              <span style={{ fontWeight: 600 }}>Mais buscados:</span>
              {[
                { label: "Ar Split (42°C)", cat: "climatizacao" },
                { label: "Poço & Bombas", cat: "hidraulica" },
                { label: "Quadro Elétrico", cat: "eletrica" },
                { label: "Chuveiro 220V", cat: "eletrica" },
                { label: "Vazamentos", cat: "hidraulica" },
                { label: "Marido de Aluguel (Diária)", cat: "diarias" },
              ].map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => {
                    setCategoriaAtiva(tag.cat);
                    const el = document.getElementById("catalogo");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }}
                  style={{
                    padding: "4px 10px",
                    borderRadius: "16px",
                    border: "1px solid #e2e8f0",
                    background: "#ffffff",
                    fontSize: "12px",
                    color: "#334155",
                    cursor: "pointer",
                    transition: "all 0.2s",
                  }}
                >
                  {tag.label}
                </button>
              ))}
            </div>

            {/* Selos de Confiança Sutis */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "24px",
                marginTop: "32px",
                paddingTop: "24px",
                borderTop: "1px solid #e2e8f0",
                fontSize: "13px",
                color: "#475569",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <ShieldCheck size={18} color="#16a34a" />
                <span>Garantia de 90 Dias</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Clock size={18} color="#0284c7" />
                <span>Atendimento em ~15 min</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Star size={18} color="#f59e0b" fill="#f59e0b" />
                <span>Avaliação 4.95 / 5 estrelas</span>
              </div>
            </div>
          </div>

          {/* Lado Direito: Mascote 3D em Card Clean */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "24px",
                padding: "24px",
                boxShadow: "0 20px 40px -15px rgba(0,0,0,0.05)",
                textAlign: "center",
                maxWidth: "380px",
                width: "100%",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "220px",
                  height: "220px",
                  margin: "0 auto 16px",
                  borderRadius: "50%",
                  background: "radial-gradient(circle, #ffedd5 0%, #fff7ed 70%, transparent 100%)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <img
                  src="/assets/mascote-resolve.png"
                  alt="Resolve Bob"
                  style={{
                    width: "210px",
                    height: "210px",
                    objectFit: "contain",
                    transform: "translateY(-6px)",
                  }}
                />
              </div>

              <div style={{ fontWeight: 800, fontSize: "16px", color: "#0f172a" }}>
                Resolve Bob · Especialista Casa Nova
              </div>
              <p style={{ fontSize: "13px", color: "#64748b", margin: "6px 0 16px", lineHeight: 1.4 }}>
                "Sua torneira pingou ou o ar parou no calor de 42°C? Nossa equipe em Tangará resolve hoje com preço
                fechado e nota fiscal."
              </p>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  fontSize: "12px",
                  color: "#16a34a",
                  fontWeight: 700,
                  background: "#f0fdf4",
                  padding: "6px 12px",
                  borderRadius: "20px",
                }}
              >
                <CheckCircle2 size={14} />
                <span>4 Técnicos em rota agora em Tangará</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CATÁLOGO DE SERVIÇOS CLEAN & AREJADO */}
      <main id="catalogo" style={{ maxWidth: "1280px", margin: "0 auto", padding: "60px 20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: "28px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#f97316",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Tabela de Preços Transparente
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 0" }}>
              Catálogo de Serviços em Tangará da Serra
            </h2>
          </div>

          <div style={{ fontSize: "13px", color: "#64748b" }}>
            Exibindo <strong>{servicosFiltrados.length}</strong> serviços homologados para{" "}
            <strong>{bairroSelecionado.nome}</strong>
          </div>
        </div>

        {/* Categorias em Pílulas Horizontais Elegantes */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            overflowX: "auto",
            paddingBottom: "12px",
            marginBottom: "32px",
            borderBottom: "1px solid #e2e8f0",
          }}
        >
          {CATEGORIAS.map((cat) => {
            const ativo = categoriaAtiva === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoriaAtiva(cat.id)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "20px",
                  border: ativo ? "1px solid #0f172a" : "1px solid #e2e8f0",
                  background: ativo ? "#0f172a" : "#ffffff",
                  color: ativo ? "#ffffff" : "#475569",
                  fontSize: "13px",
                  fontWeight: ativo ? 700 : 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.15s ease",
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Grid de Cards de Serviço Clean */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
            gap: "24px",
          }}
        >
          {servicosFiltrados.map((srv) => {
            const precoPix = Math.round(srv.preco * 0.95);
            const selecionadoNaCalc = calcItens.some((it) => it.id === srv.id);
            return (
              <div
                key={srv.id}
                style={{
                  background: "#ffffff",
                  border: selecionadoNaCalc ? "1.5px solid #0284c7" : "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: selecionadoNaCalc ? "0 8px 20px rgba(2,132,199,0.12)" : "0 2px 6px rgba(0,0,0,0.02)",
                  transition: "all 0.2s ease",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      gap: 8,
                      marginBottom: 10,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        color: "#0284c7",
                        background: "#f0f9ff",
                        padding: "3px 8px",
                        borderRadius: "12px",
                      }}
                    >
                      {srv.categoriaNome}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "12px", color: "#64748b" }}>
                      <Clock size={13} />
                      <span>{srv.tempoEstimado}</span>
                    </div>
                  </div>

                  <h3
                    style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px", lineHeight: 1.3 }}
                  >
                    {srv.titulo}
                  </h3>

                  <p style={{ fontSize: "13px", color: "#64748b", lineHeight: 1.5, margin: "0 0 16px" }}>
                    {srv.descricao}
                  </p>

                  <div style={{ marginBottom: 16 }}>
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        color: "#475569",
                        textTransform: "uppercase",
                        marginBottom: 6,
                      }}
                    >
                      Incluso na visita:
                    </div>
                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      {srv.incluso.slice(0, 3).map((item) => (
                        <li
                          key={item}
                          style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "12px", color: "#334155" }}
                        >
                          <CheckCircle2 size={13} color="#16a34a" style={{ flexShrink: 0 }} />
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "16px", marginTop: "12px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      marginBottom: 14,
                    }}
                  >
                    <div>
                      <span style={{ fontSize: "11px", color: "#64748b" }}>A partir de</span>
                      <div style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a" }}>R$ {srv.preco}</div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>5% OFF no Pix</span>
                      <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a" }}>R$ {precoPix} à vista</div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => toggleCalcItem(srv.id)}
                      style={{
                        flex: 1,
                        padding: "10px",
                        borderRadius: "8px",
                        border: selecionadoNaCalc ? "1px solid #0284c7" : "1px solid #cbd5e1",
                        background: selecionadoNaCalc ? "#f0f9ff" : "#ffffff",
                        color: selecionadoNaCalc ? "#0284c7" : "#0f172a",
                        fontSize: "13px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      {selecionadoNaCalc ? <CheckCircle2 size={15} /> : <Plus size={15} />}
                      <span>{selecionadoNaCalc ? "No Orçamento" : "+ Orçamento"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => abrirAgendamento(srv)}
                      style={{
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "none",
                        background: "#0f172a",
                        color: "#ffffff",
                        fontSize: "13px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Agendar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ========================================================= */}
        {/* SEÇÃO 4: DIAGNÓSTICO INTERATIVO POR AMBIENTE (CLEAN)      */}
        {/* ========================================================= */}
        <section id="diagnostico" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#f97316", textTransform: "uppercase" }}>
              Diagnóstico Rápido
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              Onde está o problema no seu imóvel?
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Selecione o cômodo para identificar os consertos mais recorrentes em Tangará da Serra.
            </p>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: 10, flexWrap: "wrap", marginBottom: 28 }}>
            {Object.entries(DIAGNOSTICO_COMODOS).map(([chave, dados]) => {
              const ativo = comodoAtivo === chave;
              return (
                <button
                  key={chave}
                  type="button"
                  onClick={() => setComodoAtivo(chave)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "20px",
                    border: ativo ? "2px solid #0f172a" : "1px solid #e2e8f0",
                    background: ativo ? "#0f172a" : "#ffffff",
                    color: ativo ? "#ffffff" : "#334155",
                    fontSize: "13px",
                    fontWeight: ativo ? 700 : 500,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {dados.nome}
                </button>
              );
            })}
          </div>

          {DIAGNOSTICO_COMODOS[comodoAtivo] && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
              {DIAGNOSTICO_COMODOS[comodoAtivo].problemas.map((prob) => (
                <div
                  key={prob.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: "14px", color: "#0f172a", marginBottom: 6 }}>
                      {prob.problema}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", lineHeight: 1.5, marginBottom: 14 }}>
                      {prob.solucao}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      borderTop: "1px solid #f1f5f9",
                      paddingTop: 12,
                    }}
                  >
                    <div>
                      <span style={{ fontSize: "11px", color: "#64748b" }}>Estimado</span>
                      <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>R$ {prob.preco}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => adicionarServicoPeloId(prob.servicoId)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#0f172a",
                        cursor: "pointer",
                      }}
                    >
                      + Incluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 5: PLANOS RESOLVE CLUB (CLEAN)                      */}
        {/* ========================================================= */}
        <section id="planos" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
              Manutenção Recorrente
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              Planos Resolve Club para Casa ou Comércio
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Visitas preventivas programadas, taxa de visita zero e descontos exclusivos o ano todo em Tangará da
              Serra.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))", gap: 24 }}>
            {PLANOS_RESOLVE.map((p) => {
              const destaque = p.destaque;
              return (
                <div
                  key={p.id}
                  style={{
                    background: "#ffffff",
                    border: destaque ? "2px solid #f97316" : "1px solid #e2e8f0",
                    borderRadius: "16px",
                    padding: "32px 24px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    boxShadow: destaque ? "0 10px 25px rgba(249,115,22,0.08)" : "none",
                  }}
                >
                  <div>
                    {p.destaqueTexto && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "#ea580c",
                          background: "#fff7ed",
                          padding: "4px 10px",
                          borderRadius: "12px",
                          textTransform: "uppercase",
                        }}
                      >
                        {p.destaqueTexto}
                      </span>
                    )}
                    <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "12px 0 6px" }}>
                      {p.nome}
                    </h3>
                    <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 20px" }}>{p.subtitulo}</p>

                    <div style={{ marginBottom: "20px" }}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                        <span style={{ fontSize: "14px", fontWeight: 700, color: "#64748b" }}>R$</span>
                        <span style={{ fontSize: "36px", fontWeight: 900, color: "#0f172a" }}>
                          {p.precoMensal.toFixed(2).replace(".", ",")}
                        </span>
                        <span style={{ fontSize: "13px", color: "#64748b" }}>/mês</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 700, marginTop: 4 }}>
                        Ou R$ {p.precoAnual}/ano (2 meses grátis)
                      </div>
                    </div>

                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: "0 0 24px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 8,
                      }}
                    >
                      {p.beneficios.map((b) => (
                        <li
                          key={b}
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 8,
                            fontSize: "13px",
                            color: "#334155",
                          }}
                        >
                          <CheckCircle2 size={15} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPlanoModal(p);
                      setPlanoSucesso(null);
                    }}
                    style={{
                      width: "100%",
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: destaque ? "#f97316" : "#0f172a",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Contratar Plano
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 6: RASTREAMENTO MINIMALISTA (CLEAN)                 */}
        {/* ========================================================= */}
        <section id="rastreamento" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: "16px",
              padding: "36px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ maxWidth: "600px", margin: "0 auto", textAlign: "center", marginBottom: "28px" }}>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
                Rastreamento em Tempo Real
              </span>
              <h2 style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
                Onde está o técnico da sua Ordem de Serviço?
              </h2>
              <p style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>
                Digite o número do protocolo para acompanhar o deslocamento e o status do chamado em Tangará da Serra.
              </p>
            </div>

            <div
              style={{ display: "flex", justifyContent: "center", gap: 10, maxWidth: "500px", margin: "0 auto 24px" }}
            >
              <input
                type="text"
                value={protocoloBusca}
                onChange={(e) => setProtocoloBusca(e.target.value.toUpperCase())}
                placeholder="Ex: RES-2026-101"
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  outline: "none",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 8,
                flexWrap: "wrap",
                marginBottom: 24,
                fontSize: "12px",
                color: "#64748b",
              }}
            >
              <span>Atalhos de teste:</span>
              {["RES-2026-101", "RES-2026-104", "RES-2026-106"].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProtocoloBusca(p)}
                  style={{
                    padding: "3px 8px",
                    borderRadius: "4px",
                    border: "1px solid #cbd5e1",
                    background: protocoloBusca === p ? "#0f172a" : "#f8fafc",
                    color: protocoloBusca === p ? "#ffffff" : "#334155",
                    cursor: "pointer",
                  }}
                >
                  {p}
                </button>
              ))}
            </div>

            {RASTREIOS_EXEMPLO[protocoloBusca] && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "24px",
                  maxWidth: "780px",
                  margin: "0 auto",
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Cliente & Local</div>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                      {RASTREIOS_EXEMPLO[protocoloBusca]!.cliente}
                    </div>
                    <div style={{ fontSize: "13px", color: "#64748b" }}>
                      {RASTREIOS_EXEMPLO[protocoloBusca]!.bairro}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>Técnico Responsável</div>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                      👷‍♂️ {RASTREIOS_EXEMPLO[protocoloBusca]!.tecnicoNome}
                    </div>
                    <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 700 }}>
                      ⏱️ {RASTREIOS_EXEMPLO[protocoloBusca]!.previsaoChegada}
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0284c7" }}>
                      Status: {RASTREIOS_EXEMPLO[protocoloBusca]!.statusTexto}
                    </div>
                    <a
                      href="https://wa.me/5565999883320"
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: "13px", color: "#16a34a", fontWeight: 700, textDecoration: "none" }}
                    >
                      💬 Falar com a Central no WhatsApp →
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 7: PERGUNTAS FREQUENTES & GARANTIA (CLEAN)          */}
        {/* ========================================================= */}
        <section id="faq" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#16a34a", textTransform: "uppercase" }}>
              Transparência & Confiança
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              Dúvidas Frequentes sobre a Resolve Casa Nova
            </h2>
          </div>

          <div style={{ maxWidth: "780px", margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 }}>
            {FAQS_TANGARA.map((faq, idx) => {
              const aberto = faqAberto === idx;
              return (
                <div
                  key={faq.pergunta}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    overflow: "hidden",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setFaqAberto(aberto ? null : idx)}
                    style={{
                      width: "100%",
                      padding: "16px 20px",
                      background: "#ffffff",
                      border: "none",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      cursor: "pointer",
                      fontSize: "14px",
                      fontWeight: 700,
                      color: "#0f172a",
                      textAlign: "left",
                    }}
                  >
                    <span>{faq.pergunta}</span>
                    {aberto ? <ChevronUp size={18} color="#f97316" /> : <ChevronDown size={18} color="#94a3b8" />}
                  </button>

                  {aberto && (
                    <div
                      style={{
                        padding: "0 20px 16px",
                        fontSize: "13px",
                        color: "#475569",
                        lineHeight: 1.6,
                        borderTop: "1px solid #f1f5f9",
                      }}
                    >
                      <p style={{ margin: "10px 0 0" }}>{faq.resposta}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* 4. BARRA FLUTUANTE DA SACOLA DE ORÇAMENTOS (CLEAN & MINIMAL) */}
      {calcItens.length > 0 && (
        <div
          style={{
            position: "fixed",
            bottom: "24px",
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 900,
            width: "calc(100% - 40px)",
            maxWidth: "680px",
            background: "#0f172a",
            color: "#ffffff",
            borderRadius: "16px",
            padding: "14px 20px",
            boxShadow: "0 20px 40px rgba(15,23,42,0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                background: "#f97316",
                borderRadius: "50%",
                width: 36,
                height: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Calculator size={18} color="#ffffff" />
            </div>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 800 }}>
                {calcItens.length} {calcItens.length === 1 ? "serviço selecionado" : "serviços selecionados"}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                Total estimado no Pix: <strong style={{ color: "#4ade80" }}>R$ {resumoCalc.totalGeralPix}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setModalSacolaAberta(true)}
              style={{
                padding: "10px 18px",
                borderRadius: "10px",
                background: "#f97316",
                color: "#ffffff",
                border: "none",
                fontSize: "13px",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Ver Orçamento Completo →
            </button>
          </div>
        </div>
      )}

      {/* 5. MODAL / DRAWER DA SACOLA DE ORÇAMENTOS CLEAN */}
      {modalSacolaAberta && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "520px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "28px",
              position: "relative",
              boxShadow: "0 25px 50px rgba(0,0,0,0.2)",
            }}
          >
            <button
              type="button"
              onClick={() => setModalSacolaAberta(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
              }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
              Resumo do Orçamento
            </h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 20px" }}>
              Serviços selecionados para atendimento em <strong>{bairroSelecionado.nome}</strong>.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
              {resumoCalc.itensDetalhados.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    background: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{it.titulo}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>R$ {it.precoUnit} cada</div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => alterarQtdCalc(it.id, -1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      -
                    </button>
                    <span style={{ fontSize: "13px", fontWeight: 700 }}>{it.qtd}</span>
                    <button
                      type="button"
                      onClick={() => alterarQtdCalc(it.id, 1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCalcItem(it.id)}
                      style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: 4 }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Valores Detalhados */}
            <div
              style={{
                background: "#f8fafc",
                padding: "14px",
                borderRadius: "10px",
                marginBottom: "20px",
                fontSize: "13px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#64748b" }}>
                <span>Subtotal da mão de obra:</span>
                <span>R$ {resumoCalc.subtotal}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#64748b" }}>
                <span>Deslocamento ({bairroSelecionado.nome}):</span>
                <span>{resumoCalc.taxaDeslocamento === 0 ? "GRÁTIS" : `R$ ${resumoCalc.taxaDeslocamento}`}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 10,
                  color: "#16a34a",
                  fontWeight: 700,
                }}
              >
                <span>Desconto Pix à vista (5%):</span>
                <span>- R$ {resumoCalc.descontoPix}</span>
              </div>
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 8,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <span style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>Total com Desconto Pix:</span>
                <span style={{ fontSize: "22px", fontWeight: 900, color: "#16a34a" }}>
                  R$ {resumoCalc.totalGeralPix}
                </span>
              </div>
            </div>

            {/* Ações */}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <a
                href={`https://wa.me/5565999883320?text=${encodeURIComponent(
                  `Olá! Montei um orçamento na Loja Resolve Casa Nova em Tangará da Serra:

` +
                    resumoCalc.itensDetalhados
                      .map((it) => `• ${it.qtd}x ${it.titulo} - R$ ${it.valorTotal}`)
                      .join("\n") +
                    `

🏘️ Bairro: ${bairroSelecionado.nome}
` +
                    `💰 Total no Pix: R$ ${resumoCalc.totalGeralPix}

` +
                    `Gostaria de agendar a visita da equipe técnica!`,
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  padding: "12px",
                  borderRadius: "8px",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 800,
                  textDecoration: "none",
                  textAlign: "center",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <MessageCircle size={18} />
                <span>Enviar Orçamento no WhatsApp da Central</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  setModalSacolaAberta(false);
                  const primeiroSrv = SERVICOS_RESOLVE.find((s) => s.id === calcItens[0]?.id) || SERVICOS_RESOLVE[0]!;
                  abrirCheckoutPix(primeiroSrv);
                }}
                style={{
                  padding: "12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: "14px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Pagar Entrada via Pix Instantâneo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. RODAPÉ SÓBRIO & ELEGANTE */}
      <footer style={{ background: "#0f172a", color: "#cbd5e1", padding: "60px 20px 30px" }}>
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "40px",
            marginBottom: "40px",
          }}
        >
          <div>
            <img
              src="/assets/logo-resolve.png"
              alt="Resolve Logo"
              style={{ height: "42px", objectFit: "contain", marginBottom: 14 }}
            />
            <p style={{ fontSize: "13px", color: "#94a3b8", lineHeight: 1.6, margin: 0 }}>
              Resolve Casa Nova · Marido de Aluguel e Reformas Prediais. Unidade oficial do Grupo Casa Nova com
              atendimento em Tangará da Serra e região do Médio-Norte.
            </p>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: "14px", color: "#ffffff", marginBottom: 12 }}>
              Atendimento Tangará da Serra
            </div>
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: "0 0 6px" }}>
              📍 Base Central: Av. Brasil, 450-W, Centro
            </p>
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: "0 0 6px" }}>📞 Fone: (65) 3326-0000</p>
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: "0 0 6px" }}>
              💬 WhatsApp Plantão: (65) 99988-3320
            </p>
            <p style={{ fontSize: "13px", color: "#94a3b8", margin: 0 }}>
              ⏰ Segunda a Sábado: 07h às 19h (Emergências 24h)
            </p>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: "14px", color: "#ffffff", marginBottom: 12 }}>
              Plataforma & Links Rápidos
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "13px" }}>
              <Link to="/plataforma/erp" style={{ color: "#38bdf8", textDecoration: "none" }}>
                → ERP Backoffice 360
              </Link>
              <Link to="/resolve/tecnico" style={{ color: "#38bdf8", textDecoration: "none" }}>
                → App Mobile do Técnico
              </Link>
              <Link to="/plataforma" style={{ color: "#38bdf8", textDecoration: "none" }}>
                → Plataforma Imóveis Casa Nova
              </Link>
            </div>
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
            gap: 10,
            fontSize: "12px",
            color: "#64748b",
          }}
        >
          <div>© 2026 Resolve Casa Nova · Todos os direitos reservados. Tangará da Serra - MT.</div>
          <div>Kytto Sovereign Platform</div>
        </div>
      </footer>

      {/* MODAL DE AGENDAMENTO RÁPIDO */}
      {modalAgendamento && servicoSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "500px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "28px",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalAgendamento(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
              }}
            >
              <X size={20} />
            </button>

            {!sucessoAgendamento ? (
              <form onSubmit={confirmarAgendamento} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Agendar: {servicoSelecionado.titulo}
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
                  Preencha seus dados para receber a equipe no bairro <strong>{bairroSelecionado.nome}</strong>.
                </p>

                <div>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    required
                    value={nomeCliente}
                    onChange={(e) => setNomeCliente(e.target.value)}
                    placeholder="Ex: Ana Maria"
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "14px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={telefoneCliente}
                    onChange={(e) => setTelefoneCliente(e.target.value)}
                    placeholder="(65) 99999-9999"
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "14px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    Endereço Completo (Rua e Número)
                  </label>
                  <input
                    type="text"
                    required
                    value={enderecoImovel}
                    onChange={(e) => setEnderecoImovel(e.target.value)}
                    placeholder="Ex: Rua Sebastião Barreto, 412"
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "14px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Data Desejada
                    </label>
                    <input
                      type="date"
                      value={dataDesejada}
                      onChange={(e) => setDataDesejada(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ flex: 1 }}>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Turno
                    </label>
                    <select
                      value={turnoDesejado}
                      onChange={(e) => setTurnoDesejado(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    >
                      <option value="manha">Manhã (08h às 12h)</option>
                      <option value="tarde">Tarde (13h às 18h)</option>
                      <option value="imediato">Urgente / Imediato</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  style={{
                    marginTop: 10,
                    padding: "12px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  <MessageCircle size={16} />
                  <span>Confirmar & Enviar no WhatsApp</span>
                </button>
              </form>
            ) : (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={48} color="#16a34a" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Agendamento Enviado!
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
                  Protocolo <strong>{sucessoAgendamento}</strong> gerado. A conversa foi aberta no seu WhatsApp para
                  atendimento imediato.
                </p>
                <button
                  type="button"
                  onClick={() => setModalAgendamento(false)}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL CHECKOUT PIX */}
      {modalPix && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "460px",
              width: "100%",
              padding: "28px",
              textAlign: "center",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalPix(null)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
              }}
            >
              <X size={20} />
            </button>

            <div
              style={{
                display: "inline-flex",
                padding: 12,
                borderRadius: "50%",
                background: "#f0fdf4",
                color: "#16a34a",
                marginBottom: 12,
              }}
            >
              <Zap size={28} />
            </div>

            <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
              Pagamento Instantâneo Pix
            </h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 20px" }}>
              Desconto de 5% aplicado no valor de {modalPix.titulo}
            </p>

            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", color: "#64748b" }}>Valor com 5% de Desconto:</div>
              <div style={{ fontSize: "28px", fontWeight: 900, color: "#16a34a", marginTop: 4 }}>
                R$ {Math.round(modalPix.preco * 0.95)},00
              </div>
              <div style={{ fontSize: "12px", color: "#0f172a", fontWeight: 700, marginTop: 8 }}>
                Chave Pix: <code>resolve@kytto.com.br</code>
              </div>
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText("resolve@kytto.com.br");
                  setPixCopiado(true);
                }}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: pixCopiado ? "#f0fdf4" : "#ffffff",
                  color: pixCopiado ? "#16a34a" : "#0f172a",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {pixCopiado ? "✓ Chave Copiada!" : "Copiar Chave Pix"}
              </button>

              <button
                type="button"
                onClick={() => setPixPago(true)}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  background: pixPago ? "#16a34a" : "#0f172a",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {pixPago ? "✓ Pago Confirmado!" : "Já Realizei o Pix"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PLANOS RESOLVE CLUB */}
      {planoModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "500px",
              width: "100%",
              padding: "28px",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setPlanoModal(null)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#94a3b8",
              }}
            >
              <X size={20} />
            </button>

            {!planoSucesso ? (
              <div>
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Assinar {planoModal.nome}
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 20px" }}>
                  R$ {planoModal.precoMensal.toFixed(2).replace(".", ",")}/mês · Atendimento em Tangará da Serra.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setPlanoSucesso(`CLUB-${Math.floor(100000 + Math.random() * 900000)}`);
                  }}
                  style={{ display: "flex", flexDirection: "column", gap: 12 }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeAssinante}
                      onChange={(e) => setNomeAssinante(e.target.value)}
                      placeholder="Ex: João da Silva"
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={whatsappAssinante}
                      onChange={(e) => setWhatsappAssinante(e.target.value)}
                      placeholder="(65) 99999-9999"
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Endereço (Bairro e Rua)
                    </label>
                    <input
                      type="text"
                      required
                      value={enderecoAssinante}
                      onChange={(e) => setEnderecoAssinante(e.target.value)}
                      placeholder="Ex: Rua Sebastião Barreto, 412 - Jardim Europa"
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    style={{
                      marginTop: 10,
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#f97316",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Confirmar Adesão ao Clube
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={48} color="#16a34a" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Adesão Confirmada!
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px" }}>
                  Contrato <strong>{planoSucesso}</strong> ativado. Entraremos em contato para agendar sua primeira
                  preventiva.
                </p>
                <button
                  type="button"
                  onClick={() => setPlanoModal(null)}
                  style={{
                    padding: "10px 20px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
