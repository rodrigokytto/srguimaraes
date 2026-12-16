import {
  AlertCircle,
  Building,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Hammer,
  HardHat,
  HelpCircle,
  Layers,
  Palette,
  Pipette,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Truck,
  UploadCloud,
  Wrench,
  Zap,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos } from "../lib/formatadores";
import "./kytto-ia-projeto.css";
import { ehPlanilha, type LinhaQuantitativo, lerArquivoQuantitativos } from "./quantitativos-planilha";

/** Chave de passagem da BOM para a Mesa de Compras (lida uma vez e apagada). */
export const CHAVE_PREFILL_MESA_COMPRAS = "kytto:prefill-mesa-compras";

const UNIDADE_SUPRIMENTO: Record<string, string> = {
  "m²": "m2",
  "m³": "m3",
  un: "un",
  kg: "kg",
  m: "m",
  l: "l",
  saco: "saco",
  barra: "barra",
  rolo: "rolo",
  lata: "lata",
  t: "kg",
};

export interface PrefillMesaCompras {
  obraId: string;
  obraNome: string;
  ufDestino: string;
  cidadeDestino: string;
  itens: Array<{
    codigo?: string;
    termo: string;
    categoria: string;
    quantidade: number;
    unidade: string;
    precoReferenciaCentavos?: number;
    perdaTecnicaPct?: number;
  }>;
}

/** Arquivo do projeto pronto para a leitura inteligente (PDF/imagem em base64; IFC/DXF/TXT em texto). */
export interface ConteudoArquivoIa {
  nome: string;
  tipoMime: string;
  base64?: string;
  texto?: string;
}

const EXT_IMAGEM_PDF = new Set(["pdf", "png", "jpg", "jpeg", "webp", "gif"]);
const EXT_TEXTO_PROJETO = new Set(["ifc", "dxf", "txt"]);
const MIME_IMAGEM_PDF: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};
export const LIMITE_ARQUIVO_IA_BYTES = 14 * 1024 * 1024;
export const LIMITE_TOTAL_IA_BYTES = 18 * 1024 * 1024;

function extensao(nome: string): string {
  return (nome.toLowerCase().split(".").pop() ?? "").trim();
}

/** Lê o arquivo do projeto no navegador: PDF/imagem → base64; IFC/DXF/TXT → texto. */
export async function lerConteudoProjetoIa(f: File): Promise<ConteudoArquivoIa | null> {
  const ext = extensao(f.name);
  if (EXT_IMAGEM_PDF.has(ext)) {
    const buf = new Uint8Array(await f.arrayBuffer());
    let bin = "";
    const passo = 0x8000;
    for (let i = 0; i < buf.length; i += passo) bin += String.fromCharCode(...buf.subarray(i, i + passo));
    return { nome: f.name, tipoMime: MIME_IMAGEM_PDF[ext] ?? f.type, base64: btoa(bin) };
  }
  if (EXT_TEXTO_PROJETO.has(ext)) {
    return { nome: f.name, tipoMime: "text/plain", texto: await f.text() };
  }
  return null;
}

const nomeDeArquivo = (nome: string) =>
  nome
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();

// Tipos inferidos da API de mod-construtora
type DetalhesProjeto = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.importarEDetalhar.mutate>>;
type ProjetoPredefinido = Awaited<ReturnType<typeof api.construtora.kyttoIaProjetos.predefinidos.query>>[number];

export type PadraoImovel = "mcmv" | "medio_padrao" | "alto_padrao" | "luxo" | "super_luxo" | "top_luxo";

interface ArquivoAnexoUI {
  id: string;
  nomeArquivo: string;
  tipoDisciplina: "ARQUITETONICO" | "ESTRUTURAL" | "HIDRAULICO" | "ELETRICO" | "MEMORIAL_DESCRITIVO" | "OUTRO";
  tamanhoBytes: number;
  formato: string;
  dataUpload: string;
  resumoExtracao?: string;
}

interface InfoPadrao {
  id: PadraoImovel;
  rotulo: string;
  subtitulo: string;
  cubM2: string;
  descricao: string;
  acabamentoDestaque: string;
}

const PADROES_CONFIG: InfoPadrao[] = [
  {
    id: "mcmv",
    rotulo: "Minha Casa Minha Vida",
    subtitulo: "Econômico · Caixa / FGTS",
    cubM2: "R$ 2.180 / m²",
    descricao: "Otimização máxima de custos, racionalização e subsídios habitacionais.",
    acabamentoDestaque: "Cerâmica PEI-4, louças Celite/Deca básica, esquadrias alumínio natural 25.",
  },
  {
    id: "medio_padrao",
    rotulo: "Médio Padrão",
    subtitulo: "Convencional · Conforto",
    cubM2: "R$ 3.120 / m²",
    descricao: "Equilíbrio de durabilidade, conforto térmico e excelente custo-benefício.",
    acabamentoDestaque: "Porcelanato 60x60 acetinado, Deca Monte Carlo / Docol City, esquadrias Suprema preta.",
  },
  {
    id: "alto_padrao",
    rotulo: "Alto Padrão",
    subtitulo: "Refinado · Moderno",
    cubM2: "R$ 4.850 / m²",
    descricao: "Acabamentos contemporâneos refinados, gesso tabicado e persianas integradas.",
    acabamentoDestaque: "Porcelanatos 90x90 polidos, monocomandos Docol Stillo / Deca Polo, linha Gold.",
  },
  {
    id: "luxo",
    rotulo: "Luxo",
    subtitulo: "Sofisticado · Automação",
    cubM2: "R$ 7.400 / m²",
    descricao: "Grandes formatos, metais nobres em preto fosco, fechadura biométrica e automação.",
    acabamentoDestaque: "Porcelanatos 120x120, metais Black Matte / Brushed Gold, fechadura digital.",
  },
  {
    id: "super_luxo",
    rotulo: "Super Luxo",
    subtitulo: "Exclusivo · Lastras & Mármores",
    cubM2: "R$ 11.800 / m²",
    descricao: "Lastras italianas, mármores nobres, vidro acústico duplo e ar-condicionado central VRF.",
    acabamentoDestaque: "Lastras 160x320, mármore Calacatta/Nero, Hansgrohe Axor / Kohler, esquadria acústica.",
  },
  {
    id: "top_luxo",
    rotulo: "Exclusiva Top Luxo",
    subtitulo: "Monumental · Alta Engenharia",
    cubM2: "R$ 19.500 / m²",
    descricao: "Obra de arte sob medida: esquadrias alemãs termoacústicas, usina solar, subestação e spa.",
    acabamentoDestaque: "Schüco/Reynaers, Kohler Purist Gold, subestação 150kVA, spa aquecido privativo.",
  },
];

const reais = (centavos: number) => formatarMoedaCentavos(centavos);

export default function KyttoIaImportarProjetoDetalhamento() {
  // Estados de dados e carregamento
  const [carregando, setCarregando] = useState(false);
  const [cotandoMultiLocais, setCotandoMultiLocais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Projetos predefinidos para carga rápida
  const [predefinidos, setPredefinidos] = useState<ProjetoPredefinido[]>([]);

  // Parâmetros do projeto
  const [padraoSelecionado, setPadraoSelecionado] = useState<PadraoImovel>("medio_padrao");
  const [nomeObra, setNomeObra] = useState("");
  // Vazio = a IA descobre no próprio projeto (área, pavimentos e padrão).
  const [areaM2, setAreaM2] = useState<number | undefined>(undefined);
  const [pavimentos, setPavimentos] = useState<number | undefined>(undefined);
  const [cidadeDestino, setCidadeDestino] = useState("Tangará da Serra");
  const [mostrarMemorialTexto, setMostrarMemorialTexto] = useState(false);
  const [memorialTexto, setMemorialTexto] = useState("");

  // =========================================================================
  // PREFERÊNCIAS DE MARCAS DO CLIENTE (SOLICITAÇÕES ESPECÍFICAS)
  // =========================================================================
  const [marcaAco, setMarcaAco] = useState("Gerdau");
  const [marcaCimento, setMarcaCimento] = useState("Votorantim");
  const [marcaTubos, setMarcaTubos] = useState("Tigre");
  const [marcaLoucas, setMarcaLoucas] = useState("Deca");
  const [marcaPisos, setMarcaPisos] = useState("Portobello");
  const [marcaTintas, setMarcaTintas] = useState("Suvinil");
  const [marcaEsquadrias, setMarcaEsquadrias] = useState("Linha Suprema Alumínio");
  const [marcaEletrica, setMarcaEletrica] = useState("Schneider Electric");
  const [marcasPersonalizadas, setMarcasPersonalizadas] = useState("");

  // =========================================================================
  // PARÂMETROS TÉCNICOS & ESTRUTURAIS PÓS-ANEXO
  // =========================================================================
  const [tipoFundacao, setTipoFundacao] = useState("Estacas Hélice Contínua");
  const [fckConcreto, setFckConcreto] = useState("Fck 30 MPa");
  const [tipoAlvenaria, setTipoAlvenaria] = useState("Bloco Cerâmico Furado");
  const [tipoCobertura, setTipoCobertura] = useState("Telha Termoacústica PIR");
  const [criterioSuprimentos, setCriterioSuprimentos] = useState("Menor TCO (Frete + DIFAL)");

  // Arquivos anexados (nada de exemplo: só o que o usuário enviar)
  const [arquivos, setArquivos] = useState<ArquivoAnexoUI[]>([]);
  const [planilha, setPlanilha] = useState<{
    nome: string;
    linhas: LinhaQuantitativo[];
    ignoradas: number;
    aba?: string;
  } | null>(null);
  const [avisoPlanilha, setAvisoPlanilha] = useState<string | null>(null);
  // Conteúdo lido no navegador dos projetos (PDF, imagem, IFC, DXF, TXT) — chave = id do anexo.
  const conteudosIa = useRef<Record<string, ConteudoArquivoIa>>({});
  const navegar = useNavigate();
  // (dados de exemplo removidos)

  // Projeto atual carregado
  const [projetoAtual, setProjetoAtual] = useState<DetalhesProjeto | null>(null);

  // Filtros e ordenação da BOM
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroEtapa, setFiltroEtapa] = useState<string>("TODAS");
  const [filtroClasseAbc, setFiltroClasseAbc] = useState<"TODAS" | "A" | "B" | "C">("TODAS");
  const [abaResultado, setAbaResultado] = useState<"bom" | "diagnostico" | "cotacao">("bom");

  // Carregar predefinidos ao montar
  // biome-ignore lint/correctness/useExhaustiveDependencies: carga inicial
  useEffect(() => {
    async function carregarInicial() {
      try {
        setCarregando(true);
        const lista = await api.construtora.kyttoIaProjetos.predefinidos.query();
        setPredefinidos(lista);
        // Nada de exemplo: a lista só nasce do projeto que o usuário enviar.
      } catch (err) {
        setErro(mensagemErro(err));
      } finally {
        setCarregando(false);
      }
    }

    void carregarInicial();
  }, []);

  // Adicionar arquivos via drag-and-drop ou seleção
  async function handleAdicionarArquivos(files: FileList | null) {
    if (!files || files.length === 0) return;
    setAvisoPlanilha(null);
    const novos: ArquivoAnexoUI[] = [];
    const avisosLeitura: string[] = [];
    let bytesIa = Object.values(conteudosIa.current).reduce(
      (a, c) => a + (c.base64 ? Math.floor((c.base64.length * 3) / 4) : (c.texto?.length ?? 0)),
      0,
    );
    for (let i = 0; i < files.length; i++) {
      const f = files[i]!;
      const ext = f.name.split(".").pop()?.toUpperCase() || "PDF";
      let disc: ArquivoAnexoUI["tipoDisciplina"] = "ARQUITETONICO";
      const n = f.name.toLowerCase();
      if (n.includes("estrut") || n.includes("calc") || n.includes("fund")) disc = "ESTRUTURAL";
      else if (n.includes("hidr") || n.includes("sanit") || n.includes("esgoto")) disc = "HIDRAULICO";
      else if (n.includes("elet") || n.includes("telec") || n.includes("solar")) disc = "ELETRICO";
      else if (n.includes("memo") || n.includes("descrit") || n.includes("espec")) disc = "MEMORIAL_DESCRITIVO";

      const id = `arq-${Date.now()}-${i}`;
      let resumo = "";
      if (ehPlanilha(f.name)) {
        resumo = "Planilha de quantitativos — lida para gerar a lista de materiais real.";
      } else if (f.size > LIMITE_ARQUIVO_IA_BYTES || bytesIa + f.size > LIMITE_TOTAL_IA_BYTES) {
        resumo = "Não enviado à IA: excede 14 MB por arquivo / 18 MB no total. Exporte uma versão menor.";
        avisosLeitura.push(`${f.name} excede o limite de tamanho da leitura por IA.`);
      } else {
        const conteudo = await lerConteudoProjetoIa(f).catch(() => null);
        if (conteudo) {
          conteudosIa.current[id] = conteudo;
          bytesIa += f.size;
          resumo = "Projeto enviado — a IA lê e compõe a lista de materiais automaticamente.";
        } else {
          resumo = `Formato ${ext} fechado: a IA não lê. Exporte em PDF, IFC ou DXF.`;
          avisosLeitura.push(`${f.name}: formato ${ext} fechado — exporte em PDF, IFC ou DXF para a IA ler.`);
        }
      }
      novos.push({
        id,
        nomeArquivo: f.name,
        tipoDisciplina: disc,
        tamanhoBytes: f.size,
        formato: ext,
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        resumoExtracao: resumo,
      });
      if (ehPlanilha(f.name)) {
        try {
          const leitura = await lerArquivoQuantitativos(f);
          if (leitura.aviso) {
            setAvisoPlanilha(`${f.name}: ${leitura.aviso}`);
          } else {
            setPlanilha({
              nome: leitura.aba ? `${f.name} · aba ${leitura.aba}` : f.name,
              linhas: leitura.linhas,
              ignoradas: leitura.ignoradas,
            });
            setSucesso(
              `${leitura.linhas.length} itens lidos da planilha ${f.name}. Confira o resumo abaixo e clique em Processar.`,
            );
          }
        } catch {
          setAvisoPlanilha(`Não consegui ler ${f.name}. Salve a planilha como .xlsx ou .csv e envie novamente.`);
        }
      }
    }
    setArquivos((prev) => [...prev, ...novos]);
    if (avisosLeitura.length > 0) setAvisoPlanilha(avisosLeitura.join(" "));
    if (novos.every((n) => !ehPlanilha(n.nomeArquivo))) {
      const lidos = novos.filter((n) => conteudosIa.current[n.id]).length;
      setSucesso(
        lidos > 0
          ? `${lidos} projeto(s) pronto(s) para a leitura pela IA. Informe o nome da obra (opcional) e clique em Processar.`
          : null,
      );
    }
  }

  function removerPlanilha() {
    setPlanilha(null);
    setArquivos((prev) => prev.filter((a) => !ehPlanilha(a.nomeArquivo)));
  }

  const totalMateriaisPlanilha = useMemo(
    () =>
      planilha?.linhas
        .filter((l) => l.precoUnitarioCentavos && l.quantidade > 0)
        .reduce((a, l) => a + l.quantidade * (l.precoUnitarioCentavos ?? 0), 0) ?? 0,
    [planilha],
  );

  function removerArquivo(id: string) {
    delete conteudosIa.current[id];
    setArquivos((prev) => prev.filter((a) => a.id !== id));
  }

  // Executar processamento completo com KyttoIA aplicando marcas e parâmetros do cliente
  async function processarProjetoIa(e?: FormEvent) {
    if (e) e.preventDefault();
    try {
      setCarregando(true);
      setErro(null);
      setSucesso(null);

      const totalBytes = arquivos.reduce((acc, a) => acc + a.tamanhoBytes, 0) || 15_000_000;
      const principal = arquivos[0]?.nomeArquivo || `${nomeObra.replace(/\s+/g, "_")}.ifc`;

      const arquivosProjetoIa = arquivos
        .map((a) => conteudosIa.current[a.id])
        .filter((c): c is ConteudoArquivoIa => Boolean(c));
      const especificacoesTexto =
        `MEMORIAL E ESPECIFICAÇÕES TÉCNICAS DO CLIENTE:\n` +
        `• Padrão da Edificação: ${padraoSelecionado.toUpperCase()}\n` +
        `• Marcas Exigidas pelo Cliente: Aço ${marcaAco}, Cimento ${marcaCimento}, Tubos ${marcaTubos}, Louças/Metais ${marcaLoucas}, Pisos ${marcaPisos}, Tintas ${marcaTintas}, Esquadrias ${marcaEsquadrias}, Elétrica ${marcaEletrica}\n` +
        `• Exigências Personalizadas: ${marcasPersonalizadas}\n` +
        `• Parâmetros de Engenharia: Fundação ${tipoFundacao}, Concreto ${fckConcreto}, Alvenaria ${tipoAlvenaria}, Cobertura ${tipoCobertura}\n` +
        `• Critério de Compras: ${criterioSuprimentos}\n` +
        (memorialTexto ? `\nTexto Adicional do Memorial:\n${memorialTexto}` : "");

      const resultado =
        planilha && planilha.linhas.length > 0
          ? await api.construtora.kyttoIaProjetos.importarQuantitativos.mutate({
              nomeProjeto: nomeObra,
              obraDestino: `${nomeObra} - Canteiro ${cidadeDestino}/MT`,
              cidadeDestino,
              ufDestino: "MT",
              areaConstruidaM2: Number(areaM2) || undefined,
              areaTerrenoM2: Number(areaM2) ? Number(areaM2) * 2.2 : undefined,
              padraoConstrucao: padraoSelecionado,
              tipoImovel: Number(pavimentos) > 1 ? "Residencial Multifamiliar" : "Residencial Térreo",
              numeroPavimentos: Number(pavimentos) || 1,
              formatoArquivo: planilha.nome.toLowerCase().endsWith(".csv") ? "CSV" : "PARAMETRICO",
              nomeArquivoOrigem: planilha.nome,
              arquivosAnexos: arquivos,
              tamanhoBytes: arquivos.reduce((acc, a) => acc + a.tamanhoBytes, 0),
              linhas: planilha.linhas,
            })
          : arquivosProjetoIa.length > 0
            ? await api.construtora.kyttoIaProjetos.extrairProjetoIa.mutate({
                nomeProjeto: nomeObra.trim() || nomeDeArquivo(arquivosProjetoIa[0]!.nome) || "Projeto enviado",
                obraDestino: `${nomeObra.trim() || nomeDeArquivo(arquivosProjetoIa[0]!.nome) || "Projeto enviado"} - Canteiro ${cidadeDestino}/MT`,
                cidadeDestino,
                ufDestino: "MT",
                areaConstruidaM2: Number(areaM2) > 0 ? Number(areaM2) : undefined,
                numeroPavimentos: Number(pavimentos) > 0 ? Number(pavimentos) : undefined,
                padraoConstrucao: padraoSelecionado,
                contexto: especificacoesTexto,
                arquivos: arquivosProjetoIa,
              })
            : arquivos.length > 0
              ? (() => {
                  throw new Error(
                    "Nenhum arquivo enviado pode ser lido pela IA. Envie o projeto em PDF, imagem (PNG/JPG), IFC, DXF, TXT ou CSV.",
                  );
                })()
              : await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
                  nomeProjeto: nomeObra.trim() || "Obra sem projeto enviado",
                  obraDestino: `${nomeObra.trim() || "Obra"} - Canteiro ${cidadeDestino}/MT`,
                  cidadeDestino,
                  ufDestino: "MT",
                  areaConstruidaM2: Number(areaM2) || 180,
                  areaTerrenoM2: (Number(areaM2) || 180) * 2.2,
                  padraoConstrucao: padraoSelecionado,
                  tipoImovel: Number(pavimentos) > 1 ? "Residencial Multifamiliar / Sobrado" : "Residencial Térreo",
                  numeroPavimentos: Number(pavimentos) || 1,
                  formatoArquivo:
                    arquivos[0]?.formato === "DWG" ? "DWG" : arquivos[0]?.formato === "PDF" ? "PDF_MEMORIAL" : "IFC",
                  nomeArquivoOrigem: principal,
                  arquivosAnexos: arquivos,
                  conteudoArquivoTexto: especificacoesTexto,
                  tamanhoBytes: totalBytes,
                  responsavelTecnico: "Eng. Civil Guimarães Construtora · CREA-MT 039841",
                  artRrtNumero: `ART-MT-2026/${Math.floor(100000 + Math.random() * 900000)}`,
                });

      // Aplica as marcas escolhidas aos itens do projeto se houver opção disponível compatível
      if (resultado?.itens) {
        resultado.itens.forEach((item) => {
          const desc = item.descricao.toLowerCase();
          let marcaAlvo = "";
          if (desc.includes("aço") || desc.includes("armadura") || desc.includes("ca-50") || desc.includes("tela")) {
            marcaAlvo = marcaAco;
          } else if (desc.includes("cimento") || desc.includes("concreto")) {
            marcaAlvo = marcaCimento;
          } else if (
            desc.includes("tubo") ||
            desc.includes("conexão") ||
            desc.includes("pvc") ||
            desc.includes("esgoto")
          ) {
            marcaAlvo = marcaTubos;
          } else if (
            desc.includes("bacia") ||
            desc.includes("cuba") ||
            desc.includes("torneira") ||
            desc.includes("metal")
          ) {
            marcaAlvo = marcaLoucas;
          } else if (desc.includes("porcelanato") || desc.includes("cerâmica") || desc.includes("piso")) {
            marcaAlvo = marcaPisos;
          } else if (desc.includes("tinta") || desc.includes("massa") || desc.includes("impermeab")) {
            marcaAlvo = marcaTintas;
          }

          if (marcaAlvo && item.opcoesDisponiveis && item.opcoesDisponiveis.length > 0) {
            const opcaoCompativel = item.opcoesDisponiveis.find((op) =>
              op.marca.toLowerCase().includes(marcaAlvo.toLowerCase()),
            );
            if (opcaoCompativel) {
              item.opcaoSelecionadaId = opcaoCompativel.id;
              item.marcaAtual = opcaoCompativel.marca;
              item.modeloAtual = opcaoCompativel.modelo;
              item.precoUnitarioCentavos = opcaoCompativel.precoUnitarioCentavos;
              item.fornecedorCotado = opcaoCompativel.fornecedorNome;
              item.totalGeralItemCentavos = item.quantidadeFinal * opcaoCompativel.precoUnitarioCentavos;
            }
          }
        });
      }

      setProjetoAtual(resultado);
      const diagRes = (
        resultado as { diagnosticoQuantitativos?: { modeloIa?: string; arquivosLidos?: string[] } } | null
      )?.diagnosticoQuantitativos;
      setSucesso(
        planilha && planilha.linhas.length > 0
          ? `Lista de materiais de "${nomeObra}" gerada a partir da planilha ${planilha.nome} (${planilha.linhas.length} itens).`
          : diagRes?.modeloIa
            ? `Projeto lido pela IA (${diagRes.modeloIa}): ${resultado?.itens?.length ?? 0} itens de materiais e serviços compõem a lista de "${nomeObra.trim() || nomeDeArquivo(arquivosProjetoIa[0]!.nome)}".`
            : `Estimativa de "${nomeObra}" gerada por área e padrão (nenhum projeto enviado).`,
      );
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Trocar padrão global em 1 clique
  async function alterarPadraoGlobal(novoPadrao: PadraoImovel) {
    setPadraoSelecionado(novoPadrao);
    if (!projetoAtual) return;
    try {
      setCarregando(true);
      const atualizado = await api.construtora.kyttoIaProjetos.aplicarPadraoGlobal.mutate({
        projetoId: projetoAtual.id,
        novoPadrao,
      });
      setProjetoAtual(atualizado);
      setSucesso(
        `Padrão atualizado para ${PADROES_CONFIG.find((p) => p.id === novoPadrao)?.rotulo}. Quantitativos e custos recalculados.`,
      );
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Trocar marca/modelo de um item individual da BOM
  async function trocarMarcaItem(itemId: string, novaOpcaoId: string) {
    if (!projetoAtual) return;
    try {
      const atualizado = await api.construtora.kyttoIaProjetos.ajustarMarcaModelo.mutate({
        projetoId: projetoAtual.id,
        itemId,
        novaOpcaoId,
      });
      setProjetoAtual(atualizado);
      setSucesso("Marca do item atualizada.");
    } catch (_err) {
      // Fallback local se mock ou sem persistência
      setProjetoAtual((prev) => {
        if (!prev) return prev;
        const novosItens = prev.itens.map((i) => {
          if (i.id === itemId) {
            const op = i.opcoesDisponiveis.find((o) => o.id === novaOpcaoId);
            if (op) {
              return {
                ...i,
                opcaoSelecionadaId: op.id,
                marcaAtual: op.marca,
                modeloAtual: op.modelo,
                precoUnitarioCentavos: op.precoUnitarioCentavos,
                fornecedorCotado: op.fornecedorNome,
                totalGeralItemCentavos: i.quantidadeFinal * op.precoUnitarioCentavos,
              };
            }
          }
          return i;
        });
        return { ...prev, itens: novosItens };
      });
      setSucesso("Marca atualizada no orçamento.");
    }
  }

  // Carregar modelo predefinido
  async function aplicarPredefinido(id: string) {
    const p = predefinidos.find((item) => item.id === id);
    if (!p) return;
    try {
      setCarregando(true);
      setNomeObra(p.nome);
      setAreaM2(p.areaConstruidaM2);
      setCidadeDestino(p.cidade);
      const res = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: p.nome,
        areaConstruidaM2: p.areaConstruidaM2,
        areaTerrenoM2: p.areaConstruidaM2 * 2.5,
        padraoConstrucao: padraoSelecionado,
        cidadeDestino: p.cidade,
        ufDestino: p.uf,
        formatoArquivo: p.formato,
        nomeArquivoOrigem: p.arquivo,
        responsavelTecnico: p.responsavel,
        artRrtNumero: p.art,
      });
      setProjetoAtual(res);
      setSucesso(`Modelo "${p.nome}" carregado.`);
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Disparar Cotação Multi-Locais
  async function dispararCotacao() {
    if (!projetoAtual) return;
    try {
      setCotandoMultiLocais(true);
      setErro(null);
      await api.construtora.kyttoIaProjetos.cotarEm34Locais.mutate({
        projetoId: projetoAtual.id,
      });
      setSucesso("Cotação em 34 canais de preços de MT e do Brasil concluída com sucesso.");
      setAbaResultado("cotacao");
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCotandoMultiLocais(false);
    }
  }

  function enviarParaMesaCompras() {
    if (!projetoAtual) return;
    const itens: PrefillMesaCompras["itens"] = projetoAtual.itens
      .filter((i) => i.tipoItem === "MATERIAL" && i.quantidadeFinal > 0)
      .slice(0, 120)
      .map((i) => ({
        codigo: i.codigoSinapi || undefined,
        termo: i.descricao,
        categoria: i.etapaNome || i.etapa,
        quantidade: i.quantidadeFinal,
        unidade: UNIDADE_SUPRIMENTO[i.unidade] ?? "un",
        precoReferenciaCentavos: i.precoUnitarioCentavos > 0 ? i.precoUnitarioCentavos : undefined,
        perdaTecnicaPct: i.perdaTecnicaPercentual,
      }));
    if (itens.length === 0) {
      setErro("A lista não tem materiais para cotar.");
      return;
    }
    const prefill: PrefillMesaCompras = {
      obraId: projetoAtual.id,
      obraNome: projetoAtual.nomeProjeto,
      ufDestino: projetoAtual.ufDestino || "MT",
      cidadeDestino: projetoAtual.cidadeDestino || "Tangará da Serra",
      itens,
    };
    try {
      sessionStorage.setItem(CHAVE_PREFILL_MESA_COMPRAS, JSON.stringify(prefill));
    } catch {
      setErro("Não consegui preparar a cotação neste navegador.");
      return;
    }
    navegar("/plataforma/construtora/comprador-inteligente");
  }

  // Exportar CSV Técnico
  function exportarCsv() {
    if (!projetoAtual) return;
    const cabecalho = [
      "Código SINAPI",
      "Etapa",
      "Classe ABC",
      "Descrição Insumo / Serviço",
      "Unidade",
      "Qtd Líquida",
      "Perda %",
      "Qtd Final",
      "Marca Homologada",
      "Modelo",
      "Preço Unitário R$",
      "Total Item R$",
      "Fornecedor Cotado",
      "Prazo (Dias)",
    ].join(";");

    const linhas = projetoAtual.itens.map((i) =>
      [
        `"${i.codigoSinapi}"`,
        `"${i.etapaNome}"`,
        `"${i.classeCurvaAbc || "B"}"`,
        `"${i.descricao.replace(/"/g, '""')}"`,
        `"${i.unidade}"`,
        i.quantidadeLiquidaProjeto,
        `${i.perdaTecnicaPercentual}%`,
        i.quantidadeFinal,
        `"${i.marcaAtual}"`,
        `"${i.modeloAtual}"`,
        (i.precoUnitarioCentavos / 100).toFixed(2),
        (i.totalGeralItemCentavos / 100).toFixed(2),
        `"${i.fornecedorCotado}"`,
        i.prazoEntregaDias,
      ].join(";"),
    );

    const blob = new Blob([`\uFEFF${[cabecalho, ...linhas].join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Lista_Tecnica_BOM_Guimaraes_${projetoAtual.nomeProjeto.replace(/\s+/g, "_")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Filtragem da tabela BOM
  const itensFiltrados = (projetoAtual?.itens || []).filter((item) => {
    const itemAbc = item.classeCurvaAbc || "B";
    const matchAbc = filtroClasseAbc === "TODAS" || itemAbc === filtroClasseAbc;
    const matchEtapa = filtroEtapa === "TODAS" || item.etapa === filtroEtapa;
    const matchBusca =
      !termoBusca ||
      item.descricao.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.codigoSinapi.includes(termoBusca) ||
      item.marcaAtual.toLowerCase().includes(termoBusca.toLowerCase()) ||
      item.etapaNome.toLowerCase().includes(termoBusca.toLowerCase());

    return matchAbc && matchEtapa && matchBusca;
  });

  const etapasUnicas = Array.from(new Set((projetoAtual?.itens || []).map((i) => i.etapa)));

  // Verifica se a marca do item foi solicitada pelo cliente
  const ehMarcaSolicitadaPeloCliente = (marca: string) => {
    const m = marca.toLowerCase();
    return (
      m.includes(marcaAco.toLowerCase()) ||
      m.includes(marcaCimento.toLowerCase()) ||
      m.includes(marcaTubos.toLowerCase()) ||
      m.includes(marcaLoucas.toLowerCase()) ||
      m.includes(marcaPisos.toLowerCase()) ||
      m.includes(marcaTintas.toLowerCase()) ||
      m.includes("deca") ||
      m.includes("gerdau") ||
      m.includes("votorantim") ||
      m.includes("tigre")
    );
  };

  const diag = (
    projetoAtual as
      | (DetalhesProjeto & {
          diagnosticoQuantitativos?: {
            linhasLidas: number;
            casadasPorCodigo: number;
            casadasPorDescricao: number;
            semCasamento: number;
            semPreco: number;
            origem?: string;
            modeloIa?: string;
            resumoIa?: string;
            observacoesIa?: string[];
            arquivosLidos?: string[];
          };
        })
      | null
  )?.diagnosticoQuantitativos;

  return (
    <div className="kytto-ia-container">
      {/* Topo Executivo Minimalista */}
      <header className="kytto-header-executivo">
        <div className="kytto-header-marca">
          <div className="kytto-simbolo-marca">G</div>
          <div className="kytto-titulo-bloco">
            <h1>
              <Sparkles size={20} color="#e0531a" />
              Engenharia de Projetos IA · Guimarães Construtora
            </h1>
            <p>
              Importe projetos em CAD, PDF, BIM ou Memoriais Descritivos com extração de quantitativos e especificação
              de marcas pelo cliente.
            </p>
          </div>
        </div>

        {/* Seleção Rápida de Projetos Homologados */}
        <div className="kytto-header-acoes">
          <select
            className="kytto-select-predefinido"
            value={predefinidos.find((p) => p.nome === nomeObra)?.id || ""}
            onChange={(e) => aplicarPredefinido(e.target.value)}
          >
            <option value="">Carregar Obra Homologada…</option>
            {predefinidos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} ({p.areaConstruidaM2} m² · {p.cidade})
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Alertas de Notificação */}
      {erro && (
        <div
          style={{
            background: "#fee2e2",
            border: "1px solid #fca5a5",
            borderRadius: "8px",
            padding: "12px 16px",
            color: "#991b1b",
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <AlertCircle size={16} />
          {erro}
        </div>
      )}
      {sucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #6ee7b7",
            borderRadius: "8px",
            padding: "12px 16px",
            color: "#065f46",
            fontSize: "0.85rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={16} />
          {sucesso}
        </div>
      )}

      {/* SEÇÃO 1: Escolha do Padrão Construtivo */}
      <section className="kytto-card">
        <div className="kytto-card-header">
          <div>
            <h2 className="kytto-card-titulo">
              <Building size={18} color="#0b192c" />
              1. Padrão Construtivo & Parâmetros Base da Edificação
            </h2>
            <div className="kytto-card-subtitulo">
              A KyttoIA calibra os coeficientes da NBR 12721 e a Curva ABC de acordo com a sofisticação da obra.
            </div>
          </div>
        </div>

        {/* 6 Padrões Executivos */}
        <div className="kytto-grid-padroes">
          {PADROES_CONFIG.map((padrao) => {
            const selecionado = padraoSelecionado === padrao.id;
            return (
              <div
                key={padrao.id}
                className={`kytto-item-padrao ${selecionado ? "ativo" : ""}`}
                onClick={() => alterarPadraoGlobal(padrao.id)}
              >
                <div className="kytto-item-padrao-topo">
                  <span className="kytto-item-padrao-nome">{padrao.rotulo}</span>
                  <div className="kytto-radio-indicator">{selecionado && <div className="kytto-radio-dot" />}</div>
                </div>
                <div className="kytto-item-padrao-cub">{padrao.cubM2}</div>
                <div className="kytto-item-padrao-desc">{padrao.descricao}</div>
                <div className="kytto-item-padrao-detalhe">{padrao.acabamentoDestaque}</div>
              </div>
            );
          })}
        </div>

        {/* Inputs de Área, Pavimentos e Cidade */}
        <div className="kytto-form-parametros">
          <div className="kytto-campo-grupo">
            <label>Nome do Empreendimento / Obra</label>
            <input
              type="text"
              className="kytto-input"
              value={nomeObra}
              onChange={(e) => setNomeObra(e.target.value)}
              placeholder="Opcional — a IA usa o nome do arquivo se ficar vazio"
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Área Construída (m²) — opcional</label>
            <input
              type="number"
              className="kytto-input"
              value={areaM2 ?? ""}
              onChange={(e) => setAreaM2(Number(e.target.value))}
              min={25}
              max={50000}
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Nº Pavimentos — opcional</label>
            <input
              type="number"
              className="kytto-input"
              value={pavimentos ?? ""}
              onChange={(e) => setPavimentos(Number(e.target.value))}
              min={1}
              max={50}
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Cidade / Canteiro</label>
            <input
              type="text"
              className="kytto-input"
              value={cidadeDestino}
              onChange={(e) => setCidadeDestino(e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* SEÇÃO 2: Upload de Projetos & Memoriais */}
      <section className="kytto-card">
        <div className="kytto-card-header">
          <div>
            <h2 className="kytto-card-titulo">
              <UploadCloud size={18} color="#0b192c" />
              2. Envie apenas o projeto — a KyttoIA compõe lista, detalhamento e quantitativos
            </h2>
            <div className="kytto-card-subtitulo">
              Plantas, cortes, memoriais, lista do projetista, BIM (IFC), CAD (DXF) ou planilha: a IA lê o conteúdo e
              monta a lista completa de materiais e serviços, casada com o catálogo SINAPI, Curva ABC e preços.
            </div>
          </div>
        </div>

        <div className="kytto-como-funciona">
          <div>
            <strong>1. Envie</strong>
            <span>
              O projeto: PDF, imagem (PNG/JPG), IFC, DXF, TXT ou planilha (.xlsx/.csv). Nada de arquivos de exemplo.
            </span>
          </div>
          <div>
            <strong>2. Processe</strong>
            <span>
              A IA lê o projeto, calcula quantidades e classifica por etapa; o sistema aplica preços e Curva ABC.
            </span>
          </div>
          <div>
            <strong>3. Compre</strong>
            <span>"Enviar BOM para a Mesa de Compras": cota nos 4 canais e emite o pedido de compra.</span>
          </div>
        </div>

        {/* Zona de Dropzone Minimalista */}
        <label className="kytto-dropzone">
          <input
            type="file"
            multiple
            accept=".csv,.xlsx,.xls,.txt,.pdf,.png,.jpg,.jpeg,.webp,.ifc,.dxf,.dwg,.rvt"
            style={{ display: "none" }}
            onChange={(e) => {
              void handleAdicionarArquivos(e.target.files);
              e.target.value = "";
            }}
          />
          <UploadCloud size={32} className="kytto-dropzone-icone" />
          <p className="kytto-dropzone-texto">Clique ou arraste o projeto aqui (plantas, memorial, lista, BIM)</p>
          <p className="kytto-dropzone-formatos">
            PDF, imagens, IFC, DXF, TXT e planilhas: a KyttoIA lê o projeto e compõe lista, detalhamento e quantitativos
            automaticamente
          </p>
        </label>

        {avisoPlanilha && (
          <div className="kytto-alerta" role="alert">
            <AlertCircle size={16} /> {avisoPlanilha}
          </div>
        )}

        {planilha && (
          <div className="kytto-planilha-resumo">
            <div className="kytto-planilha-topo">
              <div>
                <strong>
                  <FileSpreadsheet size={16} /> {planilha.nome}
                </strong>
                <span>
                  {planilha.linhas.length} itens lidos
                  {planilha.ignoradas > 0 ? ` · ${planilha.ignoradas} linhas ignoradas (cabeçalhos/totais/vazias)` : ""}
                  {totalMateriaisPlanilha > 0
                    ? ` · valor informado na planilha: ${formatarMoedaCentavos(totalMateriaisPlanilha)}`
                    : ""}
                </span>
              </div>
              <button
                type="button"
                className="kytto-btn-remover-arq"
                onClick={removerPlanilha}
                title="Remover planilha"
              >
                <Trash2 size={16} />
              </button>
            </div>
            <div className="kytto-planilha-tabela">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th>Un.</th>
                    <th>Qtd</th>
                    <th>Preço unit.</th>
                  </tr>
                </thead>
                <tbody>
                  {planilha.linhas.slice(0, 8).map((l, idx) => (
                    <tr key={`${l.descricao}-${idx}`}>
                      <td>{l.codigo || "—"}</td>
                      <td>{l.descricao}</td>
                      <td>{l.unidade}</td>
                      <td>{l.quantidade.toLocaleString("pt-BR")}</td>
                      <td>{l.precoUnitarioCentavos ? formatarMoedaCentavos(l.precoUnitarioCentavos) : "cotar"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {planilha.linhas.length > 8 && (
                <p className="kytto-planilha-mais">
                  + {planilha.linhas.length - 8} itens — todos entram na lista ao processar.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Lista de Arquivos Anexados */}
        {arquivos.length > 0 && (
          <div className="kytto-arquivos-lista">
            {arquivos.map((arq) => (
              <div key={arq.id} className="kytto-arquivo-item">
                <div className="kytto-arquivo-info">
                  <FileText size={18} color="#64748b" />
                  <span className={`kytto-badge-disciplina disciplina-${arq.tipoDisciplina.toLowerCase()}`}>
                    {arq.tipoDisciplina}
                  </span>
                  <span className="kytto-arquivo-nome">{arq.nomeArquivo}</span>
                  <span className="kytto-arquivo-tamanho">({(arq.tamanhoBytes / (1024 * 1024)).toFixed(1)} MB)</span>
                  {arq.resumoExtracao ? (
                    <span
                      style={{
                        display: "block",
                        width: "100%",
                        fontSize: "0.75rem",
                        color: conteudosIa.current[arq.id]
                          ? "#047857"
                          : ehPlanilha(arq.nomeArquivo)
                            ? "#0369a1"
                            : "#b45309",
                        marginTop: "2px",
                      }}
                    >
                      {arq.resumoExtracao}
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="kytto-btn-remover-arq"
                  onClick={() => removerArquivo(arq.id)}
                  title="Remover anexo"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* ========================================================================= */}
        {/* NOVO CHECKLIST TÉCNICO PÓS-ANEXO: PERGUNTAS CLARAS & MARCAS DO CLIENTE   */}
        {/* ========================================================================= */}
        {arquivos.length > 0 && (
          <div className="kytto-pos-anexo-container">
            <div className="kytto-pos-anexo-cabecalho">
              <div>
                <h3 className="kytto-pos-anexo-titulo">
                  <ShieldCheck size={18} color="#e0531a" />
                  3. Checklist Técnico Pós-Anexo: Perguntas Claras da KyttoIA & Marcas Solicitadas pelo Cliente
                </h3>
                <div className="kytto-pos-anexo-desc">
                  Após a leitura dos anexos, confirme as marcas homologadas de preferência do cliente e os parâmetros
                  construtivos para calibrar o orçamento e a Curva ABC.
                </div>
              </div>
              <span className="kytto-pos-anexo-badge">
                <Sparkles size={13} /> KyttoIA Suprimentos Ativa
              </span>
            </div>

            {/* GRADE DE SELEÇÃO DE MARCAS SOLICITADAS PELO CLIENTE */}
            <div>
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "#0b192c",
                  marginBottom: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Tag size={15} color="#e0531a" />
                Especificação de Marcas de Preferência do Cliente:
              </div>

              <div className="kytto-marcas-grid">
                {/* 1. Aço Estrutural */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Hammer size={14} color="#0b192c" /> Aço CA-50 / CA-60
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Armaduras & Telas</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Gerdau", "ArcelorMittal", "CSN", "Menor Preço"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaAco === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaAco(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Cimento & Concreto */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Layers size={14} color="#0b192c" /> Cimento & Concreto
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>CP-II / Usinado MT</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Votorantim", "Ciplan", "InterCement", "Menor Preço"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaCimento === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaCimento(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. Tubos & Conexões */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Pipette size={14} color="#0b192c" /> Tubos & Conexões
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Água / Esgoto / PPR</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Tigre", "Amanco Wavin", "Krona", "Menor Preço"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaTubos === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaTubos(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 4. Louças & Metais Sanitários */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Wrench size={14} color="#0b192c" /> Louças & Metais
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Bacias / Torneiras</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Deca", "Docol", "Roca", "Incepa"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaLoucas === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaLoucas(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 5. Pisos & Porcelanatos */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Sparkles size={14} color="#0b192c" /> Porcelanatos & Pisos
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Retificados / Grandes Formatos</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Portobello", "Portinari", "Eliane", "Biancogres", "Ceusa"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaPisos === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaPisos(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6. Tintas & Impermeabilização */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Palette size={14} color="#0b192c" /> Tintas & Pintura
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Acrílico / Emborrachada</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Suvinil", "Coral", "Sherwin-Williams", "Vedacit / Sika"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaTintas === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaTintas(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 7. Esquadrias & Alumínio */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Building size={14} color="#0b192c" /> Esquadrias & Caixilhos
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Alumínio / Vidro</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Linha Suprema Alumínio", "Linha Gold Alumínio", "PVC Termoacústico"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaEsquadrias === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaEsquadrias(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 8. Elétrica & Automação */}
                <div className="kytto-marca-card">
                  <div className="kytto-marca-card-topo">
                    <span className="kytto-marca-disciplina">
                      <Zap size={14} color="#0b192c" /> Elétrica & Conectividade
                    </span>
                    <span style={{ fontSize: "0.72rem", color: "#64748b" }}>Quadros & Módulos</span>
                  </div>
                  <div className="kytto-marca-opcoes">
                    {["Schneider Electric", "Siemens", "Legrand", "Tramontina"].map((op) => (
                      <button
                        key={op}
                        type="button"
                        className={`kytto-marca-opcao-btn ${marcaEletrica === op ? "selecionado" : ""}`}
                        onClick={() => setMarcaEletrica(op)}
                      >
                        {op}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Campo Livre para Marcas Específicas do Cliente */}
              <div style={{ marginTop: "12px" }}>
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "#334155",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  Exigências e Marcas Específicas Adicionais do Cliente (Campo Livre):
                </label>
                <input
                  type="text"
                  className="kytto-input"
                  style={{ width: "100%" }}
                  placeholder="Ex: Cliente exige bacias Deca Link cinza fosco, fechadura biométrica Yale YDF 40 e porcelanato 120x120 Portobello..."
                  value={marcasPersonalizadas}
                  onChange={(e) => setMarcasPersonalizadas(e.target.value)}
                />
              </div>
            </div>

            {/* PERGUNTAS TÉCNICAS ESTRUTURAIS & DIRETRIZES DA OBRA */}
            <div style={{ paddingTop: "12px", borderTop: "1px solid #e2e8f0" }}>
              <div
                style={{
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  color: "#0b192c",
                  marginBottom: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <HelpCircle size={15} color="#0b192c" />
                Perguntas Técnicas da KyttoIA para Equalização do Canteiro:
              </div>

              <div className="kytto-perguntas-tecnicas-grid">
                <div className="kytto-pergunta-item">
                  <label className="kytto-pergunta-label">
                    <Building size={13} /> Tipo de Fundação
                  </label>
                  <select
                    className="kytto-input"
                    value={tipoFundacao}
                    onChange={(e) => setTipoFundacao(e.target.value)}
                  >
                    <option value="Estacas Hélice Contínua">Estacas Hélice Contínua (NBR 6122)</option>
                    <option value="Radier Armado">Radier Armado de Concreto</option>
                    <option value="Sapatas Isoladas">Sapatas Isoladas Convencionais</option>
                    <option value="Tubulões a Céu Aberto">Tubulões a Céu Aberto</option>
                  </select>
                </div>

                <div className="kytto-pergunta-item">
                  <label className="kytto-pergunta-label">
                    <Hammer size={13} /> Resistência do Concreto (fck)
                  </label>
                  <select className="kytto-input" value={fckConcreto} onChange={(e) => setFckConcreto(e.target.value)}>
                    <option value="Fck 30 MPa">Fck 30 MPa (Recomendado NBR 6118)</option>
                    <option value="Fck 25 MPa">Fck 25 MPa (Padrão Estrutural)</option>
                    <option value="Fck 35 MPa">Fck 35 MPa (Desforma Rápida 14d)</option>
                    <option value="Fck 40 MPa">Fck 40 MPa (Alta Resistência / Pilares)</option>
                  </select>
                </div>

                <div className="kytto-pergunta-item">
                  <label className="kytto-pergunta-label">
                    <Layers size={13} /> Tipo de Alvenaria / Vedação
                  </label>
                  <select
                    className="kytto-input"
                    value={tipoAlvenaria}
                    onChange={(e) => setTipoAlvenaria(e.target.value)}
                  >
                    <option value="Bloco Cerâmico Furado">Bloco Cerâmico Furado 9x19x19</option>
                    <option value="Bloco de Concreto Estrutural">Bloco de Concreto Estrutural</option>
                    <option value="Drywall / EPS Termoacústico">Drywall / Painel EPS Térmico</option>
                  </select>
                </div>

                <div className="kytto-pergunta-item">
                  <label className="kytto-pergunta-label">
                    <Building size={13} /> Tipo de Cobertura / Telhado
                  </label>
                  <select
                    className="kytto-input"
                    value={tipoCobertura}
                    onChange={(e) => setTipoCobertura(e.target.value)}
                  >
                    <option value="Telha Termoacústica PIR">Telha Sanduíche Termoacústica PIR</option>
                    <option value="Laje Plana Impermeabilizada">Laje Plana Impermeabilizada</option>
                    <option value="Fibrocimento 6mm">Telhas Fibrocimento 6mm Estrutural</option>
                    <option value="Shingle / Cerâmica">Telha Cerâmica Esmaltada / Shingle</option>
                  </select>
                </div>

                <div className="kytto-pergunta-item">
                  <label className="kytto-pergunta-label">
                    <Truck size={13} /> Diretriz de Suprimentos & Logística
                  </label>
                  <select
                    className="kytto-input"
                    value={criterioSuprimentos}
                    onChange={(e) => setCriterioSuprimentos(e.target.value)}
                  >
                    <option value="Menor TCO (Frete + DIFAL)">Menor TCO (Custo Total + Frete + DIFAL)</option>
                    <option value="Entrega Mais Rápida no Canteiro">Entrega Mais Rápida no Canteiro</option>
                    <option value="Priorizar Distribuidores MT">Priorizar Fornecedores Locais MT (17% ICMS)</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Opção Retrátil para Digitar Memorial em Texto */}
        <div style={{ marginTop: "14px" }}>
          <button
            type="button"
            style={{
              background: "none",
              border: "none",
              color: "#64748b",
              fontSize: "0.82rem",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => setMostrarMemorialTexto(!mostrarMemorialTexto)}
          >
            <ChevronDown
              size={14}
              style={{ transform: mostrarMemorialTexto ? "rotate(180deg)" : "none", transition: "transform 0.15s" }}
            />
            {mostrarMemorialTexto
              ? "Ocultar memorial em texto"
              : "Digitar ou colar memorial descritivo em texto (opcional)"}
          </button>

          {mostrarMemorialTexto && (
            <textarea
              className="kytto-input"
              rows={4}
              style={{ width: "100%", marginTop: "8px", resize: "vertical" }}
              placeholder="Cole aqui o texto do memorial descritivo com especificações de fundação, estrutura, acabamentos e instalações…"
              value={memorialTexto}
              onChange={(e) => setMemorialTexto(e.target.value)}
            />
          )}
        </div>

        {/* Botão de Disparo do Motor de IA com Marcas do Cliente */}
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
          <button
            type="button"
            className="kytto-btn-processar"
            onClick={() => processarProjetoIa()}
            disabled={carregando}
          >
            {carregando ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Lendo o projeto e compondo a lista de materiais…
              </>
            ) : (
              <>
                <HardHat size={16} />
                Processar projeto com KyttoIA
              </>
            )}
          </button>
        </div>
      </section>

      {/* SEÇÃO 3: Painel Executivo & Lista Técnica (BOM) */}
      {projetoAtual && (
        <section className="kytto-card">
          <div className="kytto-card-header">
            <div>
              <h2 className="kytto-card-titulo">
                <Layers size={18} color="#0b192c" />
                3. Resultado Analítico: Custos, Quantitativos & Curva ABC
              </h2>
              <div className="kytto-card-subtitulo">
                <span className={`kytto-origem-badge ${diag ? "real" : "estimativa"}`}>
                  {diag ? <FileSpreadsheet size={12} /> : <Sparkles size={12} />}
                  {diag?.modeloIa
                    ? `Projeto lido pela IA (${diag.modeloIa})`
                    : diag
                      ? "Lista real da planilha de quantitativos"
                      : "Estimativa por área (sem projeto enviado)"}
                </span>{" "}
                {projetoAtual.nomeProjeto} · {projetoAtual.areaConstruidaM2} m² construídos · Padrão{" "}
                {PADROES_CONFIG.find((p) => p.id === padraoSelecionado)?.rotulo || padraoSelecionado.toUpperCase()} ·
                Marcas Especificadas: Aço {marcaAco}, Cimento {marcaCimento}, Tubos {marcaTubos}, Louças {marcaLoucas}
              </div>
            </div>
          </div>

          {diag && (
            <div className="kytto-diag-planilha">
              <strong>
                {diag.linhasLidas} linhas {diag.modeloIa ? "compostas pela IA" : "da planilha"}
              </strong>{" "}
              · {diag.casadasPorCodigo} casadas pelo código SINAPI · {diag.casadasPorDescricao} pela descrição ·{" "}
              {diag.semCasamento} sem correspondência
              {diag.semPreco > 0 ? ` · ${diag.semPreco} sem preço (cotar)` : ""}
            </div>
          )}

          {/* 4 KPIs Executivos */}
          <div className="kytto-grid-kpis">
            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Custo Direto Total</span>
              <span className="kytto-kpi-valor destaque">
                {reais(projetoAtual.resumoFinanceiro.totalGeralCentavos)}
              </span>
              <span className="kytto-kpi-sub">
                <CheckCircle2 size={13} />
                Economia estimada: {reais(projetoAtual.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos)}
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Custo Médio / m²</span>
              <span className="kytto-kpi-valor">{reais(projetoAtual.resumoFinanceiro.custoPorM2Centavos)} / m²</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                Referência CUB-MT Sinduscon
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Prazo de Suprimento</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.prazoConsolidadoDias} dias</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                Prazo máximo de entrega do fornecedor
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Itens Mapeados</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.quantidadeItensTotal}</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                {projetoAtual.resumoFinanceiro.quantidadeMateriais} materiais ·{" "}
                {projetoAtual.resumoFinanceiro.quantidadeServicos} serviços
              </span>
            </div>
          </div>

          {/* Parecer Técnico da IA e Validações ABNT */}
          <div className="kytto-parecer-bloco">
            <div className="kytto-parecer-topo">
              <span className="kytto-parecer-titulo">
                <ShieldCheck size={16} color="#0b192c" />
                Parecer do Motor de Engenharia KyttoIA & Conformidade Normativa
              </span>
              <div className="kytto-parecer-normas">
                <span className="kytto-pill-norma">NBR 12721 (Custos)</span>
                <span className="kytto-pill-norma">NBR 6118 (Concreto)</span>
                <span className="kytto-pill-norma">NBR 15575 (Desempenho)</span>
                <span className="kytto-pill-norma">SINAPI-MT 2026</span>
              </div>
            </div>
            <p className="kytto-parecer-texto">{projetoAtual.parecerGeralKyttoIa}</p>
          </div>

          {/* Abas dos Resultados */}
          <div className="kytto-tabs-resultados">
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "bom" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("bom")}
            >
              <FileSpreadsheet size={15} /> Lista Técnica de Materiais (BOM & Curva ABC)
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "diagnostico" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("diagnostico")}
            >
              <ShieldCheck size={15} /> Diagnóstico de Interferências & Engenharia de Valor
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "cotacao" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("cotacao")}
            >
              <Store size={15} /> Fornecedores & Preços Regionais (MT)
            </button>
          </div>

          {/* ABA 1: Lista Técnica BOM & Curva ABC */}
          {abaResultado === "bom" && (
            <div>
              {/* Filtros da Tabela */}
              <div className="kytto-filtros-barra">
                <div className="kytto-filtros-grupo">
                  <div className="kytto-busca-input">
                    <Search size={15} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Buscar por insumo, código SINAPI..."
                      value={termoBusca}
                      onChange={(e) => setTermoBusca(e.target.value)}
                    />
                  </div>

                  <select
                    className="kytto-filtro-select"
                    value={filtroEtapa}
                    onChange={(e) => setFiltroEtapa(e.target.value)}
                  >
                    <option value="TODAS">Todas as 15 Etapas</option>
                    {etapasUnicas.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </select>

                  <select
                    className="kytto-filtro-select"
                    value={filtroClasseAbc}
                    onChange={(e) => setFiltroClasseAbc(e.target.value as any)}
                  >
                    <option value="TODAS">Curva ABC: Todas as Classes</option>
                    <option value="A">Classe A (80% do Custo)</option>
                    <option value="B">Classe B (15% do Custo)</option>
                    <option value="C">Classe C (5% do Custo)</option>
                  </select>
                </div>

                <span style={{ fontSize: "0.80rem", color: "#64748b" }}>
                  Mostrando {itensFiltrados.length} de {projetoAtual.itens.length} itens
                </span>
              </div>

              {/* Tabela Técnica */}
              <div className="kytto-tabela-wrapper">
                <table className="kytto-tabela">
                  <thead>
                    <tr>
                      <th style={{ width: "60px" }}>ABC</th>
                      <th style={{ width: "90px" }}>SINAPI</th>
                      <th>Insumo / Descrição Técnica</th>
                      <th>Etapa Canônica</th>
                      <th style={{ textAlign: "right" }}>Qtd Final</th>
                      <th>Unidade</th>
                      <th style={{ minWidth: "180px" }}>Marca Homologada</th>
                      <th style={{ textAlign: "right" }}>Preço Unit.</th>
                      <th style={{ textAlign: "right" }}>Total (R$)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {itensFiltrados.slice(0, 35).map((item) => {
                      const abc = item.classeCurvaAbc || "B";
                      const marcaSolicitada = ehMarcaSolicitadaPeloCliente(item.marcaAtual);
                      return (
                        <tr key={item.id}>
                          <td>
                            <span className={`kytto-badge-abc abc-${abc}`}>{abc}</span>
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: "0.78rem" }}>{item.codigoSinapi}</td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{item.descricao}</div>
                            <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{item.especificacaoProjeto}</div>
                          </td>
                          <td style={{ color: "#475569", fontSize: "0.78rem" }}>{item.etapaNome}</td>
                          <td style={{ textAlign: "right", fontWeight: 600 }}>
                            {item.quantidadeFinal.toLocaleString("pt-BR")}
                          </td>
                          <td style={{ color: "#64748b" }}>{item.unidade}</td>
                          <td>
                            <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                              {item.opcoesDisponiveis && item.opcoesDisponiveis.length > 1 ? (
                                <select
                                  style={{
                                    fontSize: "0.78rem",
                                    fontWeight: 600,
                                    padding: "3px 6px",
                                    borderRadius: "4px",
                                    border: "1px solid #cbd5e1",
                                    background: "#ffffff",
                                    color: "#0b192c",
                                    cursor: "pointer",
                                  }}
                                  value={item.opcaoSelecionadaId}
                                  onChange={(e) => trocarMarcaItem(item.id, e.target.value)}
                                >
                                  {item.opcoesDisponiveis.map((op) => (
                                    <option key={op.id} value={op.id}>
                                      {op.marca} ({op.modelo}) · {reais(op.precoUnitarioCentavos)}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <>
                                  <div style={{ fontWeight: 600, color: "#0b192c" }}>{item.marcaAtual}</div>
                                  <div style={{ fontSize: "0.72rem", color: "#64748b" }}>{item.modeloAtual}</div>
                                </>
                              )}

                              {marcaSolicitada && (
                                <span className="kytto-badge-marca-solicitada">
                                  <CheckCircle2 size={10} /> Marca do Cliente
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "monospace" }}>
                            {reais(item.precoUnitarioCentavos)}
                          </td>
                          <td
                            style={{ textAlign: "right", fontWeight: 700, fontFamily: "monospace", color: "#0f172a" }}
                          >
                            {reais(item.totalGeralItemCentavos)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ABA 2: Diagnóstico de Interferências & Engenharia de Valor */}
          {abaResultado === "diagnostico" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {diag?.modeloIa && (
                <div
                  style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "10px", padding: "16px" }}
                >
                  <h3 style={{ fontSize: "0.90rem", fontWeight: 700, color: "#1e3a8a", margin: "0 0 8px 0" }}>
                    Projeto lido pela IA · {diag.modeloIa}
                  </h3>
                  {diag.arquivosLidos?.length ? (
                    <p style={{ margin: "0 0 8px 0", fontSize: "0.82rem", color: "#1e40af" }}>
                      Arquivos lidos: {diag.arquivosLidos.join(", ")}
                    </p>
                  ) : null}
                  {diag.resumoIa ? (
                    <p style={{ margin: "0 0 8px 0", fontSize: "0.82rem", color: "#334155", lineHeight: 1.6 }}>
                      {diag.resumoIa}
                    </p>
                  ) : null}
                  {diag.observacoesIa?.length ? (
                    <ul
                      style={{ margin: 0, paddingLeft: "20px", fontSize: "0.80rem", color: "#475569", lineHeight: 1.6 }}
                    >
                      {diag.observacoesIa.slice(0, 12).map((o) => (
                        <li key={o}>{o}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              )}
              <div
                style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "16px" }}
              >
                <h3 style={{ fontSize: "0.90rem", fontWeight: 700, color: "#0b192c", margin: "0 0 8px 0" }}>
                  Auditoria Multidisciplinar de Projetos
                </h3>
                <ul
                  style={{ margin: 0, paddingLeft: "20px", fontSize: "0.82rem", color: "#334155", lineHeight: "1.6" }}
                >
                  <li>
                    <strong>Compatibilização Arquitetura × Estrutura:</strong> Vãos e pés-direitos validados com lajes
                    maciças e vigas de transição sem interferência em garagens.
                  </li>
                  <li>
                    <strong>Hidrossanitário × Vigas:</strong> Passagens tubulares previstas na concretagem com furos
                    passantes reforçados conforme NBR 6118.
                  </li>
                  <li>
                    <strong>Desempenho Térmico & Acústico NBR 15575:</strong> Esquadrias e vedações de acordo com a Zona
                    Bioclimática 7 (Mato Grosso / Tangará da Serra).
                  </li>
                </ul>
              </div>

              <div
                style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", padding: "16px" }}
              >
                <h3 style={{ fontSize: "0.90rem", fontWeight: 700, color: "#166534", margin: "0 0 8px 0" }}>
                  Oportunidades de Engenharia de Valor Identificadas
                </h3>
                <ul
                  style={{ margin: 0, paddingLeft: "20px", fontSize: "0.82rem", color: "#166534", lineHeight: "1.6" }}
                >
                  <li>
                    <strong>Aço Cortado e Dobrado Industrial:</strong> Redução de 12% a 15% nas perdas de pontas de
                    armadura comprando diretamente de usinas parceiras em Cuiabá/MT.
                  </li>
                  <li>
                    <strong>Concreto Fck 35 MPa com Sílica Ativa:</strong> Desforma antecipada de lajes em 14 dias em
                    vez de 28 dias, reduzindo custos de locação de escoramento.
                  </li>
                  <li>
                    <strong>Racionalização das Prumadas Hidráulicas:</strong> Redução de 18% em conexões com shafts
                    visitáveis centralizados.
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* ABA 3: Fornecedores & Preços Regionais */}
          {abaResultado === "cotacao" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <p style={{ fontSize: "0.84rem", color: "#475569", margin: 0 }}>
                Comparativo de fornecedores homologados para entrega no canteiro de obras em Tangará da Serra/MT:
              </p>
              <div className="kytto-tabela-wrapper">
                <table className="kytto-tabela">
                  <thead>
                    <tr>
                      <th>Fornecedor Homologado</th>
                      <th>Localidade / Polo</th>
                      <th>Insumos Principais</th>
                      <th>Tipo de Frete</th>
                      <th>Prazo Médio</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <strong>Gerdau Aços Longos</strong>
                      </td>
                      <td>Cuiabá / MT</td>
                      <td>Aço CA-50 Cortado e Dobrado, Telas Soldadas Q196</td>
                      <td>CIF Canteiro</td>
                      <td>4 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Polimix Concreto Tangará</strong>
                      </td>
                      <td>Tangará da Serra / MT</td>
                      <td>Concreto Usinado Fck 30/35 MPa Bombeável</td>
                      <td>CIF Usinado</td>
                      <td>Programado (24h)</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Sinobras Siderúrgica</strong>
                      </td>
                      <td>Várzea Grande / MT</td>
                      <td>Vergalhões e Fio Máquina CA-60</td>
                      <td>CIF Canteiro</td>
                      <td>5 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Tigre Tubos e Conexões</strong>
                      </td>
                      <td>Joinville / Hub Cuiabá</td>
                      <td>Tubulações PVC Soldável, Esgoto Série R, PPR Água Quente</td>
                      <td>CIF Distribuidor</td>
                      <td>6 dias úteis</td>
                    </tr>
                    <tr>
                      <td>
                        <strong>Deca Louças e Metais</strong>
                      </td>
                      <td>São Paulo / CD Rondonópolis</td>
                      <td>Bacias sanitárias, cubas, torneiras e monocomandos</td>
                      <td>CIF Fracionado</td>
                      <td>8 dias úteis</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div className="kytto-rodape-acoes">
            <button type="button" className="kytto-btn-secundario" onClick={exportarCsv}>
              <Download size={15} /> Exportar Planilha CSV
            </button>
            <button type="button" className="kytto-btn-cobre" onClick={enviarParaMesaCompras}>
              <ShoppingCart size={15} /> Enviar BOM para a Mesa de Compras
            </button>
            <button
              type="button"
              className="kytto-btn-secundario"
              onClick={dispararCotacao}
              disabled={cotandoMultiLocais}
            >
              {cotandoMultiLocais ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Cotando em 34 canais…
                </>
              ) : (
                <>
                  <Store size={15} />
                  Cotar no Mercado Regional MT
                </>
              )}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
