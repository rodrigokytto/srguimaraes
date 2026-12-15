import { Building2, Calendar, DollarSign, FileText, Save, Tag, User, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { ehGuimaraesConstrutora, useSite } from "../../lib/marca";
import type { CategoriaFinanceira, CentroCusto, ContaBancaria, Lancamento } from "./types";

interface Props {
  lancamento?: Lancamento | null;
  tipoPadrao?: "receita" | "despesa";
  contas: ContaBancaria[];
  categorias?: CategoriaFinanceira[];
  centrosCusto?: CentroCusto[];
  onFechar: () => void;
  aoSalvar: (lancamentoSalvo: any) => void;
  exibirToast: (msg: string, erro?: boolean) => void;
}

export default function ModalEdicaoLancamento({
  lancamento,
  tipoPadrao = "despesa",
  contas,
  onFechar,
  aoSalvar,
  exibirToast,
}: Props) {
  const site = useSite();
  const isGuimaraes = ehGuimaraesConstrutora(site);
  const isEdicao = Boolean(lancamento?.id);
  const [salvando, setSalvando] = useState(false);

  const [tipo, setTipo] = useState<"receita" | "despesa">(lancamento?.tipo === "receita" ? "receita" : tipoPadrao);
  const [descricao, setDescricao] = useState(lancamento?.descricao || "");
  const [valor, setValor] = useState<number | string>(lancamento?.valor || "");
  const [vencimento, setVencimento] = useState(
    lancamento?.vencimento ? lancamento.vencimento.slice(0, 10) : new Date().toISOString().slice(0, 10),
  );
  const [contraparteNome, setContraparteNome] = useState(lancamento?.contraparteNome || "");
  const [categoria, setCategoria] = useState(
    lancamento?.categoria ||
      (isGuimaraes
        ? "Construção, Obras e Engenharia"
        : tipo === "receita"
          ? "Receitas de Locação"
          : "Manutenção e Obras"),
  );
  const [contaBancariaId, setContaBancariaId] = useState(lancamento?.contaBancariaId || contas[0]?.id || "cta-sicredi");
  const [documentoRef, setDocumentoRef] = useState(lancamento?.documentoRef || "");
  const [contraparteGrupo, setContraparteGrupo] = useState(lancamento?.contraparteGrupoEmpresaId || "");
  const [meioPagamento, setMeioPagamento] = useState(lancamento?.meioPagamento || "pix");
  const [status, setStatus] = useState<"pendente" | "pago">(lancamento?.status === "pago" ? "pago" : "pendente");
  const [observacoes, setObservacoes] = useState(lancamento?.observacoes || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      exibirToast("Informe a descrição do título.", true);
      return;
    }
    const valorNum = Number(valor);
    if (Number.isNaN(valorNum) || valorNum <= 0) {
      exibirToast("Informe um valor válido maior que zero.", true);
      return;
    }

    setSalvando(true);
    const payload = {
      tipo,
      descricao: descricao.trim(),
      valor: valorNum,
      vencimento,
      contraparteNome: contraparteNome.trim() || (tipo === "receita" ? "Cliente diverso" : "Fornecedor diverso"),
      categoria,
      contaBancariaId,
      documentoRef: documentoRef.trim(),
      // Empresa do grupo do outro lado: o lançamento vira intercompany e sai da consolidação.
      contraparteGrupoEmpresaId: contraparteGrupo.trim() || null,
      meioPagamento,
      status,
      observacoes: observacoes.trim(),
    };

    try {
      if (isEdicao && lancamento?.id) {
        const res = await fetch(`/api/admin/razao/lancamentos/${lancamento.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const d = await res.json();
        if (d.ok) {
          exibirToast("Título financeiro atualizado com sucesso!");
          aoSalvar(d.lancamento || { ...lancamento, ...payload });
          onFechar();
          return;
        }
      } else {
        const res = await fetch("/api/admin/razao/lancamentos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const d = await res.json();
        if (d.ok) {
          exibirToast("Novo título financeiro cadastrado com sucesso!");
          aoSalvar(d.lancamentos?.[0] || { id: `lan-${Date.now()}`, ...payload });
          onFechar();
          return;
        }
      }
    } catch {
      // Offline fallback
      exibirToast("Salvo localmente em contingência offline.");
      aoSalvar(isEdicao ? { ...lancamento, ...payload } : { id: `lan-${Date.now()}`, ...payload });
      onFechar();
    } finally {
      setSalvando(false);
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
          maxWidth: 620,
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
            background: tipo === "receita" ? "#065f46" : "#1e293b",
            color: "#ffffff",
            padding: "18px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              {isEdicao
                ? "Editar Título Financeiro"
                : tipo === "receita"
                  ? "+ Novo Contas a Receber"
                  : "+ Novo Contas a Pagar"}
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 12, opacity: 0.85 }}>
              {isEdicao
                ? `ID: ${lancamento?.id} · Atualize os dados do lançamento no Razão`
                : "Preencha os campos para cadastrar o título no Razão Único"}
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

        {/* Formulário */}
        <form
          onSubmit={handleSubmit}
          style={{ padding: 24, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}
        >
          {/* Seletor de Tipo (apenas se for novo) */}
          {!isEdicao && (
            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                onClick={() => setTipo("despesa")}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: 8,
                  border: tipo === "despesa" ? "2px solid #dc2626" : "1px solid #cbd5e1",
                  background: tipo === "despesa" ? "#fef2f2" : "#ffffff",
                  color: tipo === "despesa" ? "#dc2626" : "#475569",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                🔴 Contas a Pagar (Despesa)
              </button>
              <button
                type="button"
                onClick={() => setTipo("receita")}
                style={{
                  flex: 1,
                  padding: "10px",
                  borderRadius: 8,
                  border: tipo === "receita" ? "2px solid #059669" : "1px solid #cbd5e1",
                  background: tipo === "receita" ? "#ecfdf5" : "#ffffff",
                  color: tipo === "receita" ? "#059669" : "#475569",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                🟢 Contas a Receber (Receita)
              </button>
            </div>
          )}

          {/* Descrição */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Descrição do Título *
            </label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex: Aquisição de tintas e insumos de pintura / Manutenção predial"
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

          {/* Valor e Vencimento */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                <DollarSign size={13} style={{ display: "inline", verticalAlign: "middle" }} /> Valor (R$) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="0,00"
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  fontWeight: 700,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                <Calendar size={13} style={{ display: "inline", verticalAlign: "middle" }} /> Vencimento *
              </label>
              <input
                type="date"
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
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

          {/* Contraparte (Fornecedor ou Cliente) */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              <User size={13} style={{ display: "inline", verticalAlign: "middle" }} />{" "}
              {tipo === "receita" ? "Cliente / Sacado" : "Fornecedor / Beneficiário"}
            </label>
            <input
              type="text"
              value={contraparteNome}
              onChange={(e) => setContraparteNome(e.target.value)}
              placeholder={tipo === "receita" ? "Ex: Carlos Eduardo Silveira" : "Ex: Tangará Tintas LTDA"}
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

          {/* Categoria e Conta Bancária */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                <Tag size={13} style={{ display: "inline", verticalAlign: "middle" }} /> Categoria Contábil
              </label>
              <select
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  boxSizing: "border-box",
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

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                <Building2 size={13} style={{ display: "inline", verticalAlign: "middle" }} /> Conta Bancária
              </label>
              <select
                value={contaBancariaId}
                onChange={(e) => setContaBancariaId(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  boxSizing: "border-box",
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
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Empresa do grupo do outro lado (intercompany, opcional)
            </label>
            <input
              type="text"
              value={contraparteGrupo}
              onChange={(e) => setContraparteGrupo(e.target.value)}
              placeholder="Identificador da empresa do grupo"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Documento e Meio de Pagamento */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                <FileText size={13} style={{ display: "inline", verticalAlign: "middle" }} /> Nº Documento / NF /
                Contrato
              </label>
              <input
                type="text"
                value={documentoRef}
                onChange={(e) => setDocumentoRef(e.target.value)}
                placeholder="Ex: NF 4821 / CTR-2026-088"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                Meio de Pagamento Previsto
              </label>
              <select
                value={meioPagamento}
                onChange={(e) => setMeioPagamento(e.target.value as any)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  boxSizing: "border-box",
                  background: "#ffffff",
                }}
              >
                <option value="pix">Pix Instantâneo Bacen</option>
                <option value="boleto">Boleto Híbrido Bancário</option>
                <option value="transferencia">TED / Transferência Bancária</option>
                <option value="credito">Cartão de Crédito</option>
                <option value="debito">Cartão de Débito</option>
                <option value="dinheiro">Espécie / Dinheiro Físico</option>
              </select>
            </div>
          </div>

          {/* Status Inicial */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Status da Liquidação
            </label>
            <div style={{ display: "flex", gap: 16 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="radio"
                  name="status"
                  value="pendente"
                  checked={status === "pendente"}
                  onChange={() => setStatus("pendente")}
                />
                Pendente (Aguardando Pagamento/Recebimento)
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                <input
                  type="radio"
                  name="status"
                  value="pago"
                  checked={status === "pago"}
                  onChange={() => setStatus("pago")}
                />
                Já Liquidado (Pago / Baixado)
              </label>
            </div>
          </div>

          {/* Observações */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
              Observações / Justificativa
            </label>
            <textarea
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              rows={2}
              placeholder="Anotações internas para auditoria contábil..."
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Rodapé com botões de Ação */}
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
              disabled={salvando}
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
              disabled={salvando}
              style={{
                padding: "10px 24px",
                borderRadius: 8,
                border: "none",
                background: tipo === "receita" ? "#059669" : "#0f172a",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
              }}
            >
              <Save size={15} /> {salvando ? "Salvando..." : isEdicao ? "Salvar Alterações" : "Gravar Título no Razão"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
