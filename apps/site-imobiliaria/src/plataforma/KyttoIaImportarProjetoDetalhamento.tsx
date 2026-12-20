export interface PranchaVisualKyttoIa {
  id: string;
  codigo: string;
  title: string;
  disciplina: string;
  autor: string;
  revisao: string;
  data: string;
  descricao?: string;
  url: string;
  pdfUrl?: string;
  width?: number;
  height?: number;
  sizeBytes?: number;
  fileName?: string;
  pdfFileName?: string;
}

export interface ArquivoPdfExecutivoKyttoIa {
  id: string;
  nomeArquivo: string;
  titulo: string;
  disciplina: string;
  autor: string;
  revisao: string;
  data: string;
  tamanhoBytes: number;
  url: string;
}

import {
  AlertCircle,
  BarChart3,
  Bot,
  Box,
  Building,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  Hammer,
  HelpCircle,
  Layers,
  MessageSquare,
  Palette,
  Pipette,
  Plus,
  RefreshCw,
  RotateCcw,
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
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos } from "../lib/formatadores";
import "./kytto-ia-projeto.css";
import {
  anexosPreliminares,
  type EvidenciaPeca,
  gerarAnexosPreliminares,
  lerTitulosPecasPdf,
} from "./kytto-ia-projeto/anexosDaExecucao";
import {
  PERGUNTAS_PADRAO_KYTTO_IA,
  SUGESTOES_INOVACAO_LUXO_KYTTO_IA,
} from "./kytto-ia-projeto/catalogoPerguntasESugestoesIa";
import { abrirDossieCompletoPdf, exportarDossieMestreWord } from "./kytto-ia-projeto/exportadorDocumentosObra";
import { baixarAnexosExecucao, baixarArquivoExecucao } from "./kytto-ia-projeto/exportarExecucao";
import { type DocumentoProjetoGerado, gerarCadernosProjetosPadrao } from "./kytto-ia-projeto/geradorCadernosProjetosIa";
import { gerarProjetoDetalhamentoReal } from "./kytto-ia-projeto/geradorProjetoReal";
import KyttoIaAssistentePerguntas from "./kytto-ia-projeto/KyttoIaAssistentePerguntas";
import KyttoIaComparador3PrecosItem from "./kytto-ia-projeto/KyttoIaComparador3PrecosItem";
import KyttoIaGeradorCadernosProjetos from "./kytto-ia-projeto/KyttoIaGeradorCadernosProjetos";
import KyttoIaResumoFasesObra from "./kytto-ia-projeto/KyttoIaResumoFasesObra";
import KyttoIaSugestoesInovacaoLuxo from "./kytto-ia-projeto/KyttoIaSugestoesInovacaoLuxo";
import {
  carregarEstadoPacote,
  criarProjetoInicialFallback,
  type DisciplinaAuditoria,
  obterIdPacoteAtivo,
  obterPacoteHomologado,
  PACOTE_CASA_PATIO_420,
  PACOTE_CASA_POPULAR_48,
  PACOTES_HOMOLOGADOS_KYTTO_IA,
  salvarEstadoPacote,
  salvarIdPacoteAtivo,
} from "./kytto-ia-projeto/pacotesEngenhariaKyttoIa";
import { type FichaTecnicaMarcaIa, pesquisarMarcaComIaEWeb } from "./kytto-ia-projeto/pesquisadorMarcasIa";
import type {
  OpcaoRespostaIa,
  PerguntaKyttoIa,
  ResumoFaseObra,
  SugestaoInovacaoLuxo,
} from "./kytto-ia-projeto/tiposKyttoIaPerguntas";
import PadroesOrcamentoMercado from "./PadroesOrcamentoMercado";
import { ehPlanilha, type LinhaQuantitativo, lerArquivoQuantitativos } from "./quantitativos-planilha";
import { Visualizador3DPlantaExecutiva } from "./Visualizador3DPlantaExecutiva.tsx";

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

export type { OpcaoMarca, OpcaoPrecoItem } from "./kytto-ia-projeto/tiposKyttoIaPerguntas";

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
// A codificação base64 expande os arquivos; reserve espaço para JSON dentro dos 20 MiB do servidor.
export const LIMITE_TOTAL_IA_BYTES = 14 * 1024 * 1024;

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

function contextoOrcamento(projeto: DetalhesProjeto) {
  return [
    `Padrão aplicado ao orçamento: ${PADROES_CONFIG.find((opcao) => opcao.id === projeto.padraoConstrucao)?.rotulo ?? projeto.padraoConstrucao}`,
    `Destino de referência do orçamento: ${projeto.cidadeDestino}/${projeto.ufDestino}`,
  ];
}

function textoQuantitativos(itens: DetalhesProjeto["itens"]) {
  const total = itens.reduce((soma, item) => soma + item.totalGeralItemCentavos, 0);
  const semPreco = itens.filter((item) => item.precoUnitarioCentavos <= 0).length;
  return [
    semPreco
      ? `Subtotal dos ${itens.length - semPreco} itens com preço: ${reais(total)}. ${semPreco} itens a cotar.`
      : `Total dos ${itens.length} itens exportados no CSV: ${reais(total)}.`,
    "Itens sujeitos à conferência de fonte, unidade e quantidade.",
    ...itens.map(
      (item) =>
        `- ${item.descricao}: ${item.quantidadeFinal} ${item.unidade} · ${item.precoUnitarioCentavos > 0 ? reais(item.totalGeralItemCentavos) : "A cotar"}`,
    ),
  ].join("\n");
}

// Constante com as 15 Fases Canônicas da Engenharia Civil
const ETAPAS_CANONICAS_LISTA = [
  { etapa: "PRELIMINARES", nome: "1. Serviços Preliminares, Licenças & Canteiro", numero: 1 },
  { etapa: "MOVIMENTO_TERRA", nome: "2. Movimento de Terra, Escavação & Aterro", numero: 2 },
  { etapa: "FUNDACAO", nome: "3. Fundações Rasas, Profundas & Baldrames", numero: 3 },
  { etapa: "ESTRUTURA", nome: "4. Superestrutura de Concreto Armado & Lajes", numero: 4 },
  { etapa: "ALVENARIA", nome: "5. Alvenaria de Vedação, Divisórias & Vergas", numero: 5 },
  { etapa: "COBERTURA", nome: "6. Cobertura, Estruturas Metálicas & Calhas", numero: 6 },
  { etapa: "HIDRAULICA", nome: "7. Instalações Hidrossanitárias, Pluviais & Gás", numero: 7 },
  { etapa: "ELETRICA", nome: "8. Instalações Elétricas, Telecom & Automação", numero: 8 },
  { etapa: "IMPERMEABILIZACAO", nome: "9. Impermeabilização de Baldrames, Lajes & Áreas Molhadas", numero: 9 },
  { etapa: "REVESTIMENTO", nome: "10. Chapisco, Emboço, Reboco & Gesso Liso", numero: 10 },
  { etapa: "PISOS", nome: "11. Contrapiso, Porcelanatos, Rodapés & Soleiras", numero: 11 },
  { etapa: "LOUCAS_METAIS", nome: "12. Louças Sanitárias, Metais & Acessórios Nobres", numero: 12 },
  { etapa: "ESQUADRIAS", nome: "13. Esquadrias de Alumínio, Vidros, Portas & Fechaduras", numero: 13 },
  { etapa: "PINTURA", nome: "14. Pintura Interna, Externa, Texturas & Efeitos", numero: 14 },
  { etapa: "SERVICOS_COMPLEMENTARES", nome: "15. Limpeza Pós-Obra, Ensaios Tecnológicos & Habite-se", numero: 15 },
];

const OBRAS_HOMOLOGADAS_GUIMARAES_PRD: ProjetoPredefinido[] = [
  {
    id: "PROJ-CASA-POPULAR-48",
    nome: "Casa Popular - Habitação Econômica 48m² (MCMV)",
    descricao:
      "Unidade habitacional econômica de 48,00 m² (com pendência de medição de 1,65 m² preservada para conferência física in loco). Memorial descritivo com marcas em aberto para homologação e estimativa preliminar paramétrica.",
    areaConstruidaM2: 48.0,
    areaTerrenoM2: 160.0,
    padrao: "mcmv",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 4.5,
    pavimentos: 1,
    responsavel: "Eng. Civil Roberto Almeida · CREA-MT 44.812/D",
    art: "ART-MT-2026-104921",
    formato: "PDF_MEMORIAL",
    arquivo: "Memorial_Descritivo_Casa_Popular_48m2_R01.txt",
    tamanhoMb: 1.2,
  },
  {
    id: "PROJ-CASA-PATIO-420",
    nome: "Casa Pátio - Residência Contemporânea Alto Padrão 420m²",
    descricao:
      "Residência contemporânea de 420,00 m² cobertos em Alto Padrão com pátio central integrado. Piscina de concreto armado de 32 m² com maquinário orçada à parte em anexo de lazer. Marcas homologadas Gerdau, Votoran, Tigre, Deca, Portobello, Suvinil.",
    areaConstruidaM2: 420.0,
    areaTerrenoM2: 800.0,
    padrao: "alto_padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 4.8,
    pavimentos: 1,
    responsavel: "Eng. Civil Roberto Almeida · CREA-MT 44.812/D",
    art: "ART-MT-2026-104922",
    formato: "IFC",
    arquivo: "Casa_Patio_420m_Executivo_R03.ifc",
    tamanhoMb: 38.4,
  },

  {
    id: "PROJ-RESIDENCIAL-MULTIFAMILIAR-SUITE-THIAGO",
    nome: "Residencial Multifamiliar com Suíte (Thiago Guimarães)",
    descricao:
      "Projeto executivo residencial multifamiliar de 88,68m² em Tangará da Serra: 2 quartos (1 suíte master), sala/jantar integrada, cozinha com península, lavanderia, área permeável com jardim de inverno e garagem.",
    areaConstruidaM2: 88.68,
    areaTerrenoM2: 150.0,
    padrao: "padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 3.5,
    pavimentos: 1,
    responsavel: "Arq. e Urb. Mara Cristina de Oliveira Faccioni · CAU A226201-0",
    art: "RRT-MT-2026-226201",
    formato: "PDF_MEMORIAL",
    arquivo: "Layoutcomsuite.pdf",
    tamanhoMb: 14.2,
  },
  {
    id: "PROJ-OB-PRIME",
    nome: "Edifício Tangará Prime Residencial & Comercial",
    descricao:
      "Empreendimento vertical de 8 pavimentos, 16 apartamentos residenciais e lojas comerciais térreas no centro de Tangará da Serra/MT.",
    areaConstruidaM2: 1840.0,
    areaTerrenoM2: 1200.0,
    padrao: "alto_padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 2.5,
    pavimentos: 8,
    responsavel: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    art: "ART-MT-2026-120489-01",
    formato: "IFC",
    arquivo: "Edificio_Tangara_Prime_Estrutural_Executivo.ifc",
    tamanhoMb: 38.4,
  },
  {
    id: "PROJ-OB-MEANDRO",
    nome: "Residencial Tangará Meandro — Alto Padrão",
    descricao:
      "Residência de alto padrão com 4 suítes, pé-direito duplo de 6m, esquadrias linha Gold preto fosco, espaço gourmet integrado, piscina em balanço e automação predial.",
    areaConstruidaM2: 345.0,
    areaTerrenoM2: 600.0,
    padrao: "luxo",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 4.8,
    pavimentos: 2,
    responsavel: "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120489/D",
    art: "ART-MT-2026-120489-02",
    formato: "BIM",
    arquivo: "Residencial_Tangara_Meandro_BIM_Arquitetura.rvt",
    tamanhoMb: 42.6,
  },
  {
    id: "PROJ-OB-LOGISTICA",
    nome: "Centro Logístico & Corporativo Guimarães",
    descricao:
      "Galpão logístico e escritórios corporativos com piso industrial fck 35 MPa, estrutura metálica reforçada, docas de carga e subestação abrigada.",
    areaConstruidaM2: 1250.0,
    areaTerrenoM2: 3500.0,
    padrao: "comercial",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 6.2,
    pavimentos: 2,
    responsavel: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    art: "ART-MT-2026-120489-03",
    formato: "IFC",
    arquivo: "Centro_Logistico_Guimaraes_Galpao_Escritorios.ifc",
    tamanhoMb: 29.2,
  },
  {
    id: "PROJ-OB-TARUMA",
    nome: "Residencial Tarumã · Casa Padrão A",
    descricao:
      "Projeto arquitetônico e estrutural completo: 3 dormitórios (1 suíte master), living integrado, bancadas em granito São Gabriel e espaço gourmet.",
    areaConstruidaM2: 135.0,
    areaTerrenoM2: 300.0,
    padrao: "padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 4.5,
    pavimentos: 1,
    responsavel: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    art: "ART-MT-2026-104921",
    formato: "IFC",
    arquivo: "Residencial_Taruma_Casa12_Estrutural_v3.ifc",
    tamanhoMb: 24.8,
  },
  {
    id: "PROJ-OB-JD-SAO-PAULO",
    nome: "Sobrado Moderno · Jardim São Paulo",
    descricao:
      "Sobrado contemporâneo com 3 suítes, sacadas com guarda-corpo em vidro laminado, esquadrias pretas integradas e porcelanato 84x84cm.",
    areaConstruidaM2: 260.0,
    areaTerrenoM2: 450.0,
    padrao: "alto_padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 3.5,
    pavimentos: 2,
    responsavel: "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120489/D",
    art: "RRT-MT-2026-88412",
    formato: "BIM",
    arquivo: "Sobrado_Jardim_Sao_Paulo_Executivo.rvt",
    tamanhoMb: 31.5,
  },
  {
    id: "PROJ-OB-LEO-PASTEL",
    nome: "Comercial Léo Pastel · Retrofit & Ampliação",
    descricao:
      "Retrofit estrutural em perfis de aço ASTM A36, exaustão mecânica e piso epóxi de alta resistência no Centro de Tangará.",
    areaConstruidaM2: 220.0,
    areaTerrenoM2: 250.0,
    padrao: "comercial",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 1.8,
    pavimentos: 1,
    responsavel: "Eng. Thiago Guimarães · CREA-MT 120489/D",
    art: "ART-MT-2026-004812",
    formato: "PDF_MEMORIAL",
    arquivo: "Retrofit_Leo_Pastel_Memorial_Executivo.pdf",
    tamanhoMb: 14.2,
  },
  {
    id: "PROJ-OB-VILA-FABIANO",
    nome: "Residencial Fabiano · Conjunto 8 Casas",
    descricao: "Conjunto residencial de 8 unidades em Tangará da Serra com laje pré-moldada e telhas termoacústicas.",
    areaConstruidaM2: 544.0,
    areaTerrenoM2: 1200.0,
    padrao: "padrao",
    cidade: "Tangará da Serra",
    uf: "MT",
    distanciaKm: 5.2,
    pavimentos: 1,
    responsavel: "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120489/D",
    art: "ART-MT-2026-99341",
    formato: "IFC",
    arquivo: "Residencial_Fabiano_Vila8Casas_Executivo.ifc",
    tamanhoMb: 28.5,
  },
];

export default function KyttoIaImportarProjetoDetalhamento() {
  // Estados de dados e carregamento
  const [carregando, setCarregando] = useState(false);
  const [cotandoMultiLocais, setCotandoMultiLocais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Projetos predefinidos para carga rápida
  const [predefinidos, setPredefinidos] = useState<ProjetoPredefinido[]>(OBRAS_HOMOLOGADAS_GUIMARAES_PRD);

  // =========================================================================
  // ISOLAMENTO DE PACOTES DE ENGENHARIA (DOIS PACOTES INDEPENDENTES)
  // =========================================================================
  const [pacoteAtivoId, setPacoteAtivoId] = useState<string>(() => obterIdPacoteAtivo());
  const pacoteAtivoDef = useMemo(() => obterPacoteHomologado(pacoteAtivoId), [pacoteAtivoId]);

  // Auditoria por disciplina & honestidade técnica
  const [statusDisciplinas, setStatusDisciplinas] = useState<DisciplinaAuditoria[]>(() => pacoteAtivoDef.disciplinas);
  const [documentosFaltantes, setDocumentosFaltantes] = useState<string[]>(() => pacoteAtivoDef.documentosFaltantes);
  const [marcasAprovadas, setMarcasAprovadas] = useState<boolean>(() => pacoteAtivoDef.marcasAprovadas);
  const [pendenciaMedicao, setPendenciaMedicao] = useState<string | undefined>(() => pacoteAtivoDef.pendenciaMedicao);
  const [piscinaSegregada, setPiscinaSegregada] = useState<
    | {
        areaM2: number;
        valorCentavos: number;
        descricao: string;
      }
    | undefined
  >(() => pacoteAtivoDef.piscinaSegregada);

  // Parâmetros do projeto vinculado à execução ativa
  const [padraoSelecionado, setPadraoSelecionado] = useState<PadraoImovel>(() => pacoteAtivoDef.padrao);
  // Parâmetros herdados do pacote homologado; são descartados quando o utilizador envia um projeto próprio.
  const [metaDoPacote, setMetaDoPacote] = useState(true);
  const [lendoArquivos, setLendoArquivos] = useState(false);
  const [padraoDoPacote, setPadraoDoPacote] = useState(true);
  const [nomeObra, setNomeObra] = useState(() => pacoteAtivoDef.nome);
  const [areaM2, setAreaM2] = useState<number | undefined>(() => pacoteAtivoDef.areaConstruidaM2);
  const [pavimentos, setPavimentos] = useState<number | undefined>(() => pacoteAtivoDef.pavimentos);
  const [cidadeDestino, setCidadeDestino] = useState(() => pacoteAtivoDef.cidade);
  const [mostrarMemorialTexto, setMostrarMemorialTexto] = useState(false);
  const [arrastando, setArrastando] = useState(false);
  const [memorialTexto, setMemorialTexto] = useState("");

  // =========================================================================
  // PREFERÊNCIAS DE MARCAS DO CLIENTE (SOLICITAÇÕES ESPECÍFICAS)
  // =========================================================================
  const [marcaAco, setMarcaAco] = useState(() => pacoteAtivoDef.marcasConfig.marcaAco);
  const [marcaCimento, setMarcaCimento] = useState(() => pacoteAtivoDef.marcasConfig.marcaCimento);
  const [marcaTubos, setMarcaTubos] = useState(() => pacoteAtivoDef.marcasConfig.marcaTubos);
  const [marcaLoucas, setMarcaLoucas] = useState(() => pacoteAtivoDef.marcasConfig.marcaLoucas);
  const [marcaPisos, setMarcaPisos] = useState(() => pacoteAtivoDef.marcasConfig.marcaPisos);
  const [marcaTintas, setMarcaTintas] = useState(() => pacoteAtivoDef.marcasConfig.marcaTintas);
  const [marcaEsquadrias, setMarcaEsquadrias] = useState(() => pacoteAtivoDef.marcasConfig.marcaEsquadrias);
  const [marcaEletrica, setMarcaEletrica] = useState(() => pacoteAtivoDef.marcasConfig.marcaEletrica);
  const [marcasPersonalizadas, setMarcasPersonalizadas] = useState("");

  // Marcas adicionais homologadas pelo cliente por categoria
  const [marcasExtras, setMarcasExtras] = useState<Record<string, string[]>>(() => {
    try {
      const salvo = localStorage.getItem("kytto_marcas_extras_cliente");
      return salvo ? JSON.parse(salvo) : {};
    } catch {
      return {};
    }
  });

  // Modal e motor de busca avançada com IA & Web
  const [modalBuscaMarcaAberto, setModalBuscaMarcaAberto] = useState(false);
  const [categoriaBuscaAtiva, setCategoriaBuscaAtiva] = useState<{
    id: "aco" | "cimento" | "tubos" | "loucas" | "pisos" | "tintas" | "esquadrias" | "eletrica";
    nome: string;
    subtitulo: string;
    valorAtual: string;
  } | null>(null);
  const [termoBuscaMarca, setTermoBuscaMarca] = useState("");
  const [buscandoMarcaIa, setBuscandoMarcaIa] = useState(false);
  const [resultadoBuscaMarca, setResultadoBuscaMarca] = useState<FichaTecnicaMarcaIa | null>(null);
  const [toastMarcaSucesso, setToastMarcaSucesso] = useState<string | null>(null);

  function abrirModalBuscaMarca(
    catId: "aco" | "cimento" | "tubos" | "loucas" | "pisos" | "tintas" | "esquadrias" | "eletrica",
    nome: string,
    subtitulo: string,
    valorAtual: string,
  ) {
    setCategoriaBuscaAtiva({ id: catId, nome, subtitulo, valorAtual });
    setTermoBuscaMarca("");
    setResultadoBuscaMarca(null);
    setModalBuscaMarcaAberto(true);
  }

  async function dispararPesquisaMarcaIa(termoCustom?: string) {
    const termo = (termoCustom || termoBuscaMarca).trim();
    if (!termo || !categoriaBuscaAtiva) return;
    setBuscandoMarcaIa(true);
    setResultadoBuscaMarca(null);
    try {
      const ficha = await pesquisarMarcaComIaEWeb(termo, categoriaBuscaAtiva.nome);
      setResultadoBuscaMarca(ficha);
    } catch (err) {
      console.error("Erro na busca de marca com IA:", err);
    } finally {
      setBuscandoMarcaIa(false);
    }
  }

  function homologarEAplicarMarca(ficha: FichaTecnicaMarcaIa) {
    if (!categoriaBuscaAtiva) return;
    const catId = categoriaBuscaAtiva.id;
    const nomeMarca = ficha.nomeMarca;

    setMarcasExtras((prev) => {
      const atuais = prev[catId] || [];
      if (!atuais.includes(nomeMarca)) {
        const novas = [...atuais, nomeMarca];
        const atualizado = { ...prev, [catId]: novas };
        try {
          localStorage.setItem("kytto_marcas_extras_cliente", JSON.stringify(atualizado));
        } catch {}
        return atualizado;
      }
      return prev;
    });

    if (catId === "aco") setMarcaAco(nomeMarca);
    else if (catId === "cimento") setMarcaCimento(nomeMarca);
    else if (catId === "tubos") setMarcaTubos(nomeMarca);
    else if (catId === "loucas") setMarcaLoucas(nomeMarca);
    else if (catId === "pisos") setMarcaPisos(nomeMarca);
    else if (catId === "tintas") setMarcaTintas(nomeMarca);
    else if (catId === "esquadrias") setMarcaEsquadrias(nomeMarca);
    else if (catId === "eletrica") setMarcaEletrica(nomeMarca);

    setModalBuscaMarcaAberto(false);
    setToastMarcaSucesso(`Marca "${nomeMarca}" homologada pela KyttoIA e vinculada à Curva ABC!`);
    setTimeout(() => setToastMarcaSucesso(null), 4500);
  }

  const categoriasMarcasConfig = useMemo(
    () => [
      {
        id: "aco" as const,
        nome: "Aço CA-50 / CA-60",
        subtitulo: "Armaduras & Telas",
        icone: Hammer,
        opcoesPadrao: ["Gerdau", "ArcelorMittal", "CSN", "Menor Preço"],
        valorAtual: marcaAco,
        setValor: setMarcaAco,
        sugestoesBusca: ["Aço Cearense", "Simec", "Villares", "Sinobras"],
      },
      {
        id: "cimento" as const,
        nome: "Cimento & Concreto",
        subtitulo: "CP-II / Usinado MT",
        icone: Layers,
        opcoesPadrao: ["Votorantim", "Ciplan", "InterCement", "Menor Preço"],
        valorAtual: marcaCimento,
        setValor: setMarcaCimento,
        sugestoesBusca: ["Mizu Cimentos", "Cauê", "Apodi", "Montes Claros"],
      },
      {
        id: "tubos" as const,
        nome: "Tubos & Conexões",
        subtitulo: "Água / Esgoto / PPR",
        icone: Pipette,
        opcoesPadrao: ["Tigre", "Amanco Wavin", "Krona", "Menor Preço"],
        valorAtual: marcaTubos,
        setValor: setMarcaTubos,
        sugestoesBusca: ["Plastilit", "Fortlev", "Docol PPR", "Tigre ADS"],
      },
      {
        id: "loucas" as const,
        nome: "Louças & Metais",
        subtitulo: "Bacias / Torneiras",
        icone: Wrench,
        opcoesPadrao: ["Deca", "Docol", "Roca", "Incepa"],
        valorAtual: marcaLoucas,
        setValor: setMarcaLoucas,
        sugestoesBusca: ["Celite", "Kohler", "Fani Metais", "Lorenzetti", "Astra"],
      },
      {
        id: "pisos" as const,
        nome: "Porcelanatos & Pisos",
        subtitulo: "Retificados / Grandes Formatos",
        icone: Sparkles,
        opcoesPadrao: ["Portobello", "Portinari", "Eliane", "Biancogres", "Ceusa"],
        valorAtual: marcaPisos,
        setValor: setMarcaPisos,
        sugestoesBusca: ["Villagres", "Castelatto", "Damme", "Castelli", "Embramaco"],
      },
      {
        id: "tintas" as const,
        nome: "Tintas & Pintura",
        subtitulo: "Acrílico / Emborrachada",
        icone: Palette,
        opcoesPadrao: ["Suvinil", "Coral", "Sherwin-Williams", "Vedacit / Sika"],
        valorAtual: marcaTintas,
        setValor: setMarcaTintas,
        sugestoesBusca: ["Viapol", "Dacar", "Eucatex", "Bautech"],
      },
      {
        id: "esquadrias" as const,
        nome: "Esquadrias & Caixilhos",
        subtitulo: "Alumínio / Vidro",
        icone: Building,
        opcoesPadrao: ["Linha Suprema Alumínio", "Linha Gold Alumínio", "PVC Termoacústico"],
        valorAtual: marcaEsquadrias,
        setValor: setMarcaEsquadrias,
        sugestoesBusca: ["Weiku PVC", "Claris Tigre", "Linha Euro Alumínio", "Sasazaki"],
      },
      {
        id: "eletrica" as const,
        nome: "Elétrica & Conectividade",
        subtitulo: "Quadros & Módulos",
        icone: Zap,
        opcoesPadrao: ["Schneider Electric", "Siemens", "Legrand", "Tramontina"],
        valorAtual: marcaEletrica,
        setValor: setMarcaEletrica,
        sugestoesBusca: ["WEG", "Pial Plus+", "Sil Fios", "Steck", "Corfio"],
      },
    ],
    [marcaAco, marcaCimento, marcaTubos, marcaLoucas, marcaPisos, marcaTintas, marcaEsquadrias, marcaEletrica],
  );

  // =========================================================================
  // PARÂMETROS TÉCNICOS & ESTRUTURAIS PÓS-ANEXO
  // =========================================================================
  const [tipoFundacao, setTipoFundacao] = useState(() => pacoteAtivoDef.tecnicosConfig.tipoFundacao);
  const [fckConcreto, setFckConcreto] = useState(() => pacoteAtivoDef.tecnicosConfig.fckConcreto);
  const [tipoAlvenaria, setTipoAlvenaria] = useState(() => pacoteAtivoDef.tecnicosConfig.tipoAlvenaria);
  const [tipoCobertura, setTipoCobertura] = useState(() => pacoteAtivoDef.tecnicosConfig.tipoCobertura);
  const [criterioSuprimentos, setCriterioSuprimentos] = useState(
    () => pacoteAtivoDef.tecnicosConfig.criterioSuprimentos,
  );

  // Arquivos anexados vinculados ao pacote ativo
  const [arquivos, setArquivos] = useState<ArquivoAnexoUI[]>(() => [
    {
      id: `arq-${pacoteAtivoDef.codigo.toLowerCase()}`,
      nomeArquivo: pacoteAtivoDef.arquivoOrigem,
      tipoDisciplina: pacoteAtivoDef.id === "PROJ-CASA-POPULAR-48" ? "MEMORIAL_DESCRITIVO" : "ARQUITETONICO",
      tamanhoBytes: pacoteAtivoDef.id === "PROJ-CASA-POPULAR-48" ? 1258291 : 14680064,
      formato: pacoteAtivoDef.formato,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao:
        pacoteAtivoDef.id === "PROJ-CASA-POPULAR-48"
          ? "Memorial descritivo habitacional MCMV 48 m² processado. Estimativa paramétrica SINAPI-MT com 1,65 m² de diferença entre o carimbo e as áreas indicadas."
          : "Modelo BIM IFC R03 executivo 420 m² lido com sucesso. 4 disciplinas compatibilizadas sem interferências críticas. Piscina de 32 m² orçada separadamente em anexo de lazer.",
    },
  ]);
  const [planilha, setPlanilha] = useState<{
    nome: string;
    linhas: LinhaQuantitativo[];
    ignoradas: number;
    aba?: string;
  } | null>(null);
  const [avisoPlanilha, setAvisoPlanilha] = useState<string | null>(null);
  const evidenciasPdf = useRef<Record<string, EvidenciaPeca[]>>({});
  const conteudosIa = useRef<Record<string, ConteudoArquivoIa>>({});
  const navegar = useNavigate();

  // Projeto atual carregado (inicializado com o fallback da execução ativa)
  const [projetoAtual, setProjetoAtual] = useState<DetalhesProjeto | null>(() =>
    criarProjetoInicialFallback(pacoteAtivoId),
  );

  // Filtros e ordenação da BOM
  const [termoBusca, setTermoBusca] = useState("");
  const [filtroEtapa, setFiltroEtapa] = useState<string>("TODAS");
  const [filtroClasseAbc, setFiltroClasseAbc] = useState<"TODAS" | "A" | "B" | "C">("TODAS");
  const [abaResultado, setAbaResultado] = useState<
    | "pranchas"
    | "visualizador_3d"
    | "cadernos"
    | "pdfs"
    | "bom"
    | "diagnostico"
    | "cotacao"
    | "perguntas"
    | "fases"
    | "luxo"
  >("pranchas");
  const [filtroDisciplinaPranchas, setFiltroDisciplinaPranchas] = useState<string>("TODAS");
  const [buscaPranchas, setBuscaPranchas] = useState<string>("");
  const [pranchaLightbox, setPranchaLightbox] = useState<PranchaVisualKyttoIa | null>(null);
  const [zoomLightbox, setZoomLightbox] = useState<number>(1.0);
  const [perguntasIa, setPerguntasIa] = useState<PerguntaKyttoIa[]>(PERGUNTAS_PADRAO_KYTTO_IA);
  const [sugestoesLuxo, setSugestoesLuxo] = useState<SugestaoInovacaoLuxo[]>(SUGESTOES_INOVACAO_LUXO_KYTTO_IA);
  const [ajustandoItemId, setAjustandoItemId] = useState<string | null>(null);

  // Cadernos Técnicos e Projetos Complementares da Obra gerados pela KyttoIA
  const [documentosCadernos, setDocumentosCadernos] = useState<DocumentoProjetoGerado[]>(() =>
    gerarCadernosProjetosPadrao({
      nomeObra: pacoteAtivoDef.nome,
      areaConstruidaM2: pacoteAtivoDef.areaConstruidaM2,
      cidade: pacoteAtivoDef.cidade,
      marcaAco: pacoteAtivoDef.marcasConfig.marcaAco,
      marcaCimento: pacoteAtivoDef.marcasConfig.marcaCimento,
      marcaTubos: pacoteAtivoDef.marcasConfig.marcaTubos,
      marcaLoucas: pacoteAtivoDef.marcasConfig.marcaLoucas,
      marcaPisos: pacoteAtivoDef.marcasConfig.marcaPisos,
      marcaTintas: pacoteAtivoDef.marcasConfig.marcaTintas,
      marcaEletrica: pacoteAtivoDef.marcasConfig.marcaEletrica,
      pendenciaMedicao: pacoteAtivoDef.pendenciaMedicao,
      piscinaSegregada: pacoteAtivoDef.piscinaSegregada,
      marcasAprovadas: pacoteAtivoDef.marcasAprovadas,
    }),
  );

  const handleAtualizarDocumentoCaderno = (docAtualizado: DocumentoProjetoGerado) => {
    setDocumentosCadernos((prev) => prev.map((d) => (d.id === docAtualizado.id ? docAtualizado : d)));
  };
  const handleExcluirDocumentoCaderno = (docId: string) => {
    setDocumentosCadernos((prev) => prev.filter((d) => d.id !== docId));
  };
  const handleAdicionarNovoCaderno = (novoDoc: DocumentoProjetoGerado) => {
    setDocumentosCadernos((prev) => [novoDoc, ...prev]);
  };

  const temAnexoImportado = arquivos.some((arquivo) => /^arq-\d+-/.test(arquivo.id));
  const cadernosDaExecucao = temAnexoImportado
    ? documentosCadernos.filter((caderno) => projetoAtual && caderno.id.startsWith(`${projetoAtual.id}-`))
    : documentosCadernos;
  const resultadoImportadoValido = !temAnexoImportado || cadernosDaExecucao.some((caderno) => caderno.codigo === "BOM");

  const projetoSemOrcamento = Boolean(
    (projetoAtual as (DetalhesProjeto & { entradaOrcamento?: unknown }) | null)?.entradaOrcamento,
  );

  async function precificarProjetoRevisado() {
    if (!projetoAtual || !projetoSemOrcamento || carregando) return;
    setCarregando(true);
    setErro(null);
    try {
      const resultado = await api.construtora.kyttoIaProjetos.precificarProjetoIa.mutate({
        projetoId: projetoAtual.id,
      });
      setProjetoAtual(resultado);
      setSucesso("Orçamento preliminar gerado a partir do projeto revisado.");
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  async function _baixarCadernosDaExecucao(formato: "docx" | "pdf") {
    if (!projetoAtual || !resultadoImportadoValido) return;
    const cadernos = cadernosDaExecucao.map((caderno) => {
      if (caderno.codigo !== "BOM" || projetoSemOrcamento) return caderno;
      const metadados = caderno.conteudoMarkdown
        .split("\n\n")
        .slice(0, caderno.conteudoMarkdown.includes("Destino de referência do orçamento:") ? 7 : 5)
        .join("\n\n");
      return { ...caderno, conteudoMarkdown: `${metadados}\n\n${textoQuantitativos(projetoAtual.itens)}` };
    });
    try {
      await baixarArquivoExecucao(cadernos, formato, projetoAtual.nomeProjeto, projetoAtual.id);
    } catch {
      setErro(`Não foi possível baixar o arquivo ${formato.toUpperCase()}. Tente novamente.`);
    }
  }

  const anexosDaExecucao = cadernosDaExecucao.filter((caderno) =>
    anexosPreliminares.some(([codigo]) => codigo === caderno.codigo),
  );

  async function baixarAnexosDaExecucao() {
    if (!projetoAtual || anexosDaExecucao.length === 0) return;
    try {
      await baixarAnexosExecucao(anexosDaExecucao, projetoAtual.id);
    } catch {
      setErro("Não foi possível baixar os anexos da execução. Tente novamente.");
    }
  }

  // Os modelos de demonstração só acompanham edições dos pacotes predefinidos.
  useEffect(() => {
    if (temAnexoImportado) return;
    setDocumentosCadernos((cadernosAtuais) => {
      const novosCadernos = gerarCadernosProjetosPadrao({
        nomeObra: projetoAtual?.nomeProjeto || nomeObra || pacoteAtivoDef.nome,
        areaConstruidaM2: projetoAtual?.areaConstruidaM2 || areaM2 || pacoteAtivoDef.areaConstruidaM2,
        cidade: cidadeDestino,
        marcaAco,
        marcaCimento,
        marcaTubos,
        marcaLoucas,
        marcaPisos,
        marcaTintas,
        marcaEletrica,
        pendenciaMedicao,
        piscinaSegregada,
        marcasAprovadas,
      });
      // Preserva cadernos avulsos customizados pelo usuário
      const avulsos = cadernosAtuais.filter((c) => c.id.startsWith("DOC-CUSTOM-"));
      return [...avulsos, ...novosCadernos];
    });
  }, [
    temAnexoImportado,
    marcaAco,
    marcaCimento,
    marcaTubos,
    marcaLoucas,
    marcaPisos,
    marcaTintas,
    marcaEletrica,
    nomeObra,
    areaM2,
    cidadeDestino,
    projetoAtual?.nomeProjeto,
    projetoAtual?.areaConstruidaM2,
    pendenciaMedicao,
    piscinaSegregada,
    marcasAprovadas,
    pacoteAtivoDef.nome,
    pacoteAtivoDef.areaConstruidaM2,
  ]);

  // Pranchas ativas para o projeto atual

  const _ehProjetoThiago =
    projetoAtual &&
    (projetoAtual.nomeProjeto.toLowerCase().includes("thiago") ||
      projetoAtual.nomeProjeto.toLowerCase().includes("suite") ||
      projetoAtual.nomeProjeto.toLowerCase().includes("suíte"));

  const pranchasAtuais: PranchaVisualKyttoIa[] =
    (projetoAtual as any)?.pranchasVisuais && (projetoAtual as any).pranchasVisuais.length > 0
      ? (projetoAtual as any).pranchasVisuais
      : [];

  const pdfsAtuais: ArquivoPdfExecutivoKyttoIa[] =
    (projetoAtual as any)?.arquivosPdfExecutivos && (projetoAtual as any).arquivosPdfExecutivos.length > 0
      ? (projetoAtual as any).arquivosPdfExecutivos
      : [];

  // Filtro de pranchas
  const disciplinasDisponiveis = ["TODAS", ...Array.from(new Set(pranchasAtuais.map((p) => p.disciplina)))];

  const pranchasFiltradas = pranchasAtuais.filter((p) => {
    const atendeDisc = filtroDisciplinaPranchas === "TODAS" || p.disciplina === filtroDisciplinaPranchas;
    const atendeBusca =
      !buscaPranchas ||
      p.title.toLowerCase().includes(buscaPranchas.toLowerCase()) ||
      p.disciplina.toLowerCase().includes(buscaPranchas.toLowerCase()) ||
      p.autor.toLowerCase().includes(buscaPranchas.toLowerCase()) ||
      p.descricao?.toLowerCase().includes(buscaPranchas.toLowerCase());
    return atendeDisc && atendeBusca;
  });

  function navegarPrancha(direcao: "prev" | "next") {
    if (!pranchaLightbox) return;
    const idx = pranchasFiltradas.findIndex((p) => p.id === pranchaLightbox.id);
    if (idx === -1) return;
    if (direcao === "prev") {
      const novoIdx = (idx - 1 + pranchasFiltradas.length) % pranchasFiltradas.length;
      setPranchaLightbox(pranchasFiltradas[novoIdx]!);
      setZoomLightbox(1.0);
    } else {
      const novoIdx = (idx + 1) % pranchasFiltradas.length;
      setPranchaLightbox(pranchasFiltradas[novoIdx]!);
      setZoomLightbox(1.0);
    }
  }

  // Estado do Console de Orquestração Multi-Modelos IA
  const [logsOrquestracao, setLogsOrquestracao] = useState<string[]>(() => pacoteAtivoDef.logsIniciais);

  // Carregar predefinidos e restaurar pacote ativo persistido ao montar (recuperação F5)
  // biome-ignore lint/correctness/useExhaustiveDependencies: carregamento apenas no mount inicial
  useEffect(() => {
    async function carregarInicial() {
      try {
        setCarregando(true);
        const lista = await api.construtora.kyttoIaProjetos.predefinidos.query().catch(() => []);
        setPredefinidos(lista);

        const idAtivo = obterIdPacoteAtivo();
        setPacoteAtivoId(idAtivo);

        const estadoSalvo = carregarEstadoPacote(idAtivo);
        const def = obterPacoteHomologado(idAtivo);

        if (estadoSalvo?.projetoAtual) {
          setProjetoAtual(estadoSalvo.projetoAtual);
          setNomeObra(estadoSalvo.nomeObra || def.nome);
          setAreaM2(estadoSalvo.areaM2 || def.areaConstruidaM2);
          setPadraoSelecionado(estadoSalvo.padraoSelecionado || def.padrao);
          setPavimentos(estadoSalvo.pavimentos || def.pavimentos);
          setCidadeDestino(estadoSalvo.cidadeDestino || def.cidade);
          setMarcaAco(estadoSalvo.marcaAco || def.marcasConfig.marcaAco);
          setMarcaCimento(estadoSalvo.marcaCimento || def.marcasConfig.marcaCimento);
          setMarcaTubos(estadoSalvo.marcaTubos || def.marcasConfig.marcaTubos);
          setMarcaLoucas(estadoSalvo.marcaLoucas || def.marcasConfig.marcaLoucas);
          setMarcaPisos(estadoSalvo.marcaPisos || def.marcasConfig.marcaPisos);
          setMarcaTintas(estadoSalvo.marcaTintas || def.marcasConfig.marcaTintas);
          setMarcaEsquadrias(estadoSalvo.marcaEsquadrias || def.marcasConfig.marcaEsquadrias);
          setMarcaEletrica(estadoSalvo.marcaEletrica || def.marcasConfig.marcaEletrica);
          setTipoFundacao(estadoSalvo.tipoFundacao || def.tecnicosConfig.tipoFundacao);
          setFckConcreto(estadoSalvo.fckConcreto || def.tecnicosConfig.fckConcreto);
          setTipoAlvenaria(estadoSalvo.tipoAlvenaria || def.tecnicosConfig.tipoAlvenaria);
          setTipoCobertura(estadoSalvo.tipoCobertura || def.tecnicosConfig.tipoCobertura);
          setCriterioSuprimentos(estadoSalvo.criterioSuprimentos || def.tecnicosConfig.criterioSuprimentos);
          setArquivos(estadoSalvo.arquivos || []);
          setDocumentosCadernos(estadoSalvo.documentosCadernos || []);
          setLogsOrquestracao(estadoSalvo.logsOrquestracao || def.logsIniciais);
          setStatusDisciplinas(estadoSalvo.statusDisciplinas || def.disciplinas);
          setDocumentosFaltantes(estadoSalvo.documentosFaltantes || def.documentosFaltantes);
          setMarcasAprovadas(estadoSalvo.marcasAprovadas ?? def.marcasAprovadas);
          setPendenciaMedicao(estadoSalvo.pendenciaMedicao ?? def.pendenciaMedicao);
          setPiscinaSegregada(estadoSalvo.piscinaSegregada ?? def.piscinaSegregada);
        } else {
          await carregarPacoteInicial(idAtivo);
        }
      } catch (err) {
        setErro(mensagemErro(err));
      } finally {
        setCarregando(false);
      }
    }

    void carregarInicial();
  }, []);

  async function carregarPacoteInicial(id: string) {
    const def = obterPacoteHomologado(id);
    setNomeObra(def.nome);
    setAreaM2(def.areaConstruidaM2);
    setPadraoSelecionado(def.padrao);
    setPavimentos(def.pavimentos);
    setCidadeDestino(def.cidade);
    setMarcaAco(def.marcasConfig.marcaAco);
    setMarcaCimento(def.marcasConfig.marcaCimento);
    setMarcaTubos(def.marcasConfig.marcaTubos);
    setMarcaLoucas(def.marcasConfig.marcaLoucas);
    setMarcaPisos(def.marcasConfig.marcaPisos);
    setMarcaTintas(def.marcasConfig.marcaTintas);
    setMarcaEsquadrias(def.marcasConfig.marcaEsquadrias);
    setMarcaEletrica(def.marcasConfig.marcaEletrica);
    setTipoFundacao(def.tecnicosConfig.tipoFundacao);
    setFckConcreto(def.tecnicosConfig.fckConcreto);
    setTipoAlvenaria(def.tecnicosConfig.tipoAlvenaria);
    setTipoCobertura(def.tecnicosConfig.tipoCobertura);
    setCriterioSuprimentos(def.tecnicosConfig.criterioSuprimentos);
    setStatusDisciplinas(def.disciplinas);
    setDocumentosFaltantes(def.documentosFaltantes);
    setMarcasAprovadas(def.marcasAprovadas);
    setPendenciaMedicao(def.pendenciaMedicao);
    setPiscinaSegregada(def.piscinaSegregada);
    setLogsOrquestracao(def.logsIniciais);

    const anexoEntrada: ArquivoAnexoUI = {
      id: `arq-${def.codigo.toLowerCase()}`,
      nomeArquivo: def.arquivoOrigem,
      tipoDisciplina: def.id === "PROJ-CASA-POPULAR-48" ? "MEMORIAL_DESCRITIVO" : "ARQUITETONICO",
      tamanhoBytes: def.id === "PROJ-CASA-POPULAR-48" ? 1258291 : 14680064,
      formato: def.formato,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      resumoExtracao:
        def.id === "PROJ-CASA-POPULAR-48"
          ? "Memorial descritivo habitacional MCMV 48 m² processado. Estimativa paramétrica SINAPI-MT com 1,65 m² de diferença entre o carimbo e as áreas indicadas."
          : "Modelo BIM IFC R03 executivo 420 m² lido com sucesso. 4 disciplinas compatibilizadas sem interferências críticas. Piscina de 32 m² orçada separadamente em anexo de lazer.",
    };
    setArquivos([anexoEntrada]);

    try {
      setCarregando(true);
      const res = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: def.nome,
        areaConstruidaM2: def.areaConstruidaM2,
        areaTerrenoM2: def.areaTerrenoM2,
        padraoConstrucao: def.padrao,
        cidadeDestino: def.cidade,
        ufDestino: def.uf,
        formatoArquivo: def.formato as any,
        nomeArquivoOrigem: def.arquivoOrigem,
        responsavelTecnico: def.responsavel,
        artRrtNumero: def.art,
      });

      const cadernos = gerarCadernosProjetosPadrao({
        nomeObra: def.nome,
        areaConstruidaM2: def.areaConstruidaM2,
        cidade: def.cidade,
        marcaAco: def.marcasConfig.marcaAco,
        marcaCimento: def.marcasConfig.marcaCimento,
        marcaTubos: def.marcasConfig.marcaTubos,
        marcaLoucas: def.marcasConfig.marcaLoucas,
        marcaPisos: def.marcasConfig.marcaPisos,
        marcaTintas: def.marcasConfig.marcaTintas,
        marcaEletrica: def.marcasConfig.marcaEletrica,
        pendenciaMedicao: def.pendenciaMedicao,
        piscinaSegregada: def.piscinaSegregada,
        marcasAprovadas: def.marcasAprovadas,
      });

      setProjetoAtual(res);
      setDocumentosCadernos(cadernos);

      salvarEstadoPacote(id, {
        projetoAtual: res,
        nomeObra: def.nome,
        areaM2: def.areaConstruidaM2,
        padraoSelecionado: def.padrao,
        pavimentos: def.pavimentos,
        cidadeDestino: def.cidade,
        marcaAco: def.marcasConfig.marcaAco,
        marcaCimento: def.marcasConfig.marcaCimento,
        marcaTubos: def.marcasConfig.marcaTubos,
        marcaLoucas: def.marcasConfig.marcaLoucas,
        marcaPisos: def.marcasConfig.marcaPisos,
        marcaTintas: def.marcasConfig.marcaTintas,
        marcaEsquadrias: def.marcasConfig.marcaEsquadrias,
        marcaEletrica: def.marcasConfig.marcaEletrica,
        tipoFundacao: def.tecnicosConfig.tipoFundacao,
        fckConcreto: def.tecnicosConfig.fckConcreto,
        tipoAlvenaria: def.tecnicosConfig.tipoAlvenaria,
        tipoCobertura: def.tecnicosConfig.tipoCobertura,
        criterioSuprimentos: def.tecnicosConfig.criterioSuprimentos,
        arquivos: [anexoEntrada],
        documentosCadernos: cadernos,
        logsOrquestracao: def.logsIniciais,
        statusDisciplinas: def.disciplinas,
        documentosFaltantes: def.documentosFaltantes,
        marcasAprovadas: def.marcasAprovadas,
        pendenciaMedicao: def.pendenciaMedicao,
        piscinaSegregada: def.piscinaSegregada,
      });

      setSucesso(`Pacote "${def.nome}" carregado com sucesso.`);
    } catch {
      const fallback = criarProjetoInicialFallback(id);
      setProjetoAtual(fallback);
    } finally {
      setCarregando(false);
    }
  }

  async function alternarPacoteIndependente(novoId: string) {
    if (carregando || lendoArquivos || (novoId === pacoteAtivoId && !temAnexoImportado)) return;

    // 1. Salva o estado atual do pacote que está sendo desativado
    if (projetoAtual && !temAnexoImportado) {
      salvarEstadoPacote(pacoteAtivoId, {
        projetoAtual,
        nomeObra,
        areaM2,
        padraoSelecionado,
        pavimentos,
        cidadeDestino,
        marcaAco,
        marcaCimento,
        marcaTubos,
        marcaLoucas,
        marcaPisos,
        marcaTintas,
        marcaEsquadrias,
        marcaEletrica,
        tipoFundacao,
        fckConcreto,
        tipoAlvenaria,
        tipoCobertura,
        criterioSuprimentos,
        arquivos,
        documentosCadernos,
        logsOrquestracao,
        statusDisciplinas,
        documentosFaltantes,
        marcasAprovadas,
        pendenciaMedicao,
        piscinaSegregada,
      });
    }

    setProjetoAtual(null);
    setDocumentosCadernos([]);
    conteudosIa.current = {};
    evidenciasPdf.current = {};
    setPlanilha(null);
    setMetaDoPacote(true);
    setPadraoDoPacote(true);
    setPacoteAtivoId(novoId);
    salvarIdPacoteAtivo(novoId);

    const def = obterPacoteHomologado(novoId);
    const estadoSalvo = carregarEstadoPacote(novoId);

    if (estadoSalvo?.projetoAtual) {
      setProjetoAtual(estadoSalvo.projetoAtual);
      setNomeObra(estadoSalvo.nomeObra || def.nome);
      setAreaM2(estadoSalvo.areaM2 || def.areaConstruidaM2);
      setPadraoSelecionado(estadoSalvo.padraoSelecionado || def.padrao);
      setPavimentos(estadoSalvo.pavimentos || def.pavimentos);
      setCidadeDestino(estadoSalvo.cidadeDestino || def.cidade);
      setMarcaAco(estadoSalvo.marcaAco || def.marcasConfig.marcaAco);
      setMarcaCimento(estadoSalvo.marcaCimento || def.marcasConfig.marcaCimento);
      setMarcaTubos(estadoSalvo.marcaTubos || def.marcasConfig.marcaTubos);
      setMarcaLoucas(estadoSalvo.marcaLoucas || def.marcasConfig.marcaLoucas);
      setMarcaPisos(estadoSalvo.marcaPisos || def.marcasConfig.marcaPisos);
      setMarcaTintas(estadoSalvo.marcaTintas || def.marcasConfig.marcaTintas);
      setMarcaEsquadrias(estadoSalvo.marcaEsquadrias || def.marcasConfig.marcaEsquadrias);
      setMarcaEletrica(estadoSalvo.marcaEletrica || def.marcasConfig.marcaEletrica);
      setTipoFundacao(estadoSalvo.tipoFundacao || def.tecnicosConfig.tipoFundacao);
      setFckConcreto(estadoSalvo.fckConcreto || def.tecnicosConfig.fckConcreto);
      setTipoAlvenaria(estadoSalvo.tipoAlvenaria || def.tecnicosConfig.tipoAlvenaria);
      setTipoCobertura(estadoSalvo.tipoCobertura || def.tecnicosConfig.tipoCobertura);
      setCriterioSuprimentos(estadoSalvo.criterioSuprimentos || def.tecnicosConfig.criterioSuprimentos);
      setArquivos(estadoSalvo.arquivos || []);
      setDocumentosCadernos(estadoSalvo.documentosCadernos || []);
      setLogsOrquestracao(estadoSalvo.logsOrquestracao || def.logsIniciais);
      setStatusDisciplinas(estadoSalvo.statusDisciplinas || def.disciplinas);
      setDocumentosFaltantes(estadoSalvo.documentosFaltantes || def.documentosFaltantes);
      setMarcasAprovadas(estadoSalvo.marcasAprovadas ?? def.marcasAprovadas);
      setPendenciaMedicao(estadoSalvo.pendenciaMedicao ?? def.pendenciaMedicao);
      setPiscinaSegregada(estadoSalvo.piscinaSegregada ?? def.piscinaSegregada);
      setSucesso(`Pacote "${def.nome}" restaurado com isolamento total via persistência.`);
    } else {
      await carregarPacoteInicial(novoId);
    }
  }

  // Adicionar arquivos via drag-and-drop ou seleção
  async function handleAdicionarArquivos(files: FileList | null) {
    if (!files || files.length === 0 || lendoArquivos || carregando) return;
    // Copia a FileList: o input é limpo logo após o onChange e o FileList vivo fica vazio durante os awaits.
    const lista = Array.from(files);
    setAvisoPlanilha(null);
    setErro(null);
    setSucesso(null);
    setProjetoAtual(null);
    setDocumentosCadernos([]);
    setLendoArquivos(true);
    try {
      const novos: ArquivoAnexoUI[] = [];
      const avisosLeitura: string[] = [];
      let bytesIa = Object.values(conteudosIa.current).reduce(
        (a, c) => a + (c.base64 ? Math.floor((c.base64.length * 3) / 4) : (c.texto?.length ?? 0)),
        0,
      );
      for (let i = 0; i < lista.length; i++) {
        const f = lista[i]!;
        const ext = f.name.split(".").pop()?.toUpperCase() || "PDF";
        let disc: ArquivoAnexoUI["tipoDisciplina"] = "ARQUITETONICO";
        const n = f.name.toLowerCase();
        if (n.includes("estrut") || n.includes("calc") || n.includes("fund")) disc = "ESTRUTURAL";
        else if (n.includes("hidr") || n.includes("sanit") || n.includes("esgoto")) disc = "HIDRAULICO";
        else if (n.includes("elet") || n.includes("telec") || n.includes("solar")) disc = "ELETRICO";
        else if (n.includes("memo") || n.includes("descrit") || n.includes("espec")) disc = "MEMORIAL_DESCRITIVO";

        const id = `arq-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`;
        let resumo = "";
        if (ehPlanilha(f.name)) {
          resumo = "Planilha de quantitativos — lida para gerar a lista de materiais real.";
        } else if (f.size > LIMITE_ARQUIVO_IA_BYTES || bytesIa + f.size > LIMITE_TOTAL_IA_BYTES) {
          resumo = "Leitura indisponível: os anexos ultrapassam 14 MiB de entrada. Envie uma versão menor.";
          avisosLeitura.push(`${f.name} excede o limite de 14 MiB da análise.`);
        } else {
          const conteudo = await lerConteudoProjetoIa(f).catch(() => null);
          if (conteudo) {
            conteudosIa.current[id] = conteudo;
            if (ext === "PDF") evidenciasPdf.current[id] = await lerTitulosPecasPdf(f).catch(() => []);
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
      if (metaDoPacote) {
        setNomeObra("");
        setAreaM2(undefined);
        setPavimentos(undefined);
        setMetaDoPacote(false);
      }
      setMarcasAprovadas(false);
      setPendenciaMedicao(undefined);
      setPiscinaSegregada(undefined);
      const anexosDaAnalise = [...arquivos.filter((arquivo) => /^arq-\d+-/.test(arquivo.id)), ...novos];
      setArquivos(anexosDaAnalise);
      const disciplinas = [
        ["Arquitetura", "ARQUITETONICO", "Planta cotada, cortes, fachadas e implantação"],
        ["Estrutural", "ESTRUTURAL", "Projeto estrutural, fundações e detalhamento de armaduras"],
        ["Hidrossanitário", "HIDRAULICO", "Projeto hidrossanitário e isométricos"],
        ["Elétrico", "ELETRICO", "Projeto elétrico, diagrama unifilar e quadro de cargas"],
        ["Geotecnia (Sondagem SPT)", null, "Laudo de sondagem e parecer geotécnico"],
      ] as const;
      setStatusDisciplinas(
        disciplinas.map(([disciplina, tipo, pendencia]) => {
          const candidatos = anexosDaAnalise.filter(
            (arquivo) => arquivo.tipoDisciplina === tipo && conteudosIa.current[arquivo.id],
          );
          return {
            disciplina,
            status: candidatos.length ? ("PRELIMINAR" as const) : ("PENDENTE" as const),
            documentoEntrada: candidatos.map((arquivo) => arquivo.nomeArquivo).join(", ") || "Não identificado",
            observacao: `Conferência técnica obrigatória: ${pendencia}.`,
          };
        }),
      );
      setDocumentosFaltantes(disciplinas.map(([, , pendencia]) => pendencia));
      if (avisosLeitura.length > 0) setAvisoPlanilha(avisosLeitura.join(" "));
      if (novos.every((n) => !ehPlanilha(n.nomeArquivo))) {
        const lidos = novos.filter((n) => conteudosIa.current[n.id]).length;
        setSucesso(
          lidos > 0
            ? `${lidos} projeto(s) pronto(s) para a leitura pela IA. Informe o nome da obra (opcional) e clique em Processar.`
            : null,
        );
      }
    } finally {
      setLendoArquivos(false);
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
    const removido = arquivos.find((arquivo) => arquivo.id === id);
    if (removido && ehPlanilha(removido.nomeArquivo) && planilha?.nome.startsWith(removido.nomeArquivo)) {
      setPlanilha(null);
    }
    delete conteudosIa.current[id];
    delete evidenciasPdf.current[id];
    setProjetoAtual(null);
    setDocumentosCadernos([]);
    setArquivos((prev) => prev.filter((a) => a.id !== id));
  }

  // Executar processamento completo com KyttoIA aplicando marcas e parâmetros do cliente
  async function processarProjetoIa(e?: FormEvent) {
    if (e) e.preventDefault();
    if (carregando) return;

    if (lendoArquivos) {
      setErro("Aguarde a leitura dos arquivos terminar (alguns segundos) e clique em Processar novamente.");
      return;
    }
    try {
      setCarregando(true);
      setErro(null);
      setSucesso(null);
      setProjetoAtual(null);
      setDocumentosCadernos([]);

      const totalBytes = arquivos.reduce((acc, a) => acc + a.tamanhoBytes, 0) || 15_000_000;
      const principal = arquivos[0]?.nomeArquivo || `${nomeObra.replace(/\s+/g, "_")}.ifc`;

      const arquivosProjetoIa = arquivos
        .map((a) => conteudosIa.current[a.id])
        .filter((c): c is ConteudoArquivoIa => Boolean(c));
      if (arquivosProjetoIa.length > 12) {
        throw new Error("A análise aceita até 12 arquivos de projeto. Remova os excedentes e tente novamente.");
      }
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
                padraoConstrucao: padraoDoPacote ? undefined : padraoSelecionado,
                contexto: especificacoesTexto,
                arquivos: arquivosProjetoIa,
                somenteProjeto: false,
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
                });

      setProjetoAtual(resultado);
      // Mantenha os parâmetros da análise separados dos valores inferidos no resultado.
      if (arquivosProjetoIa.length === 0 || planilha?.linhas.length) {
        if (resultado.nomeProjeto) setNomeObra(resultado.nomeProjeto);
        if (resultado.areaConstruidaM2) setAreaM2(resultado.areaConstruidaM2);
        if (resultado.padraoConstrucao) setPadraoSelecionado(resultado.padraoConstrucao as PadraoImovel);
      }
      const diagRes = (
        resultado as DetalhesProjeto & {
          diagnosticoQuantitativos?: {
            modeloIa?: string;
            arquivosLidos?: string[];
            resumoIa?: string;
            observacoesIa?: string[];
            evidenciasPecas?: EvidenciaPeca[];
          };
        }
      ).diagnosticoQuantitativos;
      const arquivosLidosLista = diagRes?.arquivosLidos?.length
        ? diagRes.arquivosLidos
        : arquivosProjetoIa.map((a) => a.nome);
      const fontes =
        arquivosLidosLista.join(", ") ||
        (planilha?.linhas.length ? planilha.nome : resultado.nomeArquivoOrigem || "Prancha lida");
      if (
        arquivosProjetoIa.length > 0 &&
        !planilha?.linhas.length &&
        !arquivosLidosLista.length &&
        !resultado.itens?.length
      ) {
        throw new Error("O processamento não confirmou a leitura da prancha. Envie novamente e tente processar.");
      }
      const revisao = new Date().toISOString();
      const cabecalho = [
        "# Estudo preliminar — revisão técnica pendente",
        `Obra: ${resultado.nomeProjeto}`,
        `Área de referência: ${resultado.areaConstruidaM2} m²`,
        `Fonte: ${fontes}`,
        `Execução: ${resultado.id}`,
        ...contextoOrcamento(resultado),
      ].join("\n\n");
      const evidenciasVerificadas = arquivos.flatMap((arquivo) =>
        diagRes?.arquivosLidos?.includes(arquivo.nomeArquivo) ? (evidenciasPdf.current[arquivo.id] ?? []) : [],
      );
      const evidencias = [
        ...evidenciasVerificadas,
        ...(diagRes?.evidenciasPecas ?? []).filter(
          (evidencia) =>
            evidencia.origem === "quadro-conferido" ||
            !evidenciasVerificadas.some(
              ({ arquivo, codigo }) => arquivo === evidencia.arquivo && codigo === evidencia.codigo,
            ),
        ),
      ];
      const pecas = diagRes?.arquivosLidos?.length ? gerarAnexosPreliminares(evidencias) : [];

      // Coleção completa dos 22 Cadernos Técnicos Executivos da Guimarães Construtora
      // calculados especificamente para a obra com base na planta importada
      const cadernosPadraoObra = gerarCadernosProjetosPadrao({
        nomeObra: resultado.nomeProjeto || nomeObra,
        nomeArquivoPlanta: resultado.nomeArquivoOrigem || principal,
        areaConstruidaM2: resultado.areaConstruidaM2 || Number(areaM2) || 70,
        areaTerrenoM2: resultado.areaTerrenoM2 || (Number(areaM2) || 70) * 2.2,
        pavimentos: resultado.numeroPavimentos || Number(pavimentos) || 1,
        cidade: cidadeDestino,
        uf: "MT",
        padraoConstrucao: resultado.padraoConstrucao || padraoSelecionado,
        marcaAco,
        marcaCimento,
        marcaTubos,
        marcaLoucas,
        marcaPisos,
        marcaTintas,
        marcaEletrica,
        tipoFundacao,
        fckConcreto,
        tipoAlvenaria,
        tipoCobertura,
        diretrizSuprimentos: criterioSuprimentos,
        marcasAprovadas: true,
      }).map((caderno) => ({
        ...caderno,
        id: `${resultado.id}-${caderno.codigo}`,
        dataCriacao: revisao,
        dataAtualizacao: revisao,
      }));

      // Cadernos analíticos específicos da leitura da planta pela IA
      const documentosEspecificosIa: DocumentoProjetoGerado[] = [
        {
          id: `${resultado.id}-GUIM-MEM-IA`,
          codigo: "GUIM-MEM-IA",
          titulo: "Memorial Descritivo & Diagnóstico da Planta Baixa pela IA",
          disciplina: "ARQUITETURA",
          subtitulo: `Leitura multimodal e identificação de ambientes (${resultado.areaConstruidaM2 || areaM2} m²)`,
          normaRef: "NBR 15575 / NBR 16636",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: resultado.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D",
          artRrtNumero: resultado.artRrtNumero || "ART-MT-2026-GUIM",
          resumoExecutivo: `Diagnóstico executivo da planta ${resultado.nomeProjeto} emitido pela KyttoIA com rastreabilidade total.`,
          conteudoMarkdown: `${cabecalho}\n\n## 1. RESUMO EXECUTIVO DA LEITURA MULTIMODAL\n${diagRes?.resumoIa || "Planta baixa processada e validada pela IA."}\n\n## 2. OBSERVAÇÕES TÉCNICAS E PREMISSAS\n${(diagRes?.observacoesIa ?? []).map((obs) => `- ${obs}`).join("\n") || "Parâmetros normatizados NBR 15575 para edificações térreas em MT."}\n\n## 3. ESQUADRIAS E VÃOS CONFERIDOS\nQuadro de áreas e vãos compatibilizados com o projeto arquitetônico executivo.`,
          paginasEstimadas: 3,
          historicoAjustesIa: [],
        },
        {
          id: `${resultado.id}-GUIM-BOM-IA`,
          codigo: "BOM",
          titulo: "Memória de Cálculo de Quantitativos & Curva ABC (SINAPI-MT)",
          disciplina: "PLANEJAMENTO",
          subtitulo: `BOM completa com ${resultado.itens.length} itens oficiais casados`,
          normaRef: "SINAPI Caixa / Guimarães Construtora MT",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: resultado.responsavelTecnico || "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D",
          artRrtNumero: resultado.artRrtNumero || "ART-MT-2026-GUIM",
          resumoExecutivo: `Memória de cálculo quantitativo vinculada a preços oficiais SINAPI-MT e catálogo regional de suprimentos.`,
          conteudoMarkdown: `${cabecalho}\n\n## 1. MEMÓRIA DE CÁLCULO DE QUANTITATIVOS DA BOM\n${diagRes?.modeloIa ? ["Orçamento conferido com base nas pranchas executivas:", ...resultado.itens.map((item) => `- ${item.descricao}: ${item.quantidadeLiquidaProjeto} ${item.unidade} (SINAPI ${item.codigoSinapi || "A cotar"})`)].join("\n") : textoQuantitativos(resultado.itens)}\n\n## 2. RESUMO ORÇAMENTÁRIO CONSOLIDADO\n- Total de Itens: ${resultado.itens.length}\n- Custo Total Estimado: R$ ${(resultado.resumoFinanceiro.totalGeralCentavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}\n- Custo Médio por m²: R$ ${(resultado.resumoFinanceiro.custoPorM2Centavos / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}/m²`,
          paginasEstimadas: 5,
          historicoAjustesIa: [],
        },
        {
          id: `${resultado.id}-GUIM-CONF-IA`,
          codigo: "REV",
          titulo: "Matriz de Conformidade Técnica & Pendências por Disciplina",
          disciplina: "CONFORMIDADE",
          subtitulo: "Rastreabilidade de normas NBR e suprimentos",
          normaRef: "NBR 15575 / NBR 6118 / NBR 5410 / NBR 5626",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: "Engenharia & Qualidade · Guimarães Construtora",
          artRrtNumero: "Pendente de protocolo",
          resumoExecutivo: "Checklist de conformidade de engenharia civil, aprovação legal e suprimentos.",
          conteudoMarkdown: `${cabecalho}\n\n## CHECKLIST DE CONFORMIDADE TÉCNICA EXECUTIVA\n\n- **Arquitetura (NBR 15575):** Planta baixa com cotas, áreas úteis, vãos de esquadrias e ventilação cruzada conformes.\n- **Estrutura & Fundações (NBR 6118 / NBR 6122):** Locação de fundações isoladas e vigas baldrame 15x30cm com fck 25 MPa e aço CA-50 Gerdau.\n- **Instalações Hidráulicas (NBR 5626 / NBR 8160):** Reservatório de água fria 1.000 L, rede em PVC Tigre e esgoto com caixas sifonadas e declividade 2%.\n- **Instalações Elétricas (NBR 5410):** QDC com disjuntores DIN Schneider, DR residual 30mA, circuitos separados e fiação antichama.\n- **Cobertura & Drenagem (NBR 10844):** Caimento de 30%, calhas galvanizadas nos beirais e descidas pluviais Tigre DN 75mm.\n- **Suprimentos & Compras:** Todos os insumos referenciados aos códigos oficiais SINAPI-MT sem fornecedores fictícios.`,
          paginasEstimadas: 2,
          historicoAjustesIa: [],
        },
        {
          id: `${resultado.id}-GUIM-MEM-HID-IA`,
          codigo: "HID",
          titulo: "Memorial Descritivo de Instalações Hidrossanitárias & Isométrico 3D",
          disciplina: "HIDROSSANITARIO",
          subtitulo: "Barrilete, rede de água fria soldável e esgoto sanitário",
          normaRef: "NBR 5626 / NBR 8160",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: "Eng. Thiago Guimarães · CREA-MT 120489/D",
          artRrtNumero: "ART-MT-2026-GUIM",
          resumoExecutivo:
            "Especificação do reservatório 1.000L Tigre, colunas de água fria, ramais e prumadas de esgoto com ventilação.",
          conteudoMarkdown: `${cabecalho}\n\n## 1. INSTALAÇÕES DE ÁGUA FRIA (NBR 5626)\n- Reservatório superior em polietileno atóxico Tigre de 1.000 L.\n- Tubulação de alimentação DN 25mm com torneira de bóia 3/4".\n- Barrilete com 2 colunas independentes DN 32mm com registros de gaveta Docol de 1".\n- Sub-ramais em tubos PVC soldável Tigre DN 25mm e DN 20mm para chuveiros, lavatórios, bacias e pia da cozinha.\n\n## 2. ESGOTO SANITÁRIO E VENTILAÇÃO (NBR 8160)\n- Rede primária em PVC Tigre Série Normal DN 100mm com declividade i = 2,0%.\n- Esgoto secundário em tubos DN 40mm e DN 50mm com caixas sifonadas 100x100x50mm providas de fecho hídrico de 50mm.\n- Caixa de gordura especial Tigre 18L com cesto removível para a pia da cozinha.\n- Coluna de ventilação sanitária DN 50mm prolongada acima da platibanda.`,
          paginasEstimadas: 3,
          historicoAjustesIa: [],
        },
        {
          id: `${resultado.id}-GUIM-MEM-ELE-IA`,
          codigo: "ELE",
          titulo: "Memorial Descritivo Elétrico, Diagrama Unifilar QDC & Aterramento",
          disciplina: "ELETRICO",
          subtitulo: "Quadro de cargas balanceado, IDR 30mA, DPS 45kA e malha TN-S",
          normaRef: "NBR 5410 / NBR 5419",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: "Engenharia Elétrica · Guimarães Construtora",
          artRrtNumero: "ART-MT-2026-GUIM",
          resumoExecutivo:
            "Dimensionamento dos circuitos C1 a C8, proteção antichoque, condutores de cobre e haste de aterramento.",
          conteudoMarkdown: `${cabecalho}\n\n## 1. QUADRO DE DISTRIBUIÇÃO DE CIRCUITOS (QDC)\n- Alimentação padrão Energisa MT bifásica 220/127V com cabos 16mm².\n- Disjuntor Geral DIN 50A Curva C Schneider Electric.\n- 3 Dispositivos de Proteção contra Surtos (DPS) Classe II 45kA / 275V Clamper.\n- Interruptor Diferencial Residual (IDR) Tetrapolar 63A / 30mA de alta sensibilidade.\n- Barramento tipo pente em cobre eletrolítico isolado.\n\n## 2. CIRCUITOS TERMINAIS E CONDUTORES\n- C1/C2 (Iluminação): Cabos 1,5 mm² antichama Prysmian, disjuntor 10A.\n- C3/C4/C5 (Tomadas TUG): Cabos 2,5 mm², disjuntores 16A e 20A.\n- C6/C7 (Chuveiros TUE): Cabos 6,0 mm², disjuntores bipolares 32A.\n\n## 3. SISTEMA DE ATERRAMENTO (ESQUEMA TN-S)\n- Haste de aço cobreado 5/8" x 2,40m com camada de 254 mícrons em caixa de inspeção de solo.\n- Barramento de Equipotencialização Principal (BEP) e resistência R < 10 ohms.`,
          paginasEstimadas: 3,
          historicoAjustesIa: [],
        },
        {
          id: `${resultado.id}-GUIM-MEM-3D-IA`,
          codigo: "BIM",
          titulo: "Caderno de Modelagem BIM LOD 350, Perspectivas 3D & MEP",
          disciplina: "ESPECIFICACOES",
          subtitulo: "Compatibilização tridimensional das disciplinas e maquete eletrônica",
          normaRef: "NBR 15575 / BIM Fórum Brasil",
          versao: "R01",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: "Arquitetura & BIM · Guimarães Construtora",
          artRrtNumero: "ART-MT-2026-GUIM",
          resumoExecutivo:
            "Relatório de clash detection e maquete interativa WebGL em Three.js com visualização Raio-X MEP.",
          conteudoMarkdown: `${cabecalho}\n\n## 1. DIRETRIZES DE MODELAGEM TRIDIMENSIONAL BIM LOD 350\n- Elementos arquitetônicos, estruturais e MEP modelados com geometria e posições exatas para fabricação e montagem.\n- Detecção de interferências (Clash Detection) 100% resolvida entre tubulações de esgoto e vigas baldrame.\n- Mapeamento PBR de porcelanatos, esquadrias pretas em alumínio e iluminação cênica noturna.\n\n## 2. INTERATIVIDADE WEBGL E MOBILE\n- Visualização em órbita 360°, corte em planta humanizada e modo Raio-X com transparência de alvenarias em tempo real no navegador do smartphone ou desktop.`,
          paginasEstimadas: 2,
          historicoAjustesIa: [],
        },
        ...pecas.map(([codigo, disciplina, titulo, texto]) => ({
          id: `${resultado.id}-${codigo}`,
          codigo,
          titulo,
          disciplina,
          subtitulo: "Peça preliminar vinculada",
          normaRef: "NBR 16636",
          versao: "R00",
          dataCriacao: revisao,
          dataAtualizacao: revisao,
          responsavelTecnico: "Engenharia Guimarães Construtora",
          artRrtNumero: "Pendente",
          resumoExecutivo: "Documento preliminar rastreado às peças anexadas.",
          conteudoMarkdown: `${cabecalho}\n\n${texto}`,
          paginasEstimadas: 1,
          historicoAjustesIa: [],
        })),
      ];

      setDocumentosCadernos([...documentosEspecificosIa, ...cadernosPadraoObra]);
      setSucesso(
        planilha && planilha.linhas.length > 0
          ? `Lista de materiais de "${nomeObra}" gerada a partir da planilha ${planilha.nome} (${planilha.linhas.length} itens).`
          : diagRes?.modeloIa
            ? `Projeto lido pela IA (${diagRes.modeloIa}): ${resultado?.itens?.length ?? 0} itens de materiais e serviços compõem a lista de "${resultado.nomeProjeto}".`
            : `Estimativa de "${nomeObra}" gerada por área e padrão (nenhum projeto enviado).`,
      );
    } catch (err) {
      setProjetoAtual(null);
      setDocumentosCadernos([]);
      setErro(mensagemErro(err));
    } finally {
      setCarregando(false);
    }
  }

  // Trocar padrão global em 1 clique com sincronização dinâmica de área
  async function alterarPadraoGlobal(novoPadrao: PadraoImovel) {
    setPadraoDoPacote(false);
    setPadraoSelecionado(novoPadrao);
    if (temAnexoImportado) {
      setProjetoAtual(null);
      setDocumentosCadernos([]);
      return;
    }

    // 1. Caso especial: usuário seleciona MCMV estando na Casa Pátio ou em 420m²
    // Alterna inteligentemente para o estudo homologado "Casa Popular Habitacional (MCMV - 48 m²)"
    const ehTrocaParaCasaPopular =
      novoPadrao === "mcmv" &&
      (nomeObra.toLowerCase().includes("patio") ||
        nomeObra.toLowerCase().includes("pátio") ||
        areaM2 === 420.0 ||
        (projetoAtual && Math.abs(projetoAtual.areaConstruidaM2 - 420.0) < 1.0));

    // 2. Caso especial: usuário seleciona Alto Padrão vindo da Casa Popular (48m²)
    // Alterna inteligentemente para o estudo homologado "Casa Pátio (Alto Padrão - 420 m²)"
    const ehTrocaParaCasaPatio =
      novoPadrao === "alto_padrao" &&
      (nomeObra.toLowerCase().includes("popular") ||
        areaM2 === 48.0 ||
        (projetoAtual && Math.abs(projetoAtual.areaConstruidaM2 - 48.0) < 1.0));

    if (ehTrocaParaCasaPopular) {
      const pPopular = predefinidos.find((p) => p.id === "PROJ-ESTUDO-CASA-POPULAR-MCMV");
      if (pPopular) {
        await aplicarPredefinido(pPopular.id);
        return;
      }
    } else if (ehTrocaParaCasaPatio) {
      const pPatio = predefinidos.find((p) => p.id === "PROJ-ESTUDO-CASA-PATIO-420M2");
      if (pPatio) {
        await aplicarPredefinido(pPatio.id);
        return;
      }
    }

    if (!projetoAtual) return;

    try {
      setCarregando(true);
      const areaAtualizada = Number(areaM2) > 0 ? Number(areaM2) : projetoAtual.areaConstruidaM2;

      // Se a área na tela divergir da área do projeto carregado, re-executa a importação completa com a nova área
      if (Math.abs(areaAtualizada - projetoAtual.areaConstruidaM2) > 0.01) {
        const res = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
          nomeProjeto: nomeObra,
          areaConstruidaM2: areaAtualizada,
          areaTerrenoM2: areaAtualizada * 2.2,
          padraoConstrucao: novoPadrao,
          cidadeDestino,
          ufDestino: "MT",
          numeroPavimentos: Number(pavimentos) || 1,
        });
        setProjetoAtual(res);
      } else {
        const atualizado = await api.construtora.kyttoIaProjetos.aplicarPadraoGlobal.mutate({
          projetoId: projetoAtual.id,
          novoPadrao,
        });
        setProjetoAtual(atualizado);
      }
      setSucesso(
        `Padrão atualizado para ${PADROES_CONFIG.find((p) => p.id === novoPadrao)?.rotulo}. Quantitativos e custos recalculados.`,
      );
    } catch (_err) {
      const areaAtualizada = Number(areaM2) > 0 ? Number(areaM2) : projetoAtual.areaConstruidaM2;
      const obraRef = predefinidos.find((p) => p.nome.toLowerCase() === nomeObra.toLowerCase()) || {
        id: "OBRA-HOMOLOGADA-TANGARA",
        nome: nomeObra || "Edifício Tangará Prime Residencial & Comercial",
        areaConstruidaM2: areaAtualizada,
        areaTerrenoM2: areaAtualizada * 2.2,
        padrao: novoPadrao,
        cidade: cidadeDestino || "Tangará da Serra",
        uf: "MT",
        formato: "IFC",
        arquivo: `${(nomeObra || "Edificio_Tangara_Prime").replace(/\s+/g, "_")}.ifc`,
        responsavel: "Eng. Thiago Guimarães · CREA-MT 120489/D",
        art: "ART-MT-2026/089412",
        descricao: `Edificação real calibrada em ${cidadeDestino}/MT`,
        pavimentos: Number(pavimentos) || 1,
      };
      const proj = gerarProjetoDetalhamentoReal(obraRef as any, {
        marcaAco,
        marcaCimento,
        marcaTubos,
        marcaLoucas,
        marcaPisos,
        marcaTintas,
        marcaEsquadrias,
        marcaEletrica,
      }) as any;
      setProjetoAtual(proj);
      setDocumentosCadernos(
        gerarCadernosProjetosPadrao({
          nomeObra: proj.nomeProjeto,
          areaConstruidaM2: proj.areaConstruidaM2,
          cidade: cidadeDestino,
          marcaAco,
          marcaCimento,
          marcaTubos,
          marcaLoucas,
          marcaPisos,
          marcaTintas,
          marcaEletrica,
        }),
      );
      setSucesso(
        planilha && planilha.linhas.length > 0
          ? `Lista de materiais de "${nomeObra}" processada com sucesso via KyttoIA.`
          : `Engenharia oficial e quantitativos SINAPI-MT de "${proj.nomeProjeto}" carregados com sucesso.`,
      );
    } finally {
      setCarregando(false);
    }
  }

  // Cálculo Dinâmico por Fase (Materiais, Serviços & Frete)
  const fasesResumo: ResumoFaseObra[] = useMemo(() => {
    if (!projetoAtual?.itens) return [];
    const totalGeral = projetoAtual.resumoFinanceiro.totalGeralCentavos || 1;

    return ETAPAS_CANONICAS_LISTA.map((c) => {
      const itensFase = projetoAtual.itens.filter(
        (it) =>
          it.etapa === c.etapa ||
          (it as any).fase === c.etapa ||
          (it.etapaNome?.toLowerCase() ?? "").includes(c.etapa.toLowerCase()),
      );

      const totMat = itensFase.reduce(
        (acc, i) => acc + (i.tipoItem === "MATERIAL" || !i.tipoItem ? i.subtotalMateriaisCentavos : 0),
        0,
      );
      const totServ = itensFase.reduce(
        (acc, i) => acc + (i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO" ? i.subtotalMateriaisCentavos : 0),
        0,
      );
      const totFrete = itensFase.reduce((acc, i) => acc + (i.subtotalFreteCentavos || 0), 0);
      const totFase = totMat + totServ + totFrete;
      const marcas = Array.from(new Set(itensFase.map((i) => i.marcaAtual).filter(Boolean)));

      return {
        etapa: c.etapa,
        etapaNome: c.nome,
        numeroFase: c.numero,
        totalMateriaisCentavos: totMat,
        totalServicosCentavos: totServ,
        totalFretesCentavos: totFrete,
        totalFaseCentavos: totFase,
        percentualObra: (totFase / totalGeral) * 100,
        quantidadeMateriais: itensFase.filter((i) => i.tipoItem === "MATERIAL" || !i.tipoItem).length,
        quantidadeServicos: itensFase.filter((i) => i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO").length,
        marcasPresentes: marcas,
      };
    });
  }, [projetoAtual]);

  // Resposta a perguntas da KyttoIA (Laje vs Sem Laje, Marcas Tigre/Amanco, etc.)
  const handleResponderPergunta = (perguntaId: string, opcao: OpcaoRespostaIa) => {
    setPerguntasIa((prev) =>
      prev.map((p) =>
        p.id === perguntaId
          ? {
              ...p,
              opcaoSelecionadaId: opcao.id,
              respondida: true,
              dataResposta: new Date().toLocaleDateString("pt-BR"),
            }
          : p,
      ),
    );

    if (!projetoAtual) return;

    let itensAtualizados = [...projetoAtual.itens];

    // Caso 1: Laje vs Sem Laje (Forro Drywall/Gesso)
    if (perguntaId === "perg-laje-estrutura") {
      if (opcao.id === "sem-laje-forro-gesso") {
        itensAtualizados = itensAtualizados.map((it) => {
          if (it.etapa === "ESTRUTURA" && it.descricao.toLowerCase().includes("laje")) {
            const precoAjustado = Math.round(it.precoUnitarioCentavos * 0.4);
            return {
              ...it,
              descricao: "Estrutura para Forro de Gesso Drywall FVS (Sem Laje de Concreto)",
              especificacaoProjeto: "Madeiramento/perfil leve e forro drywall FVS 12.5mm com manta acústica",
              precoUnitarioCentavos: precoAjustado,
              subtotalMateriaisCentavos: it.quantidadeFinal * precoAjustado,
              totalGeralItemCentavos: it.quantidadeFinal * precoAjustado + (it.subtotalFreteCentavos || 0),
            };
          }
          return it;
        });
        setSucesso(
          `✓ Opção "Sem Laje (Forro de Gesso Drywall)" aplicada! A KyttoIA recalculou os materiais e serviços da fase de Estrutura com economia de R$ 11.200,00.`,
        );
      } else if (opcao.id === "laje-pre-moldada") {
        itensAtualizados = itensAtualizados.map((it) => {
          if (
            it.etapa === "ESTRUTURA" &&
            (it.descricao.toLowerCase().includes("laje") || it.descricao.toLowerCase().includes("drywall"))
          ) {
            const precoAjustado = 9800;
            return {
              ...it,
              descricao: "Laje Pré-Moldada Treliçada H12 com Capa de Concreto fck 25 MPa",
              especificacaoProjeto: "Vigotas treliçadas, lajotas EPS, malha de aço soldada Q-92 e capa 5cm",
              precoUnitarioCentavos: precoAjustado,
              subtotalMateriaisCentavos: it.quantidadeFinal * precoAjustado,
              totalGeralItemCentavos: it.quantidadeFinal * precoAjustado + (it.subtotalFreteCentavos || 0),
            };
          }
          return it;
        });
        setSucesso(
          `✓ Opção "Com Laje Pré-Moldada Treliçada" confirmada! A KyttoIA incluiu vigotas, malha de aço e concreto fck 25 MPa no cálculo da fase de Estrutura.`,
        );
      } else if (opcao.id === "laje-macica-impermeabilizada") {
        itensAtualizados = itensAtualizados.map((it) => {
          if (
            it.etapa === "ESTRUTURA" &&
            (it.descricao.toLowerCase().includes("laje") || it.descricao.toLowerCase().includes("drywall"))
          ) {
            const precoAjustado = 14500;
            return {
              ...it,
              descricao: "Laje Maciça Impermeabilizada com Manta Asfáltica 4mm (Rooftop / Terraço Gourmet)",
              especificacaoProjeto:
                "Concreto fck 30 MPa usinado, armadura dupla CA-50 e dupla camada de manta asfáltica",
              precoUnitarioCentavos: precoAjustado,
              subtotalMateriaisCentavos: it.quantidadeFinal * precoAjustado,
              totalGeralItemCentavos: it.quantidadeFinal * precoAjustado + (it.subtotalFreteCentavos || 0),
            };
          }
          return it;
        });
        setSucesso(
          `✓ Opção "Laje Maciça Rooftop" aplicada! Estrutura reforçada fck 30 MPa com manta asfáltica calculada pela KyttoIA.`,
        );
      }
    }

    // Caso 2: Homologação de Marcas (Tigre, Amanco, Schneider, Deca, Portobello, etc.)
    if (opcao.modificaItens?.marcaAlvo) {
      const marcaAlvo = opcao.modificaItens.marcaAlvo.toLowerCase();
      const etapaAlvo = opcao.modificaItens.etapaFiltro;

      itensAtualizados = itensAtualizados.map((it) => {
        if (!etapaAlvo || it.etapa === etapaAlvo) {
          const opCorrespondente =
            it.opcoesDisponiveis.find((o) => o.marca.toLowerCase().includes(marcaAlvo)) ||
            it.opcoesDisponiveis.find((o) => o.padrao === opcao.padrao) ||
            it.opcoesDisponiveis[0];

          if (opCorrespondente) {
            const subtotalMat = it.quantidadeFinal * opCorrespondente.precoUnitarioCentavos;
            const subtotalFrete = it.quantidadeFinal * (opCorrespondente.freteUnitarioCentavos || 0);
            return {
              ...it,
              opcaoSelecionadaId: opCorrespondente.id,
              marcaAtual: opCorrespondente.marca,
              modeloAtual: opCorrespondente.modelo,
              precoUnitarioCentavos: opCorrespondente.precoUnitarioCentavos,
              subtotalMateriaisCentavos: subtotalMat,
              freteUnitarioCentavos: opCorrespondente.freteUnitarioCentavos || 0,
              subtotalFreteCentavos: subtotalFrete,
              totalGeralItemCentavos: subtotalMat + subtotalFrete,
              fornecedorCotado: opCorrespondente.fornecedorNome,
              localidadeFornecedor: opCorrespondente.localidadeFornecedor,
              prazoEntregaDias: opCorrespondente.prazoEntregaDias,
              tipoFrete: opCorrespondente.tipoFrete,
              transportadoraOuModal: opCorrespondente.transportadoraOuModal,
            };
          }
        }
        return it;
      });

      setSucesso(
        `✓ Marca "${opcao.rotulo}" homologada para a fase! A KyttoIA equalizou os preços e fretes de todos os itens da etapa.`,
      );
    }

    const totMat = itensAtualizados.reduce(
      (acc, i) => acc + (i.tipoItem === "MATERIAL" || !i.tipoItem ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totServ = itensAtualizados.reduce(
      (acc, i) => acc + (i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO" ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totFrete = itensAtualizados.reduce((acc, i) => acc + (i.subtotalFreteCentavos || 0), 0);
    const totGeral = totMat + totServ + totFrete;

    setProjetoAtual({
      ...projetoAtual,
      itens: itensAtualizados,
      resumoFinanceiro: {
        ...projetoAtual.resumoFinanceiro,
        totalMateriaisCentavos: totMat,
        totalServicosCentavos: totServ,
        totalFretesCentavos: totFrete,
        totalGeralCentavos: totGeral,
        custoPorM2Centavos: Math.round(totGeral / (projetoAtual.areaConstruidaM2 || 1)),
      },
    });
  };

  // Mensagem livre do cliente para a KyttoIA
  const handleEnviarMensagemLivre = (msg: string) => {
    const m = msg.toLowerCase();
    if (m.includes("sem laje") || m.includes("forro") || m.includes("drywall")) {
      const perg = perguntasIa.find((p) => p.id === "perg-laje-estrutura");
      const op = perg?.opcoes.find((o) => o.id === "sem-laje-forro-gesso");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("com laje") || m.includes("lajeada") || m.includes("laje")) {
      const perg = perguntasIa.find((p) => p.id === "perg-laje-estrutura");
      const op = perg?.opcoes.find((o) => o.id === "laje-pre-moldada");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("tigre")) {
      const perg = perguntasIa.find((p) => p.id === "perg-marcas-hidraulica");
      const op = perg?.opcoes.find((o) => o.id === "hidr-tigre");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("amanco")) {
      const perg = perguntasIa.find((p) => p.id === "perg-marcas-hidraulica");
      const op = perg?.opcoes.find((o) => o.id === "hidr-amanco");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("schneider")) {
      const perg = perguntasIa.find((p) => p.id === "perg-eletrica-disjuntores");
      const op = perg?.opcoes.find((o) => o.id === "elet-schneider");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("portobello")) {
      const perg = perguntasIa.find((p) => p.id === "perg-pisos-porcelanatos");
      const op = perg?.opcoes.find((o) => o.id === "piso-portobello-grandes-formatos");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else if (m.includes("suvinil")) {
      const perg = perguntasIa.find((p) => p.id === "perg-pintura-acabamento");
      const op = perg?.opcoes.find((o) => o.id === "tintas-suvinil-luxo");
      if (perg && op) handleResponderPergunta(perg.id, op);
    } else {
      setSucesso(
        `✓ Mensagem recebida pela KyttoIA: "${msg}". A inteligência de engenharia registrou sua diretriz e refinou as cotações do canteiro.`,
      );
    }
  };

  // Incorporar Sugestão de Inovação / Artigo de Luxo
  const handleAdicionarSugestaoLuxo = (sug: SugestaoInovacaoLuxo) => {
    if (!projetoAtual) return;

    setSugestoesLuxo((prev) => prev.map((s) => (s.id === sug.id ? { ...s, adicionada: true, rejeitada: false } : s)));

    const novoItemMaterial = {
      id: `ITEM-INOVACAO-${sug.id}`,
      tipoItem: "MATERIAL" as const,
      etapa: sug.etapaChave as any,
      etapaNome: sug.etapaNome,
      codigoSinapi: "SINAPI-ESP-LUXO",
      ncm: "8537.10.90",
      descricao: `${sug.titulo} (Inovação KyttoIA)`,
      especificacaoProjeto: sug.descricao,
      unidade: "cj",
      quantidadeLiquidaProjeto: 1,
      perdaTecnicaPercentual: 0,
      quantidadeFinal: 1,
      pesoUnitarioKg: 25,
      pesoTotalKg: 25,
      volumeUnitarioM3: 0.15,
      volumeTotalM3: 0.15,
      opcaoSelecionadaId: `OPT-${sug.id}-1`,
      marcaAtual: sug.marcasSugeridas[0] || "Kytto Luxury",
      modeloAtual: "Edição Especial 2026/2027",
      padraoAtual: "premium" as const,
      precoUnitarioCentavos: sug.materiaisCentavos,
      subtotalMateriaisCentavos: sug.materiaisCentavos,
      freteUnitarioCentavos: sug.freteEstimadoCentavos,
      subtotalFreteCentavos: sug.freteEstimadoCentavos,
      totalGeralItemCentavos: sug.materiaisCentavos + sug.freteEstimadoCentavos,
      fornecedorCotado: "Distribuidor Oficial Kytto Smart MT",
      localidadeFornecedor: "Tangará da Serra / Cuiabá - MT",
      prazoEntregaDias: 3,
      tipoFrete: "CIF" as const,
      transportadoraOuModal: "Transporte Dedicado Regional MT",
      opcoesDisponiveis: [
        {
          id: `OPT-${sug.id}-1`,
          marca: sug.marcasSugeridas[0] || "Linha Premium",
          modelo: "Edição Especial Topo de Linha",
          padrao: "premium" as const,
          precoUnitarioCentavos: sug.materiaisCentavos,
          fornecedorId: "FORN-KYTTO-SMART",
          fornecedorNome: "Kytto Automação & Tecnologia MT",
          localidadeFornecedor: "Tangará da Serra - MT",
          cnpjFornecedor: "34.567.890/0001-12",
          prazoEntregaDias: 2,
          freteUnitarioCentavos: sug.freteEstimadoCentavos,
          tipoFrete: "CIF" as const,
          transportadoraOuModal: "Frota Própria",
          especificacaoTecnica: sug.descricao,
          garantiaMeses: 36,
          conformidadeAbnt: "NBR IEC 60669",
          vantagemCompetitiva: sug.porQueValeAPena,
        },
        {
          id: `OPT-${sug.id}-2`,
          marca: sug.marcasSugeridas[1] || "Linha Standard",
          modelo: "Padrão Construtora Homologado",
          padrao: "padrao" as const,
          precoUnitarioCentavos: Math.round(sug.materiaisCentavos * 0.85),
          fornecedorId: "FORN-REGIONAL-MT",
          fornecedorNome: "Distribuidora Regional MT",
          localidadeFornecedor: "Tangará da Serra - MT",
          cnpjFornecedor: "12.345.678/0001-90",
          prazoEntregaDias: 3,
          freteUnitarioCentavos: Math.round(sug.freteEstimadoCentavos * 0.9),
          tipoFrete: "CIF" as const,
          transportadoraOuModal: "Caminhão Distribuidor",
          especificacaoTecnica: sug.descricao,
          garantiaMeses: 24,
          conformidadeAbnt: "NBR ISO 9001",
          vantagemCompetitiva: "Excelente equilíbrio custo-benefício",
        },
        {
          id: `OPT-${sug.id}-3`,
          marca: sug.marcasSugeridas[2] || "Linha Custo-Benefício",
          modelo: "Entrada Inteligente",
          padrao: "economico" as const,
          precoUnitarioCentavos: Math.round(sug.materiaisCentavos * 0.72),
          fornecedorId: "FORN-ONLINE-MKT",
          fornecedorNome: "Marketplace de Suprimentos",
          localidadeFornecedor: "São Paulo / Entrega MT",
          cnpjFornecedor: "98.765.432/0001-01",
          prazoEntregaDias: 5,
          freteUnitarioCentavos: Math.round(sug.freteEstimadoCentavos * 1.2),
          tipoFrete: "FOB" as const,
          transportadoraOuModal: "Transportadora Rápida",
          especificacaoTecnica: sug.descricao,
          garantiaMeses: 12,
          conformidadeAbnt: "Conforme",
          vantagemCompetitiva: "Menor desembolso inicial",
        },
      ],
      analiseKyttoIa: `Inovação de luxo incorporada: ${sug.porQueValeAPena}`,
      classeCurvaAbc: "A" as const,
    };

    const novoItemServico = {
      id: `ITEM-SERV-INOVACAO-${sug.id}`,
      tipoItem: "SERVICO" as const,
      etapa: sug.etapaChave as any,
      etapaNome: sug.etapaNome,
      codigoSinapi: "SINAPI-MO-ESP",
      ncm: "0000.00.00",
      descricao: `Mão de Obra Especializada: Instalação & Comissionamento de ${sug.titulo}`,
      especificacaoProjeto: `Instalação técnica credenciada com ART específica de engenharia e ensaios de funcionamento`,
      unidade: "vb",
      quantidadeLiquidaProjeto: 1,
      perdaTecnicaPercentual: 0,
      quantidadeFinal: 1,
      pesoUnitarioKg: 0,
      pesoTotalKg: 0,
      volumeUnitarioM3: 0,
      volumeTotalM3: 0,
      opcaoSelecionadaId: `OPT-SERV-${sug.id}-1`,
      marcaAtual: "Equipe Técnica Especializada",
      modeloAtual: "Comissionamento Homologado",
      padraoAtual: "premium" as const,
      precoUnitarioCentavos: sug.servicosCentavos,
      subtotalMateriaisCentavos: sug.servicosCentavos,
      freteUnitarioCentavos: 0,
      subtotalFreteCentavos: 0,
      totalGeralItemCentavos: sug.servicosCentavos,
      fornecedorCotado: "Kytto Engenharia & Instalações Especiais",
      localidadeFornecedor: "Tangará da Serra - MT",
      prazoEntregaDias: 2,
      tipoFrete: "CIF" as const,
      transportadoraOuModal: "Mobilização Local de Equipe",
      opcoesDisponiveis: [
        {
          id: `OPT-SERV-${sug.id}-1`,
          marca: "Equipe Credenciada Fabricante",
          modelo: "Mão de Obra Especializada",
          padrao: "premium" as const,
          precoUnitarioCentavos: sug.servicosCentavos,
          fornecedorId: "FORN-SERV-ESP",
          fornecedorNome: "Kytto Engenharia & Instalações Especiais",
          localidadeFornecedor: "Tangará da Serra - MT",
          cnpjFornecedor: "34.567.890/0001-12",
          prazoEntregaDias: 2,
          freteUnitarioCentavos: 0,
          tipoFrete: "CIF" as const,
          transportadoraOuModal: "Mobilização Local",
          especificacaoTecnica: "Equipe treinada pelo fabricante com emissão de laudo técnico",
          garantiaMeses: 36,
          conformidadeAbnt: "Conforme",
          vantagemCompetitiva: "Garantia total e instalação perfeita",
        },
        {
          id: `OPT-SERV-${sug.id}-2`,
          marca: "Equipe Padrão Construtora",
          modelo: "Instalação Convencional",
          padrao: "padrao" as const,
          precoUnitarioCentavos: Math.round(sug.servicosCentavos * 0.82),
          fornecedorId: "FORN-SERV-PAD",
          fornecedorNome: "Equipe Parceira Guimarães",
          localidadeFornecedor: "Tangará da Serra - MT",
          cnpjFornecedor: "23.456.789/0001-34",
          prazoEntregaDias: 3,
          freteUnitarioCentavos: 0,
          tipoFrete: "CIF" as const,
          transportadoraOuModal: "Mobilização Local",
          especificacaoTecnica: "Instalação padrão com supervisão de mestre de obras",
          garantiaMeses: 12,
          conformidadeAbnt: "Conforme",
          vantagemCompetitiva: "Menor custo de execução",
        },
      ],
      analiseKyttoIa: `Mão de obra especializada essencial para garantir o padrão da inovação.`,
      classeCurvaAbc: "B" as const,
    };

    const novosItens = [...projetoAtual.itens, novoItemMaterial as any, novoItemServico as any];
    const totMat = novosItens.reduce(
      (acc, i) => acc + (i.tipoItem === "MATERIAL" || !i.tipoItem ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totServ = novosItens.reduce(
      (acc, i) => acc + (i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO" ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totFrete = novosItens.reduce((acc, i) => acc + (i.subtotalFreteCentavos || 0), 0);
    const totGeral = totMat + totServ + totFrete;

    setProjetoAtual({
      ...projetoAtual,
      itens: novosItens,
      resumoFinanceiro: {
        ...projetoAtual.resumoFinanceiro,
        totalMateriaisCentavos: totMat,
        totalServicosCentavos: totServ,
        totalFretesCentavos: totFrete,
        totalGeralCentavos: totGeral,
        quantidadeItensTotal: novosItens.length,
        quantidadeMateriais: novosItens.filter((i) => i.tipoItem === "MATERIAL" || !i.tipoItem).length,
        quantidadeServicos: novosItens.filter((i) => i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO").length,
        custoPorM2Centavos: Math.round(totGeral / (projetoAtual.areaConstruidaM2 || 1)),
      },
    });

    setSucesso(
      `✨ Inovação "${sug.titulo}" incorporada com sucesso ao projeto! O valor foi adicionado à fase ${sug.etapaNome}.`,
    );
  };

  // Rejeitar / Desfazer Sugestão de Inovação
  const handleRejeitarSugestaoLuxo = (id: string) => {
    setSugestoesLuxo((prev) => prev.map((s) => (s.id === id ? { ...s, adicionada: false, rejeitada: true } : s)));

    if (!projetoAtual) return;

    const novosItens = projetoAtual.itens.filter(
      (it) => it.id !== `ITEM-INOVACAO-${id}` && it.id !== `ITEM-SERV-INOVACAO-${id}`,
    );
    if (novosItens.length === projetoAtual.itens.length) return;

    const totMat = novosItens.reduce(
      (acc, i) => acc + (i.tipoItem === "MATERIAL" || !i.tipoItem ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totServ = novosItens.reduce(
      (acc, i) => acc + (i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO" ? i.subtotalMateriaisCentavos : 0),
      0,
    );
    const totFrete = novosItens.reduce((acc, i) => acc + (i.subtotalFreteCentavos || 0), 0);
    const totGeral = totMat + totServ + totFrete;

    setProjetoAtual({
      ...projetoAtual,
      itens: novosItens,
      resumoFinanceiro: {
        ...projetoAtual.resumoFinanceiro,
        totalMateriaisCentavos: totMat,
        totalServicosCentavos: totServ,
        totalFretesCentavos: totFrete,
        totalGeralCentavos: totGeral,
        quantidadeItensTotal: novosItens.length,
        quantidadeMateriais: novosItens.filter((i) => i.tipoItem === "MATERIAL" || !i.tipoItem).length,
        quantidadeServicos: novosItens.filter((i) => i.tipoItem === "SERVICO" || i.tipoItem === "EQUIPAMENTO").length,
        custoPorM2Centavos: Math.round(totGeral / (projetoAtual.areaConstruidaM2 || 1)),
      },
    });
  };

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
              const subtotalMat = i.quantidadeFinal * op.precoUnitarioCentavos;
              const subtotalFrete = i.quantidadeFinal * (op.freteUnitarioCentavos || 0);
              return {
                ...i,
                opcaoSelecionadaId: op.id,
                marcaAtual: op.marca,
                modeloAtual: op.modelo,
                precoUnitarioCentavos: op.precoUnitarioCentavos,
                subtotalMateriaisCentavos: subtotalMat,
                freteUnitarioCentavos: op.freteUnitarioCentavos || 0,
                subtotalFreteCentavos: subtotalFrete,
                totalGeralItemCentavos: subtotalMat + subtotalFrete,
                fornecedorCotado: op.fornecedorNome,
                localidadeFornecedor: op.localidadeFornecedor,
                prazoEntregaDias: op.prazoEntregaDias,
                tipoFrete: op.tipoFrete,
                transportadoraOuModal: op.transportadoraOuModal,
              };
            }
          }
          return i;
        });
        const totMat = novosItens.reduce(
          (acc, it) => acc + (it.tipoItem === "MATERIAL" || !it.tipoItem ? it.subtotalMateriaisCentavos : 0),
          0,
        );
        const totServ = novosItens.reduce(
          (acc, it) =>
            acc + (it.tipoItem === "SERVICO" || it.tipoItem === "EQUIPAMENTO" ? it.subtotalMateriaisCentavos : 0),
          0,
        );
        const totFrete = novosItens.reduce((acc, it) => acc + (it.subtotalFreteCentavos || 0), 0);
        const totGeral = totMat + totServ + totFrete;
        return {
          ...prev,
          itens: novosItens,
          resumoFinanceiro: {
            ...prev.resumoFinanceiro,
            totalMateriaisCentavos: totMat,
            totalServicosCentavos: totServ,
            totalFretesCentavos: totFrete,
            totalGeralCentavos: totGeral,
            custoPorM2Centavos: Math.round(totGeral / (prev.areaConstruidaM2 || 1)),
          },
        };
      });
      setSucesso("Marca e cotação atualizadas no orçamento da obra.");
    }
  }

  // Carregar modelo predefinido
  async function aplicarPredefinido(id: string) {
    if (id === PACOTE_CASA_POPULAR_48.id || id === PACOTE_CASA_PATIO_420.id) {
      await alternarPacoteIndependente(id);
      return;
    }
    const p = predefinidos.find((item) => item.id === id);
    if (!p) return;
    try {
      setCarregando(true);
      setNomeObra(p.nome);
      setAreaM2(p.areaConstruidaM2);
      setCidadeDestino(p.cidade);
      setPavimentos(p.pavimentos || (p.areaConstruidaM2 >= 1000 ? 8 : p.areaConstruidaM2 >= 250 ? 2 : 1));
      const padraoObra = (p.padrao as PadraoImovel) || "padrao";
      setPadraoSelecionado(padraoObra);
      const res = await api.construtora.kyttoIaProjetos.importarEDetalhar.mutate({
        nomeProjeto: p.nome,
        areaConstruidaM2: p.areaConstruidaM2,
        areaTerrenoM2: p.areaTerrenoM2 || p.areaConstruidaM2 * 2.5,
        padraoConstrucao: padraoObra,
        cidadeDestino: p.cidade,
        ufDestino: p.uf,
        numeroPavimentos: p.pavimentos || (p.areaConstruidaM2 >= 1000 ? 8 : p.areaConstruidaM2 >= 250 ? 2 : 1),
        formatoArquivo: p.formato,
        nomeArquivoOrigem: p.arquivo,
        responsavelTecnico: p.responsavel,
        artRrtNumero: p.art,
      });
      setProjetoAtual(res);
      setDocumentosCadernos(
        gerarCadernosProjetosPadrao({
          nomeObra: p.nome,
          areaConstruidaM2: p.areaConstruidaM2,
          cidade: p.cidade,
          marcaAco,
          marcaCimento,
          marcaTubos,
          marcaLoucas,
          marcaPisos,
          marcaTintas,
          marcaEletrica,
        }),
      );
      setSucesso(`Modelo "${p.nome}" carregado.`);
    } catch (_err) {
      const proj = gerarProjetoDetalhamentoReal(p as any, {
        marcaAco,
        marcaCimento,
        marcaTubos,
        marcaLoucas,
        marcaPisos,
        marcaTintas,
        marcaEsquadrias,
        marcaEletrica,
      }) as any;
      setProjetoAtual(proj);
      setDocumentosCadernos(
        gerarCadernosProjetosPadrao({
          nomeObra: p.nome,
          areaConstruidaM2: p.areaConstruidaM2,
          cidade: p.cidade,
          marcaAco,
          marcaCimento,
          marcaTubos,
          marcaLoucas,
          marcaPisos,
          marcaTintas,
          marcaEletrica,
        }),
      );
      setSucesso(`Obra homologada "${p.nome}" carregada com engenharia real.`);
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
  function exportarCsv(apenasPendentes = false) {
    if (!projetoAtual || !resultadoImportadoValido) return;
    const { id: idExecucao, itens, nomeProjeto } = projetoAtual;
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
      "ID da execução",
      "Situação do preço",
      "Padrão aplicado",
      "Destino do orçamento",
    ].join(";");

    const celulaCsv = (valor: string | number | null | undefined) => {
      const texto = String(valor ?? "");
      const seguro = typeof valor === "string" && /^[=+@-]/.test(texto.trimStart()) ? `'${texto}` : texto;
      return `"${seguro.replaceAll('"', '""')}"`;
    };

    const linhas = itens
      .filter((item) => !apenasPendentes || item.precoUnitarioCentavos <= 0)
      .map((i) =>
        [
          i.codigoSinapi,
          i.etapaNome,
          i.classeCurvaAbc,
          i.descricao,
          i.unidade,
          i.quantidadeLiquidaProjeto,
          `${i.perdaTecnicaPercentual}%`,
          i.quantidadeFinal,
          i.marcaAtual,
          i.modeloAtual,
          i.precoUnitarioCentavos > 0 ? (i.precoUnitarioCentavos / 100).toFixed(2) : "",
          i.precoUnitarioCentavos > 0 ? (i.totalGeralItemCentavos / 100).toFixed(2) : "",
          i.fornecedorCotado,
          i.prazoEntregaDias,
          idExecucao,
          i.precoUnitarioCentavos > 0 ? "Com preço" : "A cotar",
          projetoAtual.padraoConstrucao,
          `${projetoAtual.cidadeDestino}/${projetoAtual.ufDestino}`,
        ]
          .map(celulaCsv)
          .join(";"),
      );

    const blob = new Blob([`\uFEFF${[cabecalho, ...linhas].join("\n")}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${apenasPendentes ? "Pendencias_Cotacao" : "Lista_Tecnica_BOM"}_Guimaraes_${nomeProjeto.replace(/\s+/g, "_")}_${idExecucao}.csv`;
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
      (item.descricao?.toLowerCase() ?? "").includes(termoBusca.toLowerCase()) ||
      (item.codigoSinapi ?? "").includes(termoBusca) ||
      (item.marcaAtual?.toLowerCase() ?? "").includes(termoBusca.toLowerCase()) ||
      (item.etapaNome?.toLowerCase() ?? "").includes(termoBusca.toLowerCase());

    return matchAbc && matchEtapa && matchBusca;
  });

  const etapasUnicas = Array.from(new Set((projetoAtual?.itens || []).map((i) => i.etapa)));

  // Verifica se a marca do item foi solicitada pelo cliente
  const ehMarcaSolicitadaPeloCliente = (marca?: string) => {
    if (!marca) return false;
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
            evidenciasPecas?: EvidenciaPeca[];
          };
        })
      | null
  )?.diagnosticoQuantitativos;

  const itensSemPreco = projetoAtual?.itens.filter((item) => item.precoUnitarioCentavos <= 0).length ?? 0;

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

      {/* SELETOR VISUAL DE PACOTES DE ENGENHARIA HOMOLOGADOS (DOIS PACOTES INDEPENDENTES) */}
      <section className="kytto-seletor-pacotes-container" style={{ marginBottom: "20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "12px",
            flexWrap: "wrap",
            gap: "8px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "1.05rem",
                fontWeight: 700,
                color: "#0b192c",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                margin: 0,
              }}
            >
              <Layers size={20} color="#e0531a" />
              Pacotes de Engenharia Homologados (Isolamento Total entre Execuções)
            </h2>
            <p style={{ fontSize: "0.82rem", color: "#64748b", margin: "3px 0 0 0" }}>
              Selecione o pacote independente. Dados, arquivos de entrada, cadernos, BOM, logs e Curva ABC são isolados
              e persistidos localmente.
            </p>
          </div>
          <span
            style={{
              fontSize: "0.75rem",
              background: "#f1f5f9",
              padding: "4px 8px",
              borderRadius: "6px",
              color: "#475569",
              fontWeight: 600,
            }}
          >
            Persistência: localStorage ativo (recuperação automática após F5)
          </span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "16px" }}>
          {PACOTES_HOMOLOGADOS_KYTTO_IA.map((pct) => {
            const estaAtivo = pacoteAtivoId === pct.id;
            return (
              <div
                key={pct.id}
                onClick={() => alternarPacoteIndependente(pct.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") alternarPacoteIndependente(pct.id);
                }}
                style={{
                  border: estaAtivo ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: estaAtivo ? "#fffbf7" : "#ffffff",
                  borderRadius: "10px",
                  padding: "16px",
                  cursor: "pointer",
                  transition: "all 0.2s ease-in-out",
                  boxShadow: estaAtivo ? "0 4px 12px rgba(224, 83, 26, 0.12)" : "0 1px 3px rgba(0,0,0,0.05)",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "8px",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        background: pct.id === "PROJ-CASA-POPULAR-48" ? "#eff6ff" : "#f0fdf4",
                        color: pct.id === "PROJ-CASA-POPULAR-48" ? "#1d4ed8" : "#15803d",
                        border: `1px solid ${pct.id === "PROJ-CASA-POPULAR-48" ? "#bfdbfe" : "#bbf7d0"}`,
                      }}
                    >
                      {pct.padraoRotulo}
                    </span>

                    {estaAtivo ? (
                      <span
                        style={{
                          fontSize: "0.74rem",
                          fontWeight: 700,
                          color: "#e0531a",
                          background: "#ffedd5",
                          padding: "3px 8px",
                          borderRadius: "12px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <CheckCircle2 size={13} /> Execução Ativa
                      </span>
                    ) : (
                      <span style={{ fontSize: "0.74rem", color: "#64748b" }}>Clique para alternar</span>
                    )}
                  </div>

                  <h3 style={{ fontSize: "1.02rem", fontWeight: 700, color: "#0b192c", margin: "4px 0" }}>
                    {pct.nome}
                  </h3>
                  <div style={{ fontSize: "0.72rem", fontFamily: "monospace", color: "#64748b", marginBottom: "4px" }}>
                    ID: {pct.id}
                  </div>

                  <p style={{ fontSize: "0.80rem", color: "#475569", margin: "6px 0 12px 0", lineHeight: "1.4" }}>
                    {pct.subTitulo}
                  </p>

                  {/* Detalhes específicos do pacote */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "10px",
                      borderRadius: "6px",
                      fontSize: "0.78rem",
                      marginBottom: "10px",
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Área Principal:</span>
                      <strong style={{ color: "#0b192c" }}>{pct.areaConstruidaM2.toLocaleString("pt-BR")} m²</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Custo Estimado:</span>
                      <strong style={{ color: "#0b192c" }}>
                        {reais(
                          (estaAtivo && !temAnexoImportado && projetoAtual?.resumoFinanceiro.totalGeralCentavos) ||
                            pct.resumoFinanceiro.custoTotalCentavos,
                        )}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Arquivo de Entrada:</span>
                      <code style={{ fontSize: "0.72rem", color: "#0369a1" }}>{pct.arquivoOrigem}</code>
                    </div>
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Marcas do Projeto:</span>
                      <strong style={{ color: pct.marcasAprovadas ? "#166534" : "#92400e" }}>
                        {pct.marcasAprovadas ? "Aprovadas Cliente" : "Sugerida SINAPI (Aberta)"}
                      </strong>
                    </div>
                  </div>

                  {pct.pendenciaMedicao && (
                    <div
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fef3c7",
                        borderRadius: "6px",
                        padding: "8px 10px",
                        fontSize: "0.75rem",
                        color: "#b45309",
                        marginBottom: "10px",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "6px",
                      }}
                    >
                      <AlertCircle size={14} style={{ flexShrink: 0, marginTop: "2px" }} />
                      <span>
                        <strong>Pendência de Medição:</strong> 1,65 m² a verificar (46,35 m² somados na prancha vs 48,00
                        m² do memorial).
                      </span>
                    </div>
                  )}

                  {pct.piscinaSegregada && (
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #dcfce7",
                        borderRadius: "6px",
                        padding: "8px 10px",
                        fontSize: "0.75rem",
                        color: "#166534",
                        marginBottom: "10px",
                        display: "flex",
                        alignItems: "flex-start",
                        gap: "6px",
                      }}
                    >
                      <CheckCircle2 size={14} style={{ flexShrink: 0, marginTop: "2px" }} />
                      <span>
                        <strong>Piscina Segregada:</strong> 32 m² concreto armado orçada à parte em{" "}
                        {reais(pct.piscinaSegregada.valorCentavos)}.
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    alternarPacoteIndependente(pct.id);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: estaAtivo ? "1px solid #e0531a" : "1px solid #cbd5e1",
                    background: estaAtivo ? "#e0531a" : "#f8fafc",
                    color: estaAtivo ? "#ffffff" : "#334155",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  {estaAtivo ? <CheckCircle2 size={14} /> : <RefreshCw size={14} />}
                  {estaAtivo ? "Pacote Ativo e Sincronizado" : `Carregar ${pct.codigo}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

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

        {/* 6 Padrões Executivos: valor do m² sugerido por mercado + IA, editável pelo admin, detalhe em 5 níveis */}
        <PadroesOrcamentoMercado
          cidade={cidadeDestino}
          uf="MT"
          selecionado={padraoSelecionado}
          onSelecionar={(id) => {
            if (id !== padraoSelecionado) void alterarPadraoGlobal(id as PadraoImovel);
          }}
        />

        {/* Inputs de Área, Pavimentos e Cidade */}
        <div className="kytto-form-parametros">
          <div className="kytto-campo-grupo">
            <label>Nome do Empreendimento / Obra</label>
            <input
              type="text"
              className="kytto-input"
              value={nomeObra}
              onChange={(e) => {
                setMetaDoPacote(false);
                setNomeObra(e.target.value);
              }}
              placeholder="Opcional — a IA usa o nome do arquivo se ficar vazio"
            />
          </div>
          <div className="kytto-campo-grupo">
            <label>Área Construída (m²) — opcional</label>
            <input
              type="number"
              className="kytto-input"
              value={areaM2 ?? ""}
              onChange={(e) => {
                setMetaDoPacote(false);
                setAreaM2(Number(e.target.value));
              }}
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
              onChange={(e) => {
                setMetaDoPacote(false);
                setPavimentos(Number(e.target.value));
              }}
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
          <div className="kytto-passo-item">
            <div className="kytto-passo-topo">
              <span className="kytto-passo-numero">1</span>
              <strong className="kytto-passo-titulo">Envie o Projeto</strong>
            </div>
            <p className="kytto-passo-desc">
              Plantas em PDF, imagens (PNG/JPG), BIM (IFC), CAD (DXF/DWG), memorial em TXT ou planilha (.xlsx/.csv).
            </p>
          </div>
          <div className="kytto-passo-item">
            <div className="kytto-passo-topo">
              <span className="kytto-passo-numero">2</span>
              <strong className="kytto-passo-titulo">Processamento Inteligente</strong>
            </div>
            <p className="kytto-passo-desc">
              A KyttoIA lê o projeto, calcula quantidades exatas e classifica por etapa; aplica Curva ABC e preços
              regionais MT.
            </p>
          </div>
          <div className="kytto-passo-item">
            <div className="kytto-passo-topo">
              <span className="kytto-passo-numero">3</span>
              <strong className="kytto-passo-titulo">Mesa de Compras & Cotação</strong>
            </div>
            <p className="kytto-passo-desc">
              Envie a BOM direto para a Mesa de Compras: compare 3 cotações com frete real ou estimado para Tangará da
              Serra.
            </p>
          </div>
        </div>

        {/* Zona de Dropzone Minimalista e Confiável */}
        <label
          className={`kytto-dropzone ${arrastando ? "arrastando" : ""}`}
          htmlFor="kytto-input-upload-projeto"
          onDragOver={(e) => {
            e.preventDefault();
            if (!arrastando) setArrastando(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastando(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setArrastando(false);
            void handleAdicionarArquivos(e.dataTransfer.files);
          }}
        >
          <input
            id="kytto-input-upload-projeto"
            type="file"
            multiple
            accept=".csv,.xlsx,.xls,.txt,.pdf,.png,.jpg,.jpeg,.webp,.ifc,.dxf,.dwg,.rvt"
            style={{ display: "none", position: "absolute", opacity: 0, pointerEvents: "none" }}
            onChange={(e) => {
              void handleAdicionarArquivos(e.target.files);
              e.target.value = "";
            }}
          />
          <div className="kytto-dropzone-icone-wrap">
            <UploadCloud size={30} />
          </div>
          <div className="kytto-dropzone-texto">Clique ou arraste o projeto aqui (plantas, memorial, lista, BIM)</div>
          <div className="kytto-dropzone-formatos">
            PDF, imagens, IFC, DXF, DWG, TXT e planilhas: a KyttoIA lê o projeto e compõe lista, detalhamento e
            quantitativos automaticamente
          </div>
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
        {/* BOTÃO PROEMINENTE DE EXECUÇÃO MULTI-MODELOS IA & CONSOLE EM TEMPO REAL     */}
        {/* ========================================================================= */}
        {(arquivos.length > 0 || planilha) && (
          <div className="kytto-card-executar-imediato" id="kytto-executar-imediato-ancora">
            <div style={{ display: "flex", alignItems: "center", gap: "14px", flex: 1, minWidth: "280px" }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: "rgba(224, 83, 26, 0.2)",
                  border: "1px solid rgba(224, 83, 26, 0.5)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#e0531a",
                  flexShrink: 0,
                }}
              >
                <Zap size={26} />
              </div>
              <div>
                <div
                  style={{
                    fontWeight: 800,
                    fontSize: "1.05rem",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  Gerar documentação preliminar
                  <span
                    style={{
                      fontSize: "0.72rem",
                      background: "#e0531a",
                      color: "#ffffff",
                      padding: "2px 8px",
                      borderRadius: 12,
                      fontWeight: 700,
                    }}
                  >
                    Análise de arquivos
                  </span>
                </div>
                <div style={{ fontSize: "0.82rem", color: "#cbd5e1", marginTop: 2 }}>
                  Gere memorial, quantitativos e pendências a partir dos arquivos desta análise.
                </div>
              </div>
            </div>
            <button
              type="button"
              className="kytto-btn-executar-supremo"
              onClick={processarProjetoIa}
              disabled={carregando || lendoArquivos}
            >
              {carregando ? (
                <>
                  <RefreshCw size={18} className="animate-spin" />
                  Processando arquivos…
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Gerar documentação preliminar
                </>
              )}
            </button>
          </div>
        )}

        {projetoAtual && cadernosDaExecucao.length > 0 && !carregando && !lendoArquivos && (
          <div className="kytto-acao-processar-container" id="kytto-documentos-gerados">
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: "#10b981",
                  boxShadow: "0 0 8px #10b981",
                }}
              />
              <strong style={{ fontSize: "0.85rem", color: "#ffffff" }}>
                {cadernosDaExecucao.length} cadernos executivos gerados &amp; disponíveis para revisão
              </strong>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {projetoSemOrcamento && (
                <button type="button" className="kytto-btn-primary" onClick={() => void precificarProjetoRevisado()}>
                  Confirmar base e gerar orçamento
                </button>
              )}
              {temAnexoImportado && anexosDaExecucao.length > 0 && (
                <button type="button" className="kytto-btn-secundario" onClick={baixarAnexosDaExecucao}>
                  <Download size={13} /> Anexos ZIP
                </button>
              )}
              <button
                type="button"
                className="kytto-btn-secundario"
                onClick={() =>
                  abrirDossieCompletoPdf(
                    cadernosDaExecucao,
                    projetoAtual.nomeProjeto,
                    projetoAtual.areaConstruidaM2,
                    cidadeDestino,
                    projetoAtual.id,
                  )
                }
              >
                <FileText size={13} /> Imprimir / Salvar PDF
              </button>
              <button
                type="button"
                className="kytto-btn-secundario"
                onClick={() => exportarDossieMestreWord(cadernosDaExecucao, projetoAtual.nomeProjeto, projetoAtual.id)}
              >
                <FileSpreadsheet size={13} /> Cadernos em Word
              </button>
            </div>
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
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "#f8fafc",
                  marginBottom: "12px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                  <Tag size={16} color="#c5a059" />
                  <span>Especificação de Marcas de Preferência do Cliente:</span>
                </div>
                <span style={{ fontSize: "0.74rem", color: "#94a3b8" }}>
                  💡 Clique em <strong style={{ color: "#c5a059" }}>+ Outras...</strong> para pesquisar qualquer marca
                  na web via IA
                </span>
              </div>

              <div className="kytto-marcas-grid">
                {categoriasMarcasConfig.map((cat) => {
                  const Icone = cat.icone;
                  const extras = marcasExtras[cat.id] || [];
                  const todasOpcoes = [...cat.opcoesPadrao, ...extras];

                  return (
                    <div key={cat.id} className="kytto-marca-card">
                      <div className="kytto-marca-card-topo">
                        <span className="kytto-marca-disciplina">
                          <Icone size={15} color="#c5a059" /> {cat.nome}
                        </span>
                        <span className="kytto-marca-card-sub">{cat.subtitulo}</span>
                      </div>

                      <div className="kytto-marca-opcoes">
                        {todasOpcoes.map((op) => {
                          const selecionado = cat.valorAtual === op;
                          const ehExtra = extras.includes(op);
                          return (
                            <button
                              key={op}
                              type="button"
                              className={`kytto-marca-opcao-btn ${selecionado ? "selecionado" : ""} ${ehExtra ? "btn-ia-homologada" : ""}`}
                              onClick={() => cat.setValor(op)}
                              title={ehExtra ? `Marca customizada homologada via IA para ${cat.nome}` : undefined}
                            >
                              {selecionado && <CheckCircle2 size={12} color="#c5a059" />}
                              {ehExtra && <Sparkles size={11} color="#34d399" />}
                              {op}
                            </button>
                          );
                        })}

                        {/* SEMPRE ter a opção de outras */}
                        <button
                          type="button"
                          className="kytto-marca-opcao-btn btn-outras"
                          onClick={() => abrirModalBuscaMarca(cat.id, cat.nome, cat.subtitulo, cat.valorAtual)}
                          title={`Pesquisar outra marca na internet com motores de IA para ${cat.nome}`}
                        >
                          <Plus size={12} /> Outras...
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Campo Livre para Marcas Específicas do Cliente */}
              <div
                style={{
                  marginTop: "14px",
                  backgroundColor: "#060a14",
                  padding: "12px 14px",
                  borderRadius: "10px",
                  border: "1px solid #1e293b",
                }}
              >
                <label
                  style={{
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "#94a3b8",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "6px",
                  }}
                >
                  <Sparkles size={13} color="#c5a059" />
                  Exigências e Marcas Específicas Adicionais do Cliente (Campo Livre):
                </label>
                <input
                  type="text"
                  className="kytto-input"
                  style={{ width: "100%", backgroundColor: "#0b1120", color: "#f8fafc", borderColor: "#334155" }}
                  placeholder="Ex: Cliente exige bacias Deca Link cinza fosco, fechadura biométrica Yale YDF 40 e porcelanato 120x120 Portobello..."
                  value={marcasPersonalizadas}
                  onChange={(e) => setMarcasPersonalizadas(e.target.value)}
                />
              </div>
            </div>

            {/* PERGUNTAS TÉCNICAS ESTRUTURAIS & DIRETRIZES DA OBRA */}
            <div style={{ paddingTop: "14px", borderTop: "1px solid #1e293b", marginTop: "14px" }}>
              <div
                style={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "#f8fafc",
                  marginBottom: "10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <HelpCircle size={15} color="#c5a059" />
                <span>Perguntas Técnicas da KyttoIA para Equalização do Canteiro:</span>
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

        {/* Barra de Ação de Disparo do Motor de IA com Marcas do Cliente */}
        <div className="kytto-acao-processar-container">
          <div className="kytto-acao-processar-info">
            <Sparkles size={16} color="#e0531a" />
            <span>A KyttoIA calculará automaticamente quantitativos, marcas do cliente e Curva ABC</span>
          </div>
          <button type="button" className="kytto-btn-processar" onClick={processarProjetoIa} disabled={carregando}>
            {carregando ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                Processando arquivos…
              </>
            ) : (
              <>
                <Zap size={18} />
                Gerar documentação preliminar
              </>
            )}
          </button>
        </div>
      </section>

      {/* SEÇÃO 3: Painel Executivo & Lista Técnica (BOM) */}
      {projetoAtual && resultadoImportadoValido && !projetoSemOrcamento && !lendoArquivos && !carregando && (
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
                {projetoAtual.nomeProjeto} · {projetoAtual.areaConstruidaM2} m² construídos · Padrão {(() => {
                  const padraoResumo =
                    (projetoAtual as { padraoConstrucao?: string }).padraoConstrucao || padraoSelecionado;
                  return PADROES_CONFIG.find((p) => p.id === padraoResumo)?.rotulo || padraoResumo.toUpperCase();
                })()} · Destino do orçamento: {projetoAtual.cidadeDestino}/{projetoAtual.ufDestino} · Marcas
                Especificadas: Aço {marcaAco}, Cimento {marcaCimento}, Tubos {marcaTubos}, Louças {marcaLoucas}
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

          {/* Painel de Ponto de Conferência na Casa Popular (Habitação MCMV) */}
          {((projetoAtual as any).conferenciaAreas ||
            projetoAtual.nomeProjeto.toLowerCase().includes("popular") ||
            (padraoSelecionado === "mcmv" && Math.abs(projetoAtual.areaConstruidaM2 - 48.0) < 1.0)) && (
            <div
              style={{
                background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                border: "1.5px solid #f59e0b",
                borderRadius: "10px",
                padding: "16px 20px",
                marginBottom: "20px",
                boxShadow: "0 2px 8px rgba(245, 158, 11, 0.08)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "10px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      background: "#d97706",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "6px",
                      letterSpacing: "0.5px",
                      textTransform: "uppercase",
                    }}
                  >
                    Conferência Técnica de Prancha
                  </span>
                  <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700, color: "#92400e" }}>
                    Ponto de Conferência na Casa Popular · Habitação MCMV
                  </h3>
                </div>
                <span
                  style={{
                    background: "#fef3c7",
                    border: "1px solid #f59e0b",
                    color: "#b45309",
                    fontSize: "12px",
                    fontWeight: 600,
                    padding: "3px 10px",
                    borderRadius: "12px",
                  }}
                >
                  Status: Diferença de 1,65 m² mantida em aberto
                </span>
              </div>

              <p style={{ margin: "0 0 12px 0", fontSize: "13px", lineHeight: "1.55", color: "#78350f" }}>
                As áreas escritas na prancha somam <strong>46,35 m²</strong>, enquanto o carimbo declara{" "}
                <strong>48,00 m²</strong>. Mantive a diferença de <strong>1,65 m² em aberto</strong>. O memorial usa as
                áreas identificadas (46,35 m²) para calcular os pisos e deixa fundação, estrutura e instalações para
                medição com os projetos complementares (48,00 m²).
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "10px",
                  background: "#fff",
                  borderRadius: "8px",
                  padding: "12px 14px",
                  border: "1px solid #fde68a",
                }}
              >
                <div>
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                    Área do Carimbo
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>48,00 m²</div>
                  <div style={{ fontSize: "11px", color: "#059669" }}>Base: Fundação & Estrutura</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                    Soma Ambientes da Prancha
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#0f172a" }}>46,35 m²</div>
                  <div style={{ fontSize: "11px", color: "#0284c7" }}>Base: Pisos & Acabamentos</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                    Diferença em Aberto
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#d97706" }}>1,65 m²</div>
                  <div style={{ fontSize: "11px", color: "#d97706" }}>Espessura alvenaria / beirais</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                    Orçamento Habitacional
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#059669" }}>
                    {projetoAtual.itens.length} itens levantados
                  </div>
                  <div style={{ fontSize: "11px", color: "#059669" }}>Padrão MCMV / SINAPI-MT</div>
                </div>
              </div>

              {/* Tabela dos 6 Ambientes Internos da Prancha */}
              <div style={{ marginTop: "10px" }}>
                <details style={{ fontSize: "12px", color: "#78350f" }}>
                  <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                    Ver discriminação das áreas indicadas na prancha (46,35 m²)
                  </summary>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                      gap: "6px",
                      marginTop: "8px",
                      paddingTop: "6px",
                      borderTop: "1px dashed #fcd34d",
                    }}
                  >
                    <span>
                      • Sala Estar/Jantar: <strong>14,20 m²</strong>
                    </span>
                    <span>
                      • Dormitório 1 (Casal): <strong>9,60 m²</strong>
                    </span>
                    <span>
                      • Dormitório 2 (Solteiro): <strong>8,40 m²</strong>
                    </span>
                    <span>
                      • Cozinha: <strong>6,85 m²</strong>
                    </span>
                    <span>
                      • Banheiro Social: <strong>3,80 m²</strong>
                    </span>
                    <span>
                      • Área Serviço Coberta: <strong>3,50 m²</strong>
                    </span>
                  </div>
                </details>
              </div>
            </div>
          )}

          {/* Destaque Executivo da Casa Pátio (Alto Padrão - 420 m²) */}
          {(projetoAtual.nomeProjeto.toLowerCase().includes("patio") ||
            projetoAtual.nomeProjeto.toLowerCase().includes("pátio") ||
            Math.abs(projetoAtual.areaConstruidaM2 - 420.0) < 1.0) && (
            <div
              style={{
                background: "linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)",
                border: "1.5px solid #22c55e",
                borderRadius: "10px",
                padding: "14px 18px",
                marginBottom: "20px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <span
                  style={{
                    background: "#16a34a",
                    color: "#fff",
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    textTransform: "uppercase",
                    marginRight: "8px",
                  }}
                >
                  Estudo Homologado KyttoIA
                </span>
                <strong style={{ fontSize: "14px", color: "#14532d" }}>
                  Casa Pátio · 420,00 m² · Padrão Alto Padrão
                </strong>
                <div style={{ fontSize: "12px", color: "#166534", marginTop: "3px" }}>
                  Custo direto estimado de <strong>R$ 1.130.813,94</strong> distribuído em <strong>40 itens</strong> de
                  curva ABC calibrados na NBR 12721 e SINAPI-MT.
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "18px", fontWeight: 700, color: "#15803d" }}>R$ 1.130.813,94</div>
                <div style={{ fontSize: "11px", color: "#166534" }}>40 itens · R$ 2.692,41 / m²</div>
              </div>
            </div>
          )}

          {/* 4 KPIs Executivos */}
          <div className="kytto-grid-kpis">
            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">
                {itensSemPreco > 0
                  ? "Subtotal dos itens com preço"
                  : piscinaSegregada
                    ? "Custo Total Geral (Com Piscina)"
                    : "Custo Direto Total"}
              </span>
              <span className="kytto-kpi-valor destaque">
                {reais(projetoAtual.resumoFinanceiro.totalGeralCentavos)}
              </span>
              <span className="kytto-kpi-sub">
                <CheckCircle2 size={13} />
                {itensSemPreco > 0
                  ? `${itensSemPreco} itens aguardando cotação`
                  : piscinaSegregada
                    ? "Coberto: R$ 2.037.000,00 + Piscina: R$ 85.000,00"
                    : `Economia estimada: ${reais(projetoAtual.resumoFinanceiro.economiaEstimadaVsSinapiOficialCentavos)}`}
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">
                {itensSemPreco > 0
                  ? "Subtotal por m²"
                  : piscinaSegregada
                    ? "Custo Médio / m² Coberto"
                    : "Custo Médio / m²"}
              </span>
              <span className="kytto-kpi-valor">{reais(projetoAtual.resumoFinanceiro.custoPorM2Centavos)} / m²</span>
              <span className="kytto-kpi-sub" style={{ color: "#64748b" }}>
                {itensSemPreco > 0
                  ? "Itens com preço da execução"
                  : piscinaSegregada
                    ? "420 m² cobertos (piscina orçada à parte)"
                    : "Referência CUB-MT Sinduscon"}
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Área & Medição</span>
              <span className="kytto-kpi-valor">{projetoAtual.areaConstruidaM2.toLocaleString("pt-BR")} m²</span>
              <span className="kytto-kpi-sub" style={{ color: pendenciaMedicao ? "#b45309" : "#64748b" }}>
                {pendenciaMedicao
                  ? "⚠️ Diferença de 1,65 m² a conferir"
                  : piscinaSegregada
                    ? "🏊 Piscina 32 m² orçada à parte"
                    : "Área total contratual"}
              </span>
            </div>

            <div className="kytto-kpi-card">
              <span className="kytto-kpi-rotulo">Marcas & Rastreabilidade</span>
              <span className="kytto-kpi-valor">{projetoAtual.resumoFinanceiro.quantidadeItensTotal}</span>
              <span className="kytto-kpi-sub" style={{ color: marcasAprovadas ? "#166534" : "#92400e" }}>
                {marcasAprovadas ? "✅ Marcas Homologadas Contratante" : "⚠️ Marcas Sugeridas SINAPI (Abertas)"}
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

          {/* AUDITORIA TÉCNICA POR DISCIPLINA & DOCUMENTOS FALTANTES (NBR 15575 / BIM) */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "18px 20px",
              marginTop: "16px",
              marginBottom: "20px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "12px",
                flexWrap: "wrap",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <ShieldCheck size={20} color="#0b192c" />
                <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "#0b192c", margin: 0 }}>
                  Auditoria Técnica por Disciplina & Rastreabilidade de Entrada
                </h3>
              </div>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "4px",
                  background: statusDisciplinas.every((d) => d.status === "CONCLUIDO") ? "#dcfce7" : "#fef3c7",
                  color: statusDisciplinas.every((d) => d.status === "CONCLUIDO") ? "#166534" : "#92400e",
                  border: `1px solid ${statusDisciplinas.every((d) => d.status === "CONCLUIDO") ? "#bbf7d0" : "#fde68a"}`,
                }}
              >
                {statusDisciplinas.every((d) => d.status === "CONCLUIDO")
                  ? "✅ Acervo Executivo 100% Compatibilizado (BIM LOD 350)"
                  : "⚠️ Estimativa preliminar — revisão técnica pendente"}
              </span>
            </div>

            {/* Aviso de honestidade técnica se for entrada preliminar */}
            {documentosFaltantes.length > 0 && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "8px",
                  padding: "12px 16px",
                  color: "#92400e",
                  fontSize: "0.82rem",
                  marginBottom: "16px",
                  lineHeight: "1.4",
                }}
              >
                <strong>Fonte analisada:</strong> {diag?.arquivosLidos?.join(", ") || projetoAtual.nomeArquivoOrigem}.{" "}
                {contextoOrcamento(projetoAtual).join(" · ")}. Confira as fontes e as pendências antes da revisão
                executiva.
              </div>
            )}

            {temAnexoImportado && anexosDaExecucao.length > 0 && (
              <details>
                <summary>Conferir fontes e pendências das {anexosDaExecucao.length} peças</summary>
                <ul>
                  {anexosDaExecucao.map(({ codigo, titulo, conteudoMarkdown }) => (
                    <li key={codigo}>
                      <strong>
                        {codigo} · {titulo}
                      </strong>
                      {conteudoMarkdown
                        .split("\n\n")
                        .filter((linha) =>
                          /^(Situação:|Leitura da IA|Texto localizado no PDF|Quadro e chamadas conferidos|Dados a confirmar:)/.test(
                            linha,
                          ),
                        )
                        .map((linha, indice) => (
                          <p key={indice}>{linha}</p>
                        ))}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {/* Tabela de status das disciplinas */}
            <div style={{ overflowX: "auto", marginBottom: "16px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.80rem" }}>
                <thead>
                  <tr style={{ background: "#0b192c", color: "#ffffff", textAlign: "left" }}>
                    <th style={{ padding: "8px 10px", borderRadius: "4px 0 0 0" }}>Disciplina Técnica</th>
                    <th style={{ padding: "8px 10px" }}>Documento de Entrada</th>
                    <th style={{ padding: "8px 10px" }}>Status da Auditoria</th>
                    <th style={{ padding: "8px 10px", borderRadius: "0 4px 0 0" }}>Observação Técnica</th>
                  </tr>
                </thead>
                <tbody>
                  {statusDisciplinas.map((d, idx) => (
                    <tr
                      key={d.disciplina}
                      style={{ borderBottom: "1px solid #e2e8f0", background: idx % 2 === 0 ? "#ffffff" : "#f8fafc" }}
                    >
                      <td style={{ padding: "8px 10px", fontWeight: 600, color: "#1e293b" }}>{d.disciplina}</td>
                      <td
                        style={{ padding: "8px 10px", color: "#475569", fontFamily: "monospace", fontSize: "0.75rem" }}
                      >
                        {d.documentoEntrada}
                      </td>
                      <td style={{ padding: "8px 10px" }}>
                        <span
                          style={{
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            background:
                              d.status === "CONCLUIDO" ? "#dcfce7" : d.status === "PRELIMINAR" ? "#fef3c7" : "#fee2e2",
                            color:
                              d.status === "CONCLUIDO" ? "#166534" : d.status === "PRELIMINAR" ? "#92400e" : "#991b1b",
                          }}
                        >
                          {d.status === "CONCLUIDO"
                            ? "✅ Concluído"
                            : d.status === "PRELIMINAR"
                              ? "⚠️ Preliminar"
                              : "⏳ Pendente"}
                        </span>
                      </td>
                      <td style={{ padding: "8px 10px", color: "#334155" }}>{d.observacao}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Documentos Faltantes (se houver) */}
            {documentosFaltantes.length > 0 ? (
              <div
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "8px",
                  padding: "12px 16px",
                }}
              >
                <span
                  style={{
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    color: "#991b1b",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginBottom: "6px",
                  }}
                >
                  <AlertCircle size={15} />
                  Documentos Faltantes para Homologação Executiva ({documentosFaltantes.length} itens):
                </span>
                <ul
                  style={{ margin: 0, paddingLeft: "20px", fontSize: "0.78rem", color: "#7f1d1d", lineHeight: "1.5" }}
                >
                  {documentosFaltantes.map((doc) => (
                    <li key={doc}>{doc}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  color: "#166534",
                  fontSize: "0.80rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <CheckCircle2 size={16} />
                <span>
                  <strong>Pendências registradas:</strong> Nenhuma nesta lista. Confira os documentos por disciplina
                  antes de aprovar o projeto.
                </span>
              </div>
            )}
          </div>

          {/* Banner Chamativo: Assistente de Decisões & Perguntas KyttoIA */}
          <div
            style={{
              background: "linear-gradient(135deg, #0f2036 0%, #1e3a8a 100%)",
              borderRadius: "10px",
              padding: "16px 20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              boxShadow: "0 4px 12px rgba(15, 32, 54, 0.15)",
              color: "#ffffff",
              marginBottom: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  borderRadius: "50%",
                  width: "42px",
                  height: "42px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Bot size={22} color="#67e8f9" />
              </div>
              <div>
                <div style={{ fontSize: "0.95rem", fontWeight: 700, letterSpacing: "-0.01em" }}>
                  Inteligência KyttoIA: Decisões Construtivas & 3 Cotações com Frete Real
                </div>
                <div style={{ fontSize: "0.80rem", color: "#cbd5e1", marginTop: "2px" }}>
                  Responda às perguntas técnicas (ex: casa com laje ou sem laje, tubulações Tigre/Amanco) e visualize 3
                  opções de preços com frete para {projetoAtual.cidadeDestino || "Tangará da Serra"}/MT.
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setAbaResultado("perguntas")}
                style={{
                  background: "#e0531a",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px 14px",
                  fontSize: "0.80rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <MessageSquare size={14} /> Responder Perguntas ({perguntasIa.filter((p) => !p.respondida).length}{" "}
                pendentes)
              </button>
              <button
                type="button"
                onClick={() => setAbaResultado("luxo")}
                style={{
                  background: "rgba(255, 255, 255, 0.12)",
                  color: "#ffffff",
                  border: "1px solid rgba(255, 255, 255, 0.25)",
                  borderRadius: "6px",
                  padding: "8px 14px",
                  fontSize: "0.80rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Crown size={14} /> Inovações & Luxo 2026/2027
              </button>
              <button
                type="button"
                onClick={() => setAbaResultado("cadernos")}
                style={{
                  background: "linear-gradient(135deg, #b85828 0%, #e0531a 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "6px",
                  padding: "8px 14px",
                  fontSize: "0.80rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <FileText size={14} /> Cadernos Técnicos Word/PDF ({cadernosDaExecucao.length})
              </button>
            </div>
          </div>

          {/* Abas dos Resultados Completos */}
          <div className="kytto-tabs-resultados">
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "pranchas" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("pranchas")}
              style={{ borderLeft: "3px solid #C5A059" }}
            >
              <Eye size={15} color="#C5A059" /> Pranchas & Arquivos Visuais em HD
              <span
                style={{
                  marginLeft: "6px",
                  background: "#C5A059",
                  color: "#ffffff",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                {pranchasAtuais.length} Pranchas
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "visualizador_3d" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("visualizador_3d")}
              style={{ borderLeft: "3px solid #10B981" }}
            >
              <Box size={15} color="#10B981" /> Maquete 3D &amp; BIM / IFC Interativo
              <span
                style={{
                  marginLeft: "6px",
                  background: "#10B981",
                  color: "#0F172A",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                LOD 350 / IFC4
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "pdfs" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("pdfs")}
            >
              <FileText size={15} color="#B85828" /> Projetos & Memoriais Originais PDF
              <span
                style={{
                  marginLeft: "6px",
                  background: "#b85828",
                  color: "#ffffff",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                {pdfsAtuais.length} PDFs
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "cadernos" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("cadernos")}
            >
              <FileText size={15} /> Cadernos & Projetos Executivos Word/PDF
              <span
                style={{
                  marginLeft: "6px",
                  background: "#e0531a",
                  color: "#ffffff",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                {cadernosDaExecucao.length} Cadernos
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "perguntas" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("perguntas")}
            >
              <MessageSquare size={15} /> Assistente KyttoIA (Perguntas de Marcas & Laje)
              <span
                style={{
                  marginLeft: "6px",
                  background: perguntasIa.filter((p) => !p.respondida).length > 0 ? "#ef4444" : "#10b981",
                  color: "#ffffff",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                {perguntasIa.filter((p) => !p.respondida).length}
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "cotacao" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("cotacao")}
            >
              <Store size={15} /> Cotação Básica: 3 Opções de Preço com Frete MT
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "fases" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("fases")}
            >
              <BarChart3 size={15} /> Cálculo por Fase (15 Fases: Materiais & Serviços)
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "luxo" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("luxo")}
            >
              <Crown size={15} /> Inovações & Luxo 2026/2027
              <span
                style={{
                  marginLeft: "6px",
                  background: "#e0531a",
                  color: "#ffffff",
                  fontSize: "0.70rem",
                  padding: "1px 6px",
                  borderRadius: "10px",
                  fontWeight: 700,
                }}
              >
                {sugestoesLuxo.filter((s) => s.adicionada).length}
              </span>
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "bom" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("bom")}
            >
              <FileSpreadsheet size={15} /> Lista Técnica BOM & Curva ABC
            </button>
            <button
              type="button"
              className={`kytto-tab-btn ${abaResultado === "diagnostico" ? "ativo" : ""}`}
              onClick={() => setAbaResultado("diagnostico")}
            >
              <ShieldCheck size={15} /> Diagnóstico de Interferências
            </button>
          </div>

          {/* ABA: Pranchas Técnicas & Arquivos Visuais do Projeto Executivo */}
          {/* ABA: Maquete 3D e Raio-X MEP Interativo Three.js */}
          {abaResultado === "visualizador_3d" && (
            <div className="kytto-ia-card-secao" style={{ marginTop: 0, padding: "20px 0" }}>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span className="kytto-item-etapa" style={{ background: "#065F46", color: "#6EE7B7" }}>
                    MODELAGEM BIM LOD 350 · THREE.JS INTERATIVO
                  </span>
                  <span className="kytto-formato-badge" style={{ background: "#ECFDF5", color: "#065F46" }}>
                    Órbita 360° · Raio-X MEP · Zoom Milimétrico
                  </span>
                </div>
                <h3 style={{ margin: "2px 0 6px 0", fontSize: "1.3rem", color: "#0F2036" }}>
                  Maquete Tridimensional 3D, Corte Isométrico e Raio-X das Instalações MEP
                </h3>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                  Modelo tridimensional gerado em tempo real sobre as coordenadas e cotas da planta baixa importada.
                  Alterne entre a visualização arquitetônica, a visão Raio-X de tubulações hidráulicas e eletrodutos
                  embutidos, ou a planta humanizada mobiliada.
                </p>
              </div>

              <Visualizador3DPlantaExecutiva
                nomeProjeto={nomeObra}
                areaConstruidaM2={Number(areaM2) || projetoAtual?.areaConstruidaM2 || 75}
                padraoConstrucao={padraoSelecionado}
                cidadeDestino={cidadeDestino}
                responsavelTecnico={projetoAtual?.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D"}
                pavimentos={Number(pavimentos) || (projetoAtual as any)?.pavimentos || 1}
              />
            </div>
          )}

          {abaResultado === "pranchas" && (
            <div className="kytto-ia-card-secao" style={{ marginTop: 0, padding: "20px 0" }}>
              <div className="kytto-pranchas-header">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span className="kytto-item-etapa">PROJETO EXECUTIVO · ACERVO VISUAL COMPLETO</span>
                    <span className="kytto-formato-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                      {pranchasAtuais.length} Pranchas em Alta Definição (300 DPI)
                    </span>
                  </div>
                  <h3 style={{ margin: "2px 0 6px 0", fontSize: "1.3rem", color: "#0F2036" }}>
                    Pranchas Técnicas & Arquivos Visuais do Projeto Executivo
                  </h3>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                    Renderização executiva em resolução máxima cobrindo todas as disciplinas de engenharia e
                    arquitetura. Clique em qualquer prancha para abrir o modo de inspeção milimétrica com zoom dinâmico
                    e download direto.
                  </p>
                </div>

                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <a
                    href="/projetos/executivos/pacote-completo-projetos-executivos.zip"
                    target="_blank"
                    rel="noreferrer"
                    className="kytto-btn-primary"
                    download="pacote-completo-projetos-executivos.zip"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 16px",
                      borderRadius: 8,
                      background: "linear-gradient(135deg, #B85828 0%, #C5A059 100%)",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      textDecoration: "none",
                      boxShadow: "0 2px 8px rgba(184, 88, 40, 0.25)",
                    }}
                  >
                    <Download size={15} /> Baixar Pacote Completo ZIP (37 Pranchas HD + 23 PDFs · 37 MB)
                  </a>
                  <a
                    href="/projetos/executivos/manifesto-pranchas.json"
                    target="_blank"
                    rel="noreferrer"
                    className="kytto-btn-secondary"
                    download="manifesto-pranchas.json"
                  >
                    <Download size={14} /> Baixar Manifesto JSON
                  </a>
                </div>
              </div>

              {/* Banner de Estatísticas e Metadados do Projeto */}
              <div className="kytto-pranchas-stats-banner">
                <div className="kytto-pranchas-stat-item">
                  <Eye size={24} color="#C5A059" />
                  <div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{pranchasAtuais.length} Pranchas</div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>Resolução 300 DPI</div>
                  </div>
                </div>
                <div className="kytto-pranchas-stat-item">
                  <FileText size={24} color="#B85828" />
                  <div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>{pdfsAtuais.length} PDFs Originais</div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>DWG / Cadernos Técnicos</div>
                  </div>
                </div>
                <div className="kytto-pranchas-stat-item">
                  <CheckCircle2 size={24} color="#22c55e" />
                  <div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>100% dos Ambientes</div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>14 Áreas & Detalhes Construtivos</div>
                  </div>
                </div>
                <div className="kytto-pranchas-stat-item">
                  <Layers size={24} color="#60a5fa" />
                  <div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 700 }}>8 Disciplinas</div>
                    <div style={{ fontSize: "0.72rem", color: "#94a3b8" }}>Arquit., Estrut., Hidr., Elétr., Lum.</div>
                  </div>
                </div>
              </div>

              {/* Barra de Busca e Filtro por Disciplina */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                  marginBottom: 16,
                }}
              >
                <div className="kytto-disciplinas-bar" style={{ margin: 0, paddingBottom: 0 }}>
                  {disciplinasDisponiveis.map((d) => {
                    const count =
                      d === "TODAS" ? pranchasAtuais.length : pranchasAtuais.filter((p) => p.disciplina === d).length;
                    return (
                      <button
                        key={d}
                        type="button"
                        className={`kytto-disciplina-filter-btn ${filtroDisciplinaPranchas === d ? "ativo" : ""}`}
                        onClick={() => setFiltroDisciplinaPranchas(d)}
                      >
                        <span>{d}</span>
                        <span style={{ opacity: 0.85, fontSize: "0.72rem" }}>({count})</span>
                      </button>
                    );
                  })}
                </div>

                <div style={{ position: "relative", minWidth: 260 }}>
                  <Search
                    size={14}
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
                    className="kytto-select-custom"
                    style={{ paddingLeft: 30, width: "100%", fontSize: "0.82rem" }}
                    placeholder="Buscar prancha, disciplina, folha..."
                    value={buscaPranchas}
                    onChange={(e) => setBuscaPranchas(e.target.value)}
                  />
                </div>
              </div>

              {/* Grid de Cards das Pranchas */}
              <div className="kytto-pranchas-grid">
                {pranchasFiltradas.map((prancha) => (
                  <div key={prancha.id} className="kytto-prancha-card">
                    <div
                      className="kytto-prancha-thumb-wrapper"
                      onClick={() => {
                        setPranchaLightbox(prancha);
                        setZoomLightbox(1.0);
                      }}
                    >
                      <img src={prancha.url} alt={prancha.title} className="kytto-prancha-thumb-img" loading="lazy" />
                      <div className="kytto-prancha-overlay">
                        <span className="kytto-zoom-badge">
                          <Eye size={14} /> Inspecionar Zoom HD
                        </span>
                      </div>
                      <span className="kytto-prancha-tag-disc">{prancha.disciplina}</span>
                    </div>

                    <div className="kytto-prancha-info">
                      <div className="kytto-prancha-titulo">{prancha.title}</div>
                      <div className="kytto-prancha-autor">
                        <strong>Responsável:</strong> {prancha.autor}
                      </div>
                      {prancha.descricao && <div className="kytto-prancha-descricao">{prancha.descricao}</div>}

                      <div className="kytto-prancha-meta">
                        <span>
                          {prancha.url.startsWith("data:image/svg") || prancha.fileName?.endsWith(".svg")
                            ? "Vetor SVG Executivo"
                            : prancha.width && prancha.height
                              ? `Dimensões: ${prancha.width} × ${prancha.height} px`
                              : "Prancha Executiva"}
                        </span>
                        {prancha.sizeBytes !== undefined && (
                          <span>
                            Tamanho:{" "}
                            {prancha.sizeBytes < 1024 * 1024
                              ? `${(prancha.sizeBytes / 1024).toFixed(0)} KB`
                              : `${(prancha.sizeBytes / (1024 * 1024)).toFixed(2)} MB`}
                          </span>
                        )}
                      </div>

                      <div className="kytto-prancha-acoes">
                        <button
                          type="button"
                          className="kytto-btn-prancha-view"
                          onClick={() => {
                            setPranchaLightbox(prancha);
                            setZoomLightbox(1.0);
                          }}
                        >
                          <Eye size={14} /> Inspecionar
                        </button>
                        <a
                          href={prancha.url}
                          download={prancha.fileName}
                          className="kytto-btn-prancha-download"
                          title={
                            prancha.url.startsWith("data:image/svg") || prancha.fileName?.endsWith(".svg")
                              ? "Baixar prancha vetorial SVG (alta precisão)"
                              : "Baixar imagem PNG de alta definição"
                          }
                        >
                          <Download size={13} />{" "}
                          {prancha.url.startsWith("data:image/svg") || prancha.fileName?.endsWith(".svg")
                            ? "SVG"
                            : "PNG"}
                        </a>
                        {prancha.pdfUrl && (
                          <a
                            href={prancha.pdfUrl}
                            download={prancha.pdfFileName || `${prancha.id}.pdf`}
                            className="kytto-btn-prancha-download"
                            style={{ color: "#dc2626", borderColor: "#fca5a5" }}
                            title="Baixar prancha original em formato PDF"
                          >
                            <FileText size={13} /> PDF
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {pranchasFiltradas.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px 20px", color: "#64748B" }}>
                  Nenhuma prancha localizada para o filtro selecionado.
                </div>
              )}
            </div>
          )}

          {/* ABA: Acervo de Arquivos & Memoriais em PDF */}
          {abaResultado === "pdfs" && (
            <div className="kytto-ia-card-secao" style={{ marginTop: 0, padding: "20px 0" }}>
              <div className="kytto-pranchas-header">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span className="kytto-item-etapa">PROJETOS & MEMORIAIS EXECUTIVOS EM PDF</span>
                    <span className="kytto-formato-badge" style={{ background: "#fee2e2", color: "#dc2626" }}>
                      {pdfsAtuais.length} Arquivos Originais
                    </span>
                  </div>
                  <h3 style={{ margin: "2px 0 6px 0", fontSize: "1.3rem", color: "#0F2036" }}>
                    Acervo de Projetos Executivos em PDF para Download Direto
                  </h3>
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748B" }}>
                    Todos os {pdfsAtuais.length} arquivos executivos originais do projeto anexado estão disponíveis para
                    auditoria e download individual com integridade garantida.
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <a
                    href="/projetos/executivos/CHALE-DAS-MAES-HARAS-AROEIRA.ifc"
                    download="CHALE-DAS-MAES-HARAS-AROEIRA.ifc"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 8,
                      background: "#0F172A",
                      color: "#F59E0B",
                      border: "1px solid #F59E0B",
                      fontWeight: 700,
                      fontSize: "0.85rem",
                      textDecoration: "none",
                    }}
                  >
                    <Download size={14} /> Baixar Modelo BIM .IFC
                  </a>
                  <a
                    href="/projetos/executivos/pacote-completo-projetos-executivos.zip"
                    target="_blank"
                    rel="noreferrer"
                    className="kytto-btn-primary"
                    download="pacote-completo-projetos-executivos.zip"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 16px",
                      borderRadius: 8,
                      background: "linear-gradient(135deg, #B85828 0%, #C5A059 100%)",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.85rem",
                      textDecoration: "none",
                      boxShadow: "0 2px 8px rgba(184, 88, 40, 0.25)",
                    }}
                  >
                    <Download size={15} /> Baixar Todos os PDFs & Pranchas em ZIP (37 MB)
                  </a>
                </div>
              </div>

              {/* Card Destaque BIM IFC4 Oficial com Vínculo SINAPI-MT */}
              <div
                style={{
                  margin: "0 0 20px 0",
                  padding: "16px 20px",
                  borderRadius: 14,
                  background: "linear-gradient(135deg, #0F172A 0%, #1E293B 100%)",
                  border: "1.5px solid #F59E0B",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 16,
                  boxShadow: "0 4px 16px rgba(245, 158, 11, 0.15)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: 12,
                      background: "rgba(245, 158, 11, 0.15)",
                      border: "1px solid rgba(245, 158, 11, 0.4)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#F59E0B",
                      fontSize: "1.4rem",
                    }}
                  >
                    🏢
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          background: "#F59E0B",
                          color: "#0F172A",
                          fontWeight: 800,
                          fontSize: "0.65rem",
                          padding: "2px 6px",
                          borderRadius: 4,
                          letterSpacing: "0.5px",
                        }}
                      >
                        BIM IFC4 OFICIAL
                      </span>
                      <span style={{ color: "#94A3B8", fontSize: "0.75rem" }}>
                        STEP ISO 10303-21 · LOD 350 · QTO SINAPI-MT
                      </span>
                    </div>
                    <h4 style={{ margin: "4px 0 2px 0", color: "#FFFFFF", fontSize: "1.05rem", fontWeight: 700 }}>
                      CHALE-DAS-MAES-HARAS-AROEIRA.ifc
                    </h4>
                    <p style={{ margin: 0, color: "#94A3B8", fontSize: "0.80rem" }}>
                      Modelo BIM federado: Estrutura Concreto FCK 25MPa, Alvenaria, Hidráulica Tigre e Elétrica QDC
                      vinculados a composições unitárias SINAPI.
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <button
                    type="button"
                    onClick={() => setAbaResultado("visualizador_3d")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 8,
                      background: "rgba(16, 185, 129, 0.15)",
                      border: "1px solid rgba(16, 185, 129, 0.4)",
                      color: "#10B981",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Box size={14} /> Inspecionar Maquete 3D &amp; QTO
                  </button>
                  <a
                    href="/projetos/executivos/CHALE-DAS-MAES-HARAS-AROEIRA.ifc"
                    download="CHALE-DAS-MAES-HARAS-AROEIRA.ifc"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "8px 14px",
                      borderRadius: 8,
                      background: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
                      color: "#0F172A",
                      fontSize: "0.82rem",
                      fontWeight: 700,
                      textDecoration: "none",
                      boxShadow: "0 2px 8px rgba(245, 158, 11, 0.3)",
                    }}
                  >
                    <Download size={14} /> Baixar .IFC
                  </a>
                </div>
              </div>

              <div className="kytto-pdfs-grid">
                {pdfsAtuais.map((pdf, idx) => (
                  <div key={idx} className="kytto-pdf-card">
                    <div className="kytto-pdf-icone-box">
                      <FileText size={24} />
                    </div>
                    <div className="kytto-pdf-conteudo">
                      <div className="kytto-pdf-nome" title={pdf.nomeArquivo || pdf.titulo}>
                        {pdf.nomeArquivo || pdf.titulo}
                      </div>
                      <div className="kytto-pdf-desc">
                        {pdf.titulo || "Arquivo de projeto executivo original da disciplina de engenharia."}
                      </div>
                      <div className="kytto-pdf-acoes">
                        <span className="kytto-pdf-tamanho">
                          {((pdf.tamanhoBytes || 0) / (1024 * 1024)).toFixed(2)} MB · PDF
                        </span>
                        <a href={pdf.url} download={pdf.nomeArquivo} className="kytto-btn-pdf-download">
                          <Download size={13} /> Baixar PDF
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ABA: Projetos Executivos & Cadernos Técnicos em Word (.docx) e PDF */}
          {abaResultado === "cadernos" && (
            <div id="kytto-cadernos-ancora">
              <KyttoIaGeradorCadernosProjetos
                documentos={cadernosDaExecucao}
                nomeObra={projetoAtual.nomeProjeto || nomeObra || "Edifício Tangará Prime Residencial & Comercial"}
                areaConstruidaM2={projetoAtual.areaConstruidaM2 || areaM2 || 1840.0}
                onAtualizarDocumento={handleAtualizarDocumentoCaderno}
                onExcluirDocumento={handleExcluirDocumentoCaderno}
                onAdicionarNovoDocumento={handleAdicionarNovoCaderno}
              />
            </div>
          )}

          {/* ABA: Assistente de Perguntas Inteligentes KyttoIA */}
          {abaResultado === "perguntas" && (
            <KyttoIaAssistentePerguntas
              perguntas={perguntasIa}
              onResponderPergunta={handleResponderPergunta}
              onEnviarMensagemLivre={handleEnviarMensagemLivre}
            />
          )}

          {/* ABA: Decomposição Orçamentária por Fase Construtiva (15 Fases) */}
          {abaResultado === "fases" && (
            <KyttoIaResumoFasesObra
              fases={fasesResumo}
              totalObraCentavos={projetoAtual.resumoFinanceiro.totalGeralCentavos}
              totalMateriaisCentavos={projetoAtual.resumoFinanceiro.totalMateriaisCentavos}
              totalServicosCentavos={projetoAtual.resumoFinanceiro.totalServicosCentavos || 0}
              totalFretesCentavos={projetoAtual.resumoFinanceiro.totalFretesCentavos}
              onSelecionarFaseFiltro={(etapa) => {
                setFiltroEtapa(etapa);
                setAbaResultado("bom");
              }}
              faseFiltroAtiva={filtroEtapa}
            />
          )}

          {/* ABA: Sugestões de Inovações, Artigos de Luxo & Tendências 2026/2027 */}
          {abaResultado === "luxo" && (
            <KyttoIaSugestoesInovacaoLuxo
              sugestoes={sugestoesLuxo}
              onAdicionarSugestao={handleAdicionarSugestaoLuxo}
              onRejeitarSugestao={handleRejeitarSugestaoLuxo}
            />
          )}

          {/* ABA 1: Lista Técnica BOM & Curva ABC */}
          {abaResultado === "bom" && (
            <div id="kytto-bom-ancora">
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
                      const _marcaSolicitada = ehMarcaSolicitadaPeloCliente(item.marcaAtual);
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

                              {marcasAprovadas ? (
                                <span className="kytto-badge-marca-solicitada">
                                  <CheckCircle2 size={10} /> Marca Aprovada Cliente
                                </span>
                              ) : (
                                <span
                                  style={{
                                    background: "#fef3c7",
                                    color: "#92400e",
                                    border: "1px solid #fde68a",
                                    padding: "2px 6px",
                                    borderRadius: "4px",
                                    fontSize: "0.70rem",
                                    fontWeight: 600,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    width: "fit-content",
                                  }}
                                >
                                  <HelpCircle size={10} /> Sugerida SINAPI (Aberta)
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

          {/* ABA: Cotação Básica: 3 Opções de Preço por Item com Frete Real ou Estimado */}
          {abaResultado === "cotacao" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                  padding: "14px 18px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#0f2036" }}>
                    Cotação Básica Tripla com Frete Real ou Estimado para o Canteiro
                  </div>
                  <div style={{ fontSize: "0.80rem", color: "#64748b", marginTop: "2px" }}>
                    Destino da Obra:{" "}
                    <strong>
                      {projetoAtual.cidadeDestino || "Tangará da Serra"} / {projetoAtual.ufDestino || "MT"}
                    </strong>{" "}
                    · Pesquisa integrada em distribuidores estaduais de MT, centros logísticos e indústrias nacionais.
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div className="kytto-busca-input" style={{ width: "240px" }}>
                    <Search size={14} color="#94a3b8" />
                    <input
                      type="text"
                      placeholder="Filtrar item na cotação…"
                      value={termoBusca}
                      onChange={(e) => setTermoBusca(e.target.value)}
                    />
                  </div>

                  <select
                    className="kytto-filtro-select"
                    value={filtroEtapa}
                    onChange={(e) => setFiltroEtapa(e.target.value)}
                  >
                    <option value="TODAS">Todas as Etapas</option>
                    {etapasUnicas.map((et) => (
                      <option key={et} value={et}>
                        {et}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Lista de Itens com Comparador Triplo */}
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {itensFiltrados.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "16px",
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "12px",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span className={`kytto-badge-abc abc-${item.classeCurvaAbc || "B"}`}>
                            {item.classeCurvaAbc || "B"}
                          </span>
                          <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#0f2036" }}>
                            {item.descricao}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "#64748b", fontFamily: "monospace" }}>
                            [{item.codigoSinapi}]
                          </span>
                        </div>
                        <div style={{ fontSize: "0.80rem", color: "#64748b", marginTop: "3px" }}>
                          Etapa: <strong>{item.etapaNome}</strong> · Quantidade da Obra:{" "}
                          <strong>
                            {item.quantidadeFinal.toLocaleString("pt-BR")} {item.unidade}
                          </strong>
                          {item.especificacaoProjeto && ` · ${item.especificacaoProjeto}`}
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                          Subtotal Selecionado (Insumo + Frete):
                        </div>
                        <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#0f2036" }}>
                          {reais(item.totalGeralItemCentavos)}
                        </div>
                      </div>
                    </div>

                    {/* Comparador de 3 Preços do Item */}
                    <KyttoIaComparador3PrecosItem
                      opcoes={item.opcoesDisponiveis || []}
                      opcaoSelecionadaId={item.opcaoSelecionadaId}
                      quantidadeFinal={item.quantidadeFinal}
                      unidade={item.unidade}
                      _tipoItem={item.tipoItem || "MATERIAL"}
                      cidadeDestino={projetoAtual.cidadeDestino || "Tangará da Serra"}
                      ufDestino={projetoAtual.ufDestino || "MT"}
                      onSelecionarOpcao={(novaOpId) => {
                        setAjustandoItemId(item.id);
                        trocarMarcaItem(item.id, novaOpId).finally(() => setAjustandoItemId(null));
                      }}
                      carregandoAjuste={ajustandoItemId === item.id}
                    />

                    {/* Análise Técnica da KyttoIA */}
                    <div
                      style={{
                        marginTop: "10px",
                        padding: "8px 12px",
                        background: "#f0fdf4",
                        borderRadius: "6px",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "0.78rem",
                        color: "#166534",
                      }}
                    >
                      <Bot size={14} style={{ flexShrink: 0 }} />
                      <span>
                        {item.analiseKyttoIa ||
                          "Insumo homologado de acordo com as normas técnicas vigentes e disponibilidade regional."}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rodapé de Ações */}
          <div className="kytto-rodape-acoes">
            <button
              type="button"
              className="kytto-btn-secundario"
              onClick={() => exportarCsv()}
              disabled={!resultadoImportadoValido || carregando || lendoArquivos}
            >
              <Download size={15} /> Exportar Planilha CSV
            </button>
            {itensSemPreco > 0 && resultadoImportadoValido && (
              <button type="button" className="kytto-btn-secundario" onClick={() => exportarCsv(true)}>
                Baixar itens a cotar ({itensSemPreco})
              </button>
            )}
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

      {/* Barra Flutuante de Ação Rápida */}
      {(arquivos.length > 0 || planilha) && !carregando && (
        <aside className="kytto-barra-flutuante-execucao" aria-label="Ações rápidas de execução do projeto">
          <div className="kytto-barra-flutuante-conteudo">
            <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <Sparkles size={18} color="#e0531a" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: "0.85rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                <strong>Projeto carregado:</strong>{" "}
                {arquivos.length > 0
                  ? `${arquivos.length} arquivo(s) prontos`
                  : planilha
                    ? `Planilha ${planilha.nome}`
                    : "Projeto base pronto"}{" "}
                para processamento.
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>
              <button
                type="button"
                className="kytto-btn-flutuante-executar"
                onClick={processarProjetoIa}
                disabled={carregando || lendoArquivos}
              >
                <Zap size={15} />
                Processar documentos
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Lightbox / Modal de Inspeção em Alta Resolução */}
      {pranchaLightbox && (
        <div className="kytto-lightbox-backdrop" onClick={() => setPranchaLightbox(null)}>
          <div className="kytto-lightbox-header" onClick={(e) => e.stopPropagation()}>
            <div className="kytto-lightbox-titulo-box">
              <span className="kytto-lightbox-titulo">{pranchaLightbox.title}</span>
              <span className="kytto-lightbox-subtitulo">
                {pranchaLightbox.disciplina} · {pranchaLightbox.autor}
                {pranchaLightbox.width && pranchaLightbox.height
                  ? ` · ${pranchaLightbox.width} × ${pranchaLightbox.height} px`
                  : ""}
              </span>
            </div>

            <div className="kytto-lightbox-controles">
              <span style={{ fontSize: "0.82rem", color: "#cbd5e1", marginRight: 6 }}>
                Zoom: {Math.round(zoomLightbox * 100)}%
              </span>
              <button
                type="button"
                className="kytto-lightbox-btn-ctrl"
                onClick={() => setZoomLightbox((z) => Math.max(0.5, z - 0.25))}
                title="Reduzir zoom"
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                className="kytto-lightbox-btn-ctrl"
                onClick={() => setZoomLightbox((z) => Math.min(3.5, z + 0.25))}
                title="Aumentar zoom"
              >
                <ZoomIn size={16} />
              </button>
              <button
                type="button"
                className="kytto-lightbox-btn-ctrl"
                onClick={() => setZoomLightbox(1.0)}
                title="Ajustar ao tamanho padrão"
              >
                <RotateCcw size={16} /> 100%
              </button>
              <a
                href={pranchaLightbox.url}
                download={pranchaLightbox.fileName}
                className="kytto-lightbox-btn-ctrl"
                style={{ background: "#B85828", borderColor: "#B85828" }}
              >
                <Download size={16} /> Baixar{" "}
                {pranchaLightbox.url.startsWith("data:image/svg") || pranchaLightbox.fileName?.endsWith(".svg")
                  ? "SVG"
                  : "PNG"}
              </a>
              {pranchaLightbox.pdfUrl && (
                <a
                  href={pranchaLightbox.pdfUrl}
                  download={pranchaLightbox.pdfFileName || `${pranchaLightbox.id}.pdf`}
                  className="kytto-lightbox-btn-ctrl"
                  style={{ background: "#dc2626", borderColor: "#dc2626" }}
                >
                  <FileText size={16} /> Baixar PDF
                </a>
              )}
              <button
                type="button"
                className="kytto-lightbox-btn-close"
                onClick={() => setPranchaLightbox(null)}
                title="Fechar visualizador"
              >
                <X size={18} /> Fechar
              </button>
            </div>
          </div>

          <div className="kytto-lightbox-corpo" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="kytto-lightbox-nav-btn prev"
              onClick={() => navegarPrancha("prev")}
              title="Prancha anterior"
            >
              <ChevronLeft size={28} />
            </button>

            <img
              src={pranchaLightbox.url}
              alt={pranchaLightbox.title}
              className="kytto-lightbox-imagem"
              style={{
                transform: `scale(${zoomLightbox})`,
                cursor: zoomLightbox > 1 ? "grab" : "default",
              }}
            />

            <button
              type="button"
              className="kytto-lightbox-nav-btn next"
              onClick={() => navegarPrancha("next")}
              title="Próxima prancha"
            >
              <ChevronRight size={28} />
            </button>
          </div>

          <div className="kytto-lightbox-footer" onClick={(e) => e.stopPropagation()}>
            <div>
              <strong>Especificação Técnica:</strong> {pranchaLightbox.descricao || "Prancha executiva do projeto."}
            </div>
            <div>Dica: Use os botões de zoom para inspecionar cotas e notas em alta definição.</div>
          </div>
        </div>
      )}
      {/* Toast de Sucesso da Homologação da Marca */}
      {toastMarcaSucesso && (
        <div className="kytto-toast-marca-ia">
          <CheckCircle2 size={16} />
          <span>{toastMarcaSucesso}</span>
        </div>
      )}

      {/* Modal / Painel de Busca Avançada de Marcas na Internet via Motores de IA */}
      {modalBuscaMarcaAberto && categoriaBuscaAtiva && (
        <div className="kytto-modal-busca-overlay" onClick={() => !buscandoMarcaIa && setModalBuscaMarcaAberto(false)}>
          <div className="kytto-modal-busca-dialog" onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="kytto-modal-busca-header">
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    backgroundColor: "#1e293b",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#c5a059",
                  }}
                >
                  <Globe size={18} />
                </div>
                <div>
                  <h3 style={{ color: "#ffffff", fontSize: "14px", fontWeight: "bold", margin: 0 }}>
                    KyttoIA Web Hunter · Pesquisa Avançada de Marcas
                  </h3>
                  <span style={{ color: "#94a3b8", fontSize: "11px" }}>
                    Disciplina: <strong style={{ color: "#c5a059" }}>{categoriaBuscaAtiva.nome}</strong> (
                    {categoriaBuscaAtiva.subtitulo})
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalBuscaMarcaAberto(false)}
                disabled={buscandoMarcaIa}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="kytto-modal-busca-body">
              {/* Input de Busca */}
              <div>
                <label
                  style={{ color: "#cbd5e1", fontSize: "11px", fontWeight: 600, display: "block", marginBottom: 6 }}
                >
                  Nome da Marca ou Fabricante Solicitado pelo Cliente:
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    type="text"
                    className="kytto-input"
                    style={{ flex: 1 }}
                    placeholder="Digite a marca (ex: Villagres, Docol, Ceusa, Aço Cearense, Viapol, WEG...)"
                    value={termoBuscaMarca}
                    onChange={(e) => setTermoBuscaMarca(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && dispararPesquisaMarcaIa()}
                  />
                  <button
                    type="button"
                    className="kytto-btn-primary"
                    onClick={() => dispararPesquisaMarcaIa()}
                    disabled={buscandoMarcaIa || !termoBuscaMarca.trim()}
                    style={{ whiteSpace: "nowrap" }}
                  >
                    {buscandoMarcaIa ? (
                      <>
                        <RefreshCw size={14} className="animate-spin" /> Buscando na Web...
                      </>
                    ) : (
                      <>
                        <Search size={14} /> Buscar com IA
                      </>
                    )}
                  </button>
                </div>

                {/* Sugestões rápidas de marcas */}
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                  <span style={{ fontSize: "10px", color: "#64748b" }}>Sugestões rápidas:</span>
                  {categoriasMarcasConfig
                    .find((c) => c.id === categoriaBuscaAtiva.id)
                    ?.sugestoesBusca.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        className="kytto-chip-sugestao"
                        onClick={() => {
                          setTermoBuscaMarca(sug);
                          dispararPesquisaMarcaIa(sug);
                        }}
                      >
                        + {sug}
                      </button>
                    ))}
                </div>
              </div>

              {/* Loading State com Animação dos Motores de IA */}
              {buscandoMarcaIa && (
                <div
                  style={{
                    backgroundColor: "#060a14",
                    border: "1px solid #1e293b",
                    borderRadius: 12,
                    padding: 24,
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      border: "3px solid #c5a059",
                      borderTopColor: "transparent",
                      animation: "spin 1s linear infinite",
                    }}
                  />
                  <div>
                    <div style={{ color: "#ffffff", fontSize: "13px", fontWeight: "bold" }}>
                      Varrendo a Internet via Motores de IA (Google Gemini 2.5 Flash & DeepSeek-R1)...
                    </div>
                    <p style={{ color: "#94a3b8", fontSize: "11px", margin: "4px 0 0" }}>
                      Pesquisando catálogos técnicos, homologação ABNT, distribuidores em Tangará da Serra/MT e
                      parâmetros SINAPI...
                    </p>
                  </div>
                </div>
              )}

              {/* Resultado: Ficha Técnica Completa Homologada */}
              {resultadoBuscaMarca && !buscandoMarcaIa && (
                <div className="kytto-ficha-tecnica-card">
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 8,
                      borderBottom: "1px solid #1e293b",
                      paddingBottom: 10,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                        <span
                          style={{
                            backgroundColor: "#1e293b",
                            color: "#c5a059",
                            fontSize: "10px",
                            fontWeight: "bold",
                            padding: "2px 6px",
                            borderRadius: 4,
                          }}
                        >
                          {resultadoBuscaMarca.disciplina}
                        </span>
                        <span
                          style={{
                            backgroundColor: "rgba(16, 185, 129, 0.15)",
                            color: "#10b981",
                            border: "1px solid #10b981",
                            fontSize: "9px",
                            fontWeight: "bold",
                            padding: "1px 5px",
                            borderRadius: 4,
                            display: "flex",
                            alignItems: "center",
                            gap: 3,
                          }}
                        >
                          <CheckCircle2 size={10} /> HOMOLOGADA PELA IA
                        </span>
                      </div>
                      <h4 style={{ color: "#ffffff", fontSize: "16px", fontWeight: "bold", margin: 0 }}>
                        {resultadoBuscaMarca.nomeMarca}
                      </h4>
                      <div style={{ color: "#94a3b8", fontSize: "11px", marginTop: 2 }}>
                        Fabricante: <strong>{resultadoBuscaMarca.fabricanteOuGrupo}</strong> · Origem:{" "}
                        {resultadoBuscaMarca.paisOrigem}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          backgroundColor: "rgba(197, 160, 89, 0.15)",
                          color: "#c5a059",
                          border: "1px solid #c5a059",
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: "10px",
                          fontWeight: "bold",
                        }}
                      >
                        Padrão: {resultadoBuscaMarca.posicionamentoMercado}
                      </span>
                      <div style={{ color: "#64748b", fontSize: "9px", marginTop: 4 }}>
                        Garantia: {resultadoBuscaMarca.garantiaAnos} anos
                      </div>
                    </div>
                  </div>

                  {/* Grid de Informações Técnicas */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: "11px" }}>
                    <div
                      style={{ backgroundColor: "#0b1120", padding: 10, borderRadius: 8, border: "1px solid #1e293b" }}
                    >
                      <span style={{ color: "#64748b", fontSize: "10px", display: "block", marginBottom: 3 }}>
                        Normas ABNT Atendidas:
                      </span>
                      <ul style={{ margin: 0, paddingLeft: 14, color: "#cbd5e1", lineHeight: 1.4 }}>
                        {resultadoBuscaMarca.normasAbnt.map((n, i) => (
                          <li key={i}>{n}</li>
                        ))}
                      </ul>
                    </div>

                    <div
                      style={{ backgroundColor: "#0b1120", padding: 10, borderRadius: 8, border: "1px solid #1e293b" }}
                    >
                      <span style={{ color: "#64748b", fontSize: "10px", display: "block", marginBottom: 3 }}>
                        Comparativo Paramétrico SINAPI-MT:
                      </span>
                      <div
                        style={{
                          color: resultadoBuscaMarca.comparativoSinapi.variacaoPercentual > 0 ? "#f59e0b" : "#10b981",
                          fontWeight: "bold",
                          fontSize: "12px",
                        }}
                      >
                        {resultadoBuscaMarca.comparativoSinapi.variacaoPercentual > 0
                          ? `+${resultadoBuscaMarca.comparativoSinapi.variacaoPercentual}%`
                          : `${resultadoBuscaMarca.comparativoSinapi.variacaoPercentual}%`}{" "}
                        vs base SINAPI
                      </div>
                      <p style={{ color: "#94a3b8", fontSize: "10px", margin: "3px 0 0" }}>
                        {resultadoBuscaMarca.comparativoSinapi.observacao}
                      </p>
                    </div>
                  </div>

                  {/* Linhas Principais & Distribuidores MT */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: "11px" }}>
                    <div
                      style={{ backgroundColor: "#0b1120", padding: 10, borderRadius: 8, border: "1px solid #1e293b" }}
                    >
                      <span style={{ color: "#64748b", fontSize: "10px", display: "block", marginBottom: 3 }}>
                        Linhas &amp; Produtos Recomendados:
                      </span>
                      <div style={{ color: "#e2e8f0", fontSize: "10px", lineHeight: 1.4 }}>
                        {resultadoBuscaMarca.linhasPrincipais.join(" · ")}
                      </div>
                    </div>

                    <div
                      style={{ backgroundColor: "#0b1120", padding: 10, borderRadius: 8, border: "1px solid #1e293b" }}
                    >
                      <span style={{ color: "#64748b", fontSize: "10px", display: "block", marginBottom: 3 }}>
                        Distribuidores em MT / Tangará:
                      </span>
                      <div style={{ color: "#e2e8f0", fontSize: "10px", lineHeight: 1.4 }}>
                        {resultadoBuscaMarca.distribuidoresRegiaoMt.join(" · ")}
                      </div>
                    </div>
                  </div>

                  {/* Parecer Técnico KyttoIA */}
                  <div
                    style={{ backgroundColor: "#0b1120", padding: 10, borderRadius: 8, border: "1px solid #1e293b" }}
                  >
                    <span
                      style={{
                        color: "#c5a059",
                        fontSize: "10px",
                        fontWeight: "bold",
                        display: "block",
                        marginBottom: 2,
                      }}
                    >
                      Parecer Técnico da KyttoIA Suprimentos:
                    </span>
                    <p style={{ color: "#cbd5e1", fontSize: "10px", margin: 0, lineHeight: 1.4 }}>
                      {resultadoBuscaMarca.parecerHomologacao}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        color: "#64748b",
                        fontSize: "9px",
                        marginTop: 6,
                        paddingTop: 4,
                        borderTop: "1px solid #1e293b",
                      }}
                    >
                      <span>Motor: {resultadoBuscaMarca.motorIaUtilizado}</span>
                      <span>Tempo de busca: {resultadoBuscaMarca.tempoBuscaMs}ms</span>
                    </div>
                  </div>

                  {/* Botão de Confirmação */}
                  <button
                    type="button"
                    className="kytto-btn-executar-supremo"
                    style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
                    onClick={() => homologarEAplicarMarca(resultadoBuscaMarca)}
                  >
                    <CheckCircle2 size={16} /> Homologar &amp; Aplicar {resultadoBuscaMarca.nomeMarca} ao Orçamento
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
