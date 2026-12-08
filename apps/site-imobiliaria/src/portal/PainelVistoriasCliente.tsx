import { useCallback, useEffect, useState } from "react";
import {
  DetalheAssinaturaLaudo,
  type RegistroAssinaturaLaudo,
  rotuloAssinaturaLaudo,
} from "../components/AssinaturaLaudoVistoria";
import { VideosVistoria, type VideoVistoriaResumo } from "../components/VideosVistoria";
import { emAppNativo } from "../lib/app-nativo";
import { AssinaturaTouchModal } from "../plataforma/operacao/AssinaturaTouchModal";
import "../plataforma/operacao/operacao.css";
import { lerTokenCliente } from "./api";

/**
 * Central de Autovistoria Digital — Casa Nova Imóveis (dados e assinaturas gravados na plataforma)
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
  videos?: VideoVistoriaResumo[];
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
    nome: "Casa Nova Cliente · Autovistoria (PWA iPhone)",
    subtitulo: "Portal do Cliente direto na aba de Vistorias, Comparador Antes x Depois e Assinatura na tela",
    urlRelativa: "/cliente?aba=vistorias",
    atalhoCurto: "/pwa/cliente",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#0080A9",
  },
  {
    nome: "Autovistoria Direta Casa Nova (Atalho Rápido iPhone)",
    subtitulo: "Abertura imediata do checklist fotográfico, comparação Antes x Depois e laudo PDF A4",
    urlRelativa: "/cliente/vistorias",
    atalhoCurto: "/pwa/vistoria",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#006f8e",
  },
  {
    nome: "Portal do Cliente Casa Nova (Boletos Pix, Contratos & Corban)",
    subtitulo: "Acesso geral a 2ª via de boletos, Pix Copia e Cola, contratos e esteira de financiamento",
    urlRelativa: "/cliente",
    atalhoCurto: "/portal",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#183e4c",
  },
  {
    nome: "Central de Vistorias (Vistoriador & Backoffice)",
    subtitulo: "Laudos de vistoria de Entrada x Saída, comparativo Antes e Depois com slider e PDF A4",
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
    subtitulo: "Ordens de serviço, checklist técnico, fotos e assinatura digital",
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

/** Sem foto real registrada, o comparador mostra isto (nunca uma foto de banco de imagens). */
const SEM_FOTO =
  "data:image/svg+xml;charset=utf-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="420"><rect width="100%" height="100%" fill="#f1f5f9"/><text x="50%" y="50%" text-anchor="middle" font-family="sans-serif" font-size="28" fill="#64748b">Sem foto registrada</text></svg>',
  );

export function PainelVistoriasCliente() {
  // Só o que vem da plataforma: sem vistoria ou contrato de exemplo, sem cópia no navegador.
  const [vistorias, setVistorias] = useState<Vistoria[]>([]);
  /** Sem acesso do cliente, nada de botões que gravam na plataforma. */
  const [semLogin, setSemLogin] = useState(true);
  const appNativo = emAppNativo();
  const [contratos, setContratos] = useState<ContratoResumo[]>([]);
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

  // Resumo automático (regras) e Comparativo
  const [processandoIa, setProcessandoIa] = useState<string | null>(null);
  const [comparativoAberto, setComparativoAberto] = useState<Record<string, ComparativoResultado>>({});
  const [filtroComparativo, setFiltroComparativo] = useState<
    "TODOS" | "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA"
  >("TODOS");

  // Assinatura touch
  const [modalAssinatura, setModalAssinatura] = useState<Vistoria | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamarPortal<{ vistorias: Vistoria[]; contratos?: ContratoResumo[] }>("/api/cliente/vistorias");
    if (r.ok) {
      setErro(null);
      setSemLogin(false);
      setVistorias(r.dados.vistorias);
      setContratos(r.dados.contratos ?? []);
      return;
    }
    if (r.status === 401) setSemLogin(true);
    setErro(
      r.status === 401
        ? "Entre na Área do Cliente com o seu acesso para ver e fazer as suas vistorias."
        : `Não foi possível carregar as vistorias: ${r.erro}`,
    );
  }, []);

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
        setErro(`Autovistoria não iniciada: ${r.erro}`);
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
        setAviso(`Cômodo "${modalComodo.nome}" gravado na vistoria.`);
        setModalComodo(null);
      } else {
        setErro(`Cômodo não gravado: ${r.erro}`);
      }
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
              () => resolve(undefined),
              { timeout: 15000, enableHighAccuracy: true },
            )
          : resolve(undefined),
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
        setAviso(
          `Foto enviada para a plataforma no cômodo "${modalFoto.comodoNome}" (SHA-256 do arquivo registrado${gps ? ", com GPS" : ", sem GPS"}).`,
        );
        setModalFoto(null);
      } else {
        setErro(`Foto não enviada: ${r.erro}`);
      }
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
        setAviso(
          "Resumo automático gerado a partir do estado e das anotações de cada cômodo. As fotos não são analisadas por máquina.",
        );
        await carregar();
      } else {
        setErro(`Resumo não gerado: ${r.erro}`);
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
      setAviso("Comparativo de Entrada x Saída (Antes x Depois) atualizado.");
    } else {
      const alvo = vistorias.find((v) => v.id === vistoriaId);
      if (alvo?.comparativoEntradaSaida) {
        setComparativoAberto((prev) => ({ ...prev, [vistoriaId]: alvo.comparativoEntradaSaida! }));
      }
      setAbaInternaVistoria("comparativo");
      setAviso("Comparativo Antes x Depois (Entrada x Saída) carregado, com sugestão de classificação por regras.");
    }
  };

  const registrarAssinaturaTouch = async (vistoria: Vistoria, imagemBase64: string) => {
    const r = await chamarPortal(`/api/cliente/vistorias/${vistoria.id}/assinar`, {
      imagemAssinatura: imagemBase64,
      meio: "presencial_no_aparelho",
    });
    setModalAssinatura(null);
    if (!r.ok) {
      setErro(`Assinatura não registrada: ${r.erro}`);
      return;
    }
    await carregar();
    setAviso(
      "Assinatura registrada na plataforma: assinatura eletrônica simples, com seu nome, data, hora e o SHA-256 do conteúdo da vistoria.",
    );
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
              <span>🏠 Casa Nova Imóveis · CRECI J 6949 · Vistoria Digital</span>
            </div>
            <h1 style={{ color: "#ffffff", margin: "0 0 8px 0", fontSize: "clamp(22px, 3vw, 30px)" }}>
              Autovistoria Digital & Comparativo Antes x Depois
            </h1>
            <p style={{ color: "#e0f2fe", margin: 0, fontSize: "0.92rem", lineHeight: 1.55 }}>
              Fotografe cada cômodo pelo celular, compare as imagens de Entrada (Antes) x Saída (Depois) com sugestão de
              classificação por regras (a confirmar pelo vistoriador), assine na tela e baixe o laudo em A4.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            {!semLogin && (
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
                    imovelCodigo: "",
                    imovelTitulo: "",
                    energiaUc: "",
                    energiaLeituraKwh: "",
                    aguaHidrometro: "",
                    aguaLeituraM3: "",
                  })
                }
              >
                + Iniciar Nova Autovistoria
              </button>
            )}
            {!appNativo && (
              <>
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
                  href="/downloads/CasaNovaCliente.apk"
                  download="CasaNovaCliente.apk"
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
              </>
            )}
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
              ["comodos", "2. Checklist & Fotos por Cômodo"],
              ["comparativo", "3. Comparador Antes x Depois"],
              ["ia", "4. Resumo automático (regras)"],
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
              Safari iOS e Android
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
                <li>O aplicativo Casa Nova será instalado em tela cheia com câmera, GPS e assinatura na tela.</li>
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
                Baixe diretamente o instalador assinado <code>CasaNovaCliente.apk</code> com suporte a câmera HD,
                assinatura S-Pen/Touch e modo offline:
              </p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href="/downloads/CasaNovaCliente.apk"
                  download="CasaNovaCliente.apk"
                  className="op-botao"
                  style={{ background: "#0080A9", borderColor: "#0080A9", textDecoration: "none", fontSize: "0.82rem" }}
                >
                  ⬇️ Baixar app do Cliente (Android)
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
        const fotoAntesSlider = comodoSlider?.fotoAntesUrl || SEM_FOTO;
        const fotoDepoisSlider = comodoSlider?.fotoDepoisUrl || comodoSlider?.fotos[0]?.url || SEM_FOTO;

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
            <VideosVistoria
              key={v.id}
              vistoriaId={v.id}
              comodos={v.comodos.map((c) => c.nome)}
              cliente
              token={lerTokenCliente}
              aoSalvar={carregar}
            />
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
                  {v.energiaLeituraKwh ?? "não informada"} kWh · <strong>SAMAE:</strong>{" "}
                  {v.aguaLeituraM3 ?? "não informada"} m³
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
                  📷 Tirar / Anexar Foto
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
                  {processandoIa === v.id ? "Gerando resumo…" : "Gerar resumo automático"}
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
                  📄 Abrir Laudo de Vistoria Casa Nova (PDF A4)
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
                  Escore do resumo automático
                </span>
                <div style={{ fontSize: "22px", fontWeight: 800, color: "#166534", marginTop: "2px" }}>
                  {v.laudoIa ? `${v.laudoIa.escoreGeral.toFixed(1)} / 10` : "não gerado"}
                </div>
                <small style={{ color: "#15803d", fontSize: "11px" }}>
                  Calculado por regras a partir do estado e das anotações de cada cômodo; as fotos não são analisadas.
                </small>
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
                  Comparativo Entrada x Saída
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
                SEÇÃO 1: COMPARADOR ANTES X DEPOIS (FOTOS + TABELA POR CÔMODO)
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
                      Comparador: Foto de Entrada (Antes) vs. Foto Atual / Saída (Depois)
                    </strong>
                    <span style={{ fontSize: "0.83rem", color: "#475569" }}>
                      Arraste o controle deslizante ou alterne para visão lado a lado para inspecionar cada ambiente.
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
                        Foto da vistoria de entrada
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
                        {comodoSlider?.fotos[0]?.hashSha256 ? (
                          <>
                            SHA-256 da foto: <code>{comodoSlider.fotos[0].hashSha256.slice(0, 16)}…</code>
                          </>
                        ) : (
                          "Sem foto registrada nesta vistoria"
                        )}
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
                        Sugestão de classificação por cômodo (regras: estado na entrada x na saída; a confirmar pelo
                        vistoriador):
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
                            <th>Classificação (regras)</th>
                            <th>Referência (Lei 8.245/91, art. 23, III)</th>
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
                SEÇÃO 2: RESUMO AUTOMÁTICO (REGRAS)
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
                    Resumo automático por regras (estado e anotações de cada cômodo; as fotos não são analisadas)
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
                      📸 Fotos anexadas (observação, GPS quando informado e SHA-256 do arquivo, registrado na
                      plataforma):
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
                    setContestar(null);
                    setAviso("Ressalva / contestação protocolada na Casa Nova Imóveis.");
                  } else {
                    setErro(`Contestação não enviada: ${r.erro}`);
                  }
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
                      🖨️ Visualizar / Baixar Laudo A4 (PDF)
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

      {/* Modal de Laudo de Vistoria Casa Nova A4 (Para Impressão e Download PDF Direto no iPhone / Android) */}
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
                  LAUDO DE VISTORIA IMOBILIÁRIA · {modalLaudoA4.protocolo}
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
                <strong>Medidores:</strong> Energisa {modalLaudoA4.energiaLeituraKwh ?? "não informada"} kWh · SAMAE{" "}
                {modalLaudoA4.aguaLeituraM3 ?? "não informada"} m³
              </div>
              <div>
                <strong>Escore do resumo automático:</strong>{" "}
                {modalLaudoA4.laudoIa ? `${modalLaudoA4.laudoIa.escoreGeral.toFixed(1)} / 10` : "não gerado"}
              </div>
            </div>

            {!!modalLaudoA4.videos?.length && (
              <section>
                <h3>Vídeos anexados à vistoria</h3>
                <p>Os arquivos podem ser reproduzidos na vistoria mediante acesso autorizado.</p>
                {modalLaudoA4.videos.map((video) => (
                  <div key={video.id} style={{ overflowWrap: "anywhere" }}>
                    <strong>{video.titulo}</strong>
                    <p>
                      {video.modo === "completa" ? "Vistoria completa" : video.comodoNome} · {video.item}
                    </p>
                    <p>{video.observacoes}</p>
                    <p>
                      {video.dataHora} · {video.enviadoPor}
                    </p>
                    <small>SHA-256: {video.hashSha256}</small>
                  </div>
                ))}
              </section>
            )}
            <table className="op-tabela" style={{ marginBottom: "16px" }}>
              <thead>
                <tr>
                  <th>Cômodo</th>
                  <th>Estado</th>
                  <th>Observações & Acabamentos</th>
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
                        {c.fotos[0]?.hashSha256 ? `${c.fotos[0].hashSha256.slice(0, 20)}…` : "sem foto"}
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
              <strong>Resumo da comparação (referência: Lei 8.245/91, art. 23, III):</strong>{" "}
              {modalLaudoA4.comparativoEntradaSaida?.resumoJuridico ||
                "Comparação Antes x Depois ainda não gerada para esta vistoria."}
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
                  <span style={{ color: "#0080A9", fontWeight: 800 }}>ASSINATURA ELETRÔNICA SIMPLES · SHA-256</span>
                </div>
                <div style={{ borderTop: "1px solid #334155", paddingTop: "6px" }}>
                  <strong>Casa Nova Imóveis · CRECI J 6949</strong>
                  <div style={{ color: "#64748b", fontSize: "11px" }}>
                    Integridade pelo SHA-256 do conteúdo; sem certificado ICP-Brasil
                  </div>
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
              <h2 style={{ color: "#0080A9" }}>Iniciar Nova Autovistoria Casa Nova</h2>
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
              e gere o resumo automático.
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
