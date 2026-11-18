import type React from "react";
import { useEffect, useState } from "react";
import type { CandidatoHomonimoIa, ResultadoDesambiguacaoIa, VinculoCnpjIa } from "./homonimos-ia";
import { analisarHomonimosEDiligenciaIa } from "./homonimos-ia";

interface ModalDesambiguacaoHomonimosIaProps {
  aberto: boolean;
  onFechar: () => void;
  termoPesquisado: string;
  onSelecionarCandidato: (candidato: CandidatoHomonimoIa) => void;
}

export const ModalDesambiguacaoHomonimosIa: React.FC<ModalDesambiguacaoHomonimosIaProps> = ({
  aberto,
  onFechar,
  termoPesquisado,
  onSelecionarCandidato,
}) => {
  const [cidadeFiltro, setCidadeFiltro] = useState<string | null>(null);
  const [maeFiltro, setMaeFiltro] = useState<string | null>(null);
  const [cnpjFiltro, setCnpjFiltro] = useState<string | null>(null);
  const [faixaEtariaFiltro, setFaixaEtariaFiltro] = useState<string | null>(null);

  const [resultadoIa, setResultadoIa] = useState<ResultadoDesambiguacaoIa>(() =>
    analisarHomonimosEDiligenciaIa(termoPesquisado || "Rodrigo Gonçalves"),
  );
  const [candidatoIdAtivo, setCandidatoIdAtivo] = useState<string | null>(null);
  const [modoVisualizacao, setModoVisualizacao] = useState<"cards" | "matriz">("cards");

  useEffect(() => {
    if (!aberto) return;
    const res = analisarHomonimosEDiligenciaIa(termoPesquisado || "Rodrigo Gonçalves", {
      cidade: cidadeFiltro || undefined,
      filiacaoMae: maeFiltro || undefined,
      vinculoCnpj: cnpjFiltro || undefined,
      faixaEtaria: faixaEtariaFiltro || undefined,
    });
    setResultadoIa(res);
    if (!candidatoIdAtivo && res.candidatoRecomendado) {
      setCandidatoIdAtivo(res.candidatoRecomendado.id);
    }
  }, [aberto, termoPesquisado, cidadeFiltro, maeFiltro, cnpjFiltro, faixaEtariaFiltro, candidatoIdAtivo]);

  if (!aberto) return null;

  const candidatoSelecionado =
    resultadoIa.candidatos.find((c: CandidatoHomonimoIa) => c.id === candidatoIdAtivo) ||
    resultadoIa.candidatoRecomendado;

  const handleConfirmar = () => {
    if (candidatoSelecionado) {
      onSelecionarCandidato(candidatoSelecionado);
      onFechar();
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(2, 6, 23, 0.85)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          maxWidth: 960,
          maxHeight: "92vh",
          backgroundColor: "#0f172a",
          border: "1.5px solid rgba(16, 185, 129, 0.4)",
          borderRadius: 16,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          color: "#f8fafc",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            padding: "16px 24px",
            background: "linear-gradient(to right, #0f172a, #1e293b, rgba(6, 78, 59, 0.6))",
            borderBottom: "1px solid rgba(16, 185, 129, 0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: "rgba(16, 185, 129, 0.2)",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
              }}
            >
              🤖
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#ffffff", letterSpacing: "0.02em" }}>
                  Motor de IA Forense · Desambiguação de Homônimos
                </h3>
                <span
                  style={{
                    padding: "2px 8px",
                    fontSize: 11,
                    fontWeight: 700,
                    borderRadius: 999,
                    backgroundColor: "rgba(16, 185, 129, 0.2)",
                    color: "#6ee7b7",
                    border: "1px solid rgba(16, 185, 129, 0.4)",
                  }}
                >
                  Provimento CNJ nº 88/2019
                </span>
              </div>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#cbd5e1" }}>
                Pesquisa profunda para <span style={{ fontWeight: 700, color: "#6ee7b7" }}>"{termoPesquisado}"</span>:
                identificação de homônimos, vínculos societários (CNPJ) e cartórios.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: 8,
              color: "#94a3b8",
              background: "transparent",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
              fontSize: 18,
              lineHeight: 1,
            }}
            title="Fechar"
          >
            ✕
          </button>
        </div>

        {/* Corpo com scroll */}
        <div style={{ padding: 24, overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
          {/* Alerta / Análise Cognitiva do Casito */}
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              backgroundColor: "rgba(6, 78, 59, 0.3)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              display: "flex",
              alignItems: "flex-start",
              gap: 12,
            }}
          >
            <span style={{ fontSize: 24, lineHeight: 1 }}>💡</span>
            <div style={{ fontSize: 12, color: "#e2e8f0", lineHeight: 1.6 }}>
              <strong style={{ display: "block", color: "#6ee7b7", marginBottom: 4 }}>
                Diagnóstico Cognitivo da Inteligência Artificial:
              </strong>
              {resultadoIa.analiseCognitivaCasito}
            </div>
          </div>

          {/* Perguntas Interativas de Refinamento (Chips) */}
          <div
            style={{
              backgroundColor: "rgba(30, 41, 59, 0.6)",
              border: "1px solid rgba(51, 65, 85, 0.6)",
              borderRadius: 12,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h4
                style={{
                  margin: 0,
                  fontSize: 12,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  color: "#34d399",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>🎯</span> Questionamentos Inteligentes para Refino e Assertividade 100%
              </h4>
              {(cidadeFiltro || maeFiltro || cnpjFiltro || faixaEtariaFiltro) && (
                <button
                  type="button"
                  onClick={() => {
                    setCidadeFiltro(null);
                    setMaeFiltro(null);
                    setCnpjFiltro(null);
                    setFaixaEtariaFiltro(null);
                  }}
                  style={{
                    background: "transparent",
                    border: "none",
                    fontSize: 12,
                    color: "#fbbf24",
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Limpar Filtros de Refino
                </button>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 16,
                fontSize: 12,
              }}
            >
              {/* Pergunta 1: Cidade / Município */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "#e2e8f0", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>📍</span> 1. Qual é a comarca / município de domicílio?
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {["Tangará da Serra/MT", "Cuiabá/MT", "Goiânia/GO", "São Paulo/SP"].map((cid) => {
                    const ativo = cidadeFiltro === cid;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setCidadeFiltro(ativo ? null : cid)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          background: ativo ? "#059669" : "#0f172a",
                          color: ativo ? "#ffffff" : "#cbd5e1",
                          border: ativo ? "1px solid #34d399" : "1px solid #334155",
                          boxShadow: ativo ? "0 2px 6px rgba(5, 150, 105, 0.4)" : "none",
                        }}
                      >
                        {ativo ? "✓ " : ""}
                        {cid}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pergunta 2: Filiação Materna */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "#e2e8f0", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>👩</span> 2. Qual é a filiação materna (nome da mãe)?
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {["Conforme Certidão / RG do Titular", "Outra Fonte Segura"].map((mae) => {
                    const ativo = maeFiltro === mae;
                    return (
                      <button
                        key={mae}
                        type="button"
                        onClick={() => setMaeFiltro(ativo ? null : mae)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          background: ativo ? "#059669" : "#0f172a",
                          color: ativo ? "#ffffff" : "#cbd5e1",
                          border: ativo ? "1px solid #34d399" : "1px solid #334155",
                          boxShadow: ativo ? "0 2px 6px rgba(5, 150, 105, 0.4)" : "none",
                        }}
                      >
                        {ativo ? "✓ " : ""}
                        {mae}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pergunta 3: Vínculo Societário / CNPJ */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "#e2e8f0", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>🏢</span> 3. Qual é o ramo ou vínculo empresarial (CNPJ)?
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {[
                    "Empresa Fictícia Biorrefinaria",
                    "Produtor Rural / Fazenda",
                    "Clínica Médica",
                    "Tecnologia & Sistemas",
                  ].map((cnpjRamo) => {
                    const ativo = cnpjFiltro === cnpjRamo;
                    return (
                      <button
                        key={cnpjRamo}
                        type="button"
                        onClick={() => setCnpjFiltro(ativo ? null : cnpjRamo)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          background: ativo ? "#059669" : "#0f172a",
                          color: ativo ? "#ffffff" : "#cbd5e1",
                          border: ativo ? "1px solid #34d399" : "1px solid #334155",
                          boxShadow: ativo ? "0 2px 6px rgba(5, 150, 105, 0.4)" : "none",
                        }}
                      >
                        {ativo ? "✓ " : ""}
                        {cnpjRamo}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pergunta 4: Faixa Etária */}
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "#e2e8f0", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>
                  <span>🎂</span> 4. Faixa etária aproximada:
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {["40 a 45 anos", "30 a 39 anos", "50 anos ou mais"].map((faixa) => {
                    const ativo = faixaEtariaFiltro === faixa;
                    return (
                      <button
                        key={faixa}
                        type="button"
                        onClick={() => setFaixaEtariaFiltro(ativo ? null : faixa)}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 8,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                          background: ativo ? "#059669" : "#0f172a",
                          color: ativo ? "#ffffff" : "#cbd5e1",
                          border: ativo ? "1px solid #34d399" : "1px solid #334155",
                          boxShadow: ativo ? "0 2px 6px rgba(5, 150, 105, 0.4)" : "none",
                        }}
                      >
                        {ativo ? "✓ " : ""}
                        {faixa}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Comparativo de Candidatos Encontrados */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setModoVisualizacao("cards")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: modoVisualizacao === "cards" ? "#059669" : "#1e293b",
                    color: modoVisualizacao === "cards" ? "#ffffff" : "#94a3b8",
                    border: modoVisualizacao === "cards" ? "1px solid #34d399" : "1px solid #334155",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span>🗂️</span> Cards com 4 Quadrantes
                </button>
                <button
                  type="button"
                  id="btn-modo-matriz-homonimos"
                  onClick={() => setModoVisualizacao("matriz")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: modoVisualizacao === "matriz" ? "#059669" : "#1e293b",
                    color: modoVisualizacao === "matriz" ? "#ffffff" : "#94a3b8",
                    border: modoVisualizacao === "matriz" ? "1px solid #34d399" : "1px solid #334155",
                    transition: "all 0.15s ease",
                  }}
                >
                  <span>📊</span> Matriz Comparativa Forense (Lado a Lado)
                </button>
              </div>
              <span style={{ fontSize: 12, color: "#34d399", fontWeight: 700 }}>
                Convergência Geral: {resultadoIa.assertividadeGeral}
              </span>
            </div>

            {modoVisualizacao === "cards" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {resultadoIa.candidatos.map((cand: CandidatoHomonimoIa) => {
                  const isSelected = cand.id === candidatoIdAtivo;
                  const isTopScore = cand.scoreAssertividade >= 95;
                  return (
                    <button
                      type="button"
                      key={cand.id}
                      onClick={() => setCandidatoIdAtivo(cand.id)}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: 16,
                        borderRadius: 12,
                        cursor: "pointer",
                        transition: "all 0.2s ease",
                        backgroundColor: isSelected ? "rgba(30, 41, 59, 0.95)" : "rgba(15, 23, 42, 0.8)",
                        border: isSelected ? "1.5px solid #10b981" : "1px solid #1e293b",
                        boxShadow: isSelected ? "0 10px 25px -5px rgba(16, 185, 129, 0.2)" : "none",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                          <span style={{ fontSize: 15, fontWeight: 800, color: "#ffffff", letterSpacing: "0.01em" }}>
                            {cand.nomeCompleto}
                          </span>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontFamily: "monospace",
                              fontWeight: 700,
                              backgroundColor: "#1e293b",
                              color: "#cbd5e1",
                              border: "1px solid #334155",
                            }}
                          >
                            {cand.cpfMascarado}
                          </span>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 800,
                              backgroundColor: isTopScore ? "rgba(16, 185, 129, 0.2)" : "rgba(245, 158, 11, 0.2)",
                              color: isTopScore ? "#6ee7b7" : "#fcd34d",
                              border: isTopScore
                                ? "1px solid rgba(16, 185, 129, 0.4)"
                                : "1px solid rgba(245, 158, 11, 0.4)",
                            }}
                          >
                            {cand.scoreAssertividade}% Assertividade
                          </span>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>{cand.destaqueRegional}</span>
                      </div>

                      {/* Detalhes do Candidato */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                          gap: 8,
                          fontSize: 12,
                          color: "#cbd5e1",
                          marginTop: 8,
                          paddingTop: 8,
                          borderTop: "1px solid rgba(51, 65, 85, 0.6)",
                        }}
                      >
                        <div>
                          <span style={{ color: "#64748b", display: "block" }}>Município / Bairro:</span>
                          <strong style={{ color: "#ffffff" }}>
                            {cand.cidade}/{cand.uf} ({cand.bairro})
                          </strong>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", display: "block" }}>Filiação Materna:</span>
                          <strong style={{ color: "#ffffff" }}>{cand.filiacaoMae}</strong>
                        </div>
                        <div>
                          <span style={{ color: "#64748b", display: "block" }}>Ocupação / Cargo:</span>
                          <strong style={{ color: "#ffffff" }}>{cand.ocupacaoPrincipal}</strong>
                        </div>
                      </div>

                      {/* Vínculos Societários CNPJ */}
                      {cand.vinculosCnpj.length > 0 && (
                        <div
                          style={{
                            marginTop: 10,
                            paddingTop: 8,
                            borderTop: "1px solid rgba(51, 65, 85, 0.4)",
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: 8,
                            fontSize: 12,
                          }}
                        >
                          <span
                            style={{ color: "#94a3b8", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <span>🏢</span> Vínculos CNPJ / QSA:
                          </span>
                          {cand.vinculosCnpj.map((v: VinculoCnpjIa) => (
                            <span
                              key={v.cnpj}
                              style={{
                                padding: "2px 8px",
                                borderRadius: 4,
                                backgroundColor: "#1e293b",
                                border: "1px solid #334155",
                                color: "#e2e8f0",
                                fontSize: 11,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <span style={{ color: "#34d399", fontFamily: "monospace", fontWeight: 700 }}>
                                {v.cnpjFormatado}
                              </span>
                              <span>•</span>
                              <span style={{ fontWeight: 600 }}>{v.razaoSocial}</span>
                              <span style={{ color: "#94a3b8" }}>({v.cargo})</span>
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Matrículas Imobiliárias e Certidões */}
                      <div
                        style={{
                          marginTop: 8,
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          fontSize: 11,
                          color: "#94a3b8",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span>📜 1º Ofício RI:</span>
                          <strong style={{ color: "#e2e8f0" }}>
                            {cand.imoveisMatriculasTangara.length > 0
                              ? cand.imoveisMatriculasTangara[0]
                              : "Sem imóveis registrados em TGA"}
                          </strong>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ color: "#34d399" }}>✓ CENPROT: {cand.certidoes.cenprotProtestos}</span>
                          <span>•</span>
                          <span style={{ color: "#34d399" }}>✓ TJMT: {cand.certidoes.processosAtivosTjmt}</span>
                          <span>•</span>
                          <span style={{ color: "#34d399" }}>✓ CNDT: {cand.certidoes.certidaoTrt23Cndt}</span>
                        </div>
                      </div>

                      {/* QUADRANTES FORENSES METICULOSOS DE IA (SELEÇÃO ATIVA) */}
                      {isSelected && (
                        <div
                          style={{
                            marginTop: 14,
                            paddingTop: 12,
                            borderTop: "1.5px dashed rgba(16, 185, 129, 0.4)",
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                            gap: 10,
                            fontSize: 11,
                          }}
                        >
                          {/* 1. Capacidade Caixa Habitacional */}
                          {cand.capacidadeFinanceiraCaixa && (
                            <div
                              style={{
                                backgroundColor: "rgba(15, 23, 42, 0.8)",
                                padding: 10,
                                borderRadius: 8,
                                border: "1px solid rgba(14, 165, 233, 0.3)",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  color: "#38bdf8",
                                  marginBottom: 4,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <span>🏦</span> CAPACIDADE CAIXA & HABITACIONAL
                              </div>
                              <div style={{ color: "#cbd5e1", lineHeight: 1.4 }}>
                                <div>
                                  • <strong>Score Habitacional:</strong>{" "}
                                  {cand.capacidadeFinanceiraCaixa.scoreHabitacionalCaixa} pts (
                                  {cand.capacidadeFinanceiraCaixa.categoriaCaixa})
                                </div>
                                <div>
                                  • <strong>Financiamento Máximo:</strong>{" "}
                                  {cand.capacidadeFinanceiraCaixa.capacidadeMaximaFinanciamento} (
                                  {cand.capacidadeFinanceiraCaixa.sistemaAmortizacaoRecomendado})
                                </div>
                                <div>
                                  • <strong>Prestação Teto (30%):</strong>{" "}
                                  {cand.capacidadeFinanceiraCaixa.prestacaoMaxima30Renda} (Renda:{" "}
                                  {cand.capacidadeFinanceiraCaixa.rendaComprovadaMes})
                                </div>
                                <div>
                                  • <strong>Saldo FGTS p/ Entrada:</strong>{" "}
                                  {cand.capacidadeFinanceiraCaixa.usoFgtsEntrada}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 2. Risco Forense & Prevenção à Fraude */}
                          {cand.analiseRiscoCompliance && (
                            <div
                              style={{
                                backgroundColor: "rgba(15, 23, 42, 0.8)",
                                padding: 10,
                                borderRadius: 8,
                                border: "1px solid rgba(16, 185, 129, 0.3)",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  color: "#34d399",
                                  marginBottom: 4,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <span>🛡️</span> COMPLIANCE PLD/CFT & FRAUDE
                              </div>
                              <div style={{ color: "#cbd5e1", lineHeight: 1.4 }}>
                                <div>
                                  • <strong>Enquadramento PEP:</strong> {cand.analiseRiscoCompliance.statusPep}
                                </div>
                                <div>
                                  • <strong>Score Anti-Fraude:</strong> {cand.analiseRiscoCompliance.scoreRiscoFraude}
                                  /1000 ({cand.analiseRiscoCompliance.classificacaoRisco})
                                </div>
                                <div>
                                  • <strong>Listas Restritivas:</strong> {cand.analiseRiscoCompliance.listasRestritivas}
                                </div>
                                <div>
                                  • <strong>SEMA-MT / IBAMA:</strong> {cand.analiseRiscoCompliance.embargosAmbientais}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 3. Outorga Conjugal e Notarial */}
                          {cand.qualificacaoNotarialOutorga && (
                            <div
                              style={{
                                backgroundColor: "rgba(15, 23, 42, 0.8)",
                                padding: 10,
                                borderRadius: 8,
                                border: "1px solid rgba(168, 85, 247, 0.3)",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  color: "#c084fc",
                                  marginBottom: 4,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <span>⚖️</span> REGIME DE BENS & OUTORGA CC
                              </div>
                              <div style={{ color: "#cbd5e1", lineHeight: 1.4 }}>
                                <div>
                                  • <strong>Regime Matrimonial:</strong> {cand.qualificacaoNotarialOutorga.regimeBens}
                                </div>
                                <div>
                                  • <strong>Outorga Art. 1.647 CC:</strong>{" "}
                                  {cand.qualificacaoNotarialOutorga.exigenciaOutorgaArt1647}
                                </div>
                                {cand.qualificacaoNotarialOutorga.conjugeNome && (
                                  <div>
                                    • <strong>Cônjuge:</strong> {cand.qualificacaoNotarialOutorga.conjugeNome} (
                                    {cand.qualificacaoNotarialOutorga.conjugeCpf})
                                  </div>
                                )}
                                <div>
                                  • <strong>Pacto / Escritura:</strong>{" "}
                                  {cand.qualificacaoNotarialOutorga.pactoAntenupcial}
                                </div>
                              </div>
                            </div>
                          )}

                          {/* 4. Parecer Pericial de IA */}
                          {cand.parecerForenseIa && (
                            <div
                              style={{
                                backgroundColor: "rgba(15, 23, 42, 0.8)",
                                padding: 10,
                                borderRadius: 8,
                                border: "1px solid rgba(245, 158, 11, 0.3)",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 800,
                                  color: "#fbbf24",
                                  marginBottom: 4,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                }}
                              >
                                <span>📜</span> PARECER PERICIAL DE IA (MESA)
                              </div>
                              <div style={{ color: "#cbd5e1", lineHeight: 1.4 }}>
                                <div style={{ color: "#fef08a", fontWeight: 700 }}>
                                  • {cand.parecerForenseIa.conclusao.replace(/_/g, " ")}
                                </div>
                                <div style={{ fontSize: 10, color: "#94a3b8", margin: "2px 0" }}>
                                  {cand.parecerForenseIa.resumoExecutivo}
                                </div>
                                <div>
                                  • <strong>Recomendação:</strong> {cand.parecerForenseIa.recomendacaoMesaCredito}
                                </div>
                                <div style={{ fontSize: 9, fontFamily: "monospace", color: "#64748b", marginTop: 4 }}>
                                  SHA-256: {cand.parecerForenseIa.hashAssinaturaSha256.substring(0, 24)}...
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* MATRIZ COMPARATIVA FORENSE LADO A LADO */
              <div
                style={{
                  overflowX: "auto",
                  borderRadius: 12,
                  border: "1px solid #334155",
                  background: "#090d16",
                }}
              >
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "#0f172a", borderBottom: "2px solid #334155", color: "#94a3b8" }}>
                      <th style={{ padding: "12px 14px", fontWeight: 800 }}>DIMENSÃO DE ANÁLISE FORENSE</th>
                      {resultadoIa.candidatos.map((cand) => (
                        <th
                          key={cand.id}
                          style={{
                            padding: "12px 14px",
                            fontWeight: 800,
                            color: cand.id === candidatoIdAtivo ? "#34d399" : "#e2e8f0",
                            background: cand.id === candidatoIdAtivo ? "rgba(16, 185, 129, 0.1)" : "transparent",
                            borderLeft: "1px solid #1e293b",
                            minWidth: 240,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span>{cand.nomeCompleto}</span>
                            {cand.id === candidatoIdAtivo && (
                              <span
                                style={{
                                  fontSize: 9,
                                  background: "#10b981",
                                  color: "#022c22",
                                  padding: "1px 6px",
                                  borderRadius: 4,
                                  fontWeight: 900,
                                }}
                              >
                                ATIVO
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 10, fontFamily: "monospace", color: "#94a3b8" }}>
                            {cand.cpfMascarado}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* Linha 1: Domicílio & Bairro */}
                    <tr style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>
                        📍 Comarca & Domicílio
                      </td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{
                            padding: "10px 14px",
                            borderLeft: "1px solid #1e293b",
                            color: cand.cidade.includes("Tangará") ? "#6ee7b7" : "#cbd5e1",
                          }}
                        >
                          <strong>
                            {cand.cidade}/{cand.uf}
                          </strong>{" "}
                          ({cand.bairro})
                        </td>
                      ))}
                    </tr>

                    {/* Linha 2: Filiação Materna & Paterna */}
                    <tr style={{ borderBottom: "1px solid #1e293b", background: "rgba(15, 23, 42, 0.4)" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>
                        👩 Filiação (Mãe / Pai)
                      </td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          <div>
                            Mãe: <strong>{cand.filiacaoMae}</strong>
                          </div>
                          <div style={{ color: "#64748b", fontSize: 10 }}>Pai: {cand.filiacaoPai}</div>
                        </td>
                      ))}
                    </tr>

                    {/* Linha 3: Vínculos Empresariais CNPJ */}
                    <tr style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>
                        🏢 Vínculos CNPJ / QSA
                      </td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          {cand.vinculosCnpj.length > 0 ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                              {cand.vinculosCnpj.map((v) => (
                                <div key={v.cnpj}>
                                  <span style={{ color: "#34d399", fontFamily: "monospace", fontWeight: 700 }}>
                                    {v.cnpjFormatado}
                                  </span>
                                  : {v.razaoSocial} ({v.cargo})
                                </div>
                              ))}
                            </div>
                          ) : (
                            <span style={{ color: "#64748b" }}>Sem vínculos societários ativos</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Linha 4: Matrículas Cartório 1º Ofício RI */}
                    <tr style={{ borderBottom: "1px solid #1e293b", background: "rgba(15, 23, 42, 0.4)" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>📜 1º Ofício RI (TGA)</td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          {cand.imoveisMatriculasTangara.length > 0 ? (
                            cand.imoveisMatriculasTangara.map((m) => (
                              <div key={m} style={{ color: "#e2e8f0" }}>
                                • {m}
                              </div>
                            ))
                          ) : (
                            <span style={{ color: "#64748b" }}>Nenhum imóvel averbado em Tangará</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Linha 5: Capacidade Caixa Habitacional */}
                    <tr style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>🏦 Capacidade Caixa</td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          {cand.capacidadeFinanceiraCaixa ? (
                            <div>
                              <div style={{ color: "#38bdf8", fontWeight: 700 }}>
                                Score: {cand.capacidadeFinanceiraCaixa.scoreHabitacionalCaixa} pts (
                                {cand.capacidadeFinanceiraCaixa.categoriaCaixa})
                              </div>
                              <div>
                                Teto Financiamento:{" "}
                                <strong>{cand.capacidadeFinanceiraCaixa.capacidadeMaximaFinanciamento}</strong>
                              </div>
                              <div>Parcela Máx (30%): {cand.capacidadeFinanceiraCaixa.prestacaoMaxima30Renda}</div>
                            </div>
                          ) : (
                            <span style={{ color: "#64748b" }}>Pendente de simulação</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Linha 6: Compliance PLD/CFT & Fraude */}
                    <tr style={{ borderBottom: "1px solid #1e293b", background: "rgba(15, 23, 42, 0.4)" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>
                        🛡️ Compliance PLD & Fraude
                      </td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          {cand.analiseRiscoCompliance ? (
                            <div>
                              <div>
                                PEP:{" "}
                                <strong style={{ color: "#34d399" }}>{cand.analiseRiscoCompliance.statusPep}</strong>
                              </div>
                              <div>
                                Score Anti-Fraude:{" "}
                                <strong style={{ color: "#34d399" }}>
                                  {cand.analiseRiscoCompliance.scoreRiscoFraude}/1000
                                </strong>{" "}
                                ({cand.analiseRiscoCompliance.classificacaoRisco})
                              </div>
                              <div style={{ fontSize: 10, color: "#94a3b8" }}>
                                {cand.analiseRiscoCompliance.listasRestritivas}
                              </div>
                            </div>
                          ) : (
                            <span style={{ color: "#64748b" }}>Sem apontamentos</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Linha 7: Outorga Conjugal (Art. 1.647 CC) */}
                    <tr style={{ borderBottom: "1px solid #1e293b" }}>
                      <td style={{ padding: "10px 14px", fontWeight: 700, color: "#cbd5e1" }}>⚖️ Outorga Notarial CC</td>
                      {resultadoIa.candidatos.map((cand) => (
                        <td
                          key={cand.id}
                          style={{ padding: "10px 14px", borderLeft: "1px solid #1e293b", color: "#cbd5e1" }}
                        >
                          {cand.qualificacaoNotarialOutorga ? (
                            <div>
                              <div>
                                Regime: <strong>{cand.qualificacaoNotarialOutorga.regimeBens}</strong>
                              </div>
                              <div>
                                Outorga Art. 1.647:{" "}
                                <span style={{ color: "#facc15" }}>
                                  {cand.qualificacaoNotarialOutorga.exigenciaOutorgaArt1647}
                                </span>
                              </div>
                              {cand.qualificacaoNotarialOutorga.conjugeNome && (
                                <div style={{ fontSize: 10 }}>
                                  Cônjuge: {cand.qualificacaoNotarialOutorga.conjugeNome}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: "#64748b" }}>Não informado</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Linha 8: Assertividade & Seleção */}
                    <tr style={{ background: "rgba(15, 23, 42, 0.8)" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#ffffff" }}>
                        🎯 Veredito IA & Seleção
                      </td>
                      {resultadoIa.candidatos.map((cand) => {
                        const isSelected = cand.id === candidatoIdAtivo;
                        return (
                          <td key={cand.id} style={{ padding: "12px 14px", borderLeft: "1px solid #1e293b" }}>
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: 6,
                              }}
                            >
                              <span
                                style={{
                                  padding: "2px 8px",
                                  borderRadius: 4,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  background:
                                    cand.scoreAssertividade >= 95
                                      ? "rgba(16, 185, 129, 0.2)"
                                      : "rgba(245, 158, 11, 0.2)",
                                  color: cand.scoreAssertividade >= 95 ? "#6ee7b7" : "#fcd34d",
                                  border:
                                    cand.scoreAssertividade >= 95
                                      ? "1px solid rgba(16, 185, 129, 0.4)"
                                      : "1px solid rgba(245, 158, 11, 0.4)",
                                }}
                              >
                                {cand.scoreAssertividade}% Assertividade
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setCandidatoIdAtivo(cand.id)}
                              style={{
                                width: "100%",
                                padding: "6px 12px",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                background: isSelected ? "#059669" : "#1e293b",
                                color: isSelected ? "#ffffff" : "#cbd5e1",
                                border: isSelected ? "1px solid #34d399" : "1px solid #334155",
                              }}
                            >
                              {isSelected ? "✓ Titular Selecionado" : "Selecionar este Registro"}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Rodapé com Ação */}
        <div
          style={{
            padding: "16px 24px",
            backgroundColor: "#020617",
            borderTop: "1px solid #1e293b",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12, color: "#94a3b8", display: "flex", alignItems: "center", gap: 8 }}>
            <span
              style={{ width: 10, height: 10, borderRadius: 999, backgroundColor: "#10b981", display: "inline-block" }}
            ></span>
            <span>
              Titular selecionado:{" "}
              <strong style={{ color: "#ffffff" }}>
                {candidatoSelecionado?.nomeCompleto} ({candidatoSelecionado?.cpfMascarado})
              </strong>
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "8px 16px",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#cbd5e1",
                backgroundColor: "#1e293b",
                border: "1px solid #334155",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleConfirmar}
              style={{
                padding: "10px 20px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 800,
                color: "#ffffff",
                background: "linear-gradient(to right, #059669, #0d9488)",
                border: "none",
                boxShadow: "0 4px 14px rgba(5, 150, 105, 0.4)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span>🎯</span>
              <span>Confirmar Titular & Carregar Dossiê 360°</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
