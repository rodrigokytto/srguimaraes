import {
  CheckCircle2,
  Copy,
  DollarSign,
  Eye,
  MessageCircle,
  Percent,
  Plus,
  Printer,
  Search,
  TrendingUp,
  Wrench,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelPropostasOrcamentosErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
  onConverterEmOs?: (proposta: PropostaComercial) => void;
}

export interface ItemProposta {
  id: string;
  descricao: string;
  ncm: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorDesconto: number;
  subtotal: number;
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
  vendedorNome: string;
  dataEmissao: string;
  validadeDias: number;
  condicaoPagamento: string;
  formaPagamento: string;
  prazoEntrega: string;
  tipoFrete: "sem_frete" | "cif_obra" | "fob_almoxarifado";
  valorFrete: number;
  bdiPct: number; // Benefício e Despesas Indiretas (Construção Civil MT)
  subtotalItens: number;
  totalDesconto: number;
  totalGeral: number;
  margemContribuicaoPct: number;
  status: "rascunho" | "enviada" | "aprovada" | "faturada" | "rejeitada";
  observacoes: string;
  termosGarantia: string;
  linkAceitePublico: string;
  itens: ItemProposta[];
}

const PROPOSTAS_PADRAO: PropostaComercial[] = [
  {
    id: "prp-101",
    numero: "PRP-2026/042",
    clienteNome: "Dra. Beatriz Albuquerque",
    clienteDocumento: "412.***.***-89",
    clienteTelefone: "(65) 99981-4422",
    clienteEmail: "beatriz.albuquerque@clinica.med.br",
    enderecoObra: "Ed. Splendore, Apto 1402",
    bairro: "Centro, Tangará da Serra/MT",
    vendedorNome: "Eng. Paulo Roberto",
    dataEmissao: "14/11/2026",
    validadeDias: 15,
    condicaoPagamento: "Entrada 40% + 2x no Boleto Faturado",
    formaPagamento: "Pix Instantâneo + Boleto Sicredi",
    prazoEntrega: "Início imediato (48h após aprovação)",
    tipoFrete: "cif_obra",
    valorFrete: 0.0,
    bdiPct: 22.5,
    subtotalItens: 4850.0,
    totalDesconto: 250.0,
    totalGeral: 4600.0,
    margemContribuicaoPct: 38.5,
    status: "aprovada",
    observacoes:
      "Inclusa recuperação da rede elétrica, balanceamento de fases e instalação de 2 chuveiros turbo blindados com garantia estendida.",
    termosGarantia:
      "Garantia de 90 dias em peças e 12 meses na mão de obra técnica especializada conforme normas ABNT NBR 5410.",
    linkAceitePublico: "https://nossacasa.kytto.com.br/proposta/PRP-2026-042?token=7f9a12b",
    itens: [
      {
        id: "it-1",
        descricao: "Substituição e Modernização de Quadro DIN 18 Circuitos",
        ncm: "85371090",
        quantidade: 1,
        unidade: "CJ",
        valorUnitario: 1850.0,
        valorDesconto: 100.0,
        subtotal: 1750.0,
      },
      {
        id: "it-2",
        descricao: "Chuveiro Elétrico Blindado Eletrônico Lorenzetti Turbo 7500W",
        ncm: "85161000",
        quantidade: 2,
        unidade: "UN",
        valorUnitario: 650.0,
        valorDesconto: 50.0,
        subtotal: 1250.0,
      },
      {
        id: "it-3",
        descricao: "Mão de Obra Técnica Eletricista Credenciado NR-10 (2 dias)",
        ncm: "00000000",
        quantidade: 2,
        unidade: "DIAS",
        valorUnitario: 800.0,
        valorDesconto: 100.0,
        subtotal: 1500.0,
      },
      {
        id: "it-4",
        descricao: "Emissão de Laudo Técnico e ART / TRT Engenharia Elétrica",
        ncm: "00000000",
        quantidade: 1,
        unidade: "UN",
        valorUnitario: 150.0,
        valorDesconto: 0.0,
        subtotal: 150.0,
      },
    ],
  },
  {
    id: "prp-102",
    numero: "PRP-2026/041",
    clienteNome: "Condomínio Edifício Royal Park",
    clienteDocumento: "08.058.100/0001-92",
    clienteTelefone: "(65) 99877-1133",
    clienteEmail: "sindico@royalpark.condo.br",
    enderecoObra: "Av. Tancredo Neves, 1840",
    bairro: "Vila Alta, Tangará da Serra/MT",
    vendedorNome: "Mestre Carlos Santana",
    dataEmissao: "12/11/2026",
    validadeDias: 30,
    condicaoPagamento: "Faturado em 4x (30/60/90/120 dias)",
    formaPagamento: "Boleto Bancário Sicredi Cooperativa",
    prazoEntrega: "30 dias úteis",
    tipoFrete: "cif_obra",
    valorFrete: 0.0,
    bdiPct: 24.0,
    subtotalItens: 48900.0,
    totalDesconto: 1900.0,
    totalGeral: 47000.0,
    margemContribuicaoPct: 32.8,
    status: "enviada",
    observacoes:
      "Recuperação de fachada, impermeabilização de laje com manta asfáltica 4mm e reforma do hall de entrada social.",
    termosGarantia:
      "Garantia legal de 5 anos para obras estruturais e impermeabilizações conforme Art. 618 do Código Civil Brasileiro.",
    linkAceitePublico: "https://nossacasa.kytto.com.br/proposta/PRP-2026-041?token=3a4b91c",
    itens: [
      {
        id: "it-11",
        descricao: "Impermeabilização com Manta Asfáltica Poliéster 4mm (180m²)",
        ncm: "68071000",
        quantidade: 180,
        unidade: "M2",
        valorUnitario: 145.0,
        valorDesconto: 900.0,
        subtotal: 25200.0,
      },
      {
        id: "it-12",
        descricao: "Pintura Externa Emborrachada Elastomérica Suvinil (650m²)",
        ncm: "32091010",
        quantidade: 650,
        unidade: "M2",
        valorUnitario: 35.0,
        valorDesconto: 1000.0,
        subtotal: 21750.0,
      },
      {
        id: "it-13",
        descricao: "Caçambas para Remoção e Descarte Ecológico de Entulho",
        ncm: "00000000",
        quantidade: 4,
        unidade: "UN",
        valorUnitario: 450.0,
        valorDesconto: 0.0,
        subtotal: 1800.0,
      },
    ],
  },
  {
    id: "prp-103",
    numero: "PRP-2026/040",
    clienteNome: "Boutique Floratta Moda",
    clienteDocumento: "19.456.789/0001-30",
    clienteTelefone: "(65) 99654-7788",
    clienteEmail: "contato@florattamoda.com.br",
    enderecoObra: "Shopping Goiabeiras, Loja 214",
    bairro: "Jardim Europa, Tangará da Serra/MT",
    vendedorNome: "Lucas Silveira",
    dataEmissao: "10/11/2026",
    validadeDias: 10,
    condicaoPagamento: "À vista com 5% de desconto Pix",
    formaPagamento: "Pix Instantâneo Bacen",
    prazoEntrega: "7 dias úteis",
    tipoFrete: "sem_frete",
    valorFrete: 0.0,
    bdiPct: 20.0,
    subtotalItens: 6200.0,
    totalDesconto: 310.0,
    totalGeral: 5890.0,
    margemContribuicaoPct: 41.2,
    status: "faturada",
    observacoes:
      "Fechamento de shaft em drywall acústico, iluminação de destaque com perfis LED e pintura acetinada lavável.",
    termosGarantia: "Garantia de 12 meses para drywall e iluminação LED.",
    linkAceitePublico: "https://nossacasa.kytto.com.br/proposta/PRP-2026-040?token=9e2d55f",
    itens: [
      {
        id: "it-21",
        descricao: "Parede em Drywall Placo Acústico com Lã de Rocha (35m²)",
        ncm: "68091100",
        quantidade: 35,
        unidade: "M2",
        valorUnitario: 110.0,
        valorDesconto: 150.0,
        subtotal: 3700.0,
      },
      {
        id: "it-22",
        descricao: "Perfis de Alumínio Embutidos com Fita LED 24V 3000K (18m)",
        ncm: "94054090",
        quantidade: 18,
        unidade: "M",
        valorUnitario: 95.0,
        valorDesconto: 160.0,
        subtotal: 1550.0,
      },
      {
        id: "it-23",
        descricao: "Pintura Acetinada Suvinil Toque de Seda Cor Algodão Egípcio",
        ncm: "32091010",
        quantidade: 35,
        unidade: "M2",
        valorUnitario: 28.0,
        valorDesconto: 0.0,
        subtotal: 980.0,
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

  // Modais
  const [modalNovaProposta, setModalNovaProposta] = useState(false);
  const [propostaDetalhe, setPropostaDetalhe] = useState<PropostaComercial | null>(null);

  // Formulário Nova Proposta
  const [formClienteNome, setFormClienteNome] = useState("");
  const [formClienteDocumento, setFormClienteDocumento] = useState("");
  const [formClienteTelefone, setFormClienteTelefone] = useState("");
  const [formClienteEmail, setFormClienteEmail] = useState("");
  const [formEnderecoObra, setFormEnderecoObra] = useState("");
  const [formBairro, setFormBairro] = useState("");
  const [formVendedorNome, _setFormVendedorNome] = useState("Eng. Paulo Roberto");
  const [formValidadeDias, _setFormValidadeDias] = useState(15);
  const [formCondicaoPagamento, setFormCondicaoPagamento] = useState("À vista com 5% Pix ou 3x s/ juros no Cartão");
  const [formFormaPagamento, _setFormFormaPagamento] = useState("Pix Instantâneo");
  const [formPrazoEntrega, setFormPrazoEntrega] = useState("Em até 5 dias úteis");
  const [formBdiPct, setFormBdiPct] = useState(22.5);
  const [formObservacoes, _setFormObservacoes] = useState("");
  const [formItens, setFormItens] = useState<ItemProposta[]>([
    {
      id: "it-novo-1",
      descricao: "Serviço Geral de Manutenção e Reforma",
      ncm: "00000000",
      quantidade: 1,
      unidade: "UN",
      valorUnitario: 450.0,
      valorDesconto: 0.0,
      subtotal: 450.0,
    },
  ]);

  const propostasFiltradas = useMemo(() => {
    return propostas.filter((p) => {
      if (statusFiltro !== "todos" && p.status !== statusFiltro) return false;
      if (busca) {
        const termo = busca.toLowerCase();
        return (
          p.numero.toLowerCase().includes(termo) ||
          p.clienteNome.toLowerCase().includes(termo) ||
          p.vendedorNome.toLowerCase().includes(termo) ||
          p.bairro.toLowerCase().includes(termo)
        );
      }
      return true;
    });
  }, [propostas, statusFiltro, busca]);

  const totaisKpis = useMemo(() => {
    const totalMes = propostas.reduce((acc, p) => acc + p.totalGeral, 0);
    const aprovadas = propostas.filter((p) => p.status === "aprovada" || p.status === "faturada");
    const totalAprovadas = aprovadas.reduce((acc, p) => acc + p.totalGeral, 0);
    const taxaConversao = propostas.length > 0 ? (aprovadas.length / propostas.length) * 100 : 0;
    const ticketMedio = propostas.length > 0 ? totalMes / propostas.length : 0;
    return { totalMes, totalAprovadas, taxaConversao, ticketMedio, qtd: propostas.length };
  }, [propostas]);

  const handleAddItemForm = () => {
    const novo: ItemProposta = {
      id: `it-${Date.now()}`,
      descricao: "",
      ncm: "00000000",
      quantidade: 1,
      unidade: "UN",
      valorUnitario: 0,
      valorDesconto: 0,
      subtotal: 0,
    };
    setFormItens([...formItens, novo]);
  };

  const handleUpdateItemForm = (index: number, campo: keyof ItemProposta, valor: string | number) => {
    setFormItens((prev) => {
      const atualizados = [...prev];
      const item = { ...atualizados[index]! };
      if (campo === "quantidade" || campo === "valorUnitario" || campo === "valorDesconto") {
        const numVal = Number(valor) || 0;
        // @ts-expect-error dynamic assign
        item[campo] = numVal;
        const sub = Math.max(0, item.quantidade * item.valorUnitario - item.valorDesconto);
        item.subtotal = Number(sub.toFixed(2));
      } else {
        // @ts-expect-error dynamic assign
        item[campo] = valor;
      }
      atualizados[index] = item;
      return atualizados;
    });
  };

  const handleRemoveItemForm = (index: number) => {
    if (formItens.length === 1) return;
    setFormItens(formItens.filter((_, i) => i !== index));
  };

  const handleSalvarProposta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formClienteNome.trim()) {
      exibirToast?.("Informe o nome do cliente.");
      return;
    }
    const subtotal = formItens.reduce((acc, i) => acc + i.subtotal, 0);
    const descontos = formItens.reduce((acc, i) => acc + i.valorDesconto, 0);
    const nova: PropostaComercial = {
      id: `prp-${Date.now()}`,
      numero: `PRP-2026/0${propostas.length + 43}`,
      clienteNome: formClienteNome,
      clienteDocumento: formClienteDocumento || "Não informado",
      clienteTelefone: formClienteTelefone || "(65) 99999-0000",
      clienteEmail: formClienteEmail || "cliente@nossacasa.com.br",
      enderecoObra: formEnderecoObra || "Tangará da Serra / MT",
      bairro: formBairro || "Centro",
      vendedorNome: formVendedorNome,
      dataEmissao: new Date().toLocaleDateString("pt-BR"),
      validadeDias: formValidadeDias,
      condicaoPagamento: formCondicaoPagamento,
      formaPagamento: formFormaPagamento,
      prazoEntrega: formPrazoEntrega,
      tipoFrete: "cif_obra",
      valorFrete: 0,
      bdiPct: formBdiPct,
      subtotalItens: subtotal + descontos,
      totalDesconto: descontos,
      totalGeral: subtotal,
      margemContribuicaoPct: 36.5,
      status: "enviada",
      observacoes: formObservacoes || "Orçamento elaborado conforme vistoria técnica prévia no local.",
      termosGarantia: "Garantia legal de 90 dias em peças e 12 meses para serviços especializados.",
      linkAceitePublico: `https://nossacasa.kytto.com.br/proposta/PRP-2026-0${propostas.length + 43}?token=${Math.random().toString(36).substring(2, 9)}`,
      itens: formItens,
    };
    setPropostas([nova, ...propostas]);
    setModalNovaProposta(false);
    exibirToast?.(`Proposta comercial ${nova.numero} gerada com sucesso para ${nova.clienteNome}!`);
  };

  const handleCopiarLink = (p: PropostaComercial) => {
    navigator.clipboard?.writeText(p.linkAceitePublico);
    exibirToast?.(`Link de aceite público da proposta ${p.numero} copiado para a área de transferência!`);
  };

  const handleEnviarWhatsapp = (p: PropostaComercial) => {
    const texto = `Olá *${p.clienteNome}*, segue o orçamento oficial *${p.numero}* da *Casa Nova / Resolve Casa Nova* no valor de *${reais(p.totalGeral)}*.\n\nVocê pode revisar os itens, condições e aprovar online com 1 clique no link abaixo:\n🔗 ${p.linkAceitePublico}\n\nFicamos à disposição para iniciar a execução da obra!`;
    const foneLimpo = p.clienteTelefone.replace(/\D/g, "");
    const url = `https://wa.me/55${foneLimpo}?text=${encodeURIComponent(texto)}`;
    window.open(url, "_blank");
    exibirToast?.(`Orçamento ${p.numero} preparado para disparo direto no WhatsApp do cliente!`);
  };

  const handleAprovarProposta = (p: PropostaComercial) => {
    setPropostas((prev) => prev.map((item) => (item.id === p.id ? { ...item, status: "aprovada" as const } : item)));
    exibirToast?.(`Proposta ${p.numero} aprovada pelo cliente! Pronta para conversão em Ordem de Serviço.`);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS EXECUTIVOS DE ORÇAMENTOS E VENDAS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL ORÇADO NO MÊS</span>
            <DollarSign size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totaisKpis.totalMes)}</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>{totaisKpis.qtd} propostas comerciais</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>PROPOSTAS APROVADAS</span>
            <CheckCircle2 size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totaisKpis.totalAprovadas)}</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Convertidas em contratos e obras</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TAXA DE CONVERSÃO</span>
            <TrendingUp size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>{totaisKpis.taxaConversao.toFixed(1)}%</div>
          <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 700 }}>Benchmark MT: 65%</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TICKET MÉDIO DE PROPOSTA</span>
            <Percent size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>{reais(totaisKpis.ticketMedio)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>BDI Médio aplicado: 22.5%</span>
        </div>
      </div>

      {/* BARRA DE AÇÕES, BUSCA E FILTRO */}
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
          <div style={{ position: "relative", minWidth: 260, maxWidth: 380, flex: 1 }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              type="text"
              placeholder="Buscar por cliente, número da proposta, engenheiro..."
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
            <option value="faturada">Faturada no Razão Único</option>
            <option value="rejeitada">Rejeitada / Expirada</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setModalNovaProposta(true)}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 18px",
            borderRadius: 8,
            border: "none",
            background: "#0284c7",
            color: "#ffffff",
            fontSize: 13,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)",
          }}
        >
          <Plus size={16} />
          Nova Proposta / Orçamento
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
                ? "#0284c7"
                : p.status === "enviada"
                  ? "#d97706"
                  : p.status === "rascunho"
                    ? "#64748b"
                    : "#ef4444";
          const bgBadge =
            p.status === "aprovada"
              ? "#dcfce7"
              : p.status === "faturada"
                ? "#e0f2fe"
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
                borderRadius: 12,
                border: "1px solid #e2e8f0",
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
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
                    <span style={{ fontSize: 16, fontWeight: 900, color: "#0f172a" }}>{p.numero}</span>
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
                      Emitida em {p.dataEmissao} · Validade {p.validadeDias} dias
                    </span>
                  </div>
                  <h4 style={{ margin: "2px 0 4px", fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
                    {p.clienteNome}
                  </h4>
                  <span style={{ fontSize: 13, color: "#64748b" }}>
                    {p.enderecoObra} · {p.bairro} | Responsável: <strong>{p.vendedorNome}</strong>
                  </span>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700 }}>VALOR TOTAL FECHADO</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(p.totalGeral)}</div>
                  <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>
                    Margem Contribuição: {p.margemContribuicaoPct}% (BDI {p.bdiPct}%)
                  </span>
                </div>
              </div>

              {/* ITENS RESUMIDOS */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: "#475569", textTransform: "uppercase" }}>
                  Composição do Escopo da Proposta ({p.itens.length} itens)
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {p.itens.map((it) => (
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
                        •{" "}
                        <strong>
                          {it.quantidade} {it.unidade}
                        </strong>{" "}
                        — {it.descricao}
                      </span>
                      <strong style={{ color: "#0f172a" }}>{reais(it.subtotal)}</strong>
                    </div>
                  ))}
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
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setPropostaDetalhe(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <Eye size={14} /> Ver Proposta Completa
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopiarLink(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <Copy size={14} /> Link de Aceite
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEnviarWhatsapp(p)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: "#22c55e",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    <MessageCircle size={14} /> Enviar no WhatsApp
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
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        background: "#16a34a",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <CheckCircle2 size={14} /> Homologar Aceite
                    </button>
                  )}

                  {isAprovada && (
                    <button
                      type="button"
                      onClick={() => {
                        onConverterEmOs?.(p);
                        exibirToast?.(
                          `Proposta ${p.numero} convertida em Ordem de Serviço na Resolve Casa Nova e faturada no Razão Único!`,
                        );
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        background: "#0f172a",
                        color: "#ffffff",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      <Wrench size={14} /> Converter em OS & Obra
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL NOVA PROPOSTA COMERCIAL */}
      {modalNovaProposta && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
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
              borderRadius: 14,
              maxWidth: 780,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "24px 28px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Criar Nova Proposta / Orçamento Comercial 360
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Cálculo automático de BDI, itens, margem de contribuição e link de aceite digital.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaProposta(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarProposta} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Nome do Cliente / Empresa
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
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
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
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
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
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Endereço da Obra / Serviço
                  </label>
                  <input
                    type="text"
                    placeholder="Ex.: Av. Brasil, 1200 - Apto 402"
                    value={formEnderecoObra}
                    onChange={(e) => setFormEnderecoObra(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Bairro / Município
                  </label>
                  <input
                    type="text"
                    placeholder="Centro, Tangará da Serra"
                    value={formBairro}
                    onChange={(e) => setFormBairro(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              {/* TABELA DE ITENS DO ORÇAMENTO */}
              <div style={{ marginTop: 6 }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}
                >
                  <label style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>
                    Itens, Materiais & Mão de Obra do Orçamento
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItemForm}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: "none",
                      background: "#e0f2fe",
                      color: "#0284c7",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <Plus size={14} /> Adicionar Item
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {formItens.map((item, idx) => (
                    <div
                      key={item.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "3fr 80px 70px 100px 90px 100px 32px",
                        gap: 8,
                        alignItems: "center",
                        background: "#f8fafc",
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Descrição do serviço ou material"
                        value={item.descricao}
                        onChange={(e) => handleUpdateItemForm(idx, "descricao", e.target.value)}
                        style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                      />
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        placeholder="Qtd"
                        value={item.quantidade}
                        onChange={(e) => handleUpdateItemForm(idx, "quantidade", e.target.value)}
                        style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                      />
                      <select
                        value={item.unidade}
                        onChange={(e) => handleUpdateItemForm(idx, "unidade", e.target.value)}
                        style={{ padding: "6px 4px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 11 }}
                      >
                        <option value="UN">UN</option>
                        <option value="M2">M²</option>
                        <option value="M">M</option>
                        <option value="SC">SC</option>
                        <option value="KG">KG</option>
                        <option value="DIAS">DIAS</option>
                        <option value="CJ">CJ</option>
                      </select>
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Valor Unit (R$)"
                        value={item.valorUnitario}
                        onChange={(e) => handleUpdateItemForm(idx, "valorUnitario", e.target.value)}
                        style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                      />
                      <input
                        type="number"
                        step="0.01"
                        placeholder="Desc (R$)"
                        value={item.valorDesconto}
                        onChange={(e) => handleUpdateItemForm(idx, "valorDesconto", e.target.value)}
                        style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                      />
                      <strong style={{ fontSize: 12, color: "#0f172a", textAlign: "right" }}>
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

              {/* CONDIÇÕES COMERCIAIS E BDI */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginTop: 4 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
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
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Prazo de Execução
                  </label>
                  <input
                    type="text"
                    value={formPrazoEntrega}
                    onChange={(e) => setFormPrazoEntrega(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    BDI Aplicado (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={formBdiPct}
                    onChange={(e) => setFormBdiPct(Number(e.target.value))}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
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
                    padding: "10px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Gerar e Salvar Proposta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DETALHE DA PROPOSTA TIMBRADA */}
      {propostaDetalhe && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(4px)",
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
              borderRadius: 14,
              maxWidth: 720,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "28px 32px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
            }}
          >
            {/* CABEÇALHO TIMBRADO */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "2px solid #0f172a",
                paddingBottom: 16,
                marginBottom: 20,
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "#0f172a" }}>
                  GRUPO CASA NOVA · RESOLVE CASA NOVA
                </h2>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Engenharia, Reformas Prediais e Materiais de Construção · CNPJ: 08.058.100/0001-81
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPropostaDetalhe(null)}
                style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 900, color: "#0284c7" }}>
                  {propostaDetalhe.numero}
                </h3>
                <span style={{ fontSize: 13, color: "#334155" }}>
                  Cliente: <strong>{propostaDetalhe.clienteNome}</strong> ({propostaDetalhe.clienteDocumento})
                </span>
                <br />
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Endereço: {propostaDetalhe.enderecoObra} · {propostaDetalhe.bairro}
                </span>
              </div>
              <div style={{ textAlign: "right", fontSize: 12, color: "#64748b" }}>
                <span>Emissão: {propostaDetalhe.dataEmissao}</span>
                <br />
                <span>Validade: {propostaDetalhe.validadeDias} dias corridos</span>
                <br />
                <span>Responsável: {propostaDetalhe.vendedorNome}</span>
              </div>
            </div>

            {/* TABELA DE ITENS */}
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, marginBottom: 16 }}>
              <thead>
                <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                  <th style={{ padding: "8px 10px" }}>Item / Descrição</th>
                  <th style={{ padding: "8px 10px", width: 60 }}>Qtd</th>
                  <th style={{ padding: "8px 10px", width: 60 }}>Un</th>
                  <th style={{ padding: "8px 10px", width: 90, textAlign: "right" }}>Unitário</th>
                  <th style={{ padding: "8px 10px", width: 100, textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {propostaDetalhe.itens.map((it) => (
                  <tr key={it.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "10px 10px", fontWeight: 600, color: "#1e293b" }}>{it.descricao}</td>
                    <td style={{ padding: "10px 10px" }}>{it.quantidade}</td>
                    <td style={{ padding: "10px 10px" }}>{it.unidade}</td>
                    <td style={{ padding: "10px 10px", textAlign: "right" }}>{reais(it.valorUnitario)}</td>
                    <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 800 }}>{reais(it.subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* TOTAIS E CONDIÇÕES */}
            <div
              style={{
                background: "#f8fafc",
                borderRadius: 8,
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 18,
              }}
            >
              <div>
                <span style={{ fontSize: 12, color: "#64748b" }}>Condição de Pagamento:</span>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                  {propostaDetalhe.condicaoPagamento}
                </div>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Prazo de Execução: {propostaDetalhe.prazoEntrega}
                </span>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: 12, color: "#64748b" }}>VALOR TOTAL LIQUIDADO:</span>
                <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>
                  {reais(propostaDetalhe.totalGeral)}
                </div>
              </div>
            </div>

            <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.5, marginBottom: 20 }}>
              <strong>Termos e Garantias:</strong> {propostaDetalhe.termosGarantia}
              <br />
              <strong>Observações:</strong> {propostaDetalhe.observacoes}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  window.print?.();
                  exibirToast?.("Enviando proposta timbrada para impressão / exportação PDF.");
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
                <Printer size={15} /> Imprimir / PDF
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
                <MessageCircle size={15} /> Enviar no WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
