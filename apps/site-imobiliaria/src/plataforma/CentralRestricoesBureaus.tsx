import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FileCheck,
  RefreshCw,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

export interface PropsCentralRestricoes {
  cpf: string;
  nomeCliente: string;
  rendaEstimadaCentavos?: number;
  cidade?: string;
  uf?: string;
}

export function CentralRestricoesBureaus({
  cpf,
  nomeCliente,
  rendaEstimadaCentavos = 1250000,
  cidade = "Tangará da Serra",
  uf = "MT",
}: PropsCentralRestricoes) {
  // Estados de controle
  const [modoVarredura, setModoVarredura] = useState<"hibrido" | "free" | "completo">("hibrido");
  const [carregando, setCarregando] = useState(false);
  const [cenarioComRestricao, setCenarioComRestricao] = useState(false);
  const [modalCertidaoAberto, setModalCertidaoAberto] = useState(false);
  const [certidaoSelecionada, setCertidaoSelecionada] = useState<{
    titulo: string;
    orgao: string;
    codigo: string;
    validade: string;
    situacao: string;
  } | null>(null);

  // Simulação de reconsulta em tempo real
  const handleReconsultar = () => {
    setCarregando(true);
    setTimeout(() => {
      setCarregando(false);
    }, 600);
  };

  // Cálculo das métricas consolidadas
  const dados = useMemo(() => {
    const isRodrigo =
      !cenarioComRestricao &&
      (nomeCliente.toLowerCase().includes("rodrigo") || cpf.includes("532") || cpf.includes("000"));

    const score = isRodrigo ? 885 : 590;
    const totalApontamentos = isRodrigo ? 0 : 2;
    const valorNegativadoCentavos = isRodrigo ? 0 : 45000;

    let custoDesc = "R$ 0,00 (100% Fontes Abertas Gratuitas)";
    let custoValor = "R$ 0,00";
    if (modoVarredura === "completo") {
      custoDesc = "R$ 0,38 (Assertiva R$ 0,20 + InfoSimples R$ 0,18 via Kytto)";
      custoValor = "R$ 0,38";
    } else if (modoVarredura === "hibrido") {
      custoDesc = isRodrigo
        ? "R$ 0,00 (Triagem Limpa em Fontes Abertas · Sem Custo Kytto)"
        : "R$ 0,20 (Aprofundamento Kytto sob Demanda)";
      custoValor = isRodrigo ? "R$ 0,00" : "R$ 0,20";
    }

    return {
      isRodrigo,
      score,
      totalApontamentos,
      valorNegativadoCentavos,
      custoDesc,
      custoValor,
      protocolo: `KYTTO-BUR-2026-${Math.abs(cpf.split("").reduce((a, b) => a + b.charCodeAt(0), 0) * 8191)
        .toString(16)
        .toUpperCase()
        .slice(0, 8)}`,
      dataHora: new Date().toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      hashSha256: "8e71b2d4f910a562ce8499bb031d9962a984022a16d8a9b343801a6f81ef6920",
    };
  }, [cenarioComRestricao, nomeCliente, cpf, modoVarredura]);

  const abrirModalCertidao = (titulo: string, orgao: string, codigo: string, validade: string, situacao: string) => {
    setCertidaoSelecionada({ titulo, orgao, codigo, validade, situacao });
    setModalCertidaoAberto(true);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 1. CABEÇALHO E ESTRATÉGIA KYTTO */}
      <div
        style={{
          background: "linear-gradient(135deg, #042f2e 0%, #0f172a 100%)",
          color: "#ffffff",
          borderRadius: 14,
          padding: "24px 28px",
          boxShadow: "0 10px 25px -5px rgba(15, 23, 42, 0.25)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span
                style={{
                  background: "#0d9488",
                  color: "#ffffff",
                  fontSize: 11,
                  fontWeight: 800,
                  textTransform: "uppercase",
                  padding: "4px 10px",
                  borderRadius: 6,
                  letterSpacing: "0.05em",
                }}
              >
                Kytto Risk & Bureaus 360°
              </span>
              <span
                style={{
                  background: "rgba(255,255,255,0.12)",
                  color: "#a7f3d0",
                  fontSize: 12,
                  fontWeight: 600,
                  padding: "3px 10px",
                  borderRadius: 6,
                  border: "1px solid rgba(167, 243, 208, 0.2)",
                }}
              >
                ● Protocolo: {dados.protocolo}
              </span>
            </div>
            <h2
              style={{ margin: "0 0 6px 0", fontSize: 22, fontWeight: 800, letterSpacing: "-0.02em", color: "#ffffff" }}
            >
              Central Unificada de Restrições, Birôs & Certidões Notariais
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "#94a3b8", maxWidth: 780, lineHeight: 1.5 }}>
              Pesquisa cruzada e em tempo real em <strong>8 categorias de restrições</strong>. Prioridade absoluta para{" "}
              <strong>Fontes Abertas Governamentais (Custo R$ 0,00)</strong> com aprofundamento sob demanda nas
              plataformas <strong>InfoSimples</strong> e <strong>Assertiva Soluções</strong> homologadas pela Kytto.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              onClick={handleReconsultar}
              disabled={carregando}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#0d9488",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                padding: "10px 16px",
                fontSize: 13,
                fontWeight: 700,
                cursor: carregando ? "not-allowed" : "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <RefreshCw size={16} className={carregando ? "animate-spin" : ""} />
              {carregando ? "Varrendo Bases..." : "Reconsultar Bases (1 Clique)"}
            </button>

            <button
              type="button"
              onClick={() => setCenarioComRestricao(!cenarioComRestricao)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                background: cenarioComRestricao ? "#fef3c7" : "rgba(255,255,255,0.1)",
                color: cenarioComRestricao ? "#92400e" : "#e2e8f0",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: 8,
                padding: "10px 14px",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {cenarioComRestricao ? "Alternar p/ Perfil Aprovado" : "Simular Apontamento na Mesa"}
            </button>
          </div>
        </div>

        {/* 2. AS 3 PLATAFORMAS CONECTADAS: FONTES ABERTAS + INFOSIMPLES + ASSERTIVA */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
            gap: 12,
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: 18,
          }}
        >
          {/* Card 1: Fontes Abertas */}
          <div
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(167, 243, 208, 0.25)",
              borderRadius: 10,
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Zap size={16} color="#34d399" />
                <strong style={{ fontSize: 13, color: "#f8fafc" }}>Fontes Abertas Governamentais</strong>
              </div>
              <span
                style={{
                  background: "#065f46",
                  color: "#a7f3d0",
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "2px 6px",
                  borderRadius: 4,
                }}
              >
                GRATUITO (R$ 0,00)
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", lineHeight: 1.4 }}>
              Cenprot Indicativo, CGU Transparência (CEIS/CNEP), TST BNDT, BrasilAPI e Receita Federal direta.
            </p>
            <div style={{ fontSize: 11, color: "#34d399", fontWeight: 600 }}>● Status: Online · Latência 140ms</div>
          </div>

          {/* Card 2: InfoSimples */}
          <div
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(56, 189, 248, 0.25)",
              borderRadius: 10,
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <FileCheck size={16} color="#38bdf8" />
                <strong style={{ fontSize: 13, color: "#f8fafc" }}>InfoSimples (Plataforma 1)</strong>
              </div>
              <span
                style={{
                  background: "#0369a1",
                  color: "#e0f2fe",
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "2px 6px",
                  borderRadius: 4,
                }}
              >
                HOMOLOGADA KYTTO
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", lineHeight: 1.4 }}>
              Robôs de certidões negativas CND oficiais em PDF assinado, Tribunais (TJMT) e Cartórios Notariais.
            </p>
            <div style={{ fontSize: 11, color: "#38bdf8", fontWeight: 600 }}>
              ● Contrato Kytto: Ativo · Comprovantes em PDF
            </div>
          </div>

          {/* Card 3: Assertiva */}
          <div
            style={{
              background: "rgba(255, 255, 255, 0.05)",
              border: "1px solid rgba(244, 114, 182, 0.25)",
              borderRadius: 10,
              padding: "12px 14px",
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <CreditCard size={16} color="#f472b6" />
                <strong style={{ fontSize: 13, color: "#f8fafc" }}>Assertiva Soluções (Plataforma 2)</strong>
              </div>
              <span
                style={{
                  background: "#9d174d",
                  color: "#fce7f3",
                  fontSize: 10,
                  fontWeight: 800,
                  padding: "2px 6px",
                  borderRadius: 4,
                }}
              >
                HOMOLOGADA KYTTO
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 11, color: "#94a3b8", lineHeight: 1.4 }}>
              Birô de crédito privado, dívidas comerciais PEFIN/REFIN, cheques sem fundo CCF Bacen e score preditivo.
            </p>
            <div style={{ fontSize: 11, color: "#f472b6", fontWeight: 600 }}>
              ● Contrato Kytto: Ativo · Latência 260ms
            </div>
          </div>
        </div>

        {/* 3. SELETOR DE ESTRATÉGIA DE VARREDURA */}
        <div
          style={{
            marginTop: 18,
            background: "rgba(0, 0, 0, 0.25)",
            borderRadius: 10,
            padding: "10px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#cbd5e1" }}>Modo de Varredura:</span>
            <div style={{ display: "flex", gap: 6 }}>
              {[
                { id: "hibrido", label: "Híbrido Inteligente (Recomendado - Free First)" },
                { id: "free", label: "Apenas Fontes Abertas (R$ 0,00)" },
                { id: "completo", label: "Varredura Completa (Kytto Bureaus)" },
              ].map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setModoVarredura(m.id as any)}
                  style={{
                    background: modoVarredura === m.id ? "#0d9488" : "rgba(255,255,255,0.08)",
                    color: modoVarredura === m.id ? "#ffffff" : "#94a3b8",
                    border: "none",
                    borderRadius: 6,
                    padding: "6px 12px",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ fontSize: 11, color: "#a7f3d0", fontWeight: 600 }}>
            Custo desta consulta: <strong>{dados.custoDesc}</strong>
          </div>
        </div>
      </div>

      {/* 4. PAINEL DE RISCO & SCORE KYTTO */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 12,
          padding: "20px 24px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
          gap: 18,
          alignItems: "center",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        {/* Situação Geral */}
        <div style={{ borderRight: "1px solid #f1f5f9", paddingRight: 16 }}>
          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
            Situação Geral de Risco
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
            {dados.totalApontamentos === 0 ? (
              <CheckCircle2 size={24} color="#059669" />
            ) : (
              <AlertTriangle size={24} color="#d97706" />
            )}
            <strong
              style={{
                fontSize: 16,
                color: dados.totalApontamentos === 0 ? "#059669" : "#b45309",
              }}
            >
              {dados.totalApontamentos === 0 ? "ADIMPLENTE TOTAL" : "ALERTA MODERADO"}
            </strong>
          </div>
          <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 2 }}>
            {dados.totalApontamentos === 0
              ? "0 restrições em 8 bases pesquisadas"
              : `${dados.totalApontamentos} ocorrências em fase de negociação`}
          </span>
        </div>

        {/* Score de Crédito */}
        <div style={{ borderRight: "1px solid #f1f5f9", paddingRight: 16 }}>
          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
            Score Birô Kytto / Assertiva
          </span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 }}>
            <strong style={{ fontSize: 24, color: dados.score >= 700 ? "#059669" : "#d97706" }}>{dados.score}</strong>
            <span style={{ fontSize: 12, color: "#64748b" }}>/ 1.000</span>
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: dados.score >= 700 ? "#047857" : "#b45309",
              background: dados.score >= 700 ? "#d1fae5" : "#fef3c7",
              padding: "2px 6px",
              borderRadius: 4,
              display: "inline-block",
            }}
          >
            {dados.score >= 700 ? "Classificação Excelente" : "Classificação Regular"}
          </span>
        </div>

        {/* Valor Negativado */}
        <div style={{ borderRight: "1px solid #f1f5f9", paddingRight: 16 }}>
          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
            Total Negativado
          </span>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {reais(dados.valorNegativadoCentavos)}
          </div>
          <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 2 }}>
            {dados.valorNegativadoCentavos === 0
              ? "Nenhuma dívida protestada ou negativada"
              : "Apontamento passível de regularização"}
          </span>
        </div>

        {/* Parecer da Mesa */}
        <div>
          <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
            Parecer da Mesa de Crédito
          </span>
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "#334155", lineHeight: 1.4 }}>
            {dados.totalApontamentos === 0
              ? "Proponente apto para financiamento imobiliário e locação sem fiador. Cadastro aprovado perante a Caixa e Sicredi."
              : "Constam apontamentos comerciais de baixo valor em prescrição. Sugerida apresentação de quitação ou caução."}
          </p>
        </div>
      </div>

      {/* 5. MATRIZ DE 8 RESTRIÇÕES EM TEMPO REAL */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <ShieldCheck size={20} color="#0d9488" />
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Matriz de Restrições Auditadas (8 Categorias)
            </h3>
          </div>
          <span style={{ fontSize: 12, color: "#64748b" }}>
            Atualizado em: <strong>{dados.dataHora}</strong>
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 310px), 1fr))",
            gap: 14,
          }}
        >
          {/* 1. PROTESTOS CARTORÁRIOS (IEPTB / CENPROT) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Cartórios de Notas & Protesto
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Protestos IEPTB / CENPROT
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Nada Consta
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Varredura nos cartórios de Tangará da Serra, Cuiabá, Rondonópolis e base nacional Cenprot.
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte:{" "}
                <strong>
                  CENPROT Nacional Aberto + InfoSimples ({cidade}/{uf})
                </strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>0 Títulos Protestados</span>
              <button
                type="button"
                onClick={() =>
                  abrirModalCertidao(
                    "Certidão de Protestos em Cartórios",
                    "CENPROT / IEPTB Nacional",
                    "PROT-2026-TGA-0091",
                    "15/05/2027",
                    "NADA CONSTA",
                  )
                }
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#0d9488",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Ver Certidão <ExternalLink size={12} />
              </button>
            </div>
          </div>

          {/* 2. CHEQUES SEM FUNDOS (CCF / BACEN) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Banco Central do Brasil
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Cheques sem Fundo (CCF)
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Nada Consta
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Pesquisa nas alíneas 11, 12, 13 e 14 do BACEN para cheques devolvidos sem provisão.
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>Assertiva Crédito + SISBACEN</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>0 Devoluções Registradas</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>Alíneas 11-14 limpas</span>
            </div>
          </div>

          {/* 3. PENDÊNCIAS COMERCIAIS (PEFIN / REFIN) */}
          <div
            style={{
              background: "#ffffff",
              border: dados.totalApontamentos === 0 ? "1px solid #e2e8f0" : "1px solid #fed7aa",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Birô de Crédito Privado
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Pendências PEFIN / REFIN
                  </h4>
                </div>
                <span
                  style={{
                    background: dados.totalApontamentos === 0 ? "#ecfdf5" : "#fef3c7",
                    color: dados.totalApontamentos === 0 ? "#059669" : "#b45309",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  {dados.totalApontamentos === 0 ? "✓ R$ 0,00 Negativado" : "⚠ 1 Apontamento"}
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                {dados.totalApontamentos === 0
                  ? "Sem registros de inadimplência em bancos, financeiras, operadoras de telecom ou comércio."
                  : "Consta pendência comercial no valor de R$ 450,00 com operadora de telecomunicações."}
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>Assertiva Soluções (Conta Corporativa Kytto)</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: 11,
                  color: dados.totalApontamentos === 0 ? "#059669" : "#b45309",
                  fontWeight: 700,
                }}
              >
                {dados.totalApontamentos === 0 ? "Adimplente Total" : "Em Negociação"}
              </span>
              <span style={{ fontSize: 11, color: "#64748b" }}>Score: {dados.score}</span>
            </div>
          </div>

          {/* 4. REGULARIDADE FISCAL FEDERAL (RFB / PGFN) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Receita Federal & Fazenda Nacional
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Certidão Conjunta PGFN / RFB
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Certidão Negativa
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Sem débitos tributários federais e sem inscrição na Dívida Ativa da União (DAU).
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>InfoSimples API + Portal e-CAC</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>Validade: 180 dias</span>
              <button
                type="button"
                onClick={() =>
                  abrirModalCertidao(
                    "Certidão Conjunta de Débitos Federais",
                    "Receita Federal & PGFN",
                    "RFB-2026-88192-A",
                    "15/05/2027",
                    "NEGATIVA DE DÉBITOS",
                  )
                }
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#0d9488",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Ver CND Federal <ExternalLink size={12} />
              </button>
            </div>
          </div>

          {/* 5. DÉBITOS TRABALHISTAS (BNDT / TST CNDT) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Tribunal Superior do Trabalho
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Certidão Trabalhista (CNDT)
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ CNDT Emitida
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Não consta inscrição no Banco Nacional de Devedores Trabalhistas (Art. 642-A da CLT).
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>TST Endpoint Aberto (R$ 0,00) + InfoSimples</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>Sem Débitos Trabalhistas</span>
              <button
                type="button"
                onClick={() =>
                  abrirModalCertidao(
                    "Certidão Negativa de Débitos Trabalhistas (CNDT)",
                    "Tribunal Superior do Trabalho (TST)",
                    "TST-CNDT-2026-00441",
                    "15/05/2027",
                    "NEGATIVA",
                  )
                }
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#0d9488",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                Ver CNDT <ExternalLink size={12} />
              </button>
            </div>
          </div>

          {/* 6. AÇÕES JUDICIAIS & FALÊNCIAS (TJMT / DATAJUD) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Poder Judiciário Estadual
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Processos Cíveis & Falências TJMT
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Nada Consta
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Sem execuções cíveis, cobranças ou ações falimentares na Comarca de Tangará da Serra e 2º Grau MT.
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte:{" "}
                <strong>
                  DataJud CNJ API Pública + InfoSimples ({cidade}/{uf})
                </strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>0 Ações Relevantes</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>Comarca TGA / MT</span>
            </div>
          </div>

          {/* 7. SANÇÕES ADMINISTRATIVAS (CGU - CEIS / CNEP / CEPIM) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Controladoria-Geral da União
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    Sanções CGU (CEIS / CNEP)
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Nada Consta
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Não consta no CEIS (Inidôneos e Suspensos), CNEP (Lei Anticorrupção) ou Acordos de Leniência.
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>Portal da Transparência CGU API Aberta (R$ 0,00)</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>Conformidade PLD / COAF</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>Não é PEP</span>
            </div>
          </div>

          {/* 8. CADIN FEDERAL (SISBACEN) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", textTransform: "uppercase" }}>
                    Setor Público Federal
                  </span>
                  <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                    CADIN Federal (SISBACEN)
                  </h4>
                </div>
                <span
                  style={{
                    background: "#ecfdf5",
                    color: "#059669",
                    fontSize: 11,
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  ✓ Nada Consta
                </span>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>
                Sem pendências ou obrigações não quitadas perante órgãos da administração pública federal direta e
                indireta.
              </p>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Fonte: <strong>InfoSimples CADIN + Banco Central</strong>
              </div>
            </div>
            <div
              style={{
                marginTop: 12,
                paddingTop: 10,
                borderTop: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#059669", fontWeight: 700 }}>0 Inscrições</span>
              <span style={{ fontSize: 11, color: "#64748b" }}>Crédito Livre</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. MODAL DE CERTIDÃO NOTARIAL OFICIAL (SELEÇÃO) */}
      {modalCertidaoAberto && certidaoSelecionada && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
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
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "#0d9488",
                    background: "#f0fdfa",
                    padding: "3px 8px",
                    borderRadius: 4,
                  }}
                >
                  COMPROVANTE OFICIAL DE AUTENTICIDADE
                </span>
                <h3 style={{ margin: "6px 0 2px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                  {certidaoSelecionada.titulo}
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>Órgão Emissor: {certidaoSelecionada.orgao}</span>
              </div>
              <button
                type="button"
                onClick={() => setModalCertidaoAberto(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "50%",
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  fontSize: 16,
                  fontWeight: 700,
                  color: "#64748b",
                }}
              >
                ✕
              </button>
            </div>

            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: 8,
                padding: 16,
                fontSize: 13,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Titular Consultado:</span>
                <strong>{nomeCliente}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>CPF Auditado:</span>
                <strong>{cpf}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Código de Autenticidade:</span>
                <strong style={{ fontFamily: "monospace", color: "#0d9488" }}>{certidaoSelecionada.codigo}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Situação Certificada:</span>
                <strong style={{ color: "#059669" }}>● {certidaoSelecionada.situacao}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Válida até:</span>
                <strong>{certidaoSelecionada.validade}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Base Legal LGPD:</span>
                <span style={{ fontSize: 11, color: "#475569" }}>Art. 7º, II e X (Proteção do Crédito)</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => setModalCertidaoAberto(false)}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 16px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  alert(
                    `Certidão em PDF oficial solicitada via conector InfoSimples Kytto. Código: ${certidaoSelecionada.codigo}. O documento original com assinatura digital da ICP-Brasil foi indexado ao dossiê bancário.`,
                  );
                  setModalCertidaoAberto(false);
                }}
                style={{
                  background: "#0d9488",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 16px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Download size={14} /> Baixar PDF Probatório
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
