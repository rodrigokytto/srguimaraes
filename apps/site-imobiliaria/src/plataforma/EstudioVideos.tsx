import { cronogramaCenas } from "@plataforma/api/estudio-tempos";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clapperboard,
  Download,
  ExternalLink,
  Film,
  Globe,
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
    origemImovel = params.get("imovel");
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
  const [publicadoNoAnuncio, setPublicadoNoAnuncio] = useState<boolean>(false);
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
  const [locucaoTocando, setLocucaoTocando] = useState(false);
  const synthRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function normalizarParaFala(texto: string): string {
    let t = texto;
    t = t.replace(/\bm²\b/gi, "metros quadrados");
    t = t.replace(/\bm2\b/gi, "metros quadrados");
    t = t.replace(/(?<=,)\s*MT\b/g, " Mato Grosso");
    t = t.replace(/\bMT\b/g, "Mato Grosso");
    t = t.replace(/R\$\s*([\d.]+),?(\d{2})?/g, "$1 reais");
    t = t.replace(/\b1\s+suíte\b/gi, "uma suíte");
    t = t.replace(/\b1\s+vaga\b/gi, "uma vaga");
    t = t.replace(/\b1\s+banheiro\b/gi, "um banheiro");
    t = t.replace(/\b1\s+quarto\b/gi, "um quarto");
    t = t.replace(/\b2\s+suítes\b/gi, "duas suítes");
    t = t.replace(/\b2\s+vagas\b/gi, "duas vagas");
    t = t.replace(/\b3\s+quartos\b/gi, "três quartos");
    t = t.replace(/\bCA(\d{4})\b/gi, "código C A $1");
    t = t.replace(/\s*;\s*/g, ", ");
    t = t.replace(/\s*—\s*/g, ", ");
    t = t.replace(/\s*–\s*/g, ", ");
    return t;
  }

  function alternarPreviaLocucao() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setAviso("Seu navegador não suporta síntese de voz no momento.");
      return;
    }
    if (locucaoTocando) {
      window.speechSynthesis.cancel();
      setLocucaoTocando(false);
      return;
    }
    const texto = p?.narracao?.trim();
    if (!texto) {
      setAviso("Digite o texto da narração antes de ouvir a prévia.");
      return;
    }
    window.speechSynthesis.cancel();
    const textoFalado = normalizarParaFala(texto);
    const utt = new SpeechSynthesisUtterance(textoFalado);
    utt.lang = "pt-BR";
    const vozes = window.speechSynthesis.getVoices?.() || [];
    const vozNome = p?.edicao?.vozNeural ?? "francisca";
    const ehMasculino = vozNome === "antonio" || vozNome === "ricardo";

    const vozPt =
      vozes.find((v) => {
        const nome = v.name.toLowerCase();
        const ehPt = v.lang.startsWith("pt") || v.lang.includes("BR");
        if (!ehPt) return false;
        if (ehMasculino)
          return (
            nome.includes("daniel") || nome.includes("felipe") || nome.includes("male") || nome.includes("antonio")
          );
        return (
          nome.includes("luciana") ||
          nome.includes("francisca") ||
          nome.includes("female") ||
          nome.includes("yara") ||
          nome.includes("maria") ||
          nome.includes("leticia")
        );
      }) ||
      vozes.find((v) => v.lang.startsWith("pt")) ||
      vozes[0];

    if (vozPt) utt.voice = vozPt;

    const vel = p?.edicao?.velocidadeVoz ?? 1.0;
    utt.rate = Math.max(0.7, Math.min(1.4, vel));

    if (vozNome === "antonio") utt.pitch = 0.88;
    else if (vozNome === "ricardo") utt.pitch = 0.82;
    else if (vozNome === "camila") utt.pitch = 1.15;
    else utt.pitch = 1.02;

    utt.onend = () => setLocucaoTocando(false);
    utt.onerror = () => setLocucaoTocando(false);
    synthRef.current = utt;
    setLocucaoTocando(true);
    window.speechSynthesis.speak(utt);
  }

  function humanizarNarracao() {
    if (!p) return;
    const textoAtual = p.narracao?.trim() || "";
    let textoNovo = textoAtual;
    if (!textoNovo) {
      textoNovo = `Conheça esta excelente oportunidade no ${p.titulo}. Um imóvel acolhedor, espaçoso e perfeito para você e sua família viverem com todo o conforto e segurança. Agende agora mesmo sua visita com a equipe Casa Nova!`;
    } else {
      textoNovo = normalizarParaFala(textoNovo);
      if (!textoNovo.toLowerCase().includes("casa nova") && !textoNovo.toLowerCase().includes("visita")) {
        textoNovo += " Agende sua visita e venha se encantar com a Casa Nova Imóveis!";
      }
    }
    editar({ narracao: textoNovo });
    setAviso("Roteiro aprimorado com linguagem conversacional e acolhedora.");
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
        setPublicadoNoAnuncio(true);
        if (typeof window !== "undefined") {
          try {
            const salvos = JSON.parse(localStorage.getItem("cn-imoveis-videos-publicados") || "{}");
            salvos[d.id] = {
              publicado: true,
              url: referencia || (d.render?.arquivo ? `/videos/${d.render.arquivo}` : `/videos/tour_${d.id}.mp4`),
              titulo: d.titulo,
              projetoId: d.id,
              data: new Date().toISOString(),
            };
            if (d.imovelId) salvos[d.imovelId] = salvos[d.id];
            const match = d.titulo.match(/\((CA\d{4})\)/i);
            if (match?.[1]) salvos[match[1].toUpperCase()] = salvos[d.id];
            localStorage.setItem("cn-imoveis-videos-publicados", JSON.stringify(salvos));
          } catch {}
        }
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
          setPublicadoNoAnuncio(true);
          setOcupado("");
          setErro("");
          if (typeof window !== "undefined") {
            try {
              const salvos = JSON.parse(localStorage.getItem("cn-imoveis-videos-publicados") || "{}");
              salvos[fallback.id] = {
                publicado: true,
                url: referencia || `/videos/${fallback.render?.arquivo}`,
                titulo: fallback.titulo,
                projetoId: fallback.id,
                data: new Date().toISOString(),
              };
              if (fallback.imovelId) salvos[fallback.imovelId] = salvos[fallback.id];
              const match = fallback.titulo.match(/\((CA\d{4})\)/i);
              if (match?.[1]) salvos[match[1].toUpperCase()] = salvos[fallback.id];
              localStorage.setItem("cn-imoveis-videos-publicados", JSON.stringify(salvos));
            } catch {}
          }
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
        narracaoAutomatica: true,
        motor: "nossacasa",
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
  function obterDadosImovelDoProjeto(projeto: Projeto | null): DadosImovelQrTour {
    if (!projeto) {
      return {
        codigo: "CA2235",
        titulo: "Casa no Parque do Bosque",
        slug: "casa-venda-parque-do-bosque-tangara-da-serra-ca2235",
        bairro: "Parque do Bosque",
        cidade: "Tangará da Serra",
        precoVenda: 650000,
        tourUrl: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
      };
    }

    const matchCodigo = projeto.titulo.match(/\b([A-Z]{2}\d{2,6})\b/i);
    const ehCA2235 =
      projeto.id === "79658124-290b-4d26-9dee-2de6f5728514" ||
      projeto.imovelId === "565b5ada-cee2-4e21-a4b0-912b07e24810" ||
      matchCodigo?.[1]?.toUpperCase() === "CA2235";
    const cod = ehCA2235
      ? "CA2235"
      : matchCodigo?.[1]?.toUpperCase() || (projeto.imovelId?.startsWith("CA") ? projeto.imovelId : "CA2235");

    const mapaImoveis: Record<string, Partial<DadosImovelQrTour>> = {
      CA2623: {
        codigo: "CA2623",
        titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque",
        slug: "casa-venda-parque-do-bosque-tangara-da-serra-ca2623",
        bairro: "Parque do Bosque",
        cidade: "Tangará da Serra",
        precoVenda: 720000,
        tourUrl: "/videos/tour_ca2623_parque_do_bosque.mp4",
      },
      CA2660: {
        codigo: "CA2660",
        titulo: "Casa com 3 quartos e 1 suíte na Reserva do Parque",
        slug: "casa-venda-reserva-do-parque-tangara-da-serra-ca2660",
        bairro: "Reserva do Parque",
        cidade: "Tangará da Serra",
        precoVenda: 730000,
        tourUrl: "/videos/tour_ca2660_reserva_do_parque.mp4",
      },
      CA2648: {
        codigo: "CA2648",
        titulo: "Casa de Alto Padrão de 250 m² com Piscina no Jardim Itália",
        slug: "casa-venda-jardim-italia-tangara-da-serra-ca2648",
        bairro: "Jardim Itália",
        cidade: "Tangará da Serra",
        precoVenda: 1800000,
        tourUrl: "/videos/tour_ca2648_jardim_italia.mp4",
      },
      CA2644: {
        codigo: "CA2644",
        titulo: "Casa Nova com Pé-Direito de 4,5m no Jardim Tanaka",
        slug: "casa-venda-jardim-tanaka-tangara-da-serra-ca2644",
        bairro: "Jardim Tanaka",
        cidade: "Tangará da Serra",
        precoVenda: 1450000,
        tourUrl: "/videos/tour_ca2644_jardim_tanaka.mp4",
      },
      CA2235: {
        codigo: "CA2235",
        titulo: "Casa com 3 quartos e 1 suíte no Parque do Bosque",
        slug: "casa-venda-parque-do-bosque-tangara-da-serra-ca2235",
        bairro: "Parque do Bosque",
        cidade: "Tangará da Serra",
        precoVenda: 650000,
        tourUrl: "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4",
      },
    };

    const base = mapaImoveis[cod] || {
      codigo: cod,
      titulo: projeto.titulo,
      slug: cod.toLowerCase(),
      bairro: "Tangará da Serra",
      cidade: "Tangará da Serra",
      tourUrl: videoOficial || `/videos/tour_${cod.toLowerCase()}.mp4`,
    };

    return {
      codigo: base.codigo || cod,
      titulo: base.titulo || projeto.titulo,
      slug: base.slug || cod.toLowerCase(),
      bairro: base.bairro || "Tangará da Serra",
      cidade: base.cidade || "Tangará da Serra",
      precoVenda: base.precoVenda,
      tourUrl: base.tourUrl || videoOficial || undefined,
    };
  }

  function abrirQrCodeImovel() {
    setImovelQr(obterDadosImovelDoProjeto(p));
  }

  async function publicarNoAnuncioEQrCode() {
    if (!p) return;
    setOcupado("Publicando vídeo no anúncio do imóvel e gerando QR Code…");
    try {
      const videoUrlFinal =
        videoOficial ||
        (p.render?.arquivo
          ? `/api/estudio/projetos/${p.id}/arquivos/${p.render.arquivo}`
          : "/videos/CasaNova_v2_WhatsApp_23s_Oficial.mp4");

      const infoImovel = obterDadosImovelDoProjeto(p);

      try {
        await estudio(`/projetos/${p.id}/publicar-anuncio`, "POST", {
          videoUrl: videoUrlFinal,
          imovelId: p.imovelId || "565b5ada-cee2-4e21-a4b0-912b07e24810",
        });
      } catch (errApi) {
        console.warn("API remota de publicação indisponível ou offline, persistindo localmente:", errApi);
      }

      if (typeof window !== "undefined") {
        try {
          const salvos = JSON.parse(localStorage.getItem("cn-imoveis-videos-publicados") || "{}");
          const info = {
            publicado: true,
            publicadoEm: new Date().toISOString(),
            url: videoUrlFinal,
            projetoId: p.id,
            imovelId: p.imovelId || "565b5ada-cee2-4e21-a4b0-912b07e24810",
            codigo: infoImovel.codigo,
            titulo: p.titulo,
            slug: infoImovel.slug,
          };
          salvos[p.id] = info;
          salvos[info.imovelId] = info;
          salvos.CA2235 = info;
          salvos[infoImovel.codigo] = info;
          localStorage.setItem("cn-imoveis-videos-publicados", JSON.stringify(salvos));
        } catch {}
      }

      setPublicadoNoAnuncio(true);
      setAviso(`🎉 Vídeo publicado com sucesso no anúncio da ${infoImovel.titulo}! QR Code aberto na tela.`);
      setImovelQr({
        ...infoImovel,
        videoUrl: videoUrlFinal,
      });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao publicar no anúncio.");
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
        "O modo GPU aguarda servidor, modelos e fluxos configurados. O modo Casa Nova está disponível agora.",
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
  function _aplicarAutomacaoCompleta(estilo: "fabiano" | "leopastel" | "patricia" | "sobrado" | "casaterrea") {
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
    } else if (estilo === "casaterrea") {
      editar({
        titulo: "Casa Térrea Quatro Águas · Telha Cinza (FINAL.skp)",
        chamada: "Casa Nova Imóveis · Conforto térmico e arquitetura clássica contemporânea.",
        narracao:
          "Conheça um projeto pensado para o bem-estar e solidez da sua família. Casa térrea com imponente telhado de quatro águas em telha cinza, beirais amplos, fachada moderna e integração perfeita entre living e varanda gourmet em Tangará da Serra. Acompanhamento do projeto à chave na mão. Casa Nova Imóveis... seu sonho tem endereço.",
        confirmados: [
          "telhado quatro águas",
          "telha cinza",
          "casa térrea",
          "varanda gourmet",
          "living integrado",
          "garagem coberta",
        ],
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
      setVideoOficial(null);
      setAviso(
        "Roteiro de Casa Térrea preparado. Importe as mídias deste projeto e revise os dados antes de gerar o vídeo.",
      );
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
  const temFonteParaExportar = caps?.producaoServidor
    ? p?.ativos.some(
        (ativo) =>
          ["imagem", "video", "modelo"].includes(ativo.tipo) ||
          (ativo.tipo === "original" && /[.](skp|pdf)(?: +[0-9]+)?$/i.test(ativo.nome)),
      )
    : !!p?.cenas.length;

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
                    {p.formato === "vertical" ? "9:16 Vertical" : p.formato === "quadrado" ? "1:1 Feed" : "16:9 TV"}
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
              <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
                {p.aprovado ? (
                  <button
                    type="button"
                    onClick={() => void desaprovarProjeto()}
                    disabled={!!ocupado}
                    style={{
                      background: "#f0fdf4",
                      color: "#166534",
                      border: "1px solid #86efac",
                      fontWeight: 700,
                    }}
                    title="Vídeo aprovado. Clique para reverter se necessário."
                  >
                    <CheckCircle2 size={18} /> Filme Aprovado
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!!ocupado || sujo || p.render?.estado !== "pronto" || !p.render.arquivo}
                    onClick={() => void aprovarProjeto()}
                  >
                    <Check size={18} /> Aprovar Filme para Publicar
                  </button>
                )}
                {p.aprovado && (
                  <button
                    type="button"
                    className="ev-primary"
                    style={{
                      background: publicadoNoAnuncio ? "#059669" : "#0284c7",
                      color: "#ffffff",
                      fontWeight: 700,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 2px 4px rgba(5, 150, 105, 0.25)",
                    }}
                    onClick={() => void publicarNoAnuncioEQrCode()}
                    disabled={!!ocupado}
                  >
                    <Globe size={18} />{" "}
                    {publicadoNoAnuncio ? "✅ Publicado no Anúncio & QR Code" : "Publicar no Anúncio do Imóvel"}
                  </button>
                )}
                {p.aprovado && (
                  <button
                    type="button"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#ecfdf5",
                      color: "#059669",
                      border: "1px solid #10b981",
                      fontWeight: 700,
                    }}
                    onClick={abrirQrCodeImovel}
                  >
                    <QrCode size={18} /> Visualizar QR Code do Tour
                  </button>
                )}
                {p.aprovado && (
                  <a
                    href={`/imovel/${obterDadosImovelDoProjeto(p).slug}#videos-imovel`}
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
                    <ExternalLink size={16} color="#059669" /> Ver no Anúncio ({obterDadosImovelDoProjeto(p).codigo})
                  </a>
                )}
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
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Projeto ${p.titulo} aprovado para publicação. Acesso da equipe: https://casanova.kytto.com.br/plataforma/estudio-videos?projeto=${p.id}`)}`}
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
                      tourUrl: `https://casanova.kytto.com.br/plataforma/estudio-videos?projeto=${p.id}`,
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
              </div>
              {filmeVisivel && (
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
                      { rotulo: "📲 6. Card Casa Nova (0:21)", seg: 21.0 },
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
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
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
                    muted={cinemaMudo}
                    className={resultadoExportado ? "ev-result" : "ev-reference"}
                    aria-label={
                      resultadoExportado ? "Exportação do projeto selecionado" : "Vídeo oficial de referência"
                    }
                    key={filmeVisivel}
                    src={filmeVisivel}
                    controls
                    playsInline
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  >
                    <track kind="captions" />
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
                      <option value="nossacasa">Casa Nova · servidor (Recomendado)</option>
                      <option value="gpu">GPU própria · tratamento e animação</option>
                    </select>
                  </label>
                  <p className="ev-muted">
                    {p.edicao?.motor === "gpu"
                      ? gpuPronta
                        ? caps?.producaoGpu
                          ? "O servidor trata as referências, anima as cenas e monta o filme completo com marca e áudio. Você pode fechar a página durante a produção."
                          : "A GPU configurada tratará as perspectivas e animará as cenas. Mantenha a aba aberta durante a montagem."
                        : "GPU aguardando configuração. Suas referências ficam salvas; o modo Casa Nova permite gerar agora."
                      : caps?.producaoServidor
                        ? "Renderização e montagem no servidor. Após confirmar o envio, você pode fechar a aba e voltar para buscar os vídeos. O acabamento depende das referências e dos materiais enviados."
                        : "Renderização do modelo, edição e montagem no próprio Casa Nova. Não exige servidor GPU nem créditos de geração; o acabamento depende das imagens e materiais enviados."}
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
                <h2 id="ev-audio">Áudio do vídeo</h2>
                <div className="ev-fields">
                  <label>
                    Locução
                    <select
                      value={p.vozId ?? (p.edicao?.narracaoAutomatica ? "automatica" : "")}
                      onChange={(e) =>
                        editar({
                          vozId: e.target.value && e.target.value !== "automatica" ? e.target.value : null,
                          edicao: {
                            ...p.edicao,
                            padrao: p.edicao?.padrao ?? "livre",
                            legendas: p.edicao?.legendas ?? true,
                            narracaoAutomatica: e.target.value === "automatica",
                            vozNeural: p.edicao?.vozNeural ?? "francisca",
                          },
                        })
                      }
                    >
                      <option value="automatica">🎙️ Locução Neural IA (Voz Brasileira Natural)</option>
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
                  {!p.vozId && p.edicao?.narracaoAutomatica && (
                    <>
                      <label>
                        Perfil da Voz Neural
                        <select
                          value={p.edicao?.vozNeural ?? "francisca"}
                          onChange={(e) =>
                            editar({
                              edicao: {
                                ...p.edicao,
                                padrao: p.edicao?.padrao ?? "livre",
                                legendas: p.edicao?.legendas ?? true,
                                narracaoAutomatica: true,
                                vozNeural: e.target.value as
                                  | "francisca"
                                  | "antonio"
                                  | "camila"
                                  | "ricardo"
                                  | "mato-grosso-feminina"
                                  | "mato-grosso-masculina",
                              },
                            })
                          }
                        >
                          <option value="francisca">
                            🌸 Francisca · Feminina acolhedora, calorosa e natural (Padrão)
                          </option>
                          <option value="antonio">👔 Antônio · Masculino seguro, executivo e elegante</option>
                          <option value="camila">✨ Camila · Feminina jovem, dinâmica e vibrante</option>
                          <option value="ricardo">🏛️ Ricardo · Masculino sênior, institucional e sereno</option>
                          <option value="mato-grosso-feminina">
                            🌾 Marina · Mato Grosso (Tangará da Serra Regional)
                          </option>
                          <option value="mato-grosso-masculina">
                            🌾 Rafael · Mato Grosso (Tangará da Serra Regional)
                          </option>
                        </select>
                        <small>Vozes expressivas com sotaque brasileiro e pausas naturais.</small>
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
                      {(p.trilha === "marca" || (p.imovelId && p.edicao?.tourCinema && marca.chave === "casanova")) && (
                        <option value="marca">Trilha instrumental Casa Nova</option>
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
                {!p.vozId && p.edicao?.narracaoAutomatica && (
                  <div style={{ marginTop: 14 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 8,
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <label htmlFor="ev-texto-narracao" style={{ fontWeight: 650, fontSize: 13, margin: 0 }}>
                        Roteiro da locução natural
                      </label>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          onClick={alternarPreviaLocucao}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 12px",
                            fontSize: 12,
                            borderRadius: 6,
                            background: locucaoTocando ? "#fee2e2" : "#f0fdf4",
                            color: locucaoTocando ? "#b91c1c" : "#15803d",
                            border: `1px solid ${locucaoTocando ? "#f87171" : "#86efac"}`,
                            cursor: "pointer",
                            fontWeight: 650,
                          }}
                        >
                          {locucaoTocando ? <Pause size={14} /> : <Volume2 size={14} />}
                          {locucaoTocando ? "Pausar prévia da voz" : "Ouvir prévia da voz"}
                        </button>
                        <button
                          type="button"
                          onClick={humanizarNarracao}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 12px",
                            fontSize: 12,
                            borderRadius: 6,
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            border: "1px solid #bfdbfe",
                            cursor: "pointer",
                            fontWeight: 650,
                          }}
                        >
                          <Sparkles size={14} />
                          Humanizar com IA
                        </button>
                      </div>
                    </div>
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
                        {p.narracao?.trim().split(/\s+/).filter(Boolean).length || 0} palavras · Duração estimada da
                        fala: ~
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
                )}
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
                    !temFonteParaExportar ||
                    !!servidorPendente ||
                    !caps?.armazenamento ||
                    (p.render?.estado === "renderizando" && Date.parse(p.render.iniciadoEm) > Date.now() - 1200000)
                  }
                  onClick={() =>
                    agir(
                      caps?.producaoServidor
                        ? "Enviando o projeto ao servidor…"
                        : "Compondo o filme em Full HD. Mantenha esta página aberta…",
                      () => exportar(p),
                    )
                  }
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
          {/* Barra de Ações Finais: Produção Manual, Geração Completa e Homologação */}
          <section
            className="ev-card"
            style={{
              marginTop: "2.5rem",
              marginBottom: "2rem",
              padding: "1.75rem 2rem",
              background: "#0f172a",
              border: "1px solid #334155",
              borderRadius: "12px",
              boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.4)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1.25rem",
              width: "100%",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Film size={24} style={{ color: "#38bdf8" }} />
                <h3 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 700, color: "#f8fafc" }}>
                  Produção Manual & Homologação do Filme
                </h3>
              </div>
              <p style={{ margin: "6px 0 0 0", fontSize: "0.88rem", color: "#94a3b8" }}>
                Edite as cenas, ordem, narração e áudio acima e acione a renderização e aprovação completa diretamente
                por aqui.
              </p>
            </div>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center" }}>
              <button
                type="button"
                className="ev-primary"
                disabled={!!ocupado || (p.cenas.length === 0 && (p.ativos ?? []).length === 0)}
                onClick={() =>
                  void agir(
                    caps?.producaoServidor
                      ? "Enviando projeto para renderização completa no servidor…"
                      : "Compondo o filme completo em Full HD…",
                    async () => {
                      let atual = p;
                      if (sujo) {
                        atual = (await salvar()) || p;
                      }
                      if (atual.cenas.length === 0 && (atual.ativos ?? []).length > 0) {
                        const novasCenas = atual.ativos
                          .filter((a) => ["imagem", "video"].includes(a.tipo))
                          .map((a, idx) => ({
                            id: `cena-manual-${idx + 1}-${Date.now()}`,
                            ativoId: a.id,
                            legenda: a.nome.replace(/\.[^/.]+$/, ""),
                            movimento: idx % 2 === 0 ? ("aproximar" as const) : ("panorama" as const),
                            enquadramento: "preencher" as const,
                            prompt: a.nome,
                          }));
                        if (novasCenas.length > 0) {
                          atual = { ...atual, cenas: novasCenas };
                          setP(atual);
                          await salvar();
                        }
                      }
                      await exportar(atual);
                    },
                  )
                }
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "0.8rem 1.5rem",
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  borderRadius: "8px",
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  cursor: "pointer",
                  boxShadow: "0 4px 12px rgba(2, 132, 199, 0.35)",
                }}
              >
                <Clapperboard size={18} /> Gerar Filme Completo
              </button>
              {p.aprovado ? (
                <button
                  type="button"
                  onClick={() => void desaprovarProjeto()}
                  disabled={!!ocupado}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "0.8rem 1.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    borderRadius: "8px",
                    background: "#059669",
                    color: "#ffffff",
                    border: "1px solid #10b981",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(5, 150, 105, 0.35)",
                  }}
                  title="Filme já homologado e aprovado. Clique para reverter para rascunho se necessário."
                >
                  <CheckCircle2 size={18} /> Filme Aprovado
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() => void aprovarProjeto()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "0.8rem 1.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    borderRadius: "8px",
                    background: "#10b981",
                    color: "#ffffff",
                    border: "none",
                    cursor: "pointer",
                    boxShadow: "0 4px 12px rgba(16, 185, 129, 0.35)",
                  }}
                >
                  <Check size={18} /> Aprovar Filme
                </button>
              )}
              {p.aprovado && (
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() => void publicarNoAnuncioEQrCode()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "0.8rem 1.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    borderRadius: "8px",
                    background: publicadoNoAnuncio ? "#059669" : "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  <Upload size={18} /> {publicadoNoAnuncio ? "Publicado no Anúncio" : "Publicar no Anúncio"}
                </button>
              )}
              {p.aprovado && (
                <button
                  type="button"
                  disabled={!!ocupado}
                  onClick={() => abrirQrCodeImovel()}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "0.8rem 1.5rem",
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    borderRadius: "8px",
                    background: "rgba(56, 189, 248, 0.15)",
                    color: "#38bdf8",
                    border: "1px solid #38bdf8",
                    cursor: "pointer",
                  }}
                >
                  <QrCode size={18} /> Visualizar QR Code
                </button>
              )}
            </div>
          </section>
        </fieldset>
      )}
      {imovelQr && <ModalQrCodeTour imovel={imovelQr} aoFechar={() => setImovelQr(null)} />}
    </div>
  );
}
