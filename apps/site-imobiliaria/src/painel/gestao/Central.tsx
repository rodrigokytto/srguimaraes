import { ArrowRight, CalendarDays, CheckCircle2, Clock3, Inbox, Plus, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { api, SITE } from "../../lib/api";
import { dataCurta, haQuanto } from "../../lib/formato";
import { useCarregar, useSite } from "../../lib/marca";
import { ErroPainel } from "../Resumo";
import { hojeLocal, PERIODOS, visitaAtiva } from "./operacao";

export default function Central() {
  const site = useSite();
  const r = useCarregar(async () => {
    const [resumo, pedidos] = await Promise.all([api.imobiliaria.admin.resumo.query({ site: SITE }), api.imobiliaria.admin.pedidos.listar.query({ site: SITE })]);
    return { resumo, pedidos };
  }, []);
  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  if (!r.dados) return <div className="gestao-vazio" role="status" aria-busy="true">Preparando sua central de trabalho…</div>;
  const { resumo, pedidos } = r.dados;
  const hoje = hojeLocal();
  const novos = pedidos.filter((p) => p.status === "novo").sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime());
  const visitas = pedidos.filter((p) => visitaAtiva(p) && p.visita!.data >= hoje).sort((a, b) => a.visita!.data.localeCompare(b.visita!.data));
  const visitasHoje = visitas.filter((p) => p.visita!.data === hoje);
  const fechados = pedidos.filter((p) => p.status === "ganho").length;
  return <div className="painel-pagina gestao-pagina">
    <header className="gestao-titulo"><div><span className="gestao-sobretitulo">{new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "full" }).format(new Date())}</span><h1>O que vamos resolver hoje?</h1><p>Atendimentos, visitas e anúncios da {site.marca.nome} em um só lugar.</p></div><button className="botao botao-contorno" disabled={r.carregando} onClick={r.recarregar}><RefreshCw size={16} aria-hidden="true" />{r.carregando ? "Atualizando…" : "Atualizar"}</button></header>
    <section className="gestao-hero"><div><span className="gestao-sobretitulo">Sua próxima ação</span><h2>{novos.length ? `${novos.length} ${novos.length === 1 ? "cliente espera" : "clientes esperam"} uma resposta` : "A fila de novos pedidos está em dia"}</h2><p>{novos.length ? "Comece pelos pedidos mais antigos e avance cada atendimento pelo funil." : "Confira as próximas visitas e mantenha os anúncios atualizados."}</p><Link className="botao" to={novos.length ? "/painel/pedidos?status=novo" : "/painel/agenda"}>{novos.length ? "Atender pedidos" : "Abrir agenda"}<ArrowRight size={16} aria-hidden="true" /></Link></div><Inbox size={70} strokeWidth={1} aria-hidden="true" /></section>
    <section className="gestao-metricas" aria-label="Situação da operação">{[
      { valor: novos.length, texto: "Aguardando resposta", caminho: "/painel/pedidos?status=novo", icone: Inbox },
      { valor: visitasHoje.length, texto: "Visitas solicitadas para hoje", caminho: "/painel/agenda?periodo=hoje", icone: CalendarDays },
      { valor: resumo.imoveisPorStatus.publicado ?? 0, texto: "Imóveis publicados", caminho: "/painel/imoveis?status=publicado", icone: Clock3 },
      { valor: fechados, texto: "Pedidos marcados como fechados", caminho: "/painel/pedidos?status=ganho", icone: CheckCircle2 },
    ].map((m) => <Link to={m.caminho} key={m.texto}><m.icone size={20} aria-hidden="true" /><strong>{m.valor}</strong><span>{m.texto}</span></Link>)}</section>
    <div className="gestao-dupla"><section className="painel-bloco"><header className="gestao-bloco-topo"><h2>Primeiros da fila</h2><Link to="/painel/funil">Ver funil <ArrowRight size={14} aria-hidden="true" /></Link></header>{novos.length ? <ul className="lista-painel">{novos.slice(0, 5).map((p) => <li key={p.id}><Link to={`/painel/pedidos?id=${p.id}`}><strong>{p.nome}</strong> · {p.imovelCodigo || p.protocolo}</Link><small>{haQuanto(p.criadoEm)} · {p.origem}</small></li>)}</ul> : <p className="gestao-coluna-vazia">Nenhum pedido aguardando primeiro atendimento.</p>}</section>
    <section className="painel-bloco"><header className="gestao-bloco-topo"><h2>Próximas visitas</h2><Link to="/painel/agenda">Ver agenda <ArrowRight size={14} aria-hidden="true" /></Link></header>{visitas.length ? <ul className="lista-painel">{visitas.slice(0, 5).map((p) => <li key={p.id}><Link to={`/painel/pedidos?id=${p.id}`}><strong>{p.nome}</strong> · {p.imovelCodigo || "Imóvel a definir"}</Link><small>{dataCurta(`${p.visita!.data}T12:00:00`)} · {PERIODOS[p.visita!.periodo]} · {p.status === "visita_agendada" ? "Agendada" : "Confirmar com cliente"}</small></li>)}</ul> : <p className="gestao-coluna-vazia">As próximas solicitações de visita aparecerão aqui.</p>}</section></div>
    <section className="painel-bloco"><header className="gestao-bloco-topo"><div><h2>Acervo pronto para vender</h2><p className="nota">Revise os rascunhos antes de publicar no site.</p></div><Link className="botao botao-contorno" to="/painel/imoveis/novo"><Plus size={16} aria-hidden="true" /> Novo imóvel</Link></header>{resumo.pendentesPublicacao.length ? <ul className="lista-painel">{resumo.pendentesPublicacao.slice(0, 4).map((i) => <li key={i.id}><Link to={`/painel/imoveis/${i.id}`}>{i.codigo} · {i.titulo}</Link><small>{i.erros.length ? i.erros.join(" ") : "Pronto para publicar"}</small></li>)}</ul> : <p className="gestao-coluna-vazia">Nenhum rascunho pendente.</p>}</section>
    <p className="nota">Indicadores calculados sobre os pedidos e imóveis disponíveis nesta instalação. A central ainda não consolida ótica e construtora.</p>
  </div>;
}
