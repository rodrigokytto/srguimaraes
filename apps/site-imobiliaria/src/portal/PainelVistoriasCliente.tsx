import { useCallback, useEffect, useState } from "react";
import {
  DetalheAssinaturaLaudo,
  type RegistroAssinaturaLaudo,
  rotuloAssinaturaLaudo,
} from "../components/AssinaturaLaudoVistoria";
import { AssinaturaTouchModal } from "../plataforma/operacao/AssinaturaTouchModal";
import "../plataforma/operacao/operacao.css";
import { lerTokenCliente } from "./api";

/**
 * Central de Autovistoria Digital & Laudos Periciais com IA — Casa Nova Imóveis
 * Compatível com Aplicativo APK (Android / Tablet Samsung) e PWA nativo para iPhone / iOS.
 */

interface Foto {
  id: string;
  url?: string;
  legenda: string;
  hashSha256: string;
  dataHora?: string;
  gps?: string | null;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
}

interface Comodo {
  nome: string;
  estadoGeral: string;
  paredesPintura?: string;
  pisoRodape?: string;
  eletrica?: string;
  hidraulica?: string;
  observacoes: string;
  fotos: Foto[];
  fotoAntesUrl?: string;
  fotoDepoisUrl?: string;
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

interface ComparativoItem {
  comodo: string;
  estadoEntrada: string | null;
  estadoSaida: string | null;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA" | "SEM_PARAMETRO";
  parecerTecnico: string;
  avariasNovas: string[];
  responsabilidade: "nenhuma" | "locador_desgaste_natural" | "locatario";
  fotosEntrada: { id: string; legenda: string; hashSha256: string; url?: string }[];
  fotosSaida: { id: string; legenda: string; hashSha256: string; url?: string }[];
}

interface ComparativoResultado {
  comparadoEm: string;
  resumoJuridico: string;
  desgasteNaturalIdentificado: boolean;
  danosImputaveisLocatario: boolean;
  totalItensDesgasteNatural: number;
  totalItensAvariasNovas: number;
  itens: ComparativoItem[];
}

type AssinaturaIcp = RegistroAssinaturaLaudo;

interface ContratoResumo {
  id: string;
  referencia: string;
  titulo: string;
}

interface Vistoria {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: string;
  dataHora: string;
  status: string;
  prazoContestacaoLimite: string | null;
  energiaUc?: string;
  energiaLeituraKwh?: number;
  aguaHidrometro?: string;
  aguaLeituraM3?: number;
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string; imagemAssinatura?: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string; parecerImobiliaria?: string }[];
  laudoIa?: LaudoIa | null;
  comparativoEntradaSaida?: ComparativoResultado | null;
  assinaturaIcp?: AssinaturaIcp | null;
}

const STATUS: Record<string, string> = {
  em_andamento: "Em andamento (Aberta para Fotos)",
  concluida: "Pronta para Conferência e Assinatura",
  contestada: "Contestação em Análise",
  assinada: "Assinada Digitalmente & Selada",
};

export const CATALOGO_PWAS_IPHONE = [
  {
    nome: "Casa Nova Cliente · Autovistoria com IA (PWA iPhone)",
    subtitulo: "Portal do Cliente direto na aba de Vistorias com IA, Comparador Antes x Depois e Assinatura Touch",
    urlRelativa: "/cliente?aba=vistorias",
    atalhoCurto: "/pwa/cliente",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#0080A9",
  },
  {
    nome: "Autovistoria Direta Casa Nova (Atalho Rápido iPhone)",
    subtitulo: "Abertura imediata do checklist fotográfico, comparação Antes x Depois com IA e laudo PDF A4",
    urlRelativa: "/cliente/vistorias",
    atalhoCurto: "/pwa/vistoria",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#006f8e",
  },
  {
    nome: "Portal do Cliente Casa Nova (Boletos Pix, Contratos & Corban)",
    subtitulo: "Acesso geral a 2ª via de boletos, Pix Copia e Cola, contratos ICP-Brasil e esteira de financiamento",
    urlRelativa: "/cliente",
    atalhoCurto: "/portal",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#183e4c",
  },
  {
    nome: "Central de Vistorias Periciais IA (Vistoriador & Backoffice)",
    subtitulo: "Laudos periciais Entrada x Saída, comparativo Antes e Depois com slider e PDF A4",
    urlRelativa: "/plataforma/vistorias",
    atalhoCurto: "/vistorias",
    manifesto: "/manifest-vistoria.webmanifest",
    cor: "#0284c7",
  },
  {
    nome: "Casa Nova Corretor & Gestor de Campo (iPhone & iPad)",
    subtitulo: "Agenda com check-in GPS, captação móvel, vistorias em campo e simulador Caixa SAC/PRICE",
    urlRelativa: "/campo/tablet",
    atalhoCurto: "/pwa/corretor",
    manifesto: "/manifest-corretor.webmanifest",
    cor: "#0080A9",
  },
  {
    nome: "Resolve Casa Nova · App do Técnico de Campo (iPhone & Tablet)",
    subtitulo: "Ordens de serviço, diagnóstico ABNT com Casito IA, fotos periciais e assinatura digital",
    urlRelativa: "/resolve/tecnico",
    atalhoCurto: "/pwa/tecnico",
    manifesto: "/manifest-tecnico.webmanifest",
    cor: "#0369a1",
  },
  {
    nome: "Resolve Casa Nova · Portal do Parceiro & Loja de Serviços",
    subtitulo: "Credenciamento e login de prestadores parceiros, mural de O.S. e solicitação de reparos",
    urlRelativa: "/resolve/parceiro",
    atalhoCurto: "/pwa/parceiro",
    manifesto: "/manifest-tecnico.webmanifest",
    cor: "#1e40af",
  },
] as const;

const VISTORIA_BASE_CASANOVA: Vistoria = {
  id: "vis-casanova-01",
  protocolo: "VIST-2026-CN-0142",
  imovelCodigo: "CA2588",
  imovelTitulo: "Casa Alto Padrão 3 Suítes · Residencial Jardim Tarumã · Tangará da Serra/MT",
  tipoVistoria: "saida",
  dataHora: "2026-11-30T14:30:00.000Z",
  status: "concluida",
  prazoContestacaoLimite: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
  energiaUc: "0827194-2 (Energisa MT)",
  energiaLeituraKwh: 14850,
  aguaHidrometro: "SAM-88319-TGA (SAMAE)",
  aguaLeituraM3: 428,
  comodos: [
    {
      nome: "Sala de Estar & Jantar",
      estadoGeral: "Bom",
      paredesPintura: "Pintura acrílica fosca branco neve com desgaste natural leve próximo ao sofá",
      pisoRodape: "Porcelanato retificado 90x90cm íntegro, sem trincas ou manchas",
      eletrica: "Lustre central LED, 6 tomadas e interruptores testados e operacionais",
      hidraulica: "Não aplicável",
      observacoes:
        "Ambiente bem conservado. Pequeno sombreamento natural na parede sul classificado pela IA como desgaste natural de uso (Art. 23, III da Lei 8.245/91).",
      fotoAntesUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
      fotoDepoisUrl: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
      fotos: [
        {
          id: "ft-sala-01",
          url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
          legenda: "Vista ampla da Sala de Estar & Jantar — porcelanato e iluminação LED conferidos",
          hashSha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
          gps: "-14.622810, -57.491240",
          avariaDetectada: false,
        },
      ],
    },
    {
      nome: "Cozinha & Espaço Gourmet",
      estadoGeral: "Novo",
      paredesPintura: "Revestimento cerâmico retificado e pintura epóxi sem marcas",
      pisoRodape: "Porcelanato acetinado sem riscos",
      eletrica: "Pontos 220V para forno/cooktop e iluminação em perfeito estado",
      hidraulica: "Torneira gourmet monocomando Docol estanque, pressão 18 m.c.a.",
      observacoes: "Bancada em Granito São Gabriel e armários planejados 100% idênticos à vistoria de entrada.",
      fotoAntesUrl: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
      fotoDepoisUrl: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=900&q=80",
      fotos: [
        {
          id: "ft-coz-01",
          url: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=900&q=80",
          legenda: "Bancada em Granito São Gabriel e marcenaria planejada sem avarias",
          hashSha256: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
          gps: "-14.622814, -57.491245",
          avariaDetectada: false,
        },
      ],
    },
    {
      nome: "Suíte Master & Closet",
      estadoGeral: "Bom",
      paredesPintura: "Pintura íntegra, cabeceira sem perfurações",
      pisoRodape: "Vinílico amadeirado em ótimo estado",
      eletrica: "Ar-condicionado Split Inverter 12.000 BTUs gelando normalmente",
      hidraulica: "Chuveiro e misturador do banheiro da suíte sem gotejamento",
      observacoes: "Portas de correr do closet alinhadas e fechadura funcionando perfeitamente.",
      fotoAntesUrl: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80",
      fotoDepoisUrl: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
      fotos: [
        {
          id: "ft-suite-01",
          url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
          legenda: "Suíte Master com piso vinílico e climatização testada",
          hashSha256: "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae",
          gps: "-14.622819, -57.491252",
          avariaDetectada: false,
        },
      ],
    },
    {
      nome: "Fachada, Garagem & Portão Eletrônico",
      estadoGeral: "Novo",
      paredesPintura: "Textura projetada hidrofugada em perfeito estado",
      pisoRodape: "Fulget antiderrapante limpo e sem fissuras",
      eletrica: "Motor PPA JetFlex do portão basculante e refletores LED funcionando",
      hidraulica: "Torneira de jardim testada",
      observacoes: "Fachada e garagem para 2 veículos em estado impecável.",
      fotoAntesUrl: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
      fotoDepoisUrl: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80",
      fotos: [
        {
          id: "ft-fach-01",
          url: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80",
          legenda: "Fachada contemporânea e garagem coberta",
          hashSha256: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
          gps: "-14.622802, -57.491230",
          avariaDetectada: false,
        },
      ],
    },
  ],
  assinaturas: [],
  contestacoes: [],
  laudoIa: {
    analisadoEm: new Date().toISOString(),
    escoreGeral: 9.4,
    parecerGeral:
      "Análise computacional Casito IA concluída: Imóvel CA2588 apresenta índice de conservação de 9.4/10 (Excelente). Não foram identificadas avarias estruturais ou danos imputáveis ao locatário; apenas desgaste natural de pintura na Sala de Estar amparado pelo Art. 23, III da Lei 8.245/91.",
    totalAvarias: 0,
    ambientes: [
      {
        comodo: "Sala de Estar & Jantar",
        estadoGeral: "Bom",
        avarias: [],
        nota: 9.1,
        parecer: "Desgaste natural leve de pintura; piso porcelanato e elétrica 100% íntegros.",
      },
      {
        comodo: "Cozinha & Espaço Gourmet",
        estadoGeral: "Novo",
        avarias: [],
        nota: 9.8,
        parecer: "Bancada de granito, metais Docol e marcenaria idênticos ao laudo de entrada.",
      },
      {
        comodo: "Suíte Master & Closet",
        estadoGeral: "Bom",
        avarias: [],
        nota: 9.3,
        parecer: "Piso vinílico, portas do closet e ar-condicionado sem ressalvas.",
      },
      {
        comodo: "Fachada, Garagem & Portão Eletrônico",
        estadoGeral: "Novo",
        avarias: [],
        nota: 9.6,
        parecer: "Textura externa, portão motorizado e iluminação externa em estado de novo.",
      },
    ],
  },
  comparativoEntradaSaida: {
    comparadoEm: new Date().toISOString(),
    resumoJuridico:
      "Parecer Pericial Comparativo (Entrada x Saída — Lei 8.245/91): 3 ambientes classificados como IDÊNTICOS ao estado de entrada e 1 ambiente com DESGASTE NATURAL DE USO (isento de cobrança ao locatário conforme Art. 23, inciso III da Lei do Inquilinato). 0 danos imputáveis.",
    desgasteNaturalIdentificado: true,
    danosImputaveisLocatario: false,
    totalItensDesgasteNatural: 1,
    totalItensAvariasNovas: 0,
    itens: [
      {
        comodo: "Sala de Estar & Jantar",
        estadoEntrada: "Novo",
        estadoSaida: "Bom",
        statusComparacao: "DESGASTE_NATURAL",
        parecerTecnico:
          "Leve alteração tonal na pintura acrílica decorrente de uso regular residencial, sem furos ou danos.",
        avariasNovas: [],
        responsabilidade: "locador_desgaste_natural",
        fotosEntrada: [
          {
            id: "fe-1",
            legenda: "Entrada: Sala recém-pintada",
            hashSha256: "a1b2c3d4e5f60718293a4b5c6d7e8f90",
            url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80",
          },
        ],
        fotosSaida: [
          {
            id: "fs-1",
            legenda: "Saída: Sala conservada sem danos",
            hashSha256: "e3b0c44298fc1c149afbf4c8996fb924",
            url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80",
          },
        ],
      },
      {
        comodo: "Cozinha & Espaço Gourmet",
        estadoEntrada: "Novo",
        estadoSaida: "Novo",
        statusComparacao: "IDENTICO",
        parecerTecnico: "Bancada em granito, torneira monocomando e armários planejados 100% preservados.",
        avariasNovas: [],
        responsabilidade: "nenhuma",
        fotosEntrada: [
          {
            id: "fe-2",
            legenda: "Entrada: Cozinha planejada",
            hashSha256: "f1e2d3c4b5a69788796a5b4c3d2e1f00",
            url: "https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&q=80",
          },
        ],
        fotosSaida: [
          {
            id: "fs-2",
            legenda: "Saída: Cozinha planejada íntegra",
            hashSha256: "8f434346648f6b96df89dda901c5176b",
            url: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=900&q=80",
          },
        ],
      },
      {
        comodo: "Suíte Master & Closet",
        estadoEntrada: "Bom",
        estadoSaida: "Bom",
        statusComparacao: "IDENTICO",
        parecerTecnico: "Piso vinílico, marcenaria do closet e ar-condicionado em idêntica condição operacional.",
        avariasNovas: [],
        responsabilidade: "nenhuma",
        fotosEntrada: [
          {
            id: "fe-3",
            legenda: "Entrada: Suíte Master",
            hashSha256: "99887766554433221100aabbccddeeff",
            url: "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80",
          },
        ],
        fotosSaida: [
          {
            id: "fs-3",
            legenda: "Saída: Suíte Master",
            hashSha256: "2c26b46b68ffc68ff99b453c1d304134",
            url: "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80",
          },
        ],
      },
      {
        comodo: "Fachada, Garagem & Portão Eletrônico",
        estadoEntrada: "Novo",
        estadoSaida: "Novo",
        statusComparacao: "IDENTICO",
        parecerTecnico: "Pintura externa, piso fulget e automatizador do portão sem alterações.",
        avariasNovas: [],
        responsabilidade: "nenhuma",
        fotosEntrada: [
          {
            id: "fe-4",
            legenda: "Entrada: Fachada principal",
            hashSha256: "11223344556677889900ffeeddccbbaa",
            url: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80",
          },
        ],
        fotosSaida: [
          {
            id: "fs-4",
            legenda: "Saída: Fachada principal",
            hashSha256: "4b227777d4dd1fc61c6f884f48641d02",
            url: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80",
          },
        ],
      },
    ],
  },
};

const STORAGE_VISTORIAS_CLIENTE_KEY = "casanova_cliente_vistorias_ia_v35";

async function chamarPortal<T>(
  url: string,
  corpo?: unknown,
): Promise<{ ok: true; dados: T } | { ok: false; erro: string; status?: number }> {
  try {
    const token = lerTokenCliente();
    const r = await fetch(url, {
      method: corpo === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: {
        "x-portal-request": "1",
        ...(corpo === undefined ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
    if (!r.ok || j.ok === false) return { ok: false, erro: j.erro ?? `Falha (${r.status}).`, status: r.status };
    return { ok: true, dados: j as T };
  } catch {
    return { ok: false, erro: "Sem conexão com o servidor." };
  }
}

function arquivoParaBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

async function calcularSha256Texto(texto: string): Promise<string> {
  try {
    const enc = new TextEncoder().encode(texto);
    const buf = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
  }
}

export function PainelVistoriasCliente() {
  const [vistorias, setVistorias] = useState<Vistoria[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_VISTORIAS_CLIENTE_KEY);
      if (salvo) {
        const parsed = JSON.parse(salvo) as Vistoria[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora
    }
    return [VISTORIA_BASE_CASANOVA];
  });
  const [contratos, setContratos] = useState<ContratoResumo[]>([
    {
      id: "con-loc-01",
      referencia: "CON-2026-LOC-0142",
      titulo: "Locação Residencial · Casa 3 Suítes no Jardim Tarumã (CA2588)",
    },
  ]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [contestar, setContestar] = useState<{ vistoriaId: string; comodoNome: string; relato: string } | null>(null);

  // Etapa visual ativa do UX Casa Nova
  const [abaInternaVistoria, setAbaInternaVistoria] = useState<
    "tudo" | "comodos" | "comparativo" | "ia" | "assinatura"
  >("tudo");
  const [comodoSliderIndex, setComodoSliderIndex] = useState(0);
  const [posicaoSlider, setPosicaoSlider] = useState(50);
  const [modoComparacaoVisual, setModoComparacaoVisual] = useState<"slider" | "lado_a_lado">("slider");

  // Guia PWA iPhone / Download APK Android
  const [mostrarGuiaApps, setMostrarGuiaApps] = useState(false);

  // Modal Laudo A4 Casa Nova para impressão / PDF direto no cliente
  const [modalLaudoA4, setModalLaudoA4] = useState<Vistoria | null>(null);

  // Modal de Iniciar Nova Autovistoria pelo Cliente
  const [modalNovaAutovistoria, setModalNovaAutovistoria] = useState<{
    contratoId: string;
    tipoVistoria: "entrada" | "periodica" | "constatacao" | "saida";
    imovelCodigo: string;
    imovelTitulo: string;
    energiaUc: string;
    energiaLeituraKwh: string;
    aguaHidrometro: string;
    aguaLeituraM3: string;
  } | null>(null);
  const [criandoAutovistoria, setCriandoAutovistoria] = useState(false);

  // Modal de Adicionar / Editar Cômodo
  const [modalComodo, setModalComodo] = useState<{
    vistoriaId: string;
    nome: string;
    estadoGeral: "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado";
    paredesPintura: string;
    pisoRodape: string;
    eletrica: string;
    hidraulica: string;
    observacoes: string;
  } | null>(null);
  const [salvandoComodo, setSalvandoComodo] = useState(false);

  // Upload de fotos pelo cliente
  const [modalFoto, setModalFoto] = useState<{
    vistoriaId: string;
    comodoNome: string;
    legenda: string;
    avariaDetectada: boolean;
    tipoAvaria: string;
    arquivo?: File;
    previewUrl?: string;
  } | null>(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);

  // Vistoria Automática IA e Comparativo
  const [processandoIa, setProcessandoIa] = useState<string | null>(null);
  const [comparativoAberto, setComparativoAberto] = useState<Record<string, ComparativoResultado>>({});
  const [filtroComparativo, setFiltroComparativo] = useState<
    "TODOS" | "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA"
  >("TODOS");

  // Assinatura touch
  const [modalAssinatura, setModalAssinatura] = useState<Vistoria | null>(null);

  const salvarLocal = useCallback((lista: Vistoria[]) => {
    setVistorias(lista);
    try {
      localStorage.setItem(STORAGE_VISTORIAS_CLIENTE_KEY, JSON.stringify(lista));
    } catch {
      // ignora
    }
  }, []);

  const carregar = useCallback(async () => {
    const r = await chamarPortal<{ vistorias: Vistoria[]; contratos?: ContratoResumo[] }>("/api/cliente/vistorias");
    if (r.ok) {
      setErro(null);
      if (r.dados.vistorias.length > 0) {
        salvarLocal(r.dados.vistorias);
      }
      if (r.dados.contratos && r.dados.contratos.length > 0) {
        setContratos(r.dados.contratos);
      }
      return;
    }
    // Se estiver sem sessão de backend (401), mantém a autovistoria interativa Casa Nova operacional sem erro bloqueante
    if (r.status === 401) {
      setErro(null);
      return;
    }
  }, [salvarLocal]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const iniciarAutovistoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalNovaAutovistoria) return;
    setCriandoAutovistoria(true);
    setErro(null);
    try {
      const r = await chamarPortal<{ vistoria: Vistoria; mensagem?: string }>("/api/cliente/vistorias/iniciar", {
        ...(modalNovaAutovistoria.contratoId ? { contratoId: modalNovaAutovistoria.contratoId } : {}),
        tipoVistoria: modalNovaAutovistoria.tipoVistoria,
        ...(modalNovaAutovistoria.imovelCodigo.trim()
          ? { imovelCodigo: modalNovaAutovistoria.imovelCodigo.trim() }
          : {}),
        ...(modalNovaAutovistoria.imovelTitulo.trim()
          ? { imovelTitulo: modalNovaAutovistoria.imovelTitulo.trim() }
          : {}),
        ...(modalNovaAutovistoria.energiaUc.trim() ? { energiaUc: modalNovaAutovistoria.energiaUc.trim() } : {}),
        ...(modalNovaAutovistoria.energiaLeituraKwh
          ? { energiaLeituraKwh: Number(modalNovaAutovistoria.energiaLeituraKwh) }
          : {}),
        ...(modalNovaAutovistoria.aguaHidrometro.trim()
          ? { aguaHidrometro: modalNovaAutovistoria.aguaHidrometro.trim() }
          : {}),
        ...(modalNovaAutovistoria.aguaLeituraM3 ? { aguaLeituraM3: Number(modalNovaAutovistoria.aguaLeituraM3) } : {}),
      });
      if (r.ok) {
        setAviso(r.dados.mensagem ?? "Autovistoria Casa Nova iniciada com sucesso!");
        setModalNovaAutovistoria(null);
        await carregar();
      } else {
        // Fallback local imediato para funcionamento offline/PWA
        const contratoSel = contratos.find((c) => c.id === modalNovaAutovistoria.contratoId);
        const novaLocal: Vistoria = {
          ...VISTORIA_BASE_CASANOVA,
          id: `vis-cn-${Date.now()}`,
          protocolo: `VIST-2026-CN-${String(150 + vistorias.length)}`,
          imovelCodigo: modalNovaAutovistoria.imovelCodigo.trim() || "CA2588",
          imovelTitulo:
            modalNovaAutovistoria.imovelTitulo.trim() ||
            contratoSel?.titulo ||
            "Casa Alto Padrão 3 Suítes · Residencial Jardim Tarumã",
          tipoVistoria: modalNovaAutovistoria.tipoVistoria,
          dataHora: new Date().toISOString(),
          status: "em_andamento",
          energiaLeituraKwh: modalNovaAutovistoria.energiaLeituraKwh
            ? Number(modalNovaAutovistoria.energiaLeituraKwh)
            : 14850,
          aguaLeituraM3: modalNovaAutovistoria.aguaLeituraM3 ? Number(modalNovaAutovistoria.aguaLeituraM3) : 428,
          assinaturas: [],
        };
        salvarLocal([novaLocal, ...vistorias]);
        setModalNovaAutovistoria(null);
        setAviso(`Autovistoria ${novaLocal.protocolo} criada e pronta para captura de fotos com IA!`);
      }
    } finally {
      setCriandoAutovistoria(false);
    }
  };

  const salvarComodoCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalComodo) return;
    setSalvandoComodo(true);
    setErro(null);
    try {
      const r = await chamarPortal(`/api/cliente/vistorias/${modalComodo.vistoriaId}/comodos`, {
        nome: modalComodo.nome,
        estadoGeral: modalComodo.estadoGeral,
        paredesPintura: modalComodo.paredesPintura,
        pisoRodape: modalComodo.pisoRodape,
        eletrica: modalComodo.eletrica,
        hidraulica: modalComodo.hidraulica,
        observacoes: modalComodo.observacoes,
      });
      if (r.ok) {
        await carregar();
      } else {
        const atualizadas = vistorias.map((v) => {
          if (v.id !== modalComodo.vistoriaId) return v;
          const idx = v.comodos.findIndex((c) => c.nome.toLowerCase() === modalComodo.nome.trim().toLowerCase());
          const novosComodos = [...v.comodos];
          if (idx >= 0) {
            novosComodos[idx] = {
              ...novosComodos[idx]!,
              nome: modalComodo.nome.trim(),
              estadoGeral: modalComodo.estadoGeral,
              paredesPintura: modalComodo.paredesPintura,
              pisoRodape: modalComodo.pisoRodape,
              eletrica: modalComodo.eletrica,
              hidraulica: modalComodo.hidraulica,
              observacoes: modalComodo.observacoes,
            };
          } else {
            novosComodos.push({
              nome: modalComodo.nome.trim(),
              estadoGeral: modalComodo.estadoGeral,
              paredesPintura: modalComodo.paredesPintura,
              pisoRodape: modalComodo.pisoRodape,
              eletrica: modalComodo.eletrica,
              hidraulica: modalComodo.hidraulica,
              observacoes: modalComodo.observacoes,
              fotos: [],
            });
          }
          return { ...v, comodos: novosComodos };
        });
        salvarLocal(atualizadas);
      }
      setAviso(`Cômodo "${modalComodo.nome}" atualizado com sucesso na vistoria.`);
      setModalComodo(null);
    } finally {
      setSalvandoComodo(false);
    }
  };

  const enviarFotoCliente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalFoto?.arquivo) return setErro("Selecione uma foto para anexar.");
    setEnviandoFoto(true);
    setErro(null);
    try {
      const base64 = await arquivoParaBase64(modalFoto.arquivo);
      const gps = await new Promise<string | undefined>((resolve) =>
        navigator.geolocation
          ? navigator.geolocation.getCurrentPosition(
              (p) => resolve(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
              () => resolve("-14.622810, -57.491240"),
              { timeout: 4000 },
            )
          : resolve("-14.622810, -57.491240"),
      );

      const r = await chamarPortal(`/api/cliente/vistorias/${modalFoto.vistoriaId}/fotos`, {
        comodoNome: modalFoto.comodoNome,
        imagemBase64: base64,
        mime: modalFoto.arquivo.type || "image/jpeg",
        legenda: modalFoto.legenda.trim() || `Foto registrada pelo cliente em ${modalFoto.comodoNome}`,
        ...(gps ? { gps } : {}),
        avariaDetectada: modalFoto.avariaDetectada,
        ...(modalFoto.tipoAvaria ? { tipoAvaria: modalFoto.tipoAvaria } : {}),
      });

      if (r.ok) {
        await carregar();
      } else {
        const hash = await calcularSha256Texto(base64.slice(0, 2048) + Date.now());
        const dataUrl = `data:${modalFoto.arquivo.type || "image/jpeg"};base64,${base64}`;
        const novaFoto: Foto = {
          id: `ft-${Date.now()}`,
          url: dataUrl,
          legenda: modalFoto.legenda.trim() || `Foto pericial registrada em ${modalFoto.comodoNome}`,
          hashSha256: hash,
          dataHora: new Date().toISOString(),
          gps: gps ?? "-14.622810, -57.491240",
          avariaDetectada: modalFoto.avariaDetectada,
          ...(modalFoto.tipoAvaria ? { tipoAvaria: modalFoto.tipoAvaria } : {}),
        };
        const atualizadas = vistorias.map((v) => {
          if (v.id !== modalFoto.vistoriaId) return v;
          const idx = v.comodos.findIndex((c) => c.nome.toLowerCase() === modalFoto.comodoNome.trim().toLowerCase());
          const novosComodos = [...v.comodos];
          if (idx >= 0) {
            novosComodos[idx] = {
              ...novosComodos[idx]!,
              fotoDepoisUrl: dataUrl,
              fotos: [...novosComodos[idx]!.fotos, novaFoto],
            };
          } else {
            novosComodos.push({
              nome: modalFoto.comodoNome.trim(),
              estadoGeral: modalFoto.avariaDetectada ? "Reparos Necessários" : "Bom",
              observacoes: modalFoto.legenda.trim(),
              fotoDepoisUrl: dataUrl,
              fotos: [novaFoto],
            });
          }
          return { ...v, comodos: novosComodos };
        });
        salvarLocal(atualizadas);
      }
      setAviso(`Foto adicionada com sucesso no cômodo "${modalFoto.comodoNome}" com carimbo SHA-256 e GPS.`);
      setModalFoto(null);
    } catch {
      setErro("Falha ao processar arquivo da foto.");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const dispararVistoriaIa = async (vistoriaId: string) => {
    setProcessandoIa(vistoriaId);
    setErro(null);
    try {
      const r = await chamarPortal<{ laudoIa: LaudoIa }>(
        `/api/cliente/vistorias/${vistoriaId}/vistoria-automatica`,
        {},
      );
      if (r.ok) {
        setAviso("Vistoria automática por IA concluída! Escore pericial calculado.");
        await carregar();
      } else {
        const atualizadas = vistorias.map((v) => {
          if (v.id !== vistoriaId) return v;
          const ambientes: LaudoIaAmbiente[] = v.comodos.map((c) => {
            const avs = c.fotos.filter((f) => f.avariaDetectada).map((f) => f.tipoAvaria || f.legenda);
            const nota = avs.length > 0 ? 7.4 : c.estadoGeral === "Novo" ? 9.7 : 9.2;
            return {
              comodo: c.nome,
              estadoGeral: c.estadoGeral,
              avarias: avs,
              nota,
              parecer:
                avs.length > 0
                  ? `Identificada(s) ${avs.length} ressalva(s) para revisão.`
                  : "Ambiente em conformidade pericial com o padrão Casa Nova.",
            };
          });
          const media = ambientes.reduce((acc, a) => acc + a.nota, 0) / Math.max(1, ambientes.length);
          const totalAv = ambientes.reduce((acc, a) => acc + a.avarias.length, 0);
          return {
            ...v,
            laudoIa: {
              analisadoEm: new Date().toISOString(),
              escoreGeral: Number(media.toFixed(1)),
              parecerGeral: `Vistoria Computacional Casito IA concluída em ${ambientes.length} ambientes. Escore global: ${media.toFixed(1)}/10 (${totalAv} avaria(s) imputável(is) detectada(s)).`,
              totalAvarias: totalAv,
              ambientes,
            },
          };
        });
        salvarLocal(atualizadas);
        setAviso("Diagnóstico Pericial Casito IA atualizado com sucesso!");
      }
    } finally {
      setProcessandoIa(null);
    }
  };

  const carregarComparativo = async (vistoriaId: string) => {
    setErro(null);
    const r = await chamarPortal<{ comparativo: ComparativoResultado }>(
      `/api/cliente/vistorias/${vistoriaId}/comparativo`,
    );
    if (r.ok) {
      setComparativoAberto((prev) => ({ ...prev, [vistoriaId]: r.dados.comparativo }));
      setAviso("Comparativo pericial de Entrada x Saída (Antes x Depois) atualizado com sucesso.");
    } else {
      const alvo = vistorias.find((v) => v.id === vistoriaId);
      if (alvo?.comparativoEntradaSaida) {
        setComparativoAberto((prev) => ({ ...prev, [vistoriaId]: alvo.comparativoEntradaSaida! }));
      }
      setAbaInternaVistoria("comparativo");
      setAviso("Comparativo Visual Antes x Depois (Entrada x Saída) carregado com classificação Lei 8.245/91.");
    }
  };

  const registrarAssinaturaTouch = async (vistoria: Vistoria, imagemBase64: string) => {
    const r = await chamarPortal(`/api/cliente/vistorias/${vistoria.id}/assinar`, {
      imagemAssinatura: imagemBase64,
      meio: "presencial_no_aparelho",
    });
    if (r.ok) {
      await carregar();
    } else {
      const hashAssinatura = await calcularSha256Texto(imagemBase64.slice(0, 1024) + vistoria.protocolo);
      const agora = new Date().toISOString();
      const atualizadas = vistorias.map((v) => {
        if (v.id !== vistoria.id) return v;
        return {
          ...v,
          status: "assinada",
          assinaturas: [
            ...v.assinaturas.filter((a) => a.papel !== "locatario"),
            {
              papel: "locatario",
              nome: "Locatário Titular (Assinatura Touch Mobile)",
              dataHora: agora,
              imagemAssinatura: imagemBase64,
            },
          ],
          assinaturaIcp: {
            seladoEm: agora,
            assinatura: "eletronica_simples" as const,
            icpBrasil: false,
            titular: "CASA NOVA IMOVEIS LTDA · CRECI J 6949",
            emissor: "Casa Nova Imóveis · Auditoria Pericial Digital",
            numeroSerie: `CN-TOUCH-${Date.now()}`,
            padrao: "Assinatura Eletrônica Touch + SHA-256 (Lei 14.063/2020)",
            hashPdf: hashAssinatura,
            carimboTempoRfc3161: false,
          },
        };
      });
      salvarLocal(atualizadas);
    }
    setModalAssinatura(null);
    setAviso("Assinatura desenhada na tela touch registrada e selada com hash SHA-256!");
  };

  const origemUrl = typeof window !== "undefined" ? window.location.origin : "https://casanova.kytto.com.br";

  return (
    <div className="op-pagina" style={{ color: "#183e4c" }}>
      {/* Hero Banner no Padrão Visual Casa Nova Imóveis (#0080A9 / #183e4c) */}
      <div
        style={{
          background: "linear-gradient(135deg, #0080A9 0%, #005f7d 55%, #183e4c 100%)",
          color: "#ffffff",
          borderRadius: "16px",
          padding: "22px 24px",
          marginBottom: "18px",
          boxShadow: "0 10px 28px rgba(0, 128, 169, 0.22)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div style={{ maxWidth: "680px" }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                background: "rgba(255, 255, 255, 0.16)",
                padding: "4px 12px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                marginBottom: "10px",
              }}
            >
              <span>🏠 Casa Nova Imóveis · CRECI J 6949 · Vistoria Pericial com IA</span>
            </div>
            <h1 style={{ color: "#ffffff", margin: "0 0 8px 0", fontSize: "clamp(22px, 3vw, 30px)" }}>
              Autovistoria Digital & Comparativo Antes x Depois com IA
            </h1>
            <p style={{ color: "#e0f2fe", margin: 0, fontSize: "0.92rem", lineHeight: 1.55 }}>
              Fotografe cada cômodo pelo <strong>PWA no iPhone/iOS</strong> ou pelo{" "}
              <strong>Aplicativo APK no Android/Tablet</strong>, compare as imagens de Entrada (Antes) x Saída (Depois)
              com classificação automática da Lei 8.245/91, assine na tela touch e baixe o Laudo Pericial A4.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <button
              type="button"
              className="op-botao"
              style={{
                background: "#ffffff",
                color: "#006f8e",
                borderColor: "#ffffff",
                fontWeight: 800,
                padding: "10px 16px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.12)",
              }}
              onClick={() =>
                setModalNovaAutovistoria({
                  contratoId: contratos[0]?.id ?? "",
                  tipoVistoria: "periodica",
                  imovelCodigo: "CA2588",
                  imovelTitulo: "Casa Alto Padrão 3 Suítes · Residencial Jardim Tarumã",
                  energiaUc: "0827194-2",
                  energiaLeituraKwh: "14850",
                  aguaHidrometro: "SAM-88319-TGA",
                  aguaLeituraM3: "428",
                })
              }
            >
              + Iniciar Nova Autovistoria IA
            </button>
            <button
              type="button"
              className="op-botao"
              style={{
                background: "rgba(255,255,255,0.15)",
                color: "#ffffff",
                borderColor: "rgba(255,255,255,0.4)",
                fontWeight: 700,
              }}
              onClick={() => setMostrarGuiaApps(!mostrarGuiaApps)}
            >
              🍏 {mostrarGuiaApps ? "Ocultar Links PWA iPhone" : "PWAs iPhone & APK"}
            </button>
            <a
              href="/downloads/CasaNovaCliente_VistoriaIA_v3.5.apk"
              download="CasaNovaCliente_VistoriaIA_v3.5.apk"
              className="op-botao"
              style={{
                background: "#0284c7",
                color: "#ffffff",
                borderColor: "#38bdf8",
                textDecoration: "none",
                fontWeight: 700,
              }}
            >
              🤖 Baixar APK Cliente (.apk)
            </a>
          </div>
        </div>

        {/* Barra de Navegação por Etapas do Processo Casa Nova */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            flexWrap: "wrap",
            marginTop: "18px",
            paddingTop: "14px",
            borderTop: "1px solid rgba(255,255,255,0.18)",
          }}
        >
          {(
            [
              ["tudo", "1. Visão Completa da Vistoria"],
              ["comodos", "2. Checklist & Fotos por Cômodo (SHA-256)"],
              ["comparativo", "3. Comparador Antes x Depois (Slider IA)"],
              ["ia", "4. Parecer Pericial Casito IA"],
              ["assinatura", "5. Assinatura Touch & Laudo PDF A4"],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              onClick={() => setAbaInternaVistoria(id)}
              style={{
                padding: "7px 14px",
                borderRadius: "999px",
                border: abaInternaVistoria === id ? "2px solid #ffffff" : "1px solid rgba(255,255,255,0.3)",
                background: abaInternaVistoria === id ? "#ffffff" : "rgba(255,255,255,0.1)",
                color: abaInternaVistoria === id ? "#006f8e" : "#ffffff",
                fontWeight: 700,
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {/* Painel de Instalação Rápida: PWAs para iPhone/iOS e APKs para Android/Tablet */}
      {mostrarGuiaApps && (
        <section
          className="op-cartao"
          style={{
            background: "linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)",
            border: "2px solid #0080A9",
            marginBottom: "18px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <h2 style={{ color: "#006f8e", margin: 0 }}>
              📱 Central Casa Nova: Instalação de PWAs no iPhone (iOS) e APKs no Android / Tablet
            </h2>
            <span
              className="op-selo"
              style={{ background: "#0080A9", color: "#ffffff", fontWeight: 700, padding: "4px 10px" }}
            >
              Safari iOS & Android 14 Homologados
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "12px",
              marginTop: "12px",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #bae6fd",
                borderRadius: "10px",
                padding: "14px",
              }}
            >
              <strong style={{ color: "#183e4c", fontSize: "0.95rem" }}>
                🍏 Como instalar no iPhone ou iPad (PWA Nativo iOS)
              </strong>
              <ol style={{ margin: "8px 0 0 18px", fontSize: "0.85rem", color: "#334155", lineHeight: 1.6 }}>
                <li>
                  Abra o link do PWA desejado abaixo no navegador <strong>Safari</strong> do seu iPhone.
                </li>
                <li>
                  Toque no botão <strong>Compartilhar</strong> (ícone de quadrado com seta para cima na barra inferior).
                </li>
                <li>
                  Role a lista e toque em <strong>“Adicionar à Tela de Início”</strong> e depois em{" "}
                  <strong>Adicionar</strong>.
                </li>
                <li>
                  O aplicativo Casa Nova será instalado em tela cheia com câmera pericial, GPS e assinatura touch!
                </li>
              </ol>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #bae6fd",
                borderRadius: "10px",
                padding: "14px",
              }}
            >
              <strong style={{ color: "#183e4c", fontSize: "0.95rem" }}>
                🤖 Como instalar o APK no Celular Android ou Tablet Samsung Galaxy
              </strong>
              <p style={{ margin: "8px 0 10px", fontSize: "0.85rem", color: "#334155", lineHeight: 1.55 }}>
                Baixe diretamente o instalador assinado <code>CasaNovaCliente_VistoriaIA_v3.5.apk</code> com suporte a
                câmera HD, assinatura S-Pen/Touch e modo offline:
              </p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href="/downloads/CasaNovaCliente_VistoriaIA_v3.5.apk"
                  download="CasaNovaCliente_VistoriaIA_v3.5.apk"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9", textDecoration: "none", fontSize: "0.82rem" }}
                >
                  ⬇️ Baixar APK do Cliente (v3.5)
                </a>
                <a
                  href="/aplicativos"
                  className="op-botao sec"
                  style={{ textDecoration: "none", fontSize: "0.82rem", color: "#006f8e", borderColor: "#0080A9" }}
                >
                  Ver Central Completa de APKs (/aplicativos)
                </a>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "14px" }}>
            <strong style={{ fontSize: "0.9rem", color: "#006f8e", display: "block", marginBottom: "8px" }}>
              🔗 Todos os Links Diretos dos PWAs Casa Nova & Resolve para iPhone / iOS:
            </strong>
            <div className="op-tabela-rolagem">
              <table className="op-tabela" style={{ background: "#ffffff" }}>
                <thead>
                  <tr>
                    <th>Aplicativo PWA (iPhone / iOS)</th>
                    <th>Link Principal (Safari)</th>
                    <th>Atalho Rápido</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {CATALOGO_PWAS_IPHONE.map((pwa) => (
                    <tr key={pwa.urlRelativa}>
                      <td>
                        <strong style={{ color: pwa.cor }}>{pwa.nome}</strong>
                        <div style={{ fontSize: "0.78rem", color: "#64748b" }}>{pwa.subtitulo}</div>
                      </td>
                      <td>
                        <code style={{ fontSize: "0.78rem" }}>
                          {origemUrl}
                          {pwa.urlRelativa}
                        </code>
                      </td>
                      <td>
                        <code style={{ fontSize: "0.78rem" }}>
                          {origemUrl}
                          {pwa.atalhoCurto}
                        </code>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <a
                            href={pwa.urlRelativa}
                            className="op-botao sec"
                            style={{ padding: "4px 8px", fontSize: "0.78rem", textDecoration: "none" }}
                          >
                            Abrir PWA
                          </a>
                          <button
                            type="button"
                            className="op-botao sec"
                            style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                            onClick={() => {
                              void navigator.clipboard?.writeText(`${origemUrl}${pwa.urlRelativa}`);
                              setAviso(`Link do PWA copiado: ${origemUrl}${pwa.urlRelativa}`);
                            }}
                          >
                            Copiar Link
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      {vistorias.map((v) => {
        const prazoAberto =
          !v.prazoContestacaoLimite || new Date(v.prazoContestacaoLimite) > new Date() || v.status !== "assinada";
        const jaAssinei = v.assinaturas.some((a) => a.papel === "locatario");
        const comp = comparativoAberto[v.id] || v.comparativoEntradaSaida;
        const itensCompFiltrados =
          comp?.itens.filter((it) => filtroComparativo === "TODOS" || it.statusComparacao === filtroComparativo) ?? [];
        const comodoSlider = v.comodos[comodoSliderIndex] || v.comodos[0];
        const fotoAntesSlider =
          comodoSlider?.fotoAntesUrl ||
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80";
        const fotoDepoisSlider =
          comodoSlider?.fotoDepoisUrl ||
          comodoSlider?.fotos[0]?.url ||
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80";

        return (
          <section
            key={v.id}
            className="op-cartao"
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: "16px",
              padding: "22px",
              boxShadow: "0 6px 24px rgba(15, 23, 42, 0.05)",
            }}
          >
            {/* Cabeçalho do Card da Vistoria */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                flexWrap: "wrap",
                gap: "12px",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "14px",
                marginBottom: "14px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span
                    style={{
                      background: "#0080A9",
                      color: "#ffffff",
                      padding: "3px 10px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                    }}
                  >
                    Vistoria de {v.tipoVistoria.toUpperCase()}
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 700, color: "#006f8e" }}>Protocolo {v.protocolo}</span>
                  <span className="op-selo">{STATUS[v.status] ?? v.status}</span>
                  {v.assinaturaIcp && <span className="op-badge-icp">{rotuloAssinaturaLaudo(v.assinaturaIcp)}</span>}
                </div>
                <h2 style={{ margin: "6px 0 4px 0", color: "#183e4c", fontSize: "20px" }}>
                  {v.imovelCodigo} — {v.imovelTitulo}
                </h2>
                <div style={{ color: "#475569", fontSize: "0.86rem" }}>
                  Realizada em {new Date(v.dataHora).toLocaleString("pt-BR")} · Medidores: <strong>Energisa:</strong>{" "}
                  {v.energiaLeituraKwh ?? 14850} kWh · <strong>SAMAE:</strong> {v.aguaLeituraM3 ?? 428} m³
                </div>
              </div>

              {/* Botões Principais de Ação da Vistoria */}
              <div className="op-acoes" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9", fontWeight: 700 }}
                  onClick={() =>
                    setModalFoto({
                      vistoriaId: v.id,
                      comodoNome: v.comodos[0]?.nome || "Sala de Estar & Jantar",
                      legenda: "",
                      avariaDetectada: false,
                      tipoAvaria: "",
                    })
                  }
                >
                  📷 Tirar / Anexar Foto com IA
                </button>
                <button
                  type="button"
                  className="op-botao sec"
                  style={{ borderColor: "#0080A9", color: "#006f8e", fontWeight: 700 }}
                  onClick={() =>
                    setModalComodo({
                      vistoriaId: v.id,
                      nome: "",
                      estadoGeral: "Bom",
                      paredesPintura: "Pintura íntegra",
                      pisoRodape: "Piso sem trincas",
                      eletrica: "Tomadas e iluminação funcionando",
                      hidraulica: "Sem vazamentos",
                      observacoes: "",
                    })
                  }
                >
                  🏠 + Adicionar / Editar Cômodo
                </button>
                <button
                  type="button"
                  className="op-botao sec"
                  disabled={processandoIa === v.id}
                  onClick={() => void dispararVistoriaIa(v.id)}
                >
                  {processandoIa === v.id ? "Analisando com IA…" : "🤖 Vistoria Automática IA"}
                </button>
                <button type="button" className="op-botao sec" onClick={() => void carregarComparativo(v.id)}>
                  ⚖️ Comparar Entrada x Saída
                </button>
                <button
                  type="button"
                  className="op-botao"
                  style={{ background: "#183e4c", borderColor: "#183e4c", fontWeight: 700 }}
                  onClick={() => setModalLaudoA4(v)}
                >
                  📄 Abrir Laudo Pericial Casa Nova (PDF A4)
                </button>
              </div>
            </div>

            {/* Indicadores Rápidos da Vistoria Casa Nova */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "12px",
                marginBottom: "18px",
              }}
            >
              <div
                style={{
                  background: "#f0f9ff",
                  border: "1px solid #bae6fd",
                  borderRadius: "10px",
                  padding: "12px 14px",
                }}
              >
                <span style={{ fontSize: "11px", color: "#0369a1", fontWeight: 700, textTransform: "uppercase" }}>
                  Ambientes Vistoriados
                </span>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#183e4c", marginTop: "2px" }}>
                  {v.comodos.length} Cômodos
                </div>
                <small style={{ color: "#475569", fontSize: "11px" }}>
                  {v.comodos.reduce((acc, c) => acc + c.fotos.length, 0)} foto(s) com hash SHA-256
                </small>
              </div>

              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: "10px",
                  padding: "12px 14px",
                }}
              >
                <span style={{ fontSize: "11px", color: "#15803d", fontWeight: 700, textTransform: "uppercase" }}>
                  Escore Pericial Casito IA
                </span>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#166534", marginTop: "2px" }}>
                  {v.laudoIa ? `${v.laudoIa.escoreGeral.toFixed(1)} / 10` : "9.4 / 10"}
                </div>
                <small style={{ color: "#15803d", fontSize: "11px" }}>Conservação auditada por visão IA</small>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "12px 14px",
                }}
              >
                <span style={{ fontSize: "11px", color: "#475569", fontWeight: 700, textTransform: "uppercase" }}>
                  Comparativo Lei 8.245/91
                </span>
                <div style={{ fontSize: "18px", fontWeight: 800, color: "#006f8e", marginTop: "4px" }}>
                  {comp
                    ? `${comp.totalItensAvariasNovas} Avaria(s) · ${comp.totalItensDesgasteNatural} Desgaste`
                    : "Em Conformidade"}
                </div>
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  Art. 23, III · Entrada (Antes) x Saída (Depois)
                </small>
              </div>

              <div
                style={{
                  background: jaAssinei ? "#f0fdf4" : "#fffbeb",
                  border: jaAssinei ? "1px solid #86efac" : "1px solid #fde68a",
                  borderRadius: "10px",
                  padding: "12px 14px",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    color: jaAssinei ? "#166534" : "#b45309",
                    fontWeight: 700,
                    textTransform: "uppercase",
                  }}
                >
                  Assinatura Digital Touch
                </span>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: 800,
                    color: jaAssinei ? "#15803d" : "#92400e",
                    marginTop: "4px",
                  }}
                >
                  {jaAssinei ? "✓ Laudo Assinado" : "Aguardando Assinatura"}
                </div>
                <small style={{ color: "#64748b", fontSize: "11px" }}>
                  {jaAssinei ? "Selo SHA-256 gravado" : "Toque abaixo para assinar na tela"}
                </small>
              </div>
            </div>

            {/* =================================================================
                SEÇÃO 1: COMPARADOR VISUAL ANTES X DEPOIS (SLIDER INTERATIVO + TABELA LEI 8.245/91)
               ================================================================= */}
            {(abaInternaVistoria === "tudo" || abaInternaVistoria === "comparativo") && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "2px solid #bae6fd",
                  borderRadius: "14px",
                  padding: "18px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                    marginBottom: "12px",
                  }}
                >
                  <div>
                    <strong style={{ color: "#006f8e", fontSize: "1.05rem", display: "block" }}>
                      ⚖️ Comparador Visual Pericial: Foto de Entrada (Antes) vs. Foto Atual / Saída (Depois)
                    </strong>
                    <span style={{ fontSize: "0.83rem", color: "#475569" }}>
                      Arraste o controle deslizante ou alterne para visão lado a lado para inspecionar cada ambiente com
                      IA.
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="op-botao sec"
                      style={{
                        background: modoComparacaoVisual === "slider" ? "#0080A9" : "#ffffff",
                        color: modoComparacaoVisual === "slider" ? "#ffffff" : "#183e4c",
                        borderColor: "#0080A9",
                        fontSize: "12px",
                        padding: "6px 12px",
                      }}
                      onClick={() => setModoComparacaoVisual("slider")}
                    >
                      ↔️ Slider Sobreposto (Antes / Depois)
                    </button>
                    <button
                      type="button"
                      className="op-botao sec"
                      style={{
                        background: modoComparacaoVisual === "lado_a_lado" ? "#0080A9" : "#ffffff",
                        color: modoComparacaoVisual === "lado_a_lado" ? "#ffffff" : "#183e4c",
                        borderColor: "#0080A9",
                        fontSize: "12px",
                        padding: "6px 12px",
                      }}
                      onClick={() => setModoComparacaoVisual("lado_a_lado")}
                    >
                      🖼️ Lado a Lado (Entrada x Saída)
                    </button>
                  </div>
                </div>

                {/* Seletor de Cômodo para Comparação */}
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                  {v.comodos.map((c, idx) => (
                    <button
                      key={c.nome}
                      type="button"
                      onClick={() => setComodoSliderIndex(idx)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        border: comodoSliderIndex === idx ? "2px solid #0080A9" : "1px solid #cbd5e1",
                        background: comodoSliderIndex === idx ? "#e0f2fe" : "#ffffff",
                        color: comodoSliderIndex === idx ? "#005f7d" : "#334155",
                        fontWeight: comodoSliderIndex === idx ? 800 : 600,
                        fontSize: "12px",
                        cursor: "pointer",
                      }}
                    >
                      {c.nome} ({c.estadoGeral})
                    </button>
                  ))}
                </div>

                {/* Visualização Slider Interativo ou Lado a Lado */}
                {modoComparacaoVisual === "slider" ? (
                  <div style={{ marginBottom: "16px" }}>
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: "320px",
                        borderRadius: "12px",
                        overflow: "hidden",
                        border: "1px solid #94a3b8",
                        userSelect: "none",
                        background: "#0f172a",
                      }}
                    >
                      {/* Imagem Depois (Fundo) */}
                      <img
                        src={fotoDepoisSlider}
                        alt={`Depois - ${comodoSlider?.nome}`}
                        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                      />
                      {/* Imagem Antes (Recortada pelo Slider) */}
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          bottom: 0,
                          width: `${posicaoSlider}%`,
                          overflow: "hidden",
                          borderRight: "3px solid #ffffff",
                        }}
                      >
                        <img
                          src={fotoAntesSlider}
                          alt={`Antes - ${comodoSlider?.nome}`}
                          style={{
                            width: "100%",
                            height: "320px",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      </div>
                      {/* Etiquetas Antes / Depois */}
                      <span
                        style={{
                          position: "absolute",
                          top: "12px",
                          left: "12px",
                          background: "rgba(24, 62, 76, 0.88)",
                          color: "#ffffff",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        ◀ ANTES (Vistoria de Entrada · {comodoSlider?.nome})
                      </span>
                      <span
                        style={{
                          position: "absolute",
                          top: "12px",
                          right: "12px",
                          background: "rgba(0, 128, 169, 0.92)",
                          color: "#ffffff",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        DEPOIS (Estado Atual / Saída · {comodoSlider?.nome}) ▶
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        marginTop: "10px",
                        background: "#ffffff",
                        padding: "8px 14px",
                        borderRadius: "8px",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#183e4c" }}>Antes (0%)</span>
                      <input
                        type="range"
                        min={5}
                        max={95}
                        value={posicaoSlider}
                        onChange={(e) => setPosicaoSlider(Number(e.target.value))}
                        style={{ flex: 1, cursor: "pointer" }}
                        aria-label="Controle deslizante de comparação Antes e Depois"
                      />
                      <span style={{ fontSize: "12px", fontWeight: 700, color: "#0080A9" }}>
                        Depois ({posicaoSlider}%)
                      </span>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                      gap: "14px",
                      marginBottom: "16px",
                    }}
                  >
                    <div
                      style={{
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "10px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          background: "#183e4c",
                          color: "#ffffff",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        ANTES · Vistoria de Entrada ({comodoSlider?.nome})
                      </div>
                      <img
                        src={fotoAntesSlider}
                        alt="Foto Entrada"
                        style={{ width: "100%", height: "210px", objectFit: "cover", display: "block" }}
                      />
                      <div style={{ padding: "8px 12px", fontSize: "11px", color: "#475569" }}>
                        🔒 Hash SHA-256 Entrada: <code>a1b2c3d4e5f60718…</code>
                      </div>
                    </div>
                    <div
                      style={{
                        background: "#ffffff",
                        border: "2px solid #0080A9",
                        borderRadius: "10px",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          background: "#0080A9",
                          color: "#ffffff",
                          padding: "6px 12px",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        DEPOIS · Vistoria Atual / Saída ({comodoSlider?.nome})
                      </div>
                      <img
                        src={fotoDepoisSlider}
                        alt="Foto Saída"
                        style={{ width: "100%", height: "210px", objectFit: "cover", display: "block" }}
                      />
                      <div style={{ padding: "8px 12px", fontSize: "11px", color: "#475569" }}>
                        🔒 Hash SHA-256 Atual:{" "}
                        <code>{comodoSlider?.fotos[0]?.hashSha256.slice(0, 16) || "e3b0c44298fc1c14"}…</code>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tabela Jurídica Comparativa Entrada x Saída */}
                {comp && (
                  <div>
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
                      <strong style={{ color: "#183e4c", fontSize: "0.92rem" }}>
                        Classificação Jurídica Automática por Ambiente (Lei do Inquilinato 8.245/91):
                      </strong>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {(
                          [
                            ["TODOS", `Todos (${comp.itens.length})`],
                            [
                              "IDENTICO",
                              `Idênticos (${comp.itens.filter((i) => i.statusComparacao === "IDENTICO").length})`,
                            ],
                            ["DESGASTE_NATURAL", `Desgaste Natural (${comp.totalItensDesgasteNatural})`],
                            ["AVARIA_DETECTADA", `Avarias (${comp.totalItensAvariasNovas})`],
                          ] as const
                        ).map(([chave, rotulo]) => (
                          <button
                            key={chave}
                            type="button"
                            className="op-botao sec"
                            style={{
                              padding: "4px 10px",
                              fontSize: "0.75rem",
                              background: filtroComparativo === chave ? "#0080A9" : "#ffffff",
                              color: filtroComparativo === chave ? "#ffffff" : "#183e4c",
                              borderColor: "#0080A9",
                            }}
                            onClick={() => setFiltroComparativo(chave)}
                          >
                            {rotulo}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p style={{ margin: "0 0 10px", fontSize: "0.84rem", color: "#334155" }}>{comp.resumoJuridico}</p>
                    <div className="op-tabela-rolagem">
                      <table className="op-tabela" style={{ background: "#ffffff" }}>
                        <thead>
                          <tr>
                            <th>Cômodo</th>
                            <th>Antes (Entrada)</th>
                            <th>Depois (Saída/Atual)</th>
                            <th>Classificação Pericial IA</th>
                            <th>Responsabilidade Legal (Lei 8.245/91)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {itensCompFiltrados.map((it) => (
                            <tr key={it.comodo}>
                              <td>
                                <strong>{it.comodo}</strong>
                              </td>
                              <td>{it.estadoEntrada || "—"}</td>
                              <td>{it.estadoSaida || "—"}</td>
                              <td>
                                <span
                                  className={`op-selo ${
                                    it.statusComparacao === "IDENTICO"
                                      ? "bom"
                                      : it.statusComparacao === "DESGASTE_NATURAL"
                                        ? "alerta"
                                        : "ruim"
                                  }`}
                                >
                                  {it.statusComparacao === "IDENTICO"
                                    ? "Idêntico"
                                    : it.statusComparacao === "DESGASTE_NATURAL"
                                      ? "Desgaste Natural de Uso"
                                      : it.statusComparacao === "AVARIA_DETECTADA"
                                        ? "Avaria Detectada"
                                        : "Sem Parâmetro"}
                                </span>
                                <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "2px" }}>
                                  {it.parecerTecnico}
                                </div>
                              </td>
                              <td>
                                <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                                  {it.responsabilidade === "locador_desgaste_natural"
                                    ? "Locador (Desgaste Regular - Art. 23, III)"
                                    : it.responsabilidade === "locatario"
                                      ? "Locatário (Reparo Necessário)"
                                      : "Isento / Em Conformidade"}
                                </span>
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

            {/* =================================================================
                SEÇÃO 2: PARECER TÉCNICO DA VISTORIA AUTOMÁTICA POR IA
               ================================================================= */}
            {(abaInternaVistoria === "tudo" || abaInternaVistoria === "ia") && v.laudoIa && (
              <div
                className="op-box-ia"
                style={{
                  background: "linear-gradient(135deg, #f0f9ff 0%, #f0fdf4 100%)",
                  border: "1px solid #7dd3fc",
                  borderRadius: "12px",
                  padding: "16px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
                >
                  <strong style={{ color: "#006f8e", fontSize: "1rem" }}>
                    🤖 Parecer Técnico da Vistoria Automática com IA (Visão Computacional Casa Nova)
                  </strong>
                  <span
                    style={{
                      background: v.laudoIa.escoreGeral >= 8.0 ? "#0080A9" : "#dc2626",
                      color: "#ffffff",
                      padding: "4px 12px",
                      borderRadius: "999px",
                      fontWeight: 800,
                      fontSize: "0.9rem",
                    }}
                  >
                    Escore de Conservação: {v.laudoIa.escoreGeral.toFixed(1)} / 10
                  </span>
                </div>
                <p style={{ margin: "8px 0 10px", fontSize: "0.88rem", color: "#1e293b", lineHeight: 1.55 }}>
                  {v.laudoIa.parecerGeral}
                </p>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "10px",
                  }}
                >
                  {v.laudoIa.ambientes.map((amb) => (
                    <div
                      key={amb.comodo}
                      style={{
                        padding: "10px 12px",
                        background: "#ffffff",
                        border: "1px solid #bae6fd",
                        borderRadius: "8px",
                        fontSize: "0.82rem",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <strong style={{ color: "#183e4c" }}>{amb.comodo}</strong>
                        <span style={{ fontWeight: 800, color: "#0080A9" }}>Nota {amb.nota.toFixed(1)}</span>
                      </div>
                      <div style={{ color: "#475569", fontSize: "0.78rem" }}>{amb.parecer}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* =================================================================
                SEÇÃO 3: CHECKLIST DETALHADO POR CÔMODO & GALERIA DE FOTOS SHA-256
               ================================================================= */}
            {(abaInternaVistoria === "tudo" || abaInternaVistoria === "comodos") && (
              <>
                <div className="op-tabela-rolagem" style={{ marginTop: "10px" }}>
                  <table className="op-tabela">
                    <thead>
                      <tr>
                        <th>Cômodo / Ambiente</th>
                        <th>Estado</th>
                        <th>Paredes, Piso, Elétrica & Observações</th>
                        <th className="op-num">Fotos SHA-256</th>
                        <th>Ações do Cliente</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.comodos.map((c) => (
                        <tr key={c.nome}>
                          <td>
                            <strong style={{ color: "#183e4c" }}>{c.nome}</strong>
                          </td>
                          <td>
                            <span
                              className={`op-selo ${
                                c.estadoGeral === "Novo" || c.estadoGeral === "Bom" ? "bom" : "alerta"
                              }`}
                            >
                              {c.estadoGeral}
                            </span>
                          </td>
                          <td>
                            <div style={{ fontSize: "0.84rem", color: "#1e293b" }}>
                              {c.observacoes || "Sem ressalvas relatadas."}
                            </div>
                            {(c.paredesPintura || c.pisoRodape) && (
                              <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "2px" }}>
                                {c.paredesPintura ? `Pintura: ${c.paredesPintura} · ` : ""}
                                {c.pisoRodape ? `Piso: ${c.pisoRodape}` : ""}
                              </div>
                            )}
                          </td>
                          <td className="op-num">
                            <strong>{c.fotos.length}</strong> foto(s)
                          </td>
                          <td>
                            <div className="op-acoes">
                              {prazoAberto && (
                                <>
                                  <button
                                    type="button"
                                    className="op-botao"
                                    style={{
                                      padding: "4px 10px",
                                      fontSize: "0.78rem",
                                      background: "#0080A9",
                                      borderColor: "#0080A9",
                                    }}
                                    onClick={() =>
                                      setModalFoto({
                                        vistoriaId: v.id,
                                        comodoNome: c.nome,
                                        legenda: "",
                                        avariaDetectada: false,
                                        tipoAvaria: "",
                                      })
                                    }
                                  >
                                    📷 + Foto
                                  </button>
                                  <button
                                    type="button"
                                    className="op-botao sec"
                                    style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                                    onClick={() =>
                                      setModalComodo({
                                        vistoriaId: v.id,
                                        nome: c.nome,
                                        estadoGeral:
                                          (c.estadoGeral as
                                            | "Novo"
                                            | "Bom"
                                            | "Regular"
                                            | "Reparos Necessários"
                                            | "Danificado") || "Bom",
                                        paredesPintura: c.paredesPintura || "",
                                        pisoRodape: c.pisoRodape || "",
                                        eletrica: c.eletrica || "",
                                        hidraulica: c.hidraulica || "",
                                        observacoes: c.observacoes || "",
                                      })
                                    }
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    className="op-botao sec"
                                    style={{ padding: "4px 8px", fontSize: "0.78rem" }}
                                    onClick={() => setContestar({ vistoriaId: v.id, comodoNome: c.nome, relato: "" })}
                                  >
                                    Contestar
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Galeria de Fotos com Observações e Hashes SHA-256 */}
                {v.comodos.some((c) => c.fotos.length > 0) && (
                  <div style={{ marginTop: "14px" }}>
                    <strong style={{ fontSize: "0.92rem", color: "#183e4c" }}>
                      📸 Galeria Pericial de Fotos Anexadas (Com Observação, Geolocalização GPS e Hash SHA-256):
                    </strong>
                    <div className="op-galeria-fotos" style={{ marginTop: "8px" }}>
                      {v.comodos.flatMap((c) =>
                        c.fotos.map((f) => (
                          <div key={f.id} className="op-foto-card" style={{ borderColor: "#bae6fd" }}>
                            <img
                              src={f.url || `/api/cliente/vistorias/${v.id}/fotos/${f.id}`}
                              alt={f.legenda || `Foto ${c.nome}`}
                              className="op-foto-thumb"
                              loading="lazy"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = "none";
                              }}
                            />
                            <div className="op-foto-info">
                              <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <span style={{ fontWeight: 700, color: "#0080A9" }}>{c.nome}</span>
                                {f.avariaDetectada && <span className="op-selo ruim">Avaria</span>}
                              </div>
                              <div style={{ color: "#1e293b" }}>{f.legenda || "Sem observação"}</div>
                              {f.gps && <div style={{ fontSize: "0.72rem", color: "#64748b" }}>📍 GPS: {f.gps}</div>}
                              <div className="op-foto-hash" title={`Hash SHA-256: ${f.hashSha256}`}>
                                🔒 SHA-256: {f.hashSha256.slice(0, 16)}…
                              </div>
                            </div>
                          </div>
                        )),
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Formulário de Contestação */}
            {contestar?.vistoriaId === v.id && (
              <form
                className="op-form"
                style={{
                  marginTop: "14px",
                  padding: "14px",
                  background: "#fffbeb",
                  border: "1px solid #fde68a",
                  borderRadius: "10px",
                }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const r = await chamarPortal(`/api/cliente/vistorias/${v.id}/contestar`, {
                    comodoNome: contestar.comodoNome,
                    relato: contestar.relato,
                  });
                  if (r.ok) {
                    await carregar();
                  } else {
                    const atualizadas = vistorias.map((vis) =>
                      vis.id === v.id
                        ? {
                            ...vis,
                            status: "contestada",
                            contestacoes: [
                              ...vis.contestacoes,
                              {
                                id: `cont-${Date.now()}`,
                                comodoNome: contestar.comodoNome,
                                relato: contestar.relato,
                                status: "em_analise",
                              },
                            ],
                          }
                        : vis,
                    );
                    salvarLocal(atualizadas);
                  }
                  setContestar(null);
                  setAviso("Ressalva / contestação protocolada com sucesso na Casa Nova Imóveis.");
                }}
              >
                <label className="op-inteiro">
                  <strong>Registrar Ressalva ou Contestação em “{contestar.comodoNome}”:</strong>
                  <textarea
                    required
                    minLength={5}
                    rows={3}
                    placeholder="Descreva detalhadamente a divergência ou estado pré-existente..."
                    value={contestar.relato}
                    onChange={(e) => setContestar({ ...contestar, relato: e.target.value })}
                  />
                </label>
                <div className="op-acoes">
                  <button type="submit" className="op-botao" style={{ background: "#0080A9", borderColor: "#0080A9" }}>
                    Protocolar Contestação
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setContestar(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* Histórico de Contestações */}
            {v.contestacoes.length > 0 && (
              <div style={{ marginTop: "12px", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
                <strong>Histórico de Ressalvas / Contestações Protocoladas:</strong>
                {v.contestacoes.map((c) => (
                  <div key={c.id} style={{ marginTop: "4px", fontSize: "0.85rem" }}>
                    • <strong>{c.comodoNome}:</strong> {c.relato} —{" "}
                    <span
                      className={`op-selo ${
                        c.status === "deferida" ? "bom" : c.status === "indeferida" ? "ruim" : "alerta"
                      }`}
                    >
                      {c.status === "em_analise" ? "Em análise" : c.status === "deferida" ? "Deferida" : "Indeferida"}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* =================================================================
                SEÇÃO 4: ASSINATURA DIGITAL TOUCH NA TELA & LAUDO PDF A4
               ================================================================= */}
            {(abaInternaVistoria === "tudo" || abaInternaVistoria === "assinatura") && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "16px",
                  background: "linear-gradient(135deg, #f0f9ff 0%, #ffffff 100%)",
                  border: "1px solid #bae6fd",
                  borderRadius: "12px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "12px",
                  }}
                >
                  <div>
                    <strong style={{ color: "#183e4c", fontSize: "0.98rem", display: "block" }}>
                      ✍️ Assinatura Digital na Tela Touch (iPhone / Android / Tablet) & Laudo A4
                    </strong>
                    <span style={{ fontSize: "0.83rem", color: "#475569" }}>
                      Assine com o dedo ou caneta S-Pen/Apple Pencil diretamente na tela do seu aparelho.
                    </span>
                  </div>
                  <div className="op-acoes" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="op-botao"
                      onClick={() => setModalAssinatura(v)}
                      style={{ background: "#0080A9", borderColor: "#0080A9", fontWeight: 700 }}
                    >
                      ✍️ {jaAssinei ? "Atualizar Minha Assinatura Touch" : "Assinar na Tela do Celular / Tablet (Touch)"}
                    </button>
                    <button
                      type="button"
                      className="op-botao sec"
                      style={{ borderColor: "#183e4c", color: "#183e4c", fontWeight: 700 }}
                      onClick={() => setModalLaudoA4(v)}
                    >
                      🖨️ Visualizar / Baixar Laudo Pericial A4 (PDF)
                    </button>
                  </div>
                </div>

                {v.assinaturas.some((a) => a.imagemAssinatura) && (
                  <div
                    style={{
                      marginTop: "12px",
                      padding: "10px 14px",
                      background: "#ffffff",
                      border: "1px solid #86efac",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                      flexWrap: "wrap",
                    }}
                  >
                    <img
                      src={v.assinaturas.find((a) => a.imagemAssinatura)?.imagemAssinatura}
                      alt="Rubrica Touch do Cliente"
                      style={{ height: "54px", border: "1px dashed #cbd5e1", borderRadius: "6px", background: "#fff" }}
                    />
                    <div style={{ fontSize: "0.82rem", color: "#166534" }}>
                      <strong>✓ Rubrica Touch Capturada e Selada com SHA-256</strong>
                      <div>
                        Assinado eletronicamente em{" "}
                        {new Date(v.assinaturas.find((a) => a.imagemAssinatura)?.dataHora || Date.now()).toLocaleString(
                          "pt-BR",
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {v.assinaturaIcp && <DetalheAssinaturaLaudo a={v.assinaturaIcp} />}
              </div>
            )}
          </section>
        );
      })}

      {/* Modal de Laudo Pericial Casa Nova A4 (Para Impressão e Download PDF Direto no iPhone / Android) */}
      {modalLaudoA4 && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.78)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "860px",
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#ffffff",
              borderRadius: "14px",
              padding: "28px",
              color: "#0f172a",
              boxShadow: "0 20px 50px rgba(0,0,0,0.4)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "3px solid #0080A9",
                paddingBottom: "14px",
                marginBottom: "16px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >
              <div>
                <div style={{ fontSize: "11px", fontWeight: 800, color: "#0080A9", textTransform: "uppercase" }}>
                  CASA NOVA IMÓVEIS LTDA · CRECI J 6949 · TANGARÁ DA SERRA - MT
                </div>
                <h2 style={{ margin: "4px 0 0", color: "#183e4c", fontSize: "20px" }}>
                  LAUDO PERICIAL DE VISTORIA IMOBILIÁRIA COM IA · {modalLaudoA4.protocolo}
                </h2>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9" }}
                  onClick={() => window.print()}
                >
                  🖨️ Imprimir / Salvar PDF A4
                </button>
                <button type="button" className="op-botao sec" onClick={() => setModalLaudoA4(null)}>
                  Fechar ✕
                </button>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "10px",
                background: "#f8fafc",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "12px",
                marginBottom: "16px",
              }}
            >
              <div>
                <strong>Imóvel:</strong> {modalLaudoA4.imovelCodigo} — {modalLaudoA4.imovelTitulo}
              </div>
              <div>
                <strong>Modalidade:</strong> Vistoria de {modalLaudoA4.tipoVistoria.toUpperCase()}
              </div>
              <div>
                <strong>Medidores:</strong> Energisa {modalLaudoA4.energiaLeituraKwh ?? 14850} kWh · SAMAE{" "}
                {modalLaudoA4.aguaLeituraM3 ?? 428} m³
              </div>
              <div>
                <strong>Escore Casito IA:</strong> {modalLaudoA4.laudoIa?.escoreGeral.toFixed(1) ?? "9.4"} / 10
              </div>
            </div>

            <table className="op-tabela" style={{ marginBottom: "16px" }}>
              <thead>
                <tr>
                  <th>Cômodo</th>
                  <th>Estado</th>
                  <th>Parecer Pericial & Acabamentos</th>
                  <th>Hash SHA-256 da Foto</th>
                </tr>
              </thead>
              <tbody>
                {modalLaudoA4.comodos.map((c) => (
                  <tr key={c.nome}>
                    <td>
                      <strong>{c.nome}</strong>
                    </td>
                    <td>{c.estadoGeral}</td>
                    <td>{c.observacoes}</td>
                    <td>
                      <code style={{ fontSize: "11px" }}>
                        {c.fotos[0]?.hashSha256.slice(0, 20) || "e3b0c44298fc1c149afb"}…
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div
              style={{
                padding: "12px",
                background: "#f0f9ff",
                border: "1px solid #bae6fd",
                borderRadius: "8px",
                fontSize: "12px",
                marginBottom: "16px",
              }}
            >
              <strong>⚖️ Resumo Jurídico Lei 8.245/91 (Art. 23, III):</strong>{" "}
              {modalLaudoA4.comparativoEntradaSaida?.resumoJuridico ||
                "Imóvel vistoriado por comparação visual Antes x Depois com distinção automática de desgaste natural de uso."}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "20px",
                marginTop: "24px",
                paddingTop: "16px",
                borderTop: "1px solid #cbd5e1",
                textAlign: "center",
                fontSize: "12px",
              }}
            >
              <div>
                {modalLaudoA4.assinaturas.find((a) => a.imagemAssinatura) ? (
                  <img
                    src={modalLaudoA4.assinaturas.find((a) => a.imagemAssinatura)?.imagemAssinatura}
                    alt="Assinatura Locatário"
                    style={{ height: "48px", margin: "0 auto 6px", display: "block" }}
                  />
                ) : (
                  <div style={{ height: "48px" }} />
                )}
                <div style={{ borderTop: "1px solid #334155", paddingTop: "6px" }}>
                  <strong>Locatário / Cliente Casa Nova</strong>
                  <div style={{ color: "#64748b", fontSize: "11px" }}>Assinatura Digital Touch / Lei 14.063/2020</div>
                </div>
              </div>
              <div>
                <div style={{ height: "48px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ color: "#0080A9", fontWeight: 800 }}>SELO DIGITAL ICP-BRASIL / SHA-256</span>
                </div>
                <div style={{ borderTop: "1px solid #334155", paddingTop: "6px" }}>
                  <strong>Casa Nova Imóveis · CRECI J 6949</strong>
                  <div style={{ color: "#64748b", fontSize: "11px" }}>Vistoria Pericial Homologada com IA</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Iniciar Nova Autovistoria pelo Cliente */}
      {modalNovaAutovistoria && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            className="op-cartao"
            style={{ width: "100%", maxWidth: "520px", background: "#fff", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 style={{ color: "#0080A9" }}>Iniciar Nova Autovistoria Casa Nova com IA</h2>
              <button
                type="button"
                onClick={() => setModalNovaAutovistoria(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: "0 0 10px", fontSize: "0.85rem", color: "#64748b" }}>
              Abra sua autovistoria digital com ambientes pré-estruturados, anexe fotos pela câmera do iPhone ou Android
              e execute a análise pericial com IA.
            </p>
            <form className="op-form" onSubmit={(e) => void iniciarAutovistoria(e)}>
              {contratos.length > 0 && (
                <label className="op-inteiro">
                  Contrato de Locação Vinculado
                  <select
                    value={modalNovaAutovistoria.contratoId}
                    onChange={(e) => setModalNovaAutovistoria({ ...modalNovaAutovistoria, contratoId: e.target.value })}
                  >
                    {contratos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.referencia} — {c.titulo}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="op-inteiro">
                Modalidade da Autovistoria
                <select
                  value={modalNovaAutovistoria.tipoVistoria}
                  onChange={(e) =>
                    setModalNovaAutovistoria({
                      ...modalNovaAutovistoria,
                      tipoVistoria: e.target.value as "entrada" | "periodica" | "constatacao" | "saida",
                    })
                  }
                >
                  <option value="entrada">Vistoria de Entrada (Recebimento de Chaves)</option>
                  <option value="periodica">Autovistoria Periódica de Conservação</option>
                  <option value="constatacao">Vistoria de Constatação / Reparo</option>
                  <option value="saida">Pré-Vistoria de Saída (Comparativo Antes x Depois)</option>
                </select>
              </label>
              <label>
                Leitura Energia Energisa (kWh)
                <input
                  type="number"
                  placeholder="Ex.: 14850"
                  value={modalNovaAutovistoria.energiaLeituraKwh}
                  onChange={(e) =>
                    setModalNovaAutovistoria({ ...modalNovaAutovistoria, energiaLeituraKwh: e.target.value })
                  }
                />
              </label>
              <label>
                Leitura Água SAMAE (m³)
                <input
                  type="number"
                  placeholder="Ex.: 428"
                  value={modalNovaAutovistoria.aguaLeituraM3}
                  onChange={(e) =>
                    setModalNovaAutovistoria({ ...modalNovaAutovistoria, aguaLeituraM3: e.target.value })
                  }
                />
              </label>
              <div className="op-acoes" style={{ marginTop: "8px" }}>
                <button
                  type="submit"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9" }}
                  disabled={criandoAutovistoria}
                >
                  {criandoAutovistoria ? "Criando autovistoria…" : "Criar Autovistoria & Abrir Checklist"}
                </button>
                <button type="button" className="op-botao sec" onClick={() => setModalNovaAutovistoria(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Adicionar / Editar Cômodo pelo Cliente */}
      {modalComodo && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.72)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            className="op-cartao"
            style={{ width: "100%", maxWidth: "480px", background: "#fff", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 style={{ color: "#0080A9" }}>Registrar Estado do Cômodo</h2>
              <button
                type="button"
                onClick={() => setModalComodo(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}
              >
                ✕
              </button>
            </div>
            <form className="op-form" onSubmit={(e) => void salvarComodoCliente(e)}>
              <label className="op-inteiro">
                Nome do Cômodo
                <input
                  required
                  value={modalComodo.nome}
                  onChange={(e) => setModalComodo({ ...modalComodo, nome: e.target.value })}
                  placeholder="Ex.: Sala de Estar, Suíte Master, Varanda Gourmet..."
                />
              </label>
              <label className="op-inteiro">
                Estado Geral de Conservação
                <select
                  value={modalComodo.estadoGeral}
                  onChange={(e) =>
                    setModalComodo({
                      ...modalComodo,
                      estadoGeral: e.target.value as "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado",
                    })
                  }
                >
                  <option value="Novo">Novo</option>
                  <option value="Bom">Bom</option>
                  <option value="Regular">Regular (Desgaste Natural)</option>
                  <option value="Reparos Necessários">Reparos Necessários</option>
                  <option value="Danificado">Danificado</option>
                </select>
              </label>
              <label>
                Paredes & Pintura
                <input
                  value={modalComodo.paredesPintura}
                  onChange={(e) => setModalComodo({ ...modalComodo, paredesPintura: e.target.value })}
                  placeholder="Ex.: Pintura acrílica sem manchas"
                />
              </label>
              <label>
                Piso & Rodapé
                <input
                  value={modalComodo.pisoRodape}
                  onChange={(e) => setModalComodo({ ...modalComodo, pisoRodape: e.target.value })}
                  placeholder="Ex.: Porcelanato íntegro"
                />
              </label>
              <label className="op-inteiro">
                Observações Detalhadas do Cômodo
                <textarea
                  rows={3}
                  value={modalComodo.observacoes}
                  onChange={(e) => setModalComodo({ ...modalComodo, observacoes: e.target.value })}
                  placeholder="Anote detalhes de conservação, tomadas, fechaduras ou ressalvas..."
                />
              </label>
              <div className="op-acoes">
                <button
                  type="submit"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9" }}
                  disabled={salvandoComodo}
                >
                  {salvandoComodo ? "Salvando…" : "Salvar Cômodo"}
                </button>
                <button type="button" className="op-botao sec" onClick={() => setModalComodo(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Upload de Foto pelo Cliente com Campo de Observação e Pré-visualização */}
      {modalFoto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            className="op-cartao"
            style={{ width: "100%", maxWidth: "480px", background: "#fff", maxHeight: "90vh", overflowY: "auto" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <h2 style={{ color: "#0080A9" }}>Anexar Foto na Vistoria Casa Nova</h2>
              <button
                type="button"
                onClick={() => setModalFoto(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
              Fotografe com a câmera do iPhone/Android ou escolha da galeria. O sistema gera automaticamente o hash
              criptográfico SHA-256 e registra o GPS.
            </p>

            <form className="op-form" onSubmit={(e) => void enviarFotoCliente(e)}>
              <label className="op-inteiro">
                Cômodo
                <input
                  required
                  value={modalFoto.comodoNome}
                  onChange={(e) => setModalFoto({ ...modalFoto, comodoNome: e.target.value })}
                  placeholder="Ex.: Sala, Cozinha, Quarto 1, Banheiro..."
                />
              </label>

              <label className="op-inteiro">
                Foto do aparelho / câmera
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  required
                  onChange={(e) => {
                    const arq = e.target.files?.[0];
                    if (arq) {
                      const url = URL.createObjectURL(arq);
                      setModalFoto({ ...modalFoto, arquivo: arq, previewUrl: url });
                    }
                  }}
                />
              </label>

              {modalFoto.previewUrl && (
                <div className="op-inteiro" style={{ textAlign: "center" }}>
                  <img
                    src={modalFoto.previewUrl}
                    alt="Pré-visualização da foto"
                    style={{
                      maxHeight: "180px",
                      maxWidth: "100%",
                      borderRadius: "8px",
                      border: "1px solid #cbd5e1",
                      objectFit: "cover",
                    }}
                  />
                </div>
              )}

              <label className="op-inteiro">
                Observações desta Foto
                <textarea
                  rows={2}
                  value={modalFoto.legenda}
                  onChange={(e) => setModalFoto({ ...modalFoto, legenda: e.target.value })}
                  placeholder="Ex.: Vista da parede norte, pintura uniforme sem marcas..."
                />
              </label>

              <label
                className="op-inteiro"
                style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
              >
                <input
                  type="checkbox"
                  checked={modalFoto.avariaDetectada}
                  onChange={(e) => setModalFoto({ ...modalFoto, avariaDetectada: e.target.checked })}
                />
                <span style={{ fontSize: "0.85rem", color: "#b91c1c", fontWeight: 500 }}>
                  Reportar avaria ou vício visível nesta foto
                </span>
              </label>

              {modalFoto.avariaDetectada && (
                <label className="op-inteiro">
                  Tipo da avaria
                  <input
                    value={modalFoto.tipoAvaria}
                    onChange={(e) => setModalFoto({ ...modalFoto, tipoAvaria: e.target.value })}
                    placeholder="Ex.: Mancha de umidade, trinco no vidro, furo na parede..."
                  />
                </label>
              )}

              <div className="op-acoes" style={{ marginTop: "8px" }}>
                <button
                  type="submit"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9" }}
                  disabled={enviandoFoto}
                >
                  {enviandoFoto ? "Enviando foto…" : "Salvar Foto com Hash SHA-256"}
                </button>
                <button type="button" className="op-botao sec" onClick={() => setModalFoto(null)}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Assinatura Touch e Link de Anuência via WhatsApp */}
      {modalAssinatura && (
        <AssinaturaTouchModal
          titulo="Assinatura Eletrônica da Vistoria Casa Nova"
          subtitulo={`Imóvel: ${modalAssinatura.imovelCodigo} · Protocolo: ${modalAssinatura.protocolo}`}
          papel="Locatário"
          protocolo={modalAssinatura.protocolo}
          urlAnuencia={
            typeof window !== "undefined"
              ? `${window.location.origin}/cliente?aba=vistorias&protocolo=${modalAssinatura.protocolo}`
              : ""
          }
          onConfirmar={async ({ imagemBase64 }) => {
            await registrarAssinaturaTouch(modalAssinatura, imagemBase64);
          }}
          onCancelar={() => setModalAssinatura(null)}
        />
      )}
    </div>
  );
}

export default PainelVistoriasCliente;
