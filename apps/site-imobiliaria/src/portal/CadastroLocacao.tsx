import { useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import type { ResumoPortal } from "./api";
import { centavos } from "./api";
import PublicarLocacao from "./PublicarLocacao";
import SimulacaoRepasse from "./SimulacaoRepasse";

type Registro = NonNullable<Awaited<ReturnType<typeof api.portal.locacao.obter.query>>>;
type Parte = Registro["partes"][number];
const imoveis = async (texto: string) =>
  (await api.imobiliaria.admin.imoveis.listar.query({ site: SITE, texto })).map((i) => ({
    valor: i.id,
    rotulo: `${i.codigo} · ${i.titulo}`,
  }));
const resolverImovel = async (id: string) => {
  const r = await api.imobiliaria.admin.imoveis.obter.query({ site: SITE, id });
  return { valor: r.imovel.id, rotulo: `${r.imovel.codigo} · ${r.imovel.titulo}` };
};
export default function CadastroLocacao({
  resumo,
  atualizar,
}: {
  resumo: ResumoPortal;
  atualizar: () => Promise<void>;
}) {
  const [texto, setTexto] = useState("");
  const [pagina, setPagina] = useState(1);
  const [abrindo, setAbrindo] = useState(false);
  const lista = useCarregar(
    () => api.portal.locacao.pesquisar.query({ site: SITE, texto, pagina, tamanho: 25 }),
    [texto, pagina],
  );
  const [atual, setAtual] = useState<Registro | null>(null),
    [novo, setNovo] = useState(false);
  const [erro, setErro] = useState("");
  const [historico, setHistorico] = useState<Awaited<ReturnType<typeof api.portal.locacao.historico.query>>>([]);
  return (
    <section className="portal-card" aria-label="Cadastro locatício integrado">
      <h2>Cadastro locatício integrado</h2>
      <p>
        Rascunho com imóvel e partes do Cliente 360. Salvar não publica contrato, não assina e não gera cobrança. Contas
        de repasse serão configuradas em etapa bancária própria.
      </p>
      {!novo && !atual && (
        <button
          type="button"
          className="portal-botao"
          disabled={abrindo}
          onClick={() => {
            setAtual(null);
            setNovo(true);
            setHistorico([]);
          }}
        >
          Novo rascunho de locação
        </button>
      )}
      {erro && <p role="alert">{erro}</p>}
      {lista.erro && (
        <>
          <p role="alert">{lista.erro}</p>
          <button type="button" className="portal-botao secundario" onClick={lista.recarregar}>
            Tentar carregar rascunhos novamente
          </button>
        </>
      )}
      {!novo && !atual && (
        <>
          <form
            className="portal-form"
            aria-label="Pesquisar rascunhos de locação"
            onSubmit={(e) => {
              e.preventDefault();
              setTexto(String(new FormData(e.currentTarget).get("referencia") ?? "").trim());
              setPagina(1);
              lista.recarregar();
            }}
          >
            <label>
              Pesquisar referência da locação
              <input name="referencia" type="search" maxLength={100} autoComplete="off" defaultValue={texto} />
            </label>
            <button type="submit" className="portal-botao">
              Pesquisar rascunhos
            </button>
          </form>
          {lista.carregando ? (
            <p role="status">Carregando rascunhos…</p>
          ) : (
            lista.dados && (
              <>
                <p role="status">
                  {lista.dados.total} {lista.dados.total === 1 ? "rascunho encontrado" : "rascunhos encontrados"} ·
                  página {lista.dados.pagina} de {Math.max(1, Math.ceil(lista.dados.total / lista.dados.tamanho))}
                </p>
                {!lista.dados.itens.length && (
                  <p>Nenhum rascunho nesta página. Pesquise outra referência ou volte à página anterior.</p>
                )}
              </>
            )
          )}
        </>
      )}
      {!novo && !atual && !lista.carregando && (
        <ul>
          {lista.dados?.itens.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="portal-botao secundario"
                disabled={abrindo}
                onClick={async () => {
                  setAbrindo(true);
                  setErro("");
                  try {
                    const encontrado = await api.portal.locacao.obter.query({ site: SITE, id: c.id });
                    if (!encontrado) throw Error("Rascunho indisponível. Atualize a lista e tente novamente.");
                    setAtual(encontrado);
                    setHistorico([]);
                  } catch (e) {
                    setErro(mensagemErro(e));
                  } finally {
                    setAbrindo(false);
                  }
                }}
              >
                {c.referencia} · revisão {c.revisao} · {c.pendencias.length} pendências
              </button>
            </li>
          ))}
        </ul>
      )}
      {!novo && !atual && lista.dados && (
        <nav aria-label="Páginas de rascunhos de locação">
          <button
            type="button"
            className="portal-botao secundario"
            disabled={lista.carregando || abrindo || pagina === 1}
            onClick={() => setPagina((p) => p - 1)}
          >
            Página anterior de rascunhos
          </button>
          <button
            type="button"
            className="portal-botao secundario"
            disabled={lista.carregando || abrindo || pagina * lista.dados.tamanho >= lista.dados.total}
            onClick={() => setPagina((p) => p + 1)}
          >
            Próxima página de rascunhos
          </button>
        </nav>
      )}
      {(novo || atual) && (
        <Editor
          key={`${atual?.id ?? "novo"}:${atual?.revisao ?? 0}`}
          atual={atual}
          salvo={(c) => {
            setAtual(c);
            setNovo(false);
            lista.recarregar();
          }}
          fechar={() => {
            setAtual(null);
            setNovo(false);
            setHistorico([]);
          }}
        />
      )}
      {atual && (
        <>
          <SimulacaoRepasse key={atual.revisao} id={atual.id} revisao={atual.revisao} />
          <PublicarLocacao key={`publicar:${atual.revisao}`} cadastro={atual} resumo={resumo} atualizar={atualizar} />
          <button
            type="button"
            className="portal-botao secundario"
            onClick={async () => {
              try {
                setHistorico(await api.portal.locacao.historico.query({ site: SITE, id: atual.id }));
              } catch (e) {
                setErro(mensagemErro(e));
              }
            }}
          >
            Consultar histórico da locação
          </button>
          <ul>
            {historico.map((h) => (
              <li key={h.id}>
                {new Date(h.em).toLocaleString("pt-BR")} · {h.acao} · revisão{" "}
                {h.depois?.revisao ?? h.antes?.revisao ?? "—"}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
function Editor({
  atual,
  salvo,
  fechar,
}: {
  atual: Registro | null;
  salvo: (c: Registro) => void;
  fechar: () => void;
}) {
  const [alterado, setAlterado] = useState(false);
  const [id] = useState(() => atual?.id ?? crypto.randomUUID());
  const [partes, setPartes] = useState<(Parte & { chave: string })[]>(() =>
    (atual?.partes ?? []).map((p) => ({ ...p, chave: crypto.randomUUID() })),
  );
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const campo = (nome: string, rotulo: string, valor: string | number | null | undefined, tipo = "text") => (
    <label>
      {rotulo}
      <input name={nome} type={tipo} defaultValue={valor ?? ""} />
    </label>
  );
  const opcao = (nome: string, rotulo: string, valor: string | null | undefined, opcoes: string[]) => (
    <label>
      {rotulo}
      <select name={nome} defaultValue={valor ?? ""}>
        <option value="">Não informado</option>
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <form
      className="portal-form"
      data-alterado={alterado}
      onChange={() => setAlterado(true)}
      aria-label="Editar rascunho de locação"
      onSubmit={async (e) => {
        e.preventDefault();
        if (ocupado) return;
        const f = new FormData(e.currentTarget);
        const texto = (n: string) => String(f.get(n) ?? "").trim();
        const numero = (n: string) => (texto(n) ? Number(texto(n).replace(",", ".")) : null);
        const dinheiro = (n: string) => (texto(n) ? centavos(f.get(n)) : null);
        setOcupado(true);
        setErro("");
        try {
          const dados = {
            referencia: texto("referencia"),
            imovelId: texto("imovelId") || null,
            inicio: texto("inicio") || null,
            fim: texto("fim") || null,
            valorAluguelCentavos: dinheiro("aluguel"),
            diaVencimento: numero("diaVencimento"),
            indice: (texto("indice") || null) as Registro["indice"],
            mesReajuste: numero("mesReajuste"),
            garantiaTipo: (texto("garantiaTipo") || null) as Registro["garantiaTipo"],
            taxaAdmTipo: (texto("taxaAdmTipo") || null) as Registro["taxaAdmTipo"],
            taxaAdmValor: dinheiro("taxaAdmValor"),
            taxaPrimeiraLocacaoCentavos: dinheiro("primeira"),
            multaRescisaoMeses: numero("multa"),
            partes: partes.map(({ chave, ...parte }) => parte),
          };
          const r = await api.portal.locacao.salvar.mutate({ site: SITE, id, revisao: atual?.revisao ?? 0, dados });
          setAlterado(false);
          salvo(r);
        } catch (e) {
          setErro(mensagemErro(e));
        } finally {
          setOcupado(false);
        }
      }}
    >
      <ProtecaoSaida pendente={alterado} />
      <fieldset disabled={ocupado}>
        <legend>Rascunho de locação</legend>
        {erro && <p role="alert">{erro}</p>}
        <fieldset disabled={ocupado}>
          <legend>Identificação e imóvel</legend>
          {campo("referencia", "Referência da locação", atual?.referencia)}
          <BuscaCadastro
            nome="imovelId"
            rotulo="Imóvel da locação"
            carregar={imoveis}
            resolver={resolverImovel}
            padrao={atual?.imovelId ?? ""}
          />
          {atual?.imovelId && <p>Imóvel vinculado: confira a seleção antes de trocar.</p>}
        </fieldset>
        <fieldset disabled={ocupado}>
          <legend>Partes do Cliente 360</legend>
          {partes.map((p, i) => (
            <div key={p.chave}>
              <BuscaPessoa
                nome={`pessoa-${i}`}
                rotulo={`Pessoa da parte ${i + 1}`}
                valor={p.pessoaId}
                aoMudar={(pessoaId) => {
                  setAlterado(true);
                  setPartes((ps) => ps.map((v, j) => (j === i ? { ...v, pessoaId } : v)));
                }}
              />
              <label>
                Papel da parte {i + 1}
                <select
                  value={p.papel}
                  onChange={(e) => {
                    const papel = e.target.value as Parte["papel"];
                    setPartes((ps) => ps.map((v, j) => (j === i ? { ...v, papel, percentualRepasse: null } : v)));
                  }}
                >
                  {["locador", "locatario", "fiador", "procurador"].map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              {p.papel === "locador" && (
                <label>
                  Participação no repasse (%)
                  <input
                    inputMode="decimal"
                    value={p.percentualRepasse === null ? "" : p.percentualRepasse / 100}
                    onChange={(e) => {
                      const v = e.target.value;
                      setPartes((ps) =>
                        ps.map((p, j) =>
                          j === i
                            ? { ...p, percentualRepasse: v ? Math.round(Number(v.replace(",", ".")) * 100) : null }
                            : p,
                        ),
                      );
                    }}
                  />
                </label>
              )}
              <button
                type="button"
                onClick={() => {
                  setAlterado(true);
                  setPartes((ps) => ps.filter((_, j) => i !== j));
                }}
              >
                Remover parte {i + 1}
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setAlterado(true);
              setPartes((ps) => [
                ...ps,
                { chave: crypto.randomUUID(), pessoaId: "", papel: "locatario", percentualRepasse: null },
              ]);
            }}
          >
            Adicionar parte
          </button>
        </fieldset>
        <details open>
          <summary>Prazo, aluguel e vencimento</summary>
          {campo("inicio", "Início da locação", atual?.inicio, "date")}
          {campo("fim", "Término da locação", atual?.fim, "date")}
          {campo(
            "aluguel",
            "Aluguel (R$)",
            atual?.valorAluguelCentavos == null ? null : atual.valorAluguelCentavos / 100,
          )}
          {campo("diaVencimento", "Dia de vencimento", atual?.diaVencimento, "number")}
        </details>
        <details>
          <summary>Reajuste, garantia e administração</summary>
          {opcao("indice", "Índice de reajuste", atual?.indice, ["IGPM", "IPCA", "FIXO"])}
          {campo("mesReajuste", "Mês de reajuste (1 a 12)", atual?.mesReajuste, "number")}
          {opcao("garantiaTipo", "Garantia declarada", atual?.garantiaTipo, [
            "fiador",
            "caucao",
            "seguro_fianca",
            "titulo_capitalizacao",
            "sem_garantia",
          ])}
          {opcao("taxaAdmTipo", "Tipo da taxa de administração", atual?.taxaAdmTipo, ["percentual", "fixa"])}
          {campo(
            "taxaAdmValor",
            "Taxa (percentual ou R$, conforme tipo)",
            atual?.taxaAdmValor == null ? null : atual.taxaAdmValor / 100,
          )}
          {campo(
            "primeira",
            "Taxa da primeira locação (R$)",
            atual?.taxaPrimeiraLocacaoCentavos == null ? null : atual.taxaPrimeiraLocacaoCentavos / 100,
          )}
          {campo("multa", "Multa rescisória em aluguéis", atual?.multaRescisaoMeses)}
        </details>
        <button className="portal-botao" disabled={ocupado} type="submit">
          {ocupado ? "Salvando…" : "Salvar rascunho de locação"}
        </button>
        <button
          className="portal-botao secundario"
          type="button"
          disabled={ocupado}
          onClick={() => {
            if (!alterado || window.confirm("Descartar as alterações não salvas?")) fechar();
          }}
        >
          Fechar rascunho
        </button>
        {atual && (
          <section aria-label="Pendências do contrato">
            <h3>Rascunho salvo · revisão {atual.revisao}</h3>
            <ul>
              {atual.pendencias.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </section>
        )}
      </fieldset>
    </form>
  );
}
