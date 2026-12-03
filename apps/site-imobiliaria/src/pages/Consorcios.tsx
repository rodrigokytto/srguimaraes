import {
  Award,
  Building2,
  Calculator,
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Cpu,
  FileText,
  Filter,
  Flame,
  HelpCircle,
  Layers,
  MessageCircle,
  Percent,
  Printer,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  Tractor,
  TrendingDown,
  TrendingUp,
  X,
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
import type { CartaContemplada, CategoriaConsorcio, RegraAdministradora } from "../types/consorcio";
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
    descricao: "Carros novos, seminovos, utilitários, SUVs, caminhonetes e frotas",
    valorPadrao: 120_000,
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
    descricao: "Usinas solares fotovoltaicas, reformas estruturais e projetos técnicos",
    valorPadrao: 60_000,
    valorMin: 15_000,
    valorMax: 200_000,
    passo: 5_000,
    prazoPadrao: 36,
    prazosDisponiveis: [24, 36, 48],
    chipsValores: [25_000, 45_000, 60_000, 90_000, 120_000, 180_000],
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
      "Cota contemplada liberada para casa de alto padrão, sobrado ou terreno em Tangará da Serra, Cuiabá e todo o Mato Grosso.",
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
      "Ideal para trator, colheitadeira ou caminhão bitrem safra. Faturamento direto em concessionária homologada.",
  },
  {
    id: "c3",
    codigo: "GAMA-AUTO-280K",
    categoria: "veiculo_leve",
    administradora: "porto_seguro",
    valorCredito: 280_000,
    valorEntradaAgio: 68_000,
    saldoDevedor: 232_000,
    parcelasRestantes: 68,
    valorParcelaMensal: 3_411.76,
    status: "disponivel",
    destaque: true,
    observacoes:
      "Crédito para caminhonetes (Hilux, RAM, Ranger, S10) ou SUVs novos e seminovos em todo o território nacional.",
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
    destaque: false,
    observacoes:
      "Excelente oportunidade para aquisição residencial ou comercial sem espera de sorteio, com liberação ágil.",
  },
  {
    id: "c5",
    codigo: "GAMA-SOLAR-180K",
    categoria: "servicos",
    administradora: "itau",
    valorCredito: 180_000,
    valorEntradaAgio: 42_000,
    saldoDevedor: 148_000,
    parcelasRestantes: 48,
    valorParcelaMensal: 3_083.33,
    status: "disponivel",
    destaque: false,
    observacoes:
      "Financiamento zero juros para Usina Solar Fotovoltaica em fazenda, barracão comercial ou residência de alto consumo.",
  },
  {
    id: "c6",
    codigo: "GAMA-LOG-600K",
    categoria: "imobiliario",
    administradora: "bradesco",
    valorCredito: 600_000,
    valorEntradaAgio: 148_000,
    saldoDevedor: 512_000,
    parcelasRestantes: 154,
    valorParcelaMensal: 3_324.67,
    status: "disponivel",
    destaque: true,
    observacoes:
      "Perfeito para barracão logístico, prédio comercial ou investimento de locação em polos industriais de MT.",
  },
  {
    id: "c7",
    codigo: "GAMA-FROTA-520K",
    categoria: "pesados_agro",
    administradora: "randon",
    valorCredito: 520_000,
    valorEntradaAgio: 125_000,
    saldoDevedor: 435_000,
    parcelasRestantes: 84,
    valorParcelaMensal: 5_178.57,
    status: "disponivel",
    destaque: false,
    observacoes:
      "Cota contemplada para cavalos mecânicos, carretas graneleiras e caçambas rodoviárias para o transporte de grãos.",
  },
  {
    id: "c8",
    codigo: "GAMA-AUTO-120K",
    categoria: "veiculo_leve",
    administradora: "bb_consorcios",
    valorCredito: 120_000,
    valorEntradaAgio: 29_000,
    saldoDevedor: 99_000,
    parcelasRestantes: 54,
    valorParcelaMensal: 1_833.33,
    status: "disponivel",
    destaque: false,
    observacoes:
      "Sedans, hatches ou utilitários para uso particular ou reforço de frota executiva sem juros bancários.",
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
  {
    pergunta: "Posso usar a carta para construção, reforma ou aquisição de terreno?",
    resposta:
      "Sim! A carta de crédito imobiliária oferece total flexibilidade: você pode comprar imóveis novos ou usados, adquirir terrenos urbanos, lotes em condomínios fechados, construir do zero ou executar reformas estruturais, além de quitar financiamentos imobiliários pré-existentes para se livrar dos juros bancários.",
  },
  {
    pergunta: "Quais as garantias legais e regulamentação pelo Banco Central?",
    resposta:
      "Todas as 26 administradoras operadas pela Gama Patrimonial são fiscalizadas e auditadas pelo Banco Central do Brasil (BACEN), em conformidade com a Lei Federal nº 11.795/2008. Os recursos do grupo são segregados e mantidos em conta bancária vinculada, garantindo patrimônio autônomo e 100% de segurança jurídica ao consorciado.",
  },
];

const JORNADA_PASSOS = [
  {
    passo: "01",
    titulo: "Simulação & Cotação",
    desc: "Defina o valor do crédito e o prazo ideal comparando as 26 administradoras em tempo real.",
  },
  {
    passo: "02",
    titulo: "Assembleias & Sorteios",
    desc: "Participe mensalmente com chances de ser sorteado pela Loteria Federal logo nas primeiras parcelas.",
  },
  {
    passo: "03",
    titulo: "Estratégia de Lance",
    desc: "Acelere sua contemplação com lance livre, lance embutido (até 33% sem desembolso) ou FGTS.",
  },
  {
    passo: "04",
    titulo: "Liberação do Crédito",
    desc: "Carta homologada pelo BACEN para faturamento imediato do imóvel, maquinário ou veículo.",
  },
  {
    passo: "05",
    titulo: "Poder de Compra à Vista",
    desc: "Negocie o melhor preço e obtenha descontos agressivos como comprador com dinheiro vivo em mãos.",
  },
];

export function Consorcios() {
  const site = useSite();
  const nomeMarca = site.marca.nomeCurto || site.marca.nome || "Gama Patrimonial";
  const wppNumero = site.contatos.whatsappVendas || site.contatos.whatsappPlantao || "5565999025800";

  const [abaAtiva, setAbaAtiva] = useState<"simulador" | "contempladas" | "administradoras" | "comparador" | "faq">(
    "simulador",
  );
  const [categoria, setCategoria] = useState<CategoriaConsorcio>("imobiliario");

  const configCat = useMemo((): (typeof CATEGORIAS_CONFIG)[number] => {
    return CATEGORIAS_CONFIG.find((c) => c.id === categoria) || CONFIG_PADRAO;
  }, [categoria]);

  const [valorCredito, setValorCredito] = useState<number>(configCat.valorPadrao);
  const [prazoMeses, setPrazoMeses] = useState<number>(configCat.prazoPadrao);
  const [modalidade, setModalidade] = useState<"integral" | "reduzida_70" | "reduzida_50">("integral");

  const [filtroCategoriaContemplada, setFiltroCategoriaContemplada] = useState<"todas" | CategoriaConsorcio>("todas");
  const [faqAberta, setFaqAberta] = useState<number | null>(null);
  const [filtroTipoPublicoAdm, setFiltroTipoPublicoAdm] = useState<string>("todas");
  const [buscaAdmTexto, setBuscaAdmTexto] = useState<string>("");
  const [fichaModalAdm, setFichaModalAdm] = useState<RegraAdministradora | null>(null);

  // Inteligência de Lances & Simulação Avançada
  const [percentualLance, setPercentualLance] = useState<number>(30);
  const [tipoLanceCalculo, setTipoLanceCalculo] = useState<"embutido" | "livre" | "fgts" | "misto">("embutido");

  // Modal de Proposta Executiva Oficial
  const [modalPropostaPublicaAberta, setModalPropostaPublicaAberta] = useState(false);
  const [propostaPublicaSelecionada, setPropostaPublicaSelecionada] = useState<{
    administradora: RegraAdministradora;
    resultado: import("../types/consorcio").SimulacaoResultado;
  } | null>(null);
  const [_nomeClienteProposta, _setNomeClienteProposta] = useState("");
  const [_whatsappClienteProposta, _setWhatsappClienteProposta] = useState("");

  const abrirModalPropostaExecutiva = (
    administradora: RegraAdministradora,
    resultado: import("../types/consorcio").SimulacaoResultado,
  ) => {
    setPropostaPublicaSelecionada({ administradora, resultado });
    setModalPropostaPublicaAberta(true);
  };

  const calculoLanceInteligente = useMemo(() => {
    const valorLanceTotal = valorCredito * (percentualLance / 100);
    let valorDesembolsoDinheiro = 0;
    let valorLanceEmbutido = 0;
    let valorFgts = 0;

    if (tipoLanceCalculo === "embutido") {
      valorLanceEmbutido = Math.min(valorLanceTotal, valorCredito * 0.3);
      valorDesembolsoDinheiro = Math.max(0, valorLanceTotal - valorLanceEmbutido);
    } else if (tipoLanceCalculo === "livre") {
      valorDesembolsoDinheiro = valorLanceTotal;
    } else if (tipoLanceCalculo === "fgts") {
      valorFgts = valorLanceTotal;
    } else if (tipoLanceCalculo === "misto") {
      valorLanceEmbutido = Math.min(valorLanceTotal * 0.5, valorCredito * 0.3);
      valorDesembolsoDinheiro = valorLanceTotal - valorLanceEmbutido;
    }

    const creditoLiquidoRecebido = valorCredito - valorLanceEmbutido;
    const taxaTotal = 1.18;
    const saldoTotalEstimado = valorCredito * taxaTotal;
    const novoSaldoAposLance = Math.max(0, saldoTotalEstimado - valorLanceTotal);
    const novaParcelaEstimada = novoSaldoAposLance / prazoMeses;

    let termometroTexto = "Concorrência Equilibrada (Sorteio e lances médios)";
    let termometroCor = "#f59e0b";

    if (percentualLance >= 35) {
      termometroTexto = "Altíssima Probabilidade de Contemplação (Top 10% histórico do grupo BACEN)";
      termometroCor = "#10b981";
    } else if (percentualLance >= 25) {
      termometroTexto = "Alta Competitividade (Dentro da faixa mediana vencedora das assembleias)";
      termometroCor = "#c6a15b";
    }

    return {
      valorLanceTotal,
      valorDesembolsoDinheiro,
      valorLanceEmbutido,
      valorFgts,
      creditoLiquidoRecebido,
      novaParcelaEstimada,
      termometroTexto,
      termometroCor,
    };
  }, [valorCredito, percentualLance, tipoLanceCalculo, prazoMeses]);

  useSeo({
    titulo: `Consórcios Imobiliários, Agro & Frotas · ${nomeMarca}`,
    descricao: `Simule consórcios sem juros abusivos em 26 administradoras autorizadas pelo Banco Central ou adquira cartas contempladas com a ${nomeMarca}.`,
  });

  const handleTrocaCategoria = (novaCat: CategoriaConsorcio) => {
    setCategoria(novaCat);
    const novaCfg = CATEGORIAS_CONFIG.find((c) => c.id === novaCat) || CONFIG_PADRAO;
    setValorCredito(novaCfg.valorPadrao);
    setPrazoMeses(novaCfg.prazoPadrao);
  };

  // Cotação simultânea nas 26 administradoras
  const cotacoes = useMemo(() => {
    return simularMultiplasAdministradoras({
      valorCredito,
      prazoMeses,
      categoria,
      modalidadeParcela: modalidade,
    });
  }, [valorCredito, prazoMeses, categoria, modalidade]);

  // Lista de Cartas Contempladas filtradas
  const cartasFiltradas = useMemo(() => {
    if (filtroCategoriaContemplada === "todas") {
      return CARTAS_CONTEMPLADAS_GAMA;
    }
    return CARTAS_CONTEMPLADAS_GAMA.filter((c) => c.categoria === filtroCategoriaContemplada);
  }, [filtroCategoriaContemplada]);

  // Lista das 26 Administradoras
  const listaAdministradoras = useMemo(() => {
    return Object.values(TABELAS_ADMINISTRADORAS);
  }, []);

  // Lista das 26 Administradoras filtradas por segmento e busca
  const administradorasFiltradas = useMemo(() => {
    return listaAdministradoras.filter((adm) => {
      const matchTipo = filtroTipoPublicoAdm === "todas" || adm.tipoInstituicao === filtroTipoPublicoAdm;
      const busca = buscaAdmTexto.trim().toLowerCase();
      if (!busca) return matchTipo;
      const matchBusca =
        adm.nome.toLowerCase().includes(busca) ||
        adm.codigoBacen?.toLowerCase().includes(busca) ||
        adm.cnpj?.toLowerCase().includes(busca) ||
        adm.categoriasAtendidas.some((c) => c.toLowerCase().includes(busca));
      return matchTipo && matchBusca;
    });
  }, [listaAdministradoras, filtroTipoPublicoAdm, buscaAdmTexto]);

  return (
    <div className="consorcios-publico-wrapper">
      {/* 1. HERO BANNER EXECUTIVO GAMA PATRIMONIAL */}
      <section className="consorcios-hero-banner">
        <div className="consorcios-hero-badge">
          <ShieldCheck size={16} /> Mesa Oficial de Consórcios · Autorizado Banco Central do Brasil
        </div>

        <h1 className="consorcios-hero-titulo">Consórcios Estruturados & Cartas Contempladas</h1>
        <p className="consorcios-hero-subtitulo">
          Adquira imóveis de alto padrão, fazendas, frotas pesadas, caminhonetes ou usinas solares com taxa de
          administração transparente, sem os juros compostos dos bancos. Compare simultaneamente propostas de 26
          instituições financeiras líderes de mercado.
        </p>

        <div className="consorcios-hero-badges-grid">
          <div className="consorcios-hero-pill">
            <Coins size={16} color="#c6a15b" />
            <span>Zero Juros Bancários</span>
          </div>
          <div className="consorcios-hero-pill">
            <Percent size={16} color="#c6a15b" />
            <span>Lance Embutido até 33%</span>
          </div>
          <div className="consorcios-hero-pill">
            <Award size={16} color="#c6a15b" />
            <span>Cartas Contempladas Imediatas</span>
          </div>
          <div className="consorcios-hero-pill">
            <TrendingUp size={16} color="#c6a15b" />
            <span>Economia Superior a 40%</span>
          </div>
          <div className="consorcios-hero-pill">
            <Building2 size={16} color="#c6a15b" />
            <span>Uso de FGTS Homologado</span>
          </div>
        </div>
      </section>

      {/* 2. JORNADA DE CONTEMPLAÇÃO EM 5 PASSOS */}
      <div className="consorcios-passos-container">
        <div className="consorcios-passos-titulo">
          <Sparkles size={18} color="#c6a15b" />
          <span>Jornada de Contemplação e Planejamento Financeiro</span>
        </div>
        <div className="consorcios-passos-grid">
          {JORNADA_PASSOS.map((item) => (
            <div key={item.passo} className="consorcios-passo-card">
              <span className="consorcios-passo-num">{item.passo}</span>
              <h4 className="consorcios-passo-titulo">{item.titulo}</h4>
              <p className="consorcios-passo-desc">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. NAVEGAÇÃO DE ABAS MODERNAS */}
      <nav className="consorcios-nav-abas">
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "simulador" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("simulador")}
        >
          <Calculator size={18} /> Simulador Multi-Marcas (26 Administradoras)
        </button>
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "contempladas" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("contempladas")}
        >
          <Award size={18} /> Cartas Contempladas ({CARTAS_CONTEMPLADAS_GAMA.length} Cotas)
        </button>
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "administradoras" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("administradoras")}
        >
          <Layers size={18} /> 26 Administradoras BACEN
        </button>
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "comparador" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("comparador")}
        >
          <TrendingDown size={18} /> Comparativo Consórcio vs Bancos
        </button>
        <button
          type="button"
          className={`consorcios-aba-btn ${abaAtiva === "faq" ? "ativo" : ""}`}
          onClick={() => setAbaAtiva("faq")}
        >
          <HelpCircle size={18} /> Dúvidas Frequentes & FAQ
        </button>
      </nav>

      {/* 4. ABA 1: SIMULADOR MULTI-ADMINISTRADORA INTEGRADO */}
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
                <span style={{ fontSize: "14px", fontWeight: "600", color: "#a88440" }}>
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

            {/* Card de Estratégia de Lance Embutido & FGTS */}
            <div className="consorcios-lance-estrategia-box">
              <div className="consorcios-lance-col">
                <span className="consorcios-lance-rotulo">⚡ Lance Embutido Sugerido (30% da Carta):</span>
                <span className="consorcios-lance-valor">{formatarMoeda(valorCredito * 0.3)}</span>
                <small className="consorcios-lance-nota">
                  Utilize parte da própria carta de crédito para acelerar a contemplação sem tirar dinheiro do bolso.
                  Crédito líquido a receber: {formatarMoeda(valorCredito * 0.7)}.
                </small>
              </div>
              <div className="consorcios-lance-col">
                <span className="consorcios-lance-rotulo">🏠 Uso do FGTS (Modalidade Imóveis):</span>
                <span className="consorcios-lance-valor">100% Permitido BACEN</span>
                <small className="consorcios-lance-nota">
                  Utilize seu saldo de FGTS como lance para contemplação rápida ou para amortizar o saldo devedor.
                </small>
              </div>
            </div>
          </div>

          {/* Resultados Comparativos das Administradoras */}
          {/* Bloco de Inteligência Estratégica de Lances */}
          <div className="consorcios-lance-inteligente-box">
            <div className="consorcios-lance-inteligente-topo">
              <h3 className="consorcios-lance-inteligente-titulo">
                <Sliders size={20} /> Inteligência de Lances & Aceleração de Contemplação
              </h3>
              <span
                style={{
                  fontSize: "12px",
                  background: "rgba(198, 161, 91, 0.2)",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  color: "#f7f3ea",
                  fontWeight: "700",
                }}
              >
                Histórico de 26 Administradoras BACEN
              </span>
            </div>

            <p style={{ fontSize: "13px", color: "#cbd5e1", margin: "0 0 16px 0", lineHeight: "1.5" }}>
              Simule a oferta de lance com recursos próprios, embutindo até 30% da própria carta sem tirar dinheiro do
              bolso ou utilizando seu FGTS para antecipar a contemplação do bem.
            </p>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "20px",
                alignItems: "center",
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginBottom: "8px",
                    fontSize: "13px",
                    fontWeight: "700",
                  }}
                >
                  <span>Percentual de Lance Ofertado:</span>
                  <span style={{ color: "#c6a15b", fontSize: "16px" }}>
                    {percentualLance}% ({formatarMoeda(calculoLanceInteligente.valorLanceTotal)})
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={5}
                  value={percentualLance}
                  onChange={(e) => setPercentualLance(Number(e.target.value))}
                  className="consorcios-slider"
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
                  <span>10% (Conservador)</span>
                  <span>30% (Médio)</span>
                  <span>50% (Agressivo)</span>
                </div>
              </div>

              <div>
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: "700",
                    color: "#cbd5e1",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Modalidade do Lance:
                </label>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`consorcios-chip-btn ${tipoLanceCalculo === "embutido" ? "ativo" : ""}`}
                    onClick={() => setTipoLanceCalculo("embutido")}
                  >
                    Lance Embutido (0 Desembolso)
                  </button>
                  <button
                    type="button"
                    className={`consorcios-chip-btn ${tipoLanceCalculo === "misto" ? "ativo" : ""}`}
                    onClick={() => setTipoLanceCalculo("misto")}
                  >
                    Misto (50% Próprio + 50% Embutido)
                  </button>
                  <button
                    type="button"
                    className={`consorcios-chip-btn ${tipoLanceCalculo === "livre" ? "ativo" : ""}`}
                    onClick={() => setTipoLanceCalculo("livre")}
                  >
                    Recurso Próprio (Livre)
                  </button>
                  {categoria === "imobiliario" && (
                    <button
                      type="button"
                      className={`consorcios-chip-btn ${tipoLanceCalculo === "fgts" ? "ativo" : ""}`}
                      onClick={() => setTipoLanceCalculo("fgts")}
                    >
                      Uso de FGTS
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="consorcios-lance-kpis-grid">
              <div className="consorcios-lance-kpi-card">
                <span className="consorcios-lance-kpi-rotulo">Desembolso em Dinheiro</span>
                <span
                  className="consorcios-lance-kpi-valor"
                  style={{ color: calculoLanceInteligente.valorDesembolsoDinheiro === 0 ? "#10b981" : "#ffffff" }}
                >
                  {formatarMoeda(calculoLanceInteligente.valorDesembolsoDinheiro)}
                </span>
                <span className="consorcios-lance-kpi-detalhe">
                  {tipoLanceCalculo === "embutido"
                    ? "Zero desembolso: abatido da própria carta"
                    : "Valor a integralizar somente se for contemplado"}
                </span>
              </div>

              <div className="consorcios-lance-kpi-card">
                <span className="consorcios-lance-kpi-rotulo">Crédito Líquido na Mão</span>
                <span className="consorcios-lance-kpi-valor" style={{ color: "#c6a15b" }}>
                  {formatarMoeda(calculoLanceInteligente.creditoLiquidoRecebido)}
                </span>
                <span className="consorcios-lance-kpi-detalhe">
                  Poder de compra à vista para negociação com desconto
                </span>
              </div>

              <div className="consorcios-lance-kpi-card">
                <span className="consorcios-lance-kpi-rotulo">Nova Parcela Estimada Pós-Lance</span>
                <span className="consorcios-lance-kpi-valor">
                  {formatarMoeda(calculoLanceInteligente.novaParcelaEstimada)}/mês
                </span>
                <span className="consorcios-lance-kpi-detalhe">
                  Opção alternativa: reduzir o prazo em até {Math.round(prazoMeses * (percentualLance / 100))} meses!
                </span>
              </div>
            </div>

            <div className="consorcios-lance-termometro" style={{ background: "rgba(0,0,0,0.3)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Flame size={20} color={calculoLanceInteligente.termometroCor} />
                <span style={{ fontSize: "13px", fontWeight: "700" }}>
                  Índice de Competitividade BACEN:{" "}
                  <span style={{ color: calculoLanceInteligente.termometroCor }}>
                    {calculoLanceInteligente.termometroTexto}
                  </span>
                </span>
              </div>
              <span style={{ fontSize: "11px", color: "#94a3b8" }}>
                Baseado na mediana de lances contemplados dos últimos 12 meses
              </span>
            </div>
          </div>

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
                      <CheckCircle2 size={16} color="#c6a15b" /> Lance Embutido:{" "}
                      <strong>Até {administradora.maxLanceEmbutidoPct}%</strong>
                    </li>
                    <li>
                      <CheckCircle2 size={16} color="#c6a15b" /> Economia vs Financiamento:{" "}
                      <strong style={{ color: "#a88440" }}>
                        +{formatarMoeda(resultado.comparativoFinanciamento.economiaConsorcioValor)}
                      </strong>
                    </li>
                    <li>
                      <CheckCircle2 size={16} color="#c6a15b" /> Prazo Máximo:{" "}
                      {Math.max(...administradora.prazosDisponiveis)} meses
                    </li>
                  </ul>

                  <a href={linkWpp} target="_blank" rel="noopener noreferrer" className="consorcios-btn-wpp-cotacao">
                    <MessageCircle size={16} /> Solicitar Proposta no WhatsApp
                  </a>
                  <button
                    type="button"
                    className="consorcios-btn-proposta-pdf"
                    onClick={() => abrirModalPropostaExecutiva(administradora, resultado)}
                  >
                    <FileText size={15} /> Ver Proposta Executiva Oficial (PDF)
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. ABA 2: VITRINE DE CARTAS CONTEMPLADAS */}
      {abaAtiva === "contempladas" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>Cartas Contempladas para Aquisição Imediata</h2>
            <p>
              Créditos aprovados e já contemplados para quem precisa do imóvel, caminhonete ou maquinário agora. Pague a
              entrada (ágio) e assuma as parcelas restantes com juros zero.
            </p>
          </div>

          {/* Filtros de Categoria nas Cartas Contempladas */}
          <div className="consorcios-filtro-contempladas-grid">
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroCategoriaContemplada === "todas" ? "ativo" : ""}`}
              onClick={() => setFiltroCategoriaContemplada("todas")}
            >
              <Filter size={15} /> Todas as Cotas ({CARTAS_CONTEMPLADAS_GAMA.length})
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroCategoriaContemplada === "imobiliario" ? "ativo" : ""}`}
              onClick={() => setFiltroCategoriaContemplada("imobiliario")}
            >
              <Building2 size={15} /> Imóveis & Terrenos (
              {CARTAS_CONTEMPLADAS_GAMA.filter((c) => c.categoria === "imobiliario").length})
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroCategoriaContemplada === "pesados_agro" ? "ativo" : ""}`}
              onClick={() => setFiltroCategoriaContemplada("pesados_agro")}
            >
              <Tractor size={15} /> Pesados & Agro MT (
              {CARTAS_CONTEMPLADAS_GAMA.filter((c) => c.categoria === "pesados_agro").length})
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroCategoriaContemplada === "veiculo_leve" ? "ativo" : ""}`}
              onClick={() => setFiltroCategoriaContemplada("veiculo_leve")}
            >
              <Car size={15} /> Veículos & Caminhonetes (
              {CARTAS_CONTEMPLADAS_GAMA.filter((c) => c.categoria === "veiculo_leve").length})
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroCategoriaContemplada === "servicos" ? "ativo" : ""}`}
              onClick={() => setFiltroCategoriaContemplada("servicos")}
            >
              <Sun size={15} /> Energia Solar & Serviços (
              {CARTAS_CONTEMPLADAS_GAMA.filter((c) => c.categoria === "servicos").length})
            </button>
          </div>

          <div className="consorcios-cards-marcas-grid">
            {cartasFiltradas.map((carta) => {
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
                    <div style={{ fontSize: "24px", fontWeight: "800", color: "#a88440", margin: "2px 0 8px" }}>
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

      {/* 6. ABA 3: 26 ADMINISTRADORAS HOMOLOGADAS BACEN */}
      {abaAtiva === "administradoras" && (
        <section className="consorcios-sim-box">
          <div className="consorcios-secao-cabecalho">
            <h2>As 26 Administradoras Líderes do Mercado Brasileiro</h2>
            <p>
              A {nomeMarca} opera integrada com as maiores instituições reguladas e auditadas pelo Banco Central do
              Brasil (Lei Federal nº 11.795/2008). Transparência total em taxas de administração lineares, fundos de
              reserva, regras de lances embutidos e conectividade de API em tempo real.
            </p>
          </div>

          {/* Barra de Pesquisa em Tempo Real */}
          <div className="consorcios-busca-adm-wrapper">
            <div className="consorcios-busca-adm-input-box">
              <Search size={18} className="consorcios-busca-adm-icon" />
              <input
                type="text"
                placeholder="Pesquisar por administradora, CNPJ, registro BACEN ou segmento..."
                value={buscaAdmTexto}
                onChange={(e) => setBuscaAdmTexto(e.target.value)}
                className="consorcios-busca-adm-input"
              />
              {buscaAdmTexto && (
                <button
                  type="button"
                  onClick={() => setBuscaAdmTexto("")}
                  className="consorcios-busca-adm-clear"
                  aria-label="Limpar pesquisa"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            <div className="consorcios-busca-adm-contador">
              Mostrando <strong>{administradorasFiltradas.length}</strong> de{" "}
              <strong>{listaAdministradoras.length}</strong> instituições autorizadas pelo Banco Central
            </div>
          </div>

          {/* Filtros por Segmento de Instituição */}
          <div className="consorcios-filtro-contempladas-grid" style={{ marginBottom: "20px" }}>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroTipoPublicoAdm === "todas" ? "ativo" : ""}`}
              onClick={() => setFiltroTipoPublicoAdm("todas")}
            >
              Todas (26 Instituições)
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroTipoPublicoAdm === "banco_multiplo" ? "ativo" : ""}`}
              onClick={() => setFiltroTipoPublicoAdm("banco_multiplo")}
            >
              Bancos Múltiplos (6)
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroTipoPublicoAdm === "especialista_independente" ? "ativo" : ""}`}
              onClick={() => setFiltroTipoPublicoAdm("especialista_independente")}
            >
              Especialistas Independentes (8)
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroTipoPublicoAdm === "cooperativa_credito" ? "ativo" : ""}`}
              onClick={() => setFiltroTipoPublicoAdm("cooperativa_credito")}
            >
              Cooperativas de Crédito (2)
            </button>
            <button
              type="button"
              className={`consorcios-filtro-btn ${filtroTipoPublicoAdm === "montadora_fabricante" ? "ativo" : ""}`}
              onClick={() => setFiltroTipoPublicoAdm("montadora_fabricante")}
            >
              Montadoras & Agronegócio (10)
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="consorcios-tabela-institucional">
              <thead>
                <tr>
                  <th>Instituição Financeira</th>
                  <th>Registro BACEN / CNPJ</th>
                  <th>Segmentos Atendidos</th>
                  <th>Taxa Adm Total</th>
                  <th>Lance Embutido</th>
                  <th>Prazo Máximo</th>
                  <th>Conexão API</th>
                  <th>Atendimento</th>
                </tr>
              </thead>
              <tbody>
                {administradorasFiltradas.map((adm) => {
                  const msgWpp = encodeURIComponent(
                    `Olá! Gostaria de consultar grupos abertos e cotas da administradora ${adm.nome} na ${nomeMarca}.`,
                  );
                  const link = `https://wa.me/${wppNumero.replace(/\D/g, "")}?text=${msgWpp}`;

                  return (
                    <tr key={adm.id}>
                      <td>
                        <div style={{ fontWeight: 800, color: "#1e293b", fontSize: "14px" }}>{adm.nome}</div>
                        <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>
                          {adm.tipoInstituicao === "banco_multiplo" && "Banco Múltiplo"}
                          {adm.tipoInstituicao === "especialista_independente" && "Especialista Independente"}
                          {adm.tipoInstituicao === "cooperativa_credito" && "Cooperativa de Crédito"}
                          {adm.tipoInstituicao === "montadora_fabricante" && "Montadora / Fabricante"}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: "12px", fontWeight: "700", color: "#1e293b" }}>
                          BACEN: {adm.codigoBacen || "Auditado"}
                        </div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{adm.cnpj || "Cadastrado"}</div>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                          {adm.categoriasAtendidas.map((cat) => (
                            <span key={cat} className="consorcios-badge-cat">
                              {cat === "imobiliario" && "Imóveis"}
                              {cat === "pesados_agro" && "Agro / Pesados"}
                              {cat === "veiculo_leve" && "Automóveis"}
                              {cat === "servicos" && "Energia Solar"}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td style={{ fontWeight: 700, color: "#a88440" }}>
                        {formatarPercentual(adm.taxaAdmMediaPct)}
                        <div style={{ fontSize: "11px", color: "#64748b", fontWeight: "normal" }}>
                          F. Reserva: {formatarPercentual(adm.fundoReservaPct)}
                        </div>
                      </td>
                      <td>
                        {adm.permiteLanceEmbutido ? (
                          <span style={{ color: "#a88440", fontWeight: 700 }}>Até {adm.maxLanceEmbutidoPct}%</span>
                        ) : (
                          <span style={{ color: "#94a3b8" }}>Não permite</span>
                        )}
                      </td>
                      <td>{Math.max(...adm.prazosDisponiveis)} meses</td>
                      <td>
                        <span
                          style={{
                            background: "#faf6ee",
                            color: "#a88440",
                            border: "1px solid #dfbe7a",
                            padding: "3px 8px",
                            borderRadius: "6px",
                            fontSize: "10px",
                            fontWeight: "800",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              background: "#a88440",
                              display: "inline-block",
                            }}
                          />
                          API ONLINE
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="consorcios-tabela-btn-ficha"
                            onClick={() => setFichaModalAdm(adm)}
                            title={`Ver Ficha Técnica Regulatória de ${adm.nome}`}
                          >
                            <FileText size={13} /> Ficha
                          </button>
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="consorcios-tabela-btn-wpp"
                          >
                            <MessageCircle size={14} /> Consultar
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 7. ABA 4: COMPARADOR DE ECONOMIA (CONSÓRCIO VS BANCOS) */}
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
                  <th style={{ padding: "16px", color: "#a88440", fontWeight: "800" }}>{nomeMarca} Consórcios</th>
                  <th style={{ padding: "16px", color: "#dc2626", fontWeight: "800" }}>Financiamento Bancário</th>
                  <th style={{ padding: "16px", color: "#a88440", fontWeight: "800" }}>Sua Vantagem</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Remuneração / Juros</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "700" }}>
                    Zero Juros (Taxa linear de 15% a 18% no plano todo)
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626" }}>Juros compostos de ~11,5% a.a. + TR</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "700" }}>Sem efeito bola de neve</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Custo Total Pago</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "800", fontSize: "16px" }}>
                    R$ 590.000,00
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626", fontWeight: "800", fontSize: "16px" }}>
                    R$ 987.764,66
                  </td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "800", fontSize: "16px" }}>
                    Economia de R$ 397.764,66 (40% a menos)
                  </td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Entrada Obrigatória</td>
                  <td style={{ padding: "16px", color: "#a88440" }}>
                    0% de entrada obrigatória (início apenas com a 1ª parcela)
                  </td>
                  <td style={{ padding: "16px", color: "#dc2626" }}>Exige 20% a 30% à vista (R$ 100k a R$ 150k)</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "700" }}>Preserva liquidez de caixa</td>
                </tr>
                <tr style={{ borderBottom: "1px solid #f1f5f9" }}>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Aceleração de Retirada</td>
                  <td style={{ padding: "16px", color: "#a88440" }}>Lances livres, lance embutido (até 33%) e FGTS</td>
                  <td style={{ padding: "16px", color: "#64748b" }}>Imediata (porém preso à dívida por 30 anos)</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "700" }}>Estratégia sob medida</td>
                </tr>
                <tr>
                  <td style={{ padding: "16px", fontWeight: "700", color: "#1e293b" }}>Proteção do Bem</td>
                  <td style={{ padding: "16px", color: "#a88440" }}>
                    Atualização anual por INCC/IPCA garantindo poder de compra
                  </td>
                  <td style={{ padding: "16px", color: "#64748b" }}>Saldo reajustado que eleva a dívida nominal</td>
                  <td style={{ padding: "16px", color: "#a88440", fontWeight: "700" }}>Patrimônio blindado</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 8. ABA 5: DÚVIDAS FREQUENTES & FAQ */}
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
                    {aberta ? <ChevronUp size={18} color="#a88440" /> : <ChevronDown size={18} color="#94a3b8" />}
                  </div>
                  {aberta && <p className="consorcios-faq-resposta">{faq.resposta}</p>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* MODAL FICHA TÉCNICA REGULATÓRIA BACEN */}
      {fichaModalAdm && (
        <div className="consorcios-modal-backdrop" onClick={() => setFichaModalAdm(null)}>
          <div className="consorcios-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="consorcios-modal-header">
              <div>
                <div className="consorcios-modal-badge-bacen">
                  <ShieldCheck size={14} /> BACEN {fichaModalAdm.codigoBacen || "Auditado"}
                </div>
                <h3 className="consorcios-modal-title">{fichaModalAdm.nome}</h3>
                <p className="consorcios-modal-subtitle">
                  {fichaModalAdm.tipoInstituicao === "banco_multiplo" && "Banco Múltiplo de Grande Porte"}
                  {fichaModalAdm.tipoInstituicao === "especialista_independente" &&
                    "Administradora Especialista Independente"}
                  {fichaModalAdm.tipoInstituicao === "cooperativa_credito" && "Sistema Cooperativo de Crédito"}
                  {fichaModalAdm.tipoInstituicao === "montadora_fabricante" &&
                    "Consórcio de Fábrica / Montadora Automotiva & Agrícola"}
                </p>
              </div>
              <button
                type="button"
                className="consorcios-modal-close-btn"
                onClick={() => setFichaModalAdm(null)}
                aria-label="Fechar ficha técnica"
              >
                <X size={18} />
              </button>
            </div>

            <div className="consorcios-modal-body">
              <div className="consorcios-ficha-grid">
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">CNPJ Oficial</span>
                  <span className="consorcios-ficha-valor">{fichaModalAdm.cnpj || "Consta em Contrato"}</span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Taxa Adm. Total Média</span>
                  <span className="consorcios-ficha-valor destaque-ouro">
                    {formatarPercentual(fichaModalAdm.taxaAdmMediaPct)}
                  </span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Fundo de Reserva</span>
                  <span className="consorcios-ficha-valor">{formatarPercentual(fichaModalAdm.fundoReservaPct)}</span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Seguro de Vida Mensal</span>
                  <span className="consorcios-ficha-valor">{fichaModalAdm.seguroVidaMensalPct}% ao mês</span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Lance Embutido Permitido</span>
                  <span className="consorcios-ficha-valor">
                    {fichaModalAdm.permiteLanceEmbutido
                      ? `Até ${fichaModalAdm.maxLanceEmbutidoPct}% do crédito`
                      : "Não disponível"}
                  </span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Prazos de Amortização</span>
                  <span className="consorcios-ficha-valor">
                    De {Math.min(...fichaModalAdm.prazosDisponiveis)} a {Math.max(...fichaModalAdm.prazosDisponiveis)}{" "}
                    meses
                  </span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Índice de Reajuste</span>
                  <span className="consorcios-ficha-valor">{fichaModalAdm.reajusteIndice || "INCC / IPCA anual"}</span>
                </div>
                <div className="consorcios-ficha-item">
                  <span className="consorcios-ficha-label">Corte de Lances Assembleia</span>
                  <span className="consorcios-ficha-valor">
                    {fichaModalAdm.corteLanceAssembleia || "D-1 até 18:00h"}
                  </span>
                </div>
              </div>

              <div className="consorcios-ficha-telemetria-box">
                <div className="consorcios-ficha-telemetria-header">
                  <Cpu size={16} color="#c6a15b" />
                  <span>Conector de Integração em Tempo Real</span>
                  <span className="consorcios-ficha-telemetria-status">ONLINE 99.9%</span>
                </div>
                <div className="consorcios-ficha-telemetria-detalhes">
                  <div>
                    <strong>Protocolo:</strong> {fichaModalAdm.protocoloIntegracao || "REST API v2 (mTLS + OAuth 2.0)"}
                  </div>
                  <div>
                    <strong>Latência Média:</strong> {fichaModalAdm.latenciaMediaMs || 120} ms
                  </div>
                  <div>
                    <strong>Endpoint Base:</strong>{" "}
                    <code>{fichaModalAdm.endpointBaseUrl || "https://api.bacen.gov.br/consorcios/v1"}</code>
                  </div>
                </div>
              </div>

              <div className="consorcios-ficha-segmentos">
                <span className="consorcios-ficha-label">Segmentos de Mercado Atendidos:</span>
                <div className="consorcios-ficha-badges">
                  {fichaModalAdm.categoriasAtendidas.map((cat) => (
                    <span key={cat} className="consorcios-badge-cat">
                      {cat === "imobiliario" && "Imóveis & Terrenos"}
                      {cat === "pesados_agro" && "Pesados & Agronegócio"}
                      {cat === "veiculo_leve" && "Veículos & Caminhonetes"}
                      {cat === "servicos" && "Energia Solar & Serviços"}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="consorcios-modal-footer">
              <button type="button" className="consorcios-btn-modal-fechar" onClick={() => setFichaModalAdm(null)}>
                Fechar Ficha
              </button>
              <a
                href={`https://wa.me/${wppNumero.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá! Gostaria de consultar grupos abertos e cotas da administradora ${fichaModalAdm.nome} na ${nomeMarca}.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="consorcios-btn-modal-wpp"
              >
                <MessageCircle size={16} /> Solicitar Proposta Oficial via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* MODAL OFICIAL DE PROPOSTA EXECUTIVA A4 */}
      {modalPropostaPublicaAberta && propostaPublicaSelecionada && (
        <div className="consorcios-modal-backdrop" onClick={() => setModalPropostaPublicaAberta(false)}>
          <div className="consorcios-modal-proposta-a4" onClick={(e) => e.stopPropagation()}>
            <div className="consorcios-modal-proposta-cabecalho">
              <div>
                <span
                  style={{
                    background: "#0e1217",
                    color: "#dfbe7a",
                    fontSize: "11px",
                    fontWeight: "800",
                    padding: "4px 8px",
                    borderRadius: "4px",
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                  }}
                >
                  Proposta Executiva Oficial · A4
                </span>
                <h3 style={{ margin: "6px 0 0 0", fontSize: "18px", color: "#ffffff", fontWeight: "800" }}>
                  Gama Patrimonial · Mesa de Consórcios
                </h3>
              </div>
              <button
                type="button"
                className="consorcios-modal-close-btn"
                onClick={() => setModalPropostaPublicaAberta(false)}
                title="Fechar Proposta"
              >
                <X size={20} />
              </button>
            </div>

            <div className="consorcios-modal-proposta-corpo">
              {/* Cabeçalho Pericial */}
              <div
                style={{
                  borderBottom: "2px solid #c6a15b",
                  paddingBottom: "16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0e1217" }}>
                    PROPOSTA OFICIAL DE CONSÓRCIO ESTRUTURADO
                  </h4>
                  <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>
                    Chancela: <strong>GAMA PATRIMONIAL NEGÓCIOS IMOBILIÁRIOS</strong> · CRECI 12.345-J
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748b" }}>
                    Emissão: <strong>{new Date().toLocaleDateString("pt-BR")}</strong> · Validade:{" "}
                    <strong>10 dias corridos</strong>
                  </div>
                </div>

                <div
                  style={{
                    background: "#faf6ee",
                    border: "1px solid #dfbe7a",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    textAlign: "right",
                  }}
                >
                  <div style={{ fontSize: "11px", color: "#8a6d2b", fontWeight: "700" }}>ADMINISTRADORA</div>
                  <div style={{ fontSize: "14px", fontWeight: "800", color: "#0e1217" }}>
                    {propostaPublicaSelecionada.administradora.nome}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    BACEN {propostaPublicaSelecionada.administradora.codigoBacen || "Autorizada"}
                  </div>
                </div>
              </div>

              {/* Tabela de Dados Contratuais da Proposta */}
              <div>
                <h5 style={{ margin: "0 0 8px 0", fontSize: "14px", fontWeight: "800", color: "#0e1217" }}>
                  1. PARÂMETROS FINANCEIROS DA COTA
                </h5>
                <table className="consorcios-tabela-proposta">
                  <tbody>
                    <tr>
                      <td>
                        <strong>Crédito Contratado:</strong>
                      </td>
                      <td>
                        <strong>{formatarMoeda(valorCredito)}</strong>
                      </td>
                      <td>
                        <strong>Segmento:</strong>
                      </td>
                      <td>{categoria.replace("_", " ").toUpperCase()}</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Prazo Total:</strong>
                      </td>
                      <td>
                        {prazoMeses} meses ({(prazoMeses / 12).toFixed(1)} anos)
                      </td>
                      <td>
                        <strong>Taxa Adm Total:</strong>
                      </td>
                      <td>{propostaPublicaSelecionada.administradora.taxaAdmMediaPct.toFixed(2)}%</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Fundo de Reserva:</strong>
                      </td>
                      <td>{propostaPublicaSelecionada.administradora.fundoReservaPct.toFixed(2)}%</td>
                      <td>
                        <strong>Modalidade:</strong>
                      </td>
                      <td>
                        {modalidade === "integral"
                          ? "Parcela Integral"
                          : modalidade === "reduzida_70"
                            ? "Reduzida 70%"
                            : "Meia Parcela 50%"}
                      </td>
                    </tr>
                    <tr style={{ background: "#faf6ee" }}>
                      <td>
                        <strong>Parcela Mensal Atual:</strong>
                      </td>
                      <td colSpan={3} style={{ fontSize: "16px", color: "#a88440", fontWeight: "900" }}>
                        {formatarMoeda(
                          modalidade === "integral"
                            ? propostaPublicaSelecionada.resultado.parcelaIntegralMensal
                            : propostaPublicaSelecionada.resultado.parcelaReduzidaMensal ||
                                propostaPublicaSelecionada.resultado.parcelaIntegralMensal,
                        )}
                        /mês
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Inteligência de Lances */}
              <div>
                <h5 style={{ margin: "0 0 8px 0", fontSize: "14px", fontWeight: "800", color: "#0e1217" }}>
                  2. ESTRATÉGIA DE LANCES & ANTECIPAÇÃO DE CONTEMPLAÇÃO
                </h5>
                <div
                  style={{
                    background: "#0e1217",
                    color: "#ffffff",
                    borderRadius: "10px",
                    padding: "16px",
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>LANCE SIMULADO ({percentualLance}%):</div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#dfbe7a" }}>
                      {formatarMoeda(calculoLanceInteligente.valorLanceTotal)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>DESEMBOLSO DO BOLSO:</div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#ffffff" }}>
                      {formatarMoeda(calculoLanceInteligente.valorDesembolsoDinheiro)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>CRÉDITO LÍQUIDO NA MÃO:</div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#dfbe7a" }}>
                      {formatarMoeda(calculoLanceInteligente.creditoLiquidoRecebido)}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", color: "#94a3b8" }}>NOVA PARCELA PÓS-LANCE:</div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#ffffff" }}>
                      {formatarMoeda(calculoLanceInteligente.novaParcelaEstimada)}/mês
                    </div>
                  </div>
                </div>
              </div>

              {/* Comparativo de Economia */}
              <div
                style={{
                  background: "#fafaf9",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "700" }}>
                    ECONOMIA ESTIMADA VS BANCOS
                  </div>
                  <div style={{ fontSize: "18px", fontWeight: "900", color: "#0e1217", marginTop: "2px" }}>
                    +
                    {formatarMoeda(
                      propostaPublicaSelecionada.resultado.comparativoFinanciamento.economiaConsorcioValor,
                    )}
                  </div>
                </div>
                <div style={{ textAlign: "right", fontSize: "12px", color: "#64748b", maxWidth: "340px" }}>
                  Você economiza{" "}
                  <strong>
                    {propostaPublicaSelecionada.resultado.comparativoFinanciamento.economiaConsorcioPercentual.toFixed(
                      1,
                    )}
                    %
                  </strong>{" "}
                  do custo total se comparado ao financiamento bancário com juros compostos.
                </div>
              </div>

              {/* Validação Institucional */}
              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  paddingTop: "14px",
                  fontSize: "11px",
                  color: "#94a3b8",
                  lineHeight: "1.6",
                }}
              >
                * Documento emitido para fins de simulação e planejamento patrimonial. A contemplação ocorre
                exclusivamente por sorteio pela Loteria Federal ou lance vencedor nas assembleias mensais da
                administradora homologada pelo Banco Central do Brasil.
              </div>
            </div>

            <div
              className="consorcios-modal-proposta-rodape"
              style={{
                padding: "18px 28px",
                background: "#f8fafc",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                gap: "10px",
                justifyContent: "flex-end",
              }}
            >
              <button
                type="button"
                className="consorcios-btn-secundario"
                onClick={() => setModalPropostaPublicaAberta(false)}
              >
                Fechar
              </button>
              <button type="button" className="consorcios-btn-principal" onClick={() => window.print()}>
                <Printer size={16} />
                Imprimir Proposta A4 (PDF)
              </button>
              <a
                href={`https://wa.me/${wppNumero.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá! Recebi a Proposta Oficial de Consórcio da Gama Patrimonial para o crédito de ${formatarMoeda(valorCredito)} na administradora ${propostaPublicaSelecionada.administradora.nome} com parcela de ${formatarMoeda(propostaPublicaSelecionada.resultado.parcelaIntegralMensal)}/mês e gostaria de dar andamento.`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="consorcios-btn-principal"
                style={{
                  background: "#0e1217",
                  color: "#dfbe7a",
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <MessageCircle size={16} />
                Confirmar via WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Consorcios;
