import { type FormEvent, type ReactNode, useId, useState } from "react";
import { nomes } from "./api";
export type Campo = {
  nome: string;
  rotulo: string;
  tipo?: "text" | "number" | "date" | "password" | "textarea" | "select" | "file";
  opcoes?: { valor: string; rotulo: string }[];
  valor?: string;
  opcional?: boolean;
  min?: number;
  max?: number;
  passo?: string;
  ajuda?: string;
  autocompletar?: string;
};
export function Formulario({
  campos,
  botao,
  enviar,
  children,
  limparAoEnviar = true,
  className = "",
}: {
  campos: Campo[];
  botao: string;
  enviar: (f: FormData) => Promise<unknown>;
  children?: ReactNode;
  limparAoEnviar?: boolean;
  className?: string;
}) {
  const prefixo = useId();
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setOcupado(true);
    setErro("");
    try {
      await enviar(new FormData(form));
      if (limparAoEnviar) form.reset();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <form className={`portal-form ${className}`} aria-label={botao} onSubmit={submit}>
      {campos.map((c) => (
        <div key={c.nome} className="portal-campo">
          <label htmlFor={`${prefixo}-${c.nome}`}>{c.rotulo}</label>
          {c.tipo === "textarea" ? (
            <textarea
              id={`${prefixo}-${c.nome}`}
              name={c.nome}
              aria-describedby={c.ajuda ? `${prefixo}-${c.nome}-ajuda` : undefined}
              required={!c.opcional}
              defaultValue={c.valor}
              minLength={c.min}
              maxLength={c.max ?? 100000}
              rows={4}
            />
          ) : c.tipo === "select" ? (
            <select
              id={`${prefixo}-${c.nome}`}
              name={c.nome}
              aria-describedby={c.ajuda ? `${prefixo}-${c.nome}-ajuda` : undefined}
              required={!c.opcional}
              defaultValue={c.valor ?? ""}
            >
              <option value="">Selecione</option>
              {c.opcoes?.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.rotulo}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={`${prefixo}-${c.nome}`}
              name={c.nome}
              aria-describedby={c.ajuda ? `${prefixo}-${c.nome}-ajuda` : undefined}
              type={c.tipo ?? "text"}
              accept={c.tipo === "file" ? "application/pdf,.pdf" : undefined}
              required={!c.opcional}
              defaultValue={c.valor}
              min={c.tipo === "number" ? c.min : undefined}
              max={c.tipo === "number" ? c.max : undefined}
              minLength={c.tipo !== "number" ? c.min : undefined}
              maxLength={c.tipo !== "number" ? (c.max ?? 200) : undefined}
              step={c.tipo === "number" ? (c.passo ?? "1") : undefined}
              autoComplete={c.autocompletar ?? "off"}
            />
          )}{" "}
          {c.ajuda && <small id={`${prefixo}-${c.nome}-ajuda`}>{c.ajuda}</small>}
        </div>
      ))}
      {children}
      {erro && (
        <p role="alert" className="portal-erro">
          {erro}
        </p>
      )}
      <button className="portal-botao" disabled={ocupado} type="submit">
        {ocupado ? "Aguarde…" : botao}
      </button>
    </form>
  );
}
export function Situacao({ valor }: { valor: string }) {
  return <span className={`portal-situacao ${valor}`}>{nomes[valor] ?? valor}</span>;
}
export function Vazio({ children }: { children: ReactNode }) {
  return <p className="portal-vazio">{children}</p>;
}
export function Mensagem({ texto }: { texto: string }) {
  return texto ? (
    <p role="status" className="portal-aviso">
      {texto}
    </p>
  ) : null;
}
