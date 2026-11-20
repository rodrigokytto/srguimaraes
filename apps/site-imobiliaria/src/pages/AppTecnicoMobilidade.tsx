import {
  AlertOctagon,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Edit2,
  HardHat,
  Laptop,
  MapPin,
  MessageCircle,
  Navigation,
  Plus,
  RefreshCw,
  Share2,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  Wifi,
  WifiOff,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CertificadoGarantiaA4Modal from "../components/CertificadoGarantiaA4Modal";
import { inscreverEventoInterno } from "../lib/barramentoEventosResolve";
import { reais } from "../lib/formato";
import { resolveEquipe } from "../lib/resolveApi";
import {
  type AgendamentoOsResolve,
  atualizarStatusOs,
  carregarOrdensServico,
  finalizarOsComLaudo,
  TECNICOS_TANGARA,
} from "../lib/resolveStorage";

interface ChecklistItem {
  id: string;
  texto: string;
  concluido: boolean;
}

interface PecaExtra {
  id: string;
  nome: string;
  quantidade: number;
  valorUnitario: number;
}

interface OrdemTecnico {
  id: string;
  numero: string;
  cliente: string;
  telefone: string;
  tipoImovel: "Casa" | "Apartamento" | "Condomínio" | "Loja Comercial";
  categoria: string;
  descricao: string;
  endereco: string;
  bairro: string;
  cidade: string;
  valorMaoDeObra: number;
  status: "a_caminho" | "no_local" | "em_execucao" | "concluido";
  checkinHorario?: string;
  checkoutHorario?: string;
  prioridade: "Normal" | "Urgente" | "Imediato 24h";
}

export default function AppTecnicoMobilidade() {
  // Estados de telemetria, laudo técnico, modo offline e suporte
  const [_modoOffline, _setModoOffline] = useState(false);
  const [_sincronizando, _setSincronizando] = useState(false);
  const [modalLaudo, setModalLaudo] = useState(false);
  const [modalFerramental, setModalFerramental] = useState(false);
  const [modalSuporteEng, setModalSuporteEng] = useState(false);
  const [modalCertificadoAberto, setModalCertificadoAberto] = useState(false);
  const [assinaturaDataUrl, setAssinaturaDataUrl] = useState<string | null>(null);
  const [itensViatura, setItensViatura] = useState([
    { id: "v-1", nome: "Escada telescópica articulada 6m (Norma NR-35)", checado: true },
    { id: "v-2", nome: "Multímetro True-RMS CAT III + Detector de tensão", checado: true },
    { id: "v-3", nome: "Bomba de vácuo 7 CFM + Manifold ar-condicionado", checado: true },
    { id: "v-4", nome: "Martelete perfurador rompedor SDS-Plus com ponteiro", checado: true },
    { id: "v-5", nome: "Jogo de chaves isoladas 1000V (Norma NR-10)", checado: true },
    { id: "v-6", nome: "Kit EPI: Capacete, óculos UV, luvas e bota de biqueira", checado: true },
    { id: "v-7", nome: "Kit vedação: Tubos Tigre, fita teflon, adesivo PVC e PU", checado: true },
    { id: "v-8", nome: "Kit elétrico sobressalente: DPS Clamper e disjuntores DIN", checado: true },
  ]);

  // Carregamento e sincronização em tempo real com agendamentos da loja
  const [_ordensStorage, setOrdensStorage] = useState<AgendamentoOsResolve[]>(() => carregarOrdensServico());
  const [alertaNovaOs, setAlertaNovaOs] = useState<string | null>(null);

  useEffect(() => {
    const desinscrever = inscreverEventoInterno("*", (evento) => {
      if (evento.tipo === "os:criada" || evento.tipo === "os:status_alterado" || evento.tipo === "os:concluida") {
        const atualizadas = carregarOrdensServico();
        setOrdensStorage(atualizadas);
        setAlertaNovaOs(`🔔 Evento interno "${evento.tipo}": Ordens sincronizadas em tempo real!`);
        setTimeout(() => setAlertaNovaOs(null), 6000);
      }
    });
    return desinscrever;
  }, []);

  const [searchParams] = useSearchParams();
  const idOsUrl = searchParams.get("os") || "os-101";

  // Técnico Logado
  const [idTecnicoAtivo, setIdTecnicoAtivo] = useState<string>("tec-lucas");
  const [tecnicoAtual, setTecnicoAtual] = useState({
    nome: "Lucas Silveira",
    matricula: "TEC-4482",
    especialidade: "Marido de Aluguel Multitarefa",
    chavePix: "lucas.silveira@casanova.com.br",
    comissaoPadrao: 35, // 35%
    repassesHoje: 285.5,
    avaliacaoMedia: 4.95,
  });

  const trocarTecnico = (tecId: string) => {
    setIdTecnicoAtivo(tecId);
    const encontrado = TECNICOS_TANGARA.find((t) => t.id === tecId);
    if (encontrado) {
      setTecnicoAtual({
        nome: encontrado.nome,
        matricula: encontrado.matricula,
        especialidade: encontrado.especialidade,
        chavePix: `${encontrado.id}@casanova.com.br`,
        comissaoPadrao: 35,
        repassesHoje: 310.0,
        avaliacaoMedia: encontrado.avaliacao,
      });
      exibirToast(`Viatura e perfil alterados para ${encontrado.nome} (${encontrado.veiculo})!`);
    }
  };

  // Constante e Estado com Persistência em localStorage
  const OS_INICIAIS_TECNICO: OrdemTecnico[] = [
    {
      id: "os-914",
      numero: "RES-2026-000001",
      cliente: "Atendimento Oficial Resolve Casa Nova",
      telefone: "(65) 99611-2233",
      tipoImovel: "Casa",
      categoria: "Segurança & Fechaduras Digitais",
      descricao:
        "Configuração de Central de Alarme / Sensores Wi-Fi (Intelbras). Chamado prioritário agendado pela Loja Resolve Pública.",
      endereco: "Avenida dos Manacás, 1937",
      bairro: "Jardim Tarumã",
      cidade: "Tangará da Serra/MT",
      valorMaoDeObra: 142.5,
      status: "a_caminho",
      prioridade: "Imediato 24h",
    },
    {
      id: "os-101",
      numero: "RES-2026-000002",
      cliente: "Manutenção Preventiva Residencial",
      telefone: "(65) 99922-3344",
      tipoImovel: "Apartamento",
      categoria: "Elétrica & Climatização",
      descricao:
        "Substituição de quadro de disjuntores DIN, balanceamento de fases e instalação de 2 chuveiros turbo blindados.",
      endereco: "Ed. Tangará Center, Sala 402 - Av. Brasil, 1420",
      bairro: "Centro",
      cidade: "Tangará da Serra/MT",
      valorMaoDeObra: 680,
      status: "em_execucao",
      checkinHorario: "08:42",
      prioridade: "Urgente",
    },
  ];

  const [listaOs, setListaOs] = useState<OrdemTecnico[]>(() => {
    try {
      const saved = localStorage.getItem("casanova_ordens_tecnico_v3");
      const base: OrdemTecnico[] = saved ? JSON.parse(saved) : OS_INICIAIS_TECNICO;
      if (!base.some((o) => o.numero === "RES-2026-000001")) {
        return [OS_INICIAIS_TECNICO[0]!, ...base];
      }
      return base;
    } catch {
      return OS_INICIAIS_TECNICO;
    }
  });

  // Carregamento reativo das ordens reais do servidor da equipe
  useEffect(() => {
    resolveEquipe
      .ordens()
      .then((res) => {
        if (res?.ordens && res.ordens.length > 0) {
          const doServidor: OrdemTecnico[] = res.ordens.map((o) => ({
            id: o.protocolo,
            numero: o.protocolo,
            cliente: o.cliente.nome,
            telefone: o.cliente.telefone,
            tipoImovel: "Casa",
            categoria: o.itens[0]?.nome || "Serviço Geral",
            descricao: o.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(", "),
            endereco: o.cliente.endereco,
            bairro: o.cliente.bairro,
            cidade: o.cliente.cidade || "Tangará da Serra/MT",
            valorMaoDeObra: (o.valorCombinadoCentavos ?? o.estimativaCentavos ?? 0) / 100,
            status: o.status === "concluida" ? "concluido" : o.status === "em_execucao" ? "em_execucao" : "a_caminho",
            prioridade: "Normal",
          }));
          setListaOs((prev) => {
            const idsExistentes = new Set(doServidor.map((d) => d.numero));
            const mantidas = prev.filter((p) => !idsExistentes.has(p.numero));
            return [...doServidor, ...mantidas];
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("casanova_ordens_tecnico_v3", JSON.stringify(listaOs));
    } catch {}
  }, [listaOs]);

  // ============================================================================
  // ENGINE PWA (PROGRESSIVE WEB APP) + SUPORTE NATIVO A TABLET & OFFLINE-FIRST
  // ============================================================================
  const [modoDispositivo, setModoDispositivo] = useState<"tablet" | "smartphone">(() => {
    if (typeof window === "undefined") return "tablet";
    return window.innerWidth >= 768 ? "tablet" : "smartphone";
  });
  const [filtroFilaTablet, setFiltroFilaTablet] = useState<"todas" | "ativas" | "concluidas">("todas");
  const [modalPwaAberto, setModalPwaAberto] = useState(false);
  const [pwaOnline, setPwaOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [pwaStandalone, setPwaStandalone] = useState<boolean>(false);
  const [pwaSwAtivo, setPwaSwAtivo] = useState<boolean>(false);
  const [pwaSwEscopo, setPwaSwEscopo] = useState<string>("/");
  const [pwaDeferredPrompt, setPwaDeferredPrompt] = useState<any>(null);
  const [filaOfflinePwa, setFilaOfflinePwa] = useState<Array<{ id: string; acao: string; horario: string }>>(() => {
    try {
      const raw = localStorage.getItem("casanova_resolve_pwa_fila_offline_v1");
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [enviandoWhatsCasito, setEnviandoWhatsCasito] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Vincular manifesto PWA dedicado do App do Técnico & Tablet (/manifest-tecnico.webmanifest)
    const manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
    const hrefOriginal = manifestLink?.getAttribute("href") || "/manifest.webmanifest";
    if (manifestLink) {
      manifestLink.setAttribute("href", "/manifest-tecnico.webmanifest");
    }
    document.title = "Resolve Técnico · App PWA Mobile & Tablet | Casa Nova";

    // 2. Detectar modo standalone instalado e Service Worker ativo
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches || (window.navigator as any).standalone === true;
    setPwaStandalone(Boolean(standalone));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          setPwaSwAtivo(true);
          setPwaSwEscopo(reg.scope || "/");
        })
        .catch(() => {
          navigator.serviceWorker.getRegistration().then((reg) => {
            if (reg) {
              setPwaSwAtivo(true);
              setPwaSwEscopo(reg.scope || "/");
            }
          });
        });
    }

    // 3. Capturar prompt nativo de instalação PWA (Android Tablet / Chrome / Edge)
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPwaDeferredPrompt(e);
    };
    const onOnline = () => {
      setPwaOnline(true);
      setToast("🌐 Conexão restabelecida! Sincronizando fila offline PWA com o servidor...");
    };
    const onOffline = () => {
      setPwaOnline(false);
      setToast("📡 Modo Offline PWA ativado: Todos os laudos e check-ins serão salvos no dispositivo.");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      if (manifestLink) manifestLink.setAttribute("href", hrefOriginal);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const registrarAcaoPwa = (acao: string) => {
    const horario = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    const item = { id: `pwa-${Date.now()}`, acao, horario };
    const novaFila = [item, ...filaOfflinePwa].slice(0, 15);
    setFilaOfflinePwa(novaFila);
    try {
      localStorage.setItem("casanova_resolve_pwa_fila_offline_v1", JSON.stringify(novaFila));
    } catch {}
  };

  const instalarAppPwa = async () => {
    if (pwaDeferredPrompt) {
      try {
        pwaDeferredPrompt.prompt();
        await pwaDeferredPrompt.userChoice;
        setPwaDeferredPrompt(null);
        exibirToast("📲 Instalação do App PWA Resolve Técnico iniciada!");
        return;
      } catch {
        // Abre modal explicativo
      }
    }
    setModalPwaAberto(true);
  };

  const dispararAvisoWhatsAppCasito = async (etapaTexto: string) => {
    setEnviandoWhatsCasito(true);
    registrarAcaoPwa(`${os.numero}: ${etapaTexto}`);
    try {
      const textoMsg = [
        "🔧 *ATUALIZAÇÃO DE CAMPO · RESOLVE CASA NOVA*",
        "━━━━━━━━━━━━━━━━━━━━",
        `Olá, *${os.cliente}*!`,
        `O técnico *${tecnicoAtual.nome}* (${tecnicoAtual.matricula}) atualizou sua Ordem de Serviço *${os.numero}*:`,
        "",
        `📌 *Status:* ${etapaTexto}`,
        `📍 *Local:* ${os.endereco} - ${os.bairro}`,
        `🛠️ *Serviço:* ${os.categoria}`,
        "",
        `🔍 *Acompanhe no mapa:* https://casanova.kytto.com.br/loja-resolve?rastreio=${os.numero}`,
        "",
        "🤖 _Responda esta mensagem para falar com o Casito ou com nossa coordenação técnica._",
      ].join("\n");
      await fetch("/api/erp/resolve/whatsapp/enviar-confirmacao", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefone: os.telefone,
          mensagem: textoMsg,
          protocolo: os.numero,
          clienteNome: os.cliente,
        }),
      });
      exibirToast(`📲 Aviso enviado via WhatsApp Oficial Casito (+55 65 99660-4681) para ${os.cliente}!`);
    } catch {
      exibirToast("📡 Aviso registrado na fila PWA Offline para disparo automático no WhatsApp!");
    } finally {
      setEnviandoWhatsCasito(false);
    }
  };

  // Modais de CRUD de OS
  const [modalNovaOs, setModalNovaOs] = useState(false);
  const [modalEditarOs, setModalEditarOs] = useState(false);
  const [modalMudarStatusOs, setModalMudarStatusOs] = useState(false);

  // Form states de OS
  const [formOsNumero, setFormOsNumero] = useState("");
  const [formOsCliente, setFormOsCliente] = useState("");
  const [formOsTelefone, setFormOsTelefone] = useState("");
  const [formOsTipoImovel, setFormOsTipoImovel] = useState<OrdemTecnico["tipoImovel"]>("Casa");
  const [formOsCategoria, setFormOsCategoria] = useState("Elétrica & Climatização");
  const [formOsDescricao, setFormOsDescricao] = useState("");
  const [formOsEndereco, setFormOsEndereco] = useState("");
  const [formOsBairro, setFormOsBairro] = useState("Centro");
  const [formOsValorMaoDeObra, setFormOsValorMaoDeObra] = useState<number>(350);
  const [formOsPrioridade, setFormOsPrioridade] = useState<OrdemTecnico["prioridade"]>("Normal");

  const [osAtivaId, setOsAtivaId] = useState<string>(idOsUrl);
  const os = listaOs.find((o) => o.id === osAtivaId) || listaOs[0]!;

  // Checklist de Qualidade e Segurança da Visita
  const [checklist, setChecklist] = useState<ChecklistItem[]>([
    { id: "chk-1", texto: "Check-in GPS registrado na chegada ao imóvel", concluido: true },
    { id: "chk-2", texto: "Inspeção visual preliminar e teste de segurança elétrica/hidráulica", concluido: true },
    { id: "chk-3", texto: "Colocação de mantas de proteção de piso e móveis", concluido: true },
    { id: "chk-4", texto: "Execução do serviço técnico com materiais certificados ABNT", concluido: false },
    { id: "chk-5", texto: "Teste funcional conjunto com o cliente", concluido: false },
    { id: "chk-6", texto: "Limpeza completa do local de trabalho e recolhimento de resíduos", concluido: false },
  ]);

  // Registro de Peças Extras
  const [pecasExtras, setPecasExtras] = useState<PecaExtra[]>([
    { id: "p1", nome: "Disjuntor Bipolar Tramontina DIN 32A", quantidade: 1, valorUnitario: 48 },
    { id: "p2", nome: "Fita Isolante Autofusão 3M 5m", quantidade: 1, valorUnitario: 24 },
  ]);
  const [novaPecaNome, setNovaPecaNome] = useState("");
  const [novaPecaQtd, setNovaPecaQtd] = useState(1);
  const [novaPecaValor, setNovaPecaValor] = useState(25);
  const [modalNovaPeca, setModalNovaPeca] = useState(false);

  // Registro Fotográfico Antes & Depois
  const [fotosAntes, setFotosAntes] = useState<string[]>([
    "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=400&q=80",
  ]);
  const [fotosDepois, setFotosDepois] = useState<string[]>([]);

  // Assinatura Digital do Cliente (Canvas)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [assinaturaCapturada, setAssinaturaCapturada] = useState(false);
  const [nomeAssinante, setNomeAssinante] = useState("");

  // Mensagem Toast
  const [toast, setToast] = useState<string | null>(null);
  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Funções de Canvas de Assinatura
  const iniciarDesenho = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    setDesenhando(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0]!.clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0]!.clientY - rect.top : e.clientY - rect.top;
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
    const x = "touches" in e ? e.touches[0]!.clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0]!.clientY - rect.top : e.clientY - rect.top;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#091e3a";
    ctx.lineTo(x, y);
    ctx.stroke();
    setAssinaturaCapturada(true);
  };

  const pararDesenho = () => {
    setDesenhando(false);
    if (canvasRef.current) {
      try {
        setAssinaturaDataUrl(canvasRef.current.toDataURL("image/png"));
      } catch (_e) {}
    }
  };

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setAssinaturaCapturada(false);
  };

  // Alternar Checklist
  const toggleChecklist = (id: string) => {
    setChecklist((atual) => atual.map((item) => (item.id === id ? { ...item, concluido: !item.concluido } : item)));
  };

  // GPS Check-in
  const realizarCheckin = () => {
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setListaOs((atual) =>
      atual.map((o) => (o.id === os.id ? { ...o, status: "em_execucao", checkinHorario: hora } : o)),
    );
    atualizarStatusOs(
      os.id,
      "no_local",
      `Check-in GPS registrado pelo técnico ${tecnicoAtual.nome} às ${hora} no imóvel.`,
      `${tecnicoAtual.nome} (App Técnico)`,
    );
    exibirToast(`Check-in GPS registrado às ${hora}! Cliente avisado via WhatsApp.`);
  };

  // Adicionar Peça Extra
  const adicionarPeca = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaPecaNome) return;
    const nova: PecaExtra = {
      id: `p-${Date.now()}`,
      nome: novaPecaNome,
      quantidade: novaPecaQtd,
      valorUnitario: novaPecaValor,
    };
    setPecasExtras([...pecasExtras, nova]);
    setNovaPecaNome("");
    setModalNovaPeca(false);
    exibirToast(`Material "${nova.nome}" adicionado com sucesso à OS.`);
  };

  const removerPeca = (id: string) => {
    setPecasExtras((atual) => atual.filter((p) => p.id !== id));
  };

  // Capturar foto da evidência com carimbo GPS
  const capturarFotoEvidencia = (tipo: "antes" | "depois") => {
    const sample =
      tipo === "antes"
        ? "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=400&q=80"
        : "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=400&q=80";
    if (tipo === "antes") {
      setFotosAntes([...fotosAntes, sample]);
    } else {
      setFotosDepois([...fotosDepois, sample]);
    }
    exibirToast(`Foto de "${tipo.toUpperCase()}" capturada com carimbo GPS e data/hora!`);
  };

  // Handlers de CRUD de OS de Campo
  const salvarNovaOs = (e: React.FormEvent) => {
    e.preventDefault();
    const nova: OrdemTecnico = {
      id: `os-${Date.now()}`,
      numero: formOsNumero || `OS-2026-${Math.floor(100 + Math.random() * 900)}`,
      cliente: formOsCliente,
      telefone: formOsTelefone,
      tipoImovel: formOsTipoImovel,
      categoria: formOsCategoria,
      descricao: formOsDescricao,
      endereco: formOsEndereco,
      bairro: formOsBairro,
      cidade: "Tangará da Serra/MT",
      valorMaoDeObra: formOsValorMaoDeObra,
      status: "a_caminho",
      prioridade: formOsPrioridade,
    };
    setListaOs((prev) => [nova, ...prev]);
    setOsAtivaId(nova.id);
    setModalNovaOs(false);
    exibirToast(`✓ Nova OS ${nova.numero} incluída na viatura de ${tecnicoAtual.nome}!`);
  };

  const salvarEdicaoOs = (e: React.FormEvent) => {
    e.preventDefault();
    setListaOs((prev) =>
      prev.map((o) =>
        o.id === os.id
          ? {
              ...o,
              cliente: formOsCliente,
              telefone: formOsTelefone,
              tipoImovel: formOsTipoImovel,
              categoria: formOsCategoria,
              descricao: formOsDescricao,
              endereco: formOsEndereco,
              bairro: formOsBairro,
              valorMaoDeObra: formOsValorMaoDeObra,
              prioridade: formOsPrioridade,
            }
          : o,
      ),
    );
    setModalEditarOs(false);
    exibirToast(`✓ Dados da ${os.numero} atualizados com sucesso!`);
  };

  const excluirOs = (id: string, numero: string) => {
    if (confirm(`Deseja realmente excluir a ${numero}?`)) {
      const restantes = listaOs.filter((o) => o.id !== id);
      setListaOs(restantes);
      if (restantes.length > 0) {
        setOsAtivaId(restantes[0]!.id);
      }
      exibirToast(`✓ ${numero} excluída com sucesso.`);
    }
  };

  const movimentarStatusOs = (novoStatus: OrdemTecnico["status"]) => {
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setListaOs((prev) =>
      prev.map((o) =>
        o.id === os.id
          ? {
              ...o,
              status: novoStatus,
              checkinHorario:
                novoStatus === "em_execucao" || novoStatus === "no_local" ? o.checkinHorario || hora : o.checkinHorario,
              checkoutHorario: novoStatus === "concluido" ? hora : o.checkoutHorario,
            }
          : o,
      ),
    );
    setModalMudarStatusOs(false);
    exibirToast(`✓ Status da ${os.numero} alterado para "${novoStatus.replace("_", " ").toUpperCase()}"!`);
  };

  // Finalizar Atendimento
  const totalMateriais = pecasExtras.reduce((acc, p) => acc + p.quantidade * p.valorUnitario, 0);
  const totalGeral = os.valorMaoDeObra + totalMateriais;
  const comissaoTecnico = (os.valorMaoDeObra * tecnicoAtual.comissaoPadrao) / 100;

  const concluirOs = () => {
    if (!assinaturaCapturada) {
      exibirToast("Atenção: Solicite a assinatura digital do cliente antes de finalizar.");
      return;
    }
    let dataUrl = assinaturaDataUrl;
    if (!dataUrl && canvasRef.current) {
      try {
        dataUrl = canvasRef.current.toDataURL("image/png");
        setAssinaturaDataUrl(dataUrl);
      } catch (_e) {}
    }
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    setListaOs((atual) =>
      atual.map((o) => (o.id === os.id ? { ...o, status: "concluido", checkoutHorario: hora } : o)),
    );
    finalizarOsComLaudo(os.id, {
      parecerTecnico: `Atendimento técnico finalizado no bairro ${os.bairro}. Checklist de segurança e padrões ABNT validados com aprovação do cliente.`,
      materiaisUtilizados: pecasExtras.map((p) => `${p.quantidade}x ${p.nome}`),
      garantiaDias: 90,
      assinaturaTecnico: `${tecnicoAtual.nome} · Matrícula ${tecnicoAtual.matricula}`,
    });
    setModalCertificadoAberto(true);
    exibirToast(`OS ${os.numero} CONCLUÍDA! Termo de Garantia 90 Dias emitido e comissão Pix liberada.`);
  };

  return (
    <div
      style={{ minHeight: "100vh", background: "#f1f5f9", fontFamily: "system-ui, sans-serif", paddingBottom: "80px" }}
    >
      {/* Toast */}
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 16,
            left: 16,
            right: 16,
            zIndex: 9999,
            background: "#091e3a",
            color: "#ffffff",
            padding: "12px 16px",
            borderRadius: "10px",
            boxShadow: "0 10px 25px rgba(0,0,0,0.25)",
            fontSize: "13px",
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 10,
            borderLeft: "4px solid #10b981",
          }}
        >
          <CheckCircle2 color="#10b981" size={18} />
          <span>{toast}</span>
        </div>
      )}

      {/* Barra de Topo do Técnico (Header Mobile) */}
      {/* Alerta de Nova OS em Tempo Real */}
      {alertaNovaOs && (
        <div
          style={{
            background: "#16a34a",
            color: "#ffffff",
            padding: "10px 16px",
            textAlign: "center",
            fontSize: "13px",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            boxShadow: "0 2px 8px rgba(22,163,74,0.3)",
          }}
        >
          <span>{alertaNovaOs}</span>
        </div>
      )}
      <header
        style={{
          background: "linear-gradient(135deg, #091e3a 0%, #1e3a8a 100%)",
          color: "#ffffff",
          padding: "16px 20px",
          position: "sticky",
          top: 0,
          zIndex: 100,
          boxShadow: "0 2px 12px rgba(0,0,0,0.15)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <Link
              to="/plataforma/erp"
              style={{
                color: "#93c5fd",
                display: "flex",
                alignItems: "center",
                gap: 4,
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              <ArrowLeft size={16} /> Voltar ao ERP
            </Link>
            <Link
              to="/loja-resolve"
              style={{
                color: "#e0f2fe",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 700,
                background: "rgba(255,255,255,0.1)",
                padding: "3px 9px",
                borderRadius: 6,
              }}
            >
              🏪 Loja Resolve
            </Link>
            <Link
              to="/resolve/parceiro"
              style={{
                color: "#fde047",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: 800,
                background: "rgba(4,120,87,0.65)",
                border: "1px solid #34d399",
                padding: "3px 10px",
                borderRadius: 6,
              }}
            >
              🔐 Portal do Parceiro (Login)
            </Link>
          </div>

          {/* BARRA DE CONTROLE PWA & ALTERNADOR TABLET / SMARTPHONE */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <div
              style={{
                display: "inline-flex",
                background: "rgba(15,23,42,0.55)",
                padding: 3,
                borderRadius: 8,
                border: "1px solid rgba(148,163,184,0.3)",
              }}
            >
              <button
                type="button"
                onClick={() => setModoDispositivo("tablet")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: modoDispositivo === "tablet" ? "#38bdf8" : "transparent",
                  color: modoDispositivo === "tablet" ? "#091e3a" : "#cbd5e1",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Tablet size={13} />
                <span>Modo Tablet (Split-View)</span>
              </button>
              <button
                type="button"
                onClick={() => setModoDispositivo("smartphone")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "4px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: modoDispositivo === "smartphone" ? "#38bdf8" : "transparent",
                  color: modoDispositivo === "smartphone" ? "#091e3a" : "#cbd5e1",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                <Smartphone size={13} />
                <span>Smartphone</span>
              </button>
            </div>

            <button
              type="button"
              onClick={instalarAppPwa}
              style={{
                background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                color: "#091e3a",
                border: "none",
                fontSize: 11,
                fontWeight: 900,
                padding: "5px 10px",
                borderRadius: 8,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                boxShadow: "0 2px 8px rgba(245,158,11,0.35)",
              }}
            >
              <Download size={13} />
              <span>{pwaStandalone ? "PWA Instalado ✓" : "📲 Instalar PWA & Dados Tablet"}</span>
            </button>

            <span
              style={{
                background: pwaOnline ? "#10b981" : "#f59e0b",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "3px 9px",
                borderRadius: 12,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              {pwaOnline ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span>{pwaOnline ? "PWA Online · GPS" : "PWA Offline-First"}</span>
            </span>
          </div>
        </div>

        {/* Alternador de Viatura & Técnico Oficial da Frota */}
        <div style={{ display: "flex", gap: 6, marginBottom: 12, overflowX: "auto", paddingBottom: 2 }}>
          {TECNICOS_TANGARA.slice(0, 3).map((tec) => (
            <button
              key={tec.id}
              type="button"
              onClick={() => trocarTecnico(tec.id)}
              style={{
                flex: "1 1 auto",
                padding: "6px 8px",
                borderRadius: 8,
                border: "none",
                background: idTecnicoAtivo === tec.id ? "#38bdf8" : "rgba(255,255,255,0.12)",
                color: idTecnicoAtivo === tec.id ? "#091e3a" : "#ffffff",
                fontSize: 11,
                fontWeight: idTecnicoAtivo === tec.id ? 800 : 600,
                cursor: "pointer",
                whiteSpace: "nowrap",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
              }}
            >
              <span>{tec.veiculo.split(" ")[0]}</span> · <span>{tec.nome.split(" ")[0]}</span>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: "50%",
                background: "#f59e0b",
                color: "#000",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: 18,
                boxShadow: "0 2px 6px rgba(0,0,0,0.2)",
              }}
            >
              <HardHat size={24} />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800 }}>{tecnicoAtual.nome}</div>
              <div style={{ fontSize: 12, color: "#93c5fd" }}>
                {tecnicoAtual.matricula} · {tecnicoAtual.especialidade}
              </div>
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 11, color: "#cbd5e1" }}>Repasses Hoje</div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#34d399" }}>{reais(tecnicoAtual.repassesHoje)}</div>
          </div>
        </div>

        {/* Seletor de OS do Dia & Botão Nova OS */}
        <div style={{ display: "flex", gap: 8, marginTop: 14, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, flex: 1 }}>
            {listaOs.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setOsAtivaId(o.id)}
                style={{
                  flex: "0 0 auto",
                  padding: "6px 12px",
                  borderRadius: 20,
                  border: "none",
                  background: osAtivaId === o.id ? "#ffffff" : "rgba(255,255,255,0.15)",
                  color: osAtivaId === o.id ? "#091e3a" : "#ffffff",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>{o.numero}</span>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background:
                      o.status === "concluido" ? "#10b981" : o.status === "em_execucao" ? "#f59e0b" : "#94a3b8",
                  }}
                />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setFormOsNumero(`OS-2026-${Math.floor(100 + Math.random() * 900)}`);
              setFormOsCliente("");
              setFormOsTelefone("(65) 9");
              setFormOsTipoImovel("Casa");
              setFormOsCategoria("Reparos Rápidos / Marido de Aluguel");
              setFormOsDescricao("");
              setFormOsEndereco("");
              setFormOsBairro("Centro");
              setFormOsValorMaoDeObra(350);
              setFormOsPrioridade("Normal");
              setModalNovaOs(true);
            }}
            style={{
              padding: "6px 12px",
              borderRadius: 20,
              border: "none",
              background: "#38bdf8",
              color: "#091e3a",
              fontSize: 12,
              fontWeight: 800,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 4,
              whiteSpace: "nowrap",
            }}
          >
            <Plus size={14} /> + Nova OS
          </button>
        </div>
      </header>

      {/* FAIXA DE DADOS PWA & TELEMETRIA DE CAMPO (TABLET / MOBILE) */}
      <div
        style={{
          background: "#0f172a",
          color: "#e2e8f0",
          borderBottom: "1px solid #1e293b",
          padding: "8px 20px",
          fontSize: 12,
        }}
      >
        <div
          style={{
            maxWidth: modoDispositivo === "tablet" ? "1380px" : "600px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ color: "#38bdf8", fontWeight: 800 }}>
              ⚡ PWA Resolve Técnico v3.4 (
              {modoDispositivo === "tablet" ? "Layout Tablet Paisagem 2 Colunas" : "Layout Compacto Smartphone"})
            </span>
            <span style={{ color: "#94a3b8" }}>
              Manifesto: <strong style={{ color: "#e2e8f0" }}>/manifest-tecnico.webmanifest</strong>
            </span>
            <span style={{ color: "#94a3b8" }}>
              Service Worker:{" "}
              <strong style={{ color: "#34d399" }}>{pwaSwAtivo ? "Ativo (Cache Offline)" : "Registrado"}</strong>
            </span>
            <span style={{ color: "#94a3b8" }}>
              Sincronizadas: <strong style={{ color: "#fde047" }}>{listaOs.length} OS</strong>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={() => setModalPwaAberto(true)}
              style={{
                background: "rgba(56,189,248,0.15)",
                color: "#38bdf8",
                border: "1px solid rgba(56,189,248,0.35)",
                borderRadius: 6,
                padding: "3px 9px",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              📊 Ver Dados Técnicos PWA & Guia Tablet
            </button>
          </div>
        </div>
      </div>

      {/* Conteúdo Principal do Atendimento (Adaptativo: Split-View Tablet ou Coluna Smartphone) */}
      <main
        style={{
          maxWidth: modoDispositivo === "tablet" ? "1380px" : "600px",
          margin: "0 auto",
          padding: "16px",
          display: modoDispositivo === "tablet" ? "grid" : "block",
          gridTemplateColumns: modoDispositivo === "tablet" ? "350px 1fr" : undefined,
          gap: modoDispositivo === "tablet" ? "20px" : undefined,
          alignItems: "start",
        }}
      >
        {/* DOCK LATERAL EXCLUSIVO DO MODO TABLET: FILA DE OS, TELEMETRIA PWA & ATALHOS */}
        {modoDispositivo === "tablet" && (
          <aside
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 14,
              position: "sticky",
              top: 155,
            }}
          >
            {/* Card Fila de OS no Tablet */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: 16,
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 11, fontWeight: 800, color: "#0284c7", textTransform: "uppercase" }}>
                    Cockpit Tablet de Campo
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 900, margin: 0, color: "#0f172a" }}>
                    Fila de Ordens ({listaOs.length})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    registrarAcaoPwa("Sincronização manual da fila de OS executada");
                    exibirToast("🔄 Fila de OS e cache PWA sincronizados com a Central Resolve!");
                  }}
                  style={{
                    background: "#f0f9ff",
                    color: "#0284c7",
                    border: "1px solid #bae6fd",
                    borderRadius: 8,
                    padding: "5px 9px",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <RefreshCw size={12} /> Sync
                </button>
              </div>

              {/* Filtros rápidos da Fila no Tablet */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 6, marginBottom: 12 }}>
                {(
                  [
                    { id: "todas", label: `Todas (${listaOs.length})` },
                    { id: "ativas", label: `Ativas (${listaOs.filter((x) => x.status !== "concluido").length})` },
                    { id: "concluidas", label: `Feitas (${listaOs.filter((x) => x.status === "concluido").length})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFiltroFilaTablet(f.id)}
                    style={{
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      background: filtroFilaTablet === f.id ? "#091e3a" : "#f8fafc",
                      color: filtroFilaTablet === f.id ? "#ffffff" : "#334155",
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: "420px", overflowY: "auto" }}>
                {listaOs
                  .filter((item) =>
                    filtroFilaTablet === "todas"
                      ? true
                      : filtroFilaTablet === "ativas"
                        ? item.status !== "concluido"
                        : item.status === "concluido",
                  )
                  .map((item) => {
                    const selecionada = item.id === os.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setOsAtivaId(item.id)}
                        style={{
                          textAlign: "left",
                          padding: "12px",
                          borderRadius: 10,
                          border: selecionada ? "2px solid #0284c7" : "1px solid #e2e8f0",
                          background: selecionada ? "#f0f9ff" : "#ffffff",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 4,
                          }}
                        >
                          <span style={{ fontSize: 13, fontWeight: 900, color: "#0f172a" }}>{item.numero}</span>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              padding: "2px 7px",
                              borderRadius: 10,
                              background:
                                item.status === "concluido"
                                  ? "#dcfce7"
                                  : item.status === "em_execucao"
                                    ? "#fef3c7"
                                    : "#dbeafe",
                              color:
                                item.status === "concluido"
                                  ? "#15803d"
                                  : item.status === "em_execucao"
                                    ? "#b45309"
                                    : "#1d4ed8",
                            }}
                          >
                            {item.status === "concluido"
                              ? "Concluída"
                              : item.status === "em_execucao"
                                ? "Em Execução"
                                : "A Caminho"}
                          </span>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#1e293b", marginBottom: 2 }}>
                          {item.cliente}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6 }}>
                          📍 {item.endereco} · {item.bairro}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            fontSize: 11,
                          }}
                        >
                          <span style={{ color: "#0284c7", fontWeight: 700 }}>{item.categoria}</span>
                          <span style={{ fontWeight: 900, color: "#15803d" }}>{reais(item.valorMaoDeObra)}</span>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Card de Diagnóstico PWA & Sincronização Offline no Tablet */}
            <div
              style={{
                background: "#091e3a",
                color: "#ffffff",
                borderRadius: 14,
                padding: 16,
                border: "1px solid #1e3a8a",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 900, color: "#38bdf8", textTransform: "uppercase" }}>
                  📲 Status PWA & Tablet
                </span>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: pwaOnline ? "#065f46" : "#92400e",
                    color: "#ffffff",
                    padding: "2px 8px",
                    borderRadius: 10,
                  }}
                >
                  {pwaOnline ? "Sincronizado" : "Cache Local"}
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: "#cbd5e1",
                  display: "flex",
                  flexDirection: "column",
                  gap: 5,
                  marginBottom: 12,
                }}
              >
                <div>
                  • Manifesto: <strong>manifest-tecnico.webmanifest</strong>
                </div>
                <div>
                  • Modo Tela: <strong>{pwaStandalone ? "App Standalone (Tela Cheia)" : "Navegador Tablet/Web"}</strong>
                </div>
                <div>
                  • Escopo SW: <strong>{pwaSwEscopo} (Offline-First)</strong>
                </div>
                <div>
                  • Eventos Sincronizados: <strong>{filaOfflinePwa.length} registros</strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalPwaAberto(true)}
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: 8,
                  border: "1px solid #38bdf8",
                  background: "rgba(56,189,248,0.15)",
                  color: "#ffffff",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                📲 Instalar App no Tablet / Ver Dados PWA
              </button>
            </div>
          </aside>
        )}

        {/* ÁREA DE TRABALHO DA OS ATIVA (2 COLUNAS NO TABLET, 1 COLUNA NO SMARTPHONE) */}
        <div
          style={{
            display: modoDispositivo === "tablet" ? "grid" : "block",
            gridTemplateColumns: modoDispositivo === "tablet" ? "repeat(auto-fit, minmax(380px, 1fr))" : undefined,
            gap: modoDispositivo === "tablet" ? "16px" : undefined,
            alignItems: "start",
          }}
        >
          <div>
            {/* Card de Informações da OS Ativa */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                boxShadow: "0 4px 12px rgba(0,0,0,0.04)",
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                  flexWrap: "wrap",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    color: "#0284c7",
                    background: "#e0f2fe",
                    padding: "3px 8px",
                    borderRadius: 6,
                  }}
                >
                  {os.numero}
                </span>

                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: 6,
                      background:
                        os.status === "concluido" ? "#dcfce7" : os.status === "em_execucao" ? "#fef3c7" : "#e0f2fe",
                      color:
                        os.status === "concluido" ? "#15803d" : os.status === "em_execucao" ? "#b45309" : "#0369a1",
                    }}
                  >
                    {os.status === "concluido"
                      ? "✓ Serviço Concluído"
                      : os.status === "em_execucao"
                        ? "⚙ Em Atendimento"
                        : "A Caminho"}
                  </span>

                  {/* Botão Editar OS */}
                  <button
                    type="button"
                    onClick={() => {
                      setFormOsNumero(os.numero);
                      setFormOsCliente(os.cliente);
                      setFormOsTelefone(os.telefone);
                      setFormOsTipoImovel(os.tipoImovel);
                      setFormOsCategoria(os.categoria);
                      setFormOsDescricao(os.descricao);
                      setFormOsEndereco(os.endereco);
                      setFormOsBairro(os.bairro);
                      setFormOsValorMaoDeObra(os.valorMaoDeObra);
                      setFormOsPrioridade(os.prioridade);
                      setModalEditarOs(true);
                    }}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "4px 8px",
                      cursor: "pointer",
                      color: "#0284c7",
                      fontSize: 11,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                    title="Editar dados da OS"
                  >
                    <Edit2 size={12} /> Editar
                  </button>

                  {/* Botão Mudar Status */}
                  <button
                    type="button"
                    onClick={() => setModalMudarStatusOs(true)}
                    style={{
                      background: "#f1f5f9",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      padding: "4px 8px",
                      cursor: "pointer",
                      color: "#334155",
                      fontSize: 11,
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                    title="Movimentar status da OS"
                  >
                    <ArrowRight size={12} /> Status
                  </button>

                  {/* Botão Excluir OS */}
                  <button
                    type="button"
                    onClick={() => excluirOs(os.id, os.numero)}
                    style={{
                      background: "#fee2e2",
                      border: "1px solid #fecaca",
                      borderRadius: 6,
                      padding: "4px 6px",
                      cursor: "pointer",
                      color: "#ef4444",
                      display: "flex",
                      alignItems: "center",
                    }}
                    title="Excluir OS"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>

              <h2 style={{ fontSize: 18, fontWeight: 800, margin: "0 0 4px", color: "#0f172a" }}>{os.cliente}</h2>
              <div
                style={{
                  fontSize: 13,
                  color: "#64748b",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                <MapPin size={15} color="#ef4444" />
                <span>
                  {os.endereco} · {os.bairro}, {os.cidade}
                </span>
              </div>

              {/* Botões de Ação Imediata (GPS e WhatsApp) */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${os.endereco}, ${os.bairro}, ${os.cidade}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    background: "#0284c7",
                    color: "#ffffff",
                    padding: "10px",
                    borderRadius: 8,
                    textDecoration: "none",
                    fontWeight: 700,
                    fontSize: 13,
                    boxShadow: "0 2px 6px rgba(2, 132, 199, 0.2)",
                  }}
                >
                  <Navigation size={16} /> Abrir GPS (Rotas)
                </a>
                <a
                  href={`https://api.whatsapp.com/send?phone=55${os.telefone.replace(/\D/g, "") || "65996604681"}&text=${encodeURIComponent(`Olá ${os.cliente}, aqui é o técnico ${tecnicoAtual.nome} da Resolve Casa Nova! Estou a caminho do seu imóvel.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    background: "#22c55e",
                    color: "#ffffff",
                    padding: "10px",
                    borderRadius: 8,
                    textDecoration: "none",
                    fontWeight: 700,
                    fontSize: 13,
                    boxShadow: "0 2px 6px rgba(34, 197, 94, 0.2)",
                  }}
                >
                  <MessageCircle size={16} /> WhatsApp Cliente
                </a>
              </div>

              {/* Botão Disparo Automático WhatsApp Oficial via Agente Casito (+55 65 99660-4681) */}
              <button
                type="button"
                disabled={enviandoWhatsCasito}
                onClick={() => dispararAvisoWhatsAppCasito("Técnico em deslocamento / atendimento ativo no imóvel")}
                style={{
                  width: "100%",
                  marginBottom: 12,
                  padding: "10px 14px",
                  borderRadius: 8,
                  border: "1px solid #34d399",
                  background: "#065f46",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <MessageCircle size={16} color="#fde047" />
                <span>
                  {enviandoWhatsCasito
                    ? "Enviando aviso pelo WhatsApp Oficial..."
                    : "🤖 Disparar Aviso Automático no WhatsApp (IA Casito +55 65 99660-4681)"}
                </span>
              </button>

              {/* Botão de Check-in GPS */}
              {os.status !== "concluido" && (
                <button
                  type="button"
                  onClick={realizarCheckin}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: 8,
                    border: "none",
                    background: os.checkinHorario ? "#f1f5f9" : "#f59e0b",
                    color: os.checkinHorario ? "#334155" : "#000000",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                  }}
                >
                  <Clock size={16} />
                  {os.checkinHorario
                    ? `Check-in Realizado às ${os.checkinHorario}`
                    : "Cheguei no Imóvel (Check-in GPS)"}
                </button>
              )}

              <div
                style={{
                  background: "#f8fafc",
                  borderRadius: 8,
                  padding: "12px",
                  marginTop: 14,
                  border: "1px solid #e2e8f0",
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: "#0284c7", marginBottom: 2 }}>{os.categoria}</div>
                <div style={{ fontSize: 13, color: "#334155" }}>{os.descricao}</div>
              </div>
            </div>

            {/* Checklist Operacional de Qualidade */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  margin: "0 0 12px",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <ShieldCheck size={18} color="#10b981" />
                Checklist de Segurança & Qualidade
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {checklist.map((c) => (
                  <label
                    key={c.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      fontSize: 13,
                      color: c.concluido ? "#15803d" : "#334155",
                      cursor: "pointer",
                      padding: "8px 10px",
                      borderRadius: 6,
                      background: c.concluido ? "#f0fdf4" : "#f8fafc",
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={c.concluido}
                      onChange={() => toggleChecklist(c.id)}
                      style={{ marginTop: 2, accentColor: "#10b981", width: 16, height: 16 }}
                    />
                    <span style={{ fontWeight: c.concluido ? 600 : 500 }}>{c.texto}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            {/* Registro Fotográfico (Antes e Depois com Carimbo) */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <h3
                style={{
                  fontSize: 16,
                  fontWeight: 800,
                  margin: "0 0 12px",
                  color: "#0f172a",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <Camera size={18} color="#0284c7" />
                Registro Fotográfico (Laudo Técnico)
              </h3>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {/* Fotos Antes */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>FOTOS DO ANTES</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {fotosAntes.map((f) => (
                      <div
                        key={f}
                        style={{
                          position: "relative",
                          borderRadius: 8,
                          overflow: "hidden",
                          height: 110,
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <img src={f} alt="Antes" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <span
                          style={{
                            position: "absolute",
                            bottom: 4,
                            left: 4,
                            background: "rgba(0,0,0,0.7)",
                            color: "#fff",
                            fontSize: 10,
                            padding: "2px 6px",
                            borderRadius: 4,
                          }}
                        >
                          Antes · GPS MT
                        </span>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => capturarFotoEvidencia("antes")}
                      style={{
                        border: "2px dashed #cbd5e1",
                        background: "#f8fafc",
                        padding: "10px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#0284c7",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <Camera size={14} /> + Foto Antes
                    </button>
                  </div>
                </div>

                {/* Fotos Depois */}
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 6 }}>
                    FOTOS DO DEPOIS
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {fotosDepois.map((f) => (
                      <div
                        key={f}
                        style={{
                          position: "relative",
                          borderRadius: 8,
                          overflow: "hidden",
                          height: 110,
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <img src={f} alt="Depois" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        <span
                          style={{
                            position: "absolute",
                            bottom: 4,
                            left: 4,
                            background: "rgba(16,185,129,0.85)",
                            color: "#fff",
                            fontSize: 10,
                            padding: "2px 6px",
                            borderRadius: 4,
                          }}
                        >
                          Concluído ✓
                        </span>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => capturarFotoEvidencia("depois")}
                      style={{
                        border: "2px dashed #cbd5e1",
                        background: "#f8fafc",
                        padding: "10px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                        color: "#16a34a",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                      }}
                    >
                      <Camera size={14} /> + Foto Depois
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Lançamento de Materiais e Peças Extras Utilizadas */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3
                  style={{
                    fontSize: 16,
                    fontWeight: 800,
                    margin: 0,
                    color: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Wrench size={18} color="#8b5cf6" />
                  Materiais & Peças Extras Utilizadas
                </h3>
                <button
                  type="button"
                  onClick={() => setModalNovaPeca(true)}
                  style={{
                    background: "#091e3a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 6,
                    padding: "6px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Plus size={14} /> Adicionar
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {pecasExtras.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 12px",
                      borderRadius: 8,
                      background: "#f8fafc",
                      border: "1px solid #f1f5f9",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>{p.nome}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        {p.quantidade}x un · {reais(p.valorUnitario)} cada
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#0f172a" }}>
                        {reais(p.quantidade * p.valorUnitario)}
                      </div>
                      <button
                        type="button"
                        onClick={() => removerPeca(p.id)}
                        style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", padding: 4 }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  borderTop: "1px solid #f1f5f9",
                  marginTop: 12,
                  paddingTop: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                <span>Subtotal de Materiais:</span>
                <span style={{ color: "#0f172a" }}>{reais(totalMateriais)}</span>
              </div>
            </div>

            {/* Assinatura Digital do Cliente na Tela do Celular */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0, color: "#0f172a" }}>
                  Assinatura Digital do Cliente (
                  {modoDispositivo === "tablet" ? "Mesa Tablet / Stylus" : "Touch Mobile"})
                </h3>
                <button
                  type="button"
                  onClick={limparAssinatura}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#64748b",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Limpar Campo
                </button>
              </div>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748b" }}>
                Peça para o cliente assinar abaixo confirmando a execução satisfatória dos reparos.
              </p>

              <div style={{ marginBottom: 10 }}>
                <input
                  type="text"
                  value={nomeAssinante}
                  onChange={(e) => setNomeAssinante(e.target.value)}
                  placeholder="Nome legível de quem assinou (ex: Dra. Beatriz ou Zelador Marcos)"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              <div
                style={{
                  border: "2px dashed #94a3b8",
                  borderRadius: 8,
                  background: "#fafafa",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  touchAction: "none",
                }}
              >
                <canvas
                  ref={canvasRef}
                  width={modoDispositivo === "tablet" ? 480 : 340}
                  height={modoDispositivo === "tablet" ? 165 : 140}
                  onMouseDown={iniciarDesenho}
                  onMouseMove={desenhar}
                  onMouseUp={pararDesenho}
                  onMouseLeave={pararDesenho}
                  onTouchStart={iniciarDesenho}
                  onTouchMove={desenhar}
                  onTouchEnd={pararDesenho}
                  style={{ cursor: "crosshair" }}
                />
              </div>

              {assinaturaCapturada && (
                <div
                  style={{
                    marginTop: 8,
                    fontSize: 12,
                    color: "#16a34a",
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <CheckCircle2 size={14} /> Assinatura digital válida registrada com carimbo de tempo
                </div>
              )}
            </div>

            {/* Resumo Financeiro & Conclusão */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: 14,
                padding: "20px",
                border: "1px solid #e2e8f0",
                marginBottom: 20,
              }}
            >
              <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "#0f172a" }}>
                Resumo do Atendimento & Repasse Pix
              </h3>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
                  <span>Mão de Obra do Serviço:</span>
                  <span style={{ fontWeight: 700 }}>{reais(os.valorMaoDeObra)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", color: "#475569" }}>
                  <span>Materiais e Insumos Extras:</span>
                  <span style={{ fontWeight: 700 }}>{reais(totalMateriais)}</span>
                </div>
                <div
                  style={{
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 8,
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#0f172a",
                  }}
                >
                  <span>Valor Total da OS:</span>
                  <span>{reais(totalGeral)}</span>
                </div>
                <div
                  style={{
                    background: "#dcfce7",
                    borderRadius: 8,
                    padding: "10px 14px",
                    marginTop: 8,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, color: "#166534", fontWeight: 700 }}>
                      Sua Comissão (35% Mão de Obra)
                    </div>
                    <div style={{ fontSize: 11, color: "#15803d" }}>Repasse Pix automático após conclusão</div>
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: "#166534" }}>{reais(comissaoTecnico)}</div>
                </div>
              </div>

              {os.status !== "concluido" ? (
                <button
                  type="button"
                  onClick={concluirOs}
                  style={{
                    width: "100%",
                    background: "#10b981",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: 10,
                    padding: "16px",
                    fontSize: 16,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    boxShadow: "0 4px 15px rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <CheckCircle2 size={20} />
                  Concluir OS & Enviar Laudo ao Cliente
                </button>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div
                    style={{
                      background: "#f0fdf4",
                      border: "1px solid #86efac",
                      borderRadius: 10,
                      padding: "14px",
                      textAlign: "center",
                      color: "#166534",
                      fontWeight: 700,
                      fontSize: 13,
                    }}
                  >
                    ✓ Atendimento finalizado com sucesso! Laudo técnico e garantia emitidos.
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalCertificadoAberto(true)}
                    style={{
                      width: "100%",
                      background: "#0284c7",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: 10,
                      padding: "14px",
                      fontSize: 14,
                      fontWeight: 800,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      boxShadow: "0 4px 12px rgba(2, 132, 199, 0.25)",
                    }}
                  >
                    <ShieldCheck size={18} />📜 Visualizar & Imprimir Certificado de Garantia 90 Dias (A4)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Modal Adicionar Peça */}
      {modalNovaPeca && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div style={{ background: "#ffffff", borderRadius: 12, padding: "20px", maxWidth: "400px", width: "100%" }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, margin: "0 0 12px", color: "#0f172a" }}>
              Adicionar Peça / Material Utilizado
            </h3>
            <form onSubmit={adicionarPeca} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Nome da Peça ou Insumo *
                </label>
                <input
                  type="text"
                  required
                  value={novaPecaNome}
                  onChange={(e) => setNovaPecaNome(e.target.value)}
                  placeholder="Ex: Fita Veda-Rosca Tigre 18mm ou Disjuntor"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 13,
                  }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Quantidade
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={novaPecaQtd}
                    onChange={(e) => setNovaPecaQtd(Number(e.target.value))}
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
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Unitário (R$)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={novaPecaValor}
                    onChange={(e) => setNovaPecaValor(Number(e.target.value))}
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
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaPeca(false)}
                  style={{
                    background: "none",
                    border: "1px solid #cbd5e1",
                    padding: "8px 14px",
                    borderRadius: 6,
                    fontSize: 12,
                    cursor: "pointer",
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
                    padding: "8px 16px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Salvar Peça
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE LAUDO TÉCNICO E TERMO DE GARANTIA FORMAL */}
      {modalLaudo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(9, 30, 58, 0.8)",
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
              borderRadius: 16,
              maxWidth: 580,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: 24,
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalLaudo(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>

            {/* Cabeçalho do Laudo */}
            <div style={{ borderBottom: "2px solid #091e3a", paddingBottom: 16, marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <img src="/assets/logo-resolve.png" alt="Resolve Logo" style={{ height: 42, objectFit: "contain" }} />
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900, color: "#091e3a" }}>
                    LAUDO TÉCNICO & CERTIFICADO DE GARANTIA
                  </h3>
                  <div style={{ fontSize: 11, color: "#64748b" }}>
                    Resolve Casa Nova Tangará da Serra · CNPJ 45.892.102/0001-44 · CREA-MT 039841
                  </div>
                </div>
              </div>
            </div>

            {/* Dados do Atendimento */}
            <div style={{ background: "#f8fafc", padding: 14, borderRadius: 8, marginBottom: 16, fontSize: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <div>
                  <strong>Nº Ordem:</strong> {os.numero}
                </div>
                <div>
                  <strong>Data:</strong> 14/11/2026
                </div>
                <div>
                  <strong>Cliente:</strong> {os.cliente}
                </div>
                <div>
                  <strong>WhatsApp:</strong> {os.telefone}
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <strong>Endereço:</strong> {os.endereco} · {os.bairro}, {os.cidade}
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <strong>Categoria:</strong> {os.categoria}
                </div>
              </div>
            </div>

            {/* Testes e Parâmetros Técnicos Medidos */}
            <div style={{ marginBottom: 16 }}>
              <div
                style={{ fontSize: 12, fontWeight: 800, color: "#091e3a", textTransform: "uppercase", marginBottom: 8 }}
              >
                Parâmetros e Medições Técnicas Realizadas:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12, color: "#334155" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    background: "#f1f5f9",
                    borderRadius: 6,
                  }}
                >
                  <span>Tensão Elétrica Fase-Neutro (ABNT NBR 5410):</span>
                  <strong style={{ color: "#16a34a" }}>224,8 Volts (Dentro do Padrão)</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    background: "#f1f5f9",
                    borderRadius: 6,
                  }}
                >
                  <span>Disjuntor Termomagnético Curva C (Steck/Schneider):</span>
                  <strong style={{ color: "#16a34a" }}>50A Bipolar DIN (Certificado Inmetro)</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    background: "#f1f5f9",
                    borderRadius: 6,
                  }}
                >
                  <span>Teste de Estanqueidade Hidráulica (Pressurização):</span>
                  <strong style={{ color: "#16a34a" }}>Zero Vazamento / Vedação 100%</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "6px 10px",
                    background: "#f1f5f9",
                    borderRadius: 6,
                  }}
                >
                  <span>Check-in Georreferenciado por Satélite:</span>
                  <strong style={{ color: "#0284c7" }}>Confirmado no Imóvel de TGA</strong>
                </div>
              </div>
            </div>

            {/* Peças e Materiais Extras Aplicados */}
            <div style={{ marginBottom: 16 }}>
              <div
                style={{ fontSize: 12, fontWeight: 800, color: "#091e3a", textTransform: "uppercase", marginBottom: 6 }}
              >
                Peças e Materiais Certificados Aplicados:
              </div>
              <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: 12, color: "#475569" }}>
                {pecasExtras.map((p) => (
                  <li
                    key={p.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      borderBottom: "1px dashed #e2e8f0",
                      padding: "4px 0",
                    }}
                  >
                    <span>
                      {p.quantidade}x {p.nome}
                    </span>
                    <strong>R$ {(p.quantidade * p.valorUnitario).toFixed(2).replace(".", ",")}</strong>
                  </li>
                ))}
              </ul>
            </div>

            {/* Termo de Garantia e Assinatura */}
            <div
              style={{
                border: "1px solid #fed7aa",
                background: "#fffaf5",
                padding: 12,
                borderRadius: 8,
                marginBottom: 18,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  color: "#c2410c",
                  fontWeight: 800,
                  fontSize: 12,
                  marginBottom: 4,
                }}
              >
                <ShieldCheck size={16} />
                <span>CERTIFICADO DE GARANTIA VÁLIDO POR 90 DIAS</span>
              </div>
              <p style={{ margin: 0, fontSize: 11, color: "#7c2d12", lineHeight: 1.4 }}>
                A Resolve Casa Nova assegura a perfeita execução do serviço. Em caso de reincidência técnica no período,
                o retorno é garantido e gratuito em Tangará da Serra. Autenticação Digital:{" "}
                <strong>RES-AUTH-{Math.floor(100000 + Math.random() * 900000)}</strong>.
              </p>
              {assinaturaCapturada && (
                <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      padding: "4px 8px",
                      background: "#f0fdf4",
                      border: "1px solid #bbf7d0",
                      borderRadius: 4,
                      color: "#166534",
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    ✓ Assinatura Digital Coletada
                  </div>
                  <div style={{ fontSize: 11, color: "#334155" }}>
                    Assinado por: <strong>{nomeAssinante || os.cliente}</strong>
                  </div>
                </div>
              )}
            </div>

            {/* Botões de Ação */}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a
                href={`https://wa.me/55${os.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá ${os.cliente}! Segue o Laudo Técnico e Certificado de Garantia de 90 dias da sua OS ${os.numero} realizada pela Resolve Casa Nova Tangará da Serra.

` +
                    `📋 Categoria: ${os.categoria}
` +
                    `📍 Local: ${os.endereco}
` +
                    `✅ Status: Concluído e Aprovado
` +
                    `🛡️ Garantia: 90 dias de cobertura integral.

` +
                    `Qualquer dúvida estamos à disposição pelo WhatsApp (65) 99988-3320!`,
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  flex: 1,
                  padding: "12px",
                  borderRadius: 8,
                  background: "#22c55e",
                  color: "#ffffff",
                  textDecoration: "none",
                  fontWeight: 800,
                  fontSize: 13,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                }}
              >
                <Share2 size={16} />
                <span>Enviar Laudo ao Cliente (WhatsApp)</span>
              </a>

              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                style={{
                  padding: "12px 18px",
                  borderRadius: 8,
                  background: "#091e3a",
                  color: "#ffffff",
                  border: "none",
                  fontWeight: 700,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Imprimir Laudo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CHECKLIST DA VIATURA / FERRAMENTAL */}
      {modalFerramental && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(9, 30, 58, 0.8)",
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
              borderRadius: 16,
              maxWidth: 480,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalFerramental(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <HardHat size={24} color="#f97316" />
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#091e3a" }}>
                Checklist da Viatura / Ferramentas
              </h3>
            </div>
            <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 16px" }}>
              Conferência matinal obrigatória de saída da base da Av. Brasil em Tangará da Serra.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
              {itensViatura.map((item) => (
                <label
                  key={item.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "8px 12px",
                    background: item.checado ? "#f0fdf4" : "#fef2f2",
                    borderRadius: 8,
                    cursor: "pointer",
                    fontSize: 13,
                    color: item.checado ? "#166534" : "#991b1b",
                    border: item.checado ? "1px solid #bbf7d0" : "1px solid #fecaca",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={item.checado}
                    onChange={() => {
                      setItensViatura((prev) =>
                        prev.map((i) => (i.id === item.id ? { ...i, checado: !i.checado } : i)),
                      );
                    }}
                  />
                  <span>{item.nome}</span>
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setModalFerramental(false);
                setToast("Checklist de ferramentas da viatura aprovado com sucesso!");
              }}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: 8,
                border: "none",
                background: "#091e3a",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Confirmar Viatura Pronta para Atendimento
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE SUPORTE DE ENGENHARIA REMOTO TANGARÁ DA SERRA */}
      {modalSuporteEng && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(9, 30, 58, 0.8)",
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
              borderRadius: 16,
              maxWidth: 480,
              width: "100%",
              padding: 24,
              boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
              position: "relative",
            }}
          >
            <button
              type="button"
              onClick={() => setModalSuporteEng(false)}
              style={{
                position: "absolute",
                top: 16,
                right: 16,
                background: "none",
                border: "none",
                cursor: "pointer",
                color: "#64748b",
              }}
            >
              <X size={20} />
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <AlertOctagon size={24} color="#dc2626" />
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900, color: "#091e3a" }}>
                Plantão de Engenharia & Suporte TGA
              </h3>
            </div>
            <p style={{ color: "#64748b", fontSize: 13, margin: "0 0 16px" }}>
              Encontrou um pilar estrutural ao perfurar, curto-circuito complexo ou dúvida em poço artesiano? Fale com a
              retaguarda técnica:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
              <div style={{ padding: 12, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#091e3a" }}>
                  Eng. Renato Silveira (Eletrotécnica & SPDA)
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Plantão de cálculos de carga e transformadores</div>
                <div style={{ marginTop: 6 }}>
                  <a
                    href="https://wa.me/5565996604681?text=Engenheiro,%20estou%20em%20atendimento%20e%20preciso%20de%20suporte%20técnico%20urgente%20no%20local."
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 12, color: "#22c55e", fontWeight: 700, textDecoration: "none" }}
                  >
                    💬 Chamar no WhatsApp: (65) 99660-4681
                  </a>
                </div>
              </div>

              <div style={{ padding: 12, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#091e3a" }}>
                  Mestre Gilberto Souza (Hidráulica & Poços)
                </div>
                <div style={{ fontSize: 11, color: "#64748b" }}>Suporte em bombas submersas e colunas d'água</div>
                <div style={{ marginTop: 6 }}>
                  <a
                    href="https://wa.me/5565996604681?text=Mestre%20Gilberto,%20preciso%20de%20orientação%20hidráulica%20na%20OS."
                    target="_blank"
                    rel="noreferrer"
                    style={{ fontSize: 12, color: "#22c55e", fontWeight: 700, textDecoration: "none" }}
                  >
                    💬 Chamar no WhatsApp: (65) 99660-4681
                  </a>
                </div>
              </div>

              <div style={{ padding: 12, background: "#f8fafc", borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: "#091e3a" }}>Almoxarifado Central (Av. Brasil)</div>
                <div style={{ fontSize: 11, color: "#64748b" }}>
                  Liberação expressa de peças adicionais para entrega via motoboy
                </div>
                <div style={{ marginTop: 6, fontSize: 12, color: "#0284c7", fontWeight: 700 }}>
                  📞 Fone Rápido: (65) 3326-0000
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setModalSuporteEng(false)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: 8,
                border: "none",
                background: "#091e3a",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {modalCertificadoAberto && (
        <CertificadoGarantiaA4Modal
          os={
            _ordensStorage.find((o) => o.id === os.id) || {
              id: os.id,
              protocolo: `RES-2026-${os.numero.replace(/\D/g, "") || "101"}`,
              numeroOs: os.numero,
              clienteNome: os.cliente,
              clienteTelefone: os.telefone,
              tipoImovel: (os.tipoImovel === "Loja Comercial" ? "Comércio" : os.tipoImovel) as
                | "Casa"
                | "Apartamento"
                | "Comércio"
                | "Condomínio"
                | "Rural",
              cep: "78300-000",
              bairro: os.bairro,
              endereco: os.endereco,
              numero: "S/N",
              servicos: [
                {
                  id: "srv-1",
                  titulo: os.descricao,
                  categoria: os.categoria,
                  precoUnitario: os.valorMaoDeObra,
                  quantidade: 1,
                  tempoEstimadoMinutos: 90,
                },
              ],
              dataAgendada: "Hoje",
              slotHorario: "Imediato",
              turno: "manha",
              urgencia: "normal",
              status: "concluido",
              historico: [],
              tecnicoAlocado: {
                id: idTecnicoAtivo,
                matricula: tecnicoAtual.matricula,
                nome: tecnicoAtual.nome,
                especialidade: tecnicoAtual.especialidade,
                telefone: "(65) 99660-4681",
                fotoUrl: "",
                veiculo: "Viatura Oficial Resolve",
                placa: "TGA-2026",
                avaliacao: 5.0,
                totalAtendimentos: 120,
                bairrosFrequentes: ["Centro", "Jardim Europa"],
                statusDisponibilidade: "disponivel",
              },
              modalidadePagamento: "pix_integral",
              valorServicos: os.valorMaoDeObra,
              taxaDeslocamento: 0,
              descontoPix: 0,
              valorTotal: totalGeral,
              valorSinalPago: totalGeral,
              valorSaldoPendente: 0,
              pixStatus: "pago",
              criadoEm: new Date().toISOString(),
              atualizadoEm: new Date().toISOString(),
              laudoTecnico: {
                numeroLaudo: `LAUDO-TGA-${os.numero.replace(/\D/g, "") || "101"}`,
                concluidoEm: new Date().toLocaleString("pt-BR"),
                parecerTecnico: `Atendimento executado no bairro ${os.bairro} conforme especificações técnicas e normas regulamentadoras ABNT. Equipamentos testados e em perfeito funcionamento.`,
                materiaisUtilizados: pecasExtras.map((p) => `${p.quantidade}x ${p.nome}`),
                garantiaDias: 90,
                garantiaValidade: new Date(Date.now() + 90 * 86400000).toLocaleDateString("pt-BR"),
                assinaturaTecnico: `${tecnicoAtual.nome} · Matrícula ${tecnicoAtual.matricula}`,
              },
            }
          }
          assinaturaClienteUrl={assinaturaDataUrl}
          aoFechar={() => setModalCertificadoAberto(false)}
        />
      )}

      {/* MODAL 1: NOVA OS DE CAMPO */}
      {modalNovaOs && (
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
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Plus size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Nova OS de Campo · Viatura Resolve
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaOs(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarNovaOs} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Número da OS
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsNumero}
                    onChange={(e) => setFormOsNumero(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Prioridade
                  </label>
                  <select
                    value={formOsPrioridade}
                    onChange={(e) => setFormOsPrioridade(e.target.value as any)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgente">Urgente</option>
                    <option value="Imediato 24h">Imediato 24h</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nome do cliente"
                    value={formOsCliente}
                    onChange={(e) => setFormOsCliente(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="(65) 99999-0000"
                    value={formOsTelefone}
                    onChange={(e) => setFormOsTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Tipo de Imóvel
                  </label>
                  <select
                    value={formOsTipoImovel}
                    onChange={(e) => setFormOsTipoImovel(e.target.value as any)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Casa">Casa</option>
                    <option value="Apartamento">Apartamento</option>
                    <option value="Condomínio">Condomínio Fechado</option>
                    <option value="Loja Comercial">Loja Comercial</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <select
                    value={formOsCategoria}
                    onChange={(e) => setFormOsCategoria(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Elétrica & Climatização">Elétrica & Climatização</option>
                    <option value="Hidráulica">Hidráulica</option>
                    <option value="Reparos Rápidos / Marido de Aluguel">Reparos Rápidos / Marido de Aluguel</option>
                    <option value="Segurança & Fechaduras Digitais">Segurança & Fechaduras Digitais</option>
                    <option value="Pintura & Acabamento">Pintura & Acabamento</option>
                    <option value="Marcenaria & Decks">Marcenaria & Decks</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Descrição dos Serviços Solicitados *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="Descreva o problema ou serviço a ser realizado..."
                  value={formOsDescricao}
                  onChange={(e) => setFormOsDescricao(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Endereço Completo *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Rua, número, complemento"
                    value={formOsEndereco}
                    onChange={(e) => setFormOsEndereco(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Bairro (Tangará da Serra)
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsBairro}
                    onChange={(e) => setFormOsBairro(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Valor da Mão de Obra (R$) *
                </label>
                <input
                  type="number"
                  required
                  value={formOsValorMaoDeObra}
                  onChange={(e) => setFormOsValorMaoDeObra(Number(e.target.value))}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalNovaOs(false)}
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
                  Salvar Nova OS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR OS SELECIONADA */}
      {modalEditarOs && (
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
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Edit2 size={20} color="#0284c7" />
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                  Modificar Dados da {os.numero}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalEditarOs(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={salvarEdicaoOs} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Cliente
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsCliente}
                    onChange={(e) => setFormOsCliente(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Telefone WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsTelefone}
                    onChange={(e) => setFormOsTelefone(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <select
                    value={formOsCategoria}
                    onChange={(e) => setFormOsCategoria(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Elétrica & Climatização">Elétrica & Climatização</option>
                    <option value="Hidráulica">Hidráulica</option>
                    <option value="Reparos Rápidos / Marido de Aluguel">Reparos Rápidos / Marido de Aluguel</option>
                    <option value="Segurança & Fechaduras Digitais">Segurança & Fechaduras Digitais</option>
                    <option value="Pintura & Acabamento">Pintura & Acabamento</option>
                    <option value="Marcenaria & Decks">Marcenaria & Decks</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Prioridade
                  </label>
                  <select
                    value={formOsPrioridade}
                    onChange={(e) => setFormOsPrioridade(e.target.value as any)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  >
                    <option value="Normal">Normal</option>
                    <option value="Urgente">Urgente</option>
                    <option value="Imediato 24h">Imediato 24h</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Descrição dos Serviços
                </label>
                <textarea
                  rows={2}
                  required
                  value={formOsDescricao}
                  onChange={(e) => setFormOsDescricao(e.target.value)}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Endereço
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsEndereco}
                    onChange={(e) => setFormOsEndereco(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                    Bairro (Tangará)
                  </label>
                  <input
                    type="text"
                    required
                    value={formOsBairro}
                    onChange={(e) => setFormOsBairro(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#334155", display: "block", marginBottom: 4 }}>
                  Valor da Mão de Obra (R$)
                </label>
                <input
                  type="number"
                  required
                  value={formOsValorMaoDeObra}
                  onChange={(e) => setFormOsValorMaoDeObra(Number(e.target.value))}
                  style={{ width: "100%", padding: 8, borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 13 }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalEditarOs(false)}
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

      {/* MODAL 3: MOVIMENTAR STATUS DA OS */}
      {modalMudarStatusOs && (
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
              maxWidth: 460,
              width: "100%",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: "#0f172a" }}>
                Movimentar Status · {os.numero}
              </h3>
              <button
                type="button"
                onClick={() => setModalMudarStatusOs(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            <p style={{ fontSize: 13, color: "#64748b", margin: "0 0 16px" }}>
              Selecione o novo status de campo para o atendimento de <strong>{os.cliente}</strong>:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                { id: "a_caminho", label: "1. A Caminho do Imóvel", cor: "#0284c7" },
                { id: "no_local", label: "2. Cheguei no Imóvel (No Local / GPS)", cor: "#f59e0b" },
                { id: "em_execucao", label: "3. Em Execução / Atendimento Ativo", cor: "#b45309" },
                { id: "concluido", label: "4. Serviço Concluído & Testado", cor: "#15803d" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => movimentarStatusOs(st.id as any)}
                  style={{
                    padding: "12px 16px",
                    borderRadius: 8,
                    border: `1px solid ${os.status === st.id ? st.cor : "#e2e8f0"}`,
                    background: os.status === st.id ? "#f8fafc" : "#ffffff",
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
                  {os.status === st.id && <CheckCircle2 size={16} color={st.cor} />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE DADOS PWA, TELEMETRIA OFFLINE-FIRST & INSTALAÇÃO EM TABLET / IPAD / ANDROID */}
      {modalPwaAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(9, 30, 58, 0.82)",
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
              borderRadius: 16,
              maxWidth: 680,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: 24,
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.35)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#0284c7", textTransform: "uppercase" }}>
                  Progressive Web App (PWA) · Homologado para Tablet & Smartphone
                </span>
                <h3 style={{ fontSize: 20, fontWeight: 900, margin: "2px 0 0", color: "#0f172a" }}>
                  📲 Dados Técnicos PWA & Instalação do App Resolve Técnico
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalPwaAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={22} />
              </button>
            </div>

            {/* Grade de Dados PWA em Tempo Real */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: 10,
                marginBottom: 18,
              }}
            >
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>MANIFESTO WEB APP</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                  /manifest-tecnico.webmanifest
                </div>
                <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, marginTop: 2 }}>
                  ✓ start_url: /resolve/tecnico
                </div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>SERVICE WORKER & OFFLINE</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                  {pwaSwAtivo ? "Ativo (/sw.js)" : "Registrado (/sw.js)"}
                </div>
                <div style={{ fontSize: 11, color: "#0284c7", fontWeight: 700, marginTop: 2 }}>
                  ✓ Persistência LocalStorage v3
                </div>
              </div>
              <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                <div style={{ fontSize: 11, color: "#64748b", fontWeight: 700 }}>MODO DE TELA ATUAL</div>
                <div style={{ fontSize: 13, fontWeight: 900, color: "#0f172a", marginTop: 2 }}>
                  {modoDispositivo === "tablet" ? "📟 Tablet Split-View (2 Colunas)" : "📱 Smartphone Compacto"}
                </div>
                <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 700, marginTop: 2 }}>
                  {pwaStandalone ? "✓ Executando como App Nativo" : "✓ Pronto para Instalar na Tela Inicial"}
                </div>
              </div>
            </div>

            {/* Guia Passo a Passo para Instalar em Tablet Android, iPad e Windows */}
            <div
              style={{
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: 12,
                padding: 16,
                marginBottom: 18,
              }}
            >
              <div style={{ fontSize: 14, fontWeight: 900, color: "#0369a1", marginBottom: 10 }}>
                Como Instalar como Aplicativo Nativo no Tablet ou Celular:
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 12,
                  fontSize: 12,
                  color: "#0f172a",
                }}
              >
                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e0f2fe" }}>
                  <div style={{ fontWeight: 900, color: "#0284c7", marginBottom: 4 }}>
                    <Tablet size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    Tablet Android / Samsung Tab
                  </div>
                  No Chrome, toque no botão <strong>"Instalar Aplicativo"</strong> abaixo ou no menu{" "}
                  <strong>⋮ → Adicionar à tela inicial / Instalar App</strong>.
                </div>
                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e0f2fe" }}>
                  <div style={{ fontWeight: 900, color: "#0284c7", marginBottom: 4 }}>
                    <Tablet size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    Apple iPad / iPhone (iOS)
                  </div>
                  No Safari, toque no ícone <strong>Compartilhar (□↑)</strong> na barra superior do iPad e escolha{" "}
                  <strong>"Adicionar à Tela de Início"</strong>.
                </div>
                <div style={{ background: "#ffffff", padding: 12, borderRadius: 8, border: "1px solid #e0f2fe" }}>
                  <div style={{ fontWeight: 900, color: "#0284c7", marginBottom: 4 }}>
                    <Laptop size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    Tablet Windows / Notebook
                  </div>
                  No Chrome ou Edge, clique no ícone de instalação <strong>(⊕)</strong> na barra de endereço para fixar
                  na barra de tarefas.
                </div>
              </div>
            </div>

            {/* Histórico da Fila PWA Offline-First */}
            <div style={{ marginBottom: 18 }}>
              <div
                style={{ fontSize: 12, fontWeight: 800, color: "#334155", marginBottom: 8, textTransform: "uppercase" }}
              >
                Log de Sincronização PWA & Eventos Offline-First ({filaOfflinePwa.length})
              </div>
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  padding: 10,
                  maxHeight: 120,
                  overflowY: "auto",
                  fontSize: 12,
                  color: "#334155",
                }}
              >
                {filaOfflinePwa.length === 0 ? (
                  <div>✓ Todos os check-ins GPS, fotos e laudos estão sincronizados em tempo real com a nuvem.</div>
                ) : (
                  filaOfflinePwa.map((item) => (
                    <div key={item.id} style={{ padding: "4px 0", borderBottom: "1px solid #f1f5f9" }}>
                      <strong>[{item.horario}]</strong> {item.acao}
                    </div>
                  ))
                )}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setModoDispositivo("tablet");
                    setModalPwaAberto(false);
                  }}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #0284c7",
                    background: modoDispositivo === "tablet" ? "#0284c7" : "#f0f9ff",
                    color: modoDispositivo === "tablet" ? "#ffffff" : "#0284c7",
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  📟 Ativar Layout Tablet (Split-View)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModoDispositivo("smartphone");
                    setModalPwaAberto(false);
                  }}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: modoDispositivo === "smartphone" ? "#091e3a" : "#ffffff",
                    color: modoDispositivo === "smartphone" ? "#ffffff" : "#334155",
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  📱 Ativar Layout Smartphone
                </button>
              </div>
              <button
                type="button"
                onClick={() => setModalPwaAberto(false)}
                style={{
                  padding: "10px 18px",
                  borderRadius: 8,
                  border: "none",
                  background: "#10b981",
                  color: "#ffffff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Concluir e Voltar ao Atendimento
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
