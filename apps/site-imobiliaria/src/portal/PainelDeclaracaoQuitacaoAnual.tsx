import { Printer, ShieldCheck } from "lucide-react";
import { useState } from "react";

interface Props {
  clienteNome: string;
  clienteCpf: string;
  contratoRef: string;
}

export default function PainelDeclaracaoQuitacaoAnual({ clienteNome, clienteCpf, contratoRef }: Props) {
  const [anoBase, setAnoBase] = useState("2025");
  const [_gerando, _setGerando] = useState(false);

  const meses = [
    { mes: "Janeiro", situacao: "Quitado", data: "18/01/2025", autenticacao: "AUT-PIX-20250118-8812" },
    { mes: "Fevereiro", situacao: "Quitado", data: "19/02/2025", autenticacao: "AUT-PIX-20250219-4411" },
    { mes: "Março", situacao: "Quitado", data: "20/03/2025", autenticacao: "AUT-PIX-20250320-3329" },
    { mes: "Abril", situacao: "Quitado", data: "17/04/2025", autenticacao: "AUT-PIX-20250417-9012" },
    { mes: "Maio", situacao: "Quitado", data: "20/05/2025", autenticacao: "AUT-PIX-20250520-1123" },
    { mes: "Junho", situacao: "Quitado", data: "19/06/2025", autenticacao: "AUT-PIX-20250619-7744" },
    { mes: "Julho", situacao: "Quitado", data: "20/07/2025", autenticacao: "AUT-PIX-20250720-5561" },
    { mes: "Agosto", situacao: "Quitado", data: "20/08/2025", autenticacao: "AUT-PIX-20250820-2219" },
    { mes: "Setembro", situacao: "Quitado", data: "19/09/2025", autenticacao: "AUT-PIX-20250919-6638" },
    { mes: "Outubro", situacao: "Quitado", data: "20/10/2025", autenticacao: "AUT-PIX-20251020-0941" },
    { mes: "Novembro", situacao: "Quitado", data: "19/11/2025", autenticacao: "AUT-PIX-20251119-4482" },
    { mes: "Dezembro", situacao: "Quitado", data: "18/12/2025", autenticacao: "AUT-PIX-20251218-7715" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* HEADER DO PAINEL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 800,
              background: "#dbeafe",
              color: "#1e40af",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            <ShieldCheck size={14} /> Lei Federal nº 12.007/2009
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            Declaração Anual de Quitação de Débitos
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Certidão oficial que comprova o cumprimento integral de todas as obrigações locatícias no exercício.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <select
            value={anoBase}
            onChange={(e) => setAnoBase(e.target.value)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 700,
              color: "#0f172a",
              background: "#ffffff",
            }}
          >
            <option value="2025">Exercício 2025 (Ano Completo)</option>
            <option value="2024">Exercício 2024 (Ano Completo)</option>
          </select>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Printer size={15} /> Imprimir / PDF
          </button>
        </div>
      </div>

      {/* DOCUMENTO FORMAL A4 */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "2px solid #cbd5e1",
          padding: "36px 40px",
          maxWidth: 780,
          margin: "0 auto",
          width: "100%",
          boxSizing: "border-box",
          boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
          lineHeight: 1.6,
          color: "#0f172a",
          fontSize: 13,
        }}
      >
        {/* TIMBRE */}
        <div style={{ textAlign: "center", borderBottom: "2px solid #0f172a", paddingBottom: 16, marginBottom: 20 }}>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 1, textTransform: "uppercase" }}>
            CASA NOVA NEGÓCIOS IMOBILIÁRIOS LTDA
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>
            CNPJ: 14.285.912/0001-80 · CRECI: 8842-J · Tangará da Serra - MT
          </div>
          <h3 style={{ margin: "14px 0 0", fontSize: 16, fontWeight: 800, textTransform: "uppercase" }}>
            DECLARAÇÃO ANUAL DE QUITAÇÃO DE DÉBITOS · EXERCÍCIO {anoBase}
          </h3>
          <div style={{ fontSize: 11, color: "#059669", fontWeight: 700, marginTop: 4 }}>
            EMITIDA EM CUMPRIMENTO À LEI FEDERAL Nº 12.007, DE 29 DE JULHO DE 2009
          </div>
        </div>

        {/* TEXTO LEGAL */}
        <p style={{ textAlign: "justify", textIndent: 24, margin: "0 0 16px" }}>
          A <strong>CASA NOVA NEGÓCIOS IMOBILIÁRIOS LTDA</strong>, inscrita no CNPJ/MF sob o nº 14.285.912/0001-80, com
          sede em Tangará da Serra, Estado de Mato Grosso, na qualidade de administradora do imóvel objeto do contrato{" "}
          <strong>{contratoRef || "CON-2025-LOC-0142"}</strong>, declara para os devidos fins de direito e em
          cumprimento às disposições da <strong>Lei Federal nº 12.007/2009</strong>, que o(a) locatário(a):
        </p>

        <div
          style={{
            background: "#f8fafc",
            padding: "12px 16px",
            borderRadius: 8,
            border: "1px solid #e2e8f0",
            marginBottom: 18,
          }}
        >
          <div>
            <strong>Locatário(a):</strong> {clienteNome || "Carlos Eduardo Silveira"}
          </div>
          <div>
            <strong>CPF/CNPJ:</strong> {clienteCpf || "456.789.012-34"}
          </div>
          <div>
            <strong>Contrato / Imóvel:</strong> {contratoRef || "CON-2025-LOC-0142"} · Residencial Tarumã (CA2588)
          </div>
        </div>

        <p style={{ textAlign: "justify", margin: "0 0 18px" }}>
          Encontra-se em <strong>PLENA E TOTAL QUITAÇÃO</strong> de todas as parcelas e encargos locatícios vencidos
          durante o ano-calendário de <strong>{anoBase}</strong>, compreendendo o período de 1º de janeiro a 31 de
          dezembro de {anoBase}, conforme o quadro discriminativo das competências adimplidas a seguir:
        </p>

        {/* TABELA DE MESES */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 20, fontSize: 12 }}>
          <thead>
            <tr style={{ background: "#f1f5f9", borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1" }}>
              <th style={{ padding: "8px 10px", textAlign: "left" }}>Mês de Referência</th>
              <th style={{ padding: "8px 10px", textAlign: "center" }}>Situação</th>
              <th style={{ padding: "8px 10px", textAlign: "center" }}>Data de Quitação</th>
              <th style={{ padding: "8px 10px", textAlign: "right" }}>Autenticação Eletrônica</th>
            </tr>
          </thead>
          <tbody>
            {meses.map((m) => (
              <tr key={m.mes} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "7px 10px", fontWeight: 600 }}>
                  {m.mes} / {anoBase}
                </td>
                <td style={{ padding: "7px 10px", textAlign: "center" }}>
                  <span
                    style={{
                      color: "#166534",
                      fontWeight: 700,
                      fontSize: 11,
                      background: "#dcfce7",
                      padding: "2px 6px",
                      borderRadius: 4,
                    }}
                  >
                    ✓ {m.situacao}
                  </span>
                </td>
                <td style={{ padding: "7px 10px", textAlign: "center", color: "#475569" }}>{m.data}</td>
                <td
                  style={{
                    padding: "7px 10px",
                    textAlign: "right",
                    fontFamily: "monospace",
                    fontSize: 11,
                    color: "#64748b",
                  }}
                >
                  {m.autenticacao}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={{ fontSize: 11, color: "#64748b", textAlign: "justify", margin: "0 0 24px" }}>
          * Esta declaração substitui, para a comprovação do cumprimento das obrigações do consumidor, as quitações dos
          faturamentos mensais dos débitos do ano a que se refere, nos exatos termos do art. 2º da Lei 12.007/2009.
        </p>

        {/* ASSINATURA E CHAVE ELETRÔNICA */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            borderTop: "1px solid #cbd5e1",
            paddingTop: 18,
          }}
        >
          <div style={{ maxWidth: 360 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <ShieldCheck size={20} color="#059669" />
              <strong style={{ fontSize: 12 }}>Certificação Digital Casa Nova</strong>
            </div>
            <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>
              Documento assinado digitalmente nos termos da Medida Provisória nº 2.200-2/2001 e Lei 14.063/2020.
            </div>
            <div style={{ fontSize: 9, fontFamily: "monospace", color: "#475569", marginTop: 4 }}>
              Código de Verificação: <strong>DECL-12007-CN-2025-A8F9-91B2-55C1</strong>
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{ borderBottom: "1px solid #0f172a", width: 220, marginBottom: 4 }} />
            <div style={{ fontWeight: 800, fontSize: 12 }}>Departamento Financeiro</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>Casa Nova Imóveis</div>
          </div>
        </div>
      </div>
    </div>
  );
}
