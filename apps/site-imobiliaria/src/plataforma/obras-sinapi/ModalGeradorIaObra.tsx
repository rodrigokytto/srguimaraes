import { Sparkles, Wand2, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { formatarDataBr } from "./motorIaPrazosCronograma";
import type { ObraConstrucao, RequisicaoGeracaoIa } from "./tiposObrasSinapi";

interface Props {
  aberto: boolean;
  onFechar: () => void;
  onGerar: (requisicao: RequisicaoGeracaoIa) => void;
}

const PRESETS_RAPIDOS = [
  {
    titulo: "Retrofit Comercial · Pastelaria & Cozinha Industrial",
    prompt:
      "Reforma e retrofit comercial de lanchonete e cozinha industrial de 180m² com coifa e duto de exaustão, central de GLP, reforço metálico, piso epóxi antiderrapante e fachada ACM em Tangará da Serra-MT",
    area: 180,
    tipo: "Comercial / Loja" as const,
    padrao: "Alto Padrão" as const,
  },
  {
    titulo: "Casa Térrea Alto Padrão · Residencial Tarumã",
    prompt:
      "Construção de residência unifamiliar de alto padrão 245m² com fundações profundas hélice contínua, concreto armado fck 30 MPa, alvenaria cerâmica, porcelanato 90x90cm e forro de gesso acartonado",
    area: 245,
    tipo: "Residencial Alto Padrão" as const,
    padrao: "Alto Padrão" as const,
  },
  {
    titulo: "Sobrado Moderno · Jardim São Paulo",
    prompt:
      "Sobrado residencial moderno de 310m² com pé-direito duplo, estrutura mista concreto e aço, esquadrias pretas, piso aquecido e automação residencial",
    area: 310,
    tipo: "Sobrado Moderno" as const,
    padrao: "Luxo" as const,
  },
  {
    titulo: "Galpão Logístico & CD · Distrito Industrial",
    prompt:
      "Galpão logístico de 1.200m² com piso industrial de concreto polido fck 35 MPa, estrutura pré-moldada, cobertura termoacústica PIR e hidrantes AVCB",
    area: 1200,
    tipo: "Galpão Industrial / Logístico" as const,
    padrao: "Normal" as const,
  },
];

export default function ModalGeradorIaObra({ aberto, onFechar, onGerar }: Props) {
  const [promptDescricao, setPromptDescricao] = useState("");
  const [areaM2, setAreaM2] = useState<number>(180);
  const [tipoObra, setTipoObra] = useState<ObraConstrucao["tipo"]>("Comercial / Loja");
  const [padraoAcabamento, setPadraoAcabamento] = useState<"Normal" | "Alto Padrão" | "Luxo">("Alto Padrão");
  const [tamanhoEquipe, setTamanhoEquipe] = useState<"enxuta" | "media" | "reforcada">("reforcada");
  const [dataInicio, setDataInicio] = useState<string>(() => formatarDataBr(new Date()));
  const [gerando, setGerando] = useState(false);

  if (!aberto) return null;

  const handleAplicarPreset = (p: (typeof PRESETS_RAPIDOS)[0]) => {
    setPromptDescricao(p.prompt);
    setAreaM2(p.area);
    setTipoObra(p.tipo);
    setPadraoAcabamento(p.padrao);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGerando(true);
    setTimeout(() => {
      onGerar({
        promptDescricao: promptDescricao || `Obra ${tipoObra} - ${areaM2} m²`,
        areaM2,
        tipoObra,
        padraoAcabamento,
        tamanhoEquipe,
        dataInicioDesejada: dataInicio,
      });
      setGerando(false);
      onFechar();
    }, 400);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          maxWidth: 720,
          width: "100%",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            background: "linear-gradient(135deg, #d97706 0%, #b45309 100%)",
            color: "#ffffff",
            padding: "18px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 8,
                background: "rgba(255, 255, 255, 0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Wand2 size={22} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                Gerador Automático de Obras & Cronogramas com IA
              </h3>
              <span style={{ fontSize: 12, opacity: 0.9 }}>
                A IA da Guimarães Construtora gera a EAP analítica, códigos SINAPI-MT, quantitativos e prazos CPM.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* FORMULÁRIO */}
        <form
          onSubmit={handleSubmit}
          style={{ padding: 22, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}
        >
          {/* PRESETS RÁPIDOS */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Modelos Prontos Sugeridos pela IA (Clique para preencher rápido):
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {PRESETS_RAPIDOS.map((p) => (
                <button
                  key={p.titulo}
                  type="button"
                  onClick={() => handleAplicarPreset(p)}
                  style={{
                    padding: "8px 12px",
                    textAlign: "left",
                    borderRadius: 8,
                    border: "1px solid #fed7aa",
                    background: "#fffaf5",
                    cursor: "pointer",
                    fontSize: 11,
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                  }}
                >
                  <strong style={{ color: "#9a3412" }}>{p.titulo}</strong>
                  <span style={{ color: "#64748b" }}>
                    {p.area} m² · {p.tipo}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* ESCOPO LIVRE / PROMPT */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Descrição do Escopo / Memorial Descritivo (ou digite livremente o que deseja construir):
            </label>
            <textarea
              rows={3}
              required
              placeholder="Ex: Reforma e retrofit de restaurante comercial com cozinha industrial, duto de exaustão, central de gás GLP, reforço metálico, piso epóxi lavável e fachada em ACM..."
              value={promptDescricao}
              onChange={(e) => setPromptDescricao(e.target.value)}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                lineHeight: 1.4,
              }}
            />
          </div>

          {/* PARÂMETROS TÉCNICOS */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Área Construída / Reforma (m²)
              </label>
              <input
                type="number"
                min={20}
                max={15000}
                required
                value={areaM2}
                onChange={(e) => setAreaM2(parseFloat(e.target.value) || 100)}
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
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Tipologia Construtiva
              </label>
              <select
                value={tipoObra}
                onChange={(e) => setTipoObra(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#ffffff",
                }}
              >
                <option value="Comercial / Loja">Comercial / Loja & Gastronomia</option>
                <option value="Reforma & Retrofit">Reforma & Retrofit Técnico</option>
                <option value="Residencial Alto Padrão">Residencial Alto Padrão (Térrea)</option>
                <option value="Sobrado Moderno">Sobrado Moderno</option>
                <option value="Condomínio Fechado">Condomínio Fechado / Vila</option>
                <option value="Galpão Industrial / Logístico">Galpão Industrial / Logístico</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Padrão de Acabamento & BDI MT
              </label>
              <select
                value={padraoAcabamento}
                onChange={(e) => setPadraoAcabamento(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#ffffff",
                }}
              >
                <option value="Normal">Padrão Médio (SINAPI Desonerado)</option>
                <option value="Alto Padrão">Alto Padrão (Porcelanatos Retificados & Pintura Acrílica)</option>
                <option value="Luxo">Luxo (Automação, Pele de Vidro & Epóxi Polimérico)</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Dimensionamento de Equipes no Canteiro
              </label>
              <select
                value={tamanhoEquipe}
                onChange={(e) => setTamanhoEquipe(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#ffffff",
                }}
              >
                <option value="enxuta">Equipe Enxuta (Ritmo Econômico)</option>
                <option value="media">Equipe Padrão SINAPI (Ritmo Normal)</option>
                <option value="reforcada">Equipe Reforçada (Ritmo Acelerado / Menor Prazo)</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Data Prevista para Início dos Serviços
            </label>
            <input
              type="text"
              placeholder="DD/MM/AAAA"
              value={dataInicio}
              onChange={(e) => setDataInicio(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
              }}
            />
          </div>

          {/* O QUE A IA VAI ENTREGAR */}
          <div
            style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12, fontSize: 12 }}
          >
            <span style={{ fontWeight: 800, color: "#0f172a", display: "block", marginBottom: 4 }}>
              ⚡ O que a IA da Guimarães Construtora gerará automaticamente:
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, color: "#475569" }}>
              <div>✓ 15 a 25 serviços analíticos com códigos SINAPI-MT</div>
              <div>✓ Quantitativos e composições proporcionais à área</div>
              <div>✓ Produtividades diárias e dimensionamento de equipes</div>
              <div>✓ Cálculo do Caminho Crítico (CPM) e folgas</div>
              <div>✓ Cronograma físico-financeiro com Curva S</div>
              <div>✓ ART do CREA-MT e memória de cálculo de engenharia</div>
            </div>
          </div>

          {/* BOTÕES */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 10,
              marginTop: 6,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 14,
            }}
          >
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "9px 16px",
                borderRadius: 7,
                border: "1px solid #cbd5e1",
                background: "#f8fafc",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={gerando}
              style={{
                padding: "9px 24px",
                borderRadius: 7,
                border: "none",
                background: "#d97706",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 2px 6px rgba(217, 119, 6, 0.4)",
              }}
            >
              <Sparkles size={16} />
              {gerando ? "Gerando Obra com IA..." : "⚡ Gerar Obra & Cronograma Completo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
