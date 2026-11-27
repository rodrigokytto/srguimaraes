import {
  Award,
  Building2,
  Calculator,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  HelpCircle,
  MessageCircle,
  Percent,
  ShieldCheck,
  Sun,
  Tractor,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import {
  formatarMoeda,
  formatarPercentual,
  simularMultiplasAdministradoras,
  TABELAS_ADMINISTRADORAS,
} from "../lib/consorcios/motor-consorcios";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import type { CartaContemplada, CategoriaConsorcio } from "../types/consorcio";
import "./consorcios-publico.css";

const CATEGORIAS_CONFIG: {
  id: CategoriaConsorcio;
  titulo: string;
  icone: React.ReactNode;
  descricao: string;
  valorPadrao: number;
  valorMin: number;
  valorMax: number;
  passo: number;
  prazoPadrao: number;
  prazosDisponiveis: number[];
  chipsValores: number[];
}[] = [
  {
    id: "imobiliario",
    titulo: "Imóveis & Construção",
    icone: <Building2 size={24} />,
    descricao: "Casas, apartamentos, terrenos, obras, galpões e quitação de financiamento",
    valorPadrao: 500_000,
    valorMin: 150_000,
    valorMax: 3_000_000,
    passo: 25_000,
    prazoPadrao: 180,
    prazosDisponiveis: [120, 150, 180, 200, 240],
    chipsValores: [200_000, 350_000, 500_000, 800_000, 1_200_000, 2_000_000],
  },
  {
    id: "pesados_agro",
    titulo: "Pesados & Agronegócio",
    icone: <Tractor size={24} />,
    descricao: "Tratores, colheitadeiras, caminhões, implementos e frotas agrícolas",
    valorPadrao: 600_000,
    valorMin: 200_000,
    valorMax: 2_500_000,
    passo: 50_000,
    prazoPadrao: 100,
    prazosDisponiveis: [60, 84, 100, 120],
    chipsValores: [300_000, 500_000, 800_000, 1_200_000, 1_800_000, 2_500_000],
  },
  {
    id: "veiculo_leve",
    titulo: "Veículos & Automóveis",
    icone: <Car size={24} />,
    descricao: "Carros novos, seminovos, utilitários, SUVs e frotas corporativas",
    valorPadrao: 100_000,
    valorMin: 40_000,
    valorMax: 400_000,
    passo: 5_000,
    prazoPadrao: 72,
    prazosDisponiveis: [36, 48, 60, 72, 84, 100],
    chipsValores: [60_000, 90_000, 120_000, 160_000, 220_000, 320_000],
  },
  {
    id: "servicos",
    titulo: "Serviços & Energia Solar",
    icone: <Sun size={24} />,
    descricao: "Usinas solares fotovoltaicas, reformas residenciais e projetos",
    valorPadrao: 45_000,
    valorMin: 15_000,
    valorMax: 150_000,
    passo: 2_500,
    prazoPadrao: 36,
    prazosDisponiveis: [24, 36, 48],
    chipsValores: [25_000, 40_000, 60_000, 80_000, 100_000, 150_000],
  },
];

const CARTAS_CONTEMPLADAS_GAMA: CartaContemplada[] = [
  {
    id: "c1",
    codigo: "GAMA-IMOB-850K",
    categoria: "imobiliario",
    administradora: "caixa_consorcios",
    valorCredito: 850_000,
    valorEntradaAgio: 195_000,
    saldoDevedor: 715_000,
    parcelasRestantes: 184,
    valorParcelaMensal: 3_885.86,
    status: "disponivel",
    destaque: true,
    observacoes:
      "Cota contemplada liberada para compra de casa, apartamento, terreno ou construção em Tangará da Serra e todo o Mato Grosso.",
  },
  {
    id: "c2",
    codigo: "GAMA-AGRO-1200K",
    categoria: "pesados_agro",
    administradora: "rodobens",
    valorCredito: 1_200_000,
    valorEntradaAgio: 280_000,
    saldoDevedor: 1_010_000,
    parcelasRestantes: 96,
    valorParcelaMensal: 10_520.83,
    status: "disponivel",
    destaque: true,
    observacoes:
      "Ideal para trator, colheitadeira ou caminhão bitrem. Faturamento direto pela concessionária autorizada.",
  },
  {
    id: "c3",
    codigo: "GAMA-AUTO-140K",
    categoria: "veiculo_leve",
    administradora: "porto_seguro",
    valorCredito: 140_000,
    valorEntradaAgio: 38_000,
    saldoDevedor: 114_000,
    parcelasRestantes: 62,
    valorParcelaMensal: 1_838.7,
    status: "disponivel",
    destaque: false,
    observacoes: "Crédito para aquisição de automóvel novo ou seminovo nacional ou importado com liberação imediata.",
  },
  {
    id: "c4",
    codigo: "GAMA-IMOB-450K",
    categoria: "imobiliario",
    administradora: "santander",
    valorCredito: 450_000,
    valorEntradaAgio: 115_000,
    saldoDevedor: 380_000,
    parcelasRestantes: 160,
    valorParcelaMensal: 2_375.0,
    status: "disponivel",
    destaque: true,
    observacoes: "Excelente oportunidade para aquisição de imóvel residencial ou comercial sem espera de sorteio.",
  },
];

const CONFIG_PADRAO = CATEGORIAS_CONFIG[0] as (typeof CATEGORIAS_CONFIG)[number];

const FAQS_CONSORCIO = [
  {
    pergunta: "Por que o consórcio é mais vantajoso que o financiamento bancário?",
    resposta:
      "No financiamento bancário, incidem juros compostos com taxas anuais de 10% a 13% mais a taxa referencial (TR), fazendo o comprador pagar de 2 a 3 vezes o valor do bem em 30 anos. No consórcio imobiliário, não existem juros: você paga apenas uma taxa de administração linear diluída por todo o plano (entre 15% e 18% no total de 15 a 20 anos), resultando em economia que ultrapassa R$ 390.000,00 para imóveis de médio e alto padrão.",
  },
  {
    pergunta: "O que é parcela reduzida (ou meia-parcela) até a contemplação?",
    resposta:
      "É uma modalidade onde o consorciado paga 50% ou 70% da parcela integral durante o período em que estiver concorrendo aos sorteios e lances. Após ser contemplado e receber a carta de crédito, a diferença é recalculada no saldo devedor restante ou diluída no prazo, aliviando o fluxo de caixa no início do projeto.",
  },
  {
    pergunta: "O que é lance embutido e como ele acelera a contemplação?",
    resposta:
      "O lance embutido permite utilizar um percentual da própria carta de crédito (geralmente de 25% a 33%, dependendo da administradora) como oferta de lance na assembleia. Caso seu lance seja vencedor, o valor do lance é descontado do crédito recebido e você não precisa desembolsar nenhum recurso em dinheiro do seu bolso.",
  },
  {
    pergunta: "Posso utilizar o FGTS no consórcio imobiliário?",
    resposta:
      "Sim! De acordo com as normas da Caixa e do Conselho Curador do FGTS, o saldo do FGTS pode ser utilizado tanto como oferta de lance na assembleia para antecipar a contemplação quanto para amortização de saldo devedor, quitação de parcelas ou abatimento do saldo devedor de imóvel residencial.",
  },
  {
    pergunta: "Como funciona a compra de uma Carta Contemplada?",
    resposta:
      "A carta contemplada é uma cota que já foi sorteada ou venceu o lance e tem o crédito disponível para faturamento imediato. Você paga uma entrada (ágio) ao titular e assume a transferência oficial da titularidade perante a administradora com as parcelas restantes, obtendo o crédito em mãos sem precisar aguardar assembleias.",
  },
];

export function Consorcios() {
  const site = useSite();
  const nomeMarca = site.marca.nomeCurto || site.marca.nome || "Gama Patrimonial";
  const wppNumero = site.contatos.whatsappVendas || site.contatos.whatsappPlantao || "5565999025800";

  const [abaAtiva, setAbaAtiva] = useState<"simulador" | "contempladas" | "comparador" | "faq">("simulador");
  const [categoria, setCategoria] = useState<CategoriaConsorcio>("imobiliario");

  const configCat = useMemo((): (typeof CATEGORIAS_CONFIG)[number] => {
    return CATEGORIAS_CONFIG.find((c) => c.id === categoria) || CONFIG_PADRAO;
  }, [categoria]);

  const [valorCredito, setValorCredito] = useState<number>(configCat.valorPadrao);
  const [prazoMeses, setPrazoMeses] = useState<number>(configCat.prazoPadrao);
  const [modalidade, setModalidade] = useState<"integral" | "reduzida_70" | "reduzida_50">("integral");

  const [faqAberta, setFaqAberta] = useState<number | null>(null);

  useSeo({
    titulo: `Consórcios Imobiliários & Soluções Financeiras · ${nomeMarca}`,
    descricao: `Simule consórcios imobiliários sem juros abusivos em 12 administradoras autorizadas pelo Banco Central ou adquira cartas contempladas com a ${nomeMarca}.`,
  });

  const handleTrocaCategoria = (novaCat: CategoriaConsorcio) => {
    setCategoria(novaCat);
    const novaCfg = CATEGORIAS_CONFIG.find((c) => c.id === novaCat) || CONFIG_PADRAO;
    setValorCredito(novaCfg.valorPadrao);
    setPrazoMeses(novaCfg.prazoPadrao);
  };

  // Cotação simultânea nas 12 administradoras
  const cotacoes = useMemo(() => {
    return simularMultiplasAdministradoras({
      categoria,
      valorCredito,
      prazoMeses,
      modalidadeParcela: modalidade,
    });
  }, [categoria, valorCredito, prazoMeses, modalidade]);

  return (
    <div className="consorcios-publico-wrapper">
      {/* 1. HERO INSTITUCIONAL DE ALTO IMPACTO COM CONTRASTE PERFEITO */}
      <header className="consorcios-hero-banner">
        <div className="consorcios-hero-badge">
          <ShieldCheck size={16} color="#c6a15b" /> Fiscalizado pelo Banco Central do Brasil · Lei nº 11.795/2008
        </div>

        <h1 className="consorcios-hero-titulo">{nomeMarca} · Consórcios & Planejamento Patrimonial</h1>

        <p className="consorcios-hero-subtitulo">
          Conquiste o seu patrimônio com parcelas até 65% menores que o financiamento bancário tradicional e taxa zero
          de juros. Cotação simultânea nas 12 administradoras líderes homologadas pelo BACEN com parcelas reduzidas e
          lance embutido.
        </p>

        <div className="consorcios-hero-badges-grid">
          <div className="consorcios-hero-pill">
            <TrendingDown size={16} color="#6ee7b7" /> Zero Juros (Apenas Taxa de Adm. Linear)
          </div>
          <div className="consorcios-hero-pill">
            <Percent size={16} color="#6ee7b7" /> Meia Parcela (50% ou 70% até Contemplar)
          </div>
          <div className="consorcios-hero-pill">
            <Award size={16} color="#6ee7b7" /> 12 Administradoras Oficiais BACEN
          </div>
          <div className="consorcios-hero-pill">
            <Coins size={16} color="#6ee7b7" /> Lance com FGTS e Lance Embutido
          </div>
        </div>
      </header>

      {/* 2. BARRA DE NAVEGAÇÃO ENTRE ABAS EM PÍLULAS */}
      <nav className="consorcios-nav-abas" aria-label="Navegação da Unidade de Consórcios">
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "simulador" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("simulador")}
        >
          <Calculator size={18} />
          Simulador Multi-Marcas (12 Administradoras)
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "contempladas" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("contempladas")}
        >
          <Award size={18} />
          Cartas Contempladas (Liberação Imediata)
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "comparador" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("comparador")}
        >
          <TrendingUp size={18} />
          Comparativo Consórcio vs Bancos
        </button>

        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "faq" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("faq")}
        >
          <HelpCircle size={18} />
          Dúvidas Frequentes & Como Funciona
        </button>
      </nav>

      {/* 3. ABA 1: SIMULADOR MULTI-ADMINISTRADORA INTEGRADO */}
      {abaAtiva === "simulador" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>Simulação Inteligente Multi-Marcas</h2>
            <p>
              Selecione a categoria do bem, defina o crédito desejado e compare em tempo real as propostas das
              principais instituições financeiras autorizadas do país.
            </p>
          </div>

          {/* Grid de Seleção de Categorias com Ícones Elegantes */}
          <div className="consorcios-cats-grid">
            {CATEGORIAS_CONFIG.map((cat) => {
              const selecionada = cat.id === categoria;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`consorcios-cat-card ${selecionada ? "ativo" : ""}`}
                  onClick={() => handleTrocaCategoria(cat.id)}
                >
                  <div className="consorcios-cat-icone">{cat.icone}</div>
                  <div className="consorcios-cat-titulo">{cat.titulo}</div>
                  <div className="consorcios-cat-desc">{cat.descricao}</div>
                </button>
              );
            })}
          </div>

          {/* Painel de Controles de Crédito, Prazo e Modalidade */}
          <div className="consorcios-controles-painel">
            {/* Controle 1: Valor do Crédito */}
            <div className="consorcios-controle-grupo">
              <div className="consorcios-controle-cabecalho">
                <span className="consorcios-controle-rotulo">Crédito Desejado:</span>
                <span className="consorcios-controle-destaque">{formatarMoeda(valorCredito)}</span>
              </div>
              <input
                type="range"
                className="consorcios-slider"
                min={configCat.valorMin}
                max={configCat.valorMax}
                step={configCat.passo}
                value={valorCredito}
                onChange={(e) => setValorCredito(Number(e.target.value))}
              />
              <div className="consorcios-chips-grid">
                {configCat.chipsValores.map((val) => (
                  <button
                    key={val}
                    type="button"
                    className={`consorcios-chip-btn ${val === valorCredito ? "ativo" : ""}`}
                    onClick={() => setValorCredito(val)}
                  >
                    {formatarMoeda(val)}
                  </button>
                ))}
              </div>
            </div>

            {/* Controle 2: Prazo Desejado */}
            <div className="consorcios-controle-grupo">
              <div className="consorcios-controle-cabecalho">
                <span className="consorcios-controle-rotulo">Prazo de Pagamento:</span>
                <span className="consorcios-controle-destaque">
                  {prazoMeses} meses ({(prazoMeses / 12).toFixed(1)} anos)
                </span>
              </div>
              <div className="consorcios-chips-grid">
                {configCat.prazosDisponiveis.map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`consorcios-chip-btn ${p === prazoMeses ? "ativo" : ""}`}
                    onClick={() => setPrazoMeses(p)}
                  >
                    {p} meses ({(p / 12).toFixed(1)} anos)
                  </button>
                ))}
              </div>
            </div>

            {/* Controle 3: Modalidade de Parcela */}
            <div className="consorcios-controle-grupo">
              <div className="consorcios-controle-cabecalho">
                <span className="consorcios-controle-rotulo">Modalidade de Parcela:</span>
                <span style={{ fontSize: "14px", fontWeight: "600", color: "#0e6b57" }}>
                  {modalidade === "integral" && "Parcela Integral Padrão (100%)"}
                  {modalidade === "reduzida_70" && "Parcela Reduzida (70% até a contemplação)"}
                  {modalidade === "reduzida_50" && "Meia Parcela (50% até a contemplação)"}
                </span>
              </div>
              <div className="consorcios-chips-grid">
                <button
                  type="button"
                  className={`consorcios-chip-btn ${modalidade === "integral" ? "ativo" : ""}`}
                  onClick={() => setModalidade("integral")}
                >
                  Parcela Integral (100%)
                </button>
                <button
                  type="button"
                  className={`consorcios-chip-btn ${modalidade === "reduzida_70" ? "ativo" : ""}`}
                  onClick={() => setModalidade("reduzida_70")}
                >
                  Parcela Reduzida (70%)
                </button>
                <button
                  type="button"
                  className={`consorcios-chip-btn ${modalidade === "reduzida_50" ? "ativo" : ""}`}
                  onClick={() => setModalidade("reduzida_50")}
                >
                  Meia Parcela (50%)
                </button>
              </div>
            </div>
          </div>

          {/* Resultados Comparativos das 12 Administradoras */}
          <div className="consorcios-resultados-titulo">
            <h3>Administradoras Homologadas Disponíveis ({cotacoes.length} Opções)</h3>
            <span style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>
              Classificado por Menor Parcela Mensal
            </span>
          </div>

          <div className="consorcios-cards-marcas-grid">
            {cotacoes.map(({ administradora, resultado }, index) => {
              const valorParcelaExibida =
                resultado.parcelaReduzidaMensal && modalidade !== "integral"
                  ? resultado.parcelaReduzidaMensal
                  : resultado.parcelaIntegralMensal;

              const mensagemWhatsApp = encodeURIComponent(
                `Olá! Simulei uma cota de Consórcio na ${nomeMarca}:\n\n` +
                  `• Administradora: ${administradora.nome}\n` +
                  `• Categoria: ${configCat.titulo}\n` +
                  `• Crédito: ${formatarMoeda(valorCredito)}\n` +
                  `• Prazo: ${prazoMeses} meses\n` +
                  `• Parcela Estimada: ${formatarMoeda(valorParcelaExibida)}/mês (${modalidade === "integral" ? "Integral" : "Reduzida"})\n` +
                  `• Economia vs Financiamento: ${formatarMoeda(resultado.comparativoFinanciamento.economiaConsorcioValor)}\n\n` +
                  `Gostaria de verificar os grupos em andamento com maior índice de contemplação!`,
              );

              const linkWpp = `https://wa.me/${wppNumero.replace(/\D/g, "")}?text=${mensagemWhatsApp}`;

              return (
                <div key={administradora.id} className={`consorcios-marca-card ${index === 0 ? "destaque" : ""}`}>
                  {index === 0 && <span className="consorcios-marca-tag-top">Menor Custo</span>}

                  <div className="consorcios-marca-topo">
                    <h4 className="consorcios-marca-nome">{administradora.nome}</h4>
                    <span className="consorcios-marca-taxas">
                      Taxa Adm Total: {formatarPercentual(administradora.taxaAdmMediaPct)} · Fundo Reserva: 2,0%
                    </span>
                  </div>

                  <div className="consorcios-marca-parcela-bloco">
                    <div className="consorcios-marca-parcela-valor">{formatarMoeda(valorParcelaExibida)}</div>
                    <div className="consorcios-marca-parcela-rotulo">
                      {modalidade === "integral" ? "Parcela Mensal Integral" : "Parcela Reduzida até a Contemplação"}
                    </div>
                  </div>

                  <ul className="consorcios-marca-beneficios">
                    <li>
                      <CheckCircle2 size={16} color="#16a34a" /> Lance Embutido:{" "}
                      <strong>Até {administradora.maxLanceEmbutidoPct}%</strong>
                    </li>
                    <li>
                      <CheckCircle2 size={16} color="#16a34a" /> Economia vs Financiamento:{" "}
                      <strong style={{ color: "#16a34a" }}>
                        +{formatarMoeda(resultado.comparativoFinanciamento.economiaConsorcioValor)}
                      </strong>
                    </li>
                    <li>
                      <CheckCircle2 size={16} color="#16a34a" /> Prazo Máximo:{" "}
                      {Math.max(...administradora.prazosDisponiveis)} meses
                    </li>
                  </ul>

                  <a href={linkWpp} target="_blank" rel="noopener noreferrer" className="consorcios-btn-wpp-cotacao">
                    <MessageCircle size={16} /> Solicitar Proposta no WhatsApp
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 4. ABA 2: VITRINE DE CARTAS CONTEMPLADAS */}
      {abaAtiva === "contempladas" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>Cartas Contempladas para Aquisição Imediata</h2>
            <p>
              Créditos aprovados e já contemplados para quem precisa do imóvel ou veículo agora. Pague a entrada (ágio)
              e assuma as parcelas restantes com juros zero.
            </p>
          </div>

          <div className="consorcios-cards-marcas-grid">
            {CARTAS_CONTEMPLADAS_GAMA.map((carta) => {
              const admObj = TABELAS_ADMINISTRADORAS[carta.administradora];
              const msgWpp = encodeURIComponent(
                `Olá! Gostaria de formalizar a compra da Carta Contemplada ${carta.codigo} (${carta.categoria}):\n\n` +
                  `• Administradora: ${admObj?.nome || carta.administradora}\n` +
                  `• Valor do Crédito: ${formatarMoeda(carta.valorCredito)}\n` +
                  `• Entrada (Ágio): ${formatarMoeda(carta.valorEntradaAgio)}\n` +
                  `• Saldo: ${carta.parcelasRestantes}x de ${formatarMoeda(carta.valorParcelaMensal)}\n\n` +
                  `Como podemos formalizar a cessão de direitos na ${nomeMarca}?`,
              );
              const link = `https://wa.me/${wppNumero.replace(/\D/g, "")}?text=${msgWpp}`;

              return (
                <div key={carta.id} className="consorcios-marca-card destaque">
                  <span className="consorcios-marca-tag-top">Crédito Imediato</span>

                  <div className="consorcios-marca-topo">
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#c6a15b" }}>{carta.codigo}</span>
                    <h4 className="consorcios-marca-nome">{admObj?.nome || carta.administradora}</h4>
                    <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>{carta.observacoes}</p>
                  </div>

                  <div className="consorcios-marca-parcela-bloco">
                    <div style={{ fontSize: "13px", color: "#64748b", fontWeight: 600 }}>Valor Liberado do Bem:</div>
                    <div style={{ fontSize: "24px", fontWeight: "800", color: "#0e6b57", margin: "2px 0 8px" }}>
                      {formatarMoeda(carta.valorCredito)}
                    </div>

                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginTop: "8px" }}
                    >
                      <span>Entrada / Ágio:</span>
                      <strong style={{ color: "#d97706" }}>{formatarMoeda(carta.valorEntradaAgio)}</strong>
                    </div>

                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginTop: "4px" }}
                    >
                      <span>Parcelas:</span>
                      <strong>
                        {carta.parcelasRestantes}x de {formatarMoeda(carta.valorParcelaMensal)}
                      </strong>
                    </div>
                  </div>

                  <a href={link} target="_blank" rel="noopener noreferrer" className="consorcios-btn-wpp-cotacao">
                    <MessageCircle size={16} /> Reservar Cota com a Mesa
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. ABA 3: COMPARADOR DE ECONOMIA (CONSÓRCIO VS BANCOS) */}
      {abaAtiva === "comparador" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>Por que o Consórcio é Matematicamente Superior?</h2>
            <p>
              Veja o confronto real entre a taxa de administração linear da {nomeMarca} e os juros compostos cobrados
              pelos bancos em um crédito imobiliário de R$ 500.000,00 em 180 meses.
            </p>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "14px" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0" }}>
                  <th style={{ padding: "16px", color: "#475569" }}>Critério de Análise</th>
                  <th style={{ padding: "16px", color: "#0e6b57", fontWeight: "800" }}>{nomeMarca} Consórcios</th>
                  <th style={{ padding: "16px", color: "#dc2626", fontWeight: "800" }}>Financiamento Bancário</th>
                  <th style={{ padding: "16px", color: "#0e6b57", fontWeight: "800" }}>Sua Vantagem</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Remuneração / Juros</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "700" }}>
                    Zero Juros (Taxa linear de 15% a 18% no plano todo)
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626" }}>Juros compostos de ~11,5% a.a. + TR</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "700" }}>Sem efeito bola de neve</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Custo Total Pago</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "800", fontSize: "16px" }}>
                    R$ 590.000,00
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626", fontWeight: "800", fontSize: "16px" }}>
                    R$ 987.764,66
                  </td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "800", fontSize: "16px" }}>
                    Economia de R$ 397.764,66 (40% a menos)
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Entrada Obrigatória</td>
                  <td style={{ padding: "16px", color: "#0e6b57" }}>
                    0% de entrada obrigatória (início apenas com a 1ª parcela)
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626" }}>Exige 20% a 30% à vista (R$ 100k a R$ 150k)</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "700" }}>Preserva liquidez de caixa</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Aceleração de Retirada</td>
                  <td style={{ padding: "16px", color: "#0e6b57" }}>Lances livres, lance embutido (até 33%) e FGTS</td>
                  <td style={{ padding: "16px", color: "#64748b" }}>Imediata (porém preso à dívida por 30 anos)</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "700" }}>Estratégia sob medida</td>
                </tr>
                <tr>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Proteção do Bem</td>
                  <td style={{ padding: "16px", color: "#0e6b57" }}>
                    Atualização anual por INCC/IPCA garantindo poder de compra
                  </td>
                  <td style={{ padding: "16px", color: "#64748b" }}>Saldo reajustado que eleva a dívida nominal</td>
                  <td style={{ padding: "16px", color: "#0e6b57", fontWeight: "700" }}>Patrimônio blindado</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. ABA 4: DÚVIDAS FREQUENTES & FAQ */}
      {abaAtiva === "faq" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>Dúvidas Frequentes sobre Consórcios</h2>
            <p>Entenda como funciona o sistema de consórcios da {nomeMarca} e planeje sua aquisição com segurança.</p>
          </div>

          <div className="consorcios-faq-lista">
            {FAQS_CONSORCIO.map((faq, idx) => {
              const aberta = faqAberta === idx;
              return (
                <div
                  key={faq.pergunta}
                  className="consorcios-faq-item"
                  onClick={() => setFaqAberta(aberta ? null : idx)}
                >
                  <div className="consorcios-faq-pergunta">
                    <span>{faq.pergunta}</span>
                    {aberta ? <ChevronUp size={18} color="#0e6b57" /> : <ChevronDown size={18} color="#94a3b8" />}
                  </div>
                  {aberta && <p className="consorcios-faq-resposta">{faq.resposta}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default Consorcios;
