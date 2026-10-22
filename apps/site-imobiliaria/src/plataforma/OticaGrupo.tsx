import { Glasses } from "lucide-react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";

export default function OticaGrupo() {
  const r = useCarregar(() => api.otica.resumo.query({ site: SITE }), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Abrindo operação das óticas…" />;
  const d = r.dados;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Varejo, laboratório e estoque por loja</span>
          <h1>Ótica</h1>
          <p>
            Catálogo, venda, estoque e ordens de laboratório em um domínio próprio. Receita é separada e nunca entra no
            grafo ou no CRM.
          </p>
        </div>
        <Glasses aria-hidden="true" size={30} />
      </header>
      <section className="plat-numeros" aria-label="Indicadores da ótica">
        <div className="plat-numero">
          <span>Produtos</span>
          <strong>{d.produtos.length}</strong>
        </div>
        <div className="plat-numero">
          <span>Estoque baixo</span>
          <strong>{d.estoqueBaixo.length}</strong>
        </div>
        <div className="plat-numero">
          <span>Vendas confirmadas</span>
          <strong>{d.vendasConfirmadas}</strong>
        </div>
        <div className="plat-numero">
          <span>OS em aberto</span>
          <strong>{d.ordensAbertas}</strong>
        </div>
      </section>
      <p className="grupo-aviso">
        A venda confirmada baixa estoque uma única vez por chave idempotente e publica evento interno. NF-e/NFC-e,
        adquirentes, Pix e laboratórios permanecem dependentes de credenciais, contrato e homologação descritos na
        Central de integrações.
      </p>
      <section className="grupo-cartao">
        <h2>Estoque e catálogo</h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Produtos da ótica</caption>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Produto</th>
                <th>Categoria</th>
                <th>Loja</th>
                <th>Estoque</th>
                <th>Venda</th>
              </tr>
            </thead>
            <tbody>
              {d.produtos.slice(0, 100).map((p) => (
                <tr key={p.id}>
                  <td>{p.sku}</td>
                  <td>{p.nome}</td>
                  <td>{p.categoria}</td>
                  <td>{p.lojaId}</td>
                  <td>{p.estoque <= p.estoqueMinimo ? <strong>{p.estoque} · repor</strong> : p.estoque}</td>
                  <td>{p.precoVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.produtos.length === 0 && (
          <p className="grupo-ajuda">Nenhum produto cadastrado. A página não carrega catálogo fictício.</p>
        )}
      </section>
      <section className="grupo-cartao">
        <h2>Ordens de serviço</h2>
        <div className="tabela-rolagem">
          <table className="tabela">
            <caption className="so-leitor">Ordens de laboratório</caption>
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Laboratório</th>
                <th>Loja</th>
                <th>Etapa</th>
                <th>Prazo</th>
              </tr>
            </thead>
            <tbody>
              {d.ordens.slice(0, 100).map((o) => (
                <tr key={o.id}>
                  <td>{o.descricao}</td>
                  <td>{o.laboratorio ?? "Não informado"}</td>
                  <td>{o.lojaId}</td>
                  <td>{o.etapa}</td>
                  <td>{o.prazoPrevisto ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {d.ordens.length === 0 && <p className="grupo-ajuda">Nenhuma ordem aberta.</p>}
      </section>
      <section className="grupo-cartao">
        <h2>Proteção da receita</h2>
        <p>
          O módulo aceita apenas um payload protegido/opaque, exige a permissão própria para leitura e publica auditoria
          de cada abertura. O resumo operacional mostra somente pessoa, data e validade; grau e dados clínicos não são
          usados para marketing, similaridade ou oferta cruzada.
        </p>
      </section>
    </div>
  );
}
