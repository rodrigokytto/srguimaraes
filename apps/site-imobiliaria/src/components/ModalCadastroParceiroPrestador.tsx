import {
  Briefcase,
  CheckCircle2,
  HardHat,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { api, SITE } from "../lib/api";
import { ESPECIALIDADES_HOMOLOGADAS, salvarParceiroPrestador } from "../lib/parceirosPrestadoresStorage";
import { normalizarTelefoneWhats } from "../lib/whatsappResolve";

interface ModalCadastroParceiroPrestadorProps {
  aberto: boolean;
  aoFechar: () => void;
  aoSucesso?: (parceiro: { nomeCompleto: string; protocolo: string }) => void;
  aoAbrirPortal?: () => void;
}

export default function ModalCadastroParceiroPrestador({
  aberto,
  aoFechar,
  aoSucesso,
  aoAbrirPortal,
}: ModalCadastroParceiroPrestadorProps) {
  // Dados Pessoais / Jurídicos
  const [tipoPessoa, setTipoPessoa] = useState<"fisica" | "juridica" | "mei">("mei");
  const [nomeCompleto, setNomeCompleto] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const [razaoSocial, setRazaoSocial] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");

  // Especialidades
  const [especialidades, setEspecialidades] = useState<string[]>(["Eletricista Residencial / Predial (NR-10)"]);

  // Mobilidade e Recursos
  const [possuiVeiculo, setPossuiVeiculo] = useState(true);
  const [tipoVeiculo, setTipoVeiculo] = useState<"moto" | "carro" | "utilitario" | "nenhum">("carro");
  const [possuiFerramentas, setPossuiFerramentas] = useState<"completas" | "parciais" | "nenhuma">("completas");
  const [anosExperiencia, setAnosExperiencia] = useState(5);
  const [bairrosAtendimento, setBairrosAtendimento] = useState<string[]>(["Toda Tangará da Serra"]);

  // Financeiro e Termos
  const [chavePix, setChavePix] = useState("");
  const [tipoChavePix, setTipoChavePix] = useState<"cpf_cnpj" | "celular" | "email" | "aleatoria">("celular");
  const [descricaoExperiencia, setDescricaoExperiencia] = useState("");
  const [aceitouTermos, setAceitouTermos] = useState(false);

  // Estados de Operação
  const [salvando, setSalvando] = useState(false);
  const [parceiroCadastrado, setParceiroCadastrado] = useState<{ nomeCompleto: string; protocolo: string } | null>(
    null,
  );

  if (!aberto) return null;

  const alternarEspecialidade = (esp: string) => {
    setEspecialidades((prev) => (prev.includes(esp) ? prev.filter((item) => item !== esp) : [...prev, esp]));
  };

  const handleSubmeterCadastro = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomeCompleto.trim() || !whatsapp.trim() || !cpfCnpj.trim()) {
      alert("Por favor, preencha nome completo, CPF/CNPJ e WhatsApp.");
      return;
    }
    if (especialidades.length === 0) {
      alert("Selecione ao menos uma especialidade técnica.");
      return;
    }
    if (!aceitouTermos) {
      alert("É necessário aceitar os termos de credenciamento e conduta operacional.");
      return;
    }

    setSalvando(true);
    try {
      const novoLocal = salvarParceiroPrestador({
        tipoPessoa,
        nomeCompleto: nomeCompleto.trim(),
        cpfCnpj: cpfCnpj.trim(),
        razaoSocial: razaoSocial.trim() || undefined,
        whatsapp: normalizarTelefoneWhats(whatsapp),
        email: email.trim(),
        especialidades,
        bairrosAtendimento,
        possuiVeiculo,
        tipoVeiculo,
        possuiFerramentas,
        anosExperiencia: Number(anosExperiencia) || 1,
        chavePix: chavePix.trim() || whatsapp.trim(),
        tipoChavePix,
        descricaoExperiencia: descricaoExperiencia.trim() || undefined,
      });

      // Vai para o atendimento da equipe (canal público do site, com consentimento). CPF/CNPJ e chave Pix não
      // seguem no texto: a equipe pede os documentos no credenciamento.
      const r = await api.imobiliaria.publico.enviarPedido.mutate({
        site: SITE,
        tipo: "contato",
        nome: nomeCompleto.trim(),
        telefone: whatsapp.trim(),
        ...(email.trim() ? { email: email.trim() } : {}),
        mensagem: [
          `Cadastro de parceiro prestador (Resolve) · ${tipoPessoa.toUpperCase()}${razaoSocial.trim() ? ` · ${razaoSocial.trim()}` : ""}`,
          `Especialidades: ${especialidades.join(", ")}`,
          `Bairros: ${bairrosAtendimento.join(", ")}`,
          `Experiência: ${anosExperiencia} anos · Veículo: ${possuiVeiculo ? tipoVeiculo : "não"} · Ferramentas: ${possuiFerramentas}`,
          descricaoExperiencia.trim() ? `Sobre: ${descricaoExperiencia.trim()}` : "",
        ]
          .filter(Boolean)
          .join("\n")
          .slice(0, 2000),
        consentimentoContato: true,
      });
      const protocoloFinal = r.protocolo || novoLocal.protocolo;
      fetch("/api/erp/resolve/whatsapp/enviar-confirmacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          osId: novoLocal.id,
          numeroOs: protocoloFinal,
          protocolo: protocoloFinal,
          clienteNome: nomeCompleto.trim(),
          telefone: normalizarTelefoneWhats(whatsapp),
          mensagem: [
            `👷 *CREDENCIAMENTO DE PARCEIRO RESOLVE CASA NOVA*`,
            ``,
            `Olá, *${nomeCompleto.trim()}*! Seu cadastro de Prestador Parceiro foi recebido com sucesso.`,
            `🔖 *Protocolo:* *${protocoloFinal}*`,
            `🛠️ *Especialidades:* ${especialidades.join(", ")}`,
            ``,
            `🔐 *Acesso ao Portal do Parceiro:*`,
            `Acesse https://casanova.kytto.com.br/loja-resolve?parceiro=1 com seu WhatsApp e a senha inicial *123456* para visualizar Ordens de Serviço, Peças do Almoxarifado e Repasses Pix.`,
          ].join("\n"),
        }),
      }).catch(() => {});

      const cadastrado = { nomeCompleto: nomeCompleto.trim(), protocolo: protocoloFinal };
      setParceiroCadastrado(cadastrado);
      if (aoSucesso) aoSucesso(cadastrado);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Tente novamente";
      alert(`Erro ao cadastrar parceiro: ${msg}`);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9998,
        background: "rgba(15, 23, 42, 0.85)",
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
          maxWidth: "880px",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            padding: "18px 24px",
            background: "linear-gradient(135deg, #091e3a 0%, #0d2b52 50%, #0284c7 100%)",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.15)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <HardHat size={24} color="#f59e0b" />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: 900, margin: 0 }}>
                <span style={{ color: "#ffffff" }}>Cadastro de Prestador Parceiro · Resolve Casa Nova</span>
              </h2>
              <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#e0f2fe" }}>
                Preste serviços para o Grupo Casa Nova em Tangará da Serra (MT) · Repasses pontuais via Pix e demanda
                garantida
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "rgba(255,255,255,0.12)",
              border: "none",
              color: "#ffffff",
              width: "34px",
              height: "34px",
              borderRadius: "8px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CONTEÚDO SCROLLÁVEL */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
          {parceiroCadastrado ? (
            /* TELA DE SUCESSO DO CADASTRO */
            <div style={{ textAlign: "center", padding: "24px 12px" }}>
              <div
                style={{
                  width: "72px",
                  height: "72px",
                  borderRadius: "50%",
                  background: "#dcfce7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px",
                }}
              >
                <CheckCircle2 size={42} color="#16a34a" />
              </div>

              <h3 style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a", margin: "0 0 8px" }}>
                Cadastro Realizado com Sucesso!
              </h3>
              <p style={{ fontSize: "14px", color: "#475569", margin: "0 0 20px" }}>
                Bem-vindo ao time de parceiros credenciados, <strong>{parceiroCadastrado.nomeCompleto}</strong>! Seu
                protocolo oficial é:
              </p>

              <div
                style={{
                  display: "inline-block",
                  background: "#091e3a",
                  color: "#38bdf8",
                  padding: "10px 24px",
                  borderRadius: "10px",
                  fontSize: "18px",
                  fontWeight: 900,
                  letterSpacing: "0.05em",
                  marginBottom: "20px",
                }}
              >
                {parceiroCadastrado.protocolo}
              </div>

              {/* Status e Próximos Passos */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: "16px",
                  borderRadius: "12px",
                  maxWidth: "580px",
                  margin: "0 auto 24px",
                  textAlign: "left",
                  fontSize: "13px",
                  color: "#166534",
                  lineHeight: "1.5",
                }}
              >
                <div
                  style={{ fontWeight: 800, marginBottom: "6px", display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <ShieldCheck size={18} color="#16a34a" /> Próximos Passos da Homologação:
                </div>
                <div>
                  1. Nosso coordenador operacional em Tangará da Serra entrará em contato via WhatsApp para alinhamento
                  inicial.
                </div>
                <div>
                  2. Seu perfil já está cadastrado no sistema central do ERP Kytto para distribuição de chamados
                  residenciais e comerciais.
                </div>
                <div>
                  3. Você receberá o link do aplicativo mobile do técnico para aceitar Ordens de Serviço no celular.
                </div>
              </div>

              {/* Botões de Ação */}
              <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
                {aoAbrirPortal && (
                  <button
                    type="button"
                    onClick={() => {
                      aoFechar();
                      aoAbrirPortal();
                    }}
                    style={{
                      background: "#091e3a",
                      color: "#38bdf8",
                      border: "1px solid #38bdf8",
                      padding: "10px 22px",
                      borderRadius: "8px",
                      fontWeight: 800,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      boxShadow: "0 4px 14px rgba(9,30,58,0.25)",
                    }}
                  >
                    <HardHat size={18} color="#f59e0b" />
                    Acessar Meu Portal de Parceiro Agora
                  </button>
                )}

                <a
                  href={`https://wa.me/5565996604681?text=${encodeURIComponent(
                    `Olá! Acabei de me cadastrar como prestador parceiro na Casa Nova Resolve. Meu protocolo é ${parceiroCadastrado.protocolo} (${parceiroCadastrado.nomeCompleto}).`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    padding: "10px 22px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textDecoration: "none",
                    boxShadow: "0 4px 14px rgba(22,163,74,0.35)",
                  }}
                >
                  <MessageCircle size={18} />
                  Falar no WhatsApp da Central
                </a>

                <button
                  type="button"
                  onClick={aoFechar}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 22px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Concluir & Fechar
                </button>
              </div>
            </div>
          ) : (
            /* FORMULÁRIO DE CADASTRO */
            <form onSubmit={handleSubmeterCadastro} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              {aoAbrirPortal && (
                <div
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    padding: "12px 18px",
                    borderRadius: "12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div style={{ fontSize: "13px", fontWeight: 700 }}>
                    🔐 Já possui cadastro como Prestador Parceiro ou Coordenação?
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      aoFechar();
                      aoAbrirPortal();
                    }}
                    style={{
                      background: "#10b981",
                      color: "#ffffff",
                      border: "none",
                      padding: "7px 14px",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    Entrar no Portal do Parceiro →
                  </button>
                </div>
              )}

              {/* BENEFÍCIOS DO PARCEIRO */}
              <div
                style={{
                  background: "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)",
                  border: "1px solid #bbf7d0",
                  padding: "14px 18px",
                  borderRadius: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Sparkles size={20} color="#16a34a" />
                  <span style={{ fontSize: "13px", color: "#065f46", fontWeight: 700 }}>
                    Vantagens Casa Nova: Demanda constante de serviços em TGA, repasses semanais via Pix e suporte da
                    Construtora.
                  </span>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 900,
                    background: "#16a34a",
                    color: "#ffffff",
                    padding: "2px 8px",
                    borderRadius: "10px",
                  }}
                >
                  Vagas Abertas
                </span>
              </div>

              {/* SEÇÃO 1: DADOS DO PROFISSIONAL */}
              <div
                style={{ background: "#f8fafc", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <User size={16} color="#0284c7" /> 1. Identificação & Contato
                </div>

                {/* Tipo de Pessoa */}
                <div style={{ display: "flex", gap: "12px", marginBottom: "14px", flexWrap: "wrap" }}>
                  {[
                    { id: "mei" as const, rotulo: "MEI (Microempreendedor)" },
                    { id: "fisica" as const, rotulo: "Pessoa Física (Autônomo)" },
                    { id: "juridica" as const, rotulo: "Pessoa Jurídica (LTDA / EIRELI)" },
                  ].map((item) => (
                    <label
                      key={item.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        background: tipoPessoa === item.id ? "#e0f2fe" : "#ffffff",
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${tipoPessoa === item.id ? "#0284c7" : "#cbd5e1"}`,
                        color: tipoPessoa === item.id ? "#0369a1" : "#475569",
                      }}
                    >
                      <input
                        type="radio"
                        name="tipoPessoa"
                        checked={tipoPessoa === item.id}
                        onChange={() => setTipoPessoa(item.id)}
                      />
                      {item.rotulo}
                    </label>
                  ))}
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Nome Completo do Responsável *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: João da Silva Santos"
                      value={nomeCompleto}
                      onChange={(e) => setNomeCompleto(e.target.value)}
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
                      {tipoPessoa === "fisica" ? "CPF *" : "CNPJ do Prestador *"}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={tipoPessoa === "fisica" ? "000.000.000-00" : "00.000.000/0001-00"}
                      value={cpfCnpj}
                      onChange={(e) => setCpfCnpj(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  {tipoPessoa !== "fisica" && (
                    <div>
                      <label
                        style={{
                          display: "block",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: "#475569",
                          marginBottom: 4,
                        }}
                      >
                        Razão Social / Nome Fantasia
                      </label>
                      <input
                        type="text"
                        placeholder="Ex: Silva Manutenções & Elétrica"
                        value={razaoSocial}
                        onChange={(e) => setRazaoSocial(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: "1px solid #cbd5e1",
                          fontSize: "13px",
                        }}
                      />
                    </div>
                  )}

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      WhatsApp com DDD (Receberá Chamados) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="(65) 99999-0000 ou (14) 90000-0001"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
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
                      E-mail Profissional
                    </label>
                    <input
                      type="email"
                      placeholder="prestador@gmail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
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

              {/* SEÇÃO 2: ESPECIALIDADES TÉCNICAS */}
              <div
                style={{ background: "#f8fafc", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "8px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Wrench size={16} color="#0284c7" /> 2. Especialidades & Serviços que Deseja Atender *
                </div>
                <p style={{ margin: "0 0 12px", fontSize: "12px", color: "#64748b" }}>
                  Selecione todas as áreas em que possui qualificação comprovada para prestação em Tangará da Serra:
                </p>

                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "8px" }}
                >
                  {ESPECIALIDADES_HOMOLOGADAS.map((esp) => {
                    const selecionado = especialidades.includes(esp);
                    return (
                      <button
                        key={esp}
                        type="button"
                        onClick={() => alternarEspecialidade(esp)}
                        style={{
                          textAlign: "left",
                          padding: "8px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${selecionado ? "#0284c7" : "#cbd5e1"}`,
                          background: selecionado ? "#0284c7" : "#ffffff",
                          color: selecionado ? "#ffffff" : "#334155",
                          fontSize: "12px",
                          fontWeight: selecionado ? 800 : 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "6px",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <span>{esp}</span>
                        {selecionado && <CheckCircle2 size={14} color="#ffffff" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SEÇÃO 3: FERRAMENTAS, TRANSPORTE & EXPERIÊNCIA */}
              <div
                style={{ background: "#f8fafc", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Truck size={16} color="#0284c7" /> 3. Recursos Operacionais, Veículo & Experiência
                </div>

                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "12px" }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Veículo Próprio para Deslocamento
                    </label>
                    <select
                      value={tipoVeiculo}
                      onChange={(e) => {
                        const v = e.target.value as "moto" | "carro" | "utilitario" | "nenhum";
                        setTipoVeiculo(v);
                        setPossuiVeiculo(v !== "nenhum");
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
                      <option value="carro">Carro de Passeio</option>
                      <option value="utilitario">Picape / Utilitário / Furgão</option>
                      <option value="moto">Motocicleta com Baú</option>
                      <option value="nenhum">Não possuo veículo próprio</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Kit de Ferramentas Profissionais
                    </label>
                    <select
                      value={possuiFerramentas}
                      onChange={(e) => setPossuiFerramentas(e.target.value as "completas" | "parciais" | "nenhuma")}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="completas">Possuo ferramentas completas para a função</option>
                      <option value="parciais">Possuo ferramentas básicas/parciais</option>
                      <option value="nenhuma">Necessito de ferramental da Construtora</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Anos de Experiência na Área
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={anosExperiencia}
                      onChange={(e) => setAnosExperiencia(Number(e.target.value) || 1)}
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
                      Região de Atuação em Tangará
                    </label>
                    <select
                      value={bairrosAtendimento[0] || "Toda Tangará da Serra"}
                      onChange={(e) => setBairrosAtendimento([e.target.value])}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="Toda Tangará da Serra">Toda Tangará da Serra (Geral)</option>
                      <option value="Centro & Jardim Europa">Centro & Jardim Europa (Setor Norte)</option>
                      <option value="Tarumã & Região Sul">Tarumã & Região Sul</option>
                      <option value="Cidade Alta & Oeste">Cidade Alta & Shangri-lá</option>
                      <option value="Tangará II & Leste">Tangará II & Alto da Boa Vista</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SEÇÃO 4: DADOS FINANCEIROS & REPASSE */}
              <div
                style={{ background: "#f8fafc", padding: "18px", borderRadius: "12px", border: "1px solid #e2e8f0" }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: "14px",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Briefcase size={16} color="#0284c7" /> 4. Repasses Semanais via Pix & Referências
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: "12px", marginBottom: "12px" }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Tipo de Chave Pix
                    </label>
                    <select
                      value={tipoChavePix}
                      onChange={(e) =>
                        setTipoChavePix(e.target.value as "cpf_cnpj" | "celular" | "email" | "aleatoria")
                      }
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    >
                      <option value="celular">Celular / WhatsApp</option>
                      <option value="cpf_cnpj">CPF / CNPJ</option>
                      <option value="email">E-mail</option>
                      <option value="aleatoria">Chave Aleatória (EVP)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Chave Pix para Recebimento de Repasses *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Informe sua chave Pix cadastrada"
                      value={chavePix}
                      onChange={(e) => setChavePix(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "13px",
                        background: "#ffffff",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label
                    style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 4 }}
                  >
                    Obras e Serviços Anteriores / Resumo de Experiência
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Descreva brevemente principais clientes, construtoras ou tipos de manutenção já executados em Tangará da Serra..."
                    value={descricaoExperiencia}
                    onChange={(e) => setDescricaoExperiencia(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div style={{ marginTop: "12px" }}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={aceitouTermos}
                      onChange={(e) => setAceitouTermos(e.target.checked)}
                      style={{ marginTop: "2px" }}
                    />
                    <span>
                      Declaro que as informações prestadas são verdadeiras e aceito os termos operacionais, padrão de
                      vestimenta e pontualidade da <strong>Resolve Casa Nova</strong> para atendimento presencial
                      homologado.
                    </span>
                  </label>
                </div>
              </div>

              {/* BOTÕES DE SUBMIT */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={aoFechar}
                  style={{
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando}
                  style={{
                    background: "#16a34a",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 24px",
                    borderRadius: "8px",
                    fontWeight: 800,
                    fontSize: "13px",
                    cursor: salvando ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    boxShadow: "0 4px 14px rgba(22,163,74,0.35)",
                  }}
                >
                  <Send size={18} />
                  {salvando ? "Enviando Credenciamento..." : "Enviar Cadastro de Prestador Parceiro"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
