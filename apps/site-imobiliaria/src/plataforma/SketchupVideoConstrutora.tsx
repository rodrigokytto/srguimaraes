import { Building2, Download, FileCheck, HardHat, Play, Sparkles, Truck, Video } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import { CentralAlertasAtivosWahaPanel } from "./CentralAlertasAtivosWahaPanel";

interface ProjetoSketchup {
  id: string;
  nome: string;
  arquivoOrigem: string;
  camerasDetectadas: string[];
  statusVideo: string;
  videoUrl: string;
  duracaoSegundos: number;
  narracaoIa: string;
}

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
  const [projetos, setProjetos] = useState<ProjetoSketchup[]>([]);
  const [projetoSelecionado, setProjetoSelecionado] = useState<string>("skp-01");
  const [estiloVisual, setEstiloVisual] = useState<"azul_casanova" | "cinematico" | "minimalista">("azul_casanova");
  const [gerandoVideo, setGerandoVideo] = useState(false);
  const [videoFinal, setVideoFinal] = useState<any>(null);

  // Suprimentos DIFAL MT
  const [fornecedorCnpj, setFornecedorCnpj] = useState("03.221.849/0001-33");
  const [estadoOrigem, setEstadoOrigem] = useState<"SP" | "PR" | "SC" | "MG" | "MT">("SP");
  const [valorMercadoria, setValorMercadoria] = useState(120000);
  const [pesoToneladas, setPesoToneladas] = useState(18);
  const [resultadoTributario, setResultadoTributario] = useState<any>(null);

  // Índices & Commodities
  const [indices, setIndices] = useState<any>(null);
  const [commodities, setCommodities] = useState<CommodityItem[]>([]);

  // Auditoria Contratos Construtora
  const [contratoNome, setContratoNome] = useState("Empreitada Global - Lançamento Residencial Tarumã");
  const [fornecedorNome, setFornecedorNome] = useState("Construtora & Pré-Moldados MT Ltda");
  const [valorContrato, setValorContrato] = useState(250000);
  const [retencaoInss, setRetencaoInss] = useState(true);
  const [resultadoAuditoria, setResultadoAuditoria] = useState<any>(null);

  const carregarDados = useCallback(async () => {
    try {
      const [resSkp, resInd] = await Promise.all([
        fetch("/api/construtora/sketchup-video/projetos"),
        fetch("/api/construtora/indices/monitor-commodities"),
      ]);
      const [dSkp, dInd] = await Promise.all([resSkp.json(), resInd.json()]);
      if (dSkp.ok) setProjetos(dSkp.projetosSketchup);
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
    setVideoFinal(null);
    try {
      const res = await fetch("/api/construtora/sketchup-video/gerar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projetoNome: projetos.find((p) => p.id === projetoSelecionado)?.nome,
          estiloEfeitos: estiloVisual,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setVideoFinal(data.videoGerado);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGerandoVideo(false);
    }
  };

  const calcularDifalFrete = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/construtora/suprimentos/cnd-difal-frete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fornecedorCnpj,
          estadoOrigem,
          valorMercadoria,
          pesoToneladas,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoTributario(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const auditarContratoConstrutora = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/construtora/contratos/auditoria-juridica-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      <BarraNavegacaoRapidaModulos360 tituloModulo="SketchUp 3D, DIFAL SEFAZ-MT & Índices SINAPI" />
      <CentralAlertasAtivosWahaPanel
        categoriaFoco="OSCILACAO_INCC_SINAPI_COMMODITIES"
        tituloCustom="Sentinela WhatsApp (Casito/WAHA) — Oscilações Críticas do INCC, CUB-MT, SINAPI & Insumos"
      />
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
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Projetos SketchUp 3D Disponíveis no Canteiro
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {projetos.map((p) => (
                <div
                  key={p.id}
                  style={{
                    background: "#ffffff",
                    border: projetoSelecionado === p.id ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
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
                        Arquivo: {p.arquivoOrigem}
                      </span>
                      <h4 style={{ fontSize: "14px", fontWeight: "bold", margin: "4px 0", color: "#0f172a" }}>
                        {p.nome}
                      </h4>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        Câmeras: {p.camerasDetectadas.join(" • ")}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProjetoSelecionado(p.id)}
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
          </div>

          {/* Painel de Renderização */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Sparkles size={16} style={{ color: "#eab308" }} /> Estúdio de Renderização 3D
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Efeitos Especiais & Paleta de Cor:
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
                  <option value="cinematico">Cinemático 4K com luz do entardecer de Tangará</option>
                  <option value="minimalista">Minimalista Arquitetônico com linhas de corte</option>
                </select>
              </div>

              <button
                type="button"
                onClick={gerarVideo}
                disabled={gerandoVideo}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "12px",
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
                <Play size={16} />{" "}
                {gerandoVideo ? "Renderizando Vídeo da Obra no Cluster..." : "Gerar Vídeo Realista 3D"}
              </button>
            </div>

            {videoFinal && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: "14px",
                  borderRadius: "8px",
                }}
              >
                <span style={{ fontSize: "11px", fontWeight: "bold", color: "#166534" }}>
                  Vídeo Gerado com Sucesso ✓
                </span>
                <h4 style={{ fontSize: "14px", fontWeight: "bold", margin: "4px 0", color: "#14532d" }}>
                  {videoFinal.titulo}
                </h4>
                <div style={{ fontSize: "12px", color: "#166534" }}>
                  {videoFinal.resolucao} • {videoFinal.estiloVisual}
                </div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                  Narrador: {videoFinal.narradorVoz}
                </div>
                <a
                  href={videoFinal.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    marginTop: "10px",
                    padding: "6px 12px",
                    background: "#16a34a",
                    color: "#ffffff",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: "bold",
                  }}
                >
                  <Download size={14} /> Baixar Vídeo MP4
                </a>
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
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                >
                  <strong style={{ color: "#065f46" }}>{resultadoTributario.cndEstadualSefazMt.situacao}</strong>
                  <div style={{ color: "#047857" }}>
                    {resultadoTributario.cndEstadualSefazMt.numeroCertidao} (Validade:{" "}
                    {resultadoTributario.cndEstadualSefazMt.validade})
                  </div>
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
                FGV
              </span>
              <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "6px 0 2px 0", color: "#0f172a" }}>
                INCC-DI (Nacional)
              </h3>
              <div style={{ fontSize: "20px", fontWeight: "bold", color: "#d97706" }}>
                {indices.inccDiFgv.indiceAtual}
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                Acumulado 12 meses: {indices.inccDiFgv.acumulado12Meses}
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
                R$ {indices.cubMtSinduscon.padraoR1NormalM2.toFixed(2)}/m²
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                Variação: {indices.cubMtSinduscon.variacaoMensal} • Alto Padrão: R${" "}
                {indices.cubMtSinduscon.padraoR1AltoM2.toFixed(2)}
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
                SINAPI MT ({indices.sinapiCaixaIbgeMt.tabelaMesRef})
              </h3>
              <div style={{ fontSize: "20px", fontWeight: "bold", color: "#16a34a" }}>
                R$ {indices.sinapiCaixaIbgeMt.custoMedioM2Mt.toFixed(2)}/m²
              </div>
              <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                Regime: {indices.sinapiCaixaIbgeMt.desoneracao}
              </div>
            </div>
          </div>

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
