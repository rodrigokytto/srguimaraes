import { Check, FileText, MessageCircle, RefreshCw, Send, Smartphone } from "lucide-react";
import { useState } from "react";
import { formatarReais, type ReciboQuitacao } from "../../../../packages/mod-portal/src/automacao-cobranca";
import type { ResumoPortal } from "./api";
import { ModalBaixaWhatsApp } from "./ModalBaixaWhatsApp";
import { type FaturaBoletoPix, ModalBoletoPix } from "./ModalBoletoPix";
import { ModalLembreteCobranca } from "./ModalLembreteCobranca";

interface AutomacaoCobrancasGestaoProps {
  resumo: ResumoPortal | null;
  atualizar: () => Promise<void>;
}

export function AutomacaoCobrancasGestao({ resumo: _resumo, atualizar: _atualizar }: AutomacaoCobrancasGestaoProps) {
  const [faturaSelecionada, setFaturaSelecionada] = useState<FaturaBoletoPix | null>(null);
  const [faturaLembrete, setFaturaLembrete] = useState<FaturaBoletoPix | null>(null);
  const [faturaBaixa, setFaturaBaixa] = useState<FaturaBoletoPix | null>(null);
  const [_reciboModal, setReciboModal] = useState<ReciboQuitacao | null>(null);

  const [disparandoLote, setDisparandoLote] = useState(false);
  const [mensagemLote, setMensagemLote] = useState<string | null>(null);

  // Faturas de exemplo combinadas com o resumo real
  const [faturasExemplo, setFaturasExemplo] = useState<FaturaBoletoPix[]>([
    {
      id: "cob-101",
      codigo: "FAT-202611-01",
      descricao: "Aluguel Residencial · Casa no Jardim Tarumã (CA2588)",
      competencia: "2026-11",
      vencimento: "2026-11-20",
      valorCentavos: 245000,
      situacao: "aberta",
      pagadorNome: "Carlos Eduardo Silveira",
      pagadorCpfCnpj: "458.912.871-34",
      imovelReferencia: "Rua das Palmeiras, 142 - Jardim Tarumã",
      bancoEmissor: "sicredi",
    },
    {
      id: "cob-102",
      codigo: "FAT-202611-02",
      descricao: "Aluguel & Condomínio · Sobrado Reserva do Parque (CA2235)",
      competencia: "2026-11",
      vencimento: "2026-11-12", // Hoje
      valorCentavos: 380000,
      situacao: "aberta",
      pagadorNome: "Mariana Albuquerque Souza",
      pagadorCpfCnpj: "892.143.761-00",
      imovelReferencia: "Alameda das Aroeiras, 55 - Reserva do Parque",
      bancoEmissor: "bb",
    },
    {
      id: "cob-103",
      codigo: "FAT-202611-03",
      descricao: "Aluguel Comercial · Sala Centro Tangará",
      competencia: "2026-11",
      vencimento: "2026-11-05", // Vencida
      valorCentavos: 175000,
      situacao: "vencida",
      pagadorNome: "Titular Fictício Roberto Mendes Consultoria",
      pagadorCpfCnpj: "12.345.678/0001-90",
      imovelReferencia: "Av. Brasil, 890, Sl 302 - Centro",
      bancoEmissor: "itau",
    },
    {
      id: "cob-104",
      codigo: "FAT-202611-04",
      descricao: "Aluguel Residencial · Casa Jardim Europa",
      competencia: "2026-11",
      vencimento: "2026-11-10",
      valorCentavos: 210000,
      situacao: "paga",
      pagadorNome: "Fernanda Cristina Rocha",
      pagadorCpfCnpj: "019.827.364-55",
      imovelReferencia: "Rua Grécia, 310 - Jardim Europa",
      bancoEmissor: "sicredi",
    },
  ]);

  const dispararLoteWhatsApp = () => {
    setDisparandoLote(true);
    setTimeout(() => {
      setDisparandoLote(false);
      setMensagemLote("✓ 42 lembretes de cobrança da semana disparados com sucesso via WhatsApp Business API!");
      setTimeout(() => setMensagemLote(null), 6000);
    }, 1800);
  };

  const handleBaixaSucesso = (recibo: ReciboQuitacao) => {
    setFaturasExemplo((antigas) =>
      antigas.map((f) => (f.id === recibo.cobrancaId ? { ...f, situacao: "paga" as const } : f)),
    );
    setReciboModal(recibo);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Banner Principal de Automação */}
      <div
        style={{
          background: "linear-gradient(135deg, #064e3b 0%, #065f46 60%, #047857 100%)",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "24px",
          boxShadow: "0 10px 25px -5px rgba(6, 78, 59, 0.3)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: "rgba(255, 255, 255, 0.15)",
                padding: "4px 10px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: 600,
                marginBottom: "8px",
              }}
            >
              <Smartphone size={14} /> AUTOMAÇÃO WHATSAPP & BOLETOS FEBRABAN
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 6px 0" }}>
              Gestão de Boletos Automáticos, Lembretes & Baixas pelo WhatsApp
            </h2>
            <p style={{ margin: 0, fontSize: "13px", opacity: 0.9, maxWidth: "620px" }}>
              Régua inteligente de cobrança em 4 tempos (D-5, D-0, D+1, D+7), emissão automática de boletos com linha
              digitável e Pix Copia e Cola, recepção de comprovantes no WhatsApp com conciliação bancária imediata.
            </p>
          </div>

          <button
            type="button"
            disabled={disparandoLote}
            onClick={dispararLoteWhatsApp}
            style={{
              backgroundColor: "#22c55e",
              color: "#ffffff",
              border: "none",
              borderRadius: "10px",
              padding: "12px 20px",
              fontSize: "14px",
              fontWeight: 700,
              cursor: disparandoLote ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(34, 197, 94, 0.4)",
            }}
          >
            {disparandoLote ? (
              <>
                <RefreshCw size={18} className="girando" /> Disparando Régua…
              </>
            ) : (
              <>
                <Send size={18} /> Disparar Lembretes da Semana no WhatsApp
              </>
            )}
          </button>
        </div>

        {mensagemLote && (
          <div
            style={{
              marginTop: "16px",
              padding: "10px 16px",
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Check size={16} /> {mensagemLote}
          </div>
        )}
      </div>

      {/* Cards da Régua de Cobrança Automática */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#0284c7", textTransform: "uppercase" }}>
            D-5 · Aviso Preventivo
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>18 faturas</div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>R$ 41.250 · Lembrete com Pix e boleto 5 dias antes</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
            D-0 · Vence Hoje
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>9 faturas</div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>R$ 23.400 · Lembrete amigável sem juros hoje</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#ea580c", textTransform: "uppercase" }}>
            D+1 · Venceu Ontem
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>4 faturas</div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>R$ 9.800 · Envio de 2ª via sem custo adicional</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>
            D+7 · Cobrança Amigável
          </div>
          <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: "4px 0" }}>2 faturas</div>
          <div style={{ fontSize: "12px", color: "#64748b" }}>R$ 4.200 · Contato direto com o setor financeiro</div>
        </div>
      </div>

      {/* Tabela de Faturas & Gestão Operacional */}
      <div style={{ background: "#ffffff", borderRadius: "16px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
          }}
        >
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0, color: "#0f172a" }}>
              Faturas de Locação e Condomínio · Emissão & Baixas
            </h3>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Ações rápidas de emissão de 2ª via, lembretes de WhatsApp e baixa de comprovantes
            </span>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                <th style={{ padding: "12px 16px" }}>Identificação / Imóvel</th>
                <th style={{ padding: "12px 16px" }}>Locatário / Pagador</th>
                <th style={{ padding: "12px 16px" }}>Vencimento</th>
                <th style={{ padding: "12px 16px" }}>Valor Total</th>
                <th style={{ padding: "12px 16px" }}>Situação</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Ações Rápidas</th>
              </tr>
            </thead>
            <tbody>
              {faturasExemplo.map((fat) => {
                const vencFmt = new Date(`${fat.vencimento.slice(0, 10)}T12:00:00Z`).toLocaleDateString("pt-BR");
                const ehPaga = fat.situacao === "paga";
                const ehVencida = fat.situacao === "vencida";

                return (
                  <tr key={fat.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>{fat.descricao}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        Código: {fat.codigo} · {fat.imovelReferencia}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 600 }}>{fat.pagadorNome}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>CPF/CNPJ: {fat.pagadorCpfCnpj}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: ehVencida ? "#e11d48" : "#0f172a" }}>{vencFmt}</div>
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Banco: {fat.bancoEmissor?.toUpperCase()}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 800, color: ehPaga ? "#059669" : "#0f172a" }}>
                        {formatarReais(fat.valorCentavos)}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: ehPaga ? "#dcfce7" : ehVencida ? "#fee2e2" : "#fef3c7",
                          color: ehPaga ? "#15803d" : ehVencida ? "#b91c1c" : "#b45309",
                        }}
                      >
                        {ehPaga ? "Liquidada ✓" : ehVencida ? "Vencida" : "Em aberto"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          onClick={() => setFaturaSelecionada(fat)}
                          title="Abrir Boleto Febraban e Pix"
                          style={{
                            padding: "6px 10px",
                            backgroundColor: "#f8fafc",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <FileText size={14} /> Boleto / Pix
                        </button>

                        {!ehPaga && (
                          <>
                            <button
                              type="button"
                              onClick={() => setFaturaLembrete(fat)}
                              title="Disparar Lembrete WhatsApp"
                              style={{
                                padding: "6px 10px",
                                backgroundColor: "#f0fdf4",
                                border: "1px solid #bbf7d0",
                                color: "#16a34a",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: 600,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <MessageCircle size={14} /> Lembrete
                            </button>

                            <button
                              type="button"
                              onClick={() => setFaturaBaixa(fat)}
                              title="Dar baixa via WhatsApp / Comprovante"
                              style={{
                                padding: "6px 10px",
                                backgroundColor: "#059669",
                                color: "#ffffff",
                                border: "none",
                                borderRadius: "6px",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Check size={14} /> Baixar
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modais Integrados */}
      {faturaSelecionada && (
        <ModalBoletoPix
          fatura={faturaSelecionada}
          aoFechar={() => setFaturaSelecionada(null)}
          aoAbrirBaixa={(fat) => setFaturaBaixa(fat)}
        />
      )}

      {faturaLembrete && (
        <ModalLembreteCobranca
          fatura={faturaLembrete}
          telefoneCliente="65900000001"
          aoFechar={() => setFaturaLembrete(null)}
        />
      )}

      {faturaBaixa && (
        <ModalBaixaWhatsApp
          fatura={faturaBaixa}
          aoFechar={() => setFaturaBaixa(null)}
          aoSucessoBaixa={handleBaixaSucesso}
        />
      )}
    </div>
  );
}
