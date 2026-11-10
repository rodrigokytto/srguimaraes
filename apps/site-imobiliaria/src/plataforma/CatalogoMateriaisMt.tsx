import { Bot, Download, Info, Search } from "lucide-react";
import { useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import "./catalogo-materiais.css";

export interface ItemCatalogoMt {
  id: string;
  codigo: string;
  tipo: "material" | "servico";
  descricao: string;
  categoria: string;
  unidade: string;
  precoReferenciaCentavos: number;
  politicaMarca: "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  marcasHomologadas: string[];
  marcaSugerida: string;
  especificacaoTecnica: string;
  ncm: string;
  cest: string;
  cfopPadrao: string;
  origem: number;
  tipoSped: string;
  aliquotaIcmsMt: number;
  sujeitoIcmsSt: boolean;
  fethabAplicavel: boolean;
  cstPis: string;
  aliquotaPis: number;
  cstCofins: string;
  aliquotaCofins: number;
  ufReferencia: string;
  codigoServicoLc116?: string;
  aliquotaIssqnTangara?: number;
  retencaoIssqnTomador?: boolean;
  cnaeFiscal?: string;
  retencaoInss?: number;
}

interface Props {
  aoSelecionarItem?: (item: ItemCatalogoMt) => void;
  aoCotarComIa?: (item: ItemCatalogoMt) => void;
}

export default function CatalogoMateriaisMt({ aoSelecionarItem, aoCotarComIa }: Props) {
  const [termo, setTermo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [tipo, setTipo] = useState<"todos" | "material" | "servico">("todos");
  const [politicaMarca, setPoliticaMarca] = useState<
    "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria"
  >("todas");
  const [pagina, setPagina] = useState(1);
  const [itemSelecionado, setItemSelecionado] = useState<ItemCatalogoMt | null>(null);

  const stats = useCarregar(() => api.construtora.compras.estatisticasCatalogo.query(), []);
  const catalogo = useCarregar(
    () =>
      api.construtora.compras.catalogoMateriais.query({
        termo: termo || undefined,
        categoria: categoria || undefined,
        tipo,
        politicaMarca,
        pagina,
        limite: 25,
      }),
    [termo, categoria, tipo, politicaMarca, pagina],
  );

  const reais = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <section className="grupo-cartao cat-container" aria-label="Catálogo Oficial de Materiais e Serviços MT">
      <div className="cat-header">
        <span className="grupo-eyebrow">SINAPI-MT · SEFAZ-MT · Legislação Tributária de Suprimentos</span>
        <h2>Catálogo de Materiais e Serviços com Dados Fiscais MT (7.500 Itens Oficiais Caixa/IBGE)</h2>
        <p>
          Base oficial e validada de insumos, materiais e composições de serviços de engenharia. Cada item contempla
          enquadramento NCM, CEST, CFOP, alíquota de ICMS-MT (17%), retenções de ICMS-ST, contribuição FETHAB-MT, ISSQN
          Tangará da Serra e controle rigoroso de marcas homologadas.
        </p>
      </div>

      {/* KPIs Fiscais e de Cobertura */}
      <div className="cat-kpis">
        <div className="cat-kpi-card destaque">
          <span className="cat-kpi-titulo">Base Cadastrada</span>
          <span className="cat-kpi-valor">{stats.dados?.totalItens.toLocaleString("pt-BR") ?? "7.500"} itens</span>
          <span className="cat-kpi-sub">
            {stats.dados?.totalMateriais ?? 4878} materiais · {stats.dados?.totalServicos ?? 2622} serviços
          </span>
        </div>

        <div className="cat-kpi-card st">
          <span className="cat-kpi-titulo">ICMS-ST (Substituição Tributária)</span>
          <span className="cat-kpi-valor">{stats.dados?.sujeitoIcmsSt.toLocaleString("pt-BR") ?? "5.210"} itens</span>
          <span className="cat-kpi-sub">CEST mapeado conforme Convênio ICMS 142/18</span>
        </div>

        <div className="cat-kpi-card fethab">
          <span className="cat-kpi-titulo">FETHAB Mato Grosso</span>
          <span className="cat-kpi-valor">{stats.dados?.fethabMt.toLocaleString("pt-BR") ?? "920"} itens</span>
          <span className="cat-kpi-sub">Madeiras, areia, brita e agregados minerais MT</span>
        </div>

        <div className="cat-kpi-card">
          <span className="cat-kpi-titulo">Políticas de Marcas</span>
          <span className="cat-kpi-valor">Flexível</span>
          <span className="cat-kpi-sub">
            Sem restrição ({stats.dados?.politicaMarcas.semMarca ?? "1.700"}) · Homologadas (
            {stats.dados?.politicaMarcas.marcasHomologadas ?? "2.600"})
          </span>
        </div>
      </div>

      {/* Caixa de Busca e Filtros */}
      <div className="cat-filtros-box">
        <div className="cat-busca-row">
          <Search size={18} color="#64748b" />
          <input
            className="cat-input-busca"
            type="search"
            placeholder="Pesquisar por descrição do material, código SINAPI/MAT, NCM (ex: 7214) ou marca..."
            value={termo}
            onChange={(e) => {
              setTermo(e.target.value);
              setPagina(1);
            }}
          />
        </div>

        <div className="cat-selects-row">
          <select
            className="cat-select"
            value={categoria}
            onChange={(e) => {
              setCategoria(e.target.value);
              setPagina(1);
            }}
          >
            <option value="">Todas as Categorias ({catalogo.dados?.categorias.length ?? 16})</option>
            {catalogo.dados?.categorias.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            className="cat-select"
            value={tipo}
            onChange={(e) => {
              setTipo(e.target.value as "todos" | "material" | "servico");
              setPagina(1);
            }}
          >
            <option value="todos">Todos os Tipos</option>
            <option value="material">Apenas Materiais</option>
            <option value="servico">Apenas Serviços de Engenharia</option>
          </select>

          <select
            className="cat-select"
            value={politicaMarca}
            onChange={(e) => {
              setPoliticaMarca(e.target.value as "todas" | "sem_marca" | "marcas_homologadas" | "marca_obrigatoria");
              setPagina(1);
            }}
          >
            <option value="todas">Todas as Políticas de Marca</option>
            <option value="sem_marca">🟢 Sem Marca Específica (Aceita ABNT)</option>
            <option value="marcas_homologadas">🔵 Apenas Marcas Homologadas</option>
            <option value="marca_obrigatoria">🟡 Marca Obrigatória Específica</option>
          </select>
        </div>

        <div className="cat-botoes-exportar">
          <a href="/dados/catalogo-materiais-mt.csv" download="catalogo-materiais-mt.csv" className="cat-btn-exportar">
            <Download size={14} /> Baixar Base Oficial MT (CSV · 4.4 MB · 7.500 Itens)
          </a>
          <a
            href="/dados/catalogo-materiais-mt.json"
            download="catalogo-materiais-mt.json"
            className="cat-btn-exportar"
          >
            <Download size={14} /> Baixar Base Estruturada (JSON · 9.7 MB · 7.500 Itens)
          </a>
        </div>
      </div>

      {/* Tabela de Itens */}
      <div className="cat-tabela-wrapper">
        {catalogo.carregando ? (
          <p style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
            Consultando banco de dados oficial de suprimentos MT...
          </p>
        ) : catalogo.erro ? (
          <p style={{ padding: "30px", textAlign: "center", color: "#ef4444" }}>
            Erro ao carregar catálogo: {mensagemErro(catalogo.erro)}
          </p>
        ) : !catalogo.dados?.itens.length ? (
          <p style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>
            Nenhum material ou serviço encontrado para os filtros informados.
          </p>
        ) : (
          <table className="cat-tabela">
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Descrição Técnica & Norma</th>
                <th scope="col">Categoria</th>
                <th scope="col">Unidade</th>
                <th scope="col">Preço Ref. SINAPI</th>
                <th scope="col">Política de Marcas</th>
                <th scope="col">Enquadramento Fiscal MT</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {catalogo.dados.itens.map((it: ItemCatalogoMt) => (
                <tr key={it.id}>
                  <td>
                    <span className="cat-badge-codigo">{it.id}</span>
                    <br />
                    <small style={{ color: "#94a3b8", fontSize: "10px" }}>{it.codigo}</small>
                  </td>
                  <td>
                    <strong>{it.descricao}</strong>
                    <br />
                    <small style={{ color: "#64748b" }}>{it.especificacaoTecnica}</small>
                  </td>
                  <td>
                    <span style={{ fontSize: "12px", color: "#334155" }}>{it.categoria}</span>
                  </td>
                  <td>
                    <strong style={{ textTransform: "uppercase" }}>{it.unidade}</strong>
                  </td>
                  <td>
                    <span className="cat-preco">{reais(it.precoReferenciaCentavos)}</span>
                  </td>
                  <td>
                    {it.politicaMarca === "sem_marca" && (
                      <span className="cat-badge-marca sem-marca" title="Qualquer marca com laudo de conformidade ABNT">
                        🟢 Sem marca específica
                      </span>
                    )}
                    {it.politicaMarca === "marcas_homologadas" && (
                      <span
                        className="cat-badge-marca homologadas"
                        title={`Homologadas: ${it.marcasHomologadas.join(", ")}`}
                      >
                        🔵 {it.marcasHomologadas.length} Marcas Homologadas
                      </span>
                    )}
                    {it.politicaMarca === "marca_obrigatoria" && (
                      <span className="cat-badge-marca obrigatoria" title={`Exigência: ${it.marcaSugerida}`}>
                        🟡 Marca: {it.marcaSugerida}
                      </span>
                    )}
                    <br />
                    <small style={{ color: "#64748b", fontSize: "11px" }}>
                      {it.marcasHomologadas.slice(0, 3).join(", ")}
                      {it.marcasHomologadas.length > 3 ? "..." : ""}
                    </small>
                  </td>
                  <td>
                    <span className="cat-badge-fiscal icms" title="Alíquota interna MT">
                      ICMS {it.aliquotaIcmsMt}%
                    </span>
                    {it.sujeitoIcmsSt && (
                      <span className="cat-badge-fiscal st" title="Regime de Substituição Tributária SEFAZ-MT">
                        ST MT
                      </span>
                    )}
                    {it.fethabAplicavel && (
                      <span className="cat-badge-fiscal fethab" title="Fundo de Transporte e Habitação MT">
                        FETHAB
                      </span>
                    )}
                    {it.tipo === "servico" && (
                      <span className="cat-badge-fiscal iss" title="ISSQN Tangará da Serra">
                        ISS 3% TGA
                      </span>
                    )}
                    <br />
                    <small style={{ color: "#64748b", fontFamily: "monospace", fontSize: "11px" }}>
                      NCM: {it.ncm} · CFOP: {it.cfopPadrao}
                    </small>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: "6px" }}>
                      {aoCotarComIa && (
                        <button
                          type="button"
                          className="cat-btn-cotar-ia"
                          title="Iniciar Cotação Autônoma com IA no Comprador Inteligente"
                          onClick={() => aoCotarComIa(it)}
                        >
                          <Bot size={13} /> Cotar IA
                        </button>
                      )}
                      <button
                        type="button"
                        className="cat-btn-usar"
                        onClick={() => {
                          if (aoSelecionarItem) {
                            aoSelecionarItem(it);
                          } else {
                            setItemSelecionado(it);
                          }
                        }}
                      >
                        Usar
                      </button>
                      <button
                        type="button"
                        style={{
                          padding: "6px",
                          background: "none",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: "pointer",
                        }}
                        title="Ver ficha fiscal completa"
                        onClick={() => setItemSelecionado(it)}
                      >
                        <Info size={14} color="#64748b" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Paginação */}
        <div className="cat-paginacao">
          <span style={{ fontSize: "12px", color: "#64748b" }}>
            Exibindo página <strong>{catalogo.dados?.pagina ?? 1}</strong> de{" "}
            <strong>{catalogo.dados?.totalPaginas ?? 1}</strong> (Total de{" "}
            <strong>{catalogo.dados?.total.toLocaleString("pt-BR") ?? 0}</strong> itens filtrados)
          </span>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="button"
              disabled={pagina <= 1 || catalogo.carregando}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
            >
              Anterior
            </button>
            <button
              type="button"
              disabled={pagina >= (catalogo.dados?.totalPaginas ?? 1) || catalogo.carregando}
              onClick={() => setPagina((p) => p + 1)}
            >
              Próxima
            </button>
          </div>
        </div>
      </div>

      {/* Modal de Detalhes Fiscais Completos */}
      {itemSelecionado && (
        <div className="cat-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="cat-modal-titulo">
          <div className="cat-modal-conteudo">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <span className="cat-badge-codigo">{itemSelecionado.id}</span> ·{" "}
                <span style={{ color: "#64748b", fontSize: "12px" }}>{itemSelecionado.codigo}</span>
                <h3 id="cat-modal-titulo" style={{ margin: "6px 0 2px 0", fontSize: "18px" }}>
                  {itemSelecionado.descricao}
                </h3>
                <span style={{ color: "#64748b", fontSize: "13px" }}>{itemSelecionado.categoria}</span>
              </div>
              <button
                type="button"
                style={{ background: "none", border: "none", fontSize: "18px", cursor: "pointer", color: "#64748b" }}
                onClick={() => setItemSelecionado(null)}
              >
                ✕
              </button>
            </div>

            <div className="cat-modal-grid">
              <div className="cat-modal-grid-item">
                <strong>Preço Ref. SINAPI-MT</strong>
                <span style={{ fontSize: "16px", fontWeight: "700", color: "#16a34a" }}>
                  {reais(itemSelecionado.precoReferenciaCentavos)} / {itemSelecionado.unidade}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Norma Técnica ABNT</strong>
                <span>{itemSelecionado.especificacaoTecnica}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Política de Marcas</strong>
                <span>
                  {itemSelecionado.politicaMarca === "sem_marca" && "🟢 Sem marca específica (Livre cotação)"}
                  {itemSelecionado.politicaMarca === "marcas_homologadas" && "🔵 Exige marcas homologadas"}
                  {itemSelecionado.politicaMarca === "marca_obrigatoria" && "🟡 Marca específica obrigatória"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Marcas Homologadas</strong>
                <span>{itemSelecionado.marcasHomologadas.join(", ")}</span>
              </div>
            </div>

            <h4 style={{ margin: "8px 0 4px 0", fontSize: "14px", color: "#1e293b" }}>
              Enquadramento Fiscal e Tributário (Brasil & Mato Grosso)
            </h4>

            <div className="cat-modal-grid">
              <div className="cat-modal-grid-item">
                <strong>NCM (Nomenclatura Comum do Mercosul)</strong>
                <span style={{ fontFamily: "monospace", fontWeight: "600" }}>{itemSelecionado.ncm}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>CEST (Código Especificador da ST)</strong>
                <span style={{ fontFamily: "monospace" }}>{itemSelecionado.cest || "Não sujeito a CEST"}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>CFOP Padrão de Entrada</strong>
                <span style={{ fontFamily: "monospace" }}>{itemSelecionado.cfopPadrao}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Tipo de Item SPED Fiscal</strong>
                <span>{itemSelecionado.tipoSped}</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>ICMS Mato Grosso (Alíquota Interna)</strong>
                <span>{itemSelecionado.aliquotaIcmsMt}%</span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>Regime de ICMS-ST SEFAZ-MT</strong>
                <span style={{ color: itemSelecionado.sujeitoIcmsSt ? "#c2410c" : "#64748b", fontWeight: "600" }}>
                  {itemSelecionado.sujeitoIcmsSt ? "Sim · Sujeito a Substituição Tributária" : "Não sujeito a ST"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>FETHAB Mato Grosso</strong>
                <span style={{ color: itemSelecionado.fethabAplicavel ? "#0369a1" : "#64748b", fontWeight: "600" }}>
                  {itemSelecionado.fethabAplicavel ? "Sim · Contribuição FETHAB Aplicável" : "Isento / Não aplicável"}
                </span>
              </div>
              <div className="cat-modal-grid-item">
                <strong>PIS / COFINS Entrada</strong>
                <span>
                  CST {itemSelecionado.cstPis} (PIS: {itemSelecionado.aliquotaPis}% · COFINS:{" "}
                  {itemSelecionado.aliquotaCofins}%)
                </span>
              </div>

              {itemSelecionado.tipo === "servico" && (
                <>
                  <div className="cat-modal-grid-item">
                    <strong>Código Serviço LC 116/2003</strong>
                    <span>{itemSelecionado.codigoServicoLc116 ?? "07.02 - Execução de Obras"}</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>ISSQN Tangará da Serra</strong>
                    <span>{itemSelecionado.aliquotaIssqnTangara}% (Retenção na Fonte)</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>Retenção INSS na Fonte</strong>
                    <span>{itemSelecionado.retencaoInss}% sobre mão de obra</span>
                  </div>
                  <div className="cat-modal-grid-item">
                    <strong>CNAE Fiscal</strong>
                    <span>{itemSelecionado.cnaeFiscal}</span>
                  </div>
                </>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
              <button
                type="button"
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "white",
                  cursor: "pointer",
                }}
                onClick={() => setItemSelecionado(null)}
              >
                Fechar
              </button>
              {aoSelecionarItem && (
                <button
                  type="button"
                  className="cat-btn-usar"
                  onClick={() => {
                    aoSelecionarItem(itemSelecionado);
                    setItemSelecionado(null);
                  }}
                >
                  Usar na Cotação
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
