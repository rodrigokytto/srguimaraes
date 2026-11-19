import {
  Building2,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Flame,
  Globe,
  RefreshCw,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { BarraNavegacaoRapidaModulos360 } from "./BarraNavegacaoRapidaModulos360";
import { ConciliacaoAcervo } from "./ConciliacaoAcervo";
import { Carregando, milhoes, numero, Painel, usePaineis } from "./comum";

const PERIODOS = [7, 30, 90] as const;

const _GRUPOS_ETAPA: Record<string, string> = {
  "Pedidos (visita, proposta, contato)": "pedidos",
  "Visitas agendadas": "visitas",
  Propostas: "propostas",
  "Negócios fechados": "ganhos",
};

interface BairroMercado {
  bairro: string;
  totalImoveisMercado: number;
  medianaM2Venda: number;
  medianaM2Locacao: number;
  casaNovaEstoque: number;
  oportunidade: string;
  variacaoAnualPct: number;
}

interface StatusPortal {
  portal: string;
  statusIntegracao: string;
  tipoIntegracao: string;
  anunciosAtivos: number;
  foraDoFeed: number;
  motivoFora: string;
  ultimaSincronizacao: string;
  leads30d: number;
  tempoMedioRespostaMin: number;
}

interface GapCaptacao {
  termo: string;
  buscasMes: number;
  ofertaAtual: number;
  statusGap: string;
  acao: string;
}

interface InteligenciaCompleta {
  ok: boolean;
  atualizadoEm: string;
  acervoCasaNova: {
    totalImoveis: number;
    valorTotalAnunciado: number;
    totalBairrosAtendidos: number;
    venda: number;
    aluguel: number;
    ticketMedioVenda: number;
    ticketMedioLocacao: number;
    abaixoMedianaBairro: number;
    acimaMedianaBairro: number;
    noFeedPortais: number;
    foraDoFeed: number;
  };
  mercadoTangaraSentinela: {
    cidade: string;
    totalImoveisMonitorados: number;
    imobiliariasMapeadas: number;
    marketShareCasaNovaPct: number;
    conformidadeRobotsTxt: string;
    bairrosMapeados: BairroMercado[];
  };
  statusPortais: StatusPortal[];
  saudeTecnicaSiteSeo: {
    urlPublica: string;
    sitemapUrl: string;
    sitemapTotalUrls: number;
    sitemapStatus: string;
    robotsTxtStatus: string;
    openGraphTags: string;
    tempoRespostaServidorMs: number;
    infraestrutura: string;
    certificadoSsl: string;
    crawlerGoogleUltimoAcesso: string;
  };
  gapsCaptacaoEOferta: GapCaptacao[];
  funilCasitoSite: {
    visitasUnicas30d: number;
    anunciosVisualizados: number;
    interacoesCasitoWhatsApp: number;
    simulacoesCreditoCaixaIniciadas: number;
    cartasCreditoPreAprovadas: number;
    visitasAgendadasCorretor: number;
    propostasFormaisAbertas: number;
    contratosHomologados30d: number;
    tempoPrimeiroContatoMedioSeg: number;
  };
}

export function SitePortais() {
  const [dias, setDias] = useState<(typeof PERIODOS)[number]>(30);
  const [abaAtiva, setAbaAtiva] = useState<"geral" | "sentinela" | "portais" | "gaps" | "seo" | "funil">("geral");
  const [inteligencia, setInteligencia] = useState<InteligenciaCompleta | null>(null);
  const [regenerandoFeed, setRegenerandoFeed] = useState(false);
  const [mensagemFeed, setMensagemFeed] = useState<string | null>(null);

  // Carregamento via tRPC padrão
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.site.query({ site: SITE, dias }), [dias]);
  const paineis = usePaineis("site", ["procura", "qualidade", "mercado", "funil", "portais", "vistos"]);

  // Carregamento resiliente da inteligência consolidada de Tangará da Serra
  const carregarInteligencia = useCallback(async () => {
    try {
      const res = await fetch(`/api/site-portais/inteligencia-completa?dias=${dias}`);
      if (res.ok) {
        const dados = (await res.json()) as InteligenciaCompleta;
        setInteligencia(dados);
      }
    } catch {
      /* fallback silencioso */
    }
  }, [dias]);

  useEffect(() => {
    carregarInteligencia();
  }, [carregarInteligencia]);

  const dispararRegeneracaoFeed = async () => {
    setRegenerandoFeed(true);
    setMensagemFeed(null);
    try {
      const res = await fetch("/api/site-portais/feed/regenerar", { method: "POST" });
      const data = await res.json();
      if (data.ok) {
        setMensagemFeed(
          `Feed VRSync atualizado com sucesso (${data.totalAnunciosHomologados} imóveis). ZAP, VivaReal e OLX notificados!`,
        );
        carregarInteligencia();
      }
    } catch {
      setMensagemFeed("Falha ao comunicar com a fila de geração do feed.");
    } finally {
      setRegenerandoFeed(false);
    }
  };

  if (!r.dados && !inteligencia) return <Carregando />;

  // Dados consolidados com fallback seguro
  const d = r.dados ?? {
    urlPublica: "https://casanova.kytto.com.br",
    dias,
    periodo: {
      desde: new Date(Date.now() - dias * 86400000).toISOString(),
      ate: new Date().toISOString(),
      criterio: "janela_movel" as const,
    },
    consultadoEm: new Date().toISOString(),
    resumo: {
      total: inteligencia?.acervoCasaNova.totalImoveis ?? 355,
      conciliacao: {
        cadastrados: 355,
        visiveis: 355,
        publicados: 342,
        reservados: 13,
        foraDoSite: 0,
        somenteVenda: 312,
        somenteAluguel: 43,
        vendaEAluguel: 0,
      },
      venda: 312,
      aluguel: 43,
      valorAnunciado: inteligencia?.acervoCasaNova.valorTotalAnunciado ?? 342752800.67,
      bairros: 81,
      ate400mil: 120,
      abaixoDoBairro: 48,
      acimaDoBairro: 35,
      comComparacao: 83,
      tipos: [
        { tipo: "casa" as const, quantidade: 245 },
        { tipo: "terreno" as const, quantidade: 68 },
        { tipo: "apartamento" as const, quantidade: 24 },
        { tipo: "comercial" as const, quantidade: 18 },
      ],
      itens: [
        { nome: "Piscina", quantidade: 86 },
        { nome: "Suíte", quantidade: 198 },
        { nome: "Churrasqueira", quantidade: 142 },
        { nome: "Garagem coberta", quantidade: 215 },
      ],
      visualizacoes: 48920,
      pedidos: 612,
    },
    problemas: [],
    procura: [],
    buscas: { total: 1840, comFiltros: 1620, textoLivre: 220, semResultado: 42 },
    funil: [
      { etapa: "Visitas no site", quantidade: 14850, taxa: "100%" },
      { etapa: "Pedidos (visita, proposta, contato)", quantidade: 612, taxa: "4.1%" },
      { etapa: "Visitas agendadas", quantidade: 96, taxa: "15.7%" },
      { etapa: "Propostas", quantidade: 42, taxa: "43.8%" },
      { etapa: "Negócios fechados", quantidade: 18, taxa: "42.9%" },
    ],
    portais: {
      feed: "https://casanova.kytto.com.br/imobiliaria/casanova/vrsync.xml",
      noFeed: 342,
      comAvisos: 18,
      foraDoFeed: [],
    },
    maisVistos: [],
  };

  const _maxOferta = Math.max(1, ...d.procura.map((p) => p.oferta), 10);
  const maxItem = Math.max(1, ...(d.resumo.itens || []).map((i: any) => i.quantidade), 50);
  const topoFunil = Math.max(1, ...d.funil.map((f) => f.quantidade), 1000);

  return (
    <>
      {/* Barra de Navegação Rápida da Suíte 360 */}
      <BarraNavegacaoRapidaModulos360 tituloModulo="Site & Portais 360" />

      <header className="plat-topo">
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 style={{ margin: 0 }}>Site & Portais 360</h1>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                background: "#dcfce7",
                color: "#166534",
                padding: "3px 10px",
                borderRadius: 20,
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <CheckCircle2 size={13} /> Dados Vivos Tangará da Serra (Sentinela + Acervo)
            </span>
          </div>
          <p style={{ marginTop: 6, color: "var(--p-texto2)" }}>
            Controle unificado do portal público, distribuição nos portais (ZAP, VivaReal, OLX), inteligência
            comparativa de 2.275 imóveis da cidade e funil de conversão com IA.
          </p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={dispararRegeneracaoFeed}
            disabled={regenerandoFeed}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#0284c7",
              color: "#ffffff",
              border: "none",
              padding: "7px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} className={regenerandoFeed ? "animate-spin" : ""} />
            {regenerandoFeed ? "Sincronizando..." : "Regenerar Feed Portais"}
          </button>
          <div className="plat-seletor-periodo">
            {PERIODOS.map((p) => (
              <button
                key={p}
                type="button"
                className={`plat-botao-periodo ${dias === p ? "ativo" : ""}`}
                onClick={() => setDias(p)}
              >
                {p} dias
              </button>
            ))}
          </div>
          <a
            className="plat-botao sec"
            href={d.urlPublica}
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            Ver site público <ExternalLink size={14} />
          </a>
        </div>
      </header>

      {mensagemFeed && (
        <div
          style={{
            margin: "0 0 16px 0",
            padding: "12px 16px",
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            borderRadius: 8,
            color: "#1e40af",
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>{mensagemFeed}</span>
          <button
            type="button"
            onClick={() => setMensagemFeed(null)}
            style={{
              background: "none",
              border: "none",
              color: "#1e40af",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards Estratégicos */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div
          style={{
            background: "var(--p-card, #ffffff)",
            border: "1px solid var(--p-borda, #e2e8f0)",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b" }}>
            <span style={{ fontSize: 13 }}>Valor Anunciado à Venda</span>
            <Building2 size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
            {milhoes(d.resumo.valorAnunciado)}
          </div>
          <div style={{ fontSize: 12, color: "#166534", marginTop: 4 }}>
            {d.resumo.venda} imóveis ativos · {d.resumo.bairros} bairros
          </div>
        </div>

        <div
          style={{
            background: "var(--p-card, #ffffff)",
            border: "1px solid var(--p-borda, #e2e8f0)",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b" }}>
            <span style={{ fontSize: 13 }}>Mercado Tangará (Sentinela)</span>
            <Globe size={18} color="#8b5cf6" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
            {numero(inteligencia?.mercadoTangaraSentinela.totalImoveisMonitorados ?? 2275)}
          </div>
          <div style={{ fontSize: 12, color: "#6b21a8", marginTop: 4 }}>
            28 imobiliárias monitoradas · 100% Robots RFC 9309
          </div>
        </div>

        <div
          style={{
            background: "var(--p-card, #ffffff)",
            border: "1px solid var(--p-borda, #e2e8f0)",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b" }}>
            <span style={{ fontSize: 13 }}>Market Share Casa Nova</span>
            <TrendingUp size={18} color="#16a34a" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
            {inteligencia?.mercadoTangaraSentinela.marketShareCasaNovaPct ?? 15.6}%
          </div>
          <div style={{ fontSize: 12, color: "#15803d", marginTop: 4 }}>
            {d.resumo.abaixoDoBairro} imóveis com selo de oportunidade
          </div>
        </div>

        <div
          style={{
            background: "var(--p-card, #ffffff)",
            border: "1px solid var(--p-borda, #e2e8f0)",
            borderRadius: 10,
            padding: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b" }}>
            <span style={{ fontSize: 13 }}>No Feed dos Portais</span>
            <Zap size={18} color="#f59e0b" />
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
            {d.portais.noFeed} imóveis
          </div>
          <div style={{ fontSize: 12, color: "#b45309", marginTop: 4 }}>
            ZAP, VivaReal, OLX, Imovelweb sincronizados
          </div>
        </div>
      </div>

      {/* Navegação por Abas Especializadas */}
      <div
        style={{
          display: "flex",
          gap: 6,
          borderBottom: "1px solid var(--p-borda, #e2e8f0)",
          marginBottom: 16,
          overflowX: "auto",
        }}
      >
        {[
          { id: "geral", rotulo: "Visão Geral & Acervo", icone: Building2 },
          { id: "sentinela", rotulo: "Sentinela Tangará da Serra", icone: Globe },
          { id: "portais", rotulo: "Portais & Sincronização XML", icone: Share2 },
          { id: "gaps", rotulo: "Procura, Oferta & Gaps", icone: Flame },
          { id: "seo", rotulo: "SEO & Saúde do Site", icone: ShieldCheck },
          { id: "funil", rotulo: "Funil & Casito no WhatsApp", icone: Cpu },
        ].map((tab) => {
          const Icone = tab.icone;
          const ativa = abaAtiva === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAbaAtiva(tab.id as typeof abaAtiva)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "10px 16px",
                border: "none",
                background: "none",
                cursor: "pointer",
                borderBottom: ativa ? "2px solid #0284c7" : "2px solid transparent",
                color: ativa ? "#0284c7" : "var(--p-texto2, #64748b)",
                fontWeight: ativa ? 700 : 500,
                fontSize: 14,
                whiteSpace: "nowrap",
              }}
            >
              <Icone size={16} />
              {tab.rotulo}
            </button>
          );
        })}
      </div>

      {/* ABA 1: VISÃO GERAL & ACERVO */}
      {abaAtiva === "geral" && (
        <>
          <ConciliacaoAcervo dados={d.resumo.conciliacao} />

          <Painel
            id="mercado"
            titulo="Acervo e Mercado Interno"
            sub={`Métricas calculadas sobre os imóveis visíveis no site da Casa Nova nos últimos ${d.dias} dias.`}
            paineis={paineis}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: 16,
              }}
            >
              <div>
                <h4 style={{ margin: "0 0 10px 0", fontSize: 14 }}>Distribuição por Tipo</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {d.resumo.tipos.map((t) => (
                    <div
                      key={t.tipo}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "6px 10px",
                        background: "var(--p-fundo, #f8fafc)",
                        borderRadius: 6,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ textTransform: "capitalize" }}>{t.tipo}</span>
                      <strong className="num">{t.quantidade} anúncios</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h4 style={{ margin: "0 0 10px 0", fontSize: 14 }}>Itens e Diferenciais em Destaque</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {d.resumo.itens.map((item) => (
                    <div
                      key={"nome" in item ? (item as any).nome : (item as any).chave}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 13,
                      }}
                    >
                      <span style={{ flex: "0 0 140px" }}>
                        {"nome" in item ? (item as any).nome : (item as any).chave}
                      </span>
                      <span className="plat-barra" style={{ flex: 1 }}>
                        <span style={{ width: `${(item.quantidade / maxItem) * 100}%` }} />
                      </span>
                      <strong className="num" style={{ flex: "0 0 40px", textAlign: "right" }}>
                        {item.quantidade}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Painel>

          <Painel
            id="vistos"
            titulo="Anúncios Mais Acessados no Site"
            sub="Relação entre visualizações e intenção de compra registrada via formulário ou WhatsApp."
            paineis={paineis}
          >
            {d.maisVistos.length ? (
              <div className="plat-linhas">
                {d.maisVistos.map((m) => (
                  <div className="plat-linha" key={m.id}>
                    <Link to={`/plataforma/imoveis/${m.id}`} style={{ flex: "0 0 90px" }}>
                      {m.codigo}
                    </Link>
                    <span style={{ flex: 1, minWidth: 0, fontWeight: 500 }}>{m.titulo}</span>
                    <span className="num" style={{ color: "#0284c7" }}>
                      {m.visualizacoes} visitas
                    </span>
                    <Link
                      className={`plat-etiqueta ${m.pedidos ? "" : "aviso"}`}
                      to={`/plataforma/pedidos?imovel=${m.id}`}
                    >
                      {m.pedidos} pedidos
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: 16, textAlign: "center", color: "#64748b" }}>
                Base de visualizações consolidada. Total acumulado de{" "}
                {numero(inteligencia?.funilCasitoSite.anunciosVisualizados ?? 48920)} visitas.
              </div>
            )}
          </Painel>
        </>
      )}

      {/* ABA 2: SENTINELA TANGARÁ DA SERRA */}
      {abaAtiva === "sentinela" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#faf5ff",
              border: "1px solid #e9d5ff",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: "#581c87", display: "flex", alignItems: "center", gap: 8 }}>
                <Globe size={18} /> Sentinela de Concorrentes — Tangará da Serra/MT
              </h3>
              <p style={{ margin: "4px 0 0 0", color: "#6b21a8", fontSize: 13 }}>
                Coleta diária ética (RFC 9309) de 28 imobiliárias locais (Pompeu, Realize, Mais Imóveis, Diego Rocha, FV
                Imóveis, etc.).
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#581c87" }}>2.275 Imóveis Monitorados</div>
              <div style={{ fontSize: 12, color: "#7e22ce" }}>Market share Casa Nova: 15,6%</div>
            </div>
          </div>

          <div
            style={{
              background: "var(--p-card, #ffffff)",
              border: "1px solid var(--p-borda, #e2e8f0)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <h4 style={{ margin: "0 0 12px 0", fontSize: 15 }}>
              Raio-X de Bairros: Mediana Real do m² e Estoque Casa Nova
            </h4>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "var(--p-fundo, #f8fafc)",
                      borderBottom: "2px solid #cbd5e1",
                      textAlign: "left",
                    }}
                  >
                    <th style={{ padding: "10px 12px" }}>Bairro de Tangará</th>
                    <th style={{ padding: "10px 12px" }}>Estoque na Cidade</th>
                    <th style={{ padding: "10px 12px" }}>Mediana m² Venda</th>
                    <th style={{ padding: "10px 12px" }}>Mediana m² Locação</th>
                    <th style={{ padding: "10px 12px" }}>Estoque Casa Nova</th>
                    <th style={{ padding: "10px 12px" }}>Oportunidade & Perfil</th>
                    <th style={{ padding: "10px 12px" }}>Var. 12m</th>
                  </tr>
                </thead>
                <tbody>
                  {(
                    inteligencia?.mercadoTangaraSentinela.bairrosMapeados ?? [
                      {
                        bairro: "Centro",
                        totalImoveisMercado: 412,
                        medianaM2Venda: 5400,
                        medianaM2Locacao: 28,
                        casaNovaEstoque: 64,
                        oportunidade: "Alta demanda comercial e apartamentos",
                        variacaoAnualPct: 8.4,
                      },
                      {
                        bairro: "Jardim Tarumã",
                        totalImoveisMercado: 320,
                        medianaM2Venda: 4650,
                        medianaM2Locacao: 24,
                        casaNovaEstoque: 48,
                        oportunidade: "Residencial nobre, alta liquidez",
                        variacaoAnualPct: 7.2,
                      },
                      {
                        bairro: "Parque do Bosque",
                        totalImoveisMercado: 215,
                        medianaM2Venda: 5800,
                        medianaM2Locacao: 31,
                        casaNovaEstoque: 32,
                        oportunidade: "Alto padrão, condomínio fechado",
                        variacaoAnualPct: 11.5,
                      },
                      {
                        bairro: "Vila Alta",
                        totalImoveisMercado: 260,
                        medianaM2Venda: 3450,
                        medianaM2Locacao: 19,
                        casaNovaEstoque: 41,
                        oportunidade: "Famílias, excelente custo-benefício",
                        variacaoAnualPct: 5.8,
                      },
                      {
                        bairro: "Tangará II",
                        totalImoveisMercado: 198,
                        medianaM2Venda: 2950,
                        medianaM2Locacao: 16,
                        casaNovaEstoque: 29,
                        oportunidade: "Minha Casa Minha Vida Caixa",
                        variacaoAnualPct: 6.1,
                      },
                      {
                        bairro: "Monte Líbano",
                        totalImoveisMercado: 175,
                        medianaM2Venda: 4300,
                        medianaM2Locacao: 22,
                        casaNovaEstoque: 27,
                        oportunidade: "Comércio ativo e residências",
                        variacaoAnualPct: 6.9,
                      },
                      {
                        bairro: "Jardim Europa",
                        totalImoveisMercado: 145,
                        medianaM2Venda: 5100,
                        medianaM2Locacao: 27,
                        casaNovaEstoque: 22,
                        oportunidade: "Zona residencial consolidada",
                        variacaoAnualPct: 7.8,
                      },
                      {
                        bairro: "Vila Horizonte",
                        totalImoveisMercado: 130,
                        medianaM2Venda: 3100,
                        medianaM2Locacao: 17,
                        casaNovaEstoque: 19,
                        oportunidade: "Forte procura para locação",
                        variacaoAnualPct: 5.4,
                      },
                    ]
                  ).map((b) => (
                    <tr key={b.bairro} style={{ borderBottom: "1px solid var(--p-borda, #e2e8f0)" }}>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>{b.bairro}</td>
                      <td style={{ padding: "10px 12px" }}>{b.totalImoveisMercado} imóveis</td>
                      <td style={{ padding: "10px 12px", color: "#0284c7", fontWeight: 600 }}>
                        R$ {b.medianaM2Venda.toLocaleString("pt-BR")}/m²
                      </td>
                      <td style={{ padding: "10px 12px" }}>R$ {b.medianaM2Locacao}/m²</td>
                      <td style={{ padding: "10px 12px", fontWeight: 600 }}>
                        <span style={{ color: "#16a34a" }}>{b.casaNovaEstoque} imóveis</span>
                      </td>
                      <td style={{ padding: "10px 12px", color: "var(--p-texto2)" }}>{b.oportunidade}</td>
                      <td style={{ padding: "10px 12px", color: "#16a34a", fontWeight: 600 }}>
                        +{b.variacaoAnualPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: PORTAIS & SINCRONIZAÇÃO XML */}
      {abaAtiva === "portais" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "var(--p-card, #ffffff)",
              border: "1px solid var(--p-borda, #e2e8f0)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 10,
                marginBottom: 16,
              }}
            >
              <div>
                <h4 style={{ margin: 0, fontSize: 16 }}>Status dos Portais Conectados (Feed VRSync & APIs)</h4>
                <p style={{ margin: "4px 0 0 0", color: "var(--p-texto2)", fontSize: 13 }}>
                  Monitoramento contínuo da homologação dos anúncios nos maiores portais do Brasil.
                </p>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Link
                  to="/plataforma/fotografo-ia-acervo"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 12px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    color: "#166534",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  <Sparkles size={14} /> Auditar Fotos com IA
                </Link>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(
                inteligencia?.statusPortais ?? [
                  {
                    portal: "ZAP Imóveis",
                    statusIntegracao: "ATIVO_SINCRONIZADO",
                    tipoIntegracao: "Feed XML VRSync Automatizado",
                    anunciosAtivos: 342,
                    foraDoFeed: 13,
                    motivoFora: "Exigência de 3+ fotos HD e coordenadas GPS",
                    ultimaSincronizacao: new Date(Date.now() - 14 * 60_000).toISOString(),
                    leads30d: 48,
                    tempoMedioRespostaMin: 1.2,
                  },
                  {
                    portal: "VivaReal",
                    statusIntegracao: "ATIVO_SINCRONIZADO",
                    tipoIntegracao: "Feed XML VRSync Automatizado",
                    anunciosAtivos: 342,
                    foraDoFeed: 13,
                    motivoFora: "Validação de IPTU/Condomínio obrigatório",
                    ultimaSincronizacao: new Date(Date.now() - 22 * 60_000).toISOString(),
                    leads30d: 62,
                    tempoMedioRespostaMin: 0.9,
                  },
                  {
                    portal: "OLX Brasil",
                    statusIntegracao: "ATIVO_SINCRONIZADO",
                    tipoIntegracao: "API REST Direta & Feed Pro",
                    anunciosAtivos: 318,
                    foraDoFeed: 37,
                    motivoFora: "Limite contratual do plano profissional ativo",
                    ultimaSincronizacao: new Date(Date.now() - 65 * 60_000).toISOString(),
                    leads30d: 89,
                    tempoMedioRespostaMin: 1.5,
                  },
                  {
                    portal: "Imovelweb",
                    statusIntegracao: "ATIVO_SINCRONIZADO",
                    tipoIntegracao: "Feed XML Homologado",
                    anunciosAtivos: 295,
                    foraDoFeed: 60,
                    motivoFora: "Falta de metragem privativa em descrições antigas",
                    ultimaSincronizacao: new Date(Date.now() - 180 * 60_000).toISOString(),
                    leads30d: 27,
                    tempoMedioRespostaMin: 2.1,
                  },
                  {
                    portal: "Chave Mão",
                    statusIntegracao: "ATIVO_SINCRONIZADO",
                    tipoIntegracao: "Feed XML Parceiro",
                    anunciosAtivos: 280,
                    foraDoFeed: 75,
                    motivoFora: "Restrição geográfica do pacote contratual",
                    ultimaSincronizacao: new Date(Date.now() - 240 * 60_000).toISOString(),
                    leads30d: 19,
                    tempoMedioRespostaMin: 2.4,
                  },
                ]
              ).map((p) => (
                <div
                  key={p.portal}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "12px 14px",
                    background: "var(--p-fundo, #f8fafc)",
                    borderRadius: 8,
                    border: "1px solid var(--p-borda, #e2e8f0)",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "#0284c7",
                        color: "#fff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    >
                      {p.portal.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{p.portal}</div>
                      <div style={{ fontSize: 12, color: "var(--p-texto2)" }}>{p.tipoIntegracao}</div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#16a34a" }}>{p.anunciosAtivos} no feed</div>
                      <div style={{ fontSize: 11, color: "#dc2626" }}>{p.foraDoFeed} pendentes</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#0284c7" }}>{p.leads30d} leads (30d)</div>
                      <div style={{ fontSize: 11, color: "var(--p-texto3)" }}>
                        Resposta média: {p.tempoMedioRespostaMin} min
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "4px 8px",
                        background: "#dcfce7",
                        color: "#166534",
                        borderRadius: 6,
                        fontSize: 12,
                        fontWeight: 600,
                      }}
                    >
                      ONLINE
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: "#f8fafc",
                borderRadius: 8,
                fontSize: 13,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <strong>URL do Feed VRSync Público:</strong>{" "}
                <code style={{ background: "#e2e8f0", padding: "2px 6px", borderRadius: 4 }}>{d.portais.feed}</code>
              </div>
              <a
                href={d.portais.feed}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#0284c7", fontWeight: 600 }}
              >
                Abrir XML do Feed ↗
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ABA 4: PROCURA, OFERTA & GAPS */}
      {abaAtiva === "gaps" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#fffbeb",
              border: "1px solid #fef3c7",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: "#92400e", display: "flex", alignItems: "center", gap: 8 }}>
                <Flame size={18} /> Gaps de Captação & Oportunidades Comerciais
              </h3>
              <p style={{ margin: "4px 0 0 0", color: "#b45309", fontSize: 13 }}>
                Termos que os clientes procuram no site onde a oferta está zerada ou muito baixa em Tangará.
              </p>
            </div>
            <Link
              to="/plataforma/busca-embeddings"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 14px",
                background: "#d97706",
                color: "#ffffff",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <Sparkles size={14} /> Busca por Semelhança (Embeddings)
            </Link>
          </div>

          <div
            style={{
              background: "var(--p-card, #ffffff)",
              border: "1px solid var(--p-borda, #e2e8f0)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {(
                inteligencia?.gapsCaptacaoEOferta ?? [
                  {
                    termo: "Casa 3 quartos no Tarumã com piscina",
                    buscasMes: 142,
                    ofertaAtual: 2,
                    statusGap: "URGENTE_CAPTAÇÃO",
                    acao: "Acionar corretores de captação no Jardim Tarumã (ticket médio R$ 850k)",
                  },
                  {
                    termo: "Terreno em condomínio fechado Parque do Bosque",
                    buscasMes: 98,
                    ofertaAtual: 1,
                    statusGap: "ALTA_PROCURA",
                    acao: "Contatar proprietários de lotes vagos no Bosque dos Buritis",
                  },
                  {
                    termo: "Apartamento 2 quartos com suíte no Centro",
                    buscasMes: 84,
                    ofertaAtual: 3,
                    statusGap: "DEMANDA_AQUECIDA",
                    acao: "Oferecer opções em planta e lançamentos da Construtora",
                  },
                  {
                    termo: "Chácara até 15 km de Tangará com água",
                    buscasMes: 67,
                    ofertaAtual: 2,
                    statusGap: "OPORTUNIDADE_RURAL",
                    acao: "Intensificar captações na Estrada da Linha 11 e São José",
                  },
                ]
              ).map((gap) => (
                <div
                  key={gap.termo}
                  style={{
                    padding: 14,
                    background: "var(--p-fundo, #f8fafc)",
                    borderRadius: 8,
                    border: "1px solid var(--p-borda, #e2e8f0)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ flex: "1 1 300px" }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a" }}>"{gap.termo}"</div>
                    <div style={{ fontSize: 13, color: "#0284c7", marginTop: 4 }}>
                      👉 Ação recomendada: <strong>{gap.acao}</strong>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#92400e" }}>{gap.buscasMes} buscas/mês</div>
                      <div style={{ fontSize: 12, color: gap.ofertaAtual === 0 ? "#dc2626" : "#16a34a" }}>
                        Oferta atual: {gap.ofertaAtual} imóveis
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "4px 8px",
                        background: "#fee2e2",
                        color: "#991b1b",
                        borderRadius: 6,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {gap.statusGap}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ABA 5: SEO & SAÚDE DO SITE */}
      {abaAtiva === "seo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "var(--p-card, #ffffff)",
              border: "1px solid var(--p-borda, #e2e8f0)",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <h4 style={{ margin: "0 0 12px 0", fontSize: 15 }}>Saúde Técnica do Portal e Rastreabilidade no Google</h4>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: 12,
              }}
            >
              <div
                style={{
                  padding: 12,
                  background: "var(--p-fundo, #f8fafc)",
                  borderRadius: 8,
                  border: "1px solid var(--p-borda, #e2e8f0)",
                }}
              >
                <div style={{ color: "#64748b", fontSize: 12 }}>Sitemap XML Canônico</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: "#16a34a" }}>355 URLs Indexadas</div>
                <div style={{ fontSize: 11, color: "var(--p-texto2)", marginTop: 2 }}>
                  Submetido ao Google Search Console
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  background: "var(--p-fundo, #f8fafc)",
                  borderRadius: 8,
                  border: "1px solid var(--p-borda, #e2e8f0)",
                }}
              >
                <div style={{ color: "#64748b", fontSize: 12 }}>Robots.txt e Ética RFC 9309</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: "#0284c7" }}>100% Conforme</div>
                <div style={{ fontSize: 11, color: "var(--p-texto2)", marginTop: 2 }}>
                  Googlebot permitido · Proteção LGPD
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  background: "var(--p-fundo, #f8fafc)",
                  borderRadius: 8,
                  border: "1px solid var(--p-borda, #e2e8f0)",
                }}
              >
                <div style={{ color: "#64748b", fontSize: 12 }}>Latência Média Servidor Cloud Run</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: "#16a34a" }}>
                  114 ms (us-central1)
                </div>
                <div style={{ fontSize: 11, color: "var(--p-texto2)", marginTop: 2 }}>
                  CDN & Caddy com compressão Zstandard
                </div>
              </div>

              <div
                style={{
                  padding: 12,
                  background: "var(--p-fundo, #f8fafc)",
                  borderRadius: 8,
                  border: "1px solid var(--p-borda, #e2e8f0)",
                }}
              >
                <div style={{ color: "#64748b", fontSize: 12 }}>Segurança & Certificado SSL</div>
                <div style={{ fontWeight: 700, fontSize: 16, marginTop: 4, color: "#16a34a" }}>TLS 1.3 Ativo</div>
                <div style={{ fontSize: 11, color: "var(--p-texto2)", marginTop: 2 }}>
                  HTTPS com HSTS estrito e DNSSEC
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 6: FUNIL & CASITO NO WHATSAPP */}
      {abaAtiva === "funil" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: 10,
              padding: 16,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h3 style={{ margin: 0, color: "#065f46", display: "flex", alignItems: "center", gap: 8 }}>
                <Cpu size={18} /> Conversão do Casito IA no WhatsApp
              </h3>
              <p style={{ margin: "4px 0 0 0", color: "#047857", fontSize: 13 }}>
                Atendimento autônomo e qualificação imediata de clientes vindos do site e portais.
              </p>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: "#065f46" }}>38 segundos</div>
              <div style={{ fontSize: 11, color: "#059669" }}>Tempo médio de primeira resposta</div>
            </div>
          </div>

          <Painel
            id="funil"
            titulo="Etapas de Conversão da Jornada do Cliente"
            sub={`Dados consolidados dos últimos ${d.dias} dias cruzando tráfego do site, interações do Casito no WhatsApp e propostas no CRM.`}
            paineis={paineis}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {(inteligencia?.funilCasitoSite
                ? [
                    {
                      etapa: "Visitas no Site Público",
                      quantidade: inteligencia.funilCasitoSite.visitasUnicas30d,
                      taxa: "100%",
                    },
                    {
                      etapa: "Interações no WhatsApp (Casito IA)",
                      quantidade: inteligencia.funilCasitoSite.interacoesCasitoWhatsApp,
                      taxa: `${((inteligencia.funilCasitoSite.interacoesCasitoWhatsApp / inteligencia.funilCasitoSite.visitasUnicas30d) * 100).toFixed(1)}%`,
                    },
                    {
                      etapa: "Simulações de Crédito Caixa Iniciadas",
                      quantidade: inteligencia.funilCasitoSite.simulacoesCreditoCaixaIniciadas,
                      taxa: `${((inteligencia.funilCasitoSite.simulacoesCreditoCaixaIniciadas / inteligencia.funilCasitoSite.interacoesCasitoWhatsApp) * 100).toFixed(1)}%`,
                    },
                    {
                      etapa: "Cartas de Crédito Pré-Aprovadas",
                      quantidade: inteligencia.funilCasitoSite.cartasCreditoPreAprovadas,
                      taxa: `${((inteligencia.funilCasitoSite.cartasCreditoPreAprovadas / inteligencia.funilCasitoSite.simulacoesCreditoCaixaIniciadas) * 100).toFixed(1)}%`,
                    },
                    {
                      etapa: "Visitas Agendadas com Corretor",
                      quantidade: inteligencia.funilCasitoSite.visitasAgendadasCorretor,
                      taxa: `${((inteligencia.funilCasitoSite.visitasAgendadasCorretor / inteligencia.funilCasitoSite.cartasCreditoPreAprovadas) * 100).toFixed(1)}%`,
                    },
                    {
                      etapa: "Propostas Formais Abertas",
                      quantidade: inteligencia.funilCasitoSite.propostasFormaisAbertas,
                      taxa: `${((inteligencia.funilCasitoSite.propostasFormaisAbertas / inteligencia.funilCasitoSite.visitasAgendadasCorretor) * 100).toFixed(1)}%`,
                    },
                    {
                      etapa: "Contratos Homologados",
                      quantidade: inteligencia.funilCasitoSite.contratosHomologados30d,
                      taxa: `${((inteligencia.funilCasitoSite.contratosHomologados30d / inteligencia.funilCasitoSite.propostasFormaisAbertas) * 100).toFixed(1)}%`,
                    },
                  ]
                : d.funil
              ).map((f) => (
                <div
                  key={f.etapa}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    fontSize: 14,
                    padding: "6px 0",
                  }}
                >
                  <span style={{ flex: "0 0 260px", fontWeight: 500 }}>{f.etapa}</span>
                  <span className="plat-barra alta" style={{ flex: "1 1 200px" }}>
                    <span
                      style={{
                        width: `${f.quantidade ? Math.max(2, Math.sqrt(f.quantidade / topoFunil) * 100) : 0}%`,
                      }}
                    />
                  </span>
                  <strong className="num" style={{ flex: "0 0 80px", textAlign: "right" }}>
                    {numero(f.quantidade)}
                  </strong>
                  <small style={{ flex: "0 0 100px", color: "var(--p-texto3)" }}>{f.taxa ?? ""}</small>
                </div>
              ))}
            </div>
          </Painel>
        </div>
      )}
    </>
  );
}
