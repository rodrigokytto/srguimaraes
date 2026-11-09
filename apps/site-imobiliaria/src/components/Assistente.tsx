import { Bot, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro, type Saidas, SITE } from "../lib/api";
import { urlDosFiltros } from "../lib/filtrosUrl";
import { linkWhatsApp, reais } from "../lib/formato";
import { useSite } from "../lib/marca";

type Resposta = Saidas["publico"]["assistente"];
interface Mensagem {
  id: number;
  papel: "pessoa" | "assistente";
  texto: string;
  resposta?: Resposta;
}

const SUGESTOES = [
  "Casa com 3 quartos e piscina até 800 mil",
  "Apartamento para alugar até 2.500",
  "Quanto vale a minha casa?",
  "Quero simular o financiamento",
];

/**
 * Assistente do site: conversa sobre o acervo, mostra os imóveis que combinam e leva ao próximo
 * passo (visita, encomenda, avaliação, simulação ou WhatsApp). A conversa não é guardada.
 */
export function Assistente() {
  const site = useSite();
  const navegar = useNavigate();
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [msgs, setMsgs] = useState<Mensagem[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const conversa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const acionar = useRef<HTMLButtonElement>(null);
  const dialogo = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAberto(false);
      }
    };
    const el = dialogo.current;
    el?.addEventListener("keydown", esc);
    return () => {
      el?.removeEventListener("keydown", esc);
      requestAnimationFrame(() => acionar.current?.focus());
    };
  }, [aberto]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: rola a cada mensagem nova ou ao mostrar "procurando"
  useEffect(() => {
    // Rola só a conversa (scrollIntoView rolaria o painel inteiro e esconderia o topo).
    const c = conversa.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [msgs, enviando]);
  useEffect(() => {
    if (aberto) campo.current?.focus();
  }, [aberto]);

  const enviar = async (conteudo: string) => {
    const t = conteudo.trim();
    if (!t || enviando) return;
    setErro(null);
    setTexto("");
    const historico = msgs.map((m) => ({ papel: m.papel, texto: m.texto })).slice(-10);
    setMsgs((m) => [...m, { id: Date.now(), papel: "pessoa", texto: t }]);
    setEnviando(true);
    try {
      const r = await api.imobiliaria.publico.assistente.mutate({ site: SITE, mensagem: t, historico });
      setMsgs((m) => [...m, { id: Date.now() + 1, papel: "assistente", texto: r.texto, resposta: r }]);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const agir = (a: Resposta["acoes"][number], r: Resposta) => {
    const filtros = (r.filtros ?? {}) as never;
    switch (a.tipo) {
      case "ver_busca":
        return navegar(`/imoveis?${urlDosFiltros(filtros)}`);
      case "encomendar":
        return navegar(`/encomendar?${urlDosFiltros(filtros)}`);
      case "agendar": {
        const c = r.cartoes.find((x) => x.codigo === a.valor);
        return navegar(c ? `/imovel/${c.slug}#visita` : `/imoveis?${urlDosFiltros(filtros)}`);
      }
      case "avaliar":
        return navegar("/quanto-vale");
      case "simular":
        return navegar("/financiamento");
      case "whatsapp": {
        const url = linkWhatsApp(
          site.contatos.whatsappPlantao ?? site.contatos.whatsappVendas,
          `Olá! Vim pelo assistente do site da ${site.marca.nome}.`,
        );
        if (url) window.open(url, "_blank", "noopener");
      }
    }
  };

  if (!aberto) {
    return (
      <button
        type="button"
        className="assistente-abrir"
        ref={acionar}
        onClick={() => setAberto(true)}
        aria-label="Abrir o assistente do site"
      >
        <Sparkles aria-hidden="true" />
        <span>Pergunte ao assistente</span>
      </button>
    );
  }

  return (
    <section ref={dialogo} className="assistente" role="dialog" aria-label={`Assistente da ${site.marca.nome}`}>
      <header className="assistente-topo">
        <span className="assistente-avatar" aria-hidden="true">
          <Bot />
        </span>
        <div>
          <strong>Assistente da {site.marca.nomeCurto}</strong>
          <small>Busca no catálogo publicado da {site.marca.nomeCurto}</small>
        </div>
        <button type="button" className="botao-texto" onClick={() => setAberto(false)} aria-label="Fechar o assistente">
          <X aria-hidden="true" />
        </button>
      </header>
      <div className="assistente-conversa" aria-live="polite" ref={conversa}>
        {msgs.length === 0 && (
          <div className="assistente-boas-vindas">
            <p>
              Oi! Me diga do seu jeito o que você procura, e eu mostro as opções do catálogo, com a parcela e o preço
              comparado ao bairro.
            </p>
            <div className="assistente-sugestoes">
              {SUGESTOES.map((s) => (
                <button key={s} type="button" onClick={() => enviar(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m) => (
          <div key={m.id} className={`assistente-msg ${m.papel === "pessoa" ? "da-pessoa" : "do-assistente"}`}>
            <p>{m.texto}</p>
            {m.resposta && m.resposta.cartoes.length > 0 && (
              <ul className="assistente-cartoes">
                {m.resposta.cartoes.map((c) => {
                  const preco = c.precoVenda ?? c.precoAluguel;
                  return (
                    <li key={c.codigo}>
                      <button type="button" onClick={() => navegar(`/imovel/${c.slug}`)}>
                        {c.fotos[0] && <img src={c.fotos[0].url} alt="" loading="lazy" />}
                        <span>
                          <strong>{c.titulo}</strong>
                          <small>
                            {c.bairro}
                            {preco ? ` · ${reais(preco)}` : ""}
                            {c.mercado && c.mercado.diferencaPct <= -10
                              ? ` · ${Math.abs(c.mercado.diferencaPct)}% abaixo do bairro`
                              : ""}
                          </small>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {m.resposta && m.resposta.acoes.length > 0 && (
              <div className="assistente-acoes">
                {m.resposta.acoes.map((a) => (
                  <button
                    key={a.tipo + (a.valor ?? "")}
                    type="button"
                    className="botao botao-pequeno"
                    onClick={() => agir(a, m.resposta!)}
                  >
                    {a.rotulo}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {enviando && (
          <div className="assistente-msg do-assistente">
            <p className="digitando">Procurando no acervo…</p>
          </div>
        )}
        {erro && (
          <p className="erro" role="alert">
            {erro}
          </p>
        )}
      </div>
      <form
        className="assistente-enviar"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(texto);
        }}
      >
        <label className="so-leitor" htmlFor="assistente-campo">
          Sua mensagem
        </label>
        <input
          id="assistente-campo"
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: casa com quintal perto do centro"
          maxLength={400}
          autoComplete="off"
        />
        <button type="submit" className="botao" disabled={enviando || !texto.trim()} aria-label="Enviar">
          <Send aria-hidden="true" />
        </button>
      </form>
      <p className="assistente-nota">
        Confirme disponibilidade e valores com a equipe. As buscas ajudam a melhorar o atendimento. Para visita ou
        proposta, pedimos seu contato e autorização.
      </p>
    </section>
  );
}
