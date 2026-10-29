import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { NegocioEditor } from "./NegociosEditor";
import { NegociosRegional } from "./NegociosRegional";
import { PrioridadesNegocios } from "./PrioridadesOperacionais";
import "./grupo.css";
import "./negocios.css";
import { type AcaoNegocio, dinheiroNegocio, ETAPAS_NEGOCIO } from "./negocios-tipos";
export default function Negocios() {
  const empresas = useCarregar(() => api.crm.negocios.empresas.query(), []);
  const [selecionada, setSelecionada] = useState("");
  const empresa = empresas.dados?.find((e) => e.id === selecionada) ?? empresas.dados?.[0];
  return (
    <div className="grupo-pagina negocios-pagina">
      <header className="plat-topo">
        <div>
          <span className="plat-sobrancelha">Imobiliária e construtora</span>
          <h1>Central de negócios</h1>
          <p>Da evidência à próxima ação, proposta, contrato e resultado documentado.</p>
        </div>
        <Link className="plat-botao sec" to="/plataforma">
          Voltar ao início
        </Link>
      </header>
      {empresas.erro ? (
        <Erro mensagem={empresas.erro} tentar={empresas.recarregar} />
      ) : !empresas.dados ? (
        <Carregando />
      ) : !empresa ? (
        <p>Nenhuma empresa comercial disponível para este perfil.</p>
      ) : (
        <>
          <label className="negocios-empresa">
            Empresa da oportunidade
            <select
              aria-label="Empresa da oportunidade"
              value={empresa.id}
              onChange={(e) => setSelecionada(e.target.value)}
            >
              {empresas.dados.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          {empresa.origem === "imobiliaria" && <NegociosRegional key={`regional:${empresa.id}`} />}
          <Painel key={empresa.id} empresaId={empresa.id} />
        </>
      )}
    </div>
  );
}
function Painel({ empresaId }: { empresaId: string }) {
  const r = useCarregar(() => api.crm.negocios.painel.query({ empresaId }), [empresaId]);
  const [frente, setFrente] = useState("");
  const [etapa, setEtapa] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [novo, setNovo] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const acao: AcaoNegocio = async (f, mensagem) => {
    if (ocupado) return false;
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await f();
      setAviso(mensagem);
      r.recarregar();
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando oportunidades da empresa…" />;
  const d = r.dados;
  const lista = d.oportunidades.filter(
    (n) =>
      (!frente || n.frente === frente) &&
      (!etapa || n.etapa === etapa) &&
      (!responsavel || (responsavel === "sem" ? !n.responsavelId : n.responsavelId === responsavel)),
  );
  const atual = d.oportunidades.find((n) => n.id === selecionado);
  return (
    <>
      <div className="plat-acoes">
        <button className="plat-botao sec" type="button" disabled={ocupado} onClick={r.recarregar}>
          Recarregar painel
        </button>
        {d.podeGravar && (
          <>
            <button
              className="plat-botao"
              type="button"
              disabled={ocupado}
              onClick={() =>
                acao(async () => {
                  const a = await api.crm.negocios.atualizar.mutate({ empresaId });
                  const falhas = a.resultados.filter((f) => f.estado === "indisponivel");
                  setAviso(
                    falhas.length
                      ? `${falhas.length} fontes indisponíveis; histórico preservado. Confira as fontes antes de avançar.`
                      : "Sinais atualizados com dados já disponíveis no sistema.",
                  );
                }, "Atualização concluída. Fontes indisponíveis preservam o histórico e bloqueiam avanço.")
              }
            >
              Atualizar oportunidades
            </button>
            <button
              className="plat-botao sec"
              type="button"
              disabled={ocupado}
              onClick={() => {
                setNovo((v) => !v);
                setSelecionado(null);
              }}
            >
              Registrar oportunidade
            </button>
          </>
        )}
      </div>
      <p className="grupo-aviso">
        Sinais e estimativas exigem conferência. Preço anunciado, valor de obra pública e receita própria são valores
        diferentes. A leitura e a atualização desta central não coletam fontes externas nem enviam contatos.
      </p>
      {aviso && (
        <p role="status" className="grupo-aviso">
          {aviso}
        </p>
      )}
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <section className="negocios-numeros" aria-label="Andamento comercial">
        {[
          ["Sinais", d.indicadores.sinais],
          ["Qualificadas", d.indicadores.qualificadas],
          ["Propostas", d.indicadores.propostas],
          ["Contratos", d.indicadores.contratos],
          ["Sem responsável", d.indicadores.semResponsavel],
          ["Melhorias", d.indicadores.melhorias],
        ].map(([nome, valor]) => (
          <div key={nome}>
            <span>{nome}</span>
            <strong>{valor}</strong>
          </div>
        ))}
      </section>
      {d.financeiro && (
        <section className="grupo-cartao" aria-label="Resultados financeiros">
          <h2>Resultados da empresa</h2>
          <dl className="negocios-financeiro">
            {[
              ["Receita estimada em propostas", d.financeiro.receitaEstimadaCentavos],
              ["Receita contratada", d.financeiro.receitaContratadaCentavos],
              ["Recebimentos registrados", d.financeiro.receitaRecebidaCentavos],
              ["Custos registrados", d.financeiro.custoRegistradoCentavos],
              ["Resultado de recebimentos menos custos", d.financeiro.resultadoDeclaradoCentavos],
              ["Economia de custo declarada, separada da receita", d.financeiro.economiaDeclaradaCentavos],
            ].map(([nome, valor]) => (
              <div key={nome}>
                <dt>{nome}</dt>
                <dd>{dinheiroNegocio(Number(valor))}</dd>
              </div>
            ))}
          </dl>
          <p className="grupo-ajuda">
            Registros manuais são confirmados pela equipe com evidência; não representam confirmação bancária
            automática. Contratos do portal são conciliados na origem. Os custos precisam estar completos para avaliar
            margem.
          </p>
        </section>
      )}
      <PrioridadesNegocios
        painel={d}
        abrir={(id) => {
          setFrente("");
          setEtapa("");
          setResponsavel("");
          setSelecionado(id);
          setNovo(false);
        }}
      />
      <section className="grupo-cartao" aria-label="Frentes de negócio">
        <h2>Frentes de trabalho</h2>
        <div className="negocios-frentes">
          {d.frentes.map((f) => (
            <button
              type="button"
              key={f.chave}
              aria-pressed={frente === f.chave}
              onClick={() => setFrente(frente === f.chave ? "" : f.chave)}
            >
              {f.nome}
              <span>
                {d.oportunidades.filter((n) => n.frente === f.chave && n.ativa && n.etapa !== "perdida").length}
              </span>
            </button>
          ))}
        </div>
        <p className="grupo-ajuda">
          Uma frente sem registros pode receber oportunidade manual com evidência. Zero sinais não comprova ausência de
          mercado; a cobertura das fontes pode ser parcial.
        </p>
      </section>
      <div className="negocios-filtros">
        <label>
          Filtrar etapa
          <select aria-label="Filtrar etapa" value={etapa} onChange={(e) => setEtapa(e.target.value)}>
            <option value="">Todas as etapas</option>
            {Object.entries(ETAPAS_NEGOCIO).map(([id, nome]) => (
              <option key={id} value={id}>
                {nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Filtrar responsável
          <select aria-label="Filtrar responsável" value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
            <option value="">Toda a equipe</option>
            <option value="sem">Sem responsável</option>
            {d.responsaveis.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="plat-botao sec"
          onClick={() => {
            setFrente("");
            setEtapa("");
            setResponsavel("");
          }}
        >
          Limpar filtros
        </button>
      </div>
      {novo && (
        <NegocioEditor
          key="novo"
          painel={d}
          ocupado={ocupado || r.carregando}
          acao={acao}
          fechar={() => setNovo(false)}
        />
      )}
      {atual && (
        <NegocioEditor
          key={`${atual.id}:${atual.versao}`}
          painel={d}
          negocio={atual}
          ocupado={ocupado || r.carregando}
          acao={acao}
          fechar={() => setSelecionado(null)}
        />
      )}
      <section aria-label="Oportunidades da empresa">
        <h2>Oportunidades ({lista.length})</h2>
        {!lista.length ? (
          <div className="grupo-cartao">
            <h3>Nenhuma oportunidade nesta seleção</h3>
            <p>Atualize os sinais disponíveis ou registre um estudo com sua evidência.</p>
          </div>
        ) : (
          <div className="negocios-lista">
            {lista.map((n) => (
              <article className="grupo-cartao" key={n.id}>
                <div className="grupo-topo">
                  <div>
                    <span className="grupo-status">{ETAPAS_NEGOCIO[n.etapa]}</span>
                    <h3>{n.titulo}</h3>
                    <p>
                      {d.frentes.find((f) => f.chave === n.frente)?.nome} · {n.cidade}
                    </p>
                  </div>
                  <button
                    className="plat-botao sec"
                    type="button"
                    onClick={() => {
                      setSelecionado(n.id);
                      setNovo(false);
                    }}
                  >
                    Abrir oportunidade
                  </button>
                </div>
                <p>{n.descricao}</p>
                <p className="grupo-ajuda">
                  {n.referencia} · observação {new Date(n.observadoEm).toLocaleDateString("pt-BR")} ·{" "}
                  {n.prazo ? `Prazo ${n.prazo}` : "Prazo ainda não definido"} ·{" "}
                  {d.responsaveis.find((u) => u.id === n.responsavelId)?.nome ?? "Sem responsável"}
                </p>
                {(!n.ativa || n.fonteIndisponivel || n.revisaoPendente) && (
                  <p className="grupo-aviso">
                    {!n.ativa
                      ? "Referência retirada da fonte; histórico preservado."
                      : n.fonteIndisponivel
                        ? "Fonte indisponível; atualizar antes de avançar."
                        : "A fonte ou as premissas mudaram; refaça a qualificação."}
                  </p>
                )}
                {n.valorReferenciaCentavos !== undefined && (
                  <p>
                    Valor de referência ({n.naturezaValor?.replaceAll("_", " ") ?? "informado"}):{" "}
                    {dinheiroNegocio(n.valorReferenciaCentavos)}. Não é receita recebida.
                  </p>
                )}
                <a href={n.url} target={n.url.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
                  Abrir evidência ou operação de origem
                </a>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
