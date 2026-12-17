import {
  AlertTriangle,
  Boxes,
  DollarSign,
  Download,
  Edit,
  FileCheck,
  History,
  Percent,
  Plus,
  RotateCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  alterarValorServico,
  type CategoriaResolve,
  carregarServicosCatalogo,
  decomporTributosMaoDeObra,
  excluirServicoCatalogo,
  reajustarPrecosLote,
  restaurarServicosPadrao,
  type ServicoResolve,
  salvarOuCriarServico,
} from "../lib/catalogoServicosStorage";
import { reais } from "../lib/formato";
import PainelCatalogoGeralObrasErpKytto from "./PainelCatalogoGeralObrasErpKytto";

interface PainelServicosPrecosProps {
  onNotificar?: (msg: string) => void;
  onNavegarParaMateriais?: () => void;
}

const CATEGORIAS_FILTRO: { id: string; label: string; cor: { bg: string; text: string } }[] = [
  { id: "TODAS", label: "Todas as Categorias", cor: { bg: "#f1f5f9", text: "#475569" } },
  { id: "decks_madeira", label: "Decks de Madeira & Piscinas", cor: { bg: "#fef3c7", text: "#92400e" } },
  { id: "marcenaria", label: "Marcenaria & Planejados", cor: { bg: "#fef08a", text: "#854d0e" } },
  { id: "materiais_madeira", label: "Insumos & Peças Madeira", cor: { bg: "#fed7aa", text: "#9a3412" } },
  { id: "poco_bomba", label: "Poço Artesiano & Bombas", cor: { bg: "#FFF7ED", text: "#0369a1" } },
  { id: "climatizacao", label: "Climatização & Split", cor: { bg: "#ecfeff", text: "#0e7490" } },
  { id: "telhados_calhas", label: "Telhados & Calhas", cor: { bg: "#ede9fe", text: "#6d28d9" } },
  { id: "limpeza_pressao", label: "Limpeza Pressão / VAP", cor: { bg: "#e0e7ff", text: "#4338ca" } },
  { id: "seguranca", label: "Segurança & Portões", cor: { bg: "#fef3c7", text: "#b45309" } },
  { id: "eletrica", label: "Elétrica Predial 220V", cor: { bg: "#fef9c3", text: "#854d0e" } },
  { id: "hidraulica", label: "Hidráulica & Esgoto", cor: { bg: "#dbeafe", text: "#1d4ed8" } },
  { id: "alvenaria", label: "Alvenaria & Obras", cor: { bg: "#ffedd5", text: "#c2410c" } },
  { id: "pintura", label: "Pintura & Textura", cor: { bg: "#fce7f3", text: "#be185d" } },
  { id: "montagem", label: "Montagem de Móveis", cor: { bg: "#f3e8ff", text: "#7e22ce" } },
  { id: "diarias", label: "Diárias Marido de Aluguel", cor: { bg: "#dcfce7", text: "#15803d" } },
  { id: "outros", label: "Outros / Sob Medida", cor: { bg: "#f1f5f9", text: "#334155" } },
];

export default function PainelServicosPrecosErpKytto({
  onNotificar,
  onNavegarParaMateriais,
}: PainelServicosPrecosProps) {
  const [servicos, setServicos] = useState<ServicoResolve[]>(carregarServicosCatalogo);
  const [modoVisao, setModoVisao] = useState<"homologados" | "acervo_completo">("homologados");
  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("TODAS");
  const [somenteDestaques, setSomenteDestaques] = useState(false);

  // Estados dos modais
  const [modalAlterarValor, setModalAlterarValor] = useState<ServicoResolve | null>(null);
  const [valorRapidoInput, setValorRapidoInput] = useState<number>(0);
  const [tipoPrecoRapido, setTipoPrecoRapido] = useState<ServicoResolve["tipoPreco"]>("fixo");
  const [motivoRapidoInput, setMotivoRapidoInput] = useState("Revisão periódica de tabela de mão de obra TGA");
  const [responsavelRapidoInput, setResponsavelRapidoInput] = useState("Diretoria Comercial");
  const [modalHistoricoServico, setModalHistoricoServico] = useState<ServicoResolve | null>(null);
  const [formMateriaisSugeridosTexto, setFormMateriaisSugeridosTexto] = useState("");

  const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
  const [servicoEmEdicao, setServicoEmEdicao] = useState<ServicoResolve | null>(null);

  const [modalExclusao, setModalExclusao] = useState<ServicoResolve | null>(null);
  const [modalReajusteLote, setModalReajusteLote] = useState(false);
  const [percentualReajuste, setPercentualReajuste] = useState<number>(10);
  const [categoriaReajuste, setCategoriaReajuste] = useState<string>("TODAS");

  // Campos do formulário de criação/edição completa
  const [formId, setFormId] = useState("");
  const [formTitulo, setFormTitulo] = useState("");
  const [formCategoria, setFormCategoria] = useState<CategoriaResolve>("eletrica");
  const [formCategoriaNome, setFormCategoriaNome] = useState("Elétrica Predial 220V");
  const [formDescricao, setFormDescricao] = useState("");
  const [formPreco, setFormPreco] = useState<number>(150);
  const [formTipoPreco, setFormTipoPreco] = useState<ServicoResolve["tipoPreco"]>("fixo");
  const [formTempoEstimado, setFormTempoEstimado] = useState("1h 30min");
  const [formGarantiaDias, setFormGarantiaDias] = useState<number>(90);
  const [formInclusoTexto, setFormInclusoTexto] = useState("");
  const [formLc116, setFormLc116] = useState("14.01");
  const [formCnae, setFormCnae] = useState("4321-5/00");
  const [formCfop, setFormCfop] = useState("5.933");
  const [formIssqn, setFormIssqn] = useState<number>(2.0);
  const [formDestaque, setFormDestaque] = useState(false);
  const [formPopular, setFormPopular] = useState(false);

  // Escutar eventos de sincronização
  useEffect(() => {
    const handleAtualizacao = () => {
      setServicos(carregarServicosCatalogo());
    };
    window.addEventListener("guimaraes_servicos_alterados", handleAtualizacao);
    window.addEventListener("resolve_servicos_update", handleAtualizacao);
    window.addEventListener("storage", handleAtualizacao);
    return () => {
      window.removeEventListener("guimaraes_servicos_alterados", handleAtualizacao);
      window.removeEventListener("resolve_servicos_update", handleAtualizacao);
      window.removeEventListener("storage", handleAtualizacao);
    };
  }, []);

  // Filtragem dos serviços
  const servicosFiltrados = useMemo(() => {
    return servicos.filter((s) => {
      if (categoriaAtiva !== "TODAS" && s.categoria !== categoriaAtiva) {
        return false;
      }
      if (somenteDestaques && !s.destaque) {
        return false;
      }
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        const matchTitulo = s.titulo.toLowerCase().includes(termo);
        const matchId = s.id.toLowerCase().includes(termo);
        const matchDesc = s.descricao.toLowerCase().includes(termo);
        const matchLc116 = s.lc116?.toLowerCase().includes(termo);
        const matchTags = s.tags?.some((t) => t.toLowerCase().includes(termo));
        if (!matchTitulo && !matchId && !matchDesc && !matchLc116 && !matchTags) {
          return false;
        }
      }
      return true;
    });
  }, [servicos, categoriaAtiva, somenteDestaques, busca]);

  // Estatísticas / KPIs
  const kpis = useMemo(() => {
    const total = servicos.length;
    const somaPrecos = servicos.reduce((acc, s) => acc + (s.preco || 0), 0);
    const precoMedio = total > 0 ? somaPrecos / total : 0;
    const totalDestaques = servicos.filter((s) => s.destaque).length;
    const totalPopulares = servicos.filter((s) => s.popular).length;
    return { total, precoMedio, totalDestaques, totalPopulares };
  }, [servicos]);

  // Abrir Modal de Alterar Valor Rápido
  const abrirAlterarValor = (srv: ServicoResolve) => {
    setModalAlterarValor(srv);
    setValorRapidoInput(srv.preco);
    setTipoPrecoRapido(srv.tipoPreco);
    setMotivoRapidoInput("Revisão de tabela de mão de obra TGA");
    setResponsavelRapidoInput("Diretoria Comercial");
  };

  // Salvar Alteração Rápida de Valor
  const salvarAlteracaoValorRapida = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAlterarValor) return;
    if (valorRapidoInput <= 0) {
      alert("Por favor, informe um valor positivo.");
      return;
    }
    const novos = alterarValorServico(
      modalAlterarValor.id,
      valorRapidoInput,
      tipoPrecoRapido,
      responsavelRapidoInput || "Diretoria Comercial",
      motivoRapidoInput || "Revisão de tabela no ERP",
    );
    setServicos(novos);
    onNotificar?.(
      `Preço do serviço "${modalAlterarValor.titulo}" alterado com sucesso para ${reais(valorRapidoInput)}!`,
    );
    setModalAlterarValor(null);
  };

  // Abrir Modal de Novo Serviço
  const abrirNovoServico = () => {
    const proximoId = `srv-${String(servicos.length + 1).padStart(3, "0")}`;
    setServicoEmEdicao(null);
    setFormId(proximoId);
    setFormTitulo("");
    setFormCategoria("eletrica");
    setFormCategoriaNome("Elétrica Predial 220V");
    setFormDescricao("");
    setFormPreco(140);
    setFormTipoPreco("fixo");
    setFormTempoEstimado("1h");
    setFormGarantiaDias(90);
    setFormInclusoTexto(
      "Mão de obra especializada com certificação NR-10\nTeste com multímetro digital e conferência de aterramento\nGarantia 90 dias",
    );
    setFormLc116("14.01");
    setFormCnae("4321-5/00");
    setFormCfop("5.933");
    setFormIssqn(2.0);
    setFormDestaque(false);
    setFormPopular(false);
    setFormMateriaisSugeridosTexto("MAT-001, MAT-003");
    setModalEdicaoAberto(true);
  };

  // Abrir Modal de Edição Completa
  const abrirEditarServico = (srv: ServicoResolve) => {
    setServicoEmEdicao(srv);
    setFormId(srv.id);
    setFormTitulo(srv.titulo);
    setFormCategoria(srv.categoria);
    setFormCategoriaNome(srv.categoriaNome);
    setFormDescricao(srv.descricao);
    setFormPreco(srv.preco);
    setFormTipoPreco(srv.tipoPreco);
    setFormTempoEstimado(srv.tempoEstimado);
    setFormGarantiaDias(srv.garantiaDias || 90);
    setFormInclusoTexto(srv.incluso ? srv.incluso.join("\n") : "");
    setFormLc116(srv.lc116 || "14.01");
    setFormCnae(srv.cnae || "4321-5/00");
    setFormCfop(srv.cfop || "5.933");
    setFormIssqn(srv.issqn || 2.0);
    setFormDestaque(Boolean(srv.destaque));
    setFormPopular(Boolean(srv.popular));
    setFormMateriaisSugeridosTexto(srv.materiaisSugeridos ? srv.materiaisSugeridos.join(", ") : "");
    setModalEdicaoAberto(true);
  };

  // Salvar Formulário Completo
  const salvarEdicaoCompleta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitulo.trim()) {
      alert("Por favor, preencha o título do serviço.");
      return;
    }
    const itensInclusos = formInclusoTexto
      .split("\n")
      .map((it) => it.trim())
      .filter(Boolean);

    const listaMateriais = formMateriaisSugeridosTexto
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const servicoFinal: ServicoResolve = {
      id: formId,
      titulo: formTitulo.trim(),
      categoria: formCategoria,
      categoriaNome: formCategoriaNome,
      descricao: formDescricao.trim() || "Serviço executado por técnicos certificados do Resolve Guimarães.",
      preco: Number(formPreco),
      tipoPreco: formTipoPreco,
      tempoEstimado: formTempoEstimado.trim() || "1h",
      garantiaDias: Number(formGarantiaDias) || 90,
      incluso: itensInclusos.length > 0 ? itensInclusos : ["Garantia formal de 90 dias", "Técnicos certificados"],
      lc116: formLc116.trim() || "14.01",
      cnae: formCnae.trim() || "4321-5/00",
      cfop: formCfop.trim() || "5.933",
      issqn: Number(formIssqn) || 2.0,
      destaque: formDestaque,
      popular: formPopular,
      status: "ATIVO",
      materiaisSugeridos: listaMateriais.length > 0 ? listaMateriais : undefined,
    };

    const novos = salvarOuCriarServico(servicoFinal);
    setServicos(novos);
    onNotificar?.(
      servicoEmEdicao
        ? `Serviço "${servicoFinal.titulo}" atualizado com sucesso!`
        : `Novo serviço "${servicoFinal.titulo}" cadastrado com sucesso!`,
    );
    setModalEdicaoAberto(false);
  };

  // Excluir Serviço
  const confirmarExclusao = () => {
    if (!modalExclusao) return;
    const novos = excluirServicoCatalogo(modalExclusao.id);
    setServicos(novos);
    onNotificar?.(`Serviço "${modalExclusao.titulo}" excluído com sucesso.`);
    setModalExclusao(null);
  };

  // Aplicar Reajuste em Lote
  const aplicarReajusteEmLote = (e: React.FormEvent) => {
    e.preventDefault();
    if (percentualReajuste === 0) {
      alert("Informe um percentual diferente de zero.");
      return;
    }
    const novos = reajustarPrecosLote(percentualReajuste, categoriaReajuste);
    setServicos(novos);
    onNotificar?.(
      `Reajuste de ${percentualReajuste > 0 ? "+" : ""}${percentualReajuste}% aplicado com sucesso para ${
        categoriaReajuste === "TODAS" ? "todos os serviços" : categoriaReajuste
      }!`,
    );
    setModalReajusteLote(false);
  };

  // Restaurar Catálogo Padrão
  const handleRestaurarPadrao = () => {
    if (
      window.confirm(
        "Deseja restaurar a tabela oficial com os 47 serviços homologados de Tangará da Serra? Alterações manuais não salvas serão revertidas.",
      )
    ) {
      const padrao = restaurarServicosPadrao();
      setServicos(padrao);
      onNotificar?.("Tabela oficial de serviços de Tangará da Serra restaurada com sucesso!");
    }
  };

  // Exportar Tabela para CSV
  const exportarCSV = () => {
    const cabecalho = "ID;TITULO;CATEGORIA;PRECO;TIPO_PRECO;TEMPO_ESTIMADO;LC116;ISSQN;CNAE;CFOP;DESTAQUE\n";
    const linhas = servicos
      .map(
        (s) =>
          `"${s.id}";"${s.titulo.replace(/"/g, '""')}";"${s.categoriaNome}";"${s.preco.toFixed(2)}";"${s.tipoPreco}";"${s.tempoEstimado}";"${s.lc116 || "14.01"}";"${s.issqn || 2.0}";"${s.cnae || ""}";"${s.cfop || "5.933"}";"${s.destaque ? "SIM" : "NAO"}"`,
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${cabecalho}${linhas}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tabela_servicos_resolve_tangara_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotificar?.("Tabela de serviços exportada para CSV com sucesso!");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO DO MÓDULO DE SERVIÇOS & PREÇOS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
          background: "#ffffff",
          padding: "20px 24px",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.05em",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Wrench size={13} />
              RESOLVE GUIMARÃES · ERP
            </span>
            <span
              style={{
                background: "#f0fdf4",
                color: "#16a34a",
                padding: "4px 8px",
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
                border: "1px solid #bbf7d0",
              }}
            >
              TANGARÁ DA SERRA - MT
            </span>
          </div>
          <h2 style={{ fontSize: 22, fontWeight: 900, margin: "0 0 6px", color: "#0f172a" }}>
            Cadastro de Serviços & Tabela de Preços (Mão de Obra)
          </h2>
          <p style={{ margin: 0, color: "#64748b", fontSize: 13, maxWidth: 780 }}>
            Gerencie valores, adicione novos serviços, edite dados fiscais municipais (ISSQN 2% TGA, LC 116/03), exclua
            ou aplique reajustes em lote. As alterações refletem instantaneamente na <strong>Loja Pública</strong> e no
            App do Técnico via sincronização por evento interno.
          </p>

          {/* ATALHOS RÁPIDOS ENTRE SERVIÇOS E MATERIAIS */}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            <button
              type="button"
              onClick={() => setModoVisao("homologados")}
              style={{
                background: modoVisao === "homologados" ? "#0284c7" : "#f1f5f9",
                color: modoVisao === "homologados" ? "#ffffff" : "#475569",
                border: modoVisao === "homologados" ? "none" : "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Wrench size={13} />
              Serviços Homologados TGA ({servicos.length})
            </button>
            <button
              type="button"
              onClick={() => setModoVisao("acervo_completo")}
              style={{
                background: modoVisao === "acervo_completo" ? "#091e3a" : "#f1f5f9",
                color: modoVisao === "acervo_completo" ? "#ffffff" : "#475569",
                border: modoVisao === "acervo_completo" ? "none" : "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Sparkles size={13} color={modoVisao === "acervo_completo" ? "#38bdf8" : "#f59e0b"} />
              Acervo Completo SINAPI & Obras MT (7.501 Itens)
            </button>
            {onNavegarParaMateriais && (
              <button
                type="button"
                onClick={onNavegarParaMateriais}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Boxes size={13} />
                Ir para Almoxarifado & Materiais ➔
              </button>
            )}
          </div>
        </div>

        {/* BOTÕES DE AÇÃO SUPERIORES */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setModalReajusteLote(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Percent size={15} color="#0284c7" />
            Reajuste em Lote (%)
          </button>

          <button
            type="button"
            onClick={exportarCSV}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Download size={15} />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={handleRestaurarPadrao}
            title="Restaurar tabela padrão homologada"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              color: "#64748b",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCw size={15} />
            Restaurar
          </button>

          <button
            type="button"
            onClick={abrirNovoServico}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#0284c7",
              border: "none",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Plus size={16} />
            Novo Serviço (+)
          </button>
        </div>
      </div>

      {modoVisao === "acervo_completo" ? (
        <PainelCatalogoGeralObrasErpKytto
          onNotificar={onNotificar}
          onVoltarParaHomologados={() => setModoVisao("homologados")}
        />
      ) : (
        <>
          {/* CARDS DE KPIS DA TABELA DE SERVIÇOS */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>SERVIÇOS CADASTRADOS</span>
                <Wrench size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{kpis.total}</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Catálogo homologado em Tangará da Serra</span>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>TICKET MÉDIO MÃO DE OBRA</span>
                <DollarSign size={18} color="#16a34a" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#16a34a" }}>{reais(kpis.precoMedio)}</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Valor médio dos serviços cadastrados</span>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>DESTAQUES NA LOJA PÚBLICA</span>
                <Sparkles size={18} color="#f59e0b" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{kpis.totalDestaques} serviços</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Exibidos na vitrine de agendamento online</span>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ISSQN MUNICIPAL TGA</span>
                <FileCheck size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>2,00%</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Lei Complementar 116/03 · CFOP 5.933</span>
            </div>
          </div>

          {/* FILTROS E BUSCA */}
          <div
            style={{
              background: "#ffffff",
              padding: "16px 20px",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              {/* Input de Busca */}
              <div style={{ position: "relative", flex: "1 1 280px" }}>
                <Search
                  size={16}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    color: "#94a3b8",
                  }}
                />
                <input
                  type="text"
                  placeholder="Buscar serviço por nome, código (srv-...), LC 116 ou descrição..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px 9px 36px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    style={{
                      position: "absolute",
                      right: 10,
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "#94a3b8",
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Toggle de Destaques */}
              <button
                type="button"
                onClick={() => setSomenteDestaques(!somenteDestaques)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: somenteDestaques ? "#fef3c7" : "#f1f5f9",
                  border: `1px solid ${somenteDestaques ? "#fde047" : "#cbd5e1"}`,
                  color: somenteDestaques ? "#b45309" : "#475569",
                  padding: "9px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <Sparkles size={14} />
                {somenteDestaques ? "Filtrado: Apenas Destaques" : "Filtrar: Destaques"}
              </button>
            </div>

            {/* Pílulas de Categoria */}
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {CATEGORIAS_FILTRO.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoriaAtiva(cat.id)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: categoriaAtiva === cat.id ? 800 : 600,
                    background: categoriaAtiva === cat.id ? "#0284c7" : "#f8fafc",
                    color: categoriaAtiva === cat.id ? "#ffffff" : "#64748b",
                    border: `1px solid ${categoriaAtiva === cat.id ? "#0284c7" : "#e2e8f0"}`,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s ease",
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* TABELA DE SERVIÇOS & PREÇOS */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                    <th style={{ padding: "12px 16px" }}>CÓDIGO / SERVIÇO</th>
                    <th style={{ padding: "12px 16px" }}>CATEGORIA</th>
                    <th style={{ padding: "12px 16px" }}>DADOS FISCAIS TGA</th>
                    <th style={{ padding: "12px 16px" }}>VALOR / PREÇO</th>
                    <th style={{ padding: "12px 16px" }}>TEMPO ESTIMADO</th>
                    <th style={{ padding: "12px 16px" }}>STATUS VITRINE</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>AÇÕES</th>
                  </tr>
                </thead>
                <tbody>
                  {servicosFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: "36px 16px", textAlign: "center", color: "#94a3b8" }}>
                        Nenhum serviço encontrado para o filtro aplicado.
                      </td>
                    </tr>
                  ) : (
                    servicosFiltrados.map((srv) => {
                      const catConfig = CATEGORIAS_FILTRO.find((c) => c.id === srv.categoria) || {
                        cor: { bg: "#f1f5f9", text: "#475569" },
                        label: srv.categoriaNome || srv.categoria,
                      };

                      return (
                        <tr key={srv.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          {/* CÓDIGO / SERVIÇO */}
                          <td style={{ padding: "12px 16px", maxWidth: 320 }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <span style={{ fontWeight: 800, color: "#0f172a" }}>{srv.titulo}</span>
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 6,
                                  fontSize: 11,
                                  color: "#64748b",
                                }}
                              >
                                <span style={{ fontWeight: 700, color: "#0284c7" }}>{srv.id}</span>
                                <span>•</span>
                                <span>Garantia: {srv.garantiaDias || 90} dias</span>
                              </div>
                              <span
                                style={{
                                  fontSize: 11,
                                  color: "#64748b",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  maxWidth: 300,
                                }}
                              >
                                {srv.descricao}
                              </span>
                            </div>
                          </td>

                          {/* CATEGORIA */}
                          <td style={{ padding: "12px 16px" }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 800,
                                padding: "3px 8px",
                                borderRadius: 4,
                                background: catConfig.cor.bg,
                                color: catConfig.cor.text,
                                display: "inline-block",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {srv.categoriaNome || catConfig.label}
                            </span>
                          </td>

                          {/* DADOS FISCAIS TGA */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                <span style={{ color: "#64748b", fontWeight: 600 }}>LC 116:</span>
                                <span style={{ fontWeight: 700, color: "#0f172a", fontFamily: "monospace" }}>
                                  {srv.lc116 || "14.01"}
                                </span>
                              </div>
                              <span style={{ color: "#16a34a", fontWeight: 700 }}>ISSQN TGA: {srv.issqn || 2.0}%</span>
                              <span style={{ color: "#64748b" }}>CFOP: {srv.cfop || "5.933"}</span>
                              {srv.materiaisSugeridos && srv.materiaisSugeridos.length > 0 && (
                                <span
                                  style={{
                                    color: "#0284c7",
                                    fontWeight: 700,
                                    background: "#f0f9ff",
                                    border: "1px solid #FED7AA",
                                    borderRadius: 4,
                                    padding: "1px 4px",
                                    width: "fit-content",
                                    fontSize: 10,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 3,
                                  }}
                                  title={`Materiais do Almoxarifado sugeridos: ${srv.materiaisSugeridos.join(", ")}`}
                                >
                                  <Boxes size={10} /> {srv.materiaisSugeridos.length} insumos viatura
                                </span>
                              )}
                            </div>
                          </td>

                          {/* VALOR / PREÇO + BOTÃO RÁPIDO ALTERAR */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                              <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                                <span style={{ fontWeight: 900, color: "#16a34a", fontSize: 15 }}>
                                  {reais(srv.preco)}
                                </span>
                                <span style={{ fontSize: 10, color: "#64748b", fontWeight: 600 }}>
                                  {srv.tipoPreco === "a_partir"
                                    ? "(a partir)"
                                    : srv.tipoPreco === "hora"
                                      ? "/hora"
                                      : srv.tipoPreco === "diaria"
                                        ? "/diária"
                                        : srv.tipoPreco === "m2"
                                          ? "/m²"
                                          : "(fixo)"}
                                </span>
                              </div>

                              {/* BOTÃO ALTERAR VALOR RÁPIDO */}
                              <button
                                type="button"
                                onClick={() => abrirAlterarValor(srv)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  color: "#15803d",
                                  padding: "2px 8px",
                                  borderRadius: 4,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                  width: "fit-content",
                                }}
                              >
                                <DollarSign size={12} />
                                Alterar Valor
                              </button>
                            </div>
                          </td>

                          {/* TEMPO ESTIMADO */}
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{ fontWeight: 700, color: "#0f172a" }}>{srv.tempoEstimado}</span>
                          </td>

                          {/* STATUS VITRINE */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                  background: "#dcfce7",
                                  color: "#16a34a",
                                  display: "inline-block",
                                  width: "fit-content",
                                }}
                              >
                                ATIVO NA LOJA
                              </span>
                              {srv.destaque && (
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: "2px 6px",
                                    borderRadius: 4,
                                    background: "#fef3c7",
                                    color: "#b45309",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 3,
                                    width: "fit-content",
                                  }}
                                >
                                  <Sparkles size={10} />
                                  DESTAQUE
                                </span>
                              )}
                            </div>
                          </td>

                          {/* AÇÕES (ALTERAR VALOR / EDITAR / EXCLUIR) */}
                          <td style={{ padding: "12px 16px", textAlign: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => abrirAlterarValor(srv)}
                                title="Alterar valor / preço deste serviço"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  borderRadius: 6,
                                  color: "#16a34a",
                                  cursor: "pointer",
                                }}
                              >
                                <DollarSign size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setModalHistoricoServico(srv)}
                                title="Histórico de auditoria e alterações de preços"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#eff6ff",
                                  border: "1px solid #bfdbfe",
                                  borderRadius: 6,
                                  color: "#2563eb",
                                  cursor: "pointer",
                                }}
                              >
                                <History size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => abrirEditarServico(srv)}
                                title="Editar serviço e dados fiscais completos"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 6,
                                  color: "#0284c7",
                                  cursor: "pointer",
                                }}
                              >
                                <Edit size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setModalExclusao(srv)}
                                title="Excluir este serviço"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#fef2f2",
                                  border: "1px solid #fecaca",
                                  borderRadius: 6,
                                  color: "#dc2626",
                                  cursor: "pointer",
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ALTERAR VALOR / PREÇO RÁPIDO                                      */}
      {/* ========================================================================= */}
      {modalAlterarValor && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#dcfce7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#16a34a",
                  }}
                >
                  <DollarSign size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Alterar Valor do Serviço
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Código: {modalAlterarValor.id}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalAlterarValor(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={salvarAlteracaoValorRapida}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Serviço Selecionado
                </label>
                <div
                  style={{
                    background: "#f1f5f9",
                    padding: "10px 12px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  {modalAlterarValor.titulo}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Novo Valor (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    value={valorRapidoInput}
                    onChange={(e) => setValorRapidoInput(Number(e.target.value))}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "2px solid #0284c7",
                      fontSize: 16,
                      fontWeight: 800,
                      color: "#0f172a",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo de Cobrança
                  </label>
                  <select
                    value={tipoPrecoRapido}
                    onChange={(e) => setTipoPrecoRapido(e.target.value as ServicoResolve["tipoPreco"])}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 12px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 600,
                      outline: "none",
                      background: "#ffffff",
                    }}
                  >
                    <option value="fixo">Preço Fixo</option>
                    <option value="a_partir">A partir de</option>
                    <option value="hora">Por Hora</option>
                    <option value="diaria">Por Diária</option>
                    <option value="m2">Por m²</option>
                  </select>
                </div>
              </div>

              {/* Motivo e Responsável pelo Reajuste */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Motivo da Alteração
                  </label>
                  <input
                    type="text"
                    value={motivoRapidoInput}
                    onChange={(e) => setMotivoRapidoInput(e.target.value)}
                    placeholder="Ex: Reajuste anual combustíveis, correção de margem..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                      color: "#0f172a",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Responsável / Autorizante
                  </label>
                  <input
                    type="text"
                    value={responsavelRapidoInput}
                    onChange={(e) => setResponsavelRapidoInput(e.target.value)}
                    placeholder="Ex: Diretoria Comercial"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 10px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                      color: "#0f172a",
                      outline: "none",
                    }}
                  />
                </div>
              </div>

              {/* Decomposição Tributária Oficial Tangará da Serra */}
              {(() => {
                const trib = decomporTributosMaoDeObra(valorRapidoInput, modalAlterarValor.issqn || 2.0);
                return (
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: 10,
                      padding: "12px 14px",
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      flexDirection: "column",
                      gap: 6,
                      fontSize: 12,
                    }}
                  >
                    <div
                      style={{
                        fontWeight: 800,
                        color: "#0f172a",
                        display: "flex",
                        justifyContent: "space-between",
                        borderBottom: "1px solid #e2e8f0",
                        paddingBottom: 4,
                      }}
                    >
                      <span>Decomposição Tributária & Financeira (TGA)</span>
                      <span style={{ color: "#0284c7" }}>LC 116 / CFOP 5.933</span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>ISSQN Municipal TGA (2,00%):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.issqn)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>PIS / COFINS / CSLL (4,65% federal):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.pisCofinsCsll)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>IRRF PJ (1,50%):</span>
                      <strong style={{ color: "#0f172a" }}>{reais(trib.irrfPj)}</strong>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: "1px dashed #cbd5e1",
                        paddingTop: 4,
                      }}
                    >
                      <span style={{ color: "#16a34a", fontWeight: 700 }}>Margem Líquida Estimada:</span>
                      <strong style={{ color: "#16a34a" }}>
                        {reais(trib.liquidoAproximado)} (
                        {((trib.liquidoAproximado / (valorRapidoInput || 1)) * 100).toFixed(1)}%)
                      </strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Pix à Vista (-5% desconto):</span>
                      <strong style={{ color: "#16a34a" }}>{reais(trib.descontoPix)}</strong>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "#64748b" }}>Parcelamento no Cartão (até 12x):</span>
                      <span style={{ color: "#0f172a", fontWeight: 600 }}>12x de {reais(trib.parcelaCartao12x)}</span>
                    </div>
                  </div>
                );
              })()}

              {/* Materiais Vinculados da Viatura */}
              {modalAlterarValor.materiaisSugeridos && modalAlterarValor.materiaisSugeridos.length > 0 && (
                <div
                  style={{
                    background: "#f0f9ff",
                    borderRadius: 8,
                    padding: "10px 12px",
                    border: "1px solid #FED7AA",
                    fontSize: 12,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 700,
                      color: "#0369a1",
                      marginBottom: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Boxes size={13} /> Insumos do Almoxarifado sugeridos para as viaturas:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {modalAlterarValor.materiaisSugeridos.map((cod) => (
                      <span
                        key={cod}
                        style={{
                          background: "#ffffff",
                          padding: "2px 8px",
                          borderRadius: 4,
                          border: "1px solid #93c5fd",
                          fontWeight: 700,
                          color: "#1e40af",
                          fontSize: 11,
                        }}
                      >
                        {cod}
                      </span>
                    ))}
                    {onNavegarParaMateriais && (
                      <button
                        type="button"
                        onClick={() => {
                          setModalAlterarValor(null);
                          onNavegarParaMateriais();
                        }}
                        style={{
                          background: "#0284c7",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: 4,
                          padding: "2px 8px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Abrir Almoxarifado →
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Histórico Recente de Alterações */}
              {modalAlterarValor.historicoPrecos && modalAlterarValor.historicoPrecos.length > 0 && (
                <div
                  style={{
                    background: "#fffbeb",
                    borderRadius: 8,
                    padding: "10px 12px",
                    border: "1px solid #fef3c7",
                    fontSize: 11,
                  }}
                >
                  <div
                    style={{
                      fontWeight: 800,
                      color: "#92400e",
                      marginBottom: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <History size={13} /> Histórico de Alterações Recentes:
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    {modalAlterarValor.historicoPrecos.slice(0, 3).map((hist) => (
                      <div
                        key={`${hist.data}-${hist.novoPreco}-${hist.responsavel}`}
                        style={{ display: "flex", justifyContent: "space-between", color: "#78350f" }}
                      >
                        <span>
                          {hist.data}: {reais(hist.precoAnterior)} → <strong>{reais(hist.novoPreco)}</strong> (
                          {hist.responsavel})
                        </span>
                        <span style={{ fontSize: 10, color: "#a16207" }}>{hist.motivo}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalAlterarValor(null)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Save size={15} />
                  Salvar Novo Valor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDIÇÃO COMPLETA / NOVO SERVIÇO                                   */}
      {/* ========================================================================= */}
      {modalEdicaoAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 640,
              width: "100%",
              maxHeight: "90vh",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#FFF7ED",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284c7",
                  }}
                >
                  <Edit size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    {servicoEmEdicao ? "Editar Cadastro de Serviço" : "Cadastrar Novo Serviço"}
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {servicoEmEdicao ? `Código: ${servicoEmEdicao.id}` : "Inclusão no catálogo de Tangará da Serra"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalEdicaoAberto(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={salvarEdicaoCompleta}
              style={{
                padding: 20,
                display: "flex",
                flexDirection: "column",
                gap: 14,
                overflowY: "auto",
              }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Código / ID
                  </label>
                  <input
                    type="text"
                    required
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontFamily: "monospace",
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <select
                    value={formCategoria}
                    onChange={(e) => {
                      const novaCat = e.target.value as CategoriaResolve;
                      setFormCategoria(novaCat);
                      const opt = CATEGORIAS_FILTRO.find((c) => c.id === novaCat);
                      if (opt) setFormCategoriaNome(opt.label);
                    }}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {CATEGORIAS_FILTRO.filter((c) => c.id !== "TODAS").map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Título Completo do Serviço *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Instalação Completa de Chuveiro 220V com Teste de Aterramento"
                  value={formTitulo}
                  onChange={(e) => setFormTitulo(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 700,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Descrição Detalhada do Serviço
                </label>
                <textarea
                  rows={2}
                  placeholder="Descreva o que o técnico executa no local..."
                  value={formDescricao}
                  onChange={(e) => setFormDescricao(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Preço (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    value={formPreco}
                    onChange={(e) => setFormPreco(Number(e.target.value))}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #16a34a",
                      fontSize: 14,
                      fontWeight: 800,
                      color: "#16a34a",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo de Preço
                  </label>
                  <select
                    value={formTipoPreco}
                    onChange={(e) => setFormTipoPreco(e.target.value as ServicoResolve["tipoPreco"])}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="fixo">Fixo</option>
                    <option value="a_partir">A partir de</option>
                    <option value="hora">Por Hora</option>
                    <option value="diaria">Por Diária</option>
                    <option value="m2">Por m²</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tempo Estimado
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: 1h 30min"
                    value={formTempoEstimado}
                    onChange={(e) => setFormTempoEstimado(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* DADOS FISCAIS SEFAZ-MT / TANGARÁ DA SERRA */}
              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: 12,
                  border: "1px solid #e2e8f0",
                }}
              >
                <span
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 800,
                    color: "#0284c7",
                    marginBottom: 8,
                    letterSpacing: "0.05em",
                  }}
                >
                  DADOS FISCAIS · SEFAZ-MT & PREFEITURA DE TANGARÁ DA SERRA
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 8 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 2 }}
                    >
                      Item LC 116/03
                    </label>
                    <input
                      type="text"
                      value={formLc116}
                      onChange={(e) => setFormLc116(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 11,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 2 }}
                    >
                      ISSQN TGA (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formIssqn}
                      onChange={(e) => setFormIssqn(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 11,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 2 }}
                    >
                      CNAE Serviço
                    </label>
                    <input
                      type="text"
                      value={formCnae}
                      onChange={(e) => setFormCnae(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 11,
                      }}
                    />
                  </div>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 10, fontWeight: 700, color: "#64748b", marginBottom: 2 }}
                    >
                      CFOP Mão de Obra
                    </label>
                    <input
                      type="text"
                      value={formCfop}
                      onChange={(e) => setFormCfop(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 11,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Itens Inclusos (1 por linha)
                </label>
                <textarea
                  rows={3}
                  value={formInclusoTexto}
                  onChange={(e) => setFormInclusoTexto(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  <input type="checkbox" checked={formDestaque} onChange={(e) => setFormDestaque(e.target.checked)} />
                  Destaque na Loja Pública
                </label>
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#334155",
                    cursor: "pointer",
                  }}
                >
                  <input type="checkbox" checked={formPopular} onChange={(e) => setFormPopular(e.target.checked)} />
                  Serviço Mais Popular / Mais Pedido
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalEdicaoAberto(false)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Save size={15} />
                  {servicoEmEdicao ? "Salvar Alterações" : "Cadastrar Serviço"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: EXCLUSÃO DE SERVIÇO                                              */}
      {/* ========================================================================= */}
      {modalExclusao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 440,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#fef2f2",
                borderBottom: "1px solid #fee2e2",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "#fee2e2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#dc2626",
                }}
              >
                <AlertTriangle size={18} />
              </div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#991b1b" }}>Excluir Serviço</h3>
            </div>

            <div style={{ padding: 20 }}>
              <p style={{ margin: "0 0 12px", fontSize: 13, color: "#334155" }}>
                Tem certeza de que deseja excluir o seguinte serviço do catálogo do ERP e da Loja Pública?
              </p>
              <div
                style={{
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                  marginBottom: 16,
                }}
              >
                <strong style={{ display: "block", color: "#0f172a", fontSize: 14 }}>{modalExclusao.titulo}</strong>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  Código: {modalExclusao.id} • Valor: {reais(modalExclusao.preco)}
                </span>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "#dc2626" }}>
                Atenção: Essa ação removerá o serviço imediatamente do agendamento autônomo online.
              </p>
            </div>

            <div
              style={{
                padding: "12px 20px",
                background: "#f8fafc",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "flex-end",
                gap: 10,
              }}
            >
              <button
                type="button"
                onClick={() => setModalExclusao(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                style={{
                  padding: "8px 18px",
                  borderRadius: 6,
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Trash2 size={14} />
                Excluir Definitivamente
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: REAJUSTE EM LOTE (%)                                             */}
      {/* ========================================================================= */}
      {modalReajusteLote && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 460,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#FFF7ED",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284c7",
                  }}
                >
                  <Percent size={18} />
                </div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  Reajuste de Preços em Lote
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalReajusteLote(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={aplicarReajusteEmLote}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>
                Aplique um reajuste percentual para cobrir dissídio coletivo, inflação regional de Tangará da Serra ou
                atualização tarifária.
              </p>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Categoria Alvo
                </label>
                <select
                  value={categoriaReajuste}
                  onChange={(e) => setCategoriaReajuste(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {CATEGORIAS_FILTRO.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Percentual de Reajuste (%)
                </label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={percentualReajuste}
                    onChange={(e) => setPercentualReajuste(Number(e.target.value))}
                    style={{
                      flex: 1,
                      boxSizing: "border-box",
                      padding: "9px 12px",
                      borderRadius: 6,
                      border: "2px solid #0284c7",
                      fontSize: 16,
                      fontWeight: 800,
                      outline: "none",
                    }}
                  />
                  <div style={{ display: "flex", gap: 4 }}>
                    {[5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPercentualReajuste(pct)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#f1f5f9",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        +{pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalReajusteLote(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Save size={14} />
                  Aplicar Reajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL 5: HISTÓRICO DE AUDITORIA E ALTERAÇÕES DE PREÇOS                    */}
      {/* ========================================================================= */}
      {modalHistoricoServico && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 580,
              width: "100%",
              maxHeight: "85vh",
              overflowY: "auto",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#eff6ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#2563eb",
                  }}
                >
                  <History size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Histórico de Auditoria de Preços
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {modalHistoricoServico.id} · {modalHistoricoServico.titulo}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalHistoricoServico(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <div
                style={{
                  background: "#f1f5f9",
                  padding: "12px 16px",
                  borderRadius: 8,
                  marginBottom: 16,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Preço Vigente Atual</span>
                  <span style={{ fontSize: 20, fontWeight: 900, color: "#16a34a" }}>
                    {reais(modalHistoricoServico.preco)}
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: 11, color: "#64748b", display: "block" }}>Tributação Municipal</span>
                  <span style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                    ISSQN {modalHistoricoServico.issqn || 2.0}% (TGA)
                  </span>
                </div>
              </div>

              <h4 style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 12 }}>
                Linha do Tempo de Alterações
              </h4>

              {modalHistoricoServico.historicoPrecos && modalHistoricoServico.historicoPrecos.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {modalHistoricoServico.historicoPrecos.map((hist) => {
                    const diff = hist.novoPreco - hist.precoAnterior;
                    const diffPercent = hist.precoAnterior > 0 ? ((diff / hist.precoAnterior) * 100).toFixed(1) : "0";
                    return (
                      <div
                        key={`${hist.data}-${hist.novoPreco}-${hist.responsavel}`}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: 8,
                          padding: "12px 14px",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{hist.data}</span>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: 4,
                              background: diff >= 0 ? "#dcfce7" : "#fee2e2",
                              color: diff >= 0 ? "#16a34a" : "#dc2626",
                            }}
                          >
                            {diff >= 0 ? `+${diffPercent}%` : `${diffPercent}%`}
                          </span>
                        </div>

                        <div style={{ display: "flex", alignItems: "baseline", gap: 8, fontSize: 14 }}>
                          <span style={{ color: "#64748b", textDecoration: "line-through" }}>
                            {reais(hist.precoAnterior)}
                          </span>
                          <span style={{ fontWeight: 900, color: "#0f172a" }}>→ {reais(hist.novoPreco)}</span>
                        </div>

                        <div
                          style={{
                            fontSize: 11,
                            color: "#64748b",
                            marginTop: 2,
                            display: "flex",
                            justifyContent: "space-between",
                          }}
                        >
                          <span>
                            <strong>Responsável:</strong> {hist.responsavel}
                          </span>
                          <span>
                            <strong>Motivo:</strong> {hist.motivo || "Ajuste operacional"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "24px 0", color: "#64748b", fontSize: 13 }}>
                  <History size={32} color="#cbd5e1" style={{ marginBottom: 8 }} />
                  <p style={{ margin: 0 }}>Nenhuma alteração registrada após a homologação inicial deste serviço.</p>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
                <button
                  type="button"
                  onClick={() => setModalHistoricoServico(null)}
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    background: "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Fechar Histórico
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
