import { Download, Filter, Search, X } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { BASE, Chip, EMPRESA, Qualidade, SCORE } from "./cliente360-comum";
import { Carregando, Erro } from "./comum";

type Entrada = Parameters<typeof api.pessoas.clientes.filtrar.mutate>[0];
type Resultado = Awaited<ReturnType<typeof api.pessoas.clientes.filtrar.mutate>>;
type Item = Resultado["itens"][number];
type TipoScore = NonNullable<Entrada["score"]>["tipo"];
type Ordem = NonNullable<Entrada["ordem"]>;

const POR_PAGINA = 50;
const EMPRESAS = ["imobiliaria", "otica", "construtora", "outra"] as const;
const QUALIDADE: Record<string, { rotulo: string; min?: number; max?: number }> = {
  "": { rotulo: "Qualquer" },
  boa: { rotulo: "Boa (75 ou mais)", min: 75 },
  media: { rotulo: "Média (45 a 74)", min: 45, max: 74 },
  baixa: { rotulo: "Fraca (abaixo de 45)", max: 44 },
};
const ORDEM: Record<Ordem, string> = { nome: "Nome", qualidade: "Qualidade do cadastro", recentes: "Atualização" };

/**
 * Filtros não pessoais ficam no endereço da página (voltar do perfil mantém o recorte). O termo de busca
 * pode ser CPF ou telefone, então fica só na tela e vai no corpo da requisição.
 */
function lerFiltros(p: URLSearchParams) {
  const empresas = (p.get("empresas") ?? "").split(",").filter((e) => (EMPRESAS as readonly string[]).includes(e));
  const tipo = p.get("tipo");
  const score = p.get("score") as TipoScore | null;
  const ordem = (p.get("ordem") as Ordem | null) ?? "nome";
  return {
    empresas,
    tipo: (tipo === "PF" || tipo === "PJ" ? tipo : "") as "PF" | "PJ" | "",
    cidade: p.get("cidade") ?? "",
    qualidade: p.get("qualidade") && QUALIDADE[p.get("qualidade")!] ? p.get("qualidade")! : "",
    score: score && score in SCORE ? score : "",
    scoreMin: Number(p.get("scoreMin") ?? 50) || 50,
    segmento: p.get("segmento") ?? "",
    ordem: ordem in ORDEM ? ordem : "nome",
    desc: p.get("desc") === "1",
    pagina: Math.max(0, Number(p.get("pagina") ?? 0) || 0),
  };
}
type Filtros = ReturnType<typeof lerFiltros>;

function paraEntrada(f: Filtros, termo: string): Omit<Entrada, "pagina" | "limite"> {
  const q = QUALIDADE[f.qualidade];
  return {
    termo: termo || undefined,
    tipo: f.tipo || undefined,
    empresas: f.empresas.length ? (f.empresas as Entrada["empresas"]) : undefined,
    cidade: f.cidade || undefined,
    qualidadeMin: q?.min,
    qualidadeMax: q?.max,
    score: f.score ? { tipo: f.score as TipoScore, minimo: f.scoreMin } : undefined,
    segmentoId: f.segmento || undefined,
    ordem: f.ordem as Ordem,
    desc: f.desc,
  };
}

/** CSV para Excel em português: separador ";", BOM e proteção contra fórmula no início da célula. */
function baixarCsv(itens: Item[]) {
  const celula = (v: unknown) => {
    let t = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return `"${t.replace(/"/g, '""')}"`;
  };
  const linhas = [
    ["Nome", "Tipo", "Empresas", "Cadastros", "Qualidade", "Cidade", "Atualizado em"],
    ...itens.map((i) => [
      i.nome,
      i.tipo === "PJ" ? "Jurídica" : "Física",
      i.empresas.map((e) => EMPRESA[e] ?? e).join(", "),
      i.cadastros,
      i.qualidade,
      i.cidade ?? "",
      new Date(i.atualizadoEm).toLocaleDateString("pt-BR"),
    ]),
  ];
  const blob = new Blob([`﻿${linhas.map((l) => l.map(celula).join(";")).join("\r\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `clientes-360-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ListaClientes360({ podeExportar }: { podeExportar: boolean }) {
  const [params, setParams] = useSearchParams();
  const f = lerFiltros(params);
  const [termo, setTermo] = useState("");
  const [busca, setBusca] = useState("");
  const [exportando, setExportando] = useState(false);
  const [aviso, setAviso] = useState("");
  const segmentos = useCarregar(() => api.pessoas.clientes.segmentos.listar.query(), []);
  const chave = JSON.stringify([f, busca]);
  const lista = useCarregar(
    () => api.pessoas.clientes.filtrar.mutate({ ...paraEntrada(f, busca), pagina: f.pagina, limite: POR_PAGINA }),
    [chave],
  );

  const mudar = (mudancas: Record<string, string | null>, manterPagina = false) => {
    const novo = new URLSearchParams(params);
    for (const [k, v] of Object.entries(mudancas)) {
      if (v === null || v === "") novo.delete(k);
      else novo.set(k, v);
    }
    if (!manterPagina) novo.delete("pagina");
    setParams(novo, { replace: true });
  };
  const alternarEmpresa = (e: string) => {
    const lista = f.empresas.includes(e) ? f.empresas.filter((x) => x !== e) : [...f.empresas, e];
    mudar({ empresas: lista.join(",") || null });
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setBusca(termo.trim());
    mudar({});
  };
  const ativos = [
    ...f.empresas.map((e) => ({ rotulo: EMPRESA[e] ?? e, limpar: () => alternarEmpresa(e) })),
    ...(f.tipo
      ? [{ rotulo: f.tipo === "PJ" ? "Pessoa jurídica" : "Pessoa física", limpar: () => mudar({ tipo: null }) }]
      : []),
    ...(f.cidade ? [{ rotulo: `Cidade: ${f.cidade}`, limpar: () => mudar({ cidade: null }) }] : []),
    ...(f.qualidade
      ? [{ rotulo: `Qualidade: ${QUALIDADE[f.qualidade]!.rotulo}`, limpar: () => mudar({ qualidade: null }) }]
      : []),
    ...(f.score
      ? [
          {
            rotulo: `${SCORE[f.score]} ≥ ${f.scoreMin}`,
            limpar: () => mudar({ score: null, scoreMin: null }),
          },
        ]
      : []),
    ...(f.segmento
      ? [
          {
            rotulo: `Segmento: ${segmentos.dados?.find((s) => s.id === f.segmento)?.nome ?? "selecionado"}`,
            limpar: () => mudar({ segmento: null }),
          },
        ]
      : []),
  ];
  const dados = lista.dados;
  const paginas = dados ? Math.max(1, Math.ceil(dados.total / POR_PAGINA)) : 1;

  async function exportar() {
    setExportando(true);
    setAviso("");
    try {
      const r = await api.pessoas.clientes.exportarLista.mutate(paraEntrada(f, busca));
      baixarCsv(r.itens);
      setAviso(
        r.limitado
          ? `Exportadas as primeiras ${r.itens.length} de ${r.total} pessoas. Refine os filtros para exportar o restante.`
          : `${r.itens.length} pessoa(s) exportada(s). A exportação fica registrada no histórico de acessos de cada uma.`,
      );
    } catch (e) {
      setAviso(mensagemErro(e));
    } finally {
      setExportando(false);
    }
  }

  return (
    <section className="grupo-cartao" aria-labelledby="c360-lista-titulo">
      <div className="grupo-topo">
        <h2 id="c360-lista-titulo">Clientes</h2>
        {dados && (
          <p className="grupo-ajuda" aria-live="polite">
            {dados.total.toLocaleString("pt-BR")} pessoa(s) neste recorte
            {dados.limitado && " · segmento avaliado nas primeiras 5.000 pessoas"}
          </p>
        )}
      </div>
      <form className="c360-busca" onSubmit={enviar}>
        <label htmlFor="c360-termo">Buscar por nome, CPF/CNPJ, telefone ou e-mail</label>
        <div>
          <input
            id="c360-termo"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            autoComplete="off"
            maxLength={120}
          />
          <button type="submit" className="plat-botao peq">
            <Search aria-hidden="true" /> Buscar
          </button>
          {busca && (
            <button
              type="button"
              className="plat-botao sec peq"
              onClick={() => {
                setTermo("");
                setBusca("");
              }}
            >
              Limpar busca
            </button>
          )}
        </div>
      </form>
      <details className="c360-filtros" open={ativos.length > 0}>
        <summary>
          <Filter size={14} aria-hidden="true" /> Filtros e ordem
        </summary>
        <div className="c360-filtros-grade">
          <fieldset>
            <legend>Empresas</legend>
            {EMPRESAS.map((e) => (
              <label key={e} className="c360-marcar">
                <input type="checkbox" checked={f.empresas.includes(e)} onChange={() => alternarEmpresa(e)} />{" "}
                {EMPRESA[e]}
              </label>
            ))}
          </fieldset>
          <label>
            Tipo de pessoa
            <select value={f.tipo} onChange={(e) => mudar({ tipo: e.target.value })}>
              <option value="">Todas</option>
              <option value="PF">Pessoa física</option>
              <option value="PJ">Pessoa jurídica</option>
            </select>
          </label>
          <label>
            Cidade
            <input
              key={f.cidade}
              defaultValue={f.cidade}
              maxLength={80}
              onBlur={(e) => e.target.value.trim() !== f.cidade && mudar({ cidade: e.target.value.trim() })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  mudar({ cidade: e.currentTarget.value.trim() });
                }
              }}
            />
          </label>
          <label>
            Qualidade do cadastro
            <select value={f.qualidade} onChange={(e) => mudar({ qualidade: e.target.value })}>
              {Object.entries(QUALIDADE).map(([v, q]) => (
                <option key={v} value={v}>
                  {q.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label>
            Score
            <select value={f.score} onChange={(e) => mudar({ score: e.target.value })}>
              <option value="">Nenhum</option>
              {Object.entries(SCORE).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          {f.score && (
            <label>
              Score mínimo
              <select value={String(f.scoreMin)} onChange={(e) => mudar({ scoreMin: e.target.value })}>
                {[30, 50, 70, 90].map((n) => (
                  <option key={n} value={n}>
                    {n} ou mais
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Segmento
            <select value={f.segmento} onChange={(e) => mudar({ segmento: e.target.value })}>
              <option value="">Nenhum</option>
              {(segmentos.dados ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ordenar por
            <select value={f.ordem} onChange={(e) => mudar({ ordem: e.target.value })}>
              {Object.entries(ORDEM).map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="c360-marcar">
            <input type="checkbox" checked={f.desc} onChange={(e) => mudar({ desc: e.target.checked ? "1" : null })} />{" "}
            Ordem decrescente
          </label>
        </div>
        <p className="grupo-ajuda">
          O filtro por score usa os valores do último recálculo (todas as noites). O de segmento avalia a regra na hora.
        </p>
      </details>
      {ativos.length > 0 && (
        <div className="c360-chips c360-ativos">
          {ativos.map((a) => (
            <button key={a.rotulo} type="button" className="c360-chip-filtro" onClick={a.limpar}>
              {a.rotulo} <X size={12} aria-label="remover filtro" />
            </button>
          ))}
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={() => setParams(new URLSearchParams(), { replace: true })}
          >
            Limpar filtros
          </button>
        </div>
      )}
      {podeExportar && (
        <div className="c360-completar-acoes">
          <button
            type="button"
            className="plat-botao sec peq"
            disabled={exportando || !dados?.total}
            onClick={exportar}
          >
            <Download size={14} aria-hidden="true" /> {exportando ? "Exportando…" : "Exportar planilha (CSV)"}
          </button>
          <span className="grupo-ajuda">Sem CPF, telefone, e-mail ou endereço. Até 2.000 pessoas.</span>
        </div>
      )}
      {aviso && (
        <p role="status" className="c360-ok">
          {aviso}
        </p>
      )}
      {lista.erro && <Erro mensagem={lista.erro} tentar={lista.recarregar} />}
      {lista.carregando && !dados && <Carregando texto="Buscando clientes…" />}
      {dados && dados.itens.length === 0 && dados.total > 0 && f.pagina > 0 && (
        <p className="c360-vazio">
          Esta página não existe mais (a lista diminuiu).{" "}
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={() => mudar({ pagina: String(paginas - 1) }, true)}
          >
            Ir para a última página
          </button>
        </p>
      )}
      {dados && dados.itens.length === 0 && !(dados.total > 0 && f.pagina > 0) && (
        <p className="c360-vazio">
          {busca || ativos.length
            ? "Nenhum cliente neste recorte. Confira o número com DDD, tente parte do nome ou remova um filtro."
            : "Nenhum cliente cadastrado. Use o botão de novo cliente no painel para incluir uma pessoa."}
        </p>
      )}
      {dados && dados.itens.length > 0 && (
        <>
          <div className="c360-rolagem" aria-busy={lista.carregando}>
            <table className="c360-tabela">
              <caption className="so-leitor">Clientes do grupo</caption>
              <thead>
                <tr>
                  <th scope="col">Nome</th>
                  <th scope="col">Empresas</th>
                  <th scope="col">Cadastros</th>
                  <th scope="col">Qualidade do cadastro</th>
                  <th scope="col">Cidade</th>
                  <th scope="col">Ficha Rápida</th>
                </tr>
              </thead>
              <tbody>
                {dados.itens.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`${BASE}/${p.id}`}>{p.nome}</Link>
                      <div className="grupo-ajuda">
                        {p.tipo === "PJ" ? "Pessoa jurídica" : "Pessoa física"}
                        {p.status === "anonimizada" && " · anonimizada"}
                      </div>
                    </td>
                    <td>
                      <div className="c360-chips">
                        {p.empresas.map((e) => (
                          <Chip key={e} tom={e}>
                            {EMPRESA[e] ?? e}
                          </Chip>
                        ))}
                      </div>
                    </td>
                    <td className="num">{p.cadastros}</td>
                    <td>
                      <Qualidade valor={p.qualidade} />
                    </td>
                    <td>{p.cidade ?? "—"}</td>
                    <td>
                      <Link
                        to={`${BASE}/${p.id}?aba=onpage`}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          background: "#eff6ff",
                          color: "#1d4ed8",
                          border: "1px solid #bfdbfe",
                          borderRadius: 4,
                          padding: "3px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          textDecoration: "none",
                          whiteSpace: "nowrap",
                        }}
                        title="Abrir Ficha Onpage Executiva (1 Página A4)"
                      >
                        📄 Ficha Onpage A4
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="c360-paginacao" aria-label="Páginas da lista">
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={f.pagina === 0 || lista.carregando}
              onClick={() => mudar({ pagina: String(f.pagina - 1) }, true)}
            >
              Anterior
            </button>
            <span>
              Página {f.pagina + 1} de {paginas}
            </span>
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={f.pagina + 1 >= paginas || lista.carregando}
              onClick={() => mudar({ pagina: String(f.pagina + 1) }, true)}
            >
              Próxima
            </button>
          </nav>
        </>
      )}
    </section>
  );
}
