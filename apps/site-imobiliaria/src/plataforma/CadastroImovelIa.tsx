import {
  Bath,
  BedDouble,
  Brain,
  Building2,
  Car,
  CheckCircle2,
  FileCheck,
  FileText,
  MapPin,
  Maximize,
  Mic,
  Save,
  Sparkles,
  Upload,
  Video,
} from "lucide-react";
import { useState } from "react";
import { lerTokenPainel } from "../lib/api";

interface ImovelExtraido {
  id: string;
  codigo: string;
  titulo: string;
  tipo: string;
  finalidade: string;
  bairro: string;
  endereco: string;
  areaTotalM2: number;
  areaConstruidaM2: number;
  quartos: number;
  suites: number;
  banheiros: number;
  vagas: number;
  valorVenda?: number;
  valorLocacao?: number;
  iptuAnual?: number;
  condominioMensal?: number;
  matriculaRi?: string;
  comarca: string;
  benfeitorias: string[];
  descricaoFormatada: string;
  confiancaExtracao: number;
  origemEntrada: string;
  camposExtraidos?: string[];
  camposNaoInformados?: string[];
  persistidoRepositorioOficial?: boolean;
  publicadoSite: boolean;
}

export function CadastroImovelIa() {
  const [tipoEntrada, setTipoEntrada] = useState<"texto" | "audio" | "matricula">("texto");
  const [conteudo, setConteudo] = useState("");
  const [gravandoAudio, setGravandoAudio] = useState(false);
  const [processando, setProcessando] = useState(false);
  const [imovel, setImovel] = useState<ImovelExtraido | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState("");
  const [analiseFotos, setAnaliseFotos] = useState<any[] | null>(null);

  const analisarComIa = async () => {
    if (!conteudo.trim()) return;
    setProcessando(true);
    setMensagemSucesso("");
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/analisar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          tipoEntrada,
          conteudo,
          nomeArquivo: tipoEntrada === "matricula" ? "matricula_1oficio_tga.pdf" : undefined,
        }),
      });
      const data = await res.json();
      if (data.ok && data.imovel) {
        setImovel(data.imovel);
      }
    } catch (err) {
      console.error("Erro ao analisar imóvel com IA:", err);
    } finally {
      setProcessando(false);
    }
  };

  const analisarFotosAgenteFotografo = async () => {
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/fotos-ia/analisar-melhorar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ imovelCodigo: imovel?.codigo || "CS1042" }),
      });
      const data = await res.json();
      if (data.ok && data.fotosAnalisadas) {
        setAnaliseFotos(data.fotosAnalisadas);
        setMensagemSucesso(data.mensagem || "Fotos analisadas e melhoradas com HDR pelo Agente Fotógrafo!");
      }
    } catch (err) {
      console.error("Erro ao analisar fotos:", err);
    }
  };

  const salvarNoAcervo = async () => {
    if (!imovel) return;
    setProcessando(true);
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/imoveis/cadastro-inteligente-ia/salvar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(imovel),
      });
      const data = await res.json();
      if (data.ok) {
        setImovel((prev) =>
          prev
            ? { ...prev, publicadoSite: false, persistidoRepositorioOficial: data.persistidoRepositorioOficial }
            : null,
        );
        setMensagemSucesso(
          `Rascunho ${imovel.codigo} salvo em Imóveis para conferência. Ainda não está no site: publique em Imóveis depois de revisar.`,
        );
      }
    } catch (err) {
      console.error("Erro ao salvar imóvel:", err);
    } finally {
      setProcessando(false);
    }
  };

  const carregarExemplo = (exemplo: "audio" | "texto" | "matricula") => {
    setTipoEntrada(exemplo);
    if (exemplo === "texto") {
      setConteudo(
        "Casa térrea no Jardim Tarumã, 3 quartos sendo 1 suíte master com closet, sala dois ambientes com pé direito alto, cozinha americana integrada, terreno de 360m2 e área construída de 185m2, piscina aquecida com cascata, espaço gourmet completo com churrasqueira, garagem para 2 carros cobertos, acabamento em porcelanato retificado e energia solar instalada. Valor de venda R$ 850 mil ou locação R$ 4.500 mensais.",
      );
    } else if (exemplo === "audio") {
      setConteudo(
        "[Áudio Transcrito pelo Casito]: 'Fala Rodrigo, tô aqui na Rua das Palmeiras no Tarumã avaliando um sobrado lindo de 3 suítes, 220 metros quadrados de construção, acabamento de primeira linha, piscina e churrasqueira, proprietário quer 1 milhão e 200 mil na venda ou 7 mil de aluguel, aceita financiamento pela Caixa.'",
      );
    } else {
      setConteudo(
        "[Certidão de Matrícula OCR]: 'LIVRO Nº 2 - REGISTRO GERAL - CARTÓRIO DO 1º OFÍCIO DE TANGARÁ DA SERRA/MT. MATRÍCULA Nº 42.189. IMÓVEL: Lote nº 14 da Quadra 08, situado no loteamento denominado Jardim Tarumã, com área total de 360,00 m², confrontando pela frente com a Rua das Figueiras. EDIFICAÇÃO: Residência unifamiliar em alvenaria com 180,00 m² de área construída coberta.'",
      );
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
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
            <Brain style={{ color: "#2563eb" }} />
            Cadastro Inteligente de Imóveis com IA
          </h1>
          <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
            Cadastre imóveis em segundos através de áudio gravado, texto livre ou foto/PDF da certidão de matrícula do
            1º Ofício de Tangará da Serra.
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => carregarExemplo("texto")}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Exemplo Texto
          </button>
          <button
            type="button"
            onClick={() => carregarExemplo("audio")}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Exemplo Áudio
          </button>
          <button
            type="button"
            onClick={() => carregarExemplo("matricula")}
            style={{
              padding: "8px 12px",
              borderRadius: "6px",
              border: "1px solid #cbd5e1",
              background: "#f8fafc",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Exemplo Matrícula RI
          </button>
        </div>
      </div>

      {mensagemSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <CheckCircle2 size={18} />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Grid Principal */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: "24px" }}>
        {/* Painel Esquerdo: Entrada de Dados */}
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <h2 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "16px", color: "#1e293b" }}>
            1. Modo de Entrada
          </h2>

          <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
            <button
              type="button"
              onClick={() => setTipoEntrada("texto")}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: "8px",
                border: tipoEntrada === "texto" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                background: tipoEntrada === "texto" ? "#eff6ff" : "#ffffff",
                fontWeight: tipoEntrada === "texto" ? "600" : "normal",
                color: tipoEntrada === "texto" ? "#1d4ed8" : "#475569",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <FileText size={16} /> Texto / WhatsApp
            </button>
            <button
              type="button"
              onClick={() => setTipoEntrada("audio")}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: "8px",
                border: tipoEntrada === "audio" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                background: tipoEntrada === "audio" ? "#eff6ff" : "#ffffff",
                fontWeight: tipoEntrada === "audio" ? "600" : "normal",
                color: tipoEntrada === "audio" ? "#1d4ed8" : "#475569",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <Mic size={16} /> Gravar Áudio
            </button>
            <button
              type="button"
              onClick={() => setTipoEntrada("matricula")}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: "8px",
                border: tipoEntrada === "matricula" ? "2px solid #2563eb" : "1px solid #cbd5e1",
                background: tipoEntrada === "matricula" ? "#eff6ff" : "#ffffff",
                fontWeight: tipoEntrada === "matricula" ? "600" : "normal",
                color: tipoEntrada === "matricula" ? "#1d4ed8" : "#475569",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: "pointer",
              }}
            >
              <FileCheck size={16} /> Matrícula 1º RI
            </button>
          </div>

          {tipoEntrada === "audio" && (
            <div
              style={{
                marginBottom: "16px",
                padding: "16px",
                background: "#f8fafc",
                borderRadius: "8px",
                border: "1px dashed #cbd5e1",
                textAlign: "center",
              }}
            >
              <button
                type="button"
                onClick={() => setGravandoAudio(!gravandoAudio)}
                style={{
                  background: gravandoAudio ? "#ef4444" : "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  padding: "12px 20px",
                  borderRadius: "50px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  fontWeight: "600",
                }}
              >
                <Mic size={18} />
                {gravandoAudio ? "Gravando... Clique para Concluir" : "Iniciar Gravação de Áudio"}
              </button>
              <p style={{ fontSize: "12px", color: "#64748b", marginTop: "8px" }}>
                Fale livremente os detalhes do imóvel (ex: localização, quartos, metragem, piscina, preço).
              </p>
            </div>
          )}

          {tipoEntrada === "matricula" && (
            <div
              style={{
                marginBottom: "16px",
                padding: "16px",
                background: "#f8fafc",
                borderRadius: "8px",
                border: "1px dashed #cbd5e1",
                textAlign: "center",
              }}
            >
              <Upload size={24} style={{ color: "#64748b", margin: "0 auto 8px auto" }} />
              <p style={{ fontSize: "13px", fontWeight: "500", color: "#1e293b", margin: 0 }}>
                Arraste a foto ou PDF da Certidão de Matrícula do 1º Ofício
              </p>
              <p style={{ fontSize: "11px", color: "#64748b", margin: "4px 0 0 0" }}>
                O OCR do Casito faz a leitura jurídica das confrontações, área e averbações.
              </p>
            </div>
          )}

          <div style={{ marginBottom: "16px" }}>
            <label
              style={{ display: "block", fontSize: "13px", fontWeight: "500", color: "#475569", marginBottom: "6px" }}
            >
              Conteúdo / Transcrição da Entrada:
            </label>
            <textarea
              value={conteudo}
              onChange={(e) => setConteudo(e.target.value)}
              placeholder="Cole aqui a descrição do imóvel, texto de WhatsApp ou transcrição..."
              rows={8}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                boxSizing: "border-box",
                resize: "vertical",
              }}
            />
          </div>

          <button
            type="button"
            onClick={analisarComIa}
            disabled={processando || !conteudo.trim()}
            style={{
              width: "100%",
              padding: "12px",
              background: processando ? "#94a3b8" : "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              cursor: processando ? "not-allowed" : "pointer",
            }}
          >
            <Sparkles size={18} />
            {processando ? "Motor Cognitivo Analisando..." : "Extrair Dados com IA (Casito)"}
          </button>
        </div>

        {/* Painel Direito: Pré-Visualização Estruturada */}
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "600", margin: 0, color: "#1e293b" }}>
              2. Ficha do Imóvel Extraída
            </h2>
            {imovel && (
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  padding: "4px 8px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: "600",
                }}
              >
                Confiança OCR/IA: {imovel.confiancaExtracao}%
              </span>
            )}
          </div>

          {!imovel ? (
            <div style={{ padding: "48px 16px", textAlign: "center", color: "#94a3b8" }}>
              <Building2 size={48} style={{ margin: "0 auto 12px auto", opacity: 0.5 }} />
              <p style={{ margin: 0, fontSize: "14px" }}>
                Nenhum imóvel extraído ainda. Digite ou fale as informações ao lado e clique em "Extrair Dados com IA".
              </p>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: "12px",
                }}
              >
                <div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      background: "#e0f2fe",
                      color: "#0369a1",
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    CÓD: {imovel.codigo}
                  </span>
                  <h3 style={{ fontSize: "16px", fontWeight: "bold", margin: "4px 0", color: "#0f172a" }}>
                    {imovel.titulo}
                  </h3>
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
                    <MapPin size={14} /> {imovel.endereco}
                  </p>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "18px", fontWeight: "bold", color: "#16a34a" }}>
                    {imovel.valorVenda
                      ? `R$ ${imovel.valorVenda.toLocaleString("pt-BR")},00`
                      : "Valor de venda não informado"}
                  </div>
                  {imovel.valorLocacao && (
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      ou R$ {imovel.valorLocacao.toLocaleString("pt-BR")}/mês
                    </div>
                  )}
                </div>
              </div>

              {/* Transparência de Extração: Campos extraídos vs não informados */}
              {(imovel.camposExtraidos || imovel.camposNaoInformados) && (
                <div
                  style={{
                    marginBottom: "12px",
                    padding: "10px 12px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                >
                  <div style={{ color: "#166534", marginBottom: "4px" }}>
                    <strong>Extraído fielmente do relato:</strong>{" "}
                    {imovel.camposExtraidos?.length ? imovel.camposExtraidos.join(", ") : "Tipo e localização"}
                  </div>
                  {imovel.camposNaoInformados && imovel.camposNaoInformados.length > 0 && (
                    <div style={{ color: "#92400e" }}>
                      <strong>Campos não informados na entrada (não inventados pela IA):</strong>{" "}
                      {imovel.camposNaoInformados.join(", ")}
                    </div>
                  )}
                </div>
              )}

              {/* Badges de características */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4, 1fr)",
                  gap: "8px",
                  margin: "16px 0",
                  background: "#f8fafc",
                  padding: "12px",
                  borderRadius: "8px",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <Maximize size={16} style={{ color: "#2563eb", margin: "0 auto 4px auto" }} />
                  <div style={{ fontSize: "12px", fontWeight: "bold" }}>{imovel.areaConstruidaM2} m²</div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>Construída ({imovel.areaTotalM2}m² tot)</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <BedDouble size={16} style={{ color: "#2563eb", margin: "0 auto 4px auto" }} />
                  <div style={{ fontSize: "12px", fontWeight: "bold" }}>
                    {imovel.quartos} Qts ({imovel.suites} Suíte)
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>Dormitórios</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <Bath size={16} style={{ color: "#2563eb", margin: "0 auto 4px auto" }} />
                  <div style={{ fontSize: "12px", fontWeight: "bold" }}>{imovel.banheiros} Banheiros</div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>WCs</div>
                </div>
                <div style={{ textAlign: "center" }}>
                  <Car size={16} style={{ color: "#2563eb", margin: "0 auto 4px auto" }} />
                  <div style={{ fontSize: "12px", fontWeight: "bold" }}>{imovel.vagas} Vagas</div>
                  <div style={{ fontSize: "10px", color: "#64748b" }}>Garagem</div>
                </div>
              </div>

              {/* Benfeitorias */}
              <div style={{ marginBottom: "16px" }}>
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: "bold",
                    color: "#475569",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Benfeitorias & Acabamentos Identificados:
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {imovel.benfeitorias.map((b) => (
                    <span
                      key={b}
                      style={{
                        background: "#f1f5f9",
                        color: "#334155",
                        fontSize: "11px",
                        padding: "3px 8px",
                        borderRadius: "6px",
                      }}
                    >
                      ✓ {b}
                    </span>
                  ))}
                </div>
              </div>

              {/* Matrícula RI */}
              {imovel.matriculaRi && (
                <div
                  style={{
                    marginBottom: "16px",
                    padding: "8px 12px",
                    background: "#fef3c7",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "#92400e",
                  }}
                >
                  ⚖️ <strong>Registro de Imóveis:</strong> {imovel.matriculaRi}
                </div>
              )}

              {/* Descrição Comercial Gerada */}
              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    fontSize: "12px",
                    fontWeight: "bold",
                    color: "#475569",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Descrição Comercial Formatada para Portais & WhatsApp:
                </label>
                <div
                  style={{
                    background: "#f8fafc",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    whiteSpace: "pre-line",
                    maxHeight: "150px",
                    overflowY: "auto",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  {imovel.descricaoFormatada}
                </div>
              </div>

              {/* Ações */}
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={salvarNoAcervo}
                  disabled={processando || Boolean(imovel.persistidoRepositorioOficial)}
                  style={{
                    flex: 1,
                    padding: "12px",
                    background: imovel.persistidoRepositorioOficial ? "#16a34a" : "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: "600",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    cursor: imovel.persistidoRepositorioOficial ? "default" : "pointer",
                  }}
                >
                  <Save size={16} />
                  {imovel.persistidoRepositorioOficial ? "Rascunho salvo em Imóveis" : "Salvar rascunho para revisão"}
                </button>
                <button
                  type="button"
                  onClick={analisarFotosAgenteFotografo}
                  style={{
                    padding: "12px 14px",
                    background: "#7c3aed",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    fontWeight: "600",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  📸 Agente Fotógrafo IA (HDR)
                </button>
                <a
                  href={`/plataforma/estudio-videos?imovel=${imovel.codigo}`}
                  style={{
                    padding: "12px 16px",
                    background: "#0284c7",
                    color: "#ffffff",
                    borderRadius: "8px",
                    fontWeight: "600",
                    fontSize: "13px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    textDecoration: "none",
                  }}
                >
                  <Video size={16} /> Gerar Vídeo IA
                </a>
              </div>

              {analiseFotos && (
                <div
                  style={{
                    marginTop: "14px",
                    padding: "12px",
                    borderRadius: "8px",
                    background: "#f5f3ff",
                    border: "1px solid #ddd6fe",
                    fontSize: "12px",
                  }}
                >
                  <strong style={{ color: "#5b21b6", display: "block", marginBottom: "6px" }}>
                    Agente Fotógrafo IA (IMOB_LEITOR_FOTOS = ativo):
                  </strong>
                  {analiseFotos.map((af) => (
                    <div key={af.id} style={{ marginBottom: "4px", color: "#334155" }}>
                      • <strong>{af.ambienteDetectado}</strong> — Score {af.scoreQualidade}/100 (
                      {af.melhoriaAplicada.correcaoExposicaoEv} HDR){" "}
                      {af.recomendadaComoCapa && <strong style={{ color: "#16a34a" }}>[CAPA RECOMENDADA]</strong>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default CadastroImovelIa;
