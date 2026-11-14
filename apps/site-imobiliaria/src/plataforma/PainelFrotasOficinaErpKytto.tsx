import { Fuel, Plus, ShieldCheck, Truck, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

interface PainelFrotasOficinaErpKyttoProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

export interface RegistroManutencaoFrota {
  id: string;
  data: string;
  tipo: "preventiva" | "corretiva" | "oleo_filtros" | "pneus";
  descricao: string;
  kmRegistrado: number;
  oficinaFornecedor: string;
  custoTotal: number;
  status: "concluida" | "em_andamento" | "agendada";
}

export interface VeiculoFrota {
  id: string;
  placa: string;
  codigoTombamento: string;
  modelo: string;
  marca: string;
  ano: number;
  motoristaResponsavel: string;
  setorAlocacao: string;
  kmAtual: number;
  kmUltimaRevisao: number;
  kmProximaRevisao: number;
  consumoMedioKmL: number;
  combustivelTipo: "flex" | "diesel_s10" | "gasolina";
  statusOperacional: "disponivel" | "em_obra" | "em_manutencao";
  nivelTanquePct: number;
  historicoManutencoes: RegistroManutencaoFrota[];
}

const VEICULOS_PADRAO: VeiculoFrota[] = [
  {
    id: "veic-01",
    placa: "RRA-4E89",
    codigoTombamento: "PAT-TGA-00102",
    modelo: "Fiorino Furgão 1.4 EVO",
    marca: "Fiat",
    ano: 2023,
    motoristaResponsavel: "Valdir Pereira (Equipe 01)",
    setorAlocacao: "Resolve Casa Nova · Obras e Reparos",
    kmAtual: 42150,
    kmUltimaRevisao: 40000,
    kmProximaRevisao: 50000,
    consumoMedioKmL: 11.8,
    combustivelTipo: "flex",
    statusOperacional: "disponivel",
    nivelTanquePct: 85,
    historicoManutencoes: [
      {
        id: "man-01",
        data: "15/10/2026",
        tipo: "oleo_filtros",
        descricao: "Troca de Óleo 5W30 Sintético + Filtros de Óleo, Ar e Combustível",
        kmRegistrado: 40000,
        oficinaFornecedor: "Auto Mecânica Tangará Centro",
        custoTotal: 480.0,
        status: "concluida",
      },
    ],
  },
  {
    id: "veic-02",
    placa: "RRD-9H12",
    codigoTombamento: "PAT-TGA-00103",
    modelo: "Strada Endurance Cabine Dupla 1.3",
    marca: "Fiat",
    ano: 2023,
    motoristaResponsavel: "Eng. Paulo Roberto (Supervisão)",
    setorAlocacao: "Supervisão e Medições Técnicas MT",
    kmAtual: 38400,
    kmUltimaRevisao: 30000,
    kmProximaRevisao: 40000,
    consumoMedioKmL: 12.4,
    combustivelTipo: "flex",
    statusOperacional: "em_obra",
    nivelTanquePct: 60,
    historicoManutencoes: [
      {
        id: "man-02",
        data: "20/09/2026",
        tipo: "preventiva",
        descricao: "Alinhamento 3D, Balanceamento e Rodízio de Pneus Pirelli ATR",
        kmRegistrado: 30000,
        oficinaFornecedor: "Centro Automotivo Parecis",
        custoTotal: 320.0,
        status: "concluida",
      },
    ],
  },
  {
    id: "veic-03",
    placa: "TGA-BET-01",
    codigoTombamento: "PAT-TGA-00215",
    modelo: "Betoneira 400L com Motor Diesel 10HP",
    marca: "Menegotti",
    ano: 2022,
    motoristaResponsavel: "Marcos Rogério (Operador)",
    setorAlocacao: "Canteiro Central Residencial Manacás",
    kmAtual: 1850,
    kmUltimaRevisao: 1500,
    kmProximaRevisao: 2000,
    consumoMedioKmL: 3.5,
    combustivelTipo: "diesel_s10",
    statusOperacional: "em_obra",
    nivelTanquePct: 90,
    historicoManutencoes: [
      {
        id: "man-03",
        data: "05/11/2026",
        tipo: "oleo_filtros",
        descricao: "Troca de Correia Dentada e Óleo Lubrificante SAE 15W40",
        kmRegistrado: 1500,
        oficinaFornecedor: "Oficina Agrícola Vale do Parecis",
        custoTotal: 290.0,
        status: "concluida",
      },
    ],
  },
];

export default function PainelFrotasOficinaErpKytto({
  empresaAtivaId: _empresaAtivaId = "todas",
  exibirToast,
}: PainelFrotasOficinaErpKyttoProps) {
  const [veiculos, setVeiculos] = useState<VeiculoFrota[]>(VEICULOS_PADRAO);
  const [veiculoSelecionado, setVeiculoSelecionado] = useState<VeiculoFrota | null>(VEICULOS_PADRAO[0] || null);
  const [modalChecklist, setModalChecklist] = useState<boolean>(false);
  const [modalAbastecimento, setModalAbastecimento] = useState<boolean>(false);

  // Form Abastecimento
  const [abastLitros, setAbastLitros] = useState("45");
  const [abastValorTotal, setAbastValorTotal] = useState("265.50");
  const [abastKm, setAbastKm] = useState("42200");
  const [abastPosto, setAbastPosto] = useState("Posto Petrobras Lions TGA");

  const totaisKpis = useMemo(() => {
    const totalVeiculos = veiculos.length;
    const emOperacao = veiculos.filter((v) => v.statusOperacional !== "em_manutencao").length;
    const custoManutencoesMes = veiculos.reduce((acc, v) => {
      return acc + v.historicoManutencoes.reduce((sub, m) => sub + m.custoTotal, 0);
    }, 0);
    const mediaKmL = (veiculos.reduce((acc, v) => acc + v.consumoMedioKmL, 0) / totalVeiculos).toFixed(1);
    return { totalVeiculos, emOperacao, custoManutencoesMes, mediaKmL };
  }, [veiculos]);

  const registrarAbastecimento = (e: React.FormEvent) => {
    e.preventDefault();
    if (!veiculoSelecionado) return;
    const kmNovo = Number.parseInt(abastKm, 10);
    setVeiculos((prev) =>
      prev.map((v) => (v.id === veiculoSelecionado.id ? { ...v, kmAtual: kmNovo, nivelTanquePct: 100 } : v)),
    );
    setModalAbastecimento(false);
    exibirToast?.(
      `Abastecimento de ${abastLitros}L (${reais(Number.parseFloat(abastValorTotal))}) registrado no ${veiculoSelecionado.modelo}! Lançado no Contas a Pagar do Razão Único.`,
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* KPIS DE FROTAS & MANUTENÇÃO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>FROTA TOTAL DE VEÍCULOS</span>
            <Truck size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#0f172a" }}>{totaisKpis.totalVeiculos} unidades</div>
          <span style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>
            {totaisKpis.emOperacao} ativos em canteiro
          </span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>CONSUMO MÉDIO DA FROTA</span>
            <Fuel size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#16a34a" }}>{totaisKpis.mediaKmL} km/L</div>
          <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>Monitoramento de combustível</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>CUSTO DE MANUTENÇÃO (MÊS)</span>
            <Wrench size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#8b5cf6" }}>{reais(totaisKpis.custoManutencoesMes)}</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Revisões & preventiva</span>
        </div>

        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>CHECKLIST DIÁRIO DE SAÍDA</span>
            <ShieldCheck size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: "#d97706" }}>100% HOMOLOGADO</div>
          <span style={{ fontSize: 12, color: "#64748b" }}>Inspeção antes de ir à obra</span>
        </div>
      </div>

      {/* PAINEL DE FROTAS: LISTA E DETALHES */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1.8fr", gap: 18, alignItems: "start" }}>
        {/* LISTA DE VEÍCULOS */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h4 style={{ margin: 0, fontSize: 15, fontWeight: 800, color: "#0f172a" }}>Veículos & Frotas Tangará</h4>
            <button
              type="button"
              onClick={() => exibirToast?.("Cadastrar novo veículo ou maquinário com placa/tombamento patrimonial.")}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "6px 10px",
                borderRadius: 6,
                border: "none",
                background: "#0284c7",
                color: "#ffffff",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> Novo Veículo
            </button>
          </div>

          {veiculos.map((v) => {
            const selecionado = veiculoSelecionado?.id === v.id;
            return (
              <button
                type="button"
                key={v.id}
                onClick={() => setVeiculoSelecionado(v)}
                style={{
                  background: selecionado ? "#f0f9ff" : "#ffffff",
                  borderRadius: 10,
                  border: `1px solid ${selecionado ? "#0284c7" : "#e2e8f0"}`,
                  padding: 14,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  textAlign: "left",
                  width: "100%",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 900,
                        letterSpacing: 1,
                      }}
                    >
                      {v.placa}
                    </span>
                    <strong style={{ fontSize: 13, color: "#0f172a" }}>{v.modelo}</strong>
                  </div>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 800,
                      background: v.statusOperacional === "disponivel" ? "#dcfce7" : "#fef3c7",
                      color: v.statusOperacional === "disponivel" ? "#166534" : "#92400e",
                      textTransform: "uppercase",
                    }}
                  >
                    {v.statusOperacional}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#334155" }}>
                  Motorista: {v.motoristaResponsavel} · {v.kmAtual} km
                </div>
                <span style={{ fontSize: 11, color: "#64748b" }}>
                  Tombamento: {v.codigoTombamento} · Próxima Revisão: {v.kmProximaRevisao} km
                </span>
              </button>
            );
          })}
        </div>

        {/* DETALHES DO VEÍCULO SELECIONADO */}
        {veiculoSelecionado && (
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: 22,
              display: "flex",
              flexDirection: "column",
              gap: 16,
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
                <span style={{ fontSize: 12, fontWeight: 800, color: "#0284c7" }}>
                  FICHA TÉCNICA · {veiculoSelecionado.placa}
                </span>
                <h3 style={{ margin: "2px 0 4px 0", fontSize: 18, fontWeight: 900, color: "#0f172a" }}>
                  {veiculoSelecionado.modelo} ({veiculoSelecionado.ano})
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Setor: {veiculoSelecionado.setorAlocacao} · Motorista:{" "}
                  <strong>{veiculoSelecionado.motoristaResponsavel}</strong>
                </span>
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalAbastecimento(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Fuel size={14} /> Abastecer
                </button>
                <button
                  type="button"
                  onClick={() => setModalChecklist(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <ShieldCheck size={14} /> Checklist Saída
                </button>
              </div>
            </div>

            {/* STATUS DE QUILOMETRAGEM E REVISÃO */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>KM ATUAL</span>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#0f172a" }}>{veiculoSelecionado.kmAtual} km</div>
              </div>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>PRÓXIMA REVISÃO</span>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#0284c7" }}>
                  {veiculoSelecionado.kmProximaRevisao} km
                </div>
              </div>
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>CONSUMO MÉDIO</span>
                <div style={{ fontSize: 16, fontWeight: 900, color: "#16a34a" }}>
                  {veiculoSelecionado.consumoMedioKmL} km/L
                </div>
              </div>
            </div>

            {/* HISTÓRICO DE MANUTENÇÕES */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                  Histórico de Revisões & Manutenções Mecânicas
                </h4>
                <button
                  type="button"
                  onClick={() => exibirToast?.(`Lançar nova OS de manutenção para ${veiculoSelecionado.modelo}.`)}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#0284c7",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  + Nova Manutenção
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {veiculoSelecionado.historicoManutencoes.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      background: "#f8fafc",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      padding: 12,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 13, color: "#0f172a" }}>{m.descricao}</strong>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {m.data} · {m.kmRegistrado} km · {m.oficinaFornecedor}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a" }}>{reais(m.custoTotal)}</div>
                      <span style={{ fontSize: 10, color: "#16a34a", fontWeight: 800 }}>CONCLUÍDA</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL CHECKLIST DE SAÍDA */}
      {modalChecklist && veiculoSelecionado && (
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
              maxWidth: 500,
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Checklist de Inspeção Diária · {veiculoSelecionado.placa}
            </h3>
            <p style={{ margin: "0 0 16px 0", fontSize: 12, color: "#64748b" }}>
              Conferência dos itens de segurança antes de deslocamento para os canteiros de obras.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                "Nível de Óleo do Motor e Água do Radiador OK",
                "Pressão e Calibragem dos 4 Pneus + Estepe OK",
                "Lâmpadas, Faróis, Setas e Freio em funcionamento",
                "Macaco hidráulico, Chave de Roda e Triângulo presentes",
                "Documento CRLV 2026 e Seguro Obrigatório válidos",
              ].map((item) => (
                <label
                  key={item}
                  style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#334155" }}
                >
                  <input type="checkbox" defaultChecked />
                  {item}
                </label>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalChecklist(false)}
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
                type="button"
                onClick={() => {
                  setModalChecklist(false);
                  exibirToast?.(
                    `Checklist diário do veículo ${veiculoSelecionado.placa} homologado com sucesso pelo motorista!`,
                  );
                }}
                style={{
                  padding: "8px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#16a34a",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Homologar Saída
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL REGISTRO DE ABASTECIMENTO */}
      {modalAbastecimento && veiculoSelecionado && (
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
            <h3 style={{ margin: "0 0 10px 0", fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
              Registro de Abastecimento · {veiculoSelecionado.placa}
            </h3>

            <form onSubmit={registrarAbastecimento} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Posto Fornecedor
                </label>
                <input
                  type="text"
                  required
                  value={abastPosto}
                  onChange={(e) => setAbastPosto(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Quilometragem (Km)
                  </label>
                  <input
                    type="number"
                    required
                    value={abastKm}
                    onChange={(e) => setAbastKm(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                    Litros Abastecidos
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={abastLitros}
                    onChange={(e) => setAbastLitros(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>
                  Valor Total Pago (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={abastValorTotal}
                  onChange={(e) => setAbastValorTotal(e.target.value)}
                  style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                <button
                  type="button"
                  onClick={() => setModalAbastecimento(false)}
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
                    padding: "8px 18px",
                    borderRadius: 8,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Gravar Abastecimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
