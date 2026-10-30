import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./precadastro360.css";

const moeda = (v: number | undefined) =>
  v == null ? "Não informado" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function PreCadastro360() {
  const empresas = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const [empresa, setEmpresa] = useState("");
  if (empresas.erro) return <Erro mensagem={empresas.erro} tentar={empresas.recarregar} />;
  if (!empresas.dados) return <Carregando />;
  const atual = empresa || empresas.dados[0]?.id;
  return (
    <section className="grupo-pagina precadastro360" aria-label="Pré-cadastro 360">
      <h1>Pré-cadastro 360</h1>
      <p>
        Formulários próprios e CRM reunidos para conferir o perfil e registrar o interesse declarado. Dados de mercado
        são contexto regional e não compõem o patrimônio da pessoa.
      </p>
      <p>
        <Link to="/plataforma/cliente-360">Cliente 360 e esteira de atendimento</Link>
      </p>
      <label>
        Empresa{" "}
        <select value={atual ?? ""} onChange={(e) => setEmpresa(e.target.value)}>
          {empresas.dados.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </label>
      {atual ? <Fila key={atual} empresaId={atual} /> : <p>Nenhuma empresa disponível.</p>}
    </section>
  );
}

function Fila({ empresaId }: { empresaId: string }) {
  const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
  const cursor = cursores.at(-1);
  const r = useCarregar(
    () => api.crm.preCadastros.listar.query({ empresaId, cursor, limite: 50 }),
    [empresaId, cursor],
  );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  return (
    <section className="precadastro360-fila" aria-label="Fila de pré-cadastros">
      <button type="button" className="plat-botao" onClick={r.recarregar}>
        Atualizar dados
      </button>
      <p>
        Os eventos próprios atualizam o cadastro durante a operação. Esta fila não envia mensagens nem decide crédito.
        Confira a finalidade e a autorização antes do contato.
      </p>
      {!r.dados.itens.length && <p>Nenhum pré-cadastro próprio nesta página.</p>}
      {r.dados.itens.map((p) => (
        <article className="grupo-cartao" key={p.pessoaId}>
          <h2>{p.nome}</h2>
          <p>
            Origem: {p.fontes.join(", ")} · Atualizado em{" "}
            {new Date(p.atualizadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })} (Tangará da Serra)
          </p>
          <p>{[...p.contatos.emails, ...p.contatos.telefones].join(" · ") || "Contato ainda não informado"}</p>
          <p>
            {p.atendimentoAutorizado
              ? "Autorização de atendimento registrada"
              : "Autorização de atendimento ausente ou revogada — conferir antes do contato"}
          </p>
          {!p.interesses.length && (
            <p>Próximo passo: completar a ficha com objetivo, região, orçamento declarado e prazo.</p>
          )}
          {p.interesses.map((i) => (
            <div key={i.id}>
              <h3>
                Interesse declarado: {i.objetivo} · {i.etapa}
              </h3>
              <p>
                Região: {i.cidade || "Não informada"} · Bairros: {i.bairros.join(", ") || "Não informados"}
              </p>
              <p>
                Orçamento declarado: {moeda(i.orcamentoMin)} a {moeda(i.orcamentoMax)} · Prazo:{" "}
                {i.prazoPretendido || "Não informado"}
              </p>
            </div>
          ))}
          <Link to={`/plataforma/cliente-360/${p.pessoaId}`}>Abrir perfil e ficha comercial</Link>
        </article>
      ))}
      <nav aria-label="Páginas de pré-cadastros">
        <button type="button" disabled={cursores.length === 1} onClick={() => setCursores((v) => v.slice(0, -1))}>
          Anterior
        </button>
        <span> Página {cursores.length} </span>
        <button
          type="button"
          disabled={!r.dados.proximoCursor}
          onClick={() => setCursores((v) => [...v, r.dados!.proximoCursor!])}
        >
          Próxima
        </button>
      </nav>
    </section>
  );
}
