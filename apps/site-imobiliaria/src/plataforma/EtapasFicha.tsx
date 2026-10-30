import { Children, cloneElement, isValidElement, type ReactNode, useEffect, useRef, useState } from "react";
export default function EtapasFicha({ children, resumo }: { children: ReactNode; resumo: string[] }) {
  const [modo, setModo] = useState(() => {
      try {
        return localStorage.getItem("casanova-ficha-etapas") === "1";
      } catch {
        return false;
      }
    }),
    [atual, setAtual] = useState(0),
    [aviso, setAviso] = useState("");
  const raiz = useRef<HTMLDivElement>(null);
  const itens = Children.toArray(children),
    campos = itens.filter((c) => isValidElement(c) && c.type === "fieldset");
  const nomes = campos.map((c) => {
    if (!isValidElement<{ children?: ReactNode }>(c)) return "Preenchimento";
    const legenda = Children.toArray(c.props.children).find((l) => isValidElement(l) && l.type === "legend");
    return isValidElement<{ children?: ReactNode }>(legenda) ? legenda.props.children : "Preenchimento";
  });
  const indice = Math.min(atual, campos.length);
  useEffect(() => {
    const form = raiz.current?.closest("form");
    if (!form) return;
    const anterior = form.noValidate;
    form.noValidate = modo && indice < campos.length;
    const revisar = (e: SubmitEvent) => {
      if (modo && indice < campos.length) {
        e.preventDefault();
        e.stopPropagation();
        setAtual(campos.length);
        setAviso("Confira a revisão completa e toque novamente em Salvar ficha revisada para gravar no CRM.");
        raiz.current?.scrollIntoView({ block: "start" });
      }
    };
    form.addEventListener("submit", revisar, true);
    return () => {
      form.noValidate = anterior;
      form.removeEventListener("submit", revisar, true);
    };
  }, [modo, indice, campos.length]);
  let posicao = -1;
  return (
    <div className="ficha-etapas" ref={raiz}>
      <button
        type="button"
        onClick={() => {
          const novo = !modo;
          setModo(novo);
          setAtual(0);
          try {
            localStorage.setItem("casanova-ficha-etapas", novo ? "1" : "0");
          } catch {
            /* Preferência vale nesta tela. */
          }
        }}
      >
        {modo ? "Mostrar ficha inteira" : "Preencher ficha por etapas"}
      </button>
      {modo && (
        <nav aria-label="Etapas de preenchimento da ficha">
          {nomes.map((n, i) => (
            <button
              type="button"
              key={String(n)}
              aria-current={indice === i ? "step" : undefined}
              onClick={() => setAtual(i)}
            >
              {i + 1}. {n}
            </button>
          ))}
          <button
            type="button"
            aria-current={indice === campos.length ? "step" : undefined}
            onClick={() => setAtual(campos.length)}
          >
            Revisão completa
          </button>
        </nav>
      )}
      <div className={modo ? "ficha-etapas-layout" : undefined}>
        <div>
          {itens.map((c) => {
            if (!isValidElement<{ hidden?: boolean }>(c) || c.type !== "fieldset") return c;
            posicao++;
            return cloneElement(c, { hidden: modo && indice < campos.length && indice !== posicao });
          })}
        </div>
        {modo && (
          <aside className="pwa-painel" aria-label="Resumo da ficha">
            <h4>Resumo do atendimento</h4>
            <ul>
              {resumo.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <p>
              Confira documentos, valores, contato e próxima ação antes de gravar. Pendência não equivale a aprovação.
            </p>
          </aside>
        )}
      </div>
      {modo && (
        <div className="pwa-acoes">
          <button type="button" disabled={indice === 0} onClick={() => setAtual(indice - 1)}>
            Etapa anterior
          </button>
          <button type="button" disabled={indice === campos.length} onClick={() => setAtual(indice + 1)}>
            {indice === campos.length - 1 ? "Ir para revisão completa" : "Próxima etapa"}
          </button>
        </div>
      )}
      {aviso && <p role="status">{aviso}</p>}
    </div>
  );
}
