import {
  ArrowRight,
  Building2,
  Calculator,
  CheckCircle2,
  Flame,
  Layers,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Sun,
  Truck,
  Waves,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { reais } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export type CategoriaTipologia = "residencial" | "predios" | "industrial";

export interface TipologiaObra {
  id: string;
  categoria: CategoriaTipologia;
  codigo: string;
  titulo: string;
  descricao: string;
  padroes: {
    normal: { cub: number; nome: string };
    alto: { cub: number; nome: string };
    luxo: { cub: number; nome: string };
  };
  mesesBase: number;
  ehPredio?: boolean;
  pavimentosSugeridos?: number;
  subsolosSugeridos?: number;
  areaPavimentoSugerida?: number;
  unidadesPorAndar?: number;
}

export const TIPOLOGIAS_OBRA: TipologiaObra[] = [
  // Residencial Horizontal
  {
    id: "casa-terrea",
    categoria: "residencial",
    codigo: "R1-N",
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
    categoria: "residencial",
    codigo: "R1-A",
    titulo: "Sobrado Residencial de Alto Padrão",
    descricao: "Dois pavimentos com suítes master, sacadas amplas, mezanino e estrutura para elevador privativo.",
    padroes: {
      normal: { cub: 2950, nome: "Padrão Normal" },
      alto: { cub: 3850, nome: "Alto Padrão Guimarães" },
      luxo: { cub: 4980, nome: "Luxo Prime Sob Medida" },
    },
    mesesBase: 10,
  },

  // Prédios e Torres Verticais (NBR 12721 e CUB-MT)
  {
    id: "predio-r8",
    categoria: "predios",
    codigo: "R-8N",
    titulo: "Edifício Residencial Médio Porte (R-8)",
    descricao:
      "Edifício vertical de 8 pavimentos, 1 subsolo, elevador gearless, lajes nervuradas e apartamentos de 2 a 3 quartos.",
    padroes: {
      normal: { cub: 3180, nome: "Padrão Normal (R-8N)" },
      alto: { cub: 3890, nome: "Alto Padrão Guimarães (R-8A)" },
      luxo: { cub: 4650, nome: "Luxo Prime c/ Varanda Gourmet" },
    },
    mesesBase: 18,
    ehPredio: true,
    pavimentosSugeridos: 8,
    subsolosSugeridos: 1,
    areaPavimentoSugerida: 380,
    unidadesPorAndar: 4,
  },
  {
    id: "torre-r16",
    categoria: "predios",
    codigo: "R-16A",
    titulo: "Torre Residencial Alto Padrão (R-16)",
    descricao:
      "Torre de 16 pavimentos, 2 subsolos de garagem, 2 elevadores de alta velocidade, rooftop de lazer e concreto protendido.",
    padroes: {
      normal: { cub: 3450, nome: "Padrão Normal (R-16N)" },
      alto: { cub: 4190, nome: "Alto Padrão Guimarães (R-16A)" },
      luxo: { cub: 5280, nome: "Luxo Exclusivo Triple A" },
    },
    mesesBase: 24,
    ehPredio: true,
    pavimentosSugeridos: 16,
    subsolosSugeridos: 2,
    areaPavimentoSugerida: 450,
    unidadesPorAndar: 4,
  },
  {
    id: "torre-c8-corp",
    categoria: "predios",
    codigo: "C-8",
    titulo: "Edifício Comercial & Consultórios (C-8)",
    descricao:
      "Edifício de 8 pavimentos para clínicas e salas corporativas, lajes corporativas, estacionamento rotativo e acessibilidade NBR 9050.",
    padroes: {
      normal: { cub: 3320, nome: "Corporativo Padrão" },
      alto: { cub: 4050, nome: "Alto Padrão Clínicas & Escritórios" },
      luxo: { cub: 5100, nome: "Centro Médico & Empresarial Premium" },
    },
    mesesBase: 16,
    ehPredio: true,
    pavimentosSugeridos: 8,
    subsolosSugeridos: 2,
    areaPavimentoSugerida: 400,
    unidadesPorAndar: 6,
  },
  {
    id: "torre-c16-triple-a",
    categoria: "predios",
    codigo: "C-16",
    titulo: "Torre Corporativa Triple A (C-16)",
    descricao:
      "Torre corporativa de 16 pavimentos, pele de vidro structural glazing, subestação a seco dedicada, gerador 100% e piso elevado.",
    padroes: {
      normal: { cub: 3680, nome: "Corporativo Padrão C-16" },
      alto: { cub: 4480, nome: "Corporativo Triple A Guimarães" },
      luxo: { cub: 5850, nome: "Sede Corporativa de Luxo" },
    },
    mesesBase: 26,
    ehPredio: true,
    pavimentosSugeridos: 16,
    subsolosSugeridos: 3,
    areaPavimentoSugerida: 520,
    unidadesPorAndar: 4,
  },
  {
    id: "torre-mista-prime",
    categoria: "predios",
    codigo: "MIS-14",
    titulo: "Torre Mista Híbrida (Mall + Studios + Salas)",
    descricao:
      "Empreendimento multiúso de 14 pavimentos: Mall gastronômico no térreo, salas executivas e studios residenciais inteligentes.",
    padroes: {
      normal: { cub: 3550, nome: "Misto Integrado Normal" },
      alto: { cub: 4320, nome: "Alto Padrão Guimarães Misto" },
      luxo: { cub: 5450, nome: "Complexo Multiúso Prime" },
    },
    mesesBase: 22,
    ehPredio: true,
    pavimentosSugeridos: 14,
    subsolosSugeridos: 2,
    areaPavimentoSugerida: 480,
    unidadesPorAndar: 8,
  },

  // Industrial & Agro
  {
    id: "galpao",
    categoria: "industrial",
    codigo: "GI-L",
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

export interface OpcionalObra {
  id: string;
  titulo: string;
  descricao: string;
  valor: number;
  icone: any;
  exclusivoPredio?: boolean;
}

export const OPCIONAIS_PREMIUM: OpcionalObra[] = [
  // Opcionais Residenciais Gerais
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

  // Opcionais Especializados de Prédios e Construção Vertical
  {
    id: "elevador-gearless",
    titulo: "Par de Elevadores Gearless de Alta Velocidade (MRL)",
    descricao:
      "Elevadores sem casa de máquinas, velocidade 2.5 m/s, resgate automático nobreak e cabines panorâmicas em inox escovado.",
    valor: 260000,
    icone: Building2,
    exclusivoPredio: true,
  },
  {
    id: "pele-vidro",
    titulo: "Fachada Pele de Vidro Structural Glazing Unitizada",
    descricao:
      "Vidros laminados de controle solar low-e com atenuação acústica NBR 15575 e perfis anodizados estruturais.",
    valor: 290000,
    icone: Layers,
    exclusivoPredio: true,
  },
  {
    id: "subestacao-gerador",
    titulo: "Subestação a Seco 500 kVA & Gerador de Emergência c/ QTA",
    descricao:
      "Transformador a seco epóxi silencioso e grupo moto-gerador diesel carenado 180 kVA para 100% das áreas comuns e elevadores.",
    valor: 240000,
    icone: Zap,
    exclusivoPredio: true,
  },
  {
    id: "vrf-climatizacao",
    titulo: "Sistema de Climatização Central VRF Inverter Multi-Split",
    descricao:
      "Condensadoras de alto rendimento no rooftop, distribuição inteligente e menor consumo elétrico do mercado.",
    valor: 195000,
    icone: Sparkles,
    exclusivoPredio: true,
  },
  {
    id: "spcip-bombeiros",
    titulo: "Rede Completa de Sprinklers & Hidrantes Grooved CBMMT",
    descricao:
      "Tubulações de aço ranhuradas grooved, bicos automáticos de resposta rápida e pressurização com motobombas redundantes.",
    valor: 145000,
    icone: Flame,
    exclusivoPredio: true,
  },
];

export function SimuladorObraPublico() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);

  useSeo({
    titulo: "Simulador de Custos de Obra & Prédios Verticais · Guimarães Construtora",
    descricao:
      "Simule o valor estimado da sua construção residencial ou prédio vertical com base no CUB-MT Sinduscon e engenharia de custos Guimarães.",
  });

  // Filtro de Categoria
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaTipologia>("predios");
  const [tipologiaId, setTipologiaId] = useState<string>("torre-r16");
  const [padraoId, setPadraoId] = useState<"normal" | "alto" | "luxo">("alto");

  // Parâmetros para Construção Unifamiliar / Geral
  const [areaM2Unifamiliar, setAreaM2Unifamiliar] = useState<number>(320);

  // Parâmetros Específicos para Prédios e Construção Vertical
  const [numPavimentos, setNumPavimentos] = useState<number>(16);
  const [numSubsolos, setNumSubsolos] = useState<number>(2);
  const [areaPavimentoTipo, setAreaPavimentoTipo] = useState<number>(450);

  // Opcionais selecionados
  const [opcionaisMarcados, setOpcionaisMarcados] = useState<string[]>([
    "elevador-gearless",
    "pele-vidro",
    "subestacao-gerador",
  ]);

  // Tipologia Atual
  const tipologiaAtual = useMemo(() => {
    return (TIPOLOGIAS_OBRA.find((t) => t.id === tipologiaId) ?? TIPOLOGIAS_OBRA[3])!;
  }, [tipologiaId]);

  const ehPredio = Boolean(tipologiaAtual.ehPredio);

  // Trocar de Categoria e selecionar primeiro item
  const selecionarCategoria = (cat: CategoriaTipologia) => {
    setCategoriaAtiva(cat);
    const primeira = TIPOLOGIAS_OBRA.find((t) => t.categoria === cat);
    if (primeira) {
      setTipologiaId(primeira.id);
      if (primeira.ehPredio) {
        setNumPavimentos(primeira.pavimentosSugeridos || 12);
        setNumSubsolos(primeira.subsolosSugeridos || 2);
        setAreaPavimentoTipo(primeira.areaPavimentoSugerida || 420);
        // Ajusta opcionais típicos de prédio
        setOpcionaisMarcados(["elevador-gearless", "pele-vidro", "subestacao-gerador"]);
      } else {
        setOpcionaisMarcados(["piscina", "gourmet", "solar"]);
      }
    }
  };

  // Cálculo da Área Total Construída
  const areaTotalConstruida = useMemo(() => {
    if (ehPredio) {
      const areaTorre = numPavimentos * areaPavimentoTipo;
      const areaGaragens = numSubsolos * (areaPavimentoTipo * 1.15); // Subsolos costumam ocupar maior projeção
      return Math.round(areaTorre + areaGaragens);
    }
    return areaM2Unifamiliar;
  }, [ehPredio, numPavimentos, numSubsolos, areaPavimentoTipo, areaM2Unifamiliar]);

  const valorCubMetro = useMemo(() => {
    return tipologiaAtual.padroes[padraoId].cub;
  }, [tipologiaAtual, padraoId]);

  const custoConstrucaoBase = useMemo(() => {
    return areaTotalConstruida * valorCubMetro;
  }, [areaTotalConstruida, valorCubMetro]);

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
    return areaTotalConstruida > 0 ? valorTotalEstimado / areaTotalConstruida : 0;
  }, [valorTotalEstimado, areaTotalConstruida]);

  const prazoEstimadoMeses = useMemo(() => {
    if (ehPredio) {
      // Cálculo baseado na Linha de Balanço de lajes (takt de ~9 dias por laje + fundações + acabamento)
      const totalLajes = numPavimentos + numSubsolos;
      const mesesEstrutura = Math.ceil((totalLajes * 9) / 22);
      const mesesFundacoes = 3;
      const mesesAcabamentoEFachada = 8;
      return mesesFundacoes + mesesEstrutura + mesesAcabamentoEFachada;
    }
    const base = tipologiaAtual.mesesBase;
    const fatorArea = areaTotalConstruida > 300 ? 1.2 : areaTotalConstruida > 150 ? 1.0 : 0.85;
    return Math.round(base * fatorArea);
  }, [ehPredio, numPavimentos, numSubsolos, tipologiaAtual, areaTotalConstruida]);

  // VGV estimado para torres e prédios (multiplicador de 1.45x do custo direto da obra)
  const vgvEstimadoPredio = useMemo(() => {
    return valorTotalEstimado * 1.48;
  }, [valorTotalEstimado]);

  const alternarOpcional = (id: string) => {
    setOpcionaisMarcados((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // Gerar link e texto do WhatsApp oficial
  const linkWhatsApp = useMemo(() => {
    let detalhesExtra = "";
    if (ehPredio) {
      detalhesExtra =
        `• Pavimentos Tipo: ${numPavimentos} andares\n` +
        `• Subsolos de Garagem: ${numSubsolos} pavimentos\n` +
        `• Área por Pavimento: ${areaPavimentoTipo} m²\n` +
        `• Área Total Construída: ${areaTotalConstruida.toLocaleString("pt-BR")} m²\n` +
        `• VGV Projetado do Empreendimento: ${reais(vgvEstimadoPredio)}\n`;
    } else {
      detalhesExtra = `• Área Estimada: ${areaTotalConstruida} m²\n`;
    }

    const texto = encodeURIComponent(
      `Olá Guimarães Construtora! Gostaria de receber um Estudo de Viabilidade & Proposta Executiva.\n\n` +
        `• Empreendimento: ${tipologiaAtual.titulo} (${tipologiaAtual.codigo})\n` +
        `• Padrão de Acabamento: ${tipologiaAtual.padroes[padraoId].nome}\n` +
        detalhesExtra +
        `• Opcionais Selecionados: ${opcionaisMarcados.length} diferenciais\n` +
        `• Custo Estimado da Obra: ${reais(valorTotalEstimado)} (${reais(valorMetroQuadradoTotal)}/m²)\n` +
        `• Prazo Estimado de Execução: ~${prazoEstimadoMeses} meses\n\n` +
        `Gostaria de agendar uma reunião técnica com os engenheiros da Guimarães para analisar o projeto!`,
    );
    const foneLimpo = (
      site.contatos?.whatsappPlantao ||
      site.contatos?.whatsappVendas ||
      site.contatos?.telefoneFixo ||
      "65999999999"
    ).replace(/\D/g, "");
    return `https://wa.me/55${foneLimpo}?text=${texto}`;
  }, [
    ehPredio,
    numPavimentos,
    numSubsolos,
    areaPavimentoTipo,
    areaTotalConstruida,
    vgvEstimadoPredio,
    tipologiaAtual,
    padraoId,
    opcionaisMarcados,
    valorTotalEstimado,
    valorMetroQuadradoTotal,
    prazoEstimadoMeses,
    site,
  ]);

  return (
    <div style={{ background: "#f8fafc", minHeight: "100vh", paddingBottom: "70px" }}>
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
        <div style={{ maxWidth: "920px", margin: "0 auto" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(224, 83, 26, 0.2)",
              color: "#fb923c",
              border: "1px solid rgba(224, 83, 26, 0.4)",
              borderRadius: "999px",
              padding: "6px 18px",
              fontSize: "13px",
              fontWeight: 700,
              marginBottom: "16px",
            }}
          >
            <Calculator size={15} /> SIMULADOR OFICIAL DE CUSTOS & CONSTRUÇÃO VERTICAL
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
            Planeje sua Obra ou Torre Predial com a <span style={{ color: "#E0531A" }}>Guimarães Construtora</span>
          </h1>
          <p
            style={{
              fontSize: "clamp(15px, 2vw, 18px)",
              color: "#cbd5e1",
              lineHeight: 1.6,
              margin: "0 auto 24px auto",
              maxWidth: "740px",
            }}
          >
            Estime em tempo real o valor de investimento para edifícios multipavimentos, torres corporativas ou
            residências de alto padrão, calibrado pelos índices da <strong>ABNT NBR 12721</strong> e{" "}
            <strong>CUB-MT Sinduscon</strong>.
          </p>
          <div style={{ fontSize: "14px", color: "#fdba74", fontWeight: 700 }}>
            "Solidez que constrói. Confiança que realiza."
          </div>
        </div>
      </section>

      {/* Conteúdo Central em Grid Responsivo */}
      <div
        style={{
          maxWidth: "1280px",
          margin: "-40px auto 0 auto",
          padding: "0 16px",
          display: "grid",
          gridTemplateColumns: "1.35fr 1fr",
          gap: "28px",
        }}
      >
        {/* Painel Esquerdo: Configuração do Empreendimento */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          {/* Seletor de Categoria Geral */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "20px 24px",
              border: "1px solid #e2e8f0",
              boxShadow: "0 4px 12px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                fontSize: "12px",
                fontWeight: 800,
                color: "#64748b",
                textTransform: "uppercase",
                marginBottom: "10px",
              }}
            >
              Selecione o Segmento de Construção:
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
              {[
                {
                  id: "predios" as const,
                  nome: "Torres & Prédios Verticais",
                  icone: Building2,
                  desc: "NBR 12721 / CUB-MT",
                },
                { id: "residencial" as const, nome: "Casas & Sobrados", icone: Sparkles, desc: "R1-N e R1-A" },
                { id: "industrial" as const, nome: "Galpões & Agro", icone: Truck, desc: "Logística e Indústria" },
              ].map((c) => {
                const ativo = categoriaAtiva === c.id;
                const Icone = c.icone;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selecionarCategoria(c.id)}
                    style={{
                      padding: "14px 10px",
                      borderRadius: "10px",
                      border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: ativo ? "#fff7ed" : "#f8fafc",
                      cursor: "pointer",
                      textAlign: "center",
                      transition: "all 0.15s",
                    }}
                  >
                    <Icone size={20} color={ativo ? "#E0531A" : "#64748b"} style={{ margin: "0 auto 6px auto" }} />
                    <div style={{ fontSize: "13px", fontWeight: 800, color: ativo ? "#c2410c" : "#0f172a" }}>
                      {c.nome}
                    </div>
                    <small style={{ fontSize: "11px", color: "#64748b" }}>{c.desc}</small>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Passo 1: Tipologias Disponíveis na Categoria */}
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
                Tipologia do Projeto {categoriaAtiva === "predios" ? "Vertical" : ""}
              </h2>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
              {TIPOLOGIAS_OBRA.filter((t) => t.categoria === categoriaAtiva).map((t) => {
                const ativo = tipologiaId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTipologiaId(t.id);
                      if (t.ehPredio) {
                        setNumPavimentos(t.pavimentosSugeridos || 12);
                        setNumSubsolos(t.subsolosSugeridos || 2);
                        setAreaPavimentoTipo(t.areaPavimentoSugerida || 420);
                      }
                    }}
                    style={{
                      textAlign: "left",
                      padding: "16px",
                      borderRadius: "12px",
                      border: ativo ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: ativo ? "#fff7ed" : "#f8fafc",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span
                          style={{
                            background: ativo ? "#E0531A" : "#64748b",
                            color: "#ffffff",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 800,
                          }}
                        >
                          {t.codigo}
                        </span>
                        <strong style={{ fontSize: "14px", color: ativo ? "#c2410c" : "#0f172a" }}>{t.titulo}</strong>
                      </div>
                      <p style={{ margin: 0, fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>{t.descricao}</p>
                    </div>
                    {ativo && <CheckCircle2 size={20} color="#E0531A" style={{ flexShrink: 0, marginLeft: "12px" }} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Passo 2: Dimensões do Empreendimento */}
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
                {ehPredio ? "Parâmetros Geométricos da Torre Vertical" : "Metragem Quadrada da Obra"}
              </h2>
            </div>

            {/* SE FOR PRÉDIO VERTICAL */}
            {ehPredio ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  {/* Pavimentos Tipo */}
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "14px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <label style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>
                        Pavimentos Tipo (Andares):
                      </label>
                      <strong style={{ fontSize: "18px", color: "#0f172a" }}>{numPavimentos} andares</strong>
                    </div>
                    <input
                      type="range"
                      min="4"
                      max="32"
                      step="1"
                      value={numPavimentos}
                      onChange={(e) => setNumPavimentos(Number(e.target.value))}
                      style={{ width: "100%", accentColor: "#E0531A" }}
                    />
                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#94a3b8" }}
                    >
                      <span>4 andares</span>
                      <span>16 andares (Padrão)</span>
                      <span>32 andares (Torre Alta)</span>
                    </div>
                  </div>

                  {/* Subsolos / Garagem */}
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "14px",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <label style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>
                        Subsolos de Garagem:
                      </label>
                      <strong style={{ fontSize: "18px", color: "#0f172a" }}>{numSubsolos} níveis</strong>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="4"
                      step="1"
                      value={numSubsolos}
                      onChange={(e) => setNumSubsolos(Number(e.target.value))}
                      style={{ width: "100%", accentColor: "#E0531A" }}
                    />
                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#94a3b8" }}
                    >
                      <span>0 (Térreo)</span>
                      <span>2 (Subsolos Padrão)</span>
                      <span>4 (Subsolos Profundos)</span>
                    </div>
                  </div>
                </div>

                {/* Área Média por Pavimento */}
                <div
                  style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px",
                    }}
                  >
                    <label style={{ fontSize: "13px", fontWeight: 700, color: "#334155" }}>
                      Área Média por Pavimento Tipo:
                    </label>
                    <strong style={{ fontSize: "18px", color: "#E0531A" }}>{areaPavimentoTipo} m²</strong>
                  </div>
                  <input
                    type="range"
                    min="200"
                    max="1000"
                    step="10"
                    value={areaPavimentoTipo}
                    onChange={(e) => setAreaPavimentoTipo(Number(e.target.value))}
                    style={{ width: "100%", accentColor: "#E0531A" }}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#94a3b8" }}>
                    <span>200 m² (Torre Compacta)</span>
                    <span>450 m² (Torre Típica MT)</span>
                    <span>1.000 m² (Lajes Corporativas)</span>
                  </div>
                </div>

                {/* Totalizador de Área Predial */}
                <div
                  style={{
                    background: "#0f172a",
                    color: "#ffffff",
                    borderRadius: "10px",
                    padding: "16px 20px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <span style={{ fontSize: "11px", color: "#94a3b8", textTransform: "uppercase", fontWeight: 700 }}>
                      Área Total Construída Resultante
                    </span>
                    <div style={{ fontSize: "22px", fontWeight: 900, color: "#ffffff" }}>
                      {areaTotalConstruida.toLocaleString("pt-BR")} m²
                    </div>
                  </div>
                  <div style={{ textAlign: "right", fontSize: "12px", color: "#cbd5e1" }}>
                    <div>
                      {numPavimentos} pavimentos tipo + {numSubsolos} subsolos
                    </div>
                    <div style={{ color: "#fb923c", fontWeight: 700 }}>
                      ~{numPavimentos * (tipologiaAtual.unidadesPorAndar || 4)} unidades totais
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* SE FOR CASA OU GALPÃO */
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "8px",
                  }}
                >
                  <span style={{ fontSize: "14px", fontWeight: 700, color: "#334155" }}>Área Construída Desejada:</span>
                  <span style={{ fontSize: "22px", fontWeight: 900, color: "#0f172a" }}>
                    {areaM2Unifamiliar} <span style={{ fontSize: "14px", fontWeight: 600, color: "#64748b" }}>m²</span>
                  </span>
                </div>
                <input
                  type="range"
                  min="60"
                  max="1200"
                  step="10"
                  value={areaM2Unifamiliar}
                  onChange={(e) => setAreaM2Unifamiliar(Number(e.target.value))}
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
                  <span>300 m² (Médio Padrão)</span>
                  <span>600 m² (Mansão / Galpão)</span>
                  <span>1.200 m² (Grande Porte)</span>
                </div>
              </div>
            )}

            {/* Seletor de Padrão CUB */}
            <div style={{ marginTop: "24px" }}>
              <label
                style={{ display: "block", fontSize: "13px", fontWeight: 700, color: "#334155", marginBottom: "8px" }}
              >
                Padrão de Acabamento & Especificação de Materiais:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px" }}>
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
            </div>
          </div>

          {/* Passo 3: Opcionais de Engenharia e Tecnologias Prediais */}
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
                  {ehPredio ? "Sistemas de Engenharia & Tecnologias da Torre" : "Opcionais de Conforto e Lazer"}
                </h2>
                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                  Selecione os subsistemas técnicos para compor o investimento
                </p>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px" }}>
              {OPCIONAIS_PREMIUM.filter((op) => (ehPredio ? true : !op.exclusivoPredio)).map((op) => {
                const marcado = opcionaisMarcados.includes(op.id);
                return (
                  <div
                    key={op.id}
                    onClick={() => alternarOpcional(op.id)}
                    style={{
                      padding: "14px 16px",
                      borderRadius: "10px",
                      border: marcado ? "2px solid #E0531A" : "1px solid #e2e8f0",
                      background: marcado ? "#fff7ed" : "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      transition: "all 0.15s",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "12px" }}>
                      <input
                        type="checkbox"
                        checked={marcado}
                        onChange={() => {}}
                        style={{ marginTop: "3px", accentColor: "#E0531A" }}
                      />
                      <div>
                        <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>{op.titulo}</strong>
                        <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b", lineHeight: 1.4 }}>
                          {op.descricao}
                        </p>
                      </div>
                    </div>
                    <div
                      style={{ textAlign: "right", fontSize: "14px", fontWeight: 800, color: "#E0531A", flexShrink: 0 }}
                    >
                      +{reais(op.valor)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Painel Direito: Resumo Executivo & CTA */}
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
                ESTIMATIVA PRELIMINAR DE ENGENHARIA
              </span>
              <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>Investimento Global da Obra</div>
              <div style={{ fontSize: "34px", fontWeight: 900, color: "#0f172a", letterSpacing: "-0.5px" }}>
                {reais(valorTotalEstimado)}
              </div>
              <div style={{ fontSize: "13px", color: "#E0531A", fontWeight: 700, marginTop: "4px" }}>
                Média de {reais(valorMetroQuadradoTotal)} / m² construído
              </div>
            </div>

            {/* Se for Prédio Vertical, mostra projeção de VGV e Unidades */}
            {ehPredio && (
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "10px",
                  padding: "12px 14px",
                  marginBottom: "16px",
                  fontSize: "12px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ color: "#166534", fontWeight: 600 }}>VGV Projetado da Incorporação:</span>
                  <strong style={{ color: "#166534", fontSize: "14px" }}>{reais(vgvEstimadoPredio)}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#15803d" }}>
                  <span>Unidades Estimadas:</span>
                  <strong>~{numPavimentos * (tipologiaAtual.unidadesPorAndar || 4)} apartamentos</strong>
                </div>
              </div>
            )}

            {/* Linhas de Decomposição de Custos */}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px", fontSize: "13px" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>
                  Construção ({areaTotalConstruida.toLocaleString("pt-BR")} m² × {reais(valorCubMetro)}):
                </span>
                <strong style={{ color: "#0f172a" }}>{reais(custoConstrucaoBase)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Sistemas & Opcionais ({opcionaisMarcados.length} itens):</span>
                <strong style={{ color: "#0f172a" }}>+{reais(totalOpcionais)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "#64748b" }}>Prazo Executivo Estimado:</span>
                <strong style={{ color: "#059669" }}>~{prazoEstimadoMeses} meses</strong>
              </div>
            </div>

            {/* Banner de Acesso ao Painel Executivo de Engenharia Predial */}
            {ehPredio && (
              <div
                style={{
                  background: "#0f172a",
                  color: "#ffffff",
                  borderRadius: "12px",
                  padding: "16px",
                  marginBottom: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    color: "#fb923c",
                    fontWeight: 800,
                    fontSize: "13px",
                  }}
                >
                  <Building2 size={16} /> MÓDULO EXECUTIVO PREDIAL
                </div>
                <p style={{ margin: "6px 0 12px 0", fontSize: "12px", color: "#cbd5e1", lineHeight: 1.4 }}>
                  Acesse o painel completo com <strong>Ciclo de Lajes (Linha de Balanço)</strong>, cálculo de tráfego de
                  elevadores (NBR NM 207) e dossiê timbrado para bancos.
                </p>
                <Link
                  to="/plataforma/construtora/predios-engenharia"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#E0531A",
                    color: "#ffffff",
                    padding: "8px 14px",
                    borderRadius: "6px",
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 800,
                  }}
                >
                  Abrir Engenharia de Torres <ArrowRight size={14} />
                </Link>
              </div>
            )}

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
              <div>• Contrato com preço fechado ou taxa de administração pura</div>
              <div>• Rastreabilidade de concreto (fck 40/50 MPa) e aço estrutural</div>
              <div>• Acompanhamento diário no Portal do Cliente com fotos e Curva S</div>
              <div>• Garantia de 5 anos e conformidade total com NBR 15575</div>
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
