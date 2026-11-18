import {
  Anchor,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Globe,
  HeartPulse,
  Newspaper,
  Plane,
  RefreshCw,
  Send,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

export interface PublicacaoDiarioOficial {
  id: string;
  diario: "DOU" | "DOE-MT" | "DOM-TGA (AMM-MT)";
  edicao: string;
  dataPublicacao: string;
  secao: string;
  pagina: string;
  titulo: string;
  resumo: string;
  linkOficial: string;
}

export interface RegistroInpi {
  numeroProcesso: string;
  marca: string;
  natureza: "Nominativa" | "Mista";
  classeNice: string;
  situacao: "REGISTRADA" | "EM_EXAME";
  dataConcessao: string;
  validade: string;
  titularidade: string;
}

export interface PatrimonioEspecialNacional {
  anacRab: {
    aeronavesRegistradas: number;
    dronesClasse3Certificados: number;
    detalhesDrone?: {
      modelo: string;
      sisantNumero: string;
      finalidade: string;
      validade: string;
    };
  };
  marinhaSisgemb: {
    embarcacoesRegistradas: number;
    detalhesEmbarcacao?: {
      nomeEmbarcacao: string;
      numeroInscricao: string;
      capitaniaOrigem: string;
      tipoUso: string;
      comprimento: string;
    };
  };
  passaportePf: {
    numeroPassaporte: string;
    status: "REGULAR" | "EXPIRADO" | "CANCELADO";
    dataEmissao: string;
    dataValidade: string;
    impedimentoViagemExterior: boolean;
  };
  saudeETrabalho: {
    cadsusCnsNumero: string;
    municipioAtendimento: string;
    pisPasepNumero: string;
    tempoContribuicaoEstavelAnos: number;
    situacaoRaisESocial: string;
  };
}

export interface PainelDiariosOficiaisEPatrimonioNacionalProps {
  cpf: string;
  nomeTitular: string;
  onSincronizarBarramento?: (tipo: string) => void;
}

export const PainelDiariosOficiaisEPatrimonioNacional: React.FC<PainelDiariosOficiaisEPatrimonioNacionalProps> = ({
  cpf,
  nomeTitular,
  onSincronizarBarramento,
}) => {
  const [sincronizando, setSincronizando] = useState(false);
  const [feedback, setFeedback] = useState<{ sucesso: boolean; mensagem: string; trackingId: string } | null>(null);
  const [subAba, setSubAba] = useState<"diarios" | "inpi" | "especial" | "governo">("diarios");

  const publicacoes: PublicacaoDiarioOficial[] = [
    {
      id: "dou-2026-0814",
      diario: "DOU",
      edicao: "Edição 198/2026, Seção 3",
      dataPublicacao: "14/10/2026",
      secao: "Ministério da Agricultura e Pecuária (MAPA)",
      pagina: "pág. 84",
      titulo: "Homologação de Qualificação Técnica em Certificação Agroambiental de Grãos",
      resumo:
        "Registro de responsabilidade técnica e conformidade de rastreabilidade para complexos agroindustriais em Mato Grosso, polo Tangará da Serra.",
      linkOficial: "https://www.in.gov.br/leiturajornal",
    },
    {
      id: "doe-mt-2025-1102",
      diario: "DOE-MT",
      edicao: "Diário Oficial do Estado de MT nº 28.712",
      dataPublicacao: "02/11/2025",
      secao: "SEMA-MT / Conselho Estadual do Meio Ambiente",
      pagina: "pág. 31",
      titulo: "Certificado de Outorga de Recursos Hídricos e Conformidade SIMCAR",
      resumo:
        "Deferimento de outorga preventiva e licença ambiental simplificada para adequação de microbacia na região de Tangará da Serra/MT.",
      linkOficial: "https://www.iomat.mt.gov.br",
    },
    {
      id: "dom-tga-2024-0419",
      diario: "DOM-TGA (AMM-MT)",
      edicao: "Jornal Oficial dos Municípios de MT nº 4.412",
      dataPublicacao: "19/04/2024",
      secao: "Prefeitura Municipal de Tangará da Serra — Secretaria de Obras",
      pagina: "pág. 118",
      titulo: "Aprovação de Alvará de Construção e Habite-se — Residencial Reserva do Parque",
      resumo:
        "Aprovação de projeto hidrossanitário e estrutural de edificação unifamiliar em lote aprovado, sem ônus ou pendências tributárias municipais.",
      linkOficial: "https://diariomunicipal.org/mt/amm",
    },
  ];

  const marcasInpi: RegistroInpi[] = [
    {
      numeroProcesso: "931.849.201",
      marca: "TERRA FORTE ENGENHARIA & CONSULTORIA",
      natureza: "Mista",
      classeNice: "NCL(12) 37 (Construção civil, fiscalização de obras e projetos)",
      situacao: "REGISTRADA",
      dataConcessao: "10/05/2021",
      validade: "10/05/2031 (Vigente por 10 anos)",
      titularidade: nomeTitular,
    },
    {
      numeroProcesso: "934.112.875",
      marca: "AGROSERRA GESTÃO PATRIMONIAL",
      natureza: "Nominativa",
      classeNice: "NCL(12) 36 (Serviços imobiliários, administração e intermediação)",
      situacao: "REGISTRADA",
      dataConcessao: "18/09/2023",
      validade: "18/09/2033 (Vigente)",
      titularidade: nomeTitular,
    },
  ];

  const patrimonioEspecial: PatrimonioEspecialNacional = {
    anacRab: {
      aeronavesRegistradas: 0,
      dronesClasse3Certificados: 1,
      detalhesDrone: {
        modelo: "DJI Matrice 350 RTK (Mapeamento Topográfico e Canteiros)",
        sisantNumero: "PP-9841203",
        finalidade: "Mapeamento aéreo de obras e topografia imobiliária",
        validade: "Regular perante a ANAC / DECEA",
      },
    },
    marinhaSisgemb: {
      embarcacoesRegistradas: 1,
      detalhesEmbarcacao: {
        nomeEmbarcacao: "SERRA AZUL II",
        numeroInscricao: "651-049812-3 (Capitania Fluvial de MT)",
        capitaniaOrigem: "Delegacia Fluvial de Cuiabá / Rio Sepotuba TGA",
        tipoUso: "Lancha Esporte e Recreio (Motor de Popa 150 HP)",
        comprimento: "6,20 metros (Casco de Alumínio Náutico)",
      },
    },
    passaportePf: {
      numeroPassaporte: "FB784912",
      status: "REGULAR",
      dataEmissao: "14/02/2023",
      dataValidade: "13/02/2033 (Válido por 10 anos)",
      impedimentoViagemExterior: false,
    },
    saudeETrabalho: {
      cadsusCnsNumero: "704.912.840.119.821",
      municipioAtendimento: "Tangará da Serra/MT",
      pisPasepNumero: "128.49120.88-4",
      tempoContribuicaoEstavelAnos: 22,
      situacaoRaisESocial: "Vínculo Executivo CLT Empresa Fictícia ativo sem interrupções",
    },
  };

  const handleSincronizar = async () => {
    setSincronizando(true);

    try {
      const payloadEvento = {
        topico: "patrimonio.diarios_inpi_especial.sincronizado",
        cpf,
        nomeTitular,
        marcasInpiTotal: marcasInpi.length,
        droneTopografiaSisant: patrimonioEspecial.anacRab.dronesClasse3Certificados,
        embarcacaoMarinha: patrimonioEspecial.marinhaSisgemb.embarcacoesRegistradas,
        passaportePfStatus: patrimonioEspecial.passaportePf.status,
        cadsusCns: patrimonioEspecial.saudeETrabalho.cadsusCnsNumero,
        pisPasep: patrimonioEspecial.saudeETrabalho.pisPasepNumero,
        publicacoesOficiaisTotal: publicacoes.length,
        timestamp: new Date().toISOString(),
        autenticador: "DIARIOS_E_PATRIMONIO_KYTTO_ENGINE",
      };

      const resultado = await dispararEventoInternoUltra(payloadEvento);

      setFeedback({
        sucesso: true,
        mensagem:
          "Publicações oficiais, marcas INPI, aeronaves/embarcações e passaporte PF sincronizados com Ultra Construtora e Diretório Interno!",
        trackingId: resultado.trackingId,
      });

      if (onSincronizarBarramento) {
        onSincronizarBarramento("DIARIOS_E_PATRIMONIO");
      }
    } catch {
      setFeedback({
        sucesso: false,
        mensagem: "Falha na sincronização via barramento. Tente novamente.",
        trackingId: "",
      });
    } finally {
      setSincronizando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* BANNER PRINCIPAL */}
      <div
        style={{
          background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #1e1b4b 100%)",
          color: "#ffffff",
          padding: "20px 24px",
          borderRadius: 12,
          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
          border: "1px solid #4338ca",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                padding: 12,
                background: "rgba(165, 180, 252, 0.15)",
                borderRadius: 10,
                border: "1px solid rgba(199, 210, 254, 0.3)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Newspaper size={26} color="#c7d2fe" />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "-0.01em" }}>
                  Diários Oficiais, Marcas INPI, ANAC & Marinha do Brasil
                </h3>
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    background: "rgba(165, 180, 252, 0.25)",
                    color: "#e0e7ff",
                    padding: "2px 8px",
                    borderRadius: 12,
                    border: "1px solid rgba(199, 210, 254, 0.3)",
                    textTransform: "uppercase",
                  }}
                >
                  DOU · DOE-MT · DOM-TGA · INPI · RAB · SISGEMB
                </span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "#e0e7ff" }}>
                Rastreamento e auditoria em diários oficiais da União, Estado e Município de Tangará da Serra, registro
                de marcas no INPI, drones/aeronaves na ANAC e embarcações na Marinha.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ textAlign: "right" }}>
              <span style={{ fontSize: 11, color: "#c7d2fe", display: "block" }}>Patrimônio Especial Auditado</span>
              <strong style={{ fontSize: 14, color: "#ffffff" }}>
                {marcasInpi.length} Marcas INPI · 1 Embarcação · 1 Drone Topográfico
              </strong>
              <span style={{ fontSize: 11, color: "#a5b4fc", display: "block" }}>Passaporte PF: Válido até 2033</span>
            </div>
            <button
              type="button"
              disabled={sincronizando}
              onClick={handleSincronizar}
              style={{
                padding: "8px 16px",
                background: "#4f46e5",
                color: "#ffffff",
                border: "none",
                borderRadius: 8,
                fontSize: 12,
                fontWeight: 700,
                cursor: sincronizando ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                boxShadow: "0 2px 4px rgba(0,0,0,0.15)",
              }}
            >
              {sincronizando ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  Sincronizando...
                </>
              ) : (
                <>
                  <Send size={14} />
                  Sincronizar Barramento Ultra
                </>
              )}
            </button>
          </div>
        </div>

        {/* FEEDBACK */}
        {feedback && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 14px",
              borderRadius: 8,
              fontSize: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              background: feedback.sucesso ? "#ecfdf5" : "#fef2f2",
              color: feedback.sucesso ? "#065f46" : "#991b1b",
              border: feedback.sucesso ? "1px solid #a7f3d0" : "1px solid #fecaca",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={16} color="#059669" />
              <span>{feedback.mensagem}</span>
            </div>
            {feedback.trackingId && (
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 11,
                  background: "#ffffff",
                  padding: "2px 8px",
                  borderRadius: 4,
                  border: "1px solid #a7f3d0",
                  fontWeight: 700,
                }}
              >
                {feedback.trackingId}
              </span>
            )}
          </div>
        )}

        {/* SUB-ABAS */}
        <div
          style={{
            display: "flex",
            gap: 8,
            marginTop: 18,
            paddingTop: 14,
            borderTop: "1px solid rgba(165, 180, 252, 0.2)",
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            onClick={() => setSubAba("diarios")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: subAba === "diarios" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: subAba === "diarios" ? "#312e81" : "#ffffff",
            }}
          >
            📰 Diários Oficiais (DOU, DOE-MT, DOM-TGA)
          </button>
          <button
            type="button"
            onClick={() => setSubAba("inpi")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: subAba === "inpi" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: subAba === "inpi" ? "#312e81" : "#ffffff",
            }}
          >
            🏷️ Marcas Registradas no INPI ({marcasInpi.length})
          </button>
          <button
            type="button"
            onClick={() => setSubAba("especial")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: subAba === "especial" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: subAba === "especial" ? "#312e81" : "#ffffff",
            }}
          >
            ⚓ Marinha SISGEMB & ✈️ ANAC RAB
          </button>
          <button
            type="button"
            onClick={() => setSubAba("governo")}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 700,
              border: "none",
              cursor: "pointer",
              background: subAba === "governo" ? "#ffffff" : "rgba(255, 255, 255, 0.1)",
              color: subAba === "governo" ? "#312e81" : "#ffffff",
            }}
          >
            🛂 Passaporte PF, CADSUS & PIS/PASEP
          </button>
        </div>
      </div>

      {/* CONTEÚDO 1: DIÁRIOS OFICIAIS */}
      {subAba === "diarios" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {publicacoes.map((pub) => (
            <div
              key={pub.id}
              style={{
                background: "#ffffff",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                padding: 16,
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                  flexWrap: "wrap",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 800,
                      background: pub.diario === "DOU" ? "#eff6ff" : pub.diario === "DOE-MT" ? "#f0fdf4" : "#fefce8",
                      color: pub.diario === "DOU" ? "#1e40af" : pub.diario === "DOE-MT" ? "#166534" : "#854d0e",
                      padding: "3px 8px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                    }}
                  >
                    {pub.diario}
                  </span>
                  <strong style={{ fontSize: 13, color: "#0f172a" }}>{pub.edicao}</strong>
                  <span style={{ fontSize: 11, color: "#64748b" }}>• {pub.pagina}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11, color: "#64748b" }}>
                  <Calendar size={13} />
                  <span>
                    Publicado em: <strong>{pub.dataPublicacao}</strong>
                  </span>
                </div>
              </div>

              <h4 style={{ margin: "2px 0 0", fontSize: 14, fontWeight: 700, color: "#1e293b" }}>{pub.titulo}</h4>
              <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>{pub.secao}</span>

              <p
                style={{
                  margin: 0,
                  fontSize: 12,
                  color: "#334155",
                  background: "#f8fafc",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  lineHeight: 1.5,
                }}
              >
                {pub.resumo}
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: 4 }}>
                <a
                  href={pub.linkOficial}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 11,
                    fontWeight: 700,
                    color: "#4338ca",
                    textDecoration: "none",
                  }}
                >
                  <ExternalLink size={12} />
                  Acessar Edição Oficial no Diário
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONTEÚDO 2: MARCAS INPI */}
      {subAba === "inpi" && (
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 12 }}
        >
          {marcasInpi.map((m) => (
            <div
              key={`${m.numeroProcesso}-${m.marca}`}
              style={{
                background: "#ffffff",
                borderRadius: 10,
                border: "1px solid #e2e8f0",
                padding: 16,
                boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#4338ca" }}>
                    PROCESSO INPI {m.numeroProcesso}
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "2px 8px",
                      borderRadius: 12,
                    }}
                  >
                    ● {m.situacao}
                  </span>
                </div>
                <strong style={{ fontSize: 15, color: "#0f172a", display: "block", margin: "6px 0 2px" }}>
                  {m.marca}
                </strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>Natureza: {m.natureza}</span>
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "#334155" }}>{m.classeNice}</p>
              </div>

              <div style={{ paddingTop: 8, borderTop: "1px dashed #cbd5e1", fontSize: 11, color: "#64748b" }}>
                Concessão: <strong>{m.dataConcessao}</strong> · Validade:{" "}
                <strong style={{ color: "#059669" }}>{m.validade}</strong>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONTEÚDO 3: PATRIMÔNIO ESPECIAL ANAC & MARINHA */}
      {subAba === "especial" && (
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 12 }}
        >
          {/* MARINHA DO BRASIL */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{ padding: 8, borderRadius: 8, background: "#f0f9ff", border: "1px solid #bae6fd" }}>
                <Anchor size={20} color="#0284c7" />
              </div>
              <div>
                <strong style={{ fontSize: 14, color: "#0f172a", display: "block" }}>
                  Marinha do Brasil (SISGEMB)
                </strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>Capitania Fluvial de Mato Grosso</span>
              </div>
            </div>

            {patrimonioEspecial.marinhaSisgemb.detalhesEmbarcacao && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Embarcação:</span>
                  <strong style={{ color: "#0f172a" }}>
                    {patrimonioEspecial.marinhaSisgemb.detalhesEmbarcacao.nomeEmbarcacao}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Inscrição:</span>
                  <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>
                    {patrimonioEspecial.marinhaSisgemb.detalhesEmbarcacao.numeroInscricao}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Tipo & Motor:</span>
                  <strong style={{ color: "#0f172a" }}>
                    {patrimonioEspecial.marinhaSisgemb.detalhesEmbarcacao.tipoUso}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Área de Navegação:</span>
                  <strong style={{ color: "#059669" }}>
                    {patrimonioEspecial.marinhaSisgemb.detalhesEmbarcacao.capitaniaOrigem}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* ANAC RAB & SISANT */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{ padding: 8, borderRadius: 8, background: "#fdf4ff", border: "1px solid #f5d0fe" }}>
                <Plane size={20} color="#a855f7" />
              </div>
              <div>
                <strong style={{ fontSize: 14, color: "#0f172a", display: "block" }}>ANAC RAB & SISANT</strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>Agência Nacional de Aviação Civil</span>
              </div>
            </div>

            {patrimonioEspecial.anacRab.detalhesDrone && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Equipamento:</span>
                  <strong style={{ color: "#0f172a" }}>{patrimonioEspecial.anacRab.detalhesDrone.modelo}</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Registro SISANT:</span>
                  <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>
                    {patrimonioEspecial.anacRab.detalhesDrone.sisantNumero}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Finalidade:</span>
                  <strong style={{ color: "#0f172a" }}>{patrimonioEspecial.anacRab.detalhesDrone.finalidade}</strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#f8fafc",
                    padding: "6px 10px",
                    borderRadius: 6,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Situação:</span>
                  <strong style={{ color: "#059669" }}>{patrimonioEspecial.anacRab.detalhesDrone.validade}</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO 4: PASSAPORTE PF, CADSUS & PIS/PASEP */}
      {subAba === "governo" && (
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 340px), 1fr))", gap: 12 }}
        >
          {/* POLÍCIA FEDERAL */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Globe size={18} color="#0284c7" />
                <strong style={{ fontSize: 14, color: "#0f172a" }}>Polícia Federal (SINPA / Passaporte)</strong>
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                ● {patrimonioEspecial.passaportePf.status}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>Número do Passaporte:</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>
                  {patrimonioEspecial.passaportePf.numeroPassaporte}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>Emissão / Validade:</span>
                <span>
                  {patrimonioEspecial.passaportePf.dataEmissao} até{" "}
                  <strong style={{ color: "#059669" }}>{patrimonioEspecial.passaportePf.dataValidade}</strong>
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>Impedimento de Viagem:</span>
                <strong style={{ color: "#059669" }}>NÃO CONSTA (Livre trânsito internacional)</strong>
              </div>
            </div>
          </div>

          {/* CADSUS & TRABALHO */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <HeartPulse size={18} color="#e11d48" />
                <strong style={{ fontSize: 14, color: "#0f172a" }}>CADSUS & Ministério do Trabalho</strong>
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 800,
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "2px 8px",
                  borderRadius: 12,
                }}
              >
                ● ATIVO / REGULAR
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>Cartão SUS (CNS):</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>
                  {patrimonioEspecial.saudeETrabalho.cadsusCnsNumero}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>PIS / PASEP (e-Social):</span>
                <strong style={{ color: "#0f172a", fontFamily: "monospace" }}>
                  {patrimonioEspecial.saudeETrabalho.pisPasepNumero}
                </strong>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  background: "#f8fafc",
                  padding: "6px 10px",
                  borderRadius: 6,
                }}
              >
                <span style={{ color: "#64748b" }}>Estabilidade Profissional:</span>
                <strong style={{ color: "#059669" }}>
                  {patrimonioEspecial.saudeETrabalho.tempoContribuicaoEstavelAnos} anos de contribuição
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
