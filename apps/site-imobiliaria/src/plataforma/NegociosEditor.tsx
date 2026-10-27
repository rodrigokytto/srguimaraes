import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { hojeLocal } from "../painel/gestao/operacao";
import { type AcaoNegocio, dinheiroNegocio, ETAPAS_NEGOCIO, type Negocio, type PainelNegocios } from "./negocios-tipos";

const valor = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const centavos = (f: FormData, k: string) => Math.round(Number(f.get(k) ?? 0) * 100);
const hoje = hojeLocal;
function Dinheiro({
  nome,
  rotulo,
  padrao = 0,
  obrigatorio = true,
}: {
  nome: string;
  rotulo: string;
  padrao?: number;
  obrigatorio?: boolean;
}) {
  return (
    <label>
      {rotulo}
      <input
        name={nome}
        type="number"
        step="0.01"
        min="0"
        max="10000000000"
        required={obrigatorio}
        defaultValue={padrao / 100}
      />
    </label>
  );
}
function Evidencia({ rotulo = "Evidência da conferência", min = 10 }: { rotulo?: string; min?: number }) {
  return (
    <label className="inteiro">
      {rotulo}
      <textarea
        name="evidencia"
        required
        minLength={min}
        maxLength={500}
        placeholder="Indique documento ou registro interno e o que foi conferido. Evite dados pessoais desnecessários."
      />
    </label>
  );
}
export function NegocioEditor({
  painel: d,
  negocio: n,
  ocupado,
  acao,
  fechar,
}: {
  painel: PainelNegocios;
  negocio?: Negocio;
  ocupado: boolean;
  acao: AcaoNegocio;
  fechar: () => void;
}) {
  const cabecalho = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    cabecalho.current?.focus();
  }, []);
  const [aba, setAba] = useState("detalhes");
  const tentativa = useRef({ chave: crypto.randomUUID(), em: new Date().toISOString() });
  const [frente, setFrente] = useState(d.frentes[0]?.chave ?? "");
  const [modo, setModo] = useState("manual");
  const [tipoMovimento, setTipoMovimento] = useState("recebimento");
  const podeEditar = d.podeGravar && (!n?.responsavelId || n.responsavelId === d.usuarioId || d.podeGerenciar);
  if (!n)
    return (
      <section className="grupo-cartao negocios-editor" aria-label="Registrar oportunidade">
        <div className="grupo-topo">
          <h2 ref={cabecalho} tabIndex={-1}>
            Registrar oportunidade com evidência
          </h2>
          <button type="button" className="plat-botao sec" onClick={fechar}>
            Fechar editor
          </button>
        </div>
        <p>
          Use para estudos territoriais, obras privadas, atendimento empresarial, captação e outras frentes ainda sem
          sinal automático. O cadastro começa como sinal para análise.
        </p>
        <form
          className="grupo-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            if (
              await acao(
                () =>
                  api.crm.negocios.criar.mutate({
                    empresaId: d.empresa.id,
                    dados: {
                      chave: tentativa.current.chave,
                      versao: tentativa.current.chave,
                      observadoEm: tentativa.current.em,
                      natureza: "manual",
                      frente: frente as Parameters<typeof api.crm.negocios.criar.mutate>[0]["dados"]["frente"],
                      titulo: valor(f, "titulo"),
                      cidade: valor(f, "cidade"),
                      descricao: valor(f, "descricao"),
                      referencia: valor(f, "referencia"),
                      url: valor(f, "url"),
                      pendencias: [],
                      ...(valor(f, "pessoaId") ? { pessoaId: valor(f, "pessoaId") } : {}),
                    },
                  }),
                "Oportunidade registrada para análise.",
              )
            )
              fechar();
          }}
        >
          <label>
            Frente comercial
            <select aria-label="Frente comercial" value={frente} onChange={(e) => setFrente(e.target.value)}>
              {d.frentes.map((f) => (
                <option key={f.chave} value={f.chave}>
                  {f.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Título da oportunidade
            <input name="titulo" required minLength={4} maxLength={180} />
          </label>
          <label>
            Cidade
            <input name="cidade" required minLength={2} maxLength={100} />
          </label>
          <label>
            Referência da evidência
            <input name="referencia" required minLength={3} maxLength={200} />
          </label>
          <label className="inteiro">
            Descrição e motivo comercial
            <textarea name="descricao" required minLength={5} maxLength={2000} />
          </label>
          <label>
            Endereço da fonte ou tela interna
            <input name="url" required defaultValue="/plataforma/negocios" maxLength={1000} />
          </label>
          <label>
            Identificador canônico da pessoa, se já vinculada
            <input name="pessoaId" placeholder="Opcional · consulte o Cliente 360" />
          </label>
          <button className="plat-botao" disabled={ocupado} type="submit">
            Salvar sinal de oportunidade
          </button>
        </form>
      </section>
    );
  const item = { empresaId: d.empresa.id, id: n.id };
  const propostaDisponivel = ["qualificada", "proposta"].includes(n.etapa) && n.frente !== "margem_obra";
  const qualificavel = ["sinal", "qualificada", "proposta"].includes(n.etapa);
  const criterios = d.frentes.find((f) => f.chave === n.frente)?.criterios ?? [];
  return (
    <section className="grupo-cartao negocios-editor" aria-label="Trabalhar oportunidade">
      <div className="grupo-topo">
        <div>
          <span className="grupo-status">{ETAPAS_NEGOCIO[n.etapa]}</span>
          <h2 ref={cabecalho} tabIndex={-1}>
            {n.titulo}
          </h2>
        </div>
        <button className="plat-botao sec" type="button" onClick={fechar}>
          Fechar oportunidade
        </button>
      </div>
      <fieldset className="plat-acoes negocios-etapas">
        <legend>Etapas da oportunidade</legend>
        {[
          ["detalhes", "Evidências e histórico"],
          ...(podeEditar && qualificavel ? [["qualificar", "Qualificar"]] : []),
          ...(podeEditar && propostaDisponivel ? [["proposta", "Preparar proposta"]] : []),
          ...(podeEditar && !n.contrato && n.etapa !== "perdida" ? [["estudo", "Estudo de viabilidade"]] : []),
          ...(d.podeFinanceiro && n.etapa === "proposta" ? [["contrato", "Confirmar contrato"]] : []),
          ...(d.podeFinanceiro && n.contrato ? [["financeiro", "Recebimentos e custos"]] : []),
          ...(d.podeFinanceiro && n.frente === "margem_obra" && n.etapa === "qualificada"
            ? [["melhoria", "Conferir economia"]]
            : []),
        ].map(([id, nome]) => (
          <button
            type="button"
            key={id}
            className="plat-botao sec"
            aria-pressed={aba === id}
            onClick={() => setAba(id!)}
          >
            {nome}
          </button>
        ))}
      </fieldset>
      {aba === "detalhes" && (
        <>
          <p>{n.descricao}</p>
          <p>
            Fonte: {n.referencia} · {new Date(n.observadoEm).toLocaleString("pt-BR")}
          </p>
          <a href={n.url} target={n.url.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
            Conferir operação ou fonte
          </a>
          {n.pendencias.length > 0 && (
            <ul>
              {n.pendencias.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          {n.clientesDistintos && (
            <p>
              {n.clientesDistintos} clientes distintos identificados. Procura sem identidade canônica não aumenta esta
              contagem.
            </p>
          )}
          {n.estudo && (
            <div className="grupo-aviso">
              <h3>Estudo com premissas declaradas</h3>
              <p>
                Custo total estimado: {dinheiroNegocio(n.estudo.custoTotalCentavos)} · Resultado estimado:{" "}
                {dinheiroNegocio(n.estudo.resultadoEstimadoCentavos)} · Margem estimada: {n.estudo.margemEstimadaPct}%
              </p>
              <ul>
                {n.estudo.cenarios.map((c) => (
                  <li key={c.nome}>
                    {c.nome}: {dinheiroNegocio(c.resultadoEstimadoCentavos)}
                  </li>
                ))}
              </ul>
              <p>
                Premissas: {n.estudo.evidencia}. Não é laudo, preço de mercado ou receita recebida. Titularidade, área,
                urbanismo e ambiente exigem conferência própria.
              </p>
            </div>
          )}
          {n.melhoria && (
            <p className="grupo-aviso">
              Economia de custo declarada pela equipe: {dinheiroNegocio(n.melhoria.economiaCentavos)}. Escopo e
              condições conferidos: {n.melhoria.evidencia}. Valor separado do faturamento.
            </p>
          )}
          {n.qualificacao && (
            <p>
              <strong>Próxima ação:</strong> {n.qualificacao.proximaAcao}
            </p>
          )}
          <h3>Histórico auditado</h3>
          <ol className="negocios-historico">
            {n.historico.map((h) => (
              <li key={h.id ?? `${h.em}:${h.acao}:${h.autor}`}>
                {new Date(h.em).toLocaleString("pt-BR")} · {h.acao.replaceAll("_", " ")} ·{" "}
                {d.responsaveis.find((u) => u.id === h.autor)?.nome ?? (h.autor === "sistema" ? "Sistema" : "Equipe")}
                {h.evidencia ? ` · ${h.evidencia}` : ""}
              </li>
            ))}
          </ol>
          {podeEditar && n.natureza === "manual" && !n.contrato && n.etapa !== "perdida" && (
            <form
              className="grupo-form"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                acao(
                  () =>
                    api.crm.negocios.reconferir.mutate({ ...item, versao: n.versao, evidencia: valor(f, "evidencia") }),
                  "Referência manual reconferida. Refaça a qualificação se necessário.",
                );
              }}
            >
              <Evidencia rotulo="Nova conferência da referência manual" />
              <button type="submit" className="plat-botao sec" disabled={ocupado}>
                Reconferir estudo manual
              </button>
            </form>
          )}
          {podeEditar && !n.contrato && n.etapa !== "perdida" && (
            <details>
              <summary>Encerrar sem negócio</summary>
              <form
                className="grupo-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  acao(
                    () => api.crm.negocios.perder.mutate({ ...item, versao: n.versao, motivo: valor(f, "evidencia") }),
                    "Motivo de perda registrado; histórico preservado.",
                  );
                }}
              >
                <Evidencia rotulo="Motivo da perda" />
                <button type="submit" className="plat-botao sec" disabled={ocupado}>
                  Registrar perda
                </button>
              </form>
            </details>
          )}
        </>
      )}
      {aba === "qualificar" && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            acao(
              () =>
                api.crm.negocios.qualificar.mutate({
                  ...item,
                  dados: {
                    versao: n.versao,
                    responsavelId: valor(f, "responsavel"),
                    prazo: valor(f, "prazo"),
                    proximaAcao: valor(f, "proximaAcao"),
                    criterios: criterios.map((c) => ({ chave: c.chave, evidencia: valor(f, c.chave) })),
                  },
                }),
              "Qualificação conferida e próxima ação atribuída.",
            );
          }}
        >
          <label>
            Responsável pela próxima ação
            <select
              aria-label="Responsável pela próxima ação"
              name="responsavel"
              required
              defaultValue={n.responsavelId ?? d.usuarioId ?? ""}
            >
              <option value="">Selecione</option>
              {d.responsaveis
                .filter((u) => d.podeGerenciar || u.id === d.usuarioId)
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nome}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Prazo da próxima ação
            <input type="date" name="prazo" required min={hoje()} defaultValue={n.prazo ?? hoje()} />
          </label>
          <label className="inteiro">
            Próxima ação concreta
            <textarea
              name="proximaAcao"
              required
              minLength={5}
              maxLength={500}
              defaultValue={
                n.qualificacao?.proximaAcao ?? "Conferir evidências e combinar o próximo passo com o interessado."
              }
            />
          </label>
          <fieldset className="inteiro">
            <legend>Conferências exigidas para esta frente</legend>
            {criterios.map((c) => (
              <label className="negocios-criterio" key={c.chave}>
                {c.nome}
                <textarea
                  name={c.chave}
                  required
                  minLength={10}
                  maxLength={500}
                  defaultValue={n.qualificacao?.criterios.find((v) => v.chave === c.chave)?.evidencia ?? ""}
                  placeholder="Registre a evidência e o que foi conferido."
                />
              </label>
            ))}
          </fieldset>
          <button type="submit" className="plat-botao" disabled={ocupado}>
            Confirmar qualificação
          </button>
        </form>
      )}
      {aba === "proposta" && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            acao(
              () =>
                api.crm.negocios.propor.mutate({
                  ...item,
                  dados: {
                    versao: n.versao,
                    referencia: valor(f, "referencia"),
                    evidencia: valor(f, "evidencia"),
                    receitaEstimadaCentavos: centavos(f, "receita"),
                    custoEstimadoCentavos: centavos(f, "custo"),
                    validade: valor(f, "validade"),
                  },
                }),
              "Proposta registrada, sem afirmar contratação ou recebimento.",
            );
          }}
        >
          <p className="inteiro grupo-ajuda">
            Informe a receita esperada da própria empresa. Na imobiliária, use comissão ou taxa, e não o valor total do
            imóvel. Na construtora, diferencie venda própria e prestação de serviço.
          </p>
          <label>
            Referência da proposta
            <input name="referencia" required minLength={3} maxLength={160} defaultValue={n.proposta?.referencia} />
          </label>
          <label>
            Validade da proposta
            <input name="validade" type="date" required min={hoje()} defaultValue={n.proposta?.validade} />
          </label>
          <Dinheiro
            nome="receita"
            rotulo="Receita própria estimada (R$)"
            padrao={n.proposta?.receitaEstimadaCentavos}
          />
          <Dinheiro
            nome="custo"
            rotulo="Custo estimado para realizar o negócio (R$)"
            padrao={n.proposta?.custoEstimadoCentavos}
          />
          <Evidencia />
          <button type="submit" className="plat-botao" disabled={ocupado}>
            Registrar proposta
          </button>
        </form>
      )}
      {aba === "contrato" && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            acao(
              () =>
                api.crm.negocios.contratar.mutate({
                  ...item,
                  dados: {
                    versao: n.versao,
                    referencia: valor(f, "referencia"),
                    evidencia: valor(f, "evidencia"),
                    data: valor(f, "data"),
                    receitaCentavos: centavos(f, "receita"),
                    naturezaReceita: valor(f, "natureza") as "comissao",
                    modo: modo as "manual" | "portal",
                    ...(modo === "portal" ? { contratoPortalId: valor(f, "portal") } : {}),
                  },
                }),
              "Contrato confirmado com evidência. Recebimentos continuam separados.",
            );
          }}
        >
          <label>
            Referência do contrato
            <input name="referencia" required minLength={3} maxLength={160} />
          </label>
          <label>
            Data da confirmação
            <input name="data" type="date" required max={hoje()} defaultValue={hoje()} />
          </label>
          <label>
            Natureza da receita
            <select aria-label="Natureza da receita" name="natureza">
              <option value="comissao">Comissão</option>
              <option value="taxa_administracao">Taxa de administração</option>
              {d.empresa.origem === "construtora" && (
                <>
                  <option value="servico_obra">Serviço de obra</option>
                  <option value="venda_propria">Venda própria da construtora</option>
                </>
              )}
            </select>
          </label>
          <Dinheiro
            nome="receita"
            rotulo="Receita própria contratada (R$)"
            padrao={n.proposta?.receitaEstimadaCentavos}
          />
          <label>
            Origem financeira
            <select aria-label="Origem financeira" value={modo} onChange={(e) => setModo(e.target.value)}>
              <option value="manual">Registro manual com evidência da equipe</option>
              {d.empresa.origem === "imobiliaria" && (
                <option value="portal">Contrato do portal, comissão ou taxa</option>
              )}
            </select>
          </label>
          {modo === "portal" && (
            <label>
              Identificador do contrato no portal
              <input name="portal" required />
            </label>
          )}
          <Evidencia rotulo="Evidência de confirmação do contrato" />
          <button type="submit" className="plat-botao" disabled={ocupado}>
            Registrar contrato confirmado
          </button>
        </form>
      )}
      {aba === "financeiro" && n.contrato && (
        <>
          <p>
            Contrato {n.contrato.referencia} ·{" "}
            {n.contrato.modo === "manual"
              ? "movimentos declarados e conferidos pela equipe"
              : "recebimentos de comissão/taxa conciliados no portal"}
          </p>
          {n.contrato.evidencia && <p>Evidência da confirmação: {n.contrato.evidencia}</p>}
          {n.financeiro && (
            <dl className="negocios-financeiro">
              <div>
                <dt>Recebido registrado</dt>
                <dd>{dinheiroNegocio(n.financeiro.recebidoCentavos)}</dd>
              </div>
              <div>
                <dt>Custo registrado</dt>
                <dd>{dinheiroNegocio(n.financeiro.custoCentavos)}</dd>
              </div>
              <div>
                <dt>Resultado registrado</dt>
                <dd>{dinheiroNegocio(n.financeiro.resultadoDeclaradoCentavos)}</dd>
              </div>
            </dl>
          )}
          {n.contrato.modo === "portal" ? (
            <>
              <p>
                Última conciliação:{" "}
                {n.contrato.consultadoEm
                  ? new Date(n.contrato.consultadoEm).toLocaleString("pt-BR")
                  : "Ainda não conciliado"}
                . Valores não são atualizados automaticamente nesta tela.
              </p>
              <button
                type="button"
                className="plat-botao"
                disabled={ocupado}
                onClick={() =>
                  acao(
                    () => api.crm.negocios.conciliarPortal.mutate({ ...item, versao: n.versao }),
                    "Contrato conciliado com os recebimentos atuais do portal.",
                  )
                }
              >
                Conciliar com o portal
              </button>
            </>
          ) : (
            <>
              <p className="grupo-ajuda">
                Registre apenas movimentos efetivos com sua evidência. Cada registro tem chave única. Estorno referencia
                o movimento original e preserva o histórico.
              </p>
              <form
                className="grupo-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    await acao(
                      () =>
                        api.crm.negocios.movimentar.mutate({
                          ...item,
                          dados: {
                            versao: n.versao,
                            chave: tentativa.current.chave,
                            tipo: tipoMovimento as "recebimento" | "custo" | "estorno",
                            valorCentavos: centavos(f, "valor"),
                            data: valor(f, "data"),
                            evidencia: valor(f, "evidencia"),
                            ...(tipoMovimento === "estorno" ? { movimentoId: valor(f, "movimento") } : {}),
                          },
                        }),
                      "Movimento financeiro registrado com evidência.",
                    )
                  )
                    tentativa.current.chave = crypto.randomUUID();
                }}
              >
                <label>
                  Tipo de movimento
                  <select
                    aria-label="Tipo de movimento"
                    value={tipoMovimento}
                    onChange={(e) => setTipoMovimento(e.target.value)}
                  >
                    <option value="recebimento">Recebimento</option>
                    <option value="custo">Custo</option>
                    <option value="estorno">Estorno de movimento anterior</option>
                  </select>
                </label>
                <Dinheiro nome="valor" rotulo="Valor do movimento (R$)" />
                <label>
                  Data do movimento
                  <input name="data" type="date" required min={n.contrato.data} max={hoje()} defaultValue={hoje()} />
                </label>
                {tipoMovimento === "estorno" && (
                  <label>
                    Movimento a estornar
                    <select aria-label="Movimento a estornar" name="movimento" required>
                      <option value="">Selecione</option>
                      {n.movimentos
                        .filter((m) => m.tipo !== "estorno")
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.tipo} · {dinheiroNegocio(m.valorCentavos)} · {m.data}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <Evidencia rotulo="Evidência do movimento" />
                <button type="submit" className="plat-botao" disabled={ocupado}>
                  Registrar movimento
                </button>
              </form>
              {n.movimentos.map((m) => (
                <div className="negocios-movimento" key={m.id}>
                  <strong>
                    {m.tipo} · {dinheiroNegocio(m.valorCentavos)}
                  </strong>
                  <p>
                    {m.data} · {m.evidencia}
                  </p>
                </div>
              ))}
            </>
          )}
        </>
      )}
      {aba === "estudo" && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            acao(
              () =>
                api.crm.negocios.estudar.mutate({
                  ...item,
                  dados: {
                    versao: n.versao,
                    areaConstruivelM2: Number(f.get("area")),
                    custoM2Centavos: centavos(f, "m2"),
                    terrenoCentavos: centavos(f, "terreno"),
                    projetosCentavos: centavos(f, "projetos"),
                    licencasCentavos: centavos(f, "licencas"),
                    infraCentavos: centavos(f, "infra"),
                    tributosComercializacaoCentavos: centavos(f, "tributos"),
                    reservaCentavos: centavos(f, "reserva"),
                    receitaBrutaEstimadaCentavos: centavos(f, "bruta"),
                    evidencia: valor(f, "evidencia"),
                  },
                }),
              "Estudo salvo com premissas declaradas. Confira o resultado nas evidências e refaça a qualificação se necessário.",
            );
          }}
        >
          <p className="inteiro grupo-ajuda">
            Estudo preliminar para terreno, permuta, expansão ou obra. Valores são premissas declaradas; não alimentam
            recebimentos ou receita prevista de comissão automaticamente. Confirme o que o custo por m² já inclui para
            evitar dupla contagem.
          </p>
          <label>
            Área construível considerada (m²)
            <input
              type="number"
              name="area"
              min="0.01"
              step="0.01"
              max="1000000"
              required
              defaultValue={n.estudo?.areaConstruivelM2}
            />
          </label>
          <Dinheiro nome="m2" rotulo="Custo considerado por m² (R$)" padrao={n.estudo?.custoM2Centavos} />
          <Dinheiro
            nome="terreno"
            rotulo="Custo do terreno ou contrapartida da permuta (R$)"
            padrao={n.estudo?.terrenoCentavos}
          />
          <Dinheiro
            nome="projetos"
            rotulo="Projetos e serviços complementares (R$)"
            padrao={n.estudo?.projetosCentavos}
          />
          <Dinheiro nome="licencas" rotulo="Licenças e regularização (R$)" padrao={n.estudo?.licencasCentavos} />
          <Dinheiro nome="infra" rotulo="Infraestrutura adicional (R$)" padrao={n.estudo?.infraCentavos} />
          <Dinheiro
            nome="tributos"
            rotulo="Tributos e comercialização (R$)"
            padrao={n.estudo?.tributosComercializacaoCentavos}
          />
          <Dinheiro
            nome="reserva"
            rotulo="Reserva de contingência e demais custos (R$)"
            padrao={n.estudo?.reservaCentavos}
          />
          <Dinheiro
            nome="bruta"
            rotulo="Receita bruta estimada do empreendimento (R$)"
            padrao={n.estudo?.receitaBrutaEstimadaCentavos}
          />
          <Evidencia rotulo="Fontes e premissas do estudo" />
          <button type="submit" className="plat-botao" disabled={ocupado}>
            Calcular e guardar estudo
          </button>
        </form>
      )}
      {aba === "melhoria" && (
        <form
          className="grupo-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            acao(
              () =>
                api.crm.negocios.concluirMelhoria.mutate({
                  ...item,
                  dados: {
                    versao: n.versao,
                    custoAnteriorCentavos: centavos(f, "antes"),
                    custoNovoCentavos: centavos(f, "novo"),
                    mesmoEscopo: true,
                    evidencia: valor(f, "evidencia"),
                  },
                }),
              "Comparação de custos conferida. Economia declarada fica separada da receita.",
            );
          }}
        >
          <Dinheiro nome="antes" rotulo="Custo documentado anterior (R$)" />
          <Dinheiro nome="novo" rotulo="Custo documentado novo (R$)" />
          <label className="inteiro fiscal-opcao">
            <input type="checkbox" required />
            Conferi o mesmo escopo, quantidade, qualidade, impostos, frete, prazo e condições de pagamento.
          </label>
          <Evidencia rotulo="Documentos comparados e evidência da redução" min={20} />
          <button type="submit" className="plat-botao" disabled={ocupado}>
            Concluir melhoria de custo
          </button>
        </form>
      )}
    </section>
  );
}
