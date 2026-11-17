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
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { fetchPainel } from "../lib/fetch-painel";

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
}

export function RoteiroVisitasOtimizado() {
  const [roteiro, setRoteiro] = useState<Roteiro | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [abaAtiva, setAbaAtiva] = useState<"mapa_roteiro" | "opiniao_360" | "ficha_a4" | "whatsapp">("mapa_roteiro");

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
  const [avaliacaoPreco, setAvaliacaoPreco] = useState<"Abaixo do mercado" | "Preço justo" | "Acima do mercado">(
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

  const carregarCatalogo = useCallback(async () => {
    try {
      const res = await fetchPainel("/api/crm/visitas-roteiro/imoveis-catalogo");
      const data = await res.json();
      if (data.ok && data.imoveis) {
        setCatalogo(data.imoveis);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  const gerarRoteiro = useCallback(async (codigosCustom?: string[]) => {
    setCarregando(true);
    setMensagem("");
    try {
      const res = await fetchPainel("/api/crm/visitas-roteiro/otimizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clienteNome: "",
          clienteTelefone: "+55 (65) 99877-3311",
          dataVisita: "2026-11-18",
          pontoPartida: "Sede Casa Nova (Av. Brasil, nº 1200 - Centro, Tangará da Serra/MT)",
          imoveisCodigos: codigosCustom || ["CS1042", "SB2080", "AP2670"],
        }),
      });
      const data = await res.json();
      if (data.ok && data.roteiro) {
        setRoteiro(data.roteiro);
        setMensagem(data.mensagem);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    gerarRoteiro();
    carregarCatalogo();
  }, [gerarRoteiro, carregarCatalogo]);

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
    setMensagem(`Ordem do trecho ${temp.imovelCodigo} alterada com sucesso!`);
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

  const alterarStatusTrecho = (sequencia: number, status: TrechoRoteiro["statusTrecho"]) => {
    if (!roteiro) return;
    const novos = roteiro.imoveisOrdemOtimizada.map((t) => {
      if (t.sequencia === sequencia) {
        return { ...t, statusTrecho: status };
      }
      return t;
    });
    setRoteiro({ ...roteiro, imoveisOrdemOtimizada: novos });
    setMensagem(`Status do imóvel na sequência ${sequencia} atualizado!`);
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

  const simularGravacaoVoz = () => {
    setGravandoAudio(true);
    setTimeout(() => {
      setGravandoAudio(false);
      setAudioGravado(true);
      setObs((prev) =>
        prev
          ? `${prev}\n\n[Transcrição IA de Áudio]: "O cliente Lucas adorou a área gourmet e o tamanho da piscina. Ficou muito empolgado com a possibilidade de usar o FGTS na entrada!"`
          : '[Transcrição IA de Áudio]: "O cliente Lucas adorou a área gourmet e o tamanho da piscina. Ficou muito empolgado com a possibilidade de usar o FGTS na entrada!"',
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
      console.error(err);
    }
  };

  const abrirGoogleMaps = () => {
    if (!roteiro) return;
    const origin = encodeURIComponent("Av. Brasil, Centro, Tangará da Serra - MT");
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
    return `Olá ${roteiro.clienteNome}! Tudo bem? Aqui é o Rodrigo Gonçalves da *Casa Nova Imóveis & Construtora* (CRECI J 6949).\n\nFoi uma satisfação enorme apresentar os imóveis hoje em nosso roteiro de visitas:\n${roteiro.imoveisOrdemOtimizada
      .map(
        (t) =>
          `• *${t.sequencia}. ${t.titulo}* (${t.bairro}) - R$ ${t.valorVenda ? t.valorVenda.toLocaleString("pt-BR") : "Consulte"}`,
      )
      .join(
        "\n",
      )}\n\nFicou com alguma dúvida ou gostaria de formatar uma *proposta oficial* ou simular seu financiamento na *Caixa Econômica Federal*? Estou à sua inteira disposição!\n\n_Casa Nova Imóveis - Realizando Sonhos em Tangará da Serra/MT_`;
  };

  const enviarWhatsApp = () => {
    if (!roteiro) return;
    const foneLimpo = roteiro.clienteTelefone.replace(/\D/g, "");
    const url = `https://wa.me/${foneLimpo}?text=${encodeURIComponent(gerarTextoWhatsApp())}`;
    window.open(url, "_blank");
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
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
            <Navigation style={{ color: "#2563eb" }} />
            Roteiro de Visitas Otimizado & Opinião do Cliente 360
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Logística urbana em Tangará da Serra, navegação GPS (Google Maps / Waze), checklist de claviculário,
            avaliação 360 e ficha oficial.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setModalAdicionarAberto(true)}
            style={{
              background: "#eff6ff",
              color: "#1d4ed8",
              padding: "10px 14px",
              borderRadius: "8px",
              border: "1px solid #bfdbfe",
              fontWeight: "600",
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
              fontWeight: "600",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            <Car size={16} /> Recalcular Rota Otimizada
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
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Navegação por Abas */}
      <div style={{ display: "flex", gap: "6px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("mapa_roteiro")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "mapa_roteiro" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "mapa_roteiro" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Compass size={16} /> Rota Urbana & Trechos
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("opiniao_360")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: abaAtiva === "opiniao_360" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "opiniao_360" ? "#2563eb" : "#64748b",
            fontWeight: "600",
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
            borderBottom: abaAtiva === "ficha_a4" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "ficha_a4" ? "#2563eb" : "#64748b",
            fontWeight: "600",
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
            borderBottom: abaAtiva === "whatsapp" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "whatsapp" ? "#2563eb" : "#64748b",
            fontWeight: "600",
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

      {roteiro && abaAtiva === "mapa_roteiro" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: "20px" }}>
          {/* Coluna Principal: Trechos e Mapa */}
          <div>
            {/* Barra de Ações Rápidas de Navegação */}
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
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#1e293b" }}>
                  Navegação no Celular do Corretor:
                </span>
                <button
                  type="button"
                  onClick={abrirGoogleMaps}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#2563eb",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Navigation size={14} /> Abrir Rota no Google Maps
                </button>
                <button
                  type="button"
                  onClick={abrirWaze}
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#0284c7",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Compass size={14} /> Abrir no Waze
                </button>
              </div>

              <div style={{ fontSize: "13px", fontWeight: "bold", color: "#166534" }}>
                Total: {roteiro.distanciaTotalKm} km • ~{roteiro.tempoTotalDeslocamentoMinutos} min
              </div>
            </div>

            {/* Mapa Ilustrado SVG de Tangará da Serra */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a" }}>
                  Traçado da Rota Urbana em Tangará da Serra/MT
                </span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>
                  Trânsito: Livre (Av. Brasil e Av. Tancredo Neves)
                </span>
              </div>
              <div
                style={{
                  width: "100%",
                  height: "180px",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="100%" height="100%" viewBox="0 0 600 180" style={{ position: "absolute", inset: 0 }}>
                  <title>Traçado da Rota Urbana Tangará da Serra</title>
                  {/* Linhas de trajeto */}
                  <line x1="80" y1="90" x2="220" y2="50" stroke="#3b82f6" strokeWidth="4" strokeDasharray="6,4" />
                  <line x1="220" y1="50" x2="380" y2="120" stroke="#3b82f6" strokeWidth="4" strokeDasharray="6,4" />
                  <line x1="380" y1="120" x2="520" y2="80" stroke="#3b82f6" strokeWidth="4" strokeDasharray="6,4" />

                  {/* Ponto 0: Sede Casa Nova */}
                  <circle cx="80" cy="90" r="14" fill="#1e293b" />
                  <text x="80" y="94" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                    0
                  </text>
                  <text x="80" y="120" fill="#1e293b" fontSize="10" fontWeight="bold" textAnchor="middle">
                    Sede (Av. Brasil)
                  </text>

                  {/* Ponto 1: Jardim Tarumã */}
                  <circle cx="220" cy="50" r="14" fill="#2563eb" />
                  <text x="220" y="54" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                    1
                  </text>
                  <text x="220" y="30" fill="#2563eb" fontSize="10" fontWeight="bold" textAnchor="middle">
                    Parada 1: Jd. Tarumã
                  </text>

                  {/* Ponto 2: Jardim Buritis */}
                  <circle cx="380" cy="120" r="14" fill="#2563eb" />
                  <text x="380" y="124" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                    2
                  </text>
                  <text x="380" y="150" fill="#2563eb" fontSize="10" fontWeight="bold" textAnchor="middle">
                    Parada 2: Jd. Buritis
                  </text>

                  {/* Ponto 3: Centro */}
                  <circle cx="520" cy="80" r="14" fill="#2563eb" />
                  <text x="520" y="84" fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle">
                    3
                  </text>
                  <text x="520" y="110" fill="#2563eb" fontSize="10" fontWeight="bold" textAnchor="middle">
                    Parada 3: Centro
                  </text>
                </svg>
              </div>
            </div>

            {/* Lista Interativa de Trechos com Reordenação e Checklist */}
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {roteiro.imoveisOrdemOtimizada.map((trecho, idx) => (
                <div
                  key={trecho.sequencia}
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
                    }}
                  >
                    <div style={{ display: "flex", gap: "12px" }}>
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "#2563eb",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "bold",
                          fontSize: "16px",
                          flexShrink: 0,
                        }}
                      >
                        {trecho.sequencia}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
                              background: "#e0f2fe",
                              color: "#0369a1",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            {trecho.imovelCodigo}
                          </span>
                          <span style={{ fontSize: "12px", color: "#64748b" }}>Previsão: {trecho.horarioPrevisto}</span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "bold",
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
                        <h3 style={{ fontSize: "15px", fontWeight: "bold", color: "#0f172a", margin: "4px 0 2px 0" }}>
                          {trecho.titulo}
                        </h3>
                        <p style={{ fontSize: "12px", color: "#64748b", margin: 0 }}>
                          <MapPin size={13} style={{ display: "inline", verticalAlign: "middle" }} /> {trecho.endereco}{" "}
                          • {trecho.bairro}
                        </p>
                      </div>
                    </div>

                    {/* Controles de Reordenação e Status */}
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
                    </div>
                  </div>

                  {/* Informações de Chaves e Detalhes do Imóvel */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.2fr 1fr",
                      gap: "10px",
                      background: "#f8fafc",
                      padding: "10px",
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
                          fontWeight: "600",
                        }}
                      >
                        <Key size={14} /> {trecho.gavetaClaviculario || "Claviculário Casa Nova"}
                      </div>
                      <div style={{ color: "#64748b", marginTop: "2px" }}>
                        {trecho.quartos} quartos ({trecho.suites} suítes) • {trecho.vagas} vagas de garagem
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "14px", fontWeight: "bold", color: "#166534" }}>
                        R$ {trecho.valorVenda ? trecho.valorVenda.toLocaleString("pt-BR") : "Consulte"},00
                      </div>
                      <div style={{ color: "#64748b", fontSize: "11px" }}>
                        Trecho: {trecho.distanciaKmTrecho} km (~{trecho.tempoEstimadoMinutos} min)
                      </div>
                    </div>
                  </div>

                  {/* Checklist Pré-Visita do Corretor */}
                  <div style={{ borderTop: "1px solid #f1f5f9", paddingTop: "10px" }}>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>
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

                  {/* Botões de Ação Rápida por Trecho */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: "12px",
                      borderTop: "1px dashed #e2e8f0",
                      paddingTop: "8px",
                    }}
                  >
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "a_caminho")}
                        style={{
                          padding: "4px 8px",
                          background: "#f1f5f9",
                          border: "1px solid #cbd5e1",
                          borderRadius: "4px",
                          fontSize: "11px",
                          cursor: "pointer",
                        }}
                      >
                        A Caminho
                      </button>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "no_imovel")}
                        style={{
                          padding: "4px 8px",
                          background: "#fef3c7",
                          border: "1px solid #fde68a",
                          borderRadius: "4px",
                          fontSize: "11px",
                          color: "#92400e",
                          cursor: "pointer",
                        }}
                      >
                        No Imóvel
                      </button>
                      <button
                        type="button"
                        onClick={() => alterarStatusTrecho(trecho.sequencia, "concluido")}
                        style={{
                          padding: "4px 8px",
                          background: "#dcfce7",
                          border: "1px solid #bbf7d0",
                          borderRadius: "4px",
                          fontSize: "11px",
                          color: "#166534",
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
                        padding: "4px 10px",
                        background: "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Star size={12} /> Colher Opinião do Cliente
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Coluna Lateral: Resumo do Cliente e Próximos Passos */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "16px" }}>
              <h3 style={{ fontSize: "14px", fontWeight: "bold", margin: "0 0 10px 0", color: "#0f172a" }}>
                Dados do Agendamento
              </h3>
              <div style={{ fontSize: "12px", lineHeight: "1.6", color: "#334155" }}>
                <p>
                  <strong>Cliente:</strong> {roteiro.clienteNome}
                </p>
                <p>
                  <strong>WhatsApp:</strong> {roteiro.clienteTelefone}
                </p>
                <p>
                  <strong>Data da Visita:</strong> {roteiro.dataVisita}
                </p>
                <p>
                  <strong>Corretor Responsável:</strong> Rodrigo Gonçalves (CRECI J 6949)
                </p>
                <p>
                  <strong>Ponto de Encontro:</strong> Sede Casa Nova (Av. Brasil)
                </p>
              </div>
            </div>

            <div style={{ background: "#eff6ff", borderRadius: "10px", border: "1px solid #bfdbfe", padding: "16px" }}>
              <h3
                style={{
                  fontSize: "14px",
                  fontWeight: "bold",
                  margin: "0 0 6px 0",
                  color: "#1e40af",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Sparkles size={16} /> Dica de Negociação da IA
              </h3>
              <p style={{ fontSize: "12px", color: "#1e3a8a", lineHeight: "1.5", margin: 0 }}>
                Lucas prioriza espaço gourmet e financiamento Caixa. No imóvel 1 (Jd. Tarumã), destaque a laje
                estrutural e o valor da parcela simulada (R$ 2.450/mês na Tabela SAC).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Aba 2: Opinião 360 e Termômetro de Compra */}
      {roteiro && abaAtiva === "opiniao_360" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "20px" }}>
          {/* Formulário de Avaliação Detalhada */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "24px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "16px", color: "#0f172a" }}>
              Avaliação Pericial da Visita (Feedback do Cliente 360)
            </h2>

            <form onSubmit={salvarOpiniao} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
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

              {/* Avaliação por 5 Critérios Forenses */}
              <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#334155" }}>
                  Avaliação Detalhada por Critério (1 a 5 estrelas):
                </span>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: "10px",
                    marginTop: "8px",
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

              {/* Termômetro de Compra */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "6px" }}>
                  <Flame size={14} style={{ display: "inline", verticalAlign: "middle", color: "#ea580c" }} />{" "}
                  Termômetro do Cliente:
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
                      fontWeight: "bold",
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
                      fontWeight: "bold",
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
                      fontWeight: "bold",
                      color: "#a16207",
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
                      background: termometro === "frio" ? "#f8fafc" : "#ffffff",
                      fontSize: "11px",
                      fontWeight: "bold",
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Frio
                  </button>
                </div>
              </div>

              {/* Parecer e Decisão */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                    Decisão Imediata:
                  </label>
                  <select
                    value={decisao}
                    onChange={(e) => setDecisao(e.target.value as OpiniaoCliente["decisao"])}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="Gostou e vai enviar proposta">Gostou e vai enviar proposta</option>
                    <option value="Gostou mas quer ver mais opções">Gostou mas quer ver mais opções</option>
                    <option value="Descartou o imóvel">Descartou o imóvel</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                    Percepção de Preço:
                  </label>
                  <select
                    value={avaliacaoPreco}
                    onChange={(e) => setAvaliacaoPreco(e.target.value as OpiniaoCliente["avaliacaoPreco"])}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  >
                    <option value="Abaixo do mercado">Abaixo do mercado (Oportunidade)</option>
                    <option value="Preço justo">Preço justo</option>
                    <option value="Acima do mercado">Acima do mercado</option>
                  </select>
                </div>
              </div>

              {/* Gravação de Áudio / Observações */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "4px",
                  }}
                >
                  <label style={{ fontSize: "12px", fontWeight: "bold" }}>Depoimento / Objeções do Cliente:</label>
                  <button
                    type="button"
                    onClick={simularGravacaoVoz}
                    disabled={gravandoAudio}
                    style={{
                      background: gravandoAudio ? "#ef4444" : "#f1f5f9",
                      color: gravandoAudio ? "#ffffff" : "#2563eb",
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: "600",
                      cursor: "pointer",
                      display: "flex",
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
                  placeholder="Ex: O cliente elogiou a suíte master e a iluminação natural, mas achou o quintal um pouco menor do que imaginava para os dois cachorros..."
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
                  fontWeight: "bold",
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

          {/* Histórico de Opiniões Registradas */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <h3 style={{ fontSize: "14px", fontWeight: "bold", marginBottom: "12px", color: "#0f172a" }}>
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
                          fontWeight: "bold",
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
                    <div style={{ fontSize: "12px", fontWeight: "bold", color: "#166534" }}>{op.decisao}</div>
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

      {/* Aba 3: Ficha de Visita Oficial (A4 para Impressão) */}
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
              <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: 0, color: "#0f172a" }}>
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
                fontWeight: "600",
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
              fontWeight: "bold",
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

          <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "16px 0 8px 0" }}>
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

      {/* Aba 4: Envio de WhatsApp Pós-Visita */}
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
          <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", color: "#0f172a" }}>
            Automação de Agradecimento Pós-Visita (WhatsApp)
          </h2>
          <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "16px" }}>
            Mensagem pré-formatada pronta para envio direto com os imóveis visitados e botões de chamada para ação (Call
            to Action).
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
              padding: "12px 20px",
              borderRadius: "8px",
              border: "none",
              fontWeight: "bold",
              fontSize: "14px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: "0 auto",
            }}
          >
            <Send size={18} /> Abrir WhatsApp & Disparar Mensagem
          </button>
        </div>
      )}

      {/* Modal para Adicionar Imóvel de Oportunidade à Rota */}
      {modalAdicionarAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "24px",
              borderRadius: "10px",
              maxWidth: "600px",
              width: "90%",
              maxHeight: "80vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>Adicionar Imóvel do Acervo ao Roteiro</h3>
              <button
                type="button"
                onClick={() => setModalAdicionarAberto(false)}
                style={{ border: "none", background: "none", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {catalogo.map((im) => (
                <div
                  key={im.codigo}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: "1px solid #e2e8f0",
                    padding: "12px",
                    borderRadius: "8px",
                    background: "#f8fafc",
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: "bold",
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {im.codigo}
                    </span>
                    <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "4px 0 2px 0", color: "#0f172a" }}>
                      {im.titulo}
                    </h4>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      {im.bairro} • R$ {im.valorVenda.toLocaleString("pt-BR")},00
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => adicionarImovelAoRoteiro(im)}
                    style={{
                      padding: "6px 12px",
                      background: "#2563eb",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                    }}
                  >
                    + Incluir na Rota
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RoteiroVisitasOtimizado;
