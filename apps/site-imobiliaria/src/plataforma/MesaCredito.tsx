import type { DossieCredito, ResumoPortal } from "@plataforma/api/catalogo";
import { useCallback, useEffect, useRef, useState } from "react";
import { centavos, dia, moeda, requisicao } from "../portal/api";
import { type Campo, Formulario, Mensagem } from "../portal/comum";
import FilaCreditoUnificada from "./FilaCreditoUnificada";
import "../portal/portal.css";
import "./credito.css";
import { AnexosCreditoEquipe } from "./AnexosCreditoEquipe";
import { ComparacaoBancariaCredito } from "./ComparacaoBancariaCredito";
import { ConexoesCredito } from "./ConexoesCredito";
import DiagnosticoCredito from "./DiagnosticoCredito";
import EmprestimosCredito from "./EmprestimosCredito";
import InteligenciaCredito from "./InteligenciaCredito";
import MercadoCreditoPublico from "./MercadoCreditoPublico";
import { amortizacoes, indexadores, QuadroPropostasCredito } from "./QuadroPropostasCredito";

const rotulos: Record<string, string> = {
  documentacao: "Documentação",
  revisao: "Revisão independente",
  aprovada_internamente: "Aprovada internamente",
  recusada_internamente: "Recusada internamente",
  cancelada: "Cancelada",
  imobiliario: "Financiamento imobiliário",
  home_equity: "Crédito com garantia de imóvel",
  construcao: "Construção e repasse",
  credito_proprio: "Crédito próprio",
  emprestimo_pessoal: "Empréstimo pessoal",
  capital_giro: "Capital de giro",
  consignado: "Empréstimo consignado",
  identificacao: "Identificação",
  renda: "Comprovação de renda",
  imovel: "Documentação do bem",
  autorizacao: "Autorização para encaminhamento",
  pendente: "Pendente",
  conferido: "Conferido",
  dispensado: "Dispensado",
  enviada: "Envio externo registrado",
  aprovada: "Aprovação externa registrada",
  recusada: "Recusa externa registrada",
  contratada: "Contratação externa registrada",
  liberada: "Liberação externa registrada",
  criar: "Cadastro",
  parecer: "Parecer",
  revisar: "Revisão",
  documento: "Documento",
  instituicao: "Instituição",
  anotar: "Anotação",
  editar: "Atualização cadastral",
  cancelar: "Cancelamento",
};
const opcoes = (itens: string[]) => itens.map((valor) => ({ valor, rotulo: rotulos[valor] ?? valor }));
const justificativa: Campo = {
  nome: "evidencia",
  rotulo: "Justificativa e evidência",
  tipo: "textarea",
  min: 10,
  max: 2000,
  ajuda: "Descreva a conferência e a referência da evidência. Não inclua senhas ou dados de saúde.",
};
const numero = (nome: string, rotulo: string, valor?: string): Campo => ({
  nome,
  rotulo,
  tipo: "number",
  min: 0,
  passo: "0.01",
  valor,
});
export default function MesaCredito() {
  const novoDossie = useRef<HTMLDetailsElement>(null);
  const [dossies, setDossies] = useState<DossieCredito[]>([]),
    [resumo, setResumo] = useState<ResumoPortal | null>(null),
    [selecionado, setSelecionado] = useState(""),
    [busca, setBusca] = useState(""),
    [filtro, setFiltro] = useState(""),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [carregando, setCarregando] = useState(true);
  const carregar = useCallback(async (signal?: AbortSignal) => {
    const [d, r] = await Promise.all([
      requisicao<DossieCredito[]>("/credito", undefined, true, signal),
      requisicao<ResumoPortal>("/resumo", undefined, true, signal),
    ]);
    if (!signal?.aborted) {
      setDossies(d);
      setResumo(r);
      setCarregando(false);
      setErro("");
    }
  }, []);
  useEffect(() => {
    const c = new AbortController();
    carregar(c.signal).catch((e) => {
      if (!c.signal.aborted) {
        setErro(e.message);
        setCarregando(false);
      }
    });
    return () => c.abort();
  }, [carregar]);
  const d = dossies.find((x) => x.id === selecionado);
  const clientes = new Map(resumo?.clientes.map((c) => [c.id, c.nome]) ?? []);
  const visiveis = dossies
    .filter(
      (x) =>
        (!filtro || x.situacao === filtro) &&
        `${x.referencia} ${clientes.get(x.clienteId) ?? ""} ${x.responsavel}`
          .toLocaleLowerCase("pt-BR")
          .includes(busca.toLocaleLowerCase("pt-BR")),
    )
    .sort((a, b) => a.prazo.localeCompare(b.prazo));
  async function comandar(dados: Record<string, unknown>) {
    if (!d) return;
    try {
      await requisicao(`/credito/${d.id}`, { ...dados, versao: d.versao }, true);
      await carregar();
      setAviso("Dossiê atualizado com histórico.");
    } catch (e) {
      if ((e as { status?: number }).status === 409) await carregar();
      throw e;
    }
  }
  const vencidos = dossies.filter(
    (x) =>
      !["cancelada", "recusada_internamente"].includes(x.situacao) &&
      !x.instituicoes.some((i) => i.situacao === "liberada") &&
      x.prazo < new Date().toISOString().slice(0, 10),
  );
  return (
    <div className="portal-gestao mesa-credito">
      <header className="portal-boas-vindas">
        <div>
          <span className="portal-sobrancelha">Operação financeira · propostas e dossiês</span>
          <h1>Mesa de crédito</h1>
          <p>Do cadastro ao registro da liberação: documentos, análise, revisão e acompanhamento por instituição.</p>
        </div>
        <div className="credito-topo-acoes">
          <button
            type="button"
            className="portal-botao"
            disabled={!resumo || carregando}
            onClick={() => {
              const alvo = novoDossie.current;
              if (!alvo) return;
              alvo.open = true;
              alvo.scrollIntoView({
                block: "start",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
              });
            }}
          >
            Cadastrar operação
          </button>
          <a className="portal-botao secundario" href="/plataforma/portal-clientes">
            Clientes e documentos
          </a>
        </div>
      </header>
      {import.meta.env.DEV && ["localhost", "127.0.0.1"].includes(window.location.hostname) && (
        <p className="portal-aviso" role="note">
          Ambiente local de validação · dados fictícios · sem propostas ou operações bancárias reais.
        </p>
      )}
      <FilaCreditoUnificada selecionar={setSelecionado} versao={dossies.map((d) => `${d.id}:${d.versao}`).join("|")} />
      <Mensagem texto={aviso} />
      {erro && (
        <p role="alert" className="portal-erro">
          {erro}
        </p>
      )}
      {carregando ? (
        <p role="status">Carregando mesa de crédito…</p>
      ) : !resumo ? (
        <button type="button" onClick={() => carregar().catch((e) => setErro(e.message))}>
          Tentar novamente
        </button>
      ) : (
        <>
          <div className="portal-indicadores">
            {[
              ["Dossiês", dossies.length],
              ["Aguardando revisão", dossies.filter((x) => x.situacao === "revisao").length],
              ["Prazo vencido", vencidos.length],
              [
                "Valor solicitado",
                moeda(
                  dossies
                    .filter((x) => !["cancelada", "recusada_internamente"].includes(x.situacao))
                    .reduce((v, x) => v + x.valorBemCentavos - x.entradaCentavos, 0),
                ),
              ],
            ].map(([nome, valor]) => (
              <article key={nome}>
                <span>{nome}</span>
                <strong>{valor}</strong>
              </article>
            ))}
          </div>
          <details ref={novoDossie} className="portal-cartao credito-novo-dossie">
            <summary>Novo dossiê</summary>
            <p className="portal-ajuda">
              Busque pelo nome entre os clientes ativos do Portal. Se a pessoa estiver apenas no Cliente 360, vincule o
              cadastro em “Clientes e documentos” antes de criar o dossiê. Selecionar um cadastro não autoriza análise
              de crédito nem preenche renda automaticamente.
            </p>
            <Formulario
              botao="Criar dossiê"
              campos={[
                {
                  nome: "clienteId",
                  rotulo: "Cliente",
                  tipo: "select",
                  opcoes: resumo.clientes.filter((c) => c.ativo).map((c) => ({ valor: c.id, rotulo: c.nome })),
                },
                {
                  nome: "propostaOrigemId",
                  rotulo: "Solicitação do portal (opcional)",
                  tipo: "select",
                  opcional: true,
                  opcoes: resumo.propostas
                    .filter((p) => !dossies.some((d) => d.propostaOrigemId === p.id))
                    .map((p) => ({
                      valor: p.id,
                      rotulo: `${clientes.get(p.clienteId) ?? "Cliente"} · ${p.instituicao}`,
                    })),
                },
                {
                  nome: "produto",
                  rotulo: "Produto",
                  tipo: "select",
                  opcoes: opcoes([
                    "imobiliario",
                    "home_equity",
                    "construcao",
                    "credito_proprio",
                    "emprestimo_pessoal",
                    "capital_giro",
                    "consignado",
                  ]),
                },
                { nome: "referencia", rotulo: "Referência do imóvel ou operação", max: 200 },
                { nome: "responsavel", rotulo: "Responsável pela operação", max: 200 },
                { nome: "prazo", rotulo: "Prazo de acompanhamento", tipo: "date" },
                numero("valorBem", "Valor do bem ou crédito solicitado (R$)"),
                numero("entrada", "Entrada (R$)"),
                numero("renda", "Renda mensal comprovada (R$)"),
                numero("compromissos", "Compromissos mensais existentes (R$)"),
                {
                  nome: "limiteComprometimento",
                  rotulo: "Limite interno de comprometimento (%)",
                  tipo: "number",
                  min: 1,
                  max: 100,
                  valor: "30",
                  ajuda: "Premissa interna para análise. Não substitui a política de cada instituição.",
                },
              ]}
              enviar={async (f) => {
                const novo = await requisicao<DossieCredito>(
                  "/credito",
                  {
                    clienteId: f.get("clienteId"),
                    propostaOrigemId: f.get("propostaOrigemId") || undefined,
                    produto: f.get("produto"),
                    referencia: f.get("referencia"),
                    responsavel: f.get("responsavel"),
                    prazo: f.get("prazo"),
                    valorBemCentavos: centavos(f.get("valorBem")),
                    entradaCentavos: centavos(f.get("entrada")),
                    rendaCentavos: centavos(f.get("renda")),
                    compromissosCentavos: centavos(f.get("compromissos")),
                    limiteComprometimento: Number(f.get("limiteComprometimento")),
                  },
                  true,
                );
                await carregar();
                setSelecionado(novo.id);
                setAviso("Dossiê criado. Confira a documentação antes de emitir parecer.");
              }}
            />
          </details>
          <section aria-label="Fila de crédito">
            <h2>Fila de operações</h2>
            <div className="credito-filtros">
              <label>
                Buscar cliente, referência ou responsável
                <input value={busca} onChange={(e) => setBusca(e.target.value)} />
              </label>
              <label>
                Etapa
                <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                  <option value="">Todas</option>
                  {opcoes([
                    "documentacao",
                    "revisao",
                    "aprovada_internamente",
                    "recusada_internamente",
                    "cancelada",
                  ]).map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.rotulo}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="credito-fila">
              {visiveis.length === 0 ? (
                <p>Nenhum dossiê nesta seleção.</p>
              ) : (
                visiveis.map((x) => (
                  <button
                    type="button"
                    className={`credito-operacao ${d?.id === x.id ? "selecionada" : ""}`}
                    key={x.id}
                    onClick={() => setSelecionado(x.id)}
                    aria-pressed={d?.id === x.id}
                  >
                    <strong>{clientes.get(x.clienteId) ?? "Cliente"}</strong>
                    <span>{x.referencia}</span>
                    <span>{rotulos[x.situacao]}</span>
                    <span>
                      {moeda(x.valorBemCentavos - x.entradaCentavos)} · Prazo {dia(x.prazo)}
                    </span>
                    <small>{x.responsavel}</small>
                  </button>
                ))
              )}
            </div>
          </section>
          {d && (
            <section className="credito-dossie" aria-label="Dossiê selecionado" key={d.id}>
              <h2>{d.referencia}</h2>
              <p>
                {clientes.get(d.clienteId)} · {rotulos[d.produto]} · {rotulos[d.situacao]} · Versão {d.versao}
              </p>
              <div className="portal-indicadores">
                <article>
                  <span>Valor solicitado</span>
                  <strong>{moeda(d.valorBemCentavos - d.entradaCentavos)}</strong>
                </article>
                <article>
                  <span>Renda mensal</span>
                  <strong>{moeda(d.rendaCentavos)}</strong>
                </article>
                <article>
                  <span>Compromissos existentes</span>
                  <strong>{moeda(d.compromissosCentavos)}</strong>
                </article>
              </div>
              {d.situacao === "documentacao" && <EditarDossie d={d} enviar={comandar} />}
              <DiagnosticoCredito key={`diagnostico-${d.id}-${d.versao}`} dossie={d} />
              {["emprestimo_pessoal", "capital_giro", "consignado"].includes(d.produto) ? (
                <EmprestimosCredito key={`emprestimo-${d.id}-${d.versao}`} dossie={d} />
              ) : (
                <InteligenciaCredito key={`analise-${d.id}-${d.versao}`} dossie={d} />
              )}
              {!["emprestimo_pessoal", "capital_giro", "consignado"].includes(d.produto) && <SimulacaoCredito d={d} />}
              <ComparacaoBancariaCredito key={`instituicoes-${d.id}-${d.versao}`} dossie={d} />
              <AnexosCreditoEquipe key={d.id} dossie={d.id} />
              <h3>Documentação e conferência</h3>
              <p>
                Os documentos privados são publicados em Clientes e documentos. A dispensa exige justificativa; a
                conferência pode registrar evidência de documento mantido no sistema autorizado da instituição.
              </p>
              {d.documentos.map((item) => (
                <details className="portal-cartao" key={item.tipo}>
                  <summary>
                    {rotulos[item.tipo]} · {rotulos[item.situacao]}
                  </summary>
                  {item.evidencia && <p>{item.evidencia}</p>}
                  {d.situacao === "documentacao" && (
                    <Formulario
                      key={`${d.versao}-${item.tipo}`}
                      botao={`Atualizar ${rotulos[item.tipo]}`}
                      campos={[
                        {
                          nome: "situacao",
                          rotulo: "Conferência",
                          tipo: "select",
                          opcoes: opcoes(["pendente", "conferido", "dispensado"]),
                          valor: item.situacao,
                        },
                        {
                          nome: "documentoId",
                          rotulo: "Documento privado do cliente",
                          tipo: "select",
                          opcional: true,
                          opcoes: resumo.documentos
                            .filter((doc) => doc.clienteId === d.clienteId)
                            .map((doc) => ({ valor: doc.id, rotulo: doc.nome })),
                        },
                        justificativa,
                      ]}
                      enviar={(f) =>
                        comandar({
                          acao: "documento",
                          item: item.tipo,
                          situacao: f.get("situacao"),
                          documentoId: f.get("documentoId") || undefined,
                          evidencia: f.get("evidencia"),
                        })
                      }
                    />
                  )}
                </details>
              ))}
              {d.parecer && (
                <article className="portal-cartao">
                  <h3>Parecer do analista</h3>
                  <p>{d.parecer.evidencia}</p>
                  <small>Responsável: {d.parecer.ator}</small>
                </article>
              )}
              {d.situacao === "documentacao" && (
                <Formulario
                  botao="Encaminhar parecer para revisão"
                  campos={[justificativa]}
                  enviar={(f) => comandar({ acao: "parecer", evidencia: f.get("evidencia") })}
                />
              )}
              {["revisao", "aprovada_internamente"].includes(d.situacao) && (
                <details className="portal-cartao">
                  <summary>Revisão independente</summary>
                  <p>
                    Uma pessoa diferente do criador e do analista deve registrar a decisão. Aprovação interna autoriza o
                    encaminhamento; a instituição decide a concessão.
                  </p>
                  <Formulario
                    botao="Registrar revisão"
                    campos={[
                      {
                        nome: "resultado",
                        rotulo: "Decisão interna",
                        tipo: "select",
                        opcoes: opcoes(
                          d.situacao === "revisao" ? ["aprovar", "devolver", "recusar"] : ["devolver"],
                        ).map((o) => ({
                          ...o,
                          rotulo: (
                            {
                              aprovar: "Aprovar encaminhamento",
                              devolver: "Devolver para documentação",
                              recusar: "Recusar internamente",
                            } as Record<string, string>
                          )[o.valor]!,
                        })),
                      },
                      justificativa,
                    ]}
                    enviar={(f) =>
                      comandar({ acao: "revisar", resultado: f.get("resultado"), evidencia: f.get("evidencia") })
                    }
                  />
                </details>
              )}
              <h3>Instituições e condições</h3>
              <p>Registros manuais de operações externas. O sistema não envia propostas nem libera recursos por API.</p>
              <QuadroPropostasCredito dossie={d} rotulos={rotulos} />
              {d.instituicoes.length === 0 ? (
                <p>Nenhuma instituição com envio registrado.</p>
              ) : (
                d.instituicoes.map((i) => (
                  <article className="portal-cartao" key={i.instituicao}>
                    <h4>
                      {i.instituicao} · {rotulos[i.situacao]}
                    </h4>
                    <p>
                      Protocolo {i.protocolo}
                      {i.validade ? ` · Validade ${dia(i.validade)}` : ""}
                    </p>
                    {i.valorAprovadoCentavos && (
                      <p>
                        Valor aprovado {moeda(i.valorAprovadoCentavos)} · Parcela {moeda(i.parcelaCentavos ?? 0)} ·{" "}
                        {i.prazoMeses} meses · Taxa efetiva {i.taxaAnual}% a.a. · CET informado {i.cetAnual}% a.a.
                      </p>
                    )}
                    <p>{i.evidencia}</p>
                  </article>
                ))
              )}
              {d.situacao === "aprovada_internamente" && <RetornoInstituicao enviar={comandar} />}
              {!["cancelada", "recusada_internamente"].includes(d.situacao) && (
                <details className="portal-cartao">
                  <summary>Anotações e encerramento</summary>
                  <Formulario
                    botao="Salvar acompanhamento"
                    campos={[
                      {
                        nome: "acao",
                        rotulo: "Ação",
                        tipo: "select",
                        opcoes: [
                          { valor: "anotar", rotulo: "Registrar anotação" },
                          { valor: "cancelar", rotulo: "Cancelar dossiê" },
                        ],
                      },
                      justificativa,
                    ]}
                    enviar={(f) => comandar({ acao: f.get("acao"), evidencia: f.get("evidencia") })}
                  />
                </details>
              )}
              <h3>Histórico auditável</h3>
              <ol className="credito-historico">
                {[...d.historico].reverse().map((h) => (
                  <li key={h.versao}>
                    <strong>
                      {rotulos[h.acao]} · v{h.versao}
                    </strong>
                    <p>{h.evidencia}</p>
                    <small>
                      {new Date(h.em).toLocaleString("pt-BR")} · {h.ator}
                    </small>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section className="credito-ferramentas" aria-label="Ferramentas de análise de crédito">
            <h2>Ferramentas de análise</h2>
            <p>Abra a ferramenta necessária. Seus valores permanecem nesta página ao recolher.</p>
            <details className="credito-ferramenta">
              <summary>Viabilidade imobiliária</summary>
              <InteligenciaCredito />
            </details>
            <details className="credito-ferramenta">
              <summary>Empréstimos e capital de giro</summary>
              <EmprestimosCredito />
            </details>
            <details className="credito-ferramenta">
              <summary>Taxas por instituição</summary>
              <MercadoCreditoPublico />
            </details>
          </section>
        </>
      )}
      <details className="credito-ferramenta">
        <summary>Conexões de crédito</summary>
        <ConexoesCredito />
      </details>
    </div>
  );
}
function RetornoInstituicao({ enviar }: { enviar: (dados: Record<string, unknown>) => Promise<void> }) {
  return (
    <details className="portal-cartao">
      <summary>Registrar envio ou retorno externo</summary>
      <Formulario
        botao="Registrar operação externa"
        campos={[
          {
            nome: "instituicao",
            rotulo: "Instituição ou parceiro",
            max: 200,
            ajuda: "Use o mesmo nome em cada atualização da proposta.",
          },
          {
            nome: "situacao",
            rotulo: "Situação externa",
            tipo: "select",
            opcoes: opcoes(["enviada", "pendente", "aprovada", "recusada", "contratada", "liberada", "cancelada"]),
          },
          { nome: "protocolo", rotulo: "Protocolo ou contrato da instituição", min: 3, max: 150 },
          { nome: "validade", rotulo: "Validade da aprovação", tipo: "date", opcional: true },
          ...[
            numero("valorAprovado", "Valor aprovado (R$)"),
            numero("parcela", "Parcela informada (R$)"),
            numero("taxaAnual", "Taxa efetiva anual (%)"),
            numero("cetAnual", "CET anual informado (%)"),
            { nome: "prazoMeses", rotulo: "Prazo aprovado (meses)", tipo: "number", min: 1, max: 600 } as Campo,
          ].map((c) => ({ ...c, opcional: true })),
          {
            nome: "indexador",
            rotulo: "Indexador da proposta",
            tipo: "select",
            opcional: true,
            opcoes: Object.entries(indexadores).map(([valor, rotulo]) => ({ valor, rotulo })),
            ajuda: "Informe no retorno de aprovação, conforme a proposta da instituição.",
          },
          {
            nome: "amortizacao",
            rotulo: "Sistema de amortização da proposta",
            tipo: "select",
            opcional: true,
            opcoes: Object.entries(amortizacoes).map(([valor, rotulo]) => ({ valor, rotulo })),
          },
          justificativa,
        ]}
        enviar={(f) =>
          enviar({
            acao: "instituicao",
            instituicao: f.get("instituicao"),
            situacao: f.get("situacao"),
            protocolo: f.get("protocolo"),
            validade: f.get("validade") || undefined,
            valorAprovadoCentavos: f.get("valorAprovado") ? centavos(f.get("valorAprovado")) : undefined,
            parcelaCentavos: f.get("parcela") ? centavos(f.get("parcela")) : undefined,
            taxaAnual: f.get("taxaAnual") !== "" ? Number(f.get("taxaAnual")) : undefined,
            cetAnual: f.get("cetAnual") !== "" ? Number(f.get("cetAnual")) : undefined,
            prazoMeses: f.get("prazoMeses") ? Number(f.get("prazoMeses")) : undefined,
            indexador: f.get("indexador") || undefined,
            amortizacao: f.get("amortizacao") || undefined,
            evidencia: f.get("evidencia"),
          })
        }
      />
    </details>
  );
}
type Resultado = {
  simulacao: { primeiraParcela: number; ultimaParcela: number; totalJuros: number; avisos: string[] };
  comprometimentoTotal: number;
  limiteInterno: number;
  acimaLimiteInterno: boolean;
};
function SimulacaoCredito({ d }: { d: DossieCredito }) {
  const [resultado, setResultado] = useState<Resultado | null>(null);
  return (
    <details className="portal-cartao">
      <summary>Simulação e capacidade de pagamento</summary>
      <p>
        Estimativa SAC/Price sem seguros, tarifas, correção ou CET. Taxas são informadas pela equipe. A análise não
        decide a concessão.
      </p>
      <Formulario
        botao="Calcular capacidade"
        limparAoEnviar={false}
        campos={[
          { ...numero("taxaAnual", "Taxa efetiva anual (%)"), max: 40 },
          { nome: "prazoMeses", rotulo: "Prazo da simulação (meses)", tipo: "number", min: 12, max: 420, valor: "360" },
          {
            nome: "sistema",
            rotulo: "Sistema de amortização",
            tipo: "select",
            opcoes: [
              { valor: "sac", rotulo: "SAC" },
              { valor: "price", rotulo: "Price" },
            ],
            valor: "sac",
          },
        ]}
        enviar={async (f) => {
          setResultado(
            await requisicao<Resultado>(
              `/credito/${d.id}/simular`,
              {
                taxaAnual: Number(f.get("taxaAnual")),
                prazoMeses: Number(f.get("prazoMeses")),
                sistema: f.get("sistema"),
              },
              true,
            ),
          );
        }}
      />
      {resultado && (
        <div role="status">
          <p>
            Primeira parcela {moeda(Math.round(resultado.simulacao.primeiraParcela * 100))} · Última{" "}
            {moeda(Math.round(resultado.simulacao.ultimaParcela * 100))} · Juros totais{" "}
            {moeda(Math.round(resultado.simulacao.totalJuros * 100))}
          </p>
          <p>
            Comprometimento total {resultado.comprometimentoTotal.toFixed(2)}% · Limite interno{" "}
            {resultado.limiteInterno}% ·{" "}
            {resultado.acimaLimiteInterno
              ? "Acima da premissa interna: avaliar alternativas."
              : "Dentro da premissa interna informada."}
          </p>
          {resultado.simulacao.avisos.map((a) => (
            <p key={a}>{a}</p>
          ))}
        </div>
      )}
    </details>
  );
}

function EditarDossie({ d, enviar }: { d: DossieCredito; enviar: (dados: Record<string, unknown>) => Promise<void> }) {
  return (
    <details className="portal-cartao">
      <summary>Atualizar dados e acompanhamento</summary>
      <Formulario
        key={d.versao}
        botao="Salvar dados do dossiê"
        campos={[
          { nome: "referencia", rotulo: "Referência da operação", valor: d.referencia },
          { nome: "responsavel", rotulo: "Responsável", valor: d.responsavel },
          { nome: "prazo", rotulo: "Prazo de acompanhamento", tipo: "date", valor: d.prazo },
          numero("valorBem", "Valor do bem atualizado (R$)", String(d.valorBemCentavos / 100)),
          numero("entrada", "Entrada atualizada (R$)", String(d.entradaCentavos / 100)),
          numero("renda", "Renda mensal atualizada (R$)", String(d.rendaCentavos / 100)),
          numero("compromissos", "Compromissos atualizados (R$)", String(d.compromissosCentavos / 100)),
          {
            nome: "limiteComprometimento",
            rotulo: "Limite interno atualizado (%)",
            tipo: "number",
            min: 1,
            max: 100,
            valor: String(d.limiteComprometimento),
          },
          justificativa,
        ]}
        enviar={(f) =>
          enviar({
            acao: "editar",
            evidencia: f.get("evidencia"),
            dados: {
              clienteId: d.clienteId,
              propostaOrigemId: d.propostaOrigemId,
              produto: d.produto,
              referencia: f.get("referencia"),
              responsavel: f.get("responsavel"),
              prazo: f.get("prazo"),
              valorBemCentavos: centavos(f.get("valorBem")),
              entradaCentavos: centavos(f.get("entrada")),
              rendaCentavos: centavos(f.get("renda")),
              compromissosCentavos: centavos(f.get("compromissos")),
              limiteComprometimento: Number(f.get("limiteComprometimento")),
            },
          })
        }
      />
    </details>
  );
}
