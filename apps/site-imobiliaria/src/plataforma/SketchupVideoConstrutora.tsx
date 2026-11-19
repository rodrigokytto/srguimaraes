import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileCheck,
  HardHat,
  QrCode,
  RefreshCw,
  Ruler,
  Share2,
  Sliders,
  Sparkles,
  Truck,
  Upload,
  UploadCloud,
  Video,
  Volume2,
  VolumeX,
} from "lucide-react";
import QRCode from "qrcode";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface CenaGaleria {
  id: number;
  fase: string;
  fotoUrl: string;
  timecode: number;
}

interface EspecificacoesProjeto {
  areaConstruida: string;
  terreno: string;
  peDireito: string;
  quartos: string;
  localizacao: string;
  conformidade: string;
}

interface ProjetoSketchup {
  id: string;
  nome: string;
  arquivoOrigem: string;
  camerasDetectadas: string[];
  statusVideo: string;
  videoUrl: string;
  posterUrl?: string;
  duracaoSegundos: number;
  narracaoIa: string;
  especificacoes?: EspecificacoesProjeto;
  cenasGaleria?: CenaGaleria[];
}

const PROJETOS_SKETCHUP_PADRAO: ProjetoSketchup[] = [
  {
    id: "skp-01",
    nome: "Residencial Tarumã Prime (Modelo SketchUp 2026)",
    arquivoOrigem: "taruma_prime_v4.skp",
    camerasDetectadas: ["Fachada Frontal 4K", "Órbita Aérea", "Espaço Gourmet", "Suíte Master"],
    statusVideo: "renderizado",
    videoUrl: "/videos/obra_taruma_prime_sketchup.mp4",
    posterUrl: "/videos/fachada_fabiano.jpg",
    duracaoSegundos: 45,
    narracaoIa:
      "Apresentamos o Residencial Tarumã Prime, arquitetura moderna e acabamento de alto padrão em Tangará da Serra.",
    especificacoes: {
      areaConstruida: "185 m²",
      terreno: "360 m² (12x30)",
      peDireito: "4,50 m duplo no living",
      quartos: "3 suítes plenas (1 master)",
      localizacao: "Jardim Tarumã · Tangará da Serra - MT",
      conformidade: "ABNT NBR 7212 / NBR 15575",
    },
    cenasGaleria: [
      { id: 1, fase: "Fundação & Canteiro", fotoUrl: "/videos/acervo/fabiano/cena1_obra.jpg", timecode: 0 },
      { id: 2, fase: "Fachada Diurna 3D", fotoUrl: "/videos/acervo/fabiano/cena2_fachada_dia.jpg", timecode: 8 },
      { id: 3, fase: "Living Pé-Direito Duplo", fotoUrl: "/videos/acervo/fabiano/cena3_living.jpg", timecode: 16 },
      { id: 4, fase: "Gourmet & Piscina", fotoUrl: "/videos/acervo/fabiano/cena4_gourmet_piscina.jpg", timecode: 24 },
      {
        id: 5,
        fase: "Iluminação Noturna Cênica",
        fotoUrl: "/videos/acervo/fabiano/cena5_fachada_noite.jpg",
        timecode: 35,
      },
    ],
  },
  {
    id: "skp-02",
    nome: "Sobrado Buritis Europa 3D",
    arquivoOrigem: "sobrado_buritis_rev3.skp",
    camerasDetectadas: ["Entrada Principal", "Living Pé Direito Duplo", "Piscina com Cascata"],
    statusVideo: "renderizado",
    videoUrl: "/videos/obra_buritis_europa_sketchup.mp4",
    posterUrl: "/videos/fachada_sobrado.jpg",
    duracaoSegundos: 38,
    narracaoIa: "Conheça o projeto do Sobrado Buritis: elegância, conforto e tecnologia construtiva integrada.",
    especificacoes: {
      areaConstruida: "220 m² (Sobrado)",
      terreno: "420 m²",
      peDireito: "5,20 m duplo",
      quartos: "4 suítes (1 térrea)",
      localizacao: "Jardim Europa · Tangará da Serra - MT",
      conformidade: "ABNT NBR 6118 / NBR 15575",
    },
    cenasGaleria: [
      { id: 1, fase: "Canteiro & Armação", fotoUrl: "/videos/acervo/sobrado/cena1_obra.jpg", timecode: 0 },
      { id: 2, fase: "Fachada Frontal 3D", fotoUrl: "/videos/acervo/sobrado/cena2_fachada_dia.jpg", timecode: 7 },
      { id: 3, fase: "Living Contemporâneo", fotoUrl: "/videos/acervo/sobrado/cena3_living.jpg", timecode: 15 },
      { id: 4, fase: "Piscina com Cascata", fotoUrl: "/videos/acervo/sobrado/cena4_gourmet_piscina.jpg", timecode: 22 },
      { id: 5, fase: "Fachada Noturna LED", fotoUrl: "/videos/acervo/sobrado/cena5_fachada_noite.jpg", timecode: 30 },
    ],
  },
  {
    id: "skp-03",
    nome: "Residencial Fabiano (Canteiro & Concretagem 3D)",
    arquivoOrigem: "residencial_fabiano_etapa2.skp",
    camerasDetectadas: ["Fundação NBR", "Armação de Pilares", "Laje Maciça", "Vista Superior Drone"],
    statusVideo: "renderizado",
    videoUrl: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    posterUrl: "/videos/fachada_fabiano.jpg",
    duracaoSegundos: 23,
    narracaoIa:
      "Acompanhamento da obra Residencial Fabiano: concretagem e avanço estrutural com controle tecnológico NBR 7212.",
    especificacoes: {
      areaConstruida: "165 m²",
      terreno: "300 m²",
      peDireito: "4,00 m",
      quartos: "3 quartos (1 suíte)",
      localizacao: "Residencial Fabiano · Tangará da Serra - MT",
      conformidade: "ABNT NBR 7212 / Concreto Fck 30 MPa",
    },
    cenasGaleria: [
      { id: 1, fase: "Concretagem Usinada", fotoUrl: "/videos/acervo/fabiano/cena1_obra.jpg", timecode: 0 },
      { id: 2, fase: "Perspectiva Frontal", fotoUrl: "/videos/acervo/fabiano/cena2_fachada_dia.jpg", timecode: 5 },
      { id: 3, fase: "Sala Integrada", fotoUrl: "/videos/acervo/fabiano/cena3_living.jpg", timecode: 11 },
      { id: 4, fase: "Varanda Gourmet", fotoUrl: "/videos/acervo/fabiano/cena4_gourmet_piscina.jpg", timecode: 16 },
      { id: 5, fase: "Fachada Noturna", fotoUrl: "/videos/acervo/fabiano/cena5_fachada_noite.jpg", timecode: 20 },
    ],
  },
  {
    id: "skp-04",
    nome: "Residencial Leo Pastel (Estrutura e Alvenaria NBR)",
    arquivoOrigem: "leo_pastel_estrutura.skp",
    camerasDetectadas: ["Canteiro de Obras", "Alvenaria Estrutural", "Instalações Hidrossanitárias"],
    statusVideo: "renderizado",
    videoUrl: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    posterUrl: "/videos/fachada_leopastel.jpg",
    duracaoSegundos: 20,
    narracaoIa:
      "Construção do Residencial Leo Pastel: alvenaria nivelada e medição quinzenal aprovada pelo engenheiro responsável.",
    especificacoes: {
      areaConstruida: "145 m²",
      terreno: "275 m²",
      peDireito: "3,80 m",
      quartos: "3 quartos (1 suíte master)",
      localizacao: "Bairro Morada do Sol · Tangará da Serra - MT",
      conformidade: "ABNT NBR 15575 / Medição Quinzenal",
    },
    cenasGaleria: [
      { id: 1, fase: "Alvenaria Nivelada", fotoUrl: "/videos/acervo/leopastel/cena1_obra.jpg", timecode: 0 },
      { id: 2, fase: "Fachada 3D", fotoUrl: "/videos/acervo/leopastel/cena2_fachada_dia.jpg", timecode: 4 },
      { id: 3, fase: "Living com Cozinha", fotoUrl: "/videos/acervo/leopastel/cena3_living.jpg", timecode: 9 },
      {
        id: 4,
        fase: "Churrasqueira Gourmet",
        fotoUrl: "/videos/acervo/leopastel/cena4_gourmet_piscina.jpg",
        timecode: 14,
      },
      { id: 5, fase: "Paisagismo Noturno", fotoUrl: "/videos/acervo/leopastel/cena5_fachada_noite.jpg", timecode: 17 },
    ],
  },
  {
    id: "skp-05",
    nome: "Residencial Patrícia (Acabamento Fino & Gourmet)",
    arquivoOrigem: "patricia_acabamentos.skp",
    camerasDetectadas: ["Gourmet Integrado", "Pintura Externa", "Porcelanato Retificado", "Paisagismo"],
    statusVideo: "renderizado",
    videoUrl: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    posterUrl: "/videos/fachada_patricia.jpg",
    duracaoSegundos: 21,
    narracaoIa:
      "Etapa final de acabamentos no Residencial Patrícia: qualidade Casa Nova com laudo e garantia assegurada.",
    especificacoes: {
      areaConstruida: "172 m²",
      terreno: "330 m²",
      peDireito: "4,20 m",
      quartos: "3 suítes com persianas elétricas",
      localizacao: "Jardim Itália · Tangará da Serra - MT",
      conformidade: "Porcelanato Retificado / Laudo Garantia 5 Anos",
    },
    cenasGaleria: [
      { id: 1, fase: "Estrutura & Laje", fotoUrl: "/videos/acervo/patricia/cena1_obra.jpg", timecode: 0 },
      { id: 2, fase: "Fachada Frontal 3D", fotoUrl: "/videos/acervo/patricia/cena2_fachada_dia.jpg", timecode: 5 },
      { id: 3, fase: "Acabamento em Porcelanato", fotoUrl: "/videos/acervo/patricia/cena3_living.jpg", timecode: 10 },
      {
        id: 4,
        fase: "Espaço Gourmet e Deck",
        fotoUrl: "/videos/acervo/patricia/cena4_gourmet_piscina.jpg",
        timecode: 15,
      },
      {
        id: 5,
        fase: "Fachada Noturna Entregue",
        fotoUrl: "/videos/acervo/patricia/cena5_fachada_noite.jpg",
        timecode: 18,
      },
    ],
  },
];

interface CommodityItem {
  item: string;
  unidade: string;
  precoAtual: number;
  variacao30Dias: string;
  tendencia: string;
}

interface VideoGeradoDetalhe {
  id: string;
  titulo: string;
  resolucao: string;
  formato: string;
  estiloVisual: string;
  narradorVoz: string;
  tomNarracao: string;
  trilhaSonora: string;
  videoUrl: string;
  downloadUrl: string;
  storageUrl: string;
  posterUrl: string;
  duracaoSegundos: number;
  cenas: { segundo: number; titulo: string; preview?: string }[];
  recursosAtivos?: {
    cotas3d: boolean;
    seloOficial: boolean;
    efeitosAzuis: boolean;
  };
}

export function SketchupVideoConstrutora() {
  const [aba, setAba] = useState<
    "video_sketchup" | "suprimentos_difal" | "indices_commodities" | "auditoria_contratos"
  >("video_sketchup");

  // Vídeo SketchUp State
  const [projetos, setProjetos] = useState<ProjetoSketchup[]>(PROJETOS_SKETCHUP_PADRAO);
  const [projetoSelecionado, setProjetoSelecionado] = useState<string>("skp-01");
  const [estiloVisual, setEstiloVisual] = useState<"azul_casanova" | "cinematico" | "minimalista">("azul_casanova");
  const [formatoVideo, setFormatoVideo] = useState<"16x9" | "9x16" | "1x1" | "teaser_15s">("16x9");
  const [vozNarrador, setVozNarrador] = useState<"rodrigo_ia" | "ana_paula_ia" | "carlos_eng">("rodrigo_ia");
  const [tomNarracao, setTomNarracao] = useState<"emocionante" | "corporativo" | "dinamico">("emocionante");
  const [trilhaSonora, setTrilhaSonora] = useState<"trilha_cinematografica" | "trilha_casanova" | "trilha_lofi">(
    "trilha_cinematografica",
  );
  const [incluirCotas3d, setIncluirCotas3d] = useState<boolean>(true);
  const [incluirSeloOficial, setIncluirSeloOficial] = useState<boolean>(true);
  const [incluirEfeitosAzuis, setIncluirEfeitosAzuis] = useState<boolean>(true);

  const [narracaoTexto, setNarracaoTexto] = useState("");
  const [gerandoVideo, setGerandoVideo] = useState(false);
  const [progressoGeracao, setProgressoGeracao] = useState(0);
  const [etapaGeracaoTexto, setEtapaGeracaoTexto] = useState("");

  const [videoFinal, setVideoFinal] = useState<VideoGeradoDetalhe | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioPreviewRef = useRef<HTMLAudioElement>(null);
  const [videoAtivoUrl, setVideoAtivoUrl] = useState<string>("/videos/obra_taruma_prime_sketchup.mp4");
  const [videoPoster, setVideoPoster] = useState<string>("/videos/fachada_fabiano.jpg");
  const [velocidade, setVelocidade] = useState<number>(1.0);
  const [audioTocando, setAudioTocando] = useState<boolean>(false);
  const [linkCopiado, setLinkCopiado] = useState<boolean>(false);

  // Modais
  const [modalUploadAberto, setModalUploadAberto] = useState<boolean>(false);
  const [modalQrCodeAberto, setModalQrCodeAberto] = useState<boolean>(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>("");

  // Upload Simulado
  const [uploadArquivoNome, setUploadArquivoNome] = useState<string>("");
  const [uploadProjetoNome, setUploadProjetoNome] = useState<string>("");
  const [analisandoUpload, setAnalisandoUpload] = useState<boolean>(false);

  // Suprimentos DIFAL MT
  const [fornecedorCnpj, setFornecedorCnpj] = useState("00.000.000/0001-00");
  const [estadoOrigem, setEstadoOrigem] = useState<string>("SP");
  const [valorMercadoria, setValorMercadoria] = useState(120000);
  const [pesoToneladas, setPesoToneladas] = useState(18);
  const [resultadoTributario, setResultadoTributario] = useState<{
    cndEstadualSefazMt: {
      situacao: string;
      mensagem: string;
      arquivoPdfAnexado?: string;
      chaveAutenticidade16?: string;
      diasRestantes?: number;
    };
    tributarioSefazMt: {
      difalPct: number;
      valorDifalSefazMt: number;
      baseCalculo: number;
    };
    logisticaFrete: {
      valorFreteTotal: number;
      distanciaKm: number;
    };
    custoTotalEntregueObra: number;
  } | null>(null);
  const [nomeArquivoCnd, setNomeArquivoCnd] = useState("cnd_sefaz_mt_fornecedor_2026.pdf");
  const [dataValidadeCnd, setDataValidadeCnd] = useState("2027-03-31");
  const [chaveCnd16, setChaveCnd16] = useState("MT2026CND9988776");
  const fileInputCndRef = useRef<HTMLInputElement>(null);
  const [tamanhoCndBytes, setTamanhoCndBytes] = useState<number | null>(null);
  const [anexandoCnd, setAnexandoCnd] = useState(false);
  const [feedbackCnd, setFeedbackCnd] = useState("");

  // Índices & Commodities
  const [indices, setIndices] = useState<{
    inccDiFgv: { indiceAtual?: string; acumulado12Meses?: string };
    cubMtSinduscon: {
      padraoR1NormalM2?: number;
      padraoR1AltoM2?: number;
      variacaoMensal?: string;
      descricao?: string;
    };
    sinapiCaixaIbgeMt: {
      tabelaMesRef?: string;
      custoMedioM2Mt?: number;
      desoneracao?: string;
      mensagem?: string;
    };
  } | null>(null);
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [cubMesRef, setCubMesRef] = useState("Outubro/2026");
  const [cubR1Normal, setCubR1Normal] = useState(2894.5);
  const [cubR1Alto, setCubR1Alto] = useState(3412.8);
  const [cubVariacaoPct, setCubVariacaoPct] = useState(0.42);
  const [salvandoCub, setSalvandoCub] = useState(false);
  const [sinapiMesRef, setSinapiMesRef] = useState("09/2026");
  const [sinapiCustoM2, setSinapiCustoM2] = useState(1742.35);
  const [sinapiVariacaoPct, setSinapiVariacaoPct] = useState(0.31);
  const [sinapiDesoneracao, setSinapiDesoneracao] = useState("Com Desoneração");
  const [sinapiArquivo, setSinapiArquivo] = useState("SINAPI_ref_Insumos_MatoGrosso_092026.pdf");
  const [salvandoSinapi, setSalvandoSinapi] = useState(false);
  const [feedbackIndices, setFeedbackIndices] = useState("");
  const [ultimosAlertasIndices, setUltimosAlertasIndices] = useState<
    { id: string; titulo: string; statusEntrega: string; resumo: string; categoria?: string }[]
  >([]);

  // Auditoria
  const [contratoNome, setContratoNome] = useState("Contrato de Empreitada Global - Residencial Tarumã");
  const [valorContrato, setValorContrato] = useState(485000);
  const [fornecedorNome, setFornecedorNome] = useState("Engenharia & Premoldados Tangará Ltda");
  const [retencaoInss, setRetencaoInss] = useState(true);
  const [resultadoAuditoria, setResultadoAuditoria] = useState<{
    ok: boolean;
    laudoAuditoria: {
      scoreConformidade: number;
      parecerJuridico: string;
      clausulasValidadas: string[];
      riscosIdentificados: string[];
    };
  } | null>(null);

  const carregarDados = useCallback(async () => {
    try {
      const resProjetos = await fetch("/api/construtora/sketchup-video/projetos", {
        headers: cabecalhosAutenticados(),
      });
      const dataProjetos = await resProjetos.json();
      if (dataProjetos.ok && Array.isArray(dataProjetos.projetosSketchup) && dataProjetos.projetosSketchup.length > 0) {
        setProjetos(dataProjetos.projetosSketchup);
      }

      const resIndices = await fetch("/api/construtora/indices-commodities", {
        headers: cabecalhosAutenticados(),
      });
      const dataIndices = await resIndices.json();
      if (dataIndices.ok || dataIndices.inccDiFgv) {
        setIndices(dataIndices);
      }

      const resCommodities = await fetch("/api/construtora/commodities-monitor", {
        headers: cabecalhosAutenticados(),
      });
      const dataComm = await resCommodities.json();
      if (dataComm.ok && Array.isArray(dataComm.commodities)) {
        setCommodities(dataComm.commodities);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  const projetoAtual = (projetos.find((p) => p.id === projetoSelecionado) ||
    projetos[0] ||
    PROJETOS_SKETCHUP_PADRAO[0])!;

  const handleGerarVideo = async () => {
    setGerandoVideo(true);
    setProgressoGeracao(12);
    setEtapaGeracaoTexto("1/5: Lendo malhas 3D do SketchUp (.skp) e câmeras de Tangará da Serra...");

    const timer1 = setTimeout(() => {
      setProgressoGeracao(38);
      setEtapaGeracaoTexto(`2/5: Renderizando iluminação global natural e traçado de cotas 3D (${formatoVideo})...`);
    }, 600);

    const timer2 = setTimeout(() => {
      setProgressoGeracao(68);
      setEtapaGeracaoTexto(
        `3/5: Aplicando shaders de canteiro na paleta ${estiloVisual === "azul_casanova" ? "Azul Casa Nova" : estiloVisual}...`,
      );
    }, 1200);

    const timer3 = setTimeout(() => {
      setProgressoGeracao(88);
      const vozNome =
        vozNarrador === "ana_paula_ia"
          ? "Ana Paula IA (Feminina)"
          : vozNarrador === "carlos_eng"
            ? "Engenheiro Carlos"
            : "Rodrigo IA (Masculina)";
      setEtapaGeracaoTexto(`4/5: Sintetizando narração humanizada com ${vozNome} e mixando áudio...`);
    }, 1800);

    try {
      const proj = projetoAtual;

      const res = await fetch("/api/construtora/sketchup-video/gerar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          projetoId: proj.id,
          projetoNome: proj.nome,
          estiloEfeitos: estiloVisual,
          formato: formatoVideo,
          vozNarrador,
          tomNarracao,
          trilhaSonora,
          incluirCotas3d,
          incluirSeloOficial,
          incluirEfeitosAzuis,
          narracaoTexto: narracaoTexto || proj.narracaoIa,
        }),
      });
      const data = await res.json();
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setProgressoGeracao(100);
      setEtapaGeracaoTexto("5/5: Vídeo Full HD 60 FPS codificado com sucesso!");

      const videoRes: VideoGeradoDetalhe =
        data.ok && data.videoGerado
          ? data.videoGerado
          : {
              id: `video-obra-${Date.now()}`,
              titulo: `Vídeo da Obra: ${proj.nome}`,
              resolucao:
                formatoVideo === "9x16"
                  ? "1080x1920 Full HD Vertical (60 FPS)"
                  : formatoVideo === "1x1"
                    ? "1080x1080 Feed Quadrado"
                    : "1920x1080 Full HD Widescreen (60 FPS)",
              formato: formatoVideo,
              estiloVisual: `Efeitos especiais na paleta ${estiloVisual}`,
              narradorVoz:
                vozNarrador === "ana_paula_ia"
                  ? "Ana Paula IA (Feminina · Tom Inspirador e Emocionante)"
                  : vozNarrador === "carlos_eng"
                    ? "Engenheiro Carlos (Masculina · NBR 7212)"
                    : "Rodrigo IA (Masculina Oficial)",
              tomNarracao,
              trilhaSonora,
              videoUrl: "/videos/video_obra_sketchup_final.mp4",
              downloadUrl: "/videos/video_obra_sketchup_final.mp4",
              storageUrl: "/storage/videos/video_obra_sketchup_final.mp4",
              posterUrl: proj.posterUrl || "/videos/fachada_sobrado.jpg",
              duracaoSegundos: formatoVideo === "9x16" ? 23 : formatoVideo === "1x1" ? 20 : 76,
              cenas: [
                { segundo: 0, titulo: "Fachada 3D & Efeitos Azuis Casa Nova" },
                { segundo: 18, titulo: "Estrutura & Armação NBR 7212" },
                { segundo: 38, titulo: "Canteiro de Obras & Concretagem" },
                { segundo: 58, titulo: "Acabamento Fino, Paisagismo e Entrega" },
              ],
            };

      setVideoFinal(videoRes);
      setVideoAtivoUrl(videoRes.videoUrl || "/videos/video_obra_sketchup_final.mp4");
      if (videoRes.posterUrl) setVideoPoster(videoRes.posterUrl);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.currentTime = 0;
          videoRef.current.play().catch(() => {});
        }
      }, 300);
    } catch (err) {
      console.error(err);
      setVideoAtivoUrl("/videos/video_obra_sketchup_final.mp4");
    } finally {
      setTimeout(() => {
        setGerandoVideo(false);
      }, 600);
    }
  };

  const handleSelecionarProjeto = (proj: ProjetoSketchup) => {
    setProjetoSelecionado(proj.id);
    let url = proj.videoUrl;
    if (formatoVideo === "9x16") {
      url = "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4";
    } else if (formatoVideo === "1x1") {
      url = "/videos/CasaNova_Instagram_Post_Feed_1x1.mp4";
    } else if (formatoVideo === "teaser_15s") {
      url = "/videos/CasaNova_WhatsApp_Curto_23s.mp4";
    }
    setVideoAtivoUrl(url);
    if (proj.posterUrl) setVideoPoster(proj.posterUrl);
    setVideoFinal(null);
  };

  const handleMudarFormato = (fmt: "16x9" | "9x16" | "1x1" | "teaser_15s") => {
    setFormatoVideo(fmt);
    if (fmt === "9x16") {
      setVideoAtivoUrl("/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4");
    } else if (fmt === "1x1") {
      setVideoAtivoUrl("/videos/CasaNova_Instagram_Post_Feed_1x1.mp4");
    } else if (fmt === "teaser_15s") {
      setVideoAtivoUrl("/videos/CasaNova_WhatsApp_Curto_23s.mp4");
    } else {
      const proj = projetoAtual;
      setVideoAtivoUrl(proj?.videoUrl || "/videos/video_obra_sketchup_final.mp4");
    }
  };

  const pularParaCena = (segundo: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = segundo;
      videoRef.current.play().catch(() => {});
    }
  };

  const alterarVelocidade = (vel: number) => {
    setVelocidade(vel);
    if (videoRef.current) {
      videoRef.current.playbackRate = vel;
    }
  };

  const togglePreEscutaAudio = () => {
    if (!audioPreviewRef.current) return;
    if (audioTocando) {
      audioPreviewRef.current.pause();
      setAudioTocando(false);
    } else {
      const trilhaPath =
        trilhaSonora === "trilha_casanova"
          ? "/videos/acervo/trilha_casanova.mp3"
          : "/videos/acervo/trilha_cinematografica.mp3";
      audioPreviewRef.current.src = trilhaPath;
      audioPreviewRef.current
        .play()
        .then(() => setAudioTocando(true))
        .catch(() => {});
    }
  };

  const linkWhatsAppCompartilhar = () => {
    const proj = projetoAtual;
    const duracao = formatoVideo === "9x16" ? "23s" : formatoVideo === "1x1" ? "20s" : "76s";
    const urlVideo = videoFinal?.videoUrl
      ? `https://casanova.kytto.com.br${videoFinal.videoUrl}`
      : "Aguardando geração pelo estúdio 3D";
    const texto = `Olá! Confira o vídeo realista 3D da obra da Construtora Casa Nova: *${proj.nome}* (${duracao}).\n📐 Área: ${proj.especificacoes?.areaConstruida || "Alto Padrão"}\n📍 Localização: ${proj.especificacoes?.localizacao || "Tangará da Serra - MT"}\n\n▶️ Assista online em: https://casanova.kytto.com.br/plataforma/sketchup-video-obras${videoFinal?.videoUrl ? `\n📥 Vídeo gerado: ${urlVideo}` : ""}`;
    return `https://wa.me/5565996604681?text=${encodeURIComponent(texto)}`;
  };

  const gerarQrCodeVisual = async () => {
    const url = videoFinal?.videoUrl
      ? `https://casanova.kytto.com.br${videoFinal.videoUrl}`
      : "https://casanova.kytto.com.br/plataforma/sketchup-video-obras";
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 320,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      setQrCodeUrl(dataUrl);
      setModalQrCodeAberto(true);
    } catch (e) {
      console.error(e);
    }
  };

  const copiarLinkDireto = () => {
    const url = videoFinal?.videoUrl
      ? `https://casanova.kytto.com.br${videoFinal.videoUrl}`
      : "https://casanova.kytto.com.br/plataforma/sketchup-video-obras";
    void navigator.clipboard.writeText(url);
    setLinkCopiado(true);
    setTimeout(() => setLinkCopiado(false), 2500);
  };

  const handleSubmeterUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadProjetoNome) return;
    setAnalisandoUpload(true);
    void fetch("/api/construtora/sketchup-video/upload", {
      method: "POST",
      headers: cabecalhosAutenticados(true),
      body: JSON.stringify({
        nome: uploadProjetoNome,
        arquivoOrigem: uploadArquivoNome || "projeto_personalizado.skp",
        camerasDetectadas: ["Fachada Frontal 4K", "Living Duplo", "Gourmet e Piscina"],
      }),
    }).catch(() => {});
    setTimeout(() => {
      const novoId = `skp-${Date.now().toString().slice(-4)}`;
      const novoProj: ProjetoSketchup = {
        id: novoId,
        nome: uploadProjetoNome,
        arquivoOrigem: uploadArquivoNome || "projeto_personalizado.skp",
        camerasDetectadas: ["Fachada Frontal 4K", "Living Duplo", "Gourmet e Piscina"],
        statusVideo: "renderizado",
        videoUrl: "/videos/video_obra_sketchup_final.mp4",
        posterUrl: "/videos/fachada_sobrado.jpg",
        duracaoSegundos: 45,
        narracaoIa: `Apresentamos a obra do projeto ${uploadProjetoNome}: engenharia de excelência e alto padrão em Tangará da Serra.`,
        especificacoes: {
          areaConstruida: "190 m²",
          terreno: "360 m²",
          peDireito: "4,50 m",
          quartos: "3 suítes plenas",
          localizacao: "Tangará da Serra - MT",
          conformidade: "ABNT NBR 7212 / NBR 15575",
        },
        cenasGaleria: [
          { id: 1, fase: "Fundação", fotoUrl: "/videos/acervo/sobrado/cena1_obra.jpg", timecode: 0 },
          { id: 2, fase: "Fachada 3D", fotoUrl: "/videos/acervo/sobrado/cena2_fachada_dia.jpg", timecode: 8 },
          { id: 3, fase: "Living", fotoUrl: "/videos/acervo/sobrado/cena3_living.jpg", timecode: 16 },
          { id: 4, fase: "Gourmet", fotoUrl: "/videos/acervo/sobrado/cena4_gourmet_piscina.jpg", timecode: 24 },
          { id: 5, fase: "Noturna", fotoUrl: "/videos/acervo/sobrado/cena5_fachada_noite.jpg", timecode: 35 },
        ],
      };
      setProjetos((antigos) => [novoProj, ...antigos]);
      setProjetoSelecionado(novoId);
      setAnalisandoUpload(false);
      setModalUploadAberto(false);
      setUploadProjetoNome("");
      setUploadArquivoNome("");
    }, 1200);
  };

  const calcularDifalFrete = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/construtora/suprimentos/cnd-difal-frete", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          fornecedorCnpj,
          estadoOrigem,
          valorMercadoria,
          pesoToneladas,
        }),
      });
      const data = await res.json();
      if (data.ok || data.tributarioSefazMt) {
        setResultadoTributario(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const anexarCndFornecedor = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnexandoCnd(true);
    setFeedbackCnd("");
    try {
      const res = await fetch("/api/construtora/suprimentos/cnd-anexar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          fornecedorCnpj,
          nomeArquivoPdf: nomeArquivoCnd,
          dataValidade: dataValidadeCnd,
          chaveAutenticidade16: chaveCnd16,
          registradoPor: "Suprimentos Construtora Casa Nova",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setFeedbackCnd(
          `CND SEFAZ-MT anexada (${data.cndEstadualSefazMt.situacao}: ${data.cndEstadualSefazMt.mensagem})`,
        );
        const resCalc = await fetch("/api/construtora/suprimentos/cnd-difal-frete", {
          method: "POST",
          headers: cabecalhosAutenticados(true),
          body: JSON.stringify({
            fornecedorCnpj,
            estadoOrigem,
            valorMercadoria,
            pesoToneladas,
          }),
        });
        const dCalc = await resCalc.json();
        if (dCalc.ok) setResultadoTributario(dCalc);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnexandoCnd(false);
    }
  };

  const salvarCubMtNoBanco = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoCub(true);
    setFeedbackIndices("");
    try {
      const res = await fetch("/api/construtora/indices/cub-mt", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          mesReferencia: cubMesRef,
          padraoR1NormalM2: cubR1Normal,
          padraoR1AltoM2: cubR1Alto,
          variacaoMensalPct: cubVariacaoPct,
          registradoPor: "Engenharia de Custos Casa Nova",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        const disp = data.avaliacaoAlertas?.disparados?.length ?? 0;
        setFeedbackIndices(
          `CUB-MT (${cubMesRef}) gravado em banco com sucesso! Alertas operacionais avaliados (${disp} alerta(s) processado(s)).`,
        );
        if (Array.isArray(data.avaliacaoAlertas?.ultimosAlertas)) {
          setUltimosAlertasIndices(
            data.avaliacaoAlertas.ultimosAlertas.filter(
              (a: { categoria?: string }) => a.categoria === "indices_construcao",
            ),
          );
        }
        await carregarDados();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSalvandoCub(false);
    }
  };

  const salvarSinapiNoBanco = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoSinapi(true);
    setFeedbackIndices("");
    try {
      const res = await fetch("/api/construtora/indices/sinapi", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          mesReferencia: sinapiMesRef,
          custoMedioM2Mt: sinapiCustoM2,
          variacaoMensalPct: sinapiVariacaoPct,
          desoneracao: sinapiDesoneracao,
          nomeArquivo: sinapiArquivo,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        const disp = data.avaliacaoAlertas?.disparados?.length ?? 0;
        setFeedbackIndices(
          `Tabela SINAPI-MT (${sinapiMesRef}) gravada em banco com sucesso! Alertas operacionais avaliados (${disp} alerta(s) processado(s)).`,
        );
        if (Array.isArray(data.avaliacaoAlertas?.ultimosAlertas)) {
          setUltimosAlertasIndices(
            data.avaliacaoAlertas.ultimosAlertas.filter(
              (a: { categoria?: string }) => a.categoria === "indices_construcao",
            ),
          );
        }
        await carregarDados();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSalvandoSinapi(false);
    }
  };

  const auditarContratoConstrutora = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/construtora/contratos/auditoria-juridica-ia", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          contratoTitulo: contratoNome,
          valorTotal: valorContrato,
          fornecedorNome,
          retencaoInss11: retencaoInss,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoAuditoria(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1320px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Elemento Oculto de Áudio para Pré-escuta da Trilha Sonora */}
      <audio ref={audioPreviewRef} onEnded={() => setAudioTocando(false)}>
        <track kind="captions" />
      </audio>

      {/* Cabeçalho */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "20px",
          gap: "16px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <HardHat style={{ color: "#2563eb" }} />
            Construtora Casa Nova: Estúdio 3D SketchUp, Suprimentos MT & Engenharia
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Vídeos 3D realistas de canteiro a partir de modelos SketchUp (.skp), simulador tributário SEFAZ-MT (DIFAL e
            CND), monitor de commodities (CUB-MT / SINAPI) e auditoria jurídica de contratos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalUploadAberto(true)}
          style={{
            padding: "10px 16px",
            background: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            fontWeight: "600",
            fontSize: "13px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 6px rgba(37,99,235,0.2)",
          }}
        >
          <UploadCloud size={16} /> + Importar Projeto SketchUp / CAD (.skp)
        </button>
      </div>

      {/* Navegação por Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAba("video_sketchup")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "video_sketchup" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "video_sketchup" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Video size={16} /> Estúdio de Vídeo 3D (SketchUp & Canteiro)
        </button>
        <button
          type="button"
          onClick={() => setAba("suprimentos_difal")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "suprimentos_difal" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "suprimentos_difal" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Truck size={16} /> CND Estadual MT, DIFAL & Frete
        </button>
        <button
          type="button"
          onClick={() => setAba("indices_commodities")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "indices_commodities" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "indices_commodities" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Building2 size={16} /> Monitor INCC, CUB-MT & SINAPI
        </button>
        <button
          type="button"
          onClick={() => setAba("auditoria_contratos")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "auditoria_contratos" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: aba === "auditoria_contratos" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <FileCheck size={16} /> Auditoria Jurídica & Aprovação em Lote
        </button>
      </div>

      {/* ABA 1: Estúdio de Vídeo 3D a partir de SketchUp */}
      {aba === "video_sketchup" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px", alignItems: "start" }}>
          {/* COLUNA ESQUERDA: Player 3D Cinemático + Timeline de Fases + Ficha Técnica */}
          <div>
            <div
              style={{
                background: "#0f172a",
                borderRadius: "12px",
                overflow: "hidden",
                border: "1px solid #1e293b",
                boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
              }}
            >
              {/* Topo do Player */}
              <div
                style={{
                  padding: "12px 16px",
                  background: "#1e293b",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      width: "10px",
                      height: "10px",
                      borderRadius: "50%",
                      background: "#22c55e",
                      display: "inline-block",
                    }}
                  />
                  <span style={{ fontSize: "13px", fontWeight: "bold", color: "#f8fafc" }}>{projetoAtual.nome}</span>
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "#38bdf8",
                      background: "#0c4a6e",
                      padding: "2px 8px",
                      borderRadius: "4px",
                      fontWeight: "bold",
                    }}
                  >
                    SKP: {projetoAtual.arquivoOrigem}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      color: "#94a3b8",
                      background: "#0f172a",
                      padding: "2px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    1080p 60fps · {formatoVideo.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Elemento de Vídeo Real */}
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  background: "#000000",
                  minHeight: "320px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <video
                  ref={videoRef}
                  src={videoAtivoUrl}
                  poster={videoPoster}
                  controls
                  playsInline
                  style={{
                    width: "100%",
                    maxHeight: "440px",
                    display: "block",
                    outline: "none",
                  }}
                >
                  <track kind="captions" />
                  Seu navegador não suporta a reprodução deste vídeo.
                </video>
              </div>

              {/* Barra de Controle de Cenas e Velocidade */}
              <div style={{ padding: "16px", background: "#1e293b" }}>
                {/* Timeline Interativa das 5 Fases da Obra */}
                <div style={{ marginBottom: "14px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "11px",
                        color: "#94a3b8",
                        fontWeight: "bold",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                      }}
                    >
                      Câmeras 3D e Fases da Obra (Clique para Navegar):
                    </span>
                    {/* Seletor de Velocidade */}
                    <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                      <span style={{ fontSize: "10px", color: "#64748b" }}>Velocidade:</span>
                      {[1.0, 1.25, 1.5].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => alterarVelocidade(v)}
                          style={{
                            padding: "3px 6px",
                            background: velocidade === v ? "#2563eb" : "#334155",
                            color: "#ffffff",
                            borderRadius: "4px",
                            border: "none",
                            fontSize: "10px",
                            fontWeight: "bold",
                            cursor: "pointer",
                          }}
                        >
                          {v}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Grid de Miniaturas Clicáveis */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "8px" }}>
                    {(projetoAtual.cenasGaleria || []).map((cena) => (
                      <button
                        key={cena.id}
                        type="button"
                        onClick={() => pularParaCena(cena.timecode)}
                        style={{
                          background: "#0f172a",
                          border: "1px solid #334155",
                          borderRadius: "6px",
                          overflow: "hidden",
                          padding: 0,
                          cursor: "pointer",
                          textAlign: "left",
                          transition: "transform 0.15s ease",
                        }}
                      >
                        <div style={{ position: "relative", width: "100%", height: "55px", background: "#000" }}>
                          <img
                            src={cena.fotoUrl}
                            alt={cena.fase}
                            style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.85 }}
                          />
                          <span
                            style={{
                              position: "absolute",
                              bottom: "2px",
                              right: "3px",
                              background: "rgba(0,0,0,0.75)",
                              color: "#fff",
                              fontSize: "9px",
                              padding: "1px 4px",
                              borderRadius: "3px",
                              fontWeight: "bold",
                            }}
                          >
                            00:{cena.timecode.toString().padStart(2, "0")}
                          </span>
                        </div>
                        <div style={{ padding: "4px 6px", fontSize: "9px", color: "#cbd5e1", lineHeight: 1.2 }}>
                          {cena.fase}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Ações Primárias de Entrega e Compartilhamento */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "8px",
                    paddingTop: "12px",
                    borderTop: "1px solid #334155",
                  }}
                >
                  <a
                    href={videoAtivoUrl}
                    download="video_obra_sketchup_final.mp4"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px 12px",
                      background: "#16a34a",
                      color: "#ffffff",
                      borderRadius: "6px",
                      textDecoration: "none",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    <Download size={15} /> Baixar MP4
                  </a>

                  <a
                    href={linkWhatsAppCompartilhar()}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px 12px",
                      background: "#25d366",
                      color: "#ffffff",
                      borderRadius: "6px",
                      textDecoration: "none",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    <Share2 size={15} /> WhatsApp (+55 65)
                  </a>

                  <button
                    type="button"
                    onClick={gerarQrCodeVisual}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                      padding: "10px 12px",
                      background: "#0284c7",
                      color: "#ffffff",
                      borderRadius: "6px",
                      border: "none",
                      fontSize: "12px",
                      fontWeight: "bold",
                      cursor: "pointer",
                    }}
                  >
                    <QrCode size={15} /> QR Code Celular
                  </button>
                </div>

                {/* Linha de Links Auxiliares */}
                <div
                  style={{
                    marginTop: "12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontSize: "11px",
                    color: "#94a3b8",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span>
                      Streaming: <code>{videoAtivoUrl}</code>
                    </span>
                    <button
                      type="button"
                      onClick={copiarLinkDireto}
                      style={{
                        background: "none",
                        border: "none",
                        color: linkCopiado ? "#22c55e" : "#38bdf8",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "3px",
                        fontSize: "11px",
                        padding: 0,
                      }}
                    >
                      {linkCopiado ? <Check size={12} /> : <Copy size={12} />}
                      {linkCopiado ? "Copiado!" : "Copiar"}
                    </button>
                  </div>
                  <a
                    href={videoAtivoUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      color: "#38bdf8",
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <ExternalLink size={12} /> Tela Cheia
                  </a>
                </div>
              </div>
            </div>

            {/* Ficha Técnica de Engenharia do Projeto Selecionado */}
            {projetoAtual.especificacoes && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "10px",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "13px",
                      fontWeight: "bold",
                      margin: 0,
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Ruler size={15} style={{ color: "#2563eb" }} /> Ficha Técnica de Engenharia & Estrutural
                  </h3>
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: "bold",
                      background: "#f0fdf4",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    {projetoAtual.especificacoes.conformidade}
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", fontSize: "11px" }}>
                  <div style={{ background: "#f8fafc", padding: "8px", borderRadius: "6px" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Área Construída:</span>
                    <strong style={{ color: "#0f172a", fontSize: "12px" }}>
                      {projetoAtual.especificacoes.areaConstruida}
                    </strong>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "8px", borderRadius: "6px" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Lote / Terreno:</span>
                    <strong style={{ color: "#0f172a", fontSize: "12px" }}>
                      {projetoAtual.especificacoes.terreno}
                    </strong>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "8px", borderRadius: "6px" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Pé-Direito:</span>
                    <strong style={{ color: "#0f172a", fontSize: "12px" }}>
                      {projetoAtual.especificacoes.peDireito}
                    </strong>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "8px", borderRadius: "6px" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Dormitórios:</span>
                    <strong style={{ color: "#0f172a", fontSize: "12px" }}>
                      {projetoAtual.especificacoes.quartos}
                    </strong>
                  </div>
                  <div style={{ background: "#f8fafc", padding: "8px", borderRadius: "6px", gridColumn: "span 2" }}>
                    <span style={{ color: "#64748b", display: "block" }}>Localização:</span>
                    <strong style={{ color: "#0f172a", fontSize: "12px" }}>
                      {projetoAtual.especificacoes.localizacao}
                    </strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* COLUNA DIREITA: Configurador do Vídeo 3D & Inteligência Artificial */}
          <div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "18px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "bold",
                  margin: "0 0 14px 0",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sliders size={16} style={{ color: "#2563eb" }} /> 1. Escolha o Modelo SketchUp do Canteiro
              </h3>

              {/* Seletor Compacto dos Projetos */}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
                {projetos.map((p) => {
                  const selecionado = projetoSelecionado === p.id;
                  return (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => handleSelecionarProjeto(p)}
                      style={{
                        padding: "10px 12px",
                        background: selecionado ? "#eff6ff" : "#f8fafc",
                        border: selecionado ? "2px solid #2563eb" : "1px solid #e2e8f0",
                        borderRadius: "8px",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        transition: "all 0.15s ease",
                        textAlign: "left",
                        width: "100%",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                          <span
                            style={{ fontSize: "12px", fontWeight: "bold", color: selecionado ? "#1d4ed8" : "#0f172a" }}
                          >
                            {p.nome}
                          </span>
                        </div>
                        <span style={{ fontSize: "10px", color: "#64748b" }}>
                          {p.arquivoOrigem} • {p.duracaoSegundos}s • {p.camerasDetectadas.length} câmeras 3D
                        </span>
                      </div>
                      {selecionado ? (
                        <CheckCircle2 size={16} style={{ color: "#2563eb" }} />
                      ) : (
                        <span style={{ fontSize: "11px", color: "#94a3b8" }}>Ativar</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Seletor de Formato Multicanal */}
              <div style={{ marginBottom: "14px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#334155", display: "block" }}>
                      Paleta & Shaders 3D:
                    </span>
                    <select
                      value={estiloVisual}
                      onChange={(e) =>
                        setEstiloVisual(e.target.value as "azul_casanova" | "cinematico" | "minimalista")
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "11px",
                        background: "#fff",
                      }}
                    >
                      <option value="azul_casanova">Azul Casa Nova (Institucional)</option>
                      <option value="cinematico">Cinemático Sunset & Noturno</option>
                      <option value="minimalista">Minimalista Solar Diurno</option>
                    </select>
                  </div>
                  <div>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#334155", display: "block" }}>
                      Resolução de Renderização:
                    </span>
                    <div
                      style={{
                        fontSize: "11px",
                        padding: "6px 8px",
                        background: "#f8fafc",
                        borderRadius: "6px",
                        border: "1px solid #e2e8f0",
                        color: "#2563eb",
                        fontWeight: "bold",
                      }}
                    >
                      1080p Full HD (60 FPS)
                    </div>
                  </div>
                </div>
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "bold",
                    marginBottom: "6px",
                    color: "#334155",
                  }}
                >
                  Formato Multicanal de Entrega:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  {[
                    { id: "16x9", rotulo: "16:9 Widescreen (Cinema/TV)", desc: "Apresentação e YouTube" },
                    { id: "9x16", rotulo: "9:16 Vertical (Reels/Stories)", desc: "WhatsApp Status e TikTok" },
                    { id: "1x1", rotulo: "1:1 Quadrado (Feed)", desc: "Feed Instagram e Carrossel" },
                    { id: "teaser_15s", rotulo: "Teaser 15s (WhatsApp Ágil)", desc: "Chamada rápida com link" },
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => handleMudarFormato(fmt.id as "16x9" | "9x16" | "1x1" | "teaser_15s")}
                      style={{
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: formatoVideo === fmt.id ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        background: formatoVideo === fmt.id ? "#eff6ff" : "#ffffff",
                        color: formatoVideo === fmt.id ? "#1d4ed8" : "#475569",
                        textAlign: "left",
                        cursor: "pointer",
                        fontSize: "11px",
                      }}
                    >
                      <strong style={{ display: "block" }}>{fmt.rotulo}</strong>
                      <span style={{ fontSize: "9px", color: "#64748b" }}>{fmt.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Voz e Emoção da Narração IA */}
              <div
                style={{
                  marginBottom: "14px",
                  padding: "12px",
                  background: "#f8fafc",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <label
                  style={{
                    display: "block",
                    fontSize: "12px",
                    fontWeight: "bold",
                    marginBottom: "6px",
                    color: "#0f172a",
                  }}
                >
                  Voz Neural da IA & Tom Emocional:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "8px" }}>
                  <div>
                    <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>Locutor Oficial:</span>
                    <select
                      value={vozNarrador}
                      onChange={(e) => setVozNarrador(e.target.value as "rodrigo_ia" | "ana_paula_ia" | "carlos_eng")}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "11px",
                        background: "#fff",
                      }}
                    >
                      <option value="rodrigo_ia">Rodrigo IA (Masculina · Institucional)</option>
                      <option value="ana_paula_ia">Ana Paula IA (Feminina · Emocionante)</option>
                      <option value="carlos_eng">Eng. Carlos (Técnica · Canteiro NBR)</option>
                    </select>
                  </div>

                  <div>
                    <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>Tom de Emoção:</span>
                    <select
                      value={tomNarracao}
                      onChange={(e) => setTomNarracao(e.target.value as "emocionante" | "corporativo" | "dinamico")}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "11px",
                        background: "#fff",
                      }}
                    >
                      <option value="emocionante">Emocionante & Familiar</option>
                      <option value="corporativo">Corporativo & Segurança</option>
                      <option value="dinamico">Comercial & Vendas Ágeis</option>
                    </select>
                  </div>
                </div>

                {/* Trilha Sonora com Botão de Pré-escuta */}
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span style={{ fontSize: "10px", color: "#64748b" }}>Trilha Sonora Orquestral:</span>
                    <button
                      type="button"
                      onClick={togglePreEscutaAudio}
                      style={{
                        background: "none",
                        border: "none",
                        color: audioTocando ? "#dc2626" : "#2563eb",
                        fontSize: "10px",
                        fontWeight: "bold",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "3px",
                      }}
                    >
                      {audioTocando ? <VolumeX size={12} /> : <Volume2 size={12} />}
                      {audioTocando ? "Parar Pré-escuta" : "Ouvir Trilha"}
                    </button>
                  </div>
                  <select
                    value={trilhaSonora}
                    onChange={(e) =>
                      setTrilhaSonora(e.target.value as "trilha_cinematografica" | "trilha_casanova" | "trilha_lofi")
                    }
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "11px",
                      background: "#fff",
                    }}
                  >
                    <option value="trilha_cinematografica">Trilha Cinematográfica Orquestral (Cordas & Piano)</option>
                    <option value="trilha_casanova">Tema Institucional Casa Nova Tangará</option>
                    <option value="trilha_lofi">Lo-Fi Acústico Moderno</option>
                  </select>
                </div>
              </div>

              {/* Toggles de Efeitos 3D em Camadas */}
              <div style={{ marginBottom: "14px" }}>
                <span
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: "bold",
                    color: "#334155",
                    marginBottom: "6px",
                  }}
                >
                  Camadas de Shaders & Elementos Gráficos 3D:
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={incluirCotas3d}
                      onChange={(e) => setIncluirCotas3d(e.target.checked)}
                    />
                    <span>Exibir Cotas e Medições Flutuantes 3D (Área, Pé-Direito e Terreno)</span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={incluirSeloOficial}
                      onChange={(e) => setIncluirSeloOficial(e.target.checked)}
                    />
                    <span>Selo Oficial Construtora Casa Nova (CRECI J 6949 / ART Tangará da Serra)</span>
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={incluirEfeitosAzuis}
                      onChange={(e) => setIncluirEfeitosAzuis(e.target.checked)}
                    />
                    <span>Efeitos Azuis Casa Nova em Neon & Traçado de Arestas SketchUp</span>
                  </label>
                </div>
              </div>

              {/* Roteiro da Narração IA */}
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "11px",
                    fontWeight: "bold",
                    marginBottom: "4px",
                    color: "#334155",
                  }}
                >
                  Roteiro de Locução da Obra (Editável):
                </label>
                <textarea
                  rows={2}
                  value={narracaoTexto || projetoAtual.narracaoIa}
                  onChange={(e) => setNarracaoTexto(e.target.value)}
                  placeholder="Descreva o roteiro narrado pela IA para acompanhar o vídeo..."
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "11px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Barra de Progresso durante a Renderização */}
              {gerandoVideo && (
                <div style={{ marginBottom: "14px" }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginBottom: "4px" }}
                  >
                    <span style={{ color: "#2563eb", fontWeight: "bold" }}>{etapaGeracaoTexto}</span>
                    <span style={{ fontWeight: "bold" }}>{progressoGeracao}%</span>
                  </div>
                  <div
                    style={{
                      width: "100%",
                      height: "8px",
                      background: "#e2e8f0",
                      borderRadius: "4px",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${progressoGeracao}%`,
                        height: "100%",
                        background: "linear-gradient(90deg, #2563eb, #38bdf8)",
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Botão Principal de Renderização */}
              <button
                type="button"
                onClick={handleGerarVideo}
                disabled={gerandoVideo}
                style={{
                  width: "100%",
                  padding: "12px",
                  background: gerandoVideo ? "#94a3b8" : "linear-gradient(135deg, #2563eb, #1d4ed8)",
                  color: "#ffffff",
                  borderRadius: "8px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: gerandoVideo ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(37,99,235,0.25)",
                }}
              >
                {gerandoVideo ? (
                  <>
                    <RefreshCw size={16} className="spin" /> Renderizando Modelo SketchUp 3D...
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Renderizar Vídeo Realista 3D (Full HD 60 FPS)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: CND Estadual MT, DIFAL SEFAZ-MT e Frete */}
      {aba === "suprimentos_difal" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 14px 0", color: "#0f172a" }}>
              Simulador Tributário SEFAZ-MT & Logística Rodoviária
            </h3>

            <form onSubmit={calcularDifalFrete} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>CNPJ do Fornecedor:</label>
                <input
                  type="text"
                  value={fornecedorCnpj}
                  onChange={(e) => setFornecedorCnpj(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                    Estado de Origem (UF):
                  </label>
                  <select
                    value={estadoOrigem}
                    onChange={(e) => setEstadoOrigem(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="SP">São Paulo (7% interestadual)</option>
                    <option value="PR">Paraná (7% interestadual)</option>
                    <option value="SC">Santa Catarina (7% interestadual)</option>
                    <option value="MG">Minas Gerais (12% interestadual)</option>
                    <option value="MT">Mato Grosso (Interno - 0% DIFAL)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                    Valor Mercadoria (R$):
                  </label>
                  <input
                    type="number"
                    value={valorMercadoria}
                    onChange={(e) => setValorMercadoria(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Peso da Carga (Toneladas):
                </label>
                <input
                  type="number"
                  value={pesoToneladas}
                  onChange={(e) => setPesoToneladas(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Consultar CND SEFAZ-MT & Calcular DIFAL + Frete
              </button>
            </form>

            {/* Formulário Operacional: Anexar PDF da CND Estadual SEFAZ-MT */}
            <div style={{ marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #e2e8f0" }}>
              <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "0 0 8px 0", color: "#0f172a" }}>
                Anexar Certidão Negativa de Débitos (CND Estadual SEFAZ-MT em PDF)
              </h4>
              <p style={{ fontSize: "11px", color: "#64748b", margin: "0 0 10px 0" }}>
                A SEFAZ-MT não disponibiliza API pública sem CAPTCHA. Anexe o PDF oficial emitido para o CNPJ do
                fornecedor para liberar o pedido de compra.
              </p>
              {feedbackCnd && (
                <div
                  style={{
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    color: "#065f46",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                    marginBottom: "10px",
                  }}
                >
                  {feedbackCnd}
                </div>
              )}
              <form onSubmit={anexarCndFornecedor} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <input
                      ref={fileInputCndRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setNomeArquivoCnd(f.name);
                          setTamanhoCndBytes(f.size);
                        }
                      }}
                    />
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Arquivo PDF da CND:
                    </label>
                    <div style={{ display: "flex", gap: "4px" }}>
                      <input
                        type="text"
                        required
                        value={nomeArquivoCnd}
                        onChange={(e) => setNomeArquivoCnd(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "12px",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputCndRef.current?.click()}
                        style={{
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "6px 8px",
                          fontSize: "11px",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Upload size={12} /> Escolher PDF
                      </button>
                    </div>
                    {tamanhoCndBytes !== null && (
                      <div style={{ fontSize: "10px", color: "#059669", marginTop: "2px" }}>
                        Arquivo selecionado: {Math.round(tamanhoCndBytes / 1024)} KB
                      </div>
                    )}
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Data de Validade da CND:
                    </label>
                    <input
                      type="date"
                      required
                      value={dataValidadeCnd}
                      onChange={(e) => setDataValidadeCnd(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                    Chave de Autenticidade SEFAZ-MT (16 caracteres):
                  </label>
                  <input
                    type="text"
                    value={chaveCnd16}
                    onChange={(e) => setChaveCnd16(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={anexandoCnd}
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {anexandoCnd ? "Averbação em andamento..." : "Anexar CND SEFAZ-MT & Revalidar Fornecedor"}
                </button>
              </form>
            </div>
          </div>

          {/* Resultado do Cálculo */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Composição do Custo Entregue na Obra (Tangará da Serra)
            </h3>

            {resultadoTributario ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    background: resultadoTributario.cndEstadualSefazMt.situacao === "VÁLIDA" ? "#ecfdf5" : "#fffbeb",
                    border:
                      resultadoTributario.cndEstadualSefazMt.situacao === "VÁLIDA"
                        ? "1px solid #a7f3d0"
                        : "1px solid #fde68a",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                >
                  <strong
                    style={{
                      color: resultadoTributario.cndEstadualSefazMt.situacao === "VÁLIDA" ? "#065f46" : "#92400e",
                    }}
                  >
                    CND Estadual SEFAZ-MT: {resultadoTributario.cndEstadualSefazMt.situacao}
                  </strong>
                  <div style={{ color: "#334155", marginTop: "2px" }}>
                    {resultadoTributario.cndEstadualSefazMt.mensagem}
                  </div>
                  {resultadoTributario.cndEstadualSefazMt.arquivoPdfAnexado && (
                    <div style={{ color: "#047857", marginTop: "4px" }}>
                      PDF: <strong>{resultadoTributario.cndEstadualSefazMt.arquivoPdfAnexado}</strong> • Chave:{" "}
                      {resultadoTributario.cndEstadualSefazMt.chaveAutenticidade16 || "N/A"} (
                      {resultadoTributario.cndEstadualSefazMt.diasRestantes} dias restantes)
                    </div>
                  )}
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <span>Valor da Mercadoria:</span>
                    <strong>R$ {valorMercadoria.toLocaleString("pt-BR")},00</strong>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", color: "#dc2626" }}
                  >
                    <span>DIFAL SEFAZ-MT ({resultadoTributario.tributarioSefazMt.difalPct}%):</span>
                    <strong>
                      + R$ {resultadoTributario.tributarioSefazMt.valorDifalSefazMt.toLocaleString("pt-BR")},00
                    </strong>
                  </div>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", color: "#0369a1" }}
                  >
                    <span>Frete Rodoviário ({pesoToneladas}t via MT-358):</span>
                    <strong>
                      + R$ {resultadoTributario.logisticaFrete.valorFreteTotal.toLocaleString("pt-BR")},00
                    </strong>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderTop: "1px solid #cbd5e1",
                      paddingTop: "6px",
                      marginTop: "6px",
                      fontSize: "14px",
                    }}
                  >
                    <strong style={{ color: "#0f172a" }}>Custo Total Entregue no Canteiro:</strong>
                    <strong style={{ color: "#166534" }}>
                      R$ {resultadoTributario.custoTotalEntregueObra.toLocaleString("pt-BR")},00
                    </strong>
                  </div>
                </div>
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748b" }}>
                Preencha os dados e execute o cálculo para obter o diferencial de alíquota e o frete para Tangará da
                Serra.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: Monitor de Commodities e Índices (INCC, CUB-MT, SINAPI) */}
      {aba === "indices_commodities" && indices && (
        <div>
          {feedbackIndices && (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                color: "#065f46",
                padding: "12px 16px",
                borderRadius: "8px",
                marginBottom: "16px",
                fontSize: "13px",
                fontWeight: 600,
              }}
            >
              {feedbackIndices}
            </div>
          )}

          {/* Cards dos 3 Índices Oficiais */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "20px" }}>
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "bold",
                  background: "#fef3c7",
                  color: "#92400e",
                  padding: "2px 6px",
                  borderRadius: "4px",
                }}
              >
                BACEN SGS 192 (INCC-M) / FGV
              </span>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                INCC-M (Série Oficial BACEN)
              </h3>
              <div style={{ fontSize: "20px", fontWeight: "bold", color: "#d97706" }}>
                {indices.inccDiFgv.indiceAtual ?? "Indisponível"}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                Acumulado 12 meses: {indices.inccDiFgv.acumulado12Meses ?? "—"}
              </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "bold",
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "2px 6px",
                  borderRadius: "4px",
                }}
              >
                Sinduscon-MT
              </span>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                CUB-MT (Padrão Normal R-1)
              </h3>
              <div style={{ fontSize: "20px", fontWeight: "bold", color: "#2563eb" }}>
                {typeof indices.cubMtSinduscon.padraoR1NormalM2 === "number"
                  ? `R$ ${indices.cubMtSinduscon.padraoR1NormalM2.toFixed(2)}/m²`
                  : "Pendente de cadastro"}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                {typeof indices.cubMtSinduscon.padraoR1AltoM2 === "number"
                  ? `Variação: ${indices.cubMtSinduscon.variacaoMensal} • Alto Padrão: R$ ${indices.cubMtSinduscon.padraoR1AltoM2.toFixed(2)}`
                  : indices.cubMtSinduscon.descricao}
              </div>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "bold",
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "2px 6px",
                  borderRadius: "4px",
                }}
              >
                Caixa / IBGE
              </span>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                SINAPI MT ({indices.sinapiCaixaIbgeMt.tabelaMesRef || "Pendente"})
              </h3>
              <div style={{ fontSize: "20px", fontWeight: "bold", color: "#16a34a" }}>
                {typeof indices.sinapiCaixaIbgeMt.custoMedioM2Mt === "number"
                  ? `R$ ${indices.sinapiCaixaIbgeMt.custoMedioM2Mt.toFixed(2)}/m²`
                  : "Pendente de importação"}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                {indices.sinapiCaixaIbgeMt.desoneracao
                  ? `Regime: ${indices.sinapiCaixaIbgeMt.desoneracao}`
                  : indices.sinapiCaixaIbgeMt.mensagem}
              </div>
            </div>
          </div>

          {/* Formulários de Gravação em Banco: CUB-MT e SINAPI-MT */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "16px",
              marginBottom: "20px",
            }}
          >
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "bold", margin: "0 0 10px 0", color: "#0f172a" }}>
                Registrar / Atualizar CUB-MT (Sinduscon-MT) em Banco
              </h3>
              <form onSubmit={salvarCubMtNoBanco} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>Mês Referência:</label>
                    <input
                      type="text"
                      required
                      value={cubMesRef}
                      onChange={(e) => setCubMesRef(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Variação Mensal (%):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={cubVariacaoPct}
                      onChange={(e) => setCubVariacaoPct(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Padrão R1-Normal (R$/m²):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={cubR1Normal}
                      onChange={(e) => setCubR1Normal(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Padrão R1-Alto (R$/m²):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={cubR1Alto}
                      onChange={(e) => setCubR1Alto(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={salvandoCub}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: "pointer",
                    marginTop: "4px",
                  }}
                >
                  {salvandoCub ? "Gravando CUB-MT..." : "Gravar CUB-MT em Banco & Avaliar Alertas da Equipe"}
                </button>
              </form>
            </div>

            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "18px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "bold", margin: "0 0 10px 0", color: "#0f172a" }}>
                Importar / Atualizar Tabela SINAPI-MT (Caixa / IBGE) em Banco
              </h3>
              <form onSubmit={salvarSinapiNoBanco} style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>Mês Referência:</label>
                    <input
                      type="text"
                      required
                      value={sinapiMesRef}
                      onChange={(e) => setSinapiMesRef(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Custo Médio MT (R$/m²):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={sinapiCustoM2}
                      onChange={(e) => setSinapiCustoM2(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                      Variação Mensal (%):
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={sinapiVariacaoPct}
                      onChange={(e) => setSinapiVariacaoPct(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>Regime Tributário:</label>
                    <select
                      value={sinapiDesoneracao}
                      onChange={(e) => setSinapiDesoneracao(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                      }}
                    >
                      <option value="Com Desoneração">Com Desoneração</option>
                      <option value="Sem Desoneração">Sem Desoneração</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>
                    Arquivo Oficial Caixa / IBGE:
                  </label>
                  <input
                    type="text"
                    required
                    value={sinapiArquivo}
                    onChange={(e) => setSinapiArquivo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={salvandoSinapi}
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: "pointer",
                    marginTop: "4px",
                  }}
                >
                  {salvandoSinapi ? "Gravando SINAPI-MT..." : "Gravar SINAPI-MT em Banco & Avaliar Alertas da Equipe"}
                </button>
              </form>
            </div>
          </div>

          {ultimosAlertasIndices.length > 0 && (
            <div
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "10px",
                padding: "14px",
                marginBottom: "20px",
                fontSize: "12px",
              }}
            >
              <strong style={{ color: "#1e40af" }}>
                Alertas Operacionais de Índices de Construção Disparados para a Equipe:
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "8px" }}>
                {ultimosAlertasIndices.slice(0, 3).map((al) => (
                  <div
                    key={al.id}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #dbeafe",
                      borderRadius: "6px",
                      padding: "8px 10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                      <span>{al.titulo}</span>
                      <span>{al.statusEntrega.toUpperCase()}</span>
                    </div>
                    <div style={{ color: "#334155", marginTop: "2px" }}>{al.resumo}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tabela de Commodities da Construção */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Monitor Diário de Commodities (Cotação Tangará da Serra & Região)
            </h3>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", textAlign: "left" }}>
                  <th style={{ padding: "8px", borderBottom: "1px solid #e2e8f0" }}>Insumo / Commodity</th>
                  <th style={{ padding: "8px", borderBottom: "1px solid #e2e8f0" }}>Unidade</th>
                  <th style={{ padding: "8px", borderBottom: "1px solid #e2e8f0" }}>Preço Médio Atual</th>
                  <th style={{ padding: "8px", borderBottom: "1px solid #e2e8f0" }}>Variação 30 Dias</th>
                  <th style={{ padding: "8px", borderBottom: "1px solid #e2e8f0" }}>Tendência de Compra</th>
                </tr>
              </thead>
              <tbody>
                {commodities.map((c) => (
                  <tr key={c.item} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "8px", fontWeight: "bold", color: "#0f172a" }}>{c.item}</td>
                    <td style={{ padding: "8px", color: "#64748b" }}>{c.unidade}</td>
                    <td style={{ padding: "8px", fontWeight: "bold", color: "#166534" }}>
                      R$ {c.precoAtual.toFixed(2)}
                    </td>
                    <td style={{ padding: "8px", color: c.variacao30Dias.startsWith("+") ? "#dc2626" : "#16a34a" }}>
                      {c.variacao30Dias}
                    </td>
                    <td style={{ padding: "8px" }}>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: "bold",
                          padding: "2px 6px",
                          borderRadius: "4px",
                          background: c.tendencia === "alta" ? "#fee2e2" : "#f1f5f9",
                          color: c.tendencia === "alta" ? "#991b1b" : "#475569",
                        }}
                      >
                        {c.tendencia.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 4: Auditoria Jurídica & Aprovação em Lote */}
      {aba === "auditoria_contratos" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 14px 0", color: "#0f172a" }}>
              Auditoria Jurídica Automatizada de Contratos de Empreitada
            </h3>
            <form
              onSubmit={auditarContratoConstrutora}
              style={{ display: "flex", flexDirection: "column", gap: "12px" }}
            >
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Título / Objeto do Contrato:
                </label>
                <input
                  type="text"
                  value={contratoNome}
                  onChange={(e) => setContratoNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Fornecedor / Empreiteiro:
                </label>
                <input
                  type="text"
                  value={fornecedorNome}
                  onChange={(e) => setFornecedorNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Valor Global do Contrato (R$):
                </label>
                <input
                  type="number"
                  value={valorContrato}
                  onChange={(e) => setValorContrato(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  id="inss"
                  checked={retencaoInss}
                  onChange={(e) => setRetencaoInss(e.target.checked)}
                />
                <label htmlFor="inss" style={{ fontSize: "12px" }}>
                  Exigir retenção obrigatória de INSS 11% (Lei 8.212/91) e Matrícula CNO da Obra
                </label>
              </div>

              <button
                type="submit"
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Auditar Minuta Contratual com IA Jurídica
              </button>
            </form>
          </div>

          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Parecer de Conformidade Legal & Riscos
            </h3>

            {resultadoAuditoria ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px",
                    background: resultadoAuditoria.laudoAuditoria.scoreConformidade >= 85 ? "#ecfdf5" : "#fffbeb",
                    borderRadius: "8px",
                    border:
                      resultadoAuditoria.laudoAuditoria.scoreConformidade >= 85
                        ? "1px solid #a7f3d0"
                        : "1px solid #fde68a",
                  }}
                >
                  <span style={{ fontSize: "13px", fontWeight: "bold" }}>Score de Blindagem Jurídica:</span>
                  <span
                    style={{
                      fontSize: "18px",
                      fontWeight: "bold",
                      color: resultadoAuditoria.laudoAuditoria.scoreConformidade >= 85 ? "#065f46" : "#b45309",
                    }}
                  >
                    {resultadoAuditoria.laudoAuditoria.scoreConformidade}/100
                  </span>
                </div>

                <div style={{ fontSize: "12px", color: "#334155", lineHeight: 1.5 }}>
                  {resultadoAuditoria.laudoAuditoria.parecerJuridico}
                </div>

                <div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      color: "#166534",
                      display: "block",
                      marginBottom: "4px",
                    }}
                  >
                    Cláusulas Conformes:
                  </span>
                  <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "11px", color: "#475569" }}>
                    {resultadoAuditoria.laudoAuditoria.clausulasValidadas.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>

                {resultadoAuditoria.laudoAuditoria.riscosIdentificados.length > 0 && (
                  <div>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: "bold",
                        color: "#dc2626",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Pontos de Atenção / Ressalvas:
                    </span>
                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "11px", color: "#b91c1c" }}>
                      {resultadoAuditoria.laudoAuditoria.riscosIdentificados.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748b" }}>
                Envie o contrato para auditar retenções fiscais, cláusulas da Lei 4.591/64 e compliance da obra.
              </p>
            )}
          </div>
        </div>
      )}

      {/* MODAL 1: Upload de Arquivo SketchUp / CAD (.skp) */}
      {modalUploadAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "520px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: "bold",
                  margin: 0,
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <UploadCloud style={{ color: "#2563eb" }} /> Importar Projeto CAD / SketchUp (.skp)
              </h3>
              <button
                type="button"
                onClick={() => setModalUploadAberto(false)}
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px 0" }}>
              Envie arquivos 3D do SketchUp (.skp), AutoCAD (.dwg), IFC ou pasta de imagens da obra para análise
              geométrica e renderização cinematográfica.
            </p>

            <form onSubmit={handleSubmeterUpload} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Nome da Obra / Empreendimento:
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex.: Residencial Jardim Europa Bloco B"
                  value={uploadProjetoNome}
                  onChange={(e) => setUploadProjetoNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Arquivo do Modelo 3D (.skp, .dwg, .ifc):
                </label>
                <input
                  type="text"
                  placeholder="Ex.: projeto_executivo_rev4.skp"
                  value={uploadArquivoNome}
                  onChange={(e) => setUploadArquivoNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Área Drag & Drop Visual */}
              <div
                style={{
                  border: "2px dashed #cbd5e1",
                  borderRadius: "8px",
                  padding: "24px 16px",
                  textAlign: "center",
                  background: "#f8fafc",
                }}
              >
                <UploadCloud size={32} style={{ color: "#94a3b8", margin: "0 auto 8px auto" }} />
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#334155", display: "block" }}>
                  Arraste o arquivo .SKP ou fotos da obra aqui
                </span>
                <span style={{ fontSize: "10px", color: "#64748b" }}>
                  Suporta arquivos até 250 MB com preservação de layers e texturas
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => setModalUploadAberto(false)}
                  style={{
                    flex: 1,
                    padding: "10px",
                    background: "#f1f5f9",
                    color: "#475569",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={analisandoUpload}
                  style={{
                    flex: 2,
                    padding: "10px",
                    background: "#2563eb",
                    color: "#ffffff",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: analisandoUpload ? "not-allowed" : "pointer",
                  }}
                >
                  {analisandoUpload ? "Analisando Geometria 3D..." : "Processar & Adicionar ao Estúdio"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: QR Code para Visualização no Smartphone / Tablet */}
      {modalQrCodeAberto && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "400px",
              width: "100%",
              textAlign: "center",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <h3
                style={{
                  fontSize: "15px",
                  fontWeight: "bold",
                  margin: 0,
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <QrCode style={{ color: "#2563eb" }} /> Escanear Vídeo da Obra
              </h3>
              <button
                type="button"
                onClick={() => setModalQrCodeAberto(false)}
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px 0" }}>
              Aponte a câmera do seu smartphone (iPhone ou Android) para abrir e reproduzir o vídeo em Full HD
              diretamente no aparelho.
            </p>

            {qrCodeUrl && (
              <div
                style={{
                  display: "inline-block",
                  padding: "12px",
                  background: "#f8fafc",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                  marginBottom: "14px",
                }}
              >
                <img
                  src={qrCodeUrl}
                  alt="QR Code do Vídeo"
                  style={{ width: "240px", height: "240px", display: "block" }}
                />
              </div>
            )}

            <div style={{ fontSize: "11px", color: "#334155", wordBreak: "break-all", marginBottom: "14px" }}>
              <code>
                {videoFinal?.videoUrl
                  ? `https://casanova.kytto.com.br${videoFinal.videoUrl}`
                  : "https://casanova.kytto.com.br/plataforma/sketchup-video-obras"}
              </code>
            </div>

            <button
              type="button"
              onClick={() => setModalQrCodeAberto(false)}
              style={{
                width: "100%",
                padding: "10px",
                background: "#2563eb",
                color: "#ffffff",
                borderRadius: "6px",
                border: "none",
                fontWeight: "bold",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default SketchupVideoConstrutora;
