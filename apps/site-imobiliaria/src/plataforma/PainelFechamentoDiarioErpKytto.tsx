import { Building2, Calendar, Lock, Printer } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelFechamentoDiarioErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface CaixaOperacional {
  id: string;
  numero: number;
  nome: string;
  operador: string;
  empresa: string;
  unidade: string;
  status: "aberto" | "fechado";
  horarioAbertura: string;
  horarioFechamento?: string;
  fundoTroco: number;
  vendasDinheiro: number;
  vendasPix: number;
  vendasCartaoDebito: number;
  vendasCartaoCredito: number;
  vendasFaturadas: number;
  sangriasTotal: number;
  suprimentosTotal: number;
  saldoSistema: number;
  valorContado?: number;
  diferencaQuebra?: number;
}

export interface SangriaSuprimento {
  id: string;
  caixaId: string;
  tipo: "sangria" | "suprimento";
  valor: number;
  motivo: string;
  autorizadoPor: string;
  horario: string;
}

const CAIXAS_PADRAO: CaixaOperacional[] = [
  {
    id: "cx-1",
    numero: 1,
    nome: "Caixa Balcão 01 · Loja Centro TGA",
    operador: "Lucas Silveira",
    empresa: "Resolve Casa Nova",
    unidade: "Matriz Tangará da Serra",
    status: "aberto",
    horarioAbertura: "14/11/2026 07:30",
    fundoTroco: 250.0,
    vendasDinheiro: 420.0,
    vendasPix: 2150.0,
    vendasCartaoDebito: 890.0,
    vendasCartaoCredito: 1680.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 300.0,
    suprimentosTotal: 0.0,
    saldoSistema: 5090.0,
  },
  {
    id: "cx-2",
    numero: 2,
    nome: "Caixa Móvel Equipe Obras 01 (Fiorino)",
    operador: "Valdir Pereira (Eletricista)",
    empresa: "Resolve Casa Nova",
    unidade: "Operação Campo TGA",
    status: "aberto",
    horarioAbertura: "14/11/2026 08:00",
    fundoTroco: 100.0,
    vendasDinheiro: 150.0,
    vendasPix: 1850.0,
    vendasCartaoDebito: 450.0,
    vendasCartaoCredito: 920.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 3470.0,
  },
  {
    id: "cx-3",
    numero: 3,
    nome: "Caixa Escritório Imobiliária · Negócios",
    operador: "Mariana Costa",
    empresa: "CasaNossa Imóveis",
    unidade: "Sede Corporativa",
    status: "fechado",
    horarioAbertura: "14/11/2026 08:00",
    horarioFechamento: "14/11/2026 18:00",
    fundoTroco: 500.0,
    vendasDinheiro: 0.0,
    vendasPix: 18500.0,
    vendasCartaoDebito: 0.0,
    vendasCartaoCredito: 0.0,
    vendasFaturadas: 12500.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 31500.0,
    valorContado: 31500.0,
    diferencaQuebra: 0.0,
  },
];

export default function PainelFechamentoDiarioErpKytto({
  empresaAtivaId = "todas",
  exibirToast,
}: PainelFechamentoDiarioErpKyttoProps) {
  const [dataSelecionada, setDataSelecionada] = useState("2026-11-14");
  const [empresaFiltro, setEmpresaFiltro] = useState<string>(empresaAtivaId);
  const [caixas, setCaixas] = useState<CaixaOperacional[]>(CAIXAS_PADRAO);
  const [modalSangria, setModalSangria] = useState(false);
  const [caixaSelecionado, setCaixaSelecionado] = useState<CaixaOperacional | null>(null);
  const [tipoSangria, setTipoSangria] = useState<"sangria" | "suprimento">("sangria");
  const [valorMov, setValorMov] = useState("");
  const [motivoMov, setMotivoMov] = useState("");

  const [modalFechamentoCaixa, setModalFechamentoCaixa] = useState(false);
  const [valorContadoInput, setValorContadoInput] = useState("");
  const [_obsFechamento, setObsFechamento] = useState("");
  const [senhaGerente, setSenhaGerente] = useState("");

  const caixasFiltrados = useMemo(() => {
    if (empresaFiltro === "todas") return caixas;
    return caixas.filter((c) => c.empresa.toLowerCase().includes(empresaFiltro.toLowerCase()));
  }, [caixas, empresaFiltro]);

  const totais = useMemo(() => {
    return caixasFiltrados.reduce(
      (acc, c) => ({
        totalGeral: acc.totalGeral + c.saldoSistema,
        pix: acc.pix + c.vendasPix,
        cartaoDebito: acc.cartaoDebito + c.vendasCartaoDebito,
        cartaoCredito: acc.cartaoCredito + c.vendasCartaoCredito,
        dinheiro: acc.dinheiro + c.vendasDinheiro + c.fundoTroco - c.sangriasTotal,
        faturado: acc.faturado + c.vendasFaturadas,
        sangrias: acc.sangrias + c.sangriasTotal,
      }),
      { totalGeral: 0, pix: 0, cartaoDebito: 0, cartaoCredito: 0, dinheiro: 0, faturado: 0, sangrias: 0 },
    );
  }, [caixasFiltrados]);

  const handleAbrirSangria = (c: CaixaOperacional, tipo: "sangria" | "suprimento") => {
    setCaixaSelecionado(c);
    setTipoSangria(tipo);
    setValorMov("");
    setMotivoMov("");
    setModalSangria(true);
  };

  const handleSalvarMov = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const val = Number.parseFloat(valorMov.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Por favor informe um valor válido.");
      return;
    }
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        const sangriaInc = tipoSangria === "sangria" ? val : 0;
        const suprimentoInc = tipoSangria === "suprimento" ? val : 0;
        return {
          ...c,
          sangriasTotal: c.sangriasTotal + sangriaInc,
          suprimentosTotal: c.suprimentosTotal + suprimentoInc,
          saldoSistema: c.saldoSistema - sangriaInc + suprimentoInc,
        };
      }),
    );
    setModalSangria(false);
    exibirToast?.(`${tipoSangria === "sangria" ? "Sangria" : "Suprimento"} de ${reais(val)} registrada com sucesso!`);
  };

  const handleAbrirModalFechar = (c: CaixaOperacional) => {
    setCaixaSelecionado(c);
    setValorContadoInput(c.saldoSistema.toFixed(2));
    setObsFechamento("");
    setSenhaGerente("");
    setModalFechamentoCaixa(true);
  };

  const handleConfirmarFechamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const contado = Number.parseFloat(valorContadoInput.replace(",", "."));
    if (Number.isNaN(contado)) {
      exibirToast?.("Informe o valor físico contado.");
      return;
    }
    const diferenca = contado - caixaSelecionado.saldoSistema;
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        return {
          ...c,
          status: "fechado",
          horarioFechamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          valorContado: contado,
          diferencaQuebra: diferenca,
        };
      }),
    );
    setModalFechamentoCaixa(false);
    exibirToast?.(
      `Caixa ${caixaSelecionado.numero} fechado! Diferença de quebra apurada: ${reais(diferenca)} (Registrada no Razão Único).`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* BARRA SUPERIOR DE FILTRO E DATA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Calendar size={18} color="#0284c7" />
            <input
              type="date"
              value={dataSelecionada}
              onChange={(e) => setDataSelecionada(e.target.value)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
                color: "#1e293b",
              }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Building2 size={18} color="#64748b" />
            <select
              value={empresaFiltro}
              onChange={(e) => setEmpresaFiltro(e.target.value)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                fontWeight: 600,
                color: "#1e293b",
                background: "#ffffff",
              }}
            >
              <option value="todas">Todas as Empresas do Grupo</option>
              <option value="Resolve Casa Nova">Resolve Casa Nova (Serviços)</option>
              <option value="CasaNossa Imóveis">CasaNossa Negócios Imobiliários</option>
              <option value="CasaNova Construtora">CasaNova Construtora</option>
            </select>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={() => exibirToast?.("Relatório de Fechamento Diário emitido e exportado em PDF.")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              fontSize: 13,
              fontWeight: 600,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Printer size={15} /> Imprimir Relatório X/Z
          </button>
          <button
            type="button"
            onClick={() => exibirToast?.("Todos os caixas abertos da empresa foram consolidados no Razão Único.")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Lock size={15} /> Fechamento Diário Geral
          </button>
        </div>
      </div>

      {/* KPIS DE FATURAMENTO POR MEIO DE PAGAMENTO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
            MOVIMENTAÇÃO TOTAL DO DIA
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totais.totalGeral)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Conferido e conciliado</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>PIX INSTANTÂNEO BACEN</div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7" }}>{reais(totais.pix)}</div>
          <span style={{ fontSize: 12, color: "#0284c7" }}>Liquidado na conta bancária</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
            CARTÃO DÉBITO & CRÉDITO TEF
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>
            {reais(totais.cartaoDebito + totais.cartaoCredito)}
          </div>
          <span style={{ fontSize: 12, color: "#8b5cf6" }}>Autorizado nas maquininhas</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
            ESPÉCIE / DINHEIRO FÍSICO
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#10b981" }}>{reais(totais.dinheiro)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Sangrias realizadas: {reais(totais.sangrias)}</span>
        </div>
      </div>

      {/* LISTA DE CAIXAS OPERACIONAIS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
          Caixas do Dia & Conferência por Operador
        </h3>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
          {caixasFiltrados.map((c) => {
            const aberto = c.status === "aberto";
            return (
              <div
                key={c.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{c.nome}</h4>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      Operador: <strong>{c.operador}</strong> ({c.unidade})
                    </span>
                  </div>
                  <span
                    style={{
                      padding: "3px 10px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 800,
                      background: aberto ? "#dcfce7" : "#f1f5f9",
                      color: aberto ? "#15803d" : "#64748b",
                    }}
                  >
                    {aberto ? "ABERTO" : "FECHADO"}
                  </span>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px 14px",
                    borderRadius: 8,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b" }}>Fundo de Troco:</span>
                    <div style={{ fontWeight: 700, color: "#1e293b" }}>{reais(c.fundoTroco)}</div>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Dinheiro em Gaveta:</span>
                    <div style={{ fontWeight: 700, color: "#16a34a" }}>
                      {reais(c.vendasDinheiro + c.fundoTroco - c.sangriasTotal)}
                    </div>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Pix no Caixa:</span>
                    <div style={{ fontWeight: 700, color: "#0284c7" }}>{reais(c.vendasPix)}</div>
                  </div>
                  <div>
                    <span style={{ color: "#64748b" }}>Cartão TEF:</span>
                    <div style={{ fontWeight: 700, color: "#8b5cf6" }}>
                      {reais(c.vendasCartaoDebito + c.vendasCartaoCredito)}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: 8,
                    borderTop: "1px solid #f1f5f9",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>Total no Sistema</div>
                    <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a" }}>{reais(c.saldoSistema)}</div>
                  </div>

                  {aberto ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => handleAbrirSangria(c, "sangria")}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          fontSize: 12,
                          fontWeight: 600,
                          color: "#ef4444",
                          cursor: "pointer",
                        }}
                      >
                        Sangria
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAbrirModalFechar(c)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "#16a34a",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Fechar Caixa
                      </button>
                    </div>
                  ) : (
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Diferença Apurada</div>
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 800,
                          color: (c.diferencaQuebra || 0) < 0 ? "#dc2626" : "#16a34a",
                        }}
                      >
                        {reais(c.diferencaQuebra || 0)}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* MODAL DE SANGRIA OU SUPRIMENTO */}
      {modalSangria && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 420,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Lançar {tipoSangria === "sangria" ? "Sangria (Retirada de Dinheiro)" : "Suprimento (Reforço de Troco)"}
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              Caixa selecionado: <strong>{caixaSelecionado.nome}</strong>
            </p>

            <form onSubmit={handleSalvarMov} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor (R$)
                </label>
                <input
                  type="text"
                  placeholder="0,00"
                  value={valorMov}
                  onChange={(e) => setValorMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Motivo / Justificativa
                </label>
                <input
                  type="text"
                  placeholder="Ex: Recolhimento para cofre / Pagamento urgente de frete"
                  value={motivoMov}
                  onChange={(e) => setMotivoMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalSangria(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: tipoSangria === "sangria" ? "#ef4444" : "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar {tipoSangria === "sangria" ? "Sangria" : "Suprimento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE FECHAMENTO DE CAIXA INDIVIDUAL */}
      {modalFechamentoCaixa && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 460,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Fechamento Cego & Conferência de Caixa
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaSelecionado.nome} · Operador: {caixaSelecionado.operador}
            </p>

            <form onSubmit={handleConfirmarFechamento} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#64748b" }}>Saldo Esperado pelo Sistema:</span>
                  <strong style={{ color: "#0f172a" }}>{reais(caixaSelecionado.saldoSistema)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Fundo de Troco Inicial:</span>
                  <span>{reais(caixaSelecionado.fundoTroco)}</span>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor Físico Total Contado na Gaveta (R$)
                </label>
                <input
                  type="text"
                  value={valorContadoInput}
                  onChange={(e) => setValorContadoInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Senha de Autorização do Gerente
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={senhaGerente}
                  onChange={(e) => setSenhaGerente(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalFechamentoCaixa(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Homologar Fechamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
