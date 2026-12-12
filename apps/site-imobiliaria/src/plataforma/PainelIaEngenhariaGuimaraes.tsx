import {
  AlertTriangle,
  Bot,
  Brain,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Cpu,
  FileCheck2,
  FileSearch,
  FileText,
  HardHat,
  Play,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";

// Definições de Modelos e Categorias
interface ModeloIaView {
  id: string;
  nome: string;
  provedor: string;
  categoria: string;
  licenca: string;
  hospedagemGcp: string;
  custoTokenExibicao: string;
  contextoMaximoTokens: number;
  suportaVisao: boolean;
  suportaRaciocinioPassoAPasso: boolean;
  status: string;
  especialidade: string;
}

interface MensagemChat {
  id: string;
  remetente: "usuario" | "ia";
  modeloUtilizado?: string;
  texto: string;
  raciocinioPensamento?: string;
  tokensEntrada?: number;
  tokensSaida?: number;
  tempoRespostaMs?: number;
  dataHora: string;
}

const MODELOS_PADRAO_FALLBACK: ModeloIaView[] = [
  {
    id: "gemini-2.5-flash",
    nome: "Google Gemini 2.5 Flash (GCP Free Tier)",
    provedor: "google_gemini",
    categoria: "free_tier_gcp",
    licenca: "Google AI Free Tier (15 RPM / 1M TPM)",
    hospedagemGcp: "GCP Vertex AI & AI Studio Native",
    custoTokenExibicao: "R$ 0,00 (GCP Free Tier)",
    contextoMaximoTokens: 1000000,
    suportaVisao: true,
    suportaRaciocinioPassoAPasso: false,
    status: "ativo",
    especialidade:
      "Multimodalidade nativa para plantas técnicas DWG/DXF, modelos BIM (IFC) e grandes memoriais até 500 MB sem custo.",
  },
  {
    id: "deepseek-r1-open",
    nome: "DeepSeek-R1 (Open Reasoning · MIT)",
    provedor: "gcp_vertex_open",
    categoria: "open_weights",
    licenca: "MIT (Open Source Irrestrita)",
    hospedagemGcp: "GCP Vertex AI Model Garden / Cloud Run",
    custoTokenExibicao: "R$ 0,00 (Open Weights / Free)",
    contextoMaximoTokens: 128000,
    suportaVisao: false,
    suportaRaciocinioPassoAPasso: true,
    status: "ativo",
    especialidade:
      "Raciocínio analítico passo a passo (<think>), auditoria tributária SEFAZ-MT (DIFAL), minutas contratuais e cálculos complexos.",
  },
  {
    id: "llama-3-3-70b-instruct",
    nome: "Meta Llama 3.3 70B Instruct (Open Model)",
    provedor: "gcp_vertex_open",
    categoria: "open_weights",
    licenca: "Llama 3.3 Community License",
    hospedagemGcp: "GCP Vertex AI Model Garden",
    custoTokenExibicao: "R$ 0,00 (Open Weights / Free)",
    contextoMaximoTokens: 128000,
    suportaVisao: false,
    suportaRaciocinioPassoAPasso: true,
    status: "ativo",
    especialidade:
      "Negociação de compras de grande porte, orçamentação e análise sintática de minutas imobiliárias e de empreitada.",
  },
  {
    id: "gemma-2-27b-it",
    nome: "Google Gemma 2 27B-IT (Open Model Google)",
    provedor: "gcp_vertex_open",
    categoria: "open_weights",
    licenca: "Gemma Open Terms (Google Open Weights)",
    hospedagemGcp: "GCP Vertex AI Model Garden",
    custoTokenExibicao: "R$ 0,00 (Open Weights / Free)",
    contextoMaximoTokens: 8192,
    suportaVisao: false,
    suportaRaciocinioPassoAPasso: false,
    status: "ativo",
    especialidade:
      "Líder em língua portuguesa para especificações de engenharia civil, laudos de canteiro e normas regulamentadoras ABNT/NR-18.",
  },
  {
    id: "gpt-6-luna",
    nome: "OpenAI GPT-6 Luna (Benchmarking Comercial)",
    provedor: "openai",
    categoria: "comercial_benchmarking",
    licenca: "Proprietária (Benchmarking de Alta Precisão)",
    hospedagemGcp: "API Gateway Externa / Cloud Run Proxy",
    custoTokenExibicao: "R$ 0,55 / 1M tokens",
    contextoMaximoTokens: 1050000,
    suportaVisao: true,
    suportaRaciocinioPassoAPasso: false,
    status: "ativo",
    especialidade:
      "Modelo de referência proprietário utilizado como baseline de precisão para auditoria de LLMs abertas.",
  },
  {
    id: "mistral-nemo-12b",
    nome: "Mistral NeMo 12B Instruct (Open Model)",
    provedor: "gcp_vertex_open",
    categoria: "open_weights",
    licenca: "Apache 2.0 (Open Source)",
    hospedagemGcp: "GCP Vertex AI Model Garden",
    custoTokenExibicao: "R$ 0,00 (Open Weights / Free)",
    contextoMaximoTokens: 128000,
    suportaVisao: false,
    suportaRaciocinioPassoAPasso: false,
    status: "ativo",
    especialidade: "Triagem ultrarrápida de cotações de mercado, SLA de frete para Tangará da Serra e menor TCO.",
  },
];

const PROMPTS_RAPIDOS = [
  {
    titulo: "🏢 Equalização Concreto & Aço CA-50",
    modeloSugerido: "deepseek-r1-open",
    texto:
      "Equalize a compra de 120 m³ de Concreto Usinado Fck 30 MPa (R$ 510,00/m³ com frete para Tangará da Serra) e 14.000 kg de Aço CA-50 barras de 12 metros, considerando perdas de corte de 8% e testes de rompimento de corpos de prova aos 7, 14 e 28 dias conforme a NBR 6118.",
  },
  {
    titulo: "⚖️ Auditoria DIFAL 10% SEFAZ-MT",
    modeloSugerido: "deepseek-r1-open",
    texto:
      "Audite a viabilidade fiscal de adquirir R$ 180.000,00 em tubos e conexões hidrossanitárias Tigre diretamente da fábrica em Joinville - SC (alíquota interestadual de 7%) versus comprar de atacadista em Cuiabá - MT (com ICMS interno já recolhido), considerando o DIFAL de 10% da SEFAZ-MT e frete rodoviário até Tangará da Serra.",
  },
  {
    titulo: "📐 Requisitos NBR 6118 & NBR 15575",
    modeloSugerido: "gemma-2-27b-it",
    texto:
      "Apresente os requisitos mandatórios da NBR 6118 (estruturas de concreto) e NBR 15575 (desempenho acústico e térmico de vedações verticais) aplicáveis a um edifício residencial multifamiliar de 4 pavimentos construído em Tangará da Serra - MT.",
  },
  {
    titulo: "📜 Cláusula de Garantia Decenal & ART",
    modeloSugerido: "llama-3-3-70b-instruct",
    texto:
      "Redija a cláusula contratual de responsabilidade técnica e garantia legal de 5 anos (Código Civil art. 618) para contrato de empreitada global da Guimarães Construtora, vinculando as Anotações de Responsabilidade Técnica (ART/CREA-MT) aos projetos executivos e manuais do proprietário.",
  },
  {
    titulo: "📊 Diagnóstico Curva S & Aceleração EVM",
    modeloSugerido: "gemini-2.5-flash",
    texto:
      "Nossa obra do Residencial Belvedere apresenta no Mês 4 um Valor Planejado (VP) de R$ 380.000,00, Valor Agregado (VA) de R$ 325.000,00 e Custo Realizado (CR) de R$ 345.000,00. Calcule o IDP, IDC, VPR e VC, forneça o diagnóstico de desempenho e elabore um plano de ação para recuperação do caminho crítico na etapa de estrutura.",
  },
  {
    titulo: "👷 Plano de Segurança e NR-18 Canteiro",
    modeloSugerido: "gemma-2-27b-it",
    texto:
      "Elabore as diretrizes do Programa de Gerenciamento de Riscos (PGR) e Plano de Trabalho em Altura conforme a Norma Regulamentadora NR-18 para a fase de montagem de formas e armações da laje do segundo pavimento, incluindo EPIs obrigatórios, linhas de vida e proteção de periferia.",
  },
];

export default function PainelIaEngenhariaGuimaraes() {
  const [abaAtiva, setAbaAtiva] = useState<"chat" | "memorial" | "tributario" | "rdo" | "video" | "modelos">("chat");
  const [modelos, setModelos] = useState<ModeloIaView[]>(MODELOS_PADRAO_FALLBACK);
  const [modeloSelecionadoId, setModeloSelecionadoId] = useState<string>("gemini-2.5-flash");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucessoMsg, setSucessoMsg] = useState<string | null>(null);

  // Estados do Chat Copiloto
  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: "boas-vindas",
      remetente: "ia",
      modeloUtilizado: "Google Gemini 2.5 Flash & DeepSeek-R1",
      texto:
        "Olá, Engenheiro! Sou o **Copiloto de Inteligência Artificial da Guimarães Construtora**.\n\nEstou conectado ao **Google Cloud Platform (GCP)** com acesso nativo aos modelos de alta performance: **Gemini 2.5 Flash** (Free Tier 1M contexto), **DeepSeek-R1** (raciocínio analítico passo a passo), **Llama 3.3 70B** e **Gemma 2 27B**.\n\nPosso auditar cotações de materiais, analisar tributação SEFAZ-MT (DIFAL 10%), decompor memoriais em CPUs analíticas da construtora, validar conformidade com normas ABNT e calcular índices de Curva S / EVM. Como posso auxiliar hoje?",
      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [inputPrompt, setInputPrompt] = useState("");
  const [pensamentoAbertoId, setPensamentoAbertoId] = useState<string | null>("boas-vindas");

  // Estados do Analisador de Memorial
  const [memorialTexto, setMemorialTexto] = useState(
    `PROJETO RESIDENCIAL BELVEDERE - TANGARÁ DA SERRA / MT
Área Construída: 135,00 m² em alvenaria convencional sobre terreno plano de 360,00 m².
Fundações: Estacas brocas escavadas Ø 25 cm profundidade 4,0 m, vigas baldrames em concreto Fck 25 MPa impermeabilizadas com emulsão asfáltica.
Superestrutura: Pilares e vigas em concreto armado Fck 30 MPa usinado, laje pré-moldada treliçada H12 com capeamento de 5 cm.
Fechamentos: Alvenaria de blocos cerâmicos furados 9x19x19 cm assentados com argamassa mista 1:2:8.
Revestimentos: Chapisco traço 1:3 e reboco paulista interno e externo traço 1:4. Piso porcelanato polido 84x84 cm retificado classe A com argamassa AC-III.
Cobertura: Estrutura metálica leve em aço galvanizado e telhas termoacústicas tipo sanduíche PIR 30 mm.
Instalações: Tubulações e conexões soldáveis em PVC Tigre para água fria com reservatório de 2.000 L; fiação antichama em cobre com barramento trifásico e disjuntores DIN termomagnéticos.
Pintura: Acrílica acetinada sobre massa corrida em paredes internas e textura acrílica hidro-repelente externa.`,
  );
  const [resultadoMemorial, setResultadoMemorial] = useState<string | null>(null);

  // Estados do Auditor Fiscal SEFAZ-MT
  const [tributarioInsumo, setTributarioInsumo] = useState("Aço CA-50 Gerdau 10mm (Barra 12m)");
  const [tributarioValorCentavos, setTributarioValorCentavos] = useState(8500000); // R$ 85.000,00
  const [tributarioUfOrigem, setTributarioUfOrigem] = useState("SP");
  const [tributarioTipoCompra, setTributarioTipoCompra] = useState<
    "mercado_interno_mt" | "interestadual_sul_sudeste" | "interestadual_outros"
  >("interestadual_sul_sudeste");
  const [resultadoTributario, setResultadoTributario] = useState<string | null>(null);

  // Estados do RDO IA
  const [rdoObraNome, setRdoObraNome] = useState("Residencial Belvedere - Lote 12");
  const [rdoEtapa, setRdoEtapa] = useState("Estrutura e Concretagem de Vigas e Pilares");
  const [rdoClimaManha, setRdoClimaManha] = useState("Ensolarado (26°C)");
  const [rdoClimaTarde, setRdoClimaTarde] = useState("Parcialmente Nublado com pancada rápida (31°C)");
  const [rdoEfetivo, setRdoEfetivo] = useState(16);
  const [rdoServicos, setRdoServicos] = useState(
    "Montagem de formas de compensado resinado 12mm das vigas V-101 a V-108 do pavimento superior; colocação de armaduras positivas e estribos de aço CA-50; posicionamento de espaçadores plásticos tipo cadeirinha para garantia de cobrimento de 2,5 cm; passagem de eletrodutos corrugados reforçados nas vigas.",
  );
  const [rdoOcorrencias, setRdoOcorrencias] = useState(
    "Entrega de cimento e areia lavada Sepotuba realizada às 08h30 sem avarias; conferência de NFe nº 48.912 realizada e liberada. Nenhum acidente registrado no dia.",
  );
  const [resultadoRdo, setResultadoRdo] = useState<string | null>(null);

  // Estados do Estúdio de Vídeo Canteiro
  const [videoObraNome, setVideoObraNome] = useState("Residencial Belvedere");
  const [videoEstagio, setVideoEstagio] = useState("Lançamento e Fundação");
  const [resultadoVideo, setResultadoVideo] = useState<string | null>(null);

  // Carrega catálogo de modelos do backend
  useEffect(() => {
    let ativo = true;
    async function carregarModelos() {
      try {
        const mods = await api.construtora.ia.modelos.query();
        if (ativo && mods && mods.length > 0) {
          setModelos(
            mods.map((m) => ({
              id: m.id,
              nome: m.nome,
              provedor: m.provedor,
              categoria: m.categoria || "open_weights",
              licenca: m.licenca || "Open Source",
              hospedagemGcp: m.hospedagemGcp || "GCP Vertex AI",
              custoTokenExibicao: m.custoTokenExibicao || "R$ 0,00",
              contextoMaximoTokens: m.contextoMaximoTokens,
              suportaVisao: m.suportaVisao,
              suportaRaciocinioPassoAPasso: !!m.suportaRaciocinioPassoAPasso,
              status: m.status,
              especialidade: m.especialidade,
            })),
          );
        }
      } catch (_e) {
        // Fallback gracioso para catálogo local
      }
    }
    carregarModelos();
    return () => {
      ativo = false;
    };
  }, []);

  // Enviar Prompt no Chat Copiloto
  async function lidarEnvioChat(e?: FormEvent) {
    if (e) e.preventDefault();
    const promptLimpo = inputPrompt.trim();
    if (!promptLimpo || carregando) return;

    const novaMensagemUsuario: MensagemChat = {
      id: `msg-${Date.now()}`,
      remetente: "usuario",
      texto: promptLimpo,
      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };

    setMensagens((prev) => [...prev, novaMensagemUsuario]);
    setInputPrompt("");
    setCarregando(true);
    setErro(null);

    const inicio = performance.now();

    try {
      const resp = await api.construtora.ia.executar.mutate({
        prompt: promptLimpo,
        modeloId: modeloSelecionadoId,
        temperatura: 0.3,
        maxTokens: 2500,
      });

      const fim = performance.now();
      const respostaIa: MensagemChat = {
        id: `resp-${Date.now()}`,
        remetente: "ia",
        modeloUtilizado: resp.modeloUtilizado || modeloSelecionadoId,
        texto: resp.texto,
        raciocinioPensamento: resp.raciocinioPensamento,
        tokensEntrada: resp.tokensEntrada,
        tokensSaida: resp.tokensSaida,
        tempoRespostaMs: Math.round(fim - inicio),
        dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      };

      setMensagens((prev) => [...prev, respostaIa]);
      if (resp.raciocinioPensamento) {
        setPensamentoAbertoId(respostaIa.id);
      }
    } catch (err) {
      setErro(`Falha na inferência de IA: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }

  // Analisar Memorial com IA
  async function lidarAnalisarMemorial() {
    if (!memorialTexto.trim() || carregando) return;
    setCarregando(true);
    setErro(null);
    setResultadoMemorial(null);

    try {
      const resp = await api.construtora.ia.analisarMemorial.mutate({
        textoMemorial: memorialTexto,
        modeloId: modeloSelecionadoId,
      });
      setResultadoMemorial(resp.texto);
      setSucessoMsg("Memorial Descritivo processado com sucesso!");
    } catch (err) {
      setErro(`Erro ao analisar memorial: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }

  // Auditar Tributação SEFAZ-MT com IA
  async function lidarAuditarTributario() {
    if (carregando) return;
    setCarregando(true);
    setErro(null);
    setResultadoTributario(null);

    try {
      const resp = await api.construtora.ia.auditarTributarioSefazMt.mutate({
        insumoNome: tributarioInsumo,
        valorCentavos: tributarioValorCentavos,
        ufOrigem: tributarioUfOrigem,
        tipoCompra: tributarioTipoCompra,
      });
      setResultadoTributario(resp.texto);
      setSucessoMsg("Auditoria fiscal concluída com sucesso!");
    } catch (err) {
      setErro(`Erro na auditoria tributária: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }

  // Gerar RDO com IA
  async function lidarGerarRdo() {
    if (carregando) return;
    setCarregando(true);
    setErro(null);
    setResultadoRdo(null);

    try {
      const resp = await api.construtora.ia.gerarRdoIa.mutate({
        obraNome: rdoObraNome,
        etapaAtual: rdoEtapa,
        climaManha: rdoClimaManha,
        climaTarde: rdoClimaTarde,
        efetivoTotal: rdoEfetivo,
        servicosExecutados: rdoServicos,
        ocorrenciasGerais: rdoOcorrencias,
      });
      setResultadoRdo(resp.texto);
      setSucessoMsg("Relatório Diário de Obra (RDO) gerado com sucesso!");
    } catch (err) {
      setErro(`Erro ao gerar RDO: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }

  // Gerar Roteiro de Vídeo com IA
  async function lidarGerarRoteiroVideo() {
    if (carregando) return;
    setCarregando(true);
    setErro(null);
    setResultadoVideo(null);

    try {
      const resp = await api.construtora.ia.gerarRoteiroVideo.mutate({
        obraNome: videoObraNome,
        estagio: videoEstagio,
        insumosPrincipais: ["Concreto Usinado Fck 30 MPa", "Aço CA-50 Gerdau", "Porcelanato 84x84 Polido"],
        formato: "16:9_landscape",
      });
      setResultadoVideo(
        JSON.stringify(
          {
            titulo: resp.titulo,
            estagio: resp.estagioObra,
            duracao: `${resp.duracaoTotalSegundos} segundos`,
            modeloGeracaoVisual: resp.modeloGeracaoVisual,
            trilhaSonora: resp.audioTrilhaEstilo,
            direcaoArteIa: resp.parecerDirecaoIa,
            cenas: resp.cenas,
          },
          null,
          2,
        ),
      );
      setSucessoMsg("Roteiro cinematográfico de obra gerado com sucesso!");
    } catch (err) {
      setErro(`Erro ao gerar roteiro: ${mensagemErro(err)}`);
    } finally {
      setCarregando(false);
    }
  }

  // Copiar texto para o clipboard
  function copiarParaClipboard(texto: string, label: string) {
    navigator.clipboard.writeText(texto);
    setSucessoMsg(`${label} copiado para a área de transferência!`);
    setTimeout(() => setSucessoMsg(null), 3000);
  }

  const modeloAtualInfo: ModeloIaView =
    modelos.find((m) => m.id === modeloSelecionadoId) || MODELOS_PADRAO_FALLBACK[0]!;

  return (
    <div style={{ padding: "24px 32px", maxWidth: 1400, margin: "0 auto", color: "#1e293b", fontFamily: "sans-serif" }}>
      {/* CABEÇALHO OFICIAL GUIMARÃES CONSTRUTORA */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1a2f4c 100%)",
          borderRadius: 12,
          padding: "24px 28px",
          color: "#ffffff",
          marginBottom: 24,
          boxShadow: "0 8px 24px rgba(11, 25, 44, 0.15)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* SÍMBOLO DOS 4 MEANDROS CONCÊNTRICOS GUIMARÃES */}
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 10,
              background: "#ffffff",
              padding: 6,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
            }}
          >
            <svg
              role="img"
              aria-label="Logo Oficial Guimarães Construtora"
              viewBox="0 0 100 100"
              style={{ width: "100%", height: "100%" }}
            >
              <title>Logo Oficial Guimarães Construtora</title>
              <path d="M 12 12 H 88 V 88 H 12 Z" fill="none" stroke="#E0531A" strokeWidth="8" strokeLinecap="square" />
              <path d="M 24 24 H 76 V 76 H 24 Z" fill="none" stroke="#E0531A" strokeWidth="8" strokeLinecap="square" />
              <path d="M 36 36 H 64 V 64 H 36 Z" fill="none" stroke="#E0531A" strokeWidth="8" strokeLinecap="square" />
              <rect x="44" y="44" width="12" height="12" fill="#E0531A" />
            </svg>
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "1.5px",
                  color: "#E0531A",
                  background: "rgba(224, 83, 26, 0.15)",
                  padding: "2px 8px",
                  borderRadius: 4,
                  textTransform: "uppercase",
                }}
              >
                GCP Live Inference · Vertex AI
              </span>
              <span
                style={{
                  fontSize: 11,
                  color: "#94a3b8",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Server size={12} color="#10b981" /> Projeto kytto (southamerica-east1)
              </span>
            </div>
            <h1 style={{ fontSize: 24, fontWeight: 700, margin: "4px 0 2px 0", letterSpacing: "-0.5px" }}>
              Hub de Inteligência Artificial & Engenharia
            </h1>
            <p style={{ margin: 0, fontSize: 13, color: "#cbd5e1" }}>
              Guimarães Construtora & Engenharia ·{" "}
              <strong style={{ color: "#E0531A" }}>Solidez que constrói. Confiança que realiza.</strong>
            </p>
          </div>
        </div>

        {/* SELETOR RÁPIDO DO MODELO DE IA NO CABEÇALHO */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ textAlign: "right" }}>
            <span style={{ fontSize: 11, color: "#94a3b8", display: "block" }}>Modelo Ativo</span>
            <span style={{ fontSize: 13, fontWeight: 600, color: "#f8fafc" }}>{modeloAtualInfo.nome}</span>
          </div>
          <select
            value={modeloSelecionadoId}
            onChange={(e) => setModeloSelecionadoId(e.target.value)}
            style={{
              background: "#070f1b",
              border: "1px solid #334155",
              color: "#ffffff",
              padding: "8px 12px",
              borderRadius: 8,
              fontSize: 13,
              cursor: "pointer",
              outline: "none",
            }}
          >
            {modelos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} ({m.custoTokenExibicao})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* FEEDBACK DE ERRO OU SUCESSO */}
      {erro && (
        <div
          style={{
            background: "#fee2e2",
            border: "1px solid #f87171",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: 8,
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
          }}
        >
          <AlertTriangle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {sucessoMsg && (
        <div
          style={{
            background: "#dcfce7",
            border: "1px solid #86efac",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: 8,
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{sucessoMsg}</span>
        </div>
      )}

      {/* BARRA DE NAVEGAÇÃO ENTRE AS ABAS DA IA */}
      <div
        style={{
          display: "flex",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: 24,
          gap: 8,
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("chat")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "chat" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "chat" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "chat" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
            transition: "all 0.2s",
          }}
        >
          <Bot size={18} /> Copiloto de Engenharia (IA ao Vivo)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("memorial")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "memorial" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "memorial" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "memorial" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <FileSearch size={18} /> Extrator de Memorial & CPUs
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("tributario")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "tributario" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "tributario" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "tributario" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Calculator size={18} /> Auditoria Tributária SEFAZ-MT
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("rdo")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "rdo" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "rdo" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "rdo" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <FileText size={18} /> Gerador de RDO Inteligente
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("video")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "video" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "video" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "video" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Video size={18} /> Estúdio de Vídeo 3D Canteiro
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("modelos")}
          style={{
            padding: "12px 18px",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "modelos" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "modelos" ? "#E0531A" : "#64748b",
            fontWeight: abaAtiva === "modelos" ? 700 : 500,
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Cpu size={18} /> Catálogo GCP & Métricas
        </button>
      </div>

      {/* ABA 1: COPILOTO & CHAT DE ENGENHARIA IA AO VIVO */}
      {abaAtiva === "chat" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "start" }}>
          {/* ÁREA PRINCIPAL DO CHAT */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
              height: 720,
            }}
          >
            {/* CABEÇALHO DO CHAT */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
                borderTopLeftRadius: 12,
                borderTopRightRadius: 12,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: carregando ? "#f59e0b" : "#10b981",
                    display: "inline-block",
                  }}
                />
                <span style={{ fontSize: 14, fontWeight: 600, color: "#0f172a" }}>
                  Conversação com {modeloAtualInfo.nome}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    background: "#e2e8f0",
                    color: "#475569",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  {modeloAtualInfo.custoTokenExibicao}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMensagens([
                    {
                      id: "reinicio",
                      remetente: "ia",
                      modeloUtilizado: modeloAtualInfo.nome,
                      texto: "Conversação reiniciada. Em que posso auxiliá-lo na engenharia ou canteiro?",
                      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
                    },
                  ])
                }
                style={{
                  background: "none",
                  border: "none",
                  color: "#64748b",
                  fontSize: 12,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <RefreshCw size={12} /> Limpar Histórico
              </button>
            </div>

            {/* MENSAGENS DO CHAT */}
            <div
              style={{
                flex: 1,
                overflowY: "auto",
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 16,
              }}
            >
              {mensagens.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: msg.remetente === "usuario" ? "flex-end" : "flex-start",
                    maxWidth: msg.remetente === "usuario" ? "80%" : "90%",
                  }}
                >
                  {/* METADADOS DA MENSAGEM */}
                  <div
                    style={{
                      fontSize: 11,
                      color: "#64748b",
                      marginBottom: 4,
                      display: "flex",
                      gap: 8,
                      justifyContent: msg.remetente === "usuario" ? "flex-end" : "flex-start",
                    }}
                  >
                    <span>{msg.remetente === "usuario" ? "Engenheiro (Você)" : msg.modeloUtilizado}</span>
                    <span>·</span>
                    <span>{msg.dataHora}</span>
                    {msg.tempoRespostaMs && (
                      <>
                        <span>·</span>
                        <span style={{ color: "#10b981", fontWeight: 600 }}>{msg.tempoRespostaMs} ms</span>
                      </>
                    )}
                    {msg.tokensSaida && (
                      <>
                        <span>·</span>
                        <span>{msg.tokensSaida} tokens</span>
                      </>
                    )}
                  </div>

                  {/* BLOCO DE RACIOCÍNIO ANALÍTICO (<think>) SE PRESENTE */}
                  {msg.raciocinioPensamento && (
                    <div
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fde68a",
                        borderRadius: 8,
                        marginBottom: 10,
                        overflow: "hidden",
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setPensamentoAbertoId(pensamentoAbertoId === msg.id ? null : msg.id)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          background: "#fef3c7",
                          border: "none",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          cursor: "pointer",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#92400e",
                        }}
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Brain size={14} /> Cadeia de Raciocínio Analítico (DeepSeek-R1 &lt;think&gt;)
                        </span>
                        {pensamentoAbertoId === msg.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                      {pensamentoAbertoId === msg.id && (
                        <div
                          style={{
                            padding: "10px 14px",
                            fontSize: 12,
                            color: "#78350f",
                            whiteSpace: "pre-wrap",
                            fontFamily: "monospace",
                            lineHeight: 1.5,
                            maxHeight: 200,
                            overflowY: "auto",
                          }}
                        >
                          {msg.raciocinioPensamento}
                        </div>
                      )}
                    </div>
                  )}

                  {/* CONTEÚDO DA MENSAGEM */}
                  <div
                    style={{
                      background: msg.remetente === "usuario" ? "#E0531A" : "#f8fafc",
                      color: msg.remetente === "usuario" ? "#ffffff" : "#0f172a",
                      border: msg.remetente === "usuario" ? "none" : "1px solid #e2e8f0",
                      padding: "14px 18px",
                      borderRadius: 12,
                      fontSize: 14,
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                      wordBreak: "break-word",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
                    }}
                  >
                    {msg.texto}
                  </div>

                  {msg.remetente === "ia" && (
                    <div style={{ marginTop: 6, display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => copiarParaClipboard(msg.texto, "Parecer da IA")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#64748b",
                          fontSize: 11,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Copy size={12} /> Copiar
                      </button>
                    </div>
                  )}
                </div>
              ))}

              {carregando && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#64748b", fontSize: 13 }}>
                  <RefreshCw size={16} className="animate-spin" />
                  <span>{modeloAtualInfo.nome} está raciocinando e calculando...</span>
                </div>
              )}
            </div>

            {/* FORMULÁRIO DE ENVIO DO PROMPT */}
            <form
              onSubmit={lidarEnvioChat}
              style={{
                padding: "16px 20px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                gap: 12,
                background: "#ffffff",
                borderBottomLeftRadius: 12,
                borderBottomRightRadius: 12,
              }}
            >
              <textarea
                value={inputPrompt}
                onChange={(e) => setInputPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    lidarEnvioChat();
                  }
                }}
                placeholder={`Pergunte ao ${modeloAtualInfo.nome} sobre cotações, orçamentos, normas ABNT, Curva S ou tributação... (Pressione Enter para enviar)`}
                rows={2}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  resize: "none",
                  outline: "none",
                }}
              />
              <button
                type="submit"
                disabled={carregando || !inputPrompt.trim()}
                style={{
                  padding: "0 22px",
                  background: carregando || !inputPrompt.trim() ? "#cbd5e1" : "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: carregando || !inputPrompt.trim() ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "background 0.2s",
                }}
              >
                <Send size={16} /> Enviar
              </button>
            </form>
          </div>

          {/* PAINEL LATERAL DE PROMPTS PRÉ-CONFIGURADOS E CONFIGURAÇÕES */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* PROMPTS RÁPIDOS DE ENGENHARIA */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "18px 20px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <Sparkles size={18} color="#E0531A" />
                <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                  Ações Rápidas de Engenharia
                </h3>
              </div>
              <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 14px 0" }}>
                Clique para carregar e disparar a inferência diretamente no modelo ideal:
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {PROMPTS_RAPIDOS.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setInputPrompt(p.texto);
                      setModeloSelecionadoId(p.modeloSugerido);
                    }}
                    style={{
                      textAlign: "left",
                      padding: "10px 12px",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#1e293b",
                      transition: "all 0.15s",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#fff7ed";
                      e.currentTarget.style.borderColor = "#fdba74";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "#f8fafc";
                      e.currentTarget.style.borderColor = "#e2e8f0";
                    }}
                  >
                    <span>{p.titulo}</span>
                    <span style={{ fontSize: 11, color: "#94a3b8", fontWeight: 400 }}>
                      Sugerido: {modelos.find((m) => m.id === p.modeloSugerido)?.nome || p.modeloSugerido}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* DETALHES DO MODELO ATIVO */}
            <div
              style={{
                background: "#f8fafc",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "18px 20px",
              }}
            >
              <h4 style={{ fontSize: 13, fontWeight: 700, margin: "0 0 8px 0", color: "#0f172a" }}>
                Ficha Técnica do Modelo
              </h4>
              <div style={{ fontSize: 12, color: "#475569", display: "flex", flexDirection: "column", gap: 6 }}>
                <div>
                  <strong>Provedor:</strong> {modeloAtualInfo.provedor}
                </div>
                <div>
                  <strong>Hospedagem:</strong> {modeloAtualInfo.hospedagemGcp}
                </div>
                <div>
                  <strong>Licença:</strong> {modeloAtualInfo.licenca}
                </div>
                <div>
                  <strong>Contexto:</strong> {modeloAtualInfo.contextoMaximoTokens.toLocaleString()} tokens
                </div>
                <div>
                  <strong>Custo:</strong>{" "}
                  <span style={{ color: "#16a34a", fontWeight: 700 }}>{modeloAtualInfo.custoTokenExibicao}</span>
                </div>
                <div style={{ marginTop: 4, lineHeight: 1.4 }}>
                  <strong>Especialidade:</strong> {modeloAtualInfo.especialidade}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: EXTRATOR DE MEMORIAL DESCRITIVO & CPUS */}
      {abaAtiva === "memorial" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {/* ENTRADA DO MEMORIAL */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <FileSearch size={20} color="#E0531A" />
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                Memorial Descritivo do Projeto
              </h2>
            </div>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px 0" }}>
              Cole o texto do memorial, caderno de encargos ou especificações de arquitetura. A IA identifica as etapas,
              sugere as CPUs Guimarães correspondentes e aponta as normas ABNT aplicáveis.
            </p>

            <textarea
              value={memorialTexto}
              onChange={(e) => setMemorialTexto(e.target.value)}
              rows={16}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontFamily: "monospace",
                lineHeight: 1.5,
                outline: "none",
                marginBottom: 16,
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#94a3b8" }}>{memorialTexto.length.toLocaleString()} caracteres</span>
              <button
                type="button"
                onClick={lidarAnalisarMemorial}
                disabled={carregando}
                style={{
                  padding: "10px 20px",
                  background: carregando ? "#cbd5e1" : "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: carregando ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {carregando ? <RefreshCw size={16} className="animate-spin" /> : <Play size={16} />}
                Processar com IA
              </button>
            </div>
          </div>

          {/* RESULTADO DA DECOMPOSIÇÃO EM CPUS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <FileCheck2 size={20} color="#10b981" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                  Parecer Técnico & Sugestão de CPUs
                </h3>
              </div>
              {resultadoMemorial && (
                <button
                  type="button"
                  onClick={() => copiarParaClipboard(resultadoMemorial, "Parecer")}
                  style={{
                    background: "none",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Copy size={12} /> Copiar Parecer
                </button>
              )}
            </div>

            <div
              style={{
                flex: 1,
                background: "#f8fafc",
                borderRadius: 8,
                padding: 16,
                border: "1px solid #e2e8f0",
                fontSize: 13,
                lineHeight: 1.6,
                color: "#1e293b",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                fontFamily: "sans-serif",
              }}
            >
              {resultadoMemorial ? (
                resultadoMemorial
              ) : (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                  <Brain size={40} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
                  <p style={{ margin: 0, fontWeight: 500 }}>Nenhuma análise executada ainda.</p>
                  <p style={{ fontSize: 12, margin: "4px 0 0 0" }}>
                    Clique no botão "Processar com IA" para gerar o parecer técnico e a decomposição de CPUs.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: AUDITORIA TRIBUTÁRIA SEFAZ-MT */}
      {abaAtiva === "tributario" && (
        <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", gap: 24 }}>
          {/* FORMULÁRIO DE SIMULAÇÃO TRIBUTÁRIA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <Calculator size={20} color="#E0531A" />
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>Simulador SEFAZ-MT</h2>
            </div>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
              Audite o impacto do DIFAL (10%), FETHAB e frete rodoviário para fornecedores interestaduais versus compras
              locais em Mato Grosso.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Descrição do Insumo
                </label>
                <input
                  type="text"
                  value={tributarioInsumo}
                  onChange={(e) => setTributarioInsumo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Valor da Compra (R$)
                </label>
                <input
                  type="number"
                  value={(tributarioValorCentavos / 100).toFixed(2)}
                  onChange={(e) => setTributarioValorCentavos(Math.round(Number(e.target.value) * 100))}
                  step="100"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  UF de Origem do Fornecedor
                </label>
                <select
                  value={tributarioUfOrigem}
                  onChange={(e) => setTributarioUfOrigem(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="SP">São Paulo (SP) - 7%</option>
                  <option value="PR">Paraná (PR) - 7%</option>
                  <option value="SC">Santa Catarina (SC) - 7%</option>
                  <option value="RS">Rio Grande do Sul (RS) - 7%</option>
                  <option value="MG">Minas Gerais (MG) - 7%</option>
                  <option value="GO">Goiás (GO) - 12%</option>
                  <option value="MS">Mato Grosso do Sul (MS) - 12%</option>
                  <option value="MT">Mato Grosso (MT - Interno 17%)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Tipo da Operação
                </label>
                <select
                  value={tributarioTipoCompra}
                  onChange={(e) => setTributarioTipoCompra(e.target.value as any)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="interestadual_sul_sudeste">Interestadual Sul/Sudeste (DIFAL 10%)</option>
                  <option value="interestadual_outros">Interestadual Centro-Oeste/Norte (DIFAL 5%)</option>
                  <option value="mercado_interno_mt">Mercado Interno MT (Sem DIFAL)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={lidarAuditarTributario}
                disabled={carregando}
                style={{
                  marginTop: 10,
                  padding: "12px",
                  background: carregando ? "#cbd5e1" : "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: carregando ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {carregando ? <RefreshCw size={16} className="animate-spin" /> : <Calculator size={16} />}
                Executar Auditoria Fiscal IA
              </button>
            </div>
          </div>

          {/* PARECER FISCAL DA IA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <ShieldCheck size={20} color="#E0531A" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                  Equalização Fiscal & Recomendação Construtora
                </h3>
              </div>
              {resultadoTributario && (
                <button
                  type="button"
                  onClick={() => copiarParaClipboard(resultadoTributario, "Auditoria")}
                  style={{
                    background: "none",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Copy size={12} /> Copiar Auditoria
                </button>
              )}
            </div>

            <div
              style={{
                flex: 1,
                background: "#f8fafc",
                borderRadius: 8,
                padding: 16,
                border: "1px solid #e2e8f0",
                fontSize: 13,
                lineHeight: 1.6,
                color: "#1e293b",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
              }}
            >
              {resultadoTributario ? (
                resultadoTributario
              ) : (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                  <Calculator size={40} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
                  <p style={{ margin: 0, fontWeight: 500 }}>Nenhuma auditoria executada ainda.</p>
                  <p style={{ fontSize: 12, margin: "4px 0 0 0" }}>
                    Configure os parâmetros e clique em "Executar Auditoria Fiscal IA" para calcular o DIFAL e TCO.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: GERADOR INTELIGENTE DE RDO */}
      {abaAtiva === "rdo" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {/* DADOS DO DIA DO CANTEIRO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <FileText size={20} color="#E0531A" />
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>Dados do Diário de Obra</h2>
            </div>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px 0" }}>
              Preencha os fatos do dia e gere com IA o documento técnico oficial para arquivamento no CREA-MT e
              apresentação ao contratante.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Obra
                </label>
                <input
                  type="text"
                  value={rdoObraNome}
                  onChange={(e) => setRdoObraNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Etapa em Andamento
                </label>
                <input
                  type="text"
                  value={rdoEtapa}
                  onChange={(e) => setRdoEtapa(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Clima Manhã
                  </label>
                  <input
                    type="text"
                    value={rdoClimaManha}
                    onChange={(e) => setRdoClimaManha(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    Clima Tarde
                  </label>
                  <input
                    type="text"
                    value={rdoClimaTarde}
                    onChange={(e) => setRdoClimaTarde(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Efetivo Total em Campo (Colaboradores)
                </label>
                <input
                  type="number"
                  value={rdoEfetivo}
                  onChange={(e) => setRdoEfetivo(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Serviços Executados no Dia
                </label>
                <textarea
                  value={rdoServicos}
                  onChange={(e) => setRdoServicos(e.target.value)}
                  rows={4}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Ocorrências e Entregas
                </label>
                <textarea
                  value={rdoOcorrencias}
                  onChange={(e) => setRdoOcorrencias(e.target.value)}
                  rows={2}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={lidarGerarRdo}
                disabled={carregando}
                style={{
                  marginTop: 6,
                  padding: "12px",
                  background: carregando ? "#cbd5e1" : "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: carregando ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {carregando ? <RefreshCw size={16} className="animate-spin" /> : <FileText size={16} />}
                Gerar RDO Timbrado com IA
              </button>
            </div>
          </div>

          {/* RDO GERADO EM ALTA RESOLUÇÃO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <CheckCircle2 size={20} color="#10b981" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                  Relatório Diário de Obra Formal
                </h3>
              </div>
              {resultadoRdo && (
                <button
                  type="button"
                  onClick={() => copiarParaClipboard(resultadoRdo, "RDO")}
                  style={{
                    background: "none",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Copy size={12} /> Copiar RDO
                </button>
              )}
            </div>

            <div
              style={{
                flex: 1,
                background: "#f8fafc",
                borderRadius: 8,
                padding: 16,
                border: "1px solid #e2e8f0",
                fontSize: 13,
                lineHeight: 1.6,
                color: "#1e293b",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                fontFamily: "monospace",
              }}
            >
              {resultadoRdo ? (
                resultadoRdo
              ) : (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                  <HardHat size={40} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
                  <p style={{ margin: 0, fontWeight: 500 }}>Nenhum RDO gerado ainda.</p>
                  <p style={{ fontSize: 12, margin: "4px 0 0 0" }}>
                    Preencha o formulário e clique em "Gerar RDO Timbrado com IA" para formatar o diário técnico.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 5: ESTÚDIO DE VÍDEO 3D CANTEIRO */}
      {abaAtiva === "video" && (
        <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 24 }}>
          {/* PARÂMETROS DO VÍDEO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <Video size={20} color="#E0531A" />
              <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>Estúdio de Mídia 3D</h2>
            </div>
            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 20px 0" }}>
              Gere roteiros cinematográficos em 4 cenas para demonstração de obras, vídeos promocionais para
              investidores e modelos SketchUp/BIM.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Nome da Obra / Empreendimento
                </label>
                <input
                  type="text"
                  value={videoObraNome}
                  onChange={(e) => setVideoObraNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                  Estágio de Obra
                </label>
                <select
                  value={videoEstagio}
                  onChange={(e) => setVideoEstagio(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="Lançamento e Fundação">1. Lançamento e Fundação (Estacas e Baldrame)</option>
                  <option value="Estrutura e Alvenaria">2. Estrutura e Alvenaria (Concreto e Paredes)</option>
                  <option value="Instalações e Revestimentos">3. Instalações e Revestimentos (Pisos e Azulejos)</option>
                  <option value="Acabamentos e Pintura">4. Acabamentos Finais e Pintura</option>
                  <option value="Entrega de Chaves">5. Entrega de Chaves & Habite-se</option>
                </select>
              </div>

              <button
                type="button"
                onClick={lidarGerarRoteiroVideo}
                disabled={carregando}
                style={{
                  marginTop: 10,
                  padding: "12px",
                  background: carregando ? "#cbd5e1" : "#E0531A",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: carregando ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                {carregando ? <RefreshCw size={16} className="animate-spin" /> : <Video size={16} />}
                Gerar Roteiro Cinematográfico IA
              </button>
            </div>
          </div>

          {/* ROTEIRO GERADO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Sparkles size={20} color="#E0531A" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0b192c" }}>
                  Roteiro de Produção & Prompts Visuais
                </h3>
              </div>
              {resultadoVideo && (
                <button
                  type="button"
                  onClick={() => copiarParaClipboard(resultadoVideo, "Roteiro")}
                  style={{
                    background: "none",
                    border: "1px solid #e2e8f0",
                    padding: "4px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Copy size={12} /> Copiar JSON
                </button>
              )}
            </div>

            <div
              style={{
                flex: 1,
                background: "#f8fafc",
                borderRadius: 8,
                padding: 16,
                border: "1px solid #e2e8f0",
                fontSize: 12,
                lineHeight: 1.6,
                color: "#1e293b",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                fontFamily: "monospace",
              }}
            >
              {resultadoVideo ? (
                resultadoVideo
              ) : (
                <div style={{ textAlign: "center", padding: "60px 20px", color: "#94a3b8" }}>
                  <Video size={40} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
                  <p style={{ margin: 0, fontWeight: 500 }}>Nenhum roteiro gerado ainda.</p>
                  <p style={{ fontSize: 12, margin: "4px 0 0 0" }}>
                    Selecione a obra e o estágio para gerar as cenas cinematográficas com IA.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: CATÁLOGO GCP & MÉTRICAS */}
      {abaAtiva === "modelos" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* TABELA DE MODELOS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 24,
              boxShadow: "0 4px 16px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 4px 0", color: "#0b192c" }}>
                  Catálogo de Modelos de Inteligência Artificial no GCP
                </h2>
                <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
                  Todos os modelos disponíveis no Google Cloud Platform (GCP) com foco em Open Weights e Free Tier
                  irrestrito.
                </p>
              </div>
              <span
                style={{
                  fontSize: 12,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontWeight: 600,
                }}
              >
                100% Homologado na Conta rodrigo.goncalves@uisa.com.br
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Modelo</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Categoria</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Hospedagem GCP</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Licença</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Contexto</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Custo</th>
                    <th style={{ padding: "12px 14px", color: "#475569" }}>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {modelos.map((m) => (
                    <tr key={m.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 600, color: "#0f172a" }}>
                        <div>{m.nome}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontWeight: 400 }}>{m.especialidade}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 4,
                            fontWeight: 600,
                            background:
                              m.categoria === "open_weights"
                                ? "#e0f2fe"
                                : m.categoria === "free_tier_gcp"
                                  ? "#dcfce7"
                                  : "#fef3c7",
                            color:
                              m.categoria === "open_weights"
                                ? "#0369a1"
                                : m.categoria === "free_tier_gcp"
                                  ? "#15803d"
                                  : "#b45309",
                          }}
                        >
                          {m.categoria.toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", color: "#475569" }}>{m.hospedagemGcp}</td>
                      <td style={{ padding: "12px 14px", color: "#475569" }}>{m.licenca}</td>
                      <td style={{ padding: "12px 14px", fontWeight: 600 }}>
                        {m.contextoMaximoTokens.toLocaleString()}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#16a34a", fontWeight: 700 }}>
                        {m.custoTokenExibicao}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setModeloSelecionadoId(m.id);
                            setAbaAtiva("chat");
                          }}
                          style={{
                            padding: "6px 12px",
                            background: modeloSelecionadoId === m.id ? "#E0531A" : "#f1f5f9",
                            color: modeloSelecionadoId === m.id ? "#ffffff" : "#334155",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {modeloSelecionadoId === m.id ? "Ativo" : "Selecionar"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
