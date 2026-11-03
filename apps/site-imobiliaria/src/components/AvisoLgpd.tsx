import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const CHAVE = "aviso-privacidade-visto";

function jaViu(): boolean {
  try {
    return localStorage.getItem(CHAVE) === "1";
  } catch {
    return false;
  }
}

/** O site não usa rastreadores de terceiros: o aviso só informa como os dados dos formulários são usados. */
export function AvisoLgpd() {
  const [visivel, setVisivel] = useState(!jaViu());
  const aviso = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!visivel || !aviso.current) return;
    const atualizar = () =>
      document.documentElement.style.setProperty(
        "--altura-aviso-privacidade",
        `${Math.ceil(aviso.current?.getBoundingClientRect().height ?? 0) + 28}px`,
      );
    atualizar();
    const observador = new ResizeObserver(atualizar);
    observador.observe(aviso.current);
    return () => {
      observador.disconnect();
      document.documentElement.style.removeProperty("--altura-aviso-privacidade");
    };
  }, [visivel]);
  if (!visivel) return null;
  const fechar = () => {
    try {
      localStorage.setItem(CHAVE, "1");
    } catch {
      /* sem armazenamento: o aviso volta na próxima visita */
    }
    setVisivel(false);
  };
  return (
    <section ref={aviso} className="aviso-lgpd" aria-label="Aviso de privacidade">
      <p>
        Este site não usa cookies de propaganda. Guardamos seus favoritos só neste aparelho e usamos os dados dos
        formulários apenas para responder o seu pedido. <Link to="/privacidade">Saiba mais</Link>
      </p>
      <button type="button" className="botao botao-pequeno" onClick={fechar}>
        Entendi
      </button>
    </section>
  );
}
