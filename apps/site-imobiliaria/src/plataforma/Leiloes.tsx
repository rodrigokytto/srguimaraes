import type { AppRouter } from "@plataforma/api/catalogo";
import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";
import {
  AlertTriangle,
  Bell,
  BellOff,
  Check,
  Download,
  ExternalLink,
  Gavel,
  MapPin,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  Upload,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, dinheiro, Erro, milhoes, numero, quando } from "./comum";
import "./leiloes.css";

type S = inferRouterOutputs<AppRouter>["leiloes"]["admin"];
type E = inferRouterInputs<AppRouter>["leiloes"]["admin"];
type Filtros = E["buscar"];
type Item = S["buscar"]["itens"][number];
type Parametros = NonNullable<Filtros["parametros"]>;
type Aba = "buscar" | "regional" | "acompanhando" | "alertas" | "fontes";

const TIPOS = [
  ["casa", "Casa"],
  ["apartamento", "Apartamento"],
  ["terreno", "Terreno"],
  ["comercial", "Comercial"],
  ["rural", "Rural"],
  ["galpao", "Galpão"],
  ["outro", "Outro"],
] as const;
const MODALIDADES = [
  ["venda_direta", "Venda direta online"],
  ["venda_online", "Venda online"],
  ["licitacao", "Licitação aberta"],
  ["leilao_sfi", "Leilão SFI"],
  ["leilao_judicial", "Leilão judicial"],
  ["leilao_extrajudicial", "Leilão extrajudicial"],
] as const;
const FONTES = [
  ["caixa", "Caixa"],
  ["uniao", "União (SPU)"],
  ["judicial", "Judicial"],
  ["extrajudicial", "Extrajudicial"],
  ["banco", "Outros bancos"],
  ["parceiro", "Parceiros"],
  ["manual", "Indicação"],
] as const;
const NOME_FONTE_TELA = Object.fromEntries(FONTES) as Record<string, string>;
const dataCurta = (v: string | Date | null | undefined) =>
  v ? new Date(v).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "—";
const dataHora = (v: string | Date | null | undefined) =>
  v
    ? new Date(v).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const REGIOES = ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"];
const ORDENS = [
  ["pontuacao", "Melhor nota"],
  ["desconto", "Maior desconto"],
  ["menor_preco", "Menor preço"],
  ["maior_preco", "Maior preço"],
  ["preco_m2", "Menor preço do m²"],
  ["recentes", "Mais recentes"],
] as const;
const SITUACOES = [
  ["acompanhando", "Acompanhando"],
  ["em_analise", "Em análise"],
  ["oferecido", "Oferecido a cliente"],
  ["proposta", "Proposta / lance"],
  ["arrematado", "Arrematado"],
  ["descartado", "Descartado"],
] as const;

/** Grade de UFs que lembra o mapa do Brasil (coluna, linha). */
const GRADE_UF: Record<string, [number, number]> = {
  RR: [2, 0],
  AP: [4, 0],
  AM: [1, 1],
  PA: [3, 1],
  MA: [4, 1],
  CE: [5, 1],
  RN: [6, 1],
  AC: [0, 2],
  RO: [1, 2],
  TO: [3, 2],
  PI: [4, 2],
  PE: [5, 2],
  PB: [6, 2],
  MT: [2, 3],
  DF: [3, 3],
  BA: [4, 3],
  SE: [5, 3],
  AL: [6, 3],
  MS: [2, 4],
  GO: [3, 4],
  MG: [4, 4],
  ES: [5, 4],
  PR: [2, 5],
  SP: [3, 5],
  RJ: [4, 5],
  SC: [2, 6],
  RS: [2, 7],
};

const FILTROS_INICIAIS: Filtros = { ordem: "pontuacao", pagina: 1, porPagina: 24 };

function lerFiltros(): Filtros {
  try {
    const f = JSON.parse(sessionStorage.getItem("leiloes-filtros") ?? "null") as Filtros | null;
    return f ? { ...FILTROS_INICIAIS, ...f, pagina: 1 } : FILTROS_INICIAIS;
  } catch {
    return FILTROS_INICIAIS;
  }
}

function useAtrasado<T>(valor: T, ms = 350): T {
  const [v, setV] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setV(valor), ms);
    return () => clearTimeout(t);
  }, [valor, ms]);
  return v;
}

const pct = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const alternar = <T,>(lista: T[] | undefined, v: T) => {
  const l = lista ?? [];
  const nova = l.includes(v) ? l.filter((x) => x !== v) : [...l, v];
  return nova.length ? nova : undefined;
};
/** A Caixa manda bairro em maiúsculas: "JARDIM ALMEIDA" → "Jardim Almeida". */
const titulo = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(/-])(\p{L})/gu, (_m, a: string, l: string) => a + l.toUpperCase())
    .replace(/\b(De|Da|Do|Das|Dos|E)\b/g, (p) => p.toLowerCase());
const numeroOuNada = (s: string) => {
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return s.trim() && Number.isFinite(n) ? n : undefined;
};

export function Leiloes() {
  const [aba, setAba] = useState<Aba>("buscar");
  const [filtros, setFiltros] = useState<Filtros>(lerFiltros);
  const [detalhe, setDetalhe] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const painel = useCarregar(() => api.leiloes.admin.painel.query(), []);

  useEffect(() => {
    try {
      sessionStorage.setItem("leiloes-filtros", JSON.stringify(filtros));
    } catch {
      /* sem armazenamento: vale nesta visita */
    }
  }, [filtros]);

  const mudar = (f: Partial<Filtros>) => setFiltros((a) => ({ ...a, ...f, pagina: f.pagina ?? 1 }));
  const verNaBusca = (f: Partial<Filtros>) => {
    setFiltros({ ...FILTROS_INICIAIS, ...f });
    setAba("buscar");
  };

  const atualizarTudo = async () => {
    setOcupado("Coletando Caixa, União, parceiros e Banco Central e conferindo o que mudou…");
    setAviso(null);
    try {
      const r = await api.leiloes.admin.importarFonte.mutate({ fonte: "todas" });
      setAviso(
        r.resultados
          .map(
            (x) =>
              `${NOME_FONTE_TELA[x.fonte] ?? x.fonte.replace(/^parceiro: /, "")}: ${x.ok ? x.mensagem : `falhou (${x.mensagem})`}`,
          )
          .join(" · "),
      );
      painel.recarregar();
    } catch (e) {
      setAviso(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };

  const exportar = async () => {
    setOcupado("Montando a planilha…");
    try {
      const r = await api.leiloes.admin.exportar.mutate(filtros);
      const url = URL.createObjectURL(new Blob([r.conteudo], { type: "text/csv;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = r.nome;
      a.click();
      URL.revokeObjectURL(url);
      setAviso(
        `Planilha com ${numero(r.total)} oportunidades baixada${r.total >= 5000 ? " (limite de 5.000 linhas: refine os filtros para ter o resto)" : ""}.`,
      );
    } catch (e) {
      setAviso(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };

  if (painel.erro && !painel.dados) return <Erro mensagem={painel.erro} tentar={painel.recarregar} />;
  if (!painel.dados) return <Carregando texto="Carregando as oportunidades de leilão e venda direta…" />;
  const d = painel.dados;
  const ultima = d.importacoes[0];
  const alertas = d.alertas.reduce((a, x) => a + x.novidades, 0);

  return (
    <>
      <header className="plat-topo">
        <div>
          <h1 className="lei-titulo">
            <Gavel aria-hidden="true" /> Radar de oportunidades: leilões e vendas de banco
          </h1>
          <p>
            Caixa, União, leiloeiros e bancos parceiros num lugar só, com o município e a população do IBGE, os juros do
            Banco Central, o custo total de arrematação, os riscos e a nota.{" "}
            {ultima ? (
              <>
                Última atualização {quando(ultima.fim)}
                {ultima.dataGeracaoFonte ? ` (lista de ${ultima.dataGeracaoFonte})` : ""}.
              </>
            ) : (
              "Ainda sem importação."
            )}
          </p>
        </div>
        <div className="plat-acoes">
          <button type="button" className="plat-botao" onClick={atualizarTudo} disabled={!!ocupado}>
            <RefreshCw aria-hidden="true" /> Atualizar todas as fontes
          </button>
          <button type="button" className="plat-botao sec" onClick={exportar} disabled={!!ocupado}>
            <Download aria-hidden="true" /> Planilha
          </button>
        </div>
      </header>
      {ocupado && <Carregando texto={ocupado} />}
      {aviso && (
        <div className="plat-aviso-topo" role="status">
          {aviso}{" "}
          <button type="button" className="plat-link" onClick={() => setAviso(null)}>
            Fechar
          </button>
        </div>
      )}

      <section aria-label="Números do radar" className="plat-numeros lei-numeros">
        <button type="button" className="plat-numero" onClick={() => verNaBusca({})}>
          <span>Oportunidades ativas</span>
          <strong>{numero(d.totalAtivas)}</strong>
          <small>{milhoes(d.resumo.valorTotal)} em preço mínimo</small>
        </button>
        <button type="button" className="plat-numero" onClick={() => verNaBusca({ novosDias: 7, ordem: "recentes" })}>
          <span>Novas em 7 dias</span>
          <strong>{numero(d.resumo.novos7Dias)}</strong>
          <small>entraram na lista</small>
        </button>
        <button
          type="button"
          className="plat-numero"
          onClick={() => verNaBusca({ baixouPreco: true, ordem: "desconto" })}
        >
          <span>Baixaram de preço</span>
          <strong>{numero(d.resumo.baixaramPreco)}</strong>
          <small>desde a importação anterior</small>
        </button>
        <div className="plat-numero">
          <span>Desconto médio</span>
          <strong>{pct(d.resumo.descontoMedio)}</strong>
          <small>sobre a avaliação da fonte</small>
        </div>
        <button type="button" className="plat-numero" onClick={() => verNaBusca({ aceitaFinanciamento: true })}>
          <span>Aceitam financiamento</span>
          <strong>{numero(d.resumo.comFinanciamento)}</strong>
          <small>{d.totalAtivas ? pct((d.resumo.comFinanciamento / d.totalAtivas) * 100) : "—"} do total</small>
        </button>
        <button type="button" className={`plat-numero ${alertas ? "alerta" : ""}`} onClick={() => setAba("alertas")}>
          <span>Alertas das buscas salvas</span>
          <strong>{numero(alertas)}</strong>
          <small>
            {d.alertas.length} buscas · {d.acompanhando} acompanhando
          </small>
        </button>
      </section>

      {!d.totalAtivas && (
        <div className="plat-aviso-topo">
          Ainda não há oportunidades. Clique em <strong>Atualizar todas as fontes</strong> para baixar a lista oficial
          do Brasil todo, ou envie o arquivo em{" "}
          <button type="button" className="plat-link" onClick={() => setAba("fontes")}>
            Fontes e importação
          </button>
          .
        </div>
      )}

      <div className="plat-abas lei-abas" role="tablist" aria-label="Seções do radar">
        {(
          [
            ["buscar", "Buscar oportunidades"],
            ["regional", "Mapa regional"],
            ["acompanhando", `Acompanhando (${d.acompanhando})`],
            ["alertas", `Buscas salvas e alertas${alertas ? ` (${alertas})` : ""}`],
            ["fontes", "Fontes e importação"],
          ] as [Aba, string][]
        ).map(([id, rotulo]) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)}>
            {rotulo}
          </button>
        ))}
      </div>

      {aba === "buscar" && <Buscar filtros={filtros} mudar={mudar} setFiltros={setFiltros} abrir={setDetalhe} />}
      {aba === "regional" && (
        <Regional filtros={filtros} ufs={d.porUf} verNaBusca={(f) => verNaBusca({ ...filtros, ...f })} />
      )}
      {aba === "acompanhando" && <Acompanhando abrir={setDetalhe} />}
      {aba === "alertas" && <Alertas verNaBusca={verNaBusca} abrir={setDetalhe} aoMudar={painel.recarregar} />}
      {aba === "fontes" && <Fontes fontes={d.fontes} taxas={d.taxas} aoImportar={painel.recarregar} />}

      {detalhe && (
        <Detalhe
          id={detalhe}
          parametrosBusca={filtros.parametros}
          fechar={() => setDetalhe(null)}
          abrir={setDetalhe}
          aoMudar={painel.recarregar}
        />
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Buscar */

function Buscar(props: {
  filtros: Filtros;
  mudar: (f: Partial<Filtros>) => void;
  setFiltros: (f: Filtros) => void;
  abrir: (id: string) => void;
}) {
  const { filtros, mudar } = props;
  const atrasado = useAtrasado(filtros);
  const r = useCarregar(() => api.leiloes.admin.buscar.query(atrasado), [JSON.stringify(atrasado)]);
  const uf = filtros.ufs?.length === 1 ? filtros.ufs[0] : undefined;
  const loc = useCarregar(() => api.leiloes.admin.localidades.query({ uf }), [uf]);
  const [nomeBusca, setNomeBusca] = useState("");
  const [salva, setSalva] = useState<string | null>(null);
  const [pessoal, setPessoal] = useState(false);
  const [verCustos, setVerCustos] = useState(false);
  const [filtrosCelular, setFiltrosCelular] = useState(false);
  const qtdFiltros = Object.entries(filtros).filter(
    ([k, v]) => !["ordem", "pagina", "porPagina", "parametros"].includes(k) && v !== undefined,
  ).length;

  const salvar = async () => {
    const nome = nomeBusca.trim() || descreverFiltros(filtros) || "Todas as oportunidades";
    try {
      const { parametros: _p, ...f } = filtros;
      await api.leiloes.admin.buscas.salvar.mutate({ nome, filtros: f, escopo: pessoal ? "pessoal" : "equipe" });
      setSalva(`Busca "${nome}" salva. O radar avisa quando entrar imóvel novo ou baixar o preço.`);
      setNomeBusca("");
    } catch (e) {
      setSalva(mensagemErro(e));
    }
  };

  return (
    <div className="lei-busca">
      <button
        type="button"
        className="plat-botao sec lei-mostrar-filtros"
        aria-expanded={filtrosCelular}
        aria-controls="lei-filtros"
        onClick={() => setFiltrosCelular(!filtrosCelular)}
      >
        <SlidersHorizontal aria-hidden="true" />{" "}
        {filtrosCelular ? "Esconder filtros" : `Filtros${qtdFiltros ? ` (${qtdFiltros})` : ""}`}
      </button>
      <aside id="lei-filtros" className={`lei-filtros ${filtrosCelular ? "aberto" : ""}`} aria-label="Filtros">
        <div className="lei-filtros-topo">
          <strong>
            <SlidersHorizontal aria-hidden="true" /> Filtros {qtdFiltros ? `(${qtdFiltros})` : ""}
          </strong>
          {qtdFiltros > 0 && (
            <button
              type="button"
              className="plat-link"
              onClick={() =>
                props.setFiltros({ ...FILTROS_INICIAIS, ordem: filtros.ordem, parametros: filtros.parametros })
              }
            >
              Limpar
            </button>
          )}
        </div>

        <Grupo titulo="Localização">
          <div className="plat-filtros">
            {REGIOES.map((reg) => (
              <button
                key={reg}
                type="button"
                aria-pressed={!!filtros.regioes?.includes(reg)}
                onClick={() => mudar({ regioes: alternar(filtros.regioes, reg) })}
              >
                {reg}
              </button>
            ))}
          </div>
          <label className="plat-rotulo">
            Estado
            <select
              className="plat-campo"
              value={uf ?? ""}
              onChange={(e) =>
                mudar({
                  ufs: e.target.value ? [e.target.value] : undefined,
                  cidades: undefined,
                  mesorregioes: undefined,
                  regioesIntermediarias: undefined,
                })
              }
            >
              <option value="">Todos os estados</option>
              {(loc.dados?.ufs ?? []).map((u) => (
                <option key={u.uf} value={u.uf}>
                  {u.uf} — {numero(u.total)}
                </option>
              ))}
            </select>
          </label>
          {uf && loc.dados && (
            <>
              <label className="plat-rotulo">
                Região intermediária (IBGE)
                <select
                  className="plat-campo"
                  value={filtros.regioesIntermediarias?.[0] ?? ""}
                  onChange={(e) => mudar({ regioesIntermediarias: e.target.value ? [e.target.value] : undefined })}
                >
                  <option value="">Todas</option>
                  {loc.dados.regioesIntermediarias.map((m) => (
                    <option key={m.nome} value={m.nome}>
                      {m.nome} — {numero(m.total)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="plat-rotulo">
                Mesorregião
                <select
                  className="plat-campo"
                  value={filtros.mesorregioes?.[0] ?? ""}
                  onChange={(e) => mudar({ mesorregioes: e.target.value ? [e.target.value] : undefined })}
                >
                  <option value="">Todas</option>
                  {loc.dados.mesorregioes.map((m) => (
                    <option key={m.nome} value={m.nome}>
                      {m.nome} — {numero(m.total)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
          <CampoCidades filtros={filtros} mudar={mudar} cidades={loc.dados?.cidades ?? []} uf={uf} />
          <label className="plat-rotulo">
            Bairro
            <input
              className="plat-campo"
              value={filtros.bairro ?? ""}
              placeholder="Parte do nome"
              onChange={(e) => mudar({ bairro: e.target.value || undefined })}
            />
          </label>
        </Grupo>

        <Grupo titulo="Fonte">
          <div className="plat-filtros">
            {FONTES.map(([v, n]) => (
              <button
                key={v}
                type="button"
                aria-pressed={!!filtros.fontes?.includes(v)}
                onClick={() => mudar({ fontes: alternar(filtros.fontes, v) })}
              >
                {n}
              </button>
            ))}
          </div>
          <label className="plat-rotulo">
            Tamanho da cidade (IBGE)
            <select
              className="plat-campo"
              value={filtros.populacaoMin ?? ""}
              onChange={(e) => mudar({ populacaoMin: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Qualquer tamanho</option>
              <option value="30000">Acima de 30 mil habitantes</option>
              <option value="100000">Acima de 100 mil habitantes</option>
              <option value="500000">Acima de 500 mil habitantes</option>
            </select>
          </label>
        </Grupo>

        <Grupo titulo="Imóvel">
          <div className="plat-filtros">
            {TIPOS.map(([v, n]) => (
              <button
                key={v}
                type="button"
                aria-pressed={!!filtros.tipos?.includes(v)}
                onClick={() => mudar({ tipos: alternar(filtros.tipos, v) })}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="lei-dupla">
            <CampoNumero rotulo="Preço mínimo" valor={filtros.precoMin} aoMudar={(v) => mudar({ precoMin: v })} />
            <CampoNumero rotulo="Preço máximo" valor={filtros.precoMax} aoMudar={(v) => mudar({ precoMax: v })} />
          </div>
          <div className="lei-dupla">
            <CampoNumero rotulo="Área mínima (m²)" valor={filtros.areaMin} aoMudar={(v) => mudar({ areaMin: v })} />
            <CampoNumero
              rotulo="Quartos (mín.)"
              valor={filtros.quartosMin}
              aoMudar={(v) => mudar({ quartosMin: v === undefined ? undefined : Math.round(v) })}
            />
          </div>
        </Grupo>

        <Grupo titulo="Negócio">
          <label className="plat-rotulo">
            Desconto mínimo sobre a avaliação: <strong>{filtros.descontoMin ?? 0}%</strong>
            <input
              type="range"
              min={0}
              max={90}
              step={5}
              value={filtros.descontoMin ?? 0}
              onChange={(e) => mudar({ descontoMin: Number(e.target.value) || undefined })}
            />
          </label>
          <label className="plat-rotulo">
            Nota mínima: <strong>{filtros.pontuacaoMin ?? 0}</strong>
            <input
              type="range"
              min={0}
              max={95}
              step={5}
              value={filtros.pontuacaoMin ?? 0}
              onChange={(e) => mudar({ pontuacaoMin: Number(e.target.value) || undefined })}
            />
          </label>
          <div className="plat-filtros">
            {MODALIDADES.map(([v, n]) => (
              <button
                key={v}
                type="button"
                aria-pressed={!!filtros.modalidades?.includes(v)}
                onClick={() => mudar({ modalidades: alternar(filtros.modalidades, v) })}
              >
                {n}
              </button>
            ))}
          </div>
          <Marcar
            rotulo="Aceita financiamento"
            marcado={filtros.aceitaFinanciamento === true}
            aoMudar={(m) => mudar({ aceitaFinanciamento: m || undefined })}
          />
          <Marcar
            rotulo="Aceita FGTS (quando informado)"
            marcado={!!filtros.aceitaFgts}
            aoMudar={(m) => mudar({ aceitaFgts: m || undefined })}
          />
          <label className="plat-rotulo">
            Leilão ou sessão marcada
            <select
              className="plat-campo"
              value={filtros.leilaoEmDias ?? ""}
              onChange={(e) => mudar({ leilaoEmDias: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Com ou sem data</option>
              <option value="7">Nos próximos 7 dias</option>
              <option value="30">Nos próximos 30 dias</option>
              <option value="90">Nos próximos 90 dias</option>
            </select>
          </label>
          <Marcar
            rotulo="Baixou de preço"
            marcado={!!filtros.baixouPreco}
            aoMudar={(m) => mudar({ baixouPreco: m || undefined })}
          />
          <label className="plat-rotulo">
            Entrou ou mudou de preço em
            <select
              className="plat-campo"
              value={filtros.novosDias ?? ""}
              onChange={(e) => mudar({ novosDias: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Qualquer data</option>
              <option value="1">Último dia</option>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
            </select>
          </label>
          <label className="plat-rotulo">
            Situação na fonte
            <select
              className="plat-campo"
              value={filtros.situacaoFonte ?? "na_lista"}
              onChange={(e) =>
                mudar({
                  situacaoFonte: e.target.value === "na_lista" ? undefined : (e.target.value as "saiu" | "todas"),
                })
              }
            >
              <option value="na_lista">Ainda na lista</option>
              <option value="saiu">Saiu da lista</option>
              <option value="todas">Todas</option>
            </select>
          </label>
          <span className="plat-rotulo">Na análise da equipe</span>
          <div className="plat-filtros">
            {([["fora", "Fora da fila"], ...SITUACOES] as const).map(([v, n]) => (
              <button
                key={v}
                type="button"
                aria-pressed={!!filtros.analise?.includes(v)}
                onClick={() => mudar({ analise: alternar(filtros.analise, v) })}
              >
                {n}
              </button>
            ))}
          </div>
          <label className="plat-rotulo">
            Palavra (código, endereço, descrição)
            <input
              className="plat-campo"
              value={filtros.texto ?? ""}
              onChange={(e) => mudar({ texto: e.target.value || undefined })}
            />
          </label>
        </Grupo>

        <Grupo titulo="Custos da conta" aberto={verCustos} alternar={() => setVerCustos(!verCustos)}>
          <p className="lei-nota">
            Valem para a nota, o custo total e a margem de todos os imóveis. Confira a alíquota do ITBI na prefeitura.
          </p>
          <Parametros valor={filtros.parametros ?? {}} aoMudar={(p) => mudar({ parametros: p })} />
        </Grupo>

        <div className="lei-salvar">
          <input
            className="plat-campo"
            placeholder="Nome da busca (opcional)"
            value={nomeBusca}
            onChange={(e) => setNomeBusca(e.target.value)}
          />
          <Marcar rotulo="Só para mim (a equipe não vê)" marcado={pessoal} aoMudar={setPessoal} />
          <button type="button" className="plat-botao" onClick={salvar}>
            <Bell aria-hidden="true" /> Salvar e avisar
          </button>
          {salva && (
            <p className="lei-nota" role="status">
              {salva}
            </p>
          )}
        </div>
      </aside>

      <div className="lei-resultados">
        <div className="lei-resultados-topo">
          <div aria-live="polite">
            {r.dados ? (
              <>
                <strong>{numero(r.dados.total)} oportunidades</strong>
                {r.dados.resumo.descontoMedio !== null && <> · desconto médio {pct(r.dados.resumo.descontoMedio)}</>}
                {" · "}
                {numero(r.dados.resumo.comFinanciamento)} com financiamento
              </>
            ) : (
              "Buscando…"
            )}
          </div>
          <label className="plat-rotulo lei-ordem">
            Ordenar
            <select
              className="plat-campo"
              value={filtros.ordem}
              onChange={(e) => mudar({ ordem: e.target.value as Filtros["ordem"] })}
            >
              {ORDENS.map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        </div>
        {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
        {r.dados && r.dados.facetas.cidades.length > 1 && (
          <div className="lei-facetas">
            <MapPin aria-hidden="true" />
            {r.dados.facetas.cidades.slice(0, 12).map((c) => (
              <button
                key={c.valor}
                type="button"
                className="plat-etiqueta"
                onClick={() => mudar({ cidades: [c.valor] })}
              >
                {c.valor} <span>{numero(c.total)}</span>
              </button>
            ))}
          </div>
        )}
        {r.dados && !r.dados.total && (
          <div className="plat-vazio">
            Nenhuma oportunidade com esses filtros. Tire algum filtro ou amplie a região.
          </div>
        )}
        <div className={`lei-cartoes ${r.carregando ? "carregando" : ""}`}>
          {(r.dados?.itens ?? []).map((i) => (
            <Cartao key={i.id} i={i} abrir={() => props.abrir(i.id)} />
          ))}
        </div>
        {r.dados && r.dados.paginas > 1 && (
          <nav className="lei-paginas" aria-label="Páginas">
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={r.dados.pagina <= 1}
              onClick={() => mudar({ pagina: r.dados!.pagina - 1 })}
            >
              Anterior
            </button>
            <span>
              Página {r.dados.pagina} de {numero(r.dados.paginas)}
            </span>
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={r.dados.pagina >= r.dados.paginas}
              onClick={() => mudar({ pagina: r.dados!.pagina + 1 })}
            >
              Próxima
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}

function descreverFiltros(f: Filtros): string {
  const partes = [
    f.tipos?.map((t) => TIPOS.find((x) => x[0] === t)?.[1]).join("/"),
    f.cidades?.join(", "),
    f.mesorregioes?.join(", "),
    f.ufs?.join(", "),
    f.regioes?.join(", "),
    f.precoMax ? `até ${milhoes(f.precoMax)}` : "",
    f.descontoMin ? `${f.descontoMin}%+ desconto` : "",
    f.aceitaFinanciamento ? "com financiamento" : "",
  ].filter(Boolean);
  return partes.join(" · ").slice(0, 80);
}

function CampoCidades({
  filtros,
  mudar,
  cidades,
  uf,
}: {
  filtros: Filtros;
  mudar: (f: Partial<Filtros>) => void;
  cidades: S["localidades"]["cidades"];
  uf?: string;
}) {
  const [texto, setTexto] = useState("");
  const lista = useMemo(
    () => [...cidades].sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR")),
    [cidades],
  );
  const adicionar = (nome: string) => {
    const n = nome.trim();
    if (!n) return;
    const certo = cidades.find((c) => c.nome.toLowerCase() === n.toLowerCase())?.nome ?? n;
    mudar({ cidades: [...new Set([...(filtros.cidades ?? []), certo])] });
    setTexto("");
  };
  return (
    <div className="plat-rotulo">
      <label htmlFor="lei-cidade">
        Cidade {uf ? `(${numero(cidades.filter((c) => c.total).length)} com oferta em ${uf})` : ""}
      </label>
      <input
        id="lei-cidade"
        className="plat-campo"
        list="lei-cidades"
        value={texto}
        placeholder={uf ? "Escolha ou digite" : "Digite e tecle Enter"}
        onChange={(e) => {
          setTexto(e.target.value);
          if (cidades.some((c) => c.nome === e.target.value)) adicionar(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            adicionar(texto);
          }
        }}
      />
      <datalist id="lei-cidades">
        {lista.map((c) => (
          <option key={c.nome} value={c.nome}>
            {c.total ? `${c.total} oportunidades` : "sem oferta agora"}
          </option>
        ))}
      </datalist>
      {!!filtros.cidades?.length && (
        <div className="plat-chips">
          {filtros.cidades.map((c) => (
            <button
              key={c}
              type="button"
              className="plat-etiqueta"
              onClick={() => mudar({ cidades: alternar(filtros.cidades, c) })}
              aria-label={`Tirar ${c}`}
            >
              {c} <X aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Grupo({
  titulo,
  children,
  aberto = true,
  alternar: alt,
}: {
  titulo: string;
  children: ReactNode;
  aberto?: boolean;
  alternar?: () => void;
}) {
  return (
    <fieldset className="lei-grupo">
      <legend>
        {alt ? (
          <button type="button" className="plat-link" aria-expanded={aberto} onClick={alt}>
            {titulo} {aberto ? "▴" : "▾"}
          </button>
        ) : (
          titulo
        )}
      </legend>
      {aberto && children}
    </fieldset>
  );
}

function CampoNumero({
  rotulo,
  valor,
  aoMudar,
}: {
  rotulo: string;
  valor: number | undefined;
  aoMudar: (v: number | undefined) => void;
}) {
  const [texto, setTexto] = useState(valor === undefined ? "" : String(valor));
  useEffect(() => {
    setTexto(valor === undefined ? "" : String(valor));
  }, [valor]);
  return (
    <label className="plat-rotulo">
      {rotulo}
      <input
        className="plat-campo"
        inputMode="decimal"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => aoMudar(numeroOuNada(texto))}
        onKeyDown={(e) => e.key === "Enter" && aoMudar(numeroOuNada(texto))}
      />
    </label>
  );
}

function Marcar({ rotulo, marcado, aoMudar }: { rotulo: string; marcado: boolean; aoMudar: (m: boolean) => void }) {
  return (
    <label className="lei-marcar">
      <input type="checkbox" checked={marcado} onChange={(e) => aoMudar(e.target.checked)} /> {rotulo}
    </label>
  );
}

function Parametros({ valor, aoMudar }: { valor: Parametros; aoMudar: (p: Parametros) => void }) {
  const campos: [keyof Parametros, string, number][] = [
    ["itbiPct", "ITBI (%)", 2],
    ["registroPct", "Escritura e registro (%)", 1.5],
    ["comissaoLeiloeiroPct", "Comissão do leiloeiro (%)", 5],
    ["reformaPct", "Reforma (% do preço)", 0],
    ["debitosEstimados", "Débitos estimados (R$)", 0],
    ["desocupacao", "Desocupação (R$)", 0],
  ];
  return (
    <div className="lei-parametros">
      {campos.map(([k, n, padrao]) => (
        <CampoNumero
          key={k}
          rotulo={`${n} · padrão ${padrao.toLocaleString("pt-BR")}`}
          valor={valor[k]}
          aoMudar={(v) => aoMudar({ ...valor, [k]: v })}
        />
      ))}
    </div>
  );
}

function Nota({ v }: { v: number }) {
  return (
    <span
      className={`lei-nota-selo ${v >= 70 ? "alta" : v >= 50 ? "media" : "baixa"}`}
      title="Nota de 0 a 100: desconto, margem, financiamento, modalidade, tipo e riscos"
    >
      {v}
    </span>
  );
}

function Cartao({ i, abrir }: { i: Item; abrir: () => void }) {
  const area = i.areaPrivativa ?? i.areaTerreno;
  return (
    <article className="lei-cartao">
      <button
        type="button"
        className="lei-cartao-botao"
        onClick={abrir}
        aria-label={`${i.nomeTipo} em ${i.cidade}, ${dinheiro(i.preco)}: ver detalhe`}
      >
        <div className="lei-cartao-topo">
          <Nota v={i.pontuacao} />
          <div>
            <strong>
              {i.nomeTipo} · {i.cidade}/{i.uf}
            </strong>
            <span>{i.bairro ? titulo(i.bairro) : "Bairro não informado"}</span>
          </div>
          {!!i.descontoPct && <span className="lei-desconto">−{pct(i.descontoPct)}</span>}
        </div>
        <div className="lei-precos">
          <div>
            <span>Preço mínimo</span>
            <strong>{dinheiro(i.preco)}</strong>
            {i.baixouPreco && i.precoAnterior && (
              <small className="lei-baixou">
                <TrendingDown aria-hidden="true" /> era {dinheiro(i.precoAnterior)}
              </small>
            )}
          </div>
          <div>
            <span>Avaliação</span>
            <strong>{i.avaliacao ? dinheiro(i.avaliacao) : "—"}</strong>
          </div>
          <div>
            <span>Custo total</span>
            <strong>{dinheiro(i.custoTotal)}</strong>
            {i.margemPct !== null && (
              <small className={i.margemPct > 0 ? "lei-positivo" : "lei-negativo"}>margem {pct(i.margemPct)}</small>
            )}
          </div>
        </div>
        <div className="lei-cartao-rodape">
          {i.fonte !== "caixa" && <span className="lei-fonte">{i.nomeFonte}</span>}
          <span>{i.nomeModalidade}</span>
          {i.dataLeilao && <span className="lei-data">leilão {dataCurta(i.dataLeilao)}</span>}
          {area && (
            <span>
              {numero(area)} m²{i.precoM2 ? ` · ${dinheiro(i.precoM2)}/m²` : ""}
            </span>
          )}
          {i.quartos ? <span>{i.quartos} qto</span> : null}
          <span className={i.aceitaFinanciamento ? "lei-positivo" : ""}>
            {i.aceitaFinanciamento ? "Financia" : i.aceitaFinanciamento === false ? "Só à vista" : "Financ. ?"}
          </span>
          {i.nomeAnalise && <span className={`lei-situacao ${i.analise}`}>{i.nomeAnalise}</span>}
          {i.riscosAltos > 0 && (
            <span className="lei-negativo">
              <AlertTriangle aria-hidden="true" /> {i.riscosAltos} risco{i.riscosAltos > 1 ? "s" : ""} alto
              {i.riscosAltos > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}

/* ---------------------------------------------------------------- Detalhe */

function Detalhe(props: {
  id: string;
  parametrosBusca?: Parametros;
  fechar: () => void;
  abrir: (id: string) => void;
  aoMudar: () => void;
}) {
  const [parametros, setParametros] = useState<Parametros | undefined>(props.parametrosBusca);
  const atrasado = useAtrasado(parametros, 400);
  const r = useCarregar(
    () => api.leiloes.admin.detalhe.query({ id: props.id, parametros: atrasado }),
    [props.id, JSON.stringify(atrasado)],
  );
  const [msg, setMsg] = useState<string | null>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const carregadoDe = useRef<string | null>(null);

  useEffect(() => {
    if (!r.dados || carregadoDe.current === props.id) return;
    carregadoDe.current = props.id;
    const a = r.dados.acompanhamento;
    if (a && Object.keys(a.parametros).length && !props.parametrosBusca) setParametros(a.parametros);
  }, [r.dados, props.id, props.parametrosBusca]);

  useEffect(() => {
    caixa.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && props.fechar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [props.fechar]);

  const [relendo, setRelendo] = useState(false);
  const reler = async () => {
    setRelendo(true);
    try {
      await api.leiloes.admin.detalharFonte.mutate({ id: props.id });
      r.recarregar();
    } catch (e) {
      setMsg(mensagemErro(e));
    } finally {
      setRelendo(false);
    }
  };

  const o = r.dados?.oportunidade;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: clicar fora fecha; o teclado fecha com Esc e pelo botão Fechar.
    <div
      className="lei-gaveta-fundo"
      onClick={(e) => e.target === e.currentTarget && props.fechar()}
      role="presentation"
    >
      <div
        className="lei-gaveta"
        role="dialog"
        aria-modal="true"
        aria-label="Detalhe da oportunidade"
        tabIndex={-1}
        ref={caixa}
      >
        <button type="button" className="plat-botao sec peq lei-fechar" onClick={props.fechar}>
          <X aria-hidden="true" /> Fechar
        </button>
        {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
        {!o && !r.erro && <Carregando />}
        {o && r.dados && (
          <>
            <header className="lei-gaveta-topo">
              <Nota v={o.pontuacao} />
              <div>
                <h2>
                  {o.nomeTipo} em {o.cidade}/{o.uf}
                </h2>
                <p>
                  {[titulo(o.bairro), titulo(o.endereco)].filter(Boolean).join(" · ")}
                  <br />
                  {o.nomeModalidade} · código {o.codigoFonte} · fonte{" "}
                  {o.fonte === "caixa" ? "Caixa (lista oficial)" : o.nomeFonte}
                  {o.dataLeilao && <> · leilão em {new Date(o.dataLeilao).toLocaleDateString("pt-BR")}</>}
                </p>
                <p className="lei-nota">
                  {[
                    o.regiao,
                    o.regiaoIntermediaria && `Região intermediária ${o.regiaoIntermediaria}`,
                    o.mesorregiao && `Mesorregião ${o.mesorregiao}`,
                    o.codigoIbge && `IBGE ${o.codigoIbge}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </header>
            {o.link && (
              <a className="plat-botao" href={o.link} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" /> Abrir na fonte oficial (fotos, edital e matrícula)
              </a>
            )}
            {!o.ativo && (
              <div className="plat-erro">
                Saiu da lista da fonte {quando(o.saiuEm)}: provavelmente vendido ou retirado.
              </div>
            )}
            {r.dados.aviso && <div className="plat-aviso-topo">{r.dados.aviso}</div>}
            {o.detalhes && <DadosDaFonte d={o.detalhes} fonte={o.nomeFonte} reler={reler} relendo={relendo} />}

            <section className="lei-secao">
              <h3>Conta da arrematação</h3>
              <table className="lei-conta">
                <tbody>
                  <Linha n="Preço mínimo / lance" v={o.custos.preco} />
                  <Linha n={`ITBI (${o.custos.parametros.itbiPct}%)`} v={o.custos.itbi} />
                  <Linha n={`Escritura e registro (${o.custos.parametros.registroPct}%)`} v={o.custos.registro} />
                  <Linha
                    n={
                      o.custos.comissao
                        ? `Comissão do leiloeiro (${o.custos.parametros.comissaoLeiloeiroPct}%)`
                        : "Comissão do leiloeiro (não há nesta modalidade)"
                    }
                    v={o.custos.comissao}
                  />
                  {!!o.custos.reforma && (
                    <Linha n={`Reforma (${o.custos.parametros.reformaPct}%)`} v={o.custos.reforma} />
                  )}
                  {!!o.custos.debitos && <Linha n="Débitos (IPTU, condomínio)" v={o.custos.debitos} />}
                  {!!o.custos.desocupacao && <Linha n="Desocupação" v={o.custos.desocupacao} />}
                  <tr className="total">
                    <th scope="row">Custo total</th>
                    <td>{dinheiro(o.custos.total)}</td>
                  </tr>
                  {o.custos.referencia !== null && (
                    <>
                      <Linha
                        n={
                          o.custos.referenciaFonte === "mercado"
                            ? "Referência de mercado (acervo da imobiliária)"
                            : "Valor de avaliação da fonte"
                        }
                        v={o.custos.referencia}
                      />
                      <tr className={o.custos.margem! > 0 ? "lei-positivo" : "lei-negativo"}>
                        <th scope="row">Margem até a referência</th>
                        <td>
                          {dinheiro(o.custos.margem!)} ({pct(o.custos.margemPct)})
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
              <details>
                <summary>Ajustar os custos deste imóvel</summary>
                <Parametros valor={parametros ?? {}} aoMudar={setParametros} />
              </details>
            </section>

            <section className="lei-secao lei-fatos">
              <Fato
                n="Área"
                v={
                  o.areaPrivativa
                    ? `${numero(o.areaPrivativa)} m²`
                    : o.areaTerreno
                      ? `${numero(o.areaTerreno)} m² de terreno`
                      : "—"
                }
              />
              <Fato n="Preço do m²" v={o.precoM2 ? dinheiro(o.precoM2) : "—"} />
              <Fato
                n={`m² na cidade (${numero(r.dados.comparativo.mesmaCidadeETipo)} ${o.nomeTipo.toLowerCase()}s)`}
                v={r.dados.comparativo.medianaM2 ? `${dinheiro(r.dados.comparativo.medianaM2)} mediana` : "—"}
                extra={
                  r.dados.comparativo.posicaoM2 !== null
                    ? `mais barato que ${100 - r.dados.comparativo.posicaoM2}% deles`
                    : undefined
                }
              />
              <Fato n="Quartos / vagas" v={`${o.quartos ?? "—"} / ${o.vagas ?? "—"}`} />
              <Fato
                n="População da cidade (IBGE)"
                v={o.populacao ? `${numero(o.populacao)} hab.` : "—"}
                extra={o.populacao && o.populacao >= 100_000 ? "mercado com mais liquidez" : undefined}
              />
              <Fato
                n="Financiamento"
                v={o.aceitaFinanciamento ? "Aceita" : o.aceitaFinanciamento === false ? "Não aceita" : "Não informado"}
              />
              <Fato n="FGTS" v={o.aceitaFgts ? "Aceita" : o.aceitaFgts === false ? "Não aceita" : "Conferir"} />
              <Fato n="Na lista desde" v={new Date(o.primeiraVezEm).toLocaleDateString("pt-BR")} />
              <Fato n="Preços" v={o.historicoPreco.map((h) => dinheiro(h.preco)).join(" → ")} />
            </section>
            {o.descricao && <p className="lei-descricao">{o.descricao}</p>}
            <MotivosNota motivos={r.dados.motivosNota} nota={o.pontuacao} />
            {r.dados.financiamento && <Financiamento f={r.dados.financiamento} />}

            <section className="lei-secao">
              <h3>Riscos e pontos de atenção</h3>
              <ul className="lei-riscos">
                {o.riscos.map((x) => (
                  <li key={x.texto} className={x.nivel}>
                    <span>{x.nivel === "alto" ? "Alto" : x.nivel === "medio" ? "Médio" : "Baixo"}</span> {x.texto}
                  </li>
                ))}
              </ul>
            </section>

            {r.dados.encomendasCompativeis.length > 0 && (
              <section className="lei-secao lei-encomendas">
                <h3>Clientes que procuram algo assim</h3>
                <p>
                  {r.dados.encomendasCompativeis.map((e) => e.rotulo).join(", ")} — tipo, cidade e faixa de preço batem
                  com este imóvel. Ofereça com o custo total, não só o lance.
                </p>
              </section>
            )}

            <AnaliseEquipe
              id={props.id}
              dados={r.dados}
              parametros={parametros}
              recarregar={r.recarregar}
              aoMudar={props.aoMudar}
            />
            {msg && (
              <p className="lei-nota" role="status">
                {msg}
              </p>
            )}

            {r.dados.similares.length > 0 && (
              <section className="lei-secao">
                <h3>Outras oportunidades parecidas na cidade</h3>
                <ul className="lei-similares">
                  {r.dados.similares.map((s) => (
                    <li key={s.id}>
                      <button type="button" className="plat-link" onClick={() => props.abrir(s.id)}>
                        {s.bairro ? titulo(s.bairro) : s.nomeTipo} · {dinheiro(s.preco)} · −{pct(s.descontoPct)} · nota{" "}
                        {s.pontuacao}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="lei-nota">
              Conta estimada com os dados da fonte e os parâmetros acima. Não substitui a leitura do edital e da
              matrícula nem a orientação de advogado.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

type Detalhes = NonNullable<S["detalhe"]["oportunidade"]["detalhes"]>;

function DadosDaFonte({
  d,
  fonte,
  reler,
  relendo,
}: {
  d: Detalhes;
  fonte: string;
  reler: () => void;
  relendo: boolean;
}) {
  const linhas: [string, ReactNode][] = [
    ["Matrícula", d.matriculas.length ? d.matriculas.join(", ") : null],
    [
      "Comarca / ofício",
      [d.comarca, d.oficio && `${Number(d.oficio) || d.oficio}º ofício`].filter(Boolean).join(" · ") || null,
    ],
    ["Inscrição imobiliária", d.inscricaoImobiliaria],
    ["FGTS", d.aceitaFgts === null ? null : d.aceitaFgts ? "Permite usar o FGTS" : "Não permite FGTS"],
    ["Financiamento", d.financiamento],
    ["Condomínio atrasado", d.despesasCondominio],
    ["Tributos atrasados", d.despesasTributos],
    [
      "Edital",
      [d.edital, d.editalPublicadoEm && `publicado em ${d.editalPublicadoEm}`].filter(Boolean).join(" · ") || null,
    ],
    ["Leiloeiro(a)", d.leiloeiro],
    ["1º leilão / sessão", d.primeiroLeilao ? dataHora(d.primeiroLeilao) : null],
    [
      "2º leilão",
      d.segundoLeilao
        ? `${dataHora(d.segundoLeilao)}${d.precoSegundoLeilao ? ` · lance mínimo ${dinheiro(d.precoSegundoLeilao)}` : ""}`
        : null,
    ],
  ];
  return (
    <section className="lei-secao">
      <div className="lei-secao-topo">
        <h3>Na página do imóvel ({fonte})</h3>
        <button type="button" className="plat-botao sec peq" onClick={reler} disabled={relendo}>
          <RefreshCw aria-hidden="true" /> {relendo ? "Lendo…" : "Ler de novo"}
        </button>
      </div>
      <dl className="lei-dados-fonte">
        {linhas
          .filter(([, v]) => v)
          .map(([n, v]) => (
            <div key={n}>
              <dt>{n}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      {d.observacoes.length > 0 && (
        <ul className="lei-similares">
          {d.observacoes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      <div className="plat-acoes">
        {d.linkEdital && (
          <a className="plat-botao sec peq" href={d.linkEdital} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" /> Edital (PDF)
          </a>
        )}
        {d.linkMatricula && (
          <a className="plat-botao sec peq" href={d.linkMatricula} target="_blank" rel="noreferrer">
            <ExternalLink aria-hidden="true" /> Matrícula (PDF)
          </a>
        )}
      </div>
      <p className="lei-nota">Lido na fonte em {dataHora(d.consultadoEm)}.</p>
    </section>
  );
}

function Financiamento({ f }: { f: NonNullable<S["detalhe"]["financiamento"]> }) {
  const linha = (rotulo: string, s: typeof f.simulacao) => (
    <tr>
      <th scope="row">{rotulo}</th>
      <td>{dinheiro(s.entrada)}</td>
      <td>{dinheiro(s.sacPrimeira)}</td>
      <td>{dinheiro(s.price)}</td>
      <td>{dinheiro(s.rendaMinima)}</td>
    </tr>
  );
  return (
    <section className="lei-secao">
      <h3>Se for financiado</h3>
      <p className="lei-nota">
        Taxa média de mercado do financiamento imobiliário (Banco Central, série 20772):{" "}
        {f.taxas.mercadoAa.toLocaleString("pt-BR")}% ao ano ({f.simulacao.taxaAm.toLocaleString("pt-BR")}% ao mês),
        referência {f.taxas.referencia}
        {f.taxas.reguladasAa
          ? `; taxas reguladas (SFH/FGTS) ${f.taxas.reguladasAa.toLocaleString("pt-BR")}% ao ano`
          : ""}
        .
      </p>
      <div className="lei-tabela-rolagem">
        <table className="lei-tabela">
          <thead>
            <tr>
              <th scope="col">Cenário</th>
              <th scope="col">Entrada</th>
              <th scope="col">1ª parcela SAC</th>
              <th scope="col">Parcela Price</th>
              <th scope="col">Renda mínima</th>
            </tr>
          </thead>
          <tbody>
            {linha("20% de entrada, 35 anos", f.simulacao)}
            {linha("30% de entrada, 30 anos", f.simulacao30)}
            {f.simulacaoCaixa && linha("Na Caixa: 20% de entrada, 35 anos", f.simulacaoCaixa)}
          </tbody>
        </table>
      </div>
      {f.porBanco && f.porBanco.modalidades.length > 0 && (
        <div className="lei-tabela-rolagem">
          <table className="lei-tabela">
            <caption>
              Taxas por banco no financiamento imobiliário (Banco Central, {f.porBanco.anoMes}), % ao ano
            </caption>
            <thead>
              <tr>
                <th scope="col">Modalidade</th>
                <th scope="col">Caixa</th>
                <th scope="col">Menor</th>
                <th scope="col">Mediana</th>
                <th scope="col">Menores taxas</th>
              </tr>
            </thead>
            <tbody>
              {f.porBanco.modalidades.map((m) => (
                <tr key={m.modalidade}>
                  <th scope="row">
                    {m.modalidade} <span className="lei-nota">({m.bancos} bancos)</span>
                  </th>
                  <td>{m.caixaAoAno === null ? "—" : m.caixaAoAno.toLocaleString("pt-BR")}</td>
                  <td>{m.menorAoAno.toLocaleString("pt-BR")}</td>
                  <td>{m.medianaAoAno.toLocaleString("pt-BR")}</td>
                  <td>
                    {m.menores
                      .slice(0, 3)
                      .map((b) => `${b.banco} ${b.aoAno.toLocaleString("pt-BR")}`)
                      .join("; ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="lei-nota">
        Sem seguros e taxa de administração; a renda mínima considera a parcela em até 30% da renda.
      </p>
    </section>
  );
}

type DetalheDados = S["detalhe"];
const SITUACOES_ITEM = [
  ["pendente", "Pendente"],
  ["ok", "Conferido"],
  ["atencao", "Atenção"],
  ["nao_se_aplica", "Não se aplica"],
] as const;

/** Fila de análise da equipe: situação com regras, responsável, checklist por item, anotações e trilha. */
function AnaliseEquipe(props: {
  id: string;
  dados: DetalheDados;
  parametros: Parametros | undefined;
  recarregar: () => void;
  aoMudar: () => void;
}) {
  const a = props.dados.acompanhamento;
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [descartar, setDescartar] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [anotacao, setAnotacao] = useState("");
  const [novoItem, setNovoItem] = useState("");
  const op = { oportunidadeId: props.id };
  const agir = async (fn: () => Promise<unknown>, ok?: string) => {
    setOcupado(true);
    setMsg(null);
    try {
      await fn();
      if (ok) setMsg(ok);
      props.recarregar();
      props.aoMudar();
      return true;
    } catch (e) {
      setMsg(mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };

  if (!a)
    return (
      <section className="lei-secao">
        <h3>Análise da equipe</h3>
        <p className="lei-nota">
          Leve para a fila para conferir matrícula, edital, débitos e ocupação com responsável e trilha de quem fez o
          quê. A decisão é sempre de uma pessoa.
        </p>
        <button
          type="button"
          className="plat-botao"
          disabled={ocupado}
          onClick={() => agir(() => api.leiloes.admin.analise.abrir.mutate(op))}
        >
          <Save aria-hidden="true" /> Levar para a fila de análise
        </button>
        {msg && (
          <p className="lei-nota" role="status">
            {msg}
          </p>
        )}
      </section>
    );

  const pendentes = a.checklist.filter((c) => c.situacao === "pendente").length;
  return (
    <section className="lei-secao lei-analise">
      <div className="lei-secao-topo">
        <h3>
          Análise da equipe · <span className={`lei-situacao ${a.situacao}`}>{a.nomeSituacao}</span>
        </h3>
        <span className="lei-nota">
          {pendentes ? `${pendentes} itens pendentes` : "checklist sem pendências"} · atualizado{" "}
          {quando(a.atualizadoEm)}
        </span>
      </div>
      {a.motivoDescarte && <p className="lei-nota">Motivo do descarte: {a.motivoDescarte}</p>}
      {props.dados.transicoes.length > 0 && (
        <fieldset className="plat-acoes lei-sem-borda" aria-label="Mudar a situação">
          {props.dados.transicoes.map((t) =>
            t.situacao === "descartado" ? (
              <button
                key={t.situacao}
                type="button"
                className="plat-botao sec peq"
                disabled={ocupado}
                onClick={() => setDescartar(!descartar)}
              >
                Descartar
              </button>
            ) : (
              <button
                key={t.situacao}
                type="button"
                className="plat-botao sec peq"
                disabled={ocupado}
                onClick={() =>
                  agir(
                    () => api.leiloes.admin.analise.situacao.mutate({ ...op, situacao: t.situacao }),
                    `Agora: ${t.nome}.`,
                  )
                }
              >
                {t.nome}
              </button>
            ),
          )}
        </fieldset>
      )}
      {descartar && (
        <div className="lei-dupla">
          <input
            className="plat-campo"
            placeholder="Motivo do descarte"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <button
            type="button"
            className="plat-botao peq"
            disabled={ocupado}
            onClick={async () => {
              if (
                await agir(
                  () => api.leiloes.admin.analise.situacao.mutate({ ...op, situacao: "descartado", motivo }),
                  "Descartado.",
                )
              )
                setDescartar(false);
            }}
          >
            Confirmar descarte
          </button>
        </div>
      )}
      <CampoTexto
        rotulo="Responsável pela análise"
        valor={a.responsavel ?? ""}
        aoSalvar={(v) => agir(() => api.leiloes.admin.analise.responsavel.mutate({ ...op, responsavel: v || null }))}
      />

      <div className="lei-tabela-rolagem">
        <table className="lei-tabela lei-checklist-tabela">
          <caption className="so-leitor">Checklist de due diligence</caption>
          <thead>
            <tr>
              <th scope="col">O que conferir</th>
              <th scope="col">Situação</th>
              <th scope="col">Responsável</th>
              <th scope="col">Anotação</th>
            </tr>
          </thead>
          <tbody>
            {a.checklist.map((c) => (
              <tr key={c.chave} className={c.situacao}>
                <th scope="row">{c.texto}</th>
                <td>
                  <select
                    className="plat-campo"
                    aria-label={`Situação: ${c.texto}`}
                    value={c.situacao}
                    disabled={ocupado}
                    onChange={(e) =>
                      agir(() =>
                        api.leiloes.admin.analise.checklist.mutate({
                          ...op,
                          chave: c.chave,
                          situacao: e.target.value as never,
                        }),
                      )
                    }
                  >
                    {SITUACOES_ITEM.map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <CampoTexto
                    rotulo={`Responsável: ${c.texto}`}
                    oculto
                    dica="Responsável"
                    valor={c.responsavel ?? ""}
                    aoSalvar={(v) =>
                      agir(() =>
                        api.leiloes.admin.analise.checklist.mutate({ ...op, chave: c.chave, responsavel: v || null }),
                      )
                    }
                  />
                </td>
                <td>
                  <CampoTexto
                    rotulo={`Anotação: ${c.texto}`}
                    oculto
                    dica="Anotação"
                    valor={c.anotacao}
                    aoSalvar={(v) =>
                      agir(() => api.leiloes.admin.analise.checklist.mutate({ ...op, chave: c.chave, anotacao: v }))
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="lei-dupla">
        <input
          className="plat-campo"
          placeholder="Outro item a conferir"
          value={novoItem}
          onChange={(e) => setNovoItem(e.target.value)}
        />
        <button
          type="button"
          className="plat-botao sec peq"
          disabled={ocupado || novoItem.trim().length < 3}
          onClick={async () => {
            if (await agir(() => api.leiloes.admin.analise.adicionarItem.mutate({ ...op, texto: novoItem })))
              setNovoItem("");
          }}
        >
          Incluir item
        </button>
      </div>
      <p className="lei-nota">Para proposta: matrícula e edital conferidos. Para arrematar: nenhum item pendente.</p>

      <h4>Anotações</h4>
      {a.anotacoes.length ? (
        <ul className="lei-anotacoes">
          {[...a.anotacoes].reverse().map((n) => (
            <li key={`${n.em}-${n.texto.slice(0, 20)}`}>
              <span>
                {dataHora(n.em)} · {n.autor}
              </span>
              {n.texto}
            </li>
          ))}
        </ul>
      ) : (
        <p className="lei-nota">Nenhuma anotação ainda.</p>
      )}
      <textarea
        className="plat-campo lei-texto"
        rows={2}
        value={anotacao}
        placeholder="Visita, conversa com o leiloeiro, retorno do cliente…"
        onChange={(e) => setAnotacao(e.target.value)}
      />
      <div className="plat-acoes">
        <button
          type="button"
          className="plat-botao peq"
          disabled={ocupado || !anotacao.trim()}
          onClick={async () => {
            if (await agir(() => api.leiloes.admin.analise.anotar.mutate({ ...op, texto: anotacao }))) setAnotacao("");
          }}
        >
          Anotar
        </button>
        <button
          type="button"
          className="plat-botao sec peq"
          disabled={ocupado}
          onClick={() =>
            agir(
              () => api.leiloes.admin.analise.custos.mutate({ ...op, parametros: props.parametros ?? {} }),
              "Custos guardados na análise.",
            )
          }
        >
          Guardar os custos ajustados
        </button>
      </div>
      {msg && (
        <p className="lei-nota" role="status">
          {msg}
        </p>
      )}
      {props.dados.auditoria.length > 0 && (
        <details className="lei-trilha">
          <summary>Trilha de auditoria ({props.dados.auditoria.length})</summary>
          <ul>
            {props.dados.auditoria.map((t) => (
              <li key={t.id}>
                <span>
                  {dataHora(t.em)} · {t.ator}
                </span>
                {t.detalhe}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Campo que salva ao sair (ou com Enter) só se mudou. */
function CampoTexto({
  rotulo,
  valor,
  aoSalvar,
  oculto,
  dica,
}: {
  rotulo: string;
  valor: string;
  aoSalvar: (v: string) => void;
  oculto?: boolean;
  dica?: string;
}) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  const salvar = () => texto.trim() !== valor && aoSalvar(texto.trim());
  const campo = (
    <input
      className="plat-campo"
      placeholder={dica}
      aria-label={rotulo}
      value={texto}
      onChange={(e) => setTexto(e.target.value)}
      onBlur={salvar}
      onKeyDown={(e) => e.key === "Enter" && salvar()}
    />
  );
  return oculto ? (
    campo
  ) : (
    <div className="plat-rotulo">
      <span aria-hidden="true">{rotulo}</span>
      {campo}
    </div>
  );
}

/** Por que a nota é essa: cada ponto com o motivo. */
function MotivosNota({ motivos, nota }: { motivos: DetalheDados["motivosNota"]; nota: number }) {
  return (
    <details className="lei-secao lei-motivos">
      <summary>
        <strong>Por que a nota é {nota}</strong>
      </summary>
      <ul>
        {motivos.map((m) => (
          <li key={m.texto} className={m.pontos < 0 ? "lei-negativo" : ""}>
            <span>{m.pontos > 0 ? `+${m.pontos.toLocaleString("pt-BR")}` : m.pontos.toLocaleString("pt-BR")}</span>{" "}
            {m.texto}
          </li>
        ))}
      </ul>
      <p className="lei-nota">
        A nota só ordena a fila de quem analisa. Desconto sobre a avaliação da fonte não é promessa de retorno: o imóvel
        pode ter ocupação, débitos, reforma ou restrições na matrícula.
      </p>
    </details>
  );
}

function Linha({ n, v }: { n: string; v: number }) {
  return (
    <tr>
      <th scope="row">{n}</th>
      <td>{dinheiro(v)}</td>
    </tr>
  );
}

function Fato({ n, v, extra }: { n: string; v: string; extra?: string }) {
  return (
    <div className="lei-fato">
      <span>{n}</span>
      <strong>{v}</strong>
      {extra && <small>{extra}</small>}
    </div>
  );
}

/* ---------------------------------------------------------------- Regional */

const NIVEIS = [
  ["regiao", "Região"],
  ["uf", "Estado"],
  ["regiaoIntermediaria", "Região intermediária"],
  ["mesorregiao", "Mesorregião"],
  ["cidade", "Cidade"],
] as const;

function Regional({
  filtros,
  ufs,
  verNaBusca,
}: {
  filtros: Filtros;
  ufs: S["painel"]["porUf"];
  verNaBusca: (f: Partial<Filtros>) => void;
}) {
  const [nivel, setNivel] = useState<(typeof NIVEIS)[number][0]>("uf");
  const { pagina: _p, porPagina: _pp, ordem: _o, parametros: _par, ...f } = filtros;
  const r = useCarregar(() => api.leiloes.admin.regional.query({ nivel, filtros: f }), [nivel, JSON.stringify(f)]);
  const maxUf = Math.max(1, ...ufs.map((u) => u.total));
  const porUf = new Map(ufs.map((u) => [u.uf, u]));
  const max = Math.max(1, ...(r.dados?.grupos.map((g) => g.total) ?? [1]));

  const filtroDo = (g: S["regional"]["grupos"][number]): Partial<Filtros> => {
    if (nivel === "regiao") return { regioes: [g.nome] };
    if (nivel === "uf") return { ufs: [g.nome] };
    const base = { ufs: g.uf ? [g.uf] : undefined };
    if (nivel === "cidade") return { ...base, cidades: [g.nome] };
    if (nivel === "mesorregiao") return { ...base, mesorregioes: [g.nome] };
    return { ...base, regioesIntermediarias: [g.nome] };
  };

  return (
    <div className="lei-regional">
      <section className="plat-painel">
        <div className="plat-painel-topo">
          <div>
            <h2>Brasil por estado</h2>
            <p>Quanto mais escuro, mais oportunidades. Clique para buscar no estado.</p>
          </div>
        </div>
        <div className="plat-painel-corpo">
          <ul className="lei-mapa">
            {Object.entries(GRADE_UF).map(([uf, [c, l]]) => {
              const u = porUf.get(uf);
              const t = u?.total ?? 0;
              const forca = t ? 0.15 + 0.85 * (Math.log(t + 1) / Math.log(maxUf + 1)) : 0;
              return (
                <li key={uf} style={{ gridColumn: c + 1, gridRow: l + 1 }}>
                  <button
                    type="button"
                    className="lei-uf"
                    style={{
                      background: t ? `rgba(14, 107, 87, ${forca})` : "#eef0ec",
                      color: forca > 0.55 ? "#fff" : "var(--p-tinta)",
                    }}
                    onClick={() => verNaBusca({ ufs: [uf] })}
                    title={
                      u
                        ? `${uf}: ${numero(t)} oportunidades, desconto médio ${pct(u.descontoMedio)}`
                        : `${uf}: sem oportunidades`
                    }
                  >
                    <strong>{uf}</strong>
                    <span>{numero(t)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="plat-painel">
        <div className="plat-painel-topo">
          <div>
            <h2>Comparar regiões</h2>
            <p>{r.dados ? `${numero(r.dados.total)} oportunidades com os filtros da busca.` : "Calculando…"}</p>
          </div>
          <div className="plat-abas" role="tablist" aria-label="Nível">
            {NIVEIS.map(([v, n]) => (
              <button key={v} type="button" role="tab" aria-selected={nivel === v} onClick={() => setNivel(v)}>
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="plat-painel-corpo lei-tabela-rolagem">
          {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
          <table className="lei-tabela">
            <thead>
              <tr>
                <th scope="col">{NIVEIS.find((n) => n[0] === nivel)![1]}</th>
                <th scope="col">Oportunidades</th>
                <th scope="col">Desconto médio</th>
                <th scope="col">Preço mediano</th>
                <th scope="col">Menor preço</th>
                <th scope="col">m² mediano</th>
                <th scope="col">Financiam.</th>
                <th scope="col">Melhor nota</th>
                {nivel === "cidade" && <th scope="col">População</th>}
                {nivel === "cidade" && <th scope="col">Por 100 mil hab.</th>}
              </tr>
            </thead>
            <tbody>
              {(r.dados?.grupos ?? []).map((g) => (
                <tr key={g.chave}>
                  <th scope="row">
                    <button type="button" className="plat-link" onClick={() => verNaBusca(filtroDo(g))}>
                      {g.nome}
                      {g.uf && nivel !== "uf" ? `/${g.uf}` : ""}
                    </button>
                  </th>
                  <td>
                    <span className="lei-barra" style={{ width: `${Math.max(4, (g.total / max) * 100)}%` }} />
                    {numero(g.total)}
                  </td>
                  <td>{pct(g.descontoMedio)}</td>
                  <td>{dinheiro(g.medianaPreco)}</td>
                  <td>{dinheiro(g.menorPreco)}</td>
                  <td>{g.medianaM2 ? dinheiro(g.medianaM2) : "—"}</td>
                  <td>{pct((g.comFinanciamento / g.total) * 100)}</td>
                  <td>{g.melhorPontuacao}</td>
                  {nivel === "cidade" && <td>{g.populacao ? numero(g.populacao) : "—"}</td>}
                  {nivel === "cidade" && <td>{g.por100MilHab ?? "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- Acompanhando */

function Acompanhando({ abrir }: { abrir: (id: string) => void }) {
  const r = useCarregar(() => api.leiloes.admin.acompanhamentos.listar.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.length)
    return (
      <div className="plat-vazio">
        Nada acompanhado ainda. Abra uma oportunidade e salve o acompanhamento para ela aparecer aqui.
      </div>
    );
  return (
    <div className="lei-colunas">
      {SITUACOES.map(([s, nome]) => {
        const itens = r.dados!.filter((a) => a.situacao === s);
        return (
          <section key={s} className="lei-coluna" aria-label={nome}>
            <h3>
              {nome} <span>{itens.length}</span>
            </h3>
            {itens.map((a) => (
              <button
                key={a.id}
                type="button"
                className="lei-mini"
                onClick={() => a.oportunidade && abrir(a.oportunidade.id)}
              >
                {a.oportunidade ? (
                  <>
                    <strong>
                      {a.oportunidade.nomeTipo} · {a.oportunidade.cidade}/{a.oportunidade.uf}
                    </strong>
                    <span>
                      {dinheiro(a.oportunidade.preco)} · nota {a.oportunidade.pontuacao}
                      {!a.oportunidade.ativo && " · saiu da lista"}
                    </span>
                    <span>
                      {a.pendentes ? `${a.pendentes} pendentes no checklist` : "checklist sem pendências"}
                      {a.responsavel ? ` · ${a.responsavel}` : ""} · {quando(a.atualizadoEm)}
                    </span>
                    {a.nota && <em>{a.nota.slice(0, 90)}</em>}
                  </>
                ) : (
                  "Oportunidade removida"
                )}
              </button>
            ))}
          </section>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- Alertas */

function Alertas({
  verNaBusca,
  abrir,
  aoMudar,
}: {
  verNaBusca: (f: Partial<Filtros>) => void;
  abrir: (id: string) => void;
  aoMudar: () => void;
}) {
  const r = useCarregar(() => api.leiloes.admin.buscas.alertas.query(), []);
  const acao = async (fn: () => Promise<unknown>) => {
    await fn();
    r.recarregar();
    aoMudar();
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.length)
    return (
      <div className="plat-vazio">
        Nenhuma busca salva. Monte os filtros em "Buscar oportunidades" e clique em "Salvar e avisar": o radar confere a
        lista todo dia e mostra aqui o que entrou ou baixou de preço.
      </div>
    );
  return (
    <div className="plat-pilha">
      {r.dados.map((b) => (
        <section key={b.id} className={`plat-painel lei-alerta ${b.novidades ? "com-novidade" : ""}`}>
          <div className="plat-painel-topo">
            <div>
              <h2>
                {b.novidades ? <Bell aria-hidden="true" /> : <BellOff aria-hidden="true" />} {b.nome}
              </h2>
              <p>
                {b.novidades
                  ? `${b.novidades} novidade${b.novidades > 1 ? "s" : ""} desde a última vez`
                  : "Sem novidades desde a última vez"}
              </p>
            </div>
            <div className="plat-acoes">
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() => verNaBusca(b.filtros as Partial<Filtros>)}
              >
                Ver na busca
              </button>
              {b.novidades > 0 && (
                <button
                  type="button"
                  className="plat-botao sec peq"
                  onClick={() => acao(() => api.leiloes.admin.buscas.visto.mutate({ id: b.id }))}
                >
                  <Check aria-hidden="true" /> Marcar como visto
                </button>
              )}
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() => acao(() => api.leiloes.admin.buscas.remover.mutate({ id: b.id }))}
                aria-label={`Remover ${b.nome}`}
              >
                <Trash2 aria-hidden="true" />
              </button>
            </div>
          </div>
          {b.exemplos.length > 0 && (
            <div className="plat-painel-corpo">
              <ul className="lei-similares">
                {b.exemplos.map((s) => (
                  <li key={s.id}>
                    <button type="button" className="plat-link" onClick={() => abrir(s.id)}>
                      {s.nomeTipo} · {s.cidade}/{s.uf} · {dinheiro(s.preco)} · −{pct(s.descontoPct)} · nota{" "}
                      {s.pontuacao}
                      {s.baixouPreco ? " · baixou de preço" : " · nova"}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

/* ---------------------------------------------------------------- Fontes */

function Fontes({
  fontes,
  taxas,
  aoImportar,
}: {
  fontes: S["painel"]["fontes"];
  taxas: S["painel"]["taxas"];
  aoImportar: () => void;
}) {
  const r = useCarregar(() => api.leiloes.admin.importacoes.query(), []);
  const [formato, setFormato] = useState<"caixa" | "planilha">("caixa");
  const [fonte, setFonte] = useState<"judicial" | "banco" | "extrajudicial" | "manual">("judicial");
  const [msg, setMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [coletando, setColetando] = useState<string | null>(null);
  const ultimaDe = (fonte: string) => r.dados?.find((i) => i.fonte === fonte) ?? null;

  const coletarUniao = async () => {
    setColetando("uniao");
    setMsg(null);
    try {
      const res = await api.leiloes.admin.importarFonte.mutate({ fonte: "uniao" });
      setMsg(`União: ${res.resultados[0]?.mensagem ?? "coletado"}.`);
      r.recarregar();
      aoImportar();
    } catch (e) {
      setMsg(mensagemErro(e));
    } finally {
      setColetando(null);
    }
  };

  const enviar = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setEnviando(true);
    setMsg(null);
    try {
      const base64 = await new Promise<string>((ok, falha) => {
        const leitor = new FileReader();
        leitor.onload = () => ok(String(leitor.result).replace(/^data:[^,]*,/, ""));
        leitor.onerror = () => falha(new Error("Não consegui ler o arquivo."));
        leitor.readAsDataURL(arquivo);
      });
      const res = await api.leiloes.admin.importarArquivo.mutate({
        formato,
        fonte: formato === "caixa" ? "caixa" : fonte,
        conteudoBase64: base64,
      });
      const i = res.importacao;
      setMsg(
        `${arquivo.name}: ${numero(i.lidos)} lidos, ${numero(i.novos)} novos, ${numero(i.atualizados)} atualizados, ${numero(i.sairam)} saíram${i.erros.length ? `, ${i.erros.length} linhas com problema` : ""}.`,
      );
      r.recarregar();
      aoImportar();
    } catch (e) {
      setMsg(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="lei-fontes-grade">
      <section className="plat-painel lei-largo">
        <div className="plat-painel-topo">
          <div>
            <h2>Fontes de dados</h2>
            <p>
              Só fontes oficiais e públicas, ou o que o leiloeiro ou banco parceiro publica para a equipe. Nada é
              copiado de site sem autorização.
            </p>
          </div>
          {msg && (
            <p className="lei-nota" role="status">
              {msg}
            </p>
          )}
        </div>
        <div className="plat-painel-corpo">
          <ul className="lei-catalogo">
            {fontes.map((f) => {
              const u = f.id === "caixa" || f.id === "uniao" ? ultimaDe(f.id) : null;
              return (
                <li key={f.id} className={`lei-fonte-cartao ${f.tipo}`}>
                  <div className="lei-fonte-topo">
                    <strong>{f.nome}</strong>
                    <span className={`plat-etiqueta ${f.automatica ? "" : "neutra"}`}>
                      {f.tipo === "apoio" ? "Dados de apoio" : f.automatica ? "Automática" : "Por arquivo"}
                    </span>
                  </div>
                  <p>{f.descricao}</p>
                  {f.total !== null && <p className="lei-fonte-numero">{numero(f.total)} oportunidades ativas</p>}
                  {u && (
                    <p className="lei-nota">
                      Última coleta {quando(u.fim)}: {numero(u.novos)} novos, {numero(u.baixaramPreco)} baixaram,{" "}
                      {numero(u.sairam)} saíram{u.erros.length ? ` · ${u.erros.length} avisos` : ""}.
                    </p>
                  )}
                  {f.id === "bcb" && taxas && (
                    <p className="lei-nota">
                      Agora: {taxas.mercadoAa.toLocaleString("pt-BR")}% a.a. (mercado)
                      {taxas.reguladasAa ? ` e ${taxas.reguladasAa.toLocaleString("pt-BR")}% a.a. (reguladas)` : ""},
                      referência {taxas.referencia}.
                    </p>
                  )}
                  <div className="plat-acoes">
                    {f.url && (
                      <a href={f.url} target="_blank" rel="noreferrer" className="plat-link">
                        Ver a fonte
                      </a>
                    )}
                    {f.id === "uniao" && (
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        onClick={coletarUniao}
                        disabled={!!coletando}
                      >
                        <RefreshCw aria-hidden="true" /> {coletando === "uniao" ? "Coletando…" : "Coletar agora"}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <Parceiros
        aoColetar={() => {
          r.recarregar();
          aoImportar();
        }}
      />

      <section className="plat-painel">
        <div className="plat-painel-topo">
          <div>
            <h2>Enviar arquivo</h2>
            <p>
              A lista da Caixa baixada à mão (CSV de uma UF ou do Brasil) ou a planilha de um leiloeiro (.csv ou .xlsx).
            </p>
          </div>
        </div>
        <div className="plat-painel-corpo plat-pilha">
          <div className="plat-filtros" role="radiogroup" aria-label="Formato">
            <button type="button" aria-pressed={formato === "caixa"} onClick={() => setFormato("caixa")}>
              Lista da Caixa (.csv)
            </button>
            <button type="button" aria-pressed={formato === "planilha"} onClick={() => setFormato("planilha")}>
              Planilha de leiloeiro (.csv ou .xlsx)
            </button>
          </div>
          {formato === "planilha" && (
            <>
              <label className="plat-rotulo">
                Origem
                <select className="plat-campo" value={fonte} onChange={(e) => setFonte(e.target.value as typeof fonte)}>
                  <option value="judicial">Leilão judicial</option>
                  <option value="extrajudicial">Leilão extrajudicial (Lei 9.514/97)</option>
                  <option value="banco">Outro banco</option>
                  <option value="manual">Outra / indicação</option>
                </select>
              </label>
              <p className="lei-nota">
                Colunas reconhecidas pelo cabeçalho: codigo, uf, cidade, bairro, endereco, tipo, preco (ou
                lance_minimo), avaliacao, modalidade, data_leilao, financiamento, area, area_terreno, quartos, vagas,
                ocupado, link, descricao. Obrigatórias: uf, cidade e preco.
              </p>
            </>
          )}
          <label className="plat-botao sec lei-arquivo">
            <Upload aria-hidden="true" /> {enviando ? "Enviando…" : "Escolher arquivo"}
            <input
              type="file"
              accept={
                formato === "caixa"
                  ? ".csv,text/csv"
                  : ".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              }
              disabled={enviando}
              onChange={(e) => enviar(e.target.files?.[0])}
            />
          </label>
        </div>
      </section>
      <Cadastro aoSalvar={aoImportar} />

      <section className="plat-painel lei-largo">
        <div className="plat-painel-topo">
          <div>
            <h2>Histórico de importações</h2>
            <p>O que cada leitura trouxe de novo, mudou de preço ou saiu da lista.</p>
          </div>
        </div>
        <div className="plat-painel-corpo lei-tabela-rolagem">
          {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
          {r.dados && !r.dados.length && <div className="plat-vazio">Nenhuma importação ainda.</div>}
          {!!r.dados?.length && (
            <table className="lei-tabela">
              <thead>
                <tr>
                  <th scope="col">Quando</th>
                  <th scope="col">Fonte</th>
                  <th scope="col">Lidos</th>
                  <th scope="col">Novos</th>
                  <th scope="col">Mudaram</th>
                  <th scope="col">Baixaram</th>
                  <th scope="col">Saíram</th>
                  <th scope="col">Avisos</th>
                </tr>
              </thead>
              <tbody>
                {r.dados.map((i) => (
                  <tr key={i.id}>
                    <th scope="row">
                      {quando(i.fim)}
                      {i.dataGeracaoFonte && <small> · lista de {i.dataGeracaoFonte}</small>}
                    </th>
                    <td>
                      {NOME_FONTE_TELA[i.fonte] ?? i.fonte}
                      {i.rotulo ? ` · ${i.rotulo}` : ""}
                    </td>
                    <td>{numero(i.lidos)}</td>
                    <td>{numero(i.novos)}</td>
                    <td>{numero(i.atualizados)}</td>
                    <td>{numero(i.baixaramPreco)}</td>
                    <td>{numero(i.sairam)}</td>
                    <td title={i.erros.slice(0, 5).join("\n")}>{i.erros.length || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

/** Feeds de leiloeiros e bancos conveniados, coletados no radar diário. */
function Parceiros({ aoColetar }: { aoColetar: () => void }) {
  const r = useCarregar(() => api.leiloes.admin.fontesExternas.listar.query(), []);
  const vazio = { nome: "", origem: "judicial", url: "", formato: "csv" };
  const [f, setF] = useState(vazio);
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const acao = async (id: string, fn: () => Promise<unknown>, ok: string) => {
    setOcupado(id);
    setMsg(null);
    try {
      await fn();
      setMsg(ok);
      r.recarregar();
      aoColetar();
    } catch (e) {
      setMsg(mensagemErro(e));
      r.recarregar();
    } finally {
      setOcupado(null);
    }
  };
  const salvar = () =>
    acao(
      "novo",
      async () => {
        await api.leiloes.admin.fontesExternas.salvar.mutate({
          nome: f.nome,
          origem: f.origem as never,
          url: f.url.trim(),
          formato: f.formato as never,
        });
        setF(vazio);
      },
      "Feed cadastrado. Ele entra no radar diário; use Coletar para trazer agora.",
    );
  return (
    <section className="plat-painel">
      <div className="plat-painel-topo">
        <div>
          <h2>Feeds de parceiros</h2>
          <p>
            Leiloeiro ou banco que publica a lista de imóveis num endereço fixo (CSV, XLSX ou JSON), com autorização.
          </p>
        </div>
      </div>
      <div className="plat-painel-corpo plat-pilha">
        {r.erro && <Erro mensagem={r.erro} tentar={r.recarregar} />}
        {r.dados && !r.dados.length && (
          <div className="plat-vazio">
            Nenhum feed ainda. Peça ao leiloeiro o endereço da planilha atualizada e cadastre abaixo.
          </div>
        )}
        {!!r.dados?.length && (
          <ul className="lei-parceiros">
            {r.dados.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.nome}</strong>
                  <span>
                    {NOME_FONTE_TELA[p.origem] ?? p.origem} · {p.formato.toUpperCase()} ·{" "}
                    {p.url.replace(/^https:\/\//, "")}
                  </span>
                  <span className={p.ultimoResultado?.startsWith("Falhou") ? "lei-negativo" : ""}>
                    {p.ultimaColeta ? `${quando(p.ultimaColeta)}: ${p.ultimoResultado}` : "Ainda não coletado"}
                  </span>
                </div>
                <div className="plat-acoes">
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    disabled={!!ocupado}
                    onClick={() =>
                      acao(
                        p.id,
                        () => api.leiloes.admin.fontesExternas.coletar.mutate({ id: p.id }),
                        `${p.nome}: coletado.`,
                      )
                    }
                  >
                    <RefreshCw aria-hidden="true" /> {ocupado === p.id ? "Coletando…" : "Coletar"}
                  </button>
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    disabled={!!ocupado}
                    aria-label={`Remover ${p.nome}`}
                    onClick={() =>
                      acao(p.id, () => api.leiloes.admin.fontesExternas.remover.mutate({ id: p.id }), "Feed removido.")
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="lei-cadastro">
          <label className="plat-rotulo">
            Nome
            <input className="plat-campo" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </label>
          <label className="plat-rotulo">
            Origem
            <select className="plat-campo" value={f.origem} onChange={(e) => setF({ ...f, origem: e.target.value })}>
              <option value="judicial">Leilão judicial</option>
              <option value="extrajudicial">Leilão extrajudicial</option>
              <option value="banco">Outro banco</option>
              <option value="parceiro">Outro parceiro</option>
            </select>
          </label>
          <label className="plat-rotulo">
            Formato
            <select className="plat-campo" value={f.formato} onChange={(e) => setF({ ...f, formato: e.target.value })}>
              <option value="csv">CSV ou XLSX</option>
              <option value="json">JSON</option>
            </select>
          </label>
          <label className="plat-rotulo lei-largo">
            Endereço do feed (https://)
            <input
              className="plat-campo"
              type="url"
              value={f.url}
              onChange={(e) => setF({ ...f, url: e.target.value })}
            />
          </label>
          <div className="lei-largo">
            <button
              type="button"
              className="plat-botao"
              onClick={salvar}
              disabled={!!ocupado || f.nome.trim().length < 2 || !f.url}
            >
              <Save aria-hidden="true" /> Cadastrar feed
            </button>
            {msg && (
              <p className="lei-nota" role="status">
                {msg}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Cadastro({ aoSalvar }: { aoSalvar: () => void }) {
  const vazio = {
    fonte: "judicial",
    uf: "MT",
    cidade: "",
    bairro: "",
    endereco: "",
    tipo: "casa",
    preco: "",
    avaliacao: "",
    modalidade: "leilao_judicial",
    dataLeilao: "",
    link: "",
    areaPrivativa: "",
    descricao: "",
  };
  const [f, setF] = useState(vazio);
  const [msg, setMsg] = useState<string | null>(null);
  const campo = (k: keyof typeof vazio) => ({
    value: f[k],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }),
  });
  const salvar = async () => {
    setMsg(null);
    try {
      const preco = numeroOuNada(f.preco);
      if (!preco || f.cidade.trim().length < 2) throw new Error("Informe ao menos cidade e preço.");
      await api.leiloes.admin.cadastrar.mutate({
        fonte: f.fonte as never,
        uf: f.uf.toUpperCase(),
        cidade: f.cidade,
        bairro: f.bairro,
        endereco: f.endereco,
        tipo: f.tipo as never,
        preco,
        avaliacao: numeroOuNada(f.avaliacao) ?? null,
        modalidade: f.modalidade as never,
        dataLeilao: f.dataLeilao ? new Date(`${f.dataLeilao}T12:00:00`) : null,
        link: f.link,
        areaPrivativa: numeroOuNada(f.areaPrivativa) ?? null,
        descricao: f.descricao,
      });
      setMsg("Oportunidade cadastrada. Ela já aparece na busca e nos alertas.");
      setF(vazio);
      aoSalvar();
    } catch (e) {
      setMsg(mensagemErro(e));
    }
  };
  return (
    <section className="plat-painel">
      <div className="plat-painel-topo">
        <div>
          <h2>Cadastrar um edital</h2>
          <p>Leilão judicial, de outro banco ou indicação: entra no radar com a mesma conta e nota.</p>
        </div>
      </div>
      <div className="plat-painel-corpo lei-cadastro">
        <label className="plat-rotulo">
          Origem
          <select className="plat-campo" {...campo("fonte")}>
            <option value="judicial">Judicial</option>
            <option value="extrajudicial">Extrajudicial</option>
            <option value="banco">Outro banco</option>
            <option value="manual">Indicação</option>
          </select>
        </label>
        <label className="plat-rotulo">
          Modalidade
          <select className="plat-campo" {...campo("modalidade")}>
            {MODALIDADES.map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="plat-rotulo">
          Tipo
          <select className="plat-campo" {...campo("tipo")}>
            {TIPOS.map(([v, n]) => (
              <option key={v} value={v}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="plat-rotulo">
          UF
          <input className="plat-campo" maxLength={2} {...campo("uf")} />
        </label>
        <label className="plat-rotulo">
          Cidade
          <input className="plat-campo" {...campo("cidade")} />
        </label>
        <label className="plat-rotulo">
          Bairro
          <input className="plat-campo" {...campo("bairro")} />
        </label>
        <label className="plat-rotulo">
          Endereço
          <input className="plat-campo" {...campo("endereco")} />
        </label>
        <label className="plat-rotulo">
          Lance mínimo (R$)
          <input className="plat-campo" inputMode="decimal" {...campo("preco")} />
        </label>
        <label className="plat-rotulo">
          Avaliação (R$)
          <input className="plat-campo" inputMode="decimal" {...campo("avaliacao")} />
        </label>
        <label className="plat-rotulo">
          Área (m²)
          <input className="plat-campo" inputMode="decimal" {...campo("areaPrivativa")} />
        </label>
        <label className="plat-rotulo">
          Data do leilão
          <input className="plat-campo" type="date" {...campo("dataLeilao")} />
        </label>
        <label className="plat-rotulo">
          Link do edital
          <input className="plat-campo" type="url" {...campo("link")} />
        </label>
        <label className="plat-rotulo lei-largo">
          Observações (ocupação, débitos, processo)
          <textarea className="plat-campo lei-texto" rows={2} {...campo("descricao")} />
        </label>
        <div className="lei-largo">
          <button type="button" className="plat-botao" onClick={salvar}>
            <Save aria-hidden="true" /> Cadastrar
          </button>
          {msg && (
            <p className="lei-nota" role="status">
              {msg}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
