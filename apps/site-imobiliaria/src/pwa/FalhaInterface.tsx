import { Component, type ReactNode } from "react";
import "./falha-interface.css";

export function TelaIndisponivel({ campoDisponivel = false }: { campoDisponivel?: boolean }) {
  return (
    <section className="falha-interface" role="alert">
      <h1>Não foi possível abrir esta tela</h1>
      <p>
        A conexão pode ter falhado ou o aplicativo foi atualizado. Você pode escolher outra tela pelo menu ou recarregar
        o aplicativo.
      </p>
      <p>
        Rascunhos já protegidos continuam no cofre deste aparelho. Documentos que ainda não foram enviados precisam ser
        selecionados novamente.
      </p>
      <div>
        <button type="button" onClick={() => window.location.reload()}>
          Recarregar aplicativo
        </button>
        {campoDisponivel && <a href="/campo-offline.html">Abrir rascunhos protegidos</a>}
      </div>
    </section>
  );
}

type Props = { rota: string; campoDisponivel: boolean; children: ReactNode };
type Estado = { falhou: boolean; rota: string };

/** Contém a falha da tela sem desmontar a moldura. Query não remonta o atendimento em andamento. */
export default class ProtecaoInterface extends Component<Props, Estado> {
  state: Estado = { falhou: false, rota: this.props.rota };
  static getDerivedStateFromError() {
    return { falhou: true };
  }
  componentDidCatch(error: Error, info: unknown) {
    console.error("[ProtecaoInterface Error]", error, info);
    (window as unknown as { __boundaryError: string }).__boundaryError = String(error?.stack || error);
  }
  static getDerivedStateFromProps(props: Props, estado: Estado) {
    return props.rota !== estado.rota ? { falhou: false, rota: props.rota } : null;
  }
  render() {
    return this.state.falhou ? <TelaIndisponivel campoDisponivel={this.props.campoDisponivel} /> : this.props.children;
  }
}
