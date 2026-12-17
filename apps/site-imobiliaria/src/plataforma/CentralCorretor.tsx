import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { diaComercial, indicadoresCampo } from "../lib/central-corretor";
import { useCarregar } from "../lib/marca";
import AgendaCampo from "./AgendaCampo";
import { Carregando, Erro } from "./comum";

const etapas: Record<string, string> = {
  qualificar: "A qualificar",
  busca: "Em busca / captação",
  opcoes: "Opções apresentadas",
  visita: "Visita",
  proposta: "Proposta",
  concluido: "Concluído",
  suspenso: "Suspenso",
};
const objetivos: Record<string, string> = {
  comprar: "Comprar",
  alugar: "Alugar",
  vender: "Vender",
  locar: "Disponibilizar para locação",
};
export default function CentralCorretor({ painel }: { painel: "hoje" | "agenda" | "oportunidades" }) {
  return painel === "agenda" ? <AgendaCampo /> : <CentralDeFichas painel={painel} />;
}

function CentralDeFichas({ painel }: { painel: "hoje" | "oportunidades" }) {
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const pessoas = useCarregar(() => api.pessoas.clientes.pesquisar.mutate({ limite: 100 }), []);
  const [empresa, setEmpresa] = useState("");
  const empresas = (r.dados ?? []).filter((e) => ["imobiliaria", "construtora"].includes(e.origem));
  const atual = empresas.find((e) => e.id === empresa)?.id ?? empresas[0]?.id;
  return (
    <section className="grupo-cartao campo-central">
      <h2>{painel === "hoje" ? "Meu dia" : "Oportunidades para conferir"}</h2>
      {r.erro ? (
        <Erro mensagem={r.erro} tentar={r.recarregar} />
      ) : !r.dados ? (
        <Carregando texto="Preparando a central do corretor…" />
      ) : atual ? (
        <>
          <label>
            Empresa da central
            <select value={atual} onChange={(e) => setEmpresa(e.target.value)}>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <DadosCentral
            key={atual}
            empresaId={atual}
            painel={painel}
            nomes={new Map((pessoas.dados ?? []).map((p) => [p.id, p.nome]))}
          />
        </>
      ) : (
        <p>Nenhuma empresa imobiliária ou construtora autorizada disponível.</p>
      )}
    </section>
  );
}
function DadosCentral({
  empresaId,
  painel,
  nomes,
}: {
  empresaId: string;
  painel: "hoje" | "oportunidades";
  nomes: Map<string, string>;
}) {
  const r = useCarregar(() => api.crm.fichas.fila.query({ empresaId, limite: 100, incluirAnalise: true }), [empresaId]);
  const [minhas, setMinhas] = useState(false);
  const [dia, setDia] = useState("");
  const [etapa, setEtapa] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Conferindo ações, prazos e opções do acervo…" />;

  const d = r.dados;
  const base = d.itens.filter((i) => !minhas || i.responsavelId === d.usuarioId);
  const m = indicadoresCampo(base, new Date());
  const itens = base.filter(
    (i) =>
      (!dia || diaComercial(i.prazo) === dia) &&
      (!etapa || i.etapa === etapa) &&
      (painel !== "oportunidades" || !i.analise?.captacao),
  );
  return (
    <>
      <p>
        Dados calculados em {new Date(d.calculadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá).
        Indicadores limitados às {base.length} fichas carregadas
        {minhas ? " da sua agenda" : " desta empresa"}; não representam conversão histórica ou receita.
      </p>
      {d.parcial && (
        <p role="status">
          Lista parcial: até {d.limite} fichas, priorizadas por vencimento. Há outros registros fora desta leitura.
        </p>
      )}
      <section className="campo-indicadores" aria-label="Indicadores das fichas carregadas">
        {[
          ["Ativas", m.ativas],
          ["Ações vencidas", m.vencidas],
          ["Ações com prazo hoje", m.hoje],
          ["Em proposta", m.propostas],
          ["Com opções compatíveis", m.comOpcoes],
          ["Com pendências", m.comPendencias],
        ].map(([n, v]) => (
          <div key={String(n)}>
            <span>{n}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </section>
      <div className="campo-filtros">
        <label className="campo-filtro-minhas">
          <input type="checkbox" checked={minhas} onChange={(e) => setMinhas(e.target.checked)} />
          Somente minhas ações
        </label>
        <label>
          Dia da ação (Cuiabá)
          <input name="dia" type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
        </label>
        <label>
          Etapa da central
          <select value={etapa} onChange={(e) => setEtapa(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(etapas).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="pwa-acoes">
        <button type="button" disabled={r.carregando} onClick={r.recarregar}>
          Atualizar central
        </button>
      </div>
      <p style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
        <Link to="/plataforma/agenda">Abrir agenda de visitas</Link> ·{" "}
        <Link to="/plataforma/funil">Abrir funil comercial</Link> ·{" "}
        <Link to="/plataforma/mercado-regiao?aba=sentinela" style={{ fontWeight: 700, color: "#0284c7" }}>
          🤖 Sentinela de Arbitragem IA
        </Link>{" "}
        ·{" "}
        <Link to="/financiamento" style={{ fontWeight: 700, color: "#059669" }}>
          🏦 Simulador Multi-Bancos
        </Link>
      </p>
      {!itens.length ? (
        <p>Nenhuma ficha corresponde aos filtros. Cadastre uma demanda ou ajuste o período.</p>
      ) : (
        <ul className="campo-fila">
          {itens.map((i) => (
            <li key={i.id}>
              <article>
                <h3>
                  <Link to={`/plataforma/captacao?cliente=${i.pessoaId}`}>
                    {nomes.get(i.pessoaId) ?? "Abrir cliente da ficha"}
                  </Link>
                </h3>
                <p>
                  {objetivos[i.objetivo] ?? i.objetivo} · {etapas[i.etapa] ?? i.etapa}
                </p>
                <p>
                  <strong>Próxima ação:</strong> {i.proximaAcao}
                </p>
                <p>
                  Prazo: {new Date(i.prazo).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Cuiabá){" "}
                  {i.vencida && <strong>· Vencida</strong>}
                </p>
                {i.analise && (
                  <>
                    <p>
                      <strong>Orientação:</strong> {i.analise.proximaAcao}
                    </p>
                    {!!i.analise.perguntas.length && (
                      <details>
                        <summary>Pendências para conferir ({i.analise.perguntas.length})</summary>
                        <ul>
                          {i.analise.perguntas.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {painel === "oportunidades" && (
                      <>
                        <p>
                          {i.analise.totalCompativeis} opção(ões) compatível(is) pelos critérios registrados;{" "}
                          {i.analise.pendentes} com dados pendentes.
                        </p>
                        {i.analise.opcoes.slice(0, 3).map((o) => (
                          <div className="pwa-painel" key={o.id}>
                            <Link to={`/plataforma/imoveis/${o.id}`}>
                              {o.codigo} · {o.bairro}
                            </Link>
                            <p>{o.valorComparado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
                            <p>
                              Acervo próprio · atualizado em{" "}
                              {new Date(o.atualizadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}.
                              Confira disponibilidade.
                            </p>
                            <ul>
                              {o.motivos.map((m) => (
                                <li key={m}>{m}</li>
                              ))}
                            </ul>
                            <button
                              type="button"
                              className="botao botao-pequeno botao-contorno"
                              style={{ marginTop: 6, fontSize: 11, cursor: "pointer" }}
                              onClick={() => {
                                const cliente = nomes.get(i.pessoaId) ?? "Cliente";
                                const val = o.valorComparado.toLocaleString("pt-BR", {
                                  style: "currency",
                                  currency: "BRL",
                                });
                                const msg = `Olá, ${cliente}! Separei uma excelente oportunidade no bairro ${o.bairro} (${o.codigo}) no valor de ${val} que combina com os seus critérios na Guimarães Construtora. Vamos agendar uma visita?`;
                                navigator.clipboard.writeText(msg);
                                alert("Pitch copiado com sucesso para o WhatsApp!");
                              }}
                            >
                              📱 Copiar Pitch WhatsApp
                            </button>
                          </div>
                        ))}
                      </>
                    )}
                  </>
                )}
                <p>
                  Confira disponibilidade, autorização e limites de contato na ficha antes da abordagem. Nenhuma
                  mensagem foi enviada por esta central.
                </p>
              </article>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
