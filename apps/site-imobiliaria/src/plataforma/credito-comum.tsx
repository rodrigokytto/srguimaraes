import { type KeyboardEvent, type ReactNode, useState } from "react";
import { mensagemErro } from "../lib/api";

export const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export const data = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR");
export const pessoa = (id: string) => `Pessoa ${id.slice(0, 8)}`;
export const pct = (v: number | null) =>
  v === null ? "—" : `${(v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/** Ação da tela com estado de ocupado, erro e mensagem de sucesso (anunciados ao leitor de tela). */
export function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="cred-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos, setMensagem };
}

export function Vazio({ children }: { children: ReactNode }) {
  return <p className="cred-vazio">{children}</p>;
}

/** Abas acessíveis (setas do teclado trocam de aba). */
export function Abas<T extends string>(props: {
  id: string;
  rotulo: string;
  abas: [T, string][];
  atual: T;
  mudar: (v: T) => void;
}) {
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = props.abas.findIndex(([v]) => v === props.atual);
    const n = props.abas.length;
    const proxima = props.abas[(i + (e.key === "ArrowRight" ? 1 : n - 1)) % n];
    if (proxima) {
      props.mudar(proxima[0]);
      document.getElementById(`aba-${props.id}-${proxima[0]}`)?.focus();
    }
  };
  return (
    <div className="plat-abas" role="tablist" aria-label={props.rotulo} onKeyDown={teclado}>
      {props.abas.map(([v, nome]) => (
        <button
          key={v}
          id={`aba-${props.id}-${v}`}
          type="button"
          role="tab"
          aria-selected={props.atual === v}
          aria-controls={`painel-${props.id}-${v}`}
          tabIndex={props.atual === v ? 0 : -1}
          onClick={() => props.mudar(v)}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}
