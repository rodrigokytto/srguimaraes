import {
  Apple,
  BatteryCharging,
  Building,
  Calculator,
  Camera,
  CheckCircle,
  ClipboardCheck,
  Clock,
  DollarSign,
  Download,
  FileText,
  MapPin,
  MessageCircle,
  Package,
  PenTool,
  Phone,
  Plus,
  Printer,
  RotateCw,
  Send,
  ShieldCheck,
  Sparkles,
  Tablet,
  Trash2,
  Tv,
  UserCheck,
  Wifi,
  Wrench,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { DownloadApk } from "../components/DownloadApk";
import { DESCRICAO_APP } from "../lib/apps-android";
import { inscreverEventoInterno, publicarEventoInterno } from "../lib/barramentoEventosResolve";
import { CATALOGO_PWAS_IPHONE } from "../portal/PainelVistoriasCliente";
import "./aplicativos-samsung.css";

function SvgQrCode({ value, size = 104 }: { value: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <title>QR Code para download do app ({value})</title>
      <rect width="100" height="100" fill="white" rx="8" />
      <rect x="10" y="10" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="14" y="14" width="16" height="16" rx="2" fill="white" />
      <rect x="18" y="18" width="8" height="8" rx="1" fill="#0f172a" />
      <rect x="66" y="10" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="70" y="14" width="16" height="16" rx="2" fill="white" />
      <rect x="74" y="18" width="8" height="8" rx="1" fill="#0f172a" />
      <rect x="10" y="66" width="24" height="24" rx="4" fill="#0f172a" />
      <rect x="14" y="70" width="16" height="16" rx="2" fill="white" />
      <rect x="18" y="74" width="8" height="8" rx="1" fill="#0f172a" />
      <rect x="38" y="14" width="6" height="6" fill="#0284c7" />
      <rect x="48" y="14" width="6" height="6" fill="#0f172a" />
      <rect x="56" y="22" width="6" height="6" fill="#0284c7" />
      <rect x="38" y="26" width="6" height="6" fill="#0f172a" />
      <rect x="48" y="32" width="6" height="6" fill="#059669" />
      <rect x="14" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="24" y="44" width="6" height="6" fill="#0284c7" />
      <rect x="34" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="44" y="44" width="6" height="6" fill="#059669" />
      <rect x="54" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="44" width="6" height="6" fill="#0284c7" />
      <rect x="74" y="44" width="6" height="6" fill="#0f172a" />
      <rect x="84" y="44" width="6" height="6" fill="#059669" />
      <rect x="38" y="54" width="6" height="6" fill="#0284c7" />
      <rect x="48" y="62" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="58" width="6" height="6" fill="#0284c7" />
      <rect x="78" y="58" width="6" height="6" fill="#0f172a" />
      <rect x="40" y="74" width="6" height="6" fill="#059669" />
      <rect x="52" y="74" width="6" height="6" fill="#0f172a" />
      <rect x="64" y="74" width="6" height="6" fill="#0284c7" />
      <rect x="76" y="74" width="6" height="6" fill="#0f172a" />
      <rect x="84" y="82" width="6" height="6" fill="#059669" />
    </svg>
  );
}

interface OrdemCampoMinimal {
  id: string;
  cliente: string;
  endereco: string;
  categoria: string;
  servico: string;
  status: "Em Execução" | "Concluída" | "Pendente";
  laudoTexto: string;
}

interface ConsultaIAMinimal {
  id: string;
  pergunta: string;
  resposta: string;
  normaOuRegra: string;
  horario: string;
}

interface ImovelMinimal {
  id: string;
  titulo: string;
  preco: string;
  valorNumerico: number;
  bairro: string;
  metragem: string;
  quartos: string;
  vagas: string;
  destaques: string;
  imagem: string;
}

const STORAGE_ORDENS_KEY = "casanova_minimal_ordens_v4";
const STORAGE_IA_TEC_KEY = "casanova_minimal_ia_tec_v4";
const STORAGE_IA_COR_KEY = "casanova_minimal_ia_cor_v4";
const STORAGE_IMOVEIS_KEY = "casanova_minimal_imoveis_v4";

const ORDENS_PADRAO: OrdemCampoMinimal[] = [
  {
    id: "OS-2026-089",
    cliente: "Marcos Silveira",
    endereco: "Rua 19-A, nº 450 · Residencial Tarumã",
    categoria: "Hidráulica",
    servico: "Substituição de registro de gaveta 3/4 Docol com ensaio de estanqueidade da rede.",
    status: "Em Execução",
    laudoTexto:
      "Vistoria hidráulica executada conforme ABNT NBR 5626. Pressão estática aferida em 18 m.c.a. Registro substituído com vedação estanque validada.",
  },
  {
    id: "OS-2026-092",
    cliente: "Dra. Juliana Vasconcelos",
    endereco: "Av. Brasil, nº 880 · Centro",
    categoria: "Elétrica",
    servico: "Troca de disjuntor bipolar 40A Schneider e balanceamento térmico do quadro de comando.",
    status: "Concluída",
    laudoTexto:
      "Circuito revisado segundo ABNT NBR 5410. Disjuntor DIN 40A Curva C instalado com reaperto dinamométrico de barramentos e teste de IDR 30mA.",
  },
  {
    id: "OS-2026-095",
    cliente: "Condomínio Royal Park · Lote 14",
    endereco: "Alameda das Palmeiras · Royal Park",
    categoria: "Deck de Madeira & Marcenaria",
    servico: "Nivelamento estrutural, substituição de réguas de Cumaru e aplicação de Stain Osmocolor UV Deck.",
    status: "Pendente",
    laudoTexto:
      "Inspeção em deck de madeira nobre Cumaru (ABNT NBR 7190). Recomendado espaçamento de 5mm para drenagem pluvial, fixação em aço inox e dupla proteção UV.",
  },
];

const IA_TEC_PADRAO: ConsultaIAMinimal[] = [
  {
    id: "ia-t1",
    pergunta: "Diagnóstico automático das Ordens do Dia (Hidráulica, Elétrica e Deck de Madeira)",
    resposta:
      "1) OS-2026-089 (Tarumã): Aferir pressão estática máxima de 40 m.c.a. e aplicar 8 voltas de fita PTFE Docol.\n2) OS-2026-095 (Royal Park): Para o Deck de Madeira Cumaru, realizar lixamento grão 120 a seco, fixar réguas com parafuso inox autoperfurante e aplicar 2 demãos de Stain Osmocolor UV Gold.",
    normaOuRegra: "ABNT NBR 5626 · NBR 5410 · NBR 7190",
    horario: "Sincronizado no dispositivo",
  },
];

const IA_COR_PADRAO: ConsultaIAMinimal[] = [
  {
    id: "ia-c1",
    pergunta: "Diretriz Autônoma de Locação: Seguro-Fiança vs Análise de Crédito com Caução",
    resposta:
      "Regra Oficial Casa Nova Imóveis: Se o cliente solicitar Seguro-Fiança (ou outra modalidade de seguro locatício), emitimos a vigência e fechamos a apólice imediatamente. Caso realizemos a análise de crédito direta pela imobiliária, aprovamos o cadastro exigindo sempre 3 meses de caução para garantia integral do contrato.",
    normaOuRegra: "Política de Crédito & Locação Casa Nova",
    horario: "Cérebro Casito IA Ativo",
  },
];

const IMOVEIS_PADRAO: ImovelMinimal[] = [
  {
    id: "imv-1",
    titulo: "Residencial Tarumã · Casa Alto Padrão",
    preco: "R$ 850.000,00",
    valorNumerico: 850000,
    bairro: "Residencial Tarumã, Tangará da Serra / MT",
    metragem: "245 m²",
    quartos: "3 Suítes",
    vagas: "3 Vagas",
    destaques: "Piscina aquecida, Espaço Gourmet climatizado, Usina Solar 1.200 kWh/mês e Deck em Madeira Cumaru",
    imagem: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "imv-2",
    titulo: "Sobrado Contemporâneo · Jardim Europa",
    preco: "R$ 1.250.000,00",
    valorNumerico: 1250000,
    bairro: "Jardim Europa, Tangará da Serra / MT",
    metragem: "380 m²",
    quartos: "4 Suítes Master",
    vagas: "4 Vagas",
    destaques: "Pé-direito duplo de 6m, marcenaria planejada completa, automação residencial e mármore importado",
    imagem: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "imv-3",
    titulo: "Apartamento Vista Panorâmica · Centro",
    preco: "R$ 580.000,00",
    valorNumerico: 580000,
    bairro: "Av. Brasil, Centro, Tangará da Serra / MT",
    metragem: "128 m²",
    quartos: "3 Quartos (1 Suíte)",
    vagas: "2 Vagas",
    destaques: "Varanda Gourmet integrada, andar alto, disponível para Venda ou Locação (Seguro-Fiança ou Caução 3x)",
    imagem: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80",
  },
];

export default function PaginaAplicativosAndroid() {
  const [abaPrincipal, setAbaPrincipal] = useState<
    "downloads" | "manuais" | "pwas_iphone" | "emulador" | "arquitetura"
  >("downloads");
  const [appSelecionado, setAppSelecionado] = useState<"tecnico" | "corretor" | "cliente">("cliente");
  const [orientacao, setOrientacao] = useState<"landscape" | "portrait" | "clean">("landscape");
  const [bateria] = useState(98);
  const [horaAtual, setHoraAtual] = useState("09:41");

  // Sub-abas minimalistas (incluindo ✨ Casito IA em ambos os apps)
  const [subTabTecnico, setSubTabTecnico] = useState<"os" | "checklist" | "ia" | "spen" | "almoxarifado" | "garantia">(
    "os",
  );
  const [subTabCorretor, setSubTabCorretor] = useState<
    "showroom" | "ia" | "roleta" | "simulador" | "comissoes" | "vistorias"
  >("showroom");
  const [subTabCliente, setSubTabCliente] = useState<"vistoria_ia" | "comparador" | "assinatura" | "boletos">(
    "vistoria_ia",
  );
  const [sliderClientePct, setSliderClientePct] = useState(50);
  const [comodoClienteIdx, setComodoClienteIdx] = useState(0);
  const [assinadoNoEmulador, setAssinadoNoEmulador] = useState(true);

  // Persistência Local 100% funcional sem depender de rede
  const [ordens, setOrdens] = useState<OrdemCampoMinimal[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_ORDENS_KEY);
      return salvo ? (JSON.parse(salvo) as OrdemCampoMinimal[]) : ORDENS_PADRAO;
    } catch {
      return ORDENS_PADRAO;
    }
  });

  const [historicoIATec, setHistoricoIATec] = useState<ConsultaIAMinimal[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_IA_TEC_KEY);
      return salvo ? (JSON.parse(salvo) as ConsultaIAMinimal[]) : IA_TEC_PADRAO;
    } catch {
      return IA_TEC_PADRAO;
    }
  });

  const [historicoIACor, setHistoricoIACor] = useState<ConsultaIAMinimal[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_IA_COR_KEY);
      return salvo ? (JSON.parse(salvo) as ConsultaIAMinimal[]) : IA_COR_PADRAO;
    } catch {
      return IA_COR_PADRAO;
    }
  });

  const [imoveisShowroom, setImoveisShowroom] = useState<ImovelMinimal[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_IMOVEIS_KEY);
      return salvo ? (JSON.parse(salvo) as ImovelMinimal[]) : IMOVEIS_PADRAO;
    } catch {
      return IMOVEIS_PADRAO;
    }
  });

  // Sincronização automática em localStorage e barramento de eventos internos
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDENS_KEY, JSON.stringify(ordens));
    } catch {
      // ignora erro de quota
    }
  }, [ordens]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_IA_TEC_KEY, JSON.stringify(historicoIATec));
    } catch {
      // ignora
    }
  }, [historicoIATec]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_IA_COR_KEY, JSON.stringify(historicoIACor));
    } catch {
      // ignora
    }
  }, [historicoIACor]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_IMOVEIS_KEY, JSON.stringify(imoveisShowroom));
    } catch {
      // ignora
    }
  }, [imoveisShowroom]);

  useEffect(() => {
    const desinscrever = inscreverEventoInterno("*", (ev) => {
      if (ev.tipo === "os:criada" || ev.tipo === "os:status_alterado") {
        // Sincronização silenciosa por evento interno
      }
    });
    return desinscrever;
  }, []);

  // Estados operacionais do App Técnico
  const [filtroOs, setFiltroOs] = useState<"todas" | "andamento" | "concluidas">("todas");
  const [osSelecionada, setOsSelecionada] = useState("OS-2026-089");
  const [mostrarFormNovaOs, setMostrarFormNovaOs] = useState(false);
  const [novaOsCliente, setNovaOsCliente] = useState("");
  const [novaOsEndereco, setNovaOsEndereco] = useState("");
  const [novaOsCategoria, setNovaOsCategoria] = useState("Deck de Madeira & Marcenaria");
  const [novaOsServico, setNovaOsServico] = useState("");

  const [checklist, setChecklist] = useState({
    vazamento: true,
    pressao: true,
    vedacao: true,
    limpeza: true,
  });

  const [estoqueViatura, setEstoqueViatura] = useState([
    { id: "P01", nome: "Registro de Gaveta 3/4 Docol Bruto", qtd: 6, min: 3, un: "un" },
    { id: "P02", nome: "Disjuntor DIN Bipolar 40A Schneider", qtd: 8, min: 4, un: "un" },
    { id: "P03", nome: "Stain Osmocolor UV Gold p/ Deck de Madeira 3.6L", qtd: 4, min: 2, un: "gl" },
    { id: "P04", nome: "Parafuso Inox Autoperfurante 4,5x50mm p/ Deck", qtd: 5, min: 2, un: "cx" },
    { id: "P05", nome: "Dobradiça Caneco 35mm Amortecimento Inox (Marcenaria)", qtd: 18, min: 6, un: "par" },
  ]);

  const [assinaturaConfirmada, setAssinaturaConfirmada] = useState(false);
  const [notificacaoAtiva, setNotificacaoAtiva] = useState<string | null>(null);
  const [perguntaIATec, setPerguntaIATec] = useState("");
  const [perguntaIACor, setPerguntaIACor] = useState("");

  // Estados operacionais do App Corretor
  const [imovelShowroomIndex, setImovelShowroomIndex] = useState(0);
  const [mostrarFormImovel, setMostrarFormImovel] = useState(false);
  const [novoImvTitulo, setNovoImvTitulo] = useState("");
  const [novoImvPreco, setNovoImvPreco] = useState("");
  const [novoImvBairro, setNovoImvBairro] = useState("");
  const [novoImvDestaques, setNovoImvDestaques] = useState("");

  const [slaSegundos, setSlaSegundos] = useState(745);
  const [leadStatus, setLeadStatus] = useState<"aguardando" | "atendido" | "visita_agendada">("aguardando");
  const [simValorImovel, setSimValorImovel] = useState(850000);
  const [simEntrada, setSimEntrada] = useState(170000);
  const [simMeses, setSimMeses] = useState(360);
  const [simAmortizacao, setSimAmortizacao] = useState<"SAC" | "PRICE">("SAC");
  const [modalidadeGarantiaLocacao, setModalidadeGarantiaLocacao] = useState<"seguro_fianca" | "caucao_3x">(
    "seguro_fianca",
  );

  // Canvas S-Pen
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setHoraAtual(
        now.toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const slaTimer = setInterval(() => {
      setSlaSegundos((prev) => (prev > 0 ? prev - 1 : 900));
    }, 1000);
    return () => clearInterval(slaTimer);
  }, []);

  const mostrarToast = (msg: string) => {
    setNotificacaoAtiva(msg);
    setTimeout(() => setNotificacaoAtiva(null), 3500);
  };

  // S-Pen Drawing
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0284c7";
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setAssinaturaConfirmada(false);
  };

  const salvarAssinaturaSpen = () => {
    setAssinaturaConfirmada(true);
    publicarEventoInterno("os:concluida", { os: osSelecionada, assinadoComSpen: true }, "app_tecnico_mobile");
    mostrarToast(`Assinatura S-Pen vinculada à ${osSelecionada} e sincronizada.`);
  };

  const ajustarEstoque = (id: string, delta: number) => {
    setEstoqueViatura((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qtd: Math.max(0, item.qtd + delta) } : item)),
    );
    publicarEventoInterno("estoque:insumo_baixado", { id, delta }, "app_tecnico_mobile");
  };

  // Funções de CRUD e IA do App Técnico
  const osAtivaObj = ordens.find((o) => o.id === osSelecionada) || ordens[0]!;

  const criarNovaOrdem = () => {
    if (!novaOsCliente.trim() || !novaOsServico.trim()) {
      mostrarToast("Informe o cliente e a descrição do serviço.");
      return;
    }
    const novoId = `OS-2026-${String(100 + ordens.length + 1).padStart(3, "0")}`;
    const nova: OrdemCampoMinimal = {
      id: novoId,
      cliente: novaOsCliente.trim(),
      endereco: novaOsEndereco.trim() || "Tangará da Serra / MT",
      categoria: novaOsCategoria,
      servico: novaOsServico.trim(),
      status: "Em Execução",
      laudoTexto: `Inspeção inicial registrada para ${novaOsCategoria}. Aguardando parecer final Casito IA.`,
    };
    setOrdens((prev) => [nova, ...prev]);
    setOsSelecionada(novoId);
    setNovaOsCliente("");
    setNovaOsEndereco("");
    setNovaOsServico("");
    setMostrarFormNovaOs(false);
    publicarEventoInterno("os:criada", nova, "app_tecnico_mobile");
    mostrarToast(`${novoId} criada e persistida localmente.`);
  };

  const alternarStatusOs = (id: string) => {
    setOrdens((prev) =>
      prev.map((o) => {
        if (o.id !== id) return o;
        const prox = o.status === "Concluída" ? "Em Execução" : "Concluída";
        return { ...o, status: prox };
      }),
    );
    publicarEventoInterno("os:status_alterado", { id }, "app_tecnico_mobile");
    mostrarToast(`Status da ${id} atualizado.`);
  };

  const excluirOs = (id: string) => {
    if (ordens.length <= 1) return;
    const restantes = ordens.filter((o) => o.id !== id);
    setOrdens(restantes);
    if (osSelecionada === id && restantes[0]) {
      setOsSelecionada(restantes[0].id);
    }
    mostrarToast(`Ordem ${id} removida.`);
  };

  const atualizarLaudoDaOs = (texto: string) => {
    setOrdens((prev) => prev.map((o) => (o.id === osAtivaObj.id ? { ...o, laudoTexto: texto } : o)));
  };

  const gerarLaudoComCasitoIA = () => {
    const cat = osAtivaObj.categoria.toLowerCase();
    let parecer = `[PARECER TÉCNICO CASITO IA · ${osAtivaObj.id}] Vistoria realizada no imóvel de ${osAtivaObj.cliente} (${osAtivaObj.endereco}). `;
    if (cat.includes("deck") || cat.includes("marcenaria") || osAtivaObj.servico.toLowerCase().includes("deck")) {
      parecer +=
        "Estrutura de madeira nobre Cumaru inspecionada conforme ABNT NBR 7190. Efetuado nivelamento de barrotes, fixação com parafusos inox autoperfurantes, lixamento técnico e aplicação de 2 demãos de Stain Osmocolor UV Deck. Ferragens e acabamentos de marcenaria conferidos. Garantia de 90 dias.";
    } else if (cat.includes("elét") || osAtivaObj.servico.toLowerCase().includes("disjuntor")) {
      parecer +=
        "Instalação inspecionada sob diretrizes da ABNT NBR 5410. Disjuntor termomagnético DIN substituído, equilíbrio térmico entre fases restabelecido (temperatura < 38°C) e atuação do IDR 30mA testada com êxito. Garantia de 90 dias.";
    } else {
      parecer +=
        "Sistema hidráulico avaliado segundo ABNT NBR 5626. Pressão estática aferida em 18 m.c.a., substituição de registro Docol com vedação PTFE de alta densidade e teste de estanqueidade por 20 minutos sem gotejamento residual. Garantia de 90 dias.";
    }
    atualizarLaudoDaOs(parecer);
    mostrarToast("Parecer técnico redigido pelo Casito IA!");
  };

  const executarConsultaIATecnico = (promptRapido?: string) => {
    const q = (promptRapido || perguntaIATec).trim();
    if (!q) return;
    const ql = q.toLowerCase();
    let resposta =
      "Diagnóstico Casito IA: Para esta intervenção, isole a área de trabalho, verifique os pontos de alimentação, utilize os insumos homologados do almoxarifado da viatura e registre foto antes/depois para emissão da garantia de 90 dias.";
    let norma = "Padrão Construtora & Resolve Casa Nova";

    if (ql.includes("deck") || ql.includes("madeira") || ql.includes("cumaru") || ql.includes("marcenaria")) {
      resposta =
        "Madeira & Marcenaria (Deck Cumaru/Ipê): Mantenha junta de dilatação de 5mm entre réguas para ventilação inferior e escoamento. Utilize parafuso inox 4,5x50mm com pré-furo escareado e aplique Stain Osmocolor UV Gold (não forma filme trincável). Na marcenaria interna, utilize dobradiças caneco 35mm em inox com pistão amortecedor.";
      norma = "ABNT NBR 7190 · Catálogo Resolve Marcenaria";
    } else if (ql.includes("hidr") || ql.includes("vazamento") || ql.includes("pressão") || ql.includes("5626")) {
      resposta =
        "Hidráulica Predial: A pressão estática não deve ultrapassar 40 m.c.a. (NBR 5626). Em reparos de registros de gaveta ou esfera 3/4, aplique 8 a 10 voltas de fita PTFE de alta densidade no sentido da rosca e realize ensaio de pressurização estanque por 15 minutos antes de fechar o acabamento.";
      norma = "ABNT NBR 5626 · Instalações Prediais de Água Fria";
    } else if (ql.includes("elét") || ql.includes("disjuntor") || ql.includes("chuveiro") || ql.includes("5410")) {
      resposta =
        "Elétrica de Baixa Tensão: Para circuitos de aquecimento/chuveiro 7500W em 220V (corrente de 34A), exija condutor de cobre 6,0 mm² exclusivo, disjuntor DIN Bipolar 40A Curva C e proteção IDR de 30mA. Utilize conectores de torção ou bornes Wago cerâmicos.";
      norma = "ABNT NBR 5410 · Segurança em Instalações Elétricas";
    }

    const novaConsulta: ConsultaIAMinimal = {
      id: `ia-t-${Date.now()}`,
      pergunta: q,
      resposta,
      normaOuRegra: norma,
      horario: horaAtual,
    };
    setHistoricoIATec((prev) => [novaConsulta, ...prev]);
    setPerguntaIATec("");
    mostrarToast("Casito IA analisou e salvou no prontuário técnico.");
  };

  // Funções de IA e Negócios do App Corretor
  const executarConsultaIACorretor = (promptRapido?: string) => {
    const q = (promptRapido || perguntaIACor).trim();
    if (!q) return;
    const ql = q.toLowerCase();
    let resposta =
      "Cérebro Casito IA: Interação gravada no prontuário 360º do cliente. Recomendamos apresentar o comparativo de rentabilidade de Tangará da Serra e agendar visita guiada com simulação SAC aprovada.";
    let regra = "Inteligência Comercial Casa Nova";

    if (
      ql.includes("fiança") ||
      ql.includes("fianca") ||
      ql.includes("caução") ||
      ql.includes("calção") ||
      ql.includes("locação") ||
      ql.includes("crédito")
    ) {
      resposta =
        "Diretriz Oficial de Locação & Crédito Casa Nova: 1) Se o cliente pedir Seguro-Fiança (ou outro seguro locatício), devemos viger e vender a apólice imediatamente no ato do atendimento. 2) Se fizermos a análise de crédito direta pela imobiliária, aprovamos o cadastro exigindo sempre 3 meses de caução depositados para segurança integral da operação.";
      regra = "Regra Mandatória: Seguro-Fiança Imediato ou 3 Meses de Caução";
    } else if (ql.includes("match") || ql.includes("22.000") || ql.includes("tarumã")) {
      resposta =
        "Match Inteligente (98% de aderência): Para renda familiar de R$ 22.000, o imóvel ideal é a Casa Alto Padrão no Residencial Tarumã (R$ 850.000). A 1ª parcela SAC fica em R$ 5.691, comprometendo apenas 25,8% da renda (dentro do limite de 30% da Caixa).";
      regra = "Algoritmo Match Imobiliário Tangará da Serra";
    } else if (ql.includes("juros") || ql.includes("objeção") || ql.includes("proposta")) {
      resposta =
        "Argumento Neurovendas: Os imóveis em condomínios e bairros nobres de Tangará da Serra (Tarumã, Jardim Europa, Royal Park) registram valorização patrimonial média superior a 14,5% a.a., superando com folga o custo efetivo do financiamento imobiliário. Além disso, o cliente pode amortizar o saldo devedor a qualquer momento com FGTS.";
      regra = "Script de Fechamento & Contorno de Objeções";
    }

    const novaConsulta: ConsultaIAMinimal = {
      id: `ia-c-${Date.now()}`,
      pergunta: q,
      resposta,
      normaOuRegra: regra,
      horario: horaAtual,
    };
    setHistoricoIACor((prev) => [novaConsulta, ...prev]);
    setPerguntaIACor("");
    mostrarToast("Cérebro Casito IA registrou aprendizado no prontuário do cliente.");
  };

  const cadastrarImovelShowroom = () => {
    if (!novoImvTitulo.trim() || !novoImvPreco.trim()) {
      mostrarToast("Preencha o título e o valor do imóvel.");
      return;
    }
    const valorLimpo = Number(novoImvPreco.replace(/\D/g, "")) || 750000;
    const novo: ImovelMinimal = {
      id: `imv-${Date.now()}`,
      titulo: novoImvTitulo.trim(),
      preco: `R$ ${valorLimpo.toLocaleString("pt-BR")},00`,
      valorNumerico: valorLimpo,
      bairro: novoImvBairro.trim() || "Tangará da Serra / MT",
      metragem: "210 m²",
      quartos: "3 Suítes",
      vagas: "2 Vagas",
      destaques:
        novoImvDestaques.trim() || "Acabamento de alto padrão, espaço gourmet e documentação pronta para financiamento",
      imagem: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
    };
    setImoveisShowroom((prev) => [novo, ...prev]);
    setImovelShowroomIndex(0);
    setNovoImvTitulo("");
    setNovoImvPreco("");
    setNovoImvBairro("");
    setNovoImvDestaques("");
    setMostrarFormImovel(false);
    mostrarToast("Imóvel captado e salvo localmente no Showroom!");
  };

  const formatarTempoSla = (seg: number) => {
    const m = Math.floor(seg / 60);
    const s = seg % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  // Cálculos Financeiros (Compra SAC/PRICE + Locação Seguro-Fiança vs 3 Meses Caução)
  const valorFinanciado = Math.max(0, simValorImovel - simEntrada);
  const taxaAnual = 0.0989;
  const taxaMensal = taxaAnual / 12;
  const amortizacaoMensalSac = valorFinanciado / simMeses;
  const primeiraParcelaSac = amortizacaoMensalSac + valorFinanciado * taxaMensal;
  const ultimaParcelaSac = amortizacaoMensalSac + amortizacaoMensalSac * taxaMensal;
  const parcelaPrice =
    (valorFinanciado * (taxaMensal * (1 + taxaMensal) ** simMeses)) / ((1 + taxaMensal) ** simMeses - 1);
  const primeiraParcela = simAmortizacao === "SAC" ? primeiraParcelaSac : parcelaPrice;
  const rendaMinima = primeiraParcela * 3.33;

  const aluguelEstimado = Math.round(simValorImovel * 0.0055);
  const valorCaucao3Meses = aluguelEstimado * 3;
  const premioSeguroFiancaMensal = Math.round(aluguelEstimado * 0.11);

  const imovelAtual = imoveisShowroom[imovelShowroomIndex] || imoveisShowroom[0]!;

  const ordensFiltradas = ordens.filter((o) => {
    if (filtroOs === "andamento") return o.status !== "Concluída";
    if (filtroOs === "concluidas") return o.status === "Concluída";
    return true;
  });

  return (
    <div className="samsung-page-wrap">
      <div className="samsung-container">
        {notificacaoAtiva && (
          <div
            style={{
              position: "fixed",
              top: "20px",
              right: "20px",
              background: "#183e4c",
              color: "#ffffff",
              padding: "12px 18px",
              borderRadius: "12px",
              boxShadow: "0 12px 30px rgba(24, 62, 76, 0.25)",
              border: "1px solid #0080a9",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            <Sparkles size={16} color="#ffffff" />
            {notificacaoAtiva}
          </div>
        )}

        {/* Cabeçalho Minimalista */}
        <div className="samsung-hero">
          <div className="samsung-badge-pill">
            <Sparkles size={14} color="#0080a9" />
            Tecnologia Móvel Oficial · Casa Nova Imóveis & Kytto
          </div>
          <h1>
            Central de Aplicativos & <span className="samsung-gradient-text">Manuais Oficiais</span>
          </h1>
          <p className="samsung-hero-desc">
            Apps para iPhone, iPad, Android e tablets, ligados à plataforma Casa Nova, e manuais no padrão ABNT A4 para
            o <strong style={{ color: "#0080a9" }}>App do Cliente</strong>,{" "}
            <strong style={{ color: "#005f7e" }}>Corretor Casa Nova</strong> e{" "}
            <strong style={{ color: "#183e4c" }}>Técnico Resolve</strong>.
          </p>

          <div className="samsung-nav-tabs">
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "downloads" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("downloads")}
            >
              <Download size={16} />
              Aplicativos & Downloads
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "manuais" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("manuais")}
            >
              <FileText size={16} />
              Manuais Oficiais ABNT (PDF)
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "pwas_iphone" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("pwas_iphone")}
            >
              <Apple size={16} />
              Apple App Store & iPhone (iOS)
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "emulador" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("emulador")}
            >
              <Tablet size={16} />
              Simulador Web (Demonstração)
            </button>
            <button
              type="button"
              className={`samsung-tab-btn ${abaPrincipal === "arquitetura" ? "active" : ""}`}
              onClick={() => setAbaPrincipal("arquitetura")}
            >
              <ShieldCheck size={16} />
              Segurança & Tecnologia
            </button>
          </div>
        </div>

        {/* ===================================================================
            ABA 1: EXPERIÊNCIA INTERATIVA MINIMALISTA + CASITO IA
            =================================================================== */}
        {abaPrincipal === "emulador" && (
          <div>
            <p className="aviso-demonstracao" role="note">
              Demonstração com dados fictícios. Nada do que é feito aqui é gravado na plataforma, e as respostas "Casito
              IA" desta simulação são textos prontos, não análise por inteligência artificial. Para usar de verdade,
              baixe os apps na aba Aplicativos &amp; Downloads.
            </p>
            <div className="emulator-controls-bar">
              <div className="emulator-control-group">
                <span className="control-label">App:</span>
                <button
                  type="button"
                  className={`btn-app-selector corretor ${appSelecionado === "cliente" ? "selected" : ""}`}
                  onClick={() => setAppSelecionado("cliente")}
                >
                  <ClipboardCheck size={15} />
                  Cliente · Autovistoria IA
                </button>
                <button
                  type="button"
                  className={`btn-app-selector tecnico ${appSelecionado === "tecnico" ? "selected" : ""}`}
                  onClick={() => setAppSelecionado("tecnico")}
                >
                  <Wrench size={15} />
                  Resolve Técnico + IA
                </button>
                <button
                  type="button"
                  className={`btn-app-selector corretor ${appSelecionado === "corretor" ? "selected" : ""}`}
                  onClick={() => setAppSelecionado("corretor")}
                >
                  <Building size={15} />
                  Casa Nova Corretor + IA
                </button>
              </div>

              <div className="emulator-control-group">
                <span className="control-label">Visão:</span>
                <button
                  type="button"
                  className={`btn-action-tool ${orientacao === "clean" ? "active-minimal" : ""}`}
                  onClick={() => setOrientacao("clean")}
                >
                  <Sparkles size={13} />
                  Leitura Limpa
                </button>
                <button
                  type="button"
                  className={`btn-action-tool ${orientacao === "landscape" ? "active-minimal" : ""}`}
                  onClick={() => setOrientacao("landscape")}
                >
                  <RotateCw size={13} />
                  Tablet 16:10
                </button>
                <button
                  type="button"
                  className={`btn-action-tool ${orientacao === "portrait" ? "active-minimal" : ""}`}
                  onClick={() => setOrientacao("portrait")}
                >
                  <Tablet size={13} />
                  Retrato
                </button>
              </div>
            </div>

            <div className="tablet-chassis-wrapper">
              <div className={`samsung-galaxy-tab-frame ${orientacao}`}>
                {orientacao !== "clean" && <div className="tablet-camera-notch" />}

                <div className={`tablet-screen ${orientacao}`}>
                  {/* Barra de Status Discreta */}
                  <div className="samsung-status-bar">
                    <div className="status-bar-left">
                      <span>{horaAtual}</span>
                      <span>·</span>
                      <span style={{ color: appSelecionado === "tecnico" ? "#005f7e" : "#0080a9", fontWeight: 700 }}>
                        {appSelecionado === "tecnico"
                          ? "Resolve Técnico IA"
                          : appSelecionado === "cliente"
                            ? "Casa Nova Cliente · Autovistoria IA (APK + PWA iPhone)"
                            : "Casa Nova Corretor IA"}
                      </span>
                    </div>
                    <div className="status-bar-right">
                      <Wifi size={12} color="#0080a9" />
                      <span className="status-battery-icon">
                        <BatteryCharging size={13} /> {bateria}%
                      </span>
                    </div>
                  </div>

                  {/* =========================================================
                      APP 0: CASA NOVA CLIENTE & AUTOVISTORIA IA (APK + PWA IPHONE)
                      ========================================================= */}
                  {appSelecionado === "cliente" && (
                    <>
                      <div
                        className="app-internal-header corretor"
                        style={{
                          background: "linear-gradient(135deg, #0080A9 0%, #005f7d 60%, #183e4c 100%)",
                          borderBottom: "1px solid rgba(0, 128, 169, 0.25)",
                        }}
                      >
                        <div className="app-brand-info">
                          <h2>
                            <ClipboardCheck size={17} color="#ffffff" />
                            Casa Nova Cliente · Autovistoria Digital & Portal IA
                          </h2>
                          <p>
                            Inicie sua autovistoria, fotografe cômodos com hash SHA-256, compare Entrada x Saída (Antes
                            x Depois) com IA e assine na tela touch (iPhone PWA & Android APK)
                          </p>
                        </div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <a
                            href="/cliente?aba=vistorias"
                            className="emul-btn"
                            style={{ textDecoration: "none", background: "#ffffff", color: "#0080A9", fontWeight: 700 }}
                          >
                            Abrir App do Cliente Real (/cliente?aba=vistorias)
                          </a>
                          <a
                            href="/downloads/CasaNovaCliente.apk"
                            download="CasaNovaCliente.apk"
                            className="emul-btn"
                            style={{
                              textDecoration: "none",
                              background: "rgba(255,255,255,0.2)",
                              color: "#ffffff",
                              border: "1px solid rgba(255,255,255,0.4)",
                            }}
                          >
                            <Download size={13} /> Baixar APK Cliente (.apk)
                          </a>
                        </div>
                      </div>

                      {/* Sub-abas Interativas do App do Cliente Casa Nova */}
                      <div className="app-nav-internal-tabs">
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabCliente === "vistoria_ia" ? "active" : ""}`}
                          onClick={() => setSubTabCliente("vistoria_ia")}
                        >
                          <ClipboardCheck size={13} /> 1. Checklist & Cômodos IA (4)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabCliente === "comparador" ? "active" : ""}`}
                          onClick={() => setSubTabCliente("comparador")}
                        >
                          <Sparkles size={13} /> 2. Comparador Antes x Depois (Slider IA)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabCliente === "assinatura" ? "active" : ""}`}
                          onClick={() => setSubTabCliente("assinatura")}
                        >
                          <PenTool size={13} /> 3. Assinatura Touch & Laudo PDF A4
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabCliente === "boletos" ? "active" : ""}`}
                          onClick={() => setSubTabCliente("boletos")}
                        >
                          <DollarSign size={13} /> 4. Boletos Pix & Contratos
                        </button>
                      </div>

                      <div className="tablet-screen-body">
                        <div className="emul-grid-3" style={{ marginBottom: "14px" }}>
                          <div className="emul-card">
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                fontWeight: 600,
                                textTransform: "uppercase",
                              }}
                            >
                              Escore de Conservação IA
                            </div>
                            <div style={{ fontSize: "20px", fontWeight: 800, color: "#0080a9", marginTop: "4px" }}>
                              9.4 / 10 (Excelente)
                            </div>
                            <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>
                              Imóvel CA2588 · Jardim Tarumã · Fotos SHA-256 e GPS
                            </div>
                          </div>
                          <div className="emul-card">
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                fontWeight: 600,
                                textTransform: "uppercase",
                              }}
                            >
                              Comparativo Antes x Depois
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 800, color: "#0080a9", marginTop: "4px" }}>
                              Lei 8.245/91 (Art. 23, III)
                            </div>
                            <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>
                              3 Idênticos · 1 Desgaste Natural · 0 Avarias
                            </div>
                          </div>
                          <div className="emul-card">
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                fontWeight: 600,
                                textTransform: "uppercase",
                              }}
                            >
                              Assinatura Touch & PDF
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 800, color: "#15803d", marginTop: "4px" }}>
                              {assinadoNoEmulador ? "✓ Assinado & Selado" : "Pendente Touch"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#475569", marginTop: "4px" }}>
                              Protocolo VIST-2026-CN-0142 · PAdES / ICP-Brasil A4
                            </div>
                          </div>
                        </div>

                        {subTabCliente === "vistoria_ia" && (
                          <div className="emul-card" style={{ marginBottom: "14px" }}>
                            <div className="emul-card-header">
                              <span className="emul-card-title" style={{ color: "#183e4c" }}>
                                📋 Checklist Fotográfico por Cômodo · Casa Alto Padrão Jardim Tarumã (CA2588)
                              </span>
                              <span style={{ fontSize: "11px", color: "#15803d", fontWeight: 700 }}>
                                Energisa: 14.850 kWh · SAMAE: 428 m³
                              </span>
                            </div>
                            <div className="emul-grid-2" style={{ marginTop: "10px" }}>
                              {[
                                {
                                  nome: "Sala de Estar & Jantar",
                                  nota: "9.1/10",
                                  status: "Desgaste Natural (Art. 23, III)",
                                  desc: "Porcelanato 90x90cm íntegro; leve alteração tonal de pintura acrílica.",
                                  hash: "e3b0c44298fc1c14…",
                                },
                                {
                                  nome: "Cozinha & Espaço Gourmet",
                                  nota: "9.8/10",
                                  status: "100% Idêntico à Entrada",
                                  desc: "Bancada Granito São Gabriel, torneira monocomando Docol e armários íntegros.",
                                  hash: "8f434346648f6b96…",
                                },
                                {
                                  nome: "Suíte Master & Closet",
                                  nota: "9.3/10",
                                  status: "100% Idêntico à Entrada",
                                  desc: "Piso vinílico amadeirado, portas de correr e Split 12.000 BTUs operacionais.",
                                  hash: "2c26b46b68ffc68f…",
                                },
                                {
                                  nome: "Fachada, Garagem & Portão",
                                  nota: "9.6/10",
                                  status: "100% Idêntico à Entrada",
                                  desc: "Textura hidrofugada, piso fulget e motor PPA JetFlex conferidos.",
                                  hash: "4b227777d4dd1fc6…",
                                },
                              ].map((c, idx) => (
                                <div
                                  key={c.nome}
                                  style={{
                                    background: "#f0f9ff",
                                    border: "1px solid #bae6fd",
                                    borderRadius: "10px",
                                    padding: "14px",
                                  }}
                                >
                                  <div
                                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                                  >
                                    <strong style={{ color: "#183e4c", fontSize: "13px" }}>{c.nome}</strong>
                                    <span style={{ color: "#0080a9", fontSize: "12px", fontWeight: 800 }}>
                                      IA {c.nota}
                                    </span>
                                  </div>
                                  <div
                                    style={{ fontSize: "11px", color: "#15803d", marginTop: "3px", fontWeight: 700 }}
                                  >
                                    ✓ {c.status}
                                  </div>
                                  <p
                                    style={{ fontSize: "11.5px", color: "#475569", margin: "5px 0", lineHeight: 1.45 }}
                                  >
                                    {c.desc}
                                  </p>
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      fontSize: "10.5px",
                                      color: "#64748b",
                                    }}
                                  >
                                    <span>🔒 SHA-256: {c.hash}</span>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-secondary"
                                      style={{
                                        padding: "4px 10px",
                                        fontSize: "11px",
                                        borderColor: "#0080a9",
                                        color: "#0080a9",
                                        fontWeight: 600,
                                      }}
                                      onClick={() => {
                                        setComodoClienteIdx(idx);
                                        setSubTabCliente("comparador");
                                      }}
                                    >
                                      Comparar Antes x Depois ▶
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "14px" }}>
                              <a
                                href="/cliente?aba=vistorias"
                                className="emul-btn emul-btn-primary"
                                style={{ textDecoration: "none" }}
                              >
                                📋 Abrir Autovistoria Completa no Portal (/cliente?aba=vistorias)
                              </a>
                              <button
                                type="button"
                                className="emul-btn emul-btn-secondary"
                                onClick={() => setSubTabCliente("comparador")}
                              >
                                ⚖️ Testar Slider Antes x Depois Aqui no Emulador
                              </button>
                            </div>
                          </div>
                        )}

                        {subTabCliente === "comparador" && (
                          <div className="emul-card" style={{ marginBottom: "14px" }}>
                            <div className="emul-card-header">
                              <span className="emul-card-title" style={{ color: "#183e4c" }}>
                                ⚖️ Comparador Visual Antes (Entrada) x Depois (Saída) com Slider IA
                              </span>
                              <div style={{ display: "flex", gap: "6px" }}>
                                {["Sala de Estar", "Cozinha Gourmet", "Suíte Master", "Fachada"].map((nome, idx) => (
                                  <button
                                    key={nome}
                                    type="button"
                                    className="emul-btn emul-btn-secondary"
                                    style={{
                                      padding: "3px 8px",
                                      fontSize: "11px",
                                      background: comodoClienteIdx === idx ? "#0080A9" : undefined,
                                      color: comodoClienteIdx === idx ? "#fff" : undefined,
                                    }}
                                    onClick={() => setComodoClienteIdx(idx)}
                                  >
                                    {nome}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div
                              style={{
                                position: "relative",
                                height: "210px",
                                borderRadius: "10px",
                                overflow: "hidden",
                                border: "1px solid #0080a9",
                                marginTop: "8px",
                              }}
                            >
                              <img
                                src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80"
                                alt="Depois - Vistoria Saída"
                                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                              />
                              <div
                                style={{
                                  position: "absolute",
                                  top: 0,
                                  left: 0,
                                  bottom: 0,
                                  width: `${sliderClientePct}%`,
                                  overflow: "hidden",
                                  borderRight: "3px solid #0080a9",
                                }}
                              >
                                <img
                                  src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80"
                                  alt="Antes - Vistoria Entrada"
                                  style={{ width: "100%", height: "210px", objectFit: "cover", display: "block" }}
                                />
                              </div>
                              <span
                                style={{
                                  position: "absolute",
                                  top: "8px",
                                  left: "8px",
                                  background: "rgba(24, 62, 76, 0.9)",
                                  color: "#fff",
                                  padding: "3px 8px",
                                  borderRadius: "4px",
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                }}
                              >
                                ◀ ANTES (Entrada)
                              </span>
                              <span
                                style={{
                                  position: "absolute",
                                  top: "8px",
                                  right: "8px",
                                  background: "rgba(0, 128, 169, 0.95)",
                                  color: "#fff",
                                  padding: "3px 8px",
                                  borderRadius: "4px",
                                  fontSize: "10.5px",
                                  fontWeight: 700,
                                }}
                              >
                                DEPOIS (Atual / Saída) ▶
                              </span>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px" }}>
                              <span style={{ fontSize: "11px", color: "#64748b" }}>Antes</span>
                              <input
                                type="range"
                                min={10}
                                max={90}
                                value={sliderClientePct}
                                onChange={(e) => setSliderClientePct(Number(e.target.value))}
                                style={{ flex: 1, cursor: "pointer", accentColor: "#0080a9" }}
                              />
                              <span style={{ fontSize: "11px", color: "#0080a9", fontWeight: 700 }}>
                                Depois ({sliderClientePct}%)
                              </span>
                            </div>
                          </div>
                        )}

                        {subTabCliente === "assinatura" && (
                          <div className="emul-card" style={{ marginBottom: "14px" }}>
                            <div className="emul-card-header">
                              <span className="emul-card-title" style={{ color: "#183e4c" }}>
                                ✍️ Assinatura Digital Touch na Tela & Laudo Pericial A4 (PAdES / ICP-Brasil)
                              </span>
                              <span style={{ fontSize: "11px", color: "#15803d", fontWeight: 700 }}>
                                MP 2.200-2/2001 & Lei 14.063/2020
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#475569", margin: "6px 0 10px", lineHeight: 1.5 }}>
                              O locatário assina com o dedo na tela do iPhone (PWA) ou celular/tablet Android (APK) e
                              baixa imediatamente o Laudo Pericial A4 da Casa Nova Imóveis com todas as fotos e hashes
                              SHA-256.
                            </p>
                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="emul-btn emul-btn-primary"
                                onClick={() => setAssinadoNoEmulador(!assinadoNoEmulador)}
                              >
                                ✍️ {assinadoNoEmulador ? "Assinatura Touch Confirmada ✓" : "Simular Assinatura Touch"}
                              </button>
                              <a
                                href="/cliente?aba=vistorias"
                                className="emul-btn emul-btn-secondary"
                                style={{ textDecoration: "none" }}
                              >
                                📄 Abrir Laudo Pericial A4 Real (/cliente?aba=vistorias)
                              </a>
                            </div>
                          </div>
                        )}

                        {subTabCliente === "boletos" && (
                          <div className="emul-card" style={{ marginBottom: "14px" }}>
                            <div className="emul-card-header">
                              <span className="emul-card-title" style={{ color: "#183e4c" }}>
                                💳 Boletos Híbridos (Bolecode Pix), Recibos SHA-256 & Contratos
                              </span>
                              <span style={{ fontSize: "11px", color: "#15803d", fontWeight: 700 }}>
                                Compensação Instantânea
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#475569", margin: "6px 0 10px", lineHeight: 1.5 }}>
                              Além das vistorias com IA, o App do Cliente Casa Nova permite copiar o Pix Copia e Cola do
                              aluguel, emitir recibos autenticados, baixar informe de IRPF e abrir chamados na Resolve.
                            </p>
                            <a href="/cliente" className="emul-btn emul-btn-primary" style={{ textDecoration: "none" }}>
                              💳 Abrir Portal Financeiro do Cliente (/cliente)
                            </a>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* =========================================================
                      APP 1: RESOLVE TÉCNICO (MINIMALISTA + CASITO IA)
                      ========================================================= */}
                  {appSelecionado === "tecnico" && (
                    <>
                      <div className="app-internal-header tecnico">
                        <div className="app-brand-info">
                          <h2>
                            <Wrench size={17} color="#ffffff" />
                            Resolve Técnico · Viatura 01
                          </h2>
                          <p>Engenharia de Campo, Marcenaria/Decks, Elétrica & Hidráulica · Tangará da Serra</p>
                        </div>
                        <button
                          type="button"
                          className="emul-btn"
                          style={{ background: "#ffffff", color: "#005f7e", fontWeight: 700 }}
                          onClick={() => setSubTabTecnico("ia")}
                        >
                          <Sparkles size={13} /> Copiloto Casito IA
                        </button>
                      </div>

                      <div className="app-nav-internal-tabs">
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "os" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("os")}
                        >
                          <FileText size={13} /> Ordens ({ordens.length})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "checklist" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("checklist")}
                        >
                          <Camera size={13} /> Laudo & Fotos
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "ia" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("ia")}
                        >
                          <Sparkles size={13} /> ✨ Casito IA ({historicoIATec.length})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "spen" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("spen")}
                        >
                          <PenTool size={13} /> Assinatura S-Pen
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "almoxarifado" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("almoxarifado")}
                        >
                          <Package size={13} /> Viatura ({estoqueViatura.length})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn tecnico ${subTabTecnico === "garantia" ? "active" : ""}`}
                          onClick={() => setSubTabTecnico("garantia")}
                        >
                          <ShieldCheck size={13} /> Garantia 90D
                        </button>
                      </div>

                      <div className="tablet-screen-body">
                        {/* SUBTAB 1: ORDENS DE SERVIÇO */}
                        {subTabTecnico === "os" && (
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "14px",
                                flexWrap: "wrap",
                                gap: "8px",
                              }}
                            >
                              <div style={{ display: "flex", gap: "6px" }}>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "todas" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("todas")}
                                >
                                  Todas ({ordens.length})
                                </button>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "andamento" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("andamento")}
                                >
                                  Abertas ({ordens.filter((o) => o.status !== "Concluída").length})
                                </button>
                                <button
                                  type="button"
                                  className={`emul-btn ${filtroOs === "concluidas" ? "emul-btn-primary" : "emul-btn-secondary"}`}
                                  onClick={() => setFiltroOs("concluidas")}
                                >
                                  Concluídas ({ordens.filter((o) => o.status === "Concluída").length})
                                </button>
                              </div>

                              <button
                                type="button"
                                className="emul-btn emul-btn-primary"
                                onClick={() => setMostrarFormNovaOs(!mostrarFormNovaOs)}
                              >
                                <Plus size={13} /> Nova OS
                              </button>
                            </div>

                            {mostrarFormNovaOs && (
                              <div className="emul-card" style={{ borderColor: "#0080a9" }}>
                                <div className="emul-card-title" style={{ marginBottom: "12px", color: "#0080a9" }}>
                                  Cadastrar Nova Ordem de Campo
                                </div>
                                <div className="emul-grid-2" style={{ marginBottom: "10px" }}>
                                  <input
                                    className="minimal-input"
                                    placeholder="Nome do cliente"
                                    value={novaOsCliente}
                                    onChange={(e) => setNovaOsCliente(e.target.value)}
                                  />
                                  <input
                                    className="minimal-input"
                                    placeholder="Endereço / Condomínio"
                                    value={novaOsEndereco}
                                    onChange={(e) => setNovaOsEndereco(e.target.value)}
                                  />
                                </div>
                                <div className="emul-grid-2" style={{ marginBottom: "10px" }}>
                                  <select
                                    className="minimal-input"
                                    value={novaOsCategoria}
                                    onChange={(e) => setNovaOsCategoria(e.target.value)}
                                  >
                                    <option value="Deck de Madeira & Marcenaria">Deck de Madeira & Marcenaria</option>
                                    <option value="Hidráulica">Hidráulica Predial</option>
                                    <option value="Elétrica & Climatização">Elétrica & Climatização</option>
                                    <option value="Alvenaria & Pintura">Alvenaria & Pintura</option>
                                  </select>
                                  <input
                                    className="minimal-input"
                                    placeholder="Escopo detalhado do serviço"
                                    value={novaOsServico}
                                    onChange={(e) => setNovaOsServico(e.target.value)}
                                  />
                                </div>
                                <div style={{ display: "flex", gap: "8px" }}>
                                  <button type="button" className="emul-btn emul-btn-primary" onClick={criarNovaOrdem}>
                                    Salvar Ordem
                                  </button>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-secondary"
                                    onClick={() => setMostrarFormNovaOs(false)}
                                  >
                                    Cancelar
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="emul-grid-2">
                              {ordensFiltradas.map((os) => (
                                <div
                                  key={os.id}
                                  className="emul-card"
                                  style={{
                                    borderLeft: `3px solid ${os.status === "Concluída" ? "#15803d" : "#0080a9"}`,
                                  }}
                                >
                                  <div className="emul-card-header">
                                    <span className="emul-card-title">
                                      {os.id} · {os.categoria}
                                    </span>
                                    <span
                                      style={{
                                        background: os.status === "Concluída" ? "#dcfce7" : "#e0f2fe",
                                        color: os.status === "Concluída" ? "#15803d" : "#007094",
                                        padding: "3px 10px",
                                        borderRadius: "999px",
                                        fontSize: "11px",
                                        fontWeight: 600,
                                      }}
                                    >
                                      {os.status}
                                    </span>
                                  </div>
                                  <p style={{ fontSize: "12px", color: "#475569", lineHeight: 1.5, margin: "8px 0" }}>
                                    <strong style={{ color: "#183e4c" }}>{os.cliente}</strong> · {os.endereco}
                                    <br />
                                    {os.servico}
                                  </p>
                                  <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-primary"
                                      onClick={() => {
                                        setOsSelecionada(os.id);
                                        setSubTabTecnico("checklist");
                                      }}
                                    >
                                      <Camera size={12} /> Laudo
                                    </button>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-ai"
                                      onClick={() => {
                                        setOsSelecionada(os.id);
                                        executarConsultaIATecnico(`Diagnóstico para ${os.categoria}: ${os.servico}`);
                                        setSubTabTecnico("ia");
                                      }}
                                    >
                                      <Sparkles size={12} /> IA
                                    </button>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-secondary"
                                      onClick={() => alternarStatusOs(os.id)}
                                    >
                                      <CheckCircle size={12} /> Status
                                    </button>
                                    {ordens.length > 1 && (
                                      <button
                                        type="button"
                                        className="emul-btn emul-btn-secondary"
                                        onClick={() => excluirOs(os.id)}
                                        title="Excluir OS"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 2: CHECKLIST & LAUDO COM IA */}
                        {subTabTecnico === "checklist" && (
                          <div>
                            <div className="emul-card">
                              <div className="emul-card-header">
                                <span className="emul-card-title">
                                  Laudo Pericial · {osAtivaObj.id} ({osAtivaObj.cliente})
                                </span>
                                <button type="button" className="emul-btn emul-btn-ai" onClick={gerarLaudoComCasitoIA}>
                                  <Sparkles size={13} /> Redigir Parecer ABNT com IA
                                </button>
                              </div>

                              <div style={{ display: "grid", gap: "8px", margin: "12px 0" }}>
                                {[
                                  {
                                    key: "vazamento" as const,
                                    label: "1. Inspeção dimensional e aferição técnica conforme norma ABNT",
                                  },
                                  {
                                    key: "pressao" as const,
                                    label: "2. Aplicação de insumos homologados do almoxarifado da viatura",
                                  },
                                  {
                                    key: "vedacao" as const,
                                    label: "3. Ensaio de carga, estanqueidade ou acabamento superficial sem falhas",
                                  },
                                  {
                                    key: "limpeza" as const,
                                    label: "4. Limpeza técnica do local e entrega validada com o cliente",
                                  },
                                ].map((item) => (
                                  <label
                                    key={item.key}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      background: checklist[item.key] ? "#f0f9ff" : "#ffffff",
                                      padding: "10px 14px",
                                      borderRadius: "10px",
                                      cursor: "pointer",
                                      fontSize: "12px",
                                      border: checklist[item.key] ? "1px solid #0080a9" : "1px solid #e2e8f0",
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checklist[item.key]}
                                      onChange={(e) => setChecklist({ ...checklist, [item.key]: e.target.checked })}
                                      style={{ accentColor: "#0080a9", width: "15px", height: "15px" }}
                                    />
                                    <span style={{ color: checklist[item.key] ? "#183e4c" : "#64748b" }}>
                                      {item.label}
                                    </span>
                                  </label>
                                ))}
                              </div>

                              <div style={{ marginTop: "12px" }}>
                                <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "6px" }}>
                                  Parecer Técnico Pericial (Editável & Persistido Localmente):
                                </div>
                                <textarea
                                  className="minimal-input"
                                  rows={3}
                                  value={osAtivaObj.laudoTexto}
                                  onChange={(e) => atualizarLaudoDaOs(e.target.value)}
                                />
                              </div>

                              <div style={{ marginTop: "12px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-primary"
                                  onClick={() => setSubTabTecnico("spen")}
                                >
                                  <PenTool size={13} /> Coletar Assinatura S-Pen
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() => mostrarToast("Cópia segura das fotos armazenada localmente.")}
                                >
                                  <Camera size={13} /> Anexar Foto Pericial
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 3: CASITO IA TÉCNICO (COPILOTO DE ENGENHARIA) */}
                        {subTabTecnico === "ia" && (
                          <div>
                            <div className="casito-ai-box">
                              <div className="emul-card-header">
                                <span className="emul-card-title" style={{ color: "#0080a9" }}>
                                  <Sparkles size={16} color="#0080a9" /> Casito IA · Cérebro de Engenharia, Normas ABNT
                                  & Resolve
                                </span>
                                <span style={{ fontSize: "11px", color: "#64748b" }}>
                                  +10.400 padrões técnicos embarcados
                                </span>
                              </div>
                              <p style={{ fontSize: "12px", color: "#475569", marginBottom: "12px", lineHeight: 1.5 }}>
                                Consulte especificações normativas para reparos hidráulicos, elétricos, decks de madeira
                                (Cumaru/Ipê), marcenaria e alvenaria. Funciona integralmente sem internet.
                              </p>

                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIATecnico(
                                      "Como executar manutenção e verniz em Deck de Madeira Cumaru?",
                                    )
                                  }
                                >
                                  🪵 Deck de Madeira & Marcenaria
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIATecnico("Pressão máxima e teste de estanqueidade NBR 5626")
                                  }
                                >
                                  💧 Hidráulica NBR 5626
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIATecnico("Dimensionamento disjuntor chuveiro 7500W NBR 5410")
                                  }
                                >
                                  ⚡ Elétrica NBR 5410
                                </button>
                              </div>

                              <div style={{ display: "flex", gap: "8px" }}>
                                <input
                                  className="minimal-input"
                                  placeholder="Descreva o problema de campo ou pergunte ao Casito IA..."
                                  value={perguntaIATec}
                                  onChange={(e) => setPerguntaIATec(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") executarConsultaIATecnico();
                                  }}
                                />
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-ai"
                                  onClick={() => executarConsultaIATecnico()}
                                >
                                  <Send size={13} /> Consultar
                                </button>
                              </div>
                            </div>

                            {historicoIATec.map((item) => (
                              <div key={item.id} className="emul-card">
                                <div className="emul-card-header">
                                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#0080a9" }}>
                                    {item.pergunta}
                                  </span>
                                  <span style={{ fontSize: "10px", color: "#64748b" }}>{item.normaOuRegra}</span>
                                </div>
                                <p
                                  style={{
                                    fontSize: "12px",
                                    color: "#183e4c",
                                    lineHeight: 1.6,
                                    whiteSpace: "pre-line",
                                    margin: "6px 0 10px 0",
                                  }}
                                >
                                  {item.resposta}
                                </p>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() => {
                                    atualizarLaudoDaOs(item.resposta);
                                    setSubTabTecnico("checklist");
                                    mostrarToast("Diagnóstico aplicado ao Laudo da OS ativa!");
                                  }}
                                >
                                  Aplicar no Laudo da {osAtivaObj.id}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* SUBTAB 4: ASSINATURA S-PEN */}
                        {subTabTecnico === "spen" && (
                          <div className="emul-card">
                            <div className="emul-card-header">
                              <span className="emul-card-title">
                                <PenTool size={15} color="#0080a9" /> Assinatura Digital S-Pen · {osAtivaObj.id}
                              </span>
                              <span style={{ fontSize: "11px", color: "#64748b" }}>Cliente: {osAtivaObj.cliente}</span>
                            </div>

                            <div className="spen-canvas-box" style={{ marginTop: "10px" }}>
                              <div className="spen-hint-overlay">
                                Assine aqui com a S-Pen, mouse ou toque na tela...
                              </div>
                              <canvas
                                ref={canvasRef}
                                width={620}
                                height={165}
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                              />
                            </div>

                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <button type="button" className="emul-btn emul-btn-secondary" onClick={limparAssinatura}>
                                Limpar
                              </button>
                              <button
                                type="button"
                                className="emul-btn emul-btn-success"
                                onClick={salvarAssinaturaSpen}
                              >
                                <CheckCircle size={13} /> Confirmar Assinatura & Gerar Garantia
                              </button>
                            </div>

                            {assinaturaConfirmada && (
                              <div
                                style={{
                                  marginTop: "12px",
                                  padding: "10px 14px",
                                  background: "#dcfce7",
                                  border: "1px solid #86efac",
                                  borderRadius: "10px",
                                  fontSize: "12px",
                                  color: "#15803d",
                                  fontWeight: 600,
                                }}
                              >
                                ✓ Assinatura autenticada com hash SHA-256 e salva na {osAtivaObj.id}.
                              </div>
                            )}
                          </div>
                        )}

                        {/* SUBTAB 5: ALMOXARIFADO DA VIATURA */}
                        {subTabTecnico === "almoxarifado" && (
                          <div className="emul-card">
                            <div className="emul-card-header" style={{ marginBottom: "12px" }}>
                              <span className="emul-card-title">
                                <Package size={15} color="#0080a9" /> Estoque Embarcado · Viatura 01
                              </span>
                              <span style={{ fontSize: "11px", color: "#64748b" }}>
                                Sincronizado por evento interno
                              </span>
                            </div>

                            <div style={{ display: "grid", gap: "8px" }}>
                              {estoqueViatura.map((item) => (
                                <div
                                  key={item.id}
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    background: "#ffffff",
                                    padding: "10px 14px",
                                    borderRadius: "10px",
                                    border: "1px solid #e2e8f0",
                                  }}
                                >
                                  <div>
                                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#183e4c" }}>
                                      {item.nome}
                                    </div>
                                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                                      Cód: {item.id} · Mínimo: {item.min} {item.un}
                                    </div>
                                  </div>
                                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                    <span style={{ fontSize: "14px", fontWeight: 800, color: "#0080a9" }}>
                                      {item.qtd} {item.un}
                                    </span>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-secondary"
                                      onClick={() => ajustarEstoque(item.id, -1)}
                                    >
                                      -
                                    </button>
                                    <button
                                      type="button"
                                      className="emul-btn emul-btn-primary"
                                      onClick={() => ajustarEstoque(item.id, 1)}
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 6: GARANTIA 90 DIAS */}
                        {subTabTecnico === "garantia" && (
                          <div className="emul-card" style={{ borderColor: "#86efac" }}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "14px",
                              }}
                            >
                              <div>
                                <span
                                  style={{
                                    fontSize: "10.5px",
                                    fontWeight: 700,
                                    color: "#15803d",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  Certificado Oficial de Garantia · 90 Dias
                                </span>
                                <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#183e4c", margin: "4px 0" }}>
                                  Resolve Casa Nova · {osAtivaObj.id}
                                </h3>
                                <p style={{ fontSize: "12px", color: "#475569", margin: 0 }}>
                                  Cliente: {osAtivaObj.cliente} · {osAtivaObj.endereco}
                                </p>
                              </div>
                              <div style={{ background: "#fff", padding: "6px", borderRadius: "10px" }}>
                                <SvgQrCode
                                  value={`https://casanova.kytto.com.br/garantia/${osAtivaObj.id}`}
                                  size={72}
                                />
                              </div>
                            </div>
                            <p
                              style={{
                                fontSize: "12px",
                                color: "#14532d",
                                margin: "14px 0",
                                padding: "12px",
                                background: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                borderRadius: "10px",
                                lineHeight: 1.5,
                              }}
                            >
                              {osAtivaObj.laudoTexto}
                            </p>
                            <button
                              type="button"
                              className="emul-btn emul-btn-success"
                              onClick={() => mostrarToast("Certificado de Garantia enviado ao WhatsApp do cliente!")}
                            >
                              <Send size={13} /> Enviar Certificado via WhatsApp
                            </button>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {/* =========================================================
                      APP 2: CASA NOVA CORRETOR (MINIMALISTA + CASITO IA)
                      ========================================================= */}
                  {appSelecionado === "corretor" && (
                    <>
                      <div className="app-internal-header corretor">
                        <div className="app-brand-info">
                          <h2>
                            <Building size={17} color="#ffffff" />
                            Casa Nova Imóveis · Showroom & Crédito
                          </h2>
                          <p>Plantão Tangará da Serra · CRECI J-6949 · Cérebro Casito IA Autônomo</p>
                        </div>
                        <button
                          type="button"
                          className="emul-btn"
                          style={{ background: "#ffffff", color: "#0080a9", fontWeight: 700 }}
                          onClick={() => setSubTabCorretor("ia")}
                        >
                          <Sparkles size={13} /> Cérebro Casito IA
                        </button>
                      </div>

                      <div className="app-nav-internal-tabs">
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "showroom" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("showroom")}
                        >
                          <Tv size={13} /> Showroom ({imoveisShowroom.length})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "ia" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("ia")}
                        >
                          <Sparkles size={13} /> ✨ Casito IA ({historicoIACor.length})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "simulador" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("simulador")}
                        >
                          <Calculator size={13} /> Caixa & Locação (Caução/Fiança)
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "roleta" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("roleta")}
                        >
                          <Clock size={13} /> Roleta ({formatarTempoSla(slaSegundos)})
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "comissoes" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("comissoes")}
                        >
                          <DollarSign size={13} /> Comissões
                        </button>
                        <button
                          type="button"
                          className={`app-subtab-btn corretor ${subTabCorretor === "vistorias" ? "active" : ""}`}
                          onClick={() => setSubTabCorretor("vistorias")}
                        >
                          <ClipboardCheck size={13} /> Vistorias de Campo
                        </button>
                      </div>

                      <div className="tablet-screen-body">
                        {/* SUBTAB 1: SHOWROOM MINIMALISTA */}
                        {subTabCorretor === "showroom" && (
                          <div>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "12px",
                              }}
                            >
                              <div style={{ display: "flex", gap: "6px" }}>
                                {imoveisShowroom.map((imv, i) => (
                                  <button
                                    type="button"
                                    key={imv.id}
                                    className={`emul-btn ${imovelShowroomIndex === i ? "emul-btn-success" : "emul-btn-secondary"}`}
                                    onClick={() => setImovelShowroomIndex(i)}
                                  >
                                    Imóvel {i + 1}
                                  </button>
                                ))}
                              </div>
                              <button
                                type="button"
                                className="emul-btn emul-btn-secondary"
                                onClick={() => setMostrarFormImovel(!mostrarFormImovel)}
                              >
                                <Plus size={13} /> Captar Imóvel
                              </button>
                            </div>

                            {mostrarFormImovel && (
                              <div className="emul-card" style={{ borderColor: "#0080a9" }}>
                                <div className="emul-card-title" style={{ marginBottom: "10px", color: "#0080a9" }}>
                                  Captação Rápida de Imóvel em Campo
                                </div>
                                <div className="emul-grid-2" style={{ marginBottom: "10px" }}>
                                  <input
                                    className="minimal-input"
                                    placeholder="Título do Imóvel"
                                    value={novoImvTitulo}
                                    onChange={(e) => setNovoImvTitulo(e.target.value)}
                                  />
                                  <input
                                    className="minimal-input"
                                    placeholder="Valor (ex: 950000)"
                                    value={novoImvPreco}
                                    onChange={(e) => setNovoImvPreco(e.target.value)}
                                  />
                                </div>
                                <div className="emul-grid-2" style={{ marginBottom: "10px" }}>
                                  <input
                                    className="minimal-input"
                                    placeholder="Bairro / Condomínio"
                                    value={novoImvBairro}
                                    onChange={(e) => setNovoImvBairro(e.target.value)}
                                  />
                                  <input
                                    className="minimal-input"
                                    placeholder="Diferenciais (Suítes, Gourmet, Energia Solar)"
                                    value={novoImvDestaques}
                                    onChange={(e) => setNovoImvDestaques(e.target.value)}
                                  />
                                </div>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-success"
                                  onClick={cadastrarImovelShowroom}
                                >
                                  Salvar no Catálogo Local
                                </button>
                              </div>
                            )}

                            <div className="emul-card" style={{ padding: 0, overflow: "hidden" }}>
                              <div style={{ position: "relative", height: "220px" }}>
                                <img
                                  src={imovelAtual.imagem}
                                  alt={imovelAtual.titulo}
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                />
                                <div
                                  style={{
                                    position: "absolute",
                                    inset: 0,
                                    background: "linear-gradient(to top, rgba(24,62,76,0.92) 0%, transparent 65%)",
                                    display: "flex",
                                    alignItems: "flex-end",
                                    justifyContent: "space-between",
                                    padding: "16px 20px",
                                  }}
                                >
                                  <div>
                                    <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#fff", margin: 0 }}>
                                      {imovelAtual.titulo}
                                    </h3>
                                    <p style={{ fontSize: "12px", color: "#e0f2fe", margin: "2px 0 0 0" }}>
                                      <MapPin size={11} style={{ display: "inline", marginRight: "4px" }} />
                                      {imovelAtual.bairro}
                                    </p>
                                  </div>
                                  <div
                                    style={{
                                      fontSize: "16px",
                                      fontWeight: 800,
                                      color: "#ffffff",
                                      background: "#0080a9",
                                      padding: "4px 10px",
                                      borderRadius: "8px",
                                    }}
                                  >
                                    {imovelAtual.preco}
                                  </div>
                                </div>
                              </div>

                              <div style={{ padding: "16px 20px" }}>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "16px",
                                    fontSize: "12px",
                                    color: "#475569",
                                    marginBottom: "10px",
                                  }}
                                >
                                  <span>{imovelAtual.metragem}</span>
                                  <span>·</span>
                                  <span>{imovelAtual.quartos}</span>
                                  <span>·</span>
                                  <span>{imovelAtual.vagas}</span>
                                </div>
                                <p
                                  style={{ fontSize: "12px", color: "#475569", margin: "0 0 14px 0", lineHeight: 1.5 }}
                                >
                                  {imovelAtual.destaques}
                                </p>
                                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-success"
                                    onClick={() => {
                                      setSimValorImovel(imovelAtual.valorNumerico);
                                      setSimEntrada(Math.round(imovelAtual.valorNumerico * 0.2));
                                      setSubTabCorretor("simulador");
                                    }}
                                  >
                                    <Calculator size={13} /> Simular Financiamento & Locação
                                  </button>
                                  <button
                                    type="button"
                                    className="emul-btn emul-btn-ai-emerald"
                                    onClick={() => {
                                      executarConsultaIACorretor(
                                        `Gerar argumentos de venda e análise de crédito para ${imovelAtual.titulo}`,
                                      );
                                      setSubTabCorretor("ia");
                                    }}
                                  >
                                    <Sparkles size={13} /> Argumentos Casito IA
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 2: CÉREBRO CASITO IA (COMERCIAL, CRÉDITO & PRONTUÁRIO) */}
                        {subTabCorretor === "ia" && (
                          <div>
                            <div className="casito-ai-box emerald">
                              <div className="emul-card-header">
                                <span className="emul-card-title" style={{ color: "#0080a9" }}>
                                  <Sparkles size={16} color="#0080a9" /> Cérebro Casito IA · Crédito, Locação &
                                  Aprendizado Contínuo
                                </span>
                                <span style={{ fontSize: "11px", color: "#64748b" }}>Salvo no Prontuário 360º</span>
                              </div>
                              <p style={{ fontSize: "12px", color: "#475569", marginBottom: "12px", lineHeight: 1.5 }}>
                                Aplica automaticamente as regras de negócio da Casa Nova: vigência imediata de{" "}
                                <strong>Seguro-Fiança</strong> quando solicitado ou aprovação de crédito direta com{" "}
                                <strong>3 meses de caução</strong>, além de match de imóveis por renda.
                              </p>

                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px" }}>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIACorretor(
                                      "Cliente pediu Seguro-Fiança ou Análise de Crédito para Locação",
                                    )
                                  }
                                >
                                  🛡️ Regra Seguro-Fiança vs 3 Meses Caução
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIACorretor("Match de imóvel para renda familiar de R$ 22.000")
                                  }
                                >
                                  🎯 Match Imóvel Renda R$ 22k
                                </button>
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-secondary"
                                  onClick={() =>
                                    executarConsultaIACorretor(
                                      "Contornar objeção de cliente sobre taxa de juros e gerar proposta",
                                    )
                                  }
                                >
                                  💬 Contornar Objeção Juros
                                </button>
                              </div>

                              <div style={{ display: "flex", gap: "8px" }}>
                                <input
                                  className="minimal-input"
                                  placeholder="Pergunte sobre crédito, caução, seguro-fiança ou perfil do cliente..."
                                  value={perguntaIACor}
                                  onChange={(e) => setPerguntaIACor(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") executarConsultaIACorretor();
                                  }}
                                />
                                <button
                                  type="button"
                                  className="emul-btn emul-btn-ai-emerald"
                                  onClick={() => executarConsultaIACorretor()}
                                >
                                  <Send size={13} /> Analisar
                                </button>
                              </div>
                            </div>

                            {historicoIACor.map((item) => (
                              <div key={item.id} className="emul-card">
                                <div className="emul-card-header">
                                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#0080a9" }}>
                                    {item.pergunta}
                                  </span>
                                  <span style={{ fontSize: "10px", color: "#64748b" }}>{item.normaOuRegra}</span>
                                </div>
                                <p
                                  style={{
                                    fontSize: "12px",
                                    color: "#e2e8f0",
                                    lineHeight: 1.6,
                                    margin: "6px 0 0 0",
                                  }}
                                >
                                  {item.resposta}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* SUBTAB 3: SIMULADOR CAIXA (SAC/PRICE) + GARANTIAS DE LOCAÇÃO */}
                        {subTabCorretor === "simulador" && (
                          <div className="caixa-calc-box">
                            <div className="emul-card-header" style={{ marginBottom: "12px" }}>
                              <span className="emul-card-title" style={{ color: "#183e4c" }}>
                                Simulador Caixa (SAC/PRICE) & Análise de Locação Casa Nova
                              </span>
                            </div>

                            <div className="caixa-slider-group">
                              <label>
                                <span>Valor do Imóvel</span>
                                <span className="val">R$ {simValorImovel.toLocaleString("pt-BR")}</span>
                              </label>
                              <input
                                type="range"
                                min={200000}
                                max={2500000}
                                step={25000}
                                value={simValorImovel}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setSimValorImovel(v);
                                  if (simEntrada > v * 0.8) setSimEntrada(Math.round(v * 0.2));
                                }}
                                className="caixa-slider"
                              />
                            </div>

                            <div className="caixa-slider-group">
                              <label>
                                <span>Entrada ({Math.round((simEntrada / simValorImovel) * 100)}%)</span>
                                <span className="val">R$ {simEntrada.toLocaleString("pt-BR")}</span>
                              </label>
                              <input
                                type="range"
                                min={Math.round(simValorImovel * 0.2)}
                                max={Math.round(simValorImovel * 0.8)}
                                step={10000}
                                value={simEntrada}
                                onChange={(e) => setSimEntrada(Number(e.target.value))}
                                className="caixa-slider"
                              />
                            </div>

                            <div className="emul-grid-2" style={{ marginBottom: "12px" }}>
                              <div>
                                <div
                                  style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px", fontWeight: 600 }}
                                >
                                  Prazo & Amortização (Compra)
                                </div>
                                <div style={{ display: "flex", gap: "6px" }}>
                                  <select
                                    className="minimal-input"
                                    value={simMeses}
                                    onChange={(e) => setSimMeses(Number(e.target.value))}
                                  >
                                    <option value={420}>420 meses</option>
                                    <option value={360}>360 meses</option>
                                    <option value={240}>240 meses</option>
                                  </select>
                                  <select
                                    className="minimal-input"
                                    value={simAmortizacao}
                                    onChange={(e) => setSimAmortizacao(e.target.value as "SAC" | "PRICE")}
                                  >
                                    <option value="SAC">SAC</option>
                                    <option value="PRICE">PRICE</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <div
                                  style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px", fontWeight: 600 }}
                                >
                                  Modalidade de Locação (Regra Casito IA)
                                </div>
                                <select
                                  className="minimal-input"
                                  value={modalidadeGarantiaLocacao}
                                  onChange={(e) =>
                                    setModalidadeGarantiaLocacao(e.target.value as "seguro_fianca" | "caucao_3x")
                                  }
                                >
                                  <option value="seguro_fianca">Seguro-Fiança (Vigência Imediata)</option>
                                  <option value="caucao_3x">Análise de Crédito (3 Meses de Caução)</option>
                                </select>
                              </div>
                            </div>

                            <div className="caixa-result-card">
                              <div className="caixa-result-item">
                                <div className="label">1ª Parcela ({simAmortizacao})</div>
                                <div className="value">R$ {Math.round(primeiraParcela).toLocaleString("pt-BR")}</div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">Última Parcela</div>
                                <div className="value">
                                  R${" "}
                                  {Math.round(
                                    simAmortizacao === "SAC" ? ultimaParcelaSac : parcelaPrice,
                                  ).toLocaleString("pt-BR")}
                                </div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">Renda Mínima</div>
                                <div className="value">R$ {Math.round(rendaMinima).toLocaleString("pt-BR")}</div>
                              </div>
                              <div className="caixa-result-item">
                                <div className="label">
                                  {modalidadeGarantiaLocacao === "seguro_fianca"
                                    ? "Seguro-Fiança/mês"
                                    : "Caução (3 Meses)"}
                                </div>
                                <div className="value">
                                  R${" "}
                                  {modalidadeGarantiaLocacao === "seguro_fianca"
                                    ? premioSeguroFiancaMensal.toLocaleString("pt-BR")
                                    : valorCaucao3Meses.toLocaleString("pt-BR")}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 4: ROLETA DE LEADS */}
                        {subTabCorretor === "roleta" && (
                          <div className="emul-card">
                            <div className="emul-card-header">
                              <span className="emul-card-title">Lead Ativo na Roleta · Fernando Henrique Santos</span>
                              <span style={{ fontSize: "12px", fontWeight: 700, color: "#15803d" }}>
                                SLA: {formatarTempoSla(slaSegundos)}
                              </span>
                            </div>
                            <p style={{ fontSize: "12px", color: "#475569", lineHeight: 1.6, margin: "8px 0 14px 0" }}>
                              Telefone: (65) 99901-2244 · Interesse: Residencial Tarumã / Locação Comercial
                              <br />
                              Renda Familiar Declarada: R$ 22.000,00 · Status:{" "}
                              <strong style={{ color: "#15803d" }}>{leadStatus.toUpperCase()}</strong>
                            </p>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                className="emul-btn emul-btn-success"
                                onClick={() => {
                                  setLeadStatus("atendido");
                                  mostrarToast("Atendimento iniciado no WhatsApp.");
                                }}
                              >
                                <MessageCircle size={13} /> WhatsApp
                              </button>
                              <button
                                type="button"
                                className="emul-btn emul-btn-primary"
                                onClick={() => {
                                  setLeadStatus("visita_agendada");
                                  mostrarToast("Visita agendada na agenda do corretor.");
                                }}
                              >
                                <Phone size={13} /> Agendar Visita
                              </button>
                              <button
                                type="button"
                                className="emul-btn emul-btn-ai-emerald"
                                onClick={() => {
                                  executarConsultaIACorretor("Match de imóvel para renda familiar de R$ 22.000");
                                  setSubTabCorretor("ia");
                                }}
                              >
                                <Sparkles size={13} /> Qualificar com IA
                              </button>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB 5: COMISSÕES */}
                        {subTabCorretor === "comissoes" && (
                          <div className="emul-grid-3">
                            <div className="emul-card">
                              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                                VGV Vendido no Mês
                              </div>
                              <div style={{ fontSize: "20px", fontWeight: 800, color: "#15803d", marginTop: "4px" }}>
                                R$ 2.100.000
                              </div>
                            </div>
                            <div className="emul-card">
                              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                                Comissões Liberadas
                              </div>
                              <div style={{ fontSize: "20px", fontWeight: 800, color: "#0080a9", marginTop: "4px" }}>
                                R$ 42.000
                              </div>
                            </div>
                            <div className="emul-card">
                              <div style={{ fontSize: "11px", color: "#64748b", fontWeight: 600 }}>
                                Contratos Locação & Fiança
                              </div>
                              <div style={{ fontSize: "20px", fontWeight: 800, color: "#183e4c", marginTop: "4px" }}>
                                14 Contratos
                              </div>
                            </div>
                          </div>
                        )}

                        {/* SUBTAB: VISTORIAS DE CAMPO MOBILE (OFFLINE-FIRST) */}
                        {subTabCorretor === "vistorias" && (
                          <div style={{ padding: "16px", color: "#183e4c" }}>
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                marginBottom: "14px",
                                borderBottom: "1px solid #e2e8f0",
                                paddingBottom: "10px",
                              }}
                            >
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                  <ClipboardCheck size={18} style={{ color: "#0080a9" }} />
                                  <span style={{ fontSize: "15px", fontWeight: "bold" }}>
                                    Vistorias de Locação em Campo
                                  </span>
                                </div>
                                <span style={{ fontSize: "11px", color: "#64748b" }}>
                                  Modo 100% Offline-First · Carimbo GPS Tangará da Serra · S-Pen Touch
                                </span>
                              </div>
                              <span
                                style={{
                                  fontSize: "11px",
                                  padding: "3px 8px",
                                  background: "#dcfce7",
                                  color: "#15803d",
                                  borderRadius: "12px",
                                  fontWeight: "bold",
                                }}
                              >
                                GPS Ativo: -14.6228, -57.4912
                              </span>
                            </div>

                            {/* Card do Imóvel Selecionado */}
                            <div
                              style={{
                                background: "#f0f9ff",
                                border: "1px solid #bae6fd",
                                borderRadius: "10px",
                                padding: "14px",
                                marginBottom: "14px",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "flex-start",
                                  marginBottom: "6px",
                                }}
                              >
                                <div>
                                  <span
                                    style={{
                                      fontSize: "10px",
                                      fontWeight: "bold",
                                      background: "#0080a9",
                                      color: "#fff",
                                      padding: "2px 6px",
                                      borderRadius: "4px",
                                    }}
                                  >
                                    VISTORIA DE ENTRADA
                                  </span>
                                  <div
                                    style={{ fontSize: "14px", fontWeight: "bold", marginTop: "4px", color: "#183e4c" }}
                                  >
                                    Casa Térrea no Jardim Tarumã (CS1042)
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                                    Inquilino: Locatário Homologado · Vistoriador: Rodrigo Gonçalves (CRECI J 6949)
                                  </div>
                                </div>
                                <span style={{ fontSize: "11px", color: "#0080a9", fontWeight: "bold" }}>
                                  Protocolo: VIST-2026-TGA-0142
                                </span>
                              </div>

                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns: "1fr 1fr",
                                  gap: "8px",
                                  marginTop: "10px",
                                  fontSize: "11px",
                                }}
                              >
                                <div
                                  style={{
                                    background: "#ffffff",
                                    border: "1px solid #e2e8f0",
                                    padding: "8px",
                                    borderRadius: "6px",
                                  }}
                                >
                                  ⚡ <strong>Energisa MT:</strong> UC 0827194-2
                                  <br />
                                  <span style={{ color: "#15803d", fontWeight: "bold" }}>
                                    Leitura: 14.850 kWh (Foto Auditada)
                                  </span>
                                </div>
                                <div
                                  style={{
                                    background: "#ffffff",
                                    border: "1px solid #e2e8f0",
                                    padding: "8px",
                                    borderRadius: "6px",
                                  }}
                                >
                                  💧 <strong>SAMAE Tangará:</strong> Hidrômetro SAM-88319-TGA
                                  <br />
                                  <span style={{ color: "#15803d", fontWeight: "bold" }}>
                                    Leitura: 428 m³ (Lacre OK)
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Checklist Rápido de Campo */}
                            <div style={{ marginBottom: "14px" }}>
                              <div
                                style={{ fontSize: "12px", fontWeight: "bold", color: "#183e4c", marginBottom: "8px" }}
                              >
                                Ambientes Vistoriados (Com carimbo indelével):
                              </div>
                              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                                {[
                                  {
                                    nome: "Fachada & Garagem",
                                    status: "Novo",
                                    obs: "Portão motorizado testado. Textura cinza sem marcas.",
                                  },
                                  {
                                    nome: "Sala de Estar & Jantar",
                                    status: "Novo",
                                    obs: "Porcelanato retificado polido sem riscos. Fechadura digital OK.",
                                  },
                                  {
                                    nome: "Cozinha & Bancada",
                                    status: "Novo",
                                    obs: "Granito São Gabriel íntegro e torneira com pressão normal.",
                                  },
                                  {
                                    nome: "Suíte Master & Banheiro",
                                    status: "Bom",
                                    obs: "Box blindex com trilho suave. Registro Docol estanque.",
                                  },
                                ].map((amb) => (
                                  <div
                                    key={amb.nome}
                                    style={{
                                      background: "#ffffff",
                                      border: "1px solid #e2e8f0",
                                      borderRadius: "6px",
                                      padding: "8px 12px",
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      fontSize: "11px",
                                    }}
                                  >
                                    <div>
                                      <strong>{amb.nome}</strong> — <span style={{ color: "#475569" }}>{amb.obs}</span>
                                    </div>
                                    <span
                                      style={{
                                        background: "#dcfce7",
                                        color: "#15803d",
                                        padding: "2px 6px",
                                        borderRadius: "4px",
                                        fontWeight: "bold",
                                      }}
                                    >
                                      {amb.status}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Ações de Campo */}
                            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                              <button
                                type="button"
                                onClick={() =>
                                  alert(
                                    "Câmera Mobile acionada com carimbo automático: Timestamp + GPS Tangará da Serra + CRECI J 6949.",
                                  )
                                }
                                style={{
                                  background: "#0080a9",
                                  color: "#ffffff",
                                  border: "none",
                                  padding: "8px 14px",
                                  borderRadius: "6px",
                                  fontWeight: "bold",
                                  fontSize: "12px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  cursor: "pointer",
                                }}
                              >
                                <Camera size={15} /> Capturar Foto Pericial (Watermark)
                              </button>

                              <button
                                type="button"
                                onClick={() => window.open("/api/locacao/vistorias/vis-1/laudo-a4", "_blank")}
                                style={{
                                  background: "#ffffff",
                                  color: "#0080a9",
                                  border: "1px solid #0080a9",
                                  padding: "8px 14px",
                                  borderRadius: "6px",
                                  fontWeight: "bold",
                                  fontSize: "12px",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  cursor: "pointer",
                                }}
                              >
                                <Printer size={15} /> Visualizar Laudo A4 PAdES
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  <div className="samsung-nav-bottom-bar">
                    <div className="samsung-gesture-pill" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            ABA 1: CENTRAL DE DOWNLOADS DOS APLICATIVOS OFICIAIS
            =================================================================== */}
        {abaPrincipal === "downloads" && (
          <div>
            <section className="apps-oficiais" aria-labelledby="apps-oficiais-titulo">
              <h2 id="apps-oficiais-titulo">Apps Android oficiais</h2>
              <p>
                São três, todos ligados à plataforma e assinados com o mesmo certificado. Desinstale qualquer outro APK
                antigo da Casa Nova (Campo Lite, Gestor &amp; Equipe, Resolve 2.6, Cliente 3.5, v5.3 Elite): eram
                demonstrações e não enviavam nada para a plataforma.
              </p>
              <div className="apps-oficiais-grade">
                {(Object.keys(DESCRICAO_APP) as (keyof typeof DESCRICAO_APP)[]).map((app) => (
                  <article key={app} className="apps-oficiais-cartao">
                    <h3>{DESCRICAO_APP[app].nome}</h3>
                    <p>
                      <strong>Quem usa:</strong> {DESCRICAO_APP[app].publico}
                    </p>
                    <p>{DESCRICAO_APP[app].resumo}</p>
                    <DownloadApk app={app} className="btn-download-big" />
                  </article>
                ))}
              </div>
            </section>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "16px",
                padding: "20px 24px",
                marginBottom: "24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "14px",
                boxShadow: "0 2px 10px rgba(0, 128, 169, 0.05)",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#e0f2fe",
                    color: "#007094",
                    padding: "4px 12px",
                    borderRadius: "999px",
                    fontSize: "11.5px",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    marginBottom: "6px",
                  }}
                >
                  <CheckCircle size={13} color="#0080a9" /> Homologação Oficial em Produção
                </div>
                <h2 style={{ fontSize: "19px", fontWeight: 700, color: "#183e4c", margin: 0 }}>
                  Aplicativos Oficiais Casa Nova Imóveis
                </h2>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
                  Disponíveis para Android (APK Universal), iPhone e iPad (Apple App Store / IPA) e acesso web
                  instantâneo via PWA.
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => setAbaPrincipal("manuais")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#f8fafc",
                    border: "1px solid #cbd5e1",
                    color: "#183e4c",
                    padding: "9px 16px",
                    borderRadius: "10px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <FileText size={15} color="#0080a9" /> Ver Manuais ABNT A4
                </button>
                <button
                  type="button"
                  onClick={() => setAbaPrincipal("pwas_iphone")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#183e4c",
                    border: "none",
                    color: "#ffffff",
                    padding: "9px 16px",
                    borderRadius: "10px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <Apple size={15} color="#ffffff" /> Status App Store
                </button>
              </div>
            </div>

            <div className="downloads-section-grid">
              <div className="apk-download-card">
                <div>
                  <div className="apk-card-top">
                    <div className="apk-app-icon corretor">
                      <ClipboardCheck size={24} />
                    </div>
                    <div className="apk-qr-container">
                      <SvgQrCode value="https://casanova.kytto.com.br/downloads/CasaNovaCliente.apk" size={88} />
                    </div>
                  </div>

                  <h3 style={{ fontSize: "20px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                    Casa Nova Cliente · Autovistoria & Portal IA
                  </h3>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#0080a9",
                      fontFamily: "monospace",
                      margin: "0 0 12px 0",
                      background: "#e0f2fe",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    br.com.kytto.casanova.cliente
                  </p>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                    Aplicativo oficial do Cliente para realizar Autovistoria com IA, fotografar cômodos com hash SHA-256
                    e GPS, comparar imagens de Entrada x Saída (Antes x Depois), assinar na tela touch, baixar laudo PDF
                    A4 e emitir 2ª via de boletos Pix.
                  </p>

                  <table className="apk-meta-table">
                    <tbody>
                      <tr>
                        <td className="key">Apple App Store</td>
                        <td className="val">ID 6842105168 · v1.0.0 (Aguardando Revisão)</td>
                      </tr>
                      <tr>
                        <td className="key">Arquitetura</td>
                        <td className="val">Autovistoria IA + Comparativo Antes/Depois + Touch</td>
                      </tr>
                      <tr>
                        <td className="key">Target SDK</td>
                        <td className="val">Android 14 (API 34) + PWA iPhone Safari</td>
                      </tr>
                      <tr>
                        <td className="key">Assinatura</td>
                        <td className="val">APK Signature Scheme v2 & v3</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/CasaNovaCliente.apk"
                    download="CasaNovaCliente.apk"
                    className="btn-download-big corretor"
                  >
                    <Download size={16} />
                    Baixar APK Casa Nova Cliente (.apk)
                  </a>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href="/downloads/CasaNovaCliente.ipa"
                      download="CasaNovaCliente.ipa"
                      className="emul-btn emul-btn-secondary"
                      style={{
                        flex: 1,
                        textDecoration: "none",
                        textAlign: "center",
                        fontSize: "12px",
                        justifyContent: "center",
                      }}
                    >
                      <Apple size={14} /> Pacote iOS (.ipa)
                    </a>
                    <a
                      href="/downloads/MANUAL_USUARIO_CASA_NOVA_CLIENTE_ABNT.pdf"
                      download="MANUAL_USUARIO_CASA_NOVA_CLIENTE_ABNT.pdf"
                      className="emul-btn emul-btn-secondary"
                      style={{
                        flex: 1,
                        textDecoration: "none",
                        textAlign: "center",
                        fontSize: "12px",
                        justifyContent: "center",
                      }}
                    >
                      <FileText size={14} /> Manual ABNT
                    </a>
                  </div>
                  <a
                    href="/cliente?aba=vistorias"
                    className="btn-download-big"
                    style={{
                      textDecoration: "none",
                      textAlign: "center",
                      justifyContent: "center",
                      background: "#ffffff",
                      border: "1px solid #0080a9",
                      color: "#0080a9",
                      fontSize: "12.5px",
                      padding: "10px",
                    }}
                  >
                    🍏 Abrir PWA do Cliente para iPhone (/cliente?aba=vistorias)
                  </a>
                </div>
              </div>

              <div className="apk-download-card">
                <div>
                  <div className="apk-card-top">
                    <div className="apk-app-icon tecnico">
                      <Wrench size={24} />
                    </div>
                    <div className="apk-qr-container">
                      <SvgQrCode value="https://casanova.kytto.com.br/downloads/ResolveTecnico.apk" size={88} />
                    </div>
                  </div>

                  <h3 style={{ fontSize: "20px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                    Resolve Técnico · Minimal & IA
                  </h3>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#005f7e",
                      fontFamily: "monospace",
                      margin: "0 0 12px 0",
                      background: "#e0f2fe",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    br.com.kytto.resolve.tecnico
                  </p>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                    Aplicativo nativo com interface oficial, operação integralmente funcional sem internet, Cérebro
                    Casito IA para diagnóstico ABNT (Hidráulica, Elétrica, Decks de Madeira e Marcenaria) e assinatura
                    S-Pen.
                  </p>

                  <table className="apk-meta-table">
                    <tbody>
                      <tr>
                        <td className="key">Arquitetura</td>
                        <td className="val">Offline-First + Casito IA Embarcada</td>
                      </tr>
                      <tr>
                        <td className="key">Target SDK</td>
                        <td className="val">Android 14 (API 34) · Min API 26</td>
                      </tr>
                      <tr>
                        <td className="key">Assinatura</td>
                        <td className="val">APK Signature Scheme v2 & v3</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/ResolveTecnico.apk"
                    download="ResolveTecnico.apk"
                    className="btn-download-big tecnico"
                  >
                    <Download size={16} />
                    Baixar APK Resolve Técnico (.apk)
                  </a>
                  <a
                    href="/resolve/tecnico"
                    className="btn-download-big"
                    style={{
                      textDecoration: "none",
                      textAlign: "center",
                      justifyContent: "center",
                      background: "#ffffff",
                      border: "1px solid #005f7e",
                      color: "#005f7e",
                      fontSize: "12.5px",
                      padding: "10px",
                    }}
                  >
                    🛠️ Abrir PWA do Técnico em Campo (/resolve/tecnico)
                  </a>
                </div>
              </div>

              <div className="apk-download-card">
                <div>
                  <div className="apk-card-top">
                    <div className="apk-app-icon corretor" style={{ background: "#005f7e" }}>
                      <Building size={24} />
                    </div>
                    <div className="apk-qr-container">
                      <SvgQrCode value="https://casanova.kytto.com.br/downloads/CasaNovaCorretor.apk" size={88} />
                    </div>
                  </div>

                  <h3 style={{ fontSize: "20px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                    Casa Nova Corretor · Showroom & Leads
                  </h3>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#005f7e",
                      fontFamily: "monospace",
                      margin: "0 0 12px 0",
                      background: "#e0f2fe",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    br.com.kytto.casanova.corretor
                  </p>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                    Showroom de alto padrão, simulador Caixa MCMV (SAC/Price), roleta de leads em tempo real com alerta
                    no WhatsApp, roteirizador turn-by-turn com mapas reais e Cérebro Casito IA integrado.
                  </p>

                  <table className="apk-meta-table">
                    <tbody>
                      <tr>
                        <td className="key">Apple App Store</td>
                        <td className="val">ID 6842108599 · v1.0.0 (Aguardando Revisão)</td>
                      </tr>
                      <tr>
                        <td className="key">Arquitetura</td>
                        <td className="val">Offline-First + Casito IA Embarcada</td>
                      </tr>
                      <tr>
                        <td className="key">Target SDK</td>
                        <td className="val">Android 14 (API 34) · Min API 26</td>
                      </tr>
                      <tr>
                        <td className="key">Assinatura</td>
                        <td className="val">APK Signature Scheme v2 & v3</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/CasaNovaCorretor.apk"
                    download="CasaNovaCorretor.apk"
                    className="btn-download-big corretor"
                    style={{ background: "#005f7e" }}
                  >
                    <Download size={16} />
                    Baixar APK Casa Nova Corretor (.apk)
                  </a>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href="/downloads/CasaNovaCorretor.ipa"
                      download="CasaNovaCorretor.ipa"
                      className="emul-btn emul-btn-secondary"
                      style={{
                        flex: 1,
                        textDecoration: "none",
                        textAlign: "center",
                        fontSize: "12px",
                        justifyContent: "center",
                      }}
                    >
                      <Apple size={14} /> Pacote iOS (.ipa)
                    </a>
                    <a
                      href="/downloads/MANUAL_USUARIO_CASA_NOVA_CORRETOR_ABNT.pdf"
                      download="MANUAL_USUARIO_CASA_NOVA_CORRETOR_ABNT.pdf"
                      className="emul-btn emul-btn-secondary"
                      style={{
                        flex: 1,
                        textDecoration: "none",
                        textAlign: "center",
                        fontSize: "12px",
                        justifyContent: "center",
                      }}
                    >
                      <FileText size={14} /> Manual ABNT
                    </a>
                  </div>
                  <a
                    href="/corretor?aba=showroom"
                    className="btn-download-big"
                    style={{
                      textDecoration: "none",
                      textAlign: "center",
                      justifyContent: "center",
                      background: "#ffffff",
                      border: "1px solid #005f7e",
                      color: "#005f7e",
                      fontSize: "12.5px",
                      padding: "10px",
                    }}
                  >
                    🏠 Abrir PWA do Corretor para iPhone (/corretor?aba=showroom)
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            NOVA ABA: MANUAIS OFICIAIS ABNT A4 (CASA NOVA & KYTTO)
            =================================================================== */}
        {abaPrincipal === "manuais" && (
          <div style={{ marginTop: "16px" }}>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "16px",
                padding: "22px 26px",
                marginBottom: "22px",
                boxShadow: "0 2px 10px rgba(0, 128, 169, 0.05)",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#e0f2fe",
                  color: "#007094",
                  padding: "4px 12px",
                  borderRadius: "999px",
                  fontSize: "11.5px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  marginBottom: "8px",
                }}
              >
                <FileText size={13} color="#0080a9" /> Normas ABNT NBR 10719, 14724 & 6027
              </div>
              <h2 style={{ fontSize: "20px", fontWeight: 700, color: "#183e4c", margin: "0 0 6px 0" }}>
                Manuais Operacionais e Técnicos Oficiais (Padrão ABNT A4)
              </h2>
              <p style={{ fontSize: "13.5px", color: "#475569", lineHeight: 1.6, margin: 0, maxWidth: "860px" }}>
                Documentação oficial diagramada no formato A4, com cabeçalho institucional unificando os logotipos da{" "}
                <strong>Casa Nova Imóveis</strong> e da <strong>Kytto</strong> com margens seguras (sem cortes),
                capturas em alta resolução de todas as telas em produção, detalhamento dos fluxos operacionais e
                conformidade legal.
              </p>
            </div>

            <div className="manual-abnt-grid">
              {/* MANUAL 1: CASA NOVA CLIENTE */}
              <div className="manual-abnt-card">
                <div>
                  <div className="manual-abnt-header">
                    <div className="manual-abnt-icon">
                      <FileText size={24} />
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#0080a9",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Documento Técnico ABNT
                      </span>
                      <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#183e4c", margin: "2px 0 0 0" }}>
                        Manual do Usuário — Casa Nova Cliente
                      </h3>
                    </div>
                  </div>

                  <p style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.55, margin: "0 0 14px 0" }}>
                    Guia completo da solução móvel do cliente: autovistoria com inteligência artificial, detecção de
                    cômodos, comparativo dinâmico Antes x Depois (Lei 8.245/91), laudo pericial com hash SHA-256 e
                    assinatura touch.
                  </p>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      marginBottom: "16px",
                      fontSize: "12px",
                      color: "#475569",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Padrão Gráfico:</span>
                      <strong style={{ color: "#183e4c" }}>ABNT NBR 10719 (A4)</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Extensão & Tamanho:</span>
                      <strong style={{ color: "#183e4c" }}>PDF · 4.1 MB</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Identidade Visual:</span>
                      <strong style={{ color: "#0080a9" }}>Logos Kytto & Casa Nova</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/MANUAL_USUARIO_CASA_NOVA_CLIENTE_ABNT.pdf"
                    download="MANUAL_USUARIO_CASA_NOVA_CLIENTE_ABNT.pdf"
                    className="btn-download-big corretor"
                  >
                    <Download size={16} />
                    Baixar Manual Cliente ABNT (PDF)
                  </a>
                  <a
                    href="https://files.manuscdn.com/user_upload_by_module/session_file/310519663220350968/EsngRutfJwGXNlFv.pdf"
                    target="_blank"
                    rel="noreferrer"
                    className="emul-btn emul-btn-secondary"
                    style={{ textDecoration: "none", textAlign: "center", justifyContent: "center", fontSize: "12px" }}
                  >
                    Visualizar na CDN Rápida
                  </a>
                </div>
              </div>

              {/* MANUAL 2: CASA NOVA CORRETOR */}
              <div className="manual-abnt-card">
                <div>
                  <div className="manual-abnt-header">
                    <div className="manual-abnt-icon corretor">
                      <FileText size={24} />
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#005f7e",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Documento Técnico ABNT
                      </span>
                      <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#183e4c", margin: "2px 0 0 0" }}>
                        Manual do Usuário — Casa Nova Corretor
                      </h3>
                    </div>
                  </div>

                  <p style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.55, margin: "0 0 14px 0" }}>
                    Guia completo da solução móvel do corretor: showroom de lançamentos e terrenos em Tangará da Serra,
                    simulador Caixa MCMV SAC/Price, roleta ponderada de leads com alerta WhatsApp e roteirizador
                    turn-by-turn.
                  </p>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      marginBottom: "16px",
                      fontSize: "12px",
                      color: "#475569",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Padrão Gráfico:</span>
                      <strong style={{ color: "#183e4c" }}>ABNT NBR 10719 (A4)</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Extensão & Tamanho:</span>
                      <strong style={{ color: "#183e4c" }}>PDF · 3.9 MB</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Identidade Visual:</span>
                      <strong style={{ color: "#005f7e" }}>Logos Kytto & Casa Nova</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/MANUAL_USUARIO_CASA_NOVA_CORRETOR_ABNT.pdf"
                    download="MANUAL_USUARIO_CASA_NOVA_CORRETOR_ABNT.pdf"
                    className="btn-download-big corretor"
                    style={{ background: "#005f7e" }}
                  >
                    <Download size={16} />
                    Baixar Manual Corretor ABNT (PDF)
                  </a>
                  <a
                    href="https://files.manuscdn.com/user_upload_by_module/session_file/310519663220350968/QhQsDKBFAtZPMmcN.pdf"
                    target="_blank"
                    rel="noreferrer"
                    className="emul-btn emul-btn-secondary"
                    style={{ textDecoration: "none", textAlign: "center", justifyContent: "center", fontSize: "12px" }}
                  >
                    Visualizar na CDN Rápida
                  </a>
                </div>
              </div>

              {/* MANUAL 3: PUBLICACAO APPLE APP STORE */}
              <div className="manual-abnt-card">
                <div>
                  <div className="manual-abnt-header">
                    <div className="manual-abnt-icon" style={{ background: "#f1f5f9", color: "#0f172a" }}>
                      <Apple size={24} />
                    </div>
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#64748b",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Engenharia & Apple Review
                      </span>
                      <h3 style={{ fontSize: "17px", fontWeight: 700, color: "#183e4c", margin: "2px 0 0 0" }}>
                        Manual de Publicação Apple App Store
                      </h3>
                    </div>
                  </div>

                  <p style={{ fontSize: "12.5px", color: "#64748b", lineHeight: 1.55, margin: "0 0 14px 0" }}>
                    Registro técnico de auditoria e submissão na Apple Store: compilação no Xcode, validação dos pacotes
                    IPA, PrivacyInfo.xcprivacy (Maio/2024), metadados no App Store Connect e notas de revisão.
                  </p>

                  <div
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "10px 14px",
                      marginBottom: "16px",
                      fontSize: "12px",
                      color: "#475569",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Padrão Gráfico:</span>
                      <strong style={{ color: "#183e4c" }}>Relatório Técnico A4</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                      <span>Extensão & Tamanho:</span>
                      <strong style={{ color: "#183e4c" }}>PDF · 143 KB</strong>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Status Apple:</span>
                      <strong style={{ color: "#15803d" }}>Aguardando Revisão</strong>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <a
                    href="/downloads/Manual_Publicacao_Apple_App_Store_CasaNova.pdf"
                    download="Manual_Publicacao_Apple_App_Store_CasaNova.pdf"
                    className="btn-download-big"
                    style={{ background: "#183e4c" }}
                  >
                    <Download size={16} />
                    Baixar Manual Apple Store (PDF)
                  </a>
                  <a
                    href="/downloads/CasaNova_Projetos_Xcode_iOS.zip"
                    download="CasaNova_Projetos_Xcode_iOS.zip"
                    className="emul-btn emul-btn-secondary"
                    style={{ textDecoration: "none", textAlign: "center", justifyContent: "center", fontSize: "12px" }}
                  >
                    <Package size={14} /> Baixar Projetos Xcode (.zip)
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            ABA 3: CATÁLOGO OFICIAL DE TODOS OS PWAs PARA IPHONE / IOS
            =================================================================== */}
        {abaPrincipal === "pwas_iphone" && (
          <div style={{ marginTop: "16px" }}>
            {/* Banner Oficial Apple App Store */}
            <div className="emul-card" style={{ marginBottom: "18px", borderColor: "#bae6fd", background: "#f0f9ff" }}>
              <div className="emul-card-header">
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Apple size={22} color="#0080a9" />
                  <span className="emul-card-title" style={{ color: "#0080a9", fontSize: "17px", fontWeight: 700 }}>
                    Apple App Store · Ecossistema Oficial iOS & iPadOS
                  </span>
                </div>
                <span
                  style={{
                    fontSize: "12px",
                    color: "#15803d",
                    fontWeight: 700,
                    background: "#dcfce7",
                    padding: "4px 10px",
                    borderRadius: "12px",
                  }}
                >
                  iOS 16.0+ · iPhone, iPad & Mac (Apple Silicon)
                </span>
              </div>
              <p style={{ fontSize: "13px", color: "#334155", lineHeight: 1.6, margin: "8px 0 14px" }}>
                Aplicativos nativos completos da <strong>Casa Nova Imóveis</strong> para a plataforma Apple, com pacotes
                de distribuição instaláveis (<code>.ipa</code>), projetos Xcode completos (Swift 5 + WKWebView),
                manifesto de privacidade obrigatório (<code>PrivacyInfo.xcprivacy</code>), suporte a Face ID / Touch ID,
                câmera HD com hash SHA-256 e configuração pronta para submissão no <strong>App Store Connect</strong> e{" "}
                <strong>TestFlight</strong>.
              </p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <a
                  href="/downloads/MANUAL_USUARIO_CASA_NOVA_CLIENTE.pdf"
                  download="MANUAL_USUARIO_CASA_NOVA_CLIENTE.pdf"
                  className="emul-btn emul-btn-primary"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    padding: "8px 14px",
                    background: "#0080a9",
                    color: "#ffffff",
                  }}
                >
                  <Download size={15} />
                  Manual Casa Nova Cliente (PDF A4)
                </a>
                <a
                  href="/downloads/MANUAL_USUARIO_CASA_NOVA_CORRETOR.pdf"
                  download="MANUAL_USUARIO_CASA_NOVA_CORRETOR.pdf"
                  className="emul-btn emul-btn-primary"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    padding: "8px 14px",
                    background: "#005f7e",
                    color: "#ffffff",
                  }}
                >
                  <Download size={15} />
                  Manual Casa Nova Corretor (PDF A4)
                </a>
                <a
                  href="/downloads/Manual_Publicacao_Apple_App_Store_CasaNova.pdf"
                  download="Manual_Publicacao_Apple_App_Store_CasaNova.pdf"
                  className="emul-btn emul-btn-primary"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    padding: "8px 14px",
                  }}
                >
                  <Download size={15} />
                  Baixar Manual Oficial Apple App Store (PDF A4)
                </a>
                <a
                  href="/downloads/CasaNova_Projetos_Xcode_iOS.zip"
                  download="CasaNova_Projetos_Xcode_iOS.zip"
                  className="emul-btn emul-btn-secondary"
                  style={{
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    fontSize: "13px",
                    padding: "8px 14px",
                  }}
                >
                  <Package size={15} />
                  Baixar Projetos Xcode Completos (.zip)
                </a>
              </div>
            </div>

            {/* Grid dos 2 Aplicativos Nativos da Apple Store */}
            <div className="downloads-section-grid" style={{ marginBottom: "24px" }}>
              {/* APP 1: CASA NOVA CLIENTE */}
              <div className="apk-download-card">
                <div>
                  <div className="apk-card-top">
                    <div className="apk-app-icon cliente" style={{ background: "#0080a9" }}>
                      <Apple size={26} color="#ffffff" />
                    </div>
                    <div className="apk-qr-container">
                      <SvgQrCode value="https://casanova.kytto.com.br/downloads/CasaNovaCliente.ipa" size={88} />
                    </div>
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                    Casa Nova Cliente · Apple App Store
                  </h3>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#0080a9",
                      fontFamily: "monospace",
                      margin: "0 0 10px 0",
                      background: "#e0f2fe",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    br.com.kytto.casanova.cliente
                  </p>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                    Aplicativo oficial para iPhone e iPad: Autovistoria Digital com inteligência artificial, comparativo
                    Antes x Depois (Lei 8.245/91), assinatura touch com selo ICP-Brasil, 2ª via de boletos Pix e
                    atendimento com Casito IA.
                  </p>
                  <table className="apk-meta-table">
                    <tbody>
                      <tr>
                        <td className="key">Pacote iOS</td>
                        <td className="val">
                          <strong>CasaNovaCliente.ipa</strong> (Universal arm64)
                        </td>
                      </tr>
                      <tr>
                        <td className="key">Target & Versão</td>
                        <td className="val">iOS 16.0+ / iPadOS 16.0+ · v1.0.0 (Build 1)</td>
                      </tr>
                      <tr>
                        <td className="key">Hardware & Biometria</td>
                        <td className="val">Face ID, Touch ID, Câmera SHA-256 e GPS</td>
                      </tr>
                      <tr>
                        <td className="key">Privacidade Apple</td>
                        <td className="val">PrivacyInfo.xcprivacy homologado (Maio/2024)</td>
                      </tr>
                      <tr>
                        <td className="key">App Store Connect</td>
                        <td className="val">Pronto para TestFlight e Produção Mundial</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "14px" }}>
                  <a
                    href="/downloads/CasaNovaCliente.ipa"
                    download="CasaNovaCliente.ipa"
                    className="btn-download-big cliente"
                    style={{ textDecoration: "none", justifyContent: "center" }}
                  >
                    <Download size={16} />
                    Baixar Pacote Casa Nova Cliente (.ipa)
                  </a>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href="/cliente?aba=vistorias"
                      className="emul-btn emul-btn-secondary"
                      style={{ flex: 1, textDecoration: "none", textAlign: "center", fontSize: "12px" }}
                    >
                      Abrir no Safari (PWA)
                    </a>
                    <button
                      type="button"
                      className="emul-btn emul-btn-secondary"
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          "https://casanova.kytto.com.br/downloads/CasaNovaCliente.ipa",
                        );
                        mostrarToast("Link do pacote IPA do Cliente copiado!");
                      }}
                      style={{ fontSize: "12px" }}
                    >
                      Copiar Link IPA
                    </button>
                  </div>
                </div>
              </div>

              {/* APP 2: CASA NOVA CORRETOR */}
              <div className="apk-download-card">
                <div>
                  <div className="apk-card-top">
                    <div className="apk-app-icon corretor" style={{ background: "#005f7e" }}>
                      <Apple size={26} color="#ffffff" />
                    </div>
                    <div className="apk-qr-container">
                      <SvgQrCode value="https://casanova.kytto.com.br/downloads/CasaNovaCorretor.ipa" size={88} />
                    </div>
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                    Casa Nova Corretor · Apple App Store
                  </h3>
                  <p
                    style={{
                      fontSize: "12px",
                      color: "#005f7e",
                      fontFamily: "monospace",
                      margin: "0 0 10px 0",
                      background: "#e0f2fe",
                      padding: "2px 8px",
                      borderRadius: "6px",
                      display: "inline-block",
                    }}
                  >
                    br.com.kytto.casanova.corretor
                  </p>
                  <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>
                    Showroom imobiliário de alta definição em Tangará da Serra, simulador Caixa SAC/PRICE, motor de
                    regras de locação (seguro-fiança ou caução), roleta de leads em tempo real (Meta Ads / WAHA) e
                    controle de comissões.
                  </p>
                  <table className="apk-meta-table">
                    <tbody>
                      <tr>
                        <td className="key">Pacote iOS</td>
                        <td className="val">
                          <strong>CasaNovaCorretor.ipa</strong> (Universal arm64)
                        </td>
                      </tr>
                      <tr>
                        <td className="key">Target & Versão</td>
                        <td className="val">iOS 16.0+ / iPadOS 16.0+ · v1.0.0 (Build 1)</td>
                      </tr>
                      <tr>
                        <td className="key">Notificações</td>
                        <td className="val">APNs Push Leads (SLA em minutos)</td>
                      </tr>
                      <tr>
                        <td className="key">Privacidade Apple</td>
                        <td className="val">PrivacyInfo.xcprivacy homologado (Maio/2024)</td>
                      </tr>
                      <tr>
                        <td className="key">App Store Connect</td>
                        <td className="val">Pronto para TestFlight e Produção Mundial</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "14px" }}>
                  <a
                    href="/downloads/CasaNovaCorretor.ipa"
                    download="CasaNovaCorretor.ipa"
                    className="btn-download-big corretor"
                    style={{ textDecoration: "none", justifyContent: "center" }}
                  >
                    <Download size={16} />
                    Baixar Pacote Casa Nova Corretor (.ipa)
                  </a>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a
                      href="/plataforma/imoveis"
                      className="emul-btn emul-btn-secondary"
                      style={{ flex: 1, textDecoration: "none", textAlign: "center", fontSize: "12px" }}
                    >
                      Abrir no Safari (PWA)
                    </a>
                    <button
                      type="button"
                      className="emul-btn emul-btn-secondary"
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          "https://casanova.kytto.com.br/downloads/CasaNovaCorretor.ipa",
                        );
                        mostrarToast("Link do pacote IPA do Corretor copiado!");
                      }}
                      style={{ fontSize: "12px" }}
                    >
                      Copiar Link IPA
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Card com Metadados Fastlane e Auditoria Apple */}
            <div className="emul-card" style={{ marginBottom: "20px" }}>
              <div className="emul-card-header">
                <span className="emul-card-title" style={{ color: "#183e4c", fontSize: "15px" }}>
                  🛡️ Conformidade e Metadados para Submissão no App Store Connect
                </span>
                <span style={{ fontSize: "12px", color: "#0080a9", fontWeight: 600 }}>
                  Fastlane Match / Gym / Deliver Integrados
                </span>
              </div>
              <div className="emul-grid-3" style={{ marginTop: "10px" }}>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#183e4c", fontSize: "13px" }}>Screenshots Homologados</strong>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                    Imagens promocionais de alta resolução para iPhone 16 Pro Max 6.9" (1290x2796) e iPad Pro 13"
                    (2048x2732) salvas em <code>fastlane/screenshots/</code>.
                  </p>
                </div>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#183e4c", fontSize: "13px" }}>Notas para Equipe da Apple</strong>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                    Usuários e senhas de demonstração homologados para inquilino e corretor registrados em{" "}
                    <code>fastlane/review_information/notes.txt</code>.
                  </p>
                </div>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#183e4c", fontSize: "13px" }}>TestFlight Pré-Lançamento</strong>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0" }}>
                    Permite distribuição imediata para até 100 membros da equipe interna e até 10.000 corretores
                    externos antes da publicação final.
                  </p>
                </div>
              </div>
            </div>

            {/* Alternativa PWA Safari (Sem App Store) */}
            <div className="emul-card" style={{ marginBottom: "18px", borderColor: "#e2e8f0", background: "#ffffff" }}>
              <div className="emul-card-header">
                <span className="emul-card-title" style={{ color: "#0080a9", fontSize: "15px" }}>
                  📱 Alternativa Web Clip: Instalação Rápida via Safari (Sem App Store)
                </span>
                <span style={{ fontSize: "12px", color: "#15803d", fontWeight: 700 }}>
                  Acesso Instantâneo via Web App
                </span>
              </div>
              <p style={{ fontSize: "13px", color: "#334155", lineHeight: 1.6, margin: "8px 0 12px" }}>
                Caso prefira instalar diretamente no iPhone sem passar pelo App Store Connect, todos os aplicativos
                possuem manifesto PWA nativo:
              </p>
              <div className="emul-grid-3">
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#0080a9", fontSize: "13px" }}>Passo 1 · Abrir no Safari</strong>
                  <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0" }}>
                    Toque em qualquer um dos links diretos abaixo usando o navegador <strong>Safari</strong> no seu
                    iPhone ou iPad.
                  </p>
                </div>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#005f7e", fontSize: "13px" }}>Passo 2 · Botão Compartilhar</strong>
                  <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0" }}>
                    Toque no ícone <strong>Compartilhar</strong> (quadrado com seta para cima na barra inferior do
                    Safari).
                  </p>
                </div>
                <div
                  style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}
                >
                  <strong style={{ color: "#15803d", fontSize: "13px" }}>Passo 3 · Adicionar à Tela de Início</strong>
                  <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0" }}>
                    Escolha <strong>“Adicionar à Tela de Início”</strong> e confirme em <strong>Adicionar</strong>. O
                    app abrirá em tela cheia!
                  </p>
                </div>
              </div>
            </div>

            {/* Grid dos PWAs */}
            <div className="downloads-section-grid">
              {CATALOGO_PWAS_IPHONE.map((pwa) => {
                const urlCompleta = `https://casanova.kytto.com.br${pwa.urlRelativa}`;
                const atalhoCompleto = `https://casanova.kytto.com.br${pwa.atalhoCurto}`;
                return (
                  <div key={pwa.urlRelativa} className="apk-download-card">
                    <div>
                      <div className="apk-card-top">
                        <div className="apk-app-icon corretor" style={{ background: pwa.cor }}>
                          <ClipboardCheck size={24} />
                        </div>
                        <div className="apk-qr-container">
                          <SvgQrCode value={urlCompleta} size={88} />
                        </div>
                      </div>
                      <h3 style={{ fontSize: "18px", fontWeight: 700, color: "#183e4c", margin: "0 0 4px 0" }}>
                        {pwa.nome}
                      </h3>
                      <p
                        style={{
                          fontSize: "12px",
                          color: "#0080a9",
                          fontFamily: "monospace",
                          margin: "0 0 10px 0",
                          background: "#e0f2fe",
                          padding: "2px 8px",
                          borderRadius: "6px",
                          display: "inline-block",
                        }}
                      >
                        {urlCompleta}
                      </p>
                      <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.55 }}>{pwa.subtitulo}</p>
                      <table className="apk-meta-table">
                        <tbody>
                          <tr>
                            <td className="key">Link Direto</td>
                            <td className="val">{urlCompleta}</td>
                          </tr>
                          <tr>
                            <td className="key">Atalho Curto</td>
                            <td className="val">{atalhoCompleto}</td>
                          </tr>
                          <tr>
                            <td className="key">Manifesto iOS</td>
                            <td className="val">{pwa.manifesto}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <a
                        href={pwa.urlRelativa}
                        className="btn-download-big corretor"
                        style={{ flex: 1, textDecoration: "none", justifyContent: "center" }}
                      >
                        🍏 Abrir PWA no iPhone
                      </a>
                      <button
                        type="button"
                        className="emul-btn emul-btn-secondary"
                        onClick={() => {
                          void navigator.clipboard?.writeText(urlCompleta);
                          mostrarToast(`Link copiado: ${urlCompleta}`);
                        }}
                      >
                        Copiar Link
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {abaPrincipal === "arquitetura" && (
          <div className="emul-grid-3" style={{ marginTop: "16px" }}>
            <div className="emul-card">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#0080a9", marginBottom: "8px" }}>
                <Sparkles size={18} color="#0080a9" />
                <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#183e4c", margin: 0 }}>
                  Cérebro Casito IA Embarcado
                </h3>
              </div>
              <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, margin: 0 }}>
                Ambos os aplicativos contam com motor neural embarcado que opera mesmo sem cobertura de rede, redigindo
                laudos ABNT para o técnico e aplicando as diretrizes de Seguro-Fiança e 3 meses de caução para o
                corretor.
              </p>
            </div>

            <div className="emul-card">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#15803d", marginBottom: "8px" }}>
                <UserCheck size={18} color="#15803d" />
                <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#183e4c", margin: 0 }}>
                  Operação Contínua Transparente
                </h3>
              </div>
              <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, margin: 0 }}>
                Todas as criações de OS, checklists, fotos periciais, assinaturas S-Pen e simulações são persistidas
                instantaneamente no dispositivo e sincronizadas por eventos internos sem poluir a tela com alertas.
              </p>
            </div>

            <div className="emul-card">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#005f7e", marginBottom: "8px" }}>
                <Tv size={18} color="#005f7e" />
                <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#183e4c", margin: 0 }}>
                  Samsung DeX, S-Pen & Leitura Limpa
                </h3>
              </div>
              <p style={{ fontSize: "13px", color: "#475569", lineHeight: 1.6, margin: 0 }}>
                Interface minimalista com foco tipográfico para leitura ágil tanto em iPhone e celulares quanto em
                tablets Samsung Galaxy Tab S/A e monitores 4K via Samsung DeX.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
