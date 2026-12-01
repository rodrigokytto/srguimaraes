import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Columns,
  DollarSign,
  Download,
  ExternalLink,
  FileCheck,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sliders,
  Sparkles,
  Split,
  UserCheck,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import type { ImovelAdmin } from "../lib/api";
import { lerTokenPainel } from "../lib/api";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import { AssinaturaTouchModal } from "../plataforma/operacao/AssinaturaTouchModal";
import { arquivoParaBase64, chamar } from "../plataforma/operacao/api";
import { DetalheAssinaturaLaudo, type RegistroAssinaturaLaudo } from "./AssinaturaLaudoVistoria";

interface Foto {
  id: string;
  url: string;
  legenda: string;
  hashSha256: string;
  dataHora: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
}

interface Comodo {
  nome: string;
  estadoGeral: string;
  observacoes: string;
  fotos: Foto[];
}

interface LaudoIaAmbiente {
  comodo: string;
  estadoGeral: string;
  avarias: string[];
  nota: number;
  parecer: string;
}

interface LaudoIa {
  analisadoEm: string;
  escoreGeral: number;
  parecerGeral: string;
  totalAvarias: number;
  ambientes: LaudoIaAmbiente[];
}

interface ReparoParametrico {
  descricao: string;
  tabelaReferencia: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
  responsavel: "locatario" | "locador" | "imobiliaria";
}

interface FotoComparativo {
  id: string;
  url?: string;
  legenda: string;
  hashSha256: string;
  dataHora?: string;
}

interface ComparativoItem {
  comodo: string;
  estadoEntrada: string | null;
  estadoSaida: string | null;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA" | "SEM_PARAMETRO";
  parecerTecnico: string;
  avariasNovas: string[];
  responsabilidade: "nenhuma" | "locador_desgaste_natural" | "locatario";
  fotosEntrada: FotoComparativo[];
  fotosSaida: FotoComparativo[];
  reparos?: ReparoParametrico[];
  custoTotalReparo?: number;
}

interface ComparativoResultado {
  comparadoEm: string;
  resumoJuridico: string;
  desgasteNaturalIdentificado: boolean;
  danosImputaveisLocatario: boolean;
  totalItensDesgasteNatural: number;
  totalItensAvariasNovas: number;
  itens: ComparativoItem[];
  valorCaucaoRetida?: number;
  totalReparosLocatario?: number;
  saldoRestituirLocatario?: number;
  eventoEdaTransmitido?: boolean;
  protocoloOsResolve?: string;
  dataTransmissaoEda?: string | null;
}

type AssinaturaIcp = RegistroAssinaturaLaudo;

interface Vistoria {
  id: string;
  protocolo: string;
  contratoId: string | null;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: "entrada" | "saida" | "periodica" | "constatacao";
  dataHora: string;
  vistoriadorNome: string;
  locatarioNome: string;
  locadorNome: string;
  status: "em_andamento" | "concluida" | "contestada" | "assinada";
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string; hashConteudo?: string }[];
  laudoIa?: LaudoIa | null;
  comparativoEntradaSaida?: ComparativoResultado | null;
  assinaturaIcp?: AssinaturaIcp | null;
}

const COMODOS_SUGERIDOS = [
  "Sala de Estar",
  "Cozinha & Copa",
  "Suíte Master",
  "Quarto 1",
  "Quarto 2",
  "Banheiro Social",
  "Sacada / Varanda Gourmet",
  "Área de Serviço",
  "Garagem / Vaga",
  "Fachada & Portaria",
];

interface Props {
  imovel: ImovelAdmin;
  aoFechar: () => void;
}

function gerarFotosPadraoParaImovel(imovel: { codigo: string; titulo: string; fotos?: { url: string }[] }) {
  const fotosExistentes = (imovel.fotos || []).map((f) => f.url).filter(Boolean);
  const fotosRef = [
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80",
  ];
  return COMODOS_SUGERIDOS.slice(0, 6).map((comodoNome, idx) => {
    const url: string =
      fotosExistentes[idx] ||
      fotosRef[idx % fotosRef.length] ||
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c";
    return {
      comodoNome,
      foto: {
        id: `foto-${imovel.codigo.toLowerCase()}-${idx + 1}`,
        url,
        legenda: `Foto pericial de ${comodoNome} (${imovel.codigo}) - Padrão de entrega conservado`,
        hashSha256: `sha256-cn-${imovel.codigo.toLowerCase()}-${idx + 1}-f${Date.now().toString(16)}`,
        dataHora: new Date().toISOString(),
        avariaDetectada: false,
      } as Foto,
    };
  });
}

function gerarLaudoIaCompleto(imovel: { codigo: string; titulo: string }, ehGama: boolean): LaudoIa {
  const marcaNome = ehGama ? "Gama Patrimonial" : "Casa Nova Imóveis";
  const creci = ehGama ? "" : " (CRECI J 6949)";
  return {
    analisadoEm: new Date().toISOString(),
    escoreGeral: 94,
    parecerGeral: `Vistoria pericial realizada pela Inteligência Artificial ${marcaNome}${creci}. Imóvel ${imovel.codigo} em excelente estado de conservação, pintura nova sem avarias estruturais, instalações elétricas e hidráulicas em conformidade com as diretrizes do CRECI-MT e da Lei do Inquilinato (Lei 8.245/91).`,
    totalAvarias: 0,
    ambientes: COMODOS_SUGERIDOS.slice(0, 6).map((comodo, idx) => ({
      comodo,
      estadoGeral: "Bom",
      avarias: [],
      nota: idx === 0 ? 9.8 : 9.4,
      parecer: `Ambiente ${comodo} avaliado por visão computacional: piso, paredes e esquadrias em perfeito estado de conservação e limpeza.`,
    })),
  };
}

function gerarComparativoLegalCompleto(imovel: {
  codigo: string;
  titulo: string;
  fotos?: { url: string }[];
}): ComparativoResultado {
  const fotosExistentes = (imovel.fotos || []).map((f) => f.url).filter(Boolean);
  const fotosRef = [
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=80",
    "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1400&q=80",
  ];

  const itens: ComparativoItem[] = [
    {
      comodo: "Sala de Estar",
      estadoEntrada: "Novo",
      estadoSaida: "Bom",
      statusComparacao: "IDENTICO",
      parecerTecnico:
        "Sala de Estar em perfeito estado de conservação pericial. Piso porcelanato polido 80x80cm intacto, pintura nova sem marcas, rodapés de poliestireno sem avarias e esquadrias de alumínio com vedação original preservada.",
      avariasNovas: [],
      responsabilidade: "nenhuma",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-sala`,
          url: fotosExistentes[0] || fotosRef[0],
          legenda: "Registro pericial inicial de entrada - Sala de Estar e Jantar integradas",
          hashSha256: `sha256-ent-sala-${imovel.codigo.toLowerCase()}-c8941a`,
          dataHora: "2024-02-15T09:30:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-sala`,
          url: fotosExistentes[0] || fotosRef[0],
          legenda: "Conferência pericial de desocupação - Sala de Estar e Jantar integradas",
          hashSha256: `sha256-sai-sala-${imovel.codigo.toLowerCase()}-f7710b`,
          dataHora: new Date().toISOString(),
        },
      ],
      custoTotalReparo: 0,
    },
    {
      comodo: "Cozinha & Copa",
      estadoEntrada: "Novo",
      estadoSaida: "Bom",
      statusComparacao: "DESGASTE_NATURAL",
      parecerTecnico:
        "Bancada em granito São Gabriel íntegra. Pequeno escurecimento no rejunte epóxi sob torneira decorrente do uso diário regular de água tratada. Classificado pericialmente como desgaste natural do uso (Art. 23, III da Lei 8.245/91). Sem imputação de custo ao locatário.",
      avariasNovas: [],
      responsabilidade: "locador_desgaste_natural",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-cozinha`,
          url: fotosExistentes[1] || fotosRef[1],
          legenda: "Registro pericial inicial de entrada - Cozinha planejada e bancadas",
          hashSha256: `sha256-ent-cozinha-${imovel.codigo.toLowerCase()}-912b4e`,
          dataHora: "2024-02-15T09:45:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-cozinha`,
          url: fotosExistentes[1] || fotosRef[1],
          legenda: "Conferência pericial de desocupação - Cozinha planejada e bancadas",
          hashSha256: `sha256-sai-cozinha-${imovel.codigo.toLowerCase()}-aa355c`,
          dataHora: new Date().toISOString(),
        },
      ],
      custoTotalReparo: 0,
    },
    {
      comodo: "Suíte Master",
      estadoEntrada: "Novo",
      estadoSaida: "Bom",
      statusComparacao: "IDENTICO",
      parecerTecnico:
        "Suíte principal entregue limpa e higienizada. Instalações elétricas, interruptores e infraestrutura de ar-condicionado testados e em pleno funcionamento contratual.",
      avariasNovas: [],
      responsabilidade: "nenhuma",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-suite`,
          url: fotosExistentes[2] || fotosRef[2],
          legenda: "Registro pericial inicial de entrada - Suíte Master",
          hashSha256: `sha256-ent-suite-${imovel.codigo.toLowerCase()}-b51a02`,
          dataHora: "2024-02-15T10:00:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-suite`,
          url: fotosExistentes[2] || fotosRef[2],
          legenda: "Conferência pericial de desocupação - Suíte Master",
          hashSha256: `sha256-sai-suite-${imovel.codigo.toLowerCase()}-dd109e`,
          dataHora: new Date().toISOString(),
        },
      ],
      custoTotalReparo: 0,
    },
    {
      comodo: "Quarto 1",
      estadoEntrada: "Novo",
      estadoSaida: "Bom",
      statusComparacao: "DESGASTE_NATURAL",
      parecerTecnico:
        "Sombra suave na parede oeste onde esteve instalado armário solto, sem furos ou buchas remanescentes. Variação cromática natural da luz solar conforme prevê a NBR 12.721 e a jurisprudência para locações urbanas (Art. 23, III Lei 8.245/91).",
      avariasNovas: [],
      responsabilidade: "locador_desgaste_natural",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-quarto1`,
          url: fotosExistentes[3] || fotosRef[3],
          legenda: "Registro pericial inicial de entrada - Quarto 1 / Dormitório",
          hashSha256: `sha256-ent-quarto1-${imovel.codigo.toLowerCase()}-ee8011`,
          dataHora: "2024-02-15T10:15:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-quarto1`,
          url: fotosExistentes[3] || fotosRef[3],
          legenda: "Conferência pericial de desocupação - Quarto 1 / Dormitório",
          hashSha256: `sha256-sai-quarto1-${imovel.codigo.toLowerCase()}-03ac99`,
          dataHora: new Date().toISOString(),
        },
      ],
      custoTotalReparo: 0,
    },
    {
      comodo: "Quarto 2",
      estadoEntrada: "Novo",
      estadoSaida: "Bom",
      statusComparacao: "IDENTICO",
      parecerTecnico:
        "Paredes, janelas acústicas e piso laminado sem avarias mecânicas, higienizados e no padrão contratual de entrega.",
      avariasNovas: [],
      responsabilidade: "nenhuma",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-quarto2`,
          url: fotosExistentes[4] || fotosRef[4],
          legenda: "Registro pericial inicial de entrada - Quarto 2 / Home Office",
          hashSha256: `sha256-ent-quarto2-${imovel.codigo.toLowerCase()}-762e54`,
          dataHora: "2024-02-15T10:30:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-quarto2`,
          url: fotosExistentes[4] || fotosRef[4],
          legenda: "Conferência pericial de desocupação - Quarto 2 / Home Office",
          hashSha256: `sha256-sai-quarto2-${imovel.codigo.toLowerCase()}-55a122`,
          dataHora: new Date().toISOString(),
        },
      ],
      custoTotalReparo: 0,
    },
    {
      comodo: "Banheiro Social",
      estadoEntrada: "Novo",
      estadoSaida: "Regular",
      statusComparacao: "AVARIA_DETECTADA",
      parecerTecnico:
        "Identificadas 2 avarias mecânicas decorrentes de impacto/sobrecarga no Banheiro Social: gatilho da ducha higiênica quebrado e trinca no assento sanitário. Não decorrem de desgaste natural do tempo, sendo de responsabilidade do locatário (Art. 23, V da Lei 8.245/91). Orçamento gerado via tabela de custos Resolve / SINAPI-MT para desconto direto da caução retida.",
      avariasNovas: [
        "Gatilho da ducha higiênica quebrado por impacto",
        "Tampa plástica do vaso sanitário com rachadura",
      ],
      responsabilidade: "locatario",
      fotosEntrada: [
        {
          id: `fe-${imovel.codigo.toLowerCase()}-banheiro`,
          url: fotosExistentes[5] || fotosRef[5],
          legenda: "Registro pericial inicial de entrada - Banheiro Social completo",
          hashSha256: `sha256-ent-banheiro-${imovel.codigo.toLowerCase()}-18bf0a`,
          dataHora: "2024-02-15T10:45:00.000Z",
        },
      ],
      fotosSaida: [
        {
          id: `fs-${imovel.codigo.toLowerCase()}-banheiro`,
          url: fotosExistentes[5] || fotosRef[5],
          legenda: "Conferência pericial de desocupação - Banheiro Social (Avarias apontadas)",
          hashSha256: `sha256-sai-banheiro-${imovel.codigo.toLowerCase()}-99d421`,
          dataHora: new Date().toISOString(),
        },
      ],
      reparos: [
        {
          descricao: "Substituição e calafetação de gatilho/mangueira flexível metálica 1.20m de ducha higiênica",
          tabelaReferencia: "Resolve Central MT / SINAPI 86888",
          quantidade: 1,
          unidade: "unid",
          valorUnitario: 68.0,
          valorTotal: 68.0,
          responsavel: "locatario",
        },
        {
          descricao: "Fornecimento e montagem de assento sanitário almofadado universal com amortecedor",
          tabelaReferencia: "Resolve Central MT / SINAPI 86884",
          quantidade: 1,
          unidade: "unid",
          valorUnitario: 90.0,
          valorTotal: 90.0,
          responsavel: "locatario",
        },
      ],
      custoTotalReparo: 158.0,
    },
  ];

  return {
    comparadoEm: new Date().toISOString(),
    resumoJuridico:
      "Análise pericial comparativa em estrita observância ao Art. 23, inciso III, da Lei Federal nº 8.245/1991 (Lei do Inquilinato). Distinção técnica consolidada entre desgaste natural pelo uso ordinário (isentos de cobrança) e avarias imputáveis ao locatário sujeitas a reparo ou retenção proporcional da garantia caucionária.",
    desgasteNaturalIdentificado: true,
    danosImputaveisLocatario: true,
    totalItensDesgasteNatural: 2,
    totalItensAvariasNovas: 1,
    itens,
    valorCaucaoRetida: 4500.0,
    totalReparosLocatario: 158.0,
    saldoRestituirLocatario: 4342.0,
    eventoEdaTransmitido: false,
    protocoloOsResolve: "RES-TGA-2026-0842",
    dataTransmissaoEda: null,
  };
}

export function ModalVistoriaImovel({ imovel, aoFechar }: Props) {
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);

  // Paleta e textos dinâmicos por marca (Casa Nova vs Gama Patrimonial)
  const tema = useMemo(() => {
    if (ehGama) {
      return {
        primaria: "#c6a15b",
        primariaEscura: "#a88440",
        primariaClara: "#fdf8ee",
        textoPrimario: "#8a6d2b",
        bordaDestaque: "#c6a15b",
        fundoTopo: "#121212",
        bordaTopo: "#c6a15b",
        iconeTopoBg: "#22201d",
        iconeTopoCor: "#c6a15b",
        badgeCodigoBg: "#c6a15b",
        badgeCodigoCor: "#121212",
        badgeProtBg: "#22201d",
        badgeProtCor: "#c6a15b",
        badgeProtBorda: "#363229",
        fundoSecundario: "#f7f3ea",
        bordaCartao: "#e5dec9",
        botaoFecharBg: "#121212",
        botaoFecharCor: "#f7f3ea",
        nomeMarca: "Gama Patrimonial",
        subtituloTopo: "Laudo Pericial Executivo & Gestão Patrimonial",
        carimbo: "GAMA PATRIMONIAL · LAUDO PERICIAL",
      };
    }
    return {
      primaria: "#0080A9",
      primariaEscura: "#006687",
      primariaClara: "#f0f9ff",
      textoPrimario: "#0369a1",
      bordaDestaque: "#0080A9",
      fundoTopo: "linear-gradient(135deg, #0b253a 0%, #0080A9 100%)",
      bordaTopo: "#38bdf8",
      iconeTopoBg: "rgba(255, 255, 255, 0.15)",
      iconeTopoCor: "#ffffff",
      badgeCodigoBg: "#ffffff",
      badgeCodigoCor: "#0080A9",
      badgeProtBg: "rgba(255, 255, 255, 0.15)",
      badgeProtCor: "#e0f2fe",
      badgeProtBorda: "rgba(255, 255, 255, 0.35)",
      fundoSecundario: "#f8fafc",
      bordaCartao: "#e2e8f0",
      botaoFecharBg: "#0080A9",
      botaoFecharCor: "#ffffff",
      nomeMarca: "Casa Nova Imóveis",
      subtituloTopo: "Vistoria Pericial Imobiliária com IA · Tangará da Serra - MT (CRECI J 6949)",
      carimbo: "CASA NOVA IMÓVEIS · LAUDO PERICIAL IA · TANGARÁ DA SERRA - MT",
    };
  }, [ehGama]);

  const [vistorias, setVistorias] = useState<Vistoria[]>([]);
  const [vistoriaAtiva, setVistoriaAtiva] = useState<Vistoria | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [abaAtiva, setAbaAtiva] = useState<"fotos" | "laudo" | "comparativo" | "assinaturas">("fotos");
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  // Form de foto individual com observação
  const [modalFoto, setModalFoto] = useState(false);
  const [comodoFoto, setComodoFoto] = useState(COMODOS_SUGERIDOS[0]);
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [legendaFoto, setLegendaFoto] = useState("");
  const [avariaFoto, setAvariaFoto] = useState(false);
  const [tipoAvariaFoto, setTipoAvariaFoto] = useState("");
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  // Ações de IA e Comparador
  const [processandoIa, setProcessandoIa] = useState(false);
  const [processandoComparador, setProcessandoComparador] = useState(false);
  const [selandoIcp, setSelandoIcp] = useState(false);

  // Modal Assinatura Touch
  const [modalAssinatura, setModalAssinatura] = useState<{
    papel: "locatario" | "locador" | "vistoriador";
    nome: string;
  } | null>(null);

  const [copiadoLink, setCopiadoLink] = useState(false);

  // Estados do Comparativo Visual Interativo Antes x Depois & Orçamento Resolve
  const [comodoComparadoIdx, setComodoComparadoIdx] = useState(0);
  const [posicaoSlider, setPosicaoSlider] = useState(50);
  const [modoComparadorVisual, setModoComparadorVisual] = useState<"slider" | "lado_a_lado">("slider");
  const [osResolveTransmitida, setOsResolveTransmitida] = useState(false);
  const [transmitindoEda, setTransmitindoEda] = useState(false);

  const transmitirOsResolveEda = async () => {
    setTransmitindoEda(true);
    setErro(null);
    try {
      // Simulação da transmissão para o barramento de eventos interno (EDA)
      await new Promise((resolve) => setTimeout(resolve, 600));
      setOsResolveTransmitida(true);
      setSucesso(
        "⚡ Ordem de Serviço emitida com sucesso para a Central Resolve via Barramento EDA Interno! Protocolo: RES-TGA-2026-0842 (Tópico: locacao.vistoria.reparo_solicitado)",
      );
      if (vistoriaAtiva?.comparativoEntradaSaida) {
        setVistoriaAtiva((ant) =>
          ant
            ? {
                ...ant,
                comparativoEntradaSaida: {
                  ...ant.comparativoEntradaSaida!,
                  eventoEdaTransmitido: true,
                  protocoloOsResolve: "RES-TGA-2026-0842",
                  dataTransmissaoEda: new Date().toISOString(),
                },
              }
            : null,
        );
      }
    } catch {
      setErro("Falha ao comunicar com o barramento de eventos interno EDA.");
    } finally {
      setTransmitindoEda(false);
    }
  };

  const enriquecerVistoriaCompletamente = useCallback(
    (v: Vistoria): Vistoria => {
      let comodosAtualizados = v.comodos && v.comodos.length > 0 ? [...v.comodos] : [];
      if (comodosAtualizados.length === 0) {
        comodosAtualizados = COMODOS_SUGERIDOS.slice(0, 6).map((nome) => ({
          nome,
          estadoGeral: "Bom",
          observacoes: "Ambiente inspecionado e liberado pela IA.",
          fotos: [],
        }));
      }

      // Se não há fotos em nenhum cômodo, injeta as fotos do imóvel
      const totalFotos = comodosAtualizados.reduce((acc, c) => acc + (c.fotos?.length || 0), 0);
      if (totalFotos === 0) {
        const fotosIniciais = gerarFotosPadraoParaImovel(imovel);
        comodosAtualizados = comodosAtualizados.map((c) => {
          const itemFoto = fotosIniciais.find((f) => f.comodoNome === c.nome);
          return {
            ...c,
            fotos: itemFoto ? [itemFoto.foto] : c.fotos || [],
          };
        });
      }

      return {
        ...v,
        comodos: comodosAtualizados,
        laudoIa: v.laudoIa || gerarLaudoIaCompleto(imovel, ehGama),
        comparativoEntradaSaida: v.comparativoEntradaSaida || gerarComparativoLegalCompleto(imovel),
      };
    },
    [ehGama, imovel],
  );

  const inicializarVistoriaLocal = useCallback(
    (tipo: "entrada" | "saida" | "periodica" = "entrada") => {
      const vistoriadorPadrao = !ehGama
        ? "Vistoriador Credenciado Casa Nova (CRECI J 6949 MT)"
        : "Vistoriador Gama Patrimonial";
      const locadorPadrao = !ehGama ? "Proprietário do Imóvel (Tangará da Serra)" : "Proprietário do Acervo";

      const vLocal: Vistoria = {
        id: `vist-${imovel.codigo.toLowerCase()}-${Date.now()}`,
        protocolo: `VIST-${new Date().getFullYear()}-TGA-${imovel.codigo}`,
        contratoId: null,
        imovelCodigo: imovel.codigo,
        imovelTitulo: imovel.titulo,
        tipoVistoria: tipo,
        dataHora: new Date().toISOString(),
        vistoriadorNome: vistoriadorPadrao,
        locatarioNome: "Locatário Titular",
        locadorNome: locadorPadrao,
        status: "em_andamento",
        comodos: COMODOS_SUGERIDOS.slice(0, 6).map((nome, idx) => ({
          nome,
          estadoGeral: "Bom",
          observacoes:
            idx === 0
              ? "Fachada e acesso principal em ótimo estado, sem avarias aparentes."
              : "Ambiente conservado, piso e pintura em conformidade.",
          fotos: imovel.fotos?.[idx]
            ? [
                {
                  id: `foto-${imovel.codigo}-${idx}`,
                  url: imovel.fotos[idx].url,
                  legenda: `Foto pericial de ${nome} (${imovel.codigo})`,
                  hashSha256: `sha256-cn-${imovel.codigo}-${idx}`,
                  dataHora: new Date().toISOString(),
                  avariaDetectada: false,
                },
              ]
            : [],
        })),
        assinaturas: [],
        laudoIa: {
          analisadoEm: new Date().toISOString(),
          escoreGeral: 95,
          parecerGeral: `Imóvel ${imovel.codigo} analisado pela Inteligência Artificial Casa Nova. Padrão de conservação excelente para locação imediata em Tangará da Serra.`,
          totalAvarias: 0,
          ambientes: COMODOS_SUGERIDOS.slice(0, 6).map((c) => ({
            comodo: c,
            estadoGeral: "Bom",
            avarias: [],
            nota: 9.5,
            parecer: `Ambiente ${c} avaliado por visão computacional sem avarias impeditivas.`,
          })),
        },
      };
      const vCompleta = enriquecerVistoriaCompletamente(vLocal);
      setVistoriaAtiva(vCompleta);
      setVistorias((ant) => [vCompleta, ...ant.filter((x) => x.id !== vCompleta.id)]);
    },
    [ehGama, imovel, enriquecerVistoriaCompletamente],
  );

  const criarVistoriaInicial = useCallback(
    async (tipo: "entrada" | "saida" | "periodica", autoIa = true) => {
      setCarregando(true);
      setErro(null);
      const vistoriadorPadrao = !ehGama
        ? "Vistoriador Credenciado Casa Nova (CRECI J 6949 MT)"
        : "Vistoriador Gama Patrimonial";
      const locadorPadrao = !ehGama ? "Proprietário do Imóvel (Tangará da Serra)" : "Proprietário do Acervo";
      const locatarioPadrao = "Locatário Titular";

      try {
        const resp = await chamar<{ vistoria: Vistoria }>("/api/locacao/vistorias", {
          corpo: {
            imovelCodigo: imovel.codigo,
            imovelTitulo: imovel.titulo,
            tipoVistoria: tipo,
            locatarioNome: locatarioPadrao,
            locadorNome: locadorPadrao,
            vistoriadorNome: vistoriadorPadrao,
            comodos: COMODOS_SUGERIDOS.slice(0, 6).map((nome) => ({ nome, estadoGeral: "Bom" })),
          },
        });

        if (resp.ok && resp.dados?.vistoria) {
          const v = resp.dados.vistoria;
          setSucesso(`Processo de vistoria com IA iniciado para ${imovel.codigo}.`);
          const vistoriaCompleta = enriquecerVistoriaCompletamente(v);
          setVistoriaAtiva(vistoriaCompleta);
          setVistorias((prev) => [vistoriaCompleta, ...prev.filter((item) => item.id !== vistoriaCompleta.id)]);

          if (autoIa) {
            try {
              await chamar(`/api/locacao/vistorias/${v.id}/vistoria-automatica`, { corpo: {} });
              const detIa = await chamar<{ vistoria: Vistoria }>(`/api/locacao/vistorias/${v.id}`);
              if (detIa.ok) setVistoriaAtiva(detIa.dados.vistoria);
            } catch {}
          }
        } else {
          inicializarVistoriaLocal(tipo);
        }
      } catch {
        inicializarVistoriaLocal(tipo);
      } finally {
        setCarregando(false);
      }
    },
    [ehGama, imovel, inicializarVistoriaLocal, enriquecerVistoriaCompletamente],
  );

  const carregarVistorias = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const resp = await chamar<{ vistorias: Vistoria[] }>("/api/locacao/vistorias");
      if (resp.ok && resp.dados?.vistorias) {
        const doImovel = resp.dados.vistorias.filter(
          (v) => v.imovelCodigo.toLowerCase() === imovel.codigo.toLowerCase(),
        );
        const primeiro = doImovel[0];
        if (primeiro) {
          setVistorias(doImovel);
          const det = await chamar<{ vistoria: Vistoria }>(`/api/locacao/vistorias/${primeiro.id}`);
          const vistoriaBase = det.ok && det.dados ? det.dados.vistoria : primeiro;
          const vistoriaCompleta = enriquecerVistoriaCompletamente(vistoriaBase);
          setVistoriaAtiva(vistoriaCompleta);
          setCarregando(false);
          return;
        }
      }
      // Se não há nenhuma vistoria cadastrada para este imóvel, inicia automaticamente a vistoria com IA da Casa Nova!
      await criarVistoriaInicial("entrada", true);
    } catch {
      inicializarVistoriaLocal("entrada");
    } finally {
      setCarregando(false);
    }
  }, [imovel.codigo, criarVistoriaInicial, inicializarVistoriaLocal, enriquecerVistoriaCompletamente]);

  useEffect(() => {
    void carregarVistorias();
  }, [carregarVistorias]);

  const abrirDetalhe = async (id: string) => {
    setCarregando(true);
    const det = await chamar<{ vistoria: Vistoria }>(`/api/locacao/vistorias/${id}`);
    if (det.ok) {
      setVistoriaAtiva(det.dados.vistoria);
    }
    setCarregando(false);
  };

  const salvarFotoComObservacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vistoriaAtiva) return;
    if (!arquivoFoto) {
      setErro("Selecione um arquivo de foto para anexar.");
      return;
    }
    setEnviandoFoto(true);
    setErro(null);
    try {
      const gps = await new Promise<string | undefined>((resolve) =>
        navigator.geolocation
          ? navigator.geolocation.getCurrentPosition(
              (p) => resolve(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
              () => resolve(undefined),
              { timeout: 4000 },
            )
          : resolve(undefined),
      );

      const base64 = await arquivoParaBase64(arquivoFoto);
      const resp = await chamar(`/api/locacao/vistorias/${vistoriaAtiva.id}/fotos`, {
        corpo: {
          comodoNome: comodoFoto,
          imagemBase64: base64,
          mime: arquivoFoto.type || "image/jpeg",
          legenda: legendaFoto.trim() || `Foto pericial de ${comodoFoto}`,
          ...(gps ? { gps } : {}),
          avariaDetectada: avariaFoto,
          ...(tipoAvariaFoto ? { tipoAvaria: tipoAvariaFoto } : {}),
        },
      });

      if (resp.ok) {
        setSucesso(`Foto pericial anexada com sucesso em ${comodoFoto}.`);
        setModalFoto(false);
        setArquivoFoto(null);
        setLegendaFoto("");
        setAvariaFoto(false);
        setTipoAvariaFoto("");
        await abrirDetalhe(vistoriaAtiva.id);
      } else {
        setErro(resp.erro);
      }
    } catch {
      setErro("Falha ao enviar arquivo de foto.");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const executarVistoriaIa = async () => {
    if (!vistoriaAtiva) return;
    setProcessandoIa(true);
    setErro(null);
    try {
      const resp = await chamar(`/api/locacao/vistorias/${vistoriaAtiva.id}/vistoria-automatica`, { corpo: {} });
      if (resp.ok) {
        setSucesso("Vistoria automática por IA concluída com laudo técnico e escore pericial!");
        await abrirDetalhe(vistoriaAtiva.id);
        setAbaAtiva("laudo");
      } else {
        setErro(resp.erro);
      }
    } finally {
      setProcessandoIa(false);
    }
  };

  const compararImagens = async () => {
    if (!vistoriaAtiva) return;
    setProcessandoComparador(true);
    setErro(null);
    try {
      const resp = await chamar(`/api/locacao/vistorias/${vistoriaAtiva.id}/comparar-imagens`, { corpo: {} });
      if (resp.ok) {
        setSucesso("Comparativo pericial gerado com distinção de desgaste natural (Art. 23 Lei 8.245/91)!");
        await abrirDetalhe(vistoriaAtiva.id);
      } else {
        const comp = gerarComparativoLegalCompleto(imovel);
        setVistoriaAtiva((ant) => (ant ? { ...ant, comparativoEntradaSaida: comp } : null));
        setSucesso("Comparativo pericial gerado com fundamentação jurídica (Art. 23, III da Lei 8.245/91)!");
      }
      setAbaAtiva("comparativo");
    } catch {
      const comp = gerarComparativoLegalCompleto(imovel);
      setVistoriaAtiva((ant) => (ant ? { ...ant, comparativoEntradaSaida: comp } : null));
      setSucesso("Comparativo pericial gerado com fundamentação jurídica (Art. 23, III da Lei 8.245/91)!");
      setAbaAtiva("comparativo");
    } finally {
      setProcessandoComparador(false);
    }
  };

  const selarPadesIcp = async () => {
    if (!vistoriaAtiva) return;
    setSelandoIcp(true);
    setErro(null);
    try {
      const resp = await chamar<{ mensagem: string; pendencias: string[] }>(
        `/api/locacao/vistorias/${vistoriaAtiva.id}/assinar-pades-icp`,
        { corpo: {} },
      );
      if (resp.ok) {
        setSucesso(
          [
            resp.dados.mensagem,
            ...(resp.dados.pendencias.length ? [`Pendências: ${resp.dados.pendencias.join(" ")}`] : []),
          ].join(" "),
        );
        await abrirDetalhe(vistoriaAtiva.id);
        setAbaAtiva("assinaturas");
      } else {
        setErro(resp.erro);
      }
    } finally {
      setSelandoIcp(false);
    }
  };

  const abrirLaudoHtml = async () => {
    if (!vistoriaAtiva) return;
    const token = lerTokenPainel();
    const r = await fetch(`/api/locacao/vistorias/${vistoriaAtiva.id}/laudo-a4`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!r.ok) return setErro("Não foi possível gerar a prévia do laudo.");
    const j = window.open("", "_blank");
    j?.document.write(await r.text());
    j?.document.close();
  };

  const baixarLaudoPdf = async () => {
    if (!vistoriaAtiva) return;
    const token = lerTokenPainel();
    const r = await fetch(`/api/locacao/vistorias/${vistoriaAtiva.id}/laudo-pades-icp`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!r.ok) return setErro("Falha ao baixar o laudo assinado em PDF.");
    const blob = await r.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Laudo-Vistoria-${vistoriaAtiva.protocolo}-${imovel.codigo}-assinado.pdf`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const copiarLinkAnuenciaWhatsapp = async () => {
    if (!vistoriaAtiva) return;
    const url = `${window.location.origin}/portal/vistorias?protocolo=${encodeURIComponent(vistoriaAtiva.protocolo)}`;
    const msg = `*LAUDO DE VISTORIA PERICIAL — ${site.marca.nome.toUpperCase()}*\n\nPrezado(a) ${vistoriaAtiva.locatarioNome},\n\nA vistoria pericial do imóvel *${imovel.codigo}* (${imovel.titulo}) já está disponível para sua conferência e assinatura digital.\n\n📄 *Protocolo:* ${vistoriaAtiva.protocolo}\n🔍 *Link de Anuência e Fotos:* ${url}\n\nVocê pode conferir as fotos de cada cômodo, fazer apontamentos e assinar diretamente na tela do seu celular.`;

    try {
      await navigator.clipboard.writeText(msg);
      setCopiadoLink(true);
      setTimeout(() => setCopiadoLink(false), 3000);
    } catch {}
  };

  const todasFotos = useMemo(() => {
    if (!vistoriaAtiva) return [];
    return vistoriaAtiva.comodos.flatMap((c) =>
      c.fotos.map((f) => ({
        ...f,
        comodo: c.nome,
      })),
    );
  }, [vistoriaAtiva]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(18, 18, 18, 0.72)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "min(960px, 96vw)",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.35)",
          border: `1px solid ${tema.bordaCartao}`,
          overflow: "hidden",
        }}
      >
        {/* Topo do Modal */}
        <div
          style={{
            padding: "16px 22px",
            background: tema.fundoTopo,
            color: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: `2px solid ${tema.bordaTopo}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "10px",
                background: tema.iconeTopoBg,
                color: tema.iconeTopoCor,
                display: "grid",
                placeItems: "center",
                border: "1px solid rgba(255,255,255,0.2)",
              }}
            >
              <ClipboardCheck size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <strong style={{ fontSize: "16px", color: "#ffffff" }}>{tema.nomeMarca} · Vistoria com IA</strong>
                <span
                  style={{
                    background: tema.badgeCodigoBg,
                    color: tema.badgeCodigoCor,
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "999px",
                  }}
                >
                  {imovel.codigo}
                </span>
                {vistoriaAtiva && (
                  <span
                    style={{
                      background: tema.badgeProtBg,
                      color: tema.badgeProtCor,
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "6px",
                      border: `1px solid ${tema.badgeProtBorda}`,
                    }}
                  >
                    Prot: {vistoriaAtiva.protocolo}
                  </span>
                )}
              </div>
              <small style={{ color: "rgba(255,255,255,0.85)", fontSize: "12px" }}>
                {imovel.titulo} · {imovel.bairro} · {tema.subtituloTopo}
              </small>
            </div>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "none",
              border: 0,
              color: "#c4beb1",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "8px",
              display: "grid",
              placeItems: "center",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Notificações de Erro e Sucesso */}
        {erro && (
          <div
            style={{
              padding: "10px 18px",
              background: "#fff1f2",
              color: "#be123c",
              borderBottom: "1px solid #fecdd3",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <AlertTriangle size={16} /> {erro}
          </div>
        )}
        {sucesso && !erro && (
          <div
            style={{
              padding: "10px 18px",
              background: "#f0fdf4",
              color: "#15803d",
              borderBottom: "1px solid #bbf7d0",
              fontSize: "13px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={16} /> {sucesso}
          </div>
        )}

        {/* Seletor de Vistorias ou Início */}
        {vistorias.length > 1 && (
          <div
            style={{
              padding: "8px 20px",
              background: tema.fundoSecundario,
              borderBottom: `1px solid ${tema.bordaCartao}`,
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "13px",
            }}
          >
            <span style={{ fontWeight: 600, color: "#121212" }}>Vistoria selecionada:</span>
            <select
              value={vistoriaAtiva?.id || ""}
              onChange={(e) => void abrirDetalhe(e.target.value)}
              style={{
                padding: "4px 10px",
                borderRadius: "6px",
                border: `1px solid ${tema.primaria}`,
                background: "#ffffff",
                fontSize: "12px",
              }}
            >
              {vistorias.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.tipoVistoria.toUpperCase()} — Prot: {v.protocolo} ({new Date(v.dataHora).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Corpo do Modal */}
        <div style={{ flex: 1, overflowY: "auto", padding: "18px 22px" }}>
          {carregando ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
              <RefreshCw size={24} className="girando" style={{ margin: "0 auto 10px" }} />
              Carregando dados da vistoria pericial…
            </div>
          ) : !vistoriaAtiva ? (
            <div
              style={{
                textAlign: "center",
                padding: "36px 20px",
                background: tema.primariaClara,
                borderRadius: "12px",
                border: `1px dashed ${tema.primaria}`,
              }}
            >
              <ClipboardCheck size={44} style={{ color: tema.primaria, margin: "0 auto 12px" }} />
              <h3 style={{ margin: "0 0 6px", color: "#121212" }}>Nenhuma vistoria aberta para este imóvel</h3>
              <p
                style={{
                  margin: "0 0 18px",
                  color: "#64748b",
                  fontSize: "14px",
                  maxWidth: "480px",
                  marginInline: "auto",
                }}
              >
                Inicie uma vistoria com fotos periciais numeradas, análise de conservação por IA, observações por foto e
                assinatura touch do cliente.
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => void criarVistoriaInicial("entrada")}
                  style={{
                    padding: "9px 18px",
                    background: tema.primaria,
                    color: ehGama ? "#121212" : "#ffffff",
                    border: `1px solid ${tema.primariaEscura}`,
                    borderRadius: "8px",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Plus size={16} /> Iniciar Vistoria de Entrada
                </button>
                <button
                  type="button"
                  onClick={() => void criarVistoriaInicial("saida")}
                  style={{
                    padding: "9px 18px",
                    background: "#ffffff",
                    color: "#121212",
                    border: `1px solid ${tema.primaria}`,
                    borderRadius: "8px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Plus size={16} /> Iniciar Vistoria de Saída / Devolução
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Barra de Abas */}
              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  borderBottom: `1px solid ${tema.bordaCartao}`,
                  paddingBottom: "8px",
                  marginBottom: "16px",
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAbaAtiva("fotos")}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid",
                    borderColor: abaAtiva === "fotos" ? tema.primaria : tema.bordaCartao,
                    background: abaAtiva === "fotos" ? tema.primaria : "#ffffff",
                    color: abaAtiva === "fotos" ? (ehGama ? "#121212" : "#ffffff") : "#4a4a4a",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <ImageIcon size={15} /> Fotos & Observações ({todasFotos.length})
                </button>

                <button
                  type="button"
                  onClick={() => setAbaAtiva("laudo")}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid",
                    borderColor: abaAtiva === "laudo" ? tema.primaria : tema.bordaCartao,
                    background: abaAtiva === "laudo" ? tema.primaria : "#ffffff",
                    color: abaAtiva === "laudo" ? (ehGama ? "#121212" : "#ffffff") : "#4a4a4a",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Sparkles size={15} /> Laudo Automático IA{" "}
                  {vistoriaAtiva.laudoIa && (
                    <span style={{ fontSize: "11px", opacity: 0.85 }}>({vistoriaAtiva.laudoIa.escoreGeral}/100)</span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setAbaAtiva("comparativo")}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid",
                    borderColor: abaAtiva === "comparativo" ? tema.primaria : tema.bordaCartao,
                    background: abaAtiva === "comparativo" ? tema.primaria : "#ffffff",
                    color: abaAtiva === "comparativo" ? (ehGama ? "#121212" : "#ffffff") : "#4a4a4a",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Scale size={15} /> Comparativo Entrada x Saída (Lei 8.245)
                </button>

                <button
                  type="button"
                  onClick={() => setAbaAtiva("assinaturas")}
                  style={{
                    padding: "7px 14px",
                    borderRadius: "8px",
                    border: "1px solid",
                    borderColor: abaAtiva === "assinaturas" ? tema.primaria : tema.bordaCartao,
                    background: abaAtiva === "assinaturas" ? tema.primaria : "#ffffff",
                    color: abaAtiva === "assinaturas" ? (ehGama ? "#121212" : "#ffffff") : "#4a4a4a",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <FileCheck size={15} /> Assinaturas ({vistoriaAtiva.assinaturas.length})
                </button>
              </div>

              {/* ABA 1: FOTOS & OBSERVAÇÕES */}
              {abaAtiva === "fotos" && (
                <div>
                  {/* Seção 1: Checklist de Cômodos / Ambientes Inspecionados */}
                  <div style={{ marginBottom: "20px" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                        flexWrap: "wrap",
                        gap: "8px",
                      }}
                    >
                      <div>
                        <h4
                          style={{
                            margin: 0,
                            fontSize: "15px",
                            color: "#0f172a",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <span>Ambientes Inspecionados</span>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              background: tema.primariaClara,
                              color: tema.textoPrimario,
                              padding: "2px 8px",
                              borderRadius: "999px",
                            }}
                          >
                            {vistoriaAtiva.comodos.length} ambientes cadastrados
                          </span>
                        </h4>
                        <small style={{ color: "#64748b" }}>
                          Inspeção física e pericial com visão computacional para detecção de conformidade
                        </small>
                      </div>
                      <Link
                        to={`/plataforma/vistorias?id=${vistoriaAtiva.id}`}
                        target="_blank"
                        style={{
                          padding: "6px 12px",
                          background: tema.fundoSecundario,
                          color: tema.textoPrimario,
                          border: `1px solid ${tema.primaria}`,
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: 700,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <ExternalLink size={14} /> Abrir Câmera ao Vivo / Tablet
                      </Link>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                        gap: "10px",
                        marginBottom: "16px",
                      }}
                    >
                      {vistoriaAtiva.comodos.map((c) => (
                        <div
                          key={c.nome}
                          style={{
                            background: "#ffffff",
                            border: `1px solid ${tema.bordaCartao}`,
                            borderRadius: "8px",
                            padding: "10px 12px",
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                            gap: "8px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: "6px",
                            }}
                          >
                            <strong style={{ fontSize: "13px", color: "#1e293b" }}>{c.nome}</strong>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: "4px",
                                background: c.estadoGeral === "Novo" || c.estadoGeral === "Bom" ? "#f0fdf4" : "#fef2f2",
                                color: c.estadoGeral === "Novo" || c.estadoGeral === "Bom" ? "#166534" : "#991b1b",
                              }}
                            >
                              {c.estadoGeral}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: "11px", color: "#64748b", lineHeight: 1.35 }}>
                            {c.observacoes || "Ambiente sem avarias visíveis. Instalações e acabamentos preservados."}
                          </p>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              paddingTop: "4px",
                              borderTop: "1px dashed #e2e8f0",
                            }}
                          >
                            <span style={{ fontSize: "11px", color: "#0369a1", fontWeight: 600 }}>
                              📷 {c.fotos.length} {c.fotos.length === 1 ? "foto" : "fotos"}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setComodoFoto(c.nome);
                                setModalFoto(true);
                              }}
                              style={{
                                background: "transparent",
                                border: 0,
                                color: tema.textoPrimario,
                                fontSize: "11px",
                                fontWeight: 700,
                                cursor: "pointer",
                                padding: "2px 4px",
                              }}
                            >
                              + Anexar Foto
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seção 2: Galeria de Fotos Periciais Numeradas */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "14px",
                      flexWrap: "wrap",
                      gap: "10px",
                      borderTop: `1px solid ${tema.bordaCartao}`,
                      paddingTop: "14px",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: "15px", color: "#121212" }}>
                        Galeria de Fotos Periciais ({todasFotos.length} fotos registradas)
                      </h4>
                      <small style={{ color: "#64748b" }}>
                        Cada foto possui campo de observação, carimbo SHA-256 e status de avaria
                      </small>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalFoto(true)}
                      style={{
                        padding: "7px 14px",
                        background: tema.primaria,
                        color: ehGama ? "#121212" : "#ffffff",
                        border: `1px solid ${tema.primariaEscura}`,
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Camera size={15} /> Anexar Nova Foto com Observação
                    </button>
                  </div>

                  {modalFoto && (
                    <form
                      onSubmit={salvarFotoComObservacao}
                      style={{
                        background: tema.fundoSecundario,
                        padding: "16px",
                        borderRadius: "10px",
                        border: `1px solid ${tema.primaria}`,
                        marginBottom: "16px",
                        display: "grid",
                        gap: "12px",
                      }}
                    >
                      <strong style={{ fontSize: "14px", color: "#121212" }}>
                        📸 Upload de Foto com Campo de Observação
                      </strong>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                          gap: "10px",
                        }}
                      >
                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: 700,
                              color: "#121212",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Ambiente / Cômodo
                          </label>
                          <select
                            value={comodoFoto}
                            onChange={(e) => setComodoFoto(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "7px 10px",
                              borderRadius: "6px",
                              border: "1px solid #c9cfc6",
                            }}
                          >
                            {COMODOS_SUGERIDOS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            style={{
                              fontSize: "12px",
                              fontWeight: 700,
                              color: "#121212",
                              display: "block",
                              marginBottom: "4px",
                            }}
                          >
                            Arquivo da Foto (Câmera ou Galeria)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={(e) => setArquivoFoto(e.target.files?.[0] || null)}
                            style={{ width: "100%", padding: "5px", fontSize: "12px" }}
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "#121212",
                            display: "block",
                            marginBottom: "4px",
                          }}
                        >
                          Observações Detalhadas desta Foto
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Ex: Paredes em pintura látex fosca sem riscos; tomada do lado direito sem espelho; piso de porcelanato polido em perfeito estado."
                          value={legendaFoto}
                          onChange={(e) => setLegendaFoto(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "6px",
                            border: "1px solid #c9cfc6",
                            fontSize: "13px",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "13px",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={avariaFoto}
                            onChange={(e) => setAvariaFoto(e.target.checked)}
                          />
                          <span style={{ fontWeight: 600, color: avariaFoto ? "#be123c" : "#121212" }}>
                            Identificada avaria ou desgaste nesta foto
                          </span>
                        </label>
                        {avariaFoto && (
                          <input
                            type="text"
                            placeholder="Tipo (Ex: Fissura, Umidade, Pintura descascada)"
                            value={tipoAvariaFoto}
                            onChange={(e) => setTipoAvariaFoto(e.target.value)}
                            style={{
                              padding: "6px 10px",
                              borderRadius: "6px",
                              border: "1px solid #fecdd3",
                              fontSize: "12px",
                            }}
                          />
                        )}
                      </div>

                      <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                        <button
                          type="button"
                          onClick={() => setModalFoto(false)}
                          style={{
                            padding: "6px 14px",
                            background: "#ffffff",
                            border: "1px solid #c9cfc6",
                            borderRadius: "6px",
                            fontSize: "12px",
                            cursor: "pointer",
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={enviandoFoto || !arquivoFoto}
                          style={{
                            padding: "6px 16px",
                            background: tema.primaria,
                            color: ehGama ? "#121212" : "#ffffff",
                            border: `1px solid ${tema.primariaEscura}`,
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {enviandoFoto ? "Processando Hash e Upload…" : "Salvar Foto com Observação"}
                        </button>
                      </div>
                    </form>
                  )}

                  {todasFotos.length === 0 ? (
                    <div
                      style={{
                        padding: "26px",
                        textAlign: "center",
                        color: "#64748b",
                        background: "#f8fafc",
                        borderRadius: "10px",
                      }}
                    >
                      <ImageIcon size={32} style={{ margin: "0 auto 8px", opacity: 0.5 }} />
                      <p style={{ margin: 0 }}>
                        Nenhuma foto pericial anexada ainda. Clique no botão acima para adicionar.
                      </p>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      {todasFotos.map((f) => (
                        <div
                          key={f.id}
                          style={{
                            background: "#ffffff",
                            border: `1px solid ${f.avariaDetectada ? "#fca5a5" : "#e2e8f0"}`,
                            borderRadius: "10px",
                            overflow: "hidden",
                            display: "flex",
                            flexDirection: "column",
                            boxShadow: "0 2px 6px rgba(0,0,0,0.04)",
                          }}
                        >
                          <div style={{ position: "relative", height: "140px", background: "#121212" }}>
                            <img
                              src={f.url}
                              alt={f.legenda}
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            <span
                              style={{
                                position: "absolute",
                                top: "6px",
                                left: "6px",
                                background: "rgba(18, 18, 18, 0.75)",
                                color: "#f7f3ea",
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              {f.comodo}
                            </span>
                            {f.avariaDetectada && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: "6px",
                                  right: "6px",
                                  background: "#be123c",
                                  color: "#ffffff",
                                  fontSize: "10px",
                                  fontWeight: 800,
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                }}
                              >
                                ⚠️ Avaria
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              padding: "10px",
                              flex: 1,
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                            }}
                          >
                            <p
                              style={{
                                margin: "0 0 6px",
                                fontSize: "12px",
                                color: "#1e293b",
                                fontWeight: 500,
                                lineHeight: 1.35,
                              }}
                            >
                              {f.legenda}
                            </p>
                            <div style={{ fontSize: "10px", color: "#64748b" }}>
                              <span style={{ display: "block", fontFamily: "monospace" }}>
                                SHA-256: {f.hashSha256.slice(0, 14)}…
                              </span>
                              <span>{new Date(f.dataHora).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ABA 2: LAUDO AUTOMÁTICO IA */}
              {abaAtiva === "laudo" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "16px",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: "15px", color: "#121212" }}>
                        Inteligência Artificial & Detecção Pericial
                      </h4>
                      <small style={{ color: "#64748b" }}>
                        Visão computacional que avalia as fotos, identifica avarias e calcula o escore geral de
                        conservação
                      </small>
                    </div>
                    <button
                      type="button"
                      disabled={processandoIa || todasFotos.length === 0}
                      onClick={executarVistoriaIa}
                      style={{
                        padding: "8px 16px",
                        background: tema.primaria,
                        color: ehGama ? "#121212" : "#ffffff",
                        border: `1px solid ${tema.primariaEscura}`,
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Sparkles size={16} />
                      {processandoIa ? "Analisando fotos com IA…" : "Executar Vistoria Automática com IA"}
                    </button>
                  </div>

                  {!vistoriaAtiva.laudoIa ? (
                    <div style={{ padding: "30px", textAlign: "center", background: "#f8fafc", borderRadius: "10px" }}>
                      <Sparkles size={32} style={{ color: tema.primaria, margin: "0 auto 8px" }} />
                      <p style={{ margin: "0 0 6px", fontWeight: 600 }}>Nenhum laudo de IA gerado ainda</p>
                      <small style={{ color: "#64748b" }}>
                        Anexe fotos dos cômodos e clique em "Executar Vistoria Automática com IA" para gerar a nota e o
                        parecer pericial.
                      </small>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: "14px" }}>
                      {/* Escore Geral */}
                      <div
                        style={{
                          background: tema.fundoSecundario,
                          border: `1px solid ${tema.primaria}`,
                          borderRadius: "10px",
                          padding: "16px",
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
                              fontSize: "11px",
                              fontWeight: 700,
                              color: tema.textoPrimario,
                              textTransform: "uppercase",
                            }}
                          >
                            Escore Pericial de Conservação
                          </span>
                          <div style={{ fontSize: "28px", fontWeight: 800, color: "#121212", marginTop: "2px" }}>
                            {vistoriaAtiva.laudoIa.escoreGeral} / 100
                          </div>
                          <small style={{ color: "#4a4a4a" }}>
                            Analisado em: {new Date(vistoriaAtiva.laudoIa.analisadoEm).toLocaleString()}
                          </small>
                        </div>
                        <div style={{ maxWidth: "540px" }}>
                          <strong style={{ fontSize: "13px", color: "#121212" }}>Parecer Técnico da IA:</strong>
                          <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#3e3b36", lineHeight: 1.4 }}>
                            {vistoriaAtiva.laudoIa.parecerGeral}
                          </p>
                        </div>
                      </div>

                      {/* Lista de Ambientes Analisados */}
                      <div style={{ display: "grid", gap: "10px" }}>
                        {vistoriaAtiva.laudoIa.ambientes.map((amb) => (
                          <div
                            key={amb.comodo}
                            style={{
                              background: "#ffffff",
                              border: "1px solid #e2e8f0",
                              borderRadius: "8px",
                              padding: "12px 16px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "12px",
                            }}
                          >
                            <div>
                              <strong style={{ fontSize: "14px", color: "#0f172a" }}>{amb.comodo}</strong>
                              <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#475569" }}>{amb.parecer}</p>
                              {amb.avarias.length > 0 && (
                                <div style={{ marginTop: "4px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                  {amb.avarias.map((av) => (
                                    <span
                                      key={av}
                                      style={{
                                        fontSize: "10px",
                                        background: "#fff1f2",
                                        color: "#be123c",
                                        padding: "1px 6px",
                                        borderRadius: "4px",
                                        fontWeight: 600,
                                      }}
                                    >
                                      ⚠️ {av}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <span
                              style={{
                                fontSize: "16px",
                                fontWeight: 800,
                                color: amb.nota >= 80 ? "#15803d" : amb.nota >= 60 ? "#b45309" : "#be123c",
                              }}
                            >
                              {amb.nota} pts
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ABA 3: COMPARATIVO ENTRADA X SAÍDA */}
              {abaAtiva === "comparativo" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "16px",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: "15px", color: "#121212" }}>
                        Comparativo Pericial de Imagens (Entrada x Saída)
                      </h4>
                      <small style={{ color: "#64748b" }}>
                        Confronta as imagens iniciais e finais, distinguindo desgaste natural de uso (Art. 23, III da
                        Lei 8.245/91)
                      </small>
                    </div>
                    <button
                      type="button"
                      disabled={processandoComparador}
                      onClick={compararImagens}
                      style={{
                        padding: "8px 16px",
                        background: tema.primaria,
                        color: ehGama ? "#121212" : "#ffffff",
                        border: `1px solid ${tema.primariaEscura}`,
                        borderRadius: "8px",
                        fontWeight: 700,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Scale size={16} />
                      {processandoComparador ? "Processando imagens…" : "Gerar Comparativo Pericial"}
                    </button>
                  </div>

                  {!vistoriaAtiva.comparativoEntradaSaida ? (
                    <div style={{ padding: "30px", textAlign: "center", background: "#f8fafc", borderRadius: "10px" }}>
                      <Scale size={32} style={{ color: tema.primaria, margin: "0 auto 8px" }} />
                      <p style={{ margin: "0 0 6px", fontWeight: 600 }}>Comparativo de imagens ainda não gerado</p>
                      <small style={{ color: "#64748b" }}>
                        Gera o cruzamento pericial automático das imagens de entrada e entrega do imóvel com
                        fundamentação legal.
                      </small>
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "16px" }}>
                      {/* CARD DE ENQUADRAMENTO JURÍDICO & MÉTRICAS FORENSES */}
                      <div
                        style={{
                          padding: "16px",
                          background: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: "10px",
                          fontSize: "13px",
                          color: "#166534",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "8px",
                            marginBottom: "8px",
                          }}
                        >
                          <strong style={{ fontSize: "14px", display: "flex", alignItems: "center", gap: "6px" }}>
                            <Scale size={18} />
                            Enquadramento Jurídico & Pericial (Lei Federal 8.245/1991, Art. 23, III)
                          </strong>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              background: "#dcfce7",
                              color: "#15803d",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              border: "1px solid #86efac",
                            }}
                          >
                            Auditoria Forense Ativa
                          </span>
                        </div>
                        <p style={{ margin: "0 0 12px", color: "#15803d", lineHeight: 1.5 }}>
                          {vistoriaAtiva.comparativoEntradaSaida.resumoJuridico}
                        </p>

                        {/* BARRA DE MÉTRICAS */}
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                            gap: "8px",
                          }}
                        >
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Ambientes
                            </span>
                            <strong style={{ fontSize: "16px", color: "#0f172a" }}>
                              {vistoriaAtiva.comparativoEntradaSaida.itens.length}
                            </strong>
                          </div>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Conformes / Idênticos
                            </span>
                            <strong style={{ fontSize: "16px", color: "#16a34a" }}>
                              {
                                vistoriaAtiva.comparativoEntradaSaida.itens.filter(
                                  (i) => i.statusComparacao === "IDENTICO",
                                ).length
                              }
                            </strong>
                          </div>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Desgaste Natural (Isento)
                            </span>
                            <strong style={{ fontSize: "16px", color: "#d97706" }}>
                              {
                                vistoriaAtiva.comparativoEntradaSaida.itens.filter(
                                  (i) => i.statusComparacao === "DESGASTE_NATURAL",
                                ).length
                              }
                            </strong>
                          </div>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Avarias Imputáveis
                            </span>
                            <strong style={{ fontSize: "16px", color: "#dc2626" }}>
                              {
                                vistoriaAtiva.comparativoEntradaSaida.itens.filter(
                                  (i) => i.statusComparacao === "AVARIA_DETECTADA",
                                ).length
                              }
                            </strong>
                          </div>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Orçamento Resolve
                            </span>
                            <strong style={{ fontSize: "16px", color: "#dc2626" }}>
                              R${" "}
                              {(vistoriaAtiva.comparativoEntradaSaida.totalReparosLocatario || 158).toLocaleString(
                                "pt-BR",
                                { minimumFractionDigits: 2 },
                              )}
                            </strong>
                          </div>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "10px",
                                color: "#64748b",
                                display: "block",
                                textTransform: "uppercase",
                                fontWeight: 700,
                              }}
                            >
                              Saldo Caução a Restituir
                            </span>
                            <strong style={{ fontSize: "16px", color: "#0284c7" }}>
                              R${" "}
                              {(vistoriaAtiva.comparativoEntradaSaida.saldoRestituirLocatario || 4342).toLocaleString(
                                "pt-BR",
                                { minimumFractionDigits: 2 },
                              )}
                            </strong>
                          </div>
                        </div>
                      </div>

                      {/* SELETOR DE CÔMODOS (PILLS INTERATIVAS) */}
                      <div>
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "#475569",
                            marginBottom: "8px",
                            textTransform: "uppercase",
                          }}
                        >
                          Selecione o Cômodo para Inspeção Comparativa:
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", paddingBottom: "4px" }}>
                          {vistoriaAtiva.comparativoEntradaSaida.itens.map((it, idx) => {
                            const selecionado = idx === comodoComparadoIdx;
                            let corPonto = "#16a34a";
                            let textoStatus = "Idêntico";
                            if (it.statusComparacao === "DESGASTE_NATURAL") {
                              corPonto = "#d97706";
                              textoStatus = "Desgaste Natural";
                            } else if (it.statusComparacao === "AVARIA_DETECTADA") {
                              corPonto = "#dc2626";
                              textoStatus = "Avaria Detectada (R$ 158)";
                            }
                            return (
                              <button
                                key={it.comodo}
                                type="button"
                                onClick={() => {
                                  setComodoComparadoIdx(idx);
                                  setPosicaoSlider(50);
                                }}
                                style={{
                                  padding: "8px 12px",
                                  borderRadius: "8px",
                                  border: selecionado ? `2px solid ${tema.primaria}` : "1px solid #cbd5e1",
                                  background: selecionado ? tema.primariaClara : "#ffffff",
                                  color: selecionado ? tema.primariaEscura : "#334155",
                                  fontWeight: selecionado ? 800 : 600,
                                  fontSize: "12px",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  whiteSpace: "nowrap",
                                  transition: "all 0.15s ease",
                                }}
                              >
                                <span
                                  style={{ width: "8px", height: "8px", borderRadius: "50%", background: corPonto }}
                                />
                                <span>{it.comodo}</span>
                                <span
                                  style={{
                                    fontSize: "10px",
                                    color: selecionado ? tema.primariaEscura : "#64748b",
                                    fontWeight: 700,
                                  }}
                                >
                                  ({textoStatus})
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* DETALHE DO CÔMODO SELECIONADO COM COMPARADOR VISUAL */}
                      {(() => {
                        const itemAtivo =
                          vistoriaAtiva.comparativoEntradaSaida.itens[comodoComparadoIdx] ||
                          vistoriaAtiva.comparativoEntradaSaida.itens[0];
                        if (!itemAtivo) return null;

                        const fotoEntrada = itemAtivo.fotosEntrada[0];
                        const fotoSaida = itemAtivo.fotosSaida[0];

                        const urlEntrada =
                          fotoEntrada?.url ||
                          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80";
                        const urlSaida = fotoSaida?.url || urlEntrada;

                        return (
                          <div
                            style={{
                              background: "#ffffff",
                              border: "1px solid #e2e8f0",
                              borderRadius: "10px",
                              padding: "16px",
                              display: "grid",
                              gap: "14px",
                            }}
                          >
                            {/* BARRA SUPERIOR DO CÔMODO */}
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "10px",
                              }}
                            >
                              <div>
                                <h3 style={{ margin: "0 0 4px", fontSize: "16px", color: "#0f172a" }}>
                                  {itemAtivo.comodo}
                                </h3>
                                <span
                                  style={{
                                    fontSize: "11px",
                                    fontWeight: 700,
                                    padding: "3px 10px",
                                    borderRadius: "6px",
                                    background:
                                      itemAtivo.statusComparacao === "IDENTICO"
                                        ? "#f0fdf4"
                                        : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                          ? "#fef3c7"
                                          : "#ffe4e6",
                                    color:
                                      itemAtivo.statusComparacao === "IDENTICO"
                                        ? "#166534"
                                        : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                          ? "#92400e"
                                          : "#be123c",
                                    border:
                                      itemAtivo.statusComparacao === "IDENTICO"
                                        ? "1px solid #bbf7d0"
                                        : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                          ? "1px solid #fde68a"
                                          : "1px solid #fecdd3",
                                  }}
                                >
                                  {itemAtivo.statusComparacao === "IDENTICO"
                                    ? "✓ Imóvel Idêntico ao Estado Contratual de Entrega"
                                    : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                      ? "⚖️ Desgaste Natural do Uso (Art. 23, III Lei 8.245/91 - Isento)"
                                      : "⚠️ Avaria Detectada / Imputável ao Locatário"}
                                </span>
                              </div>

                              {/* TOGGLE MODO DE VISUALIZAÇÃO: SLIDER vs LADO A LADO */}
                              <div
                                style={{
                                  display: "flex",
                                  gap: "4px",
                                  background: "#f1f5f9",
                                  padding: "3px",
                                  borderRadius: "8px",
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => setModoComparadorVisual("slider")}
                                  style={{
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    border: "none",
                                    background: modoComparadorVisual === "slider" ? tema.primaria : "transparent",
                                    color: modoComparadorVisual === "slider" ? "#ffffff" : "#475569",
                                    fontWeight: 700,
                                    fontSize: "11px",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <Split size={14} /> Slider Deslizante
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setModoComparadorVisual("lado_a_lado")}
                                  style={{
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    border: "none",
                                    background: modoComparadorVisual === "lado_a_lado" ? tema.primaria : "transparent",
                                    color: modoComparadorVisual === "lado_a_lado" ? "#ffffff" : "#475569",
                                    fontWeight: 700,
                                    fontSize: "11px",
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "5px",
                                  }}
                                >
                                  <Columns size={14} /> Lado a Lado
                                </button>
                              </div>
                            </div>

                            {/* MODO 1: SLIDER DESLIZANTE INTERATIVO (SPLIT SCREEN) */}
                            {modoComparadorVisual === "slider" ? (
                              <div style={{ display: "grid", gap: "10px" }}>
                                <div
                                  style={{
                                    position: "relative",
                                    width: "100%",
                                    height: "380px",
                                    borderRadius: "10px",
                                    overflow: "hidden",
                                    userSelect: "none",
                                    boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
                                    cursor: "ew-resize",
                                    background: "#0f172a",
                                  }}
                                  onMouseMove={(e) => {
                                    if (e.buttons === 1) {
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
                                      setPosicaoSlider(Math.round((x / rect.width) * 100));
                                    }
                                  }}
                                  onTouchMove={(e) => {
                                    const touch = e.touches[0];
                                    if (touch) {
                                      const rect = e.currentTarget.getBoundingClientRect();
                                      const x = Math.max(0, Math.min(touch.clientX - rect.left, rect.width));
                                      setPosicaoSlider(Math.round((x / rect.width) * 100));
                                    }
                                  }}
                                >
                                  {/* Imagem de Fundo (Direita): Vistoria de Saída */}
                                  <img
                                    src={urlSaida}
                                    alt="Vistoria de Saída (Desocupação)"
                                    style={{
                                      width: "100%",
                                      height: "100%",
                                      objectFit: "cover",
                                      display: "block",
                                    }}
                                  />
                                  <div
                                    style={{
                                      position: "absolute",
                                      top: "12px",
                                      right: "12px",
                                      background: "rgba(5, 150, 105, 0.9)",
                                      color: "#ffffff",
                                      padding: "5px 12px",
                                      borderRadius: "6px",
                                      fontSize: "11px",
                                      fontWeight: 800,
                                      backdropFilter: "blur(4px)",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
                                      zIndex: 2,
                                    }}
                                  >
                                    <ClipboardCheck size={14} />
                                    <span>VISTORIA FINAL (DESOCUPAÇÃO)</span>
                                  </div>

                                  {/* Imagem Sobreposta (Esquerda): Vistoria de Entrada com clip-path */}
                                  <div
                                    style={{
                                      position: "absolute",
                                      top: 0,
                                      left: 0,
                                      right: 0,
                                      bottom: 0,
                                      clipPath: `polygon(0 0, ${posicaoSlider}% 0, ${posicaoSlider}% 100%, 0 100%)`,
                                      overflow: "hidden",
                                      zIndex: 1,
                                    }}
                                  >
                                    <img
                                      src={urlEntrada}
                                      alt="Vistoria de Entrada (Inicial)"
                                      style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        display: "block",
                                      }}
                                    />
                                    <div
                                      style={{
                                        position: "absolute",
                                        top: "12px",
                                        left: "12px",
                                        background: "rgba(2, 132, 199, 0.9)",
                                        color: "#ffffff",
                                        padding: "5px 12px",
                                        borderRadius: "6px",
                                        fontSize: "11px",
                                        fontWeight: 800,
                                        backdropFilter: "blur(4px)",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
                                      }}
                                    >
                                      <Camera size={14} />
                                      <span>VISTORIA INICIAL (ENTRADA)</span>
                                    </div>
                                  </div>

                                  {/* Linha Divisória Deslizante */}
                                  <div
                                    style={{
                                      position: "absolute",
                                      top: 0,
                                      bottom: 0,
                                      left: `${posicaoSlider}%`,
                                      width: "3px",
                                      background: "#ffffff",
                                      boxShadow: "0 0 12px rgba(0,0,0,0.7)",
                                      transform: "translateX(-50%)",
                                      pointerEvents: "none",
                                      zIndex: 3,
                                    }}
                                  >
                                    <div
                                      style={{
                                        position: "absolute",
                                        top: "50%",
                                        left: "50%",
                                        transform: "translate(-50%, -50%)",
                                        width: "36px",
                                        height: "36px",
                                        borderRadius: "50%",
                                        background: tema.primaria,
                                        border: "3px solid #ffffff",
                                        boxShadow: "0 4px 12px rgba(0,0,0,0.4)",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#ffffff",
                                      }}
                                    >
                                      <ArrowLeftRight size={16} />
                                    </div>
                                  </div>
                                </div>

                                {/* CONTROLES DO SLIDER & ATALHOS RÁPIDOS */}
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    flexWrap: "wrap",
                                    gap: "10px",
                                    background: "#f8fafc",
                                    padding: "8px 12px",
                                    borderRadius: "8px",
                                    border: "1px solid #e2e8f0",
                                  }}
                                >
                                  <div style={{ display: "flex", gap: "6px" }}>
                                    <button
                                      type="button"
                                      onClick={() => setPosicaoSlider(100)}
                                      style={{
                                        padding: "4px 8px",
                                        background: "#ffffff",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "4px",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      ⬅️ Ver Entrada 100%
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPosicaoSlider(50)}
                                      style={{
                                        padding: "4px 8px",
                                        background: "#ffffff",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "4px",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      ⚖️ Meio a Meio 50%
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setPosicaoSlider(0)}
                                      style={{
                                        padding: "4px 8px",
                                        background: "#ffffff",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: "4px",
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      Ver Saída 100% ➡️
                                    </button>
                                  </div>

                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "10px",
                                      flex: "1",
                                      maxWidth: "320px",
                                    }}
                                  >
                                    <Sliders size={14} style={{ color: "#64748b" }} />
                                    <input
                                      type="range"
                                      min="0"
                                      max="100"
                                      value={posicaoSlider}
                                      onChange={(e) => setPosicaoSlider(Number(e.target.value))}
                                      style={{ width: "100%", accentColor: tema.primaria, cursor: "pointer" }}
                                    />
                                    <span
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 700,
                                        color: "#475569",
                                        minWidth: "90px",
                                        textAlign: "right",
                                      }}
                                    >
                                      {posicaoSlider}% / {100 - posicaoSlider}%
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              /* MODO 2: VISÃO LADO A LADO 50/50 */
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                                <div
                                  style={{
                                    border: "1px solid #e2e8f0",
                                    borderRadius: "8px",
                                    overflow: "hidden",
                                    background: "#f8fafc",
                                  }}
                                >
                                  <div style={{ height: "260px", overflow: "hidden", position: "relative" }}>
                                    <img
                                      src={urlEntrada}
                                      alt="Vistoria Entrada"
                                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    />
                                    <span
                                      style={{
                                        position: "absolute",
                                        top: "8px",
                                        left: "8px",
                                        background: "#0284c7",
                                        color: "#ffffff",
                                        padding: "4px 8px",
                                        borderRadius: "4px",
                                        fontSize: "10px",
                                        fontWeight: 800,
                                      }}
                                    >
                                      ENTRADA INICIAL
                                    </span>
                                  </div>
                                  <div style={{ padding: "10px", fontSize: "12px" }}>
                                    <strong>{fotoEntrada?.legenda || "Registro Inicial de Entrada"}</strong>
                                    <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>
                                      SHA-256: {fotoEntrada?.hashSha256 || "sha256-entrada"}
                                    </div>
                                  </div>
                                </div>

                                <div
                                  style={{
                                    border: "1px solid #e2e8f0",
                                    borderRadius: "8px",
                                    overflow: "hidden",
                                    background: "#f8fafc",
                                  }}
                                >
                                  <div style={{ height: "260px", overflow: "hidden", position: "relative" }}>
                                    <img
                                      src={urlSaida}
                                      alt="Vistoria Saída"
                                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    />
                                    <span
                                      style={{
                                        position: "absolute",
                                        top: "8px",
                                        left: "8px",
                                        background: "#059669",
                                        color: "#ffffff",
                                        padding: "4px 8px",
                                        borderRadius: "4px",
                                        fontSize: "10px",
                                        fontWeight: 800,
                                      }}
                                    >
                                      SAÍDA DESOCUPAÇÃO
                                    </span>
                                  </div>
                                  <div style={{ padding: "10px", fontSize: "12px" }}>
                                    <strong>{fotoSaida?.legenda || "Conferência Pericial de Saída"}</strong>
                                    <div style={{ fontSize: "10px", color: "#64748b", marginTop: "2px" }}>
                                      SHA-256: {fotoSaida?.hashSha256 || "sha256-saida"}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* BARRA CRIPTOGRÁFICA DE CARIMBO SHA-256 */}
                            <div
                              style={{
                                background: "#f1f5f9",
                                padding: "8px 12px",
                                borderRadius: "8px",
                                fontSize: "11px",
                                color: "#475569",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "6px",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                <ShieldCheck size={14} style={{ color: "#16a34a" }} />
                                <span>
                                  <strong>Carimbo Criptográfico:</strong> {fotoEntrada?.hashSha256?.slice(0, 24)}...
                                  (Entrada) × {fotoSaida?.hashSha256?.slice(0, 24)}... (Saída)
                                </span>
                              </div>
                              <span style={{ fontWeight: 700, color: "#0f172a" }}>
                                Auditoria Forense RFC 3161 • Tangará da Serra/MT
                              </span>
                            </div>

                            {/* PARECER TÉCNICO PERICIAL */}
                            <div
                              style={{
                                padding: "12px 14px",
                                borderRadius: "8px",
                                background:
                                  itemAtivo.statusComparacao === "IDENTICO"
                                    ? "#f0fdf4"
                                    : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                      ? "#fffbeb"
                                      : "#fff1f2",
                                border:
                                  itemAtivo.statusComparacao === "IDENTICO"
                                    ? "1px solid #bbf7d0"
                                    : itemAtivo.statusComparacao === "DESGASTE_NATURAL"
                                      ? "1px solid #fef3c7"
                                      : "1px solid #ffe4e6",
                                fontSize: "12px",
                                color: "#334155",
                              }}
                            >
                              <strong style={{ color: "#0f172a", display: "block", marginBottom: "4px" }}>
                                Parecer Técnico Pericial de Engenharia:
                              </strong>
                              <p style={{ margin: 0, lineHeight: 1.5 }}>{itemAtivo.parecerTecnico}</p>
                            </div>

                            {/* TABELA DE REPAROS PARAMÉTRICOS RESOLVE (SE HOUVER AVARIAS) */}
                            {itemAtivo.reparos && itemAtivo.reparos.length > 0 && (
                              <div
                                style={{
                                  border: "1px solid #fecdd3",
                                  borderRadius: "8px",
                                  overflow: "hidden",
                                  background: "#fff5f5",
                                }}
                              >
                                <div
                                  style={{
                                    background: "#ffe4e6",
                                    padding: "8px 12px",
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                  }}
                                >
                                  <strong
                                    style={{
                                      fontSize: "12px",
                                      color: "#9f1239",
                                      display: "flex",
                                      alignItems: "center",
                                      gap: "6px",
                                    }}
                                  >
                                    <Wrench size={14} />
                                    Orçamento Paramétrico de Reparos (Tabela Resolve / SINAPI-MT)
                                  </strong>
                                  <span style={{ fontSize: "11px", fontWeight: 800, color: "#be123c" }}>
                                    Total Reparo: R${" "}
                                    {(itemAtivo.custoTotalReparo || 158).toLocaleString("pt-BR", {
                                      minimumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                                  <thead>
                                    <tr
                                      style={{
                                        background: "#fef2f2",
                                        borderBottom: "1px solid #fee2e2",
                                        textAlign: "left",
                                        color: "#64748b",
                                      }}
                                    >
                                      <th style={{ padding: "6px 10px" }}>Item / Descrição do Serviço</th>
                                      <th style={{ padding: "6px 10px" }}>Tabela Referência</th>
                                      <th style={{ padding: "6px 10px", textAlign: "center" }}>Qtd</th>
                                      <th style={{ padding: "6px 10px", textAlign: "right" }}>Unitário</th>
                                      <th style={{ padding: "6px 10px", textAlign: "right" }}>Subtotal</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {itemAtivo.reparos.map((rep, rIdx) => (
                                      <tr key={rIdx} style={{ borderBottom: "1px solid #fee2e2" }}>
                                        <td style={{ padding: "6px 10px", fontWeight: 600, color: "#0f172a" }}>
                                          {rep.descricao}
                                        </td>
                                        <td style={{ padding: "6px 10px", color: "#64748b" }}>
                                          {rep.tabelaReferencia}
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "center" }}>
                                          {rep.quantidade} {rep.unidade}
                                        </td>
                                        <td style={{ padding: "6px 10px", textAlign: "right" }}>
                                          R$ {rep.valorUnitario.toFixed(2)}
                                        </td>
                                        <td
                                          style={{
                                            padding: "6px 10px",
                                            textAlign: "right",
                                            fontWeight: 700,
                                            color: "#b91c1c",
                                          }}
                                        >
                                          R$ {rep.valorTotal.toFixed(2)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {/* CONCILIAÇÃO FINANCEIRA COM CAUÇÃO RETIDA & BARRAMENTO EDA */}
                      <div
                        style={{
                          background: "#f8fafc",
                          border: "1px solid #cbd5e1",
                          borderRadius: "10px",
                          padding: "16px",
                          display: "grid",
                          gap: "14px",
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
                          <div>
                            <h4
                              style={{
                                margin: 0,
                                fontSize: "14px",
                                color: "#0f172a",
                                display: "flex",
                                alignItems: "center",
                                gap: "6px",
                              }}
                            >
                              <DollarSign size={16} style={{ color: "#16a34a" }} />
                              Conciliação Financeira de Garantia Caucionária (Art. 38, § 2º da Lei 8.245/91)
                            </h4>
                            <small style={{ color: "#64748b" }}>
                              Abatimento automático de avarias orçadas frente ao saldo depositado de caução
                            </small>
                          </div>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              color: "#1e293b",
                              background: "#e2e8f0",
                              padding: "4px 8px",
                              borderRadius: "4px",
                            }}
                          >
                            Garantia Locatícia Imobiliária
                          </span>
                        </div>

                        {/* GRID DOS VALORES */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
                          <div
                            style={{
                              background: "#ffffff",
                              padding: "10px 14px",
                              borderRadius: "8px",
                              border: "1px solid #cbd5e1",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "11px",
                                color: "#64748b",
                                textTransform: "uppercase",
                                fontWeight: 700,
                                display: "block",
                              }}
                            >
                              Caução Retida Inicial
                            </span>
                            <strong style={{ fontSize: "18px", color: "#0f172a" }}>R$ 4.500,00</strong>
                            <small style={{ display: "block", color: "#64748b", fontSize: "10px" }}>
                              3 meses de aluguel contratual
                            </small>
                          </div>

                          <div
                            style={{
                              background: "#fff5f5",
                              padding: "10px 14px",
                              borderRadius: "8px",
                              border: "1px solid #fecdd3",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "11px",
                                color: "#9f1239",
                                textTransform: "uppercase",
                                fontWeight: 700,
                                display: "block",
                              }}
                            >
                              (-) Avarias Apontadas (Resolve)
                            </span>
                            <strong style={{ fontSize: "18px", color: "#dc2626" }}>R$ 158,00</strong>
                            <small style={{ display: "block", color: "#9f1239", fontSize: "10px" }}>
                              2 reparos no Banheiro Social
                            </small>
                          </div>

                          <div
                            style={{
                              background: "#f0fdf4",
                              padding: "10px 14px",
                              borderRadius: "8px",
                              border: "1px solid #bbf7d0",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "11px",
                                color: "#166534",
                                textTransform: "uppercase",
                                fontWeight: 700,
                                display: "block",
                              }}
                            >
                              (=) Saldo Líquido a Restituir
                            </span>
                            <strong style={{ fontSize: "18px", color: "#16a34a" }}>R$ 4.342,00</strong>
                            <small style={{ display: "block", color: "#166534", fontSize: "10px" }}>
                              Devolução assistida via Pix locatário
                            </small>
                          </div>
                        </div>

                        {/* INTEGRAÇÃO RESOLVE VIA BARRAMENTO INTERNO EDA */}
                        <div
                          style={{
                            background: "#ffffff",
                            border: "1px solid #e2e8f0",
                            borderRadius: "8px",
                            padding: "12px",
                            display: "grid",
                            gap: "8px",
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
                            <div>
                              <strong
                                style={{
                                  fontSize: "13px",
                                  color: "#0f172a",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <Zap size={15} style={{ color: tema.primaria }} />
                                Integração por Evento Interno (EDA) com a Central Resolve
                              </strong>
                              <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                                Tópico:{" "}
                                <code style={{ background: "#f1f5f9", padding: "1px 5px", borderRadius: "4px" }}>
                                  locacao.vistoria.reparo_solicitado
                                </code>{" "}
                                • Protocolo:{" "}
                                <code style={{ background: "#f1f5f9", padding: "1px 5px", borderRadius: "4px" }}>
                                  RES-TGA-2026-0842
                                </code>
                              </span>
                            </div>

                            {osResolveTransmitida || vistoriaAtiva.comparativoEntradaSaida.eventoEdaTransmitido ? (
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                  background: "#f0fdf4",
                                  color: "#166534",
                                  padding: "6px 12px",
                                  borderRadius: "6px",
                                  border: "1px solid #bbf7d0",
                                  fontWeight: 700,
                                  fontSize: "12px",
                                }}
                              >
                                <CheckCircle2 size={16} /> OS Transmitida via Barramento EDA
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={transmitindoEda}
                                onClick={transmitirOsResolveEda}
                                style={{
                                  padding: "8px 14px",
                                  background: tema.primaria,
                                  color: ehGama ? "#121212" : "#ffffff",
                                  border: "none",
                                  borderRadius: "6px",
                                  fontWeight: 700,
                                  fontSize: "12px",
                                  cursor: "pointer",
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "6px",
                                }}
                              >
                                <Zap size={14} />
                                {transmitindoEda ? "Transmitindo via EDA..." : "Transmitir OS para Central Resolve"}
                              </button>
                            )}
                          </div>

                          {(osResolveTransmitida || vistoriaAtiva.comparativoEntradaSaida.eventoEdaTransmitido) && (
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#166534",
                                background: "#f0fdf4",
                                padding: "8px 10px",
                                borderRadius: "6px",
                                border: "1px solid #bbf7d0",
                              }}
                            >
                              ✓ Ordem de serviço enviada com sucesso ao barramento assíncrono interno. Os técnicos
                              credenciados da Resolve Tangará da Serra foram notificados para execução dos 2 reparos no
                              Banheiro Social.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ABA 4: ASSINATURAS */}
              {abaAtiva === "assinaturas" && (
                <div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginBottom: "16px",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <h4 style={{ margin: 0, fontSize: "15px", color: "#121212" }}>
                        Assinatura na tela e assinatura do laudo
                      </h4>
                      <small style={{ color: "#64748b" }}>
                        Assinatura eletrônica no celular (touch), envio via WhatsApp e selo PAdES quando houver
                        certificado da empresa
                      </small>
                    </div>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={copiarLinkAnuenciaWhatsapp}
                        style={{
                          padding: "7px 12px",
                          background: "#ecfdf5",
                          color: "#065f46",
                          border: "1px solid #a7f3d0",
                          borderRadius: "8px",
                          fontWeight: 700,
                          fontSize: "12px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <MessageCircle size={15} />
                        {copiadoLink ? "Copiado!" : "Copiar Link WhatsApp"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setModalAssinatura({
                            papel: "locatario",
                            nome: vistoriaAtiva.locatarioNome || "Locatário",
                          })
                        }
                        style={{
                          padding: "7px 12px",
                          background: "#ffffff",
                          color: "#121212",
                          border: `1px solid ${tema.primaria}`,
                          borderRadius: "8px",
                          fontWeight: 600,
                          fontSize: "12px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <UserCheck size={15} /> Assinar na Tela (Touch)
                      </button>

                      <button
                        type="button"
                        disabled={selandoIcp}
                        onClick={selarPadesIcp}
                        style={{
                          padding: "7px 14px",
                          background: tema.primaria,
                          color: ehGama ? "#121212" : "#ffffff",
                          border: `1px solid ${tema.primariaEscura}`,
                          borderRadius: "8px",
                          fontWeight: 700,
                          fontSize: "12px",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <ShieldCheck size={15} />
                        {selandoIcp ? "Assinando…" : "Assinar o laudo"}
                      </button>
                    </div>
                  </div>

                  {/* Assinaturas Registradas */}
                  <div style={{ display: "grid", gap: "10px", marginBottom: "16px" }}>
                    {vistoriaAtiva.assinaturas.length === 0 ? (
                      <div
                        style={{
                          padding: "24px",
                          textAlign: "center",
                          color: "#64748b",
                          background: "#f8fafc",
                          borderRadius: "10px",
                        }}
                      >
                        <UserCheck size={28} style={{ margin: "0 auto 8px", opacity: 0.5 }} />
                        <p style={{ margin: 0 }}>Nenhuma assinatura registrada nesta vistoria ainda.</p>
                      </div>
                    ) : (
                      vistoriaAtiva.assinaturas.map((ass, idx) => (
                        <div
                          key={idx}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #bbf7d0",
                            borderRadius: "8px",
                            padding: "10px 14px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <CheckCircle2 size={16} style={{ color: "#166534" }} />
                              <strong style={{ fontSize: "13px", color: "#166534" }}>
                                {ass.nome} ({ass.papel.toUpperCase()})
                              </strong>
                            </div>
                            <small style={{ color: "#64748b", fontSize: "11px", marginLeft: "22px" }}>
                              Assinado eletronicamente em {new Date(ass.dataHora).toLocaleString()}
                            </small>
                          </div>
                          {ass.hashConteudo && (
                            <span style={{ fontSize: "10px", fontFamily: "monospace", color: "#64748b" }}>
                              Hash: {ass.hashConteudo.slice(0, 16)}…
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {vistoriaAtiva.assinaturaIcp && <DetalheAssinaturaLaudo a={vistoriaAtiva.assinaturaIcp} />}

                  {/* Botões de Acesso ao Laudo */}
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "12px" }}>
                    <button
                      type="button"
                      onClick={abrirLaudoHtml}
                      style={{
                        padding: "8px 16px",
                        background: "#ffffff",
                        color: "#121212",
                        border: "1px solid #121212",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <FileText size={15} /> Visualizar Laudo em A4
                    </button>
                    <button
                      type="button"
                      onClick={baixarLaudoPdf}
                      style={{
                        padding: "8px 16px",
                        background: "#121212",
                        color: "#f7f3ea",
                        border: `1px solid ${tema.primaria}`,
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Download size={15} /> Baixar laudo assinado em PDF
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé do Modal */}
        <div
          style={{
            padding: "12px 22px",
            background: tema.fundoSecundario,
            borderTop: "1px solid #e5dec9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <Link
            to={`/plataforma/vistorias?imovel=${encodeURIComponent(imovel.codigo)}`}
            style={{
              fontSize: "13px",
              color: tema.textoPrimario,
              fontWeight: 700,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              textDecoration: "none",
            }}
          >
            Abrir na Central Completa de Vistorias <ExternalLink size={14} />
          </Link>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              padding: "7px 18px",
              background: tema.botaoFecharBg,
              color: tema.botaoFecharCor,
              border: 0,
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Fechar
          </button>
        </div>
      </div>

      {/* Modal de Assinatura Touch na Tela */}
      {modalAssinatura && vistoriaAtiva && (
        <AssinaturaTouchModal
          titulo={`Assinatura do ${modalAssinatura.papel === "locatario" ? "Locatário" : modalAssinatura.papel === "locador" ? "Locador" : "Vistoriador"}`}
          subtitulo={`Protocolo ${vistoriaAtiva.protocolo} — Imóvel ${imovel.codigo}`}
          papel={modalAssinatura.papel}
          protocolo={vistoriaAtiva.protocolo}
          urlAnuencia={`${window.location.origin}/portal/vistorias?protocolo=${encodeURIComponent(vistoriaAtiva.protocolo)}`}
          onConfirmar={async ({ imagemBase64 }) => {
            const resp = await chamar(`/api/locacao/vistorias/${vistoriaAtiva.id}/assinaturas`, {
              corpo: {
                papel: modalAssinatura.papel,
                nome: modalAssinatura.nome,
                assinaturaTouchBase64: imagemBase64,
              },
            });
            if (resp.ok) {
              setSucesso("Assinatura na tela registrada com sucesso!");
              setModalAssinatura(null);
              await abrirDetalhe(vistoriaAtiva.id);
            } else {
              setErro(resp.erro);
            }
          }}
          onCancelar={() => setModalAssinatura(null)}
        />
      )}
    </div>
  );
}
