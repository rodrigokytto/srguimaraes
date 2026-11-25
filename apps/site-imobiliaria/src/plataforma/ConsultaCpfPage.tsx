/**
 * Consulta CPF: porta de entrada da equipe para consultar uma pessoa.
 *
 * Não há consulta solta: tudo acontece dentro de um dossiê da mesa de crédito, com consentimento `analise_credito`
 * do titular, trilha de quem consultou e fontes oficiais ou contratadas. Fonte desligada aparece como desligada e
 * consulta bloqueada aparece como bloqueada; nada vira "nada consta" sem resposta da fonte.
 */
import { CheckCircle2, CircleSlash, FileSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataHora, useAcao, Vazio } from "./credito-comum";
import { NOME_CONSULTA, ROTULO_RESUMO, valorResumo } from "./credito-rotulos";
import "./grupo.css";
import "./analise-credito.css";

type Situacao = Awaited<ReturnType<typeof api.credito.consultaCpf.situacao.query>>;
type Consulta = Awaited<ReturnType<typeof api.credito.consultaCpf.consultarTodas.mutate>>[number];
type Operacao = Parameters<typeof api.credito.consultaCpf.abrir.mutate>[0]["operacao"];

const FINALIDADES: [Operacao, string][] = [
  ["locacao_fiador", "Locação (inquilino ou fiador)"],
  ["financiamento_imobiliario", "Compra com financiamento"],
  ["venda_planta", "Compra na planta (construtora)"],
  ["crediario_otica", "Crediário da ótica"],
];

const ROTULO_SITUACAO: Record<Consulta["situacao"], string> = {
  realizada: "Consultada",
  bloqueada_sem_consentimento: "Bloqueada: sem consentimento",
  bloqueada_fonte_desconectada: "Fonte desligada neste servidor",
  erro: "Erro na fonte",
};

export default function ConsultaCpfPage() {
  const [pessoaId, setPessoaId] = useState("");
  return (
    <section className="grupo-pagina" aria-labelledby="titulo-consulta-cpf">
      <header className="grupo-topo">
        <h1 id="titulo-consulta-cpf">
          <ShieldCheck aria-hidden="true" /> Consulta CPF
        </h1>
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
          <p className="cred-ok">
            <CheckCircle2 aria-hidden="true" /> Consentimento de análise de crédito vigente.
          </p>
        ) : (
          <p role="alert" className="grupo-erro">
            <ShieldAlert aria-hidden="true" />{" "}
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
        <p className="grupo-ajuda">
          {ligadas.length
            ? `Serão consultadas ${ligadas.length} fonte(s) ligada(s): ${ligadas.map((f) => f.titulo).join(", ")}. Fontes pagas cobram por consulta; o resultado fica em cache e reabrir não paga de novo.`
            : "Nenhuma fonte automática está ligada neste servidor. Veja o painel de fontes abaixo."}
        </p>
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
      {resultado && <Resultado {...resultado} />}
    </>
  );
}

function Resultado({ dossieId, numero, consultas }: { dossieId: string; numero: string; consultas: Consulta[] }) {
  return (
    <div className="grupo-cartao" aria-live="polite">
      <h2>3. Resultado · dossiê {numero}</h2>
      <p className="grupo-ajuda">
        Cada linha mostra a resposta da fonte, com data. A análise (restrições, alertas, capacidade e decisão) fica na{" "}
        <Link to={`/plataforma/analise-credito?dossie=${encodeURIComponent(dossieId)}`}>Análise de Crédito</Link>.
      </p>
      {consultas.length === 0 ? (
        <Vazio>Nenhuma fonte consultada.</Vazio>
      ) : (
        <ul className="cred-lista-simples">
          {consultas.map((c) => (
            <li key={c.id}>
              <strong>{NOME_CONSULTA[c.tipo]}</strong>{" "}
              <span className={`cred-selo ${c.situacao === "realizada" ? "ok" : "atencao"}`}>
                {c.situacao === "realizada" ? <CheckCircle2 aria-hidden="true" /> : <CircleSlash aria-hidden="true" />}{" "}
                {ROTULO_SITUACAO[c.situacao]}
              </span>
              {c.resumo && (
                <dl className="cred-indicadores">
                  {Object.entries(c.resumo)
                    .filter(([k]) => k !== "fonte")
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{ROTULO_RESUMO[k] ?? k}</dt>
                        <dd>{k.endsWith("Em") && typeof v === "string" ? dataHora(v) : valorResumo(k, v)}</dd>
                      </div>
                    ))}
                </dl>
              )}
              {c.fonte && <p className="grupo-ajuda">Fonte: {c.fonte}</p>}
            </li>
          ))}
        </ul>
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
            {f.dados.map((x) => (
              <tr key={x.tipo}>
                <th scope="row">
                  {x.titulo}
                  <br />
                  <small>{x.oQueConsulta}</small>
                </th>
                <td>{x.ligada ? "Ligada" : x.manual ? "Manual" : "Desligada"}</td>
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
