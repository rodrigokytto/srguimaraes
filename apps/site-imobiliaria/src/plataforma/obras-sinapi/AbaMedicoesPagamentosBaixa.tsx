import {
  ArrowDownCircle,
  ArrowUpCircle,
  CloudCheck,
  ExternalLink,
  FileCheck,
  Image as ImageIcon,
  Link2,
  Paperclip,
  PieChart,
  Plus,
  RefreshCw,
  Search,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ModalAnexarComprovante from "./ModalAnexarComprovante";
import ModalDisparoWhatsappObra from "./ModalDisparoWhatsappObra";
import ModalLancamentoFinanceiro from "./ModalLancamentoFinanceiro";
import ModalLiquidacaoReceber from "./ModalLiquidacaoReceber";
import { ModalNovaMedicaoTecnica } from "./ModalNovaMedicaoTecnica";
import ModalReciboOficial from "./ModalReciboOficial";
import ModalRelatorioOficialMedicao from "./ModalRelatorioOficialMedicao";
import ModalVisualizadorEvidencia from "./ModalVisualizadorEvidencia";
import PainelControleCustosPontosAtencao from "./PainelControleCustosPontosAtencao";
import { assinaturaTitulo, sincronizarFinanceiroProjeto } from "./sincronizacaoFinanceiraProjetos";
import type {
  AnexoObra,
  ComprovanteAnexo,
  MedicaoCanteiro,
  ObraConstrucao,
  TituloContasPagarObra,
  TituloContasReceberObra,
} from "./tiposObrasSinapi";

interface Props {
  obra: ObraConstrucao;
  onAtualizarObra: (obraAtualizada: ObraConstrucao) => void;
  onExibirToast: (mensagem: string) => void;
  servicoFiltroId?: string;
  subAbaInicial?: "contas_pagar" | "contas_receber" | "medicoes" | "evidencias" | "controle_custos";
}

function SeloErpRazao({ tipo, msg }: { tipo: "erp" | "ok" | "erro"; msg?: string }) {
  const cfg =
    tipo === "erp"
      ? { bg: "#e0f2fe", fg: "#0369a1", txt: "ERP", title: "Lançado direto no ERP (centro de custo do projeto)" }
      : tipo === "erro"
        ? { bg: "#fee2e2", fg: "#b91c1c", txt: "Erro ERP", title: msg ?? "Falha ao lançar no razão" }
        : { bg: "#dcfce7", fg: "#15803d", txt: "Razão", title: "Sincronizado com o razão do ERP" };
  return (
    <span
      title={cfg.title}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
        marginLeft: 6,
        fontSize: 9,
        fontWeight: 800,
        letterSpacing: "0.3px",
        background: cfg.bg,
        color: cfg.fg,
        padding: "1px 5px",
        borderRadius: 4,
        verticalAlign: "middle",
        textTransform: "uppercase",
      }}
    >
      {tipo === "ok" && <CloudCheck size={10} />}
      {cfg.txt}
    </span>
  );
}

export default function AbaMedicoesPagamentosBaixa({
  obra,
  onAtualizarObra,
  onExibirToast,
  servicoFiltroId,
  subAbaInicial,
}: Props) {
  const [subAba, setSubAba] = useState<
    "contas_pagar" | "contas_receber" | "medicoes" | "evidencias" | "controle_custos"
  >(subAbaInicial || "contas_pagar");
  useEffect(() => {
    if (subAbaInicial) {
      setSubAba(subAbaInicial);
    }
  }, [subAbaInicial]);
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "pendentes" | "baixados">("todos");

  // Integração com o razão do ERP: push dos títulos alterados + pull do estado (baixas e lançamentos do ERP).
  const [syncEstado, setSyncEstado] = useState<{
    estado: "ocioso" | "sincronizando" | "ok" | "erro";
    em?: string;
    msg?: string;
    enviados?: number;
    recebidos?: number;
  }>({ estado: "ocioso" });
  const assinaturaEnviadaRef = useRef<string>("");
  const syncEmAndamento = useRef(false);
  const canceladosRef = useRef<string[]>([]);
  const ultimaAssinaturaRef = useRef<string>("");

  // LISTAS DE MEDIÇÕES, TÍTULOS A PAGAR E A RECEBER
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
        status: "paga_baixada",
        dataPagamento: "16/12/2026",
        meioPagamento: "PIX",
        contaBancariaDebitada: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        autenticacaoBancaria: "FEBRABAN-PIX-408502-8180",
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

  const [titulosPagar, setTitulosPagar] = useState<TituloContasPagarObra[]>(() => {
    if (obra.titulosContasPagar && obra.titulosContasPagar.length > 0) return obra.titulosContasPagar;
    return [
      {
        id: "cp-01",
        obraId: obra.id,
        medicaoId: "med-01",
        tipoVinculo: "fase",
        faseMacroNome: "1. Demolições & Remoções",
        naturezaInsumo: "subempreiteiro",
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
        autenticacaoBancaria: "FEBRABAN-PIX-891044-2026",
        comprovanteNome: "Comprovante_PIX_Medicao_01.pdf",
        comprovantes: [
          {
            id: "cmp-01",
            nome: "Comprovante_PIX_Medicao_01.pdf",
            tamanhoKb: 412,
            dataUpload: "18/09/2026",
            categoria: "comprovante_pix",
          },
        ],
      },
      {
        id: "cp-02",
        obraId: obra.id,
        medicaoId: "med-02",
        tipoVinculo: "fase",
        faseMacroNome: "4. Instalações Especiais & Exaustão",
        naturezaInsumo: "material",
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
        autenticacaoBancaria: "FEBRABAN-TED-894520-2026",
        comprovanteNome: "Comprovante_TED_Medicao_02.pdf",
        comprovantes: [
          {
            id: "cmp-02",
            nome: "Comprovante_TED_Medicao_02.pdf",
            tamanhoKb: 540,
            dataUpload: "05/10/2026",
            categoria: "comprovante_ted",
          },
        ],
      },
      {
        id: "cp-03",
        obraId: obra.id,
        medicaoId: "med-03",
        tipoVinculo: "fase",
        faseMacroNome: "4. Instalações Especiais & Exaustão",
        naturezaInsumo: "material",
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
        autenticacaoBancaria: "FEBRABAN-PIX-899120-2026",
        comprovanteNome: "Comprovante_PIX_Medicao_03.pdf",
        comprovantes: [
          {
            id: "cmp-03",
            nome: "Comprovante_PIX_Medicao_03.pdf",
            tamanhoKb: 390,
            dataUpload: "18/10/2026",
            categoria: "comprovante_pix",
          },
        ],
      },
      {
        id: "cp-04",
        obraId: obra.id,
        medicaoId: "med-04",
        tipoVinculo: "fase",
        faseMacroNome: "3. Acabamentos & Fachada",
        naturezaInsumo: "subempreiteiro",
        numeroDocumento: "DOC-MED-04/2026",
        favorecido: "Epóxi Parecis & Fachadas Modernas Ltda",
        documentoFavorecido: "31.849.201/0001-83",
        descricao: "Medição 04 · Piso Epóxi Autonivelante e Revestimento em ACM",
        categoria: "Acabamentos & Fachadas",
        valorBruto: 65225.3,
        retencoes: 7500.92,
        valorLiquido: 57724.38,
        vencimento: "20/11/2026",
        dataPagamento: "16/12/2026",
        formaPagamento: "pix",
        chavePix: "financeiro@epoxiparecis.com.br",
        contaOrigem: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pago",
        baixadoEmContasAPagar: true,
        autenticacaoBancaria: "FEBRABAN-PIX-408502-8180",
        comprovanteNome: "Comprovante_Transferencia.pdf",
        comprovantes: [
          {
            id: "cmp-04",
            nome: "Comprovante_Transferencia.pdf",
            tamanhoKb: 480,
            dataUpload: "16/12/2026",
            categoria: "comprovante_pix",
          },
        ],
      },
      {
        id: "cp-05",
        obraId: obra.id,
        tipoVinculo: "fase",
        faseMacroNome: "3. Acabamentos & Fachada",
        naturezaInsumo: "material",
        numeroDocumento: "NF-PARECIS-8821/2026",
        favorecido: "Comércio Parecis de Tintas & Revestimentos",
        documentoFavorecido: "14.281.902/0001-44",
        descricao: "Tinta Acrílica Lavável e Verniz Poliuretano",
        categoria: "Materiais & Suprimentos SINAPI",
        valorBruto: 14850.0,
        retencoes: 0,
        valorLiquido: 14850.0,
        vencimento: "24/12/2026",
        status: "pendente",
        baixadoEmContasAPagar: false,
      },
    ];
  });

  const [titulosReceber, setTitulosReceber] = useState<TituloContasReceberObra[]>(() => {
    if (obra.titulosContasReceber && obra.titulosContasReceber.length > 0) return obra.titulosContasReceber;
    const nomeCliente = obra.nome.includes("Léo Pastel")
      ? "Comercial Léo Pastel Ltda (Léo Parecis)"
      : "Cliente Investidor Tangará da Serra";
    const cnpjCliente = "18.293.441/0001-20";

    return [
      {
        id: "cr-01",
        obraId: obra.id,
        numeroDocumento: "FAT-CLI-01/2026",
        clienteSacado: nomeCliente,
        documentoCliente: cnpjCliente,
        descricao: "Sinal Contratual · Mobilização de Canteiro & Projetos Executivos",
        origemRecurso: "sinal_entrada",
        valorBruto: 50000.0,
        deducoesTaxas: 0.0,
        valorLiquido: 50000.0,
        vencimento: "05/09/2026",
        dataRecebimento: "05/09/2026",
        formaRecebimento: "pix",
        contaDestino: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "recebido",
        baixadoEmContasAReceber: true,
        autenticacaoBancaria: "FEBRABAN-REC-PIX-901844-01",
        comprovanteNome: "Comprovante_PIX_Entrada_LeoPastel.pdf",
        comprovantes: [
          {
            id: "cmp-rec-01",
            nome: "Comprovante_PIX_Entrada_LeoPastel.pdf",
            tamanhoKb: 420,
            dataUpload: "05/09/2026",
            categoria: "comprovante_pix",
          },
        ],
      },
      {
        id: "cr-02",
        obraId: obra.id,
        numeroDocumento: "FAT-CLI-02/2026",
        clienteSacado: nomeCliente,
        documentoCliente: cnpjCliente,
        descricao: "Faturamento Medição 01 & 02 · Demolições, Estrutura e Climatização",
        origemRecurso: "medicao_cliente",
        valorBruto: 90000.0,
        deducoesTaxas: 1350.0,
        valorLiquido: 88650.0,
        vencimento: "10/10/2026",
        dataRecebimento: "08/10/2026",
        formaRecebimento: "ted",
        contaDestino: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "recebido",
        baixadoEmContasAReceber: true,
        autenticacaoBancaria: "FEBRABAN-REC-TED-419200-02",
        comprovanteNome: "Comprovante_TED_Medicao01_02.pdf",
        comprovantes: [
          {
            id: "cmp-rec-02",
            nome: "Comprovante_TED_Medicao01_02.pdf",
            tamanhoKb: 512,
            dataUpload: "08/10/2026",
            categoria: "comprovante_ted",
          },
        ],
      },
      {
        id: "cr-03",
        obraId: obra.id,
        numeroDocumento: "FAT-CLI-03/2026",
        clienteSacado: nomeCliente,
        documentoCliente: cnpjCliente,
        descricao: "Faturamento Medição 03 · Rede de Gás GLP, Tubulações e Válvulas",
        origemRecurso: "medicao_cliente",
        valorBruto: 45000.0,
        deducoesTaxas: 675.0,
        valorLiquido: 44325.0,
        vencimento: "25/10/2026",
        dataRecebimento: "24/10/2026",
        formaRecebimento: "pix",
        contaDestino: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "recebido",
        baixadoEmContasAReceber: true,
        autenticacaoBancaria: "FEBRABAN-REC-PIX-882103-03",
        comprovanteNome: "Comprovante_PIX_Medicao03.pdf",
        comprovantes: [
          {
            id: "cmp-rec-03",
            nome: "Comprovante_PIX_Medicao03.pdf",
            tamanhoKb: 380,
            dataUpload: "24/10/2026",
            categoria: "comprovante_pix",
          },
        ],
      },
      {
        id: "cr-04",
        obraId: obra.id,
        numeroDocumento: "FAT-CLI-04/2026",
        clienteSacado: nomeCliente,
        documentoCliente: cnpjCliente,
        descricao: "Faturamento Medição 04 / Parcela Final · Piso Epóxi e Fachada ACM",
        origemRecurso: "medicao_cliente",
        valorBruto: 29999.5,
        deducoesTaxas: 450.0,
        valorLiquido: 29549.5,
        vencimento: "20/12/2026",
        formaRecebimento: "pix",
        contaDestino: "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
        status: "pendente",
        baixadoEmContasAReceber: false,
        comprovantes: [],
      },
    ];
  });

  // ESTADOS DOS MODAIS
  const [modalNovoLancamento, setModalNovoLancamento] = useState<boolean>(false);
  const [modalLancamentoTipoInicial, setModalLancamentoTipoInicial] = useState<"pagar" | "receber">("pagar");

  // MODAL ANEXAR COMPROVANTE
  const [itemAnexarComprovante, setItemAnexarComprovante] = useState<{
    titulo: TituloContasPagarObra | TituloContasReceberObra;
    tipo: "pagar" | "receber";
  } | null>(null);

  // MODAL DE PAGAMENTO & BAIXA NO CONTAS A PAGAR
  const [tituloEmPagamento, setTituloEmPagamento] = useState<TituloContasPagarObra | null>(null);
  const [formaPagamento, setFormaPagamento] = useState<"pix" | "ted" | "boleto" | "cartao">("pix");
  const [contaBancariaPagar, setContaBancariaPagar] = useState<string>(
    "Banco do Brasil C/C 28940-1 (Canteiro Léo Pastel)",
  );
  const [chavePixPagar, setChavePixPagar] = useState<string>("");
  const [dataLiquidacaoPagar, setDataLiquidacaoPagar] = useState<string>(new Date().toLocaleDateString("pt-BR"));
  const [anexoComprovantePagarNome, setAnexoComprovantePagarNome] = useState<string>("");

  // MODAL DE RECEBIMENTO & BAIXA NO CONTAS A RECEBER
  const [tituloEmRecebimento, setTituloEmRecebimento] = useState<TituloContasReceberObra | null>(null);

  // MODAL DE VISUALIZAÇÃO DE RECIBO OFICIAL
  const [reciboVisualizacao, setReciboVisualizacao] = useState<{
    titulo: TituloContasPagarObra | TituloContasReceberObra;
    tipo: "pagar" | "receber";
  } | null>(null);

  // MODAL DE NOVA MEDIÇÃO TÉCNICA
  const [modalNovaMedicao, setModalNovaMedicao] = useState<boolean>(false);
  const [evidenciaVisualizacao, setEvidenciaVisualizacao] = useState<AnexoObra | null>(null);
  const [medicaoRelatorio, setMedicaoRelatorio] = useState<MedicaoCanteiro | null>(null);
  const [modalRelatorioAberto, setModalRelatorioAberto] = useState<boolean>(false);
  const [modalWhatsappAberto, setModalWhatsappAberto] = useState<boolean>(false);
  const [filtroCategoriaEvidencia, setFiltroCategoriaEvidencia] = useState<"todas" | "foto" | "laudo" | "comprovante">(
    "todas",
  );

  // MODAL DE ANEXO DE EVIDÊNCIAS
  const [modalEvidenciaAberto, setModalEvidenciaAberto] = useState<boolean>(false);
  const [novaEvidencia, setNovaEvidencia] = useState({
    nome: "",
    categoria: "foto_canteiro" as const,
    arquivoCarregado: null as File | null,
    previewUrl: "",
  });

  // MÉTRICAS FINANCEIRAS CONSOLIDADAS
  const totalOrcado = obra.custoOrcadoSinapi || 214999.5;

  // CONTAS A RECEBER
  const _totalReceberBruto = titulosReceber.reduce((acc, t) => acc + t.valorBruto, 0);
  const totalRecebidoBaixado = titulosReceber
    .filter((t) => t.status === "recebido")
    .reduce((acc, t) => acc + t.valorLiquido, 0);
  const totalReceberPendente = titulosReceber
    .filter((t) => t.status === "pendente")
    .reduce((acc, t) => acc + t.valorLiquido, 0);

  // CONTAS A PAGAR
  const _totalPagarBruto = titulosPagar.reduce((acc, t) => acc + t.valorBruto, 0);
  const totalPagoBaixado = titulosPagar.filter((t) => t.status === "pago").reduce((acc, t) => acc + t.valorLiquido, 0);
  const totalPagarPendente = titulosPagar
    .filter((t) => t.status === "pendente")
    .reduce((acc, t) => acc + t.valorLiquido, 0);
  const totalRetencoes = titulosPagar.reduce((acc, t) => acc + t.retencoes, 0);

  // FLUXO DE CAIXA / SALDO REALIZADO DO CANTEIRO
  const saldoCaixaRealizado = totalRecebidoBaixado - totalPagoBaixado;

  // FILTRAGEM DE TÍTULOS A PAGAR
  const titulosPagarFiltrados = useMemo(() => {
    return titulosPagar.filter((t) => {
      if (filtroStatus === "pendentes" && t.status !== "pendente") return false;
      if (filtroStatus === "baixados" && t.status !== "pago") return false;
      if (termoBusca.trim()) {
        const tb = termoBusca.toLowerCase();
        if (
          !t.numeroDocumento.toLowerCase().includes(tb) &&
          !t.favorecido.toLowerCase().includes(tb) &&
          !t.descricao.toLowerCase().includes(tb)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [titulosPagar, filtroStatus, termoBusca]);

  // FILTRAGEM DE TÍTULOS A RECEBER
  const titulosReceberFiltrados = useMemo(() => {
    return titulosReceber.filter((t) => {
      if (filtroStatus === "pendentes" && t.status !== "pendente") return false;
      if (filtroStatus === "baixados" && t.status !== "recebido") return false;
      if (termoBusca.trim()) {
        const tb = termoBusca.toLowerCase();
        if (
          !t.numeroDocumento.toLowerCase().includes(tb) &&
          !t.clienteSacado.toLowerCase().includes(tb) &&
          !t.descricao.toLowerCase().includes(tb)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [titulosReceber, filtroStatus, termoBusca]);

  // Refs estáveis: o callback de sincronização não depende da identidade das funções do painel.
  const syncRefs = useRef({ obra, pagar: titulosPagar, receber: titulosReceber });
  syncRefs.current = { obra, pagar: titulosPagar, receber: titulosReceber };
  const syncCallbacks = useRef({ onAtualizarObra, onExibirToast });
  syncCallbacks.current = { onAtualizarObra, onExibirToast };

  const sincronizarRazao = useCallback(async () => {
    if (syncEmAndamento.current) return;
    syncEmAndamento.current = true;
    const { obra: obraAtual, pagar, receber } = syncRefs.current;
    const assinaturaAtual = JSON.stringify([pagar.map(assinaturaTitulo), receber.map(assinaturaTitulo)]);
    setSyncEstado((e) => ({ ...e, estado: "sincronizando", msg: undefined }));
    try {
      const r = await sincronizarFinanceiroProjeto(
        { ...obraAtual, titulosContasPagar: pagar, titulosContasReceber: receber },
        canceladosRef.current,
      );
      canceladosRef.current = [];
      const novosPagar = r.obra.titulosContasPagar ?? [];
      const novosReceber = r.obra.titulosContasReceber ?? [];
      setTitulosPagar(novosPagar);
      setTitulosReceber(novosReceber);
      ultimaAssinaturaRef.current = JSON.stringify([
        novosPagar.map(assinaturaTitulo),
        novosReceber.map(assinaturaTitulo),
      ]);
      assinaturaEnviadaRef.current = assinaturaAtual;
      syncCallbacks.current.onAtualizarObra({
        ...syncRefs.current.obra,
        titulosContasPagar: novosPagar,
        titulosContasReceber: novosReceber,
        custoRealizado: r.obra.custoRealizado ?? syncRefs.current.obra.custoRealizado,
      });
      setSyncEstado({
        estado: r.erros.length ? "erro" : "ok",
        em: r.em,
        enviados: r.enviados,
        recebidos: r.recebidosDoErp + r.atualizadosPeloErp,
        msg: r.erros.length ? r.erros[0]!.mensagem : undefined,
      });
      if (r.atualizadosPeloErp > 0)
        syncCallbacks.current.onExibirToast(
          `ERP: ${r.atualizadosPeloErp} título(s) baixado(s)/estornado(s) no razão foram atualizados no projeto.`,
        );
    } catch (e) {
      setSyncEstado({ estado: "erro", msg: e instanceof Error ? e.message : "Falha na sincronização com o ERP." });
    } finally {
      syncEmAndamento.current = false;
    }
  }, []);

  // Evento interno: qualquer alteração nos títulos (criação, edição, baixa, estorno) agenda o envio ao razão.
  const assinaturaLocal = useMemo(
    () => JSON.stringify([titulosPagar.map(assinaturaTitulo), titulosReceber.map(assinaturaTitulo)]),
    [titulosPagar, titulosReceber],
  );
  useEffect(() => {
    if (assinaturaLocal === ultimaAssinaturaRef.current) return;
    const id = window.setTimeout(() => void sincronizarRazao(), 1200);
    return () => window.clearTimeout(id);
  }, [assinaturaLocal, sincronizarRazao]);

  // Pull periódico: baixas feitas direto no ERP aparecem no projeto.
  useEffect(() => {
    const t = window.setTimeout(() => void sincronizarRazao(), 300);
    const intervalo = window.setInterval(() => void sincronizarRazao(), 60_000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(intervalo);
    };
  }, [sincronizarRazao]);

  // SALVAR NOVO TÍTULO A PAGAR VINDO DO MODAL DE LANÇAMENTO
  const handleSalvarTituloPagar = (novoTitulo: TituloContasPagarObra, comprovante?: ComprovanteAnexo) => {
    const novosTitulos = [novoTitulo, ...titulosPagar];
    setTitulosPagar(novosTitulos);

    let novosAnexos = obra.anexos || [];
    if (comprovante) {
      novosAnexos = [
        ...novosAnexos,
        {
          id: comprovante.id,
          nome: comprovante.nome,
          tipo: "comprovante_baixa",
          tamanhoKb: comprovante.tamanhoKb,
          dataUpload: comprovante.dataUpload,
          categoriaEvidencia: "comprovante_baixa",
        },
      ];
    }

    const novoCustoReal = novosTitulos.filter((t) => t.status === "pago").reduce((acc, t) => acc + t.valorBruto, 0);

    onAtualizarObra({
      ...obra,
      custoRealizado: Math.round(novoCustoReal),
      titulosContasPagar: novosTitulos,
      titulosContasReceber: titulosReceber,
      anexos: novosAnexos,
    });
  };

  // SALVAR NOVO TÍTULO A RECEBER VINDO DO MODAL DE LANÇAMENTO
  const handleSalvarTituloReceber = (novoTitulo: TituloContasReceberObra, comprovante?: ComprovanteAnexo) => {
    const novosTitulos = [novoTitulo, ...titulosReceber];
    setTitulosReceber(novosTitulos);

    let novosAnexos = obra.anexos || [];
    if (comprovante) {
      novosAnexos = [
        ...novosAnexos,
        {
          id: comprovante.id,
          nome: comprovante.nome,
          tipo: "comprovante_baixa",
          tamanhoKb: comprovante.tamanhoKb,
          dataUpload: comprovante.dataUpload,
          categoriaEvidencia: "comprovante_baixa",
        },
      ];
    }

    onAtualizarObra({
      ...obra,
      titulosContasPagar: titulosPagar,
      titulosContasReceber: novosTitulos,
      anexos: novosAnexos,
    });
  };

  // VINCULAR NOVO COMPROVANTE A UM TÍTULO EXISTENTE
  const handleSalvarComprovanteNoTitulo = (comprovante: ComprovanteAnexo) => {
    if (!itemAnexarComprovante) return;

    if (itemAnexarComprovante.tipo === "pagar") {
      const atualizados = titulosPagar.map((t) => {
        if (t.id === itemAnexarComprovante.titulo.id) {
          const comps = t.comprovantes ? [...t.comprovantes, comprovante] : [comprovante];
          return {
            ...t,
            comprovanteNome: t.comprovanteNome || comprovante.nome,
            comprovantes: comps,
          };
        }
        return t;
      });
      setTitulosPagar(atualizados);

      // Adiciona aos anexos gerais da obra
      const novosAnexos: AnexoObra[] = [
        ...(obra.anexos || []),
        {
          id: comprovante.id,
          nome: comprovante.nome,
          tipo: "comprovante_baixa",
          tamanhoKb: comprovante.tamanhoKb,
          dataUpload: comprovante.dataUpload,
          categoriaEvidencia: "comprovante_baixa",
        },
      ];

      onAtualizarObra({
        ...obra,
        titulosContasPagar: atualizados,
        anexos: novosAnexos,
      });
    } else {
      const atualizados = titulosReceber.map((t) => {
        if (t.id === itemAnexarComprovante.titulo.id) {
          const comps = t.comprovantes ? [...t.comprovantes, comprovante] : [comprovante];
          return {
            ...t,
            comprovanteNome: t.comprovanteNome || comprovante.nome,
            comprovantes: comps,
          };
        }
        return t;
      });
      setTitulosReceber(atualizados);

      const novosAnexos: AnexoObra[] = [
        ...(obra.anexos || []),
        {
          id: comprovante.id,
          nome: comprovante.nome,
          tipo: "comprovante_baixa",
          tamanhoKb: comprovante.tamanhoKb,
          dataUpload: comprovante.dataUpload,
          categoriaEvidencia: "comprovante_baixa",
        },
      ];

      onAtualizarObra({
        ...obra,
        titulosContasReceber: atualizados,
        anexos: novosAnexos,
      });
    }

    setItemAnexarComprovante(null);
  };

  // EXECUTAR PAGAMENTO & BAIXA AUTOMÁTICA NO CONTAS A PAGAR
  const handleConfirmarPagamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tituloEmPagamento) return;

    const autenticacao = `FEBRABAN-PAG-${formaPagamento.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}-${Date.now().toString().slice(-4)}`;
    const comprovanteGerado =
      anexoComprovantePagarNome ||
      `Comprovante_${formaPagamento.toUpperCase()}_${tituloEmPagamento.numeroDocumento}.pdf`;

    const titulosAtualizados = titulosPagar.map((t) => {
      if (t.id === tituloEmPagamento.id) {
        const novosComps = t.comprovantes ? [...t.comprovantes] : [];
        if (!novosComps.some((c) => c.nome === comprovanteGerado)) {
          novosComps.push({
            id: `cmp-${Date.now()}`,
            nome: comprovanteGerado,
            tamanhoKb: 460,
            dataUpload: dataLiquidacaoPagar,
            categoria: "comprovante_pix",
          });
        }
        return {
          ...t,
          status: "pago" as const,
          baixadoEmContasAPagar: true,
          dataPagamento: dataLiquidacaoPagar,
          formaPagamento,
          chavePix: chavePixPagar || t.chavePix,
          contaOrigem: contaBancariaPagar,
          autenticacaoBancaria: autenticacao,
          comprovanteNome: comprovanteGerado,
          comprovantes: novosComps,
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
          dataPagamento: dataLiquidacaoPagar,
          meioPagamento: formaPagamento.toUpperCase(),
          contaBancariaDebitada: contaBancariaPagar,
          autenticacaoBancaria: autenticacao,
        };
      }
      return m;
    });

    setTitulosPagar(titulosAtualizados);
    setMedicoes(medicoesAtualizadas);

    const novoCustoRealizado = titulosAtualizados
      .filter((t) => t.status === "pago")
      .reduce((acc, t) => acc + t.valorBruto, 0);

    onAtualizarObra({
      ...obra,
      custoRealizado: Math.round(novoCustoRealizado),
      titulosContasPagar: titulosAtualizados,
      titulosContasReceber: titulosReceber,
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

  // EXECUTAR RECEBIMENTO & BAIXA AUTOMÁTICA NO CONTAS A RECEBER
  const handleConfirmarRecebimento = (dados: {
    dataRecebimento: string;
    formaRecebimento: "pix" | "ted" | "boleto" | "deposito";
    contaDestino: string;
    autenticacaoBancaria: string;
    comprovanteNome?: string;
  }) => {
    if (!tituloEmRecebimento) return;

    const titulosAtualizados = titulosReceber.map((t) => {
      if (t.id === tituloEmRecebimento.id) {
        const novosComps = t.comprovantes ? [...t.comprovantes] : [];
        if (dados.comprovanteNome && !novosComps.some((c) => c.nome === dados.comprovanteNome)) {
          novosComps.push({
            id: `cmp-${Date.now()}`,
            nome: dados.comprovanteNome,
            tamanhoKb: 520,
            dataUpload: dados.dataRecebimento,
            categoria: "comprovante_pix",
          });
        }
        return {
          ...t,
          status: "recebido" as const,
          baixadoEmContasAReceber: true,
          dataRecebimento: dados.dataRecebimento,
          formaRecebimento: dados.formaRecebimento,
          contaDestino: dados.contaDestino,
          autenticacaoBancaria: dados.autenticacaoBancaria,
          comprovanteNome: dados.comprovanteNome || t.comprovanteNome,
          comprovantes: novosComps,
        };
      }
      return t;
    });

    setTitulosReceber(titulosAtualizados);

    onAtualizarObra({
      ...obra,
      titulosContasPagar: titulosPagar,
      titulosContasReceber: titulosAtualizados,
    });

    const valorFormatado = tituloEmRecebimento.valorLiquido.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
    onExibirToast(
      `✓ Recebimento de ${valorFormatado} liquidado e creditado na conta da obra! Protocolo: ${dados.autenticacaoBancaria}`,
    );

    setTituloEmRecebimento(null);
  };

  // CRIAR NOVA MEDIÇÃO TÉCNICA COM GERAÇÃO AUTOMÁTICA DE TÍTULO
  const handleSalvarNovaMedicaoTecnica = (
    novaMed: MedicaoCanteiro,
    novoTitulo: TituloContasPagarObra,
    obraAtualizada: ObraConstrucao,
  ) => {
    const novasMedicoes = [...medicoes, novaMed];
    const novosTitulos = [...titulosPagar, novoTitulo];

    setMedicoes(novasMedicoes);
    setTitulosPagar(novosTitulos);

    onAtualizarObra(obraAtualizada);
    setModalNovaMedicao(false);
  };

  // UPLOAD DE EVIDÊNCIA GERAL DA OBRA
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
                  background: "#fff7ed",
                  border: "1px solid #fed7aa",
                  color: "#e0531a",
                  letterSpacing: 0.5,
                }}
              >
                GESTÃO FINANCEIRA INTEGRADA & BAIXAS AUTOMÁTICAS
              </span>
              <span style={{ fontSize: 13, color: "#64748b", fontWeight: 600 }}>
                {obra.nome} · Centro de Custo CC-{obra.id.toUpperCase()}
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: "#0f172a" }}>
              Contas a Pagar, Contas a Receber, Medições e Comprovantes
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
              Alimente lançamentos a pagar e a receber, anexe comprovantes bancários/laudos reais e realize baixas
              automáticas com autenticação FEBRABAN.
            </p>
          </div>

          {/* BOTÕES DE AÇÃO RÁPIDA NO TOPO */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => {
                setModalLancamentoTipoInicial("pagar");
                setModalNovoLancamento(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#e0531a",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 800,
                color: "#ffffff",
                cursor: "pointer",
                boxShadow: "0 1px 3px rgba(224, 83, 26, 0.25)",
              }}
            >
              <Plus size={16} /> Novo Lançamento (Pagar / Receber)
            </button>

            <button
              type="button"
              onClick={() => setModalNovaMedicao(true)}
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
              <FileCheck size={15} color="#16a34a" /> Nova Medição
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
              <Paperclip size={15} color="#e0531a" /> Anexar Arquivo / Laudo
            </button>

            <button
              type="button"
              onClick={() => {
                setMedicaoRelatorio(null);
                setModalRelatorioAberto(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                background: "#ffffff",
                border: "1px solid #fed7aa",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                color: "#c2410c",
                cursor: "pointer",
              }}
              title="Emitir Dossiê / Relatório Consolidado de Medições e Curva S da Obra em A4/PDF"
            >
              📄 Relatório Oficial / RAE (PDF)
            </button>
          </div>
        </div>

        {/* CARDS COM AS MÉTRICAS DE FLUXO DE CAIXA, PAGAR E RECEBER */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            paddingTop: 16,
            borderTop: "1px solid #f1f5f9",
          }}
        >
          {/* ORÇAMENTO TOTAL */}
          <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: 8, border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>Orçamento Homologado (BAC):</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
              {totalOrcado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#64748b" }}>SINAPI Mato Grosso</span>
          </div>

          {/* CONTAS A RECEBER (RECEBIDO / BAIXADO) */}
          <div style={{ background: "#f0fdf4", padding: "12px 14px", borderRadius: 8, border: "1px solid #bbf7d0" }}>
            <span style={{ fontSize: 11, color: "#166534", fontWeight: 700 }}>Recebido no Contas a Receber:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#15803d", marginTop: 2 }}>
              {totalRecebidoBaixado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#166534" }}>
              Pendente: {totalReceberPendente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </div>

          {/* CONTAS A PAGAR (PAGO / BAIXADO) */}
          <div style={{ background: "#ecfdf5", padding: "12px 14px", borderRadius: 8, border: "1px solid #a7f3d0" }}>
            <span style={{ fontSize: 11, color: "#047857", fontWeight: 700 }}>Liquidado no Contas a Pagar:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#047857", marginTop: 2 }}>
              {totalPagoBaixado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#047857" }}>
              Pendente: {totalPagarPendente.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </span>
          </div>

          {/* SALDO EM CAIXA DO CANTEIRO */}
          <div
            style={{
              background: saldoCaixaRealizado >= 0 ? "#f0fdf4" : "#fef2f2",
              padding: "12px 14px",
              borderRadius: 8,
              border: `1px solid ${saldoCaixaRealizado >= 0 ? "#86efac" : "#fecaca"}`,
            }}
          >
            <span
              style={{
                fontSize: 11,
                color: saldoCaixaRealizado >= 0 ? "#166534" : "#991b1b",
                fontWeight: 700,
              }}
            >
              Saldo de Caixa da Obra:
            </span>
            <div
              style={{
                fontSize: 17,
                fontWeight: 900,
                color: saldoCaixaRealizado >= 0 ? "#16a34a" : "#dc2626",
                marginTop: 2,
              }}
            >
              {saldoCaixaRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: saldoCaixaRealizado >= 0 ? "#15803d" : "#991b1b" }}>
              {saldoCaixaRealizado >= 0 ? "✓ Superávit financeiro" : "⚠ Déficit temporário"}
            </span>
          </div>

          {/* RETENÇÕES TÉCNICAS */}
          <div style={{ background: "#fdf4ff", padding: "12px 14px", borderRadius: 8, border: "1px solid #f0abfc" }}>
            <span style={{ fontSize: 11, color: "#86198f", fontWeight: 700 }}>Retenções em Caução:</span>
            <div style={{ fontSize: 17, fontWeight: 900, color: "#a21caf", marginTop: 2 }}>
              {totalRetencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </div>
            <span style={{ fontSize: 10, color: "#86198f" }}>INSS, ISS e Garantia</span>
          </div>
        </div>

        {/* NAVEGAÇÃO ENTRE AS SUB-ABAS */}
        <div style={{ display: "flex", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setSubAba("contas_pagar")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 800,
              background: subAba === "contas_pagar" ? "#e0531a" : "#f1f5f9",
              color: subAba === "contas_pagar" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            <ArrowDownCircle size={15} /> Contas a Pagar ({titulosPagar.length})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("contas_receber")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 800,
              background: subAba === "contas_receber" ? "#16a34a" : "#f1f5f9",
              color: subAba === "contas_receber" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            <ArrowUpCircle size={15} /> Contas a Receber ({titulosReceber.length})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("medicoes")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 800,
              background: subAba === "medicoes" ? "#e0531a" : "#f1f5f9",
              color: subAba === "medicoes" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            <FileCheck size={15} /> Boletins de Medição ({medicoes.length})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("evidencias")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 800,
              background: subAba === "evidencias" ? "#e0531a" : "#f1f5f9",
              color: subAba === "evidencias" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            <Paperclip size={15} /> Galeria de Evidências & Comprovantes ({obra.anexos ? obra.anexos.length : 0})
          </button>

          <button
            type="button"
            onClick={() => setSubAba("controle_custos")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 800,
              background: subAba === "controle_custos" ? "#0f172a" : "#f1f5f9",
              color: subAba === "controle_custos" ? "#ffffff" : "#475569",
              border: "none",
              cursor: "pointer",
            }}
          >
            <PieChart size={15} /> Controle de Custos & Pontos de Atenção
          </button>
        </div>
      </div>

      {/* BARRA DE PESQUISA E FILTROS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 8,
          border: "1px solid #e2e8f0",
          padding: "10px 16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 260 }}>
          <Search size={16} color="#94a3b8" />
          <input
            type="text"
            placeholder={`Buscar por documento, nome ou descrição em ${subAba === "contas_pagar" ? "Contas a Pagar" : subAba === "contas_receber" ? "Contas a Receber" : "itens"}...`}
            value={termoBusca}
            onChange={(e) => setTermoBusca(e.target.value)}
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              fontSize: 13,
              color: "#0f172a",
            }}
          />
        </div>

        {(subAba === "contas_pagar" || subAba === "contas_receber") && (
          <div style={{ display: "flex", gap: 6 }}>
            {[
              { id: "todos", label: "Todos" },
              { id: "pendentes", label: "Apenas Pendentes" },
              { id: "baixados", label: "Apenas Baixados" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroStatus(f.id as any)}
                style={{
                  padding: "5px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  border: filtroStatus === f.id ? "1px solid #0f172a" : "1px solid #e2e8f0",
                  background: filtroStatus === f.id ? "#0f172a" : "#ffffff",
                  color: filtroStatus === f.id ? "#ffffff" : "#64748b",
                  cursor: "pointer",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SUB-ABA 1: CONTAS A PAGAR */}
      {(subAba === "contas_pagar" || subAba === "contas_receber") && (
        <div
          className="obra-razon-sync"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
            padding: "10px 14px",
            marginBottom: 12,
            borderRadius: 10,
            border: `1px solid ${syncEstado.estado === "erro" ? "#fecaca" : syncEstado.estado === "ok" ? "#bbf7d0" : "#e2e8f0"}`,
            background: syncEstado.estado === "erro" ? "#fef2f2" : syncEstado.estado === "ok" ? "#f0fdf4" : "#f8fafc",
            fontSize: 12,
            color: "#334155",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <Link2 size={15} color={syncEstado.estado === "erro" ? "#b91c1c" : "#059669"} />
            <strong style={{ color: "#0f172a" }}>Integrado ao Contas a Pagar/Receber do ERP</strong>
            <span style={{ color: syncEstado.estado === "erro" ? "#b91c1c" : "#64748b" }}>
              {syncEstado.estado === "sincronizando"
                ? "Sincronizando com o razão…"
                : syncEstado.estado === "erro"
                  ? `Falha: ${syncEstado.msg ?? "erro no razão"}`
                  : syncEstado.estado === "ok"
                    ? `Sincronizado ${syncEstado.em ? new Date(syncEstado.em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""}` +
                      `${syncEstado.enviados ? ` · ${syncEstado.enviados} título(s) enviados` : ""}` +
                      `${syncEstado.recebidos ? ` · ${syncEstado.recebidos} vindo(s) do ERP` : ""}`
                    : "Aguardando primeira sincronização"}
            </span>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button
              type="button"
              onClick={() => void sincronizarRazao()}
              disabled={syncEstado.estado === "sincronizando"}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                borderRadius: 8,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={13} /> Sincronizar agora
            </button>
            <a
              href="/plataforma/erp?area=gestao&tab=contas_pagar_receber"
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                borderRadius: 8,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                background: "#0b192c",
                color: "#ffffff",
                textDecoration: "none",
              }}
            >
              <ExternalLink size={13} /> Abrir no ERP
            </a>
          </div>
        </div>
      )}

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
              background: "#fffdfb",
            }}
          >
            <strong style={{ fontSize: 14, color: "#0f172a" }}>
              Títulos a Pagar Vinculados ao Canteiro (Baixa Automática no Razão ERP)
            </strong>
            <button
              type="button"
              onClick={() => {
                setModalLancamentoTipoInicial("pagar");
                setModalNovoLancamento(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "5px 10px",
                background: "#e0531a",
                border: "none",
                borderRadius: 6,
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> + Novo Título a Pagar
            </button>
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
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Status ERP</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Comprovantes</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Ação / Liquidação</th>
              </tr>
            </thead>
            <tbody>
              {titulosPagarFiltrados.map((t) => {
                const pago = t.status === "pago";
                const totalComps = t.comprovantes?.length || (t.comprovanteNome ? 1 : 0);

                return (
                  <tr
                    key={t.id}
                    style={{ borderBottom: "1px solid #f1f5f9", background: pago ? "#ffffff" : "#fffdfb" }}
                  >
                    <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700, color: "#1e293b" }}>
                      {t.numeroDocumento}
                      {t.numeroDocumento}
                      {t.origemErp && <SeloErpRazao tipo="erp" />}
                      {!t.origemErp && t.sincronizacaoErro && <SeloErpRazao tipo="erro" msg={t.sincronizacaoErro} />}
                      {!t.origemErp && !t.sincronizacaoErro && t.sincronizadoEm && <SeloErpRazao tipo="ok" />}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ display: "block", color: "#0f172a" }}>{t.favorecido}</strong>
                      <span style={{ fontSize: 10, color: "#64748b" }}>CNPJ: {t.documentoFavorecido}</span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#334155" }}>
                      <div>{t.descricao}</div>
                      <div style={{ display: "flex", gap: 4, marginTop: 3, flexWrap: "wrap", alignItems: "center" }}>
                        {t.tipoVinculo === "fase" && t.faseMacroNome && (
                          <span
                            style={{
                              fontSize: 10,
                              color: "#c2410c",
                              background: "#fff7ed",
                              padding: "1px 5px",
                              borderRadius: 3,
                              border: "1px solid #fed7aa",
                              fontWeight: 700,
                            }}
                          >
                            Fase: {t.faseMacroNome}
                          </span>
                        )}
                        {t.tipoVinculo === "tarefa" && t.tarefaNome && (
                          <span
                            style={{
                              fontSize: 10,
                              color: "#1d4ed8",
                              background: "#eff6ff",
                              padding: "1px 5px",
                              borderRadius: 3,
                              border: "1px solid #bfdbfe",
                              fontWeight: 700,
                            }}
                          >
                            Tarefa: {t.tarefaNome}
                          </span>
                        )}
                        {t.tipoVinculo === "outro" && t.centroCustoGeral && (
                          <span
                            style={{
                              fontSize: 10,
                              color: "#166534",
                              background: "#f0fdf4",
                              padding: "1px 5px",
                              borderRadius: 3,
                              border: "1px solid #bbf7d0",
                              fontWeight: 700,
                            }}
                          >
                            CC: {t.centroCustoGeral}
                          </span>
                        )}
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
                      </div>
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
                      <button
                        type="button"
                        onClick={() => setItemAnexarComprovante({ titulo: t, tipo: "pagar" })}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "4px 8px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: totalComps > 0 ? "#f0fdf4" : "#f8fafc",
                          color: totalComps > 0 ? "#166534" : "#475569",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                        title="Anexar comprovante de pagamento bancário, NF-e ou laudo"
                      >
                        <Paperclip size={12} color={totalComps > 0 ? "#16a34a" : "#64748b"} />
                        {totalComps > 0 ? `Anexos (${totalComps})` : "Anexar"}
                      </button>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      {pago ? (
                        <button
                          type="button"
                          onClick={() => setReciboVisualizacao({ titulo: t, tipo: "pagar" })}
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
                            setChavePixPagar(t.chavePix || "");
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

      {/* SUB-ABA 2: CONTAS A RECEBER */}
      {subAba === "contas_receber" && (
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
              background: "#f0fdf4",
            }}
          >
            <strong style={{ fontSize: 14, color: "#065f46" }}>
              Títulos a Receber da Obra (Faturamentos de Medição, Aportes e Financiamento Caixa)
            </strong>
            <button
              type="button"
              onClick={() => {
                setModalLancamentoTipoInicial("receber");
                setModalNovoLancamento(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "5px 10px",
                background: "#16a34a",
                border: "none",
                borderRadius: 6,
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> + Novo Título a Receber
            </button>
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 12 }}>
            <thead>
              <tr
                style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 800 }}
              >
                <th style={{ padding: "10px 14px" }}>Documento</th>
                <th style={{ padding: "10px 14px" }}>Cliente / Pagador</th>
                <th style={{ padding: "10px 14px" }}>Descrição do Faturamento / Medição</th>
                <th style={{ padding: "10px 14px" }}>Vencimento</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Valor Bruto</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Taxas/Deduções</th>
                <th style={{ padding: "10px 14px", textAlign: "right" }}>Valor Líquido</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Status Recebimento</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Comprovantes</th>
                <th style={{ padding: "10px 14px", textAlign: "center" }}>Ação / Baixa</th>
              </tr>
            </thead>
            <tbody>
              {titulosReceberFiltrados.map((t) => {
                const recebido = t.status === "recebido";
                const totalComps = t.comprovantes?.length || (t.comprovanteNome ? 1 : 0);

                return (
                  <tr
                    key={t.id}
                    style={{ borderBottom: "1px solid #f1f5f9", background: recebido ? "#ffffff" : "#f0fdf4" }}
                  >
                    <td style={{ padding: "12px 14px", fontFamily: "monospace", fontWeight: 700, color: "#1e293b" }}>
                      {t.numeroDocumento}
                      {t.numeroDocumento}
                      {t.origemErp && <SeloErpRazao tipo="erp" />}
                      {!t.origemErp && t.sincronizacaoErro && <SeloErpRazao tipo="erro" msg={t.sincronizacaoErro} />}
                      {!t.origemErp && !t.sincronizacaoErro && t.sincronizadoEm && <SeloErpRazao tipo="ok" />}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ display: "block", color: "#0f172a" }}>{t.clienteSacado}</strong>
                      <span style={{ fontSize: 10, color: "#64748b" }}>Doc: {t.documentoCliente}</span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#334155" }}>
                      <div>{t.descricao}</div>
                      <span
                        style={{
                          fontSize: 10,
                          color: "#166534",
                          background: "#dcfce7",
                          padding: "1px 5px",
                          borderRadius: 3,
                        }}
                      >
                        {t.origemRecurso.replace("_", " ").toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#64748b" }}>{t.vencimento}</td>
                    <td style={{ padding: "12px 14px", textAlign: "right", color: "#64748b" }}>
                      {t.valorBruto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", color: "#dc2626" }}>
                      {t.deducoesTaxas > 0
                        ? `-${t.deducoesTaxas.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`
                        : "R$ 0,00"}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800, color: "#15803d" }}>
                      {t.valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      {recebido ? (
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
                            ✓ RECEBIDO & LIQUIDADO
                          </span>
                          <span style={{ fontSize: 9, color: "#16a34a", marginTop: 2 }}>
                            {t.dataRecebimento} · {t.formaRecebimento?.toUpperCase()}
                          </span>
                        </div>
                      ) : (
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: 4,
                            background: "#fef3c7",
                            border: "1px solid #fde68a",
                            color: "#b45309",
                            fontSize: 10,
                            fontWeight: 800,
                          }}
                        >
                          AGUARDANDO
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => setItemAnexarComprovante({ titulo: t, tipo: "receber" })}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "4px 8px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: totalComps > 0 ? "#f0fdf4" : "#f8fafc",
                          color: totalComps > 0 ? "#166534" : "#475569",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                        title="Anexar comprovante de crédito, PIX recebido ou aviso bancário"
                      >
                        <Paperclip size={12} color={totalComps > 0 ? "#16a34a" : "#64748b"} />
                        {totalComps > 0 ? `Anexos (${totalComps})` : "Anexar"}
                      </button>
                    </td>
                    <td style={{ padding: "12px 14px", textAlign: "center" }}>
                      {recebido ? (
                        <button
                          type="button"
                          onClick={() => setReciboVisualizacao({ titulo: t, tipo: "receber" })}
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
                          onClick={() => setTituloEmRecebimento(t)}
                          style={{
                            padding: "6px 12px",
                            background: "#16a34a",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            color: "#ffffff",
                            cursor: "pointer",
                            boxShadow: "0 1px 3px rgba(22, 163, 74, 0.25)",
                          }}
                        >
                          💰 Receber & Baixar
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

      {/* SUB-ABA 3: BOLETINS DE MEDIÇÃO */}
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
                    {m.faseMacroNome && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          border: "1px solid #bae6fd",
                        }}
                      >
                        📌 Fase: {m.faseMacroNome} (+{m.percentualAvancoPeriodo}% entregue)
                      </span>
                    )}
                    {m.tarefaNome && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: "#fef3c7",
                          color: "#b45309",
                          border: "1px solid #fde68a",
                        }}
                      >
                        📋 EAP: {m.tarefaNome}
                      </span>
                    )}
                    {m.centroCustoGeral && (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: 12,
                          background: "#f3e8ff",
                          color: "#7e22ce",
                          border: "1px solid #e9d5ff",
                        }}
                      >
                        🏷️ {m.centroCustoGeral}
                      </span>
                    )}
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
                    Avanço: +{m.percentualAvancoPeriodo}%{" "}
                    {m.novoAvancoFasePct ? `(Total Fase: ${m.novoAvancoFasePct}%)` : ""}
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
                      onClick={() => setEvidenciaVisualizacao(ev)}
                      title="Clique para inspecionar esta evidência técnica / laudo"
                      style={{
                        fontSize: 11,
                        background: "#f8fafc",
                        border: "1px solid #cbd5e1",
                        borderRadius: 4,
                        padding: "3px 8px",
                        color: "#0f172a",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      {ev.previewUrl ? (
                        <img
                          src={ev.previewUrl}
                          alt={ev.nome}
                          style={{ width: 18, height: 18, borderRadius: 3, objectFit: "cover" }}
                        />
                      ) : null}
                      📎 {ev.nome} ({ev.tamanhoKb} KB)
                      {ev.categoriaEvidencia && (
                        <span style={{ fontSize: 9, opacity: 0.7 }}>
                          · {ev.categoriaEvidencia === "foto_canteiro" ? "📸 Foto" : "📑 Laudo"}
                        </span>
                      )}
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

              {/* AÇÕES EXECUTIVAS DO BOLETIM DE MEDIÇÃO */}
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: "1px solid #f1f5f9",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 8,
                  alignItems: "center",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setMedicaoRelatorio(m);
                    setModalRelatorioAberto(true);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    background: "#fff7ed",
                    border: "1px solid #fed7aa",
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#c2410c",
                    cursor: "pointer",
                  }}
                >
                  📄 Emitir Boletim / RAE (PDF)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMedicaoRelatorio(m);
                    setModalWhatsappAberto(true);
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    borderRadius: 6,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#166534",
                    cursor: "pointer",
                  }}
                >
                  📲 Notificar WhatsApp
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-ABA 4: GALERIA DE EVIDÊNCIAS E COMPROVANTES */}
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
                Acervo de Evidências Fotográficas, Laudos Técnicos & Comprovantes Bancários
              </strong>
              <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                Rastreabilidade documental com fotos de canteiro, ensaios fck, vistorias e comprovantes fiscais de
                quitação.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                type="button"
                onClick={() => {
                  const fotos = (obra.anexos || []).filter(
                    (a) => /\.(jpe?g|png|webp)$/i.test(a.nome) || a.tipo === "foto_canteiro",
                  );
                  const totalFotos = fotos.length || 5;
                  onExibirToast(
                    `🎬 Gerando Reels Vertical (9:16) da Obra "${obra.nome}" com ${totalFotos} fotos reais! Redirecionando...`,
                  );
                  setTimeout(() => {
                    window.location.href = `/plataforma/estudio-videos?origemObra=${encodeURIComponent(obra.id)}&formato=vertical&titulo=${encodeURIComponent(`Evolução da Obra · ${obra.nome}`)}`;
                  }, 1200);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
                  border: "1px solid #c5a059",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#c5a059",
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                }}
                title="Gera automaticamente um vídeo curto vertical (Reels / Stories / Status 9:16) com as evidências reais da obra"
              >
                📱 Gerar Reels (9:16)
              </button>
              <button
                type="button"
                onClick={() => {
                  const fotos = (obra.anexos || []).filter(
                    (a) => /\.(jpe?g|png|webp)$/i.test(a.nome) || a.tipo === "foto_canteiro",
                  );
                  const totalFotos = fotos.length || 5;
                  onExibirToast(
                    `🖥️ Gerando Vídeo Widescreen (16:9) da Obra "${obra.nome}" para TV e Reuniões com ${totalFotos} fotos reais! Redirecionando...`,
                  );
                  setTimeout(() => {
                    window.location.href = `/plataforma/estudio-videos?origemObra=${encodeURIComponent(obra.id)}&formato=horizontal&titulo=${encodeURIComponent(`Apresentação Executiva · ${obra.nome}`)}`;
                  }, 1200);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  background: "linear-gradient(135deg, #1e293b 0%, #0b192c 100%)",
                  border: "1px solid #00f0ff",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#00f0ff",
                  cursor: "pointer",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                }}
                title="Gera apresentação de engenharia em 16:9 Widescreen (1920x1080) para TV, reuniões com clientes e relatórios"
              >
                🖥️ Gerar Vídeo TV (16:9)
              </button>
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
          </div>

          {/* FILTROS POR CATEGORIA DE EVIDÊNCIA */}
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            {[
              { id: "todas", label: `Todas (${(obra.anexos || []).length})` },
              { id: "foto", label: "📸 Fotos de Canteiro" },
              { id: "laudo", label: "📑 Laudos & FCK" },
              { id: "comprovante", label: "🧾 Comprovantes de Baixa ERP" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroCategoriaEvidencia(f.id as any)}
                style={{
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                  border: filtroCategoriaEvidencia === f.id ? "1px solid #ea580c" : "1px solid #cbd5e1",
                  background: filtroCategoriaEvidencia === f.id ? "#fff7ed" : "#ffffff",
                  color: filtroCategoriaEvidencia === f.id ? "#c2410c" : "#475569",
                }}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
            {(obra.anexos || [])
              .filter((anx) => {
                if (filtroCategoriaEvidencia === "foto") {
                  return anx.categoriaEvidencia === "foto_canteiro" || anx.nome.match(/\.(jpg|jpeg|png|webp)$/i);
                }
                if (filtroCategoriaEvidencia === "laudo") {
                  return (
                    anx.categoriaEvidencia === "laudo_fck" ||
                    anx.categoriaEvidencia === "laudo_pericial" ||
                    anx.categoriaEvidencia === "ensaio_tecnologico" ||
                    anx.nome.toLowerCase().includes("laudo")
                  );
                }
                if (filtroCategoriaEvidencia === "comprovante") {
                  return (
                    anx.tipo === "comprovante_baixa" ||
                    anx.categoriaEvidencia === "comprovante_baixa" ||
                    anx.nome.toLowerCase().includes("comprovante")
                  );
                }
                return true;
              })
              .map((anx) => {
                const isFotoItem =
                  anx.categoriaEvidencia === "foto_canteiro" ||
                  anx.nome.match(/\.(jpg|jpeg|png|webp)$/i) ||
                  anx.previewUrl;
                const isLaudoItem =
                  anx.categoriaEvidencia === "laudo_fck" ||
                  anx.categoriaEvidencia === "laudo_pericial" ||
                  anx.categoriaEvidencia === "ensaio_tecnologico" ||
                  anx.nome.toLowerCase().includes("laudo");

                return (
                  <div
                    key={anx.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      padding: 12,
                      background: "#ffffff",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                      transition: "transform 0.15s ease, box-shadow 0.15s ease",
                    }}
                  >
                    <div>
                      <div
                        onClick={() => setEvidenciaVisualizacao(anx)}
                        style={{
                          height: 120,
                          background: isFotoItem ? "#0f172a" : isLaudoItem ? "#faf5ff" : "#f0fdf4",
                          borderRadius: 8,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: isFotoItem ? "#94a3b8" : isLaudoItem ? "#7c3aed" : "#166534",
                          cursor: "pointer",
                          overflow: "hidden",
                          border: "1px solid #e2e8f0",
                          position: "relative",
                        }}
                      >
                        {anx.previewUrl ? (
                          <img
                            src={anx.previewUrl}
                            alt={anx.nome}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : isFotoItem ? (
                          <div style={{ textAlign: "center", padding: 8 }}>
                            <ImageIcon size={32} color="#f97316" style={{ margin: "0 auto 4px" }} />
                            <span style={{ fontSize: 10, color: "#cbd5e1", display: "block" }}>Foto de Canteiro</span>
                          </div>
                        ) : isLaudoItem ? (
                          <div style={{ textAlign: "center", padding: 8 }}>
                            <FileCheck size={32} color="#7c3aed" style={{ margin: "0 auto 4px" }} />
                            <span style={{ fontSize: 10, color: "#6b21a8", display: "block", fontWeight: 700 }}>
                              Laudo / Ensaio
                            </span>
                          </div>
                        ) : (
                          <div style={{ textAlign: "center", padding: 8 }}>
                            <FileCheck size={32} color="#16a34a" style={{ margin: "0 auto 4px" }} />
                            <span style={{ fontSize: 10, color: "#15803d", display: "block", fontWeight: 700 }}>
                              Comprovante ERP
                            </span>
                          </div>
                        )}
                      </div>

                      <strong
                        onClick={() => setEvidenciaVisualizacao(anx)}
                        style={{
                          display: "block",
                          fontSize: 12,
                          color: "#0f172a",
                          marginTop: 10,
                          wordBreak: "break-all",
                          cursor: "pointer",
                        }}
                        title="Inspecionar arquivo"
                      >
                        {anx.nome}
                      </strong>
                      <span style={{ fontSize: 10, color: "#64748b" }}>
                        {anx.tamanhoKb} KB · {anx.dataUpload} · 📍 {anx.geolocalizacao || "Tangará da Serra"}
                      </span>
                    </div>

                    <div
                      style={{ marginTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}
                    >
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          color: isFotoItem ? "#0284c7" : isLaudoItem ? "#7c3aed" : "#166534",
                          background: isFotoItem ? "#f0f9ff" : isLaudoItem ? "#f5f3ff" : "#f0fdf4",
                          padding: "2px 6px",
                          borderRadius: 4,
                          textTransform: "uppercase",
                        }}
                      >
                        {anx.tipo.replace("_", " ")}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEvidenciaVisualizacao(anx)}
                        style={{
                          background: "#0f172a",
                          border: "none",
                          borderRadius: 6,
                          padding: "4px 10px",
                          fontSize: 11,
                          fontWeight: 700,
                          color: "#ffffff",
                          cursor: "pointer",
                        }}
                      >
                        Visualizar
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* SUB-ABA: CONTROLE DE CUSTOS DA OBRA & PONTOS DE ATENÇÃO */}
      {subAba === "controle_custos" && (
        <PainelControleCustosPontosAtencao
          obra={obra}
          titulosPagar={titulosPagar}
          titulosReceber={titulosReceber}
          medicoes={medicoes}
          onNovoLancamento={(tipo) => {
            setModalLancamentoTipoInicial(tipo);
            setModalNovoLancamento(true);
          }}
          onExibirToast={onExibirToast}
        />
      )}

      {/* MODAL 1: NOVO LANÇAMENTO FINANCEIRO (PAGAR OU RECEBER) */}
      {modalNovoLancamento && (
        <ModalLancamentoFinanceiro
          obra={obra}
          tipoInicial={modalLancamentoTipoInicial}
          servicoPreSelecionadoId={servicoFiltroId}
          onSalvarTituloPagar={handleSalvarTituloPagar}
          onSalvarTituloReceber={handleSalvarTituloReceber}
          onFechar={() => setModalNovoLancamento(false)}
          onExibirToast={onExibirToast}
        />
      )}

      {/* MODAL 2: ANEXAR COMPROVANTE A UM TÍTULO */}
      {itemAnexarComprovante && (
        <ModalAnexarComprovante
          titulo={itemAnexarComprovante.titulo}
          tipo={itemAnexarComprovante.tipo}
          onSalvarComprovante={handleSalvarComprovanteNoTitulo}
          onFechar={() => setItemAnexarComprovante(null)}
          onExibirToast={onExibirToast}
        />
      )}

      {/* MODAL 3: EFETUAR PAGAMENTO & BAIXA AUTOMÁTICA EM CONTAS A PAGAR */}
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
                    value={chavePixPagar}
                    onChange={(e) => setChavePixPagar(e.target.value)}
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
                  value={contaBancariaPagar}
                  onChange={(e) => setContaBancariaPagar(e.target.value)}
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
                    value={dataLiquidacaoPagar}
                    onChange={(e) => setDataLiquidacaoPagar(e.target.value)}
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
                    value={anexoComprovantePagarNome}
                    onChange={(e) => setAnexoComprovantePagarNome(e.target.value)}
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

      {/* MODAL 4: EFETUAR RECEBIMENTO & BAIXA AUTOMÁTICA EM CONTAS A RECEBER */}
      {tituloEmRecebimento && (
        <ModalLiquidacaoReceber
          titulo={tituloEmRecebimento}
          onConfirmarRecebimento={handleConfirmarRecebimento}
          onFechar={() => setTituloEmRecebimento(null)}
        />
      )}

      {/* MODAL 5: RECIBO OFICIAL DE QUITAÇÃO (PAGAR OU RECEBER) */}
      {reciboVisualizacao && (
        <ModalReciboOficial
          titulo={reciboVisualizacao.titulo}
          tipo={reciboVisualizacao.tipo}
          onFechar={() => setReciboVisualizacao(null)}
        />
      )}

      {/* MODAL 6: NOVA MEDIÇÃO TÉCNICA */}
      {modalNovaMedicao && (
        <ModalNovaMedicaoTecnica
          aberto={modalNovaMedicao}
          onFechar={() => setModalNovaMedicao(false)}
          obra={obra}
          onSalvarMedicao={handleSalvarNovaMedicaoTecnica}
          onExibirToast={onExibirToast}
        />
      )}

      {/* MODAL: VISUALIZADOR INTERATIVO / LIGHTBOX DE EVIDÊNCIA */}
      {evidenciaVisualizacao && (
        <ModalVisualizadorEvidencia
          evidencia={evidenciaVisualizacao}
          obra={obra}
          onFechar={() => setEvidenciaVisualizacao(null)}
          onCompartilharWhatsapp={() => {
            setModalWhatsappAberto(true);
          }}
          onExibirToast={onExibirToast}
        />
      )}

      {/* MODAL: RELATÓRIO OFICIAL / RAE EM A4 / PDF */}
      {modalRelatorioAberto && (
        <ModalRelatorioOficialMedicao
          obra={obra}
          medicaoSelecionada={medicaoRelatorio}
          onFechar={() => {
            setModalRelatorioAberto(false);
            setMedicaoRelatorio(null);
          }}
          onAbrirWhatsapp={() => {
            setModalRelatorioAberto(false);
            setModalWhatsappAberto(true);
          }}
        />
      )}

      {/* MODAL: DISPARO DE NOTIFICAÇÃO VIA WHATSAPP */}
      {modalWhatsappAberto && <ModalDisparoWhatsappObra obra={obra} onFechar={() => setModalWhatsappAberto(false)} />}

      {/* MODAL 7: UPLOAD DE EVIDÊNCIA GERAL DA OBRA */}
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
                  <option value="comprovante_baixa">🏦 Comprovante de Pagamento / Recebimento Bancário</option>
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
    </div>
  );
}
