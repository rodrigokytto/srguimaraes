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
 * Vistorias na Área do Cliente (App do Cliente APK Android + PWA iPhone/iOS):
 * 1. O locatário visualiza o laudo pericial completo dos seus contratos e pode iniciar nova Autovistoria.
 * 2. O próprio cliente pode adicionar/editar cômodos e anexar fotos com pré-visualização, GPS, hash SHA-256 e observação.
 * 3. Vistoria automática com IA de visão computacional (escore de conservação e detecção de avarias).
 * 4. Comparativo automático de imagens Entrada x Saída / Antes x Depois (distinguindo desgaste natural do Art. 23 da Lei 8.245/91).
 * 5. Assinatura eletrônica na tela touch do iPhone/Android/Tablet ou via link de anuência WhatsApp.
 * 6. Download do laudo assinado em PDF A4 e instalação direta via PWA iPhone/iOS ou APK Android.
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
  fotosEntrada: { id: string; legenda: string; hashSha256: string }[];
  fotosSaida: { id: string; legenda: string; hashSha256: string }[];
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
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string; parecerImobiliaria?: string }[];
  laudoIa?: LaudoIa | null;
  comparativoEntradaSaida?: ComparativoResultado | null;
  assinaturaIcp?: AssinaturaIcp | null;
}

const STATUS: Record<string, string> = {
  em_andamento: "Em andamento",
  concluida: "Pronta para conferência",
  contestada: "Contestação em análise",
  assinada: "Assinada e Selada",
};

export const CATALOGO_PWAS_IPHONE = [
  {
    nome: "App do Cliente & Autovistoria IA (PWA iPhone)",
    subtitulo: "Portal do Cliente direto na aba de Vistorias com IA, Fotos Antes x Depois e Assinatura Touch",
    urlRelativa: "/cliente?aba=vistorias",
    atalhoCurto: "/pwa/cliente",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#065f46",
  },
  {
    nome: "Autovistoria Direta do Cliente (Atalho Rápido iPhone)",
    subtitulo: "Link direto para abertura imediata da câmera e laudo de vistoria do locatário",
    urlRelativa: "/cliente/vistorias",
    atalhoCurto: "/pwa/vistoria",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#047857",
  },
  {
    nome: "Portal Completo do Cliente (Boletos Pix, Contratos & Corban)",
    subtitulo: "Acesso geral a 2ª via de boletos, Pix Copia e Cola, contratos ICP-Brasil e esteira Corban",
    urlRelativa: "/cliente",
    atalhoCurto: "/portal",
    manifesto: "/manifest-cliente.webmanifest",
    cor: "#0f766e",
  },
  {
    nome: "Central de Vistorias Periciais IA (Vistoriador & Backoffice)",
    subtitulo: "Laudos periciais Entrada x Saída, comparativo Antes e Depois com slider e PDF A4",
    urlRelativa: "/plataforma/vistorias",
    atalhoCurto: "/vistorias",
    manifesto: "/manifest-vistoria.webmanifest",
    cor: "#0080A9",
  },
  {
    nome: "App do Corretor & Gestor de Campo (iPhone & iPad)",
    subtitulo: "Agenda com check-in GPS, captação móvel, vistorias em campo e simulador Caixa SAC/PRICE",
    urlRelativa: "/campo/tablet",
    atalhoCurto: "/pwa/corretor",
    manifesto: "/manifest-corretor.webmanifest",
    cor: "#059669",
  },
  {
    nome: "Resolve Casa Nova · App do Técnico de Campo (iPhone & Tablet)",
    subtitulo: "Ordens de serviço, diagnóstico ABNT com Casito IA, fotos periciais e assinatura digital",
    urlRelativa: "/resolve/tecnico",
    atalhoCurto: "/pwa/tecnico",
    manifesto: "/manifest-tecnico.webmanifest",
    cor: "#0284c7",
  },
  {
    nome: "Resolve Casa Nova · Portal do Parceiro & Loja de Serviços",
    subtitulo: "Credenciamento e login de prestadores parceiros, mural de O.S. e solicitação de reparos",
    urlRelativa: "/resolve/parceiro",
    atalhoCurto: "/loja-resolve",
    manifesto: "/manifest-tecnico.webmanifest",
    cor: "#1e40af",
  },
] as const;

async function chamarPortal<T>(
  url: string,
  corpo?: unknown,
): Promise<{ ok: true; dados: T } | { ok: false; erro: string }> {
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
    if (!r.ok || j.ok === false) return { ok: false, erro: j.erro ?? `Falha (${r.status}).` };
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

export function PainelVistoriasCliente() {
  const [vistorias, setVistorias] = useState<Vistoria[] | null>(null);
  const [contratos, setContratos] = useState<ContratoResumo[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [contestar, setContestar] = useState<{ vistoriaId: string; comodoNome: string; relato: string } | null>(null);

  // Guia PWA iPhone / Download APK Android
  const [mostrarGuiaApps, setMostrarGuiaApps] = useState(false);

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

  const carregar = useCallback(async () => {
    const r = await chamarPortal<{ vistorias: Vistoria[]; contratos?: ContratoResumo[] }>("/api/cliente/vistorias");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setVistorias(r.dados.vistorias);
    if (r.dados.contratos) setContratos(r.dados.contratos);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const acao = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) return setErro(r.erro ?? "Falha na operação.");
    setErro(null);
    setAviso(msg);
    setContestar(null);
    setModalFoto(null);
    setModalComodo(null);
    setModalAssinatura(null);
    await carregar();
  };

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
      if (!r.ok) {
        setErro(r.erro);
      } else {
        setAviso(r.dados.mensagem ?? "Autovistoria iniciada com sucesso!");
        setModalNovaAutovistoria(null);
        await carregar();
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
      if (!r.ok) {
        setErro(r.erro);
      } else {
        setAviso(`Cômodo ${modalComodo.nome} salvo com sucesso.`);
        setModalComodo(null);
        await carregar();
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
              { timeout: 5000 },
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

      if (!r.ok) {
        setErro(r.erro);
      } else {
        setAviso(`Foto adicionada com sucesso no cômodo ${modalFoto.comodoNome}.`);
        setModalFoto(null);
        await carregar();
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
      if (!r.ok) setErro(r.erro);
      else {
        setAviso("Vistoria automática por IA concluída! Escore pericial calculado.");
        await carregar();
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
    if (!r.ok) setErro(r.erro);
    else {
      setComparativoAberto((prev) => ({ ...prev, [vistoriaId]: r.dados.comparativo }));
      setAviso("Comparativo pericial de Entrada x Saída (Antes x Depois) atualizado com sucesso.");
    }
  };

  const origemUrl = typeof window !== "undefined" ? window.location.origin : "https://casanova.kytto.com.br";

  return (
    <div className="op-pagina">
      <div
        className="op-topo"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h1>Minhas Vistorias & Autovistoria Digital com IA</h1>
          <p>
            Realize sua autovistoria pelo celular (PWA no iPhone/iOS ou APK no Android/Tablet), anexe fotos com
            observações por cômodo, compare Antes x Depois (Entrada x Saída) com IA e assine na tela touch.
          </p>
        </div>
        <div className="op-acoes" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="op-botao"
            style={{ background: "#065f46", borderColor: "#065f46", fontWeight: 700 }}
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
            + Iniciar Nova Autovistoria com IA
          </button>
          <button
            type="button"
            className="op-botao sec"
            style={{ fontWeight: 600 }}
            onClick={() => setMostrarGuiaApps(!mostrarGuiaApps)}
          >
            📲 {mostrarGuiaApps ? "Ocultar Links PWA iPhone & APK" : "Links PWA iPhone & Baixar APK"}
          </button>
          <a
            href="/downloads/CasaNovaCliente_VistoriaIA_v3.5.apk"
            download="CasaNovaCliente_VistoriaIA_v3.5.apk"
            className="op-botao sec"
            style={{ textDecoration: "none", fontWeight: 700, color: "#065f46", borderColor: "#065f46" }}
          >
            🤖 Baixar APK Cliente (.apk)
          </a>
        </div>
      </div>

      {/* Painel de Instalação Rápida: PWAs para iPhone/iOS e APKs para Android/Tablet */}
      {mostrarGuiaApps && (
        <section
          className="op-cartao"
          style={{
            background: "linear-gradient(135deg, #f0fdf4 0%, #ecfeff 100%)",
            border: "1px solid #86efac",
            marginBottom: "16px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}>
            <h2 style={{ color: "#065f46", margin: 0 }}>
              📱 Central de Instalação no iPhone (PWA iOS) e Android / Tablet (APK)
            </h2>
            <span className="op-selo bom">100% Compatível com iOS Safari & Android 14</span>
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
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                padding: "14px",
              }}
            >
              <strong style={{ color: "#0f172a", fontSize: "0.95rem" }}>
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
                <li>O aplicativo será instalado com ícone exclusivo, tela cheia, câmera, GPS e assinatura touch!</li>
              </ol>
            </div>

            <div
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                padding: "14px",
              }}
            >
              <strong style={{ color: "#0f172a", fontSize: "0.95rem" }}>
                🤖 Como instalar o APK no Celular Android ou Tablet Samsung Galaxy
              </strong>
              <p style={{ margin: "8px 0 10px", fontSize: "0.85rem", color: "#334155", lineHeight: 1.55 }}>
                Baixe diretamente o instalador assinado <code>CasaNovaCliente_VistoriaIA_v3.5.apk</code> com suporte a
                câmera pericial, assinatura S-Pen/Touch e modo offline:
              </p>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href="/downloads/CasaNovaCliente_VistoriaIA_v3.5.apk"
                  download="CasaNovaCliente_VistoriaIA_v3.5.apk"
                  className="op-botao"
                  style={{ background: "#065f46", borderColor: "#065f46", textDecoration: "none", fontSize: "0.82rem" }}
                >
                  ⬇️ Baixar APK do Cliente (v3.5)
                </a>
                <a href="/aplicativos" className="op-botao sec" style={{ textDecoration: "none", fontSize: "0.82rem" }}>
                  Ver Central Completa de APKs (/aplicativos)
                </a>
              </div>
            </div>
          </div>

          <div style={{ marginTop: "14px" }}>
            <strong style={{ fontSize: "0.9rem", color: "#065f46", display: "block", marginBottom: "8px" }}>
              🔗 Catálogo Oficial de Links Diretos dos PWAs para iPhone / iOS:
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

      {vistorias && vistorias.length === 0 && (
        <div className="op-vazio" style={{ padding: "24px", textAlign: "center" }}>
          <p style={{ marginBottom: "12px" }}>
            Nenhuma vistoria registrada nos seus contratos de locação até o momento.
          </p>
          <button
            type="button"
            className="op-botao"
            style={{ background: "#065f46", borderColor: "#065f46", fontWeight: 700 }}
            onClick={() =>
              setModalNovaAutovistoria({
                contratoId: contratos[0]?.id ?? "",
                tipoVistoria: "entrada",
                imovelCodigo: "",
                imovelTitulo: "",
                energiaUc: "",
                energiaLeituraKwh: "",
                aguaHidrometro: "",
                aguaLeituraM3: "",
              })
            }
          >
            + Iniciar Minha Primeira Autovistoria com IA
          </button>
        </div>
      )}

      {vistorias?.map((v) => {
        const prazoAberto =
          !v.prazoContestacaoLimite || new Date(v.prazoContestacaoLimite) > new Date() || v.status !== "assinada";
        const jaAssinei = v.assinaturas.some((a) => a.papel === "locatario");
        const comp = comparativoAberto[v.id] || v.comparativoEntradaSaida;
        const itensCompFiltrados =
          comp?.itens.filter((it) => filtroComparativo === "TODOS" || it.statusComparacao === filtroComparativo) ?? [];

        return (
          <section key={v.id} className="op-cartao">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <h2>
                Vistoria de {v.tipoVistoria.toUpperCase()} · Protocolo {v.protocolo}
              </h2>
              <div>
                <span className="op-selo">{STATUS[v.status] ?? v.status}</span>
                {v.assinaturaIcp && (
                  <span className="op-badge-icp" style={{ marginLeft: "8px" }}>
                    {rotuloAssinaturaLaudo(v.assinaturaIcp)}
                  </span>
                )}
              </div>
            </div>

            <div style={{ color: "#475569", fontSize: "0.9rem" }}>
              <strong>Imóvel:</strong> {v.imovelCodigo} — {v.imovelTitulo} · Realizada em{" "}
              {new Date(v.dataHora).toLocaleString("pt-BR")}
            </div>

            {v.prazoContestacaoLimite && new Date(v.prazoContestacaoLimite) > new Date() && (
              <div className="op-aviso info">
                ⏰ Prazo para envio de fotos, apontamentos e contestações aberto até{" "}
                <strong>{new Date(v.prazoContestacaoLimite).toLocaleString("pt-BR")}</strong>.
              </div>
            )}

            {/* Ações principais do Cliente */}
            <div className="op-acoes" style={{ marginTop: "6px", flexWrap: "wrap" }}>
              {v.status !== "assinada" && (
                <>
                  <button
                    type="button"
                    className="op-botao"
                    onClick={() =>
                      setModalFoto({
                        vistoriaId: v.id,
                        comodoNome: v.comodos[0]?.nome || "Sala",
                        legenda: "",
                        avariaDetectada: false,
                        tipoAvaria: "",
                      })
                    }
                  >
                    📷 Anexar Minha Foto com Observação
                  </button>
                  <button
                    type="button"
                    className="op-botao sec"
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
                </>
              )}

              <button
                type="button"
                className="op-botao sec"
                disabled={processandoIa === v.id}
                onClick={() => void dispararVistoriaIa(v.id)}
              >
                {processandoIa === v.id ? "Analisando com IA…" : "🤖 Vistoria Automática com IA"}
              </button>

              <button type="button" className="op-botao sec" onClick={() => void carregarComparativo(v.id)}>
                🔍 Comparar Entrada x Saída (Antes x Depois IA)
              </button>

              {v.status === "em_andamento" && (
                <button
                  type="button"
                  className="op-botao sec"
                  style={{ borderColor: "#065f46", color: "#065f46", fontWeight: 700 }}
                  onClick={() =>
                    void acao(
                      chamarPortal(`/api/cliente/vistorias/${v.id}/concluir`, {}),
                      "Autovistoria concluída e liberada para assinatura digital!",
                    )
                  }
                >
                  ✅ Liberar para Assinatura
                </button>
              )}

              <a
                href={`/api/cliente/vistorias/${v.id}/laudo-pades-icp`}
                target="_blank"
                rel="noopener noreferrer"
                className="op-botao"
                style={{ background: "#065f46", borderColor: "#065f46", textDecoration: "none" }}
              >
                📄 Baixar Laudo Pericial (PDF)
              </a>
            </div>

            {/* Box do Laudo Automático por IA */}
            {v.laudoIa && (
              <div className="op-box-ia">
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap" }}
                >
                  <strong style={{ color: "#166534", fontSize: "1rem" }}>
                    🎯 Parecer Técnico da Vistoria Automática (IA)
                  </strong>
                  <span
                    style={{
                      background: v.laudoIa.escoreGeral >= 8.0 ? "#dcfce7" : "#fee2e2",
                      color: v.laudoIa.escoreGeral >= 8.0 ? "#166534" : "#991b1b",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                    }}
                  >
                    Escore de Conservação: {v.laudoIa.escoreGeral.toFixed(1)} / 10
                  </span>
                </div>
                <p style={{ margin: "6px 0 8px", fontSize: "0.88rem", color: "#334155" }}>{v.laudoIa.parecerGeral}</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {v.laudoIa.ambientes.map((amb) => (
                    <div
                      key={amb.comodo}
                      style={{
                        padding: "4px 8px",
                        background: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        fontSize: "0.8rem",
                      }}
                    >
                      <strong>{amb.comodo}:</strong> Nota {amb.nota.toFixed(1)} ({amb.estadoGeral})
                      {amb.avarias.length > 0 && (
                        <span style={{ color: "#dc2626", marginLeft: "4px" }}>· {amb.avarias.length} ressalva(s)</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Box Comparativo Entrada x Saída com Distinção de Desgaste Natural (Lei 8.245/91) */}
            {comp && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "12px",
                  marginTop: "8px",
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
                  <strong style={{ color: "#0f766e", fontSize: "0.95rem" }}>
                    ⚖️ Comparativo Pericial de Imagens: Entrada (Antes) vs. Saída (Depois)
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
                          padding: "3px 8px",
                          fontSize: "0.75rem",
                          background: filtroComparativo === chave ? "#0f766e" : "#ffffff",
                          color: filtroComparativo === chave ? "#ffffff" : "#0f172a",
                        }}
                        onClick={() => setFiltroComparativo(chave)}
                      >
                        {rotulo}
                      </button>
                    ))}
                  </div>
                </div>
                <p style={{ margin: "4px 0 10px", fontSize: "0.85rem", color: "#475569" }}>{comp.resumoJuridico}</p>
                <div className="op-tabela-rolagem">
                  <table className="op-tabela">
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
                            <div style={{ fontSize: "0.74rem", color: "#64748b" }}>
                              Fotos Antes: {it.fotosEntrada.length} · Fotos Depois: {it.fotosSaida.length}
                            </div>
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
                            <span style={{ fontSize: "0.82rem", fontWeight: 500 }}>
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

            {/* Tabela de Cômodos com Fotos e Contestações */}
            <div className="op-tabela-rolagem" style={{ marginTop: "10px" }}>
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Cômodo</th>
                    <th>Estado</th>
                    <th>Observações Técnicas</th>
                    <th className="op-num">Fotos Anexadas</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {v.comodos.map((c) => (
                    <tr key={c.nome}>
                      <td>
                        <strong>{c.nome}</strong>
                      </td>
                      <td>{c.estadoGeral}</td>
                      <td>{c.observacoes || "Sem ressalvas relatadas."}</td>
                      <td className="op-num">
                        <strong>{c.fotos.length}</strong> foto(s)
                      </td>
                      <td>
                        <div className="op-acoes">
                          {prazoAberto && v.status !== "assinada" && (
                            <>
                              <button
                                type="button"
                                className="op-botao sec"
                                style={{ padding: "4px 8px", fontSize: "0.8rem" }}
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
                                + Foto
                              </button>
                              <button
                                type="button"
                                className="op-botao sec"
                                style={{ padding: "4px 8px", fontSize: "0.8rem" }}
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
                                style={{ padding: "4px 8px", fontSize: "0.8rem" }}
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
              <div style={{ marginTop: "12px" }}>
                <strong style={{ fontSize: "0.92rem", color: "#334155" }}>
                  📸 Fotos Registradas na Vistoria (com Observação por Foto, GPS e Hash SHA-256):
                </strong>
                <div className="op-galeria-fotos">
                  {v.comodos.flatMap((c) =>
                    c.fotos.map((f) => (
                      <div key={f.id} className="op-foto-card">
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
                            <span style={{ fontWeight: 600, color: "#0f766e" }}>{c.nome}</span>
                            {f.avariaDetectada && <span className="op-selo ruim">Avaria</span>}
                          </div>
                          <div>{f.legenda || "Sem observação"}</div>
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

            {/* Formulário de Contestação */}
            {contestar?.vistoriaId === v.id && (
              <form
                className="op-form"
                style={{ marginTop: "10px" }}
                onSubmit={(e) => {
                  e.preventDefault();
                  void acao(
                    chamarPortal(`/api/cliente/vistorias/${v.id}/contestar`, {
                      comodoNome: contestar.comodoNome,
                      relato: contestar.relato,
                    }),
                    "Contestação enviada à imobiliária com sucesso.",
                  );
                }}
              >
                <label className="op-inteiro">
                  <strong>O que está diferente em “{contestar.comodoNome}”?</strong>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Descreva detalhadamente a divergência ou vício pré-existente..."
                    value={contestar.relato}
                    onChange={(e) => setContestar({ ...contestar, relato: e.target.value })}
                  />
                </label>
                <div className="op-acoes">
                  <button type="submit" className="op-botao">
                    Enviar Contestação
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setContestar(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {/* Histórico de Contestações */}
            {v.contestacoes.length > 0 && (
              <div style={{ marginTop: "10px", padding: "10px", background: "#f8fafc", borderRadius: "6px" }}>
                <strong>Histórico de Contestações:</strong>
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
                    {c.parecerImobiliaria && (
                      <div style={{ color: "#475569", marginLeft: "12px", fontStyle: "italic" }}>
                        Parecer da Imobiliária: {c.parecerImobiliaria}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Assinatura do Cliente */}
            <div className="op-acoes" style={{ marginTop: "12px", alignItems: "center", flexWrap: "wrap" }}>
              {v.status === "concluida" && !jaAssinei && (
                <>
                  <button
                    type="button"
                    className="op-botao"
                    onClick={() => setModalAssinatura(v)}
                    style={{ fontWeight: 600 }}
                  >
                    ✍️ Assinar na Tela do Celular / Tablet (Touch)
                  </button>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={() =>
                      void acao(
                        chamarPortal(`/api/cliente/vistorias/${v.id}/assinar`, {}),
                        "Assinatura eletrônica de concordância registrada.",
                      )
                    }
                  >
                    Li e Concordo (Assinatura Simples Lei 14.063/2020)
                  </button>
                </>
              )}
              {jaAssinei && <span className="op-selo bom">✓ Você já assinou este laudo</span>}
            </div>

            {v.assinaturaIcp && <DetalheAssinaturaLaudo a={v.assinaturaIcp} />}
          </section>
        );
      })}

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
              <h2 style={{ color: "#065f46" }}>Iniciar Nova Autovistoria com IA</h2>
              <button
                type="button"
                onClick={() => setModalNovaAutovistoria(null)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.2rem" }}
              >
                ✕
              </button>
            </div>
            <p style={{ margin: "0 0 10px", fontSize: "0.85rem", color: "#64748b" }}>
              Abra sua autovistoria digital com 6 ambientes pré-estruturados, anexe fotos pela câmera do iPhone ou
              Android e execute a análise pericial com IA.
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
                Leitura Energia (kWh - Opcional)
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
                Leitura Água SAMAE (m³ - Opcional)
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
                <button type="submit" className="op-botao" disabled={criandoAutovistoria}>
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
              <h2 style={{ color: "#0f766e" }}>Registrar Estado do Cômodo</h2>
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
                <button type="submit" className="op-botao" disabled={salvandoComodo}>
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
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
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
              <h2 style={{ color: "#0f766e" }}>Anexar Foto na Vistoria</h2>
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
                <button type="submit" className="op-botao" disabled={enviandoFoto}>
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
          titulo="Assinatura Eletrônica da Vistoria"
          subtitulo={`Imóvel: ${modalAssinatura.imovelCodigo} · Protocolo: ${modalAssinatura.protocolo}`}
          papel="Locatário"
          protocolo={modalAssinatura.protocolo}
          urlAnuencia={
            typeof window !== "undefined"
              ? `${window.location.origin}/cliente?aba=vistorias&protocolo=${modalAssinatura.protocolo}`
              : ""
          }
          onConfirmar={async ({ imagemBase64 }) => {
            await acao(
              chamarPortal(`/api/cliente/vistorias/${modalAssinatura.id}/assinar`, {
                imagemAssinatura: imagemBase64,
                meio: "presencial_no_aparelho",
              }),
              "Assinatura na tela do celular registrada com sucesso!",
            );
          }}
          onCancelar={() => setModalAssinatura(null)}
        />
      )}
    </div>
  );
}

export default PainelVistoriasCliente;
