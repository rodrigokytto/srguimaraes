import { Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, type Filtros, type Saidas, SITE } from "../lib/api";
import { urlDosFiltros } from "../lib/filtrosUrl";

type Entendimento = Saidas["publico"]["entender"];

const EXEMPLOS = [
  "casa com 3 quartos e piscina até 800 mil",
  "apartamento para alugar até 2.500",
  "terreno no Jardim Itália",
  "chácara com rio perto da cidade",
  "casa com suíte que aceite financiamento",
];

/**
 * Busca escrita: a pessoa digita como falaria e o site mostra, enquanto ela digita,
 * o que entendeu (em chips) e quantos imóveis combinam.
 */
export function BuscaNatural({
  escuro = false,
  inicial = "",
  filtrosBase = {},
}: {
  escuro?: boolean;
  inicial?: string;
  filtrosBase?: Filtros;
}) {
  const navegar = useNavigate();
  const [texto, setTexto] = useState(inicial);
  const baseChave = JSON.stringify(filtrosBase);
  const chave = JSON.stringify([texto, baseChave]);
  const [resposta, setResposta] = useState<{ chave: string; dados: Entendimento } | null>(null);
  const r = resposta?.chave === chave ? resposta.dados : null;
  const [exemplo, setExemplo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setExemplo((e) => (e + 1) % EXEMPLOS.length), 3200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (texto.trim().length < 3) {
      setResposta(null);
      return;
    }
    let vivo = true;
    const t = setTimeout(() => {
      api.imobiliaria.publico.entender
        .query({ site: SITE, texto, filtrosBase: JSON.parse(baseChave) as Filtros })
        .then((x) => vivo && setResposta({ chave, dados: x }))
        .catch(() => vivo && setResposta(null));
    }, 220);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [texto, baseChave, chave]);

  const ir = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!texto.trim()) {
      campo.current?.focus();
      return;
    }
    // Para a tela "Site e portais": o que as pessoas procuram (sem dado pessoal).
    api.imobiliaria.publico.registrarBusca
      .mutate({ site: SITE, texto: texto.trim(), filtros: (r?.filtros ?? filtrosBase) as never })
      .catch(() => {});
    if (r && r.entendido.length > 0) navegar(`/imoveis?${urlDosFiltros(r.filtros as never)}`);
    else navegar(`/imoveis?${urlDosFiltros({ ...filtrosBase, texto: texto.trim(), pagina: undefined })}`);
  };

  return (
    <form
      className={`busca-natural ${escuro ? "escuro" : ""}`}
      method="get"
      action="/imoveis"
      onSubmit={ir}
      aria-label="Busca de imóveis"
    >
      <label htmlFor="busca-natural" className="so-leitor">
        Descreva o imóvel que você procura
      </label>
      <div className="busca-natural-campo">
        <Sparkles aria-hidden="true" className="busca-natural-icone" />
        <input
          id="busca-natural"
          name="texto"
          maxLength={200}
          ref={campo}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={`Ex.: ${EXEMPLOS[exemplo]}`}
          autoComplete="off"
          enterKeyHint="search"
        />
        <button
          type="submit"
          className="botao"
          aria-label={r?.entendido.length ? `Aplicar interpretação · ${r.total} resultados` : "Buscar"}
        >
          <Search aria-hidden="true" />
          <span className="so-desktop">{r?.entendido.length ? `Aplicar · ${r.total}` : "Buscar"}</span>
        </button>
      </div>
      <section className="entendido" aria-label="Prévia da interpretação" aria-live="polite">
        {r && r.entendido.length > 0 ? (
          <>
            <span className="entendido-rotulo">Prévia dos filtros:</span>
            {r.entendido.map((e) => (
              <span key={e.tipo + e.rotulo} className={`chip-entendido chip-${e.tipo}`}>
                {e.rotulo}
              </span>
            ))}
            <span className="entendido-total">
              {`${r.total} ${r.total === 1 ? "resultado" : "resultados"} ao aplicar. A lista só muda depois de aplicar.`}
            </span>
          </>
        ) : (
          <span className="entendido-dica">
            Escreva do seu jeito: tipo, bairro, quartos, preço, piscina, financiamento…
          </span>
        )}
      </section>
    </form>
  );
}
