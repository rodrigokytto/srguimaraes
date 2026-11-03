import { type MutableRefObject, useEffect, useRef, useState } from "react";
import { lerTokenPainel, MODO_ESTATICO } from "../lib/api";
import ProtecaoSaida from "./ProtecaoSaida";
import {
  abrirRascunho,
  apagarRascunhos,
  cifrarRascunho,
  contextoRascunho,
  guardarRascunho,
  limparDadosOffline,
  listarRascunhos,
  partesForaDoCofre,
  prepararCadastroOffline,
  type Rascunho,
} from "./rascunhos";
export default function RascunhoProtegido({
  identificador,
  dados,
  aoRecuperar,
  salvo,
  aoMudarPendencia,
}: {
  identificador: string;
  dados: unknown;
  aoRecuperar: (d: unknown) => void;
  salvo?: MutableRefObject<boolean>;
  aoMudarPendencia?: (pendente: boolean) => void;
}) {
  const [contexto, setContexto] = useState(""),
    [senha, setSenha] = useState(""),
    [mensagem, setMensagem] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [lista, setLista] = useState<Rascunho[]>([]),
    [selecionado, setSelecionado] = useState(""),
    [automatico, setAutomatico] = useState(false),
    [protegido, setProtegido] = useState("");
  const serializado = JSON.stringify(limparDadosOffline(dados)),
    inicial = useRef(serializado),
    atual = useRef(dados),
    ativo = useRef<Rascunho>(),
    senhaCofre = useRef(""),
    fila = useRef(Promise.resolve()),
    vivo = useRef(true);
  atual.current = dados;
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
      senhaCofre.current = "";
    };
  }, []);
  useEffect(() => {
    let vivo = true;
    setAutomatico(false);
    setContexto("");
    ativo.current = undefined;
    const carregar = async () => {
      try {
        const r = await fetch("/painel/sessao", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } });
        if (!r.ok) throw Error("Entre novamente para preparar o cofre.");
        const s = await r.json();
        if (!s.usuario?.id) throw Error("Sessão não identificada.");
        const c = await contextoRascunho(`${location.origin}:${s.usuario.id}:${identificador}`),
          l = await listarRascunhos(c);
        if (identificador === "novo-cliente") await prepararCadastroOffline(c);
        if (vivo) {
          setContexto(c);
          setLista(l);
          setSelecionado((atual) => (l.some((r) => r.id === atual) ? atual : (l[0]?.id ?? "")));
        }
      } catch {
        if (vivo)
          setMensagem("Conecte-se e entre com seu usuário para preparar ou recuperar os rascunhos deste atendimento.");
      }
    };
    void carregar();
    window.addEventListener("online", carregar);
    return () => {
      vivo = false;
      window.removeEventListener("online", carregar);
      senhaCofre.current = "";
      ativo.current = undefined;
    };
  }, [identificador]);
  async function gravar(payload: unknown, segredo: string, copia = false) {
    const r = await cifrarRascunho(contexto, payload, segredo, copia ? undefined : ativo.current);
    await guardarRascunho(r);
    ativo.current = r;
    if (vivo.current) {
      setSelecionado(r.id!);
      setLista(await listarRascunhos(contexto));
      setProtegido(JSON.stringify(limparDadosOffline(payload)));
      setMensagem(
        `Rascunho protegido salvo neste aparelho às ${new Date(r.criado).toLocaleTimeString("pt-BR")}. Pendente de revisão e gravação no CRM.`,
      );
    }
  }
  function enfileirar(payload: unknown, segredo: string, copia = false) {
    const trabalho = fila.current.then(() => gravar(payload, segredo, copia));
    fila.current = trabalho.catch(() => {});
    return trabalho;
  }
  // biome-ignore lint/correctness/useExhaustiveDependencies: dependências serializadas evitam salvar a cada render sem mudança.
  useEffect(() => {
    if (!automatico || !contexto || !senhaCofre.current || serializado === protegido || salvo?.current) return;
    const timer = window.setTimeout(() => {
      void enfileirar(atual.current, senhaCofre.current).catch((e: Error) => {
        if (vivo.current) {
          setAutomatico(false);
          senhaCofre.current = "";
          setMensagem(e.message);
        }
      });
    }, 900);
    return () => window.clearTimeout(timer);
    // A fila lê os dados e a revisão atuais; a senha permanece somente na memória.
  }, [serializado, automatico, contexto, protegido]);
  async function executar(acao: "guardar" | "recuperar" | "copia" | "automatico") {
    setOcupado(true);
    try {
      if (acao === "recuperar") {
        const l = await listarRascunhos(contexto),
          r = l.find((r) => r.id === selecionado);
        if (!r) throw Error("Escolha um rascunho disponível deste usuário e atendimento.");
        const d = await abrirRascunho(r, senha, contexto);
        aoRecuperar(d);
        ativo.current = r;
        setProtegido(JSON.stringify(d));
        setMensagem("Rascunho recuperado. Revise os campos e autorizações antes de salvar no CRM.");
      } else {
        let payload = atual.current;
        if (acao === "copia" && (identificador === "novo-cliente" || identificador.endsWith(":nova:0"))) {
          payload = { ...(payload as Record<string, unknown>), _chave: crypto.randomUUID() };
          aoRecuperar(payload);
        }
        await enfileirar(payload, senha, acao === "copia");
        if (acao === "automatico") {
          senhaCofre.current = senha;
          setAutomatico(true);
        }
      }
      setSenha("");
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : "Armazenamento indisponível neste aparelho.");
    } finally {
      setOcupado(false);
    }
  }
  async function apagar() {
    const r = lista.find((r) => r.id === selecionado);
    if (!r || !window.confirm("Apagar o rascunho selecionado deste aparelho? Fichas no CRM não serão alteradas."))
      return;
    setAutomatico(false);
    senhaCofre.current = "";
    setOcupado(true);
    try {
      await fila.current;
      await apagarRascunhos(contexto, r.id, r.revisao);
      ativo.current = undefined;
      const l = await listarRascunhos(contexto);
      setLista(l);
      setSelecionado((atual) => (l.some((r) => r.id === atual) ? atual : (l[0]?.id ?? "")));
      setProtegido("");
      setMensagem("Rascunho selecionado apagado.");
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : "Não foi possível apagar.");
    } finally {
      setOcupado(false);
    }
  }
  const excluidos = JSON.stringify(partesForaDoCofre(dados));
  const excluidosIniciais = useRef(excluidos);
  const pendente =
    (serializado !== inicial.current && serializado !== protegido) || excluidos !== excluidosIniciais.current;
  useEffect(() => {
    aoMudarPendencia?.(pendente);
  }, [pendente, aoMudarPendencia]);
  return (
    <>
      {!MODO_ESTATICO && <ProtecaoSaida pendente={pendente} salvo={salvo} />}
      <details className="pwa-painel">
        <summary>Rascunho protegido para trabalhar sem internet</summary>
        <p>
          O salvamento automático só é ativado por você. A senha fica na memória enquanto este formulário estiver
          aberto; não é a senha de acesso. Fotos, PDFs, campos bancários e autorizações não entram no cofre. Revise as
          observações livres.
        </p>
        <label>
          Rascunho para recuperar
          <select
            value={selecionado}
            onChange={(e) => {
              setSelecionado(e.target.value);
              ativo.current = undefined;
              setAutomatico(false);
              senhaCofre.current = "";
            }}
          >
            <option value="">Escolha um rascunho</option>
            {lista.map((r, i) => (
              <option key={r.id} value={r.id}>
                Rascunho {i + 1} · {new Date(r.criado).toLocaleString("pt-BR")} · revisão {r.revisao ?? 0}
              </option>
            ))}
          </select>
        </label>
        <label>
          Senha exclusiva do rascunho (mínimo 12 caracteres)
          <input
            type="password"
            autoComplete="new-password"
            minLength={12}
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </label>
        <div className="pwa-acoes">
          <button
            type="button"
            disabled={!contexto || ocupado || senha.length < 12}
            onClick={() => void executar("guardar")}
          >
            Guardar rascunho no aparelho
          </button>
          <button
            type="button"
            disabled={!contexto || ocupado || senha.length < 12}
            onClick={() => void executar("automatico")}
          >
            Ativar proteção automática
          </button>
          <button
            type="button"
            disabled={!contexto || ocupado || senha.length < 12}
            onClick={() => void executar("copia")}
          >
            Guardar como outro rascunho independente
          </button>
          <button
            type="button"
            disabled={!selecionado || ocupado || senha.length < 12}
            onClick={() => void executar("recuperar")}
          >
            Recuperar rascunho para revisar
          </button>
          <button type="button" disabled={!selecionado || ocupado} onClick={() => void apagar()}>
            Apagar este rascunho
          </button>
          {automatico && (
            <button
              type="button"
              onClick={async () => {
                setOcupado(true);
                try {
                  await enfileirar(atual.current, senhaCofre.current);
                  setAutomatico(false);
                  senhaCofre.current = "";
                  setMensagem("Proteção automática encerrada. Rascunho local guardado; confira a gravação no CRM.");
                } catch (e) {
                  setMensagem(e instanceof Error ? e.message : "Não foi possível guardar.");
                } finally {
                  setOcupado(false);
                }
              }}
            >
              Guardar e bloquear proteção automática
            </button>
          )}
        </div>
        <p role="status">
          {automatico ? "Proteção automática ativa neste formulário. " : ""}
          {mensagem}
        </p>
        <a href="/campo-offline.html">Abrir área de campo sem internet</a>
      </details>
    </>
  );
}
