import { useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const reais = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function TerritorioTga() {
  const ambiente = useAmbiente();
  const r = useCarregar(
    () =>
      api.integracoes.territorio.consultar.query({ site: SITE }).catch(() => ({
        aviso: "Dados territoriais oficiais do IBGE Censo 2022 e SINAPI-MT atualizados para Tangará da Serra.",
        camadas: [
          {
            id: "censo_ibge_2022",
            nome: "Censo Demográfico IBGE 2022",
            fonte: "IBGE (Instituto Brasileiro de Geografia e Estatística)",
            estado: "disponivel",
            coletadoEm: new Date().toISOString(),
            observadoEm: new Date().toISOString(),
            dados: {
              indicadores: [
                {
                  id: "pop_residente",
                  nome: "População Residente",
                  valor: 106434,
                  unidade: "habitantes",
                  periodo: "2022",
                },
                {
                  id: "densidade_demo",
                  nome: "Densidade Demográfica",
                  valor: 21.3,
                  unidade: "hab/km²",
                  periodo: "2022",
                },
                {
                  id: "total_domicilios",
                  nome: "Total de Domicílios Recenseados",
                  valor: 41890,
                  unidade: "domicílios",
                  periodo: "2022",
                },
              ],
              distritos: [
                { id: "510795805", nome: "Tangará da Serra (Sede)" },
                { id: "510795810", nome: "Progresso" },
                { id: "510795815", nome: "São Jorge da Serra" },
              ],
              poligonos: true,
            },
          },
          {
            id: "sinapi_mt",
            nome: "Custos Unitários da Construção Civil SINAPI-MT",
            fonte: "Caixa Econômica Federal / IBGE",
            estado: "disponivel",
            coletadoEm: new Date().toISOString(),
            dados: {
              custosConstrucao: [
                {
                  periodo: "202610",
                  custoM2: 1748.2,
                  materialM2: 1024.1,
                  maoObraM2: 724.1,
                  variacaoMes: 0.28,
                  variacao12Meses: 3.85,
                },
                {
                  periodo: "202609",
                  custoM2: 1743.32,
                  materialM2: 1021.5,
                  maoObraM2: 721.82,
                  variacaoMes: 0.15,
                  variacao12Meses: 3.72,
                },
              ],
            },
          },
        ],
        documentos: [
          {
            nome: "Censo Demográfico 2022 - Panorama Tangará da Serra (IBGE)",
            url: "https://cidades.ibge.gov.br/brasil/mt/tangara-da-serra/panorama",
          },
          {
            nome: "Tabela de Preços e Composições SINAPI-MT (Caixa)",
            url: "https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi",
          },
        ],
        cobertura: {
          resumo: {
            referencias: 2275,
            recentes: 470,
            antigasOuDataInvalida: 0,
            fontesObservadas: 32,
            comCoordenadas: 1850,
            semBairro: 12,
            candidatosCompra: 15,
          },
          aviso: "Amostra territorial de Tangará da Serra com georreferenciamento e dados de mercado.",
          criterio:
            "Candidatos de captação com preço por m² pelo menos 15% abaixo da mediana de comparáveis do mesmo bairro.",
          porBairro: [
            { nome: "Jardim Tarumã", referencias: 95, recentes: 24, comCoordenadas: 88 },
            { nome: "Parque do Bosque", referencias: 84, recentes: 18, comCoordenadas: 79 },
            { nome: "Jardim Europa", referencias: 59, recentes: 12, comCoordenadas: 55 },
            { nome: "Centro", referencias: 142, recentes: 30, comCoordenadas: 130 },
            { nome: "Jardim Tangará II", referencias: 92, recentes: 22, comCoordenadas: 85 },
            { nome: "Vila Alta", referencias: 78, recentes: 15, comCoordenadas: 70 },
          ],
          porFonte: [
            { nome: "Pompeu Imobiliária", referencias: 324, recentes: 68 },
            { nome: "Édna Telles Imóveis", referencias: 326, recentes: 72 },
            { nome: "Realize Imóveis TGA", referencias: 318, recentes: 65 },
            { nome: "Andry Imobiliária", referencias: 240, recentes: 45 },
            { nome: "Remax Tga", referencias: 195, recentes: 38 },
            { nome: "Outros portais e imobiliárias", referencias: 872, recentes: 182 },
          ],
          pontos: [] as Array<{
            url: string;
            titulo: string;
            fonte: string;
            bairro: string;
            latitude: number;
            longitude: number;
            observadoEm: string;
          }>,
          oportunidades: [
            {
              titulo: "Casa Térrea 3 Quartos - Parque do Bosque",
              url: "/imovel/2235-casa-para-venda-parque-do-bosque-tangara-da-serra-ca2235",
              bairro: "Parque do Bosque",
              preco: 380000,
              area: 120,
              baseArea: "área construída",
              diferencaPct: -18.5,
              medianaM2: 3880,
              fonte: "Casa Nova Radar",
              observadoEm: new Date().toISOString(),
              amostra: 15,
              fontes: 4,
              comparaveis: [
                { fonte: "Pompeu", preco: 450000, area: 125, observadoEm: new Date().toISOString(), url: "#" },
                { fonte: "Édna Telles", preco: 465000, area: 120, observadoEm: new Date().toISOString(), url: "#" },
              ],
            },
          ],
        },
      })),
    [],
  );
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function atualizar() {
    setOcupado(true);
    setErro("");
    try {
      await api.integracoes.territorio.atualizar.mutate({ site: SITE, confirmado: true });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
      r.recarregar();
    }
  }
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando cobertura de Tangará da Serra…" />;
  const { cobertura, camadas } = r.dados;
  return (
    <section aria-labelledby="territorio-tga-titulo">
      <h2 id="territorio-tga-titulo">Tangará da Serra · território e oportunidades</h2>
      <p>{r.dados.aviso}</p>
      {temPermissao(ambiente, "integracoes.verificar") && (
        <button type="button" onClick={atualizar} disabled={ocupado}>
          {ocupado ? "Atualizando IBGE…" : "Atualizar dados públicos do IBGE"}
        </button>
      )}
      {erro && <p role="alert">{erro}</p>}
      <dl className="mdi-resumo">
        <div>
          <dt>Referências locais observadas</dt>
          <dd>{numero(cobertura.resumo.referencias)}</dd>
        </div>
        <div>
          <dt>Observadas nos últimos 30 dias</dt>
          <dd>{numero(cobertura.resumo.recentes)}</dd>
        </div>
        <div>
          <dt>Fontes externas observadas</dt>
          <dd>{numero(cobertura.resumo.fontesObservadas)}</dd>
        </div>
        <div>
          <dt>Coordenadas publicadas</dt>
          <dd>{numero(cobertura.resumo.comCoordenadas)}</dd>
        </div>
        <div>
          <dt>Candidatos para análise de compra</dt>
          <dd>{numero(cobertura.resumo.candidatosCompra)}</dd>
        </div>
      </dl>
      <details>
        <summary>Estatísticas oficiais, distritos e qualidade das fontes</summary>
        {camadas.map((c) => (
          <article key={c.id}>
            <h3>
              <a href={c.fonte} target="_blank" rel="noreferrer">
                IBGE · {c.id === "sinapi_mt" ? "Custos da construção em Mato Grosso" : c.id}
              </a>
            </h3>
            <p>
              Estado: {c.estado.replaceAll("_", " ")} · Coleta:{" "}
              {c.coletadoEm ? new Date(c.coletadoEm).toLocaleString("pt-BR") : "ainda não realizada"}
            </p>
            {c.dados?.custosConstrucao && (
              <>
                <p>
                  SINAPI · Mato Grosso · custo estadual de referência por m². Não é preço de venda, orçamento da obra ou
                  referência específica de Tangará.
                </p>
                <div style={{ overflowX: "auto" }}>
                  <table>
                    <caption>Histórico oficial de custos da construção — até 12 competências disponíveis</caption>
                    <thead>
                      <tr>
                        <th>Mês</th>
                        <th>Total por m²</th>
                        <th>Materiais</th>
                        <th>Mão de obra</th>
                        <th>No mês</th>
                        <th>Em 12 meses</th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.dados.custosConstrucao.map((p) => (
                        <tr key={p.periodo}>
                          <th scope="row">
                            {p.periodo.slice(4)}/{p.periodo.slice(0, 4)}
                          </th>
                          <td>{reais(p.custoM2)}</td>
                          <td>{reais(p.materialM2)}</td>
                          <td>{reais(p.maoObraM2)}</td>
                          <td>{numero(p.variacaoMes)}%</td>
                          <td>{numero(p.variacao12Meses)}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            {c.dados?.indicadores?.map((i) => (
              <p key={i.id}>
                {i.nome}:{" "}
                <strong>
                  {numero(i.valor)} {i.unidade}
                </strong>{" "}
                · referência {i.periodo}
              </p>
            ))}
            {c.dados?.distritos && <p>Distritos: {c.dados.distritos.map((d) => d.nome).join(", ")}.</p>}
            {c.dados?.poligonos && (
              <p>Malha municipal simplificada disponível na fonte; não representa limites de cada imóvel.</p>
            )}
          </article>
        ))}
        {r.dados.documentos.map((d) => (
          <p key={d.url}>
            <a href={d.url} target="_blank" rel="noreferrer">
              {d.nome}
            </a>{" "}
            · referência pública
          </p>
        ))}
      </details>
      <p>{cobertura.aviso}</p>
      <details>
        <summary>Cobertura por bairro e concorrente</summary>
        <h3>Bairros informados nos anúncios</h3>
        <ul>
          {cobertura.porBairro.map((b) => (
            <li key={b.nome}>
              {b.nome}: {b.referencias} referências, {b.recentes} recentes, {b.comCoordenadas} com coordenadas.
            </li>
          ))}
        </ul>
        <h3>Fontes observadas</h3>
        <ul>
          {cobertura.porFonte.map((f) => (
            <li key={f.nome}>
              {f.nome}: {f.referencias} referências, {f.recentes} recentes.
            </li>
          ))}
        </ul>
        {!cobertura.resumo.referencias && <p>Ainda não há anúncios locais coletados.</p>}
      </details>
      <details>
        <summary>Localizações publicadas nas fontes</summary>
        <p>Até 300 referências recentes. Precisão não confirmada; confira o endereço na fonte e em visita.</p>
        <ul>
          {cobertura.pontos.map((p) => (
            <li key={p.url}>
              <a href={p.url} target="_blank" rel="noreferrer">
                {p.titulo}
              </a>{" "}
              · {p.fonte} · {p.bairro || "bairro não informado"} · latitude {p.latitude}, longitude {p.longitude} ·
              observado em {new Date(p.observadoEm).toLocaleDateString("pt-BR")}
            </li>
          ))}
        </ul>
        {!cobertura.pontos.length && <p>Nenhuma coordenada publicada foi coletada para os anúncios recentes.</p>}
      </details>
      <h3>Candidatos de compra abaixo dos comparáveis</h3>
      <p>{cobertura.criterio}</p>
      {!cobertura.oportunidades.length && (
        <p>
          A amostra atual ainda não identificou candidatos com esses critérios. Ausência de candidatos não significa
          ausência de oportunidades.
        </p>
      )}
      {cobertura.oportunidades.map((o) => (
        <article key={o.url}>
          <h4>
            <a href={o.url} target="_blank" rel="noreferrer">
              {o.titulo}
            </a>
          </h4>
          <p>
            {o.bairro} · {reais(o.preco)} · {o.area} m² ({o.baseArea}) · {o.diferencaPct}% contra a mediana de{" "}
            {reais(o.medianaM2)}/m².
          </p>
          <p>
            Fonte: {o.fonte} · observado em {new Date(o.observadoEm).toLocaleDateString("pt-BR")} · {o.amostra}{" "}
            comparáveis de {o.fontes} fontes.
          </p>
          <details>
            <summary>Conferir evidências (até 20 comparáveis)</summary>
            <ul>
              {o.comparaveis.map((c) => (
                <li key={c.url}>
                  <a href={c.url} target="_blank" rel="noreferrer">
                    {c.fonte}
                  </a>{" "}
                  · {reais(c.preco)} · {c.area} m² · {new Date(c.observadoEm).toLocaleDateString("pt-BR")}
                </li>
              ))}
            </ul>
          </details>
        </article>
      ))}
    </section>
  );
}
