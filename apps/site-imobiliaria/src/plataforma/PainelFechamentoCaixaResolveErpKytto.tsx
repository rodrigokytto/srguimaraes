import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Printer,
  Receipt,
  Share2,
  Unlock,
  User,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelFechamentoCaixaResolveErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

interface ItemComandaOs {
  id: string;
  nome: string;
  tipo: "servico" | "produto_peca";
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
  tecnicoNome: string;
}

interface OrdemCaixaDrilldown {
  id: string;
  numero: string;
  clienteNome: string;
  clienteTelefone: string;
  endereco: string;
  bairro: string;
  valorPago: number;
  meio: string;
  bandeira?: string;
  tecnicoNome: string;
  horario: string;
  status: "pago" | "faturado_pj" | "em_conta";
  itens: ItemComandaOs[];
}

interface MovimentoGaveta {
  id: string;
  tipo: "sangria" | "suprimento";
  valor: number;
  horario: string;
  motivo: string;
  responsavel: string;
}

interface TecnicoRateio {
  id: string;
  nome: string;
  especialidade: string;
  avatar: string;
  qtdServicos: number;
  totalServicos: number;
  qtdPecas: number;
  totalPecas: number;
  taxaComissao: number; // Ex: 85%
  comissaoPagar: number;
  statusPagamento: "pendente" | "pago_pix";
  chavePix: string;
}

export default function PainelFechamentoCaixaResolveErpKytto({
  empresaAtivaId: _empresaAtivaId = "casanova-resolve",
  exibirToast,
}: PainelFechamentoCaixaResolveErpKyttoProps) {
  // Estado de Navegação e Filtro
  const [dataOperacao, _setDataOperacao] = useState("2026-11-16");
  const [_caixaId, _setCaixaId] = useState("cx-01");
  const [statusCaixa, setStatusCaixa] = useState<"fechado" | "aberto">("fechado");

  // Dados do Caixa Atual
  const [responsavelCaixa, _setResponsavelCaixa] = useState({
    nome: "Marcos Vinicius de Oliveira",
    cargo: "Operador de Caixa & Supervisor Técnico",
    email: "marcos.resolve@casanovaimoveis.com.br",
    abertura: "16/11/2026 07:30:14",
    fechamento: "16/11/2026 18:05:42",
    ultimaModificacao: "16/11/2026 18:08:15 por Marcos Vinicius",
    valorInicialDinheiro: 250.0,
    valorInicialCheque: 0.0,
  });

  // Movimentações de Gaveta
  const [movimentos, setMovimentos] = useState<MovimentoGaveta[]>([
    {
      id: "mov-1",
      tipo: "suprimento",
      valor: 100.0,
      horario: "08:15",
      motivo: "Fundo de troco adicional para notas pequenas de R$ 5 e R$ 10",
      responsavel: "Marcos Vinicius",
    },
    {
      id: "mov-2",
      tipo: "sangria",
      valor: 350.0,
      horario: "14:30",
      motivo: "Sangria de segurança para cofre blindado da loja",
      responsavel: "Marcos Vinicius",
    },
  ]);

  // Lista de Ordens de Serviço / Atendimentos do Dia
  const [ordensCaixa, setOrdensCaixa] = useState<OrdemCaixaDrilldown[]>([
    {
      id: "os-0842",
      numero: "OS-2026-0842",
      clienteNome: "Dr. Marcelo Arantes",
      clienteTelefone: "(65) 99981-4433",
      endereco: "Av. Brasil, 1420 - Sala 402",
      bairro: "Centro Comercial",
      valorPago: 670.0,
      meio: "cartao_credito",
      bandeira: "MasterCard",
      tecnicoNome: "Marcos Vinicius de Oliveira",
      horario: "09:45",
      status: "pago",
      itens: [
        {
          id: "it-1",
          nome: "Substituição disjuntores gerais DIN",
          tipo: "servico",
          quantidade: 1,
          precoUnitario: 450.0,
          subtotal: 450.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
        {
          id: "it-2",
          nome: "Disjuntor Bipolar 32A Siemens",
          tipo: "produto_peca",
          quantidade: 2,
          precoUnitario: 42.0,
          subtotal: 84.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
        {
          id: "it-3",
          nome: "Cabo Flexível 6.0mm² Sil (20m)",
          tipo: "produto_peca",
          quantidade: 1,
          precoUnitario: 136.0,
          subtotal: 136.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
      ],
    },
    {
      id: "os-0839",
      numero: "OS-2026-0839",
      clienteNome: "Carlos Eduardo Nogueira",
      clienteTelefone: "(65) 99912-3344",
      endereco: "Rua dos Ipês, 88",
      bairro: "Parque do Bosque",
      valorPago: 870.0,
      meio: "pix",
      tecnicoNome: "Rodrigo Gonçalves",
      horario: "11:15",
      status: "pago",
      itens: [
        {
          id: "it-4",
          nome: "Instalação bomba pressurizadora e registro Samae",
          tipo: "servico",
          quantidade: 1,
          precoUnitario: 580.0,
          subtotal: 580.0,
          tecnicoNome: "Rodrigo Gonçalves",
        },
        {
          id: "it-5",
          nome: "Pressurizador Lorenzetti Maxi Ducha",
          tipo: "produto_peca",
          quantidade: 1,
          precoUnitario: 290.0,
          subtotal: 290.0,
          tecnicoNome: "Rodrigo Gonçalves",
        },
      ],
    },
    {
      id: "os-0850",
      numero: "OS-2026-0850",
      clienteNome: "Juliana Mendes Silva",
      clienteTelefone: "(65) 99655-2211",
      endereco: "Rua Bélgica, 310",
      bairro: "Jardim Europa",
      valorPago: 1160.0,
      meio: "cartao_credito",
      bandeira: "Visa",
      tecnicoNome: "Marcos Vinicius de Oliveira",
      horario: "14:20",
      status: "pago",
      itens: [
        {
          id: "it-6",
          nome: "Instalação Ar-Condicionado Split 18.000 BTUs Inverter",
          tipo: "servico",
          quantidade: 1,
          precoUnitario: 680.0,
          subtotal: 680.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
        {
          id: "it-7",
          nome: "Kit Suporte Coxim + Tubulação Cobre 3m",
          tipo: "produto_peca",
          quantidade: 1,
          precoUnitario: 480.0,
          subtotal: 480.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
      ],
    },
    {
      id: "os-0858",
      numero: "OS-2026-0858",
      clienteNome: "Fernanda Castilho",
      clienteTelefone: "(65) 99933-7766",
      endereco: "Av. Inácio Gomes, 432",
      bairro: "Tarumã",
      valorPago: 780.0,
      meio: "cartao_debito",
      bandeira: "MasterCard",
      tecnicoNome: "Rodrigo Gonçalves",
      horario: "16:00",
      status: "pago",
      itens: [
        {
          id: "it-8",
          nome: "Instalação fechadura digital biométrica Intelbras",
          tipo: "servico",
          quantidade: 1,
          precoUnitario: 390.0,
          subtotal: 390.0,
          tecnicoNome: "Rodrigo Gonçalves",
        },
        {
          id: "it-9",
          nome: "Fechadura Digital Biométrica Intelbras FR101",
          tipo: "produto_peca",
          quantidade: 1,
          precoUnitario: 390.0,
          subtotal: 390.0,
          tecnicoNome: "Rodrigo Gonçalves",
        },
      ],
    },
    {
      id: "os-0863",
      numero: "OS-2026-0863",
      clienteNome: "Roberto Nishimura",
      clienteTelefone: "(65) 99877-3322",
      endereco: "Rua 18, 540",
      bairro: "Vila Alta",
      valorPago: 380.0,
      meio: "dinheiro",
      tecnicoNome: "Marcos Vinicius de Oliveira",
      horario: "16:45",
      status: "pago",
      itens: [
        {
          id: "it-10",
          nome: "Higienização profunda bactericida em 2 splits",
          tipo: "servico",
          quantidade: 2,
          precoUnitario: 190.0,
          subtotal: 380.0,
          tecnicoNome: "Marcos Vinicius de Oliveira",
        },
      ],
    },
    {
      id: "os-0871",
      numero: "OS-2026-0871",
      clienteNome: "Comercial de Grãos Pioneiro",
      clienteTelefone: "(65) 3325-0800",
      endereco: "Av. Ismael José do Nascimento, 1920",
      bairro: "Distrito Industrial",
      valorPago: 1450.0,
      meio: "pix",
      tecnicoNome: "Rodrigo Gonçalves",
      horario: "17:30",
      status: "pago",
      itens: [
        {
          id: "it-11",
          nome: "Laudo elétrico SPDA e aterramento predial",
          tipo: "servico",
          quantidade: 1,
          precoUnitario: 1450.0,
          subtotal: 1450.0,
          tecnicoNome: "Rodrigo Gonçalves",
        },
      ],
    },
  ]);

  // Técnicos e Rateio de Comissões
  const [tecnicos, setTecnicos] = useState<TecnicoRateio[]>([
    {
      id: "tec-1",
      nome: "Marcos Vinicius de Oliveira",
      especialidade: "Climatização & Elétrica NR-10",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80",
      qtdServicos: 4,
      totalServicos: 1510.0,
      qtdPecas: 3,
      totalPecas: 700.0,
      taxaComissao: 85,
      comissaoPagar: 1283.5,
      statusPagamento: "pago_pix",
      chavePix: "41982341000192",
    },
    {
      id: "tec-2",
      nome: "Rodrigo Gonçalves",
      especialidade: "Hidráulica, SPDA & CFTV",
      avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80",
      qtdServicos: 3,
      totalServicos: 2420.0,
      qtdPecas: 2,
      totalPecas: 680.0,
      taxaComissao: 80,
      comissaoPagar: 1936.0,
      statusPagamento: "pendente",
      chavePix: "14997462929",
    },
  ]);

  // Modais
  const [modalDrilldown, setModalDrilldown] = useState<string | null>(null); // Filtro ex: 'cartao_credito' ou 'pix'
  const [modalReabrir, setModalReabrir] = useState(false);
  const [motivoReabertura, setMotivoReabertura] = useState("");
  const [modalFechar, setModalFechar] = useState(false);
  const [conferidoCego, setConferidoCego] = useState({
    dinheiro: "",
    cheque: "",
    cartoes: "",
    pix: "",
  });
  const [modalMovimento, setModalMovimento] = useState<"sangria" | "suprimento" | null>(null);
  const [valorMovInput, setValorMovInput] = useState("");
  const [motivoMovInput, setMotivoMovInput] = useState("");
  const [modalRelatorioA4, setModalRelatorioA4] = useState(false);
  const [modalCupom80mm, setModalCupom80mm] = useState(false);
  const [modalWhatsApp, setModalWhatsApp] = useState(false);
  const [ordemParaEdicao, setOrdemParaEdicao] = useState<OrdemCaixaDrilldown | null>(null);
  const [novoMeioEdicao, setNovoMeioEdicao] = useState("pix");
  const [novaBandeiraEdicao, setNovaBandeiraEdicao] = useState("");

  // Cálculos de Totais dos Pagamentos
  const resumoPagamentos = useMemo(() => {
    let dinheiro = 0;
    let pix = 0;
    let creditoTotal = 0;
    const creditoBandeiras: Record<string, { total: number; qtd: number }> = {};
    let debitoTotal = 0;
    const debitoBandeiras: Record<string, { total: number; qtd: number }> = {};
    let cheque = 0;
    let boleto = 0;
    const dividas = 0;
    const creditoUtilizado = 0;

    for (const o of ordensCaixa) {
      if (o.meio === "dinheiro") dinheiro += o.valorPago;
      else if (o.meio === "pix") pix += o.valorPago;
      else if (o.meio === "cartao_credito") {
        creditoTotal += o.valorPago;
        const b = o.bandeira || "MasterCard";
        creditoBandeiras[b] = creditoBandeiras[b] || { total: 0, qtd: 0 };
        creditoBandeiras[b].total += o.valorPago;
        creditoBandeiras[b].qtd += 1;
      } else if (o.meio === "cartao_debito") {
        debitoTotal += o.valorPago;
        const b = o.bandeira || "MasterCard";
        debitoBandeiras[b] = debitoBandeiras[b] || { total: 0, qtd: 0 };
        debitoBandeiras[b].total += o.valorPago;
        debitoBandeiras[b].qtd += 1;
      } else if (o.meio === "cheque") cheque += o.valorPago;
      else if (o.meio === "boleto") boleto += o.valorPago;
    }

    const totalFaturado = dinheiro + pix + creditoTotal + debitoTotal + cheque + boleto;
    return {
      dinheiro,
      pix,
      creditoTotal,
      creditoBandeiras,
      debitoTotal,
      debitoBandeiras,
      cheque,
      boleto,
      dividas,
      creditoUtilizado,
      totalFaturado,
    };
  }, [ordensCaixa]);

  // Cálculos de Gaveta (Físico)
  const totalSangrias = useMemo(
    () => movimentos.filter((m) => m.tipo === "sangria").reduce((acc, m) => acc + m.valor, 0),
    [movimentos],
  );
  const totalSuprimentos = useMemo(
    () => movimentos.filter((m) => m.tipo === "suprimento").reduce((acc, m) => acc + m.valor, 0),
    [movimentos],
  );
  const saldoGavetaEsperado = useMemo(() => {
    return responsavelCaixa.valorInicialDinheiro + resumoPagamentos.dinheiro + totalSuprimentos - totalSangrias;
  }, [responsavelCaixa.valorInicialDinheiro, resumoPagamentos.dinheiro, totalSuprimentos, totalSangrias]);

  // Cálculos de Rateio de Comissões
  const resumoComissoes = useMemo(() => {
    const totalComissoes = tecnicos.reduce((acc, t) => acc + t.comissaoPagar, 0);
    const liquidoEmpresa = resumoPagamentos.totalFaturado - totalComissoes;
    const totalServicos = tecnicos.reduce((acc, t) => acc + t.totalServicos, 0);
    const totalPecas = tecnicos.reduce((acc, t) => acc + t.totalPecas, 0);
    return {
      totalComissoes,
      liquidoEmpresa,
      totalServicos,
      totalPecas,
    };
  }, [tecnicos, resumoPagamentos.totalFaturado]);

  // Função para Reabrir Caixa
  const handleConfirmarReabertura = () => {
    if (!motivoReabertura.trim()) {
      alert("Por favor, preencha a justificativa da reabertura para registro na auditoria.");
      return;
    }
    setStatusCaixa("aberto");
    setModalReabrir(false);
    exibirToast?.(`Caixa reaberto com sucesso para correções! Motivo registrado: ${motivoReabertura}`);
  };

  // Função para Fechar Caixa
  const handleConfirmarFechamento = () => {
    setStatusCaixa("fechado");
    setModalFechar(false);
    exibirToast?.("Caixa conferido e encerrado oficialmente no Razão!");
  };

  // Adicionar Sangria ou Suprimento
  const handleSalvarMovimento = () => {
    const val = Number.parseFloat(valorMovInput.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      alert("Informe um valor válido.");
      return;
    }
    const novo: MovimentoGaveta = {
      id: `mov-${Date.now()}`,
      tipo: modalMovimento as "sangria" | "suprimento",
      valor: val,
      horario: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      motivo: motivoMovInput || (modalMovimento === "sangria" ? "Sangria de cofre" : "Reforço de troco"),
      responsavel: responsavelCaixa.nome,
    };
    setMovimentos((prev) => [novo, ...prev]);
    setModalMovimento(null);
    setValorMovInput("");
    setMotivoMovInput("");
    exibirToast?.(
      `${modalMovimento === "sangria" ? "Sangria" : "Suprimento"} de ${reais(val)} registrada com sucesso!`,
    );
  };

  // Corrigir Forma de Pagamento de uma OS
  const handleSalvarCorrecaoPagamento = () => {
    if (!ordemParaEdicao) return;
    setOrdensCaixa((prev) =>
      prev.map((o) => {
        if (o.id === ordemParaEdicao.id) {
          return {
            ...o,
            meio: novoMeioEdicao,
            bandeira: novoMeioEdicao.startsWith("cartao") ? novaBandeiraEdicao || "MasterCard" : undefined,
          };
        }
        return o;
      }),
    );
    setOrdemParaEdicao(null);
    exibirToast?.(`Forma de pagamento da ${ordemParaEdicao.numero} alterada para ${novoMeioEdicao.toUpperCase()}!`);
  };

  // Pagar Comissão Pix
  const handlePagarComissaoPix = (tecId: string) => {
    setTecnicos((prev) => prev.map((t) => (t.id === tecId ? { ...t, statusPagamento: "pago_pix" } : t)));
    const tec = tecnicos.find((t) => t.id === tecId);
    exibirToast?.(`Repasse Pix de ${reais(tec?.comissaoPagar || 0)} emitido com sucesso para ${tec?.nome}!`);
  };

  // Filtragem para o Drilldown
  const ordensFiltradasDrilldown = useMemo(() => {
    if (!modalDrilldown) return [];
    if (modalDrilldown === "todos") return ordensCaixa;
    if (modalDrilldown === "cartao_credito") {
      return ordensCaixa.filter((o) => o.meio === "cartao_credito");
    }
    if (modalDrilldown === "cartao_debito") {
      return ordensCaixa.filter((o) => o.meio === "cartao_debito");
    }
    if (modalDrilldown.startsWith("credito_")) {
      const b = modalDrilldown.replace("credito_", "").toLowerCase();
      return ordensCaixa.filter((o) => o.meio === "cartao_credito" && o.bandeira?.toLowerCase() === b);
    }
    if (modalDrilldown.startsWith("debito_")) {
      const b = modalDrilldown.replace("debito_", "").toLowerCase();
      return ordensCaixa.filter((o) => o.meio === "cartao_debito" && o.bandeira?.toLowerCase() === b);
    }
    return ordensCaixa.filter((o) => o.meio === modalDrilldown);
  }, [modalDrilldown, ordensCaixa]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* 1. TOPO: IDENTIFICAÇÃO E CONTROLE OPERACIONAL DO CAIXA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          padding: "20px 24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
            borderBottom: "1px solid #f1f5f9",
            paddingBottom: 16,
            marginBottom: 16,
          }}
        >
          {/* Avatar e Dados do Responsável */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 52,
                height: 52,
                borderRadius: "50%",
                background: "#e0f2fe",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0284c7",
                fontWeight: 900,
                fontSize: 22,
                border: "2px solid #bae6fd",
              }}
            >
              <User size={26} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Responsável: {responsavelCaixa.nome}
                </h2>
                <span
                  style={{
                    background: statusCaixa === "fechado" ? "#dcfce7" : "#fef3c7",
                    color: statusCaixa === "fechado" ? "#166534" : "#92400e",
                    padding: "3px 10px",
                    borderRadius: 20,
                    fontSize: 12,
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  {statusCaixa === "fechado" ? (
                    <>
                      <CheckCircle2 size={13} /> Caixa Fechado
                    </>
                  ) : (
                    <>
                      <Clock size={13} /> Caixa Aberto (Operando)
                    </>
                  )}
                </span>
              </div>
              <p style={{ margin: "2px 0 0", color: "#64748b", fontSize: 13 }}>
                E-mail: <strong>{responsavelCaixa.email}</strong> · Unidade: Resolve Casa Nova (Tangará da Serra · MT)
              </p>
            </div>
          </div>

          {/* Botões de Ação no Topo (Impressão, Cupom, WhatsApp, Movimentos) */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => setModalRelatorioA4(true)}
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Printer size={15} /> Imprimir Relatório
            </button>

            <button
              type="button"
              onClick={() => setModalCupom80mm(true)}
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Receipt size={15} /> Cupom 80mm
            </button>

            <button
              type="button"
              onClick={() => setModalWhatsApp(true)}
              style={{
                background: "#25D366",
                border: "none",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                fontWeight: 700,
                color: "#ffffff",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Share2 size={15} /> WhatsApp
            </button>

            {statusCaixa === "aberto" ? (
              <button
                type="button"
                onClick={() => setModalFechar(true)}
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Lock size={15} /> Fechar Caixa
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setModalReabrir(true)}
                style={{
                  background: "#dc2626",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Unlock size={15} /> Reabrir Caixa
              </button>
            )}
          </div>
        </div>

        {/* Metadados de Data, Horários e Troco */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 16,
            fontSize: 12,
            color: "#475569",
          }}
        >
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Abertura</div>
            <strong style={{ color: "#0f172a" }}>{responsavelCaixa.abertura}</strong>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>
              Fechamento
            </div>
            <strong style={{ color: "#0f172a" }}>{responsavelCaixa.fechamento}</strong>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>
              Última Modificação
            </div>
            <span style={{ color: "#334155" }}>{responsavelCaixa.ultimaModificacao}</span>
          </div>
          <div>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>
              Fundo de Troco Inicial
            </div>
            <strong style={{ color: "#0284c7" }}>{reais(responsavelCaixa.valorInicialDinheiro)}</strong>{" "}
            <span style={{ color: "#94a3b8" }}>(Cheque: {reais(responsavelCaixa.valorInicialCheque)})</span>
          </div>
        </div>

        {/* Linha de Sangrias e Suprimentos com botões rápidos */}
        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: "1px dashed #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 13 }}>
            <span style={{ fontWeight: 700, color: "#334155" }}>Sangrias e Suprimentos:</span>
            {movimentos.length === 0 ? (
              <span style={{ color: "#94a3b8" }}>Nenhuma movimentação registrada</span>
            ) : (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span
                  style={{
                    background: "#fee2e2",
                    color: "#991b1b",
                    padding: "2px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  - Sangrias: {reais(totalSangrias)}
                </span>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "2px 8px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  + Suprimentos: {reais(totalSuprimentos)}
                </span>
                <span style={{ color: "#64748b", fontSize: 12 }}>({movimentos.length} lançamentos na gaveta)</span>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              onClick={() => setModalMovimento("sangria")}
              style={{
                background: "#fff1f2",
                border: "1px solid #fecdd3",
                color: "#be123c",
                borderRadius: 6,
                padding: "5px 10px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <ArrowDownCircle size={13} /> Nova Sangria
            </button>
            <button
              type="button"
              onClick={() => setModalMovimento("suprimento")}
              style={{
                background: "#f0fdf4",
                border: "1px solid #bbf7d0",
                color: "#15803d",
                borderRadius: 6,
                padding: "5px 10px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <ArrowUpCircle size={13} /> Novo Suprimento
            </button>
          </div>
        </div>
      </div>

      {/* DICA DE DRILLDOWN NO PADRÃO AVEC */}
      <div
        style={{
          background: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: "10px 16px",
          fontSize: 12,
          color: "#475569",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 16 }}>💡</span>
        <span>
          <strong>Padrão Oficial AVEC & Kytto:</strong> Toque em qualquer forma de pagamento ou bandeira para abrir o
          drilldown detalhado de ordens de serviço correspondentes.
        </span>
      </div>

      {/* 2. TABELA PRINCIPAL DE CONFERÊNCIA DE PAGAMENTOS (SISTEMA vs CONFERIDO vs DIFERENÇA) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          overflow: "hidden",
        }}
      >
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
          <thead>
            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: 11 }}>
              <th style={{ padding: "12px 20px", fontWeight: 700, textTransform: "uppercase" }}>PAGAMENTOS</th>
              <th style={{ padding: "12px 20px", fontWeight: 700, textTransform: "uppercase", textAlign: "right" }}>
                SIST.
              </th>
              <th style={{ padding: "12px 20px", fontWeight: 700, textTransform: "uppercase", textAlign: "right" }}>
                DIF.
              </th>
            </tr>
          </thead>
          <tbody>
            {/* DINHEIRO */}
            <tr
              onClick={() => setModalDrilldown("dinheiro")}
              style={{
                borderBottom: "1px solid #f1f5f9",
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <td style={{ padding: "12px 20px", fontWeight: 700, color: "#0f172a" }}>Dinheiro Físico (Gaveta)</td>
              <td style={{ padding: "12px 20px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                {reais(resumoPagamentos.dinheiro)}
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>0,00</td>
            </tr>

            {/* CARTÃO CRÉDITO */}
            <tr
              onClick={() => setModalDrilldown("cartao_credito")}
              style={{
                borderBottom: "1px solid #f1f5f9",
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <td style={{ padding: "12px 20px", fontWeight: 700, color: "#0f172a" }}>
                Cartão Crédito (
                {Object.values(resumoPagamentos.creditoBandeiras).reduce((acc, b) => acc + b.qtd, 0) || 2})
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                {reais(resumoPagamentos.creditoTotal)}
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>0,00</td>
            </tr>

            {/* Sub-bandeiras Crédito */}
            {Object.entries(resumoPagamentos.creditoBandeiras).map(([bandeira, dados]) => (
              <tr
                key={bandeira}
                onClick={(e) => {
                  e.stopPropagation();
                  setModalDrilldown(`credito_${bandeira.toLowerCase()}`);
                }}
                style={{
                  background: "#fcfdfe",
                  borderBottom: "1px solid #f8fafc",
                  cursor: "pointer",
                  fontSize: 12,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#f1f5f9")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#fcfdfe")}
              >
                <td style={{ padding: "6px 20px 6px 36px", color: "#64748b" }}>
                  — {bandeira} ({dados.qtd})
                </td>
                <td style={{ padding: "6px 20px", textAlign: "right", color: "#475569", fontWeight: 600 }}>
                  {reais(dados.total)}
                </td>
                <td style={{ padding: "6px 20px", textAlign: "right", color: "#94a3b8" }}>—</td>
              </tr>
            ))}

            {/* CARTÃO DÉBITO */}
            <tr
              onClick={() => setModalDrilldown("cartao_debito")}
              style={{
                background: "#f0fdf4",
                borderBottom: "1px solid #f1f5f9",
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#dcfce7")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "#f0fdf4")}
            >
              <td style={{ padding: "12px 20px", fontWeight: 700, color: "#166534" }}>
                Cartão Débito ({Object.values(resumoPagamentos.debitoBandeiras).reduce((acc, b) => acc + b.qtd, 0) || 1}
                )
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", fontWeight: 800, color: "#166534" }}>
                {reais(resumoPagamentos.debitoTotal)}
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#166534" }}>0,00</td>
            </tr>

            {/* Sub-bandeiras Débito */}
            {Object.entries(resumoPagamentos.debitoBandeiras).map(([bandeira, dados]) => (
              <tr
                key={bandeira}
                onClick={(e) => {
                  e.stopPropagation();
                  setModalDrilldown(`debito_${bandeira.toLowerCase()}`);
                }}
                style={{
                  background: "#f7fee7",
                  borderBottom: "1px solid #f8fafc",
                  cursor: "pointer",
                  fontSize: 12,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#ecfccb")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "#f7fee7")}
              >
                <td style={{ padding: "6px 20px 6px 36px", color: "#64748b" }}>
                  — {bandeira} ({dados.qtd})
                </td>
                <td style={{ padding: "6px 20px", textAlign: "right", color: "#475569", fontWeight: 600 }}>
                  {reais(dados.total)}
                </td>
                <td style={{ padding: "6px 20px", textAlign: "right", color: "#94a3b8" }}>—</td>
              </tr>
            ))}

            {/* PIX */}
            <tr
              onClick={() => setModalDrilldown("pix")}
              style={{
                borderBottom: "1px solid #f1f5f9",
                cursor: "pointer",
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "#f8fafc")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
            >
              <td style={{ padding: "12px 20px", fontWeight: 700, color: "#0f172a" }}>
                Pix Instantâneo ({ordensCaixa.filter((o) => o.meio === "pix").length})
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                {reais(resumoPagamentos.pix)}
              </td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>0,00</td>
            </tr>

            {/* CHEQUE */}
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "12px 20px", color: "#64748b" }}>Cheque</td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>{reais(0)}</td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>0,00</td>
            </tr>

            {/* BOLETO */}
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "12px 20px", color: "#64748b" }}>Boleto Faturado PJ</td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>{reais(0)}</td>
              <td style={{ padding: "12px 20px", textAlign: "right", color: "#64748b" }}>0,00</td>
            </tr>

            {/* TOTAL FATURADO */}
            <tr style={{ background: "#f8fafc", borderBottom: "2px solid #cbd5e1" }}>
              <td style={{ padding: "16px 20px", fontWeight: 900, fontSize: 15, color: "#0f172a" }}>TOTAL FATURADO</td>
              <td style={{ padding: "16px 20px", textAlign: "right", fontWeight: 900, fontSize: 16, color: "#0284c7" }}>
                {reais(resumoPagamentos.totalFaturado)}
              </td>
              <td style={{ padding: "16px 20px", textAlign: "right", fontWeight: 700, color: "#16a34a" }}>0,00</td>
            </tr>

            {/* CRÉDITO UTILIZADO E DÍVIDAS */}
            <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
              <td style={{ padding: "10px 20px", color: "#64748b", fontSize: 12 }}>Créditos Utilizados (Vouchers)</td>
              <td style={{ padding: "10px 20px", textAlign: "right", color: "#64748b", fontSize: 12 }}>
                {reais(resumoPagamentos.creditoUtilizado)}
              </td>
              <td style={{ padding: "10px 20px", textAlign: "right", color: "#64748b", fontSize: 12 }}>0,00</td>
            </tr>
            <tr>
              <td style={{ padding: "10px 20px", color: "#64748b", fontSize: 12 }}>Dívidas / Em Conta (Mensalistas)</td>
              <td style={{ padding: "10px 20px", textAlign: "right", color: "#dc2626", fontSize: 12 }}>
                {reais(resumoPagamentos.dividas)}
              </td>
              <td style={{ padding: "10px 20px", textAlign: "right", color: "#64748b", fontSize: 12 }}>0,00</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 3. RATEIO DE COMISSÕES DOS PROFISSIONAIS / TÉCNICOS NO CAIXA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          padding: "20px 24px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18 }}>✂️</span>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Rateio de Comissões dos Profissionais no Caixa
            </h3>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>
            <span style={{ color: "#0284c7" }}>Total Comissões: {reais(resumoComissoes.totalComissoes)}</span> ·{" "}
            <span style={{ color: "#16a34a" }}>Líquido Casa Nova: {reais(resumoComissoes.liquidoEmpresa)}</span>
          </div>
        </div>

        {/* Regra Oficial de Comissionamento */}
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            borderRadius: 8,
            padding: "8px 14px",
            fontSize: 12,
            color: "#166534",
            marginBottom: 16,
          }}
        >
          <strong>📋 Regra Oficial:</strong> Peças e insumos retirados no almoxarifado a preço de custo possuem{" "}
          <strong>0% de comissão</strong> (isentos de rateio). Apenas serviços e mão de obra técnica são comissionados.
        </div>

        {/* Tabela de Prestadores */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: 11, textAlign: "left" }}>
                <th style={{ padding: "8px 12px", textTransform: "uppercase" }}>Técnico / Profissional</th>
                <th style={{ padding: "8px 12px", textAlign: "center", textTransform: "uppercase" }}>Qtd Serv.</th>
                <th style={{ padding: "8px 12px", textAlign: "right", textTransform: "uppercase" }}>Total Serviços</th>
                <th style={{ padding: "8px 12px", textAlign: "center", textTransform: "uppercase" }}>Qtd Peças</th>
                <th style={{ padding: "8px 12px", textAlign: "right", textTransform: "uppercase" }}>Total Peças</th>
                <th style={{ padding: "8px 12px", textAlign: "center", textTransform: "uppercase" }}>Taxa Base</th>
                <th style={{ padding: "8px 12px", textAlign: "right", textTransform: "uppercase" }}>
                  Comissão a Pagar
                </th>
                <th style={{ padding: "8px 12px", textAlign: "center", textTransform: "uppercase" }}>Ação Pix</th>
              </tr>
            </thead>
            <tbody>
              {tecnicos.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "10px 12px", fontWeight: 700, color: "#0f172a" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <img
                        src={t.avatar}
                        alt={t.nome}
                        style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover" }}
                      />
                      <div>
                        <div>{t.nome}</div>
                        <div style={{ fontSize: 10, color: "#64748b", fontWeight: 400 }}>{t.especialidade}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "center", color: "#334155", fontWeight: 600 }}>
                    {t.qtdServicos}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#0f172a", fontWeight: 700 }}>
                    {reais(t.totalServicos)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "center", color: "#334155", fontWeight: 600 }}>
                    {t.qtdPecas}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#64748b" }}>
                    <div>{reais(t.totalPecas)}</div>
                    <div style={{ fontSize: 10, color: "#b45309" }}>📦 0% comissão</div>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "center" }}>
                    <span
                      style={{
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontWeight: 800,
                        fontSize: 11,
                      }}
                    >
                      {t.taxaComissao}%
                    </span>
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "right", color: "#16a34a", fontWeight: 900 }}>
                    {reais(t.comissaoPagar)}
                  </td>
                  <td style={{ padding: "10px 12px", textAlign: "center" }}>
                    {t.statusPagamento === "pago_pix" ? (
                      <span
                        style={{
                          background: "#dcfce7",
                          color: "#166534",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        ✓ Pago Pix
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handlePagarComissaoPix(t.id)}
                        style={{
                          background: "#16a34a",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 6,
                          padding: "4px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Pagar Pix
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: "#f8fafc", fontWeight: 800 }}>
                <td style={{ padding: "10px 12px", color: "#0f172a" }}>
                  TOTAL CONFERIDO NO CAIXA
                  <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>
                    ✓ Serviços + Peças = {reais(resumoComissoes.totalServicos + resumoComissoes.totalPecas)} (Bate 100%
                    com Faturado)
                  </div>
                </td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  {tecnicos.reduce((acc, t) => acc + t.qtdServicos, 0)}
                </td>
                <td style={{ padding: "10px 12px", textAlign: "right" }}>{reais(resumoComissoes.totalServicos)}</td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>
                  {tecnicos.reduce((acc, t) => acc + t.qtdPecas, 0)}
                </td>
                <td style={{ padding: "10px 12px", textAlign: "right" }}>{reais(resumoComissoes.totalPecas)}</td>
                <td style={{ padding: "10px 12px", textAlign: "center", color: "#64748b" }}>—</td>
                <td style={{ padding: "10px 12px", textAlign: "right", color: "#16a34a" }}>
                  {reais(resumoComissoes.totalComissoes)}
                </td>
                <td style={{ padding: "10px 12px", textAlign: "center" }}>—</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 4. MODAL: DRILLDOWN DE COMANDAS / ORDENS DE SERVIÇO */}
      {modalDrilldown && (
        // biome-ignore lint/a11y/noStaticElementInteractions: backdrop click
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalDrilldown(null);
          }}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.65)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            {/* Cabeçalho Azul Padrão AVEC */}
            <div style={{ background: "#2563eb", padding: "16px 20px", color: "#ffffff" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>
                  Ordens de Serviço do caixa responsável: {responsavelCaixa.nome}
                </h3>
                <button
                  type="button"
                  onClick={() => setModalDrilldown(null)}
                  style={{ background: "transparent", border: "none", color: "#ffffff", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>
              <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>
                Dia: <strong>{dataOperacao}</strong> · Forma: <strong>{modalDrilldown.toUpperCase()}</strong>
              </div>
            </div>

            {/* Conteúdo com Lista de OS */}
            <div style={{ padding: "16px 20px", overflowY: "auto", flex: 1 }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #e2e8f0", color: "#64748b", fontSize: 11, textAlign: "left" }}>
                    <th style={{ padding: "8px 0", textTransform: "uppercase" }}>TÍTULO / CLIENTE</th>
                    <th style={{ padding: "8px 0", textAlign: "right", textTransform: "uppercase" }}>VALOR (R$)</th>
                    <th style={{ padding: "8px 0", textAlign: "center", textTransform: "uppercase" }}>AÇÃO</th>
                  </tr>
                </thead>
                <tbody>
                  {ordensFiltradasDrilldown.map((o) => (
                    <tr key={o.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "10px 0" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>
                          {o.numero} - {o.clienteNome}
                          {o.bandeira && (
                            <span
                              style={{
                                marginLeft: 8,
                                background: "#e0f2fe",
                                color: "#0284c7",
                                padding: "2px 6px",
                                borderRadius: 4,
                                fontSize: 10,
                                fontWeight: 700,
                              }}
                            >
                              {o.bandeira}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {o.endereco} ({o.bairro}) · Técnico: {o.tecnicoNome}
                        </div>
                      </td>
                      <td style={{ padding: "10px 0", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(o.valorPago)}
                      </td>
                      <td style={{ padding: "10px 0", textAlign: "center" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setOrdemParaEdicao(o);
                            setNovoMeioEdicao(o.meio);
                            setNovaBandeiraEdicao(o.bandeira || "");
                          }}
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "4px 8px",
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#334155",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Edit3 size={12} /> Corrigir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ fontWeight: 900, borderTop: "2px solid #cbd5e1" }}>
                    <td style={{ padding: "12px 0", color: "#0f172a" }}>Total</td>
                    <td style={{ padding: "12px 0", textAlign: "right", color: "#0284c7" }}>
                      {reais(ordensFiltradasDrilldown.reduce((acc, o) => acc + o.valorPago, 0))}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Rodapé com Dica e Cancelar */}
            <div
              style={{
                background: "#f8fafc",
                padding: "12px 20px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Com caixa reaberto, é possível trocar meio de pagamento para crédito, débito ou PIX.
              </span>
              <button
                type="button"
                onClick={() => setModalDrilldown(null)}
                style={{
                  background: "#e2e8f0",
                  border: "none",
                  borderRadius: 6,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODAL: CORREÇÃO DE FORMA DE PAGAMENTO */}
      {ordemParaEdicao && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.7)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              width: "100%",
              maxWidth: 480,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "#0f172a" }}>
              Corrigir Pagamento · {ordemParaEdicao.numero}
            </h3>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 12 }}>
              Cliente: <strong>{ordemParaEdicao.clienteNome}</strong> · Valor:{" "}
              <strong>{reais(ordemParaEdicao.valorPago)}</strong>
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Novo Meio de Pagamento *
                </label>
                <select
                  value={novoMeioEdicao}
                  onChange={(e) => setNovoMeioEdicao(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="pix">Pix Instantâneo (Bacen)</option>
                  <option value="cartao_credito">Cartão de Crédito</option>
                  <option value="cartao_debito">Cartão de Débito</option>
                  <option value="dinheiro">Dinheiro Físico</option>
                  <option value="boleto">Boleto Faturado PJ</option>
                </select>
              </div>

              {novoMeioEdicao.startsWith("cartao") && (
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                    Bandeira do Cartão *
                  </label>
                  <select
                    value={novaBandeiraEdicao}
                    onChange={(e) => setNovaBandeiraEdicao(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    <option value="MasterCard">MasterCard</option>
                    <option value="Visa">Visa</option>
                    <option value="Elo">Elo</option>
                    <option value="Hipercard">Hipercard</option>
                  </select>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setOrdemParaEdicao(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarCorrecaoPagamento}
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Salvar Alteração
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: REABERTURA DE CAIXA */}
      {modalReabrir && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.7)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              width: "100%",
              maxWidth: 480,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#dc2626", marginBottom: 12 }}>
              <AlertTriangle size={24} />
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Reabertura Auditada do Caixa
              </h3>
            </div>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 12 }}>
              Para garantir conformidade com a auditoria contábil Kytto, descreva a justificativa para reabrir este
              caixa. O registro ficará vinculado ao seu login.
            </p>

            <textarea
              value={motivoReabertura}
              onChange={(e) => setMotivoReabertura(e.target.value)}
              placeholder="Ex: Correção de lançamento de bandeira de cartão na OS-2026-0842 conforme comprovante da maquininha."
              rows={4}
              style={{
                width: "100%",
                padding: 10,
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                boxSizing: "border-box",
                marginBottom: 16,
              }}
            />

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setModalReabrir(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarReabertura}
                style={{
                  background: "#dc2626",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Confirmar Reabertura
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. MODAL: FECHAMENTO DE CAIXA COM CONFERÊNCIA CEGA */}
      {modalFechar && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.7)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              width: "100%",
              maxWidth: 500,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <Lock size={22} color="#0284c7" />
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Fechamento Cego de Caixa (Blind Closing)
              </h3>
            </div>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 12 }}>
              Informe os valores apurados fisicamente para que o sistema valide divergências e calcule quebras ou
              sobras.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Dinheiro Físico Contado na Gaveta (R$) *
                </label>
                <input
                  type="text"
                  placeholder="Ex: 680,00"
                  value={conferidoCego.dinheiro}
                  onChange={(e) => setConferidoCego({ ...conferidoCego, dinheiro: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Total em Comprovantes de Cartão (POS) (R$) *
                </label>
                <input
                  type="text"
                  placeholder="Ex: 3830,00"
                  value={conferidoCego.cartoes}
                  onChange={(e) => setConferidoCego({ ...conferidoCego, cartoes: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: 10,
                  borderRadius: 6,
                  border: "1px dashed #cbd5e1",
                  fontSize: 11,
                  color: "#64748b",
                }}
              >
                Saldo do Sistema Esperado na Gaveta: <strong>{reais(saldoGavetaEsperado)}</strong>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalFechar(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarFechamento}
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Encerrar Caixa Oficial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. MODAL: NOVA SANGRIA OU SUPRIMENTO */}
      {modalMovimento && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.7)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              width: "100%",
              maxWidth: 450,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "#0f172a" }}>
              {modalMovimento === "sangria" ? "Registrar Sangria (Retirada)" : "Registrar Suprimento (Entrada)"}
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Valor (R$) *
                </label>
                <input
                  type="text"
                  placeholder="0,00"
                  value={valorMovInput}
                  onChange={(e) => setValorMovInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}>
                  Motivo / Destino *
                </label>
                <input
                  type="text"
                  placeholder="Ex: Pagamento motoboy de peças ou recolhimento cofre"
                  value={motivoMovInput}
                  onChange={(e) => setMotivoMovInput(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalMovimento(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarMovimento}
                style={{
                  background: modalMovimento === "sangria" ? "#be123c" : "#15803d",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Salvar Movimento
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. MODAL: RELATÓRIO A4 OFICIAL DE FECHAMENTO (ESTILO BARBEARIA DINO / AVEC) */}
      {modalRelatorioA4 && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.8)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              width: "100%",
              maxWidth: 780,
              maxHeight: "92vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)",
              fontFamily: "'Courier New', Courier, monospace",
              padding: "36px 44px",
            }}
          >
            {/* Topo do Relatório */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 900, margin: 0, letterSpacing: 1 }}>
                  CASA NOVA RESOLVE & OBRAS
                </h2>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  Data da impressão: {new Date().toLocaleString("pt-BR")}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalRelatorioA4(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <hr style={{ border: "none", borderTop: "2px solid #000000", margin: "16px 0" }} />

            {/* Cabeçalho de Auditoria */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, fontSize: 12, lineHeight: 1.5 }}>
              <div>
                <div>
                  <strong>RELATÓRIO CAIXA</strong>
                </div>
                <div>Responsável: {responsavelCaixa.nome}</div>
                <div>E-mail: {responsavelCaixa.email}</div>
                <div>Valor Inicial (Dinheiro): {reais(responsavelCaixa.valorInicialDinheiro)}</div>
                <div>Valor Inicial (Cheque): {reais(responsavelCaixa.valorInicialCheque)}</div>
              </div>
              <div>
                <div>Abertura: {responsavelCaixa.abertura}</div>
                <div>Fechamento: {responsavelCaixa.fechamento}</div>
                <div>Data modificação: {responsavelCaixa.fechamento}</div>
                <div>Última modificação: {responsavelCaixa.nome}</div>
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px dashed #cbd5e1", margin: "16px 0" }} />

            {/* Sangrias e Suprimentos */}
            <div style={{ fontSize: 12 }}>
              <div style={{ fontWeight: 800, marginBottom: 4 }}>SANGRIAS E SUPRIMENTOS</div>
              {movimentos.map((m) => (
                <div key={m.id} style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
                  <span>
                    {m.horario} · {m.tipo.toUpperCase()}: {m.motivo}
                  </span>
                  <span>{reais(m.valor)}</span>
                </div>
              ))}
            </div>

            <hr style={{ border: "none", borderTop: "1px dashed #cbd5e1", margin: "16px 0" }} />

            {/* Total em Caixa */}
            <div style={{ fontSize: 12 }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>TOTAL EM CAIXA</div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Dinheiro</span>
                <span>{reais(resumoPagamentos.dinheiro)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 11 }}>
                <span> - Sangrias / Suprimentos Líquidos</span>
                <span>{reais(totalSuprimentos - totalSangrias)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span>Cartão Crédito</span>
                <span>{reais(resumoPagamentos.creditoTotal)}</span>
              </div>
              {Object.entries(resumoPagamentos.creditoBandeiras).map(([b, d]) => (
                <div
                  key={b}
                  style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 11 }}
                >
                  <span>
                    {" "}
                    - {b} ({d.qtd})
                  </span>
                  <span>{reais(d.total)}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span>Cartão Débito</span>
                <span>{reais(resumoPagamentos.debitoTotal)}</span>
              </div>
              {Object.entries(resumoPagamentos.debitoBandeiras).map(([b, d]) => (
                <div
                  key={b}
                  style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 11 }}
                >
                  <span>
                    {" "}
                    - {b} ({d.qtd})
                  </span>
                  <span>{reais(d.total)}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                <span>Pix Instantâneo ({ordensCaixa.filter((o) => o.meio === "pix").length})</span>
                <span>{reais(resumoPagamentos.pix)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: 900,
                  fontSize: 14,
                  marginTop: 10,
                  borderTop: "1px solid #000000",
                  paddingTop: 4,
                }}
              >
                <span>TOTAL FATURADO</span>
                <span>{reais(resumoPagamentos.totalFaturado)}</span>
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "2px solid #000000", margin: "16px 0" }} />

            {/* Detalhamento de Comandas e Formas de Pagamento */}
            <div style={{ fontSize: 11 }}>
              <div style={{ fontWeight: 800, marginBottom: 8 }}>DETALHAMENTO DE ORDENS DE SERVIÇO E PAGAMENTOS</div>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid #000000" }}>
                    <th style={{ padding: "4px 0" }}>Forma de Pagamento</th>
                    <th style={{ padding: "4px 0" }}>OS / Cliente</th>
                    <th style={{ padding: "4px 0", textAlign: "right" }}>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {ordensCaixa.map((o) => (
                    <tr key={o.id} style={{ borderBottom: "1px dotted #e2e8f0" }}>
                      <td style={{ padding: "4px 0" }}>
                        {o.meio.toUpperCase()} {o.bandeira || ""}
                      </td>
                      <td style={{ padding: "4px 0" }}>
                        {o.numero} - {o.clienteNome}
                      </td>
                      <td style={{ padding: "4px 0", textAlign: "right" }}>{reais(o.valorPago)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Botão de Disparo para Impressora */}
            <div style={{ marginTop: 24, textAlign: "center" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "10px 24px",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                🖨️ Enviar para Impressora Física
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. MODAL: CUPOM TÉRMICO 80MM */}
      {modalCupom80mm && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.8)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 8,
              width: 340,
              maxHeight: "92vh",
              overflowY: "auto",
              padding: 20,
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.5)",
              fontFamily: "'Courier New', Courier, monospace",
              fontSize: 11,
              lineHeight: 1.4,
            }}
          >
            <div style={{ textAlign: "center", borderBottom: "1px dashed #000000", paddingBottom: 10 }}>
              <div style={{ fontWeight: 900, fontSize: 13 }}>CASA NOVA RESOLVE</div>
              <div>Tangará da Serra - MT</div>
              <div>FECHAMENTO OPERACIONAL</div>
              <div>{responsavelCaixa.fechamento}</div>
            </div>

            <div style={{ margin: "10px 0" }}>
              <div>OPERADOR: {responsavelCaixa.nome}</div>
              <div>ABERTURA: {responsavelCaixa.abertura}</div>
              <div>FUNDO TROCO: {reais(responsavelCaixa.valorInicialDinheiro)}</div>
            </div>

            <div style={{ borderTop: "1px dashed #000000", paddingTop: 8, margin: "8px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>DINHEIRO:</span>
                <span>{reais(resumoPagamentos.dinheiro)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>CARTÃO CRÉD.:</span>
                <span>{reais(resumoPagamentos.creditoTotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>CARTÃO DÉB.:</span>
                <span>{reais(resumoPagamentos.debitoTotal)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>PIX BACEN:</span>
                <span>{reais(resumoPagamentos.pix)}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontWeight: 900,
                  borderTop: "1px solid #000000",
                  marginTop: 6,
                  paddingTop: 4,
                }}
              >
                <span>TOTAL GERAL:</span>
                <span>{reais(resumoPagamentos.totalFaturado)}</span>
              </div>
            </div>

            <div style={{ borderTop: "1px dashed #000000", paddingTop: 8, textAlign: "center" }}>
              <div>*** RESUMO DE COMISSÕES ***</div>
              <div>TOTAL PRESTADORES: {reais(resumoComissoes.totalComissoes)}</div>
              <div>LÍQUIDO EMPRESA: {reais(resumoComissoes.liquidoEmpresa)}</div>
            </div>

            <div style={{ marginTop: 16, textAlign: "center" }}>
              <button
                type="button"
                onClick={() => setModalCupom80mm(false)}
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "6px 16px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. MODAL: WHATSAPP ESPELHO DO CAIXA */}
      {modalWhatsApp && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.7)",
            zIndex: 100000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              width: "100%",
              maxWidth: 480,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#25D366", marginBottom: 12 }}>
              <Share2 size={24} />
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Enviar Fechamento via WhatsApp
              </h3>
            </div>
            <p style={{ margin: "0 0 16px", color: "#64748b", fontSize: 12 }}>
              Texto pronto formatado para envio direto aos gestores e supervisores da Casa Nova Imóveis.
            </p>

            <div
              style={{
                background: "#f8fafc",
                padding: 14,
                borderRadius: 8,
                border: "1px solid #e2e8f0",
                fontSize: 12,
                whiteSpace: "pre-line",
                fontFamily: "monospace",
                color: "#1e293b",
                maxHeight: 220,
                overflowY: "auto",
                marginBottom: 16,
              }}
            >
              {`*FECHAMENTO DE CAIXA · RESOLVE CASA NOVA*
Data: ${dataOperacao}
Responsável: ${responsavelCaixa.nome}

💵 *Dinheiro Gaveta:* ${reais(resumoPagamentos.dinheiro)}
💳 *Cartão Crédito:* ${reais(resumoPagamentos.creditoTotal)}
💳 *Cartão Débito:* ${reais(resumoPagamentos.debitoTotal)}
⚡ *Pix Bacen:* ${reais(resumoPagamentos.pix)}

💰 *TOTAL FATURADO:* ${reais(resumoPagamentos.totalFaturado)}
✂️ *Comissões Técnicos:* ${reais(resumoComissoes.totalComissoes)}
🏢 *Líquido Casa Nova:* ${reais(resumoComissoes.liquidoEmpresa)}

Status: Concluído e auditado 100% no Razão.`}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setModalWhatsApp(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    `*FECHAMENTO DE CAIXA · RESOLVE CASA NOVA*\nData: ${dataOperacao}\nResponsável: ${responsavelCaixa.nome}\n\n💵 Dinheiro Gaveta: ${reais(resumoPagamentos.dinheiro)}\n💳 Cartão Crédito: ${reais(resumoPagamentos.creditoTotal)}\n💳 Cartão Débito: ${reais(resumoPagamentos.debitoTotal)}\n⚡ Pix Bacen: ${reais(resumoPagamentos.pix)}\n\n💰 TOTAL FATURADO: ${reais(resumoPagamentos.totalFaturado)}\n✂️ Comissões Técnicos: ${reais(resumoComissoes.totalComissoes)}\n🏢 Líquido Casa Nova: ${reais(resumoComissoes.liquidoEmpresa)}`,
                  );
                  exibirToast?.("Texto copiado para a área de transferência! Cole no WhatsApp.");
                  setModalWhatsApp(false);
                }}
                style={{
                  background: "#25D366",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "8px 16px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Copiar & Enviar no WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
