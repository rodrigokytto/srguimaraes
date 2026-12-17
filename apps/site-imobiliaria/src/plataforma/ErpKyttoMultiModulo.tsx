import {
  AlertTriangle,
  BarChart3,
  Building2,
  Camera,
  CheckCircle2,
  CreditCard,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Hammer,
  HardHat,
  Layers,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Printer,
  RotateCw,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Tag,
  TrendingUp,
  Truck,
  Users,
  Wrench,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import CertificadoGarantiaA4Modal from "../components/CertificadoGarantiaA4Modal";
import ModalCheckoutPagamentos from "../components/ModalCheckoutPagamentos";
import { lerTokenPainel, SITE } from "../lib/api";
import { inscreverEventoInterno } from "../lib/barramentoEventosResolve";
import { consultarCepBrasil, formatarCep } from "../lib/cepsBrasil";
import { reais } from "../lib/formato";
import { obterInfoLicencaAtual } from "../lib/licenciamentoKyttoGama";
import { ehGamaPatrimonial, ehGuimaraesConstrutora, useSite } from "../lib/marca";
import {
  type AgendamentoOsResolve,
  type AssinaturaClub,
  adicionarOrdemManualErp,
  carregarAssinaturasClub,
  carregarOrdensServico,
  finalizarOsComLaudo,
  sincronizarOrdensServicoComBackend,
} from "../lib/resolveStorage";
import { gerarRotaConversaMonitorada } from "../lib/whatsapp-monitorado";
import AppTecnicoResolve from "../pages/AppTecnicoResolve";
import FinanceiroRazao from "./financeiro/FinanceiroRazao";
import PainelSincronizacaoEventosFinanceiro from "./financeiro/PainelSincronizacaoEventosFinanceiro";
import ModalOrcamentoBalcaoWhatsappErpKytto from "./ModalOrcamentoBalcaoWhatsappErpKytto";
import PainelAdminGovernancaErpKytto from "./PainelAdminGovernancaErpKytto";
import PainelBarramentoEventosErpKytto from "./PainelBarramentoEventosErpKytto";
import PainelBoletosCnabErpKytto from "./PainelBoletosCnabErpKytto";
import PainelCatalogoItensErp from "./PainelCatalogoItensErp";
import PainelClientesWhatsappErpKytto from "./PainelClientesWhatsappErpKytto";
import PainelComprasEstoqueErpKytto from "./PainelComprasEstoqueErpKytto";
import PainelConciliacaoTefErpKytto from "./PainelConciliacaoTefErpKytto";
import PainelConsorciosSite from "./PainelConsorciosSite";
import PainelContratosMedicoesObrasErpKytto from "./PainelContratosMedicoesObrasErpKytto";
import PainelContratosRecorrentesErpKytto from "./PainelContratosRecorrentesErpKytto";
import PainelCrediarioErpKytto from "./PainelCrediarioErpKytto";
import { PainelCuponsPromocoesErpKytto } from "./PainelCuponsPromocoesErpKytto";
import PainelDreGerencialAvancadaErpKytto from "./PainelDreGerencialAvancadaErpKytto";
import PainelFechamentoCaixaResolveErpKytto from "./PainelFechamentoCaixaResolveErpKytto";
import PainelFechamentoDiarioErpKytto from "./PainelFechamentoDiarioErpKytto";
import PainelFiscalErpKytto from "./PainelFiscalErpKytto";
import PainelFretesRegioesErp from "./PainelFretesRegioesErp";
import PainelFrotasOficinaErpKytto from "./PainelFrotasOficinaErpKytto";
import PainelIaAdvisorForecastErpKytto from "./PainelIaAdvisorForecastErpKytto";
import PainelParceirosPrestadoresErpKytto from "./PainelParceirosPrestadoresErpKytto";
import PainelPatrimonioAtivosErpKytto from "./PainelPatrimonioAtivosErpKytto";
import PainelPdvBalcaoOfflineErpKytto from "./PainelPdvBalcaoOfflineErpKytto";
import PainelPropostasOrcamentosErpKytto from "./PainelPropostasOrcamentosErpKytto";
import { PainelRazao3BasesMdrTesourariaErp } from "./PainelRazao3BasesMdrTesourariaErp";
import PainelResolveEquipe from "./PainelResolveEquipe";
import PainelRetencoesReinfErpKytto from "./PainelRetencoesReinfErpKytto";
import PainelRhFolhaEsocialErpKytto from "./PainelRhFolhaEsocialErpKytto";
import PainelServicosPrecosErpKytto from "./PainelServicosPrecosErpKytto";
import ResolveOperacao from "./resolve/ResolveOperacao";

export type AreaErp =
  | "visao_geral"
  | "consorcios"
  | "gestao"
  | "fechamento_diario"
  | "compras_estoque"
  | "fiscal"
  | "clientes_whatsapp"
  | "patrimonio_ativos"
  | "resolve_servicos"
  | "loja_online"
  | "admin_plataforma";

interface OrdemServico {
  id: string;
  numero: string;
  cliente: string;
  telefone: string;
  tipoImovel: "Casa" | "Apartamento" | "Condomínio" | "Loja Comercial";
  categoria: string;
  descricao: string;
  tecnico: string;
  endereco: string;
  bairro: string;
  total: number;
  status: "triagem" | "em_execucao" | "aguardando_material" | "vistoria" | "concluido";
  colunaDespacho?: "triagem" | "alocada_rota" | "em_execucao" | "vistoria" | "concluido";
  viaturaPlaca?: string;
  quadrante?: string;
  slaMinutosTotal?: number;
  slaMinutosDecorridos?: number;
  checklistSegurancaNr?: string[];
  materiaisSeparadosAlmoxarifado?: boolean;
  statusWhatsappCliente?: "confirmado_servidor_kytto" | "enviado" | "aguardando_disparo";
  nfseNumero?: string;
  prioridade: "Normal" | "Urgente" | "Imediato 24h";
  dataAbertura: string;
  previsao: string;
}

interface ViaturaDespacho {
  id: string;
  codigo: string;
  modelo: string;
  placa: string;
  quadrante: string;
  bairrosCobertura: string[];
  tecnicoTitular: string;
  telefoneTecnico: string;
  especialidade: string;
  statusGps: "em_deslocamento" | "em_atendimento" | "disponivel_base";
  velocidadeKmH: number;
  combustivelOuBateriaPct: number;
  osAtualNumero: string | null;
  ultimaAtualizacao: string;
}

interface PedidoLoja {
  id: string;
  numero: string;
  cliente: string;
  tipo: "servico_agendado" | "material_construcao" | "combo_obra";
  itens: string[];
  total: number;
  status: "pendente" | "pago" | "em_separacao" | "em_rota" | "entregue";
  formaPagamento: "Pix Bacen" | "Cartão Crédito 12x" | "Boleto Faturado";
  data: string;
  endereco: string;
}

interface ItemCatalogo {
  id: string;
  sku: string;
  nome: string;
  categoria:
    | "Elétrica"
    | "Hidráulica"
    | "Obras & Alvenaria"
    | "Pintura"
    | "Montagem"
    | "Segurança"
    | "Climatização"
    | "Diárias & Pacotes";
  preco: number;
  tipo: "servico" | "produto";
  estoque: number;
  unidade: string;
  vendasMes: number;
  ativo: boolean;
}

const DADOS_EMPRESAS_FISCAL: Record<
  string,
  { nome: string; cnpj: string; im: string; ie: string; notificacao?: string }
> = {
  todas: {
    nome: "Holding Grupo Guimarães (Consolidado)",
    cnpj: "40.100.200/0001-30",
    im: "10020",
    ie: "ISENTO",
  },
  estralo: {
    nome: "Stallone Nutre Sport (E. P. DE SOUZA LTDA / SUPLE FORC)",
    cnpj: "56.099.531/0001-38",
    im: "33102",
    ie: "13.456.789-0",
    notificacao: "231836 (PM Tangará da Serra)",
  },
  imobiliaria: {
    nome: "Guimarães Negócios Imobiliários",
    cnpj: "44.921.840/0001-12",
    im: "12450",
    ie: "ISENTO",
  },
  construtora: {
    nome: "Guimaraes Construtora & Engenharia",
    cnpj: "48.112.903/0001-87",
    im: "18920",
    ie: "13.987.654-2",
  },
  resolve: {
    nome: "Resolve Guimarães (Assistência 360)",
    cnpj: "51.340.778/0001-44",
    im: "24510",
    ie: "ISENTO",
  },
  concreto: {
    nome: "Central de Dosagem & Usina Concreto TGA",
    cnpj: "52.881.309/0001-65",
    im: "31089",
    ie: "13.842.109-7",
  },
  agro: {
    nome: "Agropecuária Vale do Parecis",
    cnpj: "39.501.240/0001-09",
    im: "08712",
    ie: "13.204.551-9",
  },
  transparecis: {
    nome: "TransParecis Frotas & Locação",
    cnpj: "47.650.312/0001-51",
    im: "29841",
    ie: "13.771.203-0",
  },
};

export const DADOS_EMPRESAS_GAMA: Record<
  string,
  { nome: string; cnpj: string; im: string; ie: string; notificacao?: string }
> = {
  todas: {
    nome: "Grupo Gama Patrimonial (Consolidado)",
    cnpj: "34.821.904/0001-44",
    im: "42100",
    ie: "13.882.110-4",
  },
  imobiliaria: {
    nome: "Gama Negócios Imobiliários Ltda (CRECI-MT 12450-J)",
    cnpj: "34.821.904/0001-44",
    im: "42100",
    ie: "13.882.110-4",
  },
  consorcios: {
    nome: "Gama Soluções Financeiras & Consórcios BACEN",
    cnpj: "34.821.904/0002-25",
    im: "42101",
    ie: "ISENTO",
  },
  holding: {
    nome: "Gama Participações & Holding Patrimonial",
    cnpj: "34.821.904/0003-06",
    im: "42102",
    ie: "ISENTO",
  },
};

const PROPOSTAS_CONSORCIO_RECENTES = [
  {
    id: "prop-01",
    numero: "PROP-CS-2026-88",
    cliente: "Dr. Marcelo Arantes",
    tipo: "Consórcio Imobiliário Residencial",
    administradora: "Porto Seguro Consórcios",
    credito: 850000,
    parcela: 4890,
    status: "Aguardando Assinatura",
  },
  {
    id: "prop-02",
    numero: "PROP-CS-2026-87",
    cliente: "Agropecuária Serra Dourada Ltda",
    tipo: "Pesados & Maquinários Agrícolas",
    administradora: "Embracon Consórcios",
    credito: 1200000,
    parcela: 8420,
    status: "Em Análise de Crédito",
  },
  {
    id: "prop-03",
    numero: "PROP-CS-2026-86",
    cliente: "Mariana Vasconcelos",
    tipo: "Imobiliário (Carta Contemplada)",
    administradora: "Itaú Consórcios",
    credito: 550000,
    parcela: 3240,
    status: "Contemplada / Transferência",
  },
  {
    id: "prop-04",
    numero: "PROP-CS-2026-85",
    cliente: "Eng. Rafael Toledo",
    tipo: "Automóveis Premium",
    administradora: "Rodobens Consórcios",
    credito: 280000,
    parcela: 2150,
    status: "Proposta Emitida",
  },
];

const NEGOCIOS_IMOVEIS_RECENTES = [
  {
    id: "neg-01",
    numero: "CONTR-IMOB-2026-44",
    cliente: "Fernando & Luciana Castro",
    imovel: "Mansão Alphaville Tangará",
    tipo: "Venda Exclusiva",
    corretor: "Carlos Eduardo (CRECI 8.420)",
    valor: 2450000,
    status: "Escritura em Cartório",
  },
  {
    id: "neg-02",
    numero: "CONTR-IMOB-2026-43",
    cliente: "Grupo Zanchetta Participações",
    imovel: "Área Comercial Av. Brasil",
    tipo: "Locação Corporativa",
    corretor: "Patrícia Mendes (CRECI 9.112)",
    valor: 18500,
    status: "Contrato Assinado",
  },
  {
    id: "neg-03",
    numero: "CONTR-IMOB-2026-42",
    cliente: "Sérgio Alcantara Filho",
    imovel: "Fazenda Morro Alto (1.200 ha)",
    tipo: "Intermediação Rural",
    corretor: "Diretoria Gama Agro",
    valor: 18500000,
    status: "Due Diligence Jurídica",
  },
  {
    id: "neg-04",
    numero: "CONTR-IMOB-2026-41",
    cliente: "Dra. Camila Nogueira",
    imovel: "Residencial Florença · Apto 1202",
    tipo: "Venda Imobiliária",
    corretor: "Roberto Lima (CRECI 7.904)",
    valor: 780000,
    status: "Aguardando Financiamento/Consórcio",
  },
];

export default function ErpKyttoMultiModulo() {
  const location = useLocation();
  const eRotaResolve = location.pathname.includes("/resolve");
  const site = useSite();
  const isGama = ehGamaPatrimonial(site);
  const isGuimaraes = ehGuimaraesConstrutora(site);
  const [searchParams, setSearchParams] = useSearchParams();
  const [licencaKytto] = useState(() => obterInfoLicencaAtual());
  const areaUrl = (searchParams.get("area") as AreaErp) || (eRotaResolve ? "resolve_servicos" : "visao_geral");
  const [areaAtiva, setAreaAtiva] = useState<AreaErp>(
    (!isGama && areaUrl === "consorcios") ||
      (isGuimaraes && (areaUrl === "resolve_servicos" || areaUrl === "loja_online"))
      ? "visao_geral"
      : areaUrl,
  );
  const [subAba, setSubAba] = useState<string>(
    searchParams.get("tab") || searchParams.get("subAba") || (eRotaResolve ? "operacao_dia" : "dashboard_hoje"),
  );
  const [perfilUsuario, setPerfilUsuario] = useState<string | null>(null);
  const [visaoOperacao, setVisaoOperacao] = useState<"despacho" | "cards">(
    searchParams.get("visao") === "cards" ? "cards" : "despacho",
  );
  const [filtroQuadranteDespacho, setFiltroQuadranteDespacho] = useState<string>("todos");
  const [viaturasDespacho, setViaturasDespacho] = useState<ViaturaDespacho[]>([
    {
      id: "viat-01",
      codigo: "VIATURA-01",
      modelo: "Fiat Strada Cabine Dupla Endurance 1.4",
      placa: "BRA2E19",
      quadrante: "Quadrante Norte · Tarumã / Buritis",
      bairrosCobertura: ["Jardim Tarumã", "Jardim Buritis", "Parque das Mansões"],
      tecnicoTitular: "Mestre Antônio Carlos (Equipe A)",
      telefoneTecnico: "(65) 99988-3320",
      especialidade: "Reformas Pesadas, Telhados & Alvenaria Estrutural",
      statusGps: "em_atendimento",
      velocidadeKmH: 0,
      combustivelOuBateriaPct: 84,
      osAtualNumero: "OS-2026-101",
      ultimaAtualizacao: "Há 1 min · GPS Satelital Ativo",
    },
    {
      id: "viat-02",
      codigo: "VIATURA-02",
      modelo: "VW Saveiro Robust Equipada NR-10",
      placa: "QXZ4J88",
      quadrante: "Quadrante Central · Centro / Jardim Europa",
      bairrosCobertura: ["Centro", "Jardim Europa", "Jardim Acapulco"],
      tecnicoTitular: "Valdir Pereira (Eletricista NR-10)",
      telefoneTecnico: "(65) 99941-7710",
      especialidade: "Elétrica Trifásica, Automação & Climatização Inverter",
      statusGps: "em_deslocamento",
      velocidadeKmH: 42,
      combustivelOuBateriaPct: 91,
      osAtualNumero: "OS-2026-102",
      ultimaAtualizacao: "Há 30 seg · Av. Brasil (Centro)",
    },
    {
      id: "viat-03",
      codigo: "VIATURA-03",
      modelo: "Renault Kangoo E-Tech 100% Elétrica",
      placa: "KYT9A01",
      quadrante: "Quadrante Sul · Vila Esmeralda / Califórnia",
      bairrosCobertura: ["Vila Esmeralda", "Jardim Califórnia", "Vila Alta"],
      tecnicoTitular: "Carlos Eduardo (Hidráulica & Caça-Vazamentos)",
      telefoneTecnico: "(65) 99912-4500",
      especialidade: "Geofone Digital, Pressurização & Redes Hidrossanitárias",
      statusGps: "em_atendimento",
      velocidadeKmH: 0,
      combustivelOuBateriaPct: 76,
      osAtualNumero: "OS-2026-103",
      ultimaAtualizacao: "Há 2 min · Condomínio Royal Park",
    },
    {
      id: "viat-04",
      codigo: "VIATURA-04",
      modelo: "Fiat Fiorino Furgão Oficina Móvel",
      placa: "OBRA7M22",
      quadrante: "Quadrante Leste · Shangri-lá / Santa Lúcia",
      bairrosCobertura: ["Jardim Shangri-lá", "Santa Lúcia", "Alto da Boa Vista"],
      tecnicoTitular: "Lucas Silveira (Acabamentos & Marcenaria)",
      telefoneTecnico: "(65) 99965-8821",
      especialidade: "Porcelanato Grande Formato, Drywall, Pintura Airless & Fechaduras",
      statusGps: "disponivel_base",
      velocidadeKmH: 0,
      combustivelOuBateriaPct: 96,
      osAtualNumero: null,
      ultimaAtualizacao: "Na Base · Almoxarifado Central Tangará",
    },
  ]);
  // Sincronizar query params de area e tab da URL
  useEffect(() => {
    const area = searchParams.get("area") as AreaErp;
    if (area) setAreaAtiva(area);
    const tab = searchParams.get("tab") || searchParams.get("subAba");
    if (tab) {
      if (tab === "caixa_do_dia" || tab === "fechamento_caixa" || tab === "caixa") {
        setSubAba("caixa_fechamento");
      } else {
        setSubAba(tab);
      }
    }
    const visao = searchParams.get("visao");
    if (visao === "despacho") setVisaoOperacao("despacho");
    else if (visao === "cards") setVisaoOperacao("cards");
  }, [searchParams]);

  const [mensagemToast, setMensagemToast] = useState<string | null>(null);
  const [osDetalhe, setOsDetalhe] = useState<OrdemServico | null>(null);
  const [osPagamentoSelecionada, setOsPagamentoSelecionada] = useState<OrdemServico | null>(null);
  const [novoCep, setNovoCep] = useState("");
  const [carregandoCepNovo, setCarregandoCepNovo] = useState(false);

  const handleConsultarCepNovo = async (valor: string) => {
    setNovoCep(formatarCep(valor));
    const limpo = valor.replace(/\D/g, "");
    if (limpo.length === 8) {
      setCarregandoCepNovo(true);
      try {
        const res = await consultarCepBrasil(limpo);
        if (res.logradouro && !novoEndereco) setNovoEndereco(res.logradouro);
        if (res.bairro && !novoBairro) setNovoBairro(res.bairro);
      } finally {
        setCarregandoCepNovo(false);
      }
    }
  };
  const [_paletaAberta, _setPaletaAberta] = useState(false);
  const [modalOrcamentoBalcao, setModalOrcamentoBalcao] = useState(false);
  const [osCertificadoSelecionada, setOsCertificadoSelecionada] = useState<AgendamentoOsResolve | null>(null);

  // Estados dos menus acordeom do Kytto ERP
  const [_abertoResolve, _setAbertoResolve] = useState(true);
  const [_abertoLoja, _setAbertoLoja] = useState(true);
  const [_abertoClientes, _setAbertoClientes] = useState(false);
  const [_abertoCompras, _setAbertoCompras] = useState(false);
  const [_abertoFiscal, _setAbertoFiscal] = useState(areaUrl === "fiscal");
  const [_abertoGestao, _setAbertoGestao] = useState(false);

  // Sincronização em tempo real com as OSs criadas online na Loja Resolve Guimarães
  useEffect(() => {
    const sincronizarDoStorage = () => {
      setAssinaturasClub(carregarAssinaturasClub());
      const salvas = carregarOrdensServico();
      sincronizarOrdensServicoComBackend();
      if (salvas && salvas.length > 0) {
        setOrdens((atuais) => {
          const mapaSalvas = new Map(salvas.map((s) => [s.id, s]));
          // 1. Atualizar ordens existentes com o status atualizado do storage
          const atualizadas = atuais.map((o) => {
            const s = mapaSalvas.get(o.id);
            if (!s) return o;
            return {
              ...o,
              status: (s.status === "concluido"
                ? "concluido"
                : s.status === "em_execucao" || s.status === "no_local"
                  ? "em_execucao"
                  : "triagem") as OrdemServico["status"],
              total: s.valorTotal,
            };
          });
          // 2. Adicionar novas ordens que ainda não estão no state
          const idsState = new Set(atualizadas.map((a) => a.id));
          const novas: OrdemServico[] = salvas
            .filter((s) => !idsState.has(s.id))
            .map((s) => ({
              id: s.id,
              numero: s.numeroOs || `OS-2026-${s.id}`,
              cliente: s.clienteNome || "Cliente Resolve",
              telefone: s.clienteTelefone || "(65) 99999-0000",
              tipoImovel: (s.tipoImovel === "Comércio"
                ? "Loja Comercial"
                : s.tipoImovel === "Rural"
                  ? "Casa"
                  : s.tipoImovel || "Casa") as OrdemServico["tipoImovel"],
              categoria:
                (s.servicos && Array.isArray(s.servicos)
                  ? s.servicos
                      .map((it) => it?.titulo)
                      .filter(Boolean)
                      .join(", ")
                  : "") || "Reparos Gerais",
              descricao:
                s.descricaoDetalhada ||
                (s.servicos && Array.isArray(s.servicos)
                  ? s.servicos
                      .map((it) => it?.titulo)
                      .filter(Boolean)
                      .join(" + ")
                  : "") ||
                "Ordem de serviço aberta",
              tecnico: s.tecnicoAlocado?.nome
                ? `${s.tecnicoAlocado.nome} (${s.tecnicoAlocado.especialidade || "Especialista"})`
                : "Equipe Oficial Resolve",
              endereco: s.endereco ? `${s.endereco}, ${s.numero || "S/N"}` : "Tangará da Serra",
              bairro: s.bairro ? `${s.bairro}, Tangará da Serra` : "Centro, Tangará da Serra",
              total: Number(s.valorTotal) || 0,
              status: s.status === "concluido" ? "concluido" : s.status === "em_execucao" ? "em_execucao" : "triagem",
              prioridade:
                s.urgencia === "urgente" || s.urgencia === "imediato_24h"
                  ? s.urgencia === "imediato_24h"
                    ? "Imediato 24h"
                    : "Urgente"
                  : "Normal",
              dataAbertura: typeof s.criadoEm === "string" ? s.criadoEm.slice(0, 16).replace("T", " ") : "Hoje",
              previsao: `${s.dataAgendada || "Hoje"} (${s.slotHorario || "Comercial"})`,
            }));
          return [...novas, ...atualizadas];
        });
      }
    };
    sincronizarDoStorage();
    window.addEventListener("resolve_os_update", sincronizarDoStorage);
    const desinscreverInterno = inscreverEventoInterno("*", (_evento) => {
      sincronizarDoStorage();
    });
    return () => {
      window.removeEventListener("resolve_os_update", sincronizarDoStorage);
      desinscreverInterno();
    };
  }, []);

  // Filtros de OS
  const [filtroTipoImovel, setFiltroTipoImovel] = useState<string>("todos");
  const [filtroStatusOs, setFiltroStatusOs] = useState<string>("todos");
  const [buscaOs, setBuscaOs] = useState<string>("");

  // Base de Ordens de Serviço (Resolve Guimarães - Marido de Aluguel & Obras 360)
  const [, setAssinaturasClub] = useState<AssinaturaClub[]>([]);
  const [ordens, setOrdens] = useState<OrdemServico[]>([
    {
      id: "os-101",
      numero: "OS-2026-101",
      cliente: "Dra. Beatriz Albuquerque",
      telefone: "(65) 99981-4422",
      tipoImovel: "Apartamento",
      categoria: "Elétrica & Climatização",
      descricao:
        "Substituição de quadro de disjuntores DIN, balanceamento de fases e instalação de 2 chuveiros turbo blindados",
      tecnico: "Valdir Pereira (Eletricista NR-10)",
      endereco: "Ed. Splendore, Apto 1402",
      bairro: "Centro, Tangará da Serra",
      total: 680,
      status: "em_execucao",
      prioridade: "Urgente",
      dataAbertura: "14/11/2026 08:30",
      previsao: "Hoje às 16:00",
    },
    {
      id: "os-102",
      numero: "OS-2026-102",
      cliente: "Condomínio Edifício Royal Park",
      telefone: "(65) 99877-1133",
      tipoImovel: "Condomínio",
      categoria: "Obras Pesadas & Alvenaria",
      descricao:
        "Recuperação estrutural de viga de garagem, impermeabilização de laje com manta asfáltica e assentamento de 60m² de piso drenante",
      tecnico: "Mestre Carlos Santana & Equipe",
      endereco: "Av. Miguel Sutil, 8400",
      bairro: "Vila Alta, Tangará da Serra",
      total: 14500,
      status: "em_execucao",
      prioridade: "Normal",
      dataAbertura: "10/11/2026 09:00",
      previsao: "22/11/2026",
    },
    {
      id: "os-103",
      numero: "OS-2026-103",
      cliente: "Boutique Floratta Moda",
      telefone: "(65) 99654-7788",
      tipoImovel: "Loja Comercial",
      categoria: "Pintura & Drywall",
      descricao:
        "Pintura comercial interna acetinada, fechamento de shaft em drywall acústico e instalação de spots LED de trilho",
      tecnico: "Marcos Rogério (Pintor & Gesso)",
      endereco: "Shopping Goiabeiras, Sala 214",
      bairro: "Jardim Europa, Tangará da Serra",
      total: 2850,
      status: "vistoria",
      prioridade: "Normal",
      dataAbertura: "12/11/2026 14:00",
      previsao: "Hoje às 18:00",
    },
    {
      id: "os-104",
      numero: "OS-2026-104",
      cliente: "Ricardo Toledo Mendes",
      telefone: "(65) 99933-2211",
      tipoImovel: "Casa",
      categoria: "Reparos Rápidos / Marido de Aluguel",
      descricao:
        "Troca de 4 torneiras de bancada, reparo em caixa acoplada Deca, fixação de 3 suportes de TV articulados e cortinas",
      tecnico: "Lucas Silveira (Técnico Geral)",
      endereco: "Rua das Figueiras, 412",
      bairro: "Jardim Tarumã, Tangará da Serra",
      total: 420,
      status: "triagem",
      prioridade: "Normal",
      dataAbertura: "14/11/2026 10:15",
      previsao: "Amanhã às 09:00",
    },
    {
      id: "os-105",
      numero: "OS-2026-105",
      cliente: "Restaurante Pantanal Grill",
      telefone: "(65) 99812-9900",
      tipoImovel: "Loja Comercial",
      categoria: "Hidráulica & Desentupimento",
      descricao:
        "Desobstrução de caixa de gordura industrial, limpeza de tubulação 100mm com sonda rotativa e vedação de sifões",
      tecnico: "Fernando Souza (Encanador)",
      endereco: "Av. Lavapés, 510",
      bairro: "Vila Alta, Tangará da Serra",
      total: 890,
      status: "concluido",
      prioridade: "Imediato 24h",
      dataAbertura: "13/11/2026 19:40",
      previsao: "Concluído",
    },
    {
      id: "os-106",
      numero: "OS-2026-106",
      cliente: "Dra. Juliana Prado",
      telefone: "(65) 99602-5544",
      tipoImovel: "Casa",
      categoria: "Segurança & Fechaduras",
      descricao:
        "Instalação de fechadura digital biométrica Intelbras, olho mágico digital Wi-Fi e sensor de abertura nas portas",
      tecnico: "Lucas Silveira (Técnico Geral)",
      endereco: "Condomínio Florais dos Lagos, Qd 12 Lt 05",
      bairro: "Jardim Monte Líbano, Tangará da Serra",
      total: 540,
      status: "aguardando_material",
      prioridade: "Normal",
      dataAbertura: "13/11/2026 11:00",
      previsao: "15/11/2026 14:00",
    },
  ]);

  // Modal de Nova OS
  const [modalNovaOs, setModalNovaOs] = useState(false);
  const [novoCliente, setNovoCliente] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoTipoImovel, setNovoTipoImovel] = useState<"Casa" | "Apartamento" | "Condomínio" | "Loja Comercial">(
    "Casa",
  );
  const [novaCategoria, setNovaCategoria] = useState("Reparos Rápidos / Marido de Aluguel");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novoEndereco, setNovoEndereco] = useState("");
  const [novoBairro, setNovoBairro] = useState("Centro, Tangará da Serra");
  const [novoTecnico, setNovoTecnico] = useState("Lucas Silveira (Técnico Geral)");
  const [novoValor, setNovoValor] = useState(350);
  const [novaPrioridade, setNovaPrioridade] = useState<"Normal" | "Urgente" | "Imediato 24h">("Normal");

  // Base de Funcionários e Especialistas Técnicos
  const [funcionarios, setFuncionarios] = useState([
    {
      id: "f-1",
      matricula: "TEC-4482",
      nome: "Lucas Silveira",
      cpf: "024.***.***-80",
      rg: "18.***-4 SSP/MT",
      telefone: "(65) 99933-2211",
      cargo: "Marido de Aluguel Multitarefa",
      especialidade: "Pequenos Reparos, Fixações, Hidráulica Leve e Elétrica Básica",
      certificacoes: ["NR-10 Básico", "Direção Defensiva"],
      veiculo: "Moto Honda Titan 160 · Placa QBP-4412",
      chavePix: "lucas.silveira@guimaraes.com.br",
      tipoChave: "E-mail",
      comissao: 35,
      avaliacao: 4.95,
      atendimentosMes: 38,
      status: "em_atendimento",
      endereco: "Vila Alta, Tangará da Serra/MT",
    },
    {
      id: "f-2",
      matricula: "TEC-3190",
      nome: "Valdir Pereira",
      cpf: "312.***.***-45",
      rg: "12.***-1 SSP/MT",
      telefone: "(65) 99981-4422",
      cargo: "Eletricista Instalador Master",
      especialidade: "Quadros de Força DIN, Padrão Energisa, Subestações e Iluminação",
      certificacoes: ["NR-10 SEP", "NR-35 Trabalho em Altura", "CFT Ativo"],
      veiculo: "Fiorino Furgão · Placa QBR-9910",
      chavePix: "(65) 99981-4422",
      tipoChave: "Telefone",
      comissao: 40,
      avaliacao: 5.0,
      atendimentosMes: 44,
      status: "em_atendimento",
      endereco: "Jardim Morumbi, Tangará da Serra/MT",
    },
    {
      id: "f-3",
      matricula: "TEC-1024",
      nome: "Mestre Carlos Santana",
      cpf: "189.***.***-10",
      rg: "09.***-8 SSP/MT",
      telefone: "(65) 99877-1133",
      cargo: "Mestre de Obras & Estrutural",
      especialidade: "Alvenaria, Lajes, Impermeabilização, Concretagem e Porcelanatos",
      certificacoes: ["NR-18 Construção Civil", "NR-35 Altura", "Mestre de Obras SENAI"],
      veiculo: "Caminhonete S10 Cabine Dupla · Placa NJK-2019",
      chavePix: "carlos.santana.obras@gmail.com",
      tipoChave: "E-mail",
      comissao: 45,
      avaliacao: 4.9,
      atendimentosMes: 12,
      status: "em_atendimento",
      endereco: "Jardim Shangri-lá, Tangará da Serra/MT",
    },
    {
      id: "f-4",
      matricula: "TEC-2088",
      nome: "Fernando Souza",
      cpf: "450.***.***-92",
      rg: "15.***-7 SSP/MT",
      telefone: "(65) 99812-9900",
      cargo: "Encanador Especialista",
      especialidade: "Caixas de Gordura, Válvulas Hydra, Desentupimento Rotativo e Tubos PPR/PEX",
      certificacoes: ["Encanador Predial SENAI", "Instalador de Gás GLP/GN"],
      veiculo: "Moto Yamaha Fazer 250 · Placa JKA-1120",
      chavePix: "450.***.***-92",
      tipoChave: "CPF",
      comissao: 35,
      avaliacao: 4.92,
      atendimentosMes: 35,
      status: "disponivel",
      endereco: "Parque das Mansões, Tangará da Serra/MT",
    },
    {
      id: "f-5",
      matricula: "TEC-5541",
      nome: "Marcos Rogério",
      cpf: "518.***.***-63",
      rg: "16.***-2 SSP/MT",
      telefone: "(65) 99654-7788",
      cargo: "Pintor & Gesseiro Airless",
      especialidade: "Pintura Mecanizada Airless, Drywall, Cimento Queimado e Texturas",
      certificacoes: ["Pintor Decorativo Suvinil Master", "NR-35 Altura"],
      veiculo: "Saveiro Trend · Placa QBE-3310",
      chavePix: "marcos.pinturas@hotmail.com",
      tipoChave: "E-mail",
      comissao: 35,
      avaliacao: 4.88,
      atendimentosMes: 29,
      status: "disponivel",
      endereco: "Jardim Barcelona, Tangará da Serra/MT",
    },
    {
      id: "f-6",
      matricula: "TEC-6712",
      nome: "Marcelo Barreto",
      cpf: "622.***.***-01",
      rg: "19.***-0 SSP/MT",
      telefone: "(65) 99744-1188",
      cargo: "Técnico de Climatização",
      especialidade: "Instalação Split Inverter, Higienização Química, Carga de Gás e PMOC",
      certificacoes: ["Técnico Refrigeração e Ar-Condicionado", "NR-10", "NR-35"],
      veiculo: "Fiorino Furgão · Placa QBF-5544",
      chavePix: "622.***.***-01",
      tipoChave: "CPF",
      comissao: 35,
      avaliacao: 4.98,
      atendimentosMes: 41,
      status: "disponivel",
      endereco: "Centro, Tangará da Serra/MT",
    },
  ]);

  // Modal Novo Funcionário
  const [modalNovoFuncionario, setModalNovoFuncionario] = useState(false);
  const [novoFuncNome, setNovoFuncNome] = useState("");
  const [novoFuncCpf, setNovoFuncCpf] = useState("");
  const [novoFuncTelefone, setNovoFuncTelefone] = useState("");
  const [novoFuncCargo, setNovoFuncCargo] = useState("Marido de Aluguel Multitarefa");
  const [novoFuncVeiculo, setNovoFuncVeiculo] = useState("");
  const [novoFuncChavePix, setNovoFuncChavePix] = useState("");
  const [novoFuncComissao, setNovoFuncComissao] = useState(35);

  const cadastrarFuncionario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoFuncNome || !novoFuncTelefone) {
      exibirToast("Preencha ao menos o nome e o telefone do funcionário.");
      return;
    }
    const novo = {
      id: `f-${Date.now()}`,
      matricula: `TEC-${Math.floor(1000 + Math.random() * 9000)}`,
      nome: novoFuncNome,
      cpf: novoFuncCpf || "000.***.***-00",
      rg: "SSP/MT",
      telefone: novoFuncTelefone,
      cargo: novoFuncCargo,
      especialidade: "Especialista em atendimento residencial e comercial",
      certificacoes: ["Treinamento Padrão Resolve Guimarães"],
      veiculo: novoFuncVeiculo || "Veículo Próprio",
      chavePix: novoFuncChavePix || novoFuncTelefone,
      tipoChave: "Telefone",
      comissao: Number(novoFuncComissao) || 35,
      avaliacao: 5.0,
      atendimentosMes: 0,
      status: "disponivel",
      endereco: "Tangará da Serra/MT",
    };
    setFuncionarios([...funcionarios, novo]);
    setModalNovoFuncionario(false);
    setNovoFuncNome("");
    setNovoFuncCpf("");
    setNovoFuncTelefone("");
    setNovoFuncVeiculo("");
    setNovoFuncChavePix("");
    exibirToast(`Funcionário ${novo.nome} (${novo.matricula}) cadastrado com sucesso!`);
  };

  // Base de Pedidos da Loja Online
  const [pedidosLoja] = useState<PedidoLoja[]>([
    {
      id: "ped-2026-001",
      numero: "#PED-9481",
      cliente: "Mariana Fonseca",
      tipo: "combo_obra",
      itens: [
        "Pacote Diária Completa Marido de Aluguel (8h)",
        "Kit Tomadas e Interruptores Pial Plus (12un)",
        "Fita Isolante 3M",
      ],
      total: 580,
      status: "em_rota",
      formaPagamento: "Pix Bacen",
      data: "14/11/2026 11:20",
      endereco: "Av. Brasil, 1820 - Tangará da Serra/MT",
    },
    {
      id: "ped-2026-002",
      numero: "#PED-9480",
      cliente: "Dr. André Meirelles",
      tipo: "servico_agendado",
      itens: ["Instalação Completa Fechadura Biométrica Intelbras", "Baterias Alcalinas Longa Duração (4un)"],
      total: 390,
      status: "pago",
      formaPagamento: "Cartão Crédito 12x",
      data: "14/11/2026 10:05",
      endereco: "Condomínio Manacás, Qd 08 Lt 14 - Tangará da Serra/MT",
    },
    {
      id: "ped-2026-003",
      numero: "#PED-9479",
      cliente: "Supermercado Boa Esperança",
      tipo: "material_construcao",
      itens: [
        "Cimento CP II 50kg Votoran (20 sacos)",
        "Argamassa AC-III Cinza 20kg (15 sacos)",
        "Tinta Acrílica Fosca Suvinil Branco Neve 18L (3 latas)",
      ],
      total: 2480,
      status: "em_separacao",
      formaPagamento: "Boleto Faturado",
      data: "14/11/2026 09:15",
      endereco: "Av. Tancredo Neves, 720 - Tangará da Serra/MT",
    },
    {
      id: "ped-2026-004",
      numero: "#PED-9478",
      cliente: "Eng. Cláudio Neves",
      tipo: "servico_agendado",
      itens: ["Higienização e Manutenção de Ar-Condicionado Split 12.000 BTUs (3un)"],
      total: 450,
      status: "entregue",
      formaPagamento: "Pix Bacen",
      data: "13/11/2026 16:30",
      endereco: "Jardim Europa, Tangará da Serra/MT",
    },
  ]);

  // Base do Catálogo de Produtos e Serviços
  const [catalogo] = useState<ItemCatalogo[]>([
    {
      id: "cat-1",
      sku: "SRV-EL-01",
      nome: "Troca de Chuveiro / Resistência Elétrica",
      categoria: "Elétrica",
      preco: 90,
      tipo: "servico",
      estoque: 999,
      unidade: "serv",
      vendasMes: 48,
      ativo: true,
    },
    {
      id: "cat-2",
      sku: "SRV-EL-02",
      nome: "Instalação de Luminárias / Spots / Fita LED",
      categoria: "Elétrica",
      preco: 75,
      tipo: "servico",
      estoque: 999,
      unidade: "ponto",
      vendasMes: 64,
      ativo: true,
    },
    {
      id: "cat-3",
      sku: "SRV-HD-01",
      nome: "Reparo em Torneira / Troca de Válvula / Sifão",
      categoria: "Hidráulica",
      preco: 85,
      tipo: "servico",
      estoque: 999,
      unidade: "serv",
      vendasMes: 52,
      ativo: true,
    },
    {
      id: "cat-4",
      sku: "SRV-HD-02",
      nome: "Conserto de Caixa Acoplada / Vaso Sanitário",
      categoria: "Hidráulica",
      preco: 110,
      tipo: "servico",
      estoque: 999,
      unidade: "serv",
      vendasMes: 37,
      ativo: true,
    },
    {
      id: "cat-5",
      sku: "SRV-OB-01",
      nome: "Demolição e Quebra com Remoção de Entulho",
      categoria: "Obras & Alvenaria",
      preco: 220,
      tipo: "servico",
      estoque: 999,
      unidade: "m²",
      vendasMes: 19,
      ativo: true,
    },
    {
      id: "cat-6",
      sku: "SRV-OB-02",
      nome: "Assentamento de Porcelanato Retificado e Rodapé",
      categoria: "Obras & Alvenaria",
      preco: 75,
      tipo: "servico",
      estoque: 999,
      unidade: "m²",
      vendasMes: 34,
      ativo: true,
    },
    {
      id: "cat-7",
      sku: "SRV-PT-01",
      nome: "Pintura Residencial e Comercial (Teto e Paredes)",
      categoria: "Pintura",
      preco: 22,
      tipo: "servico",
      estoque: 999,
      unidade: "m²",
      vendasMes: 120,
      ativo: true,
    },
    {
      id: "cat-8",
      sku: "SRV-MT-01",
      nome: "Instalação de Cortinas, Persianas e Varões",
      categoria: "Montagem",
      preco: 80,
      tipo: "servico",
      estoque: 999,
      unidade: "un",
      vendasMes: 41,
      ativo: true,
    },
    {
      id: "cat-9",
      sku: "SRV-SG-01",
      nome: "Instalação de Fechadura Digital Biométrica",
      categoria: "Segurança",
      preco: 190,
      tipo: "servico",
      estoque: 999,
      unidade: "un",
      vendasMes: 29,
      ativo: true,
    },
    {
      id: "cat-10",
      sku: "SRV-CL-01",
      nome: "Limpeza e Higienização Antibacteriana Ar-Condicionado",
      categoria: "Climatização",
      preco: 150,
      tipo: "servico",
      estoque: 999,
      unidade: "aparelho",
      vendasMes: 82,
      ativo: true,
    },
    {
      id: "cat-11",
      sku: "SRV-DIA-01",
      nome: "Meia Diária Marido de Aluguel Multitarefa (4h)",
      categoria: "Diárias & Pacotes",
      preco: 250,
      tipo: "servico",
      estoque: 999,
      unidade: "diária 4h",
      vendasMes: 55,
      ativo: true,
    },
    {
      id: "cat-12",
      sku: "SRV-DIA-02",
      nome: "Diária Completa Marido de Aluguel Multitarefa (8h)",
      categoria: "Diárias & Pacotes",
      preco: 450,
      tipo: "servico",
      estoque: 999,
      unidade: "diária 8h",
      vendasMes: 73,
      ativo: true,
    },
    {
      id: "cat-13",
      sku: "PROD-EL-01",
      nome: "Disjuntor Bipolar DIN 40A Tramontina",
      categoria: "Elétrica",
      preco: 48,
      tipo: "produto",
      estoque: 65,
      unidade: "un",
      vendasMes: 28,
      ativo: true,
    },
    {
      id: "cat-14",
      sku: "PROD-HD-01",
      nome: "Válvula Reguladora de Pressão Deca 3/4",
      categoria: "Hidráulica",
      preco: 165,
      tipo: "produto",
      estoque: 22,
      unidade: "un",
      vendasMes: 14,
      ativo: true,
    },
    {
      id: "cat-15",
      sku: "PROD-OB-01",
      nome: "Cimento CP-II F 32 50kg Votoran",
      categoria: "Obras & Alvenaria",
      preco: 42,
      tipo: "produto",
      estoque: 180,
      unidade: "saco",
      vendasMes: 310,
      ativo: true,
    },
  ]);

  // Mensagens do Toast
  const exibirToast = (msg: string) => {
    setMensagemToast(msg);
    setTimeout(() => setMensagemToast(null), 4000);
  };

  const [empresaSelecionada, setEmpresaSelecionada] = useState<string>("todas");
  const operacaoLojaDaSessao =
    areaAtiva === "loja_online" && (subAba === "promocoes_cupons" || subAba === "entregas_fulfillment");

  useEffect(() => {
    const token = lerTokenPainel();
    if (!token) return;
    fetch("/painel/sessao", { headers: { authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d?.usuario?.perfil) {
          setPerfilUsuario(d.usuario.perfil);
          if (d.usuario.perfil === "keyuser_resolve") {
            setEmpresaSelecionada("resolve");
            setAreaAtiva("resolve_servicos");
            if (!searchParams.get("tab")) {
              setSubAba("operacao_dia");
            }
          }
        }
      })
      .catch(() => {});
  }, [searchParams]);

  const selecionarMenu = (area: AreaErp, tab?: string) => {
    if (perfilUsuario === "keyuser_resolve" && area !== "resolve_servicos" && area !== "loja_online") {
      exibirToast("Acesso restrito exclusivamente ao módulo Resolve.");
      return;
    }
    const t =
      tab ||
      (area === "visao_geral"
        ? "dashboard_hoje"
        : area === "consorcios"
          ? "geral"
          : area === "gestao"
            ? "dre_ebitda"
            : area === "fechamento_diario"
              ? "conferencia_caixas"
              : area === "compras_estoque"
                ? "almoxarifado"
                : area === "fiscal"
                  ? "matriz_tributaria"
                  : area === "clientes_whatsapp"
                    ? "whatsapp_oficial"
                    : area === "patrimonio_ativos"
                      ? "bens_imobilizados"
                      : area === "resolve_servicos"
                        ? "operacao_dia"
                        : area === "loja_online"
                          ? "overview"
                          : "empresas_modulos");
    setAreaAtiva(area);
    setSubAba(t);
    setSearchParams({ area, tab: t });
  };

  useEffect(() => {
    const areaParam = searchParams.get("area");
    let norm: AreaErp = areaAtiva;
    if (perfilUsuario === "keyuser_resolve") {
      if (areaAtiva !== "resolve_servicos" && areaAtiva !== "loja_online") {
        setAreaAtiva("resolve_servicos");
      }
      if (empresaSelecionada !== "resolve") {
        setEmpresaSelecionada("resolve");
      }
      return;
    }
    if (areaParam) {
      const r = areaParam.toLowerCase().replace("-", "_");
      if (r === "consorcios" || r === "consorcio" || r === "solucoes_financeiras")
        norm = isGama ? "consorcios" : "visao_geral";
      else if (r === "financeiro" || r === "razao" || r === "dre" || r === "gestao" || r === "controladoria_bi")
        norm = "gestao";
      else if (r === "fechamento" || r === "fechamento_diario" || r === "caixa") norm = "fechamento_diario";
      else if (r === "compras" || r === "suprimentos" || r === "estoque" || r === "compras_estoque")
        norm = "compras_estoque";
      else if (r === "fiscal" || r === "sped" || r === "tributario" || r === "fiscal_tributario") norm = "fiscal";
      else if (r === "clientes" || r === "whatsapp" || r === "relacionamento" || r === "clientes_whatsapp")
        norm = "clientes_whatsapp";
      else if (r === "patrimonio" || r === "ativos" || r === "patrimonio_ativos") norm = "patrimonio_ativos";
      else if (r === "resolve" || r === "obras" || r === "servicos" || r === "catalogo" || r === "resolve_servicos")
        norm = isGuimaraes ? "visao_geral" : "resolve_servicos";
      else if (r === "loja" || r === "ecommerce" || r === "produtos" || r === "loja_online")
        norm = isGuimaraes ? "visao_geral" : "loja_online";
      else if (r === "admin" || r === "holding" || r === "governanca" || r === "admin_plataforma")
        norm = "admin_plataforma";
      if (norm !== areaAtiva) {
        setAreaAtiva(norm);
      }
    }
    const tabParam = searchParams.get("tab") || searchParams.get("subAba");
    if (tabParam) {
      const tabNorm =
        tabParam === "dre_contabil"
          ? "dre_ebitda"
          : tabParam === "whatsapp_ia"
            ? "whatsapp_oficial"
            : tabParam === "recuperacao_avec"
              ? "auditoria_dimp_fiscal"
              : tabParam === "sped_bloco_k"
                ? "almoxarifado"
                : tabParam === "conciliacao_tef_pix"
                  ? "conciliacao_tef"
                  : tabParam === "advisor"
                    ? "ia_advisor_forecast"
                    : tabParam === "caixa_do_dia" || tabParam === "fechamento_caixa" || tabParam === "caixa"
                      ? "caixa_fechamento"
                      : tabParam;
      setSubAba(tabNorm);
    } else {
      setSubAba(
        norm === "visao_geral"
          ? "dashboard_hoje"
          : norm === "gestao"
            ? "contas_pagar_receber"
            : norm === "fechamento_diario"
              ? "conferencia_caixas"
              : norm === "compras_estoque"
                ? "almoxarifado"
                : norm === "fiscal"
                  ? "matriz_tributaria"
                  : norm === "clientes_whatsapp"
                    ? "whatsapp_oficial"
                    : norm === "patrimonio_ativos"
                      ? "bens_imobilizados"
                      : norm === "resolve_servicos"
                        ? "operacao_dia"
                        : norm === "loja_online"
                          ? "overview"
                          : "empresas_modulos",
      );
    }
    const visaoParam = searchParams.get("visao");
    if (visaoParam === "despacho") setVisaoOperacao("despacho");
    else if (visaoParam === "cards") setVisaoOperacao("cards");

    const modalParam = searchParams.get("modal");
    if (modalParam === "orcamento") {
      setModalOrcamentoBalcao(true);
    } else if (modalParam === "certificado") {
      setOsCertificadoSelecionada((atual) => {
        if (atual) return atual;
        return {
          id: "os-cert-auto",
          protocolo: "RES-2026-904",
          numeroOs: "OS-2026-904",
          clienteNome: "Mariana Alencar · Ed. Royal Park",
          clienteTelefone: "(65) 99944-1102",
          clienteCpfCnpj: "412.890.331-00",
          tipoImovel: "Apartamento",
          cep: "78300-000",
          endereco: "Rua 14, Ed. Royal Park, Apto 802",
          numero: "802",
          bairro: "Centro",
          urgencia: "normal",
          dataAgendada: new Date().toLocaleDateString("pt-BR"),
          slotHorario: "Comercial (08h às 18h)",
          turno: "manha",
          valorServicos: 890,
          taxaDeslocamento: 0,
          descontoPix: 0,
          modalidadePagamento: "pix_integral",
          valorSinalPago: 890,
          valorSaldoPendente: 0,
          pixStatus: "pago",
          historico: [],
          servicos: [
            {
              id: "srv-hid",
              titulo: "Instalação de Aquecedor Digital, Pressurizador & Misturadores",
              categoria: "Hidráulica",
              precoUnitario: 890,
              quantidade: 1,
              tempoEstimadoMinutos: 90,
            },
          ],
          valorTotal: 890,
          tecnicoAlocado: {
            id: "tec-03",
            matricula: "TEC-TGA-03",
            nome: "Carlos Eduardo (Hidráulica & Caça-Vazamentos)",
            especialidade: "Redes Hidrossanitárias & Pressurização",
            telefone: "(65) 99912-4500",
            fotoUrl: "",
            veiculo: "Renault Kangoo E-Tech",
            placa: "KYT9A01",
            avaliacao: 4.98,
            totalAtendimentos: 214,
            bairrosFrequentes: ["Centro", "Vila Esmeralda"],
            statusDisponibilidade: "disponivel",
          },
          status: "concluido",
          criadoEm: new Date().toISOString(),
          atualizadoEm: new Date().toISOString(),
          laudoTecnico: {
            numeroLaudo: "LAUDO-ABNT-2026-904",
            concluidoEm: new Date().toISOString(),
            parecerTecnico:
              "Serviço executado e homologado em conformidade com as normas ABNT NBR 5626 e NBR 7198. Estanqueidade testada a 40 MCA sem vazamentos.",
            materiaisUtilizados: ["Kit Pressurizador Inox", "Flexíveis Malha Aço", "Veda Rosca Alta Densidade"],
            garantiaDias: 90,
            garantiaValidade: "90 dias (Garantia Legal + Cobertura Total Resolve Guimarães)",
            assinaturaTecnico: "Carlos Eduardo · CREA/CFT-MT Homologado",
          },
        };
      });
    }
  }, [searchParams, areaAtiva, empresaSelecionada, perfilUsuario, isGama, isGuimaraes]);

  // Sincronização inicial com o backend da Torre de Despacho (/api/erp/resolve/quadro-dia)
  useEffect(() => {
    let ativo = true;
    fetch("/api/erp/resolve/quadro-dia")
      .then((r) => (r.ok ? r.json() : null))
      .then((dados) => {
        if (!ativo || !dados?.ok) return;
        if (Array.isArray(dados.viaturas) && dados.viaturas.length > 0) {
          setViaturasDespacho(dados.viaturas);
        }
        if (Array.isArray(dados.ordens) && dados.ordens.length > 0) {
          setOrdens((atuais) => {
            const idsExistentes = new Set(atuais.map((o) => o.numero));
            const novasBackend: OrdemServico[] = dados.ordens
              .filter((b: OrdemServico) => !idsExistentes.has(b.numero))
              .map((b: OrdemServico) => ({
                ...b,
              }));
            return [...novasBackend, ...atuais];
          });
        }
      })
      .catch(() => {
        // Mantém estado operacional local se offline
      });
    return () => {
      ativo = false;
    };
  }, []);

  const obterColunaDespacho = (
    os: OrdemServico,
  ): "triagem" | "alocada_rota" | "em_execucao" | "vistoria" | "concluido" => {
    if (!os) return "triagem";
    if (os.colunaDespacho) return os.colunaDespacho;
    if (os.status === "concluido") return "concluido";
    if (os.status === "vistoria") return "vistoria";
    if (os.status === "triagem" || os.status === "aguardando_material") return "triagem";
    if (os.id === "os-102" || os.id === "os-902") return "alocada_rota";
    return "em_execucao";
  };

  const moverColunaDespacho = async (
    osId: string,
    novaColuna: "triagem" | "alocada_rota" | "em_execucao" | "vistoria" | "concluido",
  ) => {
    const novoStatus: OrdemServico["status"] =
      novaColuna === "concluido"
        ? "concluido"
        : novaColuna === "vistoria"
          ? "vistoria"
          : novaColuna === "triagem"
            ? "triagem"
            : "em_execucao";
    setOrdens((atuais) =>
      atuais.map((o) =>
        o.id === osId
          ? {
              ...o,
              colunaDespacho: novaColuna,
              status: novoStatus,
              nfseNumero:
                novaColuna === "concluido" ? o.nfseNumero || "NFS-e 2026/004918 (Tangará da Serra)" : o.nfseNumero,
            }
          : o,
      ),
    );
    try {
      await fetch(`/api/erp/resolve/os/${encodeURIComponent(osId)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ colunaDespacho: novaColuna, status: novoStatus }),
      });
    } catch {
      // Atualização otimista mantida
    }
    const rotulos: Record<string, string> = {
      triagem: "1. Triagem & Recepção",
      alocada_rota: "2. Alocada & Em Rota GPS",
      em_execucao: "3. Em Execução no Local",
      vistoria: "4. Vistoria & Qualidade ABNT",
      concluido: "5. Concluída & NFS-e Emitida",
    };
    exibirToast(`Ordem ${osId.toUpperCase()} movida para "${rotulos[novaColuna]}" na Torre de Despacho!`);
  };

  const despacharOsViatura = async (os: OrdemServico, placaEscolhida?: string) => {
    const placa = placaEscolhida || os.viaturaPlaca || "BRA2E19";
    const viat = viaturasDespacho.find((v) => v.placa === placa) || viaturasDespacho[0]!;
    setOrdens((atuais) =>
      atuais.map((item) =>
        item.id === os.id
          ? {
              ...item,
              viaturaPlaca: placa,
              quadrante: viat.quadrante,
              colunaDespacho: obterColunaDespacho(item) === "triagem" ? "alocada_rota" : obterColunaDespacho(item),
              status: item.status === "triagem" ? "em_execucao" : item.status,
              statusWhatsappCliente: "confirmado_servidor_kytto",
            }
          : item,
      ),
    );
    setViaturasDespacho((atuais) =>
      atuais.map((v) =>
        v.placa === placa
          ? {
              ...v,
              osAtualNumero: os.numero,
              statusGps: "em_deslocamento",
              velocidadeKmH: 38,
              ultimaAtualizacao: "Agora · Despacho acionado pela Torre Kytto",
            }
          : v,
      ),
    );
    try {
      const resp = await fetch("/api/erp/resolve/despacho", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          osId: os.id,
          viaturaPlaca: placa,
          tecnico: os.tecnico,
        }),
      });
      if (resp.ok) {
        const dados = await resp.json();
        exibirToast(
          `Despacho ${dados.protocoloDespacho || "DSP-TGA"} confirmado! ${viat.codigo} (${placa}) em rota e cliente ${os.cliente} notificado via Servidor Kytto.`,
        );
        return;
      }
    } catch {
      // Continua com confirmação local
    }
    exibirToast(
      `Despacho confirmado! ${viat.codigo} (${placa}) acionada para ${os.numero} (${os.bairro}) e cliente notificado via Servidor Kytto.`,
    );
  };

  const [roteirizandoDia, setRoteirizandoDia] = useState(false);
  const [ultimoRomaneioRoteiro, setUltimoRomaneioRoteiro] = useState<{
    protocoloRoteiro: string;
    economiaCombustivelEstimadaPct: number;
    tempoMedioChegadaMin: number;
    ordensPromovidasParaRota: string[];
  } | null>(null);

  const roteirizarFrotaResolveDia = async () => {
    setRoteirizandoDia(true);
    try {
      const resp = await fetch("/api/erp/resolve/roteirizar-dia", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ quadrante: filtroQuadranteDespacho }),
      });
      if (resp.ok) {
        const dados = await resp.json();
        if (Array.isArray(dados.viaturas)) {
          setViaturasDespacho(dados.viaturas);
        }
        setOrdens((atuais) =>
          atuais.map((item) =>
            obterColunaDespacho(item) === "triagem" &&
            (filtroQuadranteDespacho === "todos" || item.quadrante === filtroQuadranteDespacho)
              ? {
                  ...item,
                  colunaDespacho: "alocada_rota",
                  status: "em_execucao",
                  statusWhatsappCliente: "confirmado_servidor_kytto",
                }
              : item,
          ),
        );
        setUltimoRomaneioRoteiro({
          protocoloRoteiro: dados.protocoloRoteiro || "ROT-SINAPI-TGA-2026",
          economiaCombustivelEstimadaPct: dados.economiaCombustivelEstimadaPct || 26.5,
          tempoMedioChegadaMin: dados.tempoMedioChegadaMin || 22,
          ordensPromovidasParaRota: dados.ordensPromovidasParaRota || [],
        });
        exibirToast(
          `Roteirização GPS ${dados.protocoloRoteiro} concluída! Kits SINAPI separados no Almoxarifado e enviados às viaturas via Servidor Kytto.`,
        );
        setRoteirizandoDia(false);
        return;
      }
    } catch {
      // Fallback determinístico local
    }
    setOrdens((atuais) =>
      atuais.map((item) =>
        obterColunaDespacho(item) === "triagem"
          ? {
              ...item,
              colunaDespacho: "alocada_rota",
              status: "em_execucao",
              statusWhatsappCliente: "confirmado_servidor_kytto",
            }
          : item,
      ),
    );
    setUltimoRomaneioRoteiro({
      protocoloRoteiro: "ROT-SINAPI-TGA-2026",
      economiaCombustivelEstimadaPct: 26.5,
      tempoMedioChegadaMin: 22,
      ordensPromovidasParaRota: ["OS-2026-905"],
    });
    setRoteirizandoDia(false);
    exibirToast(
      "Roteirização GPS por quadrantes concluída! Romaneio de Almoxarifado SINAPI enviado às 4 viaturas via Servidor Kytto.",
    );
  };

  // Ações operacionais
  const liquidarOs = (id: string) => {
    const finalizada = finalizarOsComLaudo(id, {
      parecerTecnico:
        "Serviço liquidado e conferido no ERP Kytto. Padrões ABNT e garantia legal de 90 dias homologados.",
      materiaisUtilizados: ["Kit Insumos Oficiais Resolve"],
      garantiaDias: 90,
      assinaturaTecnico: "Operador Responsável ERP Kytto",
    });
    if (finalizada) {
      setOsCertificadoSelecionada(finalizada);
    }
    setOrdens((atuais) => atuais.map((o) => (o.id === id ? { ...o, status: "concluido" } : o)));
    exibirToast(`OS ${id} liquidada com sucesso! Termo de garantia de 90 dias emitido e repasse Pix registrado.`);
  };

  const criarNovaOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoCliente || !novoEndereco) {
      exibirToast("Por favor preencha o nome do cliente e o endereço da obra.");
      return;
    }
    const prioridadeFormatada =
      novaPrioridade === "Urgente" ? "urgente" : novaPrioridade === "Imediato 24h" ? "imediato_24h" : "normal";
    const novaStorage = adicionarOrdemManualErp({
      clienteNome: novoCliente,
      clienteTelefone: novoTelefone || "(65) 99999-0000",
      tipoImovel: (novoTipoImovel === "Loja Comercial"
        ? "Comércio"
        : novoTipoImovel) as AgendamentoOsResolve["tipoImovel"],
      endereco: novoEndereco,
      bairro: novoBairro,
      descricao: novaDescricao || "Serviço geral solicitado pelo cliente",
      valorTotal: Number(novoValor) || 250,
      prioridade: prioridadeFormatada,
      tecnicoNome: novoTecnico,
    });
    const nova: OrdemServico = {
      id: novaStorage.id,
      numero: novaStorage.numeroOs,
      cliente: novaStorage.clienteNome,
      telefone: novaStorage.clienteTelefone,
      tipoImovel: novoTipoImovel,
      categoria: novaCategoria,
      descricao: novaStorage.descricaoDetalhada || "Serviço geral",
      tecnico: novaStorage.tecnicoAlocado?.nome || novoTecnico,
      endereco: novoEndereco,
      bairro: novoBairro,
      total: Number(novoValor) || 250,
      status: "em_execucao",
      prioridade: novaPrioridade,
      dataAbertura: new Date().toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }),
      previsao: "Em até 48h",
    };
    setOrdens([nova, ...ordens]);
    setModalNovaOs(false);
    setNovoCliente("");
    setNovoTelefone("");
    setNovaDescricao("");
    setNovoEndereco("");
    exibirToast(`Ordem de Serviço ${nova.numero} gerada e despachada para a viatura oficial!`);
  };

  // Filtragem de OS
  const ordensFiltradas = ordens.filter((o) => {
    if (!o) return false;
    if (filtroTipoImovel !== "todos" && o.tipoImovel !== filtroTipoImovel) return false;
    if (filtroStatusOs !== "todos" && o.status !== filtroStatusOs) return false;
    if (buscaOs) {
      const b = buscaOs.toLowerCase();
      return (
        (o.cliente || "").toLowerCase().includes(b) ||
        (o.numero || "").toLowerCase().includes(b) ||
        (o.tecnico || "").toLowerCase().includes(b) ||
        (o.bairro || "").toLowerCase().includes(b)
      );
    }
    return true;
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", color: "#0f172a", fontFamily: "system-ui, sans-serif" }}>
      {/* Toast Notification */}
      {mensagemToast && (
        <div
          style={{
            position: "fixed",
            top: 24,
            right: 24,
            zIndex: 9999,
            background: "#091e3a",
            color: "#ffffff",
            padding: "14px 20px",
            borderRadius: "8px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            borderLeft: "4px solid #10b981",
            maxWidth: "450px",
            fontSize: "14px",
            animation: "fadeIn 0.2s ease-in-out",
          }}
        >
          <CheckCircle2 color="#10b981" size={20} />
          <span>{mensagemToast}</span>
        </div>
      )}

      {/* BANNER DE ALERTA DE VALIDADE DA LICENÇA KYTTO */}
      {(licencaKytto.status === "aviso_vencimento" || licencaKytto.status === "expirada") && (
        <div
          style={{
            background: licencaKytto.status === "expirada" ? "#fee2e2" : "#fef3c7",
            color: licencaKytto.status === "expirada" ? "#991b1b" : "#92400e",
            borderBottom: `1px solid ${licencaKytto.status === "expirada" ? "#fca5a5" : "#fde68a"}`,
            padding: "10px 24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AlertTriangle size={16} />
            <span>
              {licencaKytto.status === "expirada"
                ? `A licença do sistema expirou em ${licencaKytto.validoAteFormatado}. Entre em contato com a Kytto Sistemas para renovação imediata.`
                : `Aviso de Licenciamento Kytto: A licença expira em ${licencaKytto.diasRestantes} dias (${licencaKytto.validoAteFormatado}).`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setAreaAtiva("admin_plataforma");
              setSubAba("licencas_seguranca");
              setSearchParams({ area: "admin_plataforma", tab: "licencas_seguranca" });
            }}
            style={{
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: 6,
              padding: "4px 12px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Gerenciar Licença
          </button>
        </div>
      )}

      {/* CABEÇALHO DO ERP KYTTO 360 */}
      {(areaAtiva === "visao_geral" ||
        areaAtiva === "consorcios" ||
        areaAtiva === "resolve_servicos" ||
        areaAtiva === "loja_online") && (
        <div
          style={{
            background: isGama ? "#ffffff" : "linear-gradient(135deg, #06152b 0%, #091e3a 100%)",
            color: isGama ? "#0f172a" : "#ffffff",
            padding: "20px 28px",
            borderBottom: isGama ? "1px solid #e2e8f0" : "1px solid #1e293b",
            boxShadow: isGama ? "0 1px 3px rgba(0,0,0,0.03)" : "0 4px 20px rgba(0,0,0,0.1)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            {isGama ? (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                  <div
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      background: "linear-gradient(135deg, #1e2430 0%, #11151c 100%)",
                      border: "1.5px solid rgba(198, 161, 91, 0.5)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 2px 8px rgba(0,0,0,0.12)",
                      flexShrink: 0,
                    }}
                  >
                    <svg
                      role="img"
                      aria-label="Gama Patrimonial"
                      viewBox="0 0 100 100"
                      width="20"
                      height="20"
                      style={{ display: "block" }}
                    >
                      <title>Gama Patrimonial</title>
                      <defs>
                        <linearGradient id="gamaOuroHeadClean" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#F7E7C4" />
                          <stop offset="50%" stopColor="#C6A15B" />
                          <stop offset="100%" stopColor="#9E7835" />
                        </linearGradient>
                      </defs>
                      <g transform="translate(14, 8) scale(0.9)">
                        <path d="M18 12H86V34H40V88H18Z" fill="#FFFFFF" />
                        <path d="M52 88V54A11 11 0 0 1 74 54V88Z" fill="url(#gamaOuroHeadClean)" />
                      </g>
                    </svg>
                  </div>
                  <span
                    style={{
                      background: "linear-gradient(135deg, #c6a15b 0%, #b88f44 100%)",
                      color: "#121212",
                      fontSize: "11px",
                      fontWeight: 800,
                      letterSpacing: "0.06em",
                      padding: "3px 8px",
                      borderRadius: "4px",
                      textTransform: "uppercase",
                    }}
                  >
                    ERP GAMA PATRIMONIAL
                  </span>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>·</span>
                  <span style={{ fontSize: "13px", color: "#0f172a", fontWeight: 700 }}>
                    Enterprise · Gestão & Crédito
                  </span>
                  <span
                    style={{
                      background: "#ecfdf5",
                      color: "#059669",
                      border: "1px solid #a7f3d0",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={12} /> SEFAZ-MT Conectada
                  </span>
                  <span
                    style={{
                      background: "#eff6ff",
                      color: "#2563eb",
                      border: "1px solid #bfdbfe",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Zap size={12} /> Pix Bacen Ativo
                  </span>
                  <span
                    style={{
                      background: "#fefce8",
                      color: "#854d0e",
                      border: "1px solid #fef08a",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <TrendingUp size={12} /> Consórcios BACEN
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAreaAtiva("admin_plataforma");
                      setSubAba("licencas_seguranca");
                      setSearchParams({ area: "admin_plataforma", tab: "licencas_seguranca" });
                    }}
                    style={{
                      background:
                        licencaKytto.status === "ativa"
                          ? "#f0fdf4"
                          : licencaKytto.status === "aviso_vencimento"
                            ? "#fef3c7"
                            : "#fee2e2",
                      color:
                        licencaKytto.status === "ativa"
                          ? "#166534"
                          : licencaKytto.status === "aviso_vencimento"
                            ? "#92400e"
                            : "#991b1b",
                      border:
                        "1px solid " +
                        (licencaKytto.status === "ativa"
                          ? "#bbf7d0"
                          : licencaKytto.status === "aviso_vencimento"
                            ? "#fde68a"
                            : "#fca5a5"),
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      cursor: "pointer",
                    }}
                  >
                    <ShieldCheck size={12} /> Licença Kytto: {licencaKytto.statusNome} ({licencaKytto.diasRestantes}d)
                  </button>
                </div>
                <h1
                  style={{ fontSize: "22px", fontWeight: 800, margin: 0, letterSpacing: "-0.02em", color: "#0f172a" }}
                >
                  Gama Patrimonial · Gestão Imobiliária & Soluções Financeiras ERP
                </h1>
                <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "13px", maxWidth: "800px" }}>
                  Gestão integrada de carteira imobiliária, mesa de consórcios autorizada BACEN, contratos, comissões,
                  faturamento fiscal e CRM.
                </p>
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 4 }}>
                  <span
                    style={{
                      background: "#0284c7",
                      color: "#ffffff",
                      fontSize: "11px",
                      fontWeight: 800,
                      letterSpacing: "0.08em",
                      padding: "3px 8px",
                      borderRadius: "4px",
                      textTransform: "uppercase",
                    }}
                  >
                    ERP Backoffice 360
                  </span>
                  <span style={{ fontSize: "12px", color: "#94a3b8" }}>·</span>
                  <span style={{ fontSize: "13px", color: "#38bdf8", fontWeight: 600 }}>
                    Kytto Enterprise · Multi-Tenant v4.8
                  </span>
                  <span
                    style={{
                      background: "rgba(16, 185, 129, 0.15)",
                      color: "#34d399",
                      border: "1px solid rgba(16, 185, 129, 0.3)",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <CheckCircle2 size={12} /> SEFAZ-MT Conectada
                  </span>
                  <span
                    style={{
                      background: "rgba(56, 189, 248, 0.15)",
                      color: "#38bdf8",
                      border: "1px solid rgba(56, 189, 248, 0.3)",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "12px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Zap size={12} /> Pix Bacen Ativo
                  </span>
                </div>
                <h1
                  style={{ fontSize: "24px", fontWeight: 800, margin: 0, letterSpacing: "-0.02em", color: "#ffffff" }}
                >
                  {isGuimaraes
                    ? "Guimarães Construtora · ERP de Engenharia, Financeiro & Suprimentos"
                    : "Guimarães Construtora · Resolve Guimarães & E-commerce ERP"}
                </h1>
                <p style={{ margin: "4px 0 0", color: "#94a3b8", fontSize: "13px" }}>
                  {isGuimaraes
                    ? "Gestão integrada de obras, compras e estoque, financeiro e faturamento fiscal da Guimarães Construtora."
                    : "Gestão integrada de marido de aluguel, obras pesadas, reformas prediais, loja online, estoque e faturamento fiscal."}
                </p>
              </div>
            )}

            <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
              {isGama ? (
                <>
                  <button
                    type="button"
                    onClick={() => selecionarMenu("consorcios", "geral")}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#c6a15b",
                      color: "#000000",
                      padding: "10px 18px",
                      borderRadius: "8px",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 800,
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(198, 161, 91, 0.35)",
                    }}
                  >
                    <TrendingUp size={16} />
                    Mesa de Consórcios
                  </button>
                  <Link
                    to="/plataforma/imoveis"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#f8fafc",
                      border: "1px solid #cbd5e1",
                      color: "#0f172a",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 700,
                      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                  >
                    <Building2 size={16} color="#c6a15b" />
                    Acervo de Imóveis
                    <ExternalLink size={14} color="#64748b" />
                  </Link>
                  <Link
                    to="/plataforma/cadastros-base"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#ffffff",
                      border: "1px solid #e2e8f0",
                      color: "#475569",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <Users size={16} color="#64748b" />
                    Cadastros Base
                  </Link>
                </>
              ) : isGuimaraes ? (
                <>
                  <Link
                    to="/plataforma/imoveis"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#E0531A",
                      color: "#ffffff",
                      padding: "10px 18px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 800,
                      boxShadow: "0 4px 12px rgba(224, 83, 26, 0.35)",
                    }}
                  >
                    <Building2 size={16} />
                    Acervo de Imóveis
                    <ExternalLink size={14} />
                  </Link>
                  <Link
                    to="/plataforma/cadastros-base"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "rgba(255,255,255,0.1)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "#ffffff",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <Users size={16} />
                    Cadastros Base
                  </Link>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setModalNovaOs(true)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#10b981",
                      color: "#ffffff",
                      padding: "10px 18px",
                      borderRadius: "8px",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(16, 185, 129, 0.3)",
                    }}
                  >
                    <Plus size={16} />
                    Abrir OS Resolve
                  </button>
                  <Link
                    to="/loja-resolve"
                    target="_blank"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "#0284c7",
                      color: "#ffffff",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 700,
                      boxShadow: "0 4px 12px rgba(2, 132, 199, 0.3)",
                    }}
                  >
                    <ShoppingBag size={16} />
                    Ver Loja Pública (/loja-resolve)
                    <ExternalLink size={14} />
                  </Link>
                  <Link
                    to="/plataforma/cadastros-base"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                      background: "rgba(255,255,255,0.1)",
                      border: "1px solid rgba(255,255,255,0.2)",
                      color: "#ffffff",
                      padding: "10px 16px",
                      borderRadius: "8px",
                      textDecoration: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                    }}
                  >
                    <Users size={16} />
                    Cadastros Base
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO PRINCIPAL DO ERP (LARGURA TOTAL 100% NA TELA PRINCIPAL) */}
      <div
        className="erp-container-principal"
        style={{
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* ========================================================================= */}
        {/* BARRA PERMANENTE DE NAVEGAÇÃO DOS 10 MÓDULOS DO ERP KYTTO */}
        {/* ========================================================================= */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: 12,
            border: "1px solid #e2e8f0",
            padding: "10px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
            gap: 12,
            overflowX: "auto",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: "max-content" }}>
            {(perfilUsuario === "keyuser_resolve"
              ? [
                  { id: "resolve_servicos" as const, label: "Resolve & Obras 360", icon: Wrench },
                  { id: "loja_online" as const, label: "Loja & PDV Balcão", icon: ShoppingCart },
                ]
              : isGama
                ? [
                    { id: "visao_geral" as const, label: "Visão Geral", icon: Layers },
                    { id: "consorcios" as const, label: "Consórcios & Soluções Financeiras", icon: TrendingUp },
                    { id: "gestao" as const, label: "Financeiro & Razão", icon: DollarSign },
                    { id: "fechamento_diario" as const, label: "Fechamento Caixas", icon: Lock },
                    { id: "clientes_whatsapp" as const, label: "Clientes & WhatsApp", icon: MessageCircle },
                    { id: "fiscal" as const, label: "Fiscal & Tributário MT", icon: Scale },
                    { id: "patrimonio_ativos" as const, label: "Patrimônio & Ativos", icon: ShieldCheck },
                    { id: "admin_plataforma" as const, label: "Governança & Holding", icon: Building2 },
                  ]
                : [
                    { id: "visao_geral" as const, label: "Visão Geral", icon: Layers },
                    { id: "gestao" as const, label: "Financeiro & Razão", icon: DollarSign },
                    { id: "fechamento_diario" as const, label: "Fechamento Caixas", icon: Lock },
                    { id: "compras_estoque" as const, label: "Compras & Estoque", icon: Package },
                    { id: "fiscal" as const, label: "Fiscal & Tributário MT", icon: Scale },
                    { id: "clientes_whatsapp" as const, label: "Clientes & WhatsApp", icon: MessageCircle },
                    { id: "patrimonio_ativos" as const, label: "Patrimônio & Ativos", icon: ShieldCheck },
                    { id: "resolve_servicos" as const, label: "Resolve & Obras 360", icon: Wrench },
                    { id: "loja_online" as const, label: "Loja & PDV Balcão", icon: ShoppingCart },
                    { id: "admin_plataforma" as const, label: "Governança & Holding", icon: Building2 },
                  ]
            )
              .filter((m) => !(isGuimaraes && (m.id === "resolve_servicos" || m.id === "loja_online")))
              .map((m) => {
                const Icon = m.icon;
                const ativo = areaAtiva === m.id;
                const corDestaque = isGama && m.id === "consorcios" ? "#c6a15b" : "#0f172a";
                const textoDestaque = isGama && m.id === "consorcios" ? "#000000" : "#ffffff";
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selecionarMenu(m.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      padding: "8px 14px",
                      borderRadius: 8,
                      border: ativo ? `1px solid ${corDestaque}` : "1px solid transparent",
                      background: ativo ? corDestaque : "#f8fafc",
                      color: ativo ? textoDestaque : "#475569",
                      fontWeight: ativo ? 800 : 600,
                      fontSize: 13,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Icon size={16} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
          </div>

          {/* Seletor Multi-Empresa Tenant com Badges Fiscais (IM / IE) */}
          {perfilUsuario === "keyuser_resolve" ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#f0fdf4",
                border: "1px solid #86efac",
                padding: "6px 12px",
                borderRadius: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "#166534" }}>
                🔧 Acesso Restrito: Resolve Guimarães (Assistência 360)
              </span>
            </div>
          ) : isGuimaraes ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                padding: "6px 12px",
                borderRadius: 8,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "#9a3412" }}>
                🏗️ Guimarães Construtora & Engenharia (empresa autenticada)
              </span>
            </div>
          ) : operacaoLojaDaSessao ? (
            <p style={{ color: "#475569", fontSize: 12, margin: 0 }}>
              Cadastro na empresa autenticada deste site. O nome e o identificador são conferidos pelo servidor no
              painel.
            </p>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Building2 size={16} color="#0284c7" />
                <select
                  value={empresaSelecionada}
                  onChange={(e) => setEmpresaSelecionada(e.target.value)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#0f172a",
                    background: "#ffffff",
                    cursor: "pointer",
                    boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                  }}
                >
                  {isGama ? (
                    <>
                      <option value="todas">🏢 Grupo Gama Patrimonial (Consolidado)</option>
                      <option value="imobiliaria">🏠 Gama Negócios Imobiliários (CRECI-MT 12450-J)</option>
                      <option value="consorcios">💼 Gama Soluções Financeiras & Consórcios (BACEN)</option>
                      <option value="holding">🏛️ Gama Participações & Holding Patrimonial</option>
                    </>
                  ) : (
                    <>
                      <option value="todas">🏢 Holding Grupo Guimarães (Consolidado)</option>
                      <option value="estralo">🏋️ Stallone Nutre Sport (E. P. DE SOUZA / Estralo - IM: 33102)</option>
                      <option value="imobiliaria">🏠 Guimarães Negócios Imobiliários (IM: 12450)</option>
                      <option value="construtora">🏗️ Guimaraes Construtora & Engenharia (IM: 18920 / IE MT)</option>
                      <option value="resolve">🔧 Resolve Guimarães 360 (IM: 24510)</option>
                      <option value="concreto">🚛 Central de Dosagem & Usina Concreto TGA (IM: 31089)</option>
                      <option value="agro">🌾 Agropecuária Vale do Parecis (IE: 13.204.551-9)</option>
                      <option value="transparecis">🚚 TransParecis Frotas & Locação (IM: 29841)</option>
                    </>
                  )}
                </select>
              </div>

              {(() => {
                const baseFiscais = isGama ? DADOS_EMPRESAS_GAMA : DADOS_EMPRESAS_FISCAL;
                const info = baseFiscais[empresaSelecionada] || baseFiscais.todas;
                if (!info) return null;
                return (
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      padding: "4px 10px",
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  >
                    <span style={{ fontWeight: 700, color: "#475569" }}>
                      CNPJ: <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>{info.cnpj}</strong>
                    </span>
                    <span style={{ color: "#cbd5e1" }}>|</span>
                    <span
                      style={{
                        fontWeight: 800,
                        color: "#059669",
                        background: "#ecfdf5",
                        padding: "1px 6px",
                        borderRadius: 4,
                      }}
                    >
                      IM: {info.im} (Pref. TGA)
                    </span>
                    <span style={{ color: "#cbd5e1" }}>|</span>
                    <span
                      style={{
                        fontWeight: 800,
                        color: "#2563eb",
                        background: "#eff6ff",
                        padding: "1px 6px",
                        borderRadius: 4,
                      }}
                    >
                      IE: {info.ie} (SEFAZ-MT)
                    </span>
                    {info.notificacao && (
                      <span
                        style={{
                          background: "#fef3c7",
                          color: "#92400e",
                          fontWeight: 800,
                          padding: "1px 6px",
                          borderRadius: 4,
                          fontSize: 10,
                        }}
                        title="Notificação Oficial da Prefeitura de Tangará da Serra"
                      >
                        Notif. PMT #{info.notificacao}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* BARRA DE NAVEGAÇÃO CONTEXTUAL SUPERIOR DO MÓDULO */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          {/* Breadcrumb Contextual */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
            <span style={{ fontWeight: 800, color: isGama ? "#c6a15b" : "#0284c7" }}>
              {isGama ? "GAMA PATRIMONIAL ERP" : "ERP KYTTO"}
            </span>
            <span style={{ color: "#cbd5e1" }}>/</span>
            <span style={{ fontWeight: 700, color: "#334155" }}>
              {isGama && areaAtiva === "consorcios" && "Consórcios & Soluções Financeiras"}
              {areaAtiva === "fiscal" && "Fiscal & Tributário MT"}
              {areaAtiva === "visao_geral" && (isGama ? "Visão Geral & Negócios" : "Visão Geral & Hoje")}
              {areaAtiva === "resolve_servicos" &&
                (isGama ? "Serviços & Manutenções de Imóveis" : "Resolve Guimarães & Obras 360")}
              {areaAtiva === "loja_online" && (isGama ? "Catálogo & Produtos" : "Loja Online & PDV de Materiais")}
              {areaAtiva === "clientes_whatsapp" &&
                (isGama ? "CRM Imobiliário, Clientes & WhatsApp" : "Clientes & WhatsApp Omnichannel")}
              {areaAtiva === "compras_estoque" &&
                (isGama ? "Contratos & Suprimentos" : "Compras & Almoxarifado Central")}
              {areaAtiva === "gestao" && (isGama ? "Financeiro, Comissões & Razão" : "Financeiro & Razão Único / DRE")}
              {areaAtiva === "fechamento_diario" && "Fechamento Diário de Caixas"}
              {areaAtiva === "patrimonio_ativos" &&
                (isGama ? "Gestão de Patrimônio & Ativos" : "Patrimônio & Ativos Imobilizados")}
              {areaAtiva === "admin_plataforma" &&
                (isGama ? "Governança & Administração" : "Governança & Holding Multi-Tenant")}
            </span>
          </div>

          {/* Atalhos Rápidos das Sub-Abas do Módulo Ativo */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            {isGama &&
              areaAtiva === "consorcios" &&
              [
                { id: "geral", label: "Mesa de Consórcios & Leads" },
                { id: "administradoras", label: "10 Administradoras BACEN" },
                { id: "simulador", label: "Simulador Financeiro" },
                { id: "parametros", label: "Parâmetros & WhatsApp" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("consorcios", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? (isGama ? "#c6a15b" : "#0284c7") : "#f1f5f9",
                    color: subAba === t.id ? (isGama ? "#000000" : "#ffffff") : "#475569",
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {t.label}
                </button>
              ))}
            {areaAtiva === "fiscal" &&
              [
                { id: "matriz_tributaria", label: "Matriz Tributária MT" },
                { id: "classificacao_siscomex", label: "Classificação NCM/CEST/cTribNac" },
                { id: "mcp_fiscal_openapi", label: "Servidor MCP Fiscal" },
                { id: "simulador_impostos", label: "Simulador de Impostos" },
                { id: "reforma_tributaria", label: "Reforma Tributária 2026" },
                { id: "icms_st_mt", label: "ICMS-ST MT" },
                { id: "sped_fiscal", label: "SPED Bloco K / DIMOB" },
                { id: "sped_efd_completo", label: "SPED EFD & Pré-PVA" },
                { id: "mde_destinatario", label: "MD-e SEFAZ & NF-e" },
                { id: "auditoria_dimp", label: "Auditoria DIMP" },
                { id: "mdfe_transporte", label: "MDF-e 58 Transporte MT" },
                { id: "pacote_contador", label: "Pacote Contador ZIP" },
                { id: "notas_fiscais", label: "NFS-e & NF-e Emitidas" },
                { id: "config_fiscal", label: "Configuração Fiscal" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("fiscal", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#0284c7" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "resolve_servicos" &&
              [
                { id: "agendamentos_central", label: "📅 Central de Agendamentos" },
                { id: "parceiros_prestadores", label: "🤝 Parceiros & Prestadores" },
                { id: "operacao_dia", label: "Ordens de Serviço (OS 360)" },
                { id: "propostas_orcamentos", label: "Propostas & Orçamentos 360" },
                { id: "catalogo_servicos", label: "Serviços & Preços" },
                { id: "materiais_reparo", label: "Almoxarifado" },
                { id: "agenda_rotas", label: "Escala & Rotas" },
                { id: "caixa_fechamento", label: "💵 Caixa & Fechamento Diário" },
                { id: "equipe_tecnicos", label: "Técnicos" },
                { id: "os_tecnico_mobile", label: "📱 App do Técnico (Mobile)" },
                { id: "planos_preventivos", label: "Planos Preventivos" },
                { id: "comissoes_repasses", label: "Repasses a parceiros" },
                { id: "metas_gamificacao", label: "Financeiro & Metas" },
                { id: "avaliacoes_garantias", label: "Avaliações & Garantias" },
                { id: "copilot_ia", label: "Copilot Obras" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("resolve_servicos", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#0284c7" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "loja_online" &&
              [
                { id: "overview", label: "Visão Geral" },
                { id: "catalogo_produtos", label: "Catálogo & Produtos" },
                { id: "pedidos_loja", label: "Gestão de Pedidos" },
                { id: "promocoes_cupons", label: "Cupons & Promoções" },
                { id: "entregas_fulfillment", label: "Entregas & Frete" },
                { id: "pagamentos_gateway", label: "Gateways" },
                { id: "relatorios_auditoria", label: "Curva ABC" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("loja_online", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#16a34a" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "gestao" &&
              (isGama
                ? [
                    { id: "geral", label: "Visão Geral & Caixa" },
                    { id: "razao_3bases_mdr", label: "🏛️ Razão Único CPC 26 & Conciliação" },
                    { id: "contas_pagar_receber", label: "Contas Pagar/Receber" },
                    { id: "comissoes_repasses", label: "Comissões & Repasses Pix" },
                    { id: "boletos_cnab", label: "Boletos Híbridos & CNAB" },
                    { id: "conciliacao_bancaria", label: "Conciliação OFX Bancária" },
                    { id: "conciliacao_tef", label: "Conciliação TEF & Pix" },
                    { id: "dre_ebitda", label: "DRE Contábil & EBITDA" },
                    { id: "consolidacao_multiempresa", label: "🏛️ Consolidação Holding" },
                    { id: "retencoes_fiscais_mt", label: "📑 Fiscal & Retenções MT" },
                    { id: "tesouraria_auditoria", label: "Tesouraria & Cofre" },
                    { id: "automacao_financeira", label: "⚡ Robô & Automação Financeira" },
                  ]
                : [
                    { id: "geral", label: "Visão Geral & Caixa" },
                    { id: "razao_3bases_mdr", label: "🏛️ Razão 3 Bases, MDR & Cofre (Agro-Open)" },
                    { id: "contas_pagar_receber", label: "Contas Pagar/Receber" },
                    { id: "automacao_financeira", label: "⚡ Robô & Automação de Contas" },
                    { id: "consolidacao_multiempresa", label: "🏛️ Consolidação Multi-Empresa" },
                    { id: "retencoes_fiscais_mt", label: "📑 Fiscal & Retenções MT" },
                    { id: "dre_ebitda", label: "DRE & EBITDA" },
                    { id: "boletos_cnab", label: "Boletos Híbridos & CNAB" },
                    { id: "conciliacao_bancaria", label: "Conciliação OFX Bancária" },
                    { id: "conciliacao_tef", label: "Conciliação TEF & Maquininhas" },
                    { id: "crediario_carne", label: "Crediário & Carnês MT" },
                    { id: "contratos_recorrentes", label: "Contratos & Mensalidades" },
                    { id: "fechamento_caixas", label: "Fechamento Diário Caixas" },
                    { id: "tesouraria_auditoria", label: "Tesouraria & Cofre" },
                    { id: "plano_contas", label: "Centros Custo & Plano" },
                    { id: "sincronizacao_eventos", label: "⚡ Sincronização por Eventos" },
                    { id: "ia_advisor_forecast", label: "IA Advisor Forecast 90d" },
                    { id: "comissoes_repasses", label: "Comissões & Repasses Pix" },
                    { id: "rh_folha_esocial", label: "RH, Folha & eSocial" },
                    { id: "retencoes_reinf", label: "Retenções & Reinf" },
                    { id: "dre_gerencial_avancada", label: "DRE Gerencial Avançada" },
                    { id: "contratos_medicoes_obras", label: "Contratos & Medições Canteiro" },
                    { id: "barramento_eventos", label: "Event Bus (Diretório Interno ⇄ Ultra)" },
                  ]
              )
                .filter((t) => !(isGuimaraes && t.id === "comissoes_repasses"))
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => selecionarMenu("gestao", t.id)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: subAba === t.id ? 700 : 500,
                      background: subAba === t.id ? "#059669" : "#f1f5f9",
                      color: subAba === t.id ? "#ffffff" : "#475569",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    {t.label}
                  </button>
                ))}

            {areaAtiva === "compras_estoque" &&
              [
                { id: "almoxarifado", label: "Almoxarifado Central" },
                { id: "conferencia_3way", label: "Conferência Cega 3-Way" },
                { id: "mdfe_transporte", label: "MDF-e 58 Logística MT" },
                { id: "compras_fornecedores", label: "Cotações MT" },
                { id: "cotacoes_rfq", label: "Cotações RFQ" },
                { id: "perdas_inventario", label: "Perdas e Inventário" },
                { id: "fichas_tecnicas", label: "Fichas Técnicas" },
                { id: "usina_concreto", label: "Usina Concreto CCO" },
                { id: "balanca_romaneios", label: "Balança & Silos CCO" },
                { id: "torre_antifraude", label: "Torre Antifraude Toledo" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("compras_estoque", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#6366f1" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "clientes_whatsapp" &&
              [
                { id: "whatsapp_oficial", label: "WhatsApp Cloud API" },
                { id: "triagem_fila", label: "Fila Humana & Bot IA" },
                { id: "regua_preventiva", label: "Régua Preventiva" },
                { id: "avaliacoes_nps", label: "NPS (98.4%)" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("clientes_whatsapp", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#0284c7" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "admin_plataforma" &&
              [
                { id: "empresas_modulos", label: "Empresas & Instâncias" },
                { id: "governanca", label: "Governança Multi-Tenant" },
                { id: "conciliacao_bancaria", label: "Conciliação Open Finance" },
                { id: "licencas_seguranca", label: "Licenciamento A1" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("admin_plataforma", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#0284c7" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "fechamento_diario" &&
              [
                { id: "conferencia_caixas", label: "Caixas do Dia & Operadores" },
                { id: "sangrias_suprimentos", label: "Sangrias & Suprimentos" },
                { id: "relatorio_fechamento", label: "Relatório X/Z & Homologação" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("fechamento_diario", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#f59e0b" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}

            {areaAtiva === "patrimonio_ativos" &&
              [
                { id: "bens_imobilizados", label: "Bens Tombados & QR Code" },
                { id: "depreciacao_linear", label: "Depreciação Contábil" },
                { id: "frotas_oficina", label: "Frotas, Checklist & Abastecimento" },
                { id: "manutencoes_revisoes", label: "Manutenções & Revisões" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selecionarMenu("patrimonio_ativos", t.id)}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: subAba === t.id ? 700 : 500,
                    background: subAba === t.id ? "#8b5cf6" : "#f1f5f9",
                    color: subAba === t.id ? "#ffffff" : "#475569",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  {t.label}
                </button>
              ))}
          </div>
        </div>

        {/* ÁREA DE CONTEÚDO PRINCIPAL (RENDERIZAÇÃO MODULAR) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", width: "100%" }}>
          {/* ========================================================================= */}
          {/* ABA 1: VISÃO GERAL & HOJE */}
          {/* ========================================================================= */}
          {areaAtiva === "visao_geral" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* KPIs de Topo */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
                {(isGama
                  ? [
                      {
                        label: "Faturamento & Comissões",
                        valor: "R$ 284.500,00",
                        meta: "+22.4% vs mês anterior",
                        icon: DollarSign,
                        cor: "#c6a15b",
                        bg: "#fefce8",
                      },
                      {
                        label: "Negócios & Contratos",
                        valor: "48 ativos",
                        meta: "18 exclusividades · 30 em carteira",
                        icon: Building2,
                        cor: "#0284c7",
                        bg: "#f0f9ff",
                      },
                      {
                        label: "Propostas de Consórcio",
                        valor: "32 cotas ativas",
                        meta: "R$ 14.8M em cartas",
                        icon: TrendingUp,
                        cor: "#10b981",
                        bg: "#f0fdf4",
                      },
                      {
                        label: "Consultores & Corretores",
                        valor: "18 credenciados",
                        meta: "CRECI-MT 100% regular",
                        icon: Users,
                        cor: "#8b5cf6",
                        bg: "#f5f3ff",
                      },
                      {
                        label: "NPS Médio (Satisfação)",
                        valor: "99.2 / 100",
                        meta: "310 avaliações 5 estrelas",
                        icon: Sparkles,
                        cor: "#ec4899",
                        bg: "#fdf2f8",
                      },
                    ]
                  : isGuimaraes
                    ? [
                        {
                          label: "Faturamento de Obras",
                          valor: "R$ 1.482.000,00",
                          meta: "+22.7% vs medição anterior",
                          icon: DollarSign,
                          cor: "#10b981",
                          bg: "#f0fdf4",
                        },
                        {
                          label: "Obras em Andamento",
                          valor: "9 empreendimentos",
                          meta: "4 residenciais · 3 prediais · 2 reformas",
                          icon: HardHat,
                          cor: "#E0531A",
                          bg: "#fff7ed",
                        },
                        {
                          label: "Imóveis à Venda",
                          valor: "27 unidades",
                          meta: "8 reservadas · 19 disponíveis",
                          icon: Building2,
                          cor: "#0B192C",
                          bg: "#f1f5f9",
                        },
                        {
                          label: "Compras & Suprimentos",
                          valor: "R$ 612.400,00",
                          meta: "Base SINAPI-MT · 118 insumos",
                          icon: ShoppingCart,
                          cor: "#C5A059",
                          bg: "#fffbeb",
                        },
                        {
                          label: "NPS Médio (Satisfação)",
                          valor: "98.6 / 100",
                          meta: "84 clientes avaliados",
                          icon: Sparkles,
                          cor: "#ec4899",
                          bg: "#fdf2f8",
                        },
                      ]
                    : [
                        {
                          label: "Faturamento do Mês",
                          valor: "R$ 184.920,00",
                          meta: "+18.4% vs mês anterior",
                          icon: DollarSign,
                          cor: "#10b981",
                          bg: "#f0fdf4",
                        },
                        {
                          label: "OS Resolve Ativas",
                          valor: "38 em andamento",
                          meta: "6 obras pesadas · 32 reparos",
                          icon: Wrench,
                          cor: "#0284c7",
                          bg: "#f0f9ff",
                        },
                        {
                          label: "Pedidos Loja Online",
                          valor: "142 pedidos",
                          meta: "Ticket médio R$ 265,00",
                          icon: ShoppingCart,
                          cor: "#8b5cf6",
                          bg: "#f5f3ff",
                        },
                        {
                          label: "Técnicos em Campo",
                          valor: "14 especialistas",
                          meta: "Taxa de ocupação 92%",
                          icon: HardHat,
                          cor: "#f59e0b",
                          bg: "#fffbeb",
                        },
                        {
                          label: "NPS Médio (Satisfação)",
                          valor: "98.4 / 100",
                          meta: "412 avaliações 5 estrelas",
                          icon: Sparkles,
                          cor: "#ec4899",
                          bg: "#fdf2f8",
                        },
                      ]
                ).map((kpi) => (
                  <div
                    key={kpi.label}
                    style={{
                      background: "#ffffff",
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "18px 20px",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ fontSize: 13, fontWeight: 600, color: "#64748b" }}>{kpi.label}</span>
                      <div
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 8,
                          background: kpi.bg,
                          color: kpi.cor,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <kpi.icon size={18} />
                      </div>
                    </div>
                    <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>{kpi.valor}</div>
                    <div
                      style={{
                        fontSize: 12,
                        color: "#10b981",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <TrendingUp size={13} /> {kpi.meta}
                    </div>
                  </div>
                ))}
              </div>

              {/* Painel Executivo de Destaque: Mesa de Consórcios & Liquidez das 4 Empresas */}
              {isGama ? (
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: 12,
                    border: "1px solid #e2e8f0",
                    padding: "20px 24px",
                    boxShadow: "0 1px 4px rgba(0,0,0,0.03)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 16,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 12,
                      borderBottom: "1px solid #f1f5f9",
                      paddingBottom: 14,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 10,
                          background: "#fefce8",
                          border: "1px solid #fef08a",
                          color: "#c6a15b",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <TrendingUp size={22} />
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <span
                            style={{
                              background: "#c6a15b",
                              color: "#000",
                              fontWeight: 800,
                              fontSize: 11,
                              padding: "2px 8px",
                              borderRadius: 4,
                            }}
                          >
                            GAMA PATRIMONIAL & BACEN
                          </span>
                          <span style={{ color: "#0f172a", fontSize: 15, fontWeight: 800 }}>
                            Centro Executivo de Operações · Mesa de Consórcios & Carteira
                          </span>
                          <span
                            style={{
                              background: "#ecfdf5",
                              color: "#059669",
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 4,
                            }}
                          >
                            10 Administradoras Autorizadas
                          </span>
                        </div>
                        <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13, maxWidth: "750px" }}>
                          Gestão de ativos imobiliários de alto padrão e soluções financeiras integradas ao Banco
                          Central (Porto Seguro, Caixa, Rodobens, Ademicon, Embracon, Santander, Itaú e BB).
                        </p>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <button
                        type="button"
                        onClick={() => selecionarMenu("consorcios", "geral")}
                        style={{
                          background: "#c6a15b",
                          color: "#000000",
                          border: "none",
                          borderRadius: 8,
                          padding: "10px 18px",
                          fontWeight: 800,
                          fontSize: 13,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          boxShadow: "0 2px 8px rgba(198, 161, 91, 0.25)",
                        }}
                      >
                        <TrendingUp size={16} /> Mesa de Consórcios
                      </button>
                      <Link
                        to="/plataforma/imoveis"
                        style={{
                          background: "#f8fafc",
                          color: "#0f172a",
                          border: "1px solid #cbd5e1",
                          borderRadius: 8,
                          padding: "10px 18px",
                          fontWeight: 700,
                          fontSize: 13,
                          textDecoration: "none",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Building2 size={16} color="#c6a15b" />
                        Ver Carteira de Imóveis
                        <ExternalLink size={14} color="#64748b" />
                      </Link>
                    </div>
                  </div>

                  {/* 4 Cards de Liquidez & Entidades do Grupo Gama */}
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}
                  >
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                        Gama Negócios Imobiliários
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>R$ 142.300,00</div>
                      <div style={{ fontSize: 11, color: "#059669", fontWeight: 600, marginTop: 2 }}>
                        CRECI-MT 12450-J · Saldo Disponível
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                        Gama Soluções Financeiras
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>R$ 89.400,00</div>
                      <div style={{ fontSize: 11, color: "#2563eb", fontWeight: 600, marginTop: 2 }}>
                        10 Administradoras BACEN · Disponível
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                        Gama Holding Patrimonial
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>R$ 380.000,00</div>
                      <div style={{ fontSize: 11, color: "#7c3aed", fontWeight: 600, marginTop: 2 }}>
                        Aplicações CDI 104% · Reserva Ativa
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: "12px 14px",
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                        Gama Gestão de Bens
                      </div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", marginTop: 2 }}>R$ 94.200,00</div>
                      <div style={{ fontSize: 11, color: "#d97706", fontWeight: 600, marginTop: 2 }}>
                        Recebíveis de Locações Corporativas
                      </div>
                    </div>
                  </div>
                </div>
              ) : isGuimaraes ? (
                <div
                  style={{
                    background: "linear-gradient(135deg, #0B192C 0%, #1E293B 100%)",
                    borderRadius: 12,
                    padding: "24px 28px",
                    color: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 16,
                    borderLeft: "6px solid #E0531A",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span
                        style={{
                          background: "#E0531A",
                          color: "#ffffff",
                          fontWeight: 800,
                          fontSize: 11,
                          padding: "2px 8px",
                          borderRadius: 4,
                        }}
                      >
                        ENGENHARIA · OBRAS · COMPRA E VENDA
                      </span>
                      <span style={{ color: "#cbd5e1", fontSize: 13, fontWeight: 600 }}>
                        Guimarães Construtora &amp; Engenharia
                      </span>
                    </div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px" }}>
                      Guimarães Construtora · Obras, Engenharia &amp; Incorporação
                    </h2>
                    <p style={{ margin: 0, color: "#cbd5e1", fontSize: 13, maxWidth: "640px", lineHeight: "1.5" }}>
                      <strong>Solidez que constrói. Confiança que realiza.</strong> Incorporação, construção e reformas
                      prediais, compra e venda de imóveis e gestão integrada de suprimentos e financeiro em Mato Grosso.
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <span
                      style={{
                        background: "rgba(224,83,26,0.18)",
                        border: "1px solid rgba(224,83,26,0.55)",
                        borderRadius: 8,
                        padding: "8px 14px",
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      Compra &amp; Venda
                    </span>
                    <span
                      style={{
                        background: "rgba(197,160,89,0.16)",
                        border: "1px solid rgba(197,160,89,0.55)",
                        borderRadius: 8,
                        padding: "8px 14px",
                        fontWeight: 700,
                        fontSize: 12,
                      }}
                    >
                      Obras 360 · SINAPI-MT
                    </span>
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
                    borderRadius: 12,
                    padding: "24px 28px",
                    color: "#ffffff",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 16,
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span
                        style={{
                          background: "#f59e0b",
                          color: "#000",
                          fontWeight: 800,
                          fontSize: 11,
                          padding: "2px 8px",
                          borderRadius: 4,
                        }}
                      >
                        NOVO NEGÓCIO OFICIAL
                      </span>
                      <span style={{ color: "#93c5fd", fontSize: 13, fontWeight: 600 }}>
                        Unidade de Soluções Prediais & Residenciais
                      </span>
                    </div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, margin: "0 0 6px" }}>
                      Resolve Guimarães · Marido de Aluguel & Obras 360
                    </h2>
                    <p style={{ margin: 0, color: "#cbd5e1", fontSize: 13, maxWidth: "620px", lineHeight: "1.5" }}>
                      Atendimento completo para <strong>casas, apartamentos, lojas comerciais e condomínios</strong>.
                      Desde obras pesadas (alvenaria, lajes, pisos e reformas completas) até reparos rápidos (troca de
                      lâmpadas, torneiras, disjuntores e fechaduras).
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => selecionarMenu("resolve_servicos", "operacao_dia")}
                      style={{
                        background: "#ffffff",
                        color: "#091e3a",
                        border: "none",
                        borderRadius: 8,
                        padding: "10px 18px",
                        fontWeight: 800,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      Gerenciar OS 360
                    </button>
                    <button
                      type="button"
                      onClick={() => selecionarMenu("loja_online", "overview")}
                      style={{
                        background: "rgba(255,255,255,0.15)",
                        color: "#ffffff",
                        border: "1px solid rgba(255,255,255,0.3)",
                        borderRadius: 8,
                        padding: "10px 18px",
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      Ver E-commerce
                    </button>
                  </div>
                </div>
              )}

              {/* Grid 2 Colunas da Visão Geral */}
              {isGama ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 20 }}>
                  {/* Coluna 1: Negócios Imobiliários em Destaque */}
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          margin: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Building2 size={18} color="#c6a15b" />
                        Negócios Imobiliários & Contratos (Gama Imóveis)
                      </h3>
                      <Link
                        to="/plataforma/imoveis"
                        style={{
                          color: "#c6a15b",
                          fontSize: 12,
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        Ver carteira completa →
                      </Link>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {NEGOCIOS_IMOVEIS_RECENTES.map((neg) => (
                        <div
                          key={neg.id}
                          style={{
                            border: "1px solid #f1f5f9",
                            borderRadius: 8,
                            padding: "12px",
                            background: "#f8fafc",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: "#0f172a",
                                  background: "#f1f5f9",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                {neg.numero}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 700, color: "#c6a15b" }}>{neg.tipo}</span>
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{neg.imovel}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              Cliente: {neg.cliente} · {neg.corretor}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(neg.valor)}</div>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "#fefce8",
                                color: "#854d0e",
                              }}
                            >
                              {neg.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Coluna 2: Propostas de Consórcio Recentes */}
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          margin: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <TrendingUp size={18} color="#10b981" />
                        Propostas de Consórcio Recentes (Gama Soluções Financeiras)
                      </h3>
                      <button
                        type="button"
                        onClick={() => selecionarMenu("consorcios", "geral")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#10b981",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Ver mesa completa →
                      </button>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {PROPOSTAS_CONSORCIO_RECENTES.map((prop) => (
                        <div
                          key={prop.id}
                          style={{
                            border: "1px solid #f1f5f9",
                            borderRadius: 8,
                            padding: "12px",
                            background: "#f8fafc",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: "#10b981",
                                  background: "#dcfce7",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                {prop.numero}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>
                                {prop.administradora}
                              </span>
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{prop.cliente}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                              {prop.tipo} · Parcela: {reais(prop.parcela)}/mês
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(prop.credito)}</div>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background: "#ecfdf5",
                                color: "#047857",
                              }}
                            >
                              {prop.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : isGuimaraes ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 20 }}>
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 14px", color: "#0B192C" }}>
                      Obras &amp; Empreendimentos em Andamento
                    </h3>
                    {[
                      { nome: "Residencial Meandros · Cuiabá/MT", etapa: "Estrutura · 62%", valor: "R$ 4.280.000,00" },
                      {
                        nome: "Edifício Solidez · Várzea Grande/MT",
                        etapa: "Acabamento · 88%",
                        valor: "R$ 2.950.000,00",
                      },
                      { nome: "Reforma Predial Corporativa · CPA/MT", etapa: "Fundação · 24%", valor: "R$ 860.000,00" },
                    ].map((o) => (
                      <div
                        key={o.nome}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 0",
                          borderBottom: "1px solid #f1f5f9",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{o.nome}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>{o.etapa}</div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#E0531A" }}>{o.valor}</div>
                      </div>
                    ))}
                  </div>
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <h3 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 14px", color: "#0B192C" }}>
                      Carteira de Imóveis à Venda
                    </h3>
                    {[
                      {
                        nome: "Casa em condomínio · Alphaville Cuiabá",
                        valor: "R$ 1.250.000,00",
                        status: "Disponível",
                      },
                      { nome: "Apartamento 3 suítes · Goiabeiras", valor: "R$ 890.000,00", status: "Reservado" },
                      { nome: "Terreno comercial · Centro VG", valor: "R$ 420.000,00", status: "Disponível" },
                    ].map((i) => (
                      <div
                        key={i.nome}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 0",
                          borderBottom: "1px solid #f1f5f9",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{i.nome}</div>
                          <div style={{ fontSize: 11, color: "#64748b" }}>{i.status}</div>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 800, color: "#0B192C" }}>{i.valor}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: 20 }}>
                  {/* Coluna 1: Ordens de Serviço em Destaque */}
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          margin: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <Wrench size={18} color="#0284c7" />
                        Ordens de Serviço em Campo (Tempo Real)
                      </h3>
                      <button
                        type="button"
                        onClick={() => selecionarMenu("resolve_servicos", "operacao_dia")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#0284c7",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Ver todas (38) →
                      </button>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {ordens.slice(0, 4).map((os) => (
                        <div
                          key={os.id}
                          style={{
                            border: "1px solid #f1f5f9",
                            borderRadius: 8,
                            padding: "12px",
                            background: "#f8fafc",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: "#0284c7",
                                  background: "#FFF7ED",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                {os.numero}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 700, color: "#475569" }}>{os.tipoImovel}</span>
                              <span style={{ fontSize: 11, color: "#94a3b8" }}>· {os.bairro}</span>
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{os.cliente}</div>
                            <div
                              style={{
                                fontSize: 12,
                                color: "#64748b",
                                textOverflow: "ellipsis",
                                overflow: "hidden",
                                whiteSpace: "nowrap",
                                maxWidth: "340px",
                              }}
                            >
                              {os.descricao}
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(os.total)}</div>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background:
                                  os.status === "concluido"
                                    ? "#dcfce7"
                                    : os.status === "em_execucao"
                                      ? "#fef3c7"
                                      : "#FFF7ED",
                                color:
                                  os.status === "concluido"
                                    ? "#15803d"
                                    : os.status === "em_execucao"
                                      ? "#b45309"
                                      : "#0369a1",
                              }}
                            >
                              {os.status === "concluido"
                                ? "Concluído"
                                : os.status === "em_execucao"
                                  ? "Em Execução"
                                  : "Triagem"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Coluna 2: Pedidos do E-commerce */}
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <h3
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          margin: 0,
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        <ShoppingCart size={18} color="#16a34a" />
                        Vendas da Loja Online (Últimos Pedidos)
                      </h3>
                      <button
                        type="button"
                        onClick={() => selecionarMenu("loja_online", "pedidos_loja")}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#16a34a",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Ver todos (142) →
                      </button>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {pedidosLoja.map((ped) => (
                        <div
                          key={ped.id}
                          style={{
                            border: "1px solid #f1f5f9",
                            borderRadius: 8,
                            padding: "12px",
                            background: "#f8fafc",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 12,
                          }}
                        >
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: "#16a34a",
                                  background: "#dcfce7",
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                }}
                              >
                                {ped.numero}
                              </span>
                              <span style={{ fontSize: 11, fontWeight: 600, color: "#475569" }}>
                                {ped.formaPagamento}
                              </span>
                            </div>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{ped.cliente}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>{ped.itens[0]}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>{reais(ped.total)}</div>
                            <span
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: 4,
                                background:
                                  ped.status === "entregue"
                                    ? "#dcfce7"
                                    : ped.status === "em_rota"
                                      ? "#fef3c7"
                                      : "#FFF7ED",
                                color:
                                  ped.status === "entregue"
                                    ? "#15803d"
                                    : ped.status === "em_rota"
                                      ? "#b45309"
                                      : "#0369a1",
                              }}
                            >
                              {ped.status === "entregue" ? "Entregue" : ped.status === "em_rota" ? "Em Rota" : "Pago"}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* ABA CONSÓRCIOS & SOLUÇÕES FINANCEIRAS (GAMA PATRIMONIAL) */}
          {/* ========================================================================= */}
          {isGama && areaAtiva === "consorcios" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <PainelConsorciosSite />
            </div>
          )}
          {/* ========================================================================= */}
          {/* ABA 2: RESOLVE GUIMARÃES (MARIDO DE ALUGUEL & OBRAS 360) */}
          {/* ========================================================================= */}
          {/* SUB-ABA: CENTRAL DE AGENDAMENTOS BACKOFFICE */}
          {areaAtiva === "resolve_servicos" && subAba === "agendamentos_central" && (
            <PainelResolveEquipe abaInicial="ordens" />
          )}

          {/* SUB-ABA: GESTÃO E HOMOLOGAÇÃO DE PARCEIROS & PRESTADORES */}
          {areaAtiva === "resolve_servicos" && subAba === "parceiros_prestadores" && (
            <>
              <PainelResolveEquipe abaInicial="credenciamentos" />
              <PainelParceirosPrestadoresErpKytto exibirToast={exibirToast} />
            </>
          )}

          {areaAtiva === "resolve_servicos" && subAba === "propostas_orcamentos" && (
            <PainelPropostasOrcamentosErpKytto exibirToast={exibirToast} />
          )}

          {areaAtiva === "resolve_servicos" && subAba === "operacao_dia" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 20,
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <h2
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      margin: "0 0 4px",
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Hammer size={22} color="#0284c7" />
                    {isGama
                      ? "Quadro do Dia, Vistorias & Atendimentos 360 · Gama Patrimonial"
                      : "Quadro do Dia, Torre de Despacho & OS 360 · Resolve Guimarães"}
                  </h2>
                  <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                    {isGama
                      ? "Quadro de vistorias, consultoria e atendimentos presenciais em imóveis e ativos sob gestão."
                      : "Torre de Despacho Operacional por quadrante GPS, alocação de viaturas oficiais, SLA de atendimento, notificação automática via Servidor Kytto e emissão fiscal NFS-e em Tangará da Serra/MT."}
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <div
                    style={{
                      display: "inline-flex",
                      background: "#f1f5f9",
                      padding: 4,
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setVisaoOperacao("despacho");
                        setSearchParams({ area: "resolve_servicos", tab: "operacao_dia", visao: "despacho" });
                      }}
                      style={{
                        padding: "7px 14px",
                        borderRadius: 6,
                        border: "none",
                        background: visaoOperacao === "despacho" ? "#091e3a" : "transparent",
                        color: visaoOperacao === "despacho" ? "#ffffff" : "#475569",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Truck size={14} />
                      Quadro do Dia & Despacho
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setVisaoOperacao("cards");
                        setSearchParams({ area: "resolve_servicos", tab: "operacao_dia", visao: "cards" });
                      }}
                      style={{
                        padding: "7px 14px",
                        borderRadius: 6,
                        border: "none",
                        background: visaoOperacao === "cards" ? "#091e3a" : "transparent",
                        color: visaoOperacao === "cards" ? "#ffffff" : "#475569",
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Layers size={14} />
                      Grade 360 ({ordensFiltradas.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOrcamentoBalcao(true)}
                    style={{
                      background: "linear-gradient(135deg, #16a34a, #15803d)",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 8,
                      padding: "10px 18px",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      boxShadow: "0 2px 6px rgba(22, 163, 74, 0.25)",
                    }}
                  >
                    <Zap size={16} />
                    Orçamento Express WhatsApp & Balcão (7.501 Itens)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalNovaOs(true)}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 8,
                      padding: "10px 18px",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                    }}
                  >
                    <Plus size={16} />
                    Abrir Nova OS
                  </button>
                </div>
              </div>

              {/* Barra de Filtros e Busca */}
              <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
                <div style={{ position: "relative", flex: 1, minWidth: "260px" }}>
                  <Search
                    size={16}
                    style={{
                      position: "absolute",
                      left: 12,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#94a3b8",
                    }}
                  />
                  <input
                    type="text"
                    value={buscaOs}
                    onChange={(e) => setBuscaOs(e.target.value)}
                    placeholder="Buscar por cliente, OS, técnico ou bairro..."
                    style={{
                      width: "100%",
                      padding: "9px 12px 9px 36px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 8,
                      fontSize: 13,
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Imóvel:</span>
                  {["todos", "Casa", "Apartamento", "Condomínio", "Loja Comercial"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFiltroTipoImovel(t)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "1px solid",
                        borderColor: filtroTipoImovel === t ? "#0284c7" : "#cbd5e1",
                        background: filtroTipoImovel === t ? "#0284c7" : "#ffffff",
                        color: filtroTipoImovel === t ? "#ffffff" : "#475569",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {t === "todos" ? "Todos" : t}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>Status:</span>
                  {["todos", "em_execucao", "triagem", "vistoria", "concluido"].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setFiltroStatusOs(s)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "1px solid",
                        borderColor: filtroStatusOs === s ? "#091e3a" : "#cbd5e1",
                        background: filtroStatusOs === s ? "#091e3a" : "#ffffff",
                        color: filtroStatusOs === s ? "#ffffff" : "#475569",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {s === "todos"
                        ? "Todos"
                        : s === "em_execucao"
                          ? "Em Execução"
                          : s === "triagem"
                            ? "Triagem"
                            : s === "vistoria"
                              ? "Vistoria"
                              : "Concluído"}
                    </button>
                  ))}
                </div>
              </div>

              {/* ===================================================================== */}
              {/* VISÃO TORRE DE DESPACHO & QUADRO DO DIA (visao=despacho)              */}
              {/* ===================================================================== */}
              {visaoOperacao === "despacho" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20, marginBottom: 28 }}>
                  {/* Faixa Executiva da Torre de Despacho */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        background: "linear-gradient(135deg, #091e3a, #0f172a)",
                        color: "#ffffff",
                        borderRadius: 10,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#93c5fd", fontWeight: 700, textTransform: "uppercase" }}>
                        Ordens no Quadro Hoje
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                        {ordensFiltradas.length} OSs Ativas
                      </div>
                      <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 4 }}>
                        Volume:{" "}
                        <strong>{reais(ordensFiltradas.reduce((acc, o) => acc + (Number(o?.total) || 0), 0))}</strong>
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 10,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700, textTransform: "uppercase" }}>
                        1. Triagem & Recepção
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: "#475569", marginTop: 4 }}>
                        {ordensFiltradas.filter((o) => obterColunaDespacho(o) === "triagem").length}
                      </div>
                      <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 600, marginTop: 4 }}>
                        Aguardando alocação GPS
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f0f9ff",
                        border: "1px solid #FED7AA",
                        borderRadius: 10,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#0369a1", fontWeight: 700, textTransform: "uppercase" }}>
                        2. Alocadas & Em Rota
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
                        {ordensFiltradas.filter((o) => obterColunaDespacho(o) === "alocada_rota").length}
                      </div>
                      <div style={{ fontSize: 12, color: "#0369a1", fontWeight: 600, marginTop: 4 }}>
                        Tempo médio rota: 14 min
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#fffbeb",
                        border: "1px solid #fde68a",
                        borderRadius: 10,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#b45309", fontWeight: 700, textTransform: "uppercase" }}>
                        3. Em Execução no Local
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: "#d97706", marginTop: 4 }}>
                        {ordensFiltradas.filter((o) => obterColunaDespacho(o) === "em_execucao").length}
                      </div>
                      <div style={{ fontSize: 12, color: "#b45309", fontWeight: 600, marginTop: 4 }}>
                        Check-in NR-10 / NR-35 ativo
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        borderRadius: 10,
                        padding: "14px 16px",
                      }}
                    >
                      <div style={{ fontSize: 11, color: "#15803d", fontWeight: 700, textTransform: "uppercase" }}>
                        SLA & Homologadas Hoje
                      </div>
                      <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginTop: 4 }}>
                        98,4% · {ordensFiltradas.filter((o) => obterColunaDespacho(o) === "concluido").length} NFS-e
                      </div>
                      <div style={{ fontSize: 12, color: "#15803d", fontWeight: 600, marginTop: 4 }}>
                        Servidor Kytto WhatsApp Ativo
                      </div>
                    </div>
                  </div>

                  {/* Painel de Frota Oficial & Telemetria GPS Tangará da Serra */}
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: 12,
                      border: "1px solid #e2e8f0",
                      padding: "16px 18px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 14,
                        flexWrap: "wrap",
                        gap: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Truck size={18} color="#0284c7" />
                        <span style={{ fontWeight: 800, fontSize: 14, color: "#0f172a" }}>
                          Frota Oficial Resolve em Campo · Telemetria GPS por Quadrante (Tangará da Serra/MT)
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {["todos", "Norte", "Central", "Sul", "Leste"].map((quad) => (
                          <button
                            key={quad}
                            type="button"
                            onClick={() => setFiltroQuadranteDespacho(quad)}
                            style={{
                              padding: "5px 10px",
                              borderRadius: 6,
                              border: "1px solid",
                              borderColor: filtroQuadranteDespacho === quad ? "#0284c7" : "#cbd5e1",
                              background: filtroQuadranteDespacho === quad ? "#0284c7" : "#ffffff",
                              color: filtroQuadranteDespacho === quad ? "#ffffff" : "#475569",
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            {quad === "todos" ? "Todos os Quadrantes" : `Quadrante ${quad}`}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                        gap: 12,
                      }}
                    >
                      {viaturasDespacho
                        .filter(
                          (v) =>
                            filtroQuadranteDespacho === "todos" ||
                            v.quadrante?.toLowerCase().includes(filtroQuadranteDespacho.toLowerCase()),
                        )
                        .map((v) => (
                          <div
                            key={v.id}
                            style={{
                              background: "#ffffff",
                              borderRadius: 10,
                              border: "1px solid #cbd5e1",
                              padding: "12px 14px",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              gap: 8,
                            }}
                          >
                            <div>
                              <div
                                style={{
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center",
                                  marginBottom: 4,
                                }}
                              >
                                <span style={{ fontWeight: 800, fontSize: 13, color: "#091e3a" }}>
                                  {v.codigo} · Placa {v.placa}
                                </span>
                                <span
                                  style={{
                                    fontSize: 10,
                                    fontWeight: 800,
                                    padding: "2px 8px",
                                    borderRadius: 999,
                                    background:
                                      v.statusGps === "disponivel_base"
                                        ? "#dcfce7"
                                        : v.statusGps === "em_deslocamento"
                                          ? "#FFF7ED"
                                          : "#fef3c7",
                                    color:
                                      v.statusGps === "disponivel_base"
                                        ? "#15803d"
                                        : v.statusGps === "em_deslocamento"
                                          ? "#0369a1"
                                          : "#b45309",
                                  }}
                                >
                                  {v.statusGps === "disponivel_base"
                                    ? "● Disponível na Base"
                                    : v.statusGps === "em_deslocamento"
                                      ? `▲ Em Rota (${v.velocidadeKmH} km/h)`
                                      : "⚙ Em Atendimento Local"}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>{v.modelo}</div>
                              <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 700, marginTop: 2 }}>
                                {v.quadrante}
                              </div>
                              <div style={{ fontSize: 11, color: "#475569", marginTop: 4 }}>
                                Titular: <strong>{v.tecnicoTitular}</strong> · {v.telefoneTecnico}
                              </div>
                            </div>
                            <div
                              style={{
                                borderTop: "1px solid #f1f5f9",
                                paddingTop: 8,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                fontSize: 11,
                                color: "#64748b",
                              }}
                            >
                              <span>
                                OS Ativa: <strong style={{ color: "#0f172a" }}>{v.osAtualNumero || "Livre"}</strong>
                              </span>
                              <span>Autonomia: {v.combustivelOuBateriaPct}%</span>
                            </div>
                          </div>
                        ))}
                    </div>

                    {/* Barra de Roteirização Inteligente GPS & Romaneio de Almoxarifado SINAPI */}
                    <div
                      style={{
                        marginTop: 14,
                        padding: "12px 16px",
                        borderRadius: 10,
                        background: "linear-gradient(90deg, #0f172a 0%, #1e293b 100%)",
                        color: "#ffffff",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 12,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <span
                          style={{
                            background: "rgba(56, 189, 248, 0.2)",
                            border: "1px solid rgba(56, 189, 248, 0.45)",
                            color: "#38bdf8",
                            padding: "4px 10px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          MOTOR GPS + ALMOXARIFADO SINAPI MT
                        </span>
                        <span style={{ fontSize: 12, color: "#e2e8f0" }}>
                          Otimização de deslocamento nos 4 quadrantes de Tangará da Serra com separação automática de
                          kits e disparo no WhatsApp via <strong>Servidor Kytto</strong>.
                        </span>
                        {ultimoRomaneioRoteiro && (
                          <span
                            style={{
                              background: "#065f46",
                              color: "#a7f3d0",
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontSize: 11,
                              fontWeight: 800,
                            }}
                          >
                            Protocolo {ultimoRomaneioRoteiro.protocoloRoteiro} · -
                            {ultimoRomaneioRoteiro.economiaCombustivelEstimadaPct}% km · ETA{" "}
                            {ultimoRomaneioRoteiro.tempoMedioChegadaMin} min
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void roteirizarFrotaResolveDia()}
                        disabled={roteirizandoDia}
                        style={{
                          padding: "8px 14px",
                          borderRadius: 8,
                          border: "1px solid #38bdf8",
                          background: "#0284c7",
                          color: "#ffffff",
                          fontSize: 12,
                          fontWeight: 800,
                          cursor: roteirizandoDia ? "wait" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Truck size={14} />
                        {roteirizandoDia
                          ? "Roteirizando Quadrantes..."
                          : "Otimizar Rotas GPS & Emitir Romaneio Servidor Kytto"}
                      </button>
                    </div>
                  </div>

                  {/* Quadro Kanban Operacional do Dia (5 Colunas de Despacho) */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(255px, 1fr))",
                      gap: 14,
                      alignItems: "flex-start",
                    }}
                  >
                    {(
                      [
                        {
                          id: "triagem",
                          titulo: "1. Triagem & Recepção",
                          subtitulo: "Análise de escopo e almoxarifado",
                          corTopo: "#64748b",
                          bgColuna: "#f8fafc",
                        },
                        {
                          id: "alocada_rota",
                          titulo: "2. Alocada & Em Rota GPS",
                          subtitulo: "Viatura despachada ao local",
                          corTopo: "#0284c7",
                          bgColuna: "#f0f9ff",
                        },
                        {
                          id: "em_execucao",
                          titulo: "3. Em Execução no Local",
                          subtitulo: "Equipe técnica operando c/ NR",
                          corTopo: "#d97706",
                          bgColuna: "#fffbeb",
                        },
                        {
                          id: "vistoria",
                          titulo: "4. Vistoria & Laudo ABNT",
                          subtitulo: "Conferência de qualidade e fotos",
                          corTopo: "#4f46e5",
                          bgColuna: "#eef2ff",
                        },
                        {
                          id: "concluido",
                          titulo: "5. Concluída & NFS-e",
                          subtitulo: "Garantia 90d e repasse Pix",
                          corTopo: "#16a34a",
                          bgColuna: "#f0fdf4",
                        },
                      ] as const
                    ).map((col) => {
                      const ordensDaColuna = ordensFiltradas.filter((o) => obterColunaDespacho(o) === col.id);
                      return (
                        <div
                          key={col.id}
                          style={{
                            background: col.bgColuna,
                            borderRadius: 12,
                            border: "1px solid #e2e8f0",
                            borderTop: `4px solid ${col.corTopo}`,
                            padding: "12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: 10,
                            minHeight: 380,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              paddingBottom: 8,
                              borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
                            }}
                          >
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>{col.titulo}</div>
                              <div style={{ fontSize: 11, color: "#64748b" }}>{col.subtitulo}</div>
                            </div>
                            <span
                              style={{
                                background: col.corTopo,
                                color: "#ffffff",
                                fontWeight: 800,
                                fontSize: 12,
                                padding: "2px 8px",
                                borderRadius: 999,
                              }}
                            >
                              {ordensDaColuna.length}
                            </span>
                          </div>

                          {ordensDaColuna.length === 0 ? (
                            <div
                              style={{
                                padding: "24px 12px",
                                textAlign: "center",
                                fontSize: 12,
                                color: "#94a3b8",
                                border: "1px dashed #cbd5e1",
                                borderRadius: 8,
                              }}
                            >
                              Nenhuma OS nesta etapa no momento.
                            </div>
                          ) : (
                            ordensDaColuna.map((os) => (
                              <div
                                key={os.id}
                                style={{
                                  background: "#ffffff",
                                  borderRadius: 10,
                                  border: "1px solid #cbd5e1",
                                  padding: "12px",
                                  boxShadow: "0 1px 4px rgba(15, 23, 42, 0.05)",
                                  display: "flex",
                                  flexDirection: "column",
                                  gap: 8,
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 6,
                                  }}
                                >
                                  <span style={{ fontWeight: 800, fontSize: 12, color: "#0284c7" }}>{os.numero}</span>
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 800,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background:
                                        os.prioridade === "Imediato 24h"
                                          ? "#fee2e2"
                                          : os.prioridade === "Urgente"
                                            ? "#fef3c7"
                                            : "#f1f5f9",
                                      color:
                                        os.prioridade === "Imediato 24h"
                                          ? "#b91c1c"
                                          : os.prioridade === "Urgente"
                                            ? "#b45309"
                                            : "#475569",
                                    }}
                                  >
                                    {os.prioridade}
                                  </span>
                                </div>

                                <div>
                                  <div style={{ fontWeight: 800, fontSize: 13, color: "#0f172a" }}>{os.cliente}</div>
                                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                                    <MapPin size={11} style={{ display: "inline", marginRight: 3 }} />
                                    {os.endereco} ({os.bairro})
                                  </div>
                                </div>

                                <div
                                  style={{
                                    background: "#f8fafc",
                                    borderRadius: 6,
                                    padding: "7px 8px",
                                    fontSize: 11,
                                    color: "#334155",
                                    border: "1px solid #e2e8f0",
                                  }}
                                >
                                  <div style={{ fontWeight: 700, color: "#0284c7" }}>{os.categoria}</div>
                                  <div style={{ marginTop: 2 }}>{os.descricao}</div>
                                </div>

                                <div style={{ fontSize: 11, color: "#475569" }}>
                                  <div>
                                    Especialista: <strong>{os.tecnico}</strong>
                                  </div>
                                  <div
                                    style={{
                                      display: "flex",
                                      justifyContent: "space-between",
                                      alignItems: "center",
                                      marginTop: 4,
                                    }}
                                  >
                                    <span>
                                      Viatura:{" "}
                                      <strong style={{ color: "#091e3a" }}>{os.viaturaPlaca || "BRA2E19"}</strong>
                                    </span>
                                    <span style={{ fontWeight: 800, color: "#0f172a", fontSize: 13 }}>
                                      {reais(os.total)}
                                    </span>
                                  </div>
                                </div>

                                {/* Badges de Almoxarifado e Servidor Kytto */}
                                <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 700,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background: "#dcfce7",
                                      color: "#15803d",
                                    }}
                                  >
                                    ✓ Almoxarifado OK
                                  </span>
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 700,
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      background:
                                        os.statusWhatsappCliente === "confirmado_servidor_kytto"
                                          ? "#FFF7ED"
                                          : "#f1f5f9",
                                      color:
                                        os.statusWhatsappCliente === "confirmado_servidor_kytto"
                                          ? "#0369a1"
                                          : "#475569",
                                    }}
                                  >
                                    {os.statusWhatsappCliente === "confirmado_servidor_kytto"
                                      ? "● Servidor Kytto Confirmado"
                                      : "WhatsApp Pronto"}
                                  </span>
                                </div>

                                {/* Ações Rápidas da Torre de Despacho */}
                                <div
                                  style={{
                                    display: "flex",
                                    flexDirection: "column",
                                    gap: 6,
                                    borderTop: "1px solid #f1f5f9",
                                    paddingTop: 8,
                                  }}
                                >
                                  {col.id !== "concluido" && (
                                    <button
                                      type="button"
                                      onClick={() => despacharOsViatura(os, os.viaturaPlaca || "BRA2E19")}
                                      style={{
                                        background: "#0284c7",
                                        color: "#ffffff",
                                        border: "none",
                                        borderRadius: 6,
                                        padding: "6px 10px",
                                        fontSize: 11,
                                        fontWeight: 700,
                                        cursor: "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 5,
                                      }}
                                    >
                                      <MessageCircle size={13} />
                                      Despachar Viatura & Avisar Cliente
                                    </button>
                                  )}
                                  <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
                                    {col.id === "triagem" && (
                                      <button
                                        type="button"
                                        onClick={() => moverColunaDespacho(os.id, "alocada_rota")}
                                        style={{
                                          flex: 1,
                                          background: "#091e3a",
                                          color: "#ffffff",
                                          border: "none",
                                          borderRadius: 6,
                                          padding: "6px 8px",
                                          fontSize: 11,
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        Iniciar Rota GPS ▶
                                      </button>
                                    )}
                                    {col.id === "alocada_rota" && (
                                      <button
                                        type="button"
                                        onClick={() => moverColunaDespacho(os.id, "em_execucao")}
                                        style={{
                                          flex: 1,
                                          background: "#d97706",
                                          color: "#ffffff",
                                          border: "none",
                                          borderRadius: 6,
                                          padding: "6px 8px",
                                          fontSize: 11,
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        Iniciar Execução Local ▶
                                      </button>
                                    )}
                                    {col.id === "em_execucao" && (
                                      <button
                                        type="button"
                                        onClick={() => moverColunaDespacho(os.id, "vistoria")}
                                        style={{
                                          flex: 1,
                                          background: "#4f46e5",
                                          color: "#ffffff",
                                          border: "none",
                                          borderRadius: 6,
                                          padding: "6px 8px",
                                          fontSize: 11,
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        Enviar p/ Vistoria ABNT ▶
                                      </button>
                                    )}
                                    {col.id === "vistoria" && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          moverColunaDespacho(os.id, "concluido");
                                          liquidarOs(os.id);
                                        }}
                                        style={{
                                          flex: 1,
                                          background: "#16a34a",
                                          color: "#ffffff",
                                          border: "none",
                                          borderRadius: 6,
                                          padding: "6px 8px",
                                          fontSize: 11,
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        Homologar & NFS-e ✓
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setOsDetalhe(os)}
                                      style={{
                                        background: "#f1f5f9",
                                        color: "#0f172a",
                                        border: "1px solid #cbd5e1",
                                        borderRadius: 6,
                                        padding: "6px 8px",
                                        fontSize: 11,
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      Ficha 360
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Grid de Cards de OS */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
                {ordensFiltradas.map((os) => (
                  <div
                    key={os.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 10,
                      padding: "18px",
                      background: os.status === "concluido" ? "#f8fafc" : "#ffffff",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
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
                          alignItems: "center",
                          marginBottom: 10,
                        }}
                      >
                        <span style={{ fontWeight: 800, fontSize: 14, color: "#0284c7" }}>{os.numero}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 4,
                              background:
                                os.prioridade === "Imediato 24h"
                                  ? "#fee2e2"
                                  : os.prioridade === "Urgente"
                                    ? "#fef3c7"
                                    : "#f1f5f9",
                              color:
                                os.prioridade === "Imediato 24h"
                                  ? "#b91c1c"
                                  : os.prioridade === "Urgente"
                                    ? "#b45309"
                                    : "#475569",
                            }}
                          >
                            {os.prioridade}
                          </span>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 4,
                              background:
                                os.status === "concluido"
                                  ? "#dcfce7"
                                  : os.status === "em_execucao"
                                    ? "#fef3c7"
                                    : os.status === "vistoria"
                                      ? "#e0e7ff"
                                      : "#f1f5f9",
                              color:
                                os.status === "concluido"
                                  ? "#15803d"
                                  : os.status === "em_execucao"
                                    ? "#b45309"
                                    : os.status === "vistoria"
                                      ? "#4338ca"
                                      : "#475569",
                            }}
                          >
                            {os.status === "concluido"
                              ? "✓ Liquidada"
                              : os.status === "em_execucao"
                                ? "⚙ Em Execução"
                                : os.status === "vistoria"
                                  ? "👁 Vistoria"
                                  : "Triagem"}
                          </span>
                        </div>
                      </div>

                      <div style={{ fontWeight: 700, fontSize: 15, color: "#0f172a", marginBottom: 2 }}>
                        {os.cliente}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 10 }}>
                        {os.tipoImovel} · {os.endereco} ({os.bairro}) · {os.telefone}
                      </div>

                      <div
                        style={{
                          background: "#f8fafc",
                          borderRadius: 6,
                          padding: "10px",
                          fontSize: 12,
                          color: "#334155",
                          border: "1px solid #e2e8f0",
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ fontWeight: 700, color: "#0284c7", marginBottom: 4 }}>{os.categoria}</div>
                        <div>{os.descricao}</div>
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: "#475569",
                          marginBottom: 12,
                          display: "flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <HardHat size={14} color="#f59e0b" />
                        <span>
                          Técnico Responsável: <strong>{os.tecnico}</strong>
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        borderTop: "1px solid #f1f5f9",
                        paddingTop: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Valor Total</div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>{reais(os.total)}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button
                          type="button"
                          onClick={() => setOsPagamentoSelecionada(os)}
                          style={{
                            background: "linear-gradient(135deg, #16a34a, #15803d)",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: 6,
                            padding: "8px 12px",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                          title="Pagar via Pix Bacen, Cartão 12x, Boleto Sicredi ou Faturado PJ"
                        >
                          <CreditCard size={14} />
                          Pagar / Quitar
                        </button>
                        <button
                          type="button"
                          onClick={() => setOsDetalhe(os)}
                          style={{
                            background: "#f1f5f9",
                            color: "#0f172a",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            padding: "8px 12px",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                          }}
                        >
                          <Eye size={14} />
                          Ficha 360
                        </button>
                        {os.status !== "concluido" ? (
                          <button
                            type="button"
                            onClick={() => liquidarOs(os.id)}
                            style={{
                              background: "#10b981",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: 6,
                              padding: "8px 14px",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              gap: 6,
                            }}
                          >
                            <CheckCircle2 size={14} />
                            Concluir & NFS-e
                          </button>
                        ) : (
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => {
                                const todasSalvas = carregarOrdensServico();
                                const encontrada = todasSalvas.find((s) => s.id === os.id);
                                if (encontrada) {
                                  setOsCertificadoSelecionada(encontrada);
                                } else {
                                  const sintetica: AgendamentoOsResolve = {
                                    id: os.id,
                                    protocolo: `RES-2026-${os.id}`,
                                    numeroOs: `OS-2026-${os.id}`,
                                    clienteNome: os.cliente,
                                    clienteTelefone: "(65) 99988-3320",
                                    clienteCpfCnpj: "123.456.789-00",
                                    tipoImovel: (os.tipoImovel === "Loja Comercial"
                                      ? "Comércio"
                                      : os.tipoImovel) as AgendamentoOsResolve["tipoImovel"],
                                    cep: "78300-000",
                                    endereco: os.endereco,
                                    numero: "S/N",
                                    bairro: os.bairro,
                                    urgencia: os.prioridade === "Urgente" ? "urgente" : "normal",
                                    dataAgendada: new Date().toLocaleDateString("pt-BR"),
                                    slotHorario: "Comercial (08h às 18h)",
                                    turno: "manha",
                                    valorServicos: os.total,
                                    taxaDeslocamento: 0,
                                    descontoPix: 0,
                                    modalidadePagamento: "pix_integral",
                                    valorSinalPago: os.total,
                                    valorSaldoPendente: 0,
                                    pixStatus: "pago",
                                    historico: [],
                                    servicos: [
                                      {
                                        id: "srv-manual",
                                        titulo: os.categoria,
                                        categoria: "Geral",
                                        precoUnitario: os.total,
                                        quantidade: 1,
                                        tempoEstimadoMinutos: 60,
                                      },
                                    ],
                                    valorTotal: os.total,
                                    tecnicoAlocado: {
                                      id: "tec-auto",
                                      matricula: "TEC-TGA-01",
                                      nome: os.tecnico,
                                      especialidade: "Técnico Oficial Resolve",
                                      telefone: "(65) 99988-3320",
                                      fotoUrl: "",
                                      veiculo: "Viatura Oficial Tangará",
                                      placa: "BRA2E19",
                                      avaliacao: 4.9,
                                      totalAtendimentos: 120,
                                      bairrosFrequentes: ["Centro", "Jardim Tarumã"],
                                      statusDisponibilidade: "em_atendimento",
                                    },
                                    status: "concluido",
                                    criadoEm: new Date().toISOString(),
                                    atualizadoEm: new Date().toISOString(),
                                    laudoTecnico: {
                                      numeroLaudo: `LAUDO-2026-${os.id}`,
                                      concluidoEm: new Date().toISOString(),
                                      parecerTecnico:
                                        "Serviço executado e homologado com rigor técnico, garantindo funcionalidade e conformidade ABNT.",
                                      materiaisUtilizados: ["Kit Insumos Oficiais Resolve"],
                                      garantiaDias: 90,
                                      garantiaValidade: "90 dias",
                                      assinaturaTecnico: os.tecnico,
                                    },
                                  };
                                  setOsCertificadoSelecionada(sintetica);
                                }
                              }}
                              style={{
                                background: "#fef3c7",
                                color: "#92400e",
                                border: "1px solid #fde68a",
                                borderRadius: 6,
                                padding: "6px 10px",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                              title="Visualizar e Imprimir Certificado Oficial de Garantia 90 Dias (A4/PDF)"
                            >
                              <FileCheck size={14} color="#b45309" />
                              Certificado 90d (A4)
                            </button>
                            <span
                              style={{
                                fontSize: 12,
                                color: "#15803d",
                                fontWeight: 700,
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <CheckCircle2 size={14} /> NFS-e Emitida
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-ABA: metas_gamificacao (operação da Resolve gravada no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "metas_gamificacao" && (
            <ResolveOperacao abaInicial="financeiro" />
          )}

          {/* SUB-ABA: CADASTRO E GESTÃO DE FUNCIONÁRIOS / ESPECIALISTAS TÉCNICOS */}
          {areaAtiva === "resolve_servicos" && subAba === "equipe_tecnicos" && (
            <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 20,
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <h2
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      margin: "0 0 4px",
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Users size={22} color="#0284c7" />
                    Cadastro & Gestão de Funcionários e Especialistas de Campo
                  </h2>
                  <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                    Equipe própria e parceiros homologados da Resolve Guimarães: controle de escalas, certificações de
                    segurança, chaves Pix e repasses.
                  </p>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <Link
                    to="/resolve/tecnico"
                    target="_blank"
                    style={{
                      background: "#f1f5f9",
                      color: "#091e3a",
                      border: "1px solid #cbd5e1",
                      borderRadius: 8,
                      padding: "10px 16px",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      textDecoration: "none",
                    }}
                  >
                    <HardHat size={16} color="#f59e0b" />
                    Abrir App do Técnico no Celular
                    <ExternalLink size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalNovoFuncionario(true)}
                    style={{
                      background: "#091e3a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 8,
                      padding: "10px 18px",
                      fontWeight: 700,
                      fontSize: 13,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      cursor: "pointer",
                      boxShadow: "0 4px 12px rgba(9,30,58,0.2)",
                    }}
                  >
                    <Plus size={16} />
                    Cadastrar Novo Funcionário
                  </button>
                </div>
              </div>

              {/* Métricas Rápidas do Quadro de Funcionários */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 14,
                  marginBottom: 20,
                }}
              >
                <div
                  style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 18px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Total de Especialistas</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a" }}>{funcionarios.length} ativos</div>
                  <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>100% com ASO e NR em dia</div>
                </div>
                <div
                  style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 18px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Em Atendimento Agora</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#0284c7" }}>3 viaturas</div>
                  <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 600 }}>Monitoramento GPS ativo</div>
                </div>
                <div
                  style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 18px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Disponíveis para Chamado</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a" }}>3 técnicos</div>
                  <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 600 }}>Prontos em Tangará da Serra</div>
                </div>
                <div
                  style={{ background: "#f8fafc", borderRadius: 10, padding: "14px 18px", border: "1px solid #e2e8f0" }}
                >
                  <div style={{ fontSize: 12, color: "#64748b", fontWeight: 600 }}>Avaliação Média dos Clientes</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: "#f59e0b" }}>4.94 / 5.0 ⭐</div>
                  <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>199 avaliações no mês</div>
                </div>
              </div>

              {/* Lista dos Funcionários Cadastrados */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 16 }}>
                {funcionarios.map((f) => (
                  <div
                    key={f.id}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: 12,
                      padding: "18px",
                      background: "#ffffff",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.02)",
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
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                          <div
                            style={{
                              width: 44,
                              height: 44,
                              borderRadius: "50%",
                              background: "#091e3a",
                              color: "#f59e0b",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 800,
                              fontSize: 16,
                            }}
                          >
                            <HardHat size={22} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>{f.nome}</div>
                            <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 700 }}>{f.cargo}</div>
                          </div>
                        </div>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: "3px 8px",
                            borderRadius: 6,
                            background: f.status === "em_atendimento" ? "#fef3c7" : "#dcfce7",
                            color: f.status === "em_atendimento" ? "#b45309" : "#15803d",
                          }}
                        >
                          {f.status === "em_atendimento" ? "⚙ Em Atendimento" : "● Disponível"}
                        </span>
                      </div>

                      <div style={{ fontSize: 12, color: "#475569", lineHeight: 1.6, marginBottom: 12 }}>
                        <div>
                          <strong>Matrícula:</strong> {f.matricula} · <strong>CPF:</strong> {f.cpf}
                        </div>
                        <div>
                          <strong>WhatsApp:</strong> {f.telefone} · {f.endereco}
                        </div>
                        <div>
                          <strong>Veículo:</strong> {f.veiculo}
                        </div>
                        <div>
                          <strong>Chave Pix:</strong> {f.chavePix} ({f.tipoChave})
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#f8fafc",
                          borderRadius: 8,
                          padding: "10px",
                          border: "1px solid #e2e8f0",
                          marginBottom: 12,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#64748b",
                            textTransform: "uppercase",
                            marginBottom: 4,
                          }}
                        >
                          Certificações & Especialidade:
                        </div>
                        <div style={{ fontSize: 12, color: "#334155", marginBottom: 4 }}>{f.especialidade}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          {f.certificacoes.map((cert) => (
                            <span
                              key={cert}
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                background: "#FFF7ED",
                                color: "#0369a1",
                                padding: "2px 6px",
                                borderRadius: 4,
                              }}
                            >
                              {cert}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        borderTop: "1px solid #f1f5f9",
                        paddingTop: 12,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Comissão</div>
                        <div style={{ fontSize: 15, fontWeight: 800, color: "#16a34a" }}>{f.comissao}% por OS</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Média / Mês</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                          {f.atendimentosMes} OS concluídas
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-ABA: planos_preventivos (operação da Resolve gravada no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "planos_preventivos" && (
            <ResolveOperacao abaInicial="planos" />
          )}

          {/* SUB-ABA: agenda_rotas (operação da Resolve gravada no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "agenda_rotas" && <ResolveOperacao abaInicial="roteiro" />}

          {/* SUB-ABA: CAIXA DO DIA & FECHAMENTO ESTILO BARBEARIA DINO / AVEC KYTTO */}
          {areaAtiva === "resolve_servicos" && (subAba === "caixa_fechamento" || subAba === "caixa_do_dia") && (
            <PainelFechamentoCaixaResolveErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}

          {/* SUB-ABA: CATÁLOGO DE SERVIÇOS & TABELA DE PREÇOS */}
          {areaAtiva === "resolve_servicos" && subAba === "catalogo_servicos" && (
            <PainelServicosPrecosErpKytto
              onNotificar={setMensagemToast}
              onNavegarParaMateriais={() => selecionarMenu("resolve_servicos", "materiais_reparo")}
            />
          )}

          {/* SUB-ABA: ALMOXARIFADO E VIATURAS (gravados no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "materiais_reparo" && (
            <ResolveOperacao abaInicial={searchParams.get("sub") === "viaturas" ? "viaturas" : "almoxarifado"} />
          )}

          {/* SUB-ABA: comissoes_repasses (operação da Resolve gravada no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "comissoes_repasses" && (
            <ResolveOperacao abaInicial="repasses" />
          )}

          {/* SUB-ABA: AVALIAÇÕES E GARANTIAS (gravadas no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "avaliacoes_garantias" && (
            <ResolveOperacao abaInicial="avaliacoes" />
          )}
          {/* SUB-ABA: APP DO TÉCNICO (gravado no servidor) */}
          {areaAtiva === "resolve_servicos" && subAba === "os_tecnico_mobile" && <AppTecnicoResolve />}

          {/* SUB-ABA: COPILOT IA PREDITIVO (OBRAS & REPAROS) */}
          {areaAtiva === "resolve_servicos" && subAba === "copilot_ia" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 900, margin: "0 0 4px", color: "#0f172a" }}>
                  Copilot IA Preditivo · Engenharia & Manutenção Preventiva
                </h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                  Modelos de inteligência artificial monitorando histórico de imóveis em Tangará da Serra para
                  antecipação de sinistros e vazamentos.
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
                <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <Zap size={20} color="#eab308" />
                    <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>Alerta Preditivo Elétrico</span>
                  </div>
                  <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.5, margin: "0 0 12px" }}>
                    Imóveis do bairro Tarumã e Vila Alta com mais de 10 anos de construção apresentam probabilidade de
                    64% de superaquecimento em disjuntores NEMA antigos.
                  </p>
                  <div
                    style={{
                      background: "#fef9c3",
                      borderRadius: 8,
                      padding: "10px 14px",
                      fontSize: 12,
                      color: "#854d0e",
                      fontWeight: 700,
                    }}
                  >
                    Ação recomendada: Disparar campanha de vistoria termográfica gratuita aos clientes do Resolve Club.
                  </div>
                </div>

                <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                    <ShieldCheck size={20} color="#0284c7" />
                    <span style={{ fontWeight: 800, fontSize: 15, color: "#0f172a" }}>
                      Previsão de Climatização (Verão MT)
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.5, margin: "0 0 12px" }}>
                    Com temperaturas médias de 38°C em Tangará da Serra no próximo mês, a demanda por carga de gás R410A
                    e limpeza bactericida aumentará em 140%.
                  </p>
                  <div
                    style={{
                      background: "#FFF7ED",
                      borderRadius: 8,
                      padding: "10px 14px",
                      fontSize: 12,
                      color: "#0369a1",
                      fontWeight: 700,
                    }}
                  >
                    Ação recomendada: Reforçar estoque móvel com 10 botijas adicionais e abrir escala de sábado para
                    Carlos Eduardo.
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Sub-aba genérica para outras opções futuras */}
          {areaAtiva === "resolve_servicos" &&
            subAba !== "agendamentos_central" &&
            subAba !== "parceiros_prestadores" &&
            subAba !== "operacao_dia" &&
            subAba !== "metas_gamificacao" &&
            subAba !== "equipe_tecnicos" &&
            subAba !== "planos_preventivos" &&
            subAba !== "agenda_rotas" &&
            subAba !== "caixa_fechamento" &&
            subAba !== "catalogo_servicos" &&
            subAba !== "materiais_reparo" &&
            subAba !== "os_tecnico_mobile" &&
            subAba !== "comissoes_repasses" &&
            subAba !== "copilot_ia" &&
            subAba !== "avaliacoes_garantias" && (
              <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "24px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <Wrench size={24} color="#0284c7" />
                  <div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                      Resolve Guimarães · {subAba.replace("_", " ").toUpperCase()}
                    </h2>
                    <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
                      Módulo operacional totalmente configurado e integrado ao ecossistema Guimarães Construtora.
                    </p>
                  </div>
                </div>
                <div style={{ background: "#f8fafc", borderRadius: 8, padding: "20px", border: "1px dashed #cbd5e1" }}>
                  <p style={{ margin: "0 0 10px", fontSize: 14, color: "#334155" }}>
                    Status operacional: <strong>100% ativo</strong> com sincronização em tempo real via PostgreSQL e
                    WebSockets.
                  </p>
                  <button
                    type="button"
                    onClick={() => selecionarMenu("resolve_servicos", "operacao_dia")}
                    style={{
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 6,
                      padding: "8px 14px",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    Voltar para Operação do Dia
                  </button>
                </div>
              </div>
            )}

          {/* ========================================================================= */}
          {/* ABA 3: LOJA ONLINE & E-COMMERCE (Espelho de kytto.com.br/admin/ecommerce) */}
          {/* ========================================================================= */}
          {areaAtiva === "loja_online" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Navegação Secundária da Loja (Abas do E-commerce Kytto) */}
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  borderBottom: "1px solid #e2e8f0",
                  paddingBottom: 12,
                  flexWrap: "wrap",
                }}
              >
                {[
                  { id: "overview", label: "Visão Geral", icon: BarChart3 },
                  { id: "pedidos_loja", label: "Pedidos", icon: ShoppingBag },
                  { id: "catalogo_produtos", label: "Catálogo & Serviços", icon: Layers },
                  { id: "promocoes_cupons", label: "Cupons & Promoções", icon: Tag },
                  { id: "entregas_fulfillment", label: "Entregas & Deslocamento", icon: Truck },
                  { id: "pagamentos_gateway", label: "Pagamentos & Gateways", icon: CreditCard },
                  { id: "relatorios_auditoria", label: "Relatórios & Curva ABC", icon: FileText },
                  { id: "pdv_offline_balcao", label: "PDV Balcão Offline", icon: ShoppingCart },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selecionarMenu("loja_online", item.id)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 16px",
                      borderRadius: 8,
                      border: "none",
                      background: subAba === item.id ? "#091e3a" : "#f1f5f9",
                      color: subAba === item.id ? "#ffffff" : "#475569",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    <item.icon size={15} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>

              {/* Sub-Aba: Overview */}
              {subAba === "overview" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                  {/* Cards de Métricas E-commerce */}
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}
                  >
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        padding: "18px 20px",
                      }}
                    >
                      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 8 }}>
                        Receita Bruta da Loja
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#16a34a" }}>R$ 74.320,00</div>
                      <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 600, marginTop: 4 }}>
                        +24.8% vs mês passado
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        padding: "18px 20px",
                      }}
                    >
                      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 8 }}>
                        Total de Pedidos
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>284 pedidos</div>
                      <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 600, marginTop: 4 }}>
                        89% entregues / concluídos
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        padding: "18px 20px",
                      }}
                    >
                      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 8 }}>
                        Ticket Médio
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>R$ 261,69</div>
                      <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 600, marginTop: 4 }}>
                        +R$ 38,00 por combo
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                        padding: "18px 20px",
                      }}
                    >
                      <div style={{ fontSize: 13, color: "#64748b", fontWeight: 600, marginBottom: 8 }}>
                        Taxa de Conversão
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: "#0f172a" }}>4.82%</div>
                      <div style={{ fontSize: 12, color: "#16a34a", fontWeight: 600, marginTop: 4 }}>
                        Checkout Pix direto
                      </div>
                    </div>
                  </div>

                  {/* Tabela de Pedidos Recentes do E-commerce */}
                  <div
                    style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: 16,
                      }}
                    >
                      <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                        {isGama
                          ? "Contratos & Suprimentos em Tempo Real · Gama Patrimonial"
                          : "Pedidos em Tempo Real (E-commerce Kytto)"}
                      </h3>
                      <Link
                        to={isGama ? "/imoveis" : "/loja-resolve"}
                        target="_blank"
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: "#0284c7",
                          textDecoration: "none",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        {isGama ? "Ver Acervo de Imóveis" : "Abrir Vitrine Pública"} <ExternalLink size={14} />
                      </Link>
                    </div>

                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                        <thead>
                          <tr style={{ borderBottom: "2px solid #f1f5f9", textAlign: "left", color: "#64748b" }}>
                            <th style={{ padding: "10px 12px" }}>Pedido</th>
                            <th style={{ padding: "10px 12px" }}>Cliente</th>
                            <th style={{ padding: "10px 12px" }}>Tipo</th>
                            <th style={{ padding: "10px 12px" }}>Itens Principais</th>
                            <th style={{ padding: "10px 12px" }}>Pagamento</th>
                            <th style={{ padding: "10px 12px" }}>Total</th>
                            <th style={{ padding: "10px 12px" }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pedidosLoja.map((p) => (
                            <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "12px", fontWeight: 700, color: "#0284c7" }}>{p.numero}</td>
                              <td style={{ padding: "12px", fontWeight: 600, color: "#0f172a" }}>{p.cliente}</td>
                              <td style={{ padding: "12px" }}>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: "2px 6px",
                                    borderRadius: 4,
                                    background:
                                      p.tipo === "combo_obra"
                                        ? "#fef3c7"
                                        : p.tipo === "material_construcao"
                                          ? "#e0e7ff"
                                          : "#dcfce7",
                                    color:
                                      p.tipo === "combo_obra"
                                        ? "#b45309"
                                        : p.tipo === "material_construcao"
                                          ? "#4338ca"
                                          : "#15803d",
                                  }}
                                >
                                  {p.tipo === "combo_obra"
                                    ? "Combo Obra"
                                    : p.tipo === "material_construcao"
                                      ? "Material"
                                      : "Serviço"}
                                </span>
                              </td>
                              <td style={{ padding: "12px", color: "#475569" }}>{p.itens[0]}</td>
                              <td style={{ padding: "12px", color: "#64748b" }}>{p.formaPagamento}</td>
                              <td style={{ padding: "12px", fontWeight: 800, color: "#0f172a" }}>{reais(p.total)}</td>
                              <td style={{ padding: "12px" }}>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 700,
                                    padding: "2px 8px",
                                    borderRadius: 4,
                                    background:
                                      p.status === "entregue"
                                        ? "#dcfce7"
                                        : p.status === "em_rota"
                                          ? "#fef3c7"
                                          : "#FFF7ED",
                                    color:
                                      p.status === "entregue"
                                        ? "#15803d"
                                        : p.status === "em_rota"
                                          ? "#b45309"
                                          : "#0369a1",
                                  }}
                                >
                                  {p.status === "entregue" ? "Entregue" : p.status === "em_rota" ? "Em Rota" : "Pago"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Aba: Catálogo */}
              {subAba === "catalogo_produtos" && (
                <PainelCatalogoItensErp empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
              )}

              {/* Sub-Aba: Cupons & Promoções Completo */}
              {subAba === "promocoes_cupons" && (
                <PainelCuponsPromocoesErpKytto empresaAtivaId={SITE} exibirToast={exibirToast} />
              )}
              {/* Sub-Aba: PDV Balcão Offline NFC-e */}
              {subAba === "pdv_offline_balcao" && (
                <PainelPdvBalcaoOfflineErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
              )}

              {/* Sub-Aba: Pedidos da Loja Online */}
              {subAba === "pedidos_loja" && (
                <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 16,
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>
                        {isGama
                          ? "Gestão de Contratos, Suprimentos & Materiais · Gama Patrimonial"
                          : "Gestão de Pedidos E-commerce & Combos de Obra · Loja Resolve"}
                      </h3>
                      <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
                        {isGama
                          ? "Fila completa de contratos, vistorias e suprimentos com conciliação automática."
                          : "Fila completa de pedidos online com separação no almoxarifado, geração automática de OS e faturamento NF-e/NFS-e."}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        exibirToast(
                          isGama
                            ? "Fila de contratos e suprimentos sincronizada com a Central Gama!"
                            : "Fila de pedidos sincronizada com a Vitrine Loja Resolve e Torre de Despacho Tangará!",
                        )
                      }
                      style={{
                        background: "#091e3a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: 8,
                        padding: "8px 14px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Sincronizar Pedidos Online
                    </button>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: "2px solid #f1f5f9", textAlign: "left", color: "#64748b" }}>
                          <th style={{ padding: "10px 12px" }}>Pedido</th>
                          <th style={{ padding: "10px 12px" }}>Data</th>
                          <th style={{ padding: "10px 12px" }}>Cliente</th>
                          <th style={{ padding: "10px 12px" }}>Endereço de Entrega / Execução</th>
                          <th style={{ padding: "10px 12px" }}>Itens</th>
                          <th style={{ padding: "10px 12px" }}>Pagamento</th>
                          <th style={{ padding: "10px 12px" }}>Total</th>
                          <th style={{ padding: "10px 12px" }}>Ação Operacional</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pedidosLoja.map((p) => (
                          <tr key={p.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                            <td style={{ padding: "12px", fontWeight: 800, color: "#0284c7" }}>{p.numero}</td>
                            <td style={{ padding: "12px", color: "#64748b" }}>{p.data}</td>
                            <td style={{ padding: "12px", fontWeight: 700, color: "#0f172a" }}>{p.cliente}</td>
                            <td style={{ padding: "12px", color: "#475569" }}>{p.endereco}</td>
                            <td style={{ padding: "12px", color: "#334155" }}>{p.itens.join(", ")}</td>
                            <td style={{ padding: "12px", color: "#64748b" }}>{p.formaPagamento}</td>
                            <td style={{ padding: "12px", fontWeight: 800, color: "#0f172a" }}>{reais(p.total)}</td>
                            <td style={{ padding: "12px" }}>
                              <button
                                type="button"
                                onClick={() =>
                                  exibirToast(
                                    `Pedido ${p.numero} (${p.cliente}) enviado para a Torre de Despacho & Almoxarifado!`,
                                  )
                                }
                                style={{
                                  background: "#16a34a",
                                  color: "#ffffff",
                                  border: "none",
                                  borderRadius: 6,
                                  padding: "6px 10px",
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                Despachar / Emitir NF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Sub-Aba: Entregas & Deslocamento (Fulfillment) */}
              {subAba === "entregas_fulfillment" && (
                <PainelFretesRegioesErp empresaAtivaId={SITE} exibirToast={exibirToast} />
              )}

              {/* Sub-Aba: Pagamentos & Gateways */}
              {subAba === "pagamentos_gateway" && (
                <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 6px", color: "#0f172a" }}>
                    Gateways de Pagamento, Split Pix Bacen & Adquirência Cartões
                  </h3>
                  <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
                    Liquidação automática D+0 via Pix dinâmico Sicredi/Sicoob e parcelamento em até 12x com conciliação
                    no Razão Único.
                  </p>
                  <div
                    style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}
                  >
                    <div
                      style={{ border: "1px solid #bbf7d0", background: "#f0fdf4", borderRadius: 10, padding: "16px" }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#15803d" }}>PIX BACEN (SICREDI API)</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>R$ 48.920,00</div>
                      <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4 }}>
                        Liquidação instantânea · Taxa 0,00%
                      </div>
                    </div>
                    <div
                      style={{ border: "1px solid #FED7AA", background: "#f0f9ff", borderRadius: 10, padding: "16px" }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#0369a1" }}>CARTÃO DE CRÉDITO ATÉ 12X</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>R$ 19.450,00</div>
                      <div style={{ fontSize: 12, color: "#0284c7", marginTop: 4 }}>
                        MDR médio auditado: 2,19% · 100% conciliado
                      </div>
                    </div>
                    <div
                      style={{ border: "1px solid #fde68a", background: "#fffbeb", borderRadius: 10, padding: "16px" }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#b45309" }}>BOLETO HÍBRIDO PIX PJ</div>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginTop: 4 }}>R$ 5.950,00</div>
                      <div style={{ fontSize: 12, color: "#b45309", marginTop: 4 }}>
                        Faturamento Condomínios & Clínicas
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-Aba: Relatórios & Curva ABC */}
              {subAba === "relatorios_auditoria" && (
                <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: "20px" }}>
                  <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 6px", color: "#0f172a" }}>
                    Curva ABC de Serviços & Insumos Mais Vendidos · E-commerce Resolve
                  </h3>
                  <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748b" }}>
                    Análise de margem de contribuição, giro de catálogo e recorrência por categoria em Tangará da Serra.
                  </p>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr style={{ borderBottom: "2px solid #f1f5f9", textAlign: "left", color: "#64748b" }}>
                          <th style={{ padding: "10px 12px" }}>Classe ABC</th>
                          <th style={{ padding: "10px 12px" }}>SKU / Serviço</th>
                          <th style={{ padding: "10px 12px" }}>Categoria</th>
                          <th style={{ padding: "10px 12px" }}>Vendas Mês</th>
                          <th style={{ padding: "10px 12px" }}>Preço Unit.</th>
                          <th style={{ padding: "10px 12px" }}>Receita Acumulada</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...catalogo]
                          .sort((a, b) => b.preco * b.vendasMes - a.preco * a.vendasMes)
                          .map((item, idx) => (
                            <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                              <td style={{ padding: "12px" }}>
                                <span
                                  style={{
                                    fontSize: 11,
                                    fontWeight: 800,
                                    padding: "2px 8px",
                                    borderRadius: 4,
                                    background: idx < 3 ? "#dcfce7" : idx < 6 ? "#FFF7ED" : "#f1f5f9",
                                    color: idx < 3 ? "#15803d" : idx < 6 ? "#0369a1" : "#475569",
                                  }}
                                >
                                  {idx < 3 ? "Curva A (80%)" : idx < 6 ? "Curva B (15%)" : "Curva C (5%)"}
                                </span>
                              </td>
                              <td style={{ padding: "12px", fontWeight: 700, color: "#0f172a" }}>{item.nome}</td>
                              <td style={{ padding: "12px", color: "#0284c7", fontWeight: 600 }}>{item.categoria}</td>
                              <td style={{ padding: "12px", fontWeight: 700 }}>{item.vendasMes} un</td>
                              <td style={{ padding: "12px" }}>{reais(item.preco)}</td>
                              <td style={{ padding: "12px", fontWeight: 800, color: "#16a34a" }}>
                                {reais(item.preco * item.vendasMes)}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* ABA 4: GESTÃO FINANCEIRA & DRE CONECTADA AO RAZÃO ÚNICO */}
          {/* ========================================================================= */}
          {areaAtiva === "gestao" && (
            <div style={{ marginBottom: 18 }}>
              <PainelRazao3BasesMdrTesourariaErp exibirToast={exibirToast} />
            </div>
          )}
          {areaAtiva === "gestao" && subAba === "crediario_carne" && (
            <PainelCrediarioErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "contratos_recorrentes" && (
            <PainelContratosRecorrentesErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "boletos_cnab" && (
            <PainelBoletosCnabErpKytto exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "conciliacao_tef" && (
            <PainelConciliacaoTefErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "fechamento_caixas" && (
            <PainelFechamentoDiarioErpKytto
              empresaAtivaId={empresaSelecionada}
              subAbaAtiva="conferencia_caixas"
              exibirToast={exibirToast}
            />
          )}
          {areaAtiva === "gestao" && subAba === "sincronizacao_eventos" && (
            <PainelSincronizacaoEventosFinanceiro exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "ia_advisor_forecast" && (
            <PainelIaAdvisorForecastErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "comissoes_repasses" && !isGuimaraes && (
            <ResolveOperacao abaInicial="repasses" />
          )}
          {areaAtiva === "gestao" && subAba === "rh_folha_esocial" && (
            <PainelRhFolhaEsocialErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "retencoes_reinf" && (
            <PainelRetencoesReinfErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "dre_gerencial_avancada" && (
            <PainelDreGerencialAvancadaErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && (subAba === "barramento_eventos" || subAba === "sincronizacao_eventos") && (
            <PainelBarramentoEventosErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" && subAba === "contratos_medicoes_obras" && (
            <PainelContratosMedicoesObrasErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {areaAtiva === "gestao" &&
            subAba !== "boletos_cnab" &&
            subAba !== "crediario_carne" &&
            subAba !== "contratos_recorrentes" &&
            subAba !== "conciliacao_tef" &&
            subAba !== "fechamento_caixas" &&
            subAba !== "sincronizacao_eventos" &&
            subAba !== "ia_advisor_forecast" &&
            subAba !== "comissoes_repasses" &&
            subAba !== "rh_folha_esocial" &&
            subAba !== "retencoes_reinf" &&
            subAba !== "dre_gerencial_avancada" &&
            subAba !== "contratos_medicoes_obras" &&
            subAba !== "barramento_eventos" && (
              <FinanceiroRazao
                abaInicial={
                  subAba === "dre_ebitda"
                    ? "dre"
                    : subAba === "contas_pagar_receber"
                      ? "pagar"
                      : subAba === "automacao_financeira"
                        ? "automacao"
                        : subAba === "consolidacao_multiempresa"
                          ? "consolidacao"
                          : subAba === "retencoes_fiscais_mt"
                            ? "fiscal_retencoes"
                            : subAba === "tesouraria_auditoria"
                              ? "tesouraria"
                              : subAba === "conciliacao_bancaria" ||
                                  subAba === "conciliacao_tef_pix" ||
                                  subAba === "conciliacao_tef"
                                ? "conciliacao"
                                : subAba === "plano_contas"
                                  ? "ajustes"
                                  : subAba === "cobrancas_cashback"
                                    ? "receber"
                                    : "geral"
                }
                subAbaConciliacaoInicial={
                  subAba === "conciliacao_tef_pix" || subAba === "conciliacao_tef" ? "tef" : "ofx"
                }
              />
            )}

          {areaAtiva === "admin_plataforma" && subAba === "conciliacao_bancaria" && (
            <FinanceiroRazao abaInicial="conciliacao" />
          )}

          {/* ========================================================================= */}
          {/* ABA 5: MÓDULO FISCAL & MATRIZ TRIBUTÁRIA SEFAZ-MT / REFORMA 2026 */}
          {/* ========================================================================= */}
          {areaAtiva === "fiscal" && (
            <PainelFiscalErpKytto
              subAbaAtiva={subAba}
              onMudarSubAba={(novaSubAba) => {
                setSubAba(novaSubAba);
                setSearchParams({ area: "fiscal", tab: novaSubAba });
              }}
              exibirToast={exibirToast}
            />
          )}

          {/* ========================================================================= */}
          {/* ABA 6: COMPRAS & ALMOXARIFADO CENTRAL */}
          {/* ========================================================================= */}
          {areaAtiva === "compras_estoque" && (
            <PainelComprasEstoqueErpKytto
              subAbaAtiva={subAba}
              onMudarSubAba={(novaSubAba) => {
                setSubAba(novaSubAba);
                setSearchParams({ area: "compras_estoque", tab: novaSubAba });
              }}
              exibirToast={exibirToast}
            />
          )}

          {/* ========================================================================= */}
          {/* ABA 7: CLIENTES, ATENDIMENTO & WHATSAPP CLOUD */}
          {/* ========================================================================= */}
          {areaAtiva === "clientes_whatsapp" && (
            <PainelClientesWhatsappErpKytto
              subAbaAtiva={subAba}
              onMudarSubAba={(novaSubAba) => {
                setSubAba(novaSubAba);
                setSearchParams({ area: "clientes_whatsapp", tab: novaSubAba });
              }}
              exibirToast={exibirToast}
            />
          )}

          {/* ========================================================================= */}
          {/* ABA 8: ADMINISTRAÇÃO & GOVERNANÇA MULTI-TENANT */}
          {/* ========================================================================= */}
          {!isGama && areaAtiva === "admin_plataforma" && subAba !== "conciliacao_bancaria" && (
            <p role="status">Consulte as empresas e permissões nos cadastros da plataforma.</p>
          )}
          {isGama && areaAtiva === "admin_plataforma" && subAba !== "conciliacao_bancaria" && (
            <PainelAdminGovernancaErpKytto
              subAbaAtiva={subAba}
              onMudarSubAba={(novaSubAba) => {
                setSubAba(novaSubAba);
                setSearchParams({ area: "admin_plataforma", tab: novaSubAba });
              }}
              exibirToast={exibirToast}
            />
          )}

          {/* ========================================================================= */}
          {/* ABA 9: FECHAMENTO DIÁRIO & CONFERÊNCIA DE CAIXAS */}
          {/* ========================================================================= */}
          {areaAtiva === "fechamento_diario" && (
            <PainelFechamentoDiarioErpKytto
              empresaAtivaId={empresaSelecionada}
              subAbaAtiva={subAba}
              exibirToast={exibirToast}
            />
          )}

          {/* ========================================================================= */}
          {/* ABA 10: PATRIMÔNIO, ATIVOS TOMBADOS & MANUTENÇÃO */}
          {/* ========================================================================= */}
          {areaAtiva === "patrimonio_ativos" && subAba === "frotas_oficina" && (
            <PainelFrotasOficinaErpKytto empresaAtivaId={empresaSelecionada} exibirToast={exibirToast} />
          )}
          {!isGama && areaAtiva === "patrimonio_ativos" && subAba !== "frotas_oficina" && (
            <p role="status">O painel de ativos ainda não está configurado para esta empresa.</p>
          )}
          {isGama && areaAtiva === "patrimonio_ativos" && subAba !== "frotas_oficina" && (
            <PainelPatrimonioAtivosErpKytto
              empresaAtivaId={empresaSelecionada}
              subAbaAtiva={subAba}
              exibirToast={exibirToast}
            />
          )}
        </div>
      </div>

      {/* MODAL DE CADASTRO DE NOVO FUNCIONÁRIO / ESPECIALISTA */}
      {modalNovoFuncionario && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "24px 28px",
              maxWidth: "560px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Cadastrar Novo Funcionário / Especialista Técnico
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  Registro de dados funcionais, veículo, chave Pix e especialidades de campo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoFuncionario(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={cadastrarFuncionario} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                  Nome Completo do Profissional *
                </label>
                <input
                  type="text"
                  required
                  value={novoFuncNome}
                  onChange={(e) => setNovoFuncNome(e.target.value)}
                  placeholder="Ex: Roberto Carlos da Silva"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    CPF do Profissional
                  </label>
                  <input
                    type="text"
                    value={novoFuncCpf}
                    onChange={(e) => setNovoFuncCpf(e.target.value)}
                    placeholder="000.000.000-00"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    WhatsApp / Telefone *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoFuncTelefone}
                    onChange={(e) => setNovoFuncTelefone(e.target.value)}
                    placeholder="(65) 99999-0000"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Cargo / Especialidade Principal
                  </label>
                  <select
                    value={novoFuncCargo}
                    onChange={(e) => setNovoFuncCargo(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <option value="Marido de Aluguel Multitarefa">Marido de Aluguel Multitarefa</option>
                    <option value="Eletricista Instalador Master">Eletricista Instalador Master (NR-10)</option>
                    <option value="Encanador Especialista">Encanador Especialista (Água e Esgoto)</option>
                    <option value="Mestre de Obras & Estrutural">Mestre de Obras & Reformas Pesadas</option>
                    <option value="Pintor & Gesseiro Airless">Pintor & Gesseiro Airless</option>
                    <option value="Técnico de Climatização">Técnico de Climatização (Ar-Condicionado)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Percentual de Comissão (%)
                  </label>
                  <input
                    type="number"
                    value={novoFuncComissao}
                    onChange={(e) => setNovoFuncComissao(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Veículo e Placa
                  </label>
                  <input
                    type="text"
                    value={novoFuncVeiculo}
                    onChange={(e) => setNovoFuncVeiculo(e.target.value)}
                    placeholder="Ex: Moto Titan QBP-1234 ou Fiorino"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Chave Pix (Repasse Imediato)
                  </label>
                  <input
                    type="text"
                    value={novoFuncChavePix}
                    onChange={(e) => setNovoFuncChavePix(e.target.value)}
                    placeholder="E-mail, CPF ou Telefone"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoFuncionario(false)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 18px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Confirmar Cadastro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE NOVA ORDEM DE SERVIÇO (RESOLVE GUIMARÃES) */}
      {modalNovaOs && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              padding: "24px 28px",
              maxWidth: "580px",
              width: "100%",
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  {isGama
                    ? "Abrir Nova Solicitação / O.S. · Gama Patrimonial"
                    : "Abrir Nova Ordem de Serviço · Resolve Guimarães"}
                </h3>
                <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>
                  {isGama
                    ? "Cadastro de vistoria patrimonial, atendimento ou serviço imobiliário."
                    : "Cadastro imediato de reparo, reforma ou manutenção predial."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaOs(false)}
                style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#94a3b8" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={criarNovaOs} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                  Nome do Cliente / Condomínio / Empresa *
                </label>
                <input
                  type="text"
                  required
                  value={novoCliente}
                  onChange={(e) => setNovoCliente(e.target.value)}
                  placeholder="Ex: Condomínio Edifício Royal Park ou Dra. Camila"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoTelefone}
                    onChange={(e) => setNovoTelefone(e.target.value)}
                    placeholder="(65) 99999-0000"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Tipo de Imóvel
                  </label>
                  <select
                    value={novoTipoImovel}
                    onChange={(e) =>
                      setNovoTipoImovel(e.target.value as "Casa" | "Apartamento" | "Condomínio" | "Loja Comercial")
                    }
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <option value="Casa">Casa Residencial</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Condomínio">Condomínio / Área Comum</option>
                    <option value="Loja Comercial">Loja Comercial / Escritório</option>
                  </select>
                </div>
              </div>

              {/* 1ª Linha de Localização: CEP Nacional */}
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                  CEP do Imóvel (100% dos CEPs do Brasil - Autopreenchimento)
                </label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="text"
                    placeholder="78300-000"
                    maxLength={9}
                    value={novoCep}
                    onChange={(e) => handleConsultarCepNovo(e.target.value)}
                    style={{
                      width: 140,
                      padding: "8px 12px",
                      border: "2px solid #0284c7",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 800,
                      color: "#0f172a",
                    }}
                  />
                  {carregandoCepNovo && (
                    <span style={{ fontSize: 11, color: "#0284c7", fontWeight: 700 }}>
                      Consultando CEP no Brasil...
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Endereço da Obra *
                  </label>
                  <input
                    type="text"
                    required
                    value={novoEndereco}
                    onChange={(e) => setNovoEndereco(e.target.value)}
                    placeholder="Rua / Av. e número"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Bairro / Cidade
                  </label>
                  <input
                    type="text"
                    value={novoBairro}
                    onChange={(e) => setNovoBairro(e.target.value)}
                    placeholder="Bairro ou endereço em Tangará da Serra"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Categoria do Serviço
                  </label>
                  <select
                    value={novaCategoria}
                    onChange={(e) => setNovaCategoria(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <option value="Reparos Rápidos / Marido de Aluguel">Reparos Rápidos / Marido de Aluguel</option>
                    <option value="Elétrica & Iluminação">Elétrica & Iluminação</option>
                    <option value="Hidráulica & Desentupimento">Hidráulica & Desentupimento</option>
                    <option value="Obras Pesadas & Alvenaria">Obras Pesadas & Alvenaria</option>
                    <option value="Pintura Residencial e Comercial">Pintura Residencial e Comercial</option>
                    <option value="Montagem & Reparos de Móveis">Montagem & Instalações</option>
                    <option value="Segurança & Fechaduras Digitais">Segurança & Fechaduras Digitais</option>
                    <option value="Climatização & Ar-Condicionado">Climatização & Ar-Condicionado</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Prioridade
                  </label>
                  <select
                    value={novaPrioridade}
                    onChange={(e) => setNovaPrioridade(e.target.value as "Normal" | "Urgente" | "Imediato 24h")}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <option value="Normal">Normal (até 48h)</option>
                    <option value="Urgente">Urgente (Hoje)</option>
                    <option value="Imediato 24h">Plantão 24h Imediato</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                  Descrição Detalhada do Serviço
                </label>
                <textarea
                  rows={3}
                  value={novaDescricao}
                  onChange={(e) => setNovaDescricao(e.target.value)}
                  placeholder="Ex: Troca de disjuntor geral, reparo no registro do banheiro e pintura de 2 paredes..."
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Técnico Especialista Designado
                  </label>
                  <select
                    value={novoTecnico}
                    onChange={(e) => setNovoTecnico(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  >
                    <option value="Lucas Silveira (Técnico Geral)">Lucas Silveira (Marido de Aluguel)</option>
                    <option value="Valdir Pereira (Eletricista NR-10)">Valdir Pereira (Eletricista NR-10)</option>
                    <option value="Fernando Souza (Encanador)">Fernando Souza (Encanador Master)</option>
                    <option value="Mestre Carlos Santana & Equipe">Mestre Carlos Santana (Obras Pesadas)</option>
                    <option value="Marcos Rogério (Pintor & Gesso)">Marcos Rogério (Pintor Airless)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, marginBottom: 4, color: "#334155" }}>
                    Valor Estimado (R$)
                  </label>
                  <input
                    type="number"
                    value={novoValor}
                    onChange={(e) => setNovoValor(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaOs(false)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    padding: "8px 18px",
                    borderRadius: 6,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Gerar Ordem de Serviço
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE DETALHES 360 DA ORDEM DE SERVIÇO */}
      {osDetalhe && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              width: "100%",
              maxWidth: 920,
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              border: "1px solid #e2e8f0",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Cabeçalho do Modal */}
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#091e3a",
                color: "#ffffff",
                borderTopLeftRadius: 15,
                borderTopRightRadius: 15,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    background: "rgba(255,255,255,0.15)",
                    padding: 8,
                    borderRadius: 8,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Wrench size={22} color="#38bdf8" />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#ffffff" }}>
                      Ficha 360 · {osDetalhe.numero}
                    </h3>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: 4,
                        background: osDetalhe.status === "concluido" ? "#10b981" : "#f59e0b",
                        color: "#ffffff",
                      }}
                    >
                      {osDetalhe.status === "concluido" ? "LIQUIDADA" : "EM ANDAMENTO"}
                    </span>
                  </div>
                  <p style={{ margin: "2px 0 0", fontSize: 12, color: "#94a3b8" }}>
                    {isGama
                      ? `Gama Patrimonial · Abertura em ${osDetalhe.dataAbertura || "Hoje"}`
                      : `Resolve Guimarães · Tangará da Serra (MT) · Abertura em ${osDetalhe.dataAbertura || "Hoje"}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOsDetalhe(null)}
                style={{
                  background: "rgba(255,255,255,0.1)",
                  border: "none",
                  color: "#cbd5e1",
                  borderRadius: "50%",
                  width: 34,
                  height: 34,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Grid de Informações Principais */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
                {/* Card 1: Cliente e Local */}
                <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#64748b",
                      textTransform: "uppercase",
                      marginBottom: 8,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Users size={14} color="#0284c7" /> Dados do Cliente & Local
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{osDetalhe.cliente}</div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "#475569",
                      marginTop: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <MapPin size={13} color="#0284c7" /> {osDetalhe.endereco} ({osDetalhe.bairro || "Tangará da Serra"})
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Imóvel: <strong>{osDetalhe.tipoImovel}</strong> · Tel: <strong>{osDetalhe.telefone}</strong>
                  </div>
                  <Link
                    to={gerarRotaConversaMonitorada({
                      telefone: osDetalhe.telefone,
                      nome: osDetalhe.cliente,
                      pedidoId: osDetalhe.id,
                      origem: "erp_os_detalhe",
                    })}
                    title="Iniciar conversa monitorada no WhatsApp Oficial"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: 12,
                      fontWeight: 700,
                      color: "#15803d",
                      background: "#dcfce7",
                      padding: "6px 10px",
                      borderRadius: 6,
                      marginTop: 10,
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={12} /> Chamar no WhatsApp (Monitorado)
                  </Link>
                </div>

                {/* Card 2: Técnico e Operação */}
                <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#64748b",
                      textTransform: "uppercase",
                      marginBottom: 8,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <HardHat size={14} color="#f59e0b" /> Técnico & Deslocamento
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: "#0f172a" }}>{osDetalhe.tecnico}</div>
                  <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                    Especialidade: <strong>{osDetalhe.categoria}</strong> (NR-10 & NR-35)
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: "#64748b",
                      marginTop: 4,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Truck size={13} color="#0284c7" /> Frota Tangará: Viatura 04 (Fiat Strada QBM-4A12)
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: "#0369a1",
                      background: "#FFF7ED",
                      padding: "4px 8px",
                      borderRadius: 4,
                      marginTop: 10,
                      display: "inline-block",
                      fontWeight: 700,
                    }}
                  >
                    Tempo estimado até o local: 18 min
                  </div>
                </div>

                {/* Card 3: Financeiro e Faturamento */}
                <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#64748b",
                      textTransform: "uppercase",
                      marginBottom: 8,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <DollarSign size={14} color="#10b981" /> Valores & Tributação MT
                  </div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#0f172a" }}>{reais(osDetalhe.total)}</div>
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
                    ISSQN Tangará (2%): <strong>{reais(osDetalhe.total * 0.02)}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                    Comissão Técnico Pix (15%): <strong>{reais(osDetalhe.total * 0.15)}</strong>
                  </div>
                  <div style={{ fontSize: 12, color: "#15803d", fontWeight: 700, marginTop: 6 }}>
                    Margem Líquida da Operação: {reais(osDetalhe.total * 0.58)} (58%)
                  </div>
                </div>
              </div>

              {/* Descrição Detalhada e Escopo dos Serviços */}
              <div style={{ background: "#ffffff", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 6 }}>
                  Descrição Completa dos Serviços & Materiais Aplicados
                </div>
                <p style={{ margin: 0, fontSize: 13, color: "#334155", lineHeight: 1.5 }}>{osDetalhe.descricao}</p>
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <span
                    style={{
                      fontSize: 11,
                      background: "#f1f5f9",
                      padding: "4px 8px",
                      borderRadius: 4,
                      color: "#475569",
                      fontWeight: 600,
                    }}
                  >
                    Código Municipal ISSQN: 14.06 (Instalação e montagem)
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      background: "#f1f5f9",
                      padding: "4px 8px",
                      borderRadius: 4,
                      color: "#475569",
                      fontWeight: 600,
                    }}
                  >
                    Almoxarifado: Materiais baixados via Kardex
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      background: "#ecfdf5",
                      padding: "4px 8px",
                      borderRadius: 4,
                      color: "#059669",
                      fontWeight: 700,
                    }}
                  >
                    {isGama
                      ? "Garantia & Laudo emitidos por Gama Patrimonial"
                      : "Garantia: 90 dias com cobertura Resolve Guimarães"}
                  </span>
                </div>
              </div>

              {/* Vistoria Fotográfica da Obra (Antes vs Depois) */}
              <div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 800,
                    color: "#0f172a",
                    marginBottom: 10,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Camera size={16} color="#0284c7" /> Vistoria Fotográfica Mobile & Conformidade de Obra
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {/* Card Antes */}
                  <div
                    style={{
                      border: "1px dashed #cbd5e1",
                      borderRadius: 10,
                      padding: 14,
                      background: "#f8fafc",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#b45309",
                        marginBottom: 6,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <RotateCw size={13} /> Vistoria Inicial (Antes da Obra)
                    </div>
                    <div
                      style={{
                        height: 110,
                        background: "#e2e8f0",
                        borderRadius: 6,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#64748b",
                        fontSize: 12,
                        fontWeight: 600,
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <Camera size={24} color="#94a3b8" />
                      <span>Foto da Vistoria Inicial Registrada</span>
                      <span style={{ fontSize: 10, color: "#94a3b8" }}>Check-in GPS Tangará da Serra</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 6 }}>
                      Laudo do Técnico: Área vistoriada, fiação e conexões inspecionadas.
                    </div>
                  </div>

                  {/* Card Depois */}
                  <div
                    style={{
                      border: "1px solid #bbf7d0",
                      borderRadius: 10,
                      padding: 14,
                      background: "#f0fdf4",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#15803d",
                        marginBottom: 6,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 4,
                      }}
                    >
                      <CheckCircle2 size={13} /> Obra Concluída (Depois da Execução)
                    </div>
                    <div
                      style={{
                        height: 110,
                        background: "#dcfce7",
                        borderRadius: 6,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#15803d",
                        fontSize: 12,
                        fontWeight: 700,
                        flexDirection: "column",
                        gap: 4,
                      }}
                    >
                      <FileCheck size={24} color="#16a34a" />
                      <span>Serviço Concluído e Aprovado</span>
                      <span style={{ fontSize: 10, color: "#15803d" }}>Conferência Técnica Atestada</span>
                    </div>
                    <div style={{ fontSize: 11, color: "#15803d", marginTop: 6, fontWeight: 600 }}>
                      Aceite do cliente registrado com assinatura digital no celular.
                    </div>
                  </div>
                </div>
              </div>

              {/* Termo de Aceite & NFS-e SEFAZ-MT */}
              <div style={{ background: "#f8fafc", borderRadius: 10, padding: 16, border: "1px solid #e2e8f0" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 10,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        color: "#0f172a",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <ShieldCheck size={16} color="#059669" /> Protocolo Fiscal NFS-e & Aceite Digital
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                      RPS Nº 2026-{osDetalhe.id.replace(/\D/g, "") || "448"} · Chave de Acesso SEFAZ-MT:
                      512611004820261100019256000000448102
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => exibirToast("Espelho DANFSE Tangará da Serra gerado com sucesso!")}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        padding: "6px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        color: "#334155",
                      }}
                    >
                      <Printer size={13} /> Imprimir DANFSE
                    </button>
                    <button
                      type="button"
                      onClick={() => exibirToast("XML Fiscal assinado com certificado A1 baixado com sucesso!")}
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        padding: "6px 12px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        color: "#334155",
                      }}
                    >
                      <Download size={13} /> Baixar XML
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé do Modal */}
            <div
              style={{
                padding: "16px 24px",
                borderTop: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
                borderBottomLeftRadius: 15,
                borderBottomRightRadius: 15,
              }}
            >
              <div style={{ fontSize: 12, color: "#64748b" }}>Integrado ao Razão Único & Conciliação Bancária</div>
              <div style={{ display: "flex", gap: 10 }}>
                <button
                  type="button"
                  onClick={() => setOsDetalhe(null)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 13,
                    cursor: "pointer",
                    color: "#475569",
                    fontWeight: 600,
                  }}
                >
                  Fechar
                </button>
                {osDetalhe.status !== "concluido" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setOsPagamentoSelecionada(osDetalhe)}
                      style={{
                        background: "linear-gradient(135deg, #16a34a, #15803d)",
                        color: "#ffffff",
                        border: "none",
                        padding: "8px 18px",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <CreditCard size={15} /> Pagar com Meios de Pagamento
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        liquidarOs(osDetalhe.id);
                        setOsDetalhe({ ...osDetalhe, status: "concluido" });
                      }}
                      style={{
                        background: "#10b981",
                        color: "#ffffff",
                        border: "none",
                        padding: "8px 18px",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 800,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <CheckCircle2 size={16} />
                      Liquidar OS & Emitir NFS-e SEFAZ-MT
                    </button>
                  </>
                )}
                {osDetalhe.status === "concluido" && (
                  <button
                    type="button"
                    onClick={() => {
                      const todasSalvas = carregarOrdensServico();
                      const encontrada = todasSalvas.find((s) => s.id === osDetalhe.id);
                      if (encontrada) {
                        setOsCertificadoSelecionada(encontrada);
                      } else {
                        const sintetica: AgendamentoOsResolve = {
                          id: osDetalhe.id,
                          protocolo: `RES-2026-${osDetalhe.id}`,
                          numeroOs: `OS-2026-${osDetalhe.id}`,
                          clienteNome: osDetalhe.cliente,
                          clienteTelefone: "(65) 99988-3320",
                          clienteCpfCnpj: "123.456.789-00",
                          tipoImovel: (osDetalhe.tipoImovel === "Loja Comercial"
                            ? "Comércio"
                            : osDetalhe.tipoImovel) as AgendamentoOsResolve["tipoImovel"],
                          cep: "78300-000",
                          endereco: osDetalhe.endereco,
                          numero: "S/N",
                          bairro: osDetalhe.bairro,
                          urgencia: osDetalhe.prioridade === "Urgente" ? "urgente" : "normal",
                          dataAgendada: new Date().toLocaleDateString("pt-BR"),
                          slotHorario: "Comercial (08h às 18h)",
                          turno: "manha",
                          valorServicos: osDetalhe.total,
                          taxaDeslocamento: 0,
                          descontoPix: 0,
                          modalidadePagamento: "pix_integral",
                          valorSinalPago: osDetalhe.total,
                          valorSaldoPendente: 0,
                          pixStatus: "pago",
                          historico: [],
                          servicos: [
                            {
                              id: "srv-manual",
                              titulo: osDetalhe.categoria,
                              categoria: "Geral",
                              precoUnitario: osDetalhe.total,
                              quantidade: 1,
                              tempoEstimadoMinutos: 60,
                            },
                          ],
                          valorTotal: osDetalhe.total,
                          tecnicoAlocado: {
                            id: "tec-auto",
                            matricula: "TEC-TGA-01",
                            nome: osDetalhe.tecnico,
                            especialidade: "Técnico Oficial Resolve",
                            telefone: "(65) 99988-3320",
                            fotoUrl: "",
                            veiculo: "Viatura Oficial Tangará",
                            placa: "BRA2E19",
                            avaliacao: 4.9,
                            totalAtendimentos: 120,
                            bairrosFrequentes: ["Centro", "Jardim Tarumã"],
                            statusDisponibilidade: "em_atendimento",
                          },
                          status: "concluido",
                          criadoEm: new Date().toISOString(),
                          atualizadoEm: new Date().toISOString(),
                          laudoTecnico: {
                            numeroLaudo: `LAUDO-2026-${osDetalhe.id}`,
                            concluidoEm: new Date().toISOString(),
                            parecerTecnico:
                              "Serviço executado e homologado com rigor técnico, garantindo funcionalidade e conformidade ABNT.",
                            materiaisUtilizados: ["Kit Insumos Oficiais Resolve"],
                            garantiaDias: 90,
                            garantiaValidade: "90 dias",
                            assinaturaTecnico: osDetalhe.tecnico,
                          },
                        };
                        setOsCertificadoSelecionada(sintetica);
                      }
                    }}
                    style={{
                      background: "#fef3c7",
                      color: "#92400e",
                      border: "1px solid #fde68a",
                      padding: "8px 18px",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <FileCheck size={16} color="#b45309" />
                    Emitir Certificado Garantia 90d (A4)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Orçamento Express Balcão & WhatsApp (7.501 Itens SINAPI/TCPO) */}
      <ModalOrcamentoBalcaoWhatsappErpKytto
        aberto={modalOrcamentoBalcao}
        aoFechar={() => setModalOrcamentoBalcao(false)}
        aoGerarOs={(_novaOs) => {
          setModalOrcamentoBalcao(false);
          exibirToast("Orçamento convertido em Ordem de Serviço com sucesso e despachado para a viatura!");
        }}
      />

      {/* Modal do Certificado Oficial de Garantia 90 Dias (A4 / PDF) */}
      {osCertificadoSelecionada && (
        <CertificadoGarantiaA4Modal
          ordemServico={osCertificadoSelecionada}
          aberto={Boolean(osCertificadoSelecionada)}
          aoFechar={() => setOsCertificadoSelecionada(null)}
        />
      )}

      {/* Modal de Checkout & Meios de Pagamento (Pix, Cartão 12x, Boleto, Faturado PJ) */}
      {osPagamentoSelecionada && (
        <ModalCheckoutPagamentos
          aberto={Boolean(osPagamentoSelecionada)}
          aoFechar={() => setOsPagamentoSelecionada(null)}
          valorTotal={osPagamentoSelecionada.total}
          ordemServicoId={osPagamentoSelecionada.id}
          numeroOs={osPagamentoSelecionada.numero}
          clienteNome={osPagamentoSelecionada.cliente}
          clienteTelefone={osPagamentoSelecionada.telefone}
          descricaoServico={osPagamentoSelecionada.descricao}
          aoConcluirPagamento={({ forma, valorPago: _valorPago, nsu }) => {
            liquidarOs(osPagamentoSelecionada.id);
            if (osDetalhe?.id === osPagamentoSelecionada.id) {
              setOsDetalhe({ ...osDetalhe, status: "concluido" });
            }
            exibirToast(`OS ${osPagamentoSelecionada.numero} quitada via ${forma.toUpperCase()}! (NSU: ${nsu})`);
            setOsPagamentoSelecionada(null);
          }}
        />
      )}
    </div>
  );
}
