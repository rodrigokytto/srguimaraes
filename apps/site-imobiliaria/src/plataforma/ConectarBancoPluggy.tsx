import { useState } from "react";
import { mensagemErro } from "../lib/api";

/**
 * Abre o Pluggy Connect para a própria pessoa autorizar o banco (Open Finance) e vincula a conexão criada.
 * O token vem do servidor (30 min); o SDK só é carregado no clique. Nada de CPF, senha ou conta passa por aqui:
 * a pessoa digita tudo no widget da receptora.
 */
export function ConectarBancoPluggy(props: {
  gerarToken: () => Promise<{ token: string }>;
  vincular: (itemId: string) => Promise<unknown>;
  aoConectar?: () => void;
  rotulo?: string;
}) {
  const [estado, setEstado] = useState<{ tom: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function abrir() {
    setOcupado(true);
    setEstado(null);
    try {
      const { token } = await props.gerarToken();
      const { PluggyConnect } = await import("pluggy-connect-sdk");
      const widget = new PluggyConnect({
        connectToken: token,
        // Conectores de teste só fora de produção.
        includeSandbox: import.meta.env.MODE !== "production",
        onSuccess: async ({ item }) => {
          try {
            await props.vincular(item.id);
            setEstado({
              tom: "ok",
              texto: "Banco conectado. A conexão pode ser revogada pela pessoa a qualquer momento.",
            });
            props.aoConectar?.();
          } catch (e) {
            setEstado({ tom: "erro", texto: mensagemErro(e) });
          }
        },
        onError: (e) => setEstado({ tom: "erro", texto: `A conexão não foi concluída: ${e.message}` }),
        onClose: () => setOcupado(false),
      });
      await widget.init();
    } catch (e) {
      setEstado({ tom: "erro", texto: mensagemErro(e) });
      setOcupado(false);
    }
  }

  return (
    <div>
      <button type="button" className="plat-botao sec peq" disabled={ocupado} onClick={() => void abrir()}>
        {ocupado ? "Aguardando a pessoa no Pluggy Connect…" : (props.rotulo ?? "Conectar banco (Open Finance)")}
      </button>
      {estado && (
        <p
          role={estado.tom === "erro" ? "alert" : "status"}
          className={estado.tom === "erro" ? "grupo-erro" : "grupo-ajuda"}
        >
          {estado.texto}
        </p>
      )}
    </div>
  );
}
