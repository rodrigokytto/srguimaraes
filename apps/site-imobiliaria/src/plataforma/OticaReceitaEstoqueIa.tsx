import { AlertTriangle, Camera, Glasses, Package, Sparkles, TrendingDown } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export function OticaReceitaEstoqueIa() {
  const [aba, setAba] = useState<"receita_foto" | "especialista_estoque">("receita_foto");

  // Receita Foto
  const [fotoUrl, setFotoUrl] = useState("/storage/receitas/receita_oftalmo_tga.jpg");
  const [analisandoFoto, setAnalisandoFoto] = useState(false);
  const [resultadoReceita, setResultadoReceita] = useState<any>(null);
  const [avisoReceita501, setAvisoReceita501] = useState("");

  // Estoque Especialista
  const [dadosEstoque, setDadosEstoque] = useState<any>(null);
  const [avisoEstoque501, setAvisoEstoque501] = useState("");
  const [perguntaEstoque, setPerguntaEstoque] = useState(
    "Qual o melhor tratamento de lente para quem trabalha o dia todo no computador e qual o diagnóstico de reposição?",
  );
  const [consultandoIa, setConsultandoIa] = useState(false);
  const [respostaIa, setRespostaIa] = useState("");

  const carregarEstoque = useCallback(async () => {
    try {
      const res = await fetch("/api/otica/estoque/especialista-ia", {
        headers: cabecalhosAutenticados(),
      });
      const data = await res.json();
      if (data.ok) {
        setDadosEstoque(data);
      } else {
        setAvisoEstoque501(data.mensagem || "Estoque da ótica ainda não migrado (HTTP 501).");
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    carregarEstoque();
  }, [carregarEstoque]);

  const analisarReceita = async (e: React.FormEvent) => {
    e.preventDefault();
    setAnalisandoFoto(true);
    setResultadoReceita(null);
    setAvisoReceita501("");
    try {
      const res = await fetch("/api/otica/receita/analisar-foto", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ fotoReceitaUrl: fotoUrl }),
      });
      const data = await res.json();
      if (data.ok) {
        setResultadoReceita(data);
      } else {
        setAvisoReceita501(data.mensagem || "Leitura automática de receita oftalmológica desabilitada (HTTP 501).");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalisandoFoto(false);
    }
  };

  const consultarEspecialistaIa = async (e: React.FormEvent) => {
    e.preventDefault();
    setConsultandoIa(true);
    try {
      const res = await fetch("/api/otica/estoque/perguntar-ia", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ pergunta: perguntaEstoque }),
      });
      const data = await res.json();
      if (data.ok && data.resposta) {
        setRespostaIa(data.resposta);
      } else {
        setRespostaIa(
          avisoEstoque501 ||
            "Especialista de estoque indisponível enquanto o catálogo das unidades da ótica não for migrado.",
        );
      }
    } catch {
      setRespostaIa(
        avisoEstoque501 ||
          "Especialista de estoque indisponível enquanto o catálogo das unidades da ótica não for migrado.",
      );
    } finally {
      setConsultandoIa(false);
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
          <Glasses style={{ color: "#7c3aed" }} />
          Ótica Casa Nova: Leitura de Receita por Foto & Especialista de Estoque IA
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          OCR oftalmológico com extração precisa de graus (OD/OE, Esférico, Cilíndrico, Eixo e DNP) e inteligência de
          giro de armações e reposição de estoque.
        </p>
      </div>

      {/* Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAba("receita_foto")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "receita_foto" ? "2px solid #7c3aed" : "2px solid transparent",
            background: "none",
            color: aba === "receita_foto" ? "#7c3aed" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Camera size={16} /> Leitura de Receita por Foto (OCR)
        </button>
        <button
          type="button"
          onClick={() => setAba("especialista_estoque")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: aba === "especialista_estoque" ? "2px solid #7c3aed" : "2px solid transparent",
            background: "none",
            color: aba === "especialista_estoque" ? "#7c3aed" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Package size={16} /> Especialista de Estoque IA (Curva ABC & Giro)
        </button>
      </div>

      {/* ABA 1: Leitura de Receita por Foto */}
      {aba === "receita_foto" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1.2fr", gap: "20px" }}>
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Captura ou Envio da Receita Oftalmológica
            </h3>

            <form onSubmit={analisarReceita} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  border: "2px dashed #cbd5e1",
                  borderRadius: "8px",
                  padding: "24px",
                  textAlign: "center",
                  background: "#f8fafc",
                }}
              >
                <Camera size={36} style={{ color: "#7c3aed", margin: "0 auto 8px auto" }} />
                <div style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a" }}>
                  Tirar Foto da Receita ou Enviar Arquivo
                </div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                  Suporta receitas manuscritas de médicos de Tangará da Serra e impressos de refratores.
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  URL ou Caminho da Imagem:
                </label>
                <input
                  type="text"
                  value={fotoUrl}
                  onChange={(e) => setFotoUrl(e.target.value)}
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
                disabled={analisandoFoto}
                style={{
                  background: "#7c3aed",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {analisandoFoto ? "Processando OCR Oftalmológico..." : "Extrair Graus e Recomendar Lentes (IA)"}
              </button>
            </form>
          </div>

          {/* Resultado do OCR e Lentes Recomendadas */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Dados Extraídos da Receita & Prescrição
            </h3>

            {resultadoReceita ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div
                  style={{
                    background: "#faf5ff",
                    border: "1px solid #e9d5ff",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                >
                  <strong>Paciente:</strong> {resultadoReceita.dadosExtraidos.pacienteNome}
                  <br />
                  <strong>Médico:</strong> {resultadoReceita.dadosExtraidos.medicoOftalmologista} •{" "}
                  <strong>Validade:</strong> {resultadoReceita.dadosExtraidos.dataReceita}
                </div>

                {/* Tabela de Graus OD e OE */}
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", textAlign: "center" }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9" }}>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Olho</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Esférico (Grau)</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Cilíndrico (Astigmatismo)</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>Eixo</th>
                      <th style={{ padding: "6px", border: "1px solid #cbd5e1" }}>DNP</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", fontWeight: "bold" }}>OD (Direito)</td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", color: "#7c3aed", fontWeight: "bold" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.esferico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.cilindrico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoDireitoOD.eixo}°
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.dnpMilimetros.od} mm
                      </td>
                    </tr>
                    <tr>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", fontWeight: "bold" }}>OE (Esquerdo)</td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1", color: "#7c3aed", fontWeight: "bold" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.esferico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.cilindrico}
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.olhoEsquerdoOE.eixo}°
                      </td>
                      <td style={{ padding: "6px", border: "1px solid #cbd5e1" }}>
                        {resultadoReceita.dadosExtraidos.dnpMilimetros.oe} mm
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Sugestão de Lentes */}
                <div
                  style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", padding: "12px", borderRadius: "8px" }}
                >
                  <span style={{ fontSize: "11px", fontWeight: "bold", color: "#065f46" }}>
                    Lente Ideal Recomendada pela IA:
                  </span>
                  <div style={{ fontSize: "13px", fontWeight: "bold", color: "#166534", marginTop: "2px" }}>
                    {resultadoReceita.lentesRecomendadasIa[0].tipo} (
                    {resultadoReceita.lentesRecomendadasIa[0].espessuraIndice})
                  </div>
                  <div style={{ fontSize: "11px", color: "#047857", marginTop: "2px" }}>
                    {resultadoReceita.lentesRecomendadasIa[0].tratamento}
                  </div>
                  <div style={{ fontSize: "11px", color: "#334155", marginTop: "4px" }}>
                    Benefício: {resultadoReceita.lentesRecomendadasIa[0].beneficio}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                {avisoReceita501 ? (
                  <div
                    role="alert"
                    style={{
                      background: "#fffbeb",
                      border: "1px solid #fde68a",
                      color: "#92400e",
                      padding: "12px",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  >
                    <strong>Serviço Desabilitado (HTTP 501):</strong> {avisoReceita501}
                  </div>
                ) : (
                  <p style={{ fontSize: "12px", color: "#64748b" }}>
                    Envie a foto da receita para verificar a disponibilidade do extrator óptico.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {aba === "especialista_estoque" && !dadosEstoque && (
        <div
          role="alert"
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            color: "#92400e",
            padding: "16px",
            borderRadius: "10px",
            fontSize: "13px",
          }}
        >
          <strong>Catálogo da Ótica Pendente de Migração (HTTP 501):</strong>{" "}
          {avisoEstoque501 || "Nenhum item de estoque migrado para análise de giro."}
        </div>
      )}

      {/* ABA 2: Especialista de Estoque IA */}
      {aba === "especialista_estoque" && dadosEstoque && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 12px 0", color: "#0f172a" }}>
              Alertas de Estoque & Curva ABC (Análise IA)
            </h3>

            {/* Armações Paradas */}
            <div
              style={{
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "14px",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "bold",
                  color: "#c2410c",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AlertTriangle size={16} /> Armações com Baixo Giro (Mais de 90 dias sem venda)
              </span>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                {dadosEstoque.analiseGiroEstoque.armaçoesParadasMais90Dias.map((a: any) => (
                  <div
                    key={a.modelo}
                    style={{
                      background: "#ffffff",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #ffedd5",
                      fontSize: "11px",
                    }}
                  >
                    <strong>{a.modelo}</strong> — <span style={{ color: "#ea580c" }}>{a.diasEstoque} dias parado</span>
                    <div style={{ color: "#475569", marginTop: "2px" }}>Ação da IA: {a.acaoSugerida}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Reposição Urgente */}
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "14px",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "bold",
                  color: "#991b1b",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <TrendingDown size={16} /> Alerta de Reposição Crítica de Lentes
              </span>
              <div style={{ marginTop: "8px" }}>
                {dadosEstoque.analiseGiroEstoque.alertaReposicaoLentesGiroRapido.map((l: any) => (
                  <div
                    key={l.grau}
                    style={{
                      background: "#ffffff",
                      padding: "8px",
                      borderRadius: "6px",
                      border: "1px solid #fee2e2",
                      fontSize: "11px",
                    }}
                  >
                    <strong>{l.grau}</strong>
                    <div style={{ color: "#dc2626", fontWeight: "bold" }}>
                      Estoque Atual: {l.estoqueAtual} unid. (Mínimo: {l.estoqueMinimo} unid.) • {l.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Marcas Curva A */}
            {Array.isArray(dadosEstoque.analiseGiroEstoque.marcasMaisVendidasCurvaA) && (
              <div
                style={{
                  background: "#faf5ff",
                  border: "1px solid #e9d5ff",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              >
                <strong style={{ color: "#6b21a8" }}>Marcas Líderes na Curva A:</strong>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                  {dadosEstoque.analiseGiroEstoque.marcasMaisVendidasCurvaA.map((m: string) => (
                    <span
                      key={m}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #d8b4fe",
                        color: "#581c87",
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: "bold",
                      }}
                    >
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Chat com Dra. Íris (Especialista IA de Ótica) */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 8px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Sparkles size={16} style={{ color: "#7c3aed" }} /> {dadosEstoque.especialistaNome}
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0" }}>
              Consulte a IA sobre harmonização facial com armações, compatibilidade de lentes finas e giro de produtos.
            </p>

            <form onSubmit={consultarEspecialistaIa} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <textarea
                value={perguntaEstoque}
                onChange={(e) => setPerguntaEstoque(e.target.value)}
                rows={3}
                style={{
                  width: "100%",
                  padding: "8px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "12px",
                }}
              />
              <button
                type="submit"
                disabled={consultandoIa}
                style={{
                  background: "#7c3aed",
                  color: "#ffffff",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {consultandoIa ? "Consultando Dra. Íris..." : "Consultar Especialista IA"}
              </button>
            </form>

            {respostaIa && (
              <div
                style={{
                  marginTop: "14px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  lineHeight: "1.5",
                  color: "#1e293b",
                }}
              >
                {respostaIa}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default OticaReceitaEstoqueIa;
