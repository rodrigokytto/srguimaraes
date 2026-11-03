import { Bot, Building2, Globe, Inbox, Search } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AcoesDoGrupo } from "./AcoesDoGrupo";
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
      <HojePendencias />
      <section className="grupo-cartao">
        <h2>Estoque, captação e resultado</h2>
        <p>
          Confira a disponibilidade registrada, investigue lacunas da procura e acompanhe ações e conversão pela mesma
          base.
        </p>
        <Link className="plat-botao" to="/plataforma/operacao-imobiliaria">
          Abrir operação imobiliária
        </Link>
      </section>
      <section className="grupo-cartao">
        <h2>Oportunidades comerciais</h2>
        <p>Qualifique sinais, acompanhe propostas e registre resultados da imobiliária e da construtora.</p>
        <Link className="plat-botao" to="/plataforma/negocios">
          Abrir central de negócios
        </Link>
      </section>
      <section className="grupo-cartao">
        <h2>Antecipar procura e lacunas de oferta</h2>
        <p>
          Cruze buscas estruturadas, encomendas abertas e imóveis compatíveis com o contexto territorial, com evidências
          e limites por fonte.
        </p>
        <Link className="plat-botao sec" to="/plataforma/demanda">
          Abrir radar de demanda e grafo
        </Link>
      </section>

      <AcoesDoGrupo />
      <details>
        <summary>Fila operacional da imobiliária</summary>
        <Decisoes dados={d.decisoes} />
      </details>
      <PrioridadesGrupo />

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
      </section>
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
          <i style={{ background: "#fff", border: "2px solid #0E6B57" }} />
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
