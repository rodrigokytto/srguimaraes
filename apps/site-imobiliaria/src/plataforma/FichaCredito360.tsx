/**
 * Ficha de crédito 360 na Consulta CPF: o que já foi consultado nos dossiês da pessoa, por assunto, com fonte,
 * data, validade e base legal. Também registra a Pesquisa Nacional de Bens (ONR) e gera o link de Open Finance.
 * Interesses e compras no grupo ficam no Cliente 360 (dados próprios, com consentimento por finalidade).
 */
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { dataHora, useAcao } from "./credito-comum";
import { ROTULO_RESUMO, valorResumo } from "./credito-rotulos";

type Ficha = Awaited<ReturnType<typeof api.credito.ficha.obter.query>>;
type Bloco = Ficha["blocos"][number];

const SITUACAO: Record<Bloco["situacao"], [string, "ok" | "atencao" | "ruim" | ""]> = {
  atualizado: ["Atualizado", "ok"],
  desatualizado: ["Desatualizado: consulte de novo", "atencao"],
  nao_consultado: ["Não consultado", ""],
  sem_consentimento: ["Sem consentimento", "atencao"],
  fonte_desligada: ["Fonte não contratada", ""],
  erro: ["Falhou na última consulta", "ruim"],
  fora_da_politica: ["Não coletado (política LGPD)", ""],
};
const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");

function BlocoFicha({ b }: { b: Bloco }) {
  const [rotulo, tom] = SITUACAO[b.situacao];
  return (
    <li className="ficha360-bloco">
      <div className="grupo-topo">
        <strong>{b.titulo}</strong>
        <span className={`cred-selo ${tom}`}>{rotulo}</span>
      </div>
      {b.dados && (
        <ul className="cred-lista-simples">
          {Object.entries(b.dados)
            .filter(([k]) => k !== "fonte" && k !== "doCache")
            .map(([k, v]) => (
              <li key={k}>
                {ROTULO_RESUMO[k] ?? k}: <strong>{valorResumo(k, v)}</strong>
              </li>
            ))}
        </ul>
      )}
      <p className="grupo-ajuda">
        {b.fonte ? `Fonte: ${b.fonte}` : ""}
        {b.em ? ` · ${dataHora(b.em)}` : ""}
        {b.validadeDias ? ` · validade ${b.validadeDias} dias` : ""}
        {b.dossie && (
          <>
            {" · "}
            <Link to={`/plataforma/analise-credito?dossie=${b.dossie.id}`}>dossiê {b.dossie.numero}</Link>
          </>
        )}
      </p>
      {b.situacao !== "atualizado" && <p className="grupo-ajuda">Como obter: {b.comoObter}</p>}
      <details>
        <summary>Base legal</summary>
        <p className="grupo-ajuda">{b.baseLegal}</p>
      </details>
    </li>
  );
}

function RegistrarPatrimonio({ pessoaId, aoSalvar }: { pessoaId: string; aoSalvar: () => void }) {
  const acao = useAcao();
  const [protocolo, setProtocolo] = useState("");
  const [data, setData] = useState("");
  const [ufs, setUfs] = useState<string[]>(["MT"]);
  const [ocorrencias, setOcorrencias] = useState("0");
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    void acao
      .executar(
        () =>
          api.credito.patrimonio.registrar.mutate({
            pessoaId,
            protocolo,
            pesquisadoEm: data,
            ufsPesquisadas: ufs,
            ocorrencias: Number(ocorrencias) || 0,
          }),
        'Pesquisa registrada. Ela aparece no dossiê pela consulta "Imóveis no registro (ONR)".',
      )
      .then((ok) => ok && aoSalvar());
  };
  return (
    <details>
      <summary>Registrar Pesquisa Nacional de Bens (ONR)</summary>
      <p className="grupo-ajuda">
        Faça a pesquisa no{" "}
        <a href="https://ridigital.org.br/" target="_blank" rel="noopener noreferrer">
          RI Digital
        </a>{" "}
        (paga por UF), anexe o comprovante na central de documentos e registre aqui. Ocorrência não prova propriedade:
        confirme com a certidão de matrícula.
      </p>
      {acao.avisos}
      <form className="grupo-form" onSubmit={salvar}>
        <label>
          Protocolo
          <input value={protocolo} onChange={(e) => setProtocolo(e.target.value)} maxLength={60} required />
        </label>
        <label>
          Pesquisado em
          <input type="date" value={data} onChange={(e) => setData(e.target.value)} required />
        </label>
        <label>
          UFs pesquisadas
          <select
            multiple
            value={ufs}
            onChange={(e) => setUfs([...e.target.selectedOptions].map((o) => o.value))}
            size={4}
          >
            {UFS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <label>
          Ocorrências
          <input
            inputMode="numeric"
            value={ocorrencias}
            onChange={(e) => setOcorrencias(e.target.value.replace(/\D/g, ""))}
          />
        </label>
        <button className="plat-botao peq" type="submit" disabled={acao.ocupado || !protocolo || !data || !ufs.length}>
          Registrar pesquisa
        </button>
      </form>
    </details>
  );
}

function ConectarOpenFinance({ pessoaId }: { pessoaId: string }) {
  const sit = useCarregar(async () => api.credito.openFinance.situacao.query({ pessoaId }), [pessoaId]);
  const acao = useAcao();
  const [token, setToken] = useState<string | null>(null);
  if (!sit.dados) return null;
  if (!sit.dados.ligado)
    return (
      <p className="grupo-ajuda">
        Open Finance não contratado: renda real, dívidas em banco, investimentos e perfil de gastos só chegam por uma
        receptora autorizada (ex.: Pluggy), com autorização da pessoa no app do banco.
      </p>
    );
  return (
    <div>
      <p className="grupo-ajuda">
        Open Finance: {sit.dados.conexoes} conexão(ões) ativa(s). A pessoa autoriza no app do banco e pode revogar a
        qualquer momento.
      </p>
      {acao.avisos}
      <button
        type="button"
        className="plat-botao sec peq"
        disabled={acao.ocupado}
        onClick={() =>
          void acao.executar(async () => {
            const r = await api.credito.openFinance.tokenConexao.mutate({ pessoaId });
            setToken(r.token);
          }, "Token gerado: abra o Pluggy Connect com a pessoa.")
        }
      >
        Gerar autorização de Open Finance
      </button>
      {token && (
        <p className="grupo-ajuda">
          Token válido por 30 minutos, para o widget Pluggy Connect. Não envie por canal aberto; use na tela de
          atendimento com a pessoa.
        </p>
      )}
    </div>
  );
}

export default function FichaCredito360({ pessoaId }: { pessoaId: string }) {
  const ficha = useCarregar(async () => api.credito.ficha.obter.query({ pessoaId }), [pessoaId]);
  if (ficha.erro) return <Erro mensagem={ficha.erro} tentar={ficha.recarregar} />;
  if (!ficha.dados) return <Carregando texto="Montando a ficha de crédito…" />;
  const f = ficha.dados;
  return (
    <section className="grupo-cartao" aria-label="Ficha de crédito 360">
      <h2>Ficha de crédito 360</h2>
      <p className="grupo-ajuda">
        {f.completude.comDado} de {f.completude.total} assuntos com dado. {f.aviso}{" "}
        <Link to={`/plataforma/cliente-360/${pessoaId}`}>Interesses, compras e atendimento no Cliente 360</Link>.
      </p>
      <ul className="ficha360-lista">
        {f.blocos.map((b) => (
          <BlocoFicha key={b.chave} b={b} />
        ))}
      </ul>
      <ConectarOpenFinance pessoaId={pessoaId} />
      <RegistrarPatrimonio pessoaId={pessoaId} aoSalvar={ficha.recarregar} />
    </section>
  );
}
