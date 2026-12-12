import {
  Calculator,
  CheckCircle2,
  Copy,
  DollarSign,
  Download,
  Eye,
  FileSpreadsheet,
  Layers,
  MessageCircle,
  Percent,
  PieChart,
  Plus,
  Printer,
  Search,
  Sliders,
  Sparkles,
  TrendingUp,
  Wrench,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelPropostasOrcamentosErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
  onConverterEmOs?: (proposta: PropostaComercial) => void;
}

export type TipoItemOrcamento = "material" | "mao_de_obra" | "equipamento" | "servico";

export interface ItemProposta {
  id: string;
  etapaId: string;
  etapaNome: string;
  descricao: string;
  tipo: TipoItemOrcamento;
  codigoSinapi?: string;
  ncm: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorDesconto: number;
  subtotal: number;
  classeAbc?: "A" | "B" | "C";
  percentualDoTotal?: number;
}

export interface DetalheBdi {
  administracaoCentral: number; // ex: 4.0%
  seguroGarantia: number; // ex: 0.8%
  riscoContingencias: number; // ex: 1.2%
  despesasFinanceiras: number; // ex: 1.0%
  lucroOperacional: number; // ex: 7.5%
  tributos: {
    pis: number; // 0.65%
    cofins: number; // 3.00%
    issqn: number; // 3.50%
  };
}

export interface PropostaComercial {
  id: string;
  numero: string;
  clienteNome: string;
  clienteDocumento: string;
  clienteTelefone: string;
  clienteEmail: string;
  enderecoObra: string;
  bairro: string;
  cidadeUf: string;
  areaConstruidaM2: number;
  padraoConstrucao: "Normal (R1-N)" | "Alto Padrão (R1-A)" | "Econômico (R1-B)" | "Comercial / Galpão";
  vendedorNome: string;
  engenheiroResponsavel: string;
  creaArt: string;
  dataEmissao: string;
  validadeDias: number;
  condicaoPagamento: string;
  formaPagamento: string;
  prazoEntrega: string;
  tipoFrete: "sem_frete" | "cif_obra" | "fob_almoxarifado";
  valorFrete: number;
  bdiPct: number;
  bdiDetalhe: DetalheBdi;
  custoDiretoMaterial: number;
  custoDiretoMaoDeObra: number;
  custoDiretoTotal: number;
  valorBdiTotal: number;
  subtotalItens: number;
  totalDesconto: number;
  totalGeral: number;
  custoPorM2: number;
  margemContribuicaoPct: number;
  status: "rascunho" | "enviada" | "aprovada" | "faturada" | "rejeitada";
  observacoes: string;
  termosGarantia: string;
  linkAceitePublico: string;
  itens: ItemProposta[];
}

export const ETAPAS_OBRA_PADRAO = [
  { id: "01", nome: "01. Serviços Preliminares e Licenciamentos", pesoSugeridoPct: 3.5 },
  { id: "02", nome: "02. Movimento de Terra e Fundações", pesoSugeridoPct: 7.5 },
  { id: "03", nome: "03. Estrutura (Concreto Armado e Aço)", pesoSugeridoPct: 18.5 },
  { id: "04", nome: "04. Alvenarias, Fechamentos e Divisórias", pesoSugeridoPct: 11.5 },
  { id: "05", nome: "05. Coberturas, Telhados e Calhas", pesoSugeridoPct: 6.5 },
  { id: "06", nome: "06. Instalações Hidrossanitárias e Gás", pesoSugeridoPct: 8.5 },
  { id: "07", nome: "07. Instalações Elétricas, SPDA e Fotovoltaica", pesoSugeridoPct: 9.5 },
  { id: "08", nome: "08. Revestimentos Cerâmicos, Porcelanatos e Pisos", pesoSugeridoPct: 14.0 },
  { id: "09", nome: "09. Pinturas, Vernizes e Texturas Externas", pesoSugeridoPct: 9.5 },
  { id: "10", nome: "10. Esquadrias, Vidros e Portas", pesoSugeridoPct: 8.5 },
  { id: "11", nome: "11. Limpeza Final e Entrega Técnica", pesoSugeridoPct: 2.5 },
];

export const TABELA_CUB_MT_2026 = {
  economico: { nome: "Residencial Econômico / R1-B", valorM2: 1920.0 },
  normal: { nome: "Residencial Padrão Normal / R1-N", valorM2: 2485.0 },
  alto: { nome: "Residencial Alto Padrão / R1-A", valorM2: 3350.0 },
  comercial: { nome: "Comercial / Galpão / CSL-8", valorM2: 2150.0 },
  reforma: { nome: "Reforma Estrutural Geral", valorM2: 1450.0 },
};

const BDI_PADRAO_GUIMARAES: DetalheBdi = {
  administracaoCentral: 4.0,
  seguroGarantia: 0.8,
  riscoContingencias: 1.2,
  despesasFinanceiras: 1.0,
  lucroOperacional: 7.5,
  tributos: {
    pis: 0.65,
    cofins: 3.0,
    issqn: 3.5,
  },
};

const PROPOSTAS_PADRAO: PropostaComercial[] = [
  {
    id: "prp-101",
    numero: "GC-ORC-2026/042",
    clienteNome: "Dr. Marcelo Fagundes e Família",
    clienteDocumento: "412.839.201-89",
    clienteTelefone: "(65) 99981-4422",
    clienteEmail: "marcelo.fagundes@clinicamed.com.br",
    enderecoObra: "Condomínio Residencial Manauara, Lote 14 - Quadra 08",
    bairro: "Jardim Europa",
    cidadeUf: "Tangará da Serra / MT",
    areaConstruidaM2: 245.0,
    padraoConstrucao: "Alto Padrão (R1-A)",
    vendedorNome: "Eng. Rodrigo Guimarães",
    engenheiroResponsavel: "Eng. Civil Rodrigo Guimarães (CREA-MT 120448/D)",
    creaArt: "ART-MT Nº 2026.091.442",
    dataEmissao: "10/12/2026",
    validadeDias: 30,
    condicaoPagamento: "Entrada 25% + 8 parcelas mensais vinculadas ao avanço físico das medições",
    formaPagamento: "Pix Instantâneo ou Boleto Faturado Sicredi",
    prazoEntrega: "10 meses (conforme cronograma físico-financeiro anexo)",
    tipoFrete: "cif_obra",
    valorFrete: 0.0,
    bdiPct: 22.5,
    bdiDetalhe: BDI_PADRAO_GUIMARAES,
    custoDiretoMaterial: 486000.0,
    custoDiretoMaoDeObra: 184000.0,
    custoDiretoTotal: 670000.0,
    valorBdiTotal: 150750.0,
    subtotalItens: 820750.0,
    totalDesconto: 15750.0,
    totalGeral: 805000.0,
    custoPorM2: 3285.71,
    margemContribuicaoPct: 38.5,
    status: "aprovada",
    observacoes:
      "Construção residencial unifamiliar de alto padrão em alvenaria estrutural, laje maciça, cobertura termoacústica embutida, esquadrias de alumínio preto linha Gold e acabamento em porcelanatos Portobello 120x120cm.",
    termosGarantia:
      "Garantia legal de 5 (cinco) anos para estabilidade, solidez e impermeabilização da edificação nos termos do Artigo 618 do Código Civil Brasileiro, acompanhada de Manual do Proprietário e ART definitiva quitada.",
    linkAceitePublico: "https://guimaraes.kytto.com.br/orcamento/GC-ORC-2026-042?token=7f9a12b",
    itens: [
      {
        id: "it-1",
        etapaId: "01",
        etapaNome: "01. Serviços Preliminares e Licenciamentos",
        descricao: "Canteiro de obras, barracão, ligação provisória de água/energia e placa de obra CREA-MT",
        tipo: "servico",
        ncm: "00000000",
        quantidade: 1,
        unidade: "CJ",
        valorUnitario: 24500.0,
        valorDesconto: 0.0,
        subtotal: 24500.0,
      },
      {
        id: "it-2",
        etapaId: "02",
        etapaNome: "02. Movimento de Terra e Fundações",
        descricao: "Estacas escavadas hélice contínua, blocos de coroamento e vigas baldrame impermeabilizadas",
        tipo: "material",
        codigoSinapi: "SINAPI-FUND-94401",
        ncm: "38245000",
        quantidade: 1,
        unidade: "VB",
        valorUnitario: 68500.0,
        valorDesconto: 1500.0,
        subtotal: 67000.0,
      },
      {
        id: "it-3",
        etapaId: "03",
        etapaNome: "03. Estrutura (Concreto Armado e Aço)",
        descricao: "Concreto usinado fck 30 MPa, formas plastificadas 17mm e armaduras em aço CA-50 (Gerdau)",
        tipo: "material",
        codigoSinapi: "SINAPI-ESTR-98517",
        ncm: "72142000",
        quantidade: 1,
        unidade: "VB",
        valorUnitario: 152000.0,
        valorDesconto: 2000.0,
        subtotal: 150000.0,
      },
      {
        id: "it-4",
        etapaId: "08",
        etapaNome: "08. Revestimentos Cerâmicos, Porcelanatos e Pisos",
        descricao: "Porcelanato Acetinado Retificado 120x120cm Portinari com argamassa AC-III branca e rejunte epóxi",
        tipo: "material",
        codigoSinapi: "MAT-PISO-002",
        ncm: "69072100",
        quantidade: 245,
        unidade: "M2",
        valorUnitario: 240.0,
        valorDesconto: 3000.0,
        subtotal: 55800.0,
      },
    ],
  },
  {
    id: "prp-102",
    numero: "GC-ORC-2026/041",
    clienteNome: "Agropecuária Vale dos Parecis Ltda",
    clienteDocumento: "08.058.100/0001-92",
    clienteTelefone: "(65) 99877-1133",
    clienteEmail: "diretoria@valedosparecis.com.br",
    enderecoObra: "Rodovia MT-358, Km 12",
    bairro: "Distrito Agroindustrial",
    cidadeUf: "Tangará da Serra / MT",
    areaConstruidaM2: 600.0,
    padraoConstrucao: "Comercial / Galpão",
    vendedorNome: "Eng. Rodrigo Guimarães",
    engenheiroResponsavel: "Eng. Civil Rodrigo Guimarães (CREA-MT 120448/D)",
    creaArt: "ART-MT Nº 2026.088.192",
    dataEmissao: "05/12/2026",
    validadeDias: 30,
    condicaoPagamento: "Entrada 30% + 4x parcelas trimestrais faturadas",
    formaPagamento: "Boleto Faturado Sicredi / Transferência Bancária",
    prazoEntrega: "120 dias úteis",
    tipoFrete: "cif_obra",
    valorFrete: 0.0,
    bdiPct: 20.0,
    bdiDetalhe: BDI_PADRAO_GUIMARAES,
    custoDiretoMaterial: 780000.0,
    custoDiretoMaoDeObra: 210000.0,
    custoDiretoTotal: 990000.0,
    valorBdiTotal: 198000.0,
    subtotalItens: 1188000.0,
    totalDesconto: 18000.0,
    totalGeral: 1170000.0,
    custoPorM2: 1950.0,
    margemContribuicaoPct: 32.8,
    status: "enviada",
    observacoes:
      "Construção de barracão operacional e almoxarifado de insumos agrícolas com piso de concreto polido fck 35 MPa de alta resistência, pilares pré-moldados e cobertura termoacústica em telhas sanduíche PIR.",
    termosGarantia:
      "Garantia estrutural de 5 anos nos termos do Art. 618 do Código Civil Brasileiro e 10 anos contra corrosão perfurante nas telhas galvalume com certificação AZ-150.",
    linkAceitePublico: "https://guimaraes.kytto.com.br/orcamento/GC-ORC-2026-041?token=3a4b91c",
    itens: [
      {
        id: "it-11",
        etapaId: "03",
        etapaNome: "03. Estrutura (Concreto Armado e Aço)",
        descricao: "Pilares e vigas pré-moldadas de concreto armado protendido e chumbadores de aço alta resistência",
        tipo: "material",
        codigoSinapi: "SINAPI-PREMOLD-9410",
        ncm: "68109100",
        quantidade: 1,
        unidade: "VB",
        valorUnitario: 390000.0,
        valorDesconto: 5000.0,
        subtotal: 385000.0,
      },
      {
        id: "it-12",
        etapaId: "05",
        etapaNome: "05. Coberturas, Telhados e Calhas",
        descricao: "Telha termoacústica sanduíche PIR 30mm trapezoidal e calhas galvanizadas corte 33cm",
        tipo: "material",
        codigoSinapi: "MAT-TEL-001",
        ncm: "73089010",
        quantidade: 650,
        unidade: "M2",
        valorUnitario: 145.0,
        valorDesconto: 3250.0,
        subtotal: 91000.0,
      },
    ],
  },
];

export default function PainelPropostasOrcamentosErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
  onConverterEmOs,
}: PainelPropostasOrcamentosErpKyttoProps) {
  const [propostas, setPropostas] = useState<PropostaComercial[]>(PROPOSTAS_PADRAO);
  const [busca, setBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("todos");

  // Modais de Criação e Detalhe
  const [modalNovaProposta, setModalNovaProposta] = useState(false);
  const [propostaDetalhe, setPropostaDetalhe] = useState<PropostaComercial | null>(null);
  const [abaCriacao, setAbaCriacao] = useState<"analitico" | "parametrico">("analitico");

  // Estado do Orçamento Paramétrico CUB-MT
  const [paramPadrao, setParamPadrao] = useState<keyof typeof TABELA_CUB_MT_2026>("normal");
  const [paramAreaM2, setParamAreaM2] = useState<number>(180);
  const [paramBdiPct, setParamBdiPct] = useState<number>(22.5);

  // Formulário Nova Proposta Analítica
  const [formClienteNome, setFormClienteNome] = useState("");
  const [formClienteDocumento, setFormClienteDocumento] = useState("");
  const [formClienteTelefone, setFormClienteTelefone] = useState("");
  const [formClienteEmail, setFormClienteEmail] = useState("");
  const [formEnderecoObra, setFormEnderecoObra] = useState("");
  const [formBairro, setFormBairro] = useState("Centro");
  const [formCidadeUf, _setFormCidadeUf] = useState("Tangará da Serra / MT");
  const [formAreaConstruida, setFormAreaConstruida] = useState<number>(180);
  const [formPadraoConstrucao, setFormPadraoConstrucao] =
    useState<PropostaComercial["padraoConstrucao"]>("Normal (R1-N)");
  const [formVendedorNome, _setFormVendedorNome] = useState("Eng. Rodrigo Guimarães");
  const [formEngenheiro, _setFormEngenheiro] = useState("Eng. Civil Rodrigo Guimarães (CREA-MT 120448/D)");
  const [formValidadeDias, _setFormValidadeDias] = useState(30);
  const [formCondicaoPagamento, setFormCondicaoPagamento] = useState(
    "Entrada 30% + parcelas conforme medição de avanço físico",
  );
  const [formPrazoEntrega, setFormPrazoEntrega] = useState("180 dias corridos");
  const [formBdiPct, setFormBdiPct] = useState<number>(22.5);
  const [formObservacoes, _setFormObservacoes] = useState("");

  // Itens do Formulário
  const [formItens, setFormItens] = useState<ItemProposta[]>([
    {
      id: "it-1",
      etapaId: "01",
      etapaNome: "01. Serviços Preliminares e Licenciamentos",
      descricao: "Locação da obra, canteiro e ligação provisória de água/energia",
      tipo: "servico",
      ncm: "00000000",
      quantidade: 1,
      unidade: "CJ",
      valorUnitario: 12500.0,
      valorDesconto: 0.0,
      subtotal: 12500.0,
    },
    {
      id: "it-2",
      etapaId: "02",
      etapaNome: "02. Movimento de Terra e Fundações",
      descricao: "Escavação, baldrames impermeabilizados e fundações em concreto armado",
      tipo: "material",
      codigoSinapi: "SINAPI-FUND-94401",
      ncm: "38245000",
      quantidade: 1,
      unidade: "VB",
      valorUnitario: 38000.0,
      valorDesconto: 0.0,
      subtotal: 38000.0,
    },
  ]);

  // Modal Seletor de Material do Catálogo
  const [modalSeletorMaterial, setModalSeletorMaterial] = useState(false);
  const [buscaMaterial, setBuscaMaterial] = useState("");
  const [categoriaMaterial, setCategoriaMaterial] = useState("");
  const [catalogoCarregado, setCatalogoCarregado] = useState<any[]>([]);

  // Carregar catálogo de materiais estático para seleção rápida
  useEffect(() => {
    fetch("/dados/catalogo-materiais-mt.json")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setCatalogoCarregado(data);
      })
      .catch(() => {
        // Fallback se necessário
      });
  }, []);

  const materiaisFiltrados = useMemo(() => {
    return catalogoCarregado
      .filter((m) => {
        if (categoriaMaterial && m.categoria !== categoriaMaterial) return false;
        if (buscaMaterial) {
          const termo = buscaMaterial.toLowerCase();
          return (
            m.descricao?.toLowerCase().includes(termo) ||
            m.codigo?.toLowerCase().includes(termo) ||
            m.categoria?.toLowerCase().includes(termo)
          );
        }
        return true;
      })
      .slice(0, 30);
  }, [catalogoCarregado, buscaMaterial, categoriaMaterial]);

  // Lista de categorias distintas do catálogo
  const categoriasDoCatalogo = useMemo(() => {
    const s = new Set<string>();
    catalogoCarregado.forEach((c) => {
      if (c.categoria) s.add(c.categoria);
    });
    return Array.from(s).sort();
  }, [catalogoCarregado]);

  // Cálculo da Curva ABC e Totais da Proposta em Edição
  const calculoOrcamentoForm = useMemo(() => {
    const custoDiretoMaterial = formItens.filter((i) => i.tipo === "material").reduce((acc, i) => acc + i.subtotal, 0);
    const custoDiretoMaoDeObra = formItens
      .filter((i) => i.tipo === "mao_de_obra" || i.tipo === "servico")
      .reduce((acc, i) => acc + i.subtotal, 0);
    const custoDiretoEquipamento = formItens
      .filter((i) => i.tipo === "equipamento")
      .reduce((acc, i) => acc + i.subtotal, 0);
    const custoDiretoTotal = custoDiretoMaterial + custoDiretoMaoDeObra + custoDiretoEquipamento;

    const valorBdi = (custoDiretoTotal * formBdiPct) / 100;
    const totalSemDesconto = custoDiretoTotal + valorBdi;
    const totalDesconto = formItens.reduce((acc, i) => acc + i.valorDesconto, 0);
    const totalGeral = Math.max(0, totalSemDesconto - totalDesconto);
    const custoM2 = formAreaConstruida > 0 ? totalGeral / formAreaConstruida : 0;

    // Cálculo da Curva ABC dos itens
    const itensOrdenados = [...formItens].sort((a, b) => b.subtotal - a.subtotal);
    let acumulado = 0;
    const itensComAbc = itensOrdenados.map((it) => {
      acumulado += it.subtotal;
      const pctAcum = totalGeral > 0 ? (acumulado / totalGeral) * 100 : 0;
      let classe: "A" | "B" | "C" = "C";
      if (pctAcum <= 80) classe = "A";
      else if (pctAcum <= 95) classe = "B";
      else classe = "C";
      return {
        ...it,
        classeAbc: classe,
        percentualDoTotal: totalGeral > 0 ? (it.subtotal / totalGeral) * 100 : 0,
      };
    });

    const totalFaixaA = itensComAbc.filter((i) => i.classeAbc === "A").reduce((a, b) => a + b.subtotal, 0);
    const totalFaixaB = itensComAbc.filter((i) => i.classeAbc === "B").reduce((a, b) => a + b.subtotal, 0);
    const totalFaixaC = itensComAbc.filter((i) => i.classeAbc === "C").reduce((a, b) => a + b.subtotal, 0);

    return {
      custoDiretoMaterial,
      custoDiretoMaoDeObra,
      custoDiretoEquipamento,
      custoDiretoTotal,
      valorBdi,
      totalGeral,
      totalDesconto,
      custoM2,
      itensComAbc,
      totalFaixaA,
      totalFaixaB,
      totalFaixaC,
    };
  }, [formItens, formBdiPct, formAreaConstruida]);

  // KPIs dos Orçamentos Existentes
  const totaisKpis = useMemo(() => {
    const totalMes = propostas.reduce((acc, p) => acc + p.totalGeral, 0);
    const aprovadas = propostas.filter((p) => p.status === "aprovada" || p.status === "faturada");
    const totalAprovadas = aprovadas.reduce((acc, p) => acc + p.totalGeral, 0);
    const taxaConversao = propostas.length > 0 ? (aprovadas.length / propostas.length) * 100 : 0;
    const ticketMedio = propostas.length > 0 ? totalMes / propostas.length : 0;
    return { totalMes, totalAprovadas, taxaConversao, ticketMedio, qtd: propostas.length };
  }, [propostas]);

  const propostasFiltradas = useMemo(() => {
    return propostas.filter((p) => {
      if (statusFiltro !== "todos" && p.status !== statusFiltro) return false;
      if (busca) {
        const termo = busca.toLowerCase();
        return (
          p.numero.toLowerCase().includes(termo) ||
          p.clienteNome.toLowerCase().includes(termo) ||
          p.vendedorNome.toLowerCase().includes(termo) ||
          p.bairro.toLowerCase().includes(termo) ||
          p.enderecoObra.toLowerCase().includes(termo)
        );
      }
      return true;
    });
  }, [propostas, statusFiltro, busca]);

  // Ações de Adição e Atualização de Itens
  const handleAddItemForm = () => {
    const novo: ItemProposta = {
      id: `it-${Date.now()}`,
      etapaId: "03",
      etapaNome: "03. Estrutura (Concreto Armado e Aço)",
      descricao: "",
      tipo: "material",
      ncm: "00000000",
      quantidade: 1,
      unidade: "UN",
      valorUnitario: 0,
      valorDesconto: 0,
      subtotal: 0,
    };
    setFormItens([...formItens, novo]);
  };

  const handleSelecionarMaterialCatalogo = (material: any) => {
    const precoUnit = (material.precoReferenciaCentavos || 0) / 100;
    const novo: ItemProposta = {
      id: `it-${Date.now()}`,
      etapaId: "08",
      etapaNome: material.categoria?.includes("Piso")
        ? "08. Revestimentos Cerâmicos, Porcelanatos e Pisos"
        : material.categoria?.includes("Estrutura") || material.categoria?.includes("Aço")
          ? "03. Estrutura (Concreto Armado e Aço)"
          : material.categoria?.includes("Elétrica")
            ? "07. Instalações Elétricas, SPDA e Fotovoltaica"
            : material.categoria?.includes("Hidráulica")
              ? "06. Instalações Hidrossanitárias e Gás"
              : "04. Alvenarias, Fechamentos e Divisórias",
      descricao: material.descricao,
      tipo: material.tipo === "servico" ? "servico" : "material",
      codigoSinapi: material.codigo,
      ncm: material.ncm || "00000000",
      quantidade: 1,
      unidade: material.unidade || "UN",
      valorUnitario: precoUnit,
      valorDesconto: 0,
      subtotal: precoUnit,
    };
    setFormItens([...formItens, novo]);
    setModalSeletorMaterial(false);
    exibirToast?.(`Material "${material.descricao.slice(0, 35)}..." inserido com sucesso!`);
  };

  const handleUpdateItemForm = (index: number, campo: keyof ItemProposta, valor: any) => {
    setFormItens((prev) => {
      const atualizados = [...prev];
      const item = { ...atualizados[index]! };
      if (campo === "quantidade" || campo === "valorUnitario" || campo === "valorDesconto") {
        const numVal = Number(valor) || 0;
        (item as any)[campo] = numVal;
        const sub = Math.max(0, item.quantidade * item.valorUnitario - item.valorDesconto);
        item.subtotal = Number(sub.toFixed(2));
      } else if (campo === "etapaId") {
        item.etapaId = valor;
        const etapa = ETAPAS_OBRA_PADRAO.find((e) => e.id === valor);
        if (etapa) item.etapaNome = etapa.nome;
      } else {
        (item as any)[campo] = valor;
      }
      atualizados[index] = item;
      return atualizados;
    });
  };

  const handleRemoveItemForm = (index: number) => {
    if (formItens.length === 1) return;
    setFormItens(formItens.filter((_, i) => i !== index));
  };

  // Gerar Orçamento Paramétrico CUB-MT
  const handleGerarOrcamentoParametrico = () => {
    const cubInfo = TABELA_CUB_MT_2026[paramPadrao];
    const custoDiretoBase = paramAreaM2 * cubInfo.valorM2;

    const novosItensParametricos: ItemProposta[] = ETAPAS_OBRA_PADRAO.map((etapa) => {
      const valorEtapa = (custoDiretoBase * etapa.pesoSugeridoPct) / 100;
      return {
        id: `it-param-${etapa.id}`,
        etapaId: etapa.id,
        etapaNome: etapa.nome,
        descricao: `${etapa.nome} — Área ${paramAreaM2}m² conforme CUB-MT`,
        tipo: etapa.id === "01" || etapa.id === "11" ? "servico" : "material",
        ncm: "00000000",
        quantidade: 1,
        unidade: "VB",
        valorUnitario: Number(valorEtapa.toFixed(2)),
        valorDesconto: 0,
        subtotal: Number(valorEtapa.toFixed(2)),
      };
    });

    setFormItens(novosItensParametricos);
    setFormAreaConstruida(paramAreaM2);
    setFormBdiPct(paramBdiPct);
    setFormPadraoConstrucao(
      paramPadrao === "alto"
        ? "Alto Padrão (R1-A)"
        : paramPadrao === "economico"
          ? "Econômico (R1-B)"
          : paramPadrao === "comercial"
            ? "Comercial / Galpão"
            : "Normal (R1-N)",
    );
    setAbaCriacao("analitico");
    exibirToast?.(`Orçamento paramétrico CUB-MT gerado com sucesso para ${paramAreaM2}m² (${reais(custoDiretoBase)})!`);
  };

  // Salvar Orçamento
  const handleSalvarProposta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClienteNome.trim()) {
      exibirToast?.("Informe o nome do cliente.");
      return;
    }

    const {
      custoDiretoMaterial,
      custoDiretoMaoDeObra,
      custoDiretoTotal,
      valorBdi,
      totalGeral,
      totalDesconto,
      custoM2,
    } = calculoOrcamentoForm;

    const nova: PropostaComercial = {
      id: `prp-${Date.now()}`,
      numero: `GC-ORC-2026/0${propostas.length + 43}`,
      clienteNome: formClienteNome,
      clienteDocumento: formClienteDocumento || "000.000.000-00",
      clienteTelefone: formClienteTelefone || "(65) 99999-0000",
      clienteEmail: formClienteEmail || "cliente@guimaraesconstrutora.com.br",
      enderecoObra: formEnderecoObra || "Tangará da Serra / MT",
      bairro: formBairro,
      cidadeUf: formCidadeUf,
      areaConstruidaM2: formAreaConstruida,
      padraoConstrucao: formPadraoConstrucao,
      vendedorNome: formVendedorNome,
      engenheiroResponsavel: formEngenheiro,
      creaArt: `ART-MT Nº 2026.098.${Math.floor(100 + Math.random() * 900)}`,
      dataEmissao: new Date().toLocaleDateString("pt-BR"),
      validadeDias: formValidadeDias,
      condicaoPagamento: formCondicaoPagamento,
      formaPagamento: "Pix Instantâneo ou Boleto Faturado Sicredi",
      prazoEntrega: formPrazoEntrega,
      tipoFrete: "cif_obra",
      valorFrete: 0,
      bdiPct: formBdiPct,
      bdiDetalhe: BDI_PADRAO_GUIMARAES,
      custoDiretoMaterial,
      custoDiretoMaoDeObra,
      custoDiretoTotal,
      valorBdiTotal: valorBdi,
      subtotalItens: totalGeral + totalDesconto,
      totalDesconto,
      totalGeral,
      custoPorM2: custoM2,
      margemContribuicaoPct: 36.8,
      status: "enviada",
      observacoes:
        formObservacoes ||
        "Orçamento executivo de engenharia e construção civil elaborado com base nas tabelas SINAPI-MT e CUB-MT.",
      termosGarantia:
        "Garantia legal de 5 (cinco) anos para solidez e impermeabilização conforme Art. 618 do Código Civil Brasileiro.",
      linkAceitePublico: `https://guimaraes.kytto.com.br/orcamento/GC-ORC-2026-0${propostas.length + 43}?token=${Math.random().toString(36).substring(2, 9)}`,
      itens: formItens,
    };

    setPropostas([nova, ...propostas]);
    setModalNovaProposta(false);
    exibirToast?.(`Orçamento Executivo ${nova.numero} gerado e salvo para ${nova.clienteNome}!`);
  };

  const handleCopiarLink = (p: PropostaComercial) => {
    navigator.clipboard?.writeText(p.linkAceitePublico);
    exibirToast?.(`Link de aceite público do orçamento ${p.numero} copiado!`);
  };

  const handleEnviarWhatsapp = (p: PropostaComercial) => {
    const texto = `Olá *${p.clienteNome}*, segue o orçamento executivo oficial *${p.numero}* da *Guimarães Construtora* no valor total de *${reais(p.totalGeral)}* (${p.areaConstruidaM2} m² · ${p.padraoConstrucao}).\n\n_"Solidez que constrói. Confiança que realiza."_\n\nVocê pode revisar os itens por etapa, composições e homologar o aceite digital no link oficial:\n🔗 ${p.linkAceitePublico}\n\nFicamos à disposição para início do cronograma da obra!`;
    const foneLimpo = p.clienteTelefone.replace(/\D/g, "");
    const url = `https://wa.me/55${foneLimpo}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
    exibirToast?.(`Orçamento ${p.numero} preparado para disparo direto no WhatsApp do cliente!`);
  };

  const handleAprovarProposta = (p: PropostaComercial) => {
    setPropostas((prev) => prev.map((item) => (item.id === p.id ? { ...item, status: "aprovada" as const } : item)));
    exibirToast?.(`Orçamento ${p.numero} aprovado! Liberado para conversão em Contrato de Obra.`);
  };

  // Exportar para CSV
  const handleExportarCsv = (p: PropostaComercial) => {
    const cabecalho = "Etapa;Item;Tipo;Codigo_SINAPI;Qtd;Un;Valor_Unitario;Desconto;Subtotal\n";
    const linhas = p.itens
      .map(
        (i) =>
          `"${i.etapaNome}";"${i.descricao}";"${i.tipo}";"${i.codigoSinapi || ""}";${i.quantidade};"${i.unidade}";${i.valorUnitario};${i.valorDesconto};${i.subtotal}`,
      )
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `orcamento-${p.numero.replace(/\//g, "-")}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    exibirToast?.(`Planilha orçamentária do orçamento ${p.numero} exportada em CSV com sucesso!`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO INSTITUCIONAL GUIMARÃES CONSTRUTORA */}
      <div
        style={{
          background: "linear-gradient(135deg, #0B192C 0%, #1E293B 100%)",
          borderRadius: 14,
          padding: "24px 28px",
          color: "#ffffff",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 10px 25px rgba(11, 25, 44, 0.15)",
          border: "1px solid rgba(224, 83, 26, 0.3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <img
            src="/marcas/guimaraes/logo-oficial-guimaraes.svg"
            alt="Guimarães Construtora"
            style={{ height: 48, width: "auto" }}
          />
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 900,
                  letterSpacing: "0.1em",
                  padding: "3px 8px",
                  borderRadius: 6,
                  background: "#E0531A",
                  color: "#ffffff",
                  textTransform: "uppercase",
                }}
              >
                MÓDULO DE ENGENHARIA & ORÇAMENTOS
              </span>
              <span style={{ fontSize: 12, color: "#C5A059", fontWeight: 700 }}>SINAPI-MT & CUB 2026</span>
            </div>
            <h2 style={{ margin: "6px 0 2px", fontSize: 22, fontWeight: 900, letterSpacing: "-0.02em" }}>
              Orçamentos Executivos & Propostas Comerciais de Obras
            </h2>
            <span style={{ fontSize: 13, color: "#94A3B8" }}>
              Solidez que constrói. Confiança que realiza. · Tangará da Serra / Mato Grosso
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setAbaCriacao("analitico");
            setModalNovaProposta(true);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 10,
            padding: "12px 22px",
            borderRadius: 10,
            border: "none",
            background: "#E0531A",
            color: "#ffffff",
            fontSize: 14,
            fontWeight: 900,
            cursor: "pointer",
            boxShadow: "0 4px 16px rgba(224, 83, 26, 0.4)",
            transition: "all 0.2s ease",
          }}
        >
          <Plus size={18} />
          Novo Orçamento de Obra
        </button>
      </div>

      {/* KPIS EXECUTIVOS DE ORÇAMENTAÇÃO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL ORÇADO NO MÊS</span>
            <DollarSign size={18} color="#E0531A" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0B192C" }}>{reais(totaisKpis.totalMes)}</div>
          <span style={{ fontSize: 12, color: "#E0531A", fontWeight: 700 }}>
            {totaisKpis.qtd} orçamentos executivos
          </span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ORÇAMENTOS APROVADOS</span>
            <CheckCircle2 size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totaisKpis.totalAprovadas)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Obras em execução no canteiro</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TAXA DE CONVERSÃO</span>
            <TrendingUp size={18} color="#C5A059" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#C5A059" }}>{totaisKpis.taxaConversao.toFixed(1)}%</div>
          <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>Meta Guimarães: 70%</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TICKET MÉDIO DE OBRA</span>
            <Percent size={18} color="#0B192C" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0B192C" }}>{reais(totaisKpis.ticketMedio)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>BDI Médio aplicado: 22.5%</span>
        </div>
      </div>

      {/* BARRA DE BUSCA E FILTROS */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", flex: 1 }}>
          <div style={{ position: "relative", minWidth: 260, maxWidth: 400, flex: 1 }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por cliente, número GC-ORC, endereço, engenheiro..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 14px 8px 36px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                boxSizing: "border-box",
              }}
            />
          </div>

          <select
            value={statusFiltro}
            onChange={(e) => setStatusFiltro(e.target.value)}
            style={{
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              fontWeight: 600,
              background: "#ffffff",
              color: "#334155",
            }}
          >
            <option value="todos">Todos os Status</option>
            <option value="rascunho">Rascunho</option>
            <option value="enviada">Enviada ao Cliente</option>
            <option value="aprovada">Aprovada pelo Cliente</option>
            <option value="faturada">Faturada & Contratada</option>
            <option value="rejeitada">Rejeitada / Expirada</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setAbaCriacao("parametrico");
            setModalNovaProposta(true);
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 16px",
            borderRadius: 8,
            border: "1px solid #E0531A",
            background: "#FFF7ED",
            color: "#E0531A",
            fontSize: 13,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Calculator size={16} />
          Estimativa Rápida por m² (CUB-MT)
        </button>
      </div>

      {/* LISTAGEM DE PROPOSTAS COMERCIAIS */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {propostasFiltradas.map((p) => {
          const isAprovada = p.status === "aprovada" || p.status === "faturada";
          const corBadge =
            p.status === "aprovada"
              ? "#16a34a"
              : p.status === "faturada"
                ? "#E0531A"
                : p.status === "enviada"
                  ? "#d97706"
                  : p.status === "rascunho"
                    ? "#64748b"
                    : "#ef4444";
          const bgBadge =
            p.status === "aprovada"
              ? "#dcfce7"
              : p.status === "faturada"
                ? "#FFF7ED"
                : p.status === "enviada"
                  ? "#fef3c7"
                  : p.status === "rascunho"
                    ? "#f1f5f9"
                    : "#fee2e2";

          return (
            <div
              key={p.id}
              style={{
                background: "#ffffff",
                borderRadius: 14,
                border: "1px solid #e2e8f0",
                padding: "20px 24px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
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
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                    <span style={{ fontSize: 17, fontWeight: 900, color: "#0B192C" }}>{p.numero}</span>
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: 12,
                        fontSize: 11,
                        fontWeight: 800,
                        color: corBadge,
                        background: bgBadge,
                        textTransform: "uppercase",
                      }}
                    >
                      {p.status}
                    </span>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      Emitido em {p.dataEmissao} · Validade {p.validadeDias} dias
                    </span>
                  </div>
                  <h4 style={{ margin: "2px 0 4px", fontSize: 17, fontWeight: 800, color: "#1e293b" }}>
                    {p.clienteNome}
                  </h4>
                  <span style={{ fontSize: 13, color: "#64748b" }}>
                    {p.enderecoObra} · {p.bairro} ({p.cidadeUf}) | {p.areaConstruidaM2} m² ·{" "}
                    <strong>{p.padraoConstrucao}</strong>
                  </span>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR TOTAL DO ORÇAMENTO</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#0B192C" }}>{reais(p.totalGeral)}</div>
                  <span style={{ fontSize: 12, color: "#E0531A", fontWeight: 700 }}>
                    {reais(p.custoPorM2)}/m² · BDI {p.bdiPct}%
                  </span>
                </div>
              </div>

              {/* RESUMO DAS ETAPAS DA OBRA */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 10,
                  padding: "12px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
                    Composição Analítica da Obra ({p.itens.length} itens orçados)
                  </span>
                  <span style={{ fontSize: 11, color: "#64748b" }}>{p.engenheiroResponsavel}</span>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  {p.itens.slice(0, 4).map((it) => (
                    <div
                      key={it.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: 12,
                        color: "#334155",
                      }}
                    >
                      <span>
                        • <strong style={{ color: "#E0531A" }}>{it.etapaNome.split(" ")[0]}</strong> — {it.descricao} (
                        <strong>
                          {it.quantidade} {it.unidade}
                        </strong>
                        )
                      </span>
                      <strong style={{ color: "#0B192C" }}>{reais(it.subtotal)}</strong>
                    </div>
                  ))}
                  {p.itens.length > 4 && (
                    <span style={{ fontSize: 11, color: "#94a3b8", fontStyle: "italic" }}>
                      + {p.itens.length - 4} outros itens detalhados na proposta executiva...
                    </span>
                  )}
                </div>
              </div>

              {/* BARRA DE AÇÕES OPERACIONAIS */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 10,
                  paddingTop: 8,
                  borderTop: "1px solid #f1f5f9",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setPropostaDetalhe(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "7px 14px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#0B192C",
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={15} color="#E0531A" /> Visualizar Proposta Timbrada
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExportarCsv(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <FileSpreadsheet size={15} color="#16a34a" /> Planilha CSV
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopiarLink(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "7px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={15} /> Copiar Link
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEnviarWhatsapp(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "7px 14px",
                      borderRadius: 8,
                      border: "none",
                      background: "#22c55e",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {!isAprovada && (
                    <button
                      type="button"
                      onClick={() => handleAprovarProposta(p)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "7px 16px",
                        borderRadius: 8,
                        border: "none",
                        background: "#16a34a",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <CheckCircle2 size={15} /> Aprovar Orçamento
                    </button>
                  )}

                  {isAprovada && (
                    <button
                      type="button"
                      onClick={() => {
                        onConverterEmOs?.(p);
                        exibirToast?.(`Orçamento ${p.numero} convertido em Contrato de Obra na Guimarães Construtora!`);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "7px 16px",
                        borderRadius: 8,
                        border: "none",
                        background: "#0B192C",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <Wrench size={15} color="#E0531A" /> Converter em Obra
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL DE CRIAÇÃO DE ORÇAMENTO (DUPLO MODO: ANALÍTICO OU PARAMÉTRICO CUB) */}
      {modalNovaProposta && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.75)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 960,
              width: "100%",
              maxHeight: "94vh",
              overflowY: "auto",
              padding: "28px 32px",
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
            }}
          >
            {/* CABEÇALHO DO MODAL */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: 16,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <img
                    src="/marcas/guimaraes/logo-oficial-guimaraes.svg"
                    alt="Guimarães"
                    style={{ height: 32, width: "auto" }}
                  />
                  <h3 style={{ margin: 0, fontSize: 19, fontWeight: 900, color: "#0B192C" }}>
                    Novo Orçamento Executivo de Obras
                  </h3>
                </div>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Solidez que constrói. Confiança que realiza. · SINAPI-MT e CUB-MT
                </span>
              </div>

              {/* TABS DE MODO DE CRIAÇÃO */}
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <div style={{ display: "flex", background: "#f1f5f9", padding: 3, borderRadius: 8 }}>
                  <button
                    type="button"
                    onClick={() => setAbaCriacao("analitico")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: abaCriacao === "analitico" ? "#ffffff" : "transparent",
                      color: abaCriacao === "analitico" ? "#E0531A" : "#64748b",
                      boxShadow: abaCriacao === "analitico" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    }}
                  >
                    Orçamento Analítico Detalhado
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbaCriacao("parametrico")}
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      background: abaCriacao === "parametrico" ? "#ffffff" : "transparent",
                      color: abaCriacao === "parametrico" ? "#E0531A" : "#64748b",
                      boxShadow: abaCriacao === "parametrico" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                    }}
                  >
                    Estimativa Rápida CUB-MT
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setModalNovaProposta(false)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: 22,
                    cursor: "pointer",
                    color: "#94a3b8",
                    marginLeft: 10,
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* ABA 1: ESTIMATIVA PARAMÉTRICA CUB-MT */}
            {abaCriacao === "parametrico" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                <div style={{ background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 12, padding: 18 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <Sparkles size={20} color="#E0531A" />
                    <h4 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#9A3412" }}>
                      Gerador de Orçamento por Custo Unitário Básico (CUB/m² Sinduscon-MT)
                    </h4>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, color: "#7C2D12", lineHeight: 1.5 }}>
                    Estime o valor global e decomponha automaticamente em todas as 11 macroetapas da obra informando o
                    padrão da construção e a metragem quadrada total.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}
                    >
                      Padrão Construtivo da Obra
                    </label>
                    <select
                      value={paramPadrao}
                      onChange={(e) => setParamPadrao(e.target.value as any)}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <option value="normal">Residencial Padrão Normal (R1-N) — R$ 2.485/m²</option>
                      <option value="alto">Residencial Alto Padrão (R1-A) — R$ 3.350/m²</option>
                      <option value="economico">Residencial Econômico (R1-B) — R$ 1.920/m²</option>
                      <option value="comercial">Comercial / Galpão (CSL-8) — R$ 2.150/m²</option>
                      <option value="reforma">Reforma Estrutural Geral — R$ 1.450/m²</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}
                    >
                      Área Construída Total (m²)
                    </label>
                    <input
                      type="number"
                      min="10"
                      step="1"
                      value={paramAreaM2}
                      onChange={(e) => setParamAreaM2(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}
                    >
                      BDI Sugerido (%)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      value={paramBdiPct}
                      onChange={(e) => setParamBdiPct(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                </div>

                {/* SIMULAÇÃO DE RESULTADO PARAMÉTRICO */}
                <div style={{ background: "#f8fafc", borderRadius: 12, padding: 18, border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <span style={{ fontSize: 12, color: "#64748b" }}>CUSTO DIRETO ESTIMADO (CUB-MT):</span>
                      <div style={{ fontSize: 22, fontWeight: 900, color: "#0B192C" }}>
                        {reais(paramAreaM2 * TABELA_CUB_MT_2026[paramPadrao].valorM2)}
                      </div>
                    </div>
                    <div>
                      <span style={{ fontSize: 12, color: "#64748b" }}>BDI ({paramBdiPct}%):</span>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#E0531A" }}>
                        + {reais((paramAreaM2 * TABELA_CUB_MT_2026[paramPadrao].valorM2 * paramBdiPct) / 100)}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 12, color: "#64748b" }}>VALOR GLOBAL DO ORÇAMENTO:</span>
                      <div style={{ fontSize: 26, fontWeight: 900, color: "#16a34a" }}>
                        {reais(paramAreaM2 * TABELA_CUB_MT_2026[paramPadrao].valorM2 * (1 + paramBdiPct / 100))}
                      </div>
                      <span style={{ fontSize: 12, color: "#64748b" }}>
                        {reais(TABELA_CUB_MT_2026[paramPadrao].valorM2 * (1 + paramBdiPct / 100))}
                        /m²
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setModalNovaProposta(false)}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleGerarOrcamentoParametrico}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "10px 24px",
                      borderRadius: 8,
                      border: "none",
                      background: "#E0531A",
                      color: "#ffffff",
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(224, 83, 26, 0.35)",
                    }}
                  >
                    <Layers size={16} /> Carregar e Detalhar no Orçamento Analítico
                  </button>
                </div>
              </div>
            )}

            {/* ABA 2: FORMULÁRIO ANALÍTICO DETALHADO */}
            {abaCriacao === "analitico" && (
              <form onSubmit={handleSalvarProposta} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {/* DADOS DO CLIENTE E LOCAL DA OBRA */}
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Nome do Cliente / Empresa Contratante
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ex.: Dra. Beatriz Albuquerque ou Condomínio Royal Park"
                      value={formClienteNome}
                      onChange={(e) => setFormClienteNome(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      CPF ou CNPJ
                    </label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={formClienteDocumento}
                      onChange={(e) => setFormClienteDocumento(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      WhatsApp para Envio
                    </label>
                    <input
                      type="text"
                      placeholder="(65) 99999-0000"
                      value={formClienteTelefone}
                      onChange={(e) => setFormClienteTelefone(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      E-mail do Proponente
                    </label>
                    <input
                      type="email"
                      placeholder="cliente@email.com"
                      value={formClienteEmail}
                      onChange={(e) => setFormClienteEmail(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Padrão de Construção
                    </label>
                    <select
                      value={formPadraoConstrucao}
                      onChange={(e) => setFormPadraoConstrucao(e.target.value as any)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    >
                      <option value="Alto Padrão (R1-A)">Alto Padrão (R1-A)</option>
                      <option value="Normal (R1-N)">Normal (R1-N)</option>
                      <option value="Econômico (R1-B)">Econômico (R1-B)</option>
                      <option value="Comercial / Galpão">Comercial / Galpão</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Endereço da Obra
                    </label>
                    <input
                      type="text"
                      placeholder="Ex.: Av. Tancredo Neves, 1840 - Lote 12"
                      value={formEnderecoObra}
                      onChange={(e) => setFormEnderecoObra(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Bairro / Município
                    </label>
                    <input
                      type="text"
                      value={formBairro}
                      onChange={(e) => setFormBairro(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Área Total (m²)
                    </label>
                    <input
                      type="number"
                      value={formAreaConstruida}
                      onChange={(e) => setFormAreaConstruida(Number(e.target.value))}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                </div>

                {/* ITENS ANALÍTICOS DO ORÇAMENTO COM SELETOR DE MATERIAIS */}
                <div style={{ marginTop: 6 }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <label style={{ fontSize: 13, fontWeight: 900, color: "#0B192C" }}>
                        Composição de Itens por Etapas da Obra
                      </label>
                      <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>
                        Itens vinculados às 11 macroetapas executivas da engenharia.
                      </span>
                    </div>

                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => setModalSeletorMaterial(true)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "1px solid #E0531A",
                          background: "#FFF7ED",
                          color: "#E0531A",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        <Search size={14} /> Selecionar do Catálogo SINAPI-MT
                      </button>

                      <button
                        type="button"
                        onClick={handleAddItemForm}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "none",
                          background: "#0B192C",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        <Plus size={14} /> Adicionar Linha
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {formItens.map((item, idx) => (
                      <div
                        key={item.id}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "180px 2fr 80px 70px 65px 95px 80px 95px 30px",
                          gap: 6,
                          alignItems: "center",
                          background: "#f8fafc",
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <select
                          value={item.etapaId}
                          onChange={(e) => handleUpdateItemForm(idx, "etapaId", e.target.value)}
                          style={{ padding: "6px 4px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11 }}
                        >
                          {ETAPAS_OBRA_PADRAO.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.nome}
                            </option>
                          ))}
                        </select>

                        <input
                          type="text"
                          placeholder="Descrição do material ou serviço"
                          value={item.descricao}
                          onChange={(e) => handleUpdateItemForm(idx, "descricao", e.target.value)}
                          style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                        />

                        <select
                          value={item.tipo}
                          onChange={(e) => handleUpdateItemForm(idx, "tipo", e.target.value)}
                          style={{ padding: "6px 4px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11 }}
                        >
                          <option value="material">Material</option>
                          <option value="mao_de_obra">Mão Obra</option>
                          <option value="equipamento">Equip.</option>
                          <option value="servico">Serviço</option>
                        </select>

                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          placeholder="Qtd"
                          value={item.quantidade}
                          onChange={(e) => handleUpdateItemForm(idx, "quantidade", e.target.value)}
                          style={{ padding: "6px 6px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                        />

                        <select
                          value={item.unidade}
                          onChange={(e) => handleUpdateItemForm(idx, "unidade", e.target.value)}
                          style={{ padding: "6px 4px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11 }}
                        >
                          <option value="UN">UN</option>
                          <option value="M2">M²</option>
                          <option value="M3">M³</option>
                          <option value="M">M</option>
                          <option value="SC">SC</option>
                          <option value="KG">KG</option>
                          <option value="VB">VB</option>
                          <option value="CJ">CJ</option>
                          <option value="RL">RL</option>
                        </select>

                        <input
                          type="number"
                          step="0.01"
                          placeholder="Unit (R$)"
                          value={item.valorUnitario}
                          onChange={(e) => handleUpdateItemForm(idx, "valorUnitario", e.target.value)}
                          style={{ padding: "6px 6px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                        />

                        <input
                          type="number"
                          step="0.01"
                          placeholder="Desc (R$)"
                          value={item.valorDesconto}
                          onChange={(e) => handleUpdateItemForm(idx, "valorDesconto", e.target.value)}
                          style={{ padding: "6px 6px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                        />

                        <strong style={{ fontSize: 12, color: "#0B192C", textAlign: "right" }}>
                          {reais(item.subtotal)}
                        </strong>

                        <button
                          type="button"
                          onClick={() => handleRemoveItemForm(idx)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#ef4444",
                            cursor: "pointer",
                            fontWeight: "bold",
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* PAINEL DE BDI, TRIBUTOS E CURVA ABC */}
                <div
                  style={{ background: "#f8fafc", borderRadius: 12, padding: "16px 20px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <Sliders size={16} color="#E0531A" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#0B192C" }}>
                          BDI Aplicado ({formBdiPct}%)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="15"
                        max="35"
                        step="0.5"
                        value={formBdiPct}
                        onChange={(e) => setFormBdiPct(Number(e.target.value))}
                        style={{ width: "100%", accentColor: "#E0531A" }}
                      />
                      <span style={{ fontSize: 11, color: "#64748b" }}>
                        Fórmula TCU Acórdão 2622: Adm. Central 4.0% + Lucro 7.5% + Tributos 7.15%
                      </span>
                    </div>

                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                        <PieChart size={16} color="#C5A059" />
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#0B192C" }}>Curva ABC de Insumos</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#334155" }}>
                        <strong>Faixa A (80% custo):</strong> {reais(calculoOrcamentoForm.totalFaixaA)}
                        <br />
                        <strong>Faixas B e C (20%):</strong>{" "}
                        {reais(calculoOrcamentoForm.totalFaixaB + calculoOrcamentoForm.totalFaixaC)}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR GLOBAL FECHADO</span>
                      <div style={{ fontSize: 24, fontWeight: 900, color: "#0B192C" }}>
                        {reais(calculoOrcamentoForm.totalGeral)}
                      </div>
                      <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 800 }}>
                        {reais(calculoOrcamentoForm.custoM2)}/m² construído
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Condição de Pagamento
                    </label>
                    <input
                      type="text"
                      value={formCondicaoPagamento}
                      onChange={(e) => setFormCondicaoPagamento(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                    >
                      Prazo de Execução da Obra
                    </label>
                    <input
                      type="text"
                      value={formPrazoEntrega}
                      onChange={(e) => setFormPrazoEntrega(e.target.value)}
                      style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                  <button
                    type="button"
                    onClick={() => setModalNovaProposta(false)}
                    style={{
                      padding: "10px 18px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#475569",
                      cursor: "pointer",
                    }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "10px 24px",
                      borderRadius: 8,
                      border: "none",
                      background: "#E0531A",
                      color: "#ffffff",
                      fontSize: 13,
                      fontWeight: 900,
                      cursor: "pointer",
                      boxShadow: "0 4px 14px rgba(224, 83, 26, 0.35)",
                    }}
                  >
                    Salvar Orçamento Executivo
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL SELETOR DE MATERIAIS DO CATÁLOGO SINAPI-MT */}
      {modalSeletorMaterial && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.8)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 820,
              width: "100%",
              maxHeight: "86vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#0B192C" }}>
                  Catálogo de Materiais & Insumos SINAPI-MT
                </h4>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Selecione materiais homologados com preços de referência de Tangará da Serra e Mato Grosso
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalSeletorMaterial(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
              <div style={{ position: "relative", flex: 1 }}>
                <Search
                  size={16}
                  color="#94a3b8"
                  style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                />
                <input
                  type="text"
                  placeholder="Buscar porcelanato, cimento, aço, tubo, telha..."
                  value={buscaMaterial}
                  onChange={(e) => setBuscaMaterial(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <select
                value={categoriaMaterial}
                onChange={(e) => setCategoriaMaterial(e.target.value)}
                style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="">Todas as Categorias</option>
                {categoriasDoCatalogo.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {materiaisFiltrados.map((mat) => (
                <div
                  key={mat.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div style={{ flex: 1, paddingRight: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#E0531A",
                          color: "#ffffff",
                        }}
                      >
                        {mat.codigo}
                      </span>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{mat.categoria}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0B192C", marginTop: 2 }}>{mat.descricao}</div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      Unidade: <strong>{mat.unidade}</strong> · Marcas: {mat.marcaSugerida || "Homologadas"}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <strong style={{ fontSize: 15, color: "#0B192C" }}>
                      {reais((mat.precoReferenciaCentavos || 0) / 100)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleSelecionarMaterialCatalogo(mat)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "none",
                        background: "#E0531A",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      Inserir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALHE DA PROPOSTA TIMBRADA OFICIAL GUIMARÃES CONSTRUTORA */}
      {propostaDetalhe && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(11, 25, 44, 0.8)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            id="proposta-timbrada-print"
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 820,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "36px 40px",
              boxShadow: "0 25px 60px rgba(0,0,0,0.35)",
            }}
          >
            {/* CABEÇALHO TIMBRADO OFICIAL GUIMARÃES */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #E0531A",
                paddingBottom: 20,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <img
                  src="/marcas/guimaraes/logo-oficial-guimaraes.svg"
                  alt="Guimarães Construtora"
                  style={{ height: 54, width: "auto" }}
                />
                <div>
                  <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#0B192C" }}>GUIMARÃES CONSTRUTORA</h2>
                  <div style={{ fontSize: 12, color: "#E0531A", fontWeight: 700 }}>
                    Solidez que constrói. Confiança que realiza.
                  </div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    Engenharia Civil & Construção · CNPJ: 14.289.412/0001-90 · CREA-MT Nº 2026.1102
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPropostaDetalhe(null)}
                style={{ background: "none", border: "none", fontSize: 24, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            {/* DADOS DA OBRA E CLIENTE */}
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <span
                  style={{
                    padding: "3px 8px",
                    borderRadius: 4,
                    background: "#FFF7ED",
                    color: "#E0531A",
                    fontSize: 11,
                    fontWeight: 900,
                  }}
                >
                  ORÇAMENTO EXECUTIVO OFICIAL
                </span>
                <h3 style={{ margin: "4px 0", fontSize: 19, fontWeight: 900, color: "#0B192C" }}>
                  {propostaDetalhe.numero}
                </h3>
                <span style={{ fontSize: 13, color: "#334155" }}>
                  Cliente: <strong>{propostaDetalhe.clienteNome}</strong> ({propostaDetalhe.clienteDocumento})
                </span>
                <br />
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Local da Obra: {propostaDetalhe.enderecoObra} · {propostaDetalhe.bairro} ({propostaDetalhe.cidadeUf})
                </span>
                <br />
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Área: <strong>{propostaDetalhe.areaConstruidaM2} m²</strong> · Padrão:{" "}
                  <strong>{propostaDetalhe.padraoConstrucao}</strong>
                </span>
              </div>

              <div style={{ textAlign: "right", fontSize: 12, color: "#64748b" }}>
                <span>
                  Emissão: <strong>{propostaDetalhe.dataEmissao}</strong>
                </span>
                <br />
                <span>Validade: {propostaDetalhe.validadeDias} dias</span>
                <br />
                <span>
                  Responsável: <strong>{propostaDetalhe.vendedorNome}</strong>
                </span>
                <br />
                <span style={{ color: "#E0531A", fontWeight: 700 }}>{propostaDetalhe.creaArt}</span>
              </div>
            </div>

            {/* TABELA DE ITENS EXECUTIVOS */}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, marginBottom: 20 }}>
              <thead>
                <tr style={{ background: "#0B192C", color: "#ffffff", textAlign: "left" }}>
                  <th style={{ padding: "10px 12px" }}>Etapa / Discriminação do Serviço ou Material</th>
                  <th style={{ padding: "10px 8px", width: 60 }}>Tipo</th>
                  <th style={{ padding: "10px 8px", width: 60 }}>Qtd</th>
                  <th style={{ padding: "10px 8px", width: 50 }}>Un</th>
                  <th style={{ padding: "10px 10px", width: 100, textAlign: "right" }}>Unitário</th>
                  <th style={{ padding: "10px 12px", width: 110, textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {propostaDetalhe.itens.map((it) => (
                  <tr key={it.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 12px", color: "#1e293b" }}>
                      <strong style={{ color: "#E0531A", fontSize: 11 }}>{it.etapaNome}</strong>
                      <div style={{ fontWeight: 600 }}>{it.descricao}</div>
                    </td>
                    <td style={{ padding: "10px 8px", textTransform: "capitalize", fontSize: 11, color: "#64748b" }}>
                      {it.tipo.replace("_", " ")}
                    </td>
                    <td style={{ padding: "10px 8px" }}>{it.quantidade}</td>
                    <td style={{ padding: "10px 8px" }}>{it.unidade}</td>
                    <td style={{ padding: "10px 10px", textAlign: "right" }}>{reais(it.valorUnitario)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 800, color: "#0B192C" }}>
                      {reais(it.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* TOTAIS E COMPOSIÇÃO DE CUSTOS */}
            <div
              style={{
                background: "#f8fafc",
                borderRadius: 10,
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
                border: "1px solid #e2e8f0",
              }}
            >
              <div>
                <span style={{ fontSize: 12, color: "#64748b" }}>Condição de Pagamento Aprovada:</span>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0B192C" }}>
                  {propostaDetalhe.condicaoPagamento}
                </div>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Prazo de Execução: <strong>{propostaDetalhe.prazoEntrega}</strong> · BDI:{" "}
                  <strong>{propostaDetalhe.bdiPct}%</strong>
                </span>
              </div>

              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 12, color: "#64748b" }}>VALOR GLOBAL CONTRATUAL:</span>
                <div style={{ fontSize: 26, fontWeight: 900, color: "#0B192C" }}>
                  {reais(propostaDetalhe.totalGeral)}
                </div>
                <span style={{ fontSize: 12, color: "#E0531A", fontWeight: 800 }}>
                  {reais(propostaDetalhe.custoPorM2)}/m² construído
                </span>
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.6, marginBottom: 24 }}>
              <strong>Garantias Legais:</strong> {propostaDetalhe.termosGarantia}
              <br />
              <strong>Observações Técnicas:</strong> {propostaDetalhe.observacoes}
            </div>

            {/* ASSINATURAS */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 40,
                marginTop: 30,
                paddingTop: 20,
                borderTop: "1px dashed #cbd5e1",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div style={{ height: 35, borderBottom: "1px solid #94a3b8", marginBottom: 6 }} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#0B192C" }}>GUIMARÃES CONSTRUTORA</span>
                <div style={{ fontSize: 11, color: "#64748b" }}>{propostaDetalhe.engenheiroResponsavel}</div>
              </div>

              <div style={{ textAlign: "center" }}>
                <div style={{ height: 35, borderBottom: "1px solid #94a3b8", marginBottom: 6 }} />
                <span style={{ fontSize: 12, fontWeight: 800, color: "#0B192C" }}>{propostaDetalhe.clienteNome}</span>
                <div style={{ fontSize: 11, color: "#64748b" }}>Contratante / Aceite Homologado</div>
              </div>
            </div>

            {/* BOTÕES DE IMPRESSÃO E WHATSAPP */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 24 }}>
              <button
                type="button"
                onClick={() => {
                  window.print?.();
                  exibirToast?.("Enviando proposta timbrada Guimarães Construtora para impressão / PDF.");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Printer size={16} /> Imprimir / PDF
              </button>

              <button
                type="button"
                onClick={() => handleExportarCsv(propostaDetalhe)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "1px solid #16a34a",
                  background: "#dcfce7",
                  color: "#166534",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Download size={16} /> Exportar Planilha
              </button>

              <button
                type="button"
                onClick={() => handleEnviarWhatsapp(propostaDetalhe)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#22c55e",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <MessageCircle size={16} /> Enviar no WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
