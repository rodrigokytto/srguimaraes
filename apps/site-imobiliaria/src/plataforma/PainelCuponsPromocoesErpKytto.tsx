import {
  Calculator,
  Copy,
  Download,
  Eye,
  Link,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type ContextoOperacaoLoja,
  type CupomLoja,
  type DadosCupomLoja,
  novoCupomLoja,
  type RespostaCuponsLoja,
  type StatusOperacaoLoja,
} from "../../../api/src/erp-loja-operacao-modelo.ts";
import { fetchAutenticado } from "../lib/api";
import {
  avaliarRegraCupomRapida,
  calcularMetricasCupons,
  gerarCsvCupons,
  type ResultadoAvaliacaoCupom,
} from "./PainelCuponsPromocoesErpKytto.helpers";
import "./PainelCuponsPromocoesErpKytto.css";

export interface PropsPainelCuponsPromocoesErpKytto {
  empresaAtivaId: string;
  exibirToast: (msg: string) => void;
}

type ErroFormulario = Record<string, string>;
type ModoFormulario = "novo" | "editar" | "duplicar";
type Modal =
  | { tipo: "formulario"; modo: ModoFormulario; item: CupomLoja | null; duplicadoDe?: string }
  | { tipo: "visualizacao"; item: CupomLoja };

type CampoProps = {
  id: string;
  label: string;
  erro?: string;
  ajuda?: string;
  children: ReactNode;
  classe?: string;
};

const HEADERS_JSON = { "Content-Type": "application/json" };
const TIMEZONE_CUIABA = "America/Cuiaba";
const CANAIS: Array<{ valor: DadosCupomLoja["canaisDivulgacao"][number]; texto: string }> = [
  { valor: "loja_resolve", texto: "Loja Resolve" },
  { valor: "balcao_pdv", texto: "Balcão / PDV" },
  { valor: "whatsapp_waha", texto: "WhatsApp (configuração externa)" },
  { valor: "meta_ads", texto: "Meta Ads" },
  { valor: "panfleto_qr", texto: "Panfleto / QR" },
];

function Campo({ id, label, erro, ajuda, children, classe = "" }: CampoProps) {
  return (
    <div className={`cupons-erp__field ${classe}${erro ? " cupons-erp__field--invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {erro ? (
        <small className="cupons-erp__field-error" id={`${id}-erro`} role="alert">
          {erro}
        </small>
      ) : ajuda ? (
        <small id={`${id}-ajuda`}>{ajuda}</small>
      ) : null}
    </div>
  );
}

function lerNumero(valor: string) {
  if (valor.trim() === "") return 0;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
}

function lerNumeroNulo(valor: string) {
  if (valor.trim() === "") return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function centavos(valor: string) {
  return Math.max(0, Math.round(lerNumero(valor) * 100));
}

function centavosNulo(valor: string) {
  const numero = lerNumeroNulo(valor);
  return numero === null ? null : Math.max(0, Math.round(numero * 100));
}

function reais(valor: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(valor / 100);
}

function dataCurta(valor: string) {
  const data = new Date(valor);
  return Number.isNaN(data.getTime())
    ? "Data inválida"
    : new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: TIMEZONE_CUIABA }).format(data);
}

function dataHoraLocal(valor: string) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return "";
  const partes = new Intl.DateTimeFormat("en", {
    timeZone: TIMEZONE_CUIABA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(data);
  const mapa = Object.fromEntries(partes.map((parte) => [parte.type, parte.value]));
  const hora = mapa.hour === "24" ? "00" : mapa.hour;
  return `${mapa.year}-${mapa.month}-${mapa.day}T${hora}:${mapa.minute}:${mapa.second}`;
}

/** Interpreta o campo datetime-local como horário de Cuiabá (UTC-4). */
function isoDeDataHoraLocal(valor: string) {
  const partes = valor.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!partes) return "";
  const [, ano, mes, dia, hora, minuto, segundo = "00"] = partes;
  const utc = Date.UTC(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(minuto), Number(segundo));
  return new Date(utc + 4 * 60 * 60 * 1000).toISOString();
}

function textoStatus(status: StatusOperacaoLoja) {
  return status === "ativo" ? "Ativo" : status === "pausado" ? "Pausado" : "Rascunho";
}

function textoTipo(tipo: DadosCupomLoja["tipoDesconto"]) {
  return tipo === "porcentagem"
    ? "Porcentagem"
    : tipo === "valor_fixo"
      ? "Valor fixo"
      : tipo === "frete_gratis"
        ? "Frete grátis"
        : "Brinde / serviço";
}

function classeStatus(status: StatusOperacaoLoja) {
  return `cupons-erp__badge cupons-erp__badge--${status}`;
}

function mensagemDaResposta(corpo: unknown, fallback: string) {
  if (typeof corpo === "object" && corpo !== null) {
    const registro = corpo as { erro?: unknown; error?: unknown; message?: unknown };
    if (typeof registro.erro === "string") return registro.erro;
    if (typeof registro.error === "string") return registro.error;
    if (typeof registro.message === "string") return registro.message;
  }
  return fallback;
}

async function lerResposta<T>(resposta: Response, fallback: string): Promise<T> {
  const corpo = (await resposta.json().catch(() => ({}))) as T;
  if (!resposta.ok) throw new Error(mensagemDaResposta(corpo, `${fallback} (${resposta.status}).`));
  return corpo;
}

function dadosDoCupom(cupom: CupomLoja): DadosCupomLoja {
  return {
    codigo: cupom.codigo,
    titulo: cupom.titulo,
    descricao: cupom.descricao,
    tipoDesconto: cupom.tipoDesconto,
    valorDesconto: cupom.valorDesconto,
    status: cupom.status,
    regras: {
      valorMinimoPedidoCentavos: cupom.regras.valorMinimoPedidoCentavos,
      valorMaximoDescontoCentavos: cupom.regras.valorMaximoDescontoCentavos,
      limiteUsoGlobal: cupom.regras.limiteUsoGlobal,
      limitePorCpf: cupom.regras.limitePorCpf,
      apenasPrimeiraCompra: cupom.regras.apenasPrimeiraCompra,
      bairrosPermitidos: [...cupom.regras.bairrosPermitidos],
      categoriasPermitidas: [...cupom.regras.categoriasPermitidas],
      dataInicioIso: cupom.regras.dataInicioIso,
      dataFimIso: cupom.regras.dataFimIso,
    },
    canaisDivulgacao: [...cupom.canaisDivulgacao],
    copyWhatsappSugerida: cupom.copyWhatsappSugerida,
  };
}

function listaDoTexto(valor: string) {
  return valor
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function textoDaLista(lista: string[]) {
  return lista.join(", ");
}

function validarDados(dados: DadosCupomLoja): ErroFormulario {
  const erros: ErroFormulario = {};
  if (!dados.codigo.trim()) erros.codigo = "Informe o código do cupom.";
  if (!dados.titulo.trim()) erros.titulo = "Informe o título do cupom.";
  if (dados.tipoDesconto === "porcentagem" && (dados.valorDesconto < 0 || dados.valorDesconto > 100)) {
    erros.valorDesconto = "A porcentagem deve estar entre 0 e 100.";
  }
  if (dados.tipoDesconto !== "porcentagem" && dados.valorDesconto < 0) {
    erros.valorDesconto = "Informe um valor de desconto válido.";
  }
  if (dados.regras.valorMinimoPedidoCentavos < 0) erros.valorMinimoPedidoCentavos = "Não pode ser negativo.";
  if (dados.regras.valorMaximoDescontoCentavos !== null && dados.regras.valorMaximoDescontoCentavos < 0) {
    erros.valorMaximoDescontoCentavos = "Deixe vazio para não limitar o teto ou informe um valor positivo.";
  }
  if (dados.regras.limiteUsoGlobal < 0) erros.limiteUsoGlobal = "Use 0 para sem limite.";
  if (dados.regras.limitePorCpf < 0) erros.limitePorCpf = "Use 0 para sem limite.";
  if (!dados.regras.dataInicioIso) erros.dataInicioIso = "Informe o início da validade.";
  if (!dados.regras.dataFimIso) erros.dataFimIso = "Informe o fim da validade.";
  if (dados.regras.dataInicioIso && dados.regras.dataFimIso && dados.regras.dataFimIso < dados.regras.dataInicioIso) {
    erros.dataFimIso = "O fim da validade deve ser posterior ao início.";
  }
  return erros;
}

function descricaoMetricas(cupom: CupomLoja) {
  return `${cupom.usosAtuais} uso(s) · ${reais(cupom.totalEconomizadoCentavos)} economizados · ${reais(cupom.totalVendasGeradasCentavos)} em vendas`;
}

export function PainelCuponsPromocoesErpKytto({ empresaAtivaId, exibirToast }: PropsPainelCuponsPromocoesErpKytto) {
  const [contexto, setContexto] = useState<ContextoOperacaoLoja | null>(null);
  const [cupons, setCupons] = useState<CupomLoja[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | StatusOperacaoLoja>("todos");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | DadosCupomLoja["tipoDesconto"]>("todos");
  const [modal, setModal] = useState<Modal | null>(null);
  const [formDraft, setFormDraft] = useState<DadosCupomLoja | null>(null);
  const [formOriginal, setFormOriginal] = useState("");
  const [errosFormulario, setErrosFormulario] = useState<ErroFormulario>({});
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [acaoCupomId, setAcaoCupomId] = useState<string | null>(null);
  const [cupomParaExcluir, setCupomParaExcluir] = useState<CupomLoja | null>(null);
  const [testadorAberto, setTestadorAberto] = useState(false);
  const [codigoTeste, setCodigoTeste] = useState("");
  const [valorPedidoTeste, setValorPedidoTeste] = useState("");
  const [bairroTeste, setBairroTeste] = useState("");
  const [resultadoTeste, setResultadoTeste] = useState<ResultadoAvaliacaoCupom | null>(null);
  const sequencia = useRef(0);
  const mutacaoAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      sequencia.current += 1;
      mutacaoAbort.current?.abort();
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tentativa é o acionamento explícito de recarregar/tentar novamente.
  useEffect(() => {
    const atual = ++sequencia.current;
    const controlador = new AbortController();
    mutacaoAbort.current?.abort();
    setCarregando(true);
    setErro(null);
    setContexto(null);
    setCupons([]);
    setModal(null);
    setFormDraft(null);
    setFormOriginal("");
    setErrosFormulario({});
    setErroFormulario(null);
    setCupomParaExcluir(null);
    setSalvando(false);
    setAcaoCupomId(null);

    const carregar = async () => {
      try {
        const resposta = await fetchAutenticado(`/api/erp/loja/cupons?empresa=${encodeURIComponent(empresaAtivaId)}`, {
          signal: controlador.signal,
        });
        const corpo = await lerResposta<RespostaCuponsLoja>(resposta, "Não foi possível carregar os cupons");
        if (controlador.signal.aborted || atual !== sequencia.current) return;
        setContexto({
          empresaId: corpo.empresaId,
          empresaNome: corpo.empresaNome,
          podeEditar: corpo.podeEditar === true,
          modo: corpo.modo,
        });
        setCupons(Array.isArray(corpo.cupons) ? corpo.cupons : []);
      } catch (capturado) {
        if (controlador.signal.aborted || atual !== sequencia.current) return;
        setErro(capturado instanceof Error ? capturado.message : "Não foi possível carregar os cupons desta empresa.");
      } finally {
        if (!controlador.signal.aborted && atual === sequencia.current) setCarregando(false);
      }
    };

    void carregar();
    return () => controlador.abort();
  }, [empresaAtivaId, tentativa]);

  const podeEditar = contexto?.podeEditar === true;
  const queryEmpresa = `?empresa=${encodeURIComponent(contexto?.empresaId ?? empresaAtivaId)}`;
  const formularioSujo = Boolean(formDraft && JSON.stringify(formDraft) !== formOriginal);
  const cuponsFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase("pt-BR");
    return cupons.filter((cupom) => {
      if (filtroStatus !== "todos" && cupom.status !== filtroStatus) return false;
      if (filtroTipo !== "todos" && cupom.tipoDesconto !== filtroTipo) return false;
      if (!termo) return true;
      return [cupom.codigo, cupom.titulo, cupom.descricao].some((campo) =>
        campo.toLocaleLowerCase("pt-BR").includes(termo),
      );
    });
  }, [busca, cupons, filtroStatus, filtroTipo]);

  const notificar = (mensagem: string) => exibirToast(mensagem);

  const metricas = useMemo(() => calcularMetricasCupons(cupons), [cupons]);

  const exportarCsv = () => {
    if (cuponsFiltrados.length === 0) {
      exibirToast("Nenhum cupom para exportar com os filtros atuais.");
      return;
    }
    const csvContent = gerarCsvCupons(cuponsFiltrados);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `cupons_erp_${empresaAtivaId || "empresa"}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    exibirToast(`Exportação concluída: ${cuponsFiltrados.length} cupom(ns) em CSV.`);
  };

  const executarTesteRapido = () => {
    const cod = codigoTeste.trim().toUpperCase();
    if (!cod) {
      exibirToast("Informe o código do cupom a ser testado.");
      return;
    }
    const cupom = cupons.find((c) => c.codigo.toUpperCase() === cod);
    if (!cupom) {
      setResultadoTeste({ valido: false, motivo: `Cupom "${cod}" não encontrado nesta empresa.`, descontoCentavos: 0 });
      return;
    }
    const valorReais = Number.parseFloat(valorPedidoTeste.replace(",", ".")) || 0;
    const valorCentavos = Math.round(valorReais * 100);
    const res = avaliarRegraCupomRapida(cupom, valorCentavos, bairroTeste.trim() || undefined);
    setResultadoTeste(res);
  };

  const abrirFormulario = (modo: ModoFormulario, item: CupomLoja | null = null) => {
    if (!podeEditar) return;
    const dados =
      modo === "novo"
        ? novoCupomLoja()
        : (() => {
            const copia = dadosDoCupom(item as CupomLoja);
            if (modo === "duplicar") {
              copia.codigo = "";
              copia.status = "rascunho";
            }
            return copia;
          })();
    setModal({
      tipo: "formulario",
      modo,
      item: modo === "editar" ? item : null,
      duplicadoDe: modo === "duplicar" ? item?.id : undefined,
    });
    setFormDraft(dados);
    setFormOriginal(JSON.stringify(dados));
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const abrirVisualizacao = (item: CupomLoja) => setModal({ tipo: "visualizacao", item });

  const fecharModal = () => {
    if (salvando) return;
    if (modal?.tipo === "formulario" && formularioSujo) {
      const confirmou = typeof window === "undefined" || window.confirm("Há alterações não salvas. Sair mesmo assim?");
      if (!confirmou) return;
    }
    setModal(null);
    setFormDraft(null);
    setFormOriginal("");
    setErrosFormulario({});
    setErroFormulario(null);
  };

  const atualizarDraft = (atualizacao: (atual: DadosCupomLoja) => DadosCupomLoja) => {
    setFormDraft((atual) => (atual ? atualizacao(atual) : atual));
  };

  const atualizarRegra = <K extends keyof DadosCupomLoja["regras"]>(campo: K, valor: DadosCupomLoja["regras"][K]) => {
    atualizarDraft((atual) => ({ ...atual, regras: { ...atual.regras, [campo]: valor } }));
    setErrosFormulario((atuais) => {
      const proximo = { ...atuais };
      delete proximo[String(campo)];
      delete proximo[`regras.${String(campo)}`];
      return proximo;
    });
  };

  const iniciarMutacao = () => {
    mutacaoAbort.current?.abort();
    const controlador = new AbortController();
    mutacaoAbort.current = controlador;
    return { controlador, atual: sequencia.current };
  };

  const mutacaoAindaAtual = (atual: number, controlador: AbortController) =>
    !controlador.signal.aborted && atual === sequencia.current;

  const salvarFormulario = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!podeEditar || !formDraft || salvando || !modal || modal.tipo !== "formulario") return;
    const erros = validarDados(formDraft);
    if (Object.keys(erros).length > 0) {
      setErrosFormulario(erros);
      setErroFormulario("Revise os campos indicados antes de salvar.");
      return;
    }
    const { controlador, atual } = iniciarMutacao();
    const item = modal.item;
    const duplicadoDe = modal.duplicadoDe;
    setSalvando(true);
    setErroFormulario(null);
    try {
      const url = `${item ? `/api/erp/loja/cupons/${encodeURIComponent(item.id)}` : "/api/erp/loja/cupons"}${queryEmpresa}`;
      const corpo = item
        ? { dados: formDraft, versao: item.versao }
        : { dados: formDraft, ...(duplicadoDe ? { duplicadoDe } : {}) };
      const resposta = await fetchAutenticado(url, {
        method: item ? "PUT" : "POST",
        headers: HEADERS_JSON,
        body: JSON.stringify(corpo),
        signal: controlador.signal,
      });
      const payload = await lerResposta<{ cupom: CupomLoja }>(resposta, "Não foi possível salvar o cupom");
      if (!mutacaoAindaAtual(atual, controlador)) return;
      if (!payload.cupom) throw new Error("A API não devolveu o cupom salvo.");
      setCupons((atuais) =>
        item
          ? atuais.map((cupom) => (cupom.id === payload.cupom.id ? payload.cupom : cupom))
          : [payload.cupom, ...atuais],
      );
      notificar(item ? "Cupom atualizado." : duplicadoDe ? "Cupom duplicado como rascunho." : "Cupom criado.");
      setModal(null);
      setFormDraft(null);
      setFormOriginal("");
      setErrosFormulario({});
    } catch (capturado) {
      if (!mutacaoAindaAtual(atual, controlador)) return;
      setErroFormulario(capturado instanceof Error ? capturado.message : "Não foi possível salvar o cupom.");
    } finally {
      if (mutacaoAindaAtual(atual, controlador)) setSalvando(false);
    }
  };

  const alterarStatus = async (cupom: CupomLoja) => {
    if (!podeEditar || acaoCupomId) return;
    const { controlador, atual } = iniciarMutacao();
    const dados = dadosDoCupom(cupom);
    dados.status = cupom.status === "ativo" ? "pausado" : "ativo";
    setAcaoCupomId(cupom.id);
    try {
      const resposta = await fetchAutenticado(`/api/erp/loja/cupons/${encodeURIComponent(cupom.id)}${queryEmpresa}`, {
        method: "PUT",
        headers: HEADERS_JSON,
        body: JSON.stringify({ dados, versao: cupom.versao }),
        signal: controlador.signal,
      });
      const payload = await lerResposta<{ cupom: CupomLoja }>(resposta, "Não foi possível alterar o status");
      if (!mutacaoAindaAtual(atual, controlador)) return;
      if (!payload.cupom) throw new Error("A API não devolveu o cupom atualizado.");
      setCupons((atuais) => atuais.map((atualCupom) => (atualCupom.id === cupom.id ? payload.cupom : atualCupom)));
      notificar(`Cupom ${dados.status === "ativo" ? "ativado" : "pausado"}.`);
    } catch (capturado) {
      if (mutacaoAindaAtual(atual, controlador))
        notificar(capturado instanceof Error ? capturado.message : "Não foi possível alterar o status.");
    } finally {
      if (mutacaoAindaAtual(atual, controlador)) setAcaoCupomId(null);
    }
  };

  const excluirCupom = async () => {
    if (!podeEditar || !cupomParaExcluir || acaoCupomId) return;
    const cupom = cupomParaExcluir;
    const { controlador, atual } = iniciarMutacao();
    setAcaoCupomId(cupom.id);
    try {
      const resposta = await fetchAutenticado(`/api/erp/loja/cupons/${encodeURIComponent(cupom.id)}${queryEmpresa}`, {
        method: "DELETE",
        headers: HEADERS_JSON,
        body: JSON.stringify({ versao: cupom.versao }),
        signal: controlador.signal,
      });
      const payload = await lerResposta<{ ok: true }>(resposta, "Não foi possível excluir o cupom");
      if (!mutacaoAindaAtual(atual, controlador)) return;
      if (payload.ok !== true) throw new Error("A API não confirmou a exclusão.");
      setCupons((atuais) => atuais.filter((atualCupom) => atualCupom.id !== cupom.id));
      setCupomParaExcluir(null);
      notificar("Cupom excluído.");
    } catch (capturado) {
      if (mutacaoAindaAtual(atual, controlador))
        notificar(capturado instanceof Error ? capturado.message : "Não foi possível excluir o cupom.");
    } finally {
      if (mutacaoAindaAtual(atual, controlador)) setAcaoCupomId(null);
    }
  };

  const copiar = async (texto: string, mensagem: string) => {
    try {
      if (!navigator.clipboard) throw new Error("A área de transferência não está disponível neste navegador.");
      await navigator.clipboard.writeText(texto);
      notificar(mensagem);
    } catch (capturado) {
      notificar(
        capturado instanceof Error ? `Não foi possível copiar: ${capturado.message}` : "Não foi possível copiar.",
      );
    }
  };

  const copiarLink = (codigo: string) => {
    const origem = typeof window === "undefined" ? "" : window.location.origin;
    const link = `${origem}/loja-resolve?cupom=${encodeURIComponent(codigo)}`;
    void copiar(link, "Link copiado para a área de transferência.");
  };

  const erroCampo = (campo: string) => errosFormulario[campo] ?? errosFormulario[`regras.${campo}`];

  const renderFormulario = () => {
    if (!formDraft || !modal || modal.tipo !== "formulario") return null;
    const descontoMonetario = formDraft.tipoDesconto === "valor_fixo";
    const descontoNumerico = formDraft.tipoDesconto === "porcentagem" || descontoMonetario;
    const canais = formDraft.canaisDivulgacao;
    return (
      <div className="cupons-erp__overlay" role="presentation">
        <div className="cupons-erp__modal" role="dialog" aria-modal="true" aria-labelledby="cupom-form-titulo">
          <div className="cupons-erp__modal-header">
            <div>
              <h2 id="cupom-form-titulo">
                {modal.modo === "novo" ? "Novo cupom" : modal.modo === "duplicar" ? "Duplicar cupom" : "Editar cupom"}
              </h2>
              <p>
                {modal.modo === "duplicar"
                  ? "Revise a cópia antes de salvar; ela começa como rascunho e sem código."
                  : "Dados comerciais persistidos na empresa ativa."}
              </p>
            </div>
            <button type="button" className="cupons-erp__close" onClick={fecharModal} aria-label="Fechar">
              <X size={17} />
            </button>
          </div>
          <form onSubmit={salvarFormulario}>
            <div className="cupons-erp__modal-body">
              <div className="cupons-erp__notice">
                <strong>Regra operacional:</strong> simulação não consome usos nem comprova primeira compra ou
                identidade. Limite por CPF e primeira compra só podem ser verificados em pedido autenticado.
              </div>
              <div className="cupons-erp__form-grid">
                <Campo
                  id="cupom-codigo"
                  label="Código"
                  erro={errosFormulario.codigo}
                  ajuda="Código único exibido ao cliente."
                  classe="cupons-erp__field--wide"
                >
                  <input
                    id="cupom-codigo"
                    value={formDraft.codigo}
                    onChange={(evento) => {
                      atualizarDraft((atual) => ({ ...atual, codigo: evento.target.value }));
                      setErrosFormulario((atuais) => ({ ...atuais, codigo: "" }));
                    }}
                    autoComplete="off"
                  />
                </Campo>
                <Campo id="cupom-status" label="Status" erro={errosFormulario.status}>
                  <select
                    id="cupom-status"
                    value={formDraft.status}
                    onChange={(evento) =>
                      atualizarDraft((atual) => ({ ...atual, status: evento.target.value as StatusOperacaoLoja }))
                    }
                  >
                    <option value="rascunho">Rascunho</option>
                    <option value="ativo">Ativo</option>
                    <option value="pausado">Pausado</option>
                  </select>
                </Campo>
                <Campo id="cupom-titulo" label="Título" erro={errosFormulario.titulo} classe="cupons-erp__field--wide">
                  <input
                    id="cupom-titulo"
                    value={formDraft.titulo}
                    onChange={(evento) => {
                      atualizarDraft((atual) => ({ ...atual, titulo: evento.target.value }));
                      setErrosFormulario((atuais) => ({ ...atuais, titulo: "" }));
                    }}
                  />
                </Campo>
                <Campo id="cupom-descricao" label="Descrição" classe="cupons-erp__field--full">
                  <textarea
                    id="cupom-descricao"
                    value={formDraft.descricao}
                    onChange={(evento) => atualizarDraft((atual) => ({ ...atual, descricao: evento.target.value }))}
                  />
                </Campo>
                <Campo id="cupom-tipo" label="Tipo de desconto" erro={errosFormulario.tipoDesconto}>
                  <select
                    id="cupom-tipo"
                    value={formDraft.tipoDesconto}
                    onChange={(evento) => {
                      const tipo = evento.target.value as DadosCupomLoja["tipoDesconto"];
                      atualizarDraft((atual) => ({
                        ...atual,
                        tipoDesconto: tipo,
                        valorDesconto: tipo === "frete_gratis" || tipo === "brinde_servico" ? 0 : atual.valorDesconto,
                      }));
                    }}
                  >
                    <option value="porcentagem">Porcentagem</option>
                    <option value="valor_fixo">Valor fixo</option>
                    <option value="frete_gratis">Frete grátis</option>
                    <option value="brinde_servico">Brinde / serviço</option>
                  </select>
                </Campo>
                <Campo
                  id="cupom-valor-desconto"
                  label="Valor do desconto"
                  erro={errosFormulario.valorDesconto}
                  ajuda={
                    formDraft.tipoDesconto === "porcentagem"
                      ? "Informe a porcentagem, sem o símbolo %."
                      : "Para valor fixo, informe reais; a API recebe centavos."
                  }
                >
                  <input
                    id="cupom-valor-desconto"
                    type="number"
                    min="0"
                    max={formDraft.tipoDesconto === "porcentagem" ? "100" : undefined}
                    step={formDraft.tipoDesconto === "porcentagem" ? "0.01" : "0.01"}
                    value={
                      descontoNumerico
                        ? descontoMonetario
                          ? formDraft.valorDesconto / 100
                          : formDraft.valorDesconto
                        : 0
                    }
                    disabled={!descontoNumerico}
                    onChange={(evento) =>
                      atualizarDraft((atual) => ({
                        ...atual,
                        valorDesconto: descontoMonetario
                          ? centavos(evento.target.value)
                          : lerNumero(evento.target.value),
                      }))
                    }
                  />
                </Campo>
                <Campo
                  id="cupom-minimo"
                  label="Pedido mínimo"
                  erro={erroCampo("valorMinimoPedidoCentavos")}
                  ajuda="Informe reais; 0 significa sem mínimo."
                >
                  <input
                    id="cupom-minimo"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formDraft.regras.valorMinimoPedidoCentavos / 100}
                    onChange={(evento) => atualizarRegra("valorMinimoPedidoCentavos", centavos(evento.target.value))}
                  />
                </Campo>
                <Campo
                  id="cupom-teto"
                  label="Teto de desconto"
                  erro={erroCampo("valorMaximoDescontoCentavos")}
                  ajuda="Reais; deixe vazio para não limitar."
                >
                  <input
                    id="cupom-teto"
                    type="number"
                    min="0"
                    step="0.01"
                    value={
                      formDraft.regras.valorMaximoDescontoCentavos === null
                        ? ""
                        : formDraft.regras.valorMaximoDescontoCentavos / 100
                    }
                    onChange={(evento) =>
                      atualizarRegra("valorMaximoDescontoCentavos", centavosNulo(evento.target.value))
                    }
                  />
                </Campo>
                <Campo
                  id="cupom-limite-global"
                  label="Limite global"
                  erro={erroCampo("limiteUsoGlobal")}
                  ajuda="Quantidade máxima; 0 = sem limite."
                >
                  <input
                    id="cupom-limite-global"
                    type="number"
                    min="0"
                    step="1"
                    value={formDraft.regras.limiteUsoGlobal}
                    onChange={(evento) =>
                      atualizarRegra("limiteUsoGlobal", Math.max(0, Math.floor(lerNumero(evento.target.value))))
                    }
                  />
                </Campo>
                <Campo
                  id="cupom-limite-cpf"
                  label="Limite por CPF"
                  erro={erroCampo("limitePorCpf")}
                  ajuda="0 = sem limite; exige pedido autenticado."
                >
                  <input
                    id="cupom-limite-cpf"
                    type="number"
                    min="0"
                    step="1"
                    value={formDraft.regras.limitePorCpf}
                    onChange={(evento) =>
                      atualizarRegra("limitePorCpf", Math.max(0, Math.floor(lerNumero(evento.target.value))))
                    }
                  />
                </Campo>
                <Campo
                  id="cupom-inicio"
                  label="Início da validade"
                  erro={erroCampo("dataInicioIso")}
                  ajuda="Horário local de Cuiabá; enviado à API como ISO UTC."
                  classe="cupons-erp__field--wide"
                >
                  <input
                    id="cupom-inicio"
                    type="datetime-local"
                    step="1"
                    value={dataHoraLocal(formDraft.regras.dataInicioIso)}
                    onChange={(evento) => atualizarRegra("dataInicioIso", isoDeDataHoraLocal(evento.target.value))}
                  />
                </Campo>
                <Campo
                  id="cupom-fim"
                  label="Fim da validade"
                  erro={erroCampo("dataFimIso")}
                  ajuda="Horário local de Cuiabá; enviado à API como ISO UTC."
                  classe="cupons-erp__field--wide"
                >
                  <input
                    id="cupom-fim"
                    type="datetime-local"
                    step="1"
                    value={dataHoraLocal(formDraft.regras.dataFimIso)}
                    onChange={(evento) => atualizarRegra("dataFimIso", isoDeDataHoraLocal(evento.target.value))}
                  />
                </Campo>
                <div className="cupons-erp__field cupons-erp__field--checkbox">
                  <input
                    id="cupom-primeira-compra"
                    type="checkbox"
                    checked={formDraft.regras.apenasPrimeiraCompra}
                    onChange={(evento) => atualizarRegra("apenasPrimeiraCompra", evento.target.checked)}
                  />
                  <div>
                    <label htmlFor="cupom-primeira-compra">Apenas primeira compra</label>
                    <small>Exige pedido autenticado; a simulação não comprova esta condição.</small>
                  </div>
                </div>
                <Campo
                  id="cupom-bairros"
                  label="Bairros permitidos"
                  ajuda="Separe por vírgula; vazio = todos os bairros."
                  classe="cupons-erp__field--wide"
                >
                  <input
                    id="cupom-bairros"
                    value={textoDaLista(formDraft.regras.bairrosPermitidos)}
                    onChange={(evento) => atualizarRegra("bairrosPermitidos", listaDoTexto(evento.target.value))}
                  />
                </Campo>
                <Campo
                  id="cupom-categorias"
                  label="Categorias permitidas"
                  ajuda="Separe por vírgula; vazio = todas as categorias."
                  classe="cupons-erp__field--wide"
                >
                  <input
                    id="cupom-categorias"
                    value={textoDaLista(formDraft.regras.categoriasPermitidas)}
                    onChange={(evento) => atualizarRegra("categoriasPermitidas", listaDoTexto(evento.target.value))}
                  />
                </Campo>
                <div className="cupons-erp__field cupons-erp__field--full">
                  <span className="cupons-erp__label">Canais de divulgação</span>
                  <small className="cupons-erp__help">
                    Apenas cadastro de preferência; este painel não envia mensagens nem dispara campanhas.
                  </small>
                  <div className="cupons-erp__checks">
                    {CANAIS.map((canal) => (
                      <label key={canal.valor} className="cupons-erp__check">
                        <input
                          type="checkbox"
                          checked={canais.includes(canal.valor)}
                          onChange={(evento) =>
                            atualizarDraft((atual) => ({
                              ...atual,
                              canaisDivulgacao: evento.target.checked
                                ? [...atual.canaisDivulgacao, canal.valor]
                                : atual.canaisDivulgacao.filter((item) => item !== canal.valor),
                            }))
                          }
                        />
                        {canal.texto}
                      </label>
                    ))}
                  </div>
                </div>
                <Campo
                  id="cupom-copy"
                  label="Copy sugerida para WhatsApp (opcional)"
                  ajuda="Texto armazenado como referência; não é enviado por este painel."
                  classe="cupons-erp__field--full"
                >
                  <textarea
                    id="cupom-copy"
                    value={formDraft.copyWhatsappSugerida}
                    onChange={(evento) =>
                      atualizarDraft((atual) => ({ ...atual, copyWhatsappSugerida: evento.target.value }))
                    }
                  />
                </Campo>
              </div>
            </div>
            <div className="cupons-erp__modal-footer">
              {erroFormulario ? (
                <span className="cupons-erp__form-error" role="alert">
                  {erroFormulario}
                </span>
              ) : null}
              <button type="button" className="cupons-erp__button-quiet" onClick={fecharModal} disabled={salvando}>
                Cancelar
              </button>
              <button type="submit" className="cupons-erp__button-primary" disabled={salvando || !podeEditar}>
                {salvando ? "Salvando…" : "Salvar"}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  const renderVisualizacao = () => {
    if (modal?.tipo !== "visualizacao") return null;
    const cupom = modal.item;
    return (
      <div className="cupons-erp__overlay" role="presentation">
        <div
          className="cupons-erp__modal cupons-erp__modal--small"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cupom-ver-titulo"
        >
          <div className="cupons-erp__modal-header">
            <div>
              <h2 id="cupom-ver-titulo">Ver cupom</h2>
              <p>{cupom.codigo || "Sem código"} · dados somente leitura</p>
            </div>
            <button type="button" className="cupons-erp__close" onClick={fecharModal} aria-label="Fechar">
              <X size={17} />
            </button>
          </div>
          <div className="cupons-erp__modal-body">
            <div className="cupons-erp__view-title">
              <div>
                <span className={classeStatus(cupom.status)}>{textoStatus(cupom.status)}</span>
                <h3>{cupom.titulo || "Sem título"}</h3>
              </div>
              <strong>
                {cupom.tipoDesconto === "porcentagem"
                  ? `${cupom.valorDesconto}%`
                  : cupom.tipoDesconto === "valor_fixo"
                    ? reais(cupom.valorDesconto)
                    : textoTipo(cupom.tipoDesconto)}
              </strong>
            </div>
            <p className="cupons-erp__view-description">{cupom.descricao || "Sem descrição."}</p>
            <dl className="cupons-erp__view-grid">
              <div>
                <dt>Pedido mínimo</dt>
                <dd>{reais(cupom.regras.valorMinimoPedidoCentavos)}</dd>
              </div>
              <div>
                <dt>Teto de desconto</dt>
                <dd>
                  {cupom.regras.valorMaximoDescontoCentavos === null
                    ? "Sem teto"
                    : reais(cupom.regras.valorMaximoDescontoCentavos)}
                </dd>
              </div>
              <div>
                <dt>Validade</dt>
                <dd>
                  {dataCurta(cupom.regras.dataInicioIso)} a {dataCurta(cupom.regras.dataFimIso)}
                </dd>
              </div>
              <div>
                <dt>Limite global</dt>
                <dd>{cupom.regras.limiteUsoGlobal === 0 ? "Sem limite" : cupom.regras.limiteUsoGlobal}</dd>
              </div>
              <div>
                <dt>Limite por CPF</dt>
                <dd>{cupom.regras.limitePorCpf === 0 ? "Sem limite" : cupom.regras.limitePorCpf}</dd>
              </div>
              <div>
                <dt>Primeira compra</dt>
                <dd>{cupom.regras.apenasPrimeiraCompra ? "Sim, pedido autenticado" : "Não"}</dd>
              </div>
              <div>
                <dt>Bairros</dt>
                <dd>{cupom.regras.bairrosPermitidos.length ? cupom.regras.bairrosPermitidos.join(", ") : "Todos"}</dd>
              </div>
              <div>
                <dt>Categorias</dt>
                <dd>
                  {cupom.regras.categoriasPermitidas.length ? cupom.regras.categoriasPermitidas.join(", ") : "Todas"}
                </dd>
              </div>
              <div>
                <dt>Canais cadastrados</dt>
                <dd>{cupom.canaisDivulgacao.length ? cupom.canaisDivulgacao.join(", ") : "Nenhum"}</dd>
              </div>
            </dl>
            <section className="cupons-erp__metrics" aria-label="Métricas do servidor">
              <strong>Métricas registradas pelo servidor</strong>
              <span>Usos atuais: {cupom.usosAtuais}</span>
              <span>Total economizado: {reais(cupom.totalEconomizadoCentavos)}</span>
              <span>Vendas geradas: {reais(cupom.totalVendasGeradasCentavos)}</span>
            </section>
          </div>
          <div className="cupons-erp__modal-footer">
            <button type="button" className="cupons-erp__button-quiet" onClick={fecharModal}>
              Fechar
            </button>
            {podeEditar ? (
              <button
                type="button"
                className="cupons-erp__button-primary"
                onClick={() => abrirFormulario("editar", cupom)}
              >
                Editar
              </button>
            ) : null}
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="cupons-erp" aria-label="Cupons ERP">
      <div className="cupons-erp__head">
        <div>
          <p className="cupons-erp__eyebrow">ERP · Loja</p>
          <h2>Cupons e promoções</h2>
          <p className="cupons-erp__subtitle">
            Cadastro comercial por empresa, com regras, validade e métricas somente leitura vindas do servidor.
          </p>
        </div>
        <button
          type="button"
          className="cupons-erp__button-primary"
          onClick={() => abrirFormulario("novo")}
          disabled={!podeEditar || carregando}
          title={!podeEditar ? "Somente leitura" : undefined}
        >
          <Plus size={16} /> Novo cupom
        </button>
      </div>

      {contexto ? (
        <div className={`cupons-erp__context${contexto.podeEditar ? "" : " cupons-erp__context--readonly"}`}>
          <div>
            <strong>{contexto.empresaNome}</strong>
            <small>Empresa ativa · {contexto.empresaId}</small>
          </div>
          <span>{contexto.podeEditar ? "Edição disponível" : "Somente leitura"}</span>
        </div>
      ) : null}
      {contexto?.modo === "memoria" ? (
        <div className="cupons-erp__notice cupons-erp__notice--warning">
          <strong>Modo memória:</strong> a API informou que os dados podem não persistir como em uma operação
          PostgreSQL.
        </div>
      ) : null}
      {!podeEditar && contexto ? (
        <div className="cupons-erp__notice">
          <strong>Acesso somente leitura:</strong> você pode consultar, copiar código ou link, mas não alterar os
          cupons.
        </div>
      ) : null}

      {erro ? (
        <div className="cupons-erp__error" role="alert">
          <h3>Não foi possível carregar os cupons</h3>
          <p>{erro}</p>
          <button
            type="button"
            className="cupons-erp__button-secondary"
            onClick={() => setTentativa((valor) => valor + 1)}
          >
            <RefreshCw size={15} /> Tentar novamente
          </button>
        </div>
      ) : carregando ? (
        <div className="cupons-erp__loading" aria-live="polite">
          Carregando cupons…
        </div>
      ) : (
        <>
          {cupons.length > 0 ? (
            <section className="cupons-erp__metricas" aria-label="Resumo operacional de cupons">
              <div className="cupons-erp__metrica-card">
                <span className="cupons-erp__metrica-valor">{metricas.total}</span>
                <span className="cupons-erp__metrica-rotulo">Cupons cadastrados</span>
              </div>
              <div className="cupons-erp__metrica-card">
                <span className="cupons-erp__metrica-valor cupons-erp__metrica-valor--sucesso">{metricas.ativos}</span>
                <span className="cupons-erp__metrica-rotulo">Cupons ativos</span>
              </div>
              <div className="cupons-erp__metrica-card">
                <span className="cupons-erp__metrica-valor">{reais(metricas.totalEconomizadoCentavos)}</span>
                <span className="cupons-erp__metrica-rotulo">Total economizado</span>
              </div>
              <div className="cupons-erp__metrica-card">
                <span className="cupons-erp__metrica-valor">{reais(metricas.totalVendasGeradasCentavos)}</span>
                <span className="cupons-erp__metrica-rotulo">Vendas geradas</span>
              </div>
            </section>
          ) : null}

          <div className="cupons-erp__toolbar">
            <div className="cupons-erp__search">
              <Search size={16} aria-hidden="true" />
              <label className="sr-only" htmlFor="busca-cupons">
                Buscar cupons
              </label>
              <input
                id="busca-cupons"
                placeholder="Buscar por código, título ou descrição"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
              />
            </div>
            <select
              aria-label="Filtrar por status"
              value={filtroStatus}
              onChange={(evento) => setFiltroStatus(evento.target.value as "todos" | StatusOperacaoLoja)}
            >
              <option value="todos">Todos os status</option>
              <option value="rascunho">Rascunho</option>
              <option value="ativo">Ativo</option>
              <option value="pausado">Pausado</option>
            </select>
            <select
              aria-label="Filtrar por tipo de desconto"
              value={filtroTipo}
              onChange={(evento) => setFiltroTipo(evento.target.value as "todos" | DadosCupomLoja["tipoDesconto"])}
            >
              <option value="todos">Todos os tipos</option>
              <option value="porcentagem">Porcentagem</option>
              <option value="valor_fixo">Valor fixo</option>
              <option value="frete_gratis">Frete grátis</option>
              <option value="brinde_servico">Brinde / serviço</option>
            </select>
            <button
              type="button"
              className="cupons-erp__button-quiet"
              onClick={exportarCsv}
              disabled={carregando || cuponsFiltrados.length === 0}
              title="Exportar cupons em CSV"
            >
              <Download size={15} /> Exportar CSV
            </button>
            <button
              type="button"
              className={`cupons-erp__button-quiet ${testadorAberto ? "cupons-erp__button-quiet--ativo" : ""}`}
              onClick={() => setTestadorAberto((prev) => !prev)}
              title="Testar regras de cupom no ERP"
            >
              <Calculator size={15} /> {testadorAberto ? "Fechar teste" : "Testar cupom"}
            </button>
          </div>

          {testadorAberto ? (
            <section className="cupons-erp__testador" aria-label="Testador de cupons no ERP">
              <div className="cupons-erp__testador-cabecalho">
                <Calculator size={16} />
                <strong>Simulador rápido de regras de cupom</strong>
                <small>Validação local de regras para atendimento e conferência antes da divulgação</small>
              </div>
              <div className="cupons-erp__testador-grid">
                <label>
                  <span>Código do cupom</span>
                  <input
                    placeholder="Ex: BEMVINDO10"
                    value={codigoTeste}
                    onChange={(e) => setCodigoTeste(e.target.value.toUpperCase())}
                  />
                </label>
                <label>
                  <span>Valor do pedido (R$)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Ex: 150.00"
                    value={valorPedidoTeste}
                    onChange={(e) => setValorPedidoTeste(e.target.value)}
                  />
                </label>
                <label>
                  <span>Bairro (opcional)</span>
                  <input
                    placeholder="Ex: Centro"
                    value={bairroTeste}
                    onChange={(e) => setBairroTeste(e.target.value)}
                  />
                </label>
                <button type="button" className="cupons-erp__button-secondary" onClick={executarTesteRapido}>
                  Testar regra
                </button>
              </div>
              {resultadoTeste ? (
                <div
                  className={`cupons-erp__testador-resultado ${resultadoTeste.valido ? "cupons-erp__testador-resultado--valido" : "cupons-erp__testador-resultado--invalido"}`}
                >
                  {resultadoTeste.valido ? (
                    <span>
                      ✓ <strong>Cupom válido!</strong> Desconto aplicável: {reais(resultadoTeste.descontoCentavos)}.
                    </span>
                  ) : (
                    <span>
                      ✕ <strong>Não elegível:</strong> {resultadoTeste.motivo}
                    </span>
                  )}
                </div>
              ) : null}
            </section>
          ) : null}

          {cupons.length === 0 ? (
            <div className="cupons-erp__empty">
              <h3>Nenhum cupom cadastrado</h3>
              <p>Os cupons desta empresa aparecerão aqui depois do primeiro cadastro.</p>
              {podeEditar ? (
                <button type="button" className="cupons-erp__button-primary" onClick={() => abrirFormulario("novo")}>
                  <Plus size={15} /> Novo cupom
                </button>
              ) : null}
            </div>
          ) : cuponsFiltrados.length === 0 ? (
            <div className="cupons-erp__empty">
              <h3>Nenhum resultado</h3>
              <p>Ajuste a busca ou os filtros para encontrar um cupom.</p>
            </div>
          ) : (
            <div className="cupons-erp__table-wrap">
              <table>
                <caption className="sr-only">Cupons da empresa ativa</caption>
                <thead>
                  <tr>
                    <th scope="col">Cupom</th>
                    <th scope="col">Desconto</th>
                    <th scope="col">Regras</th>
                    <th scope="col">Validade</th>
                    <th scope="col">Métricas do servidor</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {cuponsFiltrados.map((cupom) => (
                    <tr key={cupom.id}>
                      <td>
                        <button
                          type="button"
                          className="cupons-erp__code"
                          onClick={() => void copiar(cupom.codigo, "Código copiado para a área de transferência.")}
                          title="Copiar código"
                        >
                          {cupom.codigo || "(sem código)"}
                          <Copy size={13} />
                        </button>
                        <strong>{cupom.titulo || "Sem título"}</strong>
                        <span className="cupons-erp__meta">{cupom.descricao || "Sem descrição"}</span>
                      </td>
                      <td>
                        <span className={classeStatus(cupom.status)}>{textoStatus(cupom.status)}</span>
                        <strong>
                          {cupom.tipoDesconto === "porcentagem"
                            ? `${cupom.valorDesconto}%`
                            : cupom.tipoDesconto === "valor_fixo"
                              ? reais(cupom.valorDesconto)
                              : textoTipo(cupom.tipoDesconto)}
                        </strong>
                        <span className="cupons-erp__meta">{textoTipo(cupom.tipoDesconto)}</span>
                      </td>
                      <td>
                        <span className="cupons-erp__meta">
                          Pedido mínimo: {reais(cupom.regras.valorMinimoPedidoCentavos)}
                        </span>
                        <span className="cupons-erp__meta">
                          CPF: {cupom.regras.limitePorCpf === 0 ? "sem limite" : cupom.regras.limitePorCpf}
                        </span>
                        <span className="cupons-erp__meta">
                          {cupom.regras.apenasPrimeiraCompra ? "Primeira compra" : "Compra recorrente"}
                        </span>
                      </td>
                      <td>
                        <span className="cupons-erp__meta">
                          {dataCurta(cupom.regras.dataInicioIso)} — {dataCurta(cupom.regras.dataFimIso)}
                        </span>
                      </td>
                      <td>
                        <span className="cupons-erp__metrics-inline">{descricaoMetricas(cupom)}</span>
                      </td>
                      <td>
                        <div className="cupons-erp__actions">
                          <button
                            type="button"
                            className="cupons-erp__button-quiet"
                            onClick={() => abrirVisualizacao(cupom)}
                            title="Ver cupom"
                            aria-label={`Ver cupom ${cupom.codigo}`}
                          >
                            <Eye size={14} /> Ver
                          </button>
                          <button
                            type="button"
                            className="cupons-erp__button-secondary"
                            onClick={() => abrirFormulario("editar", cupom)}
                            disabled={!podeEditar || acaoCupomId === cupom.id}
                            title={!podeEditar ? "Somente leitura" : "Editar cupom"}
                            aria-label={`Editar cupom ${cupom.codigo}`}
                          >
                            <Pencil size={14} /> Editar
                          </button>
                          <button
                            type="button"
                            className="cupons-erp__button-quiet"
                            onClick={() => abrirFormulario("duplicar", cupom)}
                            disabled={!podeEditar || acaoCupomId === cupom.id}
                            title={!podeEditar ? "Somente leitura" : "Duplicar cupom"}
                            aria-label={`Duplicar cupom ${cupom.codigo}`}
                          >
                            <Copy size={14} /> Duplicar
                          </button>
                          <button
                            type="button"
                            className="cupons-erp__button-quiet"
                            onClick={() => void alterarStatus(cupom)}
                            disabled={!podeEditar || acaoCupomId === cupom.id}
                            title={cupom.status === "ativo" ? "Pausar cupom" : "Ativar cupom"}
                            aria-label={`${cupom.status === "ativo" ? "Pausar" : "Ativar"} cupom ${cupom.codigo}`}
                          >
                            {cupom.status === "ativo" ? <Pause size={14} /> : <Play size={14} />}
                            {cupom.status === "ativo" ? "Pausar" : "Ativar"}
                          </button>
                          <button
                            type="button"
                            className="cupons-erp__button-quiet"
                            onClick={() => copiarLink(cupom.codigo)}
                            title="Copiar link do cupom"
                            aria-label={`Copiar link do cupom ${cupom.codigo}`}
                          >
                            <Link size={14} /> Link
                          </button>
                          <button
                            type="button"
                            className="cupons-erp__button-danger"
                            onClick={() => setCupomParaExcluir(cupom)}
                            disabled={!podeEditar || acaoCupomId === cupom.id}
                            title={!podeEditar ? "Somente leitura" : "Excluir cupom"}
                            aria-label={`Excluir cupom ${cupom.codigo}`}
                          >
                            <Trash2 size={14} /> Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {renderFormulario()}
      {renderVisualizacao()}
      {cupomParaExcluir ? (
        <div className="cupons-erp__overlay" role="presentation">
          <div
            className="cupons-erp__modal cupons-erp__modal--small"
            role="dialog"
            aria-modal="true"
            aria-labelledby="excluir-cupom-titulo"
          >
            <div className="cupons-erp__modal-header">
              <div>
                <h2 id="excluir-cupom-titulo">Excluir cupom</h2>
                <p>Esta ação remove o cadastro da listagem da empresa.</p>
              </div>
              <button
                type="button"
                className="cupons-erp__close"
                onClick={() => setCupomParaExcluir(null)}
                disabled={Boolean(acaoCupomId)}
                aria-label="Fechar"
              >
                <X size={17} />
              </button>
            </div>
            <div className="cupons-erp__modal-body">
              <p>
                Confirma a exclusão do cupom <strong>{cupomParaExcluir.codigo || "sem código"}</strong>? O servidor fará
                a exclusão conforme a versão atual.
              </p>
            </div>
            <div className="cupons-erp__modal-footer">
              <button
                type="button"
                className="cupons-erp__button-quiet"
                onClick={() => setCupomParaExcluir(null)}
                disabled={Boolean(acaoCupomId)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="cupons-erp__button-danger"
                onClick={() => void excluirCupom()}
                disabled={Boolean(acaoCupomId)}
              >
                {acaoCupomId ? "Excluindo…" : "Confirmar exclusão"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
