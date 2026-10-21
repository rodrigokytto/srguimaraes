import { useState } from "react";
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
    <div className="aviso-lgpd" role="region" aria-label="Aviso de privacidade">
      <p>
        Este site não usa cookies de propaganda. Guardamos seus favoritos só neste aparelho e usamos os dados dos formulários
        apenas para responder o seu pedido. <Link to="/privacidade">Saiba mais</Link>
      </p>
      <button type="button" className="botao botao-pequeno" onClick={fechar}>Entendi</button>
    </div>
  );
}
