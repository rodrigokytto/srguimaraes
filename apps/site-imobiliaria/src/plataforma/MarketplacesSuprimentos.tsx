import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import DiagnosticoMercadoLivre from "./DiagnosticoMercadoLivre";
import MercadoLivreConexao from "./MercadoLivreConexao";
import TesteMercadoLivre from "./TesteMercadoLivre";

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
            : "coleta automática ainda não homologada; confira abaixo o estado da conta"}
          . Frete estimado somente para um artigo/embalagem e o CEP informado.
        </li>
        <li>
          <strong>Telhanorte:</strong> amostra pública de cimento, argamassa e vergalhão integrada à Central e ao
          histórico. Preço por SKU/vendedor; frete e entrega em TGA desconhecidos.
        </li>
        <li>
          <strong>Magalu Empresas:</strong> aguardando parceria/campanha B2B, credenciais e contrato de API homologado.
          A API seller administra o catálogo do vendedor e não equivale a pesquisar todas as ofertas.
        </li>
      </ul>
      <details>
        <summary>Conectar outras redes: requisitos e acesso oficial</summary>
        <p>
          Conexões adicionais dependem do acesso autorizado de cada rede. Nenhuma chave é solicitada nesta tela e nenhum
          cadastro externo foi realizado automaticamente.
        </p>
        <ul>
          <li>
            <a href="https://institucional.magaluempresas.com.br/api-gateway-externo" target="_blank" rel="noreferrer">
              Magalu Empresas
            </a>
            : catálogo e estimativa de frete para parceiros; falta onboarding comercial, campanha e credenciais. A
            conexão de vendedor Magalu não substitui esse acesso.
          </li>
          <li>
            <a
              href="https://affiliate-program.amazon.com/creatorsapi/docs/en-us/introduction"
              target="_blank"
              rel="noreferrer"
            >
              Amazon Creators API
            </a>
            : exige programa Associates, credenciais e elegibilidade. Condições de exibição e uso precisam ser
            conferidas para esta finalidade; sem integração ativa.
          </li>
          <li>
            <a href="https://portalseller.leroymerlin.com.br/" target="_blank" rel="noreferrer">
              Leroy Merlin
            </a>
            : portal de parceiros vendedores; não oferece por este acesso uma busca geral homologada para compras da
            construtora.
          </li>
          <li>
            Lojas e fabricantes locais: podemos conectar feed ou API autorizados, preservando SKU, marca, unidade, data
            e cobertura. Solicite acesso comercial; senha de consumidor não é usada como API.
          </li>
        </ul>
      </details>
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
          <DiagnosticoMercadoLivre />
          <TesteMercadoLivre />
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
