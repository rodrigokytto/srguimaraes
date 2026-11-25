/**
 * Consulta CPF: porta de entrada da equipe para consultar uma pessoa.
 *
 * Não há consulta solta: tudo acontece dentro de um dossiê da mesa de crédito, com consentimento `analise_credito`
 * do titular, trilha de quem consultou e fontes oficiais ou contratadas. Fonte desligada aparece como desligada e
 * consulta bloqueada aparece como bloqueada; nada vira "nada consta" sem resposta da fonte.
 */
import { CheckCircle2, FileSearch, ShieldAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api } from "../lib/api";
import { base64DoArquivo } from "../lib/arquivo-base64";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataCurta, type Leitura, lerConsulta, type Nivel, piorNivel, ROTULO_NIVEL } from "./consulta-cpf-leitura";
import { dataHora, reais, useAcao, Vazio } from "./credito-comum";
import { NOME_CONSULTA, ROTULO_RESUMO, valorResumo } from "./credito-rotulos";
import "./grupo.css";
import "./analise-credito.css";
import "./consulta-cpf.css";

type Situacao = Awaited<ReturnType<typeof api.credito.consultaCpf.situacao.query>>;
type Consulta = Awaited<ReturnType<typeof api.credito.consultaCpf.consultarTodas.mutate>>[number];
type Operacao = Parameters<typeof api.credito.consultaCpf.abrir.mutate>[0]["operacao"];

const FINALIDADES: [Operacao, string][] = [
  ["locacao_fiador", "Locação (inquilino ou fiador)"],
  ["financiamento_imobiliario", "Compra com financiamento"],
  ["venda_planta", "Compra na planta (construtora)"],
  ["crediario_otica", "Crediário da ótica"],
];

export default function ConsultaCpfPage() {
  const [pessoaId, setPessoaId] = useState("");
  return (
    <section className="grupo-pagina" aria-labelledby="titulo-consulta-cpf">
      <header className="grupo-topo">
        <h1 id="titulo-consulta-cpf">Consulta CPF</h1>
        <p className="grupo-ajuda">
          Consulta de cadastro, sanções e crédito para locação, compra ou crediário. Só roda com o consentimento de
          análise de crédito da pessoa e fica registrada no dossiê, com quem consultou e quando.
        </p>
      </header>
      <div className="grupo-cartao">
        <h2>1. Pessoa</h2>
        <p className="grupo-ajuda">
          Busque pelo nome ou CPF no Cliente 360. Se não houver cadastro,{" "}
          <Link to="/plataforma/cliente-360">cadastre a pessoa</Link> com CPF e data de nascimento (a Receita exige os
          dois).
        </p>
        <BuscaPessoa rotulo="Pessoa consultada" aoMudar={setPessoaId} obrigatorio />
      </div>
      {pessoaId ? <PessoaSelecionada key={pessoaId} pessoaId={pessoaId} /> : null}
      <PainelFontes />
    </section>
  );
}

function PessoaSelecionada({ pessoaId }: { pessoaId: string }) {
  const s = useCarregar(async () => api.credito.consultaCpf.situacao.query({ pessoaId }), [pessoaId]);
  const acao = useAcao();
  const [operacao, setOperacao] = useState<Operacao>("locacao_fiador");
  const [resultado, setResultado] = useState<{ dossieId: string; numero: string; consultas: Consulta[] } | null>(null);
  if (s.erro) return <Erro mensagem={s.erro} tentar={s.recarregar} />;
  if (!s.dados) return <Carregando texto="Conferindo consentimento e dossiês…" />;
  const sit: Situacao = s.dados;
  const ligadas = sit.fontes.filter((f) => f.ligada && !f.manual);
  const custo = ligadas.reduce((t, f) => t + (f.custoCentavos ?? 0), 0);
  const porContrato = ligadas.filter((f) => f.custoCentavos === null && f.custoReferencia === "por contrato").length;

  const consultar = () =>
    acao.executar(async () => {
      const d = await api.credito.consultaCpf.abrir.mutate({ pessoaId, operacao });
      const consultas = await api.credito.consultaCpf.consultarTodas.mutate({ id: d.dossieId, pessoaId });
      setResultado({ dossieId: d.dossieId, numero: d.numero, consultas });
      s.recarregar();
    }, "Consulta registrada no dossiê.");

  return (
    <>
      <div className="grupo-cartao">
        <h2>2. Consentimento e finalidade</h2>
        {sit.consentimentoAnaliseCredito === true ? (
          <p className="ccpf-aviso ok">
            <CheckCircle2 aria-hidden="true" size={18} /> Consentimento de análise de crédito vigente.
          </p>
        ) : (
          <p role="alert" className="ccpf-aviso restricao">
            <ShieldAlert aria-hidden="true" size={18} />{" "}
            {sit.consentimentoAnaliseCredito === false
              ? "Sem consentimento de análise de crédito: as fontes não serão consultadas. Registre o consentimento da pessoa (proposta ou ficha assinada) no Cliente 360."
              : "Não foi possível conferir o consentimento agora: as consultas ficarão bloqueadas."}{" "}
            <Link to={`/plataforma/cliente-360/${encodeURIComponent(pessoaId)}`}>Abrir no Cliente 360</Link>
          </p>
        )}
        {sit.dossies.length > 0 && (
          <p className="grupo-ajuda">
            Dossiês abertos:{" "}
            {sit.dossies.map((d, i) => (
              <span key={d.id}>
                {i > 0 && ", "}
                <Link to={`/plataforma/analise-credito?dossie=${encodeURIComponent(d.id)}`}>{d.numero}</Link>
              </span>
            ))}
          </p>
        )}
        <div className="grupo-form">
          <label className="inteiro">
            Finalidade da consulta
            <select value={operacao} onChange={(e) => setOperacao(e.target.value as Operacao)}>
              {FINALIDADES.map(([v, r]) => (
                <option key={v} value={v}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
        {ligadas.length ? (
          <div className="ccpf-plano">
            <p>
              <strong>{ligadas.length} fontes serão consultadas:</strong> {ligadas.map((f) => f.titulo).join(", ")}.
            </p>
            <p>
              Custo estimado: <strong>até {reais(custo)}</strong> por tabela pública
              {porContrato ? ` + ${porContrato} fonte(s) pelo valor do contrato` : ""}. Fonte já consultada dentro do
              prazo de cache não é cobrada de novo.
            </p>
          </div>
        ) : (
          <p className="grupo-ajuda">
            Nenhuma fonte automática está ligada neste servidor. Veja o painel de fontes abaixo.
          </p>
        )}
        {acao.avisos}
        <button
          type="button"
          className="plat-botao"
          disabled={acao.ocupado || !ligadas.length}
          onClick={() => void consultar()}
        >
          <FileSearch aria-hidden="true" /> {acao.ocupado ? "Consultando…" : "Consultar fontes ligadas"}
        </button>
      </div>
      <FontesDaPessoa
        pessoaId={pessoaId}
        operacao={operacao}
        consentiu={sit.consentimentoAnaliseCredito === true}
        aoRegistrar={(d, novas) =>
          setResultado((r) =>
            r && r.dossieId === d.dossieId
              ? { ...r, consultas: [...r.consultas.filter((c) => !novas.some((n) => n.tipo === c.tipo)), ...novas] }
              : { dossieId: d.dossieId, numero: d.numero, consultas: novas },
          )
        }
      />
      {resultado && <Resultado {...resultado} />}
    </>
  );
}

/** "12.345,67" ou "12345.67" → centavos; vazio → 0. */
function centavosDe(texto: string) {
  const limpo = texto.replace(/[^\d,.]/g, "");
  if (!limpo) return 0;
  const n = Number(limpo.includes(",") ? limpo.replace(/\./g, "").replace(",", ".") : limpo);
  return Number.isFinite(n) ? Math.round(n * 100) : Number.NaN;
}

const URL_REGISTRATO = "https://www.gov.br/pt-br/servicos/obter-relatorio-do-sistema-de-informacoes-de-credito-scr";
const URL_AUTENTICIDADE =
  "https://www.gov.br/pt-br/servicos/emitir-certidao-de-autenticidade-de-relatorio-emitidos-pelo-registrato";

type Dossie = { dossieId: string; numero: string };

function FontesDaPessoa({
  pessoaId,
  operacao,
  consentiu,
  aoRegistrar,
}: {
  pessoaId: string;
  operacao: Operacao;
  consentiu: boolean;
  aoRegistrar: (d: Dossie, consultas: Consulta[]) => void;
}) {
  const of = useCarregar(async () => api.credito.openFinance.situacao.query({ pessoaId }), [pessoaId]);
  const acaoOf = useAcao();
  const acaoScr = useAcao();
  const [link, setLink] = useState<{ url: string; expiraEm: string } | null>(null);
  const [scr, setScr] = useState({
    dataBase: "",
    aVencer: "",
    vencido: "",
    prejuizo: "",
    limite: "",
    instituicoes: "",
    codigo: "",
    conferido: false,
  });
  const campo = (k: keyof typeof scr) => (e: { target: { value: string } }) =>
    setScr((x) => ({ ...x, [k]: e.target.value }));

  const gerarLink = () =>
    acaoOf.executar(async () => {
      const d = await api.credito.consultaCpf.abrir.mutate({ pessoaId, operacao });
      const r = await api.credito.openFinance.criarLink.mutate({ pessoaId, dossieId: d.dossieId });
      setLink({ url: `${window.location.origin}/autorizar/open-finance#c=${r.codigo}`, expiraEm: r.expiraEm });
    }, "Link gerado. Envie pelo WhatsApp do atendimento; ele vale 72 horas e serve uma vez.");

  const lerOpenFinance = () =>
    acaoOf.executar(async () => {
      const d = await api.credito.consultaCpf.abrir.mutate({ pessoaId, operacao });
      const c = await api.credito.consultaCpf.consultarTodas.mutate({
        id: d.dossieId,
        pessoaId,
        tipos: ["open_finance"],
      });
      aoRegistrar(d, c);
    }, "Open Finance lido e registrado no dossiê.");

  const enviarExtrato = (arquivo: File) =>
    acaoOf.executar(async () => {
      if (arquivo.size > 3 * 1024 * 1024) throw new Error("Extrato grande demais: até 3 MB.");
      const arquivoBase64 = await base64DoArquivo(arquivo);
      const d = await api.credito.consultaCpf.abrir.mutate({ pessoaId, operacao });
      const c = await api.credito.consultaCpf.registrarExtrato.mutate({ id: d.dossieId, pessoaId, arquivoBase64 });
      aoRegistrar(d, [c]);
    }, "Extrato lido pelo motor próprio e registrado no dossiê. O arquivo não foi guardado.");

  const registrarScr = () =>
    acaoScr.executar(async () => {
      const valores = {
        aVencerCentavos: centavosDe(scr.aVencer),
        vencidoCentavos: centavosDe(scr.vencido),
        prejuizoCentavos: centavosDe(scr.prejuizo),
        limiteCentavos: centavosDe(scr.limite),
      };
      if (Object.values(valores).some(Number.isNaN)) throw new Error("Confira os valores em reais.");
      const d = await api.credito.consultaCpf.abrir.mutate({ pessoaId, operacao });
      const c = await api.credito.consultaCpf.registrarScr.mutate({
        id: d.dossieId,
        pessoaId,
        dataBase: scr.dataBase,
        ...valores,
        instituicoes: Number(scr.instituicoes || 0),
        ...(scr.codigo.trim() ? { codigoAutenticidade: scr.codigo.trim() } : {}),
        autenticidadeConferida: scr.conferido,
      });
      aoRegistrar(d, [c]);
    }, "Relatório do SCR registrado no dossiê.");

  return (
    <div className="grupo-cartao">
      <h2>3. O que depende da pessoa</h2>
      <p className="grupo-ajuda">
        Renda real, dívidas em banco e o SCR do Banco Central não têm consulta aberta para imobiliária: a própria pessoa
        envia ou autoriza. Tudo fica no mesmo dossiê, com trilha.
      </p>

      <div className="ccpf-bloco">
        <h3>Renda, dívidas e gastos no banco</h3>
        {!of.dados ? null : (
          <>
            <p className="grupo-ajuda">
              Motor próprio: a pessoa envia o <strong>extrato em OFX</strong> (todo banco exporta no internet banking) e
              lemos renda recorrente, estabilidade, parcelas, aluguel que já paga, cheque especial e devoluções. O
              arquivo é descartado; fica só o resumo.
              {of.dados.ligado
                ? ` Pelo mesmo link ela também pode conectar o banco pelo Open Finance (${of.dados.conexoes} banco(s) conectado(s)).`
                : " Conexão direta pelo Open Finance: desligada (precisa do contrato com a receptora)."}
            </p>
            {acaoOf.avisos}
            <div className="ccpf-acoes">
              <button
                type="button"
                className="plat-botao sec"
                disabled={acaoOf.ocupado || !of.dados.link || !consentiu}
                onClick={() => void gerarLink()}
              >
                Gerar link para a pessoa
              </button>
              <label className="plat-botao sec ccpf-arquivo">
                Recebi o extrato (.ofx)
                <input
                  type="file"
                  accept=".ofx,.OFX,application/x-ofx"
                  disabled={acaoOf.ocupado || !consentiu}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void enviarExtrato(f);
                  }}
                />
              </label>
              {of.dados.ligado && (
                <button
                  type="button"
                  className="plat-botao"
                  disabled={acaoOf.ocupado || !of.dados.conexoes || !consentiu}
                  onClick={() => void lerOpenFinance()}
                >
                  Ler Open Finance
                </button>
              )}
            </div>
            {!of.dados.link && <p className="grupo-ajuda">Link indisponível: o servidor está sem PAINEL_SEGREDO.</p>}
            {link && (
              <div className="ccpf-link">
                <input readOnly value={link.url} aria-label="Link para a pessoa" onFocus={(e) => e.target.select()} />
                <button
                  type="button"
                  className="plat-botao sec peq"
                  onClick={() => void navigator.clipboard?.writeText(link.url)}
                >
                  Copiar
                </button>
                <span className="grupo-ajuda">Vale até {dataHora(link.expiraEm)}.</span>
              </div>
            )}
          </>
        )}
      </div>

      <details className="ccpf-bloco">
        <summary>
          <h3>SCR do Banco Central pelo Registrato</h3>
        </summary>
        <p className="grupo-ajuda">
          Peça à pessoa o relatório <em>Empréstimos e Financiamentos (SCR)</em>, que ela emite de graça no{" "}
          <a href={URL_REGISTRATO} target="_blank" rel="noreferrer">
            Registrato (gov.br prata ou ouro)
          </a>
          . Registre os totais da data-base e confira o código no{" "}
          <a href={URL_AUTENTICIDADE} target="_blank" rel="noreferrer">
            serviço de autenticidade do Banco Central
          </a>
          . Instituições e contratos não são registrados aqui.
        </p>
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            void registrarScr();
          }}
        >
          <label>
            Data-base (mês)
            <input type="month" required value={scr.dataBase} onChange={campo("dataBase")} />
          </label>
          <label>
            Instituições
            <input inputMode="numeric" value={scr.instituicoes} onChange={campo("instituicoes")} placeholder="0" />
          </label>
          <label>
            A vencer (R$)
            <input inputMode="decimal" value={scr.aVencer} onChange={campo("aVencer")} placeholder="0,00" />
          </label>
          <label>
            Vencido (R$)
            <input inputMode="decimal" value={scr.vencido} onChange={campo("vencido")} placeholder="0,00" />
          </label>
          <label>
            Prejuízo (R$)
            <input inputMode="decimal" value={scr.prejuizo} onChange={campo("prejuizo")} placeholder="0,00" />
          </label>
          <label>
            Limite de crédito (R$)
            <input inputMode="decimal" value={scr.limite} onChange={campo("limite")} placeholder="0,00" />
          </label>
          <label className="inteiro">
            Código de autenticidade do relatório
            <input value={scr.codigo} onChange={campo("codigo")} maxLength={80} />
          </label>
          <label className="inteiro ccpf-check">
            <input
              type="checkbox"
              checked={scr.conferido}
              onChange={(e) => setScr((x) => ({ ...x, conferido: e.target.checked }))}
            />{" "}
            Conferi o código no Banco Central e o relatório é autêntico.
          </label>
          {acaoScr.avisos}
          <button type="submit" className="plat-botao" disabled={acaoScr.ocupado || !consentiu || !scr.dataBase}>
            Registrar SCR no dossiê
          </button>
        </form>
      </details>
    </div>
  );
}

const ICONE_NIVEL: Record<Nivel, string> = { ok: "●", info: "●", atencao: "▲", restricao: "■", nao_consultada: "○" };

function Selo({ nivel }: { nivel: Nivel }) {
  return (
    <span className={`ccpf-selo ${nivel}`}>
      <span aria-hidden="true">{ICONE_NIVEL[nivel]}</span> {ROTULO_NIVEL[nivel]}
    </span>
  );
}

function Resultado({ dossieId, numero, consultas }: { dossieId: string; numero: string; consultas: Consulta[] }) {
  const linhas = consultas.map((c) => ({ c, l: lerConsulta(c.tipo, c.situacao, c.resumo) as Leitura }));
  const conta = (n: Nivel) => linhas.filter((x) => x.l.nivel === n).length;
  const pior = piorNivel(linhas.map((x) => x.l));
  const ordem: Nivel[] = ["restricao", "atencao", "nao_consultada", "info", "ok"];
  const ordenadas = [...linhas].sort((a, b) => ordem.indexOf(a.l.nivel) - ordem.indexOf(b.l.nivel));
  const titulo: Record<Nivel, string> = {
    restricao: "Há restrição: a operação exige dupla aprovação ou deve ser suspensa.",
    atencao: "Há pontos de atenção para a mesa de crédito.",
    nao_consultada: "Parte das fontes não respondeu: o resultado está incompleto.",
    info: "Sem apontamento nas fontes consultadas.",
    ok: "Sem apontamento nas fontes consultadas.",
  };
  return (
    <div className="grupo-cartao" aria-live="polite">
      <h2>4. Resultado · dossiê {numero}</h2>
      {consultas.length === 0 ? (
        <Vazio>Nenhuma fonte consultada.</Vazio>
      ) : (
        <>
          <div className={`ccpf-resumo ${pior}`}>
            <p className="ccpf-resumo-titulo">{titulo[pior]}</p>
            <ul className="ccpf-contagem">
              {(["restricao", "atencao", "nao_consultada", "ok"] as Nivel[]).map((n) => (
                <li key={n}>
                  <strong>{n === "ok" ? conta("ok") + conta("info") : conta(n)}</strong> {ROTULO_NIVEL[n].toLowerCase()}
                </li>
              ))}
            </ul>
            <p>
              A decisão é da mesa, na{" "}
              <Link to={`/plataforma/analise-credito?dossie=${encodeURIComponent(dossieId)}`}>Análise de Crédito</Link>{" "}
              (renda, capacidade, documentos e parecer).
            </p>
          </div>
          <div className="cred-rolagem">
            <table className="cred-tabela ccpf-tabela">
              <thead>
                <tr>
                  <th scope="col">Fonte</th>
                  <th scope="col">Situação</th>
                  <th scope="col">O que a fonte respondeu</th>
                  <th scope="col">Consultado em</th>
                </tr>
              </thead>
              <tbody>
                {ordenadas.map(({ c, l }) => (
                  <tr key={c.id}>
                    <th scope="row">{NOME_CONSULTA[c.tipo]}</th>
                    <td>
                      <Selo nivel={l.nivel} />
                    </td>
                    <td>
                      {l.frase}
                      {c.resumo && c.situacao === "realizada" && (
                        <details className="ccpf-detalhes">
                          <summary>Detalhes e fonte</summary>
                          <dl>
                            {Object.entries(c.resumo)
                              .filter(([k]) => !["fonte", "consultadoEm"].includes(k))
                              .map(([k, v]) => (
                                <div key={k}>
                                  <dt>{ROTULO_RESUMO[k] ?? k}</dt>
                                  <dd>
                                    {/(Em|Ate)$/.test(k) && typeof v === "string" ? dataCurta(v) : valorResumo(k, v)}
                                  </dd>
                                </div>
                              ))}
                          </dl>
                          {c.fonte && <p>Fonte: {c.fonte}</p>}
                        </details>
                      )}
                    </td>
                    <td>{dataHora(c.em)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function PainelFontes() {
  const f = useCarregar(async () => api.credito.fontes.catalogo.query(), []);
  if (f.erro) return <Erro mensagem={f.erro} tentar={f.recarregar} />;
  if (!f.dados) return <Carregando texto="Carregando fontes…" />;
  return (
    <div className="grupo-cartao">
      <h2>Fontes deste servidor</h2>
      <p className="grupo-ajuda">
        Fonte desligada não é consultada e aparece como desligada. Para ligar, a administração grava a chave do
        fornecedor no Secret Manager (nomes na coluna "Como ligar").
      </p>
      <div className="cred-rolagem">
        <table className="cred-tabela">
          <thead>
            <tr>
              <th scope="col">Fonte</th>
              <th scope="col">Situação</th>
              <th scope="col">Fornecedor</th>
              <th scope="col">Custo de referência</th>
              <th scope="col">Cache</th>
              <th scope="col">Uso no mês</th>
              <th scope="col">Como ligar</th>
            </tr>
          </thead>
          <tbody>
            {[...f.dados]
              .sort((a, b) => Number(b.ligada) - Number(a.ligada))
              .map((x) => (
                <tr key={x.tipo}>
                  <th scope="row">
                    {x.titulo}
                    <br />
                    <small>{x.oQueConsulta}</small>
                  </th>
                  <td>
                    <span className={`ccpf-selo ${x.ligada ? "ok" : x.manual ? "info" : "nao_consultada"}`}>
                      {x.ligada ? "Ligada" : x.manual ? "Manual" : "Desligada"}
                    </span>
                  </td>
                  <td>{x.fornecedor}</td>
                  <td>{x.custoReferencia}</td>
                  <td>{x.cacheDias ? `${x.cacheDias} dia(s)` : "—"}</td>
                  <td>
                    {x.usoNoMes.realizadas} consulta(s)
                    {x.usoNoMes.erros ? `, ${x.usoNoMes.erros} erro(s)` : ""}
                  </td>
                  <td>
                    <small>{x.liga}</small>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
