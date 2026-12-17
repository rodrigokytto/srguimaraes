import {
  AlertCircle,
  Building2,
  Calendar,
  CheckCircle2,
  Coins,
  DollarSign,
  Landmark,
  Layers,
  Send,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import {
  type ResultadoSimulacaoMultiBancos,
  simularMultiBancos,
} from "../../../../packages/mod-imobiliaria/src/financiamento.ts";
import { calcularSimulacaoConsorcio } from "../lib/consorcios/motor-consorcios";
import { reais } from "../lib/formato";
import { ehGamaPatrimonial, useSite } from "../lib/marca";

interface SimuladorMultiBancosProps {
  valorInicial?: number;
  compacto?: boolean;
  codigoImovel?: string;
  aoSimular?: (r: ResultadoSimulacaoMultiBancos) => void;
}

export function SimuladorMultiBancos({
  valorInicial = 450_000,
  compacto = false,
  codigoImovel = "",
  aoSimular,
}: SimuladorMultiBancosProps) {
  const site = useSite();
  const prefixo = useId();

  const [valor, setValor] = useState(valorInicial);
  const [entradaPct, setEntradaPct] = useState(20);
  const [usoFgts, setUsoFgts] = useState(0);
  const [anos, setAnos] = useState(30);
  const [sistema, setSistema] = useState<"sac" | "price">("sac");
  const [renda, setRenda] = useState<number | "">(12_000);
  const [bancoSelecionado, setBancoSelecionado] = useState<string>("caixa");

  const entradaReais = Math.round((valor * entradaPct) / 100);

  const consorcioSimulado = useMemo(() => {
    try {
      return calcularSimulacaoConsorcio({
        categoria: "imobiliario",
        valorCredito: valor,
        prazoMeses: Math.min(anos * 12, 200),
        modalidadeParcela: "reduzida_70",
      });
    } catch {
      return null;
    }
  }, [valor, anos]);

  const resultado = useMemo(() => {
    try {
      const res = simularMultiBancos(
        {
          valorImovel: valor,
          entrada: entradaReais,
          prazoMeses: anos * 12,
          sistema,
          rendaMensal: typeof renda === "number" && renda > 0 ? renda : undefined,
          usoFgts: usoFgts > 0 ? usoFgts : undefined,
        },
        site.contatos?.whatsappVendas ? site.contatos.whatsappVendas.replace(/\D/g, "") : "5565999990000",
        codigoImovel,
      );
      aoSimular?.(res);
      return res;
    } catch {
      return null;
    }
  }, [valor, entradaReais, anos, sistema, renda, usoFgts, site.contatos?.whatsappVendas, aoSimular, codigoImovel]);

  const bancoAtual = resultado?.bancos.find((b) => b.codigo === bancoSelecionado) ?? resultado?.bancos[0];

  return (
    <div
      className={`simulador-multibancos ${compacto ? "compacto" : ""}`}
      style={{
        background: "var(--superficie-pura, #FFFFFF)",
        border: "1px solid var(--borda, #E2E8F0)",
        borderRadius: "16px",
        padding: compacto ? "20px" : "28px",
        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05), 0 8px 10px -6px rgba(0, 0, 0, 0.01)",
      }}
    >
      <div style={{ marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
          <span
            style={{
              background: "#EEF2FF",
              color: "#3730A3",
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: "6px",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
            }}
          >
            Correspondente Bancário Oficial & Mensageria Multibancos Guimarães Construtora
          </span>
          <span
            style={{
              background: "#ECFDF5",
              color: "#065F46",
              fontSize: "11px",
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <ShieldCheck size={12} /> 6 Bancos Conectados
          </span>
        </div>
        <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--texto-principal, #0F172A)", margin: 0 }}>
          Comparador Multi-Bancos de Financiamento Imobiliário
        </h3>
        <p style={{ fontSize: "0.875rem", color: "var(--texto-secundario, #64748B)", margin: "4px 0 0" }}>
          Simule lado a lado na Caixa, Itaú, Bradesco, Santander, BB, Sicoob, Sicredi e Guimarães Construtora Corban.
        </p>
      </div>

      {/* Grade de Controles de Entrada */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: compacto ? "1fr" : "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
          background: "#F8FAFC",
          padding: "16px",
          borderRadius: "12px",
          border: "1px solid #E2E8F0",
        }}
      >
        <div>
          <label
            htmlFor={`${prefixo}-valor`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <DollarSign size={14} color="#6366F1" /> Valor do Imóvel
          </label>
          <input
            id={`${prefixo}-valor`}
            type="number"
            min={50_000}
            step={10_000}
            value={valor}
            onChange={(e) => setValor(Math.max(50_000, Number(e.target.value)))}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: "0.9375rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFF",
            }}
          />
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>{reais(valor)}</div>
        </div>

        <div>
          <label
            htmlFor={`${prefixo}-entrada`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <Coins size={14} color="#6366F1" /> Entrada ({entradaPct}%)
          </label>
          <input
            id={`${prefixo}-entrada`}
            type="number"
            min={10}
            max={90}
            step={5}
            value={entradaPct}
            onChange={(e) => setEntradaPct(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: "0.9375rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFF",
            }}
          />
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>{reais(entradaReais)}</div>
        </div>

        <div>
          <label
            htmlFor={`${prefixo}-fgts`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <Landmark size={14} color="#6366F1" /> Saldo FGTS (Opcional)
          </label>
          <input
            id={`${prefixo}-fgts`}
            type="number"
            min={0}
            step={5_000}
            value={usoFgts}
            onChange={(e) => setUsoFgts(Math.max(0, Number(e.target.value)))}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: "0.9375rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFF",
            }}
          />
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>
            {usoFgts > 0 ? reais(usoFgts) : "Nenhum FGTS aplicado"}
          </div>
        </div>

        <div>
          <label
            htmlFor={`${prefixo}-prazo`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <Calendar size={14} color="#6366F1" /> Prazo ({anos} anos)
          </label>
          <select
            id={`${prefixo}-prazo`}
            value={anos}
            onChange={(e) => setAnos(Number(e.target.value))}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: "0.9375rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFF",
            }}
          >
            <option value={15}>15 anos (180 meses)</option>
            <option value={20}>20 anos (240 meses)</option>
            <option value={25}>25 anos (300 meses)</option>
            <option value={30}>30 anos (360 meses)</option>
            <option value={35}>35 anos (420 meses - Caixa/BB)</option>
          </select>
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>{anos * 12} parcelas mensais</div>
        </div>

        <div>
          <label
            htmlFor={`${prefixo}-renda`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <TrendingUp size={14} color="#6366F1" /> Renda Familiar Bruta
          </label>
          <input
            id={`${prefixo}-renda`}
            type="number"
            min={0}
            step={1_000}
            value={renda}
            placeholder="Ex: 12000"
            onChange={(e) => setRenda(e.target.value === "" ? "" : Number(e.target.value))}
            style={{
              width: "100%",
              padding: "8px 12px",
              fontSize: "0.9375rem",
              fontWeight: 600,
              borderRadius: "8px",
              border: "1px solid #CBD5E1",
              background: "#FFF",
            }}
          />
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>
            {typeof renda === "number" && renda > 0 ? reais(renda) : "Para checar limite de 30%"}
          </div>
        </div>

        <div>
          <span
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "0.8125rem",
              fontWeight: 600,
              color: "#334155",
              marginBottom: "6px",
            }}
          >
            <Layers size={14} color="#6366F1" /> Amortização
          </span>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              onClick={() => setSistema("sac")}
              style={{
                flex: 1,
                padding: "8px 10px",
                fontSize: "0.875rem",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid",
                borderColor: sistema === "sac" ? "#4F46E5" : "#CBD5E1",
                background: sistema === "sac" ? "#EEF2FF" : "#FFF",
                color: sistema === "sac" ? "#4F46E5" : "#475569",
                cursor: "pointer",
              }}
            >
              SAC (Cai)
            </button>
            <button
              type="button"
              onClick={() => setSistema("price")}
              style={{
                flex: 1,
                padding: "8px 10px",
                fontSize: "0.875rem",
                fontWeight: 700,
                borderRadius: "8px",
                border: "1px solid",
                borderColor: sistema === "price" ? "#4F46E5" : "#CBD5E1",
                background: sistema === "price" ? "#EEF2FF" : "#FFF",
                color: sistema === "price" ? "#4F46E5" : "#475569",
                cursor: "pointer",
              }}
            >
              PRICE (Fixa)
            </button>
          </div>
          <div style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "4px" }}>
            {sistema === "sac" ? "Parcelas decrescentes" : "Parcelas iguais do início ao fim"}
          </div>
        </div>
      </div>

      {/* Comparativo de Instituições - Carrossel / Grade de Seleção */}
      {resultado && (
        <>
          <div style={{ marginBottom: "16px" }}>
            <div
              style={{
                fontSize: "0.875rem",
                fontWeight: 700,
                color: "#1E293B",
                marginBottom: "8px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>Selecione a Instituição para Detalhes:</span>
              <span style={{ fontSize: "0.75rem", color: "#64748B", fontWeight: 400 }}>
                Financiado: <strong>{reais(resultado.financiadoBase)}</strong>
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: compacto ? "repeat(2, 1fr)" : "repeat(auto-fit, minmax(130px, 1fr))",
                gap: "8px",
              }}
            >
              {resultado.bancos.map((b) => {
                const selecionado = b.codigo === bancoSelecionado;
                return (
                  <button
                    key={b.codigo}
                    type="button"
                    onClick={() => setBancoSelecionado(b.codigo)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                      padding: "10px 12px",
                      borderRadius: "10px",
                      border: "2px solid",
                      borderColor: selecionado ? b.cor : "#E2E8F0",
                      background: selecionado ? "#F8FAFC" : "#FFFFFF",
                      cursor: "pointer",
                      textAlign: "left",
                      transition: "all 0.15s ease",
                      position: "relative",
                    }}
                  >
                    {b.selo && (
                      <span
                        style={{
                          fontSize: "9px",
                          fontWeight: 700,
                          color: "#FFF",
                          background: b.cor,
                          padding: "1px 5px",
                          borderRadius: "4px",
                          marginBottom: "4px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {b.selo}
                      </span>
                    )}
                    <span style={{ fontSize: "0.875rem", fontWeight: 700, color: "#0F172A" }}>{b.nomeCurto}</span>
                    <span style={{ fontSize: "0.8125rem", fontWeight: 700, color: b.cor, marginTop: "2px" }}>
                      {b.taxaAnual}% a.a.
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "#64748B", marginTop: "2px" }}>
                      1ª: {reais(b.primeiraParcela)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cartão de Detalhe do Banco Ativo */}
          {bancoAtual && (
            <div
              style={{
                background: "linear-gradient(135deg, #F8FAFC 0%, #FFFFFF 100%)",
                border: `2px solid ${bancoAtual.cor}40`,
                borderRadius: "14px",
                padding: "20px",
                marginBottom: "20px",
                position: "relative",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "12px",
                  borderBottom: "1px solid #E2E8F0",
                  paddingBottom: "14px",
                  marginBottom: "16px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Building2 size={20} color={bancoAtual.cor} />
                    <h4 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
                      {bancoAtual.nome}
                    </h4>
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "#64748B", marginTop: "2px" }}>
                    Canal: <strong>{bancoAtual.canal}</strong>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      background: `${bancoAtual.cor}15`,
                      color: bancoAtual.cor,
                      border: `1px solid ${bancoAtual.cor}40`,
                      fontSize: "0.8125rem",
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: "6px",
                    }}
                  >
                    Taxa: {bancoAtual.taxaAnual}% a.a. (CET: {bancoAtual.cetAnualEstimado}% a.a.)
                  </span>
                </div>
              </div>

              {/* Grid de Valores do Financiamento */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: compacto ? "1fr 1fr" : "repeat(4, 1fr)",
                  gap: "14px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ background: "#FFF", padding: "12px", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748B", display: "block" }}>
                    {sistema === "sac" ? "1ª Parcela (Maior)" : "Parcela Fixa"}
                  </span>
                  <span style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
                    {reais(bancoAtual.primeiraParcela)}
                  </span>
                  <span style={{ fontSize: "0.6875rem", color: "#94A3B8", display: "block", marginTop: "2px" }}>
                    Inclui juros + MIP + DFI
                  </span>
                </div>

                <div style={{ background: "#FFF", padding: "12px", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748B", display: "block" }}>
                    {sistema === "sac" ? "Última Parcela" : "Parcela Final"}
                  </span>
                  <span style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
                    {reais(bancoAtual.ultimaParcela)}
                  </span>
                  <span style={{ fontSize: "0.6875rem", color: "#94A3B8", display: "block", marginTop: "2px" }}>
                    {sistema === "sac" ? "Amortização constante" : "Valor idêntico"}
                  </span>
                </div>

                <div style={{ background: "#FFF", padding: "12px", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748B", display: "block" }}>
                    Renda Mínima Recomendada
                  </span>
                  <span style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
                    {reais(bancoAtual.rendaMinima)}
                  </span>
                  <span style={{ fontSize: "0.6875rem", color: "#94A3B8", display: "block", marginTop: "2px" }}>
                    Teto de 30% da renda familiar
                  </span>
                </div>

                <div style={{ background: "#FFF", padding: "12px", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                  <span style={{ fontSize: "0.75rem", color: "#64748B", display: "block" }}>Total Financiado</span>
                  <span style={{ fontSize: "1.125rem", fontWeight: 700, color: "#0F172A" }}>
                    {reais(bancoAtual.valorFinanciado)}
                  </span>
                  <span style={{ fontSize: "0.6875rem", color: "#94A3B8", display: "block", marginTop: "2px" }}>
                    {bancoAtual.percentualFinanciado}% do valor do imóvel
                  </span>
                </div>
              </div>

              {/* Diagnóstico de Renda */}
              {bancoAtual.comprometimentoRenda !== null && (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    background:
                      bancoAtual.comprometimentoRenda <= 30
                        ? "#F0FDF4"
                        : bancoAtual.comprometimentoRenda <= 35
                          ? "#FEFCE8"
                          : "#FEF2F2",
                    border: `1px solid ${
                      bancoAtual.comprometimentoRenda <= 30
                        ? "#BBF7D0"
                        : bancoAtual.comprometimentoRenda <= 35
                          ? "#FEF08A"
                          : "#FECACA"
                    }`,
                    marginBottom: "16px",
                    fontSize: "0.8125rem",
                    color:
                      bancoAtual.comprometimentoRenda <= 30
                        ? "#166534"
                        : bancoAtual.comprometimentoRenda <= 35
                          ? "#854D0E"
                          : "#991B1B",
                  }}
                >
                  {bancoAtual.comprometimentoRenda <= 30 ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  <span>
                    Comprometimento da renda informada: <strong>{bancoAtual.comprometimentoRenda}%</strong>.{" "}
                    {bancoAtual.comprometimentoRenda <= 30
                      ? "Dentro do teto de 30% exigido pelos bancos."
                      : "Acima de 30%. Recomendado estender o prazo ou somar renda de coobrigados."}
                  </span>
                </div>
              )}

              {/* Vantagem e Botão de Ação */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div style={{ fontSize: "0.8125rem", color: "#475569", flex: 1, minWidth: "200px" }}>
                  💡 <strong>Diferencial {bancoAtual.nomeCurto}:</strong> {bancoAtual.diferencial}
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <a
                    href={bancoAtual.whatsappLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#25D366",
                      color: "#FFF",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "0.875rem",
                      textDecoration: "none",
                      boxShadow: "0 2px 4px rgba(37, 211, 102, 0.2)",
                    }}
                  >
                    <Send size={15} /> Solicitar Aprovação no {bancoAtual.nomeCurto}
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Card Comparativo de Consórcio Imobiliário Domus */}
          {ehGamaPatrimonial(site) && consorcioSimulado && (
            <div
              style={{
                background: "linear-gradient(135deg, #094739 0%, #E0531A 100%)",
                borderRadius: "14px",
                padding: "20px",
                marginBottom: "20px",
                color: "#FFFFFF",
                boxShadow: "0 8px 20px -4px rgba(224, 83, 26, 0.3)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: "10px",
                  marginBottom: "14px",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "rgba(255,255,255,0.18)",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    ⭐ Alternativa Sem Juros Bancários · Gama Consórcios
                  </div>
                  <h4 style={{ margin: "6px 0 2px", fontSize: "1.15rem", fontWeight: 800 }}>
                    Consórcio Imobiliário · Economia Real de{" "}
                    {reais(consorcioSimulado.comparativoFinanciamento.economiaConsorcioValor)}
                  </h4>
                  <p style={{ margin: 0, fontSize: "0.8125rem", opacity: 0.9 }}>
                    Adquira este mesmo imóvel parcelado sem juros bancários. Compare a parcela mensal com o
                    financiamento bancário:
                  </p>
                </div>
                <div
                  style={{
                    background: "#d99b26",
                    color: "#1e293b",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "0.875rem",
                  }}
                >
                  - {consorcioSimulado.comparativoFinanciamento.economiaConsorcioPercentual}% de Custo Total
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: "10px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ background: "rgba(255,255,255,0.12)", padding: "10px 12px", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>Parcela Reduzida (70%):</span>
                  <div style={{ fontSize: "1.125rem", fontWeight: 800 }}>
                    {reais(consorcioSimulado.parcelaReduzidaMensal || 0)}/mês
                  </div>
                  <small style={{ fontSize: "10px", opacity: 0.8 }}>Até a contemplação</small>
                </div>
                <div style={{ background: "rgba(255,255,255,0.12)", padding: "10px 12px", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>Parcela Integral:</span>
                  <div style={{ fontSize: "1.125rem", fontWeight: 800 }}>
                    {reais(consorcioSimulado.parcelaIntegralMensal)}/mês
                  </div>
                  <small style={{ fontSize: "10px", opacity: 0.8 }}>Taxa adm diluída linearmente</small>
                </div>
                <div style={{ background: "rgba(255,255,255,0.12)", padding: "10px 12px", borderRadius: "8px" }}>
                  <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>Lance Embutido:</span>
                  <div style={{ fontSize: "1.125rem", fontWeight: 800 }}>Até 30% da Carta</div>
                  <small style={{ fontSize: "10px", opacity: 0.8 }}>Sem tirar dinheiro do bolso</small>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div style={{ fontSize: "0.8125rem", opacity: 0.9 }}>
                  10 administradoras homologadas BACEN (Caixa, Porto, Rodobens, BB, etc.) · Aceita FGTS.
                </div>
                <a
                  href={`https://wa.me/${site.contatos?.whatsappVendas?.replace(/\D/g, "") || "5565999025800"}?text=${encodeURIComponent(`Olá! Simulei o financiamento do imóvel de ${reais(valor)} no site e quero a proposta pelo Consórcio Imobiliário com parcela reduzida de ${reais(consorcioSimulado.parcelaReduzidaMensal || 0)}/mês!`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#25D366",
                    color: "#FFF",
                    padding: "9px 15px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "0.8125rem",
                    textDecoration: "none",
                  }}
                >
                  <Send size={14} /> Simular Consórcio no WhatsApp
                </a>
              </div>
            </div>
          )}

          {/* Dica de Mensageria e Conexão Integrada */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "#F1F5F9",
              padding: "12px 16px",
              borderRadius: "10px",
              fontSize: "0.75rem",
              color: "#475569",
            }}
          >
            <ShieldCheck size={18} color="#059669" />
            <span>
              <strong>A Guimarães Construtora é mensageira oficial integrada das instituições financeiras.</strong>{" "}
              Nossos correspondentes cuidam da esteira de aprovação, envio de certidões, laudo de engenharia e emissão
              de contrato sem cobrança de taxa de assessoria para o comprador.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
