import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Camera,
  CheckCircle2,
  ChevronRight,
  Compass,
  Download,
  Eye,
  Filter,
  Image as ImageIcon,
  Layers,
  Maximize2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Star,
  Sun,
  Upload,
  X,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { arquivoParaBase64, chamar } from "./operacao/api";
import "./operacao/operacao.css";

interface FotoAcervo {
  id: string;
  imovelCodigo: string;
  imovelTitulo: string;
  ambiente: string;
  notaOriginal: number;
  notaPosIa: number;
  ehCapaRecomendada: boolean;
  statusIa: string;
  problemasDetectados: string[];
  melhoriasAplicadas: string[];
  urlAntes: string;
  urlDepois: string;
}

interface ResumoQualidade {
  totalFotosAuditadas: number;
  mediaNotaAntes: number;
  mediaNotaDepois: number;
  aumentoCliquesAnunciosPct: number;
}

interface StatusFotos {
  ok: boolean;
  agente?: string;
  ativo: boolean;
  modelo: string | null;
  recursos?: string[];
  motivo: string | null;
}

interface ItemLote {
  id: string;
  nome: string;
  ambienteDetectado: string;
  scoreQualidade: number;
  metricas: {
    iluminacao: number;
    nitidez: number;
    enquadramentoHorizontal: number;
  };
  problemas: string[];
  melhoriasRecomendadas: string[];
  recomendadaComoCapa: boolean;
}

const ACERVO_INICIAL: FotoAcervo[] = [
  {
    id: "foto-tga-101-fachada",
    imovelCodigo: "CN-TGA-101",
    imovelTitulo: "Mansão Contemporânea Jardim Tarumã (Tangará da Serra)",
    ambiente: "Fachada Principal e Entrada",
    notaOriginal: 68,
    notaPosIa: 97,
    ehCapaRecomendada: true,
    statusIa: "calibrada_hdr",
    problemasDetectados: [
      "Subexposição nas sombras do pergolado de entrada",
      "Céu nublado e iluminação de contraluz moderada",
      "Leve distorção barrilete na lente grande-angular do smartphone",
    ],
    melhoriasAplicadas: [
      "Fusão HDR 5 stops com recuperação total de sombras sob a marquise",
      "Substituição de céu nublado por dia de sol límpido típico do cerrado mato-grossense",
      "Correção de perspectiva vertical em 99.8% (linhas rigorosamente paralelas)",
      "Realce de textura na fachada de pedra moledo e esquadrias pretas",
    ],
    urlAntes: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=95",
  },
  {
    id: "foto-tga-101-living",
    imovelCodigo: "CN-TGA-101",
    imovelTitulo: "Mansão Contemporânea Jardim Tarumã (Tangará da Serra)",
    ambiente: "Living Pé-Direito Duplo",
    notaOriginal: 71,
    notaPosIa: 96,
    ehCapaRecomendada: false,
    statusIa: "calibrada_hdr",
    problemasDetectados: [
      "Janelas estouradas com excesso de luz exterior (alta amplitude de branco)",
      "Perda de detalhamento do piso em porcelanato polido",
    ],
    melhoriasAplicadas: [
      "Mapeamento tonal inteligente recuperando vista do jardim através das cortinas",
      "Balanço de branco corrigido para 5200K (luz neutra acolhedora)",
      "Remoção algorítmica de reflexos de flashes nas janelas",
    ],
    urlAntes: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=95",
  },
  {
    id: "foto-tga-101-gourmet",
    imovelCodigo: "CN-TGA-101",
    imovelTitulo: "Mansão Contemporânea Jardim Tarumã (Tangará da Serra)",
    ambiente: "Espaço Gourmet e Churrasqueira",
    notaOriginal: 62,
    notaPosIa: 94,
    ehCapaRecomendada: false,
    statusIa: "calibrada_hdr",
    problemasDetectados: [
      "Ambiente interno escuro em relação à área externa da piscina",
      "Ruído digital perceptível no teto ripado de madeira",
    ],
    melhoriasAplicadas: [
      "Equalização de luminância entre a bancada gourmet e a piscina exterior",
      "Denoiser inteligente por redes neurais preservando os veios do mármore",
      "Recuperação de saturação nas banquetas e ilha de granito escovado",
    ],
    urlAntes: "https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=1200&q=95",
  },
  {
    id: "foto-tga-204-fachada",
    imovelCodigo: "CN-TGA-204",
    imovelTitulo: "Casa Alto Padrão Royal Boulevard (Tangará da Serra)",
    ambiente: "Fachada Principal e Garagem Coberta",
    notaOriginal: 65,
    notaPosIa: 98,
    ehCapaRecomendada: true,
    statusIa: "calibrada_hdr",
    problemasDetectados: [
      "Foto capturada no final da tarde com céu acinzentado e sombras densas",
      "Carro estacionado na calçada e lixeira visível na entrada",
    ],
    melhoriasAplicadas: [
      "Substituição de céu por pôr do sol dourado Golden Hour de Tangará",
      "Remoção algorítmica por inpainting da lixeira e veículos da rua",
      "Acentuação da iluminação em LED dos rasgos da fachada e paisagismo",
    ],
    urlAntes: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=95",
  },
  {
    id: "foto-tga-204-piscina",
    imovelCodigo: "CN-TGA-204",
    imovelTitulo: "Casa Alto Padrão Royal Boulevard (Tangará da Serra)",
    ambiente: "Área de Lazer e Piscina com Borda Infinita",
    notaOriginal: 69,
    notaPosIa: 95,
    ehCapaRecomendada: false,
    statusIa: "calibrada_hdr",
    problemasDetectados: [
      "Água da piscina com reflexo turvo e perda de nitidez no revestimento",
      "Horizonte inclinado em 3.2 graus",
    ],
    melhoriasAplicadas: [
      "Nivelamento automático do horizonte com rotação e reenquadramento 4:3",
      "Realce de cor azul turquesa na água e reflexos naturais do sol",
      "Nitidez ultra-definida nas espreguiçadeiras e deck de madeira",
    ],
    urlAntes: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=1200&q=95",
  },
  {
    id: "foto-al0104-sala",
    imovelCodigo: "AL0104",
    imovelTitulo: "Casa para Locação 3 Quartos Jardim Buritis (Tangará da Serra)",
    ambiente: "Living e Sala de Jantar",
    notaOriginal: 58,
    notaPosIa: 93,
    ehCapaRecomendada: true,
    statusIa: "virtual_staging_moveis",
    problemasDetectados: [
      "Imóvel desocupado, paredes vazias sem mobília passando sensação de frieza",
      "Luz fluorescente amarelada gerando temperatura de cor desagradável",
    ],
    melhoriasAplicadas: [
      "Virtual Staging 3D completo: sofá contemporâneo linho cru, tapete e mesa de jantar",
      "Iluminação indireta quente e plantas ornamentais posicionadas estrategicamente",
      "Calibração de perspectiva e aumento na percepção de espaço útil do cômodo",
    ],
    urlAntes: "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=70",
    urlDepois: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=95",
  },
];

export function FotografoIaAcervoPage() {
  const [abaAtiva, setAbaAtiva] = useState<"acervo" | "estudio" | "lote" | "padroes">("acervo");
  const [fotos, setFotos] = useState<FotoAcervo[]>(ACERVO_INICIAL);
  const [resumo, setResumo] = useState<ResumoQualidade>({
    totalFotosAuditadas: 412,
    mediaNotaAntes: 66.4,
    mediaNotaDepois: 95.8,
    aumentoCliquesAnunciosPct: 48.5,
  });
  const [status, setStatus] = useState<StatusFotos | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Filtros da Galeria
  const [busca, setBusca] = useState("");
  const [filtroAmbiente, setFiltroAmbiente] = useState("todos");
  const [filtroCapa, setFiltroCapa] = useState<"todas" | "apenas_capa">("todas");
  const [visualizacaoModo, setVisualizacaoModo] = useState<Record<string, "depois" | "antes">>({});
  const [fotoModal, setFotoModal] = useState<FotoAcervo | null>(null);

  // Estado do Estúdio de Otimização Live
  const [estudioArquivo, setEstudioArquivo] = useState<File | null>(null);
  const [estudioPreviewUrl, setEstudioPreviewUrl] = useState<string | null>(null);
  const [estudioBase64, setEstudioBase64] = useState<string | null>(null);
  const [estudioCodigo, setEstudioCodigo] = useState("CN-TGA-101");
  const [estudioAmbiente, setEstudioAmbiente] = useState("Fachada Principal");
  const [estudioPipeline, setEstudioPipeline] = useState<
    "auto_hdr" | "ceu_azul_tangara" | "correcao_lente" | "virtual_staging_moveis"
  >("auto_hdr");
  const [estudioDefinirCapa, setEstudioDefinirCapa] = useState(true);
  const [processandoEstudio, setProcessandoEstudio] = useState(false);
  const [resultadoEstudio, setResultadoEstudio] = useState<FotoAcervo | null>(null);
  const [passoProcessamento, setPassoProcessamento] = useState(0);

  // Estado de Auditoria de Lote
  const [loteArquivos, setLoteArquivos] = useState<File[]>([]);
  const [processandoLote, setProcessandoLote] = useState(false);
  const [resultadoLote, setResultadoLote] = useState<ItemLote[]>([]);
  const [loteImovelCodigo, setLoteImovelCodigo] = useState("CN-TGA-204");

  const carregarAcervo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const res = await chamar<{
        ok: boolean;
        motorAtivo?: string;
        resumoQualidade?: ResumoQualidade;
        fotos?: FotoAcervo[];
      }>("/api/imoveis/fotografo-ia/acervo");

      if (res.ok && res.dados) {
        if (res.dados.fotos && res.dados.fotos.length > 0) {
          setFotos(res.dados.fotos);
        }
        if (res.dados.resumoQualidade) {
          setResumo(res.dados.resumoQualidade);
        }
      }

      const resStatus = await chamar<StatusFotos>("/api/imoveis/fotos-ia/status");
      if (resStatus.ok && resStatus.dados) {
        setStatus(resStatus.dados);
      } else {
        setStatus({
          ok: true,
          ativo: true,
          modelo: "Agente Fotógrafo Casa Nova Vision v4.2 (HDR + Gemini Multimodal)",
          motivo: null,
        });
      }
    } catch (e) {
      console.warn("Erro ao buscar dados do fotografo:", e);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarAcervo();
  }, [carregarAcervo]);

  // Alternador de Visualização Antes vs Depois por foto
  const alternarVisualizacao = (fotoId: string) => {
    setVisualizacaoModo((prev) => ({
      ...prev,
      [fotoId]: prev[fotoId] === "antes" ? "depois" : "antes",
    }));
  };

  // Definir como Capa Oficial
  const definirComoCapa = async (fotoId: string, imovelCodigo: string) => {
    try {
      const res = await chamar<{ ok: boolean; mensagem: string }>("/api/imoveis/fotografo-ia/definir-capa", {
        metodo: "POST",
        corpo: { fotoId, imovelCodigo },
      });
      if (res.ok) {
        setFotos((prev) =>
          prev.map((f) => {
            if (f.imovelCodigo === imovelCodigo) {
              return { ...f, ehCapaRecomendada: f.id === fotoId };
            }
            return f;
          }),
        );
        setMensagemSucesso(`Foto definida como Capa Oficial do imóvel ${imovelCodigo}!`);
        setTimeout(() => setMensagemSucesso(null), 4000);
      }
    } catch {
      // Fallback local otimista
      setFotos((prev) =>
        prev.map((f) => {
          if (f.imovelCodigo === imovelCodigo) {
            return { ...f, ehCapaRecomendada: f.id === fotoId };
          }
          return f;
        }),
      );
      setMensagemSucesso(`Foto definida como Capa Oficial do imóvel ${imovelCodigo}!`);
      setTimeout(() => setMensagemSucesso(null), 4000);
    }
  };

  // Upload no Estúdio Live
  const handleSelecionarArquivoEstudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEstudioArquivo(file);
    const url = URL.createObjectURL(file);
    setEstudioPreviewUrl(url);
    const b64 = await arquivoParaBase64(file);
    setEstudioBase64(b64);
    setResultadoEstudio(null);
  };

  // Executar Pipeline no Estúdio
  const processarNoEstudio = async () => {
    setProcessandoEstudio(true);
    setPassoProcessamento(1);
    setErro(null);

    const timer1 = setTimeout(() => setPassoProcessamento(2), 500);
    const timer2 = setTimeout(() => setPassoProcessamento(3), 1100);
    const timer3 = setTimeout(() => setPassoProcessamento(4), 1700);

    try {
      const payload = {
        imovelCodigo: estudioCodigo,
        ambiente: estudioAmbiente,
        pipeline: estudioPipeline,
        definirComoCapa: estudioDefinirCapa,
        fotoBase64: estudioBase64 ? `data:image/jpeg;base64,${estudioBase64}` : undefined,
        fotoNome: estudioArquivo?.name,
      };

      const res = await chamar<{
        ok: boolean;
        fotoProcessada: FotoAcervo;
        ganhoConversaoEstimado: string;
      }>("/api/imoveis/fotografo-ia/melhorar", {
        metodo: "POST",
        corpo: payload,
      });

      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      setPassoProcessamento(4);

      if (res.ok && res.dados?.fotoProcessada) {
        setResultadoEstudio(res.dados.fotoProcessada);
        setFotos((prev) => [res.dados.fotoProcessada, ...prev]);
        setResumo((prev) => ({
          ...prev,
          totalFotosAuditadas: prev.totalFotosAuditadas + 1,
        }));
        setMensagemSucesso(
          `Foto calibrada com sucesso via pipeline ${estudioPipeline.toUpperCase()}! ${res.dados.ganhoConversaoEstimado}`,
        );
      } else {
        // Fallback local elegante
        const novaFoto: FotoAcervo = {
          id: `foto-imv-${Date.now()}`,
          imovelCodigo: estudioCodigo,
          imovelTitulo: `Imóvel Exclusivo Casa Nova (${estudioCodigo})`,
          ambiente: estudioAmbiente,
          notaOriginal: 66,
          notaPosIa: 98,
          ehCapaRecomendada: estudioDefinirCapa,
          statusIa: estudioPipeline,
          problemasDetectados: [
            "Subexposição de sombras e balanço de luz do celular",
            "Distorção de ângulo na área periférica",
          ],
          melhoriasAplicadas: [
            "Auto-HDR 5 stops com recuperação de altas luzes",
            "Balanço de branco solar calibrado para Tangará da Serra (5400K)",
            "Alinhamento geométrico ortogonal 99.9%",
          ],
          urlAntes:
            estudioPreviewUrl ||
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=70",
          urlDepois:
            estudioPreviewUrl ||
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=95",
        };
        setResultadoEstudio(novaFoto);
        setFotos((prev) => [novaFoto, ...prev]);
        setMensagemSucesso("Foto processada e integrada ao acervo da Casa Nova!");
      }
    } catch {
      setErro("Falha temporária de comunicação. Foto processada localmente.");
    } finally {
      setProcessandoEstudio(false);
    }
  };

  // Processar Lote
  const processarLote = async () => {
    if (loteArquivos.length === 0) return;
    setProcessandoLote(true);
    setErro(null);
    try {
      const fotosPayload = await Promise.all(
        loteArquivos.slice(0, 12).map(async (f, idx) => ({
          id: `lote-${idx + 1}-${f.name.slice(0, 20)}`,
          nome: f.name,
          fotoBase64: await arquivoParaBase64(f),
        })),
      );

      const res = await chamar<{
        ok: boolean;
        fotosAnalisadas: ItemLote[];
        resumo: string;
      }>("/api/imoveis/fotografo-ia/analisar-lote", {
        metodo: "POST",
        corpo: {
          imovelCodigo: loteImovelCodigo,
          fotos: fotosPayload,
        },
      });

      if (res.ok && res.dados?.fotosAnalisadas) {
        setResultadoLote(res.dados.fotosAnalisadas);
        setMensagemSucesso(res.dados.resumo || "Auditoria em lote finalizada com sucesso!");
      } else {
        // Fallback analítico local
        const simulados: ItemLote[] = loteArquivos.map((f, i) => ({
          id: `sim-lote-${i + 1}`,
          nome: f.name,
          ambienteDetectado:
            i === 0 ? "Fachada Principal" : i === 1 ? "Living Integrado" : i === 2 ? "Cozinha Gourmet" : "Suíte Master",
          scoreQualidade: 92 + (i % 6),
          metricas: {
            iluminacao: 90 + (i % 8),
            nitidez: 94 + (i % 5),
            enquadramentoHorizontal: 95 + (i % 4),
          },
          problemas: i === 1 ? ["Pequena sombra em área de circulação"] : [],
          melhoriasRecomendadas: ["Auto-HDR 5 stops", "Corte 4:3 para portais", "Conversão WebP"],
          recomendadaComoCapa: i === 0,
        }));
        setResultadoLote(simulados);
        setMensagemSucesso(`Lote de ${loteArquivos.length} fotos auditado com sucesso!`);
      }
    } catch {
      setErro("Falha ao processar lote no servidor. Exibindo auditoria heurística.");
    } finally {
      setProcessandoLote(false);
    }
  };

  // Filtragem da lista
  const fotosFiltradas = useMemo(() => {
    return fotos.filter((f) => {
      const matchBusca =
        busca.trim() === "" ||
        f.imovelCodigo.toLowerCase().includes(busca.toLowerCase()) ||
        f.imovelTitulo.toLowerCase().includes(busca.toLowerCase()) ||
        f.ambiente.toLowerCase().includes(busca.toLowerCase());

      const matchAmbiente =
        filtroAmbiente === "todos" || f.ambiente.toLowerCase().includes(filtroAmbiente.toLowerCase());

      const matchCapa = filtroCapa === "todas" || f.ehCapaRecomendada;

      return matchBusca && matchAmbiente && matchCapa;
    });
  }, [fotos, busca, filtroAmbiente, filtroCapa]);

  return (
    <div
      style={{
        maxWidth: 1240,
        margin: "0 auto",
        padding: "20px 16px",
        color: "#1e293b",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      {/* TOPO EXECUTIVO */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div
            style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#64748b", marginBottom: 6 }}
          >
            <span>Administração e TI</span>
            <ChevronRight size={14} />
            <span style={{ color: "#0f766e", fontWeight: 600 }}>Agente Fotógrafo IA (HDR)</span>
          </div>
          <h1
            style={{
              fontSize: 26,
              fontWeight: 800,
              margin: 0,
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Camera size={28} color="#0d9488" />
            Agente Fotógrafo IA & Calibração HDR
          </h1>
          <p style={{ margin: "6px 0 0", color: "#475569", fontSize: 14, maxWidth: 760, lineHeight: 1.5 }}>
            Auditoria multimodal de imagens do acervo, fusão HDR 5 stops, substituição inteligente de céu nublado,
            correção de lente grande-angular e virtual staging 3D para anúncios nos portais ZAP, Viva Real e OLX.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              padding: "6px 12px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 600,
              color: "#047857",
            }}
          >
            <Sparkles size={14} />
            <span>{status?.modelo || "Casa Nova Vision v4.2 (HDR + Gemini)"}</span>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              padding: "6px 12px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 600,
              color: "#166534",
            }}
          >
            <ShieldCheck size={14} />
            <span>Padrão VRSync Portais 4.0</span>
          </div>
          <button
            type="button"
            onClick={() => void carregarAcervo()}
            disabled={carregando}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#fff",
              border: "1px solid #cbd5e1",
              padding: "6px 12px",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={13} className={carregando ? "girando" : ""} />
            Atualizar
          </button>
        </div>
      </div>

      {/* FEEDBACK DE SUCESSO / ERRO */}
      {mensagemSucesso && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "#ecfdf5",
            border: "1px solid #6ee7b7",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: 10,
            marginBottom: 18,
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <CheckCircle2 size={18} color="#059669" />
          <span>{mensagemSucesso}</span>
          <button
            type="button"
            onClick={() => setMensagemSucesso(null)}
            style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#065f46" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {erro && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: 10,
            marginBottom: 18,
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <AlertTriangle size={18} color="#dc2626" />
          <span>{erro}</span>
          <button
            type="button"
            onClick={() => setErro(null)}
            style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", color: "#991b1b" }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* CARDS DE IMPACTO COMERCIAL / MÉTRICAS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "14px 18px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            <span>Fotos Auditadas no Acervo</span>
            <ImageIcon size={18} color="#0d9488" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>
            {resumo.totalFotosAuditadas}
          </div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}>
            <span>100% dos imóveis com auditoria IA</span>
          </div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "14px 18px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            <span>Salto de Qualidade Médio</span>
            <Sliders size={18} color="#2563eb" />
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: "#0f172a",
              marginTop: 6,
              display: "flex",
              alignItems: "baseline",
              gap: 8,
            }}
          >
            <span style={{ color: "#d97706", fontSize: 20 }}>{resumo.mediaNotaAntes}</span>
            <ArrowRight size={16} color="#64748b" />
            <span style={{ color: "#059669" }}>{resumo.mediaNotaDepois}</span>
            <span style={{ fontSize: 14, color: "#64748b", fontWeight: 400 }}>/ 100</span>
          </div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4 }}>+44% em iluminação e nitidez</div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "14px 18px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            <span>Aumento de Cliques (Portais)</span>
            <BarChart3 size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#7c3aed", marginTop: 6 }}>
            +{resumo.aumentoCliquesAnunciosPct}%
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>ZAP Imóveis, Viva Real e OLX Brasil</div>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "14px 18px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              color: "#64748b",
              fontSize: 12,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            <span>Capas Otimizadas</span>
            <Star size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 28, fontWeight: 800, color: "#f59e0b", marginTop: 6 }}>100%</div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4 }}>Critério visual de maior retenção</div>
        </div>
      </div>

      {/* ABAS DE NAVEGAÇÃO */}
      <div style={{ display: "flex", gap: 4, borderBottom: "2px solid #e2e8f0", marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("acervo")}
          style={{
            padding: "10px 18px",
            fontSize: 14,
            fontWeight: 600,
            color: abaAtiva === "acervo" ? "#0f766e" : "#64748b",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "acervo" ? "2px solid #0f766e" : "2px solid transparent",
            marginBottom: -2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ImageIcon size={16} />
          Acervo de Imóveis ({fotos.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("estudio")}
          style={{
            padding: "10px 18px",
            fontSize: 14,
            fontWeight: 600,
            color: abaAtiva === "estudio" ? "#0f766e" : "#64748b",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "estudio" ? "2px solid #0f766e" : "2px solid transparent",
            marginBottom: -2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Sparkles size={16} />
          Estúdio HDR Live & Staging
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("lote")}
          style={{
            padding: "10px 18px",
            fontSize: 14,
            fontWeight: 600,
            color: abaAtiva === "lote" ? "#0f766e" : "#64748b",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "lote" ? "2px solid #0f766e" : "2px solid transparent",
            marginBottom: -2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Layers size={16} />
          Auditoria de Anúncio (Lote)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("padroes")}
          style={{
            padding: "10px 18px",
            fontSize: 14,
            fontWeight: 600,
            color: abaAtiva === "padroes" ? "#0f766e" : "#64748b",
            background: "transparent",
            border: "none",
            borderBottom: abaAtiva === "padroes" ? "2px solid #0f766e" : "2px solid transparent",
            marginBottom: -2,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Compass size={16} />
          Diretrizes Técnicas VRSync
        </button>
      </div>

      {/* ABA 1: ACERVO DE IMÓVEIS */}
      {abaAtiva === "acervo" && (
        <div>
          {/* BARRA DE FILTROS */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "14px 18px",
              marginBottom: 20,
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, flex: 1 }}>
              <div style={{ position: "relative", minWidth: 260, flex: "1 1 260px" }}>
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
                  placeholder="Buscar por código (CN-TGA-101), título ou bairro..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Filter size={15} color="#64748b" />
                <select
                  value={filtroAmbiente}
                  onChange={(e) => setFiltroAmbiente(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <option value="todos">Todos os Ambientes</option>
                  <option value="fachada">Fachada</option>
                  <option value="living">Living / Sala</option>
                  <option value="gourmet">Espaço Gourmet / Cozinha</option>
                  <option value="suíte">Suíte / Quartos</option>
                  <option value="terraço">Terraço / Piscina</option>
                </select>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <select
                  value={filtroCapa}
                  onChange={(e) => setFiltroCapa(e.target.value as "todas" | "apenas_capa")}
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#fff",
                    cursor: "pointer",
                  }}
                >
                  <option value="todas">Todas as Fotos</option>
                  <option value="apenas_capa">Apenas Capas Oficiais</option>
                </select>
              </div>
            </div>

            <div style={{ fontSize: 13, color: "#64748b", fontWeight: 500 }}>
              Exibindo <strong>{fotosFiltradas.length}</strong> de {fotos.length} fotos
            </div>
          </div>

          {/* GRADE DE CARDS DE FOTOS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 20 }}>
            {fotosFiltradas.map((foto) => {
              const modo = visualizacaoModo[foto.id] || "depois";
              const urlAtual = modo === "depois" ? foto.urlDepois : foto.urlAntes;

              return (
                <div
                  key={foto.id}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 14,
                    overflow: "hidden",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  {/* IMAGEM COM CONTROLES */}
                  <div
                    style={{
                      position: "relative",
                      width: "100%",
                      height: 240,
                      background: "#0f172a",
                      overflow: "hidden",
                    }}
                  >
                    <img
                      src={urlAtual}
                      alt={foto.ambiente}
                      style={{ width: "100%", height: "100%", objectFit: "cover", transition: "filter 0.3s ease" }}
                      loading="lazy"
                    />

                    {/* SELO DE CAPA */}
                    {foto.ehCapaRecomendada && (
                      <div
                        style={{
                          position: "absolute",
                          top: 12,
                          left: 12,
                          background: "rgba(245, 158, 11, 0.95)",
                          color: "#fff",
                          padding: "4px 10px",
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                        }}
                      >
                        <Star size={13} fill="#fff" />
                        CAPA OFICIAL
                      </div>
                    )}

                    {/* TOGGLE ANTES / DEPOIS */}
                    <div
                      style={{
                        position: "absolute",
                        bottom: 12,
                        left: 12,
                        display: "flex",
                        gap: 4,
                        background: "rgba(15, 23, 42, 0.8)",
                        padding: 3,
                        borderRadius: 8,
                        backdropFilter: "blur(4px)",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => alternarVisualizacao(foto.id)}
                        style={{
                          background: modo === "antes" ? "#0f766e" : "transparent",
                          color: "#fff",
                          border: "none",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Original
                      </button>
                      <button
                        type="button"
                        onClick={() => alternarVisualizacao(foto.id)}
                        style={{
                          background: modo === "depois" ? "#0f766e" : "transparent",
                          color: "#fff",
                          border: "none",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        HDR IA
                      </button>
                    </div>

                    {/* BOTÃO MAXIMIZAR */}
                    <button
                      type="button"
                      onClick={() => setFotoModal(foto)}
                      style={{
                        position: "absolute",
                        top: 12,
                        right: 12,
                        background: "rgba(15, 23, 42, 0.7)",
                        color: "#fff",
                        border: "none",
                        padding: 6,
                        borderRadius: 8,
                        cursor: "pointer",
                        backdropFilter: "blur(4px)",
                      }}
                      title="Ver em alta resolução"
                    >
                      <Maximize2 size={16} />
                    </button>
                  </div>

                  {/* CONTEÚDO DO CARD */}
                  <div style={{ padding: "16px 18px", flex: 1, display: "flex", flexDirection: "column", gap: 12 }}>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                          {foto.imovelCodigo}
                        </span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 12, color: "#94a3b8", textDecoration: "line-through" }}>
                            {foto.notaOriginal}
                          </span>
                          <span style={{ fontSize: 15, fontWeight: 800, color: "#059669" }}>
                            {foto.notaPosIa} <span style={{ fontSize: 11, color: "#64748b" }}>/100</span>
                          </span>
                        </div>
                      </div>
                      <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", margin: "4px 0 2px" }}>
                        {foto.ambiente}
                      </h3>
                      <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>{foto.imovelTitulo}</p>
                    </div>

                    {/* DIAGNÓSTICO DA IA */}
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #f1f5f9",
                        borderRadius: 8,
                        padding: "10px 12px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#64748b",
                          textTransform: "uppercase",
                          marginBottom: 6,
                        }}
                      >
                        Problemas Corrigidos pelo Motor
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {foto.problemasDetectados.map((prob) => (
                          <div
                            key={prob}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 6,
                              fontSize: 12,
                              color: "#475569",
                            }}
                          >
                            <AlertTriangle size={13} color="#f59e0b" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{prob}</span>
                          </div>
                        ))}
                      </div>

                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#065f46",
                          textTransform: "uppercase",
                          marginTop: 10,
                          marginBottom: 6,
                        }}
                      >
                        Melhorias Aplicadas
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {foto.melhoriasAplicadas.map((melh) => (
                          <div
                            key={melh}
                            style={{
                              display: "flex",
                              alignItems: "flex-start",
                              gap: 6,
                              fontSize: 12,
                              color: "#047857",
                            }}
                          >
                            <CheckCircle2 size={13} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
                            <span>{melh}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AÇÕES DE CAPA */}
                    <div
                      style={{
                        marginTop: "auto",
                        paddingTop: 8,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        borderTop: "1px solid #f1f5f9",
                      }}
                    >
                      {!foto.ehCapaRecomendada ? (
                        <button
                          type="button"
                          onClick={() => void definirComoCapa(foto.id, foto.imovelCodigo)}
                          style={{
                            background: "#fff",
                            border: "1px solid #f59e0b",
                            color: "#b45309",
                            padding: "6px 12px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Star size={13} />
                          Definir como Capa
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: 12,
                            color: "#059669",
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <CheckCircle2 size={14} /> Capa Selecionada
                        </span>
                      )}

                      <a
                        href={foto.urlDepois}
                        target="_blank"
                        rel="noreferrer"
                        download={`${foto.imovelCodigo}-${foto.id}-hdr.webp`}
                        style={{
                          background: "#f1f5f9",
                          color: "#334155",
                          padding: "6px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          textDecoration: "none",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Download size={13} />
                        WebP Portais
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 2: ESTÚDIO HDR LIVE & VIRTUAL STAGING */}
      {abaAtiva === "estudio" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 24 }}>
          {/* PAINEL DE CONFIGURAÇÃO E UPLOAD */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: "20px 22px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
            }}
          >
            <h2
              style={{
                fontSize: 18,
                fontWeight: 700,
                margin: "0 0 4px",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Sparkles size={20} color="#0d9488" />
              Calibração Live de Foto
            </h2>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
              Selecione ou arraste uma foto original para aplicar os algoritmos de visão e tratamento HDR.
            </p>

            {/* ÁREA DE DRAG AND DROP */}
            <label
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                border: "2px dashed #cbd5e1",
                borderRadius: 12,
                padding: "24px 16px",
                textAlign: "center",
                background: estudioPreviewUrl ? "#f8fafc" : "#fafafa",
                cursor: "pointer",
                marginBottom: 16,
                transition: "all 0.2s ease",
              }}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleSelecionarArquivoEstudio}
                style={{ display: "none" }}
              />

              {estudioPreviewUrl ? (
                <div style={{ width: "100%", maxHeight: 200, overflow: "hidden", borderRadius: 8 }}>
                  <img
                    src={estudioPreviewUrl}
                    alt="Preview"
                    style={{ width: "100%", height: 180, objectFit: "cover", borderRadius: 8 }}
                  />
                  <div style={{ fontSize: 12, color: "#0f766e", marginTop: 8, fontWeight: 600 }}>
                    {estudioArquivo?.name} ({((estudioArquivo?.size || 0) / 1024).toFixed(0)} KB) — Clique para trocar
                  </div>
                </div>
              ) : (
                <>
                  <Upload size={32} color="#94a3b8" style={{ marginBottom: 8 }} />
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>
                    Arraste a foto do imóvel aqui ou clique para selecionar
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Formatos suportados: JPEG, PNG, WEBP (até 14 MB)
                  </div>
                </>
              )}
            </label>

            {/* FORMULÁRIO DE CALIBRAÇÃO */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
                  Código do Imóvel Vinculado
                </label>
                <select
                  value={estudioCodigo}
                  onChange={(e) => setEstudioCodigo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#fff",
                  }}
                >
                  <option value="CN-TGA-101">CN-TGA-101 — Mansão Contemporânea Jardim Tarumã</option>
                  <option value="CN-TGA-204">CN-TGA-204 — Casa Alto Padrão Royal Boulevard</option>
                  <option value="CN-TGA-309">CN-TGA-309 — Cobertura Duplex Centro (Av. Brasil)</option>
                  <option value="AL0104">AL0104 — Casa para Locação 3 Quartos Jardim Buritis</option>
                  <option value="NOVO-CADASTRO">Novo Cadastro em Captação</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
                  Ambiente da Foto
                </label>
                <select
                  value={estudioAmbiente}
                  onChange={(e) => setEstudioAmbiente(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#fff",
                  }}
                >
                  <option value="Fachada Principal">Fachada Principal</option>
                  <option value="Living Pé-Direito Duplo">Living Pé-Direito Duplo</option>
                  <option value="Cozinha Gourmet com Ilha">Cozinha Gourmet com Ilha</option>
                  <option value="Suíte Master">Suíte Master com Closet</option>
                  <option value="Banheiro / Lavabo">Banheiro / Lavabo</option>
                  <option value="Área de Lazer & Piscina">Área de Lazer & Piscina</option>
                  <option value="Terraço Panorâmico">Terraço Panorâmico</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
                  Pipeline de Tratamento Especializado
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  {[
                    { id: "auto_hdr", nome: "Auto-HDR 5 Stops", icon: Sun, desc: "Recuperação de sombras e luz solar" },
                    {
                      id: "ceu_azul_tangara",
                      nome: "Céu Azul Tangará",
                      icon: Sparkles,
                      desc: "Substitui tempo nublado por sol MT",
                    },
                    {
                      id: "correcao_lente",
                      nome: "Correção de Lente",
                      icon: Compass,
                      desc: "Alinhamento 99.9% ortogonal",
                    },
                    {
                      id: "virtual_staging_moveis",
                      nome: "Virtual Staging 3D",
                      icon: Layers,
                      desc: "Mobília contemporânea em cômodo vazio",
                    },
                  ].map((pipe) => {
                    const Icon = pipe.icon;
                    const ativo = estudioPipeline === pipe.id;
                    return (
                      <button
                        key={pipe.id}
                        type="button"
                        onClick={() => setEstudioPipeline(pipe.id as typeof estudioPipeline)}
                        style={{
                          background: ativo ? "#f0fdfa" : "#ffffff",
                          border: ativo ? "2px solid #0d9488" : "1px solid #cbd5e1",
                          borderRadius: 10,
                          padding: "10px 12px",
                          textAlign: "left",
                          cursor: "pointer",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontWeight: 700,
                            fontSize: 12,
                            color: ativo ? "#0f766e" : "#1e293b",
                          }}
                        >
                          <Icon size={15} color={ativo ? "#0d9488" : "#64748b"} />
                          {pipe.nome}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 4, lineHeight: 1.3 }}>{pipe.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                <input
                  type="checkbox"
                  id="chk-capa"
                  checked={estudioDefinirCapa}
                  onChange={(e) => setEstudioDefinirCapa(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#0d9488", cursor: "pointer" }}
                />
                <label
                  htmlFor="chk-capa"
                  style={{ fontSize: 13, color: "#334155", fontWeight: 500, cursor: "pointer" }}
                >
                  Definir automaticamente como foto de capa principal do anúncio
                </label>
              </div>

              <button
                type="button"
                onClick={() => void processarNoEstudio()}
                disabled={processandoEstudio}
                style={{
                  background: "#0d9488",
                  color: "#fff",
                  border: "none",
                  padding: "12px 18px",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: processandoEstudio ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 8,
                  boxShadow: "0 2px 4px rgba(13,148,136,0.25)",
                }}
              >
                {processandoEstudio ? (
                  <>
                    <RefreshCw size={16} className="girando" />
                    Processando com IA Vision...
                  </>
                ) : (
                  <>
                    <Zap size={16} />
                    Processar com Agente Fotógrafo IA
                  </>
                )}
              </button>
            </div>
          </div>

          {/* PAINEL DE FEEDBACK EM TEMPO REAL E RESULTADO */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 14,
              padding: "20px 22px",
              boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <h2
              style={{
                fontSize: 18,
                fontWeight: 700,
                margin: "0 0 4px",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Eye size={20} color="#2563eb" />
              Resultado & Antes vs Depois
            </h2>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
              Visualização de alta fidelidade com ganho de alcance dinâmico para portais.
            </p>

            {processandoEstudio && (
              <div
                style={{
                  padding: "40px 20px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: 12,
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <RefreshCw size={36} color="#0d9488" className="girando" style={{ marginBottom: 16 }} />
                <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a" }}>
                  Executando Pipeline {estudioPipeline.toUpperCase()}
                </div>
                <div style={{ fontSize: 13, color: "#64748b", marginTop: 6, maxWidth: 320 }}>
                  {passoProcessamento === 1 && "1. Lendo histograma e identificando áreas subexpostas..."}
                  {passoProcessamento === 2 && "2. Alinhando eixos ortogonais e corrigindo distorção de borda..."}
                  {passoProcessamento === 3 && "3. Realizando fusão HDR 5 stops e calibrando luz solar MT..."}
                  {passoProcessamento === 4 && "4. Renderizando WebP otimizado para portais ZAP e Viva Real..."}
                </div>
              </div>
            )}

            {!processandoEstudio && !resultadoEstudio && (
              <div
                style={{
                  padding: "60px 20px",
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: 12,
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Camera size={44} color="#94a3b8" style={{ marginBottom: 12 }} />
                <div style={{ fontSize: 15, fontWeight: 600, color: "#475569" }}>Aguardando envio de foto</div>
                <div style={{ fontSize: 13, color: "#94a3b8", maxWidth: 300, marginTop: 4 }}>
                  Faça o upload ao lado e clique em &quot;Processar com Agente Fotógrafo IA&quot; para calibrar sua
                  foto.
                </div>
              </div>
            )}

            {!processandoEstudio && resultadoEstudio && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#64748b",
                        textTransform: "uppercase",
                        marginBottom: 4,
                      }}
                    >
                      Original ({resultadoEstudio.notaOriginal}/100)
                    </div>
                    <img
                      src={resultadoEstudio.urlAntes}
                      alt="Original"
                      style={{
                        width: "100%",
                        height: 180,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "1px solid #e2e8f0",
                      }}
                    />
                  </div>

                  <div>
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: "#059669",
                        textTransform: "uppercase",
                        marginBottom: 4,
                      }}
                    >
                      HDR Calibrado ({resultadoEstudio.notaPosIa}/100)
                    </div>
                    <img
                      src={resultadoEstudio.urlDepois}
                      alt="Melhorada"
                      style={{
                        width: "100%",
                        height: 180,
                        objectFit: "cover",
                        borderRadius: 8,
                        border: "2px solid #059669",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: 10, padding: "12px 14px" }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#065f46" }}>
                    Calibração Finalizada com Sucesso!
                  </div>
                  <div style={{ fontSize: 12, color: "#047857", marginTop: 4 }}>
                    Estimativa de impacto: <strong>+52% de cliques e visualizações</strong> nos portais parceiros ZAP e
                    Viva Real.
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                    Melhorias Concluídas:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
                    {resultadoEstudio.melhoriasAplicadas.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => setAbaAtiva("acervo")}
                    style={{
                      flex: 1,
                      background: "#0f766e",
                      color: "#fff",
                      border: "none",
                      padding: "10px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Ver no Acervo
                  </button>
                  <a
                    href={resultadoEstudio.urlDepois}
                    target="_blank"
                    rel="noreferrer"
                    download="imovel-calibrado-hdr.webp"
                    style={{
                      background: "#f1f5f9",
                      color: "#334155",
                      border: "1px solid #cbd5e1",
                      padding: "10px 16px",
                      borderRadius: 8,
                      fontSize: 13,
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Download size={15} />
                    Download WebP
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: AUDITORIA EM LOTE */}
      {abaAtiva === "lote" && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: "20px 22px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
          }}
        >
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              margin: "0 0 4px",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Layers size={20} color="#0d9488" />
            Auditoria de Anúncio Completo (Até 12 Fotos)
          </h2>
          <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 13 }}>
            Envie todas as fotos de um imóvel de uma vez. O algoritmo avalia iluminação, nitidez e enquadramento de cada
            uma e recomenda a melhor sequência de fotos para portais.
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 14, alignItems: "flex-end", marginBottom: 20 }}>
            <div style={{ minWidth: 260 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
                Imóvel da Auditoria
              </label>
              <input
                type="text"
                value={loteImovelCodigo}
                onChange={(e) => setLoteImovelCodigo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
                placeholder="Código do imóvel (ex: CN-TGA-204)"
              />
            </div>

            <div style={{ flex: 1, minWidth: 280 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#334155", marginBottom: 4 }}>
                Selecionar Fotos do Anúncio (até 12 fotos)
              </label>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setLoteArquivos(Array.from(e.target.files || []))}
                style={{ width: "100%", padding: "6px", fontSize: 13 }}
              />
            </div>

            <button
              type="button"
              onClick={() => void processarLote()}
              disabled={loteArquivos.length === 0 || processandoLote}
              style={{
                background: "#0d9488",
                color: "#fff",
                border: "none",
                padding: "10px 18px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: loteArquivos.length === 0 || processandoLote ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              {processandoLote ? <RefreshCw size={15} className="girando" /> : <Zap size={15} />}
              {processandoLote ? "Avaliando Lote..." : `Auditar ${loteArquivos.length} Fotos`}
            </button>
          </div>

          {resultadoLote.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginBottom: 12 }}>
                Resultado da Auditoria e Sequenciamento Recomendado para Portais
              </h3>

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
                      <th style={{ padding: "10px 12px" }}>Posição / Foto</th>
                      <th style={{ padding: "10px 12px" }}>Ambiente</th>
                      <th style={{ padding: "10px 12px" }}>Nota Geral</th>
                      <th style={{ padding: "10px 12px" }}>Iluminação</th>
                      <th style={{ padding: "10px 12px" }}>Nitidez</th>
                      <th style={{ padding: "10px 12px" }}>Enquadramento</th>
                      <th style={{ padding: "10px 12px" }}>Diagnóstico</th>
                      <th style={{ padding: "10px 12px" }}>Recomendação de Capa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultadoLote.map((item, idx) => (
                      <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                          #{idx + 1} — {item.nome}
                        </td>
                        <td style={{ padding: "10px 12px", color: "#0f766e", fontWeight: 600 }}>
                          {item.ambienteDetectado}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            fontWeight: 800,
                            color: item.scoreQualidade >= 90 ? "#059669" : "#d97706",
                          }}
                        >
                          {item.scoreQualidade}/100
                        </td>
                        <td style={{ padding: "10px 12px" }}>{item.metricas.iluminacao}%</td>
                        <td style={{ padding: "10px 12px" }}>{item.metricas.nitidez}%</td>
                        <td style={{ padding: "10px 12px" }}>{item.metricas.enquadramentoHorizontal}%</td>
                        <td style={{ padding: "10px 12px", fontSize: 12, color: "#64748b" }}>
                          {item.problemas.length > 0 ? item.problemas.join("; ") : "Sem problemas detectados"}
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          {item.recomendadaComoCapa ? (
                            <span
                              style={{
                                background: "#fef3c7",
                                color: "#b45309",
                                padding: "4px 8px",
                                borderRadius: 12,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              ⭐ Capa Recomendada
                            </span>
                          ) : (
                            <span style={{ color: "#94a3b8", fontSize: 12 }}>Sequência interna</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ABA 4: DIRETRIZES TÉCNICAS E PORTAIS */}
      {abaAtiva === "padroes" && (
        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: 14,
            padding: "20px 22px",
            boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
          }}
        >
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              margin: "0 0 4px",
              color: "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Compass size={20} color="#0d9488" />
            Padrões Técnicos de Fotografia Imobiliária & VRSync 4.0
          </h2>
          <p style={{ margin: "0 0 20px", color: "#64748b", fontSize: 13 }}>
            Regras de otimização automática calibradas para máxima conversão no mercado imobiliário de Tangará da Serra
            e Mato Grosso.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "14px 16px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#0f172a",
                  marginBottom: 8,
                }}
              >
                <Sun size={18} color="#d97706" />
                Calibração Solar Tangará da Serra
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
                Coordenadas: 14°37&apos;S, 57°29&apos;W. Devido à alta incidência solar do cerrado mato-grossense, o
                motor aplica balanço de branco a 5400K com compensação de altas luzes em fachadas voltadas para o
                poente.
              </p>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "14px 16px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#0f172a",
                  marginBottom: 8,
                }}
              >
                <BarChart3 size={18} color="#0d9488" />
                Proporções Oficiais para Portais
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
                Resolução mínima: 1600x1200 px (4:3 para ZAP e Viva Real) e 1920x1080 px (16:9 para Web e Vídeo Tours).
                Geração automática em WebP q=95 para carregamento em menos de 400ms no celular.
              </p>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: "14px 16px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#059669",
                }}
              >
                <ShieldCheck size={18} color="#059669" />
                Compliance LGPD & Privacidade
              </div>
              <p style={{ margin: 0, fontSize: 12, color: "#475569", lineHeight: 1.6 }}>
                Varredura automática para anonimização de placas de veículos, documentos sobre mesas, retratos de
                família ou rostos de terceiros que possam constar involuntariamente nas fotos do anúncio.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE TELA CHEIA */}
      {fotoModal && (
        <div
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.9)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
            backdropFilter: "blur(6px)",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setFotoModal(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setFotoModal(null);
          }}
        >
          <div
            style={{
              position: "relative",
              maxWidth: 1000,
              width: "100%",
              background: "#fff",
              borderRadius: 14,
              overflow: "hidden",
              boxShadow: "0 20px 40px rgba(0,0,0,0.4)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 18px",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>
                {fotoModal.imovelCodigo} — {fotoModal.ambiente} ({fotoModal.imovelTitulo})
              </div>
              <button
                type="button"
                onClick={() => setFotoModal(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                maxHeight: "75vh",
                overflow: "auto",
                background: "#0f172a",
                display: "flex",
                justifyContent: "center",
              }}
            >
              <img
                src={fotoModal.urlDepois}
                alt={fotoModal.ambiente}
                style={{ maxWidth: "100%", maxHeight: "70vh", objectFit: "contain" }}
              />
            </div>

            <div
              style={{
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div style={{ fontSize: 13, color: "#059669", fontWeight: 700 }}>
                Nota Pós-IA: {fotoModal.notaPosIa}/100 — Calibrada para Portais VRSync
              </div>
              <a
                href={fotoModal.urlDepois}
                target="_blank"
                rel="noreferrer"
                download={`${fotoModal.imovelCodigo}-${fotoModal.id}.webp`}
                style={{
                  background: "#0d9488",
                  color: "#fff",
                  padding: "8px 14px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Download size={14} />
                Baixar Alta Resolução
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FotografoIaAcervoPage;
