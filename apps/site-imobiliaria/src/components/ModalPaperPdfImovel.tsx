import {
  Bath,
  Bed,
  Car,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  MapPin,
  Maximize2,
  MessageCircle,
  Printer,
  Sparkles,
  X,
} from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ImovelAdmin } from "../lib/api";
import { precos, TIPOS } from "../lib/formato";
import { useSite } from "../lib/marca";

interface Props {
  imovel: ImovelAdmin;
  aoFechar: () => void;
}

export function ModalPaperPdfImovel({ imovel, aoFechar }: Props) {
  const site = useSite();
  const [copiado, setCopiado] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [telefoneCliente, setTelefoneCliente] = useState<string>("");
  const folhaRef = useRef<HTMLDivElement>(null);

  // Identificação da marca Gama Patrimonial / Domus vs Padrão
  const isGama =
    typeof window !== "undefined" &&
    (window.location.hostname.includes("gamapatrimonial") ||
      window.location.hostname.includes("gama") ||
      site.chave === "domus" ||
      site.marca.nome.toLowerCase().includes("gama"));

  const isGuimaraes =
    !isGama &&
    (site.chave === "guimaraes" ||
      site.marca.nome.toLowerCase().includes("guimar") ||
      (typeof window !== "undefined" &&
        (window.location.hostname.includes("guimaraes") || window.location.hostname.includes("srguimaraes"))));

  const nomeMarca = isGama ? "Gama Patrimonial" : site.marca.nome;
  const sloganMarca = isGama ? "Decisões que viram patrimônio" : site.marca.slogan;
  const logoUrl =
    (isGuimaraes ? "/marcas/guimaraes/logo.svg" : isGama ? "/marcas/gama/logo.svg" : site.marca.logoUrl) || undefined;
  const _logoBrancoUrl = (isGama ? "/marcas/gama/logo-branco.svg" : site.marca.logoClaroUrl) || undefined;
  const _corPrimaria = isGama ? "#121212" : site.marca.cores.primaria;
  const _corDestaque = isGama ? "#C6A15B" : site.marca.cores.destaque;

  const origem =
    typeof window !== "undefined"
      ? window.location.origin
      : isGuimaraes
        ? "https://srguimaraes.com.br"
        : isGama
          ? "https://gamapatrimonial.com.br"
          : "https://guimaraes.kytto.com.br";

  const codLimpo = (imovel.codigo.match(/[a-zA-Z]{2}\d{2,6}/i)?.[0] || imovel.codigo).toLowerCase().trim();
  const urlImovel = `${origem}/imoveis/${imovel.slug || codLimpo}`;

  // Formatação de valores monetários
  const formatarDinheiro = (val?: number | null) => {
    if (!val || Number.isNaN(val)) return null;
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const hoje = new Date().toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  // Geração do QR Code do imóvel
  useEffect(() => {
    let ativo = true;
    QRCode.toDataURL(urlImovel, {
      width: 400,
      margin: 1,
      color: {
        dark: "#121212",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((url: string) => {
        if (ativo) setQrDataUrl(url);
      })
      .catch(() => {
        if (ativo) {
          setQrDataUrl(
            `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(urlImovel)}`,
          );
        }
      });

    return () => {
      ativo = false;
    };
  }, [urlImovel]);

  // Mensagem estruturada para envio via WhatsApp
  const montarTextoWhatsApp = () => {
    const precosLista: string[] = [];
    if (imovel.precoVenda) precosLista.push(`Venda: ${formatarDinheiro(imovel.precoVenda)}`);
    if (imovel.precoAluguel) precosLista.push(`Aluguel: ${formatarDinheiro(imovel.precoAluguel)}/mês`);
    const precoTxt =
      precosLista.join(" · ") ||
      precos(imovel)
        .map((p) => p.valor)
        .join(" · ") ||
      "Sob consulta";

    const specs: string[] = [];
    if (imovel.quartos)
      specs.push(
        `🛏️ ${imovel.quartos} quartos${imovel.suites ? ` (${imovel.suites} suíte${imovel.suites > 1 ? "s" : ""})` : ""}`,
      );
    if (imovel.banheiros) specs.push(`🚿 ${imovel.banheiros} banheiros`);
    if (imovel.vagas) specs.push(`🚗 ${imovel.vagas} vagas`);
    if (imovel.areaConstruida) specs.push(`📐 ${imovel.areaConstruida} m² construídos`);
    if (imovel.areaTerreno) specs.push(`📏 ${imovel.areaTerreno} m² de terreno`);

    const difs = (imovel.caracteristicas || [])
      .slice(0, 5)
      .map((c) => `• ${c}`)
      .join("\n");

    return (
      `*${imovel.titulo}*\n` +
      `🏷️ *Código:* ${imovel.codigo} · ${TIPOS[imovel.tipo] || imovel.tipo}\n` +
      `📍 *Localização:* ${imovel.bairro}${imovel.cidade ? `, ${imovel.cidade}` : ""} - ${imovel.uf || "MT"}\n` +
      `💰 *Valor:* ${precoTxt}\n\n` +
      `✨ *Destaques do Imóvel:*\n` +
      specs.join("\n") +
      "\n" +
      (difs ? `\n*Diferenciais:*\n${difs}\n` : "") +
      `\n📄 *Acesse a Ficha Completa, Fotos & Tour Online:*\n${urlImovel}\n\n` +
      `_${nomeMarca} · ${sloganMarca}_`
    );
  };

  const copiarTextoWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(montarTextoWhatsApp());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      // fallback
    }
  };

  const enviarWhatsApp = () => {
    const texto = encodeURIComponent(montarTextoWhatsApp());
    const tel = telefoneCliente.replace(/\D/g, "");
    const url = tel ? `https://wa.me/55${tel}?text=${texto}` : `https://wa.me/?text=${texto}`;
    window.open(url, "_blank");
  };

  const handlePrint = () => {
    window.print();
  };

  const fotos = imovel.fotos || [];
  const fotoPrincipal = fotos[0]?.url;
  const fotosSecundarias = fotos.slice(1, 4);

  const precosFormatados = precos(imovel);

  const conteudo = (
    <div
      className="paper-pdf-modal-backdrop"
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.78)",
        backdropFilter: "blur(6px)",
        zIndex: 999999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        padding: "16px",
        overflowY: "auto",
      }}
    >
      {/* Barra de Ações Superior (Oculta na impressão do PDF) */}
      <div
        className="paper-barra-acoes no-print"
        style={{
          width: "100%",
          maxWidth: "840px",
          background: "#ffffff",
          borderRadius: "14px",
          padding: "14px 20px",
          marginBottom: "16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.2)",
          position: "sticky",
          top: "8px",
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "8px",
              background: "#121212",
              color: "#C6A15B",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <FileText size={22} />
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 800, color: "#0f172a" }}>
              Paper em PDF · {imovel.codigo}
            </h3>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Lâmina executiva A4 otimizada para download em PDF e envio no WhatsApp
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Campo rápido para telefone do cliente no WhatsApp */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
            <input
              type="text"
              placeholder="WhatsApp do cliente (DDD+número)"
              value={telefoneCliente}
              onChange={(e) => setTelefoneCliente(e.target.value)}
              style={{
                padding: "7px 10px",
                fontSize: "12px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                width: "210px",
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={enviarWhatsApp}
              title="Abrir WhatsApp com texto formatado do imóvel"
              style={{
                padding: "7px 12px",
                background: "#25D366",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                boxShadow: "0 2px 4px rgba(37, 211, 102, 0.25)",
              }}
            >
              <MessageCircle size={15} /> WhatsApp
            </button>
          </div>

          <button
            type="button"
            onClick={copiarTextoWhatsApp}
            title="Copiar texto estruturado para área de transferência"
            style={{
              padding: "7px 12px",
              background: copiado ? "#ecfdf5" : "#f1f5f9",
              color: copiado ? "#059669" : "#334155",
              border: `1px solid ${copiado ? "#a7f3d0" : "#cbd5e1"}`,
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            {copiado ? <Check size={14} /> : <Copy size={14} />}
            {copiado ? "Copiado!" : "Copiar Texto"}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            title="Imprimir ou Salvar como PDF em página única A4"
            style={{
              padding: "7px 14px",
              background: "#0f172a",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 4px rgba(15, 23, 42, 0.2)",
            }}
          >
            <Printer size={15} /> Baixar PDF / Imprimir
          </button>

          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            style={{
              padding: "6px",
              background: "#f1f5f9",
              border: "none",
              borderRadius: "8px",
              cursor: "pointer",
              color: "#64748b",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginLeft: "4px",
            }}
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Folha do Paper Executivo A4 */}
      <article
        ref={folhaRef}
        className="paper-folha-a4"
        style={{
          width: "100%",
          maxWidth: "840px",
          background: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
          padding: "32px 36px",
          boxSizing: "border-box",
          position: "relative",
          marginBottom: "32px",
          color: "#1e293b",
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        }}
      >
        {/* Cabeçalho do Paper com Marca e Selo */}
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "2px solid #121212",
            paddingBottom: "18px",
            marginBottom: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <img
              src={logoUrl}
              alt={nomeMarca}
              style={{
                height: "46px",
                maxWidth: "160px",
                objectFit: "contain",
              }}
              onError={(e) => {
                // Fallback elegante caso a imagem svg falhe
                (e.currentTarget as HTMLElement).style.display = "none";
              }}
            />
            <div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 900,
                  letterSpacing: "-0.5px",
                  color: "#121212",
                  textTransform: "uppercase",
                  lineHeight: 1.1,
                }}
              >
                {nomeMarca}
              </div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "#C6A15B",
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  marginTop: "3px",
                }}
              >
                {sloganMarca}
              </div>
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <div
              style={{
                background: "#121212",
                color: "#C6A15B",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.5px",
                display: "inline-block",
              }}
            >
              REF: {imovel.codigo}
            </div>
            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
              Emitido em {hoje} · Ficha Oficial
            </div>
          </div>
        </header>

        {/* Título, Localização e Preço em Destaque */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "16px",
            marginBottom: "18px",
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#f1f5f9",
                color: "#475569",
                fontSize: "11px",
                fontWeight: 700,
                padding: "2px 8px",
                borderRadius: "4px",
                textTransform: "uppercase",
                marginBottom: "6px",
              }}
            >
              {TIPOS[imovel.tipo] || imovel.tipo}
              {imovel.nomeCondominio ? ` · Condomínio ${imovel.nomeCondominio}` : ""}
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: "22px",
                fontWeight: 800,
                color: "#0f172a",
                lineHeight: 1.25,
              }}
            >
              {imovel.titulo}
            </h1>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "13px",
                color: "#64748b",
                marginTop: "4px",
              }}
            >
              <MapPin size={14} color="#C6A15B" />
              <span>
                {imovel.bairro}
                {imovel.cidade ? `, ${imovel.cidade}` : ""} - {imovel.uf || "MT"}
              </span>
            </div>
          </div>

          <div
            style={{
              background: "#fafafa",
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "10px 16px",
              textAlign: "right",
              minWidth: "190px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
              Valor de Apresentação
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 900,
                color: "#047857",
                letterSpacing: "-0.5px",
                marginTop: "2px",
              }}
            >
              {precosFormatados.map((p) => p.valor).join(" · ") || "Sob consulta"}
            </div>
            {(imovel.valorCondominio || imovel.iptuAnual) && (
              <div style={{ fontSize: "10px", color: "#64748b", marginTop: "3px" }}>
                {imovel.valorCondominio ? `Cond.: ${formatarDinheiro(imovel.valorCondominio)} ` : ""}
                {imovel.iptuAnual ? `· IPTU: ${formatarDinheiro(imovel.iptuAnual)}` : ""}
              </div>
            )}
          </div>
        </div>

        {/* Galeria Fotográfica do Imóvel */}
        {fotoPrincipal && (
          <div style={{ marginBottom: "18px" }}>
            <div
              style={{
                width: "100%",
                height: "230px",
                borderRadius: "10px",
                overflow: "hidden",
                border: "1px solid #e2e8f0",
                background: "#f1f5f9",
              }}
            >
              <img
                src={fotoPrincipal}
                alt={imovel.titulo}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  display: "block",
                }}
              />
            </div>

            {fotosSecundarias.length > 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${fotosSecundarias.length}, 1fr)`,
                  gap: "8px",
                  marginTop: "8px",
                }}
              >
                {fotosSecundarias.map((f, idx) => (
                  <div
                    key={f.url || idx}
                    style={{
                      height: "82px",
                      borderRadius: "6px",
                      overflow: "hidden",
                      border: "1px solid #e2e8f0",
                      background: "#f1f5f9",
                    }}
                  >
                    <img
                      src={f.url}
                      alt={f.legenda || `Foto ${idx + 2}`}
                      style={{
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        display: "block",
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Grade de Especificações & Números-Chave */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: "10px",
            marginBottom: "18px",
          }}
        >
          {imovel.quartos !== undefined && imovel.quartos !== null && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Bed size={20} color="#C6A15B" />
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Quartos
                </div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                  {imovel.quartos} {imovel.quartos > 1 ? "quartos" : "quarto"}
                  {imovel.suites ? ` (${imovel.suites} suíte)` : ""}
                </div>
              </div>
            </div>
          )}

          {imovel.banheiros !== undefined && imovel.banheiros !== null && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Bath size={20} color="#C6A15B" />
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Banheiros
                </div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                  {imovel.banheiros} {imovel.banheiros > 1 ? "banheiros" : "banheiro"}
                </div>
              </div>
            </div>
          )}

          {imovel.vagas !== undefined && imovel.vagas !== null && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Car size={20} color="#C6A15B" />
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Garagem
                </div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>
                  {imovel.vagas} {imovel.vagas > 1 ? "vagas" : "vaga"}
                </div>
              </div>
            </div>
          )}

          {imovel.areaConstruida ? (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Maximize2 size={18} color="#C6A15B" />
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Área Construída
                </div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{imovel.areaConstruida} m²</div>
              </div>
            </div>
          ) : null}

          {imovel.areaTerreno ? (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px 12px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <Maximize2 size={18} color="#C6A15B" />
              <div>
                <div style={{ fontSize: "10px", color: "#64748b", textTransform: "uppercase", fontWeight: 700 }}>
                  Área do Terreno
                </div>
                <div style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a" }}>{imovel.areaTerreno} m²</div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Diferenciais e Comodidades */}
        {imovel.caracteristicas && imovel.caracteristicas.length > 0 && (
          <div style={{ marginBottom: "16px" }}>
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#475569",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "6px",
              }}
            >
              Diferenciais & Infraestrutura
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {imovel.caracteristicas.map((c) => (
                <span
                  key={c}
                  style={{
                    background: "#ecfdf5",
                    color: "#065f46",
                    border: "1px solid #a7f3d0",
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <CheckCircle2 size={11} color="#059669" />
                  {c}
                </span>
              ))}
              {imovel.aceitaFinanciamento && (
                <span
                  style={{
                    background: "#eff6ff",
                    color: "#1e40af",
                    border: "1px solid #bfdbfe",
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <CheckCircle2 size={11} color="#2563eb" /> Aceita Financiamento
                </span>
              )}
              {imovel.aceitaPermuta && (
                <span
                  style={{
                    background: "#fef3c7",
                    color: "#92400e",
                    border: "1px solid #fde68a",
                    fontSize: "11px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "6px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <CheckCircle2 size={11} color="#d97706" /> Aceita Permuta
                </span>
              )}
            </div>
          </div>
        )}

        {/* Resumo Executivo / Descrição */}
        {imovel.descricao && (
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "12px 14px",
              marginBottom: "18px",
            }}
          >
            <div
              style={{
                fontSize: "11px",
                fontWeight: 700,
                color: "#475569",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "4px",
              }}
            >
              Descrição do Imóvel
            </div>
            <p
              style={{
                margin: 0,
                fontSize: "12px",
                color: "#334155",
                lineHeight: 1.5,
                whiteSpace: "pre-line",
              }}
            >
              {imovel.descricao.length > 360 ? `${imovel.descricao.slice(0, 360)}...` : imovel.descricao}
            </p>
          </div>
        )}

        {/* Bloco de Acesso Online e QR Code */}
        <div
          style={{
            background: "#121212",
            color: "#ffffff",
            borderRadius: "10px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            marginBottom: "18px",
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#C6A15B",
                fontWeight: 700,
                fontSize: "12px",
              }}
            >
              <Sparkles size={14} /> TOUR VIRTUAL & ANÚNCIO ONLINE
            </div>
            <div style={{ fontSize: "13px", fontWeight: 600, marginTop: "2px", color: "#f8fafc" }}>
              Acesse fotos em alta resolução, tour interativo e agende sua visita
            </div>
            <div style={{ fontSize: "11px", color: "#94a3b8", marginTop: "4px", wordBreak: "break-all" }}>
              {urlImovel}
            </div>
          </div>

          {qrDataUrl && (
            <div
              style={{
                background: "#ffffff",
                padding: "6px",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                flexShrink: 0,
              }}
            >
              <img
                src={qrDataUrl}
                alt="QR Code do Imóvel"
                style={{ width: "80px", height: "80px", display: "block" }}
              />
              <span style={{ fontSize: "8px", fontWeight: 800, color: "#121212", marginTop: "2px" }}>ESCANEAR</span>
            </div>
          )}
        </div>

        {/* Rodapé Institucional do Paper */}
        <footer
          style={{
            borderTop: "1px solid #e2e8f0",
            paddingTop: "12px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "11px",
            color: "#64748b",
          }}
        >
          <div>
            <strong>{nomeMarca}</strong> · {sloganMarca}
            {site.marca.creci ? ` · ${site.marca.creci}` : ""}
            <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "2px" }}>
              Documento comercial confidencial. Valores sujeitos a alteração sem aviso prévio.
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            {site.contatos.whatsappVendas && (
              <div>
                WhatsApp: <strong>{site.contatos.whatsappVendas}</strong>
              </div>
            )}
            {site.contatos.email && <div>E-mail: {site.contatos.email}</div>}
          </div>
        </footer>
      </article>

      {/* Regras de Estilo para Impressão do PDF */}
      <style>{`
        @media print {
          /* Oculta tudo que está fora do modal */
          body * {
            visibility: hidden !important;
          }
          
          /* Torna visível apenas o paper e seus elementos */
          .paper-pdf-modal-backdrop,
          .paper-folha-a4,
          .paper-folha-a4 * {
            visibility: visible !important;
          }

          .paper-pdf-modal-backdrop {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            background: #ffffff !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
            backdrop-filter: none !important;
          }

          .paper-barra-acoes,
          .no-print {
            display: none !important;
          }

          .paper-folha-a4 {
            box-shadow: none !important;
            border-radius: 0 !important;
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 10mm 12mm !important;
            box-sizing: border-box !important;
            page-break-inside: avoid !important;
          }

          @page {
            size: A4 portrait;
            margin: 0;
          }
        }
      `}</style>
    </div>
  );

  if (typeof document === "undefined") {
    return conteudo;
  }

  return createPortal(conteudo, document.body);
}
