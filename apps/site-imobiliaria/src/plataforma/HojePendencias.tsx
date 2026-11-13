import { useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { ANUNCIOS_MERCADO_TGA } from "./dados-concorrentes-tga";
import {
  ordenarPendencias,
  type PendenciaHoje,
  pendenciasArbitragem,
  pendenciasEstoque,
  pendenciasFontes,
} from "./hoje-pendencias";
import "./hoje-pendencias.css";

const categorias = {
  estoque: "Disponibilidade",
  pedido: "Atendimento",
  arbitragem: "Arbitragem & Oportunidades",
  documento: "Documentos",
  fonte: "Fontes",
};
export function HojePendencias() {
  const ambiente = useAmbiente();
  const estoquePermitido = temPermissao(ambiente, "imobiliaria.ler");
  const fontesPermitidas = temPermissao(ambiente, "integracoes.ler") && !!ambiente?.modulos.includes("integracoes");
  const documentosPermitidos = temPermissao(ambiente, "documentos.ler") && !!ambiente?.modulos.includes("documentos");
  const [categoria, setCategoria] = useState("todas"),
    [pagina, setPagina] = useState(0);
  const r = useCarregar(
    async () =>
      Promise.allSettled([
        estoquePermitido
          ? api.imobiliaria.admin.plataforma.pendenciasHoje.query({ site: SITE })
          : Promise.resolve(null),
        fontesPermitidas ? api.integracoes.mercado.saude.query({ site: SITE }) : Promise.resolve(null),
        documentosPermitidos ? api.documentos.dossies.pendenciasHoje.query() : Promise.resolve(null),
      ]),
    [estoquePermitido, fontesPermitidas, documentosPermitidos],
  );
  const operacao = r.dados?.[0].status === "fulfilled" ? r.dados[0].value : null;
  const fontes = r.dados?.[1].status === "fulfilled" ? r.dados[1].value : null;
  const documentos = r.dados?.[2].status === "fulfilled" ? r.dados[2].value : null;
  const itens: PendenciaHoje[] = [
    ...pendenciasEstoque(operacao?.estoque.itens ?? []),
    ...(operacao?.pedidos?.itens ?? []).map((p) => ({
      id: `pedido:${p.pedidoId}`,
      categoria: "pedido" as const,
      titulo: `Pedido ${p.protocolo}`,
      motivo: p.motivo,
      evidencia: p.evidencia,
      prioridade: p.urgencia === "alta" ? 0 : 2,
      href: `/plataforma/pedidos?id=${encodeURIComponent(p.pedidoId)}`,
      acao: p.acao,
    })),
    ...pendenciasFontes(fontes?.fontes ?? [], fontes?.consultadoEm ?? new Date().toISOString()),
    ...(documentos?.itens ?? []).map((d) => ({
      id: `documento:${d.id}`,
      categoria: "documento" as const,
      titulo: `Dossiê ${d.numero ?? d.id.slice(0, 8)}`,
      motivo: `${d.pendentes} itens pendentes · ${d.bloqueios} bloqueios · ${d.alertas} alertas`,
      evidencia:
        "Origem: checklist do dossiê. Abra para conferir quais documentos ou informações faltam. Contagem não equivale a número de arquivos.",
      prioridade: d.bloqueios ? 1 : 2,
      href: `/plataforma/documentos?dossie=${encodeURIComponent(d.id)}`,
      acao: "Revisar dossiê",
    })),
    ...pendenciasArbitragem(ANUNCIOS_MERCADO_TGA, 4),
  ];
  const filtrados = ordenarPendencias(itens.filter((i) => categoria === "todas" || i.categoria === categoria));
  const paginaAtual = Math.min(pagina, Math.max(0, Math.ceil(filtrados.length / 6) - 1));
  const erros =
    r.dados?.flatMap((p, i) =>
      p.status === "rejected" ? [["Estoque e atendimento", "Fontes", "Documentos"][i]!] : [],
    ) ?? [];
  const disponivel: Record<string, boolean> = {
    estoque: !!operacao,
    pedido: !!operacao?.pedidos,
    arbitragem: true,
    fonte: !!fontes,
    documento: !!documentos,
  };
  return (
    <section className="grupo-cartao hoje-pendencias" aria-labelledby="hoje-pendencias-titulo" aria-busy={r.carregando}>
      <header className="plat-topo">
        <div>
          <h2 id="hoje-pendencias-titulo">Decisões para hoje</h2>
          <p>
            Atendimentos vencidos primeiro, depois disponibilidade, documentos e fontes que precisam de revisão. Cada
            ação abre o registro de origem.
          </p>
        </div>
        <button type="button" className="plat-botao sec" disabled={r.carregando} onClick={r.recarregar}>
          Atualizar pendências
        </button>
      </header>
      {r.carregando && <p role="status">Consultando pendências permitidas…</p>}
      {erros.length > 0 && (
        <p role="alert">
          Consulta parcial: {erros.join(", ")} indisponível. Use Atualizar pendências para tentar novamente; falha não
          significa ausência de pendências.
        </p>
      )}
      {!documentosPermitidos && <p>Documentos: módulo ou acesso indisponível neste perfil.</p>}
      {!fontesPermitidas && <p>Fontes: módulo ou acesso indisponível neste perfil.</p>}
      {operacao && !operacao.pedidos && <p>Atendimento: seu perfil não permite consultar pedidos.</p>}
      <nav className="plat-filtros" aria-label="Filtrar pendências">
        {[["todas", "Todas"], ...Object.entries(categorias)].map(([id, nome]) => (
          <button
            key={id}
            type="button"
            aria-pressed={categoria === id}
            onClick={() => {
              setCategoria(id!);
              setPagina(0);
            }}
          >
            {nome} (
            {id === "todas"
              ? itens.length
              : disponivel[id!]
                ? itens.filter((i) => i.categoria === id).length
                : "indisponível"}
            )
          </button>
        ))}
      </nav>
      {operacao?.estoque.historicoLimitado && (
        <p>Histórico limitado aos 20 mil eventos mais recentes; conferências antigas podem não estar nesta leitura.</p>
      )}
      {operacao && operacao.estoque.resumo.total > operacao.estoque.limiteItens && (
        <p>
          Estoque limitado a {operacao.estoque.limiteItens} de {operacao.estoque.resumo.total} anúncios.
        </p>
      )}
      {operacao?.pedidos && operacao.pedidos.total > operacao.pedidos.itens.length && (
        <p>
          Atendimento: {operacao.pedidos.itens.length} de {operacao.pedidos.total} pendências prioritárias nesta
          leitura.
        </p>
      )}
      {documentos && (
        <p>
          Documentos: {documentos.examinados} de {documentos.totalDossies} dossiês abertos examinados; os mais antigos
          primeiro.
        </p>
      )}
      {!r.carregando && r.dados && (
        <p role="status">
          {filtrados.length} pendências disponíveis neste filtro. Abrir um registro não conclui a pendência.
        </p>
      )}
      <ol className="hoje-pendencias-lista">
        {filtrados.slice(paginaAtual * 6, (paginaAtual + 1) * 6).map((p) => (
          <li key={p.id}>
            <div>
              <span className="plat-etiqueta">
                {categorias[p.categoria]} · {p.prioridade <= 1 ? "Revisar agora" : "Conferir"}
              </span>
              <h3>{p.titulo}</h3>
              <p>{p.motivo}</p>
              <details>
                <summary>Por que aparece aqui?</summary>
                <p>{p.evidencia}</p>
              </details>
            </div>
            <Link className="plat-botao sec" to={p.href}>
              {p.acao}
            </Link>
          </li>
        ))}
      </ol>
      {filtrados.length > 6 && (
        <nav className="plat-acoes" aria-label="Páginas de pendências">
          <button type="button" disabled={!paginaAtual} onClick={() => setPagina(paginaAtual - 1)}>
            Pendências anteriores
          </button>
          <span>
            Página {paginaAtual + 1} de {Math.ceil(filtrados.length / 6)}
          </span>
          <button
            type="button"
            disabled={(paginaAtual + 1) * 6 >= filtrados.length}
            onClick={() => setPagina(paginaAtual + 1)}
          >
            Próximas pendências
          </button>
        </nav>
      )}
    </section>
  );
}
