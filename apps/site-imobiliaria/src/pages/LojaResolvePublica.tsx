function _reais(valor: number): string {
  return `R$ ${valor.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

import {
  AlertTriangle,
  Boxes,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Flame,
  Hammer,
  HardHat,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  Paintbrush,
  Plus,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  SunMedium,
  Trash2,
  Umbrella,
  UserCheck,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AvaliacoesResolve from "../components/AvaliacoesResolve";
import CheckoutMercadoriasLoja from "../components/CheckoutMercadoriasLoja";
import ModalAgendamentoAtendente from "../components/ModalAgendamentoAtendente";
import ModalCadastroParceiroPrestador from "../components/ModalCadastroParceiroPrestador";
import ModalCentralOrdensResolve from "../components/ModalCentralOrdensResolve";
import ModalPortalParceiroPrestador from "../components/ModalPortalParceiroPrestador";
import { ModalSolicitarQualquerServico } from "../components/ModalSolicitarQualquerServico";
import { ModalValidarComprovanteIa } from "../components/ModalValidarComprovanteIa";
import { api, SITE } from "../lib/api";
import {
  buscarCatalogoErpPublico,
  converterItemCatalogoErpParaServico,
  type ServicoResolveCatalogoErp,
} from "../lib/catalogoErpPublico";
import { buscarCatalogo, extrairTokens, type ItemCatalogoFiscal, normalizarTexto } from "../lib/catalogoObras";
import {
  type CategoriaResolve,
  carregarServicosCatalogo,
  SERVICOS_RESOLVE_PADRAO,
  type ServicoResolve,
} from "../lib/catalogoServicosStorage";
import { consultarEnderecoCep, type InformacoesCepBrasil, MUNICIPIOS_MATO_GROSSO } from "../lib/cepsBrasil";
import {
  BAIRROS_TANGARA,
  type BairroTga,
  buscarCepTangara,
  CEPS_TANGARA,
  formatarCep,
  limparCep,
  obterCepPadraoBairro,
} from "../lib/cepsTangara";
import type { ResultadoConsultaCep } from "../lib/consultaCep";
import { type ResultadoValidacaoCupom, simularCupomResolve } from "../lib/cuponsResolve";
import { type CotacaoFreteResolve, cotarFreteResolve } from "../lib/fretesResolve";
import { carregarSinapiResolve, type ReferenciaSinapiResolve, sinapiParaItemCatalogo } from "../lib/resolveApi";
import {
  type AgendamentoOsResolve,
  alocarTecnicoAutonomo,
  atualizarStatusOs,
  buscarOs,
  carregarOrdensServico,
  criarAgendamentoAutonomo,
  finalizarOsComLaudo,
  gerarLinkCalendario,
  obterSlotsDisponiveis,
  type StatusOs,
} from "../lib/resolveStorage";
import { dispararWhatsappMultiplosDestinatarios, type RespostaEnvioMultiploWhats } from "../lib/whatsappResolve";
import LojaResolveMinimalista from "./resolve-minimalista/LojaResolveMinimalista";
import LojaResolveModerna from "./resolve-moderna/LojaResolveModerna";

export type { CategoriaResolve };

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
      "20% de desconto em peças e insumos originais fornecidos pela Resolve Guimarães",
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

const _RASTREIOS_EXEMPLO: Record<string, RastreioChamado> = {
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
    telefoneTecnico: "(65) 99660-4681",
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
    telefoneTecnico: "(65) 99660-4681",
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
    telefoneTecnico: "(65) 99660-4681",
    checkinGps: "Aguardando horário de partida da base Av. Brasil",
  },
};

const FAQS_TANGARA = [
  {
    pergunta: "Qual é a garantia oferecida para os serviços em Tangará da Serra?",
    resposta:
      "Todos os serviços executados pela Resolve Guimarães contam com Garantia Formal de 90 dias (podendo chegar a 120 dias para assinantes do Resolve Club). Se qualquer problema de vazamento, disjuntor ou acabamento reaparecer dentro do período, nossa equipe retorna sem nenhum custo adicional em até 24 horas.",
  },
  {
    pergunta: "A empresa emite Nota Fiscal de Serviços (NFS-e) da Prefeitura de Tangará da Serra?",
    resposta:
      "Sim, 100% dos serviços são faturados legalmente com Nota Fiscal de Serviços Eletrônica emitida sob o código tributário da Prefeitura Municipal de Tangará da Serra (MT), com recolhimento regular de ISSQN de 2,00%. Para empresas e condomínios, emitimos relatórios fiscais consolidados para prestação de contas.",
  },
  {
    pergunta: "Como funciona a segurança e identificação dos técnicos que entram no meu imóvel?",
    resposta:
      "Todos os técnicos da Resolve Guimarães são colaboradores registrados sob regime CLT, com antecedentes cíveis e criminais verificados, portando crachá com foto e QR Code oficial, uniforme completo e veículos identificados. Antes da visita, você recebe o nome e foto do profissional no seu WhatsApp.",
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

export type { BairroTga, ServicoResolve };
export { BAIRROS_TANGARA };

export const SERVICOS_RESOLVE: ServicoResolve[] = SERVICOS_RESOLVE_PADRAO;

type ServicoResolveExibicao = ServicoResolve &
  Partial<Pick<ServicoResolveCatalogoErp, "origemLabel" | "imagemUrl" | "sku" | "garantiaMeses">>;

export const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços & Materiais (TGA)", icone: Wrench },
  { id: "decks_madeira", label: "🪵 Decks de Madeira & Piscinas", icone: Hammer },
  { id: "marcenaria", label: "🪚 Marcenaria & Móveis Planejados", icone: Building2 },
  { id: "materiais_madeira", label: "📦 Insumos & Peças de Madeira", icone: Boxes },
  { id: "outros", label: "⚡ Outros / Sob Medida", icone: Sparkles },
  { id: "poco_bomba", label: "Poço Artesiano & Bombas (MT)", icone: Droplets },
  { id: "climatizacao", label: "Climatização & Ar Split (42°C)", icone: SunMedium },
  { id: "telhados_calhas", label: "Telhados & Calhas (Anti-Temporal)", icone: Umbrella },
  { id: "limpeza_pressao", label: "Lavagem VAP Anti-Poeira Vermelha", icone: Sparkles },
  { id: "seguranca", label: "Cercas Elétricas & CFTV", icone: ShieldCheck },
  { id: "eletrica", label: "Elétrica & Padrão Energisa-MT", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & Padrão SAMAE", icone: Flame },
  { id: "alvenaria", label: "Obras Pesadas, Reformas & Lojas", icone: Hammer },
  { id: "pintura", label: "Pintura & Texturas Térmicas", icone: Paintbrush },
  { id: "montagem", label: "Montagem & Fechaduras", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
  { id: "sinapi_obras", label: "📐 Composições SINAPI", icone: HardHat },
  { id: "sinapi_materiais", label: "📦 Insumos SINAPI", icone: Boxes },
];

function converterItemCatalogoParaServico(it: ItemCatalogoFiscal): ServicoResolve {
  const isServico = it.tipo === "servico";
  return {
    id: it.id,
    categoria: isServico ? "alvenaria" : "montagem",
    categoriaNome: isServico ? `Composição (${it.cat})` : `Insumo (${it.cat})`,
    titulo: it.desc,
    // Só o que veio da tabela SINAPI carregada pela equipe: código, unidade, mês e fonte (sem dado fiscal inventado).
    descricao: `${it.especificacao || it.desc} · Código: ${it.cod} · Unidade: ${it.un}`,
    incluso: [`Código SINAPI: ${it.cod} (${it.un})`, it.especificacao ?? it.cat],
    tempoEstimado: isServico ? "2h a 4h" : "Aplicação Imediata",
    preco: it.preco,
    tipoPreco: it.un === "M2" ? "m2" : it.un === "H" ? "hora" : "fixo",
    ncm: it.ncm,
    lc116: it.lc116,
    cnae: it.cnae,
    cfop: it.cfop,
    issqn: it.issqn,
    unidade: it.un,
    codigoFiscal: it.cod,
    origemTipo: isServico ? "sinapi_servico" : "sinapi_material",
  };
}

export default function LojaResolvePublica({
  minimalista = false,
  moderna = false,
}: {
  minimalista?: boolean;
  moderna?: boolean;
} = {}) {
  const ehSimplificada = minimalista || moderna;
  const [servicosCatalogoDinamico, setServicosCatalogoDinamico] = useState<ServicoResolve[]>(carregarServicosCatalogo);
  // Estados de Cupom Promocional & Vantagens E-commerce
  const [cupomCodigoDigitado, setCupomCodigoDigitado] = useState<string>("");
  const [consultaCupom, setConsultaCupom] = useState<{ chave: string; resultado: ResultadoValidacaoCupom } | null>(
    null,
  );
  const [consultandoCupom, setConsultandoCupom] = useState(false);
  const sequenciaCupom = useRef(0);
  const abortCupom = useRef<AbortController | null>(null);
  const chaveCupomAtual = useRef("");
  const [avisoCupom, setAvisoCupom] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  // Um link só preenche o código; vigência e regras dependem da cesta atual e do servidor.
  useEffect(() => {
    const codigo = new URLSearchParams(window.location.search).get("cupom");
    if (codigo) setCupomCodigoDigitado(codigo.trim().toUpperCase());
    return () => {
      sequenciaCupom.current += 1;
      abortCupom.current?.abort();
    };
  }, []);

  const aplicarCupomNaSacola = async (codigoParaChecar?: string) => {
    const cod = (codigoParaChecar || cupomCodigoDigitado).trim().toUpperCase();
    if (!cod) {
      setAvisoCupom({ tipo: "erro", texto: "Informe o código do cupom." });
      return;
    }
    abortCupom.current?.abort();
    const abort = new AbortController();
    abortCupom.current = abort;
    const seq = ++sequenciaCupom.current;
    const chave = chaveCupomAtual.current;
    setConsultandoCupom(true);
    setConsultaCupom(null);
    try {
      const resultado = await simularCupomResolve(
        SITE,
        cod,
        {
          valorPedidoCentavos: subtotalServicosCentavos,
          freteCentavos: cotacaoFrete?.disponivel ? (cotacaoFrete.valorFreteCentavos ?? 0) : 0,
          bairro: bairroCobertura,
          categorias: servicosAgendando.map((s) => s.categoria),
        },
        abort.signal,
      );
      if (seq !== sequenciaCupom.current || chave !== chaveCupomAtual.current) return;
      if (resultado.valido && resultado.cupom) {
        if (resultado.tipoDesconto === "frete_gratis" && !cotacaoFrete?.disponivel) {
          setAvisoCupom({
            tipo: "erro",
            texto: "Configure e confira uma tarifa de frete antes de simular sua isenção.",
          });
          return;
        }
        setConsultaCupom({ chave, resultado });
        setAvisoCupom({
          tipo: "sucesso",
          texto: `Cupom ${resultado.cupom.codigo} válido nesta simulação. Não consome usos nem confirma desconto em pedido.`,
        });
      } else setAvisoCupom({ tipo: "erro", texto: resultado.motivoRecusa || "Cupom inválido para esta cesta." });
    } catch (erro) {
      if (seq === sequenciaCupom.current && !abort.signal.aborted)
        setAvisoCupom({
          tipo: "erro",
          texto: erro instanceof Error ? erro.message : "Não foi possível consultar o cupom.",
        });
    } finally {
      if (seq === sequenciaCupom.current) setConsultandoCupom(false);
    }
  };

  const removerCupomDaSacola = () => {
    sequenciaCupom.current += 1;
    abortCupom.current?.abort();
    setConsultandoCupom(false);
    setConsultaCupom(null);
    setCupomCodigoDigitado("");
    setAvisoCupom(null);
  };

  useEffect(() => {
    const handleAtualizacao = () => {
      setServicosCatalogoDinamico(carregarServicosCatalogo());
    };
    window.addEventListener("guimaraes_servicos_alterados", handleAtualizacao);
    window.addEventListener("resolve_servicos_update", handleAtualizacao);
    window.addEventListener("storage", handleAtualizacao);
    return () => {
      window.removeEventListener("guimaraes_servicos_alterados", handleAtualizacao);
      window.removeEventListener("resolve_servicos_update", handleAtualizacao);
      window.removeEventListener("storage", handleAtualizacao);
    };
  }, []);

  // Estados de navegação avançada, planos, diagnósticos e rastreamento
  const [comodoAtivo, setComodoAtivo] = useState<string>("cozinha");
  const [protocoloBusca, setProtocoloBusca] = useState<string>("CN-1811-6490");
  const [planoModal, setPlanoModal] = useState<PlanoResolve | null>(null);
  const [_periodicidadePlano, _setPeriodicidadePlano] = useState<"mensal" | "anual">("mensal");
  const [nomeAssinante, setNomeAssinante] = useState<string>("");
  const [whatsappAssinante, setWhatsappAssinante] = useState<string>("");
  const [enderecoAssinante, setEnderecoAssinante] = useState<string>("");
  const [planoSucesso, setPlanoSucesso] = useState<string | null>(null);
  const [faqAberto, setFaqAberto] = useState<number | null>(0);

  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todas");
  const [busca, setBusca] = useState<string>("");
  const [_servicoSelecionado, setServicoSelecionado] = useState<ServicoResolve | null>(null);
  const [modalAgendamento, setModalAgendamento] = useState<boolean>(false);
  const [_modalCheckoutPublicoAberto, _setModalCheckoutPublicoAberto] = useState<boolean>(false);
  const [passoAgendamento, setPassoAgendamento] = useState<number>(1);
  const [servicosAgendando, setServicosAgendando] = useState<
    Array<{
      id: string;
      titulo: string;
      categoria: string;
      precoUnitario: number;
      quantidade: number;
      tempoEstimadoMinutos: number;
    }>
  >([]);
  const possuiServicoSobConsulta = servicosAgendando.some((servico) => servico.categoria === "sob_consulta");
  const [dataAgendada, setDataAgendada] = useState<string>(() => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    return amanha.toISOString().split("T")[0] || "2026-11-15";
  });
  const [slotSelecionado, setSlotSelecionado] = useState<string>("08:00 às 10:00");
  const [catalogoGeral, setCatalogoGeral] = useState<ItemCatalogoFiscal[]>([]);
  const [carregandoCatalogo, setCarregandoCatalogo] = useState<boolean>(false);
  const [erroCatalogo, setErroCatalogo] = useState<boolean>(false);
  const [tentativaCatalogo, setTentativaCatalogo] = useState<number>(0);
  const [referenciaSinapi, setReferenciaSinapi] = useState<ReferenciaSinapiResolve | null>(null);
  const [catalogoErpPublico, setCatalogoErpPublico] = useState<Awaited<ReturnType<typeof buscarCatalogoErpPublico>>>(
    [],
  );
  const [carregandoCatalogoErp, setCarregandoCatalogoErp] = useState(false);
  const [erroCatalogoErp, setErroCatalogoErp] = useState<string | null>(null);
  const [abaFiltroBusca, setAbaFiltroBusca] = useState<
    "todos" | "decks_marcenaria" | "resolve" | "engenharia" | "materiais" | "outros"
  >("todos");

  useEffect(() => {
    const controle = new AbortController();
    setCarregandoCatalogo(true);
    setErroCatalogo(false);
    // Tabela SINAPI vigente gravada no servidor pela equipe (mês e fonte); sem carga, a lista fica vazia.
    carregarSinapiResolve(controle.signal, tentativaCatalogo > 0)
      .then(({ referencia, itens }) => {
        if (controle.signal.aborted) return;
        setReferenciaSinapi(referencia);
        setCatalogoGeral(referencia ? itens.map((i) => sinapiParaItemCatalogo(i, referencia)) : []);
      })
      .catch(() => {
        if (controle.signal.aborted) return;
        setErroCatalogo(true);
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregandoCatalogo(false);
      });
    return () => controle.abort();
  }, [tentativaCatalogo]);

  useEffect(() => {
    let controladorAtual: AbortController | null = null;
    let desmontado = false;

    const carregarCatalogoErp = () => {
      controladorAtual?.abort();
      const controlador = new AbortController();
      controladorAtual = controlador;
      setCarregandoCatalogoErp(true);
      setErroCatalogoErp(null);

      buscarCatalogoErpPublico(SITE, controlador.signal)
        .then((itens) => {
          if (desmontado || controlador.signal.aborted) return;
          setCatalogoErpPublico(itens);
        })
        .catch((erro: unknown) => {
          if (desmontado || controlador.signal.aborted) return;
          setCatalogoErpPublico([]);
          setErroCatalogoErp(erro instanceof Error ? erro.message : "Não foi possível carregar o catálogo ERP.");
        })
        .finally(() => {
          if (!desmontado && !controlador.signal.aborted) setCarregandoCatalogoErp(false);
        });
    };

    carregarCatalogoErp();
    window.addEventListener("focus", carregarCatalogoErp);
    window.addEventListener("catalogo-erp-atualizado", carregarCatalogoErp);
    return () => {
      desmontado = true;
      controladorAtual?.abort();
      window.removeEventListener("focus", carregarCatalogoErp);
      window.removeEventListener("catalogo-erp-atualizado", carregarCatalogoErp);
    };
  }, []);

  // Mercadorias do catálogo do ERP no agendamento: compradas pelo checkout da loja (pedido gravado e cobrança).
  const mercadoriasNoAgendamento = useMemo(() => {
    const mercadorias = new Set(catalogoErpPublico.filter((i) => i.tipo !== "servico").map((i) => i.id));
    return servicosAgendando
      .filter((s) => mercadorias.has(s.id))
      .map((s) => ({ itemId: s.id, titulo: s.titulo, quantidade: s.quantidade }));
  }, [catalogoErpPublico, servicosAgendando]);
  const servicosCatalogoErp = useMemo<ServicoResolveCatalogoErp[]>(
    () => catalogoErpPublico.map(converterItemCatalogoErpParaServico),
    [catalogoErpPublico],
  );
  const SERVICOS_RESOLVE = useMemo<ServicoResolveExibicao[]>(() => {
    const idsExistentes = new Set(servicosCatalogoDinamico.map((servico) => servico.id));
    return [...servicosCatalogoDinamico, ...servicosCatalogoErp.filter((servico) => !idsExistentes.has(servico.id))];
  }, [servicosCatalogoDinamico, servicosCatalogoErp]);
  const [tipoImovelAgendamento, setTipoImovelAgendamento] = useState<
    "Casa" | "Apartamento" | "Comércio" | "Condomínio" | "Rural"
  >("Casa");
  const [urgenciaAgendamento, setUrgenciaAgendamento] = useState<"normal" | "urgente" | "imediato_24h">("normal");
  const [modalidadePagamento, setModalidadePagamento] = useState<
    "pix_integral" | "sinal_pix_saldo_local" | "presencial_pos_servico" | "faturado_pj"
  >("pix_integral");
  const [pontoReferencia, setPontoReferencia] = useState("");
  const [detalhesProblema, setDetalhesProblema] = useState("");
  const [osCriada, setOsCriada] = useState<AgendamentoOsResolve | null>(null);
  const [_envioWhatsResult, setEnvioWhatsResult] = useState<RespostaEnvioMultiploWhats | null>(null);
  const [_copiouChavePix, _setCopiouChavePix] = useState(false);
  const [ordensServicoLista, setOrdensServicoLista] = useState<AgendamentoOsResolve[]>(() => carregarOrdensServico());
  const [modalCentralAberta, setModalCentralAberta] = useState(false);
  const [modalParceiroAberto, setModalParceiroAberto] = useState(false);
  const location = useLocation();
  const [modalPortalParceiroAberto, setModalPortalParceiroAberto] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const p = window.location.pathname.toLowerCase();
    const s = new URLSearchParams(window.location.search);
    const h = window.location.hash.toLowerCase();
    return (
      p.includes("/parceiro") ||
      p.includes("/portal-parceiro") ||
      s.get("parceiro") === "1" ||
      s.get("portal") === "parceiro" ||
      s.get("login") === "parceiro" ||
      h === "#portal-parceiro" ||
      h === "#login-parceiro"
    );
  });
  const [modalQualquerServicoAberto, setModalQualquerServicoAberto] = useState(false);
  const [modalValidarComprovanteAberto, setModalValidarComprovanteAberto] = useState(false);
  const [osParaValidarComprovante, setOsParaValidarComprovante] = useState<AgendamentoOsResolve | null>(null);
  const [modalAtendenteAberto, setModalAtendenteAberto] = useState(false);

  // Auto-abrir Portal do Parceiro (Login) ou Cadastro via rota (/resolve/parceiro, /portal-parceiro) ou query/hash
  useEffect(() => {
    try {
      const pathname = (location.pathname || window.location.pathname).toLowerCase();
      const urlParams = new URLSearchParams(location.search || window.location.search);
      const hash = (location.hash || window.location.hash).toLowerCase();
      if (
        pathname.includes("/parceiro") ||
        pathname.includes("/portal-parceiro") ||
        urlParams.get("parceiro") === "1" ||
        urlParams.get("portal") === "parceiro" ||
        urlParams.get("login") === "parceiro" ||
        hash === "#portal-parceiro" ||
        hash === "#login-parceiro"
      ) {
        setModalPortalParceiroAberto(true);
      } else if (urlParams.get("cadastro") === "parceiro") {
        setModalParceiroAberto(true);
      }
    } catch {
      // fail-safe
    }
  }, [location.pathname, location.search, location.hash]);

  // Listener para sincronização automática entre abas/módulos
  useEffect(() => {
    const recarregar = () => {
      setOrdensServicoLista(carregarOrdensServico());
    };
    window.addEventListener("resolve_os_update", recarregar);
    return () => window.removeEventListener("resolve_os_update", recarregar);
  }, []);

  // Estados do Simulador Rápido 360
  const [simuladorTipo, setSimuladorTipo] = useState<"casa" | "apartamento" | "comercio" | "rural">("casa");
  const [simuladorPacote, setSimuladorPacote] = useState<
    "eletrica" | "hidraulica" | "climatizacao" | "marido" | "pintura"
  >("eletrica");

  const [bairroSelecionadoId, setBairroSelecionadoId] = useState<string>("centro");
  const [cepImovel, setCepImovel] = useState<string>("78300-060");
  const [enderecoImovel, setEnderecoImovel] = useState<string>("");
  const [cepValidoTga, setCepValidoTga] = useState<boolean>(true);
  const [infoCepBrasil, setInfoCepBrasil] = useState<InformacoesCepBrasil | null>(null);
  const [buscandoCep, setBuscandoCep] = useState<boolean>(false);
  const [_mensagemCep, setMensagemCep] = useState<string | null>(null);
  const [_resultadoCep, _setResultadoCep] = useState<ResultadoConsultaCep | null>(null);
  const [numeroImovel, setNumeroImovel] = useState<string>("");
  const [permitirRemotoForaTga, setPermitirRemotoForaTga] = useState<boolean>(false);
  const bairroSelecionado = BAIRROS_TANGARA.find((b) => b.id === bairroSelecionadoId) || BAIRROS_TANGARA[0]!;
  const bairroCobertura = bairroSelecionado.id === "centro" ? "Centro" : bairroSelecionado.nome;
  const subtotalServicosCentavos = Math.round(
    servicosAgendando.reduce((total, s) => total + s.precoUnitario * s.quantidade, 0) * 100,
  );
  const chaveFrete = JSON.stringify([SITE, bairroCobertura, cepImovel, subtotalServicosCentavos]);
  const [consultaFrete, setConsultaFrete] = useState<{ chave: string; resultado: CotacaoFreteResolve } | null>(null);
  const [erroFrete, setErroFrete] = useState<string | null>(null);
  const cotacaoFrete = consultaFrete?.chave === chaveFrete ? consultaFrete.resultado : null;
  const valorFreteCentavos = cotacaoFrete?.disponivel ? cotacaoFrete.valorFreteCentavos : null;
  const chaveCupom = JSON.stringify([chaveFrete, valorFreteCentavos, servicosAgendando.map((s) => s.categoria)]);
  chaveCupomAtual.current = chaveCupom;
  const simulacaoCupom = consultaCupom?.chave === chaveCupom ? consultaCupom.resultado : null;
  const cupomAplicado = simulacaoCupom?.cupom ?? null;
  useEffect(() => {
    const abort = new AbortController();
    setConsultaFrete(null);
    setErroFrete(null);
    void cotarFreteResolve(SITE, bairroCobertura, cepImovel, subtotalServicosCentavos, abort.signal)
      .then((resultado) => {
        if (!abort.signal.aborted) setConsultaFrete({ chave: chaveFrete, resultado });
      })
      .catch((erro) => {
        if (!abort.signal.aborted) setErroFrete(erro instanceof Error ? erro.message : "Frete sob consulta.");
      });
    return () => abort.abort();
  }, [chaveFrete, bairroCobertura, cepImovel, subtotalServicosCentavos]);
  useEffect(() => {
    chaveCupomAtual.current = chaveCupom;
    sequenciaCupom.current += 1;
    abortCupom.current?.abort();
    setConsultaCupom(null);
    setConsultandoCupom(false);
    setAvisoCupom(null);
  }, [chaveCupom]);

  // Busca reativa dos metadados do CEP de Tangará
  const itemCepAtivo = useMemo(() => {
    return buscarCepTangara(cepImovel);
  }, [cepImovel]);

  // Preenchimento inicial do logradouro se estiver no CEP padrão e campo vazio
  useEffect(() => {
    if (cepImovel && !enderecoImovel) {
      const achado = buscarCepTangara(cepImovel);
      if (achado?.logradourosPrincipais?.length) {
        setEnderecoImovel(achado.logradourosPrincipais[0] ?? "");
      }
    }
  }, [cepImovel, enderecoImovel]);

  // Executa busca completa de CEP em todo o Brasil (ViaCEP / BrasilAPI / Catálogo MT)
  const executarBuscaCep = async (cepParaBuscar: string) => {
    const limpo = limparCep(cepParaBuscar);
    if (limpo.length !== 8) {
      setInfoCepBrasil(null);
      return;
    }
    setBuscandoCep(true);
    setMensagemCep("Buscando endereço oficial nos Correios (ViaCEP)...");
    try {
      const res = await consultarEnderecoCep(limpo);
      if (res) {
        setInfoCepBrasil(res);
        setCepValidoTga(res.atendidoPresencial);
        if (res.atendidoPresencial) {
          if (res.bairroTgaId) {
            setBairroSelecionadoId(res.bairroTgaId);
          }
        }
        if (res.logradouro) {
          setEnderecoImovel(res.logradouro);
        } else {
          const achadoLocal = buscarCepTangara(limpo);
          if (achadoLocal?.logradourosPrincipais?.length) {
            setEnderecoImovel(achadoLocal.logradourosPrincipais[0] ?? "");
          }
        }
        // Evita preencher números de faixa postal como "de 949/950 a 1898/1899" no complemento
        const isFaixaPostal =
          res.complemento &&
          (/de \d+/i.test(res.complemento) || /até \d+/i.test(res.complemento) || /lado /i.test(res.complemento));
        if (res.complemento && !isFaixaPostal && !pontoReferencia) {
          setPontoReferencia(res.complemento);
        }
        setMensagemCep(
          res.atendidoPresencial
            ? `✓ Endereço confirmado em Tangará da Serra (MT): ${res.logradouro || res.bairro}`
            : `✓ Endereço localizado em ${res.cidade} (${res.uf}): ${res.logradouro || res.bairro}`,
        );
      } else {
        setInfoCepBrasil(null);
        setCepValidoTga(false);
        setMensagemCep("CEP não localizado nos Correios. Preencha a rua manualmente.");
      }
    } catch (err) {
      console.error("Erro ao consultar CEP:", err);
      const achado = buscarCepTangara(limpo);
      if (achado) {
        setCepValidoTga(true);
        if (achado.bairroId) setBairroSelecionadoId(achado.bairroId);
        if (achado.logradourosPrincipais?.length) {
          setEnderecoImovel(achado.logradourosPrincipais[0] ?? "");
        }
      }
    } finally {
      setBuscandoCep(false);
    }
  };

  // Handler de mudança de CEP com máscara, validação e sincronização do bairro
  const handleMudarCep = (valor: string) => {
    const formatado = formatarCep(valor);
    setCepImovel(formatado);
    const limpo = limparCep(formatado);

    const achado = buscarCepTangara(formatado);
    if (achado) {
      setCepValidoTga(true);
      if (achado.bairroId && BAIRROS_TANGARA.some((b) => b.id === achado.bairroId)) {
        setBairroSelecionadoId(achado.bairroId);
      }
    }

    if (limpo.length === 8) {
      executarBuscaCep(formatado);
    } else {
      setInfoCepBrasil(null);
      setMensagemCep(null);
    }
  };

  // Handler de mudança de Bairro com sincronização do CEP padrão
  const handleMudarBairro = (novoBairroId: string) => {
    setBairroSelecionadoId(novoBairroId);
    const cepPadrao = obterCepPadraoBairro(novoBairroId);
    if (cepPadrao) {
      setCepImovel(cepPadrao);
      setCepValidoTga(true);
      executarBuscaCep(cepPadrao);
    }
  };

  // Slots dinâmicos para a data selecionada
  const slotsDisponiveis = useMemo(() => {
    return obterSlotsDisponiveis(dataAgendada);
  }, [dataAgendada]);

  // Especialista técnico alocado com base nos serviços e no bairro
  const _tecnicoAlocadoPrevisto = useMemo(() => {
    return alocarTecnicoAutonomo(
      servicosAgendando.map((s) => ({ categoria: s.categoria })),
      bairroSelecionado.nome,
    );
  }, [servicosAgendando.map, bairroSelecionado.nome]);

  // Totais do agendamento autônomo com suporte a Cupons, Urgência Emergencial (+100%) & Desconto Pix
  const totaisAgendamento = useMemo(() => {
    const subtotal = servicosAgendando.reduce((acc, s) => acc + s.precoUnitario * s.quantidade, 0);
    const taxa = (valorFreteCentavos ?? 0) / 100;
    let taxaUrgencia = 0;
    if (urgenciaAgendamento === "imediato_24h") {
      taxaUrgencia = Number((subtotal * 1.0).toFixed(2)); // +100% Cobrança Emergencial (Atendimento em até 1 hora)
    } else if (urgenciaAgendamento === "urgente") {
      taxaUrgencia = Number((subtotal * 0.3).toFixed(2));
    }
    const descontoProdutos = (simulacaoCupom?.valorDescontoCentavos ?? 0) / 100;
    const descontoFrete = (simulacaoCupom?.descontoFreteCentavos ?? 0) / 100;
    const descontoCupom = descontoProdutos + descontoFrete;
    const baseAposCupom = Math.max(0, subtotal - descontoProdutos) + taxaUrgencia;

    let descontoPix = 0;
    let total = baseAposCupom + Math.max(0, taxa - descontoFrete);
    if (modalidadePagamento === "pix_integral") {
      descontoPix = Number((total * 0.05).toFixed(2));
      total = Number((total - descontoPix).toFixed(2));
    }
    return {
      subtotal,
      taxa,
      taxaUrgencia,
      descontoCupom,
      descontoPix,
      desconto: descontoCupom + descontoPix,
      total: Math.max(0, total),
    };
  }, [servicosAgendando, modalidadePagamento, valorFreteCentavos, simulacaoCupom, urgenciaAgendamento]);

  const iniciarAgendamentoServico = (srv: ServicoResolve) => {
    setServicoSelecionado(srv);
    setServicosAgendando([
      {
        id: srv.id,
        titulo: srv.titulo,
        categoria: srv.categoria,
        precoUnitario: srv.preco,
        quantidade: 1,
        tempoEstimadoMinutos: 60,
      },
    ]);
    setPassoAgendamento(1);
    setOsCriada(null);
    setModalAgendamento(true);
  };

  const iniciarAgendamentoSacola = () => {
    if (resumoCalc.itensDetalhados.length === 0) return;
    const itensConvertidos = resumoCalc.itensDetalhados.map((it) => {
      const srvOriginal = SERVICOS_RESOLVE.find((s) => s.id === it.id);
      return {
        id: it.id,
        titulo: it.titulo,
        categoria: srvOriginal?.categoria || "marido_aluguel",
        precoUnitario: it.precoUnit,
        quantidade: it.qtd,
        tempoEstimadoMinutos: 45,
      };
    });
    setServicosAgendando(itensConvertidos);
    setModalSacolaAberta(false);
    setPassoAgendamento(1);
    setOsCriada(null);
    setModalAgendamento(true);
  };

  const confirmarAgendamentoAutonomoFinal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (possuiServicoSobConsulta) {
      setErroPedido(
        "O serviço sob medida ainda não foi cotado. Confirme preço e prazo com a equipe antes de contratar.",
      );
      return;
    }
    if (valorFreteCentavos === null || cupomAplicado) {
      setErroPedido(
        "A tabela de fretes e os cupons oferecem somente simulação. Confirme cobertura, frete e desconto com a equipe antes de contratar; nenhum uso foi consumido.",
      );
      return;
    }
    if (!nomeCliente || !telefoneCliente || !enderecoImovel) {
      setErroPedido("Preencha nome, WhatsApp e endereço.");
      return;
    }
    if (!consentimentoContato) {
      setErroPedido("É preciso autorizar o contato para enviar o pedido.");
      return;
    }
    setErroPedido(null);
    setEnviandoPedido(true);
    try {
      const turnoDetectado =
        slotSelecionado.includes("08:") || slotSelecionado.includes("10:")
          ? "manha"
          : slotSelecionado.includes("18:")
            ? "noite"
            : "tarde";

      const dataEfetiva = urgenciaAgendamento === "imediato_24h" ? new Date().toISOString().slice(0, 10) : dataAgendada;
      const slotEfetivo = urgenciaAgendamento === "imediato_24h" ? "Imediato (em até 1 hora)" : slotSelecionado;

      const novaOs = criarAgendamentoAutonomo({
        clienteNome: nomeCliente,
        clienteTelefone: telefoneCliente,
        tipoImovel: tipoImovelAgendamento,
        cep: cepImovel || "78300-060",
        bairro: bairroSelecionado.nome,
        endereco: enderecoImovel,
        numero: numeroImovel || "S/N",
        complemento: pontoReferencia,
        servicos: servicosAgendando,
        descricaoDetalhada: detalhesProblema,
        dataAgendada: dataEfetiva,
        slotHorario: slotEfetivo,
        turno: turnoDetectado,
        urgencia: urgenciaAgendamento,
        modalidadePagamento,
        taxaDeslocamento: valorFreteCentavos / 100,
      });
      setOsCriada(novaOs);

      // Persistência direta no Módulo Resolve do backend
      try {
        await fetch("/api/erp/resolve/ordens-servico", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(novaOs),
        });
      } catch (eServidor) {
        console.warn("Falha ao sincronizar OS com o backend Resolve:", eServidor);
      }

      const servicos = servicosAgendando
        .map((s) => `- ${s.titulo} (x${s.quantidade}) · R$ ${(s.precoUnitario * s.quantidade).toFixed(2)}`)
        .join("\n");

      const descUrgencia =
        urgenciaAgendamento === "imediato_24h"
          ? "🚨 ATENDIMENTO EMERGENCIAL (EM ATÉ 1 HORA · COBRANÇA +100%)"
          : urgenciaAgendamento === "urgente"
            ? "⚡ URGENTE (MESMO DIA · +30%)"
            : "NORMAL";

      const protocolo = await enviarPedidoResolve({
        nome: nomeCliente,
        telefone: telefoneCliente,
        mensagem:
          `[RESOLVE GUIMARÃES · ${descUrgencia}]\n` +
          `OS: ${novaOs.numeroOs} | Protocolo: ${novaOs.protocolo}\n` +
          `${servicos}\n` +
          `Endereço: ${enderecoImovel}, ${numeroImovel || "s/n"} · ${bairroSelecionado.nome}${cepImovel ? ` · CEP ${cepImovel}` : ""}\n` +
          (pontoReferencia ? `Referência: ${pontoReferencia}\n` : "") +
          `Imóvel: ${tipoImovelAgendamento}\n` +
          `Data/Horário: ${dataEfetiva} (${slotEfetivo})\n` +
          `Urgência: ${descUrgencia}\n` +
          `Subtotal de Serviços: R$ ${totaisAgendamento.subtotal.toFixed(2)}\n` +
          (totaisAgendamento.taxaUrgencia > 0
            ? `Taxa Emergencial (+100%): R$ ${totaisAgendamento.taxaUrgencia.toFixed(2)}\n`
            : "") +
          `Deslocamento: R$ ${totaisAgendamento.taxa.toFixed(2)}\n` +
          `Total Estimado: R$ ${totaisAgendamento.total.toFixed(2)}\n` +
          `Pagamento preferido: ${modalidadePagamento}\n` +
          (detalhesProblema ? `Detalhes: ${detalhesProblema}` : ""),
      });

      const protocoloOficial = protocolo || novaOs.protocolo;
      const osComProtocoloOficial: AgendamentoOsResolve = {
        ...novaOs,
        protocolo: protocoloOficial,
      };
      setOsCriada(osComProtocoloOficial);
      setProtocoloBusca(protocoloOficial);
      setOrdensServicoLista(carregarOrdensServico());

      // Disparo automático e imediato de confirmação via WhatsApp para Cliente, Prestador e Central
      try {
        const respWhats = await dispararWhatsappMultiplosDestinatarios(osComProtocoloOficial);
        setEnvioWhatsResult(respWhats);
      } catch (eWhats) {
        console.warn("Disparo automático do WhatsApp offline/em fallback:", eWhats);
      }

      setPedidoEnviado({ protocolo: protocoloOficial });
      setPassoAgendamento(5);
    } catch (falha) {
      setErroPedido((falha as Error).message || "Não foi possível enviar agora. Tente pelo WhatsApp.");
    } finally {
      setEnviandoPedido(false);
    }
  };

  // OS ativa no rastreador
  const osRastreamentoAtual = useMemo(() => {
    return (
      buscarOs(protocoloBusca) ||
      ordensServicoLista.find((o) => o.protocolo === protocoloBusca || o.numeroOs === protocoloBusca) ||
      ordensServicoLista[0]
    );
  }, [protocoloBusca, ordensServicoLista]);

  const avancarStatusSimulacao = (osId: string) => {
    if (!osRastreamentoAtual) return;
    const mapaTransicao: Record<string, { proximo: StatusOs; msg: string }> = {
      agendado_online: { proximo: "tecnico_alocado", msg: "Técnico homologado alocado com rota planejada." },
      tecnico_alocado: {
        proximo: "tecnico_a_caminho",
        msg: "Técnico saiu da base na Av. Brasil em direção ao imóvel.",
      },
      tecnico_a_caminho: { proximo: "no_local", msg: "Check-in GPS registrado: técnico chegou ao imóvel." },
      no_local: { proximo: "em_execucao", msg: "Checklist de segurança validado e ferramentas em operação." },
      em_execucao: {
        proximo: "concluido",
        msg: "Serviço finalizado com êxito! Laudo técnico e garantia de 90 dias emitidos.",
      },
    };
    const trans = mapaTransicao[osRastreamentoAtual.status];
    if (trans) {
      if (trans.proximo === "concluido") {
        finalizarOsComLaudo(osId, {
          parecerTecnico: `Serviço finalizado com êxito no bairro ${osRastreamentoAtual.bairro}. Testes de pressão e carga elétrica 220V aprovados conforme norma ABNT.`,
          materiaisUtilizados: ["Kit vedação reforçado", "Conectores antichama", "Parafusos estruturais zincados"],
          garantiaDias: 90,
          assinaturaTecnico: `${osRastreamentoAtual.tecnicoAlocado.nome} · Registro CFT-MT ${osRastreamentoAtual.tecnicoAlocado.matricula}`,
        });
      } else {
        atualizarStatusOs(osId, trans.proximo, trans.msg, `${osRastreamentoAtual.tecnicoAlocado.nome} (App Técnico)`);
      }
    }
  };
  const [_sucessoAgendamento, _setSucessoAgendamento] = useState<string | null>(null);
  // Pedido enviado ao atendimento da equipe (canal público do site, com protocolo do servidor).
  const [pedidoEnviado, setPedidoEnviado] = useState<{ protocolo: string } | null>(null);
  const [enviandoPedido, setEnviandoPedido] = useState(false);
  const [erroPedido, setErroPedido] = useState<string | null>(null);
  const [consentimentoContato, setConsentimentoContato] = useState(false);

  /** Envia o pedido ao atendimento (CRM) da equipe. Sem login; o servidor exige consentimento e devolve o protocolo. */
  const enviarPedidoResolve = async (dados: { nome: string; telefone: string; mensagem: string }) => {
    const r = await api.imobiliaria.publico.enviarPedido.mutate({
      site: SITE,
      tipo: "contato",
      nome: dados.nome,
      telefone: dados.telefone,
      mensagem: dados.mensagem.slice(0, 2000),
      consentimentoContato: true,
    });
    return r.protocolo;
  };
  const [modalPix, setModalPix] = useState<ServicoResolve | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [pixPago, setPixPago] = useState(false);
  const [_buscaTabela, _setBuscaTabela] = useState("");

  // Bairro selecionado em Tangará da Serra

  // Calculadora Inteligente de Orçamentos TGA
  const [_calcTipoImovel, _setCalcTipoImovel] = useState<"casa" | "apartamento" | "comercio" | "rural">("casa");
  const [calcItens, setCalcItens] = useState<{ id: string; qtd: number }[]>(() =>
    ehSimplificada
      ? []
      : [
          { id: "srv-002", qtd: 1 }, // Chuveiro elétrico 220V
          { id: "srv-024", qtd: 1 }, // Higienização de Ar Split
          { id: "srv-006", qtd: 1 }, // Torneira/sifão
        ],
  );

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

  // Mantém os preços do catálogo SINAPI ao selecionar um resultado da busca minimalista.
  const servicosDisponiveisParaCalculo = useMemo(() => {
    const mapa = new Map(SERVICOS_RESOLVE.map((servico) => [servico.id, servico]));
    if (ehSimplificada) {
      for (const item of catalogoGeral) {
        const servico = converterItemCatalogoParaServico(item);
        mapa.set(servico.id, servico);
      }
    }
    return mapa;
  }, [SERVICOS_RESOLVE, catalogoGeral, ehSimplificada]);

  // Totais da calculadora
  const resumoCalc = useMemo(() => {
    let subtotal = 0;
    let minutosTotal = 0;
    const itensDetalhados = calcItens.map((it) => {
      const srv = ehSimplificada
        ? servicosDisponiveisParaCalculo.get(it.id)
        : SERVICOS_RESOLVE.find((s) => s.id === it.id);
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

    const taxaDeslocamento = 0; // subtotal estimado sem frete; tarifa precisa ser consultada no ERP.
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
  }, [calcItens, SERVICOS_RESOLVE, ehSimplificada, servicosDisponiveisParaCalculo]);
  const _calcTotalComDescontoPix = resumoCalc.totalGeralPix;

  // Modal Pix Checkout
  const abrirCheckoutPix = (srv: ServicoResolve) => {
    setModalPix(srv);
    setPixCopiado(false);
    setPixPago(false);
  };

  // Campos do formulário de agendamento rápido
  const [nomeCliente, setNomeCliente] = useState("");
  const [telefoneCliente, setTelefoneCliente] = useState("");
  const [_tipoImovel, _setTipoImovel] = useState("casa");
  const [_dataDesejada, _setDataDesejada] = useState("");
  const [_turnoDesejado, _setTurnoDesejado] = useState("manha");
  const [_observacoes, _setObservacoes] = useState("");

  const servicosFiltrados = useMemo(() => {
    const queryLimpa = busca.trim();

    if (!queryLimpa) {
      if (categoriaAtiva === "todas") {
        return SERVICOS_RESOLVE;
      }
      if (categoriaAtiva === "outros") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "outros");
      }
      if (categoriaAtiva === "decks_madeira") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "decks_madeira");
      }
      if (categoriaAtiva === "marcenaria") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "marcenaria");
      }
      if (categoriaAtiva === "materiais_madeira") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "materiais_madeira");
      }
      if (categoriaAtiva === "sinapi_obras") {
        return catalogoGeral
          .filter((it) => it.tipo === "servico")
          .slice(0, 48)
          .map(converterItemCatalogoParaServico);
      }
      if (categoriaAtiva === "sinapi_materiais") {
        return catalogoGeral
          .filter((it) => it.tipo === "material")
          .slice(0, 48)
          .map(converterItemCatalogoParaServico);
      }
      return SERVICOS_RESOLVE.filter((s) => s.categoria === categoriaAtiva);
    }

    const queryNormGeral = normalizarTexto(queryLimpa);
    const tokens = extrairTokens(queryLimpa);

    // 1. Buscar nos serviços curados Resolve
    const resultadosResolve: { srv: ServicoResolve; score: number }[] = [];
    for (const srv of SERVICOS_RESOLVE) {
      const tituloNorm = normalizarTexto(srv.titulo);
      const descNorm = normalizarTexto(srv.descricao);
      const catNorm = normalizarTexto(srv.categoriaNome);
      const tagsNorm = srv.tags ? srv.tags.map(normalizarTexto).join(" ") : "";
      const ncmNorm = normalizarTexto(srv.ncm || "");

      let score = 0;
      let tokensMatch = 0;

      // Correspondência exata da consulta inteira
      if (tituloNorm.includes(queryNormGeral)) {
        score += 300;
      }
      if (descNorm.includes(queryNormGeral) || catNorm.includes(queryNormGeral)) {
        score += 180;
      }

      // Regras e sinônimos populares específicos de Tangará da Serra
      if (
        (queryNormGeral.includes("limpeza de ar") ||
          queryNormGeral.includes("limpeza ar") ||
          queryNormGeral.includes("higienizacao ar") ||
          queryNormGeral.includes("limpar ar")) &&
        (srv.id === "srv-024" || srv.categoria === "climatizacao")
      ) {
        score += srv.id === "srv-024" ? 600 : 250;
        tokensMatch = tokens.length;
      }

      if (
        (queryNormGeral.includes("ar condicionado") ||
          queryNormGeral.includes("ar split") ||
          queryNormGeral === "ar") &&
        srv.categoria === "climatizacao"
      ) {
        score += 350;
        tokensMatch = tokens.length;
      }

      if ((queryNormGeral.includes("poco") || queryNormGeral.includes("bomba")) && srv.categoria === "poco_bomba") {
        score += 350;
        tokensMatch = tokens.length;
      }

      if (
        (queryNormGeral.includes("chuveiro") || queryNormGeral.includes("220v")) &&
        (srv.id === "srv-002" || srv.categoria === "eletrica")
      ) {
        score += 350;
        tokensMatch = tokens.length;
      }

      if (
        (queryNormGeral.includes("diaria") ||
          queryNormGeral.includes("marido de aluguel") ||
          queryNormGeral.includes("horas")) &&
        srv.categoria === "diarias"
      ) {
        score += 350;
        tokensMatch = tokens.length;
      }

      for (const tok of tokens) {
        let m = false;
        if (tituloNorm.includes(tok)) {
          score += 40;
          m = true;
        }
        if (tagsNorm.includes(tok)) {
          score += 45;
          m = true;
        }
        if (descNorm.includes(tok)) {
          score += 20;
          m = true;
        }
        if (catNorm.includes(tok) || ncmNorm.includes(tok)) {
          score += 25;
          m = true;
        }
        if (m) tokensMatch++;
      }

      if (tokensMatch > 0 || score > 0) {
        if (tokensMatch === tokens.length) score += 100;
        score += 60; // bônus de qualidade Resolve
        resultadosResolve.push({ srv, score });
      }
    }

    // 2. Buscar no catálogo SINAPI-MT
    const resultadosSinapi = buscarCatalogo(catalogoGeral, queryLimpa, { limite: 80 }).map((res) => ({
      srv: converterItemCatalogoParaServico(res.item),
      score: res.score,
    }));

    const unificados = [...resultadosResolve, ...resultadosSinapi];
    unificados.sort((a, b) => b.score - a.score);

    const vistos = new Set<string>();
    const filtradosFinais: ServicoResolve[] = [];

    for (const { srv } of unificados) {
      if (!vistos.has(srv.id)) {
        vistos.add(srv.id);
        filtradosFinais.push(srv);
      }
    }

    // Garantir que a opção 'Outros Serviços Sob Medida' esteja sempre presente ao buscar
    const srvOutros = SERVICOS_RESOLVE.find((s) => s.id === "srv-outros-medida");
    if (srvOutros && !vistos.has(srvOutros.id)) {
      filtradosFinais.push(srvOutros);
    }

    if (abaFiltroBusca === "decks_marcenaria") {
      return filtradosFinais.filter(
        (s) =>
          s.categoria === "decks_madeira" ||
          s.categoria === "marcenaria" ||
          s.categoria === "materiais_madeira" ||
          s.tags?.some((t) =>
            ["deck", "marcenaria", "madeira", "cumaru", "stain", "dobradiça", "wpc", "pinus"].includes(t.toLowerCase()),
          ),
      );
    }
    if (abaFiltroBusca === "resolve") {
      return filtradosFinais.filter((s) => s.origemTipo === "resolve" || s.id.startsWith("srv-"));
    }
    if (abaFiltroBusca === "engenharia") {
      return filtradosFinais.filter((s) => s.origemTipo === "sinapi_servico");
    }
    if (abaFiltroBusca === "materiais") {
      return filtradosFinais.filter((s) => s.origemTipo === "sinapi_material");
    }
    if (abaFiltroBusca === "outros") {
      return filtradosFinais.filter((s) => s.categoria === "outros");
    }

    return filtradosFinais;
  }, [busca, categoriaAtiva, catalogoGeral, abaFiltroBusca, SERVICOS_RESOLVE]);

  // Estado do Drawer/Modal da Sacola de Orçamento
  const [modalSacolaAberta, setModalSacolaAberta] = useState(false);
  const [dropdownAberto, setDropdownAberto] = useState(false);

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
      {minimalista ? (
        <LojaResolveMinimalista
          servicos={servicosFiltrados}
          busca={busca}
          categoriaAtiva={categoriaAtiva}
          calcItens={calcItens}
          onBuscaChange={(valor) => setBusca(valor)}
          onCategoriaChange={(categoria) => setCategoriaAtiva(categoria)}
          onAlternarServico={(servico) => {
            if (servicosDisponiveisParaCalculo.has(servico.id)) toggleCalcItem(servico.id);
          }}
          onVerOrcamento={() => setModalSacolaAberta(true)}
          carregandoCatalogo={carregandoCatalogo}
          erroCatalogo={erroCatalogo}
          onTentarCatalogo={() => setTentativaCatalogo((atual) => atual + 1)}
          servicoPodeSerAdicionado={(servico) => servicosDisponiveisParaCalculo.has(servico.id)}
        />
      ) : moderna ? (
        <LojaResolveModerna
          servicos={servicosFiltrados}
          busca={busca}
          categoriaAtiva={categoriaAtiva}
          calcItens={calcItens}
          bairros={BAIRROS_TANGARA}
          bairroSelecionado={bairroSelecionado}
          onBairroChange={(bairroId) => setBairroSelecionadoId(bairroId)}
          onBuscaChange={(valor) => setBusca(valor)}
          onCategoriaChange={(categoria) => setCategoriaAtiva(categoria)}
          onAlternarServico={(servico) => {
            if (servicosDisponiveisParaCalculo.has(servico.id)) toggleCalcItem(servico.id);
          }}
          onVerOrcamento={() => setModalSacolaAberta(true)}
          carregandoCatalogo={carregandoCatalogo}
          erroCatalogo={erroCatalogo}
          onTentarCatalogo={() => setTentativaCatalogo((atual) => atual + 1)}
          servicoPodeSerAdicionado={(servico) => servicosDisponiveisParaCalculo.has(servico.id)}
        />
      ) : (
        <>
          {/* BARRA SUPERIOR INSTITUCIONAL GUIMARÃES */}
          <div
            style={{
              background: "#091e3a",
              color: "#94a3b8",
              fontSize: "12px",
              borderBottom: "1px solid rgba(255,255,255,0.1)",
              padding: "6px 20px",
            }}
          >
            <div
              style={{
                maxWidth: "1280px",
                margin: "0 auto",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <span style={{ color: "#ffffff", fontWeight: 700 }}>GRUPO GUIMARÃES</span>
                <span>·</span>
                <span>Tangará da Serra e Região · MT</span>
                <span>·</span>
                <span style={{ color: "#34d399", fontWeight: 700 }}>
                  ● 4 Técnicos na Região ({bairroSelecionado.nome})
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                <a href="tel:6533260000" style={{ color: "#cbd5e1", textDecoration: "none" }}>
                  📞 (65) 3326-0000
                </a>
                <a
                  href="https://wa.me/5565996604681"
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: "#38bdf8", textDecoration: "none", fontWeight: 700 }}
                >
                  💬 Plantão IA Guimaraes: (65) 99660-4681
                </a>
                <button
                  type="button"
                  onClick={() => setModalPortalParceiroAberto(true)}
                  style={{
                    background: "#047857",
                    color: "#ffffff",
                    border: "1px solid #34d399",
                    borderRadius: "6px",
                    padding: "3px 10px",
                    fontSize: "11px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <HardHat size={12} color="#fde047" />
                  <span>🔐 Login do Parceiro</span>
                </button>
                <Link to="/resolve/tecnico" style={{ color: "#fde047", textDecoration: "none", fontWeight: 800 }}>
                  📱 App do Técnico
                </Link>
                <Link
                  to="/plataforma/erp?area=visao_geral"
                  style={{ color: "#cbd5e1", textDecoration: "none", fontWeight: 600 }}
                >
                  Acesso ERP Backoffice →
                </Link>
              </div>
            </div>
          </div>

          {/* BARRA DE URGÊNCIA 24H TANGARÁ DA SERRA */}
          <div
            style={{
              background: "#b91c1c",
              color: "#ffffff",
              fontSize: "12px",
              fontWeight: 700,
              padding: "8px 20px",
            }}
          >
            <div
              style={{
                maxWidth: "1280px",
                margin: "0 auto",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    background: "#ffffff",
                    color: "#b91c1c",
                    fontSize: "10px",
                    fontWeight: 900,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    textTransform: "uppercase",
                  }}
                >
                  Urgência 24h TGA
                </span>
                <span>Cano Mestre Estourado SAMAE? Curto-Circuito após Temporal Energisa? Fechadura Travada?</span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <span style={{ color: "#fecaca" }}>⏱️ Chegada em até 25 minutos em Tangará</span>
                <a
                  href={`https://wa.me/5565996604681?text=${encodeURIComponent(`URGÊNCIA 24H TANGARÁ: Preciso de técnico emergencial agora no bairro ${bairroSelecionado.nome}!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    background: "#ffffff",
                    color: "#b91c1c",
                    padding: "4px 12px",
                    borderRadius: "6px",
                    fontWeight: 800,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    fontSize: "11px",
                  }}
                >
                  <AlertTriangle size={13} color="#b91c1c" /> Acionar Plantão 24h Agora
                </a>
              </div>
            </div>
          </div>

          {/* HEADER COM LOGO E BUSCA INTELIGENTE */}
          <header
            style={{
              position: "sticky",
              top: 0,
              zIndex: 100,
              background: "#ffffff",
              borderBottom: "1px solid #cbd5e1",
              boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
            }}
          >
            <div
              style={{
                maxWidth: "1280px",
                margin: "0 auto",
                padding: "12px 20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
              }}
            >
              {/* Logo e Nome */}
              <Link
                to="/loja-resolve"
                style={{ display: "flex", alignItems: "center", gap: "12px", textDecoration: "none" }}
              >
                <img
                  src="/assets/logo-resolve.png"
                  alt="Resolve Guimarães"
                  style={{ height: "46px", objectFit: "contain" }}
                />
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "18px", fontWeight: 900, color: "#091e3a", lineHeight: 1.1 }}>
                    Resolve Guimarães
                  </span>
                  <span style={{ fontSize: "11px", color: "#475569", fontWeight: 700, textTransform: "uppercase" }}>
                    Marido de Aluguel · Reformas · Tangará da Serra - MT
                  </span>
                </div>
              </Link>

              {/* BARRA DE BUSCA CENTRAL COM AUTOCOMPLETE DROPDOWN */}
              <div style={{ flex: "1 1 380px", maxWidth: "560px", position: "relative" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: "#f8fafc",
                    border: "2px solid #0284c7",
                    borderRadius: "10px",
                    padding: "8px 14px",
                    boxShadow: "0 2px 8px rgba(2,132,199,0.15)",
                  }}
                >
                  <Search
                    size={18}
                    color="#0284c7"
                    style={{ marginRight: 8, flexShrink: 0, cursor: "pointer" }}
                    onClick={() => {
                      setDropdownAberto(false);
                      const el = document.getElementById("catalogo");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                  />
                  <input
                    type="text"
                    value={busca}
                    onChange={(e) => {
                      setBusca(e.target.value);
                      setDropdownAberto(e.target.value.trim().length >= 2);
                    }}
                    onFocus={() => {
                      if (busca.trim().length >= 2) setDropdownAberto(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        setDropdownAberto(false);
                        const el = document.getElementById("catalogo");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }
                    }}
                    placeholder="O que você precisa consertar em Tangará? Ex: ar condicionado, poço, chuveiro..."
                    style={{
                      flex: 1,
                      border: "none",
                      outline: "none",
                      fontSize: "14px",
                      fontWeight: 600,
                      color: "#0f172a",
                      background: "transparent",
                    }}
                  />
                  {busca && (
                    <button
                      type="button"
                      onClick={() => {
                        setBusca("");
                        setDropdownAberto(false);
                      }}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b", padding: 4 }}
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>

                {/* FLOATING LIVE PREVIEW DROPDOWN */}
                {busca.trim().length >= 2 && dropdownAberto && (
                  <div
                    style={{
                      position: "absolute",
                      top: "calc(100% + 8px)",
                      left: 0,
                      width: "100%",
                      minWidth: "380px",
                      background: "#ffffff",
                      borderRadius: "14px",
                      border: "2px solid #0284c7",
                      boxShadow: "0 20px 45px rgba(15,23,42,0.3)",
                      zIndex: 9999,
                      padding: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderBottom: "1px solid #f1f5f9",
                        paddingBottom: "8px",
                        fontSize: "12px",
                        color: "#475569",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        🔍 Resultados imediatos para <strong style={{ color: "#0284c7" }}>"{busca}"</strong> (
                        {servicosFiltrados.length} encontrados):
                      </span>
                      <button
                        type="button"
                        onClick={() => setDropdownAberto(false)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                      >
                        <X size={14} />
                      </button>
                    </div>

                    {servicosFiltrados.slice(0, 4).map((srv) => {
                      const precoPix = Math.round(srv.preco * 0.95);
                      const selecionadoNaCalc = calcItens.some((it) => it.id === srv.id);
                      return (
                        <div
                          key={`drop-${srv.id}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                            gap: "10px",
                          }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span
                                style={{
                                  fontSize: "10px",
                                  fontWeight: 800,
                                  background: "#FFF7ED",
                                  color: "#0369a1",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  textTransform: "uppercase",
                                }}
                              >
                                {srv.categoriaNome}
                              </span>
                              <span style={{ fontSize: "11px", color: "#475569" }}>⏱️ {srv.tempoEstimado}</span>
                            </div>
                            <div
                              style={{
                                fontSize: "13px",
                                fontWeight: 800,
                                color: "#0f172a",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                marginTop: 2,
                              }}
                            >
                              {srv.titulo}
                            </div>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontSize: "14px", fontWeight: 900, color: "#0f172a" }}>R$ {srv.preco}</div>
                              <div style={{ fontSize: "11px", fontWeight: 800, color: "#16a34a" }}>
                                R$ {precoPix} Pix
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleCalcItem(srv.id)}
                              style={{
                                padding: "6px 10px",
                                borderRadius: "6px",
                                border: selecionadoNaCalc ? "1px solid #0284c7" : "1px solid #cbd5e1",
                                background: selecionadoNaCalc ? "#0284c7" : "#ffffff",
                                color: selecionadoNaCalc ? "#ffffff" : "#0f172a",
                                fontSize: "11px",
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              {selecionadoNaCalc ? "✓ Incluso" : "+ Orçamento"}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDropdownAberto(false);
                                iniciarAgendamentoServico(srv);
                              }}
                              style={{
                                padding: "6px 10px",
                                borderRadius: "6px",
                                border: "none",
                                background: "#0f172a",
                                color: "#ffffff",
                                fontSize: "11px",
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              Agendar
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setDropdownAberto(false);
                        const el = document.getElementById("catalogo");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                      style={{
                        marginTop: 4,
                        padding: "10px",
                        borderRadius: "8px",
                        background: "#0284c7",
                        color: "#ffffff",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <span>Ver todos os {servicosFiltrados.length} resultados no catálogo completo ↓</span>
                    </button>
                  </div>
                )}
              </div>

              {/* AÇÕES PRINCIPAIS DO TOPO: CARRINHO, CENTRAL DE OS, LOGIN DO PARCEIRO E CONTATO */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                {/* LINHA 1: CLIENTES - CARRINHO DE AGENDAMENTO, PEDIR QUALQUER SERVIÇO, CENTRAL DE OS & ATENDENTE */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setModalSacolaAberta(true)}
                    title="Abrir seu Carrinho de Orçamento e Agendamento"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "7px 13px",
                      borderRadius: "8px",
                      background:
                        calcItens.length > 0 ? "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" : "#f8fafc",
                      color: calcItens.length > 0 ? "#ffffff" : "#0f172a",
                      border: calcItens.length > 0 ? "1px solid #fdba74" : "1px solid #cbd5e1",
                      fontSize: "12px",
                      fontWeight: 900,
                      cursor: "pointer",
                      boxShadow: calcItens.length > 0 ? "0 4px 12px rgba(249,115,22,0.35)" : "none",
                    }}
                  >
                    <ShoppingCart size={15} color={calcItens.length > 0 ? "#ffffff" : "#f97316"} />
                    <span>Carrinho ({calcItens.length})</span>
                    {calcItens.length > 0 && (
                      <span
                        style={{
                          background: "rgba(0,0,0,0.22)",
                          padding: "2px 6px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 900,
                        }}
                      >
                        R$ {resumoCalc.totalGeralPix.toFixed(0)} · sem frete
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalQualquerServicoAberto(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "7px 12px",
                      borderRadius: "8px",
                      background: "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                      color: "#ffffff",
                      border: "1px solid #fdba74",
                      fontSize: "11px",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    <Sparkles size={13} color="#fde047" />
                    <span>Pedir Qualquer Serviço</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalCentralAberta(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "7px 11px",
                      borderRadius: "8px",
                      background: "#ffffff",
                      color: "#091e3a",
                      border: "1px solid #cbd5e1",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <Calendar size={13} color="#0284c7" />
                    <span>Central de OS ({ordensServicoLista.length})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalAtendenteAberto(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "7px 11px",
                      borderRadius: "8px",
                      background: "#f8fafc",
                      color: "#0f172a",
                      border: "1px solid #cbd5e1",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <UserCheck size={13} color="#0284c7" />
                    <span>Atendente</span>
                  </button>
                </div>

                {/* LINHA 2: PORTAL DO PARCEIRO (LOGIN), APP DO TÉCNICO, SEJA UM PARCEIRO & PLANTÃO WHATSAPP */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setModalPortalParceiroAberto(true)}
                    title="Login do Parceiro Prestador: Minhas OS, Peças do Almoxarifado, Faturamento e Agenda Completa"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "6px 12px",
                      borderRadius: "7px",
                      background: "#047857",
                      color: "#ffffff",
                      border: "1px solid #34d399",
                      fontSize: "11px",
                      fontWeight: 900,
                      cursor: "pointer",
                      boxShadow: "0 2px 8px rgba(4,120,87,0.3)",
                    }}
                  >
                    <Wrench size={13} color="#fde047" />
                    <span>🔐 Portal do Parceiro (Login)</span>
                  </button>

                  <Link
                    to="/resolve/tecnico"
                    title="Abrir Aplicativo Mobile de Campo do Técnico"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "6px 11px",
                      borderRadius: "7px",
                      background: "#0f172a",
                      color: "#fde047",
                      border: "1px solid #475569",
                      fontSize: "11px",
                      fontWeight: 800,
                      textDecoration: "none",
                    }}
                  >
                    <span>📱 App do Técnico</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setModalParceiroAberto(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "6px 11px",
                      borderRadius: "7px",
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "1px solid #38bdf8",
                      fontSize: "11px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <HardHat size={13} color="#f59e0b" />
                    <span>Seja um Parceiro</span>
                  </button>

                  <a
                    href="https://wa.me/5565996604681?text=Olá!%20Gostaria%20de%20solicitar%20um%20serviço%20da%20Resolve%20Casa%20Nova%20em%20Tangará%20da%20Serra."
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "6px 11px",
                      borderRadius: "7px",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      textDecoration: "none",
                    }}
                  >
                    <MessageCircle size={13} />
                    <span>Plantão IA: (65) 99660-4681</span>
                  </a>
                </div>
              </div>
            </div>
          </header>

          {/* HERO BANNER VIBRANTE COM CONTRASTE WCAG AAA E MASCOTE BOB */}
          <section
            style={{
              background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
              color: "#ffffff",
              padding: "48px 24px 56px",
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
                {/* Lado Esquerdo: Mensagem e Garantias */}
                <div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "rgba(56, 189, 248, 0.2)",
                      border: "1px solid rgba(56, 189, 248, 0.5)",
                      padding: "5px 14px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: 800,
                      color: "#38bdf8",
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginBottom: "16px",
                    }}
                  >
                    <Sparkles size={14} /> Soluções Residenciais, Comerciais & Rurais em Tangará da Serra
                  </div>

                  {/* TÍTULO H1 COM CONTRASTE BRANCO PURO VIBRANTE (CORRIGIDO) */}
                  <h1
                    style={{
                      fontSize: "38px",
                      fontWeight: 900,
                      margin: "0 0 16px",
                      lineHeight: 1.15,
                      letterSpacing: "-0.02em",
                      color: "#ffffff",
                      textShadow: "0 2px 14px rgba(0,0,0,0.6)",
                    }}
                  >
                    <span style={{ color: "#38bdf8" }}>Do poço artesiano</span> ao{" "}
                    <span style={{ color: "#38bdf8" }}>ar condicionado</span>: em Tangará da Serra, a Guimarães
                    Construtora <span style={{ color: "#facc15" }}>Resolve</span>.
                  </h1>

                  <p
                    style={{
                      fontSize: "16px",
                      color: "#f1f5f9",
                      lineHeight: 1.6,
                      margin: "0 0 24px",
                      fontWeight: 500,
                    }}
                  >
                    Serviço completo de marido de aluguel e reformas para{" "}
                    <strong style={{ color: "#ffffff" }}>
                      casas, apartamentos, condomínios, lojas na Av. Brasil e chácaras
                    </strong>
                    . Especialistas em bombas de poço, calcário, poeira vermelha, ar split para 42°C, telhados
                    anti-temporal, elétrica Energisa-MT e hidráulica SAMAE. Tabela de preços clara, nota fiscal e{" "}
                    <strong style={{ color: "#ffffff" }}>garantia formal de 90 dias</strong>.
                  </p>

                  {/* 3 Cards de Destaque com Fundo Translúcido e Texto Branco */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "12px",
                    }}
                  >
                    <div
                      style={{
                        background: "rgba(255,255,255,0.12)",
                        borderRadius: "10px",
                        padding: "12px 14px",
                        border: "1px solid rgba(255,255,255,0.25)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontWeight: 800,
                          fontSize: "13px",
                          color: "#ffffff",
                        }}
                      >
                        <ShieldCheck size={17} color="#34d399" /> Garantia 90 Dias
                      </div>
                      <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "3px", fontWeight: 500 }}>
                        Certificado e nota fiscal em cada chamado.
                      </div>
                    </div>

                    <div
                      style={{
                        background: "rgba(255,255,255,0.12)",
                        borderRadius: "10px",
                        padding: "12px 14px",
                        border: "1px solid rgba(255,255,255,0.25)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontWeight: 800,
                          fontSize: "13px",
                          color: "#ffffff",
                        }}
                      >
                        <Clock size={17} color="#38bdf8" /> Chegada em ~{bairroSelecionado.tempoMedioMin} min
                      </div>
                      <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "3px", fontWeight: 500 }}>
                        Tempo médio no bairro {bairroSelecionado.nome}.
                      </div>
                    </div>

                    <div
                      style={{
                        background: "rgba(255,255,255,0.12)",
                        borderRadius: "10px",
                        padding: "12px 14px",
                        border: "1px solid rgba(255,255,255,0.25)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          fontWeight: 800,
                          fontSize: "13px",
                          color: "#ffffff",
                        }}
                      >
                        <Zap size={17} color="#fbbf24" /> Padrão Energisa & SAMAE
                      </div>
                      <div style={{ fontSize: "11px", color: "#cbd5e1", marginTop: "3px", fontWeight: 500 }}>
                        Técnicos certificados NR-10 e NR-35.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lado Direito: Card do Mascote 3D 'Resolve Bob' com Speech Bubble */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    background: "radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 70%)",
                    borderRadius: "24px",
                    padding: "24px",
                    border: "1px solid rgba(255,255,255,0.25)",
                    backdropFilter: "blur(8px)",
                  }}
                >
                  <img
                    src="/assets/mascote-resolve.png"
                    alt="Resolve Bob - Especialista Guimarães Construtora"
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
                      background: "#ffffff",
                      color: "#0f172a",
                      padding: "10px 18px",
                      borderRadius: "20px",
                      fontWeight: 900,
                      fontSize: "14px",
                      marginTop: "12px",
                      boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    ⭐ <span>Olá! Eu sou o Bob, técnico da Guimarães Construtora em TGA!</span>
                  </div>

                  <div style={{ fontSize: "12px", color: "#cbd5e1", marginTop: "8px", fontWeight: 500 }}>
                    Equipe uniformizada, com ferramentas homologadas e identificação.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* SELETOR DE BAIRRO HIPERLOCALIZADO */}
          <div
            style={{
              background: "#ffffff",
              borderBottom: "1px solid #cbd5e1",
              padding: "16px 20px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                maxWidth: "1280px",
                margin: "0 auto",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    background: "#FFF7ED",
                    color: "#0369a1",
                    borderRadius: "8px",
                    padding: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                    Selecione seu Bairro em Tangará da Serra para estimativa precisa:
                  </div>
                  <div style={{ fontSize: "12px", color: "#475569" }}>
                    Frete e deslocamento sujeitos à tabela cadastrada no ERP e à conferência de cobertura pela equipe.
                  </div>
                </div>
              </div>

              <select
                value={bairroSelecionadoId}
                onChange={(e) => handleMudarBairro(e.target.value)}
                style={{
                  padding: "10px 16px",
                  borderRadius: "10px",
                  border: "2px solid #0284c7",
                  background: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 700,
                  color: "#0f172a",
                  cursor: "pointer",
                  outline: "none",
                }}
              >
                {BAIRROS_TANGARA.map((b) => (
                  <option key={b.id} value={b.id}>
                    📍 {b.nome} ({b.zona}) · {b.tempoMedioMin} min · Frete pela tabela ERP
                  </option>
                ))}
              </select>
            </div>
          </div>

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
                    fontWeight: 800,
                    color: "#c2410c",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Tabela de Preços Transparente
                </span>
                <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 0" }}>
                  Catálogo de Serviços em Tangará da Serra
                </h2>
              </div>

              <div style={{ fontSize: "13px", color: "#334155" }}>
                Exibindo <strong>{servicosFiltrados.length}</strong> serviços cadastrados para{" "}
                <strong>{bairroSelecionado.nome}</strong>
              </div>
            </div>

            <div
              style={{
                marginBottom: 24,
                padding: "12px 16px",
                borderRadius: 10,
                border: erroCatalogoErp ? "1px solid #fecaca" : "1px solid #FED7AA",
                background: erroCatalogoErp ? "#fff1f2" : "#f0f9ff",
                color: erroCatalogoErp ? "#9f1239" : "#075985",
                fontSize: 13,
              }}
            >
              {carregandoCatalogoErp ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Loader2 size={15} className="resolve-spin" /> Carregando itens publicados pelo Catálogo ERP…
                </span>
              ) : erroCatalogoErp ? (
                <span>
                  Catálogo ERP indisponível no momento: {erroCatalogoErp} A loja atual continua disponível com os
                  serviços cadastrados localmente.
                </span>
              ) : catalogoErpPublico.length === 0 ? (
                <span>Nenhum item público do Catálogo ERP foi publicado para esta loja.</span>
              ) : (
                <span>
                  {catalogoErpPublico.length} item(ns) do <strong>Catálogo ERP</strong> publicado(s). Dados fiscais
                  desses itens não são exibidos nem inferidos nesta vitrine.
                </span>
              )}
            </div>

            {/* Banner Destaque: Decks & Marcenaria Especializada */}
            <div
              style={{
                background: "linear-gradient(135deg, #451a03 0%, #78350f 100%)",
                color: "#ffffff",
                borderRadius: "16px",
                padding: "18px 24px",
                marginBottom: "24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
                boxShadow: "0 4px 14px rgba(69, 26, 3, 0.2)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: "32px" }}>🪵</span>
                <div>
                  <div style={{ fontSize: "16px", fontWeight: 800 }}>
                    Novidade: Decks de Madeira, Marcenaria Especializada & Peças Técnicas
                  </div>
                  <div style={{ fontSize: "13px", color: "#fed7aa" }}>
                    Construção e restauração de decks em cumaru, ipê e madeira plástica WPC para piscinas, reparos de
                    móveis planejados, dobradiças com amortecedor slow, corrediças 45kg e venda de insumos com entrega
                    imediata em Tangará da Serra.
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    setCategoriaAtiva("decks_madeira");
                    setBusca("");
                  }}
                  style={{
                    background: "#f59e0b",
                    color: "#451a03",
                    border: "none",
                    fontWeight: 800,
                    fontSize: "13px",
                    padding: "8px 16px",
                    borderRadius: "10px",
                    cursor: "pointer",
                  }}
                >
                  🪵 Decks de Madeira
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCategoriaAtiva("marcenaria");
                    setBusca("");
                  }}
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    color: "#ffffff",
                    border: "1px solid rgba(255,255,255,0.3)",
                    fontWeight: 700,
                    fontSize: "13px",
                    padding: "8px 16px",
                    borderRadius: "10px",
                    cursor: "pointer",
                  }}
                >
                  🪚 Marcenaria & Móveis
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCategoriaAtiva("materiais_madeira");
                    setBusca("");
                  }}
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    color: "#ffffff",
                    border: "1px solid rgba(255,255,255,0.3)",
                    fontWeight: 700,
                    fontSize: "13px",
                    padding: "8px 16px",
                    borderRadius: "10px",
                    cursor: "pointer",
                  }}
                >
                  📦 Insumos & Peças
                </button>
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

            {/* Banner de Feedback da Busca Inteligente */}
            {busca && (
              <div
                style={{
                  background: "#f0f9ff",
                  border: "1px solid #FED7AA",
                  borderRadius: "14px",
                  padding: "16px 20px",
                  marginBottom: "28px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0369a1", marginBottom: 3 }}>
                    🔎 Resultado da Busca Inteligente para "{busca}"
                  </div>
                  <div style={{ fontSize: "12px", color: "#0284c7" }}>
                    Exibindo <strong>{servicosFiltrados.length}</strong> itens do catálogo.{" "}
                    {referenciaSinapi
                      ? `Referência SINAPI ${referenciaSinapi.uf} ${referenciaSinapi.mes}: ${referenciaSinapi.total.toLocaleString("pt-BR")} itens (fonte: ${referenciaSinapi.fonte}).`
                      : "Tabela SINAPI ainda não carregada pela equipe."}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                  {(
                    [
                      { id: "todos", label: "Todos" },
                      { id: "decks_marcenaria", label: "🪵 Decks & Marcenaria" },
                      { id: "resolve", label: "Pacotes Resolve" },
                      { id: "engenharia", label: "Obras SINAPI" },
                      { id: "materiais", label: "Materiais" },
                      { id: "outros", label: "⚡ Outros" },
                    ] as const
                  ).map((tab) => {
                    const ativo = abaFiltroBusca === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAbaFiltroBusca(tab.id)}
                        style={{
                          padding: "5px 12px",
                          borderRadius: "14px",
                          border: ativo ? "1px solid #0284c7" : "1px solid #cbd5e1",
                          background: ativo ? "#0284c7" : "#ffffff",
                          color: ativo ? "#ffffff" : "#334155",
                          fontSize: "12px",
                          fontWeight: ativo ? 700 : 500,
                          cursor: "pointer",
                        }}
                      >
                        {tab.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setBusca("");
                      setAbaFiltroBusca("todos");
                    }}
                    style={{
                      padding: "5px 10px",
                      borderRadius: "14px",
                      border: "1px solid #fecaca",
                      background: "#fff1f2",
                      color: "#e11d48",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <X size={12} /> Limpar
                  </button>
                </div>
              </div>
            )}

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
                const ehCatalogoErp = srv.origemLabel === "Catálogo ERP";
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
                      {ehCatalogoErp && srv.imagemUrl && (
                        <img
                          src={srv.imagemUrl}
                          alt={srv.titulo}
                          loading="lazy"
                          style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 10, marginBottom: 14 }}
                        />
                      )}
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
                            fontWeight: 800,
                            textTransform: "uppercase",
                            letterSpacing: "0.03em",
                            color:
                              srv.categoria === "outros"
                                ? "#581c87"
                                : srv.origemTipo === "sinapi_material"
                                  ? "#065f46"
                                  : srv.origemTipo === "sinapi_servico"
                                    ? "#9a3412"
                                    : "#075985",
                            background:
                              srv.categoria === "outros"
                                ? "#f3e8ff"
                                : srv.origemTipo === "sinapi_material"
                                  ? "#d1fae5"
                                  : srv.origemTipo === "sinapi_servico"
                                    ? "#ffedd5"
                                    : "#FFF7ED",
                            border:
                              srv.categoria === "outros"
                                ? "1px solid #d8b4fe"
                                : srv.origemTipo === "sinapi_material"
                                  ? "1px solid #a7f3d0"
                                  : srv.origemTipo === "sinapi_servico"
                                    ? "1px solid #fed7aa"
                                    : "1px solid #FED7AA",
                            padding: "4px 10px",
                            borderRadius: "12px",
                          }}
                        >
                          {srv.categoria === "outros" ? "⚡ Sob Medida / Outros" : srv.categoriaNome}
                        </span>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 5,
                            fontSize: "12px",
                            color: "#1e293b",
                            fontWeight: 700,
                          }}
                        >
                          <Clock size={13} color="#0284c7" />
                          <span>{srv.tempoEstimado}</span>
                        </div>
                      </div>

                      <h3
                        style={{
                          fontSize: "16px",
                          fontWeight: 800,
                          color: "#0f172a",
                          margin: "0 0 8px",
                          lineHeight: 1.3,
                        }}
                      >
                        {srv.titulo}
                      </h3>

                      <p
                        style={{
                          fontSize: "13px",
                          color: "#334155",
                          lineHeight: 1.5,
                          margin: "0 0 12px",
                          fontWeight: 500,
                        }}
                      >
                        {srv.descricao}
                      </p>

                      {ehCatalogoErp ? (
                        <div
                          style={{
                            background: "#eff6ff",
                            border: "1px solid #bfdbfe",
                            borderRadius: "8px",
                            padding: "9px 12px",
                            marginBottom: "14px",
                            fontSize: "11px",
                            color: "#1e3a8a",
                            display: "flex",
                            flexDirection: "column",
                            gap: 3,
                          }}
                        >
                          <strong>Origem: Catálogo ERP</strong>
                          <span>Dados fiscais não informados para esta vitrine.</span>
                        </div>
                      ) : (
                        /* Linha Fiscal & Contábil Oficial dos catálogos que já possuem este contrato. */
                        <div
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: "8px",
                            padding: "9px 12px",
                            marginBottom: "14px",
                            fontSize: "11px",
                            color: "#0f172a",
                            display: "flex",
                            flexDirection: "column",
                            gap: 3,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span>
                              <strong style={{ color: "#0369a1" }}>NCM:</strong> {srv.ncm || "9999.99.99"}
                            </span>
                            <span>
                              <strong style={{ color: "#0369a1" }}>LC 116:</strong> {srv.lc116 || "07.02"}
                            </span>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span>
                              <strong style={{ color: "#0369a1" }}>CNAE:</strong> {srv.cnae || "4330-4/99"}
                            </span>
                            <span>
                              <strong style={{ color: "#047857" }}>ISSQN Tangará:</strong> {srv.issqn ?? 2}% · CFOP{" "}
                              {srv.cfop || "5.933"}
                            </span>
                          </div>
                        </div>
                      )}

                      <div style={{ marginBottom: 16 }}>
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#0f172a",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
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
                            gap: 5,
                          }}
                        >
                          {srv.incluso.slice(0, 3).map((item) => (
                            <li
                              key={item}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                                fontSize: "12px",
                                color: "#1e293b",
                                fontWeight: 600,
                              }}
                            >
                              <CheckCircle2 size={14} color="#15803d" style={{ flexShrink: 0 }} />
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
                          <span style={{ fontSize: "11px", color: "#475569", fontWeight: 700 }}>A partir de</span>
                          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a" }}>R$ {srv.preco}</div>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              color: "#166534",
                              fontWeight: 800,
                              background: "#dcfce7",
                              border: "1px solid #bbf7d0",
                              padding: "2px 7px",
                              borderRadius: "4px",
                              display: "inline-block",
                            }}
                          >
                            5% OFF no Pix
                          </span>
                          <div style={{ fontSize: "15px", fontWeight: 900, color: "#15803d", marginTop: 2 }}>
                            R$ {precoPix} à vista
                          </div>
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
                            border: selecionadoNaCalc ? "1.5px solid #0284c7" : "1.5px solid #cbd5e1",
                            background: selecionadoNaCalc ? "#0284c7" : "#ffffff",
                            color: selecionadoNaCalc ? "#ffffff" : "#0f172a",
                            fontSize: "13px",
                            fontWeight: 800,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            boxShadow: selecionadoNaCalc ? "0 4px 12px rgba(2,132,199,0.35)" : "none",
                            transition: "all 0.15s ease",
                          }}
                        >
                          {selecionadoNaCalc ? (
                            <CheckCircle2 size={15} color="#ffffff" />
                          ) : (
                            <Plus size={15} color="#0f172a" />
                          )}
                          <span>{selecionadoNaCalc ? "✓ No Orçamento" : "+ Orçamento"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => iniciarAgendamentoServico(srv)}
                          style={{
                            padding: "10px 16px",
                            borderRadius: "8px",
                            border: "none",
                            background: "#0f172a",
                            color: "#ffffff",
                            fontSize: "13px",
                            fontWeight: 800,
                            cursor: "pointer",
                            boxShadow: "0 2px 8px rgba(15,23,42,0.2)",
                            transition: "all 0.15s ease",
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

            {/* Card Destaque: Outros Serviços Sob Medida */}
            <div
              style={{
                marginTop: "48px",
                background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
                borderRadius: "20px",
                padding: "36px 32px",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "24px",
                boxShadow: "0 20px 40px -10px rgba(15,23,42,0.3)",
              }}
            >
              <div style={{ maxWidth: "720px" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#f97316",
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                  }}
                >
                  Opção "Outros" · Serviços Sob Medida
                </span>
                <h3 style={{ fontSize: "24px", fontWeight: 900, margin: "8px 0 10px", color: "#ffffff" }}>
                  Não encontrou o que procurava em nosso catálogo?
                </h3>
                <p style={{ fontSize: "14px", color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
                  Atendemos absolutamente <strong>qualquer reparo ou reforma</strong> em Tangará da Serra. Desde uma
                  simples troca de lâmpadas até obras estruturais pesadas. Envie a descrição do que você precisa para
                  receber visita técnica rápida e orçamento prévio sem compromisso!
                </p>
                <div style={{ marginTop: 12, fontSize: "12px", color: "#475569" }}>
                  📋 Registro Fiscal: LC 116 Subitem 07.05 · CNAE 4330-4/99 · ISSQN 2,00% Tangará da Serra · CFOP 5.933
                  · Garantia 90 dias
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  const srvOutros = SERVICOS_RESOLVE.find((s) => s.id === "srv-outros-medida") || SERVICOS_RESOLVE[0]!;
                  iniciarAgendamentoServico(srvOutros);
                }}
                style={{
                  padding: "16px 28px",
                  borderRadius: "12px",
                  border: "none",
                  background: "#f97316",
                  color: "#ffffff",
                  fontSize: "15px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 10px 20px rgba(249,115,22,0.35)",
                  whiteSpace: "nowrap",
                }}
              >
                ⚡ Descrever Meu Reparo / Chamar Técnico
              </button>
            </div>

            {/* ========================================================= */}
            {/* SEÇÃO 4: DIAGNÓSTICO INTERATIVO POR AMBIENTE (CLEAN)      */}
            {/* ========================================================= */}

            {/* ========================================================= */}
            {/* SEÇÃO 3.5: CONTRATAÇÃO POR PERÍODO / MARIDO DE ALUGUEL    */}
            {/* ========================================================= */}
            <section id="diarias" style={{ marginTop: "70px", paddingTop: "40px", borderTop: "2px solid #e2e8f0" }}>
              <div style={{ textAlign: "center", marginBottom: "36px" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#c2410c",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    background: "#ffedd5",
                    padding: "4px 12px",
                    borderRadius: "16px",
                    border: "1px solid #fed7aa",
                    display: "inline-block",
                    marginBottom: "8px",
                  }}
                >
                  Contratação por Período · Multitarefa em Tangará da Serra
                </span>
                <h2 style={{ fontSize: "30px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
                  Precisa de Vários Consertos no Mesmo Dia? Contrate por Horas ou Diária
                </h2>
                <p style={{ fontSize: "15px", color: "#334155", maxWidth: "680px", margin: "0 auto", lineHeight: 1.6 }}>
                  Um especialista experiente e homologado da Resolve Guimarães à sua disposição para realizar uma lista
                  completa de reparos com ferramentas industriais, segurança, laudo e garantia formal de 90 dias.
                </p>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
                  gap: "24px",
                  marginBottom: "40px",
                }}
              >
                {[
                  {
                    id: "diaria-2h",
                    titulo: "Pacote 2 Horas Rápidas",
                    subtitulo: "Ideal para 1 a 3 pequenos consertos pontuais no imóvel.",
                    preco: 140,
                    precoPix: 133,
                    destaque: "Express",
                    corDestaque: "#0284c7",
                    inclusos: [
                      "Troca de até 3 lâmpadas / interruptores / tomadas",
                      "Regulagem de fechadura ou torneira pingando",
                      "Fixação de quadros, prateleiras ou varão de cortina",
                      "Emissão de NFS-e Tangará da Serra inclusa",
                    ],
                  },
                  {
                    id: "diaria-4h",
                    titulo: "Pacote 4 Horas · Meio Período",
                    subtitulo: "O pacote mais vendido para mudanças e revisões residenciais.",
                    preco: 250,
                    precoPix: 237,
                    destaque: "Mais Popular para Mudanças",
                    corDestaque: "#16a34a",
                    inclusos: [
                      "4 horas corridas multitarefa sem limite de itens",
                      "Instalação de suporte de TV articulado + chuveiros",
                      "Revisão de quadro de disjuntores e teste de fuga de corrente",
                      "Regulagem de portas, gavetas e dobradiças de armários",
                      "Garantia formal de 90 dias em contrato",
                    ],
                  },
                  {
                    id: "diaria-8h",
                    titulo: "Diária Master Completa · 8 Horas",
                    subtitulo: "Um técnico exclusivo no seu imóvel durante o dia todo.",
                    preco: 450,
                    precoPix: 427,
                    destaque: "Melhor Custo-Benefício",
                    corDestaque: "#ea580c",
                    inclusos: [
                      "8 horas exclusivas de técnico sênior no local",
                      "Ferramental industrial completo (furadeiras, escadas, multímetro)",
                      "Reparos elétricos, hidráulicos, pintura e alvenaria leve",
                      "Laudo técnico formal de conformidade predial",
                      "Deslocamento 100% grátis em toda Tangará da Serra",
                    ],
                  },
                ].map((pacote) => (
                  <div
                    key={pacote.id}
                    style={{
                      background: "#ffffff",
                      borderRadius: "18px",
                      border: "2px solid #cbd5e1",
                      padding: "28px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      boxShadow: "0 10px 25px -5px rgba(15,23,42,0.06)",
                      position: "relative",
                      transition: "all 0.2s ease",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "inline-block",
                          background: `${pacote.corDestaque}18`,
                          border: `1px solid ${pacote.corDestaque}50`,
                          color: pacote.corDestaque,
                          fontSize: "11px",
                          fontWeight: 800,
                          padding: "4px 10px",
                          borderRadius: "14px",
                          textTransform: "uppercase",
                          letterSpacing: "0.05em",
                          marginBottom: "12px",
                        }}
                      >
                        {pacote.destaque}
                      </div>

                      <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                        {pacote.titulo}
                      </h3>
                      <p
                        style={{
                          fontSize: "13px",
                          color: "#334155",
                          margin: "0 0 18px",
                          lineHeight: 1.5,
                          fontWeight: 500,
                        }}
                      >
                        {pacote.subtitulo}
                      </p>

                      <div
                        style={{
                          borderTop: "1px solid #f1f5f9",
                          borderBottom: "1px solid #f1f5f9",
                          padding: "16px 0",
                          marginBottom: "18px",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#0f172a",
                            textTransform: "uppercase",
                            marginBottom: 8,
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
                            gap: 6,
                          }}
                        >
                          {pacote.inclusos.map((inc) => (
                            <li
                              key={inc}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 8,
                                fontSize: "12px",
                                color: "#1e293b",
                                fontWeight: 600,
                              }}
                            >
                              <CheckCircle2 size={15} color="#15803d" style={{ flexShrink: 0 }} />
                              <span>{inc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                          marginBottom: 16,
                        }}
                      >
                        <div>
                          <span style={{ fontSize: "11px", color: "#475569", fontWeight: 700 }}>Valor do pacote</span>
                          <div style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a" }}>R$ {pacote.preco}</div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              color: "#166534",
                              fontWeight: 800,
                              background: "#dcfce7",
                              border: "1px solid #bbf7d0",
                              padding: "2px 7px",
                              borderRadius: "4px",
                              display: "inline-block",
                            }}
                          >
                            5% OFF no Pix
                          </span>
                          <div style={{ fontSize: "16px", fontWeight: 900, color: "#15803d", marginTop: 2 }}>
                            R$ {pacote.precoPix} à vista
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            const srvDiaria = SERVICOS_RESOLVE.find((s) => s.id === "srv-003") || SERVICOS_RESOLVE[0]!;
                            iniciarAgendamentoServico(srvDiaria);
                          }}
                          style={{
                            flex: 1,
                            padding: "12px",
                            borderRadius: "10px",
                            border: "none",
                            background: "#0f172a",
                            color: "#ffffff",
                            fontSize: "13px",
                            fontWeight: 800,
                            cursor: "pointer",
                            boxShadow: "0 4px 12px rgba(15,23,42,0.2)",
                            transition: "all 0.15s ease",
                          }}
                        >
                          Agendar {pacote.titulo.split("·")[0]}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ========================================================= */}
            {/* SEÇÃO 3.6: 4 PILARES DE GARANTIA E CONFIANÇA GUIMARÃES     */}
            {/* ========================================================= */}
            <section
              style={{
                marginTop: "60px",
                background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
                borderRadius: "24px",
                padding: "44px 36px",
                color: "#ffffff",
                boxShadow: "0 20px 45px -10px rgba(9,30,58,0.35)",
              }}
            >
              <div style={{ textAlign: "center", maxWidth: "780px", margin: "0 auto 36px" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#6ee7b7",
                    background: "rgba(16,185,129,0.2)",
                    border: "1px solid rgba(52,211,153,0.4)",
                    padding: "4px 14px",
                    borderRadius: "20px",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    display: "inline-block",
                    marginBottom: "10px",
                  }}
                >
                  Compromisso Inegociável com Tangará da Serra
                </span>
                <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#ffffff", margin: "6px 0 10px" }}>
                  Por que a Resolve Guimarães é a Escolha Mais Segura para o seu Imóvel?
                </h2>
                <p style={{ fontSize: "15px", color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
                  Acabe com técnicos sumidos, orçamentos inflados e serviços sem nota. Nós operamos com padrões
                  corporativos e garantia jurídica em cada reparo realizado.
                </p>
              </div>

              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}
              >
                {[
                  {
                    icone: "🛡️",
                    titulo: "Garantia Formal de 90 a 120 Dias",
                    desc: "Se qualquer vazamento ou problema elétrico reincidir no prazo de garantia, retornamos em até 24h sem custo de mão de obra.",
                  },
                  {
                    icone: "📄",
                    titulo: "100% dos Serviços com NFS-e",
                    desc: "Emissão fiscal automática junto à Prefeitura de Tangará da Serra (MT) com código de tributação 07.02 e recolhimento legal de ISSQN.",
                  },
                  {
                    icone: "👷",
                    titulo: "Técnicos com NR-10 & NR-35",
                    desc: "Profissionais registrados, uniformizados, com antecedentes criminais checados e laudo formal de segurança emitido.",
                  },
                  {
                    icone: "⚡",
                    titulo: "Preço Fixo & 5% OFF no Pix",
                    desc: "Tabela pública clara baseada nos índices oficiais SINAPI-MT. Você aprova o orçamento antes de iniciar e não paga surpresas.",
                  },
                ].map((pilar) => (
                  <div
                    key={pilar.titulo}
                    style={{
                      background: "rgba(255,255,255,0.08)",
                      borderRadius: "16px",
                      padding: "22px",
                      border: "1px solid rgba(255,255,255,0.15)",
                    }}
                  >
                    <div style={{ fontSize: "28px", marginBottom: "12px" }}>{pilar.icone}</div>
                    <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#ffffff", margin: "0 0 8px" }}>
                      {pilar.titulo}
                    </h3>
                    <p style={{ fontSize: "13px", color: "#cbd5e1", lineHeight: 1.5, margin: 0 }}>{pilar.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="diagnostico" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
              <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#f97316", textTransform: "uppercase" }}>
                  Diagnóstico Rápido
                </span>
                <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
                  Onde está o problema no seu imóvel?
                </h2>
                <p style={{ color: "#334155", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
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
                        <div style={{ fontSize: "12px", color: "#334155", lineHeight: 1.5, marginBottom: 14 }}>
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
                          <span style={{ fontSize: "11px", color: "#334155" }}>Estimado</span>
                          <div style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>R$ {prob.preco}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => adicionarServicoPeloId(prob.servicoId)}
                          style={{
                            padding: "7px 14px",
                            borderRadius: "6px",
                            border: "none",
                            background: "#0284c7",
                            fontSize: "12px",
                            fontWeight: 800,
                            color: "#ffffff",
                            cursor: "pointer",
                            boxShadow: "0 2px 6px rgba(2,132,199,0.3)",
                          }}
                        >
                          + Incluir no Orçamento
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
                <p style={{ color: "#334155", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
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
                        <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 20px" }}>{p.subtitulo}</p>

                        <div style={{ marginBottom: "20px" }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                            <span style={{ fontSize: "14px", fontWeight: 700, color: "#334155" }}>R$</span>
                            <span style={{ fontSize: "36px", fontWeight: 900, color: "#0f172a" }}>
                              {p.precoMensal.toFixed(2).replace(".", ",")}
                            </span>
                            <span style={{ fontSize: "13px", color: "#334155" }}>/mês</span>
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
            {/* SEÇÃO 6: RASTREAMENTO EM TEMPO REAL DE OS & PROTOCOLO     */}
            {/* ========================================================= */}
            <section
              id="rastreamento"
              style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}
            >
              <div
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "16px",
                  padding: "40px 28px",
                  boxShadow: "0 4px 20px rgba(15, 23, 42, 0.04)",
                }}
              >
                <div style={{ textAlign: "center", maxWidth: "640px", margin: "0 auto 28px" }}>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      color: "#0284c7",
                      fontSize: "12px",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      marginBottom: 8,
                    }}
                  >
                    <MapPin size={15} />
                    <span>Rastreamento de Ordem de Serviço · Tangará da Serra (MT)</span>
                  </div>
                  <h2 style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>
                    Acompanhe sua Ordem de Serviço em Tempo Real
                  </h2>
                  <p style={{ fontSize: "14px", color: "#334155", margin: 0 }}>
                    Digite o protocolo (ex.: <strong>CN-1811-6490</strong>, <strong>RES-382E5C</strong> ou{" "}
                    <strong>OS-2026-914</strong>) para consultar o status do chamado, técnico designado, linha do tempo
                    e garantia de 90 dias.
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 10,
                    maxWidth: "560px",
                    margin: "0 auto 16px",
                  }}
                >
                  <input
                    type="text"
                    value={protocoloBusca}
                    onChange={(e) => setProtocoloBusca(e.target.value.toUpperCase())}
                    placeholder="Ex: CN-1811-6490, RES-382E5C ou OS-2026-914"
                    style={{
                      flex: 1,
                      padding: "12px 16px",
                      borderRadius: "10px",
                      border: "1px solid #cbd5e1",
                      fontSize: "14px",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setModalCentralAberta(true)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "10px",
                      border: "1px solid #0284c7",
                      background: "#f0f9ff",
                      color: "#0284c7",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Ver Central de OS
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    gap: 8,
                    flexWrap: "wrap",
                    marginBottom: 28,
                    fontSize: "12px",
                    color: "#334155",
                  }}
                >
                  <span style={{ alignSelf: "center", fontWeight: 700 }}>Atalhos no sistema:</span>
                  {ordensServicoLista.slice(0, 4).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setProtocoloBusca(o.protocolo)}
                      style={{
                        padding: "4px 10px",
                        borderRadius: "20px",
                        border: "1px solid #cbd5e1",
                        background: protocoloBusca === o.protocolo ? "#0f172a" : "#f8fafc",
                        color: protocoloBusca === o.protocolo ? "#ffffff" : "#334155",
                        fontWeight: 700,
                        cursor: "pointer",
                        fontSize: "12px",
                      }}
                    >
                      {o.numeroOs} · {o.protocolo} ({o.bairro})
                    </button>
                  ))}
                </div>

                {osRastreamentoAtual && (
                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "14px",
                      padding: "28px",
                      maxWidth: "840px",
                      margin: "0 auto",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: 12,
                        borderBottom: "1px solid #e2e8f0",
                        paddingBottom: 16,
                        marginBottom: 20,
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span style={{ fontSize: "18px", fontWeight: 900, color: "#0f172a" }}>
                            {osRastreamentoAtual.numeroOs}
                          </span>
                          <span
                            style={{
                              fontSize: "12px",
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: "12px",
                              background: "#e2e8f0",
                              color: "#475569",
                            }}
                          >
                            Prot: {osRastreamentoAtual.protocolo}
                          </span>
                        </div>
                        <div style={{ fontSize: "13px", color: "#334155" }}>
                          Cliente: <strong>{osRastreamentoAtual.clienteNome}</strong> · Tel:{" "}
                          {osRastreamentoAtual.clienteTelefone}
                        </div>
                        <div style={{ fontSize: "13px", color: "#334155" }}>
                          Local:{" "}
                          <strong>
                            {osRastreamentoAtual.endereco}, {osRastreamentoAtual.numero}
                          </strong>{" "}
                          · Bairro {osRastreamentoAtual.bairro}
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 14px",
                            borderRadius: "20px",
                            fontSize: "13px",
                            fontWeight: 800,
                            background:
                              osRastreamentoAtual.status === "concluido"
                                ? "#dcfce7"
                                : osRastreamentoAtual.status === "em_execucao"
                                  ? "#fef3c7"
                                  : "#dbeafe",
                            color:
                              osRastreamentoAtual.status === "concluido"
                                ? "#15803d"
                                : osRastreamentoAtual.status === "em_execucao"
                                  ? "#b45309"
                                  : "#1d4ed8",
                          }}
                        >
                          {osRastreamentoAtual.status === "concluido" && "✓ Serviço Concluído com Laudo"}
                          {osRastreamentoAtual.status === "em_execucao" && "⚙ Em Execução Técnica no Local"}
                          {osRastreamentoAtual.status === "no_local" && "📍 Técnico Chegou ao Imóvel (GPS)"}
                          {osRastreamentoAtual.status === "tecnico_a_caminho" && "🚗 Técnico em Deslocamento"}
                          {osRastreamentoAtual.status === "tecnico_alocado" && "👷 Técnico Alocado · Rota Confirmada"}
                          {osRastreamentoAtual.status === "agendado_online" && "📅 Agendado Online · Confirmado"}
                        </div>
                        <div style={{ fontSize: "12px", color: "#334155", marginTop: 4 }}>
                          Agendado para: <strong>{osRastreamentoAtual.dataAgendada}</strong> (
                          {osRastreamentoAtual.slotHorario})
                        </div>
                      </div>
                    </div>

                    {/* Card do Técnico Homologado */}
                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "12px",
                        padding: "16px",
                        display: "flex",
                        alignItems: "center",
                        gap: 16,
                        marginBottom: 24,
                        flexWrap: "wrap",
                      }}
                    >
                      <img
                        src={osRastreamentoAtual.tecnicoAlocado.fotoUrl}
                        alt={osRastreamentoAtual.tecnicoAlocado.nome}
                        style={{ width: "54px", height: "54px", borderRadius: "50%", objectFit: "cover" }}
                      />
                      <div style={{ flex: 1 }}>
                        <div
                          style={{ fontSize: "11px", fontWeight: 700, color: "#f97316", textTransform: "uppercase" }}
                        >
                          Técnico Especialista Homologado
                        </div>
                        <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                          {osRastreamentoAtual.tecnicoAlocado.nome} · Reg.{" "}
                          {osRastreamentoAtual.tecnicoAlocado.matricula}
                        </div>
                        <div style={{ fontSize: "12px", color: "#334155" }}>
                          {osRastreamentoAtual.tecnicoAlocado.especialidade} · Viatura:{" "}
                          {osRastreamentoAtual.tecnicoAlocado.veiculo} ({osRastreamentoAtual.tecnicoAlocado.placa})
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "flex-end",
                            gap: 4,
                            color: "#ea580c",
                            fontWeight: 700,
                            fontSize: "13px",
                          }}
                        >
                          <Star size={14} fill="#ea580c" />
                          <span>{osRastreamentoAtual.tecnicoAlocado.avaliacao}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setModalPortalParceiroAberto(true)}
                          style={{
                            marginTop: 6,
                            background: "#047857",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "6px",
                            padding: "5px 10px",
                            fontSize: "11px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          🔐 Portal do Parceiro
                        </button>
                      </div>
                    </div>

                    {/* Linha do Tempo */}
                    <div style={{ marginBottom: 20 }}>
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 800,
                          color: "#334155",
                          marginBottom: 12,
                          textTransform: "uppercase",
                        }}
                      >
                        Linha do Tempo de Atendimento
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {osRastreamentoAtual.historico.map((h, i) => (
                          <div
                            key={`${h.dataHora}-${h.status}`}
                            style={{ display: "flex", gap: 12, alignItems: "flex-start", fontSize: "13px" }}
                          >
                            <div
                              style={{
                                width: "22px",
                                height: "22px",
                                borderRadius: "50%",
                                background: i === osRastreamentoAtual.historico.length - 1 ? "#16a34a" : "#cbd5e1",
                                color: "#ffffff",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 700,
                                flexShrink: 0,
                                marginTop: 2,
                              }}
                            >
                              ✓
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                                <span style={{ fontWeight: 700, color: "#0f172a" }}>{h.descricao}</span>
                                <span style={{ fontSize: "11px", color: "#475569" }}>{h.dataHora}</span>
                              </div>
                              <span style={{ fontSize: "12px", color: "#334155" }}>
                                Registrado por: {h.responsavel}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 12,
                        borderTop: "1px solid #e2e8f0",
                        paddingTop: 16,
                      }}
                    >
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        {osRastreamentoAtual.status !== "concluido" && (
                          <button
                            type="button"
                            onClick={() => avancarStatusSimulacao(osRastreamentoAtual.id)}
                            style={{
                              padding: "8px 14px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              color: "#0f172a",
                              fontSize: "12px",
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <Sparkles size={14} color="#f97316" />
                            <span>Avançar Etapa da OS</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setOsParaValidarComprovante(osRastreamentoAtual);
                            setModalValidarComprovanteAberto(true);
                          }}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "8px",
                            border: "1px solid #0284c7",
                            background: "#f0f9ff",
                            color: "#0369a1",
                            fontSize: "12px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          Validar Comprovante Pix c/ IA
                        </button>
                      </div>
                      <a
                        href={`https://wa.me/5565996604681?text=${encodeURIComponent(
                          `Olá Guimaraes! Quero acompanhar minha Ordem de Serviço ${osRastreamentoAtual.numeroOs} (Protocolo ${osRastreamentoAtual.protocolo}).`,
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          padding: "9px 16px",
                          borderRadius: 8,
                          background: "#16a34a",
                          color: "#fff",
                          fontWeight: 800,
                          fontSize: "12px",
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <MessageCircle size={14} />
                        <span>Falar com Guimaraes IA no WhatsApp</span>
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </section>
            <AvaliacoesResolve />

            {/* ========================================================= */}
            {/* SEÇÃO 6.6: SIMULADOR INTELIGENTE 360 DE REFORMA & OBRA    */}
            {/* ========================================================= */}
            <section
              id="simulador-360"
              style={{ marginTop: "70px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}
            >
              <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#16a34a",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                  }}
                >
                  Cálculo Instantâneo em 1 Clique
                </span>
                <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
                  Simulador Inteligente de Reforma & Manutenção 360
                </h2>
                <p style={{ fontSize: "14px", color: "#334155", maxWidth: "600px", margin: "0 auto" }}>
                  Selecione o tipo de imóvel e o pacote desejado para obter na hora uma estimativa precisa com 5% de
                  desconto no Pix.
                </p>
              </div>

              <div
                style={{
                  background: "#ffffff",
                  borderRadius: 20,
                  border: "1px solid #e2e8f0",
                  padding: "32px",
                  maxWidth: "960px",
                  margin: "0 auto",
                  boxShadow: "0 10px 30px rgba(15,23,42,0.04)",
                }}
              >
                {/* 1. Escolha do Tipo de Imóvel */}
                <div style={{ marginBottom: 24 }}>
                  <label
                    style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 }}
                  >
                    1. Selecione o Tipo do seu Imóvel:
                  </label>
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}
                  >
                    {[
                      { id: "apartamento", label: "Apartamento", desc: "Condomínio vertical" },
                      { id: "casa", label: "Casa / Sobrado", desc: "Residencial urbano" },
                      { id: "comercio", label: "Loja / Escritório", desc: "Comércio Av. Brasil" },
                      { id: "rural", label: "Chácara / Fazenda", desc: "Atendimento rural MT" },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSimuladorTipo(item.id as typeof simuladorTipo)}
                        style={{
                          padding: "12px 14px",
                          borderRadius: 10,
                          border: simuladorTipo === item.id ? "2px solid #0284c7" : "1px solid #cbd5e1",
                          background: simuladorTipo === item.id ? "#f0f9ff" : "#ffffff",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 14,
                            color: simuladorTipo === item.id ? "#0284c7" : "#0f172a",
                          }}
                        >
                          {item.label}
                        </div>
                        <div style={{ fontSize: 11, color: "#334155" }}>{item.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Escolha do Pacote de Serviços */}
                <div style={{ marginBottom: 24 }}>
                  <label
                    style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 }}
                  >
                    2. Selecione o Pacote de Serviços Desejado:
                  </label>
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}
                  >
                    {[
                      {
                        id: "eletrica",
                        titulo: "Revisão Elétrica Preventiva",
                        desc: "Quadro DIN + 2 Chuveiros + Tomadas",
                        preco: 380,
                        tempo: "3h",
                        tec: "Carlos Eduardo (Eletricista)",
                      },
                      {
                        id: "hidraulica",
                        titulo: "Revisão Hidráulica Total",
                        desc: "Válvula Hydra + Torneiras + Desentupimento",
                        preco: 320,
                        tempo: "2h 30min",
                        tec: "Lucas Silveira (Hidráulica)",
                      },
                      {
                        id: "climatizacao",
                        titulo: "Combo Ar Split (2 Unidades)",
                        desc: "Higienização profunda + Recarga Gás R410A",
                        preco: 420,
                        tempo: "3h",
                        tec: "Carlos Eduardo (Climatização)",
                      },
                      {
                        id: "marido",
                        titulo: "Diária de Marido de Aluguel",
                        desc: "8 horas multitarefa livre (reparos, TV, cortinas)",
                        preco: 450,
                        tempo: "8h (Diária)",
                        tec: "Lucas Silveira (Multitarefa)",
                      },
                      {
                        id: "pintura",
                        titulo: "Pintura & Emassamento",
                        desc: "Reparo de trincas + Pintura Suvinil de 2 cômodos",
                        preco: 580,
                        tempo: "1 a 2 dias",
                        tec: "Valdir Fernandes (Acabamentos)",
                      },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSimuladorPacote(item.id as typeof simuladorPacote)}
                        style={{
                          padding: "14px",
                          borderRadius: 12,
                          border: simuladorPacote === item.id ? "2px solid #16a34a" : "1px solid #cbd5e1",
                          background: simuladorPacote === item.id ? "#f0fdf4" : "#ffffff",
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 800,
                            fontSize: 13,
                            color: simuladorPacote === item.id ? "#16a34a" : "#0f172a",
                          }}
                        >
                          {item.titulo}
                        </div>
                        <div style={{ fontSize: 11, color: "#334155", margin: "4px 0 6px" }}>{item.desc}</div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 14, fontWeight: 900, color: "#0f172a" }}>R$ {item.preco},00</span>
                          <span style={{ fontSize: 11, color: "#334155" }}>⏱️ {item.tempo}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Resumo da Simulação & Botão de Agendamento */}
                {(() => {
                  const tabela = {
                    eletrica: {
                      preco: 380,
                      horas: "3h",
                      tec: "Carlos Eduardo",
                      nome: "Revisão Elétrica Preventiva (Quadro DIN + Chuveiros + Tomadas)",
                    },
                    hidraulica: {
                      preco: 320,
                      horas: "2h 30min",
                      tec: "Lucas Silveira",
                      nome: "Revisão Hidráulica Total (Válvula Hydra + Torneiras + Desentupimento)",
                    },
                    climatizacao: {
                      preco: 420,
                      horas: "3h",
                      tec: "Carlos Eduardo",
                      nome: "Combo Climatização Split (Higienização + Carga Gás R410A)",
                    },
                    marido: {
                      preco: 450,
                      horas: "8h (Diária)",
                      tec: "Lucas Silveira",
                      nome: "Diária de Marido de Aluguel (8h Livres de Reparos Gerais)",
                    },
                    pintura: {
                      preco: 580,
                      horas: "1 a 2 dias",
                      tec: "Valdir Fernandes",
                      nome: "Pintura & Emassamento Acrílico com Suvinil",
                    },
                  }[simuladorPacote];

                  const descPix = Number((tabela.preco * 0.05).toFixed(2));
                  const totalPix = Number((tabela.preco - descPix).toFixed(2));

                  return (
                    <div
                      style={{
                        background: "#0f172a",
                        borderRadius: 14,
                        padding: "20px 24px",
                        color: "#ffffff",
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 16,
                      }}
                    >
                      <div>
                        <span style={{ fontSize: 11, color: "#38bdf8", fontWeight: 700, textTransform: "uppercase" }}>
                          Estimativa Consolidada para Tangará da Serra
                        </span>
                        <div style={{ fontSize: 16, fontWeight: 900, margin: "2px 0 4px" }}>{tabela.nome}</div>
                        <div style={{ fontSize: 12, color: "#475569" }}>
                          Técnico Especialista: <strong>{tabela.tec}</strong> · Tempo estimado:{" "}
                          <strong>{tabela.horas}</strong>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                        <div style={{ textAlign: "right" }}>
                          <div style={{ fontSize: 12, color: "#475569", textDecoration: "line-through" }}>
                            R$ {tabela.preco.toFixed(2).replace(".", ",")}
                          </div>
                          <div style={{ fontSize: 24, fontWeight: 900, color: "#4ade80" }}>
                            R$ {totalPix.toFixed(2).replace(".", ",")}
                          </div>
                          <div style={{ fontSize: 11, color: "#86efac", fontWeight: 700 }}>5% OFF no Pix à vista</div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const srv = SERVICOS_RESOLVE[0]!;
                            setServicoSelecionado(srv);
                            setServicosAgendando([
                              {
                                id: `sim-${simuladorPacote}`,
                                titulo: tabela.nome,
                                categoria: "reparos",
                                precoUnitario: totalPix,
                                quantidade: 1,
                                tempoEstimadoMinutos: 180,
                              },
                            ]);
                            setPassoAgendamento(2);
                            setModalAgendamento(true);
                          }}
                          style={{
                            background: "#f97316",
                            color: "#ffffff",
                            padding: "14px 22px",
                            borderRadius: 10,
                            border: "none",
                            fontSize: 14,
                            fontWeight: 900,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                          }}
                        >
                          <Calendar size={18} /> Agendar com 1 Clique
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </section>

            {/* ========================================================= */}
            {/* SEÇÃO 7: PERGUNTAS FREQUENTES & GARANTIA (CLEAN)          */}
            {/* ========================================================= */}
            {/* ========================================================= */}
            {/* SEÇÃO: SEJA UM PRESTADOR PARCEIRO DA GUIMARÃES RESOLVE   */}
            {/* ========================================================= */}
            <section
              id="seja-parceiro"
              style={{
                marginTop: "80px",
                padding: "48px 32px",
                borderRadius: "16px",
                background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
                color: "#ffffff",
                boxShadow: "0 10px 30px rgba(9,30,58,0.25)",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: "-40px",
                  bottom: "-40px",
                  opacity: 0.08,
                  transform: "rotate(-15deg)",
                  pointerEvents: "none",
                }}
              >
                <HardHat size={320} color="#ffffff" />
              </div>

              <div style={{ maxWidth: "800px", position: "relative", zIndex: 1 }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "rgba(56,189,248,0.2)",
                    border: "1px solid rgba(56,189,248,0.4)",
                    padding: "4px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: 800,
                    color: "#38bdf8",
                    marginBottom: "12px",
                  }}
                >
                  <HardHat size={14} color="#f59e0b" />
                  Credenciamento de Profissionais & Empreiteiros · Tangará da Serra (MT)
                </div>

                <h2 style={{ fontSize: "30px", fontWeight: 900, margin: "0 0 12px", lineHeight: "1.2" }}>
                  <span style={{ color: "#ffffff" }}>Seja um Prestador Parceiro Homologado da Resolve Guimarães</span>
                </h2>

                <p style={{ fontSize: "15px", color: "#FFF7ED", lineHeight: "1.6", margin: "0 0 24px" }}>
                  Você é eletricista, encanador, pedreiro, pintor, técnico de climatização ou montador? Venha prestar
                  serviços para a maior imobiliária e construtora de Tangará da Serra. Tenha fluxo contínuo de chamados,
                  receba repasses semanais pontuais via Pix e gerencie tudo pelo aplicativo de celular.
                </p>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "14px",
                    marginBottom: "28px",
                  }}
                >
                  <div style={{ background: "rgba(255,255,255,0.1)", padding: "14px", borderRadius: "10px" }}>
                    <div style={{ fontWeight: 800, color: "#38bdf8", fontSize: "14px", marginBottom: "4px" }}>
                      💰 Repasses Pontuais via Pix
                    </div>
                    <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
                      Pagamentos garantidos semanalmente sem atrasos ou inadimplência.
                    </div>
                  </div>

                  <div style={{ background: "rgba(255,255,255,0.1)", padding: "14px", borderRadius: "10px" }}>
                    <div style={{ fontWeight: 800, color: "#f59e0b", fontSize: "14px", marginBottom: "4px" }}>
                      📱 App do Técnico no Celular
                    </div>
                    <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
                      Aceite ordens de serviço, consulte rotas e envie fotos pelo WhatsApp e App.
                    </div>
                  </div>

                  <div style={{ background: "rgba(255,255,255,0.1)", padding: "14px", borderRadius: "10px" }}>
                    <div style={{ fontWeight: 800, color: "#4ade80", fontSize: "14px", marginBottom: "4px" }}>
                      🏗️ Suporte da Construtora
                    </div>
                    <div style={{ fontSize: "12px", color: "#e2e8f0" }}>
                      Descontos em materiais e suporte técnico de engenharia para grandes reformas.
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => setModalParceiroAberto(true)}
                    style={{
                      background: "linear-gradient(135deg, #16a34a, #15803d)",
                      color: "#ffffff",
                      border: "none",
                      padding: "14px 28px",
                      borderRadius: "10px",
                      fontWeight: 900,
                      fontSize: "14px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      boxShadow: "0 4px 15px rgba(22,163,74,0.4)",
                    }}
                  >
                    <HardHat size={18} />
                    Quero me Cadastrar como Prestador Parceiro
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalPortalParceiroAberto(true)}
                    style={{
                      background: "#091e3a",
                      color: "#38bdf8",
                      border: "1px solid #38bdf8",
                      padding: "14px 24px",
                      borderRadius: "10px",
                      fontWeight: 900,
                      fontSize: "14px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      boxShadow: "0 4px 15px rgba(9,30,58,0.35)",
                    }}
                  >
                    <Wrench size={18} color="#f59e0b" />🔐 Já sou Parceiro · Acessar Meu Portal (Login)
                  </button>

                  <Link
                    to="/resolve/tecnico"
                    style={{
                      background: "rgba(15,23,42,0.7)",
                      color: "#fde047",
                      border: "1px solid rgba(253,224,71,0.4)",
                      padding: "13px 20px",
                      borderRadius: "10px",
                      fontWeight: 800,
                      fontSize: "13px",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    📱 Abrir App Mobile do Técnico
                  </Link>

                  <a
                    href="https://wa.me/5565996604681?text=Olá!%20Sou%20prestador%20de%20serviço%20em%20Tangará%20da%20Serra%20e%20gostaria%20de%20saber%20mais%20sobre%20a%20parceria%20com%20a%20Resolve%20Casa%20Nova."
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      background: "rgba(255,255,255,0.12)",
                      color: "#ffffff",
                      border: "1px solid rgba(255,255,255,0.3)",
                      padding: "13px 22px",
                      borderRadius: "10px",
                      fontWeight: 700,
                      fontSize: "13px",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MessageCircle size={16} />
                    Dúvidas pelo WhatsApp
                  </a>
                </div>
              </div>
            </section>

            <section id="faq" style={{ marginTop: "80px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
              <div style={{ textAlign: "center", marginBottom: "32px" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#16a34a", textTransform: "uppercase" }}>
                  Transparência & Confiança
                </span>
                <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
                  Dúvidas Frequentes sobre a Resolve Guimarães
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
                        {aberto ? <ChevronUp size={18} color="#f97316" /> : <ChevronDown size={18} color="#475569" />}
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
                  <div style={{ fontSize: "12px", color: "#475569" }}>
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
                <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, margin: 0 }}>
                  Resolve Guimarães · Marido de Aluguel e Reformas Prediais. Unidade oficial do Grupo Guimarães
                  Construtora com atendimento em Tangará da Serra e região do Médio-Norte.
                </p>
              </div>

              <div>
                <div style={{ fontWeight: 800, fontSize: "14px", color: "#ffffff", marginBottom: 12 }}>
                  Atendimento Tangará da Serra
                </div>
                <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 6px" }}>
                  📍 Base Central: Av. Brasil, 450-W, Centro
                </p>
                <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 6px" }}>📞 Fone: (65) 3326-0000</p>
                <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 6px" }}>
                  💬 WhatsApp Plantão & IA Guimaraes: (65) 99660-4681
                </p>
                <p style={{ fontSize: "13px", color: "#475569", margin: 0 }}>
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
                    → Plataforma Imóveis Guimarães Construtora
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
                color: "#334155",
              }}
            >
              <div>© 2026 Resolve Guimarães · Todos os direitos reservados. Tangará da Serra - MT.</div>
              <div>Kytto Sovereign Platform</div>
            </div>
          </footer>
        </>
      )}
      {/* Resumo do orçamento: vale para as três versões da loja (antes só abria na versão clássica). */}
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
            role="dialog"
            aria-modal="true"
            aria-labelledby="resolve-resumo-orcamento"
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
              aria-label="Fechar resumo do orçamento"
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#475569",
              }}
            >
              <X size={20} />
            </button>

            <h3
              id="resolve-resumo-orcamento"
              style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}
            >
              Resumo do orçamento
            </h3>
            <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 20px" }}>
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
                    <div style={{ fontSize: "11px", color: "#334155" }}>R$ {it.precoUnit} cada</div>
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
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        cursor: "pointer",
                        padding: 4,
                      }}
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
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#334155" }}>
                <span>Subtotal da mão de obra:</span>
                <span>R$ {resumoCalc.subtotal}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#334155" }}>
                <span>Deslocamento ({bairroSelecionado.nome}):</span>
                <span>Sob consulta (não incluído)</span>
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
              <button
                type="button"
                onClick={iniciarAgendamentoSacola}
                style={{
                  padding: "13px",
                  borderRadius: "10px",
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: "14px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  transition: "background 0.2s",
                }}
              >
                <Calendar size={18} color="#f97316" />
                <span>Agendar Serviços Online (Autônomo & Rápido)</span>
              </button>
              <a
                href={`https://wa.me/5565996604681?text=${encodeURIComponent(
                  `Olá! Montei um orçamento na Loja Resolve Guimarães em Tangará da Serra:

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

      {/* MODAL DE AGENDAMENTO AUTÔNOMO MULTI-PASSOS */}
      {modalAgendamento && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(6px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              maxWidth: "560px",
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "24px 28px",
              position: "relative",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
            }}
          >
            <button
              type="button"
              onClick={() => setModalAgendamento(false)}
              style={{
                position: "absolute",
                top: 18,
                right: 18,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#475569",
              }}
            >
              <X size={20} />
            </button>

            {/* Indicador Clean de Etapas */}
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#f97316", textTransform: "uppercase" }}>
                  Agendamento Autônomo Online
                </span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                  Etapa {passoAgendamento} de 5
                </span>
              </div>
              <div style={{ display: "flex", gap: 4, height: 4, background: "#f1f5f9", borderRadius: 2 }}>
                {[1, 2, 3, 4, 5].map((st) => (
                  <div
                    key={st}
                    style={{
                      flex: 1,
                      height: "100%",
                      borderRadius: 2,
                      background: st <= passoAgendamento ? "#f97316" : "#e2e8f0",
                      transition: "background 0.2s",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* ETAPA 1: Confirmação de Serviços e Imóvel */}
            {passoAgendamento === 1 && (
              <div>
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                  1. Serviços Selecionados & Imóvel
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
                  Confira os reparos que serão executados pela equipe especializada.
                </p>

                {/* Lista de Serviços e Insumos */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                  {servicosAgendando.map((s, idx) => (
                    <div
                      key={`${s.id}-${s.categoria}-${s.titulo}`}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 14px",
                        background: s.categoria === "sinapi_materiais" ? "#f0fdf4" : "#f8fafc",
                        borderRadius: "8px",
                        border: s.categoria === "sinapi_materiais" ? "1px solid #bbf7d0" : "1px solid #e2e8f0",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                          {s.quantidade}x {s.titulo}
                        </div>
                        {s.categoria === "sinapi_materiais" && (
                          <span style={{ fontSize: "10px", fontWeight: 700, color: "#16a34a" }}>
                            📦 Insumo original transportado na Viatura
                          </span>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#16a34a" }}>
                          {s.categoria === "sob_consulta" ? "Sob consulta" : `R$ ${s.precoUnitario * s.quantidade}`}
                        </div>
                        {servicosAgendando.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setServicosAgendando(servicosAgendando.filter((_, i) => i !== idx))}
                            title="Remover item do agendamento"
                            style={{
                              background: "none",
                              border: "none",
                              color: "#ef4444",
                              cursor: "pointer",
                              padding: "2px",
                            }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Insumos Homologados Recomendados para a Viatura Levar */}
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        color: "#15803d",
                        display: "flex",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Boxes size={14} /> Peças & Insumos Homologados na Viatura (Opcional):
                    </span>
                    <span style={{ fontSize: "11px", color: "#166534", fontWeight: 600 }}>Pronta-entrega em TGA</span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                    {[
                      { id: "mat-fita-auto", titulo: "Fita Autofusão 3M Scotch 23", preco: 38 },
                      { id: "mat-reparo-hydra", titulo: "Kit Reparo Válvula Hydra Max Deca", preco: 65 },
                      { id: "mat-disjuntor-din", titulo: "Disjuntor DIN 20A/40A Schneider", preco: 48 },
                      { id: "mat-pu40-selante", titulo: "Selante PU 40 Calhas Quartzolit", preco: 40 },
                      { id: "mat-fita-asfalto", titulo: "Fita Asfáltica Vedatudo 20cm", preco: 100 },
                      { id: "mat-capacitor-split", titulo: "Capacitor 35uF Motor/Split", preco: 35 },
                    ].map((item) => {
                      const jaAdicionado = servicosAgendando.some((s) => s.id === item.id);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (jaAdicionado) {
                              setServicosAgendando(servicosAgendando.filter((s) => s.id !== item.id));
                            } else {
                              setServicosAgendando([
                                ...servicosAgendando,
                                {
                                  id: item.id,
                                  titulo: item.titulo,
                                  categoria: "sinapi_materiais",
                                  precoUnitario: item.preco,
                                  quantidade: 1,
                                  tempoEstimadoMinutos: 0,
                                },
                              ]);
                            }
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "6px 8px",
                            borderRadius: "6px",
                            border: jaAdicionado ? "2px solid #16a34a" : "1px solid #cbd5e1",
                            background: jaAdicionado ? "#dcfce7" : "#ffffff",
                            fontSize: "11px",
                            fontWeight: jaAdicionado ? 800 : 600,
                            color: jaAdicionado ? "#15803d" : "#334155",
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <span
                            style={{
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              maxWidth: "160px",
                            }}
                          >
                            {jaAdicionado ? "✓ " : "+ "}
                            {item.titulo}
                          </span>
                          <span style={{ fontWeight: 800, color: "#16a34a", whiteSpace: "nowrap" }}>
                            +R$ {item.preco}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tipo de Imóvel */}
                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 6 }}
                  >
                    Tipo de Imóvel em Tangará da Serra
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
                    {(["Casa", "Apartamento", "Comércio", "Condomínio", "Rural"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setTipoImovelAgendamento(t)}
                        style={{
                          padding: "8px",
                          borderRadius: "6px",
                          border: tipoImovelAgendamento === t ? "2px solid #0f172a" : "1px solid #cbd5e1",
                          background: tipoImovelAgendamento === t ? "#f8fafc" : "#ffffff",
                          fontWeight: tipoImovelAgendamento === t ? 800 : 500,
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Observações adicionais */}
                <div style={{ marginBottom: 20 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    Detalhes do Problema (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={detalhesProblema}
                    onChange={(e) => setDetalhesProblema(e.target.value)}
                    placeholder="Ex: Barulho estranho no compressor do ar; vazamento começou ontem..."
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setPassoAgendamento(2)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Continuar: Informar Endereço →
                </button>
              </div>
            )}

            {/* ETAPA 2: Endereço & Bairro */}
            {passoAgendamento === 2 && (
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    margin: "0 0 4px",
                  }}
                >
                  <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                    2. Localização do Atendimento
                  </h3>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: infoCepBrasil ? (infoCepBrasil.atendidoPresencial ? "#059669" : "#b45309") : "#E0531A",
                      background: infoCepBrasil
                        ? infoCepBrasil.atendidoPresencial
                          ? "#ecfdf5"
                          : "#fef3c7"
                        : "#f0f9ff",
                      padding: "2px 8px",
                      borderRadius: 4,
                      border: infoCepBrasil
                        ? infoCepBrasil.atendidoPresencial
                          ? "1px solid #a7f3d0"
                          : "1px solid #fde68a"
                        : "1px solid #FED7AA",
                    }}
                  >
                    {infoCepBrasil
                      ? infoCepBrasil.atendidoPresencial
                        ? "Tangará da Serra - MT (TGA) · Presencial"
                        : `${infoCepBrasil.cidade} - ${infoCepBrasil.uf} · Atendimento Presencial Exclusivo TGA`
                      : "Tangará da Serra - MT (TGA)"}
                  </span>
                </div>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 14px" }}>
                  Informe qualquer CEP do Brasil. O sistema autocompleta logradouro e bairro oficiais dos Correios e
                  SEFAZ, com atendimento presencial exclusivo em Tangará da Serra (MT).
                </p>

                {/* LINHA 1: CEP (Busca Nacional e Catálogo MT / TGA) */}
                <div
                  style={{
                    marginBottom: 14,
                    background: "#f8fafc",
                    padding: "14px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                  }}
                >
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}
                  >
                    <label
                      style={{
                        fontSize: "12px",
                        fontWeight: 800,
                        color: "#0f172a",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <MapPin size={15} color="#E0531A" />
                      <span>CEP do Imóvel (Qualquer lugar do Brasil ou MT) *</span>
                    </label>
                    <span style={{ fontSize: "11px", fontWeight: 600, color: "#64748b" }}>
                      Faixa Presencial TGA: 78300-000 a 78309-999
                    </span>
                  </div>

                  <div style={{ display: "flex", gap: 8, alignItems: "stretch", marginBottom: 8 }}>
                    <div style={{ flex: 1 }}>
                      <input
                        type="text"
                        inputMode="numeric"
                        required
                        value={cepImovel}
                        onChange={(e) => handleMudarCep(e.target.value)}
                        placeholder="Ex: 01310-100 ou 78300-060"
                        maxLength={9}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: cepValidoTga ? "2px solid #E0531A" : "2px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#0f172a",
                          boxSizing: "border-box",
                          letterSpacing: "0.5px",
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => executarBuscaCep(cepImovel)}
                      disabled={buscandoCep}
                      style={{
                        padding: "0 16px",
                        background: "#E0531A",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {buscandoCep ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                      <span>Buscar Endereço</span>
                    </button>
                  </div>

                  {/* Seletor Rápido de Municípios MT e Bairros TGA */}
                  <div style={{ marginBottom: 4 }}>
                    <label
                      style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#64748b", marginBottom: 3 }}
                    >
                      Ou selecione rapidamente na lista oficial de Tangará da Serra e Mato Grosso:
                    </label>
                    <select
                      value={cepImovel}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) handleMudarCep(val);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        fontSize: "12px",
                        fontWeight: 600,
                        color: "#1e293b",
                        boxSizing: "border-box",
                        cursor: "pointer",
                      }}
                    >
                      <option value="">Selecione na lista de CEPs de MT ou bairros de TGA...</option>
                      <optgroup label="📍 Tangará da Serra (Atendimento Presencial Homologado)">
                        {CEPS_TANGARA.map((c) => (
                          <option key={c.cep} value={c.cep}>
                            {c.cep} · {c.bairro} ({c.zona}) · Frete sob consulta
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="🏢 Outros Municípios de Mato Grosso">
                        {MUNICIPIOS_MATO_GROSSO.filter((m) => !m.atendidoPresencial).map((m) => (
                          <option key={m.codigoIbge} value={m.cepGeral}>
                            {m.cepGeral} · {m.nome} (MT) · ~{m.distanciaKmTga} km
                          </option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Estado de carregamento da busca de CEP */}
                  {buscandoCep && (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: "11px",
                        color: "#0284c7",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Loader2 size={13} className="animate-spin" />
                      <span>Consultando dados oficiais do endereço nos Correios e SEFAZ...</span>
                    </div>
                  )}

                  {/* Card Informativo 1: Endereço em Tangará da Serra (Atendimento Presencial Homologado) */}
                  {infoCepBrasil?.atendidoPresencial && (
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: "12px",
                        background: "#f0fdf4",
                        border: "1px solid #86efac",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        color: "#166534",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <CheckCircle2 size={16} color="#16a34a" />
                        <span style={{ fontWeight: 800 }}>
                          Endereço Confirmado em Tangará da Serra (MT) · Atendimento Presencial Homologado
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#14532d", lineHeight: "18px" }}>
                        <strong>Logradouro:</strong> {infoCepBrasil.logradouro || "Região Mapeada"} ·{" "}
                        <strong>Bairro:</strong> {infoCepBrasil.bairro}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          marginTop: 6,
                          fontWeight: 700,
                          fontSize: "11px",
                          color: "#15803d",
                          flexWrap: "wrap",
                        }}
                      >
                        <span>Taxa de Deslocamento: Frete pela tabela ERP, sujeito à conferência</span>
                        <span>· Tempo estimado de chegada: ~{infoCepBrasil.tempoMedioMin} min</span>
                        <span>· 4 Técnicos Ativos na Região</span>
                      </div>
                    </div>
                  )}

                  {/* Card Informativo 2: Endereço Localizado Fora de Tangará da Serra */}
                  {infoCepBrasil && !infoCepBrasil.atendidoPresencial && (
                    <div
                      style={{
                        marginTop: 10,
                        fontSize: "12px",
                        background: "#fffbeb",
                        border: "1px solid #fcd34d",
                        padding: "12px 14px",
                        borderRadius: "8px",
                        color: "#78350f",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <AlertTriangle size={18} color="#d97706" />
                        <span style={{ fontWeight: 800, color: "#92400e", fontSize: "13px" }}>
                          Endereço Localizado: {infoCepBrasil.cidade} - {infoCepBrasil.uf} (CEP {infoCepBrasil.cep})
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#78350f", lineHeight: "18px", marginBottom: 8 }}>
                        {infoCepBrasil.logradouro && (
                          <span>
                            <strong>Logradouro:</strong> {infoCepBrasil.logradouro} ·{" "}
                          </span>
                        )}
                        <strong>Bairro:</strong> {infoCepBrasil.bairro} · <strong>Município:</strong>{" "}
                        {infoCepBrasil.cidade} ({infoCepBrasil.uf})
                      </div>
                      <div
                        style={{
                          background: "#fef3c7",
                          padding: "8px 10px",
                          borderRadius: 6,
                          fontSize: "11px",
                          color: "#92400e",
                          lineHeight: "16px",
                          marginBottom: 10,
                        }}
                      >
                        <strong>⚠️ Base Operacional Presencial Exclusiva em Tangará da Serra (MT):</strong> Os técnicos e
                        maridos de aluguel do Resolve Guimarães realizam atendimentos presenciais exclusivamente no
                        município de Tangará da Serra/MT e microrregião (raio de 35 km).
                      </div>
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => {
                            handleMudarCep("78300-060");
                            setPermitirRemotoForaTga(false);
                          }}
                          style={{
                            padding: "7px 12px",
                            background: "#E0531A",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: 6,
                            fontSize: "11px",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          🏠 Mudar para CEP de Tangará da Serra (78300-060)
                        </button>
                        <button
                          type="button"
                          onClick={() => setPermitirRemotoForaTga(true)}
                          style={{
                            padding: "7px 12px",
                            background: permitirRemotoForaTga ? "#16a34a" : "#f1f5f9",
                            color: permitirRemotoForaTga ? "#ffffff" : "#0f172a",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {permitirRemotoForaTga
                            ? "✓ Solicitação Remota / Orçamento Confirmada"
                            : "📱 Solicitar Orçamento / Consultoria Remota"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Fallback de Tangará se não buscou online ainda */}
                  {!infoCepBrasil && itemCepAtivo && (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: "11px",
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        padding: "6px 10px",
                        borderRadius: 6,
                        color: "#166534",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 4,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontWeight: 900, color: "#16a34a" }}>✓</span>
                        <span>
                          <strong>{itemCepAtivo.bairro}</strong> ({itemCepAtivo.zona})
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                        <span>Frete pela tabela ERP, sujeito à conferência</span>
                        <span>· Tempo estimado: ~{itemCepAtivo.tempoMedioMin} min</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* LINHA 2: Bairro (Sincronizado ou Livre para outras cidades) */}
                <div style={{ marginBottom: 12 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    Bairro{" "}
                    {infoCepBrasil && !infoCepBrasil.atendidoPresencial
                      ? `em ${infoCepBrasil.cidade} (${infoCepBrasil.uf})`
                      : "de Tangará da Serra (MT)"}
                  </label>
                  {infoCepBrasil && !infoCepBrasil.atendidoPresencial ? (
                    <input
                      type="text"
                      value={infoCepBrasil.bairro}
                      readOnly
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        fontSize: "13px",
                        fontWeight: 600,
                        color: "#1e293b",
                        boxSizing: "border-box",
                      }}
                    />
                  ) : (
                    <select
                      value={bairroSelecionadoId}
                      onChange={(e) => handleMudarBairro(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        fontWeight: 600,
                        boxSizing: "border-box",
                      }}
                    >
                      {BAIRROS_TANGARA.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.nome} · Frete pela tabela ERP (~{b.tempoMedioMin} min)
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* LINHA 3: Rua / Avenida e Número */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: 10 }}>
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#334155",
                          marginBottom: 4,
                        }}
                      >
                        Rua / Avenida / Logradouro * (Preenchido Automático)
                      </label>
                      <input
                        type="text"
                        required
                        value={enderecoImovel}
                        onChange={(e) => setEnderecoImovel(e.target.value)}
                        placeholder="Ex: Av. Brasil ou Rua Antonio Hortolani"
                        style={{
                          width: "100%",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#0f172a",
                          background: "#ffffff",
                          boxSizing: "border-box",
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
                          marginBottom: 4,
                        }}
                      >
                        Número
                      </label>
                      <input
                        type="text"
                        value={numeroImovel}
                        onChange={(e) => setNumeroImovel(e.target.value)}
                        placeholder="Ex: 420"
                        style={{
                          width: "100%",
                          padding: "10px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          fontWeight: 800,
                          color: "#0f172a",
                          background: "#ffffff",
                          boxSizing: "border-box",
                          textAlign: "center",
                        }}
                      />
                    </div>
                  </div>

                  {/* Vias mapeadas do CEP para clique rápido */}
                  {itemCepAtivo?.logradourosPrincipais && itemCepAtivo.logradourosPrincipais.length > 0 && (
                    <div style={{ marginTop: 8 }}>
                      <span style={{ fontSize: "11px", fontWeight: 700, color: "#475569" }}>
                        Vias mapeadas neste CEP (clique para preencher):
                      </span>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
                        {itemCepAtivo.logradourosPrincipais.map((via) => (
                          <button
                            key={via}
                            type="button"
                            onClick={() => setEnderecoImovel(via)}
                            style={{
                              background: enderecoImovel.includes(via) ? "#0284c7" : "#f1f5f9",
                              color: enderecoImovel.includes(via) ? "#ffffff" : "#334155",
                              border: "1px solid #cbd5e1",
                              borderRadius: "4px",
                              padding: "3px 8px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {via}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* LINHA 4: Ponto de Referência / Complemento */}
                <div style={{ marginBottom: 20 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                  >
                    Ponto de Referência / Complemento
                  </label>
                  <input
                    type="text"
                    value={pontoReferencia}
                    onChange={(e) => setPontoReferencia(e.target.value)}
                    placeholder="Ex: Próximo à Praça dos Pioneiros / Apto 402"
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

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setPassoAgendamento(1)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    ← Voltar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!enderecoImovel.trim()) {
                        alert("Por favor, preencha a rua ou avenida do imóvel.");
                        return;
                      }
                      if (infoCepBrasil && !infoCepBrasil.atendidoPresencial && !permitirRemotoForaTga) {
                        alert(
                          "Atenção: Endereço localizado fora de Tangará da Serra (MT). A base presencial do Resolve Guimarães é exclusiva para Tangará da Serra e microrregião (raio de 35 km). Clique em 'Mudar para CEP de Tangará da Serra' ou 'Solicitar Orçamento / Consultoria Remota' para prosseguir.",
                        );
                        return;
                      }
                      setPassoAgendamento(3);
                    }}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#0f172a",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Continuar: Escolher Horário →
                  </button>
                </div>
              </div>
            )}

            {/* ETAPA 3: Grade de Horários & Alocação Inteligente do Técnico */}
            {passoAgendamento === 3 && (
              <div>
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                  3. Data & Grade de Horários em Tempo Real
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
                  Vagas calculadas dinamicamente com base nas viaturas em rota em Tangará da Serra.
                </p>

                {/* Seletor de Urgência: Normal vs Emergencial (+100% · até 1h) */}
                <div style={{ marginBottom: 18 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#0f172a", marginBottom: 8 }}
                  >
                    Tipo de Atendimento & Nível de Urgência *
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setUrgenciaAgendamento("normal")}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: urgenciaAgendamento === "normal" ? "2px solid #E0531A" : "1px solid #cbd5e1",
                        background: urgenciaAgendamento === "normal" ? "#f0f9ff" : "#ffffff",
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <Calendar size={16} color="#E0531A" />
                        <span style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>Agendamento Normal</span>
                      </div>
                      <p style={{ margin: 0, fontSize: "11px", color: "#64748b", lineHeight: 1.3 }}>
                        Data e horário programados na agenda oficial.
                      </p>
                      <span
                        style={{
                          display: "inline-block",
                          marginTop: 6,
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#059669",
                        }}
                      >
                        Preço padrão (sem acréscimo)
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setUrgenciaAgendamento("imediato_24h");
                        setDataAgendada(new Date().toISOString().slice(0, 10));
                        setSlotSelecionado("Imediato (em até 1 hora)");
                      }}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: urgenciaAgendamento === "imediato_24h" ? "2px solid #dc2626" : "1px solid #fecaca",
                        background: urgenciaAgendamento === "imediato_24h" ? "#fef2f2" : "#ffffff",
                        textAlign: "left",
                        cursor: "pointer",
                        position: "relative",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: -8,
                          right: 8,
                          background: "#dc2626",
                          color: "#ffffff",
                          fontSize: "9px",
                          fontWeight: 900,
                          padding: "2px 6px",
                          borderRadius: 4,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        Chegada até 1h
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <Zap size={16} color="#dc2626" />
                        <span style={{ fontSize: "13px", fontWeight: 800, color: "#991b1b" }}>Serviço Emergencial</span>
                      </div>
                      <p style={{ margin: 0, fontSize: "11px", color: "#991b1b", lineHeight: 1.3 }}>
                        Atendimento em até 1 hora com prioridade máxima em Tangará.
                      </p>
                      <span
                        style={{
                          display: "inline-block",
                          marginTop: 6,
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "#b91c1c",
                        }}
                      >
                        Cobrança 100% mais cara (+100%)
                      </span>
                    </button>
                  </div>

                  {urgenciaAgendamento === "imediato_24h" && (
                    <div
                      style={{
                        marginTop: 10,
                        padding: "10px 12px",
                        borderRadius: "8px",
                        background: "#fff1f2",
                        border: "1px solid #fecdd3",
                        fontSize: "12px",
                        color: "#9f1239",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                      }}
                    >
                      <AlertTriangle size={16} color="#e11d48" style={{ flexShrink: 0, marginTop: 2 }} />
                      <div>
                        <strong>Modo Emergencial Ativado (Chegada em até 1 hora):</strong> Plantão 24h acionado com
                        prioridade máxima. O valor dos serviços tem cobrança 100% mais cara (+ R${" "}
                        {totaisAgendamento.taxaUrgencia.toFixed(2).replace(".", ",")}), calculada e discriminada no
                        resumo financeiro.
                      </div>
                    </div>
                  )}
                </div>

                {/* Seletor de Data */}
                <div style={{ marginBottom: 14 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 6 }}
                  >
                    Data do Atendimento
                  </label>
                  <input
                    type="date"
                    value={dataAgendada}
                    onChange={(e) => setDataAgendada(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "14px",
                      fontWeight: 700,
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                {/* Grade de Slots de Horários */}
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 6 }}
                  >
                    Horário preferido (a equipe confirma a disponibilidade)
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {slotsDisponiveis.map((slot) => {
                      const selecionado = slotSelecionado === slot.label;
                      // A agenda real é da equipe: o horário é só preferência, nenhum aparece como esgotado.
                      const esgotado = false;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={esgotado}
                          onClick={() => setSlotSelecionado(slot.label)}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 14px",
                            borderRadius: "8px",
                            border: selecionado ? "2px solid #0f172a" : "1px solid #e2e8f0",
                            background: selecionado ? "#f8fafc" : esgotado ? "#f1f5f9" : "#ffffff",
                            opacity: esgotado ? 0.6 : 1,
                            cursor: esgotado ? "not-allowed" : "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          <span style={{ fontSize: "13px", fontWeight: selecionado ? 800 : 600, color: "#0f172a" }}>
                            ⏰ {slot.label} {slot.turno === "noite" ? "(Plantão)" : ""}
                          </span>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>preferência</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setPassoAgendamento(2)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    ← Voltar
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassoAgendamento(4)}
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#0f172a",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    Continuar: Identificação & Pagamento →
                  </button>
                </div>
              </div>
            )}

            {passoAgendamento === 4 && mercadoriasNoAgendamento.length > 0 && (
              <CheckoutMercadoriasLoja site={SITE} itens={mercadoriasNoAgendamento} />
            )}
            {/* ETAPA 4: Identificação do Cliente & Pagamento */}
            {passoAgendamento === 4 && (
              <form onSubmit={confirmarAgendamentoAutonomoFinal}>
                <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                  4. Identificação & Pagamento
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
                  Informe seus dados para a emissão da Ordem de Serviço formal com garantia.
                </p>

                <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                  <div style={{ flex: 1 }}>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Seu Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={nomeCliente}
                      onChange={(e) => setNomeCliente(e.target.value)}
                      placeholder="Ex: Carlos Eduardo"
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
                      WhatsApp (com DDD)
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
                        fontSize: "13px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                {/* Opções de Pagamento */}
                <div style={{ marginBottom: 16 }}>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 6 }}
                  >
                    Modalidade de Pagamento
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {[
                      { id: "pix_integral", label: "Pix Imediato com 5% de Desconto", destaque: "Mais Popular" },
                      {
                        id: "sinal_pix_saldo_local",
                        label: "Sinal de Reserva (R$ 30,00 no Pix) + Saldo no Local",
                        destaque: "Flexível",
                      },
                      {
                        id: "presencial_pos_servico",
                        label: "Pagamento Integral Presencial após Conclusão e Teste",
                        destaque: "Cartão / Pix",
                      },
                      {
                        id: "faturado_pj",
                        label: "Faturado para Empresas / Condomínios (Boleto 15 dias)",
                        destaque: "PJ",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setModalidadePagamento(
                            opt.id as
                              | "pix_integral"
                              | "sinal_pix_saldo_local"
                              | "presencial_pos_servico"
                              | "faturado_pj",
                          )
                        }
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 14px",
                          borderRadius: "8px",
                          border: modalidadePagamento === opt.id ? "2px solid #16a34a" : "1px solid #cbd5e1",
                          background: modalidadePagamento === opt.id ? "#f0fdf4" : "#ffffff",
                          fontSize: "13px",
                          fontWeight: modalidadePagamento === opt.id ? 800 : 500,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span>{opt.label}</span>
                        <span style={{ fontSize: "11px", fontWeight: 700, color: "#16a34a" }}>{opt.destaque}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Seção de Cupom Promocional no Checkout */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Possui Cupom Promocional ou Desconto?
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      type="text"
                      aria-label="Código do cupom"
                      placeholder="Código cadastrado no ERP"
                      value={cupomCodigoDigitado}
                      disabled={consultandoCupom || Boolean(cupomAplicado)}
                      onChange={(e) => setCupomCodigoDigitado(e.target.value.toUpperCase())}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        fontFamily: "monospace",
                        fontWeight: 700,
                        textTransform: "uppercase",
                      }}
                    />
                    {cupomAplicado ? (
                      <button
                        type="button"
                        onClick={removerCupomDaSacola}
                        style={{
                          background: "#fee2e2",
                          color: "#b91c1c",
                          border: "1px solid #fecaca",
                          borderRadius: 6,
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Remover
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={consultandoCupom}
                        onClick={() => {
                          void aplicarCupomNaSacola();
                        }}
                        style={{
                          background: "#091e3a",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 6,
                          padding: "8px 16px",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        {consultandoCupom ? "Consultando..." : "Simular cupom"}
                      </button>
                    )}
                  </div>

                  {avisoCupom && (
                    <div
                      style={{
                        marginTop: 8,
                        fontSize: 12,
                        fontWeight: 600,
                        color: avisoCupom.tipo === "sucesso" ? "#15803d" : "#b91c1c",
                        background: avisoCupom.tipo === "sucesso" ? "#dcfce7" : "#fee2e2",
                        padding: "6px 10px",
                        borderRadius: 6,
                      }}
                    >
                      {avisoCupom.texto}
                    </div>
                  )}
                </div>

                {/* Resumo Financeiro */}
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: 20,
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, color: "#334155" }}>
                    <span>Subtotal de Serviços:</span>
                    <span>
                      {possuiServicoSobConsulta
                        ? "Sob consulta"
                        : `R$ ${totaisAgendamento.subtotal.toFixed(2).replace(".", ",")}`}
                    </span>
                  </div>
                  {totaisAgendamento.taxaUrgencia > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 4,
                        color: "#dc2626",
                        fontWeight: 700,
                      }}
                    >
                      <span>
                        {urgenciaAgendamento === "imediato_24h"
                          ? "🚨 Taxa Emergencial (Atendimento até 1h · +100%):"
                          : "⚡ Taxa de Urgência (Mesmo Dia · +30%):"}
                      </span>
                      <span>+ R$ {totaisAgendamento.taxaUrgencia.toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, color: "#334155" }}>
                    <span>Deslocamento ({bairroSelecionado.nome}):</span>
                    <span>
                      {valorFreteCentavos === null
                        ? "Sob consulta"
                        : totaisAgendamento.taxa === 0
                          ? "GRÁTIS (tarifa cadastrada)"
                          : `R$ ${totaisAgendamento.taxa.toFixed(2).replace(".", ",")}`}
                    </span>
                  </div>
                  <p style={{ fontSize: 12, color: "#475569" }}>
                    Simulação pela tabela ERP.{" "}
                    {valorFreteCentavos === null
                      ? `${erroFrete || cotacaoFrete?.motivo || "Consultando cobertura."} Total abaixo não inclui frete pendente.`
                      : "Não cobra nem contrata entrega. Distância, peso e restrições podem exigir orçamento da equipe."}
                  </p>
                  {totaisAgendamento.descontoCupom > 0 && cupomAplicado && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 4,
                        color: "#15803d",
                        fontWeight: 700,
                      }}
                    >
                      <span>Cupom ({cupomAplicado.codigo}):</span>
                      <span>- R$ {totaisAgendamento.descontoCupom.toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  {totaisAgendamento.descontoPix > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 4,
                        color: "#16a34a",
                        fontWeight: 700,
                      }}
                    >
                      <span>Desconto Pix (5% OFF):</span>
                      <span>- R$ {totaisAgendamento.descontoPix.toFixed(2).replace(".", ",")}</span>
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: 6,
                      fontWeight: 900,
                      fontSize: "15px",
                      color: "#0f172a",
                    }}
                  >
                    <span>Total a Pagar:</span>
                    <span style={{ color: "#16a34a" }}>
                      {possuiServicoSobConsulta
                        ? "Sob consulta"
                        : `R$ ${totaisAgendamento.total.toFixed(2).replace(".", ",")}`}
                    </span>
                  </div>
                </div>

                <label
                  style={{
                    display: "flex",
                    gap: 8,
                    alignItems: "flex-start",
                    fontSize: "12px",
                    color: "#334155",
                    margin: "0 0 10px",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={consentimentoContato}
                    onChange={(e) => setConsentimentoContato(e.target.checked)}
                  />
                  <span>
                    Autorizo a Guimarães Construtora a entrar em contato pelo WhatsApp e por telefone para confirmar
                    este pedido.
                  </span>
                </label>
                {erroPedido && (
                  <p role="alert" style={{ color: "#b91c1c", fontSize: "12px", margin: "0 0 10px" }}>
                    {erroPedido}
                  </p>
                )}
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setPassoAgendamento(3)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#334155",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    ← Voltar
                  </button>
                  <button
                    type="submit"
                    style={{
                      flex: 1,
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 900,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <CheckCircle2 size={18} />
                    <span>{enviandoPedido ? "Enviando…" : "Enviar pedido"}</span>
                  </button>
                </div>
              </form>
            )}

            {/* ETAPA 5: Confirmação Oficial com Disparo no WhatsApp */}
            {passoAgendamento === 5 && pedidoEnviado && (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={52} color="#16a34a" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Agendamento Confirmado!
                </h3>
                <p style={{ fontSize: "14px", color: "#334155", margin: "0 0 16px" }}>
                  Chamado registrado sob protocolo oficial <strong>{pedidoEnviado.protocolo}</strong>.
                </p>

                {/* Banner de Chamado Emergencial 1h */}
                {urgenciaAgendamento === "imediato_24h" && (
                  <div
                    style={{
                      background: "#fef2f2",
                      border: "2px solid #ef4444",
                      borderRadius: "10px",
                      padding: "12px 14px",
                      marginBottom: 16,
                      textAlign: "left",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        color: "#b91c1c",
                        fontWeight: 900,
                        fontSize: "13px",
                        marginBottom: 4,
                      }}
                    >
                      <Zap size={18} color="#dc2626" />
                      <span>🚨 ATENDIMENTO EMERGENCIAL ATIVADO (CHEGADA EM ATÉ 1 HORA)</span>
                    </div>
                    <p style={{ margin: 0, fontSize: "12px", color: "#991b1b", lineHeight: 1.4 }}>
                      A equipe de plantão 24h na Av. Brasil já foi notificada para deslocamento imediato até seu
                      endereço em <strong>{bairroSelecionado.nome}</strong>. Viatura oficial em prontidão.
                    </p>
                  </div>
                )}

                {/* Resumo do Atendimento */}
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                    marginBottom: 16,
                    textAlign: "left",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#64748b" }}>Ordem de Serviço:</span>
                    <strong style={{ color: "#0f172a" }}>{osCriada?.numeroOs || "OS-2026-OFICIAL"}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#64748b" }}>Previsão de Atendimento:</span>
                    <strong style={{ color: "#0f172a" }}>
                      {urgenciaAgendamento === "imediato_24h"
                        ? "Imediato (em até 1 hora)"
                        : `${dataAgendada} · ${slotSelecionado}`}
                    </strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#64748b" }}>Endereço:</span>
                    <span style={{ color: "#0f172a", textAlign: "right", maxWidth: "60%" }}>
                      {enderecoImovel}, {numeroImovel || "S/N"} · {bairroSelecionado.nome}
                    </span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#64748b" }}>Técnico Responsável:</span>
                    <strong style={{ color: "#0f172a" }}>
                      {osCriada?.tecnicoAlocado?.nome || "Lucas Silveira (Frota Oficial)"}
                    </strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: 8,
                      marginTop: 6,
                    }}
                  >
                    <span style={{ fontWeight: 800, color: "#0f172a" }}>Valor Total com Garantia:</span>
                    <strong style={{ fontSize: "15px", color: "#16a34a" }}>
                      {possuiServicoSobConsulta
                        ? "Sob consulta"
                        : `R$ ${totaisAgendamento.total.toFixed(2).replace(".", ",")}`}
                    </strong>
                  </div>
                </div>

                {/* Box de Confirmação do WhatsApp */}
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: 16,
                    textAlign: "left",
                    fontSize: "12px",
                    color: "#166534",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, marginBottom: 4 }}>
                    <CheckCircle2 size={16} color="#16a34a" />
                    <span>Confirmação Enviada ao seu WhatsApp!</span>
                  </div>
                  <p style={{ margin: 0, lineHeight: 1.4, color: "#15803d" }}>
                    Enviamos os dados oficiais do agendamento, garantia e dados do técnico para o WhatsApp{" "}
                    <strong>{telefoneCliente}</strong>. Caso queira abrir a conversa agora, clique no botão abaixo.
                  </p>
                </div>

                {/* Botões de Ação */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <a
                    href={`https://wa.me/5565996604681?text=${encodeURIComponent(
                      `Olá, Guimaraes! Fiz o agendamento de serviço na Resolve Guimarães — Protocolo ${pedidoEnviado.protocolo} (OS ${osCriada?.numeroOs || "OS-2026-OFICIAL"}). Quero confirmar e acompanhar meu atendimento!`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "12px 18px",
                      borderRadius: "8px",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 800,
                      textDecoration: "none",
                      boxShadow: "0 2px 4px rgba(22, 163, 74, 0.2)",
                    }}
                  >
                    <MessageCircle size={18} />
                    <span>Abrir Confirmação no WhatsApp</span>
                  </a>

                  {osCriada && (
                    <a
                      href={gerarLinkCalendario(osCriada).googleCalendarUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        padding: "10px 16px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#0f172a",
                        fontSize: "13px",
                        fontWeight: 700,
                        textDecoration: "none",
                      }}
                    >
                      <Calendar size={15} color="#0284c7" />
                      <span>Adicionar ao Google Agenda</span>
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setModalAgendamento(false);
                      setPassoAgendamento(1);
                      setPedidoEnviado(null);
                    }}
                    style={{
                      padding: "10px 16px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      color: "#475569",
                      fontSize: "12px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Fechar e Voltar à Loja
                  </button>
                </div>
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
                color: "#475569",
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
            <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 20px" }}>
              Desconto de 5% aplicado no valor de {modalPix.titulo}
            </p>

            <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", color: "#334155" }}>Valor com 5% de Desconto:</div>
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
                color: "#475569",
              }}
            >
              <X size={20} />
            </button>

            {!planoSucesso ? (
              <div>
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Assinar {planoModal.nome}
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 20px" }}>
                  R$ {planoModal.precoMensal.toFixed(2).replace(".", ",")}/mês · Atendimento em Tangará da Serra.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!consentimentoContato) {
                      setErroPedido("É preciso autorizar o contato para enviar o pedido.");
                      return;
                    }
                    setErroPedido(null);
                    setEnviandoPedido(true);
                    enviarPedidoResolve({
                      nome: nomeAssinante,
                      telefone: whatsappAssinante,
                      mensagem: `Pedido de adesão ao plano ${planoModal.nome} (R$ ${planoModal.precoMensal.toFixed(2)}/mês)\nEndereço: ${enderecoAssinante}`,
                    })
                      .then((protocolo) => setPlanoSucesso(protocolo))
                      .catch((falha: Error) => setErroPedido(falha.message || "Não foi possível enviar agora."))
                      .finally(() => setEnviandoPedido(false));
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

                  <label
                    style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "12px", color: "#334155" }}
                  >
                    <input
                      type="checkbox"
                      checked={consentimentoContato}
                      onChange={(e) => setConsentimentoContato(e.target.checked)}
                    />
                    <span>Autorizo a Guimarães Construtora a entrar em contato para formalizar a adesão.</span>
                  </label>
                  {erroPedido && (
                    <p role="alert" style={{ color: "#b91c1c", fontSize: "12px", margin: 0 }}>
                      {erroPedido}
                    </p>
                  )}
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
                    {enviandoPedido ? "Enviando…" : "Enviar pedido de adesão"}
                  </button>
                </form>
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={48} color="#16a34a" style={{ margin: "0 auto 12px" }} />
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Pedido de adesão recebido
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
                  Protocolo <strong>{planoSucesso}</strong>. A equipe envia o contrato e a cobrança pelo WhatsApp; o
                  plano começa depois da assinatura.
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

      {/* CENTRAL DE TODAS AS ORDENS DE SERVIÇO & AGENDAMENTOS */}
      <ModalCentralOrdensResolve
        aberto={modalCentralAberta}
        aoFechar={() => setModalCentralAberta(false)}
        aoAbrirNovoAgendamento={() => setModalAtendenteAberto(true)}
      />

      {/* MODAL DE CADASTRO DE PARCEIRO PRESTADOR */}
      <ModalCadastroParceiroPrestador
        aberto={modalParceiroAberto}
        aoFechar={() => setModalParceiroAberto(false)}
        aoAbrirPortal={() => setModalPortalParceiroAberto(true)}
      />

      {/* PORTAL DO PRESTADOR PARCEIRO (LOGIN, ORDENS DE SERVIÇO, PEÇAS DO ALMOXARIFADO, COMISSÕES E AGENDA) */}
      <ModalPortalParceiroPrestador
        aberto={modalPortalParceiroAberto}
        aoFechar={() => setModalPortalParceiroAberto(false)}
        aoAbrirCadastro={() => setModalParceiroAberto(true)}
      />

      {/* MODAL DE SOLICITAÇÃO DE QUALQUER TIPO DE SERVIÇO & AGENDAMENTO RÁPIDO WHATSAPP */}
      <ModalSolicitarQualquerServico
        aberto={modalQualquerServicoAberto}
        onFechar={() => setModalQualquerServicoAberto(false)}
        onContinuarPlataforma={(dados) => {
          setModalQualquerServicoAberto(false);
          setNomeCliente(dados.clienteNome);
          setTelefoneCliente(dados.clienteTelefone);
          setUrgenciaAgendamento(dados.urgencia);
          setDetalhesProblema(
            dados.descricao +
              (dados.valorEstimado === undefined
                ? ""
                : `\nOrçamento pretendido pelo cliente: R$ ${dados.valorEstimado.toFixed(2)} (não é cotação).`),
          );
          const bairro = BAIRROS_TANGARA.find((opcao) => opcao.nome === dados.bairro);
          if (bairro) setBairroSelecionadoId(bairro.id);
          setInfoCepBrasil(null);
          setCepImovel("");
          setServicosAgendando([
            {
              id: "solicitacao-sob-medida",
              titulo: dados.descricao,
              categoria: "sob_consulta",
              // Sentinelas internas do fluxo legado numérico, nunca preço/prazo contratado.
              precoUnitario: 0,
              quantidade: 1,
              tempoEstimadoMinutos: 0,
            },
          ]);
          setPassoAgendamento(1);
          setOsCriada(null);
          setModalAgendamento(true);
        }}
      />

      {/* MODAL DE VALIDAÇÃO DE COMPROVANTE POR IA & BAIXA AUTOMÁTICA */}
      <ModalValidarComprovanteIa
        aberto={modalValidarComprovanteAberto}
        os={osParaValidarComprovante}
        onFechar={() => setModalValidarComprovanteAberto(false)}
        onOsAtualizada={(osAtualizada) => {
          setOsCriada(osAtualizada);
          setOrdensServicoLista(carregarOrdensServico());
        }}
      />

      {/* MODAL DE AGENDAMENTO COMPLETO POR ATENDENTE */}
      <ModalAgendamentoAtendente
        aberto={modalAtendenteAberto}
        aoFechar={() => setModalAtendenteAberto(false)}
        aoSucesso={(novaOs) => {
          setOrdensServicoLista(carregarOrdensServico());
          setProtocoloBusca(novaOs.protocolo);
        }}
      />
    </div>
  );
}
