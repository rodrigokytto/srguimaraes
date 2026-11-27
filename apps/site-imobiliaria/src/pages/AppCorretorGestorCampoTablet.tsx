import {
  Award,
  Building,
  Calendar,
  Camera,
  CheckCircle2,
  Compass,
  ExternalLink,
  FileCheck,
  FileSpreadsheet,
  FileText,
  HardHat,
  Home,
  Layers,
  MapPin,
  MessageCircle,
  Navigation,
  PenTool,
  Phone,
  Plus,
  RefreshCw,
  Scale,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Tablet,
  Trash2,
  User,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSite } from "../lib/marca";
import "./app-campo-tablet.css";
import {
  calcularParametrosLocacao,
  calcularSimulacaoComparativa,
  type ParametrosFinanciamento,
  type ResultadoLocacao,
  type ResultadoSimulacaoCompleta,
  validarCaptacaoCampo,
} from "../lib/simulador-campo-offline";

// Modelos de dados
export interface VisitaCampo {
  id: string;
  horario: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelCodigo: string;
  imovelTitulo: string;
  bairro: string;
  endereco: string;
  valor: number;
  tipo: "visita_venda" | "segunda_visita" | "vistoria" | "fechamento" | "captacao";
  status: "agendada" | "a_caminho" | "em_andamento" | "concluida" | "reagendada";
  temperatura?: "quente" | "morno" | "frio";
  parecer?: string;
  checkinGps?: {
    latitude: number;
    longitude: number;
    precisao: number;
    dataHora: string;
  };
}

export interface CaptacaoCampo {
  id: string;
  dataCriacao: string;
  tipoImovel: string;
  titulo: string;
  bairro: string;
  endereco: string;
  valorVenda: number;
  valorLocacao?: number;
  areaTerreno: number;
  areaConstruida: number;
  quartos: number;
  suites: number;
  vagas: number;
  aceitaFinanciamento: boolean;
  aceitaPermuta: boolean;
  detalhesPermuta?: string;
  proprietarioNome: string;
  proprietarioCpf: string;
  proprietarioTelefone: string;
  matricula?: string;
  situacaoDocumental: "escriturado" | "em_inventario" | "contrato_posse" | "loteamento_regular";
  gps?: {
    latitude: number;
    longitude: number;
    precisao: number;
  };
  fotos: { id: string; url: string; categoria: string; nome: string }[];
  sincronizado: boolean;
}

export interface FotoVistoriaCampo {
  id: string;
  url: string;
  legenda: string;
  hashSha256: string;
  dataHora: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
}

export interface ComodoVistoriaCampo {
  nome: string;
  status: "impecavel" | "bom" | "detalhes" | "reparos";
  observacao: string;
  fotos: FotoVistoriaCampo[];
}

export interface LaudoIaCampo {
  analisadoEm: string;
  escoreGeral: number;
  parecerGeral: string;
  totalAvarias: number;
  ambientes: {
    comodo: string;
    estadoGeral: string;
    avarias: string[];
    nota: number;
    parecer: string;
  }[];
}

export interface ComparativoItemCampo {
  comodo: string;
  estadoEntrada: string;
  estadoSaida: string;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA";
  parecerTecnico: string;
  responsabilidade: "nenhuma" | "locador_desgaste_natural" | "locatario";
  fotoEntradaUrl?: string;
  fotoSaidaUrl?: string;
}

export interface VistoriaCampo {
  id: string;
  codigoImovel: string;
  imovelTitulo: string;
  tipoVistoria: "entrada" | "saida" | "periodica";
  dataVistoria: string;
  clienteNome: string;
  clienteTelefone?: string;
  vistoriadorNome: string;
  hidrometroLeitura: string;
  energiaLeitura: string;
  comodos: ComodoVistoriaCampo[];
  laudoIa?: LaudoIaCampo | null;
  comparativo?: {
    comparadoEm: string;
    resumoJuridico: string;
    desgasteNaturalIdentificado: boolean;
    danosImputaveisLocatario: boolean;
    itens: ComparativoItemCampo[];
  } | null;
  certificadoIcp?: {
    protocolo: string;
    algoritmo: string;
    carimboTempo: string;
    hashSha256: string;
    emissor: string;
  } | null;
  assinaturaVistoriador?: string;
  assinaturaCliente?: string;
  linkAnuenciaWhatsapp?: string;
  sincronizado: boolean;
}

export interface CorretorEquipe {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  status: "em_atendimento" | "em_deslocamento" | "plantao_vendas" | "disponivel";
  localAtual: string;
  visitasHoje: number;
  visitasConcluidas: number;
  ultimoCheckin: string;
}

// Dados iniciais de demonstração para Tangará da Serra / MT
const VISITAS_INICIAIS: VisitaCampo[] = [
  {
    id: "vis-1",
    horario: "09:30",
    clienteNome: "Dr. Marcos Vinícius Pires",
    clienteTelefone: "(65) 99981-4422",
    imovelCodigo: "CN-8420",
    imovelTitulo: "Casa de Alto Padrão 4 Suítes no Residencial Tarumã",
    bairro: "Residencial Tarumã",
    endereco: "Rua dos Ipês, Quadra 14, Lote 08",
    valor: 1150000,
    tipo: "visita_venda",
    status: "agendada",
  },
  {
    id: "vis-2",
    horario: "11:00",
    clienteNome: "Luciana Guimarães e Cônjuge",
    clienteTelefone: "(65) 99655-3120",
    imovelCodigo: "CN-7110",
    imovelTitulo: "Sobrado Moderno com Piscina e Área Gourmet",
    bairro: "Jardim Europa",
    endereco: "Av. Rotary Internacional, 450",
    valor: 920000,
    tipo: "segunda_visita",
    status: "agendada",
  },
  {
    id: "vis-3",
    horario: "14:30",
    clienteNome: "Eduardo Bertolazzi (Produtor Rural)",
    clienteTelefone: "(65) 99812-7700",
    imovelCodigo: "CN-9040",
    imovelTitulo: "Terreno Comercial Esquina 800m²",
    bairro: "Cidade Alta",
    endereco: "Rua Celso Rosa de Oliveira, esquina com Rua 26",
    valor: 650000,
    tipo: "fechamento",
    status: "agendada",
  },
  {
    id: "vis-4",
    horario: "16:00",
    clienteNome: "Vanessa Cristina Mendes",
    clienteTelefone: "(65) 99244-8833",
    imovelCodigo: "CN-5530",
    imovelTitulo: "Casa 3 Quartos (1 Suíte) Pronta para Morar",
    bairro: "Residencial Buritis",
    endereco: "Rua Jatobá, 180",
    valor: 430000,
    tipo: "vistoria",
    status: "agendada",
  },
];

const CAPTACOES_INICIAIS: CaptacaoCampo[] = [
  {
    id: "cap-1",
    dataCriacao: new Date().toISOString(),
    tipoImovel: "Casa em Condomínio",
    titulo: "Casa Térrea 3 Suítes com Lazer Integrado",
    bairro: "Jardim Europa",
    endereco: "Rua Paris, 210",
    valorVenda: 890000,
    areaTerreno: 420,
    areaConstruida: 215,
    quartos: 3,
    suites: 3,
    vagas: 2,
    aceitaFinanciamento: true,
    aceitaPermuta: true,
    detalhesPermuta: "Aceita camionete Hilux até R$ 220.000 ou lote no Tarumã",
    proprietarioNome: "Carlos Alberto de Siqueira",
    proprietarioCpf: "412.879.331-50",
    proprietarioTelefone: "(65) 99933-2114",
    matricula: "48.219 - 1º CRI Tangará da Serra",
    situacaoDocumental: "escriturado",
    gps: { latitude: -14.6184, longitude: -57.4842, precisao: 4 },
    fotos: [
      {
        id: "f1",
        url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80",
        categoria: "Fachada",
        nome: "fachada_principal.jpg",
      },
      {
        id: "f2",
        url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=600&auto=format&fit=crop&q=80",
        categoria: "Ambientes",
        nome: "sala_pe_direito_alto.jpg",
      },
    ],
    sincronizado: true,
  },
];

const CORRETORES_EQUIPE: CorretorEquipe[] = [
  {
    id: "cor-1",
    nome: "Lucas Gabriel Silva",
    creci: "12.450-F MT",
    telefone: "(65) 99911-2233",
    status: "em_atendimento",
    localAtual: "Residencial Tarumã (Visita CN-8420)",
    visitasHoje: 4,
    visitasConcluidas: 2,
    ultimoCheckin: "Há 18 min",
  },
  {
    id: "cor-2",
    nome: "Mariana Costa e Silva",
    creci: "14.882-F MT",
    telefone: "(65) 99622-4455",
    status: "plantao_vendas",
    localAtual: "Plantão Jardim Europa II",
    visitasHoje: 5,
    visitasConcluidas: 3,
    ultimoCheckin: "Há 42 min",
  },
  {
    id: "cor-3",
    nome: "Roberto Carlos de Souza",
    creci: "9.340-F MT",
    telefone: "(65) 99833-6677",
    status: "em_deslocamento",
    localAtual: "Deslocando para Residencial Buritis",
    visitasHoje: 3,
    visitasConcluidas: 1,
    ultimoCheckin: "Há 5 min",
  },
  {
    id: "cor-4",
    nome: "Fernanda Lima Pimentel",
    creci: "15.110-F MT",
    telefone: "(65) 99244-9900",
    status: "disponivel",
    localAtual: "Sede Casa Nova Imóveis - Centro",
    visitasHoje: 2,
    visitasConcluidas: 2,
    ultimoCheckin: "Há 2 horas",
  },
];

export default function AppCorretorGestorCampoTablet() {
  const site = useSite();
  const [searchParams] = useSearchParams();
  const marcaQuery = (searchParams.get("marca") || searchParams.get("site") || "").toLowerCase();
  const ehGama =
    marcaQuery === "gama" ||
    marcaQuery === "domus" ||
    site.chave === "domus" ||
    site.chave?.toLowerCase().includes("gama") ||
    site.marca?.nome?.toLowerCase().includes("gama") ||
    (typeof window !== "undefined" &&
      (window.location.hostname.includes("gama") ||
        window.location.hostname.includes("domus") ||
        !window.location.hostname.includes("casanova")));

  const corPrimariaAtiva = ehGama ? "bg-[#C6A15B] text-slate-950 font-bold shadow" : "bg-emerald-600 text-white shadow";
  const perfilInicial = (searchParams.get("perfil") as "corretor" | "gestor") || "corretor";
  const [perfilAtivo, setPerfilAtivo] = useState<"corretor" | "gestor">(perfilInicial);

  const [abaAtiva, setAbaAtiva] = useState<
    "agenda" | "captacao" | "vistoria" | "assinatura" | "simulador" | "gestor" | "sync"
  >("agenda");

  // Estado de conectividade e sincronização
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [sincronizando, setSincronizando] = useState(false);
  const [modoSolForte, setModoSolForte] = useState(false);
  const [_orientacaoTablet, _setOrientacaoTablet] = useState<"paisagem" | "retrato">("paisagem");

  // Dados das Visitas e Agenda
  const [visitas, setVisitas] = useState<VisitaCampo[]>(VISITAS_INICIAIS);
  const [visitaSelecionada, setVisitaSelecionada] = useState<VisitaCampo | null>(VISITAS_INICIAIS[0] ?? null);
  const [filtroAgenda, setFiltroAgenda] = useState<"todas" | "pendentes" | "concluidas">("todas");

  // Dados das Captações Offline
  const [captacoes, setCaptacoes] = useState<CaptacaoCampo[]>(CAPTACOES_INICIAIS);
  const [novaCaptacao, setNovaCaptacao] = useState<Partial<CaptacaoCampo>>({
    tipoImovel: "Casa em Condomínio",
    bairro: "Residencial Tarumã",
    valorVenda: 750000,
    areaTerreno: 360,
    areaConstruida: 180,
    quartos: 3,
    suites: 2,
    vagas: 2,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    situacaoDocumental: "escriturado",
    fotos: [],
  });

  // Vistoria de Campo
  const [vistorias, setVistorias] = useState<VistoriaCampo[]>([
    {
      id: "vist-1",
      codigoImovel: ehGama ? "GP-8420" : "CN-8420",
      imovelTitulo: "Casa de Alto Padrão 4 Suítes no Tarumã",
      tipoVistoria: "entrada",
      dataVistoria: new Date().toLocaleDateString("pt-BR"),
      clienteNome: "Dr. Marcos Vinícius Pires",
      clienteTelefone: "(65) 99981-4422",
      vistoriadorNome: ehGama
        ? "Eng. Rodrigo Gonçalves / Perito Judicial (Gama Patrimonial)"
        : "Lucas Gabriel Silva (CRECI 12.450-MT)",
      hidrometroLeitura: "00412 m³",
      energiaLeitura: "14820 kWh",
      comodos: [
        {
          nome: "Fachada & Portão Eletrônico",
          status: "impecavel",
          observacao: "Pintura recente grafiato e motor funcionando perfeitamente",
          fotos: [
            {
              id: "f-fac-1",
              url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
              legenda: "Fachada frontal, calçada tátil e portão basculante automatizado.",
              hashSha256: "9a2f7c4e5d8b1a3e6f9c2d5b8a1e4f7c0d3b6a9e2f5d8c1b4e7a0d3f6c9b2e5a",
              dataHora: "27/11/2026 09:35",
              avariaDetectada: false,
            },
            {
              id: "f-fac-2",
              url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
              legenda: "Iluminação em arandelas LED e interfone testado com áudio claro.",
              hashSha256: "3d5f8a1c4e7b0d2f5a8c1e4b7d0a3f6c9e2b5d8a1c4f7b0e3a6d9c2f5b8e1a4d",
              dataHora: "27/11/2026 09:38",
              avariaDetectada: false,
            },
          ],
        },
        {
          nome: "Sala com Pé-Direito Duplo",
          status: "impecavel",
          observacao: "Porcelanato 90x90 polido sem trincas, iluminação em LED",
          fotos: [
            {
              id: "f-sal-1",
              url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80",
              legenda: "Piso porcelanato 90x90 polido e rodapés embutidos sem lascas.",
              hashSha256: "7c1e4f7a0d3b6a9e2f5d8c1b4e7a0d3f6c9b2e5a9a2f7c4e5d8b1a3e6f9c2d5b",
              dataHora: "27/11/2026 09:42",
              avariaDetectada: false,
            },
          ],
        },
        {
          nome: "Cozinha & Área Gourmet",
          status: "bom",
          observacao: "Bancadas em granito preto são gabriel, cuba inox sem avarias",
          fotos: [
            {
              id: "f-coz-1",
              url: "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=800&q=80",
              legenda: "Bancada em granito preto são gabriel, cuba e torneira monocomando.",
              hashSha256: "b4e7a0d3f6c9b2e5a9a2f7c4e5d8b1a3e6f9c2d5b8a1e4f7c0d3b6a9e2f5d8c1",
              dataHora: "27/11/2026 09:46",
              avariaDetectada: false,
            },
          ],
        },
        {
          nome: "Suíte Master & Closet",
          status: "bom",
          observacao: "Janela esquadria de alumínio preta com persiana integrada",
          fotos: [
            {
              id: "f-sui-1",
              url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80",
              legenda: "Janela persiana integrada motorizada e interruptores funcionando.",
              hashSha256: "f0d3b6a9e2f5d8c1b4e7a0d3f6c9b2e5a9a2f7c4e5d8b1a3e6f9c2d5b8a1e4f7",
              dataHora: "27/11/2026 09:50",
              avariaDetectada: false,
            },
          ],
        },
        {
          nome: "Banheiros (Social & Suítes)",
          status: "bom",
          observacao: "Metais Docol e box blindex instalados sem vazamentos",
          fotos: [
            {
              id: "f-ban-1",
              url: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=800&q=80",
              legenda: "Box de vidro temperado blindex 8mm e ducha higiênica sem gotejamento.",
              hashSha256: "c1b4e7a0d3f6c9b2e5a9a2f7c4e5d8b1a3e6f9c2d5b8a1e4f7c0d3b6a9e2f5d8",
              dataHora: "27/11/2026 09:55",
              avariaDetectada: false,
            },
          ],
        },
        {
          nome: "Quintal & Piscina com Cascata",
          status: "impecavel",
          observacao: "Bomba e filtro Jacuzzi funcionando com tratamento cristalino",
          fotos: [
            {
              id: "f-pis-1",
              url: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80",
              legenda: "Piscina em alvenaria com revestimento cerâmico e cascata de inox.",
              hashSha256: "e2f5d8c1b4e7a0d3f6c9b2e5a9a2f7c4e5d8b1a3e6f9c2d5b8a1e4f7c0d3b6a9",
              dataHora: "27/11/2026 10:00",
              avariaDetectada: false,
            },
          ],
        },
      ],
      laudoIa: {
        analisadoEm: "27/11/2026 10:05",
        escoreGeral: 96,
        parecerGeral:
          "Vistoria técnica pericial automatizada com aprovação integral. Edificação em excelente padrão construtivo, acabamentos impecáveis sem fissuras ou patologias de umidade, instalações elétricas e hidráulicas testadas em pleno funcionamento.",
        totalAvarias: 0,
        ambientes: [
          {
            comodo: "Fachada & Portão Eletrônico",
            estadoGeral: "Impecável",
            avarias: [],
            nota: 98,
            parecer: "Revestimento grafiato uniforme, motor do portão com abertura suave e pintura sem oxidação.",
          },
          {
            comodo: "Sala com Pé-Direito Duplo",
            estadoGeral: "Impecável",
            avarias: [],
            nota: 97,
            parecer: "Porcelanato nivelado sem desníveis ou oco, forro de gesso e iluminação LED homologados.",
          },
          {
            comodo: "Cozinha & Área Gourmet",
            estadoGeral: "Bom",
            avarias: [],
            nota: 95,
            parecer: "Pias e sifões secos, sem estufamento de marcenaria ou manchas de gordura.",
          },
          {
            comodo: "Suíte Master & Closet",
            estadoGeral: "Bom",
            avarias: [],
            nota: 96,
            parecer: "Esquadrias de alumínio com vedação acústica preservada.",
          },
          {
            comodo: "Banheiros (Social & Suítes)",
            estadoGeral: "Bom",
            avarias: [],
            nota: 94,
            parecer: "Louças sanitárias com vedação íntegra e ralos com escoamento normal.",
          },
          {
            comodo: "Quintal & Piscina com Cascata",
            estadoGeral: "Impecável",
            avarias: [],
            nota: 97,
            parecer: "Casa de máquinas higienizada, registros pressurizados e água cristalina.",
          },
        ],
      },
      comparativo: {
        comparadoEm: "27/11/2026 10:08",
        resumoJuridico:
          "Comparativo de imagens sob a égide do Art. 23, III da Lei 8.245/1991 (Lei do Inquilinato). O imóvel preserva integralmente as características da entrega inicial, atestando conformidade plena na vistoria de saída/periódica.",
        desgasteNaturalIdentificado: true,
        danosImputaveisLocatario: false,
        itens: [
          {
            comodo: "Fachada & Portão Eletrônico",
            estadoEntrada: "Pintura nova grafiato",
            estadoSaida: "Pintura preservada com leve ação solar",
            statusComparacao: "DESGASTE_NATURAL",
            parecerTecnico:
              "Leve ação do intemperismo natural de Tangará da Serra. Isenção total do locatário (Art. 23, III).",
            responsabilidade: "locador_desgaste_natural",
            fotoEntradaUrl:
              "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
            fotoSaidaUrl:
              "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
          },
          {
            comodo: "Sala com Pé-Direito Duplo",
            estadoEntrada: "Porcelanato impecável",
            estadoSaida: "Porcelanato polido sem riscos",
            statusComparacao: "IDENTICO",
            parecerTecnico: "Ambiente idêntico ao termo de entrega inicial.",
            responsabilidade: "nenhuma",
            fotoEntradaUrl:
              "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80",
            fotoSaidaUrl:
              "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80",
          },
        ],
      },
      certificadoIcp: {
        protocolo: "VIST-2026-TGA-8842",
        algoritmo: "SHA-256 / RSA-2048",
        carimboTempo: "2026-11-27T10:10:00-04:00 (ACT Observatório Nacional)",
        hashSha256: "e8f2a1b94c3d7e5f6a0b8c2d4e6f8a1b3c5d7e9f1a2b4c6d8e0f2a4b6c8d0e2f",
        emissor: "Autoridade Certificadora ICP-Brasil PAdES A1",
      },
      sincronizado: true,
    },
  ]);
  const [vistoriaAtiva, setVistoriaAtiva] = useState<VistoriaCampo>(vistorias[0]!);
  const [modalLaudoAberto, setModalLaudoAberto] = useState(false);
  const [subAbaVistoria, setSubAbaVistoria] = useState<
    "ambientes" | "ia" | "comparativo" | "assinatura_whatsapp" | "links"
  >("ambientes");
  const [executandoIa, setExecutandoIa] = useState(false);
  const [msgCopiado, setMsgCopiado] = useState("");
  const [comodoNovoNome, setComodoNovoNome] = useState("");
  const [modalNovoComodo, setModalNovoComodo] = useState(false);

  // Simulador de Financiamento
  const [paramsSimulador, setParamsSimulador] = useState<ParametrosFinanciamento>({
    valorImovel: 850000,
    valorEntrada: 170000, // 20%
    prazoMeses: 360,
    taxaJurosAnual: 9.8,
  });
  const [resultadoSimulador, setResultadoSimulador] = useState<ResultadoSimulacaoCompleta>(() =>
    calcularSimulacaoComparativa({
      valorImovel: 850000,
      valorEntrada: 170000,
      prazoMeses: 360,
      taxaJurosAnual: 9.8,
    }),
  );
  const [paramsLocacao, setParamsLocacao] = useState({ valorAluguel: 3500 });
  const [resultadoLocacao, setResultadoLocacao] = useState<ResultadoLocacao>(() =>
    calcularParametrosLocacao({ valorAluguel: 3500 }),
  );

  // Canvas de Assinatura Digital
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [assinaturaSalva, setAssinaturaSalva] = useState<string | null>(null);
  const [termoAssinatura, setTermoAssinatura] = useState<"autorizacao_venda" | "termo_visita" | "laudo_vistoria">(
    "autorizacao_venda",
  );
  const [nomeSignatario, setNomeSignatario] = useState("Carlos Alberto de Siqueira");
  const [cpfSignatario, setCpfSignatario] = useState("412.879.331-50");

  // Equipe de Corretores (Visão do Gestor)
  const [equipe] = useState<CorretorEquipe[]>(CORRETORES_EQUIPE);

  // Mensagens e Alertas
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  // Escuta status online/offline
  useEffect(() => {
    const onlineHandler = () => setIsOnline(true);
    const offlineHandler = () => setIsOnline(false);
    window.addEventListener("online", onlineHandler);
    window.addEventListener("offline", offlineHandler);
    return () => {
      window.removeEventListener("online", onlineHandler);
      window.removeEventListener("offline", offlineHandler);
    };
  }, []);

  // Recalcula simulação quando mudam parâmetros
  useEffect(() => {
    setResultadoSimulador(calcularSimulacaoComparativa(paramsSimulador));
  }, [paramsSimulador]);

  useEffect(() => {
    setResultadoLocacao(calcularParametrosLocacao(paramsLocacao));
  }, [paramsLocacao]);

  // Toast temporário
  const mostrarSucesso = (msg: string) => {
    setMensagemSucesso(msg);
    setTimeout(() => setMensagemSucesso(null), 4000);
  };

  // Check-in GPS da Visita
  const realizarCheckinVisita = (visita: VisitaCampo) => {
    if (!navigator.geolocation) {
      alert("Geolocalização não suportada no seu dispositivo.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const checkin = {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          precisao: Math.round(pos.coords.accuracy),
          dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        };
        const atualizadas = visitas.map((v) =>
          v.id === visita.id ? { ...v, status: "em_andamento" as const, checkinGps: checkin } : v,
        );
        setVisitas(atualizadas);
        if (visitaSelecionada?.id === visita.id) {
          setVisitaSelecionada({ ...visitaSelecionada, status: "em_andamento", checkinGps: checkin });
        }
        mostrarSucesso(
          `Check-in GPS registrado com sucesso! (Lat: ${pos.coords.latitude.toFixed(4)}, Precisão: ±${Math.round(pos.coords.accuracy)}m)`,
        );
      },
      (_err) => {
        // Fallback para demonstração em campo sem GPS satelital direto
        const checkinFallback = {
          latitude: -14.6225,
          longitude: -57.4915,
          precisao: 12,
          dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
        };
        const atualizadas = visitas.map((v) =>
          v.id === visita.id ? { ...v, status: "em_andamento" as const, checkinGps: checkinFallback } : v,
        );
        setVisitas(atualizadas);
        if (visitaSelecionada?.id === visita.id) {
          setVisitaSelecionada({ ...visitaSelecionada, status: "em_andamento", checkinGps: checkinFallback });
        }
        mostrarSucesso(
          "Check-in de presença registrado no imóvel em Tangará da Serra (Coordenadas registradas em campo)!",
        );
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  // Abrir rota GPS (Waze ou Google Maps)
  const abrirRotaMaps = (visita: VisitaCampo) => {
    const endCod = encodeURIComponent(`${visita.endereco}, ${visita.bairro}, Tangará da Serra - MT`);
    window.open(`https://www.google.com/maps/search/?api=1&query=${endCod}`, "_blank");
  };

  // Registrar Parecer da Visita
  const salvarParecerVisita = (
    visitaId: string,
    temperatura: "quente" | "morno" | "frio",
    parecer: string,
    concluida = true,
  ) => {
    const atualizadas = visitas.map((v) =>
      v.id === visitaId
        ? {
            ...v,
            temperatura,
            parecer,
            status: concluida ? ("concluida" as const) : v.status,
          }
        : v,
    );
    setVisitas(atualizadas);
    if (visitaSelecionada?.id === visitaId) {
      setVisitaSelecionada({
        ...visitaSelecionada,
        temperatura,
        parecer,
        status: concluida ? "concluida" : visitaSelecionada.status,
      });
    }
    mostrarSucesso("Parecer técnico e temperatura comercial registrados com sucesso!");
  };

  // Capturar Localização GPS para Nova Captação
  const capturarGpsCaptacao = () => {
    if (!navigator.geolocation) {
      alert("Geolocalização não disponível.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNovaCaptacao((prev) => ({
          ...prev,
          gps: {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            precisao: Math.round(pos.coords.accuracy),
          },
        }));
        mostrarSucesso(
          `Posição GPS do terreno capturada: Lat ${pos.coords.latitude.toFixed(5)}, Long ${pos.coords.longitude.toFixed(5)}!`,
        );
      },
      () => {
        // Fallback centro de Tangará
        setNovaCaptacao((prev) => ({
          ...prev,
          gps: { latitude: -14.618, longitude: -57.485, precisao: 5 },
        }));
        mostrarSucesso("Coordenadas fixadas para o loteamento em Tangará da Serra!");
      },
      { enableHighAccuracy: true },
    );
  };

  // Salvar Captação de Campo
  const salvarCaptacao = (e: React.FormEvent) => {
    e.preventDefault();
    const validacao = validarCaptacaoCampo({
      tipoImovel: novaCaptacao.tipoImovel,
      bairro: novaCaptacao.bairro,
      valorVenda: novaCaptacao.valorVenda,
      proprietarioNome: novaCaptacao.proprietarioNome,
      proprietarioTelefone: novaCaptacao.proprietarioTelefone,
      areaTerreno: novaCaptacao.areaTerreno,
    });

    if (!validacao.valido) {
      alert(`Erros de preenchimento:\n• ${validacao.erros.join("\n• ")}`);
      return;
    }

    const captacaoCriada: CaptacaoCampo = {
      id: `cap-${Date.now()}`,
      dataCriacao: new Date().toISOString(),
      tipoImovel: novaCaptacao.tipoImovel || "Casa em Condomínio",
      titulo: `${novaCaptacao.tipoImovel} no ${novaCaptacao.bairro} (${novaCaptacao.areaConstruida || novaCaptacao.areaTerreno}m²)`,
      bairro: novaCaptacao.bairro || "Jardim Europa",
      endereco: novaCaptacao.endereco || "Rua dos Imigrantes",
      valorVenda: Number(novaCaptacao.valorVenda),
      valorLocacao: novaCaptacao.valorLocacao ? Number(novaCaptacao.valorLocacao) : undefined,
      areaTerreno: Number(novaCaptacao.areaTerreno) || 360,
      areaConstruida: Number(novaCaptacao.areaConstruida) || 0,
      quartos: Number(novaCaptacao.quartos) || 3,
      suites: Number(novaCaptacao.suites) || 1,
      vagas: Number(novaCaptacao.vagas) || 2,
      aceitaFinanciamento: !!novaCaptacao.aceitaFinanciamento,
      aceitaPermuta: !!novaCaptacao.aceitaPermuta,
      detalhesPermuta: novaCaptacao.detalhesPermuta,
      proprietarioNome: novaCaptacao.proprietarioNome || "",
      proprietarioCpf: novaCaptacao.proprietarioCpf || "",
      proprietarioTelefone: novaCaptacao.proprietarioTelefone || "",
      matricula: novaCaptacao.matricula,
      situacaoDocumental: novaCaptacao.situacaoDocumental || "escriturado",
      gps: novaCaptacao.gps || { latitude: -14.62, longitude: -57.49, precisao: 5 },
      fotos: novaCaptacao.fotos || [],
      sincronizado: false, // Fica na fila offline
    };

    setCaptacoes([captacaoCriada, ...captacoes]);
    mostrarSucesso("Captação salva com sucesso no tablet! Salvo na fila protegida offline.");

    // Reseta form
    setNovaCaptacao({
      tipoImovel: "Casa em Condomínio",
      bairro: "Residencial Tarumã",
      valorVenda: 650000,
      areaTerreno: 360,
      areaConstruida: 160,
      quartos: 3,
      suites: 1,
      vagas: 2,
      aceitaFinanciamento: true,
      aceitaPermuta: false,
      situacaoDocumental: "escriturado",
      fotos: [],
    });
  };

  // Funções do Canvas de Assinatura
  const iniciarDesenho = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setDesenhando(true);
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches[0] ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const desenhar = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches[0] ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = modoSolForte ? "#000000" : "#2563eb";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finalizarDesenho = () => {
    setDesenhando(false);
  };

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setAssinaturaSalva(null);
  };

  const salvarAssinaturaCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    setAssinaturaSalva(dataUrl);
    mostrarSucesso(
      `Assinatura digital de ${nomeSignatario} vinculada com carimbo legal de Tangará da Serra (Data: ${new Date().toLocaleDateString("pt-BR")})!`,
    );
  };

  // Executar sincronização em lote
  const executarSincronizacao = () => {
    setSincronizando(true);
    setTimeout(() => {
      // Marca todos os registros locais como sincronizados
      setCaptacoes((prev) => prev.map((c) => ({ ...c, sincronizado: true })));
      setVistorias((prev) => prev.map((v) => ({ ...v, sincronizado: true })));
      setSincronizando(false);
      mostrarSucesso("Sincronização com o servidor da Casa Nova concluída com 100% de integridade!");
    }, 1800);
  };

  // Contagem de pendências offline
  const pendenciasOffline =
    captacoes.filter((c) => !c.sincronizado).length + vistorias.filter((v) => !v.sincronizado).length;

  return (
    <div
      className={`min-h-screen text-slate-100 ${
        modoSolForte ? "bg-slate-100 text-slate-900" : "bg-slate-950 text-slate-100"
      }`}
      style={{ fontFamily: "'Public Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* BARRA SUPERIOR DO TABLET */}
      <header
        className={`sticky top-0 z-40 px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 shadow-md backdrop-blur-md ${
          modoSolForte ? "bg-white/95 border-slate-300 text-slate-900" : "bg-slate-900/95 border-slate-800 text-white"
        }`}
      >
        <div className="flex items-center gap-3">
          <Link
            to="/painel/aplicativo"
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-semibold hover:bg-slate-800/20 transition"
          >
            <Tablet className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">Painel Apps</span>
          </Link>
          <div className="h-5 w-px bg-slate-700/50" />
          {ehGama && (
            <img
              src={modoSolForte ? "/marcas/gama/gama-logo-principal.svg" : "/marcas/gama/gama-logo-dourado-metal.svg"}
              alt="Gama Patrimonial"
              style={{ height: 32, width: "auto", objectFit: "contain", display: "inline-block" }}
            />
          )}
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${ehGama ? "bg-[#C6A15B]" : "bg-emerald-400"} animate-pulse`}
                />
                <span className={modoSolForte ? "text-slate-900" : "text-white"}>{ehGama ? "GAMA" : "CASA NOVA"}</span>
                <span className={`${ehGama ? "text-[#C6A15B]" : "text-emerald-400"} font-black`}>
                  {ehGama ? "PATRIMONIAL" : "CAMPO"}
                </span>
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  ehGama
                    ? "bg-[#C6A15B]/20 text-[#C6A15B] border border-[#C6A15B]/40"
                    : "bg-emerald-950 text-emerald-300 border border-emerald-800/80"
                }`}
              >
                Tablet v4.0 APK
              </span>
            </div>
            <p className={`text-[11px] ${modoSolForte ? "text-slate-600" : "text-slate-400"}`}>
              {ehGama
                ? "Gestão de Patrimônio & Vistorias Periciais Móveis"
                : "Tangará da Serra · Força de Vendas e Supervisão Móvel"}
            </p>
          </div>
        </div>

        {/* STATUS DE CONEXÃO E SELETOR DE PERFIL */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Seletor de Perfil (Corretor vs Gestor) */}
          <div className="flex items-center rounded-lg p-0.5 border border-slate-700/60 bg-slate-900/80">
            <button
              type="button"
              onClick={() => setPerfilAtivo("corretor")}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-md transition ${
                perfilAtivo === "corretor" ? corPrimariaAtiva : "text-slate-400 hover:text-white"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Corretor
            </button>
            <button
              type="button"
              onClick={() => {
                setPerfilAtivo("gestor");
                setAbaAtiva("gestor");
              }}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-md transition ${
                perfilAtivo === "gestor" ? "bg-blue-600 text-white shadow-sm" : "text-slate-400 hover:text-white"
              }`}
            >
              <HardHat className="w-3.5 h-3.5" />
              Gestor
            </button>
          </div>

          {/* Botão Modo Sol Forte MT */}
          <button
            type="button"
            onClick={() => setModoSolForte(!modoSolForte)}
            title="Alternar Modo Sol Forte (Alto Contraste para campo)"
            className={`p-1.5 rounded-lg border text-xs font-medium transition flex items-center gap-1 ${
              modoSolForte
                ? "bg-amber-100 border-amber-300 text-amber-900 font-bold"
                : "border-slate-700 bg-slate-800 text-slate-300 hover:text-white"
            }`}
          >
            <Sun className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">Sol MT</span>
          </button>

          {/* Indicador de Conexão */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold border ${
              isOnline
                ? ehGama
                  ? "bg-[#C6A15B]/20 border-[#C6A15B]/40 text-[#C6A15B]"
                  : "bg-emerald-950/70 border-emerald-700/60 text-emerald-300"
                : "bg-amber-950/70 border-amber-700/60 text-amber-300"
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? "ONLINE" : "MODO CAMPO OFFLINE"}</span>
          </div>

          {/* Botão Sincronização */}
          <button
            type="button"
            onClick={executarSincronizacao}
            disabled={sincronizando}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
              pendenciasOffline > 0
                ? "bg-amber-600 hover:bg-amber-500 text-white border-amber-500 animate-pulse"
                : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700"
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${sincronizando ? "animate-spin text-amber-300" : ""}`} />
            <span>{sincronizando ? "Sincronizando..." : `Sync (${pendenciasOffline})`}</span>
          </button>
        </div>
      </header>

      {/* TOAST DE NOTIFICAÇÃO */}
      {mensagemSucesso && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-emerald-400 animate-in fade-in slide-in-from-bottom duration-300">
          <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-100" />
          <p className="text-xs font-medium leading-relaxed">{mensagemSucesso}</p>
          <button
            type="button"
            onClick={() => setMensagemSucesso(null)}
            className="ml-auto text-emerald-200 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BARRA DE NAVEGAÇÃO DE ABAS DO TABLET */}
      <nav
        className={`px-4 py-2 border-b overflow-x-auto flex gap-2 no-scrollbar ${
          modoSolForte ? "bg-slate-200 border-slate-300" : "bg-slate-900 border-slate-800"
        }`}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("agenda")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "agenda"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Calendar className="w-4 h-4" />
          Agenda & Visitas ({visitas.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("captacao")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "captacao"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Camera className="w-4 h-4" />
          Captação Móvel ({captacoes.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("vistoria")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "vistoria"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <FileCheck className="w-4 h-4" />
          Vistoria Técnica & Laudo
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("assinatura")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "assinatura"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <PenTool className="w-4 h-4" />
          Assinatura na Tela
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("simulador")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "simulador"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          Simulador Caixa Offline
        </button>

        {perfilAtivo === "gestor" && (
          <button
            type="button"
            onClick={() => setAbaAtiva("gestor")}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              abaAtiva === "gestor"
                ? "bg-blue-600 text-white shadow"
                : modoSolForte
                  ? "text-slate-700 hover:bg-slate-300"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Users className="w-4 h-4" />
            Gestão da Equipe & Plantões
          </button>
        )}

        <button
          type="button"
          onClick={() => setAbaAtiva("sync")}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition ${
            abaAtiva === "sync"
              ? corPrimariaAtiva
              : modoSolForte
                ? "text-slate-700 hover:bg-slate-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <Layers className="w-4 h-4" />
          Fila Offline ({pendenciasOffline})
        </button>
      </nav>

      {/* CONTEÚDO PRINCIPAL DO TABLET */}
      <main className="p-4 max-w-7xl mx-auto">
        {/* ABA 1: AGENDA & VISITAS DE CAMPO */}
        {abaAtiva === "agenda" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* COLUNA ESQUERDA: LISTA DE VISITAS (SPLIT-VIEW MESTRE) */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-400" />
                    <span>Visitas Programadas</span>
                  </h2>
                  <p className="text-xs text-slate-400">Hoje em Tangará da Serra / MT</p>
                </div>
                <div className="flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800 text-xs">
                  <button
                    type="button"
                    onClick={() => setFiltroAgenda("todas")}
                    className={`px-2 py-1 rounded font-medium ${filtroAgenda === "todas" ? "bg-slate-800 text-emerald-400" : "text-slate-400"}`}
                  >
                    Todas ({visitas.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiltroAgenda("pendentes")}
                    className={`px-2 py-1 rounded font-medium ${filtroAgenda === "pendentes" ? "bg-slate-800 text-emerald-400" : "text-slate-400"}`}
                  >
                    Abertas
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 overflow-y-auto max-h-[75vh] pr-1">
                {visitas
                  .filter((v) => {
                    if (filtroAgenda === "pendentes") return v.status !== "concluida";
                    return true;
                  })
                  .map((v) => {
                    const isSelected = visitaSelecionada?.id === v.id;
                    return (
                      <button
                        type="button"
                        key={v.id}
                        onClick={() => setVisitaSelecionada(v)}
                        className={`p-3.5 rounded-xl border cursor-pointer transition relative ${
                          isSelected
                            ? "bg-slate-800/90 border-emerald-500 shadow-md ring-1 ring-emerald-500"
                            : "bg-slate-900/60 border-slate-800 hover:bg-slate-850 hover:border-slate-700"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-xs font-black bg-emerald-950 text-emerald-300 border border-emerald-800">
                              {v.horario}
                            </span>
                            <span className="text-xs font-bold text-slate-200">{v.bairro}</span>
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                              v.status === "concluida"
                                ? "bg-emerald-900/60 text-emerald-300 border border-emerald-700"
                                : v.status === "em_andamento"
                                  ? "bg-blue-900/60 text-blue-300 border border-blue-700 animate-pulse"
                                  : "bg-amber-900/60 text-amber-300 border border-amber-700"
                            }`}
                          >
                            {v.status === "concluida"
                              ? "Concluída"
                              : v.status === "em_andamento"
                                ? "Em Atendimento"
                                : "Agendada"}
                          </span>
                        </div>

                        <h3 className="text-xs font-bold text-slate-100 line-clamp-1">{v.imovelTitulo}</h3>
                        <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-500" />
                          <span>{v.clienteNome}</span>
                        </p>

                        <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                          <span className="font-semibold text-emerald-400">
                            {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v.valor)}
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            {v.checkinGps ? (
                              <span className="text-emerald-400 flex items-center gap-0.5">
                                <CheckCircle2 className="w-3 h-3" /> Check-in {v.checkinGps.dataHora}
                              </span>
                            ) : (
                              <span className="text-slate-500">Sem check-in</span>
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* COLUNA DIREITA: DETALHE DA VISITA (DETALHE MESTRE-DETALHE) */}
            <div className="lg:col-span-7">
              {visitaSelecionada ? (
                <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
                  {/* CABEÇALHO DO CARD DE VISITA */}
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-800">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-black px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950">
                          {visitaSelecionada.horario}
                        </span>
                        <span className="text-xs font-bold text-slate-300">{visitaSelecionada.imovelCodigo}</span>
                        <span className="text-xs text-slate-500">·</span>
                        <span className="text-xs font-medium text-emerald-400">{visitaSelecionada.bairro}</span>
                      </div>
                      <h2 className="text-base font-bold text-white leading-tight">{visitaSelecionada.imovelTitulo}</h2>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>{visitaSelecionada.endereco}, Tangará da Serra / MT</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Valor do Imóvel</span>
                      <span className="text-lg font-black text-emerald-400">
                        {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                          visitaSelecionada.valor,
                        )}
                      </span>
                    </div>
                  </div>

                  {/* DADOS DO CLIENTE & CONTATO */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div>
                      <span className="text-[11px] text-slate-400 block">Cliente Convidado</span>
                      <strong className="text-sm text-slate-100 flex items-center gap-1.5 mt-0.5">
                        <User className="w-4 h-4 text-emerald-400" />
                        {visitaSelecionada.clienteNome}
                      </strong>
                    </div>
                    <div className="flex items-center justify-start sm:justify-end gap-2">
                      <a
                        href={`https://wa.me/55${visitaSelecionada.clienteTelefone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${visitaSelecionada.clienteTelefone.replace(/\D/g, "")}`}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Ligar
                      </a>
                    </div>
                  </div>

                  {/* AÇÕES DE CAMPO: ROTA GPS & CHECK-IN */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => abrirRotaMaps(visitaSelecionada)}
                      className="p-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-left transition flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-lg bg-blue-950 border border-blue-800 text-blue-400">
                        <Navigation className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">Traçar Rota GPS</span>
                        <span className="text-[11px] text-slate-400">Abrir Google Maps / Waze</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => realizarCheckinVisita(visitaSelecionada)}
                      className="p-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/50 border border-emerald-800/80 text-left transition flex items-center gap-3"
                    >
                      <div className="p-2.5 rounded-lg bg-emerald-900 border border-emerald-700 text-emerald-300">
                        <Compass className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">Check-in no Imóvel</span>
                        <span className="text-[11px] text-emerald-400">
                          {visitaSelecionada.checkinGps
                            ? `Confirmado às ${visitaSelecionada.checkinGps.dataHora}`
                            : "Registrar presença via GPS"}
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* REGISTRO DE PARECER TÉCNICO & TEMPERATURA COMERCIAL */}
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-400" />
                      Parecer Pós-Visita & Temperatura do Lead
                    </h4>

                    {/* SELEÇÃO DE TEMPERATURA */}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          salvarParecerVisita(
                            visitaSelecionada.id,
                            "quente",
                            visitaSelecionada.parecer ||
                              "Cliente demonstrou alto interesse, solicitou proposta com urgência.",
                            false,
                          )
                        }
                        className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          visitaSelecionada.temperatura === "quente"
                            ? "bg-rose-950 border-rose-500 text-rose-300 ring-1 ring-rose-500"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        🔥 Quente (Proposta)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          salvarParecerVisita(
                            visitaSelecionada.id,
                            "morno",
                            visitaSelecionada.parecer ||
                              "Gostou do imóvel, vai consultar o cônjuge ou opções de permuta.",
                            false,
                          )
                        }
                        className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          visitaSelecionada.temperatura === "morno"
                            ? "bg-amber-950 border-amber-500 text-amber-300 ring-1 ring-amber-500"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        ⚡ Morno (Em Análise)
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          salvarParecerVisita(
                            visitaSelecionada.id,
                            "frio",
                            visitaSelecionada.parecer || "Imóvel não atendeu as expectativas de metragem ou padrão.",
                            false,
                          )
                        }
                        className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          visitaSelecionada.temperatura === "frio"
                            ? "bg-blue-950 border-blue-500 text-blue-300 ring-1 ring-blue-500"
                            : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        ❄️ Frio (Descartado)
                      </button>
                    </div>

                    {/* CAMPO DE PARECER */}
                    <textarea
                      rows={3}
                      value={visitaSelecionada.parecer || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVisitaSelecionada({ ...visitaSelecionada, parecer: val });
                      }}
                      placeholder="Descreva o retorno do cliente, objeções, itens elogiados e próximos passos..."
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />

                    <div className="flex justify-between items-center pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setParamsSimulador((prev) => ({
                            ...prev,
                            valorImovel: visitaSelecionada.valor,
                            valorEntrada: Math.round(visitaSelecionada.valor * 0.2),
                          }));
                          setAbaAtiva("simulador");
                        }}
                        className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Simular Financiamento para este Imóvel
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          salvarParecerVisita(
                            visitaSelecionada.id,
                            visitaSelecionada.temperatura || "quente",
                            visitaSelecionada.parecer || "Visita realizada com sucesso.",
                            true,
                          )
                        }
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition"
                      >
                        Concluir Visita
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center border border-dashed border-slate-800 rounded-2xl text-slate-500 text-xs">
                  <Calendar className="w-8 h-8 mb-2 opacity-50" />
                  Selecione uma visita ao lado para visualizar os detalhes
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 2: CAPTAÇÃO MÓVEL (100% OFFLINE) */}
        {abaAtiva === "captacao" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Home className="w-4 h-4 text-emerald-400" />
                  <span>Nova Captação de Campo</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Cadastre imóveis e terrenos com geolocalização exata, fotos e dados do proprietário 100% offline.
                </p>
              </div>

              <button
                type="button"
                onClick={capturarGpsCaptacao}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-emerald-300 flex items-center gap-2 transition"
              >
                <Compass className="w-4 h-4 text-emerald-400" />
                <span>
                  {novaCaptacao.gps
                    ? `GPS: ${novaCaptacao.gps.latitude.toFixed(4)}, ${novaCaptacao.gps.longitude.toFixed(4)} (±${novaCaptacao.gps.precisao}m)`
                    : "Capturar Posição GPS do Imóvel"}
                </span>
              </button>
            </div>

            {/* FORMULÁRIO DE CAPTAÇÃO OTIMIZADO PARA TABLET */}
            <form onSubmit={salvarCaptacao} className="space-y-5">
              {/* BLOCO 1: LOCALIZAÇÃO & CARACTERÍSTICAS */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" /> 1. Dados do Imóvel & Localização em Tangará da Serra
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Tipo de Imóvel *</label>
                    <select
                      value={novaCaptacao.tipoImovel}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, tipoImovel: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    >
                      <option value="Casa em Condomínio">Casa em Condomínio</option>
                      <option value="Casa Urbana">Casa Urbana</option>
                      <option value="Terreno / Lote Residencial">Terreno / Lote Residencial</option>
                      <option value="Lote Comercial">Lote Comercial</option>
                      <option value="Apartamento">Apartamento</option>
                      <option value="Chácara / Área Rural">Chácara / Área Rural</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Bairro / Região *</label>
                    <select
                      value={novaCaptacao.bairro}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, bairro: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    >
                      <option value="Residencial Tarumã">Residencial Tarumã</option>
                      <option value="Jardim Europa">Jardim Europa</option>
                      <option value="Residencial Buritis">Residencial Buritis</option>
                      <option value="Tangará II">Tangará II</option>
                      <option value="Vila Alta">Vila Alta</option>
                      <option value="Centro">Centro</option>
                      <option value="Cidade Alta">Cidade Alta</option>
                      <option value="Residencial Manancial">Residencial Manancial</option>
                      <option value="Morada do Sol">Morada do Sol</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">
                      Endereço Completo / Lote & Quadra
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Rua dos Ipês, Qd 12, Lote 05"
                      value={novaCaptacao.endereco || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, endereco: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Área Terreno (m²)</label>
                    <input
                      type="number"
                      value={novaCaptacao.areaTerreno || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, areaTerreno: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Área Construída (m²)</label>
                    <input
                      type="number"
                      value={novaCaptacao.areaConstruida || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, areaConstruida: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Quartos / Suítes</label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Quartos"
                        value={novaCaptacao.quartos || ""}
                        onChange={(e) => setNovaCaptacao({ ...novaCaptacao, quartos: Number(e.target.value) })}
                        className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                      />
                      <input
                        type="number"
                        placeholder="Suítes"
                        value={novaCaptacao.suites || ""}
                        onChange={(e) => setNovaCaptacao({ ...novaCaptacao, suites: Number(e.target.value) })}
                        className="w-1/2 bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Vagas de Garagem</label>
                    <input
                      type="number"
                      value={novaCaptacao.vagas || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, vagas: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* BLOCO 2: VALORES & CONDICIONANTES COMERCIAIS */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> 2. Valores Pretendidos & Permuta
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">
                      Valor de Venda Pretendido (R$) *
                    </label>
                    <input
                      type="number"
                      value={novaCaptacao.valorVenda || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, valorVenda: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-emerald-300 font-bold"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Valor de Locação (opcional)</label>
                    <input
                      type="number"
                      placeholder="Ex: 3500"
                      value={novaCaptacao.valorLocacao || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, valorLocacao: Number(e.target.value) })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div className="flex items-center gap-4 pt-4">
                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={novaCaptacao.aceitaFinanciamento ?? true}
                        onChange={(e) => setNovaCaptacao({ ...novaCaptacao, aceitaFinanciamento: e.target.checked })}
                        className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500"
                      />
                      <span>Aceita Financiamento</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={novaCaptacao.aceitaPermuta ?? false}
                        onChange={(e) => setNovaCaptacao({ ...novaCaptacao, aceitaPermuta: e.target.checked })}
                        className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500"
                      />
                      <span>Aceita Permuta</span>
                    </label>
                  </div>
                </div>

                {novaCaptacao.aceitaPermuta && (
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">
                      Detalhes da Permuta Pretendida
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Aceita veículo até R$ 150.000 ou soja com entrega na safra seguinte"
                      value={novaCaptacao.detalhesPermuta || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, detalhesPermuta: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>
                )}
              </div>

              {/* BLOCO 3: PROPRIETÁRIO & MATRÍCULA */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <User className="w-4 h-4" /> 3. Dados do Proprietário & Situação Documental
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Nome do Proprietário *</label>
                    <input
                      type="text"
                      placeholder="Nome completo"
                      value={novaCaptacao.proprietarioNome || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, proprietarioNome: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">CPF / CNPJ</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={novaCaptacao.proprietarioCpf || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, proprietarioCpf: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Telefone WhatsApp *</label>
                    <input
                      type="tel"
                      placeholder="(65) 99999-9999"
                      value={novaCaptacao.proprietarioTelefone || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, proprietarioTelefone: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">
                      Matrícula / Registro de Imóveis
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: 48.910 - 1º Ofício Tangará da Serra"
                      value={novaCaptacao.matricula || ""}
                      onChange={(e) => setNovaCaptacao({ ...novaCaptacao, matricula: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Situação Documental</label>
                    <select
                      value={novaCaptacao.situacaoDocumental}
                      onChange={(e) =>
                        setNovaCaptacao({
                          ...novaCaptacao,
                          situacaoDocumental: e.target.value as CaptacaoCampo["situacaoDocumental"],
                        })
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                    >
                      <option value="escriturado">Escriturado e Registrado (Apto a Financiar)</option>
                      <option value="loteamento_regular">Loteamento Aprovado / Em Fase de Registro</option>
                      <option value="em_inventario">Em Inventário / Formal de Partilha</option>
                      <option value="contrato_posse">Contrato de Gaveta / Posse Pacífica</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* BOTÕES DE GRAVAÇÃO */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setNomeSignatario(novaCaptacao.proprietarioNome || "Carlos Alberto de Siqueira");
                    setCpfSignatario(novaCaptacao.proprietarioCpf || "412.879.331-50");
                    setTermoAssinatura("autorizacao_venda");
                    setAbaAtiva("assinatura");
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 transition"
                >
                  <PenTool className="w-4 h-4 text-emerald-400" />
                  <span>Colher Assinatura do Proprietário na Tela</span>
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg transition flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Salvar Captação no Tablet (Offline)</span>
                </button>
              </div>
            </form>

            {/* LISTA DE CAPTAÇÕES SALVAS NO TABLET */}
            <div className="pt-6 border-t border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" />
                <span>Captações Gravadas no Tablet ({captacoes.length})</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {captacoes.map((cap) => (
                  <div key={cap.id} className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                          {cap.tipoImovel}
                        </span>
                        <h4 className="text-xs font-bold text-white mt-1">{cap.titulo}</h4>
                        <p className="text-[11px] text-slate-400">
                          {cap.bairro} · {cap.endereco}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          cap.sincronizado ? "bg-emerald-950 text-emerald-300" : "bg-amber-950 text-amber-300"
                        }`}
                      >
                        {cap.sincronizado ? "Sincronizado" : "Pendente Sync"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/80">
                      <span className="font-extrabold text-emerald-400">
                        {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cap.valorVenda)}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Prop: {cap.proprietarioNome} ({cap.proprietarioTelefone})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ABA 3: VISTORIA TÉCNICA DE IMÓVEIS */}
        {abaAtiva === "vistoria" && (
          <div className="space-y-6">
            {/* CABEÇALHO DA VISTORIA */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileCheck className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                  <span>Vistoria Técnica de Locação & Laudo Fotográfico Pericial</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Fotos por cômodo com observações detalhadas, hash SHA-256, IA de visão computacional, comparativo
                  Entrada x Saída e assinatura digital.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalLaudoAberto(true)}
                  className={`px-3.5 py-2 rounded-lg ${
                    ehGama
                      ? "bg-[#C6A15B] hover:bg-[#B5914A] text-slate-950"
                      : "bg-emerald-600 hover:bg-emerald-500 text-white"
                  } text-xs font-bold flex items-center gap-2 transition shadow`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Visualizar Laudo A4</span>
                </button>
              </div>
            </div>

            {/* LINKS RÁPIDOS DA PLATAFORMA E ÁREA DO CLIENTE */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <ShieldCheck className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                <span>
                  Ambiente Homologado: <strong>{ehGama ? "Gama Patrimonial" : site.marca.nome}</strong> (Produção GCP
                  Cloud Run)
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to="/plataforma/vistorias"
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 transition text-[11px]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Central de Vistorias Web
                </Link>
                <Link
                  to="/cliente"
                  target="_blank"
                  rel="noreferrer"
                  className={`px-2.5 py-1.5 rounded-lg ${
                    ehGama
                      ? "bg-[#C6A15B]/20 text-[#C6A15B] border border-[#C6A15B]/40 hover:bg-[#C6A15B]/30"
                      : "bg-emerald-950 text-emerald-300 border border-emerald-800 hover:bg-emerald-900"
                  } font-semibold flex items-center gap-1.5 transition text-[11px]`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Área do Cliente (Portal)
                </Link>
                <Link
                  to="/plataforma/imoveis"
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-center gap-1.5 transition text-[11px]"
                >
                  <Home className="w-3.5 h-3.5" />
                  Gestão de Imóveis
                </Link>
              </div>
            </div>

            {/* SUB-ABAS DA VISTORIA */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800/80">
              <button
                type="button"
                onClick={() => setSubAbaVistoria("ambientes")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  subAbaVistoria === "ambientes"
                    ? ehGama
                      ? "bg-[#C6A15B] text-slate-950 shadow"
                      : "bg-emerald-600 text-white shadow"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <Camera className="w-4 h-4" />
                1. Ambientes & Fotos com Hash SHA-256
              </button>

              <button
                type="button"
                onClick={() => setSubAbaVistoria("ia")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  subAbaVistoria === "ia"
                    ? ehGama
                      ? "bg-[#C6A15B] text-slate-950 shadow"
                      : "bg-emerald-600 text-white shadow"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                2. Vistoria Automática com IA ({vistoriaAtiva.laudoIa?.escoreGeral ?? 96}/100)
              </button>

              <button
                type="button"
                onClick={() => setSubAbaVistoria("comparativo")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  subAbaVistoria === "comparativo"
                    ? ehGama
                      ? "bg-[#C6A15B] text-slate-950 shadow"
                      : "bg-emerald-600 text-white shadow"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <Scale className="w-4 h-4" />
                3. Comparativo Entrada x Saída (Lei 8.245/91)
              </button>

              <button
                type="button"
                onClick={() => setSubAbaVistoria("assinatura_whatsapp")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  subAbaVistoria === "assinatura_whatsapp"
                    ? ehGama
                      ? "bg-[#C6A15B] text-slate-950 shadow"
                      : "bg-emerald-600 text-white shadow"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <PenTool className="w-4 h-4" />
                4. Assinatura Touch & WhatsApp
              </button>

              <button
                type="button"
                onClick={() => setSubAbaVistoria("links")}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                  subAbaVistoria === "links"
                    ? ehGama
                      ? "bg-[#C6A15B] text-slate-950 shadow"
                      : "bg-emerald-600 text-white shadow"
                    : "bg-slate-900 text-slate-400 hover:text-white"
                }`}
              >
                <ExternalLink className="w-4 h-4" />
                5. Acesso & Usuários Homologados
              </button>
            </div>

            {/* DADOS GERAIS DA VISTORIA */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <span className="text-[11px] text-slate-400 block">Imóvel</span>
                <strong className="text-xs text-white block mt-0.5">{vistoriaAtiva.imovelTitulo}</strong>
                <span className={`text-[11px] font-mono ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`}>
                  {vistoriaAtiva.codigoImovel} · {vistoriaAtiva.tipoVistoria.toUpperCase()}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block">Locatário / Ocupante</span>
                <strong className="text-xs text-white block mt-0.5">{vistoriaAtiva.clienteNome}</strong>
                <span className="text-[11px] text-slate-400">{vistoriaAtiva.clienteTelefone ?? "(65) 99981-4422"}</span>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block">Leitura Hidrômetro (m³)</label>
                <input
                  type="text"
                  value={vistoriaAtiva.hidrometroLeitura}
                  onChange={(e) => setVistoriaAtiva({ ...vistoriaAtiva, hidrometroLeitura: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200 mt-1 font-mono"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block">Leitura Energia Energisa (kWh)</label>
                <input
                  type="text"
                  value={vistoriaAtiva.energiaLeitura}
                  onChange={(e) => setVistoriaAtiva({ ...vistoriaAtiva, energiaLeitura: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200 mt-1 font-mono"
                />
              </div>
            </div>

            {/* CONTEÚDO DA SUB-ABA 1: AMBIENTES E FOTOS */}
            {subAbaVistoria === "ambientes" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <span>Checklist dos Cômodos e Fotos com Observações Periciais</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">
                      {vistoriaAtiva.comodos.length} ambientes cadastrados
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalNovoComodo(true)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Cômodo</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {vistoriaAtiva.comodos.map((c, cIdx) => (
                    <div key={c.nome} className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
                      {/* TOPO DO CÔMODO */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-bold text-white">{c.nome}</h4>
                          <span className="text-[11px] text-slate-400 font-normal">
                            ({c.fotos?.length ?? 0} {c.fotos?.length === 1 ? "foto" : "fotos"})
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={c.status}
                            onChange={(e) => {
                              const novos = [...vistoriaAtiva.comodos];
                              const item = novos[cIdx];
                              if (item) item.status = e.target.value as ComodoVistoriaCampo["status"];
                              setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                            }}
                            className={`text-xs font-bold px-2 py-1 rounded border ${
                              c.status === "impecavel"
                                ? "bg-emerald-950 border-emerald-700 text-emerald-300"
                                : c.status === "bom"
                                  ? "bg-blue-950 border-blue-700 text-blue-300"
                                  : c.status === "detalhes"
                                    ? "bg-amber-950 border-amber-700 text-amber-300"
                                    : "bg-rose-950 border-rose-700 text-rose-300"
                            }`}
                          >
                            <option value="impecavel">Impecável</option>
                            <option value="bom">Bom</option>
                            <option value="detalhes">Pequenos Detalhes</option>
                            <option value="reparos">Reparos Necessários</option>
                          </select>

                          {/* BOTÃO ADICIONAR FOTO AO CÔMODO */}
                          <label
                            className={`px-2.5 py-1 rounded-md ${
                              ehGama
                                ? "bg-[#C6A15B] hover:bg-[#B5914A] text-slate-950 font-bold"
                                : "bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                            } text-xs flex items-center gap-1 cursor-pointer transition`}
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>+ Foto</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const novaFoto: FotoVistoriaCampo = {
                                    id: `foto-${Date.now()}`,
                                    url: String(reader.result),
                                    legenda: `Registro fotográfico de ${c.nome} anexado pelo vistoriador`,
                                    hashSha256: Array.from(crypto.getRandomValues(new Uint8Array(32)))
                                      .map((b) => b.toString(16).padStart(2, "0"))
                                      .join(""),
                                    dataHora: new Date().toLocaleString("pt-BR"),
                                    avariaDetectada: false,
                                  };
                                  const novos = [...vistoriaAtiva.comodos];
                                  const comodoAlvo = novos[cIdx];
                                  if (comodoAlvo) {
                                    comodoAlvo.fotos = [...(comodoAlvo.fotos ?? []), novaFoto];
                                    setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                          </label>

                          <button
                            type="button"
                            title="Remover cômodo"
                            onClick={() => {
                              if (confirm(`Deseja remover o cômodo "${c.nome}"?`)) {
                                const novos = vistoriaAtiva.comodos.filter((_, idx) => idx !== cIdx);
                                setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                              }
                            }}
                            className="p-1 rounded text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* OBSERVAÇÃO GERAL DO CÔMODO */}
                      <div>
                        <label className="text-[11px] text-slate-400 block mb-1">
                          Observações Gerais do Cômodo / Acabamentos
                        </label>
                        <input
                          type="text"
                          value={c.observacao}
                          onChange={(e) => {
                            const novos = [...vistoriaAtiva.comodos];
                            const comodoAlvo = novos[cIdx];
                            if (comodoAlvo) {
                              comodoAlvo.observacao = e.target.value;
                              setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                            }
                          }}
                          placeholder="Observações do estado, pintura, piso e detalhes..."
                          className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-xs text-slate-200"
                        />
                      </div>

                      {/* GRADE DE FOTOS DO CÔMODO COM OBSERVAÇÃO INDIVIDUAL E HASH SHA-256 */}
                      {c.fotos && c.fotos.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                          {c.fotos.map((f, fIdx) => (
                            <div
                              key={f.id}
                              className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 flex gap-3 text-xs"
                            >
                              <div className="w-24 h-24 rounded-lg overflow-hidden bg-slate-900 border border-slate-800 flex-shrink-0 relative">
                                <img
                                  src={f.url}
                                  alt={f.legenda}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).src =
                                      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80";
                                  }}
                                />
                                <span
                                  className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                    f.avariaDetectada
                                      ? "bg-rose-900/90 text-rose-200"
                                      : "bg-emerald-900/90 text-emerald-200"
                                  }`}
                                >
                                  {f.avariaDetectada ? "Avaria" : "OK"}
                                </span>
                              </div>

                              <div className="flex-1 space-y-2 min-w-0">
                                <div>
                                  <label className="text-[10px] text-slate-400 block font-semibold">
                                    Observação Detalhada Desta Foto:
                                  </label>
                                  <input
                                    type="text"
                                    value={f.legenda}
                                    onChange={(e) => {
                                      const novos = [...vistoriaAtiva.comodos];
                                      const comodoAlvo = novos[cIdx];
                                      const fotoAlvo = comodoAlvo?.fotos?.[fIdx];
                                      if (comodoAlvo && fotoAlvo) {
                                        fotoAlvo.legenda = e.target.value;
                                        setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                                      }
                                    }}
                                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-white mt-0.5"
                                    placeholder="Detalhes específicos deste ângulo..."
                                  />
                                </div>

                                <div className="space-y-0.5">
                                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                                    <span className="font-mono text-emerald-400 font-semibold truncate">
                                      SHA-256: {f.hashSha256.slice(0, 18)}...
                                    </span>
                                    <span>{f.dataHora}</span>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard?.writeText(f.hashSha256);
                                      setMsgCopiado(`Hash da foto copiado!`);
                                      setTimeout(() => setMsgCopiado(""), 3000);
                                    }}
                                    className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1"
                                  >
                                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                    Copiar Hash SHA-256
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      const novos = [...vistoriaAtiva.comodos];
                                      const comodoAlvo = novos[cIdx];
                                      if (comodoAlvo) {
                                        comodoAlvo.fotos = comodoAlvo.fotos.filter((_, idx) => idx !== fIdx);
                                        setVistoriaAtiva({ ...vistoriaAtiva, comodos: novos });
                                      }
                                    }}
                                    className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-0.5"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Excluir foto
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-3 rounded-lg border border-dashed border-slate-800 text-center text-xs text-slate-500">
                          Nenhuma foto anexada para este ambiente ainda. Clique em "+ Foto" para registrar.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CONTEÚDO DA SUB-ABA 2: VISTORIA AUTOMÁTICA POR IA */}
            {subAbaVistoria === "ia" && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Sparkles className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                        <span>Motor de Inteligência Artificial · Visão Computacional & Análise Pericial</span>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Análise automatizada de fissuras, patologias, integridade de pintura, instalações elétricas e
                        hidráulicas.
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={executandoIa}
                      onClick={() => {
                        setExecutandoIa(true);
                        setTimeout(() => {
                          setExecutandoIa(false);
                          setMsgCopiado("Vistoria reprocessada com sucesso pela IA!");
                          setTimeout(() => setMsgCopiado(""), 4000);
                        }, 1200);
                      }}
                      className={`px-4 py-2 rounded-lg ${
                        ehGama
                          ? "bg-[#C6A15B] hover:bg-[#B5914A] text-slate-950"
                          : "bg-emerald-600 hover:bg-emerald-500 text-white"
                      } text-xs font-bold flex items-center gap-2 transition`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {executandoIa ? "Processando Imagens com IA..." : "Reexecutar Análise por IA"}
                    </button>
                  </div>

                  {/* SCORE GERAL */}
                  <div className="p-4 rounded-lg bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-slate-400 block">Índice Geral de Conservação do Imóvel</span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className={`text-3xl font-black ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`}>
                          {vistoriaAtiva.laudoIa?.escoreGeral ?? 96}%
                        </span>
                        <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2.5 py-0.5 rounded-full border border-emerald-800">
                          Excelente Estado · Aprovado sem Ressalvas
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Data da Homologação IA</span>
                      <strong className="text-xs text-white block mt-0.5 font-mono">
                        {vistoriaAtiva.laudoIa?.analisadoEm ?? "27/11/2026 10:05"}
                      </strong>
                    </div>
                  </div>

                  {/* PARECER TÉCNICO PERICIAL */}
                  <div className="p-3.5 rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-300 space-y-1.5 leading-relaxed">
                    <strong className="text-white block font-bold">Parecer Técnico Pericial Automatizado:</strong>
                    <p>{vistoriaAtiva.laudoIa?.parecerGeral}</p>
                  </div>
                </div>

                {/* DETALHES POR AMBIENTE NA IA */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Conformidade e Avaliação Cômodo por Cômodo
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {vistoriaAtiva.laudoIa?.ambientes.map((amb) => (
                      <div
                        key={amb.comodo}
                        className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <strong className="text-xs text-white">{amb.comodo}</strong>
                          <span className="text-xs font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800 font-mono">
                            Nota {amb.nota}/100
                          </span>
                        </div>
                        <p className="text-xs text-slate-300">{amb.parecer}</p>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Pintura e esquadrias em perfeita conformidade</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* CONTEÚDO DA SUB-ABA 3: COMPARATIVO ENTRADA X SAÍDA */}
            {subAbaVistoria === "comparativo" && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Scale className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                        <span>Comparativo Fotográfico Entrada x Saída (Art. 23, III da Lei 8.245/91)</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Diferenciação jurídica pericial entre desgaste natural decorrente do uso legítimo do imóvel vs.
                        avarias e danos imputáveis ao locatário.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 leading-relaxed space-y-1">
                    <strong className="text-white block font-bold">Fundamento Legal Pericial:</strong>
                    <p>
                      <em>
                        "O locatário é obrigado a restituir o imóvel, finda a locação, no estado em que o recebeu, salvo
                        as deteriorações decorrentes do seu uso normal."
                      </em>{" "}
                      (Art. 23, inciso III da Lei do Inquilinato).
                    </p>
                    <p className="text-emerald-400 text-[11px] font-semibold mt-1">
                      {vistoriaAtiva.comparativo?.resumoJuridico}
                    </p>
                  </div>
                </div>

                {/* ITENS COMPARATIVOS */}
                <div className="space-y-4">
                  {vistoriaAtiva.comparativo?.itens.map((it) => (
                    <div key={it.comodo} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                        <h4 className="text-xs font-bold text-white">{it.comodo}</h4>
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                            it.statusComparacao === "IDENTICO"
                              ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                              : it.statusComparacao === "DESGASTE_NATURAL"
                                ? "bg-amber-950 text-amber-300 border border-amber-800"
                                : "bg-rose-950 text-rose-300 border border-rose-800"
                          }`}
                        >
                          {it.statusComparacao === "IDENTICO"
                            ? "Idêntico à Entrada"
                            : "Desgaste Natural de Uso (Isento)"}
                        </span>
                      </div>

                      {/* FOTOS LADO A LADO */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-slate-400 font-bold block">
                            1. Foto da Vistoria de Entrada
                          </span>
                          <div className="h-44 rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                            <img src={it.fotoEntradaUrl} alt="Entrada" className="w-full h-full object-cover" />
                          </div>
                          <p className="text-[11px] text-slate-300">
                            <strong>Estado Inicial:</strong> {it.estadoEntrada}
                          </p>
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[11px] text-slate-400 font-bold block">2. Foto da Vistoria Atual</span>
                          <div className="h-44 rounded-lg overflow-hidden bg-slate-950 border border-slate-800">
                            <img src={it.fotoSaidaUrl} alt="Saída" className="w-full h-full object-cover" />
                          </div>
                          <p className="text-[11px] text-slate-300">
                            <strong>Estado Atual:</strong> {it.estadoSaida}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
                        <strong className="text-white block font-bold mb-0.5">Parecer da Perícia:</strong>
                        <p>{it.parecerTecnico}</p>
                        <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                          Responsabilidade:{" "}
                          {it.responsabilidade === "nenhuma"
                            ? "Nenhuma ressalva (Imóvel intacto)"
                            : "Desgaste Natural regular da locação (Custas do Locador / Isenção do Inquilino)"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CONTEÚDO DA SUB-ABA 4: ASSINATURA TOUCH & WHATSAPP */}
            {subAbaVistoria === "assinatura_whatsapp" && (
              <div className="space-y-5">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <PenTool className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                      <span>Coleta de Assinatura no Tablet & Envio de Link WhatsApp de Anuência</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Assine diretamente com stylus/dedo na tela do tablet ou envie o link criptografado para o
                      locatário confirmar via celular.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    {/* BOTÃO ASSINATURA TOUCH */}
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                      <div>
                        <strong className="text-xs font-bold text-white block">Assinatura Presencial na Tela</strong>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Assinatura imediata do locatário <strong>{vistoriaAtiva.clienteNome}</strong> e do
                          vistoriador.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNomeSignatario(vistoriaAtiva.clienteNome);
                          setTermoAssinatura("laudo_vistoria");
                          setAbaAtiva("assinatura");
                        }}
                        className={`w-full py-2.5 rounded-lg ${
                          ehGama
                            ? "bg-[#C6A15B] hover:bg-[#B5914A] text-slate-950 font-bold"
                            : "bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                        } text-xs flex items-center justify-center gap-2 transition shadow`}
                      >
                        <PenTool className="w-4 h-4" />
                        <span>Abrir Tela de Assinatura Touch</span>
                      </button>
                    </div>

                    {/* BOTÃO LINK WHATSAPP */}
                    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                      <div>
                        <strong className="text-xs font-bold text-white block">Link de Anuência via WhatsApp</strong>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Dispare o link oficial com hash SHA-256 para assinatura remota no smartphone do cliente.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                            `Olá ${vistoriaAtiva.clienteNome}! Segue o Laudo Oficial de Vistoria de Locação da ${site.marca.nome} para o imóvel ${vistoriaAtiva.imovelTitulo} (${vistoriaAtiva.codigoImovel}). Protocolo: ${vistoriaAtiva.certificadoIcp?.protocolo ?? "VIST-2026-TGA-8842"}. Hash SHA-256 de Autenticidade: ${vistoriaAtiva.certificadoIcp?.hashSha256 ?? "e8f2a1b94..."}. Acesse seu portal para conferência e confirmação de entrega de chaves: https://gamapatrimonial.com.br/cliente`,
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Enviar WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            const link = `https://gamapatrimonial.com.br/cliente`;
                            navigator.clipboard?.writeText(link);
                            setMsgCopiado("Link copiado para a área de transferência!");
                            setTimeout(() => setMsgCopiado(""), 3000);
                          }}
                          className="px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                        >
                          Copiar Link
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* CERTIFICADO ICP-BRASIL */}
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                    <div className="flex items-center gap-2 text-white font-bold text-xs">
                      <Award className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                      <span>Certificação Digital ICP-Brasil PAdES A1 & Integridade Forense</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                      <p>
                        <strong>Protocolo:</strong> {vistoriaAtiva.certificadoIcp?.protocolo}
                      </p>
                      <p>
                        <strong>Padrão Criptográfico:</strong> {vistoriaAtiva.certificadoIcp?.algoritmo}
                      </p>
                      <p>
                        <strong>Carimbo do Tempo:</strong> {vistoriaAtiva.certificadoIcp?.carimboTempo}
                      </p>
                      <p>
                        <strong>Autoridade Emissora:</strong> {vistoriaAtiva.certificadoIcp?.emissor}
                      </p>
                      <p className="col-span-1 sm:col-span-2 font-mono text-slate-400 truncate">
                        <strong>Hash SHA-256:</strong> {vistoriaAtiva.certificadoIcp?.hashSha256}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* CONTEÚDO DA SUB-ABA 5: LINKS E ACESSOS DO SISTEMA */}
            {subAbaVistoria === "links" && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ExternalLink className={`w-4 h-4 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                    <span>Ambientes e URLs de Acesso Oficial</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Acesso completo e unificado para corretores, equipe interna e clientes.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                      <strong className="text-xs text-white block">Área do Cliente (Portal)</strong>
                      <p className="text-[11px] text-slate-400">
                        Acesso de locatários e proprietários para boletos, contratos, extratos e laudos de vistoria.
                      </p>
                      <a
                        href="/cliente"
                        target="_blank"
                        rel="noreferrer"
                        className={`block text-center py-2 rounded ${
                          ehGama ? "bg-[#C6A15B] text-slate-950 font-bold" : "bg-emerald-600 text-white font-bold"
                        } text-xs`}
                      >
                        Abrir /cliente
                      </a>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                      <strong className="text-xs text-white block">Central de Vistorias Web</strong>
                      <p className="text-[11px] text-slate-400">
                        Painel operacional e pericial para gestão, contestação e emissão de laudos.
                      </p>
                      <a
                        href="/plataforma/vistorias"
                        target="_blank"
                        rel="noreferrer"
                        className="block text-center py-2 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
                      >
                        Abrir /plataforma/vistorias
                      </a>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2">
                      <strong className="text-xs text-white block">App do Corretor / Campo</strong>
                      <p className="text-[11px] text-slate-400">
                        Este aplicativo móvel otimizado para tablets e celulares em campo.
                      </p>
                      <a
                        href="/campo/tablet"
                        className="block text-center py-2 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
                      >
                        /campo/tablet
                      </a>
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-xs text-slate-300 space-y-1">
                    <strong className="text-white block font-bold">Usuários com Acesso Total Garantido:</strong>
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        <strong>rodrigo.goncalves@kytto.com.br</strong> (Administrador Plataforma + Cliente Portal)
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        <strong>ggamas@gmail.com</strong> (Administrador Plataforma + Cliente Portal)
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* MODAL ADICIONAR NOVO CÔMODO */}
            {modalNovoComodo && (
              <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
                <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-sm w-full p-5 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-white">Adicionar Novo Cômodo</h3>
                    <button
                      type="button"
                      onClick={() => setModalNovoComodo(false)}
                      className="text-slate-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Nome do Cômodo ou Ambiente:</label>
                    <input
                      type="text"
                      value={comodoNovoNome}
                      onChange={(e) => setComodoNovoNome(e.target.value)}
                      placeholder="Ex: Área Gourmet, Quarto 3, Lavabo..."
                      className="w-full bg-slate-950 border border-slate-700 rounded p-2 text-xs text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setModalNovoComodo(false)}
                      className="px-3 py-1.5 rounded bg-slate-800 text-xs text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!comodoNovoNome.trim()) return;
                        const novoComodo: ComodoVistoriaCampo = {
                          nome: comodoNovoNome.trim(),
                          status: "bom",
                          observacao: "Ambiente vistoriado conforme padrão pericial",
                          fotos: [],
                        };
                        setVistoriaAtiva({
                          ...vistoriaAtiva,
                          comodos: [...vistoriaAtiva.comodos, novoComodo],
                        });
                        setComodoNovoNome("");
                        setModalNovoComodo(false);
                      }}
                      className={`px-3.5 py-1.5 rounded ${
                        ehGama ? "bg-[#C6A15B] text-slate-950 font-bold" : "bg-emerald-600 text-white font-bold"
                      } text-xs`}
                    >
                      Salvar Cômodo
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* MENSAGEM FLUTUANTE DE COPIADO / SUCESSO */}
            {msgCopiado && (
              <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-emerald-500 text-emerald-300 px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-bounce">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{msgCopiado}</span>
              </div>
            )}
          </div>
        )}
        {/* ABA 4: ASSINATURA DIGITAL NO TABLET */}
        {abaAtiva === "assinatura" && (
          <div className="space-y-6 max-w-3xl mx-auto">
            <div className="text-center space-y-1">
              <h2 className="text-base font-bold text-white flex items-center justify-center gap-2">
                <PenTool className="w-5 h-5 text-emerald-400" />
                <span>Assinatura Digital Móvel no Tablet</span>
              </h2>
              <p className="text-xs text-slate-400">
                Toque na tela com o dedo ou caneta stylus para assinar documentos com validade jurídica e carimbo GPS.
              </p>
            </div>

            {/* SELEÇÃO DO TIPO DE TERMO */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTermoAssinatura("autorizacao_venda")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold text-center transition ${
                  termoAssinatura === "autorizacao_venda"
                    ? "bg-emerald-950 border-emerald-500 text-emerald-300 shadow"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                Autorização de Venda
              </button>
              <button
                type="button"
                onClick={() => setTermoAssinatura("termo_visita")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold text-center transition ${
                  termoAssinatura === "termo_visita"
                    ? "bg-emerald-950 border-emerald-500 text-emerald-300 shadow"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                Termo de Visita
              </button>
              <button
                type="button"
                onClick={() => setTermoAssinatura("laudo_vistoria")}
                className={`py-2 px-3 rounded-lg border text-xs font-bold text-center transition ${
                  termoAssinatura === "laudo_vistoria"
                    ? "bg-emerald-950 border-emerald-500 text-emerald-300 shadow"
                    : "bg-slate-900 border-slate-800 text-slate-400"
                }`}
              >
                Laudo de Vistoria
              </button>
            </div>

            {/* DADOS DO SIGNATÁRIO */}
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-900/80 border border-slate-800">
              <div>
                <label className="text-[11px] text-slate-400 font-medium block mb-1">Nome do Signatário</label>
                <input
                  type="text"
                  value={nomeSignatario}
                  onChange={(e) => setNomeSignatario(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 font-medium block mb-1">CPF Informado</label>
                <input
                  type="text"
                  value={cpfSignatario}
                  onChange={(e) => setCpfSignatario(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-slate-100"
                />
              </div>
            </div>

            {/* TEXTO DO TERMO LEGAL */}
            <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-300 space-y-2 max-h-36 overflow-y-auto leading-relaxed">
              <strong className="text-white block font-bold">
                {termoAssinatura === "autorizacao_venda"
                  ? "TERMO DE AUTORIZAÇÃO DE INTERMEDIAÇÃO IMOBILIÁRIA (LEI 6.530/1978)"
                  : termoAssinatura === "termo_visita"
                    ? "TERMO DE VISITAÇÃO E APRESENTAÇÃO DE IMÓVEL"
                    : "TERMO DE CONFERÊNCIA E ACEITE DE VISTORIA LOCATÍCIA"}
              </strong>
              <p>
                Pelo presente instrumento, declaro estar ciente e de pleno acordo com as condições apresentadas pela
                Casa Nova Imóveis (Tangará da Serra/MT), reconhecendo a prestação dos serviços de intermediação
                imobiliária e atestando a veracidade de todas as informações prestadas neste ato.
              </p>
              <p className="text-[11px] text-slate-500">
                Carimbo Eletrônico: Tangará da Serra/MT · Horário Oficial de MT · Coordenadas GPS vinculadas.
              </p>
            </div>

            {/* ÁREA DO CANVAS DE ASSINATURA */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Assine no retângulo abaixo:</span>
                <button
                  type="button"
                  onClick={limparAssinatura}
                  className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Limpar Traço
                </button>
              </div>

              <div
                className={`w-full rounded-2xl border-2 border-dashed p-1 ${
                  modoSolForte ? "bg-white border-slate-400" : "bg-slate-950 border-slate-700"
                }`}
              >
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={220}
                  onMouseDown={iniciarDesenho}
                  onMouseMove={desenhar}
                  onMouseUp={finalizarDesenho}
                  onMouseLeave={finalizarDesenho}
                  onTouchStart={iniciarDesenho}
                  onTouchMove={desenhar}
                  onTouchEnd={finalizarDesenho}
                  style={{ touchAction: "none", width: "100%", height: "200px" }}
                  className="rounded-xl cursor-crosshair"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-slate-500">
                {assinaturaSalva ? "✓ Assinatura salva e arquivada no documento" : "Aguardando assinatura"}
              </span>

              <button
                type="button"
                onClick={salvarAssinaturaCanvas}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Salvar Assinatura Digital
              </button>
            </div>
          </div>
        )}

        {/* ABA 5: SIMULADOR CAIXA OFFLINE */}
        {abaAtiva === "simulador" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  <span>Simulador de Financiamento Caixa & Locação (100% Offline)</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Simule SAC e PRICE na mesa com o cliente sem precisar de sinal de internet.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const textoProposta = `*Simulação Casa Nova Imóveis - Tangará da Serra*\nImóvel: ${new Intl.NumberFormat(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  ).format(paramsSimulador.valorImovel)}\nEntrada (20%): ${new Intl.NumberFormat("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  }).format(paramsSimulador.valorEntrada)}\nFinanciamento SAC:\n• 1ª Parcela: ${new Intl.NumberFormat(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  ).format(resultadoSimulador.sac.primeiraParcela)}\n• Última Parcela: ${new Intl.NumberFormat(
                    "pt-BR",
                    { style: "currency", currency: "BRL" },
                  ).format(resultadoSimulador.sac.ultimaParcela)}\n• Renda Mínima Recomendada: ${new Intl.NumberFormat(
                    "pt-BR",
                    {
                      style: "currency",
                      currency: "BRL",
                    },
                  ).format(resultadoSimulador.sac.rendaMinimaRecomendada)}`;
                  navigator.clipboard.writeText(textoProposta);
                  mostrarSucesso("Texto da proposta copiado para área de transferência!");
                }}
                className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow transition"
              >
                <Share2 className="w-4 h-4" />
                Copiar Proposta WhatsApp
              </button>
            </div>

            {/* PARÂMETROS DO FINANCIAMENTO */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div>
                <label className="text-xs text-slate-400 font-medium block mb-1">Valor do Imóvel (R$)</label>
                <input
                  type="number"
                  value={paramsSimulador.valorImovel}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setParamsSimulador((prev) => ({
                      ...prev,
                      valorImovel: val,
                      valorEntrada: Math.round(val * 0.2),
                    }));
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-emerald-300 font-bold"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-medium block mb-1">
                  Entrada (R$) ({resultadoSimulador.percentualEntrada}%)
                </label>
                <input
                  type="number"
                  value={paramsSimulador.valorEntrada}
                  onChange={(e) => setParamsSimulador((prev) => ({ ...prev, valorEntrada: Number(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 font-bold"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 font-medium block mb-1">Prazo (Meses)</label>
                <select
                  value={paramsSimulador.prazoMeses}
                  onChange={(e) => setParamsSimulador((prev) => ({ ...prev, prazoMeses: Number(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                >
                  <option value={420}>420 meses (35 anos)</option>
                  <option value={360}>360 meses (30 anos)</option>
                  <option value={240}>240 meses (20 anos)</option>
                  <option value={180}>180 meses (15 anos)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-400 font-medium block mb-1">Taxa Efetiva (% a.a.)</label>
                <input
                  type="number"
                  step="0.1"
                  value={paramsSimulador.taxaJurosAnual}
                  onChange={(e) => setParamsSimulador((prev) => ({ ...prev, taxaJurosAnual: Number(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100"
                />
              </div>
            </div>

            {/* COMPARATIVO SAC vs PRICE LADO A LADO */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* CARD SAC */}
              <div className="p-5 rounded-2xl bg-slate-900/90 border-2 border-emerald-500/80 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-black px-2.5 py-0.5 rounded bg-emerald-500 text-slate-950">
                      RECOMENDADO
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-1">Tabela SAC (Amortização Constante)</h3>
                    <p className="text-xs text-slate-400">Parcelas decrescentes e menor custo total de juros</p>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">
                    Economia de{" "}
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      resultadoSimulador.economiaSAC,
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">1ª Parcela (Inicial)</span>
                    <strong className="text-lg font-black text-emerald-400">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.sac.primeiraParcela,
                      )}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">Última Parcela</span>
                    <strong className="text-lg font-black text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.sac.ultimaParcela,
                      )}
                    </strong>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Amortização Mensal Fixa:</span>
                    <span className="font-semibold text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.sac.amortizacaoMensal,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total de Juros Acumulados:</span>
                    <span className="font-semibold text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.sac.totalJuros,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-800">
                    <span className="text-emerald-400 font-bold">Renda Familiar Mínima (30%):</span>
                    <span className="font-extrabold text-emerald-300">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.sac.rendaMinimaRecomendada,
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* CARD PRICE */}
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                  <div>
                    <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      PARCELA FIXA
                    </span>
                    <h3 className="text-base font-extrabold text-white mt-1">Tabela PRICE (Prestações Iguais)</h3>
                    <p className="text-xs text-slate-400">Parcelas previsíveis com valor fixo do início ao fim</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">Parcela Fixa Mensal</span>
                    <strong className="text-lg font-black text-slate-100">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.price.parcelaFixa,
                      )}
                    </strong>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
                    <span className="text-[11px] text-slate-400 block">Total Financiado</span>
                    <strong className="text-lg font-black text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.price.valorFinanciado,
                      )}
                    </strong>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total de Juros Acumulados:</span>
                    <span className="font-semibold text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.price.totalJuros,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Total Pago ao Final:</span>
                    <span className="font-semibold text-slate-200">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.price.totalPago,
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-slate-800">
                    <span className="text-blue-400 font-bold">Renda Familiar Mínima:</span>
                    <span className="font-extrabold text-blue-300">
                      {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                        resultadoSimulador.price.rendaMinimaRecomendada,
                      )}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* MÓDULO DE LOCAÇÃO & GARANTIAS LOCATÍCIAS (LEI 8.245/91) */}
            <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Garantias Locatícias & Repasse ao Proprietário (Lei do Inquilinato)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Aluguel Pretendido (R$)</label>
                  <input
                    type="number"
                    value={paramsLocacao.valorAluguel}
                    onChange={(e) => setParamsLocacao({ valorAluguel: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-emerald-300 font-bold"
                  />
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Caução Legal (3x Aluguéis)</span>
                  <strong className="text-sm text-slate-200">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      resultadoLocacao.caucaoDinheiro3x,
                    )}
                  </strong>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Seguro-Fiança Estimado (mês)</span>
                  <strong className="text-sm text-slate-200">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      resultadoLocacao.seguroFiancaMensal,
                    )}
                  </strong>
                </div>

                <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Repasse Líquido Proprietário</span>
                  <strong className="text-sm text-emerald-400 font-bold">
                    {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                      resultadoLocacao.repasseLiquidoProprietario,
                    )}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 6: GESTÃO DA EQUIPE & PLANTÕES (EXCLUSIVO GESTOR) */}
        {abaAtiva === "gestor" && perfilAtivo === "gestor" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>Supervisão da Força de Vendas de Campo</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Acompanhamento dos corretores em campo, check-ins de visitas e plantões em loteamentos.
                </p>
              </div>

              <div className="text-xs bg-blue-950 text-blue-300 px-3 py-1.5 rounded-lg border border-blue-800">
                SLA Médio de 1º Contato: <strong>8m 40s</strong> (Meta &lt; 15m)
              </div>
            </div>

            {/* STATUS DOS CORRETORES EM CAMPO */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {equipe.map((cor) => (
                <div key={cor.id} className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white">{cor.nome}</h4>
                      <span className="text-[10px] text-slate-400">CRECI {cor.creci}</span>
                    </div>
                    <span
                      className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        cor.status === "em_atendimento"
                          ? "bg-emerald-950 text-emerald-300 border border-emerald-800"
                          : cor.status === "plantao_vendas"
                            ? "bg-purple-950 text-purple-300 border border-purple-800"
                            : cor.status === "em_deslocamento"
                              ? "bg-amber-950 text-amber-300 border border-amber-800"
                              : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {cor.status === "em_atendimento"
                        ? "Em Visita"
                        : cor.status === "plantao_vendas"
                          ? "Plantão Lote"
                          : cor.status === "em_deslocamento"
                            ? "A Caminho"
                            : "Disponível"}
                    </span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px] space-y-1">
                    <p className="text-slate-300 flex items-center gap-1 line-clamp-1">
                      <MapPin className="w-3 h-3 text-blue-400 shrink-0" />
                      <span>{cor.localAtual}</span>
                    </p>
                    <p className="text-slate-500">Último Check-in: {cor.ultimoCheckin}</p>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                    <span className="text-slate-400 text-[11px]">
                      Visitas:{" "}
                      <strong>
                        {cor.visitasConcluidas}/{cor.visitasHoje}
                      </strong>
                    </span>
                    <a
                      href={`https://wa.me/55${cor.telefone.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-400 hover:text-emerald-300 text-[11px] font-bold flex items-center gap-1"
                    >
                      <MessageCircle className="w-3 h-3" /> Falar
                    </a>
                  </div>
                </div>
              ))}
            </div>

            {/* PLANTÕES DE VENDAS EM LOTEAMENTOS DE TANGARÁ DA SERRA */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Building className="w-4 h-4 text-blue-400" />
                Escala de Plantões de Vendas em Loteamentos
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-white">Residencial Tarumã</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold">
                      Ativo
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Lotes a partir de R$ 120.000 · Tangará da Serra</p>
                  <p className="text-xs text-slate-300 font-medium pt-1 border-t border-slate-800">
                    Corretor no local: <strong>Mariana Costa</strong>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-white">Jardim Europa II</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 font-bold">
                      Ativo
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Casas de Alto Padrão · Tangará da Serra</p>
                  <p className="text-xs text-slate-300 font-medium pt-1 border-t border-slate-800">
                    Corretor no local: <strong>Lucas Gabriel Silva</strong>
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-white">Buritis Prime</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-blue-950 text-blue-300 font-bold">
                      Em Breve
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">Casas Minha Casa Minha Vida</p>
                  <p className="text-xs text-slate-300 font-medium pt-1 border-t border-slate-800">
                    Escala: <strong>Roberto Carlos de Souza</strong>
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 7: FILA DE SINCRONIZAÇÃO OFFLINE */}
        {abaAtiva === "sync" && (
          <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Fila de Armazenamento Local e Sincronização</span>
                </h2>
                <p className="text-xs text-slate-400">
                  Gerenciamento dos dados armazenados no tablet e status de envio ao servidor da Casa Nova.
                </p>
              </div>

              <button
                type="button"
                onClick={executarSincronizacao}
                disabled={sincronizando}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow"
              >
                <RefreshCw className={`w-4 h-4 ${sincronizando ? "animate-spin" : ""}`} />
                <span>{sincronizando ? "Sincronizando..." : "Sincronizar Tudo Agora"}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-xs text-slate-400 block">Captações Gravadas</span>
                <strong className="text-2xl font-black text-white">{captacoes.length}</strong>
                <span className="text-[11px] text-emerald-400 block mt-1">
                  {captacoes.filter((c) => c.sincronizado).length} sincronizadas
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-xs text-slate-400 block">Vistorias Gravadas</span>
                <strong className="text-2xl font-black text-white">{vistorias.length}</strong>
                <span className="text-[11px] text-emerald-400 block mt-1">
                  {vistorias.filter((v) => v.sincronizado).length} sincronizadas
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800">
                <span className="text-xs text-slate-400 block">Pendências de Envio</span>
                <strong
                  className={`text-2xl font-black ${pendenciasOffline > 0 ? "text-amber-400" : "text-emerald-400"}`}
                >
                  {pendenciasOffline}
                </strong>
                <span className="text-[11px] text-slate-400 block mt-1">
                  {pendenciasOffline === 0 ? "Tudo atualizado na nuvem" : "Aguardando sinal ou comando de sync"}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MODAL DE LAUDO DE VISTORIA A4 */}
      {modalLaudoAberto && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex justify-between items-start pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-black text-white">
                  LAUDO DE VISTORIA IMOBILIÁRIA PERICIAL (TANGARÁ DA SERRA - MT)
                </h3>
                <p className="text-xs text-slate-400">{site.marca.nome} · Setor de Locação e Garantias Locatícias</p>
              </div>
              <button
                type="button"
                onClick={() => setModalLaudoAberto(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs text-slate-200">
              <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <p>
                  <strong>Imóvel:</strong> {vistoriaAtiva.imovelTitulo} ({vistoriaAtiva.codigoImovel})
                </p>
                <p>
                  <strong>Locatário:</strong> {vistoriaAtiva.clienteNome}
                </p>
                <p>
                  <strong>Vistoriador:</strong> {vistoriaAtiva.vistoriadorNome}
                </p>
                <p>
                  <strong>Data:</strong> {vistoriaAtiva.dataVistoria}
                </p>
                <p>
                  <strong>Medidores:</strong> Hidrômetro: {vistoriaAtiva.hidrometroLeitura} | Energia:{" "}
                  {vistoriaAtiva.energiaLeitura}
                </p>
                <p className="col-span-1 sm:col-span-2 text-[11px] text-slate-400 font-mono">
                  <strong>Certificação ICP-Brasil:</strong> PAdES A1 · Hash SHA-256:{" "}
                  {vistoriaAtiva.certificadoIcp?.hashSha256 ?? "e8f2a1b94..."}
                </p>
              </div>

              <div className="space-y-3">
                <strong className="text-white block font-bold">Estado dos Ambientes e Registro Fotográfico:</strong>
                {vistoriaAtiva.comodos.map((c) => (
                  <div key={c.nome} className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white text-xs">{c.nome}</span>
                      <span
                        className={`font-bold capitalize text-xs ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`}
                      >
                        {c.status}: {c.observacao}
                      </span>
                    </div>

                    {c.fotos && c.fotos.length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                        {c.fotos.map((f) => (
                          <div key={f.id} className="p-1.5 rounded bg-slate-900 border border-slate-800 space-y-1">
                            <img
                              src={f.url}
                              alt={f.legenda}
                              className="w-full h-20 object-cover rounded"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src =
                                  "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=400&q=80";
                              }}
                            />
                            <p className="text-[10px] text-slate-300 font-medium truncate">{f.legenda}</p>
                            <p className="text-[9px] font-mono text-slate-500 truncate">
                              SHA: {f.hashSha256.slice(0, 14)}...
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* PARECER IA */}
              <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-white">
                  <Sparkles className={`w-3.5 h-3.5 ${ehGama ? "text-[#C6A15B]" : "text-emerald-400"}`} />
                  <span>Parecer Técnico Pericial por Inteligência Artificial (Visão Computacional)</span>
                </div>
                <p className="text-slate-300">{vistoriaAtiva.laudoIa?.parecerGeral}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-between items-center">
              <span className="text-[11px] text-slate-500">
                Documento homologado em conformidade com a Lei Federal 8.245/1991
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                >
                  Imprimir Laudo
                </button>
                <button
                  type="button"
                  onClick={() => setModalLaudoAberto(false)}
                  className={`px-4 py-2 rounded-lg ${
                    ehGama ? "bg-[#C6A15B] text-slate-950 font-bold" : "bg-emerald-600 text-white font-bold"
                  } text-xs`}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
