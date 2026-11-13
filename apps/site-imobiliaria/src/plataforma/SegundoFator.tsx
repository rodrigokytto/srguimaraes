import { type FormEvent, useEffect, useRef, useState } from "react";
import { guardarTokenPainel, lerTokenPainel } from "../lib/api";
import "./segundo-fator.css";

type Estado = { disponivel: boolean; ativo: boolean; recuperacoesRestantes: number };
type Renovacao = { token: string; expiraEm: number; codigosRecuperacao?: string[] };
async function requisitar<T>(acao = "", dados?: unknown, signal?: AbortSignal): Promise<T> {
  const r = await fetch(`/painel/segundo-fator${acao ? `/${acao}` : ""}`, {
    method: dados ? "POST" : "GET",
    headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
    signal,
    cache: "no-store",
  });
  const corpo = await r.json();
  if (!r.ok) throw Error(corpo.erro ?? "Não foi possível concluir a configuração.");
  return corpo as T;
}
export function SegundoFator() {
  const [estado, setEstado] = useState<Estado | null>(null);
  const [preparacao, setPreparacao] = useState<{ chave: string; expiraEm: number } | null>(null);
  const [codigos, setCodigos] = useState<string[] | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [_modalMfaAberto, setModalMfaAberto] = useState(false);
  const emCurso = useRef(false);
  const codigo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controle = new AbortController();
    requisitar<Estado>("", undefined, controle.signal)
      .then(setEstado)
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e.message);
      });
    return () => controle.abort();
  }, []);
  useEffect(() => {
    if (preparacao) codigo.current?.focus();
  }, [preparacao]);
  async function executar(e: FormEvent<HTMLFormElement>, acao: "preparar" | "confirmar" | "desativar") {
    e.preventDefault();
    if (emCurso.current) return;
    emCurso.current = true;
    const form = e.currentTarget,
      dados = new FormData(form);
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      if (acao === "preparar") {
        const r = await requisitar<{ chave: string; expiraEm: number }>(acao, {
          senhaAtual: String(dados.get("senhaAtual") ?? ""),
        });
        setPreparacao(r);
      } else {
        const r = await requisitar<Renovacao>(acao, {
          codigo: String(dados.get("codigo") ?? "").trim(),
          ...(acao === "desativar" ? { senhaAtual: String(dados.get("senhaAtual") ?? "") } : {}),
        });
        guardarTokenPainel(r.token, r.expiraEm);
        setPreparacao(null);
        setCodigos(r.codigosRecuperacao ?? null);
        setEstado(await requisitar<Estado>());
        setAviso(
          acao === "confirmar"
            ? "Proteção ativada. As sessões anteriores foram encerradas. Guarde agora seus códigos de recuperação."
            : "Proteção desativada. As sessões anteriores foram encerradas.",
        );
      }
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      form.reset();
      emCurso.current = false;
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-cartao segundo-fator" aria-label="Proteção em duas etapas">
      <h2 id="titulo-segundo-fator">Proteção em duas etapas</h2>
      <p>Além da senha, use um código do seu aplicativo autenticador. A ativação é individual.</p>
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {!estado && !erro && <p role="status">Consultando a proteção da sua conta…</p>}
      {estado && (
        <>
          <p>
            <strong>{estado.ativo ? "Ativada" : "Ainda não ativada"}</strong>
            {estado.ativo ? ` · ${estado.recuperacoesRestantes} códigos de recuperação disponíveis` : ""}
          </p>
          {!estado.disponivel && (
            <p role="status">
              O serviço de proteção está indisponível. Fale com o administrador para conferir a configuração. Uma
              proteção já ativada continua exigida no acesso.
            </p>
          )}
          {estado.disponivel && (
            <div style={{ margin: "1rem 0" }}>
              <button
                type="button"
                className="plat-botao"
                onClick={() => setModalMfaAberto(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  backgroundColor: "#0D9488",
                  color: "#FFFFFF",
                  padding: "0.75rem 1.25rem",
                  borderRadius: "8px",
                  fontWeight: 600,
                  fontSize: "0.95rem",
                  cursor: "pointer",
                }}
              >
                📲{" "}
                {estado.ativo
                  ? "Reconfigurar Google / Microsoft Authenticator (QR Code)"
                  : "Configurar no Google ou Microsoft Authenticator (QR Code)"}
              </button>
            </div>
          )}
          {estado.disponivel && !estado.ativo && !preparacao && (
            <form
              className="grupo-form"
              method="post"
              action="/painel/segundo-fator/preparar"
              onSubmit={(e) => executar(e, "preparar")}
            >
              <label>
                Senha atual para configurar
                <input name="senhaAtual" type="password" autoComplete="current-password" maxLength={200} required />
              </label>
              <button className="plat-botao" type="submit" disabled={ocupado}>
                {ocupado ? "Preparando…" : "Configurar autenticador"}
              </button>
            </form>
          )}
          {preparacao && (
            <div>
              <p>
                Adicione uma conta por chave no seu autenticador: código de seis dígitos baseado em horário, com troca a
                cada 30 segundos. A confirmação deve ocorrer até{" "}
                {new Date(preparacao.expiraEm).toLocaleTimeString("pt-BR")}.
              </p>
              <label>
                Chave para o autenticador
                <input
                  className="segundo-fator-chave"
                  readOnly
                  value={preparacao.chave}
                  autoComplete="off"
                  spellCheck={false}
                  onFocus={(e) => e.currentTarget.select()}
                />
              </label>
              <form
                className="grupo-form"
                method="post"
                action="/painel/segundo-fator/confirmar"
                onSubmit={(e) => executar(e, "confirmar")}
              >
                <label>
                  Código de confirmação
                  <input
                    ref={codigo}
                    name="codigo"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                  />
                </label>
                <button className="plat-botao" type="submit" disabled={ocupado}>
                  Confirmar proteção
                </button>
                <button type="button" disabled={ocupado} onClick={() => setPreparacao(null)}>
                  Recomeçar configuração
                </button>
              </form>
              <p>A chave é pessoal. Não a envie para o atendimento nem a compartilhe.</p>
            </div>
          )}
          {codigos && (
            <div className="segundo-fator-recuperacao">
              <h3>Guarde os códigos de recuperação</h3>
              <p>
                Cada código funciona uma vez, junto com a sua senha. Eles são mostrados apenas agora. Guarde-os em local
                seguro, separado deste aparelho.
              </p>
              <label htmlFor="segundo-fator-codigos">Códigos de recuperação</label>
              <textarea
                id="segundo-fator-codigos"
                readOnly
                value={codigos.join("\n")}
                rows={10}
                autoComplete="off"
                spellCheck={false}
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" onClick={() => setCodigos(null)}>
                Já guardei os códigos
              </button>
            </div>
          )}
          {estado.ativo && estado.disponivel && (
            <details>
              <summary>Desativar ou trocar o autenticador</summary>
              <p>
                Confirme sua senha e um código ainda não usado. Para trocar de aparelho, desative e configure novamente.
                Sem acesso ao autenticador ou aos códigos, procure o atendimento; não há desbloqueio automático.
              </p>
              <form
                className="grupo-form"
                method="post"
                action="/painel/segundo-fator/desativar"
                onSubmit={(e) => executar(e, "desativar")}
              >
                <label>
                  Senha atual para desativar
                  <input name="senhaAtual" type="password" autoComplete="current-password" maxLength={200} required />
                </label>
                <label>
                  Código para desativar
                  <input name="codigo" autoComplete="one-time-code" maxLength={32} required />
                </label>
                <button type="submit" disabled={ocupado}>
                  Desativar proteção
                </button>
              </form>
            </details>
          )}
        </>
      )}
    </section>
  );
}
