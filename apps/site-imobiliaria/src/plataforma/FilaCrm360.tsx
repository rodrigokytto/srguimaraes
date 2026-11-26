import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
export default function FilaCrm360() {
  const r = useCarregar(() => api.crm.comercial.empresas.query(), []);
  const [empresa, setEmpresa] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const atual = empresa || r.dados[0]?.id;
  return (
    <section className="grupo-cartao">
      <h2>Esteira de atendimento</h2>
      <p>Demandas e captações por etapa, com próximos passos e prazos. As ações vencidas aparecem primeiro.</p>
      <label>
        Empresa da esteira
        <select value={atual ?? ""} onChange={(e) => setEmpresa(e.target.value)}>
          {r.dados.map((e) => (
            <option value={e.id} key={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
      </label>
      {atual && <Fila key={atual} empresaId={atual} />}
    </section>
  );
}
function Fila({ empresaId }: { empresaId: string }) {
  const r = useCarregar(() => api.crm.fichas.fila.query({ empresaId }), [empresaId]),
    [etapa, setEtapa] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const itens = r.dados.itens.filter((i) => !etapa || i.etapa === etapa);
  return (
    <>
      <label>
        Filtrar etapa
        <select value={etapa} onChange={(e) => setEtapa(e.target.value)}>
          <option value="">Todas</option>
          {[
            ["qualificar", "A qualificar"],
            ["busca", "Em busca / captação"],
            ["opcoes", "Opções apresentadas"],
            ["visita", "Visita"],
            ["proposta", "Proposta"],
            ["concluido", "Concluído"],
            ["suspenso", "Suspenso"],
          ].map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {!itens.length ? (
        <p>Nenhuma ficha nesta etapa. Cadastre o cliente e sua demanda para iniciar.</p>
      ) : (
        <ul>
          {itens.map((i) => (
            <li key={i.id}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
                <Link to={`/plataforma/cliente-360/${i.pessoaId}`} style={{ fontWeight: 600 }}>
                  {i.objetivo} · {i.etapa} · ficha {i.id.slice(0, 8)}
                </Link>
                <Link
                  to={`/plataforma/cliente-360/${i.pessoaId}?aba=onpage`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    background: "#eff6ff",
                    color: "#1d4ed8",
                    border: "1px solid #bfdbfe",
                    borderRadius: 4,
                    padding: "2px 8px",
                    fontSize: 11,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                  title="Abrir Ficha Onpage Executiva (1 Página A4)"
                >
                  📄 Ficha Onpage A4
                </Link>
              </div>
              <p>
                {i.proximaAcao} · {new Date(i.prazo).toLocaleString("pt-BR")} {i.vencida && <strong>· Vencida</strong>}
              </p>
            </li>
          ))}
        </ul>
      )}
      {r.dados.parcial && <p>Exibindo até 500 fichas; a fila está parcial.</p>}
    </>
  );
}
