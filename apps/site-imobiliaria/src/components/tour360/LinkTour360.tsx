/** Link para o tour 360° do imóvel, só quando o servidor diz que o tour existe. */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SITE } from "../../lib/api";

export function LinkTour360({ codigo }: { codigo: string }) {
  const [tem, setTem] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch(`/api/publico/tour360/${encodeURIComponent(codigo)}?site=${encodeURIComponent(SITE)}`)
      .then((r) => vivo && setTem(r.ok))
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [codigo]);
  if (!tem) return null;
  return (
    <Link className="botao" to={`/tour/${encodeURIComponent(codigo)}?site=${encodeURIComponent(SITE)}`}>
      Tour 360°
    </Link>
  );
}
