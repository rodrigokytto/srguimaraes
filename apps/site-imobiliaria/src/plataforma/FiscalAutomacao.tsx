import { useState } from "react";
import BuscaCadastro from "../componentes/BuscaCadastro";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { FiscalCampos } from "./FiscalCampos";
import { FiscalContatos, type SelecaoFiscal } from "./FiscalContatos";

export type ResumoFiscal = Awaited<ReturnType<typeof api.fiscal.resumo.query>>;
export type AcaoFiscal = (executar: () => Promise<unknown>, sucesso: string) => Promise<void>;
const campo = (f: FormData, nome: string) => String(f.get(nome) ?? "").trim();
export function FiscalAutomacao({
  resumo,
  ocupado,
  acao,
}: {
  resumo: ResumoFiscal;
  ocupado: boolean;
  acao: AcaoFiscal;
}) {
  const [mostrar, setMostrar] = useState(false);
  return (
    <section className="grupo-cartao">
      <div className="grupo-topo">
        <div>
          <h2>Automação e envio por e-mail</h2>
          <p>
            {resumo.emailDisponivel
              ? "Remetente de e-mail configurado para esta empresa."
              : "Envios aguardam a configuração do remetente de e-mail."}
          </p>
          <p className="grupo-ajuda">
            A confirmação do recibo e a autorização da nota criam a entrega automaticamente. Acompanhe o resultado na
            aba Entregas.
          </p>
        </div>
        <div className="grupo-acoes">
          <button type="button" className="plat-botao sec" onClick={() => setMostrar(!mostrar)}>
            {mostrar ? "Fechar configurações" : "Configurar automação"}
          </button>
          <button
            type="button"
            className="plat-botao"
            disabled={ocupado}
            onClick={() =>
              acao(async () => {
                const r = await api.fiscal.automacao.processar.mutate({ site: SITE });
                if (r.pendencias.length)
                  return `Rodada concluída com pendências: ${[...new Set(r.pendencias)].join(" ")} Confira os documentos gerados e os vínculos restantes.`;
              }, "Rodada concluída. Confira os documentos e a situação de cada entrega.")
            }
          >
            Processar pendências
          </button>
        </div>
      </div>
      {mostrar && <Configuracao key={resumo.empresa.id} resumo={resumo} ocupado={ocupado} acao={acao} />}
    </section>
  );
}
function Configuracao({ resumo: r, ocupado, acao }: { resumo: ResumoFiscal; ocupado: boolean; acao: AcaoFiscal }) {
  const [servico, setServico] = useState(!!r.perfil?.servico);
  const fonte = useCarregar(() => api.fiscal.automacao.origem.query({ site: SITE }), []);
  const [selecao, setSelecao] = useState<SelecaoFiscal | null>(null);
  const [cliente, setCliente] = useState("");
  return (
    <div className="fiscal-configuracao">
      <h3>Perfil do emitente</h3>
      <form
        className="grupo-form"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          acao(
            () =>
              api.fiscal.configuracao.salvar.mutate({
                site: SITE,
                dados: {
                  emitente: { nome: campo(f, "emitente"), cnpj: campo(f, "cnpj") },
                  automatizarDesde: campo(f, "desde"),
                  recibosAutomaticos: f.get("recibosAutomaticos") === "on",
                  nfseAutomatica: f.get("nfseAutomatica") === "on",
                  ...(servico
                    ? {
                        servico: {
                          inscricaoMunicipal: campo(f, "inscricao"),
                          codigoMunicipio: campo(f, "municipio"),
                          itemListaServico: campo(f, "item"),
                          codigoTributarioMunicipio: campo(f, "codigoServico"),
                          aliquotaIss: Number(campo(f, "aliquota")),
                          naturezaOperacao: Number(campo(f, "natureza")),
                          issRetido: campo(f, "retido") === "sim",
                          optanteSimples: campo(f, "simples") === "sim",
                        },
                      }
                    : {}),
                },
              }),
            "Perfil e regras de automação salvos.",
          );
        }}
      >
        <label>
          Nome / razão social do emitente
          <input
            name="emitente"
            required
            minLength={2}
            maxLength={160}
            defaultValue={r.perfil?.emitente.nome ?? r.empresa.nome}
          />
        </label>
        <label>
          CNPJ do emitente
          <input name="cnpj" required maxLength={20} defaultValue={r.perfil?.emitente.cnpj} />
        </label>
        <label>
          Considerar pagamentos a partir de
          <input
            name="desde"
            type="date"
            required
            defaultValue={
              r.perfil?.automatizarDesde ?? new Date().toLocaleDateString("en-CA", { timeZone: "America/Cuiaba" })
            }
          />
        </label>
        <label className="fiscal-opcao">
          <input type="checkbox" name="recibosAutomaticos" defaultChecked={r.perfil?.recibosAutomaticos} />
          Gerar recibos para liquidações conciliadas do portal
        </label>
        <label className="fiscal-opcao inteiro">
          <input type="checkbox" checked={servico} onChange={(e) => setServico(e.target.checked)} />
          Cadastrar perfil de serviço validado pela contabilidade
        </label>
        {servico && <FiscalCampos servico={r.perfil?.servico} />}
        <label className="fiscal-opcao inteiro">
          <input type="checkbox" name="nfseAutomatica" disabled={!servico} defaultChecked={r.perfil?.nfseAutomatica} />
          Emitir NFS-e automaticamente para cobranças classificadas abaixo como prestação de serviço
        </label>
        <p className="grupo-ajuda inteiro">
          Aluguel e repasse não são classificados como serviço automaticamente. Notas usam o perfil cadastrado e
          continuam sujeitas à homologação e liberação fiscal do emitente.
        </p>
        <button className="plat-botao" disabled={ocupado} type="submit">
          Salvar perfil e automação
        </button>
      </form>
      <h3>Vincular clientes do portal ao cadastro único</h3>
      {fonte.erro && (
        <p className="grupo-erro" role="alert">
          {fonte.erro}
        </p>
      )}
      {fonte.dados && (
        <>
          <BuscaCadastro
            nome="clientePortalFiscal"
            rotulo="Cliente do portal"
            valor={cliente}
            aoMudar={(id) => {
              if (cliente && id !== cliente) setSelecao(null);
              setCliente(id);
            }}
            opcoes={fonte.dados.clientes.map((c) => ({
              valor: c.id,
              rotulo: `${c.nome} · ${c.pessoaId ? "vinculado" : "sem vínculo"}`,
            }))}
          />
          <FiscalContatos aoSelecionar={setSelecao} empresaId={r.empresa.id} disponivel={r.cadastroDisponivel} />
          <button
            type="button"
            className="plat-botao sec"
            disabled={ocupado || !cliente || !selecao}
            onClick={() =>
              acao(async () => {
                await api.fiscal.automacao.vincular.mutate({
                  site: SITE,
                  clienteId: cliente,
                  pessoaId: selecao!.pessoa.id,
                });
                fonte.recarregar();
              }, "Cliente do portal vinculado ao cadastro fiscal.")
            }
          >
            Salvar vínculo
          </button>
          <h3>Prestações de serviço reconhecidas</h3>
          <p className="grupo-ajuda">
            Marque somente cobranças que representam serviço efetivamente prestado. Esta escolha permite a emissão
            automática quando a regra acima estiver habilitada.
          </p>
          {fonte.dados.cobrancas.length ? (
            <ul className="fiscal-resultados">
              {fonte.dados.cobrancas.map((c) => (
                <li key={c.id}>
                  <label className="fiscal-opcao">
                    <input
                      type="checkbox"
                      checked={c.servicoConfirmado}
                      disabled={ocupado}
                      onChange={(e) => {
                        const confirmado = e.target.checked;
                        acao(async () => {
                          await api.fiscal.automacao.classificarServico.mutate({
                            site: SITE,
                            cobrancaId: c.id,
                            confirmado,
                          });
                          fonte.recarregar();
                        }, "Classificação da cobrança atualizada.");
                      }}
                    />
                    {c.descricao}
                  </label>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nenhuma cobrança com liquidação disponível para classificar.</p>
          )}
        </>
      )}
    </div>
  );
}

const ESTADOS: Record<string, string> = {
  pendente: "Aguardando processamento",
  preparando: "Preparando anexos",
  enviando: "Enviando",
  aceito: "Aceito pelo servidor de e-mail",
  incerto: "Resultado incerto — conferir",
  falhou: "Falha no processamento ou envio",
  bloqueado: "Envio bloqueado",
  sem_email: "Contato fiscal pendente",
  entregue: "Entrega confirmada",
  devolvido: "Mensagem devolvida",
  reclamado: "Mensagem sinalizada como indesejada",
  atrasado: "Entrega atrasada",
};
export function FiscalEntregas({
  resumo,
  ocupado,
  acao,
}: {
  resumo: ResumoFiscal;
  ocupado: boolean;
  acao: AcaoFiscal;
}) {
  const [filtro, setFiltro] = useState("todas");
  const grupos = {
    todas: resumo.entregas,
    pendentes: resumo.entregas.filter((d) => ["pendente", "preparando", "enviando", "atrasado"].includes(d.estado)),
    entregues: resumo.entregas.filter((d) => d.estado === "entregue"),
    conferir: resumo.entregas.filter((d) =>
      ["incerto", "falhou", "bloqueado", "sem_email", "devolvido", "reclamado"].includes(d.estado),
    ),
    aceitas: resumo.entregas.filter((d) => d.estado === "aceito"),
  };
  const lista = grupos[filtro as keyof typeof grupos];
  return (
    <section className="grupo-documentos" aria-label="Entregas por e-mail">
      <div className="grupo-cartao">
        <h2>Acompanhamento das entregas</h2>
        <label>
          Filtrar entregas
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
            <option value="todas">Todas ({grupos.todas.length})</option>
            <option value="pendentes">Em andamento ({grupos.pendentes.length})</option>
            <option value="entregues">Entrega confirmada ({grupos.entregues.length})</option>
            <option value="conferir">Precisam de atenção ({grupos.conferir.length})</option>
            <option value="aceitas">Aceitas pelo servidor ({grupos.aceitas.length})</option>
          </select>
        </label>
        <p className="grupo-ajuda">
          A confirmação depende da notificação do provedor. Entrega confirmada indica aceite pelo servidor do
          destinatário, sem confirmar leitura.
        </p>
        {resumo.entregas.length > 0 && lista.length === 0 && <p>Nenhuma entrega neste filtro.</p>}
      </div>
      {!resumo.entregas.length && (
        <div className="grupo-cartao">
          <h2>Nenhuma entrega registrada</h2>
          <p>Ao confirmar um recibo, autorizar uma nota ou anexar um documento, a entrega será criada aqui.</p>
        </div>
      )}
      {[...lista].reverse().map((d) => (
        <Entrega key={d.id} d={d} resumo={resumo} ocupado={ocupado} acao={acao} />
      ))}
    </section>
  );
}
function Entrega({
  d,
  resumo,
  ocupado,
  acao,
}: {
  d: ResumoFiscal["entregas"][number];
  resumo: ResumoFiscal;
  ocupado: boolean;
  acao: AcaoFiscal;
}) {
  const [motivo, setMotivo] = useState("");
  const [selecao, setSelecao] = useState<SelecaoFiscal | null>(null);
  const doc =
    d.tipo === "recibo"
      ? resumo.recibos.find((r) => r.id === d.documentoId)
      : d.tipo === "nfse"
        ? resumo.notas.find((n) => n.id === d.documentoId)
        : null;
  const cancelado = doc?.estado === "cancelado" || doc?.estado === "cancelada";
  return (
    <article className="grupo-cartao">
      <span className={`grupo-status ${d.estado}`}>{ESTADOS[d.estado] ?? d.estado}</span>
      <h3>
        {d.tipo === "recibo" ? "Recibo" : d.tipo === "nfse" ? "NFS-e" : "Documento"}
        {doc?.numero ? ` ${doc.numero}` : ""} · {d.destinatario?.nome ?? "Sem destinatário"}
      </h3>
      <p>{d.destinatario?.email ?? "E-mail pendente de cadastro"}</p>
      <p>{d.detalhe}</p>
      {d.ultimoEvento && (
        <p className="grupo-ajuda">
          Última confirmação do provedor em {new Date(d.ultimoEvento.em).toLocaleString("pt-BR")}
        </p>
      )}
      <p className="grupo-ajuda">
        Tentativas: {d.tentativas} · Atualizado em {new Date(d.atualizadoEm).toLocaleString("pt-BR")}
        {d.reenvioDe ? " · Reenvio autorizado" : ""}
      </p>
      {!["pendente", "preparando", "enviando"].includes(d.estado) && !cancelado && (
        <details>
          <summary>Corrigir destinatário ou solicitar reenvio</summary>
          <p className="grupo-ajuda">Confira o recebimento antes de reenviar uma mensagem com resultado incerto.</p>
          <FiscalContatos
            aoSelecionar={setSelecao}
            empresaId={resumo.empresa.id}
            disponivel={resumo.cadastroDisponivel}
          />
          <form
            className="grupo-acoes"
            onSubmit={(e) => {
              e.preventDefault();
              acao(
                () =>
                  api.fiscal.entregas.reenviar.mutate({
                    site: SITE,
                    id: d.id,
                    motivo,
                    ...(selecao ? { pessoaId: selecao.pessoa.id, contatoId: selecao.contatoId } : {}),
                  }),
                "Reenvio registrado. Processe as pendências para acompanhar o resultado.",
              );
            }}
          >
            <label>
              Motivo do reenvio
              <input
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                minLength={10}
                maxLength={500}
                required
              />
            </label>
            <button
              className="plat-botao sec"
              type="submit"
              disabled={ocupado || (!d.destinatario?.email && !selecao?.contatoId)}
            >
              Registrar reenvio
            </button>
          </form>
        </details>
      )}
    </article>
  );
}
