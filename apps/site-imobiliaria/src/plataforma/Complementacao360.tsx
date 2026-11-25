import { type FormEvent, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const ROTULOS: Record<string, string> = {
  documento: "Documento válido",
  nascimento: "Nascimento",
  telefone: "Telefone",
  email: "E-mail",
  logradouro: "Logradouro",
  bairro: "Bairro",
  municipio: "Município e UF",
  cep: "CEP com formato válido",
};

export default function Complementacao360({ pessoaId }: { pessoaId?: string }) {
  return pessoaId ? <Individual pessoaId={pessoaId} /> : <Diagnostico />;
}

function Diagnostico() {
  const consulta = useCarregar(() => api.pessoas.clientes.complementacao.diagnostico.query(), []);
  if (consulta.erro) return <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Conferindo lacunas dos cadastros…" />;
  const d = consulta.dados;
  return (
    <section className="grupo-cartao" aria-label="Diagnóstico de complementação cadastral">
      <h2>Completar perfis com evidências</h2>
      <p>
        {d.pessoas.toLocaleString("pt-BR")} pessoas · {d.cadastros.toLocaleString("pt-BR")} registros cadastrais
      </p>
      <p>
        <strong>{d.comLacunas.toLocaleString("pt-BR")}</strong> pessoas com dados faltantes ·{" "}
        <strong>{d.comConflitos.toLocaleString("pt-BR")}</strong> com divergências de documento ou nascimento.
      </p>
      <p className="c360-nota">
        Dados presentes ainda precisam de confirmação. Nenhum contato ou dado pessoal é enviado a buscadores.
      </p>
      {d.pessoas === 0 ? (
        <p>Nenhum perfil ativo com cadastro neste ambiente.</p>
      ) : (
        <ul className="c360-lista">
          {d.lacunas.map((l) => (
            <li key={l.campo}>
              <strong>{l.rotulo}</strong>: {l.pessoas.toLocaleString("pt-BR")} pessoas sem esse dado, de{" "}
              {l.aplicaveis.toLocaleString("pt-BR")} aplicáveis.
            </li>
          ))}
        </ul>
      )}
      <h3>Próximos passos</h3>
      <p>
        Confira os dados faltantes com o titular. Contato e documentos dependem de confirmação; nenhum telefone ou
        e-mail é deduzido.
      </p>
      <p className="c360-nota">
        O cadastro não autoriza ofertas nem compartilhamento comercial. Confira os consentimentos antes de iniciar
        contato.
      </p>
      <p className="c360-origem">Diagnóstico de {new Date(d.calculadoEm).toLocaleString("pt-BR")}. Somente leitura.</p>
      <button type="button" className="plat-botao" disabled={consulta.carregando} onClick={consulta.recarregar}>
        Atualizar diagnóstico
      </button>
    </section>
  );
}

function Individual({ pessoaId }: { pessoaId: string }) {
  const consulta = useCarregar(() => api.pessoas.clientes.complementacao.perfil.query({ pessoaId }), [pessoaId]);
  if (consulta.erro) return <Erro mensagem={consulta.erro} tentar={consulta.recarregar} />;
  if (!consulta.dados) return <Carregando texto="Conferindo dados e referência geográfica…" />;
  const p = consulta.dados;
  return (
    <section aria-label="Conferência de complemento do perfil">
      <p>
        <strong>Dados faltantes:</strong>{" "}
        {p.ausentes.length ? p.ausentes.map((c) => ROTULOS[c]).join(", ") : "Nenhuma lacuna nos campos avaliados."}
      </p>
      {p.conflitos.length > 0 && (
        <p role="note" className="grupo-aviso">
          Dados divergentes: {p.conflitos.map((c) => ROTULOS[c]).join(", ")}. Confira com o titular; nenhum valor foi
          escolhido automaticamente.
        </p>
      )}
      {p.estadoFonte === "indisponivel" ? (
        <p role="status">
          Conferência geográfica indisponível. Os dados do perfil foram preservados; nenhuma consulta por nome ou CPF
          foi realizada.
        </p>
      ) : (
        <>
          <h4>Referência geográfica oficial</h4>
          {p.sugestoes.length ? (
            <ul className="c360-lista">
              {p.sugestoes.map((s) => (
                <li key={s.registroId}>
                  {s.municipio}/{s.uf}.
                  <p className="c360-origem">
                    Município já informado no cadastro. Confirme o endereço com o titular antes de aplicar qualquer
                    mudança.
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p>
              Sem correspondência exata na referência de Mato Grosso. Não inferimos a UF nem aproximamos cidades pelo
              nome.
            </p>
          )}
        </>
      )}
      {p.apoioVenda && (
        <ApoioVenda p={p} pessoaId={pessoaId} recarregar={consulta.recarregar} carregando={consulta.carregando} />
      )}
      <p>
        Telefone, e-mail, documentos e endereço completo dependem de confirmação do titular. Nenhuma alteração é feita
        por esta conferência.
      </p>
      <button type="button" className="plat-botao" disabled={consulta.carregando} onClick={consulta.recarregar}>
        Conferir novamente
      </button>
    </section>
  );
}

type Perfil = Awaited<ReturnType<typeof api.pessoas.clientes.complementacao.perfil.query>>;
const CATEGORIAS: Record<string, string> = {
  imovel: "Imóvel desejado",
  estilo_de_vida: "Estilo de vida e hobbies",
  familia: "Composição da família e rotina",
  financeiro: "Forma de pagamento e prazo",
  contato: "Melhor canal e horário",
  ocasioes: "Datas e ocasiões",
};
const SITUACAO: Record<string, string> = {
  concedido: "concedido",
  negado: "negado",
  revogado: "revogado",
  sem_registro: "sem registro",
};
const data = (v: string | null) => (v ? new Date(v).toLocaleDateString("pt-BR") : "—");
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const CANAIS: Record<string, string> = {
  email: "E-mail",
  whatsapp: "WhatsApp",
  presencial: "Presencial",
  telefone: "Telefone",
  site: "Site",
};

/** Apoio à venda: só fontes próprias, preferências ditas pelo titular e referências públicas sem dado pessoal. */
function ApoioVenda({
  p,
  pessoaId,
  recarregar,
  carregando,
}: {
  p: Perfil;
  pessoaId: string;
  recarregar: () => void;
  carregando: boolean;
}) {
  const a = p.apoioVenda!;
  const rotuloEmpresa = (id: string) => {
    const empresa = a.empresas.find((e) => e.id === id);
    return empresa && empresa.tipo !== "outra" ? empresa.nome : `Cadastro ${id.slice(0, 8)}`;
  };
  const [categoria, setCategoria] = useState("imovel");
  const [empresaId, setEmpresaId] = useState(a.empresas.length === 1 ? a.empresas[0]!.id : "");
  const [origem, setOrigem] = useState<"titular" | "atendimento">("atendimento");
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState<{ tom: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const executar = async (f: () => Promise<unknown>, ok: string) => {
    if (enviando || carregando) return false;
    setEnviando(true);
    setAviso(null);
    try {
      await f();
      setAviso({ tom: "ok", texto: ok });
      recarregar();
      return true;
    } catch (e) {
      setAviso({ tom: "erro", texto: mensagemErro(e) });
      return false;
    } finally {
      setEnviando(false);
    }
  };
  const registrar = (e: FormEvent) => {
    e.preventDefault();
    void executar(
      () =>
        api.pessoas.clientes.complementacao.preferencia.registrar.mutate({
          pessoaId,
          empresaId,
          categoria: categoria as "imovel",
          origem,
          texto,
        }),
      "Preferência registrada com autor e data.",
    ).then((ok) => ok && setTexto(""));
  };
  const remover = (id: string) =>
    void executar(
      () => api.pessoas.clientes.complementacao.preferencia.remover.mutate({ pessoaId, preferenciaId: id }),
      "Preferência retirada. O registro de auditoria foi mantido sem o texto.",
    );
  const r = a.relacionamento;
  return (
    <div className="c360-apoio">
      <h4>Apoio à venda</h4>
      <p className="c360-nota">
        Informações para orientar o atendimento, com preferências declaradas e respeito às autorizações do cliente.
      </p>

      <h5>Próximos passos sugeridos</h5>
      <ul className="c360-lista">
        {a.proximosPassos.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <h5>Relacionamento com o grupo</h5>
      <dl className="c360-campos">
        <div>
          <dt>Empresas</dt>
          <dd>{a.empresas.map((e) => rotuloEmpresa(e.id)).join(", ") || "—"}</dd>
        </div>
        <div>
          <dt>Papéis no relacionamento</dt>
          <dd>{r.papeis.map((papel) => papel.replaceAll("_", " ")).join(", ") || "—"}</dd>
        </div>
        <div>
          <dt>Primeiro contato</dt>
          <dd>{data(r.primeiroContato)}</dd>
        </div>
        <div>
          <dt>Último contato</dt>
          <dd>
            {data(r.ultimoContato)}
            {r.diasSemContato !== null && <span className="c360-origem"> há {r.diasSemContato} dias</span>}
          </dd>
        </div>
        <div>
          <dt>Compras</dt>
          <dd>
            {r.compras.quantidade} · {reais(r.compras.totalCentavos)}
          </dd>
        </div>
        <div>
          <dt>Canais já usados</dt>
          <dd>{[...new Set(r.canais.map((c) => CANAIS[c.toLowerCase()] ?? "Atendimento"))].join(", ") || "—"}</dd>
        </div>
      </dl>
      {r.interacoes.length > 0 && <p>{r.interacoes.map((i) => `${i.rotulo}: ${i.quantidade}`).join(" · ")}</p>}
      {r.recentes.length > 0 && (
        <ul className="c360-lista">
          {r.recentes.map((x) => (
            <li key={x.id}>
              <strong>{x.rotulo}</strong> · {data(x.em)} · {rotuloEmpresa(x.empresaId)}
              {x.resumo && <p className="c360-origem">{x.resumo}</p>}
            </li>
          ))}
        </ul>
      )}

      <h5>Consentimentos por empresa</h5>
      {a.consentimentosPorEmpresa.length === 0 && <p>Nenhum consentimento registrado.</p>}
      <ul className="c360-lista">
        {a.consentimentosPorEmpresa.map((c) => (
          <li key={`${c.empresaId}-${c.finalidade}`}>
            {rotuloEmpresa(c.empresaId)} ·{" "}
            {c.finalidade === "atendimento"
              ? "Atendimento"
              : c.finalidade === "marketing_proprio"
                ? "Marketing próprio"
                : c.finalidade === "compartilhamento_grupo"
                  ? "Compartilhamento no grupo"
                  : "Análise de crédito"}
            : {SITUACAO[c.situacao]}
          </li>
        ))}
      </ul>
      <h5>Resumo das autorizações</h5>
      <p>
        Atendimento: {SITUACAO[a.consentimentos.atendimento]} · Marketing próprio:{" "}
        {SITUACAO[a.consentimentos.marketingProprio]} · Compartilhamento no grupo:{" "}
        {SITUACAO[a.consentimentos.compartilhamentoGrupo]} · Análise de crédito:{" "}
        {SITUACAO[a.consentimentos.analiseCredito]}
      </p>

      <h5>Preferências declaradas pelo titular</h5>
      {a.preferencias.length === 0 ? (
        <p className="c360-vazio">Nenhuma preferência registrada. Pergunte no atendimento e anote abaixo.</p>
      ) : (
        <ul className="c360-lista">
          {a.preferencias.map((x) => (
            <li key={x.id}>
              <strong>{x.categoriaRotulo}</strong>: {x.texto}
              <span className="grupo-ajuda"> · {data(x.registradaEm)}</span>{" "}
              <button
                type="button"
                className="botao-texto"
                disabled={enviando || carregando || !p.podeGravarPreferencias}
                onClick={() => remover(x.id)}
              >
                Retirar
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="c360-form" onSubmit={registrar}>
        <fieldset
          disabled={
            enviando ||
            carregando ||
            !p.podeGravarPreferencias ||
            a.consentimentos.atendimento === "negado" ||
            a.consentimentos.atendimento === "revogado"
          }
        >
          <legend>Registrar preferência declarada</legend>
          <label>
            Empresa responsável pelo atendimento
            <select value={empresaId} onChange={(e) => setEmpresaId(e.target.value)} required>
              <option value="">Selecione</option>
              {a.empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {rotuloEmpresa(e.id)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Categoria
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {Object.entries(CATEGORIAS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quem disse
            <select value={origem} onChange={(e) => setOrigem(e.target.value as "titular" | "atendimento")}>
              <option value="atendimento">Titular, no atendimento</option>
              <option value="titular">Titular, por formulário ou mensagem</option>
            </select>
          </label>
          <label>
            O que ele contou
            <textarea
              value={texto}
              maxLength={280}
              rows={2}
              placeholder="Ex.: quer casa térrea com quintal para dois cachorros; joga beach tennis; trabalha de casa"
              onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          <button type="submit" className="plat-botao" disabled={enviando || !empresaId || texto.trim().length < 3}>
            Registrar preferência
          </button>
        </fieldset>
      </form>
      <p className="c360-origem">
        Saúde, religião, política, orientação sexual, origem racial e documentos não são aceitos como preferência.
      </p>
      {aviso && (
        <p role={aviso.tom === "erro" ? "alert" : "status"} className={aviso.tom === "erro" ? "grupo-aviso" : ""}>
          {aviso.texto}
        </p>
      )}

      {p.bairrosReferencia.length > 0 && (
        <>
          <h5>Bairro de referência</h5>
          <ul className="c360-lista">
            {p.bairrosReferencia.map((b) => (
              <li key={`${b.informado}|${b.cidade ?? ""}`}>
                <strong>{b.nome}</strong>
                {b.cidade && ` · ${b.cidade}${b.uf ? `/${b.uf}` : ""}`}
                {b.censo && (
                  <>
                    {b.censo.rendaMediana !== null &&
                      ` · renda mediana do bairro ${b.censo.rendaMediana.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                        maximumFractionDigits: 0,
                      })}`}
                    <ul className="territorio-leitura">
                      {b.censo.leitura.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  </>
                )}
              </li>
            ))}
          </ul>
          {p.bairrosReferencia.some((b) => b.censo) && (
            <p className="c360-origem">{p.bairrosReferencia.find((b) => b.censo)?.censo?.aviso}</p>
          )}
        </>
      )}

      {p.cnpjsConsultados > 0 && (
        <>
          <h5>Empresa informada pela pessoa</h5>
          {p.empresasPublicas.length === 0 ? (
            <p className="c360-vazio">Consulta pública de CNPJ indisponível agora.</p>
          ) : (
            <ul className="c360-lista">
              {p.empresasPublicas.map((e) => (
                <li key={e.cnpj}>
                  <strong>{e.nomeFantasia || e.razaoSocial}</strong>
                  {e.atividade && ` · ${e.atividade}`}
                  {e.porte && ` · ${e.porte}`}
                  {e.situacao && ` · ${e.situacao}`}
                  {e.abertura && ` · desde ${data(e.abertura)}`}
                  {e.municipio && ` · ${e.municipio}/${e.uf}`}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
