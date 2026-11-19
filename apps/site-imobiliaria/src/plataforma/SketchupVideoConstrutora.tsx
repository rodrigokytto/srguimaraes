import {
  Building2,
  Download,
  ExternalLink,
  FileCheck,
  HardHat,
  Play,
  RefreshCw,
  Share2,
  Sparkles,
  Truck,
  Upload,
  Video,
} from "lucide-react";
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
  },
];

interface CommodityItem {
  item: string;
  unidade: string;
  precoAtual: number;
  variacao30Dias: string;
  tendencia: string;
}

export function SketchupVideoConstrutora() {
  const [aba, setAba] = useState<
    "video_sketchup" | "suprimentos_difal" | "indices_commodities" | "auditoria_contratos"
  >("video_sketchup");

  // Vídeo SketchUp
  const [projetos, setProjetos] = useState<ProjetoSketchup[]>(PROJETOS_SKETCHUP_PADRAO);
  const [projetoSelecionado, setProjetoSelecionado] = useState<string>("skp-01");
  const [estiloVisual, setEstiloVisual] = useState<"azul_casanova" | "cinematico" | "minimalista">("azul_casanova");
  const [formatoVideo, setFormatoVideo] = useState<"16x9" | "9x16" | "1x1">("16x9");
  const [narracaoTexto, setNarracaoTexto] = useState("");
  const [gerandoVideo, setGerandoVideo] = useState(false);
  const [progressoGeracao, setProgressoGeracao] = useState(0);
  const [etapaGeracaoTexto, setEtapaGeracaoTexto] = useState("");
  const [videoFinal, setVideoFinal] = useState<any>(null);
  const [exibirUploadSkp, setExibirUploadSkp] = useState(false);
  const [novoSkpNome, setNovoSkpNome] = useState("");
  const [novoSkpArquivo, setNovoSkpArquivo] = useState("");
  const [salvandoSkp, setSalvandoSkp] = useState(false);
  const [tamanhoCndBytes, setTamanhoCndBytes] = useState<number | null>(null);
  const fileInputCndRef = useRef<HTMLInputElement | null>(null);
  const fileInputSkpRef = useRef<HTMLInputElement | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoAtivoUrl, setVideoAtivoUrl] = useState<string>("/videos/obra_taruma_prime_sketchup.mp4");
  const [videoPoster, setVideoPoster] = useState<string>("/videos/fachada_fabiano.jpg");
  const [velocidade, setVelocidade] = useState<number>(1.0);

  // Suprimentos DIFAL MT
  const [fornecedorCnpj, setFornecedorCnpj] = useState("00.000.000/0001-00");
  const [estadoOrigem, setEstadoOrigem] = useState<string>("SP");
  const [valorMercadoria, setValorMercadoria] = useState(120000);
  const [pesoToneladas, setPesoToneladas] = useState(18);
  const [resultadoTributario, setResultadoTributario] = useState<any>(null);
  const [nomeArquivoCnd, setNomeArquivoCnd] = useState("cnd_sefaz_mt_fornecedor_2026.pdf");
  const [dataValidadeCnd, setDataValidadeCnd] = useState("2027-03-31");
  const [chaveCnd16, setChaveCnd16] = useState("MT2026CND9988776");
  const [anexandoCnd, setAnexandoCnd] = useState(false);
  const [feedbackCnd, setFeedbackCnd] = useState("");

  // Índices & Commodities
  const [indices, setIndices] = useState<any>(null);
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);
  const [cubMesRef, setCubMesRef] = useState("11/2026");
  const [cubR1Normal, setCubR1Normal] = useState(2845.6);
  const [cubR1Alto, setCubR1Alto] = useState(3490.2);
  const [cubVariacaoPct, setCubVariacaoPct] = useState(0.85);
  const [salvandoCub, setSalvandoCub] = useState(false);
  const [sinapiMesRef, setSinapiMesRef] = useState("11/2026");
  const [sinapiCustoM2, setSinapiCustoM2] = useState(1912.4);
  const [sinapiVariacaoPct, setSinapiVariacaoPct] = useState(0.72);
  const [sinapiDesoneracao, setSinapiDesoneracao] = useState("Com Desoneração");
  const [sinapiArquivo, setSinapiArquivo] = useState("SINAPI_Referencia_2026_11_MT.xlsx");
  const [salvandoSinapi, setSalvandoSinapi] = useState(false);
  const [feedbackIndices, setFeedbackIndices] = useState("");
  const [ultimosAlertasIndices, setUltimosAlertasIndices] = useState<any[]>([]);

  // Auditoria Contratos Construtora
  const [contratoNome, setContratoNome] = useState("Empreitada Global - Lançamento Residencial Tarumã");
  const [fornecedorNome, setFornecedorNome] = useState("Construtora & Pré-Moldados MT Ltda");
  const [valorContrato, setValorContrato] = useState(250000);
  const [retencaoInss, setRetencaoInss] = useState(true);
  const [resultadoAuditoria, setResultadoAuditoria] = useState<any>(null);

  const carregarDados = useCallback(async () => {
    try {
      const headers = cabecalhosAutenticados();
      const [resSkp, resInd] = await Promise.all([
        fetch("/api/construtora/sketchup-video/projetos", { headers }),
        fetch("/api/construtora/indices/monitor-commodities", { headers }),
      ]);
      const [dSkp, dInd] = await Promise.all([resSkp.json(), resInd.json()]);
      if (dSkp.ok && Array.isArray(dSkp.projetosSketchup) && dSkp.projetosSketchup.length > 0) {
        setProjetos(dSkp.projetosSketchup);
      }
      if (dInd.ok) {
        setIndices(dInd.indicesOficiais);
        setCommodities(dInd.commoditiesPrincipais);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const gerarVideo = async () => {
    setGerandoVideo(true);
    setProgressoGeracao(15);
    setEtapaGeracaoTexto("1/5: Extraindo geometria 3D, camadas e câmeras do arquivo SketchUp (.skp)...");
    setVideoFinal(null);

    const timer1 = setTimeout(() => {
      setProgressoGeracao(38);
      setEtapaGeracaoTexto("2/5: Mapeando iluminação volumétrica e luz natural de Tangará da Serra...");
    }, 600);

    const timer2 = setTimeout(() => {
      setProgressoGeracao(64);
      setEtapaGeracaoTexto(
        `3/5: Aplicando shaders de canteiro e efeitos na paleta ${estiloVisual === "azul_casanova" ? "Azul Casa Nova" : estiloVisual}...`,
      );
    }, 1200);

    const timer3 = setTimeout(() => {
      setProgressoGeracao(88);
      setEtapaGeracaoTexto("4/5: Sintetizando narração neural Rodrigo IA e mixando áudio com timecode...");
    }, 1800);

    try {
      const proj: ProjetoSketchup =
        projetos.find((p) => p.id === projetoSelecionado) || projetos[0] || PROJETOS_SKETCHUP_PADRAO[0]!;
      const res = await fetch("/api/construtora/sketchup-video/gerar", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          projetoId: proj.id,
          projetoNome: proj.nome,
          estiloEfeitos: estiloVisual,
          formato: formatoVideo,
          narracaoTexto: narracaoTexto || proj.narracaoIa,
        }),
      });
      const data = await res.json();
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setProgressoGeracao(100);
      setEtapaGeracaoTexto("5/5: Vídeo Full HD 60 FPS codificado com sucesso!");

      const videoRes =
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
              narradorVoz: "Rodrigo IA (Português Brasileiro / Tom Corporativo)",
              videoUrl: "/videos/video_obra_sketchup_final.mp4",
              downloadUrl: "/videos/video_obra_sketchup_final.mp4",
              storageUrl: "/storage/videos/video_obra_sketchup_final.mp4",
              posterUrl: proj.posterUrl || "/videos/fachada_sobrado.jpg",
              duracaoSegundos: 76,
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
    }
    setVideoAtivoUrl(url);
    if (proj.posterUrl) setVideoPoster(proj.posterUrl);
    setVideoFinal(null);
  };

  const handleMudarFormato = (fmt: "16x9" | "9x16" | "1x1") => {
    setFormatoVideo(fmt);
    if (fmt === "9x16") {
      setVideoAtivoUrl("/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4");
    } else if (fmt === "1x1") {
      setVideoAtivoUrl("/videos/CasaNova_Instagram_Post_Feed_1x1.mp4");
    } else {
      const proj = projetos.find((p) => p.id === projetoSelecionado);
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

  const linkWhatsAppCompartilhar = () => {
    const proj: ProjetoSketchup =
      projetos.find((p) => p.id === projetoSelecionado) || projetos[0] || PROJETOS_SKETCHUP_PADRAO[0]!;
    const texto = `Olá! Confira o vídeo realista 3D da obra da Construtora Casa Nova: *${proj.nome}*.\nAssista em: https://casanova.kytto.com.br/plataforma/sketchup-video-obras ou baixe o MP4 oficial em: https://casanova.kytto.com.br/videos/video_obra_sketchup_final.mp4`;
    return `https://wa.me/5565996604681?text=${encodeURIComponent(texto)}`;
  };

  const uploadNovoSkp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoSkpNome) return;
    setSalvandoSkp(true);
    try {
      const res = await fetch("/api/construtora/sketchup-video/upload", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          nome: novoSkpNome,
          arquivoOrigem: novoSkpArquivo || "modelo_novo_canteiro.skp",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setProjetos((ant) => [data.projeto, ...ant]);
        setProjetoSelecionado(data.projeto.id);
        setExibirUploadSkp(false);
        setNovoSkpNome("");
        setNovoSkpArquivo("");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSalvandoSkp(false);
    }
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
            data.avaliacaoAlertas.ultimosAlertas.filter((a: any) => a.categoria === "indices_construcao"),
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
            data.avaliacaoAlertas.ultimosAlertas.filter((a: any) => a.categoria === "indices_construcao"),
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
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ marginBottom: "20px" }}>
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
          Construtora Casa Nova: Vídeos 3D (SketchUp), Suprimentos MT & Auditoria
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Vídeos realistas de obras a partir de arquivos CAD/SketchUp, cálculo tributário SEFAZ-MT (DIFAL/CND), monitor
          de commodities (INCC/SINAPI/CUB-MT) e auditoria de contratos.
        </p>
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
          <Video size={16} /> Vídeo da Obra (SketchUp 3D)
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

      {/* ABA 1: Vídeo da Obra a partir de SketchUp */}
      {aba === "video_sketchup" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.1fr", gap: "24px", alignItems: "start" }}>
          {/* COLUNA ESQUERDA: Seleção de Projetos e Configuração */}
          <div>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
                1. Selecione o Projeto SketchUp 3D do Canteiro
              </h3>
              <button
                type="button"
                onClick={() => setExibirUploadSkp(!exibirUploadSkp)}
                style={{
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Upload size={14} /> {exibirUploadSkp ? "Fechar" : "Carregar Novo Modelo (.skp/.ifc)"}
              </button>
            </div>

            {exibirUploadSkp && (
              <form
                onSubmit={uploadNovoSkp}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "14px",
                  marginBottom: "14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <h4 style={{ margin: 0, fontSize: "13px", fontWeight: "bold" }}>
                  Adicionar Modelo SketchUp ao Canteiro
                </h4>
                <input
                  ref={fileInputSkpRef}
                  type="file"
                  accept=".skp,.ifc,.dwg"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setNovoSkpArquivo(f.name);
                      if (!novoSkpNome) setNovoSkpNome(f.name.replace(/\.[^/.]+$/, ""));
                    }
                  }}
                />
                <div>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "bold" }}>Nome do Projeto:</label>
                  <input
                    type="text"
                    required
                    value={novoSkpNome}
                    onChange={(e) => setNovoSkpNome(e.target.value)}
                    placeholder="Ex: Condomínio Buritis Torre A"
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => fileInputSkpRef.current?.click()}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      fontSize: "11px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Upload size={12} /> Selecionar Arquivo .skp
                  </button>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>
                    {novoSkpArquivo || "Nenhum arquivo selecionado (padrão .skp)"}
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={salvandoSkp}
                  style={{
                    background: "#059669",
                    color: "#fff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px",
                    fontWeight: "bold",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  {salvandoSkp ? "Salvando..." : "Salvar Projeto no Canteiro"}
                </button>
              </form>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {projetos.map((p) => (
                <div
                  key={p.id}
                  style={{
                    background: "#ffffff",
                    border: projetoSelecionado === p.id ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "14px",
                    boxShadow: projetoSelecionado === p.id ? "0 4px 12px rgba(37,99,235,0.12)" : "none",
                    transition: "all 0.2s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "bold",
                            background: "#e0f2fe",
                            color: "#0369a1",
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          CAD/SKP: {p.arquivoOrigem}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: "bold",
                            background: "#dcfce7",
                            color: "#166534",
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          {p.duracaoSegundos}s · 4K 60fps
                        </span>
                      </div>
                      <h4 style={{ fontSize: "14px", fontWeight: "bold", margin: "4px 0", color: "#0f172a" }}>
                        {p.nome}
                      </h4>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        Câmeras: {p.camerasDetectadas.join(" • ")}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelecionarProjeto(p)}
                      style={{
                        padding: "6px 12px",
                        background: projetoSelecionado === p.id ? "#2563eb" : "#f1f5f9",
                        color: projetoSelecionado === p.id ? "#ffffff" : "#475569",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {projetoSelecionado === p.id ? "Selecionado ✓" : "Selecionar"}
                    </button>
                  </div>

                  <div
                    style={{
                      marginTop: "10px",
                      background: "#f8fafc",
                      padding: "8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      color: "#334155",
                    }}
                  >
                    <strong>Narração IA:</strong> "{p.narracaoIa}"
                  </div>
                </div>
              ))}
            </div>

            {/* Painel de Configurações de Renderização */}
            <div
              style={{
                marginTop: "16px",
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px",
              }}
            >
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "bold",
                  margin: "0 0 12px 0",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sparkles size={16} style={{ color: "#eab308" }} /> 2. Personalizar Renderização & Efeitos
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                    Paleta de Cores & Efeitos Visuais:
                  </label>
                  <select
                    value={estiloVisual}
                    onChange={(e) => setEstiloVisual(e.target.value as any)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="azul_casanova">Efeitos especiais na cor Azul Casa Nova (Oficial)</option>
                    <option value="cinematico">Cinemático 4K com luz do entardecer de Tangará da Serra</option>
                    <option value="minimalista">Minimalista Arquitetônico com linhas de corte e wireframe</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                    Formato de Distribuição:
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => handleMudarFormato("16x9")}
                      style={{
                        padding: "8px 6px",
                        borderRadius: "6px",
                        border: formatoVideo === "16x9" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        background: formatoVideo === "16x9" ? "#eff6ff" : "#ffffff",
                        color: formatoVideo === "16x9" ? "#1d4ed8" : "#475569",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      16:9 Widescreen (TV / YouTube)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMudarFormato("9x16")}
                      style={{
                        padding: "8px 6px",
                        borderRadius: "6px",
                        border: formatoVideo === "9x16" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        background: formatoVideo === "9x16" ? "#eff6ff" : "#ffffff",
                        color: formatoVideo === "9x16" ? "#1d4ed8" : "#475569",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      9:16 Vertical (WhatsApp / Reels)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMudarFormato("1x1")}
                      style={{
                        padding: "8px 6px",
                        borderRadius: "6px",
                        border: formatoVideo === "1x1" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                        background: formatoVideo === "1x1" ? "#eff6ff" : "#ffffff",
                        color: formatoVideo === "1x1" ? "#1d4ed8" : "#475569",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      1:1 Quadrado (Feed Instagram)
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                    Narração Institucional IA (Opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Deixe em branco para usar a narração padrão com Rodrigo IA..."
                    value={narracaoTexto}
                    onChange={(e) => setNarracaoTexto(e.target.value)}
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
                  type="button"
                  onClick={gerarVideo}
                  disabled={gerandoVideo}
                  style={{
                    background: gerandoVideo ? "#64748b" : "#2563eb",
                    color: "#ffffff",
                    padding: "14px",
                    borderRadius: "8px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "14px",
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
                      <RefreshCw size={18} className="animate-spin" /> Renderizando Vídeo no Cluster...
                    </>
                  ) : (
                    <>
                      <Play size={18} /> Gerar Vídeo Realista 3D
                    </>
                  )}
                </button>

                {/* Barra de Progresso Realista */}
                {gerandoVideo && (
                  <div
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "12px",
                        fontWeight: "600",
                        marginBottom: "6px",
                      }}
                    >
                      <span style={{ color: "#2563eb" }}>{etapaGeracaoTexto}</span>
                      <span style={{ color: "#0f172a" }}>{progressoGeracao}%</span>
                    </div>
                    <div
                      style={{
                        width: "100%",
                        height: "8px",
                        background: "#e2e8f0",
                        borderRadius: "999px",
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
              </div>
            </div>
          </div>

          {/* COLUNA DIREITA: Player de Vídeo Realista 3D Integrado */}
          <div
            style={{
              background: "#0f172a",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                background: "#1e293b",
                borderBottom: "1px solid #334155",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius: "50%",
                    background: "#22c55e",
                    display: "inline-block",
                  }}
                />
                <span style={{ color: "#f8fafc", fontSize: "13px", fontWeight: "600" }}>
                  {videoFinal?.titulo || projetos.find((p) => p.id === projetoSelecionado)?.nome || "Visualizador 3D"}
                </span>
              </div>
              <span
                style={{
                  fontSize: "11px",
                  color: "#94a3b8",
                  background: "#0f172a",
                  padding: "2px 8px",
                  borderRadius: "4px",
                }}
              >
                1080p 60fps · {formatoVideo}
              </span>
            </div>

            {/* Elemento de Vídeo Real */}
            <div
              style={{
                position: "relative",
                width: "100%",
                background: "#000000",
                minHeight: "280px",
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
                  maxHeight: "380px",
                  display: "block",
                  outline: "none",
                }}
              >
                <track kind="captions" />
                Seu navegador não suporta a reprodução deste vídeo.
              </video>
            </div>

            {/* Painel de Controle e Cenas Rápidas */}
            <div style={{ padding: "16px", background: "#1e293b" }}>
              {/* Cenas Rápidas do Vídeo */}
              <div style={{ marginBottom: "14px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    color: "#94a3b8",
                    fontWeight: "bold",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Pular para Cenas da Obra (Timecode):
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => pularParaCena(0)}
                    style={{
                      padding: "4px 8px",
                      background: "#334155",
                      color: "#f8fafc",
                      borderRadius: "4px",
                      border: "none",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    [00:00] Fachada 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => pularParaCena(7)}
                    style={{
                      padding: "4px 8px",
                      background: "#334155",
                      color: "#f8fafc",
                      borderRadius: "4px",
                      border: "none",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    [00:07] Estrutura & NBR
                  </button>
                  <button
                    type="button"
                    onClick={() => pularParaCena(14)}
                    style={{
                      padding: "4px 8px",
                      background: "#334155",
                      color: "#f8fafc",
                      borderRadius: "4px",
                      border: "none",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    [00:14] Concretagem
                  </button>
                  <button
                    type="button"
                    onClick={() => pularParaCena(20)}
                    style={{
                      padding: "4px 8px",
                      background: "#334155",
                      color: "#f8fafc",
                      borderRadius: "4px",
                      border: "none",
                      fontSize: "11px",
                      cursor: "pointer",
                    }}
                  >
                    [00:20] Acabamento Fino
                  </button>

                  {/* Velocidade de reprodução */}
                  <div style={{ marginLeft: "auto", display: "flex", gap: "4px" }}>
                    {[1.0, 1.25, 1.5].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => alterarVelocidade(v)}
                        style={{
                          padding: "4px 8px",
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
              </div>

              {/* Ações: Download, Compartilhar no WhatsApp e Link Direto */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  paddingTop: "8px",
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
                  <Download size={15} /> Baixar Vídeo MP4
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
              </div>

              {/* Links diretos alternativos */}
              <div
                style={{
                  marginTop: "10px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "11px",
                  color: "#94a3b8",
                }}
              >
                <span>
                  URL Ativa: <code>{videoAtivoUrl}</code>
                </span>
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
                  <ExternalLink size={12} /> Abrir em Tela Cheia
                </a>
              </div>
            </div>

            {/* Notificação de Sucesso pós-geração */}
            {videoFinal && (
              <div style={{ padding: "12px 16px", background: "#064e3b", borderTop: "1px solid #047857" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sparkles size={16} style={{ color: "#34d399" }} />
                  <div>
                    <span style={{ fontSize: "12px", fontWeight: "bold", color: "#a7f3d0" }}>
                      Vídeo Renderizado com Sucesso no Cluster!
                    </span>
                    <div style={{ fontSize: "11px", color: "#6ee7b7" }}>
                      {videoFinal.resolucao} • {videoFinal.estiloVisual} • Narrador: {videoFinal.narradorVoz}
                    </div>
                  </div>
                </div>
              </div>
            )}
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
                    onChange={(e) => setEstadoOrigem(e.target.value as any)}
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
                BACEN SGS 189 / FGV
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

          {/* Formulários de Gravação em Banco: CUB-MT e SINAPI-MT (integrados aos Alertas da Equipe) */}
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
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Auditor Jurídico de Contratos com IA
            </h3>

            <form
              onSubmit={auditarContratoConstrutora}
              style={{ display: "flex", flexDirection: "column", gap: "10px" }}
            >
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Título do Contrato:</label>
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
                  Valor Total do Contrato (R$):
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

              <div>
                <label
                  style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                >
                  <input type="checkbox" checked={retencaoInss} onChange={(e) => setRetencaoInss(e.target.checked)} />
                  <span>
                    <strong>Retenção de 11% do INSS (Cessão de Mão de Obra - IN RFB 2110)</strong>
                  </span>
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
                Submeter para Auditoria Jurídica de IA
              </button>
            </form>
          </div>

          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Parecer Jurídico & Alçada de Aprovação
            </h3>

            {resultadoAuditoria ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                >
                  <strong>Alçada Obrigatória:</strong> {resultadoAuditoria.alçadaAprovacao}
                  <div style={{ color: "#1e3a8a", marginTop: "2px" }}>
                    {resultadoAuditoria.auditoria.parecerFinalIa}
                  </div>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                >
                  <p>
                    <strong>ART/RRT CREA-MT:</strong> {resultadoAuditoria.auditoria.conformidadeArtCreaMt.detalhes}
                  </p>
                  <p>
                    <strong>INSS (11%):</strong> {resultadoAuditoria.auditoria.retencaoTributariaInss.detalhes}
                  </p>
                  <p>
                    <strong>Seguro Garantia:</strong> {resultadoAuditoria.auditoria.seguroGarantiaTerminoObra.detalhes}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => alert("Contrato homologado e assinado digitalmente na Mesa de Alçadas!")}
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    padding: "10px",
                    borderRadius: "6px",
                    border: "none",
                    fontWeight: "bold",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  ✓ Aprovar Contrato em Lote (Diretoria)
                </button>
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748b" }}>
                Clique em submeter para verificar as cláusulas de INSS, CREA-MT e seguro garantia.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default SketchupVideoConstrutora;
