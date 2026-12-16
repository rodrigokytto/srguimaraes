import { Image as ImageIcon, Paperclip, Plus, Printer, Upload, Wallet, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import type { AnexoObra, MedicaoCanteiro, ObraConstrucao, TituloContasPagarObra } from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onAtualizarObra: (obraAtualizada: ObraConstrucao) => void;
  onExibirToast: (mensagem: string) => void;
}

export default function AbaMedicoesPagamentosBaixa({ obra, onAtualizarObra, onExibirToast }: Props) {
  const [subAba, setSubAba] = useState<"contas_pagar" | "medicoes" | "evidencias">("contas_pagar");

  // LISTAS DE MEDIÇÕES, TÍTULOS E EVIDÊNCIAS (INICIALIZADAS OU VINDAS DA OBRA)
  const [medicoes, setMedicoes] = useState<MedicaoCanteiro[]>(() => {
    if (obra.medicoesCanteiro && obra.medicoesCanteiro.length > 0) return obra.medicoesCanteiro;
    return [
      {
        id: "med-01",
        obraId: obra.id,
        numeroBoletim: "BM-01/2026",
        servicoId: "srv-01",
        servicoDescricao: "Demolições Controladas & Reforço Metálico Estrutural",
        dataMedicao: "15/09/2026",
        engenheiroFiscal: obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
        creaFiscal: obra.creaRt || "CREA-MT 098432/D",
        quantidadeMedidaPeriodo: 1,
        quantidadeAcumulada: 1,
        unidade: "etapa",
        precoUnitario: 32249.7,
        valorBrutoMedicao: 32249.7,
        percentualAvancoPeriodo: 15,
        percentualAvancoAcumulado: 15,
        retencaoInssValor: 1128.74,
        retencaoIssValor: 967.49,
        retencaoGarantiaValor: 1612.49,
        valorLiquidoLiberado: 28540.98,
        status: "paga_baixada",
        dataPagamento: "18/09/2026",
        meioPagamento: "PIX",
        contaBancariaDebitada: "Banco do Brasil C/C 28940-1 (Canteiro)",
        autenticacaoBancaria: "BB-AUT-891044-2026",
        evidencias: [
          {
            id: "ev-01",
            nome: "Foto_Demolicao_Estrutural_01.jpg",
            tipo: "foto_canteiro",
            tamanhoKb: 840,
            dataUpload: "15/09/2026",
            categoriaEvidencia: "foto_canteiro",
          },
          {
            id: "ev-02",
            nome: "Laudo_Inspecao_Lindeiros.pdf",
            tipo: "boletim_medicao",
            tamanhoKb: 1250,
            dataUpload: "15/09/2026",
            categoriaEvidencia: "laudo_fck",
          },
        ],
        observacoes: "Demolições realizadas sem intercorrências nas estruturas vizinhas no Centro de Tangará da Serra.",
      },
      {
        id: "med-02",
        obraId: obra.id,
        numeroBoletim: "BM-02/2026",
        servicoId: "srv-02",
        servicoDescricao: "Adequação de Cozinha Industrial & Exaustão Mecânica",
        dataMedicao: "30/09/2026",
        engenheiroFiscal: obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
        creaFiscal: obra.creaRt || "CREA-MT 098432/D",
        quantidadeMedidaPeriodo: 1,
        quantidadeAcumulada: 1,
        unidade: "etapa",
        precoUnitario: 64500.0,
        valorBrutoMedicao: 64500.0,
        percentualAvancoPeriodo: 30,
        percentualAvancoAcumulado: 45,
        retencaoInssValor: 2257.5,
        retencaoIssValor: 1935.0,
        retencaoGarantiaValor: 3225.0,
        valorLiquidoLiberado: 57082.5,
        status: "paga_baixada",
        dataPagamento: "05/10/2026",
        meioPagamento: "TED",
        contaBancariaDebitada: "Banco do Brasil C/C 28940-1 (Canteiro)",
        autenticacaoBancaria: "BB-AUT-894520-2026",
        evidencias: [
          {
            id: "ev-03",
            nome: "Dutos_Exaustao_Coifa_Inox.jpg",
            tipo: "foto_canteiro",
            tamanhoKb: 920,
            dataUpload: "30/09/2026",
            categoriaEvidencia: "foto_canteiro",
          },
          {
            id: "ev-04",
            nome: "Ensaio_Balanceamento_Exaustor.pdf",
            tipo: "boletim_medicao",
            tamanhoKb: 640,
            dataUpload: "30/09/2026",
            categoriaEvidencia: "laudo_fck",
          },
        ],
        observacoes: "Coifas de centro e exaustor trifásico instalados e testados em 3.500 m³/h.",
      },
      {
        id: "med-03",
        obraId: obra.id,
        numeroBoletim: "BM-03/2026",
        servicoId: "srv-03",
        servicoDescricao: "Instalações de Gás GLP, Sensores & Válvulas Solenóides",
        dataMedicao: "15/10/2026",
        engenheiroFiscal: obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
        creaFiscal: obra.creaRt || "CREA-MT 098432/D",
        quantidadeMedidaPeriodo: 1,
        quantidadeAcumulada: 1,
        unidade: "etapa",
        precoUnitario: 43000.0,
        valorBrutoMedicao: 43000.0,
        percentualAvancoPeriodo: 20,
        percentualAvancoAcumulado: 65,
        retencaoInssValor: 1505.0,
        retencaoIssValor: 1290.0,
        retencaoGarantiaValor: 2150.0,
        valorLiquidoLiberado: 38055.0,
        status: "paga_baixada",
        dataPagamento: "18/10/2026",
        meioPagamento: "PIX",
        contaBancariaDebitada: "Banco do Brasil C/C 28940-1 (Canteiro)",
        autenticacaoBancaria: "BB-AUT-899120-2026",
        evidencias: [
          {
            id: "ev-05",
            nome: "Teste_Pressao_Estanqueidade_150psi.jpg",
            tipo: "foto_canteiro",
            tamanhoKb: 1100,
            dataUpload: "15/10/2026",
            categoriaEvidencia: "laudo_fck",
          },
        ],
        observacoes: "Teste de estanqueidade a 150 PSI aprovado sem perda manométrica durante 2 horas.",
      },
      {
        id: "med-04",
        obraId: obra.id,
        numeroBoletim: "BM-04/2026",
        servicoId: "srv-04",
        servicoDescricao: "Revestimento Epóxi Autonivelante & Fachada ACM",
        dataMedicao: "10/11/2026",
        engenheiroFiscal: obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
        creaFiscal: obra.creaRt || "CREA-MT 098432/D",
        quantidadeMedidaPeriodo: 1,
        quantidadeAcumulada: 1,
        unidade: "etapa",
        precoUnitario: 65225.3,
        valorBrutoMedicao: 65225.3,
        percentualAvancoPeriodo: 30.3,
        percentualAvancoAcumulado: 95.3,
        retencaoInssValor: 2282.89,
        retencaoIssValor: 1956.76,
        retencaoGarantiaValor: 3261.27,
        valorLiquidoLiberado: 57724.38,
        status: "pendente_pagamento",
        evidencias: [
          {
            id: "ev-06",
            nome: "Foto_Piso_Epoxi_Autonivelante_Lavavel.jpg",
            tipo: "foto_canteiro",
            tamanhoKb: 1350,
            dataUpload: "10/11/2026",
            categoriaEvidencia: "foto_canteiro",
          },
          {
            id: "ev-07",
            nome: "Laudo_Aderencia_Piso_NBR_14050.pdf",
            tipo: "boletim_medicao",
            tamanhoKb: 780,
            dataUpload: "10/11/2026",
            categoriaEvidencia: "laudo_fck",
          },
        ],
        observacoes: "Piso epóxi curado e fachada ACM finalizada. Aguardando liberação e vistoria do Habite-se.",
      },
    ];
  });

  const [titulos, setTitulos] = useState<TituloContasPagarObra[]>(() => {
    if (obra.titulosContasPagar && obra.titulosContasPagar.length > 0) return obra.titulosContasPagar;
    return [
      {
        id: "cp-01",
        obraId: obra.id,
        medicaoId: "med-01",
        numeroDocumento: "DOC-MED-01/2026",
        favorecido: "Empreiteira Parecis & Demolições Eireli",
        documentoFavorecido: "08.432.190/0001-44",
        descricao: "Medição 01 · Demolições Controladas & Reforço Metálico",
        categoria: "Subempreiteiros & Mão de Obra",
        valorBruto: 32249.7,
        retencoes: 3708.72,
        valorLiquido: 28540.98,
        vencimento: "18/09/2026",
        dataPagamento: "18/09/2026",
        formaPagamento: "pix",
        chavePix: "financeiro@empreiteiraparecis.com.br",
        contaOrigem: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pago",
        baixadoEmContasAPagar: true,
        autenticacaoBancaria: "BB-AUT-891044-2026-PIX",
        comprovanteNome: "Comprovante_PIX_Medicao_01.pdf",
      },
      {
        id: "cp-02",
        obraId: obra.id,
        medicaoId: "med-02",
        numeroDocumento: "DOC-MED-02/2026",
        favorecido: "Inox Parecis & Climatização Industrial Ltda",
        documentoFavorecido: "14.908.214/0001-92",
        descricao: "Medição 02 · Coifas Inox 304, Dutos e Exaustor Centrífugo",
        categoria: "Instalações Mecânicas & Climatização",
        valorBruto: 64500.0,
        retencoes: 7417.5,
        valorLiquido: 57082.5,
        vencimento: "05/10/2026",
        dataPagamento: "05/10/2026",
        formaPagamento: "ted",
        contaOrigem: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pago",
        baixadoEmContasAPagar: true,
        autenticacaoBancaria: "BB-AUT-894520-2026-TED",
        comprovanteNome: "Comprovante_TED_Medicao_02.pdf",
      },
      {
        id: "cp-03",
        obraId: obra.id,
        medicaoId: "med-03",
        numeroDocumento: "DOC-MED-03/2026",
        favorecido: "Gás Tech Tangará & Tubulações Especiais",
        documentoFavorecido: "22.391.802/0001-15",
        descricao: "Medição 03 · Rede de Cobre Classe A, Válvulas Solenóides e Central GLP",
        categoria: "Instalações de Gás GLP",
        valorBruto: 43000.0,
        retencoes: 4945.0,
        valorLiquido: 38055.0,
        vencimento: "18/10/2026",
        dataPagamento: "18/10/2026",
        formaPagamento: "pix",
        chavePix: "22391802000115",
        contaOrigem: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pago",
        baixadoEmContasAPagar: true,
        autenticacaoBancaria: "BB-AUT-899120-2026-PIX",
        comprovanteNome: "Comprovante_PIX_Medicao_03.pdf",
      },
      {
        id: "cp-04",
        obraId: obra.id,
        medicaoId: "med-04",
        numeroDocumento: "DOC-MED-04/2026",
        favorecido: "Epóxi Parecis & Fachadas Modernas Ltda",
        documentoFavorecido: "31.849.201/0001-83",
        descricao: "Medição 04 · Piso Epóxi Autonivelante e Revestimento em ACM",
        categoria: "Acabamentos & Fachadas",
        valorBruto: 65225.3,
        retencoes: 7500.92,
        valorLiquido: 57724.38,
        vencimento: "20/11/2026",
        formaPagamento: "pix",
        chavePix: "financeiro@epoxiparecis.com.br",
        contaOrigem: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pendente",
        baixadoEmContasAPagar: false,
      },
    ];
  });

  // MODAL DE NOVA MEDIÇÃO
  const [modalNovaMedicao, setModalNovaMedicao] = useState<boolean>(false);
  const [formMedicao, setFormMedicao] = useState({
    servicoDescricao: "Fachada ACM, Letreiro LED e Vistoria Bombeiros",
    avancoPeriodoPct: 10,
    valorBruto: 9974.5,
    engenheiro: obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
    crea: obra.creaRt || "CREA-MT 098432/D",
    observacoes: "Etapa de conclusão dos arremates de fachada e preparação para AVCB.",
    favorecidoNome: "Alumínios Tangará & Comunicação Visual",
    favorecidoCnpj: "19.821.440/0001-92",
    evidenciaNome: "Vistoria_Final_Fachada_Letreiro.jpg",
  });

  // MODAL DE PAGAMENTO & BAIXA NO CONTAS A PAGAR
  const [tituloEmPagamento, setTituloEmPagamento] = useState<TituloContasPagarObra | null>(null);
  const [formaPagamento, setFormaPagamento] = useState<"pix" | "ted" | "boleto" | "cartao">("pix");
  const [contaBancaria, setContaBancaria] = useState<string>("Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)");
  const [chavePix, setChavePix] = useState<string>("");
  const [dataLiquidacao, setDataLiquidacao] = useState<string>(new Date().toLocaleDateString("pt-BR"));
  const [anexoComprovanteNome, setAnexoComprovanteNome] = useState<string>("");

  // MODAL DE ANEXO DE EVIDÊNCIAS
  const [modalEvidenciaAberto, setModalEvidenciaAberto] = useState<boolean>(false);
  const [novaEvidencia, setNovaEvidencia] = useState({
    nome: "",
    categoria: "foto_canteiro" as const,
    arquivoCarregado: null as File | null,
    previewUrl: "",
  });

  // RECIBO MODAL DE QUITAÇÃO
  const [reciboVisualizacao, setReciboVisualizacao] = useState<TituloContasPagarObra | null>(null);

  // MÉTRICAS CONSOLIDADAS
  const totalOrcado = obra.custoOrcadoSinapi || 214999.5;
  const totalMedido = medicoes.reduce((acc, m) => acc + m.valorBrutoMedicao, 0);
  const totalLiquidado = titulos.filter((t) => t.status === "pago").reduce((acc, t) => acc + t.valorLiquido, 0);
  const totalPendente = titulos.filter((t) => t.status === "pendente").reduce((acc, t) => acc + t.valorLiquido, 0);
  const totalRetencoes = titulos.reduce((acc, t) => acc + t.retencoes, 0);

  // SALVAR NOVA MEDIÇÃO COM GERAÇÃO AUTOMÁTICA DE TÍTULO A PAGAR
  const handleCriarMedicao = (e: React.FormEvent) => {
    e.preventDefault();
    const idMed = `med-${Date.now()}`;
    const idCp = `cp-${Date.now()}`;
    const retInss = formMedicao.valorBruto * 0.035;
    const retIss = formMedicao.valorBruto * 0.03;
    const retGarantia = formMedicao.valorBruto * 0.05;
    const totalRet = retInss + retIss + retGarantia;
    const valorLiq = formMedicao.valorBruto - totalRet;

    const novaMed: MedicaoCanteiro = {
      id: idMed,
      obraId: obra.id,
      numeroBoletim: `BM-0${medicoes.length + 1}/2026`,
      servicoId: "srv-novo",
      servicoDescricao: formMedicao.servicoDescricao,
      dataMedicao: new Date().toLocaleDateString("pt-BR"),
      engenheiroFiscal: formMedicao.engenheiro,
      creaFiscal: formMedicao.crea,
      quantidadeMedidaPeriodo: 1,
      quantidadeAcumulada: 1,
      unidade: "vb",
      precoUnitario: formMedicao.valorBruto,
      valorBrutoMedicao: formMedicao.valorBruto,
      percentualAvancoPeriodo: formMedicao.avancoPeriodoPct,
      percentualAvancoAcumulado: Math.min(100, (obra.percentualConcluido || 95) + formMedicao.avancoPeriodoPct),
      retencaoInssValor: retInss,
      retencaoIssValor: retIss,
      retencaoGarantiaValor: retGarantia,
      valorLiquidoLiberado: valorLiq,
      status: "pendente_pagamento",
      evidencias: formMedicao.evidenciaNome
        ? [
            {
              id: `ev-${Date.now()}`,
              nome: formMedicao.evidenciaNome,
              tipo: "foto_canteiro",
              tamanhoKb: 950,
              dataUpload: new Date().toLocaleDateString("pt-BR"),
              categoriaEvidencia: "foto_canteiro",
            },
          ]
        : [],
      observacoes: formMedicao.observacoes,
      lancamentoContasPagarId: idCp,
    };

    const novoTitulo: TituloContasPagarObra = {
      id: idCp,
      obraId: obra.id,
      medicaoId: idMed,
      numeroDocumento: `DOC-${novaMed.numeroBoletim}`,
      favorecido: formMedicao.favorecidoNome,
      documentoFavorecido: formMedicao.favorecidoCnpj,
      descricao: `Medição ${novaMed.numeroBoletim} · ${formMedicao.servicoDescricao}`,
      categoria: "Serviços Técnicos de Engenharia",
      valorBruto: formMedicao.valorBruto,
      retencoes: totalRet,
      valorLiquido: valorLiq,
      vencimento: new Date(Date.now() + 10 * 86400000).toLocaleDateString("pt-BR"),
      status: "pendente",
      baixadoEmContasAPagar: false,
    };

    const novasMedicoes = [...medicoes, novaMed];
    const novosTitulos = [...titulos, novoTitulo];

    setMedicoes(novasMedicoes);
    setTitulos(novosTitulos);

    // Salva na obra
    onAtualizarObra({
      ...obra,
      medicoesCanteiro: novasMedicoes,
      titulosContasPagar: novosTitulos,
    });

    setModalNovaMedicao(false);
    onExibirToast(
      `✓ Medição ${novaMed.numeroBoletim} lançada com sucesso! Gerado automaticamente título a pagar de ${valorLiq.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}.`,
    );
  };

  // EXECUTAR PAGAMENTO & BAIXA AUTOMÁTICA NO CONTAS A PAGAR
  const handleConfirmarPagamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloEmPagamento) return;

    const autenticacao = `FEBRABAN-${formaPagamento.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
    const comprovanteGerado =
      anexoComprovanteNome || `Comprovante_${formaPagamento.toUpperCase()}_${tituloEmPagamento.numeroDocumento}.pdf`;

    // Atualiza título para pago e baixado
    const titulosAtualizados = titulos.map((t) => {
      if (t.id === tituloEmPagamento.id) {
        return {
          ...t,
          status: "pago" as const,
          baixadoEmContasAPagar: true,
          dataPagamento: dataLiquidacao,
          formaPagamento,
          chavePix: chavePix || t.chavePix,
          contaOrigem: contaBancaria,
          autenticacaoBancaria: autenticacao,
          comprovanteNome: comprovanteGerado,
        };
      }
      return t;
    });

    // Atualiza medição vinculada caso exista
    const medicoesAtualizadas = medicoes.map((m) => {
      if (m.id === tituloEmPagamento.medicaoId) {
        return {
          ...m,
          status: "paga_baixada" as const,
          dataPagamento: dataLiquidacao,
          meioPagamento: formaPagamento.toUpperCase(),
          contaBancariaDebitada: contaBancaria,
          autenticacaoBancaria: autenticacao,
        };
      }
      return m;
    });

    setTitulos(titulosAtualizados);
    setMedicoes(medicoesAtualizadas);

    // Recalcula Custo Real da Obra
    const novoCustoRealizado = titulosAtualizados
      .filter((t) => t.status === "pago")
      .reduce((acc, t) => acc + t.valorBruto, 0);

    onAtualizarObra({
      ...obra,
      custoRealizado: Math.round(novoCustoRealizado),
      titulosContasPagar: titulosAtualizados,
      medicoesCanteiro: medicoesAtualizadas,
    });

    const valorFormatado = tituloEmPagamento.valorLiquido.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    onExibirToast(
      `✓ Pagamento de ${valorFormatado} liquidado e baixado no Contas a Pagar do ERP! Protocolo: ${autenticacao}`,
    );

    setTituloEmPagamento(null);
  };

  // UPLOAD DE EVIDÊNCIA
  const handleUploadEvidencia = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaEvidencia.nome.trim()) return;

    const novoAnx: AnexoObra = {
      id: `ev-${Date.now()}`,
      nome: novaEvidencia.nome,
      tipo: novaEvidencia.categoria === "foto_canteiro" ? "foto_canteiro" : "boletim_medicao",
      tamanhoKb: novaEvidencia.arquivoCarregado ? Math.round(novaEvidencia.arquivoCarregado.size / 1024) : 950,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      categoriaEvidencia: novaEvidencia.categoria,
    };

    const anexosAtualizados = obra.anexos ? [...obra.anexos, novoAnx] : [novoAnx];
    onAtualizarObra({
      ...obra,
      anexos: anexosAtualizados,
    });

    setModalEvidenciaAberto(false);
    setNovaEvidencia({ nome: "", categoria: "foto_canteiro", arquivoCarregado: null, previewUrl: "" });
    onExibirToast(`✓ Evidência "${novoAnx.nome}" anexada com sucesso à obra!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* CABEÇALHO RESUMO FINANCEIRO (MINIMALISTA, CORES DO SISTEMA) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
            marginBottom: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 4,
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#047857",
                  letterSpacing: 0.5,
                }}
              >
                GESTÃO FINANCEIRA DE CANTEIRO & BAIXA AUTOMÁTICA
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                {obra.nome} · Centro de Custo CC-{obra.id.toUpperCase()}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Medições Técnicas, Evidências Fotográficas e Liquidação de Contas a Pagar
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Toda liquidação executada nesta tela realiza a baixa contábil e fiscal automática no razão da construtora.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModalNovaMedicao(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#e0531a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#ffffff",
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(224, 83, 26, 0.2)",
              }}
            >
              <Plus size={16} /> Nova Medição Técnica
            </button>

            <button
              type="button"
              onClick={() => setModalEvidenciaAberto(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#0f172a",
                cursor: "pointer",
              }}
            >
              <Paperclip size={15} color="#e0531a" /> Anexar Evidências
            </button>
          </div>
        </div>

        {/* 5 CARDS DE MÉTRICAS FINANCEIRAS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            paddingTop: 16,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Orçamento Homologado (BAC):</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
              {totalOrcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#64748b" }}>SINAPI Mato Grosso</span>
          </div>

          <div style={{ background: "#f0fdf4", padding: "12px 14px", borderRadius: 8, border: "1px solid #bbf7d0" }}>
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>Total Medido em Campo:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#15803d", marginTop: 2 }}>
              {totalMedido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#166534" }}>{medicoes.length} boletins aprovados</span>
          </div>

          <div style={{ background: "#ecfdf5", padding: "12px 14px", borderRadius: 8, border: "1px solid #a7f3d0" }}>
            <span style={{ fontSize: 11, color: "#047857", fontWeight: 700 }}>Liquidado no Contas a Pagar:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#047857", marginTop: 2 }}>
              {totalLiquidado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#047857" }}>✓ Baixa contábil automática</span>
          </div>

          <div style={{ background: "#fff7ed", padding: "12px 14px", borderRadius: 8, border: "1px solid #fed7aa" }}>
            <span style={{ fontSize: 11, color: "#c2410c", fontWeight: 700 }}>Pendente de Pagamento:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#ea580c", marginTop: 2 }}>
              {totalPendente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#c2410c" }}>Aguardando liquidação</span>
          </div>

          <div style={{ background: "#fdf4ff", padding: "12px 14px", borderRadius: 8, border: "1px solid #f0abfc" }}>
            <span style={{ fontSize: 11, color: "#86198f", fontWeight: 700 }}>Retenções em Caução:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#a21caf", marginTop: 2 }}>
              {totalRetencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#86198f" }}>INSS, ISS e Caução</span>
          </div>
        </div>

        {/* NAVEGAÇÃO INTERNA ENTRE ABAS */}
        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
          <button
            type="button"
            onClick={() => setSubAba("contas_pagar")}
            style={{
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              background: subAba === "contas_pagar" ? "#e0531a" : "#f1f5f9",
              color: subAba === "contas_pagar" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            💳 Títulos em Contas a Pagar ({titulos.length})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("medicoes")}
            style={{
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              background: subAba === "medicoes" ? "#e0531a" : "#f1f5f9",
              color: subAba === "medicoes" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            📏 Boletins de Medição ({medicoes.length})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("evidencias")}
            style={{
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              background: subAba === "evidencias" ? "#e0531a" : "#f1f5f9",
              color: subAba === "evidencias" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            📎 Galeria de Evidências Fotográficas & Laudos ({obra.anexos ? obra.anexos.length : 0})
          </button>
        </div>
      </div>

      {/* SUB-ABA 1: CONTAS A PAGAR & BAIXA AUTOMÁTICA */}
      {subAba === "contas_pagar" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            overflowX: "auto",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <div
            style={{
              padding: "14px 18px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <strong style={{ fontSize: 14, color: "#0f172a" }}>
              Títulos a Pagar Vinculados ao Canteiro (Baixa Automática no Razão ERP)
            </strong>
            <span style={{ fontSize: 12, color: "#64748b" }}>
              Clique em <strong>"Pagar & Baixar"</strong> para liquidar e dar baixa imediata no Contas a Pagar
            </span>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 }}>
            <thead>
              <tr
                style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 800 }}
              >
                <th style={{ padding: "10px 14px" }}>Documento</th>
                <th style={{ padding: "10px 14px" }}>Favorecido / Fornecedor</th>
                <th style={{ padding: "10px 14px" }}>Descrição do Serviço / Medição</th>
                <th style={{ padding: "10px 14px" }}>Vencimento</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Valor Bruto</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Retenções</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Valor Líquido</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Status Contas a Pagar</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Ação / Liquidação</th>
              </tr>
            </thead>
            <tbody>
              {titulos.map((t) => {
                const pago = t.status === "pago";
                return (
                  <tr
                    key={t.id}
                    style={{ borderBottom: "1px solid #f1f5f9", background: pago ? "#ffffff" : "#fffdfb" }}
                  >
                    <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700, color: "#1e293b" }}>
                      {t.numeroDocumento}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ display: "block", color: "#0f172a" }}>{t.favorecido}</strong>
                      <span style={{ fontSize: 10, color: "#64748b" }}>CNPJ: {t.documentoFavorecido}</span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#334155" }}>
                      <div>{t.descricao}</div>
                      <span
                        style={{
                          fontSize: 10,
                          color: "#d97706",
                          background: "#fffbeb",
                          padding: "1px 5px",
                          borderRadius: 3,
                        }}
                      >
                        {t.categoria}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#64748b" }}>{t.vencimento}</td>
                    <td style={{ padding: "12px 14px", textAlign: "right", color: "#64748b" }}>
                      {t.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", color: "#dc2626" }}>
                      -{t.retencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                      {t.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      {pago ? (
                        <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: 4,
                              background: "#dcfce7",
                              border: "1px solid #86efac",
                              color: "#15803d",
                              fontSize: 10,
                              fontWeight: 800,
                            }}
                          >
                            ✓ PAGO & BAIXADO
                          </span>
                          <span style={{ fontSize: 9, color: "#16a34a", marginTop: 2 }}>
                            {t.dataPagamento} · {t.formaPagamento?.toUpperCase()}
                          </span>
                        </div>
                      ) : (
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: 4,
                            background: "#fff7ed",
                            border: "1px solid #fed7aa",
                            color: "#c2410c",
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          PENDENTE
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      {pago ? (
                        <button
                          type="button"
                          onClick={() => setReciboVisualizacao(t)}
                          style={{
                            padding: "5px 10px",
                            background: "#f0fdf4",
                            border: "1px solid #bbf7d0",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#166534",
                            cursor: "pointer",
                          }}
                        >
                          🧾 Ver Recibo
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setTituloEmPagamento(t);
                            setChavePix(t.chavePix || "");
                          }}
                          style={{
                            padding: "6px 12px",
                            background: "#e0531a",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            color: "#ffffff",
                            cursor: "pointer",
                            boxShadow: "0 1px 3px rgba(224, 83, 26, 0.2)",
                          }}
                        >
                          💳 Pagar & Baixar
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SUB-ABA 2: BOLETINS DE MEDIÇÃO */}
      {subAba === "medicoes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {medicoes.map((m) => (
            <div
              key={m.id}
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: 10,
                padding: "16px 20px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#d97706",
                        background: "#fffbeb",
                        padding: "2px 6px",
                        borderRadius: 4,
                      }}
                    >
                      {m.numeroBoletim}
                    </span>
                    <strong style={{ fontSize: 15, color: "#0f172a" }}>{m.servicoDescricao}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Data da Medição: <strong>{m.dataMedicao}</strong> · Fiscal: <strong>{m.engenheiroFiscal}</strong> (
                    {m.creaFiscal})
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                    {m.valorLiquidoLiberado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    Bruto: {m.valorBrutoMedicao.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ·
                    Avanço: {m.percentualAvancoPeriodo}%
                  </span>
                </div>
              </div>

              {/* EVIDÊNCIAS ANEXADAS */}
              {m.evidencias && m.evidencias.length > 0 && (
                <div
                  style={{
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: "1px solid #f1f5f9",
                    display: "flex",
                    gap: 8,
                    alignItems: "center",
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>Evidências da Medição:</span>
                  {m.evidencias.map((ev) => (
                    <span
                      key={ev.id}
                      style={{
                        fontSize: 11,
                        background: "#f8fafc",
                        border: "1px solid #cbd5e1",
                        borderRadius: 4,
                        padding: "2px 8px",
                        color: "#0f172a",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      📎 {ev.nome} ({ev.tamanhoKb} KB)
                    </span>
                  ))}
                </div>
              )}

              <div
                style={{
                  marginTop: 8,
                  fontSize: 11,
                  color: "#475569",
                  background: "#f8fafc",
                  padding: "8px 12px",
                  borderRadius: 6,
                }}
              >
                <strong>Parecer da Fiscalização:</strong> {m.observacoes}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-ABA 3: GALERIA DE EVIDÊNCIAS */}
      {subAba === "evidencias" && (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            padding: 20,
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <strong style={{ fontSize: 15, color: "#0f172a" }}>
                Acervo de Evidências Fotográficas e Laudos Técnicos
              </strong>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                Rastreabilidade documental com fotos de canteiro, ensaios fck, vistorias e comprovantes fiscais.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalEvidenciaAberto(true)}
              style={{
                padding: "8px 14px",
                background: "#e0531a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              + Subir Foto / Laudo
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
            {(obra.anexos || []).map((anx) => (
              <div
                key={anx.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 12,
                  background: "#f8fafc",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      height: 110,
                      background: "#e2e8f0",
                      borderRadius: 6,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#64748b",
                    }}
                  >
                    <ImageIcon size={36} color="#94a3b8" />
                  </div>
                  <strong
                    style={{ display: "block", fontSize: 12, color: "#0f172a", marginTop: 8, wordBreak: "break-all" }}
                  >
                    {anx.nome}
                  </strong>
                  <span style={{ fontSize: 10, color: "#64748b" }}>
                    {anx.tamanhoKb} KB · {anx.dataUpload}
                  </span>
                </div>
                <div style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
                    {anx.tipo.replace("_", " ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => onExibirToast(`Visualizando arquivo "${anx.nome}"`)}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: 4,
                      padding: "3px 8px",
                      fontSize: 11,
                      cursor: "pointer",
                    }}
                  >
                    Visualizar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: NOVA MEDIÇÃO TÉCNICA */}
      {modalNovaMedicao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            zIndex: 9999,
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
              maxWidth: 620,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: 16, color: "#0f172a" }}>Lançar Nova Medição Técnica de Canteiro</strong>
              <button
                type="button"
                onClick={() => setModalNovaMedicao(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleCriarMedicao}
              style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Serviço / Frente Medida
                </label>
                <input
                  type="text"
                  required
                  value={formMedicao.servicoDescricao}
                  onChange={(e) => setFormMedicao({ ...formMedicao, servicoDescricao: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    % Avanço Desta Medição
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={formMedicao.avancoPeriodoPct}
                    onChange={(e) => setFormMedicao({ ...formMedicao, avancoPeriodoPct: Number(e.target.value) })}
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
                    Valor Bruto Medido (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formMedicao.valorBruto}
                    onChange={(e) => setFormMedicao({ ...formMedicao, valorBruto: Number(e.target.value) })}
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
                    Favorecido (Empreiteiro / Fornecedor)
                  </label>
                  <input
                    type="text"
                    required
                    value={formMedicao.favorecidoNome}
                    onChange={(e) => setFormMedicao({ ...formMedicao, favorecidoNome: e.target.value })}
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
                    CNPJ / CPF do Favorecido
                  </label>
                  <input
                    type="text"
                    required
                    value={formMedicao.favorecidoCnpj}
                    onChange={(e) => setFormMedicao({ ...formMedicao, favorecidoCnpj: e.target.value })}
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
                  Evidência Fotográfica ou Laudo Anexado (Nome do Arquivo)
                </label>
                <input
                  type="text"
                  value={formMedicao.evidenciaNome}
                  onChange={(e) => setFormMedicao({ ...formMedicao, evidenciaNome: e.target.value })}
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
                  Parecer Técnico da Fiscalização
                </label>
                <textarea
                  rows={2}
                  value={formMedicao.observacoes}
                  onChange={(e) => setFormMedicao({ ...formMedicao, observacoes: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 12,
                  color: "#065f46",
                }}
              >
                ⚡ <strong>Ação Automática:</strong> Ao aprovar esta medição, o sistema criará imediatamente o título no{" "}
                <strong>Contas a Pagar</strong> da obra, pronto para liquidação bancária.
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaMedicao(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#e0531a",
                    color: "#ffffff",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ✓ Aprovar Medição & Gerar Contas a Pagar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EFETUAR PAGAMENTO & BAIXA AUTOMÁTICA EM CONTAS A PAGAR */}
      {tituloEmPagamento && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            zIndex: 9999,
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
              maxWidth: 580,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Wallet size={20} color="#e0531a" />
                <strong style={{ fontSize: 16, color: "#0f172a" }}>Liquidação & Baixa no Contas a Pagar</strong>
              </div>
              <button
                type="button"
                onClick={() => setTituloEmPagamento(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleConfirmarPagamento}
              style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12, color: "#64748b" }}>Título / Documento:</span>
                  <strong style={{ fontSize: 12, color: "#0f172a" }}>{tituloEmPagamento.numeroDocumento}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  <span style={{ fontSize: 12, color: "#64748b" }}>Favorecido:</span>
                  <strong style={{ fontSize: 12, color: "#0f172a" }}>{tituloEmPagamento.favorecido}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  <span style={{ fontSize: 12, color: "#64748b" }}>Valor Bruto:</span>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    {tituloEmPagamento.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                  <span style={{ fontSize: 12, color: "#dc2626" }}>Retenções Legais:</span>
                  <span style={{ fontSize: 12, color: "#dc2626" }}>
                    -{tituloEmPagamento.retencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: "1px solid #cbd5e1",
                  }}
                >
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>Valor Líquido a Pagar:</strong>
                  <strong style={{ fontSize: 18, color: "#15803d" }}>
                    {tituloEmPagamento.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Forma de Pagamento
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 6 }}>
                  {(["pix", "ted", "boleto", "cartao"] as const).map((fp) => (
                    <button
                      key={fp}
                      type="button"
                      onClick={() => setFormaPagamento(fp)}
                      style={{
                        padding: "8px",
                        borderRadius: 6,
                        border: formaPagamento === fp ? "2px solid #e0531a" : "1px solid #cbd5e1",
                        background: formaPagamento === fp ? "#fff7ed" : "#ffffff",
                        color: formaPagamento === fp ? "#c2410c" : "#334155",
                        fontWeight: 800,
                        fontSize: 11,
                        cursor: "pointer",
                      }}
                    >
                      {fp.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              {formaPagamento === "pix" && (
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Chave PIX do Favorecido
                  </label>
                  <input
                    type="text"
                    required
                    value={chavePix}
                    onChange={(e) => setChavePix(e.target.value)}
                    placeholder="Chave CNPJ, e-mail, telefone ou aleatória"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              )}

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Conta Bancária Debitada (Guimarães Construtora)
                </label>
                <select
                  value={contaBancaria}
                  onChange={(e) => setContaBancaria(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Data do Pagamento
                  </label>
                  <input
                    type="text"
                    value={dataLiquidacao}
                    onChange={(e) => setDataLiquidacao(e.target.value)}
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
                    Comprovante Bancário (Nome ou Arquivo)
                  </label>
                  <input
                    type="text"
                    value={anexoComprovanteNome}
                    onChange={(e) => setAnexoComprovanteNome(e.target.value)}
                    placeholder="Comprovante_Transferencia.pdf"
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

              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #86efac",
                  borderRadius: 8,
                  padding: 12,
                  fontSize: 12,
                  color: "#166534",
                }}
              >
                ✓ <strong>Baixa Automática Garantida:</strong> Ao clicar em confirmar, o título será baixado com status{" "}
                <strong>PAGO</strong> no Contas a Pagar do ERP, com protocolo de autenticação bancária e atualização
                imediata do Custo Real (CR) da obra.
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setTituloEmPagamento(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#15803d",
                    color: "#ffffff",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ✓ Confirmar Pagamento & Baixar no Contas a Pagar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ANEXAR EVIDÊNCIAS FOTOGRÁFICAS / LAUDOS */}
      {modalEvidenciaAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            zIndex: 9999,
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
              maxWidth: 520,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <strong style={{ fontSize: 16, color: "#0f172a" }}>Anexar Evidência ao Canteiro de Obras</strong>
              <button
                type="button"
                onClick={() => setModalEvidenciaAberto(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleUploadEvidencia}
              style={{ padding: "20px", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Categoria do Documento
                </label>
                <select
                  value={novaEvidencia.categoria}
                  onChange={(e) => setNovaEvidencia({ ...novaEvidencia, categoria: e.target.value as any })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="foto_canteiro">📸 Foto de Canteiro (Avanço Físico)</option>
                  <option value="laudo_fck">🧪 Laudo Técnico / Ensaio de Rompimento fck</option>
                  <option value="nota_fiscal">🧾 Nota Fiscal Eletrônica (NF-e)</option>
                  <option value="comprovante_baixa">🏦 Comprovante de Pagamento Bancário</option>
                  <option value="art_projeto">📋 ART de Execução / CREA-MT</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome ou Identificação do Arquivo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Foto_Concretagem_Viga_V102.jpg"
                  value={novaEvidencia.nome}
                  onChange={(e) => setNovaEvidencia({ ...novaEvidencia, nome: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div
                style={{
                  border: "2px dashed #cbd5e1",
                  borderRadius: 8,
                  padding: 24,
                  textAlign: "center",
                  background: "#f8fafc",
                  cursor: "pointer",
                }}
              >
                <Upload size={28} color="#94a3b8" style={{ margin: "0 auto 8px" }} />
                <div style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>
                  Arraste ou clique para selecionar o arquivo real
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                  Suporta JPG, PNG, PDF, DWG e planilhas até 25MB
                </div>
                <input
                  type="file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setNovaEvidencia({
                        ...novaEvidencia,
                        arquivoCarregado: f,
                        nome: f.name,
                      });
                    }
                  }}
                  style={{ marginTop: 10, fontSize: 12 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalEvidenciaAberto(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#334155",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#e0531a",
                    color: "#ffffff",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ✓ Anexar Evidência à Obra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: RECIBO FORMAL DE QUITAÇÃO & BAIXA CONTÁBIL */}
      {reciboVisualizacao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            zIndex: 9999,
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
              maxWidth: 600,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "2px solid #e0531a",
                paddingBottom: 14,
              }}
            >
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#e0531a", textTransform: "uppercase" }}>
                  Guimarães Construtora & Engenharia LTDA
                </span>
                <h3 style={{ margin: "4px 0 0", fontSize: 18, color: "#0f172a" }}>
                  Recibo Oficial de Quitação & Baixa Financeira
                </h3>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  Canteiro Tangará da Serra · CNPJ 12.894.201/0001-90
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReciboVisualizacao(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: "18px 0", display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Número do Título:</span>
                <strong style={{ color: "#0f172a" }}>{reciboVisualizacao.numeroDocumento}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Favorecido:</span>
                <strong style={{ color: "#0f172a" }}>
                  {reciboVisualizacao.favorecido} (CNPJ {reciboVisualizacao.documentoFavorecido})
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Descrição:</span>
                <span style={{ color: "#0f172a" }}>{reciboVisualizacao.descricao}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Valor Bruto:</span>
                <span>
                  {reciboVisualizacao.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#dc2626" }}>Retenções Deduções (INSS / ISS):</span>
                <span style={{ color: "#dc2626" }}>
                  -{reciboVisualizacao.retencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: 8,
                  borderTop: "1px dashed #cbd5e1",
                }}
              >
                <strong style={{ fontSize: 15, color: "#0f172a" }}>Valor Total Quitado:</strong>
                <strong style={{ fontSize: 18, color: "#15803d" }}>
                  {reciboVisualizacao.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Data da Liquidação:</span>
                <strong style={{ color: "#0f172a" }}>{reciboVisualizacao.dataPagamento}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Conta Debitada:</span>
                <span>{reciboVisualizacao.contaOrigem}</span>
              </div>
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  padding: "10px 14px",
                  borderRadius: 6,
                  marginTop: 8,
                }}
              >
                <span style={{ fontSize: 11, color: "#166534", fontWeight: 700, display: "block" }}>
                  Autenticação Bancária Oficial:
                </span>
                <strong style={{ fontSize: 13, color: "#15803d", fontFamily: "monospace" }}>
                  {reciboVisualizacao.autenticacaoBancaria}
                </strong>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
                paddingTop: 14,
                borderTop: "1px solid #e2e8f0",
              }}
            >
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Printer size={15} /> Imprimir Comprovante
              </button>
              <button
                type="button"
                onClick={() => setReciboVisualizacao(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
