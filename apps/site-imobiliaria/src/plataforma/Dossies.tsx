import {
  Archive,
  CheckCircle2,
  FileUp,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ScanSearch,
  Trash2,
  X,
} from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { api, mensagemErro } from "../lib/api";
import { type ColetaDocumento, conferirArquivoColeta, obterLocalizacaoDocumento } from "../lib/coleta-documento";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import { Abas, dataHora, useAcao, Vazio } from "./credito-comum";
import "./dossie.css";

type Catalogo = Awaited<ReturnType<typeof api.documentos.dossies.catalogo.query>>;
type ItemLista = Awaited<ReturnType<typeof api.documentos.dossies.listar.query>>[number];
type Detalhe = Awaited<ReturnType<typeof api.documentos.dossies.detalhar.query>>;
type Dossie = Detalhe["dossie"];
type Ficha = Dossie["ficha"];
type Parte = Ficha["partes"][number];
type Jornada = Dossie["jornada"];
type AbaDossie = "ficha" | "documentos" | "validacao" | "parecer" | "historico";

const SEMAFORO: Record<ItemLista["semaforo"], [string, string]> = {
  verde: ["Verde · pode seguir", "ok"],
  amarelo: ["Amarelo · pendências", "atencao"],
  vermelho: ["Vermelho · bloqueado", "ruim"],
};
const ESTADO: Record<Dossie["estado"], string> = {
  rascunho: "Rascunho",
  em_analise: "Em análise",
  aprovado: "Aprovado",
  aprovado_ressalvas: "Aprovado com ressalvas",
  reprovado: "Reprovado",
  arquivado: "Arquivado",
};
const SITUACAO_ITEM: Record<Detalhe["parecer"]["checklist"][number]["situacao"], [string, string]> = {
  ok: ["Aprovado", "ok"],
  pendente: ["Falta", "ruim"],
  aguardando_revisao: ["Aguardando revisão", "atencao"],
  vencido: ["Vencido", "ruim"],
  opcional: ["Opcional", ""],
};
const ESTADOS_CIVIS: [NonNullable<Parte["estadoCivil"]>, string][] = [
  ["solteiro", "Solteiro(a)"],
  ["casado", "Casado(a)"],
  ["uniao_estavel", "União estável"],
  ["divorciado", "Divorciado(a)"],
  ["separado", "Separado(a)"],
  ["viuvo", "Viúvo(a)"],
];
const REGIMES: [NonNullable<Parte["regimeBens"]>, string][] = [
  ["comunhao_parcial", "Comunhão parcial"],
  ["comunhao_universal", "Comunhão universal"],
  ["separacao_total", "Separação total"],
  ["participacao_final", "Participação final nos aquestos"],
];

function Semaforo({ valor }: { valor: ItemLista["semaforo"] }) {
  const [rotulo, classe] = SEMAFORO[valor];
  return (
    <span className={`cred-selo ${classe} dossie-semaforo`}>
      <span className={`dossie-luz ${valor}`} aria-hidden="true" /> {rotulo}
    </span>
  );
}

function lerBase64(arquivo: File): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    leitor.onload = () => resolver(String(leitor.result).split(",")[1] ?? "");
    leitor.onerror = () => rejeitar(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });
}

// ---------- Lista e criação ----------

export default function Dossies({
  podeEditar,
  podeDecidir,
  podeAdministrar = false,
}: {
  podeEditar: boolean;
  podeDecidir: boolean;
  podeAdministrar?: boolean;
}) {
  const cat = useCarregar(async () => api.documentos.dossies.catalogo.query(), []);
  const [arquivados, setArquivados] = useState(false);
  const lista = useCarregar(
    async () => api.documentos.dossies.listar.query({ incluirArquivados: arquivados }),
    [arquivados],
  );
  const [aberto, setAberto] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get("dossie");
    return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null;
  });
  const [criando, setCriando] = useState(false);
  const numeracao = useCarregar(() => api.documentos.dossies.numeracao.query(), [criando, aberto]);
  const acao = useAcao();
  if (cat.erro) return <Erro mensagem={cat.erro} tentar={cat.recarregar} />;
  if (!cat.dados) return <Carregando texto="Carregando dossiês…" />;
  const catalogo = cat.dados;

  const criar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    let id = "";
    const ok = await acao.executar(async () => {
      const d = await api.documentos.dossies.criar.mutate({
        jornada: f.get("jornada") as Jornada,
        titulo: String(f.get("titulo") ?? ""),
        imovelId: String(f.get("imovelId") ?? "").trim() || null,
      });
      id = d.id;
    }, "Dossiê criado. Preencha a ficha e importe os documentos.");
    if (ok) {
      setCriando(false);
      lista.recarregar();
      setAberto(id);
    }
  };

  if (aberto)
    return (
      <DetalheDossie
        key={aberto}
        id={aberto}
        catalogo={catalogo}
        podeEditar={podeEditar}
        podeDecidir={podeDecidir}
        voltar={() => {
          setAberto(null);
          lista.recarregar();
        }}
      />
    );

  return (
    <div className="cred-painel">
      <div className="grupo-cartao">
        <div className="grupo-topo">
          <h2>Dossiês de imobiliária e construtora</h2>
          <div className="grupo-acoes">
            <label className="dossie-check">
              <input type="checkbox" checked={arquivados} onChange={(e) => setArquivados(e.target.checked)} /> Mostrar
              arquivados
            </label>
            <button type="button" className="plat-botao sec peq" onClick={lista.recarregar}>
              <RefreshCw aria-hidden="true" /> Atualizar
            </button>
            {podeEditar && (
              <button
                type="button"
                className="plat-botao peq"
                onClick={() => setCriando(!criando)}
                aria-expanded={criando}
              >
                <Plus aria-hidden="true" /> Novo dossiê
              </button>
            )}
          </div>
        </div>
        <p className="grupo-ajuda">
          Ficha do negócio, documentos importados de uma vez, validação em camadas (dígitos, cruzamento entre
          documentos, autenticidade do arquivo, prazos e PLD) e conferência gratuita nas fontes oficiais. A IA aponta
          indícios; quem decide é uma pessoa.
        </p>
        {numeracao.dados && (
          <p className="grupo-ajuda">
            Último número utilizado: <strong>{numeracao.dados.ultimoNumero}</strong>. Próximo número previsto:{" "}
            <strong>{numeracao.dados.proximoNumero ?? "limite atingido"}</strong>. O servidor confirma a sequência ao
            criar.
          </p>
        )}
        {numeracao.erro && <p role="alert">Não foi possível conferir a sequência: {numeracao.erro}</p>}
        {acao.avisos}
        {podeAdministrar && (
          <details className="grupo-ajuda">
            <summary>Continuar a numeração do arquivo histórico</summary>
            <p>
              Informe o último número utilizado. Para iniciar a sequência a partir do acervo, registre o maior número
              confirmado e sua fonte; isso não altera os códigos dos imóveis. Números já atribuídos são preservados e a
              sequência nunca retrocede.
            </p>
            <form
              className="grupo-form"
              onSubmit={(e) => {
                e.preventDefault();
                const formulario = e.currentTarget;
                const dados = new FormData(formulario);
                void acao.executar(async () => {
                  await api.documentos.dossies.continuarNumeracao.mutate({
                    ultimoNumero: Number(dados.get("ultimoNumero")),
                    referencia: String(dados.get("referencia") ?? ""),
                  });
                  formulario.reset();
                }, "Histórico registrado. Os próximos dossiês continuarão após o último número utilizado.");
              }}
            >
              <label>
                Último número utilizado
                <input name="ultimoNumero" type="number" min="0" max={Number.MAX_SAFE_INTEGER - 1} step="1" required />
              </label>
              <label>
                Referência do arquivo histórico
                <input
                  name="referencia"
                  minLength={5}
                  maxLength={240}
                  required
                  placeholder="Livro de dossiês ou sistema de origem"
                />
              </label>
              <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
                Registrar continuidade
              </button>
            </form>
          </details>
        )}
        {criando && (
          <form className="grupo-form dossie-novo" onSubmit={(e) => void criar(e)}>
            <label>
              Jornada
              <select name="jornada" required defaultValue="captacao_venda">
                {catalogo.jornadas.map((j) => (
                  <option key={j.jornada} value={j.jornada}>
                    {j.rotulo}
                  </option>
                ))}
              </select>
            </label>
            <p className="grupo-ajuda inteiro">
              Número do dossiê: gerado automaticamente ao criar, em sequência. O número não é o código do imóvel.
            </p>
            <label>
              Título
              <input
                name="titulo"
                required
                minLength={3}
                maxLength={160}
                placeholder="ex.: CA2615 · Casa Jardim Europa"
              />
            </label>
            <label>
              Código do imóvel no acervo (opcional)
              <input name="imovelId" maxLength={80} placeholder="ex.: CA2615" />
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                <Save aria-hidden="true" /> Criar
              </button>
              <button type="button" className="plat-botao sec" onClick={() => setCriando(false)}>
                <X aria-hidden="true" /> Cancelar
              </button>
            </div>
          </form>
        )}
        {lista.erro ? (
          <Erro mensagem={lista.erro} tentar={lista.recarregar} />
        ) : !lista.dados ? (
          <Carregando texto="Carregando…" />
        ) : lista.dados.length === 0 ? (
          <Vazio>Nenhum dossiê ainda. Comece por "Novo dossiê".</Vazio>
        ) : (
          <div className="cred-rolagem">
            <table className="cred-tabela">
              <caption className="so-leitor">Dossiês</caption>
              <thead>
                <tr>
                  <th scope="col">Dossiê</th>
                  <th scope="col">Jornada</th>
                  <th scope="col">Partes</th>
                  <th scope="col">Semáforo</th>
                  <th scope="col">Situação</th>
                  <th scope="col">Atualizado</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {lista.dados.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <strong>
                        {d.numero ? `Dossiê nº ${d.numero} · ` : ""}
                        {d.titulo}
                      </strong>
                      <div className="grupo-ajuda">
                        {d.documentos} documento(s){d.exemplo ? " · exemplo" : ""}
                      </div>
                    </td>
                    <td>{catalogo.jornadas.find((j) => j.jornada === d.jornada)?.rotulo}</td>
                    <td>{d.partes.map((p) => p.nome || p.papel).join(", ") || "—"}</td>
                    <td>
                      <Semaforo valor={d.semaforo} />
                      <div className="grupo-ajuda">
                        {d.contagem.bloqueio} bloqueio(s) · {d.contagem.atencao} atenção · {d.contagem.pendentes}{" "}
                        pendente(s)
                      </div>
                    </td>
                    <td>{ESTADO[d.estado]}</td>
                    <td className="num">{dataHora(d.atualizadoEm)}</td>
                    <td>
                      <button type="button" className="plat-botao sec peq" onClick={() => setAberto(d.id)}>
                        Abrir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Detalhe ----------

function DetalheDossie(props: {
  id: string;
  catalogo: Catalogo;
  podeEditar: boolean;
  podeDecidir: boolean;
  voltar: () => void;
}) {
  const det = useCarregar(async () => api.documentos.dossies.detalhar.query({ id: props.id }), [props.id]);
  const [aba, setAba] = useState<AbaDossie>("ficha");
  const [arquivando, setArquivando] = useState(false);
  const acao = useAcao();
  if (det.erro) return <Erro mensagem={det.erro} tentar={det.recarregar} />;
  if (!det.dados) return <Carregando texto="Abrindo dossiê…" />;
  const { dossie, parecer } = det.dados;
  const arquivado = dossie.estado === "arquivado";
  const editavel = props.podeEditar && !arquivado;

  const arquivar = (motivo: string) => {
    void acao
      .executar(
        () => api.documentos.dossies.arquivar.mutate({ id: dossie.id, versaoRegistro: dossie.versaoRegistro, motivo }),
        "Dossiê arquivado.",
      )
      .then((ok) => ok && props.voltar());
  };
  const reabrir = () =>
    void acao
      .executar(
        () => api.documentos.dossies.reabrir.mutate({ id: dossie.id, versaoRegistro: dossie.versaoRegistro }),
        "Dossiê reaberto.",
      )
      .then((ok) => ok && det.recarregar());

  const abas: [AbaDossie, string][] = [
    ["ficha", "Ficha"],
    ["documentos", `Documentos (${dossie.documentos.length})`],
    ["validacao", `Validação (${parecer.contagem.bloqueio + parecer.contagem.atencao})`],
    ["parecer", "Parecer e decisão"],
    ["historico", "Histórico"],
  ];
  return (
    <section className="grupo-cartao" aria-labelledby="titulo-dossie">
      <div className="grupo-topo">
        <div>
          <button type="button" className="plat-botao sec peq" onClick={props.voltar}>
            ← Dossiês
          </button>
          <h2 id="titulo-dossie">
            {dossie.numero ? `Dossiê nº ${dossie.numero} · ` : ""}
            {dossie.titulo}
          </h2>
          <p className="grupo-ajuda">
            {props.catalogo.jornadas.find((j) => j.jornada === dossie.jornada)?.rotulo} · {ESTADO[dossie.estado]}
            {dossie.imovelId ? ` · imóvel ${dossie.imovelId}` : ""}
            {dossie.exemplo ? " · exemplo fictício" : ""}
          </p>
        </div>
        <div className="grupo-acoes">
          <Semaforo valor={parecer.semaforo} />
          <button type="button" className="plat-botao sec peq" onClick={det.recarregar}>
            <RefreshCw aria-hidden="true" /> Atualizar
          </button>
          {editavel && (
            <button
              type="button"
              className="plat-botao sec peq perigo"
              onClick={() => setArquivando(true)}
              disabled={acao.ocupado}
            >
              <Trash2 aria-hidden="true" /> Excluir
            </button>
          )}
          {arquivado && props.podeEditar && (
            <button type="button" className="plat-botao peq" onClick={reabrir} disabled={acao.ocupado}>
              <RotateCcw aria-hidden="true" /> Reabrir
            </button>
          )}
        </div>
      </div>
      {arquivado && (
        <p className="grupo-aviso" role="note">
          <Archive size={16} aria-hidden="true" /> Arquivado: {dossie.motivoArquivamento}
        </p>
      )}
      {acao.avisos}
      {arquivando && (
        <form
          className="grupo-form"
          aria-label="Arquivar dossiê"
          onSubmit={(e) => {
            e.preventDefault();
            arquivar(String(new FormData(e.currentTarget).get("motivo") ?? "").trim());
          }}
        >
          <p className="grupo-ajuda inteiro">
            O dossiê será arquivado e poderá ser reaberto. Documentos, número e histórico serão preservados.
          </p>
          <label className="inteiro">
            Motivo do arquivamento
            <textarea name="motivo" required minLength={5} maxLength={300} />
          </label>
          <div className="grupo-acoes inteiro">
            <button type="submit" className="plat-botao perigo" disabled={acao.ocupado}>
              Confirmar arquivamento
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() => setArquivando(false)}
            >
              Manter dossiê
            </button>
          </div>
        </form>
      )}
      <p className="dossie-contagem">
        <span>
          <strong>{parecer.contagem.ok}</strong> itens aprovados
        </span>
        <span>
          <strong>{parecer.contagem.pendentes}</strong> obrigatórios pendentes
        </span>
        <span>
          <strong>{parecer.contagem.atencao}</strong> pontos de atenção
        </span>
        <span>
          <strong>{parecer.contagem.bloqueio}</strong> bloqueios
        </span>
      </p>
      <Abas id="dossie" rotulo="Seções do dossiê" abas={abas} atual={aba} mudar={setAba} />
      <div role="tabpanel" id={`painel-dossie-${aba}`} aria-labelledby={`aba-dossie-${aba}`} className="cred-painel">
        {aba === "ficha" && (
          <FichaEditavel dossie={dossie} catalogo={props.catalogo} editavel={editavel} salvo={det.recarregar} />
        )}
        {aba === "documentos" && (
          <DocumentosDossie detalhe={det.dados} editavel={editavel} atualizar={det.recarregar} />
        )}
        {aba === "validacao" && (
          <Validacao detalhe={det.dados} podeDecidir={props.podeDecidir && !arquivado} atualizar={det.recarregar} />
        )}
        {aba === "parecer" && (
          <ParecerDecisao
            detalhe={det.dados}
            podeDecidir={props.podeDecidir && !arquivado}
            podeEditar={editavel}
            atualizar={det.recarregar}
          />
        )}
        {aba === "historico" && (
          <ol className="cred-lista-simples">
            {[...dossie.historico].reverse().map((h) => (
              <li key={`${h.em}-${h.acao}-${h.autor}-${h.detalhe ?? ""}-${(h.campos ?? []).join(",")}`}>
                {dataHora(h.em)} · {h.autor} · {h.acao.replace(/_/g, " ")}
                {h.detalhe ? ` (${h.detalhe})` : ""}
                {h.campos?.length ? <div className="grupo-ajuda">Campos: {h.campos.join(", ")}</div> : null}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

// ---------- Ficha com Editar / Salvar / Cancelar ----------

const PAPEIS_POR_JORNADA: Record<Jornada, Parte["papel"][]> = {
  captacao_venda: ["proprietario", "conjuge_proprietario", "procurador"],
  captacao_locacao: ["proprietario", "conjuge_proprietario", "procurador"],
  compra: ["comprador", "conjuge_comprador", "proprietario", "conjuge_proprietario", "procurador"],
  locacao_inquilino: ["inquilino", "conjuge_inquilino", "fiador", "conjuge_fiador", "procurador"],
};
const novaParte = (papel: Parte["papel"]): Parte => ({
  id: crypto.randomUUID(),
  papel,
  pessoaId: null,
  nome: "",
  cpf: "",
  rg: "",
  estadoCivil: null,
  regimeBens: null,
  profissao: "",
  telefone: "",
  email: "",
  endereco: "",
  pep: null,
});
const reaisParaCentavos = (v: string) => {
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return v.trim() && Number.isFinite(n) ? Math.round(n * 100) : null;
};
const centavosParaReais = (c: number | null) =>
  c === null ? "" : (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
const numeroOuNulo = (v: string) => {
  const n = Number(v.replace(",", "."));
  return v.trim() && Number.isFinite(n) ? n : null;
};

/** Campo em modo leitura: mesmo desenho do formulário, sem controle editável. */
function Leitura({ rotulo, valor, inteiro }: { rotulo: string; valor: string; inteiro?: boolean }) {
  return (
    <div className={`dossie-campo${inteiro ? " inteiro" : ""}`}>
      <span>{rotulo}</span>
      <span className="dossie-valor">{valor || "—"}</span>
    </div>
  );
}

function FichaEditavel(props: { dossie: Dossie; catalogo: Catalogo; editavel: boolean; salvo: () => void }) {
  const { dossie } = props;
  const [editando, setEditando] = useState(false);
  const consultaParte = useRef(0);
  const [buscandoParte, setBuscandoParte] = useState(false);
  const [erroParte, setErroParte] = useState("");
  const [rascunho, setRascunho] = useState<{ titulo: string; ficha: Ficha }>({
    titulo: dossie.titulo,
    ficha: structuredClone(dossie.ficha),
  });
  const acao = useAcao();
  const f = editando ? rascunho.ficha : dossie.ficha;
  const locacao = dossie.jornada === "captacao_locacao" || dossie.jornada === "locacao_inquilino";
  const venda = dossie.jornada === "captacao_venda" || dossie.jornada === "compra";
  const rotuloPapel = (p: Parte["papel"]) => props.catalogo.papeis.find((x) => x.papel === p)?.rotulo ?? p;

  const mudar = (fn: (f: Ficha) => void) =>
    setRascunho((r) => {
      const ficha = structuredClone(r.ficha);
      fn(ficha);
      return { ...r, ficha };
    });
  const mudarParte = (id: string, campo: keyof Parte, valor: Parte[keyof Parte]) =>
    mudar((x) => {
      const p = x.partes.find((y) => y.id === id);
      if (p) (p as Record<string, unknown>)[campo] = valor;
    });
  const buscarParte = async (parte: Parte, pessoaId: string) => {
    const vez = ++consultaParte.current;
    setErroParte("");
    if (!pessoaId || pessoaId === parte.pessoaId) {
      setBuscandoParte(false);
      return;
    }
    setBuscandoParte(true);
    try {
      const pessoa = await api.pessoas.clientes.referencia.query({ pessoaId });
      if (vez !== consultaParte.current) return;
      if (!pessoa) throw Error("Cadastro indisponível. Escolha outra pessoa.");
      if (
        [parte.nome, parte.cpf, parte.rg, parte.telefone, parte.email, parte.endereco].some(Boolean) &&
        !window.confirm(
          "Selecionar outra pessoa reinicia os dados pessoais desta parte no rascunho para evitar misturar documentos. Você pode cancelar a edição para recuperar a ficha salva. Continuar?",
        )
      )
        return;
      mudar((x) => {
        const indice = x.partes.findIndex((p) => p.id === parte.id);
        if (indice >= 0)
          x.partes[indice] = { ...novaParte(parte.papel), id: parte.id, pessoaId: pessoa.id, nome: pessoa.nome };
      });
    } catch (e) {
      if (vez === consultaParte.current) setErroParte(mensagemErro(e));
    } finally {
      if (vez === consultaParte.current) setBuscandoParte(false);
    }
  };
  const editar = () => {
    consultaParte.current++;
    setBuscandoParte(false);
    setErroParte("");
    setRascunho({ titulo: dossie.titulo, ficha: structuredClone(dossie.ficha) });
    setEditando(true);
  };
  const cancelar = () => {
    consultaParte.current++;
    setBuscandoParte(false);
    setErroParte("");
    setRascunho({ titulo: dossie.titulo, ficha: structuredClone(dossie.ficha) });
    setEditando(false);
  };
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (buscandoParte) return;
    const ok = await acao.executar(
      () =>
        api.documentos.dossies.salvar.mutate({
          id: dossie.id,
          versaoRegistro: dossie.versaoRegistro,
          alteracao: {
            titulo: rascunho.titulo,
            partes: rascunho.ficha.partes,
            imovel: rascunho.ficha.imovel,
            condicoes: rascunho.ficha.condicoes,
            bancario: rascunho.ficha.bancario,
          },
        }),
      "Ficha salva. O parecer foi recalculado.",
    );
    if (ok) {
      setEditando(false);
      props.salvo();
    }
  };
  const campo = (
    rotulo: string,
    valor: string,
    mudarValor: (v: string) => void,
    extra: { tipo?: string; max?: number; inteiro?: boolean; dica?: string } = {},
  ) =>
    editando ? (
      <label className={extra.inteiro ? "inteiro" : undefined}>
        {rotulo}
        <input
          type={extra.tipo ?? "text"}
          value={valor}
          maxLength={extra.max ?? 160}
          placeholder={extra.dica}
          onChange={(e) => mudarValor(e.target.value)}
        />
      </label>
    ) : (
      <Leitura rotulo={rotulo} valor={valor} inteiro={extra.inteiro} />
    );
  const escolha = <T extends string>(
    rotulo: string,
    valor: T | null,
    opcoes: [T, string][],
    mudarValor: (v: T | null) => void,
  ) =>
    editando ? (
      <label>
        {rotulo}
        <select value={valor ?? ""} onChange={(e) => mudarValor((e.target.value || null) as T | null)}>
          <option value="">—</option>
          {opcoes.map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <Leitura rotulo={rotulo} valor={opcoes.find(([v]) => v === valor)?.[1] ?? ""} />
    );

  return (
    <form onSubmit={(e) => void salvar(e)}>
      <div className="grupo-topo">
        <h3>Ficha do negócio</h3>
        {props.editavel && (
          <div className="grupo-acoes">
            {editando ? (
              <>
                {/* key: botão novo no DOM, senão o clique em "Editar" vira submit ao trocar o tipo. */}
                <button key="salvar" type="submit" className="plat-botao peq" disabled={acao.ocupado || buscandoParte}>
                  <Save aria-hidden="true" /> {acao.ocupado ? "Salvando…" : "Salvar"}
                </button>
                <button
                  key="cancelar"
                  type="button"
                  className="plat-botao sec peq"
                  onClick={cancelar}
                  disabled={acao.ocupado}
                >
                  <X aria-hidden="true" /> Cancelar
                </button>
              </>
            ) : (
              <button key="editar" type="button" className="plat-botao peq" onClick={editar}>
                <Pencil aria-hidden="true" /> Editar
              </button>
            )}
          </div>
        )}
      </div>
      {acao.avisos}
      {erroParte && (
        <p role="alert" className="grupo-erro">
          {erroParte}
        </p>
      )}
      {buscandoParte && <p role="status">Conferindo pessoa selecionada…</p>}
      {editando && (
        <p className="grupo-ajuda" role="note">
          Editando. Ao salvar, o parecer é recalculado; se o dossiê já tinha decisão, ele volta para análise.
        </p>
      )}
      <div className="grupo-form">
        {campo(
          "Título do dossiê",
          editando ? rascunho.titulo : dossie.titulo,
          (v) => setRascunho((r) => ({ ...r, titulo: v })),
          { inteiro: true },
        )}
      </div>

      {!editando && props.editavel && <PreenchimentoAutomatico dossie={dossie} aplicado={props.salvo} />}

      <h3>Partes</h3>
      {f.partes.length === 0 && <Vazio>Nenhuma parte cadastrada.</Vazio>}
      {f.partes.map((p) => (
        <fieldset key={p.id} className="dossie-parte">
          <legend>
            {rotuloPapel(p.papel)}
            {p.nome ? ` · ${p.nome}` : ""}
          </legend>
          <div className="grupo-form">
            {editando && (
              <BuscaPessoa
                nome={`parte-${p.id}`}
                rotulo={`Buscar ${rotuloPapel(p.papel).toLowerCase()} no cadastro`}
                padrao={p.pessoaId ?? undefined}
                aoMudar={(id) => void buscarParte(p, id)}
              />
            )}
            {editando &&
              escolha(
                "Papel",
                p.papel,
                PAPEIS_POR_JORNADA[dossie.jornada].map((x) => [x, rotuloPapel(x)]),
                (v) => v && mudarParte(p.id, "papel", v),
              )}
            {campo("Nome completo", p.nome, (v) => mudarParte(p.id, "nome", v))}
            {campo("CPF", p.cpf, (v) => mudarParte(p.id, "cpf", v), { max: 20, dica: "000.000.000-00" })}
            {campo("RG e órgão emissor", p.rg, (v) => mudarParte(p.id, "rg", v), { max: 30 })}
            {campo("Profissão", p.profissao, (v) => mudarParte(p.id, "profissao", v), { max: 80 })}
            {escolha("Estado civil", p.estadoCivil, ESTADOS_CIVIS, (v) => mudarParte(p.id, "estadoCivil", v))}
            {(p.estadoCivil === "casado" || p.estadoCivil === "uniao_estavel") &&
              escolha("Regime de bens", p.regimeBens, REGIMES, (v) => mudarParte(p.id, "regimeBens", v))}
            {campo("Telefone", p.telefone, (v) => mudarParte(p.id, "telefone", v), { max: 30 })}
            {campo("E-mail", p.email, (v) => mudarParte(p.id, "email", v), { tipo: "email", max: 120 })}
            {campo("Endereço", p.endereco, (v) => mudarParte(p.id, "endereco", v), { max: 240, inteiro: true })}
            {escolha(
              "Pessoa politicamente exposta?",
              p.pep === null ? null : p.pep ? "sim" : "nao",
              [
                ["nao", "Não"],
                ["sim", "Sim"],
              ],
              (v) => mudarParte(p.id, "pep", v === null ? null : v === "sim"),
            )}
          </div>
          {editando && (
            <button
              type="button"
              className="plat-botao sec peq perigo"
              onClick={() => mudar((x) => (x.partes = x.partes.filter((y) => y.id !== p.id)))}
            >
              <Trash2 aria-hidden="true" /> Remover parte
            </button>
          )}
        </fieldset>
      ))}
      {editando && (
        <div className="grupo-acoes dossie-novas-partes">
          {PAPEIS_POR_JORNADA[dossie.jornada].map((papel) => (
            <button
              key={papel}
              type="button"
              className="plat-botao sec peq"
              onClick={() => mudar((x) => x.partes.push(novaParte(papel)))}
            >
              <Plus aria-hidden="true" /> {rotuloPapel(papel)}
            </button>
          ))}
        </div>
      )}

      <h3>Imóvel</h3>
      <div className="grupo-form">
        {escolha(
          "Origem",
          f.imovel.origem,
          [
            ["terceiro", "Imóvel de terceiro"],
            ["construtora", "Unidade da construtora do grupo"],
          ],
          (v) => v && mudar((x) => (x.imovel.origem = v)),
        )}
        {campo("Código no acervo", f.imovel.codigoImovel, (v) => mudar((x) => (x.imovel.codigoImovel = v)), {
          max: 40,
        })}
        {campo("Matrícula nº", f.imovel.matricula, (v) => mudar((x) => (x.imovel.matricula = v)), { max: 40 })}
        {campo("Cartório de registro", f.imovel.cartorio, (v) => mudar((x) => (x.imovel.cartorio = v)))}
        {campo("Endereço do imóvel", f.imovel.endereco, (v) => mudar((x) => (x.imovel.endereco = v)), {
          max: 240,
          inteiro: true,
        })}
        {campo("CEP", f.imovel.cep, (v) => mudar((x) => (x.imovel.cep = v)), { max: 12 })}
        {campo(
          "Área do terreno (m²)",
          f.imovel.areaTerreno?.toString() ?? "",
          (v) => mudar((x) => (x.imovel.areaTerreno = numeroOuNulo(v))),
          { max: 12 },
        )}
        {campo(
          "Área construída (m²)",
          f.imovel.areaConstruida?.toString() ?? "",
          (v) => mudar((x) => (x.imovel.areaConstruida = numeroOuNulo(v))),
          { max: 12 },
        )}
        {campo("Inscrição do IPTU", f.imovel.inscricaoIptu, (v) => mudar((x) => (x.imovel.inscricaoIptu = v)), {
          max: 40,
        })}
        {locacao &&
          campo("UC de energia (Energisa)", f.imovel.ucEnergia, (v) => mudar((x) => (x.imovel.ucEnergia = v)), {
            max: 40,
          })}
        {locacao &&
          campo("UC de água (SAMAE)", f.imovel.ucAgua, (v) => mudar((x) => (x.imovel.ucAgua = v)), { max: 40 })}
        {locacao &&
          campo(
            "Condomínio (R$)",
            centavosParaReais(f.imovel.valorCondominio),
            (v) => mudar((x) => (x.imovel.valorCondominio = reaisParaCentavos(v))),
            { max: 16 },
          )}
        {campo("Descrição do imóvel", f.imovel.descricao, (v) => mudar((x) => (x.imovel.descricao = v)), {
          max: 500,
          inteiro: true,
        })}
      </div>

      <h3>Condições</h3>
      <div className="grupo-form">
        {venda &&
          campo(
            "Valor de venda (R$)",
            centavosParaReais(f.condicoes.valor),
            (v) => mudar((x) => (x.condicoes.valor = reaisParaCentavos(v))),
            { max: 18 },
          )}
        {venda &&
          escolha(
            "Forma de pagamento",
            f.condicoes.formaPagamento,
            [
              ["a_vista", "À vista"],
              ["parcelado", "Parcelado"],
              ["financiado", "Financiado"],
            ],
            (v) => mudar((x) => (x.condicoes.formaPagamento = v)),
          )}
        {venda &&
          campo(
            "Comissão (%)",
            f.condicoes.comissaoPct?.toString() ?? "",
            (v) => mudar((x) => (x.condicoes.comissaoPct = numeroOuNulo(v))),
            { max: 6 },
          )}
        {locacao &&
          campo(
            "Aluguel (R$)",
            centavosParaReais(f.condicoes.aluguel),
            (v) => mudar((x) => (x.condicoes.aluguel = reaisParaCentavos(v))),
            { max: 16 },
          )}
        {dossie.jornada === "captacao_locacao" && (
          <>
            {campo(
              "% do 1º aluguel",
              f.condicoes.pctPrimeiroAluguel?.toString() ?? "",
              (v) => mudar((x) => (x.condicoes.pctPrimeiroAluguel = numeroOuNulo(v))),
              { max: 6 },
            )}
            {campo(
              "% de administração",
              f.condicoes.pctAdministracao?.toString() ?? "",
              (v) => mudar((x) => (x.condicoes.pctAdministracao = numeroOuNulo(v))),
              { max: 6 },
            )}
            {campo(
              "% na renovação",
              f.condicoes.pctRenovacao?.toString() ?? "",
              (v) => mudar((x) => (x.condicoes.pctRenovacao = numeroOuNulo(v))),
              { max: 6 },
            )}
            {escolha(
              "IPTU por conta de",
              f.condicoes.iptuPor,
              [
                ["proprietario", "Proprietário"],
                ["inquilino", "Inquilino"],
              ],
              (v) => mudar((x) => (x.condicoes.iptuPor = v)),
            )}
            {campo("Regra da pintura", f.condicoes.pinturaRegra, (v) => mudar((x) => (x.condicoes.pinturaRegra = v)), {
              max: 300,
            })}
          </>
        )}
        {dossie.jornada === "locacao_inquilino" &&
          escolha(
            "Garantia",
            f.condicoes.garantia,
            [
              ["fiador", "Fiador"],
              ["caucao", "Caução"],
              ["seguro_fianca", "Seguro-fiança"],
              ["titulo_capitalizacao", "Título de capitalização"],
              ["sem_garantia", "Sem garantia"],
            ],
            (v) => mudar((x) => (x.condicoes.garantia = v)),
          )}
        {campo("Captado por", f.condicoes.captadoPor, (v) => mudar((x) => (x.condicoes.captadoPor = v)), { max: 120 })}
        {campo("Observações", f.condicoes.observacoes, (v) => mudar((x) => (x.condicoes.observacoes = v)), {
          max: 1000,
          inteiro: true,
        })}
      </div>

      {dossie.jornada === "captacao_locacao" && (
        <>
          <h3>Dados bancários para o repasse</h3>
          <div className="grupo-form">
            {campo("Banco", f.bancario.banco, (v) => mudar((x) => (x.bancario.banco = v)), { max: 80 })}
            {campo("Agência", f.bancario.agencia, (v) => mudar((x) => (x.bancario.agencia = v)), { max: 20 })}
            {campo("Conta", f.bancario.conta, (v) => mudar((x) => (x.bancario.conta = v)), { max: 30 })}
            {campo("Chave Pix", f.bancario.pix, (v) => mudar((x) => (x.bancario.pix = v)), { max: 120 })}
            {campo("CPF do titular da conta", f.bancario.titularCpf, (v) => mudar((x) => (x.bancario.titularCpf = v)), {
              max: 20,
            })}
          </div>
        </>
      )}
      {editando && (
        <div className="grupo-acoes dossie-rodape">
          <button type="submit" className="plat-botao" disabled={acao.ocupado}>
            <Save aria-hidden="true" /> {acao.ocupado ? "Salvando…" : "Salvar ficha"}
          </button>
          <button type="button" className="plat-botao sec" onClick={cancelar} disabled={acao.ocupado}>
            <X aria-hidden="true" /> Cancelar edição
          </button>
        </div>
      )}
    </form>
  );
}

// ---------- Documentos: importar de uma vez, checklist e vínculos ----------

function DocumentosDossie(props: { detalhe: Detalhe; editavel: boolean; atualizar: () => void }) {
  const { dossie, parecer, documentos } = props.detalhe;
  const acao = useAcao();
  const [resultado, setResultado] = useState<Awaited<ReturnType<typeof api.documentos.dossies.importar.mutate>>>([]);
  const [progresso, setProgresso] = useState("");
  const [localizacao, setLocalizacao] = useState<ColetaDocumento["localizacao"] | null>(null);
  const [vinculando, setVinculando] = useState<{ item: string; parteId: string | null } | null>(null);
  const nomeParte = (id: string | null) => dossie.ficha.partes.find((p) => p.id === id)?.nome || "";

  const importar = async (
    arquivos: FileList | null,
    destino?: { item: string; parteId: string | null },
    origem: ColetaDocumento["origem"] = "arquivo",
  ) => {
    if (!arquivos?.length) return;
    const lista = [...arquivos].filter((a) => /\.(pdf|jpe?g|png)$/i.test(a.name));
    const todos: typeof resultado = [];
    await acao.executar(async () => {
      if (!lista.length) throw new Error("Nenhum PDF, JPG ou PNG na seleção.");
      if (!localizacao || Date.now() - Date.parse(localizacao.obtidaEm) > 5 * 60000)
        throw new Error("Confirme a localização recente antes de importar.");
      // Um arquivo por chamada: respeita o limite do corpo da requisição e mostra o progresso.
      for (const [i, a] of lista.entries()) {
        setProgresso(`Importando ${i + 1} de ${lista.length}: ${a.name}`);
        if (a.size > 8 * 1024 * 1024) {
          todos.push({
            nomeArquivo: a.name,
            situacao: "recusado",
            documentoId: null,
            tipo: null,
            item: null,
            mensagem: "Acima de 8 MB.",
          });
          continue;
        }
        try {
          const mime = (
            a.type === "image/jpg"
              ? "image/jpeg"
              : a.type || (a.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg")
          ) as "application/pdf";
          const imagem = await conferirArquivoColeta(a);
          const coleta: ColetaDocumento = { origem, localizacao, ...(imagem ? { imagem } : {}) };
          const r = await api.documentos.dossies.importar.mutate({
            id: dossie.id,
            arquivos: [
              {
                nomeArquivo: a.name.slice(0, 160),
                mime,
                coleta,
                conteudoBase64: await lerBase64(a),
                ...(destino ?? {}),
              },
            ],
          });
          todos.push(...r);
        } catch (e) {
          todos.push({
            nomeArquivo: a.name,
            situacao: "recusado",
            documentoId: null,
            tipo: null,
            item: null,
            mensagem: e instanceof Error ? e.message : "Falha na conferência deste arquivo.",
          });
        }
      }
      setProgresso("");
      setLocalizacao(null);
      setResultado(todos);
    }, `${lista.length} arquivo(s) processado(s). Confira os que ficaram sem classificação.`);
    props.atualizar();
  };

  const vincularExistente = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!vinculando) return;
    const documentoId = String(new FormData(e.currentTarget).get("documentoId") ?? "").trim();
    const ok = await acao.executar(
      () =>
        api.documentos.dossies.vincular.mutate({
          id: dossie.id,
          versaoRegistro: dossie.versaoRegistro,
          documentoId,
          ...vinculando,
        }),
      "Documento vinculado.",
    );
    if (ok) {
      setVinculando(null);
      props.atualizar();
    }
  };
  const desvincular = (documentoId: string, item: string) =>
    void acao
      .executar(
        () =>
          api.documentos.dossies.desvincular.mutate({
            id: dossie.id,
            versaoRegistro: dossie.versaoRegistro,
            documentoId,
            item,
          }),
        "Vínculo removido (o arquivo continua na central de documentos).",
      )
      .then((ok) => ok && props.atualizar());

  return (
    <div>
      {props.editavel && (
        <div className="dossie-importar">
          <h3>
            <FileUp aria-hidden="true" /> Importar todos os documentos de uma vez
          </h3>
          <p className="grupo-ajuda">
            Confirme a localização e escolha arquivos, uma pasta ou a câmera. O local informado pelo aparelho fica no
            registro privado e não comprova presença nem autenticidade. O antivírus depende de serviço configurado; sem
            verificação limpa não há aprovação para uso decisivo. A IA sugere campos e evidências para conferência.
            Receita, laudo ou exame são recusados.
          </p>
          <div className="grupo-acoes">
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={acao.ocupado}
              onClick={() =>
                void acao.executar(async () => {
                  setLocalizacao(null);
                  setLocalizacao(await obterLocalizacaoDocumento());
                }, "Localização registrada para esta coleta.")
              }
            >
              Confirmar localização
            </button>
            <label className="plat-botao sec peq">
              Fotografar documento
              <input
                type="file"
                accept="image/jpeg,image/png"
                capture="environment"
                className="so-leitor"
                disabled={!localizacao || acao.ocupado}
                onChange={(e) => void importar(e.target.files, undefined, "camera")}
              />
            </label>
            <label className="plat-botao peq">
              Escolher arquivos
              <input
                type="file"
                disabled={!localizacao || acao.ocupado}
                multiple
                accept=".pdf,.jpg,.jpeg,.png"
                className="so-leitor"
                onChange={(e) => void importar(e.target.files)}
              />
            </label>
            <label className="plat-botao sec peq">
              Escolher pasta
              <input
                type="file"
                disabled={!localizacao || acao.ocupado}
                multiple
                className="so-leitor"
                // @ts-expect-error atributo não padronizado, suportado pelos navegadores atuais
                webkitdirectory=""
                onChange={(e) => void importar(e.target.files)}
              />
            </label>
          </div>
          {progresso && <p role="status">{progresso}</p>}
          {acao.avisos}
          {resultado.length > 0 && (
            <ul className="dossie-resultado">
              {resultado.map((r) => (
                <li key={`${r.nomeArquivo}-${r.documentoId ?? r.situacao}-${r.item ?? ""}`} className={r.situacao}>
                  <strong>{r.nomeArquivo}</strong> ·{" "}
                  {
                    {
                      importado: "importado",
                      duplicado: "já existia, vinculado",
                      sem_classificacao: "sem classificação",
                      recusado: "recusado",
                    }[r.situacao]
                  }
                  {r.item ? ` → ${r.item}` : ""}
                  {r.mensagem ? <div className="grupo-ajuda">{r.mensagem}</div> : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <h3>Checklist da jornada</h3>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: A região de rolagem recebe foco para permitir percorrer a tabela pelo teclado. */}
      <section className="cred-rolagem" aria-label="Checklist de documentos com rolagem horizontal" tabIndex={0}>
        <table className="cred-tabela">
          <caption className="so-leitor">Checklist de documentos</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">De quem</th>
              <th scope="col">Situação</th>
              <th scope="col">Documentos</th>
              {props.editavel && <th scope="col">Ações</th>}
            </tr>
          </thead>
          <tbody>
            {parecer.checklist.map((i) => {
              const [rotulo, classe] = SITUACAO_ITEM[i.situacao];
              const docs = documentos.filter((d) => i.documentoIds.includes(d.id));
              return (
                <tr key={`${i.chave}-${i.parteId ?? i.alvo}`}>
                  <td>
                    <strong>{i.rotulo}</strong>
                    {i.obrigatorio ? "" : " (opcional)"}
                    <div className="grupo-ajuda">{i.porque}</div>
                  </td>
                  <td>
                    {i.alvo === "imovel" ? "Imóvel" : i.alvo === "negocio" ? "Negócio" : nomeParte(i.parteId) || i.alvo}
                  </td>
                  <td>
                    <span className={`cred-selo ${classe}`}>{rotulo}</span>
                  </td>
                  <td>
                    {docs.length === 0
                      ? "—"
                      : docs.map((d) => (
                          <div key={d.id} className="dossie-doc">
                            {d.nomeArquivo} <span className="grupo-ajuda">({d.estado})</span>
                            {props.editavel && (
                              <button
                                type="button"
                                className="plat-botao sec peq"
                                title="Desvincular"
                                onClick={() => desvincular(d.id, i.chave)}
                              >
                                <X aria-hidden="true" />
                                <span className="so-leitor">Desvincular</span>
                              </button>
                            )}
                          </div>
                        ))}
                  </td>
                  {props.editavel && (
                    <td>
                      <div className="grupo-acoes">
                        <label className="plat-botao sec peq">
                          <FileUp aria-hidden="true" /> Enviar
                          <input
                            type="file"
                            disabled={!localizacao || acao.ocupado}
                            accept=".pdf,.jpg,.jpeg,.png"
                            className="so-leitor"
                            onChange={(e) => void importar(e.target.files, { item: i.chave, parteId: i.parteId })}
                          />
                        </label>
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          onClick={() => setVinculando({ item: i.chave, parteId: i.parteId })}
                        >
                          <Link2 aria-hidden="true" /> Vincular existente
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
      {vinculando && (
        <form className="grupo-form" onSubmit={(e) => void vincularExistente(e)}>
          <label className="inteiro">
            Id do documento na central (item {vinculando.item})
            <input name="documentoId" required pattern="[0-9a-fA-F-]{36}" />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao peq" disabled={acao.ocupado}>
              <Save aria-hidden="true" /> Vincular
            </button>
            <button type="button" className="plat-botao sec peq" onClick={() => setVinculando(null)}>
              <X aria-hidden="true" /> Cancelar
            </button>
          </div>
        </form>
      )}
      <p className="grupo-ajuda">
        A revisão dos campos extraídos (conferir e aprovar cada documento) é feita na aba "Fila de revisão" da central.
      </p>
    </div>
  );
}

// ---------- Validação: achados, autenticidade e conferências oficiais ----------

const CATEGORIA: Record<Detalhe["parecer"]["achados"][number]["categoria"], string> = {
  cadastro: "Ficha",
  documentos: "Documentos",
  cruzamento: "Cruzamento entre documentos",
  autenticidade: "Autenticidade do arquivo",
  prazos: "Prazos",
  pld: "Prevenção à lavagem de dinheiro",
  conferencias: "Fontes oficiais",
};

function Validacao(props: { detalhe: Detalhe; podeDecidir: boolean; atualizar: () => void }) {
  const { dossie, parecer, documentos } = props.detalhe;
  const acao = useAcao();
  const [obs, setObs] = useState<Record<string, string>>({});
  const analisar = (documentoId: string) =>
    void acao
      .executar(
        () => api.documentos.dossies.analisarAutenticidade.mutate({ id: dossie.id, documentoId }),
        "Autenticidade analisada.",
      )
      .then((ok) => ok && props.atualizar());
  const conferir = (chave: string, situacao: "conferido" | "divergente" | "dispensado" | "pendente") =>
    void acao
      .executar(
        () =>
          api.documentos.dossies.conferir.mutate({
            id: dossie.id,
            versaoRegistro: dossie.versaoRegistro,
            chave,
            situacao,
            observacao: obs[chave]?.trim() || undefined,
          }),
        "Conferência registrada.",
      )
      .then((ok) => ok && props.atualizar());
  return (
    <div>
      {acao.avisos}
      <h3>Achados</h3>
      {parecer.achados.length === 0 ? (
        <Vazio>Nenhum ponto de atenção.</Vazio>
      ) : (
        <ul className="dossie-achados">
          {parecer.achados.map((a) => (
            <li key={`${a.codigo}-${a.documentoId ?? ""}-${a.parteId ?? ""}-${a.titulo}`} className={a.gravidade}>
              <span className={`cred-selo ${a.gravidade === "bloqueio" ? "ruim" : "atencao"}`}>
                {a.gravidade === "bloqueio" ? "Bloqueio" : "Atenção"}
              </span>{" "}
              <strong>{a.titulo}</strong>
              <div className="grupo-ajuda">
                {CATEGORIA[a.categoria]} · Evidência: {a.evidencia}
              </div>
            </li>
          ))}
        </ul>
      )}

      <h3>Autenticidade dos arquivos</h3>
      <div className="cred-rolagem">
        <table className="cred-tabela">
          <caption className="so-leitor">Análise de autenticidade por arquivo</caption>
          <thead>
            <tr>
              <th scope="col">Arquivo</th>
              <th scope="col">Assinatura digital</th>
              <th scope="col">Indícios</th>
              {props.podeDecidir && <th scope="col">Ações</th>}
            </tr>
          </thead>
          <tbody>
            {documentos.map((d) => {
              const a = dossie.autenticidade.find((x) => x.documentoId === d.id);
              return (
                <tr key={d.id}>
                  <td>
                    {d.nomeArquivo}
                    <div className="grupo-ajuda">{d.tipo}</div>
                  </td>
                  <td>
                    {!a
                      ? "—"
                      : a.assinaturaDigital.presente
                        ? a.assinaturaDigital.cobreArquivoInteiro
                          ? "Presente e íntegra"
                          : "Presente, com alteração depois"
                        : "Sem assinatura"}
                  </td>
                  <td>
                    {!a ? (
                      <span className="cred-selo atencao">Não analisado</span>
                    ) : (
                      <>
                        <span
                          className={`cred-selo ${a.resultado === "ok" ? "ok" : a.resultado === "atencao" ? "atencao" : "ruim"}`}
                        >
                          {a.resultado === "ok" ? "Sem indícios" : a.resultado === "atencao" ? "Conferir" : "Bloqueio"}
                        </span>
                        <ul className="cred-lista-simples">
                          {a.indicios.map((i) => (
                            <li key={i.codigo}>{i.descricao}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </td>
                  {props.podeDecidir && (
                    <td>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        onClick={() => analisar(d.id)}
                        disabled={acao.ocupado}
                      >
                        <ScanSearch aria-hidden="true" /> {a ? "Analisar de novo" : "Analisar"}
                      </button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h3>Conferência nas fontes oficiais (gratuita, feita por uma pessoa)</h3>
      <div className="cred-rolagem">
        <table className="cred-tabela">
          <caption className="so-leitor">Conferências nas fontes oficiais</caption>
          <thead>
            <tr>
              <th scope="col">O que conferir</th>
              <th scope="col">Onde e como</th>
              <th scope="col">Resultado</th>
              {props.podeDecidir && <th scope="col">Registrar</th>}
            </tr>
          </thead>
          <tbody>
            {parecer.conferencias.map((c) => (
              <tr key={c.chave}>
                <td>
                  <strong>{c.rotulo}</strong>
                  {c.obrigatoria ? "" : " (recomendada)"}
                </td>
                <td>
                  {c.url ? (
                    <a href={c.url} target="_blank" rel="noopener noreferrer">
                      {c.fonte}
                    </a>
                  ) : (
                    c.fonte
                  )}
                  <div className="grupo-ajuda">{c.comoConferir}</div>
                </td>
                <td>
                  <span
                    className={`cred-selo ${c.situacao === "conferido" ? "ok" : c.situacao === "divergente" ? "ruim" : c.situacao === "dispensado" ? "" : "atencao"}`}
                  >
                    {
                      {
                        pendente: "Pendente",
                        conferido: "Conferido",
                        divergente: "Divergente",
                        dispensado: "Dispensado",
                      }[c.situacao]
                    }
                  </span>
                  {c.por && (
                    <div className="grupo-ajuda">
                      {c.por} · {c.em ? dataHora(c.em) : ""}
                      {c.observacao ? ` · ${c.observacao}` : ""}
                    </div>
                  )}
                </td>
                {props.podeDecidir && (
                  <td>
                    <input
                      aria-label={`Observação: ${c.rotulo}`}
                      placeholder="Observação"
                      value={obs[c.chave] ?? ""}
                      maxLength={500}
                      onChange={(e) => setObs({ ...obs, [c.chave]: e.target.value })}
                    />
                    <div className="grupo-acoes">
                      <button
                        type="button"
                        className="plat-botao peq"
                        onClick={() => conferir(c.chave, "conferido")}
                        disabled={acao.ocupado}
                      >
                        <CheckCircle2 aria-hidden="true" /> Conferido
                      </button>
                      <button
                        type="button"
                        className="plat-botao sec peq perigo"
                        onClick={() => conferir(c.chave, "divergente")}
                        disabled={acao.ocupado}
                      >
                        Divergente
                      </button>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        onClick={() => conferir(c.chave, c.situacao === "pendente" ? "dispensado" : "pendente")}
                        disabled={acao.ocupado}
                      >
                        {c.situacao === "pendente" ? "Dispensar" : "Desfazer"}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Parecer, pedidos ao cliente, minuta e decisão ----------

function ParecerDecisao(props: { detalhe: Detalhe; podeDecidir: boolean; podeEditar: boolean; atualizar: () => void }) {
  const { dossie, parecer } = props.detalhe;
  const acao = useAcao();
  const [justificativa, setJustificativa] = useState("");
  const [minuta, setMinuta] = useState<string | null>(null);
  const captacao = dossie.jornada === "captacao_venda" || dossie.jornada === "captacao_locacao";
  const decidir = (decisao: "aprovado" | "aprovado_ressalvas" | "reprovado") =>
    void acao
      .executar(
        () =>
          api.documentos.dossies.decidir.mutate({
            id: dossie.id,
            versaoRegistro: dossie.versaoRegistro,
            decisao,
            justificativa: justificativa || undefined,
          }),
        "Decisão registrada.",
      )
      .then((ok) => ok && props.atualizar());
  const textoPedidos = parecer.pedidosAoCliente.join("\n");
  return (
    <div>
      {acao.avisos}
      <h3>Parecer</h3>
      <p>
        <Semaforo valor={parecer.semaforo} />{" "}
        {parecer.semaforo === "verde"
          ? "Tudo conferido: pode ser aprovado."
          : parecer.semaforo === "amarelo"
            ? "Há pendências ou pontos de atenção: aprovar só com ressalvas justificadas."
            : "Há bloqueios: resolva antes de aprovar."}
      </p>
      {dossie.decisao && (
        <p className="grupo-aviso" role="note">
          Decisão: <strong>{ESTADO[dossie.decisao.decisao]}</strong> por {dossie.decisao.por} em{" "}
          {dataHora(dossie.decisao.em)}
          {dossie.decisao.justificativa ? ` · ${dossie.decisao.justificativa}` : ""} (semáforo na decisão:{" "}
          {dossie.decisao.semaforoNaDecisao})
        </p>
      )}

      <h3>O que pedir ao cliente</h3>
      {parecer.pedidosAoCliente.length === 0 ? (
        <Vazio>Nada a pedir.</Vazio>
      ) : (
        <>
          <ul className="cred-lista-simples">
            {parecer.pedidosAoCliente.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <button
            type="button"
            className="plat-botao sec peq"
            onClick={() =>
              void acao.executar(
                () => navigator.clipboard.writeText(textoPedidos),
                "Lista copiada. Envie pelo WhatsApp oficial ou pelo portal.",
              )
            }
          >
            Copiar lista
          </button>
        </>
      )}

      {captacao && (
        <>
          <h3>Autorização {dossie.jornada === "captacao_venda" ? "de venda" : "de locação"}</h3>
          <button
            type="button"
            className="plat-botao sec peq"
            disabled={acao.ocupado}
            onClick={() =>
              void acao.executar(
                async () => setMinuta((await api.documentos.dossies.minuta.query({ id: dossie.id })).texto),
                "Minuta gerada com os dados da ficha.",
              )
            }
          >
            Gerar minuta
          </button>
          {minuta && (
            <textarea className="dossie-minuta" readOnly value={minuta} rows={14} aria-label="Minuta da autorização" />
          )}
        </>
      )}

      <AssinaturaDossie detalhe={props.detalhe} podeEnviar={props.podeEditar} />

      {props.podeDecidir && (
        <>
          <h3>Decisão</h3>
          <label className="dossie-justificativa">
            Justificativa (obrigatória para ressalvas e reprovação)
            <textarea
              value={justificativa}
              maxLength={1000}
              rows={3}
              onChange={(e) => setJustificativa(e.target.value)}
            />
          </label>
          <div className="grupo-acoes">
            <button
              type="button"
              className="plat-botao"
              disabled={acao.ocupado || !parecer.podeAprovar}
              onClick={() => decidir("aprovado")}
            >
              <CheckCircle2 aria-hidden="true" /> Aprovar
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado || !parecer.podeAprovarComRessalvas}
              onClick={() => decidir("aprovado_ressalvas")}
            >
              Aprovar com ressalvas
            </button>
            <button
              type="button"
              className="plat-botao sec perigo"
              disabled={acao.ocupado}
              onClick={() => decidir("reprovado")}
            >
              Reprovar
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Preenchimento automático pela leitura dos documentos ----------

type SugestaoPreenchimento = Awaited<ReturnType<typeof api.documentos.dossies.preenchimento.query>>[number];
const mostrarValor = (v: string | number | null) =>
  v === null || v === "" ? "—" : typeof v === "number" ? v.toLocaleString("pt-BR") : v;

function PreenchimentoAutomatico(props: { dossie: Dossie; aplicado: () => void }) {
  const r = useCarregar(
    async () => api.documentos.dossies.preenchimento.query({ id: props.dossie.id }),
    [props.dossie.id, props.dossie.versaoRegistro],
  );
  const acao = useAcao();
  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  if (r.erro || !r.dados || r.dados.length === 0) return null;
  const lista: SugestaoPreenchimento[] = r.dados;
  const marcado = (s: SugestaoPreenchimento) => marcados[s.caminho] ?? !s.conflito;
  const escolhidos = lista.filter(marcado).map((s) => s.caminho);
  const aplicar = () =>
    void acao
      .executar(
        () =>
          api.documentos.dossies.aplicarPreenchimento.mutate({
            id: props.dossie.id,
            versaoRegistro: props.dossie.versaoRegistro,
            caminhos: escolhidos,
          }),
        `${escolhidos.length} campo(s) preenchido(s) com os documentos.`,
      )
      .then((ok) => ok && props.aplicado());
  return (
    <section className="dossie-preencher" aria-labelledby="titulo-preencher">
      <h3 id="titulo-preencher">
        <ScanSearch aria-hidden="true" /> Preencher com os documentos lidos ({lista.length})
      </h3>
      <p className="grupo-ajuda">
        A leitura dos documentos encontrou estes dados. Campos vazios já vêm marcados; quando o valor da ficha é
        diferente do documento (conflito), confira o trecho e marque para trocar.
      </p>
      {acao.avisos}
      <div className="cred-rolagem">
        <table className="cred-tabela">
          <caption className="so-leitor">Sugestões de preenchimento</caption>
          <thead>
            <tr>
              <th scope="col">Usar</th>
              <th scope="col">Campo</th>
              <th scope="col">Na ficha</th>
              <th scope="col">No documento</th>
              <th scope="col">Origem</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((s) => (
              <tr key={s.caminho} className={s.conflito ? "cred-marcado" : undefined}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Usar ${s.rotulo}`}
                    checked={marcado(s)}
                    onChange={(e) => setMarcados({ ...marcados, [s.caminho]: e.target.checked })}
                  />
                </td>
                <td>
                  {s.rotulo}
                  {s.conflito && <div className="grupo-ajuda">conflito com a ficha</div>}
                </td>
                <td>{mostrarValor(s.atual)}</td>
                <td>
                  <strong>{mostrarValor(s.proposto)}</strong>
                </td>
                <td>
                  {s.documento}
                  <div className="grupo-ajuda">
                    {s.trecho}
                    {s.revisado ? " · revisado" : " · ainda não revisado"}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grupo-acoes">
        <button
          type="button"
          className="plat-botao peq"
          disabled={acao.ocupado || !escolhidos.length}
          onClick={aplicar}
        >
          <Save aria-hidden="true" /> Aplicar {escolhidos.length} campo(s)
        </button>
      </div>
    </section>
  );
}

// ---------- Assinatura eletrônica do dossiê ----------

type Envelope = Awaited<ReturnType<typeof api.documentos.envelopes.listar.query>>[number];
type NovoSignatario = {
  chave: string;
  nome: string;
  cpf: string;
  papel: string;
  canal: "email" | "presencial";
  email: string;
};
const ESTADO_ENVELOPE: Record<string, [string, string]> = {
  enviado: ["Aguardando assinaturas", "atencao"],
  concluido: ["Assinado por todos", "ok"],
  cancelado: ["Cancelado", ""],
  recusado: ["Recusado", "ruim"],
  expirado: ["Prazo vencido", "ruim"],
};

async function baixarEnvelope(id: string, qual: "original" | "final") {
  const a = await api.documentos.envelopes.baixar.mutate({ id, qual });
  const bytes = Uint8Array.from(atob(a.conteudoBase64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: a.mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = a.nomeArquivo;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function AssinaturaDossie(props: { detalhe: Detalhe; podeEnviar: boolean }) {
  const { dossie, documentos } = props.detalhe;
  const sit = useCarregar(async () => api.documentos.envelopes.situacao.query(), []);
  const lista = useCarregar(
    async () =>
      (await api.documentos.envelopes.situacao.query()).ligada
        ? api.documentos.envelopes.listar.query({ dossieId: dossie.id })
        : [],
    [dossie.id],
  );
  const acao = useAcao();
  // Enquanto há assinatura pendente, a lista se atualiza sozinha (o corretor acompanha a assinatura presencial).
  const pendente = (lista.dados ?? []).some((e) => e.estado === "enviado" || e.finalizacaoPendente);
  const recarregarLista = lista.recarregar;
  useEffect(() => {
    if (!pendente) return;
    const t = setInterval(recarregarLista, 15_000);
    return () => clearInterval(t);
  }, [pendente, recarregarLista]);
  const [novo, setNovo] = useState(false);
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [links, setLinks] = useState<{ nome: string; link: string }[]>([]);
  const [codigo, setCodigo] = useState<{ nome: string; codigo: string } | null>(null);
  const captacao = dossie.jornada === "captacao_venda" || dossie.jornada === "captacao_locacao";
  const padrao = (): NovoSignatario[] =>
    dossie.ficha.partes
      .filter((p) => p.nome && p.cpf && p.papel !== "procurador")
      .map((p) => ({
        chave: p.id,
        nome: p.nome,
        cpf: p.cpf,
        papel: p.papel.replace(/_/g, " "),
        canal: p.email && sit.dados?.envioPorEmail ? "email" : "presencial",
        email: p.email,
      }));
  const [form, setForm] = useState<{
    titulo: string;
    origem: string;
    ordem: "paralela" | "sequencial";
    prazo: number;
    signatarios: NovoSignatario[];
  }>(() => ({
    titulo: captacao
      ? `Autorização ${dossie.jornada === "captacao_venda" ? "de venda" : "de locação"} · ${dossie.titulo}`
      : dossie.titulo,
    origem: captacao ? "minuta" : (documentos.find((d) => d.mime === "application/pdf")?.id ?? ""),
    ordem: "paralela",
    prazo: 15,
    signatarios: padrao(),
  }));
  if (sit.erro) return null;
  if (!sit.dados) return <Carregando texto="Carregando assinatura eletrônica…" />;
  const s = sit.dados;
  if (!s.ligada)
    return (
      <>
        <h3>Assinatura eletrônica</h3>
        <p className="grupo-ajuda">Assinatura eletrônica ainda não configurada nesta instalação.</p>
      </>
    );
  const mudarSig = (i: number, campo: keyof NovoSignatario, v: string) =>
    setForm((f) => ({ ...f, signatarios: f.signatarios.map((x, j) => (j === i ? { ...x, [campo]: v } : x)) }));
  const criar = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await acao.executar(async () => {
      const r = await api.documentos.envelopes.criar.mutate({
        titulo: form.titulo,
        dossieId: dossie.id,
        usarMinuta: form.origem === "minuta",
        documentoId: form.origem !== "minuta" ? form.origem : null,
        ordem: form.ordem,
        prazoDias: form.prazo,
        signatarios: form.signatarios.map((x) => ({
          nome: x.nome,
          cpf: x.cpf,
          papel: x.papel,
          canal: x.canal,
          email: x.canal === "email" ? x.email : null,
        })),
      });
      setLinks(r.links);
    }, "Documento enviado para assinatura. Copie os links abaixo e envie a cada pessoa.");
    if (ok) {
      setNovo(false);
      lista.recarregar();
    }
  };
  return (
    <section aria-labelledby="titulo-assinatura">
      <div className="grupo-topo">
        <h3 id="titulo-assinatura">Assinatura eletrônica</h3>
        <button type="button" className="plat-botao sec peq" onClick={lista.recarregar}>
          <RefreshCw aria-hidden="true" /> Atualizar assinaturas
        </button>
      </div>
      <p className="grupo-ajuda">
        Cada pessoa assina pelo link com CPF e código de uso único, com trilha de evidências. O sistema não certifica
        automaticamente o nível jurídico da assinatura.
        {s.certificado
          ? ` O certificado da empresa ${s.certificado.titular} está carregado (válido até ${s.certificado.validoAte.slice(0, 10)}); a cadeia ICP-Brasil exige validação específica.`
          : " Certificado pendente: envie o e-CNPJ A1 da imobiliária na aba Certificado ICP desta central."}
        {s.envioPorEmail ? "" : " Envio de código por e-mail desligado: use o código entregue pelo corretor."}
      </p>
      {!s.novosEnvelopesHabilitados && (
        <p className="grupo-aviso" role="status">
          Novos envios bloqueados até configurar a chave dedicada de assinatura. Os envelopes anteriores permanecem
          disponíveis.
        </p>
      )}
      {acao.avisos}
      {links.length > 0 && (
        <ul className="dossie-links">
          {links.map((l) => (
            <li key={l.link}>
              <strong>{l.nome}</strong>: <code>{l.link}</code>{" "}
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() => void acao.executar(() => navigator.clipboard.writeText(l.link), "Link copiado.")}
              >
                Copiar
              </button>
            </li>
          ))}
        </ul>
      )}
      {codigo && (
        <p className="grupo-aviso" role="status">
          Código para <strong>{codigo.nome}</strong>: <strong className="dossie-codigo">{codigo.codigo}</strong> (vale
          10 minutos). Confira o documento com foto antes de entregar.
        </p>
      )}
      {(lista.dados ?? []).map((e: Envelope) => {
        const [rotulo, classe] = ESTADO_ENVELOPE[e.estado] ?? [e.estado, ""];
        return (
          <div key={e.id} className="dossie-envelope">
            <div className="grupo-topo">
              <div>
                <strong>{e.titulo}</strong> · código {e.codigo}
                <div className="grupo-ajuda">
                  Criado em {dataHora(e.criadoEm)} · prazo {dataHora(e.expiraEm)} ·{" "}
                  {e.ordem === "sequencial" ? "em ordem" : "em qualquer ordem"}
                  {e.seloIcp ? " · certificado da empresa aplicado; cadeia ICP não validada" : ""}
                </div>
              </div>
              <span className={`cred-selo ${classe}`}>{rotulo}</span>
            </div>
            <ul className="cred-lista-simples">
              {e.signatarios.map((x) => (
                <li key={x.id}>
                  {x.nome} ({x.cpfMascarado}) · {x.papel} · <strong>{x.estado}</strong>
                  {x.assinadoEm ? ` em ${dataHora(x.assinadoEm)}` : ""}
                  {x.motivoRecusa ? ` · motivo: ${x.motivoRecusa}` : ""}
                  {props.podeEnviar && e.estado === "enviado" && x.estado !== "assinado" && x.estado !== "recusado" && (
                    <span className="grupo-acoes">
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        onClick={() =>
                          void acao.executar(async () => {
                            const r = await api.documentos.envelopes.novoLink.mutate({ id: e.id, signatarioId: x.id });
                            setLinks([{ nome: x.nome, link: r.link }]);
                          }, "Link novo gerado (o anterior deixou de valer).")
                        }
                      >
                        <Link2 aria-hidden="true" /> Novo link
                      </button>
                      {x.canal === "presencial" && (
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          onClick={() =>
                            void acao.executar(async () => {
                              const r = await api.documentos.envelopes.codigoPresencial.mutate({
                                id: e.id,
                                signatarioId: x.id,
                              });
                              setCodigo({ nome: x.nome, codigo: r.codigo });
                            }, "Código gerado.")
                          }
                        >
                          Gerar código presencial
                        </button>
                      )}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <div className="grupo-acoes">
              <button
                type="button"
                className="plat-botao sec peq"
                onClick={() => void acao.executar(() => baixarEnvelope(e.id, "original"), "Download iniciado.")}
              >
                Baixar original
              </button>
              {e.finalizacaoPendente && props.podeEnviar && (
                <button
                  type="button"
                  className="plat-botao sec peq"
                  disabled={acao.ocupado}
                  onClick={() =>
                    void acao
                      .executar(() => api.documentos.envelopes.finalizar.mutate({ id: e.id }), "Finalização conferida.")
                      .then((ok) => ok && lista.recarregar())
                  }
                >
                  Retomar geração do PDF assinado
                </button>
              )}
              {e.sha256Final && (
                <button
                  type="button"
                  className="plat-botao peq"
                  onClick={() => void acao.executar(() => baixarEnvelope(e.id, "final"), "Download iniciado.")}
                >
                  <CheckCircle2 aria-hidden="true" /> Baixar assinado
                </button>
              )}
              {props.podeEnviar && e.estado === "enviado" && (
                <button
                  type="button"
                  className="plat-botao sec peq perigo"
                  disabled={acao.ocupado}
                  onClick={() => setCancelando(e.id)}
                >
                  <X aria-hidden="true" /> Cancelar envio
                </button>
              )}
              {cancelando === e.id && e.estado === "enviado" && (
                <form
                  className="grupo-form"
                  aria-label="Cancelar envio do envelope"
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    const motivo = String(new FormData(ev.currentTarget).get("motivo") ?? "").trim();
                    void acao
                      .executar(
                        () => api.documentos.envelopes.cancelar.mutate({ id: e.id, motivo }),
                        "Envio cancelado.",
                      )
                      .then((ok) => {
                        if (ok) {
                          setCancelando(null);
                          setLinks([]);
                          setCodigo(null);
                          lista.recarregar();
                        }
                      });
                  }}
                >
                  <p className="grupo-ajuda inteiro">
                    O envio será cancelado e seus links deixarão de permitir assinatura. O motivo ficará no histórico.
                  </p>
                  <label className="inteiro">
                    Motivo do cancelamento
                    <textarea name="motivo" required minLength={5} maxLength={300} />
                  </label>
                  <div className="grupo-acoes inteiro">
                    <button type="submit" className="plat-botao perigo" disabled={acao.ocupado}>
                      Confirmar cancelamento
                    </button>
                    <button
                      type="button"
                      className="plat-botao sec"
                      disabled={acao.ocupado}
                      onClick={() => setCancelando(null)}
                    >
                      Manter envio
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        );
      })}
      {props.podeEnviar && s.novosEnvelopesHabilitados && !novo && (
        <button
          type="button"
          className="plat-botao peq"
          onClick={() => {
            setForm((f) => ({ ...f, signatarios: f.signatarios.length ? f.signatarios : padrao() }));
            setNovo(true);
          }}
        >
          <Plus aria-hidden="true" /> Enviar para assinatura
        </button>
      )}
      {novo && (
        <form className="grupo-form dossie-novo" onSubmit={(e) => void criar(e)}>
          <label className="inteiro">
            Título do documento
            <input
              required
              minLength={3}
              maxLength={160}
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </label>
          <label>
            O que será assinado
            <select value={form.origem} onChange={(e) => setForm({ ...form, origem: e.target.value })}>
              {captacao && <option value="minuta">Minuta da autorização gerada com a ficha</option>}
              {documentos
                .filter((d) => d.mime === "application/pdf" && d.podeAbrir)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nomeArquivo}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Ordem
            <select
              value={form.ordem}
              onChange={(e) => setForm({ ...form, ordem: e.target.value as "paralela" | "sequencial" })}
            >
              <option value="paralela">Qualquer ordem</option>
              <option value="sequencial">Na ordem da lista</option>
            </select>
          </label>
          <label>
            Prazo (dias)
            <input
              type="number"
              min={1}
              max={90}
              value={form.prazo}
              onChange={(e) => setForm({ ...form, prazo: Number(e.target.value) || 15 })}
            />
          </label>
          {form.signatarios.map((x, i) => (
            <fieldset key={x.chave} className="dossie-parte inteiro">
              <legend>Signatário {i + 1}</legend>
              <div className="grupo-form">
                <label>
                  Nome
                  <input
                    required
                    value={x.nome}
                    maxLength={160}
                    onChange={(e) => mudarSig(i, "nome", e.target.value)}
                  />
                </label>
                <label>
                  CPF
                  <input required value={x.cpf} maxLength={20} onChange={(e) => mudarSig(i, "cpf", e.target.value)} />
                </label>
                <label>
                  Papel
                  <input
                    required
                    value={x.papel}
                    maxLength={60}
                    onChange={(e) => mudarSig(i, "papel", e.target.value)}
                  />
                </label>
                <label>
                  Como recebe o código
                  <select value={x.canal} onChange={(e) => mudarSig(i, "canal", e.target.value)}>
                    {s.envioPorEmail && <option value="email">Por e-mail</option>}
                    <option value="presencial">Entregue pelo corretor</option>
                  </select>
                </label>
                {x.canal === "email" && (
                  <label>
                    E-mail
                    <input
                      type="email"
                      required
                      value={x.email}
                      maxLength={200}
                      onChange={(e) => mudarSig(i, "email", e.target.value)}
                    />
                  </label>
                )}
              </div>
              <button
                type="button"
                className="plat-botao sec peq perigo"
                onClick={() => setForm((f) => ({ ...f, signatarios: f.signatarios.filter((_, j) => j !== i) }))}
              >
                <Trash2 aria-hidden="true" /> Remover
              </button>
            </fieldset>
          ))}
          <div className="inteiro grupo-acoes">
            <button
              type="button"
              className="plat-botao sec peq"
              onClick={() =>
                setForm((f) => ({
                  ...f,
                  signatarios: [
                    ...f.signatarios,
                    {
                      chave: crypto.randomUUID(),
                      nome: "",
                      cpf: "",
                      papel: "Imobiliária",
                      canal: "presencial",
                      email: "",
                    },
                  ],
                }))
              }
            >
              <Plus aria-hidden="true" /> Signatário
            </button>
            <button
              type="submit"
              className="plat-botao"
              disabled={acao.ocupado || !form.signatarios.length || !form.origem}
            >
              <Save aria-hidden="true" /> Enviar
            </button>
            <button type="button" className="plat-botao sec" onClick={() => setNovo(false)}>
              <X aria-hidden="true" /> Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
