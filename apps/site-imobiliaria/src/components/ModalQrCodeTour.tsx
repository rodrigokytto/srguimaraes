import {
  Check,
  Copy,
  Download,
  ExternalLink,
  MessageCircle,
  Play,
  Printer,
  QrCode,
  Smartphone,
  Volume2,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface DadosImovelQrTour {
  codigo: string;
  titulo: string;
  slug: string;
  bairro?: string;
  cidade?: string;
  precoVenda?: number | null;
  precoAluguel?: number | null;
  tourUrl?: string;
  fotoCapa?: string;
  videoUrl?: string;
  videos?: unknown[];
}

interface ModalQrCodeTourProps {
  imovel: DadosImovelQrTour;
  aoFechar: () => void;
}

export function ModalQrCodeTour({ imovel, aoFechar }: ModalQrCodeTourProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [copiado, setCopiado] = useState(false);
  const [gerando, setGerando] = useState(true);
  const cartazRef = useRef<HTMLDivElement>(null);

  const origem = typeof window !== "undefined" ? window.location.origin : "https://casanova.kytto.com.br";
  // O link gerado para o QR Code e compartilhamento já inclui parâmetros de som e reprodução imediata
  const codLimpo = (imovel.codigo.match(/[a-zA-Z]{2}\d{2,6}/i)?.[0] || imovel.codigo).toLowerCase().trim();
  const urlTour =
    imovel.tourUrl && imovel.tourUrl.startsWith("http")
      ? imovel.tourUrl
      : imovel.tourUrl?.startsWith("/tour/")
        ? `${origem}${imovel.tourUrl}`
        : `${origem}/tour/${codLimpo}?som=1&autoplay=1`;

  useEffect(() => {
    let ativo = true;
    let concluido = false;
    setGerando(true);

    const timerFallback = setTimeout(() => {
      if (ativo && !concluido) {
        setDataUrl(`https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(urlTour)}`);
        setGerando(false);
      }
    }, 700);

    QRCode.toDataURL(urlTour, {
      width: 600,
      margin: 2,
      color: {
        dark: "#062b19",
        light: "#ffffff",
      },
      errorCorrectionLevel: "H",
    })
      .then((url: string) => {
        if (ativo) {
          concluido = true;
          clearTimeout(timerFallback);
          setDataUrl(url);
          setGerando(false);
        }
      })
      .catch(() => {
        if (ativo) {
          concluido = true;
          setDataUrl(`https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=${encodeURIComponent(urlTour)}`);
          setGerando(false);
        }
      });
    return () => {
      ativo = false;
      clearTimeout(timerFallback);
    };
  }, [urlTour]);

  const copiarLink = async () => {
    try {
      await navigator.clipboard.writeText(urlTour);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // fallback
    }
  };

  const baixarPng = () => {
    if (!dataUrl) return;
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `qrcode-tour-${imovel.codigo}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const imprimirCartaz = () => {
    const janela = window.open("", "_blank");
    if (!janela) return;
    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>Cartaz Vídeo Tour com Áudio · Imóvel ${imovel.codigo}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            margin: 0;
            padding: 24px;
            color: #0f172a;
            background: #ffffff;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            min-height: 94vh;
            box-sizing: border-box;
            border: 8px solid #062b19;
            border-radius: 16px;
            text-align: center;
          }
          .topo { margin-top: 10px; }
          .marca {
            font-size: 28px;
            font-weight: 800;
            letter-spacing: -0.5px;
            color: #062b19;
            text-transform: uppercase;
          }
          .submarca {
            font-size: 14px;
            color: #059669;
            font-weight: 600;
            letter-spacing: 2px;
            text-transform: uppercase;
            margin-top: 4px;
          }
          .chamada-caixa {
            background: #ecfdf5;
            border: 2px dashed #059669;
            padding: 16px 24px;
            border-radius: 12px;
            margin: 20px 0;
            max-width: 520px;
          }
          .chamada {
            font-size: 24px;
            font-weight: 800;
            color: #062b19;
            line-height: 1.25;
            margin: 0 0 6px 0;
          }
          .subchamada {
            font-size: 15px;
            color: #047857;
            margin: 0;
            font-weight: 600;
          }
          .imovel-info { margin: 12px 0; }
          .codigo-badge {
            display: inline-block;
            background: #062b19;
            color: #ffffff;
            padding: 6px 14px;
            border-radius: 8px;
            font-weight: 800;
            font-size: 18px;
            letter-spacing: 1px;
          }
          .titulo {
            font-size: 20px;
            font-weight: 700;
            color: #1e293b;
            margin: 10px 0 4px 0;
            max-width: 520px;
          }
          .bairro {
            font-size: 15px;
            color: #64748b;
          }
          .qr-container {
            padding: 16px;
            background: #ffffff;
            border: 4px solid #062b19;
            border-radius: 16px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1);
            margin: 16px 0;
          }
          .qr-img {
            width: 280px;
            height: 280px;
            display: block;
          }
          .instrucao {
            font-size: 16px;
            font-weight: 700;
            color: #062b19;
            margin: 8px 0 0 0;
          }
          .som-tag {
            display: inline-block;
            background: #ecfdf5;
            color: #059669;
            border: 1px solid #10b981;
            padding: 4px 12px;
            border-radius: 16px;
            font-size: 13px;
            font-weight: 700;
            margin-top: 8px;
          }
          .rodape {
            margin-bottom: 8px;
            border-top: 2px solid #e2e8f0;
            padding-top: 14px;
            width: 100%;
          }
          .rodape p {
            margin: 4px 0;
            font-size: 13px;
            color: #475569;
          }
          .contato-destaque {
            font-size: 16px;
            font-weight: 800;
            color: #062b19;
          }
        </style>
      </head>
      <body>
        <div class="topo">
          <div class="marca">Casa Nova · Imóveis & Construtora</div>
          <div class="submarca">Tangará da Serra · Mato Grosso</div>
        </div>
        <div class="chamada-caixa">
          <h1 class="chamada">ASSISTA AO VÍDEO TOUR COM SOM E NARRAÇÃO!</h1>
          <p class="subchamada">Aponte a câmera do seu celular para o QR Code abaixo e assista ao vídeo tour narrado com som de cada cômodo</p>
        </div>
        <div class="imovel-info">
          <span class="codigo-badge">CÓDIGO: ${imovel.codigo}</span>
          <div class="titulo">${imovel.titulo}</div>
          <div class="bairro">${imovel.bairro ?? ""}${imovel.cidade ? ` · ${imovel.cidade}` : ""}</div>
        </div>
        <div class="qr-container">
          <img class="qr-img" src="${dataUrl}" alt="QR Code Tour Virtual" />
          <p class="instrucao">📷 Aponte a câmera do celular para assistir agora</p>
          <span class="som-tag">🔊 Reprodução com Áudio e Locução Automática</span>
        </div>
        <div class="rodape">
          <p class="contato-destaque">Central de Vendas: (65) 3325-1310 · Locação: (65) 99987-1239 · Plantão: (65) 99902-5800</p>
          <p>casanova.kytto.com.br · Das primeiras ideias à entrega das chaves</p>
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;
    janela.document.write(html);
    janela.document.close();
  };

  const compartilharWhatsApp = () => {
    const texto = encodeURIComponent(
      `Confira o Vídeo Tour com áudio e som do imóvel ${imovel.codigo} (${imovel.titulo}) direto no seu celular: ${urlTour}`,
    );
    window.open(`https://api.whatsapp.com/send?text=${texto}`, "_blank");
  };

  const abrirTourDireto = () => {
    window.open(urlTour, "_blank");
  };

  return typeof document !== "undefined"
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === "Escape") aoFechar();
          }}
          aria-labelledby="qr-modal-titulo"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "16px",
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) aoFechar();
          }}
        >
          <div
            ref={cartazRef}
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "540px",
              maxHeight: "94vh",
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
                padding: "18px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                background: "#f8fafc",
                borderTopLeftRadius: "16px",
                borderTopRightRadius: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "10px",
                    background: "#ecfdf5",
                    color: "#059669",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <QrCode size={22} />
                </div>
                <div>
                  <h2
                    id="qr-modal-titulo"
                    style={{
                      fontSize: "17px",
                      fontWeight: 700,
                      color: "#0f172a",
                      margin: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>QR Code do Vídeo Tour pelo Celular</span>
                  </h2>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    Imóvel {imovel.codigo} · Acesso direto com áudio e som
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={aoFechar}
                aria-label="Fechar"
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                  padding: "6px",
                  borderRadius: "8px",
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Corpo do Modal com Cartaz Preview */}
            <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Card Mockup de Cartaz para Placa de Vende-se / Vitrine */}
              <div
                style={{
                  background: "linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%)",
                  border: "2px solid #10b981",
                  borderRadius: "14px",
                  padding: "18px",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  boxShadow: "0 4px 12px rgba(5, 150, 105, 0.08)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    marginBottom: "4px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#047857",
                      textTransform: "uppercase",
                      letterSpacing: "1px",
                    }}
                  >
                    Casa Nova Imóveis · Tangará da Serra
                  </span>
                  <span
                    style={{
                      background: "#059669",
                      color: "#ffffff",
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "10px",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    <Volume2 size={11} /> Som Ativo
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: 800,
                    color: "#062b19",
                    marginBottom: "4px",
                  }}
                >
                  🎬 Assista ao Vídeo Tour pelo Celular!
                </div>
                <p
                  style={{
                    fontSize: "12px",
                    color: "#475569",
                    margin: "0 0 12px 0",
                    maxWidth: "380px",
                  }}
                >
                  Escaneie o QR Code abaixo com a câmera do seu celular para abrir o tour interativo com áudio, narração
                  e som de cada cômodo.
                </p>

                {/* QR Code Clicável (Abre direto o tour no navegador para teste imediato) */}
                <button
                  type="button"
                  onClick={abrirTourDireto}
                  title="Clique para testar e abrir o tour agora no navegador"
                  style={{
                    padding: "12px",
                    background: "#ffffff",
                    borderRadius: "12px",
                    border: "2px solid #062b19",
                    boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                    marginBottom: "10px",
                    cursor: "pointer",
                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "scale(1.02)";
                    e.currentTarget.style.boxShadow = "0 8px 16px -2px rgba(5, 150, 105, 0.25)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "scale(1)";
                    e.currentTarget.style.boxShadow = "0 4px 6px -1px rgba(0, 0, 0, 0.1)";
                  }}
                >
                  {gerando || !dataUrl ? (
                    <div
                      style={{
                        width: "200px",
                        height: "200px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#94a3b8",
                      }}
                    >
                      Gerando QR Code…
                    </div>
                  ) : (
                    <img
                      src={dataUrl}
                      alt={`QR Code Tour ${imovel.codigo}`}
                      style={{ width: "200px", height: "200px", display: "block" }}
                    />
                  )}
                </button>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "10px",
                    fontSize: "11px",
                    color: "#062b19",
                    fontWeight: 700,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <Smartphone size={14} color="#059669" />
                    <span>Aponte a câmera do iPhone ou Android</span>
                  </div>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={abrirTourDireto}
                    style={{
                      color: "#059669",
                      textDecoration: "underline",
                      cursor: "pointer",
                      background: "transparent",
                      border: "none",
                      padding: 0,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "2px",
                    }}
                  >
                    ou clique para testar
                  </button>
                </div>

                {/* Link direto formatado com botão copiar */}
                <div
                  style={{
                    marginTop: "12px",
                    padding: "8px 12px",
                    background: "#f1f5f9",
                    borderRadius: "8px",
                    width: "100%",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      color: "#334155",
                      fontFamily: "monospace",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      textAlign: "left",
                    }}
                  >
                    {urlTour}
                  </span>
                  <button
                    type="button"
                    onClick={copiarLink}
                    style={{
                      background: copiado ? "#059669" : "#ffffff",
                      color: copiado ? "#ffffff" : "#0f172a",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      padding: "4px 8px",
                      fontSize: "11px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {copiado ? <Check size={12} /> : <Copy size={12} />}
                    {copiado ? "Copiado!" : "Copiar"}
                  </button>
                </div>
              </div>

              {/* Botão Primário: Assistir Vídeo Tour com Som Agora */}
              <button
                type="button"
                onClick={abrirTourDireto}
                style={{
                  padding: "12px 18px",
                  background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "10px",
                  fontWeight: 700,
                  fontSize: "14px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(5, 150, 105, 0.25)",
                  transition: "transform 0.1s ease",
                }}
              >
                <Play size={17} fill="#ffffff" />
                <span>Assistir ao Vídeo Tour com Som Agora</span>
                <ExternalLink size={15} />
              </button>

              {/* Grid de Botões de Ação para o Operador */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  type="button"
                  onClick={baixarPng}
                  style={{
                    padding: "10px 14px",
                    background: "#062b19",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                  }}
                >
                  <Download size={16} /> Baixar QR Code (PNG)
                </button>
                <button
                  type="button"
                  onClick={imprimirCartaz}
                  style={{
                    padding: "10px 14px",
                    background: "#0f766e",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
                  }}
                >
                  <Printer size={16} /> Imprimir Placa / Vitrine A4
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  type="button"
                  onClick={compartilharWhatsApp}
                  style={{
                    padding: "10px 12px",
                    background: "#25d366",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "12px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <MessageCircle size={15} /> Mandar no WhatsApp
                </button>
                <button
                  type="button"
                  onClick={abrirTourDireto}
                  style={{
                    padding: "10px 12px",
                    background: "#ffffff",
                    color: "#0f172a",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    fontWeight: 600,
                    fontSize: "12px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <ExternalLink size={15} /> Abrir Tour no Navegador
                </button>
              </div>
              {imovel.slug && (
                <div style={{ marginTop: "4px" }}>
                  <a
                    href={`/imovel/${imovel.slug}#videos`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 14px",
                      background: "#f0fdf4",
                      color: "#166534",
                      border: "1px solid #86efac",
                      borderRadius: "8px",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      textDecoration: "none",
                    }}
                  >
                    <ExternalLink size={16} color="#166534" /> Ver Anúncio do Imóvel ({imovel.codigo}) com Vídeo
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )
    : null;
}
