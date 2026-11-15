import {
  Activity,
  AlertTriangle,
  Boxes,
  Building2,
  Camera,
  DollarSign,
  FileCheck,
  Layers,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  ShoppingCart,
  TrendingUp,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { reais } from "../lib/formato";
import PainelBalancaRomaneiosErpKytto from "./PainelBalancaRomaneiosErpKytto";
import PainelCamerasVisionLprErpKytto from "./PainelCamerasVisionLprErpKytto";
import PainelConferencia3WaySupplyChain from "./PainelConferencia3WaySupplyChain";
import PainelCotacoesRfqErpKytto from "./PainelCotacoesRfqErpKytto";
import PainelLaboratorioConcretoErpKytto from "./PainelLaboratorioConcretoErpKytto";
import PainelMdfeTransporteSefaz from "./PainelMdfeTransporteSefaz";
import PainelOficinaManutencaoErpKytto from "./PainelOficinaManutencaoErpKytto";
import PainelPerdasInventarioErpKytto from "./PainelPerdasInventarioErpKytto";
import PainelTorreAntifraudeErpKytto from "./PainelTorreAntifraudeErpKytto";
import PainelUsinaConcretoTracosErpKytto from "./PainelUsinaConcretoTracosErpKytto";

interface PainelComprasEstoqueErpKyttoProps {
  subAbaAtiva?: string;
  onMudarSubAba?: (subAba: string) => void;
  exibirToast?: (msg: string) => void;
}

export interface ItemEstoque {
  id: string;
  codigo: string;
  nome: string;
  categoria: "eletrica" | "hidraulica" | "alvenaria" | "acabamento" | "ferramentas" | "tintas";
  deposito: "central_tga" | "royal_park" | "frotas_resolve";
  depositoNome: string;
  unidade: string;
  saldoFisico: number;
  reservadoObras: number;
  saldoDisponivel: number;
  estoqueMinimo: number;
  custoMedio: number;
  valorTotal: number;
  curvaAbc: "A" | "B" | "C";
  ncm: string;
}

export interface OrdemCompra {
  id: string;
  numero: string;
  fornecedorNome: string;
  fornecedorCnpj: string;
  cidade: string;
  itensQtd: number;
  valorTotal: number;
  condicaoPagamento: string;
  prazoEntrega: string;
  status: "rascunho" | "cotacao" | "aprovada" | "recebida";
  dataEmissao: string;
  centroCustoDestino: string;
}

export interface FichaTecnicaKit {
  id: string;
  codigo: string;
  nome: string;
  tipo: "eletrica" | "hidraulica" | "acabamento" | "pintura";
  descricao: string;
  unidadePadrao: string;
  custoInsumos: number;
  custoMaoObra: number;
  custoTotalKit: number;
  precoSugeridoVenda: number;
  margemBrutaPct: number;
  referenciaSinapiMt: string;
  itensComposicao: {
    itemNome: string;
    quantidade: number;
    unidade: string;
    custoUnit: number;
  }[];
}

const ITENS_ESTOQUE_PADRAO: ItemEstoque[] = [
  {
    id: "est-01",
    codigo: "MAT-ELE-001",
    nome: "Cabo Flexível 2,5mm 750V Cobre Puro Sil (Rolo 100m)",
    categoria: "eletrica",
    deposito: "central_tga",
    depositoNome: "Almoxarifado Central Tangará",
    unidade: "RL",
    saldoFisico: 42,
    reservadoObras: 15,
    saldoDisponivel: 27,
    estoqueMinimo: 20,
    custoMedio: 185.0,
    valorTotal: 7770.0,
    curvaAbc: "A",
    ncm: "85444900",
  },
  {
    id: "est-02",
    codigo: "MAT-HID-002",
    nome: 'Tubo Soldável PVC 25mm 3/4" Marrom Tigre (Barra 6m)',
    categoria: "hidraulica",
    deposito: "central_tga",
    depositoNome: "Almoxarifado Central Tangará",
    unidade: "BR",
    saldoFisico: 180,
    reservadoObras: 60,
    saldoDisponivel: 120,
    estoqueMinimo: 80,
    custoMedio: 24.5,
    valorTotal: 4410.0,
    curvaAbc: "B",
    ncm: "39172300",
  },
  {
    id: "est-03",
    codigo: "MAT-CIV-003",
    nome: "Cimento CP II-Z-32 Votoran / Itaú (Saco 50kg)",
    categoria: "alvenaria",
    deposito: "royal_park",
    depositoNome: "Obra Edifício Royal Park",
    unidade: "SC",
    saldoFisico: 340,
    reservadoObras: 280,
    saldoDisponivel: 60,
    estoqueMinimo: 100,
    custoMedio: 41.9,
    valorTotal: 14246.0,
    curvaAbc: "A",
    ncm: "25232910",
  },
  {
    id: "est-04",
    codigo: "MAT-ACAB-004",
    nome: "Porcelanato Esmaltado 84x84 Retificado Delta Bianco",
    categoria: "acabamento",
    deposito: "royal_park",
    depositoNome: "Obra Edifício Royal Park",
    unidade: "M2",
    saldoFisico: 520,
    reservadoObras: 450,
    saldoDisponivel: 70,
    estoqueMinimo: 150,
    custoMedio: 68.0,
    valorTotal: 35360.0,
    curvaAbc: "A",
    ncm: "69072100",
  },
  {
    id: "est-05",
    codigo: "MAT-TIN-005",
    nome: "Tinta Acrílica Fosca Lavável Suvinil Rende Muito Branco Neve 18L",
    categoria: "tintas",
    deposito: "frotas_resolve",
    depositoNome: "Frotas Volantes Resolve",
    unidade: "LT",
    saldoFisico: 28,
    reservadoObras: 10,
    saldoDisponivel: 18,
    estoqueMinimo: 15,
    custoMedio: 289.0,
    valorTotal: 8092.0,
    curvaAbc: "B",
    ncm: "32091010",
  },
  {
    id: "est-06",
    codigo: "MAT-ELE-006",
    nome: "Disjuntor Bipolar Din 32A Steck Curva C",
    categoria: "eletrica",
    deposito: "frotas_resolve",
    depositoNome: "Frotas Volantes Resolve",
    unidade: "UN",
    saldoFisico: 12,
    reservadoObras: 4,
    saldoDisponivel: 8,
    estoqueMinimo: 25, // ALERTA CRÍTICO
    custoMedio: 38.5,
    valorTotal: 462.0,
    curvaAbc: "C",
    ncm: "85362000",
  },
  {
    id: "est-07",
    codigo: "MAT-HID-007",
    nome: 'Válvula de Descarga Docol Hydra Duo Base 1.1/2"',
    categoria: "hidraulica",
    deposito: "central_tga",
    depositoNome: "Almoxarifado Central Tangará",
    unidade: "UN",
    saldoFisico: 16,
    reservadoObras: 8,
    saldoDisponivel: 8,
    estoqueMinimo: 20, // ALERTA CRÍTICO
    custoMedio: 145.0,
    valorTotal: 2320.0,
    curvaAbc: "B",
    ncm: "84818019",
  },
];

const ORDENS_COMPRA_PADRAO: OrdemCompra[] = [
  {
    id: "oc-2026-089",
    numero: "OC-2026/089",
    fornecedorNome: "Votorantim Cimentos S/A - Filial Nobres MT",
    fornecedorCnpj: "01.637.312/0045-89",
    cidade: "Nobres - MT",
    itensQtd: 600,
    valorTotal: 25140.0,
    condicaoPagamento: "28 / 56 dias (Boleto)",
    prazoEntrega: "18/11/2026",
    status: "aprovada",
    dataEmissao: "14/11/2026",
    centroCustoDestino: "Obra Edifício Royal Park",
  },
  {
    id: "oc-2026-088",
    numero: "OC-2026/088",
    fornecedorNome: "Gerdau Aços Longos - Distribuidor Tangará",
    fornecedorCnpj: "33.611.500/0032-11",
    cidade: "Cuiabá - MT",
    itensQtd: 120,
    valorTotal: 18450.0,
    condicaoPagamento: "30 dias no Pix",
    prazoEntrega: "19/11/2026",
    status: "cotacao",
    dataEmissao: "13/11/2026",
    centroCustoDestino: "Obra Residencial Parecis",
  },
  {
    id: "oc-2026-087",
    numero: "OC-2026/087",
    fornecedorNome: "Sinclair Materiais e Acabamentos MT",
    fornecedorCnpj: "14.228.910/0001-44",
    cidade: "Tangará da Serra - MT",
    itensQtd: 85,
    valorTotal: 8920.0,
    condicaoPagamento: "À Vista com 5% desc.",
    prazoEntrega: "14/11/2026",
    status: "recebida",
    dataEmissao: "11/11/2026",
    centroCustoDestino: "Almoxarifado Central Tangará",
  },
  {
    id: "oc-2026-086",
    numero: "OC-2026/086",
    fornecedorNome: "Telhanorte Distribuição Logística MT",
    fornecedorCnpj: "61.365.284/0019-90",
    cidade: "Várzea Grande - MT",
    itensQtd: 45,
    valorTotal: 4780.0,
    condicaoPagamento: "14 dias",
    prazoEntrega: "21/11/2026",
    status: "rascunho",
    dataEmissao: "14/11/2026",
    centroCustoDestino: "Resolve Manutenções & Frotas",
  },
];

const FICHAS_TECNICAS_PADRAO: FichaTecnicaKit[] = [
  {
    id: "kit-01",
    codigo: "KIT-ELE-PADRAO",
    nome: "Kit Instalação Elétrica Residencial Completa (Padrão 120m²)",
    tipo: "eletrica",
    descricao: "Composição completa de cabos antichama, disjuntores DIN, quadro de distribuição e interruptores.",
    unidadePadrao: "KIT",
    custoInsumos: 2840.0,
    custoMaoObra: 1650.0,
    custoTotalKit: 4490.0,
    precoSugeridoVenda: 6800.0,
    margemBrutaPct: 33.97,
    referenciaSinapiMt: "SINAPI-MT 93653/001",
    itensComposicao: [
      { itemNome: "Cabo Flexível 2,5mm Cobre (Rolo 100m)", quantidade: 3, unidade: "RL", custoUnit: 185.0 },
      { itemNome: "Cabo Flexível 4,0mm Cobre (Rolo 100m)", quantidade: 2, unidade: "RL", custoUnit: 295.0 },
      { itemNome: "Disjuntores DIN Bipolares Steck", quantidade: 6, unidade: "UN", custoUnit: 38.5 },
      { itemNome: "Quadro Distribuição 18 Disjuntores Tigre", quantidade: 1, unidade: "UN", custoUnit: 145.0 },
      { itemNome: "Mão de Obra Eletricista Certificado NR-10", quantidade: 3, unidade: "DIAS", custoUnit: 550.0 },
    ],
  },
  {
    id: "kit-02",
    codigo: "KIT-HID-PREMIUM",
    nome: "Kit Reforma Hidráulica & Banheiro Suíte (Tigre/Docol)",
    tipo: "hidraulica",
    descricao: "Composição para reforma hidráulica total de banheiro com água fria e quente e esgoto acústico.",
    unidadePadrao: "KIT",
    custoInsumos: 1950.0,
    custoMaoObra: 1300.0,
    custoTotalKit: 3250.0,
    precoSugeridoVenda: 5200.0,
    margemBrutaPct: 37.5,
    referenciaSinapiMt: "SINAPI-MT 89356/002",
    itensComposicao: [
      { itemNome: "Tubulação Soldável PVC 25mm Tigre (Barra 6m)", quantidade: 8, unidade: "BR", custoUnit: 24.5 },
      { itemNome: "Válvula de Descarga Docol Hydra Duo Base", quantidade: 1, unidade: "UN", custoUnit: 145.0 },
      { itemNome: 'Kit Registro de Pressão e Gaveta 3/4"', quantidade: 2, unidade: "UN", custoUnit: 89.0 },
      { itemNome: "Joalharia, Conexões e Adesivo PVC Tigre", quantidade: 1, unidade: "CJ", custoUnit: 280.0 },
      { itemNome: "Mão de Obra Encanador Especialista", quantidade: 2, unidade: "DIAS", custoUnit: 650.0 },
    ],
  },
  {
    id: "kit-03",
    codigo: "KIT-PISO-50M2",
    nome: "Kit Instalação de Piso Porcelanato Retificado 50m²",
    tipo: "acabamento",
    descricao: "Fornecimento de porcelanato, argamassa colante AC-III, rejunte epóxi e mão de obra com niveladores.",
    unidadePadrao: "KIT",
    custoInsumos: 4120.0,
    custoMaoObra: 2250.0,
    custoTotalKit: 6370.0,
    precoSugeridoVenda: 9850.0,
    margemBrutaPct: 35.33,
    referenciaSinapiMt: "SINAPI-MT 98689/004",
    itensComposicao: [
      { itemNome: "Porcelanato Retificado 84x84 Delta Bianco", quantidade: 55, unidade: "M2", custoUnit: 68.0 },
      { itemNome: "Argamassa AC-III Alta Flexibilidade 20kg", quantidade: 12, unidade: "SC", custoUnit: 34.0 },
      { itemNome: "Rejunte Epóxi Bicomponente Lavável", quantidade: 4, unidade: "KG", custoUnit: 48.0 },
      { itemNome: "Espaçadores Niveladores Cortag (Pacote)", quantidade: 3, unidade: "PCT", custoUnit: 52.0 },
      { itemNome: "Mão de Obra Azulejista Especialista", quantidade: 3, unidade: "DIAS", custoUnit: 750.0 },
    ],
  },
];

export default function PainelComprasEstoqueErpKytto({
  subAbaAtiva = "almoxarifado",
  onMudarSubAba,
  exibirToast,
}: PainelComprasEstoqueErpKyttoProps) {
  const [subAba, setSubAba] = useState<string>(subAbaAtiva);
  const [itens, setItens] = useState<ItemEstoque[]>(ITENS_ESTOQUE_PADRAO);
  const [ordensCompra, setOrdensCompra] = useState<OrdemCompra[]>(ORDENS_COMPRA_PADRAO);
  const [fichas, setFichas] = useState<FichaTecnicaKit[]>(FICHAS_TECNICAS_PADRAO);

  // Filtros Almoxarifado
  const [buscaEstoque, setBuscaEstoque] = useState("");
  const [filtroDeposito, setFiltroDeposito] = useState<string>("todos");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [filtroAbaixoMinimo, setFiltroAbaixoMinimo] = useState(false);

  // Modal Movimentação
  const [modalMovimento, setModalMovimento] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState<ItemEstoque | null>(null);
  const [tipoMovimento, setTipoMovimento] = useState<"entrada" | "saida" | "transferencia">("entrada");
  const [qtdMovimento, setQtdMovimento] = useState("");
  const [motivoMovimento, setMotivoMovimento] = useState("");

  // Novos Modais
  const [modalNovoItem, setModalNovoItem] = useState(false);
  const [modalNovaOrdemCompra, setModalNovaOrdemCompra] = useState(false);
  const [modalNovaFichaTecnica, setModalNovaFichaTecnica] = useState(false);

  // Form Novo Item
  const [novoItemCodigo, setNovoItemCodigo] = useState("");
  const [novoItemNome, setNovoItemNome] = useState("");
  const [novoItemCategoria, setNovoItemCategoria] = useState<ItemEstoque["categoria"]>("eletrica");
  const [novoItemDeposito, setNovoItemDeposito] = useState<ItemEstoque["deposito"]>("central_tga");
  const [novoItemNcm, _setNovoItemNcm] = useState("");
  const [novoItemUnidade, _setNovoItemUnidade] = useState("UN");
  const [novoItemQtd, setNovoItemQtd] = useState("");
  const [novoItemMin, setNovoItemMin] = useState("");
  const [novoItemPonto, _setNovoItemPonto] = useState("");
  const [novoItemCusto, setNovoItemCusto] = useState("");

  // Form Nova Ordem Compra
  const [novaOcFornecedor, setNovaOcFornecedor] = useState("Votorantim Cimentos MT");
  const [novaOcCnpj, setNovaOcCnpj] = useState("01.838.723/0001-27");
  const [novaOcCidade, setNovaOcCidade] = useState("Cuiabá - MT");
  const [novaOcDestino, setNovaOcDestino] = useState("Almoxarifado Central Tangará");
  const [novaOcCondicao, setNovaOcCondicao] = useState("Boleto 30/60 dias");
  const [novaOcPrazo, _setNovaOcPrazo] = useState("24h (Entrega Expressa TGA)");
  const [novaOcItens, setNovaOcItens] = useState("");
  const [novaOcValor, setNovaOcValor] = useState("");

  // Form Nova Ficha Técnica
  const [novaFichaCodigo, setNovaFichaCodigo] = useState("");
  const [novaFichaNome, setNovaFichaNome] = useState("");
  const [novaFichaSinapi, setNovaFichaSinapi] = useState("");
  const [novaFichaDescricao, _setNovaFichaDescricao] = useState("");
  const [novaFichaMargem, setNovaFichaMargem] = useState("35");
  const [novaFichaPreco, setNovaFichaPreco] = useState("");

  useEffect(() => {
    if (subAbaAtiva) setSubAba(subAbaAtiva);
  }, [subAbaAtiva]);

  const mudarAba = (nova: string) => {
    setSubAba(nova);
    onMudarSubAba?.(nova);
  };

  // Cálculos executivos
  const valorTotalEstoque = useMemo(() => itens.reduce((acc, i) => acc + i.valorTotal, 0), [itens]);
  const itensAbaixoMinimo = useMemo(() => itens.filter((i) => i.saldoDisponivel <= i.estoqueMinimo), [itens]);
  const totalOrdensAbertas = useMemo(
    () => ordensCompra.filter((oc) => oc.status === "aprovada" || oc.status === "cotacao").length,
    [ordensCompra],
  );

  const itensFiltrados = useMemo(() => {
    return itens.filter((i) => {
      if (filtroDeposito !== "todos" && i.deposito !== filtroDeposito) return false;
      if (filtroCategoria !== "todas" && i.categoria !== filtroCategoria) return false;
      if (filtroAbaixoMinimo && i.saldoDisponivel > i.estoqueMinimo) return false;
      if (buscaEstoque) {
        const b = buscaEstoque.toLowerCase();
        return i.nome.toLowerCase().includes(b) || i.codigo.toLowerCase().includes(b) || i.ncm.includes(b);
      }
      return true;
    });
  }, [itens, filtroDeposito, filtroCategoria, filtroAbaixoMinimo, buscaEstoque]);

  // Ações
  const handleExecutarMovimento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemSelecionado) return;
    const qtd = parseFloat(qtdMovimento) || 0;
    if (qtd <= 0) {
      exibirToast?.("Informe uma quantidade válida.");
      return;
    }

    setItens((prev) =>
      prev.map((it) => {
        if (it.id !== itemSelecionado.id) return it;
        const novoSaldo = tipoMovimento === "entrada" ? it.saldoFisico + qtd : Math.max(0, it.saldoFisico - qtd);
        const novoDisponivel = Math.max(0, novoSaldo - it.reservadoObras);
        return {
          ...it,
          saldoFisico: novoSaldo,
          saldoDisponivel: novoDisponivel,
          valorTotal: novoSaldo * it.custoMedio,
        };
      }),
    );

    exibirToast?.(
      `Movimento de ${tipoMovimento.toUpperCase()} de ${qtd} ${itemSelecionado.unidade} registrado com sucesso!`,
    );
    setModalMovimento(false);
    setQtdMovimento("");
    setMotivoMovimento("");
  };

  const handleReceberOrdemCompra = (oc: OrdemCompra) => {
    setOrdensCompra((prev) => prev.map((o) => (o.id === oc.id ? { ...o, status: "recebida" } : o)));
    exibirToast?.(
      `Ordem ${oc.numero} recebida! Estoque atualizado e Contas a Pagar gerado no Razão Único com sucesso.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* NAVEGAÇÃO DE SUB-ABAS */}
      <div
        style={{
          display: "flex",
          gap: 8,
          background: "#ffffff",
          padding: 8,
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          overflowX: "auto",
        }}
      >
        {[
          { id: "almoxarifado", label: "Almoxarifado Central & Estoque", icon: Boxes },
          { id: "conferencia_3way", label: "Conferência Cega 3-Way", icon: FileCheck },
          { id: "mdfe_transporte", label: "MDF-e 58 Logística & Cargas", icon: Truck },
          { id: "compras_fornecedores", label: "Ordens de Compra & Pedidos", icon: ShoppingCart },
          { id: "cotacoes_rfq", label: "Cotações RFQ Fornecedores MT", icon: Truck },
          { id: "perdas_inventario", label: "Perdas & Inventário Cíclico", icon: AlertTriangle },
          { id: "usina_concreto", label: "Usina Concreto CCO & Traços", icon: Building2 },
          { id: "fichas_tecnicas", label: "Fichas Técnicas & Kits SINAPI", icon: Layers },
          { id: "balanca_romaneios", label: "Balança & Silos CCO", icon: Scale },
          { id: "torre_antifraude", label: "Torre Antifraude Toledo", icon: ShieldCheck },
          { id: "laboratorio_concreto", label: "Laboratório CPs NBR 5739", icon: Activity },
          { id: "cameras_vision_lpr", label: "Câmeras CCO & OCR LPR", icon: Camera },
          { id: "oficina_frotas", label: "Oficina & Manutenção Frotas", icon: Wrench },
        ].map((tab) => {
          const Icon = tab.icon;
          const ativo = subAba === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => mudarAba(tab.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                borderRadius: 8,
                border: "none",
                background: ativo ? "#6366f1" : "transparent",
                color: ativo ? "#ffffff" : "#475569",
                fontWeight: ativo ? 700 : 500,
                fontSize: 13,
                cursor: "pointer",
                transition: "all 0.15s ease",
                whiteSpace: "nowrap",
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* ABA 1: ALMOXARIFADO CENTRAL & ESTOQUE */}
      {/* ========================================================================= */}
      {subAba === "almoxarifado" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* CARDS DE KPIS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Valor em Estoque</span>
                <DollarSign size={18} color="#6366f1" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>{reais(valorTotalEstoque)}</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>Custo Médio Ponderado</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Itens Críticos (Abaixo Mínimo)</span>
                <AlertTriangle size={18} color="#dc2626" />
              </div>
              <div
                style={{ fontSize: 24, fontWeight: 800, color: itensAbaixoMinimo.length > 0 ? "#dc2626" : "#16a34a" }}
              >
                {itensAbaixoMinimo.length} itens
              </div>
              <span style={{ fontSize: 12, color: "#64748b" }}>Exigem reposição urgente</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Giro Médio de Estoque</span>
                <TrendingUp size={18} color="#059669" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>18,4 dias</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 600 }}>Alta eficiência operacional</span>
            </div>

            <div
              style={{
                background: "#ffffff",
                padding: "20px",
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>Pedidos de Compra Abertos</span>
                <Truck size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>{totalOrdensAbertas} OCs</div>
              <span style={{ fontSize: 12, color: "#0284c7" }}>Em cotação e aprovação</span>
            </div>
          </div>

          {/* BARRA DE FILTROS E AÇÕES */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 12,
              background: "#ffffff",
              padding: 16,
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", flex: 1 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "#f8fafc",
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  minWidth: 260,
                  flex: 1,
                }}
              >
                <Search size={16} color="#64748b" />
                <input
                  type="text"
                  placeholder="Buscar por descrição, código ou NCM..."
                  value={buscaEstoque}
                  onChange={(e) => setBuscaEstoque(e.target.value)}
                  style={{ border: "none", background: "transparent", outline: "none", width: "100%", fontSize: 13 }}
                />
              </div>

              <select
                value={filtroDeposito}
                onChange={(e) => setFiltroDeposito(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  color: "#334155",
                }}
              >
                <option value="todos">Todos os Depósitos</option>
                <option value="central_tga">Almoxarifado Central Tangará</option>
                <option value="royal_park">Obra Edifício Royal Park</option>
                <option value="frotas_resolve">Frotas Volantes Resolve</option>
              </select>

              <select
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  color: "#334155",
                }}
              >
                <option value="todas">Todas as Categorias</option>
                <option value="eletrica">Elétrica</option>
                <option value="hidraulica">Hidráulica</option>
                <option value="alvenaria">Alvenaria</option>
                <option value="acabamento">Acabamento</option>
                <option value="tintas">Tintas</option>
                <option value="ferramentas">Ferramentas</option>
              </select>

              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: filtroAbaixoMinimo ? "#dc2626" : "#475569",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={filtroAbaixoMinimo}
                  onChange={(e) => setFiltroAbaixoMinimo(e.target.checked)}
                />
                Só Abaixo do Mínimo
              </label>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalNovoItem(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#334155",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <Plus size={16} />
                Novo Item no Estoque
              </button>
              <button
                type="button"
                onClick={() => {
                  setItemSelecionado(itens[0] || null);
                  setModalMovimento(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: "#6366f1",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                <Plus size={16} />
                Lançar Movimento
              </button>
            </div>
          </div>

          {/* TABELA DE ITENS EM ESTOQUE */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Código / Item</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Localização / Depósito</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Curva</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Saldo Físico</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Reservado</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Disponível</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Custo Médio</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Valor Total</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {itensFiltrados.map((it) => {
                  const critico = it.saldoDisponivel <= it.estoqueMinimo;
                  return (
                    <tr
                      key={it.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: critico ? "#fff1f2" : "transparent",
                      }}
                    >
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, color: "#1e293b" }}>{it.nome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          Cód: {it.codigo} · NCM: {it.ncm}
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", color: "#475569" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Building2 size={14} color="#6366f1" />
                          <span>{it.depositoNome}</span>
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <span
                          style={{
                            padding: "2px 8px",
                            borderRadius: 12,
                            fontSize: 11,
                            fontWeight: 800,
                            background: it.curvaAbc === "A" ? "#dcfce7" : it.curvaAbc === "B" ? "#fef3c7" : "#f1f5f9",
                            color: it.curvaAbc === "A" ? "#166534" : it.curvaAbc === "B" ? "#92400e" : "#475569",
                          }}
                        >
                          Curva {it.curvaAbc}
                        </span>
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 600 }}>
                        {it.saldoFisico} {it.unidade}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", color: "#d97706" }}>
                        {it.reservadoObras} {it.unidade}
                      </td>
                      <td
                        style={{
                          padding: "14px 16px",
                          textAlign: "right",
                          fontWeight: 800,
                          color: critico ? "#dc2626" : "#16a34a",
                        }}
                      >
                        {it.saldoDisponivel} {it.unidade}
                        {critico && (
                          <div style={{ fontSize: 10, color: "#dc2626", fontWeight: 700 }}>
                            Abaixo do Mín ({it.estoqueMinimo})
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", color: "#475569" }}>
                        {reais(it.custoMedio)}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(it.valorTotal)}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setItemSelecionado(it);
                            setModalMovimento(true);
                          }}
                          style={{
                            padding: "4px 10px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#475569",
                            cursor: "pointer",
                          }}
                        >
                          Movimentar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 2: COTAÇÕES MT & PEDIDOS DE COMPRA (OCs) */}
      {/* ========================================================================= */}
      {subAba === "compras_fornecedores" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 4px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Gestão de Cotações Regionais & Ordens de Compra (OCs)
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Integração direta com fornecedores de Mato Grosso e lançamento automático em Contas a Pagar no Razão
                Único.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalNovaOrdemCompra(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 8,
                border: "none",
                background: "#6366f1",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Plus size={16} />
              Nova Ordem de Compra
            </button>
          </div>

          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Número / Data</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Fornecedor</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Destino / Centro de Custo</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700 }}>Condição & Entrega</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "right" }}>Valor Total</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>Status</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, textAlign: "center" }}>Ação</th>
                </tr>
              </thead>
              <tbody>
                {ordensCompra.map((oc) => (
                  <tr key={oc.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 800, color: "#6366f1" }}>{oc.numero}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{oc.dataEmissao}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "#1e293b" }}>{oc.fornecedorNome}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        CNPJ: {oc.fornecedorCnpj} · {oc.cidade}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", color: "#475569" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <Building2 size={14} color="#059669" />
                        <span>{oc.centroCustoDestino}</span>
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", color: "#475569" }}>
                      <div>{oc.condicaoPagamento}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>Prazo: {oc.prazoEntrega}</div>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                      {reais(oc.valorTotal)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: 12,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            oc.status === "recebida"
                              ? "#dcfce7"
                              : oc.status === "aprovada"
                                ? "#dbeafe"
                                : oc.status === "cotacao"
                                  ? "#fef3c7"
                                  : "#f1f5f9",
                          color:
                            oc.status === "recebida"
                              ? "#166534"
                              : oc.status === "aprovada"
                                ? "#1e40af"
                                : oc.status === "cotacao"
                                  ? "#92400e"
                                  : "#475569",
                        }}
                      >
                        {oc.status.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      {oc.status === "aprovada" ? (
                        <button
                          type="button"
                          onClick={() => handleReceberOrdemCompra(oc)}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 6,
                            border: "none",
                            background: "#16a34a",
                            color: "#ffffff",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Receber & Gerar CP
                        </button>
                      ) : (
                        <span style={{ fontSize: 12, color: "#94a3b8" }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 3: FICHAS TÉCNICAS & KITS DE SERVIÇO */}
      {/* ========================================================================= */}
      {subAba === "fichas_tecnicas" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: "0 0 6px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                Composição de Fichas Técnicas & Kits Padronizados
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                Estrutura de custo de insumos, mão de obra e margem bruta alinhada com as tabelas de referência
                SINAPI-MT.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModalNovaFichaTecnica(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 16px",
                borderRadius: 8,
                border: "none",
                background: "#6366f1",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              <Plus size={16} />
              Criar Novo Kit / Ficha Técnica
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
            {fichas.map((f) => (
              <div
                key={f.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#6366f1" }}>{f.codigo}</span>
                    <h4 style={{ margin: "2px 0 4px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{f.nome}</h4>
                    <span style={{ fontSize: 11, color: "#059669", fontWeight: 600 }}>Ref: {f.referenciaSinapiMt}</span>
                  </div>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 800,
                      background: "#ecfdf5",
                      color: "#059669",
                    }}
                  >
                    Margem: {f.margemBrutaPct}%
                  </span>
                </div>

                <p style={{ margin: 0, fontSize: 12, color: "#64748b", lineHeight: 1.4 }}>{f.descricao}</p>

                {/* TABELA DE COMPOSIÇÃO DE ITENS */}
                <div style={{ background: "#f8fafc", borderRadius: 8, padding: "10px 12px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                    Itens da Composição ({f.itensComposicao.length} insumos):
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {f.itensComposicao.map((item, _idx) => (
                      <div
                        key={item.itemNome}
                        style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "#334155" }}
                      >
                        <span>
                          • {item.quantidade} {item.unidade} - {item.itemNome}
                        </span>
                        <span style={{ fontWeight: 600 }}>{reais(item.quantidade * item.custoUnit)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TOTAIS DE CUSTO E PREÇO SUGERIDO */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 10,
                    paddingTop: 10,
                    borderTop: "1px solid #f1f5f9",
                  }}
                >
                  <div>
                    <span style={{ fontSize: 11, color: "#64748b" }}>Custo Total Kit:</span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#dc2626" }}>{reais(f.custoTotalKit)}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <span style={{ fontSize: 11, color: "#64748b" }}>Preço Sugerido:</span>
                    <div style={{ fontSize: 15, fontWeight: 800, color: "#16a34a" }}>{reais(f.precoSugeridoVenda)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ABA 4: COTAÇÕES RFQ MULTI-FORNECEDOR MT */}
      {/* ========================================================================= */}
      {subAba === "cotacoes_rfq" && (
        <PainelCotacoesRfqErpKytto
          exibirToast={exibirToast}
          onGerarOrdemCompra={(rfq, forn) => {
            const novaOc: OrdemCompra = {
              id: `oc-rfq-${Date.now()}`,
              numero: `OC-${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`,
              fornecedorNome: forn.fornecedorNome,
              fornecedorCnpj: forn.cnpj,
              cidade: forn.cidade,
              itensQtd: rfq.quantidade,
              valorTotal: forn.valorTotal,
              condicaoPagamento: forn.condicaoPagamento,
              prazoEntrega: `${forn.prazoEntregaDias} dias`,
              status: "aprovada",
              dataEmissao: new Date().toLocaleDateString("pt-BR"),
              centroCustoDestino: rfq.obraDestino,
            };
            setOrdensCompra((prev) => [novaOc, ...prev]);
            exibirToast?.(
              "Ordem de Compra " +
                novaOc.numero +
                " gerada com sucesso a partir da cotação " +
                rfq.numeroRfq +
                "! Provisão lançada em Contas a Pagar do Razão Único.",
            );
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* ABA 5: PERDAS, AVARIAS DE OBRA & INVENTÁRIO CÍCLICO */}
      {/* ========================================================================= */}
      {subAba === "perdas_inventario" && <PainelPerdasInventarioErpKytto exibirToast={exibirToast} />}

      {/* ========================================================================= */}
      {/* ABA 6: CONFERÊNCIA CEGA 3-WAY MATCHING (PO x NF-E x FÍSICO) */}
      {/* ========================================================================= */}
      {subAba === "conferencia_3way" && <PainelConferencia3WaySupplyChain exibirToast={exibirToast} />}

      {/* ========================================================================= */}
      {/* ABA 7: MANIFESTO ELETRÔNICO DE TRANSPORTE (MDF-E 58 SEFAZ-MT) */}
      {/* ========================================================================= */}
      {subAba === "mdfe_transporte" && <PainelMdfeTransporteSefaz exibirToast={exibirToast} />}
      {subAba === "usina_concreto" && <PainelUsinaConcretoTracosErpKytto exibirToast={exibirToast} />}
      {subAba === "balanca_romaneios" && <PainelBalancaRomaneiosErpKytto exibirToast={exibirToast} />}
      {subAba === "torre_antifraude" && <PainelTorreAntifraudeErpKytto exibirToast={exibirToast} />}
      {subAba === "laboratorio_concreto" && <PainelLaboratorioConcretoErpKytto exibirToast={exibirToast} />}
      {subAba === "cameras_vision_lpr" && <PainelCamerasVisionLprErpKytto exibirToast={exibirToast} />}
      {subAba === "oficina_frotas" && <PainelOficinaManutencaoErpKytto exibirToast={exibirToast} />}

      {/* MODAL DE MOVIMENTAÇÃO DE ESTOQUE */}
      {modalMovimento && itemSelecionado && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              padding: 24,
              width: "100%",
              maxWidth: 480,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 12px 0", fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
              Lançamento de Movimento de Estoque
            </h3>
            <p style={{ margin: "0 0 16px 0", fontSize: 13, color: "#64748b" }}>
              Item: <strong>{itemSelecionado.nome}</strong> ({itemSelecionado.codigo})
            </p>

            <form onSubmit={handleExecutarMovimento} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Tipo de Movimento
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {(["entrada", "saida", "transferencia"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTipoMovimento(t)}
                      style={{
                        padding: "8px",
                        borderRadius: 6,
                        border: `1px solid ${tipoMovimento === t ? "#6366f1" : "#cbd5e1"}`,
                        background: tipoMovimento === t ? "#e0e7ff" : "#ffffff",
                        color: tipoMovimento === t ? "#4338ca" : "#475569",
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {t.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Quantidade ({itemSelecionado.unidade})
                </label>
                <input
                  type="number"
                  required
                  placeholder="Ex: 10"
                  value={qtdMovimento}
                  onChange={(e) => setQtdMovimento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Motivo / Ordem de Serviço / Observação
                </label>
                <input
                  type="text"
                  placeholder="Ex: Consumo na Obra Royal Park ou Reposição NF-e 4920"
                  value={motivoMovimento}
                  onChange={(e) => setMotivoMovimento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalMovimento(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "transparent",
                    color: "#475569",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#6366f1",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Confirmar Movimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVO ITEM NO ESTOQUE */}
      {modalNovoItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Cadastrar Novo Item no Almoxarifado
              </h3>
              <button
                type="button"
                onClick={() => setModalNovoItem(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const custo = parseFloat(novoItemCusto) || 0;
                const saldo = parseFloat(novoItemQtd) || 0;
                const min = parseFloat(novoItemMin) || 0;
                const _ponto = parseFloat(novoItemPonto) || min * 1.5;
                if (!novoItemNome || !novoItemCodigo) {
                  exibirToast?.("Preencha código e nome do item.");
                  return;
                }
                const novo: ItemEstoque = {
                  id: `it-${Date.now()}`,
                  codigo: novoItemCodigo.toUpperCase(),
                  nome: novoItemNome,
                  categoria: novoItemCategoria,
                  deposito: novoItemDeposito,
                  depositoNome:
                    novoItemDeposito === "central_tga"
                      ? "Almoxarifado Central Tangará"
                      : novoItemDeposito === "royal_park"
                        ? "Obra Edifício Royal Park"
                        : "Frotas Volantes Resolve",
                  unidade: novoItemUnidade,
                  saldoFisico: saldo,
                  reservadoObras: 0,
                  saldoDisponivel: saldo,
                  estoqueMinimo: min,
                  custoMedio: custo,
                  valorTotal: custo * saldo,
                  ncm: novoItemNcm || "8481.80.99",
                  curvaAbc: custo * saldo > 5000 ? "A" : custo * saldo > 1500 ? "B" : "C",
                };
                setItens([novo, ...itens]);
                setModalNovoItem(false);
                setNovoItemCodigo("");
                setNovoItemNome("");
                setNovoItemQtd("");
                setNovoItemCusto("");
                exibirToast?.(`Item ${novo.codigo} - ${novo.nome} cadastrado com sucesso no estoque!`);
              }}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Código
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="MAT-006"
                    value={novoItemCodigo}
                    onChange={(e) => setNovoItemCodigo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Descrição / Nome do Item
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Cimento CP II-Z-32 Votoran"
                    value={novoItemNome}
                    onChange={(e) => setNovoItemNome(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <select
                    value={novoItemCategoria}
                    onChange={(e) => setNovoItemCategoria(e.target.value as ItemEstoque["categoria"])}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="eletrica">Elétrica</option>
                    <option value="hidraulica">Hidráulica</option>
                    <option value="alvenaria">Alvenaria</option>
                    <option value="acabamento">Acabamento</option>
                    <option value="tintas">Tintas</option>
                    <option value="ferramentas">Ferramentas</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Depósito Inicial
                  </label>
                  <select
                    value={novoItemDeposito}
                    onChange={(e) => setNovoItemDeposito(e.target.value as ItemEstoque["deposito"])}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="central_tga">Almoxarifado Central Tangará</option>
                    <option value="royal_park">Obra Edifício Royal Park</option>
                    <option value="frotas_resolve">Frotas Volantes Resolve</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Qtd Inicial
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="100"
                    value={novoItemQtd}
                    onChange={(e) => setNovoItemQtd(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Estoque Mínimo
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="20"
                    value={novoItemMin}
                    onChange={(e) => setNovoItemMin(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Custo Unit (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="38.50"
                    value={novoItemCusto}
                    onChange={(e) => setNovoItemCusto(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoItem(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "transparent",
                    color: "#475569",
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
                    background: "#6366f1",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVA ORDEM DE COMPRA */}
      {modalNovaOrdemCompra && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              padding: 24,
              width: "100%",
              maxWidth: 560,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Nova Ordem de Compra (OC Supply Chain MT)
              </h3>
              <button
                type="button"
                onClick={() => setModalNovaOrdemCompra(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const valor = parseFloat(novaOcValor) || 0;
                if (valor <= 0 || !novaOcItens) {
                  exibirToast?.("Preencha itens e valor total da ordem de compra.");
                  return;
                }
                const num = `OC-2026-${Math.floor(100 + Math.random() * 900)}`;
                const nova: OrdemCompra = {
                  id: `oc-${Date.now()}`,
                  numero: num,
                  fornecedorNome: novaOcFornecedor,
                  fornecedorCnpj: novaOcCnpj,
                  cidade: novaOcCidade,
                  centroCustoDestino: novaOcDestino,
                  dataEmissao: new Date().toLocaleDateString("pt-BR"),
                  prazoEntrega: novaOcPrazo,
                  condicaoPagamento: novaOcCondicao,
                  valorTotal: valor,
                  status: "aprovada",
                  itensQtd: 1,
                };
                setOrdensCompra([nova, ...ordensCompra]);
                setModalNovaOrdemCompra(false);
                setNovaOcItens("");
                setNovaOcValor("");
                exibirToast?.(`Ordem de Compra ${num} emitida e aprovada! Já disponível para recebimento.`);
              }}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Fornecedor Homologado MT
                </label>
                <select
                  value={novaOcFornecedor}
                  onChange={(e) => {
                    const f = e.target.value;
                    setNovaOcFornecedor(f);
                    if (f.includes("Votorantim")) {
                      setNovaOcCnpj("01.838.723/0001-27");
                      setNovaOcCidade("Cuiabá - MT");
                    } else if (f.includes("Gerdau")) {
                      setNovaOcCnpj("33.611.500/0001-19");
                      setNovaOcCidade("Cuiabá - MT");
                    } else if (f.includes("Amanco")) {
                      setNovaOcCnpj("61.088.336/0001-03");
                      setNovaOcCidade("Rondonópolis - MT");
                    } else {
                      setNovaOcCnpj("11.222.333/0001-44");
                      setNovaOcCidade("Tangará da Serra - MT");
                    }
                  }}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                >
                  <option value="Votorantim Cimentos MT">Votorantim Cimentos MT (Cuiabá / Nobres)</option>
                  <option value="Gerdau Aços Mato Grosso">Gerdau Aços Mato Grosso (Cuiabá)</option>
                  <option value="Amanco Wavin Tubos & Conexões">Amanco Wavin Tubos & Conexões (Rondonópolis)</option>
                  <option value="Suvinil Tintas Distribuidora MT">Suvinil Tintas Distribuidora MT</option>
                  <option value="Tigre Conexões & Registros TGA">Tigre Conexões & Registros TGA</option>
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Destino / Centro de Custo
                  </label>
                  <select
                    value={novaOcDestino}
                    onChange={(e) => setNovaOcDestino(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Almoxarifado Central Tangará">Almoxarifado Central Tangará</option>
                    <option value="Obra Edifício Royal Park">Obra Edifício Royal Park</option>
                    <option value="Residencial Buritis Fase 2">Residencial Buritis Fase 2</option>
                    <option value="Manutenção Frotas Volantes">Manutenção Frotas Volantes</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Condição de Pagamento
                  </label>
                  <select
                    value={novaOcCondicao}
                    onChange={(e) => setNovaOcCondicao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Boleto 30/60 dias">Boleto 30/60 dias</option>
                    <option value="Pix Bacen à Vista (3% desc)">Pix Bacen à Vista (3% desc)</option>
                    <option value="Faturado 15/30/45 dias">Faturado 15/30/45 dias</option>
                    <option value="Cartão BNDES Construção">Cartão BNDES Construção</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Itens da Ordem de Compra
                </label>
                <textarea
                  required
                  rows={2}
                  placeholder="Ex: 200 sacos Cimento CP II-Z-32 (50kg) + 50 barras ferro 10mm"
                  value={novaOcItens}
                  onChange={(e) => setNovaOcItens(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Valor Total Estimado (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="Ex: 8500.00"
                  value={novaOcValor}
                  onChange={(e) => setNovaOcValor(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaOrdemCompra(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "transparent",
                    color: "#475569",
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
                    background: "#6366f1",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Emitir e Aprovar OC
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL NOVA FICHA TÉCNICA */}
      {modalNovaFichaTecnica && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Criar Nova Ficha Técnica / Kit de Serviço
              </h3>
              <button
                type="button"
                onClick={() => setModalNovaFichaTecnica(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const preco = parseFloat(novaFichaPreco) || 0;
                const margem = parseFloat(novaFichaMargem) || 30;
                if (!novaFichaCodigo || !novaFichaNome || preco <= 0) {
                  exibirToast?.("Preencha código, nome e preço sugerido.");
                  return;
                }
                const custo = preco * (1 - margem / 100);
                const nova: FichaTecnicaKit = {
                  id: `ft-${Date.now()}`,
                  codigo: novaFichaCodigo.toUpperCase(),
                  nome: novaFichaNome,
                  tipo: "acabamento",
                  referenciaSinapiMt: novaFichaSinapi || "SINAPI-MT 98500",
                  descricao:
                    novaFichaDescricao || "Composição personalizada de insumos e mão de obra homologada Casa Nova.",
                  unidadePadrao: "UN",
                  custoInsumos: custo * 0.7,
                  custoMaoObra: custo * 0.3,
                  custoTotalKit: custo,
                  precoSugeridoVenda: preco,
                  margemBrutaPct: margem,
                  itensComposicao: [
                    {
                      itemNome: "Insumos principais homologados",
                      quantidade: 1,
                      unidade: "UN",
                      custoUnit: custo * 0.7,
                    },
                    { itemNome: "Mão de obra especializada", quantidade: 1, unidade: "VB", custoUnit: custo * 0.3 },
                  ],
                };
                setFichas([nova, ...fichas]);
                setModalNovaFichaTecnica(false);
                setNovaFichaCodigo("");
                setNovaFichaNome("");
                setNovaFichaPreco("");
                exibirToast?.(`Ficha Técnica ${nova.codigo} cadastrada com sucesso!`);
              }}
              style={{ display: "flex", flexDirection: "column", gap: 12 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Código
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="KIT-003"
                    value={novaFichaCodigo}
                    onChange={(e) => setNovaFichaCodigo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome da Composição
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Instalação Hidráulica Padrão SAMAE"
                    value={novaFichaNome}
                    onChange={(e) => setNovaFichaNome(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Referência SINAPI-MT
                </label>
                <input
                  type="text"
                  placeholder="Ex: SINAPI-MT 94962 / Composição Tangará"
                  value={novaFichaSinapi}
                  onChange={(e) => setNovaFichaSinapi(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Margem Bruta (%)
                  </label>
                  <input
                    type="number"
                    value={novaFichaMargem}
                    onChange={(e) => setNovaFichaMargem(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Preço Sugerido (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="Ex: 1250.00"
                    value={novaFichaPreco}
                    onChange={(e) => setNovaFichaPreco(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaFichaTecnica(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "transparent",
                    color: "#475569",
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
                    background: "#6366f1",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Ficha Técnica
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
