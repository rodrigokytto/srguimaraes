import { Check, Copy, MessageCircle, ShieldCheck, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ImovelAdmin } from "../lib/api";
import { calcularSimulacaoConsorcio, formatarMoeda, TABELAS_ADMINISTRADORAS } from "../lib/consorcios/motor-consorcios";
import { useSite } from "../lib/marca";
import type { AdministradoraConsorcio } from "../types/consorcio";

interface Props {
  imovel: ImovelAdmin;
  aoFechar: () => void;
}

export function ModalConsorcioImovel({ imovel, aoFechar }: Props) {
  const site = useSite();
  const valorImovel = imovel.precoVenda || (imovel as unknown as { preco?: number }).preco || 450_000;
  const [prazo, setPrazo] = useState<number>(200);
  const [modalidade, setModalidade] = useState<"integral" | "reduzida_70" | "reduzida_50">("reduzida_70");
  const [administradora, setAdministradora] = useState<AdministradoraConsorcio>("porto_seguro");
  const [copiado, setCopiado] = useState(false);
  const [telefoneComprador, setTelefoneComprador] = useState("");

  const simulacao = useMemo(() => {
    return calcularSimulacaoConsorcio({
      categoria: "imobiliario",
      valorCredito: valorImovel,
      prazoMeses: prazo,
      modalidadeParcela: modalidade,
      administradoraSugerida: administradora,
    });
  }, [valorImovel, prazo, modalidade, administradora]);

  const textoProposta = useMemo(() => {
    const parcela =
      modalidade === "reduzida_70"
        ? simulacao.parcelaReduzidaMensal
        : modalidade === "reduzida_50"
          ? (simulacao.parcelaReduzidaMensal || 0) * (50 / 70)
          : simulacao.parcelaIntegralMensal;

    return `*PROPOSTA PATRIMONIAL INTELIGENTE — DOMUS & ${site.marca.nome.toUpperCase()}*
Imóvel: ${imovel.codigo} — ${imovel.titulo || "Imóvel Selecionado"}
Valor do Imóvel: ${formatarMoeda(valorImovel)}

*Plano de Consórcio Imobiliário (${TABELAS_ADMINISTRADORAS[administradora].nome}):*
• Carta de Crédito: ${formatarMoeda(valorImovel)}
• Prazo: ${prazo} meses
• Parcela Estimada: ${formatarMoeda(parcela || simulacao.parcelaIntegralMensal)} /mês (${modalidade === "integral" ? "Parcela Integral" : "Parcela Reduzida até a Contemplação"})
• Lance Embutido Máximo (até 30% da carta): ${formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)}
• Uso do FGTS para Lance: Permitido

*Economia Matemática vs Financiamento Bancário Tradicional:*
• Financiamento Bancário Custo Total (SAC/PRICE): ${formatarMoeda(simulacao.comparativoFinanciamento.custoTotalFinanciamento)}
• Consórcio Custo Total: ${formatarMoeda(simulacao.custoTotalConsorcio)}
*ECONOMIA EM JUROS:* ${formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)} (${simulacao.comparativoFinanciamento.economiaConsorcioPercentual}% mais econômico!)

Consulte condições de contemplação e grupos abertos com nossos especialistas.`;
  }, [imovel, valorImovel, prazo, modalidade, administradora, simulacao, site.marca.nome]);

  const copiarProposta = async () => {
    try {
      await navigator.clipboard.writeText(textoProposta);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    } catch {}
  };

  const enviarWhatsApp = () => {
    const numLimpo = telefoneComprador.replace(/\D/g, "");
    const link = numLimpo
      ? `https://api.whatsapp.com/send?phone=55${numLimpo}&text=${encodeURIComponent(textoProposta)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(textoProposta)}`;
    window.open(link, "_blank");
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(15, 23, 42, 0.75)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        zIndex: 9999,
      }}
    >
      <div
        className="op-cartao"
        style={{
          width: "100%",
          maxWidth: "700px",
          background: "#ffffff",
          borderRadius: "16px",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.15)",
          maxHeight: "92vh",
          overflowY: "auto",
          padding: "24px",
        }}
      >
        <div
          style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#e6f4f1",
                color: "#0e6b57",
                padding: "4px 10px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: 700,
                marginBottom: "6px",
              }}
            >
              <ShieldCheck size={14} />
              <span>Domus Consórcios & Gama Patrimonial</span>
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#1e293b", margin: 0 }}>
              Simular Aquisição por Consórcio & Carta Contemplada
            </h2>
            <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
              Imóvel <strong>{imovel.codigo}</strong> — {imovel.titulo || "Imóvel"} · Valor de Venda:{" "}
              <strong>{formatarMoeda(valorImovel)}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{ background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#94a3b8" }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Controles de Simulação */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "12px",
            background: "#f8fafc",
            padding: "16px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
          }}
        >
          <div>
            <label
              style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
            >
              Prazo Desejado
            </label>
            <select
              value={prazo}
              onChange={(e) => setPrazo(Number(e.target.value))}
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            >
              {[120, 150, 180, 200, 240].map((m) => (
                <option key={m} value={m}>
                  {m} meses ({Math.round(m / 12)} anos)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
            >
              Modalidade da Parcela
            </label>
            <select
              value={modalidade}
              onChange={(e) => setModalidade(e.target.value as any)}
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            >
              <option value="reduzida_70">Parcela Reduzida (70% até contemplação)</option>
              <option value="integral">Parcela Integral (100%)</option>
              <option value="reduzida_50">Meia-Parcela (50%)</option>
            </select>
          </div>

          <div>
            <label
              style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}
            >
              Administradora Homologada
            </label>
            <select
              value={administradora}
              onChange={(e) => setAdministradora(e.target.value as AdministradoraConsorcio)}
              style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            >
              {Object.entries(TABELAS_ADMINISTRADORAS)
                .filter(([_, reg]) => reg.categoriasAtendidas.includes("imobiliario"))
                .map(([k, reg]) => (
                  <option key={k} value={k}>
                    {reg.nome} (Tx: {reg.taxaAdmMediaPct}%)
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Quadro Comparativo de Economia */}
        <div style={{ marginTop: "16px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div style={{ background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "12px", padding: "16px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#065f46" }}>PLANO CONSÓRCIO DOMUS</span>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "#065f46", marginTop: "4px" }}>
              {formatarMoeda(
                modalidade === "reduzida_70"
                  ? (simulacao.parcelaReduzidaMensal ?? simulacao.parcelaIntegralMensal)
                  : modalidade === "reduzida_50"
                    ? (simulacao.parcelaReduzidaMensal ?? simulacao.parcelaIntegralMensal) * (50 / 70)
                    : simulacao.parcelaIntegralMensal,
              )}
              <span style={{ fontSize: "13px", fontWeight: 400 }}> /mês</span>
            </div>
            <div style={{ fontSize: "12px", color: "#047857", marginTop: "6px" }}>
              • Custo Total: <strong>{formatarMoeda(simulacao.custoTotalConsorcio)}</strong>
              <br />• Lance Embutido: até{" "}
              <strong>{formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)}</strong>
              <br />• Uso do FGTS: Aceito na assembleia
            </div>
          </div>

          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "12px", padding: "16px" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#991b1b" }}>FINANCIAMENTO BANCÁRIO (BANCO)</span>
            <div style={{ fontSize: "24px", fontWeight: "800", color: "#991b1b", marginTop: "4px" }}>
              {formatarMoeda(simulacao.comparativoFinanciamento.parcelaInicialFinanciamento)}
              <span style={{ fontSize: "13px", fontWeight: 400 }}> /mês (inicial)</span>
            </div>
            <div style={{ fontSize: "12px", color: "#b91c1c", marginTop: "6px" }}>
              • Custo Total Estimado:{" "}
              <strong>{formatarMoeda(simulacao.comparativoFinanciamento.custoTotalFinanciamento)}</strong>
              <br />• Taxa Média Anual: 11,5% a.a. + TR
              <br />• Cerca de 60% do valor pago vai para juros
            </div>
          </div>
        </div>

        {/* Destaque da Economia Real */}
        <div
          style={{
            background: "#0e6b57",
            color: "#ffffff",
            borderRadius: "12px",
            padding: "14px 18px",
            marginTop: "14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", opacity: 0.9 }}>ECONOMIA ESTIMADA COMPRANDO ESTE IMÓVEL VIA CONSÓRCIO:</div>
            <div style={{ fontSize: "20px", fontWeight: "800" }}>
              {formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)} a menos em juros!
            </div>
          </div>
          <span
            style={{
              background: "rgba(255,255,255,0.2)",
              padding: "6px 12px",
              borderRadius: "20px",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            {simulacao.comparativoFinanciamento.economiaConsorcioPercentual}% economia
          </span>
        </div>

        {/* Envio e Compartilhamento */}
        <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "14px" }}>
          <label style={{ display: "block", fontSize: "13px", fontWeight: 600, color: "#334155", marginBottom: "4px" }}>
            WhatsApp do Comprador / Proponente (opcional)
          </label>
          <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <input
              placeholder="Ex: (65) 99999-9999"
              value={telefoneComprador}
              onChange={(e) => setTelefoneComprador(e.target.value)}
              style={{ flex: 1, padding: "8px 12px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
            />
            <button
              type="button"
              className="op-botao"
              onClick={enviarWhatsApp}
              style={{
                background: "#25D366",
                borderColor: "#25D366",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <MessageCircle size={16} />
              Enviar Proposta no WhatsApp
            </button>
            <button
              type="button"
              className="op-botao sec"
              onClick={() => void copiarProposta()}
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              {copiado ? <Check size={16} /> : <Copy size={16} />}
              {copiado ? "Copiado!" : "Copiar Texto"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
