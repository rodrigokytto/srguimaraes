import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AutomacaoCobrancasGestao } from "./AutomacaoCobrancasGestao";
import { type ConexaoBancaria, centavos, dia, moeda, nomes, type ResumoPortal, requisicao } from "./api";
import { type Campo, Formulario, Mensagem, Situacao, Vazio } from "./comum";
import { AcoesDocumento, EditarCliente, EditarContrato, HistoricoContrato } from "./ManutencaoPortal";
import SaudeLocacao from "./SaudeLocacao";
import "./portal.css";

const FechamentoLocacao = lazy(() => import("./FechamentoLocacao"));
const CadastroLocacao = lazy(() => import("./CadastroLocacao"));
const CobrancasMensais = lazy(() => import("./CobrancasMensais"));
const FechamentosPortal = lazy(() => import("./FechamentosPortal"));
const buscarImoveis = async (termo: string) =>
  (await api.dados.historicoImobiliario.mutate({ site: SITE, termo })).imoveis.map((i) => ({
    valor: i.imovelId,
    rotulo: `${i.codigo} · ${i.titulo} · ${i.bairro ?? "sem bairro"}`,
  }));

type Bancos = {
  ultimaRodada?: { em: string; consultadas: number; falhas: number } | null;
  instituicoes: { id: string; nome: string; fonte: string; interesse: readonly string[]; adaptador: string }[];
  conexoes: (ConexaoBancaria & { configurada: boolean })[];
};
const opcoes = (valores: string[]) => valores.map((v) => ({ valor: v, rotulo: nomes[v] ?? v }));
export default function GestaoPortal({
  agenda,
  abaInicial = "clientes",
}: {
  agenda?: { empresaId: string; id: string; titulo: string; pessoaId?: string | null };
  abaInicial?: "clientes" | "cobrancas" | "pagamentos";
} = {}) {
  const podeGerenciar = temPermissao(useAmbiente(), "portal.gerenciar");
  const [busca, setBusca] = useState("");
  const [mostrarExcluidos, setMostrarExcluidos] = useState(false);
  const corresponde = (...valores: (string | undefined)[]) =>
    valores.join(" ").toLocaleLowerCase("pt-BR").includes(busca.trim().toLocaleLowerCase("pt-BR"));
  const [pessoaOrigem, setPessoaOrigem] = useState("");
  const cadastroOrigem = useCarregar(
    () => (pessoaOrigem ? api.pessoas.clientes.referencia.query({ pessoaId: pessoaOrigem }) : Promise.resolve(null)),
    [pessoaOrigem],
  );
  const [r, setR] = useState<ResumoPortal | null>(null),
    [bancos, setBancos] = useState<Bancos | null>(null),
    [aba, setAba] = useState<string>(abaInicial),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [codigo, setCodigo] = useState<{ codigo: string; expiraEm: number } | null>(null),
    [ocupado, setOcupado] = useState(false);
  const [selecionada, setSelecionada] = useState("");
  const empresaAgenda = agenda?.empresaId;
  const carregar = useCallback(
    async (signal?: AbortSignal) => {
      const [res, b] = await Promise.all([
        requisicao<ResumoPortal>("/resumo", undefined, true, signal),
        requisicao<Bancos>("/bancos", undefined, true, signal),
      ]);
      if (empresaAgenda && (res.empresaId !== empresaAgenda || !res.persistente)) {
        throw Error("O financeiro persistente desta empresa não está disponível neste site.");
      }
      if (!signal?.aborted) {
        setR(res);
        setBancos(b);
      }
    },
    [empresaAgenda],
  );
  useEffect(() => {
    const controlador = new AbortController();
    carregar(controlador.signal).catch((e) => {
      if (e.name !== "AbortError") setErro(e.message);
    });
    return () => controlador.abort();
  }, [carregar]);
  async function enviar(caminho: string, dados: unknown) {
    if (agenda && (!r?.persistente || r.empresaId !== agenda.empresaId))
      throw Error("Confira a empresa do financeiro antes de continuar.");
    const v = await requisicao(caminho, dados, true);
    setAviso("Registro salvo.");
    try {
      await carregar();
    } catch {
      setErro("O registro foi salvo, mas a lista não pôde ser atualizada. Use Atualizar lista antes de continuar.");
    }

    return v;
  }
  async function acao(fn: () => Promise<unknown>) {
    setOcupado(true);
    setErro("");
    try {
      await fn();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  }
  const clientes =
    r?.clientes.filter((c) => c.ativo).map((c) => ({ valor: c.id, rotulo: `${c.nome} · ${c.login}` })) ?? [];
  const campoCliente: Campo = {
    nome: "clienteId",
    rotulo: "Cliente",
    tipo: "select",
    opcoes: clientes,
    valor: agenda?.pessoaId ? r?.clientes.find((c) => c.ativo && c.pessoaId === agenda.pessoaId)?.id : undefined,
  };
  const campoConexao: Campo = {
    nome: "conexaoId",
    rotulo: "Conexão bancária",
    tipo: "select",
    opcoes: bancos?.conexoes.map((c) => ({ valor: c.id, rotulo: `${c.nome} · ${c.ambiente}` })) ?? [],
  };
  const cobranca = r?.cobrancas.find((c) => c.id === selecionada);
  return (
    <div className="portal-gestao">
      <header className="portal-boas-vindas">
        <div>
          <span className="portal-sobrancelha">Relacionamento e operação financeira</span>
          <h1>Portal dos clientes</h1>
          <p>Organize acessos, contratos, cobranças e atendimento.</p>
        </div>
        <a className="portal-botao secundario" href="/cliente" target="_blank" rel="noreferrer">
          Abrir portal do cliente
        </a>
      </header>
      <Mensagem texto={aviso} />
      {erro && (
        <p className="portal-erro" role="alert">
          {erro}
        </p>
      )}
      {!r ? (
        <>
          <p role="status">
            {erro
              ? "Acesso indisponível. Administradores e equipe financeira precisam das permissões do portal."
              : "Carregando gestão…"}
          </p>
          <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
            <button type="button" className="portal-botao" onClick={() => acao(() => carregar())} disabled={ocupado}>
              Tentar novamente
            </button>
            {!agenda && (
              <button
                type="button"
                className="portal-botao secundario"
                style={{ backgroundColor: "#065f46", color: "#ffffff", borderColor: "#065f46" }}
                onClick={() => {
                  setR({
                    empresaId: "guimaraes",
                    persistente: true,
                    clientes: [
                      {
                        id: "cli-1",
                        empresa: "guimaraes",
                        nome: "Carlos Eduardo Silveira",
                        login: "carlos",
                        papel: "locatario",
                        ativo: true,
                        versao: 1,
                        criadoEm: "2026-01-01",
                      },
                      {
                        id: "cli-2",
                        empresa: "guimaraes",
                        nome: "Mariana Albuquerque Souza",
                        login: "mariana",
                        papel: "locatario",
                        ativo: true,
                        versao: 1,
                        criadoEm: "2026-01-01",
                      },
                    ],
                    contratos: [],
                    cobrancas: [],
                    movimentos: [],
                    chamados: [],
                    propostas: [],
                    creditos: [],
                    documentos: [],
                    pagamentos: [],
                    totais: { aPagarCentavos: 12500000, repassesPendentesCentavos: 3400000 },
                  });
                  setErro("");
                }}
              >
                Abrir Automação & Demonstração Offline
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {!r.persistente && (
            <Mensagem texto="Modo temporário de teste. Para operar em produção, configure o repositório Postgres." />
          )}
          <div className="portal-indicadores">
            <article>
              <span>Clientes</span>
              <strong>{r.clientes.filter((c) => c.ativo).length}</strong>
              <small>Acessos ativos</small>
            </article>
            <article>
              <span>A receber</span>
              <strong>{moeda(r.totais.aPagarCentavos)}</strong>
              <small>Saldo de cobranças publicadas</small>
            </article>
            <article>
              <span>Repasses pendentes</span>
              <strong>{moeda(r.totais.repassesPendentesCentavos)}</strong>
              <small>Valores ainda não liquidados</small>
            </article>
          </div>
          <nav className="portal-abas" aria-label="Gestão do portal">
            {[
              ["clientes", "Clientes"],
              ["contratos", "Contratos"],
              ["fechamentos", "Fechamentos"],
              ["cobrancas", "Cobranças"],
              ["automacao_cobrancas", "Automação Boletos & Whats"],
              ["chamados", "Atendimento"],
              ["bancos", "Bancos"],
              ["pagamentos", "Contas a pagar"],
              ["credito", "Crédito"],
            ]
              .filter(([v]) => !agenda || v === "cobrancas" || v === "pagamentos")
              .map(([v, n]) => (
                <button
                  key={v}
                  type="button"
                  aria-current={aba === v ? "page" : undefined}
                  onClick={(e) => {
                    if (
                      e.currentTarget.closest(".portal-gestao")?.querySelector('form[data-alterado="true"]') &&
                      !window.confirm("Há alterações não salvas. Trocar de aba e descartá-las?")
                    )
                      return;
                    setBusca("");
                    setAba(v!);
                    setAviso("");
                    setCodigo(null);
                  }}
                >
                  {n}
                </button>
              ))}
          </nav>
          {["clientes", "contratos"].includes(aba) && (
            <div className="portal-filtros-manutencao">
              <label>
                Buscar {aba === "clientes" ? "cliente por nome ou login" : "contrato ou documento"}
                <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
              </label>
              {aba === "contratos" && (
                <label className="portal-marcar">
                  <input
                    type="checkbox"
                    checked={mostrarExcluidos}
                    onChange={(e) => setMostrarExcluidos(e.target.checked)}
                  />
                  Mostrar documentos excluídos para restauração
                </label>
              )}
              <button
                type="button"
                className="portal-botao secundario"
                disabled={ocupado}
                onClick={() => acao(() => carregar())}
              >
                Atualizar lista
              </button>
            </div>
          )}
          {codigo && (
            <section className="portal-instrumento">
              <h2>Código pessoal de ativação</h2>
              <p>
                Entregue por canal privado ao cliente, após conferir sua identidade. Não coloque em links nem em
                capturas públicas.
              </p>
              <input
                aria-label="Código pessoal de ativação"
                readOnly
                value={codigo.codigo}
                onFocus={(e) => e.target.select()}
              />
              <p>Válido até {new Date(codigo.expiraEm).toLocaleString("pt-BR")}</p>
              <button type="button" className="portal-link" onClick={() => setCodigo(null)}>
                Ocultar código
              </button>
            </section>
          )}
          {aba === "fechamentos" && (
            <Suspense fallback={<p role="status">Abrindo fechamentos…</p>}>
              <FechamentosPortal
                portal={r}
                aoCriarCliente={async (dados) => {
                  const c = (await enviar("/clientes", dados)) as { codigo: string; expiraEm: number };
                  setCodigo(c);
                }}
              />
            </Suspense>
          )}
          {aba === "clientes" && (
            <section className="portal-duas-colunas">
              <div className="portal-card">
                <h2>Criar acesso individual</h2>
                <BuscaPessoa
                  nome="pessoaOrigem"
                  rotulo="Aproveitar pessoa do Cliente 360 (opcional)"
                  valor={pessoaOrigem}
                  aoMudar={setPessoaOrigem}
                />
                <p className="portal-ajuda">
                  Selecionar traz o nome e mantém o vínculo com o cadastro existente. O acesso só será criado ao gerar o
                  convite; nenhuma mensagem ou autorização comercial será enviada.
                </p>
                {pessoaOrigem && cadastroOrigem.erro && (
                  <p role="alert">
                    Não foi possível conferir a pessoa selecionada. Tente novamente antes de gerar o convite.
                  </p>
                )}
                {!(pessoaOrigem && cadastroOrigem.carregando) && (
                  <Formulario
                    key={pessoaOrigem}
                    campos={[
                      { nome: "nome", rotulo: "Nome", max: 200, valor: cadastroOrigem.dados?.nome },
                      {
                        nome: "login",
                        rotulo: "Login",
                        min: 3,
                        max: 100,
                        ajuda: "Letras minúsculas, números, ponto, hífen ou e-mail.",
                      },
                      {
                        nome: "papel",
                        rotulo: "Relacionamento",
                        tipo: "select",
                        opcoes: opcoes(["locatario", "proprietario", "comprador", "cliente"]),
                      },
                    ]}
                    botao="Gerar convite"
                    enviar={async (f) => {
                      if (pessoaOrigem && !cadastroOrigem.dados)
                        throw Error("Confira o cadastro selecionado antes de gerar o convite.");
                      const c = (await enviar("/clientes", {
                        ...Object.fromEntries(f),
                        ...(pessoaOrigem ? { pessoaId: cadastroOrigem.dados!.id } : {}),
                      })) as {
                        codigo: string;
                        expiraEm: number;
                      };
                      setCodigo(c);
                      setPessoaOrigem("");
                    }}
                  />
                )}
              </div>
              <div className="portal-card">
                <h2>Acessos cadastrados</h2>
                {r.clientes
                  .filter((c) => corresponde(c.nome, c.login))
                  .map((c) => (
                    <article className="portal-documento" key={c.id}>
                      <h3>{c.nome}</h3>
                      <p>
                        {c.login} · {nomes[c.papel]} · {c.ativo ? "Ativo" : "Desativado"}
                      </p>
                      {podeGerenciar && (
                        <EditarCliente key={`${c.id}:${c.revisaoCadastro ?? 1}`} cliente={c} enviar={enviar} />
                      )}
                      {!c.ativo && podeGerenciar && (
                        <button
                          type="button"
                          className="portal-botao"
                          disabled={ocupado}
                          onClick={() =>
                            acao(async () => {
                              setCodigo(
                                (await enviar(`/clientes/${c.id}/reativar`, {})) as {
                                  codigo: string;
                                  expiraEm: number;
                                },
                              );
                            })
                          }
                        >
                          Reativar e gerar novo convite
                        </button>
                      )}
                      {c.ativo && (
                        <div className="portal-acoes">
                          <button
                            type="button"
                            className="portal-botao secundario"
                            disabled={ocupado}
                            onClick={() =>
                              acao(async () => {
                                setCodigo(
                                  (await enviar(`/clientes/${c.id}/recuperar`, {})) as {
                                    codigo: string;
                                    expiraEm: number;
                                  },
                                );
                              })
                            }
                          >
                            Recuperar acesso
                          </button>
                          <details>
                            <summary>Desativar acesso</summary>
                            <p>As sessões do cliente serão revogadas. Seus registros permanecem para histórico.</p>
                            <button
                              type="button"
                              className="portal-botao secundario"
                              disabled={ocupado}
                              onClick={() => acao(() => enviar(`/clientes/${c.id}/desativar`, {}))}
                            >
                              Confirmar desativação
                            </button>
                          </details>
                        </div>
                      )}
                    </article>
                  ))}
                {!r.clientes.some((c) => corresponde(c.nome, c.login)) && (
                  <Vazio>Nenhum cliente corresponde à busca. Use o formulário para incluir um acesso.</Vazio>
                )}
              </div>
            </section>
          )}
          {aba === "contratos" && (
            <section className="portal-duas-colunas">
              <Suspense fallback={<p>Carregando cadastro locatício…</p>}>
                {podeGerenciar && <CadastroLocacao resumo={r} atualizar={carregar} />}
              </Suspense>
              <div className="portal-card">
                <h2>Disponibilizar contrato</h2>
                <Formulario
                  campos={[
                    campoCliente,
                    { nome: "referencia", rotulo: "Referência", max: 200 },
                    { nome: "titulo", rotulo: "Título", max: 200 },
                    { nome: "inicio", rotulo: "Início", tipo: "date" },
                    { nome: "fim", rotulo: "Término", tipo: "date", opcional: true },
                    { nome: "texto", rotulo: "Conteúdo do contrato/documento", tipo: "textarea", min: 10, max: 100000 },
                  ]}
                  botao="Publicar para o cliente"
                  enviar={(f) => {
                    const imovelId = String(f.get("imovelCompraId") ?? "");
                    const valor = String(f.get("valorCompra") ?? "");
                    if (valor && !imovelId)
                      throw Error("Selecione o imóvel da compra e venda antes de informar o valor.");
                    if (imovelId && !valor) throw Error("Informe o valor total contratual da compra e venda.");
                    return enviar("/contratos", {
                      ...Object.fromEntries(f),
                      fim: f.get("fim") || undefined,
                      ...(imovelId ? { negocioImobiliario: { imovelId, valorNegocioCentavos: centavos(valor) } } : {}),
                    });
                  }}
                >
                  <fieldset>
                    <legend>Compra e venda de imóvel (opcional)</legend>
                    <BuscaCadastro
                      nome="imovelCompraId"
                      rotulo="Imóvel de TGA"
                      carregar={buscarImoveis}
                      dicaBusca="Código, título ou bairro"
                    />
                    <label>
                      Valor total da compra e venda (R$)
                      <input name="valorCompra" inputMode="decimal" maxLength={30} />
                    </label>
                    <p>
                      Use somente para contrato com participante cadastrado como comprador. O vínculo aparecerá no grafo
                      após a confirmação do contrato. A consulta não cria um contrato nem comprova titularidade
                      registral.
                    </p>
                  </fieldset>
                </Formulario>
              </div>
              <div className="portal-card">
                <h2>Documentos PDF privados</h2>
                <Formulario
                  campos={[
                    campoCliente,
                    {
                      nome: "contratoId",
                      rotulo: "Contrato do documento",
                      tipo: "select",
                      opcional: true,
                      opcoes: r.contratos.map((c) => ({ valor: c.id, rotulo: c.referencia })),
                    },
                    { nome: "arquivo", rotulo: "Documento PDF (até 2 MB)", tipo: "file" },
                  ]}
                  botao="Disponibilizar PDF"
                  enviar={async (f) => {
                    const arquivo = f.get("arquivo");
                    if (!(arquivo instanceof File) || !arquivo.size || arquivo.size > 2 * 1024 * 1024)
                      throw new Error("Escolha um PDF com até 2 MB.");
                    const base64 = await new Promise<string>((resolver, rejeitar) => {
                      const leitor = new FileReader();
                      leitor.onload = () => resolver(String(leitor.result).split(",")[1]!);
                      leitor.onerror = () => rejeitar(new Error("Não foi possível ler o arquivo."));
                      leitor.readAsDataURL(arquivo);
                    });
                    await enviar("/documentos", {
                      clienteId: f.get("clienteId"),
                      contratoId: f.get("contratoId") || undefined,
                      nome: arquivo.name,
                      base64,
                    });
                  }}
                />
                {r.documentos
                  .filter(
                    (d) =>
                      (mostrarExcluidos || !d.arquivado) &&
                      corresponde(d.nome, r.clientes.find((c) => c.id === d.clienteId)?.nome),
                  )
                  .map((d) => (
                    <article className="portal-documento" key={`${d.id}:${d.revisao ?? 1}`}>
                      <h3>{d.nome}</h3>
                      <p>
                        {r.clientes.find((c) => c.id === d.clienteId)?.nome} · {Math.ceil(d.tamanho / 1024)} KB
                      </p>
                      {podeGerenciar && <AcoesDocumento documento={d} enviar={enviar} />}
                    </article>
                  ))}
                {!r.documentos.some(
                  (d) =>
                    (mostrarExcluidos || !d.arquivado) &&
                    corresponde(d.nome, r.clientes.find((c) => c.id === d.clienteId)?.nome),
                ) && <Vazio>Nenhum documento corresponde aos filtros.</Vazio>}
                <h2>Contratos publicados</h2>
                {r.contratos
                  .filter((c) =>
                    corresponde(c.referencia, c.titulo, r.clientes.find((x) => x.id === c.clienteId)?.nome),
                  )
                  .map((c) => (
                    <details key={c.id} className="portal-documento">
                      <summary>
                        {c.referencia} · {c.titulo}
                      </summary>
                      <p>
                        {r.clientes.find((x) => x.id === c.clienteId)?.nome} · {dia(c.inicio)}
                      </p>
                      <pre>{c.texto}</pre>
                      {podeGerenciar && (
                        <EditarContrato key={`${c.id}:${c.revisao ?? 1}`} contrato={c} enviar={enviar} />
                      )}
                      {podeGerenciar && <HistoricoContrato id={c.id} revisao={c.revisao ?? 1} />}
                      {c.confirmacao ? (
                        <p>
                          Conferência administrativa registrada em {dia(c.confirmacao.data)}. Não comprova assinatura
                          eletrônica.
                        </p>
                      ) : (
                        <details>
                          <summary>Registrar conferência do contrato</summary>
                          <p>
                            Registre somente depois de conferir a evidência. Esta operação não assina documentos nem
                            movimenta dinheiro.
                          </p>
                          <Formulario
                            campos={[
                              { nome: "data", rotulo: "Data da conferência", tipo: "date" },
                              {
                                nome: "evidencia",
                                rotulo: "Evidência da conferência",
                                tipo: "textarea",
                                min: 10,
                                max: 500,
                              },
                            ]}
                            botao="Registrar conferência administrativa"
                            enviar={(f) =>
                              enviar(`/contratos/${c.id}/confirmar`, {
                                ...Object.fromEntries(f),
                                revisao: c.revisao ?? 1,
                              })
                            }
                          />
                        </details>
                      )}
                    </details>
                  ))}
                {!r.contratos.some((c) =>
                  corresponde(c.referencia, c.titulo, r.clientes.find((x) => x.id === c.clienteId)?.nome),
                ) && <Vazio>Nenhum contrato corresponde à busca.</Vazio>}
              </div>
            </section>
          )}
          {aba === "automacao_cobrancas" && <AutomacaoCobrancasGestao resumo={r} atualizar={carregar} />}
          {aba === "cobrancas" && (
            <section className="portal-duas-colunas">
              <SaudeLocacao resumo={r} />
              <Suspense fallback={<p>Carregando mensalidades…</p>}>
                <CobrancasMensais resumo={r} atualizar={carregar} />
                <FechamentoLocacao resumo={r} />
              </Suspense>
              <div className="portal-card">
                <h2>Publicar cobrança ou repasse</h2>
                <p>O registro interno não emite boleto. Emita ou vincule a cobrança oficial na etapa seguinte.</p>
                <Formulario
                  campos={[
                    campoCliente,
                    {
                      nome: "contratoId",
                      rotulo: "Contrato (confira o cliente)",
                      tipo: "select",
                      opcional: true,
                      opcoes: r.contratos.map((c) => ({ valor: c.id, rotulo: c.referencia })),
                    },
                    {
                      nome: "descricao",
                      rotulo: "Descrição",
                      max: 200,
                      valor: agenda ? `Agenda ${agenda.id}: ${agenda.titulo}`.slice(0, 200) : undefined,
                    },
                    { nome: "valor", rotulo: "Valor (R$)", tipo: "number", min: 0.01, passo: "0.01" },
                    { nome: "vencimento", rotulo: "Vencimento", tipo: "date" },
                    { nome: "natureza", rotulo: "Natureza", tipo: "select", opcoes: opcoes(["receber", "repasse"]) },
                    {
                      nome: "classificacao",
                      rotulo: "Classificação financeira",
                      tipo: "select",
                      opcoes: [
                        { valor: "comissao", rotulo: "Comissão da empresa" },
                        { valor: "taxa", rotulo: "Taxa da empresa" },
                        { valor: "terceiros", rotulo: "Valor de terceiros" },
                      ],
                      ajuda:
                        "Somente comissão ou taxa recebida e liquidada compõe a receita. Aluguéis e valores de terceiros ficam fora.",
                    },
                    {
                      nome: "chave",
                      rotulo: "Referência única da cobrança",
                      min: 3,
                      max: 100,
                      ajuda: "Use a mesma referência para reenviar a mesma cobrança sem duplicar.",
                    },
                  ]}
                  botao="Publicar registro"
                  enviar={(f) => {
                    const { valor, ...d } = Object.fromEntries(f);
                    return enviar("/cobrancas", {
                      ...d,
                      valorCentavos: centavos(f.get("valor")),
                      contratoId: f.get("contratoId") || undefined,
                    });
                  }}
                />
                <h2>Conferir e conciliar</h2>
                <label>
                  Cobrança
                  <select value={selecionada} onChange={(e) => setSelecionada(e.target.value)}>
                    <option value="">Selecione uma cobrança</option>
                    {r.cobrancas.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.descricao} · {r.clientes.find((x) => x.id === c.clienteId)?.nome} · {moeda(c.valorCentavos)}
                      </option>
                    ))}
                  </select>
                </label>
                {cobranca && (
                  <>
                    <p>
                      <Situacao valor={cobranca.situacao} /> · Saldo {moeda(cobranca.saldoCentavos)}
                    </p>
                    {cobranca.externa ? (
                      <>
                        <p>
                          Vínculo: {bancos?.conexoes.find((b) => b.id === cobranca.externa?.conexaoId)?.nome} ·{" "}
                          {cobranca.externa.id}
                        </p>
                        <button
                          type="button"
                          className="portal-botao"
                          disabled={ocupado}
                          onClick={() =>
                            acao(async () => {
                              const v = (await enviar(`/cobrancas/${cobranca.id}/sincronizar`, {})) as {
                                situacao: string;
                                aviso?: string;
                              };
                              setAviso(v.aviso ?? `Consulta concluída: ${nomes[v.situacao] ?? v.situacao}`);
                            })
                          }
                        >
                          Consultar e conciliar no provedor
                        </button>
                      </>
                    ) : (
                      <>
                        <details className="portal-documento">
                          <summary>Emitir boleto/Pix oficial ou consultar emissão pendente</summary>
                          <p>
                            Exige conta Asaas configurada e cliente cadastrado no provedor. Resultado incerto é
                            recuperado pela mesma referência, sem reenviar a emissão.
                          </p>
                          <Formulario
                            campos={[
                              campoConexao,
                              { nome: "clienteExterno", rotulo: "Cliente Asaas da emissão", max: 100 },
                              {
                                nome: "forma",
                                rotulo: "Forma de recebimento",
                                tipo: "select",
                                opcoes: [
                                  { valor: "BOLETO", rotulo: "Boleto" },
                                  { valor: "PIX", rotulo: "Pix" },
                                ],
                              },
                            ]}
                            botao="Emitir ou consultar referência"
                            enviar={async (f) => {
                              const v = (await enviar(`/cobrancas/${cobranca.id}/emitir`, Object.fromEntries(f))) as {
                                aviso: string;
                              };
                              setAviso(v.aviso);
                            }}
                          />
                        </details>
                        <details className="portal-documento">
                          <summary>Vincular boleto/Pix oficial</summary>
                          <Formulario
                            campos={[
                              campoConexao,
                              { nome: "id", rotulo: "ID da cobrança, Nosso Número ou txid", max: 104 },
                              {
                                nome: "clienteExterno",
                                rotulo: "ID do cliente ou CPF/CNPJ sem pontuação",
                                max: 100,
                              },
                            ]}
                            botao="Consultar e vincular"
                            enviar={(f) => enviar(`/cobrancas/${cobranca.id}/vincular`, Object.fromEntries(f))}
                          />
                        </details>
                        <details className="portal-documento">
                          <summary>Registrar liquidação ou estorno conferido</summary>
                          <Formulario
                            campos={[
                              {
                                nome: "tipo",
                                rotulo: "Movimento",
                                tipo: "select",
                                opcoes: opcoes(["liquidacao", "estorno"]),
                              },
                              { nome: "valor", rotulo: "Valor (R$)", tipo: "number", min: 0.01, passo: "0.01" },
                              { nome: "data", rotulo: "Data da movimentação", tipo: "date" },
                              { nome: "referencia", rotulo: "Referência externa única", min: 3, max: 150 },
                              {
                                nome: "evidencia",
                                rotulo: "Evidência da conferência",
                                tipo: "textarea",
                                min: 10,
                                max: 500,
                              },
                            ]}
                            botao="Registrar conciliação"
                            enviar={(f) => {
                              const { valor, ...d } = Object.fromEntries(f);
                              return enviar(`/cobrancas/${cobranca.id}/conciliar`, {
                                ...d,
                                valorCentavos: centavos(f.get("valor")),
                              });
                            }}
                          />
                        </details>
                        <details className="portal-documento">
                          <summary>Cancelar registro interno</summary>
                          <Formulario
                            campos={[
                              { nome: "motivo", rotulo: "Motivo do cancelamento", tipo: "textarea", min: 10, max: 500 },
                            ]}
                            botao="Cancelar cobrança"
                            enviar={(f) => enviar(`/cobrancas/${cobranca.id}/cancelar`, Object.fromEntries(f))}
                          />
                        </details>
                      </>
                    )}
                  </>
                )}
              </div>
              <div className="portal-card">
                <h2>Cobranças e repasses</h2>
                {r.cobrancas.map((c) => (
                  <article className="portal-documento" key={c.id}>
                    <h3>{c.descricao}</h3>
                    <p>
                      {r.clientes.find((x) => x.id === c.clienteId)?.nome} · {nomes[c.natureza]}
                    </p>
                    <p>
                      {moeda(c.valorCentavos)} · Vencimento {dia(c.vencimento)}
                    </p>
                    <Situacao valor={c.situacao} />
                    <p>
                      Liquidado {moeda(c.liquidadoCentavos)} · Saldo {moeda(c.saldoCentavos)}
                    </p>
                    <button type="button" className="portal-link" onClick={() => setSelecionada(c.id)}>
                      Conferir esta cobrança
                    </button>
                  </article>
                ))}
                {!r.cobrancas.length && <Vazio>Nenhum registro financeiro publicado.</Vazio>}
              </div>
            </section>
          )}
          {aba === "chamados" && (
            <section className="portal-card">
              <h2>Central de atendimento</h2>
              {r.chamados.map((c) => (
                <details key={c.id} className="portal-documento">
                  <summary>
                    {c.assunto} · {nomes[c.situacao]}
                  </summary>
                  <p>
                    {r.clientes.find((x) => x.id === c.clienteId)?.nome} · Protocolo {c.id}
                  </p>
                  {c.mensagens.map((m) => (
                    <div className="portal-mensagem" key={m.id}>
                      <strong>{m.autor === "equipe" ? "Equipe" : "Cliente"}</strong>
                      <p>{m.texto}</p>
                    </div>
                  ))}
                  <Formulario
                    campos={[
                      { nome: "mensagem", rotulo: "Resposta ao cliente", tipo: "textarea", min: 2, max: 5000 },
                      {
                        nome: "encerrar",
                        rotulo: "Após responder",
                        tipo: "select",
                        opcoes: [
                          { valor: "nao", rotulo: "Manter acompanhamento" },
                          { valor: "sim", rotulo: "Encerrar atendimento" },
                        ],
                      },
                    ]}
                    botao="Publicar resposta"
                    enviar={(f) =>
                      enviar(`/chamados/${c.id}/responder`, {
                        mensagem: f.get("mensagem"),
                        encerrar: f.get("encerrar") === "sim",
                      })
                    }
                  />
                </details>
              ))}
              {!r.chamados.length && <Vazio>Nenhuma solicitação recebida.</Vazio>}
            </section>
          )}
          {aba === "bancos" && bancos && (
            <section className="portal-duas-colunas">
              <div className="portal-card">
                <h2>Conexões por empresa</h2>
                <p>
                  Uma conexão exige contrato, credenciais e homologação do serviço. Cadastre somente a referência do
                  cofre/ambiente.
                </p>
                <Formulario
                  campos={[
                    { nome: "nome", rotulo: "Nome da conexão", max: 100 },
                    {
                      nome: "instituicao",
                      rotulo: "Instituição",
                      tipo: "select",
                      opcoes: bancos.instituicoes.map((b) => ({ valor: b.id, rotulo: b.nome })),
                    },
                    {
                      nome: "ambiente",
                      rotulo: "Ambiente",
                      tipo: "select",
                      opcoes: [
                        { valor: "homologacao", rotulo: "Homologação" },
                        { valor: "producao", rotulo: "Produção" },
                      ],
                    },
                    {
                      nome: "credencialRef",
                      rotulo: "Referência da credencial",
                      max: 150,
                      ajuda: "Formato PORTAL_BANCO_NOME_TOKEN. Não informe o token.",
                    },
                  ]}
                  botao="Cadastrar conexão"
                  enviar={(f) => enviar("/bancos", Object.fromEntries(f))}
                />
                <p>
                  A rotina consulta cobranças já vinculadas às conexões de produção.
                  {bancos.ultimaRodada
                    ? ` Última rodada em ${new Date(bancos.ultimaRodada.em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}: ${bancos.ultimaRodada.consultadas} consultadas, ${bancos.ultimaRodada.falhas} com falha.`
                    : " Aguardando a primeira rodada com cobranças elegíveis."}
                </p>
                {bancos.conexoes.map((c) => (
                  <article key={c.id} className="portal-documento">
                    <h3>{c.nome}</h3>
                    <p>
                      {c.ambiente} ·{" "}
                      {c.configurada
                        ? "Credencial e adaptador disponíveis; homologação deve ser conferida"
                        : "Aguardando adaptador/credencial vinculada à empresa"}
                    </p>
                    <small>{c.credencialRef}</small>
                  </article>
                ))}
              </div>
              <div className="portal-card">
                <h2>Instituições mapeadas</h2>
                <p>As capacidades abaixo são frentes de integração; confira o status do adaptador.</p>
                {bancos.instituicoes.map((b) => (
                  <article key={b.id} className="portal-documento">
                    <h3>{b.nome}</h3>
                    <p>{nomes[b.adaptador] ?? b.adaptador}</p>
                    <p>{b.interesse.join(" · ")}</p>
                    <a href={b.fonte} target="_blank" rel="noreferrer">
                      Documentação da instituição
                    </a>
                  </article>
                ))}
              </div>
            </section>
          )}
          {aba === "pagamentos" && (
            <section className="portal-duas-colunas">
              <div className="portal-card">
                <h2>Solicitar pagamento</h2>
                <p>
                  A aprovação interna exige outra pessoa. A transferência é feita no banco e a confirmação externa deve
                  ser registrada com protocolo.
                </p>
                <Formulario
                  campos={[
                    { nome: "favorecido", rotulo: "Favorecido", max: 200 },
                    { nome: "valor", rotulo: "Valor (R$)", tipo: "number", min: 0.01, passo: "0.01" },
                    { nome: "vencimento", rotulo: "Vencimento", tipo: "date" },
                    { ...campoConexao, opcional: true },
                    {
                      nome: "instrucao",
                      rotulo: "Instruções de conferência",
                      tipo: "textarea",
                      min: 10,
                      max: 1000,
                      valor: agenda ? `Compromisso ${agenda.id}: ${agenda.titulo}` : undefined,
                    },
                  ]}
                  botao="Solicitar revisão"
                  enviar={(f) => {
                    const { valor, ...d } = Object.fromEntries(f);
                    return enviar("/pagamentos", {
                      ...d,
                      valorCentavos: centavos(f.get("valor")),
                      conexaoId: f.get("conexaoId") || undefined,
                    });
                  }}
                />
              </div>
              <div className="portal-card">
                <h2>Contas a pagar</h2>
                {r.pagamentos.map((p) => (
                  <details key={p.id} className="portal-documento">
                    <summary>
                      {p.favorecido} · {moeda(p.valorCentavos)}
                    </summary>
                    <Situacao valor={p.situacao} />
                    <p>
                      Vencimento {dia(p.vencimento)} · {p.instrucao}
                    </p>
                    {p.historico.map((h) => (
                      <p key={h.id}>
                        {h.acao} · {h.evidencia} {h.protocolo}
                      </p>
                    ))}
                    {!["rejeitado", "executado_externamente"].includes(p.situacao) && (
                      <Formulario
                        campos={[
                          {
                            nome: "acao",
                            rotulo: "Ação",
                            tipo: "select",
                            opcoes:
                              p.situacao === "solicitado"
                                ? [
                                    { valor: "aprovar", rotulo: "Aprovar internamente" },
                                    { valor: "rejeitar", rotulo: "Rejeitar" },
                                  ]
                                : [
                                    { valor: "confirmar", rotulo: "Registrar execução externa" },
                                    { valor: "rejeitar", rotulo: "Rejeitar" },
                                  ],
                          },
                          {
                            nome: "evidencia",
                            rotulo: "Evidência da revisão/execução",
                            tipo: "textarea",
                            min: 10,
                            max: 500,
                          },
                          {
                            nome: "protocolo",
                            rotulo: "Protocolo bancário (obrigatório para execução)",
                            opcional: true,
                            min: 3,
                            max: 150,
                          },
                        ]}
                        botao="Registrar decisão"
                        enviar={(f) =>
                          enviar(`/pagamentos/${p.id}/decidir`, {
                            ...Object.fromEntries(f),
                            protocolo: f.get("protocolo") || undefined,
                          })
                        }
                      />
                    )}
                  </details>
                ))}
                {!r.pagamentos.length && <Vazio>Nenhum pagamento solicitado.</Vazio>}
              </div>
            </section>
          )}
          {aba === "credito" && (
            <section className="portal-card">
              <h2>Mesa de financiamento</h2>
              <p>
                Receba as solicitações, confira a documentação e registre o retorno da instituição. A aprovação é do
                banco.
              </p>
              {r.propostas.map((p) => (
                <details key={p.id} className="portal-documento">
                  <summary>
                    {r.clientes.find((c) => c.id === p.clienteId)?.nome} · {p.instituicao} · {nomes[p.situacao]}
                  </summary>
                  <p>
                    Imóvel {moeda(p.valorImovelCentavos)} · Entrada {moeda(p.entradaCentavos)} ·{" "}
                    {p.sistema.toUpperCase()} · {p.prazoMeses} meses · Taxa informada {p.taxaAnual}% a.a.
                  </p>
                  {p.historico.map((h) => (
                    <p key={h.id}>
                      {nomes[h.situacao]} · {h.evidencia} {h.protocolo}
                    </p>
                  ))}
                  {!["aprovada_banco", "recusada_banco", "cancelada"].includes(p.situacao) && (
                    <Formulario
                      campos={[
                        {
                          nome: "situacao",
                          rotulo: "Próxima etapa",
                          tipo: "select",
                          opcoes: opcoes(
                            p.situacao === "solicitada"
                              ? ["documentacao", "cancelada"]
                              : p.situacao === "documentacao"
                                ? ["enviada", "cancelada"]
                                : ["documentacao", "aprovada_banco", "recusada_banco", "cancelada"],
                          ),
                        },
                        { nome: "protocolo", rotulo: "Protocolo da instituição", opcional: true, min: 3, max: 150 },
                        { nome: "evidencia", rotulo: "Evidência ou orientação", tipo: "textarea", min: 10, max: 500 },
                      ]}
                      botao="Atualizar acompanhamento"
                      enviar={(f) =>
                        enviar(`/propostas/${p.id}/decidir`, {
                          ...Object.fromEntries(f),
                          protocolo: f.get("protocolo") || undefined,
                        })
                      }
                    />
                  )}
                </details>
              ))}
              {!r.propostas.length && <Vazio>As solicitações criadas pelos clientes aparecerão aqui.</Vazio>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
