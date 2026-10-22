import { type FormEvent, useCallback, useEffect, useState } from "react";
import { guardarTokenPainel, lerTokenPainel } from "../lib/api";
import "./grupo.css";

type Perfil =
  | "administrador"
  | "operacao"
  | "financeiro"
  | "consulta"
  | "otica_atendente"
  | "otica_optometrista"
  | "construtora_engenheiro"
  | "construtora_mestre"
  | "construtora_comercial"
  | "atendente"
  | "analista_credito"
  | "gestor_ia";
type Usuario = { id: string; nome: string; login: string; perfil: Perfil; ativo: boolean };
const perfis: Record<Perfil, string> = {
  administrador: "Administrador",
  operacao: "Operação",
  financeiro: "Financeiro",
  consulta: "Consulta",
  otica_atendente: "Ótica · atendente",
  otica_optometrista: "Ótica · optometrista",
  construtora_engenheiro: "Construtora · engenheiro",
  construtora_mestre: "Construtora · mestre de obras",
  construtora_comercial: "Construtora · comercial",
  atendente: "Atendimento WhatsApp",
  analista_credito: "Analista de crédito",
  gestor_ia: "Gestor de IA",
};
async function requisitar<T>(url: string, method = "GET", dados?: unknown): Promise<T> {
  const r = await fetch(url, {
    method,
    headers: { "content-type": "application/json", authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    ...(dados ? { body: JSON.stringify(dados) } : {}),
  });
  const corpo = await r.json();
  if (!r.ok) throw new Error(corpo.erro ?? "Não foi possível concluir.");
  return corpo as T;
}
export default function Usuarios() {
  const [sessao, setSessao] = useState<{ usuario: Usuario; gerenciar: boolean; persistente: boolean } | null>(null);
  const [lista, setLista] = useState<Usuario[]>([]),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const [editar, setEditar] = useState<Usuario | null>(null);
  const carregar = useCallback(async () => {
    const s = await requisitar<NonNullable<typeof sessao>>("/painel/sessao");
    setSessao(s);
    if (s.gerenciar) setLista(await requisitar<Usuario[]>("/painel/usuarios"));
  }, []);
  useEffect(() => {
    carregar().catch((e) => setErro(e.message));
  }, [carregar]);
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget,
      d = new FormData(form);
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      const dados = {
        nome: d.get("nome"),
        perfil: d.get("perfil"),
        ...(d.get("senha") ? { senha: d.get("senha") } : {}),
      };
      await requisitar(
        editar ? `/painel/usuarios/${editar.id}` : "/painel/usuarios",
        editar ? "PATCH" : "POST",
        editar ? dados : { ...dados, login: d.get("login") },
      );
      if (editar?.id === sessao?.usuario.id) {
        guardarTokenPainel(null);
        window.location.reload();
        return;
      }
      setEditar(null);
      form.reset();
      setAviso(
        editar
          ? "Usuário atualizado. As sessões anteriores foram encerradas."
          : "Usuário criado. Informe as credenciais à pessoa por um canal seguro.",
      );
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }
  async function alternar(u: Usuario) {
    setOcupado(true);
    setErro("");
    try {
      await requisitar(`/painel/usuarios/${u.id}`, "PATCH", { ativo: !u.ativo });
      await carregar();
      setAviso(u.ativo ? "Usuário bloqueado e sessões encerradas." : "Usuário reativado.");
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }
  async function minhaSenha(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setOcupado(true);
    setErro("");
    if (d.get("nova") !== d.get("confirmar")) {
      setErro("As novas senhas precisam ser iguais.");
      setOcupado(false);
      return;
    }
    try {
      await requisitar("/painel/minha-senha", "POST", { atual: d.get("atual"), nova: d.get("nova") });
      guardarTokenPainel(null);
      window.location.reload();
    } catch (e) {
      setErro((e as Error).message);
      setOcupado(false);
    }
  }
  return (
    <section className="grupo-pagina">
      <header>
        <p className="plat-sobre">Acesso da equipe</p>
        <h1>Usuários e permissões</h1>
        <p>Cada pessoa entra com sua própria conta. As ações passam a ser identificadas pelo usuário.</p>
      </header>
      {erro && (
        <p role="alert" className="erro">
          {erro}
        </p>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {sessao && (
        <>
          <p>
            Conectado como <strong>{sessao.usuario.nome}</strong> · {perfis[sessao.usuario.perfil]}
          </p>
          {!sessao.persistente && (
            <p role="status">
              Ambiente local: estas contas ficam em memória e são reiniciadas com o servidor. A persistência depende do
              banco configurado.
            </p>
          )}
          {sessao.gerenciar && (
            <>
              <section className="grupo-cartao">
                <h2>Equipe</h2>
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Nome</th>
                        <th>Usuário</th>
                        <th>Perfil</th>
                        <th>Situação</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lista.map((u) => (
                        <tr key={u.id}>
                          <td>{u.nome}</td>
                          <td>{u.login}</td>
                          <td>{perfis[u.perfil]}</td>
                          <td>{u.ativo ? "Ativo" : "Bloqueado"}</td>
                          <td>
                            <button type="button" disabled={ocupado} onClick={() => setEditar(u)}>
                              Editar {u.nome}
                            </button>{" "}
                            <button
                              type="button"
                              disabled={ocupado || u.id === sessao.usuario.id}
                              onClick={() => alternar(u)}
                            >
                              {u.ativo ? "Bloquear" : "Reativar"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="grupo-cartao">
                <h2>{editar ? `Editar ${editar.nome}` : "Criar usuário"}</h2>
                <p>
                  Consulta: leitura. Operação: imóveis e atendimento. Financeiro: recibos e NFS-e. Administrador: todas
                  essas funções e gestão de usuários.
                </p>
                <form key={editar?.id ?? "novo"} onSubmit={salvar} className="grupo-form">
                  <label>
                    Nome
                    <input name="nome" required minLength={2} maxLength={100} defaultValue={editar?.nome} />
                  </label>
                  {!editar && (
                    <label>
                      Usuário
                      <input
                        name="login"
                        required
                        pattern="[a-zA-Z0-9._@-]{3,100}"
                        autoComplete="off"
                        placeholder="nome.sobrenome"
                      />
                    </label>
                  )}
                  <label>
                    Perfil
                    <select name="perfil" defaultValue={editar?.perfil ?? "operacao"}>
                      {Object.entries(perfis).map(([valor, nome]) => (
                        <option key={valor} value={valor}>
                          {nome}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {editar ? "Nova senha (opcional)" : "Senha inicial"}
                    <input
                      name="senha"
                      type="password"
                      autoComplete="new-password"
                      required={!editar}
                      minLength={12}
                      maxLength={200}
                    />
                  </label>
                  <p>Use pelo menos 12 caracteres. Ao alterar um usuário, ele precisará entrar novamente.</p>
                  <button type="submit" className="plat-botao" disabled={ocupado}>
                    {ocupado ? "Salvando…" : "Salvar usuário"}
                  </button>
                  {editar && (
                    <button type="button" onClick={() => setEditar(null)}>
                      Cancelar edição
                    </button>
                  )}
                </form>
              </section>
            </>
          )}
          <section className="grupo-cartao">
            <h2>Alterar minha senha</h2>
            <form onSubmit={minhaSenha} className="grupo-form">
              <label>
                Senha atual
                <input name="atual" required type="password" autoComplete="current-password" maxLength={200} />
              </label>
              <label>
                Nova senha
                <input
                  name="nova"
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={200}
                />
              </label>
              <label>
                Confirme a nova senha
                <input
                  name="confirmar"
                  required
                  type="password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={200}
                />
              </label>
              <p>Após a troca, você entrará novamente com a nova senha.</p>
              <button type="submit" className="plat-botao" disabled={ocupado}>
                Alterar minha senha
              </button>
            </form>
          </section>
        </>
      )}
    </section>
  );
}
