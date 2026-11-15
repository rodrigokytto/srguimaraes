import { Plus } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelOficinaManutencaoProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface ItemPeca {
  codigo: string;
  descricao: string;
  qtd: number;
  vlrUnit: number;
}

interface OrdemServico {
  id: string;
  numeroOs: string;
  veiculoPrefixo: string;
  tipoVeiculo: string;
  placa: string;
  horimetroTambor: number;
  kmChassi: number;
  tipoManutencao: string;
  descricao: string;
  status: "aberta" | "em_execucao" | "concluida";
  dataAbertura: string;
  dataConclusao: string | null;
  mecanico: string;
  custoPecas: number;
  custoMaoDeObra: number;
  custoTotal: number;
  itensAplicados: ItemPeca[];
  checklist: Record<string, string>;
}

export const PainelOficinaManutencaoErpKytto: React.FC<PainelOficinaManutencaoProps> = ({ exibirToast }) => {
  const [ordens, setOrdens] = useState<OrdemServico[]>([
    {
      id: "OS-2026-031",
      numeroOs: "OS-031/2026",
      veiculoPrefixo: "BT-08",
      tipoVeiculo: "Caminhão Betoneira 8m³ Mercedes Atego 2730",
      placa: "OBE-4481",
      horimetroTambor: 2480,
      kmChassi: 114200,
      tipoManutencao: "Preventiva 500h (Redutor & Tambor)",
      descricao:
        "Revisão periódica redutor PMP P4300, substituição óleo sintético ISO VG 220 e engraxamento das pistas de rolamento.",
      status: "concluida",
      dataAbertura: "10/11/2026 08:00",
      dataConclusao: "10/11/2026 16:30",
      mecanico: "Valdecir Oliveira (Chefe de Oficina)",
      custoPecas: 1840.0,
      custoMaoDeObra: 650.0,
      custoTotal: 2490.0,
      itensAplicados: [
        { codigo: "PEC-RED-01", descricao: "Óleo Sintético Redutor ISO VG 220 (16L)", qtd: 16, vlrUnit: 85.0 },
        { codigo: "PEC-GRX-02", descricao: "Graxa Especial Lítio EP-2 Alta Carga (2kg)", qtd: 2, vlrUnit: 90.0 },
        { codigo: "PEC-FLT-09", descricao: "Filtro Hidráulico Betoneira Pressão", qtd: 1, vlrUnit: 300.0 },
      ],
      checklist: {
        desgastePalhetasHelicoidais: "conforme_espessura_4mm",
        vedacaoEixoRedutor: "sem_vazamento",
        bicosAspercaoAgua: "desobstruidos",
        coneCargaDescarga: "sem_trincas",
      },
    },
    {
      id: "OS-2026-032",
      numeroOs: "OS-032/2026",
      veiculoPrefixo: "PA-02",
      tipoVeiculo: "Pá Carregadeira Caterpillar 924K",
      placa: "MÁQUINA-02",
      horimetroTambor: 3950,
      kmChassi: 0,
      tipoManutencao: "Corretiva Hidráulica",
      descricao:
        "Troca de mangueira hidráulica de basculamento da caçamba e calibração de pressão de alívio no comando.",
      status: "em_execucao",
      dataAbertura: "14/11/2026 09:15",
      dataConclusao: null,
      mecanico: "Elton Silva (Mecânico Hidráulico)",
      custoPecas: 720.0,
      custoMaoDeObra: 400.0,
      custoTotal: 1120.0,
      itensAplicados: [
        { codigo: "MANG-HID-04", descricao: "Mangueira Hidráulica 4 Tramas 3/4 pol", qtd: 1, vlrUnit: 480.0 },
        { codigo: "OLEO-68", descricao: "Fluido Hidráulico ISO 68 Reposição (12L)", qtd: 12, vlrUnit: 20.0 },
      ],
      checklist: {
        cilindrosBasculamento: "em_reparo",
        pinosEBuchasArticulacao: "lubrificados",
        pressaoSistemaBar: "210_bar",
      },
    },
  ]);

  const [modalNovaOs, setModalNovaOs] = useState(false);
  const [formOs, setFormOs] = useState({
    veiculoPrefixo: "BT-10",
    tipoVeiculo: "Caminhão Betoneira 8m³",
    placa: "TGA-5566",
    horimetroTambor: 1540,
    kmChassi: 68000,
    tipoManutencao: "Preventiva 250h",
    descricao: "Troca de filtros de ar, diesel e engraxamento de cruzetas.",
    mecanico: "Valdecir Oliveira (Chefe de Oficina)",
    custoPecas: 450.0,
    custoMaoDeObra: 250.0,
  });

  const handleSalvarNovaOs = () => {
    const nova: OrdemServico = {
      id: `OS-2026-0${ordens.length + 33}`,
      numeroOs: `OS-0${ordens.length + 33}/2026`,
      veiculoPrefixo: formOs.veiculoPrefixo,
      tipoVeiculo: formOs.tipoVeiculo,
      placa: formOs.placa,
      horimetroTambor: Number(formOs.horimetroTambor),
      kmChassi: Number(formOs.kmChassi),
      tipoManutencao: formOs.tipoManutencao,
      descricao: formOs.descricao,
      status: "aberta",
      dataAbertura: new Date().toLocaleString("pt-BR"),
      dataConclusao: null,
      mecanico: formOs.mecanico,
      custoPecas: Number(formOs.custoPecas),
      custoMaoDeObra: Number(formOs.custoMaoDeObra),
      custoTotal: Number(formOs.custoPecas) + Number(formOs.custoMaoDeObra),
      itensAplicados: [],
      checklist: { geral: "inspecionado" },
    };
    setOrdens([nova, ...ordens]);
    setModalNovaOs(false);
    exibirToast?.(`Ordem de Serviço ${nova.numeroOs} aberta para ${nova.veiculoPrefixo}.`, "sucesso");
  };

  const handleFinalizarOs = (os: OrdemServico) => {
    const atualizadas = ordens.map((o) =>
      o.id === os.id ? { ...o, status: "concluida" as const, dataConclusao: new Date().toLocaleString("pt-BR") } : o,
    );
    setOrdens(atualizadas);
    exibirToast?.(
      `OS ${os.numeroOs} finalizada com sucesso! Veículo ${os.veiculoPrefixo} liberado para expedição e evento despachado para RH/Folha e Ultra.`,
      "sucesso",
    );
  };

  return (
    <div style={{ padding: "20px", background: "#f8fafc", minHeight: "100%" }}>
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#d97706",
                color: "#ffffff",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              FROTAS & OFICINA
            </span>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Ordem de Serviço (OS) & Manutenção Preventiva de Frotas
            </h2>
          </div>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Gestão mecânica de caminhões betoneira, pás carregadeiras e bombas de concreto com horímetro e Km.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalNovaOs(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "#d97706",
            color: "#ffffff",
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          <Plus size={16} /> Abrir Nova Ordem de Serviço
        </button>
      </div>

      {/* CARDS RESUMO */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Total de Ordens Registradas</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {ordens.length} ordens
          </div>
          <div style={{ fontSize: "11px", color: "#059669", marginTop: 4 }}>Disponibilidade de frota 96%</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Em Execução no Pátio</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#d97706", marginTop: 4 }}>
            {ordens.filter((o) => o.status !== "concluida").length} veículos
          </div>
          <div style={{ fontSize: "11px", color: "#d97706", marginTop: 4 }}>Previsão de liberação hoje</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Custo Médio Manutenção</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            R${" "}
            {(ordens.reduce((acc, o) => acc + o.custoTotal, 0) / (ordens.length || 1)).toLocaleString("pt-BR", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
          <div style={{ fontSize: "11px", color: "#0284c7", marginTop: 4 }}>Peças + Mão de Obra</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Sincronização Barramento</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>Automática</div>
          <div style={{ fontSize: "11px", color: "#7c3aed", marginTop: 4 }}>RH / Folha ⇄ Canteiro Ultra</div>
        </div>
      </div>

      {/* LISTA DE ORDENS DE SERVIÇO */}
      <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 16px 0" }}>
          Ordens de Serviço de Oficina Ativas
        </h3>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {ordens.map((os) => (
            <div
              key={os.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "16px",
                background: os.status === "concluida" ? "#f8fafc" : "#ffffff",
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
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        background: "#0f172a",
                        color: "#ffffff",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: 800,
                      }}
                    >
                      {os.numeroOs}
                    </span>
                    <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                      {os.veiculoPrefixo} · {os.tipoVeiculo}
                    </strong>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>(Placa: {os.placa})</span>
                  </div>
                  <div style={{ fontSize: "13px", color: "#475569", marginTop: 4 }}>
                    <strong>Tipo:</strong> {os.tipoManutencao} | <strong>Mecânico:</strong> {os.mecanico}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "9999px",
                      fontSize: "11px",
                      fontWeight: 700,
                      background: os.status === "concluida" ? "#dcfce7" : "#fef3c7",
                      color: os.status === "concluida" ? "#166534" : "#92400e",
                    }}
                  >
                    {os.status.toUpperCase()}
                  </span>

                  {os.status !== "concluida" && (
                    <button
                      type="button"
                      onClick={() => handleFinalizarOs(os)}
                      style={{
                        background: "#16a34a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Concluir OS & Liberar Frota
                    </button>
                  )}
                </div>
              </div>

              <p style={{ margin: "10px 0 0 0", fontSize: "12px", color: "#334155" }}>{os.descricao}</p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                  gap: 10,
                  marginTop: 12,
                  padding: "10px",
                  background: "#f1f5f9",
                  borderRadius: "6px",
                  fontSize: "11px",
                }}
              >
                <div>
                  <span style={{ color: "#64748b" }}>Horímetro Tambor:</span>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>{os.horimetroTambor} horas</div>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Km do Chassi:</span>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>{os.kmChassi.toLocaleString("pt-BR")} km</div>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Custo Peças:</span>
                  <div style={{ fontWeight: 800, color: "#0f172a" }}>R$ {os.custoPecas.toFixed(2)}</div>
                </div>
                <div>
                  <span style={{ color: "#64748b" }}>Custo Total:</span>
                  <div style={{ fontWeight: 800, color: "#0284c7" }}>R$ {os.custoTotal.toFixed(2)}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL NOVA OS */}
      {modalNovaOs && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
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
              borderRadius: "12px",
              padding: "24px",
              maxWidth: "500px",
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)",
            }}
          >
            <h3 style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", margin: "0 0 16px 0" }}>
              Abrir Ordem de Serviço de Frota
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Prefixo do Veículo</label>
                  <input
                    type="text"
                    value={formOs.veiculoPrefixo}
                    onChange={(e) => setFormOs({ ...formOs, veiculoPrefixo: e.target.value })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Placa</label>
                  <input
                    type="text"
                    value={formOs.placa}
                    onChange={(e) => setFormOs({ ...formOs, placa: e.target.value })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Tipo de Manutenção</label>
                <input
                  type="text"
                  value={formOs.tipoManutencao}
                  onChange={(e) => setFormOs({ ...formOs, tipoManutencao: e.target.value })}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Descrição dos Serviços</label>
                <textarea
                  value={formOs.descricao}
                  onChange={(e) => setFormOs({ ...formOs, descricao: e.target.value })}
                  rows={3}
                  style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Horímetro Tambor (h)</label>
                  <input
                    type="number"
                    value={formOs.horimetroTambor}
                    onChange={(e) => setFormOs({ ...formOs, horimetroTambor: Number(e.target.value) })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>Km do Chassi</label>
                  <input
                    type="number"
                    value={formOs.kmChassi}
                    onChange={(e) => setFormOs({ ...formOs, kmChassi: Number(e.target.value) })}
                    style={{ width: "100%", padding: "8px", borderRadius: "6px", border: "1px solid #cbd5e1" }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
              <button
                type="button"
                onClick={() => setModalNovaOs(false)}
                style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #cbd5e1", background: "#f8fafc" }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSalvarNovaOs}
                style={{
                  padding: "8px 16px",
                  borderRadius: "6px",
                  border: "none",
                  background: "#d97706",
                  color: "#ffffff",
                  fontWeight: 700,
                }}
              >
                Abrir Ordem de Serviço
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PainelOficinaManutencaoErpKytto;
