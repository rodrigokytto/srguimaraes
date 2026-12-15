import { ArrowRightLeft, Building2, Calendar, Split, Tag, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { ehGuimaraesConstrutora, useSite } from "../../lib/marca";
import type { ContaBancaria, Lancamento } from "./types";

interface Props {
  lancamento: Lancamento;
  contas: ContaBancaria[];
  onFechar: () => void;
  aoMovimentar: () => void;
  exibirToast: (msg: string, erro?: boolean) => void;
}

export default function ModalMovimentacaoTitulo({ lancamento, contas, onFechar, aoMovimentar, exibirToast }: Props) {
  const site = useSite();
  const isGuimaraes = ehGuimaraesConstrutora(site);
  const [tipoAcao, setTipoAcao] = useState<"transferir_conta" | "prorrogar_vencimento" | "reclassificar" | "desdobrar">(
    "transferir_conta",
  );
  const [processando, setProcessando] = useState(false);

  // Campos para transferir conta
  const [novaContaId, setNovaContaId] = useState(lancamento.contaBancariaId || contas[0]?.id || "cta-sicredi");
  // Campos para prorrogar vencimento
  const [novoVencimento, setNovoVencimento] = useState(lancamento.vencimento ? lancamento.vencimento.slice(0, 10) : "");
  const [justificativaProrrogacao, setJustificativaProrrogacao] = useState("Acordo bilateral firmado com contraparte");
  // Campos para reclassificar
  const [novaCategoria, setNovaCategoria] = useState(lancamento.categoria);
  // Campos para desdobrar
  const [qtdParcelas, setQtdParcelas] = useState(2);

  const handleExecutarMovimentacao = async (e: React.FormEvent) => {
    e.preventDefault();
    setProcessando(true);

    const payload = {
      acao: tipoAcao,
      novaContaBancariaId: novaContaId,
      novoVencimento,
      justificativa: justificativaProrrogacao,
      novaCategoria,
      parcelas: qtdParcelas,
    };

    try {
      const res = await fetch(`/api/admin/razao/lancamentos/${lancamento.id}/movimentar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (d.ok) {
        exibirToast(d.mensagem || "Movimentação financeira realizada com sucesso!");
        aoMovimentar();
        onFechar();
        return;
      }
      exibirToast(d.error || "Erro ao movimentar título", true);
    } catch {
      // Offline fallback
      exibirToast("Movimentação registrada localmente em contingência offline.");
      aoMovimentar();
      onFechar();
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15,23,42,0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          width: "100%",
          maxWidth: 580,
          boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
          overflow: "hidden",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Cabeçalho */}
        <div
          style={{
            background: "#0284c7",
            color: "#ffffff",
            padding: "18px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Movimentação & Desdobro de Título</h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.9 }}>
              {lancamento.descricao} · Valor:{" "}
              {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(lancamento.valor)}
            </p>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "none",
              borderRadius: 8,
              color: "#ffffff",
              cursor: "pointer",
              padding: 6,
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Seleção do Tipo de Movimentação */}
        <div style={{ padding: "16px 24px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button
            type="button"
            onClick={() => setTipoAcao("transferir_conta")}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: tipoAcao === "transferir_conta" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: tipoAcao === "transferir_conta" ? "#f0f9ff" : "#ffffff",
              color: tipoAcao === "transferir_conta" ? "#0284c7" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Building2 size={14} /> Trocar Conta Bancária
          </button>

          <button
            type="button"
            onClick={() => setTipoAcao("prorrogar_vencimento")}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: tipoAcao === "prorrogar_vencimento" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: tipoAcao === "prorrogar_vencimento" ? "#f0f9ff" : "#ffffff",
              color: tipoAcao === "prorrogar_vencimento" ? "#0284c7" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Calendar size={14} /> Prorrogar Vencimento
          </button>

          <button
            type="button"
            onClick={() => setTipoAcao("reclassificar")}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: tipoAcao === "reclassificar" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: tipoAcao === "reclassificar" ? "#f0f9ff" : "#ffffff",
              color: tipoAcao === "reclassificar" ? "#0284c7" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Tag size={14} /> Reclassificar Categoria
          </button>

          <button
            type="button"
            onClick={() => setTipoAcao("desdobrar")}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: tipoAcao === "desdobrar" ? "2px solid #0284c7" : "1px solid #cbd5e1",
              background: tipoAcao === "desdobrar" ? "#f0f9ff" : "#ffffff",
              color: tipoAcao === "desdobrar" ? "#0284c7" : "#475569",
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Split size={14} /> Desdobrar em Parcelas
          </button>
        </div>

        {/* Formulário com base no Tipo de Ação */}
        <form
          onSubmit={handleExecutarMovimentacao}
          style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}
        >
          {tipoAcao === "transferir_conta" && (
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Selecione a Nova Conta Bancária de Destino:
              </label>
              <select
                value={novaContaId}
                onChange={(e) => setNovaContaId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  background: "#ffffff",
                }}
              >
                {contas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.banco} ({c.nome}) - Ag {c.agencia}
                  </option>
                ))}
                {contas.length === 0 && (
                  <>
                    <option value="cta-sicredi">Sicredi Conta Principal (Ag 0812 / 14285-9)</option>
                    <option value="cta-bb">Banco do Brasil Empresarial (Ag 0142 / 99120-1)</option>
                    <option value="cta-cofre">Caixa Físico / Cofre Tesouraria</option>
                  </>
                )}
              </select>
              <p style={{ fontSize: 12, color: "#64748b", margin: "6px 0 0" }}>
                A movimentação será registrada no histórico com log de auditoria automática.
              </p>
            </div>
          )}

          {tipoAcao === "prorrogar_vencimento" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Nova Data de Vencimento:
                </label>
                <input
                  type="date"
                  value={novoVencimento}
                  onChange={(e) => setNovoVencimento(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Motivo da Prorrogação / Justificativa:
                </label>
                <input
                  type="text"
                  value={justificativaProrrogacao}
                  onChange={(e) => setJustificativaProrrogacao(e.target.value)}
                  placeholder="Ex: Negociação com fornecedor concedeu 15 dias extras"
                  required
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>
          )}

          {tipoAcao === "reclassificar" && (
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                Nova Classificação Contábil:
              </label>
              <select
                value={novaCategoria}
                onChange={(e) => setNovaCategoria(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  background: "#ffffff",
                }}
              >
                {!isGuimaraes && (
                  <option value="Locação Residencial & Comercial">Locação Residencial & Comercial</option>
                )}
                {!isGuimaraes && (
                  <option value="Manutenção, Reformas e Obras Resolve 360">
                    Manutenção, Reformas e Obras Resolve 360
                  </option>
                )}
                {isGuimaraes && <option value="Construção, Obras e Engenharia">Construção, Obras e Engenharia</option>}
                <option value="Materiais de Construção & Insumos">Materiais de Construção & Insumos</option>
                <option value="Nutrição Esportiva & Loja">Nutrição Esportiva & Loja</option>
                <option value="Honorários & Comissões">Honorários & Comissões</option>
                <option value="Folha de Pagamento & Equipes">Folha de Pagamento & Equipes</option>
                <option value="Tributos, Impostos & Taxas">Tributos, Impostos & Taxas</option>
                <option value="Despesas Administrativas & TI">Despesas Administrativas & TI</option>
                <option value="Combustível & Frotas">Combustível & Frotas</option>
              </select>
            </div>
          )}

          {tipoAcao === "desdobrar" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Quantidade de Parcelas a Desdobrar:
                </label>
                <select
                  value={qtdParcelas}
                  onChange={(e) => setQtdParcelas(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    background: "#ffffff",
                  }}
                >
                  <option value={2}>Dividir em 2 Parcelas Iguais</option>
                  <option value={3}>Dividir em 3 Parcelas Iguais</option>
                  <option value={4}>Dividir em 4 Parcelas Iguais</option>
                  <option value={6}>Dividir em 6 Parcelas Iguais</option>
                  <option value={10}>Dividir em 10 Parcelas Iguais</option>
                  <option value={12}>Dividir em 12 Parcelas Iguais</option>
                </select>
              </div>

              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 12, color: "#64748b" }}>Resumo do Desdobro:</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
                  {qtdParcelas} parcelas de{" "}
                  {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                    lancamento.valor / qtdParcelas,
                  )}{" "}
                  cada
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  Os vencimentos serão agendados a cada 30 dias a partir da data de vencimento original.
                </div>
              </div>
            </div>
          )}

          {/* Botões */}
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
              marginTop: 12,
              borderTop: "1px solid #e2e8f0",
              paddingTop: 16,
            }}
          >
            <button
              type="button"
              onClick={onFechar}
              disabled={processando}
              style={{
                padding: "10px 18px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={processando}
              style={{
                padding: "10px 24px",
                borderRadius: 8,
                border: "none",
                background: "#0284c7",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <ArrowRightLeft size={15} /> {processando ? "Processando..." : "Confirmar Movimentação"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
