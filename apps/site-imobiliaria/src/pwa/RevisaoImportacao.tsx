import { useState } from "react";
import {
  type CamposImportados,
  type extrairPreviaFicha,
  selecionarCamposFicha,
  sugestoesFicha,
} from "../lib/importar-ficha";

type Previa = ReturnType<typeof extrairPreviaFicha>;

export default function RevisaoImportacao({
  previa,
  atual,
  aplicar,
  descartar,
  sugerirObjetivo = false,
  rotulo = "Prévia da importação",
  acao = "Aplicar campos revisados ao formulário",
}: {
  previa: Previa;
  atual: CamposImportados;
  aplicar: (campos: CamposImportados) => void;
  descartar: () => void;
  sugerirObjetivo?: boolean;
  rotulo?: string;
  acao?: string;
}) {
  const sugestoes = sugestoesFicha(previa, atual);
  const [escolhas, setEscolhas] = useState<{ previa: Previa; campos: Set<string> }>();
  const campos =
    escolhas?.previa === previa
      ? escolhas.campos
      : new Set(
          sugestoes.filter((s) => !s.preenchido || (sugerirObjetivo && s.campo === "objetivo")).map((s) => s.campo),
        );
  return (
    <section className="revisao-digitalizacao" aria-label={rotulo}>
      <h4>Campos encontrados</h4>
      {sugestoes.length ? (
        <>
          <p>Confira a leitura. Para substituir um valor preenchido, selecione o campo correspondente.</p>
          <ul>
            {sugestoes.map((s) => (
              <li key={s.campo}>
                <label>
                  <input
                    type="checkbox"
                    checked={campos.has(s.campo)}
                    onChange={(e) => {
                      const selecionados = new Set(campos);
                      if (e.target.checked) selecionados.add(s.campo);
                      else selecionados.delete(s.campo);
                      setEscolhas({ previa, campos: selecionados });
                    }}
                  />
                  <span>
                    {s.trecho}
                    {s.preenchido && <small>Valor atual · {String(s.existente)}</small>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p>Nenhum campo preenchido reconhecido. Use o texto como referência e complete os dados manualmente.</p>
      )}
      <div className="pwa-acoes">
        {!!sugestoes.length && (
          <button
            type="button"
            disabled={!campos.size}
            onClick={() => aplicar(selecionarCamposFicha(previa.campos, campos))}
          >
            {acao}
          </button>
        )}
        <button type="button" onClick={descartar}>
          Descartar prévia
        </button>
      </div>
    </section>
  );
}
