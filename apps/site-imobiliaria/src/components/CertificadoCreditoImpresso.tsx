import type { ParecerAprovacaoCredito, PropostaFinanciamentoCorban } from "@plataforma/mod-credito";
import { Award, CheckCircle2, FileCheck, Landmark, Printer, Shield, User, X } from "lucide-react";

export interface CertificadoCreditoImpressoProps {
  proposta: PropostaFinanciamentoCorban;
  parecer?: ParecerAprovacaoCredito | null;
  aoFechar: () => void;
}

export function CertificadoCreditoImpresso({ proposta, parecer, aoFechar }: CertificadoCreditoImpressoProps) {
  const p = proposta;
  const c = parecer || p.aprovacaoCredito;

  const valorAprovado = c?.valorAprovadoCentavos ?? p.valorFinanciadoCentavos;
  const valorImovel = p.valorImovelCentavos;
  const entradaMinima = c?.valorEntradaMinimaCentavos ?? Math.max(0, valorImovel - valorAprovado);
  const prazo = c?.prazoMeses ?? p.prazoMeses;
  const taxa = c?.taxaJurosNominalAa ?? p.taxaJurosNominalAa;
  const sistema = c?.sistemaAmortizacao ?? p.sistemaAmortizacao;
  // Aprovação só existe quando o retorno do banco foi registrado; antes disso, é pré-análise do correspondente.
  const aprovadoBanco = p.statusBanco === "aprovado_banco" && !!p.retornoBanco;
  const titulo = aprovadoBanco
    ? "Aprovação do banco (registrada pelo correspondente)"
    : "Pré-análise do correspondente";
  const banco = (c?.bancoAprovador ?? "Banco ainda não definido").replace(
    " (ainda não enviado/aprovado pelo banco)",
    "",
  );
  const protocolo = aprovadoBanco
    ? (p.retornoBanco?.protocoloBanco ?? p.protocoloBancoOficial ?? "")
    : (c?.protocoloCertificado ?? p.protocoloCorban);
  const hash = c?.hashSha256Certificado ?? p.dossieProbatorioHashSha256 ?? null;
  const dataEmissao = c?.dataAprovacao
    ? new Date(c.dataAprovacao).toLocaleDateString("pt-BR")
    : new Date().toLocaleDateString("pt-BR");
  const dataValidade = c?.dataValidade ? new Date(c.dataValidade).toLocaleDateString("pt-BR") : "—";

  const imprimir = () => {
    window.print();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        overflowY: "auto",
      }}
    >
      <div
        style={{
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          width: "100%",
          maxWidth: "840px",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Barra superior de ações */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 20px",
            borderBottom: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            borderRadius: "12px 12px 0 0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Award size={20} color="#065f46" />
            <span style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}>
              {titulo} · Guimarães Construtora
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              onClick={imprimir}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                backgroundColor: "#065f46",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Printer size={15} />
              Imprimir resumo (A4)
            </button>
            <button
              type="button"
              onClick={aoFechar}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "32px",
                height: "32px",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                backgroundColor: "#ffffff",
                cursor: "pointer",
                color: "#64748b",
              }}
              aria-label="Fechar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Folha Oficial A4 do Certificado */}
        <div
          id="area-impressao-certificado"
          style={{
            padding: "36px 40px",
            backgroundColor: "#ffffff",
            color: "#0f172a",
            fontFamily: "system-ui, -apple-system, sans-serif",
            lineHeight: 1.5,
          }}
        >
          {/* Cabeçalho Oficial */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              paddingBottom: "20px",
              borderBottom: "2px solid #065f46",
              marginBottom: "24px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                <Landmark size={24} color="#065f46" />
                <span style={{ fontSize: "18px", fontWeight: 800, color: "#065f46", letterSpacing: "-0.02em" }}>
                  GUIMARÃES CONSTRUTORA & ENGENHARIA
                </span>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569" }}>
                Correspondente Bancário Autorizado · Resoluções CMN nº 3.954 e nº 4.935 / BACEN
              </p>
              <p style={{ margin: 0, fontSize: "11px", color: "#64748b" }}>
                Rua Antônio Hortolani, 663-W, Sala 01, Centro · Tangará da Serra - MT · CRECI J 6949
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  backgroundColor: "#dcfce7",
                  color: "#166534",
                  fontSize: "11px",
                  fontWeight: 800,
                  borderRadius: "4px",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  marginBottom: "4px",
                }}
              >
                {aprovadoBanco ? "APROVADO PELO BANCO" : "PRÉ-ANÁLISE · NÃO É APROVAÇÃO DO BANCO"}
              </span>
              <p style={{ margin: 0, fontSize: "12px", fontWeight: 700, color: "#0f172a" }}>Protocolo: {protocolo}</p>
              <p style={{ margin: 0, fontSize: "11px", color: "#64748b" }}>
                Emissão: {dataEmissao}
                {c?.dataValidade ? ` · Validade: ${dataValidade}` : ""}
              </p>
            </div>
          </div>

          {/* Título Principal */}
          <div style={{ textAlign: "center", marginBottom: "24px" }}>
            <h1
              style={{
                fontSize: "20px",
                fontWeight: 800,
                color: "#0f172a",
                margin: "0 0 6px 0",
                textTransform: "uppercase",
              }}
            >
              {titulo}
            </h1>
            <p style={{ fontSize: "13px", color: "#475569", maxWidth: "680px", margin: "0 auto" }}>
              {aprovadoBanco
                ? "Resumo do retorno de aprovação do banco, registrado pelo correspondente. O documento que vale é a carta ou o contrato emitido pelo banco."
                : "Resumo da pré-análise feita pelo correspondente bancário. A decisão de crédito é do banco; este documento não é aprovação de financiamento."}
            </p>
          </div>

          {/* Dados do Proponente */}
          <div
            style={{
              backgroundColor: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "16px 20px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <User size={16} color="#065f46" />
              <span style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a", textTransform: "uppercase" }}>
                Identificação do Proponente
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", fontSize: "12px" }}>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>Nome Completo:</span>
                <strong style={{ color: "#0f172a" }}>{p.nomeProponente}</strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>CPF:</span>
                <strong style={{ color: "#0f172a" }}>{p.cpfProponente}</strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>Telefone WhatsApp:</span>
                <strong style={{ color: "#0f172a" }}>{p.telefoneWhatsApp}</strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>Renda Bruta Familiar:</span>
                <strong style={{ color: "#0f172a" }}>
                  R$ {(p.rendaBrutaMensalCentavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>FGTS Vinculado:</span>
                <strong style={{ color: "#0f172a" }}>
                  R$ {(p.fgtsDisponivelCentavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div>
                <span style={{ color: "#64748b", display: "block" }}>Imóvel Referência:</span>
                <strong style={{ color: "#0f172a" }}>
                  {p.codigoImovel} ({p.bairroImovel})
                </strong>
              </div>
            </div>
          </div>

          {/* Condições Financeiras Aprovadas */}
          <div
            style={{
              border: "2px solid #065f46",
              borderRadius: "8px",
              padding: "18px 20px",
              marginBottom: "20px",
              backgroundColor: "#f0fdf4",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
              <CheckCircle2 size={18} color="#166534" />
              <span style={{ fontSize: "14px", fontWeight: 800, color: "#166534", textTransform: "uppercase" }}>
                Condições de Crédito Homologadas
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "12px", marginBottom: "16px" }}>
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #bbf7d0",
                }}
              >
                <span style={{ fontSize: "11px", color: "#166534", display: "block" }}>
                  {aprovadoBanco ? "Valor aprovado pelo banco:" : "Valor da pré-análise:"}
                </span>
                <strong style={{ fontSize: "17px", color: "#14532d", fontWeight: 800 }}>
                  R$ {(valorAprovado / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #bbf7d0",
                }}
              >
                <span style={{ fontSize: "11px", color: "#166534", display: "block" }}>Entrada Mínima Requerida:</span>
                <strong style={{ fontSize: "17px", color: "#0f172a", fontWeight: 800 }}>
                  R$ {(entradaMinima / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #bbf7d0",
                }}
              >
                <span style={{ fontSize: "11px", color: "#166534", display: "block" }}>Prazo de Amortização:</span>
                <strong style={{ fontSize: "17px", color: "#0f172a", fontWeight: 800 }}>{prazo} meses</strong>
              </div>
              <div
                style={{
                  backgroundColor: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #bbf7d0",
                }}
              >
                <span style={{ fontSize: "11px", color: "#166534", display: "block" }}>Taxa de Juros Nominal:</span>
                <strong style={{ fontSize: "17px", color: "#065f46", fontWeight: 800 }}>{taxa.toFixed(2)}% a.a.</strong>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", fontSize: "12px" }}>
              <div>
                <span style={{ color: "#166534" }}>Instituição Financeira:</span>
                <strong style={{ color: "#0f172a", display: "block" }}>{banco}</strong>
              </div>
              <div>
                <span style={{ color: "#166534" }}>Sistema de Amortização:</span>
                <strong style={{ color: "#0f172a", display: "block" }}>{sistema} (Parcelas Decrescentes)</strong>
              </div>
              <div>
                <span style={{ color: "#166534" }}>1ª Parcela Estimada:</span>
                <strong style={{ color: "#0f172a", display: "block" }}>
                  R$ {(p.parcelaInicialCentavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </strong>
              </div>
            </div>
          </div>

          {/* Parecer Técnico e Condições */}
          <div
            style={{
              backgroundColor: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "16px 20px",
              marginBottom: "20px",
              fontSize: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <FileCheck size={16} color="#065f46" />
              <span style={{ fontWeight: 700, color: "#0f172a", textTransform: "uppercase" }}>
                Parecer do Correspondente & Condições Especiais
              </span>
            </div>
            <p style={{ margin: "0 0 10px 0", color: "#334155" }}>
              {(aprovadoBanco ? p.parecerAprovacaoBanco : c?.parecerTecnico) ?? "Sem parecer registrado."}
            </p>
            <ul style={{ margin: 0, paddingLeft: "18px", color: "#475569" }}>
              {(c?.condicoesEspeciais ?? []).map((cond) => (
                <li key={cond}>{cond}</li>
              ))}
              <li>
                A liberação dos recursos ocorrerá mediante apresentação das certidões negativas e registro da alienação
                fiduciária na matrícula do imóvel.
              </li>
            </ul>
          </div>

          {/* Rodapé de Autenticidade Registral com SHA-256 */}
          <div
            style={{
              borderTop: "1px solid #cbd5e1",
              paddingTop: "14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "10px",
              color: "#64748b",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "4px", marginBottom: "2px" }}>
                <Shield size={12} color="#065f46" />
                <span style={{ fontWeight: 700, color: "#0f172a" }}>
                  Autenticidade Criptográfica (NIST FIPS 180-4):
                </span>
              </div>
              <code style={{ fontSize: "9px", fontFamily: "monospace", color: "#065f46", wordBreak: "break-all" }}>
                {hash ? `SHA-256: ${hash}` : ""}
              </code>
            </div>
            <div style={{ textAlign: "right" }}>
              <span style={{ display: "block", fontWeight: 700, color: "#0f172a" }}>
                GUIMARÃES CONSTRUTORA & ENGENHARIA
              </span>
              <span>Tangará da Serra - MT · Sistema Integrado Corban</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
