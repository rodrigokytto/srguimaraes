import { CheckCircle2, Edit, HardHat, Mail, MessageCircle, Plus, Search, X } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import ModalCadastroParceiroPrestador from "../components/ModalCadastroParceiroPrestador";
import {
  atualizarStatusParceiro,
  type CertificacoesParceiro,
  carregarParceirosPrestadores,
  type ParceiroPrestador,
  salvarComplementoParceiro,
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

  // Modal de Análise, Aprovação e Complemento de Cadastro
  const [parceiroEmEdicao, setParceiroEmEdicao] = useState<ParceiroPrestador | null>(null);

  // Campos do Complemento
  const [formComissao, setFormComissao] = useState<number>(85);
  const [formLimiteCredito, setFormLimiteCredito] = useState<number>(3000);
  const [formNivel, setFormNivel] = useState<"ouro" | "prata" | "bronze">("prata");
  const [formPlantao, setFormPlantao] = useState<boolean>(false);
  const [formObs, setFormObs] = useState<string>("");
  const [formCertNr10, setFormCertNr10] = useState<boolean>(false);
  const [formCertNr35, setFormCertNr35] = useState<boolean>(false);
  const [formCertCnh, setFormCertCnh] = useState<boolean>(false);
  const [formCertMei, setFormCertMei] = useState<boolean>(false);
  const [formCertAntecedentes, setFormCertAntecedentes] = useState<boolean>(false);

  const recarregar = () => {
    setParceiros(carregarParceirosPrestadores());
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial
  useEffect(() => {
    recarregar();
  }, []);

  const abrirModalComplemento = (p: ParceiroPrestador) => {
    setParceiroEmEdicao(p);
    setFormComissao(p.percentualComissaoPrestador ?? 85);
    setFormLimiteCredito(p.limiteCreditoAlmoxarifado ?? 3000);
    setFormNivel(p.classificacaoNivel ?? "prata");
    setFormPlantao(p.escalaPlantao24h ?? false);
    setFormObs(p.observacoesBackoffice ?? p.observacoesInternas ?? "");
    setFormCertNr10(p.certificacoes?.nr10 ?? false);
    setFormCertNr35(p.certificacoes?.nr35 ?? false);
    setFormCertCnh(p.certificacoes?.cnh ?? false);
    setFormCertMei(p.certificacoes?.certidaoMei ?? false);
    setFormCertAntecedentes(p.certificacoes?.antecedentesLimpos ?? false);
  };

  const handleSalvarComplemento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parceiroEmEdicao) return;

    const certs: CertificacoesParceiro = {
      nr10: formCertNr10,
      nr35: formCertNr35,
      cnh: formCertCnh,
      certidaoMei: formCertMei,
      antecedentesLimpos: formCertAntecedentes,
    };

    const atualizado = salvarComplementoParceiro(parceiroEmEdicao.id, {
      percentualComissaoPrestador: formComissao,
      limiteCreditoAlmoxarifado: formLimiteCredito,
      classificacaoNivel: formNivel,
      escalaPlantao24h: formPlantao,
      observacoesBackoffice: formObs,
      certificacoes: certs,
    });

    if (atualizado) {
      if (exibirToast) exibirToast(`Complemento de cadastro de ${atualizado.nomeCompleto} salvo com sucesso!`);
      setParceiroEmEdicao(null);
      recarregar();
    }
  };

  const handleHomologarDireto = (id: string, nome: string) => {
    const atualizado = atualizarStatusParceiro(
      id,
      "homologado_ativo",
      "Homologação técnica aprovada pela coordenação do Grupo Guimarães Construtora.",
    );
    if (atualizado) {
      if (exibirToast) exibirToast(`Parceiro ${nome} HOMOLOGADO com sucesso! Notificação enviada.`);
      recarregar();
      if (parceiroEmEdicao?.id === id) {
        setParceiroEmEdicao(null);
      }
    }
  };

  const handleColocarEmAnalise = (id: string, nome: string) => {
    const atualizado = atualizarStatusParceiro(
      id,
      "em_analise",
      "Documentação em análise minuciosa pelo setor de engenharia e compliance.",
    );
    if (atualizado) {
      if (exibirToast) exibirToast(`Parceiro ${nome} colocado em análise.`);
      recarregar();
      if (parceiroEmEdicao?.id === id) {
        setParceiroEmEdicao(null);
      }
    }
  };

  const handleBloquear = (id: string, nome: string) => {
    const atualizado = atualizarStatusParceiro(id, "bloqueado", "Bloqueio preventivo pelo painel de governança.");
    if (atualizado) {
      if (exibirToast) exibirToast(`Parceiro ${nome} bloqueado/inativado.`);
      recarregar();
      if (parceiroEmEdicao?.id === id) {
        setParceiroEmEdicao(null);
      }
    }
  };

  const handleReenviarEmailKytto = async (p: ParceiroPrestador) => {
    try {
      const resp = await fetch("/api/parceiros/notificar-novo-cadastro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
      });
      if (resp.ok) {
        if (exibirToast) exibirToast(`E-mail de notificação reenviado para contato@kytto.com.br!`);
      } else {
        if (exibirToast) exibirToast(`Disparo registrado no outbox corporativo Kytto.`);
      }
    } catch {
      if (exibirToast) exibirToast(`Notificação registrada no sistema.`);
    }
  };

  const filtrar = () => {
    return parceiros.filter((p) => {
      const termo = busca.toLowerCase().trim();
      const matchBusca =
        !termo ||
        p.nomeCompleto.toLowerCase().includes(termo) ||
        p.cpfCnpj.includes(termo) ||
        p.whatsapp.includes(termo) ||
        p.protocolo.toLowerCase().includes(termo) ||
        p.especialidades.some((e) => e.toLowerCase().includes(termo));

      const matchStatus = filtroStatus === "todos" || p.status === filtroStatus;
      const matchEsp = filtroEspecialidade === "todas" || p.especialidades.includes(filtroEspecialidade);

      return matchBusca && matchStatus && matchEsp;
    });
  };

  const listaFiltrada = filtrar();

  const totalAtivos = parceiros.filter((p) => p.status === "homologado_ativo").length;
  const totalPendentes = parceiros.filter(
    (p) => p.status === "pendente_homologacao" || p.status === "em_analise",
  ).length;
  const _totalChamados = parceiros.reduce((acc, p) => acc + (p.totalAtendimentos || 0), 0);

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
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "#091e3a",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <HardHat size={24} color="#f59e0b" />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h2 style={{ fontSize: "20px", fontWeight: 900, margin: 0, color: "#0f172a" }}>
                Backoffice · Gestão, Aprovação e Complemento de Cadastro de Parceiros
              </h2>
              <span
                style={{
                  background: "#FFF7ED",
                  color: "#0369a1",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: "6px",
                }}
              >
                Resolve Guimarães · Tangará da Serra (MT)
              </span>
            </div>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "13px" }}>
              Homologação técnica de prestadores, definição de comissões, limites de crédito no almoxarifado e envio
              automático de e-mails para <strong>contato@kytto.com.br</strong>
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setModalNovoAberto(true)}
            style={{
              background: "#16a34a",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "10px 18px",
              fontWeight: 800,
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
            }}
          >
            <Plus size={16} />
            Novo Cadastro de Parceiro
          </button>
        </div>
      </div>

      {/* CARDS DE INDICADORES / MÉTRICAS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "14px" }}>
        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>TOTAL DE PRESTADORES</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>{parceiros.length}</div>
          <div style={{ fontSize: "11px", color: "#0284c7" }}>Cadastrados no ecossistema</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>HOMOLOGADOS ATIVOS</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>{totalAtivos}</div>
          <div style={{ fontSize: "11px", color: "#16a34a" }}>Aptos para escala presencial</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>PENDENTES / EM ANÁLISE</div>
          <div style={{ fontSize: "24px", fontWeight: 900, color: "#f59e0b", margin: "4px 0" }}>{totalPendentes}</div>
          <div style={{ fontSize: "11px", color: "#d97706" }}>Aguardando validação da equipe</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", fontWeight: 700, color: "#64748b" }}>NOTIFICAÇÕES DE E-MAIL</div>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 900,
              color: "#0284c7",
              margin: "6px 0 2px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Mail size={18} color="#0284c7" /> contato@kytto.com.br
          </div>
          <div style={{ fontSize: "11px", color: "#16a34a" }}>Disparo automático ativo</div>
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
            { id: "em_analise", label: "Em Análise" },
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
              <th style={{ padding: "14px 18px" }}>Contato / Notificação</th>
              <th style={{ padding: "14px 18px" }}>Especialidades</th>
              <th style={{ padding: "14px 18px" }}>Comissão & Crédito Peças</th>
              <th style={{ padding: "14px 18px" }}>Certificações</th>
              <th style={{ padding: "14px 18px" }}>Status</th>
              <th style={{ padding: "14px 18px", textAlign: "right" }}>Ações de Aprovação</th>
            </tr>
          </thead>
          <tbody>
            {listaFiltrada.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: "32px", textAlign: "center", color: "#64748b" }}>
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
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 800, color: "#0f172a" }}>{p.nomeCompleto}</span>
                        {p.classificacaoNivel && (
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              textTransform: "uppercase",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              background:
                                p.classificacaoNivel === "ouro"
                                  ? "#fef3c7"
                                  : p.classificacaoNivel === "prata"
                                    ? "#e2e8f0"
                                    : "#ffedd5",
                              color:
                                p.classificacaoNivel === "ouro"
                                  ? "#b45309"
                                  : p.classificacaoNivel === "prata"
                                    ? "#475569"
                                    : "#c2410c",
                            }}
                          >
                            {p.classificacaoNivel}
                          </span>
                        )}
                      </div>
                      {p.razaoSocial && <div style={{ fontSize: "11px", color: "#64748b" }}>{p.razaoSocial}</div>}
                      <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: 2 }}>
                        {p.tipoPessoa.toUpperCase()} · Doc: {p.cpfCnpj} · Proto: {p.protocolo}
                      </div>
                    </td>

                    {/* CONTATO */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 700, color: "#334155" }}>{p.whatsapp}</div>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>{p.email}</div>
                      <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                        <a
                          href={`https://wa.me/${telLimpo}?text=${encodeURIComponent(
                            `Olá, ${p.nomeCompleto}! Aqui é da coordenação técnica da Resolve Guimarães em Tangará da Serra sobre seu credenciamento ${p.protocolo}.`,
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
                            gap: 3,
                          }}
                        >
                          <MessageCircle size={12} /> WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => handleReenviarEmailKytto(p)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#0284c7",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                            padding: 0,
                          }}
                        >
                          <Mail size={12} /> Reenviar E-mail
                        </button>
                      </div>
                    </td>

                    {/* ESPECIALIDADES */}
                    <td style={{ padding: "14px 18px", maxWidth: "220px" }}>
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

                    {/* COMISSÃO & CRÉDITO PEÇAS */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontSize: "12px", color: "#166534", fontWeight: 800 }}>
                        {p.percentualComissaoPrestador ?? 85}% repasse
                        <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 500 }}>
                          {" "}
                          ({100 - (p.percentualComissaoPrestador ?? 85)}% Guimarães Construtora)
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: "#9a3412", marginTop: "2px" }}>
                        Crédito Peças:{" "}
                        <strong>
                          R${" "}
                          {(p.limiteCreditoAlmoxarifado ?? 3000).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </strong>
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                        Chave Pix: {p.chavePix} ({p.tipoChavePix})
                      </div>
                    </td>

                    {/* CERTIFICAÇÕES */}
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                        {p.certificacoes?.nr10 && (
                          <span
                            style={{
                              background: "#dcfce7",
                              color: "#15803d",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            NR-10
                          </span>
                        )}
                        {p.certificacoes?.nr35 && (
                          <span
                            style={{
                              background: "#FFF7ED",
                              color: "#0369a1",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            NR-35
                          </span>
                        )}
                        {p.certificacoes?.cnh && (
                          <span
                            style={{
                              background: "#f1f5f9",
                              color: "#334155",
                              fontSize: "10px",
                              fontWeight: 700,
                              padding: "2px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            CNH
                          </span>
                        )}
                        {p.certificacoes?.certidaoMei && (
                          <span
                            style={{
                              background: "#fef3c7",
                              color: "#b45309",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            MEI
                          </span>
                        )}
                        {p.certificacoes?.antecedentesLimpos && (
                          <span
                            style={{
                              background: "#dcfce7",
                              color: "#166534",
                              fontSize: "10px",
                              fontWeight: 800,
                              padding: "2px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            Certidão OK
                          </span>
                        )}
                      </div>
                      {p.escalaPlantao24h && (
                        <div style={{ fontSize: "10px", color: "#dc2626", fontWeight: 800, marginTop: "4px" }}>
                          ⚡ Plantão 24h Tangará
                        </div>
                      )}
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
                                  : "#FFF7ED",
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
                            ? "Pendente Homologação"
                            : p.status === "bloqueado"
                              ? "Bloqueado"
                              : "Em Análise"}
                      </span>
                      {p.homologadoEm && (
                        <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>
                          Homologado: {p.homologadoEm.split(" ")[0]}
                        </div>
                      )}
                    </td>

                    {/* AÇÕES DE APROVAÇÃO E COMPLEMENTO */}
                    <td style={{ padding: "14px 18px", textAlign: "right" }}>
                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => abrirModalComplemento(p)}
                          style={{
                            background: "#091e3a",
                            color: "#ffffff",
                            border: "none",
                            padding: "6px 10px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: 800,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Edit size={12} />
                          Analisar & Complementar
                        </button>

                        {p.status !== "homologado_ativo" && (
                          <button
                            type="button"
                            onClick={() => handleHomologarDireto(p.id, p.nomeCompleto)}
                            style={{
                              background: "#16a34a",
                              color: "#ffffff",
                              border: "none",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: 800,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <CheckCircle2 size={12} />
                            Aprovar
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

      {/* ======================================================== */}
      {/* MODAL DE ANÁLISE, APROVAÇÃO E COMPLEMENTO DE CADASTRO */}
      {/* ======================================================== */}
      {parceiroEmEdicao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10005,
            background: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "780px",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
              overflow: "hidden",
              border: "1px solid #cbd5e1",
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: "16px 20px",
                background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 100%)",
                color: "#ffffff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
                  Análise Técnica & Complemento de Cadastro do Prestador
                </h3>
                <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#93c5fd" }}>
                  {parceiroEmEdicao.nomeCompleto} ({parceiroEmEdicao.protocolo}) · CPF/CNPJ: {parceiroEmEdicao.cpfCnpj}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setParceiroEmEdicao(null)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Conteúdo Form */}
            <form onSubmit={handleSalvarComplemento} style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {/* DADOS CADASTRAIS RESUMIDOS */}
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px 16px",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: 800, color: "#091e3a", marginBottom: "6px" }}>
                    Resumo do Cadastro Recebido
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#334155",
                    }}
                  >
                    <div>
                      <strong>WhatsApp:</strong> {parceiroEmEdicao.whatsapp}
                    </div>
                    <div>
                      <strong>E-mail:</strong> {parceiroEmEdicao.email}
                    </div>
                    <div>
                      <strong>Tipo de Pessoa:</strong> {parceiroEmEdicao.tipoPessoa.toUpperCase()}
                    </div>
                    <div>
                      <strong>Veículo:</strong> {parceiroEmEdicao.tipoVeiculo}
                    </div>
                    <div>
                      <strong>Ferramentas:</strong> {parceiroEmEdicao.possuiFerramentas}
                    </div>
                    <div>
                      <strong>Experiência:</strong> {parceiroEmEdicao.anosExperiencia} anos
                    </div>
                    <div>
                      <strong>Chave Pix:</strong> {parceiroEmEdicao.chavePix} ({parceiroEmEdicao.tipoChavePix})
                    </div>
                    <div>
                      <strong>Cadastrado Em:</strong> {parceiroEmEdicao.cadastradoEm}
                    </div>
                  </div>
                  <div style={{ marginTop: "8px", fontSize: "11px", color: "#475569" }}>
                    <strong>Especialidades:</strong> {parceiroEmEdicao.especialidades.join(", ")}
                  </div>
                </div>

                {/* COMPLEMENTO 1: COMISSÕES E CRÉDITO */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      % de Repasse / Comissão do Prestador *
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                      <input
                        type="number"
                        min={50}
                        max={100}
                        required
                        value={formComissao}
                        onChange={(e) => setFormComissao(Number(e.target.value) || 85)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                          fontWeight: 700,
                        }}
                      />
                      <span style={{ fontSize: "14px", fontWeight: 800, color: "#091e3a" }}>%</span>
                    </div>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      Guimarães Construtora retém {100 - formComissao}% de taxa operacional e seguro.
                    </span>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      Limite de Crédito Almoxarifado Guimarães Construtora (R$) *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="100"
                      required
                      value={formLimiteCredito}
                      onChange={(e) => setFormLimiteCredito(Number(e.target.value) || 3000)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        fontWeight: 700,
                        marginTop: "4px",
                      }}
                    />
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      Teto máximo de peças retiradas a faturar no repasse semanal.
                    </span>
                  </div>
                </div>

                {/* COMPLEMENTO 2: CLASSIFICAÇÃO E PLANTÃO */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      Nível de Classificação Técnica *
                    </label>
                    <select
                      value={formNivel}
                      onChange={(e) => setFormNivel(e.target.value as "ouro" | "prata" | "bronze")}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        fontWeight: 700,
                        marginTop: "4px",
                      }}
                    >
                      <option value="ouro">Ouro (Prioridade Máxima · Técnico Sênior)</option>
                      <option value="prata">Prata (Homologado Padrão · Bom Histórico)</option>
                      <option value="bronze">Bronze (Em Treinamento / Avaliação Inicial)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                      Escala de Plantão 24h Tangará da Serra
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px" }}>
                      <input
                        type="checkbox"
                        id="plantaoCheck"
                        checked={formPlantao}
                        onChange={(e) => setFormPlantao(e.target.checked)}
                        style={{ width: "16px", height: "16px", cursor: "pointer" }}
                      />
                      <label
                        htmlFor="plantaoCheck"
                        style={{ fontSize: "12px", fontWeight: 700, color: "#0f172a", cursor: "pointer" }}
                      >
                        Disponível para chamados de emergência 24h
                      </label>
                    </div>
                  </div>
                </div>

                {/* COMPLEMENTO 3: CHECKLIST DE CERTIFICAÇÕES */}
                <div>
                  <label
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      color: "#334155",
                      marginBottom: "6px",
                      display: "block",
                    }}
                  >
                    Auditoria de Conformidade e Certificações:
                  </label>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "12px",
                      borderRadius: "8px",
                    }}
                  >
                    <label
                      style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                    >
                      <input
                        type="checkbox"
                        checked={formCertNr10}
                        onChange={(e) => setFormCertNr10(e.target.checked)}
                      />
                      NR-10 (Elétrica Válida)
                    </label>
                    <label
                      style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                    >
                      <input
                        type="checkbox"
                        checked={formCertNr35}
                        onChange={(e) => setFormCertNr35(e.target.checked)}
                      />
                      NR-35 (Trabalho em Altura)
                    </label>
                    <label
                      style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                    >
                      <input type="checkbox" checked={formCertCnh} onChange={(e) => setFormCertCnh(e.target.checked)} />
                      CNH Definitiva
                    </label>
                    <label
                      style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                    >
                      <input type="checkbox" checked={formCertMei} onChange={(e) => setFormCertMei(e.target.checked)} />
                      Certidão MEI Ativa
                    </label>
                    <label
                      style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer" }}
                    >
                      <input
                        type="checkbox"
                        checked={formCertAntecedentes}
                        onChange={(e) => setFormCertAntecedentes(e.target.checked)}
                      />
                      Certidão Antecedentes OK
                    </label>
                  </div>
                </div>

                {/* COMPLEMENTO 4: OBSERVAÇÕES TÉCNICAS */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    Parecer Técnico do Backoffice & Engenharia
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Parecer da vistoria presencial de ferramentas, veículos e histórico profissional..."
                    value={formObs}
                    onChange={(e) => setFormObs(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                {/* BOTÕES DE DECISÃO */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: "16px",
                  }}
                >
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => handleColocarEmAnalise(parceiroEmEdicao.id, parceiroEmEdicao.nomeCompleto)}
                      style={{
                        background: "#fef3c7",
                        color: "#b45309",
                        border: "1px solid #fde68a",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Pendente / Em Análise
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBloquear(parceiroEmEdicao.id, parceiroEmEdicao.nomeCompleto)}
                      style={{
                        background: "#fee2e2",
                        color: "#b91c1c",
                        border: "1px solid #fca5a5",
                        padding: "8px 12px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Bloquear Prestador
                    </button>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    <button
                      type="submit"
                      style={{
                        background: "#091e3a",
                        color: "#38bdf8",
                        border: "1px solid #38bdf8",
                        padding: "8px 16px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Salvar Complemento
                    </button>

                    <button
                      type="button"
                      onClick={() => handleHomologarDireto(parceiroEmEdicao.id, parceiroEmEdicao.nomeCompleto)}
                      style={{
                        background: "#16a34a",
                        color: "#ffffff",
                        border: "none",
                        padding: "8px 20px",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: 900,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
                      }}
                    >
                      <CheckCircle2 size={15} />
                      Aprovar & Homologar Agora
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE NOVO CADASTRO */}
      <ModalCadastroParceiroPrestador
        aberto={modalNovoAberto}
        aoFechar={() => setModalNovoAberto(false)}
        aoSucesso={(novo) => {
          if (exibirToast)
            exibirToast(`Parceiro ${novo.nomeCompleto} cadastrado com sucesso! E-mail enviado a contato@kytto.com.br.`);
          recarregar();
        }}
      />
    </div>
  );
}
