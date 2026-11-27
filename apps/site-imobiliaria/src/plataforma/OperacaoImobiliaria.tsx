import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { ehGamaPatrimonial, useCarregar, useSite } from "../lib/marca";
import { Carregando, Erro, numero } from "./comum";
import { dinheiroNegocio } from "./negocios-tipos";
import "./grupo.css";
import "./operacao-imobiliaria.css";

type Dados = Awaited<ReturnType<typeof api.imobiliaria.admin.plataforma.operacao.query>>;
type Item = Dados["estoque"]["itens"][number];
const estados = {
  recente: "Conferência recente",
  sem_conferencia: "Sem conferência registrada",
  vencida: "Conferência vencida",
  alterado: "Cadastro alterado após conferência",
};
const data = (v: string | Date | null) =>
  v ? new Date(v).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "Não registrada";
const nomesEtapas = {
  novo: "Novos",
  em_atendimento: "Em atendimento",
  visita_agendada: "Visitas agendadas",
  proposta: "Propostas",
  ganho: "Ganhos no pedido",
  perdido: "Perdidos",
};
export default function OperacaoImobiliaria() {
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const ambiente = useAmbiente(),
    [dias, setDias] = useState(30),
    [aba, setAba] = useState("estoque");
  const r = useCarregar(() => api.imobiliaria.admin.plataforma.operacao.query({ site: SITE, dias }), [dias]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados || r.carregando) return <Carregando texto="Conferindo estoque, demanda e andamento dos pedidos…" />;
  const d = r.dados;
  return (
    <div className="grupo-pagina operacao-imobiliaria">
      <header className="plat-topo">
        <div>
          <p>DA PROCURA AO RESULTADO</p>
          <h1>Operação imobiliária confiável</h1>
          {!ehGama && (
            <Link className="plat-botao" to="/plataforma/estudio-videos">
              Criar vídeos do projeto ou da obra
            </Link>
          )}
          <p>Conferência do estoque, captação e próximas ações com evidências. Leitura em {data(d.calculadoEm)}.</p>
        </div>
        <Link className="plat-botao sec" to="/plataforma">
          Painel geral
        </Link>
      </header>
      <section className="grupo-cartao" aria-label="Período da operação">
        <label>
          Janela de análise{" "}
          <select aria-label="Janela de análise" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
            {[7, 30, 60, 90].map((n) => (
              <option value={n} key={n}>
                {n} dias
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="plat-botao sec" onClick={r.recarregar}>
          Atualizar diagnóstico
        </button>
        <p>
          A leitura não coleta fontes externas, altera anúncios ou envia mensagens. A validade da conferência de estoque
          é de sete dias, independente desta janela.
        </p>
      </section>
      <section className="plat-numeros" aria-label="Qualidade do estoque">
        {[
          ["Anúncios publicados", d.estoque.resumo.publicados],
          ["Publicados com conferência recente", d.estoque.resumo.confirmados],
          ["Visíveis a reconferir", d.estoque.resumo.pendentesConferencia],
          ["Possíveis duplicados", d.estoque.resumo.possiveisDuplicados],
        ].map(([nome, n]) => (
          <div className="plat-numero" key={nome}>
            <span>{nome}</span>
            <strong>{numero(Number(n))}</strong>
          </div>
        ))}
      </section>
      <section className="grupo-cartao" aria-label="Apresentação e dados dos imóveis">
        <h2>Apresentação e dados para decidir</h2>
        <p>
          Entre os {numero(d.estoque.resumo.total)} anúncios visíveis deste recorte:{" "}
          {numero(d.estoque.resumo.comVideos)} têm vídeo, {numero(d.estoque.resumo.comAmbientes)} descrevem os
          ambientes, {numero(d.estoque.resumo.comConservacao)} informam conservação e{" "}
          {numero(d.estoque.resumo.comAcessibilidadeInformada)} informam acessibilidade.
        </p>
        <p>
          Esses números medem preenchimento. Não comprovam qualidade do conteúdo, acessibilidade verificada ou aumento
          de conversão. Use a edição de imóveis para completar informações conferidas.
        </p>
      </section>
      <nav className="plat-filtros" aria-label="Áreas da operação">
        {[
          ["estoque", "Estoque e origem"],
          ["captacao", "Radar de captação"],
          ["acoes", "Próximas ações"],
          ["funil", "Funil e resultado"],
        ].map(([id, nome]) => (
          <button type="button" key={id} aria-pressed={aba === id} onClick={() => setAba(id!)}>
            {nome}
          </button>
        ))}
      </nav>
      {aba === "estoque" && (
        <Estoque dados={d} podeGravar={temPermissao(ambiente, "imobiliaria.imovel.gravar")} atualizar={r.recarregar} />
      )}
      {aba === "captacao" && (
        <section className="grupo-cartao" aria-label="Radar de captação">
          <h2>Onde captar e onde conferir primeiro</h2>
          <p>
            Oferta publicada e conferência recente são medidas diferentes. Falta de conferência não significa
            indisponibilidade. Eventos não são compradores únicos. Até 30 segmentos ativos neste recorte.
          </p>
          {!d.captacao.length ? (
            <p>
              Ainda não há procura estruturada suficiente neste recorte. Não significa ausência de demanda regional.
            </p>
          ) : (
            d.captacao.map((s) => (
              <article key={s.id} className="operacao-linha">
                <h3>{s.rotulo}</h3>
                <p>
                  {s.cidade} · {s.buscas} buscas · {s.encomendasAbertas} encomendas abertas · {s.oferta} ofertas
                  publicadas · {s.ofertaConfirmada} com conferência recente.
                </p>
                <strong>{s.orientacao}</strong>
                <p>
                  {s.cobertura}. Último sinal: {data(s.ultimaEm)}.
                </p>
                <details>
                  <summary>Evidências e limite da prioridade {s.pontuacao}/100</summary>
                  <ul>
                    {s.evidencias.map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                  <p>{s.limite}</p>
                </details>
              </article>
            ))
          )}
          <div className="plat-acoes">
            <Link to="/plataforma/demanda">Abrir radar completo e grafo</Link>
            <Link to="/plataforma/negocios">Qualificar captação na central de negócios</Link>
          </div>
        </section>
      )}
      {aba === "acoes" && (
        <section className="grupo-cartao" aria-label="Próximas ações">
          <h2>O que a equipe precisa fazer agora</h2>
          {!d.acoes ? (
            <p>Seu perfil não tem acesso aos pedidos.</p>
          ) : (
            <>
              <p>
                {d.acoes.total} pedidos acionaram regras operacionais. Mostrando até 50; sem pontuação de propensão ou
                envio automático.
              </p>
              {!d.acoes.itens.length ? (
                <p>Nenhuma regra acionada nos pedidos abertos disponíveis.</p>
              ) : (
                d.acoes.itens.map((a) => (
                  <article key={a.pedidoId} className="operacao-linha">
                    <h3>
                      {a.protocolo} · {a.motivo}
                    </h3>
                    <p>{a.evidencia}</p>
                    <p>
                      {a.responsavelId ? "Responsável atribuído" : "Sem responsável atribuído"} · Urgência {a.urgencia}.
                    </p>
                    <Link to={`/plataforma/pedidos?id=${a.pedidoId}`}>{a.acao}</Link>
                  </article>
                ))
              )}
            </>
          )}
          <Link to="/plataforma/negocios">Conferir também propostas e contratos comerciais</Link>
        </section>
      )}
      {aba === "funil" && (
        <>
          <section className="grupo-cartao" aria-label="Coorte de pedidos">
            <h2>Pedidos criados nos últimos {dias} dias</h2>
            {!d.pedidos ? (
              <p>Seu perfil não tem acesso aos pedidos.</p>
            ) : (
              <>
                <p>
                  {d.pedidos.total} pedidos no período. Ganhos no status:{" "}
                  {d.pedidos.taxaGanhosPct === null
                    ? "sem base"
                    : `${d.pedidos.taxaGanhosPct.toLocaleString("pt-BR")}%`}
                  .
                </p>
                <div className="operacao-tabela">
                  <table>
                    <caption>Status atual da mesma coorte de pedidos</caption>
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Pedidos</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(d.pedidos.etapas).map(([k, n]) => (
                        <tr key={k}>
                          <th scope="row">{nomesEtapas[k as keyof typeof nomesEtapas]}</th>
                          <td>{numero(n)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <h3>Origem declarada do pedido</h3>
                <ul>
                  {d.pedidos.porOrigem.map((o) => (
                    <li key={o.origem}>
                      {o.origem}: {o.total} pedidos · {o.ganhos} ganhos no status.
                    </li>
                  ))}
                </ul>
                <p>{d.pedidos.limite}</p>
              </>
            )}
          </section>
          {temPermissao(ambiente, "crm.comercial.ler") ? (
            <FunilComercial empresaId={d.empresaId} dias={dias} />
          ) : (
            <p>Resultados de contratos exigem acesso comercial.</p>
          )}
        </>
      )}
    </div>
  );
}
function Estoque({ dados: d, podeGravar, atualizar }: { dados: Dados; podeGravar: boolean; atualizar: () => void }) {
  const [parametros] = useSearchParams();
  const imovelDireto = parametros.get("imovel");
  const [busca, setBusca] = useState(""),
    [estado, setEstado] = useState("todos"),
    [pagina, setPagina] = useState(0),
    [selecionado, setSelecionado] = useState<Item | null>(null);
  const itens = d.estoque.itens.filter(
    (i) =>
      (!imovelDireto || i.id === imovelDireto) &&
      (estado === "todos" || i.conferencia.estado === estado) &&
      `${i.codigo} ${i.bairro} ${i.cidade}`.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR")),
  );
  return (
    <>
      <section className="grupo-cartao" aria-label="Conferência do estoque">
        <h2>Conferência do estoque</h2>
        {imovelDireto && (
          <div className="plat-acoes">
            <Link to="/plataforma">Voltar às decisões de hoje</Link>
            <Link to="/plataforma/operacao-imobiliaria">Ver todo o estoque</Link>
          </div>
        )}
        <p>
          Editar um anúncio não confirma disponibilidade. Registre somente uma conferência efetivamente feita.
          Alterações posteriores invalidam a prova; visualizações não a invalidam. A confirmação não altera status ou
          preço e não certifica documentação.
        </p>
        {d.estoque.historicoLimitado && (
          <p role="alert">
            Histórico limitado aos 20 mil registros mais recentes. Uma prova antiga pode não estar nesta leitura;
            ausência não confirma indisponibilidade.
          </p>
        )}
        <div className="plat-acoes">
          <label>
            Buscar anúncio{" "}
            <input
              aria-label="Buscar anúncio"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setPagina(0);
              }}
            />
          </label>
          <label>
            Conferência{" "}
            <select
              aria-label="Conferência"
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value);
                setPagina(0);
              }}
            >
              <option value="todos">Todos os estados</option>
              {Object.entries(estados).map(([id, nome]) => (
                <option key={id} value={id}>
                  {nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {itens.length} anúncios nesta seleção. A leitura retorna até {d.estoque.limiteItens}; estoque visível total:{" "}
          {d.estoque.resumo.total}.
        </p>
        {selecionado && (
          <Conferencia
            key={`${selecionado.id}:${selecionado.assinatura}`}
            item={selecionado}
            sair={() => setSelecionado(null)}
            concluir={() => {
              setSelecionado(null);
              atualizar();
            }}
          />
        )}
        <div className="operacao-tabela">
          <table>
            <caption>Disponibilidade e qualidade dos anúncios</caption>
            <thead>
              <tr>
                <th>Imóvel</th>
                <th>Estado</th>
                <th>Conferência</th>
                <th>Pendências</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {itens.slice(pagina * 25, (pagina + 1) * 25).map((i) => (
                <tr key={i.id}>
                  <th scope="row">
                    {i.codigo}
                    <small>
                      {i.bairro} · {i.cidade}
                    </small>
                  </th>
                  <td>{i.status}</td>
                  <td>
                    {estados[i.conferencia.estado]}
                    <small>{data(i.conferencia.em)}</small>
                  </td>
                  <td>
                    {i.pendencias.length ? (
                      <details>
                        <summary>{i.pendencias.length} pontos a conferir</summary>
                        <ul>
                          {i.pendencias.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      "Nenhuma regra de qualidade acionada"
                    )}
                  </td>
                  <td>
                    <Link to={`/plataforma/imoveis/${i.id}`}>Revisar cadastro</Link>
                    {podeGravar && (
                      <button
                        type="button"
                        className="plat-botao sec"
                        onClick={() => setSelecionado(i)}
                        aria-label={`Conferir ${i.codigo}`}
                      >
                        Registrar conferência
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!itens.length && <p>Nenhum anúncio neste filtro.</p>}
        <div className="plat-acoes">
          <button type="button" disabled={!pagina} onClick={() => setPagina((p) => p - 1)}>
            Anterior
          </button>
          <span>
            Página {pagina + 1} de {Math.max(1, Math.ceil(itens.length / 25))}
          </span>
          <button type="button" disabled={(pagina + 1) * 25 >= itens.length} onClick={() => setPagina((p) => p + 1)}>
            Próxima
          </button>
        </div>
        <p>
          Possível duplicidade usa endereço privado, município e tipo, sem exibir o endereço. Unidades distintas podem
          compartilhar endereço: confira antes de qualquer alteração. Nenhum anúncio é unido ou removido
          automaticamente.
        </p>
      </section>
      {podeGravar && <Reconciliacao />}
    </>
  );
}
function Conferencia({ item, sair, concluir }: { item: Item; sair: () => void; concluir: () => void }) {
  const [fonte, setFonte] = useState<"proprietario" | "vistoria_equipe" | "sistema_origem">("proprietario"),
    [aceito, setAceito] = useState(false),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  return (
    <form
      className="operacao-conferencia"
      aria-label={`Conferir disponibilidade ${item.codigo}`}
      onSubmit={async (e) => {
        e.preventDefault();
        setErro("");
        setOcupado(true);
        try {
          await api.imobiliaria.admin.plataforma.conferirEstoque.mutate({
            site: SITE,
            id: item.id,
            assinatura: item.assinatura,
            fonte,
            conferido: true,
          });
          concluir();
        } catch (e) {
          setErro(mensagemErro(e));
        } finally {
          setOcupado(false);
        }
      }}
    >
      <h3>Conferir disponibilidade de {item.codigo}</h3>
      <label>
        Origem da conferência{" "}
        <select value={fonte} disabled={ocupado} onChange={(e) => setFonte(e.target.value as typeof fonte)}>
          <option value="proprietario">Confirmação com proprietário</option>
          <option value="vistoria_equipe">Vistoria da equipe</option>
          <option value="sistema_origem">Conferência no sistema de origem</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={aceito} disabled={ocupado} onChange={(e) => setAceito(e.target.checked)} />
        Conferi a disponibilidade e as condições anunciadas nesta fonte.
      </label>
      <p>
        O responsável e o instante serão registrados na auditoria. Esta é uma declaração operacional da equipe, não uma
        validação automática da fonte.
      </p>
      {erro && <p role="alert">{erro}</p>}
      <div className="plat-acoes">
        <button className="plat-botao" type="submit" disabled={!aceito || ocupado}>
          {ocupado ? "Registrando…" : "Salvar conferência"}
        </button>
        <button type="button" disabled={ocupado} onClick={sair}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
function Reconciliacao() {
  const [arquivo, setArquivo] = useState(""),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [resultado, setResultado] = useState<Awaited<
      ReturnType<typeof api.imobiliaria.admin.plataforma.reconciliarEstoque.mutate>
    > | null>(null);
  return (
    <section className="grupo-cartao" aria-label="Reconciliação da origem">
      <h2>Confrontar com o sistema de origem</h2>
      <p>
        A conexão automática do sistema de origem ainda não está homologada. Use uma exportação revisada somente com
        código, status e preços. Esta ferramenta mostra diferenças; não importa, publica, confirma ou exclui anúncios.
      </p>
      <details>
        <summary>Modelo e formatos aceitos</summary>
        <pre>codigo;status;precoVenda;precoAluguel{"\n"}CA0001;publicado;350.000,00;</pre>
        <p>
          Status: rascunho, publicado, reservado, vendido, alugado ou inativo. Arquivo UTF-8, até 2.000 linhas e 300 mil
          caracteres. Preço vazio não confere aquele valor. Não inclua nomes, contatos ou endereços.
        </p>
      </details>
      <form
        aria-label="Confrontar estoque"
        onSubmit={async (e) => {
          e.preventDefault();
          setOcupado(true);
          setErro("");
          setResultado(null);
          try {
            setResultado(await api.imobiliaria.admin.plataforma.reconciliarEstoque.mutate({ site: SITE, arquivo }));
          } catch (e) {
            setErro(mensagemErro(e));
          } finally {
            setOcupado(false);
          }
        }}
      >
        <label>
          Arquivo CSV{" "}
          <input
            type="file"
            accept=".csv,text/csv"
            disabled={ocupado}
            onChange={async (e) => {
              setResultado(null);
              setErro("");
              const f = e.target.files?.[0];
              if (!f) return;
              if (f.size > 300000) {
                setErro("Arquivo acima de 300 KB.");
                setArquivo("");
                return;
              }
              setArquivo(await f.text());
            }}
          />
        </label>
        <label>
          Conteúdo para conferência{" "}
          <textarea
            aria-label="Conteúdo para conferência"
            value={arquivo}
            maxLength={300000}
            disabled={ocupado}
            onChange={(e) => {
              setArquivo(e.target.value);
              setResultado(null);
              setErro("");
            }}
            rows={5}
          />
        </label>
        <button className="plat-botao" type="submit" disabled={!arquivo || ocupado}>
          {ocupado ? "Comparando…" : "Gerar prévia sem alterar estoque"}
        </button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {resultado && (
        <div role="status">
          <h3>Prévia concluída</h3>
          <p>
            {resultado.linhas} linhas · {resultado.divergencias.length} códigos com divergência ·{" "}
            {resultado.naoCadastrados.length} não cadastrados · {resultado.ausentesDoArquivo.length} códigos da
            plataforma ausentes no arquivo.
          </p>
          <p>{resultado.aviso}</p>
          <ul>
            {resultado.divergencias.slice(0, 100).map((r) => (
              <li key={r.codigo}>
                <strong>{r.codigo}</strong>: {r.campos.join(", ")} · Status plataforma/origem: {r.statusPlataforma} /{" "}
                {r.statusOrigem}.<br />
                Venda plataforma/origem:{" "}
                {r.precoVendaPlataforma === null
                  ? "não informado"
                  : dinheiroNegocio(Math.round(r.precoVendaPlataforma * 100))}{" "}
                /{" "}
                {r.precoVendaOrigem === null ? "não conferido" : dinheiroNegocio(Math.round(r.precoVendaOrigem * 100))}.
                Locação plataforma/origem:{" "}
                {r.precoAluguelPlataforma === null
                  ? "não informado"
                  : dinheiroNegocio(Math.round(r.precoAluguelPlataforma * 100))}{" "}
                /{" "}
                {r.precoAluguelOrigem === null
                  ? "não conferido"
                  : dinheiroNegocio(Math.round(r.precoAluguelOrigem * 100))}
                .
              </li>
            ))}
          </ul>
          <details>
            <summary>Códigos não cadastrados na plataforma ({resultado.naoCadastrados.length})</summary>
            <p>{resultado.naoCadastrados.slice(0, 100).join(", ") || "Nenhum neste arquivo."}</p>
          </details>
          <details>
            <summary>Códigos ausentes no arquivo ({resultado.ausentesDoArquivo.length})</summary>
            <p>{resultado.ausentesDoArquivo.slice(0, 100).join(", ") || "Nenhum neste recorte."}</p>
          </details>
          <p>Até cem divergências e cem códigos por lista exibidos. Revise cada cadastro antes de alterar.</p>
        </div>
      )}
    </section>
  );
}
function FunilComercial({ empresaId, dias }: { empresaId: string; dias: number }) {
  const r = useCarregar(() => api.crm.negocios.painel.query({ empresaId, dias }), [empresaId, dias]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados || r.carregando) return <Carregando texto="Conferindo contratos e evidências comerciais…" />;
  const f = r.dados.funil;
  return (
    <section className="grupo-cartao" aria-label="Conversão comercial">
      <h2>Da oportunidade ao contrato</h2>
      <p>
        Coorte criada de {data(f.desde)} até {data(f.ate)}. Separada dos pedidos do site; os registros não são somados
        como pessoas.
      </p>
      <ul>
        <li>{f.total} oportunidades comerciais</li>
        <li>{f.qualificadas} com qualificação registrada</li>
        <li>{f.propostas} com proposta registrada</li>
        <li>{f.contratos} com confirmação de contrato registrada</li>
        <li>
          Conversão em contrato:{" "}
          {f.conversaoContratoPct === null ? "sem base" : `${f.conversaoContratoPct.toLocaleString("pt-BR")}%`}
        </li>
        <li>
          Mediana até confirmação registrada:{" "}
          {f.medianaDiasAteContrato === null
            ? "sem evidências"
            : `${f.medianaDiasAteContrato.toLocaleString("pt-BR")} dias`}
        </li>
      </ul>
      <p>{f.limite}</p>
      {r.dados.financeiro ? (
        <>
          <h3>Carteira comercial completa, independente da coorte</h3>
          <p>
            Receita contratada: {dinheiroNegocio(r.dados.financeiro.receitaContratadaCentavos)} · Recebimentos
            registrados: {dinheiroNegocio(r.dados.financeiro.receitaRecebidaCentavos)}.
          </p>
          <p>
            Preço anunciado de imóveis não é receita ou comissão. Recebimento registrado não substitui conciliação
            bancária.
          </p>
        </>
      ) : (
        <p>Valores financeiros exigem permissão financeira.</p>
      )}
      <Link to="/plataforma/negocios">Abrir evidências na central de negócios</Link>
    </section>
  );
}
