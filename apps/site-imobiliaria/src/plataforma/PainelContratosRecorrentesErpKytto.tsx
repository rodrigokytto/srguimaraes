import { Building2, MessageCircle, Percent, Plus, TrendingUp, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelContratosRecorrentesErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface ContratoRecorrente {
  id: string;
  numeroContrato: string;
  tipo: "locacao_imovel" | "plano_resolve_club" | "condominio_gestao";
  imovelTitulo: string;
  endereco: string;
  locatarioNome: string;
  locatarioTelefone: string;
  proprietarioNome: string;
  proprietarioCpfCnpj: string;
  valorMensalBruto: number;
  taxaAdministracaoPct: number;
  valorTaxaAdm: number;
  valorRepasseLiquido: number;
  indiceReajuste: "IGP-M" | "IPCA" | "INCC";
  dataInicio: string;
  dataProximoReajuste: string;
  diaVencimento: number;
  status: "ativo" | "em_renovacao" | "encerrado";
  statusMensalidadeMes: "pago" | "pendente" | "vencido";
}

const CONTRATOS_PADRAO: ContratoRecorrente[] = [
  {
    id: "ctr-01",
    numeroContrato: "LOC-2026/012",
    tipo: "locacao_imovel",
    imovelTitulo: "Apartamento 3 Quartos · Residencial Manacás",
    endereco: "Rua das Palmeiras, 450, Apto 402, Centro, Tangará da Serra",
    locatarioNome: "Dr. Marcelo Castilho",
    locatarioTelefone: "65900000001",
    proprietarioNome: "Eng. Marcos Vinícius da Silva",
    proprietarioCpfCnpj: "412.339.810-09",
    valorMensalBruto: 3200.0,
    taxaAdministracaoPct: 10.0,
    valorTaxaAdm: 320.0,
    valorRepasseLiquido: 2880.0,
    indiceReajuste: "IGP-M",
    dataInicio: "01/03/2025",
    dataProximoReajuste: "01/03/2027",
    diaVencimento: 10,
    status: "ativo",
    statusMensalidadeMes: "pago",
  },
  {
    id: "ctr-02",
    numeroContrato: "LOC-2026/015",
    tipo: "locacao_imovel",
    imovelTitulo: "Sobrado Residencial Jardim Europa",
    endereco: "Alameda das Acácias, 120, Jardim Europa, Tangará da Serra",
    locatarioNome: "Fernanda Cristina Ribeiro",
    locatarioTelefone: "65900000001",
    proprietarioNome: "Agropecuária Vale do Parecis LTDA",
    proprietarioCpfCnpj: "18.334.901/0001-55",
    valorMensalBruto: 4500.0,
    taxaAdministracaoPct: 8.0,
    valorTaxaAdm: 360.0,
    valorRepasseLiquido: 4140.0,
    indiceReajuste: "IPCA",
    dataInicio: "15/11/2024",
    dataProximoReajuste: "15/11/2026",
    diaVencimento: 15,
    status: "em_renovacao",
    statusMensalidadeMes: "pendente",
  },
  {
    id: "ctr-03",
    numeroContrato: "PLN-2026/088",
    tipo: "plano_resolve_club",
    imovelTitulo: "Plano Resolve VIP Condomínio Royal Park",
    endereco: "Avenida Brasil, 800, Centro, Tangará da Serra",
    locatarioNome: "Condomínio Edifício Royal Park",
    locatarioTelefone: "65900000001",
    proprietarioNome: "Resolve Casa Nova Serviços Operacionais",
    proprietarioCpfCnpj: "08.058.100/0001-81",
    valorMensalBruto: 1850.0,
    taxaAdministracaoPct: 0.0,
    valorTaxaAdm: 0.0,
    valorRepasseLiquido: 1850.0,
    indiceReajuste: "INCC",
    dataInicio: "01/01/2026",
    dataProximoReajuste: "01/01/2027",
    diaVencimento: 5,
    status: "ativo",
    statusMensalidadeMes: "pago",
  },
];

export default function PainelContratosRecorrentesErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelContratosRecorrentesErpKyttoProps) {
  const [contratos, setContratos] = useState<ContratoRecorrente[]>(CONTRATOS_PADRAO);
  const [filtroTipo, setFiltroTipo] = useState<string>("todos");
  const [_contratoSelecionado, _setContratoSelecionado] = useState<ContratoRecorrente | null>(null);

  const totaisKpis = useMemo(() => {
    const locacoes = contratos.filter((c) => c.status === "ativo" || c.status === "em_renovacao");
    const receitaBrutaMensal = locacoes.reduce((acc, c) => acc + c.valorMensalBruto, 0);
    const receitaTaxaAdm = locacoes.reduce((acc, c) => acc + c.valorTaxaAdm, 0);
    const repasseProprietarios = locacoes.reduce((acc, c) => acc + c.valorRepasseLiquido, 0);
    return {
      totalContratos: locacoes.length,
      receitaBrutaMensal,
      receitaTaxaAdm,
      repasseProprietarios,
    };
  }, [contratos]);

  const contratosFiltrados = useMemo(() => {
    if (filtroTipo === "todos") return contratos;
    return contratos.filter((c) => c.tipo === filtroTipo);
  }, [contratos, filtroTipo]);

  const dispararCobrancaWhatsApp = (c: ContratoRecorrente) => {
    exibirToast?.(
      `Fatura mensal enviada com sucesso para ${c.locatarioNome} (${c.locatarioTelefone}) com link do boleto e chave Pix!`,
    );
  };

  const aplicarReajusteAnual = (c: ContratoRecorrente) => {
    const taxaPct = c.indiceReajuste === "IGP-M" ? 4.8 : c.indiceReajuste === "IPCA" ? 4.2 : 5.1;
    const novoValor = c.valorMensalBruto * (1 + taxaPct / 100);
    const novaTaxa = novoValor * (c.taxaAdministracaoPct / 100);
    const novoRepasse = novoValor - novaTaxa;

    setContratos((prev) =>
      prev.map((item) => {
        if (item.id !== c.id) return item;
        return {
          ...item,
          valorMensalBruto: novoValor,
          valorTaxaAdm: novaTaxa,
          valorRepasseLiquido: novoRepasse,
          status: "ativo",
          dataProximoReajuste: "14/11/2027",
        };
      }),
    );
    exibirToast?.(
      `Reajuste de +${taxaPct}% (${c.indiceReajuste}) aplicado no contrato ${c.numeroContrato}! Novo valor mensal: ${reais(novoValor)}.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE CONTRATOS E RECORRÊNCIA */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>VALOR TOTAL CONTRATOS</span>
            <Building2 size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>
            {reais(totaisKpis.receitaBrutaMensal)}/mês
          </div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>
            {totaisKpis.totalContratos} contratos sob gestão
          </span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>RECEITA TAXA DE ADMINISTRAÇÃO</span>
            <Percent size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{reais(totaisKpis.receitaTaxaAdm)}/mês</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Honorários líquidos imobiliária</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>REPASSE AOS PROPRIETÁRIOS</span>
            <Users size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>
            {reais(totaisKpis.repasseProprietarios)}/mês
          </div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Escrituração automática DIMOB</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>REAJUSTES ANUAIS (IGP-M/IPCA)</span>
            <TrendingUp size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>1 EM RENOVAÇÃO</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Correção automática inflacionária</span>
        </div>
      </div>

      {/* FILTROS E AÇÕES */}
      <div
        style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          {[
            { id: "todos", label: "Todos os Contratos" },
            { id: "locacao_imovel", label: "Locação de Imóveis" },
            { id: "plano_resolve_club", label: "Planos Preventivos Resolve" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFiltroTipo(t.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 20,
                border: "none",
                background: filtroTipo === t.id ? "#0284c7" : "#f1f5f9",
                color: filtroTipo === t.id ? "#ffffff" : "#475569",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => exibirToast?.("Criar novo contrato de locação com garantia fiador/caução e DIMOB.")}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 16px",
            borderRadius: 8,
            border: "none",
            background: "#0284c7",
            color: "#ffffff",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <Plus size={15} /> Novo Contrato Recorrente
        </button>
      </div>

      {/* LISTAGEM PRINCIPAL DE CONTRATOS */}
      <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
          <thead>
            <tr style={{ background: "#f8fafc", color: "#475569", borderBottom: "1px solid #e2e8f0" }}>
              <th style={{ padding: "12px 14px" }}>Contrato / Imóvel</th>
              <th style={{ padding: "12px 14px" }}>Locatário / Proprietário</th>
              <th style={{ padding: "12px 14px", textAlign: "right" }}>Aluguel Bruto</th>
              <th style={{ padding: "12px 14px", textAlign: "right" }}>Taxa Adm</th>
              <th style={{ padding: "12px 14px", textAlign: "right" }}>Repasse Líquido</th>
              <th style={{ padding: "12px 14px" }}>Reajuste</th>
              <th style={{ padding: "12px 14px", textAlign: "center" }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {contratosFiltrados.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                <td style={{ padding: "12px 14px" }}>
                  <strong style={{ color: "#0f172a" }}>{c.numeroContrato}</strong>
                  <div style={{ fontSize: 12, color: "#334155", fontWeight: 600 }}>{c.imovelTitulo}</div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>{c.endereco}</span>
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ fontSize: 12, color: "#0f172a", fontWeight: 700 }}>Inq: {c.locatarioNome}</div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Prop: {c.proprietarioNome}</span>
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 800 }}>
                  {reais(c.valorMensalBruto)}
                  <div style={{ fontSize: 10, color: "#64748b" }}>Dia {c.diaVencimento}</div>
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#16a34a", fontWeight: 700 }}>
                  {reais(c.valorTaxaAdm)}
                  <div style={{ fontSize: 10, color: "#64748b" }}>({c.taxaAdministracaoPct}%)</div>
                </td>
                <td style={{ padding: "12px 14px", textAlign: "right", color: "#8b5cf6", fontWeight: 800 }}>
                  {reais(c.valorRepasseLiquido)}
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <span
                    style={{
                      background: c.status === "em_renovacao" ? "#fef3c7" : "#f1f5f9",
                      color: c.status === "em_renovacao" ? "#92400e" : "#475569",
                      padding: "3px 8px",
                      borderRadius: 6,
                      fontSize: 10,
                      fontWeight: 800,
                    }}
                  >
                    {c.indiceReajuste} · {c.dataProximoReajuste}
                  </span>
                </td>
                <td style={{ padding: "12px 14px", textAlign: "center" }}>
                  <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => dispararCobrancaWhatsApp(c)}
                      title="Cobrar via WhatsApp"
                      style={{
                        padding: "6px 8px",
                        borderRadius: 6,
                        border: "none",
                        background: "#16a34a",
                        color: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      <MessageCircle size={14} />
                    </button>
                    {c.status === "em_renovacao" && (
                      <button
                        type="button"
                        onClick={() => aplicarReajusteAnual(c)}
                        title="Aplicar Reajuste Anual"
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "none",
                          background: "#f59e0b",
                          color: "#ffffff",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Reajustar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
