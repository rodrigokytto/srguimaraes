import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { api, mensagemErro, SITE, type SitePublico } from "./api";

const Contexto = createContext<SitePublico | null>(null);

/** Carrega a marca do site (cores, logo, contatos) e aplica as cores como variáveis CSS. */
export function ProvedorMarca({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<SitePublico | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api.imobiliaria.publico.site
      .query({ site: SITE })
      .then((s) => {
        const raiz = document.documentElement.style;
        raiz.setProperty("--azul", s.marca.cores.primaria);
        raiz.setProperty("--azul-escuro", s.marca.cores.primariaEscura);
        raiz.setProperty("--grafite", s.marca.cores.grafite);
        raiz.setProperty("--nevoa", s.marca.cores.fundo);
        raiz.setProperty("--sol", s.marca.cores.destaque);
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", s.marca.cores.primaria);
        setSite(s);
      })
      .catch((e) => setErro(mensagemErro(e)));
  }, []);

  if (erro) {
    return (
      <div className="tela-cheia">
        <p>O site não carregou: {erro}</p>
        <button type="button" className="botao" onClick={() => window.location.reload()}>
          Tentar de novo
        </button>
      </div>
    );
  }
  if (!site)
    return (
      <div className="tela-cheia" aria-busy="true">
        <span className="girando" />
      </div>
    );
  return <Contexto.Provider value={site}>{children}</Contexto.Provider>;
}

export function useSite(): SitePublico {
  const s = useContext(Contexto);
  if (!s) throw new Error("useSite fora do ProvedorMarca");
  return s;
}

/** Carrega dados da API com estado de carregamento e erro. */
export function useCarregar<T>(carregar: () => Promise<T>, deps: unknown[]) {
  const [estado, setEstado] = useState<{ dados: T | null; erro: string | null; carregando: boolean }>({
    dados: null,
    erro: null,
    carregando: true,
  });
  const [versao, setVersao] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: o chamador declara explicitamente as dependências desta consulta.
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    carregar()
      .then((dados) => vivo && setEstado({ dados, erro: null, carregando: false }))
      .catch((e) => vivo && setEstado({ dados: null, erro: mensagemErro(e), carregando: false }));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versao]);
  const recarregar = useCallback(() => setVersao((v) => v + 1), []);
  return { ...estado, recarregar };
}
