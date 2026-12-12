import { useState } from "react";
import {
  formatarMoeda,
  formatarPercentual,
  formatarQuantidadeBalanca,
  mascararCest,
  mascararChaveNfe44,
  mascararCnpj,
  mascararNcm,
  validarCest,
  validarChaveNfe44,
  validarNcm,
} from "../lib/formatadores.ts";

export interface PropriedadesModalValidacaoXmlNfe {
  aberto: boolean;
  aoFechar: () => void;
  pedidoIdPadrao?: string;
  fornecedorNomePadrao?: string;
  fornecedorCnpjPadrao?: string;
  ncmEsperadoPadrao?: string;
  cestEsperadoPadrao?: string;
  quantidadePedidaPadrao?: number;
  unidadePadrao?: string;
  valorUnitarioPedidoPadrao?: number;
  exigeTicketBalancaPadrao?: boolean;
  aoConfirmarValidacao?: (resultado: {
    status3WayMatch: "LIBERADO_PAGAMENTO" | "BLOQUEIO_PAGAMENTO";
    chaveAcesso44: string;
    divergenciaPesoPct: number;
    divergenciaPrecoPct: number;
    parecer: string;
  }) => void;
}

export function ModalValidacaoXmlNfe({
  aberto,
  aoFechar,
  pedidoIdPadrao = "OC-2026-0089",
  fornecedorNomePadrao = "Votorantim Cimentos Centro-Oeste S/A",
  fornecedorCnpjPadrao = "01.637.895/0001-32",
  ncmEsperadoPadrao = "25232910",
  cestEsperadoPadrao = "0500100",
  quantidadePedidaPadrao = 32.5,
  unidadePadrao = "t",
  valorUnitarioPedidoPadrao = 780,
  exigeTicketBalancaPadrao = true,
  aoConfirmarValidacao,
}: PropriedadesModalValidacaoXmlNfe) {
  const [chaveNfe, setChaveNfe] = useState("51261101637895000132550010000148201004928175");
  const [ncmInformado, setNcmInformado] = useState(ncmEsperadoPadrao);
  const [cestInformado, setCestInformado] = useState(cestEsperadoPadrao);
  const [pesoBrutoBalanca, setPesoBrutoBalanca] = useState(46.85);
  const [taraCaminhao, setTaraCaminhao] = useState(14.42);
  const [valorUnitarioNfe, setValorUnitarioNfe] = useState(valorUnitarioPedidoPadrao);
  const [placaVeiculo, setPlacaVeiculo] = useState("QBP4F82");
  const [numeroTicketBalanca, setNumeroTicketBalanca] = useState("TCK-TGA-2026-8841");

  if (!aberto) return null;

  const validacaoChave = validarChaveNfe44(chaveNfe);
  const ncmOk = validarNcm(ncmInformado) && ncmInformado.replace(/\D/g, "") === ncmEsperadoPadrao.replace(/\D/g, "");
  const cestOk =
    !cestEsperadoPadrao ||
    (validarCest(cestInformado) && cestInformado.replace(/\D/g, "") === cestEsperadoPadrao.replace(/\D/g, ""));

  const pesoLiquidoApurado = Math.max(0, Number((pesoBrutoBalanca - taraCaminhao).toFixed(3)));
  const divergenciaPesoPct =
    quantidadePedidaPadrao > 0
      ? Number((((pesoLiquidoApurado - quantidadePedidaPadrao) / quantidadePedidaPadrao) * 100).toFixed(2))
      : 0;
  const divergenciaPrecoPct =
    valorUnitarioPedidoPadrao > 0
      ? Number((((valorUnitarioNfe - valorUnitarioPedidoPadrao) / valorUnitarioPedidoPadrao) * 100).toFixed(2))
      : 0;

  const ticketBalancaOk =
    !exigeTicketBalancaPadrao || (numeroTicketBalanca.trim().length >= 5 && pesoLiquidoApurado > 0);
  const toleranciaPesoOk = Math.abs(divergenciaPesoPct) <= 2.0;
  const toleranciaPrecoOk = divergenciaPrecoPct <= 0.5;

  const aprovado3Way =
    validacaoChave.valida && ncmOk && cestOk && ticketBalancaOk && toleranciaPesoOk && toleranciaPrecoOk;
  const status3WayMatch = aprovado3Way ? "LIBERADO_PAGAMENTO" : "BLOQUEIO_PAGAMENTO";

  const parecerResumo = aprovado3Way
    ? `3-Way Match APROVADO (${pedidoIdPadrao}): Chave SEFAZ 44 dígitos íntegra (DV ${validacaoChave.digitoCalculado}), NCM ${mascararNcm(ncmInformado)} e ticket de balança ${numeroTicketBalanca} (${formatarQuantidadeBalanca(pesoLiquidoApurado, unidadePadrao)}) dentro da tolerância de ±2,0%.`
    : `BLOQUEIO DE PAGAMENTO (${pedidoIdPadrao}): ${[
        !validacaoChave.valida ? validacaoChave.motivo : null,
        !ncmOk
          ? `Divergência de NCM (informado ${mascararNcm(ncmInformado)} vs OC ${mascararNcm(ncmEsperadoPadrao)})`
          : null,
        !cestOk
          ? `Divergência de CEST (informado ${mascararCest(cestInformado)} vs OC ${mascararCest(cestEsperadoPadrao)})`
          : null,
        !ticketBalancaOk ? "Ticket de pesagem obrigatório ausente para insumo pesado/agregado" : null,
        !toleranciaPesoOk
          ? `Quebra de peso na balança de ${formatarPercentual(divergenciaPesoPct)} (limite ±2,0%)`
          : null,
        !toleranciaPrecoOk ? `Sobrepreço unitário na NF-e de ${formatarPercentual(divergenciaPrecoPct)}` : null,
      ]
        .filter(Boolean)
        .join(" · ")}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-xml-nfe-titulo"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9998,
        background: "rgba(15, 23, 42, 0.72)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 760,
          maxHeight: "90vh",
          overflowY: "auto",
          background: "#ffffff",
          color: "#0f172a",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 24px 48px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <span
              style={{
                display: "inline-block",
                padding: "3px 10px",
                borderRadius: 999,
                fontSize: 11.5,
                fontWeight: 700,
                background: "#FFF7ED",
                color: "#0369a1",
                marginBottom: 6,
              }}
            >
              AUDITORIA FÍSICO-FISCAL 3-WAY MATCH · SEFAZ-MT & BALANÇA RODOVIÁRIA
            </span>
            <h3 id="modal-xml-nfe-titulo" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
              Validação XML NF-e (44 dígitos) × Ordem de Compra × Pesagem (3 casas)
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#475569" }}>
              Ordem: <strong>{pedidoIdPadrao}</strong> · Fornecedor: <strong>{fornecedorNomePadrao}</strong> (
              {mascararCnpj(fornecedorCnpjPadrao)})
            </p>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              borderRadius: 8,
              padding: "6px 12px",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            Fechar (Esc)
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 12,
            marginTop: 18,
          }}
        >
          <div style={{ gridColumn: "1 / -1" }}>
            <label
              htmlFor="campo-chave-nfe-44"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4, color: "#1e293b" }}
            >
              Chave de Acesso NF-e SEFAZ (44 dígitos com DV Módulo 11)
            </label>
            <input
              id="campo-chave-nfe-44"
              type="text"
              value={chaveNfe}
              onChange={(e) => setChaveNfe(e.target.value.replace(/\D/g, "").slice(0, 44))}
              placeholder="5126 1101 6378 9500 0132 5500 1000 0148 2010 0492 8171"
              style={{
                width: "100%",
                padding: "9px 12px",
                borderRadius: 8,
                border: validacaoChave.valida ? "1px solid #16a34a" : "1px solid #dc2626",
                fontFamily: "monospace",
                fontSize: 13.5,
              }}
            />
            <div style={{ fontSize: 12, marginTop: 4, color: validacaoChave.valida ? "#15803d" : "#dc2626" }}>
              {validacaoChave.valida
                ? `✓ Chave SEFAZ válida (${mascararChaveNfe44(chaveNfe)}) · UF ${validacaoChave.uf} · Série ${validacaoChave.serie} · DV ${validacaoChave.digitoCalculado}`
                : `✗ ${validacaoChave.motivo}`}
            </div>
          </div>

          <div>
            <label
              htmlFor="campo-ncm-nfe"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              NCM no XML (Esperado: {mascararNcm(ncmEsperadoPadrao)})
            </label>
            <input
              id="campo-ncm-nfe"
              type="text"
              value={ncmInformado}
              onChange={(e) => setNcmInformado(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: ncmOk ? "1px solid #cbd5e1" : "1px solid #dc2626",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="campo-cest-nfe"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              CEST ICMS-ST (Esperado: {mascararCest(cestEsperadoPadrao)})
            </label>
            <input
              id="campo-cest-nfe"
              type="text"
              value={cestInformado}
              onChange={(e) => setCestInformado(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: cestOk ? "1px solid #cbd5e1" : "1px solid #dc2626",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="campo-preco-nfe"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              Preço Unitário NF-e (OC: {formatarMoeda(valorUnitarioPedidoPadrao)})
            </label>
            <input
              id="campo-preco-nfe"
              type="number"
              step="0.01"
              value={valorUnitarioNfe}
              onChange={(e) => setValorUnitarioNfe(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: 8,
                border: toleranciaPrecoOk ? "1px solid #cbd5e1" : "1px solid #dc2626",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="campo-ticket-balanca"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              Nº Ticket Balança Rodoviária ({placaVeiculo})
            </label>
            <input
              id="campo-ticket-balanca"
              type="text"
              value={numeroTicketBalanca}
              onChange={(e) => setNumeroTicketBalanca(e.target.value)}
              style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label
              htmlFor="campo-peso-bruto"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              Peso Bruto Balança ({unidadePadrao})
            </label>
            <input
              id="campo-peso-bruto"
              type="number"
              step="0.001"
              value={pesoBrutoBalanca}
              onChange={(e) => setPesoBrutoBalanca(Number(e.target.value))}
              style={{ width: "100%", padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </div>

          <div>
            <label
              htmlFor="campo-tara-caminhao"
              style={{ display: "block", fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}
            >
              Tara do Veículo ({unidadePadrao}) · Placa
            </label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                id="campo-tara-caminhao"
                type="number"
                step="0.001"
                value={taraCaminhao}
                onChange={(e) => setTaraCaminhao(Number(e.target.value))}
                style={{ flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid #cbd5e1" }}
              />
              <input
                type="text"
                aria-label="Placa Mercosul do veículo"
                value={placaVeiculo}
                onChange={(e) => setPlacaVeiculo(e.target.value.toUpperCase())}
                style={{
                  width: 92,
                  padding: "8px 8px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontFamily: "monospace",
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            padding: 16,
            borderRadius: 12,
            background: aprovado3Way ? "#f0fdf4" : "#fef2f2",
            border: aprovado3Way ? "1px solid #86efac" : "1px solid #fca5a5",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
            <strong>
              Status 3-Way Match: <span style={{ color: aprovado3Way ? "#15803d" : "#b91c1c" }}>{status3WayMatch}</span>
            </strong>
            <span style={{ fontSize: 13, fontWeight: 700 }}>
              Peso Líquido Apurado: {formatarQuantidadeBalanca(pesoLiquidoApurado, unidadePadrao)} (OC:{" "}
              {formatarQuantidadeBalanca(quantidadePedidaPadrao, unidadePadrao)} · Δ{" "}
              {formatarPercentual(divergenciaPesoPct)})
            </span>
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 13, color: "#334155", lineHeight: 1.45 }}>{parecerResumo}</p>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 18 }}>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              color: "#334155",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              aoConfirmarValidacao?.({
                status3WayMatch,
                chaveAcesso44: chaveNfe,
                divergenciaPesoPct,
                divergenciaPrecoPct,
                parecer: parecerResumo,
              });
              aoFechar();
            }}
            style={{
              padding: "9px 18px",
              borderRadius: 8,
              border: "none",
              background: aprovado3Way ? "#16a34a" : "#dc2626",
              color: "#ffffff",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {aprovado3Way ? "Homologar 3-Way Match & Liberar Pagamento" : "Registrar Bloqueio de Pagamento & Glosa"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalValidacaoXmlNfe;
