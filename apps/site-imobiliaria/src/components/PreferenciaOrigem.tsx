import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { preferenciasCampanha } from "../lib/origem-campanha";
export function PreferenciaOrigem() {
  const { search } = useLocation();
  const [permitida, setPermitida] = useState(() => preferenciasCampanha().permitida());
  useEffect(() => {
    preferenciasCampanha().observar(search);
    setPermitida(preferenciasCampanha().permitida());
  }, [search]);
  return (
    <details className="conteudo" style={{ paddingBlock: 16 }}>
      <summary>Preferências deste acesso</summary>
      <label style={{ display: "flex", gap: 12, alignItems: "center", minHeight: 44 }}>
        <input
          type="checkbox"
          checked={permitida}
          onChange={(e) => {
            preferenciasCampanha().permitir(e.target.checked, search);
            setPermitida(preferenciasCampanha().permitida());
          }}
        />
        Lembrar a campanha nesta aba para identificar a origem do meu pedido
      </label>
      <p>
        Opcional, por até 30 minutos. Desmarcar apaga a origem guardada. Nenhum rastreador de terceiros, localização ou
        identificação de visitante é ativado.
      </p>
    </details>
  );
}
