import { type FormEvent, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import CadernoCotacoes from "./CadernoCotacoes";
import InteligenciaCompras from "./InteligenciaCompras";
import MarketplacesSuprimentos from "./MarketplacesSuprimentos";
import "./grupo.css";
import "./suprimentos.css";

type Entrada = Parameters<typeof api.construtora.compras.comparar.mutate>[0];
type Resultado = Awaited<ReturnType<typeof api.construtora.compras.comparar.mutate>>;
const reais = (n: number | null) =>
  n === null ? "Custo incompleto" : (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const unidades = { un: "unidades", kg: "kg", m: "m", m2: "m²", m3: "m³", l: "L" };
const dataExibida = (d: string | null) =>
  d ? new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" }) : "não informada";
const hoje = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Cuiaba",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export default function SuprimentosConstrutora() {
  const [ids, setIds] = useState([1, 2]),
    [resultado, setResultado] = useState<Resultado | null>(null),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const versao = useRef(0);
  const ambiente = useAmbiente();
  if (ambiente && !temPermissao(ambiente, "construtora.orcar"))
    return (
      <section className="grupo-cartao">
        <h1>Compras planejadas</h1>
        <p>Seu perfil precisa da permissão de orçamento da construtora para comparar cotações privadas.</p>
        <Link to="/plataforma/construtora">Voltar às obras</Link>
      </section>
    );
  function invalidar() {
    versao.current++;
    setResultado(null);
    setErro("");
  }
  async function comparar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget),
      texto = (n: string) => String(f.get(n) ?? "").trim();
    const num = (n: string) => Number(texto(n));
    const valor = (n: string) => (texto(n) === "" ? null : Math.round(num(n) * 100));
    const demanda: Entrada["demanda"] = {
      referenciaTecnica: texto("referencia"),
      marca: texto("marca"),
      modelo: texto("modelo"),
      unidade: texto("unidade") as Entrada["demanda"]["unidade"],
      quantidade: num("quantidade"),
      destinoCep: texto("cep").replace(/-/g, ""),
      necessariaEm: texto("necessidade"),
      condicaoPagamento: texto("pagamento") as Entrada["demanda"]["condicaoPagamento"],
    };
    const cotacoes: Entrada["cotacoes"] = ids.map((id) => {
      const n = (k: string) => `q${id}-${k}`;
      return {
        id: `cotacao-${id}`,
        fornecedor: texto(n("fornecedor")),
        cidadeOrigem: texto(n("cidade")),
        referenciaTecnica: demanda.referenciaTecnica,
        marca: demanda.marca,
        modelo: demanda.modelo,
        unidade: demanda.unidade,
        conteudoEmbalagem: num(n("conteudo")),
        minimoEmbalagens: num(n("minimo")),
        precoEmbalagemCentavos: valor(n("preco")) ?? 0,
        freteCentavos: valor(n("frete")),
        descargaCentavos: valor(n("descarga")),
        adicionaisCentavos: valor(n("adicionais")),
        descontoCentavos: valor(n("desconto")) ?? 0,
        custosConfirmados: f.has(n("custos")),
        estoqueEmbalagens: texto(n("estoque")) === "" ? null : num(n("estoque")),
        entregaEm: texto(n("entrega")) || null,
        prazoConfirmado: f.has(n("prazo")),
        cotadaEm: texto(n("cotada")),
        validaAte: texto(n("validade")),
        destinoCep: demanda.destinoCep,
        condicaoPagamento: demanda.condicaoPagamento,
        evidencia: texto(n("evidencia")),
        natureza: "cotacao_fornecedor",
      };
    });
    const atual = ++versao.current;
    setOcupado(true);
    setErro("");
    setResultado(null);
    try {
      const r = await api.construtora.compras.comparar.mutate({ demanda, cotacoes });
      if (atual === versao.current) setResultado(r);
    } catch (x) {
      if (atual === versao.current) setErro(mensagemErro(x));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="grupo-pagina sup-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Construtora · Compras planejadas</span>
          <h1>Quanto custa chegar à obra?</h1>
          <p>Compare o mesmo material pelo custo entregue, quantidade necessária e prazo da etapa.</p>
        </div>
      </header>
      <Link to="/plataforma/construtora">Voltar às obras</Link>
      <p className="grupo-aviso">
        Cotações informadas pela equipe. Fornecedores e lojas não estão conectados por esta tela. Nenhum pedido é
        enviado e os dados da simulação não são gravados.
      </p>
      <form onSubmit={comparar} onChange={invalidar} aria-label="Comparar materiais entregues">
        <section className="grupo-cartao">
          <h2>1. Material e necessidade</h2>
          <p>
            Use a mesma especificação, marca, modelo, destino e pagamento em todas as cotações. Substitutos precisam de
            outro estudo e aprovação técnica.
          </p>
          <div className="sup-campos">
            <label>
              Referência técnica ou código do fabricante
              <input name="referencia" required maxLength={160} />
            </label>
            <label>
              Marca
              <input name="marca" required maxLength={160} />
            </label>
            <label>
              Modelo / linha
              <input name="modelo" required maxLength={160} />
            </label>
            <label>
              Unidade base
              <select name="unidade">
                <option value="m2">m²</option>
                <option value="un">Unidade</option>
                <option value="kg">kg</option>
                <option value="m">Metro</option>
                <option value="m3">m³</option>
                <option value="l">Litro</option>
              </select>
            </label>
            <label>
              Quantidade necessária
              <input name="quantidade" type="number" min="0.001" max="1000000" step="0.001" required />
            </label>
            <label>
              CEP de entrega
              <input name="cep" inputMode="numeric" pattern="[0-9]{5}-?[0-9]{3}" placeholder="00000-000" required />
            </label>
            <label>
              Necessário na obra em
              <input name="necessidade" type="date" min={hoje()} required />
            </label>
            <label>
              Pagamento comparável
              <select name="pagamento">
                <option value="avista">À vista</option>
                <option value="30_dias">30 dias</option>
              </select>
            </label>
          </div>
        </section>
        <section className="grupo-cartao">
          <h2>2. Cotações para esse material e destino</h2>
          <p>
            Preencha os valores para o lote inteiro. Campo vazio significa desconhecido; informe zero somente quando
            confirmado. “Adicionais” cobre seguro, tributos e demais custos que ainda não estejam no preço.
          </p>
          <div className="sup-cotacoes">
            {ids.map((id, i) => (
              <fieldset key={id}>
                <legend>Cotação {i + 1}</legend>
                <div className="sup-campos">
                  <label>
                    Fornecedor
                    <input name={`q${id}-fornecedor`} required maxLength={160} />
                  </label>
                  <label>
                    Cidade de origem
                    <input name={`q${id}-cidade`} required maxLength={160} />
                  </label>
                  <label>
                    Referência da cotação
                    <input
                      name={`q${id}-evidencia`}
                      required
                      maxLength={160}
                      placeholder="Número ou documento do orçamento"
                    />
                  </label>
                  <label>
                    Quantidade base por embalagem
                    <input name={`q${id}-conteudo`} type="number" min="0.001" max="1000000" step="0.001" required />
                  </label>
                  <label>
                    Mínimo de embalagens
                    <input
                      name={`q${id}-minimo`}
                      type="number"
                      min="1"
                      max="1000000"
                      step="1"
                      defaultValue="1"
                      required
                    />
                  </label>
                  {(
                    [
                      ["preco", "Preço por embalagem (R$)", true],
                      ["frete", "Frete do lote (R$)", false],
                      ["descarga", "Descarga do lote (R$)", false],
                      ["adicionais", "Adicionais do lote (R$)", false],
                      ["desconto", "Desconto confirmado do lote (R$)", false],
                    ] as const
                  ).map(([k, rotulo, obrigatorio]) => (
                    <label key={k}>
                      {rotulo}
                      <input
                        name={`q${id}-${k}`}
                        type="number"
                        min={k === "preco" ? "0.01" : "0"}
                        max="1000000000"
                        step="0.01"
                        required={obrigatorio}
                      />
                    </label>
                  ))}
                  <label>
                    Estoque em embalagens
                    <input name={`q${id}-estoque`} type="number" min="0" max="1000000000" step="1" />
                  </label>
                  <label>
                    Cotada em
                    <input name={`q${id}-cotada`} type="date" max={hoje()} required />
                  </label>
                  <label>
                    Válida até
                    <input name={`q${id}-validade`} type="date" required />
                  </label>
                  <label>
                    Entrega acordada para o lote
                    <input name={`q${id}-entrega`} type="date" />
                  </label>
                  <label className="sup-confirmacao">
                    <input name={`q${id}-custos`} type="checkbox" />
                    Conferi produto, CEP, pagamento e todos os custos desta cotação, sem repetir tributos já incluídos.
                  </label>
                  <label className="sup-confirmacao">
                    <input name={`q${id}-prazo`} type="checkbox" />O fornecedor confirmou esta data para o lote e
                    destino informados.
                  </label>
                </div>
                {ids.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      invalidar();
                      setIds((a) => a.filter((x) => x !== id));
                    }}
                  >
                    Remover cotação {i + 1}
                  </button>
                )}
              </fieldset>
            ))}
          </div>
          <div className="sup-acoes">
            <button
              type="button"
              disabled={ids.length >= 10 || ocupado}
              onClick={() => {
                invalidar();
                setIds((a) => [...a, Math.max(...a) + 1]);
              }}
            >
              Adicionar cotação
            </button>
            <button type="submit" disabled={ocupado}>
              {ocupado ? "Comparando…" : "Comparar custo entregue"}
            </button>
          </div>
        </section>
      </form>
      {erro && (
        <p className="grupo-erro" role="alert">
          {erro}
        </p>
      )}
      {resultado && (
        <section className="grupo-cartao" aria-label="Resultado das cotações" aria-live="polite">
          <h2>3. Alternativas para revisão</h2>
          <p>
            {resultado.demanda.quantidade} {unidades[resultado.demanda.unidade]} de {resultado.demanda.marca} ·{" "}
            {resultado.demanda.modelo}. Necessário até {dataExibida(resultado.demanda.necessariaEm)}.
          </p>
          <p>
            Cotações informadas pela equipe, sem reserva de estoque. Valores para o lote inteiro; confira validade,
            custos e disponibilidade antes de comprar.
          </p>
          <h3>Cotações elegíveis por custo entregue</h3>
          {resultado.elegiveis.length ? (
            <ol>
              {resultado.elegiveis.map((r) => (
                <li key={r.id}>
                  <strong>
                    {r.fornecedor} · {reais(r.totalEntregueCentavos)}
                  </strong>
                  <p>
                    {r.embalagens} embalagem(ns) · {r.quantidadeComprada} {unidades[resultado.demanda.unidade]}{" "}
                    comprados · excedente {r.excedente} · entrega {dataExibida(r.entregaEm)} · {r.evidencia}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p>Nenhuma cotação tem todas as condições necessárias para o ranking.</p>
          )}
          <h3>Pendências e alternativas excluídas</h3>
          {resultado.pendentes.length ? (
            resultado.pendentes.map((r) => (
              <article key={r.id}>
                <h4>{r.fornecedor}</h4>
                <ul>
                  {r.motivos.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </article>
            ))
          ) : (
            <p>Nenhuma pendência nas cotações informadas.</p>
          )}
        </section>
      )}
      <CadernoCotacoes />
      <MarketplacesSuprimentos />
      <InteligenciaCompras />
      <ReferenciasSuprimentos />
      <section className="grupo-cartao">
        <h2>Conexões de preços e sinais territoriais</h2>
        <p>
          O plano inclui catálogos autorizados de lojas de TGA/Cuiabá, fabricantes, referências oficiais e logística por
          destino. Menor Preço Nota MT exige acesso cadastrado; SINAPI e compras públicas são referências, sem garantia
          de oferta ou entrega.
        </p>
        <Link to="/plataforma/integracoes">Conferir integrações existentes</Link>
        <p className="grupo-ajuda">
          Os agentes CATMAT, compras públicas e catálogo Hiperliga usam a rotina diária da instalação quando habilitados
          na Central. Lojas, estoque automático e logística dependem de conexão autorizada. Preços e prazos
          desconhecidos permanecem desconhecidos.
        </p>
      </section>
    </div>
  );
}

function ReferenciasSuprimentos() {
  const r = useCarregar(() => api.construtora.compras.fontes.query(), []);
  return (
    <section className="grupo-cartao" aria-label="Referências coletadas automaticamente">
      <h2>Referências coletadas automaticamente</h2>
      <p>
        Catálogo e contratos públicos ajudam a pesquisar materiais. Não são ofertas de loja, estoque ou entrega
        garantida na obra.
      </p>
      <MateriaisMonitorados />
      {r.erro ? (
        <p role="alert">
          Não foi possível consultar as referências.{" "}
          <button type="button" onClick={r.recarregar}>
            Tentar novamente
          </button>
        </p>
      ) : r.carregando ? (
        <p>Consultando últimas coletas…</p>
      ) : !r.dados?.length ? (
        <p>Ainda sem coleta de suprimentos registrada. Confira os agentes na Central de Integrações.</p>
      ) : (
        r.dados.map((f) => (
          <article key={f.fonte}>
            <h3>
              {
                {
                  suprimentos_catalogo: "Catálogo técnico CATMAT",
                  suprimentos_precos: "Preços contratados em compras públicas",
                  suprimentos_hiperliga: "Preços anunciados · Hiperliga",
                  suprimentos_telhanorte: "Preços anunciados · Telhanorte (sem frete)",
                  suprimentos_mercadolivre: "Preços e frete estimado · Mercado Livre",
                }[f.fonte]
              }
            </h3>
            <p>
              {f.totalColetado} registro(s) no retrato · coletado em{" "}
              {new Date(f.coletadoEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}
            </p>
            <p>{f.cobertura.descricao}</p>
            {f.cobertura.parcial && <p className="grupo-ajuda">Cobertura parcial. Não representa todo o mercado.</p>}
            {f.amostraLimitada && <p className="grupo-ajuda">Exibindo uma amostra de 30 registros.</p>}
            <div className="sup-referencias">
              <table>
                <caption>Referências públicas com origem; sem cotação de frete</caption>
                <thead>
                  <tr>
                    <th scope="col">Material / código da fonte</th>
                    <th scope="col">Referência</th>
                    <th scope="col">Fonte</th>
                  </tr>
                </thead>
                <tbody>
                  {f.registros.map((d) => (
                    <tr key={d.id}>
                      <th scope="row">
                        {d.codigo} · {d.descricao}
                      </th>
                      <td>
                        {d.valorOriginalReais === undefined ? (
                          "Catálogo técnico, sem preço"
                        ) : (
                          <>
                            {d.valorOriginalReais.toLocaleString("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                              maximumFractionDigits: 6,
                            })}{" "}
                            / {d.unidade}
                            <br />
                            {d.marca ?? "Conferir marca na fonte"}
                            {d.municipio ? ` · ${d.municipio}/${d.uf ?? "UF não informada"}` : ""}
                            {d.dataFato ? ` · ${dataExibida(d.dataFato)}` : ""}
                            {d.natureza === "preco_anunciado" && (
                              <>
                                <br />
                                SKU: {d.sku ?? "Não informado"} ·{" "}
                                {d.disponibilidade === "anunciada"
                                  ? "Disponibilidade anunciada; sem reserva"
                                  : "Indisponível na consulta"}
                                <br />
                                {d.freteEstimadoCentavos === undefined
                                  ? "Frete e prazo não confirmados"
                                  : `Frete estimado: ${reais(d.freteEstimadoCentavos)} para um artigo/embalagem · CEP ${d.cep}`}
                                {d.entregaEstimada &&
                                  ` · Entrega estimada: ${new Date(d.entregaEstimada).toLocaleDateString("pt-BR", { timeZone: "America/Cuiaba" })}`}
                                {d.variacaoCentavos !== undefined && (
                                  <>
                                    <br />
                                    Variação desde a coleta anterior do mesmo anúncio: {reais(d.variacaoCentavos)}
                                  </>
                                )}
                              </>
                            )}
                          </>
                        )}
                      </td>
                      <td>
                        <a href={d.url} target="_blank" rel="noreferrer">
                          Abrir origem oficial
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        ))
      )}
    </section>
  );
}

function MateriaisMonitorados() {
  const ambiente = useAmbiente();
  const consulta = useCarregar(() => api.construtora.compras.codigosMonitorados.query(), []);
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function salvar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const codigos = String(dados.get("codigos") ?? "")
      .split(/[,;\s]+/)
      .filter(Boolean)
      .map(Number);
    setOcupado(true);
    setMensagem("");
    try {
      await api.construtora.compras.monitorarMateriais.mutate({ codigos, confirmado: true });
      setMensagem("Materiais atualizados. A próxima coleta diária usará esta seleção.");
      consulta.recarregar();
    } catch {
      setMensagem(
        "Não foi possível salvar. Informe de 1 a 10 códigos distintos presentes no catálogo coletado e confirme a alteração.",
      );
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section aria-label="Materiais monitorados">
      <h3>Materiais monitorados diariamente</h3>
      {consulta.carregando ? (
        <p>Consultando seleção…</p>
      ) : consulta.erro ? (
        <p role="alert">Não foi possível consultar os materiais.</p>
      ) : (
        <p>CATMAT: {consulta.dados?.codigos.join(", ")}</p>
      )}
      {temPermissao(ambiente, "automacao.administrar") && consulta.dados && (
        <form onSubmit={salvar}>
          <label>
            Códigos CATMAT separados por vírgula (até 10)
            <input name="codigos" required defaultValue={consulta.dados.codigos.join(", ")} />
          </label>
          <label>
            <input type="checkbox" required /> Confirmo a mudança para as próximas coletas desta empresa.
          </label>
          <button type="submit" disabled={ocupado}>
            {ocupado ? "Salvando…" : "Salvar materiais monitorados"}
          </button>
        </form>
      )}
      {mensagem && <p role="status">{mensagem}</p>}
      <p className="grupo-ajuda">
        A seleção deve existir no catálogo técnico coletado. O histórico anterior conserva sua cobertura original.
        Habilite, desabilite e consulte falhas na Central de Integrações.
      </p>
    </section>
  );
}
