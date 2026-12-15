import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { CalculosAreas, CalculosTrafego, TipologiaPredial } from "./tipos-prediais";

interface PropsAbaTrafegoPrumadas {
  tipologia: TipologiaPredial;
  numPavimentos: number;
  numElevadores: number;
  trafegoElevadores: CalculosTrafego;
  areas: CalculosAreas;
}

export function AbaTrafegoPrumadas({
  tipologia,
  numPavimentos: _numPavimentos,
  numElevadores,
  trafegoElevadores,
  areas: _areas,
}: PropsAbaTrafegoPrumadas) {
  const prumadas = [
    {
      nome: "Prumada Elétrica Busway 800A (Barramento Blindado)",
      norma: "NBR 5410 / IEC 61439-6",
      desc: "Barramento blindado compacto com condutores em alumínio estanhado e isolamento em filme de poliéster. Caixas de derivação (tap-off) com disjuntores em cada andar para alimentação dos quadros de medição.",
      cor: "#eab308",
      vazaoOuCarga: "800 A · 380/220V",
    },
    {
      nome: "Prumada de Água Fria & Quente (PPR Termofundido DN 110mm)",
      norma: "NBR 5626",
      desc: "Tubulação de polipropileno copolímero random (PPR) classe PN 20 ligada ao barrilete superior. Estações com Válvulas Redutoras de Pressão (VRP) a cada 4 pavimentos para garantir pressão dinâmica entre 10 e 40 mca.",
      cor: "#0284c7",
      vazaoOuCarga: "Pressão: 10 a 40 mca",
    },
    {
      nome: "Prumada de Esgoto com Atenuação Acústica (DN 100/150mm)",
      norma: "NBR 8160 / NBR 15575",
      desc: "Tubos e conexões mineralizados de parede espessa com junta elástica integrada (linha Silentium/Redux). Atenuação de ruídos de descarga para menos de 15 dB(A) entre dormitórios e áreas sociais.",
      cor: "#10b981",
      vazaoOuCarga: "Atenuação acústica < 15 dB(A)",
    },
    {
      nome: "Rede de Hidrantes e Sprinklers (Aço Carbono Grooved 4 pol)",
      norma: "NBR 13714 / IT-CBMMT",
      desc: "Tubulação de aço carbono schedule 40 com união por acoplamento mecânico ranhurado (Grooved) resistente a 300 psi. Alimentada pela Reserva Técnica de Incêndio (RTI de 30.000 litros) e bombas de pressurização jockey.",
      cor: "#dc2626",
      vazaoOuCarga: "RTI 30.000 L · 12 bar",
    },
    {
      nome: "Prumada de Gás GLP Canalizado (PEX Multicamadas DN 25mm)",
      norma: "NBR 15526",
      desc: "Tubos PEX-AL-PEX com alma de alumínio contínua e medição individualizada no hall de serviço. Válvulas de bloqueio com solenóide e corte rápido interligadas à central de alarme de gás.",
      cor: "#ea580c",
      vazaoOuCarga: "Medição individual por andar",
    },
    {
      nome: "Duto de Pressurização de Escadas de Emergência (NBR 9077)",
      norma: "NBR 14880 / IT-CBMMT",
      desc: "Duto vertical em chapa galvanizada isolada com grelhas de insuflamento balanceadas por damper corta-fogo. Dois ventiladores axiais redundantes acionados automaticamente por sensores de fumaça.",
      cor: "#06b6d4",
      vazaoOuCarga: "Vazão: 18.000 m³/h",
    },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* 1. SEÇÃO DE CÁLCULO DE TRÁFEGO DE ELEVADORES NBR 16858 */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <span
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: "4px",
                  textTransform: "uppercase",
                }}
              >
                ABNT NBR 16858 / NBR 5665
              </span>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Cálculo de Tráfego de Elevadores & Intervalo de Espera
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#0f172a" }}>
              Dimensionamento do Sistema de Transporte Vertical
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            {trafegoElevadores.atendeNorma ? (
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <CheckCircle2 size={16} /> Conformidade Plena com a Norma NBR
              </span>
            ) : (
              <span
                style={{
                  background: "#fef2f2",
                  color: "#b91c1c",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <AlertTriangle size={16} /> Requer Adição de Cabine ou Aumento de Velocidade
              </span>
            )}
          </div>
        </div>

        {/* CARDS DE CÁLCULO DE TRÁFEGO */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>População Total do Edifício:</span>
            <div style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a", marginTop: "4px" }}>
              {trafegoElevadores.populacaoTotal} pessoas
            </div>
            <small style={{ color: "#64748b", fontSize: "11px" }}>
              {tipologia.populacaoPorUnidade} pessoas / unidade
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Capacidade Exigida em 5 Min:</span>
            <div style={{ fontSize: "20px", fontWeight: 900, color: "#E0531A", marginTop: "4px" }}>
              {trafegoElevadores.hc5Exigido} pessoas (10%)
            </div>
            <small style={{ color: "#E0531A", fontSize: "11px" }}>
              Capacidade Real: {trafegoElevadores.capacidadeTransportada5Min} pessoas
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Velocidade Nominal:</span>
            <div style={{ fontSize: "20px", fontWeight: 900, color: "#2563eb", marginTop: "4px" }}>
              {trafegoElevadores.velocidadeElevador.toFixed(2)} m/s
            </div>
            <small style={{ color: "#2563eb", fontSize: "11px" }}>
              Percurso: {trafegoElevadores.percursoMetros.toFixed(1)} m de torre
            </small>
          </div>

          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Tempo Médio de Espera (Hall):</span>
            <div style={{ fontSize: "20px", fontWeight: 900, color: "#059669", marginTop: "4px" }}>
              {trafegoElevadores.intervaloEsperaSegundos} segundos
            </div>
            <small style={{ color: "#059669", fontSize: "11px" }}>Meta NBR Alto Padrão: &lt; 45s</small>
          </div>
        </div>

        {/* ESPECIFICAÇÃO DE ENGENHARIA GUIMARÃES */}
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: "10px",
            padding: "16px",
            display: "flex",
            gap: "14px",
            alignItems: "flex-start",
          }}
        >
          <Info size={20} color="#2563eb" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div style={{ fontSize: "12.5px", color: "#1e3a8a", lineHeight: 1.5 }}>
            <strong>Diretriz de Especificação Técnica Guimarães:</strong>
            <br />
            Recomendada a instalação de <strong>{numElevadores} elevadores MRL (sem casa de máquinas)</strong> com
            motores de ímãs permanentes síncronos (PMSM) e inversores regenerativos VVVF, proporcionando até 40% de
            economia de energia. Cabines com acabamento em aço inox 304 escovado, iluminação LED indireta, sistema de
            pesagem de carga eletrônico e dispositivo de resgate automático para nivelamento em caso de queda de energia
            da concessionária (Energisa-MT).
          </div>
        </div>
      </div>

      {/* 2. MATRIZ DE PRUMADAS VERTICAIS (MEP) */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "24px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
        }}
      >
        <div style={{ marginBottom: "16px" }}>
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
            Engenharia de Shafts & Prumadas Técnicas do Edifício
          </h3>
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Dimensionamento das redes verticais de instalações elétricas, hidráulicas, incêndio, gás e climatização
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px" }}>
          {prumadas.map((p) => (
            <div
              key={p.nome}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "16px",
                borderLeft: `4px solid ${p.cor}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "8px",
                  gap: "8px",
                }}
              >
                <strong style={{ fontSize: "13px", color: "#0f172a" }}>{p.nome}</strong>
                <span
                  style={{
                    fontSize: "10px",
                    background: "#ffffff",
                    border: "1px solid #cbd5e1",
                    color: "#475569",
                    padding: "2px 6px",
                    borderRadius: "4px",
                    fontWeight: 700,
                  }}
                >
                  {p.norma}
                </span>
              </div>
              <p style={{ margin: "0 0 10px 0", fontSize: "12px", color: "#475569", lineHeight: 1.4 }}>{p.desc}</p>
              <div style={{ fontSize: "11px", fontWeight: 700, color: p.cor }}>{p.vazaoOuCarga}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
export default AbaTrafegoPrumadas;
