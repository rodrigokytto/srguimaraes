import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CircleSlash,
  Clock,
  GitMerge,
  RefreshCw,
  Search,
  ShieldCheck,
  SkipForward,
  Undo2,
  UserRound,
  Users,
} from "lucide-react";
import { type FormEvent, type KeyboardEvent, type ReactNode, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro, quando } from "./comum";
import "./grupo.css";
import "./otica.css";
import "./c360.css";

type Resumo = Awaited<ReturnType<typeof api.c360.resumo.query>>;
type Perfil = Awaited<ReturnType<typeof api.c360.perfil.query>>;
type PerfilAtivo = Extract<Perfil, { status: "ativa" }>;
type ItemFila = Awaited<ReturnType<typeof api.c360.revisao.fila.query>>[number];
type Lado = ItemFila["lados"][number];

const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

const FONTE: Record<string, string> = {
  cadastro_verificado: "Cadastro verificado",
  contrato: "Contrato",
  venda: "Venda",
  importacao: "Importação",
  lead_site: "Lead do site",
  visitante: "Visitante do site",
};
const PAPEL: Record<string, string> = {
  cliente: "Cliente",
  cliente_otica: "Cliente da ótica",
  locatario: "Locatário",
  proprietario: "Proprietário",
  fiador: "Fiador",
  comprador: "Comprador",
  comprador_unidade: "Comprador de unidade",
  lead: "Interessado",
  fornecedor: "Fornecedor",
};
const FINALIDADE: Record<string, string> = {
  atendimento: "Atendimento",
  marketing_proprio: "Marketing da própria empresa",
  compartilhamento_grupo: "Compartilhamento no grupo",
  analise_credito: "Análise de crédito",
  pesquisa_satisfacao: "Pesquisa de satisfação",
};
const CANAL: Record<string, string> = {
  whatsapp: "WhatsApp",
  email: "E-mail",
  sms: "SMS",
  telefone: "Telefone",
  presencial: "Presencial",
};
const RELACAO: Record<string, string> = {
  conjuge: "Cônjuge",
  dependente: "Dependente",
  fiador_de: "Fiador",
  socio: "Sócio",
};
const EVENTO_UNIFICACAO: Record<string, string> = {
  unir: "Cadastros unificados",
  separar: "Cadastros separados",
  reatribuir: "Registros reatribuídos",
};

/** Ação com estado de ocupado, erro e mensagem (mesmo padrão da tela da ótica). */
function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="c360-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

function Abas<T extends string>(props: {
  id: string;
  rotulo: string;
  abas: [T, string][];
  atual: T;
  mudar: (a: T) => void;
}) {
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = props.abas.findIndex(([v]) => v === props.atual);
    const proxima = props.abas[(i + (e.key === "ArrowRight" ? 1 : props.abas.length - 1)) % props.abas.length];
    if (proxima) {
      props.mudar(proxima[0]);
      document.getElementById(`aba-${props.id}-${proxima[0]}`)?.focus();
    }
  };
  return (
    <div className="plat-abas c360-abas" role="tablist" aria-label={props.rotulo} onKeyDown={teclado}>
      {props.abas.map(([v, nome]) => (
        <button
          key={v}
          id={`aba-${props.id}-${v}`}
          type="button"
          role="tab"
          aria-selected={props.atual === v}
          aria-controls={`painel-${props.id}`}
          tabIndex={props.atual === v ? 0 : -1}
          onClick={() => props.mudar(v)}
        >
          {nome}
        </button>
      ))}
    </div>
  );
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="c360-vazio">{children}</p>;
}

function Qualidade({ valor, faltando }: { valor: number; faltando?: string[] }) {
  const nivel = valor >= 80 ? "boa" : valor >= 50 ? "media" : "baixa";
  return (
    <div className="c360-qualidade">
      <div className="c360-qualidade-topo">
        <span>Qualidade do cadastro</span>
        <strong>{valor}/100</strong>
      </div>
      <meter className="so-leitor" min={0} max={100} low={50} high={80} optimum={100} value={valor}>
        {valor}/100
      </meter>
      <div className={`c360-barra ${nivel}`} aria-hidden="true">
        <span style={{ width: `${valor}%` }} />
      </div>
      {!!faltando?.length && <p className="grupo-ajuda">Falta: {faltando.join(", ")}.</p>}
    </div>
  );
}

function Iniciais({ nome }: { nome: string }) {
  const partes = nome
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/);
  const ini = `${partes[0]?.[0] ?? ""}${partes.length > 1 ? (partes[partes.length - 1]?.[0] ?? "") : ""}`.toUpperCase();
  return (
    <span className="c360-avatar" aria-hidden="true">
      {ini || <UserRound />}
    </span>
  );
}

function AvisoExemplo({ resumo }: { resumo: Resumo }) {
  if (!resumo.exemplo) return null;
  return (
    <p className="grupo-aviso" role="note">
      <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, esta tela
      mostra pessoas fictícias (nomes com "exemplo"), guardadas só até o servidor reiniciar. Nenhum dado veio dos
      sistemas das empresas.
    </p>
  );
}

export default function Cliente360() {
  const { id } = useParams();
  const r = useCarregar(async () => api.c360.resumo.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando o Cliente 360…" />;
  return id ? <PerfilPessoa key={id} id={id} resumo={r.dados} /> : <Lista resumo={r.dados} />;
}

// ---------- Lista, revisão e segmentos ----------

type AbaLista = "pessoas" | "revisao" | "segmentos";

function Lista({ resumo }: { resumo: Resumo }) {
  const p = resumo.permissoes;
  const [aba, setAba] = useState<AbaLista>("pessoas");
  const abas: [AbaLista, string][] = [
    ["pessoas", "Pessoas"],
    ...(p.revisar ? ([["revisao", "Revisão de duplicados"]] as [AbaLista, string][]) : []),
    ["segmentos", "Segmentos"],
  ];
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Grupo</span>
          <h1>Cliente 360</h1>
          <p>
            Uma pessoa por cliente em todas as empresas do grupo, com a origem de cada dado, a linha do tempo e os
            consentimentos de cada empresa.
          </p>
        </div>
      </header>
      <AvisoExemplo resumo={resumo} />
      {!p.identidade && (
        <p className="c360-nota" role="note">
          <ShieldCheck size={16} aria-hidden="true" /> CPF, telefone e e-mail aparecem mascarados para o seu perfil.
        </p>
      )}
      <Abas id="c360" rotulo="Seções do Cliente 360" abas={abas} atual={aba} mudar={setAba} />
      <section role="tabpanel" id="painel-c360" aria-labelledby={`aba-c360-${aba}`} className="c360-painel">
        {aba === "pessoas" && <Pessoas resumo={resumo} />}
        {aba === "revisao" && <Revisao />}
        {aba === "segmentos" && <Segmentos resumo={resumo} />}
      </section>
    </div>
  );
}

function Pessoas({ resumo }: { resumo: Resumo }) {
  const [termo, setTermo] = useState("");
  const [busca, setBusca] = useState("");
  const lista = useCarregar(async () => api.c360.buscar.query({ termo: busca }), [busca]);
  const acao = useAcao();
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setBusca(termo.trim());
  };
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <form className="c360-busca" onSubmit={enviar}>
          <label className="so-leitor" htmlFor="c360-termo">
            Buscar pessoa
          </label>
          <input
            id="c360-termo"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            placeholder="Nome, CPF/CNPJ, telefone ou e-mail"
            autoComplete="off"
          />
          <button type="submit" className="plat-botao">
            <Search aria-hidden="true" /> Buscar
          </button>
        </form>
        {resumo.permissoes.unificar && (
          <div className="plat-acoes">
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() =>
                acao.executar(async () => {
                  const r = await api.c360.unificacao.executar.mutate();
                  await api.c360.scores.recalcular.mutate();
                  lista.recarregar();
                  return r;
                }, "Unificação e scores atualizados.")
              }
            >
              <RefreshCw aria-hidden="true" /> Rodar unificação
            </button>
          </div>
        )}
      </div>
      {resumo.permissoes.importar && <CadastroInicial resumo={resumo} salvo={lista.recarregar} />}
      {acao.avisos}
      {lista.erro && <Erro mensagem={lista.erro} tentar={lista.recarregar} />}
      {!lista.dados && !lista.erro && <Carregando texto="Buscando…" />}
      {lista.dados && lista.dados.length === 0 && (
        <Vazio>
          {busca
            ? "Ninguém encontrado com esse termo."
            : "Nenhuma pessoa consolidada ainda. Adicione um cadastro de origem e execute Rodar unificação para formar os perfis. As bases de outros sistemas podem ser conectadas depois."}
        </Vazio>
      )}
      {lista.dados && lista.dados.length > 0 && (
        <ul className="c360-lista">
          {lista.dados.map((pessoa) => (
            <li key={pessoa.id}>
              <Link to={`/plataforma/clientes-360/${pessoa.id}`} className="c360-linha">
                <Iniciais nome={pessoa.nome} />
                <span className="c360-linha-nome">
                  <strong>{pessoa.nome}</strong>
                  <span>
                    {pessoa.documento ?? "Sem CPF/CNPJ"} · {pessoa.registros} cadastro
                    {pessoa.registros === 1 ? "" : "s"}
                  </span>
                </span>
                <span className="c360-chips">
                  {pessoa.empresas.map((e) => (
                    <span key={e} className="c360-chip">
                      {e}
                    </span>
                  ))}
                </span>
                <span className="c360-linha-qualidade" title="Qualidade do cadastro">
                  {pessoa.qualidade}/100
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CadastroInicial({ resumo, salvo }: { resumo: Resumo; salvo: () => void }) {
  const acao = useAcao();
  const [referencia, setReferencia] = useState<string>(() => crypto.randomUUID());
  const salvar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      dados = new FormData(form);
    const valor = (nome: string) => String(dados.get(nome) ?? "").trim();
    const ok = await acao.executar(
      () =>
        api.c360.fontes.importar.mutate({
          registros: [
            {
              empresaId: valor("empresa"),
              sistema: "cadastro_manual",
              idExterno: referencia,
              tipoFonte: "importacao",
              nome: valor("nome"),
              documento: valor("documento") || undefined,
              emails: valor("email") ? [valor("email")] : [],
              telefones: valor("telefone") ? [valor("telefone")] : [],
            },
          ],
        }),
      "Cadastro de origem salvo. Execute Rodar unificação para atualizar as pessoas e revisar possíveis duplicados. Nenhum consentimento foi concedido automaticamente.",
    );
    if (ok) {
      form.reset();
      setReferencia(crypto.randomUUID());
      salvo();
    }
  };
  return (
    <details className="c360-cadastro-inicial">
      <summary>Adicionar cadastro de origem</summary>
      <p className="grupo-ajuda">
        Comece por uma empresa. Salvar não une pessoas nem autoriza contato ou compartilhamento no grupo.
      </p>
      <form className="grupo-form" onSubmit={salvar}>
        <label>
          Empresa
          <select name="empresa" required disabled={acao.ocupado}>
            <option value="">Selecione a empresa</option>
            {resumo.empresas.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Nome
          <input name="nome" required minLength={2} maxLength={200} autoComplete="off" disabled={acao.ocupado} />
        </label>
        <label>
          CPF ou CNPJ (opcional)
          <input name="documento" maxLength={30} autoComplete="off" disabled={acao.ocupado} />
        </label>
        <label>
          E-mail (opcional)
          <input name="email" type="email" maxLength={200} autoComplete="off" disabled={acao.ocupado} />
        </label>
        <label>
          Telefone (opcional)
          <input name="telefone" type="tel" maxLength={30} autoComplete="off" disabled={acao.ocupado} />
        </label>
        <label>
          Referência deste cadastro
          <input
            value={referencia}
            onChange={(e) => setReferencia(e.target.value)}
            required
            maxLength={120}
            disabled={acao.ocupado}
          />
          <span className="grupo-ajuda">
            A mesma referência na mesma empresa atualiza a origem existente; preserve-a em caso de nova tentativa.
          </span>
        </label>
        <button type="submit" className="plat-botao" disabled={acao.ocupado || !resumo.empresas.length}>
          {acao.ocupado ? "Salvando…" : "Salvar cadastro de origem"}
        </button>
      </form>
      {acao.avisos}
    </details>
  );
}

function CartaoLado({ lado, titulo }: { lado: Lado; titulo: string }) {
  return (
    <div className="c360-lado">
      <span className="grupo-eyebrow">{titulo}</span>
      <strong>{lado.nome}</strong>
      <dl>
        <dt>Origem</dt>
        <dd>
          {lado.empresa} · {lado.sistema} · {FONTE[lado.tipoFonte] ?? lado.tipoFonte}
        </dd>
        <dt>CPF/CNPJ</dt>
        <dd>{lado.documento ?? "—"}</dd>
        <dt>Nascimento</dt>
        <dd>{lado.nascimento ? data(`${lado.nascimento}T12:00:00`) : "—"}</dd>
        <dt>Telefones</dt>
        <dd>{lado.telefones.join(", ") || "—"}</dd>
        <dt>E-mails</dt>
        <dd>{lado.emails.join(", ") || "—"}</dd>
        <dt>Endereço</dt>
        <dd>{lado.endereco ?? "—"}</dd>
        <dt>Atualizado</dt>
        <dd>{quando(lado.atualizadoEm)}</dd>
      </dl>
      {lado.pessoaId && <Link to={`/plataforma/clientes-360/${lado.pessoaId}`}>Abrir perfil</Link>}
    </div>
  );
}

/** Par lado a lado com "é a mesma / não é / pular" e motivo obrigatório. */
function DecisaoPar(props: {
  lados: Lado[];
  probabilidade: number | null;
  fatores?: string[];
  motivo: string;
  situacao?: string;
  aoDecidir: () => void;
}) {
  const [motivo, setMotivo] = useState("");
  const acao = useAcao();
  const [a, b] = props.lados as [Lado, Lado];
  const decidir = (decisao: "mesma" | "nao_e" | "pular") =>
    acao.executar(
      async () => {
        if (motivo.trim().length < 5) throw new Error("Escreva o motivo da decisão (pelo menos 5 letras).");
        await api.c360.revisao.julgar.mutate({
          registroA: a.registroId,
          registroB: b.registroId,
          decisao,
          motivo: motivo.trim(),
        });
        props.aoDecidir();
      },
      decisao === "pular" ? "Par adiado para o fim da fila." : "Decisão registrada e unificação atualizada.",
    );
  return (
    <article className="c360-par">
      <div className="c360-par-topo">
        <span className="plat-etiqueta aviso">
          {props.situacao ??
            (props.probabilidade !== null
              ? `${Math.round(props.probabilidade * 100)}% de chance de ser a mesma pessoa`
              : "Incerto")}
        </span>
        <span className="grupo-ajuda">{(props.fatores?.length ? props.fatores : [props.motivo]).join(" · ")}</span>
      </div>
      <div className="c360-lados">
        <CartaoLado lado={a} titulo="Cadastro A" />
        <CartaoLado lado={b} titulo="Cadastro B" />
      </div>
      <label className="c360-motivo">
        Motivo da decisão
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          maxLength={500}
          placeholder="Ex.: confirmei por telefone com o cliente"
        />
      </label>
      {acao.avisos}
      <div className="plat-acoes">
        <button type="button" className="plat-botao peq" disabled={acao.ocupado} onClick={() => decidir("mesma")}>
          <Check aria-hidden="true" /> É a mesma pessoa
        </button>
        <button type="button" className="plat-botao sec peq" disabled={acao.ocupado} onClick={() => decidir("nao_e")}>
          <CircleSlash aria-hidden="true" /> Não é
        </button>
        <button type="button" className="plat-botao sec peq" disabled={acao.ocupado} onClick={() => decidir("pular")}>
          <SkipForward aria-hidden="true" /> Pular
        </button>
      </div>
    </article>
  );
}

function Revisao() {
  const fila = useCarregar(async () => api.c360.revisao.fila.query({ limite: 20 }), []);
  if (fila.erro) return <Erro mensagem={fila.erro} tentar={fila.recarregar} />;
  if (!fila.dados) return <Carregando texto="Carregando a fila de revisão…" />;
  return (
    <div className="otica-grade">
      <p className="grupo-ajuda">
        Pares na faixa cinza do modelo: parecidos, mas sem prova suficiente. "Não é a mesma pessoa" impede a união daqui
        para frente; toda decisão fica no histórico e pode ser desfeita.
      </p>
      {fila.dados.length === 0 && <Vazio>Nenhum par aguardando revisão.</Vazio>}
      {fila.dados.map((item) => (
        <DecisaoPar
          key={item.julgamentoId}
          lados={item.lados}
          probabilidade={item.probabilidade}
          fatores={item.fatores}
          motivo={item.motivo}
          situacao={item.adiado ? "Adiado" : undefined}
          aoDecidir={fila.recarregar}
        />
      ))}
    </div>
  );
}

const EXEMPLO_REGRA = '{"and": [{">=": [{"var": "empresas.length"}, 2]}, {"<": [{"var": "recenciaDias"}, 365]}]}';

function Segmentos({ resumo }: { resumo: Resumo }) {
  const lista = useCarregar(async () => api.c360.segmentos.listar.query(), []);
  const acao = useAcao();
  const [regra, setRegra] = useState(EXEMPLO_REGRA);
  const [erroRegra, setErroRegra] = useState("");
  const validar = (texto: string) => {
    setRegra(texto);
    try {
      const v = JSON.parse(texto);
      setErroRegra(v && typeof v === "object" && !Array.isArray(v) ? "" : "A regra precisa ser um objeto JSON.");
    } catch {
      setErroRegra("JSON inválido.");
    }
  };
  const salvar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    void acao
      .executar(
        () =>
          api.c360.segmentos.salvar.mutate({
            nome: String(f.get("nome") ?? "").trim(),
            descricao: String(f.get("descricao") ?? "").trim(),
            regra: JSON.parse(regra) as Record<string, unknown>,
          }),
        "Segmento salvo.",
      )
      .then((ok) => {
        if (ok) {
          form.reset();
          lista.recarregar();
        }
      });
  };
  return (
    <div className="otica-grade">
      <div className="grupo-cartao">
        <h2>Segmentos</h2>
        {lista.erro && <Erro mensagem={lista.erro} tentar={lista.recarregar} />}
        {lista.dados?.length === 0 && <Vazio>Nenhum segmento criado.</Vazio>}
        <ul className="c360-segmentos">
          {lista.dados?.map((s) => (
            <li key={s.id}>
              <strong>{s.nome}</strong>
              {s.descricao && <span>{s.descricao}</span>}
              <code>{JSON.stringify(s.regra)}</code>
            </li>
          ))}
        </ul>
      </div>
      {resumo.permissoes.segmento && (
        <form className="grupo-cartao c360-form" onSubmit={salvar}>
          <h2>Novo segmento</h2>
          <label>
            Nome
            <input name="nome" required minLength={3} maxLength={80} />
          </label>
          <label>
            Descrição
            <input name="descricao" maxLength={300} />
          </label>
          <label>
            Regra (JsonLogic)
            <textarea
              value={regra}
              onChange={(e) => validar(e.target.value)}
              rows={4}
              spellCheck={false}
              aria-invalid={!!erroRegra}
            />
          </label>
          {erroRegra && <p className="grupo-erro">{erroRegra}</p>}
          <p className="grupo-ajuda">
            Campos disponíveis: empresas, tiposEmpresa, papeis, qualidade, temDocumento, temEmail, temTelefone,
            recenciaDias, compras12m, valor12mReais, consentimentos. O editor visual entra numa próxima etapa.
          </p>
          {acao.avisos}
          <button type="submit" className="plat-botao" disabled={acao.ocupado || !!erroRegra}>
            Salvar segmento
          </button>
        </form>
      )}
    </div>
  );
}

// ---------- Perfil ----------

type AbaPerfil = "geral" | "linha" | "consentimentos" | "familia" | "conflitos" | "historico";

function PerfilPessoa({ id, resumo }: { id: string; resumo: Resumo }) {
  const navegar = useNavigate();
  const r = useCarregar(async () => api.c360.perfil.query({ pessoaId: id }), [id]);
  const [aba, setAba] = useState<AbaPerfil>("geral");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Montando o perfil…" />;
  const perfil = r.dados;
  if (perfil.status !== "ativa")
    return (
      <div className="grupo-pagina">
        <Voltar />
        <div className="grupo-cartao">
          <h2>Cadastro {perfil.status === "unificada" ? "unificado" : "encerrado"}</h2>
          <p>
            {perfil.status === "unificada"
              ? "Esta pessoa foi unificada com outra. O identificador antigo não é reaproveitado."
              : "Esta pessoa não tem mais cadastros ligados."}
          </p>
          {perfil.redirecionar && (
            <button
              type="button"
              className="plat-botao"
              onClick={() => navegar(`/plataforma/clientes-360/${perfil.redirecionar}`)}
            >
              Abrir o perfil atual
            </button>
          )}
        </div>
      </div>
    );
  const abas: [AbaPerfil, string][] = [
    ["geral", "Visão geral"],
    ["linha", "Linha do tempo"],
    ["consentimentos", "Consentimentos"],
    ["familia", "Família e relações"],
    ["conflitos", `Conflitos${perfil.conflitos.length ? ` (${perfil.conflitos.length})` : ""}`],
    ["historico", "Histórico de unificação"],
  ];
  return (
    <div className="grupo-pagina">
      <Voltar />
      <AvisoExemplo resumo={resumo} />
      <Cabecalho perfil={perfil} />
      <Abas id="perfil" rotulo="Seções do perfil" abas={abas} atual={aba} mudar={setAba} />
      <section role="tabpanel" id="painel-perfil" aria-labelledby={`aba-perfil-${aba}`} className="c360-painel">
        {aba === "geral" && <Geral perfil={perfil} />}
        {aba === "linha" && <LinhaDoTempo perfil={perfil} />}
        {aba === "consentimentos" && <Consentimentos perfil={perfil} resumo={resumo} aoMudar={r.recarregar} />}
        {aba === "familia" && <Familia perfil={perfil} />}
        {aba === "conflitos" && (
          <Conflitos perfil={perfil} podeRevisar={resumo.permissoes.revisar} aoMudar={r.recarregar} />
        )}
        {aba === "historico" && (
          <Historico perfil={perfil} podeRevisar={resumo.permissoes.revisar} aoMudar={r.recarregar} />
        )}
      </section>
    </div>
  );
}

function Voltar() {
  return (
    <Link to="/plataforma/clientes-360" className="c360-voltar">
      <ArrowLeft aria-hidden="true" /> Cliente 360
    </Link>
  );
}

function Cabecalho({ perfil }: { perfil: PerfilAtivo }) {
  const p = perfil.pessoa;
  return (
    <header className="grupo-cartao c360-cabecalho">
      <Iniciais nome={p.nome} />
      <div className="c360-cabecalho-texto">
        <span className="grupo-eyebrow">
          {p.tipoPessoa === "PJ" ? "Pessoa jurídica" : "Pessoa"} · desde {data(p.criadaEm)}
        </span>
        <h1>{p.nome}</h1>
        {p.nomeOrigem && (
          <p className="grupo-ajuda">
            Nome vindo de {p.nomeOrigem.empresa} ({p.nomeOrigem.sistema},{" "}
            {FONTE[p.nomeOrigem.tipoFonte] ?? p.nomeOrigem.tipoFonte})
          </p>
        )}
        <div className="c360-chips">
          {p.empresas.map((e) => (
            <span key={e.id} className="c360-chip">
              {e.nome}
            </span>
          ))}
          {p.segmentos.map((s) => (
            <span key={s.id} className="c360-chip segmento">
              {s.nome}
            </span>
          ))}
        </div>
      </div>
      <Qualidade valor={p.qualidade} faltando={p.faltando} />
    </header>
  );
}

function Origem({ origem }: { origem: { empresa: string; sistema: string; tipoFonte: string } | null }) {
  if (!origem) return null;
  return (
    <span className="c360-origem">
      {origem.empresa} · {origem.sistema} · {FONTE[origem.tipoFonte] ?? origem.tipoFonte}
    </span>
  );
}

function Geral({ perfil }: { perfil: PerfilAtivo }) {
  const rotuloIdentidade = { documento: "CPF/CNPJ", email: "E-mail", telefone: "Telefone" } as const;
  return (
    <div className="c360-grade">
      <div className="grupo-cartao">
        <h2>Identidades</h2>
        {perfil.identidadeMascarada && <p className="grupo-ajuda">Mascaradas para o seu perfil de acesso.</p>}
        {perfil.identidades.length === 0 && <Vazio>Nenhum documento, telefone ou e-mail válido.</Vazio>}
        <ul className="c360-identidades">
          {perfil.identidades.map((i) => (
            <li key={`${i.tipo}-${i.valor}`}>
              <span className="grupo-eyebrow">{rotuloIdentidade[i.tipo]}</span>
              <strong>{i.valor}</strong>
              <span className={`c360-forca ${i.forca}`}>
                {i.forca === "forte" ? "forte" : i.forca === "media" ? "média" : "fraca"}
                {i.verificada ? " · verificada" : ""}
              </span>
              <Origem origem={i.origem} />
            </li>
          ))}
          {perfil.nascimento && (
            <li>
              <span className="grupo-eyebrow">Nascimento</span>
              <strong>
                {perfil.nascimento.valor.length === 4
                  ? perfil.nascimento.valor
                  : data(`${perfil.nascimento.valor}T12:00:00`)}
              </strong>
              <Origem origem={perfil.nascimento.origem} />
            </li>
          )}
          {perfil.endereco && (
            <li>
              <span className="grupo-eyebrow">Endereço</span>
              <strong>{perfil.endereco.valor}</strong>
              <Origem origem={perfil.endereco.origem} />
            </li>
          )}
        </ul>
      </div>
      <div className="grupo-cartao">
        <h2>Próximas ações</h2>
        {perfil.proximasAcoes.length === 0 && <Vazio>Nenhuma ação sugerida agora.</Vazio>}
        {perfil.proximasAcoes.map((a) => (
          <article key={a.tipo} className="c360-acao">
            <strong>{a.rotulo}</strong>
            <ol>
              {a.motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
          </article>
        ))}
        {perfil.scores.map((s) => (
          <article key={s.tipo} className="c360-acao score">
            <strong>
              RFM: {s.rotulo} <span className="num">({s.valor}/100)</span>
            </strong>
            <ol>
              {s.motivos.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ol>
            <span className="grupo-ajuda">Calculado {quando(s.calculadoEm)}</span>
          </article>
        ))}
        <p className="grupo-ajuda">Antes de contatar, confira o limite de contatos do grupo.</p>
      </div>
      <div className="grupo-cartao">
        <h2>Empresas e vínculos</h2>
        {perfil.vinculos.length === 0 && <Vazio>Sem vínculo registrado.</Vazio>}
        <ul className="c360-vinculos">
          {perfil.vinculos.map((v) => (
            <li key={`${v.empresaId}-${v.papel}-${v.sistema}`}>
              <strong>{PAPEL[v.papel] ?? v.papel}</strong>
              <span>
                {v.empresa} · {v.sistema} · desde {data(v.desde)}
              </span>
            </li>
          ))}
        </ul>
        <h3 className="c360-sub">Cadastros de origem ({perfil.registros.length})</h3>
        <ul className="c360-vinculos">
          {perfil.registros.map((r) => (
            <li key={r.id}>
              <strong>{r.nome}</strong>
              <span>
                {r.empresa} · {r.sistema} · {FONTE[r.tipoFonte] ?? r.tipoFonte} · {quando(r.atualizadoEm)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LinhaDoTempo({ perfil }: { perfil: PerfilAtivo }) {
  const [itens, setItens] = useState(perfil.linhaDoTempo.itens);
  const [proximo, setProximo] = useState(perfil.linhaDoTempo.proximo);
  const acao = useAcao();
  const mais = () =>
    acao.executar(async () => {
      if (!proximo) return;
      const r = await api.c360.perfil.query({ pessoaId: perfil.pessoa.id, antesDe: proximo });
      if (r.status !== "ativa") return;
      setItens((atual) => [...atual, ...r.linhaDoTempo.itens.filter((i) => !atual.some((x) => x.id === i.id))]);
      setProximo(r.linhaDoTempo.proximo);
    }, "");
  return (
    <div className="grupo-cartao">
      <h2>Linha do tempo de todas as empresas</h2>
      {itens.length === 0 && <Vazio>Nenhum evento registrado.</Vazio>}
      <ol className="c360-linha-tempo">
        {itens.map((e) => (
          <li key={e.id} className={`contrato-${e.contrato}`}>
            <span className="c360-ponto" aria-hidden="true" />
            <div>
              <strong>{e.titulo}</strong>
              <span>
                {e.empresa} · {data(e.em)}
                {e.valorCentavos ? ` · ${reais(e.valorCentavos)}` : ""}
              </span>
            </div>
          </li>
        ))}
      </ol>
      {acao.avisos}
      {proximo && (
        <button type="button" className="plat-botao sec" disabled={acao.ocupado} onClick={mais}>
          <Clock aria-hidden="true" /> Carregar mais antigos
        </button>
      )}
    </div>
  );
}

function Consentimentos({ perfil, resumo, aoMudar }: { perfil: PerfilAtivo; resumo: Resumo; aoMudar: () => void }) {
  const acao = useAcao();
  const revogar = (c: PerfilAtivo["consentimentos"][number]) => {
    if (
      !window.confirm(
        `Revogar ${FINALIDADE[c.finalidade]} por ${CANAL[c.canal]} em ${c.empresa}? Vale só para essa empresa.`,
      )
    )
      return;
    void acao
      .executar(
        () =>
          api.c360.consentimentos.revogar.mutate({
            pessoaId: perfil.pessoa.id,
            empresaId: c.empresaId,
            finalidade: c.finalidade,
            canal: c.canal,
            origem: "tela do Cliente 360",
          }),
        "Consentimento revogado nesta empresa.",
      )
      .then((ok) => ok && aoMudar());
  };
  return (
    <div className="grupo-cartao">
      <h2>Consentimentos por empresa, finalidade e canal</h2>
      <p className="grupo-ajuda">
        Cada empresa tem os seus: unificar cadastros nunca leva um consentimento de uma empresa para outra. Se dois
        cadastros da mesma empresa discordam, vale o mais restritivo.
      </p>
      {acao.avisos}
      {perfil.consentimentos.length === 0 && <Vazio>Nenhum consentimento registrado.</Vazio>}
      {perfil.consentimentos.length > 0 && (
        <div className="otica-tabela-rolagem">
          <table className="otica-tabela">
            <thead>
              <tr>
                <th>Empresa</th>
                <th>Finalidade</th>
                <th>Canal</th>
                <th>Situação</th>
                <th>Recibo</th>
                <th>
                  <span className="so-leitor">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {perfil.consentimentos.map((c) => (
                <tr key={`${c.empresaId}-${c.finalidade}-${c.canal}`}>
                  <td>{c.empresa}</td>
                  <td>{FINALIDADE[c.finalidade] ?? c.finalidade}</td>
                  <td>{CANAL[c.canal] ?? c.canal}</td>
                  <td>
                    <span className={`otica-status ${c.status === "concedido" ? "paga" : "cancelada"}`}>
                      {c.status === "concedido" ? "Concedido" : "Revogado"}
                    </span>
                    {c.conflito && <span className="c360-conflito">Cadastros discordam: vale o revogado</span>}
                  </td>
                  <td>
                    versão {c.recibo.versaoTexto} · {c.recibo.origem} · {data(c.recibo.coletadoEm)}
                  </td>
                  <td>
                    {c.status === "concedido" && resumo.permissoes.consentimento && (
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        disabled={acao.ocupado}
                        onClick={() => revogar(c)}
                      >
                        Revogar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Familia({ perfil }: { perfil: PerfilAtivo }) {
  return (
    <div className="grupo-cartao">
      <h2>Família e relações</h2>
      <p className="grupo-ajuda">
        Relações registradas nos contratos e cadastros (cônjuge na escritura, dependentes, fiador, sócio).
      </p>
      {perfil.familia.length === 0 && <Vazio>Nenhuma relação registrada.</Vazio>}
      <ul className="c360-familia">
        <li className="raiz">
          <Users aria-hidden="true" /> <strong>{perfil.pessoa.nome}</strong>
          <ul>
            {perfil.familia.map((f) => (
              <li key={f.id}>
                <span className="c360-chip">{RELACAO[f.tipo] ?? f.tipo}</span>{" "}
                <Link to={`/plataforma/clientes-360/${f.pessoaId}`}>{f.nome}</Link>
                <span className="grupo-ajuda"> · fonte: {f.fonte}</span>
              </li>
            ))}
          </ul>
        </li>
      </ul>
    </div>
  );
}

function Conflitos({
  perfil,
  podeRevisar,
  aoMudar,
}: {
  perfil: PerfilAtivo;
  podeRevisar: boolean;
  aoMudar: () => void;
}) {
  if (perfil.conflitos.length === 0)
    return (
      <div className="grupo-cartao">
        <Vazio>Nenhum conflito pendente para esta pessoa.</Vazio>
      </div>
    );
  return (
    <div className="otica-grade">
      {perfil.conflitos.map((c) =>
        podeRevisar ? (
          <DecisaoPar
            key={c.julgamentoId}
            lados={c.lados}
            probabilidade={c.probabilidade}
            motivo={c.motivo}
            situacao={c.situacao === "bloqueado" ? "Bloqueado por um “não é a mesma pessoa”" : undefined}
            aoDecidir={aoMudar}
          />
        ) : (
          <div key={c.julgamentoId} className="grupo-cartao">
            <p>{c.motivo}</p>
            <p className="grupo-ajuda">Peça a quem revisa cadastros para decidir este par.</p>
          </div>
        ),
      )}
    </div>
  );
}

function Historico({
  perfil,
  podeRevisar,
  aoMudar,
}: {
  perfil: PerfilAtivo;
  podeRevisar: boolean;
  aoMudar: () => void;
}) {
  const acao = useAcao();
  const navegar = useNavigate();
  const desfazer = (eventoId: string) => {
    const motivo = window.prompt("Por que desfazer esta unificação?");
    if (!motivo || motivo.trim().length < 5) return;
    void acao
      .executar(
        () => api.c360.unificacao.desfazer.mutate({ eventoId, motivo: motivo.trim() }),
        "Unificação desfeita. Os registros voltaram a ser pessoas separadas.",
      )
      .then((ok) => {
        if (ok) {
          aoMudar();
          navegar(`/plataforma/clientes-360/${perfil.pessoa.id}`);
        }
      });
  };
  return (
    <div className="grupo-cartao">
      <h2>Histórico de unificação</h2>
      {acao.avisos}
      {perfil.historico.length === 0 && <Vazio>Nenhuma união ou separação registrada.</Vazio>}
      <ol className="c360-linha-tempo">
        {perfil.historico.map((h) => (
          <li key={h.id}>
            <span className="c360-ponto" aria-hidden="true" />
            <div>
              <strong>
                <GitMerge size={14} aria-hidden="true" /> {EVENTO_UNIFICACAO[h.tipo] ?? h.tipo}
              </strong>
              <span>
                {h.registros} cadastro{h.registros === 1 ? "" : "s"} · {h.motivo} · {h.autor} · {quando(h.em)}
              </span>
              {podeRevisar && h.podeDesfazer && (
                <button
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  onClick={() => desfazer(h.id)}
                >
                  <Undo2 aria-hidden="true" /> Desfazer
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
