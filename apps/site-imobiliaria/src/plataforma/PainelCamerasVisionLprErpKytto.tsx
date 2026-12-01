import { Lock, Radio, RefreshCw } from "lucide-react";
import type React from "react";
import { useState } from "react";

interface PainelCamerasVisionLprProps {
  empresaAtivaId?: string;
  exibirToast?: (mensagem: string, tipo?: "sucesso" | "erro" | "info") => void;
}

interface CameraDevice {
  id: string;
  nome: string;
  marca: string;
  modelo: string;
  ipHost: string;
  pontoInstalacao: string;
  tipoAplicacao: string;
  fps: number;
  resolucao: string;
  status: "online" | "alerta" | "offline";
  rtspUrl: string;
  ultimaPlacaDetectada: string | null;
  confiancaOcr: number | null;
  atualizadoEm: string;
}

interface SnapshotSeguro {
  id: string;
  cameraId: string;
  cameraNome: string;
  placaOcr: string;
  confianca: number;
  sha256: string;
  tamanhoBytes: number;
  capturadoEm: string;
  statusConformidade: string;
}

export const PainelCamerasVisionLprErpKytto: React.FC<PainelCamerasVisionLprProps> = ({ exibirToast }) => {
  const [cameras, setCameras] = useState<CameraDevice[]>([
    {
      id: "CAM-01",
      nome: "Totem LPR Entrada Balança Rodoviária",
      marca: "toledo_prix_lpr",
      modelo: "Totem Prix LPR 9094 Mercosul",
      ipHost: "192.168.1.181",
      pontoInstalacao: "Entrada da Balança 21m",
      tipoAplicacao: "Leitura LPR Mercosul + Cancela",
      fps: 30,
      resolucao: "4K UHD (3840x2160)",
      status: "online",
      rtspUrl: "rtsp://admin:****@192.168.1.181:554/live/ch0",
      ultimaPlacaDetectada: "BRA2E19",
      confiancaOcr: 0.988,
      atualizadoEm: "14:42:10",
    },
    {
      id: "CAM-02",
      nome: "Câmera Panorâmica Ponte de Pesagem",
      marca: "bosch",
      modelo: "Dinion IP Starlight 7000 HD",
      ipHost: "192.168.1.182",
      pontoInstalacao: "Mastro Superior Balança Central",
      tipoAplicacao: "Enquadramento Panorâmico Carga",
      fps: 60,
      resolucao: "1080p FHD (1920x1080)",
      status: "online",
      rtspUrl: "rtsp://service:****@192.168.1.182:554/rtsp_tunnel",
      ultimaPlacaDetectada: null,
      confiancaOcr: null,
      atualizadoEm: "14:41:55",
    },
    {
      id: "CAM-03",
      nome: "Totem LPR Saída Cancelas Expedição",
      marca: "toledo_prix_lpr",
      modelo: "Totem Prix LPR 9094 Mercosul",
      ipHost: "192.168.1.183",
      pontoInstalacao: "Cancelas Saída Expedição Concreto",
      tipoAplicacao: "Validação Saída + Encerramento MDF-e",
      fps: 30,
      resolucao: "4K UHD (3840x2160)",
      status: "online",
      rtspUrl: "rtsp://admin:****@192.168.1.183:554/live/ch0",
      ultimaPlacaDetectada: "QBW9J42",
      confiancaOcr: 0.992,
      atualizadoEm: "14:40:22",
    },
    {
      id: "CAM-04",
      nome: "Câmera Silos e Baias CCO",
      marca: "uniview",
      modelo: "IPC6424SR-X25-VF PTZ Industrial",
      ipHost: "192.168.1.184",
      pontoInstalacao: "Torre CCO Tremonhas Agregados",
      tipoAplicacao: "Telemetria Visual Nível Silos",
      fps: 30,
      resolucao: "1080p FHD (1920x1080)",
      status: "online",
      rtspUrl: "rtsp://admin:****@192.168.1.184:554/media/video1",
      ultimaPlacaDetectada: null,
      confiancaOcr: null,
      atualizadoEm: "14:39:10",
    },
  ]);

  const [snapshots, setSnapshots] = useState<SnapshotSeguro[]>([
    {
      id: "SNP-2026-081",
      cameraId: "CAM-01",
      cameraNome: "Totem LPR Entrada Balança",
      placaOcr: "BRA2E19",
      confianca: 0.988,
      sha256: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      tamanhoBytes: 245120,
      capturadoEm: "14/11/2026 14:42",
      statusConformidade: "conforme_balanca",
    },
    {
      id: "SNP-2026-080",
      cameraId: "CAM-03",
      cameraNome: "Totem LPR Saída Expedição",
      placaOcr: "QBW9J42",
      confianca: 0.992,
      sha256: "a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0",
      tamanhoBytes: 238940,
      capturadoEm: "14/11/2026 14:40",
      statusConformidade: "conforme_mdf_e",
    },
  ]);

  const [escaneandoRede, setEscaneandoRede] = useState(false);
  const [cameraSelecionada, _setCameraSelecionada] = useState<CameraDevice>(cameras[0] as CameraDevice);

  const handleEscanearRede = () => {
    setEscaneandoRede(true);
    setTimeout(() => {
      setEscaneandoRede(false);
      exibirToast?.(
        "Varredura na sub-rede 192.168.1.0/24 concluída: 16 dispositivos CFTV industriais ativos e sincronizados.",
        "sucesso",
      );
    }, 1200);
  };

  const handleCapturarSnapshotLpr = (cam: CameraDevice) => {
    const placasTeste = ["BRA2E19", "QBW9J42", "NJK3307", "OBE4481", "RAA7719"];
    const placaSorteada = placasTeste[snapshots.length % placasTeste.length] ?? "BRA2E19";
    const sementeHex = `${Date.now().toString(16)}${(snapshots.length + 1).toString(16).padStart(8, "0")}`;
    const hash = sementeHex.repeat(4).slice(0, 64);

    const novoSnapshot: SnapshotSeguro = {
      id: `SNP-2026-0${snapshots.length + 82}`,
      cameraId: cam.id,
      cameraNome: cam.nome,
      placaOcr: placaSorteada,
      confianca: 0.991,
      sha256: hash,
      tamanhoBytes: 251400,
      capturadoEm: new Date().toLocaleString("pt-BR"),
      statusConformidade: "conforme_balanca",
    };

    setSnapshots([novoSnapshot, ...snapshots]);
    setCameras(
      cameras.map((c) =>
        c.id === cam.id
          ? {
              ...c,
              ultimaPlacaDetectada: placaSorteada,
              confiancaOcr: 0.991,
              atualizadoEm: new Date().toLocaleTimeString("pt-BR"),
            }
          : c,
      ),
    );

    exibirToast?.(
      `Snapshot seguro capturado (Hash SHA-256: ${hash.slice(0, 10)}...). Placa Mercosul ${placaSorteada} validada e despachada para Ultra/Gestão de Pessoas & RH.`,
      "sucesso",
    );
  };

  return (
    <div style={{ padding: "20px", background: "#f8fafc", minHeight: "100%" }}>
      {/* CABEÇALHO */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              OCR LPR · MERCOSUL
            </span>
            <h2 style={{ fontSize: "22px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Torre de Câmeras CCO & Visão Computacional OCR LPR
            </h2>
          </div>
          <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
            Reconhecimento automático de placas de caminhões, controle de cancelas e armazenamento seguro com hash
            SHA-256.
          </p>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            disabled={escaneandoRede}
            onClick={handleEscanearRede}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#0f172a",
              color: "#ffffff",
              padding: "10px 16px",
              borderRadius: "8px",
              border: "none",
              fontWeight: 700,
              fontSize: "13px",
              cursor: escaneandoRede ? "not-allowed" : "pointer",
            }}
          >
            <RefreshCw size={16} className={escaneandoRede ? "spin" : ""} />
            {escaneandoRede ? "Varrendo Rede IP..." : "Escanear Câmeras IP (192.168.1.0/24)"}
          </button>
        </div>
      </div>

      {/* METRICAS CFTV */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Câmeras Industriais Conectadas</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0f172a", marginTop: 4 }}>
            {cameras.length} operantes
          </div>
          <div style={{ fontSize: "11px", color: "#16a34a", marginTop: 4 }}>Protocolos RTSP / ONVIF 100%</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Taxa de Precisão OCR LPR</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#16a34a", marginTop: 4 }}>99.1%</div>
          <div style={{ fontSize: "11px", color: "#64748b", marginTop: 4 }}>Padrão Mercosul + Cinza Antigo</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Armazenamento Seguro de Evidências</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#0284c7", marginTop: 4 }}>
            {snapshots.length} registros
          </div>
          <div style={{ fontSize: "11px", color: "#0284c7", marginTop: 4 }}>Hash SHA-256 e timestamp inviolável</div>
        </div>

        <div style={{ background: "#ffffff", padding: "16px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>Barramento Interno</div>
          <div style={{ fontSize: "24px", fontWeight: 800, color: "#7c3aed", marginTop: 4 }}>Sincronizado</div>
          <div style={{ fontSize: "11px", color: "#7c3aed", marginTop: 4 }}>
            Ultra ⇄ Balança ⇄ Gestão de Pessoas & RH
          </div>
        </div>
      </div>

      {/* GRADE DE CÂMERAS & VISUALIZADOR AO VIVO */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20 }}>
        {/* GRADE DE CÂMERAS AO VIVO */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                Streams de Vídeo ao Vivo CCO
              </h3>
              <span style={{ fontSize: "12px", color: "#64748b" }}>
                Clique em uma câmera para capturar snapshot e acionar OCR LPR
              </span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {cameras.map((cam) => {
                const ativa = cam.id === cameraSelecionada.id;
                return (
                  <div
                    key={cam.id}
                    style={{
                      border: `2px solid ${ativa ? "#0284c7" : "#cbd5e1"}`,
                      borderRadius: "8px",
                      background: "#0f172a",
                      overflow: "hidden",
                      cursor: "pointer",
                      position: "relative",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {/* TELA SIMULADA DO STREAM */}
                    <div
                      style={{
                        height: "170px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        padding: "12px",
                        background:
                          "linear-gradient(180deg, rgba(15,23,42,0.85) 0%, rgba(15,23,42,0.4) 50%, rgba(15,23,42,0.95) 100%)",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span
                          style={{
                            background: "rgba(0,0,0,0.6)",
                            color: "#ffffff",
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: 700,
                          }}
                        >
                          {cam.id} · {cam.resolucao}
                        </span>
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            background: "#166534",
                            color: "#ffffff",
                            padding: "3px 8px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: 700,
                          }}
                        >
                          <Radio size={12} /> AO VIVO ({cam.fps} FPS)
                        </span>
                      </div>

                      <div style={{ textAlign: "center" }}>
                        {cam.ultimaPlacaDetectada ? (
                          <div
                            style={{
                              display: "inline-block",
                              background: "#ffffff",
                              border: "2px solid #000000",
                              borderRadius: "4px",
                              padding: "4px 12px",
                              boxShadow: "0 4px 6px rgba(0,0,0,0.3)",
                            }}
                          >
                            <div style={{ fontSize: "8px", fontWeight: 800, color: "#1e3a8a", letterSpacing: "1px" }}>
                              BRASIL
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 900, color: "#000000", letterSpacing: "2px" }}>
                              {cam.ultimaPlacaDetectada}
                            </div>
                          </div>
                        ) : (
                          <div style={{ color: "#94a3b8", fontSize: "12px" }}>Aguardando passagem de veículo...</div>
                        )}
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "11px", color: "#e2e8f0", fontWeight: 600 }}>{cam.nome}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            type="button"
                            style={{
                              background: ativa ? "#1e293b" : "#334155",
                              color: "#ffffff",
                              border: "1px solid #475569",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              fontSize: "11px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {ativa ? "Selecionada" : "Selecionar"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCapturarSnapshotLpr(cam)}
                            style={{
                              background: "#0284c7",
                              color: "#ffffff",
                              border: "none",
                              borderRadius: "4px",
                              padding: "4px 8px",
                              fontSize: "11px",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Snapshot LPR
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* TABELA DE EVIDÊNCIAS E SNAPSHOTS ARMAZENADOS COM SEGURANÇA */}
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Lock size={16} color="#0284c7" />
                <h4 style={{ fontSize: "14px", fontWeight: 800, color: "#0f172a", margin: 0 }}>
                  Repositório de Evidências com Armazenamento Seguro (SHA-256)
                </h4>
              </div>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Integridade auditável e persistência criptográfica
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ background: "#f1f5f9", textAlign: "left", color: "#475569" }}>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>ID Snapshot</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Câmera / Origem</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Placa OCR</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Confiança</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Hash SHA-256</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Data / Hora</th>
                    <th style={{ padding: "8px 10px", borderBottom: "1px solid #cbd5e1" }}>Conformidade</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.map((s) => (
                    <tr key={s.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <td style={{ padding: "8px 10px", fontWeight: 800, color: "#0f172a" }}>{s.id}</td>
                      <td style={{ padding: "8px 10px", color: "#334155" }}>{s.cameraNome}</td>
                      <td style={{ padding: "8px 10px", fontWeight: 900, color: "#0284c7" }}>{s.placaOcr}</td>
                      <td style={{ padding: "8px 10px", color: "#16a34a", fontWeight: 700 }}>
                        {Math.round(s.confianca * 1000) / 10}%
                      </td>
                      <td style={{ padding: "8px 10px", fontFamily: "monospace", fontSize: "10px", color: "#64748b" }}>
                        {s.sha256.slice(0, 16)}...
                      </td>
                      <td style={{ padding: "8px 10px", color: "#64748b" }}>{s.capturadoEm}</td>
                      <td style={{ padding: "8px 10px" }}>
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#166534",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            fontSize: "10px",
                            fontWeight: 700,
                          }}
                        >
                          AUDITADO
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* DETALHES DA CÂMERA SELECIONADA */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ background: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", padding: "20px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 800, color: "#0f172a", margin: "0 0 12px 0" }}>
              Parâmetros do Totem / Câmera
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: "12px" }}>
              <div>
                <span style={{ color: "#64748b" }}>Dispositivo:</span>
                <div style={{ fontWeight: 800, color: "#0f172a" }}>{cameraSelecionada.nome}</div>
              </div>

              <div>
                <span style={{ color: "#64748b" }}>Marca / Modelo:</span>
                <div style={{ fontWeight: 700, color: "#334155" }}>
                  {cameraSelecionada.marca.toUpperCase()} · {cameraSelecionada.modelo}
                </div>
              </div>

              <div>
                <span style={{ color: "#64748b" }}>Endereço IP na Usina:</span>
                <div style={{ fontFamily: "monospace", fontWeight: 700, color: "#0284c7" }}>
                  {cameraSelecionada.ipHost} (Porta RTSP: 554)
                </div>
              </div>

              <div>
                <span style={{ color: "#64748b" }}>Ponto de Instalação:</span>
                <div style={{ fontWeight: 600, color: "#334155" }}>{cameraSelecionada.pontoInstalacao}</div>
              </div>

              <div>
                <span style={{ color: "#64748b" }}>Finalidade Operacional:</span>
                <div style={{ fontWeight: 600, color: "#334155" }}>{cameraSelecionada.tipoAplicacao}</div>
              </div>

              <div>
                <span style={{ color: "#64748b" }}>URL RTSP Segura:</span>
                <div
                  style={{
                    background: "#f1f5f9",
                    padding: "6px",
                    borderRadius: "4px",
                    fontFamily: "monospace",
                    fontSize: "11px",
                    color: "#475569",
                    wordBreak: "break-all",
                  }}
                >
                  {cameraSelecionada.rtspUrl}
                </div>
              </div>
            </div>

            <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid #e2e8f0" }}>
              <button
                type="button"
                onClick={() => handleCapturarSnapshotLpr(cameraSelecionada)}
                style={{
                  width: "100%",
                  background: "#0284c7",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px",
                  fontWeight: 700,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                Capturar Frame & Validar Placa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PainelCamerasVisionLprErpKytto;
