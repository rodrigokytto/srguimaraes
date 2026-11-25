import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { ConectarBancoPluggy } from "./ConectarBancoPluggy";
import "./PerfilTerritorial.css";

/** Texto mostrado à pessoa e gravado como prova no consentimento `perfil_consumo`. */
export const TEXTO_CONSENTIMENTO_CONSUMO =
  "Autorizo o grupo a ler pelo Open Finance as categorias dos meus gastos dos últimos 3 meses para personalizar atendimento e ofertas. Só são guardados totais por categoria; saúde, doações, apostas e dados de crédito ficam de fora. Posso revogar quando quiser.";

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function RegistrarConsentimento({ pessoaId, aoRegistrar }: { pessoaId: string; aoRegistrar: () => void }) {
  const [confirmou, setConfirmou] = useState(false);
  const [canal, setCanal] = useState("presencial");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function registrar() {
    setOcupado(true);
    setErro("");
    try {
      await api.core.consentimentos.registrar.mutate({
        pessoaId,
        finalidade: "perfil_consumo",
        baseLegal: "consentimento",
        canal,
        textoApresentado: TEXTO_CONSENTIMENTO_CONSUMO,
      });
      aoRegistrar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <fieldset className="territorio-consentimento">
      <legend>Autorização da pessoa</legend>
      <blockquote>{TEXTO_CONSENTIMENTO_CONSUMO}</blockquote>
      <label>
        Canal{" "}
        <select value={canal} onChange={(e) => setCanal(e.target.value)}>
          <option value="presencial">Presencial</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="email">E-mail</option>
          <option value="telefone">Telefone</option>
        </select>
      </label>
      <label>
        <input type="checkbox" checked={confirmou} onChange={(e) => setConfirmou(e.target.checked)} /> A pessoa leu este
        texto e autorizou
      </label>
      <button
        type="button"
        className="plat-botao sec peq"
        disabled={!confirmou || ocupado}
        onClick={() => void registrar()}
      >
        Registrar autorização
      </button>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
    </fieldset>
  );
}

/** Perfil de consumo pelo Open Finance: só com permissão `credito.consumo` e consentimento `perfil_consumo`. */
export function PerfilConsumoOpenFinance({ pessoaId }: { pessoaId: string }) {
  const ambiente = useAmbiente();
  const pode = temPermissao(ambiente, "credito.consumo");
  const r = useCarregar(
    () => (pode ? api.credito.consumo.obter.query({ pessoaId }) : Promise.resolve(null)),
    [pode, pessoaId],
  );
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  if (!pode) return null;
  // Módulo de crédito desligado ou fora do ar: aviso curto, sem a mensagem técnica.
  if (r.erro) return <p className="c360-vazio">Perfil de consumo (Open Finance) indisponível agora.</p>;
  if (!r.dados) return <p className="c360-vazio">Carregando perfil de consumo…</p>;
  const d = r.dados;

  async function atualizar() {
    setAtualizando(true);
    setErro("");
    try {
      await api.credito.consumo.atualizar.mutate({ pessoaId });
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setAtualizando(false);
    }
  }
  const conectar = (
    <ConectarBancoPluggy
      gerarToken={() => api.credito.consumo.tokenConexao.mutate({ pessoaId })}
      vincular={(itemId) => api.credito.consumo.vincular.mutate({ pessoaId, itemId })}
      aoConectar={r.recarregar}
    />
  );

  return (
    <section className="territorio-perfil" aria-label="Perfil de consumo (Open Finance)">
      <header className="territorio-cabecalho">
        <h4>Perfil de consumo (Open Finance)</h4>
        {d.perfil && (
          <span className="territorio-nivel">
            {d.perfil.receptora} · {d.perfil.instituicoes.join(", ")} · lido em{" "}
            {new Date(d.perfil.consultadoEm).toLocaleDateString("pt-BR")}
          </span>
        )}
      </header>

      {d.situacao === "desligado" && (
        <p className="c360-vazio">
          Open Finance não contratado: ligue a Pluggy (PLUGGY_CLIENT_ID e PLUGGY_CLIENT_SECRET no Secret Manager).
        </p>
      )}

      {d.situacao === "sem_consentimento" && (
        <>
          <p className="c360-vazio">
            Sem autorização da pessoa para perfil de consumo. É uma autorização própria, separada da de crédito.
          </p>
          {temPermissao(ambiente, "core.consentimento.registrar") && (
            <RegistrarConsentimento pessoaId={pessoaId} aoRegistrar={r.recarregar} />
          )}
        </>
      )}

      {d.situacao === "sem_conexao" && (
        <>
          <p className="c360-vazio">Autorização registrada. Falta a pessoa conectar o banco no Pluggy Connect.</p>
          {conectar}
        </>
      )}

      {d.situacao === "pronto" && !d.perfil && (
        <button type="button" className="plat-botao peq" disabled={atualizando} onClick={() => void atualizar()}>
          {atualizando ? "Lendo os últimos 3 meses…" : "Ler perfil de consumo"}
        </button>
      )}

      {d.perfil && (
        <>
          <dl className="territorio-numeros">
            <div>
              <dt>Consumo médio por mês</dt>
              <dd>{reais(d.perfil.gastoMensalCentavos)}</dd>
            </div>
            <div>
              <dt>Aluguel médio</dt>
              <dd>{d.perfil.aluguelMensalCentavos ? reais(d.perfil.aluguelMensalCentavos) : "Não paga pela conta"}</dd>
            </div>
            <div>
              <dt>Período</dt>
              <dd>{d.perfil.meses} meses</dd>
            </div>
          </dl>
          <ul className="consumo-barras">
            {d.perfil.grupos.map((g) => (
              <li key={g.grupo}>
                <span className="consumo-rotulo">{g.rotulo}</span>
                <span className="consumo-trilho" aria-hidden="true">
                  <span className="consumo-barra" style={{ width: `${Math.max(2, g.percentual)}%` }} />
                </span>
                <span className="consumo-valor">
                  {g.percentual.toLocaleString("pt-BR")}% · {reais(g.mensalCentavos)}/mês
                </span>
              </li>
            ))}
          </ul>
          <ul className="territorio-leitura">
            {d.perfil.leitura.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
          <div className="consumo-acoes">
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={atualizando}
              onClick={() => void atualizar()}
            >
              {atualizando ? "Atualizando…" : "Atualizar"}
            </button>
            {conectar}
          </div>
        </>
      )}

      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <p className="territorio-aviso">{d.aviso}</p>
    </section>
  );
}
