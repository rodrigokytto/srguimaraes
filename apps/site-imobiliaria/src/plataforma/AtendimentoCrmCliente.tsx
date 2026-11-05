import { useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AndamentosCreditoCliente } from "./AndamentosCreditoCliente";
import { Carregando, Erro } from "./comum";

export default function AtendimentoCrmCliente({ pessoa, atualizado }: { pessoa: string; atualizado: () => void }) {
  const r = useCarregar(() => api.crm.fichas.empresasAtendimento.query({ pessoaId: pessoa }), [pessoa]);
  const [selecionada, selecionar] = useState("");
  const [motivo, setMotivo] = useState("");
  const [confirmado, confirmar] = useState(false);
  const [ocupado, ocupar] = useState(false);
  const [erro, setErro] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando atendimentos disponíveis…" />;
  const empresa = r.dados.find((e) => e.id === selecionada) ?? r.dados[0];
  return (
    <section className="grupo-cartao" aria-label="Atendimento no CRM">
      <h3>Atendimento no CRM</h3>
      <p>
        Registre o objetivo, preferências, orçamento informado, responsável, próxima ação e prazo. Histórico e anexos
        ficam na mesma ficha.
      </p>
      {!empresa ? (
        <p>Nenhum atendimento disponível para seu perfil. Solicite acesso à administração.</p>
      ) : (
        <>
          <label>
            Área do atendimento
            <select
              value={empresa.id}
              disabled={ocupado}
              onChange={(e) => {
                selecionar(e.target.value);
                setErro("");
                confirmar(false);
              }}
            >
              {r.dados.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.origem === "imobiliaria" ? "Imobiliária" : "Construtora"}
                </option>
              ))}
            </select>
          </label>
          {empresa.vinculada ? (
            <>
              <Link className="plat-botao" to={`?aba=ficha&empresa=${empresa.id}`}>
                Abrir CRM e registrar ação
              </Link>
              <AndamentosCreditoCliente key={empresa.id} pessoa={pessoa} empresa={empresa.id} />
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (ocupado || !confirmado) return;
                ocupar(true);
                setErro("");
                try {
                  await api.crm.fichas.iniciarAtendimento.mutate({
                    pessoaId: pessoa,
                    empresaId: empresa.id,
                    motivo,
                    solicitadoPeloCliente: true,
                  });
                  atualizado();
                  r.recarregar();
                } catch (e) {
                  setErro(mensagemErro(e));
                } finally {
                  ocupar(false);
                }
              }}
            >
              <p>Este cadastro ainda não possui atendimento nesta área.</p>
              {empresa.podeIncluir ? (
                <fieldset disabled={ocupado}>
                  <legend>Incluir no CRM</legend>
                  <label>
                    Motivo e contexto da solicitação
                    <textarea
                      required
                      minLength={10}
                      maxLength={300}
                      value={motivo}
                      onChange={(e) => setMotivo(e.target.value)}
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      required
                      checked={confirmado}
                      onChange={(e) => confirmar(e.target.checked)}
                    />{" "}
                    Confirmo que o cliente solicitou este atendimento.
                  </label>
                  <p>
                    A inclusão mantém a mesma pessoa. Contatos e autorizações devem ser conferidos no atendimento; não
                    há envio de mensagens.
                  </p>
                  <button className="plat-botao" type="submit" disabled={!confirmado}>
                    {ocupado ? "Incluindo…" : "Incluir no CRM"}
                  </button>
                </fieldset>
              ) : (
                <p>
                  Seu perfil permite consulta. A inclusão deve ser feita por uma pessoa autorizada a cadastrar clientes.
                </p>
              )}
            </form>
          )}
          {erro && <p role="alert">{erro}</p>}
        </>
      )}
    </section>
  );
}
