import { Calculator, CheckCircle2, CreditCard, MapPin, MessageCircle, Search, Trash2, X, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import ModalCheckoutPagamentos from "../components/ModalCheckoutPagamentos";
import { buscarCatalogo, type ItemCatalogoFiscal } from "../lib/catalogoObras";
import { consultarCepBrasil, formatarCep, type ResultadoCep } from "../lib/cepsBrasil";
import { BAIRROS_TANGARA, buscarBairroPorCepTangara } from "../lib/cepsTangara";
import { reais } from "../lib/formato";
import { carregarSinapiResolve, sinapiParaItemCatalogo } from "../lib/resolveApi";
import { adicionarOrdemManualErp, TECNICO_A_DEFINIR, TECNICOS_TANGARA } from "../lib/resolveStorage";

interface ModalOrcamentoBalcaoProps {
  aoFechar: () => void;
  aoSucesso?: (msg: string) => void;
  aberto?: boolean;
  aoGerarOs?: (os: unknown) => void;
}

export default function ModalOrcamentoBalcaoWhatsappErpKytto({
  aoFechar,
  aoSucesso,
  aberto = true,
  aoGerarOs,
}: ModalOrcamentoBalcaoProps) {
  // PRIMEIRA LINHA: CEP e Localização Nacional
  const [cep, setCep] = useState("78300-000");
  const [carregandoCep, setCarregandoCep] = useState(false);
  const [dadosCep, setDadosCep] = useState<ResultadoCep | null>(null);
  const [cidadeUf, setCidadeUf] = useState("Tangará da Serra - MT");

  // Dados do Cliente
  const [clienteNome, setClienteNome] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [bairro, setBairro] = useState(BAIRROS_TANGARA[0]?.nome || "Centro");
  const [endereco, setEndereco] = useState("");
  const [numeroResidencia, setNumeroResidencia] = useState("");
  const [tipoImovel, setTipoImovel] = useState<"Casa" | "Apartamento" | "Comércio" | "Condomínio">("Casa");
  const [tecnicoDesignado, setTecnicoDesignado] = useState(TECNICOS_TANGARA[0]?.nome || TECNICO_A_DEFINIR.nome);
  const [prioridade, setPrioridade] = useState<"normal" | "urgente" | "imediato_24h">("normal");

  // Modal de Meios de Pagamento
  const [modalCheckoutAberto, setModalCheckoutAberto] = useState(false);

  // Itens do orçamento
  const [itensOrcamento, setItensOrcamento] = useState<
    Array<{ id: string; titulo: string; tipo: "servico" | "material"; valor: number; qtd: number }>
  >([
    {
      id: "srv-inicial",
      titulo: "Visita Técnica Diagnóstica & Avaliação em Tangará da Serra",
      tipo: "servico",
      valor: 80,
      qtd: 1,
    },
  ]);

  // Busca rápida nos 7.501 itens
  const [buscaAcervo, setBuscaAcervo] = useState("");
  const [resultadosAcervo, setResultadosAcervo] = useState<ItemCatalogoFiscal[]>([]);
  const [itensCarregados, setItensCarregados] = useState<ItemCatalogoFiscal[]>([]);
  const [buscando, setBuscando] = useState(false);

  // Função para consultar qualquer CEP do Brasil
  const handleConsultarCep = async (cepDigitado: string) => {
    const limpo = cepDigitado.replace(/\D/g, "");
    setCep(formatarCep(cepDigitado));

    if (limpo.length === 8) {
      setCarregandoCep(true);
      try {
        const resultado = await consultarCepBrasil(limpo);
        setDadosCep(resultado);
        setCidadeUf(`${resultado.localidade} - ${resultado.uf}`);

        if (resultado.logradouro && !endereco) {
          setEndereco(resultado.logradouro);
        }

        // Se for Tangará da Serra, casar com o bairro do banco oficial de TGA
        if (resultado.localidade.toLowerCase().includes("tangará") || resultado.uf === "MT") {
          const bairroTga = buscarBairroPorCepTangara(limpo);
          if (bairroTga) {
            setBairro(bairroTga.nome);
          } else if (resultado.bairro) {
            setBairro(resultado.bairro);
          }
        } else if (resultado.bairro) {
          setBairro(resultado.bairro);
        }
      } catch (err) {
        console.error("Erro ao consultar CEP:", err);
      } finally {
        setCarregandoCep(false);
      }
    }
  };

  // Tabela SINAPI vigente carregada pela equipe no servidor, sob demanda (vazia antes da primeira carga).
  const carregarAcervoSeNecessario = async () => {
    if (itensCarregados.length > 0) return itensCarregados;
    try {
      setBuscando(true);
      const { referencia, itens } = await carregarSinapiResolve();
      const dados = referencia ? itens.map((i) => sinapiParaItemCatalogo(i, referencia)) : [];
      setItensCarregados(dados);
      return dados;
    } catch (_e) {
      return [];
    } finally {
      setBuscando(false);
    }
  };

  const handleBuscarAcervo = async (termo: string) => {
    setBuscaAcervo(termo);
    if (termo.trim().length < 2) {
      setResultadosAcervo([]);
      return;
    }
    const acervo = await carregarAcervoSeNecessario();
    const res = buscarCatalogo(acervo, termo, { limite: 8 });
    setResultadosAcervo(res.map((r) => r.item));
  };

  const adicionarItemDoAcervo = (item: ItemCatalogoFiscal) => {
    const valorSugerido = item.preco > 0 ? item.preco : 120;
    setItensOrcamento((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        titulo: item.desc,
        tipo: item.tipo,
        valor: valorSugerido,
        qtd: 1,
      },
    ]);
    setBuscaAcervo("");
    setResultadosAcervo([]);
  };

  const removerItem = (idx: number) => {
    setItensOrcamento((prev) => prev.filter((_, i) => i !== idx));
  };

  const alterarQtd = (idx: number, delta: number) => {
    setItensOrcamento((prev) => prev.map((it, i) => (i === idx ? { ...it, qtd: Math.max(1, it.qtd + delta) } : it)));
  };

  const alterarValor = (idx: number, novoValor: number) => {
    setItensOrcamento((prev) => prev.map((it, i) => (i === idx ? { ...it, valor: Math.max(0, novoValor) } : it)));
  };

  // Cálculos financeiros com base no bairro / deslocamento de Tangará
  const subtotal = useMemo(() => itensOrcamento.reduce((acc, it) => acc + it.valor * it.qtd, 0), [itensOrcamento]);
  const infoBairroTga =
    BAIRROS_TANGARA.find((b) => b.nome.toLowerCase() === bairro.toLowerCase()) || BAIRROS_TANGARA[0]!;
  const deslocamento = infoBairroTga ? infoBairroTga.taxaDeslocamento : 0;
  const total = subtotal + deslocamento;
  const valorPixAVista = Math.round(total * 0.95);
  const valorCartao3x = Math.round(total / 3);

  // 1. Gerar e Enviar Proposta via WhatsApp
  const handleEnviarWhatsapp = () => {
    if (!clienteTelefone) {
      alert("Informe o telefone/WhatsApp do cliente.");
      return;
    }
    const telFormatado = clienteTelefone.replace(/\D/g, "");
    const telefoneFinal = telFormatado.length <= 11 ? `55${telFormatado}` : telFormatado;

    const textoMensagem = `🛠️ *RESOLVE GUIMARÃES · MARIDO DE ALUGUEL & OBRAS*
📍 *Tangará da Serra - MT* · Atendimento Oficial

Olá, *${clienteNome || "Prezado(a) Cliente"}*! Segue a proposta detalhada para seu atendimento:

📍 *Localização:* CEP ${cep} · ${bairro} (${cidadeUf})
🏠 *Endereço:* ${endereco}${numeroResidencia ? `, Nº ${numeroResidencia}` : ""}
⏱️ *Prioridade:* ${prioridade.toUpperCase()}
👨‍🔧 *Técnico Especialista:* ${tecnicoDesignado}

📋 *Serviços & Materiais Inclusos:*
${itensOrcamento.map((it, i) => `▪️ ${i + 1}. ${it.titulo} (${it.qtd}x) - *${reais(it.valor * it.qtd)}*`).join("\n")}
${deslocamento > 0 ? `🚗 Deslocamento da Viatura (${bairro}): *${reais(deslocamento)}*\n` : "🚗 Deslocamento: *Isento*\n"}
💰 *VALOR TOTAL:* *${reais(total)}*
⚡ *PIX À VISTA (5% Desconto):* *${reais(valorPixAVista)}*
💳 *Cartão de Crédito:* Até 3x de *${reais(valorCartao3x)}* sem juros (ou até 12x)
📄 *Boleto / Faturado B2B:* Disponível para condomínios e empresas

🛡️ *Garantia Formal de 90 Dias* com emissão de Certificado e Laudo Técnico.
Para aprovar e agendar o deslocamento imediato da viatura, responda com *SIM*!`;

    const url = `https://api.whatsapp.com/send?phone=${telefoneFinal}&text=${encodeURIComponent(textoMensagem)}`;
    window.open(url, "_blank");
    if (aoSucesso) aoSucesso(`Proposta enviada com sucesso para o WhatsApp de ${clienteNome || "cliente"}!`);
  };

  // 2. Converter em OS e Despachar para Viatura
  const handleDespacharOs = () => {
    if (!clienteNome || !clienteTelefone) {
      alert("Preencha o nome e WhatsApp do cliente para despachar a OS.");
      return;
    }
    const enderecoCompleto = `${endereco}${numeroResidencia ? `, Nº ${numeroResidencia}` : ""}`;
    const descricaoCompleta = itensOrcamento.map((it) => `${it.qtd}x ${it.titulo}`).join(" + ");
    const novaOs = adicionarOrdemManualErp({
      clienteNome,
      clienteTelefone,
      tipoImovel,
      endereco: enderecoCompleto || `Atendimento em ${bairro} (CEP: ${cep})`,
      bairro,
      descricao: descricaoCompleta,
      valorTotal: total,
      prioridade,
      tecnicoNome: tecnicoDesignado,
    });

    if (aoGerarOs) {
      aoGerarOs(novaOs);
    }
    if (aoSucesso) {
      aoSucesso(`Ordem de Serviço ${novaOs.numeroOs} despachada com sucesso para ${tecnicoDesignado}!`);
    }
    aoFechar();
  };

  if (!aberto) return null;

  return (
    <>
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          background: "rgba(15, 23, 42, 0.75)",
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
            borderRadius: "14px",
            width: "100%",
            maxWidth: "920px",
            maxHeight: "92vh",
            overflowY: "auto",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Topo */}
          <div
            style={{
              padding: "16px 24px",
              background: "linear-gradient(135deg, #091e3a 0%, #0c4a6e 100%)",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderTopLeftRadius: "14px",
              borderTopRightRadius: "14px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <Calculator size={22} color="#38bdf8" />
              <div>
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 800 }}>
                  Orçamento Express & Atendimento Balcão WhatsApp
                </h3>
                <p style={{ margin: 0, fontSize: "12px", color: "#94a3b8" }}>
                  Consulta Completa a 100% dos CEPs do Brasil, Acervo de 7.501 Itens e Meios de Pagamento Integrados.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={aoFechar}
              style={{ background: "transparent", border: "none", color: "#94a3b8", cursor: "pointer" }}
            >
              <X size={22} />
            </button>
          </div>

          {/* Corpo do formulário */}
          <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
            {/* PRIMEIRA LINHA OBRIGATÓRIA: CEP DO BRASIL COMPLETO COM AUTOCOMPLETE */}
            <div
              style={{
                background: "#f0f9ff",
                border: "1px solid #FED7AA",
                borderRadius: "10px",
                padding: "14px 18px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <MapPin size={16} color="#0284c7" />
                  <span style={{ fontSize: "12px", fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
                    1ª Linha: CEP do Imóvel (100% dos CEPs do Brasil com Autocomplete)
                  </span>
                </div>
                {carregandoCep && (
                  <span style={{ fontSize: "11px", color: "#0284c7", fontWeight: 700 }}>
                    Consultando CEP no Brasil (ViaCEP/BrasilAPI/AwesomeAPI)...
                  </span>
                )}
                {dadosCep && !carregandoCep && (
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#16a34a",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={13} /> {cidadeUf} ({dadosCep.provedor})
                  </span>
                )}
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "180px 1.5fr 1.2fr 1fr",
                  gap: "10px",
                  alignItems: "center",
                }}
              >
                <div>
                  <input
                    type="text"
                    placeholder="78300-000"
                    maxLength={9}
                    value={cep}
                    onChange={(e) => handleConsultarCep(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "6px",
                      border: "2px solid #0284c7",
                      fontSize: "14px",
                      fontWeight: 800,
                      color: "#0f172a",
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  />
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="Logradouro / Rua / Avenida"
                    value={endereco}
                    onChange={(e) => setEndereco(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  />
                </div>

                <div>
                  <select
                    value={bairro}
                    onChange={(e) => setBairro(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  >
                    {BAIRROS_TANGARA.map((b) => (
                      <option key={b.nome} value={b.nome}>
                        {b.nome} ({b.taxaDeslocamento > 0 ? `+${reais(b.taxaDeslocamento)}` : "Frete Grátis"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <input
                    type="text"
                    placeholder="Nº / Complemento"
                    value={numeroResidencia}
                    onChange={(e) => setNumeroResidencia(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Dados do Cliente e Operação */}
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1.1fr 1fr 1fr 1fr", gap: "12px" }}>
              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                >
                  Nome do Cliente *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Dra. Mariana Vasconcelos"
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                >
                  WhatsApp / Celular *
                </label>
                <input
                  type="text"
                  placeholder="(65) 99988-1234"
                  value={clienteTelefone}
                  onChange={(e) => setClienteTelefone(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                >
                  Tipo de Imóvel
                </label>
                <select
                  value={tipoImovel}
                  onChange={(e) => setTipoImovel(e.target.value as "Casa" | "Apartamento" | "Comércio" | "Condomínio")}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    background: "#ffffff",
                  }}
                >
                  <option value="Casa">Casa</option>
                  <option value="Apartamento">Apartamento</option>
                  <option value="Comércio">Comércio / Loja</option>
                  <option value="Condomínio">Condomínio Residencial</option>
                </select>
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                >
                  Viatura & Técnico Alocado
                </label>
                <select
                  value={tecnicoDesignado}
                  onChange={(e) => setTecnicoDesignado(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    background: "#ffffff",
                  }}
                >
                  {(TECNICOS_TANGARA.length > 0 ? TECNICOS_TANGARA : [TECNICO_A_DEFINIR]).map((t) => (
                    <option key={t.id} value={t.nome}>
                      {t.nome} {t.veiculo ? `(${t.veiculo.split(" ")[0]})` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#334155", marginBottom: 4 }}
                >
                  Urgência / Prioridade
                </label>
                <select
                  value={prioridade}
                  onChange={(e) => setPrioridade(e.target.value as "normal" | "urgente" | "imediato_24h")}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    background: "#ffffff",
                  }}
                >
                  <option value="normal">Normal (Agendada)</option>
                  <option value="urgente">Urgente (Mesmo Dia)</option>
                  <option value="imediato_24h">Imediato 24h (Plantão)</option>
                </select>
              </div>
            </div>

            {/* Busca Rápida no Acervo de 7.501 Itens */}
            <div
              style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#091e3a", textTransform: "uppercase" }}>
                  Adicionar Serviço ou Material do Acervo (7.501 Itens SINAPI/TCPO)
                </span>
                {buscando && <span style={{ fontSize: "11px", color: "#0284c7" }}>Buscando acervo...</span>}
              </div>
              <div style={{ position: "relative" }}>
                <Search size={16} color="#94a3b8" style={{ position: "absolute", left: 12, top: 11 }} />
                <input
                  type="text"
                  placeholder="Digite para buscar: chuveiro, split, bomba, fechadura, torneira, disjuntor, drywall..."
                  value={buscaAcervo}
                  onChange={(e) => handleBuscarAcervo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 36px",
                    borderRadius: "7px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              {/* Lista suspensa de resultados do acervo */}
              {resultadosAcervo.length > 0 && (
                <div
                  style={{
                    marginTop: 6,
                    maxHeight: "180px",
                    overflowY: "auto",
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                  }}
                >
                  {resultadosAcervo.map((item) => (
                    <div
                      key={item.cod}
                      style={{
                        padding: "8px 12px",
                        borderBottom: "1px solid #f1f5f9",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "12px",
                      }}
                    >
                      <div>
                        <strong style={{ color: "#091e3a" }}>{item.desc}</strong>
                        <span style={{ color: "#64748b", marginLeft: 8, fontSize: "11px" }}>
                          NCM: {item.ncm} · {item.cat}
                        </span>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontWeight: 700, color: "#166534" }}>
                          {item.preco > 0 ? reais(item.preco) : "R$ 120,00"}
                        </span>
                        <button
                          type="button"
                          onClick={() => adicionarItemDoAcervo(item)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "3px 8px",
                            fontSize: "11px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          + Adicionar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tabela de Itens Inclusos na Proposta */}
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 800, color: "#091e3a", marginBottom: 6 }}>
                Itens da Proposta / Orçamento ({itensOrcamento.length})
              </label>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "8px 10px" }}>Item / Discriminação</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", width: "90px" }}>Qtd</th>
                    <th style={{ padding: "8px 10px", textAlign: "right", width: "110px" }}>Valor Unit.</th>
                    <th style={{ padding: "8px 10px", textAlign: "right", width: "110px" }}>Total</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", width: "40px" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {itensOrcamento.map((it, idx) => (
                    <tr key={it.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 600, color: "#0f172a" }}>{it.titulo}</td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => alterarQtd(idx, -1)}
                            style={{
                              background: "#e2e8f0",
                              border: "none",
                              borderRadius: "4px",
                              width: "20px",
                              height: "20px",
                              cursor: "pointer",
                              fontWeight: 700,
                            }}
                          >
                            -
                          </button>
                          <span>{it.qtd}</span>
                          <button
                            type="button"
                            onClick={() => alterarQtd(idx, 1)}
                            style={{
                              background: "#e2e8f0",
                              border: "none",
                              borderRadius: "4px",
                              width: "20px",
                              height: "20px",
                              cursor: "pointer",
                              fontWeight: 700,
                            }}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right" }}>
                        <input
                          type="number"
                          value={it.valor}
                          onChange={(e) => alterarValor(idx, Number(e.target.value))}
                          style={{
                            width: "80px",
                            textAlign: "right",
                            padding: "4px 6px",
                            borderRadius: "4px",
                            border: "1px solid #cbd5e1",
                            fontSize: "12px",
                          }}
                        />
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                        {reais(it.valor * it.qtd)}
                      </td>
                      <td style={{ padding: "8px 10px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => removerItem(idx)}
                          style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer" }}
                          title="Remover item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Resumo de Valores */}
            <div
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: "12px", color: "#166534" }}>
                  Subtotal: <strong>{reais(subtotal)}</strong> · Deslocamento ({bairro}):{" "}
                  <strong>{deslocamento > 0 ? reais(deslocamento) : "Isento"}</strong>
                </div>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#14532d", marginTop: 2 }}>
                  Total: {reais(total)} ·{" "}
                  <span style={{ color: "#16a34a", fontSize: "15px" }}>Pix à Vista (-5%): {reais(valorPixAVista)}</span>
                </div>
              </div>
              <div style={{ fontSize: "12px", color: "#166534", textAlign: "right" }}>
                Ou em até <strong>3x sem juros de {reais(valorCartao3x)}</strong> ou 12x
              </div>
            </div>

            {/* Botões de Ação */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 4,
              }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => setModalCheckoutAberto(true)}
                  style={{
                    background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    boxShadow: "0 2px 6px rgba(22, 163, 74, 0.25)",
                  }}
                >
                  <CreditCard size={17} /> Pagar / Quitar Agora (Pix, Cartão, Boleto)
                </button>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={aoFechar}
                  style={{
                    background: "transparent",
                    border: "1px solid #cbd5e1",
                    padding: "10px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                    color: "#64748b",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleEnviarWhatsapp}
                  style={{
                    background: "#25d366",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 20px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <MessageCircle size={17} /> Enviar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={handleDespacharOs}
                  style={{
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    padding: "10px 22px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Zap size={17} /> Despachar Viatura & Criar OS
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de Pagamento Integrado */}
      {modalCheckoutAberto && (
        <ModalCheckoutPagamentos
          aberto={modalCheckoutAberto}
          aoFechar={() => setModalCheckoutAberto(false)}
          valorTotal={total}
          clienteNome={clienteNome || "Cliente Balcão"}
          clienteTelefone={clienteTelefone || "(65) 99988-1234"}
          numeroOs={`ORC-${Date.now().toString().slice(-6)}`}
          descricaoServico={itensOrcamento.map((i) => i.titulo).join(", ")}
          aoConcluirPagamento={({ forma, valorPago, nsu }) => {
            if (aoSucesso) {
              aoSucesso(
                `Pagamento de ${reais(valorPago)} via ${forma.toUpperCase()} concluído com sucesso! (NSU: ${nsu})`,
              );
            }
          }}
        />
      )}
    </>
  );
}
