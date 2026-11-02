import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import { nomes } from "./api";
import { formatarReais, lerReais } from "./moeda";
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
  cancelar,
  className = "",
}: {
  campos: Campo[];
  botao: string;
  enviar: (f: FormData) => Promise<unknown>;
  children?: ReactNode;
  limparAoEnviar?: boolean;
  cancelar?: () => void;
  className?: string;
}) {
  const prefixo = useId();
  const emEnvio = useRef(false);
  const [alterado, setAlterado] = useState(false);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (emEnvio.current) return;
    emEnvio.current = true;
    const form = e.currentTarget;
    setOcupado(true);
    setErro("");
    try {
      const dados = new FormData(form);
      for (const c of campos) {
        if (c.tipo !== "number" || !c.rotulo.includes("R$")) continue;
        const texto = String(dados.get(c.nome) ?? "");
        if (!texto && c.opcional) continue;
        const centavos = lerReais(texto);
        const reais = centavos / 100;
        if ((c.min !== undefined && reais < c.min) || (c.max !== undefined && reais > c.max))
          throw new Error(`${c.rotulo}: valor fora dos limites permitidos.`);
        dados.set(c.nome, `${Math.floor(centavos / 100)}.${String(centavos % 100).padStart(2, "0")}`);
      }
      await enviar(dados);
      setAlterado(false);
      if (limparAoEnviar) form.reset();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      emEnvio.current = false;
      setOcupado(false);
    }
  }
  return (
    <form
      className={`portal-form ${className}`}
      aria-label={botao}
      data-alterado={alterado}
      aria-busy={ocupado}
      onChange={() => setAlterado(true)}
      onSubmit={submit}
    >
      <ProtecaoSaida pendente={alterado} />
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
          ) : c.tipo === "select" && /^(clienteId|pessoaId|fornecedorId|proprietarioId)$/.test(c.nome) ? (
            <BuscaCadastro
              id={`${prefixo}-${c.nome}`}
              nome={c.nome}
              rotulo={c.rotulo}
              opcoes={c.opcoes ?? []}
              padrao={c.valor}
              obrigatorio={!c.opcional}
              rotuloExterno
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
              type={c.tipo === "number" && c.rotulo.includes("R$") ? "text" : (c.tipo ?? "text")}
              inputMode={c.tipo === "number" && c.rotulo.includes("R$") ? "decimal" : undefined}
              onBlur={
                c.tipo === "number" && c.rotulo.includes("R$")
                  ? (e) => {
                      if (!e.currentTarget.value) return;
                      try {
                        e.currentTarget.value = formatarReais(lerReais(e.currentTarget.value));
                      } catch {
                        /* A submissão informa o erro sem alterar a entrada. */
                      }
                    }
                  : undefined
              }
              accept={c.tipo === "file" ? "application/pdf,.pdf" : undefined}
              required={!c.opcional}
              defaultValue={
                c.tipo === "number" && c.rotulo.includes("R$") && c.valor ? formatarReais(lerReais(c.valor)) : c.valor
              }
              min={c.tipo === "number" ? c.min : undefined}
              max={c.tipo === "number" ? c.max : undefined}
              minLength={c.tipo !== "number" ? c.min : undefined}
              maxLength={
                c.tipo === "number" && c.rotulo.includes("R$") ? 30 : c.tipo !== "number" ? (c.max ?? 200) : undefined
              }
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
      {cancelar && (
        <button
          className="portal-botao secundario"
          type="button"
          disabled={ocupado}
          onClick={() => {
            if (!alterado || window.confirm("Descartar as alterações deste formulário?")) {
              setAlterado(false);
              cancelar();
            }
          }}
        >
          Cancelar edição
        </button>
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
