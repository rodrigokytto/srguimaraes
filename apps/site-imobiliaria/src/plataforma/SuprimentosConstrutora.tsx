import {
  ArrowLeft,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Package,
  Scale,
  Sparkles,
  Store,
} from "lucide-react";
import { type FormEvent, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import CadernoCotacoes from "./CadernoCotacoes";
import CatalogoMateriaisMt, { type ItemCatalogoMt } from "./CatalogoMateriaisMt";
import CompradorInteligenteOperacional, { type PropsCompradorInteligente } from "./CompradorInteligenteOperacional";
import InteligenciaCompras from "./InteligenciaCompras";
import KyttoIaImportarProjetoDetalhamento from "./KyttoIaImportarProjetoDetalhamento";
import MarketplacesSuprimentos from "./MarketplacesSuprimentos";
import "./comprador-inteligente.css";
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

interface AbaItem {
  id: "catalogo" | "comprador_ia" | "kytto_ia_projetos" | "comparador" | "caderno" | "marketplaces" | "inteligencia";
  titulo: string;
  // biome-ignore lint/suspicious/noExplicitAny: Componente de ícone dinâmico do Lucide
  icone: any;
  badge?: string;
}

const abas: AbaItem[] = [
  { id: "catalogo", titulo: "Catálogo & Base Fiscal MT", icone: Database, badge: "7.500" },
  { id: "comprador_ia", titulo: "Comprador Inteligente IA", icone: Bot },
  { id: "kytto_ia_projetos", titulo: "KyttoIA Importar Projetos & Cotação", icone: FileSpreadsheet, badge: "KyttoIA" },
  { id: "comparador", titulo: "Comparador de Cotações & Marcas", icone: Scale },
  { id: "caderno", titulo: "Caderno de cotações", icone: BookOpen },
  { id: "marketplaces", titulo: "Marketplaces Regionais MT", icone: Store },
  { id: "inteligencia", titulo: "Inteligência de Preços & Referências", icone: Sparkles },
];

export default function SuprimentosConstrutora() {
  const [params, setParams] = useSearchParams();
  const abaAtiva =
    abas.find(({ id }) => id === params.get("painel"))?.id ??
    (params.has("mercadolivre") ? "marketplaces" : "catalogo");
  function consultaDaAba(id: (typeof abas)[number]["id"]) {
    const proxima = new URLSearchParams(params);
    proxima.set("painel", id);
    return proxima;
  }
  const [itemImportado, setItemImportado] = useState<ItemCatalogoMt | null>(null);
  const [itemParaCotarIa, setItemParaCotarIa] = useState<PropsCompradorInteligente["itemPreSelecionado"]>(null);
  const [filtroKpi, setFiltroKpi] = useState<"todos" | "st" | "fethab" | "marcas">("todos");
  const statsApi = useCarregar(() => api.construtora.compras.estatisticasCatalogo.query(), []);
  const stats = statsApi.dados ?? {
    totalItens: 7500,
    totalMateriais: 4878,
    totalServicos: 2622,
    sujeitoIcmsSt: 1503,
    fethabMt: 46,
    politicaMarcas: { semMarca: 6233, marcasHomologadas: 1267, marcaObrigatoria: 0 },
    aliquotaIcmsPadraoMt: 17.0,
    aliquotaIssqnTangaraPadrao: 3.0,
  };
  const [politicaMarca, setPoliticaMarca] = useState<"sem_marca" | "marcas_homologadas" | "marca_obrigatoria">(
    "marcas_homologadas",
  );
  const [ids, setIds] = useState([1, 2]);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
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
    const f = new FormData(e.currentTarget);
    const texto = (n: string) => String(f.get(n) ?? "").trim();
    const num = (n: string) => Number(texto(n));
    const valor = (n: string) => (texto(n) === "" ? null : Math.round(num(n) * 100));

    const polMarca = (texto("politicaMarca") || "marcas_homologadas") as Entrada["demanda"]["politicaMarca"];
    const mHomologadas = texto("marcasHomologadas")
      ? texto("marcasHomologadas")
          .split(";")
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    const demanda: Entrada["demanda"] = {
      referenciaTecnica: texto("referencia"),
      marca: texto("marca") || "Sem restrição de marca",
      modelo: texto("modelo") || "Padrão ABNT",
      unidade: (texto("unidade") || "un") as Entrada["demanda"]["unidade"],
      quantidade: num("quantidade"),
      destinoCep: texto("cep").replace(/-/g, ""),
      necessariaEm: texto("necessidade"),
      condicaoPagamento: texto("pagamento") as Entrada["demanda"]["condicaoPagamento"],
      politicaMarca: polMarca,
      marcasHomologadas: mHomologadas,
      ncm: texto("ncm") || undefined,
    };

    const cotacoes: Entrada["cotacoes"] = ids.map((id) => {
      const n = (k: string) => `q${id}-${k}`;
      const marcaCotada = texto(n("marca")) || demanda.marca || "Sem restrição";
      const modeloCotado = demanda.modelo || "Padrão ABNT";
      return {
        id: `cotacao-${id}`,
        fornecedor: texto(n("fornecedor")),
        cidadeOrigem: texto(n("cidade")),
        referenciaTecnica: demanda.referenciaTecnica,
        marca: marcaCotada,
        modelo: modeloCotado,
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
    <div className="ci-container sup-pagina">
      {/* Topo Institucional Executivo (Padrão do Anexo) */}
      <div className="ci-topo">
        <div className="ci-titulo-bloco">
          <span className="grupo-eyebrow">CONSTRUTORA · SUPRIMENTOS & ENGENHARIA MT</span>
          <h1>
            <Package size={26} style={{ color: "#16a34a" }} />
            Gestão Integrada de Suprimentos & Compras MT
          </h1>
          <p>
            Catálogo oficial SINAPI/SEFAZ-MT com mais de 7.500 insumos, matriz tributária completa (NCM, CEST, ICMS-ST
            17%, FETHAB-MT, DIFAL 10%), comparador de cotações com marcas homologadas e comprador autônomo com IA.
          </p>
        </div>
        <div className="ci-status-badge">
          <Sparkles size={16} />
          <span>Catálogo & Matriz Fiscal 100% Ativa</span>
        </div>
      </div>

      {/* Sub-topo com Link de Retorno e Território */}
      <div className="sup-sub-topo">
        <Link to="/plataforma/construtora" className="sup-link-voltar">
          <ArrowLeft size={14} /> Voltar às obras
        </Link>
        <div className="sup-badge-local">
          <Building2 size={13} />
          <span>Mato Grosso · Tangará da Serra & Polo Regional</span>
        </div>
      </div>

      {/* KPIs Principais no Padrão Executivo do Anexo (4 Cards Persistentes) */}
      <div className="ci-metricas-grid">
        <button
          type="button"
          className={`ci-metrica-card ${filtroKpi === "todos" && abaAtiva === "catalogo" ? "borda-ativa" : ""}`}
          onClick={() => {
            setFiltroKpi("todos");
            setParams(consultaDaAba("catalogo"));
          }}
          style={{ textAlign: "left", cursor: "pointer", borderLeftColor: "#10b981" }}
        >
          <span className="ci-metrica-label">Base Cadastrada MT</span>
          <span className="ci-metrica-valor">{stats.totalItens.toLocaleString("pt-BR")} itens</span>
          <span className="ci-metrica-sub" style={{ color: "#10b981" }}>
            <CheckCircle2 size={14} style={{ display: "inline", marginRight: 4 }} />
            {stats.totalMateriais.toLocaleString("pt-BR")} materiais · {stats.totalServicos.toLocaleString("pt-BR")}{" "}
            serviços
          </span>
        </button>

        <button
          type="button"
          className={`ci-metrica-card ${filtroKpi === "st" && abaAtiva === "catalogo" ? "borda-ativa" : ""}`}
          onClick={() => {
            setFiltroKpi("st");
            setParams(consultaDaAba("catalogo"));
          }}
          style={{ textAlign: "left", cursor: "pointer", borderLeftColor: "#3b82f6" }}
        >
          <span className="ci-metrica-label">ICMS-ST (Substituição Tributária)</span>
          <span className="ci-metrica-valor">{stats.sujeitoIcmsSt.toLocaleString("pt-BR")} itens</span>
          <span className="ci-metrica-sub" style={{ color: "#3b82f6" }}>
            <FileSpreadsheet size={14} style={{ display: "inline", marginRight: 4 }} />
            CEST mapeado · Convênio ICMS 142/18
          </span>
        </button>

        <button
          type="button"
          className={`ci-metrica-card ${filtroKpi === "fethab" && abaAtiva === "catalogo" ? "borda-ativa" : ""}`}
          onClick={() => {
            setFiltroKpi("fethab");
            setParams(consultaDaAba("catalogo"));
          }}
          style={{ textAlign: "left", cursor: "pointer", borderLeftColor: "#8b5cf6" }}
        >
          <span className="ci-metrica-label">FETHAB Mato Grosso</span>
          <span className="ci-metrica-valor">{stats.fethabMt.toLocaleString("pt-BR")} itens</span>
          <span className="ci-metrica-sub" style={{ color: "#8b5cf6" }}>
            <Scale size={14} style={{ display: "inline", marginRight: 4 }} />
            Madeiras, areia, brita e agregados MT
          </span>
        </button>

        <button
          type="button"
          className={`ci-metrica-card ${filtroKpi === "marcas" && abaAtiva === "catalogo" ? "borda-ativa" : ""}`}
          onClick={() => {
            setFiltroKpi("marcas");
            setParams(consultaDaAba("catalogo"));
          }}
          style={{ textAlign: "left", cursor: "pointer", borderLeftColor: "#f59e0b" }}
        >
          <span className="ci-metrica-label">Políticas de Marcas</span>
          <span className="ci-metrica-valor">
            {stats.politicaMarcas.marcasHomologadas.toLocaleString("pt-BR")} Homologadas
          </span>
          <span className="ci-metrica-sub" style={{ color: "#f59e0b" }}>
            <Sparkles size={14} style={{ display: "inline", marginRight: 4 }} />
            {stats.politicaMarcas.semMarca.toLocaleString("pt-BR")} Livres ABNT · 100% Auditadas
          </span>
        </button>
      </div>

      {/* Abas no Formato Pílulas Executivas com Ícones (Padrão do Anexo) */}
      <nav className="ci-abas ci-abas-operacionais" aria-label="Seções de suprimentos">
        {abas.map(({ id, titulo, icone: Icone, badge }) => {
          const ativa = abaAtiva === id;
          return (
            <Link
              key={id}
              to={{ search: consultaDaAba(id).toString() }}
              aria-current={ativa ? "page" : undefined}
              className={`ci-aba-btn ${ativa ? "ativa" : ""}`}
              style={{ textDecoration: "none" }}
            >
              <Icone size={15} />
              <span>{titulo}</span>
              {badge && <span className={`ci-aba-contagem ${ativa ? "ativa" : ""}`}>{badge}</span>}
            </Link>
          );
        })}
      </nav>
      {/* ABA 1: Catálogo de Materiais e Serviços MT (7.500 itens) */}
      {abaAtiva === "catalogo" && (
        <div className="sup-card-bloco">
          <CatalogoMateriaisMt
            ocultarCabecalhoKpis={true}
            filtroKpiExterno={filtroKpi}
            aoMudarFiltroKpi={setFiltroKpi}
            aoSelecionarItem={(it) => {
              setItemImportado(it);
              setPoliticaMarca(it.politicaMarca);
              invalidar();
              setParams(consultaDaAba("comparador"));
            }}
            aoCotarComIa={(it) => {
              setItemParaCotarIa({
                termo: `${it.descricao} (${it.marcaSugerida})`,
                unidade: it.unidade,
                precoCentavos: it.precoReferenciaCentavos,
                codigoSinapi: it.codigo,
                categoria: it.categoria,
              });
              setParams(consultaDaAba("comprador_ia"));
            }}
          />
        </div>
      )}

      {abaAtiva === "comprador_ia" && (
        <div className="sup-card-bloco" style={{ padding: "12px 16px" }}>
          <CompradorInteligenteOperacional itemPreSelecionado={itemParaCotarIa} />
        </div>
      )}

      {/* ABA 2: Comparador de Cotações com Política de Marcas */}
      {abaAtiva === "comparador" && (
        <div className="sup-card-bloco">
          <h2>Quanto custa chegar à obra?</h2>
          <p className="grupo-aviso">
            Cotações informadas pela equipe. Fornecedores e lojas não estão conectados por esta tela. Nenhum pedido é
            enviado e os dados da simulação não são gravados.
          </p>

          {itemImportado && (
            <div className="sup-aviso-importado">
              <div>
                <strong>Material importado do catálogo oficial:</strong> {itemImportado.descricao} (Código:{" "}
                {itemImportado.codigo})
                <br />
                <small style={{ color: "#166534" }}>
                  NCM: {itemImportado.ncm} · Unidade: {itemImportado.unidade} · ICMS MT: {itemImportado.aliquotaIcmsMt}%
                  · Preço Ref. SINAPI: {reais(itemImportado.precoReferenciaCentavos)} · Política de Marca:{" "}
                  {itemImportado.politicaMarca === "sem_marca"
                    ? "🟢 Sem marca específica (Livre cotação ABNT)"
                    : itemImportado.politicaMarca === "marcas_homologadas"
                      ? `🔵 Marcas Homologadas (${itemImportado.marcasHomologadas.join(", ")})`
                      : `🟡 Marca Obrigatória (${itemImportado.marcaSugerida})`}
                </small>
              </div>
              <button
                type="button"
                style={{
                  padding: "6px 12px",
                  fontSize: "12px",
                  background: "white",
                  border: "1px solid #86efac",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontWeight: "600",
                }}
                onClick={() => setItemImportado(null)}
              >
                Limpar seleção
              </button>
            </div>
          )}

          <form onSubmit={comparar} onChange={invalidar} aria-label="Comparar materiais entregues">
            <section className="grupo-cartao">
              <h2>1. Material, Política de Marcas e Necessidade</h2>
              <p>
                Configure a política de aquisição: sem marca específica para menor preço, marcas homologadas para
                garantir qualidade aprovada pela construtora, ou marca obrigatória quando exigido em memorial
                descritivo.
              </p>
              <div className="sup-campos">
                <label>
                  Referência técnica ou código do fabricante
                  <input
                    name="referencia"
                    required
                    maxLength={160}
                    key={itemImportado ? `ref-${itemImportado.id}` : "ref"}
                    defaultValue={itemImportado ? `${itemImportado.codigo} · ${itemImportado.descricao}` : ""}
                  />
                </label>

                <label>
                  Política de Marcas
                  <select
                    name="politicaMarca"
                    key={itemImportado ? `pol-${itemImportado.id}` : "pol"}
                    defaultValue={itemImportado ? itemImportado.politicaMarca : politicaMarca}
                    onChange={(e) =>
                      setPoliticaMarca(e.target.value as "sem_marca" | "marcas_homologadas" | "marca_obrigatoria")
                    }
                  >
                    <option value="sem_marca">
                      🟢 Sem marca específica (Menor preço · Aceita qualquer similar ABNT)
                    </option>
                    <option value="marcas_homologadas">🔵 Apenas marcas homologadas pela construtora</option>
                    <option value="marca_obrigatoria">🟡 Marca obrigatória específica</option>
                  </select>
                </label>

                <label>
                  Marcas Homologadas (separadas por ponto e vírgula)
                  <input
                    name="marcasHomologadas"
                    placeholder="Ex: Gerdau; ArcelorMittal; CSN"
                    key={itemImportado ? `mhom-${itemImportado.id}` : "mhom"}
                    defaultValue={itemImportado?.marcasHomologadas.join("; ") ?? ""}
                  />
                </label>

                <label>
                  Marca sugerida ou obrigatória
                  <input
                    name="marca"
                    maxLength={160}
                    placeholder="Ex: Votoran, Tigre, Gerdau"
                    key={itemImportado ? `m-${itemImportado.id}` : "m"}
                    defaultValue={itemImportado ? itemImportado.marcaSugerida : ""}
                  />
                </label>

                <label>
                  NCM (Nomenclatura Comum do Mercosul)
                  <input
                    name="ncm"
                    placeholder="0000.00.00"
                    key={itemImportado ? `ncm-${itemImportado.id}` : "ncm"}
                    defaultValue={itemImportado?.ncm ?? ""}
                  />
                </label>

                <label>
                  Modelo / linha ou especificação
                  <input
                    name="modelo"
                    maxLength={160}
                    key={itemImportado ? `mod-${itemImportado.id}` : "mod"}
                    defaultValue={itemImportado ? itemImportado.especificacaoTecnica : ""}
                  />
                </label>

                <label>
                  Unidade base
                  <select
                    name="unidade"
                    key={itemImportado ? `un-${itemImportado.id}` : "un"}
                    defaultValue={
                      itemImportado
                        ? itemImportado.unidade.toLowerCase() === "m2"
                          ? "m2"
                          : itemImportado.unidade.toLowerCase() === "m3"
                            ? "m3"
                            : itemImportado.unidade.toLowerCase() === "kg"
                              ? "kg"
                              : itemImportado.unidade.toLowerCase() === "l"
                                ? "l"
                                : itemImportado.unidade.toLowerCase() === "m"
                                  ? "m"
                                  : "un"
                        : "un"
                    }
                  >
                    <option value="un">Unidade</option>
                    <option value="kg">kg</option>
                    <option value="m">Metro</option>
                    <option value="m2">m²</option>
                    <option value="m3">m³</option>
                    <option value="l">Litro</option>
                  </select>
                </label>

                <label>
                  Quantidade necessária
                  <input name="quantidade" type="number" min="0.001" max="1000000" step="0.001" required />
                </label>

                <label>
                  CEP de entrega (Obra)
                  <input
                    name="cep"
                    inputMode="numeric"
                    pattern="[0-9]{5}-?[0-9]{3}"
                    placeholder="78300-000 (Tangará da Serra)"
                    defaultValue="78300-000"
                    required
                  />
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
                Informe a marca e os valores de cada fornecedor. O comparador valida se a marca cotada está autorizada
                pela política definida (sem marca, homologadas ou obrigatória).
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
                        Marca cotada por este fornecedor
                        <input
                          name={`q${id}-marca`}
                          placeholder="Informe a marca cotada"
                          defaultValue={itemImportado?.marcaSugerida ?? ""}
                        />
                      </label>
                      <label>
                        Cidade de origem
                        <input
                          name={`q${id}-cidade`}
                          required
                          maxLength={160}
                          defaultValue={i === 0 ? "Tangará da Serra" : "Cuiabá"}
                        />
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
                        <input name={`q${id}-cotada`} type="date" max={hoje()} defaultValue={hoje()} required />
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
                        Conferi produto, CEP, pagamento e todos os custos desta cotação, sem repetir tributos já
                        incluídos.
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
        </div>
      )}

      {/* ABA 3: Caderno de Cotações */}
      {abaAtiva === "caderno" && (
        <div className="sup-card-bloco">
          <CadernoCotacoes />
        </div>
      )}

      {/* ABA 4: Marketplaces Regionais */}
      {abaAtiva === "marketplaces" && (
        <div className="sup-card-bloco">
          <MarketplacesSuprimentos />
        </div>
      )}

      {/* ABA 5: Inteligência de Compras e Referências */}
      {abaAtiva === "inteligencia" && (
        <div className="sup-card-bloco">
          <InteligenciaCompras />
          <div style={{ marginTop: 24 }}>
            <ReferenciasSuprimentos />
          </div>
        </div>
      )}

      {/* ABA 6: KyttoIA Importação de Projetos, Detalhamento e Cotações */}
      {abaAtiva === "kytto_ia_projetos" && (
        <div
          className="sup-card-bloco"
          style={{ padding: 0, background: "transparent", border: "none", boxShadow: "none" }}
        >
          <KyttoIaImportarProjetoDetalhamento />
        </div>
      )}

      <section className="grupo-cartao">
        <h2>Conexões de preços e sinais territoriais MT</h2>
        <p>
          O plano inclui catálogos autorizados de lojas de Tangará da Serra / Cuiabá, fabricantes regionais, referências
          oficiais SINAPI-MT e logística por destino. Menor Preço Nota MT exige acesso cadastrado; SINAPI e compras
          públicas são referências, sem garantia de oferta ou entrega.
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
                              </>
                            )}
                          </>
                        )}
                      </td>
                      <td>{f.fonte}</td>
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
