import { useState } from "react";
import { chamar } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Minuta da Imobiliária (item 30): o modelo de contrato da plataforma monta as cláusulas; com IA configurada, o
 * modelo propõe ajustes de redação e os guardrails conferem os dados e o texto final antes de liberar
 * (`POST /api/contratos/minutas-ia/redigir`). A tela mostra a origem (IA ou regra), os ajustes aceitos e
 * recusados e o resultado dos guardrails; sem liberação, não há texto para copiar.
 */

export interface AlertaGuardrail {
  codigo: string;
  severidade: "bloqueio" | "alerta" | "conformidade";
  mensagem: string;
}
export interface RespostaRedigirMinuta {
  origem: "ia" | "regra";
  aprovadoGuardrails: boolean;
  verificacaoPld: string;
  alertasGuardrails: AlertaGuardrail[];
  ajustesIa?: { ajustadas: number; recusadas: string[]; justificativas: string[] } | null;
  minuta: { titulo: string; texto: string } | null;
  avisos: string[];
}

const PLD: Record<string, string> = {
  sem_alerta: "PLD: sem alerta aberto no pedido",
  alerta_aberto: "PLD: há alerta aberto no pedido",
  nao_verificado: "PLD: não verificado (informe o pedido do funil)",
};

/** Lista dos alertas dos guardrails (pura). */
export function AlertasGuardrails({ alertas, aprovado }: { alertas: AlertaGuardrail[]; aprovado: boolean }) {
  return (
    <div className={`op-aviso ${aprovado ? "ok" : "erro"}`}>
      {aprovado ? "Guardrails: sem bloqueios." : "Guardrails: há bloqueios a resolver."}
      <ul>
        {alertas.map((a) => (
          <li key={a.codigo + a.mensagem}>
            <span
              className={`op-selo ${a.severidade === "bloqueio" ? "ruim" : a.severidade === "alerta" ? "alerta" : "bom"}`}
            >
              {a.severidade}
            </span>{" "}
            {a.mensagem}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Resultado da redação (puro, para teste): origem, ajustes aceitos/recusados, guardrails e o texto liberado. */
export function ResultadoMinutaIa({ r }: { r: RespostaRedigirMinuta }) {
  return (
    <section aria-label="Resultado da minuta">
      <p>
        <span className="op-selo">
          {r.origem === "ia"
            ? "Origem: IA (ajustes conferidos pelos guardrails)"
            : "Origem: regra (modelo de contrato)"}
        </span>{" "}
        <span className="op-selo">{PLD[r.verificacaoPld] ?? `PLD: ${r.verificacaoPld}`}</span>
      </p>
      {r.ajustesIa && (
        <div className="op-aviso">
          {r.ajustesIa.ajustadas} {r.ajustesIa.ajustadas === 1 ? "cláusula ajustada" : "cláusulas ajustadas"} pela IA;{" "}
          {r.ajustesIa.recusadas.length} {r.ajustesIa.recusadas.length === 1 ? "ajuste recusado" : "ajustes recusados"}.
          {r.ajustesIa.recusadas.length > 0 && (
            <ul>
              {r.ajustesIa.recusadas.map((x) => (
                <li key={x}>Recusado: {x}</li>
              ))}
            </ul>
          )}
          {r.ajustesIa.justificativas.length > 0 && (
            <ul>
              {r.ajustesIa.justificativas.map((x) => (
                <li key={x}>Justificativa: {x}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {r.avisos.map((a) => (
        <div key={a} className="op-aviso">
          {a}
        </div>
      ))}
      <AlertasGuardrails alertas={r.alertasGuardrails} aprovado={r.aprovadoGuardrails} />
      {r.minuta ? (
        <>
          <h3>{r.minuta.titulo}</h3>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 13 }}>{r.minuta.texto}</pre>
        </>
      ) : (
        <div className="op-aviso erro">Minuta não liberada: nenhum texto até resolver os bloqueios.</div>
      )}
    </section>
  );
}

export function RedigirMinutaImobiliaria() {
  const [minuta, setMinuta] = useState({
    tipoMinuta: "locacao_residencial",
    locadorOuVendedor: "",
    locatarioOuComprador: "",
    imovelCodigo: "",
    valorPrincipal: "",
    garantias: [] as string[],
    estadoCivilVendedor: "",
    regimeSeparacaoAbsoluta: false,
    outorgaConjugalPresente: false,
    multaRescisoriaMeses: "",
    leadId: "",
  });
  const [conferencia, setConferencia] = useState<{
    aprovadoGuardrails: boolean;
    verificacaoPld: string;
    alertasGuardrails: AlertaGuardrail[];
  } | null>(null);
  const [resultado, setResultado] = useState<RespostaRedigirMinuta | null>(null);
  const [redigindo, setRedigindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const corpo = () => ({
    tipoMinuta: minuta.tipoMinuta,
    locadorOuVendedor: minuta.locadorOuVendedor,
    locatarioOuComprador: minuta.locatarioOuComprador,
    imovelCodigo: minuta.imovelCodigo,
    valorPrincipal: Number(minuta.valorPrincipal.replace(/\./g, "").replace(",", ".")),
    garantiasLocaticias: minuta.garantias,
    ...(minuta.estadoCivilVendedor ? { estadoCivilVendedor: minuta.estadoCivilVendedor } : {}),
    regimeSeparacaoAbsoluta: minuta.regimeSeparacaoAbsoluta,
    outorgaConjugalPresente: minuta.outorgaConjugalPresente,
    ...(minuta.multaRescisoriaMeses ? { multaRescisoriaMeses: Number(minuta.multaRescisoriaMeses) } : {}),
    ...(minuta.leadId ? { leadId: minuta.leadId } : {}),
  });

  const conferir = async () => {
    const r = await chamar<{
      aprovadoGuardrails: boolean;
      verificacaoPld: string;
      alertasGuardrails: AlertaGuardrail[];
    }>("/api/contratos/minutas-ia/validar-guardrails", { corpo: corpo() });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setConferencia(r.dados);
  };

  const redigir = async () => {
    setRedigindo(true);
    const r = await chamar<RespostaRedigirMinuta>("/api/contratos/minutas-ia/redigir", { corpo: corpo() });
    setRedigindo(false);
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setConferencia(null);
    setResultado(r.dados);
  };

  const locacao = minuta.tipoMinuta.startsWith("locacao");

  return (
    <section className="op-cartao">
      <h2>Minuta da imobiliária</h2>
      {erro && <div className="op-aviso erro">{erro}</div>}
      <form
        className="op-form"
        onSubmit={(e) => {
          e.preventDefault();
          void conferir();
        }}
      >
        <label>
          Tipo
          <select value={minuta.tipoMinuta} onChange={(e) => setMinuta({ ...minuta, tipoMinuta: e.target.value })}>
            <option value="locacao_residencial">Locação residencial</option>
            <option value="locacao_comercial">Locação comercial</option>
            <option value="compra_venda">Compra e venda</option>
            <option value="administracao">Administração</option>
            <option value="exclusividade">Exclusividade</option>
          </select>
        </label>
        <label>
          {locacao ? "Locador" : "Vendedor/contratante"}
          <input
            required
            value={minuta.locadorOuVendedor}
            onChange={(e) => setMinuta({ ...minuta, locadorOuVendedor: e.target.value })}
          />
        </label>
        <label>
          {locacao ? "Locatário" : "Comprador/contratado"}
          <input
            required
            value={minuta.locatarioOuComprador}
            onChange={(e) => setMinuta({ ...minuta, locatarioOuComprador: e.target.value })}
          />
        </label>
        <label>
          Imóvel
          <input
            required
            value={minuta.imovelCodigo}
            onChange={(e) => setMinuta({ ...minuta, imovelCodigo: e.target.value })}
          />
        </label>
        <label>
          Pedido do funil (id, para a verificação PLD)
          <input value={minuta.leadId} onChange={(e) => setMinuta({ ...minuta, leadId: e.target.value.trim() })} />
        </label>
        <label>
          Valor (R$)
          <input
            required
            inputMode="decimal"
            value={minuta.valorPrincipal}
            onChange={(e) => setMinuta({ ...minuta, valorPrincipal: e.target.value })}
          />
        </label>
        {locacao ? (
          <>
            <label>
              Garantias
              <select
                multiple
                value={minuta.garantias}
                onChange={(e) =>
                  setMinuta({ ...minuta, garantias: Array.from(e.target.selectedOptions).map((o) => o.value) })
                }
              >
                <option value="fiador">Fiador</option>
                <option value="caucao">Caução</option>
                <option value="seguro_fianca">Seguro-fiança</option>
                <option value="titulo_capitalizacao">Título de capitalização</option>
              </select>
            </label>
            <label>
              Multa rescisória (aluguéis)
              <input
                inputMode="decimal"
                value={minuta.multaRescisoriaMeses}
                onChange={(e) => setMinuta({ ...minuta, multaRescisoriaMeses: e.target.value })}
              />
            </label>
          </>
        ) : (
          <>
            <label>
              Estado civil do vendedor
              <input
                value={minuta.estadoCivilVendedor}
                onChange={(e) => setMinuta({ ...minuta, estadoCivilVendedor: e.target.value })}
              />
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={minuta.regimeSeparacaoAbsoluta}
                  onChange={(e) => setMinuta({ ...minuta, regimeSeparacaoAbsoluta: e.target.checked })}
                />{" "}
                Separação absoluta de bens
              </span>
            </label>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={minuta.outorgaConjugalPresente}
                  onChange={(e) => setMinuta({ ...minuta, outorgaConjugalPresente: e.target.checked })}
                />{" "}
                Outorga do cônjuge presente
              </span>
            </label>
          </>
        )}
        <div className="op-acoes">
          <button type="submit" className="op-botao secundario">
            Conferir guardrails
          </button>
          <button type="button" className="op-botao" disabled={redigindo} onClick={() => void redigir()}>
            {redigindo ? "Redigindo…" : "Redigir minuta"}
          </button>
        </div>
      </form>
      {conferencia && (
        <AlertasGuardrails alertas={conferencia.alertasGuardrails} aprovado={conferencia.aprovadoGuardrails} />
      )}
      {resultado && <ResultadoMinutaIa r={resultado} />}
    </section>
  );
}

export default RedigirMinutaImobiliaria;
