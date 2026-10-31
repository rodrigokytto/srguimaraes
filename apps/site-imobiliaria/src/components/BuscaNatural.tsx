import { Search, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, type Saidas, SITE } from "../lib/api";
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
export function BuscaNatural({ escuro = false, inicial = "" }: { escuro?: boolean; inicial?: string }) {
  const navegar = useNavigate();
  const [texto, setTexto] = useState(inicial);
  const [previa, setPrevia] = useState<{ texto: string; resultado: Entendimento } | null>(null);
  // A contagem e os filtros só podem representar o texto que gerou a resposta.
  const r = previa?.texto === texto ? previa.resultado : null;
  const [exemplo, setExemplo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setExemplo((e) => (e + 1) % EXEMPLOS.length), 3200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (texto.trim().length < 3) {
      setPrevia(null);
      return;
    }
    let vivo = true;
    const t = setTimeout(() => {
      api.imobiliaria.publico.entender
        .query({ site: SITE, texto })
        .then((resultado) => vivo && setPrevia({ texto, resultado }))
        .catch(() => vivo && setPrevia(null));
    }, 220);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [texto]);

  const ir = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!texto.trim()) {
      campo.current?.focus();
      return;
    }
    // Para a tela "Site e portais": o que as pessoas procuram (sem dado pessoal).
    api.imobiliaria.publico.registrarBusca
      .mutate({ site: SITE, texto: texto.trim(), filtros: (r?.filtros ?? {}) as never })
      .catch(() => {});
    if (r && r.entendido.length === 0) navegar(`/imoveis?${new URLSearchParams({ texto })}`);
    else if (r && r.total === 0) navegar(`/encomendar?${urlDosFiltros(r.filtros as never)}`);
    else if (r) navegar(`/imoveis?${urlDosFiltros(r.filtros as never)}`);
    else navegar(`/imoveis?${new URLSearchParams({ texto })}`);
  };

  const interpretado = !!r?.entendido.length;
  const rotuloAcao =
    interpretado && r
      ? r.total === 0
        ? "Encomendar imóvel com os filtros interpretados"
        : `Aplicar filtros — ${r.total} ${r.total === 1 ? "imóvel" : "imóveis"}`
      : "Buscar";

  return (
    <search className={`busca-natural ${escuro ? "escuro" : ""}`}>
      <form onSubmit={ir}>
        <label htmlFor="busca-natural" className="so-leitor">
          Descreva o imóvel que você procura
        </label>
        <div className="busca-natural-campo">
          <Sparkles aria-hidden="true" className="busca-natural-icone" />
          <input
            id="busca-natural"
            ref={campo}
            value={texto}
            onChange={(e) => {
              // Invalida inclusive durante o debounce e ao retornar a um texto anterior.
              setPrevia(null);
              setTexto(e.target.value);
            }}
            placeholder={`Ex.: ${EXEMPLOS[exemplo]}`}
            autoComplete="off"
            enterKeyHint="search"
          />
          <button type="submit" className="botao" aria-label={rotuloAcao}>
            <Search aria-hidden="true" />
            <span className="so-desktop">
              {interpretado && r ? (r.total === 0 ? "Encomendar" : "Aplicar filtros") : "Buscar"}
            </span>
          </button>
        </div>
        <div className="entendido" aria-live="polite">
          {r && r.entendido.length > 0 ? (
            <>
              <span className="entendido-rotulo">Prévia da interpretação:</span>
              {r.entendido.map((e) => (
                <span key={e.tipo + e.rotulo} className={`chip-entendido chip-${e.tipo}`}>
                  {e.rotulo}
                </span>
              ))}
              <span className="entendido-total">
                {r.total === 0
                  ? "nenhum agora — encomende e avisamos"
                  : `${r.total} ${r.total === 1 ? "imóvel" : "imóveis"} ao aplicar os filtros`}
              </span>
            </>
          ) : (
            <span className="entendido-dica">
              Escreva do seu jeito: tipo, bairro, quartos, preço, piscina, financiamento…
            </span>
          )}
        </div>
      </form>
    </search>
  );
}
