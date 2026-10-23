import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import "./grupo.css";

type Dados = Awaited<ReturnType<typeof api.automacao.prioridades.query>>;
const rotas: Record<string, string> = {
  mercado: "/plataforma/oportunidades",
  financeiro: "/plataforma/portal-clientes",
  otica: "/plataforma/otica",
  obras: "/plataforma/construtora",
};
const estados = {
  urgente: "Revisar agora",
  atencao: "Atenção",
  acompanhar: "Acompanhar",
  ausente: "Sem dados",
  indisponivel: "Consulta indisponível",
};
export default function PrioridadesGrupo() {
  const ambiente = useAmbiente();
  const permitido = temPermissao(ambiente, "automacao.ler");
  const podeIA = temPermissao(ambiente, "ia.usar") && temPermissao(ambiente, "automacao.executar");
  const [dados, setDados] = useState<Dados | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const carregar = useCallback(async () => {
    setOcupado(true);
    setErro("");
    try {
      setDados(await api.automacao.prioridades.query({ site: SITE }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }, []);
  useEffect(() => {
    if (permitido) void carregar();
  }, [permitido, carregar]);
  if (!permitido) return null;
  return (
    <section className="grupo-cartao" aria-label="Prioridades do grupo">
      <header className="grupo-topo">
        <div>
          <p className="grupo-eyebrow">Todas as áreas · prioridades explicadas</p>
          <h2>O que merece atenção no grupo</h2>
          <p>Mercado, financeiro e crédito, ótica e obras, conforme suas permissões.</p>
        </div>
        <button type="button" className="plat-botao sec" disabled={ocupado} onClick={() => void carregar()}>
          Atualizar prioridades
        </button>
      </header>
      {ocupado && <p role="status">Consultando os registros das áreas…</p>}
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {dados && (
        <>
          <p>
            {dados.criterio} Consulta em {new Date(dados.consultadoEm).toLocaleString("pt-BR")}.
          </p>
          {!dados.areas.length && (
            <p>Nenhuma área está disponível para seu perfil. A equipe administra as permissões de cada negócio.</p>
          )}
          <div className="grupo-grade">
            {dados.areas.map((a) => (
              <article className="grupo-cartao" key={a.area}>
                <p className="grupo-eyebrow">{estados[a.estado]}</p>
                <h3>{a.titulo}</h3>
                <ul>
                  {a.motivos.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
                <div className="grupo-links">
                  {rotas[a.area] && <Link to={rotas[a.area] ?? "/plataforma/automacoes"}>Abrir área</Link>}
                  {podeIA && <Link to="/plataforma/automacoes">Analisar com IA</Link>}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
