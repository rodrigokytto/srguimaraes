import { AlertCircle, AlertTriangle, Eye, LogIn, RefreshCw, ShieldAlert } from "lucide-react";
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
    textoExibicao = "Sua sessão expirou por segurança. Reconecte-se com seu usuário e senha.";
  } else if (ehPermissao) {
    textoExibicao = `Acesso restrito: seu perfil de usuário não possui permissão para esta ação (${mensagem}).`;
  } else if (ehTenant) {
    textoExibicao = "Tenant ou unidade não localizada. Tente novamente.";
  }

  if (ehSessaoExpirada) {
    return (
      <div
        className="painel-pagina vazio"
        style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}
      >
        <div
          style={{
            maxWidth: "460px",
            width: "100%",
            background: "#ffffff",
            borderRadius: "18px",
            border: "1px solid rgba(198, 161, 91, 0.32)",
            boxShadow: "0 14px 38px rgba(18, 18, 18, 0.08)",
            padding: "36px 30px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "58px",
              height: "58px",
              borderRadius: "50%",
              background: "rgba(198, 161, 91, 0.12)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#C6A15B",
              marginBottom: "2px",
            }}
          >
            <ShieldAlert size={30} />
          </div>

          <span
            style={{
              fontSize: "11px",
              fontWeight: 800,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#C6A15B",
              background: "rgba(198, 161, 91, 0.1)",
              padding: "4px 12px",
              borderRadius: "20px",
              border: "1px solid rgba(198, 161, 91, 0.25)",
            }}
          >
            Segurança do Painel
          </span>

          <h2
            style={{
              fontSize: "20px",
              fontWeight: 700,
              color: "#121212",
              margin: "2px 0 0",
              letterSpacing: "-0.02em",
            }}
          >
            Sessão encerrada por segurança
          </h2>

          <p
            style={{
              fontSize: "14px",
              color: "#525252",
              lineHeight: "1.55",
              margin: 0,
            }}
          >
            Sua autenticação de operador expirou para assegurar a confidencialidade e a integridade das operações
            imobiliárias. Clique abaixo para reconectar com seu usuário e senha.
          </p>

          <button
            type="button"
            onClick={() => {
              guardarTokenPainel(null);
              window.location.reload();
            }}
            style={{
              marginTop: "8px",
              width: "100%",
              padding: "13px 20px",
              borderRadius: "10px",
              background: "linear-gradient(135deg, #C6A15B 0%, #A8833B 100%)",
              color: "#121212",
              fontSize: "14px",
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              boxShadow: "0 4px 14px rgba(198, 161, 91, 0.35)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              transition: "transform 0.15s, box-shadow 0.15s",
            }}
          >
            <LogIn size={18} />
            Entrar com credenciais
          </button>

          <Link
            to="/"
            style={{
              fontSize: "13px",
              color: "#737373",
              textDecoration: "none",
              marginTop: "4px",
            }}
          >
            Voltar para o site público
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      className="painel-pagina vazio"
      style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "50vh" }}
    >
      <div
        style={{
          maxWidth: "460px",
          width: "100%",
          background: "#ffffff",
          borderRadius: "18px",
          border: "1px solid rgba(220, 38, 38, 0.2)",
          boxShadow: "0 12px 32px rgba(18, 18, 18, 0.06)",
          padding: "32px 28px",
          textAlign: "center",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            background: "rgba(220, 38, 38, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#dc2626",
          }}
        >
          <AlertCircle size={28} />
        </div>
        <span
          style={{
            fontSize: "11px",
            fontWeight: 800,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#dc2626",
          }}
        >
          {ehPermissao ? "Acesso Restrito" : "Aviso"}
        </span>
        <h2 style={{ fontSize: "18px", fontWeight: 700, color: "#121212", margin: 0 }}>
          {ehPermissao ? "Permissão insuficiente" : "Não foi possível carregar"}
        </h2>
        <p style={{ fontSize: "14px", color: "#525252", lineHeight: "1.5", margin: 0 }}>{textoExibicao}</p>
        {aoTentar ? (
          <button
            type="button"
            className="botao"
            style={{
              marginTop: "8px",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
            onClick={aoTentar}
          >
            <RefreshCw size={16} /> Tentar novamente
          </button>
        ) : (
          <button
            type="button"
            className="botao"
            style={{
              marginTop: "8px",
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={16} /> Atualizar página
          </button>
        )}
        <Link to="/" style={{ fontSize: "13px", color: "#737373", textDecoration: "none" }}>
          Voltar para o site público
        </Link>
      </div>
    </div>
  );
}
