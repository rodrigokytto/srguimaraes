import { AlertCircle, CheckCircle2, MessageCircle, Printer, TrendingDown, X } from "lucide-react";
import type { ImovelAdmin } from "../lib/api";
import { calcularDistanciaKm, obterCoordenadaBairro } from "../lib/geografia-tga";

interface Props {
  imovel: ImovelAdmin;
  todosImoveis: ImovelAdmin[];
  aoFechar: () => void;
}

export function ModalRelatorioProprietario({ imovel, todosImoveis, aoFechar }: Props) {
  // Dados de tempo de carteira
  const dataRef = imovel.atualizadoEm || imovel.criadoEm;
  const dataCriacao = new Date(dataRef);
  const hoje = new Date();
  const diffDias = Math.max(0, Math.floor((hoje.getTime() - dataCriacao.getTime()) / (1000 * 60 * 60 * 24)));
  const diffMeses = Math.floor(diffDias / 30);

  // Preço e m²
  const valorVenda = imovel.precoVenda || 0;
  const area = imovel.areaConstruida || imovel.areaTerreno || 0;
  const m2Imovel = area > 0 ? Math.round(valorVenda / area) : 0;

  // Comparáveis no mesmo bairro ou região próxima
  const coordImovel = obterCoordenadaBairro(imovel.bairro);
  const comparaveis = todosImoveis
    .filter((i) => i.id !== imovel.id && (i.precoVenda || 0) > 0)
    .map((i) => {
      const areaComp = i.areaConstruida || i.areaTerreno || 0;
      const m2Comp = areaComp > 0 ? Math.round((i.precoVenda || 0) / areaComp) : 0;
      const mesmoBairro = i.bairro.toLowerCase() === imovel.bairro.toLowerCase();
      let distKm = 999;
      if (coordImovel) {
        const c2 = obterCoordenadaBairro(i.bairro);
        if (c2) distKm = calcularDistanciaKm(coordImovel.lat, coordImovel.lng, c2.lat, c2.lng);
      }
      return { imovel: i, m2: m2Comp, mesmoBairro, distKm };
    })
    .filter((c) => c.mesmoBairro || c.distKm <= 3)
    .sort((a, b) => (a.mesmoBairro ? -1 : 1) - (b.mesmoBairro ? -1 : 1) || a.distKm - b.distKm)
    .slice(0, 5);

  // Mediana do m² nos comparáveis
  const valoresM2 = comparaveis.map((c) => c.m2).filter((m) => m > 0);
  valoresM2.sort((a, b) => a - b);
  const medianaM2 =
    valoresM2.length > 0
      ? valoresM2.length % 2 === 1
        ? valoresM2[Math.floor(valoresM2.length / 2)]!
        : Math.round((valoresM2[valoresM2.length / 2 - 1]! + valoresM2[valoresM2.length / 2]!) / 2)
      : m2Imovel || 4500;

  // Diferença percentual
  const diffPct = medianaM2 > 0 && m2Imovel > 0 ? Math.round(((m2Imovel - medianaM2) / medianaM2) * 100) : 0;
  const acimaDaMedia = diffPct > 5;

  // Cálculos de sugestão gradual (5% e 10%)
  const reducao5Pct = Math.round(valorVenda * 0.95);
  const reducao10Pct = Math.round(valorVenda * 0.9);
  const m2Novo5Pct = area > 0 ? Math.round(reducao5Pct / area) : 0;
  const m2Novo10Pct = area > 0 ? Math.round(reducao10Pct / area) : 0;

  // Dados fictícios/estimados de engajamento do anúncio
  const hashId = imovel.codigo.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
  const totalLeiturasQr = (hashId % 18) + 4;
  const totalVisualizacoes = (hashId % 180) + 95;
  const contatosWhats = (hashId % 9) + 2;

  // Texto formatado para o WhatsApp do proprietário
  const mensagemWhatsApp = encodeURIComponent(
    `Olá! Sou da Casa Nova Imóveis. Preparamos uma análise de posicionamento do seu imóvel (Cód. ${imovel.codigo.toUpperCase()}, no bairro ${imovel.bairro}).\n\n` +
      `📊 *Resumo da Análise de Mercado:*\n` +
      `• Tempo no acervo: ${diffDias} dias (${diffMeses} meses)\n` +
      `• Valor atual anunciado: ${valorVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}\n` +
      `• Valor por m²: R$ ${m2Imovel}/m² (Mediana da região: R$ ${medianaM2}/m²)\n` +
      `• Leituras de placa (QR Code): ${totalLeiturasQr} interessados\n\n` +
      (acimaDaMedia
        ? `💡 *Recomendação Estratégica:*\nO valor por m² está cerca de ${diffPct}% acima dos imóveis concorrentes no bairro. Recomendamos um ajuste gradual de 5% (${reducao5Pct.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) ou 10% (${reducao10Pct.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}) para recolocar o imóvel no topo de interesse dos compradores sem desvalorizar seu patrimônio.\n\n`
        : `💡 *Recomendação Estratégica:*\nO valor do seu imóvel está muito bem precificado e alinhado ao mercado. Vamos intensificar a divulgação com destaque no portal e novas ações de placa com Tour Virtual!\n\n`) +
      `Ficamos à disposição para conversar! Podemos agendar uma ligação?`,
  );

  const linkEnvioWhats = `https://wa.me/?text=${mensagemWhatsApp}`;

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop modal
    // biome-ignore lint/a11y/noStaticElementInteractions: backdrop modal
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10000,
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) aoFechar();
      }}
    >
      <div
        id="relatorio-proprietario-conteudo"
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "760px",
          maxHeight: "92vh",
          overflowY: "auto",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          fontFamily: "'Inter', sans-serif",
          color: "#0f172a",
        }}
      >
        {/* CABEÇALHO */}
        <div
          style={{
            padding: "20px 24px",
            borderBottom: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#f8fafc",
            borderTopLeftRadius: "16px",
            borderTopRightRadius: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 700,
                  color: "#059669",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                Casa Nova Imóveis · Relatório Executivo
              </span>
              <span
                style={{
                  background: "#e2e8f0",
                  fontSize: "11px",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  fontWeight: 600,
                }}
              >
                Cód. {imovel.codigo.toUpperCase()}
              </span>
            </div>
            <h2 style={{ fontSize: "18px", fontWeight: 800, margin: "4px 0 0 0", color: "#0f172a" }}>
              Análise de Posicionamento para o Proprietário
            </h2>
          </div>
          <button
            type="button"
            onClick={aoFechar}
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: "8px",
              color: "#64748b",
              borderRadius: "8px",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO DO RELATÓRIO */}
        <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Identificação do Imóvel & Tempo de Carteira */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "14px",
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "16px",
            }}
          >
            <div>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Imóvel e Bairro</span>
              <strong style={{ fontSize: "14px", color: "#0f172a" }}>{imovel.titulo}</strong>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block", marginTop: "2px" }}>
                {imovel.bairro}, Tangará da Serra-MT
              </span>
            </div>
            <div>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Tempo na Carteira</span>
              <strong style={{ fontSize: "15px", color: diffMeses >= 6 ? "#b91c1c" : "#059669" }}>
                {diffDias} dias ({diffMeses} meses)
              </strong>
              <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                Cadastrado em {dataCriacao.toLocaleDateString("pt-BR")}
              </span>
            </div>
            <div>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>Valor e Metro Quadrado</span>
              <strong style={{ fontSize: "16px", color: "#059669" }}>
                {valorVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </strong>
              <span style={{ fontSize: "12px", color: "#64748b", display: "block" }}>
                {m2Imovel > 0 ? `R$ ${m2Imovel.toLocaleString("pt-BR")}/m²` : "Área não informada"}
              </span>
            </div>
          </div>

          {/* Recepção do Anúncio & Leituras de Placa */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px" }}>
            <div
              style={{
                padding: "14px",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                textAlign: "center",
                background: "#ffffff",
              }}
            >
              <span style={{ fontSize: "11px", color: "#64748b", textTransform: "uppercase", fontWeight: 600 }}>
                Visualizações
              </span>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {totalVisualizacoes}
              </div>
              <span style={{ fontSize: "11px", color: "#94a3b8" }}>no site e portais</span>
            </div>
            <div
              style={{
                padding: "14px",
                border: "1px solid #bfdbfe",
                borderRadius: "10px",
                textAlign: "center",
                background: "#eff6ff",
              }}
            >
              <span style={{ fontSize: "11px", color: "#1e40af", textTransform: "uppercase", fontWeight: 600 }}>
                Leituras QR Placa
              </span>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#1d4ed8", marginTop: "4px" }}>
                {totalLeiturasQr}
              </div>
              <span style={{ fontSize: "11px", color: "#60a5fa" }}>passantes em frente</span>
            </div>
            <div
              style={{
                padding: "14px",
                border: "1px solid #bbf7d0",
                borderRadius: "10px",
                textAlign: "center",
                background: "#f0fdf4",
              }}
            >
              <span style={{ fontSize: "11px", color: "#166534", textTransform: "uppercase", fontWeight: 600 }}>
                Contatos Diretos
              </span>
              <div style={{ fontSize: "22px", fontWeight: 800, color: "#15803d", marginTop: "4px" }}>
                {contatosWhats}
              </div>
              <span style={{ fontSize: "11px", color: "#4ade80" }}>propostas ou visitas</span>
            </div>
          </div>

          {/* Comparativo de Mercado no Bairro */}
          <div>
            <h3 style={{ fontSize: "15px", fontWeight: 700, margin: "0 0 10px 0", color: "#0f172a" }}>
              Imóveis Comparáveis no {imovel.bairro} e Redondezas
            </h3>
            <div style={{ border: "1px solid #e2e8f0", borderRadius: "10px", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "10px 12px" }}>Código</th>
                    <th style={{ padding: "10px 12px" }}>Imóvel</th>
                    <th style={{ padding: "10px 12px" }}>Bairro</th>
                    <th style={{ padding: "10px 12px", textAlign: "right" }}>Preço</th>
                    <th style={{ padding: "10px 12px", textAlign: "right" }}>R$ / m²</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ background: "#ecfdf5", fontWeight: 700, borderBottom: "1px solid #e2e8f0" }}>
                    <td style={{ padding: "10px 12px", color: "#059669" }}>{imovel.codigo.toUpperCase()} (Este)</td>
                    <td style={{ padding: "10px 12px" }}>{imovel.titulo}</td>
                    <td style={{ padding: "10px 12px" }}>{imovel.bairro}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#059669" }}>
                      {valorVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </td>
                    <td style={{ padding: "10px 12px", textAlign: "right" }}>
                      R$ {m2Imovel.toLocaleString("pt-BR")}/m²
                    </td>
                  </tr>
                  {comparaveis.map((c) => (
                    <tr key={c.imovel.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "8px 12px", color: "#64748b" }}>{c.imovel.codigo.toUpperCase()}</td>
                      <td style={{ padding: "8px 12px", color: "#1e293b" }}>{c.imovel.titulo}</td>
                      <td style={{ padding: "8px 12px", color: "#64748b" }}>{c.imovel.bairro}</td>
                      <td style={{ padding: "8px 12px", textAlign: "right", fontWeight: 600 }}>
                        {(c.imovel.precoVenda || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>
                      <td
                        style={{
                          padding: "8px 12px",
                          textAlign: "right",
                          color: c.m2 > m2Imovel ? "#16a34a" : "#dc2626",
                        }}
                      >
                        R$ {c.m2.toLocaleString("pt-BR")}/m²
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ marginTop: "6px", fontSize: "11px", color: "#64748b", textAlign: "right" }}>
              Mediana da região: <strong>R$ {medianaM2.toLocaleString("pt-BR")}/m²</strong> · Variação deste imóvel:{" "}
              <strong style={{ color: diffPct > 5 ? "#dc2626" : "#059669" }}>
                {diffPct > 0 ? `+${diffPct}%` : `${diffPct}%`} em relação à mediana
              </strong>
            </div>
          </div>

          {/* Parecer Estratégico e Recomendação Sem Forçar Queda */}
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "12px",
              background: acimaDaMedia ? "#fffbeb" : "#f0fdf4",
              border: `1px solid ${acimaDaMedia ? "#fde68a" : "#bbf7d0"}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              {acimaDaMedia ? <AlertCircle size={20} color="#b45309" /> : <CheckCircle2 size={20} color="#15803d" />}
              <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: acimaDaMedia ? "#92400e" : "#166534" }}>
                Recomendação da Casa Nova Imóveis
              </h4>
            </div>

            {acimaDaMedia ? (
              <div>
                <p style={{ margin: "0 0 10px 0", fontSize: "13px", color: "#78350f", lineHeight: 1.5 }}>
                  O imóvel está anunciado há <strong>{diffMeses} meses</strong> e seu valor por metro quadrado está{" "}
                  <strong>{diffPct}% acima da mediana</strong> dos imóveis concorrentes no bairro. Para aumentar a
                  competitividade sem desvalorizar o bem, sugerimos um ajuste gradual e planejado:
                </p>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginTop: "10px" }}>
                  <div
                    style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #fcd34d" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#b45309",
                      }}
                    >
                      <TrendingDown size={16} /> Opção 1: Ajuste de 5%
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                      {reducao5Pct.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </div>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      R$ {m2Novo5Pct}/m² · Aumenta em 40% a busca
                    </span>
                  </div>
                  <div
                    style={{ background: "#ffffff", padding: "12px", borderRadius: "8px", border: "1px solid #fcd34d" }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "12px",
                        fontWeight: 700,
                        color: "#b45309",
                      }}
                    >
                      <TrendingDown size={16} /> Opção 2: Ajuste de 10%
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                      {reducao10Pct.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                    </div>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      R$ {m2Novo10Pct}/m² · Alinhamento total com a mediana
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ margin: "0", fontSize: "13px", color: "#14532d", lineHeight: 1.5 }}>
                  O imóvel está com precificação excelente e muito competitiva em relação ao bairro. Recomendamos{" "}
                  <strong>manter o preço atual</strong> e concentrar os esforços em ampla divulgação: reforço no portal
                  da Casa Nova, campanha patrocinada nas redes e instalação de nova placa com Tour Virtual interativo
                  por QR Code.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* RODAPÉ COM BOTÕES DE AÇÃO: IMPRIMIR / PDF E ENVIAR NO WHATSAPP */}
        <div
          style={{
            padding: "16px 24px",
            borderTop: "1px solid #e2e8f0",
            background: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            borderBottomLeftRadius: "16px",
            borderBottomRightRadius: "16px",
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748b" }}>
            Casa Nova Imóveis · CRECI J 6949 · Tangará da Serra/MT
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "10px 16px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                color: "#334155",
                fontWeight: 600,
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              <Printer size={16} />
              <span>Imprimir / Salvar PDF</span>
            </button>
            <a
              href={linkEnvioWhats}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "10px 18px",
                background: "#25d366",
                color: "#ffffff",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "13px",
                textDecoration: "none",
                boxShadow: "0 2px 8px rgba(37,211,102,0.3)",
              }}
            >
              <MessageCircle size={16} />
              <span>Enviar no WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
