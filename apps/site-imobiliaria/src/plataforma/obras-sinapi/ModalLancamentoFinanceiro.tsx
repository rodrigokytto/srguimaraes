import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Building2,
  CheckCircle2,
  Layers,
  ListTodo,
  Paperclip,
  TrendingUp,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import type {
  ComprovanteAnexo,
  ObraConstrucao,
  TituloContasPagarObra,
  TituloContasReceberObra,
} from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  tipoInicial?: "pagar" | "receber";
  servicoPreSelecionadoId?: string;
  onSalvarTituloPagar: (novoTitulo: TituloContasPagarObra, comprovante?: ComprovanteAnexo) => void;
  onSalvarTituloReceber: (novoTitulo: TituloContasReceberObra, comprovante?: ComprovanteAnexo) => void;
  onFechar: () => void;
  onExibirToast: (mensagem: string) => void;
}

const CENTROS_CUSTO_GERAL = [
  "Canteiro de Obras & Instalações Provisórias",
  "Mão de Obra Própria & Encargos Sociais",
  "Locação de Máquinas & Equipamentos Pesados",
  "Projetos de Engenharia, RT & ARTs CREA/CAU",
  "Taxas, Licenças, Alvará & Habite-se Municipal",
  "BDI, Administração de Obra & Supervisão",
  "Ensaios Tecnológicos & Controle Tecnológico (fck)",
  "Despesas Operacionais & Logística de Suprimentos",
];

export default function ModalLancamentoFinanceiro({
  obra,
  tipoInicial = "pagar",
  servicoPreSelecionadoId,
  onSalvarTituloPagar,
  onSalvarTituloReceber,
  onFechar,
  onExibirToast,
}: Props) {
  const [tipo, setTipo] = useState<"pagar" | "receber">(tipoInicial);

  // AMARRAÇÃO DO LANÇAMENTO: Fase Macro, Tarefa Específica ou Outro Centro de Custo
  const [tipoVinculo, setTipoVinculo] = useState<"fase" | "tarefa" | "outro">(
    servicoPreSelecionadoId ? "tarefa" : "fase",
  );
  const [faseSelecionadaNome, setFaseSelecionadaNome] = useState<string>(
    obra.etapas?.[0]?.nome || "Estrutura e Alvenaria",
  );
  const [servicoId, setServicoId] = useState<string>(servicoPreSelecionadoId || obra.servicosTecnicos?.[0]?.id || "");
  const [centroCustoGeral, setCentroCustoGeral] = useState<string>(CENTROS_CUSTO_GERAL[0] ?? "");

  // NATUREZA DO INSUMO / DESPESA
  const [naturezaInsumo, setNaturezaInsumo] = useState<
    "material" | "mao_de_obra" | "equipamento" | "subempreiteiro" | "taxa_licenca" | "despesa_indireta"
  >("material");

  // DADOS DO TÍTULO
  const [numeroDocumento, setNumeroDocumento] = useState<string>(
    `${tipo === "pagar" ? "NF-OBRA" : "FAT-REC"}-${Math.floor(1000 + Math.random() * 9000)}/2026`,
  );
  const [nomePessoa, setNomePessoa] = useState<string>(
    tipo === "pagar" ? "Comércio de Materiais Parecis Ltda" : "Cliente Contratante Obra",
  );
  const [documentoPessoa, setDocumentoPessoa] = useState<string>(
    tipo === "pagar" ? "14.281.902/0001-44" : "09.384.192/0001-83",
  );
  const [descricao, setDescricao] = useState<string>("");
  const [categoria, setCategoria] = useState<string>(
    tipo === "pagar" ? "Materiais & Suprimentos SINAPI" : "medicao_cliente",
  );
  const [valorBruto, setValorBruto] = useState<number>(15000);
  const [retencoes, setRetencoes] = useState<number>(1500);
  const [vencimento, setVencimento] = useState<string>(
    new Date(Date.now() + 15 * 86400000).toLocaleDateString("pt-BR"),
  );

  // OPÇÃO DE BAIXA IMEDIATA NO ERP
  const [darBaixaImediata, setDarBaixaImediata] = useState<boolean>(false);
  const [formaLiquidacao, setFormaLiquidacao] = useState<"pix" | "ted" | "boleto" | "cartao" | "deposito">("pix");
  const [contaBancaria, setContaBancaria] = useState<string>("Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)");
  const [dataLiquidacao, setDataLiquidacao] = useState<string>(new Date().toLocaleDateString("pt-BR"));
  const [chavePix, _setChavePix] = useState<string>("financeiro@fornecedorparedao.com.br");

  // ANEXO DE COMPROVANTE
  const [nomeComprovante, setNomeComprovante] = useState<string>("");
  const [arquivoComprovante, setArquivoComprovante] = useState<File | null>(null);

  const valorLiquido = Math.max(0, valorBruto - retencoes);

  // CÁLCULO E SIMULAÇÃO ORÇAMENTÁRIA EM TEMPO REAL
  const simulacaoOrcamento = useMemo(() => {
    if (tipo !== "pagar") return null;

    if (tipoVinculo === "fase") {
      const etapa = obra.etapas?.find((e) => e.nome === faseSelecionadaNome);
      const orcado = etapa?.custoOrcado || (obra.custoOrcadoSinapi * (etapa?.pesoPct || 10)) / 100;
      const realizadoAtual = etapa?.custoRealizado || 0;
      const projetado = realizadoAtual + valorLiquido;
      const pctAtual = orcado > 0 ? (realizadoAtual / orcado) * 100 : 0;
      const pctProjetado = orcado > 0 ? (projetado / orcado) * 100 : 0;
      const saldoRestante = orcado - projetado;
      const estouro = saldoRestante < 0;

      return {
        tipo: "fase",
        alvoNome: faseSelecionadaNome,
        orcado,
        realizadoAtual,
        projetado,
        pctAtual,
        pctProjetado,
        saldoRestante,
        estouro,
      };
    }

    if (tipoVinculo === "tarefa") {
      const servico = obra.servicosTecnicos?.find((s) => s.id === servicoId);
      if (!servico) return null;
      const orcado = servico.custoTotal;
      const realizadoAtual = servico.custoRealizado || 0;
      const projetado = realizadoAtual + valorLiquido;
      const pctAtual = orcado > 0 ? (realizadoAtual / orcado) * 100 : 0;
      const pctProjetado = orcado > 0 ? (projetado / orcado) * 100 : 0;
      const saldoRestante = orcado - projetado;
      const estouro = saldoRestante < 0;

      return {
        tipo: "tarefa",
        alvoNome: `${servico.itemEap} · ${servico.descricao}`,
        orcado,
        realizadoAtual,
        projetado,
        pctAtual,
        pctProjetado,
        saldoRestante,
        estouro,
      };
    }

    // Outro Centro de Custo Geral
    const orcadoGeralEstimado = obra.custoOrcadoSinapi * 0.12; // 12% para custos indiretos/gerais
    return {
      tipo: "outro",
      alvoNome: centroCustoGeral,
      orcado: orcadoGeralEstimado,
      realizadoAtual: 18500,
      projetado: 18500 + valorLiquido,
      pctAtual: (18500 / orcadoGeralEstimado) * 100,
      pctProjetado: ((18500 + valorLiquido) / orcadoGeralEstimado) * 100,
      saldoRestante: orcadoGeralEstimado - (18500 + valorLiquido),
      estouro: orcadoGeralEstimado - (18500 + valorLiquido) < 0,
    };
  }, [tipo, tipoVinculo, faseSelecionadaNome, servicoId, centroCustoGeral, valorLiquido, obra]);

  const handleTipoChange = (novoTipo: "pagar" | "receber") => {
    setTipo(novoTipo);
    setNumeroDocumento(
      `${novoTipo === "pagar" ? "NF-OBRA" : "FAT-REC"}-${Math.floor(1000 + Math.random() * 9000)}/2026`,
    );
    if (novoTipo === "pagar") {
      setNomePessoa("Comércio de Materiais Parecis Ltda");
      setDocumentoPessoa("14.281.902/0001-44");
      setCategoria("Materiais & Suprimentos SINAPI");
    } else {
      setNomePessoa(obra.nome.includes("Léo Pastel") ? "Comercial Léo Pastel Ltda" : "Cliente Investidor Tangará");
      setDocumentoPessoa("18.293.441/0001-20");
      setCategoria("medicao_cliente");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      onExibirToast("Por favor, preencha a descrição do lançamento financeiro.");
      return;
    }

    const autenticacao = darBaixaImediata
      ? `FEBRABAN-${tipo === "pagar" ? "PAG" : "REC"}-${formaLiquidacao.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`
      : undefined;

    let comprovanteObj: ComprovanteAnexo | undefined;
    if (nomeComprovante.trim() || arquivoComprovante) {
      comprovanteObj = {
        id: `cmp-${Date.now()}`,
        nome: nomeComprovante.trim() || arquivoComprovante?.name || `Comprovante_${numeroDocumento}.pdf`,
        tamanhoKb: arquivoComprovante ? Math.round(arquivoComprovante.size / 1024) : 450,
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        tipoMime: arquivoComprovante?.type || "application/pdf",
        categoria: "comprovante_pix",
      };
    }

    const servicoSelecionado = obra.servicosTecnicos?.find((s) => s.id === servicoId);

    if (tipo === "pagar") {
      const novoTituloPagar: TituloContasPagarObra = {
        id: `cp-${Date.now()}`,
        obraId: obra.id,
        tipoVinculo,
        faseMacroNome: tipoVinculo === "fase" ? faseSelecionadaNome : undefined,
        tarefaNome: tipoVinculo === "tarefa" ? servicoSelecionado?.descricao : undefined,
        servicoEapId: tipoVinculo === "tarefa" ? servicoId || undefined : undefined,
        centroCustoGeral: tipoVinculo === "outro" ? centroCustoGeral : undefined,
        naturezaInsumo,
        numeroDocumento,
        favorecido: nomePessoa,
        documentoFavorecido: documentoPessoa,
        descricao,
        categoria: tipoVinculo === "outro" ? centroCustoGeral : categoria,
        valorBruto,
        retencoes,
        valorLiquido,
        vencimento,
        status: darBaixaImediata ? "pago" : "pendente",
        baixadoEmContasAPagar: darBaixaImediata,
        dataPagamento: darBaixaImediata ? dataLiquidacao : undefined,
        formaPagamento: darBaixaImediata ? (formaLiquidacao as any) : undefined,
        contaOrigem: darBaixaImediata ? contaBancaria : undefined,
        chavePix: darBaixaImediata && formaLiquidacao === "pix" ? chavePix : undefined,
        autenticacaoBancaria: autenticacao,
        comprovanteNome: comprovanteObj?.nome,
        comprovantes: comprovanteObj ? [comprovanteObj] : [],
      };

      onSalvarTituloPagar(novoTituloPagar, comprovanteObj);
      onExibirToast(
        darBaixaImediata
          ? `✓ Título ${numeroDocumento} de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} lançado e BAIXADO no Contas a Pagar! Protocolo: ${autenticacao}`
          : `✓ Título a pagar ${numeroDocumento} lançado com sucesso (${tipoVinculo.toUpperCase()}: ${
              tipoVinculo === "fase"
                ? faseSelecionadaNome
                : tipoVinculo === "tarefa"
                  ? servicoSelecionado?.descricao || "Tarefa"
                  : centroCustoGeral
            })!`,
      );
    } else {
      const novoTituloReceber: TituloContasReceberObra = {
        id: `cr-${Date.now()}`,
        obraId: obra.id,
        tipoVinculo,
        faseMacroNome: tipoVinculo === "fase" ? faseSelecionadaNome : undefined,
        tarefaNome: tipoVinculo === "tarefa" ? servicoSelecionado?.descricao : undefined,
        servicoEapId: tipoVinculo === "tarefa" ? servicoId || undefined : undefined,
        centroCustoGeral: tipoVinculo === "outro" ? centroCustoGeral : undefined,
        naturezaInsumo,
        numeroDocumento,
        clienteSacado: nomePessoa,
        documentoCliente: documentoPessoa,
        descricao,
        origemRecurso: categoria as any,
        valorBruto,
        deducoesTaxas: retencoes,
        valorLiquido,
        vencimento,
        status: darBaixaImediata ? "recebido" : "pendente",
        baixadoEmContasAReceber: darBaixaImediata,
        dataRecebimento: darBaixaImediata ? dataLiquidacao : undefined,
        formaRecebimento: darBaixaImediata ? (formaLiquidacao as any) : undefined,
        contaDestino: darBaixaImediata ? contaBancaria : undefined,
        autenticacaoBancaria: autenticacao,
        comprovanteNome: comprovanteObj?.nome,
        comprovantes: comprovanteObj ? [comprovanteObj] : [],
      };

      onSalvarTituloReceber(novoTituloReceber, comprovanteObj);
      onExibirToast(
        darBaixaImediata
          ? `✓ Título a receber ${numeroDocumento} de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} lançado e BAIXADO com liquidação em conta! Protocolo: ${autenticacao}`
          : `✓ Título a receber ${numeroDocumento} cadastrado com sucesso no valor de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}!`,
      );
    }

    onFechar();
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.65)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          maxWidth: 680,
          width: "100%",
          maxHeight: "94vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            background: "#f8fafc",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: tipo === "pagar" ? "#fff7ed" : "#f0fdf4",
                border: `1px solid ${tipo === "pagar" ? "#fed7aa" : "#bbf7d0"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: tipo === "pagar" ? "#e0531a" : "#16a34a",
              }}
            >
              {tipo === "pagar" ? <ArrowDownCircle size={22} /> : <ArrowUpCircle size={22} />}
            </div>
            <div>
              <strong style={{ fontSize: 16, color: "#0f172a", display: "block" }}>
                Novo Lançamento Financeiro da Obra
              </strong>
              <span style={{ fontSize: 12, color: "#64748b" }}>{obra.nome} · Amarração Orçamentária e Fiscal</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              color: "#64748b",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* FORMULÁRIO ROLÁVEL */}
        <form
          onSubmit={handleSubmit}
          style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 16 }}
        >
          {/* SELETOR: CONTAS A PAGAR OU CONTAS A RECEBER */}
          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
              Natureza Financeira do Fluxo
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <button
                type="button"
                onClick={() => handleTipoChange("pagar")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipo === "pagar" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: tipo === "pagar" ? "#fff7ed" : "#ffffff",
                  color: tipo === "pagar" ? "#c2410c" : "#64748b",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <ArrowDownCircle size={18} /> Contas a Pagar (Despesa / Custo)
              </button>

              <button
                type="button"
                onClick={() => handleTipoChange("receber")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: tipo === "receber" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                  background: tipo === "receber" ? "#f0fdf4" : "#ffffff",
                  color: tipo === "receber" ? "#166534" : "#64748b",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <ArrowUpCircle size={18} /> Contas a Receber (Receita / Medição)
              </button>
            </div>
          </div>

          {/* AMARRAÇÃO DO LANÇAMENTO: FASE / TAREFA / OUTRO */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 8,
              padding: 14,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <TrendingUp size={15} color="#e0531a" />
                  Amarração do Lançamento no Projeto (Engenharia de Custos)
                </label>
                <span style={{ fontSize: 11, color: "#64748b" }}>Onde este custo/receita será apropriado?</span>
              </div>

              {/* TABS DE SELEÇÃO DE VÍNCULO */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setTipoVinculo("fase")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: tipoVinculo === "fase" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                    background: tipoVinculo === "fase" ? "#fff7ed" : "#ffffff",
                    color: tipoVinculo === "fase" ? "#c2410c" : "#475569",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  <Layers size={14} /> Fase Macro (Etapa)
                </button>

                <button
                  type="button"
                  onClick={() => setTipoVinculo("tarefa")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: tipoVinculo === "tarefa" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                    background: tipoVinculo === "tarefa" ? "#fff7ed" : "#ffffff",
                    color: tipoVinculo === "tarefa" ? "#c2410c" : "#475569",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  <ListTodo size={14} /> Tarefa / EAP Específica
                </button>

                <button
                  type="button"
                  onClick={() => setTipoVinculo("outro")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: tipoVinculo === "outro" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                    background: tipoVinculo === "outro" ? "#fff7ed" : "#ffffff",
                    color: tipoVinculo === "outro" ? "#c2410c" : "#475569",
                    fontWeight: 700,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  <Building2 size={14} /> Outro (Centro de Custo)
                </button>
              </div>
            </div>

            {/* SELETORES ESPECÍFICOS DE ACORDO COM O VÍNCULO */}
            {tipoVinculo === "fase" && (
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Selecione a Fase Macro do Cronograma
                </label>
                <select
                  value={faseSelecionadaNome}
                  onChange={(e) => setFaseSelecionadaNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#ffffff",
                  }}
                >
                  {obra.etapas?.map((etapa) => (
                    <option key={etapa.nome} value={etapa.nome}>
                      {etapa.nome} (Peso: {etapa.pesoPct}% · Previsto: {etapa.previstoPct}% · Realizado:{" "}
                      {etapa.realizadoPct}%)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {tipoVinculo === "tarefa" && (
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Selecione a Tarefa / Serviço Técnico EAP / SINAPI
                </label>
                <select
                  value={servicoId}
                  onChange={(e) => setServicoId(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    background: "#ffffff",
                  }}
                >
                  {obra.servicosTecnicos && obra.servicosTecnicos.length > 0 ? (
                    obra.servicosTecnicos.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.itemEap} · {s.descricao} ({s.codigoSinapi}) - Orçado:{" "}
                        {s.custoTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </option>
                    ))
                  ) : (
                    <option value="">Nenhum serviço individual cadastrado</option>
                  )}
                </select>
              </div>
            )}

            {tipoVinculo === "outro" && (
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Selecione o Centro de Custo Geral / Indireto da Obra
                </label>
                <select
                  value={centroCustoGeral}
                  onChange={(e) => setCentroCustoGeral(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    background: "#ffffff",
                  }}
                >
                  {CENTROS_CUSTO_GERAL.map((cc) => (
                    <option key={cc} value={cc}>
                      {cc}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* NATUREZA DO INSUMO */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Natureza do Insumo / Recurso
                </label>
                <select
                  value={naturezaInsumo}
                  onChange={(e) => setNaturezaInsumo(e.target.value as any)}
                  style={{
                    width: "100%",
                    padding: "6px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    background: "#ffffff",
                  }}
                >
                  <option value="material">🧱 Material de Construção / Suprimento</option>
                  <option value="mao_de_obra">👷 Mão de Obra Própria / Folha de Pagamento</option>
                  <option value="equipamento">🚜 Locação de Máquinas & Equipamentos</option>
                  <option value="subempreiteiro">🤝 Subempreiteiro / Empreitada Especializada</option>
                  <option value="taxa_licenca">🏛️ Taxas, Licenças, Habite-se & Seguros</option>
                  <option value="despesa_indireta">📋 BDI & Despesas Indiretas de Canteiro</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Classificação Fiscal / Categoria
                </label>
                <input
                  type="text"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>
            </div>

            {/* SIMULADOR ORÇAMENTÁRIO EM TEMPO REAL */}
            {simulacaoOrcamento && (
              <div
                style={{
                  background: simulacaoOrcamento.estouro ? "#fef2f2" : "#f0fdf4",
                  border: `1px solid ${simulacaoOrcamento.estouro ? "#fecaca" : "#bbf7d0"}`,
                  borderRadius: 6,
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: simulacaoOrcamento.estouro ? "#991b1b" : "#166534",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    {simulacaoOrcamento.estouro ? (
                      <AlertTriangle size={14} color="#dc2626" />
                    ) : (
                      <CheckCircle2 size={14} color="#16a34a" />
                    )}
                    Simulação Orçamentária: {simulacaoOrcamento.alvoNome}
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      color: simulacaoOrcamento.estouro ? "#b91c1c" : "#15803d",
                    }}
                  >
                    Comprometimento: {simulacaoOrcamento.pctProjetado.toFixed(1)}%
                  </span>
                </div>

                {/* BARRA DE PROGRESSO ORÇAMENTÁRIO */}
                <div style={{ width: "100%", height: 6, background: "#e2e8f0", borderRadius: 3, overflow: "hidden" }}>
                  <div
                    style={{
                      width: `${Math.min(100, simulacaoOrcamento.pctProjetado)}%`,
                      height: "100%",
                      background: simulacaoOrcamento.estouro
                        ? "#dc2626"
                        : simulacaoOrcamento.pctProjetado > 85
                          ? "#d97706"
                          : "#16a34a",
                      transition: "width 0.3s ease",
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 10,
                    color: "#64748b",
                    paddingTop: 2,
                  }}
                >
                  <span>
                    Orçado:{" "}
                    <strong>
                      {simulacaoOrcamento.orcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </strong>
                  </span>
                  <span>
                    Realizado Atual:{" "}
                    <strong>
                      {simulacaoOrcamento.realizadoAtual.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })}
                    </strong>
                  </span>
                  <span>
                    Saldo Pós-Lançamento:{" "}
                    <strong
                      style={{
                        color: simulacaoOrcamento.estouro ? "#dc2626" : "#16a34a",
                      }}
                    >
                      {simulacaoOrcamento.saldoRestante.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* DADOS BÁSICOS */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Número do Título / NF-e
              </label>
              <input
                type="text"
                required
                value={numeroDocumento}
                onChange={(e) => setNumeroDocumento(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontFamily: "monospace",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Data de Vencimento
              </label>
              <input
                type="text"
                required
                value={vencimento}
                onChange={(e) => setVencimento(e.target.value)}
                placeholder="DD/MM/AAAA"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                {tipo === "pagar" ? "Favorecido (Fornecedor / Empreiteiro)" : "Sacado (Cliente / Investidor)"}
              </label>
              <input
                type="text"
                required
                value={nomePessoa}
                onChange={(e) => setNomePessoa(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                CNPJ / CPF
              </label>
              <input
                type="text"
                required
                value={documentoPessoa}
                onChange={(e) => setDocumentoPessoa(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Descrição do Serviço / Medição / Material
            </label>
            <input
              type="text"
              required
              placeholder={
                tipo === "pagar"
                  ? "Ex: Fornecimento de Concreto Usinado fck=30MPa ou Mão de Obra Elétrica"
                  : "Ex: Faturamento Medição 04 · Piso Epóxi e Conclusão de Fachada"
              }
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 13,
              }}
            />
          </div>

          {/* VALORES E RETENÇÕES */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Valor Bruto (R$)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={valorBruto}
                onChange={(e) => setValorBruto(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#dc2626", marginBottom: 4 }}>
                {tipo === "pagar" ? "Retenções (INSS/ISS/Caução)" : "Taxas / Deduções (R$)"}
              </label>
              <input
                type="number"
                step="0.01"
                value={retencoes}
                onChange={(e) => setRetencoes(Number(e.target.value))}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #fecaca",
                  fontSize: 13,
                  color: "#dc2626",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#166534", marginBottom: 4 }}>
                Valor Líquido {tipo === "pagar" ? "a Pagar" : "a Receber"}
              </label>
              <div
                style={{
                  padding: "8px 12px",
                  background: tipo === "pagar" ? "#fff7ed" : "#f0fdf4",
                  border: `1px solid ${tipo === "pagar" ? "#fed7aa" : "#bbf7d0"}`,
                  borderRadius: 6,
                  fontSize: 14,
                  fontWeight: 900,
                  color: tipo === "pagar" ? "#c2410c" : "#15803d",
                }}
              >
                {valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </div>
            </div>
          </div>

          {/* ANEXAR COMPROVANTE NESTE LANÇAMENTO */}
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Paperclip size={16} color="#e0531a" />
              <strong style={{ fontSize: 12, color: "#0f172a" }}>Anexar Comprovante / NF-e / Documento</strong>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input
                type="text"
                placeholder="Nome do comprovante (ex: Comprovante_NF1024.pdf)"
                value={nomeComprovante}
                onChange={(e) => setNomeComprovante(e.target.value)}
                style={{
                  width: "100%",
                  padding: "7px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />

              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.xml"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setArquivoComprovante(f);
                    if (!nomeComprovante) setNomeComprovante(f.name);
                  }
                }}
                style={{ fontSize: 11 }}
              />
            </div>
          </div>

          {/* CHECKBOX: DAR BAIXA IMEDIATA NO ERP */}
          <div
            style={{
              background: darBaixaImediata ? "#f0fdf4" : "#ffffff",
              border: `1px solid ${darBaixaImediata ? "#86efac" : "#cbd5e1"}`,
              borderRadius: 8,
              padding: 12,
              transition: "all 0.2s",
            }}
          >
            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13 }}>
              <input
                type="checkbox"
                checked={darBaixaImediata}
                onChange={(e) => setDarBaixaImediata(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: "#16a34a" }}
              />
              <strong style={{ color: darBaixaImediata ? "#166534" : "#0f172a" }}>
                ✓ Dar baixa completa agora mesmo no {tipo === "pagar" ? "Contas a Pagar" : "Contas a Receber"}
              </strong>
            </label>

            {darBaixaImediata && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: "1px solid #bbf7d0",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}
                    >
                      Forma de Liquidação
                    </label>
                    <select
                      value={formaLiquidacao}
                      onChange={(e) => setFormaLiquidacao(e.target.value as any)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 12,
                      }}
                    >
                      <option value="pix">PIX Instantâneo</option>
                      <option value="ted">Transferência Bancária TED</option>
                      <option value="boleto">Boleto Bancário Liquidado</option>
                      <option value="cartao">Cartão Corporativo</option>
                      <option value="deposito">Depósito em Conta</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}
                    >
                      Data do Pagamento / Crédito
                    </label>
                    <input
                      type="text"
                      value={dataLiquidacao}
                      onChange={(e) => setDataLiquidacao(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 10px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 3 }}>
                    Conta Bancária {tipo === "pagar" ? "Debitada (Saída)" : "Creditada (Entrada)"}
                  </label>
                  <select
                    value={contaBancaria}
                    onChange={(e) => setContaBancaria(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid #86efac",
                      fontSize: 12,
                    }}
                  >
                    <option value="Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)">
                      Banco do Brasil · Ag 0894 · C/C 28940-1 (Canteiro Léo Pastel)
                    </option>
                    <option value="Sicoob Parecis C/C 11200-5 (Guimarães Matriz)">
                      Sicoob Parecis · Ag 3302 · C/C 11200-5 (Guimarães Matriz)
                    </option>
                    <option value="Caixa Econômica C/C 09412-8 (Obras CEF)">
                      Caixa Econômica Federal · Ag 1420 · C/C 09412-8 (Habitação/CEF)
                    </option>
                  </select>
                </div>

                <div
                  style={{
                    fontSize: 11,
                    color: "#15803d",
                    background: "#dcfce7",
                    padding: "6px 10px",
                    borderRadius: 4,
                  }}
                >
                  ⚡ O sistema gerará automaticamente o protocolo oficial FEBRABAN e atualizará o fluxo de caixa da
                  obra.
                </div>
              </div>
            )}
          </div>

          {/* BOTÕES */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              style={{
                padding: "8px 20px",
                borderRadius: 6,
                border: "none",
                background: tipo === "pagar" ? "#e0531a" : "#16a34a",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 12,
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
              }}
            >
              ✓ Salvar Lançamento no ERP
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
