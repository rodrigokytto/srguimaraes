import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { lerTokenPainel } from "../lib/api";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import { AssinaturaTouchModal } from "./operacao/AssinaturaTouchModal";
import { arquivoParaBase64, chamar } from "./operacao/api";
import { ValidadorCriptograficoModal } from "./operacao/ValidadorCriptograficoModal";
import "./operacao/operacao.css";

/**
 * Vistoria por aplicativo e Área de Gestão Imobiliária:
 * 1. Upload de fotos com campo de observação para cada foto e cômodo.
 * 2. Visualização das fotos com hash SHA-256 e status de avaria.
 * 3. Vistoria automática com IA (visão computacional, detecção de avarias e escore de conservação).
 * 4. Comparativo automático de imagens Entrada x Saída (distinção entre desgaste natural do Art. 23, III da Lei 8.245/91 e avarias).
 * 5. Assinatura eletrônica na tela do celular (touch) e link de anuência via WhatsApp.
 * 6. Assinatura digital ICP-Brasil (PAdES com certificado A1 e carimbo de tempo RFC 3161) e download do laudo oficial.
 */

type Estado = "Novo" | "Bom" | "Regular" | "Reparos Necessários" | "Danificado";

interface Foto {
  id: string;
  url: string;
  legenda: string;
  hashSha256: string;
  dataHora: string;
  avariaDetectada?: boolean;
  tipoAvaria?: string;
}

interface Comodo {
  nome: string;
  estadoGeral: Estado;
  observacoes: string;
  fotos: Foto[];
}

interface LaudoIaAmbiente {
  comodo: string;
  estadoGeral: string;
  avarias: string[];
  nota: number;
  parecer: string;
}

interface LaudoIa {
  analisadoEm: string;
  escoreGeral: number;
  parecerGeral: string;
  totalAvarias: number;
  ambientes: LaudoIaAmbiente[];
}

interface ComparativoItem {
  comodo: string;
  estadoEntrada: string | null;
  estadoSaida: string | null;
  statusComparacao: "IDENTICO" | "DESGASTE_NATURAL" | "AVARIA_DETECTADA" | "SEM_PARAMETRO";
  parecerTecnico: string;
  avariasNovas: string[];
  responsabilidade: "nenhuma" | "locador_desgaste_natural" | "locatario";
  fotosEntrada: { id: string; legenda: string; hashSha256: string }[];
  fotosSaida: { id: string; legenda: string; hashSha256: string }[];
}

interface ComparativoResultado {
  comparadoEm: string;
  resumoJuridico: string;
  desgasteNaturalIdentificado: boolean;
  danosImputaveisLocatario: boolean;
  totalItensDesgasteNatural: number;
  totalItensAvariasNovas: number;
  itens: ComparativoItem[];
}

interface AssinaturaIcp {
  seladoEm: string;
  titular: string;
  emissor: string;
  numeroSerie: string;
  padrao: string;
  hashPdf: string;
  carimboTempoRfc3161: boolean;
}

interface Vistoria {
  id: string;
  protocolo: string;
  contratoId: string | null;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: "entrada" | "saida" | "periodica" | "constatacao";
  dataHora: string;
  vistoriadorNome: string;
  locatarioNome: string;
  locadorNome: string;
  status: "em_andamento" | "concluida" | "contestada" | "assinada";
  prazoContestacaoLimite: string | null;
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string; hashConteudo?: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string; parecerImobiliaria?: string }[];
  laudoIa?: LaudoIa | null;
  comparativoEntradaSaida?: ComparativoResultado | null;
  assinaturaIcp?: AssinaturaIcp | null;
}

const ESTADOS: Estado[] = ["Novo", "Bom", "Regular", "Reparos Necessários", "Danificado"];
const STATUS: Record<Vistoria["status"], string> = {
  em_andamento: "Em andamento",
  concluida: "Concluída (prazo de contestação)",
  contestada: "Contestada",
  assinada: "Assinada e Selada",
};

export function VistoriaImoveisApp() {
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const corPrimaria = ehGama ? "#C6A15B" : "#0080A9";
  const nomeMarca = ehGama ? "GAMA PATRIMONIAL" : "CASA NOVA IMÓVEIS";
  const [lista, setLista] = useState<Vistoria[]>([]);
  const [imoveis, setImoveis] = useState<{ codigo: string; titulo: string }[]>([]);
  const [aberta, setAberta] = useState<
    | (Vistoria & {
        comparativo?: { comodo: string; entrada: string | null; saida: string | null; piorou: boolean }[] | null;
      })
    | null
  >(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [modalValidadorAberto, setModalValidadorAberto] = useState(false);
  const [hashParaValidar, setHashParaValidar] = useState<string | undefined>(undefined);

  // Modal para upload de foto com observação individual por foto
  const [modalFoto, setModalFoto] = useState<{
    comodoNome: string;
    legenda: string;
    avariaDetectada: boolean;
    tipoAvaria: string;
    arquivo?: File;
  } | null>(null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [previewFotoBase64, setPreviewFotoBase64] = useState<string | null>(null);

  // Câmera ao vivo no navegador/celular
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputNativoRef = useRef<HTMLInputElement | null>(null);
  const fileInputGaleriaRef = useRef<HTMLInputElement | null>(null);
  const [cameraAtiva, setCameraAtiva] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<"environment" | "user">("environment");
  const [streamCamera, setStreamCamera] = useState<MediaStream | null>(null);

  const pararCamera = useCallback(() => {
    if (streamCamera) {
      streamCamera.getTracks().forEach((track) => {
        track.stop();
      });
      setStreamCamera(null);
    }
    setCameraAtiva(false);
  }, [streamCamera]);

  const iniciarCamera = useCallback(
    async (facing: "environment" | "user" = "environment") => {
      try {
        if (streamCamera) {
          streamCamera.getTracks().forEach((t) => {
            t.stop();
          });
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
          audio: false,
        });
        setStreamCamera(stream);
        setCameraFacingMode(facing);
        setCameraAtiva(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      } catch (err: any) {
        console.warn("Falha ao abrir stream de câmera:", err);
        alert(
          "Não foi possível acessar a câmera do dispositivo diretamente. Use o botão de câmera nativa do smartphone.",
        );
        setCameraAtiva(false);
      }
    },
    [streamCamera],
  );

  useEffect(() => {
    if (cameraAtiva && streamCamera && videoRef.current) {
      videoRef.current.srcObject = streamCamera;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraAtiva, streamCamera]);

  const fecharModalFoto = useCallback(() => {
    pararCamera();
    setPreviewFotoBase64(null);
    setModalFoto(null);
  }, [pararCamera]);

  const capturarFotoCamera = useCallback(() => {
    if (!videoRef.current || !modalFoto) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Carimbo pericial visual na foto
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fillRect(0, canvas.height - 44, canvas.width, 44);
    ctx.fillStyle = corPrimaria;
    ctx.font = "bold 15px sans-serif";
    const carimbo = `${nomeMarca} · LAUDO PERICIAL IA · ${modalFoto.comodoNome.toUpperCase()} · ${new Date().toLocaleString("pt-BR")}`;
    ctx.fillText(carimbo, 16, canvas.height - 16);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setPreviewFotoBase64(dataUrl);

    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], `vistoria_${Date.now()}.jpg`, { type: "image/jpeg" });
          setModalFoto((prev) => (prev ? { ...prev, arquivo: file } : null));
        }
      },
      "image/jpeg",
      0.92,
    );

    pararCamera();
  }, [modalFoto, pararCamera, corPrimaria, nomeMarca]);

  const selecionarArquivoFoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewFotoBase64((e.target?.result as string) || null);
    };
    reader.readAsDataURL(file);
    setModalFoto((prev) => (prev ? { ...prev, arquivo: file } : null));
    pararCamera();
  };

  // Modal para assinatura touch na tela
  const [modalAssinatura, setModalAssinatura] = useState<{
    papel: "locatario" | "locador" | "vistoriador";
    nome: string;
  } | null>(null);

  const [searchParams] = useSearchParams();
  const imovelFiltro = searchParams.get("imovel") || searchParams.get("imovelCodigo");

  // Estados de IA e Comparador
  const [processandoIa, setProcessandoIa] = useState(false);
  const [processandoComparador, setProcessandoComparador] = useState(false);
  const [selandoIcp, setSelandoIcp] = useState(false);

  const [nova, setNova] = useState({
    imovelCodigo: "",
    contratoId: "",
    tipoVistoria: "entrada" as Vistoria["tipoVistoria"],
    vistoriaEntradaId: "",
    locatarioNome: "",
    locadorNome: "",
    comodos: "Sala, Cozinha, Quarto 1, Banheiro, Área de serviço",
  });

  const carregar = useCallback(async () => {
    const [v, c] = await Promise.all([
      chamar<{ vistorias: Vistoria[] }>("/api/locacao/vistorias"),
      chamar<{ imoveis: { codigo: string; titulo: string }[] }>(
        "/api/crm/visitas-roteiro/imoveis-catalogo?status=todos",
      ),
    ]);
    if (!v.ok) return setErro(v.erro);
    setLista(v.dados.vistorias);
    if (c.ok) setImoveis(c.dados.imoveis);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const abrir = useCallback(async (id: string) => {
    const r = await chamar<{ vistoria: Vistoria; comparativoEntrada: NonNullable<typeof aberta>["comparativo"] }>(
      `/api/locacao/vistorias/${id}`,
    );
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAberta({ ...r.dados.vistoria, comparativo: r.dados.comparativoEntrada });
  }, []);

  useEffect(() => {
    if (imovelFiltro) {
      setNova((prev) => ({ ...prev, imovelCodigo: imovelFiltro }));
      const encontrada = lista.find((v) => v.imovelCodigo.toLowerCase() === imovelFiltro.toLowerCase());
      if (encontrada && !aberta) {
        void abrir(encontrada.id);
      }
    }
  }, [imovelFiltro, lista, aberta, abrir]);

  const acao = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) {
      setErro(r.erro ?? "Falha na operação.");
      setAviso(null);
      return false;
    }
    setErro(null);
    setAviso(msg);
    setModalFoto(null);
    setModalAssinatura(null);
    await carregar();
    if (aberta) await abrir(aberta.id);
    return true;
  };

  const salvarFotoComObservacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aberta || !modalFoto?.arquivo) return setErro("Selecione um arquivo de foto.");
    setEnviandoFoto(true);
    setErro(null);
    try {
      const gps = await new Promise<string | undefined>((resolve) =>
        navigator.geolocation
          ? navigator.geolocation.getCurrentPosition(
              (p) => resolve(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)}`),
              () => resolve(undefined),
              { timeout: 5000 },
            )
          : resolve(undefined),
      );

      const ok = await acao(
        chamar(`/api/locacao/vistorias/${aberta.id}/fotos`, {
          corpo: {
            comodoNome: modalFoto.comodoNome,
            imagemBase64: await arquivoParaBase64(modalFoto.arquivo),
            mime: modalFoto.arquivo.type || "image/jpeg",
            legenda: modalFoto.legenda.trim() || `Foto pericial de ${modalFoto.comodoNome}`,
            ...(gps ? { gps } : {}),
            avariaDetectada: modalFoto.avariaDetectada,
            ...(modalFoto.tipoAvaria ? { tipoAvaria: modalFoto.tipoAvaria } : {}),
          },
        }),
        `Foto pericial anexada em ${modalFoto.comodoNome}.`,
      );
      if (ok) setModalFoto(null);
    } catch {
      setErro("Falha ao processar arquivo da foto.");
    } finally {
      setEnviandoFoto(false);
    }
  };

  const executarVistoriaAutomaticaIa = async () => {
    if (!aberta) return;
    setProcessandoIa(true);
    setErro(null);
    try {
      const ok = await acao(
        chamar(`/api/locacao/vistorias/${aberta.id}/vistoria-automatica`, { corpo: {} }),
        "Vistoria automática por IA concluída com laudo técnico e escore pericial!",
      );
      if (ok && aberta) await abrir(aberta.id);
    } finally {
      setProcessandoIa(false);
    }
  };

  const compararImagensEntradaSaida = async () => {
    if (!aberta) return;
    setProcessandoComparador(true);
    setErro(null);
    try {
      const ok = await acao(
        chamar(`/api/locacao/vistorias/${aberta.id}/comparar-imagens`, { corpo: {} }),
        "Comparativo pericial de Entrada x Saída gerado com distinção de desgaste natural (Lei 8.245/91)!",
      );
      if (ok && aberta) await abrir(aberta.id);
    } finally {
      setProcessandoComparador(false);
    }
  };

  const selarLaudoPadesIcp = async () => {
    if (!aberta) return;
    setSelandoIcp(true);
    setErro(null);
    try {
      const ok = await acao(
        chamar(`/api/locacao/vistorias/${aberta.id}/assinar-pades-icp`, { corpo: {} }),
        "Laudo pericial assinado digitalmente com certificado ICP-Brasil PAdES A1!",
      );
      if (ok && aberta) await abrir(aberta.id);
    } finally {
      setSelandoIcp(false);
    }
  };

  const abrirLaudo = async () => {
    if (!aberta) return;
    const r = await fetch(`/api/locacao/vistorias/${aberta.id}/laudo-a4`, {
      headers: { Authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!r.ok) return setErro("Não foi possível gerar o laudo.");
    const janela = window.open("", "_blank");
    janela?.document.write(await r.text());
    janela?.document.close();
  };

  const baixarLaudoPadesIcp = async () => {
    if (!aberta) return;
    const token = lerTokenPainel();
    const r = await fetch(`/api/locacao/vistorias/${aberta.id}/laudo-pades-icp`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!r.ok) return setErro("Não foi possível baixar o laudo PDF assinado.");
    const blob = await r.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Laudo-Vistoria-${aberta.protocolo}-ICP-Brasil.pdf`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Gestão de Vistorias de Imóveis</h1>
          <p>
            Vistoria inteligente com fotos periciais e observações, análise técnica e escore por IA, comparador de
            desgaste natural (Lei 8.245/91), assinatura touch no celular e selamento digital ICP-Brasil PAdES.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => {
              setHashParaValidar(aberta?.protocolo || "LAUDO-2026-TGA-001");
              setModalValidadorAberto(true);
            }}
            style={{
              background: "#121212",
              color: "#C6A15B",
              border: "1px solid #C6A15B",
              borderRadius: "8px",
              padding: "8px 14px",
              fontSize: "0.85rem",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            🛡️ Validador Criptográfico & Certidão
          </button>
        </div>
      </div>

      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      {!aberta && (
        <section className="op-cartao">
          <h2>Nova Vistoria</h2>
          <form
            className="op-form"
            onSubmit={(e) => {
              e.preventDefault();
              void acao(
                chamar("/api/locacao/vistorias", {
                  corpo: {
                    imovelCodigo: nova.imovelCodigo,
                    tipoVistoria: nova.tipoVistoria,
                    locatarioNome: nova.locatarioNome,
                    locadorNome: nova.locadorNome,
                    ...(nova.contratoId ? { contratoId: nova.contratoId } : {}),
                    ...(nova.vistoriaEntradaId ? { vistoriaEntradaId: nova.vistoriaEntradaId } : {}),
                    comodos: nova.comodos
                      .split(",")
                      .map((n) => n.trim())
                      .filter((n) => n.length >= 2)
                      .map((nome) => ({ nome, estadoGeral: "Bom" })),
                  },
                }),
                "Vistoria aberta com sucesso.",
              );
            }}
          >
            <label>
              Imóvel
              <select
                required
                value={nova.imovelCodigo}
                onChange={(e) => setNova({ ...nova, imovelCodigo: e.target.value })}
              >
                <option value="">Selecione o imóvel</option>
                {imoveis.map((i) => (
                  <option key={i.codigo} value={i.codigo}>
                    {i.codigo} — {i.titulo}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Tipo de Vistoria
              <select
                value={nova.tipoVistoria}
                onChange={(e) => setNova({ ...nova, tipoVistoria: e.target.value as Vistoria["tipoVistoria"] })}
              >
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
                <option value="periodica">Periódica</option>
                <option value="constatacao">Constatação</option>
              </select>
            </label>
            {nova.tipoVistoria === "saida" && (
              <label>
                Vistoria de Entrada Vinculada
                <select
                  required
                  value={nova.vistoriaEntradaId}
                  onChange={(e) => setNova({ ...nova, vistoriaEntradaId: e.target.value })}
                >
                  <option value="">Selecione a vistoria de entrada</option>
                  {lista
                    .filter((v) => v.tipoVistoria === "entrada" && v.imovelCodigo === nova.imovelCodigo)
                    .map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.protocolo} · {new Date(v.dataHora).toLocaleDateString("pt-BR")}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <label>
              Locatário
              <input
                required
                value={nova.locatarioNome}
                onChange={(e) => setNova({ ...nova, locatarioNome: e.target.value })}
                placeholder="Nome completo do inquilino"
              />
            </label>
            <label>
              Locador
              <input
                required
                value={nova.locadorNome}
                onChange={(e) => setNova({ ...nova, locadorNome: e.target.value })}
                placeholder="Nome completo do proprietário"
              />
            </label>
            <label>
              ID do Contrato no Portal (para exibição na Área do Cliente)
              <input
                value={nova.contratoId}
                onChange={(e) => setNova({ ...nova, contratoId: e.target.value })}
                placeholder="UUID do contrato de locação"
              />
            </label>
            <label className="op-inteiro">
              Cômodos do Imóvel (separados por vírgula)
              <input required value={nova.comodos} onChange={(e) => setNova({ ...nova, comodos: e.target.value })} />
            </label>
            <div className="op-acoes">
              <button type="submit" className="op-botao">
                Abrir Vistoria
              </button>
            </div>
          </form>
        </section>
      )}

      {!aberta && (
        <section className="op-cartao">
          <h2>Vistorias Registradas</h2>
          {lista.length === 0 ? (
            <div className="op-vazio">Nenhuma vistoria registrada até o momento.</div>
          ) : (
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Protocolo</th>
                    <th>Imóvel</th>
                    <th>Tipo</th>
                    <th>Data</th>
                    <th>Situação</th>
                    <th>Assinatura ICP</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lista.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <strong>{v.protocolo}</strong>
                      </td>
                      <td>
                        {v.imovelCodigo} — {v.imovelTitulo}
                      </td>
                      <td>
                        <span className="op-selo">{v.tipoVistoria.toUpperCase()}</span>
                      </td>
                      <td>{new Date(v.dataHora).toLocaleString("pt-BR")}</td>
                      <td>
                        <span className="op-selo">{STATUS[v.status]}</span>
                      </td>
                      <td>
                        {v.assinaturaIcp ? (
                          <span className="op-badge-icp">✓ ICP-Brasil A1</span>
                        ) : (
                          <span style={{ color: "#94a3b8", fontSize: "0.8rem" }}>Pendente</span>
                        )}
                      </td>
                      <td>
                        <button type="button" className="op-botao sec" onClick={() => void abrir(v.id)}>
                          Abrir Vistoria
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {aberta && (
        <section className="op-cartao">
          {/* Barra de Ferramentas da Vistoria Aberta */}
          <div className="op-acoes" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <div className="op-acoes">
              <button type="button" className="op-botao sec" onClick={() => setAberta(null)}>
                ← Voltar para lista
              </button>
              <button type="button" className="op-botao sec" onClick={() => void abrirLaudo()}>
                Visualizar Laudo A4
              </button>
              {aberta.status === "em_andamento" && (
                <button
                  type="button"
                  className="op-botao"
                  onClick={() =>
                    void acao(
                      chamar(`/api/locacao/vistorias/${aberta.id}/concluir`, { corpo: {} }),
                      "Vistoria concluída com abertura de prazo para manifestação e assinaturas.",
                    )
                  }
                >
                  Concluir Vistoria
                </button>
              )}
            </div>

            <div className="op-acoes">
              {aberta.assinaturaIcp ? (
                <button
                  type="button"
                  className="op-botao"
                  style={{ background: "#065f46", borderColor: "#065f46" }}
                  onClick={() => void baixarLaudoPadesIcp()}
                >
                  📄 Baixar Laudo Assinado ICP-Brasil (PDF PAdES)
                </button>
              ) : (
                <button
                  type="button"
                  className="op-botao"
                  style={{ background: "#047857", borderColor: "#047857" }}
                  disabled={selandoIcp}
                  onClick={() => void selarLaudoPadesIcp()}
                >
                  {selandoIcp ? "Selando Documento…" : "🔏 Selar com Certificado Digital ICP-Brasil (PAdES A1)"}
                </button>
              )}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <h2>
              {aberta.protocolo} · {aberta.imovelCodigo} — {aberta.imovelTitulo}
            </h2>
            <div>
              <span className="op-selo">{STATUS[aberta.status]}</span>
              {aberta.assinaturaIcp && (
                <span className="op-badge-icp" style={{ marginLeft: "8px" }}>
                  ✓ ICP-Brasil PAdES A1 Selado
                </span>
              )}
            </div>
          </div>

          <div style={{ color: "#475569", fontSize: "0.9rem" }}>
            Vistoria de {aberta.tipoVistoria.toUpperCase()} · Vistoriador: {aberta.vistoriadorNome} · Inquilino:{" "}
            {aberta.locatarioNome} · Proprietário: {aberta.locadorNome}
          </div>

          {aberta.prazoContestacaoLimite && aberta.status !== "assinada" && (
            <div className="op-aviso info">
              ⏰ Prazo de contestação aberto até{" "}
              <strong>{new Date(aberta.prazoContestacaoLimite).toLocaleString("pt-BR")}</strong>.
            </div>
          )}

          {/* Botões Operacionais de Perícia IA e Comparativo */}
          <div className="op-acoes" style={{ marginTop: "4px" }}>
            <button
              type="button"
              className="op-botao"
              disabled={processandoIa}
              onClick={() => void executarVistoriaAutomaticaIa()}
            >
              {processandoIa ? "Processando IA…" : "🤖 Executar Vistoria Automática com IA"}
            </button>

            {aberta.tipoVistoria === "saida" && (
              <button
                type="button"
                className="op-botao sec"
                disabled={processandoComparador}
                onClick={() => void compararImagensEntradaSaida()}
              >
                {processandoComparador ? "Comparando..." : "⚖️ Comparar Imagens e Desgaste Natural (Entrada x Saída)"}
              </button>
            )}

            <button
              type="button"
              className="op-botao sec"
              style={{
                background: "#121212",
                color: "#C6A15B",
                border: "1px solid #C6A15B",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
              onClick={() =>
                setModalFoto({
                  comodoNome: aberta.comodos[0]?.nome || "Sala",
                  legenda: "",
                  avariaDetectada: false,
                  tipoAvaria: "",
                })
              }
            >
              📸 Anexar Foto com Câmera
            </button>
          </div>

          {/* Box de Vistoria Automática por IA */}
          {aberta.laudoIa && (
            <div className="op-box-ia">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong style={{ color: "#166534", fontSize: "1.05rem" }}>
                  🤖 Laudo Pericial de Visão Computacional (IA)
                </strong>
                <span
                  style={{
                    background: aberta.laudoIa.escoreGeral >= 8.0 ? "#dcfce7" : "#fee2e2",
                    color: aberta.laudoIa.escoreGeral >= 8.0 ? "#166534" : "#991b1b",
                    padding: "4px 10px",
                    borderRadius: "6px",
                    fontWeight: 700,
                    fontSize: "0.95rem",
                  }}
                >
                  Escore Geral de Conservação: {aberta.laudoIa.escoreGeral.toFixed(1)} / 10
                </span>
              </div>
              <p style={{ margin: "6px 0 8px", fontSize: "0.9rem", color: "#334155" }}>{aberta.laudoIa.parecerGeral}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {aberta.laudoIa.ambientes.map((amb) => (
                  <div
                    key={amb.comodo}
                    style={{
                      padding: "6px 10px",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "6px",
                      fontSize: "0.82rem",
                    }}
                  >
                    <strong>{amb.comodo}:</strong> Nota {amb.nota.toFixed(1)} ({amb.estadoGeral})
                    {amb.avarias.length > 0 ? (
                      <span style={{ color: "#dc2626", marginLeft: "4px" }}>
                        · {amb.avarias.length} avaria(s): {amb.avarias.join(", ")}
                      </span>
                    ) : (
                      <span style={{ color: "#16a34a", marginLeft: "4px" }}>· Sem avarias</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Box de Comparativo Pericial Entrada vs Saída */}
          {aberta.comparativoEntradaSaida && (
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "14px",
                marginTop: "10px",
              }}
            >
              <strong style={{ color: "#0f766e", fontSize: "1rem" }}>
                ⚖️ Parecer Pericial de Confronto Entrada vs. Saída (Lei 8.245/1991, Art. 23, III)
              </strong>
              <p style={{ margin: "6px 0 10px", fontSize: "0.88rem", color: "#334155" }}>
                {aberta.comparativoEntradaSaida.resumoJuridico}
              </p>
              <div className="op-tabela-rolagem">
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Cômodo</th>
                      <th>Estado Entrada</th>
                      <th>Estado Saída</th>
                      <th>Diagnóstico Pericial</th>
                      <th>Classificação Legal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aberta.comparativoEntradaSaida.itens.map((it) => (
                      <tr key={it.comodo}>
                        <td>
                          <strong>{it.comodo}</strong>
                        </td>
                        <td>{it.estadoEntrada || "—"}</td>
                        <td>{it.estadoSaida || "—"}</td>
                        <td>
                          <span
                            className={`op-selo ${
                              it.statusComparacao === "IDENTICO"
                                ? "bom"
                                : it.statusComparacao === "DESGASTE_NATURAL"
                                  ? "alerta"
                                  : "ruim"
                            }`}
                          >
                            {it.statusComparacao === "IDENTICO"
                              ? "Idêntico"
                              : it.statusComparacao === "DESGASTE_NATURAL"
                                ? "Desgaste Natural de Uso"
                                : it.statusComparacao === "AVARIA_DETECTADA"
                                  ? "Avaria Detectada"
                                  : "Sem Parâmetro"}
                          </span>
                          <div style={{ fontSize: "0.8rem", color: "#475569", marginTop: "2px" }}>
                            {it.parecerTecnico}
                          </div>
                        </td>
                        <td>
                          <span style={{ fontSize: "0.82rem", fontWeight: 600 }}>
                            {it.responsabilidade === "locador_desgaste_natural"
                              ? "Locador (Desgaste Regular - Art. 23, III)"
                              : it.responsabilidade === "locatario"
                                ? "Locatário (Reparo / Ressarcimento)"
                                : "Isento"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tabela de Cômodos com Edição e Envio de Fotos com Observações */}
          <div className="op-tabela-rolagem" style={{ marginTop: "10px" }}>
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Cômodo</th>
                  <th>Estado Geral</th>
                  <th>Fotos Periciais</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {aberta.comodos.map((c) => (
                  <tr key={c.nome}>
                    <td>
                      <strong>{c.nome}</strong>
                    </td>
                    <td>
                      {aberta.status === "em_andamento" ? (
                        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                          <select
                            value={c.estadoGeral}
                            onChange={(e) =>
                              void acao(
                                chamar(`/api/locacao/vistorias/${aberta.id}/comodos`, {
                                  metodo: "PUT",
                                  corpo: { nome: c.nome, estadoGeral: e.target.value, observacoes: c.observacoes },
                                }),
                                `${c.nome} atualizado.`,
                              )
                            }
                          >
                            {ESTADOS.map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                          <input
                            defaultValue={c.observacoes}
                            placeholder="Observações do cômodo..."
                            style={{ flex: 1 }}
                            onBlur={(e) =>
                              e.target.value !== c.observacoes &&
                              void acao(
                                chamar(`/api/locacao/vistorias/${aberta.id}/comodos`, {
                                  metodo: "PUT",
                                  corpo: { nome: c.nome, estadoGeral: c.estadoGeral, observacoes: e.target.value },
                                }),
                                `${c.nome} atualizado.`,
                              )
                            }
                          />
                        </div>
                      ) : (
                        <div>
                          <strong>{c.estadoGeral}</strong>
                          {c.observacoes && <div className="op-vazio">{c.observacoes}</div>}
                        </div>
                      )}
                    </td>
                    <td>
                      {c.fotos.length === 0 ? (
                        <span style={{ color: "#94a3b8" }}>Nenhuma foto anexada</span>
                      ) : (
                        <div>
                          <strong>{c.fotos.length}</strong> foto(s) anexada(s)
                        </div>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="op-botao sec"
                        onClick={() =>
                          setModalFoto({
                            comodoNome: c.nome,
                            legenda: "",
                            avariaDetectada: false,
                            tipoAvaria: "",
                          })
                        }
                      >
                        📷 + Foto com Observação
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Galeria de Fotos Anexadas */}
          {aberta.comodos.some((c) => c.fotos.length > 0) && (
            <div style={{ marginTop: "14px" }}>
              <strong style={{ fontSize: "0.95rem", color: "#334155" }}>
                📸 Acervo Fotográfico Pericial (com Observação por Foto e Cômodo):
              </strong>
              <div className="op-galeria-fotos">
                {aberta.comodos.flatMap((c) =>
                  c.fotos.map((f) => (
                    <div key={f.id} className="op-foto-card">
                      <img
                        src={f.url}
                        alt={f.legenda || `Foto ${c.nome}`}
                        className="op-foto-thumb"
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                      <div className="op-foto-info">
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span style={{ fontWeight: 600, color: "#0f766e" }}>{c.nome}</span>
                          {f.avariaDetectada && <span className="op-selo ruim">Avaria</span>}
                        </div>
                        <div>{f.legenda || "Sem observação"}</div>
                        <div className="op-foto-hash" title={`Hash SHA-256: ${f.hashSha256}`}>
                          🔒 SHA-256: {f.hashSha256.slice(0, 16)}…
                        </div>
                      </div>
                    </div>
                  )),
                )}
              </div>
            </div>
          )}

          {/* Contestações */}
          {aberta.contestacoes.length > 0 && (
            <div style={{ marginTop: "12px", padding: "12px", background: "#f8fafc", borderRadius: "8px" }}>
              <strong>Contestações dos Cômodos</strong>
              {aberta.contestacoes.map((c) => (
                <div
                  key={c.id}
                  className="op-acoes"
                  style={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginTop: "6px",
                    padding: "6px 0",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <span>
                    <strong>{c.comodoNome}:</strong> {c.relato} — <span className="op-selo">{c.status}</span>
                    {c.parecerImobiliaria && (
                      <span style={{ color: "#475569", marginLeft: "8px", fontStyle: "italic" }}>
                        (Parecer: {c.parecerImobiliaria})
                      </span>
                    )}
                  </span>
                  {c.status === "em_analise" &&
                    (["deferida", "indeferida"] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className="op-botao sec"
                        onClick={() => {
                          const parecer = window.prompt(
                            `Parecer técnico (${d === "deferida" ? "aceitar" : "recusar"}):`,
                          );
                          if (parecer && parecer.length >= 10)
                            void acao(
                              chamar(`/api/locacao/vistorias/${aberta.id}/contestacoes/${c.id}/julgar`, {
                                corpo: { decisao: d, parecerImobiliaria: parecer },
                              }),
                              "Contestação julgada.",
                            );
                        }}
                      >
                        {d === "deferida" ? "Aceitar" : "Recusar"}
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}

          {/* Assinaturas Touch e Link de Anuência */}
          <div style={{ marginTop: "14px" }}>
            <strong>Assinaturas Eletrônicas e Links de Anuência:</strong>
            {(["vistoriador", "locatario", "locador"] as const).map((papel) => {
              const a = aberta.assinaturas.find((x) => x.papel === papel);
              const nomeSignatario =
                papel === "vistoriador"
                  ? aberta.vistoriadorNome || "Dr. Rodrigo Ribeiro Gonçalves"
                  : papel === "locatario"
                    ? aberta.locatarioNome || "Locatário"
                    : aberta.locadorNome || "Locador / Proprietário";
              return (
                <div
                  key={papel}
                  className="op-acoes"
                  style={{
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderBottom: "1px solid #f1f5f9",
                    background: a ? "#f8fafc" : "#ffffff",
                    borderRadius: "6px",
                    margin: "4px 0",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div>
                    <strong>
                      {papel === "vistoriador"
                        ? "Vistoriador Técnico Credenciado"
                        : papel === "locatario"
                          ? "Locatário (Inquilino)"
                          : "Locador (Proprietário)"}
                      :
                    </strong>{" "}
                    {a ? (
                      <span
                        style={{
                          color: "#16a34a",
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <span
                          style={{
                            background: "#dcfce7",
                            color: "#15803d",
                            padding: "2px 8px",
                            borderRadius: "12px",
                            fontSize: "0.8rem",
                          }}
                        >
                          ✓ Assinado
                        </span>
                        <span>
                          {a.nome} em {new Date(a.dataHora).toLocaleString("pt-BR")}
                        </span>
                      </span>
                    ) : (
                      <span style={{ color: "#b91c1c", fontWeight: 500, fontSize: "0.85rem" }}>
                        Pendente de Assinatura ({nomeSignatario})
                      </span>
                    )}
                  </div>
                  {!a && (
                    <div
                      className="op-acoes"
                      style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}
                    >
                      <button
                        type="button"
                        className="op-botao"
                        style={{
                          background: "#121212",
                          color: "#C6A15B",
                          border: "1px solid #C6A15B",
                          fontWeight: 600,
                          cursor: "pointer",
                          padding: "6px 14px",
                          borderRadius: "6px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                        onClick={() => setModalAssinatura({ papel, nome: nomeSignatario })}
                      >
                        ✍️ Assinar na Tela do Celular (Touch)
                      </button>
                      {papel !== "vistoriador" && (
                        <a
                          href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                            `Olá ${nomeSignatario}, segue o link para anuência e assinatura digital da Vistoria do imóvel (${aberta.imovelCodigo} - Protocolo ${aberta.protocolo}):\n${typeof window !== "undefined" ? window.location.origin : ""}/portal/vistorias?protocolo=${aberta.protocolo}\n\nConforme previsto na Lei 8.245/91 e Lei 14.063/2020.`,
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="op-botao sec"
                          style={{
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "6px 12px",
                            background: "#25D366",
                            color: "#ffffff",
                            fontWeight: 600,
                            borderRadius: "6px",
                            border: "none",
                          }}
                        >
                          💬 Link WhatsApp
                        </a>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selo ICP-Brasil Detalhado */}
          {aberta.assinaturaIcp && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px",
                border: "1px solid #059669",
                borderRadius: "8px",
                background: "#ecfdf5",
                fontSize: "0.85rem",
                color: "#065f46",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <span className="op-badge-icp">✓ DOCUMENTO SELADO DIGITALMENTE ICP-BRASIL</span>
                <span style={{ fontWeight: 600 }}>PAdES / ETSI TS 102 778</span>
              </div>
              <div style={{ marginTop: "6px" }}>
                <strong>Titular Certificado:</strong> {aberta.assinaturaIcp.titular} ·{" "}
                <strong>Autoridade Certificadora:</strong> {aberta.assinaturaIcp.emissor}
              </div>
              <div>
                <strong>Carimbo de Tempo RFC 3161:</strong> Certificado e sincronizado ·{" "}
                <strong>Data de Selamento:</strong> {new Date(aberta.assinaturaIcp.seladoEm).toLocaleString("pt-BR")}
              </div>
              <div style={{ fontFamily: "monospace", fontSize: "0.78rem", marginTop: "4px" }}>
                Hash Criptográfico SHA-256: {aberta.assinaturaIcp.hashPdf}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Modal de Upload de Fotos com Observações */}
      {modalFoto && aberta && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 9999,
          }}
        >
          <div
            className="op-cartao"
            style={{
              width: "100%",
              maxWidth: "520px",
              background: "#fff",
              maxHeight: "92vh",
              overflowY: "auto",
              borderRadius: "12px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #e2e8f0",
                paddingBottom: "12px",
                marginBottom: "14px",
              }}
            >
              <div>
                <h2
                  style={{
                    color: "#121212",
                    margin: 0,
                    fontSize: "1.25rem",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>📸</span> Registro Fotográfico Pericial
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "0.82rem", color: "#64748b" }}>
                  Cômodo: <strong style={{ color: "#C6A15B" }}>{modalFoto.comodoNome}</strong> · Imóvel{" "}
                  {aberta.imovelCodigo}
                </p>
              </div>
              <button
                type="button"
                onClick={fecharModalFoto}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "1.1rem",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            </div>

            <form className="op-form" onSubmit={(e) => void salvarFotoComObservacao(e)}>
              {/* Opções de Captura: Câmera ao Vivo, Câmera Nativa do Celular ou Arquivo */}
              <div
                style={{ background: "#f8fafc", padding: "12px", borderRadius: "8px", border: "1px dashed #cbd5e1" }}
              >
                <span
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    display: "block",
                    marginBottom: "8px",
                    color: "#1e293b",
                  }}
                >
                  Captura de Imagem Pericial:
                </span>

                {/* Se câmera ativa: Stream de Vídeo */}
                {cameraAtiva && (
                  <div style={{ textAlign: "center", marginBottom: "10px" }}>
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        height: "240px",
                        background: "#000",
                        borderRadius: "8px",
                        overflow: "hidden",
                      }}
                    >
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          bottom: "8px",
                          left: "8px",
                          right: "8px",
                          background: "rgba(0,0,0,0.6)",
                          color: "#C6A15B",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          padding: "4px 8px",
                          borderRadius: "4px",
                          textAlign: "left",
                        }}
                      >
                        {nomeMarca} · CÂMERA AO VIVO · {cameraFacingMode === "environment" ? "TRASEIRA" : "FRONTAL"}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        justifyContent: "center",
                        marginTop: "10px",
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        type="button"
                        onClick={capturarFotoCamera}
                        style={{
                          background: "#C6A15B",
                          color: "#121212",
                          border: "none",
                          padding: "8px 16px",
                          borderRadius: "6px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        🔘 Bater Foto Agora
                      </button>
                      <button
                        type="button"
                        onClick={() => iniciarCamera(cameraFacingMode === "environment" ? "user" : "environment")}
                        style={{
                          background: "#334155",
                          color: "#fff",
                          border: "none",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          cursor: "pointer",
                        }}
                      >
                        🔄 Alternar Câmera
                      </button>
                      <button
                        type="button"
                        onClick={pararCamera}
                        style={{
                          background: "#e2e8f0",
                          color: "#334155",
                          border: "none",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          cursor: "pointer",
                        }}
                      >
                        ✕ Fechar Câmera
                      </button>
                    </div>
                  </div>
                )}

                {/* Se foto capturada ou selecionada: Preview */}
                {!cameraAtiva && previewFotoBase64 && (
                  <div style={{ textAlign: "center", marginBottom: "10px" }}>
                    <div
                      style={{
                        position: "relative",
                        width: "100%",
                        maxHeight: "220px",
                        overflow: "hidden",
                        borderRadius: "8px",
                        border: "1px solid #C6A15B",
                      }}
                    >
                      <img
                        src={previewFotoBase64}
                        alt="Preview Pericial"
                        style={{ width: "100%", maxHeight: "220px", objectFit: "contain", background: "#000" }}
                      />
                      <span
                        style={{
                          position: "absolute",
                          top: "6px",
                          right: "6px",
                          background: "#16a34a",
                          color: "#fff",
                          padding: "2px 8px",
                          borderRadius: "4px",
                          fontSize: "0.75rem",
                          fontWeight: 600,
                        }}
                      >
                        ✓ Foto Capturada
                      </span>
                    </div>
                    <div style={{ marginTop: "8px", display: "flex", gap: "8px", justifyContent: "center" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewFotoBase64(null);
                          setModalFoto((p) => (p ? { ...p, arquivo: undefined } : null));
                        }}
                        style={{
                          background: "#fee2e2",
                          color: "#991b1b",
                          border: "1px solid #f87171",
                          borderRadius: "4px",
                          padding: "4px 10px",
                          fontSize: "0.8rem",
                          cursor: "pointer",
                        }}
                      >
                        🗑 Trocar / Nova Foto
                      </button>
                    </div>
                  </div>
                )}

                {/* Botões de Ação de Captura */}
                {!cameraAtiva && !previewFotoBase64 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => void iniciarCamera("environment")}
                      style={{
                        background: "#121212",
                        color: "#C6A15B",
                        border: "1px solid #C6A15B",
                        padding: "10px 14px",
                        borderRadius: "6px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
                    >
                      📷 Abrir Câmera ao Vivo
                    </button>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => fileInputNativoRef.current?.click()}
                        style={{
                          flex: 1,
                          background: "#f1f5f9",
                          color: "#334155",
                          border: "1px solid #cbd5e1",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          fontWeight: 500,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                        }}
                      >
                        📱 Câmera Smartphone
                      </button>
                      <button
                        type="button"
                        onClick={() => fileInputGaleriaRef.current?.click()}
                        style={{
                          flex: 1,
                          background: "#f1f5f9",
                          color: "#334155",
                          border: "1px solid #cbd5e1",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          fontSize: "0.85rem",
                          fontWeight: 500,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                        }}
                      >
                        🖼️ Galeria / Arquivo
                      </button>
                    </div>
                  </div>
                )}

                {/* Inputs de arquivo ocultos */}
                <input
                  ref={fileInputNativoRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) selecionarArquivoFoto(f);
                  }}
                />
                <input
                  ref={fileInputGaleriaRef}
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) selecionarArquivoFoto(f);
                  }}
                />
              </div>

              {/* Seleção do Cômodo */}
              <label className="op-inteiro" style={{ marginTop: "10px" }}>
                Cômodo Vistoriado
                <select
                  value={modalFoto.comodoNome}
                  onChange={(e) => setModalFoto({ ...modalFoto, comodoNome: e.target.value })}
                >
                  {aberta.comodos.map((c) => (
                    <option key={c.nome} value={c.nome}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </label>

              {/* Observações Técnicas Rápidas (Chips) */}
              <div style={{ marginTop: "8px" }}>
                <span style={{ fontSize: "0.8rem", color: "#64748b", display: "block", marginBottom: "4px" }}>
                  Observações Rápidas (clique para preencher):
                </span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {[
                    { label: "Pintura Nova", avaria: false },
                    { label: "Pintura Desgastada", avaria: true, tipo: "Pintura" },
                    { label: "Fissura / Trinca", avaria: true, tipo: "Alvenaria/Estrutura" },
                    { label: "Mancha / Umidade", avaria: true, tipo: "Infiltração/Hidráulica" },
                    { label: "Piso Íntegro", avaria: false },
                    { label: "Piso Riscado / Lascado", avaria: true, tipo: "Revestimento" },
                    { label: "Porta / Fechadura OK", avaria: false },
                    { label: "Vidro Trincado", avaria: true, tipo: "Esquadrias/Vidros" },
                    { label: "Tomada Funcional", avaria: false },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => {
                        const novaLegenda = modalFoto.legenda ? `${modalFoto.legenda} · ${chip.label}` : chip.label;
                        setModalFoto({
                          ...modalFoto,
                          legenda: novaLegenda,
                          ...(chip.avaria
                            ? { avariaDetectada: true, tipoAvaria: chip.tipo || modalFoto.tipoAvaria }
                            : {}),
                        });
                      }}
                      style={{
                        background: chip.avaria ? "#fff1f2" : "#f1f5f9",
                        color: chip.avaria ? "#be123c" : "#334155",
                        border: `1px solid ${chip.avaria ? "#fecdd3" : "#cbd5e1"}`,
                        borderRadius: "14px",
                        padding: "3px 8px",
                        fontSize: "0.75rem",
                        cursor: "pointer",
                      }}
                    >
                      {chip.avaria ? "⚠️ " : "✓ "}
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Descrição Textual */}
              <label className="op-inteiro" style={{ marginTop: "8px" }}>
                Observações Técnicas da Foto
                <textarea
                  rows={2}
                  value={modalFoto.legenda}
                  onChange={(e) => setModalFoto({ ...modalFoto, legenda: e.target.value })}
                  placeholder="Ex.: Vista ampla da parede leste, pintura recente fosca, rodapé de cerâmica íntegro..."
                />
              </label>

              {/* Apontamento de Avaria */}
              <label
                className="op-inteiro"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  background: modalFoto.avariaDetectada ? "#fef2f2" : "transparent",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: modalFoto.avariaDetectada ? "1px solid #fecaca" : "none",
                }}
              >
                <input
                  type="checkbox"
                  checked={modalFoto.avariaDetectada}
                  onChange={(e) => setModalFoto({ ...modalFoto, avariaDetectada: e.target.checked })}
                />
                <span style={{ fontSize: "0.85rem", color: "#b91c1c", fontWeight: 600 }}>
                  🚨 Apontar anomalia ou avaria nesta foto
                </span>
              </label>

              {modalFoto.avariaDetectada && (
                <label className="op-inteiro">
                  Tipo da Avaria / Anomalia
                  <input
                    value={modalFoto.tipoAvaria}
                    onChange={(e) => setModalFoto({ ...modalFoto, tipoAvaria: e.target.value })}
                    placeholder="Ex.: Furo de bucha, rachadura superficial, trinco no vidro..."
                  />
                </label>
              )}

              <div
                className="op-acoes"
                style={{ marginTop: "12px", borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}
              >
                <button
                  type="submit"
                  className="op-botao"
                  disabled={enviandoFoto || (!modalFoto.arquivo && !previewFotoBase64)}
                  style={{
                    background: "#121212",
                    color: "#C6A15B",
                    fontWeight: 700,
                    opacity: enviandoFoto || (!modalFoto.arquivo && !previewFotoBase64) ? 0.6 : 1,
                  }}
                >
                  {enviandoFoto ? "Gravando foto e hash…" : "💾 Salvar Foto no Laudo"}
                </button>
                <button type="button" className="op-botao sec" onClick={fecharModalFoto}>
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Assinatura Touch no Celular */}
      {modalAssinatura && aberta && (
        <AssinaturaTouchModal
          titulo={`Assinatura Touch na Tela: ${
            modalAssinatura.papel === "vistoriador"
              ? "Vistoriador Técnico"
              : modalAssinatura.papel === "locatario"
                ? "Locatário (Inquilino)"
                : "Locador (Proprietário)"
          }`}
          subtitulo={`Signatário: ${modalAssinatura.nome} · Imóvel: ${aberta.imovelCodigo} · Protocolo: ${aberta.protocolo}`}
          papel={modalAssinatura.papel}
          protocolo={aberta.protocolo}
          urlAnuencia={
            typeof window !== "undefined"
              ? `${window.location.origin}/portal/vistorias?protocolo=${aberta.protocolo}`
              : ""
          }
          onConfirmar={async (dados) => {
            const ok = await acao(
              chamar(`/api/locacao/vistorias/${aberta.id}/assinar`, {
                corpo: {
                  tipoSignatario: modalAssinatura.papel,
                  meio: modalAssinatura.papel === "vistoriador" ? "sessao_equipe" : "presencial_no_aparelho",
                  imagemAssinatura: dados?.imagemBase64,
                },
              }),
              `Assinatura touch registrada com sucesso (${modalAssinatura.papel}).`,
            );
            if (ok) {
              setModalAssinatura(null);
              await abrir(aberta.id);
            }
          }}
          onCancelar={() => setModalAssinatura(null)}
        />
      )}

      {/* Modal do Validador Criptográfico Público */}
      {modalValidadorAberto && (
        <ValidadorCriptograficoModal
          hashInicial={hashParaValidar}
          onClose={() => {
            setModalValidadorAberto(false);
            setHashParaValidar(undefined);
          }}
        />
      )}
    </div>
  );
}

export default VistoriaImoveisApp;
