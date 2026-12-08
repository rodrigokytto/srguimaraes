import { CheckCircle2, Copy, Download, FileCheck2, Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { obterCertificadoAssinatura } from "../lib/assinaturaEletronicaKytto";
import { type ContratoAssinadoKytto, listarContratosArmazenados } from "../lib/contratosArmazenamentoKytto";
import ModalAssinaturaEletronicaKytto from "./ModalAssinaturaEletronicaKytto";

interface FichaClienteContratos360Props {
  clienteId: string;
  nome?: string;
  cpf?: string | null;
  email?: string | null;
  telefone?: string | null;
}

export default function FichaClienteContratos360({
  clienteId: _clienteId,
  nome = "Guilherme Henrique Gama de Souza",
  cpf = "731.125.181-87",
  email = "contato@gamapatrimonial.com.br",
  telefone = "(65) 99988-1200",
}: FichaClienteContratos360Props) {
  const [contratos, setContratos] = useState<ContratoAssinadoKytto[]>(() => listarContratosArmazenados());
  const [contratoSelecionado, setContratoSelecionado] = useState<ContratoAssinadoKytto | null>(null);
  const [modalAssinaturaAberto, setModalAssinaturaAberto] = useState(false);
  const [copiadoHashId, setCopiadoHashId] = useState<string | null>(null);

  const abrirModalAssinatura = (c: ContratoAssinadoKytto) => {
    setContratoSelecionado(c);
    setModalAssinaturaAberto(true);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DA SEÇÃO DE CONTRATOS NA FICHA DO CLIENTE */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          padding: 24,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  fontWeight: 800,
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 6,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <ShieldCheck size={12} /> CONTRATOS FIXADOS & ASSINATURA ELETRÔNICA
              </span>
              <span
                style={{
                  background: "#e0f2fe",
                  color: "#0369a1",
                  fontWeight: 700,
                  fontSize: 11,
                  padding: "2px 8px",
                  borderRadius: 6,
                }}
              >
                MP 2.200-2/2001 & LEI 14.063/2020
              </span>
            </div>
            <h3 style={{ margin: "0 0 6px 0", fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Ficha de Contratos & Assinaturas Digitais · {nome}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              CPF: <strong>{cpf}</strong> · E-mail: <strong>{email}</strong> · Telefone: <strong>{telefone}</strong>
            </p>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#166534",
                background: "#f0fdf4",
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid #bbf7d0",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CheckCircle2 size={16} /> {contratos.length} Contratos Assinados em Cofre
            </span>
          </div>
        </div>

        {/* LISTAGEM DE CONTRATOS DA FICHA DO CLIENTE */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
          {contratos.map((c) => {
            const cert = obterCertificadoAssinatura(c.id);
            return (
              <div
                key={c.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 18,
                  background: "#ffffff",
                  transition: "all 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 280 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>{c.numeroContrato}</span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: "#e0f2fe",
                          color: "#0369a1",
                        }}
                      >
                        {c.tipoNome}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: "#dcfce7",
                          color: "#166534",
                        }}
                      >
                        ● {c.statusNome}
                      </span>
                      {cert && (
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "#f0fdf4",
                            color: "#15803d",
                            border: "1px solid #86efac",
                          }}
                        >
                          ✓ ASSINATURA ELETRÔNICA HOMOLOGADA
                        </span>
                      )}
                    </div>

                    <h4 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 700, color: "#0f172a" }}>{c.titulo}</h4>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: "#475569" }}>
                      <div>
                        Assinado em: <strong>{c.dataAssinatura}</strong>
                      </div>
                      <div>
                        Vigência: <strong>{c.vigencia}</strong>
                      </div>
                      <div>
                        Valor: <strong>{c.valorMensalFormatado}</strong>
                      </div>
                      <div>
                        Vencimento: <strong>Todo dia {c.diaVencimento}</strong>
                      </div>
                      <div>
                        Arquivo: <strong>{c.arquivoNome}</strong> ({c.arquivoTamanho})
                      </div>
                    </div>

                    {/* HASH SHA-256 */}
                    <div
                      style={{
                        marginTop: 10,
                        padding: "6px 10px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 11,
                        fontFamily: "monospace",
                        color: "#334155",
                        maxWidth: "100%",
                        wordBreak: "break-all",
                      }}
                    >
                      <ShieldCheck size={14} color="#059669" />
                      <span>SHA-256: {c.hashSha256}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(c.hashSha256);
                          setCopiadoHashId(c.id);
                          setTimeout(() => setCopiadoHashId(null), 2000);
                        }}
                        style={{
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                          padding: 2,
                          color: copiadoHashId === c.id ? "#059669" : "#64748b",
                        }}
                        title="Copiar Hash"
                      >
                        {copiadoHashId === c.id ? <CheckCircle2 size={12} /> : <Copy size={12} />}
                      </button>
                    </div>

                    {/* SIGNATÁRIOS */}
                    <div style={{ marginTop: 10, fontSize: 12, color: "#334155" }}>
                      <strong>Signatários Certificados:</strong>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                        {c.signatarios.map((s, i) => (
                          <span
                            key={i}
                            style={{
                              background: "#f1f5f9",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              border: "1px solid #cbd5e1",
                            }}
                          >
                            ✓ {s.nome} ({s.papel})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* AÇÕES */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 200 }}>
                    <a
                      href={c.arquivoUrl}
                      download={c.arquivoNome}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 14px",
                        borderRadius: 6,
                        background: "#0f172a",
                        color: "#ffffff",
                        textDecoration: "none",
                        fontSize: 12,
                        fontWeight: 700,
                        textAlign: "center",
                      }}
                    >
                      <Download size={14} /> Baixar PDF Assinado
                    </a>

                    <button
                      type="button"
                      onClick={() => abrirModalAssinatura(c)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 14px",
                        borderRadius: 6,
                        background: cert ? "#f0fdf4" : "#0284c7",
                        color: cert ? "#166534" : "#ffffff",
                        border: cert ? "1px solid #86efac" : "none",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {cert ? (
                        <>
                          <FileCheck2 size={14} /> Ver Certificado Digital
                        </>
                      ) : (
                        <>
                          <Lock size={14} /> Assinar Eletronicamente
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL DE ASSINATURA ELETRÔNICA */}
      {contratoSelecionado && (
        <ModalAssinaturaEletronicaKytto
          contrato={contratoSelecionado}
          aberto={modalAssinaturaAberto}
          onFechar={() => {
            setModalAssinaturaAberto(false);
            setContratoSelecionado(null);
          }}
          onAssinaturaConcluida={() => {
            setContratos(listarContratosArmazenados());
          }}
        />
      )}
    </div>
  );
}
