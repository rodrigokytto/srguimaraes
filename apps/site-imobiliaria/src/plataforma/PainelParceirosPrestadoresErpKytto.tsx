import { CheckCircle2, HardHat, MessageCircle, Plus, Search, Truck, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import ModalCadastroParceiroPrestador from "../components/ModalCadastroParceiroPrestador";
import {
  atualizarStatusParceiro,
  carregarParceirosPrestadores,
  type ParceiroPrestador,
} from "../lib/parceirosPrestadoresStorage";
import { normalizarTelefoneWhats } from "../lib/whatsappResolve";

interface PainelParceirosPrestadoresErpKyttoProps {
  exibirToast?: (msg: string) => void;
}

export default function PainelParceirosPrestadoresErpKytto({ exibirToast }: PainelParceirosPrestadoresErpKyttoProps) {
  const [parceiros, setParceiros] = useState<ParceiroPrestador[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<string>("todos");
  const [filtroEspecialidade, _setFiltroEspecialidade] = useState<string>("todas");
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [_parceiroDetalhe, _setParceiroDetalhe] = useState<ParceiroPrestador | null>(null);

  const recarregar = () => {
    setParceiros(carregarParceirosPrestadores());
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial
  useEffect(() => {
    recarregar();
  }, []);

  const filtrar = () => {
    return parceiros.filter((p) => {
      const matchBusca =
        !busca.trim() ||
        p.nomeCompleto.toLowerCase().includes(busca.toLowerCase()) ||
        p.cpfCnpj.includes(busca) ||
        p.whatsapp.includes(busca) ||
        p.protocolo.toLowerCase().includes(busca.toLowerCase()) ||
        p.especialidades.some((e) => e.toLowerCase().includes(busca.toLowerCase()));

      const matchStatus = filtroStatus === "todos" || p.status === filtroStatus;
      const matchEsp = filtroEspecialidade === "todas" || p.especialidades.includes(filtroEspecialidade);

      return matchBusca && matchStatus && matchEsp;
    });
  };

  const listaFiltrada = filtrar();

  const handleHomologar = (id: string, nome: string) => {
    const atualizado = atualizarStatusParceiro(
      id,
      "homologado_ativo",
      "Homologação técnica aprovada pela coordenação do Grupo Casa Nova.",
    );
    if (atualizado) {
      if (exibirToast) exibirToast(`Parceiro ${nome} homologado com sucesso!`);
      recarregar();
    }
  };

  const handleBloquear = (id: string, nome: string) => {
    const atualizado = atualizarStatusParceiro(id, "bloqueado", "Bloqueio preventivo pelo painel de governança.");
    if (atualizado) {
      if (exibirToast) exibirToast(`Parceiro ${nome} inativado.`);
      recarregar();
    }
  };

  const totalAtivos = parceiros.filter((p) => p.status === "homologado_ativo").length;
  const totalPendentes = parceiros.filter((p) => p.status === "pendente_homologacao").length;
  const totalChamados = parceiros.reduce((acc, p) => acc + (p.totalAtendimentos || 0), 0);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* CABEÇALHO DO PAINEL */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          padding: "24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "#e0f2fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HardHat size={22} color="#0284c7" />
            </div>
            <div>
              <h2 style={{ fontSize: "20px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Gestão e Homologação de Parceiros & Prestadores Credenciados
              </h2>
              <p style={{ margin: "3px 0 0", color: "#64748b", fontSize: "13px" }}>
                Rede de profissionais autônomos, MEIs e empreiteiras parceiras da Resolve Casa Nova em Tangará da Serra
                (MT)
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setModalNovoAberto(true)}
          style={{
            background: "#091e3a",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            padding: "10px 18px",
            fontWeight: 700,
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(9,30,58,0.25)",
          }}
        >
          <Plus size={16} />
          Cadastrar Novo Parceiro
        </button>
      </div>

      {/* CARDS DE INDICADORES / MÉTRICAS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>TOTAL DE PRESTADORES</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>{parceiros.length}</div>
          <div style={{ fontSize: "11px", color: "#0284c7" }}>Base geral cadastrada</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>HOMOLOGADOS ATIVOS</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>{totalAtivos}</div>
          <div style={{ fontSize: "11px", color: "#16a34a" }}>Aptos para escala presencial</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>PENDENTES DE ANÁLISE</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#f59e0b", margin: "4px 0" }}>{totalPendentes}</div>
          <div style={{ fontSize: "11px", color: "#d97706" }}>Aguardando validação da equipe</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>CHAMADOS EXECUTADOS</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0284c7", margin: "4px 0" }}>{totalChamados}</div>
          <div style={{ fontSize: "11px", color: "#0284c7" }}>Repasses semanais pontuais</div>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          padding: "16px 20px",
          borderRadius: "10px",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, WhatsApp, CPF/CNPJ, protocolo ou especialidade..."
            style={{
              width: "100%",
              padding: "9px 12px 9px 36px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
            }}
          />
        </div>

        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>Status:</span>
          {[
            { id: "todos", label: "Todos" },
            { id: "homologado_ativo", label: "Homologados" },
            { id: "pendente_homologacao", label: "Pendentes" },
            { id: "bloqueado", label: "Bloqueados" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setFiltroStatus(s.id)}
              style={{
                padding: "6px 12px",
                borderRadius: "6px",
                border: `1px solid ${filtroStatus === s.id ? "#0284c7" : "#cbd5e1"}`,
                background: filtroStatus === s.id ? "#0284c7" : "#ffffff",
                color: filtroStatus === s.id ? "#ffffff" : "#475569",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* TABELA DE PARCEIROS */}
      <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569", fontWeight: 800 }}>
              <th style={{ padding: "14px 18px" }}>Prestador / Razão Social</th>
              <th style={{ padding: "14px 18px" }}>Contato / WhatsApp</th>
              <th style={{ padding: "14px 18px" }}>Especialidades</th>
              <th style={{ padding: "14px 18px" }}>Recursos / Mobilidade</th>
              <th style={{ padding: "14px 18px" }}>Status</th>
              <th style={{ padding: "14px 18px", textAlign: "right" }}>Ações Operacionais</th>
            </tr>
          </thead>
          <tbody>
            {listaFiltrada.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
                  Nenhum parceiro prestador encontrado para os filtros selecionados.
                </td>
              </tr>
            ) : (
              listaFiltrada.map((p) => {
                const telLimpo = normalizarTelefoneWhats(p.whatsapp);
                return (
                  <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    {/* NOME / RAZÃO */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>{p.nomeCompleto}</div>
                      {p.razaoSocial && <div style={{ fontSize: "11px", color: "#64748b" }}>{p.razaoSocial}</div>}
                      <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: 2 }}>
                        {p.tipoPessoa.toUpperCase()} · Doc: {p.cpfCnpj} · Proto: {p.protocolo}
                      </div>
                    </td>

                    {/* CONTATO */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 700, color: "#334155" }}>{p.whatsapp}</span>
                      </div>
                      <a
                        href={`https://wa.me/${telLimpo}?text=${encodeURIComponent(
                          `Olá, ${p.nomeCompleto}! Aqui é da coordenação técnica da Resolve Casa Nova em Tangará da Serra.`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: "11px",
                          color: "#16a34a",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          marginTop: 3,
                        }}
                      >
                        <MessageCircle size={12} />
                        Conversar no WhatsApp
                      </a>
                    </td>

                    {/* ESPECIALIDADES */}
                    <td style={{ padding: "14px 18px", maxWidth: "260px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                        {p.especialidades.map((e) => (
                          <span
                            key={e}
                            style={{
                              fontSize: "11px",
                              background: "#f1f5f9",
                              color: "#334155",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              fontWeight: 600,
                            }}
                          >
                            {e}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* RECURSOS */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontSize: "12px", color: "#334155" }}>
                        <Truck size={13} style={{ display: "inline", marginRight: 4 }} />
                        Veículo: <strong>{p.tipoVeiculo.toUpperCase()}</strong>
                      </div>
                      <div style={{ fontSize: "12px", color: "#334155", marginTop: 2 }}>
                        <Wrench size={13} style={{ display: "inline", marginRight: 4 }} />
                        Ferramentas: <strong>{p.possuiFerramentas.toUpperCase()}</strong>
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: 2 }}>
                        Experiência: {p.anosExperiencia} anos | Pix: {p.chavePix}
                      </div>
                    </td>

                    {/* STATUS */}
                    <td style={{ padding: "14px 18px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 800,
                          background:
                            p.status === "homologado_ativo"
                              ? "#dcfce7"
                              : p.status === "pendente_homologacao"
                                ? "#fef3c7"
                                : p.status === "bloqueado"
                                  ? "#fee2e2"
                                  : "#e0f2fe",
                          color:
                            p.status === "homologado_ativo"
                              ? "#15803d"
                              : p.status === "pendente_homologacao"
                                ? "#b45309"
                                : p.status === "bloqueado"
                                  ? "#b91c1c"
                                  : "#0369a1",
                        }}
                      >
                        {p.status === "homologado_ativo"
                          ? "Homologado Ativo"
                          : p.status === "pendente_homologacao"
                            ? "Pendente Análise"
                            : p.status === "bloqueado"
                              ? "Bloqueado"
                              : "Em Análise"}
                      </span>
                    </td>

                    {/* AÇÕES */}
                    <td style={{ padding: "14px 18px", textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px", flexWrap: "wrap" }}>
                        {p.status !== "homologado_ativo" && (
                          <button
                            type="button"
                            onClick={() => handleHomologar(p.id, p.nomeCompleto)}
                            style={{
                              background: "#16a34a",
                              color: "#ffffff",
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <CheckCircle2 size={13} />
                            Homologar
                          </button>
                        )}

                        {p.status === "homologado_ativo" && (
                          <button
                            type="button"
                            onClick={() => handleBloquear(p.id, p.nomeCompleto)}
                            style={{
                              background: "#f1f5f9",
                              color: "#64748b",
                              border: "1px solid #cbd5e1",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Inativar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL DE NOVO CADASTRO */}
      <ModalCadastroParceiroPrestador
        aberto={modalNovoAberto}
        aoFechar={() => setModalNovoAberto(false)}
        aoSucesso={(novo) => {
          if (exibirToast) exibirToast(`Parceiro ${novo.nomeCompleto} cadastrado com sucesso!`);
          recarregar();
        }}
      />
    </div>
  );
}
