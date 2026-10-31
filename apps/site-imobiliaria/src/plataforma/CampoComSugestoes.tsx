import { useEffect, useId, useState } from "react";

/** A seleção ajuda a preencher; valores digitados não são perdidos por falta de opção no catálogo. */
export default function CampoComSugestoes({
  rotulo,
  valor,
  opcoes,
  aoMudar,
  maxLength = 200,
  required = false,
  minLength,
  multiple = false,
}: {
  rotulo: string;
  valor: string;
  opcoes: string[];
  aoMudar: (valor: string) => void;
  maxLength?: number;
  required?: boolean;
  minLength?: number;
  multiple?: boolean;
}) {
  const id = useId();
  const [digitado, setDigitado] = useState(valor);
  // Preserva a vírgula durante a digitação, mesmo quando o domínio normaliza a lista.
  useEffect(() => {
    const normalizar = (s: string) =>
      s
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean)
        .join(",");
    if (multiple && normalizar(valor) !== normalizar(digitado)) setDigitado(valor);
  }, [valor, digitado, multiple]);
  const lista = [...new Set(opcoes.map((s) => s.trim()).filter(Boolean))];
  return (
    <div className="c360-campo-sugestoes">
      <label htmlFor={id}>{rotulo}</label>
      <input
        id={id}
        value={multiple ? digitado : valor}
        onChange={(e) => {
          setDigitado(e.target.value);
          aoMudar(e.target.value);
        }}
        maxLength={maxLength}
        required={required}
        minLength={minLength}
        aria-describedby={`${id}-ajuda`}
      />
      {lista.length > 0 && (
        <select
          aria-label={`Sugestões para ${rotulo}`}
          value=""
          onChange={(e) => {
            if (!e.target.value) return;
            aoMudar(
              multiple
                ? [
                    ...new Set([
                      ...valor
                        .split(",")
                        .map((v) => v.trim())
                        .filter(Boolean),
                      e.target.value,
                    ]),
                  ].join(", ")
                : e.target.value,
            );
          }}
        >
          <option value="">{multiple ? "Adicionar uma opção…" : "Escolher uma sugestão…"}</option>
          {lista.map((v) => (
            <option value={v} key={v}>
              {v}
            </option>
          ))}
        </select>
      )}
      <small id={`${id}-ajuda`}>
        {lista.length
          ? "Escolha uma sugestão ou digite o valor."
          : "Sem sugestões cadastradas. Digite o valor informado."}
        {multiple && " Separe vários valores por vírgula."}
      </small>
    </div>
  );
}
