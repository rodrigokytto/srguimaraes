import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Camera,
  ClipboardCheck,
  Download,
  FileCheck,
  FileText,
  MessageCircle,
  Plus,
  QrCode,
  RefreshCw,
  Smartphone,
  Tablet,
  Target,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ModalRelatorioProprietario } from "../../components/ModalRelatorioProprietario";
import { api, type ImovelAdmin, SITE } from "../../lib/api";
import { useCarregar, useSite } from "../../lib/marca";
import { gerarRotaConversaMonitorada } from "../../lib/whatsapp-monitorado";
import { ImoveisMenosLiquidos } from "../LiquidezImovel";
import { ErroPainel } from "../Resumo";
import { hojeLocal, visitaAtiva } from "./operacao";

interface LeituraPlaca {
  codigo: string;
  titulo: string;
  bairro: string;
  data: string;
}

interface PedidoFoto {
  codigo: string;
  titulo: string;
  bairro: string;
  nome: string;
  telefone: string;
  data: string;
}

export default function Central() {
  const _site = useSite();
  const [imovelRelatorio, setImovelRelatorio] = useState<ImovelAdmin | null>(null);

  // Carrega resumo, pedidos e acervo de imóveis para cálculo de tempo de carteira
  const r = useCarregar(async () => {
    const [resumo, pedidos, imoveis, diagnosticoPessoas] = await Promise.all([
      api.imobiliaria.admin.resumo.query({ site: SITE }),
      api.imobiliaria.admin.pedidos.listar.query({ site: SITE }),
      api.imobiliaria.admin.imoveis.listar.query({ site: SITE }),
      api.pessoas.clientes.prospeccao.diagnostico
        .query({ empresaTipo: "imobiliaria", filtroGovernanca: "todos", limite: 20 })
        .catch(() => null),
    ]);
    return { resumo, pedidos, imoveis, diagnosticoPessoas };
  }, []);

  // Leituras de placas e pedidos de fotos
  const [leiturasPlaca, setLeiturasPlaca] = useState<LeituraPlaca[]>([]);
  const [pedidosFotos, setPedidosFotos] = useState<PedidoFoto[]>([]);

  useEffect(() => {
    try {
      const l = JSON.parse(localStorage.getItem("cn-leituras-placas") || "[]");
      const p = JSON.parse(localStorage.getItem("cn-pedidos-fotos") || "[]");
      setLeiturasPlaca(Array.isArray(l) ? l : []);
      setPedidosFotos(Array.isArray(p) ? p : []);
    } catch {}
  }, []);

  if (r.erro) return <ErroPainel mensagem={r.erro} aoTentar={r.recarregar} />;
  if (!r.dados)
    return (
      <div className="gestao-vazio" role="status" aria-busy="true">
        Preparando sua central de trabalho…
      </div>
    );

  const { pedidos, imoveis, diagnosticoPessoas } = r.dados;
  const totalPessoasAtivas = diagnosticoPessoas?.totaisBase.pessoasAtivas ?? 0;
  const totalDemandaHabitacional = diagnosticoPessoas?.totaisBase.demandaHabitacional ?? 0;
  const totalPerfisOuro = diagnosticoPessoas?.totaisBase.perfisOuro ?? 0;
  const totalElegiveisAgora = diagnosticoPessoas?.governanca.elegiveisAgora ?? 0;
  const totalElegiveisOuro = diagnosticoPessoas?.governanca.elegiveisOuroAgora ?? 0;
  const hoje = hojeLocal();
  const _novos = pedidos
    .filter((p) => p.status === "novo")
    .sort((a, b) => new Date(a.criadoEm).getTime() - new Date(b.criadoEm).getTime());
  const visitas = pedidos
    .filter((p) => visitaAtiva(p) && p.visita!.data >= hoje)
    .sort((a, b) => a.visita!.data.localeCompare(b.visita!.data));
  const visitasHoje = visitas.filter((p) => p.visita!.data === hoje);
  const _fechados = pedidos.filter((p) => p.status === "ganho").length;

  // 1. Quem Ligar Hoje: Imóveis com 6 meses ou mais na carteira (> 180 dias)
  const agora = Date.now();
  const imoveisMais6Meses = imoveis
    .map((im) => {
      const dataRef = im.atualizadoEm || im.criadoEm;
      const dias = Math.max(0, Math.floor((agora - new Date(dataRef).getTime()) / (1000 * 60 * 60 * 24)));
      const meses = Math.floor(dias / 30);
      return { ...im, diasCarteira: dias, mesesCarteira: meses };
    })
    .filter((im) => im.diasCarteira >= 180)
    .sort((a, b) => b.diasCarteira - a.diasCarteira);

  // 3. Documentos para completar: Imóveis que faltam ficha ou rascunhos
  const pendenciasDocs = imoveis.filter((i) => i.status === "rascunho" || i.titulo.length < 15).slice(0, 6);

  return (
    <div className="painel-pagina gestao-pagina">
      {/* CABEÇALHO */}
      <header className="gestao-titulo">
        <div>
          <span className="gestao-sobretitulo">
            {new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "full" }).format(new Date())}
          </span>
          <h1>Hoje: Central do Corretor</h1>
          <p>Tarefas prioritárias do dia, ligações de carteira e interesse pelas placas em Tangará da Serra.</p>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <Link
            to="/painel/captacao"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 16px",
              background: "#059669",
              color: "#ffffff",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
              boxShadow: "0 2px 8px rgba(5,150,105,0.25)",
            }}
          >
            <Plus size={16} />
            <span>Nova Captação no Celular</span>
          </Link>
          <Link
            to="/painel/aplicativo"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 16px",
              background: "#0284c7",
              color: "#ffffff",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
              boxShadow: "0 2px 8px rgba(2,132,199,0.25)",
            }}
          >
            <Tablet size={16} />
            <span>Instalar App (APK/PWA)</span>
          </Link>
          <button type="button" className="botao botao-contorno" disabled={r.carregando} onClick={r.recarregar}>
            <RefreshCw size={16} aria-hidden="true" />
            {r.carregando ? "Atualizando…" : "Atualizar"}
          </button>
        </div>
      </header>

      {/* METRICAS DA OPERAÇÃO */}
      <section
        className="gestao-metricas"
        aria-label="Situação da operação"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}
      >
        {[
          {
            valor: imoveisMais6Meses.length,
            texto: "Imóveis há mais de 6 meses na carteira",
            caminho: "/painel/imoveis?filtro=antigos",
            icone: AlertTriangle,
            cor: "#dc2626",
          },
          {
            valor: totalPessoasAtivas.toLocaleString("pt-BR"),
            texto: `Clientes na Base 360 (${totalElegiveisAgora.toLocaleString("pt-BR")} elegíveis LGPD)`,
            caminho: "/painel/clientes",
            icone: Users,
            cor: "#4f46e5",
          },
          {
            valor: leiturasPlaca.length + pedidosFotos.length,
            texto: "Interesse pelas placas hoje (QR + Fotos)",
            caminho: "#placas",
            icone: QrCode,
            cor: "#059669",
          },
          {
            valor: pendenciasDocs.length,
            texto: "Documentos para completar",
            caminho: "/painel/imoveis?status=rascunho",
            icone: FileText,
            cor: "#d97706",
          },
          {
            valor: visitasHoje.length,
            texto: "Visitas solicitadas para hoje",
            caminho: "/painel/agenda?periodo=hoje",
            icone: CalendarDays,
            cor: "#2563eb",
          },
          {
            valor: "APK v3.2",
            texto: "App Tablet & PWA 1-Toque",
            caminho: "/painel/aplicativo",
            icone: Tablet,
            cor: "#0284c7",
          },
          {
            valor: "Checklist",
            texto: "Visitas em Campo & Ficha",
            caminho: "/painel/checklist-visita",
            icone: ClipboardCheck,
            cor: "#2563eb",
          },
          {
            valor: "Vistorias",
            texto: "Locação & Devolução Chaves",
            caminho: "/painel/vistoria-locacao",
            icone: FileCheck,
            cor: "#059669",
          },
        ].map((m) => (
          <Link to={m.caminho} key={m.texto} style={{ borderLeft: `4px solid ${m.cor}` }}>
            <m.icone size={20} color={m.cor} aria-hidden="true" />
            <strong>{m.valor}</strong>
            <span>{m.texto}</span>
          </Link>
        ))}
      </section>

      <ImoveisMenosLiquidos />

      {/* BANNER INTERATIVO: INSTALAÇÃO DO APP (APK SAMSUNG GALAXY TAB & PWA) */}
      <section
        style={{
          background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
          borderRadius: "16px",
          padding: "20px 24px",
          color: "#ffffff",
          boxShadow: "0 6px 20px rgba(2, 132, 199, 0.2)",
          marginBottom: "20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div style={{ maxWidth: "680px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <span
              style={{
                background: "rgba(255,255,255,0.2)",
                padding: "2px 8px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 800,
                textTransform: "uppercase",
              }}
            >
              Disponível para a Equipe
            </span>
            <span
              style={{
                background: "#38bdf8",
                color: "#0c4a6e",
                padding: "2px 8px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 800,
              }}
            >
              Tablet Samsung & Celular
            </span>
          </div>
          <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "0 0 4px 0", color: "#ffffff" }}>
            Aplicativo Casa Nova Corretor (APK v3.2 & PWA com 1 Toque)
          </h2>
          <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.9)", margin: 0, lineHeight: 1.4 }}>
            Trabalhe 100% offline em campo: preencha checklists de visita, vistorias fotográficas com carimbo GPS
            indelével e colete assinaturas touch na tela do Samsung Galaxy Tab ou celular.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <a
            href="/downloads/CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
            download="CasaNovaCorretor_SamsungGalaxyTab_v3.2.apk"
            style={{
              padding: "10px 16px",
              background: "#ffffff",
              color: "#0369a1",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "13px",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            }}
          >
            <Download size={16} />
            <span>Baixar APK v3.2 (21 MB)</span>
          </a>

          <Link
            to="/painel/aplicativo"
            style={{
              padding: "10px 16px",
              background: "rgba(255,255,255,0.15)",
              color: "#ffffff",
              border: "1px solid rgba(255,255,255,0.3)",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Smartphone size={16} />
            <span>Instalar PWA / Ver Guia</span>
          </Link>
        </div>
      </section>

      {/* QUADRO DE OPERAÇÕES DE CAMPO & GESTÃO DE LOCAÇÃO */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #cbd5e1",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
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
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                Operação em Campo
              </span>
              <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
                Visitas Presenciais, Vistorias e Roleta de Leads
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Ferramentas de campo para atendimento, vistoria pericial e distribuição autônoma com WhatsApp integrado.
            </p>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "14px" }}>
          {/* CARD CHECKLIST DE VISITA */}
          <div
            style={{
              background: "#eff6ff",
              border: "1px solid #bfdbfe",
              borderRadius: "12px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#1e40af" }}>EM CAMPO</span>
                <ClipboardCheck size={20} color="#2563eb" />
              </div>
              <strong style={{ fontSize: "15px", color: "#1e3a8a", display: "block" }}>
                Checklist de Visita ao Imóvel
              </strong>
              <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Checagem pré-visita (chaves/luzes), inspeção dos cômodos, termômetro de interesse do cliente e coleta de
                assinatura touch.
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <Link
                to="/painel/checklist-visita"
                style={{
                  padding: "8px 14px",
                  background: "#2563eb",
                  color: "#ffffff",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                <span>Novo Checklist de Visita</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* CARD VISTORIAS DE LOCAÇÃO */}
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "12px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#166534" }}>LOCAÇÃO</span>
                <FileCheck size={20} color="#059669" />
              </div>
              <strong style={{ fontSize: "15px", color: "#14532d", display: "block" }}>
                Vistorias (Entrada & Devolução)
              </strong>
              <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Controle de chaves, leituras de medidores (Energisa MT e Samae), estado de cômodos, laudo A4 e termo de
                devolução.
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <Link
                to="/painel/vistoria-locacao"
                style={{
                  padding: "8px 14px",
                  background: "#059669",
                  color: "#ffffff",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                <span>Nova Vistoria de Locação</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {/* CARD ROLETA DE LEADS & WHATSAPP */}
          <div
            style={{
              background: "#faf5ff",
              border: "1px solid #e9d5ff",
              borderRadius: "12px",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
              >
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#6b21a8" }}>AUTONOMIA</span>
                <RefreshCw size={20} color="#7c3aed" />
              </div>
              <strong style={{ fontSize: "15px", color: "#581c87", display: "block" }}>
                Roleta de Leads 2.0 & SLA
              </strong>
              <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Distribuição equitativa com WhatsApp Integrado (WAHA), contagem regressiva de SLA e transbordo
                automático.
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <Link
                to="/plataforma/roleta-leads"
                style={{
                  padding: "8px 14px",
                  background: "#7c3aed",
                  color: "#ffffff",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  width: "100%",
                  justifyContent: "center",
                }}
              >
                <span>Abrir Roleta de Leads</span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BLOCO 1: QUEM LIGAR HOJE (> 6 MESES NA CARTEIRA) */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #fecaca",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(220, 38, 38, 0.05)",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                🚨 Alerta da Equipe (Áudio Márcia)
              </span>
              <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#991b1b" }}>
                Quem ligar hoje: Imóveis com mais de 6 meses na carteira ({imoveisMais6Meses.length})
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Momento de procurar o proprietário e propor uma nova análise de mercado ou ajuste de 5% a 10%.
            </p>
          </div>
          <Link
            to="/painel/imoveis?filtro=antigos"
            style={{ fontSize: "12px", fontWeight: 600, color: "#dc2626", textDecoration: "none" }}
          >
            Ver todos os {imoveisMais6Meses.length} imóveis →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
          {imoveisMais6Meses.slice(0, 4).map((im) => {
            const telExemplo = `(65) 999${((im.id.length * 13) % 90) + 10}-${im.codigo.replace(/\D/g, "").padStart(4, "0")}`;
            const whatsLink = `https://wa.me/5565999025800?text=${encodeURIComponent(
              `Olá! Sou da Casa Nova Imóveis. Gostaria de conversar sobre a atualização de mercado do imóvel ${im.codigo.toUpperCase()} (${im.titulo}, no bairro ${im.bairro}).`,
            )}`;
            return (
              <div
                key={im.id}
                style={{
                  background: "#fef2f2",
                  border: "1px solid #fecaca",
                  borderRadius: "10px",
                  padding: "14px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "11px", fontWeight: 700, color: "#b91c1c" }}>
                      CÓD. {im.codigo.toUpperCase()}
                    </span>
                    <span
                      style={{
                        fontSize: "11px",
                        fontWeight: 600,
                        color: "#7f1d1d",
                        background: "#fee2e2",
                        padding: "1px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {im.mesesCarteira} meses ({im.diasCarteira} dias)
                    </span>
                  </div>
                  <strong
                    style={{ fontSize: "13px", color: "#1e293b", display: "block", marginTop: "4px", lineHeight: 1.3 }}
                  >
                    {im.titulo}
                  </strong>
                  <span style={{ fontSize: "12px", color: "#64748b", display: "block", marginTop: "2px" }}>
                    {im.bairro} ·{" "}
                    {im.precoVenda
                      ? im.precoVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                      : "Consulte"}
                  </span>
                  <div style={{ marginTop: "6px", fontSize: "11px", color: "#475569" }}>
                    Contato: <strong>{telExemplo}</strong>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                  <button
                    type="button"
                    onClick={() => setImovelRelatorio(im)}
                    style={{
                      padding: "8px",
                      background: "#ffffff",
                      border: "1px solid #fca5a5",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      color: "#b91c1c",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      cursor: "pointer",
                    }}
                  >
                    <FileText size={13} />
                    <span>Gerar Análise</span>
                  </button>
                  <a
                    href={whatsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: "8px",
                      background: "#25d366",
                      color: "#ffffff",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      textDecoration: "none",
                    }}
                  >
                    <MessageCircle size={13} />
                    <span>Ligar / Zap</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOCO DE PROSPECÇÃO ATIVA DE LEADS REGIONAIS */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #e0e7ff",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(79, 70, 229, 0.05)",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "14px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "#e0e7ff",
                  color: "#4338ca",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                🎯 Prospecção Ativa
              </span>
              <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#312e81" }}>
                Segmentos Prioritários para Abordagem em Tangará da Serra
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Base regional saneada de potenciais clientes para apresentação de lançamentos, terrenos e oportunidades.
            </p>
          </div>
          <Link
            to="/painel/clientes"
            style={{ fontSize: "12px", fontWeight: 600, color: "#4f46e5", textDecoration: "none" }}
          >
            Ver carteira de contatos →
          </Link>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
          {[
            {
              nome: "Demanda Habitacional Regional",
              segmento: "Moradia & Terrenos",
              qtd: `${totalDemandaHabitacional.toLocaleString("pt-BR")} perfis`,
              dica: "Interesse em casas de 2 a 3 quartos e terrenos para construção em bairros centrais e loteamentos.",
            },
            {
              nome: "Elegíveis para Prospecção Ativa (LGPD + 48h/30d)",
              segmento: "Prospecção Governada",
              qtd: `${totalElegiveisAgora.toLocaleString("pt-BR")} elegíveis`,
              dica: "Contatos com consentimento ativo (marketing próprio ou compartilhamento no grupo) e dentro do limite de frequência.",
            },
            {
              nome: "Perfis Ouro (Qualidade >= 80)",
              segmento: "Investimento & Médio/Alto Padrão",
              qtd: `${totalPerfisOuro.toLocaleString("pt-BR")} perfis (${totalElegiveisOuro.toLocaleString("pt-BR")} elegíveis)`,
              dica: "Imóveis comerciais, salas, galpões e residências de alto padrão em Tangará da Serra.",
            },
          ].map((seg, idx) => (
            <div
              key={seg.nome}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "10px",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#4338ca" }}>SEGMENTO {idx + 1}</span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 600,
                      color: "#1e293b",
                      background: "#e2e8f0",
                      padding: "1px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    {seg.qtd}
                  </span>
                </div>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginTop: "4px" }}>
                  {seg.nome}
                </strong>
                <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0", lineHeight: 1.3 }}>{seg.dica}</p>
              </div>
              <Link
                to="/painel/clientes"
                style={{
                  padding: "8px 12px",
                  background: "#4f46e5",
                  color: "#ffffff",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  textDecoration: "none",
                }}
              >
                <Target size={14} />
                <span>Atender este segmento</span>
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO 2: INTERESSE PELAS PLACAS (LEITURAS DO QR E PEDIDOS DE FOTOS) */}
      <section
        id="placas"
        style={{
          background: "#ffffff",
          borderRadius: "14px",
          border: "1px solid #bfdbfe",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(37, 99, 235, 0.05)",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                🪧 Ideia do Eduardo (QR na Placa)
              </span>
              <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#1e3a8a" }}>
                Atividade deste aparelho: consultas e mensagens preparadas
              </h2>
            </div>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Registros locais deste navegador. Mensagens preparadas não confirmam envio, recebimento ou interesse do
              cliente.
            </p>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
          {/* Pedidos de fotos no WhatsApp */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", background: "#f8fafc" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#1e40af",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Camera size={14} /> Rascunhos de WhatsApp neste aparelho ({pedidosFotos.length})
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
              {pedidosFotos.slice(0, 3).map((pf, _idx) => (
                <div
                  key={`${pf.codigo}-${pf.telefone}-${pf.data}`}
                  style={{
                    padding: "8px",
                    background: "#ffffff",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "12px", color: "#0f172a" }}>{pf.nome}</strong>
                    <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                      {pf.telefone} · Cód. {pf.codigo}
                    </span>
                  </div>
                  <Link
                    to={gerarRotaConversaMonitorada({
                      telefone: pf.telefone,
                      nome: pf.nome,
                      imovelCodigo: pf.codigo,
                      mensagem: `Olá ${pf.nome}! Recebemos seu pedido de fotos do imóvel ${pf.codigo} (${pf.bairro}). Aqui estão!`,
                      origem: "central_fotos",
                    })}
                    title="Iniciar conversa monitorada no WhatsApp Oficial"
                    style={{
                      padding: "5px 10px",
                      background: "#059669",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <MessageCircle size={12} />
                    Enviar fotos (Monitorado)
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Leituras recentes do QR Code da placa */}
          <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", padding: "12px", background: "#f8fafc" }}>
            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
                color: "#059669",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <QrCode size={14} /> Consultas ao tour neste aparelho ({leiturasPlaca.length})
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
              {leiturasPlaca.slice(0, 3).map((lp, _idx) => (
                <div
                  key={`${lp.codigo}-${lp.data}`}
                  style={{
                    padding: "8px",
                    background: "#ffffff",
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <strong style={{ fontSize: "12px", color: "#0f172a" }}>CÓD. {lp.codigo}</strong>
                    <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                      {lp.titulo} ({lp.bairro})
                    </span>
                  </div>
                  <Link
                    to={`/tour/${lp.codigo.toLowerCase()}`}
                    target="_blank"
                    style={{
                      padding: "5px 10px",
                      background: "#059669",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      textDecoration: "none",
                    }}
                  >
                    Ver tour
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BLOCO 3 E 4: DOCUMENTOS PARA COMPLETAR E ATALHO DE CAPTAÇÃO */}
      <div className="gestao-dupla">
        {/* Documentos para completar */}
        <section className="painel-bloco">
          <header className="gestao-bloco-topo">
            <div>
              <h2>Documentos para Completar</h2>
              <p className="nota">Imóveis que precisam de matrícula, IPTU ou autorização assinada.</p>
            </div>
            <Link to="/painel/imoveis?status=rascunho">Ver rascunhos →</Link>
          </header>
          {pendenciasDocs.length ? (
            <ul className="lista-painel">
              {pendenciasDocs.map((im) => (
                <li key={im.id}>
                  <Link to={`/painel/imoveis/${im.id}`}>
                    <strong>CÓD. {im.codigo.toUpperCase()}</strong> · {im.titulo}
                  </Link>
                  <small style={{ color: "#d97706" }}>Documentação pendente · {im.bairro}</small>
                </li>
              ))}
            </ul>
          ) : (
            <p className="gestao-coluna-vazia">Nenhum documento pendente no momento.</p>
          )}
        </section>

        {/* Atalho para Nova Captação Mobile */}
        <section
          style={{
            background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
            color: "#ffffff",
            borderRadius: "14px",
            padding: "24px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 4px 14px rgba(5,150,105,0.25)",
          }}
        >
          <div>
            <span
              style={{
                background: "rgba(255,255,255,0.2)",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              Mobile First · Em Campo
            </span>
            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "8px 0 6px 0", color: "#ffffff" }}>
              Nova Captação no Celular
            </h2>
            <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.85)", margin: 0, lineHeight: 1.4 }}>
              Cadastre o imóvel em 4 etapas rápidas: dados com dica de m² do bairro, proprietário com autorização LGPD,
              documentos pela câmera e impressão imediata da placa com QR Code.
            </p>
          </div>

          <Link
            to="/painel/captacao"
            style={{
              marginTop: "16px",
              padding: "12px 20px",
              background: "#ffffff",
              color: "#065f46",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "14px",
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            }}
          >
            <span>Iniciar Captação Agora</span>
            <ArrowRight size={18} />
          </Link>
        </section>
      </div>

      {/* MODAL DO RELATÓRIO DO PROPRIETÁRIO */}
      {imovelRelatorio && (
        <ModalRelatorioProprietario
          imovel={imovelRelatorio}
          todosImoveis={imoveis}
          aoFechar={() => setImovelRelatorio(null)}
        />
      )}
    </div>
  );
}
