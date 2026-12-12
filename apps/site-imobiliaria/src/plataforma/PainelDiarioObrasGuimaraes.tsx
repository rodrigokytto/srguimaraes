import {
  Building2,
  Calendar,
  CheckCircle2,
  CloudSun,
  HardHat,
  MapPin,
  Printer,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";

export interface OperarioEfetivo {
  funcao: string;
  proprio: number;
  terceirizado: number;
  total: number;
}

export interface FrenteServicoRdo {
  id: string;
  cpuCodigo: string;
  descricao: string;
  localizacao: string;
  metaDia: string;
  concluidoDia: string;
  status: "concluido" | "em_andamento" | "paralisado";
}

export interface EquipamentoRdo {
  equipamento: string;
  quantidade: number;
  status: "operando" | "parado_manutencao" | "ocioso";
  horasUso: number;
}

export interface MaterialRecebidoRdo {
  material: string;
  quantidade: string;
  fornecedor: string;
  nf: string;
  corposDeProva?: number;
}

export const OBRAS_GUIMARAES = [
  {
    id: "obra-001",
    nome: "Residencial Guimarães Prime",
    cidade: "Cuiabá - MT",
    bairro: "Jardim das Américas",
    prazoTotalDias: 360,
    diasDecorridos: 168,
    engenheiro: "Rodrigo Ribeiro Gonçalves",
    crea: "CREA-MT 12.844/D",
  },
  {
    id: "obra-002",
    nome: "Edifício Solar do Pantanal",
    cidade: "Várzea Grande - MT",
    bairro: "Centro Sul",
    prazoTotalDias: 420,
    diasDecorridos: 210,
    engenheiro: "Rodrigo Ribeiro Gonçalves",
    crea: "CREA-MT 12.844/D",
  },
  {
    id: "obra-003",
    nome: "Condomínio Reserva das Palmeiras",
    cidade: "Tangará da Serra - MT",
    bairro: "Jardim Tarumã",
    prazoTotalDias: 300,
    diasDecorridos: 94,
    engenheiro: "Marcos Vinícius Guimarães",
    crea: "CREA-MT 15.902/D",
  },
];

export function PainelDiarioObrasGuimaraes() {
  const [obraId, setObraId] = useState<string>("obra-001");
  const [dataRdo, setDataRdo] = useState<string>("2026-12-12");
  const [numeroRdo, _setNumeroRdo] = useState<number>(48);
  const [abaAtiva, setAbaAtiva] = useState<"clima" | "efetivo" | "frentes" | "equipamentos" | "ia">("frentes");

  // Clima
  const [climaManha, setClimaManha] = useState<"bom" | "nublado" | "chuva_fraca" | "chuva_forte" | "impraticavel">(
    "bom",
  );
  const [climaTarde, setClimaTarde] = useState<"bom" | "nublado" | "chuva_fraca" | "chuva_forte" | "impraticavel">(
    "chuva_fraca",
  );
  const [climaNoite, setClimaNoite] = useState<"bom" | "nublado" | "chuva_fraca" | "chuva_forte" | "impraticavel">(
    "nublado",
  );
  const [obsClima, setObsClima] = useState<string>(
    "Pancada rápida de chuva às 15:20 que paralisou temporariamente a concretagem da laje por 35 minutos. Retomado após escoamento.",
  );

  // Efetivo
  const [efetivo, _setEfetivo] = useState<OperarioEfetivo[]>([
    { funcao: "Engenheiro Residente", proprio: 1, terceirizado: 0, total: 1 },
    { funcao: "Mestre de Obras", proprio: 1, terceirizado: 0, total: 1 },
    { funcao: "Encarregado Geral", proprio: 1, terceirizado: 0, total: 1 },
    { funcao: "Pedreiros Oficiais", proprio: 6, terceirizado: 4, total: 10 },
    { funcao: "Serventes de Obra", proprio: 8, terceirizado: 6, total: 14 },
    { funcao: "Carpinteiros de Forma", proprio: 2, terceirizado: 2, total: 4 },
    { funcao: "Armadores de Aço", proprio: 2, terceirizado: 3, total: 5 },
    { funcao: "Eletricistas Instaladores", proprio: 0, terceirizado: 3, total: 3 },
    { funcao: "Encanadores Hidráulicos", proprio: 0, terceirizado: 2, total: 2 },
    { funcao: "Pintores de Acabamento", proprio: 0, terceirizado: 2, total: 2 },
  ]);
  const [temaDds, setTemaDds] = useState<string>(
    "DDS nº 48: Trabalho seguro em altura (NR-35), amarração de talabartes duplos na laje do 4º pavimento e hidratação com calor intenso de Cuiabá.",
  );

  // Frentes de Serviço
  const [frentes, _setFrentes] = useState<FrenteServicoRdo[]>([
    {
      id: "f-1",
      cpuCodigo: "CPU-GUI-003",
      descricao: "Concretagem usinada de lajes e vigas (fck 30 MPa com bomba-lança)",
      localizacao: "Torre Alpha · Laje do 4º Pavimento",
      metaDia: "45 m³",
      concluidoDia: "42 m³",
      status: "concluido",
    },
    {
      id: "f-2",
      cpuCodigo: "CPU-GUI-005",
      descricao: "Alvenaria de vedação com bloco cerâmico 11,5x19x29 cm",
      localizacao: "Torre Alpha · 2º Pavimento (Apartamentos 201 a 204)",
      metaDia: "65 m²",
      concluidoDia: "68 m²",
      status: "concluido",
    },
    {
      id: "f-3",
      cpuCodigo: "CPU-GUI-011",
      descricao: "Tubulação de esgoto primário PVC Série Normal 100mm",
      localizacao: "Prumadas hidráulicas verticais · Shafts 1 a 4",
      metaDia: "25 m",
      concluidoDia: "20 m",
      status: "em_andamento",
    },
    {
      id: "f-4",
      cpuCodigo: "CPU-GUI-015",
      descricao: "Revestimento argamassa emboço/reboco interno paulista e=20mm",
      localizacao: "1º Pavimento · Áreas comuns e circulação",
      metaDia: "90 m²",
      concluidoDia: "85 m²",
      status: "em_andamento",
    },
  ]);

  // Equipamentos
  const [equipamentos, _setEquipamentos] = useState<EquipamentoRdo[]>([
    { equipamento: "Caminhão Betoneira 8m³ (Usina)", quantidade: 2, status: "operando", horasUso: 6.5 },
    { equipamento: "Bomba Estacionária de Concreto c/ Lança", quantidade: 1, status: "operando", horasUso: 5.0 },
    { equipamento: "Guincho de Coluna 500 kg", quantidade: 2, status: "operando", horasUso: 8.0 },
    { equipamento: "Betoneira 400L de apoio", quantidade: 1, status: "operando", horasUso: 4.0 },
    { equipamento: "Vibrador de Imersão para Concreto 45mm", quantidade: 3, status: "operando", horasUso: 6.0 },
    { equipamento: "Compactador tipo Sapo de Solo", quantidade: 1, status: "ocioso", horasUso: 0 },
  ]);

  // Materiais Recebidos
  const [materiaisRecebidos, _setMateriaisRecebidos] = useState<MaterialRecebidoRdo[]>([
    {
      material: "Concreto Usinado fck 30 MPa c/ brita 1 e slump 12±2",
      quantidade: "42 m³",
      fornecedor: "Mix Concreto Cuiabá Ltda",
      nf: "NF-e 028.491",
      corposDeProva: 6,
    },
    {
      material: "Bloco Cerâmico 9 furos 11,5x19x29 cm",
      quantidade: "3.200 un",
      fornecedor: "Cerâmica Tangará & Olaria MT",
      nf: "NF-e 014.220",
    },
    {
      material: 'Aço CA-50 nervurado 10.0mm (3/8") barras 12m',
      quantidade: "1.450 kg",
      fornecedor: "Aço & Ferro Mato Grosso / Gerdau",
      nf: "NF-e 089.102",
    },
  ]);

  // IA Síntese e Parecer
  const [parecerIa, setParecerIa] = useState<string>(
    `RELATÓRIO DE INTELIGÊNCIA TÉCNICA · GUIMARÃES COPILOTO (GEMINI 2.5 FLASH & DEEPSEEK-R1)

1. AVALIAÇÃO DE PRODUTIVIDADE DO DIA:
• O volume concretado de 42 m³ (93,3% da meta diária de 45 m³) atingiu padrão excelente de produtividade, mesmo com a interrupção pluviométrica de 35 minutos no meio da tarde.
• A alvenaria do 2º pavimento superou a meta diária (68 m² executados vs. 65 m² planejados), demonstrando boa cadência das equipes terceirizadas de pedreiros.
• O efetivo total em obra de 43 colaboradores (21 próprios e 22 terceirizados) representa 344 Homens-Hora produtivos no dia.

2. CONTROLE TECNOLÓGICO E QUALIDADE:
• Coleta regular de 6 corpos de prova de concreto usinado fck 30 MPa para ruptura aos 7, 14 e 28 dias conforme a ABNT NBR 5738 e NBR 5739. Rastreabilidade vinculada à NF-e 028.491.
• Slump test aferido no canteiro: 13 cm (dentro do intervalo especificado de 12±2 cm).

3. RECOMENDAÇÕES PARA O PRÓXIMO TURNO:
• Iniciar cura úmida contínua da laje do 4º pavimento nas primeiras 72 horas para prevenir fissuras de retração plástica, dado o clima quente e seco previsto para Cuiabá amanhã (máx. 36°C).
• Antecipar os pedidos de conexões de esgoto de 100mm junto ao suprimento para não gerar gargalo no avanço dos shafts verticais.`,
  );
  const [gerandoIa, setGerandoIa] = useState<boolean>(false);
  const [assinado, _setAssinado] = useState<boolean>(true);

  const obraSelecionada = useMemo(() => {
    return (OBRAS_GUIMARAES.find((o) => o.id === obraId) ?? OBRAS_GUIMARAES[0])!;
  }, [obraId]);

  const totalOperarios = useMemo(() => {
    return efetivo.reduce((acc, curr) => acc + curr.total, 0);
  }, [efetivo]);

  const totalHorasHomem = useMemo(() => {
    return totalOperarios * 8;
  }, [totalOperarios]);

  const simularAnaliseIa = () => {
    setGerandoIa(true);
    setTimeout(() => {
      setGerandoIa(false);
      setAbaAtiva("ia");
    }, 1200);
  };

  return (
    <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "20px 16px", color: "#1e293b" }}>
      <BarraNavegacaoRapidaModulos360 tituloModulo="Diário de Obras Digital (RDO) & Controle Tecnológico de Canteiro" />

      {/* Cabeçalho Executivo com Identidade Guimarães */}
      <div
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
          borderRadius: "16px",
          padding: "24px 28px",
          color: "#ffffff",
          marginBottom: "24px",
          boxShadow: "0 10px 25px -5px rgba(11, 25, 44, 0.3)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "20px",
          border: "1px solid rgba(224, 83, 26, 0.3)",
        }}
      >
        <div style={{ maxWidth: "720px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
            <span
              style={{
                background: "#E0531A",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              RDO Nº {String(numeroRdo).padStart(3, "0")}/2026
            </span>
            <span style={{ color: "#94a3b8", fontSize: "13px" }}>Portaria MTE · CREA-MT · ABNT NBR 12721</span>
            {assinado && (
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <CheckCircle2 size={12} /> ASSINADO DIGITALMENTE
              </span>
            )}
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "0 0 8px 0", letterSpacing: "-0.5px" }}>
            Diário de Obra Oficial · {obraSelecionada.nome}
          </h1>
          <p style={{ margin: 0, fontSize: "14px", color: "#cbd5e1", lineHeight: 1.5 }}>
            {obraSelecionada.bairro}, {obraSelecionada.cidade} · RT: {obraSelecionada.engenheiro} (
            {obraSelecionada.crea}) · Prazo: {obraSelecionada.diasDecorridos} de {obraSelecionada.prazoTotalDias} dias (
            {((obraSelecionada.diasDecorridos / obraSelecionada.prazoTotalDias) * 100).toFixed(1)}%)
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={simularAnaliseIa}
            style={{
              background: "linear-gradient(135deg, #E0531A 0%, #C2410C 100%)",
              border: "none",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(224, 83, 26, 0.4)",
            }}
          >
            <Sparkles size={16} /> {gerandoIa ? "Auditoria IA em curso..." : "Auditar com IA Copiloto"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: "#334155",
              border: "1px solid #475569",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Printer size={16} /> Imprimir RDO Timbrado
          </button>
        </div>
      </div>

      {/* Barra de Filtros: Obra e Data */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: "12px",
          padding: "14px 18px",
          border: "1px solid #e2e8f0",
          boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Building2 size={18} color="#E0531A" />
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#475569" }}>Obra Ativa:</span>
            <select
              value={obraId}
              onChange={(e) => setObraId(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                fontWeight: 600,
                color: "#0f172a",
                background: "#f8fafc",
              }}
            >
              {OBRAS_GUIMARAES.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.nome} ({o.cidade})
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Calendar size={18} color="#E0531A" />
            <span style={{ fontSize: "13px", fontWeight: 700, color: "#475569" }}>Data do Diário:</span>
            <input
              type="date"
              value={dataRdo}
              onChange={(e) => setDataRdo(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                fontWeight: 600,
                background: "#f8fafc",
              }}
            />
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <span style={{ fontSize: "13px", color: "#64748b" }}>Efetivo Total Presente:</span>
          <strong style={{ fontSize: "16px", color: "#0f172a" }}>{totalOperarios} trabalhadores</strong>
          <span style={{ fontSize: "12px", color: "#94a3b8" }}>({totalHorasHomem} H.h)</span>
        </div>
      </div>

      {/* Abas de Navegação do RDO */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "2px solid #e2e8f0",
          marginBottom: "24px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("frentes")}
          style={{
            padding: "12px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "frentes" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "frentes" ? "#E0531A" : "#64748b",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <HardHat size={16} /> Frentes de Serviço & CPUs ({frentes.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("clima")}
          style={{
            padding: "12px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "clima" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "clima" ? "#E0531A" : "#64748b",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CloudSun size={16} /> Condições Climáticas (MT)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("efetivo")}
          style={{
            padding: "12px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "efetivo" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "efetivo" ? "#E0531A" : "#64748b",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Users size={16} /> Mão de Obra & DDS ({totalOperarios})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("equipamentos")}
          style={{
            padding: "12px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "equipamentos" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "equipamentos" ? "#E0531A" : "#64748b",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Truck size={16} /> Equipamentos & Insumos Entregues
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("ia")}
          style={{
            padding: "12px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: "none",
            border: "none",
            borderBottom: abaAtiva === "ia" ? "3px solid #E0531A" : "3px solid transparent",
            color: abaAtiva === "ia" ? "#E0531A" : "#64748b",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Sparkles size={16} /> Auditoria IA & Assinatura Digital
        </button>
      </div>

      {/* Conteúdo da Aba Frentes de Serviço */}
      {abaAtiva === "frentes" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Atividades Executadas no Dia (Vinculadas às CPUs Guimarães)
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>4 frentes ativas hoje</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {frentes.map((f) => (
                <div
                  key={f.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: "10px",
                    padding: "16px",
                    background: f.status === "concluido" ? "#f8fafc" : "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "14px",
                  }}
                >
                  <div style={{ maxWidth: "600px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span
                        style={{
                          background: "#E0531A",
                          color: "#fff",
                          fontSize: "11px",
                          fontWeight: 700,
                          padding: "2px 8px",
                          borderRadius: "4px",
                        }}
                      >
                        {f.cpuCodigo}
                      </span>
                      <strong style={{ fontSize: "14px", color: "#0f172a" }}>{f.descricao}</strong>
                    </div>
                    <div
                      style={{ fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "6px" }}
                    >
                      <MapPin size={13} color="#E0531A" />
                      {f.localizacao}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "11px", color: "#94a3b8" }}>Meta vs. Realizado</div>
                      <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                        {f.concluidoDia} <span style={{ fontSize: "12px", color: "#64748b" }}>/ {f.metaDia}</span>
                      </div>
                    </div>

                    <span
                      style={{
                        padding: "6px 12px",
                        borderRadius: "20px",
                        fontSize: "11px",
                        fontWeight: 700,
                        background: f.status === "concluido" ? "#dcfce7" : "#fef9c3",
                        color: f.status === "concluido" ? "#166534" : "#854d0e",
                      }}
                    >
                      {f.status === "concluido" ? "Concluído Hoje" : "Em Andamento"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba Clima */}
      {abaAtiva === "clima" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
              Condições do Tempo por Período
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Manhã */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: "12px",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <div>
                  <strong style={{ fontSize: "14px", display: "block" }}>Manhã (07:00 - 12:00)</strong>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Sol forte · 31°C · Vento 12 km/h</span>
                </div>
                <select
                  value={climaManha}
                  onChange={(e) => setClimaManha(e.target.value as any)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  <option value="bom">Bom (Trabalhável)</option>
                  <option value="nublado">Nublado</option>
                  <option value="chuva_fraca">Chuva Fraca</option>
                  <option value="chuva_forte">Chuva Forte</option>
                  <option value="impraticavel">Impraticável</option>
                </select>
              </div>

              {/* Tarde */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  paddingBottom: "12px",
                  borderBottom: "1px solid #f1f5f9",
                }}
              >
                <div>
                  <strong style={{ fontSize: "14px", display: "block" }}>Tarde (13:00 - 17:00)</strong>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Pancada rápida · 34°C · Chuva 15mm</span>
                </div>
                <select
                  value={climaTarde}
                  onChange={(e) => setClimaTarde(e.target.value as any)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  <option value="bom">Bom (Trabalhável)</option>
                  <option value="nublado">Nublado</option>
                  <option value="chuva_fraca">Chuva Fraca (Passageira)</option>
                  <option value="chuva_forte">Chuva Forte</option>
                  <option value="impraticavel">Impraticável</option>
                </select>
              </div>

              {/* Noite */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <strong style={{ fontSize: "14px", display: "block" }}>Noite (18:00 - 22:00)</strong>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>Céu limpo · 27°C (Cura úmida)</span>
                </div>
                <select
                  value={climaNoite}
                  onChange={(e) => setClimaNoite(e.target.value as any)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  <option value="bom">Bom (Trabalhável)</option>
                  <option value="nublado">Nublado</option>
                  <option value="chuva_fraca">Chuva Fraca</option>
                  <option value="chuva_forte">Chuva Forte</option>
                  <option value="impraticavel">Impraticável</option>
                </select>
              </div>
            </div>
          </div>

          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 12px 0", color: "#0f172a" }}>
              Observações e Impacto no Cronograma
            </h3>
            <textarea
              rows={6}
              value={obsClima}
              onChange={(e) => setObsClima(e.target.value)}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                lineHeight: 1.5,
                color: "#1e293b",
              }}
            />
            <p style={{ margin: "10px 0 0 0", fontSize: "12px", color: "#64748b" }}>
              O registro meteorológico em diário de obra serve como prova formal perante a contratante e seguradora em
              caso de prorrogação justificada de prazo por caso fortuito ou força maior.
            </p>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba Efetivo */}
      {abaAtiva === "efetivo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Composição do Efetivo de Canteiro
              </h3>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#0f172a" }}>
                Total: {totalOperarios} colaboradores ({totalHorasHomem} Homens-Hora)
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                    <th style={{ textAlign: "left", padding: "10px 12px", fontWeight: 700, color: "#475569" }}>
                      Função / Categoria Profissional
                    </th>
                    <th style={{ textAlign: "center", padding: "10px 12px", fontWeight: 700, color: "#475569" }}>
                      Próprio Guimarães
                    </th>
                    <th style={{ textAlign: "center", padding: "10px 12px", fontWeight: 700, color: "#475569" }}>
                      Subempreitada
                    </th>
                    <th style={{ textAlign: "right", padding: "10px 12px", fontWeight: 700, color: "#475569" }}>
                      Total Efetivo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {efetivo.map((item, idx) => (
                    <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{item.funcao}</td>
                      <td style={{ textAlign: "center", padding: "10px 12px" }}>{item.proprio}</td>
                      <td style={{ textAlign: "center", padding: "10px 12px" }}>{item.terceirizado}</td>
                      <td style={{ textAlign: "right", padding: "10px 12px", fontWeight: 700 }}>{item.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div
              style={{
                marginTop: "20px",
                background: "#f8fafc",
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>
                Diálogo Diário de Segurança (DDS) & Segurança do Trabalho (NR-18 / NR-35)
              </div>
              <textarea
                rows={2}
                value={temaDds}
                onChange={(e) => setTemaDds(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba Equipamentos & Materiais */}
      {abaAtiva === "equipamentos" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* Equipamentos */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
              Equipamentos Mecânicos em Operação
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {equipamentos.map((eq, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    background: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "13px", display: "block" }}>{eq.equipamento}</strong>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      Qtd: {eq.quantidade} un · Horímetro: {eq.horasUso} horas
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "4px 8px",
                      borderRadius: "6px",
                      background: eq.status === "operando" ? "#dcfce7" : "#f1f5f9",
                      color: eq.status === "operando" ? "#166534" : "#64748b",
                    }}
                  >
                    {eq.status === "operando" ? "Em Operação" : "Ocioso"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Materiais e Insumos Entregues */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
              Insumos & Notas Fiscais Recebidas Hoje
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {materiaisRecebidos.map((mat, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "12px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    background: "#ffffff",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <strong style={{ fontSize: "13px", color: "#0f172a" }}>{mat.material}</strong>
                    <span style={{ fontSize: "13px", fontWeight: 800, color: "#E0531A" }}>{mat.quantidade}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748b" }}>
                    <span>Fornecedor: {mat.fornecedor}</span>
                    <span>{mat.nf}</span>
                  </div>
                  {mat.corposDeProva && (
                    <div style={{ marginTop: "6px", fontSize: "11px", color: "#059669", fontWeight: 700 }}>
                      ✓ {mat.corposDeProva} corpos de prova moldados para teste de resistência aos 7, 14 e 28 dias
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Conteúdo da Aba IA e Assinatura Digital */}
      {abaAtiva === "ia" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Parecer da IA Copiloto */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}
            >
              <h3
                style={{
                  fontSize: "16px",
                  fontWeight: 800,
                  margin: 0,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#0f172a",
                }}
              >
                <Sparkles size={18} color="#E0531A" />
                Síntese Executiva Gerada por Inteligência Artificial
              </h3>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Modelos: Gemini 2.5 Flash & DeepSeek-R1</span>
            </div>

            <textarea
              rows={12}
              value={parecerIa}
              onChange={(e) => setParecerIa(e.target.value)}
              style={{
                width: "100%",
                padding: "16px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontFamily: "monospace",
                fontSize: "12.5px",
                lineHeight: 1.6,
                color: "#1e293b",
                background: "#f8fafc",
              }}
            />
          </div>

          {/* Assinatura Digital do RT e Fiscal */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "14px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 2px 8px rgba(0,0,0,0.03)",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
              Termo de Fechamento & Assinatura Digital
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
              {/* Engenheiro Residente */}
              <div
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: "10px",
                  padding: "16px",
                  background: "#f8fafc",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Responsável Técnico da Obra
                </div>
                <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                  Eng. {obraSelecionada.engenheiro}
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>{obraSelecionada.crea}</div>
                <div
                  style={{
                    margin: "12px auto 0 auto",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "inline-block",
                  }}
                >
                  ✓ Assinado digitalmente via ICP-Brasil em 12/12/2026 às 17:15
                </div>
              </div>

              {/* Fiscal da Obra */}
              <div
                style={{
                  border: "1px dashed #cbd5e1",
                  borderRadius: "10px",
                  padding: "16px",
                  background: "#f8fafc",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Fiscal de Engenharia / Contratante
                </div>
                <div style={{ fontSize: "15px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                  Fiscalização Homologada
                </div>
                <div style={{ fontSize: "12px", color: "#64748b" }}>Guimarães Construtora & Investimentos</div>
                <div
                  style={{
                    margin: "12px auto 0 auto",
                    padding: "6px 12px",
                    borderRadius: "6px",
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "11px",
                    fontWeight: 700,
                    display: "inline-block",
                  }}
                >
                  ✓ Visto e Homologado pelo Fiscal da Obra
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PainelDiarioObrasGuimaraes;
