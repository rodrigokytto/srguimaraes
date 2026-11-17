/**
 * Perfis em redes sociais que o próprio titular informou e autorizou usar no atendimento.
 * A plataforma não procura perfis: a equipe registra o que o cliente disse, e ele pode pedir para retirar.
 */
import { type FormEvent, useState } from "react";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";

const REDES = {
  instagram: "Instagram",
  facebook: "Facebook",
  linkedin: "LinkedIn",
  tiktok: "TikTok",
  youtube: "YouTube",
  x: "X (Twitter)",
} as const;
type Rede = keyof typeof REDES;

export default function PerfisSociaisInformados({
  pessoaId,
  empresaId,
  podeGravar,
}: {
  pessoaId: string;
  empresaId: string;
  podeGravar: boolean;
}) {
  const lista = useCarregar(
    async () => api.pessoas.clientes.complementacao.perfilSocial.listar.query({ pessoaId }),
    [pessoaId],
  );
  const [rede, setRede] = useState<Rede>("instagram");
  const [usuario, setUsuario] = useState("");
  const [autorizado, setAutorizado] = useState(false);
  const [aviso, setAviso] = useState<{ erro: boolean; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const executar = async (f: () => Promise<unknown>, ok: string) => {
    setOcupado(true);
    try {
      await f();
      setAviso({ erro: false, texto: ok });
      lista.recarregar();
      return true;
    } catch (e) {
      setAviso({ erro: true, texto: e instanceof Error ? e.message : "Não foi possível agora." });
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const registrar = (e: FormEvent) => {
    e.preventDefault();
    if (!autorizado) return;
    void executar(
      () =>
        api.pessoas.clientes.complementacao.perfilSocial.registrar.mutate({
          pessoaId,
          empresaId: empresaId || undefined,
          rede,
          usuario,
          autorizado: true,
        }),
      "Perfil registrado com autor, data e a autorização do titular.",
    ).then((ok) => {
      if (ok) {
        setUsuario("");
        setAutorizado(false);
      }
    });
  };
  return (
    <section aria-label="Redes sociais informadas pelo titular">
      <h5>Redes sociais informadas pelo titular</h5>
      <p className="c360-nota">
        Só o perfil que o cliente informou e autorizou usar para contato. A plataforma não procura perfis por nome ou
        CPF e não usa rede social para crédito.
      </p>
      {lista.dados && lista.dados.length > 0 ? (
        <ul className="c360-lista">
          {lista.dados.map((p) => (
            <li key={p.id}>
              {p.redeNome}:{" "}
              <a href={p.url} target="_blank" rel="noopener noreferrer">
                @{p.usuario}
              </a>{" "}
              · {new Date(p.registradoEm).toLocaleDateString("pt-BR")}
              {podeGravar && (
                <button
                  type="button"
                  className="plat-botao sec peq"
                  disabled={ocupado}
                  onClick={() =>
                    void executar(
                      () =>
                        api.pessoas.clientes.complementacao.perfilSocial.remover.mutate({ pessoaId, perfilId: p.id }),
                      "Perfil retirado. O registro de auditoria foi mantido sem o usuário.",
                    )
                  }
                >
                  Retirar
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="c360-nota">Nenhum perfil informado.</p>
      )}
      {podeGravar && (
        <form className="c360-form" onSubmit={registrar} aria-label="Registrar perfil informado pelo titular">
          <label>
            Rede
            <select value={rede} onChange={(e) => setRede(e.target.value as Rede)}>
              {Object.entries(REDES).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Usuário (ex.: @nome)
            <input value={usuario} onChange={(e) => setUsuario(e.target.value)} maxLength={200} required />
          </label>
          <label className="c360-check">
            <input type="checkbox" checked={autorizado} onChange={(e) => setAutorizado(e.target.checked)} />O titular
            informou este perfil e autorizou o uso para contato e atendimento
          </label>
          <button
            className="plat-botao peq"
            type="submit"
            disabled={ocupado || !autorizado || usuario.trim().length < 2}
          >
            Registrar perfil
          </button>
        </form>
      )}
      {aviso && (
        <p role={aviso.erro ? "alert" : "status"} className={aviso.erro ? "grupo-aviso" : ""}>
          {aviso.texto}
        </p>
      )}
    </section>
  );
}
