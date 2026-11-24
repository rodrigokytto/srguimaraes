import { AlertTriangle, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { api, guardarTokenPainel, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { useRaizGestao } from "./gestao/rotas";

const NOMES_PEDIDO: Record<string, string> = {
  visita: "Visitas",
  proposta: "Propostas",
  interesse: "Dúvidas",
  encomenda: "Encomendas",
  anunciar: "Quer anunciar",
  contato: "Contato",
  simulacao: "Financiamento",
};

export function Resumo() {
  const raiz = useRaizGestao();
  const r = useCarregar(() => api.imobiliaria.admin.resumo.query({ site: SITE }), []);
  if (r.erro) return <ErroPainel mensagem={r.erro} />;
  if (!r.dados) return <span className="girando" aria-busy="true" />;
  const d = r.dados;
  return (
    <div className="painel-pagina">
      <h1>Resumo</h1>
      <div className="numeros">
        <Link to={`${raiz}/pedidos?status=novo`} className={`numero ${d.pedidosNovos ? "numero-alerta" : ""}`}>
          <strong>{d.pedidosNovos}</strong>
          <span>pedidos esperando resposta</span>
        </Link>
        <div className="numero">
          <strong>{d.pedidos30Dias}</strong>
          <span>pedidos nos últimos 30 dias</span>
        </div>
        <Link to={`${raiz}/imoveis?status=publicado`} className="numero">
          <strong>{d.imoveisPorStatus.publicado ?? 0}</strong>
          <span>imóveis no site</span>
        </Link>
        <Link to={`${raiz}/imoveis?status=rascunho`} className="numero">
          <strong>{d.imoveisPorStatus.rascunho ?? 0}</strong>
          <span>rascunhos</span>
        </Link>
      </div>

      {Object.keys(d.pedidosPorTipo).length > 0 && (
        <section className="painel-bloco">
          <h2>Pedidos por tipo (30 dias)</h2>
          <ul className="barras">
            {Object.entries(d.pedidosPorTipo)
              .sort((a, b) => b[1] - a[1])
              .map(([t, n]) => (
                <li key={t}>
                  <span>{NOMES_PEDIDO[t] ?? t}</span>
                  <span
                    className="barra"
                    style={{ ["--p" as string]: `${(n / Math.max(...Object.values(d.pedidosPorTipo))) * 100}%` }}
                  />
                  <strong>{n}</strong>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className="painel-colunas">
        <section className="painel-bloco">
          <h2>Para publicar</h2>
          {d.pendentesPublicacao.length === 0 && <p className="nota">Nenhum rascunho parado.</p>}
          <ul className="lista-painel">
            {d.pendentesPublicacao.map((p) => (
              <li key={p.id}>
                <Link to={`${raiz}/imoveis/${p.id}`}>
                  {p.codigo} · {p.titulo}
                </Link>
                {p.erros.length ? (
                  <small className="erro-texto">
                    <AlertTriangle aria-hidden="true" /> {p.erros.join(" ")}
                  </small>
                ) : (
                  <small>Pronto para publicar</small>
                )}
              </li>
            ))}
          </ul>
        </section>
        <section className="painel-bloco">
          <h2>Mais vistos</h2>
          <ul className="lista-painel">
            {d.maisVistos.map((m) => (
              <li key={m.id}>
                <Link to={`${raiz}/imoveis/${m.id}`}>
                  {m.codigo} · {m.titulo}
                </Link>
                <small>
                  <Eye aria-hidden="true" /> {m.visualizacoes} visitas no site · {m.pedidos} pedidos
                </small>
              </li>
            ))}
          </ul>
          {d.precisamAtencao.length > 0 && (
            <>
              <h3>Muita visita e nenhum pedido</h3>
              <p className="nota">Costuma ser preço, fotos ou descrição. Vale revisar o anúncio.</p>
              <ul className="lista-painel">
                {d.precisamAtencao.map((m) => (
                  <li key={m.id}>
                    <Link to={`${raiz}/imoveis/${m.id}`}>
                      {m.codigo} · {m.titulo}
                    </Link>
                    <small>{m.visualizacoes} visitas</small>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export function ErroPainel({ mensagem, aoTentar }: { mensagem: string; aoTentar?: () => void }) {
  const ehSessaoExpirada =
    /sess[aã]o\s*(expirou|encerrada|inv[aá]lida)|entre\s*de\s*novo|token\s*inv[aá]lido|n[aã]o\s*autenticado/i.test(
      mensagem,
    ) || /^UNAUTHORIZED$/i.test(mensagem.trim());
  const ehPermissao = /permiss[aã]o|acesso\s*negado|n[aã]o\s*autorizado|FORBIDDEN/i.test(mensagem);
  const ehTenant = /tenant/i.test(mensagem) && !ehSessaoExpirada;

  let textoExibicao = mensagem;
  if (ehSessaoExpirada) {
    textoExibicao = "Sua sessão expirou. Entre de novo.";
  } else if (ehPermissao) {
    textoExibicao = `Acesso restrito: seu perfil de usuário não possui permissão para esta ação (${mensagem}).`;
  } else if (ehTenant) {
    textoExibicao = "Tenant ou unidade não localizada. Tente novamente.";
  }

  return (
    <div className="painel-pagina vazio">
      <p>{textoExibicao}</p>
      {ehSessaoExpirada ? (
        <button
          type="button"
          className="botao"
          onClick={() => {
            guardarTokenPainel(null);
            window.location.reload();
          }}
        >
          Entrar de novo
        </button>
      ) : (
        aoTentar && (
          <button type="button" className="botao" onClick={aoTentar}>
            Tentar novamente
          </button>
        )
      )}
    </div>
  );
}
