import { diffLines } from "diff";
import { AlertTriangle, CheckCircle2, OctagonAlert } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { type api, mensagemErro } from "../../lib/api";

export type Painel = Awaited<ReturnType<typeof api.ia.painel.query>>;
export type Rota = Awaited<ReturnType<typeof api.ia.rotas.query>>[number];
export type Provedor = Awaited<ReturnType<typeof api.ia.provedores.query>>[number];
export interface Alvo {
  provedorId: string;
  modeloId: string;
}

export const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
export const inteiro = (n: number) => n.toLocaleString("pt-BR");
export const pct = (f: number) => `${(f * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
export const ms = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : v >= 1000
      ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s`
      : `${v} ms`;
export const dataHora = (v: string | number) =>
  new Date(v).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
/** Autor gravado como id do usuário: mostra a forma curta. */
export const quem = (id: string | null | undefined) =>
  !id ? "—" : /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(id) ? `usuário ${id.slice(0, 8)}` : id;
export const alvoTexto = (a: Alvo | null | undefined) => (a ? `${a.provedorId}/${a.modeloId}` : "—");

const NOME_TAREFA: Record<string, string> = {
  atendimento_whatsapp: "Atendimento no WhatsApp",
  copiloto: "Copiloto da diretoria",
  leitura_documentos: "Leitura de documentos",
  redacao_anuncio: "Redação de anúncios",
  parecer_credito: "Parecer de crédito",
};
export const nomeTarefa = (t: string) => NOME_TAREFA[t] ?? t;

/** Executa uma ação da tela com estado de ocupado e mensagem de erro. */
export function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  async function executar<T>(f: () => Promise<T>, sucesso?: string): Promise<T | undefined> {
    setOcupado(true);
    setErro(null);
    setOk(null);
    try {
      const r = await f();
      if (sucesso) setOk(sucesso);
      return r;
    } catch (e) {
      setErro(mensagemErro(e));
      return undefined;
    } finally {
      setOcupado(false);
    }
  }
  const avisos = (
    <>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {ok && (
        <p className="cer-ok" role="status">
          <CheckCircle2 aria-hidden="true" /> {ok}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

/** Estado vazio com explicação do que falta configurar. */
export function Vazio({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="cer-vazio">
      <strong>{titulo}</strong>
      <div>{children}</div>
    </div>
  );
}

export function Selo({ tipo, children }: { tipo?: "ok" | "aviso" | "alerta" | "neutro"; children: ReactNode }) {
  return <span className={`cer-selo ${tipo ?? "neutro"}`}>{children}</span>;
}

/** Diff linha a linha (jsdiff), com + e − além da cor para não depender só dela. */
export function DiffTexto({ antes, depois, rotulos }: { antes: string; depois: string; rotulos?: [string, string] }) {
  const partes = diffLines(antes, depois);
  const mudou = partes.some((p) => p.added || p.removed);
  return (
    <figure className="cer-diff">
      {rotulos && (
        <figcaption>
          <span className="rem">− {rotulos[0]}</span> <span className="add">+ {rotulos[1]}</span>
        </figcaption>
      )}
      {!mudou ? (
        <p className="grupo-ajuda">Sem diferença de texto.</p>
      ) : (
        <pre>
          {partes.flatMap((p, i) =>
            p.value
              .replace(/\n$/, "")
              .split("\n")
              .map((linha, j) => (
                <span key={`${i.toString()}-${j.toString()}`} className={p.added ? "add" : p.removed ? "rem" : "igual"}>
                  {p.added ? "+ " : p.removed ? "− " : "  "}
                  {linha}
                  {"\n"}
                </span>
              )),
          )}
        </pre>
      )}
    </figure>
  );
}

/** Medidor de gasto × limite: ícone e texto além da cor. */
export function Medidor({
  rotulo,
  gasto,
  limite,
  alerta,
}: {
  rotulo: string;
  gasto: number;
  limite: number;
  alerta: "atencao" | "estourado" | null;
}) {
  const fracao = limite > 0 ? gasto / limite : 0;
  return (
    <div className={`cer-medidor ${alerta ?? ""}`}>
      <div className="cer-medidor-topo">
        <strong>{rotulo}</strong>
        <span className="num">
          {reais(gasto)} de {reais(limite)}
        </span>
      </div>
      <meter
        className="so-leitor"
        aria-label={`Gasto de ${rotulo} no mês`}
        min={0}
        max={limite}
        high={limite * 0.8}
        value={Math.min(gasto, limite)}
      >
        {pct(fracao)} do limite
      </meter>
      <div className="cer-medidor-barra" aria-hidden="true">
        <span style={{ width: `${Math.min(100, fracao * 100)}%` }} />
        <i style={{ left: "80%" }} />
      </div>
      {alerta && (
        <p className="cer-medidor-alerta">
          {alerta === "estourado" ? <OctagonAlert aria-hidden="true" /> : <AlertTriangle aria-hidden="true" />}
          {alerta === "estourado"
            ? "Limite atingido: as chamadas deste provedor passam para a reserva."
            : `Atenção: ${pct(fracao)} do limite do mês.`}
        </p>
      )}
    </div>
  );
}

/** Escolha de modelo: provedor cadastrado + modelo (com sugestões das rotas). */
export function EscolherAlvo({
  provedores,
  sugestoes,
  valor,
  aoMudar,
  rotulo,
  opcional,
}: {
  provedores: { id: string; nome: string }[];
  sugestoes: string[];
  valor: Alvo | null;
  aoMudar: (a: Alvo | null) => void;
  rotulo: string;
  opcional?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="cer-alvo">
      <legend>{rotulo}</legend>
      <label htmlFor={`${id}-p`}>
        Provedor
        <select
          id={`${id}-p`}
          value={valor?.provedorId ?? ""}
          onChange={(e) =>
            aoMudar(e.target.value ? { provedorId: e.target.value, modeloId: valor?.modeloId ?? "" } : null)
          }
        >
          {opcional && <option value="">Nenhum</option>}
          {!opcional && !valor && <option value="">Escolha…</option>}
          {provedores.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nome}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={`${id}-m`}>
        Modelo
        <input
          id={`${id}-m`}
          list={`${id}-l`}
          value={valor?.modeloId ?? ""}
          disabled={!valor}
          onChange={(e) => valor && aoMudar({ ...valor, modeloId: e.target.value })}
        />
        <datalist id={`${id}-l`}>
          {sugestoes.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      </label>
    </fieldset>
  );
}

/** Modelos já usados nas rotas, para sugerir no campo de modelo. */
export function modelosConhecidos(rotas: Rota[]): string[] {
  return [
    ...new Set(rotas.flatMap((r) => [r.principal.modeloId, r.reserva?.modeloId].filter((m): m is string => !!m))),
  ];
}

/** Alvos das rotas (principal e reserva), sem repetição. */
export function alvosConhecidos(rotas: Rota[]): Alvo[] {
  const vistos = new Map<string, Alvo>();
  for (const r of rotas)
    for (const a of [r.principal, r.reserva])
      if (a) vistos.set(`${a.provedorId}/${a.modeloId}`, { provedorId: a.provedorId, modeloId: a.modeloId });
  return [...vistos.values()];
}
