import { Plus, Wrench, X } from "lucide-react";
import { useState } from "react";

interface Props {
  contratoRef: string;
}

export default function PainelOrdensServicoResolveCliente({ contratoRef }: Props) {
  const [modalNovaOs, setModalNovaOs] = useState(false);
  const [tipoServico, setTipoServico] = useState("hidraulica");
  const [descricao, setDescricao] = useState("");
  const [urgencia, setUrgencia] = useState("media");
  const [enviando, setEnviando] = useState(false);
  const [msgSucesso, setMsgSucesso] = useState("");

  const [ordens, setOrdens] = useState([
    {
      id: "OS-RESOLVE-2026-0812",
      tipo: "Manutenção Preventiva Hidráulica",
      descricao: "Revisão de registros gerais e válvula de descarga Hydra no banheiro social.",
      prestador: "Marcos Antônio (Encanador Certificado Resolve 360)",
      dataAgendada: "22/11/2026 às 14:00",
      situacao: "agendada",
      valorCoberto: "100% Coberto pelo Seguro Fiança / Locação",
    },
    {
      id: "OS-RESOLVE-2026-0144",
      tipo: "Vistoria Inicial de Entrada",
      descricao: "Laudo completo com 142 fotos em alta resolução e conferência de pintura e pisos.",
      prestador: "Vistoriador Lucas Silva (CRECI 9912)",
      dataAgendada: "02/01/2026",
      situacao: "concluida",
      laudoUrl: "#",
      valorCoberto: "Taxa de Contrato Homologada",
    },
  ]);

  const handleCriarOs = () => {
    setEnviando(true);
    setTimeout(() => {
      const nova = {
        id: `OS-RESOLVE-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        tipo:
          tipoServico === "hidraulica"
            ? "Reparo Hidráulico"
            : tipoServico === "eletrica"
              ? "Reparo Elétrico"
              : "Pintura / Alvenaria",
        descricao,
        prestador: "Equipe de Manutenção Rápida Resolve 360",
        dataAgendada: "Em agendamento com nossa central",
        situacao: "aberta",
        valorCoberto: "Sob avaliação do contrato",
      };
      setOrdens([nova, ...ordens]);
      setEnviando(false);
      setModalNovaOs(false);
      setDescricao("");
      setMsgSucesso("Ordem de Serviço solicitada com sucesso! Nossa equipe entrará em contato em até 4 horas úteis.");
      setTimeout(() => setMsgSucesso(""), 6000);
    }, 600);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      {/* HEADER */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 6,
              fontSize: 11,
              fontWeight: 800,
              background: "#ffedd5",
              color: "#c2410c",
              textTransform: "uppercase",
              marginBottom: 8,
            }}
          >
            <Wrench size={14} /> Resolve Casa Nova 360 · Reparos & Vistorias
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            Ordens de Serviço, Reparos e Vistorias
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Acompanhe manutenções agendadas para o seu imóvel ou solicite novos reparos rápidos com profissionais
            credenciados.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalNovaOs(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "9px 18px",
            borderRadius: 8,
            border: "none",
            background: "#ea580c",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(234,88,12,0.25)",
          }}
        >
          <Plus size={16} /> Solicitar Reparo / O.S.
        </button>
      </div>

      {msgSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: 8,
            padding: 12,
            color: "#065f46",
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {msgSucesso}
        </div>
      )}

      {/* LISTAGEM DE ORDENS DE SERVIÇO */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {ordens.map((os) => (
          <div
            key={os.id}
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                <span
                  style={{
                    fontSize: 11,
                    background: "#f1f5f9",
                    padding: "2px 8px",
                    borderRadius: 4,
                    fontWeight: 800,
                    color: "#334155",
                  }}
                >
                  {os.id}
                </span>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 4,
                    background:
                      os.situacao === "concluida" ? "#dcfce7" : os.situacao === "agendada" ? "#e0f2fe" : "#fef3c7",
                    color: os.situacao === "concluida" ? "#166534" : os.situacao === "agendada" ? "#0369a1" : "#92400e",
                  }}
                >
                  {os.situacao === "concluida"
                    ? "✓ Concluída"
                    : os.situacao === "agendada"
                      ? "📅 Agendada"
                      : "⏳ Em Análise"}
                </span>
              </div>

              <h4 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{os.tipo}</h4>
              <p style={{ margin: "0 0 10px", fontSize: 13, color: "#475569" }}>{os.descricao}</p>

              <div style={{ fontSize: 12, color: "#64748b", display: "flex", gap: 14, flexWrap: "wrap" }}>
                <div>
                  <strong>Prestador:</strong> {os.prestador}
                </div>
                <div>
                  <strong>Data:</strong> {os.dataAgendada}
                </div>
              </div>
            </div>

            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, display: "block" }}>
                {os.valorCoberto}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* MODAL: SOLICITAR REPARO */}
      {modalNovaOs && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Wrench size={20} color="#ea580c" />
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                  Solicitar Manutenção Resolve 360
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaOs(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Especialidade do Reparo:
              </label>
              <select
                value={tipoServico}
                onChange={(e) => setTipoServico(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
              >
                <option value="hidraulica">Hidráulica (Vazamento, Torneiras, Descarga)</option>
                <option value="eletrica">Elétrica (Disjuntores, Tomadas, Fiação, Lâmpadas)</option>
                <option value="fechaduras">Chaveiro e Fechaduras</option>
                <option value="alvenaria">Infiltração ou Trincas</option>
                <option value="vistoria">Solicitar Nova Vistoria</option>
              </select>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Descreva detalhadamente o problema:
              </label>
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                rows={4}
                placeholder="Ex: Torneira da cozinha está com vazamento persistente na base..."
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Grau de Urgência:
              </label>
              <select
                value={urgencia}
                onChange={(e) => setUrgencia(e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
              >
                <option value="baixa">Baixa (Pode ser agendado nos próximos dias)</option>
                <option value="media">Média (Atendimento em até 48 horas)</option>
                <option value="urgente">Urgente (Emergência imediata - vazamento intenso)</option>
              </select>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalNovaOs(false)}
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
                type="button"
                onClick={handleCriarOs}
                disabled={!descricao || enviando}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: "#ea580c",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {enviando ? "Registrando..." : "Confirmar Solicitação"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
