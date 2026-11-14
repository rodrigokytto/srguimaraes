import { AlertTriangle, Bot, Landmark, Plug } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { lerReais } from "../portal/moeda";
import { Carregando, Erro } from "./comum";
import { Abas, dataHora, pct, pessoa, reais, useAcao, Vazio } from "./credito-comum";
import VincularEntradaCredito from "./VincularEntradaCredito";
import "./grupo.css";
import "./analise-credito.css";

type Resumo = Awaited<ReturnType<typeof api.credito.resumo.query>>;
type ItemFila = Awaited<ReturnType<typeof api.credito.dossies.listar.query>>[number];
type Detalhe = Awaited<ReturnType<typeof api.credito.dossies.detalhar.query>>;
type Etapa = Resumo["etapas"][number];
type Aba = "fila" | "novo" | "configuracao";

const ETAPA: Record<Etapa, string> = {
  documentos: "Documentos",
  analise: "Em análise",
  decisao: "Aguardando 2º voto",
  banco: "No banco",
  encerrado: "Encerrados",
};
const ESTADO_BANCO: Record<string, [string, "ok" | "atencao" | "ruim" | ""]> = {
  enviado: ["Enviado", ""],
  em_analise_banco: ["Em análise no banco", "atencao"],
  aprovado_banco: ["Aprovado pelo banco", "ok"],
  recusado_banco: ["Recusado pelo banco", "ruim"],
  pendencia_banco: ["Pendência do banco", "atencao"],
};
const CONSULTA: Record<string, string> = {
  bloqueada_sem_consentimento: "Bloqueada: sem consentimento",
  bloqueada_fonte_desconectada: "Bloqueada: fonte desconectada",
  realizada: "Realizada",
  erro: "Falhou",
};
const NOME_CONSULTA = {
  scr: "SCR (Banco Central)",
  biro: "Birô de crédito",
  open_finance: "Open Finance",
  vinculo_empregaticio: "Vínculo empregatício",
  cadastro_receita: "CPF na Receita (SERPRO)",
  pep_sancoes: "PEP e sanções (CGU)",
  historico_locacao: "Histórico de aluguel",
} as const;
const ROTULO_RESUMO: Record<string, string> = {
  empregador: "empregador",
  cargo: "cargo",
  situacao: "situação",
  rendaMensalCentavos: "renda mensal",
  admissao: "admissão",
  tempoVinculoMeses: "meses de vínculo",
  estadoCivil: "estado civil (código RH)",
  grauInstrucao: "escolaridade (código RH)",
  cnhCategoria: "CNH",
  cnhValidade: "CNH válida até",
  cnhVencida: "CNH vencida",
  cnhFinal: "CNH final",
  encontrado: "encontrado na Receita",
  situacaoCodigo: "código da situação",
  regular: "CPF regular",
  nomeNaReceita: "nome na Receita",
  nomeConfere: "nome confere com o cadastro",
  nascimentoConfere: "nascimento confere",
  anoObito: "ano de óbito",
  consultadoEm: "consultado em",
  doCache: "resultado reaproveitado (até 30 dias)",
  motivo: "motivo",
  fonte: "fonte",
  pep: "pessoa exposta politicamente",
  pepFuncao: "função pública",
  pepOrgao: "órgão",
  pepFimExercicio: "fim do exercício",
  pepFimCarencia: "PEP até (5 anos após a função)",
  sancoesVigentes: "sanções vigentes",
  sancoesHistoricas: "sanções encerradas",
  sancoesCadastros: "cadastros com sanção",
  possuiHistorico: "tem locação na carteira",
  contratos: "contratos de locação",
  competencias: "aluguéis vencidos",
  emDia: "pagos em dia",
  atraso1a30: "pagos com até 30 dias de atraso",
  atrasoMais30: "pagos com mais de 30 dias de atraso",
  emAberto: "em aberto",
  mediaDiasAtraso: "atraso médio (dias)",
  aluguelMedioCentavos: "aluguel médio",
  desde: "desde",
  ate: "até",
};
const valorResumo = (k: string, v: string | number | boolean) =>
  k.endsWith("Centavos") && typeof v === "number" ? reais(v) : typeof v === "boolean" ? (v ? "sim" : "não") : String(v);
const PAPEL: Record<string, string> = {
  titular: "Titular",
  conjuge: "Cônjuge",
  coobrigado: "Coobrigado",
  fiador: "Fiador",
};

const centavos = (valor: string) => (valor.trim() ? lerReais(valor) : 0);

export default function AnaliseCredito() {
  const r = useCarregar(async () => api.credito.resumo.query(), []);
  const [aba, setAba] = useState<Aba>("fila");
  const [selecionado, setSelecionado] = useState<string | null>(() =>
    new URLSearchParams(window.location.search).get("dossie"),
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando a análise de crédito…" />;
  const resumo = r.dados;
  const abas: [Aba, string][] = [
    ["fila", "Fila de dossiês"],
    ...(resumo.permissoes.analisar ? ([["novo", "Novo dossiê"]] as [Aba, string][]) : []),
    ["configuracao", "Bancos e regras"],
  ];
  const conectados = resumo.bancos.filter((b) => b.conectado).length;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Crédito</span>
          <h1>Análise de crédito</h1>
          <p>
            Dossiês por pessoa e operação, documentos exigidos, consentimentos, indicadores, alçadas e decisão humana.
            Nunca prometa aprovação ao cliente.
          </p>
        </div>
      </header>
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, a
          mesa mostra dossiês fictícios, guardados só até o servidor reiniciar.
        </p>
      )}
      {conectados === 0 && (
        <p className="grupo-aviso" role="note">
          <Plug size={16} aria-hidden="true" /> Nenhum banco conectado nesta versão: o envio a bancos e correspondentes
          fica bloqueado até haver contrato, ambiente e credencial.
        </p>
      )}
      {!resumo.documentosDisponiveis && (
        <p className="grupo-aviso" role="note">
          Central de documentos desligada nesta instalação: o checklist fica pendente.
        </p>
      )}
      <VincularEntradaCredito selecionar={setSelecionado} />
      <Abas id="credito" rotulo="Seções da análise de crédito" abas={abas} atual={aba} mudar={setAba} />
      <section
        role="tabpanel"
        id={`painel-credito-${aba}`}
        aria-labelledby={`aba-credito-${aba}`}
        className="cred-painel"
      >
        {aba === "fila" && <Fila resumo={resumo} selecionado={selecionado} selecionar={setSelecionado} />}
        {aba === "novo" && (
          <NovoDossie
            resumo={resumo}
            aoCriar={(id) => {
              setSelecionado(id);
              setAba("fila");
            }}
          />
        )}
        {aba === "configuracao" && <Configuracao resumo={resumo} />}
      </section>
    </div>
  );
}

function rotuloOperacao(resumo: Resumo, op: string) {
  return resumo.operacoes.find((o) => o.operacao === op)?.rotulo ?? op;
}

function Fila(props: { resumo: Resumo; selecionado: string | null; selecionar: (id: string | null) => void }) {
  const lista = useCarregar(async () => api.credito.dossies.listar.query(), []);
  if (lista.erro) return <Erro mensagem={lista.erro} tentar={lista.recarregar} />;
  if (!lista.dados) return <Carregando texto="Carregando dossiês…" />;
  const porEtapa = (e: Etapa) => lista.dados?.filter((d) => d.etapa === e) ?? [];
  return (
    <>
      {lista.dados.length === 0 ? (
        <div className="grupo-cartao">
          <Vazio>
            Nenhum dossiê de crédito ainda.{" "}
            {props.resumo.permissoes.analisar
              ? "Abra o primeiro na aba Novo dossiê."
              : "Peça a um analista para abrir."}
          </Vazio>
        </div>
      ) : (
        <div className="cred-fila">
          {props.resumo.etapas.map((e) => (
            <section key={e} className="cred-coluna" aria-label={ETAPA[e]}>
              <h3>
                {ETAPA[e]} <span>{porEtapa(e).length}</span>
              </h3>
              {porEtapa(e).map((d: ItemFila) => (
                <button
                  key={d.id}
                  type="button"
                  className="cred-cartao"
                  aria-pressed={props.selecionado === d.id}
                  onClick={() => props.selecionar(props.selecionado === d.id ? null : d.id)}
                >
                  <strong>{d.numero}</strong>
                  <div>{rotuloOperacao(props.resumo, d.operacao)}</div>
                  <div className="grupo-ajuda">
                    {pessoa(d.titularId)} ·{" "}
                    {d.operacao === "locacao_fiador"
                      ? `aluguel ${reais(d.aluguelCentavos)}`
                      : reais(d.valorBemCentavos)}
                    {d.exemplo ? " · exemplo" : ""}
                  </div>
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
      {props.selecionado && (
        <DossieDetalhe
          key={props.selecionado}
          id={props.selecionado}
          resumo={props.resumo}
          aoMudar={lista.recarregar}
        />
      )}
    </>
  );
}

function DossieDetalhe({ id, resumo, aoMudar }: { id: string; resumo: Resumo; aoMudar: () => void }) {
  const det = useCarregar(async () => api.credito.dossies.detalhar.query({ id }), [id]);
  const acao = useAcao();
  const [resultado, setResultado] = useState<"aprovar" | "recusar" | "devolver">("aprovar");
  const [motivo, setMotivo] = useState("");
  const [banco, setBanco] = useState("");
  if (det.erro) return <Erro mensagem={det.erro} tentar={det.recarregar} />;
  if (!det.dados) return <Carregando texto="Abrindo dossiê…" />;
  const { dossie: d, analise: a }: Detalhe = det.dados;
  const p = resumo.permissoes;
  const fazer = (f: () => Promise<unknown>, ok: string) =>
    void acao.executar(f, ok).then((certo) => {
      if (certo) {
        det.recarregar();
        aoMudar();
      }
    });
  const ind = a.indicadores;
  const decidir = (e: FormEvent) => {
    e.preventDefault();
    fazer(
      () => api.credito.dossies.decidir.mutate({ id: d.id, versaoRegistro: d.versaoRegistro, resultado, motivo }),
      "Decisão registrada.",
    );
    setMotivo("");
  };
  const conectados = resumo.bancos.filter((b) => b.conectado);
  return (
    <section className="grupo-cartao" aria-labelledby="titulo-dossie">
      <div className="grupo-topo">
        <div>
          <h2 id="titulo-dossie">
            {d.numero} · {rotuloOperacao(resumo, d.operacao)}
          </h2>
          <p className="grupo-ajuda">
            Etapa: <strong>{ETAPA[d.etapa]}</strong> · aberto em {dataHora(d.criadoEm)}
            {d.exemplo ? " · exemplo" : ""}
            {d.cancelamento ? ` · cancelado: ${d.cancelamento.motivo}` : ""}
          </p>
        </div>
        <div className="grupo-acoes">
          {p.analisar && d.etapa === "documentos" && (
            <button
              type="button"
              className="plat-botao peq"
              disabled={acao.ocupado || !a.checklistCompleto}
              onClick={() =>
                fazer(() => api.credito.dossies.enviarParaAnalise.mutate({ id: d.id }), "Dossiê enviado para análise.")
              }
            >
              Enviar para análise
            </button>
          )}
          {p.analisar && d.etapa !== "encerrado" && (
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={acao.ocupado}
              onClick={() => {
                const m = window.prompt("Motivo do cancelamento");
                if (m) fazer(() => api.credito.dossies.cancelar.mutate({ id: d.id, motivo: m }), "Dossiê cancelado.");
              }}
            >
              Cancelar dossiê
            </button>
          )}
        </div>
      </div>
      {acao.avisos}

      <h3>Participantes e renda informada</h3>
      <div className="cred-rolagem">
        <table className="cred-tabela">
          <caption className="so-leitor">Participantes do dossiê</caption>
          <thead>
            <tr>
              <th scope="col">Pessoa</th>
              <th scope="col">Papel</th>
              <th scope="col">Renda mensal</th>
              <th scope="col">Tipo de renda</th>
              {p.analisar && <th scope="col">Consultas (exigem consentimento)</th>}
            </tr>
          </thead>
          <tbody>
            {d.participantes.map((x) => (
              <tr key={x.pessoaId}>
                <td title={x.pessoaId}>{pessoa(x.pessoaId)}</td>
                <td>{PAPEL[x.papel]}</td>
                <td className="num">{reais(x.rendaMensalCentavos)}</td>
                <td>{x.tipoRenda}</td>
                {p.analisar && (
                  <td>
                    <div className="grupo-acoes">
                      {(Object.keys(NOME_CONSULTA) as (keyof typeof NOME_CONSULTA)[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado || d.etapa === "encerrado"}
                          onClick={() =>
                            fazer(
                              () => api.credito.dossies.consultar.mutate({ id: d.id, tipo: t, pessoaId: x.pessoaId }),
                              "Consulta registrada (veja o resultado abaixo).",
                            )
                          }
                        >
                          {NOME_CONSULTA[t]}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {d.consultas.length > 0 && (
        <ul className="cred-lista-simples">
          {d.consultas.map((c) => (
            <li key={c.id}>
              {dataHora(c.em)} · {NOME_CONSULTA[c.tipo]} de {pessoa(c.pessoaId)}:{" "}
              <span className={`cred-selo ${c.situacao === "realizada" ? "ok" : "atencao"}`}>
                {CONSULTA[c.situacao]}
              </span>
              {c.resumo
                ? ` · ${Object.entries(c.resumo)
                    .map(([k, v]) => `${ROTULO_RESUMO[k] ?? k}: ${valorResumo(k, v)}`)
                    .join(", ")}`
                : ""}
            </li>
          ))}
        </ul>
      )}

      <h3>Documentos exigidos</h3>
      <ul className="cred-lista-simples">
        {a.checklist.map((i) => (
          <li key={i.chave}>
            <span
              className={`cred-selo ${i.situacao === "aprovado" ? "ok" : i.situacao === "recebido" ? "atencao" : "ruim"}`}
            >
              {i.situacao === "aprovado"
                ? "Aprovado"
                : i.situacao === "recebido"
                  ? "Recebido · em revisão"
                  : "Pendente"}
            </span>{" "}
            {i.descricao} {i.papel !== "titular" ? `(${PAPEL[i.papel]})` : ""}
            {!i.obrigatorio ? " · opcional" : ""}
          </li>
        ))}
      </ul>
      <p className="grupo-ajuda">
        Só documento aprovado na revisão humana e verificado pelo antivírus conta como aprovado.{" "}
        <Link to="/plataforma/documentos">Abrir a central de documentos</Link>
      </p>

      <h3>Indicadores</h3>
      <dl className="cred-indicadores">
        <div>
          <dt>Renda composta</dt>
          <dd>{reais(ind.rendaCompostaCentavos)}</dd>
        </div>
        <div>
          <dt>{d.operacao === "locacao_fiador" ? "Aluguel + encargos" : `Parcela inicial (${d.valores.sistema})`}</dt>
          <dd>{reais(ind.parcelaInicialCentavos)}</dd>
        </div>
        <div>
          <dt>Comprometimento de renda</dt>
          <dd>{pct(ind.comprometimentoRenda)}</dd>
        </div>
        <div>
          <dt>{d.operacao === "locacao_fiador" ? "Renda ÷ aluguel" : "LTV (financiado ÷ bem)"}</dt>
          <dd>
            {d.operacao === "locacao_fiador"
              ? ind.rendaSobreAluguel === null
                ? "—"
                : `${ind.rendaSobreAluguel.toLocaleString("pt-BR")}×`
              : pct(ind.ltv)}
          </dd>
        </div>
      </dl>
      {d.operacao !== "locacao_fiador" && (
        <p className="grupo-ajuda">
          Financiado {reais(ind.valorFinanciadoCentavos)} em {ind.prazoMeses} meses a{" "}
          {d.valores.taxaAnualPercent.toLocaleString("pt-BR")}% a.a. · última parcela {reais(ind.parcelaFinalCentavos)}{" "}
          · juros totais {reais(ind.totalJurosCentavos)}.
        </p>
      )}
      <PainelAnaliseImobiliaria analise={a.imobiliaria} />
      <p>
        Alçada: <strong>{a.regras.alcada === "dupla" ? "dupla aprovação (duas pessoas)" : "simples"}</strong>
      </p>
      {(a.regras.disparadas.length > 0 || a.regras.semDados.length > 0) && (
        <ul className="cred-lista-simples">
          {a.regras.disparadas.map((r) => (
            <li key={r.id}>
              <span className={`cred-selo ${r.efeito === "impede_aprovacao" ? "ruim" : "atencao"}`}>
                {r.efeito === "impede_aprovacao"
                  ? "Impede aprovação"
                  : r.efeito === "alcada_dupla"
                    ? "Dupla aprovação"
                    : "Alerta"}
              </span>{" "}
              {r.descricao}
            </li>
          ))}
          {a.regras.semDados.map((s) => (
            <li key={s}>
              <span className="cred-selo atencao">Sem dado</span> indicador {s} não calculado (exige dupla aprovação)
            </li>
          ))}
        </ul>
      )}

      <h3>Parecer preliminar da IA</h3>
      {d.parecer ? (
        <>
          <p className="grupo-ajuda">
            <Bot size={14} aria-hidden="true" /> Preliminar, gerado por IA em {dataHora(d.parecer.em)}. Não é decisão: a
            decisão abaixo é humana.
          </p>
          <div className="cred-parecer">{d.parecer.texto}</div>
        </>
      ) : (
        <Vazio>Nenhum parecer gerado.</Vazio>
      )}
      {p.analisar && d.etapa !== "encerrado" && (
        <button
          type="button"
          className="plat-botao sec peq"
          disabled={acao.ocupado || !resumo.iaParecer}
          title={resumo.iaParecer ? undefined : "IA não configurada nesta instalação"}
          onClick={() => fazer(() => api.credito.dossies.parecer.mutate({ id: d.id }), "Parecer preliminar gerado.")}
        >
          {resumo.iaParecer ? "Gerar parecer preliminar" : "IA de parecer não configurada"}
        </button>
      )}

      <h3>Decisão humana</h3>
      {d.decisao ? (
        <p>
          <span className={`cred-selo ${d.decisao.resultado === "aprovar" ? "ok" : "ruim"}`}>
            {d.decisao.resultado === "aprovar" ? "Aprovado internamente" : "Recusado"}
          </span>{" "}
          por {d.decisao.decisores.join(" e ")} em {dataHora(d.decisao.em)} · motivo: {d.decisao.motivo}
        </p>
      ) : d.votos.length > 0 ? (
        <p>
          Primeiro voto de {d.votos.map((v) => v.por).join(", ")} ({d.votos[0]?.motivo}). Falta o voto de outra pessoa.
        </p>
      ) : (
        <Vazio>Sem decisão.</Vazio>
      )}
      {p.decidir && (d.etapa === "analise" || d.etapa === "decisao") && (
        <form className="grupo-form" onSubmit={decidir}>
          <label>
            Resultado
            <select value={resultado} onChange={(e) => setResultado(e.target.value as typeof resultado)}>
              <option value="aprovar">Aprovar</option>
              <option value="recusar">Recusar</option>
              <option value="devolver">Devolver para documentos</option>
            </select>
          </label>
          <label>
            Motivo (obrigatório)
            <input
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              minLength={10}
              maxLength={1000}
              required
            />
          </label>
          <div className="inteiro">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Registrar decisão
            </button>
          </div>
        </form>
      )}

      {d.etapa === "banco" || d.pedidosBanco.length > 0 ? (
        <>
          <h3>Banco</h3>
          {d.pedidosBanco.length === 0 ? (
            <Vazio>Nenhum pedido enviado.</Vazio>
          ) : (
            <ul className="cred-lista-simples">
              {d.pedidosBanco.map((pb) => {
                const [rot, cls] = ESTADO_BANCO[pb.estado] ?? [pb.estado, ""];
                return (
                  <li key={pb.id}>
                    {resumo.bancos.find((b) => b.codigo === pb.banco)?.nome ?? pb.banco} · protocolo {pb.protocolo} ·{" "}
                    <span className={`cred-selo ${cls}`}>{rot}</span> (resposta do banco em{" "}
                    {dataHora(pb.respostas[pb.respostas.length - 1]?.em ?? pb.em)})
                    {pb.falhas.length > 0 && (
                      <span className="grupo-ajuda"> · {pb.falhas.length} falha(s) de comunicação</span>
                    )}{" "}
                    {p.analisar && (
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        disabled={acao.ocupado}
                        onClick={() =>
                          fazer(
                            () => api.credito.dossies.atualizarPedido.mutate({ id: d.id, pedidoId: pb.id }),
                            "Consulta ao banco feita.",
                          )
                        }
                      >
                        Consultar o banco
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {p.decidir && d.etapa === "banco" && (
            <div className="grupo-acoes">
              <label>
                Banco
                <select value={banco} onChange={(e) => setBanco(e.target.value)}>
                  <option value="">Escolha</option>
                  {resumo.bancos.map((b) => (
                    <option key={b.codigo} value={b.codigo} disabled={!b.conectado}>
                      {b.nome}
                      {b.conectado ? "" : " (desconectado)"}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="plat-botao peq"
                disabled={acao.ocupado || !banco || conectados.length === 0}
                onClick={() =>
                  fazer(() => api.credito.dossies.enviarAoBanco.mutate({ id: d.id, banco }), "Pedido enviado ao banco.")
                }
              >
                <Landmark aria-hidden="true" /> Enviar ao banco
              </button>
              {conectados.length === 0 && <span className="grupo-ajuda">Nenhum banco conectado.</span>}
            </div>
          )}
        </>
      ) : null}

      <details>
        <summary>Trilha do dossiê</summary>
        <ol className="cred-lista-simples">
          {d.trilha.map((t) => (
            <li key={`${t.em}-${t.acao}-${t.detalhe ?? ""}-${t.autor}`}>
              {dataHora(t.em)} · {t.autor} · {t.acao.replace(/_/g, " ")}
              {t.detalhe ? ` (${t.detalhe})` : ""}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

const FAIXA: Record<string, [string, string]> = {
  A: ["Faixa A", "ok"],
  B: ["Faixa B", "ok"],
  C: ["Faixa C", "atencao"],
  D: ["Faixa D", "ruim"],
  E: ["Faixa E", "ruim"],
  dados_insuficientes: ["Dados insuficientes", "atencao"],
};
const dataBr = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : null);

/**
 * Análise imobiliária do dossiê: nota de 0 a 1000 com cada fator, pontos, motivo e fonte com data. Fator sem
 * consulta aparece como "não consultado", sem pontos e fora da cobertura. Sugestão para a mesa, nunca decisão.
 */
function PainelAnaliseImobiliaria({ analise: m }: { analise: Detalhe["analise"]["imobiliaria"] }) {
  const [rotulo, tom] = FAIXA[m.faixa] ?? ["—", "atencao"];
  const c = m.capacidade;
  return (
    <>
      <h3>Análise imobiliária</h3>
      <p>
        <span className={`cred-selo ${tom}`}>{rotulo}</span>{" "}
        {m.nota === null ? "sem nota" : <strong>{m.nota} de 1000</strong>} · cobertura {pct(m.cobertura)} dos fatores
      </p>
      <table className="plat-tabela">
        <thead>
          <tr>
            <th>Fator</th>
            <th className="num">Pontos</th>
            <th>Motivo</th>
            <th>Fonte</th>
          </tr>
        </thead>
        <tbody>
          {m.fatores.map((f) => (
            <tr key={f.id}>
              <td>{f.rotulo}</td>
              <td className="num">{f.situacao === "avaliado" ? `${f.pontos} / ${f.peso}` : "não consultado"}</td>
              <td>{f.motivo}</td>
              <td>
                {f.fonte
                  ? `${f.fonte}${f.em ? ` · ${dataBr(f.em)}` : ""}`
                  : f.situacao === "avaliado"
                    ? "dados do dossiê"
                    : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {(m.restricoes.length > 0 || m.alertas.length > 0) && (
        <ul className="cred-lista-simples">
          {m.restricoes.map((r) => (
            <li key={r}>
              <span className="cred-selo ruim">Restrição</span> {r} Exige dupla aprovação.
            </li>
          ))}
          {m.alertas.map((r) => (
            <li key={r}>
              <span className="cred-selo atencao">Alerta</span> {r}
            </li>
          ))}
        </ul>
      )}
      <dl className="cred-indicadores">
        <div>
          <dt>{c.aluguelMaximoCentavos !== null ? "Aluguel máximo" : "Parcela máxima"}</dt>
          <dd>{reais(c.parcelaMaximaCentavos)}</dd>
        </div>
        <div>
          <dt>Folga mensal</dt>
          <dd>{reais(c.folgaMensalCentavos)}</dd>
        </div>
        {c.valorMaximoFinanciavelCentavos !== null && (
          <div>
            <dt>Financiável com essa parcela</dt>
            <dd>{reais(c.valorMaximoFinanciavelCentavos)}</dd>
          </div>
        )}
        {c.valorMaximoBemCentavos !== null && (
          <div>
            <dt>Imóvel até (com a entrada)</dt>
            <dd>{reais(c.valorMaximoBemCentavos)}</dd>
          </div>
        )}
      </dl>
      <p className="grupo-ajuda">
        Política: parcela até {pct(m.politica.comprometimentoMaximo)} da renda, financiamento até{" "}
        {pct(m.politica.ltvMaximo)} do bem, renda de {m.politica.rendaSobreAluguelMinima}× o aluguel na locação.
        {m.garantiaSugerida ? ` Garantia sugerida: ${m.garantiaSugerida}` : ""}
      </p>
      <p className="grupo-ajuda">{m.aviso}</p>
    </>
  );
}

function NovoDossie({ resumo, aoCriar }: { resumo: Resumo; aoCriar: (id: string) => void }) {
  const acao = useAcao();
  const [operacao, setOperacao] = useState<Resumo["operacoes"][number]["operacao"]>("financiamento_imobiliario");
  const locacao = operacao === "locacao_fiador";
  const enviar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const t = (n: string) => String(f.get(n) ?? "").trim();
    let id = "";
    const ok = await acao.executar(async () => {
      const participantes: Parameters<typeof api.credito.dossies.criar.mutate>[0]["participantes"] = [
        {
          pessoaId: t("titular"),
          papel: "titular",
          rendaMensalCentavos: centavos(t("rendaTitular")),
          tipoRenda: "formal",
        },
      ];
      if (t("segundo"))
        participantes.push({
          pessoaId: t("segundo"),
          papel: locacao ? "fiador" : "conjuge",
          rendaMensalCentavos: centavos(t("rendaSegundo")),
          tipoRenda: "formal",
        });
      const d = await api.credito.dossies.criar.mutate({
        operacao,
        participantes,
        valores: {
          valorBemCentavos: locacao ? 0 : centavos(t("valorBem")),
          entradaCentavos: locacao ? 0 : centavos(t("entrada")),
          prazoMeses: Number(t("prazo")),
          taxaAnualPercent: Number(t("taxa").replace(",", ".") || 0),
          sistema: (t("sistema") || "PRICE") as "SAC" | "PRICE",
          aluguelCentavos: locacao ? centavos(t("aluguel")) : 0,
          compromissosMensaisCentavos: centavos(t("compromissos")),
        },
      });
      id = d.id;
    }, "Dossiê aberto.");
    if (ok && id) aoCriar(id);
  };
  return (
    <div className="grupo-cartao">
      <h2>Novo dossiê</h2>
      <p className="grupo-ajuda">
        Renda e valores informados pelo cliente; a comprovação vem dos documentos revisados. Busque os participantes
        pelo nome e confira o cadastro antes de selecionar.
      </p>
      {acao.avisos}
      <form className="grupo-form" onSubmit={(e) => void enviar(e)}>
        <label className="inteiro">
          Operação
          <select value={operacao} onChange={(e) => setOperacao(e.target.value as typeof operacao)}>
            {resumo.operacoes.map((o) => (
              <option key={o.operacao} value={o.operacao}>
                {o.rotulo}
              </option>
            ))}
          </select>
        </label>
        <BuscaPessoa nome="titular" rotulo="Titular" obrigatorio />
        <label>
          Renda mensal do titular (R$)
          <input name="rendaTitular" required inputMode="decimal" placeholder="8.500,00" />
        </label>
        <BuscaPessoa nome="segundo" rotulo={locacao ? "Fiador (opcional)" : "Cônjuge ou coobrigado (opcional)"} />
        <label>
          Renda mensal ({locacao ? "fiador" : "cônjuge"}) (R$)
          <input name="rendaSegundo" inputMode="decimal" />
        </label>
        {locacao ? (
          <label>
            Aluguel + encargos (R$)
            <input name="aluguel" required inputMode="decimal" />
          </label>
        ) : (
          <>
            <label>
              Valor do bem / venda (R$)
              <input name="valorBem" required inputMode="decimal" />
            </label>
            <label>
              Entrada (R$)
              <input name="entrada" inputMode="decimal" />
            </label>
            <label>
              Taxa efetiva anual (%)
              <input name="taxa" inputMode="decimal" placeholder="10,5" />
            </label>
            <label>
              Sistema
              <select name="sistema" defaultValue={operacao === "crediario_otica" ? "PRICE" : "SAC"}>
                <option value="SAC">SAC</option>
                <option value="PRICE">Price</option>
              </select>
            </label>
          </>
        )}
        <label>
          Prazo (meses)
          <input name="prazo" required type="number" min={1} max={420} defaultValue={locacao ? 30 : 360} />
        </label>
        <label>
          Outras parcelas mensais (R$)
          <input name="compromissos" inputMode="decimal" />
        </label>
        <div className="inteiro">
          <button type="submit" className="plat-botao" disabled={acao.ocupado}>
            Abrir dossiê
          </button>
        </div>
      </form>
    </div>
  );
}

function Configuracao({ resumo }: { resumo: Resumo }) {
  const regras = useCarregar(async () => api.credito.regras.obter.query(), []);
  const acao = useAcao();
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <h2>Bancos e correspondentes</h2>
        <p className="grupo-ajuda">
          O estado de cada pedido vem só da resposta do banco. Credenciais ficam no cofre de segredos; aqui aparece
          apenas se há referência configurada.
        </p>
        <div className="cred-rolagem">
          <table className="cred-tabela">
            <caption className="so-leitor">Bancos</caption>
            <thead>
              <tr>
                <th scope="col">Banco</th>
                <th scope="col">Situação</th>
                <th scope="col">Credencial</th>
              </tr>
            </thead>
            <tbody>
              {resumo.bancos.map((b) => (
                <tr key={b.codigo}>
                  <td>{b.nome}</td>
                  <td>
                    <span className={`cred-selo ${b.conectado ? "ok" : ""}`}>
                      {b.conectado ? "Conectado" : "Desconectado"}
                    </span>
                    {b.motivo && <div className="grupo-ajuda">{b.motivo}</div>}
                  </td>
                  <td>{b.credencialReferenciada ? "Referência configurada" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Fontes de consulta</h3>
        <ul className="cred-lista-simples">
          {resumo.fontes.map((f) => (
            <li key={f.tipo}>
              {NOME_CONSULTA[f.tipo]}: {f.nome ?? "desconectada"} · exige consentimento em Privacidade
            </li>
          ))}
        </ul>
      </div>
      <div className="grupo-cartao">
        <h2>Regras de alçada</h2>
        {regras.erro ? (
          <Erro mensagem={regras.erro} tentar={regras.recarregar} />
        ) : !regras.dados ? (
          <Carregando />
        ) : (
          <>
            <p className="grupo-ajuda">
              {regras.dados.padrao ? "Usando as regras padrão." : "Regras próprias deste grupo."}
            </p>
            <ul className="cred-lista-simples">
              {regras.dados.regras.map((r) => (
                <li key={r.id}>
                  {r.descricao} — {r.indicador} {r.operador} {r.valor} →{" "}
                  {r.efeito === "impede_aprovacao"
                    ? "impede aprovação"
                    : r.efeito === "alcada_dupla"
                      ? "dupla aprovação"
                      : "alerta"}
                  {r.operacoes ? ` (${r.operacoes.map((o) => rotuloOperacao(resumo, o)).join(", ")})` : ""}
                </li>
              ))}
            </ul>
            {resumo.permissoes.configurar && (
              <>
                {acao.avisos}
                <label className="grupo-form" style={{ gridTemplateColumns: "1fr" }}>
                  Editar regras (JSON)
                  <textarea
                    rows={10}
                    value={texto ?? JSON.stringify(regras.dados.regras, null, 2)}
                    onChange={(e) => setTexto(e.target.value)}
                  />
                </label>
                <div className="grupo-acoes" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="plat-botao peq"
                    disabled={acao.ocupado || texto === null}
                    onClick={() =>
                      void acao
                        .executar(async () => {
                          let lista: unknown;
                          try {
                            lista = JSON.parse(texto ?? "[]");
                          } catch {
                            throw new Error("JSON inválido.");
                          }
                          await api.credito.regras.salvar.mutate({
                            regras: lista as Parameters<typeof api.credito.regras.salvar.mutate>[0]["regras"],
                          });
                        }, "Regras salvas.")
                        .then((ok) => {
                          if (ok) {
                            setTexto(null);
                            regras.recarregar();
                          }
                        })
                    }
                  >
                    Salvar regras
                  </button>
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    disabled={acao.ocupado}
                    onClick={() =>
                      void acao
                        .executar(
                          () => api.credito.regras.salvar.mutate({ regras: null }),
                          "Regras padrão restauradas.",
                        )
                        .then((ok) => {
                          if (ok) {
                            setTexto(null);
                            regras.recarregar();
                          }
                        })
                    }
                  >
                    Voltar ao padrão
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
