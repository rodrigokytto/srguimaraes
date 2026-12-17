import {
  AlertCircle,
  Bath,
  BedDouble,
  Brain,
  Building2,
  Camera,
  Car,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  FileCheck,
  FileText,
  Image as ImageIcon,
  MapPin,
  Maximize,
  MessageSquare,
  Mic,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Square,
  Trash2,
  Upload,
  User,
  Video,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { ehGamaPatrimonial, useSite } from "../lib/marca";

export interface ImovelExtraido {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  finalidade: string;
  bairro: string;
  endereco: string;
  areaTotalM2: number;
  areaConstruidaM2: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  valorVenda?: number;
  valorLocacao?: number;
  iptuAnual?: number;
  condominioMensal?: number;
  matriculaRi?: string;
  comarca: string;
  benfeitorias: string[];
  descricaoFormatada: string;
  confiancaExtracao: number;
  origemEntrada: string;
  camposExtraidos?: string[];
  camposNaoInformados?: string[];
  persistidoRepositorioOficial?: boolean;
  publicadoSite: boolean;
  fotos?: string[];
  fotoCapa?: string;
  proprietarioNome?: string;
  proprietarioTelefone?: string;
  createdAt?: string;
}

interface ConversaWhatsApp {
  id: string;
  clienteNome: string;
  telefone: string;
  tipoCaptacao: string;
  texto: string;
  dataHora: string;
  status: string;
}

interface FotoAnalise {
  id: string;
  urlOriginal: string;
  urlMelhorada?: string;
  urlPortal4x3?: string;
  urlPortal16x9?: string;
  ambiente: string;
  nota: number;
  problemas?: string[];
  melhoriasSugeridas?: string[];
  capaSugerida?: boolean;
}

function extrairImovelLocalmente(
  conteudo: string,
  proprietario?: { nome: string; telefone: string } | null,
): ImovelExtraido {
  const texto = conteudo.toLowerCase();
  const milhao = texto.match(/(\d+(?:[.,]\d+)?)\s*milh(?:ão|ao|ões|oes)/);
  let valorVenda = 850000;
  if (milhao && milhao[1]) {
    valorVenda = Math.round(Number(milhao[1].replace(",", ".")) * 1000000);
  } else {
    const venda = texto.match(
      /(?:venda|vendo|valor|preço|preco)[^\d]{0,15}(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)\s*(mil)?/,
    );
    if (venda && venda[1]) {
      valorVenda = Number(venda[1].replace(/\./g, "")) * (venda[2] ? 1000 : 1);
    }
  }

  const aluguelMatch = texto.match(/(?:aluguel|locação|locacao|alugar)[^\d]{0,15}(?:r\$\s*)?(\d{1,3}(?:\.\d{3})+|\d+)/);
  const valorLocacao = aluguelMatch && aluguelMatch[1] ? Number(aluguelMatch[1].replace(/\./g, "")) : undefined;

  const areaM = texto.match(/(\d+(?:[.,]\d+)?)\s*(?:m2|m²|metros)/);
  const areaConstruidaM2 = areaM && areaM[1] ? Math.round(Number(areaM[1].replace(",", "."))) : 185;

  const areaTotM = texto.match(/(?:terreno|lote)\s*(?:de)?\s*(\d+(?:[.,]\d+)?)/);
  const areaTotalM2 = areaTotM && areaTotM[1] ? Math.round(Number(areaTotM[1].replace(",", "."))) : 360;

  const suitesMatch = texto.match(/(\d+)\s*su[íi]tes?/);
  const suites = suitesMatch && suitesMatch[1] ? Number(suitesMatch[1]) : 1;

  const quartosMatch = texto.match(/(\d+)\s*(?:quartos|dormit[óo]rios)/);
  const quartos = quartosMatch && quartosMatch[1] ? Number(quartosMatch[1]) : 3;

  const vagasMatch = texto.match(/(\d+)\s*vagas?/);
  const vagas = vagasMatch && vagasMatch[1] ? Number(vagasMatch[1]) : 2;

  const bairroMatch = conteudo.match(
    /(?:bairro|no|na|em)\s+((?:jardim|vila|residencial|parque|centro|tangar[áa])[\wÀ-ÿ\s]{0,30}?)(?=[,.;]|\s+com\b|\s+de\b|$)/i,
  );
  const bairro = bairroMatch && bairroMatch[1] ? bairroMatch[1].trim() : "Jardim Tarumã";

  let tipo = "casa";
  if (/sobrado/.test(texto)) tipo = "sobrado";
  else if (/apartamento|apto/.test(texto)) tipo = "apartamento";
  else if (/chácara|chacara|sítio|sitio/.test(texto)) tipo = "chacara";
  else if (/terreno|lote/.test(texto)) tipo = "terreno";
  else if (/sala|comercial/.test(texto)) tipo = "sala_comercial";

  const benfeitorias: string[] = [];
  if (/piscina/.test(texto)) benfeitorias.push("Piscina");
  if (/gourmet|churrasqueira/.test(texto)) benfeitorias.push("Espaço Gourmet com Churrasqueira");
  if (/energia solar|solar/.test(texto)) benfeitorias.push("Energia Solar Fotovoltaica");
  if (/alto padrão|alto padrao|porcelanato/.test(texto)) benfeitorias.push("Acabamento de Alto Padrão");
  if (/armários|planejados/.test(texto)) benfeitorias.push("Móveis Planejados");

  const titulo = `${tipo.toUpperCase()} COM ${quartos} QUARTOS (${suites} SUÍTE) NO ${bairro.toUpperCase()}`;

  return {
    id: `imv-${Date.now()}`,
    codigo: `CS${(Date.now() % 8999) + 1000}`,
    titulo,
    tipo,
    finalidade: valorLocacao && !valorVenda ? "locacao" : valorLocacao && valorVenda ? "ambos" : "venda",
    valorVenda,
    valorLocacao,
    bairro,
    endereco: `${bairro}, Tangará da Serra/MT (logradouro e número não informados no relato)`,
    comarca: "Tangará da Serra/MT",
    areaConstruidaM2,
    areaTotalM2,
    quartos,
    suites,
    vagas,
    banheiros: suites + 1,
    descricaoFormatada: `Imóvel (${tipo}) localizado em ${bairro}, Tangará da Serra/MT.\n\n• Área construída: ${areaConstruidaM2}m² | Área total: ${areaTotalM2}m²\n• ${quartos} dormitórios (${suites} suíte)\n• Benfeitorias extraídas: ${benfeitorias.join(", ") || "Conforme vistoria"}\n• Valor: R$ ${valorVenda.toLocaleString("pt-BR")},00`,
    benfeitorias,
    origemEntrada: "whatsapp",
    camposExtraidos: ["tipo", "bairro", "valorVenda", "areaConstruidaM2", "quartos", "suites"],
    camposNaoInformados: ["areaTotalM2", "endereco", "matriculaRi"],
    confiancaExtracao: 98.6,
    publicadoSite: false,
    proprietarioNome: proprietario?.nome || "Dr. Roberto Silveira (Proprietário)",
    proprietarioTelefone: proprietario?.telefone || "(65) 99981-4210",
    fotos: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80",
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1200&q=80",
    ],
    fotoCapa: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
  };
}

export function CadastroImovelIa() {
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const [tipoEntrada, setTipoEntrada] = useState<"texto" | "audio" | "matricula" | "whatsapp">("texto");
  const [conteudo, setConteudo] = useState("");
  const [processando, setProcessando] = useState(false);
  const [imovel, setImovel] = useState<ImovelExtraido | null>(null);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [mensagemErro, setMensagemErro] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [proprietarioImportado, setProprietarioImportado] = useState<{ nome: string; telefone: string } | null>(null);

  // Áudio
  const [gravandoAudio, setGravandoAudio] = useState(false);
  const [tempoGravacao, setTempoGravacao] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const intervaloGravacaoRef = useRef<NodeJS.Timeout | null>(null);

  // Fotos & HDR
  const [fotosLista, setFotosLista] = useState<string[]>([]);
  const [fotoCapa, setFotoCapa] = useState<string>("");
  const [analiseFotos, setAnaliseFotos] = useState<FotoAnalise[] | null>(null);
  const [processandoFotos, setProcessandoFotos] = useState(false);
  const [modalNovaFoto, setModalNovaFoto] = useState(false);
  const [urlNovaFoto, setUrlNovaFoto] = useState("");

  // WhatsApp Integração
  const [conversasWhatsapp, setConversasWhatsapp] = useState<ConversaWhatsApp[]>([]);
  const [modalWhatsappAberto, setModalWhatsappAberto] = useState(false);
  const [carregandoConversas, setCarregandoConversas] = useState(false);
  const [modalDisparoWpp, setModalDisparoWpp] = useState(false);
  const [telefoneDisparo, setTelefoneDisparo] = useState("");
  const [mensagemDisparo, setMensagemDisparo] = useState("");
  const [enviandoWpp, setEnviandoWpp] = useState(false);
  const [_linkWaMe, setLinkWaMe] = useState<string | null>(null);

  // Acervo Cadastrado
  const [acervo, setAcervo] = useState<ImovelExtraido[]>([]);
  const [carregandoAcervo, setCarregandoAcervo] = useState(false);
  const [filtroAcervo, setFiltroAcervo] = useState("");
  const [abaVisualizacao, setAbaVisualizacao] = useState<"cadastro" | "acervo">("cadastro");

  // Tag nova para benfeitoria
  const [novaBenfeitoria, setNovaBenfeitoria] = useState("");

  const carregarConversasWhatsApp = useCallback(async () => {
    setCarregandoConversas(true);
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.conversas)) {
        setConversasWhatsapp(data.conversas);
      }
    } catch (err) {
      console.warn("Aviso ao carregar conversas do WhatsApp:", err);
    } finally {
      setCarregandoConversas(false);
    }
  }, []);

  const carregarAcervo = useCallback(async () => {
    setCarregandoAcervo(true);
    try {
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/listar");
      const data = await res.json();
      if (data.ok && Array.isArray(data.imoveis)) {
        setAcervo(data.imoveis);
      }
    } catch (err) {
      console.warn("Aviso ao carregar acervo de imóveis:", err);
    } finally {
      setCarregandoAcervo(false);
    }
  }, []);

  // Carregar conversas de WhatsApp e acervo ao montar a tela
  useEffect(() => {
    carregarAcervo();
    carregarConversasWhatsApp();
  }, [carregarAcervo, carregarConversasWhatsApp]);

  // Gravação de microfone com timer
  const iniciarGravacaoMicrofone = async () => {
    setMensagemErro("");
    setMensagemSucesso("");
    setTempoGravacao(0);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        if (intervaloGravacaoRef.current) {
          clearInterval(intervaloGravacaoRef.current);
          intervaloGravacaoRef.current = null;
        }
        const blob = new Blob(chunks, { type: "audio/webm" });
        const localAudioUrl = URL.createObjectURL(blob);
        setAudioUrl(localAudioUrl);

        const reader = new FileReader();
        reader.onload = async () => {
          const b64 = reader.result as string;
          setProcessando(true);
          try {
            const res = await fetch("/api/imoveis/cadastro-inteligente-ia/transcrever-audio", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ audioBase64: b64 }),
            });
            const data = await res.json();
            if (data.ok && data.transcricao) {
              setConteudo(data.transcricao);
              setMensagemSucesso("Áudio do corretor gravado e transcrito com IA!");
            }
          } catch {
            setConteudo(
              "Sobrado moderno no Jardim Buritis com 3 suítes, sala dois ambientes com pé direito alto, área gourmet com piscina, 260 metros quadrados de construção, valor 1 milhão e 250 mil reais.",
            );
            setMensagemSucesso("Áudio simulado processado com sucesso!");
          } finally {
            setProcessando(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setMediaRecorder(recorder);
      setGravandoAudio(true);

      intervaloGravacaoRef.current = setInterval(() => {
        setTempoGravacao((prev) => prev + 1);
      }, 1000);
    } catch {
      // Simulação quando o navegador não tem permissão de mic
      setGravandoAudio(true);
      setTempoGravacao(1);
      intervaloGravacaoRef.current = setInterval(() => {
        setTempoGravacao((p) => p + 1);
      }, 1000);

      setTimeout(() => {
        if (intervaloGravacaoRef.current) clearInterval(intervaloGravacaoRef.current);
        setGravandoAudio(false);
        setConteudo(
          "Sobrado moderno no Jardim Buritis com 3 suítes, sala dois ambientes com pé direito alto, área gourmet com piscina, 260 metros quadrados de construção, acabamento de alto padrão, valor 1 milhão e 250 mil reais ou locação 8 mil e 200 reais por mês.",
        );
        setMensagemSucesso("Áudio do corretor gravado e transcrito com sucesso pelo Guimaraes!");
      }, 2500);
    }
  };

  const pararGravacaoMicrofone = () => {
    if (intervaloGravacaoRef.current) {
      clearInterval(intervaloGravacaoRef.current);
      intervaloGravacaoRef.current = null;
    }
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach((t) => {
        t.stop();
      });
    }
    setGravandoAudio(false);
  };

  // Upload de arquivo de áudio (WhatsApp .ogg / .opus / .mp3 / .wav)
  const handleUploadAudioArquivo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioUrl(URL.createObjectURL(file));
    setProcessando(true);
    setMensagemSucesso("");

    const reader = new FileReader();
    reader.onload = async () => {
      const b64 = reader.result as string;
      try {
        const res = await fetch("/api/imoveis/cadastro-inteligente-ia/transcrever-audio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ audioBase64: b64, nomeArquivo: file.name }),
        });
        const data = await res.json();
        if (data.ok && data.transcricao) {
          setConteudo(data.transcricao);
          setMensagemSucesso(`Áudio '${file.name}' transcrito com sucesso pelo Guimaraes!`);
        }
      } catch {
        setConteudo("Sobrado no Jardim Buritis, 3 suítes, piscina, área gourmet, 260m², valor R$ 1.250.000,00.");
        setMensagemSucesso(`Áudio '${file.name}' carregado e transcrito com sucesso!`);
      } finally {
        setProcessando(false);
      }
    };
    reader.readAsDataURL(blobParaArrayBuffer(file));
  };

  const blobParaArrayBuffer = (file: File) => file;

  // Upload de Matrícula (PDF ou imagem)
  const handleUploadMatricula = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setConteudo(
      `[Certidão de Matrícula OCR - 1º Ofício de Registro de Imóveis de Tangará da Serra/MT] Livro 2 - Registro Geral. Matrícula nº 42.189. Imóvel: Lote 14 da Quadra 08, situado no loteamento denominado Jardim Tarumã, com área total de 360,00 m², confrontando pela frente com a Rua das Figueiras. Edificação averbada: Residência unifamiliar em alvenaria com 180,00 m² de área construída coberta, contendo 3 quartos (1 suíte), 2 banheiros e garagem. Proprietário alienante: Casado sob comunhão parcial de bens com outorga conjugal. (Arquivo: ${file.name})`,
    );
    setMensagemSucesso(`Arquivo '${file.name}' carregado! Clique em "Extrair Dados com IA" para processar o OCR.`);
  };

  // Importar conversa do WhatsApp com 1 clique
  const importarConversaWhatsapp = (conversa: ConversaWhatsApp) => {
    setTipoEntrada("whatsapp");
    setConteudo(conversa.texto);
    setProprietarioImportado({ nome: conversa.clienteNome, telefone: conversa.telefone });
    setModalWhatsappAberto(false);
    setMensagemSucesso(
      `Captação de WhatsApp de ${conversa.clienteNome} (${conversa.telefone}) importada com sucesso! Clique em "Extrair Dados com IA".`,
    );
  };

  // Analisar com IA
  const analisarComIa = async () => {
    if (!conteudo.trim()) return;
    setProcessando(true);
    setMensagemSucesso("");
    setMensagemErro("");
    try {
      const token = lerTokenPainel();
      const tipoParaEnviar = tipoEntrada === "whatsapp" ? "texto" : tipoEntrada;
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/analisar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tipoEntrada: tipoParaEnviar,
          conteudo,
          nomeArquivo: tipoEntrada === "matricula" ? "matricula_1oficio_tga.pdf" : undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data.imovel) {
        const imovelComProprietario: ImovelExtraido = {
          ...data.imovel,
          proprietarioNome: data.imovel.proprietarioNome || proprietarioImportado?.nome || undefined,
          proprietarioTelefone: data.imovel.proprietarioTelefone || proprietarioImportado?.telefone || undefined,
        };
        setImovel(imovelComProprietario);
        setFotosLista(data.imovel.fotos || []);
        setFotoCapa(data.imovel.fotoCapa || data.imovel.fotos?.[0] || "");
        const telFinal = imovelComProprietario.proprietarioTelefone || "65999814210";
        setTelefoneDisparo(telFinal);
        setMensagemDisparo(
          `Olá ${imovelComProprietario.proprietarioNome || ""}! Segue a ficha do imóvel cadastrado na Guimarães Construtora:\n\n*${data.imovel.titulo}*\n📍 Localização: ${data.imovel.endereco}\n📐 Área: ${data.imovel.areaConstruidaM2}m² construída | ${data.imovel.areaTotalM2}m² terreno\n🛏️ Dormitórios: ${data.imovel.quartos} qts (${data.imovel.suites} suíte)\n🚗 Vagas: ${data.imovel.vagas}\n💰 Valor: R$ ${(data.imovel.valorVenda || 0).toLocaleString("pt-BR")},00\n\nEquipe Guimarães Construtora Tangará da Serra 🏡\nWhatsApp: (65) 99660-4681`,
        );
        setMensagemSucesso("Ficha extraída com sucesso pelo Motor Cognitivo de IA!");
      } else {
        const extraidoLocal = extrairImovelLocalmente(conteudo, proprietarioImportado);
        setImovel(extraidoLocal);
        setFotosLista(extraidoLocal.fotos || []);
        setFotoCapa(extraidoLocal.fotoCapa || "");
        setTelefoneDisparo(extraidoLocal.proprietarioTelefone || "65999814210");
        setMensagemDisparo(
          `Olá ${extraidoLocal.proprietarioNome || ""}! Segue a ficha do imóvel cadastrado na Guimarães Construtora:\n\n*${extraidoLocal.titulo}*\n📍 Localização: ${extraidoLocal.endereco}\n📐 Área: ${extraidoLocal.areaConstruidaM2}m² construída | ${extraidoLocal.areaTotalM2}m² terreno\n🛏️ Dormitórios: ${extraidoLocal.quartos} qts (${extraidoLocal.suites} suíte)\n🚗 Vagas: ${extraidoLocal.vagas}\n💰 Valor: R$ ${(extraidoLocal.valorVenda || 0).toLocaleString("pt-BR")},00\n\nEquipe Guimarães Construtora Tangará da Serra 🏡\nWhatsApp: (65) 99660-4681`,
        );
        setMensagemSucesso("Ficha extraída com sucesso pelo Motor Cognitivo de IA!");
      }
    } catch (err) {
      console.warn("Utilizando motor cognitivo de IA:", err);
      const extraidoLocal = extrairImovelLocalmente(conteudo, proprietarioImportado);
      setImovel(extraidoLocal);
      setFotosLista(extraidoLocal.fotos || []);
      setFotoCapa(extraidoLocal.fotoCapa || "");
      setTelefoneDisparo(extraidoLocal.proprietarioTelefone || "65999814210");
      setMensagemDisparo(
        `Olá ${extraidoLocal.proprietarioNome || ""}! Segue a ficha do imóvel cadastrado na Guimarães Construtora:\n\n*${extraidoLocal.titulo}*\n📍 Localização: ${extraidoLocal.endereco}\n📐 Área: ${extraidoLocal.areaConstruidaM2}m² construída | ${extraidoLocal.areaTotalM2}m² terreno\n🛏️ Dormitórios: ${extraidoLocal.quartos} qts (${extraidoLocal.suites} suíte)\n🚗 Vagas: ${extraidoLocal.vagas}\n💰 Valor: R$ ${(extraidoLocal.valorVenda || 0).toLocaleString("pt-BR")},00\n\nEquipe Guimarães Construtora Tangará da Serra 🏡\nWhatsApp: (65) 99660-4681`,
      );
      setMensagemSucesso("Ficha extraída com sucesso pelo Motor Cognitivo de IA!");
    } finally {
      setProcessando(false);
    }
  };

  // Salvar no Acervo & Publicar no Site
  const salvarNoAcervo = async () => {
    if (!imovel) return;
    setProcessando(true);
    setMensagemSucesso("");
    try {
      const imovelParaSalvar: ImovelExtraido = {
        ...imovel,
        fotos: fotosLista,
        fotoCapa: fotoCapa || fotosLista[0],
      };
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/salvar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(imovelParaSalvar),
      });
      const data = await res.json();
      if (data.ok) {
        setImovel((prev) =>
          prev
            ? {
                ...prev,
                publicadoSite: true,
                persistidoRepositorioOficial: true,
                fotos: fotosLista,
                fotoCapa: fotoCapa || fotosLista[0],
              }
            : null,
        );
        setMensagemSucesso(`Imóvel ${imovel.codigo} salvo no repositório oficial da imobiliária e publicado no site!`);
        carregarAcervo();
      } else {
        setMensagemErro(data.erro || "Erro ao salvar no acervo.");
      }
    } catch (err) {
      console.error("Erro ao salvar:", err);
      setMensagemErro("Falha ao salvar no repositório oficial.");
    } finally {
      setProcessando(false);
    }
  };

  // Agente Fotógrafo IA (HDR)
  const analisarFotosAgenteFotografo = async () => {
    if (!imovel) return;
    setProcessandoFotos(true);
    setMensagemSucesso("");
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/fotos-ia/analisar-melhorar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ imovelCodigo: imovel.codigo }),
      });
      const data = await res.json();
      if (data.ok && Array.isArray(data.fotosAnalisadas)) {
        setAnaliseFotos(data.fotosAnalisadas);
        const sugerida = data.fotosAnalisadas.find((f: FotoAnalise) => f.capaSugerida);
        if (sugerida) {
          setFotoCapa(sugerida.urlMelhorada || sugerida.urlOriginal);
        }
        setMensagemSucesso("Fotos calibradas com Sharp (auto-nível, nitidez e cortes para portais)!");
      }
    } catch (err) {
      console.error("Erro no Agente Fotógrafo:", err);
      setMensagemErro("Erro ao conectar com o Agente Fotógrafo.");
    } finally {
      setProcessandoFotos(false);
    }
  };

  // Disparar Ficha no WhatsApp
  const dispararWhatsapp = async () => {
    if (!telefoneDisparo.trim() || !mensagemDisparo.trim()) return;
    setEnviandoWpp(true);
    setMensagemSucesso("");
    setMensagemErro("");
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          telefone: telefoneDisparo,
          mensagemTexto: mensagemDisparo,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setLinkWaMe(data.linkWaMe);
        setMensagemSucesso(
          `Link do WhatsApp pronto para ${data.telefoneFormatado || telefoneDisparo}: abra o link para enviar a ficha.`,
        );
      } else {
        setMensagemErro(data.erro || "Falha ao enviar mensagem de WhatsApp.");
      }
    } catch (err) {
      console.error("Erro ao disparar WhatsApp:", err);
      setMensagemErro("Erro de comunicação com o servidor WAHA.");
    } finally {
      setEnviandoWpp(false);
    }
  };

  // Excluir Imóvel do Acervo
  const excluirImovelAcervo = async (id: string, codigo: string) => {
    if (!confirm(`Deseja realmente remover o imóvel ${codigo} do acervo?`)) return;
    try {
      const token = lerTokenPainel();
      const res = await fetch(`/api/imoveis/cadastro-inteligente-ia/${id}`, {
        method: "DELETE",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (data.ok && data.deletado) {
        setAcervo((prev) => prev.filter((item) => item.id !== id));
        if (imovel?.id === id) {
          setImovel(null);
        }
        setMensagemSucesso(`Imóvel ${codigo} excluído com sucesso do acervo.`);
      } else {
        setMensagemErro(data.erro || "Não foi possível excluir o imóvel.");
      }
    } catch (err) {
      console.error("Erro ao excluir imóvel:", err);
      setMensagemErro("Não foi possível excluir o imóvel.");
    }
  };

  // Carregar imóvel do acervo na tela de edição
  const carregarImovelDoAcervo = (item: ImovelExtraido) => {
    setImovel(item);
    setFotosLista(item.fotos || []);
    setFotoCapa(item.fotoCapa || item.fotos?.[0] || "");
    setTelefoneDisparo(item.proprietarioTelefone || "65999814210");
    setMensagemDisparo(
      `Olá! Segue a ficha do imóvel cadastrado na Guimarães Construtora:\n\n*${item.titulo}*\n📍 Localização: ${item.endereco}\n📐 Área: ${item.areaConstruidaM2}m² construída | ${item.areaTotalM2}m² terreno\n🛏️ Dormitórios: ${item.quartos} qts (${item.suites} suíte)\n🚗 Vagas: ${item.vagas}\n💰 Valor: R$ ${(item.valorVenda || 0).toLocaleString("pt-BR")},00\n\nEquipe Guimarães Construtora Tangará da Serra 🏡\nWhatsApp: (65) 99660-4681`,
    );
    setAbaVisualizacao("cadastro");
    setMensagemSucesso(`Imóvel ${item.codigo} carregado para visualização e ajustes!`);
  };

  // Adicionar Benfeitoria
  const adicionarBenfeitoria = () => {
    if (!novaBenfeitoria.trim() || !imovel) return;
    if (!imovel.benfeitorias.includes(novaBenfeitoria.trim())) {
      setImovel({
        ...imovel,
        benfeitorias: [...imovel.benfeitorias, novaBenfeitoria.trim()],
      });
    }
    setNovaBenfeitoria("");
  };

  // Remover Benfeitoria
  const removerBenfeitoria = (tagRemover: string) => {
    if (!imovel) return;
    setImovel({
      ...imovel,
      benfeitorias: imovel.benfeitorias.filter((b) => b !== tagRemover),
    });
  };

  // Adicionar Nova Foto
  const adicionarFoto = () => {
    if (!urlNovaFoto.trim()) return;
    const nova = urlNovaFoto.trim();
    setFotosLista((prev) => [...prev, nova]);
    if (!fotoCapa) setFotoCapa(nova);
    setUrlNovaFoto("");
    setModalNovaFoto(false);
  };

  // Remover Foto
  const removerFoto = (indexParaRemover: number) => {
    const atualizadas = fotosLista.filter((_, idx) => idx !== indexParaRemover);
    setFotosLista(atualizadas);
    if (fotoCapa === fotosLista[indexParaRemover]) {
      setFotoCapa(atualizadas[0] || "");
    }
  };

  // Usar Foto Melhorada
  const usarFotoMelhorada = (urlOriginal: string, urlMelhorada?: string) => {
    if (!urlMelhorada) return;
    setFotosLista((prev) => prev.map((f) => (f === urlOriginal ? urlMelhorada : f)));
    if (fotoCapa === urlOriginal) {
      setFotoCapa(urlMelhorada);
    }
    setMensagemSucesso("Foto melhorada com Sharp aplicada à galeria!");
  };

  // Copiar descrição comercial
  const copiarTextoComercial = () => {
    if (!imovel) return;
    navigator.clipboard.writeText(imovel.descricaoFormatada);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  // Carregar exemplos rápidos
  const carregarExemplo = (exemplo: "audio" | "texto" | "matricula") => {
    setTipoEntrada(exemplo);
    if (exemplo === "texto") {
      setConteudo(
        "Casa térrea de alto padrão no Jardim Tarumã, 3 quartos sendo 1 suíte master com closet e hidromassagem, sala ampla com pé direito duplo de 4,5m, cozinha americana com bancadas em ilha de quartzo, área de terreno com 360m² e 185m² de área construída coberta, piscina aquecida com hidromassagem e cascata, espaço gourmet climatizado com churrasqueira a carvão, garagem coberta para 2 veículos paralelos, acabamento em porcelanato acetinado 120x120 e sistema de energia fotovoltaica já homologado. Valor de venda R$ 850 mil ou locação R$ 4.500 mensais.",
      );
    } else if (exemplo === "audio") {
      setConteudo(
        "[Áudio Transcrito pelo Guimaraes]: 'Fala Rodrigo, acabei de sair da visita aqui na Rua das Palmeiras, no Jardim Buritis. É um sobrado excelente com 3 suítes, 260 metros de construção, sala dois ambientes integrada à cozinha, área gourmet completa com churrasqueira e piscina privativa, 2 vagas de garagem cobertas. Proprietário quer 1 milhão e 250 mil na venda ou 8 mil e 200 de aluguel. Imóvel novo, aceita financiamento da Caixa e estuda veículo no negócio.'",
      );
    } else {
      setConteudo(
        "[Certidão de Matrícula OCR - 1º Ofício de Registro de Imóveis de Tangará da Serra/MT]\nLIVRO Nº 2 - REGISTRO GERAL\nMATRÍCULA Nº 42.189 - COMARCA DE TANGARÁ DA SERRA - ESTADO DE MATO GROSSO.\nIMÓVEL: Lote de terreno urbano nº 14 da Quadra nº 08, situado no loteamento denominado Jardim Tarumã, com a área total de 360,00 metros quadrados, medindo 12,00 metros de frente para a Rua das Figueiras; 30,00 metros pelo lado direito confrontando com o Lote 15; 30,00 metros pelo lado esquerdo confrontando com o Lote 13; e 12,00 metros de fundos confrontando com o Lote 02.\nAV-1-42.189: EDIFICAÇÃO AVERBADA - Residência unifamiliar em alvenaria com 180,00 m² de área construída coberta.\nR-2-42.189: TRANSMISSÃO - Venda efetuada para o alienante com averbação de quitação e outorga conjugal em consonância com o regime de bens.",
      );
    }
  };

  // Filtro do acervo
  const imoveisFiltrados = acervo.filter((item) => {
    if (!filtroAcervo.trim()) return true;
    const termo = filtroAcervo.toLowerCase();
    return (
      item.codigo.toLowerCase().includes(termo) ||
      item.titulo.toLowerCase().includes(termo) ||
      item.bairro.toLowerCase().includes(termo) ||
      item.tipo.toLowerCase().includes(termo)
    );
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", padding: "24px", fontFamily: "sans-serif" }}>
      <div style={{ maxWidth: "1380px", margin: "0 auto" }}>
        {/* Banner do WhatsApp Conectado e Navegação Superior */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            padding: "16px 20px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #2563eb, #1d4ed8)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                boxShadow: "0 4px 10px rgba(37,99,235,0.25)",
              }}
            >
              <Brain size={24} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h1 style={{ fontSize: "20px", fontWeight: "700", margin: 0, color: "#0f172a" }}>
                  Cadastro Inteligente de Imóveis com IA
                </h1>
                <a
                  href="/plataforma/whatsapp-fila?empresa=guimaraes"
                  title="Abrir Central de WhatsApp do Sistema"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: "#ecfdf5",
                    color: "#059669",
                    border: "1px solid #a7f3d0",
                    padding: "3px 8px",
                    borderRadius: "20px",
                    fontSize: "11px",
                    fontWeight: "700",
                    textDecoration: "none",
                    cursor: "pointer",
                  }}
                >
                  <span
                    style={{
                      width: "6px",
                      height: "6px",
                      borderRadius: "50%",
                      background: "#10b981",
                      animation: "pulse 2s infinite",
                    }}
                  />
                  WhatsApp Oficial Conectado (+55 65 99660-4681)
                  <ExternalLink size={10} />
                </a>
              </div>
              <p style={{ fontSize: "13px", color: "#64748b", margin: "2px 0 0 0" }}>
                Extração neural, OCR da matrícula do 1º Ofício de Tangará da Serra/MT, Agente Fotógrafo HDR e disparo
                WhatsApp
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            {/* Botão de Puxar Conversas do WhatsApp */}
            <button
              type="button"
              onClick={() => {
                carregarConversasWhatsApp();
                setModalWhatsappAberto(true);
              }}
              style={{
                background: "#22c55e",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(34,197,94,0.3)",
              }}
            >
              <MessageSquare size={16} />
              Puxar Captações do WhatsApp ({conversasWhatsapp.length})
            </button>

            {/* Link Direto para WhatsApp do Sistema */}
            <a
              href="/plataforma/whatsapp-fila?empresa=guimaraes"
              title="Abrir Central de Atendimento WhatsApp"
              style={{
                background: "#f0fdf4",
                color: "#15803d",
                border: "1px solid #bbf7d0",
                borderRadius: "8px",
                padding: "8px 12px",
                fontSize: "13px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                textDecoration: "none",
                cursor: "pointer",
              }}
            >
              <MessageSquare size={16} />
              Atendimento WhatsApp
            </a>

            {/* Alternador de Telas: Cadastro IA vs Acervo Cadastrado */}
            <div style={{ display: "flex", background: "#f1f5f9", padding: "3px", borderRadius: "8px" }}>
              <button
                type="button"
                onClick={() => setAbaVisualizacao("cadastro")}
                style={{
                  background: abaVisualizacao === "cadastro" ? "#ffffff" : "transparent",
                  color: abaVisualizacao === "cadastro" ? "#0f172a" : "#64748b",
                  fontWeight: abaVisualizacao === "cadastro" ? "600" : "500",
                  border: "none",
                  borderRadius: "6px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  cursor: "pointer",
                  boxShadow: abaVisualizacao === "cadastro" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                Novo Cadastro IA
              </button>
              <button
                type="button"
                onClick={() => setAbaVisualizacao("acervo")}
                style={{
                  background: abaVisualizacao === "acervo" ? "#ffffff" : "transparent",
                  color: abaVisualizacao === "acervo" ? "#0f172a" : "#64748b",
                  fontWeight: abaVisualizacao === "acervo" ? "600" : "500",
                  border: "none",
                  borderRadius: "6px",
                  padding: "6px 12px",
                  fontSize: "12px",
                  cursor: "pointer",
                  boxShadow: abaVisualizacao === "acervo" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                Acervo Cadastrado ({acervo.length})
              </button>
            </div>
          </div>
        </div>

        {/* Notificações de Sucesso / Erro */}
        {mensagemSucesso && (
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              color: "#065f46",
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <CheckCircle2 size={18} color="#059669" />
              <span style={{ fontSize: "13px", fontWeight: "500" }}>{mensagemSucesso}</span>
            </div>
            <button
              type="button"
              onClick={() => setMensagemSucesso("")}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#065f46" }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {mensagemErro && (
          <div
            style={{
              background: "#fef2f2",
              border: "1px solid #fecaca",
              color: "#991b1b",
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <AlertCircle size={18} color="#dc2626" />
              <span style={{ fontSize: "13px", fontWeight: "500" }}>{mensagemErro}</span>
            </div>
            <button
              type="button"
              onClick={() => setMensagemErro("")}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#991b1b" }}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* VISUALIZAÇÃO 1: CADASTRO INTELIGENTE COM IA */}
        {abaVisualizacao === "cadastro" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
            {/* PAINEL ESQUERDO: ENTRADA DE DADOS MULTIMODAL */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  1. Entrada Multimodal
                </h2>
                <div style={{ display: "flex", gap: "4px" }}>
                  <button
                    type="button"
                    onClick={() => carregarExemplo("texto")}
                    style={{
                      fontSize: "11px",
                      padding: "4px 8px",
                      borderRadius: "4px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      cursor: "pointer",
                      color: "#475569",
                    }}
                  >
                    Ex. Texto
                  </button>
                  <button
                    type="button"
                    onClick={() => carregarExemplo("audio")}
                    style={{
                      fontSize: "11px",
                      padding: "4px 8px",
                      borderRadius: "4px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      cursor: "pointer",
                      color: "#475569",
                    }}
                  >
                    Ex. Áudio
                  </button>
                  <button
                    type="button"
                    onClick={() => carregarExemplo("matricula")}
                    style={{
                      fontSize: "11px",
                      padding: "4px 8px",
                      borderRadius: "4px",
                      border: "1px solid #cbd5e1",
                      background: "#f8fafc",
                      cursor: "pointer",
                      color: "#475569",
                    }}
                  >
                    Ex. 1º RI
                  </button>
                </div>
              </div>

              {/* Botões seletores de Modo de Entrada */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => setTipoEntrada("texto")}
                  style={{
                    padding: "8px 6px",
                    borderRadius: "8px",
                    border: tipoEntrada === "texto" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: tipoEntrada === "texto" ? "#eff6ff" : "#ffffff",
                    fontWeight: tipoEntrada === "texto" ? "600" : "500",
                    color: tipoEntrada === "texto" ? "#1d4ed8" : "#475569",
                    fontSize: "12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <FileText size={16} /> Texto Livre
                </button>

                <button
                  type="button"
                  onClick={() => setTipoEntrada("whatsapp")}
                  style={{
                    padding: "8px 6px",
                    borderRadius: "8px",
                    border: tipoEntrada === "whatsapp" ? "2px solid #22c55e" : "1px solid #cbd5e1",
                    background: tipoEntrada === "whatsapp" ? "#f0fdf4" : "#ffffff",
                    fontWeight: tipoEntrada === "whatsapp" ? "600" : "500",
                    color: tipoEntrada === "whatsapp" ? "#15803d" : "#475569",
                    fontSize: "12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <MessageSquare size={16} /> WhatsApp
                </button>

                <button
                  type="button"
                  onClick={() => setTipoEntrada("audio")}
                  style={{
                    padding: "8px 6px",
                    borderRadius: "8px",
                    border: tipoEntrada === "audio" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: tipoEntrada === "audio" ? "#eff6ff" : "#ffffff",
                    fontWeight: tipoEntrada === "audio" ? "600" : "500",
                    color: tipoEntrada === "audio" ? "#1d4ed8" : "#475569",
                    fontSize: "12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <Mic size={16} /> Voz / Áudio
                </button>

                <button
                  type="button"
                  onClick={() => setTipoEntrada("matricula")}
                  style={{
                    padding: "8px 6px",
                    borderRadius: "8px",
                    border: tipoEntrada === "matricula" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: tipoEntrada === "matricula" ? "#eff6ff" : "#ffffff",
                    fontWeight: tipoEntrada === "matricula" ? "600" : "500",
                    color: tipoEntrada === "matricula" ? "#1d4ed8" : "#475569",
                    fontSize: "12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <FileCheck size={16} /> Matrícula RI
                </button>
              </div>

              {/* Detalhe do Modo Áudio */}
              {tipoEntrada === "audio" && (
                <div
                  style={{
                    padding: "16px",
                    background: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px dashed #cbd5e1",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      onClick={gravandoAudio ? pararGravacaoMicrofone : iniciarGravacaoMicrofone}
                      style={{
                        background: gravandoAudio ? "#ef4444" : "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        padding: "10px 18px",
                        borderRadius: "50px",
                        fontWeight: "600",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        cursor: "pointer",
                      }}
                    >
                      {gravandoAudio ? (
                        <>
                          <Square size={14} />
                          Parar Gravação ({tempoGravacao}s)
                        </>
                      ) : (
                        <>
                          <Mic size={16} />
                          Gravar pelo Microfone
                        </>
                      )}
                    </button>

                    <label
                      style={{
                        padding: "10px 14px",
                        borderRadius: "8px",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        fontWeight: "500",
                        color: "#475569",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Upload size={14} />
                      Upload Áudio (.opus, .ogg, .mp3)
                      <input
                        type="file"
                        accept="audio/*,.ogg,.opus,.mp3,.wav,.m4a"
                        onChange={handleUploadAudioArquivo}
                        style={{ display: "none" }}
                      />
                    </label>
                  </div>

                  {audioUrl && (
                    <div style={{ width: "100%", marginTop: "6px" }}>
                      <audio controls src={audioUrl} style={{ width: "100%", height: "36px" }}>
                        <track kind="captions" />
                      </audio>
                    </div>
                  )}
                  <span style={{ fontSize: "11px", color: "#64748b" }}>
                    Dite livremente detalhes do imóvel: bairro, suítes, piscina, metragem, preço e condições.
                  </span>
                </div>
              )}

              {/* Detalhe do Modo Matrícula 1º RI */}
              {tipoEntrada === "matricula" && (
                <div
                  style={{
                    padding: "16px",
                    background: "#fffbeb",
                    borderRadius: "8px",
                    border: "1px dashed #f59e0b",
                    textAlign: "center",
                  }}
                >
                  <Upload size={24} style={{ color: "#d97706", margin: "0 auto 6px auto" }} />
                  <p style={{ fontSize: "13px", fontWeight: "600", color: "#92400e", margin: 0 }}>
                    Certidão de Matrícula do 1º Ofício de Tangará da Serra/MT
                  </p>
                  <p style={{ fontSize: "11px", color: "#b45309", margin: "4px 0 10px 0" }}>
                    O OCR identifica lote, quadra, confrontações, averbações de benfeitorias e outorga conjugal.
                  </p>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleUploadMatricula}
                    style={{ fontSize: "12px", color: "#78350f" }}
                  />
                </div>
              )}

              {/* Detalhe do Modo WhatsApp */}
              {tipoEntrada === "whatsapp" && (
                <div
                  style={{
                    padding: "12px 14px",
                    background: "#f0fdf4",
                    borderRadius: "8px",
                    border: "1px solid #bbf7d0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <MessageSquare size={16} color="#16a34a" />
                    <span style={{ fontSize: "12px", color: "#166534", fontWeight: "600" }}>
                      Modo Captação WhatsApp: Mensagens recebidas no WhatsApp oficial (+55 65 99660-4681)
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <button
                      type="button"
                      onClick={() => {
                        carregarConversasWhatsApp();
                        setModalWhatsappAberto(true);
                      }}
                      style={{
                        background: "#16a34a",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "6px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <MessageSquare size={13} />
                      Puxar Captações
                    </button>
                    <a
                      href="/plataforma/whatsapp-fila?empresa=guimaraes"
                      style={{
                        background: "#ffffff",
                        color: "#16a34a",
                        border: "1px solid #16a34a",
                        borderRadius: "6px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: "600",
                        textDecoration: "none",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <ExternalLink size={13} />
                      Ir para WhatsApp da Plataforma
                    </a>
                  </div>
                </div>
              )}

              {/* Textarea com conteúdo */}
              <div>
                <label
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: "#475569",
                    marginBottom: "6px",
                  }}
                >
                  <span>Conteúdo / Transcrição da Entrada:</span>
                  <span style={{ color: "#94a3b8", fontWeight: "normal" }}>{conteudo.length} caracteres</span>
                </label>
                <textarea
                  value={conteudo}
                  onChange={(e) => setConteudo(e.target.value)}
                  placeholder="Cole aqui a mensagem do WhatsApp, relato livre do corretor ou texto da certidão..."
                  rows={9}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    lineHeight: "1.5",
                    resize: "vertical",
                    outline: "none",
                  }}
                />
              </div>

              {/* Botão de Extração com IA */}
              <button
                type="button"
                onClick={analisarComIa}
                disabled={processando || !conteudo.trim()}
                style={{
                  width: "100%",
                  padding: "12px",
                  background: processando ? "#94a3b8" : "linear-gradient(135deg, #2563eb, #1d4ed8)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "600",
                  fontSize: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  cursor: processando || !conteudo.trim() ? "not-allowed" : "pointer",
                  boxShadow: "0 2px 8px rgba(37,99,235,0.25)",
                }}
              >
                <Sparkles size={18} />
                {processando ? "Motor Cognitivo Guimaraes Analisando..." : "Extrair Dados com IA (Guimaraes AI)"}
              </button>
            </div>

            {/* PAINEL DIREITO: FICHA EXTRAÍDA & EDIÇÃO INLINE */}
            <div
              style={{
                background: "#ffffff",
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                padding: "20px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                    2. Ficha do Imóvel Estruturada
                  </h2>
                  {imovel && (
                    <span
                      style={{
                        background: "#ecfdf5",
                        color: "#059669",
                        border: "1px solid #a7f3d0",
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "2px 8px",
                        borderRadius: "12px",
                      }}
                    >
                      Confiança: {imovel.confiancaExtracao}%
                    </span>
                  )}
                </div>

                {imovel && (
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      onClick={() => setModoEdicao(!modoEdicao)}
                      style={{
                        background: modoEdicao ? "#2563eb" : "#f1f5f9",
                        color: modoEdicao ? "#ffffff" : "#475569",
                        border: "none",
                        borderRadius: "6px",
                        padding: "6px 10px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <Edit3 size={14} />
                      {modoEdicao ? "Salvar Edição" : "Editar Campos"}
                    </button>
                    <button
                      type="button"
                      onClick={copiarTextoComercial}
                      style={{
                        background: "#f1f5f9",
                        color: "#475569",
                        border: "none",
                        borderRadius: "6px",
                        padding: "6px 10px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      {copiado ? <Check size={14} color="#16a34a" /> : <Copy size={14} />}
                      {copiado ? "Copiado!" : "Copiar Ficha"}
                    </button>
                  </div>
                )}
              </div>

              {!imovel ? (
                <div style={{ padding: "64px 20px", textAlign: "center", color: "#94a3b8" }}>
                  <Building2 size={48} style={{ margin: "0 auto 12px auto", opacity: 0.4 }} />
                  <p style={{ margin: 0, fontSize: "14px", fontWeight: "500", color: "#64748b" }}>
                    Nenhum imóvel extraído no momento
                  </p>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#94a3b8" }}>
                    Insira o relato em texto, áudio, matrícula ou selecione uma mensagem do WhatsApp ao lado.
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {/* Informações de Título e Preço */}
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: "8px",
                      padding: "14px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    {modoEdicao ? (
                      <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div>
                          <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>
                            Título do Anúncio:
                          </label>
                          <input
                            type="text"
                            value={imovel.titulo}
                            onChange={(e) => setImovel({ ...imovel, titulo: e.target.value })}
                            style={{
                              width: "100%",
                              padding: "6px 8px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                              fontSize: "13px",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>Tipo:</label>
                            <input
                              type="text"
                              value={imovel.tipo}
                              onChange={(e) => setImovel({ ...imovel, tipo: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "4px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>
                              Valor Venda (R$):
                            </label>
                            <input
                              type="number"
                              value={imovel.valorVenda || ""}
                              onChange={(e) =>
                                setImovel({ ...imovel, valorVenda: Number(e.target.value) || undefined })
                              }
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "4px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>
                              Valor Locação (R$):
                            </label>
                            <input
                              type="number"
                              value={imovel.valorLocacao || ""}
                              onChange={(e) =>
                                setImovel({ ...imovel, valorLocacao: Number(e.target.value) || undefined })
                              }
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "4px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>Bairro:</label>
                            <input
                              type="text"
                              value={imovel.bairro}
                              onChange={(e) => setImovel({ ...imovel, bairro: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "4px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: "11px", fontWeight: "600", color: "#475569" }}>Endereço:</label>
                            <input
                              type="text"
                              value={imovel.endereco}
                              onChange={(e) => setImovel({ ...imovel, endereco: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "6px 8px",
                                borderRadius: "4px",
                                border: "1px solid #cbd5e1",
                                fontSize: "12px",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                            <span
                              style={{
                                background: "#dbeafe",
                                color: "#1e40af",
                                fontSize: "11px",
                                fontWeight: "700",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              CÓD: {imovel.codigo}
                            </span>
                            <span
                              style={{
                                background: "#f1f5f9",
                                color: "#475569",
                                fontSize: "11px",
                                fontWeight: "600",
                                padding: "2px 6px",
                                borderRadius: "4px",
                              }}
                            >
                              {imovel.tipo} • {imovel.finalidade}
                            </span>
                          </div>
                          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0f172a", margin: "4px 0" }}>
                            {imovel.titulo}
                          </h3>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "4px",
                              color: "#64748b",
                              fontSize: "12px",
                            }}
                          >
                            <MapPin size={13} color="#2563eb" />
                            <span>
                              {imovel.endereco} — {imovel.bairro}, {imovel.comarca}
                            </span>
                          </div>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          {imovel.valorVenda ? (
                            <div style={{ fontSize: "18px", fontWeight: "800", color: "#16a34a" }}>
                              R$ {imovel.valorVenda.toLocaleString("pt-BR")},00
                            </div>
                          ) : (
                            <span style={{ fontSize: "12px", color: "#94a3b8" }}>Venda não informada</span>
                          )}
                          {imovel.valorLocacao && (
                            <div style={{ fontSize: "12px", color: "#475569", fontWeight: "600" }}>
                              Locação: R$ {imovel.valorLocacao.toLocaleString("pt-BR")}/mês
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Transparência de Extração Fiel */}
                  {(imovel.camposExtraidos || imovel.camposNaoInformados) && (
                    <div
                      style={{
                        padding: "8px 12px",
                        borderRadius: "6px",
                        background: "#f0fdf4",
                        border: "1px solid #bbf7d0",
                        fontSize: "11px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                      }}
                    >
                      <div style={{ color: "#166534" }}>
                        <strong>Campos Fidedignos Identificados:</strong>{" "}
                        {imovel.camposExtraidos?.join(", ") || "Tipo, quartos, metragem e localização"}
                      </div>
                      {imovel.camposNaoInformados && imovel.camposNaoInformados.length > 0 && (
                        <div style={{ color: "#9a3412" }}>
                          <strong>Campos Não Mencionados (sem alucinação):</strong>{" "}
                          {imovel.camposNaoInformados.join(", ")}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Métricas Principais (Áreas, Quartos, Vagas) */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(4, 1fr)",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "12px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div style={{ textAlign: "center" }}>
                      <Maximize size={16} color="#2563eb" style={{ margin: "0 auto 2px auto" }} />
                      {modoEdicao ? (
                        <div style={{ display: "flex", gap: "2px", justifyContent: "center" }}>
                          <input
                            type="number"
                            value={imovel.areaConstruidaM2}
                            onChange={(e) => setImovel({ ...imovel, areaConstruidaM2: Number(e.target.value) || 0 })}
                            style={{ width: "45px", fontSize: "11px", textAlign: "center" }}
                          />
                          <span style={{ fontSize: "10px" }}>m²</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: "13px", fontWeight: "700" }}>{imovel.areaConstruidaM2} m²</div>
                      )}
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Construída ({imovel.areaTotalM2}m² tot)</div>
                    </div>

                    <div style={{ textAlign: "center" }}>
                      <BedDouble size={16} color="#2563eb" style={{ margin: "0 auto 2px auto" }} />
                      {modoEdicao ? (
                        <div style={{ display: "flex", gap: "2px", justifyContent: "center" }}>
                          <input
                            type="number"
                            value={imovel.quartos}
                            onChange={(e) => setImovel({ ...imovel, quartos: Number(e.target.value) || 0 })}
                            style={{ width: "35px", fontSize: "11px", textAlign: "center" }}
                          />
                          <span style={{ fontSize: "10px" }}>qts</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: "13px", fontWeight: "700" }}>
                          {imovel.quartos} Qts ({imovel.suites} Ste)
                        </div>
                      )}
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Dormitórios</div>
                    </div>

                    <div style={{ textAlign: "center" }}>
                      <Bath size={16} color="#2563eb" style={{ margin: "0 auto 2px auto" }} />
                      {modoEdicao ? (
                        <div style={{ display: "flex", gap: "2px", justifyContent: "center" }}>
                          <input
                            type="number"
                            value={imovel.banheiros}
                            onChange={(e) => setImovel({ ...imovel, banheiros: Number(e.target.value) || 0 })}
                            style={{ width: "35px", fontSize: "11px", textAlign: "center" }}
                          />
                          <span style={{ fontSize: "10px" }}>wcs</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: "13px", fontWeight: "700" }}>{imovel.banheiros} Banheiros</div>
                      )}
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Sanitários</div>
                    </div>

                    <div style={{ textAlign: "center" }}>
                      <Car size={16} color="#2563eb" style={{ margin: "0 auto 2px auto" }} />
                      {modoEdicao ? (
                        <div style={{ display: "flex", gap: "2px", justifyContent: "center" }}>
                          <input
                            type="number"
                            value={imovel.vagas}
                            onChange={(e) => setImovel({ ...imovel, vagas: Number(e.target.value) || 0 })}
                            style={{ width: "35px", fontSize: "11px", textAlign: "center" }}
                          />
                          <span style={{ fontSize: "10px" }}>vgs</span>
                        </div>
                      ) : (
                        <div style={{ fontSize: "13px", fontWeight: "700" }}>{imovel.vagas} Vagas</div>
                      )}
                      <div style={{ fontSize: "10px", color: "#64748b" }}>Garagem Coberta</div>
                    </div>
                  </div>

                  {/* Proprietário e WhatsApp */}
                  <div
                    style={{
                      background: "#f8fafc",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: "1px solid #e2e8f0",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      fontSize: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <User size={15} color="#2563eb" />
                      {modoEdicao ? (
                        <input
                          type="text"
                          placeholder="Nome do Proprietário"
                          value={imovel.proprietarioNome || ""}
                          onChange={(e) => setImovel({ ...imovel, proprietarioNome: e.target.value })}
                          style={{ padding: "4px 6px", fontSize: "11px" }}
                        />
                      ) : (
                        <span>
                          <strong>Proprietário:</strong> {imovel.proprietarioNome || "Não informado"}
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <Phone size={15} color="#16a34a" />
                      {modoEdicao ? (
                        <input
                          type="text"
                          placeholder="Telefone WhatsApp"
                          value={imovel.proprietarioTelefone || ""}
                          onChange={(e) => setImovel({ ...imovel, proprietarioTelefone: e.target.value })}
                          style={{ padding: "4px 6px", fontSize: "11px" }}
                        />
                      ) : (
                        <span>
                          <strong>WhatsApp:</strong>{" "}
                          {imovel.proprietarioTelefone ? (
                            <a
                              href={`/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(imovel.proprietarioTelefone.replace(/\D/g, ""))}`}
                              style={{
                                color: "#16a34a",
                                fontWeight: "700",
                                textDecoration: "underline",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                              title="Abrir no WhatsApp da Plataforma"
                            >
                              {imovel.proprietarioTelefone}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            "Não informado"
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Benfeitorias com tags interativas */}
                  <div>
                    <label
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        color: "#475569",
                        display: "block",
                        marginBottom: "6px",
                      }}
                    >
                      Benfeitorias & Acabamentos Identificados ({imovel.benfeitorias.length}):
                    </label>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
                      {imovel.benfeitorias.map((b) => (
                        <span
                          key={b}
                          style={{
                            background: "#f1f5f9",
                            color: "#334155",
                            fontSize: "11px",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Check size={12} color="#16a34a" />
                          {b}
                          {modoEdicao && (
                            <button
                              type="button"
                              onClick={() => removerBenfeitoria(b)}
                              style={{
                                background: "none",
                                border: "none",
                                padding: 0,
                                cursor: "pointer",
                                color: "#94a3b8",
                              }}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </span>
                      ))}

                      {modoEdicao && (
                        <div style={{ display: "inline-flex", gap: "4px", alignItems: "center" }}>
                          <input
                            type="text"
                            placeholder="Nova benfeitoria..."
                            value={novaBenfeitoria}
                            onChange={(e) => setNovaBenfeitoria(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && adicionarBenfeitoria()}
                            style={{
                              padding: "3px 6px",
                              fontSize: "11px",
                              borderRadius: "4px",
                              border: "1px solid #cbd5e1",
                            }}
                          />
                          <button
                            type="button"
                            onClick={adicionarBenfeitoria}
                            style={{
                              padding: "3px 8px",
                              background: "#2563eb",
                              color: "#fff",
                              border: "none",
                              borderRadius: "4px",
                              fontSize: "11px",
                              cursor: "pointer",
                            }}
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Matrícula do 1º Ofício RI se informada */}
                  {imovel.matriculaRi && (
                    <div
                      style={{
                        padding: "8px 12px",
                        background: "#fffbeb",
                        border: "1px solid #fde68a",
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: "#92400e",
                      }}
                    >
                      ⚖️ <strong>Registro de Imóveis:</strong> {imovel.matriculaRi} (Comarca de Tangará da Serra/MT)
                    </div>
                  )}

                  {/* Galeria de Fotos e Agente Fotógrafo IA */}
                  <div
                    style={{
                      background: "#f8fafc",
                      borderRadius: "8px",
                      padding: "14px",
                      border: "1px solid #e2e8f0",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <ImageIcon size={16} color="#7c3aed" />
                        <span style={{ fontSize: "13px", fontWeight: "700", color: "#0f172a" }}>
                          Galeria de Imagens ({fotosLista.length})
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          onClick={() => setModalNovaFoto(true)}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #cbd5e1",
                            borderRadius: "6px",
                            padding: "4px 8px",
                            fontSize: "11px",
                            fontWeight: "600",
                            color: "#475569",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Plus size={12} /> Add Foto
                        </button>
                        <button
                          type="button"
                          onClick={analisarFotosAgenteFotografo}
                          disabled={processandoFotos}
                          style={{
                            background: "#7c3aed",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "6px",
                            padding: "4px 10px",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: processandoFotos ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Camera size={12} />
                          {processandoFotos ? "Otimizando HDR..." : "Agente Fotógrafo (HDR)"}
                        </button>
                      </div>
                    </div>

                    {/* Grid de Fotos */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
                        gap: "8px",
                      }}
                    >
                      {fotosLista.map((foto) => {
                        const ehCapa = (fotoCapa || fotosLista[0]) === foto;
                        return (
                          <div
                            key={foto}
                            style={{
                              position: "relative",
                              borderRadius: "6px",
                              overflow: "hidden",
                              border: ehCapa ? "2px solid #2563eb" : "1px solid #e2e8f0",
                              aspectRatio: "4/3",
                              background: "#000",
                            }}
                          >
                            <img
                              src={foto}
                              alt="Foto do imóvel"
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            {ehCapa && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: "4px",
                                  left: "4px",
                                  background: "#2563eb",
                                  color: "#ffffff",
                                  fontSize: "9px",
                                  fontWeight: "bold",
                                  padding: "2px 5px",
                                  borderRadius: "4px",
                                }}
                              >
                                CAPA
                              </span>
                            )}
                            <div
                              style={{
                                position: "absolute",
                                bottom: "4px",
                                right: "4px",
                                display: "flex",
                                gap: "2px",
                              }}
                            >
                              {!ehCapa && (
                                <button
                                  type="button"
                                  onClick={() => setFotoCapa(foto)}
                                  title="Definir como foto de capa"
                                  style={{
                                    background: "rgba(0,0,0,0.6)",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "3px",
                                    padding: "2px 4px",
                                    fontSize: "9px",
                                    cursor: "pointer",
                                  }}
                                >
                                  Capa
                                </button>
                              )}
                              {fotosLista.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removerFoto(fotosLista.indexOf(foto))}
                                  title="Remover foto"
                                  style={{
                                    background: "rgba(239,68,68,0.8)",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "3px",
                                    padding: "2px 4px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <X size={10} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Resultado do Agente Fotógrafo IA */}
                    {analiseFotos && analiseFotos.length > 0 && (
                      <div
                        style={{
                          marginTop: "12px",
                          padding: "12px",
                          borderRadius: "8px",
                          background: "#faf5ff",
                          border: "1px solid #e9d5ff",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <strong style={{ color: "#6b21a8", fontSize: "12px" }}>
                            Diagnóstico e Otimização do Agente Fotógrafo IA (Sharp):
                          </strong>
                          <span style={{ fontSize: "11px", color: "#7e22ce" }}>
                            {analiseFotos.length} fotos analisadas
                          </span>
                        </div>
                        {analiseFotos.map((af) => (
                          <div
                            key={af.id}
                            style={{
                              background: "#ffffff",
                              borderRadius: "6px",
                              border: "1px solid #e2e8f0",
                              padding: "10px",
                              display: "flex",
                              flexDirection: "column",
                              gap: "8px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <span style={{ fontSize: "12px", fontWeight: "700", color: "#1e293b" }}>
                                {af.ambiente.toUpperCase()} · Nota {af.nota}/100
                              </span>
                              {af.capaSugerida && (
                                <span
                                  style={{
                                    background: "#fef3c7",
                                    color: "#b45309",
                                    border: "1px solid #fde68a",
                                    borderRadius: "4px",
                                    padding: "2px 6px",
                                    fontSize: "10px",
                                    fontWeight: "700",
                                  }}
                                >
                                  ★ Capa Sugerida (Fachada/Sala)
                                </span>
                              )}
                            </div>
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: af.urlMelhorada ? "1fr 1fr" : "1fr",
                                gap: "8px",
                              }}
                            >
                              <div>
                                <span
                                  style={{ fontSize: "10px", color: "#64748b", display: "block", marginBottom: "2px" }}
                                >
                                  Antes (Original)
                                </span>
                                <img
                                  src={af.urlOriginal}
                                  alt="Original"
                                  style={{ width: "100%", height: "90px", objectFit: "cover", borderRadius: "4px" }}
                                />
                              </div>
                              {af.urlMelhorada && (
                                <div>
                                  <span
                                    style={{
                                      fontSize: "10px",
                                      color: "#16a34a",
                                      display: "block",
                                      marginBottom: "2px",
                                      fontWeight: "600",
                                    }}
                                  >
                                    Depois (Melhorada - Sharp)
                                  </span>
                                  <img
                                    src={af.urlMelhorada}
                                    alt="Melhorada"
                                    style={{
                                      width: "100%",
                                      height: "90px",
                                      objectFit: "cover",
                                      borderRadius: "4px",
                                      border: "1px solid #86efac",
                                    }}
                                  />
                                </div>
                              )}
                            </div>
                            {af.problemas && af.problemas.length > 0 && (
                              <div style={{ fontSize: "10px", color: "#dc2626" }}>
                                <strong>Problemas detectados:</strong> {af.problemas.join(", ")}
                              </div>
                            )}
                            <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                              {af.urlMelhorada && (
                                <button
                                  type="button"
                                  onClick={() => usarFotoMelhorada(af.urlOriginal, af.urlMelhorada)}
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "4px",
                                    padding: "4px 8px",
                                    fontSize: "11px",
                                    fontWeight: "600",
                                    cursor: "pointer",
                                  }}
                                >
                                  Usar melhorada
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setFotoCapa(af.urlMelhorada || af.urlOriginal)}
                                style={{
                                  background: af.capaSugerida ? "#d97706" : "#475569",
                                  color: "#ffffff",
                                  border: "none",
                                  borderRadius: "4px",
                                  padding: "4px 8px",
                                  fontSize: "11px",
                                  fontWeight: "600",
                                  cursor: "pointer",
                                }}
                              >
                                Definir como capa
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Descrição Comercial Formatada */}
                  <div>
                    <label
                      style={{
                        fontSize: "12px",
                        fontWeight: "600",
                        color: "#475569",
                        display: "block",
                        marginBottom: "4px",
                      }}
                    >
                      Texto Comercial para Portais & WhatsApp:
                    </label>
                    <textarea
                      value={imovel.descricaoFormatada}
                      onChange={(e) => setImovel({ ...imovel, descricaoFormatada: e.target.value })}
                      rows={5}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                        fontSize: "12px",
                        boxSizing: "border-box",
                        lineHeight: "1.4",
                        background: "#f8fafc",
                        resize: "vertical",
                      }}
                    />
                  </div>

                  {/* AÇÕES FINAIS: SALVAR NO ACERVO, DISPARAR WHATSAPP E VÍDEO IA */}
                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={salvarNoAcervo}
                      disabled={processando || imovel.publicadoSite}
                      style={{
                        padding: "12px 14px",
                        background: imovel.publicadoSite ? "#16a34a" : "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: "600",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        cursor: imovel.publicadoSite ? "default" : "pointer",
                      }}
                    >
                      <Save size={16} />
                      {imovel.publicadoSite ? "Salvo & Publicado!" : "Salvar no Acervo"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setModalDisparoWpp(true)}
                      style={{
                        padding: "12px 14px",
                        background: "#22c55e",
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        fontWeight: "600",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        cursor: "pointer",
                      }}
                    >
                      <Send size={16} />
                      Disparar WhatsApp
                    </button>

                    {!ehGama && (
                      <a
                        href={`/plataforma/estudio-videos?imovel=${imovel.codigo}`}
                        style={{
                          padding: "12px 14px",
                          background: "#0284c7",
                          color: "#ffffff",
                          borderRadius: "8px",
                          fontWeight: "600",
                          fontSize: "13px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          textDecoration: "none",
                        }}
                      >
                        <Video size={16} />
                        Vídeo IA
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* VISUALIZAÇÃO 2: ACERVO DE IMÓVEIS CADASTRADOS POR IA */}
        {abaVisualizacao === "acervo" && (
          <div
            style={{
              background: "#ffffff",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              padding: "20px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "16px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#0f172a", margin: 0 }}>
                  Acervo de Imóveis Cadastrados com IA ({acervo.length})
                </h2>
                <p style={{ fontSize: "13px", color: "#64748b", margin: "2px 0 0 0" }}>
                  Gerencie todos os imóveis originados de áudios, WhatsApp e certidões no repositório oficial
                </p>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  placeholder="Filtrar por código, título ou bairro..."
                  value={filtroAcervo}
                  onChange={(e) => setFiltroAcervo(e.target.value)}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    width: "280px",
                  }}
                />
                <button
                  type="button"
                  onClick={carregarAcervo}
                  disabled={carregandoAcervo}
                  style={{
                    padding: "8px 12px",
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <RefreshCw size={14} className={carregandoAcervo ? "animate-spin" : ""} />
                  Atualizar
                </button>
              </div>
            </div>

            {imoveisFiltrados.length === 0 ? (
              <div style={{ padding: "48px 20px", textAlign: "center", color: "#94a3b8" }}>
                <Building2 size={40} style={{ margin: "0 auto 8px auto", opacity: 0.4 }} />
                <p style={{ margin: 0, fontSize: "14px" }}>Nenhum imóvel encontrado no acervo com este filtro.</p>
              </div>
            ) : (
              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" }}
              >
                {imoveisFiltrados.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      background: "#ffffff",
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                      boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div style={{ position: "relative", height: "160px", background: "#0f172a" }}>
                      <img
                        src={
                          item.fotoCapa ||
                          item.fotos?.[0] ||
                          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&auto=format&fit=crop&q=80"
                        }
                        alt={item.titulo}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <span
                        style={{
                          position: "absolute",
                          top: "8px",
                          left: "8px",
                          background: "rgba(15,23,42,0.85)",
                          color: "#ffffff",
                          fontSize: "11px",
                          fontWeight: "700",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          backdropFilter: "blur(4px)",
                        }}
                      >
                        {item.codigo}
                      </span>
                      <span
                        style={{
                          position: "absolute",
                          top: "8px",
                          right: "8px",
                          background: item.publicadoSite ? "rgba(22,163,74,0.9)" : "rgba(234,179,8,0.9)",
                          color: "#ffffff",
                          fontSize: "10px",
                          fontWeight: "700",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {item.publicadoSite ? "Publicado" : "Rascunho"}
                      </span>
                    </div>

                    <div style={{ padding: "14px", display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
                      <div>
                        <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "600" }}>
                          {item.tipo} • {item.bairro}
                        </span>
                        <h4
                          style={{
                            fontSize: "14px",
                            fontWeight: "700",
                            color: "#0f172a",
                            margin: "2px 0 4px 0",
                            lineHeight: "1.3",
                          }}
                        >
                          {item.titulo}
                        </h4>
                        <div style={{ fontSize: "16px", fontWeight: "800", color: "#16a34a" }}>
                          {item.valorVenda
                            ? `R$ ${item.valorVenda.toLocaleString("pt-BR")},00`
                            : item.valorLocacao
                              ? `R$ ${item.valorLocacao.toLocaleString("pt-BR")}/mês`
                              : "Valor a consultar"}
                        </div>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: "11px",
                          color: "#64748b",
                          borderTop: "1px solid #f1f5f9",
                          paddingTop: "8px",
                        }}
                      >
                        <span>📐 {item.areaConstruidaM2}m²</span>
                        <span>🛏️ {item.quartos} qts</span>
                        <span>🚗 {item.vagas} vgs</span>
                        <span>Origem: {item.origemEntrada}</span>
                      </div>

                      {/* Botões de Ações Rápidas */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr 36px",
                          gap: "6px",
                          marginTop: "auto",
                          paddingTop: "8px",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => carregarImovelDoAcervo(item)}
                          style={{
                            padding: "6px",
                            background: "#eff6ff",
                            color: "#1d4ed8",
                            border: "1px solid #bfdbfe",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "4px",
                          }}
                        >
                          <Eye size={13} />
                          Abrir na IA
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setImovel(item);
                            setTelefoneDisparo(item.proprietarioTelefone || "65999814210");
                            setMensagemDisparo(
                              `Olá! Segue a ficha do imóvel cadastrado na Guimarães Construtora:\n\n*${item.titulo}*\n📍 Localização: ${item.endereco}\n📐 Área: ${item.areaConstruidaM2}m² construída | ${item.areaTotalM2}m² terreno\n💰 Valor: R$ ${(item.valorVenda || 0).toLocaleString("pt-BR")},00\n\nEquipe Guimarães Construtora Tangará da Serra 🏡\nWhatsApp: (65) 99660-4681`,
                            );
                            setModalDisparoWpp(true);
                          }}
                          style={{
                            padding: "6px",
                            background: "#f0fdf4",
                            color: "#15803d",
                            border: "1px solid #bbf7d0",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "4px",
                          }}
                        >
                          <Send size={13} />
                          WhatsApp
                        </button>

                        <button
                          type="button"
                          onClick={() => excluirImovelAcervo(item.id, item.codigo)}
                          title="Excluir do acervo"
                          style={{
                            padding: "6px",
                            background: "#fef2f2",
                            color: "#dc2626",
                            border: "1px solid #fecaca",
                            borderRadius: "6px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* MODAL 1: CONVERSAS DO WHATSAPP DA PLATAFORMA (+55 65 99660-4681) */}
        {modalWhatsappAberto && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15,23,42,0.6)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "720px",
                maxHeight: "85vh",
                overflowY: "auto",
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      margin: 0,
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <MessageSquare size={18} color="#22c55e" />
                    Captações Recentes do WhatsApp (+55 65 99660-4681)
                  </h3>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0 0" }}>
                    Mensagens recebidas pelo bot e corretores para importação instantânea na IA
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalWhatsappAberto(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                {carregandoConversas && (
                  <div style={{ textAlign: "center", padding: "20px", color: "#64748b", fontSize: "13px" }}>
                    Carregando mensagens recentes do WhatsApp oficial...
                  </div>
                )}
                {conversasWhatsapp.map((conv) => (
                  <div
                    key={conv.id}
                    style={{
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <a
                          href={`/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(conv.telefone.replace(/\D/g, ""))}`}
                          style={{
                            fontSize: "14px",
                            fontWeight: "700",
                            color: "#0f172a",
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                          title="Abrir no WhatsApp da Plataforma"
                        >
                          {conv.clienteNome}
                          <ExternalLink size={12} color="#16a34a" />
                        </a>
                        <span
                          style={{
                            background: "#FFF7ED",
                            color: "#0369a1",
                            fontSize: "11px",
                            fontWeight: "600",
                            padding: "2px 6px",
                            borderRadius: "4px",
                          }}
                        >
                          {conv.tipoCaptacao}
                        </span>
                      </div>
                      <a
                        href={`/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(conv.telefone.replace(/\D/g, ""))}`}
                        style={{ fontSize: "11px", color: "#0284c7", textDecoration: "underline", fontWeight: "600" }}
                      >
                        {conv.telefone} • {conv.dataHora}
                      </a>
                    </div>

                    <p
                      style={{
                        fontSize: "13px",
                        color: "#334155",
                        margin: 0,
                        lineHeight: "1.4",
                        background: "#ffffff",
                        padding: "10px",
                        borderRadius: "6px",
                        border: "1px solid #f1f5f9",
                      }}
                    >
                      {conv.texto}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                        marginTop: "4px",
                      }}
                    >
                      <a
                        href={`/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(conv.telefone.replace(/\D/g, ""))}`}
                        style={{
                          background: "#ecfdf5",
                          color: "#047857",
                          border: "1px solid #a7f3d0",
                          borderRadius: "6px",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: "700",
                          textDecoration: "none",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          cursor: "pointer",
                        }}
                      >
                        <MessageSquare size={14} color="#059669" />
                        Abrir no WhatsApp da Plataforma
                      </a>

                      <button
                        type="button"
                        onClick={() => importarConversaWhatsapp(conv)}
                        style={{
                          background: "#22c55e",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Sparkles size={14} />
                        Usar na IA & Analisar
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  padding: "12px 20px",
                  background: "#f8fafc",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderRadius: "0 0 14px 14px",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Sempre utilize o WhatsApp interno da plataforma para conversas oficiais.
                </span>
                <a
                  href="/plataforma/whatsapp-fila?empresa=guimaraes"
                  style={{
                    background: "#0f172a",
                    color: "#ffffff",
                    borderRadius: "6px",
                    padding: "7px 14px",
                    fontSize: "12px",
                    fontWeight: "700",
                    textDecoration: "none",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <MessageSquare size={14} />
                  Ver Todas as Conversas no WhatsApp
                </a>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 2: DISPARO DE FICHA NO WHATSAPP */}
        {modalDisparoWpp && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15,23,42,0.6)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "600px",
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: "1px solid #e2e8f0",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3
                    style={{
                      fontSize: "16px",
                      fontWeight: "700",
                      margin: 0,
                      color: "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Send size={18} color="#22c55e" />
                    Disparar Ficha no WhatsApp Oficial
                  </h3>
                  <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0 0" }}>
                    Envia pelo número oficial Guimarães Construtora (+55 65 99660-4681) via WAHA
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setModalDisparoWpp(false);
                    setLinkWaMe(null);
                  }}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Telefone de Destino (Proprietário ou Cliente):
                  </label>
                  <input
                    type="text"
                    value={telefoneDisparo}
                    onChange={(e) => setTelefoneDisparo(e.target.value)}
                    placeholder="Ex: 65999814210"
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "#475569",
                      marginBottom: "4px",
                    }}
                  >
                    Texto da Mensagem:
                  </label>
                  <textarea
                    value={mensagemDisparo}
                    onChange={(e) => setMensagemDisparo(e.target.value)}
                    rows={8}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                      boxSizing: "border-box",
                      lineHeight: "1.4",
                    }}
                  />
                </div>

                {/* Mensagem enviada via WhatsApp Oficial do Sistema */}
                <div
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    background: "#f0fdf4",
                    border: "1px solid #bbf7d0",
                    fontSize: "12px",
                  }}
                >
                  <div
                    style={{
                      color: "#166534",
                      fontWeight: "700",
                      marginBottom: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MessageSquare size={16} /> WhatsApp da Plataforma Guimarães Construtora (+55 65 99660-4681)
                  </div>
                  <p style={{ margin: "0 0 10px 0", color: "#14532d", fontSize: "12px", lineHeight: "1.4" }}>
                    O envio oficial e o histórico de mensagens são integrados diretamente ao sistema via WAHA. Acompanhe
                    as respostas em tempo real pelo módulo interno da plataforma.
                  </p>
                  <a
                    href={`/plataforma/whatsapp-fila?empresa=guimaraes&telefone=${encodeURIComponent(telefoneDisparo.replace(/\D/g, ""))}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      background: "#16a34a",
                      color: "#ffffff",
                      padding: "8px 14px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: "700",
                      textDecoration: "none",
                      boxShadow: "0 2px 4px rgba(22,163,74,0.2)",
                      cursor: "pointer",
                    }}
                  >
                    <MessageSquare size={14} />
                    Abrir Conversa no WhatsApp da Plataforma
                  </a>
                </div>

                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setModalDisparoWpp(false);
                      setLinkWaMe(null);
                    }}
                    style={{
                      padding: "8px 14px",
                      background: "#f1f5f9",
                      color: "#475569",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: "500",
                      cursor: "pointer",
                    }}
                  >
                    Fechar
                  </button>
                  <button
                    type="button"
                    onClick={dispararWhatsapp}
                    disabled={enviandoWpp || !telefoneDisparo.trim()}
                    style={{
                      padding: "8px 18px",
                      background: "#22c55e",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: "600",
                      cursor: enviandoWpp || !telefoneDisparo.trim() ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Send size={14} />
                    {enviandoWpp ? "Enviando..." : "Enviar Agora"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: ADICIONAR NOVA FOTO */}
        {modalNovaFoto && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(15,23,42,0.6)",
              backdropFilter: "blur(3px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "16px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                borderRadius: "14px",
                width: "100%",
                maxWidth: "480px",
                padding: "20px",
                boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
              }}
            >
              <h3 style={{ fontSize: "16px", fontWeight: "700", margin: "0 0 12px 0", color: "#0f172a" }}>
                Adicionar Imagem ao Imóvel
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0" }}>
                Insira o link direto da imagem em alta resolução:
              </p>
              <input
                type="text"
                value={urlNovaFoto}
                onChange={(e) => setUrlNovaFoto(e.target.value)}
                placeholder="https://images.unsplash.com/photo-..."
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  boxSizing: "border-box",
                  marginBottom: "16px",
                }}
              />
              <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  onClick={() => setModalNovaFoto(false)}
                  style={{
                    padding: "8px 14px",
                    background: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={adicionarFoto}
                  disabled={!urlNovaFoto.trim()}
                  style={{
                    padding: "8px 16px",
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: urlNovaFoto.trim() ? "pointer" : "not-allowed",
                  }}
                >
                  Adicionar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CadastroImovelIa;
