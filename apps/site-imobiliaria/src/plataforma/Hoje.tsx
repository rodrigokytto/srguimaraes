import {
  ArrowRight,
  Bot,
  Building2,
  Calculator,
  Calendar,
  ChartColumn,
  Globe,
  HardHat,
  Inbox,
  MessageSquare,
  Network,
  Scale,
  Search,
  TrendingUp,
} from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar, useSite } from "../lib/marca";
import { AcoesDoGrupo } from "./AcoesDoGrupo";
import { CartaoUltimosAlertasEquipe } from "./AvisosEquipe";
import { PainelAtalhosExecutivo360 } from "./BarraNavegacaoRapidaModulos360";
import { ConciliacaoAcervo } from "./ConciliacaoAcervo";
import {
  AvisoTeste,
  BotaoTodos,
  Carregando,
  CartaoSugestao,
  Erro,
  milhoes,
  numero,
  Painel,
  type Plataforma,
  quando,
  usePaineis,
} from "./comum";
import { Decisoes } from "./Decisoes";
import { HojePendencias } from "./HojePendencias";
import PrioridadesGrupo from "./PrioridadesGrupo";

export type Processo = Plataforma["hoje"]["processos"][number];

const ICONE_MUDOU = { imovel: Building2, pedido: Inbox, agente: Bot, busca: Search } as const;

export function Hoje() {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.hoje.query({ site: SITE }), []);
  const paineis = usePaineis(
    "hoje",
    ["fila", "processos", "acervo", "mudou"],
    ["fila", "processos", "acervo", "mudou"],
  );
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") r.recarregar();
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [r.recarregar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Os agentes estão olhando o acervo e os pedidos…" />;
  const d = r.dados;
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1>{saudacao}. Isto é o que pede atenção hoje.</h1>
          <p>
            {d.empresa}: pedidos que esperam resposta, sugestões dos agentes para aprovar e o andamento de cada
            processo. Última rodada dos agentes {quando(d.agentes.ultimaRodada)}.
          </p>
        </div>
        <div className="plat-acoes">
          <button type="button" className="plat-botao sec" onClick={r.recarregar}>
            Atualizar dados
          </button>
          <Link className="plat-botao" to="/plataforma/pedidos?novo=1">
            Registrar atendimento
          </Link>
          <Link className="plat-botao sec" to="/plataforma/agentes">
            Revisar agentes
          </Link>
          <BotaoTodos paineis={paineis} />
        </div>
      </header>
      <AvisoTeste />

      {/* PULSO EXECUTIVO DA IMOBILIÁRIA E CONSTRUTORA */}
      <section aria-label="Pulso da imobiliária" className="plat-numeros">
        <Link
          to="/plataforma/pedidos?status=novo"
          className={`plat-numero ${d.pedidos.esperandoMaisDe2h ? "alerta" : ""}`}
        >
          <span>Pedidos esperando resposta</span>
          <strong>{d.pedidos.novos}</strong>
          <small>
            {d.pedidos.esperandoMaisDe2h ? `${d.pedidos.esperandoMaisDe2h} há mais de 2 horas` : "nenhum atrasado"}
          </small>
        </Link>
        <button
          type="button"
          className="plat-numero"
          onClick={() => {
            if (!paineis.aberto("fila")) paineis.alternar("fila");
            document.getElementById("painel-fila")?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          <span>Sugestões para aprovar</span>
          <strong>{d.agentes.pendentes}</strong>
          <small>
            {d.agentes.ligados} de {d.agentes.total} agentes ligados
          </small>
        </button>
        <Link to="/plataforma/imoveis" className="plat-numero">
          <span>Imóveis no site</span>
          <strong>{numero(d.acervo.total)}</strong>
          <small>
            {d.acervo.venda} venda · {d.acervo.aluguel} locação · {d.acervo.bairros} bairros
          </small>
        </Link>
        <Link to="/plataforma/site" className="plat-numero">
          <span>Valor anunciado à venda</span>
          <strong>{milhoes(d.acervo.valorAnunciado)}</strong>
          <small>{d.acervo.abaixoDoBairro} abaixo do m² do bairro</small>
        </Link>
        <div className="plat-numero">
          <span>Pedidos nos últimos 30 dias</span>
          <strong>{d.pedidos.ultimos30Dias}</strong>
          <small>{d.pedidos.ganhos30Dias} negócios fechados</small>
        </div>
        {ehGama && (
          <Link to="/plataforma/consorcios" className="plat-numero">
            <span>Consórcios & Contempladas</span>
            <strong>R$ 1,47 mi</strong>
            <small>10 administradoras homologadas</small>
          </Link>
        )}
      </section>

      {/* DECISÕES PRIORITÁRIAS PARA HOJE */}
      <HojePendencias />

      {/* ÚLTIMOS ALERTAS OPERACIONAIS DA EQUIPE (INFRAESTRUTURA APROVADA WAHA) */}
      <CartaoUltimosAlertasEquipe />

      {/* SUÍTE EXECUTIVA DE MÓDULOS AVANÇADOS 360 */}
      <PainelAtalhosExecutivo360 />

      {/* CENTRO DE COMANDO & MÓDULOS ESTRATÉGICOS */}
      <section
        style={{
          background: "#ffffff",
          border: "1px solid var(--p-borda)",
          borderRadius: "14px",
          padding: "20px",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <span
              style={{
                fontSize: "11px",
                fontWeight: "700",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--p-verde)",
                display: "block",
                marginBottom: "2px",
              }}
            >
              Inteligência de Mercado & Operações · Tangará da Serra
            </span>
            <h2 style={{ margin: 0, fontSize: "18px", color: "var(--p-tinta)" }}>
              Centro de Comando e Módulos Estratégicos
            </h2>
          </div>
          <span style={{ fontSize: "12px", color: "var(--p-texto3)" }}>
            8 módulos corporativos integrados em tempo real
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "14px",
          }}
        >
          {/* Card 1: Consórcios na Gama / Construtora nos demais */}
          {ehGama ? (
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <Calculator size={18} color="#059669" />
                  <strong style={{ fontSize: "14px", color: "#065f46" }}>Consórcios & Cartas Contempladas</strong>
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                  Simulações sem juros, parcelas reduzidas (50%/70%), lances livres/embutidos, FGTS e 10 administradoras
                  homologadas (Caixa, BB, Porto Seguro, Rodobens).
                </p>
              </div>
              <Link
                to="/plataforma/consorcios"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  color: "#059669",
                  textDecoration: "none",
                }}
              >
                Abrir Gestão de Consórcios <ArrowRight size={14} />
              </Link>
            </div>
          ) : (
            <div
              style={{
                background: "#f0f9ff",
                border: "1px solid #FED7AA",
                borderRadius: "10px",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                  <HardHat size={18} color="#0284c7" />
                  <strong style={{ fontSize: "14px", color: "#0369a1" }}>Inteligência da Construtora</strong>
                </div>
                <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                  SINAPI Caixa MT, CUB-MT Sinduscon (6 padrões ABNT), Curva ABC de insumos locais, BDI canônico (22,85%
                  TCU) e viabilidade ROC.
                </p>
              </div>
              <Link
                to="/plataforma/construtora/inteligencia"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: "700",
                  color: "#0284c7",
                  textDecoration: "none",
                }}
              >
                Abrir Inteligência Construtora <ArrowRight size={14} />
              </Link>
            </div>
          )}

          {/* Card 2: Mercado & Concorrência Regional */}
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <TrendingUp size={18} color="#15803d" />
                <strong style={{ fontSize: "14px", color: "#166534" }}>Mercado Regional & Concorrência</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                2.275 imóveis mapeados em 16 concorrentes locais de Tangará da Serra, Matriz de Liquidez/Yield dos 10
                bairros e Sentinela de arbitragem.
              </p>
            </div>
            <Link
              to="/plataforma/mercado-regiao"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#15803d",
                textDecoration: "none",
              }}
            >
              Abrir Mercado da Região <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 3: Minutas & Contratos IA */}
          <div
            style={{
              background: "#faf5ff",
              border: "1px solid #e9d5ff",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <Scale size={18} color="#7e22ce" />
                <strong style={{ fontSize: "14px", color: "#6b21a8" }}>Central de Minutas & Contratos IA</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                Geração em 1 minuto para Imobiliária e Construtora, reajuste por CUB-MT, INCC, IPCA ou IGP-M, garantias
                do Código Civil e hash SHA-256.
              </p>
            </div>
            <Link
              to="/plataforma/contratos-minutas"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#7e22ce",
                textDecoration: "none",
              }}
            >
              Abrir Minutas & Contratos <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 4: Central de Atendimento Meta WhatsApp */}
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <MessageSquare size={18} color="#047857" />
                <strong style={{ fontSize: "14px", color: "#065f46" }}>Atendimento Meta WhatsApp Cloud</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                Canal oficial homologado pela Meta Business API, gestão de conversas omnichannel, disparos automáticos e
                copiloto IA de respostas.
              </p>
            </div>
            <Link
              to="/plataforma/atendimento"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#047857",
                textDecoration: "none",
              }}
            >
              Abrir Central de Atendimento <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 5: Agenda Google Corporativa */}
          <div
            style={{
              background: "#fff7ed",
              border: "1px solid #fed7aa",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <Calendar size={18} color="#c2410c" />
                <strong style={{ fontSize: "14px", color: "#9a3412" }}>Agenda Corporativa Unificada</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                Compromissos da equipe em calendário e lista, visitas do CRM, responsáveis e histórico de alterações.
                Horários de Cuiabá.
              </p>
            </div>
            <Link
              to="/plataforma/agenda"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#c2410c",
                textDecoration: "none",
              }}
            >
              Abrir Agenda Corporativa <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 6: Topologia & Barramento Cross-Business */}
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <Network size={18} color="#1d4ed8" />
                <strong style={{ fontSize: "14px", color: "#1e3a8a" }}>Barramento & Topologia Cross-Business</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#334155", lineHeight: "1.5" }}>
                Integração por eventos internos: Construtora ⇄ Ultra (Logística) ⇄ Nossa Gente (RH de Campo), com cofre
                SHA-256 e latência &lt; 5 ms.
              </p>
            </div>
            <Link
              to="/plataforma/integracoes"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#1d4ed8",
                textDecoration: "none",
              }}
            >
              Abrir Barramento & Topologia <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 7: Operação Imobiliária */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <Building2 size={18} color="#475569" />
                <strong style={{ fontSize: "14px", color: "#1e293b" }}>Operação Imobiliária & Estoque</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569", lineHeight: "1.5" }}>
                Disponibilidade auditada do acervo, controle de exclusividade, funil de captação e conversão de vendas e
                locações.
              </p>
            </div>
            <Link
              to="/plataforma/operacao-imobiliaria"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#334155",
                textDecoration: "none",
              }}
            >
              Abrir Operação Imobiliária <ArrowRight size={14} />
            </Link>
          </div>

          {/* Card 8: Radar de Demanda Territorial */}
          <div
            style={{
              background: "#fdf4ff",
              border: "1px solid #f5d0fe",
              borderRadius: "10px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <ChartColumn size={18} color="#a21caf" />
                <strong style={{ fontSize: "14px", color: "#86198f" }}>Radar de Demanda & Lacunas</strong>
              </div>
              <p style={{ margin: 0, fontSize: "12px", color: "#475569", lineHeight: "1.5" }}>
                Cruzamento de buscas territoriais em Tangará da Serra, encomendas abertas e identificação proativa de
                tipologias em falta.
              </p>
            </div>
            <Link
              to="/plataforma/demanda"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "12px",
                fontWeight: "700",
                color: "#86198f",
                textDecoration: "none",
              }}
            >
              Abrir Radar de Demanda <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <AcoesDoGrupo />
      <details>
        <summary>Fila operacional da imobiliária</summary>
        <Decisoes dados={d.decisoes} />
      </details>
      <PrioridadesGrupo />
      <ConciliacaoAcervo dados={d.acervo.conciliacao} />

      <div className="plat-colunas">
        <div className="plat-pilha">
          <Painel
            id="fila"
            titulo="Para você aprovar"
            sub="Revise os efeitos propostos. A configuração de autonomia de cada agente informa o que pode ser aplicado automaticamente."
            paineis={paineis}
            acoes={
              <Link to="/plataforma/agentes" className="plat-botao sec peq">
                Ver todas
              </Link>
            }
          >
            {d.fila.length ? (
              <div className="plat-fila">
                {d.fila.map((s) => (
                  <CartaoSugestao key={s.id} s={s} aoDecidir={r.recarregar} />
                ))}
              </div>
            ) : (
              <p className="plat-vazio">
                Nenhuma sugestão pendente. Consulte a página de agentes para iniciar uma rodada autorizada.
              </p>
            )}
          </Painel>

          <Painel
            id="processos"
            titulo="Processos em andamento"
            sub="Cada etapa mostra quem faz e quantos pedidos estão parados além do prazo."
            paineis={paineis}
          >
            <Processos processos={d.processos} />
          </Painel>
        </div>

        <div className="plat-pilha">
          <Painel
            id="acervo"
            titulo="O que o site pode vender melhor"
            sub="Anúncios incompletos e buscas sem oferta."
            paineis={paineis}
            acoes={
              <Link to="/plataforma/site" className="plat-botao sec peq">
                <Globe aria-hidden="true" /> Site e portais
              </Link>
            }
          >
            <div className="plat-linhas">
              {d.problemas.map((p) => (
                <div className="plat-linha" key={p.chave}>
                  <span style={{ flex: "1 1 180px" }}>
                    <strong>{p.nome}</strong>
                    <br />
                    <small style={{ color: "var(--p-texto3)" }}>{p.agente}</small>
                  </span>
                  <strong className="num" style={{ fontSize: 20 }}>
                    {p.quantidade}
                  </strong>
                </div>
              ))}
              {d.faltaOferta.map((f) => (
                <div className="plat-linha" key={f.frase}>
                  <span style={{ flex: "1 1 180px" }}>
                    Procuram “{f.frase}”
                    <br />
                    <small style={{ color: "var(--p-alerta)" }}>
                      {f.oferta === 0 ? "nenhum imóvel atende" : `só ${f.oferta} atendem`}
                    </small>
                  </span>
                  <span className="plat-etiqueta aviso">{f.buscas}× buscado</span>
                </div>
              ))}
            </div>
          </Painel>

          <Painel id="mudou" titulo="O que mudou nas últimas 24 horas" paineis={paineis}>
            {d.mudou.length ? (
              <ul className="plat-linhas" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {d.mudou.map((m) => {
                  const Icone = ICONE_MUDOU[m.tipo];
                  return (
                    <li className="plat-linha" key={`${m.tipo}-${String(m.quando)}-${m.texto}`}>
                      <Icone aria-hidden="true" style={{ width: 16, height: 16, color: "var(--p-verde)" }} />
                      <span style={{ flex: 1, minWidth: 0 }}>{m.texto}</span>
                      <small style={{ color: "var(--p-texto3)" }}>{quando(m.quando)}</small>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="plat-vazio">Nada mudou desde ontem.</p>
            )}
          </Painel>
        </div>
      </div>
    </>
  );
}

export function Processos({ processos }: { processos: Processo[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="plat-legenda">
        <span>
          <i style={{ background: "#17201B" }} />
          Agente
        </span>
        <span>
          <i style={{ background: "#fff", border: "2px solid #E0531A" }} />
          Pessoa da equipe
        </span>
        <span>
          <i style={{ background: "#E6E9E3" }} />
          Sistema
        </span>
        <span>
          <i style={{ boxShadow: "0 0 0 3px #e98a5c" }} />
          Gargalo
        </span>
      </div>
      {processos.map((p) => (
        <div key={p.chave} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <strong>{p.nome}</strong>
            <small style={{ color: "var(--p-texto3)" }}>{p.resumo}</small>
          </div>
          <ol className="plat-etapas">
            {p.etapas.map((e) => (
              <li key={e.chave} className={`plat-etapa ${e.quem} ${p.gargalo === e.chave ? "gargalo" : ""}`}>
                <span className="quem">{e.responsavel}</span>
                <span className="nome">{e.nome}</span>
                <span className="qtd">{e.quantidade}</span>
                {e.atrasados > 0 ? (
                  <span className="atraso">{e.atrasados} além do prazo</span>
                ) : (
                  <span className="prazo">{e.prazo}</span>
                )}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
