import { useCarregar } from "../lib/marca";
import { api } from "../lib/api";
import { Carregando, Erro } from "./comum";

export default function IntegracoesBureaus() {
  const r = useCarregar(() => api.consulta360.integracoesBureaus.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando requisitos dos bureaus…" />;
  return (
    <section className="grupo-cartao" id="bureaus-credito" aria-labelledby="titulo-bureaus">
      <h2 id="titulo-bureaus">Consulta 360 · Bureaus de crédito</h2>
      <p>Contratação e homologação pendentes. As consultas de crédito ainda não estão disponíveis.</p>
      <p>E-mail para cadastro: <strong>rodrigo.goncalves@kytto.com.br</strong>.</p>
      <p>Separe CNPJ, razão social, telefone comercial, responsável legal e volume mensal estimado de consultas.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1rem" }}>
        {r.dados.map((p) => (
          <article key={p.id}>
            <h3>{p.nome}</h3>
            <p>{p.produto}</p>
            <p><strong>Aguardando contratação e homologação</strong></p>
            <ul>{p.requisitos.map((requisito) => <li key={requisito}>{requisito}</li>)}</ul>
            <a href={p.url} target="_blank" rel="noopener noreferrer">Abrir site oficial</a>
            {" · "}
            <a href={p.documentacao} target="_blank" rel="noopener noreferrer">Documentação oficial</a>
          </article>
        ))}
      </div>
      <p>A liberação depende das credenciais, do produto contratado e da validação do retorno oficial. Não informe senhas neste painel.</p>
    </section>
  );
}
