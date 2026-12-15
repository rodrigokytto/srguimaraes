import { AlertTriangle, CloudRain, Droplets, RefreshCw, Sun, Thermometer, Wind } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchPainel } from "../lib/api";

export interface DiaClima {
  data: string;
  chuvaMm: number;
  probabilidadePct: number | null;
  descricao: string;
  tMaxC: number | null;
  tMinC: number | null;
  ventoMaxKmh: number | null;
  risco: "baixo" | "atencao" | "alto";
}

export interface PrevisaoObra {
  disponivel: boolean;
  cidade: string;
  uf: string;
  fonte: "open-meteo" | "cache" | "indisponivel";
  dias: DiaClima[];
  resumo: { chuvaSemanaMm: number; diasRiscoAlto: number; diasAtencao: number; primeiraChuvaEm: string | null };
  motivo?: string;
}

export interface ObraClima {
  id: string;
  codigo?: string | null;
  nome: string;
  status?: string | null;
  previsao: PrevisaoObra;
  riscoObra: "baixo" | "atencao" | "alto";
}

export interface ServicoClima {
  id: string;
  nome: string;
  chuvaMaximaMm: number;
  diasNecessarios: number;
  motivo: string;
}

export interface RespostaClima {
  ok: boolean;
  geradoEm?: string;
  total?: number;
  riscoAlto?: number;
  atencao?: number;
  obras?: ObraClima[];
  servicos?: ServicoClima[];
  erro?: string;
}

const RISCO: Record<string, { texto: string; classe: string }> = {
  alto: { texto: "Chuva forte", classe: "risco-alto" },
  atencao: { texto: "Atenção", classe: "risco-atencao" },
  baixo: { texto: "Tempo bom", classe: "risco-baixo" },
};

/** Dias recomendados para o serviço (chuva ≤ limite e sem risco alto). */
export function janelaServico(
  servico: ServicoClima | undefined,
  dias: DiaClima[],
): { inicio: string; fim: string } | null {
  if (!servico || !dias.length) return null;
  const aptos = dias.filter((d) => d.chuvaMm <= servico.chuvaMaximaMm && d.risco !== "alto");
  for (let i = 0; i + servico.diasNecessarios <= aptos.length; i++) {
    const janela = aptos.slice(i, i + servico.diasNecessarios);
    const idx = dias.indexOf(janela[0] as DiaClima);
    const seq = dias.slice(idx, idx + servico.diasNecessarios);
    if (seq.length === servico.diasNecessarios && seq.every((d) => aptos.includes(d))) {
      return { inicio: seq[0]!.data, fim: seq[seq.length - 1]!.data };
    }
  }
  return null;
}

export const diaCurto = (iso: string) => {
  const [, m, d] = iso.split("-");
  return d && m ? `${d}/${m}` : iso;
};

async function carregar(servico: string): Promise<{ clima: RespostaClima; servicos: ServicoClima[] }> {
  const q = servico ? `?servico=${encodeURIComponent(servico)}` : "";
  const [clima, cat] = await Promise.all([
    fetchPainel<RespostaClima>(`/api/construtora/clima/obras${q}`),
    fetchPainel<{ servicos: ServicoClima[] }>("/api/construtora/clima/servicos"),
  ]);
  if (!clima || clima.ok === false || !Array.isArray(clima.obras)) {
    throw new Error(clima?.erro || "Resposta incompleta do servidor de clima.");
  }
  return { clima, servicos: cat?.servicos ?? [] };
}

export function SecaoClimaObrasConstrutora() {
  const [clima, setClima] = useState<RespostaClima | null>(null);
  const [servicos, setServicos] = useState<ServicoClima[]>([]);
  const [servico, setServico] = useState<string>("concretagem");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const atualizar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const r = await carregar(servico);
      setClima(r.clima);
      setServicos(r.servicos);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao carregar o clima.");
    } finally {
      setCarregando(false);
    }
  }, [servico]);

  useEffect(() => {
    void atualizar();
  }, [atualizar]);

  const servicoAtual = useMemo(() => servicos.find((s) => s.id === servico), [servicos, servico]);
  const obras = clima?.obras ?? [];

  if (carregando && !clima) {
    return (
      <div className="auto-constr-vazio" role="status">
        <RefreshCw className="girando" size={24} aria-hidden="true" />
        <strong>Carregando previsão das obras…</strong>
      </div>
    );
  }
  if (erro && !clima) {
    return (
      <div className="auto-constr-vazio" role="alert">
        <AlertTriangle size={24} aria-hidden="true" />
        <strong>{erro}</strong>
        <button type="button" onClick={() => void atualizar()}>
          Tentar novamente
        </button>
      </div>
    );
  }

  return (
    <section className="clima-obras" aria-label="Clima das obras">
      <header className="clima-obras-topo">
        <div className="clima-obras-indicadores">
          <span className="clima-pill risco-alto">
            <CloudRain size={14} aria-hidden="true" /> {clima?.riscoAlto ?? 0} com chuva forte
          </span>
          <span className="clima-pill risco-atencao">
            <AlertTriangle size={14} aria-hidden="true" /> {clima?.atencao ?? 0} em atenção
          </span>
          <span className="clima-pill">{clima?.total ?? 0} obras ativas</span>
        </div>
        <label className="clima-servico">
          Janela para
          <select value={servico} onChange={(e) => setServico(e.target.value)}>
            {servicos.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nome}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="plat-botao sec peq" onClick={() => void atualizar()} disabled={carregando}>
          <RefreshCw size={14} className={carregando ? "girando" : undefined} aria-hidden="true" /> Atualizar
        </button>
      </header>

      {servicoAtual && <p className="clima-obras-regra">{servicoAtual.motivo}</p>}

      {obras.length === 0 ? (
        <div className="auto-constr-vazio">
          <Sun size={28} aria-hidden="true" />
          <strong>Nenhuma obra ativa para prever.</strong>
          <span>Obras planejadas, em andamento ou paralisadas aparecem aqui.</span>
        </div>
      ) : (
        <div className="clima-obras-grade">
          {obras.map((o) => {
            const p = o.previsao;
            const janela = janelaServico(servicoAtual, p.dias);
            return (
              <article key={o.id} className={`clima-obra ${RISCO[o.riscoObra]?.classe ?? ""}`}>
                <header>
                  <div>
                    <strong>{o.nome}</strong>
                    <span>
                      {o.codigo ? `${o.codigo} · ` : ""}
                      {p.cidade}/{p.uf}
                    </span>
                  </div>
                  <span className={`clima-risco ${RISCO[o.riscoObra]?.classe ?? ""}`}>
                    {RISCO[o.riscoObra]?.texto ?? "—"}
                  </span>
                </header>
                {!p.disponivel ? (
                  <p className="clima-indisponivel">{p.motivo ?? "Previsão indisponível."}</p>
                ) : (
                  <>
                    <ol className="clima-dias" aria-label={`Previsão de 7 dias em ${p.cidade}`}>
                      {p.dias.map((d) => (
                        <li
                          key={d.data}
                          className={RISCO[d.risco]?.classe}
                          title={`${d.descricao} · ${d.chuvaMm} mm · ${d.probabilidadePct ?? "n/d"}%`}
                        >
                          <span className="clima-dia-data">{diaCurto(d.data)}</span>
                          <span className="clima-dia-chuva">
                            <Droplets size={11} aria-hidden="true" /> {d.chuvaMm.toFixed(0)}
                          </span>
                          <span className="clima-dia-temp">
                            <Thermometer size={11} aria-hidden="true" /> {d.tMaxC ?? "–"}°
                          </span>
                          {d.ventoMaxKmh !== null && d.ventoMaxKmh >= 40 && (
                            <span className="clima-dia-vento">
                              <Wind size={11} aria-hidden="true" /> {d.ventoMaxKmh.toFixed(0)}
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                    <footer>
                      <span>
                        Chuva na semana: <b>{p.resumo.chuvaSemanaMm.toFixed(0)} mm</b>
                      </span>
                      <span>
                        Janela:{" "}
                        <b>
                          {janela
                            ? janela.inicio === janela.fim
                              ? diaCurto(janela.inicio)
                              : `${diaCurto(janela.inicio)}–${diaCurto(janela.fim)}`
                            : "sem janela seca em 7 dias"}
                        </b>
                      </span>
                      {p.fonte === "cache" && <span className="clima-cache">previsão em cache</span>}
                    </footer>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default SecaoClimaObrasConstrutora;
