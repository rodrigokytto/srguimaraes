import { ArrowLeft, ExternalLink, FileUp, RefreshCw } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./oportunidades.css";

type Resumo = Awaited<ReturnType<typeof api.oportunidades.resumo.query>>;
type Lista = Awaited<ReturnType<typeof api.oportunidades.listar.query>>;
type Item = Lista["itens"][number];
type Detalhe = Awaited<ReturnType<typeof api.oportunidades.obter.query>>;
type Lote = Awaited<ReturnType<typeof api.oportunidades.importar.mutate>>["lote"];
type Status = Item["analise"]["status"];
type SituacaoItem = Item["analise"]["checklist"][number]["situacao"];

/** Repetido de propósito na tela: desconto nunca é apresentado como ganho garantido. */
const AVISO =
  "Desconto sobre a avaliação da fonte não é promessa de retorno: a avaliação é do vendedor e o imóvel pode ter ocupação, débitos, reforma ou restrições na matrícula. A nota só organiza a fila; a decisão é de quem analisa.";
const NAO_INFORMADO = "não informado pela fonte";
const NOME_STATUS: Record<Status, string> = {
  nova: "Nova",
  em_analise: "Em análise",
  descartada: "Descartada",
  proposta: "Proposta",
  arrematada: "Arrematada",
};
/** Botões oferecidos por status; o servidor valida as mesmas regras. */
const PROXIMOS: Record<Status, { status: Status; rotulo: string }[]> = {
  nova: [
    { status: "em_analise", rotulo: "Iniciar análise" },
    { status: "descartada", rotulo: "Descartar" },
  ],
  em_analise: [
    { status: "proposta", rotulo: "Registrar proposta" },
    { status: "descartada", rotulo: "Descartar" },
  ],
  proposta: [
    { status: "arrematada", rotulo: "Marcar como arrematada" },
    { status: "em_analise", rotulo: "Voltar para análise" },
    { status: "descartada", rotulo: "Descartar" },
  ],
  descartada: [{ status: "em_analise", rotulo: "Reabrir análise" }],
  arrematada: [],
};
const SITUACOES: Record<SituacaoItem, string> = {
  pendente: "Pendente",
  ok: "Conferido, sem problema",
  atencao: "Atenção / risco",
  nao_se_aplica: "Não se aplica",
};
const PRIORIDADE: Record<Item["calculo"]["prioridade"], string> = { alta: "Alta", media: "Média", baixa: "Baixa" };

const reais = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const data = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
const lista = (texto: string) =>
  texto
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

async function paraBase64(arquivo: File): Promise<string> {
  const bytes = new Uint8Array(await arquivo.arrayBuffer());
  let binario = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

type Aba = "lista" | "importar" | "criterios" | "lotes";

export default function Oportunidades() {
  const [params, setParams] = useSearchParams();
  const id = params.get("id");
  const aba = (params.get("aba") as Aba | null) ?? "lista";
  const resumo = useCarregar(() => api.oportunidades.resumo.query({ site: SITE }), []);
  const irPara = (novo: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(novo)) v === null ? p.delete(k) : p.set(k, v);
    setParams(p);
  };

  if (resumo.erro) return <Erro mensagem={resumo.erro} tentar={resumo.recarregar} />;
  if (!resumo.dados) return <Carregando texto="Abrindo o radar de oportunidades…" />;
  const r = resumo.dados;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Imóveis retomados e leilões · decisão humana</span>
          <h1>Radar de oportunidades</h1>
          <p>
            Lista oficial da Caixa importada pelo painel, com histórico de preço, análise explicada e checklist de due
            diligence.
          </p>
        </div>
      </header>
      <p className="grupo-aviso" role="note">
        {AVISO}{" "}
        {r.modo === "memoria" &&
          "Ambiente temporário: importações e análises ficam guardadas só até o servidor reiniciar (banco Postgres ainda não ligado)."}
      </p>
      {id ? (
        <DetalheOportunidade id={id} resumo={r} voltar={() => irPara({ id: null })} />
      ) : (
        <>
          <div className="plat-abas" role="tablist" aria-label="Seções do radar">
            {(
              [
                ["lista", "Oportunidades"],
                ["importar", "Importar lista"],
                ["criterios", "Critérios e alertas"],
                ["lotes", "Importações"],
              ] as [Aba, string][]
            ).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                role="tab"
                aria-selected={aba === valor}
                onClick={() => irPara({ aba: valor === "lista" ? null : valor })}
              >
                {rotulo}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {aba === "lista" && (
              <ListaOportunidades
                resumo={r}
                abrir={(novo) => irPara({ id: novo })}
                importar={() => irPara({ aba: "importar" })}
              />
            )}
            {aba === "importar" && <Importar resumo={r} aoImportar={resumo.recarregar} />}
            {aba === "criterios" && <Criterios abrir={(novo) => irPara({ id: novo })} />}
            {aba === "lotes" && <Lotes />}
          </div>
        </>
      )}
    </div>
  );
}

// ---------------- Lista ----------------

interface Filtros {
  q: string;
  uf: string;
  cidade: string;
  tipo: string;
  modalidade: string;
  precoMax: string;
  descontoMin: string;
  status: "" | Status;
  situacao: "na_lista" | "saiu_da_lista" | "todas";
  ordem: "nota" | "desconto" | "preco" | "recentes" | "preco_m2";
}
const FILTROS_INICIAIS: Filtros = {
  q: "",
  uf: "",
  cidade: "",
  tipo: "",
  modalidade: "",
  precoMax: "",
  descontoMin: "",
  status: "",
  situacao: "na_lista",
  ordem: "nota",
};
const numeroOuNulo = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? null : Number(v));
const filtrosParaApi = (f: Filtros) => ({
  q: f.q || undefined,
  ufs: f.uf ? [f.uf] : [],
  cidades: f.cidade ? [f.cidade] : [],
  tipos: f.tipo ? [f.tipo] : [],
  modalidades: f.modalidade ? [f.modalidade] : [],
  precoMax: numeroOuNulo(f.precoMax),
  descontoMin: numeroOuNulo(f.descontoMin),
});

function ListaOportunidades(props: { resumo: Resumo; abrir: (id: string) => void; importar: () => void }) {
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_INICIAIS);
  const [limite, setLimite] = useState(50);
  const [nomeCriterio, setNomeCriterio] = useState("");
  const [aviso, setAviso] = useState("");
  const consulta = useCarregar(
    () =>
      api.oportunidades.listar.query({
        site: SITE,
        ...filtrosParaApi(filtros),
        status: filtros.status ? [filtros.status] : undefined,
        situacao: filtros.situacao,
        ordem: filtros.ordem,
        limite,
      }),
    [JSON.stringify(filtros), limite],
  );
  const mudar = <K extends keyof Filtros>(k: K, v: Filtros[K]) => {
    setFiltros((f) => ({ ...f, [k]: v }));
    setLimite(50);
  };
  const salvarCriterio = async (e: FormEvent) => {
    e.preventDefault();
    setAviso("");
    try {
      await api.oportunidades.criterios.salvar.mutate({ site: SITE, nome: nomeCriterio, ...filtrosParaApi(filtros) });
      setNomeCriterio("");
      setAviso("Critério salvo. Itens novos que baterem com ele aparecem em “Critérios e alertas”.");
    } catch (erro) {
      setAviso(mensagemErro(erro));
    }
  };
  const opcoes = consulta.dados?.opcoes;
  const selecao = (rotulo: string, chave: "uf" | "cidade" | "tipo" | "modalidade", valores: string[] = []) => (
    <label>
      {rotulo}
      <select value={filtros[chave]} onChange={(e) => mudar(chave, e.target.value)}>
        <option value="">Todas</option>
        {valores.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="plat-pilha">
      <section className="grupo-cartao" aria-label="Filtros">
        <div className="opo-filtros">
          <label>
            Buscar (nº, cidade, bairro, endereço)
            <input value={filtros.q} onChange={(e) => mudar("q", e.target.value)} />
          </label>
          {selecao("UF", "uf", opcoes?.ufs)}
          {selecao("Cidade", "cidade", opcoes?.cidades)}
          {selecao("Tipo", "tipo", opcoes?.tipos)}
          {selecao("Modalidade", "modalidade", opcoes?.modalidades)}
          <label>
            Preço até (R$)
            <input
              inputMode="numeric"
              value={filtros.precoMax}
              onChange={(e) => mudar("precoMax", e.target.value.replace(/\D/g, ""))}
            />
          </label>
          <label>
            Desconto mínimo (%)
            <input
              inputMode="numeric"
              value={filtros.descontoMin}
              onChange={(e) => mudar("descontoMin", e.target.value.replace(/[^\d]/g, "").slice(0, 2))}
            />
          </label>
          <label>
            Análise
            <select value={filtros.status} onChange={(e) => mudar("status", e.target.value as Filtros["status"])}>
              <option value="">Todas</option>
              {Object.entries(NOME_STATUS).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Situação na fonte
            <select value={filtros.situacao} onChange={(e) => mudar("situacao", e.target.value as Filtros["situacao"])}>
              <option value="na_lista">Na lista</option>
              <option value="saiu_da_lista">Saiu da lista</option>
              <option value="todas">Todas</option>
            </select>
          </label>
          <label>
            Ordenar por
            <select value={filtros.ordem} onChange={(e) => mudar("ordem", e.target.value as Filtros["ordem"])}>
              <option value="nota">Nota de prioridade</option>
              <option value="desconto">Maior desconto</option>
              <option value="preco">Menor preço</option>
              <option value="preco_m2">Menor R$/m²</option>
              <option value="recentes">Entrada mais recente</option>
            </select>
          </label>
          <button type="button" className="plat-botao sec" onClick={() => setFiltros(FILTROS_INICIAIS)}>
            Limpar filtros
          </button>
        </div>
        <form className="opo-linha-acoes" onSubmit={salvarCriterio} style={{ marginTop: 14 }}>
          <label className="opo-campo">
            Salvar estes filtros como critério
            <input
              value={nomeCriterio}
              onChange={(e) => setNomeCriterio(e.target.value)}
              placeholder="Ex.: Casas em Cuiabá até 250 mil"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
          <button type="submit" className="plat-botao sec">
            Salvar critério
          </button>
          {aviso && <span role="status">{aviso}</span>}
        </form>
      </section>

      {consulta.erro ? (
        <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />
      ) : !consulta.dados ? (
        <Carregando texto="Calculando descontos e prioridades…" />
      ) : consulta.dados.total === 0 ? (
        <section className="grupo-cartao">
          {consulta.dados.opcoes.ufs.length === 0 ? (
            <>
              <h2>Nenhuma oportunidade importada</h2>
              <p>Importe a lista da Caixa da UF desejada para começar. Nada é baixado automaticamente nesta versão.</p>
              {props.resumo.podeImportar && (
                <button type="button" className="plat-botao" onClick={props.importar}>
                  <FileUp size={16} aria-hidden="true" /> Importar lista
                </button>
              )}
            </>
          ) : (
            <p className="plat-vazio">Nenhuma oportunidade com estes filtros.</p>
          )}
        </section>
      ) : (
        <section className="grupo-cartao">
          <p className="grupo-ajuda" aria-live="polite">
            {consulta.dados.total} oportunidades
            {consulta.carregando ? " · atualizando…" : ""}. Nota de 0 a 100 só para ordenar a fila; veja os motivos no
            detalhe.
          </p>
          <div className="tabela-rolagem">
            <table className="tabela">
              <caption className="so-leitor">Oportunidades do radar</caption>
              <thead>
                <tr>
                  <th scope="col">Imóvel</th>
                  <th scope="col">Preço</th>
                  <th scope="col">Avaliação</th>
                  <th scope="col">Desconto</th>
                  <th scope="col">R$/m²</th>
                  <th scope="col">Prioridade</th>
                  <th scope="col">Análise</th>
                </tr>
              </thead>
              <tbody>
                {consulta.dados.itens.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <button type="button" className="plat-link" onClick={() => props.abrir(o.id)}>
                        {o.tipo ?? "Imóvel"} · {o.bairro || "bairro não informado"}
                      </button>
                      <small>
                        {o.cidade}/{o.uf} · nº {o.chave} · {o.modalidade || NAO_INFORMADO}
                        {o.situacaoLista === "saiu_da_lista" && ` · saiu da lista em ${data(o.saiuEm)}`}
                      </small>
                    </td>
                    <td className="opo-num">{reais(o.preco)}</td>
                    <td className="opo-num">{reais(o.valorAvaliacao)}</td>
                    <td className="opo-num">{pct(o.calculo.descontoPct)}</td>
                    <td className="opo-num">{reais(o.calculo.precoM2)}</td>
                    <td>
                      <span
                        className={`plat-etiqueta ${o.calculo.prioridade === "alta" ? "" : o.calculo.prioridade === "media" ? "aviso" : "neutra"}`}
                      >
                        {PRIORIDADE[o.calculo.prioridade]} · {o.calculo.nota}
                      </span>
                    </td>
                    <td>{NOME_STATUS[o.analise.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {consulta.dados.total > consulta.dados.itens.length && (
            <button type="button" className="plat-botao sec" onClick={() => setLimite((l) => Math.min(200, l + 50))}>
              {limite >= 200 ? "Refine os filtros para ver mais" : "Mostrar mais"}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

// ---------------- Detalhe ----------------

function DetalheOportunidade(props: { id: string; resumo: Resumo; voltar: () => void }) {
  const d = useCarregar(() => api.oportunidades.obter.query({ site: SITE, id: props.id }), [props.id]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [motivo, setMotivo] = useState("");
  const [nota, setNota] = useState("");
  const [novoItem, setNovoItem] = useState("");
  const [responsavel, setResponsavel] = useState<string | null>(null);
  const acao = async (fn: () => Promise<unknown>) => {
    setOcupado(true);
    setErro("");
    try {
      await fn();
      d.recarregar();
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const voltar = (
    <button type="button" className="plat-botao sec peq" onClick={props.voltar}>
      <ArrowLeft size={16} aria-hidden="true" /> Voltar à lista
    </button>
  );
  if (d.erro)
    return (
      <>
        {voltar}
        <Erro mensagem={d.erro} tentar={d.recarregar} />
      </>
    );
  if (!d.dados) return <Carregando texto="Abrindo a oportunidade…" />;
  const { oportunidade: o, auditoria } = d.dados as NonNullable<Detalhe>;
  const c = o.calculo;
  const pode = props.resumo.podeAnalisar && !ocupado;
  const valorResp = responsavel ?? o.analise.responsavel ?? "";
  const campo = (v: string | number | null | undefined) =>
    v === null || v === undefined || v === "" ? NAO_INFORMADO : v;
  return (
    <div className="plat-pilha">
      <div>{voltar}</div>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      <div className="plat-colunas">
        <div className="plat-pilha">
          <section className="plat-detalhe" aria-labelledby="opo-titulo">
            <div className="grupo-topo">
              <h2 id="opo-titulo">
                {o.tipo ?? "Imóvel"} · {o.bairro || "bairro não informado"}, {o.cidade}/{o.uf}
              </h2>
              <span className={`plat-etiqueta ${o.situacaoLista === "na_lista" ? "" : "alerta"}`}>
                {o.situacaoLista === "na_lista" ? "Na lista da fonte" : `Saiu da lista em ${data(o.saiuEm)}`}
              </span>
            </div>
            <dl>
              <dt>Fonte e nº</dt>
              <dd>
                {o.fonte} · {o.chave}
              </dd>
              <dt>Endereço</dt>
              <dd>{campo(o.endereco)}</dd>
              <dt>Preço</dt>
              <dd className="opo-num">{reais(o.preco)}</dd>
              <dt>Avaliação da fonte</dt>
              <dd className="opo-num">{o.valorAvaliacao === null ? NAO_INFORMADO : reais(o.valorAvaliacao)}</dd>
              <dt>Desconto</dt>
              <dd>
                {pct(c.descontoPct)}
                {c.origemDesconto === "fonte" && " (informado pela fonte)"}
              </dd>
              <dt>Área usada no R$/m²</dt>
              <dd>
                {c.areaBase === null ? NAO_INFORMADO : `${c.areaBase.toLocaleString("pt-BR")} m² (${c.tipoArea})`} ·{" "}
                {reais(c.precoM2)}/m²
              </dd>
              <dt>Modalidade</dt>
              <dd>{campo(o.modalidade)}</dd>
              <dt>Financiamento</dt>
              <dd>{o.financiamento === null ? NAO_INFORMADO : o.financiamento ? "Aceita" : "Não aceita"}</dd>
              <dt>Descrição</dt>
              <dd>{campo(o.descricao)}</dd>
              <dt>Na lista desde</dt>
              <dd>
                {data(o.primeiraVezEm)} · última vez em {data(o.ultimaVezEm)}
              </dd>
            </dl>
            {o.link && (
              <a className="plat-botao sec peq" href={o.link} target="_blank" rel="noreferrer noopener">
                <ExternalLink size={16} aria-hidden="true" /> Ver na fonte (matrícula, edital, regras de despesas)
              </a>
            )}
          </section>

          <section className="plat-detalhe" aria-labelledby="opo-analise">
            <div className="grupo-topo">
              <h2 id="opo-analise">Análise automática</h2>
              <span>
                <span className="opo-nota">{c.nota}</span>/100 · prioridade {PRIORIDADE[c.prioridade].toLowerCase()}
              </span>
            </div>
            <ul className="opo-motivos">
              {c.motivos.map((m) => (
                <li key={m.texto}>
                  <strong>{m.pontos > 0 ? `+${m.pontos}` : m.pontos}</strong>
                  <span>{m.texto}</span>
                </li>
              ))}
            </ul>
            {c.mercado && (
              <p className="grupo-ajuda">
                Mediana do bairro no acervo: {reais(c.mercado.medianaM2)}/m² ({c.mercado.amostra} imóveis à venda ou
                vendidos da imobiliária). É uma referência de anúncio, não um laudo.
              </p>
            )}
            <p className="grupo-aviso">{c.aviso}</p>
          </section>

          <section className="plat-detalhe" aria-labelledby="opo-historico">
            <h2 id="opo-historico">Histórico na fonte</h2>
            {o.historico.length === 0 ? (
              <p className="plat-vazio">Sem mudanças de preço, modalidade ou situação desde a primeira importação.</p>
            ) : (
              <div className="plat-historico">
                {[...o.historico].reverse().map((h) => (
                  <div key={`${h.loteId}-${h.campo}`}>
                    <time dateTime={h.em}>{data(h.em)}</time>
                    <span>
                      {h.campo === "situacao"
                        ? h.novo === "saiu_da_lista"
                          ? "Saiu da lista"
                          : "Voltou à lista"
                        : `${{ preco: "Preço", valorAvaliacao: "Avaliação", modalidade: "Modalidade", financiamento: "Financiamento" }[h.campo]}: ${
                            typeof h.anterior === "number" ? reais(h.anterior) : String(h.anterior ?? "—")
                          } → ${typeof h.novo === "number" ? reais(h.novo) : String(h.novo ?? "—")}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="plat-pilha">
          <section className="plat-detalhe" aria-labelledby="opo-decisao">
            <h2 id="opo-decisao">Decisão humana</h2>
            <p>
              Situação atual: <strong>{NOME_STATUS[o.analise.status]}</strong>
              {o.analise.motivoDescarte && ` — ${o.analise.motivoDescarte}`}
            </p>
            {!props.resumo.podeAnalisar && (
              <p className="grupo-ajuda">Seu perfil só consulta. Pedir a permissão “oportunidades.analisar”.</p>
            )}
            <form
              className="opo-linha-acoes"
              onSubmit={(e) => {
                e.preventDefault();
                void acao(() =>
                  api.oportunidades.definirResponsavel.mutate({ site: SITE, id: o.id, responsavel: valorResp || null }),
                ).then((ok) => ok && setResponsavel(null));
              }}
            >
              <label className="opo-campo">
                Responsável pela análise
                <input
                  value={valorResp}
                  maxLength={80}
                  disabled={!pode}
                  onChange={(e) => setResponsavel(e.target.value)}
                />
              </label>
              <button type="submit" className="plat-botao sec peq" disabled={!pode}>
                Salvar
              </button>
            </form>
            {PROXIMOS[o.analise.status].some((p) => p.status === "descartada") && (
              <label className="opo-campo">
                Motivo (obrigatório para descartar)
                <input value={motivo} maxLength={500} disabled={!pode} onChange={(e) => setMotivo(e.target.value)} />
              </label>
            )}
            <div className="opo-linha-acoes">
              {PROXIMOS[o.analise.status].map((p) => (
                <button
                  key={p.status}
                  type="button"
                  className={`plat-botao peq ${p.status === "descartada" ? "sec" : ""}`}
                  disabled={!pode}
                  onClick={() =>
                    void acao(() =>
                      api.oportunidades.alterarStatus.mutate({
                        site: SITE,
                        id: o.id,
                        status: p.status,
                        motivo: p.status === "descartada" ? motivo : undefined,
                      }),
                    ).then((ok) => ok && setMotivo(""))
                  }
                >
                  {p.rotulo}
                </button>
              ))}
            </div>
            <p className="grupo-ajuda">
              Proposta exige matrícula e edital conferidos; arrematada exige o checklist sem pendências.
            </p>
          </section>

          <section className="plat-detalhe" aria-labelledby="opo-checklist">
            <h2 id="opo-checklist">Checklist de due diligence</h2>
            <div className="opo-checklist">
              {o.analise.checklist.map((item) => (
                <ItemChecklistForm
                  key={`${item.id}-${item.atualizadoEm ?? ""}`}
                  item={item}
                  desabilitado={!pode}
                  salvar={(mudanca) =>
                    acao(() =>
                      api.oportunidades.atualizarChecklist.mutate({ site: SITE, id: o.id, item: item.id, ...mudanca }),
                    )
                  }
                />
              ))}
            </div>
            <form
              className="opo-linha-acoes"
              onSubmit={(e) => {
                e.preventDefault();
                void acao(() =>
                  api.oportunidades.adicionarItemChecklist.mutate({ site: SITE, id: o.id, rotulo: novoItem }),
                ).then((ok) => ok && setNovoItem(""));
              }}
            >
              <label className="opo-campo">
                Novo item
                <input
                  value={novoItem}
                  minLength={3}
                  maxLength={140}
                  required
                  disabled={!pode}
                  onChange={(e) => setNovoItem(e.target.value)}
                />
              </label>
              <button type="submit" className="plat-botao sec peq" disabled={!pode}>
                Incluir
              </button>
            </form>
          </section>

          <section className="plat-detalhe" aria-labelledby="opo-notas">
            <h2 id="opo-notas">Anotações</h2>
            {o.analise.anotacoes.length === 0 ? (
              <p className="plat-vazio">Nenhuma anotação.</p>
            ) : (
              <div className="plat-historico">
                {o.analise.anotacoes.map((a) => (
                  <div key={a.em}>
                    <time dateTime={a.em}>{data(a.em)}</time>
                    <span>
                      <strong>{a.autor}:</strong> {a.texto}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void acao(() => api.oportunidades.anotar.mutate({ site: SITE, id: o.id, texto: nota })).then(
                  (ok) => ok && setNota(""),
                );
              }}
              className="plat-pilha"
              style={{ gap: 8 }}
            >
              <label className="opo-campo">
                Nova anotação
                <textarea
                  value={nota}
                  maxLength={2000}
                  required
                  disabled={!pode}
                  onChange={(e) => setNota(e.target.value)}
                />
              </label>
              <div>
                <button type="submit" className="plat-botao sec peq" disabled={!pode}>
                  Anotar
                </button>
              </div>
            </form>
          </section>

          <section className="plat-detalhe" aria-labelledby="opo-auditoria">
            <h2 id="opo-auditoria">Trilha de auditoria</h2>
            {auditoria.length === 0 ? (
              <p className="plat-vazio">Nenhuma ação registrada nesta oportunidade.</p>
            ) : (
              <div className="plat-historico">
                {auditoria.map((e) => (
                  <div key={e.id}>
                    <time dateTime={e.em}>{data(e.em)}</time>
                    <span>
                      <strong>{e.ator}</strong> · {e.detalhe}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ItemChecklistForm(props: {
  item: Item["analise"]["checklist"][number];
  desabilitado: boolean;
  salvar: (m: { situacao: SituacaoItem; responsavel: string | null; anotacao: string }) => Promise<unknown>;
}) {
  const [situacao, setSituacao] = useState<SituacaoItem>(props.item.situacao);
  const [responsavel, setResponsavel] = useState(props.item.responsavel ?? "");
  const [anotacao, setAnotacao] = useState(props.item.anotacao);
  const mudou =
    situacao !== props.item.situacao ||
    responsavel.trim() !== (props.item.responsavel ?? "") ||
    anotacao.trim() !== props.item.anotacao;
  const base = `chk-${props.item.id}`;
  return (
    <form
      className="opo-item"
      aria-labelledby={`${base}-rotulo`}
      onSubmit={(e) => {
        e.preventDefault();
        void props.salvar({ situacao, responsavel: responsavel.trim() || null, anotacao });
      }}
    >
      <p id={`${base}-rotulo`} className="inteiro">
        {props.item.rotulo}
        {props.item.atualizadoPor && (
          <small className="grupo-ajuda">
            {" "}
            · {props.item.atualizadoPor}, {data(props.item.atualizadoEm)}
          </small>
        )}
      </p>
      <label className="opo-campo">
        Situação
        <select
          value={situacao}
          disabled={props.desabilitado}
          onChange={(e) => setSituacao(e.target.value as SituacaoItem)}
        >
          {Object.entries(SITUACOES).map(([v, n]) => (
            <option key={v} value={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label className="opo-campo">
        Responsável
        <input
          value={responsavel}
          maxLength={80}
          disabled={props.desabilitado}
          onChange={(e) => setResponsavel(e.target.value)}
        />
      </label>
      <button type="submit" className="plat-botao sec peq" disabled={props.desabilitado || !mudou}>
        Salvar item
      </button>
      <label className="opo-campo inteiro">
        Anotação
        <textarea
          value={anotacao}
          maxLength={2000}
          disabled={props.desabilitado}
          onChange={(e) => setAnotacao(e.target.value)}
        />
      </label>
    </form>
  );
}

// ---------------- Importar ----------------

const LIMITE_ARQUIVO = 700 * 1024;

function Importar(props: { resumo: Resumo; aoImportar: () => void }) {
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [fonte, setFonte] = useState(props.resumo.fontes[0]?.id ?? "caixa");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [lote, setLote] = useState<Lote | null>(null);
  if (!props.resumo.podeImportar)
    return (
      <section className="grupo-cartao">
        <p className="plat-vazio">Seu perfil não importa listas. Pedir a permissão “oportunidades.importar”.</p>
      </section>
    );
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!arquivo) return;
    setErro("");
    setLote(null);
    if (arquivo.size > LIMITE_ARQUIVO) {
      setErro("Arquivo grande demais para o painel: importe a lista de uma UF por vez (Lista_imoveis_<UF>.csv).");
      return;
    }
    setOcupado(true);
    try {
      const r = await api.oportunidades.importar.mutate({
        site: SITE,
        fonte,
        arquivo: arquivo.name,
        conteudoBase64: await paraBase64(arquivo),
      });
      setLote(r.lote);
      props.aoImportar();
    } catch (falha) {
      setErro(mensagemErro(falha));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <div className="plat-pilha">
      <section className="grupo-cartao">
        <h2>Importar lista</h2>
        <p>
          Baixe no site da Caixa o arquivo da UF (por exemplo{" "}
          <a href="https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv" rel="noreferrer noopener">
            Lista_imoveis_MT.csv
          </a>
          ) e envie aqui. Reimportar o mesmo arquivo não duplica; mudanças de preço entram no histórico e itens que não
          vierem na lista nova da mesma UF ficam como “saiu da lista”.
        </p>
        <form className="opo-linha-acoes" onSubmit={enviar}>
          <label className="opo-campo">
            Fonte
            <select value={fonte} onChange={(e) => setFonte(e.target.value)}>
              {props.resumo.fontes.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="opo-campo">
            Arquivo CSV
            <input type="file" accept=".csv,text/csv" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} />
          </label>
          <button type="submit" className="plat-botao" disabled={!arquivo || ocupado}>
            <FileUp size={16} aria-hidden="true" /> {ocupado ? "Importando…" : "Importar"}
          </button>
        </form>
        {erro && (
          <p className="grupo-erro" role="alert">
            {erro}
          </p>
        )}
      </section>
      {lote && <RelatorioLote lote={lote} />}
    </div>
  );
}

function RelatorioLote({ lote }: { lote: Lote }) {
  return (
    <section className="grupo-cartao" aria-live="polite">
      <h2>
        {lote.situacao === "falhou"
          ? "A importação falhou"
          : lote.situacao === "concluido_com_erros"
            ? "Importação concluída com linhas recusadas"
            : "Importação concluída"}
      </h2>
      {lote.falhaGeral && <p className="grupo-erro">{lote.falhaGeral}</p>}
      {lote.repetido && <p className="grupo-aviso">Este mesmo arquivo já tinha sido importado; nada foi duplicado.</p>}
      <div className="plat-numeros">
        {(
          [
            ["Linhas lidas", lote.lidos],
            ["Novas", lote.novos],
            ["Com mudança", lote.alterados],
            ["Sem mudança", lote.inalterados],
            ["Saíram da lista", lote.sairam],
            ["Voltaram", lote.voltaram],
            ["Linhas com erro", lote.totalErros],
          ] as [string, number][]
        ).map(([t, v]) => (
          <div className="plat-numero" key={t}>
            <span>{t}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <p className="grupo-ajuda">
        Arquivo {lote.arquivo} · gerado em {lote.dataGeracao ?? "data não informada"} · UFs{" "}
        {lote.escopoUfs.join(", ") || "—"} · por {lote.importadoPor} em {data(lote.importadoEm)}
      </p>
      {lote.erros.length > 0 && (
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Linhas recusadas</caption>
            <thead>
              <tr>
                <th scope="col">Linha</th>
                <th scope="col">Motivo</th>
              </tr>
            </thead>
            <tbody>
              {lote.erros.map((e) => (
                <tr key={`${e.linha}-${e.motivo}`}>
                  <td className="opo-num">{e.linha}</td>
                  <td>{e.motivo}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {lote.totalErros > lote.erros.length && (
            <p className="grupo-ajuda">
              Mostrando {lote.erros.length} de {lote.totalErros} erros.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

// ---------------- Critérios ----------------

function Criterios(props: { abrir: (id: string) => void }) {
  const c = useCarregar(() => api.oportunidades.criterios.listar.query({ site: SITE }), []);
  const [form, setForm] = useState({
    nome: "",
    ufs: "",
    cidades: "",
    tipos: "",
    modalidades: "",
    precoMin: "",
    precoMax: "",
    descontoMin: "",
  });
  const [erro, setErro] = useState("");
  const acao = async (fn: () => Promise<unknown>) => {
    setErro("");
    try {
      await fn();
      c.recarregar();
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    }
  };
  const criar = (e: FormEvent) => {
    e.preventDefault();
    void acao(() =>
      api.oportunidades.criterios.salvar.mutate({
        site: SITE,
        nome: form.nome,
        ufs: lista(form.ufs).map((u) => u.toUpperCase()),
        cidades: lista(form.cidades),
        tipos: lista(form.tipos),
        modalidades: lista(form.modalidades),
        precoMin: numeroOuNulo(form.precoMin),
        precoMax: numeroOuNulo(form.precoMax),
        descontoMin: numeroOuNulo(form.descontoMin),
      }),
    ).then((ok) => ok && setForm({ ...form, nome: "" }));
  };
  const campo = (k: keyof typeof form, rotulo: string, extra: { inputMode?: "numeric"; dica?: string } = {}) => (
    <label>
      {rotulo}
      <input
        value={form[k]}
        inputMode={extra.inputMode}
        placeholder={extra.dica}
        required={k === "nome"}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
      />
    </label>
  );
  return (
    <div className="plat-pilha">
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {c.erro ? (
        <Erro mensagem={c.erro} tentar={c.recarregar} />
      ) : !c.dados ? (
        <Carregando texto="Conferindo alertas…" />
      ) : c.dados.length === 0 ? (
        <p className="plat-vazio">
          Nenhum critério salvo. Crie um abaixo ou salve os filtros da lista. Critérios são seus: cada pessoa vê os
          próprios.
        </p>
      ) : (
        c.dados.map(({ criterio, alertas }) => (
          <section className="grupo-cartao" key={criterio.id} aria-labelledby={`crit-${criterio.id}`}>
            <div className="grupo-topo">
              <h2 id={`crit-${criterio.id}`}>{criterio.nome}</h2>
              <span className={`plat-etiqueta ${alertas.length ? "aviso" : "neutra"}`}>
                {alertas.length} {alertas.length === 1 ? "alerta" : "alertas"}
              </span>
            </div>
            <p className="grupo-ajuda">
              {[
                criterio.ufs.join(", "),
                criterio.cidades.join(", "),
                criterio.tipos.join(", "),
                criterio.modalidades.join(", "),
                criterio.precoMin !== null && `a partir de ${reais(criterio.precoMin)}`,
                criterio.precoMax !== null && `até ${reais(criterio.precoMax)}`,
                criterio.descontoMin !== null && `desconto ≥ ${criterio.descontoMin}%`,
              ]
                .filter(Boolean)
                .join(" · ") || "Sem restrição"}{" "}
              · alertas desde {data(criterio.vistoEm)}
            </p>
            {alertas.length > 0 && (
              <ul className="plat-linhas" style={{ listStyle: "none", padding: 0 }}>
                {alertas.slice(0, 20).map((o) => (
                  <li key={o.id} className="plat-linha">
                    <button type="button" className="plat-link" onClick={() => props.abrir(o.id)}>
                      {o.tipo ?? "Imóvel"} · {o.bairro || "bairro não informado"}, {o.cidade}/{o.uf}
                    </button>
                    <span className="opo-num">{reais(o.preco)}</span>
                    <span>desconto {pct(o.calculo.descontoPct)}</span>
                    <span>nota {o.calculo.nota}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="opo-linha-acoes">
              {alertas.length > 0 && (
                <button
                  type="button"
                  className="plat-botao sec peq"
                  onClick={() =>
                    acao(() => api.oportunidades.criterios.marcarVistos.mutate({ site: SITE, id: criterio.id }))
                  }
                >
                  Marcar alertas como vistos
                </button>
              )}
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() => acao(() => api.oportunidades.criterios.remover.mutate({ site: SITE, id: criterio.id }))}
              >
                Remover critério
              </button>
            </div>
          </section>
        ))
      )}
      <section className="grupo-cartao">
        <h2>Novo critério</h2>
        <p className="grupo-ajuda">Separe vários valores por vírgula. Campo vazio não restringe.</p>
        <form className="opo-filtros" onSubmit={criar}>
          {campo("nome", "Nome")}
          {campo("ufs", "UFs", { dica: "MT, MS" })}
          {campo("cidades", "Cidades", { dica: "Cuiabá, Várzea Grande" })}
          {campo("tipos", "Tipos", { dica: "Casa, Apartamento" })}
          {campo("modalidades", "Modalidades", { dica: "Venda Direta" })}
          {campo("precoMin", "Preço mínimo (R$)", { inputMode: "numeric" })}
          {campo("precoMax", "Preço máximo (R$)", { inputMode: "numeric" })}
          {campo("descontoMin", "Desconto mínimo (%)", { inputMode: "numeric" })}
          <button type="submit" className="plat-botao">
            Salvar critério
          </button>
        </form>
      </section>
    </div>
  );
}

// ---------------- Lotes ----------------

function Lotes() {
  const l = useCarregar(() => api.oportunidades.lotes.query({ site: SITE }), []);
  if (l.erro) return <Erro mensagem={l.erro} tentar={l.recarregar} />;
  if (!l.dados) return <Carregando texto="Carregando importações…" />;
  if (l.dados.length === 0) return <p className="plat-vazio">Nenhuma importação registrada.</p>;
  return (
    <section className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Importações</h2>
        <button type="button" className="plat-botao sec peq" onClick={l.recarregar}>
          <RefreshCw size={16} aria-hidden="true" /> Atualizar
        </button>
      </div>
      <div className="tabela-rolagem">
        <table className="tabela">
          <caption className="so-leitor">Lotes importados</caption>
          <thead>
            <tr>
              <th scope="col">Quando</th>
              <th scope="col">Arquivo</th>
              <th scope="col">Resultado</th>
              <th scope="col">Erros</th>
            </tr>
          </thead>
          <tbody>
            {l.dados.map((lote) => (
              <tr key={lote.id}>
                <td>
                  {data(lote.importadoEm)}
                  <small>{lote.importadoPor}</small>
                </td>
                <td>
                  {lote.arquivo}
                  <small>
                    {lote.fonte} · gerado em {lote.dataGeracao ?? "—"}
                    {lote.repetido && " · arquivo repetido"}
                  </small>
                </td>
                <td>
                  {lote.situacao === "falhou"
                    ? lote.falhaGeral
                    : `${lote.novos} novas, ${lote.alterados} com mudança, ${lote.sairam} saíram, ${lote.voltaram} voltaram`}
                </td>
                <td>
                  {lote.totalErros === 0 ? (
                    "—"
                  ) : (
                    <details>
                      <summary>{lote.totalErros} linhas</summary>
                      <ul>
                        {lote.erros.slice(0, 50).map((e) => (
                          <li key={`${e.linha}-${e.motivo}`}>
                            Linha {e.linha}: {e.motivo}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
