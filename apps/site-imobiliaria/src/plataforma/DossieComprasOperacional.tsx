import { useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarDataHoraCuiaba, formatarMoedaCentavos } from "../lib/formatadores.ts";

type Dossie = Awaited<ReturnType<typeof api.construtora.compras.dossieOperacional.query>>;
type Estado = { tipo: "carregando" } | { tipo: "erro"; mensagem: string } | { tipo: "pronto"; dados: Dossie };

const rotuloStatus = (status: string) => status.replaceAll("_", " ");

export function DossieComprasOperacional() {
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });
  const [aviso, setAviso] = useState("");

  useEffect(() => {
    if (estado.tipo !== "carregando") return;
    let ativo = true;
    api.construtora.compras.dossieOperacional
      .query()
      .then((dados) => {
        if (ativo) setEstado({ tipo: "pronto", dados });
      })
      .catch((erro) => {
        if (ativo) setEstado({ tipo: "erro", mensagem: mensagemErro(erro) });
      });
    return () => {
      ativo = false;
    };
  }, [estado.tipo]);

  function atualizar() {
    setAviso("");
    setEstado({ tipo: "carregando" });
  }

  const dados = estado.tipo === "pronto" ? estado.dados : null;
  const temRegistros = !!(dados?.pedidos.length || dados?.requisicoes.length);
  const pedidos =
    dados?.pedidos.map((p) => ({
      id: p.id,
      linha: `${p.numero} · ${p.obraNome} · ${p.fornecedorNome} · ${formatarMoedaCentavos(p.valorTotalCentavos)} · ${rotuloStatus(p.status)}`,
    })) ?? [];
  const requisicoes =
    dados?.requisicoes.map((r) => ({ id: r.id, linha: `${r.numero} · ${r.obraNome} · ${rotuloStatus(r.status)}` })) ??
    [];
  const texto = dados
    ? [
        `Dossiê de compras · ${dados.empresa}`,
        `Consultado em ${formatarDataHoraCuiaba(dados.consultadoEm)} (Cuiabá)`,
        "",
        `Requisições (${requisicoes.length})`,
        ...requisicoes.map((r) => r.linha),
        "",
        `Pedidos (${pedidos.length})`,
        ...pedidos.map((p) => p.linha),
      ].join("\n")
    : "";

  return (
    <section className="ci-painel-bloco" aria-labelledby="ci-dossie-titulo">
      <h2 id="ci-dossie-titulo">Dossiê de compras</h2>
      <p>Requisições e pedidos registrados pela construtora.</p>
      {estado.tipo === "carregando" && <p role="status">Consultando os registros de compras…</p>}
      {estado.tipo === "erro" && <p role="alert">Consulta indisponível. {estado.mensagem}</p>}
      {estado.tipo !== "carregando" && (
        <button className="ci-btn-secundario" type="button" onClick={atualizar}>
          Atualizar dossiê
        </button>
      )}
      {dados && (
        <>
          <p>
            {dados.empresa} · Consultado em {formatarDataHoraCuiaba(dados.consultadoEm)} (Cuiabá)
          </p>
          <h3>Requisições ({requisicoes.length})</h3>
          {requisicoes.length ? (
            <ul>
              {requisicoes.map(({ id, linha }) => (
                <li key={id}>{linha}</li>
              ))}
            </ul>
          ) : (
            <p>Nenhuma requisição registrada.</p>
          )}
          <h3>Pedidos ({pedidos.length})</h3>
          {pedidos.length ? (
            <ul>
              {pedidos.map(({ id, linha }) => (
                <li key={id}>{linha}</li>
              ))}
            </ul>
          ) : (
            <p>Nenhum pedido registrado.</p>
          )}
          {temRegistros && (
            <div className="ci-form-actions">
              <button
                className="ci-btn-secundario"
                type="button"
                onClick={() => {
                  const impressao = window.open("", "_blank");
                  if (!impressao) {
                    setAviso("O navegador bloqueou a janela de impressão.");
                    return;
                  }
                  impressao.opener = null;
                  impressao.document.title = "Dossiê de compras";
                  const conteudo = impressao.document.createElement("pre");
                  conteudo.style.whiteSpace = "pre-wrap";
                  conteudo.textContent = texto;
                  impressao.document.body.append(conteudo);
                  impressao.print();
                }}
              >
                Imprimir ou salvar PDF
              </button>
              <button
                className="ci-btn-secundario"
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(texto);
                    setAviso("Dossiê copiado.");
                  } catch {
                    setAviso("Não foi possível copiar o dossiê.");
                  }
                }}
              >
                Copiar resumo
              </button>
            </div>
          )}
          {aviso && <p role="status">{aviso}</p>}
        </>
      )}
    </section>
  );
}
