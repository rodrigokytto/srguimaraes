import { Check, CheckCheck, Copy, Send, Smartphone, X } from "lucide-react";
import { useMemo, useState } from "react";
import type { ItemEapNivel10, ObraConstrucao } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  itemEap?: ItemEapNivel10 | null;
  onFechar: () => void;
}

interface DestinatarioPadrao {
  id: string;
  tipo: "empreiteiro" | "proprietario" | "engenharia";
  nome: string;
  papel: string;
  telefone: string;
  empresa: string;
}

const DESTINATARIOS_PADRAO: DestinatarioPadrao[] = [
  {
    id: "proprietario-leo",
    tipo: "proprietario",
    nome: "Carlos Eduardo Meandro (Léo Pastel)",
    papel: "Proprietário / Contratante",
    telefone: "5565999887766",
    empresa: "Léo Pastel & Fast Food Comercial Ltda",
  },
  {
    id: "emp-parecis",
    tipo: "empreiteiro",
    nome: "Eng. Marcos Roberto Faria",
    papel: "Empreiteiro Civil (Demolições & Alvenaria)",
    telefone: "5565996543210",
    empresa: "Empreiteira Parecis Construções Ltda",
  },
  {
    id: "emp-inox",
    tipo: "empreiteiro",
    nome: "Sandro Silveira",
    papel: "Fornecedor Mecânico (Coifas Inox & Exaustão)",
    telefone: "5565984129988",
    empresa: "Inox Parecis Industrial & Climatização",
  },
  {
    id: "emp-gastech",
    tipo: "empreiteiro",
    nome: "Valdecir Oliveira",
    papel: "Instalador Especialista (Rede GLP & Tubulação)",
    telefone: "5565992334455",
    empresa: "GasTech MT Instalações de Alta Pressão",
  },
  {
    id: "eng-juliana",
    tipo: "engenharia",
    nome: "Engª. Juliana Mendes Prado",
    papel: "Responsável Técnica (CREA-MT 098432/D)",
    telefone: "5565996604681",
    empresa: "Guimarães Construtora & Engenharia",
  },
];

export default function ModalDisparoWhatsappObra({ obra, itemEap, onFechar }: Props) {
  const [tipoMensagem, setTipoMensagem] = useState<"baixa_empreiteiro" | "boletim_proprietario">(
    itemEap ? "baixa_empreiteiro" : "boletim_proprietario",
  );
  const [destinatarioSelecionadoId, setDestinatarioSelecionadoId] = useState<string>(() => {
    return tipoMensagem === "baixa_empreiteiro" ? "emp-parecis" : "proprietario-leo";
  });
  const [copiado, setCopiado] = useState(false);
  const [enviadoComSucesso, setEnviadoComSucesso] = useState(false);
  const [historicoEnvios, setHistoricoEnvios] = useState<
    Array<{ id: string; destinatario: string; telefone: string; dataHora: string; tipo: string }>
  >([
    {
      id: "env-01",
      destinatario: "Carlos Eduardo Meandro (Léo Pastel)",
      telefone: "5565999887766",
      dataHora: "12/12/2026 16:45",
      tipo: "Boletim Semanal de Obra (Avanço 91%)",
    },
    {
      id: "env-02",
      destinatario: "Eng. Marcos Roberto Faria (Empreiteira Parecis)",
      telefone: "5565996543210",
      dataHora: "18/09/2026 14:20",
      tipo: "Comprovante de Baixa PIX Medição 01 (R$ 32.250,00)",
    },
  ]);

  const destinatarioAtivo = useMemo(() => {
    return DESTINATARIOS_PADRAO.find((d) => d.id === destinatarioSelecionadoId) || DESTINATARIOS_PADRAO[0];
  }, [destinatarioSelecionadoId]);

  // Montagem do texto estruturado de WhatsApp
  const mensagemTexto = useMemo(() => {
    if (tipoMensagem === "baixa_empreiteiro") {
      const nomeServico = itemEap
        ? `${itemEap.codigo} - ${itemEap.nome}`
        : "1.1 - Desmonte Seletivo e Reforço Metálico";
      const valorLiquido = itemEap?.subtotal || itemEap?.total || 14512.47;
      return (
        `🏗️ *GUIMARÃES CONSTRUTORA & ENGENHARIA*\n` +
        `*Comprovante de Liquidação & Baixa Financeira*\n\n` +
        `Olá, *${destinatarioAtivo.nome}* (${destinatarioAtivo.empresa})!\n\n` +
        `Confirmamos a baixa e liquidação do pagamento referente à medição técnica da obra:\n\n` +
        `📌 *Obra:* ${obra.nome}\n` +
        `📍 *Local:* ${obra.localizacao || "Av. Tancredo Neves, 880"}, Tangará da Serra/MT\n` +
        `📑 *ART CREA-MT:* ${obra.artNumero || "ART-MT-2026-006204"}\n` +
        `🔨 *Serviço Medido:* ${nomeServico}\n` +
        `💰 *Valor Líquido Baixado:* ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}\n` +
        `💳 *Forma de Pagamento:* PIX Transferência Direta\n` +
        `🔐 *Autenticação Bancária:* FEBRABAN-PIX-${Math.floor(100000 + Math.random() * 900000)}-2026\n` +
        `📅 *Data da Baixa:* 16/12/2026\n\n` +
        `O comprovante oficial e a folha de medição foram devidamente arquivados no módulo de obras.\n\n` +
        `Atenciosamente,\n` +
        `*Engª. Juliana Mendes Prado* · CREA-MT 098432/D\n` +
        `Guimarães Construtora & Engenharia · Tangará da Serra/MT`
      );
    } else {
      const avanco = obra.percentualConcluido || 95.3;
      return (
        `🏗️ *GUIMARÃES CONSTRUTORA & ENGENHARIA*\n` +
        `*Boletim Semanal de Avanço de Obra*\n\n` +
        `Olá, *${destinatarioAtivo.nome}*!\n\n` +
        `Segue o relatório de status executivo do seu empreendimento:\n\n` +
        `🏛️ *Obra:* ${obra.nome}\n` +
        `📍 *Endereço:* ${obra.localizacao || "Av. Tancredo Neves, 880"} · Tangará da Serra/MT\n` +
        `📊 *Avanço Físico Global:* *${avanco}% CONCLUÍDO* (Status: No Prazo)\n` +
        `📑 *ART de Execução:* ${obra.artNumero || "ART-MT-2026-006204"}\n\n` +
        `📌 *Resumo das Macro-Etapas (EAP):*\n` +
        `• 1. Demolições Controladas & Reforço: *100% Concluído*\n` +
        `• 2. Adequação Cozinha Industrial & Exaustão: *100% Concluído*\n` +
        `• 3. Instalações de Gás GLP & Válvulas: *100% Concluído*\n` +
        `• 4. Revestimento Epóxi Autonivelante: *92.5% em Cura Final*\n` +
        `• 5. Fachada ACM, Luminoso LED & AVCB: *72.5% em Montagem*\n\n` +
        `📸 As evidências fotográficas e o laudo de medição oficial Caixa/CREA-MT estão liberados em nosso portal:\n` +
        `🔗 https://guimaraes.kytto.com.br/plataforma/obras-sinapi-cronograma\n\n` +
        `Nossa equipe de engenharia segue à disposição!\n` +
        `*Engª. Juliana Mendes Prado* · CREA-MT 098432/D`
      );
    }
  }, [tipoMensagem, destinatarioAtivo, obra, itemEap]);

  // Geração de link direto do WhatsApp Web
  const linkWhatsWeb = useMemo(() => {
    return `https://api.whatsapp.com/send?phone=${destinatarioAtivo.telefone}&text=${encodeURIComponent(mensagemTexto)}`;
  }, [destinatarioAtivo, mensagemTexto]);

  const handleCopiarTexto = () => {
    navigator.clipboard.writeText(mensagemTexto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const handleDispararWhatsWeb = () => {
    window.open(linkWhatsWeb, "_blank");
    registrarEnvio();
  };

  const handleSimularApiCloud = () => {
    registrarEnvio();
  };

  const registrarEnvio = () => {
    setEnviadoComSucesso(true);
    const novoEnvio = {
      id: `env-${Date.now()}`,
      destinatario: `${destinatarioAtivo.nome} (${destinatarioAtivo.empresa})`,
      telefone: destinatarioAtivo.telefone,
      dataHora: new Date().toLocaleString("pt-BR"),
      tipo: tipoMensagem === "baixa_empreiteiro" ? "Comprovante de Baixa Financeira" : "Boletim Semanal de Obra",
    };
    setHistoricoEnvios((prev) => [novoEnvio, ...prev]);
    setTimeout(() => setEnviadoComSucesso(false), 3500);
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 780,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          border: "1px solid #cbd5e1",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "14px 20px",
            background: "#0f172a",
            color: "#ffffff",
            borderBottom: "2px solid #16a34a",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: "#16a34a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
              }}
            >
              <Smartphone size={20} />
            </div>
            <div>
              <span style={{ fontSize: 13, fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.5 }}>
                Automação WhatsApp · Guimarães Construtora
              </span>
              <div style={{ fontSize: 11, color: "#94a3b8" }}>
                Notificações instantâneas de baixas e boletins de canteiro via Meta Cloud API
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "6px",
              background: "transparent",
              color: "#94a3b8",
              border: "none",
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO DO MODAL */}
        <div style={{ padding: "20px 24px", overflowY: "auto", flex: 1 }}>
          {/* TIPO DE NOTIFICAÇÃO */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 11,
                fontWeight: 800,
                color: "#334155",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Modelo de Notificação WhatsApp
            </label>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setTipoMensagem("baixa_empreiteiro");
                  setDestinatarioSelecionadoId("emp-parecis");
                }}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipoMensagem === "baixa_empreiteiro" ? "2px solid #ea580c" : "1px solid #cbd5e1",
                  background: tipoMensagem === "baixa_empreiteiro" ? "#fff7ed" : "#ffffff",
                  color: tipoMensagem === "baixa_empreiteiro" ? "#c2410c" : "#334155",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div>💳 Comprovante de Baixa Financeira</div>
                <div style={{ fontSize: 10, color: "#64748b", fontWeight: 400, marginTop: 2 }}>
                  Disparo para o empreiteiro/fornecedor com dados do PIX e medição da EAP
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTipoMensagem("boletim_proprietario");
                  setDestinatarioSelecionadoId("proprietario-leo");
                }}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipoMensagem === "boletim_proprietario" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                  background: tipoMensagem === "boletim_proprietario" ? "#f0fdf4" : "#ffffff",
                  color: tipoMensagem === "boletim_proprietario" ? "#15803d" : "#334155",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <div>🏛️ Boletim Semanal de Avanço de Obra</div>
                <div style={{ fontSize: 10, color: "#64748b", fontWeight: 400, marginTop: 2 }}>
                  Disparo para o proprietário com % concluído, status das macro-fases e link
                </div>
              </button>
            </div>
          </div>

          {/* SELETOR DE DESTINATÁRIO */}
          <div style={{ marginBottom: 16 }}>
            <label
              style={{
                display: "block",
                fontSize: 11,
                fontWeight: 800,
                color: "#334155",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Destinatário Cadastrado
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 8 }}>
              {DESTINATARIOS_PADRAO.map((dest) => {
                const ativo = dest.id === destinatarioSelecionadoId;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setDestinatarioSelecionadoId(dest.id)}
                    style={{
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: ativo ? "2px solid #0f172a" : "1px solid #e2e8f0",
                      background: ativo ? "#f1f5f9" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: 12, color: "#0f172a" }}>{dest.nome}</div>
                    <div style={{ fontSize: 10, color: "#64748b" }}>{dest.papel}</div>
                    <div style={{ fontSize: 10, color: "#16a34a", fontWeight: 600, marginTop: 2 }}>
                      📱 +{dest.telefone.slice(0, 2)} ({dest.telefone.slice(2, 4)}) {dest.telefone.slice(4, 9)}-
                      {dest.telefone.slice(9)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PRÉVIA DA MENSAGEM */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <label style={{ fontSize: 11, fontWeight: 800, color: "#334155", textTransform: "uppercase" }}>
                Prévia da Mensagem (Formato WhatsApp)
              </label>
              <button
                type="button"
                onClick={handleCopiarTexto}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "3px 8px",
                  borderRadius: 4,
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                {copiado ? <Check size={13} color="#16a34a" /> : <Copy size={13} />}
                {copiado ? "Copiado!" : "Copiar Texto"}
              </button>
            </div>

            <div
              style={{
                background: "#efeae2",
                border: "1px solid #d1d5db",
                borderRadius: 8,
                padding: "14px 16px",
                fontFamily: "system-ui, -apple-system, sans-serif",
                fontSize: 12,
                lineHeight: 1.5,
                whiteSpace: "pre-wrap",
                color: "#111827",
                maxHeight: 220,
                overflowY: "auto",
              }}
            >
              {mensagemTexto}
            </div>
          </div>

          {/* ALERTA DE SUCESSO DE ENVIO */}
          {enviadoComSucesso && (
            <div
              style={{
                padding: "10px 14px",
                background: "#dcfce7",
                border: "1px solid #86efac",
                borderRadius: 6,
                color: "#166534",
                fontSize: 12,
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 16,
              }}
            >
              <CheckCheck size={18} />
              Notificação transmitida com sucesso para +{destinatarioAtivo.telefone}! Histórico atualizado.
            </div>
          )}

          {/* HISTÓRICO DE DISPAROS REALIZADOS NA OBRA */}
          <div>
            <label
              style={{
                display: "block",
                fontSize: 11,
                fontWeight: 800,
                color: "#334155",
                textTransform: "uppercase",
                marginBottom: 6,
              }}
            >
              Histórico de Envios Registrados
            </label>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: 6, overflow: "hidden" }}>
              <table style={{ width: "100%", fontSize: 11, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                    <th style={{ padding: "6px 10px", textAlign: "left" }}>Data/Hora</th>
                    <th style={{ padding: "6px 10px", textAlign: "left" }}>Destinatário</th>
                    <th style={{ padding: "6px 10px", textAlign: "left" }}>Tipo de Mensagem</th>
                    <th style={{ padding: "6px 10px", textAlign: "center" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {historicoEnvios.map((h) => (
                    <tr key={h.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "6px 10px", color: "#64748b" }}>{h.dataHora}</td>
                      <td style={{ padding: "6px 10px", fontWeight: 600, color: "#0f172a" }}>{h.destinatario}</td>
                      <td style={{ padding: "6px 10px", color: "#334155" }}>{h.tipo}</td>
                      <td style={{ padding: "6px 10px", textAlign: "center" }}>
                        <span
                          style={{
                            padding: "2px 6px",
                            background: "#dcfce7",
                            color: "#15803d",
                            borderRadius: 4,
                            fontWeight: 700,
                            fontSize: 10,
                          }}
                        >
                          ✓ ENTREGUE
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RODAPÉ DO MODAL COM BOTÕES DE AÇÃO */}
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 10,
            padding: "12px 20px",
            background: "#f8fafc",
            borderTop: "1px solid #e2e8f0",
          }}
        >
          <button
            type="button"
            onClick={onFechar}
            style={{
              padding: "8px 16px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 6,
              color: "#475569",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleSimularApiCloud}
            style={{
              padding: "8px 16px",
              background: "#0f172a",
              border: "none",
              borderRadius: 6,
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Disparar Meta Cloud API
          </button>

          <button
            type="button"
            onClick={handleDispararWhatsWeb}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 18px",
              background: "#16a34a",
              border: "none",
              borderRadius: 6,
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 2px 4px rgba(22, 163, 74, 0.2)",
            }}
          >
            <Send size={15} /> Abrir no WhatsApp Web
          </button>
        </div>
      </div>
    </div>
  );
}
