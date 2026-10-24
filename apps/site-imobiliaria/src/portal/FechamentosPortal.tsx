import { useCallback, useEffect, useId, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { moeda, type ResumoPortal } from "./api";
import { Formulario, Vazio } from "./comum";

type Oportunidades = Awaited<ReturnType<typeof api.crm.fechamento.listar.query>>;
type Fechamento = Awaited<ReturnType<typeof api.crm.fechamento.resumo.query>>;

export default function FechamentosPortal({
  portal,
  aoCriarCliente,
}: {
  portal: ResumoPortal;
  aoCriarCliente: (dados: { nome: string; login: string; papel: string; pessoaId: string }) => Promise<void>;
}) {
  const ambiente = useAmbiente();
  const seletorId = useId();
  const ler = temPermissao(ambiente, "crm.ler");
  const gravar = temPermissao(ambiente, "crm.oportunidade.gravar");
  const financeiro = temPermissao(ambiente, "portal.financeiro");
  const [itens, setItens] = useState<Oportunidades>([]);
  const [selecionada, setSelecionada] = useState("");
  const [resumo, setResumo] = useState<Fechamento>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(
    async (signal?: AbortSignal) => {
      const r = await api.crm.fechamento.listar.query({ empresaId: portal.empresaId }, { signal });
      if (!signal?.aborted) setItens(r);
    },
    [portal.empresaId],
  );
  useEffect(() => {
    if (!ler) return;
    const c = new AbortController();
    carregar(c.signal).catch((e) => {
      if (!c.signal.aborted) setErro(mensagemErro(e));
    });
    return () => c.abort();
  }, [ler, carregar]);
  async function consultar(id: string) {
    setSelecionada(id);
    setResumo(null);
    setErro("");
    setAviso("");
    if (!id || !financeiro) return;
    setOcupado(true);
    try {
      setResumo(await api.crm.fechamento.resumo.query({ oportunidadeId: id }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const oportunidade = itens.find((o) => o.id === selecionada);
  return (
    <section className="portal-card" aria-label="Fechamentos comerciais">
      <h2>Da oportunidade ao contrato e à receita</h2>
      <p>
        O vínculo não assina o contrato nem marca o negócio como ganho. A receita exibida considera somente comissão ou
        taxa liquidada, descontados os estornos; repasses a terceiros ficam fora.
      </p>
      {!ler ? (
        <Vazio>Seu perfil não permite consultar o CRM.</Vazio>
      ) : (
        <>
          {erro && (
            <p className="portal-erro" role="alert">
              {erro}
            </p>
          )}
          {aviso && <p role="status">{aviso}</p>}
          <label htmlFor={seletorId}>Oportunidade comercial</label>
          <select
            id={seletorId}
            value={selecionada}
            disabled={ocupado}
            onChange={(e) => void consultar(e.target.value)}
          >
            <option value="">Selecione</option>
            {itens.map((o) => (
              <option value={o.id} key={o.id}>
                {o.titulo} · {new Date(o.criadoEm).toLocaleString("pt-BR")} · {o.etapa}
                {o.contratoId ? " · contrato vinculado" : ""}
              </option>
            ))}
          </select>
          {!itens.length && (
            <Vazio>
              Nenhuma oportunidade nesta empresa. Os pedidos identificados no site alimentam o CRM; confira o cadastro e
              o processamento antes de vincular.
            </Vazio>
          )}
          {ocupado && <p role="status">Consultando fechamento…</p>}
          {oportunidade && (
            <>
              <a className="portal-link" href={`/plataforma/cliente-360/${oportunidade.pessoaId}`}>
                Conferir pessoa e histórico no Cliente 360
              </a>
              <p>{oportunidade.contratoId ? "Contrato vinculado." : "Ainda sem vínculo contratual."}</p>
              {temPermissao(ambiente, "portal.gerenciar") &&
                !portal.clientes.some((c) => c.pessoaId === oportunidade.pessoaId) && (
                  <details>
                    <summary>Criar acesso do cliente desta oportunidade</summary>
                    <p>
                      Confira a identidade no Cliente 360 antes de criar o acesso. O vínculo usa a pessoa já
                      identificada na oportunidade, sem deduzir identidade por telefone.
                    </p>
                    <Formulario
                      campos={[
                        { nome: "nome", rotulo: "Nome conferido do cliente", min: 2, max: 200 },
                        { nome: "login", rotulo: "Login do novo acesso", min: 3, max: 100 },
                        {
                          nome: "papel",
                          rotulo: "Relacionamento com a empresa",
                          tipo: "select",
                          opcoes: [
                            { valor: "comprador", rotulo: "Comprador" },
                            { valor: "locatario", rotulo: "Locatário" },
                            { valor: "proprietario", rotulo: "Proprietário" },
                            { valor: "cliente", rotulo: "Cliente" },
                          ],
                        },
                      ]}
                      botao="Gerar acesso vinculado à oportunidade"
                      enviar={async (f) => {
                        await aoCriarCliente({
                          nome: String(f.get("nome")),
                          login: String(f.get("login")),
                          papel: String(f.get("papel")),
                          pessoaId: oportunidade.pessoaId,
                        });
                        setAviso("Acesso criado. Entregue o código por canal privado depois de conferir a identidade.");
                      }}
                    />
                  </details>
                )}
              {!oportunidade.contratoId && gravar && (
                <Formulario
                  limparAoEnviar={false}
                  campos={[
                    {
                      nome: "contratoId",
                      rotulo: "Contrato da mesma pessoa e empresa",
                      tipo: "select",
                      opcoes: portal.contratos.map((c) => ({
                        valor: c.id,
                        rotulo: `${c.referencia} · ${portal.clientes.find((x) => x.id === c.clienteId)?.nome ?? "Cliente"}`,
                      })),
                    },
                  ]}
                  botao="Vincular oportunidade ao contrato"
                  enviar={async (f) => {
                    await api.crm.fechamento.vincular.mutate({
                      oportunidadeId: oportunidade.id,
                      contratoId: String(f.get("contratoId")),
                    });
                    await carregar();
                    await consultar(oportunidade.id);
                    setAviso("Vínculo registrado. Confira a confirmação do contrato e os recebimentos.");
                  }}
                />
              )}
              {financeiro && oportunidade.contratoId && !ocupado && (
                <>
                  {resumo ? (
                    <dl>
                      <dt>Confirmação administrativa</dt>
                      <dd>{resumo.confirmado ? "Registrada" : "Pendente"}</dd>
                      <dt>Receita líquida liquidada</dt>
                      <dd>{moeda(resumo.receitaLiquidaCentavos)}</dd>
                    </dl>
                  ) : (
                    <p>Contrato indisponível para consulta. Confira o vínculo cadastral e suas permissões.</p>
                  )}
                  <button
                    type="button"
                    className="portal-botao secundario"
                    onClick={() => void consultar(oportunidade.id)}
                  >
                    Atualizar fechamento
                  </button>
                </>
              )}
              {!financeiro && <p>O valor da receita exige permissão financeira.</p>}
            </>
          )}
          <p>
            Até 200 oportunidades mais recentes da empresa. Pessoas legadas precisam de vínculo canônico revisado;
            telefone parecido não basta para vincular.
          </p>
        </>
      )}
    </section>
  );
}
