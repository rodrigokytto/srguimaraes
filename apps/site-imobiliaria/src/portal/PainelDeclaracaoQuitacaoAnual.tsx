import { useCallback, useEffect, useState } from "react";
import "../plataforma/operacao/operacao.css";

/**
 * Declaração anual de quitação de débitos (Lei 12.007/2009), a partir das cobranças do Portal. Só é emitida
 * quando todas as cobranças do cliente com vencimento no ano estão pagas; senão, mostra o que está em aberto.
 */

interface Quitacao {
  ano: number;
  cobrancasNoAno: number;
  quitado: boolean;
  emAberto: { referencia: string; vencimento: string; valor: number }[];
  contratos: string[];
  emitidaEm: string;
}

interface Props {
  clienteNome: string;
}

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function PainelDeclaracaoQuitacaoAnual({ clienteNome }: Props) {
  const [ano, setAno] = useState(new Date().getFullYear() - 1);
  const [q, setQ] = useState<Quitacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const r = await fetch(`/api/cliente/quitacao-anual?ano=${ano}`, { credentials: "same-origin" });
      const j = (await r.json()) as Quitacao & { ok?: boolean; erro?: string };
      if (!r.ok || j.ok === false) {
        setErro(j.erro ?? "Não foi possível consultar.");
        setQ(null);
        return;
      }
      setErro(null);
      setQ(j);
    } catch {
      setErro("Sem conexão.");
    }
  }, [ano]);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Declaração anual de quitação</h1>
          <p>Lei 12.007/2009 · emitida só quando não há débito com vencimento no ano.</p>
        </div>
        <label>
          Ano{" "}
          <input
            type="number"
            min={2000}
            max={2100}
            value={ano}
            onChange={(e) => setAno(Number(e.target.value))}
            style={{ width: 90 }}
          />
        </label>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {q && q.cobrancasNoAno === 0 && <div className="op-vazio">Nenhuma cobrança com vencimento em {q.ano}.</div>}
      {q && q.cobrancasNoAno > 0 && !q.quitado && (
        <div className="op-aviso info">
          Ainda há {q.emAberto.length} cobrança(s) em aberto em {q.ano}; a declaração sai depois da quitação.
          <ul>
            {q.emAberto.map((x) => (
              <li key={`${x.referencia}-${x.vencimento}`}>
                {x.referencia} · vencimento {new Date(`${x.vencimento}T12:00:00`).toLocaleDateString("pt-BR")} ·{" "}
                {brl(x.valor)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {q?.quitado && (
        <section className="op-cartao">
          <h2>Declaração de quitação anual de débitos — {q.ano}</h2>
          <p>
            Declaramos, nos termos da Lei 12.007/2009, que {clienteNome} quitou todas as cobranças com vencimento em{" "}
            {q.ano} referentes ao(s) contrato(s) {q.contratos.join(", ")}.
          </p>
          <p className="op-vazio">
            Emitida em {new Date(q.emitidaEm).toLocaleString("pt-BR")} a partir dos registros do Portal.
          </p>
          <div className="op-acoes">
            <button type="button" className="op-botao sec" onClick={() => window.print()}>
              Imprimir
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
