import "./selecao-privada.css";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ComparacaoSelecao } from "../components/ComparacaoSelecao";
import { api, mensagemErro, SITE } from "../lib/api";
import { reais } from "../lib/formato";

type Dados = Awaited<ReturnType<typeof api.crm.selecoes.abrir.mutate>>;
export default function SelecaoPrivada() {
  const { hash } = useLocation(),
    [id, segredo] = hash.slice(1).split("."),
    [dados, setDados] = useState<Dados | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [comparados, setComparados] = useState<string[]>([]),
    [comparar, setComparar] = useState(false),
    [recusa, setRecusa] = useState<string | null>(null),
    [motivos, setMotivos] = useState<Record<string, string>>({}),
    [aviso, setAviso] = useState("");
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
    setMotivos({});
    setRecusa(null);
    setComparar(false);
    setAviso("");
    if (!id || !segredo) {
      setErro("Abra o link privado completo recebido da equipe.");
      return;
    }
    api.crm.selecoes.abrir
      .mutate({ site: SITE, id, segredo })
      .then((r) => {
        if (!vivo) return;
        setDados(r);
        setComparados(r.itens.slice(0, 3).map((i) => i.id));
      })
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [id, segredo]);
  async function responder(imovelId: string, resposta: "favorito" | "recusado" | "pedir_visita" | "sem_decisao") {
    if (!dados || !id || !segredo) return;
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      const r = await api.crm.selecoes.responder.mutate({
        site: SITE,
        id,
        segredo,
        imovelId,
        resposta,
        versao: dados.versao,
        motivo: resposta === "recusado" ? motivos[imovelId] : undefined,
      });
      setDados((atual) => (atual?.id === r.id ? { ...atual, ...r } : atual));
      setRecusa(null);
      setMotivos((atuais) => {
        const copia = { ...atuais };
        delete copia[imovelId];
        return copia;
      });
      setAviso("Preferência registrada e disponível para a equipe no atendimento.");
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
      {!dados && !erro && <p role="status">Carregando seleção…</p>}
      {erro && <p role="alert">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      {dados && (
        <button
          type="button"
          className="botao botao-contorno"
          disabled={ocupado}
          onClick={() => {
            if (!id || !segredo) return;
            setOcupado(true);
            void api.crm.selecoes.abrir
              .mutate({ site: SITE, id, segredo })
              .then((r) => {
                setDados((atual) => (atual?.id === r.id ? r : atual));
                setComparados((atuais) => atuais.filter((v) => r.itens.some((i) => i.id === v)));
                setErro("");
                setAviso("Preferências atualizadas. Revise seu texto antes de enviar novamente.");
              })
              .catch((e) => setErro(mensagemErro(e)))
              .finally(() => setOcupado(false));
          }}
        >
          Atualizar seleção e preferências
        </button>
      )}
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
                  .then((r) => setDados((atual) => (atual?.id === r.id ? { ...atual, ...r } : atual)))
                  .catch((e) => {
                    setDados((atual) => (atual?.id === anterior.id ? anterior : atual));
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
          <p>Escolha de dois a três imóveis nos cartões para comparar. As primeiras opções vêm selecionadas.</p>
          <button
            type="button"
            className="botao botao-contorno"
            disabled={comparados.length < 2}
            aria-expanded={comparar && comparados.length >= 2}
            onClick={() => setComparar(!comparar)}
          >
            {comparar
              ? "Fechar comparação"
              : `Comparar ${comparados.length} ${comparados.length === 1 ? "imóvel" : "imóveis"}`}
          </button>
          {comparar && comparados.length >= 2 && (
            <ComparacaoSelecao itens={dados.itens.filter((i) => comparados.includes(i.id))} />
          )}
          <div className="selecao-privada-grade">
            {dados.itens.map((i) => (
              <article className="selecao-privada-item" key={i.id}>
                <label className="selecao-privada-alerta">
                  <input
                    type="checkbox"
                    checked={comparados.includes(i.id)}
                    disabled={!comparados.includes(i.id) && comparados.length >= 3}
                    onChange={(e) => {
                      const escolhidos = e.target.checked
                        ? [...comparados, i.id]
                        : comparados.filter((v) => v !== i.id);
                      setComparados(escolhidos);
                      if (escolhidos.length < 2) setComparar(false);
                    }}
                  />
                  Comparar {i.codigo}
                </label>
                {i.foto && (
                  <img
                    src={i.foto}
                    alt=""
                    loading="lazy"
                    width={600}
                    height={400}
                    style={{ display: "block", width: "100%", height: 200, objectFit: "cover" }}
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
                      onClick={() => {
                        if (v === "recusado") {
                          setRecusa(i.id);
                          setMotivos((atuais) => ({
                            ...atuais,
                            [i.id]: atuais[i.id] ?? dados.detalhesRespostas?.[i.id]?.motivo ?? "",
                          }));
                        } else void responder(i.id, v);
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </fieldset>
                {dados.detalhesRespostas?.[i.id]?.motivo && (
                  <p>Motivo registrado: {dados.detalhesRespostas?.[i.id]?.motivo}</p>
                )}
                {recusa === i.id && (
                  <form
                    className="selecao-recusa"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void responder(i.id, "recusado");
                    }}
                  >
                    <label>
                      Motivo da recusa (opcional)
                      <textarea
                        maxLength={500}
                        value={motivos[i.id] ?? ""}
                        onChange={(e) => setMotivos((atuais) => ({ ...atuais, [i.id]: e.target.value }))}
                      />
                    </label>
                    <p>
                      Até 500 caracteres. Explique sua preferência; evite informações pessoais. O motivo ficará visível
                      para a equipe e para quem possui este link.
                    </p>
                    <button className="botao" type="submit" disabled={ocupado}>
                      Confirmar resposta
                    </button>
                    <button
                      className="botao botao-contorno"
                      type="button"
                      disabled={ocupado}
                      onClick={() => setRecusa(null)}
                    >
                      Cancelar
                    </button>
                  </form>
                )}
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
