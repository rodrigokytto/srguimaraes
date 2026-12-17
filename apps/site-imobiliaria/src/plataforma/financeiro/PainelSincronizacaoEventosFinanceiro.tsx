import {
  Building2,
  CheckCircle2,
  Code2,
  FileText,
  HardHat,
  RefreshCw,
  Search,
  ShoppingBag,
  Wrench,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../../lib/formato";

interface EventoBarramento {
  id: string;
  tipo: string;
  origem: "imobiliaria" | "resolve" | "loja" | "fiscal" | "construtora" | "rh_corporativo" | "ultra";
  origemNome: string;
  destino: string;
  aggregateId: string;
  correlationId: string;
  dataHora: string;
  status: "processado" | "pendente" | "reprocessado";
  descricao: string;
  impactoFinanceiro: {
    tipo: "receita" | "despesa" | "provisao";
    valor: number;
    categoria: string;
  };
  payload: Record<string, unknown>;
}

const EVENTOS_INICIAIS: EventoBarramento[] = [
  {
    id: "evt-001",
    tipo: "imobiliaria.contrato.assinado",
    origem: "imobiliaria",
    origemNome: "Módulo Imobiliária",
    destino: "Financeiro & Razão (Contas a Receber)",
    aggregateId: "CTR-2026-089",
    correlationId: "cor-imob-8901",
    dataHora: "14/11/2026 19:42:10",
    status: "processado",
    descricao: "Contrato de Locação Residencial Jardim Europa aprovado e assinado via Dossiê Digital.",
    impactoFinanceiro: {
      tipo: "receita",
      valor: 2800.0,
      categoria: "Receita de Locação & Taxa Adm (10%)",
    },
    payload: {
      contratoId: "CTR-2026-089",
      imovel: "Casa Residencial 04 - Jd. Europa - Tangará da Serra",
      locatario: "Marcos Vinicius Rezende",
      valorAluguel: 2800.0,
      taxaAdministracaoPct: 10.0,
      repasseProprietario: 2520.0,
      primeiroVencimento: "10/12/2026",
    },
  },
  {
    id: "evt-002",
    tipo: "resolve.os.concluida",
    origem: "resolve",
    origemNome: "Gama Patrimonial",
    destino: "Financeiro & Razão (Caixa & Comissões)",
    aggregateId: "OS-360-1402",
    correlationId: "cor-res-1402",
    dataHora: "14/11/2026 18:30:45",
    status: "processado",
    descricao: "OS de Reforma Elétrica NR-10 e Troca de Fiação finalizada com aceite do cliente.",
    impactoFinanceiro: {
      tipo: "receita",
      valor: 1450.0,
      categoria: "Serviços Resolve & Repasse Parceiro",
    },
    payload: {
      osId: "OS-360-1402",
      cliente: "Dra. Juliana Prado",
      tecnicoResponsavel: "Carlos Eduardo (NR-10)",
      valorServico: 1450.0,
      repasseTecnicoPct: 35.0,
      comissaoRepasse: 507.5,
      retencaoTributariaIssMt: 50.75,
    },
  },
  {
    id: "evt-003",
    tipo: "loja.pedido.pago",
    origem: "loja",
    origemNome: "Loja Online & PDV",
    destino: "Financeiro & Razão (Recebimentos Pix Bacen)",
    aggregateId: "PED-LOJA-883",
    correlationId: "cor-pix-9921",
    dataHora: "14/11/2026 17:15:22",
    status: "processado",
    descricao: "Pagamento instantâneo via Pix Bacen confirmado para pedido de tintas e impermeabilizantes.",
    impactoFinanceiro: {
      tipo: "receita",
      valor: 1890.0,
      categoria: "Venda de Mercadorias com ICMS-ST",
    },
    payload: {
      pedidoId: "PED-LOJA-883",
      comprador: "Construtora Horizonte MT",
      formaPagamento: "pix_bacen_instantaneo",
      chavePixEndToEnd: "E0003816620261114171599281a",
      valorBruto: 1890.0,
      baixaEstoqueAutomatica: true,
      depositoConta: "Sicredi (748) C/C 45890-2",
    },
  },
  {
    id: "evt-004",
    tipo: "fiscal.nfse.autorizada",
    origem: "fiscal",
    origemNome: "Fiscal & SEFAZ-MT",
    destino: "Financeiro & Controladoria (DRE & Split)",
    aggregateId: "NFSE-TGA-00412",
    correlationId: "cor-fisc-412",
    dataHora: "14/11/2026 16:05:00",
    status: "processado",
    descricao: "NFS-e autorizada pela Prefeitura de Tangará da Serra (ABRASF) com cálculo automático de ISSQN 2%.",
    impactoFinanceiro: {
      tipo: "provisao",
      valor: 48.0,
      categoria: "Provisão Tributária ISSQN Tangará da Serra",
    },
    payload: {
      numeroNfse: "00412",
      codigoVerificacao: "AB89-7712-CC41",
      baseCalculo: 2400.0,
      aliquotaIss: 2.0,
      valorIss: 48.0,
      reformaIbsCbsTeste: { ibs: 2.4, cbs: 21.6 },
    },
  },
  {
    id: "evt-005",
    tipo: "construtora.medicao.aprovada",
    origem: "construtora",
    origemNome: "Módulo Construtora",
    destino: "Financeiro & Razão (Contas a Pagar CNO)",
    aggregateId: "MED-OBRA-019",
    correlationId: "cor-cno-019",
    dataHora: "14/11/2026 14:20:18",
    status: "processado",
    descricao: "Medição de Alvenaria e Estrutura Residencial Jardins aprovada pelo Engenheiro Fiscal.",
    impactoFinanceiro: {
      tipo: "despesa",
      valor: 32500.0,
      categoria: "Custo Direto de Obras & Retenção CNO",
    },
    payload: {
      cno: "90.124.551/0001-09",
      obra: "Residencial Jardins das Palmeiras - Torre A",
      empreiteiro: "M. A. Estruturas Metálicas Eireli",
      valorMedicao: 32500.0,
      retencaoInssCno11Pct: 3575.0,
      valorLiquidoPagar: 28925.0,
    },
  },
  {
    id: "evt-006",
    tipo: "rh_corporativo.folha.fechada",
    origem: "rh_corporativo",
    origemNome: "Gestão de Pessoas & RH (DP)",
    destino: "Financeiro & Razão (Contas a Pagar Salários)",
    aggregateId: "FOLHA-2026-11",
    correlationId: "cor-ng-folha-11",
    dataHora: "14/11/2026 11:10:00",
    status: "processado",
    descricao: "Folha de pagamento mensal processada no módulo de Folha eSocial com provisões de FGTS e INSS patronal.",
    impactoFinanceiro: {
      tipo: "despesa",
      valor: 48900.0,
      categoria: "Despesas com Pessoal & Encargos Sociais",
    },
    payload: {
      competencia: "11/2026",
      colaboradoresQtd: 24,
      salariosLiquidos: 38200.0,
      inssPatronal: 7400.0,
      fgtsMensal: 3300.0,
      vencimentoSalarios: "05/12/2026",
      vencimentoEncargos: "20/12/2026",
    },
  },
  {
    id: "evt-007",
    tipo: "ultra.venda.aprovada",
    origem: "ultra",
    origemNome: "Sistema Ultra (Vendas)",
    destino: "Financeiro & Razão (Contas a Receber Comissão)",
    aggregateId: "ULTRA-VND-4081",
    correlationId: "cor-ultra-4081",
    dataHora: "14/11/2026 09:45:30",
    status: "processado",
    descricao:
      "Venda de loteamento fechado transmitida pelo sistema Ultra com cálculo de comissão de corretagem e split.",
    impactoFinanceiro: {
      tipo: "receita",
      valor: 16500.0,
      categoria: "Receita de Intermediação Imobiliária Ultra",
    },
    payload: {
      propostaUltraId: "ULTRA-VND-4081",
      imovelNome: "Lote 14 Quadra B - Condomínio Tangará",
      valorVenda: 275000.0,
      comissaoTotalPct: 6.0,
      valorComissaoImob: 16500.0,
      repasseCorretorExterno: 8250.0,
    },
  },
];

interface Props {
  exibirToast?: (msg: string) => void;
}

export default function PainelSincronizacaoEventosFinanceiro({ exibirToast }: Props) {
  const [eventos, setEventos] = useState<EventoBarramento[]>(EVENTOS_INICIAIS);
  const [filtroOrigem, setFiltroOrigem] = useState<string>("todas");
  const [busca, setBusca] = useState("");
  const [eventoSelecionado, setEventoSelecionado] = useState<EventoBarramento | null>(null);
  const [disparando, setDisparando] = useState(false);

  const eventosFiltrados = useMemo(() => {
    return eventos.filter((e) => {
      const matchOrigem = filtroOrigem === "todas" ? true : e.origem === filtroOrigem;
      const matchBusca =
        !busca ||
        e.tipo.toLowerCase().includes(busca.toLowerCase()) ||
        e.descricao.toLowerCase().includes(busca.toLowerCase()) ||
        e.aggregateId.toLowerCase().includes(busca.toLowerCase());
      return matchOrigem && matchBusca;
    });
  }, [eventos, filtroOrigem, busca]);

  const dispararEventoTeste = (
    tipoSimulacao: "imob" | "resolve" | "loja" | "fiscal" | "construtora" | "rh_corporativo" | "ultra",
  ) => {
    setDisparando(true);
    setTimeout(() => {
      let novo: EventoBarramento;
      const agora = new Date();
      const horaStr = `${agora.toLocaleDateString("pt-BR")} ${agora.toLocaleTimeString("pt-BR")}`;
      const randId = Math.floor(1000 + Math.random() * 9000);

      if (tipoSimulacao === "imob") {
        novo = {
          id: `evt-${randId}`,
          tipo: "imobiliaria.aluguel.recebido",
          origem: "imobiliaria",
          origemNome: "Módulo Imobiliária",
          destino: "Financeiro & Razão (Baixa Automática)",
          aggregateId: `ALUG-${randId}`,
          correlationId: `cor-imob-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Boleto de aluguel liquidado via Pix QRCode Dinâmico com split automático para proprietário.`,
          impactoFinanceiro: {
            tipo: "receita",
            valor: 3100.0,
            categoria: "Recebimento de Aluguel & Taxa Adm",
          },
          payload: {
            reciboId: `REC-${randId}`,
            locatario: "Carla Silveira Dias",
            valorTotal: 3100.0,
            taxaAdministracao: 310.0,
            repasseLiquido: 2790.0,
            liquidadoEm: horaStr,
          },
        };
      } else if (tipoSimulacao === "resolve") {
        novo = {
          id: `evt-${randId}`,
          tipo: "resolve.os.aprovada",
          origem: "resolve",
          origemNome: "Gama Patrimonial",
          destino: "Financeiro (Provisão Receita & Repasse)",
          aggregateId: `OS-360-${randId}`,
          correlationId: `cor-res-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Nova Ordem de Serviço aprovada pelo cliente para reparo emergencial em Tangará da Serra.`,
          impactoFinanceiro: {
            tipo: "receita",
            valor: 680.0,
            categoria: "Serviço Marido de Aluguel (ISS 3%)",
          },
          payload: {
            osId: `OS-360-${randId}`,
            cliente: "Condomínio Solar das Palmeiras",
            servico: "Substituição de Válvula Redutora de Pressão",
            valorOrcado: 680.0,
          },
        };
      } else if (tipoSimulacao === "loja") {
        novo = {
          id: `evt-${randId}`,
          tipo: "loja.carrinho.finalizado",
          origem: "loja",
          origemNome: "Loja Online & PDV",
          destino: "Financeiro & Estoque Kardex",
          aggregateId: `PED-${randId}`,
          correlationId: `cor-pdv-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Venda balcão de ferramentas elétricas e cabeamento homologado Energisa-MT.`,
          impactoFinanceiro: {
            tipo: "receita",
            valor: 1120.0,
            categoria: "Venda de Materiais Elétricos",
          },
          payload: {
            pedidoId: `PED-${randId}`,
            itensQtd: 4,
            valorTotal: 1120.0,
            meio: "pix_balcao",
          },
        };
      } else if (tipoSimulacao === "fiscal") {
        novo = {
          id: `evt-${randId}`,
          tipo: "fiscal.split_payment.processado",
          origem: "fiscal",
          origemNome: "Fiscal & SEFAZ-MT",
          destino: "Financeiro & Razão (Retenção Bancária)",
          aggregateId: `SPLIT-${randId}`,
          correlationId: `cor-split-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Retenção automática de Split Payment (Reforma Tributária IBS/CBS 2026) compensada em conta.`,
          impactoFinanceiro: {
            tipo: "provisao",
            valor: 24.5,
            categoria: "Split Payment IBS/CBS Bacen",
          },
          payload: {
            operacaoId: `OP-${randId}`,
            ibsRetido: 2.45,
            cbsRetido: 22.05,
            destinoBacen: "Comitê Gestor IBS / RFB",
          },
        };
      } else if (tipoSimulacao === "construtora") {
        novo = {
          id: `evt-${randId}`,
          tipo: "construtora.compra_insumo.faturada",
          origem: "construtora",
          origemNome: "Módulo Construtora",
          destino: "Financeiro (Contas a Pagar Canteiro)",
          aggregateId: `RFQ-${randId}`,
          correlationId: `cor-rfq-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Cotação de 50m³ de Concreto Usinado faturada com entrega no Canteiro Central.`,
          impactoFinanceiro: {
            tipo: "despesa",
            valor: 19800.0,
            categoria: "CPV - Concreto e Aço CNO",
          },
          payload: {
            rfqId: `RFQ-${randId}`,
            fornecedor: "Usina de Concreto Tangará",
            valor: 19800.0,
            vencimento: "28/11/2026",
          },
        };
      } else if (tipoSimulacao === "rh_corporativo") {
        novo = {
          id: `evt-${randId}`,
          tipo: "rh_corporativo.adiantamento.liberado",
          origem: "rh_corporativo",
          origemNome: "Gestão de Pessoas & RH (DP)",
          destino: "Financeiro & Razão (Contas a Pagar Pix)",
          aggregateId: `VALE-${randId}`,
          correlationId: `cor-ng-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Adiantamento quinzenal de colaboradores aprovado no módulo de Folha eSocial para repasse via Pix.`,
          impactoFinanceiro: {
            tipo: "despesa",
            valor: 14200.0,
            categoria: "Adiantamento Salarial Folha Tangará",
          },
          payload: {
            adiantamentoId: `VALE-${randId}`,
            colaboradoresQtd: 18,
            valorTotal: 14200.0,
            bancoOrigem: "Sicredi C/C",
          },
        };
      } else {
        novo = {
          id: `evt-${randId}`,
          tipo: "ultra.contrato.faturado",
          origem: "ultra",
          origemNome: "Sistema Ultra (Vendas)",
          destino: "Financeiro & Razão (Contas a Receber)",
          aggregateId: `ULTRA-CTR-${randId}`,
          correlationId: `cor-ultra-${randId}`,
          dataHora: horaStr,
          status: "processado",
          descricao: `Contrato de intermediação imobiliária finalizado no sistema Ultra com comissão recebida via TED.`,
          impactoFinanceiro: {
            tipo: "receita",
            valor: 22400.0,
            categoria: "Comissões & Honorários Ultra",
          },
          payload: {
            contratoUltraId: `ULTRA-CTR-${randId}`,
            valorVenda: 375000.0,
            comissao: 22400.0,
          },
        };
      }

      setEventos((prev) => [novo, ...prev]);
      setDisparando(false);
      exibirToast?.(`Evento interno '${novo.tipo}' propagado com sucesso para o Razão Financeiro!`);
    }, 400);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* BANNER PRINCIPAL: ARQUITETURA ORIENTADA A EVENTOS INTERNOS */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #047857 100%)",
          color: "#ffffff",
          padding: "26px 30px",
          borderRadius: 16,
          boxShadow: "0 8px 24px rgba(15, 23, 42, 0.4)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ maxWidth: "780px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#10b981",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 800,
                  padding: "4px 10px",
                  borderRadius: "20px",
                  letterSpacing: "0.5px",
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                }}
              >
                <Zap size={13} /> SINCRONIZAÇÃO POR EVENTO INTERNO ATIVA
              </span>
              <span
                style={{
                  background: "rgba(255,255,255,0.15)",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 600,
                  padding: "4px 10px",
                  borderRadius: "20px",
                }}
              >
                @plataforma/modulo-sdk · BarramentoEventos
              </span>
            </div>
            <h2 style={{ fontSize: "24px", fontWeight: 900, margin: "0 0 10px 0", color: "#ffffff" }}>
              Barramento de Eventos Financeiros & Integração 360°
            </h2>
            <p style={{ fontSize: "14px", color: "#cbd5e1", lineHeight: 1.6, margin: 0 }}>
              Sincronização reativa e autônoma entre todos os módulos da Plataforma Gama Patrimonial (Imobiliária,
              Resolve Guimarães, Loja Virtual, Fiscal SEFAZ-MT e Construtora). Cada ação de negócio emite eventos
              tipados que alimentam o Razão Único, o DRE Gerencial, as Contas a Pagar/Receber e o Split Payment sem
              acoplamento direto de banco de dados.
            </p>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                setEventos(EVENTOS_INICIAIS);
                exibirToast?.("Histórico de eventos sincronizado com o barramento!");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "rgba(255,255,255,0.12)",
                color: "#ffffff",
                border: "1px solid rgba(255,255,255,0.2)",
                padding: "10px 16px",
                borderRadius: "10px",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} /> Sincronizar Fila
            </button>
          </div>
        </div>

        {/* CARDS DE INDICADORES DO BARRAMENTO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            marginTop: 22,
          }}
        >
          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              padding: "14px 18px",
              borderRadius: "12px",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>EVENTOS PROCESSADOS</div>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#ffffff", margin: "4px 0" }}>
              {eventos.length} no Histórico
            </div>
            <div style={{ fontSize: "12px", color: "#10b981", fontWeight: 700 }}>100% de Sucesso na Entrega</div>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              padding: "14px 18px",
              borderRadius: "12px",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>MÓDULOS CONECTADOS</div>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#38bdf8", margin: "4px 0" }}>5 Módulos</div>
            <div style={{ fontSize: "12px", color: "#e2e8f0" }}>Imob · Resolve · Loja · Fiscal · Obra</div>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              padding: "14px 18px",
              borderRadius: "12px",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>LATÊNCIA DE PROPAGAÇÃO</div>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#facc15", margin: "4px 0" }}>&lt; 14 ms</div>
            <div style={{ fontSize: "12px", color: "#e2e8f0" }}>Barramento em Memória & Redis</div>
          </div>

          <div
            style={{
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              padding: "14px 18px",
              borderRadius: "12px",
            }}
          >
            <div style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 700 }}>IMPACTO FINANCEIRO TOTAL</div>
            <div style={{ fontSize: "22px", fontWeight: 900, color: "#4ade80", margin: "4px 0" }}>
              {reais(
                eventos.reduce(
                  (acc, e) => acc + (e.impactoFinanceiro.tipo === "receita" ? e.impactoFinanceiro.valor : 0),
                  0,
                ),
              )}
            </div>
            <div style={{ fontSize: "12px", color: "#cbd5e1" }}>Alimentando Razão & DRE</div>
          </div>
        </div>
      </div>

      {/* DISPARADOR DE EVENTOS DE TESTE (SIMULAÇÃO AO VIVO) */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          padding: 20,
          border: "1px solid #e2e8f0",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 14,
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px 0" }}>
              Simulador de Eventos de Domínio (Teste de Integração Reativa)
            </h3>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Clique para disparar eventos simulados de outros módulos e ver a propagação imediata para o Financeiro:
            </p>
          </div>
          {disparando && (
            <span
              style={{
                fontSize: "12px",
                color: "#059669",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <RefreshCw size={14} className="animate-spin" /> Processando evento no barramento...
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("imob")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              color: "#1d4ed8",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Building2 size={16} /> + Imobiliária: Recebimento de Aluguel (Pix)
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("resolve")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#047857",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Wrench size={16} /> + Resolve: Nova OS Aprovada
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("loja")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#fef3c7",
              border: "1px solid #fde68a",
              color: "#b45309",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <ShoppingBag size={16} /> + Loja: Pedido Pago no Balcão
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("fiscal")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#f3e8ff",
              border: "1px solid #e9d5ff",
              color: "#7e22ce",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <FileText size={16} /> + Fiscal: Split Payment IBS/CBS Bacen
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("construtora")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#fff1f2",
              border: "1px solid #fecdd3",
              color: "#be123c",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <HardHat size={16} /> + Construtora: Faturamento de Concreto CNO
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("rh_corporativo")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#ecfdf5",
              border: "1px solid #10b981",
              color: "#047857",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Zap size={16} /> + RH Corporativo: Adiantamento Folha Pix
          </button>

          <button
            type="button"
            disabled={disparando}
            onClick={() => dispararEventoTeste("ultra")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#eff6ff",
              border: "1px solid #3b82f6",
              color: "#1d4ed8",
              padding: "10px 14px",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Building2 size={16} /> + Ultra: Comissão Venda Loteamento
          </button>
        </div>
      </div>

      {/* FILTROS E BUSCA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          padding: 16,
          border: "1px solid #e2e8f0",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {[
            { id: "todas", label: "Todas as Origens" },
            { id: "imobiliaria", label: "🏢 Imobiliária" },
            { id: "resolve", label: "🔧 Gama Patrimonial" },
            { id: "loja", label: "🛍️ Loja Online" },
            { id: "fiscal", label: "📑 Fiscal SEFAZ-MT" },
            { id: "construtora", label: "🏗️ Construtora" },
            { id: "rh_corporativo", label: "👥 Gestão de Pessoas & RH" },
            { id: "ultra", label: "⚡ Ultra (Vendas)" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFiltroOrigem(item.id)}
              style={{
                border: "none",
                background: filtroOrigem === item.id ? "#0f172a" : "#f1f5f9",
                color: filtroOrigem === item.id ? "#ffffff" : "#475569",
                padding: "8px 14px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: filtroOrigem === item.id ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ position: "relative", minWidth: "260px" }}>
          <Search
            size={16}
            style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }}
          />
          <input
            type="text"
            placeholder="Buscar por tipo, OS, contrato..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 12px 8px 36px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              boxSizing: "border-box",
            }}
          />
        </div>
      </div>

      {/* STREAM DE EVENTOS TABELA DETALHADA */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          border: "1px solid #e2e8f0",
          overflow: "hidden",
          boxShadow: "0 2px 10px rgba(0,0,0,0.04)",
        }}
      >
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
            <thead>
              <tr
                style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", color: "#475569", fontWeight: 700 }}
              >
                <th style={{ padding: "14px 18px" }}>EVENTO / IDENTIFICADOR</th>
                <th style={{ padding: "14px 18px" }}>MÓDULO ORIGEM</th>
                <th style={{ padding: "14px 18px" }}>DESTINO NO FINANCEIRO</th>
                <th style={{ padding: "14px 18px" }}>IMPACTO FINANCEIRO</th>
                <th style={{ padding: "14px 18px" }}>DATA / HORA</th>
                <th style={{ padding: "14px 18px", textAlign: "center" }}>STATUS</th>
                <th style={{ padding: "14px 18px", textAlign: "right" }}>AÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {eventosFiltrados.map((evt) => (
                <tr
                  key={evt.id}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    transition: "background 0.15s",
                  }}
                >
                  <td style={{ padding: "14px 18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Code2 size={16} style={{ color: "#6366f1" }} />
                      <strong style={{ color: "#0f172a", fontFamily: "monospace", fontSize: "13px" }}>
                        {evt.tipo}
                      </strong>
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", marginTop: 3 }}>
                      Ref: <span style={{ fontWeight: 600 }}>{evt.aggregateId}</span> · Corr: {evt.correlationId}
                    </div>
                  </td>

                  <td style={{ padding: "14px 18px" }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "12px",
                        fontSize: "11px",
                        fontWeight: 700,
                        background:
                          evt.origem === "imobiliaria"
                            ? "#dbeafe"
                            : evt.origem === "resolve"
                              ? "#d1fae5"
                              : evt.origem === "loja"
                                ? "#fef3c7"
                                : evt.origem === "fiscal"
                                  ? "#f3e8ff"
                                  : evt.origem === "rh_corporativo"
                                    ? "#dcfce7"
                                    : evt.origem === "ultra"
                                      ? "#e0e7ff"
                                      : "#ffe4e6",
                        color:
                          evt.origem === "imobiliaria"
                            ? "#1e40af"
                            : evt.origem === "resolve"
                              ? "#065f46"
                              : evt.origem === "loja"
                                ? "#92400e"
                                : evt.origem === "fiscal"
                                  ? "#6b21a8"
                                  : evt.origem === "rh_corporativo"
                                    ? "#15803d"
                                    : evt.origem === "ultra"
                                      ? "#4338ca"
                                      : "#9f1239",
                      }}
                    >
                      {evt.origemNome}
                    </span>
                  </td>

                  <td style={{ padding: "14px 18px" }}>
                    <div style={{ fontWeight: 600, color: "#334155" }}>{evt.destino}</div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{evt.descricao}</div>
                  </td>

                  <td style={{ padding: "14px 18px" }}>
                    <div
                      style={{
                        fontWeight: 800,
                        color:
                          evt.impactoFinanceiro.tipo === "receita"
                            ? "#059669"
                            : evt.impactoFinanceiro.tipo === "despesa"
                              ? "#dc2626"
                              : "#6366f1",
                      }}
                    >
                      {evt.impactoFinanceiro.tipo === "receita"
                        ? "+"
                        : evt.impactoFinanceiro.tipo === "despesa"
                          ? "-"
                          : "≈ "}
                      {reais(evt.impactoFinanceiro.valor)}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b" }}>{evt.impactoFinanceiro.categoria}</div>
                  </td>

                  <td style={{ padding: "14px 18px", color: "#64748b", fontSize: "12px" }}>{evt.dataHora}</td>

                  <td style={{ padding: "14px 18px", textAlign: "center" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        background: "#ecfdf5",
                        color: "#059669",
                        fontSize: "11px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "10px",
                      }}
                    >
                      <CheckCircle2 size={13} /> {evt.status.toUpperCase()}
                    </span>
                  </td>

                  <td style={{ padding: "14px 18px", textAlign: "right" }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEventoSelecionado(evt);
                      }}
                      style={{
                        background: "#f1f5f9",
                        border: "1px solid #cbd5e1",
                        color: "#0f172a",
                        borderRadius: 6,
                        padding: "6px 12px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Inspecionar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL DE INSPEÇÃO DO PAYLOAD JSON DO EVENTO */}
      {eventoSelecionado && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15,23,42,0.6)",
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
              borderRadius: 16,
              maxWidth: "680px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#0f172a",
                color: "#ffffff",
                padding: "18px 24px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  EVENTO PROCESSADO
                </span>
                <h3 style={{ margin: "6px 0 0 0", fontSize: "16px", fontWeight: 800, fontFamily: "monospace" }}>
                  {eventoSelecionado.tipo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoSelecionado(null)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  fontSize: "20px",
                  cursor: "pointer",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>ORIGEM</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                    {eventoSelecionado.origemNome}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>DESTINO</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>{eventoSelecionado.destino}</div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>AGGREGATE ID / REF</div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                    {eventoSelecionado.aggregateId}
                  </div>
                </div>
                <div style={{ background: "#f8fafc", padding: "10px 14px", borderRadius: 8 }}>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>IMPACTO FINANCEIRO</div>
                  <div style={{ fontSize: "13px", fontWeight: 800, color: "#059669" }}>
                    {reais(eventoSelecionado.impactoFinanceiro.valor)} ({eventoSelecionado.impactoFinanceiro.categoria})
                  </div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                  Payload Canônico do Evento (JSON):
                </div>
                <pre
                  style={{
                    background: "#0f172a",
                    color: "#38bdf8",
                    padding: "14px",
                    borderRadius: 8,
                    fontSize: "12px",
                    maxHeight: "220px",
                    overflowY: "auto",
                    margin: 0,
                  }}
                >
                  {JSON.stringify(eventoSelecionado.payload, null, 2)}
                </pre>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => {
                    exibirToast?.(`Reprocessando evento ${eventoSelecionado.id}...`);
                    setTimeout(() => {
                      exibirToast?.(`Evento ${eventoSelecionado.id} reprocessado com sucesso!`);
                      setEventoSelecionado(null);
                    }, 500);
                  }}
                  style={{
                    background: "#059669",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 8,
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Reprocessar Evento
                </button>
                <button
                  type="button"
                  onClick={() => setEventoSelecionado(null)}
                  style={{
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
