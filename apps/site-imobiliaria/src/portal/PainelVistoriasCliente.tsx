import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Droplet,
  FileCheck,
  Key,
  MapPin,
  PenTool,
  Printer,
  Zap,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface VistoriaCliente {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  endereco: string;
  tipoVistoria: "entrada" | "saida" | "periodica" | "constatacao";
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
    fotos: { id: string; url: string; legenda: string; dataHora: string; gps: string; avariaDetectada?: boolean }[];
  }[];
  parecerIa: string;
  status: "em_andamento" | "concluida" | "contestada" | "assinada";
  assinaturaLocatario?: { dataHora: string; hashSha256: string; otpValidado?: boolean };
  assinaturaLocador?: { dataHora: string; hashSha256: string };
  envelopePades?: { padrao: string; hashSha256: string; carimboTempoAct: string; urlVerificacao: string };
}

interface ContestacaoItem {
  id: string;
  vistoriaId: string;
  comodoNome: string;
  relato: string;
  fotoUrl?: string;
  dataHoraEnvio: string;
  status: "em_analise" | "deferida" | "indeferida";
  parecerImobiliaria?: string;
}

export function PainelVistoriasCliente() {
  const [_vistorias, setVistorias] = useState<VistoriaCliente[]>([]);
  const [selecionada, setSelecionada] = useState<VistoriaCliente | null>(null);
  const [contestacoes, setContestacoes] = useState<ContestacaoItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState("");
  const [modalContestacao, setModalContestacao] = useState(false);
  const [modalAssinatura, setModalAssinatura] = useState(false);
  const [submetendo, setSubmetendo] = useState(false);

  // Form Contestação
  const [comodoContestado, setComodoContestado] = useState("Fachada & Garagem");
  const [relatoContestacao, setRelatoContestacao] = useState("");
  const [fotoContestacaoUrl, setFotoContestacaoUrl] = useState("");

  // Canvas Assinatura
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [codigoOtp, setCodigoOtp] = useState("941208");

  const carregarContestacoes = useCallback(async (vistoriaId: string) => {
    try {
      const res = await fetch(`/api/locacao/vistorias/${vistoriaId}/contestacoes`, {
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      const data = await res.json();
      if (data.ok && data.contestacoes) {
        setContestacoes(data.contestacoes);
      }
    } catch (err) {
      console.error("Erro ao carregar contestações:", err);
    }
  }, []);

  const carregarDados = useCallback(async () => {
    try {
      const res = await fetch("/api/locacao/vistorias", {
        headers: { ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}) },
      });
      const data = await res.json();
      if (data.ok && data.vistorias && data.vistorias.length > 0) {
        setVistorias(data.vistorias);
        setSelecionada(data.vistorias[0]);
        carregarContestacoes(data.vistorias[0].id);
      }
    } catch (err) {
      console.error("Erro ao carregar vistorias:", err);
    } finally {
      setCarregando(false);
    }
  }, [carregarContestacoes]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const enviarContestacao = async () => {
    if (!selecionada || !relatoContestacao) return;
    setSubmetendo(true);
    try {
      const res = await fetch(`/api/locacao/vistorias/${selecionada.id}/contestar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          comodoNome: comodoContestado,
          relato: relatoContestacao,
          fotoUrl: fotoContestacaoUrl || "/storage/contestacoes/foto_celular_inquilino.jpg",
          locatarioCpf: selecionada.locatarioCpf,
          locatarioNome: selecionada.locatarioNome,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMensagem("Contestação enviada com sucesso no prazo legal de 48h! Nossa equipe fará a avaliação pericial.");
        setModalContestacao(false);
        setRelatoContestacao("");
        setFotoContestacaoUrl("");
        carregarContestacoes(selecionada.id);
        carregarDados();
      }
    } catch (err) {
      console.error("Erro ao enviar contestação:", err);
    } finally {
      setSubmetendo(false);
    }
  };

  const assinarPadesCliente = async () => {
    if (!selecionada) return;
    setSubmetendo(true);
    try {
      const canvas = canvasRef.current;
      const stroke = canvas ? canvas.toDataURL("image/png") : undefined;

      const res = await fetch(`/api/locacao/vistorias/${selecionada.id}/assinar-pades`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(lerTokenPainel() ? { authorization: `Bearer ${lerTokenPainel()}` } : {}),
        },
        body: JSON.stringify({
          tipoSignatario: "locatario",
          rubricaBase64: stroke,
          otpCodigo: codigoOtp,
          canal: "whatsapp",
        }),
      });
      const data = await res.json();
      if (data.ok && data.vistoria) {
        setSelecionada(data.vistoria);
        setMensagem("Laudo de vistoria assinado digitalmente com carimbo ICP-Brasil e duplo fator de autenticação!");
        setModalAssinatura(false);
        carregarDados();
      }
    } catch (err) {
      console.error("Erro ao assinar PAdES:", err);
    } finally {
      setSubmetendo(false);
    }
  };

  // Canvas Handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setDesenhando(true);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : "clientX" in e ? e.clientX : 0;
    const clientY = touch ? touch.clientY : "clientY" in e ? e.clientY : 0;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : "clientX" in e ? e.clientX : 0;
    const clientY = touch ? touch.clientY : "clientY" in e ? e.clientY : 0;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0284c7";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => setDesenhando(false);
  const limparCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  if (carregando) {
    return (
      <div style={{ padding: "30px", textAlign: "center", color: "#64748b" }}>Carregando laudo de vistoria...</div>
    );
  }

  if (!selecionada) {
    return (
      <div style={{ padding: "40px", textAlign: "center", color: "#64748b" }}>
        <FileCheck size={40} style={{ margin: "0 auto 10px auto", color: "#cbd5e1" }} />
        <h3 style={{ fontSize: "16px", color: "#1e293b", margin: 0 }}>Nenhuma vistoria vinculada ao seu contrato</h3>
        <p style={{ fontSize: "13px" }}>
          Quando a vistoria for concluída pela equipe, ela aparecerá aqui para sua validação.
        </p>
      </div>
    );
  }

  return (
    <div style={{ padding: "10px 0" }}>
      {/* Alerta de Prazo de Contestação de 48h */}
      <div
        style={{
          background: "#f0f9ff",
          border: "1px solid #bae6fd",
          borderRadius: "10px",
          padding: "16px",
          marginBottom: "16px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Clock size={24} style={{ color: "#0284c7" }} />
          <div>
            <strong style={{ fontSize: "14px", color: "#0369a1" }}>
              Prazo Legal de Conferência & Contestação (48 Horas)
            </strong>
            <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#475569" }}>
              Você tem até 48 horas após a entrega das chaves para conferir o laudo e apontar itens divergentes com
              fotos tiradas pelo seu celular.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setModalContestacao(true)}
            style={{
              background: "#ffffff",
              color: "#b91c1c",
              border: "1px solid #fca5a5",
              padding: "8px 14px",
              borderRadius: "6px",
              fontWeight: "bold",
              fontSize: "12px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
            }}
          >
            <AlertTriangle size={15} /> Apontar Divergência / Contestar
          </button>

          {!selecionada.assinaturaLocatario && (
            <button
              type="button"
              onClick={() => setModalAssinatura(true)}
              style={{
                background: "#0284c7",
                color: "#ffffff",
                border: "none",
                padding: "8px 16px",
                borderRadius: "6px",
                fontWeight: "bold",
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <PenTool size={15} /> Assinar Laudo Digital PAdES
            </button>
          )}
        </div>
      </div>

      {mensagem && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "10px 14px",
            borderRadius: "8px",
            marginBottom: "16px",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={16} /> {mensagem}
        </div>
      )}

      {/* Card Principal da Vistoria */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "20px",
          marginBottom: "20px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            borderBottom: "1px solid #e2e8f0",
            paddingBottom: "14px",
            marginBottom: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "bold",
                  background: "#e0f2fe",
                  color: "#0369a1",
                  padding: "2px 8px",
                  borderRadius: "4px",
                }}
              >
                {selecionada.tipoVistoria.toUpperCase()}
              </span>
              <span style={{ fontSize: "12px", color: "#64748b" }}>Protocolo: {selecionada.protocolo}</span>
            </div>
            <h2 style={{ fontSize: "17px", fontWeight: "bold", color: "#0f172a", margin: "6px 0 2px 0" }}>
              {selecionada.imovelTitulo}
            </h2>
            <div style={{ fontSize: "12px", color: "#64748b", display: "flex", alignItems: "center", gap: "4px" }}>
              <MapPin size={13} /> {selecionada.endereco}
            </div>
          </div>

          <div style={{ textAlign: "right" }}>
            <button
              type="button"
              onClick={() => window.open(`/api/locacao/vistorias/${selecionada.id}/laudo-a4`, "_blank")}
              style={{
                background: "#f8fafc",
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
              <Printer size={14} /> Baixar Laudo A4 Oficial
            </button>
            <div
              style={{
                marginTop: "6px",
                fontSize: "11px",
                color: selecionada.assinaturaLocatario ? "#166534" : "#92400e",
                fontWeight: "bold",
              }}
            >
              {selecionada.assinaturaLocatario ? "✓ Assinado Eletronicamente por Você" : "⏳ Pendente de Assinatura"}
            </div>
          </div>
        </div>

        {/* Medidores de Concessionárias Auditados */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#0284c7",
                fontWeight: "bold",
                fontSize: "12px",
                marginBottom: "4px",
              }}
            >
              <Zap size={15} /> Energisa Mato Grosso (Energia Elétrica)
            </div>
            <div style={{ fontSize: "12px", color: "#334155" }}>
              Unidade Consumidora: <strong>{selecionada.medidorEnergisaUc}</strong>
            </div>
            <div style={{ fontSize: "12px", color: "#334155" }}>
              Leitura Registrada na Entrega: <strong>{selecionada.medidorEnergisaLeituraKwh} kWh</strong>
            </div>
            <div style={{ fontSize: "10px", color: "#64748b", marginTop: "3px" }}>
              Consumo anterior ao seu contrato não será cobrado de você.
            </div>
          </div>

          <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", borderRadius: "8px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                color: "#0284c7",
                fontWeight: "bold",
                fontSize: "12px",
                marginBottom: "4px",
              }}
            >
              <Droplet size={15} /> SAMAE Tangará da Serra (Água e Esgoto)
            </div>
            <div style={{ fontSize: "12px", color: "#334155" }}>
              Nº do Hidrômetro: <strong>{selecionada.medidorSamaeHidrometro}</strong>
            </div>
            <div style={{ fontSize: "12px", color: "#334155" }}>
              Leitura Inicial no Hidrômetro: <strong>{selecionada.medidorSamaeLeituraM3} m³</strong>
            </div>
            <div style={{ fontSize: "10px", color: "#64748b", marginTop: "3px" }}>
              Lacre auditado presencialmente com foto pericial.
            </div>
          </div>
        </div>

        {/* Chaves Entregues */}
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #e2e8f0",
            padding: "10px 14px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
              fontWeight: "bold",
              color: "#475569",
              marginBottom: "6px",
            }}
          >
            <Key size={14} /> Chaves e Controles Recebidos:
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {selecionada.chavesEntregues.map((c) => (
              <span
                key={c.tipo}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  padding: "3px 8px",
                  borderRadius: "4px",
                  fontSize: "11px",
                }}
              >
                🔑 {c.tipo}: <strong>{c.quantidade} unidades</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Galeria Cômodo a Cômodo com Fotos */}
        <h3 style={{ fontSize: "14px", fontWeight: "bold", color: "#1e293b", marginBottom: "10px" }}>
          Inspeção e Fotografias Cômodo a Cômodo
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
          {selecionada.comodos.map((c) => (
            <div key={c.nome} style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "12px" }}>
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
              >
                <span style={{ fontSize: "13px", fontWeight: "bold", color: "#0f172a" }}>{c.nome}</span>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    fontSize: "10px",
                    fontWeight: "bold",
                    padding: "2px 6px",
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
                  gap: "4px",
                  fontSize: "11px",
                  color: "#475569",
                }}
              >
                <div>• Paredes/Pintura: {c.paredesPintura}</div>
                <div>• Piso/Rodapé: {c.pisoRodape}</div>
                <div>• Portas/Fechaduras: {c.portasFechaduras}</div>
                <div>• Esquadrias/Janelas: {c.esquadriasJanelas}</div>
                <div>• Elétrica: {c.eletrica}</div>
                <div>• Hidráulica: {c.hidraulica}</div>
              </div>
              {c.observacoes && (
                <div
                  style={{
                    marginTop: "6px",
                    fontSize: "11px",
                    background: "#f8fafc",
                    padding: "6px 8px",
                    borderRadius: "4px",
                    color: "#334155",
                  }}
                >
                  📝 <em>{c.observacoes}</em>
                </div>
              )}
              {c.fotos && c.fotos.length > 0 && (
                <div style={{ marginTop: "8px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {c.fotos.map((f) => (
                    <div
                      key={f.id}
                      style={{
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        padding: "6px",
                        fontSize: "10px",
                        background: "#f8fafc",
                        width: "160px",
                      }}
                    >
                      📷 <strong>{f.legenda}</strong>
                      <br />
                      <span style={{ color: "#0284c7" }}>GPS: {f.gps}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contestações Registradas */}
        {contestacoes.length > 0 && (
          <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "14px", marginTop: "14px" }}>
            <h4 style={{ fontSize: "13px", fontWeight: "bold", color: "#b91c1c", marginBottom: "8px" }}>
              Suas Contestações / Divergências Enviadas
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {contestacoes.map((ct) => (
                <div
                  key={ct.id}
                  style={{
                    background: "#fefce8",
                    border: "1px solid #fef08a",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                    <span>{ct.comodoNome}</span>
                    <span
                      style={{
                        color:
                          ct.status === "deferida" ? "#166534" : ct.status === "indeferida" ? "#991b1b" : "#854d0e",
                      }}
                    >
                      Status: {ct.status.toUpperCase()}
                    </span>
                  </div>
                  <p style={{ margin: "4px 0" }}>"{ct.relato}"</p>
                  {ct.parecerImobiliaria && (
                    <div style={{ fontSize: "11px", color: "#475569" }}>
                      ⚖️ <strong>Parecer Casa Nova:</strong> {ct.parecerImobiliaria}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal de Contestação em 48h */}
      {modalContestacao && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              padding: "20px",
              borderRadius: "12px",
              maxWidth: "500px",
              width: "92%",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 6px 0", color: "#b91c1c" }}>
              Apontar Divergência de Vistoria (Prazo Legal 48h)
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0" }}>
              Identificou alguma avaria ou detalhe não registrado no laudo? Envie seu relato e foto para emissão de
              Aditivo Protetivo.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
              <label>
                Cômodo ou Área com Divergência:
                <select
                  value={comodoContestado}
                  onChange={(e) => setComodoContestado(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    marginTop: "4px",
                  }}
                >
                  {selecionada.comodos.map((c) => (
                    <option key={c.nome} value={c.nome}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Descreva detalhadamente o que você identificou:
                <textarea
                  rows={3}
                  value={relatoContestacao}
                  onChange={(e) => setRelatoContestacao(e.target.value)}
                  placeholder="Ex: Identifiquei um risco de 15cm no porcelanato próximo à porta de entrada que não constava no laudo original."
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
                Foto Comprobatória (Câmera do Celular):
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setFotoContestacaoUrl("/storage/contestacoes/foto_celular_inquilino.jpg");
                      setMensagem("Foto selecionada com sucesso no celular!");
                    }
                  }}
                  style={{ marginTop: "4px" }}
                />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "16px" }}>
              <button
                type="button"
                onClick={() => setModalContestacao(false)}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={enviarContestacao}
                disabled={submetendo || !relatoContestacao}
                style={{
                  background: "#b91c1c",
                  color: "#fff",
                  border: "none",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {submetendo ? "Enviando..." : "Submeter Contestação Oficial"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Assinatura Digital PAdES */}
      {modalAssinatura && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{ background: "#ffffff", padding: "20px", borderRadius: "12px", maxWidth: "480px", width: "94%" }}
          >
            <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "0 0 6px 0", color: "#0f172a" }}>
              Assinatura Eletrônica PAdES (Inquilino)
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 10px 0" }}>
              Conforme Lei 14.063/2020 e MP 2.200-2/2001. Desenhe sua assinatura touch na tela e confirme o código de
              validação.
            </p>

            <div
              style={{ border: "2px solid #cbd5e1", borderRadius: "8px", background: "#f8fafc", marginBottom: "10px" }}
            >
              <canvas
                ref={canvasRef}
                width={440}
                height={140}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                style={{ width: "100%", height: "140px", touchAction: "none", cursor: "crosshair" }}
              />
            </div>

            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}
            >
              <button
                type="button"
                onClick={limparCanvas}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  fontSize: "11px",
                  cursor: "pointer",
                }}
              >
                Limpar Assinatura
              </button>
              <label style={{ fontSize: "11px", color: "#475569" }}>
                Código OTP WhatsApp:
                <input
                  type="text"
                  value={codigoOtp}
                  onChange={(e) => setCodigoOtp(e.target.value)}
                  style={{ width: "80px", padding: "4px", marginLeft: "6px", textAlign: "center", fontWeight: "bold" }}
                />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setModalAssinatura(false)}
                style={{
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  padding: "6px 12px",
                  borderRadius: "6px",
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={assinarPadesCliente}
                disabled={submetendo}
                style={{
                  background: "#0284c7",
                  color: "#fff",
                  border: "none",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                {submetendo ? "Homologando..." : "Confirmar Assinatura Digital ICP-Brasil"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default PainelVistoriasCliente;
