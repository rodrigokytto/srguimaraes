import { HardHat } from "lucide-react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";

export default function ConstrutoraGrupo() {
  const r = useCarregar(() => api.construtora.obras.resumo.query({ site: SITE }), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Abrindo obras e medições…" />;
  const d = r.dados;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Obras, orçamento, compras e venda</span>
          <h1>Construtora</h1>
          <p>
            Do lote e orçamento à medição aprovada, a obra mantém custo, documento, responsável e status. A publicação
            para a imobiliária ocorre por evento interno.
          </p>
        </div>
        <HardHat aria-hidden="true" size={30} />
      </header>
      <section className="plat-numeros" aria-label="Indicadores da construtora">
        <div className="plat-numero">
          <span>Obras</span>
          <strong>{d.obras.length}</strong>
        </div>
        <div className="plat-numero">
          <span>Em obra</span>
          <strong>{d.emObra}</strong>
        </div>
        <div className="plat-numero">
          <span>Compras</span>
          <strong>{d.compras.length}</strong>
        </div>
        <div className="plat-numero">
          <span>Medições pendentes</span>
          <strong>{d.medicoesPendentes}</strong>
        </div>
      </section>
      <p className="grupo-aviso">
        Custo previsto: {d.custoPrevisto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} · realizado:{" "}
        {d.custoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}. Aprovação de medição é
        idempotente, atualiza etapa/obra e publica evento; SINAPI, CUB-MT e INCC aparecem na Central com seu método
        real.
      </p>
      <section className="grupo-cartao">
        <h2>Esteira de obras</h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Obras da construtora</caption>
            <thead>
              <tr>
                <th>Obra</th>
                <th>Tipo</th>
                <th>Bairro/lote</th>
                <th>Status</th>
                <th>Previsto</th>
                <th>Realizado</th>
                <th>Entrega</th>
              </tr>
            </thead>
            <tbody>
              {d.obras.slice(0, 100).map((o) => (
                <tr key={o.id}>
                  <td>{o.nome}</td>
                  <td>{o.tipo}</td>
                  <td>{[o.bairro, o.lote].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{o.status}</td>
                  <td>{o.custoPrevisto.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
                  <td>{o.custoRealizado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
                  <td>{o.previsaoEntrega ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.obras.length === 0 && (
          <p className="grupo-ajuda">Nenhuma obra cadastrada. Nenhum dado fictício é carregado.</p>
        )}
      </section>
      <section className="grupo-cartao">
        <h2>Compras e medições</h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Compras e medições</caption>
            <thead>
              <tr>
                <th>Tipo</th>
                <th>Referência</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Documento</th>
              </tr>
            </thead>
            <tbody>
              {d.compras.slice(0, 50).map((c) => (
                <tr key={c.id}>
                  <td>Compra</td>
                  <td>
                    {c.fornecedor} · {c.descricao}
                  </td>
                  <td>{c.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
                  <td>{c.status}</td>
                  <td>{c.documentoRef ?? "—"}</td>
                </tr>
              ))}
              {d.medicoes.slice(0, 50).map((m) => (
                <tr key={m.id}>
                  <td>Medição</td>
                  <td>
                    {m.obraId} · etapa {m.etapaId}
                  </td>
                  <td>{m.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
                  <td>
                    {m.status} · {m.percentual}%
                  </td>
                  <td>{m.documentoRef ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="grupo-cartao">
        <h2>Integração com a imobiliária</h2>
        <p>
          Quando uma unidade passa por validação operacional e recebe preço/código, o evento
          `construtora.unidade.publicada` alimenta a camada de dados e fica pronto para o adaptador da imobiliária. A
          criação/alteração do anúncio final continua sujeita a revisão, documentação e regras do módulo imobiliário.
        </p>
      </section>
    </div>
  );
}
