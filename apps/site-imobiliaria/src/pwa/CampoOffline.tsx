import { useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useAvisoSaida } from "./ProtecaoSaida";
import {
  abrirRascunho,
  apagarRascunhos,
  cifrarRascunho,
  guardarRascunho,
  lerContextoCadastroOffline,
  listarRascunhos,
  type Rascunho,
} from "./rascunhos";
import "./pwa.css";

const rotulo = (k: string) =>
  ({
    nome: "Nome do cliente",
    telefone: "Telefone do cliente",
    email: "E-mail do cliente",
    objetivo: "Objetivo",
    proximaAcao: "Próxima ação",
    prazoAcao: "Prazo da ação",
    observacoes: "Observações",
    captacao: "Imóvel e proprietário",
    orcamentoMax: "Orçamento máximo",
    cidade: "Cidade",
  })[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
function Campos({ dados, mudar }: { dados: Record<string, unknown>; mudar: (d: Record<string, unknown>) => void }) {
  const id = useId();
  return (
    <>
      {Object.entries(dados).map(([k, v]) => {
        if (k.endsWith("Id") || k.startsWith("_")) return null;
        if (v && typeof v === "object" && !Array.isArray(v))
          return (
            <fieldset key={k}>
              <legend>{rotulo(k)}</legend>
              <Campos dados={v as Record<string, unknown>} mudar={(d) => mudar({ ...dados, [k]: d })} />
            </fieldset>
          );
        if (typeof v === "boolean")
          return (
            <label key={k}>
              <input type="checkbox" checked={v} onChange={(e) => mudar({ ...dados, [k]: e.target.checked })} />
              {rotulo(k)}
            </label>
          );
        const opcoes =
          k === "objetivo"
            ? ["comprar", "alugar", "vender", "locar"]
            : k === "etapa"
              ? ["qualificar", "busca", "opcoes", "visita", "proposta", "concluido", "suspenso"]
              : null;
        return (
          <label key={k} htmlFor={`${id}-${k}`}>
            {rotulo(k)}
            {opcoes ? (
              <select
                id={`${id}-${k}`}
                value={String(v ?? "")}
                onChange={(e) => mudar({ ...dados, [k]: e.target.value })}
              >
                {opcoes.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : Array.isArray(v) ? (
              <textarea
                id={`${id}-${k}`}
                maxLength={2000}
                value={v.join("\n")}
                onChange={(e) => mudar({ ...dados, [k]: e.target.value.split("\n").filter(Boolean) })}
              />
            ) : (
              <input
                id={`${id}-${k}`}
                name={k}
                type={typeof v === "number" ? "number" : k === "email" ? "email" : /telefone/i.test(k) ? "tel" : "text"}
                maxLength={2000}
                value={String(v ?? "")}
                onChange={(e) =>
                  mudar({ ...dados, [k]: typeof v === "number" ? Number(e.target.value) : e.target.value })
                }
              />
            )}
          </label>
        );
      })}
    </>
  );
}
function CampoOffline() {
  const [lista, setLista] = useState<Rascunho[]>([]),
    [contextoNovo, setContextoNovo] = useState<string | null>(null),
    [atual, setAtual] = useState<Rascunho | null>(null),
    [dados, setDados] = useState<Record<string, unknown> | null>(null),
    [senha, setSenha] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [automatico, setAutomatico] = useState(false),
    [ultimo, setUltimo] = useState("");
  const ativo = useRef<Rascunho | null>(null),
    fila = useRef(Promise.resolve()),
    valorAtual = useRef(dados),
    segredo = useRef(senha);
  valorAtual.current = dados;
  segredo.current = senha;
  useEffect(() => {
    Promise.all([listarRascunhos(), lerContextoCadastroOffline()])
      .then(([l, c]) => {
        setLista(l);
        setContextoNovo(c);
      })
      .catch(() => setAviso("Não foi possível abrir o cofre local. Confira o armazenamento disponível no navegador."));
  }, []);
  const serializado = dados ? JSON.stringify(dados) : "",
    pendente = !!dados && serializado !== ultimo;
  useAvisoSaida(pendente);
  const bloquear = () => {
    setAutomatico(false);
    setDados(null);
    setAtual(null);
    ativo.current = null;
    setSenha("");
    setUltimo("");
  };
  async function abrir(r: Rascunho) {
    setOcupado(true);
    setAviso("");
    try {
      const d = await abrirRascunho(r, senha, r.contexto);
      if (!d || typeof d !== "object" || Array.isArray(d)) throw Error("Rascunho inválido.");
      setDados(d as Record<string, unknown>);
      setUltimo(JSON.stringify(d));
      setAtual(r);
      ativo.current = r;
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível abrir.");
    } finally {
      setOcupado(false);
    }
  }
  async function gravar(d: Record<string, unknown>, senha: string) {
    if (!ativo.current) return;
    const r = await cifrarRascunho(ativo.current.contexto, d, senha, ativo.current);
    await guardarRascunho(r);
    ativo.current = r;
    setAtual(r);
    setUltimo(JSON.stringify(d));
    setLista(await listarRascunhos());
    setAviso(
      `Alterações protegidas guardadas às ${new Date(r.criado).toLocaleTimeString("pt-BR")}. Pendente de revisão e gravação no CRM.`,
    );
  }
  const enfileirar = (d: Record<string, unknown>, s: string) => {
    const trabalho = fila.current.then(() => gravar(d, s));
    fila.current = trabalho.catch(() => {});
    return trabalho;
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: dados serializados e referências garantem a última revisão na fila.
  useEffect(() => {
    if (!automatico || !pendente || !dados) return;
    const timer = setTimeout(() => {
      if (valorAtual.current)
        void enfileirar(valorAtual.current, segredo.current).catch((e: Error) => {
          setAutomatico(false);
          setAviso(e.message);
        });
    }, 900);
    return () => clearTimeout(timer);
  }, [serializado, automatico, pendente]);
  async function salvar() {
    if (!atual || !dados) return;
    setOcupado(true);
    try {
      await enfileirar(dados, senha);
      bloquear();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível guardar.");
    } finally {
      setOcupado(false);
    }
  }
  async function apagarTodos() {
    if (
      !window.confirm(
        "Apagar todos os rascunhos deste aparelho? Esta ação não altera fichas no CRM e não pode ser desfeita.",
      )
    )
      return;
    setAutomatico(false);
    setOcupado(true);
    try {
      await fila.current;
      await apagarRascunhos();
      bloquear();
      setLista([]);
      setAviso("Todos os rascunhos locais foram apagados.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não foi possível apagar.");
    } finally {
      setOcupado(false);
    }
  }
  function novo() {
    if (!contextoNovo) return;
    const d = { nome: "", telefone: "", email: "", _chave: crypto.randomUUID() },
      r: Rascunho = {
        v: 2,
        contexto: contextoNovo,
        id: crypto.randomUUID(),
        revisao: 0,
        criado: Date.now(),
        expira: Date.now() + 86400000,
        salt: "",
        iv: "",
        cifra: "",
      };
    ativo.current = r;
    setAtual(r);
    setDados(d);
    setUltimo("");
    setAviso(
      "Novo atendimento offline. Ele será recuperado pelo usuário que preparou o cadastro neste aplicativo. Revise a empresa e os dados online antes de gravar no CRM.",
    );
  }
  return (
    <main className="pwa-offline">
      <h1>Casa Nova · campo sem internet</h1>
      <p>
        Cofre deste aparelho. Texto cifrado por senha, até 10 rascunhos e validade de 24 horas desde o último
        salvamento. Não há envio automático ao CRM. Documentos e campos bancários ficam fora do modo offline.
      </p>
      <a href="/plataforma/captacao">Voltar à captação e conferir conexão</a>
      <section className="pwa-painel">
        <h2>Rascunhos protegidos</h2>
        {!dados ? (
          <>
            <label>
              Senha do rascunho
              <input
                type="password"
                minLength={12}
                autoComplete="off"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </label>
            {contextoNovo && (
              <button type="button" disabled={ocupado || senha.length < 12} onClick={novo}>
                Novo interessado sem internet
              </button>
            )}
            {lista.length ? (
              lista.map((r, i) => (
                <p key={r.id}>
                  <button type="button" disabled={ocupado || senha.length < 12} onClick={() => void abrir(r)}>
                    Abrir rascunho {i + 1} · {new Date(r.criado).toLocaleString("pt-BR")}
                  </button>
                </p>
              ))
            ) : (
              <p>
                Nenhum rascunho disponível. Abra o formulário de novo cliente conectado uma vez para preparar novos
                atendimentos offline.
              </p>
            )}
          </>
        ) : (
          <>
            <p>Edite os dados. Autorizações e documentos serão conferidos online.</p>
            <Campos dados={dados} mudar={setDados} />
            <label>
              <input type="checkbox" checked={automatico} onChange={(e) => setAutomatico(e.target.checked)} />
              Ativar proteção automática neste rascunho enquanto esta tela estiver aberta
            </label>
            <div className="pwa-acoes">
              <button type="button" disabled={ocupado} onClick={() => void salvar()}>
                Guardar alterações protegidas
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => {
                  if (!pendente || window.confirm("Bloquear sem guardar as alterações recentes?")) bloquear();
                }}
              >
                Bloquear sem guardar alterações
              </button>
            </div>
          </>
        )}
        <details>
          <summary>Limpar este aparelho</summary>
          <p>Apaga somente os rascunhos locais, após confirmação.</p>
          <button type="button" disabled={ocupado} onClick={() => void apagarTodos()}>
            Apagar todos os rascunhos deste aparelho
          </button>
        </details>
        <p role="status">
          {automatico ? "Proteção automática ativa. " : ""}
          {aviso}
        </p>
      </section>
    </main>
  );
}
createRoot(document.getElementById("campo")!).render(<CampoOffline />);
