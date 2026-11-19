import {
  Car,
  CheckCircle2,
  Compass,
  Flame,
  Key,
  MapPin,
  Mic,
  MoveDown,
  MoveUp,
  Navigation,
  Plus,
  Printer,
  Search,
  Send,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPainel } from "../lib/fetch-painel";
import { type CoordenadaTGA, MapaTangaraRealista } from "./MapaTangaraRealista";

interface TrechoRoteiro {
  sequencia: number;
  imovelCodigo: string;
  titulo: string;
  bairro: string;
  endereco: string;
  distanciaKmTrecho: number;
  tempoEstimadoMinutos: number;
  horarioPrevisto: string;
  valorVenda?: number;
  fotoFachada?: string;
  quartos?: number;
  suites?: number;
  vagas?: number;
  gavetaClaviculario?: string;
  statusTrecho?: "aguardando" | "a_caminho" | "no_imovel" | "concluido";
  coordenadas?: CoordenadaTGA;
  checklist?: {
    chavesRetiradas: boolean;
    proprietarioNotificado: boolean;
    arCondicionadoLuzes: boolean;
    fichaVisitaPronta: boolean;
  };
}

interface CriteriosEstrelas {
  localizacao: number;
  planta: number;
  acabamento: number;
  custoBeneficio: number;
  apeloEmocional: number;
}

interface OpiniaoCliente {
  imovelCodigo: string;
  estrelas: number;
  criteriosEstrelas?: CriteriosEstrelas;
  termometroCompra?: "muito_quente" | "quente" | "morno" | "frio";
  avaliacaoPreco: "Abaixo do mercado" | "Preço justo" | "Acima do mercado";
  avaliacaoConservacao: "Excelente" | "Boa" | "Precisa reformas";
  decisao: "Gostou e vai enviar proposta" | "Gostou mas quer ver mais opções" | "Descartou o imóvel";
  motivoDescarte?: string;
  observacoes: string;
  audioDepoimentoUrl?: string;
}

interface Roteiro {
  id: string;
  clienteNome: string;
  clienteTelefone: string;
  dataVisita: string;
  pontoPartida: string;
  pontoPartidaCoordenadas?: CoordenadaTGA;
  imoveisOrdemOtimizada: TrechoRoteiro[];
  distanciaTotalKm: number;
  tempoTotalDeslocamentoMinutos: number;
  opiniaoCliente?: OpiniaoCliente[];
}

interface ImovelCatalogo {
  codigo: string;
  titulo: string;
  bairro: string;
  endereco: string;
  valorVenda: number;
  fotoFachada: string;
  quartos: number;
  suites: number;
  vagas: number;
  coordenadas?: CoordenadaTGA;
}

// Clientes Reais do CRM Casa Nova para Simulação Forense
const CLIENTES_CRM = [
  {
    id: "cli-lucas",
    nome: "Lucas Dias da Silva",
    telefone: "+55 (65) 99877-3311",
    perfil: "Família • Busca Casa Térrea com 3 Quartos e Área Gourmet (Financiamento Caixa)",
    imoveisPadrao: ["CS1042", "SB2080", "AP2670", "CA2555"],
    dicaIa:
      "Lucas prioriza espaço gourmet e financiamento Caixa. No imóvel 1 (Jd. Tarumã), destaque a laje estrutural e o valor da parcela simulada (R$ 2.450/mês na Tabela SAC).",
  },
  {
    id: "cli-rodrigo",
    nome: "Rodrigo Ribeiro Gonçalves",
    telefone: "+55 (65) 99982-2430",
    perfil: "Investidor / Médico • Busca Imóveis de Alto Padrão no Centro, Acácia e Reserva do Parque",
    imoveisPadrao: ["CA2555", "CA2537", "CA2538", "AP2670"],
    dicaIa:
      "Rodrigo busca valorização imobiliária para renda passiva ou moradia de luxo. Destaque o acabamento em porcelanato Elizabeth, a segurança perimetral e a liquidez na Reserva do Parque.",
  },
  {
    id: "cli-mariana",
    nome: "Mariana Alencar Vieira",
    telefone: "+55 (65) 99812-4411",
    perfil: "Engenheira / Construtora • Busca Casas Novas e Sobrados em Buritis e Tarumã",
    imoveisPadrao: ["CA2554", "CA2552", "CA2235", "CA2546"],
    dicaIa:
      "Mariana analisa qualidade de fundação e materiais elétricos. Enfatize a documentação 100% averbada, habite-se expedido e padrão construtivo com telha termoacústica.",
  },
  {
    id: "cli-carlos",
    nome: "Carlos Roberto Mendes",
    telefone: "+55 (65) 99901-2244",
    perfil: "Empresário Agrícola • Imóveis Amplos com 4+ Vagas de Garagem e Terreno Grande",
    imoveisPadrao: ["CA2538", "CA2537", "SB2080", "CS1190"],
    dicaIa:
      "Carlos necessita de espaço para veículos grandes (caminhonetes) e área de convivência ampla. Apresente o sobrado no Jardim Buritis e a residência no Centro.",
  },
];

export function RoteiroVisitasOtimizado() {
  const [roteiro, setRoteiro] = useState<Roteiro | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [abaAtiva, setAbaAtiva] = useState<"mapa_roteiro" | "opiniao_360" | "ficha_a4" | "whatsapp">("mapa_roteiro");

  // Cliente Ativo
  const [clienteSelecionadoId, setClienteSelecionadoId] = useState<string>("cli-lucas");

  const clienteAtual = useMemo(() => {
    return CLIENTES_CRM.find((c) => c.id === clienteSelecionadoId) || CLIENTES_CRM[0]!;
  }, [clienteSelecionadoId]);

  // Opinião 360
  const [imovelOpinar, setImovelOpinar] = useState<string>("CS1042");
  const [estrelasGeral, _setEstrelasGeral] = useState(5);
  const [criterios, setCriterios] = useState<CriteriosEstrelas>({
    localizacao: 5,
    planta: 5,
    acabamento: 4,
    custoBeneficio: 5,
    apeloEmocional: 5,
  });
  const [termometro, setTermometro] = useState<"muito_quente" | "quente" | "morno" | "frio">("muito_quente");
  const [avaliacaoPreco, _setAvaliacaoPreco] = useState<"Abaixo do mercado" | "Preço justo" | "Acima do mercado">(
    "Preço justo",
  );
  const [avaliacaoConservacao, _setAvaliacaoConservacao] = useState<"Excelente" | "Boa" | "Precisa reformas">(
    "Excelente",
  );
  const [decisao, setDecisao] = useState<
    "Gostou e vai enviar proposta" | "Gostou mas quer ver mais opções" | "Descartou o imóvel"
  >("Gostou e vai enviar proposta");
  const [obs, setObs] = useState("");
  const [gravandoAudio, setGravandoAudio] = useState(false);
  const [audioGravado, setAudioGravado] = useState(false);

  // Catálogo e Adição Dinâmica
  const [catalogo, setCatalogo] = useState<ImovelCatalogo[]>([]);
  const [modalAdicionarAberto, setModalAdicionarAberto] = useState(false);
  const [buscaCatalogo, setBuscaCatalogo] = useState("");
  const [filtroBairro, setFiltroBairro] = useState("todos");

  const carregarCatalogo = useCallback(async () => {
    try {
      const res = await fetchPainel("/api/crm/visitas-roteiro/imoveis-catalogo");
      const data = await res.json();
      if (data.ok && data.imoveis) {
        setCatalogo(data.imoveis);
      }
    } catch (err) {
      console.error("Erro ao carregar catálogo de imóveis:", err);
    }
  }, []);

  const gerarRoteiro = useCallback(
    async (codigosCustom?: string[], clienteOverride?: (typeof CLIENTES_CRM)[number]) => {
      setCarregando(true);
      setMensagem("");
      const clienteAlvo = clienteOverride || clienteAtual;

      try {
        const res = await fetchPainel("/api/crm/visitas-roteiro/otimizar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clienteNome: clienteAlvo.nome,
            clienteTelefone: clienteAlvo.telefone,
            dataVisita: new Date().toISOString().split("T")[0],
            pontoPartida: "Sede Casa Nova (Av. Brasil, nº 1200 - Centro, Tangará da Serra/MT)",
            imoveisCodigos: codigosCustom || clienteAlvo.imoveisPadrao,
          }),
        });
        const data = await res.json();
        if (data.ok && data.roteiro) {
          setRoteiro(data.roteiro);
          setMensagem(data.mensagem || "Roteiro urbano otimizado com sucesso em Tangará da Serra!");
          if (data.roteiro.imoveisOrdemOtimizada?.length > 0) {
            setImovelOpinar(data.roteiro.imoveisOrdemOtimizada[0].imovelCodigo);
          }
        }
      } catch (err) {
        console.error("Erro ao gerar roteiro:", err);
      } finally {
        setCarregando(false);
      }
    },
    [clienteAtual],
  );

  useEffect(() => {
    gerarRoteiro();
    carregarCatalogo();
  }, [gerarRoteiro, carregarCatalogo]);

  const handleTrocarCliente = (clienteId: string) => {
    setClienteSelecionadoId(clienteId);
    const novoCli = CLIENTES_CRM.find((c) => c.id === clienteId);
    if (novoCli) {
      gerarRoteiro(novoCli.imoveisPadrao, novoCli);
    }
  };

  const reordenarTrecho = (idx: number, direcao: "cima" | "baixo") => {
    if (!roteiro) return;
    const novos = [...roteiro.imoveisOrdemOtimizada];
    const targetIdx = direcao === "cima" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= novos.length) return;

    const temp = novos[idx];
    const target = novos[targetIdx];
    if (!temp || !target) return;

    novos[idx] = target;
    novos[targetIdx] = temp;

    novos.forEach((item, i) => {
      item.sequencia = i + 1;
    });

    setRoteiro({ ...roteiro, imoveisOrdemOtimizada: novos });
    setMensagem(`Ordem do trecho ${temp.imovelCodigo} alterada com sucesso! Rota recalculada.`);
  };

  const alternarChecklist = (sequencia: number, campo: keyof NonNullable<TrechoRoteiro["checklist"]>) => {
    if (!roteiro) return;
    const novos = roteiro.imoveisOrdemOtimizada.map((t) => {
      if (t.sequencia === sequencia) {
        const cl = t.checklist || {
          chavesRetiradas: true,
          proprietarioNotificado: true,
          arCondicionadoLuzes: false,
          fichaVisitaPronta: true,
        };
        return {
          ...t,
          checklist: { ...cl, [campo]: !cl[campo] },
        };
      }
      return t;
    });
    setRoteiro({ ...roteiro, imoveisOrdemOtimizada: novos });
  };

  const marcarTodasChavesRetiradas = () => {
    if (!roteiro) return;
    const novos = roteiro.imoveisOrdemOtimizada.map((t) => ({
      ...t,
      checklist: {
        ...(t.checklist || {
          chavesRetiradas: true,
          proprietarioNotificado: true,
          arCondicionadoLuzes: false,
          fichaVisitaPronta: true,
        }),
        chavesRetiradas: true,
      },
    }));
    setRoteiro({ ...roteiro, imoveisOrdemOtimizada: novos });
    setMensagem("✓ Todas as chaves foram conferidas e retiradas no claviculário da Casa Nova!");
  };

  const alterarStatusTrecho = (sequencia: number, status: TrechoRoteiro["statusTrecho"]) => {
    if (!roteiro) return;
    const novos = roteiro.imoveisOrdemOtimizada.map((t) => {
      if (t.sequencia === sequencia) {
        return { ...t, statusTrecho: status };
      }
      return t;
    });
    setRoteiro({ ...roteiro, imoveisOrdemOtimizada: novos });
    setMensagem(`Status da parada ${sequencia} atualizado para ${status}!`);
  };

  const adicionarImovelAoRoteiro = (imovel: ImovelCatalogo) => {
    if (!roteiro) return;
    const jaTem = roteiro.imoveisOrdemOtimizada.some((t) => t.imovelCodigo === imovel.codigo);
    if (jaTem) {
      alert("Este imóvel já faz parte do roteiro de visitas!");
      return;
    }

    const codigosAtuais = roteiro.imoveisOrdemOtimizada.map((t) => t.imovelCodigo);
    codigosAtuais.push(imovel.codigo);
    gerarRoteiro(codigosAtuais);
    setModalAdicionarAberto(false);
  };

  const removerImovelDoRoteiro = (codigo: string) => {
    if (!roteiro) return;
    if (roteiro.imoveisOrdemOtimizada.length <= 1) {
      alert("O roteiro deve conter pelo menos 1 imóvel para visitação!");
      return;
    }
    const codigosRestantes = roteiro.imoveisOrdemOtimizada
      .filter((t) => t.imovelCodigo !== codigo)
      .map((t) => t.imovelCodigo);
    gerarRoteiro(codigosRestantes);
  };

  const simularGravacaoVoz = () => {
    setGravandoAudio(true);
    setTimeout(() => {
      setGravandoAudio(false);
      setAudioGravado(true);
      setObs((prev) =>
        prev
          ? `${prev}\n\n[Transcrição IA de Áudio]: "O cliente ${clienteAtual.nome} adorou a área gourmet e o tamanho da piscina. Ficou muito empolgado com a possibilidade de usar o FGTS na entrada!"`
          : `[Transcrição IA de Áudio]: "O cliente ${clienteAtual.nome} adorou a área gourmet e o tamanho da piscina. Ficou muito empolgado com a possibilidade de usar o FGTS na entrada!"`,
      );
    }, 2500);
  };

  const salvarOpiniao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roteiro) return;
    try {
      const res = await fetchPainel(`/api/crm/visitas-roteiro/${roteiro.id}/opiniao`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imovelCodigo: imovelOpinar,
          estrelas: estrelasGeral,
          criteriosEstrelas: criterios,
          termometroCompra: termometro,
          avaliacaoPreco,
          avaliacaoConservacao,
          decisao,
          observacoes: obs,
          audioDepoimentoUrl: audioGravado ? "/storage/audios/depoimento_visita_lucas_cs1042.m4a" : undefined,
        }),
      });
      const data = await res.json();
      if (data.ok && data.roteiro) {
        setRoteiro(data.roteiro);
        setMensagem(`Opinião 360 sobre ${imovelOpinar} registrada com sucesso na ficha do imóvel e CRM!`);
        setObs("");
        setAudioGravado(false);
      }
    } catch (err) {
      console.error("Erro ao salvar opinião:", err);
    }
  };

  const abrirGoogleMaps = () => {
    if (!roteiro) return;
    const origin = encodeURIComponent("Av. Brasil, nº 1200, Centro, Tangará da Serra - MT");
    const waypoints = roteiro.imoveisOrdemOtimizada
      .slice(0, -1)
      .map((t) => encodeURIComponent(`${t.endereco}, ${t.bairro}, Tangará da Serra - MT`))
      .join("|");
    const last = roteiro.imoveisOrdemOtimizada[roteiro.imoveisOrdemOtimizada.length - 1];
    const destination = last ? encodeURIComponent(`${last.endereco}, ${last.bairro}, Tangará da Serra - MT`) : origin;
    window.open(
      `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}&travelmode=driving`,
      "_blank",
    );
  };

  const abrirWaze = () => {
    window.open("https://waze.com/ul?q=Tangará+da+Serra+MT&navigate=yes", "_blank");
  };

  const gerarTextoWhatsApp = () => {
    if (!roteiro) return "";
    return `Olá ${roteiro.clienteNome}! Tudo bem? Aqui é o Rodrigo Gonçalves da *Casa Nova Imóveis & Construtora* (CRECI J 6949).\n\nFoi uma satisfação enorme apresentar os imóveis hoje em nosso roteiro de visitas em *Tangará da Serra*:\n${roteiro.imoveisOrdemOtimizada
      .map(
        (t) =>
          `• *${t.sequencia}ª Parada: ${t.titulo}* (${t.bairro})\n  Endereço: ${t.endereco}\n  Investimento: R$ ${t.valorVenda ? t.valorVenda.toLocaleString("pt-BR") : "Consulte"},00`,
      )
      .join(
        "\n\n",
      )}\n\nFicou com alguma dúvida sobre documentação, análise de crédito na *Caixa Econômica Federal* ou gostaria de formalizar uma *proposta oficial* de compra? Estou à sua inteira disposição!\n\n_Casa Nova Imóveis - Realizando Sonhos em Tangará da Serra/MT_`;
  };

  const enviarWhatsApp = () => {
    if (!roteiro) return;
    const foneLimpo = roteiro.clienteTelefone.replace(/\D/g, "");
    const textoMsg = gerarTextoWhatsApp();
    const query = new URLSearchParams({
      empresa: "construtora",
      cliente: roteiro.clienteNome,
      telefone: foneLimpo,
      mensagem: textoMsg,
      iniciar: "1",
    });
    window.location.href = `/plataforma/whatsapp-fila?${query.toString()}`;
  };

  // Filtragem de catálogo no modal
  const catalogoFiltrado = useMemo(() => {
    return catalogo.filter((im) => {
      const matchBusca =
        im.codigo.toLowerCase().includes(buscaCatalogo.toLowerCase()) ||
        im.titulo.toLowerCase().includes(buscaCatalogo.toLowerCase()) ||
        im.bairro.toLowerCase().includes(buscaCatalogo.toLowerCase());
      const matchBairro = filtroBairro === "todos" || im.bairro.toLowerCase() === filtroBairro.toLowerCase();
      return matchBusca && matchBairro;
    });
  }, [catalogo, buscaCatalogo, filtroBairro]);

  const bairrosUnicos = useMemo(() => {
    const setB = new Set(catalogo.map((c) => c.bairro));
    return Array.from(setB);
  }, [catalogo]);

  return (
    <div style={{ padding: "24px", maxWidth: "1320px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* CABEÇALHO DA TELA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: "16px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#dbeafe",
                color: "#1d4ed8",
                padding: "2px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "800",
                textTransform: "uppercase",
              }}
            >
              Tangará da Serra / MT
            </span>
            <span
              style={{
                background: "#dcfce7",
                color: "#166534",
                padding: "2px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: "700",
              }}
            >
              CRECI J 6949
            </span>
          </div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <Navigation style={{ color: "#2563eb" }} />
            Roteiro de Visitas Otimizado & Opinião do Cliente 360
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Logística urbana em Tangará da Serra com Mapa Cartográfico Leaflet/OSM, navegação GPS, claviculário físico,
            avaliação pericial e ficha oficial A4.
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModalAdicionarAberto(true)}
            style={{
              background: "#eff6ff",
              color: "#1d4ed8",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #bfdbfe",
              fontWeight: 700,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> + Adicionar Imóvel na Rota
          </button>
          <button
            type="button"
            onClick={() => gerarRoteiro()}
            disabled={carregando}
            style={{
              background: "#2563eb",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              fontWeight: 700,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            <Car size={16} /> {carregando ? "Otimizando..." : "Recalcular Rota Otimizada"}
          </button>
        </div>
      </div>

      {/* SELETOR DE CLIENTES DO CRM KYTTO / CASA NOVA */}
      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "12px 16px",
          marginBottom: "16px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <User size={18} style={{ color: "#0284c7" }} />
          <div>
            <span style={{ fontSize: "11px", fontWeight: "800", color: "#64748b", textTransform: "uppercase" }}>
              Cliente Ativo no Roteiro de Visitas:
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <select
                value={clienteSelecionadoId}
                onChange={(e) => handleTrocarCliente(e.target.value)}
                style={{
                  padding: "6px 10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  fontWeight: "700",
                  color: "#0f172a",
                  background: "#ffffff",
                  cursor: "pointer",
                }}
              >
                {CLIENTES_CRM.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} ({c.telefone})
                  </option>
                ))}
              </select>
              <span style={{ fontSize: "12px", color: "#475569" }}>• {clienteAtual.perfil}</span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            onClick={marcarTodasChavesRetiradas}
            style={{
              background: "#f0fdf4",
              border: "1px solid #86efac",
              color: "#166534",
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "700",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Key size={14} /> Retirar Todas as Chaves na Sede
          </button>
        </div>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            fontSize: "13px",
            fontWeight: "600",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* NAVEGAÇÃO POR ABAS */}
      <div style={{ display: "flex", gap: "6px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("mapa_roteiro")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "mapa_roteiro" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            color: abaAtiva === "mapa_roteiro" ? "#2563eb" : "#64748b",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Compass size={16} /> Rota Urbana & Mapa de TGA
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("opiniao_360")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "opiniao_360" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            color: abaAtiva === "opiniao_360" ? "#2563eb" : "#64748b",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Star size={16} /> Opinião 360 & Termômetro
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("ficha_a4")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "ficha_a4" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            color: abaAtiva === "ficha_a4" ? "#2563eb" : "#64748b",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Printer size={16} /> Ficha de Visita Oficial (A4)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("whatsapp")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "whatsapp" ? "3px solid #2563eb" : "3px solid transparent",
            background: "none",
            color: abaAtiva === "whatsapp" ? "#2563eb" : "#64748b",
            fontWeight: 700,
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Send size={16} /> Agradecimento WhatsApp
        </button>
      </div>

      {/* ABA 1: ROTA URBANA & MAPA CARTOGRÁFICO DE TANGARÁ DA SERRA */}
      {roteiro && abaAtiva === "mapa_roteiro" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "20px" }}>
          {/* COLUNA PRINCIPAL: MAPA REALISTA E LISTA DE TRECHOS */}
          <div>
            {/* BARRA DE AÇÕES RÁPIDAS DE NAVEGAÇÃO GPS */}
            <div
              style={{
                background: "#f8fafc",
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <button
                  type="button"
                  onClick={abrirGoogleMaps}
                  style={{
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 14px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Navigation size={14} /> Abrir Rota Completa no Google Maps
                </button>
                <button
                  type="button"
                  onClick={abrirWaze}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 14px",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Compass size={14} /> Abrir no Waze
                </button>
              </div>

              <div style={{ fontSize: "13px", fontWeight: 800, color: "#166534" }}>
                Distância Total: {roteiro.distanciaTotalKm} km • ~{roteiro.tempoTotalDeslocamentoMinutos} min em
                deslocamento
              </div>
            </div>

            {/* MAPA INTERATIVO LEAFLET / OPENSTREETMAP DE TANGARÁ DA SERRA */}
            <MapaTangaraRealista
              trechos={roteiro.imoveisOrdemOtimizada}
              pontoPartidaNome={roteiro.pontoPartida}
              pontoPartidaCoordenadas={roteiro.pontoPartidaCoordenadas}
              distanciaTotalKm={roteiro.distanciaTotalKm}
              tempoTotalMinutos={roteiro.tempoTotalDeslocamentoMinutos}
              onOpinarImovel={(cod) => {
                setImovelOpinar(cod);
                setAbaAtiva("opiniao_360");
              }}
            />

            {/* LISTA INTERATIVA DE TRECHOS COM FOTOS REAIS, REORDENAÇÃO E CHECKLIST */}
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {roteiro.imoveisOrdemOtimizada.map((trecho, idx) => (
                <div
                  key={trecho.sequencia}
                  id={`trecho-card-${trecho.sequencia}`}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "16px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "12px",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "12px", alignItems: "flex-start", flex: 1 }}>
                      {/* MINIATURA FOTOGRÁFICA DO IMÓVEL */}
                      {trecho.fotoFachada && (
                        <img
                          src={trecho.fotoFachada}
                          alt={trecho.titulo}
                          style={{
                            width: "88px",
                            height: "68px",
                            borderRadius: "8px",
                            objectFit: "cover",
                            border: "1px solid #cbd5e1",
                            flexShrink: 0,
                          }}
                        />
                      )}

                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <span
                            style={{
                              width: "24px",
                              height: "24px",
                              borderRadius: "50%",
                              background: "#2563eb",
                              color: "#ffffff",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 800,
                              fontSize: "12px",
                            }}
                          >
                            {trecho.sequencia}
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 800,
                              background: "#e0f2fe",
                              color: "#0369a1",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            {trecho.imovelCodigo}
                          </span>
                          <span style={{ fontSize: "12px", color: "#64748b" }}>
                            Horário Previsto: <strong>{trecho.horarioPrevisto}</strong>
                          </span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background:
                                trecho.statusTrecho === "concluido"
                                  ? "#dcfce7"
                                  : trecho.statusTrecho === "no_imovel"
                                    ? "#fef3c7"
                                    : "#eff6ff",
                              color:
                                trecho.statusTrecho === "concluido"
                                  ? "#166534"
                                  : trecho.statusTrecho === "no_imovel"
                                    ? "#92400e"
                                    : "#1d4ed8",
                            }}
                          >
                            {trecho.statusTrecho === "concluido"
                              ? "Visita Concluída ✓"
                              : trecho.statusTrecho === "no_imovel"
                                ? "No Imóvel Agora"
                                : trecho.statusTrecho === "a_caminho"
                                  ? "A Caminho"
                                  : "Aguardando"}
                          </span>
                        </div>

                        <h3 style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", margin: "6px 0 2px 0" }}>
                          {trecho.titulo}
                        </h3>
                        <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                          <MapPin size={13} style={{ display: "inline", verticalAlign: "middle" }} /> {trecho.endereco}{" "}
                          • {trecho.bairro}
                        </p>
                      </div>
                    </div>

                    {/* CONTROLES DE REORDENAÇÃO E REMOÇÃO */}
                    <div style={{ display: "flex", gap: "4px" }}>
                      <button
                        type="button"
                        onClick={() => reordenarTrecho(idx, "cima")}
                        disabled={idx === 0}
                        title="Subir posição no roteiro"
                        style={{
                          padding: "6px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: idx === 0 ? "not-allowed" : "pointer",
                        }}
                      >
                        <MoveUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => reordenarTrecho(idx, "baixo")}
                        disabled={idx === roteiro.imoveisOrdemOtimizada.length - 1}
                        title="Descer posição no roteiro"
                        style={{
                          padding: "6px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: idx === roteiro.imoveisOrdemOtimizada.length - 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <MoveDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removerImovelDoRoteiro(trecho.imovelCodigo)}
                        title="Remover imóvel da rota"
                        style={{
                          padding: "6px 8px",
                          background: "#fee2e2",
                          border: "1px solid #fecaca",
                          color: "#b91c1c",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontWeight: "bold",
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* INFORMAÇÕES DE CHAVES E DETALHES DO IMÓVEL */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.2fr 1fr",
                      gap: "10px",
                      background: "#f8fafc",
                      padding: "10px 14px",
                      borderRadius: "6px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                      marginBottom: "12px",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          color: "#0369a1",
                          fontWeight: 700,
                        }}
                      >
                        <Key size={14} /> {trecho.gavetaClaviculario || "Claviculário Casa Nova"}
                      </div>
                      <div style={{ color: "#64748b", marginTop: "2px" }}>
                        {trecho.quartos} quartos ({trecho.suites} suítes) • {trecho.vagas} vagas de garagem
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "15px", fontWeight: 800, color: "#16a34a" }}>
                        R$ {trecho.valorVenda ? trecho.valorVenda.toLocaleString("pt-BR") : "Consulte"},00
                      </div>
                      <div style={{ color: "#64748b", fontSize: "11px" }}>
                        Trecho: {trecho.distanciaKmTrecho} km (~{trecho.tempoEstimadoMinutos} min)
                      </div>
                    </div>
                  </div>

                  {/* CHECKLIST PRÉ-VISITA DO CORRETOR */}
                  <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "10px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#475569" }}>
                      Checklist do Corretor para este imóvel:
                    </span>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: "8px",
                        marginTop: "6px",
                        fontSize: "11px",
                      }}
                    >
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={trecho.checklist?.chavesRetiradas}
                          onChange={() => alternarChecklist(trecho.sequencia, "chavesRetiradas")}
                        />
                        <span>Chaves na mão</span>
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={trecho.checklist?.proprietarioNotificado}
                          onChange={() => alternarChecklist(trecho.sequencia, "proprietarioNotificado")}
                        />
                        <span>Dono notificado</span>
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={trecho.checklist?.arCondicionadoLuzes}
                          onChange={() => alternarChecklist(trecho.sequencia, "arCondicionadoLuzes")}
                        />
                        <span>Luzes/Ar ligados</span>
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
                        <input
                          type="checkbox"
                          checked={trecho.checklist?.fichaVisitaPronta}
                          onChange={() => alternarChecklist(trecho.sequencia, "fichaVisitaPronta")}
                        />
                        <span>Ficha impressa</span>
                      </label>
                    </div>
                  </div>

                  {/* BOTÕES DE AÇÃO RÁPIDA POR TRECHO */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "12px",
                      borderTop: "1px dashed #e2e8f0",
                      paddingTop: "10px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "a_caminho")}
                        style={{
                          padding: "5px 10px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        A Caminho
                      </button>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "no_imovel")}
                        style={{
                          padding: "5px 10px",
                          background: "#fef3c7",
                          border: "1px solid #fde68a",
                          borderRadius: "4px",
                          fontSize: "11px",
                          color: "#92400e",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        No Imóvel
                      </button>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "concluido")}
                        style={{
                          padding: "5px 10px",
                          background: "#dcfce7",
                          border: "1px solid #bbf7d0",
                          borderRadius: "4px",
                          fontSize: "11px",
                          color: "#166534",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Visita Concluída
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setImovelOpinar(trecho.imovelCodigo);
                        setAbaAtiva("opiniao_360");
                      }}
                      style={{
                        padding: "5px 12px",
                        background: "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "700",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Star size={12} /> Colher Opinião 360
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* COLUNA LATERAL: DADOS DO AGENDAMENTO E IA */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "18px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: 800, margin: "0 0 12px 0", color: "#0f172a" }}>
                Dados do Agendamento (CRM)
              </h3>
              <div style={{ fontSize: "12px", lineHeight: "1.7", color: "#334155" }}>
                <p style={{ margin: "0 0 6px 0" }}>
                  <strong>Cliente:</strong> {roteiro.clienteNome}
                </p>
                <p style={{ margin: "0 0 6px 0" }}>
                  <strong>WhatsApp:</strong> {roteiro.clienteTelefone}
                </p>
                <p style={{ margin: "0 0 6px 0" }}>
                  <strong>Data da Visita:</strong> {roteiro.dataVisita}
                </p>
                <p style={{ margin: "0 0 6px 0" }}>
                  <strong>Corretor Responsável:</strong> Rodrigo Gonçalves (CRECI J 6949 / MT)
                </p>
                <p style={{ margin: "0 0 6px 0" }}>
                  <strong>Ponto de Encontro:</strong> Sede Casa Nova (Av. Brasil, Tangará da Serra)
                </p>
                <p style={{ margin: 0 }}>
                  <strong>Total de Paradas:</strong> {roteiro.imoveisOrdemOtimizada.length} imóveis selecionados
                </p>
              </div>
            </div>

            <div style={{ background: "#eff6ff", borderRadius: "10px", border: "1px solid #bfdbfe", padding: "18px" }}>
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: 800,
                  margin: "0 0 8px 0",
                  color: "#1e40af",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sparkles size={16} /> Dica de Negociação da IA Forense
              </h3>
              <p style={{ fontSize: "12px", color: "#1e3a8a", lineHeight: "1.6", margin: 0 }}>{clienteAtual.dicaIa}</p>
            </div>

            <div style={{ background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "18px" }}>
              <h3 style={{ fontSize: "13px", fontWeight: 800, margin: "0 0 10px 0", color: "#0f172a" }}>
                🔑 Claviculário Físico da Casa Nova
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "11px" }}>
                {roteiro.imoveisOrdemOtimizada.map((t) => (
                  <div
                    key={t.sequencia}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "6px 8px",
                      background: "#ffffff",
                      borderRadius: "4px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <span>
                      <strong>{t.imovelCodigo}</strong>: {t.gavetaClaviculario}
                    </span>
                    <span style={{ color: t.checklist?.chavesRetiradas ? "#16a34a" : "#ea580c", fontWeight: "700" }}>
                      {t.checklist?.chavesRetiradas ? "Na mão ✓" : "Retirar"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: OPINIÃO 360 & TERMÔMETRO DE COMPRA */}
      {roteiro && abaAtiva === "opiniao_360" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "24px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "16px", color: "#0f172a" }}>
              Avaliação Pericial da Visita (Feedback do Cliente 360)
            </h2>

            <form onSubmit={salvarOpiniao} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Selecione o Imóvel Avaliado:
                </label>
                <select
                  value={imovelOpinar}
                  onChange={(e) => setImovelOpinar(e.target.value)}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                >
                  {roteiro.imoveisOrdemOtimizada.map((t) => (
                    <option key={t.imovelCodigo} value={t.imovelCodigo}>
                      {t.sequencia}º - {t.titulo} ({t.bairro})
                    </option>
                  ))}
                </select>
              </div>

              {/* AVALIAÇÃO POR 5 CRITÉRIOS FORENSES */}
              <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#334155" }}>
                  Avaliação Detalhada por Critério (1 a 5 estrelas):
                </span>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: "12px",
                    marginTop: "10px",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <span>Localização & Bairro:</span>
                    <div style={{ display: "flex", gap: "4px", marginTop: "2px" }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setCriterios({ ...criterios, localizacao: n })}
                          style={{
                            border: "none",
                            background: "none",
                            cursor: "pointer",
                            fontSize: "18px",
                            color: n <= criterios.localizacao ? "#eab308" : "#cbd5e1",
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span>Planta & Espaço Interno:</span>
                    <div style={{ display: "flex", gap: "4px", marginTop: "2px" }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setCriterios({ ...criterios, planta: n })}
                          style={{
                            border: "none",
                            background: "none",
                            cursor: "pointer",
                            fontSize: "18px",
                            color: n <= criterios.planta ? "#eab308" : "#cbd5e1",
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span>Acabamento & Conservação:</span>
                    <div style={{ display: "flex", gap: "4px", marginTop: "2px" }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setCriterios({ ...criterios, acabamento: n })}
                          style={{
                            border: "none",
                            background: "none",
                            cursor: "pointer",
                            fontSize: "18px",
                            color: n <= criterios.acabamento ? "#eab308" : "#cbd5e1",
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span>Custo-Benefício vs Mercado:</span>
                    <div style={{ display: "flex", gap: "4px", marginTop: "2px" }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          type="button"
                          key={n}
                          onClick={() => setCriterios({ ...criterios, custoBeneficio: n })}
                          style={{
                            border: "none",
                            background: "none",
                            cursor: "pointer",
                            fontSize: "18px",
                            color: n <= criterios.custoBeneficio ? "#eab308" : "#cbd5e1",
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* TERMÔMETRO DE COMPRA */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 800, marginBottom: "6px" }}>
                  <Flame size={14} style={{ display: "inline", verticalAlign: "middle", color: "#ea580c" }} />{" "}
                  Termômetro de Compra do Cliente:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setTermometro("muito_quente")}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      border: termometro === "muito_quente" ? "2px solid #ea580c" : "1px solid #cbd5e1",
                      background: termometro === "muito_quente" ? "#fff7ed" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#c2410c",
                      cursor: "pointer",
                    }}
                  >
                    🔥 Muito Quente
                  </button>
                  <button
                    type="button"
                    onClick={() => setTermometro("quente")}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      border: termometro === "quente" ? "2px solid #f97316" : "1px solid #cbd5e1",
                      background: termometro === "quente" ? "#fff7ed" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#ea580c",
                      cursor: "pointer",
                    }}
                  >
                    Quente
                  </button>
                  <button
                    type="button"
                    onClick={() => setTermometro("morno")}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      border: termometro === "morno" ? "2px solid #eab308" : "1px solid #cbd5e1",
                      background: termometro === "morno" ? "#fefce8" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#854d0e",
                      cursor: "pointer",
                    }}
                  >
                    Morno
                  </button>
                  <button
                    type="button"
                    onClick={() => setTermometro("frio")}
                    style={{
                      padding: "8px",
                      borderRadius: "6px",
                      border: termometro === "frio" ? "2px solid #64748b" : "1px solid #cbd5e1",
                      background: termometro === "frio" ? "#f1f5f9" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Frio (Descartou)
                  </button>
                </div>
              </div>

              {/* DECISÃO FINAL */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>
                  Decisão Preliminar do Cliente:
                </label>
                <select
                  value={decisao}
                  onChange={(e) =>
                    setDecisao(
                      e.target.value as
                        | "Gostou e vai enviar proposta"
                        | "Gostou mas quer ver mais opções"
                        | "Descartou o imóvel",
                    )
                  }
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                >
                  <option value="Gostou e vai enviar proposta">Gostou e vai enviar proposta oficial</option>
                  <option value="Gostou mas quer ver mais opções">Gostou mas quer ver mais opções comparativas</option>
                  <option value="Descartou o imóvel">Descartou o imóvel</option>
                </select>
              </div>

              {/* OBSERVAÇÕES E TRANSCRIÇÃO DE ÁUDIO */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <label style={{ fontSize: "12px", fontWeight: 700 }}>Parecer do Corretor / Observações:</label>
                  <button
                    type="button"
                    onClick={simularGravacaoVoz}
                    disabled={gravandoAudio}
                    style={{
                      background: gravandoAudio ? "#ef4444" : "#f1f5f9",
                      color: gravandoAudio ? "#ffffff" : "#0f172a",
                      border: "1px solid #cbd5e1",
                      padding: "4px 8px",
                      borderRadius: "4px",
                      fontSize: "11px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <Mic size={12} /> {gravandoAudio ? "Gravando áudio..." : "Gravar Áudio da Opinião (IA)"}
                  </button>
                </div>
                <textarea
                  value={obs}
                  onChange={(e) => setObs(e.target.value)}
                  placeholder="Ex: O cliente elogiou a suíte master e a iluminação natural, mas achou o quintal um pouco menor do que imaginava..."
                  rows={3}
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
                  background: "#16a34a",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "none",
                  fontWeight: 800,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle2 size={16} /> Gravar Opinião 360 no CRM
              </button>
            </form>
          </div>

          {/* HISTÓRICO DE OPINIÕES */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <h3 style={{ fontSize: "14px", fontWeight: 800, marginBottom: "12px", color: "#0f172a" }}>
              Histórico de Avaliações Registradas
            </h3>
            {roteiro.opiniaoCliente && roteiro.opiniaoCliente.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {roteiro.opiniaoCliente.map((op) => (
                  <div
                    key={op.imovelCodigo}
                    style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {op.imovelCodigo}
                      </span>
                      <span style={{ color: "#eab308", fontSize: "14px" }}>{"★".repeat(op.estrelas)}</span>
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 800, color: "#166534" }}>{op.decisao}</div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                      {op.avaliacaoPreco} • {op.avaliacaoConservacao}
                    </div>
                    {op.observacoes && (
                      <p style={{ fontSize: "11px", color: "#334155", marginTop: "6px", fontStyle: "italic" }}>
                        "{op.observacoes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>Nenhuma opinião registrada ainda.</p>
            )}
          </div>
        </div>
      )}

      {/* ABA 3: FICHA DE VISITA OFICIAL (A4 PARA IMPRESSÃO) */}
      {roteiro && abaAtiva === "ficha_a4" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            padding: "30px",
            maxWidth: "800px",
            margin: "0 auto",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "2px solid #0f172a",
              paddingBottom: "16px",
              marginBottom: "20px",
            }}
          >
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                CASA NOVA IMÓVEIS & CONSTRUTORA LTDA
              </h2>
              <div style={{ fontSize: "12px", color: "#64748b" }}>
                CRECI J 6949 • CNPJ 31.442.890/0001-92 • Tangará da Serra/MT
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                background: "#2563eb",
                color: "#ffffff",
                padding: "8px 14px",
                borderRadius: "6px",
                border: "none",
                fontWeight: 700,
                fontSize: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <Printer size={14} /> Imprimir Ficha A4
            </button>
          </div>

          <h3
            style={{
              fontSize: "15px",
              fontWeight: 800,
              textAlign: "center",
              textTransform: "uppercase",
              marginBottom: "16px",
            }}
          >
            Termo de Visitação Imobiliária & Reconhecimento de Intermediação
          </h3>

          <div
            style={{
              fontSize: "12px",
              lineHeight: "1.6",
              color: "#334155",
              background: "#f8fafc",
              padding: "14px",
              borderRadius: "6px",
              border: "1px solid #e2e8f0",
              marginBottom: "16px",
            }}
          >
            <p style={{ margin: "0 0 6px 0" }}>
              <strong>CLIENTE VISITANTE:</strong> {roteiro.clienteNome} | <strong>CONTATO:</strong>{" "}
              {roteiro.clienteTelefone}
            </p>
            <p style={{ margin: 0 }}>
              <strong>CORRETOR CREDENCIADO:</strong> Rodrigo Gonçalves (CRECI J 6949 / MT)
            </p>
          </div>

          <h4 style={{ fontSize: "13px", fontWeight: 800, margin: "16px 0 8px 0" }}>
            ROL DE IMÓVEIS VISITADOS NESTA DATA ({roteiro.dataVisita}):
          </h4>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", marginBottom: "20px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Seq</th>
                <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Código</th>
                <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Imóvel / Endereço</th>
                <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Bairro</th>
                <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Horário</th>
              </tr>
            </thead>
            <tbody>
              {roteiro.imoveisOrdemOtimizada.map((t) => (
                <tr key={t.sequencia}>
                  <td style={{ padding: "6px", border: "1px solid #cbd5e1", textAlign: "center" }}>{t.sequencia}</td>
                  <td style={{ padding: "6px", border: "1px solid #cbd5e1", fontWeight: "bold" }}>{t.imovelCodigo}</td>
                  <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                    {t.titulo} ({t.endereco})
                  </td>
                  <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>{t.bairro}</td>
                  <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>{t.horarioPrevisto}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <p
            style={{
              fontSize: "10px",
              lineHeight: "1.5",
              color: "#64748b",
              textAlign: "justify",
              marginBottom: "30px",
            }}
          >
            O(A) visitante acima qualificado(a) declara que foi acompanhado(a) pelo corretor de imóveis credenciado pela
            CASA NOVA IMÓVEIS nos imóveis acima descritos, comprometendo-se, em caso de compra, locação ou permuta
            direta ou indireta com os proprietários dos mesmos, no prazo de até 180 (cento e oitenta) dias a contar
            desta data, ao pagamento integral dos honorários de corretagem devidos, conforme estabelecido nos Artigos
            727 e 728 do Código Civil Brasileiro.
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "40px", marginTop: "40px" }}>
            <div style={{ textAlign: "center", borderTop: "1px solid #0f172a", paddingTop: "6px" }}>
              <div style={{ fontSize: "12px", fontWeight: "bold" }}>{roteiro.clienteNome}</div>
              <div style={{ fontSize: "10px", color: "#64748b" }}>Assinatura do Cliente Visitante</div>
            </div>
            <div style={{ textAlign: "center", borderTop: "1px solid #0f172a", paddingTop: "6px" }}>
              <div style={{ fontSize: "12px", fontWeight: "bold" }}>Rodrigo Gonçalves</div>
              <div style={{ fontSize: "10px", color: "#64748b" }}>Corretor Responsável - CRECI J 6949</div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: AUTOMAÇÃO DE AGRADECIMENTO WHATSAPP */}
      {roteiro && abaAtiva === "whatsapp" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            padding: "24px",
            maxWidth: "700px",
            margin: "0 auto",
          }}
        >
          <h2 style={{ fontSize: "16px", fontWeight: 800, marginBottom: "12px", color: "#0f172a" }}>
            Automação de Agradecimento Pós-Visita (WhatsApp)
          </h2>
          <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "16px" }}>
            Mensagem personalizada com os imóveis visitados em Tangará da Serra e link direto para proposta e simulação
            Caixa.
          </p>

          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              padding: "16px",
              borderRadius: "8px",
              whiteSpace: "pre-wrap",
              fontSize: "13px",
              lineHeight: "1.6",
              color: "#14532d",
              marginBottom: "20px",
            }}
          >
            {gerarTextoWhatsApp()}
          </div>

          <button
            type="button"
            onClick={enviarWhatsApp}
            style={{
              background: "#16a34a",
              color: "#ffffff",
              padding: "12px 24px",
              borderRadius: "8px",
              border: "none",
              fontWeight: 800,
              fontSize: "14px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "0 auto",
              boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
            }}
          >
            <Send size={18} /> Abrir Fila WhatsApp (Construtora) & Iniciar Conversa
          </button>
          <div style={{ marginTop: "12px", textAlign: "center" }}>
            <a
              href={`https://wa.me/${roteiro.clienteTelefone.replace(/\D/g, "")}?text=${encodeURIComponent(gerarTextoWhatsApp())}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: "12px", color: "#16a34a", textDecoration: "underline", fontWeight: 600 }}
            >
              Ou clique aqui para abrir diretamente no WhatsApp Web externo
            </a>
          </div>
        </div>
      )}

      {/* MODAL PARA ADICIONAR IMÓVEL DO ACERVO REAL DE TANGARÁ DA SERRA */}
      {modalAdicionarAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "24px",
              borderRadius: "14px",
              maxWidth: "760px",
              width: "100%",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
              }}
            >
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Adicionar Imóvel de Tangará da Serra à Rota
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Catálogo oficial Casa Nova Imóveis • {catalogo.length} imóveis disponíveis
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalAdicionarAberto(false)}
                style={{
                  border: "none",
                  background: "#f1f5f9",
                  borderRadius: "6px",
                  padding: "6px 10px",
                  fontSize: "14px",
                  fontWeight: "bold",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            {/* FILTROS DE BUSCA */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: "10px", marginBottom: "16px" }}>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: "10px", top: "11px", color: "#94a3b8" }} />
                <input
                  type="text"
                  placeholder="Buscar por código, título ou rua..."
                  value={buscaCatalogo}
                  onChange={(e) => setBuscaCatalogo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px 8px 32px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <select
                value={filtroBairro}
                onChange={(e) => setFiltroBairro(e.target.value)}
                style={{
                  padding: "8px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                  color: "#334155",
                }}
              >
                <option value="todos">Todos os Bairros</option>
                {bairrosUnicos.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* LISTA DE IMÓVEIS DISPONÍVEIS */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {catalogoFiltrado.map((im) => {
                const jaEstaNaRota = roteiro?.imoveisOrdemOtimizada.some((t) => t.imovelCodigo === im.codigo);
                return (
                  <div
                    key={im.codigo}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      border: "1px solid #e2e8f0",
                      padding: "12px",
                      borderRadius: "8px",
                      background: jaEstaNaRota ? "#f1f5f9" : "#ffffff",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                      <img
                        src={
                          im.fotoFachada ||
                          "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=400&q=80"
                        }
                        alt={im.titulo}
                        style={{
                          width: "72px",
                          height: "54px",
                          borderRadius: "6px",
                          objectFit: "cover",
                          border: "1px solid #cbd5e1",
                        }}
                      />
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              background: "#e0f2fe",
                              color: "#0369a1",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            {im.codigo}
                          </span>
                          <span style={{ fontSize: "11px", color: "#64748b" }}>
                            {im.bairro} • {im.quartos} qts ({im.suites} suítes)
                          </span>
                        </div>
                        <h4 style={{ fontSize: "13px", fontWeight: 800, margin: "4px 0 2px 0", color: "#0f172a" }}>
                          {im.titulo}
                        </h4>
                        <div style={{ fontSize: "12px", fontWeight: 800, color: "#16a34a" }}>
                          R$ {im.valorVenda.toLocaleString("pt-BR")},00
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => adicionarImovelAoRoteiro(im)}
                      disabled={jaEstaNaRota}
                      style={{
                        padding: "8px 14px",
                        background: jaEstaNaRota ? "#94a3b8" : "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: jaEstaNaRota ? "not-allowed" : "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {jaEstaNaRota ? "✓ Já na Rota" : "+ Incluir na Rota"}
                    </button>
                  </div>
                );
              })}

              {catalogoFiltrado.length === 0 && (
                <div style={{ textAlign: "center", padding: "24px", color: "#64748b", fontSize: "13px" }}>
                  Nenhum imóvel encontrado para os filtros selecionados.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RoteiroVisitasOtimizado;
