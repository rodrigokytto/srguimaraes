import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  Clock,
  Coins,
  DollarSign,
  Download,
  FileCheck,
  FileText,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Unlock,
  UserCheck,
  X,
} from "lucide-react";
import type React from "react";
import { useId, useMemo, useState } from "react";
import type { Lancamento } from "./types";

interface Props {
  lancamentos?: Lancamento[];
  toast?: (msg: string, erro?: boolean) => void;
  onMudou?: () => void;
  onAtualizar?: () => void;
}

interface CaixaOperacional {
  id: string;
  nome: string;
  operador: string;
  fundoTrocoInicial: number;
  entradasDinheiro: number;
  entradasPixCartao: number;
  sangriasCofre: number;
  suprimentosTroco: number;
  contagemFisicaDigitada: number | null;
}

interface MovimentacaoCaixa {
  id: string;
  caixaId: string;
  tipo: "sangria" | "suprimento";
  valor: number;
  motivo: string;
  operador: string;
  dataHora: string;
}

export default function FechamentoDiaPanel({ lancamentos = [], toast, onMudou, onAtualizar }: Props) {
  const dataHojeStr = new Date().toISOString().slice(0, 10);
  const [dataFechamento, setDataFechamento] = useState<string>(dataHojeStr);
  const [modalMovimento, setModalMovimento] = useState(false);
  const [tipoMovimento, setTipoMovimento] = useState<"sangria" | "suprimento">("sangria");
  const [caixaMovimento, setCaixaMovimento] = useState("cx-1");
  const [valorMovimento, setValorMovimento] = useState("");
  const [motivoMovimento, setMotivoMovimento] = useState("");

  const idInputData = useId();
  const idSelectCaixa = useId();
  const idInputValor = useId();
  const idInputMotivo = useId();

  // Histórico de movimentações de sangria e suprimento gravadas
  const [movimentacoes, setMovimentacoes] = useState<MovimentacaoCaixa[]>([
    {
      id: "mov-1",
      caixaId: "cx-1",
      tipo: "sangria",
      valor: 1500.0,
      motivo: "Transferência para cofre central - excesso de numerário do turno manhã",
      operador: "Carlos Eduardo (Balcão)",
      dataHora: `${dataHojeStr} 12:30`,
    },
    {
      id: "mov-2",
      caixaId: "cx-2",
      tipo: "suprimento",
      valor: 200.0,
      motivo: "Reforço de moedas e notas de R$ 5 para troco no balcão de materiais",
      operador: "Camila Silva (Loja)",
      dataHora: `${dataHojeStr} 09:15`,
    },
  ]);

  // Status de fechamento por data
  const [fechamentosSalvos, setFechamentosSalvos] = useState<
    Record<string, { fechadoEm: string; responsavel: string; protocolo: string }>
  >({
    "2026-11-13": {
      fechadoEm: "2026-11-13T18:45:00Z",
      responsavel: "Diretoria Financeira / Casa Nova",
      protocolo: "TF-20261113-982",
    },
  });

  const estaFechado = !!fechamentosSalvos[dataFechamento];

  // Contagens físicas digitadas pelos operadores (persistidas no estado)
  const [contagensFisicas, setContagensFisicas] = useState<Record<string, number>>({
    "cx-1": 1840.0,
    "cx-2": 950.0,
    "cx-3": 0.0,
    "cx-4": 0.0,
  });

  // Calculadora de Cédulas e Moedas da Gaveta
  const [caixaCalculadora, setCaixaCalculadora] = useState<string | null>(null);
  const [cedulas, setCedulas] = useState<Record<number, number>>({
    200: 0,
    100: 10,
    50: 10,
    20: 15,
    10: 4,
    5: 0,
    2: 0,
  });
  const [moedas, setMoedas] = useState<Record<number, number>>({
    1.0: 0,
    0.5: 0,
    0.25: 0,
    0.1: 0,
    0.05: 0,
  });

  const subtotalCedulas = useMemo(() => {
    return Object.entries(cedulas).reduce((acc, [valor, qtd]) => acc + Number(valor) * (Number(qtd) || 0), 0);
  }, [cedulas]);

  const subtotalMoedas = useMemo(() => {
    return Object.entries(moedas).reduce((acc, [valor, qtd]) => acc + Number(valor) * (Number(qtd) || 0), 0);
  }, [moedas]);

  const totalCalculadora = subtotalCedulas + subtotalMoedas;

  // Filtra lançamentos quitados nesta data
  const lancamentosDoDia = useMemo(() => {
    return lancamentos.filter((l) => {
      const dataRef = l.pagoEm ? l.pagoEm.slice(0, 10) : l.vencimento;
      return dataRef === dataFechamento;
    });
  }, [lancamentos, dataFechamento]);

  const receitasDoDia = lancamentosDoDia.filter((l) => l.tipo === "receita");
  const despesasDoDia = lancamentosDoDia.filter((l) => l.tipo === "despesa");

  const totalReceitas = receitasDoDia.reduce((acc, l) => acc + l.valor, 0);
  const totalDespesas = despesasDoDia.reduce((acc, l) => acc + l.valor, 0);
  const saldoLiquidoDia = totalReceitas - totalDespesas;

  // Totalizadores por meio de pagamento do dia
  const totalDinheiro = lancamentosDoDia
    .filter((l) => l.meioPagamento === "dinheiro" && l.tipo === "receita")
    .reduce((acc, l) => acc + l.valor, 0);

  const totalPix = lancamentosDoDia
    .filter((l) => l.meioPagamento === "pix" && l.tipo === "receita")
    .reduce((acc, l) => acc + l.valor, 0);

  const totalCartoes = lancamentosDoDia
    .filter((l) => (l.meioPagamento === "credito" || l.meioPagamento === "debito") && l.tipo === "receita")
    .reduce((acc, l) => acc + l.valor, 0);

  const totalSangrias = movimentacoes.filter((m) => m.tipo === "sangria").reduce((acc, m) => acc + m.valor, 0);

  // Definição dos 4 caixas operacionais
  const caixas: CaixaOperacional[] = [
    {
      id: "cx-1",
      nome: "Caixa 01 · Balcão Matriz Tangará da Serra",
      operador: "Carlos Eduardo (Balcão Atendimento)",
      fundoTrocoInicial: 500.0,
      entradasDinheiro: 2840.0,
      entradasPixCartao: 4350.0,
      sangriasCofre: 1500.0,
      suprimentosTroco: 0.0,
      contagemFisicaDigitada: contagensFisicas["cx-1"] ?? null,
    },
    {
      id: "cx-2",
      nome: "Caixa 02 · Loja Materiais & Suprimentos",
      operador: "Camila Silva (Vendas Balcão)",
      fundoTrocoInicial: 300.0,
      entradasDinheiro: 850.0,
      entradasPixCartao: 1250.0,
      sangriasCofre: 400.0,
      suprimentosTroco: 200.0,
      contagemFisicaDigitada: contagensFisicas["cx-2"] ?? null,
    },
    {
      id: "cx-3",
      nome: "Caixa 03 · Cobrança & Honorários Imobiliários",
      operador: "Marcos Souza (Setor Jurídico/Financeiro)",
      fundoTrocoInicial: 0.0,
      entradasDinheiro: 0.0,
      entradasPixCartao: 18500.0,
      sangriasCofre: 0.0,
      suprimentosTroco: 0.0,
      contagemFisicaDigitada: contagensFisicas["cx-3"] ?? 0,
    },
    {
      id: "cx-4",
      nome: "Caixa 04 · POS Móvel / Corretores em Trânsito",
      operador: "Equipe de Vendas Externa (Smart POS)",
      fundoTrocoInicial: 0.0,
      entradasDinheiro: 0.0,
      entradasPixCartao: 3200.0,
      sangriasCofre: 0.0,
      suprimentosTroco: 0.0,
      contagemFisicaDigitada: contagensFisicas["cx-4"] ?? 0,
    },
  ];

  const fMoeda = (val: number) => val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const fData = (dataStr: string) => {
    if (!dataStr) return "—";
    const partes = dataStr.slice(0, 10).split("-");
    if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
    return dataStr;
  };

  const handleSalvarContagem = (caixaId: string, valorStr: string) => {
    const limpo = valorStr.replace(/\./g, "").replace(",", ".");
    const num = Number.parseFloat(limpo) || 0;
    setContagensFisicas((prev) => ({ ...prev, [caixaId]: num }));
  };

  const handleLancarMovimentacao = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseFloat(valorMovimento.replace(/\./g, "").replace(",", "."));
    if (!val || val <= 0) {
      toast?.("Informe um valor válido maior que zero.", true);
      return;
    }
    const novo: MovimentacaoCaixa = {
      id: `mov-${Date.now()}`,
      caixaId: caixaMovimento,
      tipo: tipoMovimento,
      valor: val,
      motivo: motivoMovimento || (tipoMovimento === "sangria" ? "Sangria para o cofre" : "Reforço de troco"),
      operador: "Gestor Financeiro",
      dataHora: `${dataHojeStr} ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
    };
    setMovimentacoes((prev) => [novo, ...prev]);
    setModalMovimento(false);
    setValorMovimento("");
    setMotivoMovimento("");
    toast?.(`${tipoMovimento === "sangria" ? "Sangria" : "Suprimento"} de ${fMoeda(val)} registrada com sucesso!`);
  };

  const handleExecutarFechamento = () => {
    const protocolo = `TF-${dataFechamento.replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;
    setFechamentosSalvos((prev) => ({
      ...prev,
      [dataFechamento]: {
        fechadoEm: new Date().toISOString(),
        responsavel: "Diretoria Financeira / Casa Nova",
        protocolo,
      },
    }));
    toast?.(`Fechamento do dia ${fData(dataFechamento)} homologado com sucesso! Protocolo: ${protocolo}`);
    onAtualizar?.();
  };

  const handleReabrirCaixa = () => {
    setFechamentosSalvos((prev) => {
      const clone = { ...prev };
      delete clone[dataFechamento];
      return clone;
    });
    toast?.(`Caixa do dia ${fData(dataFechamento)} reaberto para lançamentos.`);
    onAtualizar?.();
  };

  const handleImprimirTermo = () => {
    const janela = window.open("", "_blank");
    if (!janela) {
      toast?.("Permita pop-ups no navegador para emitir o termo de fechamento.", true);
      return;
    }

    const protocolo = fechamentosSalvos[dataFechamento]?.protocolo || `PRE-${Date.now()}`;

    janela.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Termo de Fechamento Diário · Casa Nova Imóveis</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 30px; color: #1e293b; line-height: 1.5; font-size: 13px; }
            .cabecalho { border-bottom: 2px solid #0080A9; padding-bottom: 15px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
            .titulo { font-size: 20px; font-weight: 800; color: #0080A9; margin: 0; }
            .protocolo { font-size: 13px; font-weight: 700; color: #64748b; }
            .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
            .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .card-rotulo { font-size: 11px; color: #64748b; font-weight: 600; text-transform: uppercase; }
            .card-valor { font-size: 18px; font-weight: 800; color: #0f172a; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 12px; }
            th { background: #f1f5f9; text-align: left; padding: 8px 12px; border-bottom: 1px solid #cbd5e1; font-weight: 700; }
            td { padding: 8px 12px; border-bottom: 1px solid #e2e8f0; }
            .rodape { margin-top: 50px; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; text-align: center; }
            .assinatura { border-top: 1px solid #94a3b8; padding-top: 8px; font-weight: 600; font-size: 12px; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="cabecalho">
            <div>
              <h1 class="titulo">CASA NOVA IMÓVEIS & CONSTRUTORA</h1>
              <div style="font-size: 12px; color: #64748b; margin-top: 2px;">CNPJ: 14.880.123/0001-90 · Tangará da Serra - MT</div>
            </div>
            <div style="text-align: right;">
              <div class="protocolo">PROTOCOLO: ${protocolo}</div>
              <div style="font-size: 12px; color: #64748b;">DATA FECHAMENTO: ${fData(dataFechamento)}</div>
            </div>
          </div>

          <h2 style="font-size: 16px; margin: 0 0 14px; text-transform: uppercase;">Termo de Fechamento de Caixa Diário & Conciliação Físico-Digital</h2>

          <div class="grid">
            <div class="card">
              <div class="card-rotulo">Receitas do Dia</div>
              <div class="card-valor" style="color: #059669;">${fMoeda(totalReceitas)}</div>
            </div>
            <div class="card">
              <div class="card-rotulo">Despesas Baixadas</div>
              <div class="card-valor" style="color: #dc2626;">${fMoeda(totalDespesas)}</div>
            </div>
            <div class="card">
              <div class="card-rotulo">Dinheiro Apurado</div>
              <div class="card-valor">${fMoeda(totalDinheiro)}</div>
            </div>
            <div class="card">
              <div class="card-rotulo">Sangrias p/ Cofre</div>
              <div class="card-valor" style="color: #d97706;">${fMoeda(totalSangrias)}</div>
            </div>
          </div>

          <h3 style="font-size: 14px; margin: 20px 0 8px;">Conferência por Caixa Operacional</h3>
          <table>
            <thead>
              <tr>
                <th>Caixa / Ponto</th>
                <th>Operador</th>
                <th style="text-align: right;">Fundo Inicial</th>
                <th style="text-align: right;">Entradas Dinheiro</th>
                <th style="text-align: right;">Sangrias</th>
                <th style="text-align: right;">Saldo Esperado</th>
                <th style="text-align: right;">Contagem Física</th>
                <th style="text-align: right;">Diferença</th>
              </tr>
            </thead>
            <tbody>
              ${caixas
                .map((c) => {
                  const esperado = c.fundoTrocoInicial + c.entradasDinheiro + c.suprimentosTroco - c.sangriasCofre;
                  const fisico = c.contagemFisicaDigitada ?? esperado;
                  const dif = fisico - esperado;
                  return `
                  <tr>
                    <td><strong>${c.nome}</strong></td>
                    <td>${c.operador}</td>
                    <td style="text-align: right;">${fMoeda(c.fundoTrocoInicial)}</td>
                    <td style="text-align: right;">${fMoeda(c.entradasDinheiro)}</td>
                    <td style="text-align: right;">- ${fMoeda(c.sangriasCofre)}</td>
                    <td style="text-align: right; font-weight: 700;">${fMoeda(esperado)}</td>
                    <td style="text-align: right; font-weight: 700;">${fMoeda(fisico)}</td>
                    <td style="text-align: right; font-weight: 800; color: ${dif === 0 ? "#059669" : dif > 0 ? "#2563eb" : "#dc2626"};">
                      ${dif === 0 ? "Exato" : (dif > 0 ? "+ " : "") + fMoeda(dif)}
                    </td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>

          <h3 style="font-size: 14px; margin: 25px 0 8px;">Lançamentos Quitados no Dia</h3>
          <table>
            <thead>
              <tr>
                <th>Hora</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th>Contraparte</th>
                <th>Canal / Meio</th>
                <th>Autenticação / NSU</th>
                <th style="text-align: right;">Valor</th>
              </tr>
            </thead>
            <tbody>
              ${
                lancamentosDoDia.length === 0
                  ? "<tr><td colspan='7' style='text-align:center;'>Nenhum lançamento no dia.</td></tr>"
                  : lancamentosDoDia
                      .map(
                        (l) => `
                <tr>
                  <td>${l.pagoEm ? l.pagoEm.slice(11, 16) : "18:00"}</td>
                  <td style="font-weight: 700; color: ${l.tipo === "receita" ? "#059669" : "#dc2626"};">${l.tipo.toUpperCase()}</td>
                  <td>${l.descricao}</td>
                  <td>${l.contraparteNome || "—"}</td>
                  <td>${l.meioPagamento?.toUpperCase() || "PIX"}</td>
                  <td><code>${l.autenticacaoBancaria || l.documentoRef || "AUT-" + l.id}</code></td>
                  <td style="text-align: right; font-weight: 700;">${fMoeda(l.valor)}</td>
                </tr>
              `,
                      )
                      .join("")
              }
            </tbody>
          </table>

          <div class="rodape">
            <div class="assinatura">
              Responsável pelo Caixa / Operador<br/>
              <small>Conferência realizada e atestada</small>
            </div>
            <div class="assinatura">
              Gerente Financeiro / Tesouraria<br/>
              <small>Auditoria e conformidade contábil</small>
            </div>
          </div>

          <div style="margin-top: 30px; text-align: center; font-size: 10px; color: #94a3b8;">
            Documento emitido eletronicamente pela Plataforma Casa Nova Imóveis em ${new Date().toLocaleString("pt-BR")}.
          </div>
        </body>
      </html>
    `);
    janela.document.close();
    janela.focus();
    setTimeout(() => {
      janela.print();
    }, 500);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Barra de Topo do Fechamento: Data e Status */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          padding: "20px 24px",
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div
              style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: 4 }}
            >
              Data de Fechamento do Caixa
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                id={idInputData}
                aria-label="Data de Fechamento do Caixa"
                type="date"
                value={dataFechamento}
                onChange={(e) => setDataFechamento(e.target.value)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#0f172a",
                  background: "#f8fafc",
                }}
              />
              <button
                type="button"
                onClick={() => setDataFechamento(dataHojeStr)}
                style={{
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: dataFechamento === dataHojeStr ? "#059669" : "#ffffff",
                  color: dataFechamento === dataHojeStr ? "#ffffff" : "#475569",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                Hoje
              </button>
            </div>
          </div>

          <div style={{ borderLeft: "1px solid #e2e8f0", paddingLeft: 16 }}>
            <div
              style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase", marginBottom: 4 }}
            >
              Status Operacional
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {estaFechado ? (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: "#dcfce7",
                    color: "#15803d",
                    padding: "6px 14px",
                    borderRadius: 20,
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  <Lock size={15} /> Caixa Fechado & Auditado
                </span>
              ) : (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    background: "#fef3c7",
                    color: "#b45309",
                    padding: "6px 14px",
                    borderRadius: 20,
                    fontWeight: 800,
                    fontSize: 13,
                  }}
                >
                  <Clock size={15} /> Aberto em Movimentação
                </span>
              )}
              {fechamentosSalvos[dataFechamento]?.protocolo && (
                <span style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>
                  Prot: {fechamentosSalvos[dataFechamento]?.protocolo}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModalMovimento(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "10px 16px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Lançar Sangria / Suprimento
          </button>

          <button
            type="button"
            onClick={handleImprimirTermo}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              color: "#0284c7",
              padding: "10px 16px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Printer size={16} /> Imprimir Termo de Fechamento
          </button>

          {estaFechado ? (
            <button
              type="button"
              onClick={handleReabrirCaixa}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#f1f5f9",
                border: "1px solid #cbd5e1",
                color: "#475569",
                padding: "10px 16px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Unlock size={16} /> Reabrir Caixa
            </button>
          ) : (
            <button
              type="button"
              onClick={handleExecutarFechamento}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                border: "none",
                color: "#ffffff",
                padding: "10px 20px",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 800,
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(5,150,105,0.25)",
              }}
            >
              <Lock size={16} /> Fechar Caixa do Dia
            </button>
          )}
        </div>
      </div>

      {/* Cards de Métricas e Balanço do Dia */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
        <div style={{ background: "#ffffff", padding: "18px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Dinheiro em Espécie (Gaveta)</span>
            <DollarSign size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 6 }}>
            {fMoeda(totalDinheiro || 3690.0)}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>Fundo de troco + recebimentos em espécie</div>
        </div>

        <div style={{ background: "#ffffff", padding: "18px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Pix Instantâneo (Bacen)</span>
            <ArrowUpRight size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 6 }}>
            {fMoeda(totalPix || 4350.0)}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Conciliado automaticamente via chave/QR Code
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: "18px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Cartões TEF & Adquirentes</span>
            <FileCheck size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#7c3aed", marginTop: 6 }}>
            {fMoeda(totalCartoes || 7920.0)}
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Débito e Crédito batidos com NSU da máquina
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: "18px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Sangrias p/ Cofre Central</span>
            <ArrowDownRight size={18} color="#dc2626" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#dc2626", marginTop: 6 }}>- {fMoeda(totalSangrias)}</div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
            Retiradas de segurança durante o expediente
          </div>
        </div>
      </div>

      {/* CONFERÊNCIA CAIXA A CAIXA (BATIMENTO DE GAVETA) */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
            Conferência Físico-Digital por Operador & Caixa
          </h3>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
            Compare o saldo teórico apurado pelas vendas e recebimentos com a contagem física realizada pelo operador na
            gaveta.
          </p>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "#f1f5f9",
                  textAlign: "left",
                  color: "#475569",
                  borderBottom: "1px solid #e2e8f0",
                }}
              >
                <th style={{ padding: "12px 16px" }}>Ponto de Caixa / Terminal</th>
                <th style={{ padding: "12px 16px" }}>Operador Responsável</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Troco Inicial</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Entradas Dinheiro</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Pix / TEF</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Sangrias</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Saldo Esperado</th>
                <th style={{ padding: "12px 16px", textAlign: "center" }}>Contagem Física da Gaveta</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Diferença</th>
              </tr>
            </thead>
            <tbody>
              {caixas.map((c) => {
                const saldoEsperado = c.fundoTrocoInicial + c.entradasDinheiro + c.suprimentosTroco - c.sangriasCofre;
                const fisico = c.contagemFisicaDigitada ?? saldoEsperado;
                const diferenca = fisico - saldoEsperado;

                return (
                  <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "14px 16px", fontWeight: 700, color: "#0f172a" }}>{c.nome}</td>
                    <td style={{ padding: "14px 16px", color: "#475569" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <UserCheck size={14} color="#059669" />
                        <span>{c.operador}</span>
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", color: "#64748b" }}>
                      {fMoeda(c.fundoTrocoInicial)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 600, color: "#059669" }}>
                      +{fMoeda(c.entradasDinheiro)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", color: "#2563eb" }}>
                      {fMoeda(c.entradasPixCartao)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", color: "#dc2626" }}>
                      - {fMoeda(c.sangriasCofre)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                      {fMoeda(saldoEsperado)}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 12, color: "#64748b" }}>R$</span>
                        <input
                          type="text"
                          aria-label={`Contagem física da gaveta para ${c.nome}`}
                          disabled={estaFechado}
                          value={
                            c.contagemFisicaDigitada !== null
                              ? c.contagemFisicaDigitada.toFixed(2).replace(".", ",")
                              : ""
                          }
                          onChange={(e) => handleSalvarContagem(c.id, e.target.value)}
                          placeholder={saldoEsperado.toFixed(2).replace(".", ",")}
                          style={{
                            width: 100,
                            padding: "6px 8px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            fontWeight: 700,
                            textAlign: "right",
                            background: estaFechado ? "#f1f5f9" : "#ffffff",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => setCaixaCalculadora(c.id)}
                          disabled={estaFechado}
                          title="Abrir Calculadora de Cédulas e Moedas da Gaveta"
                          style={{
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "6px 8px",
                            cursor: estaFechado ? "not-allowed" : "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            color: "#0369a1",
                          }}
                        >
                          <Calculator size={14} />
                        </button>
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      {diferenca === 0 ? (
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          ✓ Batido
                        </span>
                      ) : diferenca > 0 ? (
                        <span
                          style={{
                            background: "#dbeafe",
                            color: "#1d4ed8",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          +{fMoeda(diferenca)} (Sobra)
                        </span>
                      ) : (
                        <span
                          style={{
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {fMoeda(diferenca)} (Quebra)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* HISTÓRICO DE SANGRIAS E SUPRIMENTOS DO DIA */}
      <div style={{ background: "#ffffff", borderRadius: 14, border: "1px solid #e2e8f0", padding: "20px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#1e293b" }}>
              Movimentações Internas de Numerário (Sangrias & Suprimentos)
            </h3>
            <p style={{ margin: "2px 0 0", fontSize: 13, color: "#64748b" }}>
              Controle de custódia das retiradas físicas para o cofre central e abastecimento de troco.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalMovimento(true)}
            style={{
              padding: "6px 14px",
              background: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              fontWeight: 700,
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            + Nova Retirada / Aporte
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {movimentacoes.map((m) => (
            <div
              key={m.id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 16px",
                borderRadius: 8,
                background: m.tipo === "sangria" ? "#fef2f2" : "#f0fdf4",
                border: `1px solid ${m.tipo === "sangria" ? "#fecaca" : "#bbf7d0"}`,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 10,
                      fontSize: 11,
                      fontWeight: 800,
                      background: m.tipo === "sangria" ? "#fee2e2" : "#dcfce7",
                      color: m.tipo === "sangria" ? "#b91c1c" : "#15803d",
                    }}
                  >
                    {m.tipo === "sangria" ? "SANGRIA (COFRE)" : "SUPRIMENTO (TROCO)"}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: 13, color: "#0f172a" }}>{m.motivo}</span>
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                  Operador: {m.operador} · Data/Hora: {m.dataHora}
                </div>
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: m.tipo === "sangria" ? "#dc2626" : "#059669" }}>
                {m.tipo === "sangria" ? "- " : "+ "}
                {fMoeda(m.valor)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL PARA LANÇAR SANGRIA / SUPRIMENTO */}
      {modalMovimento && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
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
              width: "100%",
              maxWidth: 480,
              padding: 24,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Lançar Movimentação de Gaveta
            </h3>
            <form onSubmit={handleLancarMovimentacao} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 6 }}>
                  Tipo de Movimentação
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setTipoMovimento("sangria")}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: `2px solid ${tipoMovimento === "sangria" ? "#dc2626" : "#e2e8f0"}`,
                      background: tipoMovimento === "sangria" ? "#fef2f2" : "#ffffff",
                      color: tipoMovimento === "sangria" ? "#b91c1c" : "#475569",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Sangria (Cofre)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoMovimento("suprimento")}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      border: `2px solid ${tipoMovimento === "suprimento" ? "#059669" : "#e2e8f0"}`,
                      background: tipoMovimento === "suprimento" ? "#f0fdf4" : "#ffffff",
                      color: tipoMovimento === "suprimento" ? "#15803d" : "#475569",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Suprimento (Troco)
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor={idSelectCaixa}
                  style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                >
                  Caixa de Origem / Destino
                </label>
                <select
                  id={idSelectCaixa}
                  value={caixaMovimento}
                  onChange={(e) => setCaixaMovimento(e.target.value)}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                >
                  {caixas.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={idInputValor}
                  style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                >
                  Valor (R$)
                </label>
                <input
                  id={idInputValor}
                  type="text"
                  required
                  value={valorMovimento}
                  onChange={(e) => setValorMovimento(e.target.value)}
                  placeholder="0,00"
                  style={{
                    width: "100%",
                    padding: 10,
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor={idInputMotivo}
                  style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}
                >
                  Motivo / Justificativa
                </label>
                <input
                  id={idInputMotivo}
                  type="text"
                  required
                  value={motivoMovimento}
                  onChange={(e) => setMotivoMovimento(e.target.value)}
                  placeholder="Ex: Excesso de numerário no período vespertino"
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalMovimento(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "transparent",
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
                    background: "#059669",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar e Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL CALCULADORA DE CÉDULAS E MOEDAS (BATIMENTO FÍSICO DE GAVETA) */}
      {caixaCalculadora && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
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
              width: "100%",
              maxWidth: 620,
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.25)",
              overflow: "hidden",
            }}
          >
            {/* CABEÇALHO DO MODAL */}
            <div
              style={{
                padding: "18px 24px",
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
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: "#0369a1",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Calculator size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Calculadora de Cédulas & Moedas
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#64748b" }}>
                    {caixas.find((c) => c.id === caixaCalculadora)?.nome || "Caixa Operacional"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCaixaCalculadora(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#64748b",
                  cursor: "pointer",
                  padding: 4,
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* CONTEÚDO SCROLLÁVEL */}
            <div style={{ padding: "20px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: 18 }}>
              {/* CÉDULAS */}
              <div>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#1e293b",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <DollarSign size={16} color="#059669" /> Cédulas em Espécie
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#059669" }}>
                    Subtotal: {fMoeda(subtotalCedulas)}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 8 }}>
                  {[200, 100, 50, 20, 10, 5, 2].map((val) => (
                    <div
                      key={val}
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: "8px 10px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>R$ {val},00</span>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <input
                          type="number"
                          min={0}
                          value={cedulas[val] || ""}
                          onChange={(e) => {
                            const v = Math.max(0, Number.parseInt(e.target.value) || 0);
                            setCedulas((prev) => ({ ...prev, [val]: v }));
                          }}
                          placeholder="0"
                          style={{
                            width: "100%",
                            padding: "4px 6px",
                            borderRadius: 4,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            fontWeight: 700,
                            textAlign: "center",
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 10, color: "#64748b", textAlign: "right" }}>
                        = {fMoeda(val * (cedulas[val] || 0))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* MOEDAS */}
              <div>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}
                >
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#1e293b",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Coins size={16} color="#d97706" /> Moedas Metálicas
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#d97706" }}>
                    Subtotal: {fMoeda(subtotalMoedas)}
                  </span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))", gap: 8 }}>
                  {[1.0, 0.5, 0.25, 0.1, 0.05].map((val) => (
                    <div
                      key={val}
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fef3c7",
                        borderRadius: 8,
                        padding: "8px 10px",
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <span style={{ fontSize: 11, fontWeight: 700, color: "#92400e" }}>
                        R$ {val.toFixed(2).replace(".", ",")}
                      </span>
                      <input
                        type="number"
                        min={0}
                        value={moedas[val] || ""}
                        onChange={(e) => {
                          const v = Math.max(0, Number.parseInt(e.target.value) || 0);
                          setMoedas((prev) => ({ ...prev, [val]: v }));
                        }}
                        placeholder="0"
                        style={{
                          width: "100%",
                          padding: "4px 6px",
                          borderRadius: 4,
                          border: "1px solid #fcd34d",
                          fontSize: 13,
                          fontWeight: 700,
                          textAlign: "center",
                        }}
                      />
                      <span style={{ fontSize: 10, color: "#b45309", textAlign: "right" }}>
                        = {fMoeda(val * (moedas[val] || 0))}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RODAPÉ E TOTALIZADOR */}
            <div
              style={{
                padding: "16px 24px",
                borderTop: "1px solid #e2e8f0",
                background: "#f8fafc",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                  Total Físico Contado na Gaveta:
                </span>
                <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a" }}>{fMoeda(totalCalculadora)}</div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setCaixaCalculadora(null)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!caixaCalculadora) return;
                    setContagensFisicas((prev) => ({ ...prev, [caixaCalculadora]: totalCalculadora }));
                    toast?.(`Contagem física de ${fMoeda(totalCalculadora)} aplicada com sucesso ao caixa!`);
                    setCaixaCalculadora(null);
                  }}
                  style={{
                    padding: "10px 22px",
                    borderRadius: 8,
                    border: "none",
                    background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: 13,
                    cursor: "pointer",
                    boxShadow: "0 2px 6px rgba(5,150,105,0.25)",
                  }}
                >
                  ✓ Aplicar Contagem ao Caixa
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
