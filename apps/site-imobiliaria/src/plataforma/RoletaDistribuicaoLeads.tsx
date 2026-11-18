import {
  AlertTriangle,
  ArrowRight,
  ArrowUpDown,
  Check,
  CheckCircle2,
  Clock,
  Edit2,
  FileText,
  Flame,
  Globe,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  UploadCloud,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import { FaixaDemonstracao } from "../components/FaixaDemonstracao";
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
    id: "corretor-01",
    nome: "Carlos Alberto de Lima",
    creci: "CRECI-MT 11.450",
    telefone: "(65) 99981-1100",
    email: "carlos.lima@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=200&q=80",
    especialidades: ["alto_padrao", "mcmv"],
    status: "online",
    limiteDiario: 8,
    leadsHoje: 4,
    tempoMedioRespostaMinutos: 6.5,
    taxaConversao: 18.2,
    posicaoFila: 1,
  },
  {
    id: "corretor-02",
    nome: "Fernanda Silveira Prado",
    creci: "CRECI-MT 14.820",
    telefone: "(65) 99982-2200",
    email: "fernanda.prado@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80",
    especialidades: ["locacao", "alto_padrao"],
    status: "online",
    limiteDiario: 10,
    leadsHoje: 6,
    tempoMedioRespostaMinutos: 8.0,
    taxaConversao: 22.5,
    posicaoFila: 2,
  },
  {
    id: "corretor-03",
    nome: "Marcos Vinícius Barbosa",
    creci: "CRECI-MT 16.310",
    telefone: "(65) 99983-3300",
    email: "marcos.barbosa@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80",
    especialidades: ["rural", "mcmv"],
    status: "online",
    limiteDiario: 6,
    leadsHoje: 2,
    tempoMedioRespostaMinutos: 9.2,
    taxaConversao: 15.0,
    posicaoFila: 3,
  },
  {
    id: "corretor-04",
    nome: "Juliana Mendes Cavalcante",
    creci: "CRECI-MT 18.904",
    telefone: "(65) 99984-4400",
    email: "juliana.mendes@casanova.com.br",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=200&q=80",
    especialidades: ["alto_padrao", "locacao", "rural"],
    status: "online",
    limiteDiario: 8,
    leadsHoje: 3,
    tempoMedioRespostaMinutos: 5.8,
    taxaConversao: 25.4,
    posicaoFila: 4,
  },
];

const LEADS_INICIAIS: LeadRoleta[] = [
  {
    id: "lead-2026-901",
    codigo: "LD-901",
    nome: "Dr. Rodrigo Fagundes",
    telefone: "(65) 99922-3344",
    email: "rodrigo.fagundes@med.ufmt.br",
    origem: "ZAP Imóveis",
    imovelCodigo: "CA-2235",
    imovelTitulo: "Casa 3 Suítes Jardim Buritis · Piscina e Espaço Gourmet",
    bairro: "Jardim Buritis",
    valor: 780000,
    tipo: "venda",
    categoriaImovel: "alto_padrao",
    mensagem: "Gostaria de saber se aceita financiamento Caixa e se o imóvel possui espaço para ampliação.",
    dataHora: new Date(Date.now() - 4 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-01",
    corretorNome: "Carlos Alberto de Lima",
    statusSla: "no_prazo",
    segundosRestantes: 660,
    transbordoOcorrido: false,
    anexos: [
      {
        id: "anx-1",
        nome: "Simulacao_Financiamento_Caixa.pdf",
        tamanho: "420 KB",
        dataUpload: "Hoje às 10:15",
        tipo: "application/pdf",
      },
    ],
  },
  {
    id: "lead-2026-902",
    codigo: "LD-902",
    nome: "Juliana Peixoto de Abreu",
    telefone: "(65) 99933-7788",
    email: "juliana.peixoto@agro.com.br",
    origem: "VivaReal",
    imovelCodigo: "AP-104",
    imovelTitulo: "Apartamento 2 Dormitórios · Residencial Tangará Center",
    bairro: "Centro",
    valor: 2400,
    tipo: "locacao",
    categoriaImovel: "locacao",
    mensagem: "Tenho interesse na locação imediata. É possível visitar hoje no final da tarde?",
    dataHora: new Date(Date.now() - 9 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-02",
    corretorNome: "Fernanda Silveira Prado",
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
    id: "lead-2026-903",
    codigo: "LD-903",
    nome: "Eng. Roberto Cavalcanti",
    telefone: "(65) 99881-1223",
    email: "roberto.cavalcanti@terra.com.br",
    origem: "OLX",
    imovelCodigo: "CH-304",
    imovelTitulo: "Chácara 5.000m² com Pomar · Estrada da Serra",
    bairro: "Zona Rural",
    valor: 450000,
    tipo: "venda",
    categoriaImovel: "rural",
    mensagem: "Tenho interesse na chácara com água de mina. Aceita permuta por caminhonete?",
    dataHora: new Date(Date.now() - 16 * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    corretorAtribuidoId: "corretor-04",
    corretorNome: "Juliana Mendes Cavalcante",
    statusSla: "estourado",
    segundosRestantes: 0,
    transbordoOcorrido: true,
    transbordoDe: "Marcos Vinícius Barbosa",
    anexos: [],
  },
];

function RoletaDistribuicaoLeadsConteudo() {
  // Persistência com localStorage
  const [corretores, setCorretores] = useState<CorretorRoleta[]>(() => {
    try {
      const saved = localStorage.getItem("casanova_roleta_corretores_v2");
      return saved ? JSON.parse(saved) : CORRETORES_INICIAIS;
    } catch {
      return CORRETORES_INICIAIS;
    }
  });

  const [leads, setLeads] = useState<LeadRoleta[]>(() => {
    try {
      const saved = localStorage.getItem("casanova_roleta_leads_v2");
      return saved ? JSON.parse(saved) : LEADS_INICIAIS;
    } catch {
      return LEADS_INICIAIS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("casanova_roleta_corretores_v2", JSON.stringify(corretores));
    } catch {}
  }, [corretores]);

  useEffect(() => {
    try {
      localStorage.setItem("casanova_roleta_leads_v2", JSON.stringify(leads));
    } catch {}
  }, [leads]);

  // Sincronização inicial com o servidor real (/api/crm/roleta-leads) e inscrição Web Push
  useEffect(() => {
    const token = lerTokenPainel();
    const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
    fetch("/api/crm/roleta-leads", { headers })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.leads) && data.leads.length > 0) {
          setLeads((prev) => {
            const idsLocais = new Set(prev.map((p) => p.id));
            const doServidor: LeadRoleta[] = data.leads
              .filter((dl: any) => !idsLocais.has(dl.id))
              .map((dl: any, idx: number) => ({
                id: dl.id,
                codigo: `LD-SRV-${idx + 1}`,
                nome: dl.clienteNome,
                telefone: dl.clienteTelefone,
                email: "cliente@casanova.com.br",
                origem: dl.origem || "WhatsApp Casito",
                imovelCodigo: dl.imovelInteresseCodigo || "CS1042",
                imovelTitulo: `Imóvel ${dl.imovelInteresseCodigo || "CS1042"} · ${dl.bairroInteresse || "Jardim Tarumã"}`,
                bairro: dl.bairroInteresse || "Jardim Tarumã",
                valor: 850000,
                tipo: "venda",
                categoriaImovel: "alto_padrao",
                mensagem: `Lead sincronizado do servidor (${dl.origem}).`,
                dataHora: dl.horarioRecebimento || "10:00",
                corretorAtribuidoId: dl.corretorAtribuidoId || "corretor-01",
                corretorNome: dl.corretorAtribuidoNome || "Rodrigo Gonçalves",
                statusSla: dl.primeiraRespostaEm ? "respondido" : "no_prazo",
                segundosRestantes: dl.slaSegundosRestantes ?? 300,
                transbordoOcorrido: dl.status === "repassado_sla",
                primeiraRespostaEm: dl.primeiraRespostaEm,
                anexos: [],
              }));
            return doServidor.length > 0 ? [...doServidor, ...prev] : prev;
          });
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
      setLeads((prev) => prev.filter((l) => l.id !== id));
      exibirToast(`✓ Lead ${codigo} removido da base.`);
    }
  };

  // Movimentar Status do Lead
  const salvarMovimentacaoStatus = (novoStatus: LeadRoleta["statusSla"]) => {
    if (!modalMovimentarLead) return;
    const token = lerTokenPainel();
    fetch("/api/crm/roleta-leads/registrar-resposta", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ leadId: modalMovimentarLead.id, novoStatus: "em_atendimento" }),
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
  const excluirCorretor = (id: string, nome: string) => {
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
                      onChange={(e) => alterarStatusCorretor(c.id, e.target.value as any)}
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
                        onClick={() => excluirCorretor(c.id, c.nome)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: "#ef4444",
                          display: "flex",
                          alignItems: "center",
                          fontSize: 11,
                        }}
                        title="Remover da roleta"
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
              <Flame size={18} color="#ea580c" /> Leads Recebidos & SLA Regressivo ({leads.length})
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

          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {leads
              .filter((l) => filtroEspecialidade === "todas" || l.categoriaImovel === filtroEspecialidade)
              .map((lead) => (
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
                      <a
                        href={`https://wa.me/55${lead.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                          `Olá, ${lead.nome}! Sou ${lead.corretorNome} da Casa Nova Imóveis. Vi seu interesse no imóvel ${lead.imovelTitulo} pelo ${lead.origem}. Como posso te ajudar?`,
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          padding: "6px 12px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#ffffff",
                          color: "#0f172a",
                          fontSize: 12,
                          fontWeight: 600,
                          textDecoration: "none",
                        }}
                      >
                        <Phone size={13} color="#25D366" />
                        WhatsApp
                      </a>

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
              ))}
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
                    onChange={(e) => setLeadFormOrigem(e.target.value as any)}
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
                    onChange={(e) => setLeadFormCategoria(e.target.value as any)}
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
                  onClick={() => salvarMovimentacaoStatus(st.id as any)}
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
                    onChange={(e) => setWebhookOrigem(e.target.value as any)}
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
                    onChange={(e) => setWebhookCategoria(e.target.value as any)}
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
    </div>
  );
}

export default function RoletaDistribuicaoLeads() {
  return (
    <>
      <FaixaDemonstracao detalhe="Corretores, leads e tempos desta tela não vêm do servidor. A roleta real fica em Roleta de leads (com login)." />
      <RoletaDistribuicaoLeadsConteudo />
    </>
  );
}
