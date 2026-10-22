import { Cpu, RefreshCw, Server } from "lucide-react";
import { useState } from "react";
import { api } from "../../lib/api";
import { useCarregar } from "../../lib/marca";
import { Carregando, Erro } from "../comum";
import { dataHora, inteiro, ms, reais, Selo, useAcao, Vazio } from "./base";

function Saude() {
  const [forcar, setForcar] = useState(0);
  const r = useCarregar(() => api.ia.modelos.saude.query({ forcar: forcar > 0 }), [forcar]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando os servidores…" />;
  const f = r.dados;
  return (
    <section className="grupo-cartao" aria-labelledby="cer-saude">
      <div className="grupo-topo">
        <h2 id="cer-saude">
          <Server aria-hidden="true" size={18} /> Servidores e GPU
        </h2>
        <button type="button" className="plat-botao sec peq" onClick={() => setForcar((n) => n + 1)}>
          <RefreshCw aria-hidden="true" /> Consultar agora
        </button>
      </div>
      {!f.configurado ? (
        <Vazio titulo="Nenhum servidor próprio configurado">
          A sondagem usa só endereços do ambiente: <code>IA_COMPATIVEL_URL</code>, <code>IA_GUARDA_URL</code> e demais
          serviços (rota /health), <code>IA_METRICAS_VLLM</code> (métricas do vLLM), <code>IA_METRICAS_DCGM</code>{" "}
          (dcgm-exporter) e <code>IA_LLAMA_SWAP_URL</code>. Guia em docs/IA-LOCAL.md.
        </Vazio>
      ) : (
        <>
          <p className="grupo-ajuda">Consulta de {dataHora(f.em)} (guardada por 15 s).</p>
          {f.servidores.length > 0 && (
            <ul className="cer-lista">
              {f.servidores.map((s) => (
                <li key={s.id}>
                  <Selo tipo={s.ok ? "ok" : "alerta"}>{s.ok ? "no ar" : "fora do ar"}</Selo> <strong>{s.nome}</strong>{" "}
                  <span className="grupo-ajuda">
                    {s.status !== null && `HTTP ${s.status} · `}
                    {ms(s.ms)}
                    {s.erro && ` · ${s.erro}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {f.vllm.length > 0 && (
            <div className="otica-tabela-rolagem">
              <table className="otica-tabela">
                <caption className="so-leitor">Métricas do vLLM</caption>
                <thead>
                  <tr>
                    <th scope="col">vLLM</th>
                    <th scope="col">Na fila</th>
                    <th scope="col">Executando</th>
                    <th scope="col">Tokens/s</th>
                    <th scope="col">TTFT p50 / p95</th>
                    <th scope="col">Cache KV</th>
                  </tr>
                </thead>
                <tbody>
                  {f.vllm.map((v) => (
                    <tr key={v.url}>
                      <th scope="row" className="mono">
                        {v.url}
                        {!v.ok && <div className="grupo-erro">{v.erro}</div>}
                      </th>
                      <td className="num">{v.fila ?? "—"}</td>
                      <td className="num">{v.executando ?? "—"}</td>
                      <td className="num">{v.tokensPorSegundo ?? "na próxima consulta"}</td>
                      <td className="num">
                        {ms(v.ttftP50Ms)} / {ms(v.ttftP95Ms)}
                      </td>
                      <td className="num">{v.cacheKvPct === null ? "—" : `${v.cacheKvPct}%`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {f.gpus.length > 0 && (
            <div className="cer-gpus">
              {f.gpus.map((g) => {
                const total = (g.memoriaUsadaMb ?? 0) + (g.memoriaLivreMb ?? 0);
                return (
                  <article key={`${g.url}-${g.gpu}`} className="cer-gpu">
                    <h3>
                      <Cpu aria-hidden="true" size={16} /> GPU {g.gpu} · {g.modelo}
                    </h3>
                    <dl>
                      <dt>Uso</dt>
                      <dd className="num">{g.usoPct === null ? "—" : `${g.usoPct}%`}</dd>
                      <dt>Memória</dt>
                      <dd className="num">
                        {g.memoriaUsadaMb === null ? "—" : `${inteiro(g.memoriaUsadaMb)} de ${inteiro(total)} MB`}
                      </dd>
                      <dt>Temperatura</dt>
                      <dd className="num">
                        {g.temperaturaC === null ? "—" : `${g.temperaturaC} °C`}{" "}
                        {g.temperaturaC !== null && g.temperaturaC >= 85 && <Selo tipo="alerta">quente</Selo>}
                      </dd>
                    </dl>
                  </article>
                );
              })}
            </div>
          )}
          {f.errosGpu.map((e) => (
            <p key={e.url} className="grupo-erro">
              dcgm-exporter {e.url}: {e.erro}
            </p>
          ))}
          {f.llamaSwap && (
            <p>
              <strong>llama-swap:</strong>{" "}
              {f.llamaSwap.ok
                ? f.llamaSwap.modelos.length
                  ? f.llamaSwap.modelos.map((m) => `${m.modelo} (${m.estado})`).join(", ")
                  : "nenhum modelo carregado"
                : `sem resposta (${f.llamaSwap.erro})`}
            </p>
          )}
          <p className="grupo-ajuda">
            Trocar o modelo de uma tarefa é feito na aba Rotas e modelos, com motivo e histórico.
          </p>
        </>
      )}
    </section>
  );
}

function Benchmarks() {
  const r = useCarregar(() => api.ia.modelos.benchmarks.query(), []);
  const [form, setForm] = useState<{
    modelo: string;
    quantizacao: string;
    ferramenta: "lm-evaluation-harness" | "lighteval" | "outro";
    tarefa: string;
    metrica: string;
    valor: string;
  }>({ modelo: "", quantizacao: "", ferramenta: "lm-evaluation-harness", tarefa: "", metrica: "", valor: "" });
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  return (
    <section className="grupo-cartao" aria-labelledby="cer-bench">
      <h2 id="cer-bench">Benchmarks</h2>
      <p className="grupo-ajuda">
        Rode o lm-evaluation-harness ou o lighteval ao trocar modelo ou quantização e registre aqui o resultado, para
        comparar.
      </p>
      {r.dados.length > 0 && (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col">Quantização</th>
                <th scope="col">Tarefa</th>
                <th scope="col">Métrica</th>
                <th scope="col">Valor</th>
                <th scope="col">Quando</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.map((b) => (
                <tr key={b.id}>
                  <th scope="row" className="mono">
                    {b.modelo}
                  </th>
                  <td>{b.quantizacao ?? "—"}</td>
                  <td>
                    {b.tarefa} <span className="grupo-ajuda">({b.ferramenta})</span>
                  </td>
                  <td>{b.metrica}</td>
                  <td className="num">{b.valor.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}</td>
                  <td>{dataHora(b.em)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          void a
            .executar(
              () =>
                api.ia.modelos.registrarBenchmark.mutate({
                  modelo: form.modelo,
                  ferramenta: form.ferramenta,
                  tarefa: form.tarefa,
                  metrica: form.metrica,
                  valor: Number(form.valor.replace(",", ".")),
                  ...(form.quantizacao ? { quantizacao: form.quantizacao } : {}),
                }),
              "Resultado registrado.",
            )
            .then((x) => x && r.recarregar());
        }}
      >
        <label>
          Modelo
          <input value={form.modelo} onChange={(e) => setForm({ ...form, modelo: e.target.value })} required />
        </label>
        <label>
          Quantização
          <input
            value={form.quantizacao}
            onChange={(e) => setForm({ ...form, quantizacao: e.target.value })}
            placeholder="Q4_K_M"
          />
        </label>
        <label>
          Ferramenta
          <select
            value={form.ferramenta}
            onChange={(e) => setForm({ ...form, ferramenta: e.target.value as typeof form.ferramenta })}
          >
            <option value="lm-evaluation-harness">lm-evaluation-harness</option>
            <option value="lighteval">lighteval</option>
            <option value="outro">outro</option>
          </select>
        </label>
        <label>
          Tarefa do benchmark
          <input value={form.tarefa} onChange={(e) => setForm({ ...form, tarefa: e.target.value })} required />
        </label>
        <label>
          Métrica
          <input
            value={form.metrica}
            onChange={(e) => setForm({ ...form, metrica: e.target.value })}
            placeholder="acc"
            required
          />
        </label>
        <label>
          Valor
          <input
            inputMode="decimal"
            value={form.valor}
            onChange={(e) => setForm({ ...form, valor: e.target.value })}
            required
          />
        </label>
        <div className="grupo-acoes inteiro">
          <button type="submit" className="plat-botao sec" disabled={a.ocupado}>
            Registrar resultado
          </button>
        </div>
        <div className="inteiro">{a.avisos}</div>
      </form>
    </section>
  );
}

function PrecosLimites() {
  const r = useCarregar(async () => {
    const [precos, limites, provedores] = await Promise.all([
      api.ia.modelos.precos.query(),
      api.ia.modelos.limites.query(),
      api.ia.provedores.query(),
    ]);
    return { precos, limites, provedores };
  }, []);
  const [preco, setPreco] = useState({ modeloId: "", entrada: "", saida: "", fonte: "" });
  const [limite, setLimite] = useState({ tipo: "provedor" as "provedor" | "empresa", id: "", nome: "", valor: "" });
  const a = useAcao();
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const centavos = (v: string) => Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100);
  return (
    <section className="grupo-cartao" aria-labelledby="cer-precos">
      <h2 id="cer-precos">Preços e limites</h2>
      <p className="grupo-ajuda">
        A tabela começa vazia de propósito: cadastre o preço com a fonte (tabela do Vertex AI na conta do GCP,
        genai-prices ou models.dev, ou o custo da GPU rateado para o modelo próprio). Sem preço, o custo aparece como
        zero.
      </p>
      {a.avisos}
      {r.dados.precos.length > 0 && (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col">Entrada / milhão</th>
                <th scope="col">Saída / milhão</th>
                <th scope="col">Fonte</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.precos.map((p) => (
                <tr key={p.modeloId}>
                  <th scope="row" className="mono">
                    {p.modeloId}
                  </th>
                  <td className="num">{reais(p.entradaPorMilhao)}</td>
                  <td className="num">{reais(p.saidaPorMilhao)}</td>
                  <td>
                    {p.fonte} <span className="grupo-ajuda">· {dataHora(p.atualizadoEm)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          void a
            .executar(
              () =>
                api.ia.modelos.salvarPreco.mutate({
                  modeloId: preco.modeloId,
                  entradaPorMilhao: centavos(preco.entrada),
                  saidaPorMilhao: centavos(preco.saida),
                  fonte: preco.fonte,
                }),
              "Preço salvo. Vale para as próximas chamadas.",
            )
            .then((x) => x && r.recarregar());
        }}
      >
        <fieldset>
          <legend>Preço por milhão de tokens (R$)</legend>
          <label>
            Modelo
            <input value={preco.modeloId} onChange={(e) => setPreco({ ...preco, modeloId: e.target.value })} required />
          </label>
          <label>
            Fonte
            <input
              value={preco.fonte}
              onChange={(e) => setPreco({ ...preco, fonte: e.target.value })}
              required
              minLength={3}
            />
          </label>
          <label>
            Entrada
            <input
              inputMode="decimal"
              value={preco.entrada}
              onChange={(e) => setPreco({ ...preco, entrada: e.target.value })}
              required
            />
          </label>
          <label>
            Saída
            <input
              inputMode="decimal"
              value={preco.saida}
              onChange={(e) => setPreco({ ...preco, saida: e.target.value })}
              required
            />
          </label>
          <div className="grupo-acoes inteiro">
            <button type="submit" className="plat-botao sec" disabled={a.ocupado}>
              Salvar preço
            </button>
          </div>
        </fieldset>
      </form>
      <h3>Limites de gasto no mês</h3>
      {r.dados.limites.length === 0 ? (
        <p className="grupo-ajuda">Nenhum limite.</p>
      ) : (
        <ul className="cer-lista">
          {r.dados.limites.map((l) => (
            <li key={`${l.tipo}:${l.id}`}>
              {l.nome} ({l.tipo}): <span className="num">{reais(l.limiteMensalCentavos)}</span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          void a
            .executar(
              () =>
                api.ia.modelos.salvarLimite.mutate({
                  tipo: limite.tipo,
                  id: limite.id,
                  nome: limite.nome || limite.id,
                  limiteMensalCentavos: centavos(limite.valor),
                }),
              "Limite salvo. O alerta aparece a partir de 80%.",
            )
            .then((x) => x && r.recarregar());
        }}
      >
        <label>
          Tipo
          <select
            value={limite.tipo}
            onChange={(e) => setLimite({ ...limite, tipo: e.target.value as "provedor" | "empresa", id: "" })}
          >
            <option value="provedor">Provedor</option>
            <option value="empresa">Empresa do grupo</option>
          </select>
        </label>
        {limite.tipo === "provedor" ? (
          <label>
            Provedor
            <select
              value={limite.id}
              onChange={(e) =>
                setLimite({
                  ...limite,
                  id: e.target.value,
                  nome: r.dados?.provedores.find((p) => p.id === e.target.value)?.nome ?? "",
                })
              }
              required
            >
              <option value="">Escolha…</option>
              {r.dados.provedores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            Identificador da empresa
            <input value={limite.id} onChange={(e) => setLimite({ ...limite, id: e.target.value })} required />
          </label>
        )}
        <label>
          Nome exibido
          <input value={limite.nome} onChange={(e) => setLimite({ ...limite, nome: e.target.value })} />
        </label>
        <label>
          Limite (R$)
          <input
            inputMode="decimal"
            value={limite.valor}
            onChange={(e) => setLimite({ ...limite, valor: e.target.value })}
            required
          />
        </label>
        <div className="grupo-acoes inteiro">
          <button type="submit" className="plat-botao sec" disabled={a.ocupado || !limite.id}>
            Salvar limite
          </button>
        </div>
      </form>
    </section>
  );
}

function Catalogo() {
  const r = useCarregar(() => api.ia.modelos.catalogo.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  return (
    <section className="grupo-cartao" aria-labelledby="cer-catalogo">
      <h2 id="cer-catalogo">Catálogo de modelos aprovados</h2>
      <p className="grupo-ajuda">De vendor/modelos.tsv. Modelo novo só entra com a licença dos pesos conferida.</p>
      {r.dados.length === 0 ? (
        <p className="grupo-ajuda">Catálogo não encontrado nesta instalação (IA_CATALOGO_MODELOS).</p>
      ) : (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th scope="col">Uso</th>
                <th scope="col">Modelo</th>
                <th scope="col">Licença dos pesos</th>
                <th scope="col">Papel</th>
                <th scope="col">Revisão</th>
              </tr>
            </thead>
            <tbody>
              {r.dados.map((m) => (
                <tr key={`${m.modelo}-${m.revisao}`}>
                  <td>{m.uso}</td>
                  <th scope="row" className="mono">
                    {m.modelo}
                  </th>
                  <td>
                    <Selo tipo="ok">{m.licencaPesos}</Selo>
                  </td>
                  <td>
                    {m.papel}
                    {m.tratamento && <div className="grupo-ajuda">{m.tratamento}</div>}
                  </td>
                  <td className="mono" title={m.revisao}>
                    {m.revisao.slice(0, 10)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function Modelos() {
  return (
    <div className="otica-grade">
      <Saude />
      <Catalogo />
      <Benchmarks />
      <PrecosLimites />
    </div>
  );
}
