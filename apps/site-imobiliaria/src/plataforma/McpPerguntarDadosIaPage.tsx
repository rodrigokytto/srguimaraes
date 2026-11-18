import { Code2, Cpu, Database, MessageSquare, Play, Terminal } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

interface ToolMcp {
  name: string;
  description: string;
  escopoPermissao: string;
  latenciaMediaMs: number;
}

interface RespostaDadosIa {
  perguntaOriginal: string;
  toolMcpAcionada: string;
  sqlAuditadoReadOnly: string;
  respostaExecutiva: string;
  kpis: { rotulo: string; valor: string; variacao: string }[];
  linhasDados: { dimensao: string; contratos: number; volumeMensalR$: number; inadimplenciaPct: string }[];
}

export const McpPerguntarDadosIaPage: React.FC = () => {
  const [tools, setTools] = useState<ToolMcp[]>([]);
  const [servidorInfo, setServidorInfo] = useState({
    nome: "casa-nova-mcp-server",
    versaoProtocolo: "2025-06-18 (JSON-RPC 2.0 / SSE & Streamable HTTP)",
    endpointPublicoAutenticado: "https://casanova.kytto.com.br/api/gestao/mcp-dados-ia/perguntar",
    autenticacao: "Bearer Token + Escopo Granular RLS Multi-Tenant",
  });

  const [pergunta, setPergunta] = useState(
    "Qual o VGV vendido e o desempenho de vendas por bairro em Tangará da Serra?",
  );
  const [consultando, setConsultando] = useState(false);
  const [resultado, setResultado] = useState<RespostaDadosIa | null>(null);

  const carregarCatalogo = useCallback(async () => {
    try {
      const r = await fetch("/api/gestao/mcp-dados-ia/catalogo", {
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      const d = await r.json();
      if (d.ok) {
        setTools(d.tools || []);
        if (d.servidorMcp) setServidorInfo(d.servidorMcp);
      }
    } catch {
      // fallback silencioso
    }
  }, []);

  const consultarDadosComIa = useCallback(async (textoPergunta: string) => {
    setConsultando(true);
    try {
      const r = await fetch("/api/gestao/mcp-dados-ia/perguntar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ pergunta: textoPergunta }),
      });
      const d = await r.json();
      if (d.ok) {
        setResultado(d);
      }
    } finally {
      setConsultando(false);
    }
  }, []);

  useEffect(() => {
    carregarCatalogo();
    consultarDadosComIa("Qual o VGV vendido e o desempenho de vendas por bairro em Tangará da Serra?");
  }, [carregarCatalogo, consultarDadosComIa]);

  const perguntasRapidas = [
    "Qual o VGV vendido e o desempenho de vendas por bairro em Tangará da Serra?",
    "Qual a taxa de inadimplência da carteira de locação e o efeito da régua automática?",
    "Qual o avanço físico-financeiro das obras da construtora frente ao SINAPI-MT?",
  ];

  return (
    <div style={{ padding: "24px", maxWidth: "1360px", margin: "0 auto", color: "#0f172a" }}>
      <BarraNavegacaoRapidaModulos360 tituloModulo="Servidor MCP & Pergunte aos Dados com IA" />
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #312e81 100%)",
          color: "#fff",
          padding: "28px",
          borderRadius: "16px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <Terminal size={24} style={{ color: "#a5b4fc" }} />
          <span
            style={{
              background: "rgba(165, 180, 252, 0.2)",
              color: "#c7d2fe",
              padding: "4px 12px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            SERVIDOR MCP PÚBLICO/AUTENTICADO • JSON-RPC 2.0 • TEXT-TO-SQL READ-ONLY
          </span>
        </div>
        <h1 style={{ fontSize: "26px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
          API / Servidor MCP & Console “Pergunte aos Dados com IA”
        </h1>
        <p style={{ color: "#e0e7ff", marginTop: "6px", marginBottom: 0, fontSize: "14px" }}>
          Protocolo Model Context Protocol (MCP) aberto para agentes autorizados e console analítico em linguagem
          natural sobre o banco de dados de vendas, locação, obras e ótica.
        </p>
      </div>

      {/* Console de Pergunta em Linguagem Natural */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "22px",
          marginBottom: "24px",
        }}
      >
        <h2
          style={{
            fontSize: "16px",
            fontWeight: 800,
            marginTop: 0,
            marginBottom: "12px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <MessageSquare size={18} style={{ color: "#4f46e5" }} /> Pergunte aos Dados da Casa Nova em Português
        </h2>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "12px" }}>
          {perguntasRapidas.map((pq) => (
            <button
              key={pq}
              type="button"
              onClick={() => {
                setPergunta(pq);
                consultarDadosComIa(pq);
              }}
              style={{
                background: "#eef2ff",
                color: "#3730a3",
                border: "1px solid #c7d2fe",
                borderRadius: "999px",
                padding: "6px 14px",
                fontSize: "12px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              {pq}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <input
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            placeholder="Digite sua pergunta gerencial (ex.: Qual o VGV por bairro, inadimplência de locação ou obras SINAPI?)"
            style={{
              flex: 1,
              padding: "12px 14px",
              borderRadius: "10px",
              border: "1px solid #cbd5e1",
              fontSize: "14px",
            }}
          />
          <button
            type="button"
            onClick={() => consultarDadosComIa(pergunta)}
            disabled={consultando}
            style={{
              padding: "12px 22px",
              background: "#4f46e5",
              color: "#fff",
              border: "none",
              borderRadius: "10px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Play size={16} />
            {consultando ? "Consultando MCP..." : "Executar Consulta IA"}
          </button>
        </div>

        {resultado && (
          <div style={{ marginTop: "20px" }}>
            <div
              style={{
                background: "#f8fafc",
                borderLeft: "4px solid #4f46e5",
                padding: "16px",
                borderRadius: "8px",
                marginBottom: "16px",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", marginBottom: "4px" }}>
                TOOL MCP ACIONADA: {resultado.toolMcpAcionada}
              </div>
              <div style={{ fontSize: "15px", fontWeight: 600, color: "#0f172a", lineHeight: 1.5 }}>
                {resultado.respostaExecutiva}
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "14px",
                marginBottom: "16px",
              }}
            >
              {resultado.kpis.map((k) => (
                <div
                  key={k.rotulo}
                  style={{
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "14px",
                  }}
                >
                  <div style={{ fontSize: "12px", color: "#64748b" }}>{k.rotulo}</div>
                  <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>{k.valor}</div>
                  <div style={{ fontSize: "12px", color: "#16a34a", fontWeight: 700 }}>{k.variacao}</div>
                </div>
              ))}
            </div>

            <div
              style={{
                background: "#0f172a",
                color: "#38bdf8",
                padding: "12px 16px",
                borderRadius: "8px",
                fontFamily: "monospace",
                fontSize: "12px",
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Code2 size={16} />
              <span>{resultado.sqlAuditadoReadOnly}</span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>
                      Bairro / Empreendimento (Tangará da Serra)
                    </th>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>Unidades / Contratos</th>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>Volume Financeiro (R$)</th>
                    <th style={{ padding: "10px 12px", borderBottom: "1px solid #cbd5e1" }}>Indicador Auditado</th>
                  </tr>
                </thead>
                <tbody>
                  {resultado.linhasDados.map((ln) => (
                    <tr key={ln.dimensao} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 700 }}>{ln.dimensao}</td>
                      <td style={{ padding: "10px 12px" }}>{ln.contratos}</td>
                      <td style={{ padding: "10px 12px", fontWeight: 700, color: "#1e40af" }}>
                        R$ {ln.volumeMensalR$.toLocaleString("pt-BR")}
                      </td>
                      <td style={{ padding: "10px 12px", color: "#15803d", fontWeight: 600 }}>{ln.inadimplenciaPct}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Catálogo de Ferramentas MCP Expostas */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "14px",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: "16px",
              fontWeight: 800,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Database size={18} style={{ color: "#4f46e5" }} /> Catálogo de Tools Expostas pelo Servidor MCP (
            {servidorInfo.nome})
          </h3>
          <span style={{ fontSize: "12px", color: "#475569", fontFamily: "monospace" }}>
            Endpoint: {servidorInfo.endpointPublicoAutenticado}
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
          {tools.map((t) => (
            <div
              key={t.name}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "14px",
                background: "#f8fafc",
              }}
            >
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
              >
                <code style={{ fontWeight: 800, color: "#4338ca", fontSize: "13px" }}>{t.name}</code>
                <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>{t.latenciaMediaMs}ms</span>
              </div>
              <div style={{ fontSize: "12px", color: "#334155", marginBottom: "8px" }}>{t.description}</div>
              <div style={{ fontSize: "11px", color: "#64748b", display: "flex", alignItems: "center", gap: "4px" }}>
                <Cpu size={12} /> Escopo: <strong>{t.escopoPermissao}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default McpPerguntarDadosIaPage;
