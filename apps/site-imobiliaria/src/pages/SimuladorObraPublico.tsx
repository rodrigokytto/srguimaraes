import { Calculator, Flame, Layers, MessageCircle, ShieldCheck, Sparkles, Sun, Waves, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export const TIPOLOGIAS_OBRA = [
  {
    id: "casa-terrea",
    titulo: "Casa Térrea Contemporânea",
    descricao: "Projeto linear com integração de ambientes, ventilação cruzada e pé direito duplo social.",
    padroes: {
      normal: { cub: 2680, nome: "Padrão Normal (R1-N)" },
      alto: { cub: 3420, nome: "Alto Padrão Guimarães (R1-A)" },
      luxo: { cub: 4350, nome: "Luxo Prime Sob Medida" },
    },
    mesesBase: 7,
  },
  {
    id: "sobrado",
    titulo: "Sobrado Residencial de Alto Padrão",
    descricao: "Dois pavimentos com suítes master, sacadas amplas, mezanino e estrutura para elevador privativo.",
    padroes: {
      normal: { cub: 2950, nome: "Padrão Normal" },
      alto: { cub: 3850, nome: "Alto Padrão Guimarães" },
      luxo: { cub: 4980, nome: "Luxo Prime Sob Medida" },
    },
    mesesBase: 10,
  },
  {
    id: "edificio",
    titulo: "Edifício Residencial ou Comercial",
    descricao: "Múltiplos pavimentos com estrutura em concreto armado protendido e fachada envidraçada.",
    padroes: {
      normal: { cub: 3120, nome: "Padrão Normal (PP-4)" },
      alto: { cub: 4100, nome: "Alto Padrão Guimarães" },
      luxo: { cub: 5400, nome: "Luxo Corporativo" },
    },
    mesesBase: 16,
  },
  {
    id: "galpao",
    titulo: "Galpão Logístico ou Agroindustrial",
    descricao: "Pé-direito livre de 10m a 14m, piso de alta resistência polido (6 tf/m²) e tesouras metálicas.",
    padroes: {
      normal: { cub: 1650, nome: "Industrial Padrão" },
      alto: { cub: 2150, nome: "Logístico Prime c/ Doca" },
      luxo: { cub: 2800, nome: "Agroindustrial Climatizado" },
    },
    mesesBase: 6,
  },
];

export const OPCIONAIS_PREMIUM = [
  {
    id: "piscina",
    titulo: "Piscina em Concreto Armado c/ Borda Infinita",
    descricao: "Revestimento em pedra hijau, hidromassagem, iluminação LED RGB e aquecimento solar.",
    valor: 75000,
    icone: Waves,
  },
  {
    id: "gourmet",
    titulo: "Espaço Gourmet Integrado Premium",
    descricao: "Churrasqueira parrilla automatizada, bancada em quartzo calacatta e ilha com coifa em inox.",
    valor: 48000,
    icone: Flame,
  },
  {
    id: "solar",
    titulo: "Usina Solar Fotovoltaica Integrada",
    descricao: "Microgeração distribuída com microinversores gerando até 1.400 kWh/mês com monitoramento por app.",
    valor: 42000,
    icone: Sun,
  },
  {
    id: "automacao",
    titulo: "Automação Residencial Smart Home",
    descricao: "Controle por smartphone e voz para climatização, iluminação dimerizada, persianas e fechaduras.",
    valor: 32000,
    icone: Zap,
  },
  {
    id: "esquadrias",
    titulo: "Esquadrias Alumínio Linha Gold / Minimalista",
    descricao: "Perfis pretos microtexturizados, vidros laminados acústicos de controle solar e trilhos embutidos.",
    valor: 58000,
    icone: Layers,
  },
  {
    id: "paisagismo",
    titulo: "Paisagismo Tropical & Irrigação Automatizada",
    descricao:
      "Jardim exuberante com espécies tropicais adultas, grama esmeralda e sistema de gotejamento programável.",
    valor: 24000,
    icone: Sparkles,
  },
];

export function SimuladorObraPublico() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);

  useSeo({
    titulo: "Simulador de Custos de Obra · Guimarães Construtora",
    descricao:
      "Simule o valor estimado da sua construção com base no CUB-MT Sinduscon e padrão executivo da Guimarães Construtora.",
  });

  const [tipologiaId, setTipologiaId] = useState<string>("sobrado");
  const [padraoId, setPadraoId] = useState<"normal" | "alto" | "luxo">("alto");
  const [areaM2, setAreaM2] = useState<number>(280);
  const [opcionaisMarcados, setOpcionaisMarcados] = useState<string[]>(["piscina", "gourmet", "solar"]);

  const tipologiaAtual = useMemo(() => {
    return (TIPOLOGIAS_OBRA.find((t) => t.id === tipologiaId) ?? TIPOLOGIAS_OBRA[0])!;
  }, [tipologiaId]);

  const valorCubMetro = useMemo(() => {
    return tipologiaAtual.padroes[padraoId].cub;
  }, [tipologiaAtual, padraoId]);

  const custoConstrucaoBase = useMemo(() => {
    return areaM2 * valorCubMetro;
  }, [areaM2, valorCubMetro]);

  const totalOpcionais = useMemo(() => {
    return opcionaisMarcados.reduce((total, id) => {
      const op = OPCIONAIS_PREMIUM.find((item) => item.id === id);
      return total + (op ? op.valor : 0);
    }, 0);
  }, [opcionaisMarcados]);

  const valorTotalEstimado = useMemo(() => {
    return custoConstrucaoBase + totalOpcionais;
  }, [custoConstrucaoBase, totalOpcionais]);

  const valorMetroQuadradoTotal = useMemo(() => {
    return areaM2 > 0 ? valorTotalEstimado / areaM2 : 0;
  }, [valorTotalEstimado, areaM2]);

  const prazoEstimadoMeses = useMemo(() => {
    const base = tipologiaAtual.mesesBase;
    const fatorArea = areaM2 > 300 ? 1.2 : areaM2 > 150 ? 1.0 : 0.85;
    return Math.round(base * fatorArea);
  }, [tipologiaAtual, areaM2]);

  const alternarOpcional = (id: string) => {
    setOpcionaisMarcados((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // Gerar link e texto do WhatsApp oficial
  const linkWhatsApp = useMemo(() => {
    const texto = encodeURIComponent(
      `Olá Guimarães Construtora! Gostaria de receber uma proposta executiva detalhada.\n\n` +
        `• Empreendimento: ${tipologiaAtual.titulo}\n` +
        `• Padrão de Acabamento: ${tipologiaAtual.padroes[padraoId].nome}\n` +
        `• Área Estimada: ${areaM2} m²\n` +
        `• Opcionais Selecionados: ${opcionaisMarcados.length} itens\n` +
        `• Estimativa Simulada: ${reais(valorTotalEstimado)} (${reais(valorMetroQuadradoTotal)}/m²)\n` +
        `• Prazo Estimado: ~${prazoEstimadoMeses} meses\n\n` +
        `Gostaria de agendar uma reunião técnica com os engenheiros da Guimarães!`,
    );
    const foneLimpo = (
      site.contatos?.whatsappPlantao ||
      site.contatos?.whatsappVendas ||
      site.contatos?.telefoneFixo ||
      "65999999999"
    ).replace(/\D/g, "");
    return `https://wa.me/55${foneLimpo}?text=${texto}`;
  }, [
    tipologiaAtual,
    padraoId,
    areaM2,
    opcionaisMarcados,
    valorTotalEstimado,
    valorMetroQuadradoTotal,
    prazoEstimadoMeses,
    site,
  ]);

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", paddingBottom: "60px" }}>
      {/* Hero Banner do Simulador */}
      <section
        style={{
          background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
          color: "#ffffff",
          padding: "60px 20px 80px 20px",
          textAlign: "center",
          position: "relative",
          borderBottom: "3px solid #E0531A",
        }}
      >
        <div style={{ maxWidth: "860px", margin: "0 auto" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(224, 83, 26, 0.2)",
              color: "#fb923c",
              border: "1px solid rgba(224, 83, 26, 0.4)",
              borderRadius: "999px",
              padding: "6px 16px",
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: "16px",
            }}
          >
            <Calculator size={15} /> SIMULADOR OFICIAL DE CUSTOS DE CONSTRUÇÃO
          </div>
          <h1
            style={{
              fontSize: "clamp(26px, 4vw, 42px)",
              fontWeight: 900,
              lineHeight: 1.2,
              letterSpacing: "-0.5px",
              margin: "0 0 16px 0",
            }}
          >
            Planeje sua Obra com a Precisão da <span style={{ color: "#E0531A" }}>Guimarães Construtora</span>
          </h1>
          <p
            style={{
              fontSize: "clamp(15px, 2vw, 18px)",
              color: "#cbd5e1",
              lineHeight: 1.6,
              margin: "0 auto 24px auto",
              maxWidth: "680px",
            }}
          >
            Estime em tempo real o valor de investimento da sua construção residencial ou comercial com base nos índices
            reais do CUB-MT (Sinduscon) e na engenharia de custos Guimarães.
          </p>
          <div style={{ fontSize: "13px", color: "#94a3b8" }}>"Solidez que constrói. Confiança que realiza."</div>
        </div>
      </section>

      {/* Conteúdo Central em Grid Responsivo */}
      <div
        style={{
          maxWidth: "1240px",
          margin: "-40px auto 0 auto",
          padding: "0 16px",
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: "28px",
        }}
      >
        {/* Painel Esquerdo: Seletores de Tipologia, Padrão, Área e Opcionais */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Passo 1: Tipologia da Obra */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <span
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  fontWeight: 800,
                }}
              >
                1
              </span>
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Qual é o tipo de construção que você deseja?
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {TIPOLOGIAS_OBRA.map((t) => {
                const ativo = tipologiaId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTipologiaId(t.id)}
                    style={{
                      textAlign: "left",
                      padding: "16px",
                      borderRadius: "12px",
                      border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: ativo ? "#fff7ed" : "#f8fafc",
                      cursor: "pointer",
                      transition: "all 0.2s",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        fontSize: "14px",
                        color: ativo ? "#c2410c" : "#0f172a",
                        marginBottom: "4px",
                      }}
                    >
                      {t.titulo}
                    </strong>
                    <p style={{ margin: 0, fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>{t.descricao}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Passo 2: Padrão de Acabamento & Área Construída */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <span
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  fontWeight: 800,
                }}
              >
                2
              </span>
              <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Padrão de Acabamento & Metragem Quadrada
              </h2>
            </div>

            {/* Seletor de Padrão */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "24px" }}>
              {(["normal", "alto", "luxo"] as const).map((pKey) => {
                const ativo = padraoId === pKey;
                const info = tipologiaAtual.padroes[pKey];
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => setPadraoId(pKey)}
                    style={{
                      padding: "14px 10px",
                      borderRadius: "10px",
                      border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: ativo ? "#fff7ed" : "#ffffff",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ fontSize: "13px", fontWeight: 800, color: ativo ? "#c2410c" : "#0f172a" }}>
                      {info.nome}
                    </div>
                    <div style={{ fontSize: "14px", fontWeight: 900, color: "#E0531A", marginTop: "4px" }}>
                      {reais(info.cub)}/m²
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Slider de Área em m² */}
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span style={{ fontSize: "14px", fontWeight: 700, color: "#334155" }}>Área Construída Desejada:</span>
                <span style={{ fontSize: "20px", fontWeight: 900, color: "#0f172a" }}>
                  {areaM2} <span style={{ fontSize: "14px", fontWeight: 600, color: "#64748b" }}>m²</span>
                </span>
              </div>
              <input
                type="range"
                min="60"
                max="800"
                step="5"
                value={areaM2}
                onChange={(e) => setAreaM2(Number(e.target.value))}
                style={{ width: "100%", accentColor: "#E0531A", height: "8px" }}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "11px",
                  color: "#94a3b8",
                  marginTop: "4px",
                }}
              >
                <span>60 m² (Compacta)</span>
                <span>250 m² (Padrão Médio)</span>
                <span>500 m² (Mansão)</span>
                <span>800 m² (Alto Porte)</span>
              </div>
            </div>
          </div>

          {/* Passo 3: Opcionais de Valor Agregado */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
              <span
                style={{
                  background: "#E0531A",
                  color: "#ffffff",
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "13px",
                  fontWeight: 800,
                }}
              >
                3
              </span>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Opcionais de Conforto e Lazer
                </h2>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Selecione os diferenciais construtivos para incluir na simulação
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              {OPCIONAIS_PREMIUM.map((op) => {
                const marcado = opcionaisMarcados.includes(op.id);
                const _Icone = op.icone;
                return (
                  <div
                    key={op.id}
                    onClick={() => alternarOpcional(op.id)}
                    style={{
                      padding: "14px",
                      borderRadius: "10px",
                      border: marcado ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: marcado ? "#fff7ed" : "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "8px",
                      transition: "all 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={() => {}}
                        style={{ marginTop: "3px", accentColor: "#E0531A" }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>{op.titulo}</strong>
                        <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "#64748b", lineHeight: 1.4 }}>
                          {op.descricao}
                        </p>
                      </div>
                    </div>
                    <div style={{ textAlign: "right", fontSize: "13px", fontWeight: 800, color: "#E0531A" }}>
                      +{reais(op.valor)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Painel Direito: Resumo do Investimento & Ação WhatsApp */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Card Flutuante com Resumo */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "28px",
              border: "2px solid #E0531A",
              boxShadow: "0 10px 30px rgba(224, 83, 26, 0.12)",
              position: "sticky",
              top: "20px",
            }}
          >
            <div style={{ borderBottom: "1px solid #f1f5f9", paddingBottom: "16px", marginBottom: "16px" }}>
              <span
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  display: "inline-block",
                  marginBottom: "8px",
                }}
              >
                ESTIMATIVA PRELIMINAR
              </span>
              <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>Investimento Total Estimado</div>
              <div style={{ fontSize: "36px", fontWeight: 900, color: "#0f172a", letterSpacing: "-1px" }}>
                {reais(valorTotalEstimado)}
              </div>
              <div style={{ fontSize: "13px", color: "#E0531A", fontWeight: 700, marginTop: "4px" }}>
                Equivalente a {reais(valorMetroQuadradoTotal)} por m²
              </div>
            </div>

            {/* Linhas de Decomposição */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px", fontSize: "13px" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>
                  Construção ({areaM2} m² × {reais(valorCubMetro)}):
                </span>
                <strong style={{ color: "#0f172a" }}>{reais(custoConstrucaoBase)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Opcionais ({opcionaisMarcados.length} selecionados):</span>
                <strong style={{ color: "#0f172a" }}>+{reais(totalOpcionais)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Prazo Estimado de Execução:</span>
                <strong style={{ color: "#059669" }}>~{prazoEstimadoMeses} meses</strong>
              </div>
            </div>

            {/* Garantias Guimarães Construtora */}
            <div
              style={{
                background: "#f8fafc",
                padding: "14px",
                borderRadius: "10px",
                border: "1px solid #e2e8f0",
                marginBottom: "20px",
                fontSize: "12px",
                color: "#475569",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "#0f172a" }}>
                <ShieldCheck size={16} color="#059669" /> Garantias Guimarães Construtora:
              </div>
              <div>• Contrato com preço fechado ou administração com taxa fixa</div>
              <div>• Acompanhamento diário no Portal do Cliente com fotos e Curva S</div>
              <div>• Garantia estrutural de 5 anos e assistência técnica pós-entrega</div>
            </div>

            {/* Botão de Conversão WhatsApp */}
            <a
              href={linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "10px",
                background: "#25D366",
                color: "#ffffff",
                padding: "16px 20px",
                borderRadius: "12px",
                textDecoration: "none",
                fontWeight: 800,
                fontSize: "15px",
                boxShadow: "0 6px 20px rgba(37, 211, 102, 0.35)",
                transition: "all 0.2s",
                textAlign: "center",
              }}
            >
              <MessageCircle size={20} />
              Solicitar Orçamento Executivo no WhatsApp
            </a>

            <div style={{ textAlign: "center", marginTop: "12px" }}>
              <Link
                to="/construtora/ia-hub"
                style={{ fontSize: "12px", color: "#64748b", textDecoration: "underline" }}
              >
                Acessar Copiloto de IA de Engenharia da Plataforma
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SimuladorObraPublico;
