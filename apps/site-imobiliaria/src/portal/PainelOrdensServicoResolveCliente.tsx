import { Edit, Eye, Paperclip, Plus, Trash2, Upload, Wrench, X } from "lucide-react";
import { useState } from "react";

interface Props {
  contratoRef: string;
}

export interface OrdemServicoItem {
  id: string;
  tipo: string;
  descricao: string;
  prestador: string;
  dataAgendada: string;
  situacao: string;
  valorCoberto: string;
  laudoUrl?: string;
  anexos?: string[];
}

export default function PainelOrdensServicoResolveCliente({ contratoRef }: Props) {
  const [modalNovaOs, setModalNovaOs] = useState(false);
  const [tipoServico, setTipoServico] = useState("hidraulica");
  const [descricao, setDescricao] = useState("");
  const [urgencia, setUrgencia] = useState("media");
  const [anexosNovaOs, setAnexosNovaOs] = useState<string[]>([]);
  const [osEditando, setOsEditando] = useState<any | null>(null);
  const [modalAnexoOs, setModalAnexoOs] = useState<any | null>(null);
  const [novoAnexoNome, setNovoAnexoNome] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [msgSucesso, setMsgSucesso] = useState("");

  const [ordens, setOrdens] = useState<OrdemServicoItem[]>([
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
        anexos: anexosNovaOs.length > 0 ? [...anexosNovaOs] : ["foto_evidencia_solicitacao.jpg"],
        valorCoberto: "Sob avaliação do contrato",
      };
      setOrdens([nova, ...ordens]);
      setEnviando(false);
      setAnexosNovaOs([]);
      setModalNovaOs(false);
      setDescricao("");
      setMsgSucesso("Ordem de Serviço solicitada com sucesso! Nossa equipe entrará em contato em até 4 horas úteis.");
      setTimeout(() => setMsgSucesso(""), 6000);
    }, 600);
  };

  const handleSalvarEdicao = () => {
    if (!osEditando) return;
    setOrdens((prev) =>
      prev.map((item) =>
        item.id === osEditando.id ? { ...item, descricao: osEditando.descricao, tipo: osEditando.tipo } : item,
      ),
    );
    setOsEditando(null);
    setMsgSucesso("Solicitação de O.S. atualizada com sucesso!");
    setTimeout(() => setMsgSucesso(""), 4000);
  };

  const handleCancelarOs = (id: string) => {
    if (!window.confirm("Deseja realmente cancelar esta solicitação de manutenção?")) return;
    setOrdens((prev) => prev.filter((o) => o.id !== id));
    setMsgSucesso("Ordem de serviço cancelada.");
    setTimeout(() => setMsgSucesso(""), 4000);
  };

  const handleAdicionarAnexoNaOs = () => {
    if (!modalAnexoOs || !novoAnexoNome) return;
    setOrdens((prev) =>
      prev.map((item) => {
        if (item.id !== modalAnexoOs.id) return item;
        const at = item.anexos || [];
        return { ...item, anexos: [...at, novoAnexoNome] };
      }),
    );
    setModalAnexoOs(null);
    setNovoAnexoNome("");
    setMsgSucesso("Foto/evidência anexada com sucesso à sua Ordem de Serviço!");
    setTimeout(() => setMsgSucesso(""), 4000);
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

              {os.anexos && os.anexos.length > 0 && (
                <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b" }}>Fotos & Anexos:</span>
                  {os.anexos.map((anx: string, i: number) => (
                    <span
                      key={i}
                      style={{
                        fontSize: 11,
                        background: "#f1f5f9",
                        color: "#334155",
                        padding: "2px 8px",
                        borderRadius: 4,
                        border: "1px solid #e2e8f0",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Paperclip size={10} /> {anx}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{ textAlign: "right", display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end" }}
            >
              <span style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, display: "block" }}>
                {os.valorCoberto}
              </span>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  title="Anexar mais fotos ou comprovantes"
                  onClick={() => {
                    setModalAnexoOs(os);
                    setNovoAnexoNome("");
                  }}
                  style={{
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    padding: "5px 10px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Paperclip size={13} /> + Fotos / Anexos ({os.anexos?.length || 0})
                </button>
                {os.situacao !== "concluida" && (
                  <>
                    <button
                      type="button"
                      title="Editar detalhes do chamado"
                      onClick={() => setOsEditando(os)}
                      style={{
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        color: "#0f172a",
                        padding: "5px 10px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Edit size={13} /> Editar
                    </button>
                    <button
                      type="button"
                      title="Cancelar solicitação"
                      onClick={() => handleCancelarOs(os.id)}
                      style={{
                        border: "1px solid #fecaca",
                        background: "#fff1f2",
                        color: "#dc2626",
                        padding: "5px 10px",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </>
                )}
              </div>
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

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Fotos ou Vídeos do Problema (Opcional):
              </label>
              <input
                type="file"
                multiple
                accept="image/*,video/*,.pdf"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) {
                    const nomes = Array.from(files).map((f) => f.name);
                    setAnexosNovaOs(nomes);
                  }
                }}
                style={{ fontSize: 12 }}
              />
              {anexosNovaOs.length > 0 && (
                <div style={{ marginTop: 6, fontSize: 11, color: "#ea580c", fontWeight: 700 }}>
                  {anexosNovaOs.length} arquivo(s) selecionado(s): {anexosNovaOs.join(", ")}
                </div>
              )}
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

      {/* MODAL: EDITAR O.S. */}
      {osEditando && (
        <div
          style={{
            position: "fixed",
            inset: 0,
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
              maxWidth: 500,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Editar O.S. ({osEditando.id})
              </h3>
              <button
                type="button"
                onClick={() => setOsEditando(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Especialidade / Título:
                </label>
                <input
                  type="text"
                  value={osEditando.tipo}
                  onChange={(e) => setOsEditando({ ...osEditando, tipo: e.target.value })}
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
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Descrição do Problema:
                </label>
                <textarea
                  rows={4}
                  value={osEditando.descricao}
                  onChange={(e) => setOsEditando({ ...osEditando, descricao: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "10px",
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
                  onClick={() => setOsEditando(null)}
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
                  onClick={handleSalvarEdicao}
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
                  Salvar Alterações
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ANEXAR MAIS FOTOS NA O.S. */}
      {modalAnexoOs && (
        <div
          style={{
            position: "fixed",
            inset: 0,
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
              maxWidth: 440,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Anexar Fotos / Documentos na O.S.
              </h3>
              <button
                type="button"
                onClick={() => setModalAnexoOs(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "#64748b" }}>
              O.S. {modalAnexoOs.id} · {modalAnexoOs.tipo}
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Selecione o arquivo ou foto:
                </label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setNovoAnexoNome(f.name);
                  }}
                  style={{ fontSize: 12 }}
                />
              </div>
              {novoAnexoNome && (
                <div style={{ fontSize: 12, color: "#059669", fontWeight: 700 }}>
                  ✓ Arquivo pronto para envio: {novoAnexoNome}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalAnexoOs(null)}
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
                  disabled={!novoAnexoNome}
                  onClick={handleAdicionarAnexoNaOs}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Enviar Anexo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
