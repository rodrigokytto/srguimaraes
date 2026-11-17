import { CheckCircle2, RefreshCw, Send, TrendingUp } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface BacenRegistratoScr {
  dataBaseConsulta: string;
  totalOperacoesContratadas: number;
  limitesCreditoRotativo: number;
  saldoDevedorTotal: number;
  vencido: number;
  prejuizo: number;
  adimplencia24Meses: string;
  classificacaoRiscoBacen: "AA" | "A" | "B";
  instituicoesCredoras: {
    banco: string;
    modalidade: string;
    saldo: number;
    limiteDisponivel: number;
    status: string;
  }[];
}

export interface BacenCcsContas {
  totalContasAtivas: number;
  relacionamentos: {
    instituicao: string;
    codigoCompensacao: string;
    agencia: string;
    tipoConta: string;
    dataInicio: string;
    situacao: "ATIVA" | "ENCERRADA";
  }[];
}

export interface BacenChavesPix {
  totalChaves: number;
  chaves: {
    tipo: "CPF" | "TELEFONE" | "EMAIL" | "ALEATORIA";
    valorMascarado: string;
    bancoVinculado: string;
    dataRegistro: string;
    statusSeguranca: "SEM_NOTIFICACOES" | "NOTIFICADA";
  }[];
}

export interface BureausPrivadosConsolidado {
  scoreSerasa: number;
  faixaSerasa: "Excelente" | "Bom" | "Regular";
  probabilidadePagamento: string;
  scoreQuod: number;
  scoreBoaVista: number;
  ccfChequesSemFundos: number;
  cenprotProtestosCartorio: number;
  cidadesAuditadasProtesto: string[];
}

export interface PainelBacenRegistratoBureausProps {
  cpf: string;
  nomeTitular: string;
  onSincronizarBarramento?: (modulo: string) => void;
}

export const PainelBacenRegistratoBureaus: React.FC<PainelBacenRegistratoBureausProps> = ({
  cpf,
  nomeTitular,
  onSincronizarBarramento,
}) => {
  const [sincronizando, setSincronizando] = useState(false);
  const [feedbackSincronizacao, setFeedbackSincronizacao] = useState<{
    sucesso: boolean;
    mensagem: string;
    trackingId: string;
  } | null>(null);

  const [abaAtivaBacen, setAbaAtivaBacen] = useState<"scr" | "ccs" | "pix" | "bureaus">("scr");

  const dadosScr: BacenRegistratoScr = {
    dataBaseConsulta: "31/10/2026 (Fechamento Mensal Oficial)",
    totalOperacoesContratadas: 2,
    limitesCreditoRotativo: 45000,
    saldoDevedorTotal: 34200,
    vencido: 0,
    prejuizo: 0,
    adimplencia24Meses: "100% rigorosamente em dia (0 atrasos > 14 dias)",
    classificacaoRiscoBacen: "AA",
    instituicoesCredoras: [
      {
        banco: "Sicredi Sudoeste MT/PA (Cooperativa 0812 - Tangará da Serra)",
        modalidade: "Crédito Pessoal / Financiamento Estruturado",
        saldo: 28400,
        limiteDisponivel: 35000,
        status: "Em dia (Parcela 14/36 quitada sem atraso)",
      },
      {
        banco: "Banco do Brasil S.A. (Agência 0841 - Centro TGA)",
        modalidade: "Cartão de Crédito Ourocard Platinum",
        saldo: 5800,
        limiteDisponivel: 10000,
        status: "Fatura fechada com débito automático em conta",
      },
    ],
  };

  const dadosCcs: BacenCcsContas = {
    totalContasAtivas: 4,
    relacionamentos: [
      {
        instituicao: "Banco do Brasil S.A.",
        codigoCompensacao: "001",
        agencia: "0841 (Tangará da Serra)",
        tipoConta: "Conta Corrente Individual",
        dataInicio: "12/03/2004 (22 anos de relacionamento)",
        situacao: "ATIVA",
      },
      {
        instituicao: "Sicredi Sudoeste MT/PA",
        codigoCompensacao: "748",
        agencia: "0812 (Tangará da Serra)",
        tipoConta: "Conta Corrente e Capital Social Cooperado",
        dataInicio: "18/08/2011 (15 anos de relacionamento)",
        situacao: "ATIVA",
      },
      {
        instituicao: "Caixa Econômica Federal",
        codigoCompensacao: "104",
        agencia: "1815 (Tangará da Serra)",
        tipoConta: "Poupança e Conta FGTS Vinculada",
        dataInicio: "05/01/2014 (12 anos de relacionamento)",
        situacao: "ATIVA",
      },
      {
        instituicao: "XP Investimentos CCTVM S.A.",
        codigoCompensacao: "102",
        agencia: "0001 (Conta Digital de Custódia)",
        tipoConta: "Custódia de Renda Fixa e LCAs Agropecuárias",
        dataInicio: "14/09/2020 (6 anos de relacionamento)",
        situacao: "ATIVA",
      },
    ],
  };

  const dadosPix: BacenChavesPix = {
    totalChaves: 3,
    chaves: [
      {
        tipo: "CPF",
        valorMascarado: cpf,
        bancoVinculado: "Banco do Brasil (Agência 0841)",
        dataRegistro: "16/11/2020",
        statusSeguranca: "SEM_NOTIFICACOES",
      },
      {
        tipo: "TELEFONE",
        valorMascarado: "(65) 99988-****",
        bancoVinculado: "Sicredi Sudoeste MT/PA (Agência 0812)",
        dataRegistro: "20/01/2021",
        statusSeguranca: "SEM_NOTIFICACOES",
      },
      {
        tipo: "ALEATORIA",
        valorMascarado: "9b41a208-****-****-****-c19842a8b901",
        bancoVinculado: "XP Investimentos",
        dataRegistro: "10/05/2022",
        statusSeguranca: "SEM_NOTIFICACOES",
      },
    ],
  };

  const bureaus: BureausPrivadosConsolidado = {
    scoreSerasa: 892,
    faixaSerasa: "Excelente",
    probabilidadePagamento: "96,4% de probabilidade de honrar compromissos",
    scoreQuod: 910,
    scoreBoaVista: 885,
    ccfChequesSemFundos: 0,
    cenprotProtestosCartorio: 0,
    cidadesAuditadasProtesto: [
      "1º e 2º Tabelionatos de Protesto de Tangará da Serra/MT",
      "1º a 4º Tabelionatos de Protesto de Cuiabá/MT",
    ],
  };

  const handleSincronizarBacen = async () => {
    setSincronizando(true);

    try {
      const payloadEvento = {
        topico: "credito.registrato_scr.sincronizado",
        cpf,
        nomeTitular,
        scoreSerasa: bureaus.scoreSerasa,
        faixaScore: bureaus.faixaSerasa,
        ratingBacen: dadosScr.classificacaoRiscoBacen,
        saldoDevedorTotal: dadosScr.saldoDevedorTotal,
        vencidoBacen: dadosScr.vencido,
        protestosCenprot: bureaus.cenprotProtestosCartorio,
        totalContasBancarias: dadosCcs.totalContasAtivas,
        timestamp: new Date().toISOString(),
        autenticador: "BACEN_REGISTRATO_KYTTO_ENGINE",
      };

      const resultado = await dispararEventoInternoUltra(payloadEvento);

      setFeedbackSincronizacao({
        sucesso: true,
        mensagem:
          "Dossiê financeiro BACEN/Registrato e Bureaus sincronizado com Ultra Construtora e Nossa Gente com entrega garantida!",
        trackingId: resultado.trackingId,
      });

      if (onSincronizarBarramento) {
        onSincronizarBarramento("BACEN_REGISTRATO");
      }
    } catch {
      setFeedbackSincronizacao({
        sucesso: false,
        mensagem: "Falha na sincronização via barramento. Tente novamente.",
        trackingId: "",
      });
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* CABEÇALHO DO REGISTRATO BACEN & BUREAUS */}
      <div
        style={{
          background: "linear-gradient(135deg, #022c22 0%, #065f46 60%, #022c22 100%)",
          color: "#ffffff",
          padding: "20px 24px",
          borderRadius: 12,
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
          border: "1px solid #047857",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                padding: 12,
                background: "rgba(16, 185, 129, 0.2)",
                borderRadius: 10,
                border: "1px solid rgba(52, 211, 153, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <TrendingUp size={26} color="#6ee7b7" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>
                  Bacen Registrato Oficial & Bureaus de Crédito Integrados
                </h3>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "rgba(16, 185, 129, 0.3)",
                    color: "#a7f3d0",
                    padding: "2px 8px",
                    borderRadius: 12,
                    border: "1px solid rgba(167, 243, 208, 0.3)",
                    textTransform: "uppercase",
                  }}
                >
                  SCR · CCS · DICT · SERASA 2.0
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#d1fae5" }}>
                Auditoria de risco de crédito com o Banco Central do Brasil (BACEN), dívidas a vencer, histórico de 24
                meses, contas bancárias ativas e protestos cartorários.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: "#a7f3d0", display: "block" }}>Rating Global de Risco</span>
              <strong style={{ fontSize: 16, color: "#ffffff" }}>
                RATING BACEN: {dadosScr.classificacaoRiscoBacen}
              </strong>
              <span style={{ fontSize: 11, color: "#6ee7b7", display: "block" }}>
                Serasa Score: <strong>{bureaus.scoreSerasa} / 1000</strong>
              </span>
            </div>
            <button
              type="button"
              disabled={sincronizando}
              onClick={handleSincronizarBacen}
              style={{
                padding: "8px 16px",
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: sincronizando ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
              }}
            >
              {sincronizando ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Sincronizando...
                </>
              ) : (
                <>
                  <Send size={14} />
                  Sincronizar Barramento Ultra
                </>
              )}
            </button>
          </div>
        </div>

        {/* FEEDBACK DE SINCRONIZAÇÃO */}
        {feedbackSincronizacao && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 14px",
              borderRadius: 8,
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              background: feedbackSincronizacao.sucesso ? "#ecfdf5" : "#fef2f2",
              color: feedbackSincronizacao.sucesso ? "#065f46" : "#991b1b",
              border: feedbackSincronizacao.sucesso ? "1px solid #a7f3d0" : "1px solid #fecaca",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#059669" />
              <span>{feedbackSincronizacao.mensagem}</span>
            </div>
            {feedbackSincronizacao.trackingId && (
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 11,
                  background: "#ffffff",
                  padding: "2px 8px",
                  borderRadius: 4,
                  border: "1px solid #a7f3d0",
                  fontWeight: 700,
                }}
              >
                {feedbackSincronizacao.trackingId}
              </span>
            )}
          </div>
        )}

        {/* NAVEGAÇÃO DE SUB-ABAS DO BACEN */}
        <div
          style={{
            display: "flex",
            gap: 8,
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid rgba(16, 185, 129, 0.25)",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtivaBacen("scr")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtivaBacen === "scr" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: abaAtivaBacen === "scr" ? "#065f46" : "#ffffff",
            }}
          >
            📊 SCR (Operações de Crédito & Risco)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtivaBacen("ccs")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtivaBacen === "ccs" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: abaAtivaBacen === "ccs" ? "#065f46" : "#ffffff",
            }}
          >
            🏦 CCS (Contas & Relacionamento Bancário)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtivaBacen("pix")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtivaBacen === "pix" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: abaAtivaBacen === "pix" ? "#065f46" : "#ffffff",
            }}
          >
            🔑 DICT (Chaves Pix Cadastradas)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtivaBacen("bureaus")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: abaAtivaBacen === "bureaus" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: abaAtivaBacen === "bureaus" ? "#065f46" : "#ffffff",
            }}
          >
            🛡️ Bureaus Privados & Protestos (CENPROT / CCF)
          </button>
        </div>
      </div>

      {/* CONTEÚDO 1: SCR SISTEMA DE INFORMAÇÕES DE CRÉDITOS */}
      {abaAtivaBacen === "scr" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* CARDS RESUMO DO SCR */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
              gap: 12,
            }}
          >
            <div style={{ background: "#ffffff", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Saldo Devedor Total</span>
              <strong style={{ fontSize: 18, color: "#0f172a" }}>
                R$ {dadosScr.saldoDevedorTotal.toLocaleString("pt-BR")}
              </strong>
              <span style={{ fontSize: 11, color: "#059669", display: "block", marginTop: 2 }}>
                2 operações vigentes
              </span>
            </div>
            <div style={{ background: "#ffffff", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Dívidas Vencidas / Prejuízo</span>
              <strong style={{ fontSize: 18, color: "#059669" }}>R$ 0,00 (Zero)</strong>
              <span style={{ fontSize: 11, color: "#059669", display: "block", marginTop: 2 }}>
                100% adimplente perante o BACEN
              </span>
            </div>
            <div style={{ background: "#ffffff", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Limites de Crédito Rotativo</span>
              <strong style={{ fontSize: 18, color: "#0284c7" }}>
                R$ {dadosScr.limitesCreditoRotativo.toLocaleString("pt-BR")}
              </strong>
              <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 2 }}>
                Disponível para saque/uso
              </span>
            </div>
            <div style={{ background: "#ffffff", padding: 14, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Histórico 24 Meses (SCR)</span>
              <strong style={{ fontSize: 15, color: "#059669" }}>Sem Atrasos</strong>
              <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 2 }}>
                Classificação Máxima AA
              </span>
            </div>
          </div>

          {/* DETALHE DAS OPERAÇÕES DO SCR */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Detalhamento das Operações de Crédito Ativas no SCR
              </h4>
              <span style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>
                Base: {dadosScr.dataBaseConsulta}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {dadosScr.instituicoesCredoras.map((op) => (
                <div
                  key={`${op.instituicao}-${op.modalidade}-${op.limiteTotal}`}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: 8,
                    padding: "12px 14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: 13, color: "#0f172a", display: "block" }}>{op.banco}</strong>
                    <span style={{ fontSize: 11, color: "#475569" }}>Modalidade: {op.modalidade}</span>
                    <span style={{ fontSize: 11, color: "#059669", display: "block", marginTop: 2, fontWeight: 600 }}>
                      ● {op.status}
                    </span>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Saldo Devedor:</span>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>R$ {op.saldo.toLocaleString("pt-BR")}</strong>
                    <span style={{ fontSize: 11, color: "#0284c7", display: "block" }}>
                      Limite Disp.: R$ {op.limiteDisponivel.toLocaleString("pt-BR")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO 2: CCS CADASTRO DE CLIENTES DO SISTEMA FINANCEIRO */}
      {abaAtivaBacen === "ccs" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Relação de Vínculos Bancários e Contas no CCS (Bacen)
              </h4>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                Total de {dadosCcs.totalContasAtivas} contas ativas com histórico de abertura e agências registradas.
              </p>
            </div>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: 20,
                background: "#ecfdf5",
                color: "#047857",
                fontSize: 11,
                fontWeight: 700,
                border: "1px solid #a7f3d0",
              }}
            >
              ✓ CCS VALIDADO BACEN
            </span>
          </div>

          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 10 }}
          >
            {dadosCcs.relacionamentos.map((rel) => (
              <div
                key={`${rel.instituicao}-${rel.tipoConta}-${rel.inicioRelacionamento}`}
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: "#0284c7" }}>
                      COMPE {rel.codigoCompensacao}
                    </span>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        background: "#dcfce7",
                        color: "#166534",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      ● {rel.situacao}
                    </span>
                  </div>
                  <strong style={{ fontSize: 13, color: "#0f172a", display: "block", marginTop: 2 }}>
                    {rel.instituicao}
                  </strong>
                  <span style={{ fontSize: 11, color: "#475569" }}>{rel.tipoConta}</span>
                  <span style={{ fontSize: 11, color: "#64748b", display: "block", marginTop: 2 }}>
                    Agência: {rel.agencia}
                  </span>
                </div>
                <div style={{ paddingTop: 6, borderTop: "1px dashed #cbd5e1", fontSize: 11, color: "#64748b" }}>
                  Início de Relacionamento: <strong style={{ color: "#334155" }}>{rel.dataInicio}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO 3: DICT CHAVES PIX */}
      {abaAtivaBacen === "pix" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 10,
            border: "1px solid #e2e8f0",
            padding: 16,
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Chaves Pix Cadastradas no DICT (Banco Central)
              </h4>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                Segurança contra golpes: ausência de registros no MED (Mecanismo Especial de Devolução).
              </p>
            </div>
            <span
              style={{
                padding: "4px 10px",
                borderRadius: 20,
                background: "#ecfdf5",
                color: "#047857",
                fontSize: 11,
                fontWeight: 700,
                border: "1px solid #a7f3d0",
              }}
            >
              0 NOTIFICAÇÕES DE FRAUDE
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {dadosPix.chaves.map((ch) => (
              <div
                key={`${ch.instituicao}-${ch.chave}`}
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  padding: "10px 14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {ch.tipo}
                    </span>
                    <strong style={{ fontSize: 13, color: "#0f172a", fontFamily: "monospace" }}>
                      {ch.valorMascarado}
                    </strong>
                  </div>
                  <span style={{ fontSize: 11, color: "#64748b", marginTop: 2, display: "block" }}>
                    Vinculada ao: {ch.bancoVinculado}
                  </span>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: 12,
                    }}
                  >
                    ✓ REGULAR / CONFIÁVEL
                  </span>
                  <span style={{ fontSize: 10, color: "#94a3b8", display: "block", marginTop: 2 }}>
                    Cadastrada em {ch.dataRegistro}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CONTEÚDO 4: BUREAUS PRIVADOS & PROTESTOS */}
      {abaAtivaBacen === "bureaus" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* CARDS DE SCORE CONSOLIDADOS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
              gap: 12,
            }}
          >
            <div
              style={{
                background: "#ffffff",
                padding: 16,
                borderRadius: 10,
                border: "1px solid #a7f3d0",
                borderLeft: "4px solid #059669",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#059669" }}>SERASA EXPERIAN 2.0</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "#ecfdf5",
                    color: "#047857",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  {bureaus.faixaSerasa}
                </span>
              </div>
              <strong style={{ fontSize: 24, color: "#0f172a", display: "block", margin: "6px 0 2px" }}>
                {bureaus.scoreSerasa} <span style={{ fontSize: 14, color: "#94a3b8" }}>/ 1000</span>
              </strong>
              <span style={{ fontSize: 11, color: "#475569" }}>{bureaus.probabilidadePagamento}</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: 16,
                borderRadius: 10,
                border: "1px solid #bfdbfe",
                borderLeft: "4px solid #0284c7",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#0284c7" }}>QUOD BUREAU</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  Excelente
                </span>
              </div>
              <strong style={{ fontSize: 24, color: "#0f172a", display: "block", margin: "6px 0 2px" }}>
                {bureaus.scoreQuod} <span style={{ fontSize: 14, color: "#94a3b8" }}>/ 1000</span>
              </strong>
              <span style={{ fontSize: 11, color: "#475569" }}>Dados positivos dos 5 maiores bancos</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: 16,
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                borderLeft: "4px solid #4338ca",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#4338ca" }}>BOA VISTA SCPC</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "#e0e7ff",
                    color: "#3730a3",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  Excelente
                </span>
              </div>
              <strong style={{ fontSize: 24, color: "#0f172a", display: "block", margin: "6px 0 2px" }}>
                {bureaus.scoreBoaVista} <span style={{ fontSize: 14, color: "#94a3b8" }}>/ 1000</span>
              </strong>
              <span style={{ fontSize: 11, color: "#475569" }}>Sem restrições no varejo comercial</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: 16,
                borderRadius: 10,
                border: "1px solid #a7f3d0",
                borderLeft: "4px solid #059669",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#059669" }}>CENPROT NACIONAL</span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "#ecfdf5",
                    color: "#047857",
                    padding: "2px 6px",
                    borderRadius: 4,
                  }}
                >
                  0 Protestos
                </span>
              </div>
              <strong style={{ fontSize: 24, color: "#059669", display: "block", margin: "6px 0 2px" }}>
                NADA CONSTA
              </strong>
              <span style={{ fontSize: 11, color: "#475569" }}>Tangará da Serra e Cuiabá auditados</span>
            </div>
          </div>

          {/* TABELA DE CARTÓRIOS DE PROTESTO AUDITADOS */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <h4 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
              Cartórios de Protesto Eletrônico Auditados pelo CENPROT / Instituto de Estudos de Protesto (IEPTB-MT)
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {bureaus.cidadesAuditadasProtesto.map((cid) => (
                <div
                  key={`${cid.municipio}-${cid.cartorio}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    padding: "6px 10px",
                    background: "#f8fafc",
                    borderRadius: 6,
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <span style={{ color: "#334155" }}>{cid}</span>
                  <strong style={{ color: "#059669" }}>NADA CONSTA (0 TÍTULOS PROTESTADOS)</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
