import { type FormEvent, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api } from "../lib/api";
import VinculoTerrenoProjeto from "./VinculoTerrenoProjeto";

type Dados = Awaited<ReturnType<typeof api.construtora.inteligencia.query>>;
type Projeto = Dados["projetosPrivados"][number];
const hoje = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const dinheiro = (v: number) => (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export default function ProjetosPrivados({ dados, recarregar }: { dados: Dados; recarregar: () => void }) {
  const ambiente = useAmbiente();
  const planejar = temPermissao(ambiente, "construtora.planejar"),
    custos = temPermissao(ambiente, "construtora.orcar");
  const [busca, setBusca] = useState(""),
    [pagina, setPagina] = useState(0),
    [mensagem, setMensagem] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const normal = (s: string) =>
    s
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const projetos = dados.projetosPrivados.filter((p) =>
    normal(`${p.nome} ${p.cidade} ${p.empresaFonte} ${p.etapa}`).includes(normal(busca)),
  );
  const atual = Math.min(pagina, Math.max(0, Math.ceil(projetos.length / 8) - 1));
  async function agir(acao: () => Promise<unknown>) {
    setOcupado(true);
    setMensagem("");
    try {
      await acao();
      setMensagem("Dossiê atualizado.");
      recarregar();
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao" aria-label="Projetos privados e documentos">
      <h2>Projetos privados e documentos</h2>
      <p>
        Projetos próprios, parceiros e empreendimentos observados. A referência registra quando a informação foi
        observada; não comprova início, aprovação ou entrega. Este cadastro tem período próprio e acompanha o filtro de
        cidade.
      </p>
      <p>
        Documentos são vinculados pelo endereço original, com versão e conferência. Use links de acesso restrito para
        documentos internos. O vínculo não transfere o arquivo nem lê seu conteúdo automaticamente.
      </p>
      {planejar && (
        <>
          <button
            type="button"
            disabled={ocupado}
            onClick={() =>
              agir(() => api.construtora.projetosPrivados.importarReferencias.mutate({ confirmado: true }))
            }
          >
            Adicionar 4 referências privadas verificadas
          </button>
          <p>
            Fontes oficiais consultadas em 26/10/2026: Corpal e Tarumã. Importação sem duplicar referências já
            adicionadas; não é uma nova consulta aos sites.
          </p>
          <details>
            <summary>Cadastrar projeto privado</summary>
            <FormularioProjeto
              cidades={dados.cidades}
              obras={dados.obras}
              ocupado={ocupado}
              salvar={(entrada) => agir(() => api.construtora.projetosPrivados.salvar.mutate(entrada))}
            />
          </details>
        </>
      )}
      {dados.terrenosEstado !== "disponivel" && (
        <p role="note">
          A projeção de terrenos não está disponível agora. Os vínculos já registrados permanecem preservados; atualize
          a visão para conferir o acervo antes de alterar.
        </p>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      <label>
        Buscar projeto privado
        <input
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setPagina(0);
          }}
        />
      </label>
      <p>{projetos.length} dossiês privados no recorte. Documentos e valores são acessíveis conforme sua permissão.</p>
      {projetos.slice(atual * 8, atual * 8 + 8).map((p) => (
        <article className="grupo-cartao" key={p.id}>
          <h3>{p.nome}</h3>
          <p>
            {p.cidade} · {p.empresaFonte} · {p.origem}
          </p>
          <p>
            <strong>{p.etapa}</strong> · referência {p.referencia} · revisão {p.revisao}
          </p>
          <p>
            Unidades: {p.unidades ?? "não informadas"} · área informada:{" "}
            {p.areaM2?.toLocaleString("pt-BR") ?? "não informada"} m²
          </p>
          <p>{p.observacoes}</p>
          <a href={p.fonteUrl} target="_blank" rel="noreferrer">
            Conferir fonte do projeto
          </a>
          {p.obraId && (
            <p>
              <a href={`/plataforma/construtora/obras/${p.obraId}`}>Consultar obra vinculada</a>
            </p>
          )}
          <VinculoTerrenoProjeto
            key={`${p.id}:${p.revisao}`}
            projeto={p}
            terrenos={[
              ...new Map(
                [...(dados.terrenos ?? []), ...(dados.terrenosVinculadosAtuais ?? [])].map((t) => [
                  `${t.site}:${t.id}`,
                  t,
                ]),
              ).values(),
            ]}
            planejar={planejar && dados.terrenosEstado === "disponivel"}
            ocupado={ocupado}
            agir={agir}
          />
          <details>
            <summary>Documentos e custos de {p.nome}</summary>
            <h4>Referências documentais</h4>
            {!p.documentos.length && <p>Nenhuma referência documental disponível para seu acesso.</p>}
            <ul>
              {p.documentos.map((d) => (
                <li key={d.id}>
                  <a href={d.url} target="_blank" rel="noreferrer">
                    {d.titulo}
                  </a>{" "}
                  · {d.tipo} · versão {d.versao} · {d.referencia} ·{" "}
                  {d.conferido ? "Conferido pela equipe" : "Pendente de conferência"}
                </li>
              ))}
            </ul>
            {planejar && (
              <details>
                <summary>Vincular documento ao projeto</summary>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void agir(() =>
                      api.construtora.projetosPrivados.documento.mutate({
                        projetoId: p.id,
                        documento: {
                          titulo: texto(f, "titulo"),
                          tipo: texto(f, "tipo") as Projeto["documentos"][number]["tipo"],
                          url: texto(f, "url"),
                          versao: texto(f, "versao"),
                          referencia: texto(f, "referencia"),
                          conferido: f.has("conferido"),
                        },
                      }),
                    );
                  }}
                >
                  <label>
                    Título do documento
                    <input name="titulo" required minLength={2} maxLength={300} />
                  </label>
                  <label>
                    Tipo do documento
                    <select aria-label="Tipo do documento" name="tipo">
                      {[
                        "projeto",
                        "implantacao",
                        "memorial",
                        "licenca",
                        "cronograma",
                        "outro",
                        ...(custos ? ["orcamento", "contrato", "comprovante"] : []),
                      ].map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Endereço HTTPS do documento
                    <input name="url" type="url" required maxLength={2000} placeholder="https://…" />
                  </label>
                  <label>
                    Versão do documento
                    <input name="versao" required maxLength={60} />
                  </label>
                  <label>
                    Data de referência do documento
                    <input name="referencia" type="date" required defaultValue={hoje()} />
                  </label>
                  <label>
                    <input name="conferido" type="checkbox" /> Conferi o conteúdo e a versão desta referência
                  </label>
                  <button type="submit" disabled={ocupado}>
                    Salvar referência documental
                  </button>
                </form>
              </details>
            )}
            {custos && (
              <>
                <h4>Referências de custo</h4>
                <p>
                  Valores documentais por natureza e versão, sem somar orçamento, contrato e pagamento nem gerar
                  lançamentos financeiros. Para controle operacional, use o orçamento e as compras da obra vinculada.
                </p>
                {!p.custos.length && <p>Nenhum custo documentado cadastrado.</p>}
                <ul>
                  {p.custos.map((c) => (
                    <li key={c.id}>
                      {c.descricao} · {c.natureza} · {dinheiro(c.valorCentavos)} · {c.referencia} ·{" "}
                      {c.confirmado ? "Confirmado pela equipe" : "Pendente"} · evidência:{" "}
                      {p.documentos.find((d) => d.id === c.documentoId)?.titulo ?? "Referência indisponível"}
                    </li>
                  ))}
                </ul>
                <details>
                  <summary>Registrar custo documentado</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void agir(() =>
                        api.construtora.projetosPrivados.custo.mutate({
                          projetoId: p.id,
                          custo: {
                            descricao: texto(f, "descricao"),
                            natureza: texto(f, "natureza") as Projeto["custos"][number]["natureza"],
                            valorCentavos: Math.round(Number(texto(f, "valor")) * 100),
                            referencia: texto(f, "referencia"),
                            documentoId: texto(f, "documentoId"),
                            confirmado: f.has("confirmado"),
                          },
                        }),
                      );
                    }}
                  >
                    <label>
                      Descrição do custo
                      <input name="descricao" required minLength={2} maxLength={300} />
                    </label>
                    <label>
                      Natureza do custo
                      <select aria-label="Natureza do custo" name="natureza">
                        {["estimativa", "orcamento", "contratado", "pago"].map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Valor informado (R$)
                      <input name="valor" type="number" step="0.01" min="0.01" max="1000000000" required />
                    </label>
                    <label>
                      Data de referência do custo
                      <input name="referencia" type="date" required defaultValue={hoje()} />
                    </label>
                    <label>
                      Evidência do custo
                      <select aria-label="Evidência do custo" name="documentoId" required>
                        <option value="">Selecione o documento</option>
                        {p.documentos.map((d) => (
                          <option value={d.id} key={d.id}>
                            {d.titulo} · {d.versao} {d.conferido ? "(conferido)" : "(pendente)"}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <input name="confirmado" type="checkbox" /> Conferi o valor na evidência
                    </label>
                    <button type="submit" disabled={ocupado || !p.documentos.length}>
                      Salvar referência de custo
                    </button>
                  </form>
                </details>
              </>
            )}
          </details>
          {planejar && (
            <details>
              <summary>Editar cadastro de {p.nome}</summary>
              <FormularioProjeto
                key={p.revisao}
                projeto={p}
                cidades={dados.cidades}
                obras={dados.obras}
                ocupado={ocupado}
                salvar={(entrada) => agir(() => api.construtora.projetosPrivados.salvar.mutate(entrada))}
              />
            </details>
          )}
        </article>
      ))}
      {!projetos.length && <p>Cadastre um projeto ou adicione as referências verificadas para iniciar o dossiê.</p>}
      {projetos.length > 8 && (
        <div className="ict-filtros">
          <button type="button" disabled={!atual} onClick={() => setPagina(atual - 1)}>
            Projetos privados anteriores
          </button>
          <span>
            Página {atual + 1} de {Math.ceil(projetos.length / 8)}
          </span>
          <button type="button" disabled={(atual + 1) * 8 >= projetos.length} onClick={() => setPagina(atual + 1)}>
            Próximos projetos privados
          </button>
        </div>
      )}
    </section>
  );
}
function FormularioProjeto({
  projeto: p,
  cidades,
  obras,
  ocupado,
  salvar,
}: {
  projeto?: Projeto;
  cidades: Dados["cidades"];
  obras: Dados["obras"];
  ocupado: boolean;
  salvar: (entrada: Parameters<typeof api.construtora.projetosPrivados.salvar.mutate>[0]) => Promise<void>;
}) {
  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    void salvar({
      ...(p ? { id: p.id, revisao: p.revisao } : {}),
      nome: texto(f, "nome"),
      cidade: texto(f, "cidade"),
      empresaFonte: texto(f, "empresaFonte"),
      origem: texto(f, "origem") as Projeto["origem"],
      etapa: texto(f, "etapa"),
      fonteUrl: texto(f, "fonteUrl"),
      referencia: texto(f, "referencia"),
      bairro: texto(f, "bairro"),
      obraId: texto(f, "obraId") || null,
      unidades: texto(f, "unidades") ? Number(texto(f, "unidades")) : null,
      areaM2: texto(f, "areaM2") ? Number(texto(f, "areaM2")) : null,
      observacoes: texto(f, "observacoes"),
    });
  };
  return (
    <form
      aria-label={p ? `Editar projeto ${p.nome}` : "Cadastrar projeto privado"}
      onSubmit={enviar}
      className="ict-formulario-privado"
    >
      <label>
        Nome do projeto privado
        <input name="nome" required minLength={2} maxLength={300} defaultValue={p?.nome} />
      </label>
      <label>
        Município do projeto
        <select name="cidade" defaultValue={p?.cidade ?? cidades[0]}>
          {cidades.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Empresa informada pela fonte
        <input name="empresaFonte" required minLength={2} maxLength={300} defaultValue={p?.empresaFonte} />
      </label>
      <label>
        Origem do projeto
        <select name="origem" defaultValue={p?.origem ?? "proprio"}>
          <option value="proprio">Próprio</option>
          <option value="parceiro">Parceiro</option>
          <option value="observado">Observado na fonte</option>
        </select>
      </label>
      <label>
        Etapa declarada do projeto
        <input name="etapa" required minLength={2} maxLength={300} defaultValue={p?.etapa ?? "Em estudo"} />
      </label>
      <label>
        Fonte HTTPS do projeto
        <input name="fonteUrl" type="url" required maxLength={2000} defaultValue={p?.fonteUrl} />
      </label>
      <label>
        Data de observação do projeto
        <input name="referencia" type="date" required defaultValue={p?.referencia ?? hoje()} max={hoje()} />
      </label>
      <label>
        Bairro do projeto
        <input name="bairro" maxLength={120} defaultValue={p?.bairro} />
      </label>
      <label>
        Vincular a obra própria
        <select name="obraId" defaultValue={p?.obraId ?? ""}>
          <option value="">Sem vínculo</option>
          {p?.obraId && !obras.some((o) => o.id === p.obraId) && (
            <option value={p.obraId}>Obra vinculada fora do recorte atual</option>
          )}
          {obras.map((o) => (
            <option key={o.id} value={o.id}>
              {o.codigo} · {o.cidade}
            </option>
          ))}
        </select>
      </label>
      <label>
        Unidades informadas
        <input name="unidades" type="number" min="0" max="100000" step="1" defaultValue={p?.unidades ?? ""} />
      </label>
      <label>
        Área informada (m²)
        <input name="areaM2" type="number" min="0.01" max="100000000" step="0.01" defaultValue={p?.areaM2 ?? ""} />
      </label>
      <label>
        Observações e natureza da área
        <textarea name="observacoes" maxLength={1500} defaultValue={p?.observacoes} />
      </label>
      <button type="submit" disabled={ocupado}>
        Salvar projeto privado
      </button>
    </form>
  );
}
