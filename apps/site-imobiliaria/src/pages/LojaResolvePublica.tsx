import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Hammer,
  HardHat,
  Home,
  MessageCircle,
  Paintbrush,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";

export interface ServicoResolve {
  id: string;
  categoria:
    | "eletrica"
    | "hidraulica"
    | "alvenaria"
    | "pintura"
    | "montagem"
    | "seguranca"
    | "climatizacao"
    | "diarias";
  categoriaNome: string;
  titulo: string;
  descricao: string;
  incluso: string[];
  tempoEstimado: string;
  preco: number;
  tipoPreco: "fixo" | "a_partir" | "hora" | "diaria" | "m2";
  destaque?: boolean;
  popular?: boolean;
}

const SERVICOS_RESOLVE: ServicoResolve[] = [
  // ELÉTRICA & ILUMINAÇÃO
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
    titulo: "Instalação de Chuveiro Elétrico + Fiação Segura",
    descricao:
      "Troca ou instalação completa de chuveiro elétrico convencional ou eletrônico, conferindo bitola de fios e aterramento.",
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
  },
  {
    id: "srv-003",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Troca de Disjuntores e Adequação de Quadro Elétrico",
    descricao:
      "Identificação de sobrecarga, substituição de disjuntores antigos ou desarmando e aperto de barramentos.",
    incluso: ["Disjuntor bipolar/unipolar DIN", "Termografia rápida de conexões", "Etiquetagem dos circuitos"],
    tempoEstimado: "1h 30min",
    preco: 140,
    tipoPreco: "a_partir",
  },
  {
    id: "srv-004",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Tomadas e Interruptores (Novo Padrão)",
    descricao:
      "Substituição de tomadas antigas, instalação de pontos adicionais 10A/20A 110V ou 220V com acabamento perfeito.",
    incluso: ["Até 4 tomadas/interruptores", "Teste de fase e terra", "Placas e módulos inclusos mediante opção"],
    tempoEstimado: "1h",
    preco: 80,
    tipoPreco: "fixo",
  },
  {
    id: "srv-005",
    categoria: "eletrica",
    categoriaNome: "Elétrica & Iluminação",
    titulo: "Instalação de Ventilador de Teto com Controle",
    descricao:
      "Montagem, balanceamento e ligação elétrica segura de ventilador de teto em laje ou estrutura reforçada.",
    incluso: [
      "Fixação com buchas estruturais",
      "Ligação na chave de parede ou controle remoto",
      "Teste de rotação e ruído",
    ],
    tempoEstimado: "1h 45min",
    preco: 150,
    tipoPreco: "fixo",
  },

  // HIDRÁULICA & DESENTUPIMENTO
  {
    id: "srv-006",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Troca de Torneiras, Sifões e Válvulas de Pia",
    descricao:
      "Substituição de torneiras de cozinha, lavatório, tanques, sifões flexíveis ou rígidos e eliminação de pinga-pinga.",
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
    titulo: "Reparo de Caixa Acoplada e Válvula Hydra",
    descricao:
      "Conserto de vaso com vazamento contínuo, troca de torre de entrada, mecanismo de saída ou reparo de válvula Hydra.",
    incluso: ["Regulagem de nível de água", "Substituição da boia e vedante", "Economia imediata de água"],
    tempoEstimado: "1h 15min",
    preco: 120,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-008",
    categoria: "hidraulica",
    categoriaNome: "Hidráulica & Encanador",
    titulo: "Desentupimento de Ralos, Pias e Vasos Sanitários",
    descricao: "Desobstrução técnica mecânica de canos e esgotos sem quebrar pisos ou danificar louças sanitárias.",
    incluso: [
      "Máquina desentupidora manual/elétrica",
      "Limpeza de caixa de gordura ou sifão",
      "Higienização final da área",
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
      "Ligação dos pontos de alimentação de água fria/quente, escoamento de esgoto e nivelamento dos pés do eletrodoméstico.",
    incluso: ["Torneira dupla ou niple adaptador", "Mangueira de drenagem fixada", "Teste completo de lavagem e ciclo"],
    tempoEstimado: "1h",
    preco: 95,
    tipoPreco: "fixo",
  },

  // OBRAS PESADAS & ALVENARIA
  {
    id: "srv-010",
    categoria: "alvenaria",
    categoriaNome: "Obras Pesadas & Reformas",
    titulo: "Assentamento de Porcelanato e Pisos Cerâmicos",
    descricao:
      "Mão de obra de pedreiro especialista para colocação de porcelanato retificado, régua amadeirada ou piso vinílico.",
    incluso: [
      "Nivelamento e espaçadores niveladores",
      "Cortes retos e especiais com riscadeira",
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
    titulo: "Reforma Completa de Banheiro Residencial/Comercial",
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
    titulo: "Paredes e Forros em Drywall (Gesso Acartonado)",
    descricao:
      "Divisórias acústicas para escritórios, fechamentos de ambientes residenciais ou rebaixamento de forro com tabica.",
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
    titulo: "Demolição, Quebra-Quebra e Abertura de Vãos",
    descricao:
      "Remoção de paredes não-estruturais, retirada de azulejos antigos e abertura de vãos para portas e janelas.",
    incluso: ["Isolamento com lona contra poeira", "Armazenamento em sacos de ráfia", "Equipe experiente com EPI"],
    tempoEstimado: "Diária de equipe",
    preco: 450,
    tipoPreco: "diaria",
  },

  // PINTURA & TEXTURAS
  {
    id: "srv-014",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura Residencial Completa de Cômodo (Teto + Paredes)",
    descricao:
      "Lixamento técnico, correção de imperfeições com massa corrida e aplicação de 2 a 3 demãos de tinta látex acrílica.",
    incluso: [
      "Proteção de pisos e rodapés com fita e lona",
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
      "Acabamentos sofisticados para fachadas, muros ou paredes de destaque com produtos impermeabilizantes de alta durabilidade.",
    incluso: [
      "Fundo preparador de paredes",
      "Aplicação com desempenadeira de aço",
      "Resistência contra sol e chuva de MT",
    ],
    tempoEstimado: "Por m²",
    preco: 38,
    tipoPreco: "m2",
  },
  {
    id: "srv-016",
    categoria: "pintura",
    categoriaNome: "Pintura Profissional",
    titulo: "Pintura de Grades, Portões e Esquadrias Metálicas",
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
    titulo: 'Instalação de Suporte de TV em Parede ou Painel (até 85")',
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
    titulo: "Montagem e Desmontagem de Guarda-Roupas e Armários",
    descricao:
      "Montagem de móveis comprados na internet ou desmontagem e remontagem para mudanças residenciais em Tangará.",
    incluso: [
      "Montador profissional com parafusadeiras",
      "Regulagem de dobradiças e gavetas",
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
    titulo: "Instalação de Cortinas, Persianas, Quadros e Espelhos",
    descricao:
      "Instalação de varões simples e duplos, trilhos suíços, persianas horizontais/verticais e espelhos bisotados pesados.",
    incluso: ["Até 3 itens no mesmo atendimento", "Buchas de ancoragem seguras", "Alinhamento com nível laser"],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },
  {
    id: "srv-020",
    categoria: "montagem",
    categoriaNome: "Montagem & Marcenaria",
    titulo: "Instalação de Varal de Teto com Manivela ou Parede",
    descricao: "Fixação de varal em laje ou teto de gesso com estrutura reforçada e passagem de cordas resistentes.",
    incluso: ["Carretilhas e buchas inclusas", "Corda de polipropileno trançada", "Teste com peso"],
    tempoEstimado: "1h",
    preco: 100,
    tipoPreco: "fixo",
  },

  // FECHADURAS, PORTAS & SEGURANÇA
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
    ],
    tempoEstimado: "1h 30min",
    preco: 190,
    tipoPreco: "fixo",
    destaque: true,
  },
  {
    id: "srv-022",
    categoria: "seguranca",
    categoriaNome: "Fechaduras & Portas",
    titulo: "Troca de Fechadura Convencional, Travas e Miolo",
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
    titulo: "Regulagem de Portas, Dobradiças e Instalação de Mola Aérea",
    descricao:
      "Ajuste de portas arrastando no chão, colocação de batedores, travas magnéticas e molas hidráulicas para lojas.",
    incluso: [
      "Aplainamento leve da base da porta",
      "Aperto ou troca de dobradiças",
      "Regulagem da força de fechamento",
    ],
    tempoEstimado: "1h",
    preco: 110,
    tipoPreco: "fixo",
  },

  // CLIMATIZAÇÃO & AR CONDICIONADO
  {
    id: "srv-024",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Higienização Completa com Bactericida para Ar Split",
    descricao:
      "Limpeza profunda da serpentina evaporadora, turbina, bandeja de dreno e filtros com aplicação de bactericida hospitalar.",
    incluso: [
      "Coletor de água e proteção do ambiente",
      "Desinfecção contra fungos e ácaros",
      "Melhora no rendimento e economia",
    ],
    tempoEstimado: "1h 15min",
    preco: 160,
    tipoPreco: "fixo",
    popular: true,
  },
  {
    id: "srv-025",
    categoria: "climatizacao",
    categoriaNome: "Climatização & Ar Split",
    titulo: "Instalação Completa de Ar Condicionado Split (até 18.000 BTUs)",
    descricao:
      "Instalação de evaporadora e condensadora com tubulação de cobre isolada, dreno e vácuo técnico no sistema.",
    incluso: ["Até 3 metros de linha frigorígena", "Suporte galvanizado para condensadora", "Teste com bomba de vácuo"],
    tempoEstimado: "3h",
    preco: 450,
    tipoPreco: "a_partir",
  },

  // DIÁRIAS COMPLETAS DE MARIDO DE ALUGUEL
  {
    id: "srv-026",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Meia Diária Marido de Aluguel (4 Horas de Reparos Ilimitados)",
    descricao:
      "Você faz uma lista de tudo o que precisa ser consertado ou instalado e o profissional realiza sem limite de tarefas no período.",
    incluso: [
      "4 horas dedicadas no local",
      "Profissional multitarefas com kit de ferramentas completo",
      "Reparos elétricos, hidráulicos e montagem",
    ],
    tempoEstimado: "4 horas contínuas",
    preco: 210,
    tipoPreco: "diaria",
    popular: true,
  },
  {
    id: "srv-027",
    categoria: "diarias",
    categoriaNome: "Diárias de Marido de Aluguel",
    titulo: "Diária Completa Marido de Aluguel (8 Horas de Reparos Ilimitados)",
    descricao:
      "Ideal para mudanças de casa, revisão geral de imóveis alugados ou mutirão de melhorias e consertos na residência ou loja.",
    incluso: [
      "8 horas completas de trabalho",
      "Revisão preventiva hidráulica e elétrica",
      "Montagem de móveis, furos e instalações",
    ],
    tempoEstimado: "8 horas (dia inteiro)",
    preco: 360,
    tipoPreco: "diaria",
    destaque: true,
  },
];

const CATEGORIAS = [
  { id: "todas", label: "Todos os Serviços", icone: Wrench },
  { id: "eletrica", label: "Elétrica & Iluminação", icone: Zap },
  { id: "hidraulica", label: "Hidráulica & Encanador", icone: Flame },
  { id: "alvenaria", label: "Obras Pesadas & Reformas", icone: Hammer },
  { id: "pintura", label: "Pintura & Texturas", icone: Paintbrush },
  { id: "montagem", label: "Montagem & Instalações", icone: Building2 },
  { id: "seguranca", label: "Fechaduras & Portas", icone: ShieldCheck },
  { id: "climatizacao", label: "Climatização & Ar Split", icone: Sparkles },
  { id: "diarias", label: "Diárias Marido de Aluguel", icone: Home },
];

export default function LojaResolvePublica() {
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todas");
  const [busca, setBusca] = useState<string>("");
  const [servicoSelecionado, setServicoSelecionado] = useState<ServicoResolve | null>(null);
  const [modalAgendamento, setModalAgendamento] = useState<boolean>(false);
  const [sucessoAgendamento, setSucessoAgendamento] = useState<string | null>(null);
  const [modalPix, setModalPix] = useState<ServicoResolve | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [pixPago, setPixPago] = useState(false);
  const [buscaTabela, setBuscaTabela] = useState("");

  const abrirCheckoutPix = (srv: ServicoResolve) => {
    setModalPix(srv);
    setPixCopiado(false);
    setPixPago(false);
  };

  // Campos do formulário de agendamento
  const [nomeCliente, setNomeCliente] = useState("");
  const [telefoneCliente, setTelefoneCliente] = useState("");
  const [tipoImovel, setTipoImovel] = useState("casa");
  const [enderecoImovel, setEnderecoImovel] = useState("");
  const [dataDesejada, setDataDesejada] = useState("");
  const [turnoDesejado, setTurnoDesejado] = useState("manha");
  const [observacoes, setObservacoes] = useState("");

  const servicosFiltrados = SERVICOS_RESOLVE.filter((s) => {
    const atendeCategoria = categoriaAtiva === "todas" || s.categoria === categoriaAtiva;
    const atendeBusca =
      !busca ||
      s.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      s.descricao.toLowerCase().includes(busca.toLowerCase()) ||
      s.categoriaNome.toLowerCase().includes(busca.toLowerCase());
    return atendeCategoria && atendeBusca;
  });

  const abrirAgendamento = (srv: ServicoResolve) => {
    setServicoSelecionado(srv);
    setModalAgendamento(true);
    setSucessoAgendamento(null);
  };

  const confirmarAgendamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeCliente || !telefoneCliente || !enderecoImovel) {
      alert("Por favor, preencha seu nome, WhatsApp e endereço.");
      return;
    }
    const protocolo = `RES-${Math.floor(100000 + Math.random() * 900000)}`;
    setSucessoAgendamento(protocolo);

    // Preparar mensagem de WhatsApp
    const msg = encodeURIComponent(
      `Olá! Acabei de solicitar o serviço "${servicoSelecionado?.titulo}" pela Loja Resolve Casa Nova.\n\n` +
        `📋 Protocolo: *${protocolo}*\n` +
        `👤 Nome: ${nomeCliente}\n` +
        `📱 WhatsApp: ${telefoneCliente}\n` +
        `🏠 Tipo de Imóvel: ${tipoImovel.toUpperCase()}\n` +
        `📍 Endereço: ${enderecoImovel} (Tangará da Serra)\n` +
        `📅 Data Preferida: ${dataDesejada || "O mais rápido possível"}\n` +
        `⏰ Turno: ${turnoDesejado === "manha" ? "Manhã (08h às 12h)" : turnoDesejado === "tarde" ? "Tarde (13h às 18h)" : "Emergencial / Imediato"}\n` +
        (observacoes ? `📝 Detalhes: ${observacoes}\n` : "") +
        `💰 Valor Estimado: R$ ${servicoSelecionado?.preco},00`,
    );

    setTimeout(() => {
      window.open(`https://wa.me/5565999883320?text=${msg}`, "_blank");
    }, 1200);
  };

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", fontFamily: "inherit", color: "#0f172a" }}>
      {/* Topo / Aviso Oficial do Grupo Casa Nova */}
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
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "#38bdf8", fontWeight: 700 }}>
            <Building2 size={14} /> GRUPO CASA NOVA
          </span>
          <span>·</span>
          <span>Tangará da Serra e Região · MT</span>
          <span>·</span>
          <span style={{ color: "#10b981", fontWeight: 600 }}>● Técnicos de Plantão Disponíveis</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <a
            href="https://wa.me/5565999883320"
            target="_blank"
            rel="noreferrer"
            style={{
              color: "#38bdf8",
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontWeight: 600,
            }}
          >
            <MessageCircle size={14} /> WhatsApp: (65) 99988-3320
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
            }}
          >
            Acesso ERP Backoffice →
          </Link>
        </div>
      </div>

      {/* Header Principal da Loja Resolve Casa Nova */}
      <header
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          position: "sticky",
          top: 0,
          zIndex: 100,
          boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "16px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          {/* Logo Brand */}
          <Link
            to="/loja-resolve"
            style={{ textDecoration: "none", display: "flex", alignItems: "center", gap: "12px" }}
          >
            <img
              src="/assets/logo-resolve.png"
              alt="Resolve Casa Nova Logo"
              style={{ height: "48px", width: "auto", objectFit: "contain" }}
            />
            <div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 900,
                  color: "#091e3a",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.1,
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
                Reparos · Reformas · Marido de Aluguel
              </div>
            </div>
          </Link>

          {/* Barra de Busca de Serviços */}
          <div
            style={{
              flex: "1 1 360px",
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
              placeholder="O que você precisa consertar hoje? Ex: chuveiro, lâmpada, pia, pintura..."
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
                padding: "8px 14px",
                borderRadius: "8px",
                fontWeight: 700,
                fontSize: "12px",
                textDecoration: "none",
                border: "1px solid #cbd5e1",
              }}
            >
              <HardHat size={15} color="#f59e0b" /> Modo Técnico (App)
            </Link>
            <a
              href="https://wa.me/5565999883320?text=Ol%C3%A1!%20Gostaria%20de%20um%20or%C3%A7amento%20para%20reparo%20ou%20reforma%20da%20Resolve%20Casa%20Nova."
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
              <MessageCircle size={16} /> Chamar no WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* Hero Banner Vibrante e Confiável */}
      <section
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
          color: "#ffffff",
          padding: "56px 24px 64px",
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
                  padding: "5px 12px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#38bdf8",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  marginBottom: "16px",
                }}
              >
                <Sparkles size={14} /> Solução Completa de Manutenção do Grupo Casa Nova
              </div>
              <h1
                style={{
                  fontSize: "38px",
                  fontWeight: 900,
                  margin: "0 0 16px",
                  lineHeight: 1.15,
                  letterSpacing: "-0.02em",
                }}
              >
                Do conserto de uma torneira à grande obra: a Casa Nova Resolve.
              </h1>
              <p
                style={{
                  fontSize: "17px",
                  color: "#cbd5e1",
                  lineHeight: 1.6,
                  margin: "0 0 28px",
                }}
              >
                Empresa completa de marido de aluguel e reformas para sua{" "}
                <strong>casa, apartamento, condomínio ou loja</strong>. Eletricistas, encanadores, pedreiros, pintores e
                montadores de confiança, com tabela de preços clara, nota fiscal e <strong>garantia de 90 dias</strong>.
              </p>

              {/* Destaques / Selos de Confiança */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "14px",
                  paddingTop: "10px",
                }}
              >
                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 16px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
                    <ShieldCheck size={18} color="#10b981" /> Garantia de 90 Dias
                  </div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                    Zero retrabalho ou refazemos sem custo adicional.
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 16px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
                    <Clock size={18} color="#38bdf8" /> Chegada em 40 Min
                  </div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                    Viaturas em prontidão em Tangará da Serra.
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 16px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
                    <Star size={18} color="#f59e0b" /> Nota 4.9 de 5.0
                  </div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                    Mais de 1.450 clientes atendidos com nota máxima.
                  </div>
                </div>

                <div
                  style={{
                    background: "rgba(255,255,255,0.08)",
                    borderRadius: "10px",
                    padding: "12px 16px",
                    border: "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
                    <CheckCircle2 size={18} color="#a855f7" /> Nota Fiscal & Recibo
                  </div>
                  <div style={{ fontSize: "12px", color: "#94a3b8", marginTop: "4px" }}>
                    NFS-e oficial da Prefeitura de Tangará da Serra.
                  </div>
                </div>
              </div>
            </div>

            {/* Mascote Oficial 'Resolve Bob' em Destaque */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  background: "#ffffff",
                  color: "#091e3a",
                  padding: "14px 20px",
                  borderRadius: "16px",
                  fontSize: "13px",
                  fontWeight: 800,
                  boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
                  marginBottom: "-20px",
                  zIndex: 10,
                  textAlign: "center",
                  border: "2px solid #38bdf8",
                  maxWidth: "320px",
                }}
              >
                🛠️ &ldquo;Oi! Eu sou o <strong>Resolve Bob</strong>. Cuidamos da sua obra ou reparo do início ao fim com
                garantia de 90 dias!&rdquo;
              </div>
              <img
                src="/assets/mascote-resolve.png"
                alt="Resolve Bob - Mascote Oficial Resolve Casa Nova"
                style={{
                  width: "100%",
                  maxWidth: "360px",
                  height: "auto",
                  objectFit: "contain",
                  filter: "drop-shadow(0 20px 35px rgba(0,0,0,0.4))",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Barra de Filtros por Categoria */}
      <section
        style={{
          background: "#ffffff",
          borderBottom: "1px solid #e2e8f0",
          padding: "16px 24px",
          position: "sticky",
          top: "73px",
          zIndex: 90,
        }}
      >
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
      <main style={{ maxWidth: "1280px", margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "24px" }}>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#091e3a" }}>
              Serviços de Manutenção & Reparos Disponíveis
            </h2>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "14px" }}>
              Mostrando {servicosFiltrados.length} opções com contratação online ou visita técnica gratuita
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
              {/* Badges de destaque */}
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
                    <Flame size={12} /> Mais Pedido
                  </span>
                )}
                {srv.destaque && (
                  <span
                    style={{
                      background: "#e0f2fe",
                      color: "#0284c7",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 8px",
                      borderRadius: "6px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Star size={12} /> Destaque
                  </span>
                )}
              </div>

              {/* Informações Principais */}
              <div>
                <h3 style={{ fontSize: "17px", fontWeight: 800, margin: "0 0 8px", color: "#091e3a", lineHeight: 1.3 }}>
                  {srv.titulo}
                </h3>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px", lineHeight: 1.5 }}>
                  {srv.descricao}
                </p>

                {/* Itens Inclusos */}
                <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px", marginBottom: "20px" }}>
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#475569",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      marginBottom: "6px",
                    }}
                  >
                    O que está incluso:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12px", color: "#334155" }}>
                    {srv.incluso.map((item) => (
                      <li key={item} style={{ marginBottom: "3px" }}>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Rodapé do Card: Preço + Botão de Agendamento */}
              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 600 }}>
                    {srv.tipoPreco === "a_partir"
                      ? "A partir de"
                      : srv.tipoPreco === "m2"
                        ? "Valor por m²"
                        : srv.tipoPreco === "diaria"
                          ? "Valor da diária"
                          : "Valor fechado"}
                  </div>
                  <div style={{ fontSize: "22px", fontWeight: 900, color: "#0284c7" }}>
                    {reais(srv.preco)}
                    {srv.tipoPreco === "m2" && (
                      <span style={{ fontSize: "13px", fontWeight: 600, color: "#64748b" }}>/m²</span>
                    )}
                  </div>
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#10b981",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    <Clock size={12} /> {srv.tempoEstimado}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => abrirAgendamento(srv)}
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(9,30,58,0.15)",
                    transition: "background 0.2s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "#0284c7")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "#091e3a")}
                >
                  Agendar <ChevronRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* ========================================================================= */}
        {/* SEÇÃO: TABELA OFICIAL DE SERVIÇOS, PRAZOS & PREÇOS TRANSPARENTES          */}
        {/* ========================================================================= */}
        <div id="tabela-precos" style={{ marginTop: "64px" }}>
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
              Transparência Total sem Surpresas
            </span>
            <h2 style={{ fontSize: "30px", fontWeight: 900, color: "#091e3a", margin: "12px 0 8px" }}>
              Tabela Completa de Preços & Prazos Estimados
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "680px", margin: "0 auto" }}>
              Consulte a relação completa de mão de obra e diárias com garantia de 90 dias, nota fiscal eletrônica e
              atendimento padronizado.
            </p>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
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
                  placeholder="Filtrar serviço na tabela..."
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
                serviços cadastrados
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
                    <th style={{ padding: "12px 18px" }}>Serviço / Reparo</th>
                    <th style={{ padding: "12px 18px" }}>Categoria</th>
                    <th style={{ padding: "12px 18px" }}>Tempo Médio</th>
                    <th style={{ padding: "12px 18px" }}>Garantia</th>
                    <th style={{ padding: "12px 18px" }}>Preço Transparente</th>
                    <th style={{ padding: "12px 18px", textAlign: "right" }}>Ação Rápida</th>
                  </tr>
                </thead>
                <tbody>
                  {SERVICOS_RESOLVE.filter(
                    (s) =>
                      !buscaTabela ||
                      s.titulo.toLowerCase().includes(buscaTabela.toLowerCase()) ||
                      s.categoriaNome.toLowerCase().includes(buscaTabela.toLowerCase()),
                  ).map((srv) => (
                    <tr key={srv.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 18px", fontWeight: 700, color: "#0f172a" }}>
                        <div>{srv.titulo}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>{srv.incluso[0]}</div>
                      </td>
                      <td style={{ padding: "12px 18px", color: "#0284c7", fontWeight: 600 }}>{srv.categoriaNome}</td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{srv.tempoEstimado}</td>
                      <td style={{ padding: "12px 18px" }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "2px 8px",
                            borderRadius: 4,
                          }}
                        >
                          90 dias
                        </span>
                      </td>
                      <td style={{ padding: "12px 18px", fontSize: 15, fontWeight: 900, color: "#0f172a" }}>
                        {reais(srv.preco)} {srv.tipoPreco === "m2" ? "/m²" : ""}
                      </td>
                      <td style={{ padding: "12px 18px", textAlign: "right" }}>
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
              Assinaturas de Tranquilidade
            </span>
            <h2 style={{ fontSize: "28px", fontWeight: 900, margin: "10px 0 6px", color: "#091e3a" }}>
              Planos de Manutenção Preventiva Casa Nova
            </h2>
            <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "600px", margin: "0 auto" }}>
              Tenha um marido de aluguel e equipe técnica à disposição todo mês para você nunca mais se preocupar com
              vazamentos, lâmpadas ou consertos.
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
                  Residencial Essencial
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
                    <strong>2 visitas preventivas</strong> ou corretivas por mês
                  </li>
                  <li>Troca ilimitada de lâmpadas, tomadas e torneiras</li>
                  <li>Limpeza de sifões e caixa acoplada</li>
                  <li>Instalação gratuita de até 2 acessórios/mês</li>
                  <li>Atendimento preferencial em até 24h</li>
                </ul>
              </div>
              <a
                href="https://wa.me/5565999883320?text=Quero%20assinar%20o%20Plano%20Casa%20Tranquila%20da%20Resolve%20Casa%20Nova!"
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
                Assinar Plano Casa Tranquila
              </a>
            </div>

            {/* Plano 2: Condomínio Seguro (Destaque) */}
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
                boxShadow: "0 10px 30px rgba(2,132,199,0.15)",
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: "-12px",
                  right: "24px",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "3px 10px",
                  borderRadius: "12px",
                  textTransform: "uppercase",
                }}
              >
                Mais Escolhido por Síndicos
              </span>
              <div>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
                  Predial & Condomínios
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
                    <strong>Visitas semanais</strong> para manutenção das áreas comuns
                  </li>
                  <li>Revisão contínua de bombas, iluminação e interfonia</li>
                  <li>Limpeza de calhas e condutores antes de temporais</li>
                  <li>Pequenos reparos de alvenaria e pintura corretiva</li>
                  <li>Plantão emergencial com chegada em até 1 hora</li>
                  <li>Relatório técnico mensal para prestação de contas</li>
                </ul>
              </div>
              <a
                href="https://wa.me/5565999883320?text=Quero%20uma%20proposta%20do%20Plano%20Condom%C3%ADnio%20em%20Dia%20para%20o%20meu%20pr%C3%A9dio!"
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
                  Comércio & Escritórios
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
                    <strong>4 atendimentos no mês</strong> em horário flexível (inclusive noturno)
                  </li>
                  <li>Manutenção de portas de vidro, molas de piso e vitrines</li>
                  <li>Iluminação de vitrine e quadros de força</li>
                  <li>Higienização periódica de ar-condicionado</li>
                  <li>Nota fiscal PJ e faturamento em 30 dias</li>
                </ul>
              </div>
              <a
                href="https://wa.me/5565999883320?text=Quero%20conhecer%20o%20Plano%20Loja%20Sempre%20Nova%20para%20minha%20empresa!"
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
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            style={{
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
                  background: "#e0f2fe",
                  color: "#0369a1",
                  padding: "3px 8px",
                  borderRadius: 4,
                }}
              >
                PAGAMENTO PIX BANCO CENTRAL
              </span>
              <button
                type="button"
                onClick={() => setModalPix(null)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <h3 style={{ fontSize: 18, fontWeight: 900, color: "#091e3a", margin: "0 0 6px" }}>{modalPix.titulo}</h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              Garantia de 90 dias com Nota Fiscal Eletrônica e seguro de execução.
            </p>

            <div
              style={{
                background: "#f8fafc",
                borderRadius: 12,
                padding: "16px",
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>Valor a Pagar via Pix Instantâneo</div>
              <div style={{ fontSize: 28, fontWeight: 900, color: "#10b981" }}>{reais(modalPix.preco)}</div>
              <div style={{ fontSize: 11, color: "#15803d", fontWeight: 600, marginTop: 4 }}>
                ✓ Desconto de 5% já aplicado para pagamento à vista
              </div>
            </div>

            {!pixPago ? (
              <div>
                {/* QR Code Simulado Dinâmico */}
                <div
                  style={{
                    width: 180,
                    height: 180,
                    margin: "0 auto 16px",
                    background: "#ffffff",
                    border: "2px solid #091e3a",
                    borderRadius: 12,
                    padding: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                  }}
                >
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(`00020126580014br.gov.bcb.pix0136resolve.casanova@kytto.com.br520400005303986540${modalPix.preco}.005802BR5917RESOLVE CASANOVA6006CUIABA62070503***6304`)}`}
                    alt="QR Code Pix"
                    style={{ width: "100%", height: "100%" }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        `00020126580014br.gov.bcb.pix0136resolve.casanova@kytto.com.br520400005303986540${modalPix.preco}.005802BR5917RESOLVE CASANOVA6006CUIABA62070503***6304`,
                      );
                      setPixCopiado(true);
                      setTimeout(() => setPixCopiado(false), 3000);
                    }}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#f1f5f9",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    {pixCopiado
                      ? "✓ Código Pix Copiado para a Área de Transferência!"
                      : "📋 Copiar Chave Pix (Copia e Cola)"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPixPago(true)}
                  style={{
                    width: "100%",
                    padding: "14px",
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
                  Sua Ordem de Serviço foi gerada. Nossa central e o técnico de plantão foram notificados para
                  atendimento prioritário.
                </p>
                <a
                  href={`https://wa.me/5565999883320?text=${encodeURIComponent(`Olá! Acabei de pagar o Pix de R$ ${modalPix.preco} para o serviço: ${modalPix.titulo}. Gostaria de agendar o horário!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-block",
                    width: "100%",
                    padding: "12px",
                    borderRadius: 8,
                    background: "#25d366",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    textDecoration: "none",
                  }}
                >
                  Finalizar Agendamento no WhatsApp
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
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              padding: "28px",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalAgendamento(false)}
              style={{
                position: "absolute",
                top: "20px",
                right: "20px",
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
              <X size={18} />
            </button>

            {sucessoAgendamento ? (
              <div style={{ textAlign: "center", padding: "20px 0" }}>
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    background: "#dcfce7",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 16px",
                    color: "#16a34a",
                  }}
                >
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: "22px", fontWeight: 800, margin: "0 0 8px", color: "#0f172a" }}>
                  Agendamento Solicitado com Sucesso!
                </h3>
                <p style={{ color: "#475569", fontSize: "14px", lineHeight: 1.5, margin: "0 0 20px" }}>
                  Seu chamado foi registrado na central <strong>Resolve Casa Nova</strong> sob o protocolo:
                </p>
                <div
                  style={{
                    background: "#f8fafc",
                    border: "1.5px dashed #0284c7",
                    padding: "12px 20px",
                    borderRadius: "8px",
                    fontSize: "18px",
                    fontWeight: 900,
                    color: "#0284c7",
                    display: "inline-block",
                    marginBottom: "20px",
                    letterSpacing: "0.05em",
                  }}
                >
                  {sucessoAgendamento}
                </div>
                <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "24px" }}>
                  Você será redirecionado para o WhatsApp oficial da central para envio de fotos ou confirmação do
                  técnico.
                </p>
                <button
                  type="button"
                  onClick={() => setModalAgendamento(false)}
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "12px 24px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Fechar Janela
                </button>
              </div>
            ) : (
              <form onSubmit={confirmarAgendamento}>
                <div style={{ marginBottom: "20px" }}>
                  <span
                    style={{
                      background: "#e0f2fe",
                      color: "#0284c7",
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "3px 8px",
                      borderRadius: "4px",
                      textTransform: "uppercase",
                    }}
                  >
                    Agendamento Online
                  </span>
                  <h3 style={{ fontSize: "20px", fontWeight: 800, margin: "8px 0 4px", color: "#091e3a" }}>
                    {servicoSelecionado.titulo}
                  </h3>
                  <div style={{ fontSize: "13px", color: "#0284c7", fontWeight: 700 }}>
                    Valor estimado: {reais(servicoSelecionado.preco)} · {servicoSelecionado.tempoEstimado}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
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
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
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
                      Seu WhatsApp para Contato *
                    </label>
                    <input
                      type="tel"
                      required
                      value={telefoneCliente}
                      onChange={(e) => setTelefoneCliente(e.target.value)}
                      placeholder="(65) 99999-9999"
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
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
                        Tipo de Imóvel
                      </label>
                      <select
                        value={tipoImovel}
                        onChange={(e) => setTipoImovel(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          background: "#ffffff",
                        }}
                      >
                        <option value="casa">Casa Residencial</option>
                        <option value="apartamento">Apartamento</option>
                        <option value="comercial">Loja / Escritório Comercial</option>
                        <option value="condominio">Condomínio / Área Comum</option>
                      </select>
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
                        Turno Preferido
                      </label>
                      <select
                        value={turnoDesejado}
                        onChange={(e) => setTurnoDesejado(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "10px 14px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          background: "#ffffff",
                        }}
                      >
                        <option value="manha">Manhã (08h às 12h)</option>
                        <option value="tarde">Tarde (13h às 18h)</option>
                        <option value="urgencia">🚨 Emergência (Imediato)</option>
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
                      Endereço Completo em Tangará da Serra *
                    </label>
                    <input
                      type="text"
                      required
                      value={enderecoImovel}
                      onChange={(e) => setEnderecoImovel(e.target.value)}
                      placeholder="Rua, número, bairro e complemento (ex: Apto 302)"
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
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
                      Data Preferida para o Atendimento
                    </label>
                    <input
                      type="date"
                      value={dataDesejada}
                      onChange={(e) => setDataDesejada(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "14px",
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
                      Observações ou Detalhes do Reparo
                    </label>
                    <textarea
                      rows={3}
                      value={observacoes}
                      onChange={(e) => setObservacoes(e.target.value)}
                      placeholder="Conte mais sobre o defeito ou o que precisa ser instalado..."
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        resize: "vertical",
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "24px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    onClick={() => setModalAgendamento(false)}
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      border: "none",
                      padding: "12px 18px",
                      borderRadius: "8px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      padding: "12px 24px",
                      borderRadius: "8px",
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(2,132,199,0.3)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    Confirmar e Agendar <ChevronRight size={16} />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Rodapé da Loja Resolve Casa Nova */}
      <footer
        style={{
          background: "#091e3a",
          color: "#ffffff",
          padding: "48px 24px 32px",
          borderTop: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: "32px",
            marginBottom: "40px",
          }}
        >
          <div>
            <div style={{ fontSize: "20px", fontWeight: 900, marginBottom: "8px" }}>Resolve Casa Nova</div>
            <p style={{ color: "#94a3b8", fontSize: "13px", lineHeight: 1.6, margin: "0 0 16px" }}>
              A solução definitiva em serviços de marido de aluguel, reformas e manutenção predial e residencial do
              Grupo Casa Nova em Tangará da Serra.
            </p>
            <div style={{ color: "#38bdf8", fontSize: "13px", fontWeight: 700 }}>
              CRECI J 6949 · CNPJ 44.890.123/0001-92
            </div>
          </div>

          <div>
            <div style={{ fontWeight: 800, fontSize: "15px", marginBottom: "12px" }}>Atendimento Técnico</div>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📍 Matriz: Av. Brasil, Tangará da Serra - MT
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📞 Central Telefônica: (65) 3326-0000
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: "0 0 8px" }}>
              📱 WhatsApp Plantão: (65) 99988-3320
            </p>
            <p style={{ color: "#94a3b8", fontSize: "13px", margin: 0 }}>
              ⏰ Segunda a Sábado das 07h às 19h (Emergências 24h)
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
                <Link to="/plataforma/construtora" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → Construtora Casa Nova
                </Link>
              </li>
              <li>
                <Link to="/plataforma/credito" style={{ color: "#38bdf8", textDecoration: "none" }}>
                  → Mesa de Crédito & Financiamento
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
    </div>
  );
}
