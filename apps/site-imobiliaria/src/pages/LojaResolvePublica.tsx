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
  CreditCard,
  DollarSign,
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
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ModalAgendamentoAtendente from "../components/ModalAgendamentoAtendente";
import ModalCadastroParceiroPrestador from "../components/ModalCadastroParceiroPrestador";
import ModalCentralOrdensResolve from "../components/ModalCentralOrdensResolve";
import ModalCheckoutPagamentos from "../components/ModalCheckoutPagamentos";
import ModalPortalParceiroPrestador from "../components/ModalPortalParceiroPrestador";
import { ModalSolicitarQualquerServico } from "../components/ModalSolicitarQualquerServico";
import { ModalValidarComprovanteIa } from "../components/ModalValidarComprovanteIa";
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
import { type CupomPromocional, servicoCuponsFrontend as servicoCuponsErpKytto } from "../lib/cuponsResolve";
import {
  type AgendamentoOsResolve,
  alocarTecnicoAutonomo,
  atualizarStatusOs,
  buscarOs,
  carregarOrdensServico,
  criarAgendamentoAutonomo,
  criarAssinaturaClub,
  finalizarOsComLaudo,
  gerarLinkCalendario,
  obterSlotsDisponiveis,
  type StatusOs,
} from "../lib/resolveStorage";
import { dispararWhatsappMultiplosDestinatarios, type RespostaEnvioMultiploWhats } from "../lib/whatsappResolve";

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

export type { BairroTga, ServicoResolve };
export { BAIRROS_TANGARA };

export const SERVICOS_RESOLVE: ServicoResolve[] = SERVICOS_RESOLVE_PADRAO;

export const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços (TGA)", icone: Wrench },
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
  { id: "montagem", label: "Montagem & Marcenaria", icone: Building2 },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
  { id: "sinapi_obras", label: "📐 Obras SINAPI-MT (2.622)", icone: HardHat },
  { id: "sinapi_materiais", label: "📦 Insumos SINAPI (4.878)", icone: Building2 },
];

function converterItemCatalogoParaServico(it: ItemCatalogoFiscal): ServicoResolve {
  const isServico = it.tipo === "servico";
  return {
    id: it.id,
    categoria: isServico ? "alvenaria" : "montagem",
    categoriaNome: isServico ? `Engenharia SINAPI (${it.cat})` : `Insumo SINAPI (${it.cat})`,
    titulo: it.desc,
    descricao: `${it.especificacao || it.desc} · Código: ${it.cod} · Unidade: ${it.un} · NCM: ${it.ncm} · LC 116: ${it.lc116 || "N/A"} · ISSQN: ${it.issqn}% · CFOP: ${it.cfop}`,
    incluso: [
      `Código Oficial: ${it.cod} (${it.un})`,
      `Classificação Fiscal: NCM ${it.ncm} / CFOP ${it.cfop}`,
      isServico ? `LC 116/03 Subitem ${it.lc116} · ISSQN Tangará 2%` : `ICMS MT ${it.icms}% · PIS/COFINS`,
      "Garantia 90 Dias e NFS-e Emitida",
    ],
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

export default function LojaResolvePublica() {
  const [servicosCatalogoDinamico, setServicosCatalogoDinamico] = useState<ServicoResolve[]>(carregarServicosCatalogo);
  // Estados de Cupom Promocional & Vantagens E-commerce
  const [cupomCodigoDigitado, setCupomCodigoDigitado] = useState<string>("");
  const [cupomAplicado, setCupomAplicado] = useState<CupomPromocional | null>(null);
  const [avisoCupom, setAvisoCupom] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  // Auto-aplicar cupom ou abrir modal específico presente na URL (?modal=portal_parceiro ou ?cupom=RESOLVE10)
  useEffect(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const codUrl = urlParams.get("cupom");
      if (codUrl) {
        const c = servicoCuponsErpKytto.obterPorIdOuCodigo(codUrl);
        if (c && c.status === "ativo") {
          setCupomAplicado(c);
          setCupomCodigoDigitado(c.codigo);
          setAvisoCupom({
            tipo: "sucesso",
            texto: `Cupom ${c.codigo} ativado: ${
              c.tipoDesconto === "porcentagem"
                ? `${c.valorDesconto}% OFF`
                : c.tipoDesconto === "valor_fixo"
                  ? `R$ ${(c.valorDesconto / 100).toFixed(0)} OFF`
                  : "Frete Grátis"
            }! Aproveite em Tangará da Serra.`,
          });
        }
      }

      // Suporte a links diretos para modais sem sobreposição
      const modalParam = urlParams.get("modal");
      if (modalParam === "portal_parceiro" || modalParam === "portal") {
        setModalPortalParceiroAberto(true);
        setModalSacolaAberta(false);
        setModalQualquerServicoAberto(false);
        setModalParceiroAberto(false);
        setModalCentralAberta(false);
      } else if (modalParam === "qualquer_servico") {
        setModalQualquerServicoAberto(true);
        setModalPortalParceiroAberto(false);
      } else if (modalParam === "seja_parceiro") {
        setModalParceiroAberto(true);
        setModalPortalParceiroAberto(false);
      } else if (modalParam === "carrinho" || modalParam === "sacola") {
        setModalSacolaAberta(true);
        setModalPortalParceiroAberto(false);
      }
    } catch {
      // url search param fail safe
    }
  }, []);

  const aplicarCupomNaSacola = (codigoParaChecar?: string) => {
    const cod = (codigoParaChecar || cupomCodigoDigitado).trim().toUpperCase();
    if (!cod) {
      setAvisoCupom({ tipo: "erro", texto: "Informe o código do cupom." });
      return;
    }
    const subtotalCentavos = Math.round((totaisAgendamento.subtotal || 100) * 100);
    const validacao = servicoCuponsErpKytto.validarCupom(cod, {
      valorPedidoCentavos: subtotalCentavos,
      bairro: bairroSelecionado?.nome,
    });
    if (validacao.valido && validacao.cupom) {
      setCupomAplicado(validacao.cupom);
      setAvisoCupom({
        tipo: "sucesso",
        texto: `Cupom ${validacao.cupom.codigo} aplicado com sucesso!`,
      });
    } else {
      setAvisoCupom({
        tipo: "erro",
        texto: validacao.motivoRecusa || "Cupom inválido para as regras do pedido.",
      });
    }
  };

  const removerCupomDaSacola = () => {
    setCupomAplicado(null);
    setCupomCodigoDigitado("");
    setAvisoCupom(null);
  };

  useEffect(() => {
    const handleAtualizacao = () => {
      setServicosCatalogoDinamico(carregarServicosCatalogo());
    };
    window.addEventListener("casanova_servicos_alterados", handleAtualizacao);
    window.addEventListener("resolve_servicos_update", handleAtualizacao);
    window.addEventListener("storage", handleAtualizacao);
    return () => {
      window.removeEventListener("casanova_servicos_alterados", handleAtualizacao);
      window.removeEventListener("resolve_servicos_update", handleAtualizacao);
      window.removeEventListener("storage", handleAtualizacao);
    };
  }, []);

  const SERVICOS_RESOLVE = servicosCatalogoDinamico;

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
  const [modalCheckoutPublicoAberto, setModalCheckoutPublicoAberto] = useState<boolean>(false);
  const [modalQualquerServicoAberto, setModalQualquerServicoAberto] = useState<boolean>(false);
  const [modalValidarComprovanteAberto, setModalValidarComprovanteAberto] = useState<boolean>(false);
  const [osParaValidarComprovante, setOsParaValidarComprovante] = useState<AgendamentoOsResolve | null>(null);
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
  const [dataAgendada, setDataAgendada] = useState<string>(() => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    return amanha.toISOString().split("T")[0] || "2026-11-15";
  });
  const [slotSelecionado, setSlotSelecionado] = useState<string>("08:00 às 10:00");
  const [catalogoGeral, setCatalogoGeral] = useState<ItemCatalogoFiscal[]>([]);
  const [_carregandoCatalogo, setCarregandoCatalogo] = useState<boolean>(false);
  const [abaFiltroBusca, setAbaFiltroBusca] = useState<"todos" | "resolve" | "engenharia" | "materiais" | "outros">(
    "todos",
  );

  useEffect(() => {
    setCarregandoCatalogo(true);
    fetch("/dados/catalogo-resolve-completo-7500.json")
      .then((res) => {
        if (!res.ok) throw new Error("Catálogo não disponível");
        return res.json();
      })
      .then((dados: ItemCatalogoFiscal[]) => {
        if (Array.isArray(dados)) {
          setCatalogoGeral(dados);
        }
        setCarregandoCatalogo(false);
      })
      .catch((err) => {
        console.warn("Aviso ao carregar catálogo 7500:", err);
        setCarregandoCatalogo(false);
      });
  }, []);
  const [tipoImovelAgendamento, setTipoImovelAgendamento] = useState<
    "Casa" | "Apartamento" | "Comércio" | "Condomínio" | "Rural"
  >("Casa");
  const [urgenciaAgendamento, _setUrgenciaAgendamento] = useState<"normal" | "urgente" | "imediato_24h">("normal");
  const [modalidadePagamento, setModalidadePagamento] = useState<
    "pix_integral" | "sinal_pix_saldo_local" | "presencial_pos_servico" | "faturado_pj"
  >("pix_integral");
  const [pontoReferencia, setPontoReferencia] = useState("");
  const [detalhesProblema, setDetalhesProblema] = useState("");
  const [osCriada, setOsCriada] = useState<AgendamentoOsResolve | null>(null);
  const [copiouChavePix, setCopiouChavePix] = useState(false);
  const [ordensServicoLista, setOrdensServicoLista] = useState<AgendamentoOsResolve[]>(() => carregarOrdensServico());
  const [modalCentralAberta, setModalCentralAberta] = useState(false);
  const [modalAtendenteAberto, setModalAtendenteAberto] = useState(false);
  const [modalParceiroAberto, setModalParceiroAberto] = useState(false);
  const [modalPortalParceiroAberto, setModalPortalParceiroAberto] = useState(false);
  const [statusWhatsAutonomo, setStatusWhatsAutonomo] = useState<string | null>(null);
  const [envioMultiploResult, setEnvioMultiploResult] = useState<RespostaEnvioMultiploWhats | null>(null);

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
  const tecnicoAlocadoPrevisto = useMemo(() => {
    return alocarTecnicoAutonomo(
      servicosAgendando.map((s) => ({ categoria: s.categoria })),
      bairroSelecionado.nome,
    );
  }, [servicosAgendando.map, bairroSelecionado.nome]);

  // Totais do agendamento autônomo com suporte a Cupons & Desconto Pix
  const totaisAgendamento = useMemo(() => {
    const subtotal = servicosAgendando.reduce((acc, s) => acc + s.precoUnitario * s.quantidade, 0);
    const taxa = bairroSelecionado.taxaDeslocamento;
    let descontoCupom = 0;

    if (cupomAplicado) {
      if (cupomAplicado.tipoDesconto === "porcentagem") {
        descontoCupom = (subtotal * cupomAplicado.valorDesconto) / 100;
        if (cupomAplicado.regras.valorMaximoDescontoCentavos) {
          const teto = cupomAplicado.regras.valorMaximoDescontoCentavos / 100;
          if (descontoCupom > teto) descontoCupom = teto;
        }
      } else if (cupomAplicado.tipoDesconto === "valor_fixo") {
        descontoCupom = Math.min(subtotal, cupomAplicado.valorDesconto / 100);
      } else if (cupomAplicado.tipoDesconto === "frete_gratis") {
        descontoCupom = taxa;
      }
    }
    descontoCupom = Number(descontoCupom.toFixed(2));
    const baseAposCupom = Math.max(0, subtotal - descontoCupom);

    let descontoPix = 0;
    let total = baseAposCupom + taxa;
    if (modalidadePagamento === "pix_integral") {
      descontoPix = Number((total * 0.05).toFixed(2));
      total = Number((total - descontoPix).toFixed(2));
    }
    return {
      subtotal,
      taxa,
      descontoCupom,
      descontoPix,
      desconto: descontoCupom + descontoPix,
      total: Math.max(0, total),
    };
  }, [servicosAgendando, modalidadePagamento, bairroSelecionado.taxaDeslocamento, cupomAplicado]);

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

  const confirmarAgendamentoAutonomoFinal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeCliente || !telefoneCliente || !enderecoImovel) {
      alert("Por favor, preencha seu nome, WhatsApp e endereço em Tangará da Serra.");
      return;
    }
    const turnoDetectado =
      slotSelecionado.includes("08:") || slotSelecionado.includes("10:")
        ? "manha"
        : slotSelecionado.includes("18:")
          ? "noite"
          : "tarde";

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
      dataAgendada,
      slotHorario: slotSelecionado,
      turno: turnoDetectado,
      urgencia: urgenciaAgendamento,
      modalidadePagamento,
      taxaDeslocamento: bairroSelecionado.taxaDeslocamento,
    });
    setOsCriada(novaOs);
    setProtocoloBusca(novaOs.protocolo);
    setStatusWhatsAutonomo("Disparando notificações no WhatsApp do Cliente, Prestador e Central...");
    dispararWhatsappMultiplosDestinatarios(novaOs)
      .then((resp) => {
        setEnvioMultiploResult(resp);
        if (resp.sucesso) {
          setStatusWhatsAutonomo(
            `✓ WhatsApp enviado com sucesso ao Cliente (${telefoneCliente}), ao Prestador e à Central!`,
          );
        }
      })
      .catch(() => {
        setStatusWhatsAutonomo("Confirmação e notificações registradas no sistema.");
      });
    setPassoAgendamento(5); // Conclusão Autônoma com Sucesso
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
  const [_sucessoAgendamento, setSucessoAgendamento] = useState<string | null>(null);
  const [modalPix, setModalPix] = useState<ServicoResolve | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [pixPago, setPixPago] = useState(false);
  const [_buscaTabela, _setBuscaTabela] = useState("");

  // Bairro selecionado em Tangará da Serra

  // Calculadora Inteligente de Orçamentos TGA
  const [_calcTipoImovel, _setCalcTipoImovel] = useState<"casa" | "apartamento" | "comercio" | "rural">("casa");
  const [calcItens, setCalcItens] = useState<{ id: string; qtd: number }[]>([]);
  const [cupomCarrinho, setCupomCarrinho] = useState("");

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
        tempoEstimado: srv?.tempoEstimado || "45 min",
      };
    });

    let valorDescontoCupom = 0;
    if (cupomAplicado) {
      if (cupomAplicado.tipoDesconto === "porcentagem") {
        valorDescontoCupom = Math.round((subtotal * cupomAplicado.valorDesconto) / 100);
        if (cupomAplicado.regras?.valorMaximoDescontoCentavos) {
          const teto = cupomAplicado.regras.valorMaximoDescontoCentavos / 100;
          if (valorDescontoCupom > teto) valorDescontoCupom = teto;
        }
      } else if (cupomAplicado.tipoDesconto === "valor_fixo") {
        valorDescontoCupom = Math.min(subtotal, Math.round(cupomAplicado.valorDesconto / 100));
      }
    }

    const subtotalComCupom = Math.max(0, subtotal - valorDescontoCupom);
    const taxaDeslocamento = bairroSelecionado.taxaDeslocamento;
    const descontoPix = Math.round(subtotalComCupom * 0.05); // 5% de desconto no Pix à vista
    const totalGeralPix = Math.max(0, subtotalComCupom - descontoPix + taxaDeslocamento);
    const totalGeralPadrao = subtotalComCupom + taxaDeslocamento;

    return {
      subtotal,
      taxaDeslocamento,
      valorDescontoCupom,
      descontoPix,
      totalGeralPix,
      totalGeralPadrao,
      minutosTotal,
      itensDetalhados,
    };
  }, [calcItens, SERVICOS_RESOLVE, bairroSelecionado.taxaDeslocamento, cupomAplicado]);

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
  const [dataDesejada, _setDataDesejada] = useState("");
  const [turnoDesejado, _setTurnoDesejado] = useState("manha");
  const [observacoes, _setObservacoes] = useState("");

  const servicosFiltrados = useMemo(() => {
    const queryLimpa = busca.trim();

    if (!queryLimpa) {
      if (categoriaAtiva === "todas") {
        return SERVICOS_RESOLVE;
      }
      if (categoriaAtiva === "outros") {
        return SERVICOS_RESOLVE.filter((s) => s.categoria === "outros");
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

  const _abrirAgendamento = (srv: ServicoResolve) => {
    setServicoSelecionado(srv);
    setModalAgendamento(true);
    setSucessoAgendamento(null);
  };

  const _confirmarAgendamento = (e: React.FormEvent) => {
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
      {/* BARRA SUPERIOR INSTITUCIONAL CASA NOVA */}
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
            <span style={{ color: "#ffffff", fontWeight: 700 }}>GRUPO CASA NOVA</span>
            <span>·</span>
            <span>Tangará da Serra e Região · MT</span>
            <span>·</span>
            <span style={{ color: "#34d399", fontWeight: 700 }}>● 4 Técnicos na Região ({bairroSelecionado.nome})</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <a href="tel:6533260000" style={{ color: "#cbd5e1", textDecoration: "none" }}>
              📞 (65) 3326-0000
            </a>
            <a
              href="https://wa.me/5565999883320"
              target="_blank"
              rel="noreferrer"
              style={{ color: "#38bdf8", textDecoration: "none", fontWeight: 700 }}
            >
              💬 Plantão: (65) 99988-3320
            </a>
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
              href={`https://wa.me/5565999883320?text=${encodeURIComponent(`URGÊNCIA 24H TANGARÁ: Preciso de técnico emergencial agora no bairro ${bairroSelecionado.nome}!`)}`}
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
              alt="Resolve Casa Nova"
              style={{ height: "46px", objectFit: "contain" }}
            />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "18px", fontWeight: 900, color: "#091e3a", lineHeight: 1.1 }}>
                Resolve Casa Nova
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
                              background: "#e0f2fe",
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
                          <div style={{ fontSize: "11px", fontWeight: 800, color: "#16a34a" }}>R$ {precoPix} Pix</div>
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

          {/* AÇÕES PRINCIPAIS DO TOPO: CARRINHO, CENTRAL DE OS, PARCEIROS E CONTATO */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              alignItems: "flex-end",
              flexShrink: 0,
            }}
          >
            {/* LINHA 1: CLIENTES - CARRINHO DE AGENDAMENTO, CENTRAL DE OS & ATENDENTE */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {/* BOTÃO CARRINHO DE AGENDAMENTO COM BADGE VIBRANTE */}
              <button
                type="button"
                onClick={() => setModalSacolaAberta(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                  padding: "7px 13px",
                  borderRadius: "8px",
                  background: calcItens.length > 0 ? "linear-gradient(135deg, #f97316 0%, #ea580c 100%)" : "#f1f5f9",
                  color: calcItens.length > 0 ? "#ffffff" : "#334155",
                  border: calcItens.length > 0 ? "1px solid #c2410c" : "1px solid #cbd5e1",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: calcItens.length > 0 ? "0 4px 14px rgba(249,115,22,0.35)" : "none",
                  transition: "all 0.2s ease",
                }}
                title="Abrir Carrinho de Agendamento de Serviços"
              >
                <ShoppingCart size={15} color={calcItens.length > 0 ? "#ffffff" : "#475569"} />
                <span>Carrinho ({calcItens.length})</span>
                {calcItens.length > 0 && (
                  <span
                    style={{
                      background: "rgba(0,0,0,0.2)",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "11px",
                      fontWeight: 900,
                      color: "#ffffff",
                    }}
                  >
                    R$ {resumoCalc.totalGeralPix}
                  </span>
                )}
              </button>

              {/* PEDIR QUALQUER TIPO DE SERVIÇO SOB MEDIDA */}
              <button
                type="button"
                onClick={() => setModalQualquerServicoAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 13px",
                  borderRadius: "8px",
                  background: "linear-gradient(135deg, #f97316 0%, #ea580c 100%)",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 900,
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(249,115,22,0.3)",
                }}
                title="Pedir qualquer tipo de reparo, reforma ou construção sob medida"
              >
                <Sparkles size={14} color="#ffffff" />
                <span>Pedir Qualquer Serviço</span>
              </button>

              {/* AGENDAMENTO RÁPIDO WHATSAPP */}
              <button
                type="button"
                onClick={() => setModalQualquerServicoAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 11px",
                  borderRadius: "8px",
                  background: "#16a34a",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
                title="Agendamento rápido e direto via WhatsApp"
              >
                <MessageCircle size={14} color="#ffffff" />
                <span>Agendar Rápido WhatsApp</span>
              </button>

              {/* CENTRAL DE OS */}
              <button
                type="button"
                onClick={() => setModalCentralAberta(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 12px",
                  borderRadius: "8px",
                  background: "#091e3a",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(9,30,58,0.2)",
                }}
              >
                <Calendar size={14} color="#38bdf8" />
                <span>Central de OS ({ordensServicoLista.length})</span>
              </button>

              {/* ATENDENTE HUMANO */}
              <button
                type="button"
                onClick={() => setModalAtendenteAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 11px",
                  borderRadius: "8px",
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(2,132,199,0.2)",
                }}
              >
                <UserCheck size={14} color="#ffffff" />
                <span>Atendente</span>
              </button>
            </div>

            {/* LINHA 2: PROFISSIONAIS PARCEIROS & PLANTÃO WHATSAPP */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              {/* PORTAL DO PRESTADOR HOMOLOGADO */}
              <button
                type="button"
                onClick={() => setModalPortalParceiroAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 11px",
                  borderRadius: "8px",
                  background: "#047857",
                  color: "#ffffff",
                  border: "1px solid #34d399",
                  fontSize: "11px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Wrench size={13} color="#a7f3d0" />
                <span>Portal do Parceiro</span>
              </button>

              {/* CAPTAÇÃO DE NOVOS PARCEIROS */}
              <button
                type="button"
                onClick={() => setModalParceiroAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 11px",
                  borderRadius: "8px",
                  background: "#f8fafc",
                  color: "#091e3a",
                  border: "1px solid #cbd5e1",
                  fontSize: "11px",
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <HardHat size={13} color="#f59e0b" />
                <span>Seja um Parceiro</span>
              </button>

              {/* PLANTÃO WHATSAPP */}
              <a
                href="https://wa.me/5565999883320?text=Olá!%20Gostaria%20de%20solicitar%20um%20serviço%20da%20Resolve%20Casa%20Nova%20em%20Tangará%20da%20Serra."
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 11px",
                  borderRadius: "8px",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 800,
                  textDecoration: "none",
                }}
              >
                <MessageCircle size={13} />
                <span>Plantão (65) 99988-3320</span>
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
                <span style={{ color: "#38bdf8" }}>ar condicionado</span>: em Tangará da Serra, a Casa Nova{" "}
                <span style={{ color: "#facc15" }}>Resolve</span>.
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
                alt="Resolve Bob - Especialista Casa Nova"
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
                ⭐ <span>Olá! Eu sou o Bob, técnico da Casa Nova em TGA!</span>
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
                background: "#e0f2fe",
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
                Atendimento com taxa zero de deslocamento na área urbana e tempo estimado em tempo real.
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
                📍 {b.nome} ({b.zona}) · {b.tempoMedioMin} min{" "}
                {b.taxaDeslocamento === 0 ? "· Deslocamento Grátis" : `· Taxa R$ ${b.taxaDeslocamento}`}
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

        {/* Banner de Feedback da Busca Inteligente */}
        {busca && (
          <div
            style={{
              background: "#f0f9ff",
              border: "1px solid #bae6fd",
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
                Exibindo <strong>{servicosFiltrados.length}</strong> itens homologados com NCM, tributação LC 116 e
                dados fiscais completos (base de 7.500+ itens oficiais SINAPI-MT / Resolve Casa Nova).
              </div>
            </div>

            <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
              {(
                [
                  { id: "todos", label: "Todos" },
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
                                : "#e0f2fe",
                        border:
                          srv.categoria === "outros"
                            ? "1px solid #d8b4fe"
                            : srv.origemTipo === "sinapi_material"
                              ? "1px solid #a7f3d0"
                              : srv.origemTipo === "sinapi_servico"
                                ? "1px solid #fed7aa"
                                : "1px solid #bae6fd",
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
                    style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 8px", lineHeight: 1.3 }}
                  >
                    {srv.titulo}
                  </h3>

                  <p
                    style={{ fontSize: "13px", color: "#334155", lineHeight: 1.5, margin: "0 0 12px", fontWeight: 500 }}
                  >
                    {srv.descricao}
                  </p>

                  {/* Linha Fiscal & Contábil Oficial */}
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
              Não encontrou o que procurava em nosso catálogo de 7.500+ itens?
            </h3>
            <p style={{ fontSize: "14px", color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
              Atendemos absolutamente <strong>qualquer reparo ou reforma</strong> em Tangará da Serra. Desde uma simples
              troca de lâmpadas até obras estruturais pesadas. Envie a descrição do que você precisa para receber visita
              técnica rápida e orçamento prévio sem compromisso!
            </p>
            <div style={{ marginTop: 12, fontSize: "12px", color: "#475569" }}>
              📋 Registro Fiscal: LC 116 Subitem 07.05 · CNAE 4330-4/99 · ISSQN 2,00% Tangará da Serra · CFOP 5.933 ·
              Garantia 90 dias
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
              Um especialista experiente e homologado da Resolve Casa Nova à sua disposição para realizar uma lista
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
                    style={{ fontSize: "13px", color: "#334155", margin: "0 0 18px", lineHeight: 1.5, fontWeight: 500 }}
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
        {/* SEÇÃO 3.6: 4 PILARES DE GARANTIA E CONFIANÇA CASA NOVA     */}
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
              Por que a Resolve Casa Nova é a Escolha Mais Segura para o seu Imóvel?
            </h2>
            <p style={{ fontSize: "15px", color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
              Acabe com técnicos sumidos, orçamentos inflados e serviços sem nota. Nós operamos com padrões corporativos
              e garantia jurídica em cada reparo realizado.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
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

        {/* ========================================================= */}
        {/* SEÇÃO 3.7: DEPOIMENTOS REAIS DE CLIENTES DE TANGARÁ DA SERRA */}
        {/* ========================================================= */}
        <section style={{ marginTop: "70px", paddingTop: "40px", borderTop: "2px solid #e2e8f0" }}>
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#b45309",
                background: "#fef3c7",
                border: "1px solid #fde68a",
                padding: "4px 12px",
                borderRadius: "16px",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                display: "inline-block",
                marginBottom: "8px",
              }}
            >
              Avaliação 4.95 / 5 Estrelas no Google
            </span>
            <h2 style={{ fontSize: "30px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              O que dizem os Moradores e Empresas de Tangará da Serra
            </h2>
            <p style={{ fontSize: "15px", color: "#334155", maxWidth: "600px", margin: "0 auto" }}>
              Mais de 1.800 atendimentos realizados com laudo formal e satisfação comprovada na região do Parecis.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "24px" }}>
            {[
              {
                nome: "Dr. Marcelo Castilho",
                bairro: "Jardim Europa · Residencial",
                servico: "Modernização de Quadro Elétrico & Proteção DPS",
                depoimento:
                  "Excelente trabalho no quadro elétrico da minha casa e consultório. O técnico Carlos chegou no horário marcado, com ferramental completo e emitiu a NFS-e na hora pelo celular. Não tive mais quedas de energia.",
                estrelas: 5,
              },
              {
                nome: "Helena Siqueira Meirelles",
                bairro: "Jardim Tarumã · Casa Térrea",
                servico: "Válvula Hydra & Pressurização de Rede SAMAE",
                depoimento:
                  "Resolveram um vazamento oculto que dois encanadores autônomos não conseguiram encontrar. O atendimento pelo WhatsApp foi rápido e o pagamento no Pix com desconto foi super prático. Empresa séria!",
                estrelas: 5,
              },
              {
                nome: "Rogério Paes de Barros",
                bairro: "Centro Comercial · Av. Brasil",
                servico: "Contrato Resolve Club Empresarial (Climatização)",
                depoimento:
                  "Assinamos o plano comercial para nossas 3 lojas na Avenida Brasil. A manutenção mensal dos aparelhos de ar split funciona impecavelmente e reduziu nossa conta de energia. O suporte é nota 10.",
                estrelas: 5,
              },
            ].map((dep) => (
              <div
                key={dep.nome}
                style={{
                  background: "#ffffff",
                  borderRadius: "16px",
                  border: "1.5px solid #cbd5e1",
                  padding: "24px",
                  boxShadow: "0 6px 18px rgba(15,23,42,0.04)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div style={{ display: "flex", gap: 3, marginBottom: 12 }}>
                    {[1, 2, 3, 4, 5].slice(0, dep.estrelas).map((starVal) => (
                      <Star key={`star-${dep.nome}-${starVal}`} size={16} color="#b45309" fill="#b45309" />
                    ))}
                  </div>
                  <p
                    style={{
                      fontSize: "14px",
                      color: "#1e293b",
                      lineHeight: 1.6,
                      fontStyle: "italic",
                      margin: "0 0 16px",
                      fontWeight: 500,
                    }}
                  >
                    "{dep.depoimento}"
                  </p>
                </div>
                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 14 }}>
                  <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{dep.nome}</div>
                  <div style={{ fontSize: "12px", color: "#0369a1", fontWeight: 700 }}>{dep.bairro}</div>
                  <div style={{ fontSize: "11px", color: "#475569", marginTop: 2 }}>{dep.servico}</div>
                </div>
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
            <div style={{ maxWidth: "680px", margin: "0 auto", textAlign: "center", marginBottom: "28px" }}>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 12px",
                  borderRadius: "20px",
                  background: "#e0f2fe",
                  color: "#0369a1",
                  fontSize: "12px",
                  fontWeight: 700,
                  marginBottom: 10,
                }}
              >
                <Clock size={13} />
                <span>Rastreamento Hiperlocalizado · Tangará da Serra (MT)</span>
              </div>
              <h2 style={{ fontSize: "26px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>
                Acompanhe sua Ordem de Serviço em Tempo Real
              </h2>
              <p style={{ fontSize: "14px", color: "#334155", margin: 0 }}>
                Consulte o status do chamado, localização da viatura, laudo técnico formal e prazo de garantia de 90
                dias.
              </p>
            </div>

            {/* Campo de Busca de Protocolo */}
            <div
              style={{ display: "flex", justifyContent: "center", gap: 10, maxWidth: "520px", margin: "0 auto 16px" }}
            >
              <input
                type="text"
                value={protocoloBusca}
                onChange={(e) => setProtocoloBusca(e.target.value.toUpperCase())}
                placeholder="Ex: RES-2026-101 ou OS-2026-101"
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  fontWeight: 600,
                  outline: "none",
                }}
              />
            </div>

            {/* Atalhos Rápidos para Ordens no Sistema */}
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
              <span style={{ alignSelf: "center", fontWeight: 600 }}>Atalhos no sistema:</span>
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
                  {o.numeroOs} ({o.bairro})
                </button>
              ))}
            </div>

            {/* Detalhes da OS Encontrada */}
            {osRastreamentoAtual ? (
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
                {/* Cabeçalho do Cartão da OS */}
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

                  {/* Status Badge */}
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
                              : osRastreamentoAtual.status === "no_local"
                                ? "#dbeafe"
                                : osRastreamentoAtual.status === "tecnico_a_caminho"
                                  ? "#ffedd5"
                                  : "#f1f5f9",
                        color:
                          osRastreamentoAtual.status === "concluido"
                            ? "#15803d"
                            : osRastreamentoAtual.status === "em_execucao"
                              ? "#b45309"
                              : osRastreamentoAtual.status === "no_local"
                                ? "#1d4ed8"
                                : osRastreamentoAtual.status === "tecnico_a_caminho"
                                  ? "#c2410c"
                                  : "#475569",
                      }}
                    >
                      {osRastreamentoAtual.status === "concluido" && "✓ Serviço Concluído com Laudo"}
                      {osRastreamentoAtual.status === "em_execucao" && "⚙ Em Execução Técnica no Local"}
                      {osRastreamentoAtual.status === "no_local" && "📍 Técnico Chegou ao Imóvel (GPS)"}
                      {osRastreamentoAtual.status === "tecnico_a_caminho" && "🚗 Técnico em Deslocamento"}
                      {osRastreamentoAtual.status === "tecnico_alocado" && "👷 Técnico Alocado · Rota Confirmada"}
                      {osRastreamentoAtual.status === "agendado_online" && "📅 Agendado Online · Aguardando Saída"}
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
                  }}
                >
                  <img
                    src={osRastreamentoAtual.tecnicoAlocado.fotoUrl}
                    alt={osRastreamentoAtual.tecnicoAlocado.nome}
                    style={{ width: "54px", height: "54px", borderRadius: "50%", objectFit: "cover" }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "11px", fontWeight: 700, color: "#f97316", textTransform: "uppercase" }}>
                      Técnico Especialista Homologado
                    </div>
                    <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>
                      {osRastreamentoAtual.tecnicoAlocado.nome} · Reg. {osRastreamentoAtual.tecnicoAlocado.matricula}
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
                        gap: 4,
                        color: "#ea580c",
                        fontWeight: 700,
                        fontSize: "13px",
                      }}
                    >
                      <Star size={14} fill="#ea580c" />
                      <span>{osRastreamentoAtual.tecnicoAlocado.avaliacao}</span>
                    </div>
                    <a
                      href={`https://wa.me/55${osRastreamentoAtual.tecnicoAlocado.telefone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: "12px",
                        color: "#16a34a",
                        fontWeight: 700,
                        textDecoration: "none",
                        marginTop: 4,
                      }}
                    >
                      <MessageCircle size={13} />
                      <span>WhatsApp Técnico</span>
                    </a>
                  </div>
                </div>

                {/* Linha do Tempo da Ordem de Serviço */}
                <div style={{ marginBottom: 24 }}>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: 12,
                      textTransform: "uppercase",
                    }}
                  >
                    Linha do Tempo de Atendimento
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {osRastreamentoAtual.historico.map((h, i) => (
                      <div
                        key={`${h.dataHora}-${h.status}`}
                        style={{
                          display: "flex",
                          gap: 12,
                          alignItems: "flex-start",
                          fontSize: "13px",
                        }}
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
                          <span style={{ fontSize: "12px", color: "#334155" }}>Registrado por: {h.responsavel}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Certificado de Laudo Técnico e Garantia se Concluído */}
                {osRastreamentoAtual.laudoTecnico && (
                  <div
                    style={{
                      background: "#ffffff",
                      border: "2px solid #16a34a",
                      borderRadius: "12px",
                      padding: "20px",
                      marginBottom: 20,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <ShieldCheck size={20} color="#16a34a" />
                      <span style={{ fontSize: "15px", fontWeight: 800, color: "#16a34a" }}>
                        Certificado de Garantia & Laudo Formal ({osRastreamentoAtual.laudoTecnico.numeroLaudo})
                      </span>
                    </div>
                    <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 10px" }}>
                      {osRastreamentoAtual.laudoTecnico.parecerTecnico}
                    </p>
                    <div style={{ fontSize: "12px", color: "#334155", marginBottom: 6 }}>
                      Materiais utilizados:{" "}
                      <strong>{osRastreamentoAtual.laudoTecnico.materiaisUtilizados.join(", ")}</strong>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderTop: "1px solid #e2e8f0",
                        paddingTop: 10,
                      }}
                    >
                      <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                        Garantia Válida até: {osRastreamentoAtual.laudoTecnico.garantiaValidade} (
                        {osRastreamentoAtual.laudoTecnico.garantiaDias} dias)
                      </span>
                      <span style={{ fontSize: "12px", color: "#334155", fontStyle: "italic" }}>
                        {osRastreamentoAtual.laudoTecnico.assinaturaTecnico}
                      </span>
                    </div>
                  </div>
                )}

                {/* Barra de Ações: Simulação Autônoma & Suporte */}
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
                  {osRastreamentoAtual.status !== "concluido" ? (
                    <button
                      type="button"
                      onClick={() => avancarStatusSimulacao(osRastreamentoAtual.id)}
                      style={{
                        padding: "8px 16px",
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
                      <span>⚡ Teste: Avançar Status da OS (Simulação)</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: "13px", color: "#16a34a", fontWeight: 700 }}>
                      ✓ Ordem de Serviço concluída com garantia formal de 90 dias
                    </span>
                  )}

                  <a
                    href={`https://wa.me/5565999883320?text=Olá!%20Gostaria%20de%20informações%20sobre%20minha%20Ordem%20de%20Serviço%20${osRastreamentoAtual.numeroOs}%20(Protocolo%20${osRastreamentoAtual.protocolo})`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      fontSize: "13px",
                      color: "#16a34a",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <MessageCircle size={15} />
                    <span>Falar com a Central no WhatsApp →</span>
                  </a>
                </div>
              </div>
            ) : (
              <div style={{ textAlign: "center", color: "#334155", padding: "20px" }}>
                Nenhuma Ordem de Serviço encontrada com o protocolo informado. Digite um protocolo válido acima.
              </div>
            )}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 6.5: CASOS REAIS DE ANTES E DEPOIS EM TANGARÁ       */}
        {/* ========================================================= */}
        <section id="antes-depois" style={{ marginTop: "70px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
          <div style={{ textAlign: "center", marginBottom: "36px" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#0284c7",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Comprovação Técnica em Tangará da Serra
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, color: "#0f172a", margin: "6px 0 8px" }}>
              Casos Reais de Antes e Depois com Laudo Formal
            </h2>
            <p style={{ fontSize: "14px", color: "#334155", maxWidth: "620px", margin: "0 auto" }}>
              Veja como nossa equipe técnica transforma a infraestrutura de imóveis locais, entregando segurança,
              acabamento perfeito e 90 dias de garantia com emissão de laudo técnico oficial.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 24 }}>
            {[
              {
                titulo: "Modernização de Quadro Elétrico & Proteção DPS",
                bairro: "Jardim Europa · Residencial",
                cliente: "Dr. Marcelo Castilho",
                tecnico: "Carlos Eduardo Santos (CFT-MT 2091)",
                antes:
                  "Quadro antigo NEMA com fiação desorganizada, aquecimento excessivo e sem proteção contra raios.",
                depois:
                  "Quadro barramento DIN moderno, disjuntores bipolares curva C, DPS Clamper anti-raio e balanceamento de fases.",
                resultado:
                  "Zero risco de curto, eliminação de quedas de energia e redução de 18% no aquecimento residual.",
                laudo: "LAUDO-TGA-2026-101 (Garantia 90 dias)",
                cor: "#0284c7",
              },
              {
                titulo: "Válvula Hydra & Pressurização de Rede SAMAE",
                bairro: "Tarumã · Casa Térrea",
                cliente: "Helena Siqueira Meirelles",
                tecnico: "Lucas Silveira (Técnico Master)",
                antes:
                  "Vazamento contínuo na válvula acoplada, descarga fraca e barulho metálico nos canos ao fechar registros.",
                depois:
                  "Substituição completa do mecanismo Hydra Max Deca, vedação com anéis nitrílicos e ajuste de vazão.",
                resultado:
                  "Economia de mais de 4.000 litros de água por mês e funcionamento silencioso com pressão uniforme.",
                laudo: "LAUDO-TGA-2026-104 (Garantia 90 dias)",
                cor: "#16a34a",
              },
              {
                titulo: "Higienização Profunda & Carga R410A em Ar Split",
                bairro: "Centro Comercial · Escritório",
                cliente: "Agropecuária & Rações Pantanal",
                tecnico: "Carlos Eduardo Santos (Climatização)",
                antes:
                  "Ar condicionado com odor desagradável, serpentina obstruída por poeira e sem resfriar no calor de 40°C.",
                depois:
                  "Higienização antibacteriana com produto biodegradável, limpeza das turbinas, vácuo e reposição de gás R410A.",
                resultado:
                  "Ar 100% puro, resfriamento em menos de 8 minutos e motor operando em amperagem ideal sem sobrecarga.",
                laudo: "LAUDO-TGA-2026-102 (Garantia 90 dias)",
                cor: "#f97316",
              },
            ].map((caso) => (
              <div
                key={caso.titulo}
                style={{
                  background: "#ffffff",
                  borderRadius: 16,
                  border: "1px solid #e2e8f0",
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  boxShadow: "0 4px 14px rgba(15,23,42,0.03)",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: 12,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background: `${caso.cor}15`,
                        color: caso.cor,
                      }}
                    >
                      {caso.bairro}
                    </span>
                    <span style={{ fontSize: 11, color: "#475569", fontWeight: 700 }}>{caso.laudo}</span>
                  </div>
                  <h3 style={{ fontSize: 17, fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>{caso.titulo}</h3>
                  <div style={{ fontSize: 12, color: "#334155", marginBottom: 14 }}>
                    Cliente: <strong>{caso.cliente}</strong> · Técnico: {caso.tecnico}
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12, marginBottom: 16 }}>
                    <div
                      style={{
                        background: "#fef2f2",
                        borderRadius: 8,
                        padding: "8px 12px",
                        borderLeft: "3px solid #ef4444",
                      }}
                    >
                      <strong style={{ color: "#b91c1c" }}>Antes: </strong>
                      <span style={{ color: "#7f1d1d" }}>{caso.antes}</span>
                    </div>
                    <div
                      style={{
                        background: "#f0fdf4",
                        borderRadius: 8,
                        padding: "8px 12px",
                        borderLeft: "3px solid #22c55e",
                      }}
                    >
                      <strong style={{ color: "#15803d" }}>Depois: </strong>
                      <span style={{ color: "#14532d" }}>{caso.depois}</span>
                    </div>
                  </div>
                </div>

                <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: 12 }}>
                  <div style={{ fontSize: 12, color: "#334155", fontWeight: 600 }}>
                    ✨ <strong>Resultado Prático:</strong> {caso.resultado}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================= */}
        {/* SEÇÃO 6.6: SIMULADOR INTELIGENTE 360 DE REFORMA & OBRA    */}
        {/* ========================================================= */}
        <section id="simulador-360" style={{ marginTop: "70px", paddingTop: "40px", borderTop: "1px solid #e2e8f0" }}>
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
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 }}>
                1. Selecione o Tipo do seu Imóvel:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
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
              <label style={{ display: "block", fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 }}>
                2. Selecione o Pacote de Serviços Desejado:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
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
        {/* SEÇÃO: SEJA UM PRESTADOR PARCEIRO DA CASA NOVA RESOLVE   */}
        {/* ========================================================= */}
        <section
          id="seja-parceiro"
          style={{
            marginTop: "80px",
            padding: "48px 32px",
            borderRadius: "20px",
            background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
            color: "#ffffff",
            boxShadow: "0 15px 40px rgba(9,30,58,0.3)",
            position: "relative",
            overflow: "hidden",
            border: "1px solid rgba(56,189,248,0.3)",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: "-40px",
              bottom: "-40px",
              opacity: 0.07,
              transform: "rotate(-15deg)",
              pointerEvents: "none",
            }}
          >
            <HardHat size={340} color="#ffffff" />
          </div>

          <div style={{ maxWidth: "960px", position: "relative", zIndex: 1 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "rgba(56,189,248,0.2)",
                border: "1px solid rgba(56,189,248,0.4)",
                padding: "6px 14px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: 800,
                color: "#38bdf8",
                marginBottom: "14px",
              }}
            >
              <HardHat size={16} color="#f59e0b" />
              Recrutamento & Captação Contínua de Profissionais Parceiros · Tangará da Serra (MT)
            </div>

            <h2 style={{ fontSize: "32px", fontWeight: 900, margin: "0 0 14px", lineHeight: "1.2", color: "#ffffff" }}>
              Trabalhe Conosco como Prestador Parceiro Homologado Resolve Casa Nova
            </h2>

            <p style={{ fontSize: "15px", color: "#e0f2fe", lineHeight: "1.6", margin: "0 0 24px" }}>
              Convocação aberta para todos os profissionais de Tangará da Serra! Seja para serviços residenciais,
              comerciais ou rurais, conectamos você a centenas de clientes com demanda diária garantida, repasses
              pontuais semanais via Pix e suporte completo da Construtora Casa Nova.
            </p>

            {/* GRID DE TODOS OS TIPOS DE PROFISSIONAIS BUSCADOS */}
            <div style={{ marginBottom: "26px" }}>
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#fcd34d",
                  marginBottom: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sparkles size={16} color="#fcd34d" />
                CAPTAÇÃO ATIVA PARA TODOS OS TIPOS DE PROFISSIONAIS:
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {[
                  "⚡ Eletricista (NR-10 / Padrão Energisa)",
                  "🚰 Encanador & Hidráulica (Samae)",
                  "❄️ Climatização & Ar Inverter (42°C TGA)",
                  "🧱 Pedreiro & Alvenaria Estrutural",
                  "🎨 Pintor Imobiliário & Acabamento Fino",
                  "🏠 Calheiro & Telhadista (Temporais TGA)",
                  "🪵 Marceneiro & Montador de Móveis",
                  "🔲 Gesseiro & Drywall",
                  "🪟 Vidraceiro & Box Blindex",
                  "💧 Poço Artesiano & Bombas Submersas",
                  "🚪 Fechaduras Digitais & CFTV Intelbras",
                  "🌿 Jardineiro & Paisagista",
                  "✨ Limpeza Pós-Obra & Higienização",
                  "⚙️ Serralheiro, Portões & Solda",
                  "🏗️ Mestre de Obras & Empreiteiro",
                ].map((prof) => (
                  <span
                    key={prof}
                    style={{
                      background: "rgba(255,255,255,0.12)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "#ffffff",
                      fontSize: "12px",
                      fontWeight: 700,
                      padding: "5px 12px",
                      borderRadius: "8px",
                      backdropFilter: "blur(4px)",
                    }}
                  >
                    {prof}
                  </span>
                ))}
              </div>
            </div>

            {/* 3 PILARES DO MODELO DE PARCERIA (COM DESTAQUE PARA AS PEÇAS EXCLUSIVAS) */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "14px",
                marginBottom: "30px",
              }}
            >
              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  padding: "16px",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    color: "#38bdf8",
                    fontSize: "14px",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <DollarSign size={18} color="#38bdf8" /> Repasses Pontuais via Pix
                </div>
                <div style={{ fontSize: "12px", color: "#e2e8f0", lineHeight: "1.5" }}>
                  Fechamento semanal transparente de mão de obra. Pagamento direto na sua chave Pix toda sexta-feira.
                </div>
              </div>

              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(249,115,22,0.4)",
                  padding: "16px",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    color: "#fb923c",
                    fontSize: "14px",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Boxes size={18} color="#fb923c" /> Peças Exclusivas da Nossa Loja
                </div>
                <div style={{ fontSize: "12px", color: "#e2e8f0", lineHeight: "1.5" }}>
                  O prestador retira peças e insumos a preço de custo no nosso almoxarifado próprio, debitadas
                  diretamente da OS. Sem tirar dinheiro do bolso!
                </div>
              </div>

              <div
                style={{
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid rgba(34,197,94,0.4)",
                  padding: "16px",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    fontWeight: 800,
                    color: "#4ade80",
                    fontSize: "14px",
                    marginBottom: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <ShieldCheck size={18} color="#4ade80" /> Portal Completo do Prestador
                </div>
                <div style={{ fontSize: "12px", color: "#e2e8f0", lineHeight: "1.5" }}>
                  Acompanhe no celular todas as suas Ordens de Serviço, faturamento a receber, peças a pagar e saldo
                  líquido conciliado em tempo real.
                </div>
              </div>
            </div>

            {/* BOTÕES DE AÇÃO PRINCIPAIS */}
            <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setModalParceiroAberto(true)}
                style={{
                  background: "linear-gradient(135deg, #16a34a, #15803d)",
                  color: "#ffffff",
                  border: "none",
                  padding: "14px 26px",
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
                  fontWeight: 800,
                  fontSize: "14px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  boxShadow: "0 4px 15px rgba(9,30,58,0.3)",
                }}
              >
                <Wrench size={18} color="#f59e0b" />
                Já sou Parceiro · Acessar Meu Portal
              </button>

              <a
                href="https://wa.me/5565996604681?text=Olá!%20Sou%20prestador%20de%20serviço%20em%20Tangará%20da%20Serra%20e%20gostaria%20de%20saber%20mais%20sobre%20o%20credenciamento%20de%20parceiros%20da%20Resolve%20Casa%20Nova."
                target="_blank"
                rel="noreferrer"
                style={{
                  background: "rgba(255,255,255,0.12)",
                  color: "#ffffff",
                  border: "1px solid rgba(255,255,255,0.3)",
                  padding: "13px 20px",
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
                Dúvidas no WhatsApp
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

      {/* 5. MODAL / DRAWER DO CARRINHO DE AGENDAMENTO COMPLETO */}
      {modalSacolaAberta && (
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop dismiss
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop dismiss
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalSacolaAberta(false);
          }}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.65)",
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
              maxWidth: "560px",
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "28px",
              position: "relative",
              boxShadow: "0 25px 50px rgba(0,0,0,0.25)",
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
                color: "#475569",
              }}
            >
              <X size={20} />
            </button>

            {/* CABEÇALHO DO CARRINHO */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "16px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShoppingCart size={22} color="#f97316" />
                  <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: 0 }}>
                    Carrinho de Agendamento
                  </h3>
                </div>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                  Atendimento em <strong>{bairroSelecionado.nome}</strong> (Tangará da Serra · MT)
                </p>
              </div>

              {calcItens.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCalcItens([])}
                  style={{
                    background: "#fee2e2",
                    color: "#b91c1c",
                    border: "none",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Trash2 size={12} /> Limpar
                </button>
              )}
            </div>

            {/* CASO VAZIO: EMPTY STATE ILUSTRADO E AMIGÁVEL */}
            {calcItens.length === 0 ? (
              <div style={{ textAlign: "center", padding: "36px 16px" }}>
                <div
                  style={{
                    width: "68px",
                    height: "68px",
                    borderRadius: "50%",
                    background: "#f8fafc",
                    border: "2px dashed #cbd5e1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                  }}
                >
                  <ShoppingCart size={32} color="#94a3b8" />
                </div>
                <h4 style={{ fontSize: "17px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>
                  Seu carrinho de agendamento está vazio
                </h4>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#64748b",
                    margin: "0 0 24px",
                    lineHeight: 1.5,
                    maxWidth: "420px",
                    marginLeft: "auto",
                    marginRight: "auto",
                  }}
                >
                  Nenhum serviço selecionado no momento. Escolha serviços de marido de aluguel, elétrica Energisa,
                  hidráulica SAMAE ou ar-condicionado em nosso catálogo com taxa zero de deslocamento em Tangará!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setModalSacolaAberta(false);
                    const el = document.getElementById("catalogo");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }}
                  style={{
                    padding: "12px 24px",
                    borderRadius: "10px",
                    background: "#f97316",
                    color: "#ffffff",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 4px 14px rgba(249,115,22,0.35)",
                  }}
                >
                  Explorar Catálogo de Serviços ↓
                </button>
              </div>
            ) : (
              <>
                {/* LISTAGEM DE SERVIÇOS NO CARRINHO */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                  {resumoCalc.itensDetalhados.map((it) => (
                    <div
                      key={it.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "10px 12px",
                        background: "#f8fafc",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0, paddingRight: 8 }}>
                        <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>{it.titulo}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          R$ {it.precoUnit} unit. · ⏱️ {it.tempoEstimado}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            background: "#ffffff",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => alterarQtdCalc(it.id, -1)}
                            style={{
                              width: 28,
                              height: 28,
                              border: "none",
                              background: "none",
                              cursor: "pointer",
                              fontWeight: 800,
                            }}
                          >
                            -
                          </button>
                          <span style={{ fontSize: "12px", fontWeight: 800, minWidth: 20, textAlign: "center" }}>
                            {it.qtd}
                          </span>
                          <button
                            type="button"
                            onClick={() => alterarQtdCalc(it.id, 1)}
                            style={{
                              width: 28,
                              height: 28,
                              border: "none",
                              background: "none",
                              cursor: "pointer",
                              fontWeight: 800,
                            }}
                          >
                            +
                          </button>
                        </div>

                        <div
                          style={{
                            minWidth: 60,
                            textAlign: "right",
                            fontWeight: 900,
                            color: "#0f172a",
                            fontSize: "13px",
                          }}
                        >
                          R$ {it.valorTotal}
                        </div>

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
                          title="Remover do carrinho"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* CAMPO DE CUPOM DE DESCONTO */}
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px",
                    borderRadius: "10px",
                    border: "1px solid #e2e8f0",
                    marginBottom: "14px",
                  }}
                >
                  <label
                    style={{ display: "block", fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: 6 }}
                  >
                    🎟️ Possui Cupom de Desconto Casa Nova?
                  </label>
                  <div style={{ display: "flex", gap: 6 }}>
                    <input
                      type="text"
                      placeholder="Ex: TANGARA15, CASANOVA10, PRIMEIRAOBRA"
                      value={cupomCarrinho}
                      onChange={(e) => setCupomCarrinho(e.target.value.toUpperCase())}
                      style={{
                        flex: 1,
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: 700,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const cod = cupomCarrinho.trim().toUpperCase();
                        const c = servicoCuponsErpKytto.obterPorIdOuCodigo(cod);
                        if (c && c.status === "ativo") {
                          setCupomAplicado(c);
                        } else {
                          alert("Cupom não encontrado ou inativo no ERP. Tente TANGARA15 ou CASANOVA10.");
                        }
                      }}
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "8px 14px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Aplicar
                    </button>
                  </div>
                  {cupomAplicado && (
                    <div style={{ fontSize: "11px", color: "#16a34a", fontWeight: 800, marginTop: 6 }}>
                      ✓ Cupom <strong>{cupomAplicado.codigo}</strong> aplicado com sucesso (
                      {cupomAplicado.tipoDesconto === "porcentagem"
                        ? `${cupomAplicado.valorDesconto}% OFF`
                        : `R$ ${cupomAplicado.valorDesconto / 100} OFF`}
                      )!
                    </div>
                  )}
                </div>

                {/* VALORES E TOTALIZADORES DETALHADOS */}
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "14px",
                    borderRadius: "10px",
                    marginBottom: "18px",
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#334155" }}>
                    <span>Subtotal dos serviços ({resumoCalc.itensDetalhados.length} itens):</span>
                    <span>R$ {resumoCalc.subtotal}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, color: "#334155" }}>
                    <span>Deslocamento em Tangará ({bairroSelecionado.nome}):</span>
                    <span style={{ color: "#16a34a", fontWeight: 800 }}>GRÁTIS (Taxa Zero)</span>
                  </div>
                  {resumoCalc.valorDescontoCupom > 0 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 6,
                        color: "#ea580c",
                        fontWeight: 700,
                      }}
                    >
                      <span>Desconto Cupom ({cupomAplicado?.codigo || ""}):</span>
                      <span>- R$ {resumoCalc.valorDescontoCupom}</span>
                    </div>
                  )}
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
                    <div>
                      <span style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a" }}>Total no Pix à Vista:</span>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>ou em até 12x no cartão de crédito</div>
                    </div>
                    <span style={{ fontSize: "22px", fontWeight: 900, color: "#16a34a" }}>
                      R$ {resumoCalc.totalGeralPix}
                    </span>
                  </div>
                </div>

                {/* BOTÕES DE FINALIZAÇÃO */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <button
                    type="button"
                    onClick={iniciarAgendamentoSacola}
                    style={{
                      padding: "13px",
                      borderRadius: "10px",
                      border: "none",
                      background: "linear-gradient(135deg, #091e3a 0%, #0284c7 100%)",
                      color: "#ffffff",
                      fontSize: "14px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      boxShadow: "0 4px 12px rgba(2,132,199,0.3)",
                    }}
                  >
                    <Calendar size={18} color="#38bdf8" />
                    <span>Avançar para Agendamento Online Imediato →</span>
                  </button>

                  <a
                    href={`https://wa.me/5565999883320?text=${encodeURIComponent(
                      `Olá! Gostaria de agendar estes serviços selecionados no carrinho da Loja Resolve Casa Nova em Tangará da Serra:

` +
                        resumoCalc.itensDetalhados
                          .map((it) => `• ${it.qtd}x ${it.titulo} - R$ ${it.valorTotal}`)
                          .join("\n") +
                        `

🏘️ Bairro: ${bairroSelecionado.nome}
` +
                        (cupomAplicado ? `🎟️ Cupom: ${cupomAplicado.codigo}\n` : "") +
                        `💰 Total no Pix: R$ ${resumoCalc.totalGeralPix}

Gostaria de confirmar a data e horário para a visita do técnico!`,
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "12px",
                      borderRadius: "8px",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 800,
                      textDecoration: "none",
                      textAlign: "center",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <MessageCircle size={17} />
                    <span>Enviar Carrinho no WhatsApp do Plantão TGA</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      setModalSacolaAberta(false);
                      const primeiroSrv =
                        SERVICOS_RESOLVE.find((s) => s.id === calcItens[0]?.id) || SERVICOS_RESOLVE[0]!;
                      abrirCheckoutPix(primeiroSrv);
                    }}
                    style={{
                      padding: "11px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <CreditCard size={16} />
                    <span>Pagar Agora com Pix Instantâneo (QR Code Dinâmico)</span>
                  </button>
                </div>
              </>
            )}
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
              Resolve Casa Nova · Marido de Aluguel e Reformas Prediais. Unidade oficial do Grupo Casa Nova com
              atendimento em Tangará da Serra e região do Médio-Norte.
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
              💬 WhatsApp Plantão: (65) 99988-3320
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
            color: "#334155",
          }}
        >
          <div>© 2026 Resolve Casa Nova · Todos os direitos reservados. Tangará da Serra - MT.</div>
          <div>Kytto Sovereign Platform</div>
        </div>
      </footer>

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
                          R$ {s.precoUnitario * s.quantidade}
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
                      color: infoCepBrasil ? (infoCepBrasil.atendidoPresencial ? "#059669" : "#b45309") : "#0080A9",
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
                        : "1px solid #bae6fd",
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
                      <MapPin size={15} color="#0080A9" />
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
                          border: cepValidoTga ? "2px solid #0080A9" : "2px solid #cbd5e1",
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
                        background: "#0080A9",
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
                            {c.cep} · {c.bairro} ({c.zona}){" "}
                            {c.taxaDeslocamento === 0 ? "· Grátis" : `· +R$ ${c.taxaDeslocamento}`}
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
                        <span>
                          Taxa de Deslocamento:{" "}
                          {infoCepBrasil.taxaDeslocamento === 0
                            ? "Deslocamento Grátis"
                            : `+R$ ${infoCepBrasil.taxaDeslocamento}`}
                        </span>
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
                        maridos de aluguel do Resolve Casa Nova realizam atendimentos presenciais exclusivamente no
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
                            background: "#0080A9",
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
                        <span>
                          {itemCepAtivo.taxaDeslocamento === 0
                            ? "Deslocamento Grátis"
                            : `Taxa: +R$ ${itemCepAtivo.taxaDeslocamento}`}
                        </span>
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
                          {b.nome}{" "}
                          {b.taxaDeslocamento === 0
                            ? "· Deslocamento Grátis"
                            : `· Deslocamento +R$ ${b.taxaDeslocamento}`}{" "}
                          (~{b.tempoMedioMin} min)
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
                          "Atenção: Endereço localizado fora de Tangará da Serra (MT). A base presencial do Resolve Casa Nova é exclusiva para Tangará da Serra e microrregião (raio de 35 km). Clique em 'Mudar para CEP de Tangará da Serra' ou 'Solicitar Orçamento / Consultoria Remota' para prosseguir.",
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
                    Horários Disponíveis (Vagas em Tempo Real)
                  </label>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {slotsDisponiveis.map((slot) => {
                      const selecionado = slotSelecionado === slot.label;
                      const esgotado = slot.status === "esgotado";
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
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color:
                                slot.status === "disponivel"
                                  ? "#16a34a"
                                  : slot.status === "poucas_vagas"
                                    ? "#ea580c"
                                    : "#94a3b8",
                            }}
                          >
                            {slot.status === "disponivel" && `🟢 ${slot.vagasDisponiveis} vagas livres`}
                            {slot.status === "poucas_vagas" && "🟡 Última vaga"}
                            {slot.status === "esgotado" && "🔴 Esgotado"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card de Alocação Autônoma do Especialista */}
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  <img
                    src={tecnicoAlocadoPrevisto.fotoUrl}
                    alt={tecnicoAlocadoPrevisto.nome}
                    style={{ width: "44px", height: "44px", borderRadius: "50%", objectFit: "cover" }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "10px", fontWeight: 800, color: "#f97316", textTransform: "uppercase" }}>
                      Especialista Alocado pelo Sistema
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a" }}>
                      {tecnicoAlocadoPrevisto.nome} · Avaliação {tecnicoAlocadoPrevisto.avaliacao} ★
                    </div>
                    <div style={{ fontSize: "11px", color: "#334155" }}>
                      {tecnicoAlocadoPrevisto.especialidade} · Viatura {tecnicoAlocadoPrevisto.veiculo}
                    </div>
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
                      placeholder="Ex: RESOLVE10 ou BOSQUE15"
                      value={cupomCodigoDigitado}
                      onChange={(e) => setCupomCodigoDigitado(e.target.value.toUpperCase().replace(/\s+/g, ""))}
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
                        onClick={() => aplicarCupomNaSacola()}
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
                        Aplicar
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
                    <span>R$ {totaisAgendamento.subtotal.toFixed(2).replace(".", ",")}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, color: "#334155" }}>
                    <span>Deslocamento ({bairroSelecionado.nome}):</span>
                    <span>
                      {totaisAgendamento.taxa === 0
                        ? "GRÁTIS"
                        : `R$ ${totaisAgendamento.taxa.toFixed(2).replace(".", ",")}`}
                    </span>
                  </div>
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
                    <span style={{ color: "#16a34a" }}>R$ {totaisAgendamento.total.toFixed(2).replace(".", ",")}</span>
                  </div>
                </div>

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
                    <span>Confirmar Agendamento Autônomo</span>
                  </button>
                </div>
              </form>
            )}

            {/* ETAPA 5: Conclusão Autônoma & Integrações Digitais */}
            {passoAgendamento === 5 && osCriada && (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle2 size={48} color="#16a34a" style={{ margin: "0 auto 10px" }} />
                <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                  Agendamento Confirmado com Sucesso!
                </h3>
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
                  Ordem de Serviço <strong>{osCriada.numeroOs}</strong> criada com protocolo{" "}
                  <strong>{osCriada.protocolo}</strong>.
                </p>

                {/* Card de Resumo do Atendimento */}
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    padding: "16px",
                    textAlign: "left",
                    marginBottom: 20,
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#334155" }}>Data & Horário:</span>
                    <strong style={{ color: "#0f172a" }}>
                      {osCriada.dataAgendada} ({osCriada.slotHorario})
                    </strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#334155" }}>Localização em Tangará:</span>
                    <strong style={{ color: "#0f172a" }}>
                      CEP {osCriada.cep || "78300-060"} · {osCriada.bairro}
                    </strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#334155" }}>Técnico Especialista:</span>
                    <strong style={{ color: "#0f172a" }}>{osCriada.tecnicoAlocado.nome}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                    <span style={{ color: "#334155" }}>Viatura Homologada:</span>
                    <strong style={{ color: "#0f172a" }}>
                      {osCriada.tecnicoAlocado.veiculo} ({osCriada.tecnicoAlocado.placa})
                    </strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid #e2e8f0",
                      paddingTop: 8,
                    }}
                  >
                    <span style={{ color: "#334155" }}>Total do Chamado:</span>
                    <strong style={{ color: "#16a34a", fontSize: "15px" }}>
                      R$ {osCriada.valorTotal.toFixed(2).replace(".", ",")}
                    </strong>
                  </div>
                </div>

                {/* Chave Pix para Cópia caso aplicável */}
                {osCriada.modalidadePagamento.includes("pix") && (
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: "10px",
                      padding: "12px",
                      marginBottom: 18,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        color: "#16a34a",
                        textTransform: "uppercase",
                        marginBottom: 4,
                      }}
                    >
                      Chave Pix Oficial da Resolve Casa Nova
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <input
                        readOnly
                        value="financeiro@casanova.kytto.com.br"
                        style={{
                          flex: 1,
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "12px",
                          background: "#ffffff",
                          fontFamily: "monospace",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText("financeiro@casanova.kytto.com.br");
                          setCopiouChavePix(true);
                          setTimeout(() => setCopiouChavePix(false), 3000);
                        }}
                        style={{
                          padding: "8px 14px",
                          borderRadius: "6px",
                          border: "none",
                          background: copiouChavePix ? "#16a34a" : "#0f172a",
                          color: "#ffffff",
                          fontSize: "12px",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {copiouChavePix ? "✓ Copiado" : "Copiar Pix"}
                      </button>
                    </div>
                  </div>
                )}

                {/* CENTRAL DE DISPAROS WHATSAPP MULTI-DESTINO */}
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1px solid #86efac",
                    borderRadius: "12px",
                    padding: "16px",
                    marginBottom: 20,
                    textAlign: "left",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          display: "inline-block",
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: "#16a34a",
                          boxShadow: "0 0 8px #22c55e",
                        }}
                      />
                      <strong style={{ fontSize: "14px", color: "#14532d" }}>
                        Notificações WhatsApp em Tempo Real (Multi-Destino)
                      </strong>
                    </div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 700,
                        background: "#dcfce7",
                        color: "#166534",
                        padding: "3px 8px",
                        borderRadius: 6,
                      }}
                    >
                      Servidor Kytto Ativo
                    </span>
                  </div>

                  <p style={{ fontSize: "12px", color: "#166534", margin: "0 0 14px", lineHeight: 1.4 }}>
                    {statusWhatsAutonomo ||
                      "Mensagens oficiais despachadas via servidor de mensageria para o Cliente, Prestador de Serviço e Central de Operações."}
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                    {/* 1. MENSAGEM DO CLIENTE */}
                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid #bbf7d0",
                        borderRadius: "8px",
                        padding: "10px 12px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>
                            📱 1. WhatsApp do Cliente
                          </span>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              color: "#16a34a",
                              background: "#f0fdf4",
                              padding: "1px 6px",
                              borderRadius: 4,
                            }}
                          >
                            Enviado
                          </span>
                        </div>
                        <div style={{ fontSize: "11px", color: "#475569", marginTop: 2 }}>
                          {osCriada.clienteNome} · <strong>{osCriada.clienteTelefone}</strong> (Comprovante, Horário e
                          Chave Pix)
                        </div>
                      </div>

                      <a
                        href={
                          envioMultiploResult?.disparos.find((d) => d.destinatario === "cliente")?.urlWhatsAppWeb ||
                          `https://wa.me/${osCriada.clienteTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                            `Olá, ${osCriada.clienteNome}! Sua OS *${osCriada.numeroOs}* foi agendada para ${osCriada.dataAgendada} às ${osCriada.slotHorario} com o técnico ${osCriada.tecnicoAlocado.nome}.`,
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          background: "#16a34a",
                          color: "#ffffff",
                          padding: "6px 12px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <MessageCircle size={13} />
                        <span>Abrir WhatsApp</span>
                      </a>
                    </div>

                    {/* 2. MENSAGEM DO PRESTADOR DE SERVIÇO / TÉCNICO */}
                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid #bbf7d0",
                        borderRadius: "8px",
                        padding: "10px 12px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>
                            👷 2. Prestador de Serviço / Técnico Alocado
                          </span>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              color: "#0284c7",
                              background: "#e0f2fe",
                              padding: "1px 6px",
                              borderRadius: 4,
                            }}
                          >
                            Escalado
                          </span>
                        </div>
                        <div style={{ fontSize: "11px", color: "#475569", marginTop: 2 }}>
                          {osCriada.tecnicoAlocado.nome} ·{" "}
                          <strong>{osCriada.tecnicoAlocado.telefone || "(65) 99988-3321"}</strong> (Ficha técnica,
                          Endereço e Rota Maps)
                        </div>
                      </div>

                      <a
                        href={
                          envioMultiploResult?.disparos.find((d) => d.destinatario === "prestador")?.urlWhatsAppWeb ||
                          `https://wa.me/${(osCriada.tecnicoAlocado.telefone || "65999883321").replace(/\D/g, "")}?text=${encodeURIComponent(
                            `*NOVA OS RESOLVE:* ${osCriada.numeroOs} | Cliente: ${osCriada.clienteNome} (${osCriada.clienteTelefone}) | Local: ${osCriada.endereco}, Nº ${osCriada.numero} - ${osCriada.bairro} | Data: ${osCriada.dataAgendada} (${osCriada.slotHorario}) | Valor: R$ ${osCriada.valorTotal.toFixed(2)}`,
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          background: "#0284c7",
                          color: "#ffffff",
                          padding: "6px 12px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <MessageCircle size={13} />
                        <span>Avisar Prestador</span>
                      </a>
                    </div>

                    {/* 3. CENTRAL DE OPERAÇÕES & PLANTÃO */}
                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid #bbf7d0",
                        borderRadius: "8px",
                        padding: "10px 12px",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: "12px", fontWeight: 800, color: "#0f172a" }}>
                            🏢 3. Central de Operações & Plantão TGA
                          </span>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 700,
                              color: "#ea580c",
                              background: "#ffedd5",
                              padding: "1px 6px",
                              borderRadius: 4,
                            }}
                          >
                            Monitoramento
                          </span>
                        </div>
                        <div style={{ fontSize: "11px", color: "#475569", marginTop: 2 }}>
                          Despacho Operacional · <strong>(65) 99988-3320</strong> (Sincronizado no ERP & Painel de
                          Ordens)
                        </div>
                      </div>

                      <a
                        href={
                          envioMultiploResult?.disparos.find((d) => d.destinatario === "central")?.urlWhatsAppWeb ||
                          `https://wa.me/5565999883320?text=${encodeURIComponent(
                            `*ALERTA CENTRAL RESOLVE:* Nova OS *${osCriada.numeroOs}* confirmada para ${osCriada.dataAgendada} (${osCriada.slotHorario}) no bairro ${osCriada.bairro}. Técnico: ${osCriada.tecnicoAlocado.nome}. Cliente: ${osCriada.clienteNome}.`,
                          )}`
                        }
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          background: "#0f172a",
                          color: "#ffffff",
                          padding: "6px 12px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          whiteSpace: "nowrap",
                        }}
                      >
                        <MessageCircle size={13} />
                        <span>Central / Plantão</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* CARD DE SINAL EMERGENCIAL 50% & VALIDAÇÃO INTELIGENTE POR IA */}
                <div
                  style={{
                    background: "#fff7ed",
                    border: "2px solid #f97316",
                    borderRadius: "10px",
                    padding: "14px",
                    marginBottom: 12,
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span
                        style={{
                          background: "#ea580c",
                          color: "#ffffff",
                          fontSize: "10px",
                          fontWeight: 900,
                          padding: "3px 7px",
                          borderRadius: "4px",
                        }}
                      >
                        REGRA EMERGENCIAL 50%
                      </span>
                      <span style={{ fontSize: "13px", fontWeight: 800, color: "#9a3412" }}>
                        Sinal Prévio Obrigatório: R$ {((osCriada.valorTotal || 380) * 0.5).toFixed(2)}
                      </span>
                    </div>
                    <span style={{ fontSize: "11px", color: "#c2410c", fontWeight: 700 }}>
                      {osCriada.status === "sinal_validado_despacho_autorizado"
                        ? "✓ Sinal Validado & Conciliado"
                        : "Aguardando Comprovante"}
                    </span>
                  </div>

                  <p style={{ fontSize: "12px", color: "#7c2d12", margin: 0, lineHeight: 1.4 }}>
                    Para liberação e saída imediata da viatura de plantão, efetue o pagamento de 50% do sinal (via Pix,
                    TED ou Cartão). A nossa Inteligência Artificial analisa seu comprovante em tempo real, efetua a
                    conciliação automática no Financeiro e libera o técnico na hora!
                  </p>

                  <button
                    type="button"
                    onClick={() => {
                      setOsParaValidarComprovante(osCriada);
                      setModalValidarComprovanteAberto(true);
                    }}
                    style={{
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background:
                        osCriada.status === "sinal_validado_despacho_autorizado"
                          ? "#16a34a"
                          : "linear-gradient(135deg, #ea580c 0%, #c2410c 100%)",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 900,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      boxShadow: "0 4px 12px rgba(234,88,12,0.3)",
                    }}
                  >
                    <Sparkles size={16} />
                    <span>
                      {osCriada.status === "sinal_validado_despacho_autorizado"
                        ? "✓ Comprovante Validado & Sinal Conciliado (Ver Detalhes)"
                        : "🤖 Anexar Comprovante & Validar com IA (Baixa Automática) →"}
                    </span>
                  </button>
                </div>

                {/* Botões de Ação Imediata */}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {/* Botão de Checkout & Meios de Pagamento Online */}
                  <button
                    type="button"
                    onClick={() => setModalCheckoutPublicoAberto(true)}
                    style={{
                      padding: "12px",
                      borderRadius: "8px",
                      border: "none",
                      background: "linear-gradient(135deg, #091e3a 0%, #0369a1 100%)",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      boxShadow: "0 4px 12px rgba(3, 105, 161, 0.25)",
                    }}
                  >
                    <CreditCard size={16} color="#38bdf8" />
                    <span>Pagar Online Agora (Pix Dinâmico, Cartão 12x, Boleto)</span>
                  </button>
                  {/* Google Calendar Link */}
                  <a
                    href={gerarLinkCalendario(osCriada).googleCalendarUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontSize: "13px",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <Calendar size={15} color="#0284c7" />
                    <span>Adicionar ao Google Agenda</span>
                  </a>

                  {/* Acompanhar Rastreamento */}
                  <button
                    type="button"
                    onClick={() => {
                      setModalAgendamento(false);
                      const el = document.getElementById("rastreamento");
                      if (el) el.scrollIntoView({ behavior: "smooth" });
                    }}
                    style={{
                      padding: "10px",
                      borderRadius: "8px",
                      background: "#0f172a",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 800,
                      border: "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                    }}
                  >
                    <Search size={15} />
                    <span>Rastrear Minha Ordem de Serviço ao Vivo</span>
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
                    const nova = criarAssinaturaClub({
                      clienteNome: nomeAssinante,
                      clienteTelefone: whatsappAssinante,
                      clienteEndereco: enderecoAssinante,
                      bairro: enderecoAssinante.includes("-")
                        ? enderecoAssinante.split("-").pop()?.trim()
                        : "Tangará da Serra",
                      planoId: planoModal.id,
                      planoNome: planoModal.nome,
                      valorMensal: planoModal.precoMensal,
                      visitasMensaisInclusas:
                        planoModal.id === "comercial_predial" ? 10 : planoModal.id === "residencial_plus" ? 4 : 2,
                    });
                    setPlanoSucesso(nova.codigo);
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
                <p style={{ fontSize: "13px", color: "#334155", margin: "0 0 16px" }}>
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

      {/* PORTAL DO PRESTADOR PARCEIRO (ORDENS DE SERVIÇO, PEÇAS DO ALMOXARIFADO E FATURAMENTO) */}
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
          const srvCustom: ServicoResolve = {
            id: `srv-custom-${Date.now()}`,
            titulo: `Sob Medida: ${dados.descricao.slice(0, 45)}...`,
            descricao: dados.descricao,
            categoria: "outros",
            categoriaNome: "Serviço Sob Medida",
            incluso: ["Visita técnica", "Mão de obra especializada", "Garantia 90 dias"],
            tempoEstimado: "2h a 4h",
            tipoPreco: "a_partir",
            preco: dados.valorEstimado || 350,
            unidade: "serviço",
            origemTipo: "resolve",
          };
          if (dados.clienteNome) setNomeCliente(dados.clienteNome);
          if (dados.clienteTelefone) setTelefoneCliente(dados.clienteTelefone);
          const achadoBairro = BAIRROS_TANGARA.find((b) => b.nome === dados.bairro);
          if (achadoBairro) setBairroSelecionadoId(achadoBairro.id);
          iniciarAgendamentoServico(srvCustom);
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
        aoSucesso={(_nova) => {
          setOrdensServicoLista(carregarOrdensServico());
        }}
      />

      {/* MODAL DE CHECKOUT & MEIOS DE PAGAMENTO */}
      {modalCheckoutPublicoAberto && osCriada && (
        <ModalCheckoutPagamentos
          aberto={modalCheckoutPublicoAberto}
          aoFechar={() => setModalCheckoutPublicoAberto(false)}
          valorTotal={osCriada.valorTotal}
          ordemServicoId={osCriada.id}
          numeroOs={osCriada.numeroOs}
          clienteNome={osCriada.clienteNome}
          clienteTelefone={osCriada.clienteTelefone}
          descricaoServico={osCriada.servicos?.map((s) => s.titulo).join(", ") || "Serviços Resolve Casa Nova"}
          aoConcluirPagamento={({ forma, valorPago, nsu }) => {
            alert(
              `Pagamento de R$ ${valorPago.toFixed(2)} via ${forma.toUpperCase()} confirmado! Comprovante autenticado sob NSU: ${nsu}.`,
            );
            setModalCheckoutPublicoAberto(false);
          }}
        />
      )}
    </div>
  );
}
