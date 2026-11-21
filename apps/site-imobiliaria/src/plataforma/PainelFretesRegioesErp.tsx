import {
  AlertCircle,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  LoaderCircle,
  MapPinned,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import type { FormEvent } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BASE_FRETES_TANGARA, REFERENCIAS_FRETES_TANGARA } from "../../../api/src/erp-fretes-tangara-base.ts";
import type {
  DadosFreteLoja,
  FreteLoja,
  RegiaoLogisticaLoja,
  RespostaFretesLoja,
  StatusOperacaoLoja,
} from "../../../api/src/erp-loja-operacao-modelo.ts";
import { novoFreteLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";
import { fetchAutenticado } from "../lib/api";
import {
  calcularMetricasFretes,
  gerarCsvFretes,
  moedaParaCentavos,
  moedaParaEdicao,
  type ResultadoSimulacaoFreteRapida,
  simularFreteRapido,
} from "./PainelFretesRegioesErp.helpers";
import "./PainelFretesRegioesErp.css";

interface PainelFretesRegioesErpProps {
  empresaAtivaId?: string;
  exibirToast?: (msg: string) => void;
}

type ModoDialogo = "ver" | "editar" | "novo" | "duplicar";
type FiltroStatus = StatusOperacaoLoja | "todos";
type FiltroModalidade = DadosFreteLoja["modalidade"] | "todos";

type ContextoFretes = Pick<RespostaFretesLoja, "empresaId" | "empresaNome" | "podeEditar" | "modo">;

type RespostaMutacao = { frete?: FreteLoja; ok?: boolean };
type ErroHttp = Error & { status?: number };

type ProgressoBase = {
  atual: number;
  total: number;
  codigo: string;
};

type ResultadoBase = {
  total: number;
  adicionados: number;
  ignorados: number;
  conflitos: number;
  falhas: string[];
};

const REGIOES: Array<{ value: RegiaoLogisticaLoja; label: string }> = [
  { value: "central", label: "Central" },
  { value: "norte", label: "Norte" },
  { value: "sul", label: "Sul" },
  { value: "leste", label: "Leste" },
  { value: "oeste", label: "Oeste" },
  { value: "rural", label: "Rural" },
  { value: "personalizada", label: "Personalizada" },
];

const DIAS_SEMANA = [
  { value: 0, label: "Dom" },
  { value: 1, label: "Seg" },
  { value: 2, label: "Ter" },
  { value: 3, label: "Qua" },
  { value: 4, label: "Qui" },
  { value: 5, label: "Sex" },
  { value: 6, label: "Sáb" },
];

const STATUS_LABEL: Record<StatusOperacaoLoja, string> = {
  rascunho: "Rascunho",
  ativo: "Ativo",
  pausado: "Pausado",
};

const MODALIDADE_LABEL: Record<DadosFreteLoja["modalidade"], string> = {
  ambos: "Material e técnico",
  entrega_material: "Entrega de material",
  deslocamento_tecnico: "Deslocamento técnico",
};

const baseTangara = BASE_FRETES_TANGARA as readonly DadosFreteLoja[];

function formatarMoeda(centavos: number | null): string {
  if (centavos === null) return "A configurar";
  return (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarTarifa(frete: DadosFreteLoja): string {
  if (frete.tipoCalculo === "sob_consulta") return "Sob consulta";
  if (frete.tipoCalculo === "fixo") return `Fixo: ${formatarMoeda(frete.valorFixoCentavos)}`;
  if (frete.tipoCalculo === "por_km") return `Km: ${formatarMoeda(frete.valorKmCentavos)}`;
  return `${formatarMoeda(frete.valorFixoCentavos)} + ${formatarMoeda(frete.valorKmCentavos)}/km`;
}

function formatarNumero(valor: number | null, unidade: string): string {
  return valor === null ? "A configurar" : `${valor} ${unidade}`;
}

function labelRegiao(regiao: RegiaoLogisticaLoja): string {
  return REGIOES.find((item) => item.value === regiao)?.label ?? regiao;
}

function linhasParaTexto(itens: string[]): string {
  return itens.join("\n");
}

function textoParaLinhas(texto: string): string[] {
  return texto
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function dataParaInput(data: string | null): string {
  return data ? data.slice(0, 10) : "";
}

function numeroOuNull(valor: string): number | null {
  if (!valor.trim()) return null;
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : null;
}

function numeroOuZero(valor: string): number {
  const numero = Number(valor);
  return Number.isFinite(numero) ? numero : 0;
}

function dataInicioParaPayload(valor: string): string | null {
  return valor.trim() ? `${valor}T00:00:00-04:00` : null;
}

function dataFimParaPayload(valor: string): string | null {
  return valor.trim() ? `${valor}T23:59:59.999-04:00` : null;
}

function erroDaResposta(corpo: unknown, status: number): ErroHttp {
  const dados = corpo as { erro?: string; error?: string; message?: string } | null;
  const mensagem = dados?.erro ?? dados?.error ?? dados?.message ?? `Não foi possível concluir a operação (${status}).`;
  const erro = new Error(mensagem) as ErroHttp;
  erro.status = status;
  return erro;
}

async function requisicaoJson<T>(caminho: string, init: RequestInit, signal: AbortSignal): Promise<T> {
  const resposta = await fetchAutenticado(caminho, {
    ...init,
    signal,
    headers: {
      "content-type": "application/json",
      ...((init.headers as Record<string, string> | undefined) ?? {}),
    },
  });
  const corpo = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw erroDaResposta(corpo, resposta.status);
  return corpo as T;
}

function dadosParaEnvio(dados: DadosFreteLoja): DadosFreteLoja {
  const dadosOperacionais = extrairDadosOperacionais(dados);
  return {
    ...dadosOperacionais,
    codigo: dadosOperacionais.codigo.trim(),
    nome: dadosOperacionais.nome.trim(),
    municipio: "Tangará da Serra",
    uf: "MT",
    codigoIbge: "5107958",
    bairros: dadosOperacionais.bairros.map((item) => item.trim()).filter(Boolean),
    localidades: dadosOperacionais.localidades.map((item) => item.trim()).filter(Boolean),
    faixasCep: dadosOperacionais.faixasCep.map((faixa) => ({ inicio: faixa.inicio.trim(), fim: faixa.fim.trim() })),
    descricaoCobertura: dadosOperacionais.descricaoCobertura.trim(),
    fonteReferencia: dadosOperacionais.fonteReferencia.trim(),
    janelaAtendimento: dadosOperacionais.janelaAtendimento.trim(),
    veiculo: dadosOperacionais.veiculo.trim(),
    observacoes: dadosOperacionais.observacoes.trim(),
  };
}

function extrairDadosOperacionais(dados: DadosFreteLoja): DadosFreteLoja {
  return {
    codigo: dados.codigo,
    nome: dados.nome,
    municipio: dados.municipio,
    uf: dados.uf,
    codigoIbge: dados.codigoIbge,
    regiao: dados.regiao,
    bairros: [...dados.bairros],
    localidades: [...dados.localidades],
    faixasCep: dados.faixasCep.map((faixa) => ({ ...faixa })),
    descricaoCobertura: dados.descricaoCobertura,
    modalidade: dados.modalidade,
    tipoCalculo: dados.tipoCalculo,
    valorFixoCentavos: dados.valorFixoCentavos,
    valorKmCentavos: dados.valorKmCentavos,
    distanciaMinKm: dados.distanciaMinKm,
    distanciaMaxKm: dados.distanciaMaxKm,
    kmInclusos: dados.kmInclusos,
    cobrarRetorno: dados.cobrarRetorno,
    pedidoMinimoCentavos: dados.pedidoMinimoCentavos,
    freteGratisAcimaCentavos: dados.freteGratisAcimaCentavos,
    pesoMaxKg: dados.pesoMaxKg,
    prazoMinHoras: dados.prazoMinHoras,
    prazoMaxHoras: dados.prazoMaxHoras,
    diasAtendimento: [...dados.diasAtendimento],
    janelaAtendimento: dados.janelaAtendimento,
    veiculo: dados.veiculo,
    prioridade: dados.prioridade,
    inicioVigencia: dados.inicioVigencia,
    fimVigencia: dados.fimVigencia,
    status: dados.status,
    fonteReferencia: dados.fonteReferencia,
    coberturaConferida: dados.coberturaConferida,
    observacoes: dados.observacoes,
  };
}

function normalizarBase(dados: DadosFreteLoja): DadosFreteLoja {
  return {
    ...extrairDadosOperacionais(dados),
    status: "rascunho",
    coberturaConferida: false,
  };
}

function BadgeStatus({ status }: { status: StatusOperacaoLoja }) {
  return <span className={`fretes-badge fretes-badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

function CampoMoeda({
  label,
  valorCentavos,
  onChange,
  disabled,
}: {
  label: string;
  valorCentavos: number | null;
  onChange: (valor: number | null) => void;
  disabled: boolean;
}) {
  const [texto, setTexto] = useState(() => moedaParaEdicao(valorCentavos));
  const digitando = useRef(false);
  useEffect(() => {
    if (!digitando.current) setTexto(moedaParaEdicao(valorCentavos));
  }, [valorCentavos]);
  return (
    <label className="fretes-campo">
      <span>{label}</span>
      <input
        type="text"
        inputMode="decimal"
        value={texto}
        placeholder="vazio = a configurar"
        disabled={disabled}
        onFocus={() => {
          digitando.current = true;
        }}
        onChange={(evento) => {
          const valor = evento.target.value;
          const centavos = moedaParaCentavos(valor);
          setTexto(valor);
          evento.target.setCustomValidity(
            valor.trim() && centavos === null ? "Informe um valor válido com até duas casas decimais." : "",
          );
          onChange(centavos);
        }}
        onBlur={() => {
          digitando.current = false;
          if (!texto.trim() || moedaParaCentavos(texto) !== null) setTexto(moedaParaEdicao(valorCentavos));
        }}
      />
    </label>
  );
}

export default function PainelFretesRegioesErp({ empresaAtivaId, exibirToast }: PainelFretesRegioesErpProps) {
  const [fretes, setFretes] = useState<FreteLoja[]>([]);
  const [contexto, setContexto] = useState<ContextoFretes | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [mutacaoEmAndamento, setMutacaoEmAndamento] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtroRegiao, setFiltroRegiao] = useState<RegiaoLogisticaLoja | "todas">("todas");
  const [filtroModalidade, setFiltroModalidade] = useState<FiltroModalidade>("todos");
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("todos");
  const [modoDialogo, setModoDialogo] = useState<ModoDialogo | null>(null);
  const [freteEmEdicao, setFreteEmEdicao] = useState<FreteLoja | null>(null);
  const [draft, setDraft] = useState<DadosFreteLoja | null>(null);
  const [confirmarExclusaoDe, setConfirmarExclusaoDe] = useState<FreteLoja | null>(null);
  const [baseAberta, setBaseAberta] = useState(false);
  const [progressoBase, setProgressoBase] = useState<ProgressoBase | null>(null);
  const [resultadoBase, setResultadoBase] = useState<ResultadoBase | null>(null);
  const [referenciasAbertas, setReferenciasAbertas] = useState(false);
  const [secaoFormulario, setSecaoFormulario] = useState({ cobertura: true, regras: true, vigencia: true });
  const [simuladorAberto, setSimuladorAberto] = useState(false);
  const [bairroSimulacao, setBairroSimulacao] = useState("");
  const [resultadoSimulacao, setResultadoSimulacao] = useState<ResultadoSimulacaoFreteRapida | null>(null);
  const originalDraftRef = useRef<string | null>(null);
  const requestSequenceRef = useRef(0);
  const mutationSequenceRef = useRef(0);
  const empresaRef = useRef(empresaAtivaId);
  const mountedRef = useRef(true);
  const mutationControllersRef = useRef<Set<AbortController>>(new Set());

  const avisar = useCallback(
    (mensagem: string) => {
      exibirToast?.(mensagem);
    },
    [exibirToast],
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      mutationControllersRef.current.forEach((controller) => {
        controller.abort();
      });
      mutationControllersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    empresaRef.current = empresaAtivaId;
    mutationSequenceRef.current += 1;
    mutationControllersRef.current.forEach((controller) => {
      controller.abort();
    });
    mutationControllersRef.current.clear();
    setMutacaoEmAndamento(false);
    setDraft(null);
    setFreteEmEdicao(null);
    setModoDialogo(null);
    setConfirmarExclusaoDe(null);
    setBaseAberta(false);
    setProgressoBase(null);
    setResultadoBase(null);
  }, [empresaAtivaId]);

  useEffect(() => {
    void reloadToken;
    empresaRef.current = empresaAtivaId;
    setFretes([]);
    setContexto(null);
    setErro(null);

    const sequence = ++requestSequenceRef.current;
    if (!empresaAtivaId) {
      setCarregando(false);
      return;
    }

    const controller = new AbortController();
    setCarregando(true);

    void (async () => {
      try {
        const resposta = await fetchAutenticado(`/api/erp/loja/fretes?empresa=${encodeURIComponent(empresaAtivaId)}`, {
          signal: controller.signal,
        });
        const corpo = await resposta.json().catch(() => ({}));
        if (!resposta.ok) throw erroDaResposta(corpo, resposta.status);
        const dados = corpo as RespostaFretesLoja;
        if (!mountedRef.current || sequence !== requestSequenceRef.current || empresaRef.current !== empresaAtivaId)
          return;
        setFretes(Array.isArray(dados.fretes) ? dados.fretes : []);
        setContexto({
          empresaId: dados.empresaId,
          empresaNome: dados.empresaNome,
          podeEditar: dados.podeEditar,
          modo: dados.modo,
        });
        setErro(null);
      } catch (erroDesconhecido) {
        if (controller.signal.aborted) return;
        if (!mountedRef.current || sequence !== requestSequenceRef.current || empresaRef.current !== empresaAtivaId)
          return;
        setErro(erroDesconhecido instanceof Error ? erroDesconhecido.message : "Não foi possível carregar os fretes.");
      } finally {
        if (mountedRef.current && sequence === requestSequenceRef.current) setCarregando(false);
      }
    })();

    return () => controller.abort();
  }, [empresaAtivaId, reloadToken]);

  const podeEditar = Boolean(contexto?.podeEditar);
  const iniciarMutacao = useCallback(() => {
    mutationControllersRef.current.forEach((controller) => {
      controller.abort();
    });
    mutationControllersRef.current.clear();
    const controller = new AbortController();
    mutationControllersRef.current.add(controller);
    const sequence = ++mutationSequenceRef.current;
    return {
      controller,
      valido: () =>
        mountedRef.current &&
        !controller.signal.aborted &&
        sequence === mutationSequenceRef.current &&
        empresaRef.current === empresaAtivaId,
    };
  }, [empresaAtivaId]);

  const fecharDialogo = useCallback(() => {
    setModoDialogo(null);
    setFreteEmEdicao(null);
    setDraft(null);
    originalDraftRef.current = null;
  }, []);

  const abrirNovo = useCallback(() => {
    const novo = novoFreteLoja();
    setFreteEmEdicao(null);
    setDraft(novo);
    originalDraftRef.current = JSON.stringify(novo);
    setModoDialogo("novo");
  }, []);

  const abrirDialogo = useCallback((modo: ModoDialogo, frete: FreteLoja) => {
    const dados = modo === "duplicar" ? { ...normalizarBase(frete), codigo: "" } : extrairDadosOperacionais(frete);
    setFreteEmEdicao(frete);
    setDraft(dados);
    originalDraftRef.current = JSON.stringify(dados);
    setModoDialogo(modo);
  }, []);

  const draftSujo = Boolean(draft && JSON.stringify(draft) !== originalDraftRef.current);

  const cancelarDialogo = useCallback(() => {
    if (draftSujo && !window.confirm("Descartar as alterações desta faixa de frete? Nenhum dado será salvo.")) return;
    fecharDialogo();
  }, [draftSujo, fecharDialogo]);

  const salvarFrete = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const empresaParaMutacao = contexto?.empresaId;
    if (!draft || !empresaAtivaId || !empresaParaMutacao || !podeEditar) return;
    const dados = dadosParaEnvio(draft);
    if (!dados.codigo) {
      avisar("Informe o código da faixa de frete.");
      return;
    }
    if (!dados.nome) {
      avisar("Informe o nome da faixa de frete.");
      return;
    }

    const guard = iniciarMutacao();
    setMutacaoEmAndamento(true);
    try {
      const eDuplicacao = modoDialogo === "duplicar";
      const eCriacao = modoDialogo === "novo" || eDuplicacao;
      const seletorEmpresa = `?empresa=${encodeURIComponent(empresaParaMutacao)}`;
      const caminho = eCriacao
        ? `/api/erp/loja/fretes${seletorEmpresa}`
        : `/api/erp/loja/fretes/${encodeURIComponent(freteEmEdicao?.id ?? "")}${seletorEmpresa}`;
      const corpo = eCriacao
        ? { dados, ...(eDuplicacao && freteEmEdicao ? { duplicadoDe: freteEmEdicao.id } : {}) }
        : { dados, versao: freteEmEdicao?.versao };
      const resposta = await requisicaoJson<RespostaMutacao>(
        caminho,
        { method: eCriacao ? "POST" : "PUT", body: JSON.stringify(corpo) },
        guard.controller.signal,
      );
      if (!guard.valido()) return;
      if (resposta.frete) {
        setFretes((atuais) =>
          eCriacao
            ? [...atuais, resposta.frete as FreteLoja]
            : atuais.map((item) => (item.id === resposta.frete?.id ? (resposta.frete as FreteLoja) : item)),
        );
      }
      fecharDialogo();
      avisar(eCriacao ? "Faixa de frete criada com sucesso." : "Faixa de frete atualizada com sucesso.");
      setReloadToken((valor) => valor + 1);
    } catch (erroDesconhecido) {
      if (!guard.valido() || (erroDesconhecido as Error).name === "AbortError") return;
      avisar(`Não foi possível salvar a faixa: ${(erroDesconhecido as Error).message}`);
    } finally {
      mutationControllersRef.current.delete(guard.controller);
      if (guard.valido()) setMutacaoEmAndamento(false);
    }
  };

  const alterarStatus = async (frete: FreteLoja) => {
    const empresaParaMutacao = contexto?.empresaId;
    if (!podeEditar || !empresaParaMutacao) return;
    const guard = iniciarMutacao();
    setMutacaoEmAndamento(true);
    const novoStatus: StatusOperacaoLoja = frete.status === "ativo" ? "pausado" : "ativo";
    try {
      const resposta = await requisicaoJson<RespostaMutacao>(
        `/api/erp/loja/fretes/${encodeURIComponent(frete.id)}?empresa=${encodeURIComponent(empresaParaMutacao)}`,
        {
          method: "PUT",
          body: JSON.stringify({
            dados: { ...extrairDadosOperacionais(frete), status: novoStatus },
            versao: frete.versao,
          }),
        },
        guard.controller.signal,
      );
      if (!guard.valido()) return;
      if (resposta.frete)
        setFretes((atuais) => atuais.map((item) => (item.id === frete.id ? (resposta.frete as FreteLoja) : item)));
      avisar(novoStatus === "ativo" ? "Faixa de frete ativada." : "Faixa de frete pausada.");
      setReloadToken((valor) => valor + 1);
    } catch (erroDesconhecido) {
      if (!guard.valido() || (erroDesconhecido as Error).name === "AbortError") return;
      avisar(`Não foi possível alterar o status: ${(erroDesconhecido as Error).message}`);
    } finally {
      mutationControllersRef.current.delete(guard.controller);
      if (guard.valido()) setMutacaoEmAndamento(false);
    }
  };

  const excluirFrete = async () => {
    const empresaParaMutacao = contexto?.empresaId;
    if (!confirmarExclusaoDe || !empresaParaMutacao || !podeEditar) return;
    const frete = confirmarExclusaoDe;
    const guard = iniciarMutacao();
    setMutacaoEmAndamento(true);
    try {
      await requisicaoJson<{ ok: true }>(
        `/api/erp/loja/fretes/${encodeURIComponent(frete.id)}?empresa=${encodeURIComponent(empresaParaMutacao)}`,
        { method: "DELETE", body: JSON.stringify({ versao: frete.versao }) },
        guard.controller.signal,
      );
      if (!guard.valido()) return;
      setFretes((atuais) => atuais.filter((item) => item.id !== frete.id));
      setConfirmarExclusaoDe(null);
      avisar(`Faixa ${frete.codigo || frete.nome} excluída.`);
      setReloadToken((valor) => valor + 1);
    } catch (erroDesconhecido) {
      if (!guard.valido() || (erroDesconhecido as Error).name === "AbortError") return;
      avisar(`Não foi possível excluir a faixa: ${(erroDesconhecido as Error).message}`);
    } finally {
      mutationControllersRef.current.delete(guard.controller);
      if (guard.valido()) setMutacaoEmAndamento(false);
    }
  };

  const importarBase = async () => {
    const empresaParaMutacao = contexto?.empresaId;
    if (!podeEditar || !empresaAtivaId || !empresaParaMutacao || progressoBase) return;
    const guard = iniciarMutacao();
    const total = baseTangara.length;
    const codigosConhecidos = new Set(fretes.map((frete) => frete.codigo.trim().toLocaleLowerCase()).filter(Boolean));
    const resultado: ResultadoBase = { total, adicionados: 0, ignorados: 0, conflitos: 0, falhas: [] };
    setResultadoBase(null);
    setProgressoBase({ atual: 0, total, codigo: "" });
    setMutacaoEmAndamento(true);

    try {
      for (let indice = 0; indice < baseTangara.length; indice += 1) {
        const itemBase = baseTangara[indice];
        if (!itemBase) continue;
        const codigo = itemBase.codigo.trim();
        setProgressoBase({ atual: indice, total, codigo: codigo || "sem código" });
        if (!guard.valido()) return;
        if (!codigo) {
          resultado.falhas.push(`Linha ${indice + 1}: base sem código.`);
          continue;
        }
        if (codigosConhecidos.has(codigo.toLocaleLowerCase())) {
          resultado.ignorados += 1;
          continue;
        }
        try {
          await requisicaoJson<RespostaMutacao>(
            `/api/erp/loja/fretes?empresa=${encodeURIComponent(empresaParaMutacao)}`,
            { method: "POST", body: JSON.stringify({ dados: normalizarBase(itemBase) }) },
            guard.controller.signal,
          );
          if (!guard.valido()) return;
          resultado.adicionados += 1;
          codigosConhecidos.add(codigo.toLocaleLowerCase());
        } catch (erroDesconhecido) {
          if (!guard.valido() || (erroDesconhecido as Error).name === "AbortError") return;
          if ((erroDesconhecido as ErroHttp).status === 409) {
            resultado.conflitos += 1;
            resultado.falhas.push(`${codigo}: conflito (pode existir como excluído; não foi presumido).`);
          } else {
            resultado.falhas.push(`${codigo}: ${(erroDesconhecido as Error).message}`);
          }
        }
        setProgressoBase({ atual: indice + 1, total, codigo });
      }
      if (!guard.valido()) return;
      setResultadoBase(resultado);
      setProgressoBase(null);
      setReloadToken((valor) => valor + 1);
      avisar(
        resultado.falhas.length
          ? `Base processada com ${resultado.falhas.length} ocorrência(s); confira o relatório.`
          : `${resultado.adicionados} rascunho(s) adicionado(s).`,
      );
    } finally {
      mutationControllersRef.current.delete(guard.controller);
      if (guard.valido()) setMutacaoEmAndamento(false);
    }
  };

  const fretesFiltrados = useMemo(() => {
    const termo = busca.trim().toLocaleLowerCase();
    return fretes.filter((frete) => {
      if (filtroRegiao !== "todas" && frete.regiao !== filtroRegiao) return false;
      if (filtroModalidade !== "todos" && frete.modalidade !== filtroModalidade) return false;
      if (filtroStatus !== "todos" && frete.status !== filtroStatus) return false;
      if (!termo) return true;
      return [
        frete.codigo,
        frete.nome,
        frete.municipio,
        frete.descricaoCobertura,
        ...frete.bairros,
        ...frete.localidades,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(termo);
    });
  }, [busca, filtroModalidade, filtroRegiao, filtroStatus, fretes]);

  const mapeamentoRegioes = useMemo(
    () =>
      REGIOES.map((regiao) => {
        const itens = fretes.filter((frete) => frete.regiao === regiao.value);
        const bairros = Array.from(new Set(itens.flatMap((frete) => frete.bairros))).sort((a, b) =>
          a.localeCompare(b, "pt-BR"),
        );
        const localidades = Array.from(new Set(itens.flatMap((frete) => frete.localidades))).sort((a, b) =>
          a.localeCompare(b, "pt-BR"),
        );
        return { ...regiao, itens, bairros, localidades };
      }),
    [fretes],
  );

  const metricas = useMemo(() => calcularMetricasFretes(fretes), [fretes]);

  const exportarCsv = () => {
    if (fretesFiltrados.length === 0) {
      avisar("Nenhuma faixa de frete para exportar com os filtros atuais.");
      return;
    }
    const csvContent = gerarCsvFretes(fretesFiltrados);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tabela_fretes_tangara_${empresaAtivaId || "empresa"}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    avisar(`Exportação concluída: ${fretesFiltrados.length} faixa(s) em CSV.`);
  };

  const executarSimulacaoRapida = () => {
    const bairro = bairroSimulacao.trim();
    if (!bairro) {
      avisar("Informe o bairro ou localidade.");
      return;
    }
    const res = simularFreteRapido(fretes, bairro);
    setResultadoSimulacao(res);
  };

  const updateDraft = <K extends keyof DadosFreteLoja>(campo: K, valor: DadosFreteLoja[K]) => {
    setDraft((atual) => (atual ? { ...atual, [campo]: valor } : atual));
  };

  const alternarDia = (dia: number) => {
    if (!draft) return;
    const dias = draft.diasAtendimento.includes(dia)
      ? draft.diasAtendimento.filter((item) => item !== dia)
      : [...draft.diasAtendimento, dia].sort((a, b) => a - b);
    updateDraft("diasAtendimento", dias);
  };

  const adicionarFaixaCep = () => {
    if (!draft) return;
    updateDraft("faixasCep", [...draft.faixasCep, { inicio: "", fim: "" }]);
  };

  const alterarFaixaCep = (indice: number, campo: "inicio" | "fim", valor: string) => {
    if (!draft) return;
    updateDraft(
      "faixasCep",
      draft.faixasCep.map((faixa, indiceAtual) => (indiceAtual === indice ? { ...faixa, [campo]: valor } : faixa)),
    );
  };

  const removerFaixaCep = (indice: number) => {
    if (!draft) return;
    updateDraft(
      "faixasCep",
      draft.faixasCep.filter((_, indiceAtual) => indiceAtual !== indice),
    );
  };

  const tituloDialogo =
    modoDialogo === "ver"
      ? "Ver faixa de frete"
      : modoDialogo === "editar"
        ? "Editar faixa de frete"
        : modoDialogo === "duplicar"
          ? "Duplicar faixa de frete"
          : "Nova faixa de frete";

  return (
    <section className="fretes-painel" aria-label="Fretes ERP">
      <header className="fretes-cabecalho">
        <div>
          <div className="fretes-kicker">ERP · Logística operacional</div>
          <h1>Fretes ERP</h1>
          <p>
            Faixas de entrega de material e deslocamento técnico para Tangará da Serra–MT. Região logística é uma
            organização operacional, não zoneamento legal ou geocerca homologada.
          </p>
        </div>
        <div className="fretes-cabecalho-acoes">
          <button
            className="fretes-botao fretes-botao-secundario"
            type="button"
            onClick={exportarCsv}
            disabled={carregando || fretesFiltrados.length === 0}
            title="Exportar faixas de frete em CSV"
          >
            <Download size={16} /> Exportar CSV
          </button>
          <button
            className={`fretes-botao fretes-botao-secundario ${simuladorAberto ? "fretes-botao--ativo" : ""}`}
            type="button"
            onClick={() => setSimuladorAberto((prev) => !prev)}
            title="Simular cotação regional no ERP"
          >
            <Calculator size={16} /> {simuladorAberto ? "Fechar simulação" : "Simular frete"}
          </button>
          <button className="fretes-botao fretes-botao-secundario" type="button" onClick={() => setBaseAberta(true)}>
            <MapPinned size={16} /> Carregar regiões de Tangará
          </button>
          <button
            className="fretes-botao fretes-botao-primario"
            type="button"
            onClick={abrirNovo}
            disabled={!podeEditar}
          >
            <Plus size={17} /> Nova faixa de frete
          </button>
        </div>
      </header>

      <div className="fretes-aviso" role="note">
        <AlertCircle size={18} />
        <span>
          Dados oficiais são referência e o cadastro está sujeito a conferência. Tarifas ausentes ficam “a configurar”;
          nenhum preço, CEP ou distância é presumido. Esta tela não publica preços, despacha entregas nem altera o
          financeiro.
        </span>
      </div>

      {contexto && (
        <div className="fretes-contexto">
          <span>
            Empresa: <strong>{contexto.empresaNome || contexto.empresaId}</strong>
          </span>
          <span className="fretes-contexto-separador">·</span>
          <span>{contexto.modo === "postgres" ? "Persistência ERP" : "Modo de memória"}</span>
          {!contexto.podeEditar && <span className="fretes-somente-leitura">Somente leitura</span>}
        </div>
      )}

      {fretes.length > 0 && (
        <section className="fretes-metricas" aria-label="Resumo logístico de fretes">
          <div className="fretes-metrica-card">
            <span className="fretes-metrica-valor">{metricas.total}</span>
            <span className="fretes-metrica-rotulo">Faixas cadastradas</span>
          </div>
          <div className="fretes-metrica-card">
            <span className="fretes-metrica-valor fretes-metrica-valor--sucesso">{metricas.ativos}</span>
            <span className="fretes-metrica-rotulo">Faixas ativas</span>
          </div>
          <div className="fretes-metrica-card">
            <span className="fretes-metrica-valor">{metricas.comTarifa}</span>
            <span className="fretes-metrica-rotulo">Com tarifa configurada</span>
          </div>
          <div className="fretes-metrica-card">
            <span className={`fretes-metrica-valor ${metricas.aConfigurar > 0 ? "fretes-metrica-valor--alerta" : ""}`}>
              {metricas.aConfigurar}
            </span>
            <span className="fretes-metrica-rotulo">A configurar (sob consulta)</span>
          </div>
        </section>
      )}

      {simuladorAberto && (
        <section className="fretes-simulador" aria-label="Simulador de frete rápido">
          <div className="fretes-simulador-cabecalho">
            <Calculator size={16} />
            <strong>Simulador de cotação regional no ERP</strong>
            <small>Consulta rápida para televendas / WhatsApp sem consultar SEFAZ ou emitir pedidos</small>
          </div>
          <div className="fretes-simulador-grid">
            <label>
              <span>Bairro ou localidade de Tangará da Serra</span>
              <input
                placeholder="Ex: Centro, Tarumã, Vila Esmeralda..."
                value={bairroSimulacao}
                onChange={(e) => setBairroSimulacao(e.target.value)}
              />
            </label>
            <button type="button" className="fretes-botao fretes-botao-primario" onClick={executarSimulacaoRapida}>
              Consultar frete
            </button>
          </div>
          {resultadoSimulacao && (
            <div
              className={`fretes-simulador-resultado ${resultadoSimulacao.encontrado ? "fretes-simulador-resultado--encontrado" : "fretes-simulador-resultado--erro"}`}
            >
              {resultadoSimulacao.encontrado ? (
                <div>
                  <strong>{resultadoSimulacao.faixa?.nome}</strong> ({resultadoSimulacao.faixa?.codigo}) · Modalidade:{" "}
                  {resultadoSimulacao.faixa?.modalidade}
                  <div style={{ marginTop: 4 }}>
                    Tarifa: <strong>{resultadoSimulacao.tarifaFormatada}</strong>
                  </div>
                </div>
              ) : (
                <span>{resultadoSimulacao.motivo}</span>
              )}
            </div>
          )}
        </section>
      )}

      <section className="fretes-filtros" aria-label="Filtros de fretes">
        <label className="fretes-busca">
          <Search size={16} />
          <input
            value={busca}
            onChange={(evento) => setBusca(evento.target.value)}
            placeholder="Buscar por código, nome, bairro ou localidade"
            aria-label="Buscar fretes"
          />
        </label>
        <label>
          <span>Região</span>
          <select
            value={filtroRegiao}
            onChange={(evento) => setFiltroRegiao(evento.target.value as typeof filtroRegiao)}
          >
            <option value="todas">Todas as regiões</option>
            {REGIOES.map((regiao) => (
              <option key={regiao.value} value={regiao.value}>
                {regiao.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Modalidade</span>
          <select
            value={filtroModalidade}
            onChange={(evento) => setFiltroModalidade(evento.target.value as FiltroModalidade)}
          >
            <option value="todos">Todas</option>
            <option value="ambos">Material e técnico</option>
            <option value="entrega_material">Entrega de material</option>
            <option value="deslocamento_tecnico">Deslocamento técnico</option>
          </select>
        </label>
        <label>
          <span>Status</span>
          <select value={filtroStatus} onChange={(evento) => setFiltroStatus(evento.target.value as FiltroStatus)}>
            <option value="todos">Todos</option>
            <option value="rascunho">Rascunho</option>
            <option value="ativo">Ativo</option>
            <option value="pausado">Pausado</option>
          </select>
        </label>
        <span className="fretes-contagem">
          Exibindo <strong>{fretesFiltrados.length}</strong> de <strong>{fretes.length}</strong> faixa(s)
        </span>
      </section>

      {carregando && (
        <div className="fretes-estado fretes-estado-carregando" role="status">
          <LoaderCircle className="fretes-girando" size={22} /> Carregando fretes da empresa…
        </div>
      )}
      {!carregando && erro && (
        <div className="fretes-estado fretes-estado-erro" role="alert">
          <AlertCircle size={22} />
          <div>
            <strong>Não foi possível carregar os fretes.</strong>
            <p>{erro}</p>
            <button
              className="fretes-botao fretes-botao-secundario"
              type="button"
              onClick={() => setReloadToken((valor) => valor + 1)}
            >
              <RefreshCw size={15} /> Tentar novamente
            </button>
          </div>
        </div>
      )}
      {!carregando && !erro && !empresaAtivaId && (
        <div className="fretes-estado">
          <MapPinned size={24} /> Selecione uma empresa para consultar as faixas de frete.
        </div>
      )}
      {!carregando && !erro && empresaAtivaId && !fretesFiltrados.length && (
        <div className="fretes-estado fretes-estado-vazio">
          <FilePlus2 size={28} />
          <strong>
            {fretes.length ? "Nenhuma faixa corresponde aos filtros." : "Nenhuma faixa de frete cadastrada."}
          </strong>
          <p>
            {fretes.length
              ? "Ajuste os filtros ou a busca."
              : "Comece por Nova faixa de frete ou revise a base oficial."}
          </p>
          {!fretes.length && podeEditar && (
            <button className="fretes-botao fretes-botao-primario" type="button" onClick={abrirNovo}>
              <Plus size={16} /> Nova faixa de frete
            </button>
          )}
        </div>
      )}

      {!carregando && !erro && Boolean(fretesFiltrados.length) && (
        <div className="fretes-tabela-wrap">
          <table className="fretes-tabela">
            <thead>
              <tr>
                <th>Código / nome</th>
                <th>Cobertura</th>
                <th>Tarifa</th>
                <th>Prazo</th>
                <th>Status</th>
                <th className="fretes-coluna-acoes">Ações</th>
              </tr>
            </thead>
            <tbody>
              {fretesFiltrados.map((frete) => (
                <tr key={frete.id}>
                  <td>
                    <strong className="fretes-codigo">{frete.codigo || "Sem código"}</strong>
                    <span className="fretes-nome">{frete.nome || "Sem nome"}</span>
                    <small>{MODALIDADE_LABEL[frete.modalidade]}</small>
                  </td>
                  <td>
                    <strong>{labelRegiao(frete.regiao)}</strong>
                    <span className="fretes-cobertura-resumo">
                      {frete.bairros.length} bairro(s) · {frete.localidades.length} localidade(s)
                    </span>
                    {frete.coberturaConferida && (
                      <span className="fretes-conferida">
                        <Check size={13} /> Conferida
                      </span>
                    )}
                  </td>
                  <td>
                    <strong>{formatarTarifa(frete)}</strong>
                    <span className="fretes-cobertura-resumo">Mínimo: {formatarMoeda(frete.pedidoMinimoCentavos)}</span>
                  </td>
                  <td>
                    {formatarNumero(frete.prazoMinHoras, "h")} – {formatarNumero(frete.prazoMaxHoras, "h")}
                    <span className="fretes-cobertura-resumo">{frete.janelaAtendimento || "Janela não informada"}</span>
                  </td>
                  <td>
                    <BadgeStatus status={frete.status} />
                  </td>
                  <td>
                    <div className="fretes-acoes">
                      <button
                        type="button"
                        className="fretes-icone-botao"
                        onClick={() => abrirDialogo("ver", frete)}
                        title="Ver"
                      >
                        <Eye size={15} /> <span>Ver</span>
                      </button>
                      <button
                        type="button"
                        className="fretes-icone-botao"
                        onClick={() => abrirDialogo("editar", frete)}
                        disabled={!podeEditar}
                        title="Editar"
                      >
                        <Edit3 size={15} /> <span>Editar</span>
                      </button>
                      <button
                        type="button"
                        className="fretes-icone-botao"
                        onClick={() => abrirDialogo("duplicar", frete)}
                        disabled={!podeEditar}
                        title="Duplicar"
                      >
                        <Copy size={15} /> <span>Duplicar</span>
                      </button>
                      <button
                        type="button"
                        className="fretes-icone-botao"
                        onClick={() => void alterarStatus(frete)}
                        disabled={!podeEditar || mutacaoEmAndamento}
                        title={frete.status === "ativo" ? "Pausar" : "Ativar"}
                      >
                        {frete.status === "ativo" ? <Pause size={15} /> : <Play size={15} />}{" "}
                        <span>{frete.status === "ativo" ? "Pausar" : "Ativar"}</span>
                      </button>
                      <button
                        type="button"
                        className="fretes-icone-botao fretes-icone-perigo"
                        onClick={() => setConfirmarExclusaoDe(frete)}
                        disabled={!podeEditar}
                        title="Excluir"
                      >
                        <Trash2 size={15} /> <span>Excluir</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="fretes-mapeamento" aria-labelledby="fretes-mapeamento-titulo">
        <div className="fretes-secao-cabecalho">
          <div>
            <div className="fretes-kicker">Conferência operacional</div>
            <h2 id="fretes-mapeamento-titulo">Mapa de cobertura por região</h2>
            <p>Cards e listas editáveis para conferência do cadastro; não representa polígonos ou zoneamento legal.</p>
          </div>
          <button
            className="fretes-link-botao"
            type="button"
            onClick={() => setReferenciasAbertas((aberta) => !aberta)}
          >
            <ExternalLink size={15} /> {referenciasAbertas ? "Ocultar fontes oficiais" : "Ver fontes oficiais"}
          </button>
        </div>
        {referenciasAbertas && (
          <div className="fretes-fontes">
            {REFERENCIAS_FRETES_TANGARA.map((referencia: { titulo: string; url: string }) => (
              <a key={referencia.url} href={referencia.url} target="_blank" rel="noreferrer">
                <ExternalLink size={14} /> {referencia.titulo}
              </a>
            ))}
          </div>
        )}
        <div className="fretes-regiao-cards">
          {mapeamentoRegioes.map((regiao) => (
            <article className="fretes-regiao-card" key={regiao.value}>
              <div className="fretes-regiao-card-topo">
                <div>
                  <span className="fretes-regiao-tag">{regiao.label}</span>
                  <strong>{regiao.itens.length} faixa(s)</strong>
                </div>
                {podeEditar && (
                  <button
                    className="fretes-link-botao"
                    type="button"
                    onClick={abrirNovo}
                    title={`Adicionar faixa em ${regiao.label}`}
                  >
                    <Plus size={14} /> Adicionar
                  </button>
                )}
              </div>
              <p>
                <strong>{regiao.bairros.length}</strong> bairro(s) · <strong>{regiao.localidades.length}</strong>{" "}
                localidade(s)
              </p>
              <div className="fretes-lista-resumo">
                {(regiao.bairros.length ? regiao.bairros : ["Nenhum bairro informado"]).slice(0, 4).map((bairro) => (
                  <span key={bairro}>{bairro}</span>
                ))}
                {regiao.bairros.length > 4 && <small>+ {regiao.bairros.length - 4} bairro(s)</small>}
              </div>
            </article>
          ))}
        </div>
        <div className="fretes-tabela-mapeamento-wrap">
          <table className="fretes-tabela fretes-tabela-mapeamento">
            <thead>
              <tr>
                <th>Região</th>
                <th>Bairros cadastrados</th>
                <th>Localidades cadastradas</th>
                <th>Faixas</th>
                <th>Editar</th>
              </tr>
            </thead>
            <tbody>
              {mapeamentoRegioes.map((regiao) => {
                const primeiraFaixa = regiao.itens[0];
                return (
                  <tr key={regiao.value}>
                    <td>
                      <strong>{regiao.label}</strong>
                    </td>
                    <td>{regiao.bairros.length ? regiao.bairros.join(", ") : "—"}</td>
                    <td>{regiao.localidades.length ? regiao.localidades.join(", ") : "—"}</td>
                    <td>{regiao.itens.length}</td>
                    <td>
                      {primeiraFaixa ? (
                        <button
                          type="button"
                          className="fretes-link-botao"
                          onClick={() => abrirDialogo("editar", primeiraFaixa)}
                          disabled={!podeEditar}
                        >
                          <Edit3 size={14} /> Editar cobertura
                        </button>
                      ) : (
                        <span className="fretes-sem-dado">Sem faixa</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modoDialogo && draft && (
        <div className="fretes-overlay" role="presentation">
          <div
            className="fretes-dialog fretes-dialog-form"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fretes-dialog-titulo"
          >
            <div className="fretes-dialog-cabecalho">
              <div>
                <div className="fretes-kicker">Cadastro operacional</div>
                <h2 id="fretes-dialog-titulo">{tituloDialogo}</h2>
              </div>
              <button type="button" className="fretes-fechar" onClick={cancelarDialogo} aria-label="Fechar">
                <X size={19} />
              </button>
            </div>
            <form onSubmit={(evento) => void salvarFrete(evento)}>
              {modoDialogo === "duplicar" && (
                <div className="fretes-info">
                  A duplicação inicia com código vazio, status rascunho e cobertura não conferida. Revise antes de
                  salvar.
                </div>
              )}
              <fieldset disabled={modoDialogo === "ver" || mutacaoEmAndamento}>
                <div className="fretes-form-secao">
                  <button
                    type="button"
                    className="fretes-form-secao-titulo"
                    onClick={() => setSecaoFormulario((atual) => ({ ...atual, cobertura: !atual.cobertura }))}
                  >
                    <span>Identificação e cobertura</span>
                    {secaoFormulario.cobertura ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {secaoFormulario.cobertura && (
                    <div className="fretes-form-grid">
                      <label className="fretes-campo">
                        <span>Código</span>
                        <input
                          required
                          value={draft.codigo}
                          onChange={(evento) => updateDraft("codigo", evento.target.value)}
                          placeholder="Ex.: TGA-CENTRAL-01"
                        />
                      </label>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>Nome da faixa</span>
                        <input
                          required
                          value={draft.nome}
                          onChange={(evento) => updateDraft("nome", evento.target.value)}
                          placeholder="Nome operacional"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Região</span>
                        <select
                          value={draft.regiao}
                          onChange={(evento) => updateDraft("regiao", evento.target.value as RegiaoLogisticaLoja)}
                        >
                          {REGIOES.map((regiao) => (
                            <option key={regiao.value} value={regiao.value}>
                              {regiao.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="fretes-campo">
                        <span>Município (MT)</span>
                        <input value="Tangará da Serra" readOnly />
                      </label>
                      <label className="fretes-campo">
                        <span>UF</span>
                        <input value="MT" readOnly />
                      </label>
                      <label className="fretes-campo">
                        <span>Código IBGE</span>
                        <input value="5107958" readOnly />
                      </label>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>
                          Bairros <small>(um por linha)</small>
                        </span>
                        <textarea
                          rows={4}
                          value={linhasParaTexto(draft.bairros)}
                          onChange={(evento) => updateDraft("bairros", textoParaLinhas(evento.target.value))}
                          placeholder="Um bairro por linha"
                        />
                      </label>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>
                          Localidades <small>(um por linha)</small>
                        </span>
                        <textarea
                          rows={4}
                          value={linhasParaTexto(draft.localidades)}
                          onChange={(evento) => updateDraft("localidades", textoParaLinhas(evento.target.value))}
                          placeholder="Uma localidade por linha"
                        />
                      </label>
                      <div className="fretes-campo fretes-campo-largo">
                        <span>
                          Faixas de CEP <small>(opcional, sem inferência)</small>
                        </span>
                        <div className="fretes-ceps">
                          {draft.faixasCep.map((faixa, indice) => (
                            <div
                              className="fretes-cep-linha"
                              key={`${faixa.inicio}-${faixa.fim}-${indice > 0 ? "repetida" : "primeira"}`}
                            >
                              <input
                                value={faixa.inicio}
                                onChange={(evento) => alterarFaixaCep(indice, "inicio", evento.target.value)}
                                placeholder="CEP inicial"
                                aria-label={`CEP inicial ${indice + 1}`}
                              />
                              <span>até</span>
                              <input
                                value={faixa.fim}
                                onChange={(evento) => alterarFaixaCep(indice, "fim", evento.target.value)}
                                placeholder="CEP final"
                                aria-label={`CEP final ${indice + 1}`}
                              />
                              <button
                                type="button"
                                className="fretes-icone-botao fretes-icone-perigo"
                                onClick={() => removerFaixaCep(indice)}
                                aria-label="Remover faixa de CEP"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          ))}
                          <button type="button" className="fretes-link-botao" onClick={adicionarFaixaCep}>
                            <Plus size={14} /> Adicionar faixa de CEP
                          </button>
                        </div>
                      </div>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>Descrição da cobertura</span>
                        <textarea
                          rows={3}
                          value={draft.descricaoCobertura}
                          onChange={(evento) => updateDraft("descricaoCobertura", evento.target.value)}
                          placeholder="Descrição revisável da cobertura"
                        />
                      </label>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>Fonte de referência</span>
                        <input
                          value={draft.fonteReferencia}
                          onChange={(evento) => updateDraft("fonteReferencia", evento.target.value)}
                          placeholder="URL ou referência oficial"
                        />
                      </label>
                      <label className="fretes-checkbox fretes-campo-largo">
                        <input
                          type="checkbox"
                          checked={draft.coberturaConferida}
                          onChange={(evento) => updateDraft("coberturaConferida", evento.target.checked)}
                        />
                        <span>Cobertura conferida</span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="fretes-form-secao">
                  <button
                    type="button"
                    className="fretes-form-secao-titulo"
                    onClick={() => setSecaoFormulario((atual) => ({ ...atual, regras: !atual.regras }))}
                  >
                    <span>Modalidade, cálculo e operação</span>
                    {secaoFormulario.regras ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {secaoFormulario.regras && (
                    <div className="fretes-form-grid">
                      <label className="fretes-campo">
                        <span>Modalidade</span>
                        <select
                          value={draft.modalidade}
                          onChange={(evento) =>
                            updateDraft("modalidade", evento.target.value as DadosFreteLoja["modalidade"])
                          }
                        >
                          <option value="ambos">Material e técnico</option>
                          <option value="entrega_material">Entrega de material</option>
                          <option value="deslocamento_tecnico">Deslocamento técnico</option>
                        </select>
                      </label>
                      <label className="fretes-campo">
                        <span>Tipo de cálculo</span>
                        <select
                          value={draft.tipoCalculo}
                          onChange={(evento) =>
                            updateDraft("tipoCalculo", evento.target.value as DadosFreteLoja["tipoCalculo"])
                          }
                        >
                          <option value="fixo">Fixo</option>
                          <option value="por_km">Por km</option>
                          <option value="fixo_mais_km">Fixo + km</option>
                          <option value="sob_consulta">Sob consulta</option>
                        </select>
                      </label>
                      <CampoMoeda
                        label="Valor fixo (R$)"
                        valorCentavos={draft.valorFixoCentavos}
                        onChange={(valor) => updateDraft("valorFixoCentavos", valor)}
                        disabled={false}
                      />
                      <CampoMoeda
                        label="Valor por km (R$)"
                        valorCentavos={draft.valorKmCentavos}
                        onChange={(valor) => updateDraft("valorKmCentavos", valor)}
                        disabled={false}
                      />
                      <p className="fretes-ajuda fretes-campo-largo">
                        Valor vazio = <strong>a configurar</strong>. Valor <strong>R$ 0,00</strong> = frete grátis
                        explícito. O tipo “sob consulta” não cria tarifa.
                      </p>
                      <label className="fretes-campo">
                        <span>Distância mínima (km)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={draft.distanciaMinKm}
                          onChange={(evento) => updateDraft("distanciaMinKm", numeroOuZero(evento.target.value))}
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Distância máxima (km)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={draft.distanciaMaxKm ?? ""}
                          onChange={(evento) => updateDraft("distanciaMaxKm", numeroOuNull(evento.target.value))}
                          placeholder="sem limite"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Km inclusos</span>
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={draft.kmInclusos}
                          onChange={(evento) => updateDraft("kmInclusos", numeroOuZero(evento.target.value))}
                        />
                      </label>
                      <label className="fretes-checkbox">
                        <input
                          type="checkbox"
                          checked={draft.cobrarRetorno}
                          onChange={(evento) => updateDraft("cobrarRetorno", evento.target.checked)}
                        />
                        <span>Cobrar retorno</span>
                      </label>
                      <CampoMoeda
                        label="Mínimo do pedido (R$)"
                        valorCentavos={draft.pedidoMinimoCentavos}
                        onChange={(valor) => updateDraft("pedidoMinimoCentavos", valor ?? 0)}
                        disabled={false}
                      />
                      <CampoMoeda
                        label="Frete grátis acima (R$)"
                        valorCentavos={draft.freteGratisAcimaCentavos}
                        onChange={(valor) => updateDraft("freteGratisAcimaCentavos", valor)}
                        disabled={false}
                      />
                      <label className="fretes-campo">
                        <span>Peso máximo (kg)</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.pesoMaxKg ?? ""}
                          onChange={(evento) => updateDraft("pesoMaxKg", numeroOuNull(evento.target.value))}
                          placeholder="sem limite"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Prazo mínimo (horas)</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={draft.prazoMinHoras ?? ""}
                          onChange={(evento) => updateDraft("prazoMinHoras", numeroOuNull(evento.target.value))}
                          placeholder="a informar"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Prazo máximo (horas)</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={draft.prazoMaxHoras ?? ""}
                          onChange={(evento) => updateDraft("prazoMaxHoras", numeroOuNull(evento.target.value))}
                          placeholder="a informar"
                        />
                      </label>
                      <fieldset className="fretes-dias fretes-campo-largo">
                        <legend>Dias de atendimento</legend>
                        <div>
                          {DIAS_SEMANA.map((dia) => (
                            <label key={dia.value} className="fretes-dia">
                              <input
                                type="checkbox"
                                checked={draft.diasAtendimento.includes(dia.value)}
                                onChange={() => alternarDia(dia.value)}
                              />
                              <span>{dia.label}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                      <label className="fretes-campo">
                        <span>Janela de atendimento</span>
                        <input
                          value={draft.janelaAtendimento}
                          onChange={(evento) => updateDraft("janelaAtendimento", evento.target.value)}
                          placeholder="Ex.: 08:00–18:00"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Veículo</span>
                        <input
                          value={draft.veiculo}
                          onChange={(evento) => updateDraft("veiculo", evento.target.value)}
                          placeholder="Tipo de veículo"
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Prioridade</span>
                        <input
                          type="number"
                          step="1"
                          value={draft.prioridade}
                          onChange={(evento) => updateDraft("prioridade", numeroOuZero(evento.target.value))}
                        />
                      </label>
                    </div>
                  )}
                </div>

                <div className="fretes-form-secao">
                  <button
                    type="button"
                    className="fretes-form-secao-titulo"
                    onClick={() => setSecaoFormulario((atual) => ({ ...atual, vigencia: !atual.vigencia }))}
                  >
                    <span>Vigência, status e observações</span>
                    {secaoFormulario.vigencia ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                  </button>
                  {secaoFormulario.vigencia && (
                    <div className="fretes-form-grid">
                      <label className="fretes-campo">
                        <span>Início da vigência</span>
                        <input
                          type="date"
                          value={dataParaInput(draft.inicioVigencia)}
                          onChange={(evento) =>
                            updateDraft("inicioVigencia", dataInicioParaPayload(evento.target.value))
                          }
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Fim da vigência</span>
                        <input
                          type="date"
                          value={dataParaInput(draft.fimVigencia)}
                          onChange={(evento) => updateDraft("fimVigencia", dataFimParaPayload(evento.target.value))}
                        />
                      </label>
                      <label className="fretes-campo">
                        <span>Status</span>
                        <select
                          value={draft.status}
                          onChange={(evento) => updateDraft("status", evento.target.value as StatusOperacaoLoja)}
                        >
                          <option value="rascunho">Rascunho</option>
                          <option value="ativo">Ativo</option>
                          <option value="pausado">Pausado</option>
                        </select>
                      </label>
                      <label className="fretes-campo fretes-campo-largo">
                        <span>Observações</span>
                        <textarea
                          rows={4}
                          value={draft.observacoes}
                          onChange={(evento) => updateDraft("observacoes", evento.target.value)}
                          placeholder="Notas internas de conferência"
                        />
                      </label>
                    </div>
                  )}
                </div>
              </fieldset>
              <div className="fretes-dialog-acoes">
                <button type="button" className="fretes-botao fretes-botao-secundario" onClick={cancelarDialogo}>
                  {modoDialogo === "ver" ? "Fechar" : "Cancelar"}
                </button>
                {modoDialogo !== "ver" && (
                  <button
                    type="submit"
                    className="fretes-botao fretes-botao-primario"
                    disabled={mutacaoEmAndamento || !podeEditar}
                  >
                    {mutacaoEmAndamento && <LoaderCircle className="fretes-girando" size={16} />} Salvar
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmarExclusaoDe && (
        <div className="fretes-overlay" role="presentation">
          <div
            className="fretes-dialog fretes-dialog-confirmacao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fretes-exclusao-titulo"
          >
            <div className="fretes-dialog-cabecalho">
              <div>
                <div className="fretes-kicker">Ação irreversível no cadastro</div>
                <h2 id="fretes-exclusao-titulo">Confirmar exclusão</h2>
              </div>
              <button
                type="button"
                className="fretes-fechar"
                onClick={() => setConfirmarExclusaoDe(null)}
                aria-label="Fechar"
              >
                <X size={19} />
              </button>
            </div>
            <p>
              Excluir a faixa <strong>{confirmarExclusaoDe.codigo || confirmarExclusaoDe.nome}</strong>? O registro será
              removido da consulta operacional por exclusão lógica.
            </p>
            <div className="fretes-dialog-acoes">
              <button
                type="button"
                className="fretes-botao fretes-botao-secundario"
                onClick={() => setConfirmarExclusaoDe(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="fretes-botao fretes-botao-perigo"
                onClick={() => void excluirFrete()}
                disabled={mutacaoEmAndamento}
              >
                {mutacaoEmAndamento && <LoaderCircle className="fretes-girando" size={16} />} Confirmar exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {baseAberta && (
        <div className="fretes-overlay" role="presentation">
          <div
            className="fretes-dialog fretes-dialog-base"
            role="dialog"
            aria-modal="true"
            aria-labelledby="fretes-base-titulo"
          >
            <div className="fretes-dialog-cabecalho">
              <div>
                <div className="fretes-kicker">Importação revisável</div>
                <h2 id="fretes-base-titulo">Regiões de Tangará da Serra</h2>
              </div>
              <button
                type="button"
                className="fretes-fechar"
                onClick={() => {
                  if (!progressoBase) setBaseAberta(false);
                }}
                aria-label="Fechar"
              >
                <X size={19} />
              </button>
            </div>
            {!progressoBase && !resultadoBase && (
              <>
                <p>
                  A base inicial é uma pré-visualização baseada em referências oficiais. A confirmação adicionará
                  somente códigos ausentes como <strong>rascunhos</strong>; não publica automaticamente e não preenche
                  preços, CEPs ou distâncias presumidos.
                </p>
                <div className="fretes-base-resumo">
                  <strong>{baseTangara.length}</strong>
                  <span>registros preparados para revisão</span>
                </div>
                <div className="fretes-base-lista">
                  {baseTangara.map((item) => (
                    <div key={item.codigo || item.nome}>
                      <span>{item.codigo || "Sem código"}</span>
                      <small>
                        {item.nome || "Sem nome"} · {labelRegiao(item.regiao)} · {item.bairros.length} bairro(s)
                      </small>
                    </div>
                  ))}
                </div>
                <div className="fretes-dialog-acoes">
                  <button
                    type="button"
                    className="fretes-botao fretes-botao-secundario"
                    onClick={() => setBaseAberta(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="fretes-botao fretes-botao-primario"
                    onClick={() => void importarBase()}
                    disabled={!podeEditar || !baseTangara.length}
                  >
                    <FilePlus2 size={16} /> Confirmar e adicionar rascunhos
                  </button>
                </div>
                {!podeEditar && (
                  <p className="fretes-ajuda">
                    Seu contexto está em somente leitura; a pré-visualização continua disponível, mas não grava.
                  </p>
                )}
              </>
            )}
            {progressoBase && (
              <div className="fretes-progresso" role="status">
                <LoaderCircle className="fretes-girando" size={24} />
                <strong>Processando sequencialmente…</strong>
                <span>
                  {progressoBase.atual} de {progressoBase.total} · {progressoBase.codigo}
                </span>
                <div className="fretes-progresso-barra">
                  <i
                    style={{ width: `${progressoBase.total ? (progressoBase.atual / progressoBase.total) * 100 : 0}%` }}
                  />
                </div>
              </div>
            )}
            {resultadoBase && !progressoBase && (
              <>
                <div className="fretes-resultado-base">
                  <strong>Importação concluída</strong>
                  <span>
                    {resultadoBase.adicionados} adicionado(s) · {resultadoBase.ignorados} já existente(s) ignorado(s) ·{" "}
                    {resultadoBase.conflitos} conflito(s) 409
                  </span>
                </div>
                {resultadoBase.falhas.length > 0 && (
                  <div className="fretes-falhas-base">
                    <strong>Ocorrências para replay/conferência</strong>
                    <ul>
                      {resultadoBase.falhas.map((falha) => (
                        <li key={falha}>{falha}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="fretes-dialog-acoes">
                  <button
                    type="button"
                    className="fretes-botao fretes-botao-secundario"
                    onClick={() => {
                      setResultadoBase(null);
                      setProgressoBase(null);
                    }}
                  >
                    Voltar à prévia
                  </button>
                  <button
                    type="button"
                    className="fretes-botao fretes-botao-primario"
                    onClick={() => {
                      setBaseAberta(false);
                      setResultadoBase(null);
                      setProgressoBase(null);
                    }}
                  >
                    Fechar
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
