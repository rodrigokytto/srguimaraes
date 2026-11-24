import {
  ArrowDownToLine,
  CheckCircle2,
  Copy,
  Download,
  MapPin,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  WifiOff,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

export default function PainelAplicativo() {
  const [abaInstalacao, setAbaInstalacao] = useState<"apk" | "pwa" | "ios">("apk");
  const [copiado, setCopiado] = useState(false);
  const [pwaInstalado, setPwaInstalado] = useState(false);
  const [pwaPrompt, setPwaPrompt] = useState<unknown>(null);
  const [_pwaSuportado, setPwaSuportado] = useState(false);
  const [_abaPreview, _setAbaPreview] = useState<"checklist" | "vistoria" | "captacao" | "contatos">("checklist");

  // Escuta o evento beforeinstallprompt do navegador para instalação PWA com 1 clique
  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setPwaPrompt(e);
      setPwaSuportado(true);
    };

    window.addEventListener("beforeinstallprompt", handler);

    // Verifica se já está rodando em modo standalone (PWA instalado)
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setPwaInstalado(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handler);
    };
  }, []);

  const dispararInstalacaoPwa = async () => {
    if (pwaPrompt) {
      (pwaPrompt as { prompt: () => void; userChoice: Promise<{ outcome: string }> }).prompt();
      const resultado = await (pwaPrompt as { userChoice: Promise<{ outcome: string }> }).userChoice;
      if (resultado.outcome === "accepted") {
        setPwaInstalado(true);
      }
      setPwaPrompt(null);
    } else {
      // Instrução amigável caso o browser não suporte prompt programático
      alert(
        "Para instalar o PWA agora:\n\n1. No Chrome ou Samsung Internet, toque no menu de 3 pontinhos (⋮)\n2. Selecione 'Instalar aplicativo' ou 'Adicionar à tela inicial'\n3. O app oficial da Casa Nova será instalado imediatamente!",
      );
    }
  };

  const copiarLinkInstalacao = () => {
    const url = `${window.location.origin}/painel/aplicativo`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 3000);
    });
  };

  const linkApkCorretor = "/downloads/CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk";
  const linkApkTecnico = "/downloads/ResolveTecnico_SamsungGalaxyTab_v2.5.apk";

  return (
    <div
      className="painel-pagina gestao-pagina"
      style={{ maxWidth: "1200px", margin: "0 auto", paddingBottom: "60px" }}
    >
      {/* CABEÇALHO */}
      <header className="gestao-titulo" style={{ marginBottom: "24px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#0284c7",
                color: "#ffffff",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              Tablet Samsung & Celular · v3.2
            </span>
            <span
              style={{
                background: "#10b981",
                color: "#ffffff",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Offline-First Ativo
            </span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
            Aplicativo Móvel da Equipe Casa Nova
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "6px 0 0 0" }}>
            Instalação direta para corretores, vistoriadores e técnicos em campo. Suporte a APK nativo Android e PWA com
            1 toque.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={copiarLinkInstalacao}
            style={{
              padding: "10px 16px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#334155",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            {copiado ? <CheckCircle2 size={16} color="#10b981" /> : <Copy size={16} />}
            <span>{copiado ? "Link Copiado!" : "Copiar Link p/ WhatsApp"}</span>
          </button>

          <Link
            to="/painel"
            style={{
              padding: "10px 16px",
              background: "#0f172a",
              color: "#ffffff",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span>Voltar à Central</span>
          </Link>
        </div>
      </header>

      {/* CARDS PRINCIPAIS DE INSTALAÇÃO */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: "20px",
          marginBottom: "28px",
        }}
      >
        {/* CARD 1: APK ANDROID / SAMSUNG GALAXY TAB */}
        <div
          style={{
            background: "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
            borderRadius: "16px",
            padding: "24px",
            color: "#ffffff",
            boxShadow: "0 8px 24px rgba(2, 132, 199, 0.25)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "12px",
              }}
            >
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.2)",
                  padding: "8px",
                  borderRadius: "12px",
                  display: "inline-flex",
                }}
              >
                <Tablet size={28} color="#ffffff" />
              </div>
              <span
                style={{
                  background: "#38bdf8",
                  color: "#0c4a6e",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                RECOMENDADO
              </span>
            </div>

            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 6px 0", color: "#ffffff" }}>
              App Nativo APK (v3.2)
            </h2>
            <p style={{ fontSize: "13px", color: "rgba(255, 255, 255, 0.9)", margin: "0 0 16px 0", lineHeight: 1.4 }}>
              Instalação direta para <strong>Samsung Galaxy Tab (A7/A8/A9/S6 Lite/S9)</strong> e smartphones Android
              (10+). Suporte total à caneta S-Pen, câmera com GPS e sincronização em lote offline.
            </p>

            <div
              style={{
                background: "rgba(0, 0, 0, 0.2)",
                padding: "10px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>Arquivo oficial:</span>
                <strong>CasaNovaCorretorGestor_v4.0.apk</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                <span>Tamanho:</span>
                <strong>21 MB</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Assinatura:</span>
                <span style={{ color: "#7dd3fc" }}>Kytto Digital Cert MT</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <a
              href={linkApkCorretor}
              download="CasaNovaCorretorGestor_SamsungGalaxyTab_v4.0.apk"
              style={{
                background: "#ffffff",
                color: "#0369a1",
                padding: "14px 20px",
                borderRadius: "12px",
                fontSize: "15px",
                fontWeight: 800,
                textAlign: "center",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
                transition: "all 0.2s ease",
              }}
            >
              <ArrowDownToLine size={20} />
              <span>Baixar APK Corretor & Gestor de Campo (v4.0)</span>
            </a>

            <a
              href={linkApkTecnico}
              download="ResolveTecnico_SamsungGalaxyTab_v2.5.apk"
              style={{
                background: "rgba(255, 255, 255, 0.15)",
                color: "#ffffff",
                padding: "10px 16px",
                borderRadius: "10px",
                fontSize: "12px",
                fontWeight: 600,
                textAlign: "center",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                border: "1px solid rgba(255, 255, 255, 0.3)",
              }}
            >
              <Wrench size={14} />
              <span>Baixar APK Técnico Resolve (v2.5)</span>
            </a>
          </div>
        </div>

        {/* CARD 2: PWA COM 1 TOQUE */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "24px",
            border: "2px solid #10b981",
            boxShadow: "0 4px 16px rgba(16, 185, 129, 0.1)",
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
                marginBottom: "12px",
              }}
            >
              <div
                style={{
                  background: "#d1fae5",
                  padding: "8px",
                  borderRadius: "12px",
                  display: "inline-flex",
                }}
              >
                <Smartphone size={28} color="#059669" />
              </div>
              <span
                style={{
                  background: pwaInstalado ? "#d1fae5" : "#e0f2fe",
                  color: pwaInstalado ? "#065f46" : "#0369a1",
                  padding: "3px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                }}
              >
                {pwaInstalado ? "INSTALADO" : "1 TOQUE"}
              </span>
            </div>

            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 6px 0", color: "#0f172a" }}>
              Progressive Web App (PWA)
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "0 0 16px 0", lineHeight: 1.4 }}>
              Instalação instantânea pelo próprio navegador sem precisar passar pela loja. Cria ícone dedicado na tela
              inicial do aparelho com carregamento ultrarrápido.
            </p>

            <ul
              style={{ margin: "0 0 20px 0", paddingLeft: "18px", fontSize: "12px", color: "#475569", lineHeight: 1.6 }}
            >
              <li>Não ocupa memória interna do tablet (menos de 2 MB de cache).</li>
              <li>Atualizações automáticas em tempo real a cada novidade.</li>
              <li>Acesso instantâneo a Visitas, Vistorias e Contatos 360.</li>
            </ul>
          </div>

          <button
            type="button"
            onClick={dispararInstalacaoPwa}
            style={{
              background: "#10b981",
              color: "#ffffff",
              padding: "14px 20px",
              borderRadius: "12px",
              fontSize: "15px",
              fontWeight: 800,
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              boxShadow: "0 4px 12px rgba(16, 185, 129, 0.25)",
            }}
          >
            <Download size={20} />
            <span>{pwaInstalado ? "Reinstalar / Abrir PWA" : "Instalar PWA no Dispositivo"}</span>
          </button>
        </div>

        {/* CARD 3: QR CODE PARA ESCANEAR NO CELULAR/TABLET */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            padding: "24px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div
              style={{
                background: "#f1f5f9",
                padding: "8px",
                borderRadius: "12px",
                display: "inline-flex",
                marginBottom: "12px",
              }}
            >
              <QrCode size={28} color="#475569" />
            </div>

            <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "0 0 6px 0", color: "#0f172a" }}>
              Escanear no Tablet ou Celular
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 16px 0" }}>
              Aponte a câmera do seu Samsung Galaxy ou iPhone para instalar diretamente no aparelho.
            </p>

            {/* QR CODE SVG VETORIAL */}
            <div
              style={{
                background: "#ffffff",
                padding: "12px",
                borderRadius: "12px",
                border: "2px solid #e2e8f0",
                display: "inline-block",
                marginBottom: "12px",
              }}
            >
              <svg width={140} height={140} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <title>QR Code para download do app</title>
                <rect width="100" height="100" fill="white" rx="6" />
                <rect x="8" y="8" width="26" height="26" rx="4" fill="#0f172a" />
                <rect x="12" y="12" width="18" height="18" rx="2" fill="white" />
                <rect x="16" y="16" width="10" height="10" rx="1" fill="#0284c7" />
                <rect x="66" y="8" width="26" height="26" rx="4" fill="#0f172a" />
                <rect x="70" y="12" width="18" height="18" rx="2" fill="white" />
                <rect x="74" y="16" width="10" height="10" rx="1" fill="#0284c7" />
                <rect x="8" y="66" width="26" height="26" rx="4" fill="#0f172a" />
                <rect x="12" y="70" width="18" height="18" rx="2" fill="white" />
                <rect x="16" y="74" width="10" height="10" rx="1" fill="#0284c7" />
                <rect x="40" y="12" width="6" height="6" fill="#059669" />
                <rect x="50" y="12" width="6" height="6" fill="#0f172a" />
                <rect x="42" y="24" width="6" height="6" fill="#0284c7" />
                <rect x="52" y="24" width="6" height="6" fill="#0f172a" />
                <rect x="12" y="42" width="6" height="6" fill="#0f172a" />
                <rect x="24" y="42" width="6" height="6" fill="#0284c7" />
                <rect x="36" y="42" width="6" height="6" fill="#059669" />
                <rect x="48" y="42" width="6" height="6" fill="#0f172a" />
                <rect x="60" y="42" width="6" height="6" fill="#0284c7" />
                <rect x="72" y="42" width="6" height="6" fill="#059669" />
                <rect x="84" y="42" width="6" height="6" fill="#0f172a" />
                <rect x="42" y="54" width="6" height="6" fill="#0f172a" />
                <rect x="54" y="54" width="6" height="6" fill="#0284c7" />
                <rect x="42" y="66" width="6" height="6" fill="#059669" />
                <rect x="54" y="66" width="6" height="6" fill="#0f172a" />
                <rect x="42" y="78" width="6" height="6" fill="#0284c7" />
                <rect x="54" y="78" width="6" height="6" fill="#059669" />
                <rect x="66" y="78" width="6" height="6" fill="#0f172a" />
                <rect x="78" y="78" width="6" height="6" fill="#0284c7" />
              </svg>
            </div>
          </div>

          <span style={{ fontSize: "11px", color: "#94a3b8" }}>casanova.kytto.com.br/painel/aplicativo</span>
        </div>
      </section>

      {/* GUIA PASSO A PASSO COM ABAS */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "24px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "28px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "16px",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Como Instalar: Passo a Passo no seu Dispositivo
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: "4px 0 0 0" }}>
              Selecione o seu sistema operacional para ver as instruções visuais ilustradas.
            </p>
          </div>

          {/* ABAS */}
          <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "10px", gap: "4px" }}>
            <button
              type="button"
              onClick={() => setAbaInstalacao("apk")}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                background: abaInstalacao === "apk" ? "#ffffff" : "transparent",
                color: abaInstalacao === "apk" ? "#0284c7" : "#64748b",
                boxShadow: abaInstalacao === "apk" ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
              }}
            >
              Tablet Samsung / APK
            </button>
            <button
              type="button"
              onClick={() => setAbaInstalacao("pwa")}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                background: abaInstalacao === "pwa" ? "#ffffff" : "transparent",
                color: abaInstalacao === "pwa" ? "#10b981" : "#64748b",
                boxShadow: abaInstalacao === "pwa" ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
              }}
            >
              Android (PWA Chrome)
            </button>
            <button
              type="button"
              onClick={() => setAbaInstalacao("ios")}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border: "none",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                background: abaInstalacao === "ios" ? "#ffffff" : "transparent",
                color: abaInstalacao === "ios" ? "#0f172a" : "#64748b",
                boxShadow: abaInstalacao === "ios" ? "0 2px 6px rgba(0,0,0,0.06)" : "none",
              }}
            >
              iPhone / iPad (iOS)
            </button>
          </div>
        </div>

        {/* CONTEÚDO DA ABA SELECIONADA */}
        {abaInstalacao === "apk" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
            {[
              {
                passo: "1",
                titulo: "Toque em Baixar APK",
                desc: "Clique no botão azul acima para iniciar o download do arquivo CasaNovaCorretor_v3.2.apk no tablet.",
              },
              {
                passo: "2",
                titulo: "Abra a Notificação",
                desc: "Ao finalizar o download, puxe a barra de notificações superior e toque no arquivo baixado.",
              },
              {
                passo: "3",
                titulo: "Permitir Instalação",
                desc: "Se o Android exibir 'Permitir desta fonte', toque em Configurações e ative o botão para prosseguir com segurança.",
              },
              {
                passo: "4",
                titulo: "Tudo Pronto!",
                desc: "Toque em 'Instalar' e depois em 'Abrir'. O app estará na tela de início com suporte offline ativo.",
              },
            ].map((p) => (
              <div
                key={p.passo}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "16px",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "#0284c7",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "13px",
                    marginBottom: "10px",
                  }}
                >
                  {p.passo}
                </div>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                  {p.titulo}
                </strong>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0, lineHeight: 1.4 }}>{p.desc}</p>
              </div>
            ))}
          </div>
        )}

        {abaInstalacao === "pwa" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
            {[
              {
                passo: "1",
                titulo: "Abra no Chrome",
                desc: "Acesse https://casanova.kytto.com.br/painel pelo navegador Google Chrome ou Samsung Internet.",
              },
              {
                passo: "2",
                titulo: "Toque no Menu (⋮)",
                desc: "Toque nos 3 pontinhos verticais no canto superior direito do seu navegador Android.",
              },
              {
                passo: "3",
                titulo: "Adicionar à Tela Inicial",
                desc: "Toque na opção 'Instalar aplicativo' ou 'Adicionar à tela de início'.",
              },
              {
                passo: "4",
                titulo: "Confirme a Instalação",
                desc: "Toque em 'Instalar'. Um atalho exclusivo da Casa Nova será criado com tela cheia sem barra de endereço.",
              },
            ].map((p) => (
              <div
                key={p.passo}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "#10b981",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "13px",
                    marginBottom: "10px",
                  }}
                >
                  {p.passo}
                </div>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                  {p.titulo}
                </strong>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0, lineHeight: 1.4 }}>{p.desc}</p>
              </div>
            ))}
          </div>
        )}

        {abaInstalacao === "ios" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
            {[
              {
                passo: "1",
                titulo: "Abra no Safari",
                desc: "Acesse https://casanova.kytto.com.br/painel obrigatoriamente pelo navegador Safari da Apple.",
              },
              {
                passo: "2",
                titulo: "Botão Compartilhar",
                desc: "Toque no ícone de compartilhamento (o quadrado com uma seta apontando para cima na barra inferior).",
              },
              {
                passo: "3",
                titulo: "Tela de Início",
                desc: "Role para baixo no menu e toque em 'Adicionar à Tela de Início' (+).",
              },
              {
                passo: "4",
                titulo: "Toque em Adicionar",
                desc: "Confirme no canto superior direito. O aplicativo oficial aparecerá direto na grade de apps do seu iPhone/iPad.",
              },
            ].map((p) => (
              <div
                key={p.passo}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "16px",
                }}
              >
                <div
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "#0f172a",
                    color: "#ffffff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 800,
                    fontSize: "13px",
                    marginBottom: "10px",
                  }}
                >
                  {p.passo}
                </div>
                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                  {p.titulo}
                </strong>
                <p style={{ fontSize: "12px", color: "#64748b", margin: 0, lineHeight: 1.4 }}>{p.desc}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* DIFERENCIAIS TÉCNICOS & OPERAÇÃO OFFLINE EM CAMPO */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "24px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "28px",
        }}
      >
        <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
          Recursos Exclusivos da Versão Móvel em Campo
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <div style={{ background: "#ecfdf5", padding: "10px", borderRadius: "10px", color: "#059669" }}>
              <WifiOff size={22} />
            </div>
            <div>
              <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>100% Offline-First</strong>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Cadastre captações, vistorias e checklists sem sinal de internet em subsolos ou fazendas. Os dados ficam
                salvos localmente.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <div style={{ background: "#eff6ff", padding: "10px", borderRadius: "10px", color: "#2563eb" }}>
              <RefreshCw size={22} />
            </div>
            <div>
              <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>Sincronização em Lote</strong>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Ao chegar na imobiliária ou conectar ao Wi-Fi/4G, todos os laudos e fotos são transmitidos
                automaticamente para a nuvem.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <div style={{ background: "#fef3c7", padding: "10px", borderRadius: "10px", color: "#d97706" }}>
              <MapPin size={22} />
            </div>
            <div>
              <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>Carimbo Pericial & GPS</strong>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Fotos registradas recebem carimbo indelével com data, hora, coordenadas de Tangará da Serra e
                identificação do vistoriador.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
            <div style={{ background: "#f5f3ff", padding: "10px", borderRadius: "10px", color: "#7c3aed" }}>
              <ShieldCheck size={22} />
            </div>
            <div>
              <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                Assinatura na Tela (S-Pen)
              </strong>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0", lineHeight: 1.4 }}>
                Colha a rubrica do inquilino ou proprietário na ponta dos dedos ou com a caneta touch do Samsung Galaxy
                Tab com hash SHA-256.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LINKS DE ACESSO RÁPIDO AOS MÓDULOS DE CAMPO */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
        <Link
          to="/painel/checklist-visita"
          style={{
            background: "#ffffff",
            border: "1px solid #bfdbfe",
            borderRadius: "14px",
            padding: "18px",
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(37, 99, 235, 0.05)",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>
              Em Campo
            </span>
            <strong style={{ fontSize: "15px", color: "#1e3a8a", display: "block", marginTop: "2px" }}>
              Checklist de Visita ao Imóvel
            </strong>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Percepção do cliente, cômodos e parecer</span>
          </div>
          <span style={{ fontSize: "20px", color: "#2563eb" }}>→</span>
        </Link>

        <Link
          to="/painel/vistoria-locacao"
          style={{
            background: "#ffffff",
            border: "1px solid #bbf7d0",
            borderRadius: "14px",
            padding: "18px",
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(16, 185, 129, 0.05)",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
              Locação
            </span>
            <strong style={{ fontSize: "15px", color: "#065f46", display: "block", marginTop: "2px" }}>
              Vistoria de Locação & Devolução
            </strong>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Entrada, saída, medidores e chaves</span>
          </div>
          <span style={{ fontSize: "20px", color: "#059669" }}>→</span>
        </Link>

        <Link
          to="/painel/captacao"
          style={{
            background: "#ffffff",
            border: "1px solid #fde68a",
            borderRadius: "14px",
            padding: "18px",
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(217, 119, 6, 0.05)",
          }}
        >
          <div>
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#d97706", textTransform: "uppercase" }}>
              Mobile
            </span>
            <strong style={{ fontSize: "15px", color: "#78350f", display: "block", marginTop: "2px" }}>
              Nova Captação no Celular
            </strong>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Cadastro rápido com dica de m² do bairro</span>
          </div>
          <span style={{ fontSize: "20px", color: "#d97706" }}>→</span>
        </Link>
      </div>
    </div>
  );
}
