import { Ban, Copy, Download, Eye, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type ContextoCatalogoErp,
  type DadosItemCatalogo,
  type FiscalItemCatalogo,
  type ItemCatalogoErp,
  novoItemCatalogo,
  type RespostaCatalogoErp,
  type StatusItemCatalogo,
  type TipoItemCatalogo,
} from "../../../api/src/erp-catalogo-modelo.ts";
import { fetchAutenticado } from "../lib/api";
import {
  cloneDadosItemCatalogo,
  type FiltroEstoqueCatalogo,
  type FiltroFiscalCatalogo,
  filtrarItensCatalogoErp,
  gerarCsvCatalogoErp,
  prepararDuplicacaoItemCatalogo,
} from "./PainelCatalogoItensErp.helpers";
import "./PainelCatalogoItensErp.css";

interface PainelCatalogoItensErpProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

type AbaFormulario = "gerais" | "comercial" | "caracteristicas" | "fiscal" | "loja";
type ErroFormulario = Record<string, string>;
type ModalFormulario = { tipo: "formulario"; item: ItemCatalogoErp | null; duplicadoDe?: string };
type ModalVisualizacao = { tipo: "visualizacao"; item: ItemCatalogoErp };
type ModalCatalogo = ModalFormulario | ModalVisualizacao;

type CampoProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  wide?: boolean;
  full?: boolean;
  children: ReactNode;
};

const ABAS_FORMULARIO: Array<{ id: AbaFormulario; label: string }> = [
  { id: "gerais", label: "Dados gerais" },
  { id: "comercial", label: "Comercial & Estoque" },
  { id: "caracteristicas", label: "Características & Serviço" },
  { id: "fiscal", label: "Fiscal & Tributário" },
  { id: "loja", label: "Loja & ERP" },
];

function Campo({ id, label, error, hint, wide, full, children }: CampoProps) {
  return (
    <div
      className={`catalogo-erp__field${wide ? " catalogo-erp__field--wide" : ""}${full ? " catalogo-erp__field--full" : ""}${error ? " catalogo-erp__field--invalid" : ""}`}
    >
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <small className="catalogo-erp__field-error" id={`${id}-erro`} role="alert">
          {error}
        </small>
      ) : hint ? (
        <small id={`${id}-ajuda`}>{hint}</small>
      ) : null}
    </div>
  );
}

function textoStatus(status: StatusItemCatalogo) {
  return status === "rascunho" ? "Rascunho" : status === "ativo" ? "Ativo" : "Inativo";
}

function textoTipo(tipo: TipoItemCatalogo) {
  return tipo === "servico" ? "Serviço" : tipo === "material" ? "Material" : "Produto";
}

function classeStatus(status: StatusItemCatalogo) {
  return status === "ativo"
    ? "catalogo-erp__badge catalogo-erp__badge--ativo"
    : status === "inativo"
      ? "catalogo-erp__badge catalogo-erp__badge--inativo"
      : "catalogo-erp__badge catalogo-erp__badge--rascunho";
}

function reais(valor: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor);
}

function dataCurta(valor: string) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : data.toLocaleDateString("pt-BR");
}

function numeroOuZero(valor: string) {
  return valor.trim() === "" ? 0 : Number(valor);
}

function numeroOuNulo(valor: string) {
  return valor.trim() === "" ? null : Number(valor);
}

async function lerResposta<T>(resposta: Response): Promise<T> {
  const corpo = (await resposta.json().catch(() => ({}))) as { erro?: string; error?: string; message?: string } & T;
  if (!resposta.ok) {
    throw new Error(
      corpo.erro ?? corpo.error ?? corpo.message ?? `Não foi possível concluir a operação (${resposta.status}).`,
    );
  }
  return corpo as T;
}

function emitirAtualizacaoCatalogo() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("catalogo-erp-atualizado"));
  }
}

function validarDados(dados: DadosItemCatalogo): ErroFormulario {
  const erros: ErroFormulario = {};
  if (!dados.nome.trim()) erros.nome = "Informe o nome do item.";
  if (!dados.unidade.trim()) erros.unidade = "Informe a unidade de venda.";

  // Rascunhos podem ser salvos incompletos. Os alertas abaixo só evitam publicar
  // um cadastro explicitamente ativo sem os dados fiscais mínimos para conferência.
  if (dados.status === "ativo") {
    if (!dados.fiscal.descricaoFiscal.trim())
      erros["fiscal.descricaoFiscal"] = "Informe a descrição fiscal antes de ativar.";
    if (dados.fiscal.documento !== "nfse" && !dados.fiscal.ncm.trim()) {
      erros["fiscal.ncm"] = "Informe o NCM ou mantenha o item como rascunho.";
    }
    if (dados.fiscal.documento === "nfse" && !dados.fiscal.codigoServicoLc116.trim()) {
      erros["fiscal.codigoServicoLc116"] = "Informe o código LC 116 ou mantenha o item como rascunho.";
    }
  }
  return erros;
}

function abaDoErro(campo: string): AbaFormulario {
  if (campo.startsWith("fiscal.")) return "fiscal";
  if (["preco", "custo", "controlarEstoque", "estoqueMinimo", "localEstoque"].includes(campo)) return "comercial";
  if (
    ["garantiaMeses", "duracaoMinutos", "pesoKg", "larguraCm", "alturaCm", "comprimentoCm", "caracteristicas"].includes(
      campo,
    )
  ) {
    return "caracteristicas";
  }
  if (["publicarLoja", "disponivelPdv", "status"].includes(campo)) return "loja";
  return "gerais";
}

export default function PainelCatalogoItensErp({ empresaAtivaId = "todas", exibirToast }: PainelCatalogoItensErpProps) {
  const aliasEmpresa = empresaAtivaId || "todas";
  const [contexto, setContexto] = useState<ContextoCatalogoErp | null>(null);
  const [itens, setItens] = useState<ItemCatalogoErp[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | TipoItemCatalogo>("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | StatusItemCatalogo>("todos");
  const [filtroFiscal, setFiltroFiscal] = useState<FiltroFiscalCatalogo>("todos");
  const [filtroEstoque, setFiltroEstoque] = useState<FiltroEstoqueCatalogo>("todos");
  const [modal, setModal] = useState<ModalCatalogo | null>(null);
  const [formDraft, setFormDraft] = useState<DadosItemCatalogo | null>(null);
  const [formOriginal, setFormOriginal] = useState("");
  const [abaFormulario, setAbaFormulario] = useState<AbaFormulario>("gerais");
  const [errosFormulario, setErrosFormulario] = useState<ErroFormulario>({});
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [acaoItemId, setAcaoItemId] = useState<string | null>(null);
  const [itemParaExcluir, setItemParaExcluir] = useState<ItemCatalogoErp | null>(null);
  const sequenciaRequisicao = useRef(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tentativa é o acionamento explícito de recarregar/tentar novamente.
  useEffect(() => {
    const sequencia = ++sequenciaRequisicao.current;
    const controlador = new AbortController();
    setCarregando(true);
    setErro(null);
    setItens([]);
    setContexto(null);
    setModal(null);
    setFormDraft(null);
    setErrosFormulario({});
    setErroFormulario(null);
    setItemParaExcluir(null);
    setSalvando(false);
    setAcaoItemId(null);

    const carregar = async () => {
      try {
        const resposta = await fetchAutenticado(`/api/erp/loja/catalogo?empresa=${encodeURIComponent(aliasEmpresa)}`, {
          signal: controlador.signal,
        });
        const corpo = await lerResposta<RespostaCatalogoErp>(resposta);
        if (controlador.signal.aborted || sequencia !== sequenciaRequisicao.current) return;
        setContexto({
          empresaId: corpo.empresaId,
          empresaNome: corpo.empresaNome,
          podeEditar: corpo.podeEditar,
          modo: corpo.modo,
        });
        setItens(Array.isArray(corpo.itens) ? corpo.itens : []);
      } catch (capturado) {
        if (controlador.signal.aborted || sequencia !== sequenciaRequisicao.current) return;
        setErro(capturado instanceof Error ? capturado.message : "Não foi possível carregar o catálogo desta empresa.");
      } finally {
        if (!controlador.signal.aborted && sequencia === sequenciaRequisicao.current) setCarregando(false);
      }
    };

    void carregar();
    return () => {
      controlador.abort();
      if (sequencia === sequenciaRequisicao.current) sequenciaRequisicao.current++;
    };
  }, [aliasEmpresa, tentativa]);

  const itensFiltrados = useMemo(
    () => filtrarItensCatalogoErp(itens, busca, filtroTipo, filtroStatus, filtroFiscal, filtroEstoque),
    [busca, filtroEstoque, filtroFiscal, filtroStatus, filtroTipo, itens],
  );

  const metricas = useMemo(() => {
    let ativos = 0;
    let comPendencias = 0;
    let estoqueCritico = 0;
    for (const item of itens) {
      if (item.status === "ativo") ativos++;
      if (item.pendenciasFiscais.length > 0) comPendencias++;
      if (item.tipo !== "servico" && item.estoqueAtual <= item.estoqueMinimo) estoqueCritico++;
    }
    return {
      total: itens.length,
      ativos,
      comPendencias,
      estoqueCritico,
    };
  }, [itens]);

  const podeEditar = contexto?.podeEditar === true;
  const formularioSujo = Boolean(formDraft && JSON.stringify(formDraft) !== formOriginal);

  const notificar = (mensagem: string) => exibirToast?.(mensagem);

  const exportarCsv = () => {
    if (itensFiltrados.length === 0) {
      notificar("Nenhum item para exportar com os filtros atuais.");
      return;
    }
    const csvContent = gerarCsvCatalogoErp(itensFiltrados);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `catalogo_erp_${aliasEmpresa || "empresa"}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notificar(`Exportação concluída: ${itensFiltrados.length} item(ns) em CSV.`);
  };

  const abrirNovo = () => {
    if (!podeEditar) return;
    const novo = novoItemCatalogo("produto");
    setModal({ tipo: "formulario", item: null });
    setFormDraft(novo);
    setFormOriginal(JSON.stringify(novo));
    setAbaFormulario("gerais");
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const abrirEdicao = (item: ItemCatalogoErp) => {
    if (!podeEditar) return;
    const dados = cloneDadosItemCatalogo(item);
    setModal({ tipo: "formulario", item });
    setFormDraft(dados);
    setFormOriginal(JSON.stringify(dados));
    setAbaFormulario("gerais");
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const abrirDuplicacao = (item: ItemCatalogoErp) => {
    if (!podeEditar || salvando || acaoItemId) return;
    const duplicado = prepararDuplicacaoItemCatalogo(item);
    setModal({ tipo: "formulario", item: null, duplicadoDe: duplicado.duplicadoDe });
    setFormDraft(duplicado.dados);
    setFormOriginal(JSON.stringify(duplicado.dados));
    setAbaFormulario("gerais");
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const abrirVisualizacao = (item: ItemCatalogoErp) => setModal({ tipo: "visualizacao", item });

  const fecharModal = () => {
    if (salvando) return;
    if (modal?.tipo === "formulario" && formularioSujo) {
      const confirmou = typeof window === "undefined" || window.confirm("Há alterações não salvas. Sair mesmo assim?");
      if (!confirmou) return;
    }
    setModal(null);
    setFormDraft(null);
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const atualizarCampo = <K extends keyof DadosItemCatalogo>(campo: K, valor: DadosItemCatalogo[K]) => {
    setFormDraft((atual) => (atual ? { ...atual, [campo]: valor } : atual));
    setErrosFormulario((atuais) => {
      const proximo = { ...atuais };
      delete proximo[String(campo)];
      return proximo;
    });
  };

  const atualizarFiscal = <K extends keyof FiscalItemCatalogo>(campo: K, valor: FiscalItemCatalogo[K]) => {
    setFormDraft((atual) => (atual ? { ...atual, fiscal: { ...atual.fiscal, [campo]: valor } } : atual));
    setErrosFormulario((atuais) => {
      const proximo = { ...atuais };
      delete proximo[`fiscal.${String(campo)}`];
      return proximo;
    });
  };

  const salvarFormulario = async () => {
    if (!podeEditar || !formDraft || salvando) return;
    const erros = validarDados(formDraft);
    if (Object.keys(erros).length > 0) {
      setErrosFormulario(erros);
      const primeiroCampo = Object.keys(erros)[0];
      if (primeiroCampo) setAbaFormulario(abaDoErro(primeiroCampo));
      setErroFormulario("Revise os campos indicados antes de salvar.");
      return;
    }

    const sequencia = sequenciaRequisicao.current;
    setSalvando(true);
    setErroFormulario(null);
    try {
      const edicao = modal?.tipo === "formulario" ? modal.item : null;
      const duplicadoDe = modal?.tipo === "formulario" ? modal.duplicadoDe : undefined;
      const url = edicao ? `/api/erp/loja/catalogo/${encodeURIComponent(edicao.id)}` : "/api/erp/loja/catalogo";
      const corpo = edicao
        ? { dados: formDraft, versao: edicao.versao }
        : { dados: formDraft, ...(duplicadoDe ? { duplicadoDe } : {}) };
      const resposta = await fetchAutenticado(url, {
        method: edicao ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpo),
      });
      const payload = await lerResposta<{ item: ItemCatalogoErp }>(resposta);
      if (sequencia !== sequenciaRequisicao.current) return;
      if (!payload.item) throw new Error("A API não devolveu o item salvo.");
      setItens((atuais) =>
        edicao ? atuais.map((item) => (item.id === payload.item.id ? payload.item : item)) : [payload.item, ...atuais],
      );
      emitirAtualizacaoCatalogo();
      notificar(
        edicao
          ? "Item atualizado no catálogo."
          : duplicadoDe
            ? "Cópia criada como rascunho."
            : "Item criado no catálogo.",
      );
      setModal(null);
      setFormDraft(null);
      setErrosFormulario({});
    } catch (capturado) {
      if (sequencia !== sequenciaRequisicao.current) return;
      setErroFormulario(capturado instanceof Error ? capturado.message : "Não foi possível salvar o item.");
    } finally {
      if (sequencia === sequenciaRequisicao.current) setSalvando(false);
    }
  };

  const inativarItem = async (item: ItemCatalogoErp) => {
    if (!podeEditar || acaoItemId) return;
    const sequencia = sequenciaRequisicao.current;
    setAcaoItemId(item.id);
    try {
      const dados = cloneDadosItemCatalogo(item);
      dados.status = "inativo";
      const resposta = await fetchAutenticado(`/api/erp/loja/catalogo/${encodeURIComponent(item.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dados, versao: item.versao }),
      });
      const payload = await lerResposta<{ item: ItemCatalogoErp }>(resposta);
      if (sequencia !== sequenciaRequisicao.current) return;
      if (!payload.item) throw new Error("A API não devolveu o item inativado.");
      setItens((atuais) => atuais.map((atual) => (atual.id === item.id ? payload.item : atual)));
      emitirAtualizacaoCatalogo();
      notificar("Item inativado. O histórico foi preservado.");
    } catch (capturado) {
      if (sequencia !== sequenciaRequisicao.current) return;
      notificar(capturado instanceof Error ? capturado.message : "Não foi possível inativar o item.");
    } finally {
      if (sequencia === sequenciaRequisicao.current) setAcaoItemId(null);
    }
  };

  const excluirItem = async () => {
    if (!podeEditar || !itemParaExcluir || acaoItemId) return;
    const item = itemParaExcluir;
    const sequencia = sequenciaRequisicao.current;
    setAcaoItemId(item.id);
    try {
      const resposta = await fetchAutenticado(`/api/erp/loja/catalogo/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versao: item.versao }),
      });
      const payload = await lerResposta<{ ok: true }>(resposta);
      if (sequencia !== sequenciaRequisicao.current) return;
      if (!payload.ok) throw new Error("A API não confirmou a exclusão.");
      setItens((atuais) => atuais.filter((atual) => atual.id !== item.id));
      emitirAtualizacaoCatalogo();
      notificar("Item excluído. O histórico da operação foi preservado.");
      setItemParaExcluir(null);
    } catch (capturado) {
      if (sequencia !== sequenciaRequisicao.current) return;
      notificar(capturado instanceof Error ? capturado.message : "Não foi possível excluir o item.");
    } finally {
      if (sequencia === sequenciaRequisicao.current) setAcaoItemId(null);
    }
  };

  const renderCheckbox = (
    id: string,
    label: string,
    checked: boolean,
    onChange: (valor: boolean) => void,
    hint?: string,
    disabled = false,
  ) => (
    <div className="catalogo-erp__field catalogo-erp__field--checkbox">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(evento) => onChange(evento.target.checked)}
      />
      <div>
        <label htmlFor={id}>{label}</label>
        {hint ? <small>{hint}</small> : null}
      </div>
    </div>
  );

  const renderFormulario = () => {
    if (!formDraft) return null;
    const erro = (campo: string) => errosFormulario[campo];
    const documentoServico = formDraft.tipo === "servico";
    const alterarTipo = (tipo: TipoItemCatalogo) => {
      const documento: FiscalItemCatalogo["documento"] =
        tipo === "servico" ? "nfse" : formDraft.fiscal.documento === "nfse" ? "nfe" : formDraft.fiscal.documento;
      setFormDraft((atual) =>
        atual
          ? {
              ...atual,
              tipo,
              controlarEstoque: tipo !== "servico",
              estoqueMinimo: tipo === "servico" ? 0 : atual.estoqueMinimo,
              disponivelPdv: tipo === "servico" ? false : atual.disponivelPdv,
              fiscal: { ...atual.fiscal, documento, ncm: tipo === "servico" ? "" : atual.fiscal.ncm },
            }
          : atual,
      );
      setErrosFormulario({});
    };

    return (
      <div className="catalogo-erp__modal-body">
        {abaFormulario === "gerais" ? (
          <div className="catalogo-erp__form-grid">
            <Campo id="catalogo-sku" label="SKU">
              <input
                id="catalogo-sku"
                value={formDraft.sku}
                onChange={(evento) => atualizarCampo("sku", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-nome" label="Nome" error={erro("nome")} wide>
              <input
                id="catalogo-nome"
                value={formDraft.nome}
                onChange={(evento) => atualizarCampo("nome", evento.target.value)}
                aria-invalid={Boolean(erro("nome"))}
              />
            </Campo>
            <Campo id="catalogo-tipo" label="Tipo">
              <select
                id="catalogo-tipo"
                value={formDraft.tipo}
                onChange={(evento) => alterarTipo(evento.target.value as TipoItemCatalogo)}
              >
                <option value="produto">Produto</option>
                <option value="material">Material</option>
                <option value="servico">Serviço</option>
              </select>
            </Campo>
            <Campo id="catalogo-categoria" label="Categoria">
              <input
                id="catalogo-categoria"
                value={formDraft.categoria}
                onChange={(evento) => atualizarCampo("categoria", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-unidade" label="Unidade de venda" error={erro("unidade")} hint="Ex.: UN, KG, M², HR.">
              <input
                id="catalogo-unidade"
                value={formDraft.unidade}
                onChange={(evento) => atualizarCampo("unidade", evento.target.value)}
                aria-invalid={Boolean(erro("unidade"))}
              />
            </Campo>
            <Campo id="catalogo-marca" label="Marca">
              <input
                id="catalogo-marca"
                value={formDraft.marca}
                onChange={(evento) => atualizarCampo("marca", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fabricante" label="Fabricante">
              <input
                id="catalogo-fabricante"
                value={formDraft.fabricante}
                onChange={(evento) => atualizarCampo("fabricante", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-modelo" label="Modelo">
              <input
                id="catalogo-modelo"
                value={formDraft.modelo}
                onChange={(evento) => atualizarCampo("modelo", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-referencia" label="Referência">
              <input
                id="catalogo-referencia"
                value={formDraft.referencia}
                onChange={(evento) => atualizarCampo("referencia", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-codigo-barras" label="Código de barras">
              <input
                id="catalogo-codigo-barras"
                value={formDraft.codigoBarras}
                onChange={(evento) => atualizarCampo("codigoBarras", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fornecedor" label="Fornecedor" wide>
              <input
                id="catalogo-fornecedor"
                value={formDraft.fornecedor}
                onChange={(evento) => atualizarCampo("fornecedor", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-descricao" label="Descrição comercial" full>
              <textarea
                id="catalogo-descricao"
                value={formDraft.descricao}
                onChange={(evento) => atualizarCampo("descricao", evento.target.value)}
              />
            </Campo>
            <Campo
              id="catalogo-imagem"
              label="URL da imagem (opcional)"
              full
              hint="A URL é apenas dado do cadastro; o painel não usa imagem decorativa."
            >
              <input
                id="catalogo-imagem"
                value={formDraft.imagemUrl}
                onChange={(evento) => atualizarCampo("imagemUrl", evento.target.value)}
              />
            </Campo>
          </div>
        ) : null}

        {abaFormulario === "comercial" ? (
          <div className="catalogo-erp__form-grid">
            <Campo id="catalogo-preco" label="Preço de venda">
              <input
                id="catalogo-preco"
                type="number"
                min="0"
                step="0.01"
                value={formDraft.preco}
                onChange={(evento) => atualizarCampo("preco", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-custo" label="Custo">
              <input
                id="catalogo-custo"
                type="number"
                min="0"
                step="0.01"
                value={formDraft.custo}
                onChange={(evento) => atualizarCampo("custo", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-estoque-atual" label="Estoque atual" hint="Somente leitura; o saldo vem do servidor.">
              <input
                id="catalogo-estoque-atual"
                value={modal?.tipo === "formulario" && modal.item ? modal.item.estoqueAtual : 0}
                readOnly
              />
            </Campo>
            <Campo id="catalogo-estoque-minimo" label="Estoque mínimo">
              <input
                id="catalogo-estoque-minimo"
                disabled={documentoServico}
                type="number"
                min="0"
                step="1"
                value={formDraft.estoqueMinimo}
                onChange={(evento) => atualizarCampo("estoqueMinimo", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-local-estoque" label="Local do estoque" wide>
              <input
                id="catalogo-local-estoque"
                value={formDraft.localEstoque}
                onChange={(evento) => atualizarCampo("localEstoque", evento.target.value)}
              />
            </Campo>
            {renderCheckbox(
              "catalogo-controlar-estoque",
              "Controlar estoque",
              formDraft.controlarEstoque,
              (valor) => atualizarCampo("controlarEstoque", valor),
              documentoServico ? "Serviços não controlam estoque." : "O saldo não é alterado neste cadastro.",
              documentoServico,
            )}
            <div className="catalogo-erp__section-note">
              O catálogo não ajusta entrada, saída ou saldo de estoque. Use o módulo de estoque para movimentações; este
              formulário grava somente mínimo, local e a flag de controle.
            </div>
          </div>
        ) : null}

        {abaFormulario === "caracteristicas" ? (
          <div className="catalogo-erp__form-grid">
            <Campo id="catalogo-garantia" label="Garantia (meses)">
              <input
                id="catalogo-garantia"
                type="number"
                min="0"
                step="1"
                value={formDraft.garantiaMeses}
                onChange={(evento) => atualizarCampo("garantiaMeses", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-duracao" label="Duração (minutos)" hint="Usado principalmente para serviços.">
              <input
                id="catalogo-duracao"
                type="number"
                min="0"
                step="1"
                value={formDraft.duracaoMinutos}
                onChange={(evento) => atualizarCampo("duracaoMinutos", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-peso" label="Peso (kg)">
              <input
                id="catalogo-peso"
                type="number"
                min="0"
                step="0.001"
                value={formDraft.pesoKg}
                onChange={(evento) => atualizarCampo("pesoKg", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-largura" label="Largura (cm)">
              <input
                id="catalogo-largura"
                type="number"
                min="0"
                step="0.01"
                value={formDraft.larguraCm}
                onChange={(evento) => atualizarCampo("larguraCm", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-altura" label="Altura (cm)">
              <input
                id="catalogo-altura"
                type="number"
                min="0"
                step="0.01"
                value={formDraft.alturaCm}
                onChange={(evento) => atualizarCampo("alturaCm", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-comprimento" label="Comprimento (cm)">
              <input
                id="catalogo-comprimento"
                type="number"
                min="0"
                step="0.01"
                value={formDraft.comprimentoCm}
                onChange={(evento) => atualizarCampo("comprimentoCm", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo
              id="catalogo-caracteristicas"
              label="Características"
              full
              hint="Preservadas ao duplicar e editáveis no novo cadastro."
            >
              <textarea
                id="catalogo-caracteristicas"
                value={formDraft.caracteristicas}
                onChange={(evento) => atualizarCampo("caracteristicas", evento.target.value)}
              />
            </Campo>
            <div className="catalogo-erp__section-note">
              Para serviços, confira unidade, duração e descrição antes de ativar. Estes dados não substituem regras de
              agenda, execução ou faturamento.
            </div>
          </div>
        ) : null}

        {abaFormulario === "fiscal" ? (
          <div className="catalogo-erp__form-grid">
            <div className="catalogo-erp__section-note">
              Cadastro não emite nota. Os parâmetros dependem da empresa, regime, operação e data; revise com o contador
              e o provedor antes de operar. Rascunhos podem permanecer incompletos e campos de alíquota em branco
              continuam <strong>null</strong>.
            </div>
            <Campo id="catalogo-fiscal-documento" label="Documento fiscal">
              <select
                id="catalogo-fiscal-documento"
                value={formDraft.fiscal.documento}
                onChange={(evento) =>
                  atualizarFiscal("documento", evento.target.value as FiscalItemCatalogo["documento"])
                }
              >
                {documentoServico ? (
                  <option value="nfse">NFS-e · serviço</option>
                ) : (
                  <>
                    <option value="nfe">NF-e · produto/material</option>
                    <option value="nfce">NFC-e · produto/material</option>
                  </>
                )}
              </select>
            </Campo>
            <Campo id="catalogo-fiscal-descricao" label="Descrição fiscal" error={erro("fiscal.descricaoFiscal")} wide>
              <input
                id="catalogo-fiscal-descricao"
                value={formDraft.fiscal.descricaoFiscal}
                onChange={(evento) => atualizarFiscal("descricaoFiscal", evento.target.value)}
                aria-invalid={Boolean(erro("fiscal.descricaoFiscal"))}
              />
            </Campo>
            {!documentoServico ? (
              <>
                <Campo id="catalogo-fiscal-origem" label="Origem">
                  <input
                    id="catalogo-fiscal-origem"
                    value={formDraft.fiscal.origem}
                    onChange={(evento) => atualizarFiscal("origem", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-ncm" label="NCM" error={erro("fiscal.ncm")}>
                  <input
                    id="catalogo-fiscal-ncm"
                    value={formDraft.fiscal.ncm}
                    onChange={(evento) => atualizarFiscal("ncm", evento.target.value)}
                    aria-invalid={Boolean(erro("fiscal.ncm"))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-cest" label="CEST">
                  <input
                    id="catalogo-fiscal-cest"
                    value={formDraft.fiscal.cest}
                    onChange={(evento) => atualizarFiscal("cest", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-cfop-interno" label="CFOP interno">
                  <input
                    id="catalogo-fiscal-cfop-interno"
                    value={formDraft.fiscal.cfopInterno}
                    onChange={(evento) => atualizarFiscal("cfopInterno", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-cfop-interestadual" label="CFOP interestadual">
                  <input
                    id="catalogo-fiscal-cfop-interestadual"
                    value={formDraft.fiscal.cfopInterestadual}
                    onChange={(evento) => atualizarFiscal("cfopInterestadual", evento.target.value)}
                  />
                </Campo>
              </>
            ) : null}
            <Campo id="catalogo-fiscal-unidade" label="Unidade tributável">
              <input
                id="catalogo-fiscal-unidade"
                value={formDraft.fiscal.unidadeTributavel}
                onChange={(evento) => atualizarFiscal("unidadeTributavel", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fiscal-fator" label="Fator de conversão">
              <input
                id="catalogo-fiscal-fator"
                type="number"
                min="0"
                step="0.0001"
                value={formDraft.fiscal.fatorConversao}
                onChange={(evento) => atualizarFiscal("fatorConversao", numeroOuZero(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-fiscal-gtin" label="GTIN tributável">
              <input
                id="catalogo-fiscal-gtin"
                value={formDraft.fiscal.gtinTributavel}
                onChange={(evento) => atualizarFiscal("gtinTributavel", evento.target.value)}
              />
            </Campo>
            {!documentoServico ? (
              <>
                <Campo
                  id="catalogo-fiscal-cst-icms"
                  label="CST ICMS"
                  hint="2 dígitos (ex.: 00), origem em campo separado."
                >
                  <input
                    id="catalogo-fiscal-cst-icms"
                    value={formDraft.fiscal.cstIcms}
                    onChange={(evento) => atualizarFiscal("cstIcms", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-csosn" label="CSOSN">
                  <input
                    id="catalogo-fiscal-csosn"
                    value={formDraft.fiscal.csosn}
                    onChange={(evento) => atualizarFiscal("csosn", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-icms" label="Alíquota ICMS (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-icms"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.aliquotaIcms ?? ""}
                    onChange={(evento) => atualizarFiscal("aliquotaIcms", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-reducao" label="Redução BC ICMS (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-reducao"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.reducaoBcIcms ?? ""}
                    onChange={(evento) => atualizarFiscal("reducaoBcIcms", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-mva" label="MVA ST (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-mva"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.mvaSt ?? ""}
                    onChange={(evento) => atualizarFiscal("mvaSt", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-icms-st" label="Alíquota ICMS ST (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-icms-st"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.aliquotaIcmsSt ?? ""}
                    onChange={(evento) => atualizarFiscal("aliquotaIcmsSt", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-cbenef" label="CBenef">
                  <input
                    id="catalogo-fiscal-cbenef"
                    value={formDraft.fiscal.cbenef}
                    onChange={(evento) => atualizarFiscal("cbenef", evento.target.value)}
                  />
                </Campo>
              </>
            ) : null}
            <Campo id="catalogo-fiscal-cst-pis" label="CST PIS">
              <input
                id="catalogo-fiscal-cst-pis"
                value={formDraft.fiscal.cstPis}
                onChange={(evento) => atualizarFiscal("cstPis", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fiscal-pis" label="Alíquota PIS (%)" hint="Vazio = null, não zero.">
              <input
                id="catalogo-fiscal-pis"
                type="number"
                step="0.0001"
                value={formDraft.fiscal.aliquotaPis ?? ""}
                onChange={(evento) => atualizarFiscal("aliquotaPis", numeroOuNulo(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-fiscal-cst-cofins" label="CST Cofins">
              <input
                id="catalogo-fiscal-cst-cofins"
                value={formDraft.fiscal.cstCofins}
                onChange={(evento) => atualizarFiscal("cstCofins", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fiscal-cofins" label="Alíquota Cofins (%)" hint="Vazio = null, não zero.">
              <input
                id="catalogo-fiscal-cofins"
                type="number"
                step="0.0001"
                value={formDraft.fiscal.aliquotaCofins ?? ""}
                onChange={(evento) => atualizarFiscal("aliquotaCofins", numeroOuNulo(evento.target.value))}
              />
            </Campo>
            {!documentoServico ? (
              <>
                <Campo id="catalogo-fiscal-cst-ipi" label="CST IPI">
                  <input
                    id="catalogo-fiscal-cst-ipi"
                    value={formDraft.fiscal.cstIpi}
                    onChange={(evento) => atualizarFiscal("cstIpi", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-ipi" label="Alíquota IPI (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-ipi"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.aliquotaIpi ?? ""}
                    onChange={(evento) => atualizarFiscal("aliquotaIpi", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-enquadramento-ipi" label="Enquadramento IPI">
                  <input
                    id="catalogo-fiscal-enquadramento-ipi"
                    value={formDraft.fiscal.enquadramentoIpi}
                    onChange={(evento) => atualizarFiscal("enquadramentoIpi", evento.target.value)}
                  />
                </Campo>
              </>
            ) : null}
            {documentoServico ? (
              <>
                <div className="catalogo-erp__section-note">Campos de serviço (NFS-e)</div>
                <Campo
                  id="catalogo-fiscal-lc116"
                  label="Código de serviço LC 116"
                  error={erro("fiscal.codigoServicoLc116")}
                >
                  <input
                    id="catalogo-fiscal-lc116"
                    value={formDraft.fiscal.codigoServicoLc116}
                    onChange={(evento) => atualizarFiscal("codigoServicoLc116", evento.target.value)}
                    aria-invalid={Boolean(erro("fiscal.codigoServicoLc116"))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-municipal" label="Código de tributação municipal">
                  <input
                    id="catalogo-fiscal-municipal"
                    value={formDraft.fiscal.codigoTributacaoMunicipal}
                    onChange={(evento) => atualizarFiscal("codigoTributacaoMunicipal", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-nacional" label="Código de tributação nacional">
                  <input
                    id="catalogo-fiscal-nacional"
                    value={formDraft.fiscal.codigoTributacaoNacional}
                    onChange={(evento) => atualizarFiscal("codigoTributacaoNacional", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-nbs" label="NBS">
                  <input
                    id="catalogo-fiscal-nbs"
                    value={formDraft.fiscal.nbs}
                    onChange={(evento) => atualizarFiscal("nbs", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-municipio" label="Município de incidência" wide>
                  <input
                    id="catalogo-fiscal-municipio"
                    value={formDraft.fiscal.municipioIncidencia}
                    onChange={(evento) => atualizarFiscal("municipioIncidencia", evento.target.value)}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-iss" label="Alíquota ISS (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-iss"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.aliquotaIss ?? ""}
                    onChange={(evento) => atualizarFiscal("aliquotaIss", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                {renderCheckbox("catalogo-fiscal-iss-retido", "ISS retido", formDraft.fiscal.issRetido, (valor) =>
                  atualizarFiscal("issRetido", valor),
                )}
                <Campo id="catalogo-fiscal-ir" label="Retenção IR (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-ir"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.retencaoIr ?? ""}
                    onChange={(evento) => atualizarFiscal("retencaoIr", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-inss" label="Retenção INSS (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-inss"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.retencaoInss ?? ""}
                    onChange={(evento) => atualizarFiscal("retencaoInss", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
                <Campo id="catalogo-fiscal-csll" label="Retenção CSLL (%)" hint="Vazio = null, não zero.">
                  <input
                    id="catalogo-fiscal-csll"
                    type="number"
                    step="0.0001"
                    value={formDraft.fiscal.retencaoCsll ?? ""}
                    onChange={(evento) => atualizarFiscal("retencaoCsll", numeroOuNulo(evento.target.value))}
                  />
                </Campo>
              </>
            ) : null}
            <div className="catalogo-erp__section-note">IBS / CBS</div>
            <Campo id="catalogo-fiscal-cst-ibs-cbs" label="CST IBS/CBS">
              <input
                id="catalogo-fiscal-cst-ibs-cbs"
                value={formDraft.fiscal.cstIbsCbs}
                onChange={(evento) => atualizarFiscal("cstIbsCbs", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fiscal-classificacao" label="Classificação tributária" wide>
              <input
                id="catalogo-fiscal-classificacao"
                value={formDraft.fiscal.classificacaoTributaria}
                onChange={(evento) => atualizarFiscal("classificacaoTributaria", evento.target.value)}
              />
            </Campo>
            <Campo id="catalogo-fiscal-ibs-uf" label="Alíquota IBS UF (%)" hint="Vazio = null, não zero.">
              <input
                id="catalogo-fiscal-ibs-uf"
                type="number"
                step="0.0001"
                value={formDraft.fiscal.aliquotaIbsUf ?? ""}
                onChange={(evento) => atualizarFiscal("aliquotaIbsUf", numeroOuNulo(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-fiscal-ibs-municipio" label="Alíquota IBS município (%)" hint="Vazio = null, não zero.">
              <input
                id="catalogo-fiscal-ibs-municipio"
                type="number"
                step="0.0001"
                value={formDraft.fiscal.aliquotaIbsMunicipio ?? ""}
                onChange={(evento) => atualizarFiscal("aliquotaIbsMunicipio", numeroOuNulo(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-fiscal-cbs" label="Alíquota CBS (%)" hint="Vazio = null, não zero.">
              <input
                id="catalogo-fiscal-cbs"
                type="number"
                step="0.0001"
                value={formDraft.fiscal.aliquotaCbs ?? ""}
                onChange={(evento) => atualizarFiscal("aliquotaCbs", numeroOuNulo(evento.target.value))}
              />
            </Campo>
            <Campo id="catalogo-fiscal-observacoes" label="Observações fiscais" full>
              <textarea
                id="catalogo-fiscal-observacoes"
                value={formDraft.fiscal.observacoes}
                onChange={(evento) => atualizarFiscal("observacoes", evento.target.value)}
              />
            </Campo>
          </div>
        ) : null}

        {abaFormulario === "loja" ? (
          <div className="catalogo-erp__form-grid">
            <Campo id="catalogo-status" label="Status do cadastro" wide>
              <select
                id="catalogo-status"
                value={formDraft.status}
                onChange={(evento) => atualizarCampo("status", evento.target.value as StatusItemCatalogo)}
              >
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </Campo>
            {renderCheckbox("catalogo-publicar-loja", "Publicar na loja", formDraft.publicarLoja, (valor) =>
              atualizarCampo("publicarLoja", valor),
            )}
            {renderCheckbox(
              "catalogo-disponivel-pdv",
              "Disponível no PDV",
              formDraft.disponivelPdv,
              (valor) => atualizarCampo("disponivelPdv", valor),
              documentoServico ? "Serviços não são vendidos no PDV NFC-e." : undefined,
              documentoServico,
            )}
            {renderCheckbox(
              "catalogo-revisado-contador",
              "Revisado pelo contador",
              formDraft.fiscal.revisadoContador,
              (valor) => atualizarFiscal("revisadoContador", valor),
              "Marque somente após conferência explícita; isto não autoriza emissão.",
            )}
            <div className="catalogo-erp__section-note">
              O status de cadastro e a revisão fiscal são estados informativos. A loja/PDV e o faturamento ainda
              dependem da empresa operacional, da operação e dos serviços configurados no backend.
            </div>
          </div>
        ) : null}
      </div>
    );
  };

  const renderVisualizacao = (item: ItemCatalogoErp) => {
    const valores: Array<[string, string | number]> = [
      ["Nome", item.nome],
      ["SKU", item.sku || "—"],
      ["Tipo", textoTipo(item.tipo)],
      ["Categoria", item.categoria || "—"],
      ["Marca", item.marca || "—"],
      ["Fabricante", item.fabricante || "—"],
      ["Modelo", item.modelo || "—"],
      ["Referência", item.referencia || "—"],
      ["Código de barras", item.codigoBarras || "—"],
      ["Unidade", item.unidade || "—"],
      ["Fornecedor", item.fornecedor || "—"],
      ["Preço", reais(item.preco)],
      ["Custo", reais(item.custo)],
      ["Estoque atual", `${item.estoqueAtual} ${item.unidade}`],
      ["Estoque mínimo", `${item.estoqueMinimo} ${item.unidade}`],
      ["Local", item.localEstoque || "—"],
      ["Garantia", `${item.garantiaMeses} meses`],
      ["Duração", `${item.duracaoMinutos} min`],
      ["Peso", `${item.pesoKg} kg`],
      ["Dimensões", `${item.larguraCm} × ${item.alturaCm} × ${item.comprimentoCm} cm`],
      ["Descrição", item.descricao || "—"],
      ["Características", item.caracteristicas || "—"],
      ["Documento", item.fiscal.documento.toUpperCase()],
      ["Descrição fiscal", item.fiscal.descricaoFiscal || "—"],
      ["NCM / CEST", `${item.fiscal.ncm || "—"} / ${item.fiscal.cest || "—"}`],
      ["CFOP", `${item.fiscal.cfopInterno || "—"} / ${item.fiscal.cfopInterestadual || "—"}`],
      ["Unidade / fator tributável", `${item.fiscal.unidadeTributavel || "—"} / ${item.fiscal.fatorConversao}`],
      ["GTIN tributável", item.fiscal.gtinTributavel || "—"],
      ["ICMS / ST", `${item.fiscal.aliquotaIcms ?? "null"}% / ${item.fiscal.aliquotaIcmsSt ?? "null"}%`],
      ["PIS / Cofins", `${item.fiscal.aliquotaPis ?? "null"}% / ${item.fiscal.aliquotaCofins ?? "null"}%`],
      ["IPI", `${item.fiscal.aliquotaIpi ?? "null"}%`],
      ["LC 116 / NBS", `${item.fiscal.codigoServicoLc116 || "—"} / ${item.fiscal.nbs || "—"}`],
      [
        "Códigos serviço",
        `${item.fiscal.codigoTributacaoMunicipal || "—"} / ${item.fiscal.codigoTributacaoNacional || "—"}`,
      ],
      ["Município / ISS", `${item.fiscal.municipioIncidencia || "—"} / ${item.fiscal.aliquotaIss ?? "null"}%`],
      [
        "Retenções IR/INSS/CSLL",
        `${item.fiscal.retencaoIr ?? "null"}% / ${item.fiscal.retencaoInss ?? "null"}% / ${item.fiscal.retencaoCsll ?? "null"}%`,
      ],
      [
        "IBS UF / município / CBS",
        `${item.fiscal.aliquotaIbsUf ?? "null"}% / ${item.fiscal.aliquotaIbsMunicipio ?? "null"}% / ${item.fiscal.aliquotaCbs ?? "null"}%`,
      ],
      ["Revisão contador", item.fiscal.revisadoContador ? "Revisado" : "Pendente"],
      ["Atualizado em", dataCurta(item.atualizadoEm)],
    ];
    return (
      <div className="catalogo-erp__modal-body">
        <div className="catalogo-erp__notice">
          Cadastro não emite nota. Parâmetros fiscais dependem da empresa, regime, operação e data; revisão do contador
          não é autorização de emissão.
        </div>
        {item.pendenciasFiscais.length > 0 ? (
          <div className="catalogo-erp__notice" style={{ marginTop: 12 }}>
            <strong>Pendências fiscais:</strong> {item.pendenciasFiscais.join(" · ")}
          </div>
        ) : null}
        <dl className="catalogo-erp__view-grid" style={{ marginTop: 14 }}>
          {valores.map(([label, valor]) => (
            <div className="catalogo-erp__view-card" key={label}>
              <dt>{label}</dt>
              <dd>{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  };

  return (
    <section className="catalogo-erp" aria-label="Catálogo ERP">
      <div className="catalogo-erp__head">
        <div>
          <p className="catalogo-erp__eyebrow">Loja & ERP</p>
          <h2>Catálogo de itens</h2>
          <p className="catalogo-erp__subtitle">
            Produtos, materiais e serviços compartilhados entre loja, PDV e faturamento.
          </p>
        </div>
        <button
          type="button"
          className="catalogo-erp__button-primary"
          onClick={abrirNovo}
          disabled={!podeEditar || carregando}
          title={!podeEditar ? "Esta empresa está em modo somente leitura." : undefined}
        >
          <Plus size={16} /> Novo Item
        </button>
      </div>

      {contexto ? (
        <div className={`catalogo-erp__context${contexto.podeEditar ? "" : " catalogo-erp__context--readonly"}`}>
          <div>
            <strong>Empresa operacional: {contexto.empresaNome}</strong>
            <small>
              Contexto devolvido pela API · {contexto.modo === "postgres" ? "PostgreSQL" : "memória"} · alias
              solicitado: {aliasEmpresa}
            </small>
          </div>
          <span
            className={
              contexto.podeEditar
                ? "catalogo-erp__badge catalogo-erp__badge--revisado"
                : "catalogo-erp__badge catalogo-erp__badge--pendente"
            }
          >
            {contexto.podeEditar ? "Edição disponível" : "Somente leitura"}
          </span>
        </div>
      ) : null}

      <div className="catalogo-erp__notice">
        <strong>Importante:</strong> este cadastro não emite nota. Validação fiscal depende de contador, empresa
        operacional, regime, operação e provedor; os estados abaixo não significam autorização.
      </div>

      {!erro && !carregando ? (
        <section className="catalogo-erp__metricas" aria-label="Resumo operacional do catálogo">
          <div className="catalogo-erp__metrica-card">
            <span className="catalogo-erp__metrica-valor">{metricas.total}</span>
            <span className="catalogo-erp__metrica-rotulo">Itens cadastrados</span>
          </div>
          <div className="catalogo-erp__metrica-card">
            <span className="catalogo-erp__metrica-valor catalogo-erp__metrica-valor--sucesso">{metricas.ativos}</span>
            <span className="catalogo-erp__metrica-rotulo">Itens ativos</span>
          </div>
          <div className="catalogo-erp__metrica-card">
            <span
              className={`catalogo-erp__metrica-valor ${metricas.comPendencias > 0 ? "catalogo-erp__metrica-valor--alerta" : ""}`}
            >
              {metricas.comPendencias}
            </span>
            <span className="catalogo-erp__metrica-rotulo">Com pendências fiscais</span>
          </div>
          <div className="catalogo-erp__metrica-card">
            <span
              className={`catalogo-erp__metrica-valor ${metricas.estoqueCritico > 0 ? "catalogo-erp__metrica-valor--aviso" : ""}`}
            >
              {metricas.estoqueCritico}
            </span>
            <span className="catalogo-erp__metrica-rotulo">Estoque baixo ou zerado</span>
          </div>
        </section>
      ) : null}

      {erro ? (
        <div className="catalogo-erp__error" role="alert">
          <h3>Não foi possível carregar o catálogo</h3>
          <p>{erro}</p>
          <button
            type="button"
            className="catalogo-erp__button-secondary"
            onClick={() => setTentativa((atual) => atual + 1)}
          >
            <RefreshCw size={15} /> Tentar novamente
          </button>
        </div>
      ) : null}

      {!erro ? (
        <>
          <div className="catalogo-erp__toolbar">
            <div className="catalogo-erp__search">
              <Search size={16} aria-hidden="true" />
              <input
                aria-label="Buscar por SKU, nome ou marca"
                placeholder="Buscar por SKU, nome ou marca"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
              />
            </div>
            <select
              aria-label="Filtrar por tipo"
              value={filtroTipo}
              onChange={(evento) => setFiltroTipo(evento.target.value as typeof filtroTipo)}
            >
              <option value="todos">Todos os tipos</option>
              <option value="produto">Produtos</option>
              <option value="material">Materiais</option>
              <option value="servico">Serviços</option>
            </select>
            <select
              aria-label="Filtrar por status"
              value={filtroStatus}
              onChange={(evento) => setFiltroStatus(evento.target.value as typeof filtroStatus)}
            >
              <option value="todos">Todos os status</option>
              <option value="rascunho">Rascunhos</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </select>
            <select
              aria-label="Filtrar por status fiscal"
              value={filtroFiscal}
              onChange={(evento) => setFiltroFiscal(evento.target.value as FiltroFiscalCatalogo)}
            >
              <option value="todos">Fiscal: todos</option>
              <option value="com_pendencias">Com pendências fiscais</option>
              <option value="sem_pendencias">Sem pendências</option>
              <option value="revisado">Revisado pelo contador</option>
              <option value="pendente_revisao">Aguardando revisão</option>
            </select>
            <select
              aria-label="Filtrar por situação de estoque"
              value={filtroEstoque}
              onChange={(evento) => setFiltroEstoque(evento.target.value as FiltroEstoqueCatalogo)}
            >
              <option value="todos">Estoque: todos</option>
              <option value="zerado">Estoque zerado</option>
              <option value="baixo">Abaixo do mínimo</option>
              <option value="disponivel">Estoque normal</option>
              <option value="negativo">Saldo negativo</option>
            </select>
            <button
              type="button"
              className="catalogo-erp__button-quiet"
              onClick={exportarCsv}
              disabled={carregando || itensFiltrados.length === 0}
              title="Exportar itens visíveis em CSV"
            >
              <Download size={15} /> Exportar CSV
            </button>
            <button
              type="button"
              className="catalogo-erp__button-quiet"
              onClick={() => setTentativa((atual) => atual + 1)}
              disabled={carregando || Boolean(acaoItemId)}
            >
              <RefreshCw size={15} /> Atualizar
            </button>
          </div>

          {carregando ? (
            <div className="catalogo-erp__loading" aria-live="polite">
              Carregando catálogo da empresa selecionada…
            </div>
          ) : null}

          {!carregando && itensFiltrados.length > 0 ? (
            <div className="catalogo-erp__table-wrap">
              <table>
                <caption className="sr-only">Itens do catálogo ERP</caption>
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Preço</th>
                    <th scope="col">Estoque</th>
                    <th scope="col">Status cadastro</th>
                    <th scope="col">Revisão fiscal</th>
                    <th scope="col">Pendências</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {itensFiltrados.map((item) => {
                    const ocupado = acaoItemId === item.id;
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.nome || "Sem nome"}</strong>
                          <span className="catalogo-erp__sku">{item.sku || "SKU não informado"}</span>
                          <span className="catalogo-erp__meta">
                            {item.marca || "Marca não informada"} · {item.unidade}
                          </span>
                        </td>
                        <td>{textoTipo(item.tipo)}</td>
                        <td>
                          <strong>{reais(item.preco)}</strong>
                          <span className="catalogo-erp__meta">Custo {reais(item.custo)}</span>
                        </td>
                        <td>
                          <strong>
                            {item.estoqueAtual} {item.unidade}
                          </strong>
                          <span className="catalogo-erp__meta">Mínimo {item.estoqueMinimo}</span>
                        </td>
                        <td>
                          <span className={classeStatus(item.status)}>{textoStatus(item.status)}</span>
                        </td>
                        <td>
                          <span
                            className={
                              item.fiscal.revisadoContador
                                ? "catalogo-erp__badge catalogo-erp__badge--revisado"
                                : "catalogo-erp__badge catalogo-erp__badge--pendente"
                            }
                          >
                            {item.fiscal.revisadoContador ? "Revisado" : "Pendente"}
                          </span>
                        </td>
                        <td>
                          {item.pendenciasFiscais.length > 0 ? (
                            <span className="catalogo-erp__badge catalogo-erp__badge--pendente">
                              {item.pendenciasFiscais.length} pendência(s)
                            </span>
                          ) : (
                            <span className="catalogo-erp__meta">Nenhuma informada</span>
                          )}
                        </td>
                        <td>
                          <div className="catalogo-erp__actions">
                            <button
                              type="button"
                              className="catalogo-erp__button-quiet"
                              onClick={() => abrirVisualizacao(item)}
                              disabled={ocupado}
                            >
                              <Eye size={14} /> Ver
                            </button>
                            <button
                              type="button"
                              className="catalogo-erp__button-secondary"
                              onClick={() => abrirEdicao(item)}
                              disabled={!podeEditar || ocupado || salvando}
                              title={!podeEditar ? "Somente leitura" : undefined}
                            >
                              <Pencil size={14} /> Editar
                            </button>
                            <button
                              type="button"
                              className="catalogo-erp__button-secondary"
                              onClick={() => abrirDuplicacao(item)}
                              disabled={!podeEditar || ocupado || salvando}
                              title={!podeEditar ? "Somente leitura" : undefined}
                            >
                              <Copy size={14} /> Duplicar
                            </button>
                            <button
                              type="button"
                              className="catalogo-erp__button-quiet"
                              onClick={() => void inativarItem(item)}
                              disabled={!podeEditar || item.status === "inativo" || ocupado || salvando}
                              title={!podeEditar ? "Somente leitura" : undefined}
                            >
                              <Ban size={14} /> Inativar
                            </button>
                            <button
                              type="button"
                              className="catalogo-erp__button-danger"
                              onClick={() => setItemParaExcluir(item)}
                              disabled={!podeEditar || ocupado || salvando}
                              title={!podeEditar ? "Somente leitura" : undefined}
                            >
                              <Trash2 size={14} /> Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}

          {!carregando && itensFiltrados.length === 0 ? (
            <div className="catalogo-erp__empty">
              <h3>{itens.length === 0 ? "Nenhum item cadastrado" : "Nenhum item encontrado"}</h3>
              <p>
                {itens.length === 0
                  ? "A empresa selecionada ainda não possui itens no catálogo."
                  : "Ajuste a busca ou os filtros para encontrar um item."}
              </p>
              {itens.length === 0 && podeEditar ? (
                <button type="button" className="catalogo-erp__button-primary" onClick={abrirNovo}>
                  <Plus size={15} /> Criar primeiro item
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      ) : null}

      {modal?.tipo === "formulario" && formDraft ? (
        <div className="catalogo-erp__overlay" role="presentation">
          <div className="catalogo-erp__modal" role="dialog" aria-modal="true" aria-labelledby="catalogo-modal-titulo">
            <div className="catalogo-erp__modal-header">
              <div>
                <h2 id="catalogo-modal-titulo">
                  {modal.item ? "Editar item" : modal.duplicadoDe ? "Duplicar item" : "Novo item"}
                </h2>
                <p>
                  {modal.duplicadoDe
                    ? "A cópia ainda não foi salva; revise os dados e confirme em Salvar."
                    : "Preencha o cadastro por seção. O estoque atual é somente leitura."}
                </p>
              </div>
              <button
                type="button"
                className="catalogo-erp__close"
                onClick={fecharModal}
                aria-label="Fechar formulário"
              >
                <X size={18} />
              </button>
            </div>
            <div className="catalogo-erp__tabs" role="tablist" aria-label="Seções do cadastro">
              {ABAS_FORMULARIO.map((aba) => (
                <button
                  key={aba.id}
                  type="button"
                  role="tab"
                  aria-selected={abaFormulario === aba.id}
                  className={`catalogo-erp__tab${abaFormulario === aba.id ? " catalogo-erp__tab--active" : ""}`}
                  onClick={() => setAbaFormulario(aba.id)}
                >
                  {aba.label}
                </button>
              ))}
            </div>
            {renderFormulario()}
            <div className="catalogo-erp__modal-footer">
              {erroFormulario ? (
                <div className="catalogo-erp__form-error" role="alert">
                  {erroFormulario}
                </div>
              ) : null}
              <button type="button" className="catalogo-erp__button-quiet" onClick={fecharModal} disabled={salvando}>
                Cancelar
              </button>
              <button
                type="button"
                className="catalogo-erp__button-primary"
                onClick={() => void salvarFormulario()}
                disabled={salvando || !podeEditar}
              >
                {salvando ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {modal?.tipo === "visualizacao" ? (
        <div className="catalogo-erp__overlay" role="presentation">
          <div
            className="catalogo-erp__modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="catalogo-visualizacao-titulo"
          >
            <div className="catalogo-erp__modal-header">
              <div>
                <h2 id="catalogo-visualizacao-titulo">Visualizar item</h2>
                <p>{modal.item.nome || "Item sem nome"} · somente leitura</p>
              </div>
              <button
                type="button"
                className="catalogo-erp__close"
                onClick={fecharModal}
                aria-label="Fechar visualização"
              >
                <X size={18} />
              </button>
            </div>
            {renderVisualizacao(modal.item)}
            <div className="catalogo-erp__modal-footer">
              <button type="button" className="catalogo-erp__button-quiet" onClick={fecharModal}>
                Fechar
              </button>
              {podeEditar ? (
                <button
                  type="button"
                  className="catalogo-erp__button-secondary"
                  onClick={() => abrirEdicao(modal.item)}
                >
                  <Pencil size={14} /> Editar
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {itemParaExcluir ? (
        <div className="catalogo-erp__overlay" role="presentation">
          <div
            className="catalogo-erp__modal catalogo-erp__modal--small"
            role="dialog"
            aria-modal="true"
            aria-labelledby="catalogo-excluir-titulo"
          >
            <div className="catalogo-erp__modal-header">
              <div>
                <h2 id="catalogo-excluir-titulo">Excluir item?</h2>
                <p>A operação preserva o histórico no ERP e remove o item da lista desta empresa.</p>
              </div>
              <button
                type="button"
                className="catalogo-erp__close"
                onClick={() => setItemParaExcluir(null)}
                disabled={Boolean(acaoItemId)}
                aria-label="Fechar confirmação"
              >
                <X size={18} />
              </button>
            </div>
            <div className="catalogo-erp__modal-body">
              <p>
                Confirme a exclusão de <strong>{itemParaExcluir.nome || "item sem nome"}</strong>. Esta ação será
                enviada ao servidor com a versão atual do cadastro.
              </p>
            </div>
            <div className="catalogo-erp__modal-footer">
              <button
                type="button"
                className="catalogo-erp__button-quiet"
                onClick={() => setItemParaExcluir(null)}
                disabled={Boolean(acaoItemId)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="catalogo-erp__button-danger"
                onClick={() => void excluirItem()}
                disabled={Boolean(acaoItemId)}
              >
                <Trash2 size={14} /> {acaoItemId ? "Excluindo…" : "Confirmar exclusão"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
