import {
  Box,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Layers,
  MessageCircle,
  Play,
  Printer,
  QrCode,
  Smartphone,
  Sparkles,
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
  const [modoVisualizacao, setModoVisualizacao] = useState<"cartaz" | "3d" | "grafica">("3d");
  const [tipoPlaca, setTipoPlaca] = useState<"VENDE-SE" | "ALUGA-SE">("VENDE-SE");
  const cartazRef = useRef<HTMLDivElement>(null);

  const origem = typeof window !== "undefined" ? window.location.origin : "https://guimaraes.kytto.com.br";
  const codLimpo = (imovel.codigo.match(/[a-zA-Z]{2}\\d{2,6}/i)?.[0] || imovel.codigo).toLowerCase().trim();
  const urlTour = imovel.tourUrl?.startsWith("http")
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
      width: 700,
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
          <div class="marca">Guimarães Construtora · Imóveis & Construtora</div>
          <div class="submarca">Tangará da Serra · Mato Grosso · Kytto Gestão</div>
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
          <p>guimaraes.kytto.com.br · Gestão Imobiliária Kytto</p>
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

  const imprimirPlacaGrafica = (tipo: "VENDE-SE" | "ALUGA-SE") => {
    const janela = window.open("", "_blank");
    if (!janela) return;
    const corTema = tipo === "VENDE-SE" ? "#dc2626" : "#2563eb";
    const foneDestaque = tipo === "VENDE-SE" ? "Plantão de Vendas: (65) 3325-1310" : "Depto. Locações: (65) 99987-1239";

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>Placa Oficial Gráfica ${tipo} · Imóvel ${imovel.codigo} · Kytto</title>
        <style>
          @page { size: A3 landscape; margin: 8mm; }
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 16px;
            background: #ffffff;
            color: #0f172a;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 96vh;
          }
          .placa-grafica {
            width: 100%;
            height: 95vh;
            border: 14px solid #062b19;
            border-radius: 24px;
            padding: 30px 48px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background: #ffffff;
            position: relative;
          }
          .topo-placa {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 5px solid #062b19;
            padding-bottom: 16px;
          }
          .logo-box h1 {
            margin: 0;
            font-size: 44px;
            font-weight: 950;
            color: #062b19;
            letter-spacing: -1px;
            line-height: 1;
          }
          .logo-box span {
            font-size: 16px;
            font-weight: 700;
            color: #059669;
            letter-spacing: 2px;
            text-transform: uppercase;
          }
          .creci-tag {
            background: #062b19;
            color: #ffffff;
            padding: 10px 22px;
            border-radius: 10px;
            font-size: 20px;
            font-weight: 900;
            letter-spacing: 1px;
          }
          .tarja-principal {
            background: ${corTema};
            color: #ffffff;
            font-size: 78px;
            font-weight: 950;
            letter-spacing: 6px;
            text-align: center;
            padding: 16px 24px;
            border-radius: 18px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.18);
            margin: 12px 0;
            line-height: 1;
          }
          .corpo-conteudo {
            display: grid;
            grid-template-columns: 1.5fr 1fr;
            gap: 32px;
            align-items: center;
            margin: 10px 0;
          }
          .dados-imovel {
            text-align: left;
          }
          .codigo-imovel {
            display: inline-block;
            background: #062b19;
            color: #ffffff;
            font-size: 24px;
            font-weight: 900;
            padding: 8px 24px;
            border-radius: 30px;
            letter-spacing: 1.5px;
            margin-bottom: 12px;
          }
          .titulo-imovel {
            font-size: 28px;
            font-weight: 800;
            color: #1e293b;
            margin: 0 0 8px 0;
            line-height: 1.2;
          }
          .bairro-imovel {
            font-size: 22px;
            font-weight: 700;
            color: #059669;
          }
          .beneficios-chamada {
            margin-top: 18px;
            background: #ecfdf5;
            border-left: 6px solid #059669;
            padding: 12px 18px;
            border-radius: 8px;
            font-size: 18px;
            color: #062b19;
            font-weight: 700;
          }
          .bloco-qr {
            border: 6px solid #062b19;
            border-radius: 20px;
            padding: 16px;
            background: #ffffff;
            text-align: center;
            box-shadow: 0 12px 30px rgba(0,0,0,0.15);
          }
          .bloco-qr img {
            width: 250px;
            height: 250px;
            display: block;
            margin: 0 auto;
          }
          .bloco-qr p {
            margin: 10px 0 4px 0;
            font-size: 19px;
            font-weight: 900;
            color: #062b19;
          }
          .bloco-qr span {
            font-size: 14px;
            font-weight: 700;
            color: #059669;
          }
          .rodape-placa {
            border-top: 5px solid #062b19;
            padding-top: 14px;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .contato-destaque-grande {
            font-size: 26px;
            font-weight: 950;
            color: #062b19;
            letter-spacing: -0.5px;
          }
          .marca-rodape {
            font-size: 16px;
            font-weight: 800;
            color: #059669;
          }
        </style>
      </head>
      <body>
        <div class="placa-grafica">
          <div class="topo-placa">
            <div class="logo-box">
              <h1>GUIMARÃES</h1>
              <span>Imóveis & Construtora · Kytto Gestão</span>
            </div>
            <div class="creci-tag">CRECI J 6949</div>
          </div>
          <div class="tarja-principal">${tipo}</div>
          <div class="corpo-conteudo">
            <div class="dados-imovel">
              <div class="codigo-imovel">CÓDIGO: ${imovel.codigo}</div>
              <h2 class="titulo-imovel">${imovel.titulo}</h2>
              <div class="bairro-imovel">${imovel.bairro ?? ""}${imovel.cidade ? ` · ${imovel.cidade}` : ""}</div>
              <div class="beneficios-chamada">
                🔊 Escaneie o QR Code e faça o Tour Virtual com fotos, cômodos, metragens e valores direto no celular!
              </div>
            </div>
            <div class="bloco-qr">
              <img src="${dataUrl}" alt="QR Code Tour" />
              <p>📷 Aponte a Câmera</p>
              <span>🔊 Tour com Som e Áudio Narração</span>
            </div>
          </div>
          <div class="rodape-placa">
            <div class="contato-destaque-grande">${foneDestaque} · Plantão: (65) 99902-5800</div>
            <div class="marca-rodape">guimaraes.kytto.com.br · Tangará da Serra/MT</div>
          </div>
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

  const imprimirPlaca3D = (tipo: "VENDE-SE" | "ALUGA-SE") => {
    const janela = window.open("", "_blank");
    if (!janela) return;
    const corTema = tipo === "VENDE-SE" ? "#dc2626" : "#2563eb";

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="utf-8" />
        <title>Ficha Técnica e Mockup 3D da Placa Oficial · ${tipo} · ${imovel.codigo}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            margin: 0;
            padding: 20px;
            color: #0f172a;
            background: #ffffff;
          }
          .cabecalho-doc {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #062b19;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }
          .cabecalho-doc h1 {
            font-size: 22px;
            margin: 0;
            color: #062b19;
            font-weight: 900;
          }
          .cabecalho-doc span {
            font-size: 13px;
            color: #059669;
            font-weight: 700;
          }
          .badge-norma {
            background: #062b19;
            color: #ffffff;
            font-size: 12px;
            font-weight: 800;
            padding: 6px 12px;
            border-radius: 6px;
          }
          .cenario-3d {
            perspective: 1000px;
            display: flex;
            justify-content: center;
            align-items: center;
            margin: 25px 0 35px 0;
            padding: 20px;
            background: radial-gradient(circle at center, #f8fafc 0%, #e2e8f0 100%);
            border-radius: 16px;
            border: 1px solid #cbd5e1;
            position: relative;
            overflow: hidden;
          }
          .cavalete-metal {
            position: relative;
            width: 380px;
            height: 290px;
            transform: rotateY(-18deg) rotateX(10deg);
            box-shadow: 25px 35px 40px rgba(0, 0, 0, 0.28);
            border-radius: 12px;
            background: #ffffff;
            border: 6px solid #062b19;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 16px;
            text-align: center;
          }
          .sombra-solo {
            position: absolute;
            bottom: 8px;
            width: 380px;
            height: 24px;
            background: radial-gradient(ellipse at center, rgba(0,0,0,0.35) 0%, transparent 70%);
            border-radius: 50%;
            z-index: 0;
          }
          .mockup-topo {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #062b19;
            padding-bottom: 6px;
          }
          .mockup-marca {
            font-size: 16px;
            font-weight: 900;
            color: #062b19;
            text-align: left;
            line-height: 1.1;
          }
          .mockup-creci {
            font-size: 11px;
            font-weight: 800;
            background: #062b19;
            color: #ffffff;
            padding: 2px 6px;
            border-radius: 4px;
          }
          .mockup-tarja {
            background: ${corTema};
            color: #ffffff;
            font-size: 32px;
            font-weight: 950;
            letter-spacing: 2px;
            padding: 8px;
            border-radius: 8px;
            margin: 6px 0;
          }
          .mockup-grid {
            display: grid;
            grid-template-columns: 1.8fr 1fr;
            gap: 10px;
            align-items: center;
            text-align: left;
          }
          .mockup-cod {
            font-size: 13px;
            font-weight: 900;
            background: #062b19;
            color: #ffffff;
            display: inline-block;
            padding: 3px 8px;
            border-radius: 12px;
          }
          .mockup-tit {
            font-size: 13px;
            font-weight: 800;
            color: #1e293b;
            margin: 4px 0 2px 0;
          }
          .mockup-bairro {
            font-size: 11px;
            font-weight: 700;
            color: #059669;
          }
          .mockup-qr-box {
            border: 2px solid #062b19;
            border-radius: 8px;
            padding: 4px;
            background: #ffffff;
            text-align: center;
          }
          .mockup-qr-box img {
            width: 78px;
            height: 78px;
            display: block;
            margin: 0 auto;
          }
          .mockup-qr-box span {
            font-size: 8px;
            font-weight: 800;
            color: #062b19;
            display: block;
            margin-top: 2px;
          }
          .mockup-rodape {
            border-top: 2px solid #062b19;
            padding-top: 6px;
            font-size: 11px;
            font-weight: 800;
            color: #062b19;
            display: flex;
            justify-content: space-between;
          }
          .tabela-specs {
            width: 100%;
            border-collapse: collapse;
            margin: 16px 0;
            font-size: 12px;
          }
          .tabela-specs th {
            background: #062b19;
            color: #ffffff;
            text-align: left;
            padding: 8px 12px;
            font-weight: 700;
          }
          .tabela-specs td {
            border-bottom: 1px solid #e2e8f0;
            padding: 8px 12px;
            color: #334155;
          }
          .tabela-specs tr:nth-child(even) {
            background-color: #f8fafc;
          }
          .bloco-assinaturas {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px dashed #cbd5e1;
            text-align: center;
          }
          .linha-assinatura {
            border-top: 1px solid #475569;
            margin-top: 40px;
            padding-top: 6px;
            font-size: 12px;
            font-weight: 700;
            color: #1e293b;
          }
        </style>
      </head>
      <body>
        <div class="cabecalho-doc">
          <div>
            <h1>FICHA TÉCNICA E HOMOLOGAÇÃO DE PLACA 3D</h1>
            <span>GUIMARÃES CONSTRUTORA & ENGENHARIA · KYTTO TECNOLOGIA</span>
          </div>
          <div class="badge-norma">PADRÃO ENGENHARIA ABNT · 2026</div>
        </div>

        <div>
          <strong>Imóvel:</strong> ${imovel.codigo} — ${imovel.titulo} (${imovel.bairro ?? ""}) | 
          <strong>Finalidade:</strong> ${tipo} | 
          <strong>Autor/Gestor:</strong> Rodrigo Ribeiro Gonçalves (Kytto)
        </div>

        <div class="cenario-3d">
          <div class="cavalete-metal">
            <div class="mockup-topo">
              <div class="mockup-marca">
                GUIMARÃES<br/>
                <span style="font-size: 9px; color: #059669;">Imóveis & Construtora</span>
              </div>
              <div class="mockup-creci">CRECI J 6949</div>
            </div>
            <div class="mockup-tarja">${tipo}</div>
            <div class="mockup-grid">
              <div>
                <span class="mockup-cod">CÓD: ${imovel.codigo}</span>
                <div class="mockup-tit">${imovel.titulo}</div>
                <div class="mockup-bairro">${imovel.bairro ?? "Tangará da Serra"}</div>
              </div>
              <div class="mockup-qr-box">
                <img src="${dataUrl}" alt="QR Code" />
                <span>📷 ESCANEIE AQUI</span>
              </div>
            </div>
            <div class="mockup-rodape">
              <span>Plantão: (65) 3325-1310</span>
              <span>guimaraes.kytto.com.br</span>
            </div>
          </div>
          <div class="sombra-solo"></div>
        </div>

        <table class="tabela-specs">
          <thead>
            <tr>
              <th>Parâmetro de Fabricação</th>
              <th>Especificação Técnica Normatizada</th>
              <th>Requisito de Homologação</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Dimensões Nominais</strong></td>
              <td>60 cm (largura) x 40 cm (altura) x 3 mm (espessura)</td>
              <td>Proporção áurea 3:2 legível a 30m de distância</td>
            </tr>
            <tr>
              <td><strong>Substrato & Impressão</strong></td>
              <td>Poliestireno (PS) de Alto Impacto com laminação UV</td>
              <td>Resistência ao sol e chuva tropical de Tangará da Serra</td>
            </tr>
            <tr>
              <td><strong>Módulo QR Code</strong></td>
              <td>16 x 16 cm centralizado com correção de erro nível H</td>
              <td>Leitura instantânea por lentes iOS/Android a 4 metros</td>
            </tr>
            <tr>
              <td><strong>Destino do QR Code</strong></td>
              <td>${urlTour}</td>
              <td>Tour Virtual interativo com áudio nativo sintetizado</td>
            </tr>
            <tr>
              <td><strong>Conformidade Legal</strong></td>
              <td>Registro CRECI J 6949 impresso em local visível</td>
              <td>Atendimento ao Art. 38 do Decreto Federal 81.871/1978</td>
            </tr>
          </tbody>
        </table>

        <div class="bloco-assinaturas">
          <div>
            <div class="linha-assinatura">
              Rodrigo Ribeiro Gonçalves<br/>
              <span style="font-size: 11px; font-weight: normal; color: #64748b;">Key User & Liderança Técnica · Kytto</span>
            </div>
          </div>
          <div>
            <div class="linha-assinatura">
              Diretoria Operacional & CRECI<br/>
              <span style="font-size: 11px; font-weight: normal; color: #64748b;">Guimarães Construtora & Engenharia</span>
            </div>
          </div>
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
              maxWidth: "580px",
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
                padding: "16px 20px",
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
                      fontSize: "16px",
                      fontWeight: 800,
                      color: "#0f172a",
                      margin: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <span>Emissão de Placas & Tour Virtual</span>
                    <span
                      style={{
                        background: "#059669",
                        color: "#ffffff",
                        fontSize: "10px",
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: "6px",
                      }}
                    >
                      3D / A3 / A4
                    </span>
                  </h2>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    Imóvel {imovel.codigo} · Kytto Gestão Imobiliária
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

            {/* SELETOR DE ABAS DE VISUALIZAÇÃO: PLACA 3D, PLACA GRÁFICA A3 E CARTAZ A4 */}
            <div
              style={{
                display: "flex",
                background: "#f1f5f9",
                padding: "6px 12px",
                gap: "6px",
                borderBottom: "1px solid #e2e8f0",
              }}
            >
              <button
                type="button"
                onClick={() => setModoVisualizacao("3d")}
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  background: modoVisualizacao === "3d" ? "#062b19" : "transparent",
                  color: modoVisualizacao === "3d" ? "#ffffff" : "#475569",
                  boxShadow: modoVisualizacao === "3d" ? "0 2px 4px rgba(0,0,0,0.15)" : "none",
                }}
              >
                <Box size={14} />
                <span>Placa em 3D</span>
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacao("grafica")}
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  background: modoVisualizacao === "grafica" ? "#062b19" : "transparent",
                  color: modoVisualizacao === "grafica" ? "#ffffff" : "#475569",
                  boxShadow: modoVisualizacao === "grafica" ? "0 2px 4px rgba(0,0,0,0.15)" : "none",
                }}
              >
                <Layers size={14} />
                <span>Placa Gráfica A3</span>
              </button>
              <button
                type="button"
                onClick={() => setModoVisualizacao("cartaz")}
                style={{
                  flex: 1,
                  padding: "8px 10px",
                  fontSize: "12px",
                  fontWeight: 700,
                  borderRadius: "8px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  background: modoVisualizacao === "cartaz" ? "#062b19" : "transparent",
                  color: modoVisualizacao === "cartaz" ? "#ffffff" : "#475569",
                  boxShadow: modoVisualizacao === "cartaz" ? "0 2px 4px rgba(0,0,0,0.15)" : "none",
                }}
              >
                <FileText size={14} />
                <span>Cartaz Vitrine A4</span>
              </button>
            </div>

            {/* SELETOR DE FINALIDADE */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px 0 20px",
              }}
            >
              <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
                Finalidade:
              </span>
              <button
                type="button"
                onClick={() => setTipoPlaca("VENDE-SE")}
                style={{
                  padding: "4px 12px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  border: "1px solid",
                  borderColor: tipoPlaca === "VENDE-SE" ? "#dc2626" : "#cbd5e1",
                  background: tipoPlaca === "VENDE-SE" ? "#fee2e2" : "#ffffff",
                  color: tipoPlaca === "VENDE-SE" ? "#dc2626" : "#475569",
                  cursor: "pointer",
                }}
              >
                VENDE-SE
              </button>
              <button
                type="button"
                onClick={() => setTipoPlaca("ALUGA-SE")}
                style={{
                  padding: "4px 12px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  fontWeight: 800,
                  border: "1px solid",
                  borderColor: tipoPlaca === "ALUGA-SE" ? "#2563eb" : "#cbd5e1",
                  background: tipoPlaca === "ALUGA-SE" ? "#dbeafe" : "#ffffff",
                  color: tipoPlaca === "ALUGA-SE" ? "#2563eb" : "#475569",
                  cursor: "pointer",
                }}
              >
                ALUGA-SE
              </button>
            </div>

            {/* CORPO DO MODAL */}
            <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              {/* MODO 1: VISUALIZAÇÃO DA PLACA EM 3D */}
              {modoVisualizacao === "3d" && (
                <div
                  style={{
                    background: "radial-gradient(circle at 50% 30%, #f8fafc 0%, #e2e8f0 100%)",
                    border: "2px solid #cbd5e1",
                    borderRadius: "14px",
                    padding: "20px 16px 26px 16px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    position: "relative",
                    overflow: "hidden",
                    perspective: "800px",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      left: "14px",
                      display: "flex",
                      alignItems: "center",
                      gap: "5px",
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#047857",
                    }}
                  >
                    <Sparkles size={13} />
                    <span>MOCKUP TRIDIMENSIONAL (3D)</span>
                  </div>

                  {/* PLACA ISOMÉTRICA 3D */}
                  <div
                    style={{
                      marginTop: "16px",
                      width: "320px",
                      background: "#ffffff",
                      border: "4px solid #062b19",
                      borderRadius: "10px",
                      padding: "12px",
                      transform: "rotateY(-15deg) rotateX(8deg)",
                      boxShadow: "16px 24px 30px rgba(0, 0, 0, 0.22)",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      textAlign: "center",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        borderBottom: "2px solid #062b19",
                        paddingBottom: "4px",
                      }}
                    >
                      <div style={{ textAlign: "left" }}>
                        <div style={{ fontSize: "13px", fontWeight: 900, color: "#062b19", lineHeight: 1 }}>
                          GUIMARÃES
                        </div>
                        <div style={{ fontSize: "8px", fontWeight: 700, color: "#059669" }}>Imóveis & Construtora</div>
                      </div>
                      <div
                        style={{
                          background: "#062b19",
                          color: "#ffffff",
                          fontSize: "9px",
                          fontWeight: 800,
                          padding: "2px 5px",
                          borderRadius: "4px",
                        }}
                      >
                        CRECI J 6949
                      </div>
                    </div>

                    <div
                      style={{
                        background: tipoPlaca === "VENDE-SE" ? "#dc2626" : "#2563eb",
                        color: "#ffffff",
                        fontSize: "24px",
                        fontWeight: 950,
                        letterSpacing: "2px",
                        padding: "6px",
                        borderRadius: "6px",
                        margin: "6px 0",
                      }}
                    >
                      {tipoPlaca}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1.7fr 1fr",
                        gap: "8px",
                        alignItems: "center",
                        textAlign: "left",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            fontSize: "10px",
                            fontWeight: 900,
                            background: "#062b19",
                            color: "#ffffff",
                            display: "inline-block",
                            padding: "2px 6px",
                            borderRadius: "8px",
                          }}
                        >
                          CÓD: {imovel.codigo}
                        </div>
                        <div
                          style={{
                            fontSize: "11px",
                            fontWeight: 800,
                            color: "#1e293b",
                            margin: "3px 0 1px 0",
                            lineHeight: 1.1,
                          }}
                        >
                          {imovel.titulo}
                        </div>
                        <div style={{ fontSize: "9px", fontWeight: 700, color: "#059669" }}>
                          {imovel.bairro ?? "Tangará da Serra"}
                        </div>
                      </div>
                      <div
                        style={{
                          border: "1.5px solid #062b19",
                          borderRadius: "6px",
                          padding: "3px",
                          background: "#ffffff",
                          textAlign: "center",
                        }}
                      >
                        {dataUrl ? (
                          <img
                            src={dataUrl}
                            alt="QR Code"
                            style={{ width: "65px", height: "65px", display: "block" }}
                          />
                        ) : (
                          <div style={{ width: "65px", height: "65px", fontSize: "8px" }}>QR</div>
                        )}
                        <span style={{ fontSize: "7px", fontWeight: 800, color: "#062b19", display: "block" }}>
                          📷 ESCANEIE
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        borderTop: "2px solid #062b19",
                        paddingTop: "4px",
                        marginTop: "4px",
                        fontSize: "9px",
                        fontWeight: 800,
                        color: "#062b19",
                        display: "flex",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>(65) 3325-1310</span>
                      <span>guimaraes.kytto.com.br</span>
                    </div>
                  </div>

                  <div
                    style={{
                      width: "280px",
                      height: "14px",
                      background: "radial-gradient(ellipse at center, rgba(0,0,0,0.3) 0%, transparent 70%)",
                      borderRadius: "50%",
                      marginTop: "12px",
                    }}
                  />
                  <span style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                    Visualização tridimensional realista para validação visual e aprovação com o proprietário
                  </span>
                </div>
              )}

              {/* MODO 2: CARTAZ OU GRÁFICA PREVIEW */}
              {modoVisualizacao !== "3d" && (
                <div
                  style={{
                    background: "linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%)",
                    border: "2px solid #10b981",
                    borderRadius: "14px",
                    padding: "16px",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    boxShadow: "0 4px 12px rgba(224, 83, 26, 0.08)",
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
                      Guimarães Construtora · Kytto Gestão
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
                      fontSize: "15px",
                      fontWeight: 800,
                      color: "#062b19",
                      marginBottom: "4px",
                    }}
                  >
                    {modoVisualizacao === "grafica"
                      ? `Placa Gráfica Oficial (${tipoPlaca}) — 60x40 cm A3`
                      : "Cartaz Vídeo Tour com Som para Vitrine A4"}
                  </div>

                  <button
                    type="button"
                    onClick={abrirTourDireto}
                    title="Clique para testar e abrir o tour agora no navegador"
                    style={{
                      padding: "10px",
                      background: "#ffffff",
                      borderRadius: "12px",
                      border: "2px solid #062b19",
                      boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                      margin: "8px 0",
                      cursor: "pointer",
                    }}
                  >
                    {gerando || !dataUrl ? (
                      <div
                        style={{
                          width: "160px",
                          height: "160px",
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
                        style={{ width: "160px", height: "160px", display: "block" }}
                      />
                    )}
                  </button>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      fontSize: "11px",
                      color: "#062b19",
                      fontWeight: 700,
                    }}
                  >
                    <Smartphone size={13} color="#059669" />
                    <span>Aponte a câmera do celular ou clique para testar</span>
                  </div>
                </div>
              )}

              {/* LINK DIRETO */}
              <div
                style={{
                  padding: "6px 10px",
                  background: "#f1f5f9",
                  borderRadius: "8px",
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
                    padding: "3px 8px",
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

              {/* BOTÕES DE IMPRESSÃO */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => imprimirPlaca3D(tipoPlaca)}
                  style={{
                    padding: "11px 14px",
                    background: "linear-gradient(135deg, #062b19 0%, #0d4a2d 100%)",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    boxShadow: "0 2px 6px rgba(6, 43, 25, 0.3)",
                  }}
                >
                  <Box size={16} />
                  <span>Imprimir Placa em 3D</span>
                </button>

                <button
                  type="button"
                  onClick={() => imprimirPlacaGrafica(tipoPlaca)}
                  style={{
                    padding: "11px 14px",
                    background: "#0284c7",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: 700,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    boxShadow: "0 2px 6px rgba(2, 132, 199, 0.3)",
                  }}
                >
                  <Printer size={16} />
                  <span>Imprimir Placa Gráfica A3</span>
                </button>
              </div>

              {/* DEMAIS AÇÕES: CARTAZ A4, DOWNLOAD PNG E WHATSAPP */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px" }}>
                <button
                  type="button"
                  onClick={imprimirCartaz}
                  style={{
                    padding: "8px 10px",
                    background: "#ffffff",
                    color: "#0f172a",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontWeight: 600,
                    fontSize: "11px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <FileText size={13} />
                  <span>Cartaz A4</span>
                </button>

                <button
                  type="button"
                  onClick={baixarPng}
                  style={{
                    padding: "8px 10px",
                    background: "#ffffff",
                    color: "#0f172a",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    fontWeight: 600,
                    fontSize: "11px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <Download size={13} />
                  <span>Baixar QR (PNG)</span>
                </button>

                <button
                  type="button"
                  onClick={compartilharWhatsApp}
                  style={{
                    padding: "8px 10px",
                    background: "#25d366",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "6px",
                    fontWeight: 700,
                    fontSize: "11px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                  }}
                >
                  <MessageCircle size={13} />
                  <span>WhatsApp</span>
                </button>
              </div>

              {/* BOTÃO ASSISTIR AO TOUR */}
              <button
                type="button"
                onClick={abrirTourDireto}
                style={{
                  padding: "10px 16px",
                  background: "linear-gradient(135deg, #059669 0%, #047857 100%)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Play size={15} fill="#ffffff" />
                <span>Assistir ao Vídeo Tour com Som Agora</span>
                <ExternalLink size={14} />
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )
    : null;
}
