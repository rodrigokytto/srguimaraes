import "./selecao-privada.css";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, mensagemErro, SITE } from "../lib/api";
import { reais } from "../lib/formato";

type Dados = Awaited<ReturnType<typeof api.crm.selecoes.abrir.mutate>>;
export default function SelecaoPrivada() {
  const { hash } = useLocation(),
    [id, segredo] = hash.slice(1).split("."),
    [dados, setDados] = useState<Dados | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex,nofollow";
    document.head.append(meta);
    return () => meta.remove();
  }, []);
  useEffect(() => {
    let vivo = true;
    setDados(null);
    setErro("");
    if (!id || !segredo) {
      setErro("Abra o link privado completo recebido da equipe.");
      return;
    }
    api.crm.selecoes.abrir
      .mutate({ site: SITE, id, segredo })
      .then((r) => vivo && setDados(r))
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [id, segredo]);
  async function responder(imovelId: string, resposta: "favorito" | "recusado" | "pedir_visita" | "sem_decisao") {
    if (!dados || !id || !segredo) return;
    setOcupado(true);
    setErro("");
    try {
      const r = await api.crm.selecoes.responder.mutate({
        site: SITE,
        id,
        segredo,
        imovelId,
        resposta,
        versao: dados.versao,
      });
      setDados({ ...dados, ...r });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="conteudo">
      <h1>Sua seleção de imóveis</h1>
      <p>
        Link privado: quem o possui pode ver esta seleção e registrar preferências. Pedido de visita depende da
        confirmação da equipe.
      </p>
      {erro && <p role="alert">{erro}</p>}
      {dados && (
        <>
          <p>
            Disponível até {new Date(dados.expiraEm).toLocaleString("pt-BR")}.{" "}
            {dados.imovelIds.length - dados.itens.length} imóveis deixaram de estar disponíveis.
          </p>
          <label className="selecao-privada-alerta">
            <input
              type="checkbox"
              checked={dados.alertasAtivos}
              disabled={ocupado}
              onChange={(e) => {
                if (!id || !segredo) return;
                setOcupado(true);
                setErro("");
                const ativo = e.target.checked,
                  anterior = dados;
                setDados({ ...dados, alertasAtivos: ativo });
                void api.crm.selecoes.preferenciaAlerta
                  .mutate({ site: SITE, id, segredo, ativo })
                  .then((r) => setDados((atual) => (atual ? { ...atual, ...r } : atual)))
                  .catch((e) => {
                    setDados(anterior);
                    setErro(mensagemErro(e));
                  })
                  .finally(() => setOcupado(false));
              }}
            />
            Solicitar novidades desta seleção à equipe
          </label>
          <p>
            A preferência fica visível para o corretor e pode ser cancelada aqui. O canal e a frequência serão
            confirmados no atendimento; nenhum envio automático é ativado por este link.
          </p>
          <div className="selecao-privada-grade">
            {dados.itens.map((i) => (
              <article className="selecao-privada-item" key={i.id}>
                {i.foto && (
                  <img
                    src={i.foto}
                    alt=""
                    loading="lazy"
                    style={{ maxWidth: "100%", maxHeight: 200, objectFit: "cover" }}
                  />
                )}
                {i.status === "reservado" && <p>Reservado · a equipe confirmará a disponibilidade.</p>}
                <h2>
                  <Link to={`/imovel/${i.slug}`}>
                    {i.codigo} · {i.titulo}
                  </Link>
                </h2>
                <p>
                  {i.bairro} · {i.precoVenda ? `Venda ${reais(i.precoVenda)}` : "Venda sob consulta"}
                  {i.precoAluguel ? ` · Locação ${reais(i.precoAluguel)}/mês` : ""}
                </p>
                <fieldset className="selecao-privada-preferencias">
                  <legend>Sua preferência</legend>
                  {(
                    [
                      ["favorito", "Gostei"],
                      ["recusado", "Não atende"],
                      ["pedir_visita", "Tenho interesse em visitar"],
                      ["sem_decisao", "Decidir depois"],
                    ] as const
                  ).map(([v, n]) => (
                    <button
                      type="button"
                      className="botao botao-contorno"
                      disabled={ocupado}
                      aria-pressed={dados.respostas[i.id] === v}
                      key={v}
                      onClick={() => void responder(i.id, v)}
                    >
                      {n}
                    </button>
                  ))}
                </fieldset>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
