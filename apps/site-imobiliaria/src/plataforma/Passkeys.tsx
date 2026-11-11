import { useEffect, useState } from "react";
import { cadastrarPasskey, listarPasskeys, passkeysDisponiveis, removerPasskey } from "../lib/passkeys";

export function Passkeys() {
  const [lista, setLista] = useState<Awaited<ReturnType<typeof listarPasskeys>> | null>(null);
  const [nome, setNome] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativa = true;
    void passkeysDisponiveis()
      .then((disponivel) => (disponivel ? listarPasskeys() : null))
      .then((chaves) => {
        if (ativa) setLista(chaves);
      })
      .catch(() => {});
    return () => {
      ativa = false;
    };
  }, []);
  if (!lista) return null;

  async function executar(id?: string) {
    setOcupado(true);
    setErro(null);
    try {
      if (id) await removerPasskey(id, senha, codigo);
      else {
        await cadastrarPasskey(nome.trim(), senha, codigo);
        setNome("");
      }
      setLista(await listarPasskeys());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível alterar as passkeys.");
    } finally {
      setSenha("");
      setCodigo("");
      setOcupado(false);
    }
  }

  return (
    <section className="grupo-cartao segundo-fator" aria-labelledby="passkeys-titulo">
      <h2 id="passkeys-titulo">Passkeys</h2>
      <p>
        Use o desbloqueio do seu dispositivo para entrar. Confirme a senha atual e o código do autenticador, se estiver
        ativo, para cadastrar ou remover uma passkey.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void executar();
        }}
      >
        <div className="campo">
          <label htmlFor="passkey-nome">Nome da passkey</label>
          <input id="passkey-nome" value={nome} maxLength={80} onChange={(event) => setNome(event.target.value)} />
        </div>
        <div className="campo">
          <label htmlFor="passkey-senha">Senha atual para passkeys</label>
          <input
            id="passkey-senha"
            type="password"
            autoComplete="current-password"
            value={senha}
            maxLength={200}
            onChange={(event) => setSenha(event.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="passkey-codigo">Código do autenticador (se ativado)</label>
          <input
            id="passkey-codigo"
            autoComplete="one-time-code"
            value={codigo}
            maxLength={32}
            onChange={(event) => setCodigo(event.target.value)}
          />
        </div>
        <button className="botao" type="submit" disabled={ocupado || !senha || !nome.trim()}>
          Cadastrar passkey
        </button>
      </form>
      {erro && <p role="alert">{erro}</p>}
      {lista.length > 0 && (
        <ul className="lista-painel" aria-label="Passkeys cadastradas">
          {lista.map((chave) => (
            <li key={chave.id}>
              <span>
                {chave.nome} · {new Date(chave.criadaEm).toLocaleDateString("pt-BR")}
              </span>
              <button
                type="button"
                className="botao botao-contorno"
                aria-label={`Remover passkey ${chave.nome}`}
                disabled={ocupado || !senha}
                onClick={() => void executar(chave.id)}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
