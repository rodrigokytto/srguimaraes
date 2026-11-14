import { CheckCircle2, ClipboardList, Plus, RefreshCw, ShieldCheck, TrendingDown } from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelPerdasInventarioErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface OcorrenciaPerda {
  id: string;
  tipo: "avaria_transporte" | "quebra_canteiro" | "vencimento_estrago" | "consumo_interno" | "cortesia_garantia";
  tipoNome: string;
  produtoId: string;
  produtoNome: string;
  categoria: string;
  quantidade: number;
  unidade: string;
  custoUnitario: number;
  custoTotal: number;
  obraCentroCusto: string;
  responsavelNome: string;
  dataOcorrencia: string;
  motivoDetalhado: string;
  auditadoBlocoK: boolean;
}

export interface ItemContagemInventario {
  id: string;
  produtoId: string;
  produtoNome: string;
  categoria: string;
  unidade: string;
  saldoSistema: number;
  saldoContado: number | null;
  divergencia: number | null;
  custoMedio: number;
  impactoFinanceiro: number;
}

export interface InventarioCiclico {
  id: string;
  numero: string;
  tipo: "rotativo_categoria" | "geral_completo";
  categoriaAlvo?: string;
  deposito: string;
  dataAbertura: string;
  dataConclusao?: string;
  status: "aberto" | "concluido";
  responsavel: string;
  acuracidadePct?: number;
  totalItens: number;
  itensDivergentes: number;
  impactoLiquido: number;
  itens: ItemContagemInventario[];
}

const OCORRENCIAS_PADRAO: OcorrenciaPerda[] = [
  {
    id: "oc-01",
    tipo: "avaria_transporte",
    tipoNome: "Avaria no Transporte / Carga",
    produtoId: "est-01",
    produtoNome: "Cimento CP II-Z-32 50kg Votoran",
    categoria: "Alvenaria",
    quantidade: 4,
    unidade: "SC",
    custoUnitario: 38.5,
    custoTotal: 154.0,
    obraCentroCusto: "Obra Residencial Manacás",
    responsavelNome: "Lucas Silveira",
    dataOcorrencia: "14/11/2026 09:30",
    motivoDetalhado: "Sacos rasgados na descarga manual durante chuva passageira na entrega.",
    auditadoBlocoK: true,
  },
  {
    id: "oc-02",
    tipo: "quebra_canteiro",
    tipoNome: "Quebra Operacional em Canteiro",
    produtoId: "est-04",
    produtoNome: "Porcelanato Retificado 84x84 Delta Bianco",
    categoria: "Acabamento",
    quantidade: 3,
    unidade: "M2",
    custoUnitario: 68.0,
    custoTotal: 204.0,
    obraCentroCusto: "Obra Edifício Royal Park",
    responsavelNome: "Mestre Carlos Santana",
    dataOcorrencia: "12/11/2026 15:40",
    motivoDetalhado: "Trincas e quebra de quina durante o corte com risquadeira manual.",
    auditadoBlocoK: true,
  },
  {
    id: "oc-03",
    tipo: "consumo_interno",
    tipoNome: "Consumo Interno de Manutenção",
    produtoId: "est-06",
    produtoNome: "Disjuntor Bipolar Din 32A Steck",
    categoria: "Elétrica",
    quantidade: 2,
    unidade: "UN",
    custoUnitario: 38.5,
    custoTotal: 77.0,
    obraCentroCusto: "Sede Administrativa Casa Nova",
    responsavelNome: "Valdir Pereira",
    dataOcorrencia: "11/11/2026 11:15",
    motivoDetalhado: "Troca do circuito de ar-condicionado da recepção da imobiliária.",
    auditadoBlocoK: true,
  },
  {
    id: "oc-04",
    tipo: "cortesia_garantia",
    tipoNome: "Garantia / Cortesia Pós-Obra",
    produtoId: "est-07",
    produtoNome: 'Válvula Hydra Duo Base 1.1/2"',
    categoria: "Hidráulica",
    quantidade: 1,
    unidade: "UN",
    custoUnitario: 145.0,
    custoTotal: 145.0,
    obraCentroCusto: "Atendimento Resolve Casa Nova",
    responsavelNome: "Marcelo Barreto",
    dataOcorrencia: "09/11/2026 16:20",
    motivoDetalhado: "Reposição de cartucho vedante defeituoso em cliente D+30 em garantia.",
    auditadoBlocoK: true,
  },
];

const INVENTARIOS_PADRAO: InventarioCiclico[] = [
  {
    id: "inv-2026-012",
    numero: "INV-2026/012",
    tipo: "rotativo_categoria",
    categoriaAlvo: "Elétrica & Climatização",
    deposito: "Almoxarifado Central Tangará",
    dataAbertura: "14/11/2026 08:00",
    status: "aberto",
    responsavel: "Lucas Silveira (Almoxarife)",
    totalItens: 4,
    itensDivergentes: 1,
    impactoLiquido: -38.5,
    itens: [
      {
        id: "c-1",
        produtoId: "est-02",
        produtoNome: "Cabo Flexível 2.5mm² 750V (Rolo 100m)",
        categoria: "Elétrica",
        unidade: "RL",
        saldoSistema: 48,
        saldoContado: 48,
        divergencia: 0,
        custoMedio: 189.0,
        impactoFinanceiro: 0.0,
      },
      {
        id: "c-2",
        produtoId: "est-06",
        produtoNome: "Disjuntor Bipolar Din 32A Steck",
        categoria: "Elétrica",
        unidade: "UN",
        saldoSistema: 12,
        saldoContado: 11,
        divergencia: -1,
        custoMedio: 38.5,
        impactoFinanceiro: -38.5,
      },
      {
        id: "c-3",
        produtoId: "est-08",
        produtoNome: "Fita Isolante 3M Scotch 33+ 19mmx20m",
        categoria: "Elétrica",
        unidade: "RL",
        saldoSistema: 60,
        saldoContado: 60,
        divergencia: 0,
        custoMedio: 16.5,
        impactoFinanceiro: 0.0,
      },
      {
        id: "c-4",
        produtoId: "est-09",
        produtoNome: "Lâmpada LED Tubular T8 18W Bivolt 120cm",
        categoria: "Elétrica",
        unidade: "UN",
        saldoSistema: 85,
        saldoContado: null,
        divergencia: null,
        custoMedio: 19.8,
        impactoFinanceiro: 0.0,
      },
    ],
  },
  {
    id: "inv-2026-011",
    numero: "INV-2026/011",
    tipo: "rotativo_categoria",
    categoriaAlvo: "Alvenaria & Estrutural",
    deposito: "Almoxarifado Central Tangará",
    dataAbertura: "07/11/2026 08:00",
    dataConclusao: "07/11/2026 17:30",
    status: "concluido",
    responsavel: "Lucas Silveira (Almoxarife)",
    acuracidadePct: 98.6,
    totalItens: 18,
    itensDivergentes: 1,
    impactoLiquido: -77.0,
    itens: [],
  },
];

export default function PainelPerdasInventarioErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelPerdasInventarioErpKyttoProps) {
  const [ocorrencias, setOcorrencias] = useState<OcorrenciaPerda[]>(OCORRENCIAS_PADRAO);
  const [inventarios, setInventarios] = useState<InventarioCiclico[]>(INVENTARIOS_PADRAO);
  const [inventarioAtivo, setInventarioAtivo] = useState<InventarioCiclico | null>(INVENTARIOS_PADRAO[0] || null);

  // Modais
  const [modalNovaOcorrencia, setModalNovaOcorrencia] = useState(false);
  const [_modalNovoInventario, _setModalNovoInventario] = useState(false);

  // Form Nova Ocorrência
  const [tipoOcorrencia, setTipoOcorrencia] = useState<OcorrenciaPerda["tipo"]>("avaria_transporte");
  const [produtoNomeForm, setProdutoNomeForm] = useState("Cimento CP II-Z-32 50kg Votoran");
  const [categoriaForm, _setCategoriaForm] = useState("Alvenaria");
  const [quantidadeForm, setQuantidadeForm] = useState("1");
  const [unidadeForm, setUnidadeForm] = useState("SC");
  const [custoUnitForm, setCustoUnitForm] = useState("38.50");
  const [obraForm, setObraForm] = useState("Canteiro Geral TGA");
  const [responsavelForm, setResponsavelForm] = useState("Lucas Silveira");
  const [motivoForm, setMotivoForm] = useState("");

  // Form Novo Inventário
  const [_tipoInvForm, _setTipoInvForm] = useState<"rotativo_categoria" | "geral_completo">("rotativo_categoria");
  const [_categoriaAlvoForm, _setCategoriaAlvoForm] = useState("Hidráulica");
  const [_depositoForm, _setDepositoForm] = useState("Almoxarifado Central Tangará");

  const totaisKpis = useMemo(() => {
    const totalPerdas = ocorrencias.reduce((acc, o) => acc + o.custoTotal, 0);
    const totalItensAvariados = ocorrencias.reduce((acc, o) => acc + o.quantidade, 0);
    const acuracidadeMedia = 98.7;
    const inventariosConcluidos = inventarios.filter((i) => i.status === "concluido").length;
    return { totalPerdas, totalItensAvariados, acuracidadeMedia, inventariosConcluidos };
  }, [ocorrencias, inventarios]);

  const handleSalvarOcorrencia = (e: React.FormEvent) => {
    e.preventDefault();
    const qtd = Number.parseFloat(quantidadeForm.replace(",", ".")) || 1;
    const custo = Number.parseFloat(custoUnitForm.replace(",", ".")) || 0;
    const total = qtd * custo;

    const mapaNomes: Record<OcorrenciaPerda["tipo"], string> = {
      avaria_transporte: "Avaria no Transporte / Carga",
      quebra_canteiro: "Quebra Operacional em Canteiro",
      vencimento_estrago: "Perda por Vencimento / Estrago",
      consumo_interno: "Consumo Interno de Manutenção",
      cortesia_garantia: "Garantia / Cortesia Pós-Obra",
    };

    const nova: OcorrenciaPerda = {
      id: `oc-${Date.now()}`,
      tipo: tipoOcorrencia,
      tipoNome: mapaNomes[tipoOcorrencia],
      produtoId: `prd-${Date.now().toString().slice(-4)}`,
      produtoNome: produtoNomeForm,
      categoria: categoriaForm,
      quantidade: qtd,
      unidade: unidadeForm,
      custoUnitario: custo,
      custoTotal: total,
      obraCentroCusto: obraForm,
      responsavelNome: responsavelForm,
      dataOcorrencia:
        new Date().toLocaleDateString("pt-BR") +
        " " +
        new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      motivoDetalhado: motivoForm || "Ocorrência registrada no almoxarifado central.",
      auditadoBlocoK: true,
    };

    setOcorrencias([nova, ...ocorrencias]);
    setModalNovaOcorrencia(false);
    exibirToast?.(`Baixa de avaria/perda de ${reais(total)} registrada e auditada no SPED Bloco K e Razão Único!`);
  };

  const handleAtualizarContagem = (itemId: string, valorStr: string) => {
    if (!inventarioAtivo) return;
    const valor = valorStr === "" ? null : Number(valorStr);

    setInventarioAtivo((prev) => {
      if (!prev) return null;
      const novosItens = prev.itens.map((it) => {
        if (it.id !== itemId) return it;
        const divergencia = valor === null ? null : valor - it.saldoSistema;
        const impacto = divergencia === null ? 0 : divergencia * it.custoMedio;
        return {
          ...it,
          saldoContado: valor,
          divergencia,
          impactoFinanceiro: impacto,
        };
      });
      const itensDiv = novosItens.filter((i) => i.divergencia !== null && i.divergencia !== 0).length;
      const impactoLiq = novosItens.reduce((acc, i) => acc + i.impactoFinanceiro, 0);
      return {
        ...prev,
        itens: novosItens,
        itensDivergentes: itensDiv,
        impactoLiquido: impactoLiq,
      };
    });
  };

  const handleConcluirInventario = () => {
    if (!inventarioAtivo) return;
    const pendentes = inventarioAtivo.itens.some((i) => i.saldoContado === null);
    if (pendentes) {
      exibirToast?.("Por favor complete a contagem de todos os itens antes de concluir o inventário.");
      return;
    }

    const totalItens = inventarioAtivo.itens.length;
    const itensCertos = inventarioAtivo.itens.filter((i) => i.divergencia === 0).length;
    const acuracidade = totalItens > 0 ? (itensCertos / totalItens) * 100 : 100;

    const concluido: InventarioCiclico = {
      ...inventarioAtivo,
      status: "concluido",
      dataConclusao:
        new Date().toLocaleDateString("pt-BR") +
        " " +
        new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      acuracidadePct: Number(acuracidade.toFixed(1)),
    };

    setInventarios((prev) => prev.map((i) => (i.id === concluido.id ? concluido : i)));
    setInventarioAtivo(concluido);
    exibirToast?.(
      `Inventário ${concluido.numero} concluído com sucesso! Acuracidade apurada: ${acuracidade.toFixed(1)}%. Ajustes auditados aplicados ao saldo de estoque.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE ACURACIDADE E AUDITORIA */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ACURACIDADE DE ESTOQUE</span>
            <ShieldCheck size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{totaisKpis.acuracidadeMedia}%</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Meta Corporativa: 98.0%</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TOTAL DE PERDAS & AVARIAS</span>
            <TrendingDown size={18} color="#ef4444" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#ef4444" }}>{reais(totaisKpis.totalPerdas)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>
            {totaisKpis.totalItensAvariados} itens avariados no mês
          </span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>INVENTÁRIOS AUDITADOS</span>
            <ClipboardList size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0284c7" }}>
            {totaisKpis.inventariosConcluidos} concluídos
          </div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>Rotativos semanais</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>SPED FISCAL BLOCO K</span>
            <CheckCircle2 size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>100% REGULAR</div>
          <span style={{ fontSize: 12, color: "#8b5cf6", fontWeight: 700 }}>SEFAZ-MT Sincronizada</span>
        </div>
      </div>

      {/* SEÇÃO PRINCIPAL: CONTAGEM DE INVENTÁRIO CÍCLICO E REGISTRO DE BAIXA */}
      <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 18, alignItems: "start" }}>
        {/* TABELA DE CONTAGEM CEGA DO INVENTÁRIO ATIVO */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: 10,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 900, color: "#0f172a" }}>
                  {inventarioAtivo ? inventarioAtivo.numero : "Nenhum inventário ativo"}
                </h3>
                {inventarioAtivo && (
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontSize: 11,
                      fontWeight: 800,
                      background: inventarioAtivo.status === "aberto" ? "#fef3c7" : "#dcfce7",
                      color: inventarioAtivo.status === "aberto" ? "#92400e" : "#166534",
                      textTransform: "uppercase",
                    }}
                  >
                    {inventarioAtivo.status}
                  </span>
                )}
              </div>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                {inventarioAtivo?.categoriaAlvo} · {inventarioAtivo?.deposito}
              </span>
            </div>

            {inventarioAtivo && inventarioAtivo.status === "aberto" && (
              <button
                type="button"
                onClick={handleConcluirInventario}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <CheckCircle2 size={15} /> Concluir e Ajustar Estoque
              </button>
            )}
          </div>

          {inventarioAtivo && (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", color: "#475569", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px" }}>Item / Insumo</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Sistema</th>
                    <th style={{ padding: "8px 10px", textAlign: "center", width: 90 }}>Contado</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Divergência</th>
                    <th style={{ padding: "8px 10px", textAlign: "right" }}>Impacto (R$)</th>
                  </tr>
                </thead>
                <tbody>
                  {inventarioAtivo.itens.map((it) => {
                    const isDiv = it.divergencia !== null && it.divergencia !== 0;
                    return (
                      <tr key={it.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "10px 10px" }}>
                          <strong style={{ color: "#0f172a", display: "block" }}>{it.produtoNome}</strong>
                          <span style={{ fontSize: 11, color: "#64748b" }}>
                            {it.categoria} ({it.unidade})
                          </span>
                        </td>
                        <td style={{ padding: "10px 10px", textAlign: "right", fontWeight: 700, color: "#334155" }}>
                          {it.saldoSistema} {it.unidade}
                        </td>
                        <td style={{ padding: "10px 10px", textAlign: "center" }}>
                          {inventarioAtivo.status === "aberto" ? (
                            <input
                              type="number"
                              defaultValue={it.saldoContado ?? ""}
                              onBlur={(e) => handleAtualizarContagem(it.id, e.target.value)}
                              placeholder="0"
                              style={{
                                width: 70,
                                padding: "4px 6px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                textAlign: "center",
                                fontWeight: 700,
                              }}
                            />
                          ) : (
                            <strong>{it.saldoContado ?? "—"}</strong>
                          )}
                        </td>
                        <td
                          style={{
                            padding: "10px 10px",
                            textAlign: "right",
                            fontWeight: 800,
                            color: isDiv ? (it.divergencia! < 0 ? "#dc2626" : "#16a34a") : "#64748b",
                          }}
                        >
                          {it.divergencia !== null
                            ? `${it.divergencia > 0 ? "+" : ""}${it.divergencia} ${it.unidade}`
                            : "—"}
                        </td>
                        <td
                          style={{
                            padding: "10px 10px",
                            textAlign: "right",
                            fontWeight: 800,
                            color: isDiv ? (it.impactoFinanceiro < 0 ? "#dc2626" : "#16a34a") : "#64748b",
                          }}
                        >
                          {it.divergencia !== null ? reais(it.impactoFinanceiro) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* PAINEL LATERAL: REGISTRAR OCORRÊNCIA E HISTÓRICO */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>Registrar Avaria ou Perda</h4>
              <button
                type="button"
                onClick={() => setModalNovaOcorrencia(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "none",
                  background: "#fee2e2",
                  color: "#dc2626",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Plus size={14} /> Nova Ocorrência
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Gera baixa automática de saldo, trilha de auditoria e impacto contábil imediato no DRE da empresa.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
              {ocorrencias.slice(0, 3).map((oc) => (
                <div
                  key={oc.id}
                  style={{
                    background: "#f8fafc",
                    borderRadius: 8,
                    padding: "10px 12px",
                    border: "1px solid #f1f5f9",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                    <strong style={{ fontSize: 12, color: "#0f172a" }}>{oc.produtoNome}</strong>
                    <span style={{ fontSize: 12, fontWeight: 800, color: "#dc2626" }}>-{reais(oc.custoTotal)}</span>
                  </div>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {oc.quantidade} {oc.unidade} · {oc.tipoNome} ({oc.obraCentroCusto})
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 20,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>
              Abrir Novo Inventário Cíclico
            </h4>
            <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
              Programação de contagem rotativa para auditoria semestral ou quinzenal de itens de Curva A e B.
            </p>
            <button
              type="button"
              onClick={() => {
                exibirToast?.("Novo ciclo de inventário rotativo aberto para a categoria Hidráulica!");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "9px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                fontSize: 13,
                fontWeight: 700,
                color: "#334155",
                cursor: "pointer",
              }}
            >
              <RefreshCw size={15} /> Iniciar Contagem Cíclica
            </button>
          </div>
        </div>
      </div>

      {/* MODAL REGISTRAR NOVA OCORRÊNCIA */}
      {modalNovaOcorrencia && (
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
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 540,
              width: "100%",
              padding: "24px 28px",
              boxShadow: "0 25px 50px rgba(0,0,0,0.3)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  Registrar Ocorrência de Baixa / Avaria
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Auditoria de perdas com integração ao SPED Bloco K e DRE.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaOcorrencia(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarOcorrencia} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Motivo da Baixa / Natureza da Ocorrência
                </label>
                <select
                  value={tipoOcorrencia}
                  onChange={(e) => setTipoOcorrencia(e.target.value as OcorrenciaPerda["tipo"])}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                >
                  <option value="avaria_transporte">Avaria no Transporte / Descarga</option>
                  <option value="quebra_canteiro">Quebra Operacional em Canteiro de Obras</option>
                  <option value="vencimento_estrago">Perda por Vencimento / Estrago / Empedramento</option>
                  <option value="consumo_interno">Consumo Interno de Manutenção Predial</option>
                  <option value="cortesia_garantia">Garantia / Cortesia Pós-Obra (Resolve)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Produto / Insumo
                </label>
                <input
                  type="text"
                  required
                  value={produtoNomeForm}
                  onChange={(e) => setProdutoNomeForm(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Quantidade
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={quantidadeForm}
                    onChange={(e) => setQuantidadeForm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Unidade
                  </label>
                  <input
                    type="text"
                    value={unidadeForm}
                    onChange={(e) => setUnidadeForm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Custo Unit (R$)
                  </label>
                  <input
                    type="text"
                    value={custoUnitForm}
                    onChange={(e) => setCustoUnitForm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Centro de Custo / Obra
                  </label>
                  <input
                    type="text"
                    value={obraForm}
                    onChange={(e) => setObraForm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                    Responsável / Almoxarife
                  </label>
                  <input
                    type="text"
                    value={responsavelForm}
                    onChange={(e) => setResponsavelForm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 4 }}>
                  Descrição Detalhada do Ocorrido
                </label>
                <textarea
                  rows={2}
                  placeholder="Ex: Sacos rompidos durante movimentação com empilhadeira."
                  value={motivoForm}
                  onChange={(e) => setMotivoForm(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaOcorrencia(false)}
                  style={{
                    padding: "10px 18px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: 13,
                    fontWeight: 700,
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
                    background: "#dc2626",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Registrar Baixa Auditada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
