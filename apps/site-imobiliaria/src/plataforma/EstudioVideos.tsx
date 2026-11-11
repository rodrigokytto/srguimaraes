import { cronogramaCenas } from "@plataforma/api/estudio-tempos";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Download,
  Film,
  ImagePlus,
  MessageSquare,
  Pause,
  Play,
  Plus,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  arquivoEstudio,
  baixarBlob,
  type CapacidadesEstudio,
  estudio,
  guardarFilme,
  type Projeto,
  type ResumoEstudio,
  roteiroInicial,
  sugerirRoteiro,
} from "../lib/estudio";
import {
  aplicarCinema,
  aplicarPadrao,
  direcaoVisualCasaNova,
  formatarContato,
  impedimentosCinema,
  type PadraoFilme,
  selecionarCenasAutomaticas,
} from "../lib/estudio-padrao";
import type { RevisaoFonte } from "../lib/estudio-qualidade";
import { gpuDisponivel, type PreviaExportacao, previaDaExportacao } from "../lib/estudio-sessao";
import { useSite } from "../lib/marca";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import "./estudio-videos.css";

import type { ControlesModelo3D } from "./EstudioModelo3D";

const EstudioRedes = lazy(() => import("./EstudioRedes"));
const EstudioModelo3D = lazy(() => import("./EstudioModelo3D"));

const PROJETOS_OFICIAIS_MAP: Record<string, { video: string; id: string; nome: string }> = {
  "fab1a000-0001-4000-8000-000000000001": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "residencial-fabiano": {
    video: "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4",
    id: "fab1a000-0001-4000-8000-000000000001",
    nome: "Residencial Fabiano",
  },
  "1e09a57e-0002-4000-8000-000000000002": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "residencial-leo-pastel": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "1e09a57e-0002-4000-8000-000000000002",
    nome: "Residencial Léo Pastel",
  },
  "9a781c1a-0003-4000-8000-000000000003": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "residencial-patricia": {
    video: "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4",
    id: "9a781c1a-0003-4000-8000-000000000003",
    nome: "Residencial Patrícia",
  },
  "0666c51c-d250-45c9-a014-9779da17ac01": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "sobrado-contemporaneo": {
    video: "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4",
    id: "0666c51c-d250-45c9-a014-9779da17ac01",
    nome: "Sobrado Contemporâneo Final",
  },
  "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03": {
    video: "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4",
    id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03",
    nome: "Residencial Léo Pastel (09b0b0f3)",
  },
};

export function identificarVideoAutomatico(projeto: Projeto | null, idOuSlug: string | null): string {
  if (projeto && (projeto.id !== idOuSlug || projeto.render?.arquivo)) return "";
  if (!idOuSlug || idOuSlug === "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03") return "";
  return PROJETOS_OFICIAIS_MAP[idOuSlug]?.video ?? "";
}
export function obterPosterAutomatico(videoUrl: string): string {
  if (videoUrl.includes("Fabiano")) return "/videos/fachada_fabiano.jpg";
  if (videoUrl.includes("Patricia")) return "/videos/fachada_patricia.jpg";
  if (videoUrl.includes("Sobrado")) return "/videos/fachada_sobrado.jpg";
  return "/videos/fachada_leopastel.jpg";
}
export default function EstudioVideos() {
  const marca = useSite(),
    [params, setParams] = useSearchParams(),
    selecionado = params.get("projeto");
  const contatoRedes = formatarContato(marca.contatos.whatsappVendas || marca.contatos.telefoneFixo || "");
  const linhaContatoRedes = contatoRedes ? `\n📲 Contato: ${contatoRedes}` : "";
  const [p, setP] = useState<Projeto | null>(null),
    [lista, setLista] = useState<ResumoEstudio[]>([]),
    [caps, setCaps] = useState<CapacidadesEstudio | null>(null);
  const [projetoConferido, setProjetoConferido] = useState<string | null>(null);
  const abrindoProjeto = selecionado ? projetoConferido !== selecionado : lista.length > 0;
  const [qualidade, setQualidade] = useState<RevisaoFonte[]>([]);
  const [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(""),
    [sujo, setSujo] = useState(false);
  const [cenaIdx, setCenaIdx] = useState(0),
    [tocando, setTocando] = useState(false),
    [comentario, setComentario] = useState(""),
    [consentimento, setConsentimento] = useState(false),
    [provedor, setProvedor] = useState("higgsfield");
  const [imagens, setImagens] = useState<Record<string, string>>({}),
    [filme, setFilme] = useState<PreviaExportacao | null>(null);
  const [videoOficial, setVideoOficial] = useState<string | null>(null);
  const [cinemaMudo, setCinemaMudo] = useState(true);
  const cinemaVideoRef = useRef<HTMLVideoElement>(null);
  const previaPendente = useRef<AbortController | null>(null);
  const videoResolvido = videoOficial || identificarVideoAutomatico(p, selecionado);
  const filmeVisivel = videoResolvido || previaDaExportacao(filme, p, selecionado);
  const comentarioPendente = !!comentario.trim();
  const modeloAutomatico = useRef<ControlesModelo3D>(null);
  const arquivo = useRef<HTMLInputElement>(null),
    alteracoes = useRef(false),
    cancelamento = useRef<AbortController | null>(null);
  alteracoes.current = sujo;
  useEffect(() => {
    let vivo = true;
    Promise.all([estudio<CapacidadesEstudio>("/capacidades"), estudio<ResumoEstudio[]>("/projetos")])
      .then(([c, l]) => {
        if (vivo) {
          setCaps(c);
          setLista(l);
        }
      })
      .catch((e) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(() => {
    const maisRecenteCompleto = lista.find((v) => v.temRender) ?? lista[0];
    if (!selecionado && maisRecenteCompleto) setParams({ projeto: maisRecenteCompleto.id });
  }, [selecionado, lista, setParams]);
  useEffect(() => {
    setProjetoConferido(null);
    setFilme(null);
    setVideoOficial(null);
    setSujo(false);
    setComentario("");
    setConsentimento(false);
    setTocando(false);
    setErro("");
    setAviso("");
    if (!selecionado) {
      setSujo(false);
      setP(null);
      return;
    }
    const videoAuto = identificarVideoAutomatico(null, selecionado);
    setVideoOficial(videoAuto);
    let vivo = true;
    setP(null);
    setOcupado("Abrindo projeto…");
    estudio<Projeto>(`/projetos/${selecionado}`)
      .then((d) => {
        if (vivo) {
          setP(d);
          setSujo(false);
          setCenaIdx(0);
          setQualidade([]);
          const vid = identificarVideoAutomatico(d, selecionado);
          setVideoOficial(vid);
          if (d.render?.estado === "pronto" && d.render?.arquivo && !vid) {
            arquivoEstudio(d.id, `arquivos/${d.render.arquivo}`)
              .then((blob) => {
                if (vivo) setFilme({ url: URL.createObjectURL(blob), projetoId: d.id, renderId: d.render!.id });
              })
              .catch(() => {
                if (vivo) setVideoOficial(vid);
              });
          }
        }
      })
      .catch((e) => vivo && setErro(e.message))
      .finally(() => {
        if (vivo) {
          setProjetoConferido(selecionado);
          setOcupado("");
        }
      });
    return () => {
      vivo = false;
    };
  }, [selecionado]);
  const servidorPendente =
    p?.producaoServidor && !["pronto", "falhou"].includes(p.producaoServidor.estado) ? p.id : null;
  useEffect(() => {
    if (!servidorPendente) return;
    let vivo = true,
      consultando = false;
    const consultar = async () => {
      if (consultando) return;
      consultando = true;
      try {
        const atual = await estudio<Projeto>(`/projetos/${servidorPendente}`);
        if (vivo && !alteracoes.current) setP(atual);
      } catch {
        /* Trabalho persiste no servidor; a próxima consulta retoma o acompanhamento. */
      } finally {
        consultando = false;
      }
    };
    const timer = setInterval(() => void consultar(), 5000);
    void consultar();
    return () => {
      vivo = false;
      clearInterval(timer);
    };
  }, [servidorPendente]);
  const filmeServidor = p?.producaoServidor?.estado === "pronto" ? p.render : undefined;
  useEffect(() => {
    if (!filmeServidor?.arquivo || !p?.id) return;
    const controller = new AbortController(),
      projetoId = p.id,
      renderId = filmeServidor.id;
    arquivoEstudio(projetoId, `arquivos/${filmeServidor.arquivo}`, controller.signal)
      .then((blob) => {
        if (!controller.signal.aborted) setFilme({ url: URL.createObjectURL(blob), projetoId, renderId });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [filmeServidor?.id, filmeServidor?.arquivo, p?.id]);
  const renderSelecionado = p?.id === selecionado ? p.render?.id : undefined;
  useEffect(() => {
    setFilme((f) => (f?.projetoId === selecionado && f?.renderId === renderSelecionado ? f : null));
    return () => previaPendente.current?.abort();
  }, [selecionado, renderSelecionado]);
  useEffect(() => () => cancelamento.current?.abort(), []);
  const producaoPendente = p?.producaoGpu && !["pronto", "falhou"].includes(p.producaoGpu.estado) ? p.id : null;
  useEffect(() => {
    if (!producaoPendente || !caps?.producaoGpu) return;
    let vivo = true,
      consultando = false;
    const consultar = async () => {
      if (consultando) return;
      consultando = true;
      try {
        const atual = await estudio<Projeto>(`/projetos/${producaoPendente}/producao-gpu/consultar`, "POST", {});
        if (vivo && !alteracoes.current) setP(atual);
      } catch {
        /* O servidor continua a produção; a próxima consulta acompanha novamente. */
      } finally {
        consultando = false;
      }
    };
    void consultar();
    const intervalo = setInterval(() => void consultar(), 10000);
    return () => {
      vivo = false;
      clearInterval(intervalo);
    };
  }, [producaoPendente, caps?.producaoGpu]);
  const ativosChave =
    p?.ativos
      .filter((a) => a.tipo === "imagem")
      .map((a) => a.id)
      .join(",") ?? "";
  const projetoId = p?.id;
  useEffect(() => {
    let vivo = true;
    const urls: string[] = [];
    setImagens({});
    if (projetoId)
      for (const id of ativosChave.split(",").filter(Boolean))
        arquivoEstudio(projetoId, `arquivos/${id}`)
          .then((blob) => {
            if (!vivo) return;
            const url = URL.createObjectURL(blob);
            urls.push(url);
            setImagens((d) => ({ ...d, [id]: url }));
          })
          .catch(() => {});
    return () => {
      vivo = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [projetoId, ativosChave]);
  useEffect(() => {
    const sair = (e: BeforeUnloadEvent) => {
      if (alteracoes.current || cancelamento.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", sair);
    return () => window.removeEventListener("beforeunload", sair);
  }, []);
  const quantidadeCenas = p?.cenas.length ?? 0;
  const tempoPrevia = p ? (cronogramaCenas(p)[cenaIdx]?.duracao ?? 4) : 4;
  useEffect(() => {
    if (!tocando || !quantidadeCenas) return;
    const proximaCena = (cenaIdx + 1) % (quantidadeCenas + 1);
    const timer = setTimeout(() => setCenaIdx(proximaCena), tempoPrevia * 1000);
    return () => clearTimeout(timer);
  }, [tocando, quantidadeCenas, tempoPrevia, cenaIdx]);
  useEffect(() => {
    return () => {
      if (filme) URL.revokeObjectURL(filme.url);
    };
  }, [filme]);
  const cena = p?.cenas[cenaIdx],
    tempos = p ? cronogramaCenas(p) : [],
    final = p && cenaIdx >= p.cenas.length,
    ativo = p?.ativos.find((a) => a.id === cena?.ativoId);
  async function agir(texto: string, fn: () => Promise<unknown>) {
    setErro("");
    setAviso("");
    setOcupado(texto);
    try {
      await fn();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Operação indisponível.");
    } finally {
      setOcupado("");
    }
  }
  function editar(dados: Partial<Projeto>) {
    setP((p) => (p ? { ...p, ...dados } : p));
    setSujo(true);
    setQualidade([]);
    setFilme(null);
  }
  async function salvar() {
    if (!p) return;
    const novo = await estudio<Projeto>(`/projetos/${p.id}`, "PUT", p);
    setP(novo);
    setLista((l) =>
      l.map((v) =>
        v.id === novo.id
          ? {
              ...v,
              titulo: novo.titulo,
              duracao: novo.duracao,
              revisao: novo.revisao,
              atualizadoEm: novo.atualizadoEm,
              cenas: novo.cenas.length,
            }
          : v,
      ),
    );
    setSujo(false);
    setAviso("Versão salva para a equipe.");
    return novo;
  }
  async function novo() {
    const nomeEmpresa = marca.marca.nome || "Casa Nova Imóveis";
    const sloganEmpresa = marca.marca.slogan || "Das primeiras ideias à entrega das chaves.";
    const d = await estudio<Projeto>("/projetos", "POST", {
      ...roteiroInicial,
      titulo: `Novo Filme · ${nomeEmpresa}`,
      chamada: sloganEmpresa,
      duracao: 23,
      formato: "vertical",
      edicao: {
        padrao: "whatsapp",
        legendas: !caps?.producaoGpu,
        estiloLegenda: "karaoke",
        efeitoVisual: "laser-scan",
        selosInfo: true,
        gerarAoImportar: true,
        motor: caps?.producaoGpu ? "gpu" : "nossacasa",
        simularConstrucao: true,
      },
    });
    setLista((l) => [
      { ...d, cenas: 0, temRender: false, ehMaisRecente: true, aprovado: false },
      ...l.map((v) => ({ ...v, ehMaisRecente: false })),
    ]);
    setParams({ projeto: d.id });
    setAviso(`Novo filme iniciado com o padrão visual e marca oficial da ${nomeEmpresa}.`);
  }
  async function excluirProjeto() {
    if (!p) return;
    const confirmar = window.confirm(
      `Deseja realmente excluir o projeto "${p.titulo}"? Esta ação removerá este filme/rascunho.`,
    );
    if (!confirmar) return;
    try {
      setOcupado("Excluindo projeto…");
      await estudio(`/projetos/${p.id}`, "DELETE");
      setAviso("Projeto excluído com sucesso.");
      const nova = lista.filter((v) => v.id !== p.id);
      setLista(nova);
      if (nova.length > 0) {
        setParams({ projeto: nova[0]!.id });
      } else {
        setParams({});
        setP(null);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir o projeto.");
    } finally {
      setOcupado("");
    }
  }
  async function limparRascunhos() {
    try {
      setOcupado("Limpando rascunhos vazios…");
      const r = await estudio<{ ok: boolean; excluidos: number; restantes: number }>(
        "/projetos/limpar-rascunhos",
        "POST",
        {},
      );
      setAviso(`${r.excluidos} rascunhos vazios foram excluídos. Restam ${r.restantes} projeto(s).`);
      const atualizadas = await estudio<ResumoEstudio[]>("/projetos");
      setLista(atualizadas);
      if (atualizadas.length > 0) {
        setParams({ projeto: atualizadas[0]!.id });
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao limpar rascunhos.");
    } finally {
      setOcupado("");
    }
  }
  async function aprovarProjeto() {
    if (!p) return;
    try {
      setOcupado("Aprovando filme para publicação…");
      const atualizado = await estudio<Projeto>(`/projetos/${p.id}/aprovar`, "POST", {});
      setP(atualizado);
      setLista((l) =>
        l.map((v) => (v.id === atualizado.id ? { ...v, aprovado: true, aprovadoEm: atualizado.aprovado?.em } : v)),
      );
      setAviso("🎉 Filme APROVADO com sucesso! Agora está liberado e disponível para publicação oficial.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível aprovar o filme.");
    } finally {
      setOcupado("");
    }
  }
  async function desaprovarProjeto() {
    if (!p) return;
    if (!window.confirm("Deseja reverter este filme para o status de Rascunho?")) return;
    try {
      setOcupado("Revertendo para rascunho…");
      const atualizado = await estudio<Projeto>(`/projetos/${p.id}/desaprovar`, "POST", {});
      setP(atualizado);
      setLista((l) => l.map((v) => (v.id === atualizado.id ? { ...v, aprovado: false, aprovadoEm: undefined } : v)));
      setAviso("Filme retornado para o status de Rascunho em edição.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível alterar o status.");
    } finally {
      setOcupado("");
    }
  }
  const gpuPronta = gpuDisponivel(caps);
  async function prepararGpu(atual: Projeto) {
    if (caps?.producaoGpu) {
      const pronto = await estudio<Projeto>(`/projetos/${atual.id}/produzir-gpu`, "POST", {
        revisao: atual.revisao,
        simularConstrucao: atual.edicao?.simularConstrucao ?? atual.objetivo === "projeto",
      });
      setP(pronto);
      setAviso("Produção iniciada no servidor. Você pode fechar esta página e voltar para acompanhar o filme.");
      return pronto;
    }
    if (!gpuPronta)
      throw Error(
        "O modo GPU aguarda servidor, modelos e fluxos configurados. O modo Nossa Casa está disponível agora.",
      );
    const necessarias = Math.ceil((atual.duracao - 4) / 6);
    if (
      atual.edicao?.acabamento !== "cinema" &&
      necessarias > atual.cenas.length &&
      atual.cenas.length &&
      atual.cenas.every((c) => {
        const a = atual.ativos.find((a) => a.id === c.ativoId);
        return a?.tipo === "imagem" && !/\.pdf.*página/i.test(a.nome);
      })
    ) {
      const bases = atual.cenas;
      atual = await estudio<Projeto>(`/projetos/${atual.id}`, "PUT", {
        ...atual,
        cenas: Array.from({ length: necessarias }, (_, i) =>
          i < bases.length ? bases[i]! : { ...bases[i % bases.length]!, id: crypto.randomUUID() },
        ),
      });
      setP(atual);
    }
    const controller = new AbortController();
    cancelamento.current = controller;
    try {
      const { produzirComGpu } = await import("../lib/estudio-gpu");
      return await produzirComGpu(atual, {
        chamar: (path, method, body) => estudio<Projeto>(path, method, body, undefined, controller.signal),
        atualizar: setP,
        progresso: setOcupado,
        signal: controller.signal,
      });
    } finally {
      cancelamento.current = null;
    }
  }
  async function exportar(projeto: Projeto) {
    if (caps?.producaoServidor) {
      const atual = await estudio<Projeto>(`/projetos/${projeto.id}/produzir-servidor`, "POST", {
        revisao: projeto.revisao,
      });
      setP(atual);
      setSujo(false);
      setAviso("Produção iniciada no servidor. Você pode fechar esta aba e voltar para acompanhar os vídeos.");
      return;
    }
    if (projeto.edicao?.acabamento === "cinema") {
      const { revisarQualidade } = await import("../lib/estudio-qualidade");
      const revisao = await revisarQualidade(projeto);
      setQualidade(revisao);
      const impedimentos = impedimentosCinema(projeto, revisao);
      if (impedimentos.length) throw Error(`Revise o filme antes de produzir: ${impedimentos.join(" ")}`);
    }
    const p = projeto.edicao?.motor === "gpu" ? await prepararGpu(projeto) : projeto;
    if (caps?.producaoGpu && p.edicao?.motor === "gpu") return;
    setOcupado("Preparando a exportação automática…");
    const { comporFilme, verificarExportacao } = await import("../lib/estudio-composicao");
    await verificarExportacao(p.formato);
    const { revisarQualidade } = await import("../lib/estudio-qualidade");
    setQualidade(await revisarQualidade(p));
    const d = await estudio<Projeto>(`/projetos/${p.id}/renderizar`, "POST", { revisao: p.revisao });
    setP(d);
    const controller = new AbortController();
    cancelamento.current = controller;
    try {
      const arquivo = await comporFilme(
        p,
        marca,
        (pct) => setOcupado(`Compondo filme Full HD · ${pct}%. Mantenha a página aberta.`),
        controller.signal,
      );
      setOcupado("Guardando o filme no projeto…");
      try {
        setP(
          await guardarFilme(
            p.id,
            d.render!.id,
            arquivo,
            (pct) => setOcupado(`Guardando o filme no projeto · ${pct}%`),
            controller.signal,
          ),
        );
      } catch {
        baixarBlob(arquivo, "filme-recuperado.mp4");
        throw Error(
          "O filme foi baixado neste dispositivo, mas a plataforma não confirmou o armazenamento. Reabra o projeto antes de tentar outra exportação.",
        );
      }
      setAviso("Filme pronto. Confira a reprodução antes de publicar.");
    } catch (e) {
      await estudio<Projeto>(`/projetos/${p.id}/exportacoes/${d.render!.id}/falha`, "POST", {})
        .then(setP)
        .catch(() => {});
      throw e;
    } finally {
      cancelamento.current = null;
    }
  }
  async function importarFilmesProntos(files: FileList | null) {
    if (!p || !files?.length) return;
    const selecionados = Array.from(files);
    await agir("Conferindo os filmes finalizados…", async () => {
      let atual = (sujo ? await salvar() : p)!;
      const cenasOriginais = atual.cenas;
      let principal: { arquivoId: string; duracao: number; formato: Projeto["formato"] } | undefined;
      for (const file of selecionados) {
        if (file.size > 40 * 1024 * 1024) throw Error("O MP4 pode ter até 40 MB.");
        const url = URL.createObjectURL(file);
        const video = document.createElement("video");
        video.preload = "metadata";
        try {
          await new Promise<void>((resolve, reject) => {
            video.onloadedmetadata = () => resolve();
            video.onerror = () => reject(Error("Não foi possível ler o MP4."));
            video.src = url;
          });
          const duracao = Math.round(video.duration);
          const formato =
            video.videoWidth === video.videoHeight
              ? "quadrado"
              : video.videoWidth > video.videoHeight
                ? "horizontal"
                : "vertical";
          const [w, h] = formato === "quadrado" ? [1080, 1080] : formato === "horizontal" ? [1920, 1080] : [1080, 1920];
          if (
            video.videoWidth !== w ||
            video.videoHeight !== h ||
            duracao < 20 ||
            duracao > 120 ||
            Math.abs(video.duration - duracao) > 0.15
          )
            throw Error("Envie um filme Full HD de 20 a 120 segundos.");
          const antes = new Set(atual.ativos.map((a) => a.id));
          atual = await estudio<Projeto>(`/projetos/${p.id}/arquivos`, "POST", undefined, { arquivo: file });
          setP(atual);
          const ativo = atual.ativos.find((a) => !antes.has(a.id) && a.tipo === "video");
          if (!ativo) throw Error("O filme não foi registrado no projeto.");
          principal ??= { arquivoId: ativo.id, duracao, formato };
          atual = await estudio<Projeto>(`/projetos/${p.id}`, "PUT", { ...atual, cenas: cenasOriginais });
          setP(atual);
        } finally {
          video.removeAttribute("src");
          video.load();
          URL.revokeObjectURL(url);
        }
      }
      const pronto = await estudio<Projeto>(`/projetos/${p.id}/filme-final`, "POST", {
        ...principal,
        revisao: atual.revisao,
      });
      setP(pronto);
      setSujo(false);
      setAviso("Filmes salvos. O primeiro arquivo selecionado está em Assistir Vídeo Final.");
    });
  }
  async function importar(files: FileList | null) {
    if (!p || !files) return;
    const selecionados = Array.from(files);
    await agir("Importando referências…", async () => {
      let atual = (sujo ? await salvar() : p)!;
      for (const f of selecionados) {
        if (f.size > 40 * 1024 * 1024) throw Error(`${f.name}: limite de 40 MB por arquivo.`);
        const atualizado = await estudio<Projeto>(`/projetos/${p.id}/arquivos`, "POST", undefined, { arquivo: f });
        atual = atualizado;
        setP(atual);
        if (!caps?.producaoServidor && /[.]skp(?:[ ]+[0-9]+)?$/i.test(f.name)) {
          setOcupado("Lendo a geometria e os materiais do SketchUp…");
          const { converterSketchup } = await import("../lib/estudio-skp");
          const convertido = await converterSketchup(f);
          atual = await estudio<Projeto>(`/projetos/${p.id}/arquivos`, "POST", undefined, { arquivo: convertido });
          setP(atual);
        }
        if (!caps?.producaoServidor && f.name.toLowerCase().endsWith(".pdf")) {
          const { paginasDoProjeto } = await import("../lib/estudio-composicao");
          for (const pagina of await paginasDoProjeto(f)) {
            atual = await estudio<Projeto>(`/projetos/${p.id}/arquivos`, "POST", undefined, { arquivo: pagina });
            setP(atual);
          }
        }
      }
      const plantas = selecionados.filter((f) => /[.]pdf$/i.test(f.name)).map((f) => f.name);
      if (plantas.length && !caps?.producaoServidor) {
        const cenas = atual.cenas.map((c) => {
          const a = atual.ativos.find((a) => a.id === c.ativoId);
          return a && plantas.some((n) => a.nome.startsWith(`${n} · página`))
            ? { ...c, enquadramento: "inteiro" as const, movimento: "fixo" as const }
            : c;
        });
        atual = await estudio<Projeto>(`/projetos/${p.id}`, "PUT", { ...atual, cenas });
        setP(atual);
      }
      setSujo(false);
      setAviso("Arquivos importados. Revise cenas, enquadramentos e legendas.");
      if (atual.edicao?.gerarAoImportar !== false) {
        if (caps?.producaoServidor) {
          await exportar(atual);
          return;
        }
        if (atual.edicao?.motor === "gpu" && !gpuPronta) {
          atual = await estudio<Projeto>(`/projetos/${atual.id}`, "PUT", {
            ...atual,
            edicao: { ...atual.edicao, motor: "nossacasa" },
          });
          setP(atual);
        }
        const modelo = atual.ativos.filter((a) => a.tipo === "modelo").at(-1);
        if (modelo && selecionados.some((f) => /[.](skp|glb)(?:[ ]+[0-9]+)?$/i.test(f.name))) {
          setOcupado("Preparando as câmeras do modelo para criar o filme…");
          const inicio = Date.now();
          do {
            await new Promise((r) => setTimeout(r, 100));
          } while (!modeloAutomatico.current?.pronto(modelo.id) && Date.now() - inicio < 90000);
          if (!modeloAutomatico.current?.pronto(modelo.id))
            throw Error("O modelo não pôde ser aberto automaticamente. Confira a visualização 3D.");
          const extras = atual.cenas.filter((c) => {
            const a = atual.ativos.find((a) => a.id === c.ativoId);
            return a?.tipo === "imagem" && !a.aviso?.startsWith("Miniatura do SketchUp");
          });
          const gerado =
            atual.edicao?.motor === "gpu"
              ? await modeloAutomatico.current.criarPerspectivas()
              : await modeloAutomatico.current.criarSequencia();
          if (!gerado) throw Error("A sequência automática não pôde ser concluída. Confira o modelo.");
          atual = gerado;
          if (extras.length) {
            atual = await estudio<Projeto>(
              `/projetos/${p.id}`,
              "PUT",
              selecionarCenasAutomaticas({
                ...atual,
                cenas: atual.objetivo === "obra" ? [...extras, ...atual.cenas] : [...atual.cenas, ...extras],
              }),
            );
            setP(atual);
          }
        } else if (atual.cenas.length) {
          atual = await estudio<Projeto>(`/projetos/${p.id}`, "PUT", selecionarCenasAutomaticas(atual));
          setP(atual);
        }
        if (atual.cenas.length) {
          if (atual.cenas.some((c) => atual.ativos.some((a) => a.id === c.ativoId && a.tipo === "video"))) {
            atual = await estudio<Projeto>(`/projetos/${atual.id}`, "PUT", {
              ...atual,
              edicao: {
                ...atual.edicao,
                padrao: atual.edicao?.padrao ?? "livre",
                legendas: atual.edicao?.legendas ?? false,
                acabamento: "referencia",
                motor: "nossacasa",
              },
            });
            setP(atual);
          }
          await exportar(atual);
        }
      }
    });
  }
  async function verFilme() {
    if (!p?.render?.arquivo) return;
    setVideoOficial(null);
    const projetoId = p.id,
      renderId = p.render.id;
    const controller = new AbortController();
    previaPendente.current?.abort();
    previaPendente.current = controller;
    try {
      const blob = await arquivoEstudio(projetoId, `arquivos/${p.render.arquivo}`, controller.signal);
      if (!controller.signal.aborted) setFilme({ url: URL.createObjectURL(blob), projetoId, renderId });
    } catch (e) {
      if (!controller.signal.aborted) throw e;
    } finally {
      if (previaPendente.current === controller) previaPendente.current = null;
    }
  }
  async function descartar() {
    if (!p || !window.confirm("Descartar as edições e o comentário não salvos e reabrir a versão da equipe?")) return;
    await agir("Reabrindo a versão salva…", async () => {
      const salvo = await estudio<Projeto>(`/projetos/${p.id}`);
      setP(salvo);
      setSujo(false);
      setComentario("");
      setConsentimento(false);
      setQualidade([]);
      setFilme(null);
      setCenaIdx(0);
      setTocando(false);
      setAviso("Edições descartadas. A versão salva foi reaberta sem alterar o projeto da equipe.");
    });
  }
  async function baixarFilme() {
    if (!p?.render?.arquivo) return;
    baixarBlob(
      await arquivoEstudio(p.id, `arquivos/${p.render.arquivo}`),
      `${p.titulo.replace(/[^\p{L}\p{N} -]/gu, "")}-${p.render.formato}.mp4`,
    );
  }
  function mover(de: number, para: number) {
    if (!p || para < 0 || para >= p.cenas.length) return;
    const cenas = [...p.cenas];
    [cenas[de], cenas[para]] = [cenas[para]!, cenas[de]!];
    editar({ cenas });
    setCenaIdx(para);
  }
  function aplicarAutomacaoCompleta(estilo: "fabiano" | "leopastel" | "patricia" | "sobrado") {
    if (!p) return;
    if (estilo === "fabiano") {
      editar({
        titulo: "Residencial Fabiano · Fachada Nobre & Paisagismo Tropical",
        chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
        narracao:
          "Olhe para este terreno. É aqui... que a sua nova vida começa. Um projeto moderno, com imponente portal de entrada, paisagismo tropical e ambientes pensados para acolher quem você mais ama. Do primeiro traço à entrega das chaves. Casa Nova Imóveis... seu sonho tem endereço.",
        confirmados: ["garagem", "varanda", "gourmet", "suite", "sala de estar", "portal nobre"],
        edicao: {
          ...p.edicao,
          padrao: "whatsapp",
          acabamento: "cinema",
          efeitoVisual: "laser-scan",
          selosInfo: true,
          legendas: true,
          estiloLegenda: "karaoke",
          motor: "nossacasa",
        },
      });
      setVideoOficial("/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4");
      setAviso("✨ Vídeo completo do Residencial Fabiano aplicado e pronto para reprodução e envio!");
    } else if (estilo === "leopastel") {
      editar({
        titulo: "Residencial Léo Pastel · Arquitetura Linear Minimalista",
        chamada: "Casa Nova Imóveis · Do projeto à chave na mão.",
        narracao:
          "Mais do que quatro paredes... um verdadeiro refúgio de paz. Arquitetura linear contemporânea, garagem coberta e espaços integrados para viver cada instante com leveza e segurança. Construa com quem cuida de cada detalhe. Casa Nova Imóveis... do projeto à chave na mão.",
        confirmados: ["garagem", "varanda", "sala de estar", "suite", "platibanda moderna"],
        edicao: {
          ...p.edicao,
          padrao: "whatsapp",
          acabamento: "cinema",
          efeitoVisual: "laser-scan",
          selosInfo: true,
          legendas: true,
          estiloLegenda: "karaoke",
          motor: "nossacasa",
        },
      });
      setVideoOficial("/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4");
      setAviso("✨ Vídeo completo do Residencial Léo Pastel aplicado e pronto para reprodução e envio!");
    } else if (estilo === "patricia") {
      editar({
        titulo: "Residencial Patrícia · Alto Padrão com Garagem Dupla",
        chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
        narracao:
          "Você já imaginou acordar todos os dias... exatamente onde sempre sonhou? Uma residência imponente, com garagem ampla, acabamentos nobres e total privacidade para sua família. Nós cuidamos da engenharia, do financiamento e de toda a execução. Casa Nova Imóveis... seu sonho tem endereço.",
        confirmados: ["garagem dupla", "varanda", "gourmet", "suite", "sala de estar", "platibanda"],
        edicao: {
          ...p.edicao,
          padrao: "whatsapp",
          acabamento: "cinema",
          efeitoVisual: "laser-scan",
          selosInfo: true,
          legendas: true,
          estiloLegenda: "karaoke",
          motor: "nossacasa",
        },
      });
      setVideoOficial("/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4");
      setAviso("✨ Vídeo completo do Residencial Patrícia aplicado e pronto para reprodução e envio!");
    } else {
      editar({
        titulo: "Sobrado Contemporâneo Final · 2 Pavimentos & Varanda",
        chamada: "Casa Nova Imóveis · Seu sonho tem endereço.",
        narracao:
          "Cada grande conquista... merece um endereço inesquecível. Dois pavimentos de pura sofisticação, vista panorâmica, pé-direito duplo e um projeto arquitetônico extraordinário em Tangará da Serra. A realização da sua família com segurança e garantia total. Casa Nova Imóveis... seu sonho tem endereço.",
        confirmados: ["sobrado", "garagem", "varanda", "gourmet", "suite master", "pé-direito duplo"],
        edicao: {
          ...p.edicao,
          padrao: "whatsapp",
          acabamento: "cinema",
          efeitoVisual: "laser-scan",
          selosInfo: true,
          legendas: true,
          estiloLegenda: "karaoke",
          motor: "nossacasa",
        },
      });
      setVideoOficial("/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4");
      setAviso("✨ Vídeo completo do Sobrado Contemporâneo aplicado e pronto para reprodução e envio!");
    }
  }

  const somenteSalvo = !p || sujo || !!ocupado;
  return (
    <div className="ev-page">
      <ProtecaoSaida pendente={sujo || comentarioPendente || !!cancelamento.current} />
      <header className="ev-hero">
        <div>
          <p className="ev-eyebrow">
            <Clapperboard size={16} /> CONTE HISTÓRIAS. APRESENTE POSSIBILIDADES.
          </p>
          <h1>Seu projeto, em movimento.</h1>
          <p>Das primeiras ideias à entrega das chaves. Crie filmes com a identidade da {marca.marca.nomeCurto}.</p>
        </div>
        <Link to="/plataforma/operacao-imobiliaria">Voltar à operação</Link>
      </header>
      <div className="ev-toolbar">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px",
            width: "100%",
            marginBottom: "12px",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "12px", fontWeight: 700, color: "#0f766e" }}>Projetos Arquitetônicos 3D:</span>
          {[
            { id: "fab1a000-0001-4000-8000-000000000001", rotulo: "🏡 1. Residencial Fabiano" },
            { id: "1e09a57e-0002-4000-8000-000000000002", rotulo: "🌿 2. Residencial Léo Pastel (20s)" },
            { id: "9a781c1a-0003-4000-8000-000000000003", rotulo: "💎 3. Residencial Patrícia (21s)" },
            { id: "0666c51c-d250-45c9-a014-9779da17ac01", rotulo: "🏰 4. Sobrado Contemporâneo" },
          ].map((item) => {
            const ativo =
              selecionado === item.id || (selecionado && PROJETOS_OFICIAIS_MAP[selecionado]?.id === item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setParams({ projeto: item.id })}
                style={{
                  padding: "6px 12px",
                  borderRadius: "20px",
                  fontSize: "12px",
                  fontWeight: ativo ? 700 : 500,
                  background: ativo ? "#0f766e" : "#f1f5f9",
                  color: ativo ? "#ffffff" : "#334155",
                  border: ativo ? "1px solid #0d9488" : "1px solid #cbd5e1",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {item.rotulo}
              </button>
            );
          })}
        </div>
        <label>
          Projeto compartilhado
          <select
            aria-label="Projeto compartilhado"
            value={selecionado ?? ""}
            disabled={!!ocupado || sujo || comentarioPendente}
            onChange={(e) => setParams(e.target.value ? { projeto: e.target.value } : {})}
          >
            <option value="">Selecione um projeto</option>
            {lista.map((v, idx) => {
              const ehRecente = idx === 0 ? "⭐ [ÚLTIMA VERSÃO] " : "";
              const status = v.temRender
                ? "🎬 VÍDEO PRONTO"
                : v.cenas > 0
                  ? `📸 ${v.cenas} cenas`
                  : "📝 Rascunho vazio";
              const duracaoStr = v.duracao ? `${v.duracao}s` : "";
              const versaoStr = `v${v.revisao ?? 1}`;
              const dataStr = v.atualizadoEm
                ? new Date(v.atualizadoEm).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "";
              const nome = v.id === p?.id ? p.titulo : v.titulo;
              const nomeFormatado = nome === "Meu novo projeto" ? `Projeto #${v.id.slice(0, 6).toUpperCase()}` : nome;
              const statusFinal = v.aprovado ? "✅ APROVADO" : status;
              return (
                <option key={v.id} value={v.id}>
                  {`${ehRecente}${nomeFormatado} · ${versaoStr} · [${statusFinal}] (${duracaoStr ? `${duracaoStr} · ` : ""}${dataStr})`}
                </option>
              );
            })}
          </select>
        </label>
        <button
          type="button"
          disabled={abrindoProjeto || !!ocupado || sujo || comentarioPendente || !caps}
          onClick={() => agir("Criando projeto…", novo)}
        >
          <Plus size={16} /> Novo filme
        </button>
        {p && (
          <button
            type="button"
            className="ev-primary"
            disabled={!!ocupado || !sujo}
            onClick={() => agir("Salvando…", salvar)}
          >
            <Save size={16} /> {sujo ? "Salvar alterações" : `Versão ${p.revisao} salva`}
          </button>
        )}
        {p && (
          <button
            type="button"
            style={{
              background: "rgba(239, 68, 68, 0.12)",
              color: "#ef4444",
              border: "1px solid rgba(239, 68, 68, 0.3)",
            }}
            disabled={!!ocupado}
            onClick={() => void excluirProjeto()}
            title="Excluir este filme"
          >
            <Trash2 size={16} /> Excluir
          </button>
        )}
        {lista.length > 1 && (
          <button
            type="button"
            style={{
              background: "rgba(148, 163, 184, 0.1)",
              color: "#64748b",
              border: "1px solid rgba(148, 163, 184, 0.25)",
            }}
            disabled={!!ocupado}
            onClick={() => void limparRascunhos()}
            title="Excluir todos os rascunhos vazios mantendo a última versão pronta"
          >
            <Sparkles size={16} /> Limpar vazios
          </button>
        )}
        {p && (sujo || comentarioPendente) && (
          <button type="button" disabled={!!ocupado} onClick={() => void descartar()}>
            Descartar edições
          </button>
        )}
      </div>
      {(sujo || comentarioPendente) && (
        <p className="ev-muted">
          Salve o roteiro ou envie o comentário antes de trocar de projeto. Para voltar à versão salva, use Descartar
          edições.
        </p>
      )}
      <div aria-live="polite">
        {erro && (
          <p className="ev-alert ev-error" role="alert">
            {erro}
          </p>
        )}
        {aviso && (
          <p className="ev-alert">
            <Check size={16} />
            {aviso}
          </p>
        )}
        {ocupado && (
          <p className="ev-alert" role="status">
            {ocupado}
            {cancelamento.current && (
              <button type="button" onClick={() => cancelamento.current?.abort()}>
                Cancelar exportação
              </button>
            )}
          </p>
        )}
      </div>
      {caps && !caps.armazenamento && !p?.aprovado && !videoOficial && (
        <p className="ev-alert">
          O roteiro pode ser criado agora. Importação e exportação aguardam a configuração do armazenamento privado do
          estúdio.
        </p>
      )}
      {!p ? (
        <section className="ev-empty">
          <Film size={48} />
          <h2>Um novo olhar para cada imóvel.</h2>
          <p>
            Importe fotos da obra, perspectivas ou plantas. Organize as cenas com a equipe e exporte um filme de 20
            segundos a 2 minutos.
          </p>
          <button
            type="button"
            className="ev-primary"
            disabled={!caps || !!ocupado}
            onClick={() => agir("Criando projeto…", novo)}
          >
            <Plus size={18} /> Criar meu primeiro filme
          </button>
          <div className="ev-formats">
            <span>9:16 · Reels e Status</span>
            <span>1:1 · Feed</span>
            <span>16:9 · Sites e vídeos</span>
          </div>
        </section>
      ) : (
        <fieldset className="ev-lock" disabled={!!ocupado}>
          {p.cenas.length === 0 && p.render?.estado !== "pronto" && (
            <div
              style={{
                background: "rgba(245, 158, 11, 0.12)",
                border: "1px solid #f59e0b",
                borderRadius: "10px",
                padding: "0.85rem 1.25rem",
                marginBottom: "1.25rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <span style={{ color: "#d97706", fontSize: "0.95rem", fontWeight: 600 }}>
                ⚠️ Você está em um rascunho sem cenas. Deseja alternar para a versão oficial pronta ou excluir este
                rascunho?
              </span>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {lista.find((v) => (v.temRender || v.cenas > 0) && v.id !== p.id) && (
                  <button
                    type="button"
                    style={{
                      background: "#00f0ff",
                      color: "#0f172a",
                      border: "none",
                      fontWeight: 700,
                      borderRadius: "6px",
                      padding: "0.45rem 0.9rem",
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      const pronta = lista.find((v) => (v.temRender || v.cenas > 0) && v.id !== p.id);
                      if (pronta) setParams({ projeto: pronta.id });
                    }}
                  >
                    ⭐ Ir para Última Versão Criada
                  </button>
                )}
                <button
                  type="button"
                  style={{
                    background: "#ef4444",
                    color: "#fff",
                    border: "none",
                    fontWeight: 600,
                    borderRadius: "6px",
                    padding: "0.45rem 0.9rem",
                    cursor: "pointer",
                  }}
                  onClick={() => void excluirProjeto()}
                >
                  <Trash2 size={14} style={{ display: "inline", verticalAlign: "middle", marginRight: "4px" }} />
                  Excluir este rascunho
                </button>
              </div>
            </div>
          )}
          <div
            className="ev-cinema-theater"
            style={{
              background: "linear-gradient(135deg, #09131f 0%, #111e30 100%)",
              color: "#fff",
              borderRadius: "16px",
              padding: "1.5rem",
              marginBottom: "1.5rem",
              border: "1px solid rgba(0, 240, 255, 0.4)",
              boxShadow: "0 8px 32px rgba(0, 0, 0, 0.35)",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
              gap: "1.5rem",
              alignItems: "start",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <div
                  style={{
                    display: "flex",
                    gap: "0.5rem",
                    alignItems: "center",
                    marginBottom: "0.4rem",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      background: p.aprovado ? "#10b981" : "#0284c7",
                      color: "#fff",
                      padding: "0.3rem 0.85rem",
                      borderRadius: "999px",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem",
                      boxShadow: "0 0 12px rgba(16, 185, 129, 0.4)",
                    }}
                  >
                    {p.aprovado ? "✅ APROVADO PARA PUBLICAR" : "🎬 VÍDEO PRONTO EM FULL HD"}
                  </span>
                  <span style={{ color: "#94a3b8", fontSize: "0.82rem" }}>
                    Versão {p.revisao} · {p.cenas.length} cenas · {p.duracao}s · {p.formato}
                  </span>
                </div>
                <h2 style={{ margin: "0.2rem 0", fontSize: "1.5rem", color: "#f8fafc", fontWeight: 700 }}>
                  {p.titulo}
                </h2>
                <p style={{ margin: "0.4rem 0", color: "#cbd5e1", fontSize: "0.9rem", lineHeight: 1.45 }}>
                  {p.narracao}
                </p>
                <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.4rem" }}>
                  <span style={{ color: "#00f0ff", fontSize: "0.78rem", fontWeight: 600 }}>
                    {p.vozId ? "🎙️ Locução importada" : "Sem locução importada"}
                  </span>
                  <span style={{ color: "#00f0ff", fontSize: "0.78rem", fontWeight: 600 }}>
                    {p.trilha === "sem" ? "Sem trilha" : "🎵 Trilha configurada"}
                  </span>
                  <span style={{ color: "#00f0ff", fontSize: "0.78rem", fontWeight: 600 }}>
                    {p.edicao?.simularConstrucao ? "Construção ilustrativa no modelo 3D" : "Edição do projeto"}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
                <a
                  href={videoOficial || filmeVisivel || undefined}
                  download
                  style={{
                    background: "#00f0ff",
                    color: "#0f172a",
                    fontWeight: 700,
                    padding: "0.65rem 1.15rem",
                    borderRadius: "8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    textDecoration: "none",
                    fontSize: "0.9rem",
                  }}
                >
                  <Download size={18} /> Baixar Vídeo MP4 Oficial
                </a>
                <a
                  style={{
                    background: "#25d366",
                    color: "#fff",
                    fontWeight: 700,
                    padding: "0.65rem 1.15rem",
                    borderRadius: "8px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.45rem",
                    textDecoration: "none",
                    fontSize: "0.9rem",
                  }}
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `🏡 *${p.titulo}*\nConfira o novo vídeo cinematográfico oficial da Casa Nova Imóveis:\nhttps://casanova.kytto.com.br/plataforma/estudio-videos?projeto=${p.id}\n\nAgende sua visita: (65) 99902-5800 · CRECI J 6949`,
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Share2 size={18} /> Enviar no WhatsApp
                </a>
                {p.aprovado ? (
                  <button
                    type="button"
                    style={{
                      background: "rgba(16, 185, 129, 0.2)",
                      color: "#34d399",
                      border: "1px solid #10b981",
                      fontWeight: 700,
                      padding: "0.65rem 1rem",
                      borderRadius: "8px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                    }}
                    onClick={() => void desaprovarProjeto()}
                  >
                    <Check size={18} /> Filme Aprovado
                  </button>
                ) : (
                  <button
                    type="button"
                    style={{
                      background: "#10b981",
                      color: "#fff",
                      fontWeight: 700,
                      border: "none",
                      padding: "0.65rem 1.15rem",
                      borderRadius: "8px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.4rem",
                      cursor: "pointer",
                      fontSize: "0.9rem",
                    }}
                    onClick={() => void aprovarProjeto()}
                  >
                    <Check size={18} /> Aprovar Filme
                  </button>
                )}
              </div>
              <div style={{ borderTop: "1px solid rgba(255, 255, 255, 0.12)", paddingTop: "0.75rem" }}>
                <span
                  style={{
                    fontSize: "0.8rem",
                    color: "#94a3b8",
                    fontWeight: 600,
                    display: "block",
                    marginBottom: "0.45rem",
                  }}
                >
                  Alternar Entre os 4 Projetos Arquitetônicos 3D:
                </span>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  {[
                    { id: "fab1a000-0001-4000-8000-000000000001", rotulo: "🏡 1. Res. Fabiano" },
                    { id: "09b0b0f3-84cd-4c75-9bbd-c310e3c5cc03", rotulo: "🌿 2. Res. Léo Pastel" },
                    { id: "9a781c1a-0003-4000-8000-000000000003", rotulo: "💎 3. Res. Patrícia" },
                    { id: "0666c51c-d250-45c9-a014-9779da17ac01", rotulo: "🏰 4. Sobrado 3D" },
                  ].map((item) => {
                    const ativo =
                      selecionado === item.id || (selecionado && PROJETOS_OFICIAIS_MAP[selecionado]?.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setParams({ projeto: item.id });
                          setVideoOficial(null);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "8px",
                          fontSize: "0.8rem",
                          fontWeight: ativo ? 700 : 500,
                          background: ativo ? "#00f0ff" : "rgba(255, 255, 255, 0.08)",
                          color: ativo ? "#0f172a" : "#f1f5f9",
                          border: ativo ? "1px solid #00f0ff" : "1px solid rgba(255, 255, 255, 0.15)",
                          cursor: "pointer",
                        }}
                      >
                        {item.rotulo}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div style={{ borderTop: "1px solid rgba(255, 255, 255, 0.12)", paddingTop: "0.6rem" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "0.4rem",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  <span style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 600 }}>Navegar pelo vídeo</span>
                  <button
                    type="button"
                    onClick={() => {
                      const novoMudo = !cinemaMudo;
                      setCinemaMudo(novoMudo);
                      if (cinemaVideoRef.current) {
                        cinemaVideoRef.current.muted = novoMudo;
                        cinemaVideoRef.current.play().catch(() => {});
                      }
                    }}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "6px",
                      border: cinemaMudo ? "1px solid #00f0ff" : "1px solid #10b981",
                      background: cinemaMudo ? "rgba(0, 240, 255, 0.18)" : "rgba(16, 185, 129, 0.25)",
                      color: cinemaMudo ? "#00f0ff" : "#34d399",
                      fontWeight: 700,
                      fontSize: "0.75rem",
                      cursor: "pointer",
                    }}
                  >
                    {cinemaMudo ? "Ativar som" : "Silenciar"}
                  </button>
                </div>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  {[
                    { rotulo: "Início", fracao: 0 },
                    { rotulo: "25%", fracao: 0.25 },
                    { rotulo: "50%", fracao: 0.5 },
                    { rotulo: "75%", fracao: 0.75 },
                    { rotulo: "Encerramento", fracao: 1 },
                  ].map((c) => (
                    <button
                      key={c.rotulo}
                      type="button"
                      onClick={() => {
                        if (cinemaVideoRef.current) {
                          const duracao = cinemaVideoRef.current.duration;
                          if (!Number.isFinite(duracao)) return;
                          cinemaVideoRef.current.currentTime =
                            c.fracao === 1 ? Math.max(0, duracao - 4) : duracao * c.fracao;
                          cinemaVideoRef.current.play().catch(() => {});
                        }
                      }}
                      style={{
                        padding: "5px 9px",
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        borderRadius: "6px",
                        background: "rgba(56, 189, 248, 0.12)",
                        color: "#e0f2fe",
                        border: "1px solid rgba(56, 189, 248, 0.3)",
                        cursor: "pointer",
                      }}
                    >
                      {c.rotulo}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              <button
                type="button"
                disabled={!p.render?.arquivo}
                onClick={() => {
                  void agir("Abrindo o filme final…", verFilme);
                }}
              >
                <Play size={18} /> Assistir Vídeo Final
              </button>
              <div
                style={{
                  width: "242px",
                  height: "430px",
                  borderRadius: "14px",
                  overflow: "hidden",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 240, 255, 0.35)",
                  border: "2px solid #00f0ff",
                  background: "#000",
                  position: "relative",
                }}
              >
                {filmeVisivel ? (
                  <video
                    ref={cinemaVideoRef}
                    className="ev-result"
                    aria-label="Vídeo do projeto selecionado"
                    key={filmeVisivel || undefined}
                    src={filmeVisivel || undefined}
                    poster={videoOficial ? obterPosterAutomatico(videoOficial) : undefined}
                    controls
                    autoPlay
                    loop
                    muted={cinemaMudo}
                    playsInline
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  >
                    <track
                      kind="captions"
                      label="Legendas das cenas"
                      srcLang="pt-BR"
                      src={`data:text/vtt;charset=utf-8,${encodeURIComponent(`WEBVTT\n\n${(p.render?.legendas ?? "").replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2")}`)}`}
                    />
                  </video>
                ) : (
                  <p>O filme aparecerá após a exportação.</p>
                )}
              </div>
            </div>
          </div>
          <nav className="ev-workflow" aria-label="Etapas da criação">
            <a href="#ev-referencias">
              <b>01</b> Referências
            </a>
            <a href="#ev-cenas">
              <b>02</b> Direção e cenas
            </a>
            <a href="#ev-audio">
              <b>03</b> Áudio e marca
            </a>
            <a href="#ev-entrega">
              <b>04</b> Qualidade e entrega
            </a>
          </nav>
          <section className="ev-cinema" aria-labelledby="ev-cinema-titulo">
            <div>
              <p className="ev-eyebrow">DIREÇÃO ANTES DA GERAÇÃO</p>
              <h2 id="ev-cinema-titulo">Um filme pensado cena a cena.</h2>
              <p>
                Abra com a melhor vista, apresente os ambientes confirmados e feche com a sua marca. A ordem abaixo será
                respeitada.
              </p>
              <p className="ev-muted">
                Cinema preserva fotos por padrão, controla o ritmo e confere nitidez antes de produzir. No modo Nossa
                Casa, o movimento usa as suas imagens; a GPU pode criar movimento de câmera. A fidelidade arquitetônica
                precisa ser conferida no resultado.
              </p>
            </div>
            <div className="ev-cinema-actions">
              <strong>{p.edicao?.acabamento === "cinema" ? "Direção Cinema ativa" : "Edição de referência"}</strong>
              <span>
                {p.cenas.length} cenas · {p.duracao - 4}s de história + 4s de marca
              </span>
              <button type="button" onClick={() => editar(aplicarCinema(p))}>
                Preparar direção Cinema
              </button>
              {p.edicao?.acabamento === "cinema" && (
                <button type="button" onClick={() => editar({ edicao: { ...p.edicao!, acabamento: "referencia" } })}>
                  Voltar à edição de referência
                </button>
              )}
              <small>
                A preparação preserva seus textos e arquivos e desativa a geração ao importar e a simulação de obra.
                Revise antes de salvar.
              </small>
            </div>
          </section>
          <section
            className="ev-card"
            style={{
              border: "2px solid #00f0ff",
              background: "linear-gradient(135deg, rgba(0, 240, 255, 0.08) 0%, rgba(15, 23, 42, 0.8) 100%)",
              marginBottom: "1rem",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.6rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <Sparkles size={24} style={{ color: "#00f0ff" }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.05rem", fontWeight: 700, color: "#f8fafc" }}>
                    Assistente de Produção Automática IA · Casa Nova Imóveis
                  </h3>
                  <p style={{ margin: "2px 0 0 0", fontSize: "0.82rem", color: "#94a3b8" }}>
                    Crie o vídeo completo em 1 clique (roteiro emocional, locução neural humanizada, scanner laser e
                    legendas dinâmicas estilo karaoke):
                  </p>
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
              <button
                type="button"
                style={{
                  background: "#00f0ff",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={() => aplicarAutomacaoCompleta("fabiano")}
              >
                🏡 Aplicar Roteiro e Vídeo: Res. Fabiano (23s)
              </button>
              <button
                type="button"
                style={{
                  background: "#00f0ff",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={() => aplicarAutomacaoCompleta("leopastel")}
              >
                🌿 Aplicar Roteiro e Vídeo: Léo Pastel (20s)
              </button>
              <button
                type="button"
                style={{
                  background: "#00f0ff",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={() => aplicarAutomacaoCompleta("patricia")}
              >
                💎 Aplicar Roteiro e Vídeo: Res. Patrícia (21s)
              </button>
              <button
                type="button"
                style={{
                  background: "#00f0ff",
                  color: "#0f172a",
                  fontWeight: 700,
                  fontSize: "0.8rem",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "6px",
                  border: "none",
                  cursor: "pointer",
                }}
                onClick={() => aplicarAutomacaoCompleta("sobrado")}
              >
                🏰 Aplicar Roteiro e Vídeo: Sobrado 3D (23s)
              </button>
            </div>
          </section>
          <div className="ev-grid">
            <main className="ev-editor">
              <section className="ev-card">
                <div className="ev-section-title">
                  <h2>Direção do filme</h2>
                  <span>
                    {p.duracao}s · {p.cenas.length} cenas
                  </span>
                </div>
                <div className="ev-padrao">
                  <strong>Padrão Casa Nova · referências v2</strong>
                  <p>Imagens em destaque, movimentos suaves e encerramento com a nossa marca.</p>
                  <label>
                    Modo de produção
                    <select
                      value={p.edicao?.motor ?? "nossacasa"}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? false,
                            motor: e.target.value as "nossacasa" | "gpu",
                          },
                        })
                      }
                    >
                      <option value="nossacasa">
                        {caps?.producaoServidor
                          ? "Nossa Casa · processamento no servidor"
                          : "Nossa Casa · sem servidor GPU"}
                      </option>
                      <option value="gpu">GPU própria · tratamento e animação</option>
                    </select>
                  </label>
                  <p className="ev-muted">
                    {p.edicao?.motor === "gpu"
                      ? gpuPronta
                        ? caps?.producaoGpu
                          ? "O servidor trata as referências, anima as cenas e monta o filme completo com marca e áudio. Você pode fechar a página durante a produção."
                          : "A GPU configurada tratará as perspectivas e animará as cenas. Mantenha a aba aberta durante a montagem."
                        : "GPU aguardando configuração. Suas referências ficam salvas; o modo Nossa Casa permite gerar agora."
                      : caps?.producaoServidor
                        ? "Renderização e montagem no servidor. Após confirmar o envio, você pode fechar a aba e voltar para buscar os vídeos. O acabamento depende das referências e dos materiais enviados."
                        : "Renderização do modelo, edição e montagem no próprio Nossa Casa. Não exige servidor GPU nem créditos de geração; o acabamento depende das imagens e materiais enviados."}
                  </p>
                  {p.edicao?.motor === "gpu" && caps?.producaoGpu && (
                    <label className="ev-check">
                      <input
                        type="checkbox"
                        checked={p.edicao?.simularConstrucao ?? p.objetivo === "projeto"}
                        onChange={(e) =>
                          editar({
                            edicao: {
                              ...p.edicao,
                              padrao: p.edicao?.padrao ?? "livre",
                              legendas: p.edicao?.legendas ?? false,
                              simularConstrucao: e.target.checked,
                            },
                          })
                        }
                      />
                      Incluir simulação ilustrativa da construção até a casa pronta
                    </label>
                  )}
                  {caps?.producaoServidor && (
                    <p className="ev-muted">
                      Processador do servidor disponível. SKP, GLB, PDF, fotos e vídeos são preparados em segundo plano.
                      WhatsApp e Reels verticais entregam 23s e 47s. A construção 3D é ilustrativa e depende da
                      geometria enviada.
                    </p>
                  )}
                  {p.producaoServidor && (
                    <p role="status">
                      {p.producaoServidor.etapa} · {p.producaoServidor.progresso ?? 0}%
                      {p.producaoServidor.erro ? ` — ${p.producaoServidor.erro}` : ""}
                    </p>
                  )}
                  {p.producaoGpu && (
                    <p role="status">
                      {p.producaoGpu.etapa ?? "Produção GPU"} · {p.producaoGpu.progresso ?? 0}%
                      {p.producaoGpu.erro ? ` — ${p.producaoGpu.erro}` : ""}
                    </p>
                  )}
                  {p.edicao?.motor === "gpu" && (
                    <button
                      type="button"
                      disabled={
                        somenteSalvo ||
                        !gpuPronta ||
                        !p.cenas.length ||
                        !!(p.producaoGpu && !["pronto", "falhou"].includes(p.producaoGpu.estado))
                      }
                      onClick={() => agir("Preparando o filme com GPU…", async () => exportar(p))}
                    >
                      Gerar com GPU
                    </button>
                  )}
                  <label>
                    Modelo de edição & Canal
                    <select
                      value={p.edicao?.padrao ?? "livre"}
                      onChange={(e) => editar(aplicarPadrao(p, e.target.value as PadraoFilme))}
                    >
                      <option value="whatsapp">📱 WhatsApp · 23s (Otimizado ~6 MB para envio instantâneo)</option>
                      <option value="tiktok">🎵 TikTok · 30s (Vertical 9:16 com Legendas Karaoke)</option>
                      <option value="reels">📸 Instagram Reels · 47s (Full HD 1080x1920)</option>
                      <option value="post">🖼️ Instagram Feed & Post · 30s (1:1 Quadrado 1080x1080)</option>
                      <option value="horizontal">
                        📺 TV, YouTube & Apresentação · 60s (16:9 Widescreen 1920x1080)
                      </option>
                      <option value="tour-completo">🏡 Tour Comercial Completo · 60s (1 minuto · 6 a 8 cenas)</option>
                      <option value="super-tour">
                        🎬 Super Tour Arquitetônico · 120s (2 minutos · Apresentação Completa)
                      </option>
                      <option value="livre">Personalizado · 20 a 120 segundos</option>
                    </select>
                  </label>
                  <label>
                    Efeitos Especiais Visuais
                    <select
                      value={p.edicao?.efeitoVisual ?? "laser-scan"}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            efeitoVisual: e.target.value as
                              | "laser-scan"
                              | "glow-particulas"
                              | "cinema-elegante"
                              | "nenhum",
                          },
                        })
                      }
                    >
                      <option value="laser-scan">⚡ Laser Scan Neon 3D (Varredura com Linha Ciano Holográfica)</option>
                      <option value="glow-particulas">🌟 Glow & Partículas Arquitetônicas</option>
                      <option value="cinema-elegante">🏛️ Cinema Elegante & Vinheta Suave</option>
                      <option value="nenhum">Padrão Suave (Sem efeitos adicionais)</option>
                    </select>
                  </label>
                  <label className="ev-check">
                    <input
                      type="checkbox"
                      checked={p.edicao?.selosInfo ?? true}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            selosInfo: e.target.checked,
                          },
                        })
                      }
                    />
                    Exibir badges em Motion Graphics (Localização, Metragem e Cômodos)
                  </label>
                  <label className="ev-check">
                    <input
                      type="checkbox"
                      checked={p.edicao?.gerarAoImportar ?? true}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            gerarAoImportar: e.target.checked,
                          },
                        })
                      }
                    />
                    Gerar filme automaticamente ao concluir a importação
                  </label>
                  <p>Modelos 3D incluem construção ilustrativa e navegação pelas vistas disponíveis.</p>
                  <small>
                    {caps?.producaoServidor
                      ? "A produção ocorre no servidor; você pode fechar a aba após confirmar o envio."
                      : "Mantenha esta aba aberta até concluir."}{" "}
                    A montagem usa até cinco cenas no WhatsApp ou nove no Reels; seus originais continuam privados.
                  </small>
                  <small>
                    Aplicar um modelo ajusta duração, formato, movimentos e enquadramento. Confira os recortes; suas
                    mídias e textos são preservados.
                  </small>
                </div>
                <div className="ev-fields">
                  <label>
                    Nome do projeto
                    <input maxLength={100} value={p.titulo} onChange={(e) => editar({ titulo: e.target.value })} />
                  </label>
                  <label>
                    O que vamos apresentar?
                    <select
                      value={p.objetivo}
                      onChange={(e) => editar({ objetivo: e.target.value as Projeto["objetivo"] })}
                    >
                      <option value="projeto">Projeto e perspectivas</option>
                      <option value="obra">Evolução da obra</option>
                      <option value="imovel">Imóvel pronto</option>
                    </select>
                  </label>
                  <label>
                    Duração total
                    <select
                      value={p.duracao}
                      onChange={(e) =>
                        editar({
                          duracao: Number(e.target.value),
                          edicao: { ...p.edicao, padrao: "livre", legendas: p.edicao?.legendas ?? true },
                        })
                      }
                    >
                      {[20, 23, 25, 30, 45, 47, 60, 90, 120].map((s) => (
                        <option key={s} value={s}>
                          {s < 60 ? `${s} segundos` : `${s / 60} minuto${s > 60 ? "s" : ""}`}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Formato
                    <select
                      value={p.formato}
                      onChange={(e) =>
                        editar({
                          formato: e.target.value as Projeto["formato"],
                          edicao: { ...p.edicao, padrao: "livre", legendas: p.edicao?.legendas ?? true },
                        })
                      }
                    >
                      <option value="vertical">Vertical 9:16 · Instagram, Facebook, WhatsApp</option>
                      <option value="quadrado">Quadrado 1:1 · Feed</option>
                      <option value="horizontal">Horizontal 16:9 · Sites e vídeos</option>
                    </select>
                  </label>
                </div>
              </section>
              <section className="ev-card">
                <div className="ev-section-title">
                  <h2 id="ev-referencias">Referências do projeto</h2>
                  <span>Originais privados</span>
                </div>
                <div className="ev-drop">
                  <ImagePlus size={30} />
                  <strong>O filme começa com suas referências</strong>
                  <p>Fotos, perspectivas, plantas em PDF, SketchUp, clipes e áudio.</p>
                  <button
                    type="button"
                    disabled={!caps?.armazenamento || !!ocupado}
                    onClick={() => arquivo.current?.click()}
                  >
                    <Upload size={16} /> Importar arquivos
                  </button>
                  <label className="ev-button">
                    Importar vídeos finalizados
                    <input
                      type="file"
                      accept="video/mp4"
                      multiple
                      disabled={!!ocupado}
                      onChange={(e) => {
                        void importarFilmesProntos(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <input
                    ref={arquivo}
                    type="file"
                    hidden
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.pdf,.skp,.mp4,.mp3,.wav,.m4a,.glb"
                    onChange={(e) => {
                      importar(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <small>
                    Até 40 MB por arquivo. PDF: primeiras 12 páginas. SKP: geometria, materiais e câmeras; exporte
                    perspectivas para maior qualidade.
                  </small>
                </div>
                <div className="ev-assets">
                  {p.ativos.map((a) => (
                    <div key={a.id}>
                      {imagens[a.id] ? <img src={imagens[a.id]} alt="" loading="lazy" /> : <Film size={20} />}
                      <span>
                        {a.nome}
                        <small>
                          {a.tipo} · {(a.tamanho / 1024 / 1024).toFixed(1)} MB
                        </small>
                      </span>
                      {a.tipo === "video" && (
                        <button
                          type="button"
                          disabled={!!ocupado}
                          aria-label={`Baixar ${a.nome}`}
                          onClick={() =>
                            void agir("Abrindo vídeo para baixar…", async () =>
                              baixarBlob(await arquivoEstudio(p.id, `arquivos/${a.id}`), a.nome),
                            )
                          }
                        >
                          <Download size={14} />
                          Baixar vídeo
                        </button>
                      )}
                      {a.aviso && <small className="ev-asset-warning">{a.aviso}</small>}
                    </div>
                  ))}
                </div>
              </section>
              {p.ativos.some((a) => a.tipo === "modelo") && !sujo && (
                <Suspense fallback={<p>Abrindo ferramentas 3D…</p>}>
                  <EstudioModelo3D
                    ref={modeloAutomatico}
                    projeto={p}
                    atualizar={(d) => {
                      setP(d);
                      setSujo(false);
                      setCenaIdx(0);
                    }}
                    bloquear={(v) => setOcupado(v ? "Criando cenas a partir do modelo 3D…" : "")}
                  />
                </Suspense>
              )}
              <section className="ev-card">
                <div className="ev-section-title">
                  <h2 id="ev-cenas">Roteiro e cenas</h2>
                  <button
                    type="button"
                    disabled={!p.cenas.length || !!ocupado}
                    onClick={() => editar(sugerirRoteiro(p))}
                  >
                    <Sparkles size={16} /> Sugerir roteiro
                  </button>
                </div>
                <p className="ev-muted">
                  Edite as sugestões com os detalhes confirmados do projeto. Os últimos 4 segundos são reservadas ao
                  encerramento.
                </p>
                <div className="ev-timeline">
                  {p.cenas.map((c, i) => (
                    <button
                      type="button"
                      className={cenaIdx === i ? "selected" : ""}
                      key={c.id}
                      onClick={() => {
                        setCenaIdx(i);
                        setTocando(false);
                        setFilme(null);
                      }}
                    >
                      {imagens[c.ativoId] ? <img src={imagens[c.ativoId]} alt="" /> : <Film size={20} />}
                      <span>
                        {String(i + 1).padStart(2, "0")} · {tempos[i]!.duracao.toFixed(1)}s
                      </span>
                    </button>
                  ))}
                  {p.cenas.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCenaIdx(p.cenas.length);
                        setFilme(null);
                      }}
                    >
                      Marca
                      <br />
                      4s
                    </button>
                  )}
                </div>
                {cena && (
                  <div className="ev-scene">
                    <div className="ev-section-title">
                      <h3>Cena {cenaIdx + 1}</h3>
                      <div>
                        <button
                          type="button"
                          aria-label="Mover cena para antes"
                          disabled={cenaIdx === 0}
                          onClick={() => mover(cenaIdx, cenaIdx - 1)}
                        >
                          <ArrowUp size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Mover cena para depois"
                          disabled={cenaIdx === p.cenas.length - 1}
                          onClick={() => mover(cenaIdx, cenaIdx + 1)}
                        >
                          <ArrowDown size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Remover cena"
                          onClick={() => {
                            editar({ cenas: p.cenas.filter((c) => c.id !== cena.id) });
                            setCenaIdx(0);
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <label>
                      Imagem ou clipe
                      <select
                        value={cena.ativoId}
                        onChange={(e) =>
                          editar({
                            cenas: p.cenas.map((c) => (c.id === cena.id ? { ...c, ativoId: e.target.value } : c)),
                          })
                        }
                      >
                        {p.ativos
                          .filter((a) => ["imagem", "video"].includes(a.tipo))
                          .map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.nome}
                            </option>
                          ))}
                      </select>
                    </label>
                    {p.edicao?.acabamento === "cinema" && (
                      <div className="ev-fields">
                        <label>
                          Ritmo da cena · {tempos[cenaIdx]?.duracao.toFixed(1)}s
                          <select
                            aria-label="Ritmo da cena"
                            value={cena.ritmo ?? "equilibrado"}
                            onChange={(e) =>
                              editar({
                                cenas: p.cenas.map((c) =>
                                  c.id === cena.id ? { ...c, ritmo: e.target.value as typeof c.ritmo } : c,
                                ),
                              })
                            }
                          >
                            <option value="breve">Breve · detalhe</option>
                            <option value="equilibrado">Equilibrado · apresentação</option>
                            <option value="destaque">Destaque · vista principal</option>
                          </select>
                        </label>
                        {p.edicao?.acabamento === "cinema" && (
                          <label>
                            Referência para a GPU
                            <select
                              aria-label="Tratamento da referência"
                              value={cena.tratamento ?? "preservar"}
                              onChange={(e) =>
                                editar({
                                  cenas: p.cenas.map((c) =>
                                    c.id === cena.id ? { ...c, tratamento: e.target.value as typeof c.tratamento } : c,
                                  ),
                                })
                              }
                            >
                              <option value="preservar">Preservar foto e materiais</option>
                              <option value="fotoreal">Tratar perspectiva em imagem fotográfica</option>
                            </select>
                          </label>
                        )}
                      </div>
                    )}
                    <label>
                      Legenda na tela
                      <input
                        maxLength={180}
                        value={cena.legenda}
                        onChange={(e) =>
                          editar({
                            cenas: p.cenas.map((c) => (c.id === cena.id ? { ...c, legenda: e.target.value } : c)),
                          })
                        }
                      />
                    </label>
                    <div className="ev-fields">
                      <label>
                        Movimento
                        <select
                          value={cena.movimento}
                          onChange={(e) =>
                            editar({
                              cenas: p.cenas.map((c) =>
                                c.id === cena.id ? { ...c, movimento: e.target.value as typeof c.movimento } : c,
                              ),
                            })
                          }
                        >
                          <option value="aproximar">Aproximação suave</option>
                          <option value="afastar">Afastamento suave</option>
                          <option value="panorama">Deslocamento lateral</option>
                          <option value="fixo">Câmera fixa</option>
                        </select>
                      </label>
                      <label>
                        Enquadramento
                        <select
                          value={cena.enquadramento}
                          onChange={(e) =>
                            editar({
                              cenas: p.cenas.map((c) =>
                                c.id === cena.id
                                  ? { ...c, enquadramento: e.target.value as typeof c.enquadramento }
                                  : c,
                              ),
                            })
                          }
                        >
                          <option value="inteiro">Mostrar imagem inteira</option>
                          <option value="preencher">Preencher com recorte</option>
                        </select>
                      </label>
                    </div>
                    <details>
                      <summary>
                        <Sparkles size={15} /> Animar esta imagem com IA ou melhorar o acabamento
                      </summary>
                      <p>
                        Escolha a ferramenta. Higgsfield cria clipes de 3 a 30 segundos; Google Veo cria clipes de 8
                        segundos. Motores próprios podem tratar perspectivas e animá-las com modelos abertos, quando o
                        servidor GPU estiver configurado. Cada cena pode usar uma ferramenta diferente.
                      </p>
                      <label>
                        Ferramenta de geração
                        <select
                          value={provedor}
                          onChange={(e) => {
                            setProvedor(e.target.value);
                            setConsentimento(false);
                          }}
                        >
                          {caps?.provedores.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.nome}
                              {v.configurado ? "" : " · configuração pendente"}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Direção da câmera e fidelidade
                        <textarea
                          maxLength={2500}
                          value={cena.prompt}
                          onChange={(e) =>
                            editar({
                              cenas: p.cenas.map((c) => (c.id === cena.id ? { ...c, prompt: e.target.value } : c)),
                            })
                          }
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          editar({
                            cenas: p.cenas.map((c) =>
                              c.id === cena.id
                                ? { ...c, prompt: direcaoVisualCasaNova(provedor === "comfyui_archviz") }
                                : c,
                            ),
                          })
                        }
                      >
                        Usar direção visual Casa Nova
                      </button>
                      <p className="ev-muted">
                        Perspectivas tratadas voltam à biblioteca do projeto. Selecione a nova imagem para revisá-la ou
                        animá-la. A geometria precisa ser conferida, mesmo quando houver controle de profundidade.
                      </p>
                      <label className="ev-check">
                        <input
                          type="checkbox"
                          checked={consentimento}
                          onChange={(e) => setConsentimento(e.target.checked)}
                        />{" "}
                        Autorizo enviar esta imagem ao provedor selecionado e consumir os créditos ou custos da conta
                        configurada.
                      </label>
                      <button
                        type="button"
                        disabled={
                          somenteSalvo ||
                          !caps?.provedores.find((v) => v.id === provedor)?.configurado ||
                          !consentimento ||
                          ativo?.tipo !== "imagem"
                        }
                        onClick={() =>
                          agir("Enviando ao provedor selecionado…", async () => {
                            setP(
                              await estudio<Projeto>(`/projetos/${p.id}/geracoes`, "POST", {
                                cenaId: cena.id,
                                provedor,
                                revisao: p.revisao,
                                confirmoEnvio: true,
                              }),
                            );
                          })
                        }
                      >
                        {provedor === "comfyui_archviz" ? "Tratar perspectiva com IA" : "Gerar clipe com IA"}
                      </button>
                      {!caps?.provedores.find((v) => v.id === provedor)?.configurado && (
                        <p>
                          A conexão desta ferramenta na plataforma está pendente. A conexão do assistente é separada.
                          Você pode usar a renderização do modelo 3D e a montagem com fotos agora.
                        </p>
                      )}
                    </details>
                  </div>
                )}
                <button
                  type="button"
                  disabled={p.cenas.length >= 30 || !p.ativos.some((a) => ["imagem", "video"].includes(a.tipo))}
                  onClick={() => {
                    const a = p.ativos.find((a) => ["imagem", "video"].includes(a.tipo))!;
                    editar({
                      cenas: [
                        ...p.cenas,
                        {
                          id: crypto.randomUUID(),
                          ativoId: a.id,
                          legenda: (p.confirmados ?? [])[p.cenas.length] ?? "",
                          movimento: "aproximar",
                          enquadramento: "inteiro",
                          prompt: "Preserve a geometria e os materiais do projeto. Movimento suave de câmera.",
                        },
                      ],
                    });
                    setCenaIdx(p.cenas.length);
                  }}
                >
                  <Plus size={16} /> Adicionar cena
                </button>
              </section>
              <section className="ev-card">
                <h2 id="ev-audio">Áudio e assinatura</h2>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "0.4rem",
                    flexWrap: "wrap",
                    gap: "0.4rem",
                  }}
                >
                  <label htmlFor="ev-texto-narracao" style={{ fontWeight: 600 }}>
                    Texto da narração
                  </label>
                  <div style={{ display: "flex", gap: "0.3rem", alignItems: "center", flexWrap: "wrap" }}>
                    <small style={{ color: "var(--p-muted)" }}>Roteiros rápidos:</small>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          titulo: "Do Terreno à Chave",
                          chamada: "Fale com nosso corretor: (65) 99902-5800",
                          narracao:
                            "Imagine a sua casa pronta aqui em Tangará da Serra. O lote dos seus sonhos com projeto exclusivo Casa Nova. Fachada contemporânea, acabamento de alto padrão e conforto para toda a família.",
                        })
                      }
                    >
                      🏡 Do Terreno à Chave
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          titulo: "Sobrado Alto Padrão",
                          chamada: "Agende sua visita: (65) 99902-5800",
                          narracao:
                            "O endereço definitivo do seu conforto em Tangará da Serra. Sobrado com arquitetura imponente, living integrado, suíte master e área gourmet completa. Agende sua visita com a Casa Nova.",
                        })
                      }
                    >
                      ✨ Sobrado Moderno
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          titulo: "Lote & Investimento",
                          chamada: "CRECI J 6949 · WhatsApp (65) 99902-5800",
                          narracao:
                            "Localização privilegiada e valorização garantida. Terreno pronto para construir com infraestrutura completa e condições especiais de financiamento em Tangará da Serra.",
                        })
                      }
                    >
                      📈 Lote & Investimento
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          ...aplicarPadrao(p, "post"),
                          titulo: "Destaque do Feed · Casa Nova",
                          chamada: "Consulte nossos corretores: (65) 99902-5800",
                          narracao:
                            "Conheça esta residência de alto padrão em Tangará da Serra. Design contemporâneo, acabamentos refinados e localização privilegiada. Entre em contato com a Casa Nova Imóveis.",
                        })
                      }
                    >
                      🖼️ Post Feed (30s)
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          ...aplicarPadrao(p, "horizontal"),
                          titulo: "Apresentação Widescreen · Casa Nova",
                          chamada: "Apresentação Exclusiva · Casa Nova Imóveis · CRECI J 6949",
                          narracao:
                            "Seja bem-vindo a uma apresentação exclusiva da Casa Nova Imóveis. Hoje convidamos você a contemplar uma das obras mais inspiradoras de Tangará da Serra. Da solidez da estrutura aos detalhes do acabamento, cada espaço foi idealizado para proporcionar uma experiência de vida inigualável. Agende uma visita com nossa equipe.",
                        })
                      }
                    >
                      📺 YouTube & TV (60s)
                    </button>
                    <button
                      type="button"
                      style={{ fontSize: "0.75rem", padding: "0.2rem 0.5rem" }}
                      onClick={() =>
                        editar({
                          titulo: "Super Tour · Casa dos Sonhos",
                          chamada: "Casa Nova Imóveis · CRECI J 6949 · WhatsApp (65) 99902-5800",
                          duracao: 76,
                          narracao:
                            "Todo grande sonho... começa com uma escolha. Aqui em Tangará da Serra... onde a tranquilidade encontra a valorização... surge o cenário perfeito para a vida que você sempre planejou. Mais do que uma arquitetura contemporânea e acabamentos nobres... este projeto foi desenhado para acolher memórias. A imponência do living com pé-direito duplo... a luz natural que abraça cada ambiente... e uma área gourmet completa para celebrar cada conquista ao lado de quem você ama. Na piscina privativa... o descanso merecido ao fim da tarde. Na suíte master... o aconchego do seu refúgio particular. Ao entardecer... a iluminação cênica transforma cada ângulo em uma verdadeira experiência. A sua história merece um novo capítulo. E ele começa agora. Casa Nova Imóveis. Conectando pessoas aos seus maiores sonhos em Tangará da Serra.",
                        })
                      }
                    >
                      🎬 Super Tour Completo (76s)
                    </button>
                  </div>
                </div>
                <textarea
                  id="ev-texto-narracao"
                  maxLength={5000}
                  rows={4}
                  value={p.narracao}
                  onChange={(e) => editar({ narracao: e.target.value })}
                />
                <div className="ev-fields">
                  <label>
                    Narração importada
                    <select value={p.vozId ?? ""} onChange={(e) => editar({ vozId: e.target.value || null })}>
                      <option value="">Sem locução</option>
                      {p.ativos
                        .filter((a) => a.tipo === "audio")
                        .map((a) => (
                          <option value={a.id} key={a.id}>
                            {a.nome}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Trilha sonora
                    <select value={p.trilha} onChange={(e) => editar({ trilha: e.target.value as Projeto["trilha"] })}>
                      <option value="original">Trilha instrumental original</option>
                      <option value="arquivo">Áudio importado com licença</option>
                      <option value="sem">Sem música</option>
                    </select>
                  </label>
                  {p.trilha === "arquivo" && (
                    <label>
                      Arquivo da trilha
                      <select value={p.musicaId ?? ""} onChange={(e) => editar({ musicaId: e.target.value || null })}>
                        <option value="">Selecione o áudio</option>
                        {p.ativos
                          .filter((a) => a.tipo === "audio")
                          .map((a) => (
                            <option value={a.id} key={a.id}>
                              {a.nome}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Volume da música · {Math.round(p.volumeMusica * 100)}%
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={p.volumeMusica}
                      onChange={(e) => editar({ volumeMusica: Number(e.target.value) })}
                    />
                  </label>
                </div>
                <label className="ev-check">
                  <input
                    type="checkbox"
                    checked={p.edicao?.legendas ?? true}
                    onChange={(e) =>
                      editar({
                        edicao: { ...p.edicao, padrao: p.edicao?.padrao ?? "livre", legendas: e.target.checked },
                      })
                    }
                  />
                  Mostrar legendas sobre as imagens
                </label>
                {p.edicao?.legendas !== false && (
                  <label style={{ marginTop: "0.3rem" }}>
                    Estilo de Legenda (Remotion / Viral)
                    <select
                      value={p.edicao?.estiloLegenda ?? "karaoke"}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            estiloLegenda: e.target.value as "karaoke" | "cinema" | "padrao",
                          },
                        })
                      }
                    >
                      <option value="karaoke">✨ Karaoke Dinâmico (Destaque palavra a palavra · TikTok/Reels)</option>
                      <option value="cinema">🎬 Cinema Clássico (Degradê inferior suave)</option>
                    </select>
                  </label>
                )}
                <label>
                  Chamada de encerramento
                  <input maxLength={140} value={p.chamada} onChange={(e) => editar({ chamada: e.target.value })} />
                </label>
                <label>
                  Itens confirmados no projeto (um por linha)
                  <textarea
                    rows={4}
                    maxLength={2400}
                    placeholder={"Ex.: Piscina\nRipado de madeira na fachada\nPele de vidro na entrada"}
                    value={(p.confirmados ?? []).join("\n")}
                    onChange={(e) =>
                      editar({
                        confirmados: e.target.value
                          .split("\n")
                          .map((l) => l.trim())
                          .filter((l) => l.length >= 2)
                          .slice(0, 40),
                      })
                    }
                  />
                </label>
                <p className="ev-muted">
                  Só entra em legenda, narração ou prompt o que está no modelo enviado ou na ficha do imóvel. Cômodos,
                  áreas e itens não confirmados são recusados ao salvar.
                </p>
                <label className="ev-check">
                  <input
                    type="checkbox"
                    disabled={p.objetivo === "projeto"}
                    checked={p.ilustrativo}
                    onChange={(e) => editar({ ilustrativo: e.target.checked })}
                  />{" "}
                  Identificar cenas como perspectiva ilustrativa
                </label>
                <p className="ev-muted">
                  Logo, cores, contato e CRECI seguem o cadastro da {marca.marca.nomeCurto}. Áudio original dos clipes
                  não entra na montagem; selecione a locução e a trilha aqui.
                </p>
              </section>
              <Suspense fallback={<p>Abrindo publicação nas redes…</p>}>
                <EstudioRedes projeto={p} />
              </Suspense>
              <section className="ev-card">
                <h2>
                  <MessageSquare size={18} /> Cocriação com a equipe
                </h2>
                <p className="ev-muted">
                  Pessoas autorizadas da mesma empresa podem abrir este projeto, editar o roteiro e comentar. Reabra a
                  versão atual para receber alterações de colegas.
                </p>
                {p.comentarios.map((c) => (
                  <blockquote key={c.id}>
                    <p>{c.texto}</p>
                    <small>
                      {c.autorId} · {new Date(c.em).toLocaleString("pt-BR")}
                    </small>
                  </blockquote>
                ))}
                <label>
                  Comentário
                  <textarea maxLength={2000} value={comentario} onChange={(e) => setComentario(e.target.value)} />
                </label>
                <button
                  type="button"
                  disabled={!comentario.trim() || somenteSalvo}
                  onClick={() =>
                    agir("Salvando comentário…", async () => {
                      setP(await estudio<Projeto>(`/projetos/${p.id}/comentarios`, "POST", { texto: comentario }));
                      setComentario("");
                    })
                  }
                >
                  Adicionar comentário
                </button>
                <button
                  type="button"
                  disabled={!!ocupado || sujo || comentarioPendente}
                  onClick={() =>
                    agir("Atualizando versão…", async () => {
                      setP(await estudio<Projeto>(`/projetos/${p.id}`));
                      setFilme(null);
                      setQualidade([]);
                      setCenaIdx(0);
                    })
                  }
                >
                  Reabrir versão atual
                </button>
              </section>
            </main>
            <aside className="ev-output">
              <section className="ev-preview-card">
                <div className="ev-section-title">
                  <h2>Prévia de composição</h2>
                  <span>{p.formato === "vertical" ? "9:16" : p.formato === "quadrado" ? "1:1" : "16:9"}</span>
                </div>
                <div
                  style={{
                    marginBottom: "0.6rem",
                    borderBottom: "1px solid rgba(255,255,255,0.1)",
                    paddingBottom: "0.5rem",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: "#00f0ff",
                      marginBottom: "0.35rem",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                    }}
                  >
                    Projetos 3D Tangará da Serra (Anexos SKP):
                  </div>
                  <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      style={{
                        fontSize: "0.74rem",
                        padding: "0.3rem 0.55rem",
                        borderRadius: "6px",
                        fontWeight: 600,
                        background:
                          videoOficial === "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4"
                            ? "#00f0ff"
                            : "#1e293b",
                        color:
                          videoOficial === "/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4"
                            ? "#0f172a"
                            : "#f8fafc",
                        border: "1px solid rgba(0, 240, 255, 0.4)",
                      }}
                      onClick={() => setVideoOficial("/videos/CasaNova_Projeto1_Residencial_Fabiano_WhatsApp_23s.mp4")}
                    >
                      🏡 1. Res. Fabiano (23s · Voz Masc)
                    </button>
                    <button
                      type="button"
                      style={{
                        fontSize: "0.74rem",
                        padding: "0.3rem 0.55rem",
                        borderRadius: "6px",
                        fontWeight: 600,
                        background:
                          videoOficial === "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4"
                            ? "#00f0ff"
                            : "#1e293b",
                        color:
                          videoOficial === "/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4"
                            ? "#0f172a"
                            : "#f8fafc",
                        border: "1px solid rgba(0, 240, 255, 0.4)",
                      }}
                      onClick={() =>
                        setVideoOficial("/videos/CasaNova_Projeto2_Residencial_Leo_Pastel_WhatsApp_20s.mp4")
                      }
                    >
                      🏡 2. Res. Léo Pastel (20s · Voz Fem)
                    </button>
                    <button
                      type="button"
                      style={{
                        fontSize: "0.74rem",
                        padding: "0.3rem 0.55rem",
                        borderRadius: "6px",
                        fontWeight: 600,
                        background:
                          videoOficial === "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4"
                            ? "#00f0ff"
                            : "#1e293b",
                        color:
                          videoOficial === "/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4"
                            ? "#0f172a"
                            : "#f8fafc",
                        border: "1px solid rgba(0, 240, 255, 0.4)",
                      }}
                      onClick={() => setVideoOficial("/videos/CasaNova_Projeto3_Residencial_Patricia_WhatsApp_21s.mp4")}
                    >
                      🏡 3. Res. Patrícia (21s · Voz Fem)
                    </button>
                    <button
                      type="button"
                      style={{
                        fontSize: "0.74rem",
                        padding: "0.3rem 0.55rem",
                        borderRadius: "6px",
                        fontWeight: 600,
                        background:
                          videoOficial === "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4"
                            ? "#00f0ff"
                            : "#1e293b",
                        color:
                          videoOficial === "/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4"
                            ? "#0f172a"
                            : "#f8fafc",
                        border: "1px solid rgba(0, 240, 255, 0.4)",
                      }}
                      onClick={() =>
                        setVideoOficial("/videos/CasaNova_Projeto4_Sobrado_Contemporaneo_WhatsApp_23s.mp4")
                      }
                    >
                      🏡 4. Sobrado 3D (23s · Voz Masc)
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                  <button
                    type="button"
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.3rem 0.6rem",
                      background: videoOficial === "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4" ? "#00f0ff" : "",
                      color: videoOficial === "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4" ? "#0f172a" : "",
                    }}
                    onClick={() => setVideoOficial("/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4")}
                  >
                    🎬 WhatsApp 23s (3D)
                  </button>
                  <button
                    type="button"
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.3rem 0.6rem",
                      background:
                        videoOficial === "/videos/CasaNova_Novo_Video_Multicanal_EfeitosEspeciais_76s.mp4"
                          ? "#00f0ff"
                          : "",
                      color:
                        videoOficial === "/videos/CasaNova_Novo_Video_Multicanal_EfeitosEspeciais_76s.mp4"
                          ? "#0f172a"
                          : "",
                    }}
                    onClick={() => setVideoOficial("/videos/CasaNova_Novo_Video_Multicanal_EfeitosEspeciais_76s.mp4")}
                  >
                    ⚡ Super Tour 76s
                  </button>
                  <button
                    type="button"
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.3rem 0.6rem",
                      background: videoOficial === "/videos/CasaNova_Instagram_Post_Feed_1x1.mp4" ? "#00f0ff" : "",
                      color: videoOficial === "/videos/CasaNova_Instagram_Post_Feed_1x1.mp4" ? "#0f172a" : "",
                    }}
                    onClick={() => setVideoOficial("/videos/CasaNova_Instagram_Post_Feed_1x1.mp4")}
                  >
                    🖼️ Feed 1:1
                  </button>
                  <button
                    type="button"
                    style={{
                      fontSize: "0.75rem",
                      padding: "0.3rem 0.6rem",
                      background: videoOficial === "/videos/CasaNova_YouTube_Apresentacao_16x9.mp4" ? "#00f0ff" : "",
                      color: videoOficial === "/videos/CasaNova_YouTube_Apresentacao_16x9.mp4" ? "#0f172a" : "",
                    }}
                    onClick={() => setVideoOficial("/videos/CasaNova_YouTube_Apresentacao_16x9.mp4")}
                  >
                    📺 TV 16:9
                  </button>
                  {(videoOficial || filmeVisivel) && (
                    <button
                      type="button"
                      style={{
                        fontSize: "0.75rem",
                        padding: "0.3rem 0.6rem",
                        background: "transparent",
                        color: "var(--p-muted)",
                      }}
                      onClick={() => {
                        setVideoOficial(null);
                        setFilme(null);
                      }}
                    >
                      Voltar à prévia
                    </button>
                  )}
                </div>
                {filmeVisivel ? (
                  <p>O filme final está no player no início da página.</p>
                ) : (
                  <div
                    className={`ev-preview ${p.formato} ${final ? "ev-final" : ""}`}
                    style={{ backgroundColor: marca.marca.cores.primaria }}
                  >
                    {imagens[cena?.ativoId ?? ""] && !final && (
                      <img
                        className="ev-frame"
                        style={{ objectFit: cena?.enquadramento === "preencher" ? "cover" : "contain" }}
                        src={imagens[cena?.ativoId ?? ""]}
                        alt="Composição da cena selecionada"
                      />
                    )}
                    {!final && (
                      <div
                        style={{
                          position: "absolute",
                          inset: 0,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "rgba(15,23,42,0.8)",
                          padding: "1rem",
                          zIndex: 5,
                          gap: "0.8rem",
                        }}
                      >
                        <span style={{ color: "#00f0ff", fontWeight: 700, fontSize: "0.95rem" }}>
                          🎬 Vídeo Oficial Arquitetônico Pronto
                        </span>
                        <button
                          type="button"
                          style={{
                            background: "#00f0ff",
                            color: "#0f172a",
                            border: "none",
                            borderRadius: "6px",
                            padding: "0.5rem 1rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            fontSize: "0.85rem",
                          }}
                          onClick={() => setVideoOficial(identificarVideoAutomatico(p, selecionado))}
                        >
                          ▶ Assistir em Full HD
                        </button>
                      </div>
                    )}
                    {marca.marca.logoClaroUrl && (
                      <img className="ev-logo" src={marca.marca.logoClaroUrl} alt={marca.marca.nomeCurto} />
                    )}
                    <div className="ev-caption" hidden={!final && p.edicao?.legendas === false}>
                      {final ? p.chamada : (cena?.legenda ?? "Importe suas referências")}
                    </div>
                    {final ? (
                      <div className="ev-final-contact">
                        {(marca.contatos.whatsappVendas || marca.contatos.telefoneFixo) && (
                          <>
                            <small>
                              {marca.contatos.whatsappVendas
                                ? "Fale com a nossa equipe no WhatsApp"
                                : "Fale com a nossa equipe"}
                            </small>
                            <strong
                              style={{ backgroundColor: marca.marca.cores.destaque, color: marca.marca.cores.primaria }}
                            >
                              {formatarContato(marca.contatos.whatsappVendas ?? marca.contatos.telefoneFixo ?? "")}
                            </strong>
                          </>
                        )}
                        <small>
                          {new URL(marca.urlPublica).hostname} · {marca.marca.creci}
                        </small>
                      </div>
                    ) : (
                      p.ilustrativo && <small className="ev-ilustrativo">Imagens ilustrativas do projeto</small>
                    )}
                  </div>
                )}
                {videoOficial && (
                  <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
                    <a
                      href={videoOficial}
                      download
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.3rem",
                        padding: "0.4rem 0.75rem",
                        background: "#00f0ff",
                        color: "#0f172a",
                        borderRadius: "6px",
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        textDecoration: "none",
                      }}
                    >
                      ⬇️ Baixar Vídeo MP4 Oficial
                    </a>
                    <button
                      type="button"
                      style={{ fontSize: "0.78rem", padding: "0.4rem 0.75rem" }}
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.origin + videoOficial);
                        setAviso("Link direto do vídeo copiado!");
                      }}
                    >
                      🔗 Copiar Link Direto
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  disabled={!p.cenas.length}
                  onClick={() => {
                    setFilme(null);
                    setTocando((v) => !v);
                  }}
                >
                  {tocando ? <Pause size={16} /> : <Play size={16} />}
                  {tocando ? "Pausar sequência" : "Percorrer cenas"}
                </button>
                <p className="ev-muted">
                  A prévia mostra a composição. Movimento, transições e áudio são aplicados ao exportar.
                </p>
              </section>
              <section className="ev-card ev-export">
                <h2 id="ev-entrega">Pronto para ganhar o mundo.</h2>
                <p>MP4 · H.264 + AAC · Full HD · 30 fps</p>
                {p.edicao?.acabamento === "cinema" && (
                  <p className="ev-muted">
                    No modo Cinema, ampliação excessiva, repetição de clipes e cenas fora de 1–8 segundos interrompem a
                    produção para revisão. Compare o filme final com as referências antes de publicar.
                  </p>
                )}
                <button
                  type="button"
                  disabled={somenteSalvo || !p.cenas.length}
                  onClick={() =>
                    agir("Conferindo as mídias do filme…", async () => {
                      const { revisarQualidade } = await import("../lib/estudio-qualidade");
                      setQualidade(await revisarQualidade(p));
                      setAviso("Revisão de qualidade concluída. Confira os resultados antes de exportar.");
                    })
                  }
                >
                  Revisar qualidade das cenas
                </button>
                {qualidade.length > 0 && (
                  <div className="ev-quality" aria-live="polite">
                    <h3>Revisão das fontes</h3>
                    {qualidade.map((r, i) => (
                      <div key={r.id}>
                        <strong>
                          Cena {i + 1} · {r.nome}
                        </strong>
                        <small>
                          {r.fonte.largura} × {r.fonte.altura}
                          {r.fonte.fps ? ` · ${r.fonte.fps.toFixed(0)} fps` : ""}
                        </small>
                        {r.avisos.length ? (
                          r.avisos.map((a) => <p key={a.codigo}>{a.texto}</p>)
                        ) : (
                          <p>Resolução compatível com este enquadramento.</p>
                        )}
                      </div>
                    ))}
                    <p>
                      A qualidade final também depende dos materiais, da luz e da fidelidade da origem. Exportar em Full
                      HD não transforma uma miniatura em imagem detalhada.
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  className="ev-primary"
                  disabled={
                    somenteSalvo ||
                    !p.cenas.length ||
                    !caps?.armazenamento ||
                    (p.render?.estado === "renderizando" && Date.parse(p.render.iniciadoEm) > Date.now() - 1200000)
                  }
                  onClick={() => agir("Compondo o filme em Full HD. Mantenha esta página aberta…", () => exportar(p))}
                >
                  <Clapperboard size={18} /> Exportar filme
                </button>
                {sujo && <p>Salve as alterações antes de exportar ou gerar cenas.</p>}
                {p.render && (
                  <p>
                    Última exportação: {p.render.estado} · versão {p.render.revisao}
                    {sujo ? " · há alterações não salvas" : ""}
                    {p.render.revisao !== p.revisao ? " · roteiro alterado desde esta exportação" : ""}
                  </p>
                )}
                {p.render?.erro && <p role="alert">{p.render.erro}</p>}
                {p.render?.estado === "pronto" && (
                  <>
                    <button type="button" disabled={!!ocupado} onClick={() => agir("Carregando filme…", verFilme)}>
                      <Play size={16} /> Revisar última exportação
                    </button>
                    <button
                      type="button"
                      disabled={!!ocupado}
                      onClick={() => agir("Preparando download…", baixarFilme)}
                    >
                      <Download size={16} /> Baixar MP4
                    </button>
                    <div
                      style={{
                        borderTop: "1px solid var(--p-borda, #e2e8f0)",
                        paddingTop: "0.75rem",
                        marginTop: "0.5rem",
                        width: "100%",
                      }}
                    >
                      <small style={{ fontWeight: 600, display: "block", marginBottom: "0.5rem" }}>
                        Envio e Redes Sociais:
                      </small>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                        <button
                          type="button"
                          onClick={() => {
                            const texto = `🏡 *${p.titulo}*\n${p.chamada || "Confira este projeto exclusivo da Casa Nova Imóveis em Tangará da Serra."}\n${linhaContatoRedes}\n🌐 casanova.kytto.com.br`;
                            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`, "_blank");
                          }}
                          title="Enviar pelo WhatsApp para clientes e grupos"
                        >
                          <Share2 size={15} /> Compartilhar no WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const legenda = `✨ ${p.titulo}\n${p.chamada || "Seu sonho tem endereço."}\n\n📍 Tangará da Serra - MT${linhaContatoRedes}\nCRECI J 6949\n\n#CasaNovaImoveis #ImoveisTangara #TangaraDaSerra #ReelsImobiliario #CasaDosSonhos`;
                            navigator.clipboard?.writeText(legenda);
                            setAviso("Legenda e hashtags do Instagram copiadas para a área de transferência!");
                          }}
                          title="Copiar legenda e hashtags para Instagram Reels"
                        >
                          📸 Copiar Legenda Instagram Reels
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const tags = `${p.titulo} 🏡 #tangarádaserra #matogrosso #construção #casadossonhos #tourvirtual #imobiliaria`;
                            navigator.clipboard?.writeText(tags);
                            setAviso("Roteiro e tags do TikTok copiados para a área de transferência!");
                          }}
                          title="Copiar tags para o TikTok"
                        >
                          🎵 Copiar Tags TikTok
                        </button>
                      </div>
                    </div>
                  </>
                )}
                <button
                  type="button"
                  disabled={!!ocupado || sujo}
                  onClick={() =>
                    agir("Preparando legendas…", async () =>
                      baixarBlob(await arquivoEstudio(p.id, "legendas"), "legendas.srt"),
                    )
                  }
                >
                  <Download size={16} /> Baixar legendas SRT
                </button>
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() =>
                    baixarBlob(new Blob([p.narracao], { type: "text/plain;charset=utf-8" }), "narracao.txt")
                  }
                >
                  <Download size={16} /> Baixar texto da narração
                </button>
                <small>Baixe uma versão para cada formato. A publicação nos canais é feita após sua revisão.</small>
              </section>
              {p.geracoes.length > 0 && (
                <section className="ev-card">
                  <h2>Gerações com IA</h2>
                  {p.geracoes.map((g) => (
                    <div className="ev-generation" key={g.id}>
                      <strong>
                        {g.estado} · {g.provedor ?? "higgsfield"}
                      </strong>
                      <small>{new Date(g.em).toLocaleString("pt-BR")}</small>
                      {g.estado === "incerto" && (
                        <p>
                          Resposta não confirmada. Confira sua conta no provedor antes de repetir, para evitar cobrança
                          duplicada.
                        </p>
                      )}
                      {g.requestId && !["completed", "failed", "nsfw", "canceled"].includes(g.estado) && (
                        <>
                          <button
                            type="button"
                            disabled={!!ocupado || sujo}
                            onClick={() =>
                              agir("Consultando geração…", async () => {
                                setP(
                                  await estudio<Projeto>(`/projetos/${p.id}/geracoes/${g.id}/consultar`, "POST", {}),
                                );
                              })
                            }
                          >
                            Consultar e importar resultado
                          </button>
                          <button
                            type="button"
                            disabled={
                              !!ocupado ||
                              sujo ||
                              !caps?.provedores.find((v) => v.id === (g.provedor ?? "higgsfield"))?.cancelavel
                            }
                            onClick={() =>
                              agir("Solicitando cancelamento…", async () => {
                                setP(await estudio<Projeto>(`/projetos/${p.id}/geracoes/${g.id}/cancelar`, "POST", {}));
                              })
                            }
                          >
                            Cancelar no provedor
                          </button>
                        </>
                      )}
                      {g.estado === "completed" && <p>Clipe importado. Selecione-o na mídia da cena para usá-lo.</p>}
                    </div>
                  ))}
                </section>
              )}
              <section className="ev-card" style={{ borderLeft: "4px solid #38bdf8" }}>
                <h2 style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <Sparkles size={18} style={{ color: "#38bdf8" }} /> Motores Open Source & Repositórios Git
                </h2>
                <p className="ev-muted" style={{ fontSize: "0.85rem" }}>
                  Tecnologias públicas integradas no fluxo cinematográfico da Casa Nova:
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginTop: "0.5rem" }}>
                  <div
                    style={{
                      padding: "0.5rem",
                      borderRadius: "6px",
                      background: "var(--p-fundo-cartao, #f8fafc)",
                      border: "1px solid var(--p-borda, #e2e8f0)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.85rem" }}>Depth-Anything-V2</strong>
                      <a
                        href="https://github.com/DepthAnything/Depth-Anything-V2"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.75rem", color: "#0284c7" }}
                      >
                        GitHub ↗
                      </a>
                    </div>
                    <small style={{ color: "var(--p-muted)", display: "block" }}>
                      Parallax 3D e mapa de profundidade monocular para voos de câmera sobre fotos de lotes e fachadas.
                    </small>
                  </div>
                  <div
                    style={{
                      padding: "0.5rem",
                      borderRadius: "6px",
                      background: "var(--p-fundo-cartao, #f8fafc)",
                      border: "1px solid var(--p-borda, #e2e8f0)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.85rem" }}>Remotion Captions Kit</strong>
                      <a
                        href="https://github.com/Fats403/remotion-captions-kit"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.75rem", color: "#0284c7" }}
                      >
                        GitHub ↗
                      </a>
                    </div>
                    <small style={{ color: "var(--p-muted)", display: "block" }}>
                      Legendas cinéticas com destaque dinâmico palavra por palavra (efeito karaoke viral para TikTok e
                      Reels).
                    </small>
                  </div>
                  <div
                    style={{
                      padding: "0.5rem",
                      borderRadius: "6px",
                      background: "var(--p-fundo-cartao, #f8fafc)",
                      border: "1px solid var(--p-borda, #e2e8f0)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.85rem" }}>Kokoro-82M ONNX & Edge-TTS</strong>
                      <a
                        href="https://github.com/thewh1teagle/kokoro-onnx"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.75rem", color: "#0284c7" }}
                      >
                        GitHub ↗
                      </a>
                    </div>
                    <small style={{ color: "var(--p-muted)", display: "block" }}>
                      Síntese neural ultrarrápida de vozes masculina e feminina pt-BR sem custo de nuvem.
                    </small>
                  </div>
                  <div
                    style={{
                      padding: "0.5rem",
                      borderRadius: "6px",
                      background: "var(--p-fundo-cartao, #f8fafc)",
                      border: "1px solid var(--p-borda, #e2e8f0)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.85rem" }}>OpenSKP & WebGL</strong>
                      <a
                        href="https://github.com/topics/sketchup"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.75rem", color: "#0284c7" }}
                      >
                        GitHub ↗
                      </a>
                    </div>
                    <small style={{ color: "var(--p-muted)", display: "block" }}>
                      Leitura e extração direta de câmeras e perspectivas de arquivos SketchUp (.skp).
                    </small>
                  </div>
                  <div
                    style={{
                      padding: "0.5rem",
                      borderRadius: "6px",
                      background: "var(--p-fundo-cartao, #f8fafc)",
                      border: "1px solid var(--p-borda, #e2e8f0)",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ fontSize: "0.85rem" }}>ComfyUI ArchAI Workflows</strong>
                      <a
                        href="https://github.com/amir84ferdos/ComfyUI-ArchAi3d-Qwen"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ fontSize: "0.75rem", color: "#0284c7" }}
                      >
                        GitHub ↗
                      </a>
                    </div>
                    <small style={{ color: "var(--p-muted)", display: "block" }}>
                      Workflows abertos para transição dia/noite e virtual staging de projetos imobiliários.
                    </small>
                  </div>
                </div>
              </section>
            </aside>
          </div>
        </fieldset>
      )}
    </div>
  );
}
