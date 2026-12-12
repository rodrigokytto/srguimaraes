import {
  Calendar,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Plus,
  Send,
  Trash2,
  User,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { consultarCepBrasil, formatarCep, type ResultadoCep } from "../lib/cepsBrasil";
import { BAIRROS_TANGARA, type BairroTga, buscarBairroPorCepTangara } from "../lib/cepsTangara";
import { reais } from "../lib/formato";
import {
  type AgendamentoOsResolve,
  adicionarOrdemManualErp,
  TECNICO_A_DEFINIR,
  TECNICOS_TANGARA,
  type TecnicoResolve,
} from "../lib/resolveStorage";
import { dispararWhatsappConfirmacao, gerarLinkWhatsApp } from "../lib/whatsappResolve";

interface ModalAgendamentoAtendenteProps {
  aberto: boolean;
  aoFechar: () => void;
  aoSucesso?: (os: AgendamentoOsResolve) => void;
}

interface ItemServicoAtendente {
  id: string;
  titulo: string;
  categoria: string;
  preco: number;
  qtd: number;
}

const SERVICOS_FREQUENTES_RESOLVE: ItemServicoAtendente[] = [
  {
    id: "srv-chuveiro",
    titulo: "Instalação e Troca de Resistência de Chuveiro",
    categoria: "Elétrica",
    preco: 90,
    qtd: 1,
  },
  {
    id: "srv-bomba",
    titulo: "Manutenção Emergencial de Bomba Submersa e Poço",
    categoria: "Hidráulica",
    preco: 280,
    qtd: 1,
  },
  { id: "srv-cano", titulo: "Reparo de Vazamento e Cano Mestre Rompido", categoria: "Hidráulica", preco: 180, qtd: 1 },
  {
    id: "srv-ar",
    titulo: "Higienização e Manutenção Preventiva de Split",
    categoria: "Climatização",
    preco: 160,
    qtd: 1,
  },
  {
    id: "srv-fechadura",
    titulo: "Troca e Instalação de Fechadura Digital / Convencional",
    categoria: "Segurança",
    preco: 140,
    qtd: 1,
  },
  {
    id: "srv-eletrica-geral",
    titulo: "Revisão Elétrica de Quadro Geral e Disjuntores",
    categoria: "Elétrica",
    preco: 220,
    qtd: 1,
  },
  {
    id: "srv-torneira",
    titulo: "Troca de Torneira, Sifão e Válvula de Escoamento",
    categoria: "Hidráulica",
    preco: 95,
    qtd: 1,
  },
  {
    id: "srv-tomada",
    titulo: "Instalação de Pontos de Tomada 20A / 110V-220V",
    categoria: "Elétrica",
    preco: 85,
    qtd: 1,
  },
];

export default function ModalAgendamentoAtendente({ aberto, aoFechar, aoSucesso }: ModalAgendamentoAtendenteProps) {
  // Dados do Atendente
  const [atendenteNome, _setAtendenteNome] = useState("Carlos Eduardo (Balcão Central)");

  // Dados do Cliente
  const [clienteNome, setClienteNome] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [clienteCpfCnpj, setClienteCpfCnpj] = useState("");
  const [_clienteEmail, _setClienteEmail] = useState("");
  const [tipoImovel, setTipoImovel] = useState<"Casa" | "Apartamento" | "Comércio" | "Condomínio" | "Rural">("Casa");

  // Endereço e CEP
  const [cep, setCep] = useState("78300-060");
  const [_carregandoCep, setCarregandoCep] = useState(false);
  const [_dadosCep, setDadosCep] = useState<ResultadoCep | null>(null);
  const [bairroSelecionado, setBairroSelecionado] = useState<BairroTga>(BAIRROS_TANGARA[0]!);
  const [endereco, setEndereco] = useState("Av. Brasil");
  const [numero, setNumero] = useState("");
  const [complemento, setComplemento] = useState("");
  const [pontoReferencia, setPontoReferencia] = useState("");

  // Data e Horário
  const [dataAgendada, setDataAgendada] = useState<string>(() => {
    const amanha = new Date();
    amanha.setDate(amanha.getDate() + 1);
    return amanha.toISOString().split("T")[0]!;
  });
  const [slotHorario, setSlotHorario] = useState("08:00 às 10:00");
  const [turno, setTurno] = useState<"manha" | "tarde" | "noite">("manha");
  const [urgencia, _setUrgencia] = useState<"normal" | "urgente" | "imediato_24h">("normal");

  // Técnico e Viatura
  const [tecnicoSelecionado, setTecnicoSelecionado] = useState<TecnicoResolve>(TECNICO_A_DEFINIR);

  // Modalidade de Pagamento
  const [modalidadePagamento, setModalidadePagamento] = useState<
    "pix_integral" | "sinal_pix_saldo_local" | "presencial_pos_servico" | "faturado_pj"
  >("presencial_pos_servico");

  // Serviços selecionados
  const [servicos, setServicos] = useState<ItemServicoAtendente[]>([
    {
      id: "srv-visita",
      titulo: "Visita Técnica Diagnóstica & Avaliação em Tangará da Serra",
      categoria: "Geral",
      preco: 80,
      qtd: 1,
    },
  ]);
  const [_buscaServico, _setBuscaServico] = useState("");

  // Estado de Finalização e Sucesso
  const [salvando, setSalvando] = useState(false);
  const [osCriada, setOsCriada] = useState<AgendamentoOsResolve | null>(null);
  const [statusWhats, setStatusWhats] = useState<string | null>(null);

  // Consulta CEP
  const handleConsultarCep = async (cepInput: string) => {
    const limpo = cepInput.replace(/\D/g, "");
    setCep(formatarCep(cepInput));

    if (limpo.length === 8) {
      setCarregandoCep(true);
      try {
        const res = await consultarCepBrasil(limpo);
        setDadosCep(res);
        if (res.logradouro) setEndereco(res.logradouro);

        const bairroEncontrado = buscarBairroPorCepTangara(limpo);
        if (bairroEncontrado) {
          const b = BAIRROS_TANGARA.find((it) => it.nome.toLowerCase() === bairroEncontrado.nome.toLowerCase());
          if (b) setBairroSelecionado(b);
        } else if (res.bairro) {
          const b = BAIRROS_TANGARA.find((it) => it.nome.toLowerCase() === res.bairro.toLowerCase());
          if (b) setBairroSelecionado(b);
        }
      } catch (_e) {
        // Fallback silencioso
      } finally {
        setCarregandoCep(false);
      }
    }
  };

  // Cálculo financeiro
  const subtotal = useMemo(() => {
    return servicos.reduce((acc, s) => acc + s.preco * s.qtd, 0);
  }, [servicos]);

  const taxaDeslocamento = bairroSelecionado?.taxaDeslocamento || 0;
  const descontoPix = modalidadePagamento === "pix_integral" ? Number((subtotal * 0.05).toFixed(2)) : 0;
  const valorTotal = Number((subtotal + taxaDeslocamento - descontoPix).toFixed(2));

  // Adicionar serviço frequente
  const handleAdicionarServico = (item: ItemServicoAtendente) => {
    setServicos((prev) => {
      const existe = prev.find((s) => s.id === item.id);
      if (existe) {
        return prev.map((s) => (s.id === item.id ? { ...s, qtd: s.qtd + 1 } : s));
      }
      return [...prev, { ...item, qtd: 1 }];
    });
  };

  const handleRemoverServico = (id: string) => {
    setServicos((prev) => prev.filter((s) => s.id !== id));
  };

  // Criar OS e Disparar WhatsApp
  const handleFinalizarAgendamento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clienteNome.trim() || !clienteTelefone.trim()) {
      alert("Informe o nome do cliente e o WhatsApp com DDD.");
      return;
    }
    if (servicos.length === 0) {
      alert("Selecione ao menos um serviço para agendar.");
      return;
    }

    setSalvando(true);
    try {
      const descricaoCompleta = servicos.map((s) => `${s.qtd}x ${s.titulo}`).join(" + ");
      const enderecoCompleto = `${endereco}${numero ? `, Nº ${numero}` : ""}${complemento ? ` (${complemento})` : ""}`;

      const novaOs = adicionarOrdemManualErp({
        clienteNome: clienteNome.trim(),
        clienteTelefone: clienteTelefone.trim(),

        tipoImovel,
        endereco: enderecoCompleto,
        bairro: bairroSelecionado.nome,
        descricao: descricaoCompleta,
        valorTotal,
        prioridade: urgencia,
        tecnicoNome: tecnicoSelecionado.nome,
      });

      // Atualizar dados completos da OS
      novaOs.origemAgendamento = "atendente_balcao";
      novaOs.atendenteNome = atendenteNome;
      novaOs.cep = cep;
      novaOs.slotHorario = slotHorario;
      novaOs.turno = turno;
      novaOs.dataAgendada = dataAgendada;
      novaOs.taxaDeslocamento = taxaDeslocamento;
      novaOs.descontoPix = descontoPix;
      novaOs.modalidadePagamento = modalidadePagamento;
      novaOs.servicos = servicos.map((s) => ({
        id: s.id,
        titulo: s.titulo,
        categoria: s.categoria,
        categoriaNome: s.categoria,
        precoUnitario: s.preco,
        quantidade: s.qtd,
        tempoEstimadoMinutos: 90,
      }));

      // Disparar WhatsApp de confirmação automaticamente
      setStatusWhats("Disparando WhatsApp oficial de confirmação...");
      try {
        const respWhats = await dispararWhatsappConfirmacao(novaOs);
        setStatusWhats(
          respWhats.sucesso
            ? `✅ WhatsApp de confirmação enviado automaticamente para ${clienteTelefone}!`
            : "⚠️ WhatsApp gerado em fila com link de conversa pronto.",
        );
      } catch (_wErr) {
        setStatusWhats("⚠️ Confirmação registrada no sistema!");
      }

      setOsCriada(novaOs);
      if (aoSucesso) aoSucesso(novaOs);
    } catch (err: any) {
      alert(`Erro ao criar agendamento: ${err?.message || "Tente novamente"}`);
    } finally {
      setSalvando(false);
    }
  };

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9995,
        background: "rgba(15, 23, 42, 0.82)",
        backdropFilter: "blur(6px)",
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
          maxWidth: "960px",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* HEADER DO MODAL */}
        <div
          style={{
            padding: "16px 24px",
            background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <UserCheck size={22} color="#38bdf8" />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: 900, margin: 0 }}>
                <span style={{ color: "#ffffff" }}>Agendamento Completo por Atendente · Balcão Resolve</span>
              </h2>
              <div style={{ fontSize: "12px", color: "#FFF7ED", marginTop: 2 }}>
                Atendente: <strong>{atendenteNome}</strong> · Tangará da Serra (MT)
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "rgba(255,255,255,0.15)",
              color: "#ffffff",
              border: "none",
              padding: "8px",
              borderRadius: "8px",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTEÚDO SCROLLÁVEL */}
        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {osCriada ? (
            /* TELA DE SUCESSO DO AGENDAMENTO DO ATENDENTE */
            <div style={{ textAlign: "center", padding: "20px 10px" }}>
              <div
                style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  background: "#dcfce7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                }}
              >
                <CheckCircle2 size={36} color="#16a34a" />
              </div>

              <h3 style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", margin: "0 0 6px" }}>
                Ordem de Serviço Emitida com Sucesso!
              </h3>
              <p style={{ fontSize: "14px", color: "#475569", margin: "0 0 20px" }}>
                Chamado <strong>{osCriada.numeroOs}</strong> criado com protocolo <strong>{osCriada.protocolo}</strong>{" "}
                para <strong>{osCriada.clienteNome}</strong>.
              </p>

              {/* Status do WhatsApp */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #86efac",
                  borderRadius: "10px",
                  padding: "12px 16px",
                  maxWidth: "520px",
                  margin: "0 auto 20px",
                  fontSize: "13px",
                  fontWeight: 800,
                  color: "#166534",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                }}
              >
                <MessageCircle size={18} color="#16a34a" />
                <span>{statusWhats || `WhatsApp enviado para ${osCriada.clienteTelefone}!`}</span>
              </div>

              {/* Card de Detalhes da OS */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "16px",
                  maxWidth: "560px",
                  margin: "0 auto 24px",
                  textAlign: "left",
                  fontSize: "13px",
                  color: "#334155",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <div>
                  <strong>Data & Horário:</strong> {osCriada.dataAgendada.split("-").reverse().join("/")} (
                  {osCriada.slotHorario})
                </div>
                <div>
                  <strong>Endereço:</strong> {osCriada.endereco} · {osCriada.bairro} (Tangará da Serra)
                </div>
                <div>
                  <strong>Técnico Alocado:</strong> {osCriada.tecnicoAlocado?.nome} ({osCriada.tecnicoAlocado?.veiculo})
                </div>
                <div>
                  <strong>Total do Chamado:</strong>{" "}
                  <span style={{ color: "#16a34a", fontWeight: 900 }}>{reais(osCriada.valorTotal)}</span>
                </div>
              </div>

              {/* Botões de Ação */}
              <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                <a
                  href={gerarLinkWhatsApp(
                    osCriada.clienteTelefone,
                    `Olá, ${osCriada.clienteNome}! Aqui é ${atendenteNome} da Resolve Casa Nova Tangará. Sua OS ${osCriada.numeroOs} está confirmada para ${osCriada.dataAgendada.split("-").reverse().join("/")} às ${osCriada.slotHorario}.`,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <MessageCircle size={16} /> Abrir Conversa no WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setOsCriada(null);
                    setClienteNome("");
                    setClienteTelefone("");
                  }}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Novo Agendamento
                </button>

                <button
                  type="button"
                  onClick={aoFechar}
                  style={{
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            </div>
          ) : (
            /* FORMULÁRIO COMPLETO DO ATENDENTE */
            <form
              onSubmit={handleFinalizarAgendamento}
              style={{ display: "flex", flexDirection: "column", gap: "20px" }}
            >
              {/* SEÇÃO 1: CLIENTE */}
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <User size={16} color="#0284c7" /> 1. Identificação do Cliente
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Nome Completo do Cliente *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Rodrigo Gonçalves"
                      value={clienteNome}
                      onChange={(e) => setClienteNome(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      WhatsApp com DDD (Receberá Confirmação Automática) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: (14) 90000-0001 ou (65) 99660-4681"
                      value={clienteTelefone}
                      onChange={(e) => setClienteTelefone(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      CPF / CNPJ (Opcional p/ Nota)
                    </label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={clienteCpfCnpj}
                      onChange={(e) => setClienteCpfCnpj(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Tipo de Imóvel
                    </label>
                    <select
                      value={tipoImovel}
                      onChange={(e) => setTipoImovel(e.target.value as any)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="Casa">Casa</option>
                      <option value="Apartamento">Apartamento</option>
                      <option value="Comércio">Comércio / Loja</option>
                      <option value="Condomínio">Condomínio</option>
                      <option value="Rural">Chácara / Rural Tangará</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SEÇÃO 2: ENDEREÇO & BUSCA DE CEP */}
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <MapPin size={16} color="#ef4444" /> 2. Localização & Endereço em Tangará da Serra (MT)
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "140px 1fr 1fr", gap: "12px", marginBottom: "12px" }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      CEP Brasil
                    </label>
                    <input
                      type="text"
                      maxLength={9}
                      value={cep}
                      onChange={(e) => handleConsultarCep(e.target.value)}
                      placeholder="78300-060"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Bairro Homologado TGA *
                    </label>
                    <select
                      value={bairroSelecionado.id}
                      onChange={(e) => {
                        const b = BAIRROS_TANGARA.find((it) => it.id === e.target.value);
                        if (b) setBairroSelecionado(b);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      {BAIRROS_TANGARA.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.nome}{" "}
                          {b.taxaDeslocamento === 0 ? "(Deslocamento Grátis)" : `(+${reais(b.taxaDeslocamento)})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Rua / Logradouro *
                    </label>
                    <input
                      type="text"
                      required
                      value={endereco}
                      onChange={(e) => setEndereco(e.target.value)}
                      placeholder="Ex: Av. Brasil ou Rua 19"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "100px 1fr 1fr", gap: "12px" }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Número *
                    </label>
                    <input
                      type="text"
                      required
                      value={numero}
                      onChange={(e) => setNumero(e.target.value)}
                      placeholder="420"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Complemento
                    </label>
                    <input
                      type="text"
                      value={complemento}
                      onChange={(e) => setComplemento(e.target.value)}
                      placeholder="Apto 102, Bloco B"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Ponto de Referência
                    </label>
                    <input
                      type="text"
                      value={pontoReferencia}
                      onChange={(e) => setPontoReferencia(e.target.value)}
                      placeholder="Próximo à Praça dos Pioneiros"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO 3: SERVIÇOS & ITENS */}
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Zap size={16} color="#f59e0b" /> 3. Serviços Selecionados & Catálogo Rápido
                </div>

                {/* Itens adicionados */}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
                  {servicos.map((s) => (
                    <div
                      key={s.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        background: "#ffffff",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                        {s.titulo}{" "}
                        <span style={{ color: "#64748b", fontWeight: 600 }}>
                          ({s.qtd}x {reais(s.preco)})
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontSize: "13px", fontWeight: 900, color: "#0f172a" }}>
                          {reais(s.preco * s.qtd)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoverServico(s.id)}
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "#ef4444",
                            padding: 2,
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Adição rápida de serviços frequentes */}
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                  Adicionar do Catálogo Frequente:
                </div>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {SERVICOS_FREQUENTES_RESOLVE.slice(0, 6).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleAdicionarServico(item)}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        padding: "5px 10px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <Plus size={12} color="#0284c7" /> {item.titulo.split(" ")[0]} {item.titulo.split(" ")[1]} (
                      {reais(item.preco)})
                    </button>
                  ))}
                </div>
              </div>

              {/* SEÇÃO 4: DATA, HORÁRIO, TÉCNICO E PAGAMENTO */}
              <div
                style={{ background: "#f8fafc", padding: "16px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Calendar size={16} color="#6366f1" /> 4. Data, Horário & Alocação de Técnico
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "12px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Data do Agendamento *
                    </label>
                    <input
                      type="date"
                      required
                      value={dataAgendada}
                      onChange={(e) => setDataAgendada(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Janela de Horário *
                    </label>
                    <select
                      value={slotHorario}
                      onChange={(e) => {
                        setSlotHorario(e.target.value);
                        if (e.target.value.includes("14:") || e.target.value.includes("16:")) {
                          setTurno("tarde");
                        } else if (e.target.value.includes("18:")) {
                          setTurno("noite");
                        } else {
                          setTurno("manha");
                        }
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="08:00 às 10:00">08:00 às 10:00 (Manhã)</option>
                      <option value="10:00 às 12:00">10:00 às 12:00 (Manhã)</option>
                      <option value="14:00 às 16:00">14:00 às 16:00 (Tarde)</option>
                      <option value="16:00 às 18:00">16:00 às 18:00 (Tarde)</option>
                      <option value="18:00 às 20:00">18:00 às 20:00 (Plantão)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Técnico da Frota TGA *
                    </label>
                    <select
                      value={tecnicoSelecionado.id}
                      onChange={(e) => {
                        const t = TECNICOS_TANGARA.find((it) => it.id === e.target.value);
                        if (t) setTecnicoSelecionado(t);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      {(TECNICOS_TANGARA.length > 0 ? TECNICOS_TANGARA : [TECNICO_A_DEFINIR]).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.nome} {t.veiculo ? `- ${t.veiculo.split("(")[0]}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Modalidade de Pagamento
                    </label>
                    <select
                      value={modalidadePagamento}
                      onChange={(e) => setModalidadePagamento(e.target.value as any)}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="presencial_pos_servico">Presencial Pós-Serviço (Cartão / Pix)</option>
                      <option value="pix_integral">Pix Imediato (5% Desconto)</option>
                      <option value="sinal_pix_saldo_local">Sinal R$ 30 + Saldo no Local</option>
                      <option value="faturado_pj">Faturado Condomínio / PJ 15d</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* RESUMO DE VALORES E BOTÃO DE SUBMIT */}
              <div
                style={{
                  background: "#091e3a",
                  color: "#ffffff",
                  padding: "16px 20px",
                  borderRadius: "12px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                <div>
                  <div style={{ fontSize: "12px", color: "#94a3b8" }}>
                    Subtotal: {reais(subtotal)} | Deslocamento ({bairroSelecionado.nome}):{" "}
                    {taxaDeslocamento === 0 ? "Grátis" : reais(taxaDeslocamento)}
                    {descontoPix > 0 && ` | Desconto Pix: -${reais(descontoPix)}`}
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: 900, color: "#38bdf8" }}>Total: {reais(valorTotal)}</div>
                </div>

                <button
                  type="submit"
                  disabled={salvando}
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    border: "none",
                    padding: "12px 24px",
                    borderRadius: "10px",
                    fontSize: "14px",
                    fontWeight: 900,
                    cursor: salvando ? "wait" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    boxShadow: "0 4px 14px rgba(22,163,74,0.4)",
                  }}
                >
                  <Send size={18} />
                  {salvando ? "Emitindo OS e Notificando..." : "Emitir OS & Disparar WhatsApp ao Cliente"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
