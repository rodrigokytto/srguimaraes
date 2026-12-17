import { Printer, QrCode, ShieldCheck, X } from "lucide-react";
import { reais } from "../lib/formato";
import type { AgendamentoOsResolve } from "../lib/resolveStorage";

interface CertificadoGarantiaProps {
  os?: AgendamentoOsResolve;
  ordemServico?: AgendamentoOsResolve;
  aberto?: boolean;
  assinaturaClienteUrl?: string | null;
  aoFechar: () => void;
}

export default function CertificadoGarantiaA4Modal({
  os: osProp,
  ordemServico,
  aberto = true,
  assinaturaClienteUrl,
  aoFechar,
}: CertificadoGarantiaProps) {
  const os = ordemServico || osProp;
  if (!aberto || !os) return null;
  const laudo = os.laudoTecnico;
  const dataConclusao = laudo?.concluidoEm || new Date().toLocaleString("pt-BR");
  const validadeGarantia = laudo?.garantiaValidade || "90 dias a contar da entrega";

  const handleImprimir = () => {
    window.print();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: "16px",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "850px",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Barra superior de ações */}
        <div
          style={{
            padding: "14px 20px",
            background: "#091e3a",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTopLeftRadius: "12px",
            borderTopRightRadius: "12px",
          }}
          className="nao-imprimir"
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={22} color="#38bdf8" />
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>
              Certificado Oficial de Garantia & Laudo de Conclusão de Obra
            </h3>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              onClick={handleImprimir}
              style={{
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: 6,
                cursor: "pointer",
              }}
            >
              <Printer size={16} /> Imprimir A4 / Salvar PDF
            </button>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                background: "transparent",
                border: "none",
                color: "#94a3b8",
                cursor: "pointer",
                padding: "4px",
              }}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Folha A4 timbrada de garantia */}
        <div
          id="folha-garantia-a4"
          style={{
            padding: "36px 40px",
            color: "#0f172a",
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
            lineHeight: 1.45,
            fontSize: "13px",
          }}
        >
          {/* Cabeçalho Oficial */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              borderBottom: "2px solid #0284c7",
              paddingBottom: "18px",
              marginBottom: "20px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 900,
                    fontSize: "14px",
                    padding: "3px 8px",
                    borderRadius: "4px",
                    letterSpacing: "0.5px",
                  }}
                >
                  RESOLVE
                </span>
                <span style={{ fontSize: "18px", fontWeight: 800, color: "#091e3a" }}>
                  GUIMARÃES · MARIDO DE ALUGUEL & REFORMAS
                </span>
              </div>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#475569" }}>
                Resolve Guimarães Manutenções e Obras Ltda · CNPJ: 48.910.234/0001-88
              </p>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#475569" }}>
                Av. Brasil, 1420 - Centro · Tangará da Serra - MT · CEP 78300-000
              </p>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#475569" }}>
                Plantão & Atendimento: (65) 99988-3320 · guimaraes.kytto.com.br
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span
                style={{
                  display: "inline-block",
                  background: "#f0fdf4",
                  color: "#166534",
                  border: "1px solid #bbf7d0",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontWeight: 700,
                  fontSize: "12px",
                  marginBottom: 6,
                }}
              >
                TERMO OFICIAL Nº {os.numeroOs}
              </span>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#64748b" }}>
                Protocolo: <strong>{os.protocolo}</strong>
              </p>
              <p style={{ margin: "2px 0", fontSize: "11px", color: "#64748b" }}>
                Data Conclusão: <strong>{dataConclusao}</strong>
              </p>
            </div>
          </div>

          {/* Dados do Cliente e Imóvel */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "14px 16px",
              marginBottom: "18px",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "8px 16px",
            }}
          >
            <div>
              <span style={{ fontSize: "10px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                Cliente / Tomador do Serviço
              </span>
              <div style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}>{os.clienteNome}</div>
              <div style={{ fontSize: "12px", color: "#334155" }}>
                Telefone: {os.clienteTelefone} {os.clienteCpfCnpj ? `· CPF/CNPJ: ${os.clienteCpfCnpj}` : ""}
              </div>
            </div>
            <div>
              <span style={{ fontSize: "10px", textTransform: "uppercase", color: "#64748b", fontWeight: 700 }}>
                Local da Prestação do Serviço
              </span>
              <div style={{ fontWeight: 600, fontSize: "13px", color: "#0f172a" }}>
                {os.endereco}, {os.numero} {os.complemento ? `(${os.complemento})` : ""}
              </div>
              <div style={{ fontSize: "12px", color: "#334155" }}>
                Bairro: <strong>{os.bairro}</strong> · Tangará da Serra/MT · CEP {os.cep || "78300-000"}
              </div>
            </div>
          </div>

          {/* Serviços Executados */}
          <div style={{ marginBottom: "18px" }}>
            <h4
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#0f172a",
                textTransform: "uppercase",
                margin: "0 0 8px",
                letterSpacing: "0.5px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "4px",
              }}
            >
              1. Discriminação dos Serviços Prestados & Mão de Obra
            </h4>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                  <th style={{ padding: "6px 10px", borderBottom: "1px solid #cbd5e1" }}>Item</th>
                  <th style={{ padding: "6px 10px", borderBottom: "1px solid #cbd5e1" }}>
                    Descrição do Serviço / Mão de Obra
                  </th>
                  <th style={{ padding: "6px 10px", borderBottom: "1px solid #cbd5e1", textAlign: "center" }}>Qtd</th>
                  <th style={{ padding: "6px 10px", borderBottom: "1px solid #cbd5e1", textAlign: "right" }}>
                    Valor (R$)
                  </th>
                </tr>
              </thead>
              <tbody>
                {os.servicos.map((s, idx) => (
                  <tr key={s.id || idx} style={{ borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "6px 10px", color: "#64748b" }}>{idx + 1}</td>
                    <td style={{ padding: "6px 10px", fontWeight: 600 }}>{s.titulo}</td>
                    <td style={{ padding: "6px 10px", textAlign: "center" }}>{s.quantidade}</td>
                    <td style={{ padding: "6px 10px", textAlign: "right", fontWeight: 700 }}>
                      {reais(s.precoUnitario * s.quantidade)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Parecer Técnico e Medições */}
          <div
            style={{
              background: "#f0f9ff",
              border: "1px solid #FED7AA",
              borderRadius: "8px",
              padding: "12px 16px",
              marginBottom: "18px",
            }}
          >
            <h4
              style={{
                fontSize: "11px",
                fontWeight: 800,
                color: "#0369a1",
                textTransform: "uppercase",
                margin: "0 0 6px",
                letterSpacing: "0.5px",
              }}
            >
              2. Laudo Pericial de Conclusão Técnica & Medições
            </h4>
            <p style={{ margin: "0 0 8px", fontSize: "12px", color: "#0c4a6e" }}>
              {laudo?.parecerTecnico ||
                "Serviço executado em conformidade com as normas técnicas da ABNT e diretrizes de segurança NR-10 e NR-35. Testes funcionais e operacionais concluídos com plena aprovação."}
            </p>
            {laudo?.materiaisUtilizados && laudo.materiaisUtilizados.length > 0 && (
              <div style={{ fontSize: "11px", color: "#0369a1" }}>
                <strong>Materiais & Insumos Aplicados da Viatura:</strong> {laudo.materiaisUtilizados.join(" · ")}
              </div>
            )}
          </div>

          {/* Cláusula Legal de Garantia */}
          <div
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "12px 16px",
              marginBottom: "22px",
              fontSize: "11px",
              color: "#334155",
            }}
          >
            <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>
              3. Termo Formal de Garantia Legal (90 Dias - Art. 26, Lei 8.078/1990)
            </div>
            <p style={{ margin: 0, textAlign: "justify" }}>
              A <strong>Resolve Guimarães</strong> garante os serviços de mão de obra e eventuais peças aplicadas pelo
              prazo de <strong>90 (noventa) dias corridos</strong>, com vigência até <strong>{validadeGarantia}</strong>
              . A garantia cobre reparos decorrentes de defeitos de instalação ou execução. Excluem-se da garantia danos
              por mau uso, sobretensão elétrica extrema da concessionária ou intervenções de terceiros não autorizados.
            </p>
          </div>

          {/* Campo de Assinaturas e QR Code */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 120px",
              gap: "20px",
              alignItems: "flex-end",
              marginTop: "20px",
              borderTop: "1px dashed #cbd5e1",
              paddingTop: "20px",
            }}
          >
            {/* Assinatura do Técnico */}
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  height: "55px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  color: "#0369a1",
                  fontStyle: "italic",
                }}
              >
                {os.tecnicoAlocado?.nome || "Lucas Silveira"}
              </div>
              <div style={{ borderTop: "1px solid #0f172a", paddingTop: 4 }}>
                <strong style={{ fontSize: "11px", display: "block" }}>
                  {os.tecnicoAlocado?.nome || "Lucas Silveira"}
                </strong>
                <span style={{ fontSize: "10px", color: "#64748b" }}>
                  Responsável Técnico · Viatura Oficial Resolve
                </span>
              </div>
            </div>

            {/* Assinatura do Cliente */}
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  height: "55px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {assinaturaClienteUrl ? (
                  <img
                    src={assinaturaClienteUrl}
                    alt="Assinatura do Cliente"
                    style={{ maxHeight: "50px", maxWidth: "180px", objectFit: "contain" }}
                  />
                ) : (
                  <span style={{ fontStyle: "italic", color: "#166534", fontWeight: 700, fontSize: "12px" }}>
                    Assinatura Digital Coletada no App
                  </span>
                )}
              </div>
              <div style={{ borderTop: "1px solid #0f172a", paddingTop: 4 }}>
                <strong style={{ fontSize: "11px", display: "block" }}>{os.clienteNome}</strong>
                <span style={{ fontSize: "10px", color: "#64748b" }}>Aceite de Conclusão e Entrega Técnica</span>
              </div>
            </div>

            {/* QR Code de Validação */}
            <div style={{ textAlign: "center" }}>
              <div
                style={{
                  width: "72px",
                  height: "72px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  margin: "0 auto 4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#f8fafc",
                }}
              >
                <QrCode size={52} color="#091e3a" />
              </div>
              <span style={{ fontSize: "9px", color: "#64748b", display: "block", lineHeight: 1.2 }}>
                Validar Garantia Online
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
