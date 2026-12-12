import {
  AlertCircle,
  Bot,
  Building,
  CheckCircle2,
  ClipboardList,
  Download,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { EstadoVazio } from "../componentes/EstadoVazio.tsx";
import { SkeletonTabela } from "../componentes/Skeleton.tsx";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos as reais } from "../lib/formatadores";
import CatalogoMateriaisBrasil, { type ItemCatalogoBrasil } from "./CatalogoMateriaisBrasil";
import "./catalogo-materiais.css";

export interface ItemListaMateriais {
  id: string;
  listaId: string;
  etapaId: string;
  etapaNome: string;
  codigo: string;
  codigoSinapi?: string;
  descricao: string;
  categoria: string;
  unidade: string;
  especificacaoTecnica?: string;
  quantidadePrevista: number;
  perdaTecnicaPct: number;
  quantidadeTotalComPerda: number;
  precoUnitarioReferenciaCentavos: number;
  totalPrevistoCentavos: number;
  quantidadeRequisitada: number;
  quantidadeComprada: number;
  quantidadeEntregue: number;
  quantidadeConsumida: number;
  saldoAComprar: number;
  classeCurvaAbc: "A" | "B" | "C";
  marcaSugerida?: string;
  prioridade: "baixa" | "normal" | "alta" | "critica_caminho_critico";
  statusItem: "pendente" | "requisicao_criada" | "em_cotacao" | "comprado" | "entregue_parcial" | "entregue_total";
  requisicaoId?: string;
  pedidoId?: string;
}

export interface ListaMateriaisObra {
  id: string;
  tenantId: string;
  empresaId: string;
  obraId: string;
  obraNome: string;
  ufObra: string;
  cidadeObra: string;
  tipologia:
    | "casa_padrao_economico"
    | "casa_padrao_medio"
    | "residencia_alto_padrao"
    | "edificio_residencial"
    | "galpao_comercial"
    | "reforma_personalizada";
  areaConstruidaM2: number;
  versao: number;
  status: "em_elaboracao" | "aprovada" | "em_execucao" | "concluida";
  criadoEm: string;
  atualizadoEm: string;
  itens: ItemListaMateriais[];
  totais: {
    custoTotalPrevistoCentavos: number;
    totalItens: number;
    totalClasseA: number;
    totalClasseB: number;
    totalClasseC: number;
    totalValorClasseACentavos: number;
    totalValorClasseBCentavos: number;
    totalValorClasseCCentavos: number;
    percentualComprado: number;
    percentualEntregue: number;
  };
}

interface Props {
  obraId: string;
  obraNome: string;
  ufObra?: string;
  cidadeObra?: string;
  areaConstruidaM2?: number;
  aoAbrirCompradorSemiAutonomo?: (
    itensParaCotar: {
      termo: string;
      quantidade: number;
      unidade: string;
      codigo?: string;
      precoReferenciaCentavos?: number;
    }[],
  ) => void;
}

const ROTULOS_TIPOLOGIA = {
  casa_padrao_economico: "Casa Térrea Econômica (CUB R1-B)",
  casa_padrao_medio: "Casa Térrea Padrão Médio (CUB R1-N)",
  residencia_alto_padrao: "Residência Alto Padrão (CUB R1-A)",
  edificio_residencial: "Edifício Residencial (CUB H8-N)",
  galpao_comercial: "Galpão Logístico / Comercial (CUB GI)",
  reforma_personalizada: "Reforma / Obra Personalizada",
};

export default function ListaMateriaisObraPainel({
  obraId,
  obraNome,
  ufObra = "SP",
  cidadeObra = "São Paulo",
  areaConstruidaM2 = 180,
  aoAbrirCompradorSemiAutonomo,
}: Props) {
  const [lista, setLista] = useState<ListaMateriaisObra | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Filtros de visualização
  const [filtroAbc, setFiltroAbc] = useState<"todos" | "A" | "B" | "C">("todos");
  const [filtroEtapa, setFiltroEtapa] = useState<string>("todas");
  const [busca, setBusca] = useState("");

  // Modais
  const [modalGeradorAberto, setModalGeradorAberto] = useState(false);
  const [modalCatalogoAberto, setModalCatalogoAberto] = useState(false);
  const [tipologiaSelecionada, setTipologiaSelecionada] = useState<keyof typeof ROTULOS_TIPOLOGIA>("casa_padrao_medio");
  const [areaInput, setAreaInput] = useState(areaConstruidaM2);

  // Carrega ou inicializa a Lista da Obra
  async function carregarLista() {
    setCarregando(true);
    setErro(null);
    try {
      const res = await api.construtora.listaMateriais.listarPorObra.query({ obraId });
      if (res && res.length > 0 && res[0]) {
        setLista(res[0] as unknown as ListaMateriaisObra);
      } else {
        // Se ainda não existe para esta obra, gera automaticamente lista padrão médio
        const nova = await api.construtora.listaMateriais.gerarPorTipologia.mutate({
          obraId,
          obraNome,
          ufObra,
          cidadeObra,
          tipologia: "casa_padrao_medio",
          areaConstruidaM2,
        });
        setLista(nova as unknown as ListaMateriaisObra);
      }
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setCarregando(false);
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: carga por obra
  useEffect(() => {
    void carregarLista();
  }, [obraId]);

  // Ação: Gerar nova lista por tipologia
  async function gerarPorTipologia() {
    setOcupado(true);
    setErro(null);
    setMensagemSucesso(null);
    try {
      const res = await api.construtora.listaMateriais.gerarPorTipologia.mutate({
        obraId,
        obraNome,
        ufObra,
        cidadeObra,
        tipologia: tipologiaSelecionada,
        areaConstruidaM2: areaInput,
      });
      setLista(res as unknown as ListaMateriaisObra);
      setModalGeradorAberto(false);
      setMensagemSucesso(
        `Lista de Materiais (BOM) gerada com sucesso para ${ROTULOS_TIPOLOGIA[tipologiaSelecionada]} (${areaInput} m²).`,
      );
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }

  // Ação: Adicionar item do catálogo à BOM
  function adicionarItemDoCatalogo(itemCat: ItemCatalogoBrasil, qtd: number) {
    if (!lista) return;
    const novoItem: ItemListaMateriais = {
      id: crypto.randomUUID(),
      listaId: lista.id,
      etapaId: "adicionais",
      etapaNome: itemCat.categoria,
      codigo: itemCat.codigo,
      codigoSinapi: itemCat.codigo,
      descricao: itemCat.descricao,
      categoria: itemCat.categoria,
      unidade: itemCat.unidade,
      especificacaoTecnica: itemCat.especificacaoTecnica,
      quantidadePrevista: qtd,
      perdaTecnicaPct: itemCat.perdaTecnicaPadrao,
      quantidadeTotalComPerda: Number((qtd * (1 + itemCat.perdaTecnicaPadrao / 100)).toFixed(2)),
      precoUnitarioReferenciaCentavos: itemCat.precoAjustadoUfCentavos || itemCat.precoReferenciaCentavos,
      totalPrevistoCentavos: Math.round(
        (itemCat.precoAjustadoUfCentavos || itemCat.precoReferenciaCentavos) *
          qtd *
          (1 + itemCat.perdaTecnicaPadrao / 100),
      ),
      quantidadeRequisitada: 0,
      quantidadeComprada: 0,
      quantidadeEntregue: 0,
      quantidadeConsumida: 0,
      saldoAComprar: Number((qtd * (1 + itemCat.perdaTecnicaPadrao / 100)).toFixed(2)),
      classeCurvaAbc: "B",
      prioridade: "normal",
      statusItem: "pendente",
    };

    const novosItens = [...lista.itens, novoItem];
    atualizarEGravarLista(novosItens, `Item ${itemCat.descricao} adicionado à lista.`);
    setModalCatalogoAberto(false);
  }

  // Recalcula curva ABC e grava
  async function atualizarEGravarLista(novosItens: ItemListaMateriais[], msgSucesso: string) {
    if (!lista) return;
    // Ordena por custo total decrescente para recalcular ABC
    const ordenados = [...novosItens].sort((a, b) => b.totalPrevistoCentavos - a.totalPrevistoCentavos);
    const custoTotal = ordenados.reduce((acc, i) => acc + i.totalPrevistoCentavos, 0);

    let acumulado = 0;
    let qtdA = 0;
    let qtdB = 0;
    let qtdC = 0;
    let valA = 0;
    let valB = 0;
    let valC = 0;

    const itensComAbc = ordenados.map((it) => {
      acumulado += it.totalPrevistoCentavos;
      const pct = custoTotal > 0 ? (acumulado / custoTotal) * 100 : 0;
      let classe: "A" | "B" | "C" = "C";
      if (pct <= 80) {
        classe = "A";
        qtdA++;
        valA += it.totalPrevistoCentavos;
      } else if (pct <= 95) {
        classe = "B";
        qtdB++;
        valB += it.totalPrevistoCentavos;
      } else {
        classe = "C";
        qtdC++;
        valC += it.totalPrevistoCentavos;
      }
      return { ...it, classeCurvaAbc: classe };
    });

    const novaLista: ListaMateriaisObra = {
      ...lista,
      itens: itensComAbc,
      atualizadoEm: new Date().toISOString(),
      totais: {
        custoTotalPrevistoCentavos: custoTotal,
        totalItens: itensComAbc.length,
        totalClasseA: qtdA,
        totalClasseB: qtdB,
        totalClasseC: qtdC,
        totalValorClasseACentavos: valA,
        totalValorClasseBCentavos: valB,
        totalValorClasseCCentavos: valC,
        percentualComprado: lista.totais.percentualComprado,
        percentualEntregue: lista.totais.percentualEntregue,
      },
    };

    setLista(novaLista);
    try {
      await api.construtora.listaMateriais.salvar.mutate(novaLista as any);
      setMensagemSucesso(msgSucesso);
    } catch (e) {
      setErro(mensagemErro(e));
    }
  }

  // Ação: Enviar itens para Comprador Semi-Autônomo
  function enviarParaCompradorSemiAutonomo(apenasClasseA = true) {
    if (!lista) return;
    const itens = lista.itens
      .filter((i) => (apenasClasseA ? i.classeCurvaAbc === "A" : true))
      .map((i) => ({
        codigo: i.codigo,
        termo: i.descricao,
        quantidade: i.quantidadeTotalComPerda,
        unidade: i.unidade,
        precoReferenciaCentavos: i.precoUnitarioReferenciaCentavos,
      }));

    if (aoAbrirCompradorSemiAutonomo) {
      aoAbrirCompradorSemiAutonomo(itens);
    } else {
      setMensagemSucesso(
        `${itens.length} itens da Classe A foram selecionados para cotação na Mesa do Comprador Semi-Autônomo.`,
      );
    }
  }

  // Exportar CSV
  function exportarCsv() {
    if (!lista) return;
    const cabecalho =
      "Codigo;Descricao;Etapa;Unidade;QtdProjeto;PerdaTecnicaPct;QtdTotalComprar;PrecoUnitCentavos;TotalPrevistoCentavos;CurvaABC;Status\n";
    const linhas = lista.itens
      .map(
        (i) =>
          `"${i.codigo}";"${i.descricao.replace(/"/g, '""')}";"${i.etapaNome}";"${i.unidade}";${i.quantidadePrevista};${i.perdaTecnicaPct};${i.quantidadeTotalComPerda};${i.precoUnitarioReferenciaCentavos};${i.totalPrevistoCentavos};"${i.classeCurvaAbc}";"${i.statusItem}"`,
      )
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bom-${obraNome.toLowerCase().replace(/\s+/g, "-")}-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Filtragem na tela
  const itensFiltrados = useMemo(() => {
    if (!lista) return [];
    return lista.itens.filter((item) => {
      if (filtroAbc !== "todos" && item.classeCurvaAbc !== filtroAbc) return false;
      if (filtroEtapa !== "todas" && item.etapaNome !== filtroEtapa) return false;
      if (!busca.trim()) return true;
      const b = busca.toLowerCase();
      return (
        item.descricao.toLowerCase().includes(b) ||
        item.codigo.toLowerCase().includes(b) ||
        item.etapaNome.toLowerCase().includes(b)
      );
    });
  }, [lista, filtroAbc, filtroEtapa, busca]);

  // Lista única de etapas presentes na lista
  const etapasDisponiveis = useMemo(() => {
    if (!lista) return [];
    return Array.from(new Set(lista.itens.map((i) => i.etapaNome)));
  }, [lista]);

  if (carregando) {
    return (
      <div style={{ padding: 24 }}>
        <SkeletonTabela linhas={8} />
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Top Banner da Obra com Resumo do BOM */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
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
                background: "rgba(59, 130, 246, 0.2)",
                color: "#60a5fa",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <ClipboardList size={14} /> Bill of Materials (BOM) & Curva ABC
            </span>
            <span
              style={{
                background: "rgba(34, 197, 94, 0.2)",
                color: "#4ade80",
                fontSize: 12,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 999,
              }}
            >
              Versão {lista?.versao || 1} · {lista?.status.toUpperCase()}
            </span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, margin: "0 0 6px 0", color: "#f8fafc" }}>
            {obraNome} · Lista de Materiais & Insumos
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>
            Tipologia: <strong>{lista ? ROTULOS_TIPOLOGIA[lista.tipologia] : "—"}</strong> · Área Construída:{" "}
            <strong>{lista?.areaConstruidaM2 || areaConstruidaM2} m²</strong> · Praça:{" "}
            <strong>
              {cidadeObra} - {ufObra}
            </strong>
          </p>
        </div>

        {/* Botões de Ação Principal */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button
            type="button"
            onClick={() => setModalGeradorAberto(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              background: "#334155",
              color: "white",
              border: "1px solid #475569",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Sparkles size={16} color="#38bdf8" /> Gerar por Tipologia
          </button>

          <button
            type="button"
            onClick={() => setModalCatalogoAberto(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              background: "#2563eb",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Plus size={16} /> Adicionar do Catálogo Brasil
          </button>

          <button
            type="button"
            onClick={() => enviarParaCompradorSemiAutonomo(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              background: "linear-gradient(135deg, #16a34a 0%, #15803d 100%)",
              color: "white",
              border: "none",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(22, 163, 74, 0.3)",
            }}
          >
            <Bot size={16} /> Cotar Classe A no Comprador IA
          </button>
        </div>
      </div>

      {/* Alertas */}
      {mensagemSucesso && (
        <div
          style={{
            background: "#f0fdf4",
            border: "1px solid #bbf7d0",
            color: "#166534",
            padding: "12px 16px",
            borderRadius: 8,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} /> {mensagemSucesso}
        </div>
      )}
      {erro && (
        <div
          style={{
            background: "#fef2f2",
            border: "1px solid #fecaca",
            color: "#991b1b",
            padding: "12px 16px",
            borderRadius: 8,
            fontSize: 13,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <AlertCircle size={16} /> {erro}
        </div>
      )}

      {/* Cards de Métricas da Curva ABC e Suprimentos */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 14,
        }}
      >
        {/* Total Geral Orçado */}
        <div
          style={{
            background: "white",
            border: "1px solid var(--p-borda)",
            borderRadius: 12,
            padding: 18,
            borderLeft: "4px solid #3b82f6",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Custo Total da Lista (BOM)
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {reais(lista?.totais.custoTotalPrevistoCentavos || 0)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            {lista?.totais.totalItens || 0} insumos e composições cadastradas
          </div>
        </div>

        {/* Classe A - Alto Impacto (80%) */}
        <div
          style={{
            background: "white",
            border: "1px solid var(--p-borda)",
            borderRadius: 12,
            padding: 18,
            borderLeft: "4px solid #ef4444",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>
              🔴 Classe A (Críticos · 80%)
            </span>
            <span
              style={{
                background: "#fee2e2",
                color: "#b91c1c",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: 4,
              }}
            >
              {lista?.totais.totalClasseA || 0} itens
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {reais(lista?.totais.totalValorClasseACentavos || 0)}
          </div>
          <div style={{ fontSize: 12, color: "#dc2626", marginTop: 4, fontWeight: 600 }}>
            Alvo primordial para cotação na mesa semi-autônoma
          </div>
        </div>

        {/* Classe B - Médio Impacto (15%) */}
        <div
          style={{
            background: "white",
            border: "1px solid var(--p-borda)",
            borderRadius: 12,
            padding: 18,
            borderLeft: "4px solid #f59e0b",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
              🟡 Classe B (Intermediários · 15%)
            </span>
            <span
              style={{
                background: "#fef3c7",
                color: "#b45309",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: 4,
              }}
            >
              {lista?.totais.totalClasseB || 0} itens
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {reais(lista?.totais.totalValorClasseBCentavos || 0)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            Cotação em atacadistas e distribuidores regionais
          </div>
        </div>

        {/* Classe C - Baixo Impacto (5%) */}
        <div
          style={{
            background: "white",
            border: "1px solid var(--p-borda)",
            borderRadius: 12,
            padding: 18,
            borderLeft: "4px solid #10b981",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
              🟢 Classe C (Rotina · 5%)
            </span>
            <span
              style={{
                background: "#d1fae5",
                color: "#047857",
                fontSize: 11,
                fontWeight: 700,
                padding: "2px 6px",
                borderRadius: 4,
              }}
            >
              {lista?.totais.totalClasseC || 0} itens
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {reais(lista?.totais.totalValorClasseCCentavos || 0)}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            Auto-aprovação direta por marketplace ou suprimento local
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          border: "1px solid var(--p-borda)",
          padding: 16,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          {/* Busca Textual */}
          <div style={{ position: "relative", minWidth: 280 }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "#94a3b8",
              }}
            />
            <input
              type="text"
              placeholder="Buscar insumo, código ou etapa..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              style={{
                padding: "8px 12px 8px 34px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                fontSize: 13,
                width: "100%",
              }}
            />
          </div>

          {/* Filtro Curva ABC */}
          <div style={{ display: "flex", gap: 4, background: "#f1f5f9", padding: 3, borderRadius: 8 }}>
            {(["todos", "A", "B", "C"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFiltroAbc(c)}
                style={{
                  padding: "5px 12px",
                  borderRadius: 6,
                  border: "none",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  background: filtroAbc === c ? "white" : "transparent",
                  color:
                    filtroAbc === c
                      ? c === "A"
                        ? "#dc2626"
                        : c === "B"
                          ? "#d97706"
                          : c === "C"
                            ? "#059669"
                            : "#0f172a"
                      : "#64748b",
                  boxShadow: filtroAbc === c ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {c === "todos" ? "Todos os Níveis ABC" : `Classe ${c}`}
              </button>
            ))}
          </div>

          {/* Filtro por Etapa da Obra */}
          <select
            value={filtroEtapa}
            onChange={(e) => setFiltroEtapa(e.target.value)}
            style={{
              padding: "7px 12px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              fontSize: 13,
              background: "white",
              color: "#334155",
            }}
          >
            <option value="todas">Todas as Etapas Construtivas</option>
            {etapasDisponiveis.map((et) => (
              <option key={et} value={et}>
                {et}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "#64748b" }}>
            Listando <strong>{itensFiltrados.length}</strong> de {lista?.itens.length || 0} itens
          </span>
          <button
            type="button"
            onClick={exportarCsv}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 14px",
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              fontSize: 12,
              fontWeight: 600,
              color: "#334155",
              cursor: "pointer",
            }}
          >
            <Download size={14} /> Exportar BOM
          </button>
        </div>
      </div>

      {/* Tabela do Bill of Materials */}
      <div
        style={{
          background: "white",
          borderRadius: 12,
          border: "1px solid var(--p-borda)",
          overflow: "hidden",
        }}
      >
        {itensFiltrados.length === 0 ? (
          <div style={{ padding: 40 }}>
            <EstadoVazio
              titulo="Nenhum insumo encontrado na lista"
              descricao="Gere a lista base por tipologia construtiva ou adicione itens diretamente do Catálogo Nacional."
            />
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", color: "#475569" }}>
                  <th style={{ padding: "12px 14px", width: 70, textAlign: "center" }}>ABC</th>
                  <th style={{ padding: "12px 14px", width: 120 }}>Código</th>
                  <th style={{ padding: "12px 14px" }}>Descrição do Material / Insumo</th>
                  <th style={{ padding: "12px 14px", width: 160 }}>Etapa Construtiva</th>
                  <th style={{ padding: "12px 14px", width: 60 }}>Unid.</th>
                  <th style={{ padding: "12px 14px", width: 100, textAlign: "right" }}>Qtd Líquida</th>
                  <th style={{ padding: "12px 14px", width: 90, textAlign: "center" }}>Perda %</th>
                  <th style={{ padding: "12px 14px", width: 110, textAlign: "right", fontWeight: 700 }}>Qtd Compra</th>
                  <th style={{ padding: "12px 14px", width: 110, textAlign: "right" }}>Preço Unit.</th>
                  <th style={{ padding: "12px 14px", width: 130, textAlign: "right", fontWeight: 700 }}>
                    Total Previsto
                  </th>
                  <th style={{ padding: "12px 14px", width: 110, textAlign: "center" }}>Status</th>
                  <th style={{ padding: "12px 14px", width: 100, textAlign: "center" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {itensFiltrados.map((item) => {
                  const corAbc =
                    item.classeCurvaAbc === "A"
                      ? { bg: "#fee2e2", txt: "#b91c1c", bdr: "#fca5a5" }
                      : item.classeCurvaAbc === "B"
                        ? { bg: "#fef3c7", txt: "#b45309", bdr: "#fcd34d" }
                        : { bg: "#d1fae5", txt: "#047857", bdr: "#6ee7b7" };

                  return (
                    <tr
                      key={item.id}
                      style={{
                        borderBottom: "1px solid #f1f5f9",
                        background: item.classeCurvaAbc === "A" ? "rgba(254, 242, 242, 0.2)" : "white",
                      }}
                    >
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <span
                          style={{
                            background: corAbc.bg,
                            color: corAbc.txt,
                            border: `1px solid ${corAbc.bdr}`,
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontWeight: 800,
                            fontSize: 12,
                          }}
                        >
                          {item.classeCurvaAbc}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "10px 14px",
                          fontFamily: "monospace",
                          fontWeight: 700,
                          color: "#334155",
                          fontSize: 12,
                        }}
                      >
                        {item.codigo}
                      </td>
                      <td style={{ padding: "10px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{item.descricao}</div>
                        {item.marcaSugerida && (
                          <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 500 }}>
                            Marca homologada recomendada: {item.marcaSugerida}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: "10px 14px", fontSize: 12, color: "#64748b" }}>{item.etapaNome}</td>
                      <td style={{ padding: "10px 14px", fontWeight: 600, color: "#334155" }}>{item.unidade}</td>
                      <td style={{ padding: "10px 14px", textAlign: "right", color: "#64748b" }}>
                        {item.quantidadePrevista.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <span style={{ fontSize: 11, color: "#d97706", fontWeight: 600 }}>
                          +{item.perdaTecnicaPct}%
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontWeight: 700, color: "#0f172a" }}>
                        {item.quantidadeTotalComPerda.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", color: "#64748b" }}>
                        {reais(item.precoUnitarioReferenciaCentavos)}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "right", fontWeight: 800, color: "#0f172a" }}>
                        {reais(item.totalPrevistoCentavos)}
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <span
                          style={{
                            background:
                              item.statusItem === "comprado"
                                ? "#dcfce7"
                                : item.statusItem === "em_cotacao"
                                  ? "#e0e7ff"
                                  : "#f1f5f9",
                            color:
                              item.statusItem === "comprado"
                                ? "#15803d"
                                : item.statusItem === "em_cotacao"
                                  ? "#4338ca"
                                  : "#475569",
                            padding: "2px 8px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          {item.statusItem.replace("_", " ").toUpperCase()}
                        </span>
                      </td>
                      <td style={{ padding: "10px 14px", textAlign: "center" }}>
                        <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                          <button
                            type="button"
                            title="Cotar na Mesa Semi-Autônoma"
                            onClick={() => {
                              if (aoAbrirCompradorSemiAutonomo) {
                                aoAbrirCompradorSemiAutonomo([
                                  {
                                    codigo: item.codigo,
                                    termo: item.descricao,
                                    quantidade: item.quantidadeTotalComPerda,
                                    unidade: item.unidade,
                                    precoReferenciaCentavos: item.precoUnitarioReferenciaCentavos,
                                  },
                                ]);
                              }
                            }}
                            style={{
                              padding: "4px 8px",
                              borderRadius: 6,
                              background: "#f0fdf4",
                              border: "1px solid #bbf7d0",
                              color: "#16a34a",
                              cursor: "pointer",
                            }}
                          >
                            <Bot size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Gerador por Tipologia Construtiva */}
      {modalGeradorAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
          onClick={() => setModalGeradorAberto(false)}
        >
          <div
            style={{
              background: "white",
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
              <div
                style={{
                  background: "#eff6ff",
                  color: "#2563eb",
                  padding: 10,
                  borderRadius: 10,
                }}
              >
                <Building size={24} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
                  Gerador Paramétrico de Lista de Materiais (BOM)
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Gera a lista completa com coeficientes de consumo por m² e perdas ABNT.
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, margin: "20px 0" }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 6 }}>
                  Tipologia Construtiva:
                </label>
                <select
                  value={tipologiaSelecionada}
                  onChange={(e) => setTipologiaSelecionada(e.target.value as keyof typeof ROTULOS_TIPOLOGIA)}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                  }}
                >
                  {Object.entries(ROTULOS_TIPOLOGIA).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 6 }}>
                  Área Construída Total (m²):
                </label>
                <input
                  type="number"
                  min={20}
                  max={50000}
                  value={areaInput}
                  onChange={(e) => setAreaInput(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    fontWeight: 700,
                  }}
                />
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  fontSize: 12,
                  color: "#475569",
                  lineHeight: 1.5,
                }}
              >
                A geração aplicará as taxas regionais de <strong>{ufObra}</strong> para preço do cimento, aço CA-50,
                areia, brita, blocos e acabamentos, recalculando automaticamente a Curva ABC com perdas técnicas de
                canteiro.
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalGeradorAberto(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "white",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={gerarPorTipologia}
                style={{
                  padding: "10px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#2563eb",
                  color: "white",
                  cursor: ocupado ? "not-allowed" : "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {ocupado ? <RefreshCw size={15} className="animar-giro" /> : <Sparkles size={15} />} Gerar Lista da Obra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar Insumo Avulso via Catálogo Nacional */}
      {modalCatalogoAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 20,
          }}
          onClick={() => setModalCatalogoAberto(false)}
        >
          <div
            style={{
              background: "white",
              borderRadius: 16,
              maxWidth: 1100,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Catálogo Nacional · Adicionar à BOM</h3>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Selecione qualquer um dos 7.508 insumos ou composições oficiais para incluir na obra.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalCatalogoAberto(false)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Fechar
              </button>
            </div>

            <CatalogoMateriaisBrasil
              ufInicial={ufObra}
              aoAdicionarBom={(item, qtd) => adicionarItemDoCatalogo(item, qtd)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
