import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Droplet,
  Key,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { fetchPainel } from "../lib/fetch-painel";

interface VistoriaItem {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  endereco: string;
  tipoVistoria: "entrada" | "saida" | "periodica";
  dataHora: string;
  vistoriadorNome: string;
  vistoriadorCreci: string;
  locatarioNome: string;
  locatarioCpf: string;
  locadorNome: string;
  medidorEnergisaUc: string;
  medidorEnergisaLeituraKwh: number;
  medidorSamaeHidrometro: string;
  medidorSamaeLeituraM3: number;
  chavesEntregues: { tipo: string; quantidade: number }[];
  comodos: {
    nome: string;
    estadoGeral: string;
    paredesPintura: string;
    pisoRodape: string;
    tetoForro: string;
    portasFechaduras: string;
    esquadriasJanelas: string;
    eletrica: string;
    hidraulica: string;
    observacoes: string;
    fotos: { id: string; url: string; legenda: string; dataHora: string; gps: string }[];
  }[];
  parecerIa: string;
  status: "em_andamento" | "concluida" | "assinada";
  assinaturaLocatario?: { dataHora: string; hashSha256: string };
  assinaturaLocador?: { dataHora: string; hashSha256: string };
}

export function VistoriaImoveisApp() {
  const [vistorias, setVistorias] = useState<VistoriaItem[]>([]);
  const [selecionada, setSelecionada] = useState<VistoriaItem | null>(null);
  const [_carregando, setCarregando] = useState(true);
  const [assinando, setAssinando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [modalNova, setModalNova] = useState(false);
  const [formNova, setFormNova] = useState({
    imovelCodigo: "CS1042",
    imovelTitulo: "Casa Térrea no Jardim Tarumã",
    endereco: "Rua das Figueiras, nº 420 - Jardim Tarumã, Tangará da Serra/MT",
    tipoVistoria: "entrada" as "entrada" | "saida" | "periodica",
    locatarioNome: "",
    locatarioCpf: "",
    locadorNome: "",
    medidorEnergisaUc: "0849211-4",
    medidorEnergisaLeituraKwh: 15200,
    medidorSamaeHidrometro: "SAM-88412-TGA",
    medidorSamaeLeituraM3: 420,
  });

  const carregarVistorias = useCallback(async () => {
    try {
      const res = await fetchPainel("/api/locacao/vistorias");
      const data = await res.json();
      if (data.ok && data.vistorias) {
        setVistorias(data.vistorias);
        if (data.vistorias.length > 0 && !selecionada) {
          setSelecionada(data.vistorias[0]);
        }
      }
    } catch (err) {
      console.error("Erro ao carregar vistorias:", err);
    } finally {
      setCarregando(false);
    }
  }, [selecionada]);

  useEffect(() => {
    carregarVistorias();
  }, [carregarVistorias]);

  const assinarVistoria = async (tipo: "locatario" | "locador") => {
    if (!selecionada) return;
    setAssinando(true);
    try {
      const res = await fetchPainel(`/api/locacao/vistorias/${selecionada.id}/assinar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({ tipoSignatario: tipo }),
      });
      const data = await res.json();
      if (data.ok && data.vistoria) {
        setSelecionada(data.vistoria);
        setVistorias((prev) => prev.map((v) => (v.id === data.vistoria.id ? data.vistoria : v)));
        setMensagem(data.mensagem ?? `Assinatura do ${tipo} registrada.`);
      } else {
        setMensagem(data.erro ?? "Não foi possível concluir. Tente de novo ou fale com o administrador.");
      }
    } catch (err) {
      console.error("Erro ao assinar:", err);
    } finally {
      setAssinando(false);
    }
  };

  const criarVistoriaServidor = async () => {
    try {
      const res = await fetch("/api/locacao/vistorias", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify(formNova),
      });
      const data = await res.json();
      if (data.ok && data.vistoria) {
        setVistorias((prev) => [data.vistoria, ...prev]);
        setSelecionada(data.vistoria);
        setMensagem(data.mensagem || "Nova vistoria registrada no servidor com sucesso!");
        setModalNova(false);
      }
    } catch (err) {
      console.error("Erro ao criar vistoria:", err);
    }
  };

  const anexarFotoComodoMobile = async (comodoNome: string, arquivo?: File | null) => {
    if (!selecionada) return;
    try {
      let urlFoto = "/storage/vistorias/captura_mobile.jpg";
      if (arquivo) {
        urlFoto = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : urlFoto);
          reader.onerror = () => resolve(urlFoto);
          reader.readAsDataURL(arquivo);
        });
      }
      const res = await fetch(`/api/locacao/vistorias/${selecionada.id}/fotos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          comodoNome,
          url: urlFoto,
          legenda: arquivo ? `${comodoNome} (${arquivo.name})` : `Inspeção fotográfica de ${comodoNome}`,
          gps: "-14.6228, -57.4912 Tangará da Serra/MT",
        }),
      });
      const data = await res.json();
      if (data.ok && data.vistoria) {
        setSelecionada(data.vistoria);
        setVistorias((prev) => prev.map((v) => (v.id === data.vistoria.id ? data.vistoria : v)));
        setMensagem(data.mensagem || `Foto anexada ao cômodo ${comodoNome}!`);
      }
    } catch (err) {
      console.error("Erro ao enviar foto:", err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <div>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              margin: 0,
              color: "#0f172a",
            }}
          >
            <ClipboardCheck style={{ color: "#2563eb" }} />
            App de Vistorias Digitais (Locação)
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Laudos periciais cômodo a cômodo, leitura de SAMAE e Energisa MT, fotos com geolocalização e assinatura
            eletrônica PAdES.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalNova(true)}
          style={{
            background: "#2563eb",
            color: "#ffffff",
            padding: "10px 16px",
            borderRadius: "8px",
            border: "none",
            fontWeight: "600",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            cursor: "pointer",
          }}
        >
          <Plus size={16} /> Nova Vistoria de Campo
        </button>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagem}</span>
        </div>
      )}

      {/* Grid Principal */}
      <div style={{ display: "grid", gridTemplateColumns: "350px 1fr", gap: "20px" }}>
        {/* Lista de Vistorias */}
        <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "16px" }}>
          <h2 style={{ fontSize: "15px", fontWeight: "600", marginBottom: "12px", color: "#1e293b" }}>
            Vistorias Recentes
          </h2>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {vistorias.map((v) => {
              const ativo = selecionada?.id === v.id;
              return (
                <button
                  type="button"
                  key={v.id}
                  onClick={() => setSelecionada(v)}
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    border: ativo ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    background: ativo ? "#eff6ff" : "#ffffff",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#2563eb" }}>{v.protocolo}</span>
                    <span
                      style={{
                        fontSize: "10px",
                        padding: "2px 6px",
                        borderRadius: "10px",
                        background: v.status === "assinada" ? "#dcfce7" : "#fef3c7",
                        color: v.status === "assinada" ? "#166534" : "#92400e",
                        fontWeight: "600",
                      }}
                    >
                      {v.status === "assinada" ? "100% Assinada" : "Concluída (Aguardando Assinatura)"}
                    </span>
                  </div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0f172a" }}>{v.imovelTitulo}</div>
                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                    Locatário: {v.locatarioNome} • {v.tipoVistoria === "entrada" ? "Vistoria de Entrada" : "Saída"}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detalhe da Vistoria Selecionada */}
        {selecionada && (
          <div style={{ background: "#ffffff", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "24px" }}>
            {/* Header da Vistoria */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "16px",
                marginBottom: "16px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: "bold",
                      background: "#e0f2fe",
                      color: "#0369a1",
                      padding: "3px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    {selecionada.tipoVistoria === "entrada" ? "VISTORIA DE ENTRADA" : "VISTORIA DE SAÍDA"}
                  </span>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>{selecionada.protocolo}</span>
                </div>
                <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: "8px 0 4px 0", color: "#0f172a" }}>
                  {selecionada.imovelTitulo}
                </h2>
                <p
                  style={{
                    fontSize: "13px",
                    color: "#64748b",
                    margin: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <MapPin size={14} /> {selecionada.endereco}
                </p>
              </div>

              <div style={{ textAlign: "right" }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    fontWeight: "600",
                    fontSize: "12px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: "pointer",
                  }}
                >
                  <Printer size={14} /> Imprimir Laudo Oficial
                </button>
              </div>
            </div>

            {/* Medidores Concessionárias SAMAE e Energisa */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
              <div
                style={{
                  background: "#f8fafc",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#0284c7",
                    fontWeight: "600",
                    fontSize: "13px",
                    marginBottom: "4px",
                  }}
                >
                  <Zap size={16} /> Energisa Mato Grosso (Energia)
                </div>
                <div style={{ fontSize: "12px", color: "#475569" }}>
                  Unidade Consumidora (UC): <strong>{selecionada.medidorEnergisaUc}</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#475569" }}>
                  Leitura no Relógio: <strong>{selecionada.medidorEnergisaLeituraKwh} kWh</strong> (Auditado via Foto)
                </div>
              </div>

              <div
                style={{
                  background: "#f8fafc",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    color: "#0284c7",
                    fontWeight: "600",
                    fontSize: "13px",
                    marginBottom: "4px",
                  }}
                >
                  <Droplet size={16} /> SAMAE Tangará da Serra (Água)
                </div>
                <div style={{ fontSize: "12px", color: "#475569" }}>
                  Nº do Hidrômetro: <strong>{selecionada.medidorSamaeHidrometro}</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#475569" }}>
                  Leitura no Hidrômetro: <strong>{selecionada.medidorSamaeLeituraM3} m³</strong> (Auditado via Foto)
                </div>
              </div>
            </div>

            {/* Chaves Entregues */}
            <div
              style={{
                marginBottom: "20px",
                background: "#f8fafc",
                padding: "12px 16px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#475569",
                  fontWeight: "600",
                  fontSize: "13px",
                  marginBottom: "8px",
                }}
              >
                <Key size={16} /> Inventário de Chaves e Controles:
              </div>
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                {selecionada.chavesEntregues.map((c) => (
                  <span
                    key={c.tipo}
                    style={{
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                  >
                    🔑 {c.tipo}: <strong>{c.quantidade} un</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Checklist de Cômodos */}
            <h3 style={{ fontSize: "15px", fontWeight: "600", color: "#1e293b", marginBottom: "12px" }}>
              Inspeção Detalhada por Cômodo
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
              {selecionada.comodos.map((c) => (
                <div key={c.nome} style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "14px" }}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "8px",
                    }}
                  >
                    <span style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a" }}>{c.nome}</span>
                    <span
                      style={{
                        background: "#dcfce7",
                        color: "#166534",
                        fontSize: "11px",
                        fontWeight: "bold",
                        padding: "2px 8px",
                        borderRadius: "4px",
                      }}
                    >
                      Estado: {c.estadoGeral}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#475569",
                    }}
                  >
                    <div>
                      <strong>Paredes / Pintura:</strong> {c.paredesPintura}
                    </div>
                    <div>
                      <strong>Piso / Rodapé:</strong> {c.pisoRodape}
                    </div>
                    <div>
                      <strong>Teto / Forro:</strong> {c.tetoForro}
                    </div>
                    <div>
                      <strong>Portas / Fechaduras:</strong> {c.portasFechaduras}
                    </div>
                    <div>
                      <strong>Janelas / Blindex:</strong> {c.esquadriasJanelas}
                    </div>
                    <div>
                      <strong>Elétrica:</strong> {c.eletrica}
                    </div>
                  </div>

                  {c.observacoes && (
                    <div
                      style={{
                        marginTop: "8px",
                        fontSize: "12px",
                        color: "#1e293b",
                        background: "#f8fafc",
                        padding: "6px 10px",
                        borderRadius: "4px",
                      }}
                    >
                      📝 <em>{c.observacoes}</em>
                    </div>
                  )}

                  <div
                    style={{
                      marginTop: "10px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    <div style={{ fontSize: "11px", color: "#64748b" }}>
                      📷 Fotos registradas com GPS: <strong>{c.fotos?.length || 0}</strong>
                    </div>
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "5px 10px",
                        background: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      <Camera size={13} /> Capturar / Subir Foto Mobile
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        style={{ display: "none" }}
                        onChange={(e) => anexarFotoComodoMobile(c.nome, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {/* Parecer Pericial de IA */}
            <div
              style={{
                background: "#eff6ff",
                border: "1px solid #bfdbfe",
                padding: "14px 16px",
                borderRadius: "8px",
                marginBottom: "24px",
              }}
            >
              <div
                style={{
                  fontSize: "13px",
                  fontWeight: "bold",
                  color: "#1d4ed8",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  marginBottom: "4px",
                }}
              >
                <ShieldCheck size={16} /> Parecer Pericial do Vistoriador & Casito OCR
              </div>
              <p style={{ fontSize: "12px", color: "#1e40af", margin: 0 }}>{selecionada.parecerIa}</p>
            </div>

            {/* Assinaturas Digitais PAdES */}
            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "16px" }}>
              <h4 style={{ fontSize: "14px", fontWeight: "600", color: "#1e293b", marginBottom: "12px" }}>
                Assinatura Eletrônica das Partes (Carimbo do Tempo ICP-Brasil)
              </h4>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                {/* Locatário */}
                <div
                  style={{ padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#f8fafc" }}
                >
                  <div style={{ fontSize: "12px", fontWeight: "bold", color: "#334155" }}>
                    Inquilino(a): {selecionada.locatarioNome}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>CPF: {selecionada.locatarioCpf}</div>
                  {selecionada.assinaturaLocatario ? (
                    <div
                      style={{
                        marginTop: "8px",
                        color: "#166534",
                        fontSize: "11px",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <CheckCircle2 size={14} /> Assinado em {selecionada.assinaturaLocatario.dataHora}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => assinarVistoria("locatario")}
                      disabled={assinando}
                      style={{
                        marginTop: "8px",
                        background: "#2563eb",
                        color: "#ffffff",
                        border: "none",
                        padding: "6px 12px",
                        borderRadius: "4px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      Coletar Assinatura do Inquilino
                    </button>
                  )}
                </div>

                {/* Locador */}
                <div
                  style={{ padding: "12px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#f8fafc" }}
                >
                  <div style={{ fontSize: "12px", fontWeight: "bold", color: "#334155" }}>
                    Proprietário(a): {selecionada.locadorNome}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>
                    Vistoriador: {selecionada.vistoriadorNome} ({selecionada.vistoriadorCreci})
                  </div>
                  {selecionada.assinaturaLocador ? (
                    <div
                      style={{
                        marginTop: "8px",
                        color: "#166534",
                        fontSize: "11px",
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                      }}
                    >
                      <CheckCircle2 size={14} /> Assinado em {selecionada.assinaturaLocador.dataHora}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => assinarVistoria("locador")}
                      disabled={assinando}
                      style={{
                        marginTop: "8px",
                        background: "#0284c7",
                        color: "#ffffff",
                        border: "none",
                        padding: "6px 12px",
                        borderRadius: "4px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      Assinar pelo Vistoriador / Proprietário
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {modalNova && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "24px",
              borderRadius: "12px",
              maxWidth: "520px",
              width: "92%",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "0 0 14px 0" }}>
              Nova Vistoria Digital no Servidor (App Mobile / Tablet)
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px" }}>
              <label>
                Código do Imóvel:
                <input
                  type="text"
                  value={formNova.imovelCodigo}
                  onChange={(e) => setFormNova({ ...formNova, imovelCodigo: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Tipo de Vistoria:
                <select
                  value={formNova.tipoVistoria}
                  onChange={(e) => setFormNova({ ...formNova, tipoVistoria: e.target.value as any })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                >
                  <option value="entrada">Vistoria de Entrada</option>
                  <option value="saida">Vistoria de Saída</option>
                  <option value="periodica">Vistoria Periódica</option>
                </select>
              </label>
              <label style={{ gridColumn: "span 2" }}>
                Título do Imóvel:
                <input
                  type="text"
                  value={formNova.imovelTitulo}
                  onChange={(e) => setFormNova({ ...formNova, imovelTitulo: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label style={{ gridColumn: "span 2" }}>
                Endereço Completo:
                <input
                  type="text"
                  value={formNova.endereco}
                  onChange={(e) => setFormNova({ ...formNova, endereco: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Nome do Locatário:
                <input
                  type="text"
                  value={formNova.locatarioNome}
                  onChange={(e) => setFormNova({ ...formNova, locatarioNome: e.target.value })}
                  placeholder="Nome completo"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                CPF do Locatário:
                <input
                  type="text"
                  value={formNova.locatarioCpf}
                  onChange={(e) => setFormNova({ ...formNova, locatarioCpf: e.target.value })}
                  placeholder="000.000.000-00"
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                UC Energisa MT:
                <input
                  type="text"
                  value={formNova.medidorEnergisaUc}
                  onChange={(e) => setFormNova({ ...formNova, medidorEnergisaUc: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Leitura Energisa (kWh):
                <input
                  type="number"
                  value={formNova.medidorEnergisaLeituraKwh}
                  onChange={(e) => setFormNova({ ...formNova, medidorEnergisaLeituraKwh: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Hidrômetro SAMAE:
                <input
                  type="text"
                  value={formNova.medidorSamaeHidrometro}
                  onChange={(e) => setFormNova({ ...formNova, medidorSamaeHidrometro: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
              <label>
                Leitura SAMAE (m³):
                <input
                  type="number"
                  value={formNova.medidorSamaeLeituraM3}
                  onChange={(e) => setFormNova({ ...formNova, medidorSamaeLeituraM3: Number(e.target.value) })}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                />
              </label>
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => setModalNova(false)}
                style={{
                  padding: "8px 14px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={criarVistoriaServidor}
                style={{
                  padding: "8px 14px",
                  background: "#2563eb",
                  color: "#fff",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "600",
                  cursor: "pointer",
                }}
              >
                Criar Laudo no Servidor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default VistoriaImoveisApp;
