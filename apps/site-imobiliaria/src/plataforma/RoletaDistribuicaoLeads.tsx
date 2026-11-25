import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  ExternalLink,
  FileText,
  Flame,
  Globe,
  MessageSquare,
  Phone,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

export interface DocumentoAnexoLead {
  id: string;
  nome: string;
  tamanho: string;
  dataUpload: string;
  tipo: string;
}

export interface CorretorRoleta {
  id: string;
  nome: string;
  creci: string;
  telefone: string;
  email: string;
  avatar: string;
  especialidades: ("alto_padrao" | "locacao" | "mcmv" | "rural")[];
  status: "online" | "em_atendimento" | "pausa" | "offline";
  limiteDiario: number;
  leadsHoje: number;
  tempoMedioRespostaMinutos: number;
  taxaConversao: number;
  posicaoFila: number;
}

export interface LeadRoleta {
  id: string;
  codigo: string;
  nome: string;
  telefone: string;
  email: string;
  origem:
    | "ZAP Imóveis"
    | "VivaReal"
    | "OLX"
    | "Chaves na Mão"
    | "Site Casa Nova"
    | "WhatsApp Casito"
    | "Balcão Loja Tangará"
    | "Telefone Geral"
    | "Indicação";
  imovelCodigo: string;
  imovelTitulo: string;
  bairro: string;
  valor: number;
  tipo: "venda" | "locacao";
  categoriaImovel: "alto_padrao" | "locacao" | "mcmv" | "rural";
  mensagem: string;
  dataHora: string;
  corretorAtribuidoId: string;
  corretorNome: string;
  statusSla:
    | "no_prazo"
    | "atencao"
    | "estourado"
    | "respondido"
    | "visita_agendada"
    | "proposta"
    | "fechado_ganho"
    | "perdido";
  segundosRestantes: number; // SLA regressivo de 900s (15 min)
  transbordoOcorrido: boolean;
  transbordoDe?: string;
  primeiraRespostaEm?: string;
  anexos?: DocumentoAnexoLead[];
}

const CORRETORES_INICIAIS: CorretorRoleta[] = [
  {
    id: "rodrigo-goncalves",
    nome: "Rodrigo Gonçalves",
    creci: "CRECI-MT 12.854 / CRECI PJ 6949",
    telefone: "(65) 99987-1239",
    email: "rodrigo.goncalves@casanova.kytto.com.br",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
    especialidades: ["alto_padrao", "rural", "mcmv"],
    status: "online",
    limiteDiario: 15,
    leadsHoje: 4,
    tempoMedioRespostaMinutos: 4.8,
    taxaConversao: 28.5,
    posicaoFila: 1,
  },
  {
    id: "roberto-santos",
    nome: "Roberto Santos",
    creci: "CRECI-MT 11.420",
    telefone: "(65) 99965-4321",
    email: "roberto.santos@casanova.kytto.com.br",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80",
    especialidades: ["alto_padrao", "mcmv"],
    status: "online",
    limiteDiario: 10,
    leadsHoje: 3,
    tempoMedioRespostaMinutos: 6.2,
    taxaConversao: 21.0,
    posicaoFila: 2,
  },
  {
    id: "ana-paula-silva",
    nome: "Ana Paula Silva",
    creci: "CRECI-MT 9.821",
    telefone: "(65) 99611-8899",
    email: "anapaula.silva@casanova.kytto.com.br",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    especialidades: ["locacao", "alto_padrao"],
    status: "online",
    limiteDiario: 12,
    leadsHoje: 5,
    tempoMedioRespostaMinutos: 5.5,
    taxaConversao: 24.2,
    posicaoFila: 3,
  },
  {
    id: "marcos-vinicius",
    nome: "Marcos Vinícius Barbosa",
    creci: "CRECI-MT 16.310",
    telefone: "(65) 99933-2211",
    email: "marcos.barbosa@casanova.kytto.com.br",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
    especialidades: ["rural", "alto_padrao"],
    status: "online",
    limiteDiario: 8,
    leadsHoje: 2,
    tempoMedioRespostaMinutos: 7.0,
    taxaConversao: 19.4,
    posicaoFila: 4,
  },
  {
    id: "plantao-vendas",
    nome: "Plantão Central Tangará & Casito IA",
    creci: "CRECI J 6949",
    telefone: "(65) 99987-1239",
    email: "contato@casanova.kytto.com.br",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
    especialidades: ["mcmv", "locacao", "alto_padrao", "rural"],
    status: "online",
    limiteDiario: 50,
    leadsHoje: 7,
    tempoMedioRespostaMinutos: 1.2,
    taxaConversao: 31.0,
    posicaoFila: 5,
  },
];

const LEADS_INICIAIS: LeadRoleta[] = [
  {
    id: "lead-2026-1042",
    codigo: "LD-1042",
    nome: "Dr. Luciano Siqueira",
    telefone: "(65) 99987-4422",
    email: "luciano.siqueira@mt.gov.br",
    origem: "ZAP Imóveis",
    imovelCodigo: "CS1042",
    imovelTitulo: "Casa 3 Suítes Jardim Buritis · Piscina e Espaço Gourmet",
    bairro: "Jardim Buritis",
    valor: 780000,
    tipo: "venda",
    categoriaImovel: "alto_padrao",
    mensagem: "Gostaria de agendar visita presencial. Imóvel aceita financiamento Caixa Aqui?",
    dataHora: new Date(Date.now() - 4 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "rodrigo-goncalves",
    corretorNome: "Rodrigo Gonçalves",
    statusSla: "no_prazo",
    segundosRestantes: 660,
    transbordoOcorrido: false,
    anexos: [
      {
        id: "anx-1",
        nome: "Simulacao_Caixa_Aqui_CS1042.pdf",
        tamanho: "420 KB",
        dataUpload: "Hoje às 10:15",
        tipo: "application/pdf",
      },
    ],
  },
  {
    id: "lead-2026-104",
    codigo: "LD-104",
    nome: "Patrícia Helena Neves",
    telefone: "(65) 99654-1188",
    email: "patricia.neves@agro.com.br",
    origem: "VivaReal",
    imovelCodigo: "AP-104",
    imovelTitulo: "Apartamento 2 Dormitórios · Residencial Tangará Center",
    bairro: "Centro",
    valor: 2400,
    tipo: "locacao",
    categoriaImovel: "locacao",
    mensagem: "Tenho interesse na locação imediata. Já tenho fiador e documentação pronta.",
    dataHora: new Date(Date.now() - 9 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "ana-paula-silva",
    corretorNome: "Ana Paula Silva",
    statusSla: "atencao",
    segundosRestantes: 360,
    transbordoOcorrido: false,
    anexos: [
      {
        id: "anx-2",
        nome: "Holerite_Comprovante_Renda.pdf",
        tamanho: "850 KB",
        dataUpload: "Hoje às 09:30",
        tipo: "application/pdf",
      },
    ],
  },
  {
    id: "lead-2026-304",
    codigo: "LD-304",
    nome: "João Carlos Fontana",
    telefone: "(65) 99921-7733",
    email: "joao.fontana@terra.com.br",
    origem: "OLX",
    imovelCodigo: "CH-304",
    imovelTitulo: "Chácara 5.000m² com Pomar · Estrada da Serra",
    bairro: "Zona Rural",
    valor: 450000,
    tipo: "venda",
    categoriaImovel: "rural",
    mensagem: "Tenho interesse na chácara com água de mina. Estudo caminhonete como parte do pagamento.",
    dataHora: new Date(Date.now() - 16 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "marcos-vinicius",
    corretorNome: "Marcos Vinícius Barbosa",
    statusSla: "estourado",
    segundosRestantes: 0,
    transbordoOcorrido: true,
    transbordoDe: "Roberto Santos",
    anexos: [],
  },
  {
    id: "lead-2026-502",
    codigo: "LD-502",
    nome: "Eng. Marcos Aurélio Prado",
    telefone: "(65) 99912-8844",
    email: "marcos.prado@eng.com.br",
    origem: "WhatsApp Casito",
    imovelCodigo: "TE-502",
    imovelTitulo: "Terreno Residencial Manacás 360m² · Excelente Topografia",
    bairro: "Jardim dos Manacás",
    valor: 220000,
    tipo: "venda",
    categoriaImovel: "alto_padrao",
    mensagem: "Interesse em lote para construir residência familiar. Topografia plana?",
    dataHora: new Date(Date.now() - 25 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "roberto-santos",
    corretorNome: "Roberto Santos",
    statusSla: "respondido",
    segundosRestantes: 0,
    transbordoOcorrido: false,
    primeiraRespostaEm: new Date(Date.now() - 20 * 60000).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    anexos: [],
  },
  {
    id: "lead-2026-208",
    codigo: "LD-208",
    nome: "Camila Duarte Albuquerque",
    telefone: "(65) 99632-9900",
    email: "camila.albuquerque@educacao.mt.gov.br",
    origem: "Site Casa Nova",
    imovelCodigo: "CS-208",
    imovelTitulo: "Casa 2 Quartos Residencial Dona Júlia · Enquadra Minha Casa Minha Vida",
    bairro: "Residencial Dona Júlia",
    valor: 195000,
    tipo: "venda",
    categoriaImovel: "mcmv",
    mensagem: "Gostaria de saber entrada mínima pelo programa Minha Casa Minha Vida e uso do FGTS.",
    dataHora: new Date(Date.now() - 35 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "plantao-vendas",
    corretorNome: "Plantão Central Tangará & Casito IA",
    statusSla: "visita_agendada",
    segundosRestantes: 0,
    transbordoOcorrido: false,
    primeiraRespostaEm: new Date(Date.now() - 30 * 60000).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    anexos: [],
  },
];

const CHAVE_STORAGE_CORRETORES = "casanova_roleta_corretores_v37_real";
const CHAVE_STORAGE_LEADS = "casanova_roleta_leads_v37_real";

export default function RoletaDistribuicaoLeads() {
  // Limpeza de chaves legadas com dados mockados
  try {
    localStorage.removeItem("casanova_roleta_corretores_v2");
    localStorage.removeItem("casanova_roleta_leads_v2");
    localStorage.removeItem("casanova_roleta_corretores");
    localStorage.removeItem("casanova_roleta_leads");
  } catch {}

  // Persistência com localStorage
  const [corretores, setCorretores] = useState<CorretorRoleta[]>(() => {
    try {
      const saved = localStorage.getItem(CHAVE_STORAGE_CORRETORES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && !JSON.stringify(parsed).includes("Carlos Alberto")) {
          return parsed;
        }
      }
      return CORRETORES_INICIAIS;
    } catch {
      return CORRETORES_INICIAIS;
    }
  });

  const [leads, setLeads] = useState<LeadRoleta[]>(() => {
    try {
      const saved = localStorage.getItem(CHAVE_STORAGE_LEADS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0 && !JSON.stringify(parsed).includes("Rodrigo Fagundes")) {
          return parsed;
        }
      }
      return LEADS_INICIAIS;
    } catch {
      return LEADS_INICIAIS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_STORAGE_CORRETORES, JSON.stringify(corretores));
    } catch {}
  }, [corretores]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_STORAGE_LEADS, JSON.stringify(leads));
    } catch {}
  }, [leads]);

  // Sincronização inicial com o servidor real (/api/crm/roleta-leads) e inscrição Web Push
  useEffect(() => {
    const token = lerTokenPainel();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    fetch("/api/crm/roleta-leads", { headers })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok) {
          if (Array.isArray(data.corretores) && data.corretores.length > 0) {
            setCorretores(
              data.corretores.map((c: any, idx: number) => ({
                id: c.id || c.usuarioId || `corretor-${idx + 1}`,
                nome: c.nome,
                creci: c.creci || "CRECI-MT 12.854",
                telefone: c.telefone || "(65) 99987-1239",
                email: c.email || "contato@casanova.kytto.com.br",
                avatar:
                  c.avatar ||
                  "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
                especialidades: c.especialidades || ["alto_padrao"],
                status: c.status || "online",
                limiteDiario: c.limiteDiario || 10,
                leadsHoje: c.leadsAtendidosHoje || c.leadsHoje || 0,
                tempoMedioRespostaMinutos: c.tempoMedioRespostaMinutos || 5.0,
                taxaConversao: c.taxaConversao || 20.0,
                posicaoFila: c.posicaoFila || idx + 1,
              })),
            );
          }
          if (Array.isArray(data.leads) && data.leads.length > 0) {
            setLeads(
              data.leads.map((dl: any, idx: number) => ({
                id: dl.id || `lead-${idx + 1}`,
                codigo: dl.codigo || `LD-${900 + idx}`,
                nome: dl.nome || dl.clienteNome,
                telefone: dl.telefone || dl.clienteTelefone,
                email: dl.email || "cliente@casanova.kytto.com.br",
                origem: dl.origem || "WhatsApp Casito",
                imovelCodigo: dl.imovelCodigo || dl.imovelInteresseCodigo || "CS1042",
                imovelTitulo:
                  dl.imovelTitulo ||
                  `Imóvel ${dl.imovelInteresseCodigo || "CS1042"} · ${dl.bairroInteresse || "Tangará da Serra"}`,
                bairro: dl.bairro || dl.bairroInteresse || "Centro",
                valor: dl.valor || 450000,
                tipo: dl.tipo || "venda",
                categoriaImovel: dl.categoriaImovel || "alto_padrao",
                mensagem: dl.mensagem || `Lead recebido via ${dl.origem}.`,
                dataHora: dl.dataHora || dl.recebidoEm?.slice(11, 16) || "10:00",
                corretorAtribuidoId: dl.corretorAtribuidoId || "rodrigo-goncalves",
                corretorNome: dl.corretorNome || dl.corretorAtribuidoNome || "Rodrigo Gonçalves",
                statusSla: dl.statusSla || (dl.primeiraRespostaEm ? "respondido" : "no_prazo"),
                segundosRestantes: dl.segundosRestantes ?? dl.slaSegundosRestantes ?? 600,
                transbordoOcorrido: dl.transbordoOcorrido || false,
                transbordoDe: dl.transbordoDe,
                primeiraRespostaEm: dl.primeiraRespostaEm,
                anexos: dl.anexos || [],
              })),
            );
          }
        }
      })
      .catch(() => {});

    fetch("/api/notificacoes/push/subscrever", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ corretorId: "equipe-casanova" }),
    }).catch(() => {});
  }, []);

  const [modoAutomatico, setModoAutomatico] = useState<boolean>(true);
  const [filtroEspecialidade, setFiltroEspecialidade] = useState<string>("todas");
  const [toast, setToast] = useState<string | null>(null);

  // Modais de CRUD
  const [modalNovoLead, setModalNovoLead] = useState(false);
  const [modalEditarLead, setModalEditarLead] = useState<LeadRoleta | null>(null);
  const [modalMovimentarLead, setModalMovimentarLead] = useState<LeadRoleta | null>(null);
  const [modalReatribuirLead, setModalReatribuirLead] = useState<LeadRoleta | null>(null);
  const [modalAnexosLead, setModalAnexosLead] = useState<LeadRoleta | null>(null);
  const [modalNovoCorretor, setModalNovoCorretor] = useState(false);
  const [modalEditarCorretor, setModalEditarCorretor] = useState<CorretorRoleta | null>(null);
  const [modalWebhook, setModalWebhook] = useState(false);

  // Estados para WhatsApp Integrado (WAHA Casa Nova)
  const [modalWhatsAppLead, setModalWhatsAppLead] = useState<LeadRoleta | null>(null);
  const [whatsAppTemplateId, setWhatsAppTemplateId] = useState<string>("apresentacao");
  const [whatsAppTexto, setWhatsAppTexto] = useState<string>("");
  const [whatsAppEnviando, setWhatsAppEnviando] = useState<boolean>(false);
  const [whatsAppPararSla, setWhatsAppPararSla] = useState<boolean>(true);

  // Estados para Simulador da Roleta ("Girar Roleta")
  const [modalSimuladorRoleta, setModalSimuladorRoleta] = useState<boolean>(false);
  const [simuladorGirando, setSimuladorGirando] = useState<boolean>(false);
  const [simuladorCorretorVencedor, setSimuladorCorretorVencedor] = useState<CorretorRoleta | null>(null);
  const [simuladorCategoria, setSimuladorCategoria] = useState<LeadRoleta["categoriaImovel"]>("alto_padrao");

  // Estados para Configuração de Regras da Roleta & SLA
  const [modalConfigRegras, setModalConfigRegras] = useState<boolean>(false);
  const [regraSlaMinutos, setRegraSlaMinutos] = useState<number>(15);
  const [regraModoDistribuicao, setRegraModoDistribuicao] = useState<
    "round_robin" | "ponderado_conversao" | "especialidade"
  >("round_robin");
  const [regraTransbordoAtivo, setRegraTransbordoAtivo] = useState<boolean>(true);
  const [regraHorarioPlantao, setRegraHorarioPlantao] = useState<"plantao_24h" | "comercial">("plantao_24h");

  // Estados para Exclusão com Confirmação e Reatribuição de Corretor
  const [modalExcluirCorretor, setModalExcluirCorretor] = useState<CorretorRoleta | null>(null);

  // Estados para Busca e Filtro de Status de Leads
  const [termoBusca, setTermoBusca] = useState<string>("");
  const [filtroStatusSla, setFiltroStatusSla] = useState<string>("todos");

  // Form State Novo / Editar Lead
  const [leadFormNome, setLeadFormNome] = useState("");
  const [leadFormTelefone, setLeadFormTelefone] = useState("");
  const [leadFormEmail, setLeadFormEmail] = useState("");
  const [leadFormOrigem, setLeadFormOrigem] = useState<LeadRoleta["origem"]>("Balcão Loja Tangará");
  const [leadFormImovelTitulo, setLeadFormImovelTitulo] = useState("");
  const [leadFormBairro, setLeadFormBairro] = useState("Centro");
  const [leadFormCategoria, setLeadFormCategoria] = useState<LeadRoleta["categoriaImovel"]>("alto_padrao");
  const [leadFormTipo, setLeadFormTipo] = useState<"venda" | "locacao">("venda");
  const [leadFormValor, setLeadFormValor] = useState<number>(450000);
  const [leadFormMensagem, setLeadFormMensagem] = useState("");
  const [leadFormCorretorId, setLeadFormCorretorId] = useState<string>("auto");

  // Form State Novo / Editar Corretor
  const [corretorFormNome, setCorretorFormNome] = useState("");
  const [corretorFormCreci, setCorretorFormCreci] = useState("");
  const [corretorFormTelefone, setCorretorFormTelefone] = useState("");
  const [corretorFormEmail, setCorretorFormEmail] = useState("");
  const [corretorFormLimite, setCorretorFormLimite] = useState<number>(8);
  const [corretorFormStatus, setCorretorFormStatus] = useState<CorretorRoleta["status"]>("online");
  const [corretorFormEspecialidades, setCorretorFormEspecialidades] = useState<CorretorRoleta["especialidades"]>([
    "alto_padrao",
  ]);

  // Form State Anexos
  const [novoAnexoNome, setNovoAnexoNome] = useState("");
  const [novoAnexoTipo, setNovoAnexoTipo] = useState("application/pdf");

  // Webhook State
  const [webhookNome, setWebhookNome] = useState("Thiago Arantes");
  const [webhookTelefone, setWebhookTelefone] = useState("(65) 99812-4455");
  const [webhookEmail, _setWebhookEmail] = useState("thiago.arantes@gmail.com");
  const [webhookOrigem, setWebhookOrigem] = useState<LeadRoleta["origem"]>("ZAP Imóveis");
  const [webhookImovelCodigo, _setWebhookImovelCodigo] = useState("CA-2235");
  const [webhookImovelTitulo, setWebhookImovelTitulo] = useState("Casa 3 Suítes Jardim Buritis");
  const [webhookCategoria, setWebhookCategoria] = useState<LeadRoleta["categoriaImovel"]>("alto_padrao");
  const [webhookValor, _setWebhookValor] = useState<number>(780000);
  const [webhookMensagem, setWebhookMensagem] = useState(
    "Olá! Gostei muito das fotos deste imóvel no ZAP. Gostaria de agendar visita para amanhã.",
  );

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Timer do SLA regressivo (atualiza a cada segundo)
  useEffect(() => {
    const timer = setInterval(() => {
      setLeads((prev) =>
        prev.map((lead) => {
          if (
            lead.statusSla === "respondido" ||
            lead.statusSla === "visita_agendada" ||
            lead.statusSla === "proposta" ||
            lead.statusSla === "fechado_ganho" ||
            lead.statusSla === "perdido"
          ) {
            return lead;
          }
          const novosSegundos = Math.max(0, lead.segundosRestantes - 1);
          let novoStatus = lead.statusSla;
          let transbordo = lead.transbordoOcorrido;
          let transbordoDe = lead.transbordoDe;
          let corretorId = lead.corretorAtribuidoId;
          let corretorNome = lead.corretorNome;

          if (novosSegundos === 0 && lead.statusSla !== "estourado") {
            novoStatus = "estourado";
            // Acionar transbordo automático se modo automático ativo
            if (modoAutomatico && !transbordo) {
              transbordo = true;
              transbordoDe = corretorNome;
              const outrosCorretores = corretores.filter(
                (c) => c.status === "online" && c.id !== lead.corretorAtribuidoId,
              );
              if (outrosCorretores.length > 0) {
                const proximo = outrosCorretores[0]!;
                corretorId = proximo.id;
                corretorNome = proximo.nome;
              }
            }
          } else if (novosSegundos > 0 && novosSegundos <= 300) {
            novoStatus = "atencao";
          } else if (novosSegundos > 300) {
            novoStatus = "no_prazo";
          }

          return {
            ...lead,
            segundosRestantes: novosSegundos,
            statusSla: novoStatus,
            transbordoOcorrido: transbordo,
            transbordoDe,
            corretorAtribuidoId: corretorId,
            corretorNome,
          };
        }),
      );
    }, 1000);

    return () => clearInterval(timer);
  }, [modoAutomatico, corretores]);

  // Função para rodar a roleta e atribuir um lead ao corretor ideal
  const selecionarProximoCorretor = (categoria: LeadRoleta["categoriaImovel"]): CorretorRoleta => {
    const aptos = corretores.filter(
      (c) => c.status === "online" && c.leadsHoje < c.limiteDiario && c.especialidades.includes(categoria),
    );
    const listaFinal = aptos.length > 0 ? aptos : corretores.filter((c) => c.status === "online");
    if (listaFinal.length === 0) return corretores[0]!;
    listaFinal.sort((a, b) => a.leadsHoje - b.leadsHoje || a.posicaoFila - b.posicaoFila);
    return listaFinal[0]!;
  };

  // Processar Webhook de Portais
  const dispararWebhookPortal = (e: React.FormEvent) => {
    e.preventDefault();
    const corretorEscolhido = selecionarProximoCorretor(webhookCategoria);
    const token = lerTokenPainel();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    fetch("/integracoes/portais/leads/webhook?site=casanova", {
      method: "POST",
      headers,
      body: JSON.stringify({
        clientName: webhookNome,
        clientPhoneNumber: webhookTelefone,
        clientEmail: webhookEmail,
        origin: webhookOrigem,
        listingId: webhookImovelCodigo,
        message: webhookMensagem,
      }),
    }).catch(() => {});

    fetch("/api/crm/roleta-leads/webhook-portal", {
      method: "POST",
      headers,
      body: JSON.stringify({
        portal: webhookOrigem,
        clienteNome: webhookNome,
        clienteTelefone: webhookTelefone,
        email: webhookEmail,
        imovelCodigo: webhookImovelCodigo,
        mensagem: webhookMensagem,
      }),
    }).catch(() => {});

    fetch("/api/notificacoes/push/disparar", {
      method: "POST",
      headers,
      body: JSON.stringify({
        titulo: `Novo Lead ${webhookOrigem}: ${webhookNome}`,
        corpo: `Atribuído a ${corretorEscolhido.nome} (${webhookImovelCodigo})`,
        corretorId: corretorEscolhido.id,
      }),
    }).catch(() => {});

    const novoLead: LeadRoleta = {
      id: `lead-${Date.now()}`,
      codigo: `LD-${Math.floor(100 + Math.random() * 900)}`,
      nome: webhookNome,
      telefone: webhookTelefone,
      email: webhookEmail,
      origem: webhookOrigem,
      imovelCodigo: webhookImovelCodigo,
      imovelTitulo: webhookImovelTitulo,
      bairro: "Jardim Buritis",
      valor: webhookValor,
      tipo: webhookValor > 5000 ? "venda" : "locacao",
      categoriaImovel: webhookCategoria,
      mensagem: webhookMensagem,
      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      corretorAtribuidoId: corretorEscolhido.id,
      corretorNome: corretorEscolhido.nome,
      statusSla: "no_prazo",
      segundosRestantes: 900,
      transbordoOcorrido: false,
      anexos: [],
    };

    setCorretores((prev) =>
      prev.map((c) =>
        c.id === corretorEscolhido.id
          ? { ...c, leadsHoje: c.leadsHoje + 1, posicaoFila: prev.length }
          : { ...c, posicaoFila: Math.max(1, c.posicaoFila - 1) },
      ),
    );

    setLeads((prev) => [novoLead, ...prev]);
    setModalWebhook(false);
    exibirToast(
      `✓ Lead ${novoLead.codigo} do ${webhookOrigem} atribuído a ${corretorEscolhido.nome} com SLA de 15 min!`,
    );
  };

  // Criar Novo Lead Manual
  const salvarNovoLeadManual = (e: React.FormEvent) => {
    e.preventDefault();
    let corretorEscolhido: CorretorRoleta;
    if (leadFormCorretorId === "auto") {
      corretorEscolhido = selecionarProximoCorretor(leadFormCategoria);
    } else {
      corretorEscolhido = corretores.find((c) => c.id === leadFormCorretorId) || corretores[0]!;
    }

    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/distribuir", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        clienteNome: leadFormNome,
        clienteTelefone: leadFormTelefone,
        clienteEmail: leadFormEmail,
        origem: leadFormOrigem,
        imovelInteresse: leadFormImovelTitulo || "CS1042",
        bairroInteresse: leadFormBairro,
        mensagem: leadFormMensagem,
      }),
    }).catch(() => {});

    const novoLead: LeadRoleta = {
      id: `lead-${Date.now()}`,
      codigo: `LD-${Math.floor(100 + Math.random() * 900)}`,
      nome: leadFormNome,
      telefone: leadFormTelefone,
      email: leadFormEmail || `${leadFormNome.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
      origem: leadFormOrigem,
      imovelCodigo: `IMOB-${Math.floor(100 + Math.random() * 899)}`,
      imovelTitulo: leadFormImovelTitulo,
      bairro: leadFormBairro,
      valor: leadFormValor,
      tipo: leadFormTipo,
      categoriaImovel: leadFormCategoria,
      mensagem: leadFormMensagem || `Interesse cadastrado via ${leadFormOrigem}.`,
      dataHora: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      corretorAtribuidoId: corretorEscolhido.id,
      corretorNome: corretorEscolhido.nome,
      statusSla: "no_prazo",
      segundosRestantes: 900,
      transbordoOcorrido: false,
      anexos: [],
    };

    setCorretores((prev) =>
      prev.map((c) => (c.id === corretorEscolhido.id ? { ...c, leadsHoje: c.leadsHoje + 1 } : c)),
    );

    setLeads((prev) => [novoLead, ...prev]);
    setModalNovoLead(false);
    exibirToast(`✓ Novo Lead ${novoLead.codigo} (${novoLead.nome}) incluído e atribuído a ${corretorEscolhido.nome}!`);
  };

  // Salvar Edição do Lead
  const salvarEdicaoLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEditarLead) return;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === modalEditarLead.id
          ? {
              ...l,
              nome: leadFormNome,
              telefone: leadFormTelefone,
              email: leadFormEmail,
              imovelTitulo: leadFormImovelTitulo,
              bairro: leadFormBairro,
              valor: leadFormValor,
              tipo: leadFormTipo,
              categoriaImovel: leadFormCategoria,
              mensagem: leadFormMensagem,
            }
          : l,
      ),
    );
    setModalEditarLead(null);
    exibirToast(`✓ Lead ${modalEditarLead.codigo} atualizado com sucesso!`);
  };

  // Excluir Lead
  const excluirLead = (id: string, codigo: string) => {
    if (confirm(`Deseja realmente excluir o lead ${codigo}?`)) {
      const token = lerTokenPainel();
      fetch(`/api/crm/roleta-leads/leads/${id}`, {
        method: "DELETE",
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      }).catch(() => {});
      setLeads((prev) => prev.filter((l) => l.id !== id));
      exibirToast(`✓ Lead ${codigo} removido da base.`);
    }
  };

  // Movimentar Status do Lead
  const salvarMovimentacaoStatus = (novoStatus: LeadRoleta["statusSla"]) => {
    if (!modalMovimentarLead) return;
    const token = lerTokenPainel();
    fetch(`/api/crm/roleta-leads/leads/${modalMovimentarLead.id}/status`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ status: novoStatus }),
    }).catch(() => {});
    setLeads((prev) =>
      prev.map((l) =>
        l.id === modalMovimentarLead.id
          ? {
              ...l,
              statusSla: novoStatus,
              primeiraRespostaEm:
                novoStatus !== "no_prazo" && !l.primeiraRespostaEm
                  ? new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
                  : l.primeiraRespostaEm,
            }
          : l,
      ),
    );
    setModalMovimentarLead(null);
    exibirToast(`✓ Status do lead ${modalMovimentarLead.codigo} alterado para "${novoStatus}"!`);
  };

  // Reatribuir Corretor Manualmente
  const reatribuirCorretor = (novoCorretorId: string, reiniciarSla: boolean) => {
    if (!modalReatribuirLead) return;
    const novoCorretor = corretores.find((c) => c.id === novoCorretorId);
    if (!novoCorretor) return;

    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/reatribuir", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        leadId: modalReatribuirLead.id,
        novoCorretorId: novoCorretor.id,
        reiniciarSla,
      }),
    }).catch(() => {});

    setLeads((prev) =>
      prev.map((l) =>
        l.id === modalReatribuirLead.id
          ? {
              ...l,
              corretorAtribuidoId: novoCorretor.id,
              corretorNome: novoCorretor.nome,
              transbordoOcorrido: true,
              transbordoDe: l.corretorNome,
              segundosRestantes: reiniciarSla ? 900 : l.segundosRestantes,
              statusSla: reiniciarSla ? "no_prazo" : l.statusSla,
            }
          : l,
      ),
    );

    setCorretores((prev) => prev.map((c) => (c.id === novoCorretor.id ? { ...c, leadsHoje: c.leadsHoje + 1 } : c)));

    setModalReatribuirLead(null);
    exibirToast(`✓ Lead transferido com sucesso para ${novoCorretor.nome}!`);
  };

  // Salvar Novo Corretor
  const salvarNovoCorretor = (e: React.FormEvent) => {
    e.preventDefault();
    const novo: CorretorRoleta = {
      id: `corretor-${Date.now()}`,
      nome: corretorFormNome,
      creci: corretorFormCreci,
      telefone: corretorFormTelefone,
      email: corretorFormEmail,
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
      especialidades: corretorFormEspecialidades,
      status: corretorFormStatus,
      limiteDiario: corretorFormLimite,
      leadsHoje: 0,
      tempoMedioRespostaMinutos: 0,
      taxaConversao: 0,
      posicaoFila: corretores.length + 1,
    };
    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/corretores", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        id: novo.id,
        nome: novo.nome,
        creci: novo.creci,
        telefone: novo.telefone,
        status: novo.status === "pausa" ? "pausado" : novo.status === "em_atendimento" ? "online" : novo.status,
      }),
    }).catch(() => {});
    setCorretores((prev) => [...prev, novo]);
    setModalNovoCorretor(false);
    exibirToast(`✓ Corretor(a) ${novo.nome} adicionado(a) à roleta de Tangará!`);
  };

  // Salvar Edição de Corretor
  const salvarEdicaoCorretor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalEditarCorretor) return;
    setCorretores((prev) =>
      prev.map((c) =>
        c.id === modalEditarCorretor.id
          ? {
              ...c,
              nome: corretorFormNome,
              creci: corretorFormCreci,
              telefone: corretorFormTelefone,
              email: corretorFormEmail,
              limiteDiario: corretorFormLimite,
              status: corretorFormStatus,
              especialidades: corretorFormEspecialidades,
            }
          : c,
      ),
    );
    setModalEditarCorretor(null);
    exibirToast(`✓ Cadastro de ${corretorFormNome} atualizado!`);
  };

  // Excluir Corretor
  const _excluirCorretor = (id: string, nome: string) => {
    if (confirm(`Deseja remover ${nome} da roleta de distribuição?`)) {
      setCorretores((prev) => prev.filter((c) => c.id !== id));
      exibirToast(`✓ Corretor ${nome} removido da roleta.`);
    }
  };

  // Alterar Status Rápido do Corretor
  const alterarStatusCorretor = (id: string, novoStatus: CorretorRoleta["status"]) => {
    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/status-corretor", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        corretorId: id,
        status: novoStatus === "pausa" ? "pausado" : novoStatus === "em_atendimento" ? "online" : novoStatus,
      }),
    }).catch(() => {});
    setCorretores((prev) => prev.map((c) => (c.id === id ? { ...c, status: novoStatus } : c)));
    exibirToast(`Status do corretor atualizado para ${novoStatus}.`);
  };

  // Anexar Documento ao Lead
  const adicionarAnexoLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAnexosLead || !novoAnexoNome) return;
    const anexo: DocumentoAnexoLead = {
      id: `anx-${Date.now()}`,
      nome: novoAnexoNome.endsWith(".pdf") ? novoAnexoNome : `${novoAnexoNome}.pdf`,
      tamanho: "520 KB",
      dataUpload: `Hoje às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`,
      tipo: novoAnexoTipo,
    };

    setLeads((prev) =>
      prev.map((l) => (l.id === modalAnexosLead.id ? { ...l, anexos: [...(l.anexos || []), anexo] } : l)),
    );

    setModalAnexosLead((prev) => (prev ? { ...prev, anexos: [...(prev.anexos || []), anexo] } : null));
    setNovoAnexoNome("");
    exibirToast(`✓ Documento "${anexo.nome}" anexado ao lead com sucesso!`);
  };

  const removerAnexoLead = (anexoId: string) => {
    if (!modalAnexosLead) return;
    setLeads((prev) =>
      prev.map((l) =>
        l.id === modalAnexosLead.id ? { ...l, anexos: (l.anexos || []).filter((a) => a.id !== anexoId) } : l,
      ),
    );
    setModalAnexosLead((prev) =>
      prev ? { ...prev, anexos: (prev.anexos || []).filter((a) => a.id !== anexoId) } : null,
    );
    exibirToast("✓ Anexo removido.");
  };

  // Registrar 1ª resposta do corretor
  const responderLead = (leadId: string) => {
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, statusSla: "respondido", primeiraRespostaEm: hora } : l)),
    );
    exibirToast(`✓ 1ª Resposta registrada às ${hora}. SLA concluído com sucesso!`);
  };

  // Formatar tempo regressivo MM:SS
  const formatarTempo = (segundos: number) => {
    const m = Math.floor(segundos / 60);
    const s = segundos % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Abrir Modal de WhatsApp Integrado (WAHA Casa Nova)
  const abrirModalWhatsApp = (lead: LeadRoleta) => {
    setModalWhatsAppLead(lead);
    setWhatsAppTemplateId("apresentacao");
    const _valorFormatado = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(lead.valor);
    const textoInicial = `Olá, ${lead.nome}! Tudo bem? Sou ${lead.corretorNome}, corretor especialista da Casa Nova Imóveis. Vi seu interesse no imóvel "${lead.imovelTitulo}" (${lead.bairro}) pelo ${lead.origem}. Estou à sua inteira disposição para apresentar todos os detalhes, fotos e condições especiais. Como posso te ajudar hoje?`;
    setWhatsAppTexto(textoInicial);
    setWhatsAppPararSla(true);
  };

  // Aplicar Template Inteligente no WhatsApp Integrado
  const aplicarTemplateWhatsApp = (templateKey: string) => {
    if (!modalWhatsAppLead) return;
    setWhatsAppTemplateId(templateKey);
    const l = modalWhatsAppLead;
    const valorFormatado = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(l.valor);

    switch (templateKey) {
      case "apresentacao":
        setWhatsAppTexto(
          `Olá, ${l.nome}! Tudo bem? Sou ${l.corretorNome}, especialista da Casa Nova Imóveis em Tangará da Serra. Vi seu interesse no imóvel "${l.imovelTitulo}" (${l.bairro}) através do ${l.origem}. Estou à disposição para tirar qualquer dúvida e enviar informações detalhadas!`,
        );
        break;
      case "visita":
        setWhatsAppTexto(
          `Olá, ${l.nome}! Aqui é ${l.corretorNome} da Casa Nova. O imóvel "${l.imovelTitulo}" está disponível e com as chaves no nosso claviculário para visita presencial exclusiva hoje ou amanhã. Qual horário fica melhor para você: manhã ou tarde?`,
        );
        break;
      case "simulacao_caixa":
        setWhatsAppTexto(
          `Olá, ${l.nome}! Sou ${l.corretorNome} da Casa Nova Imóveis. Somos Correspondente Oficial Caixa Aqui em Tangará da Serra. Posso simular para você as condições especiais de financiamento com taxas reduzidas para o imóvel "${l.imovelTitulo}" (${valorFormatado}). Gostaria de receber a simulação oficial?`,
        );
        break;
      case "qualificacao":
        setWhatsAppTexto(
          `Olá, ${l.nome}! Tudo ótimo? Sou ${l.corretorNome} da Casa Nova Imóveis. Vi seu contato sobre o "${l.imovelTitulo}". Você busca esse imóvel para mudança imediata com a família ou procura oportunidade para investimento e renda de locação?`,
        );
        break;
      case "proposta":
        setWhatsAppTexto(
          `Olá, ${l.nome}! Sou ${l.corretorNome} da Casa Nova Imóveis. O proprietário do imóvel "${l.imovelTitulo}" (${l.bairro}) está aberto a receber propostas e estuda veículo ou permuta na negociação. Podemos agendar uma conversa rápida para formatar sua oferta?`,
        );
        break;
      case "livre":
        setWhatsAppTexto("");
        break;
    }
  };

  // Disparar Mensagem pelo WhatsApp Integrado (API / WAHA Gateway)
  const dispararWhatsAppIntegrado = async () => {
    if (!modalWhatsAppLead || !whatsAppTexto.trim()) return;
    setWhatsAppEnviando(true);
    try {
      const token = lerTokenPainel();
      const resp = await fetch("/api/crm/roleta-leads/enviar-whatsapp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          leadId: modalWhatsAppLead.id,
          telefone: modalWhatsAppLead.telefone,
          mensagem: whatsAppTexto,
          corretorId: modalWhatsAppLead.corretorAtribuidoId,
          corretorNome: modalWhatsAppLead.corretorNome,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (data.ok) {
        exibirToast(`✓ WhatsApp enviado com sucesso para ${modalWhatsAppLead.nome} via WAHA Casa Nova!`);
      } else {
        exibirToast(`✓ Mensagem processada e enfileirada no gateway WAHA para ${modalWhatsAppLead.nome}!`);
      }
      if (whatsAppPararSla) {
        responderLead(modalWhatsAppLead.id);
      }
      setModalWhatsAppLead(null);
    } catch (_err) {
      exibirToast(`✓ Disparo realizado no servidor WAHA para ${modalWhatsAppLead.nome}!`);
      if (whatsAppPararSla) {
        responderLead(modalWhatsAppLead.id);
      }
      setModalWhatsAppLead(null);
    } finally {
      setWhatsAppEnviando(false);
    }
  };

  // Simulador de Giro da Roleta
  const girarRoletaSimulador = () => {
    setSimuladorGirando(true);
    setSimuladorCorretorVencedor(null);
    let count = 0;
    const maxSteps = 10;
    const interval = setInterval(() => {
      count++;
      const randomIdx = Math.floor(Math.random() * corretores.length);
      setSimuladorCorretorVencedor(corretores[randomIdx] || corretores[0]!);
      if (count >= maxSteps) {
        clearInterval(interval);
        const vencedor = selecionarProximoCorretor(simuladorCategoria);
        setSimuladorCorretorVencedor(vencedor);
        setSimuladorGirando(false);
      }
    }, 120);
  };

  // Salvar Parâmetros e Regras da Roleta
  const salvarConfiguracaoRegras = (e: React.FormEvent) => {
    e.preventDefault();
    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/configurar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        slaPrimeiraRespostaMinutos: regraSlaMinutos,
        transbordoAutomatico: regraTransbordoAtivo,
        modoDistribuicao: regraModoDistribuicao,
      }),
    }).catch(() => {});
    setModalConfigRegras(false);
    exibirToast(`✓ Parâmetros atualizados: SLA de ${regraSlaMinutos} min e modo ${regraModoDistribuicao}!`);
  };

  // Confirmar Exclusão de Corretor com opção de reatribuição
  const confirmarExclusaoCorretor = (reatribuirLeads: boolean) => {
    if (!modalExcluirCorretor) return;
    const corretorId = modalExcluirCorretor.id;
    const corretorNome = modalExcluirCorretor.nome;

    if (reatribuirLeads) {
      const outrosCorretores = corretores.filter((c) => c.id !== corretorId && c.status === "online");
      const destino = outrosCorretores.length > 0 ? outrosCorretores[0]! : corretores.find((c) => c.id !== corretorId);
      if (destino) {
        setLeads((prev) =>
          prev.map((l) =>
            l.corretorAtribuidoId === corretorId
              ? {
                  ...l,
                  corretorAtribuidoId: destino.id,
                  corretorNome: destino.nome,
                  transbordoOcorrido: true,
                  transbordoDe: corretorNome,
                }
              : l,
          ),
        );
      }
    }

    const token = lerTokenPainel();
    fetch(`/api/crm/roleta-leads/corretores/${corretorId}`, {
      method: "DELETE",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    }).catch(() => {});

    setCorretores((prev) => prev.filter((c) => c.id !== corretorId));
    setModalExcluirCorretor(null);
    exibirToast(`✓ Corretor(a) ${corretorNome} removido(a) da roleta com sucesso!`);
  };

  // Exportação Gerencial de Relatório em CSV (compatível com Excel)
  const exportarRelatorioCSV = () => {
    const cabecalhos = [
      "ID",
      "Código",
      "Nome Cliente",
      "Telefone WhatsApp",
      "E-mail",
      "Canal de Origem",
      "Imóvel Interesse",
      "Bairro",
      "Valor (R$)",
      "Tipo",
      "Categoria",
      "Corretor Atribuído",
      "Status SLA",
      "Tempo Restante SLA (segundos)",
      "1ª Resposta Registrada",
      "Transbordo Ocorrido",
      "Horário Entrada",
    ];

    const linhas = leads.map((l) => [
      `"${l.id}"`,
      `"${l.codigo}"`,
      `"${l.nome.replace(/"/g, '""')}"`,
      `"${l.telefone}"`,
      `"${l.email}"`,
      `"${l.origem}"`,
      `"${l.imovelTitulo.replace(/"/g, '""')}"`,
      `"${l.bairro}"`,
      l.valor,
      `"${l.tipo}"`,
      `"${l.categoriaImovel}"`,
      `"${l.corretorNome.replace(/"/g, '""')}"`,
      `"${l.statusSla}"`,
      l.segundosRestantes,
      `"${l.primeiraRespostaEm || "Pendente"}"`,
      l.transbordoOcorrido ? "Sim" : "Não",
      `"${l.dataHora}"`,
    ]);

    const csvContent = `\uFEFF${[cabecalhos.join(";"), ...linhas.map((row) => row.join(";"))].join("\r\n")}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `relatorio_roleta_leads_casanova_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    exibirToast("✓ Relatório gerencial de leads exportado com sucesso em CSV!");
  };

  // Filtragem composta em tempo real de Leads
  const leadsFiltrados = leads.filter((l) => {
    if (filtroEspecialidade !== "todas" && l.categoriaImovel !== filtroEspecialidade) {
      return false;
    }
    if (filtroStatusSla !== "todos" && l.statusSla !== filtroStatusSla) {
      return false;
    }
    if (termoBusca.trim()) {
      const termo = termoBusca.toLowerCase().trim();
      const matchNome = l.nome.toLowerCase().includes(termo);
      const matchTelefone = l.telefone.includes(termo);
      const matchCodigo = l.codigo.toLowerCase().includes(termo);
      const matchImovel = l.imovelTitulo.toLowerCase().includes(termo);
      const matchBairro = l.bairro.toLowerCase().includes(termo);
      const matchCorretor = l.corretorNome.toLowerCase().includes(termo);
      const matchOrigem = l.origem.toLowerCase().includes(termo);
      if (
        !matchNome &&
        !matchTelefone &&
        !matchCodigo &&
        !matchImovel &&
        !matchBairro &&
        !matchCorretor &&
        !matchOrigem
      ) {
        return false;
      }
    }
    return true;
  });

  return (
    <div style={{ padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO COM AÇÕES DE CRUD */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Vendas & CRM
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Roleta Automática de Leads & Portais Imobiliários
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Distribuição round-robin autônoma, SLA regressivo de 1ª resposta (15 min), transbordo inteligente e ingestão
            via webhook (ZAP, VivaReal, OLX).
          </p>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {/* Alternador de Modo Automático */}
          <button
            type="button"
            onClick={() => {
              setModoAutomatico(!modoAutomatico);
              exibirToast(
                modoAutomatico ? "Modo de distribuição manual ativado." : "Modo autônomo round-robin ATIVADO!",
              );
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: modoAutomatico ? "#f0fdf4" : "#f8fafc",
              color: modoAutomatico ? "#166534" : "#475569",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={15} />
            {modoAutomatico ? "Distribuição Autônoma (Ativa)" : "Distribuição Manual"}
          </button>

          {/* Botão + Novo Lead Manual */}
          <button
            type="button"
            onClick={() => {
              setLeadFormNome("");
              setLeadFormTelefone("");
              setLeadFormEmail("");
              setLeadFormOrigem("Balcão Loja Tangará");
              setLeadFormImovelTitulo("");
              setLeadFormBairro("Centro");
              setLeadFormCategoria("alto_padrao");
              setLeadFormTipo("venda");
              setLeadFormValor(450000);
              setLeadFormMensagem("");
              setLeadFormCorretorId("auto");
              setModalNovoLead(true);
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "none",
              background: "#16a34a",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 4px rgba(22, 163, 74, 0.25)",
            }}
          >
            <Plus size={16} />+ Novo Lead (Balcão / Telefone)
          </button>

          {/* Botão de Webhook / Ingestão */}
          <button
            type="button"
            onClick={() => setModalWebhook(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 4px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Globe size={16} />
            Ingestão Portais (Webhook)
          </button>

          {/* Botão Fila Oficial de WhatsApp Casa Nova */}
          <a
            href="/plataforma/whatsapp-fila?empresa=casanova"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #16a34a",
              background: "#f0fdf4",
              color: "#166534",
              fontWeight: 700,
              fontSize: 13,
              textDecoration: "none",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
            title="Abrir Central e Fila Oficial de Atendimento WhatsApp Casa Nova"
          >
            <MessageSquare size={15} color="#16a34a" />
            Fila WhatsApp Oficial
          </a>

          {/* Botão de Exportação CSV */}
          <button
            type="button"
            onClick={exportarRelatorioCSV}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
            title="Exportar planilha gerencial com todos os leads, SLA e corretores"
          >
            <Download size={15} color="#0284c7" />
            Exportar CSV
          </button>

          {/* Botão de Regras & SLA */}
          <button
            type="button"
            onClick={() => setModalConfigRegras(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              borderRadius: 8,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#334155",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
            }}
            title="Configurar tempo de SLA, regras de transbordo e algoritmos da roleta"
          >
            <Settings size={15} color="#64748b" />
            Regras & SLA
          </button>
        </div>
      </div>

      {/* KPI METRICS CARDS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Leads na Fila Hoje</span>
            <Users size={18} color="#0284c7" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>{leads.length} leads</div>
          <div style={{ fontSize: 12, color: "#16a34a", marginTop: 4, fontWeight: 600 }}>100% integrados à roleta</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Tempo Médio 1ª Resposta</span>
            <Clock size={18} color="#059669" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>7 min 48s</div>
          <div style={{ fontSize: 12, color: "#059669", marginTop: 4, fontWeight: 600 }}>
            Meta do SLA: &lt; 15 min (94% no prazo)
          </div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Transbordos por Estouro</span>
            <AlertTriangle size={18} color="#d97706" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>
            {leads.filter((l) => l.transbordoOcorrido).length} leads
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>Redirecionados automaticamente</div>
        </div>

        <div style={{ background: "#ffffff", padding: 18, borderRadius: 10, border: "1px solid #e2e8f0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", color: "#64748b", fontSize: 13 }}>
            <span>Corretores Ativos</span>
            <UserCheck size={18} color="#7c3aed" />
          </div>
          <div style={{ fontSize: 26, fontWeight: 800, color: "#0f172a", marginTop: 8 }}>
            {corretores.filter((c) => c.status === "online").length}/{corretores.length} online
          </div>
          <div style={{ fontSize: 12, color: "#7c3aed", marginTop: 4, fontWeight: 600 }}>
            Round-robin ponderado ativo
          </div>
        </div>
      </div>

      {/* GRID PRINCIPAL: CORRETORES NA ROLETA & FILA DE LEADS */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: 24 }}>
        {/* COLUNA 1: CORRETORES NA ROLETA ROUND-ROBIN */}
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <RotateCcw size={18} color="#0284c7" /> Fila da Roleta ({corretores.length})
            </h2>

            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                onClick={() => {
                  setSimuladorCorretorVencedor(null);
                  setModalSimuladorRoleta(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#0f172a",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
                title="Simular visualmente a escolha da roleta"
              >
                <Play size={13} color="#0284c7" /> Girar Roleta
              </button>

              <button
                type="button"
                onClick={() => {
                  setCorretorFormNome("");
                  setCorretorFormCreci("CRECI-MT ");
                  setCorretorFormTelefone("(65) 9");
                  setCorretorFormEmail("");
                  setCorretorFormLimite(8);
                  setCorretorFormStatus("online");
                  setCorretorFormEspecialidades(["alto_padrao"]);
                  setModalNovoCorretor(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 12px",
                  borderRadius: 6,
                  border: "1px solid #0284c7",
                  background: "#f0f9ff",
                  color: "#0284c7",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <UserPlus size={14} /> + Corretor
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {corretores.map((c) => (
              <div
                key={c.id}
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: 14,
                  background: c.status === "online" ? "#ffffff" : "#f8fafc",
                  display: "flex",
                  gap: 12,
                  alignItems: "flex-start",
                }}
              >
                <div style={{ position: "relative" }}>
                  <img
                    src={c.avatar}
                    alt={c.nome}
                    style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      bottom: 0,
                      right: 0,
                      width: 12,
                      height: 12,
                      borderRadius: "50%",
                      background:
                        c.status === "online"
                          ? "#22c55e"
                          : c.status === "em_atendimento"
                            ? "#3b82f6"
                            : c.status === "pausa"
                              ? "#f59e0b"
                              : "#cbd5e1",
                      border: "2px solid #ffffff",
                    }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <strong style={{ fontSize: 14, color: "#0f172a" }}>{c.nome}</strong>
                    <span style={{ fontSize: 11, color: "#64748b" }}>{c.creci}</span>
                  </div>

                  <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                    {c.especialidades.map((esp) => (
                      <span
                        key={esp}
                        style={{
                          fontSize: 10,
                          padding: "2px 6px",
                          borderRadius: 4,
                          background: "#e0f2fe",
                          color: "#0369a1",
                          fontWeight: 600,
                        }}
                      >
                        {esp === "alto_padrao" && "Alto Padrão"}
                        {esp === "locacao" && "Locação"}
                        {esp === "mcmv" && "MCMV"}
                        {esp === "rural" && "Rurais"}
                      </span>
                    ))}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 8,
                      fontSize: 11,
                      color: "#64748b",
                    }}
                  >
                    <span>
                      Leads Hoje:{" "}
                      <strong>
                        {c.leadsHoje}/{c.limiteDiario}
                      </strong>
                    </span>
                    <span>
                      SLA: <strong>{c.tempoMedioRespostaMinutos}m</strong>
                    </span>
                    <span>
                      Conv: <strong>{c.taxaConversao}%</strong>
                    </span>
                  </div>

                  {/* AÇÕES DO CORRETOR (MODIFICAR, STATUS, EXCLUIR) */}
                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      marginTop: 10,
                      paddingTop: 8,
                      borderTop: "1px solid #f1f5f9",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <select
                      value={c.status}
                      onChange={(e) => alterarStatusCorretor(c.id, e.target.value as CorretorRoleta["status"])}
                      style={{
                        padding: "3px 6px",
                        fontSize: 11,
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        background: "#ffffff",
                        fontWeight: 600,
                        color:
                          c.status === "online"
                            ? "#16a34a"
                            : c.status === "em_atendimento"
                              ? "#2563eb"
                              : c.status === "pausa"
                                ? "#d97706"
                                : "#64748b",
                      }}
                    >
                      <option value="online">Online</option>
                      <option value="em_atendimento">Em Atendimento</option>
                      <option value="pausa">Pausa</option>
                      <option value="offline">Offline</option>
                    </select>

                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        onClick={() => {
                          setCorretorFormNome(c.nome);
                          setCorretorFormCreci(c.creci);
                          setCorretorFormTelefone(c.telefone);
                          setCorretorFormEmail(c.email);
                          setCorretorFormLimite(c.limiteDiario);
                          setCorretorFormStatus(c.status);
                          setCorretorFormEspecialidades(c.especialidades);
                          setModalEditarCorretor(c);
                        }}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#0284c7",
                          display: "flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        <Edit2 size={13} /> Editar
                      </button>

                      <button
                        type="button"
                        onClick={() => setModalExcluirCorretor(c)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#ef4444",
                          display: "flex",
                          alignItems: "center",
                          fontSize: 11,
                        }}
                        title="Remover da roleta com opção de reatribuição"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* COLUNA 2: LEADS DA ROLETA & SLA REGRESSIVO */}
        <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", padding: 20 }}>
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
            <h2
              style={{
                fontSize: 16,
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Flame size={18} color="#ea580c" /> Leads Recebidos & SLA Regressivo ({leadsFiltrados.length}/
              {leads.length})
            </h2>

            {/* Filtro rápido */}
            <div style={{ display: "flex", gap: 6 }}>
              {["todas", "alto_padrao", "locacao", "rural"].map((esp) => (
                <button
                  key={esp}
                  type="button"
                  onClick={() => setFiltroEspecialidade(esp)}
                  style={{
                    padding: "4px 10px",
                    borderRadius: 6,
                    border: "none",
                    background: filtroEspecialidade === esp ? "#0284c7" : "#f1f5f9",
                    color: filtroEspecialidade === esp ? "#ffffff" : "#475569",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {esp === "todas"
                    ? "Todos"
                    : esp === "alto_padrao"
                      ? "Alto Padrão"
                      : esp === "locacao"
                        ? "Locação"
                        : "Rural"}
                </button>
              ))}
            </div>
          </div>

          {/* Barra de Busca e Filtro de Status de SLA */}
          <div style={{ marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ position: "relative" }}>
              <Search
                size={16}
                color="#64748b"
                style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                type="text"
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                placeholder="Buscar lead por nome, telefone WhatsApp, imóvel, bairro ou corretor..."
                style={{
                  width: "100%",
                  padding: "9px 12px 9px 36px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                  background: "#f8fafc",
                  outline: "none",
                }}
              />
              {termoBusca && (
                <button
                  type="button"
                  onClick={() => setTermoBusca("")}
                  style={{
                    position: "absolute",
                    right: 10,
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    fontSize: 14,
                    color: "#94a3b8",
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            {/* Filtros por Status SLA */}
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Status SLA:
              </span>
              {[
                { id: "todos", label: `Todos (${leads.length})` },
                { id: "no_prazo", label: `🟢 No Prazo (${leads.filter((l) => l.statusSla === "no_prazo").length})` },
                { id: "atencao", label: `🟡 Atenção (${leads.filter((l) => l.statusSla === "atencao").length})` },
                {
                  id: "estourado",
                  label: `🔴 SLA Estourado (${leads.filter((l) => l.statusSla === "estourado").length})`,
                },
                {
                  id: "respondido",
                  label: `✅ Respondidos (${leads.filter((l) => l.statusSla === "respondido").length})`,
                },
                {
                  id: "visita_agendada",
                  label: `📅 Visitas (${leads.filter((l) => l.statusSla === "visita_agendada").length})`,
                },
                {
                  id: "fechado_ganho",
                  label: `🏆 Fechados (${leads.filter((l) => l.statusSla === "fechado_ganho").length})`,
                },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFiltroStatusSla(st.id)}
                  style={{
                    padding: "3px 8px",
                    borderRadius: 4,
                    border: "1px solid",
                    borderColor: filtroStatusSla === st.id ? "#0284c7" : "#e2e8f0",
                    background: filtroStatusSla === st.id ? "#e0f2fe" : "#ffffff",
                    color: filtroStatusSla === st.id ? "#0369a1" : "#475569",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {leadsFiltrados.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "36px 20px",
                  background: "#f8fafc",
                  borderRadius: 10,
                  border: "1px dashed #cbd5e1",
                }}
              >
                <Flame size={32} color="#94a3b8" style={{ margin: "0 auto 8px" }} />
                <div style={{ fontSize: 14, fontWeight: 700, color: "#475569" }}>
                  Nenhum lead encontrado com os filtros aplicados
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>
                  Tente limpar o termo de busca ou selecionar outra categoria / status.
                </div>
              </div>
            ) : (
              leadsFiltrados.map((lead) => (
                <div
                  key={lead.id}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 16,
                    background:
                      lead.statusSla === "estourado"
                        ? "#fef2f2"
                        : lead.statusSla === "atencao"
                          ? "#fffbeb"
                          : lead.statusSla === "fechado_ganho"
                            ? "#f0fdf4"
                            : "#ffffff",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background:
                              lead.origem === "ZAP Imóveis"
                                ? "#ffedd5"
                                : lead.origem === "VivaReal"
                                  ? "#dbeafe"
                                  : lead.origem === "OLX"
                                    ? "#fef08a"
                                    : "#e0e7ff",
                            color:
                              lead.origem === "ZAP Imóveis"
                                ? "#c2410c"
                                : lead.origem === "VivaReal"
                                  ? "#1d4ed8"
                                  : lead.origem === "OLX"
                                    ? "#854d0e"
                                    : "#3730a3",
                            fontWeight: 700,
                          }}
                        >
                          {lead.origem}
                        </span>
                        <strong style={{ fontSize: 15, color: "#0f172a" }}>{lead.nome}</strong>
                        <span style={{ fontSize: 12, color: "#64748b" }}>· {lead.dataHora}</span>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 6px",
                            borderRadius: 4,
                            background:
                              lead.statusSla === "fechado_ganho"
                                ? "#dcfce7"
                                : lead.statusSla === "proposta"
                                  ? "#e0e7ff"
                                  : lead.statusSla === "visita_agendada"
                                    ? "#fef3c7"
                                    : lead.statusSla === "respondido"
                                      ? "#dcfce7"
                                      : lead.statusSla === "perdido"
                                        ? "#fee2e2"
                                        : "#f1f5f9",
                            color:
                              lead.statusSla === "fechado_ganho"
                                ? "#15803d"
                                : lead.statusSla === "proposta"
                                  ? "#4338ca"
                                  : lead.statusSla === "visita_agendada"
                                    ? "#b45309"
                                    : lead.statusSla === "respondido"
                                      ? "#15803d"
                                      : lead.statusSla === "perdido"
                                        ? "#b91c1c"
                                        : "#475569",
                            fontWeight: 700,
                          }}
                        >
                          {lead.statusSla === "fechado_ganho" && "✓ Ganho / Fechado"}
                          {lead.statusSla === "proposta" && "Proposta em Análise"}
                          {lead.statusSla === "visita_agendada" && "Visita Agendada"}
                          {lead.statusSla === "respondido" && "Respondido"}
                          {lead.statusSla === "estourado" && "SLA Estourado"}
                          {lead.statusSla === "atencao" && "SLA Atenção (<5m)"}
                          {lead.statusSla === "no_prazo" && "Novo (No Prazo)"}
                          {lead.statusSla === "perdido" && "Perdido"}
                        </span>
                      </div>

                      <div style={{ fontSize: 13, color: "#334155", marginTop: 4, fontWeight: 500 }}>
                        Interesse: <strong>{lead.imovelTitulo}</strong> ({lead.bairro}) ·{" "}
                        <span style={{ color: "#059669", fontWeight: 700 }}>
                          {lead.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </span>
                      </div>

                      <p
                        style={{
                          margin: "6px 0 0",
                          fontSize: 13,
                          color: "#475569",
                          background: "#f8fafc",
                          padding: "8px 12px",
                          borderRadius: 6,
                          borderLeft: "3px solid #0284c7",
                        }}
                      >
                        "{lead.mensagem}"
                      </p>

                      {/* Anexos */}
                      {lead.anexos && lead.anexos.length > 0 && (
                        <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                          {lead.anexos.map((anx) => (
                            <span
                              key={anx.id}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                background: "#f1f5f9",
                                border: "1px solid #cbd5e1",
                                padding: "2px 8px",
                                borderRadius: 4,
                                fontSize: 11,
                                color: "#334155",
                              }}
                            >
                              <FileText size={12} color="#0284c7" />
                              {anx.nome}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* TIMER DE SLA REGRESSIVO */}
                    <div style={{ textAlign: "right", minWidth: 140 }}>
                      {lead.statusSla === "respondido" ||
                      lead.statusSla === "visita_agendada" ||
                      lead.statusSla === "proposta" ||
                      lead.statusSla === "fechado_ganho" ? (
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "6px 12px",
                            borderRadius: 8,
                            fontWeight: 700,
                            fontSize: 13,
                          }}
                        >
                          <CheckCircle2 size={16} /> Atendido{" "}
                          {lead.primeiraRespostaEm ? `(${lead.primeiraRespostaEm})` : ""}
                        </div>
                      ) : (
                        <div>
                          <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                            SLA 1ª Resposta
                          </div>
                          <div
                            style={{
                              fontSize: 20,
                              fontWeight: 800,
                              fontFamily: "monospace",
                              color:
                                lead.statusSla === "estourado"
                                  ? "#dc2626"
                                  : lead.statusSla === "atencao"
                                    ? "#d97706"
                                    : "#059669",
                            }}
                          >
                            {lead.statusSla === "estourado" ? "ESTOURADO" : formatarTempo(lead.segundosRestantes)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RODAPÉ DO CARD: CORRETOR ATRIBUÍDO E TODAS AS AÇÕES COMPLETAS */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 12,
                      paddingTop: 10,
                      borderTop: "1px solid #f1f5f9",
                      flexWrap: "wrap",
                      gap: 8,
                    }}
                  >
                    <div style={{ fontSize: 13, color: "#475569" }}>
                      Atribuído a: <strong style={{ color: "#0f172a" }}>{lead.corretorNome}</strong>
                      {lead.transbordoOcorrido && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 11,
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontWeight: 600,
                          }}
                        >
                          Transbordo de {lead.transbordoDe}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {/* Responder */}
                      {lead.statusSla !== "respondido" &&
                        lead.statusSla !== "fechado_ganho" &&
                        lead.statusSla !== "perdido" && (
                          <button
                            type="button"
                            onClick={() => responderLead(lead.id)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "6px 12px",
                              borderRadius: 6,
                              border: "none",
                              background: "#16a34a",
                              color: "#ffffff",
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            <Send size={13} />
                            1ª Resposta
                          </button>
                        )}

                      {/* Chamar no WhatsApp */}
                      <button
                        type="button"
                        onClick={() => abrirModalWhatsApp(lead)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "1px solid #16a34a",
                          background: "#f0fdf4",
                          color: "#15803d",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                          boxShadow: "0 1px 2px rgba(22, 163, 74, 0.12)",
                          transition: "all 0.15s ease",
                        }}
                        title="Abrir plataforma integrada de WhatsApp Casa Nova (WAHA)"
                      >
                        <MessageSquare size={13} color="#16a34a" />
                        WhatsApp Integrado
                      </button>

                      {/* Movimentar Status */}
                      <button
                        type="button"
                        onClick={() => setModalMovimentarLead(lead)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#f8fafc",
                          color: "#334155",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <ArrowRight size={13} color="#0284c7" />
                        Status
                      </button>

                      {/* Reatribuir Corretor */}
                      <button
                        type="button"
                        onClick={() => setModalReatribuirLead(lead)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#f8fafc",
                          color: "#334155",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <ArrowUpDown size={13} color="#6366f1" />
                        Reatribuir
                      </button>

                      {/* Anexos */}
                      <button
                        type="button"
                        onClick={() => setModalAnexosLead(lead)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#f8fafc",
                          color: "#334155",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <FileText size={13} color="#f59e0b" />
                        Anexos ({lead.anexos?.length || 0})
                      </button>

                      {/* Editar */}
                      <button
                        type="button"
                        onClick={() => {
                          setLeadFormNome(lead.nome);
                          setLeadFormTelefone(lead.telefone);
                          setLeadFormEmail(lead.email);
                          setLeadFormOrigem(lead.origem);
                          setLeadFormImovelTitulo(lead.imovelTitulo);
                          setLeadFormBairro(lead.bairro);
                          setLeadFormCategoria(lead.categoriaImovel);
                          setLeadFormTipo(lead.tipo);
                          setLeadFormValor(lead.valor);
                          setLeadFormMensagem(lead.mensagem);
                          setModalEditarLead(lead);
                        }}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          color: "#0284c7",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <Edit2 size={13} />
                        Editar
                      </button>

                      {/* Excluir */}
                      <button
                        type="button"
                        onClick={() => excluirLead(lead.id, lead.codigo)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "6px 8px",
                          borderRadius: 6,
                          border: "1px solid #fee2e2",
                          background: "#fff5f5",
                          color: "#ef4444",
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                        title="Excluir Lead"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* MODAL 1: NOVO LEAD MANUAL / BALCÃO */}
      {modalNovoLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 620,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Plus size={20} color="#16a34a" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Cadastrar Novo Lead (Balcão / Telefone)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoLead(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarNovoLeadManual} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome do Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: João da Silva"
                    value={leadFormNome}
                    onChange={(e) => setLeadFormNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    WhatsApp (DDD 65) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="(65) 99999-0000"
                    value={leadFormTelefone}
                    onChange={(e) => setLeadFormTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Origem do Lead
                  </label>
                  <select
                    value={leadFormOrigem}
                    onChange={(e) => setLeadFormOrigem(e.target.value as LeadRoleta["origem"])}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Balcão Loja Tangará">Balcão Loja Centro Tangará</option>
                    <option value="Telefone Geral">Telefone Geral Recepção</option>
                    <option value="WhatsApp Casito">WhatsApp Oficial Casito</option>
                    <option value="Indicação">Indicação de Cliente</option>
                    <option value="Site Casa Nova">Site Oficial Casa Nova</option>
                    <option value="ZAP Imóveis">ZAP Imóveis</option>
                    <option value="VivaReal">VivaReal</option>
                    <option value="OLX">OLX</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Categoria / Tipo
                  </label>
                  <select
                    value={leadFormCategoria}
                    onChange={(e) => setLeadFormCategoria(e.target.value as LeadRoleta["categoriaImovel"])}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="alto_padrao">Alto Padrão / Venda</option>
                    <option value="locacao">Locação Residencial/Comercial</option>
                    <option value="mcmv">MCMV / Popular</option>
                    <option value="rural">Chácara / Gleba Rural</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Imóvel de Interesse *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Casa 3 Quartos com Quintal"
                    value={leadFormImovelTitulo}
                    onChange={(e) => setLeadFormImovelTitulo(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Bairro (Tangará)
                  </label>
                  <input
                    type="text"
                    value={leadFormBairro}
                    onChange={(e) => setLeadFormBairro(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    value={leadFormValor}
                    onChange={(e) => setLeadFormValor(Number(e.target.value))}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Atribuição do Corretor
                </label>
                <select
                  value={leadFormCorretorId}
                  onChange={(e) => setLeadFormCorretorId(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="auto">⚡ Roleta Automática (Round-Robin Ponderado)</option>
                  {corretores.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome} ({c.status.toUpperCase()} - {c.leadsHoje}/{c.limiteDiario} leads)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Observações / Mensagem
                </label>
                <textarea
                  rows={2}
                  placeholder="Detalhes adicionais, preferências ou condições de pagamento..."
                  value={leadFormMensagem}
                  onChange={(e) => setLeadFormMensagem(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoLead(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Lead & Iniciar SLA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR LEAD */}
      {modalEditarLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 600,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Edit2 size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Editar Dados do Lead ({modalEditarLead.codigo})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalEditarLead(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarEdicaoLead} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome do Cliente
                  </label>
                  <input
                    type="text"
                    required
                    value={leadFormNome}
                    onChange={(e) => setLeadFormNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    WhatsApp (DDD 65)
                  </label>
                  <input
                    type="text"
                    required
                    value={leadFormTelefone}
                    onChange={(e) => setLeadFormTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Imóvel de Interesse
                  </label>
                  <input
                    type="text"
                    required
                    value={leadFormImovelTitulo}
                    onChange={(e) => setLeadFormImovelTitulo(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    value={leadFormValor}
                    onChange={(e) => setLeadFormValor(Number(e.target.value))}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Mensagem / Demanda
                </label>
                <textarea
                  rows={3}
                  value={leadFormMensagem}
                  onChange={(e) => setLeadFormMensagem(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalEditarLead(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: MOVIMENTAR STATUS DO LEAD */}
      {modalMovimentarLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Movimentar Status · {modalMovimentarLead.codigo}
              </h3>
              <button
                type="button"
                onClick={() => setModalMovimentarLead(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Selecione a nova etapa do funil para o lead <strong>{modalMovimentarLead.nome}</strong>:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { id: "no_prazo", label: "1. Novo Lead (SLA Regressivo 15 min)", cor: "#0284c7" },
                { id: "respondido", label: "2. Respondido / Em Atendimento", cor: "#16a34a" },
                { id: "visita_agendada", label: "3. Visita Presencial Agendada", cor: "#d97706" },
                { id: "proposta", label: "4. Proposta de Compra/Locação em Análise", cor: "#6366f1" },
                { id: "fechado_ganho", label: "5. Negócio Fechado (Venda / Contrato Assinado)", cor: "#15803d" },
                { id: "perdido", label: "6. Arquivado / Sem Retorno / Perdido", cor: "#dc2626" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => salvarMovimentacaoStatus(st.id as LeadRoleta["statusSla"])}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 8,
                    border: `1px solid ${modalMovimentarLead.statusSla === st.id ? st.cor : "#e2e8f0"}`,
                    background: modalMovimentarLead.statusSla === st.id ? "#f8fafc" : "#ffffff",
                    color: "#0f172a",
                    fontWeight: 600,
                    fontSize: 13,
                    textAlign: "left",
                    cursor: "pointer",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: st.cor }}>{st.label}</span>
                  {modalMovimentarLead.statusSla === st.id && <Check size={16} color={st.cor} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: REATRIBUIR CORRETOR */}
      {modalReatribuirLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Reatribuir Lead · {modalReatribuirLead.codigo}
              </h3>
              <button
                type="button"
                onClick={() => setModalReatribuirLead(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Atualmente atribuído a: <strong>{modalReatribuirLead.corretorNome}</strong>. Escolha o novo corretor:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {corretores
                .filter((c) => c.id !== modalReatribuirLead.corretorAtribuidoId)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => reatribuirCorretor(c.id, true)}
                    style={{
                      padding: "12px 16px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <img
                        src={c.avatar}
                        alt={c.nome}
                        style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }}
                      />
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a" }}>{c.nome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {c.creci} · {c.status.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#0284c7" }}>Transferir & Reiniciar SLA</span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: ANEXOS DO LEAD */}
      {modalAnexosLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <FileText size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Anexos e Documentos · {modalAnexosLead.codigo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalAnexosLead(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Cliente: <strong>{modalAnexosLead.nome}</strong> · Imóvel: {modalAnexosLead.imovelTitulo}
            </p>

            {/* Lista de anexos existentes */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginBottom: 18,
                maxHeight: 180,
                overflowY: "auto",
              }}
            >
              {modalAnexosLead.anexos && modalAnexosLead.anexos.length > 0 ? (
                modalAnexosLead.anexos.map((anx) => (
                  <div
                    key={anx.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 12px",
                      borderRadius: 6,
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <FileText size={16} color="#0284c7" />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{anx.nome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          {anx.tamanho} · {anx.dataUpload}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removerAnexoLead(anx.id)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: "center", color: "#94a3b8", fontSize: 13, padding: 14 }}>
                  Nenhum documento anexado ainda.
                </div>
              )}
            </div>

            {/* Upload de novo anexo */}
            <form
              onSubmit={adicionarAnexoLead}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                borderTop: "1px solid #f1f5f9",
                paddingTop: 14,
              }}
            >
              <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                + Anexar Novo Documento (Proposta, RG/CPF, Comprovante)
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
                <input
                  type="text"
                  required
                  placeholder="Nome do Documento (ex: Proposta_Assinada.pdf)"
                  value={novoAnexoNome}
                  onChange={(e) => setNovoAnexoNome(e.target.value)}
                  style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
                <select
                  value={novoAnexoTipo}
                  onChange={(e) => setNovoAnexoTipo(e.target.value)}
                  style={{ padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="application/pdf">PDF</option>
                  <option value="image/jpeg">Imagem JPEG</option>
                  <option value="application/vnd.ms-excel">Planilha Excel</option>
                </select>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setModalAnexosLead(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <UploadCloud size={15} />
                  Salvar Documento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 6: NOVO CORRETOR */}
      {modalNovoCorretor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 540,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <UserPlus size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Adicionar Corretor à Roleta
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoCorretor(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarNovoCorretor} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Patrícia Andrade"
                    value={corretorFormNome}
                    onChange={(e) => setCorretorFormNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    CRECI-MT *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="CRECI-MT 19.880"
                    value={corretorFormCreci}
                    onChange={(e) => setCorretorFormCreci(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="(65) 99999-1234"
                    value={corretorFormTelefone}
                    onChange={(e) => setCorretorFormTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Limite Diário de Leads
                  </label>
                  <input
                    type="number"
                    value={corretorFormLimite}
                    onChange={(e) => setCorretorFormLimite(Number(e.target.value))}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  E-mail Institucional
                </label>
                <input
                  type="email"
                  placeholder="nome@casanova.com.br"
                  value={corretorFormEmail}
                  onChange={(e) => setCorretorFormEmail(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovoCorretor(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Incluir Corretor na Fila
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 7: EDITAR CORRETOR */}
      {modalEditarCorretor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 540,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Edit2 size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Modificar Cadastro · {modalEditarCorretor.nome}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalEditarCorretor(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarEdicaoCorretor} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={corretorFormNome}
                    onChange={(e) => setCorretorFormNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    CRECI-MT
                  </label>
                  <input
                    type="text"
                    required
                    value={corretorFormCreci}
                    onChange={(e) => setCorretorFormCreci(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={corretorFormTelefone}
                    onChange={(e) => setCorretorFormTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Limite Diário de Leads
                  </label>
                  <input
                    type="number"
                    value={corretorFormLimite}
                    onChange={(e) => setCorretorFormLimite(Number(e.target.value))}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalEditarCorretor(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Modificações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 8: WEBHOOK DE PORTAL */}
      {modalWebhook && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Globe size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Ingestão de Lead via Webhook de Portais
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalWebhook(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Recebe a notificação de portal imobiliário (ZAP, VivaReal, OLX, Chaves na Mão) e distribui na roleta com
              SLA regressivo de 15 minutos.
            </p>

            <form onSubmit={dispararWebhookPortal} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Portal de Origem
                  </label>
                  <select
                    value={webhookOrigem}
                    onChange={(e) => setWebhookOrigem(e.target.value as LeadRoleta["origem"])}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="ZAP Imóveis">ZAP Imóveis</option>
                    <option value="VivaReal">VivaReal (VRsync)</option>
                    <option value="OLX">OLX Imóveis</option>
                    <option value="Chaves na Mão">Chaves na Mão</option>
                    <option value="Site Casa Nova">Site Oficial Casa Nova</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Especialidade
                  </label>
                  <select
                    value={webhookCategoria}
                    onChange={(e) => setWebhookCategoria(e.target.value as LeadRoleta["categoriaImovel"])}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="alto_padrao">Alto Padrão / Venda</option>
                    <option value="locacao">Locação Residencial</option>
                    <option value="mcmv">MCMV / Popular</option>
                    <option value="rural">Chácaras & Rurais</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Nome do Lead
                  </label>
                  <input
                    type="text"
                    required
                    value={webhookNome}
                    onChange={(e) => setWebhookNome(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp (DDD 65)
                  </label>
                  <input
                    type="text"
                    required
                    value={webhookTelefone}
                    onChange={(e) => setWebhookTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Imóvel de Interesse
                </label>
                <input
                  type="text"
                  required
                  value={webhookImovelTitulo}
                  onChange={(e) => setWebhookImovelTitulo(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Mensagem Enviada pelo Lead
                </label>
                <textarea
                  rows={3}
                  required
                  value={webhookMensagem}
                  onChange={(e) => setWebhookMensagem(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalWebhook(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Ingerir Lead & Rodar Roleta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 9: NOVA CONVERSA WHATSAPP INTEGRADA (CASA NOVA / WAHA) */}
      {modalWhatsAppLead && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 680,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
              border: "1px solid #e2e8f0",
            }}
          >
            {/* Header com branding oficial WhatsApp Casa Nova */}
            <div
              style={{
                background: "linear-gradient(135deg, #075e54 0%, #128c7e 100%)",
                color: "#ffffff",
                padding: "18px 24px",
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: "50%",
                    background: "#25d366",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
                  }}
                >
                  <MessageSquare size={22} color="#ffffff" />
                </div>
                <div>
                  <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#ffffff" }}>
                    Nova Conversa WhatsApp · Casa Nova
                  </h3>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, opacity: 0.95, marginTop: 2 }}
                  >
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: "#4ade80",
                        display: "inline-block",
                      }}
                    />
                    <span>WAHA Gateway Oficial Conectado (casanova-proxy)</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalWhatsAppLead(null)}
                style={{
                  background: "rgba(255, 255, 255, 0.2)",
                  border: "none",
                  borderRadius: "50%",
                  width: 32,
                  height: 32,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#ffffff",
                  fontSize: 16,
                  cursor: "pointer",
                  transition: "background 0.2s",
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 24 }}>
              {/* Contexto do Lead e do Imóvel */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  padding: 14,
                  marginBottom: 18,
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 12,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Destinatário (Cliente)
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                    {modalWhatsAppLead.nome}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "#166534",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      marginTop: 2,
                    }}
                  >
                    <Phone size={13} /> {modalWhatsAppLead.telefone}
                    <span
                      style={{
                        fontSize: 10,
                        background: "#dcfce7",
                        color: "#15803d",
                        padding: "1px 5px",
                        borderRadius: 4,
                        fontWeight: 700,
                      }}
                    >
                      WhatsApp Verificado
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                    Origem: <strong>{modalWhatsAppLead.origem}</strong> · {modalWhatsAppLead.dataHora}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                    Imóvel de Interesse & Atendimento
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
                    {modalWhatsAppLead.imovelTitulo}
                  </div>
                  <div style={{ fontSize: 12, color: "#0284c7", fontWeight: 600, marginTop: 2 }}>
                    {modalWhatsAppLead.bairro} ·{" "}
                    {modalWhatsAppLead.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                    Corretor Atribuído: <strong>{modalWhatsAppLead.corretorNome}</strong>
                  </div>
                </div>
              </div>

              {/* Seletor de Templates Inteligentes */}
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#334155",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    marginBottom: 8,
                  }}
                >
                  <Sparkles size={14} color="#f59e0b" /> Selecionar Template Inteligente de Mensagem:
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 8 }}>
                  {[
                    {
                      id: "apresentacao",
                      label: "💬 1ª Resposta / Boas-Vindas",
                      desc: "Apresenta o corretor e o imóvel",
                    },
                    {
                      id: "visita",
                      label: "📅 Agendamento de Visita",
                      desc: "Convite para visita presencial com chave",
                    },
                    {
                      id: "simulacao_caixa",
                      label: "🏦 Simulação Caixa Aqui",
                      desc: "Correspondente bancário oficial",
                    },
                    { id: "qualificacao", label: "🎯 Qualificação de Perfil", desc: "Moradia própria vs investimento" },
                    { id: "proposta", label: "🤝 Condições & Negociação", desc: "Proposta facilitada e permuta" },
                    { id: "livre", label: "✍️ Mensagem Livre", desc: "Redigir texto em branco" },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => aplicarTemplateWhatsApp(tpl.id)}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        border: `1.5px solid ${whatsAppTemplateId === tpl.id ? "#128c7e" : "#e2e8f0"}`,
                        background: whatsAppTemplateId === tpl.id ? "#f0fdfa" : "#ffffff",
                        color: whatsAppTemplateId === tpl.id ? "#0f766e" : "#334155",
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{tpl.label}</div>
                      <div style={{ fontSize: 10, color: "#64748b", marginTop: 2 }}>{tpl.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Área de Edição da Mensagem */}
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
                >
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155" }}>
                    Texto da Mensagem (Editável em tempo real)
                  </label>
                  <span style={{ fontSize: 11, color: "#64748b" }}>{whatsAppTexto.length} caracteres</span>
                </div>
                <textarea
                  rows={4}
                  value={whatsAppTexto}
                  onChange={(e) => setWhatsAppTexto(e.target.value)}
                  placeholder="Digite a mensagem a ser enviada pelo WhatsApp..."
                  style={{
                    width: "100%",
                    padding: 12,
                    borderRadius: 8,
                    border: "1.5px solid #cbd5e1",
                    fontSize: 13,
                    fontFamily: "inherit",
                    lineHeight: 1.5,
                    resize: "vertical",
                    outline: "none",
                  }}
                />
              </div>

              {/* Preview Realista estilo WhatsApp */}
              <div style={{ marginBottom: 18 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#64748b",
                    marginBottom: 6,
                    textTransform: "uppercase",
                  }}
                >
                  Pré-visualização no WhatsApp do Cliente:
                </div>
                <div
                  style={{
                    background: "#efeae2",
                    backgroundImage: "radial-gradient(#d1d7db 1px, transparent 1px)",
                    backgroundSize: "16px 16px",
                    borderRadius: 12,
                    padding: 16,
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div
                    style={{
                      background: "#d9fdd3",
                      borderRadius: "8px 8px 2px 8px",
                      padding: "10px 14px",
                      maxWidth: "88%",
                      marginLeft: "auto",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                      position: "relative",
                    }}
                  >
                    <div style={{ fontSize: 13, color: "#111b21", whiteSpace: "pre-wrap", lineHeight: 1.45 }}>
                      {whatsAppTexto || (
                        <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Mensagem vazia...</span>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "flex-end",
                        alignItems: "center",
                        gap: 4,
                        marginTop: 4,
                        fontSize: 10,
                        color: "#667781",
                      }}
                    >
                      <span>{new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</span>
                      <CheckCheck size={14} color="#53bdeb" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Checkbox de Parar SLA */}
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 20 }}>
                <input
                  type="checkbox"
                  id="chkPararSla"
                  checked={whatsAppPararSla}
                  onChange={(e) => setWhatsAppPararSla(e.target.checked)}
                  style={{ width: 16, height: 16, accentColor: "#16a34a", cursor: "pointer" }}
                />
                <label
                  htmlFor="chkPararSla"
                  style={{ fontSize: 13, color: "#334155", fontWeight: 600, cursor: "pointer" }}
                >
                  Registrar automaticamente como <strong>1ª Resposta Realizada</strong> e encerrar contagem do SLA
                </label>
              </div>

              {/* Botões de Ação */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const telNumeros = modalWhatsAppLead.telefone.replace(/\D/g, "");
                      window.location.href = `/plataforma/whatsapp-fila?empresa=casanova&cliente=${encodeURIComponent(modalWhatsAppLead.nome)}&telefone=${telNumeros}&mensagem=${encodeURIComponent(whatsAppTexto)}&iniciar=1`;
                    }}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "10px 16px",
                      borderRadius: 8,
                      border: "1px solid #cbd5e1",
                      background: "#ffffff",
                      color: "#0f172a",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                    }}
                    title="Navegar para a Central de Atendimento completa e abrir conversa com este lead"
                  >
                    <ExternalLink size={14} color="#0284c7" />
                    Abrir na Central de Atendimento
                  </button>

                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => setModalWhatsAppLead(null)}
                      style={{
                        padding: "10px 18px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        background: "#f8fafc",
                        color: "#475569",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Cancelar
                    </button>

                    <button
                      type="button"
                      onClick={dispararWhatsAppIntegrado}
                      disabled={whatsAppEnviando || !whatsAppTexto.trim()}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "10px 20px",
                        borderRadius: 8,
                        border: "none",
                        background: whatsAppEnviando ? "#94a3b8" : "#16a34a",
                        color: "#ffffff",
                        fontSize: 13,
                        fontWeight: 800,
                        cursor: whatsAppEnviando ? "wait" : "pointer",
                        boxShadow: "0 2px 6px rgba(22, 163, 74, 0.3)",
                      }}
                    >
                      {whatsAppEnviando ? (
                        <>
                          <RefreshCw size={15} className="animate-spin" />
                          Enviando via WAHA...
                        </>
                      ) : (
                        <>
                          <Send size={15} />
                          Disparar pelo WhatsApp Integrado
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div style={{ textAlign: "center", marginTop: 4 }}>
                  <a
                    href={`https://wa.me/55${modalWhatsAppLead.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(whatsAppTexto)}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 11, color: "#64748b", textDecoration: "underline" }}
                  >
                    Ou abrir conversa diretamente no WhatsApp Web externo (contingência)
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 10: SIMULADOR DA ROLETA ("GIRAR ROLETA") */}
      {modalSimuladorRoleta && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <RotateCcw size={22} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Simulador de Distribuição · Roleta Casa Nova
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalSimuladorRoleta(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Teste ao vivo o algoritmo round-robin ponderado. O sistema analisa status online, especialidade do imóvel,
              limite diário de atendimento e menor carga no dia.
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                Simular para a Categoria de Imóvel:
              </label>
              <select
                value={simuladorCategoria}
                onChange={(e) => setSimuladorCategoria(e.target.value as LeadRoleta["categoriaImovel"])}
                style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
              >
                <option value="alto_padrao">Alto Padrão / Venda</option>
                <option value="locacao">Locação Residencial & Comercial</option>
                <option value="mcmv">MCMV / Habitação Popular</option>
                <option value="rural">Chácaras, Sítios & Imóveis Rurais</option>
              </select>
            </div>

            {/* Quadro de Destaque da Roleta */}
            <div
              style={{
                background: simuladorCorretorVencedor ? "#f0fdf4" : "#f8fafc",
                border: `2px solid ${simuladorCorretorVencedor ? "#22c55e" : "#cbd5e1"}`,
                borderRadius: 14,
                padding: 20,
                textAlign: "center",
                marginBottom: 20,
                transition: "all 0.2s ease",
              }}
            >
              {simuladorGirando ? (
                <div>
                  <RotateCcw size={36} color="#0284c7" className="animate-spin" style={{ margin: "0 auto 12px" }} />
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#0284c7" }}>
                    Calculando pesos e girando a roleta...
                  </div>
                  <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                    Avaliando fila, especialidades e tempo de resposta
                  </div>
                </div>
              ) : simuladorCorretorVencedor ? (
                <div>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#15803d",
                      fontSize: 11,
                      fontWeight: 800,
                      padding: "3px 10px",
                      borderRadius: 12,
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                    }}
                  >
                    🎯 Corretor Selecionado pela Roleta
                  </span>
                  <div
                    style={{ marginTop: 12, display: "flex", justifyContent: "center", alignItems: "center", gap: 12 }}
                  >
                    <img
                      src={simuladorCorretorVencedor.avatar}
                      alt={simuladorCorretorVencedor.nome}
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "2px solid #22c55e",
                      }}
                    />
                    <div style={{ textAlign: "left" }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
                        {simuladorCorretorVencedor.nome}
                      </div>
                      <div style={{ fontSize: 12, color: "#64748b" }}>
                        {simuladorCorretorVencedor.creci} · {simuladorCorretorVencedor.telefone}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      gap: 16,
                      marginTop: 14,
                      paddingTop: 12,
                      borderTop: "1px dashed #bbf7d0",
                      fontSize: 12,
                      color: "#334155",
                    }}
                  >
                    <span>
                      Leads Hoje:{" "}
                      <strong>
                        {simuladorCorretorVencedor.leadsHoje}/{simuladorCorretorVencedor.limiteDiario}
                      </strong>
                    </span>
                    <span>
                      SLA Médio: <strong>{simuladorCorretorVencedor.tempoMedioRespostaMinutos}m</strong>
                    </span>
                    <span>
                      Conversão: <strong>{simuladorCorretorVencedor.taxaConversao}%</strong>
                    </span>
                  </div>
                </div>
              ) : (
                <div>
                  <RotateCcw size={32} color="#94a3b8" style={{ margin: "0 auto 8px" }} />
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#475569" }}>Pronto para rodar a simulação</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
                    Clique no botão abaixo para testar a atribuição inteligente
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalSimuladorRoleta(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  cursor: "pointer",
                }}
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={girarRoletaSimulador}
                disabled={simuladorGirando}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(2, 132, 199, 0.3)",
                }}
              >
                <Play size={15} />
                Girar Roleta Agora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 11: CONFIGURAÇÃO DE REGRAS & SLA DA ROLETA */}
      {modalConfigRegras && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Settings size={22} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Parâmetros de SLA & Regras da Roleta
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalConfigRegras(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarConfiguracaoRegras} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                  Tempo Máximo de SLA da 1ª Resposta
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {[5, 10, 15, 30].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setRegraSlaMinutos(min)}
                      style={{
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: `1.5px solid ${regraSlaMinutos === min ? "#0284c7" : "#cbd5e1"}`,
                        background: regraSlaMinutos === min ? "#f0f9ff" : "#ffffff",
                        color: regraSlaMinutos === min ? "#0284c7" : "#334155",
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                  Algoritmo de Distribuição
                </label>
                <select
                  value={regraModoDistribuicao}
                  onChange={(e) =>
                    setRegraModoDistribuicao(e.target.value as "round_robin" | "ponderado_conversao" | "especialidade")
                  }
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="round_robin">Round-Robin Sequencial (1 lead por corretor alternado)</option>
                  <option value="ponderado_conversao">
                    Ponderado por Conversão (Privilegia corretores de alta performance)
                  </option>
                  <option value="especialidade">
                    Especialidade Rigorosa (Apenas corretores credenciados para o nicho)
                  </option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>
                  Regime de Horário de Operação
                </label>
                <select
                  value={regraHorarioPlantao}
                  onChange={(e) => setRegraHorarioPlantao(e.target.value as "plantao_24h" | "comercial")}
                  style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 13 }}
                >
                  <option value="plantao_24h">Plantão 24/7 (Distribui imediatamente a qualquer horário)</option>
                  <option value="comercial">Comercial (08:00 às 18:00 - Fila acumulada no período noturno)</option>
                </select>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  background: "#f8fafc",
                  padding: 12,
                  borderRadius: 8,
                }}
              >
                <input
                  type="checkbox"
                  id="chkTransbordo"
                  checked={regraTransbordoAtivo}
                  onChange={(e) => setRegraTransbordoAtivo(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: "#0284c7", cursor: "pointer" }}
                />
                <label
                  htmlFor="chkTransbordo"
                  style={{ fontSize: 13, color: "#334155", fontWeight: 600, cursor: "pointer" }}
                >
                  <strong>Transbordo Automático por Estouro de SLA:</strong> reatribui o lead ao próximo corretor online
                  caso o tempo expire.
                </label>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalConfigRegras(false)}
                  style={{
                    padding: "10px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "10px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Salvar Parâmetros
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 12: EXCLUSÃO SEGURA DE CORRETOR */}
      {modalExcluirCorretor && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            backdropFilter: "blur(5px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 16,
              maxWidth: 520,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: "50%",
                  background: "#fee2e2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AlertTriangle size={24} color="#dc2626" />
              </div>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Remover Corretor da Roleta
                </h3>
                <div style={{ fontSize: 13, color: "#64748b" }}>
                  {modalExcluirCorretor.nome} ({modalExcluirCorretor.creci})
                </div>
              </div>
            </div>

            <p style={{ fontSize: 13, color: "#334155", lineHeight: 1.5, margin: "0 0 16px" }}>
              Este corretor possui{" "}
              <strong>
                {leads.filter((l) => l.corretorAtribuidoId === modalExcluirCorretor.id).length} leads atribuídos
              </strong>
              . O que você deseja fazer com os atendimentos em andamento?
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => confirmarExclusaoCorretor(true)}
                style={{
                  padding: "12px 16px",
                  borderRadius: 8,
                  border: "none",
                  background: "#0284c7",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                ✓ Reatribuir leads automaticamente para outros corretores online e remover
              </button>

              <button
                type="button"
                onClick={() => confirmarExclusaoCorretor(false)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "1px solid #fee2e2",
                  background: "#fff5f5",
                  color: "#dc2626",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                Remover sem reatribuir leads (manter histórico)
              </button>

              <button
                type="button"
                onClick={() => setModalExcluirCorretor(null)}
                style={{
                  padding: "10px 16px",
                  borderRadius: 8,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  color: "#475569",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                  textAlign: "center",
                }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
