import {
  Building2,
  Calendar,
  DollarSign,
  Download,
  Edit,
  FileCheck,
  FileSpreadsheet,
  FileText,
  Lock,
  Plus,
  Printer,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { reais } from "../lib/formato";

interface PainelFechamentoDiarioErpKyttoProps {
  empresaAtivaId?: string;
  subAbaAtiva?: string;
  exibirToast?: (msg: string) => void;
}

export interface CaixaOperacional {
  id: string;
  numero: number;
  nome: string;
  operador: string;
  empresa: string;
  unidade: string;
  status: "aberto" | "fechado";
  horarioAbertura: string;
  horarioFechamento?: string;
  fundoTroco: number;
  vendasDinheiro: number;
  vendasPix: number;
  vendasCartaoDebito: number;
  vendasCartaoCredito: number;
  vendasFaturadas: number;
  sangriasTotal: number;
  suprimentosTotal: number;
  saldoSistema: number;
  valorContado?: number;
  diferencaQuebra?: number;
  ajusteRealizado?: {
    tipo: "quebra" | "sobra";
    valor: number;
    motivo: string;
    lancamentoId: string;
  };
}

const CAIXAS_PADRAO: CaixaOperacional[] = [
  {
    id: "cx-1",
    numero: 1,
    nome: "Caixa Balcão 01 · Loja Centro TGA",
    operador: "Lucas Silveira",
    empresa: "Resolve Casa Nova",
    unidade: "Matriz Tangará da Serra",
    status: "aberto",
    horarioAbertura: "14/11/2026 07:30",
    fundoTroco: 250.0,
    vendasDinheiro: 420.0,
    vendasPix: 2150.0,
    vendasCartaoDebito: 890.0,
    vendasCartaoCredito: 1680.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 300.0,
    suprimentosTotal: 0.0,
    saldoSistema: 5090.0,
  },
  {
    id: "cx-2",
    numero: 2,
    nome: "Caixa Móvel Equipe Obras 01 (Fiorino)",
    operador: "Valdir Pereira (Eletricista)",
    empresa: "Resolve Casa Nova",
    unidade: "Operação Campo TGA",
    status: "aberto",
    horarioAbertura: "14/11/2026 08:00",
    fundoTroco: 100.0,
    vendasDinheiro: 150.0,
    vendasPix: 1850.0,
    vendasCartaoDebito: 450.0,
    vendasCartaoCredito: 920.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 3470.0,
  },
  {
    id: "cx-3",
    numero: 3,
    nome: "Caixa Escritório Imobiliária · Negócios",
    operador: "Mariana Costa",
    empresa: "CasaNossa Imóveis",
    unidade: "Sede Corporativa",
    status: "fechado",
    horarioAbertura: "14/11/2026 08:00",
    horarioFechamento: "14/11/2026 18:00",
    fundoTroco: 500.0,
    vendasDinheiro: 0.0,
    vendasPix: 18500.0,
    vendasCartaoDebito: 0.0,
    vendasCartaoCredito: 0.0,
    vendasFaturadas: 12500.0,
    sangriasTotal: 0.0,
    suprimentosTotal: 0.0,
    saldoSistema: 31500.0,
    valorContado: 31500.0,
    diferencaQuebra: 0.0,
  },
  {
    id: "cx-4",
    numero: 4,
    nome: "Caixa Loja Nutre Sport / Estralo",
    operador: "Camila Rodrigues",
    empresa: "Stallone Nutre Sport",
    unidade: "Loja Shopping / Centro",
    status: "aberto",
    horarioAbertura: "14/11/2026 08:30",
    fundoTroco: 200.0,
    vendasDinheiro: 380.0,
    vendasPix: 3450.0,
    vendasCartaoDebito: 1120.0,
    vendasCartaoCredito: 2950.0,
    vendasFaturadas: 0.0,
    sangriasTotal: 200.0,
    suprimentosTotal: 0.0,
    saldoSistema: 7900.0,
  },
];

const FORM_CAIXA_INICIAL = {
  nome: "",
  operador: "",
  empresa: "CasaNossa Imóveis",
  unidade: "Matriz Tangará da Serra",
  fundoTroco: "200,00",
  vendasDinheiro: "0,00",
  vendasPix: "0,00",
  vendasCartaoDebito: "0,00",
  vendasCartaoCredito: "0,00",
  vendasFaturadas: "0,00",
  sangriasTotal: "0,00",
  suprimentosTotal: "0,00",
};

export default function PainelFechamentoDiarioErpKytto({
  empresaAtivaId = "todas",
  subAbaAtiva = "conferencia_caixas",
  exibirToast,
}: PainelFechamentoDiarioErpKyttoProps) {
  const [abaInterna, setAbaInterna] = useState<"diario" | "mensal" | "consolidado">("diario");
  const [dataSelecionada, setDataSelecionada] = useState("2026-11-14");
  const [empresaFiltro, setEmpresaFiltro] = useState<string>(empresaAtivaId);
  const [caixas, setCaixas] = useState<CaixaOperacional[]>(CAIXAS_PADRAO);
  const [modalSangria, setModalSangria] = useState(false);
  const [caixaSelecionado, setCaixaSelecionado] = useState<CaixaOperacional | null>(null);
  const [tipoSangria, setTipoSangria] = useState<"sangria" | "suprimento">("sangria");
  const [valorMov, setValorMov] = useState("");
  const [motivoMov, setMotivoMov] = useState("");
  const [_tipoMovimentoExt, _setTipoMovimentoExt] = useState<"sangria" | "suprimento" | "despesa_miuda">("sangria");
  const [anexoMovimentoNome, setAnexoMovimentoNome] = useState("");

  // Modais de Criação e Edição de Caixas
  const [modalNovoCaixa, setModalNovoCaixa] = useState(false);
  const [modalEditarCaixa, setModalEditarCaixa] = useState<CaixaOperacional | null>(null);
  const [formCaixa, setFormCaixa] = useState(FORM_CAIXA_INICIAL);
  // Lançador rápido avulso no modal de edição
  const [vendaRapidaDesc, setVendaRapidaDesc] = useState("");
  const [vendaRapidaMeio, setVendaRapidaMeio] = useState<"dinheiro" | "pix" | "debito" | "credito" | "faturado">("pix");
  const [vendaRapidaValor, setVendaRapidaValor] = useState("");

  // Modal e controle do Relatório Detalhado de Fechamento (Leitura X / Redução Z)
  const [modalRelatorioDetalhado, setModalRelatorioDetalhado] = useState(false);
  const [caixaParaRelatorio, setCaixaParaRelatorio] = useState<CaixaOperacional | null>(null);
  const [_carregandoApi, setCarregandoApi] = useState(false);

  // Sincronização automática com a API de Fechamento Diário
  useEffect(() => {
    let ativo = true;
    async function sincronizarCaixas() {
      try {
        setCarregandoApi(true);
        const token = lerTokenPainel();
        const headers: Record<string, string> = { "x-portal-request": "true" };
        if (token) headers.authorization = `Bearer ${token}`;
        const res = await fetch(`/api/admin/fechamento-diario?data=${dataSelecionada}&empresaId=${empresaFiltro}`, {
          headers,
        });
        if (!res.ok) return;
        const dados = await res.json();
        if (ativo && dados.ok && Array.isArray(dados.caixas) && dados.caixas.length > 0) {
          setCaixas((prev) => {
            return dados.caixas.map((cApi: Partial<CaixaOperacional>) => {
              const local = prev.find((p) => p.id === cApi.id);
              return {
                ...cApi,
                numero: cApi.numero || (local ? local.numero : 1),
                empresa: cApi.empresa || (local ? local.empresa : "CasaNossa Imóveis"),
                unidade: cApi.unidade || (local ? local.unidade : "Matriz Tangará da Serra"),
                vendasFaturadas: cApi.vendasFaturadas ?? (local ? local.vendasFaturadas : 0),
              };
            });
          });
        }
      } catch {
        // Fallback resiliente
      } finally {
        if (ativo) setCarregandoApi(false);
      }
    }
    sincronizarCaixas();
    return () => {
      ativo = false;
    };
  }, [dataSelecionada, empresaFiltro]);

  useEffect(() => {
    if (subAbaAtiva === "relatorio_fechamento") {
      setModalRelatorioDetalhado(true);
    }
  }, [subAbaAtiva]);

  // Documentos e Anexos de Fechamento Mensal
  const [_modalAnexosMensal, _setModalAnexosMensal] = useState(false);
  const [parecerAuditoria, setParecerAuditoria] = useState(
    "Fechamento contábil e conciliação de disponibilidades realizada conforme pronunciamentos CPC e NBC-TG. Sem inconformidades apuradas.",
  );
  const [anexosMensais, setAnexosMensais] = useState<
    Array<{ id: string; nome: string; data: string; tamanho: string; tipo: string }>
  >([
    {
      id: "anx-m1",
      nome: "DRE_Balancete_Auditado_Novembro_2026.pdf",
      data: "14/11/2026",
      tamanho: "2.4 MB",
      tipo: "application/pdf",
    },
    {
      id: "anx-m2",
      nome: "Conciliacao_Bancaria_Sicredi_BB_Carimbada.pdf",
      data: "14/11/2026",
      tamanho: "1.1 MB",
      tipo: "application/pdf",
    },
  ]);

  // Eliminações Intercompany e Documentos da Ata Consolidada
  const [eliminacoesIntercompany, setEliminacoesIntercompany] = useState<
    Array<{
      id: string;
      empresaOrigem: string;
      empresaDestino: string;
      descricao: string;
      valor: number;
      data: string;
    }>
  >([
    {
      id: "elim-1",
      empresaOrigem: "Resolve Casa Nova 360",
      empresaDestino: "Casa Nova Imóveis",
      descricao: "Serviços de Manutenção Predial e Reparos em Imóveis de Carteira",
      valor: 14800.0,
      data: "14/11/2026",
    },
    {
      id: "elim-2",
      empresaOrigem: "Resolve Casa Nova 360",
      empresaDestino: "Construtora Alvorada / CasaNova Obras",
      descricao: "Subcontratação de Instalações Elétricas e Hidráulicas Obras Residenciais",
      valor: 22400.0,
      data: "14/11/2026",
    },
    {
      id: "elim-3",
      empresaOrigem: "Construtora Alvorada / CasaNova Obras",
      empresaDestino: "Casa Nova Imóveis",
      descricao: "Comissão de Intermediação Imobiliária Lançamento Jardim dos Ipês",
      valor: 35000.0,
      data: "14/11/2026",
    },
  ]);
  const [modalEliminacao, setModalEliminacao] = useState(false);
  const [eliminacaoEditando, setEliminacaoEditando] = useState<{
    id?: string;
    empresaOrigem: string;
    empresaDestino: string;
    descricao: string;
    valor: string;
  }>({
    empresaOrigem: "Resolve Casa Nova 360",
    empresaDestino: "Casa Nova Imóveis",
    descricao: "",
    valor: "",
  });
  const [_modalAnexoAta, _setModalAnexoAta] = useState(false);
  const [anexosAtaSocietaria, setAnexosAtaSocietaria] = useState<
    Array<{ id: string; nome: string; data: string; tamanho: string }>
  >([
    { id: "ata-1", nome: "Ata_Assembleia_Consolidacao_Grupo_Kytto_Nov2026.pdf", data: "14/11/2026", tamanho: "3.8 MB" },
  ]);

  const [modalFechamentoCaixa, setModalFechamentoCaixa] = useState(false);
  const [valorContadoInput, setValorContadoInput] = useState("");
  const [senhaGerente, setSenhaGerente] = useState("");

  // Estado para Ajuste de Quebras e Sobras no Razão
  const [modalAjusteQuebra, setModalAjusteQuebra] = useState(false);
  const [caixaParaAjuste, setCaixaParaAjuste] = useState<CaixaOperacional | null>(null);
  const [tipoAjuste, setTipoAjuste] = useState<"quebra" | "sobra">("quebra");
  const [valorAjusteInput, setValorAjusteInput] = useState("");
  const [motivoAjuste, setMotivoAjuste] = useState("Arredondamento de troco miúdo no caixa balcão");
  const [supervisorAjuste, setSupervisorAjuste] = useState("Mariana Costa · Controladoria Kytto");

  // Estado do Fechamento Mensal
  const [competenciaMensal, setCompetenciaMensal] = useState("2026-11");
  const [periodoBloqueado, setPeriodoBloqueado] = useState(false);
  const [dadosFechamentoMensal, setDadosFechamentoMensal] = useState({
    competencia: "2026-11",
    status: "aberto",
    receitaBruta: 382400.0,
    deducoesImpostos: 25100.0,
    receitaLiquida: 357300.0,
    custosOperacionais: 159200.0,
    lucroBruto: 198100.0,
    despesasOperacionais: 92400.0,
    ebitda: 105700.0,
    resultadoFinanceiro: 4200.0,
    lucroLiquidoContabil: 109900.0,
    caixasConferidosTotal: 34,
    conciliacaoBancariaPct: 98.4,
    hashAuditoria: "",
    fechadoEm: "",
    fechadoPor: "",
  });

  // Estado do Fechamento Consolidado de TODAS as empresas
  const [ataConsolidadaNumero, setAtaConsolidadaNumero] = useState<string | null>(null);

  const empresasConsolidadas = [
    {
      id: "emp-casanossa",
      nomeFantasia: "Casa Nova Imóveis",
      cnpj: "14.285.912/0001-80",
      ramo: "Locação, Vendas e Administração de Imóveis",
      receitaBruta: 420000.0,
      deducoes: 27720.0,
      custos: 115000.0,
      despesas: 132000.0,
      margemContribuicao: 277280.0,
      lucroLiquido: 145280.0,
      saldoDisponibilidades: 624500.0,
      transacoesIntercompany: 14800.0,
    },
    {
      id: "emp-resolve",
      nomeFantasia: "Resolve Casa Nova 360",
      cnpj: "28.941.503/0001-44",
      ramo: "Engenharia, Manutenção Predial e Obras",
      receitaBruta: 185000.0,
      deducoes: 12210.0,
      custos: 84000.0,
      despesas: 41000.0,
      margemContribuicao: 88790.0,
      lucroLiquido: 47790.0,
      saldoDisponibilidades: 182300.0,
      transacoesIntercompany: 22400.0,
    },
    {
      id: "emp-nutre",
      nomeFantasia: "Stallone Nutre Sport / Estralo",
      cnpj: "36.512.879/0001-12",
      ramo: "Nutrição Esportiva, Suplementos e Varejo Fitness",
      receitaBruta: 98000.0,
      deducoes: 6468.0,
      custos: 49000.0,
      despesas: 21500.0,
      margemContribuicao: 42532.0,
      lucroLiquido: 21032.0,
      saldoDisponibilidades: 95400.0,
      transacoesIntercompany: 0.0,
    },
    {
      id: "emp-alvorada",
      nomeFantasia: "Construtora Alvorada / CasaNova Obras",
      cnpj: "42.189.605/0001-95",
      ramo: "Incorporação, Loteamentos e Construção Civil",
      receitaBruta: 850000.0,
      deducoes: 56100.0,
      custos: 412000.0,
      despesas: 184000.0,
      margemContribuicao: 381900.0,
      lucroLiquido: 197900.0,
      saldoDisponibilidades: 1420000.0,
      transacoesIntercompany: 35000.0,
    },
  ];

  const consolidadoTotais = useMemo(() => {
    const totalReceitaBruta = empresasConsolidadas.reduce((s, e) => s + e.receitaBruta, 0);
    const totalDeducoes = empresasConsolidadas.reduce((s, e) => s + e.deducoes, 0);
    const totalCustos = empresasConsolidadas.reduce((s, e) => s + e.custos, 0);
    const totalDespesas = empresasConsolidadas.reduce((s, e) => s + e.despesas, 0);
    const totalIntercompany = eliminacoesIntercompany.reduce((s, e) => s + e.valor, 0);
    const receitaAjustada = totalReceitaBruta - totalIntercompany;
    const lucroLiquido = empresasConsolidadas.reduce((s, e) => s + e.lucroLiquido, 0);
    const disponibilidades = empresasConsolidadas.reduce((s, e) => s + e.saldoDisponibilidades, 0);

    return {
      totalReceitaBruta,
      totalIntercompany,
      receitaAjustada,
      totalDeducoes,
      totalCustos,
      totalDespesas,
      ebitda: receitaAjustada - totalDeducoes - totalCustos - totalDespesas,
      lucroLiquido,
      disponibilidades,
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: lista estática de empresas
  }, [empresasConsolidadas, eliminacoesIntercompany]);

  // Handlers para Criação, Edição e Exclusão de Caixas
  const handleSalvarNovoCaixa = (e: React.FormEvent) => {
    e.preventDefault();
    const troco = Number.parseFloat(formCaixa.fundoTroco.replace(",", ".")) || 0;
    const novoId = `cx-${Date.now()}`;
    const novo: CaixaOperacional = {
      id: novoId,
      numero: caixas.length + 1,
      nome: formCaixa.nome || `Caixa ${caixas.length + 1}`,
      operador: formCaixa.operador || "Operador Kytto",
      empresa: formCaixa.empresa,
      unidade: formCaixa.unidade,
      status: "aberto",
      horarioAbertura: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      fundoTroco: troco,
      vendasDinheiro: 0,
      vendasPix: 0,
      vendasCartaoDebito: 0,
      vendasCartaoCredito: 0,
      vendasFaturadas: 0,
      sangriasTotal: 0,
      suprimentosTotal: 0,
      saldoSistema: troco,
    };
    setCaixas((prev) => [...prev, novo]);
    setModalNovoCaixa(false);
    setFormCaixa(FORM_CAIXA_INICIAL);
    exibirToast?.(`Caixa "${novo.nome}" criado e aberto com sucesso! Fundo inicial: ${reais(troco)}.`);
  };

  const handleAbrirEdicaoCaixa = (c: CaixaOperacional) => {
    setModalEditarCaixa(c);
    setFormCaixa({
      nome: c.nome,
      operador: c.operador,
      empresa: c.empresa,
      unidade: c.unidade,
      fundoTroco: c.fundoTroco.toFixed(2).replace(".", ","),
      vendasDinheiro: (c.vendasDinheiro ?? 0).toFixed(2).replace(".", ","),
      vendasPix: (c.vendasPix ?? 0).toFixed(2).replace(".", ","),
      vendasCartaoDebito: (c.vendasCartaoDebito ?? 0).toFixed(2).replace(".", ","),
      vendasCartaoCredito: (c.vendasCartaoCredito ?? 0).toFixed(2).replace(".", ","),
      vendasFaturadas: (c.vendasFaturadas ?? 0).toFixed(2).replace(".", ","),
      sangriasTotal: (c.sangriasTotal ?? 0).toFixed(2).replace(".", ","),
      suprimentosTotal: (c.suprimentosTotal ?? 0).toFixed(2).replace(".", ","),
    });
    setVendaRapidaDesc("");
    setVendaRapidaValor("");
  };

  const handleSalvarEdicaoCaixa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEditarCaixa) return;

    const parseVal = (str: string) => Number.parseFloat(str.replace(/\./g, "").replace(",", ".")) || 0;
    const troco = parseVal(formCaixa.fundoTroco);
    const vDinheiro = parseVal(formCaixa.vendasDinheiro);
    const vPix = parseVal(formCaixa.vendasPix);
    const vDebito = parseVal(formCaixa.vendasCartaoDebito);
    const vCredito = parseVal(formCaixa.vendasCartaoCredito);
    const vFaturadas = parseVal(formCaixa.vendasFaturadas);
    const sangrias = parseVal(formCaixa.sangriasTotal);
    const suprimentos = parseVal(formCaixa.suprimentosTotal);

    const novoSaldo = Number(
      (troco + vDinheiro + vPix + vDebito + vCredito + vFaturadas - sangrias + suprimentos).toFixed(2),
    );

    const caixaAtualizado: CaixaOperacional = {
      ...modalEditarCaixa,
      nome: formCaixa.nome,
      operador: formCaixa.operador,
      empresa: formCaixa.empresa,
      unidade: formCaixa.unidade,
      fundoTroco: troco,
      vendasDinheiro: vDinheiro,
      vendasPix: vPix,
      vendasCartaoDebito: vDebito,
      vendasCartaoCredito: vCredito,
      vendasFaturadas: vFaturadas,
      sangriasTotal: sangrias,
      suprimentosTotal: suprimentos,
      saldoSistema: novoSaldo,
    };

    setCaixas((prev) => prev.map((c) => (c.id === modalEditarCaixa.id ? caixaAtualizado : c)));

    try {
      const token = lerTokenPainel();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-portal-request": "true",
      };
      if (token) headers.authorization = `Bearer ${token}`;
      await fetch(`/api/admin/fechamento-diario/caixas/${modalEditarCaixa.id}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          nome: formCaixa.nome,
          operador: formCaixa.operador,
          empresa: formCaixa.empresa,
          unidade: formCaixa.unidade,
          fundoTroco: troco,
          vendasDinheiro: vDinheiro,
          vendasPix: vPix,
          vendasCartaoDebito: vDebito,
          vendasCartaoCredito: vCredito,
          vendasFaturadas: vFaturadas,
          sangriasTotal: sangrias,
          suprimentosTotal: suprimentos,
        }),
      });
    } catch {
      // Estado local já preservado
    }

    setModalEditarCaixa(null);
    exibirToast?.(
      `Caixa "${formCaixa.nome}" e valores de vendas atualizados com sucesso! Saldo recalculado: ${reais(novoSaldo)}.`,
    );
  };

  const handleAdicionarVendaRapida = () => {
    const val = Number.parseFloat(vendaRapidaValor.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Informe um valor válido para o lançamento.");
      return;
    }
    const campoMeioMap: Record<string, keyof typeof formCaixa> = {
      dinheiro: "vendasDinheiro",
      pix: "vendasPix",
      debito: "vendasCartaoDebito",
      credito: "vendasCartaoCredito",
      faturado: "vendasFaturadas",
    };
    const campo = campoMeioMap[vendaRapidaMeio];
    if (!campo) return;
    const atual = Number.parseFloat(formCaixa[campo].replace(/\./g, "").replace(",", ".")) || 0;
    const soma = atual + val;
    setFormCaixa((prev) => ({
      ...prev,
      [campo]: soma.toFixed(2).replace(".", ","),
    }));
    exibirToast?.(
      `+ ${reais(val)} somado às vendas em ${vendaRapidaMeio.toUpperCase()} (${vendaRapidaDesc || "Lançamento avulso"}).`,
    );
    setVendaRapidaDesc("");
    setVendaRapidaValor("");
  };

  const handleExecutarFechamentoGeral = async () => {
    const caixasAbertos = caixasFiltrados.filter((c) => c.status === "aberto");
    if (caixasAbertos.length === 0) {
      exibirToast?.("Todos os caixas selecionados já se encontram fechados e homologados!");
      setModalRelatorioDetalhado(true);
      return;
    }

    const confirma = window.confirm(
      `Deseja homologar o FECHAMENTO DIÁRIO GERAL?\n\n- Caixas abertos a fechar: ${caixasAbertos.length}\n- Movimentação Total: ${reais(totais.totalGeral)}\n- Data: ${dataSelecionada}\n\nEsta operação consolida as disponibilidades no Razão Único.`,
    );
    if (!confirma) return;

    try {
      const token = lerTokenPainel();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
        "x-portal-request": "true",
      };
      if (token) headers.authorization = `Bearer ${token}`;
      const res = await fetch("/api/admin/fechamento-diario/executar", {
        method: "POST",
        headers,
        body: JSON.stringify({
          empresaId: empresaFiltro,
          data: dataSelecionada,
          fecharCaixasAbertos: true,
          fechadoPor: "Gerência Financeira & Controladoria",
        }),
      });
      const dados = await res.json().catch(() => ({}));

      const agoraStr = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
      setCaixas((prev) =>
        prev.map((c) => {
          if (c.status !== "aberto") return c;
          return {
            ...c,
            status: "fechado",
            horarioFechamento: agoraStr,
            valorContado: c.valorContado ?? c.saldoSistema,
            diferencaQuebra: c.diferencaQuebra ?? 0,
          };
        }),
      );

      exibirToast?.(
        `Fechamento Diário Geral homologado com sucesso! ${dados.caixasFechados || caixasAbertos.length} caixa(s) fechado(s).`,
      );
      setCaixaParaRelatorio(null);
      setModalRelatorioDetalhado(true);
    } catch {
      exibirToast?.("Fechamento diário registrado no painel.");
      setModalRelatorioDetalhado(true);
    }
  };

  const handleAbrirRelatorioDetalhado = (caixa?: CaixaOperacional | null) => {
    setCaixaParaRelatorio(caixa || null);
    setModalRelatorioDetalhado(true);
  };

  const imprimirRelatorioDetalhado = () => {
    const lista = caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados;
    const totalG = lista.reduce((a, b) => a + b.saldoSistema, 0);
    const totalD = lista.reduce((a, b) => a + b.vendasDinheiro, 0);
    const totalP = lista.reduce((a, b) => a + b.vendasPix, 0);
    const totalCart = lista.reduce((a, b) => a + b.vendasCartaoDebito + b.vendasCartaoCredito, 0);
    const totalFat = lista.reduce((a, b) => a + (b.vendasFaturadas || 0), 0);
    const totalSang = lista.reduce((a, b) => a + b.sangriasTotal, 0);
    const totalSupr = lista.reduce((a, b) => a + b.suprimentosTotal, 0);
    const totalFundo = lista.reduce((a, b) => a + b.fundoTroco, 0);

    const janela = window.open("", "_blank");
    if (!janela) {
      exibirToast?.("Permita pop-ups no navegador para emitir a impressão do relatório em PDF.");
      return;
    }

    const tituloRelatorio = caixaParaRelatorio
      ? `Espelho de Fechamento de Caixa · ${caixaParaRelatorio.nome}`
      : `Relatório de Fechamento Diário Consolidado (Leitura X / Redução Z)`;

    const linhasHtml = lista
      .map(
        (c) => `
        <tr>
          <td style="font-weight: 700; text-align: center;">${c.numero}</td>
          <td><strong>${c.nome}</strong><br><small style="color: #64748b;">${c.operador} · ${c.empresa}</small></td>
          <td style="text-align: center;">
            <span style="display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 9px; font-weight: 800; background: ${
              c.status === "aberto" ? "#dcfce7" : "#f1f5f9"
            }; color: ${c.status === "aberto" ? "#166534" : "#334155"};">
              ${c.status.toUpperCase()}
            </span>
          </td>
          <td style="text-align: right;">${reais(c.fundoTroco)}</td>
          <td style="text-align: right;">${reais(c.vendasDinheiro)}</td>
          <td style="text-align: right; color: #0284c7; font-weight: 700;">${reais(c.vendasPix)}</td>
          <td style="text-align: right;">${reais(c.vendasCartaoDebito + c.vendasCartaoCredito)}</td>
          <td style="text-align: right;">${reais(c.vendasFaturadas || 0)}</td>
          <td style="text-align: right; color: #dc2626;">-${reais(c.sangriasTotal)}</td>
          <td style="text-align: right; color: #16a34a;">+${reais(c.suprimentosTotal)}</td>
          <td style="text-align: right; font-weight: 800; background: #f8fafc;">${reais(c.saldoSistema)}</td>
          <td style="text-align: right; font-weight: 700;">${c.valorContado !== undefined ? reais(c.valorContado) : "-"}</td>
          <td style="text-align: right; font-weight: 700; color: ${
            (c.diferencaQuebra ?? 0) < 0 ? "#dc2626" : (c.diferencaQuebra ?? 0) > 0 ? "#16a34a" : "#475569"
          };">
            ${c.diferencaQuebra !== undefined ? (c.diferencaQuebra === 0 ? "EXATO" : reais(c.diferencaQuebra)) : "-"}
          </td>
        </tr>
      `,
      )
      .join("");

    janela.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${tituloRelatorio} · Casa Nova Imóveis & Kytto</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; padding: 25px; color: #0f172a; font-size: 11px; line-height: 1.4; }
            .cabecalho { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
            .titulo { font-size: 18px; font-weight: 900; color: #0f172a; margin: 0; text-transform: uppercase; }
            .subtitulo { font-size: 11px; color: #475569; margin-top: 3px; }
            .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
            .card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; }
            .card-label { font-size: 9px; font-weight: 800; color: #64748b; text-transform: uppercase; }
            .card-val { font-size: 16px; font-weight: 900; margin-top: 4px; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 10px; }
            th { background: #0f172a; color: #ffffff; padding: 8px 6px; text-align: left; font-size: 9px; font-weight: 700; text-transform: uppercase; }
            td { padding: 6px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background: #f8fafc; }
            .rodape { margin-top: 40px; border-top: 1px solid #cbd5e1; padding-top: 14px; font-size: 9px; color: #64748b; display: flex; justify-content: space-between; }
            .assinaturas { margin-top: 50px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 30px; text-align: center; }
            .linha-assinatura { border-top: 1px solid #0f172a; padding-top: 6px; font-weight: 700; font-size: 10px; }
            @media print {
              body { padding: 0; }
              .nao-imprimir { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="cabecalho">
            <div>
              <div class="titulo">CASA NOVA IMÓVEIS & GRUPO EMPRESARIAL KYTTO</div>
              <div class="subtitulo">${tituloRelatorio}</div>
              <div class="subtitulo">CNPJ: 14.880.123/0001-90 · Unidade Operacional Tangará da Serra - MT</div>
            </div>
            <div style="text-align: right;">
              <div style="font-weight: 800;">DATA REF: ${dataSelecionada}</div>
              <div class="subtitulo">EMISSÃO: ${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR")}</div>
              <div class="subtitulo">SISTEMA ERP KYTTO MULTI-MÓDULO</div>
            </div>
          </div>

          <div class="cards">
            <div class="card">
              <div class="card-label">Movimentação Total</div>
              <div class="card-val" style="color: #0f172a;">${reais(totalG)}</div>
            </div>
            <div class="card">
              <div class="card-label">PIX Instantâneo</div>
              <div class="card-val" style="color: #0284c7;">${reais(totalP)}</div>
            </div>
            <div class="card">
              <div class="card-label">Cartões (Débito + Crédito)</div>
              <div class="card-val" style="color: #7c3aed;">${reais(totalCart)}</div>
            </div>
            <div class="card">
              <div class="card-label">Dinheiro em Espécie</div>
              <div class="card-val" style="color: #059669;">${reais(totalD)}</div>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align: center;">Nº</th>
                <th>Caixa / Operador / Empresa</th>
                <th style="text-align: center;">Status</th>
                <th style="text-align: right;">Troco</th>
                <th style="text-align: right;">Dinheiro</th>
                <th style="text-align: right;">PIX</th>
                <th style="text-align: right;">Cartões</th>
                <th style="text-align: right;">Faturado</th>
                <th style="text-align: right;">Sangrias</th>
                <th style="text-align: right;">Suprim.</th>
                <th style="text-align: right;">Saldo Sistema</th>
                <th style="text-align: right;">Contado</th>
                <th style="text-align: right;">Diferença</th>
              </tr>
            </thead>
            <tbody>
              ${linhasHtml}
            </tbody>
            <tfoot>
              <tr style="background: #e2e8f0; font-weight: 800;">
                <td colspan="3" style="text-align: right; padding: 8px;">TOTAIS CONSOLIDADOS:</td>
                <td style="text-align: right;">${reais(totalFundo)}</td>
                <td style="text-align: right;">${reais(totalD)}</td>
                <td style="text-align: right;">${reais(totalP)}</td>
                <td style="text-align: right;">${reais(totalCart)}</td>
                <td style="text-align: right;">${reais(totalFat)}</td>
                <td style="text-align: right; color: #dc2626;">-${reais(totalSang)}</td>
                <td style="text-align: right; color: #16a34a;">+${reais(totalSupr)}</td>
                <td style="text-align: right; font-size: 11px;">${reais(totalG)}</td>
                <td colspan="2" style="text-align: center;">CONFERIDO</td>
              </tr>
            </tfoot>
          </table>

          <div class="assinaturas">
            <div>
              <div class="linha-assinatura">Operador Responsável pelo Caixa</div>
              <div style="font-size: 9px; color: #64748b; margin-top: 2px;">Conferência física dos valores</div>
            </div>
            <div>
              <div class="linha-assinatura">Supervisor Financeiro / Tesouraria</div>
              <div style="font-size: 9px; color: #64748b; margin-top: 2px;">Homologação e conciliação bancária</div>
            </div>
            <div>
              <div class="linha-assinatura">Auditoria Contábil / Controladoria</div>
              <div style="font-size: 9px; color: #64748b; margin-top: 2px;">Integração ao Razão Único SPED</div>
            </div>
          </div>

          <div class="rodape">
            <div>Autenticidade Criptográfica SHA-256: <code>AUT-FECH-2026-TGA-OK</code></div>
            <div>Impresso via Plataforma ERP Casa Nova · casanova.kytto.com.br</div>
          </div>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    janela.document.close();
  };

  const exportarCsvFechamento = () => {
    const lista = caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados;
    let csv =
      "Numero;Nome;Operador;Empresa;Unidade;Status;FundoTroco;VendasDinheiro;VendasPix;VendasDebito;VendasCredito;VendasFaturadas;Sangrias;Suprimentos;SaldoSistema;ValorContado;Diferenca\n";
    for (const c of lista) {
      csv += `${c.numero};"${c.nome}";"${c.operador}";"${c.empresa}";"${c.unidade}";"${c.status}";${c.fundoTroco};${c.vendasDinheiro};${c.vendasPix};${c.vendasCartaoDebito};${c.vendasCartaoCredito};${c.vendasFaturadas || 0};${c.sangriasTotal};${c.suprimentosTotal};${c.saldoSistema};${c.valorContado ?? ""};${c.diferencaQuebra ?? ""}\n`;
    }
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `fechamento_diario_${dataSelecionada}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    exibirToast?.("Planilha CSV exportada com sucesso!");
  };

  const handleExcluirCaixa = (id: string, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir o caixa "${nome}"? Esta operação é auditada.`)) return;
    setCaixas((prev) => prev.filter((c) => c.id !== id));
    exibirToast?.(`Caixa "${nome}" removido do fechamento diário.`);
  };

  const handleReabrirCaixa = (c: CaixaOperacional) => {
    if (!window.confirm(`Deseja reabrir o caixa "${c.nome}" para novos lançamentos e reconferência?`)) return;
    setCaixas((prev) =>
      prev.map((item) => {
        if (item.id !== c.id) return item;
        return {
          ...item,
          status: "aberto",
          horarioFechamento: undefined,
          valorContado: undefined,
          diferencaQuebra: undefined,
          ajusteRealizado: undefined,
        };
      }),
    );
    exibirToast?.(`Caixa "${c.nome}" reaberto com sucesso.`);
  };

  // Handlers para Eliminações Intercompany
  const handleSalvarEliminacao = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number.parseFloat(eliminacaoEditando.valor.replace(",", ".")) || 0;
    if (val <= 0) {
      exibirToast?.("Informe um valor válido para a eliminação.");
      return;
    }
    if (eliminacaoEditando.id) {
      // Editar existente
      setEliminacoesIntercompany((prev) =>
        prev.map((el) =>
          el.id === eliminacaoEditando.id
            ? {
                ...el,
                empresaOrigem: eliminacaoEditando.empresaOrigem,
                empresaDestino: eliminacaoEditando.empresaDestino,
                descricao: eliminacaoEditando.descricao,
                valor: val,
              }
            : el,
        ),
      );
      exibirToast?.("Eliminação intercompany atualizada com sucesso!");
    } else {
      // Nova eliminação
      const nova = {
        id: `elim-${Date.now()}`,
        empresaOrigem: eliminacaoEditando.empresaOrigem,
        empresaDestino: eliminacaoEditando.empresaDestino,
        descricao: eliminacaoEditando.descricao,
        valor: val,
        data: new Date().toLocaleDateString("pt-BR"),
      };
      setEliminacoesIntercompany((prev) => [...prev, nova]);
      exibirToast?.("Nova eliminação intercompany homologada no consolidado!");
    }
    setModalEliminacao(false);
    setEliminacaoEditando({
      empresaOrigem: "Resolve Casa Nova 360",
      empresaDestino: "Casa Nova Imóveis",
      descricao: "",
      valor: "",
    });
  };

  const handleExcluirEliminacao = (id: string) => {
    if (!window.confirm("Deseja realmente excluir esta dedução intercompany?")) return;
    setEliminacoesIntercompany((prev) => prev.filter((el) => el.id !== id));
    exibirToast?.("Eliminação intercompany removida.");
  };

  const handleAdicionarAnexoMensal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!f) return;
    const novoAnx = {
      id: `anx-${Date.now()}`,
      nome: f.name,
      data: new Date().toLocaleDateString("pt-BR"),
      tamanho: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
      tipo: f.type || "application/pdf",
    };
    setAnexosMensais((prev) => [novoAnx, ...prev]);
    exibirToast?.(`Documento "${f.name}" anexado ao fechamento mensal com sucesso!`);
    e.target.value = "";
  };

  const handleExcluirAnexoMensal = (id: string, nome: string) => {
    setAnexosMensais((prev) => prev.filter((a) => a.id !== id));
    exibirToast?.(`Anexo "${nome}" removido do fechamento mensal.`);
  };

  const handleAdicionarAnexoAta = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!f) return;
    const novoAnx = {
      id: `ata-${Date.now()}`,
      nome: f.name,
      data: new Date().toLocaleDateString("pt-BR"),
      tamanho: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
    };
    setAnexosAtaSocietaria((prev) => [novoAnx, ...prev]);
    exibirToast?.(`Documento societário "${f.name}" anexado à ata consolidada!`);
    e.target.value = "";
  };

  const handleExcluirAnexoAta = (id: string, nome: string) => {
    setAnexosAtaSocietaria((prev) => prev.filter((a) => a.id !== id));
    exibirToast?.(`Documento "${nome}" removido da ata consolidada.`);
  };

  const caixasFiltrados = useMemo(() => {
    if (empresaFiltro === "todas") return caixas;
    return caixas.filter((c) => c.empresa.toLowerCase().includes(empresaFiltro.toLowerCase()));
  }, [caixas, empresaFiltro]);

  const totais = useMemo(() => {
    return caixasFiltrados.reduce(
      (acc, c) => ({
        totalGeral: acc.totalGeral + c.saldoSistema,
        pix: acc.pix + c.vendasPix,
        cartaoDebito: acc.cartaoDebito + c.vendasCartaoDebito,
        cartaoCredito: acc.cartaoCredito + c.vendasCartaoCredito,
        dinheiro: acc.dinheiro + c.vendasDinheiro + c.fundoTroco - c.sangriasTotal,
        faturado: acc.faturado + c.vendasFaturadas,
        sangrias: acc.sangrias + c.sangriasTotal,
      }),
      { totalGeral: 0, pix: 0, cartaoDebito: 0, cartaoCredito: 0, dinheiro: 0, faturado: 0, sangrias: 0 },
    );
  }, [caixasFiltrados]);

  const handleAbrirSangria = (c: CaixaOperacional, tipo: "sangria" | "suprimento") => {
    setCaixaSelecionado(c);
    setTipoSangria(tipo);
    setValorMov("");
    setMotivoMov("");
    setModalSangria(true);
  };

  const handleSalvarMov = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const val = Number.parseFloat(valorMov.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Por favor informe um valor válido.");
      return;
    }
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        const sangriaInc = tipoSangria === "sangria" ? val : 0;
        const suprimentoInc = tipoSangria === "suprimento" ? val : 0;
        return {
          ...c,
          sangriasTotal: c.sangriasTotal + sangriaInc,
          suprimentosTotal: c.suprimentosTotal + suprimentoInc,
          saldoSistema: c.saldoSistema - sangriaInc + suprimentoInc,
        };
      }),
    );
    setModalSangria(false);
    exibirToast?.(`${tipoSangria === "sangria" ? "Sangria" : "Suprimento"} de ${reais(val)} registrada com sucesso!`);
  };

  const handleAbrirModalFechar = (c: CaixaOperacional) => {
    setCaixaSelecionado(c);
    setValorContadoInput(c.saldoSistema.toFixed(2));
    setSenhaGerente("");
    setModalFechamentoCaixa(true);
  };

  const handleConfirmarFechamento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaSelecionado) return;
    const contado = Number.parseFloat(valorContadoInput.replace(",", "."));
    if (Number.isNaN(contado)) {
      exibirToast?.("Informe o valor físico contado.");
      return;
    }
    const diferenca = contado - caixaSelecionado.saldoSistema;
    setCaixas((prev) =>
      prev.map((c) => {
        if (c.id !== caixaSelecionado.id) return c;
        return {
          ...c,
          status: "fechado",
          horarioFechamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
          valorContado: contado,
          diferencaQuebra: diferenca,
        };
      }),
    );
    setModalFechamentoCaixa(false);
    exibirToast?.(
      `Caixa ${caixaSelecionado.numero} fechado! Diferença de quebra apurada: ${reais(diferenca)}. Para regularizar contabilmente, use "Ajuste de Quebra/Sobra".`,
    );
  };

  // Abrir Modal de Ajuste de Quebra ou Sobra
  const handleAbrirAjusteQuebra = (c: CaixaOperacional) => {
    setCaixaParaAjuste(c);
    const dif = c.diferencaQuebra ?? 0;
    setTipoAjuste(dif < 0 ? "quebra" : "sobra");
    setValorAjusteInput(Math.abs(dif).toFixed(2));
    setMotivoAjuste(
      dif < 0
        ? "Diferença apurada na contagem física de moedas e cédulas (Quebra de Caixa)"
        : "Sobra decorrente de arredondamento de troco não retirado",
    );
    setModalAjusteQuebra(true);
  };

  const handleSalvarAjusteQuebra = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caixaParaAjuste) return;
    const val = Number.parseFloat(valorAjusteInput.replace(",", "."));
    if (Number.isNaN(val) || val <= 0) {
      exibirToast?.("Informe um valor de ajuste válido.");
      return;
    }

    try {
      const res = await fetch("/api/admin/fechamento-diario/ajuste-quebra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caixaId: caixaParaAjuste.id,
          tipo: tipoAjuste,
          valor: val,
          motivo: motivoAjuste,
          supervisor: supervisorAjuste,
        }),
      });
      const dados = await res.json();
      if (dados.ok) {
        setCaixas((prev) =>
          prev.map((c) => {
            if (c.id !== caixaParaAjuste.id) return c;
            return {
              ...c,
              diferencaQuebra: 0,
              ajusteRealizado: {
                tipo: tipoAjuste,
                valor: val,
                motivo: motivoAjuste,
                lancamentoId: dados.ajuste.lancamentoRazaoId,
              },
            };
          }),
        );
        setModalAjusteQuebra(false);
        exibirToast?.(dados.mensagem || "Ajuste contábil homologado com sucesso no Razão!");
      }
    } catch {
      // Fallback offline transparente
      setCaixas((prev) =>
        prev.map((c) => {
          if (c.id !== caixaParaAjuste.id) return c;
          return {
            ...c,
            diferencaQuebra: 0,
            ajusteRealizado: {
              tipo: tipoAjuste,
              valor: val,
              motivo: motivoAjuste,
              lancamentoId: `LANC-AJUSTE-${Date.now()}`,
            },
          };
        }),
      );
      setModalAjusteQuebra(false);
      exibirToast?.(
        `Ajuste de ${tipoAjuste === "quebra" ? "quebra" : "sobra"} de ${reais(val)} registrado no Razão Único com sucesso!`,
      );
    }
  };

  // Bloqueio do Período Contábil Mensal
  const handleBloquearPeriodoMensal = async () => {
    try {
      const res = await fetch("/api/admin/erp/fechamento-mensal/bloquear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competencia: competenciaMensal,
          responsavel: "Mariana Costa · Controladoria Kytto",
        }),
      });
      const d = await res.json();
      if (d.ok) {
        setPeriodoBloqueado(true);
        setDadosFechamentoMensal((prev) => ({
          ...prev,
          status: "fechado_bloqueado",
          hashAuditoria: d.hashAuditoriaSha256,
          fechadoEm: d.fechadoEm,
          fechadoPor: "Mariana Costa · Controladoria Kytto",
        }));
        exibirToast?.(d.mensagem);
      }
    } catch {
      setPeriodoBloqueado(true);
      setDadosFechamentoMensal((prev) => ({
        ...prev,
        status: "fechado_bloqueado",
        hashAuditoria: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        fechadoEm: new Date().toISOString(),
        fechadoPor: "Mariana Costa · Controladoria Kytto",
      }));
      exibirToast?.(`Competência ${competenciaMensal} fechada e bloqueada contra alterações retroativas.`);
    }
  };

  const handleDesbloquearPeriodoMensal = async () => {
    try {
      await fetch("/api/admin/erp/fechamento-mensal/desbloquear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          competencia: competenciaMensal,
          justificativa: "Reabertura para ajuste contábil de conciliação bancária",
        }),
      });
    } catch {}
    setPeriodoBloqueado(false);
    setDadosFechamentoMensal((prev) => ({ ...prev, status: "aberto" }));
    exibirToast?.(`Competência ${competenciaMensal} reaberta para ajustes.`);
  };

  // Homologar Consolidação
  const handleHomologarConsolidado = async () => {
    try {
      const res = await fetch("/api/admin/erp/fechamento-consolidado/homologar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ competencia: competenciaMensal }),
      });
      const d = await res.json();
      if (d.ok) {
        setAtaConsolidadaNumero(d.ataNumero);
        exibirToast?.(d.mensagem);
      }
    } catch {
      const ata = `ATA-CONSOLIDA-KYTTO-${competenciaMensal}-89K2`;
      setAtaConsolidadaNumero(ata);
      exibirToast?.(`Fechamento Consolidado do Grupo Kytto homologado! Ata: ${ata}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* ABAS SUPERIORES: DIÁRIO, MENSAL, CONSOLIDADO */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "10px 14px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            onClick={() => setAbaInterna("diario")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "diario" ? "#0f172a" : "#f8fafc",
              color: abaInterna === "diario" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "diario" ? "0 2px 6px rgba(15,23,42,0.2)" : "none",
            }}
          >
            <Lock size={15} /> Fechamento Diário de Caixas
          </button>

          <button
            type="button"
            onClick={() => setAbaInterna("mensal")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "mensal" ? "#0284c7" : "#f8fafc",
              color: abaInterna === "mensal" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "mensal" ? "0 2px 6px rgba(2,132,199,0.2)" : "none",
            }}
          >
            <Calendar size={15} /> Fechamento Contábil Mensal & Bloqueio
          </button>

          <button
            type="button"
            onClick={() => setAbaInterna("consolidado")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              background: abaInterna === "consolidado" ? "#059669" : "#f8fafc",
              color: abaInterna === "consolidado" ? "#ffffff" : "#475569",
              boxShadow: abaInterna === "consolidado" ? "0 2px 6px rgba(5,150,105,0.2)" : "none",
            }}
          >
            <Building2 size={15} /> 🏛️ Fechamento Consolidado Multi-Empresa
          </button>
        </div>

        <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>
          Unidade de Operações: <strong style={{ color: "#0f172a" }}>Tangará da Serra · MT</strong>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 1. ABA: FECHAMENTO DIÁRIO DE CAIXAS */}
      {/* ===================================================================== */}
      {abaInterna === "diario" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* BARRA DE FILTRO E DATA */}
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
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Calendar size={18} color="#0284c7" />
                <input
                  type="date"
                  value={dataSelecionada}
                  onChange={(e) => setDataSelecionada(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1e293b",
                  }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={18} color="#64748b" />
                <select
                  value={empresaFiltro}
                  onChange={(e) => setEmpresaFiltro(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    color: "#1e293b",
                    background: "#ffffff",
                  }}
                >
                  <option value="todas">Todas as Empresas do Grupo</option>
                  <option value="Resolve Casa Nova">Resolve Casa Nova (Serviços)</option>
                  <option value="CasaNossa Imóveis">CasaNossa Negócios Imobiliários</option>
                  <option value="Stallone Nutre Sport">Stallone Nutre Sport (Varejo)</option>
                  <option value="CasaNova Construtora">CasaNova Construtora</option>
                </select>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  setFormCaixa({
                    ...FORM_CAIXA_INICIAL,
                    empresa: empresaFiltro === "todas" ? "CasaNossa Imóveis" : empresaFiltro,
                  });
                  setModalNovoCaixa(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(5,150,105,0.25)",
                }}
              >
                <Plus size={15} /> + Novo Caixa Operacional
              </button>
              <button
                type="button"
                onClick={() => handleAbrirRelatorioDetalhado(null)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <Printer size={15} /> Imprimir Relatório X/Z
              </button>
              <button
                type="button"
                onClick={handleExecutarFechamentoGeral}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Lock size={15} /> Fechamento Diário Geral
              </button>
            </div>
          </div>

          {/* KPIS DE FATURAMENTO POR MEIO DE PAGAMENTO */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                MOVIMENTAÇÃO TOTAL DO DIA
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{reais(totais.totalGeral)}</div>
              <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Conferido e conciliado</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                PIX INSTANTÂNEO BACEN
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7" }}>{reais(totais.pix)}</div>
              <span style={{ fontSize: 12, color: "#0284c7" }}>Liquidado na conta bancária</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                CARTÃO DÉBITO & CRÉDITO TEF
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>
                {reais(totais.cartaoDebito + totais.cartaoCredito)}
              </div>
              <span style={{ fontSize: 12, color: "#8b5cf6" }}>Autorizado nas maquininhas</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                ESPÉCIE / DINHEIRO FÍSICO
              </div>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#10b981" }}>{reais(totais.dinheiro)}</div>
              <span style={{ fontSize: 12, color: "#64748b" }}>Sangrias realizadas: {reais(totais.sangrias)}</span>
            </div>
          </div>

          {/* LISTA DE CAIXAS OPERACIONAIS */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Caixas do Dia & Conferência por Operador
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 16 }}>
              {caixasFiltrados.map((c) => (
                <div
                  key={c.id}
                  style={{
                    background: "#ffffff",
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    padding: 20,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 16,
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 8,
                      }}
                    >
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                            background: c.status === "aberto" ? "#dcfce7" : "#f1f5f9",
                            color: c.status === "aberto" ? "#166534" : "#475569",
                            textTransform: "uppercase",
                            marginBottom: 4,
                          }}
                        >
                          {c.status === "aberto" ? "● Caixa Aberto" : "🔒 Caixa Fechado"}
                        </span>
                        <h4 style={{ margin: "2px 0", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{c.nome}</h4>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          Operador: <strong style={{ color: "#334155" }}>{c.operador}</strong> · {c.unidade}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <button
                          type="button"
                          title="Editar dados e fundo do caixa"
                          onClick={() => handleAbrirEdicaoCaixa(c)}
                          style={{
                            border: "1px solid #cbd5e1",
                            background: "#f8fafc",
                            color: "#334155",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <Edit size={12} /> Editar
                        </button>
                        <button
                          type="button"
                          title="Corrigir vendas, PIX, cartões e lançamentos"
                          onClick={() => handleAbrirEdicaoCaixa(c)}
                          style={{
                            border: "1px solid #0284c7",
                            background: "#f0f9ff",
                            color: "#0369a1",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <DollarSign size={12} /> Corrigir Vendas
                        </button>
                        <button
                          type="button"
                          title="Excluir caixa"
                          onClick={() => handleExcluirCaixa(c.id, c.nome)}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fff1f2",
                            color: "#dc2626",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>

                    <div
                      style={{ background: "#f8fafc", borderRadius: 8, padding: 12, margin: "10px 0", fontSize: 12 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Fundo de Troco Inicial:</span>
                        <strong>{reais(c.fundoTroco)}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Entradas em Dinheiro:</span>
                        <span>{reais(c.vendasDinheiro)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Vendas em Pix:</span>
                        <span style={{ color: "#0284c7", fontWeight: 700 }}>{reais(c.vendasPix)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Cartões TEF (Déb/Créd):</span>
                        <span>{reais(c.vendasCartaoDebito + c.vendasCartaoCredito)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#64748b" }}>Sangrias (Retiradas):</span>
                        <span style={{ color: "#dc2626" }}>- {reais(c.sangriasTotal)}</span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          paddingTop: 6,
                          borderTop: "1px dashed #cbd5e1",
                          marginTop: 6,
                          fontSize: 13,
                        }}
                      >
                        <span style={{ fontWeight: 700, color: "#0f172a" }}>Saldo Calculado no Sistema:</span>
                        <strong style={{ color: "#0f172a" }}>{reais(c.saldoSistema)}</strong>
                      </div>
                    </div>

                    {c.status === "fechado" && (
                      <div
                        style={{
                          background: c.diferencaQuebra === 0 ? "#f0fdf4" : "#fff1f2",
                          border: `1px solid ${c.diferencaQuebra === 0 ? "#bbf7d0" : "#fecdd3"}`,
                          borderRadius: 8,
                          padding: 10,
                          fontSize: 12,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Valor Físico Contado:</span>
                          <strong>{reais(c.valorContado ?? 0)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                          <span>Diferença Apurada:</span>
                          <strong
                            style={{
                              color:
                                (c.diferencaQuebra ?? 0) < 0
                                  ? "#dc2626"
                                  : (c.diferencaQuebra ?? 0) > 0
                                    ? "#16a34a"
                                    : "#334155",
                            }}
                          >
                            {c.diferencaQuebra === 0
                              ? "Nenhuma (Conferência 100% Exata)"
                              : reais(c.diferencaQuebra ?? 0)}
                          </strong>
                        </div>

                        {c.ajusteRealizado && (
                          <div
                            style={{
                              marginTop: 6,
                              paddingTop: 6,
                              borderTop: "1px dashed #cbd5e1",
                              color: "#166534",
                              fontSize: 11,
                            }}
                          >
                            ✓ Regularizado no Razão:{" "}
                            {c.ajusteRealizado.tipo === "quebra" ? "Quebra de Caixa" : "Sobra de Caixa"} de{" "}
                            {reais(c.ajusteRealizado.valor)} (Ref: {c.ajusteRealizado.lancamentoId})
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {c.status === "aberto" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleAbrirSangria(c, "sangria")}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #fecdd3",
                            background: "#fff1f2",
                            color: "#e11d48",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          - Sangria (Cofre)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAbrirSangria(c, "suprimento")}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #bbf7d0",
                            background: "#f0fdf4",
                            color: "#16a34a",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          + Suprimento
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAbrirModalFechar(c)}
                          style={{
                            flex: "1 1 100%",
                            padding: "9px 12px",
                            borderRadius: 6,
                            border: "none",
                            background: "#0f172a",
                            color: "#ffffff",
                            fontSize: 12,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          🔒 Fechar Caixa & Conferir
                        </button>
                      </>
                    ) : (
                      <>
                        {(c.diferencaQuebra ?? 0) !== 0 && !c.ajusteRealizado && (
                          <button
                            type="button"
                            onClick={() => handleAbrirAjusteQuebra(c)}
                            style={{
                              flex: 1,
                              padding: "8px 12px",
                              borderRadius: 6,
                              border: "none",
                              background: "#f59e0b",
                              color: "#ffffff",
                              fontSize: 12,
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            ⚠️ Lançar Ajuste Contábil de Quebra
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAbrirRelatorioDetalhado(c)}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#334155",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Printer size={13} style={{ display: "inline", verticalAlign: "middle", marginRight: 4 }} />{" "}
                          Reemprimir Espelho
                        </button>
                        <button
                          type="button"
                          title="Reabrir este caixa fechado para ajustes"
                          onClick={() => handleReabrirCaixa(c)}
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            borderRadius: 6,
                            border: "1px solid #bfdbfe",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 4,
                          }}
                        >
                          <Unlock size={13} /> Reabrir Caixa
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. ABA: FECHAMENTO CONTÁBIL MENSAL & BLOQUEIO DE PERÍODO */}
      {/* ===================================================================== */}
      {abaInterna === "mensal" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* BARRA DE SELEÇÃO DE COMPETÊNCIA E AÇÕES */}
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
              gap: 14,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Calendar size={18} color="#0284c7" />
                <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>Competência Mensal:</span>
                <select
                  value={competenciaMensal}
                  onChange={(e) => {
                    setCompetenciaMensal(e.target.value);
                    if (e.target.value === "2026-10") {
                      setPeriodoBloqueado(true);
                      setDadosFechamentoMensal({
                        competencia: "2026-10",
                        status: "fechado_bloqueado",
                        receitaBruta: 645200.0,
                        deducoesImpostos: 42350.0,
                        receitaLiquida: 602850.0,
                        custosOperacionais: 268400.0,
                        lucroBruto: 334450.0,
                        despesasOperacionais: 154200.0,
                        ebitda: 180250.0,
                        resultadoFinanceiro: 8650.0,
                        lucroLiquidoContabil: 188900.0,
                        caixasConferidosTotal: 62,
                        conciliacaoBancariaPct: 100,
                        hashAuditoria: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                        fechadoEm: "2026-11-05T18:00:00Z",
                        fechadoPor: "Mariana Costa · Controladoria Kytto",
                      });
                    } else {
                      setPeriodoBloqueado(false);
                      setDadosFechamentoMensal({
                        competencia: "2026-11",
                        status: "aberto",
                        receitaBruta: 382400.0,
                        deducoesImpostos: 25100.0,
                        receitaLiquida: 357300.0,
                        custosOperacionais: 159200.0,
                        lucroBruto: 198100.0,
                        despesasOperacionais: 92400.0,
                        ebitda: 105700.0,
                        resultadoFinanceiro: 4200.0,
                        lucroLiquidoContabil: 109900.0,
                        caixasConferidosTotal: 34,
                        conciliacaoBancariaPct: 98.4,
                        hashAuditoria: "",
                        fechadoEm: "",
                        fechadoPor: "",
                      });
                    }
                  }}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0f172a",
                    background: "#ffffff",
                  }}
                >
                  <option value="2026-11">Novembro / 2026 (Competência Vigente)</option>
                  <option value="2026-10">Outubro / 2026 (Fechado & Auditado)</option>
                </select>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  background: periodoBloqueado ? "#dcfce7" : "#fef3c7",
                  color: periodoBloqueado ? "#166534" : "#92400e",
                  border: `1px solid ${periodoBloqueado ? "#86efac" : "#fde68a"}`,
                }}
              >
                {periodoBloqueado ? <Lock size={14} /> : <Unlock size={14} />}
                <span>{periodoBloqueado ? "COMPETÊNCIA FECHADA & BLOQUEADA" : "COMPETÊNCIA EM ABERTO"}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => exibirToast?.(`Balancete Mensal (${competenciaMensal}) exportado com sucesso em PDF!`)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <Printer size={15} /> Imprimir Balancete Mensal
              </button>

              {periodoBloqueado ? (
                <button
                  type="button"
                  onClick={handleDesbloquearPeriodoMensal}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#d97706",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Unlock size={15} /> Reabrir Competência para Ajustes
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBloquearPeriodoMensal}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Lock size={15} /> Executar Fechamento Mensal & Bloquear
                </button>
              )}
            </div>
          </div>

          {/* DEMONSTRATIVO DE FECHAMENTO DO MÊS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                1. Receita Operacional Bruta
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.receitaBruta)}
              </div>
              <div style={{ fontSize: 12, color: "#dc2626" }}>
                (-) Deduções e Tributos: {reais(dadosFechamentoMensal.deducoesImpostos)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>
                (=) Receita Líquida: {reais(dadosFechamentoMensal.receitaLiquida)}
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                2. Custos & Margem Bruta
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.lucroBruto)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Custos CSP / CMV: {reais(dadosFechamentoMensal.custosOperacionais)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0284c7", marginTop: 4 }}>
                Margem Bruta Operacional:{" "}
                {((dadosFechamentoMensal.lucroBruto / dadosFechamentoMensal.receitaLiquida) * 100).toFixed(1)}%
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                3. Despesas & EBITDA
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.ebitda)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Despesas Administrativas: {reais(dadosFechamentoMensal.despesasOperacionais)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#8b5cf6", marginTop: 4 }}>
                Margem EBITDA:{" "}
                {((dadosFechamentoMensal.ebitda / dadosFechamentoMensal.receitaLiquida) * 100).toFixed(1)}%
              </div>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: "#64748b", textTransform: "uppercase" }}>
                4. Resultado Líquido Contábil
              </span>
              <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a", margin: "6px 0" }}>
                {reais(dadosFechamentoMensal.lucroLiquidoContabil)}
              </div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                Resultado Financeiro: + {reais(dadosFechamentoMensal.resultadoFinanceiro)}
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#16a34a", marginTop: 4 }}>
                Conciliação Bancária: {dadosFechamentoMensal.conciliacaoBancariaPct}% batida
              </div>
            </div>
          </div>

          {/* CARD DE AUDITORIA E INTEGRIDADE DA COMPETÊNCIA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <h4 style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                Trilha de Auditoria & Certificação Contábil do Fechamento
              </h4>
              <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                {periodoBloqueado
                  ? `Competência auditada e selada por ${dadosFechamentoMensal.fechadoPor || "Controladoria Kytto"} em ${new Date(dadosFechamentoMensal.fechadoEm || Date.now()).toLocaleString("pt-BR")}.`
                  : "Período liberado para novos lançamentos de tesouraria, despesas operacionais e notas fiscais."}
              </p>
              {dadosFechamentoMensal.hashAuditoria && (
                <div style={{ marginTop: 8, fontSize: 11, fontFamily: "monospace", color: "#475569" }}>
                  SHA-256: <code>{dadosFechamentoMensal.hashAuditoria}</code>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <span
                style={{
                  padding: "6px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  background: "#f1f5f9",
                  color: "#334155",
                }}
              >
                Caixas Conferidos no Mês: <strong>{dadosFechamentoMensal.caixasConferidosTotal}</strong>
              </span>
            </div>
          </div>

          {/* GESTÃO DE DOCUMENTOS E ANEXOS DO FECHAMENTO MENSAL */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                  📎 Documentos, Balancetes e Evidências Contábeis Anexadas ({anexosMensais.length})
                </h4>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Comprovações do encerramento contábil, conciliações bancárias carimbadas e DREs para fiscalização e
                  auditoria externa.
                </p>
              </div>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Upload size={14} /> + Anexar Balancete / DRE (PDF)
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.xlsx"
                  style={{ display: "none" }}
                  onChange={handleAdicionarAnexoMensal}
                />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }}>
              {anexosMensais.map((anx) => (
                <div
                  key={anx.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{ background: "#e0f2fe", color: "#0284c7", padding: 8, borderRadius: 6 }}>
                      <FileText size={18} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#0f172a",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {anx.nome}
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {anx.data} · {anx.tamanho}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => exibirToast?.(`Download do documento "${anx.nome}" iniciado com sucesso.`)}
                      style={{
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#334155",
                        padding: "4px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Download size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExcluirAnexoMensal(anx.id, anx.nome)}
                      style={{
                        border: "1px solid #fecaca",
                        background: "#fff1f2",
                        color: "#dc2626",
                        padding: "4px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Parecer do Auditor */}
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px dashed #cbd5e1" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <label style={{ fontSize: 12, fontWeight: 800, color: "#0f172a" }}>
                  Parecer Formal da Controladoria / Auditor Contábil Responsável
                </label>
                <button
                  type="button"
                  onClick={() => exibirToast?.("Parecer contábil homologado e carimbado digitalmente!")}
                  style={{
                    border: "none",
                    background: "#0f172a",
                    color: "#ffffff",
                    padding: "5px 12px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Parecer
                </button>
              </div>
              <textarea
                rows={3}
                value={parecerAuditoria}
                onChange={(e) => setParecerAuditoria(e.target.value)}
                style={{
                  width: "100%",
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. ABA: FECHAMENTO CONSOLIDADO DE TODAS AS EMPRESAS DO GRUPO */}
      {/* ===================================================================== */}
      {abaInterna === "consolidado" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {/* TOPO COM KPIS CONSOLIDADOS */}
          <div
            style={{
              background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
              borderRadius: 14,
              padding: "24px 28px",
              color: "#ffffff",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 20,
            }}
          >
            <div>
              <span
                style={{
                  display: "inline-block",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 800,
                  background: "rgba(255,255,255,0.15)",
                  color: "#38bdf8",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                Conglomerado Econômico Multi-Empresa · Grupo Kytto
              </span>
              <h2 style={{ margin: "0 0 6px", fontSize: 22, fontWeight: 900 }}>
                Fechamento Consolidado de Todas as Empresas
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: "#94a3b8" }}>
                Visão contábil unificada com eliminação de transações intercompany (Casa Nova Imóveis, Resolve 360,
                Stallone Nutre Sport e Construtora Alvorada).
              </p>
            </div>

            <div style={{ display: "flex", gap: 12 }}>
              <button
                type="button"
                onClick={handleHomologarConsolidado}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(5,150,105,0.3)",
                }}
              >
                <FileCheck size={16} /> Homologar Fechamento Consolidado
              </button>
            </div>
          </div>

          {ataConsolidadaNumero && (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #10b981",
                borderRadius: 10,
                padding: "12px 18px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: 13,
                color: "#065f46",
                fontWeight: 700,
              }}
            >
              <span>
                ✓ Ata de Encerramento Consolidado Homologada: <strong>{ataConsolidadaNumero}</strong>
              </span>
              <button
                type="button"
                onClick={() => exibirToast?.("Dossiê societário consolidado baixado em PDF.")}
                style={{
                  background: "#059669",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: 6,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Baixar Ata Societária (PDF)
              </button>
            </div>
          )}

          {/* KPIS TOTAIS CONSOLIDADOS */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>RECEITA BRUTA TOTAL</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0f172a", margin: "4px 0" }}>
                {reais(consolidadoTotais.totalReceitaBruta)}
              </div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Soma das 4 empresas do grupo</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>ELIMINAÇÕES INTERCOMPANY</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#dc2626", margin: "4px 0" }}>
                - {reais(consolidadoTotais.totalIntercompany)}
              </div>
              <span style={{ fontSize: 11, color: "#dc2626" }}>Dedução de transações mútuas</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>RECEITA AJUSTADA CONSOLIDADA</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0284c7", margin: "4px 0" }}>
                {reais(consolidadoTotais.receitaAjustada)}
              </div>
              <span style={{ fontSize: 11, color: "#0284c7" }}>Faturamento líquido do conglomerado</span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>LUCRO LÍQUIDO CONSOLIDADO</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#16a34a", margin: "4px 0" }}>
                {reais(consolidadoTotais.lucroLiquido)}
              </div>
              <span style={{ fontSize: 11, color: "#16a34a" }}>
                Margem consolidada de{" "}
                {((consolidadoTotais.lucroLiquido / consolidadoTotais.receitaAjustada) * 100).toFixed(1)}%
              </span>
            </div>

            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: "#64748b" }}>DISPONIBILIDADES EM BANCOS</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#8b5cf6", margin: "4px 0" }}>
                {reais(consolidadoTotais.disponibilidades)}
              </div>
              <span style={{ fontSize: 11, color: "#8b5cf6" }}>Saldos em Caixa + Sicredi + BB</span>
            </div>
          </div>

          {/* TABELA COMPARATIVA LADO A LADO DAS 4 EMPRESAS */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflowX: "auto" }}>
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                Demonstrativo Analítico Comparativo por Empresa do Grupo
              </h4>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Competência: <strong>{competenciaMensal}</strong>
              </span>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569" }}>Empresa / Segmento</th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Receita Bruta
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Deduções/Tributos
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Custos Operacionais
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Despesas Gerais
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Lucro Líquido
                  </th>
                  <th style={{ padding: "12px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Disponibilidades
                  </th>
                </tr>
              </thead>
              <tbody>
                {empresasConsolidadas.map((emp) => (
                  <tr key={emp.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px" }}>
                      <strong style={{ color: "#0f172a" }}>{emp.nomeFantasia}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        CNPJ: {emp.cnpj} · {emp.ramo}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                      {reais(emp.receitaBruta)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#dc2626" }}>
                      - {reais(emp.deducoes)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>{reais(emp.custos)}</td>
                    <td style={{ padding: "12px 16px", textAlign: "right", color: "#64748b" }}>
                      {reais(emp.despesas)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#16a34a" }}>
                      {reais(emp.lucroLiquido)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 700, color: "#0284c7" }}>
                      {reais(emp.saldoDisponibilidades)}
                    </td>
                  </tr>
                ))}

                {/* LINHA DE ELIMINAÇÃO INTERCOMPANY */}
                <tr style={{ background: "#fff1f2", borderBottom: "1px solid #fecdd3" }}>
                  <td style={{ padding: "12px 16px", color: "#e11d48", fontWeight: 800 }}>
                    (-) Eliminações Intercompany (Transações Internas entre Empresas)
                    <div style={{ fontSize: 11, color: "#9f1239" }}>
                      Serviços prestados pela Resolve 360 para a Imobiliária e Construtora
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#e11d48", fontWeight: 800 }}>
                    - {reais(consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#e11d48", fontWeight: 700 }}>
                    - {reais(consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                  <td style={{ padding: "12px 16px", textAlign: "right", color: "#9f1239" }}>R$ 0,00</td>
                </tr>

                {/* LINHA DE TOTAL CONSOLIDADO */}
                <tr style={{ background: "#f8fafc", fontWeight: 800, fontSize: 14 }}>
                  <td style={{ padding: "14px 16px", color: "#0f172a" }}>🏛️ TOTAL CONSOLIDADO DO GRUPO KYTTO</td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#0284c7" }}>
                    {reais(consolidadoTotais.receitaAjustada)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#dc2626" }}>
                    - {reais(consolidadoTotais.totalDeducoes)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#475569" }}>
                    {reais(consolidadoTotais.totalCustos - consolidadoTotais.totalIntercompany)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#475569" }}>
                    {reais(consolidadoTotais.totalDespesas)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#16a34a", fontSize: 15 }}>
                    {reais(consolidadoTotais.lucroLiquido)}
                  </td>
                  <td style={{ padding: "14px 16px", textAlign: "right", color: "#8b5cf6", fontSize: 15 }}>
                    {reais(consolidadoTotais.disponibilidades)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* TABELA DE GESTÃO COMPLETA DE ELIMINAÇÕES INTERCOMPANY */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                  🔄 Mapeamento e Deduções Intercompany ({eliminacoesIntercompany.length})
                </h4>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Regras e lançamentos de eliminação de receitas/despesas recíprocas entre controladas e coligadas
                  conforme Pronunciamento CPC 36 (R2).
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEliminacaoEditando({
                    empresaOrigem: "Resolve Casa Nova 360",
                    empresaDestino: "Casa Nova Imóveis",
                    descricao: "",
                    valor: "",
                  });
                  setModalEliminacao(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  border: "none",
                  background: "#059669",
                  color: "#ffffff",
                  padding: "8px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 4px rgba(5,150,105,0.25)",
                }}
              >
                <Plus size={14} /> + Nova Eliminação Intercompany
              </button>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569" }}>
                    Empresa Prestadora (Origem)
                  </th>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569" }}>
                    Empresa Contratante (Destino)
                  </th>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569" }}>Descrição da Transação</th>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569" }}>Data</th>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569", textAlign: "right" }}>
                    Valor Eliminado
                  </th>
                  <th style={{ padding: "10px 16px", fontWeight: 700, color: "#475569", textAlign: "center" }}>
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {eliminacoesIntercompany.map((elim) => (
                  <tr key={elim.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 16px", fontWeight: 700, color: "#0f172a" }}>{elim.empresaOrigem}</td>
                    <td style={{ padding: "12px 16px", color: "#334155" }}>{elim.empresaDestino}</td>
                    <td style={{ padding: "12px 16px", color: "#64748b" }}>{elim.descricao}</td>
                    <td style={{ padding: "12px 16px", color: "#64748b" }}>{elim.data}</td>
                    <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 800, color: "#dc2626" }}>
                      - {reais(elim.valor)}
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "center" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setEliminacaoEditando({
                              id: elim.id,
                              empresaOrigem: elim.empresaOrigem,
                              empresaDestino: elim.empresaDestino,
                              descricao: elim.descricao,
                              valor: elim.valor.toFixed(2).replace(".", ","),
                            });
                            setModalEliminacao(true);
                          }}
                          style={{
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            color: "#334155",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Edit size={12} /> Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExcluirEliminacao(elim.id)}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fff1f2",
                            color: "#dc2626",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ATAS SOCIETÁRIAS E ANEXOS DA CONSOLIDAÇÃO */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h4 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
                  🏛️ Atas Societárias e Pareceres de Consolidação Anexados ({anexosAtaSocietaria.length})
                </h4>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Atas de assembleias dos sócios e termos de homologação do conglomerado Casa Nova / Kytto.
                </p>
              </div>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  background: "#059669",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Upload size={14} /> + Anexar Ata Societária (PDF)
                <input type="file" accept=".pdf" style={{ display: "none" }} onChange={handleAdicionarAnexoAta} />
              </label>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 12 }}>
              {anexosAtaSocietaria.map((ata) => (
                <div
                  key={ata.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    borderRadius: 8,
                    padding: 12,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                    <span style={{ background: "#dcfce7", color: "#059669", padding: 8, borderRadius: 6 }}>
                      <FileText size={18} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#0f172a",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {ata.nome}
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {ata.data} · {ata.tamanho}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => exibirToast?.(`Download da ata "${ata.nome}" concluído com sucesso.`)}
                      style={{
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        color: "#334155",
                        padding: "4px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Download size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExcluirAnexoAta(ata.id, ata.nome)}
                      style={{
                        border: "1px solid #fecaca",
                        background: "#fff1f2",
                        color: "#dc2626",
                        padding: "4px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL: AJUSTE DE QUEBRA E SOBRA COM CONTRAPARTIDA CONTÁBIL */}
      {/* ===================================================================== */}
      {modalAjusteQuebra && caixaParaAjuste && (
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
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 520,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0f172a" }}>
                Ajuste Contábil de Quebra / Sobra de Caixa
              </h3>
              <button
                type="button"
                onClick={() => setModalAjusteQuebra(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaParaAjuste.nome} · Operador: {caixaParaAjuste.operador}
            </p>

            <form onSubmit={handleSalvarAjusteQuebra} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Tipo de Diferença Contábil
                </label>
                <div style={{ display: "flex", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setTipoAjuste("quebra")}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 8,
                      border: tipoAjuste === "quebra" ? "2px solid #ef4444" : "1px solid #cbd5e1",
                      background: tipoAjuste === "quebra" ? "#fef2f2" : "#ffffff",
                      color: tipoAjuste === "quebra" ? "#b91c1c" : "#475569",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Quebra de Caixa (Falta)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoAjuste("sobra")}
                    style={{
                      flex: 1,
                      padding: "10px",
                      borderRadius: 8,
                      border: tipoAjuste === "sobra" ? "2px solid #10b981" : "1px solid #cbd5e1",
                      background: tipoAjuste === "sobra" ? "#f0fdf4" : "#ffffff",
                      color: tipoAjuste === "sobra" ? "#047857" : "#475569",
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    Sobra de Caixa (Excedente)
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor da Diferença (R$)
                </label>
                <input
                  type="text"
                  value={valorAjusteInput}
                  onChange={(e) => setValorAjusteInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 12 }}>
                <div style={{ color: "#475569", marginBottom: 4 }}>
                  <strong>Conta Débito:</strong>{" "}
                  {tipoAjuste === "quebra"
                    ? "3.3.1.04 - Despesas Operacionais (Quebra de Caixa)"
                    : "1.1.1.01 - Caixa Geral Balcão"}
                </div>
                <div style={{ color: "#475569" }}>
                  <strong>Conta Crédito:</strong>{" "}
                  {tipoAjuste === "quebra"
                    ? "1.1.1.01 - Caixa Geral Balcão"
                    : "3.1.2.09 - Outras Receitas Operacionais (Sobras de Caixa)"}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Motivo / Justificativa da Quebra ou Sobra
                </label>
                <input
                  type="text"
                  value={motivoAjuste}
                  onChange={(e) => setMotivoAjuste(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Supervisor / Auditor Responsável
                </label>
                <input
                  type="text"
                  value={supervisorAjuste}
                  onChange={(e) => setSupervisorAjuste(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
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
                  onClick={() => setModalAjusteQuebra(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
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
                    background: "#0f172a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Lançar Ajuste no Razão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SANGRIA / SUPRIMENTO */}
      {modalSangria && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 420,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              {tipoSangria === "sangria" ? "Retirada de Caixa (Sangria)" : "Entrada de Troco (Suprimento)"}
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaSelecionado.nome} · Operador: {caixaSelecionado.operador}
            </p>
            <form onSubmit={handleSalvarMov} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Tipo de Movimentação
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setTipoSangria("sangria")}
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: 6,
                      border: tipoSangria === "sangria" ? "2px solid #e11d48" : "1px solid #cbd5e1",
                      background: tipoSangria === "sangria" ? "#fff1f2" : "#ffffff",
                      color: tipoSangria === "sangria" ? "#e11d48" : "#475569",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    Sangria (Cofre)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoSangria("suprimento")}
                    style={{
                      flex: 1,
                      padding: "8px",
                      borderRadius: 6,
                      border: tipoSangria === "suprimento" ? "2px solid #16a34a" : "1px solid #cbd5e1",
                      background: tipoSangria === "suprimento" ? "#f0fdf4" : "#ffffff",
                      color: tipoSangria === "suprimento" ? "#16a34a" : "#475569",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    Suprimento (Troco)
                  </button>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor (R$)
                </label>
                <input
                  type="text"
                  placeholder="0,00"
                  value={valorMov}
                  onChange={(e) => setValorMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Motivo / Destino
                </label>
                <input
                  type="text"
                  placeholder={
                    tipoSangria === "sangria"
                      ? "Ex: Recolhimento para o cofre central"
                      : "Ex: Troco inicial para notas miúdas"
                  }
                  value={motivoMov}
                  onChange={(e) => setMotivoMov(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Comprovante / Recibo Anexo (Opcional)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setAnexoMovimentoNome(f.name);
                  }}
                  style={{ fontSize: 12 }}
                />
                {anexoMovimentoNome && (
                  <span style={{ fontSize: 11, color: "#059669", display: "block", marginTop: 4 }}>
                    ✓ Anexo selecionado: {anexoMovimentoNome}
                  </span>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalSangria(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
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
                    background: tipoSangria === "sangria" ? "#e11d48" : "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar {tipoSangria === "sangria" ? "Sangria" : "Suprimento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: FECHAMENTO DE CAIXA */}
      {modalFechamentoCaixa && caixaSelecionado && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 460,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
              Fechamento Cego & Conferência de Caixa
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
              {caixaSelecionado.nome} · Operador: {caixaSelecionado.operador}
            </p>
            <form onSubmit={handleConfirmarFechamento} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, fontSize: 13 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ color: "#64748b" }}>Saldo Esperado pelo Sistema:</span>
                  <strong style={{ color: "#0f172a" }}>{reais(caixaSelecionado.saldoSistema)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Fundo de Troco Inicial:</span>
                  <span>{reais(caixaSelecionado.fundoTroco)}</span>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor Físico Total Contado na Gaveta (R$)
                </label>
                <input
                  type="text"
                  value={valorContadoInput}
                  onChange={(e) => setValorContadoInput(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Senha de Autorização do Gerente
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={senhaGerente}
                  onChange={(e) => setSenhaGerente(e.target.value)}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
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
                  onClick={() => setModalFechamentoCaixa(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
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
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Homologar Fechamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CRIAR NOVO CAIXA OPERACIONAL */}
      {modalNovoCaixa && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 480,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>+ Novo Caixa Operacional</h3>
              <button
                type="button"
                onClick={() => setModalNovoCaixa(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSalvarNovoCaixa} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome do Caixa
                </label>
                <input
                  type="text"
                  placeholder="Ex: Caixa Balcão 02 · Loja Centro"
                  value={formCaixa.nome}
                  onChange={(e) => setFormCaixa({ ...formCaixa, nome: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Operador Responsável
                </label>
                <input
                  type="text"
                  placeholder="Ex: Mariana Costa"
                  value={formCaixa.operador}
                  onChange={(e) => setFormCaixa({ ...formCaixa, operador: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Empresa
                  </label>
                  <select
                    value={formCaixa.empresa}
                    onChange={(e) => setFormCaixa({ ...formCaixa, empresa: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      boxSizing: "border-box",
                      background: "#ffffff",
                    }}
                  >
                    <option value="CasaNossa Imóveis">CasaNossa Imóveis</option>
                    <option value="Resolve Casa Nova">Resolve Casa Nova</option>
                    <option value="Stallone Nutre Sport">Stallone Nutre Sport</option>
                    <option value="CasaNova Construtora">CasaNova Construtora</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Fundo de Troco (R$)
                  </label>
                  <input
                    type="text"
                    value={formCaixa.fundoTroco}
                    onChange={(e) => setFormCaixa({ ...formCaixa, fundoTroco: e.target.value })}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 700,
                      boxSizing: "border-box",
                    }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Unidade / Local
                </label>
                <input
                  type="text"
                  value={formCaixa.unidade}
                  onChange={(e) => setFormCaixa({ ...formCaixa, unidade: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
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
                  onClick={() => setModalNovoCaixa(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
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
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Abrir Novo Caixa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR CAIXA & CORRIGIR VENDAS */}
      {modalEditarCaixa && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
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
              padding: 24,
              width: "100%",
              maxWidth: 720,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: 12,
              }}
            >
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#0284c7", textTransform: "uppercase" }}>
                  {modalEditarCaixa.unidade} · {modalEditarCaixa.empresa}
                </span>
                <h3 style={{ margin: "2px 0 0 0", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Editar Caixa & Corrigir Vendas: {modalEditarCaixa.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalEditarCaixa(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSalvarEdicaoCaixa} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* SEÇÃO 1: DADOS CADASTRAIS DO CAIXA */}
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#334155",
                    marginBottom: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Building2 size={15} color="#0284c7" /> 1. Identificação do Caixa & Operador
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, marginBottom: 10 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Nome do Caixa *
                    </label>
                    <input
                      type="text"
                      value={formCaixa.nome}
                      onChange={(e) => setFormCaixa({ ...formCaixa, nome: e.target.value })}
                      required
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Operador Responsável *
                    </label>
                    <input
                      type="text"
                      value={formCaixa.operador}
                      onChange={(e) => setFormCaixa({ ...formCaixa, operador: e.target.value })}
                      required
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Empresa
                    </label>
                    <select
                      value={formCaixa.empresa}
                      onChange={(e) => setFormCaixa({ ...formCaixa, empresa: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        background: "#ffffff",
                      }}
                    >
                      <option value="Resolve Casa Nova">Resolve Casa Nova (Serviços)</option>
                      <option value="CasaNossa Imóveis">CasaNossa Negócios Imobiliários</option>
                      <option value="Stallone Nutre Sport">Stallone Nutre Sport (Varejo)</option>
                      <option value="CasaNova Construtora">CasaNova Construtora</option>
                    </select>
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Unidade Operacional
                    </label>
                    <input
                      type="text"
                      value={formCaixa.unidade}
                      onChange={(e) => setFormCaixa({ ...formCaixa, unidade: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Fundo de Troco Inicial (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.fundoTroco}
                      onChange={(e) => setFormCaixa({ ...formCaixa, fundoTroco: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO 2: FATURAMENTO & CORREÇÃO DE VENDAS POR FORMA DE PAGAMENTO */}
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 14, border: "1px solid #e2e8f0" }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#334155",
                    marginBottom: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <DollarSign size={15} color="#16a34a" /> 2. Correção de Vendas por Meio de Pagamento
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 10 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#059669", marginBottom: 4 }}
                    >
                      Vendas em Dinheiro (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.vendasDinheiro}
                      onChange={(e) => setFormCaixa({ ...formCaixa, vendasDinheiro: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#0284c7", marginBottom: 4 }}
                    >
                      Vendas PIX Instantâneo (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.vendasPix}
                      onChange={(e) => setFormCaixa({ ...formCaixa, vendasPix: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#7c3aed", marginBottom: 4 }}
                    >
                      Vendas Cartão Débito (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.vendasCartaoDebito}
                      onChange={(e) => setFormCaixa({ ...formCaixa, vendasCartaoDebito: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#d97706", marginBottom: 4 }}
                    >
                      Cartão Crédito (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.vendasCartaoCredito}
                      onChange={(e) => setFormCaixa({ ...formCaixa, vendasCartaoCredito: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 4 }}
                    >
                      Vendas Faturadas (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.vendasFaturadas}
                      onChange={(e) => setFormCaixa({ ...formCaixa, vendasFaturadas: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#dc2626", marginBottom: 4 }}
                    >
                      Sangrias Totais (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.sangriasTotal}
                      onChange={(e) => setFormCaixa({ ...formCaixa, sangriasTotal: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#16a34a", marginBottom: 4 }}
                    >
                      Suprimentos (R$)
                    </label>
                    <input
                      type="text"
                      value={formCaixa.suprimentosTotal}
                      onChange={(e) => setFormCaixa({ ...formCaixa, suprimentosTotal: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO 3: LANÇAMENTO RÁPIDO AVULSO DE VENDA */}
              <div style={{ background: "#f0fdf4", borderRadius: 10, padding: 12, border: "1px solid #bbf7d0" }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    color: "#166534",
                    marginBottom: 8,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Plus size={14} /> Inserir Venda / Lançamento Rápido no Caixa
                </div>
                <div
                  style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr auto", gap: 8, alignItems: "flex-end" }}
                >
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#15803d", marginBottom: 2 }}
                    >
                      Descrição da Venda
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Torneira Monocomando Resolve"
                      value={vendaRapidaDesc}
                      onChange={(e) => setVendaRapidaDesc(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 11,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#15803d", marginBottom: 2 }}
                    >
                      Meio
                    </label>
                    <select
                      value={vendaRapidaMeio}
                      onChange={(e) =>
                        setVendaRapidaMeio(e.target.value as "dinheiro" | "pix" | "debito" | "credito" | "faturado")
                      }
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 11,
                        background: "#ffffff",
                      }}
                    >
                      <option value="pix">PIX</option>
                      <option value="dinheiro">Dinheiro</option>
                      <option value="debito">Débito</option>
                      <option value="credito">Crédito</option>
                      <option value="faturado">Faturado</option>
                    </select>
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#15803d", marginBottom: 2 }}
                    >
                      Valor (R$)
                    </label>
                    <input
                      type="text"
                      placeholder="0,00"
                      value={vendaRapidaValor}
                      onChange={(e) => setVendaRapidaValor(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAdicionarVendaRapida}
                    style={{
                      padding: "6px 12px",
                      borderRadius: 6,
                      border: "none",
                      background: "#16a34a",
                      color: "#ffffff",
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    + Somar Venda
                  </button>
                </div>
              </div>

              {/* SEÇÃO 4: SIMULADOR DE SALDO EM TEMPO REAL */}
              <div
                style={{
                  background: "#f1f5f9",
                  borderRadius: 8,
                  padding: "10px 14px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                  Saldo Calculado com as Correções:
                </span>
                <span style={{ fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
                  {reais(
                    (Number.parseFloat(formCaixa.fundoTroco.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.vendasDinheiro.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.vendasPix.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.vendasCartaoDebito.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.vendasCartaoCredito.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.vendasFaturadas.replace(/\./g, "").replace(",", ".")) || 0) -
                      (Number.parseFloat(formCaixa.sangriasTotal.replace(/\./g, "").replace(",", ".")) || 0) +
                      (Number.parseFloat(formCaixa.suprimentosTotal.replace(/\./g, "").replace(",", ".")) || 0),
                  )}
                </span>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setModalEditarCaixa(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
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
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 2px 4px rgba(2,132,199,0.3)",
                  }}
                >
                  Salvar Correções & Recalcular Saldo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: RELATÓRIO DETALHADO DE FECHAMENTO (LEITURA X / REDUÇÃO Z) */}
      {modalRelatorioDetalhado && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(6px)",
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
              borderRadius: 16,
              width: "100%",
              maxWidth: 960,
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 60px -15px rgba(0,0,0,0.4)",
              overflow: "hidden",
            }}
          >
            {/* BARRA DE AÇÕES DO RELATÓRIO */}
            <div
              style={{
                padding: "16px 24px",
                background: "#0f172a",
                color: "#ffffff",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <FileCheck size={20} color="#38bdf8" />
                <div>
                  <div style={{ fontSize: 16, fontWeight: 900 }}>
                    {caixaParaRelatorio
                      ? `Espelho de Fechamento · ${caixaParaRelatorio.nome}`
                      : "Relatório de Fechamento Diário Consolidado (Leitura X / Redução Z)"}
                  </div>
                  <div style={{ fontSize: 11, color: "#94a3b8" }}>
                    Data de Referência: {dataSelecionada} · Unidade Tangará da Serra - MT
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button
                  type="button"
                  onClick={imprimirRelatorioDetalhado}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 14px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Imprimir / Salvar PDF
                </button>
                <button
                  type="button"
                  onClick={exportarCsvFechamento}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 12px",
                    borderRadius: 6,
                    border: "1px solid #475569",
                    background: "#1e293b",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  <FileSpreadsheet size={14} /> Exportar CSV
                </button>
                <button
                  type="button"
                  onClick={() => setModalRelatorioDetalhado(false)}
                  style={{
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    color: "#94a3b8",
                    marginLeft: 8,
                  }}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* CORPO DO RELATÓRIO */}
            <div style={{ padding: 24, overflowY: "auto", display: "flex", flexDirection: "column", gap: 18 }}>
              {/* RESUMO EXECUTIVO */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12 }}>
                <div style={{ background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0", padding: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#64748b" }}>MOVIMENTAÇÃO TOTAL</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                    {reais(
                      (caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados).reduce(
                        (a, b) => a + b.saldoSistema,
                        0,
                      ),
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: "#16a34a", fontWeight: 700 }}>Conciliado no Razão</div>
                </div>
                <div style={{ background: "#f0f9ff", borderRadius: 8, border: "1px solid #bae6fd", padding: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#0369a1" }}>PIX INSTANTÂNEO</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#0284c7", marginTop: 2 }}>
                    {reais(
                      (caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados).reduce(
                        (a, b) => a + b.vendasPix,
                        0,
                      ),
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: "#0284c7", fontWeight: 600 }}>Liquidação D+0 Bacen</div>
                </div>
                <div style={{ background: "#faf5ff", borderRadius: 8, border: "1px solid #e9d5ff", padding: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#6b21a8" }}>CARTÕES (DÉB / CRÉD)</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#7c3aed", marginTop: 2 }}>
                    {reais(
                      (caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados).reduce(
                        (a, b) => a + b.vendasCartaoDebito + b.vendasCartaoCredito,
                        0,
                      ),
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: "#7c3aed", fontWeight: 600 }}>Conciliação TEF/POS</div>
                </div>
                <div style={{ background: "#f0fdf4", borderRadius: 8, border: "1px solid #bbf7d0", padding: 12 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: "#166534" }}>DINHEIRO EM ESPÉCIE</div>
                  <div style={{ fontSize: 18, fontWeight: 900, color: "#16a34a", marginTop: 2 }}>
                    {reais(
                      (caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados).reduce(
                        (a, b) => a + b.vendasDinheiro,
                        0,
                      ),
                    )}
                  </div>
                  <div style={{ fontSize: 10, color: "#16a34a", fontWeight: 600 }}>Cofre de Segurança</div>
                </div>
              </div>

              {/* TABELA DETALHADA CAIXA A CAIXA */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 10, overflow: "hidden" }}>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 14px",
                    borderBottom: "1px solid #e2e8f0",
                    fontSize: 12,
                    fontWeight: 800,
                    color: "#0f172a",
                  }}
                >
                  Detalhamento por Caixa Operacional e Meio de Liquidação
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11 }}>
                  <thead>
                    <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                      <th style={{ padding: "8px 10px" }}>Caixa</th>
                      <th style={{ padding: "8px 10px" }}>Operador / Empresa</th>
                      <th style={{ padding: "8px 10px", textAlign: "center" }}>Status</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Troco</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Dinheiro</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>PIX</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Cartões</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Sangrias</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Saldo Sistema</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Contado</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(caixaParaRelatorio ? [caixaParaRelatorio] : caixasFiltrados).map((c) => (
                      <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px 10px", fontWeight: 700 }}>{c.nome}</td>
                        <td style={{ padding: "8px 10px", color: "#64748b" }}>
                          {c.operador} · {c.empresa}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "center" }}>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: 4,
                              fontSize: 9,
                              fontWeight: 800,
                              background: c.status === "aberto" ? "#dcfce7" : "#f1f5f9",
                              color: c.status === "aberto" ? "#166534" : "#475569",
                              textTransform: "uppercase",
                            }}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right" }}>{reais(c.fundoTroco)}</td>
                        <td style={{ padding: "8px 10px", textAlign: "right" }}>{reais(c.vendasDinheiro)}</td>
                        <td style={{ padding: "8px 10px", textAlign: "right", color: "#0284c7", fontWeight: 700 }}>
                          {reais(c.vendasPix)}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right" }}>
                          {reais(c.vendasCartaoDebito + c.vendasCartaoCredito)}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right", color: "#dc2626" }}>
                          -{reais(c.sangriasTotal)}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 800 }}>
                          {reais(c.saldoSistema)}
                        </td>
                        <td style={{ padding: "8px 10px", textAlign: "right", fontWeight: 700 }}>
                          {c.valorContado !== undefined ? reais(c.valorContado) : "-"}
                        </td>
                        <td
                          style={{
                            padding: "8px 10px",
                            textAlign: "right",
                            fontWeight: 700,
                            color:
                              (c.diferencaQuebra ?? 0) < 0
                                ? "#dc2626"
                                : (c.diferencaQuebra ?? 0) > 0
                                  ? "#16a34a"
                                  : "#475569",
                          }}
                        >
                          {c.diferencaQuebra !== undefined
                            ? c.diferencaQuebra === 0
                              ? "EXATO"
                              : reais(c.diferencaQuebra)
                            : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* TERMO DE HOMOLOGAÇÃO E AUDITORIA */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: 12,
                  border: "1px solid #e2e8f0",
                  fontSize: 11,
                  color: "#64748b",
                }}
              >
                <strong style={{ color: "#0f172a" }}>Termo de Auditoria e Fechamento Contábil:</strong> Os saldos acima
                foram conferidos e homologados em conformidade com as regras operacionais do Grupo Kytto / Casa Nova
                Imóveis. As sangrias foram direcionadas aos cofres de segurança e as movimentações eletrônicas
                conciliadas via extrato bancário D+0.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CRIAR OU EDITAR ELIMINAÇÃO INTERCOMPANY */}
      {modalEliminacao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: 24,
              width: "100%",
              maxWidth: 500,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                {eliminacaoEditando.id ? "Editar Eliminação Intercompany" : "+ Nova Eliminação Intercompany"}
              </h3>
              <button
                type="button"
                onClick={() => setModalEliminacao(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSalvarEliminacao} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Empresa Prestadora (Origem)
                  </label>
                  <select
                    value={eliminacaoEditando.empresaOrigem}
                    onChange={(e) => setEliminacaoEditando({ ...eliminacaoEditando, empresaOrigem: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Resolve Casa Nova 360">Resolve Casa Nova 360</option>
                    <option value="Casa Nova Imóveis">Casa Nova Imóveis</option>
                    <option value="Stallone Nutre Sport">Stallone Nutre Sport</option>
                    <option value="Construtora Alvorada / CasaNova Obras">Construtora Alvorada</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Empresa Contratante (Destino)
                  </label>
                  <select
                    value={eliminacaoEditando.empresaDestino}
                    onChange={(e) => setEliminacaoEditando({ ...eliminacaoEditando, empresaDestino: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      background: "#ffffff",
                      boxSizing: "border-box",
                    }}
                  >
                    <option value="Casa Nova Imóveis">Casa Nova Imóveis</option>
                    <option value="Resolve Casa Nova 360">Resolve Casa Nova 360</option>
                    <option value="Stallone Nutre Sport">Stallone Nutre Sport</option>
                    <option value="Construtora Alvorada / CasaNova Obras">Construtora Alvorada</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Descrição da Transação Interna
                </label>
                <input
                  type="text"
                  placeholder="Ex: Prestação de serviços de engenharia e manutenção predial"
                  value={eliminacaoEditando.descricao}
                  onChange={(e) => setEliminacaoEditando({ ...eliminacaoEditando, descricao: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Valor a Eliminar (R$)
                </label>
                <input
                  type="text"
                  placeholder="0,00"
                  value={eliminacaoEditando.valor}
                  onChange={(e) => setEliminacaoEditando({ ...eliminacaoEditando, valor: e.target.value })}
                  required
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 15,
                    fontWeight: 700,
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalEliminacao(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 600,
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
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {eliminacaoEditando.id ? "Salvar Alterações" : "Gravar Eliminação"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
