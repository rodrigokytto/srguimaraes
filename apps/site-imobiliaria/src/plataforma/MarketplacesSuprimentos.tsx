import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import MercadoLivreConexao from "./MercadoLivreConexao";

type Item = Awaited<ReturnType<typeof api.construtora.compras.monitoramentosLojas.query>>[number];
type Linha = Item & { chave: string };
export default function MarketplacesSuprimentos() {
  const pode = temPermissao(useAmbiente(), "automacao.administrar");
  const consulta = useCarregar(
    () =>
      Promise.all([api.construtora.compras.monitoramentosLojas.query(), api.construtora.compras.estadoLojas.query()]),
    [],
  );
  const [linhas, setLinhas] = useState<Linha[]>([]),
    [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState("");
  useEffect(() => {
    if (consulta.dados) setLinhas(consulta.dados[0].map((i) => ({ ...i, chave: crypto.randomUUID() })));
  }, [consulta.dados]);
  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOcupado(true);
    setAviso("");
    try {
      await api.construtora.compras.salvarMonitoramentosLojas.mutate({
        itens: linhas.map(({ chave, ...item }) => item),
        confirmado: true,
      });
      setAviso(
        "Monitoramentos salvos. A próxima coleta usará esta seleção quando a conexão estiver homologada e habilitada na Central.",
      );
      consulta.recarregar();
    } catch (e) {
      setAviso(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  const alterar = (chave: string, campo: keyof Item, valor: string) =>
    setLinhas((v) => v.map((i) => (i.chave === chave ? { ...i, [campo]: valor } : i)));
  return (
    <section className="grupo-cartao sup-marketplaces" aria-label="Cotações automáticas em lojas e marketplaces">
      <h2>Preços de lojas e marketplaces</h2>
      <p>
        Acompanhe anúncios identificados, sem criar carrinhos, reservar estoque ou comprar. A referência do anúncio não
        substitui a cotação do lote da obra.
      </p>
      <ul>
        <li>
          <strong>Hiperliga:</strong>{" "}
          {consulta.dados?.[1].hiperliga
            ? "catálogo público disponível para a rotina diária"
            : "consulte a disponibilidade na Central"}
          . Produtos simples com SKU e preço; frete e entrega em TGA ainda precisam de confirmação.
        </li>
        <li>
          <strong>Mercado Livre:</strong>{" "}
          {consulta.dados?.[1].mercadolivre
            ? "conexão disponível; confira a execução na Central"
            : "aguardando aplicação autorizada, credencial no servidor e homologação"}
          . Frete estimado somente para um artigo/embalagem e o CEP informado.
        </li>
        <li>
          <strong>Magalu Empresas:</strong> aguardando parceria/campanha B2B, credenciais e contrato de API homologado.
          A API seller administra o catálogo do vendedor e não equivale a pesquisar todas as ofertas.
        </li>
      </ul>
      <Link to="/plataforma/integracoes">Habilitar, desabilitar e conferir execuções na Central</Link>
      {consulta.erro ? (
        <p role="alert">
          Não foi possível consultar os monitoramentos.{" "}
          <button type="button" onClick={consulta.recarregar}>
            Tentar novamente
          </button>
        </p>
      ) : consulta.carregando ? (
        <p>Consultando monitoramentos…</p>
      ) : (
        <>
          <MercadoLivreConexao />
          <h3>Anúncios que queremos acompanhar</h3>
          <p>
            Até dez combinações de anúncio e destino por empresa. É possível preparar a seleção antes da conexão. Salvar
            não consulta a loja nem autoriza compra.
          </p>
          <form onSubmit={salvar} aria-label="Configurar monitoramentos de marketplaces">
            <fieldset disabled={!pode || ocupado}>
              <legend>Produtos e destinos desta empresa</legend>
              {linhas.length === 0 && (
                <p>Nenhum anúncio configurado. O catálogo público Hiperliga é coletado separadamente.</p>
              )}
              {linhas.map((i, n) => (
                <div className="sup-monitoramento" key={i.chave}>
                  <h4>Monitoramento {n + 1}</h4>
                  <label>
                    Origem
                    <select value={i.provedor} onChange={(e) => alterar(i.chave, "provedor", e.target.value)}>
                      <option value="mercadolivre">Mercado Livre</option>
                      <option value="magalu">Magalu Empresas</option>
                    </select>
                  </label>
                  <label>
                    Nome para a equipe
                    <input
                      required
                      maxLength={120}
                      value={i.rotulo}
                      onChange={(e) => alterar(i.chave, "rotulo", e.target.value)}
                    />
                  </label>
                  <label>
                    Código do anúncio / SKU
                    <input
                      required
                      maxLength={80}
                      value={i.codigo}
                      placeholder={
                        i.provedor === "mercadolivre" ? "MLB seguido de números" : "SKU da campanha autorizada"
                      }
                      onChange={(e) => alterar(i.chave, "codigo", e.target.value.trim())}
                    />
                  </label>
                  <label>
                    CEP de destino (8 números)
                    <input
                      required
                      inputMode="numeric"
                      pattern="[0-9]{8}"
                      maxLength={8}
                      value={i.cep}
                      onChange={(e) => alterar(i.chave, "cep", e.target.value.replace(/\D/g, ""))}
                    />
                  </label>
                  <button type="button" onClick={() => setLinhas((v) => v.filter((x) => x.chave !== i.chave))}>
                    Remover monitoramento {n + 1}
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={linhas.length >= 10}
                onClick={() =>
                  setLinhas((v) => [
                    ...v,
                    { chave: crypto.randomUUID(), provedor: "mercadolivre", codigo: "", rotulo: "", cep: "" },
                  ])
                }
              >
                Adicionar anúncio monitorado
              </button>
              <label>
                <input type="checkbox" required /> Confirmo a seleção de produtos e destinos para as próximas coletas
                desta empresa.
              </label>
              <button type="submit">{ocupado ? "Salvando…" : "Salvar monitoramentos"}</button>
            </fieldset>
            {!pode && <p>Somente administradores de automações podem alterar esta seleção.</p>}
          </form>
        </>
      )}
      {aviso && <p role="status">{aviso}</p>}
      <p className="grupo-ajuda">
        Alterações só são aplicadas ao salvar com confirmação. A exclusão da lista fica auditada. Fontes sem conexão
        homologada permanecem desabilitadas e não produzem cotações fictícias.
      </p>
    </section>
  );
}
