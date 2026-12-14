import { type FormEvent, type ReactNode, useId, useRef, useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import { nomes } from "./api";
import { formatarDecimal, formatarReais, lerDecimal, lerReais } from "./moeda";
export type Campo = {
  nome: string;
  rotulo: string;
  tipo?: "text" | "number" | "decimal" | "date" | "password" | "textarea" | "select" | "file";
  opcoes?: { valor: string; rotulo: string }[];
  valor?: string;
  opcional?: boolean;
  min?: number;
  max?: number;
  passo?: string;
  ajuda?: string;
  autocompletar?: string;
};
const monetario = (c: Campo) => c.tipo === "number" && c.rotulo.includes("R$");
const decimal = (c: Campo) => c.tipo === "decimal";
function formatarCampo(c: Campo, texto: string) {
  if (monetario(c)) return formatarReais(lerReais(texto));
  if (decimal(c)) return formatarDecimal(lerDecimal(texto));
  return texto;
}
export function Formulario({
  campos,
  botao,
  enviar,
  children,
  limparAoEnviar = true,
  envioDesabilitado = false,
  cancelar,
  className = "",
}: {
  campos: Campo[];
  botao: string;
  enviar: (f: FormData) => Promise<unknown>;
  children?: ReactNode;
  limparAoEnviar?: boolean;
  envioDesabilitado?: boolean;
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
    if (emEnvio.current || envioDesabilitado) return;
    emEnvio.current = true;
    const form = e.currentTarget;
    setOcupado(true);
    setErro("");
    try {
      const dados = new FormData(form);
      for (const c of campos) {
        if (!monetario(c) && !decimal(c)) continue;
        const texto = String(dados.get(c.nome) ?? "");
        if (!texto.trim() && c.opcional) {
          dados.set(c.nome, "");
          continue;
        }
        try {
          const centavos = monetario(c) ? lerReais(texto) : null;
          const valor = centavos === null ? lerDecimal(texto) : centavos / 100;
          if ((c.min !== undefined && valor < c.min) || (c.max !== undefined && valor > c.max))
            throw new Error("Valor fora dos limites permitidos.");
          dados.set(
            c.nome,
            centavos === null
              ? valor.toFixed(2)
              : `${Math.floor(centavos / 100)}.${String(centavos % 100).padStart(2, "0")}`,
          );
        } catch (e) {
          const campo = form.elements.namedItem(c.nome);
          if (campo instanceof HTMLInputElement) campo.focus();
          throw new Error(`${c.rotulo} — ${e instanceof Error ? e.message : "Valor inválido."}`);
        }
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
              type={monetario(c) || decimal(c) ? "text" : (c.tipo ?? "text")}
              inputMode={monetario(c) || decimal(c) ? "decimal" : undefined}
              onBlur={
                monetario(c) || decimal(c)
                  ? (e) => {
                      if (!e.currentTarget.value) return;
                      try {
                        e.currentTarget.value = formatarCampo(c, e.currentTarget.value);
                      } catch {
                        /* A submissão informa o erro sem alterar a entrada. */
                      }
                    }
                  : undefined
              }
              accept={c.tipo === "file" ? "application/pdf,.pdf" : undefined}
              required={!c.opcional}
              defaultValue={c.valor ? formatarCampo(c, c.valor) : c.valor}
              min={c.tipo === "number" ? c.min : undefined}
              max={c.tipo === "number" ? c.max : undefined}
              minLength={c.tipo !== "number" && !decimal(c) ? c.min : undefined}
              maxLength={monetario(c) || decimal(c) ? 30 : c.tipo !== "number" ? (c.max ?? 200) : undefined}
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
      <button className="portal-botao" disabled={ocupado || envioDesabilitado} type="submit">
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
