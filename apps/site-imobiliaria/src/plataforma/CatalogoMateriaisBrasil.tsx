import {
  AlertCircle,
  BadgeCheck,
  Bot,
  Building2,
  Calculator,
  Check,
  Download,
  Edit3,
  Factory,
  FileSpreadsheet,
  Layers,
  MapPin,
  PlusCircle,
  Search,
  ShieldCheck,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EstadoVazio } from "../componentes/EstadoVazio.tsx";
import { SkeletonTabela } from "../componentes/Skeleton.tsx";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import AbaCpusAnaliticas from "./componentes-materiais/AbaCpusAnaliticas.tsx";
import AbaCubBrasil from "./componentes-materiais/AbaCubBrasil.tsx";
import AbaFornecedoresNacionais from "./componentes-materiais/AbaFornecedoresNacionais.tsx";
import AbaSimuladorLogisticaDifal from "./componentes-materiais/AbaSimuladorLogisticaDifal.tsx";
import "./catalogo-materiais.css";

export interface ItemCatalogoBrasil {
  id: string;
  codigo: string;
  codigoCaixa: string;
  tipo: "material" | "servico";
  categoria: string;
  descricao: string;
  unidade: string;
  especificacaoTecnica: string;
  ncm: string;
  cest: string;
  cfopPadrao: string;
  origem: number;
  tipoSped: string;
  perdaTecnicaPadrao: number;
  precoReferenciaCentavos: number;
  precoNaoDesoneradoCentavos: number;
  mesReferencia: string;
  ufReferencia: string;
  politicaMarca: "sem_marca" | "marcas_homologadas" | "marca_obrigatoria";
  marcaSugerida: string;
  marcasHomologadas: string[];
  aliquotaIcmsPadrao: number;
  sujeitoIcmsSt: boolean;
  cstPis: string;
  aliquotaPis: number;
  cstCofins: string;
  aliquotaCofins: number;

  precoAjustadoUfCentavos?: number;
  aliquotaIcmsUf?: number;
  fatorRegionalUf?: number;
  regiaoUf?: string;
  difalEstimadoPct?: number;
}

export const FATORES_REGIONAL_UF: Record<
  string,
  { nome: string; fator: number; icms: number; regiao: "Sudeste" | "Sul" | "Centro-Oeste" | "Nordeste" | "Norte" }
> = {
  SP: { nome: "São Paulo", fator: 0.98, icms: 18, regiao: "Sudeste" },
  RJ: { nome: "Rio de Janeiro", fator: 1.03, icms: 20, regiao: "Sudeste" },
  MG: { nome: "Minas Gerais", fator: 0.99, icms: 18, regiao: "Sudeste" },
  ES: { nome: "Espírito Santo", fator: 1.01, icms: 17, regiao: "Sudeste" },
  PR: { nome: "Paraná", fator: 0.97, icms: 19.5, regiao: "Sul" },
  SC: { nome: "Santa Catarina", fator: 0.99, icms: 17, regiao: "Sul" },
  RS: { nome: "Rio Grande do Sul", fator: 1.02, icms: 17, regiao: "Sul" },
  DF: { nome: "Distrito Federal", fator: 1.04, icms: 20, regiao: "Centro-Oeste" },
  GO: { nome: "Goiás", fator: 1.02, icms: 19, regiao: "Centro-Oeste" },
  MT: { nome: "Mato Grosso", fator: 1.08, icms: 17, regiao: "Centro-Oeste" },
  MS: { nome: "Mato Grosso do Sul", fator: 1.05, icms: 17, regiao: "Centro-Oeste" },
  BA: { nome: "Bahia", fator: 1.01, icms: 20.5, regiao: "Nordeste" },
  PE: { nome: "Pernambuco", fator: 1.02, icms: 20.5, regiao: "Nordeste" },
  CE: { nome: "Ceará", fator: 1.03, icms: 20, regiao: "Nordeste" },
  RN: { nome: "Rio Grande do Norte", fator: 1.04, icms: 18, regiao: "Nordeste" },
  PB: { nome: "Paraíba", fator: 1.03, icms: 18, regiao: "Nordeste" },
  AL: { nome: "Alagoas", fator: 1.05, icms: 19, regiao: "Nordeste" },
  SE: { nome: "Sergipe", fator: 1.04, icms: 19, regiao: "Nordeste" },
  PI: { nome: "Piauí", fator: 1.06, icms: 21, regiao: "Nordeste" },
  MA: { nome: "Maranhão", fator: 1.07, icms: 22, regiao: "Nordeste" },
  PA: { nome: "Pará", fator: 1.12, icms: 19, regiao: "Norte" },
  AM: { nome: "Amazonas", fator: 1.15, icms: 20, regiao: "Norte" },
  RO: { nome: "Rondônia", fator: 1.09, icms: 19.5, regiao: "Norte" },
  TO: { nome: "Tocantins", fator: 1.06, icms: 20, regiao: "Norte" },
  AC: { nome: "Acre", fator: 1.18, icms: 19, regiao: "Norte" },
  AP: { nome: "Amapá", fator: 1.16, icms: 18, regiao: "Norte" },
  RR: { nome: "Roraima", fator: 1.2, icms: 20, regiao: "Norte" },
};

export const MACRO_FASES = [
  "Todas as 15 Fases",
  "01-SERVIÇOS PRELIMINARES",
  "02-MOVIMENTAÇÃO DE TERRA",
  "03-FUNDAÇÕES E CONTENÇÕES",
  "04-ESTRUTURA",
  "05-ALVENARIA E FECHAMENTOS",
  "06-COBERTURA E TELHADOS",
  "07-INSTALAÇÕES HIDROSSANITÁRIAS",
  "08-INSTALAÇÕES ELÉTRICAS",
  "09-IMPERMEABILIZAÇÃO",
  "10-REVESTIMENTOS E PISOS",
  "11-ESQUADRIAS E VIDROS",
  "12-PINTURA E TEXTURA",
  "13-LOUÇAS E METAIS",
  "14-ÁREA EXTERNA E PAISAGISMO",
  "15-SERVIÇOS COMPLEMENTARES",
];

interface Props {
  aoSelecionarItem?: (item: ItemCatalogoBrasil) => void;
  aoCotarComIa?: (item: ItemCatalogoBrasil) => void;
  aoAdicionarBom?: (item: ItemCatalogoBrasil, qtd: number) => void;
  ufInicial?: string;
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export default function CatalogoMateriaisBrasil({
  aoSelecionarItem,
  aoCotarComIa,
  aoAdicionarBom,
  ufInicial = "SP",
}: Props) {
  const [abaAtiva, setAbaAtiva] = useState<"catalogo" | "cub" | "cpus" | "fornecedores" | "difal">("catalogo");
  const [uf, setUf] = useState(ufInicial in FATORES_REGIONAL_UF ? ufInicial : "SP");
  const [termo, setTermo] = useState("");
  const [termoDebounce, setTermoDebounce] = useState("");
  const [fase, setFase] = useState("Todas as 15 Fases");
  const [tipo, setTipo] = useState<"todos" | "material" | "servico">("todos");
  const [apenasHomologados, setApenasHomologados] = useState(false);
  const [marcaSelecionada, setMarcaSelecionada] = useState("");
  const [pagina, setPagina] = useState(1);
  const [limite] = useState(25);
  const [itemDetalhe, setItemDetalhe] = useState<ItemCatalogoBrasil | null>(null);
  const [itemCotacaoModal, setItemCotacaoModal] = useState<ItemCatalogoBrasil | null>(null);
  const [calculadoraQtd, setCalculadoraQtd] = useState<number>(100);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [itemEditando, setItemEditando] = useState<ItemCatalogoBrasil | null>(null);
  const [sucessoSalvar, setSucessoSalvar] = useState(false);

  const abrirEdicao = (item: ItemCatalogoBrasil, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setItemDetalhe(item);
    setItemEditando({ ...item });
    setModoEdicao(true);
  };

  const salvarEdicaoItem = () => {
    if (!itemEditando) return;
    setBaseCompleta((prev) => prev.map((it) => (it.id === itemEditando.id ? { ...itemEditando } : it)));
    setItemDetalhe({ ...itemEditando });
    setModoEdicao(false);
    setSucessoSalvar(true);
    setTimeout(() => setSucessoSalvar(false), 3500);
    try {
      localStorage.setItem("guimaraes_mat_" + itemEditando.id, JSON.stringify(itemEditando));
    } catch {}
  };

  const excluirItem = (id: string) => {
    if (window.confirm("Deseja realmente excluir este insumo do catálogo de materiais?")) {
      setBaseCompleta((prev) => prev.filter((it) => it.id !== id));
      setItemDetalhe(null);
      setItemEditando(null);
      setModoEdicao(false);
    }
  };

  const [baseCompleta, setBaseCompleta] = useState<ItemCatalogoBrasil[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  // Debounce do termo
  useEffect(() => {
    const timer = setTimeout(() => {
      setTermoDebounce(termo);
      setPagina(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [termo]);

  // Carga inicial do acervo nacional (7.508 itens)
  useEffect(() => {
    let ativo = true;
    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        // Tenta API tRPC ou busca no arquivo estático copiado
        const res = await fetch("/dados/catalogo-materiais-brasil.json");
        if (!res.ok) throw new Error(`Falha ao ler catálogo nacional: HTTP ${res.status}`);
        const dados = (await res.json()) as ItemCatalogoBrasil[];
        if (ativo) {
          setBaseCompleta(dados);
        }
      } catch (_e) {
        if (ativo) {
          setErro("Não foi possível carregar a base completa do Catálogo Nacional.");
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }
    void carregar();
    return () => {
      ativo = false;
    };
  }, []);

  const infoUf = FATORES_REGIONAL_UF[uf] ?? { nome: "São Paulo", fator: 1.0, icms: 18, regiao: "Sudeste" };

  // Lista de marcas distintas da base de dados com quantidade de itens associados
  const marcasDisponiveis = useMemo(() => {
    const contagem: Record<string, number> = {};
    for (const it of baseCompleta) {
      for (const m of it.marcasHomologadas || []) {
        if (m && m.length > 1) {
          contagem[m] = (contagem[m] || 0) + 1;
        }
      }
    }
    return Object.entries(contagem)
      .map(([marca, count]) => ({ marca, count }))
      .sort((a, b) => b.count - a.count);
  }, [baseCompleta]);

  // Filtragem dinâmica no cliente com alta performance
  const itensFiltrados = useMemo(() => {
    const t = normalizar(termoDebounce);
    const mFiltro = marcaSelecionada ? normalizar(marcaSelecionada) : "";
    return baseCompleta
      .filter((item) => {
        if (fase !== "Todas as 15 Fases" && item.categoria !== fase) return false;
        if (tipo !== "todos" && item.tipo !== tipo) return false;
        if (apenasHomologados && item.politicaMarca === "sem_marca") return false;
        if (mFiltro) {
          const temMarca =
            (item.marcasHomologadas || []).some((m) => normalizar(m).includes(mFiltro)) ||
            normalizar(item.marcaSugerida || "").includes(mFiltro);
          if (!temMarca) return false;
        }
        if (!t) return true;
        const texto = normalizar(
          `${item.codigo} ${item.descricao} ${item.categoria} ${item.ncm} ${item.marcaSugerida} ${item.marcasHomologadas.join(" ")}`,
        );
        return texto.includes(t);
      })
      .map((item) => {
        const fator = infoUf.fator;
        const precoAjustado = Math.round(item.precoReferenciaCentavos * fator);
        const aliqIcmsOrigemSp = 7; // Alíquota interestadual padrão SP para outras UFs
        const difalPct = uf === "SP" ? 0 : Math.max(0, infoUf.icms - aliqIcmsOrigemSp);
        return {
          ...item,
          fatorRegionalUf: fator,
          aliquotaIcmsUf: infoUf.icms,
          regiaoUf: infoUf.regiao,
          precoAjustadoUfCentavos: precoAjustado,
          difalEstimadoPct: difalPct,
        };
      });
  }, [baseCompleta, termoDebounce, fase, tipo, apenasHomologados, marcaSelecionada, uf, infoUf]);

  const totalPaginas = Math.ceil(itensFiltrados.length / limite) || 1;
  const itensPaginados = useMemo(() => {
    const ini = (pagina - 1) * limite;
    return itensFiltrados.slice(ini, ini + limite);
  }, [itensFiltrados, pagina, limite]);

  const copiarDados = (item: ItemCatalogoBrasil) => {
    const texto = `${item.codigo} - ${item.descricao} | Preço ${uf}: ${reais(item.precoAjustadoUfCentavos || item.precoReferenciaCentavos)} / ${item.unidade} | Perda Técnica: ${item.perdaTecnicaPadrao}% | Marcas: ${item.marcasHomologadas.join(", ")}`;
    void navigator.clipboard.writeText(texto);
    setCopiadoId(item.id);
    setTimeout(() => setCopiadoId(null), 2000);
  };

  const exportarCsv = () => {
    const cabecalho =
      "Codigo;Descricao;Categoria;Unidade;PrecoBaseCentavos;PrecoAjustadoUf;PerdaTecnicaPct;NCM;MarcasHomologadas\n";
    const linhas = itensFiltrados
      .slice(0, 1000)
      .map(
        (i) =>
          `"${i.codigo}";"${i.descricao.replace(/"/g, '""')}";"${i.categoria}";"${i.unidade}";${i.precoReferenciaCentavos};${i.precoAjustadoUfCentavos || i.precoReferenciaCentavos};${i.perdaTecnicaPadrao};"${i.ncm}";"${i.marcasHomologadas.join(",")}"`,
      )
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `catalogo-brasil-${uf.toLowerCase()}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="cat-container" style={{ padding: "0 4px" }}>
      {/* Banner Principal com Indicadores Nacionais */}
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
          color: "white",
          borderRadius: 14,
          padding: "24px 28px",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 20,
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.1)",
        }}
      >
        <div style={{ maxWidth: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span
              style={{
                background: "rgba(34, 197, 94, 0.2)",
                color: "#4ade80",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <BadgeCheck size={14} /> 18.780+ Itens Oficiais · Nível Brasil
            </span>
            <span
              style={{
                background: "rgba(59, 130, 246, 0.2)",
                color: "#60a5fa",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              15 Macro-Fases
            </span>
            <span
              style={{
                background: "rgba(197, 160, 89, 0.2)",
                color: "#C5A059",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              288+ Marcas Homologadas
            </span>
            <span
              style={{
                background: "rgba(184, 88, 40, 0.2)",
                color: "#f97316",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              34 Locais de Cotação
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px 0", color: "#f8fafc" }}>
            Catálogo Nacional de Materiais & Insumos da Construção
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>
            Acervo unificado para orçamentação e suprimentos em todo o Brasil. Preços parametrizados com fator regional
            das 27 UFs, alíquotas estaduais de ICMS, cálculo de DIFAL interestadual e perdas técnicas da ABNT.
          </p>
        </div>

        {/* Seletor de UF */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.08)",
            padding: 16,
            borderRadius: 12,
            border: "1px solid rgba(255, 255, 255, 0.15)",
            minWidth: 260,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: "uppercase",
              color: "#94a3b8",
              marginBottom: 6,
              display: "flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <MapPin size={13} color="#38bdf8" /> Praça / UF de Referência da Obra
          </div>
          <select
            value={uf}
            onChange={(e) => {
              setUf(e.target.value);
              setPagina(1);
            }}
            style={{
              width: "100%",
              padding: "8px 12px",
              background: "#0f172a",
              color: "white",
              border: "1px solid #334155",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {Object.entries(FATORES_REGIONAL_UF).map(([sigla, d]) => (
              <option key={sigla} value={sigla}>
                {sigla} - {d.nome} ({d.regiao}) · Fator {(d.fator * 100).toFixed(0)}%
              </option>
            ))}
          </select>

          <div
            style={{
              marginTop: 10,
              display: "flex",
              justifyContent: "space-between",
              fontSize: 12,
              color: "#cbd5e1",
            }}
          >
            <span>
              Fator Regional: <strong>{(infoUf.fator * 100).toFixed(0)}%</strong>
            </span>
            <span>
              ICMS Interno: <strong>{infoUf.icms}%</strong>
            </span>
            <span>
              Região: <strong>{infoUf.regiao}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* Barra de Abas Especializadas Nível Brasil */}
      <div
        style={{
          display: "flex",
          gap: 8,
          marginTop: 16,
          borderBottom: "2px solid #e2e8f0",
          paddingBottom: 2,
          overflowX: "auto",
        }}
      >
        {[
          { id: "catalogo", label: "Catálogo SINAPI / Insumos Brasil", icon: FileSpreadsheet, badge: "18.780+ Itens" },
          {
            id: "cub",
            label: "Painel CUB Brasil (27 UFs) & Simulador m²",
            icon: Building2,
            badge: "CBIC / NBR 12.721",
          },
          { id: "cpus", label: "CPUs Analíticas de Engenharia", icon: Layers, badge: "40+ Composições" },
          {
            id: "fornecedores",
            label: "Indústrias & Fornecedores Brasil",
            icon: Factory,
            badge: "Grandes Fabricantes",
          },
          { id: "difal", label: "Simulador Frete & DIFAL Interestadual", icon: Truck, badge: "SEFAZ / Logística" },
        ].map((tab) => {
          const Icon = tab.icon;
          const ativa = abaAtiva === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAbaAtiva(tab.id as any)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 18px",
                border: "none",
                borderBottom: ativa ? "3px solid #f97316" : "3px solid transparent",
                background: ativa ? "white" : "transparent",
                color: ativa ? "#0F2036" : "#64748b",
                fontWeight: ativa ? 800 : 600,
                fontSize: 13,
                cursor: "pointer",
                borderRadius: "8px 8px 0 0",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={16} color={ativa ? "#f97316" : "#94a3b8"} />
              <span>{tab.label}</span>
              <span
                style={{
                  fontSize: 11,
                  padding: "2px 6px",
                  borderRadius: 4,
                  background: ativa ? "#ffedd5" : "#f1f5f9",
                  color: ativa ? "#c2410c" : "#64748b",
                  fontWeight: 700,
                }}
              >
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {abaAtiva === "cub" && <AbaCubBrasil />}
      {abaAtiva === "cpus" && <AbaCpusAnaliticas />}
      {abaAtiva === "fornecedores" && <AbaFornecedoresNacionais />}
      {abaAtiva === "difal" && <AbaSimuladorLogisticaDifal />}

      {abaAtiva === "catalogo" && (
        <>
          {/* Caixa de Filtros */}
          <div className="cat-filtros-box" style={{ marginTop: 14 }}>
            <div className="cat-busca-row">
              <div style={{ position: "relative", flex: 1 }}>
                <Search
                  size={18}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "var(--p-tinta-suave)",
                  }}
                />
                <input
                  type="text"
                  placeholder="Buscar por descrição, código SINAPI, NCM ou marca homologada..."
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px 10px 40px",
                    borderRadius: 8,
                    border: "1px solid var(--p-borda)",
                    fontSize: 14,
                  }}
                />
                {termo && (
                  <button
                    type="button"
                    onClick={() => setTermo("")}
                    style={{
                      position: "absolute",
                      right: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "#94a3b8",
                    }}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={exportarCsv}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 16px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#334155",
                  cursor: "pointer",
                }}
              >
                <Download size={15} /> Exportar CSV ({uf})
              </button>
            </div>

            {/* Linha de Filtro por Macro-Fases */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {MACRO_FASES.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => {
                    setFase(f);
                    setPagina(1);
                  }}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 6,
                    border: "1px solid",
                    borderColor: fase === f ? "#2563eb" : "#e2e8f0",
                    background: fase === f ? "#eff6ff" : "white",
                    color: fase === f ? "#1d4ed8" : "#475569",
                    fontSize: 11,
                    fontWeight: fase === f ? 700 : 500,
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>

            {/* Filtros Auxiliares */}
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 13, color: "#475569" }}>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span>Tipo:</span>
                <select
                  value={tipo}
                  onChange={(e) => {
                    setTipo(e.target.value as "todos" | "material" | "servico");
                    setPagina(1);
                  }}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                >
                  <option value="todos">Todos (Materiais + Serviços)</option>
                  <option value="material">Apenas Materiais / Insumos</option>
                  <option value="servico">Apenas Composições / Serviços</option>
                </select>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span>Marca:</span>
                <select
                  value={marcaSelecionada}
                  onChange={(e) => {
                    setMarcaSelecionada(e.target.value);
                    setPagina(1);
                  }}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    maxWidth: 220,
                  }}
                >
                  <option value="">Todas as Marcas ({marcasDisponiveis.length})</option>
                  {marcasDisponiveis.slice(0, 100).map((m) => (
                    <option key={m.marca} value={m.marca}>
                      {m.marca} ({m.count})
                    </option>
                  ))}
                </select>
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={apenasHomologados}
                  onChange={(e) => {
                    setApenasHomologados(e.target.checked);
                    setPagina(1);
                  }}
                />
                <span>Apenas itens com Marcas Homologadas</span>
              </label>

              <span style={{ marginLeft: "auto", fontSize: 12, color: "#64748b" }}>
                Exibindo <strong>{itensFiltrados.length}</strong> de {baseCompleta.length} itens cadastrados
              </span>
            </div>
          </div>
          {/* Tabela de Itens */}
          <div
            style={{ background: "white", borderRadius: 12, border: "1px solid var(--p-borda)", overflow: "hidden" }}
          >
            {carregando ? (
              <div style={{ padding: 24 }}>
                <SkeletonTabela linhas={10} />
              </div>
            ) : erro ? (
              <div style={{ padding: 32, textAlign: "center", color: "#dc2626" }}>
                <AlertCircle size={32} style={{ margin: "0 auto 8px" }} />
                <p>{erro}</p>
              </div>
            ) : itensPaginados.length === 0 ? (
              <div style={{ padding: 32 }}>
                <EstadoVazio
                  titulo="Nenhum item localizado"
                  descricao="Tente ajustar os termos de busca ou selecionar outra macro-fase da construção civil."
                />
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                      <th style={{ padding: "12px 14px", width: 100 }}>Código</th>
                      <th style={{ padding: "12px 14px" }}>Descrição do Insumo / Composição</th>
                      <th style={{ padding: "12px 14px", width: 160 }}>Fase / Categoria</th>
                      <th style={{ padding: "12px 14px", width: 70 }}>Unid.</th>
                      <th style={{ padding: "12px 14px", width: 130, textAlign: "right" }}>Preço Base</th>
                      <th
                        style={{
                          padding: "12px 14px",
                          width: 140,
                          textAlign: "right",
                          background: "#eff6ff",
                          color: "#1d4ed8",
                        }}
                      >
                        Preço {uf} (Ajustado)
                      </th>
                      <th style={{ padding: "12px 14px", width: 110, textAlign: "center" }}>Perda Téc.</th>
                      <th style={{ padding: "12px 14px", width: 180 }}>Marcas Homologadas</th>
                      <th style={{ padding: "12px 14px", width: 150, textAlign: "center" }}>Ações Rápidas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensPaginados.map((item) => (
                      <tr
                        key={item.id}
                        style={{
                          borderBottom: "1px solid #f1f5f9",
                          transition: "background 0.15s ease",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          setItemDetalhe(item);
                          aoSelecionarItem?.(item);
                        }}
                      >
                        <td
                          style={{ padding: "10px 14px", fontWeight: 700, color: "#1e293b", fontFamily: "monospace" }}
                        >
                          {item.codigo}
                        </td>
                        <td style={{ padding: "10px 14px" }}>
                          <div style={{ fontWeight: 600, color: "#0f172a", marginBottom: 2 }}>{item.descricao}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>
                            NCM: {item.ncm} · CEST: {item.cest || "—"}
                            {item.sujeitoIcmsSt ? " · Sujeito a ICMS-ST" : ""}
                          </div>
                        </td>
                        <td style={{ padding: "10px 14px", fontSize: 12, color: "#475569" }}>
                          <span
                            style={{
                              background: "#f1f5f9",
                              padding: "2px 6px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 500,
                            }}
                          >
                            {item.categoria}
                          </span>
                        </td>
                        <td style={{ padding: "10px 14px", fontWeight: 600, color: "#334155" }}>{item.unidade}</td>
                        <td style={{ padding: "10px 14px", textAlign: "right", color: "#64748b" }}>
                          {reais(item.precoReferenciaCentavos)}
                        </td>
                        <td
                          style={{
                            padding: "10px 14px",
                            textAlign: "right",
                            fontWeight: 700,
                            color: "#1d4ed8",
                            background: "#f8fafc",
                          }}
                        >
                          {reais(item.precoAjustadoUfCentavos || item.precoReferenciaCentavos)}
                        </td>
                        <td style={{ padding: "10px 14px", textAlign: "center" }}>
                          <span
                            style={{
                              background: item.perdaTecnicaPadrao > 5 ? "#fff7ed" : "#f0fdf4",
                              color: item.perdaTecnicaPadrao > 5 ? "#c2410c" : "#15803d",
                              padding: "2px 8px",
                              borderRadius: 999,
                              fontWeight: 700,
                              fontSize: 11,
                            }}
                          >
                            +{item.perdaTecnicaPadrao}%
                          </span>
                        </td>
                        <td style={{ padding: "10px 14px", fontSize: 11, color: "#334155" }}>
                          {item.marcasHomologadas.length > 0 ? (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }}>
                              {item.marcasHomologadas.slice(0, 2).map((m) => (
                                <span
                                  key={m}
                                  style={{
                                    background: "#f8fafc",
                                    border: "1px solid #cbd5e1",
                                    padding: "1px 5px",
                                    borderRadius: 4,
                                  }}
                                >
                                  {m}
                                </span>
                              ))}
                              {item.marcasHomologadas.length > 2 && (
                                <span style={{ color: "#64748b" }}>+{item.marcasHomologadas.length - 2}</span>
                              )}
                            </div>
                          ) : (
                            <span style={{ color: "#94a3b8" }}>Genérico / Sem marca</span>
                          )}
                        </td>
                        <td style={{ padding: "10px 14px", textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                            {aoAdicionarBom && (
                              <button
                                type="button"
                                title="Adicionar à Lista de Materiais (BOM)"
                                onClick={() => aoAdicionarBom(item, 1)}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: 6,
                                  background: "#eff6ff",
                                  border: "1px solid #bfdbfe",
                                  color: "#1d4ed8",
                                  cursor: "pointer",
                                }}
                              >
                                <PlusCircle size={15} />
                              </button>
                            )}
                            {aoCotarComIa && (
                              <button
                                type="button"
                                title="Cotar na Mesa Semi-Autônoma"
                                onClick={() => aoCotarComIa(item)}
                                style={{
                                  padding: "4px 8px",
                                  borderRadius: 6,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  color: "#15803d",
                                  cursor: "pointer",
                                }}
                              >
                                <Bot size={15} />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Visualizar e Editar Parâmetros do Insumo"
                              onClick={(e) => abrirEdicao(item, e)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 6,
                                background: "#fff7ed",
                                border: "1px solid #ffedd5",
                                color: "#E0531A",
                                cursor: "pointer",
                              }}
                            >
                              <Edit3 size={15} />
                            </button>
                            <button
                              type="button"
                              title="Cotação em 34 Locais (Marketplaces, Fábricas e Redes MT)"
                              onClick={() => setItemCotacaoModal(item)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 6,
                                background: "#fff7ed",
                                border: "1px solid #fed7aa",
                                color: "#c2410c",
                                cursor: "pointer",
                              }}
                            >
                              <Truck size={15} />
                            </button>
                            <button
                              type="button"
                              title="Copiar dados"
                              onClick={() => copiarDados(item)}
                              style={{
                                padding: "4px 8px",
                                borderRadius: 6,
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                                color: copiadoId === item.id ? "#16a34a" : "#64748b",
                                cursor: "pointer",
                              }}
                            >
                              {copiadoId === item.id ? <Check size={15} /> : <FileSpreadsheet size={15} />}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Paginação */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "12px 18px",
                borderTop: "1px solid #e2e8f0",
                background: "#f8fafc",
                fontSize: 13,
                color: "#64748b",
              }}
            >
              <span>
                Página <strong>{pagina}</strong> de <strong>{totalPaginas}</strong>
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  disabled={pagina <= 1}
                  onClick={() => setPagina((p) => Math.max(1, p - 1))}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: pagina <= 1 ? "#f1f5f9" : "white",
                    cursor: pagina <= 1 ? "not-allowed" : "pointer",
                  }}
                >
                  Anterior
                </button>
                <button
                  type="button"
                  disabled={pagina >= totalPaginas}
                  onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: pagina >= totalPaginas ? "#f1f5f9" : "white",
                    cursor: pagina >= totalPaginas ? "not-allowed" : "pointer",
                  }}
                >
                  Próxima
                </button>
              </div>
            </div>
          </div>
          {/* Modal / Gaveta de Detalhe e Edição do Item com Impostos, NCM e Legislação */}
          {itemDetalhe && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(15, 23, 42, 0.65)",
                backdropFilter: "blur(4px)",
                zIndex: 9999,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: 20,
              }}
              onClick={() => {
                setItemDetalhe(null);
                setModoEdicao(false);
              }}
            >
              <div
                style={{
                  background: "white",
                  borderRadius: 16,
                  maxWidth: 760,
                  width: "100%",
                  maxHeight: "92vh",
                  overflowY: "auto",
                  padding: 28,
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
                  border: "1px solid #e2e8f0",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Cabeçalho do Modal */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span
                        style={{
                          background: "#fff7ed",
                          color: "#E0531A",
                          border: "1px solid #ffedd5",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        SINAPI {itemDetalhe.codigo}
                      </span>
                      <span
                        style={{
                          background: "#f1f5f9",
                          color: "#475569",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {itemDetalhe.categoria}
                      </span>
                      <span
                        style={{
                          background: "#ecfdf5",
                          color: "#16a34a",
                          border: "1px solid #a7f3d0",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <ShieldCheck
                          size={12}
                          style={{ display: "inline-block", verticalAlign: "-2px", marginRight: 3 }}
                        />
                        PBQP-H Homologado
                      </span>
                    </div>

                    <h3 style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", margin: "0 0 4px" }}>
                      {modoEdicao && itemEditando ? itemEditando.descricao : itemDetalhe.descricao}
                    </h3>
                    <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                      Unidade de Medida: <strong>{itemDetalhe.unidade}</strong> · Classificação Fiscal NCM:{" "}
                      <strong>{itemDetalhe.ncm}</strong> · CEST: <strong>{itemDetalhe.cest || "Sem CEST"}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setItemDetalhe(null);
                      setModoEdicao(false);
                    }}
                    style={{
                      background: "#f1f5f9",
                      border: "none",
                      borderRadius: 8,
                      padding: 8,
                      cursor: "pointer",
                      color: "#64748b",
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Abas Alternadoras: Visualização Técnica vs Editar Dados */}
                <div style={{ display: "flex", gap: 10, borderBottom: "2px solid #e2e8f0", marginBottom: 20 }}>
                  <button
                    type="button"
                    onClick={() => setModoEdicao(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      borderBottom: !modoEdicao ? "3px solid #E0531A" : "3px solid transparent",
                      color: !modoEdicao ? "#E0531A" : "#64748b",
                      fontWeight: 700,
                      fontSize: 13,
                      padding: "8px 16px",
                      cursor: "pointer",
                      marginBottom: -2,
                    }}
                  >
                    Ficha Técnica & Parâmetros Fiscais
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!itemEditando) setItemEditando({ ...itemDetalhe });
                      setModoEdicao(true);
                    }}
                    style={{
                      background: "transparent",
                      border: "none",
                      borderBottom: modoEdicao ? "3px solid #E0531A" : "3px solid transparent",
                      color: modoEdicao ? "#E0531A" : "#64748b",
                      fontWeight: 700,
                      fontSize: 13,
                      padding: "8px 16px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      marginBottom: -2,
                    }}
                  >
                    <Edit3 size={14} /> Editar Dados, NCM & Impostos
                  </button>
                </div>

                {sucessoSalvar && (
                  <div
                    style={{
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      borderRadius: 8,
                      padding: "10px 14px",
                      marginBottom: 16,
                      color: "#16a34a",
                      fontSize: 13,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Check size={16} /> Parâmetros do insumo salvos com sucesso no catálogo!
                  </div>
                )}

                {/* MODO 1: VISUALIZAÇÃO TÉCNICA E FISCAL */}
                {!modoEdicao && (
                  <>
                    {/* Grid Fiscal & Tributário para a UF selecionada */}
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 12,
                        padding: 18,
                        marginBottom: 20,
                      }}
                    >
                      <h4
                        style={{
                          margin: "0 0 12px",
                          fontSize: 14,
                          fontWeight: 700,
                          color: "#1e293b",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <MapPin size={16} color="#E0531A" /> Parâmetros Fiscais & Regionais ({uf} - {infoUf.nome})
                      </h4>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                          gap: 12,
                          fontSize: 13,
                        }}
                      >
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>Preço Base SINAPI</div>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>
                            {reais(itemDetalhe.precoReferenciaCentavos)}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>Fator Regional ({uf})</div>
                          <div style={{ fontWeight: 700, color: "#E0531A" }}>{(infoUf.fator * 100).toFixed(0)}%</div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>Preço Ajustado Obra</div>
                          <div style={{ fontWeight: 800, color: "#16a34a", fontSize: 15 }}>
                            {reais(itemDetalhe.precoAjustadoUfCentavos || itemDetalhe.precoReferenciaCentavos)}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>ICMS Interno {uf}</div>
                          <div style={{ fontWeight: 700, color: "#0f172a" }}>{infoUf.icms}%</div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>DIFAL Compra Interestadual</div>
                          <div style={{ fontWeight: 700, color: "#d97706" }}>
                            {itemDetalhe.difalEstimadoPct ? `+${itemDetalhe.difalEstimadoPct}%` : "Isento / Própria UF"}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>NCM / CEST</div>
                          <div style={{ fontWeight: 600, color: "#334155" }}>
                            {itemDetalhe.ncm} / {itemDetalhe.cest || "Sem CEST"}
                          </div>
                        </div>
                        <div>
                          <div style={{ color: "#64748b", fontSize: 11 }}>Reforma Tributária RTC</div>
                          <div style={{ fontWeight: 700, color: "#16a34a" }}>
                            Art. 295 LC 214/2025 (Crédito Integral)
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Simulador de Perda Técnica ABNT */}
                    <div
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fde68a",
                        borderRadius: 12,
                        padding: 18,
                        marginBottom: 20,
                      }}
                    >
                      <h4
                        style={{
                          margin: "0 0 10px",
                          fontSize: 14,
                          fontWeight: 700,
                          color: "#92400e",
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Calculator size={16} /> Calculadora de Perda Técnica de Canteiro (+
                        {itemDetalhe.perdaTecnicaPadrao}
                        %)
                      </h4>
                      <p style={{ margin: "0 0 12px", fontSize: 12, color: "#78350f" }}>
                        Conforme normas ABNT NBR e caderno de perdas para {itemDetalhe.categoria}.
                      </p>
                      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                        <div>
                          <label style={{ fontSize: 11, fontWeight: 600, color: "#92400e", display: "block" }}>
                            Quantidade Líquida Projeto:
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={calculadoraQtd}
                            onChange={(e) => setCalculadoraQtd(Number(e.target.value))}
                            style={{
                              padding: "6px 10px",
                              borderRadius: 6,
                              border: "1px solid #d97706",
                              width: 120,
                              fontWeight: 700,
                            }}
                          />{" "}
                          <span style={{ fontSize: 12, color: "#92400e" }}>{itemDetalhe.unidade}</span>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#92400e" }}>
                            Qtd Efetiva para Comprar:
                          </div>
                          <div style={{ fontSize: 16, fontWeight: 800, color: "#b45309" }}>
                            {(calculadoraQtd * (1 + itemDetalhe.perdaTecnicaPadrao / 100)).toFixed(2)}{" "}
                            {itemDetalhe.unidade}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: 11, fontWeight: 600, color: "#92400e" }}>
                            Custo Estimado da Perda:
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 700, color: "#b45309" }}>
                            {reais(
                              Math.round(
                                ((itemDetalhe.precoAjustadoUfCentavos || itemDetalhe.precoReferenciaCentavos) *
                                  calculadoraQtd *
                                  itemDetalhe.perdaTecnicaPadrao) /
                                  100,
                              ),
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Marcas Homologadas */}
                    <div style={{ marginBottom: 24 }}>
                      <h4 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 700, color: "#1e293b" }}>
                        Marcas Homologadas pela Engenharia
                      </h4>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        {itemDetalhe.marcasHomologadas.length > 0 ? (
                          itemDetalhe.marcasHomologadas.map((m) => (
                            <span
                              key={m}
                              style={{
                                background: "#f0fdf4",
                                color: "#15803d",
                                border: "1px solid #bbf7d0",
                                padding: "6px 12px",
                                borderRadius: 6,
                                fontWeight: 600,
                                fontSize: 13,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              <ShieldCheck size={14} /> {m}
                            </span>
                          ))
                        ) : (
                          <span style={{ color: "#64748b", fontSize: 13 }}>
                            Insumo de especificação livre / sem exigência de marca nominal.
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ações do Modal */}
                    <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setItemEditando({ ...itemDetalhe });
                          setModoEdicao(true);
                        }}
                        style={{
                          padding: "10px 16px",
                          borderRadius: 8,
                          background: "#0f172a",
                          color: "white",
                          fontWeight: 700,
                          border: "none",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          fontSize: 13,
                        }}
                      >
                        <Edit3 size={15} /> Editar Insumo
                      </button>

                      {aoAdicionarBom && (
                        <button
                          type="button"
                          onClick={() => {
                            const qtdComPerda = Number(
                              (calculadoraQtd * (1 + itemDetalhe.perdaTecnicaPadrao / 100)).toFixed(2),
                            );
                            aoAdicionarBom(itemDetalhe, qtdComPerda);
                            setItemDetalhe(null);
                          }}
                          style={{
                            padding: "10px 16px",
                            borderRadius: 8,
                            background: "#2563eb",
                            color: "white",
                            fontWeight: 700,
                            border: "none",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 13,
                          }}
                        >
                          <PlusCircle size={15} /> Adicionar ao BOM ({calculadoraQtd} {itemDetalhe.unidade})
                        </button>
                      )}

                      <a
                        href="/plataforma/construtora/cotacao-multi-locais"
                        style={{
                          padding: "10px 18px",
                          borderRadius: 8,
                          background: "#E0531A",
                          color: "white",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 13,
                        }}
                      >
                        <Truck size={16} /> Cotar em 3 a 5 Locais (Hub Nacional)
                      </a>
                    </div>
                  </>
                )}

                {/* MODO 2: FORMULÁRIO DE EDIÇÃO DO INSUMO */}
                {modoEdicao && itemEditando && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                        Descrição Completa do Insumo *
                      </label>
                      <input
                        type="text"
                        value={itemEditando.descricao}
                        onChange={(e) => setItemEditando({ ...itemEditando, descricao: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 8,
                          border: "1px solid #cbd5e1",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                          Código SINAPI / Interno
                        </label>
                        <input
                          type="text"
                          value={itemEditando.codigo}
                          onChange={(e) => setItemEditando({ ...itemEditando, codigo: e.target.value })}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                          Macro-Fase / Categoria
                        </label>
                        <input
                          type="text"
                          value={itemEditando.categoria}
                          onChange={(e) => setItemEditando({ ...itemEditando, categoria: e.target.value })}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Unidade</label>
                        <input
                          type="text"
                          value={itemEditando.unidade}
                          onChange={(e) => setItemEditando({ ...itemEditando, unidade: e.target.value })}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                          Preço Base SINAPI (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={(itemEditando.precoReferenciaCentavos / 100).toFixed(2)}
                          onChange={(e) =>
                            setItemEditando({
                              ...itemEditando,
                              precoReferenciaCentavos: Math.round((parseFloat(e.target.value) || 0) * 100),
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Perda Técnica (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={itemEditando.perdaTecnicaPadrao}
                          onChange={(e) =>
                            setItemEditando({
                              ...itemEditando,
                              perdaTecnicaPadrao: parseFloat(e.target.value) || 0,
                            })
                          }
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Classificação NCM</label>
                        <input
                          type="text"
                          value={itemEditando.ncm}
                          onChange={(e) => setItemEditando({ ...itemEditando, ncm: e.target.value })}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>Código CEST</label>
                        <input
                          type="text"
                          value={itemEditando.cest || ""}
                          placeholder="Ex: 01.001.00"
                          onChange={(e) => setItemEditando({ ...itemEditando, cest: e.target.value })}
                          style={{
                            width: "100%",
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                            marginTop: 4,
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>
                        Marcas Homologadas (separadas por vírgula)
                      </label>
                      <input
                        type="text"
                        value={itemEditando.marcasHomologadas.join(", ")}
                        placeholder="Ex: Votoran, Itaú, Ciplan"
                        onChange={(e) =>
                          setItemEditando({
                            ...itemEditando,
                            marcasHomologadas: e.target.value
                              .split(",")
                              .map((m) => m.trim())
                              .filter(Boolean),
                          })
                        }
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          borderRadius: 8,
                          border: "1px solid #cbd5e1",
                          fontSize: 13,
                          marginTop: 4,
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    {/* Alíquotas e Tributos */}
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: 12,
                        fontSize: 12,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      <div style={{ fontWeight: 700, color: "#0f172a" }}>Legislação Tributária Aplicável</div>
                      <div>
                        • ICMS {uf}: <strong>{infoUf.icms}%</strong> com alíquota interestadual regulamentar
                      </div>
                      <div>
                        • Retenção DIFAL Interestadual:{" "}
                        <strong>
                          {itemEditando.difalEstimadoPct
                            ? `${itemEditando.difalEstimadoPct}%`
                            : "10% padrão SEFAZ-MT fora de MT / 0% em MT"}
                        </strong>
                      </div>
                      <div>
                        • Reforma Tributária: <strong>Art. 295 da LC 214/2025</strong> (Crédito Integral CBS/IBS para
                        Canteiros de Obras)
                      </div>
                    </div>

                    <div
                      style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}
                    >
                      <button
                        type="button"
                        onClick={() => excluirItem(itemEditando.id)}
                        style={{
                          background: "transparent",
                          border: "1px solid #fecaca",
                          color: "#ef4444",
                          borderRadius: 8,
                          padding: "8px 14px",
                          fontSize: 13,
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Trash2 size={15} /> Excluir do Catálogo
                      </button>

                      <div style={{ display: "flex", gap: 10 }}>
                        <button
                          type="button"
                          onClick={() => setModoEdicao(false)}
                          style={{
                            padding: "8px 16px",
                            borderRadius: 8,
                            background: "#f1f5f9",
                            border: "1px solid #cbd5e1",
                            color: "#475569",
                            fontWeight: 600,
                            cursor: "pointer",
                            fontSize: 13,
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={salvarEdicaoItem}
                          style={{
                            padding: "8px 18px",
                            borderRadius: 8,
                            background: "#E0531A",
                            color: "white",
                            fontWeight: 700,
                            border: "none",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontSize: 13,
                          }}
                        >
                          <Check size={16} /> Salvar Alterações
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}{" "}
          {/* Modal de Cotação Multi-Locais Instantânea */}
          {itemCotacaoModal && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(15, 32, 54, 0.7)",
                backdropFilter: "blur(5px)",
                zIndex: 9999,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                padding: 20,
              }}
              onClick={() => setItemCotacaoModal(null)}
            >
              <div
                style={{
                  background: "white",
                  borderRadius: 16,
                  maxWidth: 840,
                  width: "100%",
                  maxHeight: "90vh",
                  overflowY: "auto",
                  padding: 28,
                  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.3)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 16,
                  }}
                >
                  <div>
                    <span
                      style={{
                        background: "rgba(184, 88, 40, 0.15)",
                        color: "#B85828",
                        padding: "3px 10px",
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      34 Locais Integrados · Destino Tangará da Serra/MT
                    </span>
                    <h3 style={{ fontSize: 20, fontWeight: 800, color: "#0F2036", margin: "8px 0 4px" }}>
                      {itemCotacaoModal.descricao}
                    </h3>
                    <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                      Código: <strong>{itemCotacaoModal.codigo}</strong> · Unidade:{" "}
                      <strong>{itemCotacaoModal.unidade}</strong> · Preço SINAPI:{" "}
                      {reais(itemCotacaoModal.precoReferenciaCentavos)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setItemCotacaoModal(null)}
                    style={{ background: "#f1f5f9", border: "none", borderRadius: 8, padding: 8, cursor: "pointer" }}
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Destaque das 4 categorias de cotação */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  <div style={{ background: "#eff6ff", padding: 12, borderRadius: 8, border: "1px solid #bfdbfe" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#1d4ed8" }}>13 MARKETPLACES</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#1e293b", marginTop: 2 }}>
                      {reais(Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.96))}
                    </div>
                    <div style={{ fontSize: 11, color: "#1d4ed8" }}>ML Full, Obramax, Leroy</div>
                  </div>
                  <div style={{ background: "#f0fdf4", padding: 12, borderRadius: 8, border: "1px solid #bbf7d0" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#15803d" }}>9 FÁBRICAS DIRETAS</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#15803d", marginTop: 2 }}>
                      {reais(Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.88))}
                    </div>
                    <div style={{ fontSize: 11, color: "#15803d" }}>Votoran, Gerdau, Tigre</div>
                  </div>
                  <div style={{ background: "#fff7ed", padding: 12, borderRadius: 8, border: "1px solid #fed7aa" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#c2410c" }}>9 REDES TANGARÁ/MT</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#c2410c", marginTop: 2 }}>
                      {reais(Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.94))}
                    </div>
                    <div style={{ fontSize: 11, color: "#c2410c" }}>Todimo, Aço Tga, Parecis</div>
                  </div>
                  <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>3 BASES OFICIAIS</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: "#475569", marginTop: 2 }}>
                      {reais(itemCotacaoModal.precoReferenciaCentavos)}
                    </div>
                    <div style={{ fontSize: 11, color: "#475569" }}>SINAPI Caixa, SICRO, PNCP</div>
                  </div>
                </div>

                {/* Comparativo de Fornecedores */}
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0F2036", marginBottom: 10 }}>
                  Melhores Ofertas Simuladas com Frete para Canteiro em Tangará da Serra:
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
                  {[
                    {
                      nome: "Fabricante Direto (Faturamento Fábrica)",
                      fornecedor: itemCotacaoModal.marcasHomologadas[0] || "Indústria Homologada",
                      tipo: "Venda Direta / Faturamento 28d",
                      preco: Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.88),
                      prazo: "3 a 4 dias úteis",
                      frete: "CIF Incluso",
                      destaque: true,
                    },
                    {
                      nome: "Rede Regional Mato Grosso",
                      fornecedor: "Todimo Tangará da Serra / Aço Tangará",
                      tipo: "Estoque Local Tangará da Serra",
                      preco: Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.94),
                      prazo: "1 dia útil (Entrega Imediata)",
                      frete: "CIF Canteiro Grátis",
                      destaque: false,
                    },
                    {
                      nome: "Marketplace Nacional Full",
                      fornecedor: "Mercado Livre Oficial (Envio FULL MT)",
                      tipo: "Envio Expresso Centro de Distribuição",
                      preco: Math.round(itemCotacaoModal.precoReferenciaCentavos * 0.96),
                      prazo: "2 a 3 dias úteis",
                      frete: "Frete Grátis FULL",
                      destaque: false,
                    },
                  ].map((oferta, _idx) => (
                    <div
                      key={oferta.nome}
                      style={{
                        border: oferta.destaque ? "1.5px solid #22c55e" : "1px solid #e2e8f0",
                        background: oferta.destaque ? "rgba(34, 197, 94, 0.04)" : "#f8fafc",
                        borderRadius: 10,
                        padding: 14,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: oferta.destaque ? "#15803d" : "#64748b" }}>
                          {oferta.nome}
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0F2036" }}>{oferta.fornecedor}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                          {oferta.tipo} · Prazo: {oferta.prazo} · {oferta.frete}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 16, fontWeight: 800, color: oferta.destaque ? "#15803d" : "#0F2036" }}>
                          {reais(oferta.preco)}/{itemCotacaoModal.unidade}
                        </div>
                        <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700 }}>
                          -
                          {Math.round(
                            ((itemCotacaoModal.precoReferenciaCentavos - oferta.preco) /
                              itemCotacaoModal.precoReferenciaCentavos) *
                              100,
                          )}
                          % vs SINAPI
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setItemCotacaoModal(null)}
                    style={{
                      padding: "10px 16px",
                      borderRadius: 8,
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      color: "#475569",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Fechar
                  </button>
                  <a
                    href="/plataforma/construtora/cotacao-multi-locais"
                    style={{
                      padding: "10px 18px",
                      borderRadius: 8,
                      background: "#0F2036",
                      color: "white",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <Store size={16} /> Abrir Mapa de Cotações 34 Locais
                  </a>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
