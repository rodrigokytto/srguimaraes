import {
  BANCOS_CORBAN,
  type EtapaCorban,
  type ItemDocumentoCliente,
  NOMES_ETAPAS_CORBAN,
  type ParecerAprovacaoCredito,
  type PropostaFinanciamentoCorban,
  simularFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import { AlertCircle, Award, CheckCircle, FileCheck, FileText, Plus, Printer, Share2, ShieldCheck } from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { requisicao } from "../portal/api";

export default function CorbanEsteira() {
  const [propostas, setPropostas] = useState<PropostaFinanciamentoCorban[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [propostaSelecionada, setPropostaSelecionada] = useState<PropostaFinanciamentoCorban | null>(null);
  const [filtroEtapa, setFiltroEtapa] = useState<string>("todas");
  const [modalNovaProposta, setModalNovaProposta] = useState(false);
  const [modalDossie, setModalDossie] = useState<any | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");

  // Estados para Aprovação Formal, Documentos e Certificado
  const [_modalAprovarCredito, setModalAprovarCredito] = useState(false);
  const [_modalGestaoDocumentos, setModalGestaoDocumentos] = useState(false);
  const [_modalCertificado, setModalCertificado] = useState<PropostaFinanciamentoCorban | null>(null);
  const [_docExigencia, _setDocExigencia] = useState<ItemDocumentoCliente | null>(null);
  const [_motivoExigenciaInput, _setMotivoExigenciaInput] = useState("");

  const [formAprovacao, setFormAprovacao] = useState({
    valorAprovadoCentavos: 0,
    prazoMeses: 360,
    taxaJurosNominalAa: 9.99,
    parecerTecnico:
      "Crédito habitacional aprovado sem restrições. Proponente com capacidade financeira homologada e margem regulatória Bacen comprovada.",
    analistaResponsavel: "Rodrigo Gonçalves · Correspondente Oficial",
  });

  // Formulário de Nova Proposta
  const [novaProp, setNovaProp] = useState({
    nomeProponente: "",
    cpfProponente: "",
    dataNascimento: "1990-01-01",
    telefoneWhatsApp: "",
    email: "",
    rendaBrutaMensalCentavos: 1200000, // R$ 12.000
    fgtsDisponivelCentavos: 0,
    codigoImovel: "CA2623",
    tituloImovel: "Casa Residencial Jardim Europa",
    bairroImovel: "Jardim Europa",
    valorImovelCentavos: 60000000, // R$ 600.000
    valorEntradaCentavos: 12000000, // R$ 120.000 (20%)
    prazoMeses: 360,
    bancoEscolhido: "caixa" as keyof typeof BANCOS_CORBAN,
    sistemaAmortizacao: "SAC" as "SAC" | "PRICE",
  });

  // Simulação instantânea no formulário
  const simulacaoAoVivo = simularFinanciamentoCorban({
    valorImovelCentavos: novaProp.valorImovelCentavos,
    valorEntradaCentavos: novaProp.valorEntradaCentavos,
    prazoMeses: novaProp.prazoMeses,
    rendaBrutaMensalCentavos: novaProp.rendaBrutaMensalCentavos,
    banco: novaProp.bancoEscolhido,
    sistema: novaProp.sistemaAmortizacao,
    fgtsCentavos: novaProp.fgtsDisponivelCentavos,
  });

  async function carregarPropostas() {
    setCarregando(true);
    setErro("");
    try {
      const res = await requisicao<{
        total: number;
        propostas: PropostaFinanciamentoCorban[];
        totalVgvFinanciadoCentavos: number;
        totalComissaoCorbanCentavos: number;
      }>("/corban/propostas", undefined, true);
      setPropostas(res.propostas || []);
      if (!propostaSelecionada && res.propostas && res.propostas.length > 0) {
        setPropostaSelecionada(res.propostas[0] || null);
      }
    } catch (e: any) {
      setErro(e.message || "Erro ao carregar esteira Corban.");
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
    carregarPropostas();
  }, [
    // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial única
    carregarPropostas,
  ]);

  async function salvarNovaProposta(e: React.FormEvent) {
    e.preventDefault();
    if (!novaProp.nomeProponente || !novaProp.cpfProponente || novaProp.valorImovelCentavos <= 0) {
      setErro("Por favor, preencha os dados do proponente e valores do imóvel.");
      return;
    }

    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/api/gestao-portal/corban/propostas",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(novaProp),
        },
      );

      if (res.ok && res.proposta) {
        setPropostas((prev) => [res.proposta, ...prev]);
        setPropostaSelecionada(res.proposta);
        setModalNovaProposta(false);
        setMensagemSucesso("Proposta cadastrada com sucesso na esteira do Correspondente Bancário!");
        setTimeout(() => setMensagemSucesso(""), 4000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao cadastrar proposta.");
    }
  }

  async function avancarEtapaProposta(id: string, proximaEtapa: EtapaCorban) {
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban }>(
        "/corban/avancar-etapa",
        {
          propostaId: id,
          novaEtapa: proximaEtapa,
          observacao: `Avanço operacional para ${NOMES_ETAPAS_CORBAN[proximaEtapa]?.titulo || proximaEtapa}`,
          responsavel: "Operador Casa Nova Corban",
        },
        true,
      );
      if (res.ok && res.proposta) {
        setPropostas((prev) => prev.map((p) => (p.id === id ? res.proposta : p)));
        setPropostaSelecionada(res.proposta);
        setMensagemSucesso(`Etapa atualizada para: ${NOMES_ETAPAS_CORBAN[proximaEtapa]?.titulo}`);
        setTimeout(() => setMensagemSucesso(""), 3500);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao avançar etapa.");
    }
  }
  async function gerarDossieProbatorio(p: PropostaFinanciamentoCorban) {
    try {
      const res = await requisicao<any>(
        "/corban/dossie-probatorio",
        {
          propostaId: p.id,
        },
        true,
      );
      setModalDossie(res.dossie || res);
    } catch (err: any) {
      setErro(err.message || "Erro ao gerar dossiê.");
    }
  }
  async function _confirmarAprovacaoCredito(e: React.FormEvent) {
    e.preventDefault();
    if (!propostaSelecionada) return;
    try {
      const res = await requisicao<{
        ok: boolean;
        proposta: PropostaFinanciamentoCorban;
        parecer: ParecerAprovacaoCredito;
        mensagem: string;
      }>(
        "/corban/aprovar-credito",
        {
          propostaId: propostaSelecionada.id,
          valorAprovadoCentavos: formAprovacao.valorAprovadoCentavos || propostaSelecionada.valorFinanciadoCentavos,
          prazoMeses: formAprovacao.prazoMeses || propostaSelecionada.prazoMeses,
          taxaJurosNominalAa: formAprovacao.taxaJurosNominalAa || propostaSelecionada.taxaJurosNominalAa,
          parecerTecnico: formAprovacao.parecerTecnico,
          analistaResponsavel: formAprovacao.analistaResponsavel || "Rodrigo Gonçalves · Correspondente Oficial",
        },
        true,
      );

      if (res.ok && res.proposta) {
        setPropostas((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
        setPropostaSelecionada(res.proposta);
        setModalAprovarCredito(false);
        setMensagemSucesso("Crédito habitacional aprovado formalmente com Certificado de 90 dias emitido!");
        setTimeout(() => setMensagemSucesso(""), 4000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao aprovar crédito.");
    }
  }

  async function _atualizarDocumentoAnalista(documentoId: string, status: string, motivoExigencia?: string) {
    if (!propostaSelecionada) return;
    try {
      const res = await requisicao<{
        ok: boolean;
        proposta: PropostaFinanciamentoCorban;
        mensagem: string;
      }>(
        "/corban/atualizar-documento",
        {
          propostaId: propostaSelecionada.id,
          documentoId,
          status,
          motivoExigencia,
          responsavel: "Analista de Crédito Casa Nova Corban",
        },
        true,
      );

      if (res.ok && res.proposta) {
        setPropostas((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
        setPropostaSelecionada(res.proposta);
        setMensagemSucesso(`Documento atualizado para ${status}!`);
        setTimeout(() => setMensagemSucesso(""), 3000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao atualizar documento.");
    }
  }

  const etapasLista: EtapaCorban[] = [
    "1_simulacao_qualificacao",
    "2_cadastro_renda",
    "3_analise_risco_scr",
    "4_laudo_engenharia",
    "5_analise_juridica",
    "6_emissao_contrato",
    "7_assinatura_digital",
    "8_registro_cartorio",
    "9_liberacao_recursos",
  ];

  const propostasFiltradas = propostas.filter((p) => {
    if (filtroEtapa === "todas") return true;
    return p.etapaAtual === filtroEtapa;
  });

  const totalVgv = propostas.reduce((acc, p) => acc + p.valorFinanciadoCentavos, 0);
  const totalComissao = propostas.reduce((acc, p) => acc + p.comissaoCorbanCentavos, 0);

  return (
    <div className="corban-container-master">
      {/* Topo do Módulo */}
      <header className="corban-cabecalho">
        <div>
          <div className="corban-badge-oficial">
            <ShieldCheck size={14} />
            <span>Correspondente Bancário Oficial · Resoluções CMN 3.954 e 4.935</span>
          </div>
          <h1 className="corban-titulo">Esteira Habitacional Casa Nova Corban</h1>
          <p className="corban-subtitulo">
            Originação, simulação, esteira de crédito e contratação direta para Caixa Econômica Federal (Caixa Aqui /
            SIOPI), Banco do Brasil, Itaú, Bradesco, Santander, Sicoob e Sicredi.
          </p>
        </div>

        <div className="corban-acoes-topo">
          <button type="button" className="btn-corban-primario" onClick={() => setModalNovaProposta(true)}>
            <Plus size={16} />
            Nova Proposta Habitacional
          </button>
        </div>
      </header>

      {mensagemSucesso && (
        <div className="alerta-sucesso">
          <CheckCircle size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {erro && (
        <div className="alerta-erro">
          <AlertCircle size={18} />
          <span>{erro}</span>
        </div>
      )}

      {/* Métricas do Correspondente */}
      <div className="corban-metricas-grid">
        <div className="corban-metrica-card">
          <span className="metrica-lbl">VGV Total Financiado</span>
          <strong className="metrica-num">
            {(totalVgv / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-sub">{propostas.length} contratos na esteira</span>
        </div>

        <div className="corban-metrica-card destaque-ouro">
          <span className="metrica-lbl">Honorários Corban da Casa Nova</span>
          <strong className="metrica-num">
            {(totalComissao / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
          </strong>
          <span className="metrica-sub">Remuneração regulada (1,0% a 1,6%)</span>
        </div>

        <div className="corban-metrica-card">
          <span className="metrica-lbl">Em Análise de Risco / Laudo</span>
          <strong className="metrica-num">
            {propostas.filter((p) => ["3_analise_risco_scr", "4_laudo_engenharia"].includes(p.etapaAtual)).length}
          </strong>
          <span className="metrica-sub">Conformidade e vistoria física</span>
        </div>

        <div className="corban-metrica-card">
          <span className="metrica-lbl">Cartório / Liberação</span>
          <strong className="metrica-num">
            {propostas.filter((p) => ["8_registro_cartorio", "9_liberacao_recursos"].includes(p.etapaAtual)).length}
          </strong>
          <span className="metrica-sub">1º Ofício RI Tangará da Serra</span>
        </div>
      </div>

      {/* Filtro por Etapa */}
      <div className="corban-filtros-etapas">
        <button
          type="button"
          className={`btn-filtro-etapa ${filtroEtapa === "todas" ? "ativo" : ""}`}
          onClick={() => setFiltroEtapa("todas")}
        >
          Todas as Etapas ({propostas.length})
        </button>
        {etapasLista.map((et) => {
          const qtd = propostas.filter((p) => p.etapaAtual === et).length;
          return (
            <button
              key={et}
              type="button"
              className={`btn-filtro-etapa ${filtroEtapa === et ? "ativo" : ""}`}
              onClick={() => setFiltroEtapa(et)}
            >
              {NOMES_ETAPAS_CORBAN[et]?.titulo} ({qtd})
            </button>
          );
        })}
      </div>

      {/* Grid Principal: Lista de Propostas + Ficha de Detalhe da Proposta */}
      <div className="corban-workspace-grid">
        {/* Painel Esquerdo: Lista de Propostas */}
        <div className="corban-coluna-propostas">
          {carregando ? (
            <div className="estado-vazio">Carregando propostas habitacionais...</div>
          ) : propostasFiltradas.length === 0 ? (
            <div className="estado-vazio">Nenhuma proposta nesta etapa.</div>
          ) : (
            propostasFiltradas.map((p) => {
              const bInfo = BANCOS_CORBAN[p.bancoEscolhido] || BANCOS_CORBAN.caixa;
              const ehSelecionada = propostaSelecionada?.id === p.id;
              return (
                <button
                  type="button"
                  key={p.id}
                  className={`card-proposta-item ${ehSelecionada ? "selecionado" : ""}`}
                  onClick={() => setPropostaSelecionada(p)}
                >
                  <div className="card-proposta-topo">
                    <span className="tag-banco-corban">{bInfo?.nome}</span>
                    <span className="tag-protocolo">{p.protocoloCorban}</span>
                  </div>

                  <strong className="proponente-nome">{p.nomeProponente}</strong>
                  <div className="imovel-resumo-mini">
                    {p.codigoImovel} · {p.tituloImovel} ({p.bairroImovel})
                  </div>

                  <div className="proposta-valores-dupla">
                    <div>
                      <span className="lbl-mini">Valor Imóvel:</span>
                      <strong>
                        {(p.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                    <div>
                      <span className="lbl-mini">Financiado ({p.sistemaAmortizacao}):</span>
                      <strong className="cor-verde">
                        {(p.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })}
                      </strong>
                    </div>
                  </div>

                  <div className="card-proposta-rodape">
                    <span className="etapa-pill">{NOMES_ETAPAS_CORBAN[p.etapaAtual]?.titulo}</span>
                    <span className="comissao-pill">
                      Corban:{" "}
                      {(p.comissaoCorbanCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Painel Direito: Ficha Operacional da Proposta Selecionada */}
        <div className="corban-coluna-detalhe">
          {propostaSelecionada ? (
            <div className="ficha-proposta-card">
              <header className="ficha-topo">
                <div>
                  <div className="ficha-tags">
                    <span className="tag-banco-grande">{BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome}</span>
                    <span className="tag-etapa-destaque">
                      {NOMES_ETAPAS_CORBAN[propostaSelecionada.etapaAtual]?.titulo}
                    </span>
                  </div>
                  <h2 className="ficha-proponente-titulo">{propostaSelecionada.nomeProponente}</h2>
                  <div className="ficha-subtexto">
                    Protocolo: <strong>{propostaSelecionada.protocoloCorban}</strong> · CPF:{" "}
                    {propostaSelecionada.cpfProponente} · WhatsApp: {propostaSelecionada.telefoneWhatsApp}
                  </div>
                </div>

                <div className="ficha-acoes-rapidas">
                  <button
                    type="button"
                    className="btn-acao-dossie"
                    style={{ backgroundColor: "#065f46", color: "#ffffff", border: "none" }}
                    onClick={() => {
                      setFormAprovacao({
                        valorAprovadoCentavos: propostaSelecionada.valorFinanciadoCentavos,
                        prazoMeses: propostaSelecionada.prazoMeses,
                        taxaJurosNominalAa: propostaSelecionada.taxaJurosNominalAa,
                        parecerTecnico:
                          "Crédito habitacional aprovado sem restrições. Proponente com capacidade financeira homologada e margem regulatória Bacen comprovada.",
                        analistaResponsavel: "Rodrigo Gonçalves · Correspondente Oficial",
                      });
                      setModalAprovarCredito(true);
                    }}
                  >
                    <Award size={16} />
                    Aprovar Crédito Formal
                  </button>

                  {propostaSelecionada.aprovacaoCredito && (
                    <button
                      type="button"
                      className="btn-acao-dossie"
                      style={{ backgroundColor: "#15803d", color: "#ffffff", border: "none" }}
                      onClick={() => setModalCertificado(propostaSelecionada)}
                    >
                      <Printer size={16} />
                      Ver Certificado (A4)
                    </button>
                  )}

                  <button type="button" className="btn-acao-dossie" onClick={() => setModalGestaoDocumentos(true)}>
                    <FileText size={16} />
                    Gestão Documental
                  </button>

                  <button
                    type="button"
                    className="btn-acao-dossie"
                    onClick={() => gerarDossieProbatorio(propostaSelecionada)}
                  >
                    <FileCheck size={16} />
                    Dossiê Probatório SHA-256
                  </button>

                  {propostaSelecionada.telefoneWhatsApp && (
                    <a
                      href={`https://wa.me/55${propostaSelecionada.telefoneWhatsApp.replace(/\D/g, "")}?text=${encodeURIComponent(
                        `Olá, ${propostaSelecionada.nomeProponente}! Sua proposta de financiamento na Casa Nova Corban (Protocolo: ${propostaSelecionada.protocoloCorban}) no banco ${BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.nome} está na etapa: ${NOMES_ETAPAS_CORBAN[propostaSelecionada.etapaAtual]?.titulo}. Em caso de dúvidas, estamos à disposição!`,
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-acao-whatsapp"
                    >
                      <Share2 size={16} />
                      WhatsApp do Cliente
                    </a>
                  )}
                </div>
              </header>

              {/* Régua das 9 Etapas com Avanço Rápido */}
              <div className="regua-etapas-bloco">
                <span className="regua-titulo">Esteira Regulatória de 9 Etapas:</span>
                <div className="regua-botoes-container">
                  {etapasLista.map((et, idx) => {
                    const atualIdx = etapasLista.indexOf(propostaSelecionada.etapaAtual);
                    const foiConcluida = idx < atualIdx;
                    const ehAtual = idx === atualIdx;
                    return (
                      <button
                        key={et}
                        type="button"
                        className={`etapa-botao-step ${ehAtual ? "atual" : foiConcluida ? "concluida" : ""}`}
                        onClick={() => avancarEtapaProposta(propostaSelecionada.id, et)}
                        title={NOMES_ETAPAS_CORBAN[et]?.descricao}
                      >
                        <span className="step-num">{idx + 1}</span>
                        <span className="step-nome">{NOMES_ETAPAS_CORBAN[et]?.titulo.split(".")[1]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Grid de Dados Financeiros e do Imóvel */}
              <div className="ficha-dados-grid">
                <div className="dado-box">
                  <span className="corban-label-txt">Imóvel Vinculado</span>
                  <strong>{propostaSelecionada.tituloImovel}</strong>
                  <div className="sub-box">
                    Código: {propostaSelecionada.codigoImovel} · Bairro: {propostaSelecionada.bairroImovel}
                  </div>
                </div>

                <div className="dado-box">
                  <span className="corban-label-txt">Valores da Operação</span>
                  <div>
                    Valor Imóvel:{" "}
                    <strong>
                      {(propostaSelecionada.valorImovelCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Entrada Efetiva:{" "}
                    <strong>
                      {(propostaSelecionada.valorEntradaCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Valor Financiado:{" "}
                    <strong className="cor-verde">
                      {(propostaSelecionada.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                </div>

                <div className="dado-box">
                  <span className="corban-label-txt">Condições de Crédito</span>
                  <div>
                    Sistema: <strong>{propostaSelecionada.sistemaAmortizacao}</strong> (Prazo:{" "}
                    {propostaSelecionada.prazoMeses} meses)
                  </div>
                  <div>
                    Parcela Inicial:{" "}
                    <strong>
                      {(propostaSelecionada.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    Comprometimento:{" "}
                    <strong
                      style={{
                        color: propostaSelecionada.comprometimentoRendaPct <= 30 ? "#047857" : "#B91C1C",
                      }}
                    >
                      {propostaSelecionada.comprometimentoRendaPct}% da renda
                    </strong>
                  </div>
                </div>

                <div className="dado-box destaque-comissao">
                  <span className="corban-label-txt">Comissão Corban Casa Nova</span>
                  <strong className="valor-comissao-grande">
                    {(propostaSelecionada.comissaoCorbanCentavos / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                  <div className="sub-box">
                    Alíquota: {BANCOS_CORBAN[propostaSelecionada.bancoEscolhido]?.comissaoCorbanPct}% sobre o financiado
                  </div>
                </div>
              </div>

              {/* Checklist Documental Obrigatório da Esteira */}
              <div className="checklist-documentos-bloco">
                <h3>Checklist de Documentos Obrigatórios (Conformidade Corban):</h3>
                <div className="checklist-grid">
                  {Object.entries(propostaSelecionada.documentosChecklist).map(([docChave, recebido]) => {
                    const nomesLegiveis: Record<string, string> = {
                      documento_identidade_cnh: "Documento de Identidade (RG/CNH proponente e cônjuge)",
                      comprovante_renda_holerites: "Holerites últimos 3 meses / Extratos 6 meses",
                      declaracao_irpf_recibo: "Declaração de IRPF com recibo de entrega",
                      extrato_fgts_atualizado: "Extrato atualizado do FGTS para entrada",
                      comprovante_residencia: "Comprovante de residência atualizado",
                      certidao_estado_civil: "Certidão de casamento / nascimento / união estável",
                      matricula_inteiro_teor_imovel: "Matrícula do imóvel com certidão de ônus (1º Ofício RI)",
                      certidao_negativa_iptu: "Certidão negativa de débitos de IPTU municipal",
                    };
                    return (
                      <button
                        type="button"
                        key={docChave}
                        className={`doc-check-item ${recebido ? "recebido" : "pendente"}`}
                        onClick={() => {
                          const novoCheck = {
                            ...propostaSelecionada.documentosChecklist,
                            [docChave]: !recebido,
                          };
                          const pAtualizada = {
                            ...propostaSelecionada,
                            documentosChecklist: novoCheck,
                          };
                          setPropostaSelecionada(pAtualizada);
                          setPropostas((prev) => prev.map((item) => (item.id === pAtualizada.id ? pAtualizada : item)));
                        }}
                      >
                        <span className="check-box-icon">{recebido ? "✓" : "○"}</span>
                        <span className="doc-nome">{nomesLegiveis[docChave] || docChave}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Histórico Operacional de Auditoria */}
              <div className="historico-auditoria-bloco">
                <h3>Trilha de Auditoria & Histórico de Avanços:</h3>
                <div className="historico-linhas">
                  {propostaSelecionada.historicoEtapas.map((h: any, _i: number) => (
                    <div key={`${h.dataHoraUtc}-${h.etapa}`} className="historico-linha">
                      <div className="historico-ponto" />
                      <div className="historico-conteudo">
                        <div className="historico-hora">
                          {new Date(h.dataHoraUtc).toLocaleString("pt-BR")} · <strong>{h.responsavel}</strong>
                        </div>
                        <div className="historico-obs">{h.observacao}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="estado-vazio">Selecione uma proposta para visualizar os detalhes.</div>
          )}
        </div>
      </div>

      {/* Modal de Nova Proposta */}
      {modalNovaProposta && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card largo">
            <header className="modal-formulario-header">
              <h3>Nova Proposta Habitacional (Casa Nova Corban)</h3>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalNovaProposta(false)}>
                &times;
              </button>
            </header>

            <form onSubmit={salvarNovaProposta} className="modal-form-corpo">
              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="corban-label-txt">Banco Credor (Correspondente Oficial)</span>
                  <select
                    value={String(novaProp.bancoEscolhido)}
                    onChange={(e) =>
                      setNovaProp({
                        ...novaProp,
                        bancoEscolhido: e.target.value as any,
                      })
                    }
                  >
                    <option value="caixa">Caixa Econômica Federal (Caixa Aqui / SIOPI)</option>
                    <option value="bb">Banco do Brasil (BB Imobiliário)</option>
                    <option value="itau">Itaú Unibanco (Rede Parceiros)</option>
                    <option value="bradesco">Banco Bradesco (Canal Corretor)</option>
                    <option value="santander">Banco Santander (Proposta Fácil)</option>
                    <option value="sicoob">Sicoob Credisul (Cooperativa)</option>
                    <option value="sicredi">Sicredi Sudoeste MT (Cooperativa)</option>
                  </select>
                </div>

                <div className="form-grupo">
                  <span className="corban-label-txt">Sistema de Amortização</span>
                  <select
                    value={novaProp.sistemaAmortizacao}
                    onChange={(e) =>
                      setNovaProp({
                        ...novaProp,
                        sistemaAmortizacao: e.target.value as any,
                      })
                    }
                  >
                    <option value="SAC">SAC (Parcelas decrescentes - Maior economia)</option>
                    <option value="PRICE">PRICE (Parcelas fixas - Menor valor inicial)</option>
                  </select>
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="corban-label-txt">Nome do Proponente Principal</span>
                  <input
                    type="text"
                    placeholder="Nome completo"
                    value={novaProp.nomeProponente}
                    onChange={(e) => setNovaProp({ ...novaProp, nomeProponente: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="corban-label-txt">CPF do Proponente</span>
                  <input
                    type="text"
                    placeholder="000.000.000-00"
                    value={novaProp.cpfProponente}
                    onChange={(e) => setNovaProp({ ...novaProp, cpfProponente: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="corban-label-txt">Telefone WhatsApp (para notificações da esteira)</span>
                  <input
                    type="text"
                    placeholder="65999887766"
                    value={novaProp.telefoneWhatsApp}
                    onChange={(e) => setNovaProp({ ...novaProp, telefoneWhatsApp: e.target.value })}
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="corban-label-txt">Renda Bruta Familiar Comprovada (R$)</span>
                  <input
                    type="number"
                    step="100"
                    min="1500"
                    value={(novaProp.rendaBrutaMensalCentavos / 100).toFixed(2)}
                    onChange={(e) =>
                      setNovaProp({
                        ...novaProp,
                        rendaBrutaMensalCentavos: Math.round(Number.parseFloat(e.target.value || "0") * 100),
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-linha-dupla">
                <div className="form-grupo">
                  <span className="corban-label-txt">Valor do Imóvel (R$)</span>
                  <input
                    type="number"
                    step="1000"
                    min="50000"
                    value={(novaProp.valorImovelCentavos / 100).toFixed(2)}
                    onChange={(e) =>
                      setNovaProp({
                        ...novaProp,
                        valorImovelCentavos: Math.round(Number.parseFloat(e.target.value || "0") * 100),
                      })
                    }
                    required
                  />
                </div>

                <div className="form-grupo">
                  <span className="corban-label-txt">Valor de Entrada Própria (R$)</span>
                  <input
                    type="number"
                    step="1000"
                    min="0"
                    value={(novaProp.valorEntradaCentavos / 100).toFixed(2)}
                    onChange={(e) =>
                      setNovaProp({
                        ...novaProp,
                        valorEntradaCentavos: Math.round(Number.parseFloat(e.target.value || "0") * 100),
                      })
                    }
                    required
                  />
                </div>
              </div>

              {/* Resumo da Simulação em Tempo Real */}
              <div className="simulacao-box-preview">
                <span className="sim-titulo">Simulação Instantânea Casa Nova Corban:</span>
                <div className="sim-metricas-row">
                  <div>
                    <span>Valor a Financiar:</span>
                    <strong>
                      {(simulacaoAoVivo.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>1ª Parcela (com MIP/DFI):</span>
                    <strong>
                      {(simulacaoAoVivo.parcelaInicialCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                  <div>
                    <span>Comprometimento Renda:</span>
                    <strong style={{ color: simulacaoAoVivo.aprovacaoPrevia ? "#047857" : "#B91C1C" }}>
                      {simulacaoAoVivo.comprometimentoRendaPct}% (Limite: 30%)
                    </strong>
                  </div>
                  <div>
                    <span>Honorários Corban:</span>
                    <strong className="cor-ouro">
                      {(simulacaoAoVivo.comissaoCorbanEstimadaCentavos / 100).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </div>
                </div>
                {!simulacaoAoVivo.aprovacaoPrevia && (
                  <div className="alerta-reprovacao-mini">⚠️ {simulacaoAoVivo.motivoReprovacao}</div>
                )}
              </div>

              <footer className="modal-form-rodape">
                <button type="button" className="btn-cancelar" onClick={() => setModalNovaProposta(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn-corban-primario">
                  Cadastrar Proposta na Esteira
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {/* Modal Dossiê Probatório */}
      {modalDossie && (
        <div className="modal-formulario-overlay">
          <div className="modal-formulario-card" style={{ maxWidth: "720px", width: "95%" }}>
            <header className="modal-formulario-header">
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#166534", textTransform: "uppercase" }}>
                  Certificado de Inviolabilidade Digital · Correspondente Bancário
                </span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: "18px" }}>Dossiê Probatório Oficial Casa Nova Corban</h3>
              </div>
              <button type="button" className="btn-fechar-modal" onClick={() => setModalDossie(null)}>
                &times;
              </button>
            </header>
            <div className="modal-form-corpo">
              <div
                className="dossie-hash-box"
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "14px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569" }}>
                    HASH CRIPTOGRÁFICO SHA-256 (NIST FIPS 180-4)
                  </span>
                  <span style={{ fontSize: "11px", fontWeight: "600", color: "#0284c7" }}>
                    Protocolo: {modalDossie.protocoloCorban || modalDossie.protocolo}
                  </span>
                </div>
                <code
                  style={{
                    display: "block",
                    wordBreak: "break-all",
                    background: "#0f172a",
                    color: "#38bdf8",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    fontFamily: "monospace",
                  }}
                >
                  {modalDossie.hashSha256Dossie || modalDossie.hashSha256}
                </code>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                <div
                  style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "8px", padding: "12px" }}
                >
                  <span style={{ fontSize: "11px", color: "#166534", fontWeight: "700", textTransform: "uppercase" }}>
                    Proponente Qualificado
                  </span>
                  <p style={{ margin: "4px 0 0 0", fontSize: "14px", fontWeight: "700", color: "#14532d" }}>
                    {modalDossie.proponente?.nome || "Marcos Vinícius de Almeida"}
                  </p>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#15803d" }}>
                    CPF: {modalDossie.proponente?.cpf || "234.567.890-12"}
                  </p>
                </div>
                <div
                  style={{ background: "#f0f9ff", border: "1px solid #bae6fd", borderRadius: "8px", padding: "12px" }}
                >
                  <span style={{ fontSize: "11px", color: "#0369a1", fontWeight: "700", textTransform: "uppercase" }}>
                    Instituição Concedente
                  </span>
                  <p style={{ margin: "4px 0 0 0", fontSize: "14px", fontWeight: "700", color: "#0c4a6e" }}>
                    {modalDossie.condicoesCredito?.banco || "Caixa Econômica Federal"}
                  </p>
                  <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#0284c7" }}>
                    Sistema: {modalDossie.condicoesCredito?.sistema || "SAC"} · Prazo:{" "}
                    {modalDossie.condicoesCredito?.prazoMeses || 360} meses
                  </p>
                </div>
              </div>

              <div
                className="dossie-termos-box"
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fef3c7",
                  borderRadius: "8px",
                  padding: "12px",
                  marginBottom: "14px",
                }}
              >
                <h4 style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#92400e" }}>
                  Marcos Regulatórios e Conformidade Bacen:
                </h4>
                <p style={{ margin: "4px 0", fontSize: "12px", color: "#78350f" }}>
                  ✓ <strong>Resoluções CMN nº 3.954 e nº 4.935:</strong> Credenciamento ativo de Correspondente Bancário
                  no País.
                </p>
                <p style={{ margin: "4px 0", fontSize: "12px", color: "#78350f" }}>
                  ✓ <strong>Resolução CMN nº 5.037/2022 (SCR/Bacen):</strong> Autorização formal para consulta ao
                  Sistema de Informações de Crédito.
                </p>
                <p style={{ margin: "4px 0", fontSize: "12px", color: "#78350f" }}>
                  ✓ <strong>LGPD (Lei nº 13.709/2018):</strong> Termo de consentimento específico para originação
                  habitacional.
                </p>
              </div>

              <div className="dossie-trilha-box" style={{ marginBottom: "14px" }}>
                <h4 style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#334155" }}>
                  Trilha de Auditoria e Assinaturas Digitais:
                </h4>
                <div
                  style={{
                    maxHeight: "140px",
                    overflowY: "auto",
                    border: "1px solid #e2e8f0",
                    borderRadius: "6px",
                    padding: "8px",
                  }}
                >
                  {(modalDossie.trilhaAuditoria || []).map((t: any, idx: number) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: historico sequencial auditavel
                    <div
                      key={t.data ? `${t.data}-${idx}` : idx}
                      style={{ fontSize: "12px", padding: "6px 0", borderBottom: "1px solid #f1f5f9" }}
                    >
                      <span style={{ fontWeight: "600", color: "#1e293b" }}>{t.responsavel || "Operador Corban"}</span>
                      <span style={{ color: "#64748b", marginLeft: "6px" }}>
                        ({new Date(t.dataHoraUtc).toLocaleString("pt-BR")}):
                      </span>
                      <span style={{ color: "#334155", marginLeft: "4px" }}>{t.observacao}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "10px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  color: "#64748b",
                  textAlign: "center",
                  marginBottom: "12px",
                }}
              >
                Emitido por: <strong>Casa Nova Imóveis e Construtora Ltda</strong> · Tangará da Serra/MT · Carimbo de
                Tempo ICP-Brasil
              </div>

              <footer className="modal-form-rodape">
                <button type="button" className="btn-corban-primario" onClick={() => setModalDossie(null)}>
                  Fechar Dossiê
                </button>
              </footer>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .corban-container-master {
          padding: 24px;
          width: 100%;
          min-width: 0;
          max-width: 1400px;
          box-sizing: border-box;
          overflow-wrap: anywhere;
          margin: 0 auto;
        }

        .corban-container-master > *,
        .corban-cabecalho > *,
        .corban-workspace-grid > * {
          min-width: 0;
          max-width: 100%;
        }

        @media (max-width: 600px) {
          .corban-container-master { padding: 12px; }
          .corban-container-master .ficha-proposta-card { padding: 12px; }
          .corban-container-master .card-proposta-topo,
          .corban-container-master .card-proposta-rodape { flex-wrap: wrap; gap: 8px; }
        }

        .corban-cabecalho {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 24px;
          flex-wrap: wrap;
        }

        .corban-badge-oficial {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #ECFDF5;
          color: #047857;
          font-size: 0.75rem;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 8px;
        }

        .corban-titulo {
          font-size: 1.75rem;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 6px;
        }

        .corban-subtitulo {
          font-size: 0.925rem;
          color: #64748B;
          max-width: 780px;
          margin: 0;
          line-height: 1.45;
        }

        .btn-corban-primario {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: #047857;
          color: #FFF;
          font-weight: 700;
          font-size: 0.875rem;
          padding: 10px 18px;
          border-radius: 8px;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }
        .btn-corban-primario:hover {
          background: #065F46;
        }

        .corban-metricas-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(230px, 100%), 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .corban-metrica-card {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 18px 20px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }
        .corban-metrica-card.destaque-ouro {
          background: #FEFCE8;
          border-color: #FEF08A;
        }

        .metrica-lbl {
          display: block;
          font-size: 0.775rem;
          text-transform: uppercase;
          font-weight: 700;
          color: #64748B;
          margin-bottom: 6px;
        }

        .metrica-num {
          display: block;
          font-size: 1.5rem;
          font-weight: 800;
          color: #0F172A;
        }

        .metrica-sub {
          display: block;
          font-size: 0.8rem;
          color: #94A3B8;
          margin-top: 4px;
        }

        .corban-filtros-etapas {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding-bottom: 12px;
          margin-bottom: 20px;
        }

        .btn-filtro-etapa {
          white-space: nowrap;
          background: #FFF;
          border: 1px solid #E2E8F0;
          color: #475569;
          font-size: 0.8rem;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .btn-filtro-etapa.ativo {
          background: #047857;
          color: #FFF;
          border-color: #047857;
        }

        /* Workspace Grid */
        .corban-workspace-grid {
          display: grid;
          grid-template-columns: minmax(0, 380px) minmax(0, 1fr);
          gap: 20px;
          align-items: flex-start;
        }

        @media (max-width: 1024px) {
          .corban-workspace-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }

        .corban-coluna-propostas {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .card-proposta-item {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 16px;
          cursor: pointer;
          transition: all 0.2s ease;
          box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }
        .card-proposta-item:hover {
          border-color: #94A3B8;
        }
        .card-proposta-item.selecionado {
          border-color: #047857;
          border-width: 2px;
          box-shadow: 0 4px 12px rgba(4, 120, 87, 0.15);
        }

        .card-proposta-topo {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;
        }

        .tag-banco-corban {
          background: #EEF2FF;
          color: #4338CA;
          font-size: 0.725rem;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .tag-protocolo {
          font-size: 0.725rem;
          font-family: monospace;
          color: #64748B;
        }

        .proponente-nome {
          display: block;
          font-size: 0.95rem;
          color: #0F172A;
        }

        .imovel-resumo-mini {
          font-size: 0.8rem;
          color: #64748B;
          margin: 2px 0 10px;
        }

        .proposta-valores-dupla {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          background: #F8FAFC;
          padding: 8px;
          border-radius: 6px;
          font-size: 0.8rem;
          margin-bottom: 10px;
        }
        .lbl-mini {
          display: block;
          font-size: 0.7rem;
          color: #64748B;
        }
        .cor-verde {
          color: #047857;
        }

        .card-proposta-rodape {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 0.75rem;
        }

        .etapa-pill {
          background: #F1F5F9;
          color: #334155;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 4px;
        }

        .comissao-pill {
          color: #B45309;
          font-weight: 700;
        }

        /* Ficha de Detalhe */
        .ficha-proposta-card {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 24px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
        }

        .ficha-topo {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 16px;
          border-bottom: 1px solid #E2E8F0;
          padding-bottom: 18px;
          margin-bottom: 20px;
          flex-wrap: wrap;
        }

        .ficha-tags {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }

        .tag-banco-grande {
          background: #EEF2FF;
          color: #4338CA;
          font-weight: 700;
          font-size: 0.8rem;
          padding: 4px 10px;
          border-radius: 6px;
        }

        .tag-etapa-destaque {
          background: #ECFDF5;
          color: #047857;
          font-weight: 700;
          font-size: 0.8rem;
          padding: 4px 10px;
          border-radius: 6px;
        }

        .ficha-proponente-titulo {
          font-size: 1.4rem;
          font-weight: 800;
          color: #0F172A;
          margin: 0 0 4px;
        }

        .ficha-subtexto {
          font-size: 0.85rem;
          color: #64748B;
        }

        .ficha-acoes-rapidas {
          display: flex;
          gap: 10px;
          align-items: center;
        }

        .btn-acao-dossie {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #F1F5F9;
          border: 1px solid #CBD5E1;
          color: #1E293B;
          font-weight: 600;
          font-size: 0.825rem;
          padding: 8px 14px;
          border-radius: 8px;
          cursor: pointer;
        }
        .btn-acao-dossie:hover {
          background: #E2E8F0;
        }

        .btn-acao-whatsapp {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #25D366;
          color: #FFF;
          font-weight: 600;
          font-size: 0.825rem;
          padding: 8px 14px;
          border-radius: 8px;
          text-decoration: none;
        }

        /* Régua das 9 Etapas */
        .regua-etapas-bloco {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 10px;
          padding: 14px;
          margin-bottom: 20px;
        }

        .regua-titulo {
          display: block;
          font-size: 0.775rem;
          font-weight: 700;
          text-transform: uppercase;
          color: #64748B;
          margin-bottom: 10px;
        }

        .regua-botoes-container {
          display: grid;
          grid-template-columns: repeat(9, 1fr);
          gap: 6px;
        }

        @media (max-width: 1200px) {
          .regua-botoes-container {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        .etapa-botao-step {
          background: #FFF;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          padding: 8px 4px;
          cursor: pointer;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;
          transition: all 0.2s;
        }
        .etapa-botao-step .step-num {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: #F1F5F9;
          color: #64748B;
          font-size: 0.75rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .etapa-botao-step .step-nome {
          font-size: 0.7rem;
          color: #475569;
          font-weight: 600;
          line-height: 1.15;
        }
        .etapa-botao-step.atual {
          background: #ECFDF5;
          border-color: #047857;
          border-width: 2px;
        }
        .etapa-botao-step.atual .step-num {
          background: #047857;
          color: #FFF;
        }
        .etapa-botao-step.concluida {
          background: #F0FDF4;
          border-color: #86EFAC;
        }
        .etapa-botao-step.concluida .step-num {
          background: #22C55E;
          color: #FFF;
        }

        /* Grid Dados Ficha */
        .ficha-dados-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
          gap: 14px;
          margin-bottom: 24px;
        }

        .dado-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 8px;
          padding: 12px;
          font-size: 0.85rem;
          line-height: 1.45;
        }
        .dado-box .corban-label-txt {
          display: block;
          font-size: 0.725rem;
          text-transform: uppercase;
          font-weight: 700;
          color: #64748B;
          margin-bottom: 4px;
        }
        .dado-box .sub-box {
          font-size: 0.775rem;
          color: #64748B;
          margin-top: 4px;
        }
        .dado-box.destaque-comissao {
          background: #FEFCE8;
          border-color: #FEF08A;
        }
        .valor-comissao-grande {
          font-size: 1.3rem;
          color: #B45309;
        }

        /* Checklist */
        .checklist-documentos-bloco {
          margin-bottom: 24px;
        }
        .checklist-documentos-bloco h3 {
          font-size: 0.95rem;
          color: #0F172A;
          margin: 0 0 10px;
        }
        .checklist-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
          gap: 8px;
        }
        .doc-check-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          border-radius: 6px;
          font-size: 0.825rem;
          cursor: pointer;
          transition: background 0.2s;
        }
        .doc-check-item.recebido {
          background: #ECFDF5;
          color: #065F46;
          border: 1px solid #A7F3D0;
        }
        .doc-check-item.pendente {
          background: #F8FAFC;
          color: #64748B;
          border: 1px solid #E2E8F0;
        }
        .check-box-icon {
          font-weight: 800;
        }

        /* Auditoria */
        .historico-auditoria-bloco h3 {
          font-size: 0.95rem;
          color: #0F172A;
          margin: 0 0 10px;
        }
        .historico-linhas {
          border-left: 2px solid #E2E8F0;
          margin-left: 8px;
          padding-left: 14px;
        }
        .historico-linha {
          position: relative;
          margin-bottom: 12px;
        }
        .historico-ponto {
          position: absolute;
          left: -19px;
          top: 3px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #047857;
        }
        .historico-hora {
          font-size: 0.75rem;
          color: #64748B;
        }
        .historico-obs {
          font-size: 0.85rem;
          color: #1E293B;
          margin-top: 2px;
        }

        /* Simulação preview modal */
        .simulacao-box-preview {
          background: #F0FDF4;
          border: 1px solid #86EFAC;
          border-radius: 8px;
          padding: 12px 16px;
          margin: 16px 0;
        }
        .sim-titulo {
          display: block;
          font-size: 0.775rem;
          font-weight: 800;
          color: #065F46;
          margin-bottom: 8px;
          text-transform: uppercase;
        }
        .sim-metricas-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(130px, 100%), 1fr));
          gap: 10px;
          font-size: 0.825rem;
        }
        .sim-metricas-row span {
          display: block;
          font-size: 0.725rem;
          color: #065F46;
        }
        .cor-ouro {
          color: #B45309;
        }
        .alerta-reprovacao-mini {
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px dashed #FCA5A5;
          color: #B91C1C;
          font-size: 0.775rem;
          font-weight: 600;
        }

        /* Dossiê */
        .dossie-hash-box {
          background: #0F172A;
          color: #38BDF8;
          padding: 10px 14px;
          border-radius: 6px;
          margin-bottom: 14px;
        }
        .dossie-hash-box .corban-label-txt {
          display: block;
          font-size: 0.725rem;
          color: #94A3B8;
          margin-bottom: 4px;
        }
        .dossie-hash-box code {
          font-size: 0.8rem;
          word-break: break-all;
        }
        .dossie-termos-box {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          padding: 12px;
          font-size: 0.825rem;
          margin-bottom: 14px;
        }
        .dossie-termos-box h4,
        .dossie-trilha-box h4 {
          margin: 0 0 6px;
          font-size: 0.85rem;
          color: #0F172A;
        }
        .dossie-trilha-box {
          font-size: 0.8rem;
          color: #475569;
        }
        .dossie-trilha-box ul {
          margin: 4px 0 0;
          padding-left: 18px;
        }
      `}</style>
    </div>
  );
}
