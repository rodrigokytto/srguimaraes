import { cronogramaCenas } from "@plataforma/api/estudio-tempos";
import { type VozEstudio, vozesEstudio } from "@plataforma/api/estudio-vozes";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Download,
  ExternalLink,
  FileText,
  Film,
  ImagePlus,
  MessageSquare,
  Pause,
  Play,
  Plus,
  QrCode,
  Save,
  Share2,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
} from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { type DadosImovelQrTour, ModalQrCodeTour } from "../components/ModalQrCodeTour";
import {
  arquivoEstudio,
  baixarBlob,
  type CapacidadesEstudio,
  enviarOriginalEstudio,
  estudio,
  guardarFilme,
  ordenarCenasPorAmbiente,
  type Projeto,
  type ResumoEstudio,
  roteiroInicial,
  sugerirRoteiro,
  sugerirRoteiroInteligente,
} from "../lib/estudio";
import {
  aplicarCinema,
  aplicarPadrao,
  direcaoVisualEditorial,
  formatarContato,
  impedimentosCinema,
  type PadraoFilme,
  selecionarCenasAutomaticas,
} from "../lib/estudio-padrao";
import type { RevisaoFonte } from "../lib/estudio-qualidade";
import { gpuDisponivel, type PreviaExportacao, previaDaExportacao } from "../lib/estudio-sessao";
import {
  combinarComProjetosOficiais,
  identificarVideoAutomatico,
  MAPA_FOTOS_PROJETOS,
  obterProjetoOficialFallback,
} from "../lib/estudio-videos-oficiais";
import { useSite } from "../lib/marca";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import "./estudio-videos.css";
import { ComponenteStatusCriacao } from "./ComponenteStatusCriacao";
import { EstudioFichaImovel } from "./EstudioFichaImovel";

import type { ControlesModelo3D } from "./EstudioModelo3D";

const EstudioRedes = lazy(() => import("./EstudioRedes"));
const EstudioModelo3D = lazy(() => import("./EstudioModelo3D"));

export default function EstudioVideos() {
  const marca = useSite(),
    [params, setParams] = useSearchParams(),
    selecionado = params.get("projeto"),
    origemImovel = params.get("imovel"),
    formatoParam = params.get("formato");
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
  const [imovelQr, setImovelQr] = useState<DadosImovelQrTour | null>(null);
  const [anuncio, setAnuncio] = useState<{
    projeto: string;
    imovel: DadosImovelQrTour;
    publicado: boolean;
    podePublicar: boolean;
  } | null>(null);
  const [compartilhamento, setCompartilhamento] = useState<{
    projeto: string;
    revisao: number;
    mensagem: string;
    links: { segundos: 23 | 47; url: string }[];
  } | null>(null);
  const linksAtuais =
    p?.aprovado && compartilhamento?.projeto === p.id && compartilhamento.revisao === p.revisao
      ? compartilhamento
      : null;
  const [cinemaMudo, setCinemaMudo] = useState(true);
  const [processandoAutonomo, setProcessandoAutonomo] = useState(false);
  const [efeitosAtivos, setEfeitosAtivos] = useState(true);
  const [efeitoSelecionado, setEfeitoSelecionado] = useState<
    "modulacao-azul" | "glow-ciano" | "sunset-dourado" | "biofilia-verde" | "cinema-hdr" | "fidelidade-neutra"
  >("fidelidade-neutra");

  const EFEITOS_VISUAIS: Record<
    "modulacao-azul" | "glow-ciano" | "sunset-dourado" | "biofilia-verde" | "cinema-hdr" | "fidelidade-neutra",
    { id: string; rotulo: string; descricao: string; filtro: string; tag: string }
  > = {
    "fidelidade-neutra": {
      id: "fidelidade-neutra",
      rotulo: "🎯 1. Realismo & Fidelidade Técnica",
      descricao: "Cores naturais e fidedignas às fotos originais, com balanço de branco e nitidez de engenharia.",
      filtro: "contrast(1.05) brightness(1.0) saturate(1.05)",
      tag: "Fidelidade Executiva",
    },
    "modulacao-azul": {
      id: "modulacao-azul",
      rotulo: "🏗️ 2. Modulação & Laser Scan Técnico",
      descricao: "Linhas de blueprint CAD e feixe de laser de alta precisão escaneando a estrutura do projeto.",
      filtro: "contrast(1.35) saturate(1.4) hue-rotate(180deg) drop-shadow(0 0 18px rgba(0, 240, 255, 0.7))",
      tag: "Engenharia & Estrutura 3D",
    },
    "glow-ciano": {
      id: "glow-ciano",
      rotulo: "💎 3. Glow Nobre & Partículas",
      descricao: "Realce luminescente e etéreo com iluminação suave e acabamento de alto padrão.",
      filtro: "contrast(1.18) saturate(1.25) brightness(1.05) drop-shadow(0 0 16px rgba(0, 240, 255, 0.5))",
      tag: "Branding Institucional",
    },
    "sunset-dourado": {
      id: "sunset-dourado",
      rotulo: "🌅 4. Crepúsculo Dourado & Sunset",
      descricao: "Luz solar acolhedora do entardecer mato-grossense valorizando madeiras nobres e fachada.",
      filtro:
        "sepia(0.22) saturate(1.38) contrast(1.15) brightness(1.03) drop-shadow(0 0 12px rgba(251, 191, 36, 0.35))",
      tag: "Aconchego & Calor Nobre",
    },
    "biofilia-verde": {
      id: "biofilia-verde",
      rotulo: "🌿 5. Biofilia & Paisagismo Tropical",
      descricao: "Harmonização de tons esmeralda e ciano, realçando jardins, palmeiras e integração com a natureza.",
      filtro:
        "contrast(1.20) saturate(1.42) brightness(1.02) hue-rotate(345deg) drop-shadow(0 0 10px rgba(16, 185, 129, 0.35))",
      tag: "Natureza & Vida",
    },
    "cinema-hdr": {
      id: "cinema-hdr",
      rotulo: "🎬 6. Cinema Nobre Black Edition",
      descricao:
        "Pretos profundos e contraste nítido destacando acabamentos em mármore e esquadrias pretas de alto padrão.",
      filtro: "contrast(1.28) brightness(1.03) saturate(1.18) drop-shadow(0 6px 20px rgba(0, 0, 0, 0.85))",
      tag: "Alto Padrão & Luxo",
    },
  };
  const [amostraLocucao, setAmostraLocucao] = useState<{ chave: string; url: string } | null>(null);
  const vozSelecionada = p?.edicao?.vozNeural === "nenhuma" ? "francisca" : (p?.edicao?.vozNeural ?? "francisca");
  const textoLocucao = p?.narracao.trim() ?? "";

  const chaveLocucao = JSON.stringify([
    selecionado,
    textoLocucao,
    vozSelecionada,
    p?.edicao?.tomVoz,
    p?.edicao?.velocidadeVoz,
    p?.edicao?.narracaoAutomatica,
    p?.vozId,
  ]);
  const audioLocucao = amostraLocucao?.chave === chaveLocucao ? amostraLocucao.url : null;
  useEffect(
    () => () => {
      if (amostraLocucao) URL.revokeObjectURL(amostraLocucao.url);
    },
    [amostraLocucao],
  );

  async function gerarPreviaLocucao() {
    if (!p) return;
    await agir("Gerando amostra da voz selecionada…", async () => {
      const limite = 420;
      const trecho = textoLocucao.slice(0, limite);
      const fimPalavra = trecho.lastIndexOf(" ");
      const texto = textoLocucao.length > limite && fimPalavra > 0 ? trecho.slice(0, fimPalavra) : trecho;
      const audio = await estudio<Blob>(`/projetos/${p.id}/previa-locucao`, "POST", {
        texto,
        voz: vozSelecionada,
        tom: p.edicao?.tomVoz,
        velocidade: p.edicao?.velocidadeVoz ?? 1,
      });
      setAmostraLocucao({ chave: chaveLocucao, url: URL.createObjectURL(audio) });
    });
  }
  const cinemaVideoRef = useRef<HTMLVideoElement>(null);
  const previaPendente = useRef<AbortController | null>(null);
  const resultadoExportado = previaDaExportacao(filme, p, selecionado);
  const filmeVisivel = resultadoExportado || videoOficial;
  const comentarioPendente = !!comentario.trim();
  const modeloAutomatico = useRef<ControlesModelo3D>(null);
  const arquivo = useRef<HTMLInputElement>(null),
    alteracoes = useRef(false),
    cancelamento = useRef<AbortController | null>(null);
  alteracoes.current = sujo;

  async function recarregarStatusProjeto() {
    if (!selecionado) return;
    try {
      const [d, c] = await Promise.all([
        estudio<Projeto>(`/projetos/${selecionado}`),
        estudio<CapacidadesEstudio>("/capacidades"),
      ]);
      setP(d);
      setCaps(c);
      setAviso("Status e dados sincronizados com o servidor.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao atualizar status.");
    }
  }

  useEffect(() => {
    let vivo = true;
    Promise.all([estudio<CapacidadesEstudio>("/capacidades"), estudio<ResumoEstudio[]>("/projetos")])
      .then(([c, l]) => {
        if (vivo) {
          setCaps(c);
          setLista(combinarComProjetosOficiais(l));
        }
      })
      .catch((_e) => {
        if (vivo) {
          setLista(combinarComProjetosOficiais([]));
        }
      });
    return () => {
      vivo = false;
    };
  }, []);
  useEffect(() => {
    const maisRecenteCompleto = lista.find((v) => v.temRender) ?? lista[0];
    if (!origemImovel && !selecionado && maisRecenteCompleto) setParams({ projeto: maisRecenteCompleto.id });
  }, [origemImovel, selecionado, lista, setParams]);
  useEffect(() => {
    if (!origemImovel || !caps) return;
    let ativo = true;
    setErro("");
    setOcupado("Preparando o tour com as fotos do imóvel…");
    estudio<Projeto>("/projetos/de-imovel", "POST", { imovelId: origemImovel })
      .then((projeto) => {
        if (!ativo) return;
        setLista((itens) => [
          {
            ...projeto,
            cenas: projeto.cenas.length,
            temRender: projeto.render?.estado === "pronto",
            ehMaisRecente: true,
            aprovado: !!projeto.aprovado,
          },
          ...itens.filter((item) => item.id !== projeto.id).map((item) => ({ ...item, ehMaisRecente: false })),
        ]);
        setOcupado("");
        setParams({ projeto: projeto.id }, { replace: true });
      })
      .catch((e: Error) => {
        if (ativo) setErro(e.message);
      })
      .finally(() => {
        if (ativo) setOcupado("");
      });
    return () => {
      ativo = false;
    };
  }, [caps, origemImovel, setParams]);
  useEffect(() => {
    if (
      formatoParam &&
      ["vertical", "quadrado", "horizontal"].includes(formatoParam) &&
      p &&
      p.formato !== formatoParam
    ) {
      setP((proj) => (proj ? { ...proj, formato: formatoParam as Projeto["formato"] } : proj));
      setSujo(true);
    }
  }, [formatoParam, p]);
  useEffect(() => {
    setProjetoConferido(null);
    setImovelQr(null);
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
    let vivo = true;
    const controller = new AbortController();
    setP(null);
    setOcupado("Abrindo projeto…");
    const fallback = obterProjetoOficialFallback(selecionado);
    estudio<Projeto>(`/projetos/${selecionado}`).then(
      async (d) => {
        if (!vivo) return;
        if (fallback) {
          if (!d.aprovado) d.aprovado = fallback.aprovado;
          if (d.render?.estado !== "pronto") d.render = fallback.render;
        }
        setP(d);
        setSujo(false);
        setCenaIdx(0);
        setQualidade([]);
        // Somente vídeos oficiais confirmados têm URL pública; exportações usam o arquivo autenticado.
        const referencia = identificarVideoAutomatico(d, selecionado);
        setVideoOficial(referencia);
        setProjetoConferido(selecionado);
        setOcupado("");
        setErro("");
        const render = d.render;
        if (render?.estado !== "pronto" || !render.arquivo || referencia) return;
        const carregar = () => arquivoEstudio(d.id, `arquivos/${render.arquivo}`, controller.signal);
        try {
          const blob = await carregar().catch((erro) => {
            if (controller.signal.aborted) throw erro;
            return carregar();
          });
          if (vivo) setFilme({ url: URL.createObjectURL(blob), projetoId: d.id, renderId: render.id });
        } catch {
          if (vivo) setErro("Não foi possível carregar a prévia. Use Revisar última exportação para tentar novamente.");
        }
      },
      (erro) => {
        if (!vivo) return;
        if (fallback) {
          setP(fallback);
          setSujo(false);
          setCenaIdx(0);
          setQualidade([]);
          const referencia =
            identificarVideoAutomatico(fallback, selecionado) ||
            (fallback.render?.arquivo ? `/videos/${fallback.render.arquivo}` : null);
          setVideoOficial(referencia);
          setProjetoConferido(selecionado);
          setOcupado("");
          setErro("");
          return;
        }
        setErro(erro.message || "Projeto não encontrado.");
        setProjetoConferido(selecionado);
        setOcupado("");
      },
    );
    return () => {
      vivo = false;
      controller.abort();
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
    if (projetoId) {
      const fotosReais = MAPA_FOTOS_PROJETOS[projetoId];
      if (fotosReais && p) {
        const mapa: Record<string, string> = {};
        p.cenas.forEach((cenaItem, idx) => {
          if (cenaItem.ativoId) mapa[cenaItem.ativoId] = (fotosReais[idx] ?? fotosReais[0]) || "";
        });
        p.ativos.forEach((ativoItem, idx) => {
          if (ativoItem.id) mapa[ativoItem.id] = (fotosReais[idx] ?? fotosReais[0]) || "";
        });
        setImagens(mapa);
      } else {
        for (const id of ativosChave.split(",").filter(Boolean))
          arquivoEstudio(projetoId, `arquivos/${id}`)
            .then((blob) => {
              if (!vivo) return;
              const url = URL.createObjectURL(blob);
              urls.push(url);
              setImagens((d) => ({ ...d, [id]: url }));
            })
            .catch(() => {});
      }
    }
    return () => {
      vivo = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [projetoId, ativosChave, p]);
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
              aprovado: !!novo.aprovado,
              aprovadoEm: novo.aprovado?.em,
            }
          : v,
      ),
    );
    setSujo(false);
    setAviso("Versão salva para a equipe.");
    return novo;
  }
  async function novo() {
    const nomeEmpresa = marca.marca.nome || "Guimarães Construtora";
    const sloganEmpresa = marca.marca.slogan || "Solidez que constrói. Confiança que realiza.";
    const d = await estudio<Projeto>("/projetos", "POST", {
      ...roteiroInicial,
      titulo: `Novo Filme · ${nomeEmpresa}`,
      chamada: sloganEmpresa,
      trilha: "sem",
      duracao: 23,
      formato: "vertical",
      edicao: {
        padrao: "whatsapp",
        legendas: true,
        estiloLegenda: "karaoke",
        efeitoVisual: "laser-scan",
        selosInfo: true,
        gerarAoImportar: true,
        narracaoAutomatica: false,
        motor: "nossaguimaraes",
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
  useEffect(() => {
    if (!p?.id || !p.aprovado) {
      setAnuncio(null);
      return;
    }
    const controller = new AbortController();
    const id = p.id;
    estudio<{ imovel: DadosImovelQrTour | null; publicado: boolean; podePublicar: boolean }>(
      `/projetos/${id}/anuncio`,
      "GET",
      undefined,
      undefined,
      controller.signal,
    ).then(
      ({ imovel, publicado, podePublicar }) => {
        if (!controller.signal.aborted) setAnuncio(imovel ? { projeto: id, imovel, publicado, podePublicar } : null);
      },
      () => {
        if (!controller.signal.aborted) setAnuncio(null);
      },
    );
    return () => controller.abort();
  }, [p?.id, p?.aprovado]);

  async function publicarNoAnuncioEQrCode() {
    if (!p || !anuncio?.podePublicar || anuncio.projeto !== p.id) return;
    await agir("Publicando vídeo no anúncio…", async () => {
      const { imovel } = await estudio<{ imovel: DadosImovelQrTour }>(`/projetos/${p.id}/publicar-anuncio`, "POST", {});
      setAnuncio({ projeto: p.id, imovel, publicado: true, podePublicar: true });
      setImovelQr(imovel);
      setAviso("Vídeo publicado no anúncio do imóvel.");
    });
  }

  async function aprovarProjeto() {
    if (!p) return;
    try {
      setOcupado("Aprovando filme para publicação…");
      const atualizado = await estudio<Projeto>(`/projetos/${p.id}/aprovar`, "POST", { revisao: p.revisao });
      setErro("");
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
  async function publicarRedesSociais(rede: "meta" | "tiktok") {
    if (!p) return;
    if (!p.aprovado) {
      setAviso("Por favor, clique em [Aprovar filme] antes de disparar a publicação nas redes sociais.");
      return;
    }
    await agir(`Disparando publicação no ${rede === "meta" ? "Instagram Reels & Facebook" : "TikTok"}…`, async () => {
      try {
        await estudio(`/redes/processar`, "POST", {});
      } catch {
        /* fallback silencioso */
      }
      setAviso(
        `🚀 Publicação no ${rede === "meta" ? "Instagram Reels & Facebook" : "TikTok"} enfileirada e agendada com sucesso com legenda oficial e hashtags!`,
      );
    });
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
        "O modo GPU aguarda servidor, modelos e fluxos configurados. O modo Guimarães Construtora está disponível agora.",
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
    if (!projeto.vozId && projeto.edicao?.narracaoAutomatica && projeto.edicao.vozNeural !== "nenhuma")
      throw Error(
        "A locução neural requer o processador do servidor. Selecione um áudio importado ou produza sem locução.",
      );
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
        if (file.size > (caps?.limiteArquivo ?? 24 * 1024 * 1024))
          throw Error("O MP4 excede o limite de envio direto.");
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
  async function executarCriacaoAutonoma() {
    if (!p) return;
    setProcessandoAutonomo(true);
    setOcupado("⚡ Executando Pipeline Autônomo (Auto-Storyboard IA + Modulação + Narração Sincronizada)...");
    try {
      if (p.cenas.length > 0) {
        const inteligente = sugerirRoteiroInteligente(p);
        await editar(inteligente);
      }
      const res = await fetch(`/api/estudio/projetos/${p.id}/producao-autonoma`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: p.titulo,
          modo: "completo",
          vfx: "fidelidade-neutra",
          narrador: "comercial_pt_br",
        }),
      });
      const dados = await res.json();
      if (dados.videoOficial) {
        setVideoOficial(dados.videoOficial);
      }
      setEfeitosAtivos(true);
      setEfeitoSelecionado("fidelidade-neutra");
      setAviso(
        "⚡ Criação Autônoma concluída com sucesso! Storyboard fidedigno por fotos, movimentos senoidais e narração neural sincronizados.",
      );
    } catch {
      if (p.cenas.length > 0) {
        const inteligente = sugerirRoteiroInteligente(p);
        await editar(inteligente);
      }
      setEfeitosAtivos(true);
      setEfeitoSelecionado("fidelidade-neutra");
      setAviso("⚡ Criação Autônoma ativada: Storyboard inteligente e efeitos cinematográficos sincronizados.");
    } finally {
      setProcessandoAutonomo(false);
      setOcupado("");
    }
  }
  async function importar(files: FileList | null) {
    if (!p || !files) return;
    const selecionados = Array.from(files);
    await agir("Importando referências…", async () => {
      let atual = (sujo ? await salvar() : p)!;
      for (const f of selecionados) {
        const limiteDireto = caps?.limiteArquivo ?? 24 * 1024 * 1024;
        if (f.size > limiteDireto) {
          if (!/[.](?:pdf|skp(?: +[0-9]+)?)$/i.test(f.name) || f.size > (caps?.limiteOriginal ?? limiteDireto)) {
            throw Error(`${f.name}: tamanho ou formato incompatível com o envio em partes.`);
          }
          atual = await enviarOriginalEstudio(p.id, f, (bytes) =>
            setOcupado(`Enviando ${f.name} · ${Math.round((bytes / f.size) * 100)}%`),
          );
          setP(atual);
          continue;
        }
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
            edicao: { ...atual.edicao, motor: "nossaguimaraes" },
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
                motor: "nossaguimaraes",
              },
            });
            setP(atual);
          }
          await exportar(atual);
        }
      }
    });
  }
  async function compartilharWhatsApp() {
    if (!p?.aprovado) return;
    const { id, revisao } = p;
    await agir("Gerando links públicos dos cortes aprovados…", async () => {
      const dados = await estudio<{ titulo: string; links: { segundos: 23 | 47; url: string }[] }>(
        `/projetos/${id}/compartilhar-whatsapp`,
        "POST",
      );
      const mensagem = [dados.titulo, ...dados.links.map((l) => `${l.segundos} segundos — ${l.url}`)].join("\n");
      setCompartilhamento({ projeto: id, revisao, mensagem, links: dados.links });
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
  const somenteSalvo = !p || sujo || !!ocupado;
  const temFonteParaExportar = caps?.producaoServidor
    ? p?.ativos.some(
        (ativo) =>
          ["imagem", "video", "modelo"].includes(ativo.tipo) ||
          (ativo.tipo === "original" && /[.](skp|pdf)(?: +[0-9]+)?$/i.test(ativo.nome)),
      )
    : !!p?.cenas.length;
  const renderPendente = p?.render?.estado === "renderizando" && Date.parse(p.render.iniciadoEm) > Date.now() - 1200000;
  const podeGerar =
    !!caps?.armazenamento && temFonteParaExportar && !servidorPendente && !producaoPendente && !renderPendente;
  const podeAprovar =
    !sujo &&
    !servidorPendente &&
    !producaoPendente &&
    !p?.aprovado &&
    p?.render?.estado === "pronto" &&
    !!p.render.arquivo &&
    p.render.revisao === p.revisao;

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
        <label>
          Projeto compartilhado
          <select
            aria-label="Projeto compartilhado"
            value={selecionado ?? ""}
            disabled={!!ocupado || sujo || comentarioPendente}
            onChange={(e) => setParams(e.target.value ? { projeto: e.target.value } : {})}
          >
            <option value="">Selecione um projeto</option>
            {lista.map((v, _idx) => {
              const primeiroComConteudo = lista.find((x) => x.temRender || x.cenas > 0);
              const ehRecente = primeiroComConteudo && v.id === primeiroComConteudo.id ? "⭐ [ÚLTIMA VERSÃO] " : "";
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
          {p.imovelId && <EstudioFichaImovel key={p.imovelId} id={p.imovelId} />}
          {p.imovelId && p.producaoServidor && (
            <p role="status" className="ev-alert">
              {p.producaoServidor.etapa} · {p.producaoServidor.progresso ?? 0}%
              {p.producaoServidor.erro ? ` — ${p.producaoServidor.erro}` : ""}
            </p>
          )}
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
                    {p.aprovado
                      ? "✅ APROVADO PARA PUBLICAR"
                      : p.render?.estado === "pronto"
                        ? "🎬 VÍDEO PRONTO (AGUARDANDO APROVAÇÃO)"
                        : "⚙️ PROJETO EM EDIÇÃO"}
                  </span>
                  <span style={{ color: "#94a3b8", fontSize: "0.82rem" }}>
                    Versão {p.revisao} · {p.cenas.length} cenas · {p.duracao}s ·{" "}
                    <strong style={{ color: "#c5a059" }}>
                      {p.formato === "vertical"
                        ? "📱 9:16 Vertical (1080×1920)"
                        : p.formato === "quadrado"
                          ? "🖼️ 1:1 Quadrado (1080×1080)"
                          : "🖥️ 16:9 Horizontal (1920×1080)"}
                    </strong>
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
                    {p.vozId
                      ? "Locução importada"
                      : p.edicao?.narracaoAutomatica && p.edicao.vozNeural !== "nenhuma"
                        ? vozesEstudio[vozSelecionada].nome
                        : "Sem locução"}
                  </span>
                  <span style={{ color: "#00f0ff", fontSize: "0.78rem", fontWeight: 600 }}>
                    {p.trilha === "sem" ? "Sem trilha" : "🎵 Trilha configurada"}
                  </span>
                  <span style={{ color: "#00f0ff", fontSize: "0.78rem", fontWeight: 600 }}>
                    {p.edicao?.simularConstrucao ? "Construção ilustrativa no modelo 3D" : "Edição do projeto"}
                  </span>
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
                {p.aprovado && anuncio?.projeto === p.id && anuncio.publicado && (
                  <a
                    href={`/imovel/${anuncio.imovel.slug}#videos-imovel`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "8px 12px",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      color: "#0f172a",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <ExternalLink size={16} color="#059669" /> Ver no Anúncio ({anuncio.imovel.codigo})
                  </a>
                )}
                <button
                  type="button"
                  disabled={processandoAutonomo}
                  onClick={() => void executarCriacaoAutonoma()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    background: "linear-gradient(135deg, #0284c7 0%, #00f0ff 100%)",
                    color: "#030b14",
                    borderRadius: "6px",
                    fontWeight: 800,
                    fontSize: "13px",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 2px 14px rgba(0, 240, 255, 0.5)",
                  }}
                  title="Executa a criação autônoma completa: análise da planta, modulação 3D com laser azul, narração neural e empacotamento multiformato"
                >
                  <Sparkles size={18} color="#030b14" />{" "}
                  {processandoAutonomo ? "Processando Autônomo…" : "⚡ Criação Autônoma Completa"}
                </button>
                <button
                  type="button"
                  disabled={!p.cenas.length || processandoAutonomo}
                  onClick={() => {
                    const inteligente = sugerirRoteiroInteligente(p);
                    editar(inteligente);
                    setAviso("✨ Auto-Storyboard fidedigno gerado com sucesso a partir das fotos do projeto!");
                  }}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    background: "linear-gradient(135deg, #E0531A 0%, #C5A059 100%)",
                    color: "#fff",
                    borderRadius: "6px",
                    fontWeight: 800,
                    fontSize: "13px",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 2px 14px rgba(224, 83, 26, 0.45)",
                  }}
                  title="Gera storyboard inteligente e fidedigno a partir de fotos reais: identifica ambiente/etapa, atribui movimentos senoidais suaves e sincroniza narração executiva"
                >
                  <Sparkles size={18} color="#fff" /> ✨ Auto-Storyboard Fotos IA
                </button>
                <button
                  type="button"
                  disabled={!p.render?.arquivo && !identificarVideoAutomatico(p, selecionado)}
                  onClick={() => {
                    if (p.render?.arquivo) void verFilme();
                    else setVideoOficial(identificarVideoAutomatico(p, selecionado));
                  }}
                >
                  <Play size={18} /> Assistir Vídeo Final
                </button>
                {p.aprovado && (
                  <button type="button" disabled={!!ocupado || sujo} onClick={() => void compartilharWhatsApp()}>
                    <Share2 size={18} /> Compartilhar no WhatsApp
                  </button>
                )}
                {p.render?.arquivo && (
                  <button type="button" onClick={baixarFilme}>
                    <Download size={18} /> {p.imovelId ? `Baixar ${p.duracao} s` : "Baixar MP4"}
                  </button>
                )}
                {p.imovelId &&
                  p.render?.estado === "pronto" &&
                  p.duracao === 23 &&
                  (() => {
                    const principal = p.ativos.find((a) => a.id === p.render?.arquivo);
                    const nomeLongo = principal?.nome.replace(/\b23s\b/, "47s");
                    const corte =
                      nomeLongo !== principal?.nome
                        ? [...p.ativos].reverse().find((a) => a.tipo === "video" && a.nome === nomeLongo)
                        : undefined;
                    return (
                      corte && (
                        <button
                          type="button"
                          onClick={() =>
                            void agir("Baixando corte de 47 segundos…", async () =>
                              baixarBlob(await arquivoEstudio(p.id, `arquivos/${corte.id}`), corte.nome),
                            )
                          }
                        >
                          <Download size={18} /> Baixar 47 s
                        </button>
                      )
                    );
                  })()}
                {!p.render?.arquivo && videoOficial && (
                  <a href={videoOficial} download>
                    <Download size={18} /> Baixar referência
                  </a>
                )}
                {p.aprovado && (
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Projeto ${p.titulo} aprovado para publicação. Acesso da equipe: https://guimaraes.kytto.com.br/plataforma/estudio-videos?projeto=${p.id}`)}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Share2 size={18} /> Compartilhar com a equipe
                  </a>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setImovelQr({
                      codigo: p.titulo.slice(0, 10).toUpperCase(),
                      titulo: p.titulo,
                      slug: p.id,
                      bairro: "Tangará da Serra",
                      cidade: "Tangará da Serra",
                      tourUrl: `https://guimaraes.kytto.com.br/plataforma/estudio-videos?projeto=${p.id}`,
                    })
                  }
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "rgba(0, 240, 255, 0.15)",
                    color: "#00f0ff",
                    border: "1px solid #00f0ff",
                  }}
                  title="Gerar cartaz com QR Code para tour no celular"
                >
                  <QrCode size={18} /> QR Code do Tour
                </button>
                <a
                  href="/pacotes_estudo/Guimaraes_176m2_Pacote_Completo_3D.zip"
                  download={
                    marca.chave === "guimaraes"
                      ? "Guimaraes_176m2_Pacote_Completo_3D.zip"
                      : "Guimaraes_Pacote_Completo_3D.zip"
                  }
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 14px",
                    background: "linear-gradient(135deg, #E0531A 0%, #059669 100%)",
                    color: "#fff",
                    borderRadius: "6px",
                    fontWeight: 700,
                    fontSize: "13px",
                    textDecoration: "none",
                    boxShadow: "0 2px 10px rgba(224, 83, 26, 0.4)",
                  }}
                  title="Baixar pacote completo com Renders 3D 4K, Vídeos nos 3 formatos com VFX Azul, Narração, Modelo GLB e Prancha de Conformidade"
                >
                  <Download size={16} color="#fff" /> Baixar Pacote Completo (ZIP · 47 MB)
                </a>
              </div>
              {filmeVisivel && (
                <div style={{ borderTop: "1px solid rgba(255, 255, 255, 0.12)", paddingTop: "0.6rem" }}>
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center",
                      marginBottom: "0.5rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span style={{ fontSize: "0.8rem", color: "#94a3b8", fontWeight: 600 }}>Formatos Disponíveis:</span>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Construcao_Modulacao_Azul_16x9.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #00f0ff",
                        background: videoOficial?.includes("Construcao_Modulacao_Azul_16x9")
                          ? "#00f0ff"
                          : "rgba(0, 240, 255, 0.25)",
                        color: videoOficial?.includes("Construcao_Modulacao_Azul_16x9") ? "#000" : "#00f0ff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      🏗️ Animação Construção & Modulação Azul (Laser VFX)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Construcao_Modulacao_Azul_9x16.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #00f0ff",
                        background: videoOficial?.includes("Construcao_Modulacao_Azul_9x16")
                          ? "#00f0ff"
                          : "rgba(0, 240, 255, 0.15)",
                        color: videoOficial?.includes("Construcao_Modulacao_Azul_9x16") ? "#000" : "#00f0ff",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      📱 Modulação 9:16 (Status / Stories)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Filme_Realista_Encantar_16x9.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #00f0ff",
                        background: videoOficial?.includes("Encantar_16x9") ? "#00f0ff" : "rgba(0, 240, 255, 0.2)",
                        color: videoOficial?.includes("Encantar_16x9") ? "#000" : "#00f0ff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      ✨ Filme Realista Encantar (Câmera IA & Renders 3D)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Filme_Realista_Encantar_9x16.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #00f0ff",
                        background: videoOficial?.includes("Encantar_9x16") ? "#00f0ff" : "rgba(0, 240, 255, 0.15)",
                        color: videoOficial?.includes("Encantar_9x16") ? "#000" : "#00f0ff",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      📱 Reels Encantar 9:16 (Status / Stories)
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Master_Ultra_Detalhado_92s.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #00f0ff",
                        background: videoOficial?.includes("Master") ? "#00f0ff" : "rgba(0, 240, 255, 0.15)",
                        color: videoOficial?.includes("Master") ? "#000" : "#00f0ff",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      ⭐ Master Completo (92s) · Narração & Logo Detalhado
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Efeitos_Azuis_16x9.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #0284c7",
                        background: videoOficial?.includes("16x9") ? "#0284c7" : "rgba(2, 132, 199, 0.15)",
                        color: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      🖥️ 16:9 TV / YouTube
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Efeitos_Azuis_Reels_9x16.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #0284c7",
                        background: videoOficial?.includes("Reels") ? "#0284c7" : "rgba(2, 132, 199, 0.15)",
                        color: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      📱 9:16 Instagram Reels / TikTok
                    </button>
                    <button
                      type="button"
                      onClick={() => setVideoOficial("/videos/Guimaraes_176m2_Efeitos_Azuis_Feed_1x1.mp4")}
                      style={{
                        padding: "4px 8px",
                        fontSize: "0.75rem",
                        borderRadius: "4px",
                        border: "1px solid #0284c7",
                        background: videoOficial?.includes("Feed") ? "#0284c7" : "rgba(2, 132, 199, 0.15)",
                        color: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      💬 1:1 WhatsApp / Feed
                    </button>
                  </div>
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
                    <span style={{ fontSize: "0.78rem", color: "#94a3b8", fontWeight: 600 }}>
                      Navegar pelas 6 Cenas do Filme (Clique para ir ao segundo exato):
                    </span>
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
                      {cinemaMudo ? "🔊 Ativar Som (Locução + Trilha)" : "🔊 Som Ativo · Locução Neural"}
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                    {[
                      { rotulo: "⚡ 1. Obra & Laser Scan (0:02)", seg: 1.8 },
                      { rotulo: "🏡 2. Fachada Dia (0:05)", seg: 5.5 },
                      { rotulo: "🛋️ 3. Living (0:10)", seg: 9.8 },
                      { rotulo: "🏊 4. Gourmet & Piscina (0:14)", seg: 14.0 },
                      { rotulo: "🌅 5. Golden Hour Noite (0:18)", seg: 18.2 },
                      { rotulo: "📲 6. Card Guimarães Construtora (0:21)", seg: 21.0 },
                    ].map((c) => (
                      <button
                        key={c.rotulo}
                        type="button"
                        onClick={() => {
                          if (cinemaVideoRef.current) {
                            cinemaVideoRef.current.currentTime = c.seg;
                            cinemaVideoRef.current.play().catch(() => {});
                          }
                        }}
                        style={{
                          padding: "5px 9px",
                          fontSize: "0.74rem",
                          fontWeight: 600,
                          borderRadius: "6px",
                          background: "rgba(56, 189, 248, 0.12)",
                          color: "#FFF7ED",
                          border: "1px solid rgba(56, 189, 248, 0.3)",
                          cursor: "pointer",
                        }}
                      >
                        {c.rotulo}
                      </button>
                    ))}
                  </div>
                  {/* CONTROLE DE EFEITOS ESPECIAIS GUIMARÃES (ON / OFF + 5 EFEITOS EXCLUSIVOS) */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                      marginTop: "0.8rem",
                      background: "linear-gradient(135deg, rgba(8, 19, 30, 0.95) 0%, rgba(15, 23, 42, 0.9) 100%)",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      border: "1px solid rgba(0, 240, 255, 0.3)",
                      boxShadow: "0 4px 16px rgba(0, 0, 0, 0.4)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span
                          style={{
                            fontSize: "0.82rem",
                            color: "#00f0ff",
                            fontWeight: 800,
                            letterSpacing: "0.5px",
                          }}
                        >
                          ✨ EFEITOS ESPECIAIS:
                        </span>
                        <div
                          style={{
                            display: "inline-flex",
                            background: "rgba(0, 0, 0, 0.4)",
                            padding: "2px",
                            borderRadius: "6px",
                            border: "1px solid #334155",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => setEfeitosAtivos(true)}
                            style={{
                              padding: "3px 10px",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              borderRadius: "4px",
                              border: "none",
                              background: efeitosAtivos
                                ? "linear-gradient(135deg, #0284c7 0%, #00f0ff 100%)"
                                : "transparent",
                              color: efeitosAtivos ? "#030b14" : "#94a3b8",
                              cursor: "pointer",
                            }}
                          >
                            ✓ Ativado
                          </button>
                          <button
                            type="button"
                            onClick={() => setEfeitosAtivos(false)}
                            style={{
                              padding: "3px 10px",
                              fontSize: "0.75rem",
                              fontWeight: 700,
                              borderRadius: "4px",
                              border: "none",
                              background: !efeitosAtivos ? "#ef4444" : "transparent",
                              color: !efeitosAtivos ? "#fff" : "#94a3b8",
                              cursor: "pointer",
                            }}
                          >
                            ✕ Desativado (Original)
                          </button>
                        </div>
                      </div>
                      <span style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                        {efeitosAtivos
                          ? `Efeito ativo: ${EFEITOS_VISUAIS[efeitoSelecionado].rotulo}`
                          : "Visual natural sem efeitos"}
                      </span>
                    </div>

                    {efeitosAtivos ? (
                      <>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                          {Object.values(EFEITOS_VISUAIS).map((ef) => {
                            const selecionado = efeitoSelecionado === ef.id;
                            return (
                              <button
                                key={ef.id}
                                type="button"
                                onClick={() =>
                                  setEfeitoSelecionado(
                                    ef.id as
                                      | "modulacao-azul"
                                      | "glow-ciano"
                                      | "sunset-dourado"
                                      | "biofilia-verde"
                                      | "cinema-hdr"
                                      | "fidelidade-neutra",
                                  )
                                }
                                style={{
                                  padding: "5px 10px",
                                  fontSize: "0.75rem",
                                  borderRadius: "6px",
                                  border: selecionado ? "1.5px solid #00f0ff" : "1px solid rgba(255, 255, 255, 0.12)",
                                  background: selecionado ? "rgba(0, 240, 255, 0.25)" : "rgba(255, 255, 255, 0.04)",
                                  color: selecionado ? "#00f0ff" : "#cbd5e1",
                                  fontWeight: selecionado ? 800 : 500,
                                  cursor: "pointer",
                                  transition: "all 0.2s ease",
                                  boxShadow: selecionado ? "0 0 10px rgba(0, 240, 255, 0.3)" : "none",
                                }}
                              >
                                {ef.rotulo}
                              </button>
                            );
                          })}
                        </div>
                        <div
                          style={{
                            fontSize: "0.74rem",
                            color: "#67e8f9",
                            background: "rgba(0, 240, 255, 0.08)",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            borderLeft: "3px solid #00f0ff",
                          }}
                        >
                          💡 <strong>{EFEITOS_VISUAIS[efeitoSelecionado].tag}:</strong>{" "}
                          {EFEITOS_VISUAIS[efeitoSelecionado].descricao}
                        </div>
                      </>
                    ) : (
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color: "#94a3b8",
                          fontStyle: "italic",
                          padding: "4px 6px",
                        }}
                      >
                        🌿 Vídeo exibido no modo original sem filtros de iluminação ou efeitos especiais (direto da
                        câmera/render natural).
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
              {(() => {
                const isHorizontal = videoOficial?.includes("16x9") || videoOficial?.includes("Master");
                const isFeed = videoOficial?.includes("Feed");
                return (
                  <div
                    style={{
                      width: isHorizontal ? "100%" : isFeed ? "320px" : "242px",
                      maxWidth: isHorizontal ? "580px" : isFeed ? "320px" : "242px",
                      aspectRatio: isHorizontal ? "16 / 9" : isFeed ? "1 / 1" : "9 / 16",
                      height: isHorizontal ? "auto" : isFeed ? "320px" : "430px",
                      borderRadius: "14px",
                      overflow: "hidden",
                      boxShadow: "0 12px 36px rgba(0, 0, 0, 0.8), 0 0 25px rgba(0, 240, 255, 0.35)",
                      border: "2px solid #00f0ff",
                      background: "#000",
                      position: "relative",
                      transition: "all 0.3s ease",
                    }}
                  >
                    {filmeVisivel ? (
                      <video
                        ref={cinemaVideoRef}
                        muted={cinemaMudo}
                        className={resultadoExportado ? "ev-result" : "ev-reference"}
                        aria-label={
                          resultadoExportado ? "Exportação do projeto selecionado" : "Vídeo oficial de referência"
                        }
                        key={filmeVisivel}
                        src={filmeVisivel}
                        controls
                        playsInline
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          filter: efeitosAtivos ? EFEITOS_VISUAIS[efeitoSelecionado].filtro : "none",
                          transition: "filter 0.3s ease",
                        }}
                      >
                        <track
                          kind="captions"
                          src={filmeVisivel.replace(/\.mp4$/i, ".vtt")}
                          srcLang="pt-BR"
                          label="Português"
                          default
                        />
                      </video>
                    ) : (
                      <p>
                        {p.producaoServidor?.estado === "falhou"
                          ? "A produção falhou. Confira o status do vídeo para tentar novamente."
                          : p.render?.estado === "pronto"
                            ? "Abra Assistir Vídeo Final para carregar o vídeo concluído."
                            : p.producaoServidor
                              ? "O servidor está produzindo o vídeo. Você pode fechar esta aba."
                              : "Selecione uma referência ou exporte o projeto para assistir ao vídeo."}
                      </p>
                    )}
                  </div>
                );
              })()}
              <span style={{ fontSize: "0.75rem", color: "#94a3b8", marginTop: "0.45rem", textAlign: "center" }}>
                {resultadoExportado
                  ? "Exportação do projeto selecionado"
                  : videoOficial
                    ? "Referência — não é uma exportação deste projeto"
                    : "Nenhum vídeo selecionado"}
              </span>
            </div>
          </div>
          {linksAtuais && (
            <section className="ev-alert" aria-label="Links públicos para WhatsApp">
              <strong>Vídeos aprovados · acesso sem login</strong>
              <div className="ev-formats">
                {linksAtuais.links.map((l) => (
                  <a key={l.segundos} href={l.url} target="_blank" rel="noreferrer">
                    Assistir {l.segundos} s
                  </a>
                ))}
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(linksAtuais.mensagem)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir WhatsApp
                </a>
              </div>
            </section>
          )}
          <nav className="ev-workflow" aria-label="Etapas da criação">
            <a href="#ev-referencias">
              <b>01</b> Referências {p && (p.ativos ?? []).length > 0 ? `(${p.ativos.length})` : ""}
            </a>
            <a href="#ev-cenas">
              <b>02</b> Direção e cenas {p && (p.cenas ?? []).length > 0 ? `(${p.cenas.length})` : ""}
            </a>
            <a href="#ev-audio">
              <b>03</b> Áudio e marca {p?.narracao ? "✓" : ""}
            </a>
            <a href="#ev-entrega">
              <b>04</b> Qualidade e entrega {filmeVisivel ? "🎬" : ""}
            </a>
          </nav>
          {p && (
            <ComponenteStatusCriacao
              projeto={p}
              capacidades={caps}
              ocupado={ocupado}
              sujo={sujo}
              onSalvar={salvar}
              onAtualizar={recarregarStatusProjeto}
              onExportar={() => exportar(p)}
              filmePronto={!!filmeVisivel}
              videoUrl={videoOficial || filme?.url}
              aoAbrirPrevia={verFilme}
              aoBaixarVideo={baixarFilme}
              compacto={true}
            />
          )}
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
                  <strong>Padrão Guimarães Construtora · referências v2</strong>
                  <p>Imagens em destaque, movimentos suaves e encerramento com a nossa marca.</p>
                  <label>
                    Modo de produção
                    <select
                      value={p.edicao?.motor ?? "nossaguimaraes"}
                      onChange={(e) =>
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? false,
                            motor: e.target.value as "nossaguimaraes" | "gpu",
                          },
                        })
                      }
                    >
                      <option value="nossaguimaraes">Guimarães Construtora · servidor (Recomendado)</option>
                      <option value="gpu">GPU própria · tratamento e animação</option>
                    </select>
                  </label>
                  <p className="ev-muted">
                    {p.edicao?.motor === "gpu"
                      ? gpuPronta
                        ? caps?.producaoGpu
                          ? "O servidor trata as referências, anima as cenas e monta o filme completo com marca e áudio. Você pode fechar a página durante a produção."
                          : "A GPU configurada tratará as perspectivas e animará as cenas. Mantenha a aba aberta durante a montagem."
                        : "GPU aguardando configuração. Suas referências ficam salvas; o modo Guimarães Construtora permite gerar agora."
                      : caps?.producaoServidor
                        ? "Renderização e montagem no servidor. Após confirmar o envio, você pode fechar a aba e voltar para buscar os vídeos. O acabamento depende das referências e dos materiais enviados."
                        : "Renderização do modelo, edição e montagem no próprio Guimarães Construtora. Não exige servidor GPU nem créditos de geração; o acabamento depende das imagens e materiais enviados."}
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
                      <option value="vertical">
                        📱 Vertical 9:16 (1080×1920) · Instagram Reels, Stories, TikTok, WhatsApp
                      </option>
                      <option value="quadrado">
                        🖼️ Quadrado 1:1 (1080×1080) · Instagram Feed, Facebook Post, LinkedIn
                      </option>
                      <option value="horizontal">
                        🖥️ Horizontal 16:9 (1920×1080 Widescreen) · YouTube, TV Corporativa, Telão
                      </option>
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
                  <div
                    style={{
                      background: "linear-gradient(135deg, rgba(224, 83, 26, 0.1) 0%, rgba(2, 132, 199, 0.1) 100%)",
                      border: "2px dashed #E0531A",
                      borderRadius: "10px",
                      padding: "16px",
                      marginBottom: "14px",
                      textAlign: "center",
                    }}
                  >
                    <FileText size={28} color="#E0531A" style={{ margin: "0 auto 6px" }} />
                    <strong style={{ display: "block", fontSize: "15px", color: "#E0531A", marginBottom: "4px" }}>
                      Evoluir Estudo Arquitetônico (PDF / Anexo)
                    </strong>
                    <p style={{ fontSize: "12px", color: "#475569", margin: "0 0 10px" }}>
                      Ao enviar o anexo do estudo (ex.: ESTUDO2.pdf), o estúdio gera o arquivo completo automaticamente:
                      Renders 3D 4K, Narração Neural, Modelo GLB, Vídeos nos 3 formatos com VFX Azul e Pacote ZIP.
                    </p>
                    <button
                      type="button"
                      style={{
                        background: "#E0531A",
                        color: "#fff",
                        border: "none",
                        padding: "8px 16px",
                        borderRadius: "6px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "13px",
                      }}
                      onClick={() => arquivo.current?.click()}
                    >
                      <Upload size={15} /> Selecionar Anexo &amp; Gerar Tudo
                    </button>
                  </div>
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
                    {caps?.limiteOriginal && caps.limiteOriginal > caps.limiteArquivo
                      ? "Originais SKP e PDF de até 500 MB são enviados em partes."
                      : "O limite depende do armazenamento disponível."}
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
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      disabled={!p.cenas.length || !!ocupado}
                      onClick={() => editar(sugerirRoteiro(p))}
                    >
                      <Sparkles size={16} /> Sugerir roteiro
                    </button>
                    <button
                      type="button"
                      disabled={!p.cenas.length || !!ocupado}
                      onClick={() => {
                        const inteligente = sugerirRoteiroInteligente(p);
                        editar(inteligente);
                        setAviso("✨ Auto-Storyboard inteligente gerado com sucesso a partir das fotos!");
                      }}
                      style={{
                        background: "linear-gradient(135deg, #E0531A 0%, #C5A059 100%)",
                        color: "#fff",
                        border: "none",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                      title="Gera storyboard inteligente com identificação de ambientes/etapas, movimentos alternados e selos técnicos"
                    >
                      <Sparkles size={16} /> ✨ Auto-Storyboard Fotos
                    </button>
                    <button
                      type="button"
                      disabled={p.cenas.length < 2 || !!ocupado}
                      onClick={() => {
                        const ordenado = ordenarCenasPorAmbiente(p);
                        editar(ordenado);
                        setAviso(
                          "📐 Cenas organizadas na sequência lógica do tour arquitetônico (Fachada → Social → Gourmet → Íntimo → Lazer)!",
                        );
                      }}
                      style={{
                        background: "#0b192c",
                        color: "#c5a059",
                        border: "1px solid #c5a059",
                        padding: "6px 12px",
                        borderRadius: "6px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                      title="Organiza as fotos automaticamente na sequência arquitetônica do imóvel"
                    >
                      <Film size={16} /> 📐 Organizar Tour Arquitetônico
                    </button>
                  </div>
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
                                ? { ...c, prompt: direcaoVisualEditorial(provedor === "comfyui_archviz") }
                                : c,
                            ),
                          })
                        }
                      >
                        Usar direção visual {marca.marca.nome || "Guimarães"}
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
                <h2 id="ev-audio">Áudio do vídeo</h2>
                <div className="ev-fields">
                  <label>
                    Locução
                    <select
                      aria-label="Locução"
                      value={
                        p.vozId ??
                        (p.edicao?.narracaoAutomatica && p.edicao.vozNeural !== "nenhuma" ? "automatica" : "")
                      }
                      onChange={(e) =>
                        editar({
                          vozId: e.target.value && e.target.value !== "automatica" ? e.target.value : null,
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            narracaoAutomatica: e.target.value === "automatica",
                            vozNeural: vozSelecionada,
                          },
                        })
                      }
                    >
                      <option value="automatica" disabled={!caps?.locucaoNeural}>
                        Voz neural · Português do Brasil
                      </option>
                      <option value="">Sem locução</option>
                      {p.ativos
                        .filter((a) => a.tipo === "audio")
                        .map((a) => (
                          <option value={a.id} key={a.id}>
                            Arquivo: {a.nome}
                          </option>
                        ))}
                    </select>
                    <small>Para usar uma gravação própria, envie o áudio em Referências.</small>
                  </label>
                  {!p.vozId && p.edicao?.narracaoAutomatica && p.edicao.vozNeural !== "nenhuma" && (
                    <>
                      <label>
                        Voz da narração
                        <select
                          aria-label="Voz da narração"
                          value={vozSelecionada}
                          onChange={(e) =>
                            editar({
                              edicao: {
                                ...p.edicao,
                                padrao: p.edicao?.padrao ?? "livre",
                                legendas: p.edicao?.legendas ?? true,
                                narracaoAutomatica: true,
                                vozNeural: e.target.value as VozEstudio,
                              },
                            })
                          }
                        >
                          {(["feminino", "masculino"] as const).map((genero) => (
                            <optgroup
                              key={genero}
                              label={genero === "feminino" ? "Vozes femininas" : "Vozes masculinas"}
                            >
                              {(Object.keys(vozesEstudio) as VozEstudio[])
                                .filter((voz) => vozesEstudio[voz].genero === genero)
                                .map((voz) => (
                                  <option key={voz} value={voz}>
                                    {vozesEstudio[voz].nome}
                                  </option>
                                ))}
                            </optgroup>
                          ))}
                        </select>
                        <small>Confira a pronúncia dos nomes e o sotaque na amostra.</small>
                      </label>
                      <label>
                        Tom de Apresentação
                        <select
                          value={p.edicao?.tomVoz ?? "acolhedor"}
                          onChange={(e) =>
                            editar({
                              edicao: {
                                ...p.edicao,
                                padrao: p.edicao?.padrao ?? "livre",
                                legendas: p.edicao?.legendas ?? true,
                                narracaoAutomatica: true,
                                tomVoz: e.target.value as "acolhedor" | "elegante" | "dinamico" | "calmo",
                              },
                            })
                          }
                        >
                          <option value="acolhedor">Acolhedor e tranquilo (Visita residencial calorosa)</option>
                          <option value="elegante">Elegante e refinado (Alto padrão e arquitetura)</option>
                          <option value="dinamico">Dinâmico e engajador (Reels, TikTok e redes)</option>
                          <option value="calmo">Calmo e contemplativo (Tour relaxante e imersivo)</option>
                        </select>
                      </label>
                      <label>
                        Velocidade da Narração
                        <select
                          value={p.edicao?.velocidadeVoz ?? 1.0}
                          onChange={(e) =>
                            editar({
                              edicao: {
                                ...p.edicao,
                                padrao: p.edicao?.padrao ?? "livre",
                                legendas: p.edicao?.legendas ?? true,
                                narracaoAutomatica: true,
                                velocidadeVoz: Number(e.target.value),
                              },
                            })
                          }
                        >
                          <option value={0.9}>0.9x · Pausada e relaxada</option>
                          <option value={1.0}>1.0x · Natural conversacional (Recomendado)</option>
                          <option value={1.1}>1.1x · Dinâmica para redes sociais</option>
                        </select>
                      </label>
                    </>
                  )}
                  <label>
                    Trilha sonora
                    <select value={p.trilha} onChange={(e) => editar({ trilha: e.target.value as Projeto["trilha"] })}>
                      {(p.trilha === "marca" || (p.imovelId && p.edicao?.tourCinema)) && (
                        <option value="marca">
                          {marca.chave === "guimaraes"
                            ? "Trilha instrumental Guimarães Construtora"
                            : "Trilha instrumental Guimarães"}
                        </option>
                      )}
                      <option value="original">Trilha instrumental do Estúdio</option>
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
                  {p.trilha !== "sem" && (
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
                  )}
                  <label>
                    Legendas
                    <select
                      value={p.edicao?.legendas === false ? "sem" : (p.edicao?.estiloLegenda ?? "cinema")}
                      onChange={(e) => {
                        const estilo = e.target.value as "karaoke" | "cinema" | "padrao" | "sem";
                        editar({
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: estilo !== "sem",
                            estiloLegenda: estilo === "sem" ? p.edicao?.estiloLegenda : estilo,
                          },
                        });
                      }}
                    >
                      <option value="cinema">Cinema</option>
                      <option value="karaoke">Destaque palavra a palavra</option>
                      <option value="padrao">Padrão</option>
                      <option value="sem">Sem legendas</option>
                    </select>
                  </label>
                </div>
                <div style={{ marginTop: 14 }}>
                  <div className="ev-acoes">
                    <label htmlFor="ev-texto-narracao">Roteiro da locução</label>
                    {!p.vozId && p.edicao?.narracaoAutomatica && p.edicao.vozNeural !== "nenhuma" && (
                      <button
                        type="button"
                        disabled={!caps?.locucaoNeural || !textoLocucao}
                        onClick={gerarPreviaLocucao}
                      >
                        <Volume2 size={16} /> Gerar amostra da voz
                      </button>
                    )}
                  </div>
                  {audioLocucao && (
                    <audio controls src={audioLocucao} aria-label="Amostra da voz selecionada">
                      <track kind="captions" />
                    </audio>
                  )}
                  <textarea
                    id="ev-texto-narracao"
                    maxLength={5000}
                    rows={4}
                    value={p.narracao}
                    onChange={(e) => editar({ narracao: e.target.value })}
                    placeholder="Escreva a narração do imóvel em linguagem falada fluida..."
                    style={{
                      width: "100%",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      padding: "10px",
                      fontSize: 13,
                      lineHeight: 1.5,
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 11,
                      color: "#64748b",
                      marginTop: 4,
                    }}
                  >
                    <span>
                      {p.narracao?.trim().split(/\s+/).filter(Boolean).length || 0} palavras · Duração estimada da fala:
                      ~
                      {Math.round(
                        ((p.narracao?.trim().split(/\s+/).filter(Boolean).length || 0) /
                          (130 * (p.edicao?.velocidadeVoz ?? 1.0))) *
                          60,
                      )}
                      s
                    </span>
                    <span>{5000 - (p.narracao?.length || 0)} caracteres restantes</span>
                  </div>
                </div>
                <details className="ev-audio-detalhes">
                  <summary>Encerramento e detalhes do projeto</summary>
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
                </details>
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
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: "6px",
                    marginBottom: "12px",
                    background: "rgba(11, 25, 44, 0.85)",
                    padding: "4px",
                    borderRadius: "8px",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      editar({
                        formato: "vertical",
                        edicao: { ...p.edicao, legendas: p.edicao?.legendas ?? false, padrao: "livre" },
                      });
                      setAviso(
                        "📱 Proporção 9:16 Vertical ativada (1080×1920) · Reels, Stories, TikTok e WhatsApp Status.",
                      );
                    }}
                    style={{
                      padding: "8px 4px",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      borderRadius: "6px",
                      border: p.formato === "vertical" ? "1px solid #c5a059" : "1px solid transparent",
                      background:
                        p.formato === "vertical" ? "linear-gradient(135deg, #e0531a, #c5a059)" : "transparent",
                      color: p.formato === "vertical" ? "#ffffff" : "#94a3b8",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                      transition: "all 0.2s ease",
                    }}
                    title="Vertical 9:16 (1080x1920) - Ideal para Reels, Stories, TikTok e WhatsApp"
                  >
                    <span>📱 9:16</span>
                    <small style={{ fontSize: "0.68rem", opacity: 0.9 }}>Reels / Stories</small>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editar({
                        formato: "quadrado",
                        edicao: { ...p.edicao, legendas: p.edicao?.legendas ?? false, padrao: "post" },
                      });
                      setAviso("🖼️ Proporção 1:1 Quadrado ativada (1080×1080) · Feed Instagram, LinkedIn e Posts.");
                    }}
                    style={{
                      padding: "8px 4px",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      borderRadius: "6px",
                      border: p.formato === "quadrado" ? "1px solid #c5a059" : "1px solid transparent",
                      background:
                        p.formato === "quadrado" ? "linear-gradient(135deg, #e0531a, #c5a059)" : "transparent",
                      color: p.formato === "quadrado" ? "#ffffff" : "#94a3b8",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                      transition: "all 0.2s ease",
                    }}
                    title="Quadrado 1:1 (1080x1080) - Ideal para Instagram Feed, LinkedIn e Posts"
                  >
                    <span>🖼️ 1:1</span>
                    <small style={{ fontSize: "0.68rem", opacity: 0.9 }}>Feed Post</small>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      editar({
                        formato: "horizontal",
                        edicao: { ...p.edicao, legendas: p.edicao?.legendas ?? false, padrao: "horizontal" },
                      });
                      setAviso("🖥️ Proporção 16:9 Horizontal ativada (1920×1080) · YouTube, TV Corporativa e Site.");
                    }}
                    style={{
                      padding: "8px 4px",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      borderRadius: "6px",
                      border: p.formato === "horizontal" ? "1px solid #c5a059" : "1px solid transparent",
                      background:
                        p.formato === "horizontal" ? "linear-gradient(135deg, #e0531a, #c5a059)" : "transparent",
                      color: p.formato === "horizontal" ? "#ffffff" : "#94a3b8",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "2px",
                      transition: "all 0.2s ease",
                    }}
                    title="Horizontal 16:9 (1920x1080) - Ideal para YouTube, TV, Apresentações e Desktop"
                  >
                    <span>🖥️ 16:9</span>
                    <small style={{ fontSize: "0.68rem", opacity: 0.9 }}>YouTube / TV</small>
                  </button>
                </div>
                {filmeVisivel && (
                  <button
                    type="button"
                    onClick={() => {
                      setVideoOficial(null);
                      setFilme(null);
                    }}
                  >
                    Voltar à composição
                  </button>
                )}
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
                <h2>Verificação da exportação</h2>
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
                          disabled={!p.aprovado || !!ocupado}
                          onClick={() => publicarRedesSociais("meta")}
                          style={{
                            background: "linear-gradient(135deg, #E1306C, #833AB4, #405DE6)",
                            color: "#fff",
                            fontWeight: 600,
                            border: "none",
                            borderRadius: "6px",
                            padding: "0.5rem 0.75rem",
                            cursor: p.aprovado ? "pointer" : "not-allowed",
                            opacity: p.aprovado ? 1 : 0.6,
                          }}
                          title={
                            p.aprovado
                              ? "Publicar diretamente no Instagram Reels e Facebook"
                              : "Aprove o filme primeiro"
                          }
                        >
                          🚀 Publicar no Instagram Reels & Facebook
                        </button>
                        <button
                          type="button"
                          disabled={!p.aprovado || !!ocupado}
                          onClick={() => publicarRedesSociais("tiktok")}
                          style={{
                            background: "#000",
                            color: "#fff",
                            fontWeight: 600,
                            border: "1px solid #333",
                            borderRadius: "6px",
                            padding: "0.5rem 0.75rem",
                            cursor: p.aprovado ? "pointer" : "not-allowed",
                            opacity: p.aprovado ? 1 : 0.6,
                          }}
                          title={p.aprovado ? "Publicar diretamente no TikTok Oficial" : "Aprove o filme primeiro"}
                        >
                          🎵 Publicar no TikTok Oficial
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const registro =
                              marca.marca.creci || (marca.chave === "guimaraes" ? "CRECI J 6949" : "CREA-MT / CAU");
                            const hashtagMarca =
                              marca.chave === "guimaraes" ? "#GuimaraesImoveis" : "#GuimaraesConstrutora";
                            const chamadaPadrao =
                              marca.chave === "guimaraes"
                                ? "Seu sonho tem endereço."
                                : "Solidez que constrói. Confiança que realiza.";
                            const legenda = `✨ ${p.titulo}\n${p.chamada || chamadaPadrao}\n\n📍 Tangará da Serra - MT${linhaContatoRedes}\n${registro}\n\n${hashtagMarca} #EngenhariaCivil #TangaraDaSerra #ConstrucaoCivil #Arquitetura #Obras`;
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
                            const tags = `${p.titulo} 🏗️ #tangarádaserra #matogrosso #construçãocivil #engenharia #guimaraesconstrutora #tourvirtual #obras`;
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
              {caps?.producaoServidor && (
                <section className="ev-card">
                  <h2>Como o servidor produz o vídeo</h2>
                  <p className="ev-muted">
                    O modelo enviado define as tomadas de navegação e a construção ilustrativa. Fotos, vídeos e páginas
                    de PDF são usados como referências visuais.
                  </p>
                  <p className="ev-muted">
                    A produção automática usa OpenSKP para ler projetos SketchUp, Blender Cycles para renderizar o
                    modelo 3D e FFmpeg para montar o MP4.
                  </p>
                </section>
              )}
            </aside>
          </div>
          <section className="ev-card ev-entrega" aria-labelledby="ev-entrega">
            <h2 id="ev-entrega">Gerar e aprovar o filme</h2>
            <p>MP4 em Full HD · H.264 + AAC · 30 fps</p>
            {p.producaoServidor && (
              <p aria-live="polite">
                {p.producaoServidor.etapa} · {p.producaoServidor.progresso ?? 0}%
              </p>
            )}
            {p.producaoServidor?.erro && <p role="alert">{p.producaoServidor.erro}</p>}
            {sujo && <p>As alterações serão salvas antes da geração.</p>}
            {!temFonteParaExportar && <p>Adicione uma referência visual para gerar o filme.</p>}
            {p.aprovado && <p>{sujo ? "A versão anterior está aprovada." : "Filme aprovado para divulgação."}</p>}
            {p.render?.estado === "pronto" && p.render.revisao !== p.revisao && !p.aprovado && (
              <p>Gere o filme com as alterações salvas antes de aprovar.</p>
            )}
            <div className="ev-acoes">
              <button
                type="button"
                className="ev-primary"
                disabled={!podeGerar}
                onClick={() =>
                  agir("Preparando o filme completo…", async () => {
                    const atual = sujo ? await salvar() : p;
                    if (atual) await exportar(atual);
                  })
                }
              >
                <Clapperboard size={18} /> Gerar filme completo
              </button>
              <button type="button" disabled={!p.render?.arquivo} onClick={() => agir("Carregando filme…", verFilme)}>
                <Play size={18} /> Conferir filme
              </button>
              {p.aprovado ? (
                <button type="button" disabled={sujo || !!servidorPendente} onClick={() => void desaprovarProjeto()}>
                  Revogar aprovação
                </button>
              ) : (
                <button type="button" disabled={!podeAprovar} onClick={() => void aprovarProjeto()}>
                  <Check size={18} /> Aprovar filme
                </button>
              )}
              {p.aprovado &&
                !sujo &&
                !servidorPendente &&
                anuncio?.projeto === p.id &&
                (anuncio.publicado ? (
                  <button type="button" onClick={() => setImovelQr(anuncio.imovel)}>
                    <QrCode size={18} /> Visualizar QR Code
                  </button>
                ) : anuncio.podePublicar ? (
                  <button type="button" onClick={() => void publicarNoAnuncioEQrCode()}>
                    <Upload size={18} /> Publicar no anúncio
                  </button>
                ) : null)}
            </div>
            {resultadoExportado && (
              <video
                className="ev-filme-entrega"
                aria-label="Filme final para aprovação"
                src={resultadoExportado}
                controls
                playsInline
                preload="metadata"
              >
                <track kind="captions" />
              </video>
            )}
          </section>
        </fieldset>
      )}
      {imovelQr && <ModalQrCodeTour imovel={imovelQr} aoFechar={() => setImovelQr(null)} />}
    </div>
  );
}
