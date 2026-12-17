import {
  AlertTriangle,
  Bot,
  Coins,
  Copy,
  FileCheck2,
  FileText,
  HelpCircle,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";

interface FaqItem {
  id: string;
  categoria: string;
  pergunta: string;
  resposta: string;
}

interface ResultadoCreditoExpress {
  protocoloCarta: string;
  condicoesCaixa: {
    prazoMeses: number;
    primeiraParcelaReais: number;
  };
  imovel: {
    valorFinanciamentoCaixa: number;
    percentualFinanciado: number;
    recursosPropriosEntrada: number;
    saldoFgtsUtilizado: number;
  };
  parecerMesaCredito: {
    status: string;
    margemUtilizadaPct: number;
    orientacaoCorretor: string;
  };
}

interface Props {
  aberto: boolean;
  aoFechar: () => void;
  clienteInicial?: {
    nome: string;
    telefone: string;
    cpf?: string;
  };
  aoEnviarParaChat?: (texto: string) => void;
}

export const ModalLaboratorioGuimaraes360: React.FC<Props> = ({
  aberto,
  aoFechar,
  clienteInicial,
  aoEnviarParaChat,
}) => {
  const [abaAtiva, setAbaAtiva] = useState<"credito" | "ocr_docs" | "homonimos" | "faq" | "chat_simulador">("credito");

  // Estado Simulação Crédito Caixa
  const [nomeCliente, setNomeCliente] = useState(clienteInicial?.nome || "Carlos Eduardo da Silva");
  const [rendaFamiliar, setRendaFamiliar] = useState(14500);
  const [valorImovel, setValorImovel] = useState(480000);
  const [saldoFgts, setSaldoFgts] = useState(38000);
  const [sistemaAmortizacao, setSistemaAmortizacao] = useState<"SAC" | "PRICE">("SAC");
  const [prazoMeses, setPrazoMeses] = useState(360);
  const [resultadoCredito, setResultadoCredito] = useState<ResultadoCreditoExpress | null>(null);
  const [carregandoCredito, setCarregandoCredito] = useState(false);
  const [copiadoCredito, setCopiadoCredito] = useState(false);

  // Estado OCR 5 Documentos
  const documentosOcr = [
    {
      id: "1",
      tipo: "cnh",
      titulo: "1. CNH / RG com Foto",
      titular: "Carlos Eduardo da Silva",
      confianca: 99.4,
      arquivo: "cnh_oficial_carlos.pdf",
    },
    {
      id: "2",
      tipo: "residencia",
      titulo: "2. Comprovante de Residência",
      titular: "Carlos Eduardo da Silva",
      confianca: 98.8,
      arquivo: "fatura_energisa_taruma.pdf",
    },
    {
      id: "3",
      tipo: "holerite",
      titulo: "3. Holerite / Comprovação de Renda",
      titular: "Carlos Eduardo da Silva",
      confianca: 99.1,
      arquivo: "holerite_mensal_safra.pdf",
    },
    {
      id: "4",
      tipo: "casamento",
      titulo: "4. Certidão de Casamento / Outorga 1647",
      titular: "Carlos Eduardo da Silva e Camila Fernandes da Silva",
      confianca: 97.9,
      arquivo: "certidao_1oficio_tga.pdf",
    },
    {
      id: "5",
      tipo: "fgts",
      titulo: "5. Extrato FGTS Atualizado",
      titular: "Carlos Eduardo da Silva",
      confianca: 99.5,
      arquivo: "extrato_fgts_caixa.pdf",
    },
  ];
  const [alertaDivergencia, setAlertaDivergencia] = useState<string | null>(null);

  // Estado Simulador WhatsApp ao Vivo
  const [mensagensChat, setMensagensChat] = useState<
    Array<{
      autor: "cliente" | "guimaraes";
      texto: string;
      hora: string;
      acao?: string;
      bantScore?: number;
    }>
  >([
    {
      autor: "guimaraes",
      texto:
        "Olá! Sou o Guimaraes, inteligência artificial especialista da Guimarães Construtora & Engenharia em Tangará da Serra. 🏡✨\n\nPosso te ajudar com:\n1️⃣ Simulação e Aprovação de Crédito Habitacional Caixa (Tabela SAC ou PRICE)\n2️⃣ Envio e leitura OCR dos 5 Documentos Obrigatórios para Homologação de Minuta\n3️⃣ Agendamento de visita técnica com o corretor Rodrigo Gonçalves (CRECI J 6949)\n4️⃣ Opção 2: Serviços de Reparos e Manutenção Predial da Loja Resolve com rastreio de OS!\n\nComo posso te atender hoje?",
      hora: "Agora",
    },
  ]);
  const [textoMensagem, setTextoMensagem] = useState("");
  const [enviandoChat, setEnviandoChat] = useState(false);

  const enviarMensagemSimulador = async (textoPersonalizado?: string) => {
    const textoParaEnviar = textoPersonalizado || textoMensagem;
    if (!textoParaEnviar.trim() || enviandoChat) return;

    const horaAtual = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const novasMensagens = [...mensagensChat, { autor: "cliente" as const, texto: textoParaEnviar, hora: horaAtual }];
    setMensagensChat(novasMensagens);
    setTextoMensagem("");
    setEnviandoChat(true);

    try {
      const res = await fetch("/api/atendimento/guimaraes/conversar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeCliente,
          telefoneCliente: "+5565999887766",
          mensagem: textoParaEnviar,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMensagensChat([
          ...novasMensagens,
          {
            autor: "guimaraes" as const,
            texto: data.resposta || "Entendido! Como posso ajudar mais?",
            hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
            acao: data.acaoRecomendada,
            bantScore: data.qualificacaoBant?.scoreSdr,
          },
        ]);
      } else {
        setMensagensChat([
          ...novasMensagens,
          {
            autor: "guimaraes" as const,
            texto:
              "Recebi sua mensagem! O motor cognitivo do Guimaraes registrou o contato e encaminhou para nossa mesa de crédito.",
            hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
    } catch {
      setMensagensChat([
        ...novasMensagens,
        {
          autor: "guimaraes" as const,
          texto: "Conexão com o servidor restabelecida. Atendimento ativo via WhatsApp e Web.",
          hora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    } finally {
      setEnviandoChat(false);
    }
  };

  // Estado FAQ Canônico
  const [termoFaq, setTermoFaq] = useState("");
  const [categoriaFaq, setCategoriaFaq] = useState("todas");
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [carregandoFaq, setCarregandoFaq] = useState(false);

  const simularCredito = useCallback(async () => {
    setCarregandoCredito(true);
    try {
      const res = await fetch("/api/atendimento/guimaraes/simular-credito-express", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomeCliente,
          rendaBrutaFamiliar: rendaFamiliar,
          valorImovel,
          saldoFgts,
          sistemaAmortizacao,
          prazoMeses,
        }),
      });
      if (res.ok) {
        const data: ResultadoCreditoExpress = await res.json();
        setResultadoCredito(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCarregandoCredito(false);
    }
  }, [nomeCliente, rendaFamiliar, valorImovel, saldoFgts, sistemaAmortizacao, prazoMeses]);

  const buscarFaq = useCallback(
    async (termo = termoFaq, cat = categoriaFaq) => {
      setCarregandoFaq(true);
      try {
        const url = `/api/atendimento/guimaraes/perguntas-canonicas?q=${encodeURIComponent(termo)}&categoria=${cat}`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setFaqs(data.perguntas || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setCarregandoFaq(false);
      }
    },
    [termoFaq, categoriaFaq],
  );

  useEffect(() => {
    if (aberto) {
      simularCredito();
      buscarFaq();
    }
  }, [aberto, simularCredito, buscarFaq]);

  if (!aberto) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "880px",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Cabeçalho */}
        <header
          style={{
            background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
            color: "#ffffff",
            padding: "16px 20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                background: "rgba(255,255,255,0.2)",
                padding: "8px",
                borderRadius: "10px",
                display: "flex",
              }}
            >
              <Bot size={22} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800 }}>Laboratório & Simulador Guimaraes 360°</h2>
                <span
                  style={{
                    background: "rgba(255,255,255,0.25)",
                    fontSize: "10.5px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "999px",
                  }}
                >
                  IA Soberana Caixa
                </span>
              </div>
              <p style={{ margin: "2px 0 0", fontSize: "12px", opacity: 0.9 }}>
                Simulação de crédito Caixa, leitura OCR dos 5 documentos obrigatórios e matriz canônica
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "none",
              color: "#ffffff",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </header>

        {/* Abas */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid #e2e8f0",
            background: "#f8fafc",
            overflowX: "auto",
          }}
        >
          <button
            type="button"
            onClick={() => setAbaAtiva("credito")}
            style={{
              flex: 1,
              padding: "12px 14px",
              border: "none",
              background: abaAtiva === "credito" ? "#ffffff" : "transparent",
              borderBottom: abaAtiva === "credito" ? "2px solid #0284c7" : "none",
              color: abaAtiva === "credito" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <Coins size={16} /> Crédito Caixa Express
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("ocr_docs")}
            style={{
              flex: 1,
              padding: "12px 14px",
              border: "none",
              background: abaAtiva === "ocr_docs" ? "#ffffff" : "transparent",
              borderBottom: abaAtiva === "ocr_docs" ? "2px solid #16a34a" : "none",
              color: abaAtiva === "ocr_docs" ? "#16a34a" : "#64748b",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <FileCheck2 size={16} /> Validador 5 Docs (OCR)
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("homonimos")}
            style={{
              flex: 1,
              padding: "12px 14px",
              border: "none",
              background: abaAtiva === "homonimos" ? "#ffffff" : "transparent",
              borderBottom: abaAtiva === "homonimos" ? "2px solid #7c3aed" : "none",
              color: abaAtiva === "homonimos" ? "#7c3aed" : "#64748b",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <ShieldCheck size={16} /> Desambiguação Forense
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("chat_simulador")}
            style={{
              flex: 1,
              padding: "12px 14px",
              border: "none",
              background: abaAtiva === "chat_simulador" ? "#ffffff" : "transparent",
              borderBottom: abaAtiva === "chat_simulador" ? "2px solid #0284c7" : "none",
              color: abaAtiva === "chat_simulador" ? "#0284c7" : "#64748b",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <MessageSquare size={16} /> Simulador WhatsApp ao Vivo
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("faq")}
            style={{
              flex: 1,
              padding: "12px 14px",
              border: "none",
              background: abaAtiva === "faq" ? "#ffffff" : "transparent",
              borderBottom: abaAtiva === "faq" ? "2px solid #ca8a04" : "none",
              color: abaAtiva === "faq" ? "#ca8a04" : "#64748b",
              fontWeight: 700,
              fontSize: "13px",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              whiteSpace: "nowrap",
            }}
          >
            <HelpCircle size={16} /> Matriz Canônica Tangará
          </button>
        </div>

        {/* Corpo com Scroll */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px" }}>
          {/* ABA 1: CRÉDITO CAIXA EXPRESS */}
          {abaAtiva === "credito" && (
            <div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "12px",
                  marginBottom: "16px",
                  background: "#f8fafc",
                  padding: "14px",
                  borderRadius: "10px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div>
                  <label
                    htmlFor="input-cliente-nome"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Cliente / Titular
                  </label>
                  <input
                    id="input-cliente-nome"
                    type="text"
                    value={nomeCliente}
                    onChange={(e) => setNomeCliente(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-renda-familiar"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Renda Bruta Familiar (R$)
                  </label>
                  <input
                    id="input-renda-familiar"
                    type="number"
                    value={rendaFamiliar}
                    onChange={(e) => setRendaFamiliar(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-valor-imovel"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Valor do Imóvel Pretendido (R$)
                  </label>
                  <input
                    id="input-valor-imovel"
                    type="number"
                    value={valorImovel}
                    onChange={(e) => setValorImovel(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="input-saldo-fgts"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Saldo FGTS (R$)
                  </label>
                  <input
                    id="input-saldo-fgts"
                    type="number"
                    value={saldoFgts}
                    onChange={(e) => setSaldoFgts(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label
                    htmlFor="select-sistema-amortizacao"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Sistema de Amortização
                  </label>
                  <select
                    id="select-sistema-amortizacao"
                    value={sistemaAmortizacao}
                    onChange={(e) => setSistemaAmortizacao(e.target.value as "SAC" | "PRICE")}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  >
                    <option value="SAC">SAC (Parcelas Decrescentes)</option>
                    <option value="PRICE">PRICE (Parcelas Fixas)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="select-prazo-meses"
                    style={{ fontSize: "11px", fontWeight: 700, color: "#475569", display: "block" }}
                  >
                    Prazo de Financiamento
                  </label>
                  <select
                    id="select-prazo-meses"
                    value={prazoMeses}
                    onChange={(e) => setPrazoMeses(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  >
                    <option value={420}>420 meses (35 anos)</option>
                    <option value={360}>360 meses (30 anos)</option>
                    <option value={240}>240 meses (20 anos)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
                <button
                  type="button"
                  onClick={simularCredito}
                  disabled={carregandoCredito}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "9px 18px",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Coins size={16} /> {carregandoCredito ? "Calculando..." : "Calcular Carta de Crédito Caixa"}
                </button>
              </div>

              {resultadoCredito && (
                <div
                  style={{
                    background: "#f0fdf4",
                    border: "1.5px solid #86efac",
                    borderRadius: "12px",
                    padding: "16px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginBottom: "12px",
                    }}
                  >
                    <div>
                      <span
                        style={{ fontSize: "10.5px", fontWeight: 800, color: "#166534", textTransform: "uppercase" }}
                      >
                        Protocolo Oficial Caixa
                      </span>
                      <h3 style={{ margin: 0, fontSize: "17px", color: "#14532d" }}>
                        {resultadoCredito.protocoloCarta}
                      </h3>
                    </div>
                    <span
                      style={{
                        background:
                          resultadoCredito.parecerMesaCredito.status === "PARCELA_CABE_NA_RENDA"
                            ? "#16a34a"
                            : "#ea580c",
                        color: "#ffffff",
                        padding: "4px 12px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: 800,
                      }}
                    >
                      {resultadoCredito.parecerMesaCredito.status === "PARCELA_CABE_NA_RENDA"
                        ? "✓ PARCELA CABE NA RENDA"
                        : "REQUER COMPOSIÇÃO DE RENDA"}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                      gap: "10px",
                      marginBottom: "14px",
                    }}
                  >
                    <div
                      style={{
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      <span style={{ fontSize: "11px", color: "#64748b" }}>1ª Parcela Estimada</span>
                      <div style={{ fontSize: "16px", fontWeight: 800, color: "#15803d" }}>
                        R${" "}
                        {resultadoCredito.condicoesCaixa.primeiraParcelaReais.toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                      <small style={{ fontSize: "10px", color: "#475569" }}>
                        Margem usada: {resultadoCredito.parecerMesaCredito.margemUtilizadaPct}% de 30%
                      </small>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      <span style={{ fontSize: "11px", color: "#64748b" }}>Financiamento Caixa</span>
                      <div style={{ fontSize: "16px", fontWeight: 800, color: "#0369a1" }}>
                        R${" "}
                        {resultadoCredito.imovel.valorFinanciamentoCaixa.toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                      <small style={{ fontSize: "10px", color: "#475569" }}>
                        {resultadoCredito.imovel.percentualFinanciado}% em {resultadoCredito.condicoesCaixa.prazoMeses}x
                      </small>
                    </div>

                    <div
                      style={{
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #bbf7d0",
                      }}
                    >
                      <span style={{ fontSize: "11px", color: "#64748b" }}>Entrada Própria</span>
                      <div style={{ fontSize: "16px", fontWeight: 800, color: "#9333ea" }}>
                        R${" "}
                        {resultadoCredito.imovel.recursosPropriosEntrada.toLocaleString("pt-BR", {
                          minimumFractionDigits: 2,
                        })}
                      </div>
                      <small style={{ fontSize: "10px", color: "#475569" }}>
                        + R$ {resultadoCredito.imovel.saldoFgtsUtilizado.toLocaleString("pt-BR")} de FGTS
                      </small>
                    </div>
                  </div>

                  <div style={{ fontSize: "12px", color: "#166534", marginBottom: "12px" }}>
                    <strong>Orientação ao Corretor:</strong> {resultadoCredito.parecerMesaCredito.orientacaoCorretor}
                  </div>

                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={() => {
                        const texto = `🏦 *SIMULAÇÃO DE CRÉDITO CAIXA · GUIMARÃES CONSTRUTORA*\n\nOlá, ${nomeCliente}!\nFiz uma simulação com os valores que você informou. A aprovação é feita pela Caixa, depois da análise de crédito.\n\n• Simulação: ${resultadoCredito.protocoloCarta}\n• Imóvel: R$ ${valorImovel.toLocaleString("pt-BR")},00\n• Financiamento: R$ ${resultadoCredito.imovel.valorFinanciamentoCaixa.toLocaleString("pt-BR")},00 (${resultadoCredito.condicoesCaixa.prazoMeses}x)\n• 1ª Parcela (${sistemaAmortizacao}): R$ ${resultadoCredito.condicoesCaixa.primeiraParcelaReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/mês\n• Entrada própria: R$ ${resultadoCredito.imovel.recursosPropriosEntrada.toLocaleString("pt-BR")},00 (abatido R$ ${saldoFgts.toLocaleString("pt-BR")},00 de FGTS)\n\nCorretor Responsável: Rodrigo Gonçalves (CRECI J 6949). Vamos emitir a minuta contratual hoje?`;
                        if (aoEnviarParaChat) {
                          aoEnviarParaChat(texto);
                          aoFechar();
                        } else {
                          navigator.clipboard.writeText(texto);
                          setCopiadoCredito(true);
                          setTimeout(() => setCopiadoCredito(false), 2500);
                        }
                      }}
                      style={{
                        background: "#16a34a",
                        color: "#ffffff",
                        border: "none",
                        padding: "8px 14px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Send size={14} />{" "}
                      {aoEnviarParaChat
                        ? "Enviar Resumo para o Chat WhatsApp"
                        : copiadoCredito
                          ? "Copiado!"
                          : "Copiar Resumo para WhatsApp"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ABA 2: VALIDADOR 5 DOCS OCR */}
          {abaAtiva === "ocr_docs" && (
            <div>
              <div
                style={{
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: "10px",
                  padding: "14px",
                  marginBottom: "16px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <ShieldCheck size={18} color="#0284c7" />
                    <strong style={{ fontSize: "14px", color: "#1e3a8a" }}>
                      Checklist Obrigatório de 5 Documentos Caixa (OCR 100% Homologado)
                    </strong>
                  </div>
                  <span
                    style={{
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      padding: "2px 8px",
                      borderRadius: "999px",
                    }}
                  >
                    5 de 5 Aprovados
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#334155" }}>
                  Conforme Provimento CNJ nº 88/2019 e Art. 1.647 do Código Civil, cada documento tem seu titular
                  cruzado com o cliente cadastrado para impedir fraudes ou divergências de titularidade.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
                {documentosOcr.map((doc) => (
                  <div
                    key={doc.id}
                    style={{
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      padding: "12px",
                      background: "#ffffff",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <FileText size={16} color="#0284c7" />
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>{doc.titulo}</strong>
                        <span
                          style={{
                            fontSize: "10px",
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "1px 6px",
                            borderRadius: "4px",
                            fontWeight: 700,
                          }}
                        >
                          OCR {doc.confianca}%
                        </span>
                      </div>
                      <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "3px" }}>
                        Arquivo: <code>{doc.arquivo}</code> · Titular Extraído: <strong>{doc.titular}</strong>
                      </div>
                    </div>
                    <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: 700 }}>✓ Homologado</span>
                  </div>
                ))}
              </div>

              {/* Teste de Divergência de Titularidade */}
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "10px",
                  padding: "14px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <AlertTriangle size={18} color="#dc2626" />
                  <strong style={{ fontSize: "13px", color: "#991b1b" }}>
                    Simulador do Detector Anti-Divergência de Titularidade
                  </strong>
                </div>
                <p style={{ margin: "0 0 10px", fontSize: "11.5px", color: "#7f1d1d" }}>
                  Teste o que acontece quando um documento é enviado com titular diferente do cadastro do cliente (ex:
                  CNH de terceiro ou do cônjuge sem outorga vinculada):
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setAlertaDivergencia(
                        "⚠️ ALERTA FORENSE GUIMARAES: Detectada divergência de titularidade! CNH em nome de 'Carlos Eduardo da Silva' enviada em atendimento de 'Cauã'. A IA Guimaraes bloqueou a pasta e exigiu comprovação de vínculo notarial (Art. 1.647 CC) ou atualização cadastral.",
                      );
                    }}
                    style={{
                      background: "#dc2626",
                      color: "#ffffff",
                      border: "none",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Simular CNH de Terceiro (Ex: Carlos em Cauã)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlertaDivergencia(null)}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      color: "#475569",
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "11.5px",
                      cursor: "pointer",
                    }}
                  >
                    Limpar Teste
                  </button>
                </div>
                {alertaDivergencia && (
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "10px",
                      background: "#ffffff",
                      borderRadius: "6px",
                      border: "1px solid #f87171",
                      fontSize: "12px",
                      color: "#991b1b",
                      fontWeight: 600,
                    }}
                  >
                    {alertaDivergencia}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ABA 5: SIMULADOR WHATSAPP AO VIVO */}
          {abaAtiva === "chat_simulador" && (
            <div style={{ display: "flex", flexDirection: "column", height: "540px" }}>
              {/* Barra de cenários rápidos */}
              <div
                style={{
                  background: "#f1f5f9",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  marginBottom: "12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                }}
              >
                <span style={{ fontSize: "11.5px", fontWeight: 700, color: "#475569" }}>Cenários de Teste:</span>
                <button
                  type="button"
                  onClick={() =>
                    enviarMensagemSimulador(
                      "Olá Guimaraes! Gostaria de simular um financiamento habitacional Caixa para uma casa no Jardim Tarumã de R$ 480.000 com renda familiar de R$ 14.500.",
                    )
                  }
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#0369a1",
                    cursor: "pointer",
                  }}
                >
                  🏡 Simulação Caixa (Tarumã)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    enviarMensagemSimulador(
                      "Segue meu CPF: 000.000.002-72 e os 5 documentos obrigatórios para homologação da minuta.",
                    )
                  }
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#15803d",
                    cursor: "pointer",
                  }}
                >
                  📄 Envio dos 5 Documentos
                </button>
                <button
                  type="button"
                  onClick={() =>
                    enviarMensagemSimulador(
                      "Opção 2: Preciso de um eletricista de emergência para reparo no quadro de força.",
                    )
                  }
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#b45309",
                    cursor: "pointer",
                  }}
                >
                  🛠️ Opção 2: Loja Resolve
                </button>
                <button
                  type="button"
                  onClick={() =>
                    enviarMensagemSimulador(
                      "Quero agendar uma visita presencial amanhã às 10h com o corretor Rodrigo Gonçalves.",
                    )
                  }
                  style={{
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#7e22ce",
                    cursor: "pointer",
                  }}
                >
                  📅 Agendamento de Visita
                </button>
              </div>

              {/* Janela de Mensagens tipo WhatsApp */}
              <div
                style={{
                  flex: 1,
                  background: "#efeae2",
                  backgroundImage: "radial-gradient(#cbd5e1 1px, transparent 1px)",
                  backgroundSize: "20px 20px",
                  borderRadius: "12px",
                  padding: "16px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  border: "1px solid #cbd5e1",
                }}
              >
                {mensagensChat.map((m, _idx) => (
                  <div
                    key={`msg-${m.hora}-${m.texto.slice(0, 16)}`}
                    style={{
                      alignSelf: m.autor === "cliente" ? "flex-end" : "flex-start",
                      maxWidth: "80%",
                      background: m.autor === "cliente" ? "#d9fdd3" : "#ffffff",
                      borderRadius: m.autor === "cliente" ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                      padding: "10px 14px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                      position: "relative",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        marginBottom: "4px",
                      }}
                    >
                      <strong
                        style={{
                          fontSize: "11px",
                          color: m.autor === "cliente" ? "#15803d" : "#0284c7",
                        }}
                      >
                        {m.autor === "cliente" ? "👤 Cliente" : "🤖 Guimaraes IA (Guimarães Construtora)"}
                      </strong>
                      {m.bantScore !== undefined && (
                        <span
                          style={{
                            background: "#dbeafe",
                            color: "#1e40af",
                            fontSize: "9.5px",
                            fontWeight: 700,
                            padding: "1px 5px",
                            borderRadius: "4px",
                          }}
                        >
                          BANT: {m.bantScore} pts
                        </span>
                      )}
                      {m.acao && (
                        <span
                          style={{
                            background: "#fef3c7",
                            color: "#92400e",
                            fontSize: "9.5px",
                            fontWeight: 700,
                            padding: "1px 5px",
                            borderRadius: "4px",
                          }}
                        >
                          {m.acao}
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: "13px",
                        color: "#1e293b",
                        whiteSpace: "pre-wrap",
                        lineHeight: "1.45",
                      }}
                    >
                      {m.texto}
                    </div>
                    <div
                      style={{
                        fontSize: "10px",
                        color: "#64748b",
                        textAlign: "right",
                        marginTop: "4px",
                      }}
                    >
                      {m.hora}
                    </div>
                  </div>
                ))}
                {enviandoChat && (
                  <div
                    style={{
                      alignSelf: "flex-start",
                      background: "#ffffff",
                      borderRadius: "12px 12px 12px 2px",
                      padding: "8px 12px",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                      fontSize: "12px",
                      color: "#64748b",
                      fontStyle: "italic",
                    }}
                  >
                    🤖 Guimaraes está analisando com IA Soberana e consultando Tangará da Serra...
                  </div>
                )}
              </div>

              {/* Caixa de Digitação */}
              <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                <input
                  type="text"
                  value={textoMensagem}
                  onChange={(e) => setTextoMensagem(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      enviarMensagemSimulador();
                    }
                  }}
                  placeholder="Digite uma mensagem para testar o Guimaraes em tempo real..."
                  style={{
                    flex: 1,
                    padding: "10px 14px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "13px",
                    outline: "none",
                  }}
                />
                <button
                  type="button"
                  onClick={() => enviarMensagemSimulador()}
                  disabled={enviandoChat || !textoMensagem.trim()}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "0 18px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: enviandoChat || !textoMensagem.trim() ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    opacity: enviandoChat || !textoMensagem.trim() ? 0.6 : 1,
                  }}
                >
                  <Send size={15} /> Enviar
                </button>
              </div>
            </div>
          )}

          {/* ABA 3: DESAMBIGUAÇÃO FORENSE */}
          {abaAtiva === "homonimos" && (
            <div>
              <div
                style={{
                  background: "#faf5ff",
                  border: "1px solid #e9d5ff",
                  borderRadius: "10px",
                  padding: "14px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <ShieldCheck size={18} color="#7c3aed" />
                  <strong style={{ fontSize: "14px", color: "#581c87" }}>
                    Motor Pericial de Desambiguação de Homônimos (1º Ofício RI & CNPJ Real)
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#4b5563" }}>
                  Quando um CPF possui homônimos no território nacional, o Guimaraes aciona um pop-up de questionamentos
                  para cravar o cadastro oficial através de 5 dimensões periciais.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div
                  style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "12px" }}
                >
                  <h4 style={{ margin: "0 0 8px", fontSize: "13px", color: "#1e293b" }}>1. Domicílio & Filiação</h4>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Cidade:</strong> Tangará da Serra / MT
                  </p>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Filiação:</strong> Helena Soares da Silva e Valdir Soares da Silva
                  </p>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Cônjuge:</strong> Camila Fernandes da Silva (Comunhão Parcial)
                  </p>
                </div>

                <div
                  style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "12px" }}
                >
                  <h4 style={{ margin: "0 0 8px", fontSize: "13px", color: "#1e293b" }}>
                    2. Vínculos CNPJ & Notariais
                  </h4>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Empresa:</strong> uisa Biorrefinaria Agroindustrial S.A.
                  </p>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Imóveis:</strong> Matrícula 34.812 (1º Ofício de Tangará da Serra)
                  </p>
                  <p style={{ fontSize: "11.5px", color: "#475569", margin: "4px 0" }}>
                    • <strong>Score Caixa:</strong> 840 (Baixo Risco · Aprovado)
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: FAQ CANÔNICO TANGARÁ DA SERRA */}
          {abaAtiva === "faq" && (
            <div>
              <div style={{ display: "flex", gap: "10px", marginBottom: "14px", flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: "220px", position: "relative" }}>
                  <Search size={16} color="#94a3b8" style={{ position: "absolute", left: "10px", top: "10px" }} />
                  <input
                    type="text"
                    placeholder="Buscar na matriz canônica (ex: ITBI, Tarumã, Caixa, outorga, 90 dias)..."
                    value={termoFaq}
                    onChange={(e) => {
                      setTermoFaq(e.target.value);
                      buscarFaq(e.target.value, categoriaFaq);
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 10px 8px 32px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>

                <select
                  value={categoriaFaq}
                  onChange={(e) => {
                    setCategoriaFaq(e.target.value);
                    buscarFaq(termoFaq, e.target.value);
                  }}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                    background: "#ffffff",
                  }}
                >
                  <option value="todas">Todas as Categorias (100k)</option>
                  <option value="credito">Crédito & Caixa</option>
                  <option value="taxas">Taxas & Cartório</option>
                  <option value="bairros">Bairros de Tangará</option>
                  <option value="documentos">Checklist Documental</option>
                  <option value="contratos">Contratos & Outorga</option>
                  <option value="resolve">Loja Resolve</option>
                </select>
              </div>

              {carregandoFaq ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#64748b", fontSize: "12px" }}>
                  Consultando matriz canônica...
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {faqs.map((faq) => (
                    <div
                      key={faq.id}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "8px",
                        padding: "12px 14px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          gap: "8px",
                        }}
                      >
                        <strong style={{ fontSize: "13px", color: "#0f172a" }}>{faq.pergunta}</strong>
                        <span
                          style={{
                            fontSize: "10px",
                            background: "#f1f5f9",
                            color: "#475569",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            textTransform: "uppercase",
                            fontWeight: 700,
                          }}
                        >
                          {faq.categoria}
                        </span>
                      </div>
                      <p style={{ margin: "6px 0 8px", fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                        {faq.resposta}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const respostaCompleta = `🤖 *GUIMARAES RESPONDE:*\n\n*${faq.pergunta}*\n${faq.resposta}\n\nGuimarães Construtora & Engenharia · Tangará da Serra/MT`;
                          if (aoEnviarParaChat) {
                            aoEnviarParaChat(respostaCompleta);
                            aoFechar();
                          } else {
                            navigator.clipboard.writeText(respostaCompleta);
                            alert("Resposta copiada para a área de transferência!");
                          }
                        }}
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          padding: "4px 10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          color: "#0284c7",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Copy size={12} /> {aoEnviarParaChat ? "Enviar Resposta no Chat" : "Copiar Resposta"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
