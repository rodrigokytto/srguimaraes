import { useCallback, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";

type Resumo = Awaited<ReturnType<typeof api.ia.microsoft.resumo.query>>;
const data = (v: string) => new Date(v).toLocaleString("pt-BR");
const nomes = { equipe: "Equipe de análise", indexar: "Indexação da base", consultar: "Consulta ao conhecimento" };
export default function MicrosoftIA() {
  const ambiente = useAmbiente();
  const [dados, setDados] = useState<Resumo | null>(null);
  const [pergunta, setPergunta] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [erro, setErro] = useState("");
  const carregar = useCallback(async () => setDados(await api.ia.microsoft.resumo.query({ site: SITE })), []);
  useEffect(() => {
    let vivo = true;
    api.ia.microsoft.resumo
      .query({ site: SITE })
      .then((r) => {
        if (vivo) setDados(r);
      })
      .catch((e) => {
        if (vivo) setErro(mensagemErro(e));
      });
    return () => {
      vivo = false;
    };
  }, []);
  const configurar = temPermissao(ambiente, "ia.configurar");
  const usar = temPermissao(ambiente, "ia.usar");
  async function acao(nome: string, fn: () => Promise<unknown>) {
    if (ocupado) return;
    setOcupado(nome);
    setErro("");
    try {
      await fn();
      await carregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado("");
    }
  }
  async function executar(operacao: "equipe" | "indexar" | "consultar") {
    await acao(nomes[operacao], async () => {
      const r = await api.ia.microsoft.executar.mutate({
        site: SITE,
        operacao,
        pergunta: operacao === "indexar" ? undefined : pergunta.trim(),
        chave: crypto.randomUUID(),
      });
      if (r.estado === "falhou") setErro(r.erro ?? "A execução falhou. Confira o histórico.");
    });
  }
  return (
    <section className="grupo-cartao" aria-label="Equipes Microsoft e conhecimento com fontes" aria-busy={!!ocupado}>
      <p className="grupo-eyebrow">Microsoft Agent Framework · GraphRAG</p>
      <h2>Equipe de análise e conhecimento com fontes</h2>
      <p>
        Analista, revisor e síntese trabalham sobre indicadores públicos agregados. O conhecimento usa busca global em
        uma versão registrada da base, com citações aos documentos de origem.
      </p>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {!dados && !erro && <p role="status">Consultando disponibilidade…</p>}
      {dados && (
        <>
          <p>
            <strong>
              {dados.configurado ? "Conexão configurada" : "Motores ainda não disponíveis neste ambiente"}
            </strong>
            {dados.verificacao
              ? ` · última verificação de saúde: ${data(dados.verificacao.em)}`
              : " · saúde ainda não verificada"}
            .
          </p>
          <p>
            Até {dados.limites.documentos} documentos e {dados.limites.chamadas} chamadas ao modelo por execução, com o
            orçamento do Cérebro. As operações podem levar alguns minutos. A verificação de saúde confirma o serviço e
            suas versões; o histórico abaixo registra as execuções concluídas.
          </p>
          <div className="grupo-acoes">
            <button
              className="plat-botao sec"
              type="button"
              disabled={!!ocupado || !configurar || !dados.configurado}
              onClick={() => acao("Verificando saúde", () => api.ia.microsoft.verificar.mutate({ site: SITE }))}
            >
              Verificar conexão
            </button>
            <button
              className="plat-botao sec"
              type="button"
              disabled={!!ocupado || !configurar || !usar || !dados.configurado}
              onClick={() => executar("indexar")}
            >
              Atualizar base de conhecimento
            </button>
            <button
              className="plat-botao sec"
              type="button"
              disabled={!!ocupado}
              onClick={() => acao("Atualizando histórico", carregar)}
            >
              Atualizar histórico
            </button>
          </div>
          {dados.indice ? (
            <>
              <p>
                Base registrada em {data(dados.indice.criadoEm)}: {dados.indice.entidades.toLocaleString("pt-BR")}{" "}
                entidades, {dados.indice.relacoes.toLocaleString("pt-BR")} relações e{" "}
                {dados.indice.comunidades.toLocaleString("pt-BR")} comunidades. A consulta usa esta versão; atualize a
                base para incorporar dados novos.
              </p>
              <ul>
                {dados.indice.documentos.map((d) => (
                  <li key={d.id}>
                    <strong>{d.titulo}</strong> · {d.fonte}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>
              Ainda não existe uma base indexada para esta empresa. A equipe pode analisar o retrato atual; a consulta
              ao conhecimento exige indexação concluída.
            </p>
          )}
          <label htmlFor="microsoft-pergunta">Pergunta sobre os indicadores públicos</label>
          <textarea
            id="microsoft-pergunta"
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Quais lacunas dos dados merecem revisão primeiro?"
            aria-describedby="microsoft-limites"
          />
          <p id="microsoft-limites">
            Informe de 5 a 500 caracteres, sem dados pessoais ou de saúde. As análises apoiam a revisão e não executam
            decisões comerciais.
          </p>
          <div className="grupo-acoes">
            <button
              className="plat-botao"
              type="button"
              disabled={!!ocupado || !usar || !dados.configurado || pergunta.trim().length < 5}
              onClick={() => executar("equipe")}
            >
              Analisar com a equipe
            </button>
            <button
              className="plat-botao"
              type="button"
              disabled={!!ocupado || !usar || !dados.configurado || !dados.indice || pergunta.trim().length < 5}
              onClick={() => executar("consultar")}
            >
              Consultar conhecimento
            </button>
          </div>
          {ocupado && <p role="status">{ocupado}… Aguarde a conclusão antes de iniciar outra operação.</p>}
          <h3>Histórico desta empresa</h3>
          {!dados.execucoes.length && <p>Nenhuma execução registrada.</p>}
          {dados.execucoes.map((e) => (
            <article className="grupo-cartao" key={e.id}>
              <h4>
                {nomes[e.operacao]} ·{" "}
                {e.estado === "concluida" ? "Concluída" : e.estado === "falhou" ? "Falhou" : "Em execução"}
              </h4>
              <p>
                {data(e.criadaEm)} · {e.chamadas} chamadas · custo registrado:{" "}
                {e.custoCentavos === null
                  ? "não informado pelo provedor"
                  : (e.custoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
              {e.indiceId ? <p style={{ overflowWrap: "anywhere" }}>Versão da base: {e.indiceId}</p> : null}
              {!!e.modelos.length && <p>Modelos utilizados: {e.modelos.join(", ")}</p>}
              {e.erro && <p>{e.erro}</p>}
              {e.resultado?.texto && (
                <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{e.resultado.texto}</p>
              )}
              {!!e.resultado?.citacoes?.length && (
                <ul>
                  {e.resultado.citacoes.map((c) => (
                    <li key={typeof c === "string" ? c : c.id}>
                      {typeof c === "string"
                        ? `Fonte: ${c}`
                        : `${c.titulo} · ${c.fonte} · relatórios ${c.relatorios.join(", ")}`}
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </>
      )}
    </section>
  );
}
