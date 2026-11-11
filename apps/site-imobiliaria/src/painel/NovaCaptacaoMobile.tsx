// Protótipo de interface sem persistência operacional. Não vincular às rotas de produção.
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  FileCheck,
  FileText,
  Home,
  Info,
  Printer,
  QrCode,
  ShieldCheck,
  User,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { type DadosImovelQrTour, ModalQrCodeTour } from "../components/ModalQrCodeTour";
import { BAIRROS_TANGARA_DA_SERRA } from "../lib/geografia-tga";

const TIPOS_IMOVEL = [
  { id: "casa", rotulo: "Casa" },
  { id: "apartamento", rotulo: "Apartamento" },
  { id: "terreno", rotulo: "Terreno" },
  { id: "sobrado", rotulo: "Sobrado" },
  { id: "chacara", rotulo: "Chácara / Sítio" },
  { id: "comercial", rotulo: "Ponto Comercial" },
];

export function NovaCaptacaoMobile() {
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState<1 | 2 | 3 | 4>(1);

  // Etapa 1: Imóvel
  const [tipo, setTipo] = useState("casa");
  const [finalidade, setFinalidade] = useState<"venda" | "aluguel">("venda");
  const [bairro, setBairro] = useState("Jardim Itália");
  const [endereco, setEndereco] = useState("");
  const [areaConstruida, setAreaConstruida] = useState<number | "">(180);
  const [areaTerreno, setAreaTerreno] = useState<number | "">(250);
  const [_quartos, _setQuartos] = useState<number>(3);
  const [_vagas, _setVagas] = useState<number>(2);
  const [preco, setPreco] = useState<number | "">(850000);

  // Etapa 2: Proprietário
  const [proprietarioNome, setProprietarioNome] = useState("");
  const [proprietarioTelefone, setProprietarioTelefone] = useState("");
  const [proprietarioEmail, setProprietarioEmail] = useState("");
  const [autorizacaoLgpd, setAutorizacaoLgpd] = useState(false);

  // Etapa 3: Documentos
  const [docMatricula, setDocMatricula] = useState<boolean>(false);
  const [docIptu, setDocIptu] = useState<boolean>(false);
  const [docRgCpf, setDocRgCpf] = useState<boolean>(false);
  const [docFotos, setDocFotos] = useState<number>(3);

  // Etapa 4: Código Gerado e Placa
  const [codigoGerado] = useState(() => `CA${Math.floor(2700 + Math.random() * 300)}`);
  const [modalPlacaAberto, setModalPlacaAberto] = useState(false);

  // Dica de m² do bairro em tempo real
  const m2Calculado = useMemo(() => {
    const area = Number(areaConstruida) || Number(areaTerreno) || 0;
    const val = Number(preco) || 0;
    if (area <= 0 || val <= 0) return 0;
    return Math.round(val / area);
  }, [areaConstruida, areaTerreno, preco]);

  const dicaBairro = useMemo(() => {
    // Estimativas reais da mediana por m² por bairro em Tangará
    const medias: Record<string, number> = {
      "Jardim Itália": 7200,
      "Jardim Tanaka": 6800,
      "Parque do Bosque": 5400,
      Centro: 6100,
      "Reserva do Parque": 5900,
      "Vila Alta": 4800,
      Tarumã: 4200,
      "Jardim Europa": 5100,
      "Jardim Buritis": 3900,
    };
    const ref = medias[bairro] || 5000;
    if (m2Calculado === 0)
      return {
        ref,
        status: "neutro",
        texto: `Mediana de referência no ${bairro}: R$ ${ref.toLocaleString("pt-BR")}/m²`,
      };
    const diffPct = Math.round(((m2Calculado - ref) / ref) * 100);
    if (diffPct > 15) {
      return {
        ref,
        status: "alto",
        texto: `Preço de R$ ${m2Calculado.toLocaleString("pt-BR")}/m² está ${diffPct}% acima da média do bairro (R$ ${ref.toLocaleString("pt-BR")}/m²). Recomendamos orientar o proprietário.`,
      };
    }
    if (diffPct < -10) {
      return {
        ref,
        status: "oportunidade",
        texto: `Preço de R$ ${m2Calculado.toLocaleString("pt-BR")}/m² está ${Math.abs(diffPct)}% abaixo da média do bairro (R$ ${ref.toLocaleString("pt-BR")}/m²). Excelente oportunidade de giro rápido!`,
      };
    }
    return {
      ref,
      status: "adequado",
      texto: `Preço de R$ ${m2Calculado.toLocaleString("pt-BR")}/m² está perfeitamente alinhado à média do bairro (R$ ${ref.toLocaleString("pt-BR")}/m²).`,
    };
  }, [bairro, m2Calculado]);

  // Objeto simulado para gerar a placa
  const imovelParaPlaca: DadosImovelQrTour = useMemo(
    () => ({
      codigo: codigoGerado,
      slug: `captacao-${codigoGerado.toLowerCase()}`,
      titulo: `${tipo.toUpperCase()} no ${bairro} (${areaConstruida || areaTerreno} m²)`,
      bairro,
      cidade: "Tangará da Serra",
      precoVenda: finalidade === "venda" ? Number(preco) || 0 : undefined,
      precoAluguel: finalidade === "aluguel" ? Number(preco) || 0 : undefined,
      tourUrl: `/tour/${codigoGerado.toLowerCase()}`,
    }),
    [codigoGerado, tipo, bairro, areaConstruida, areaTerreno, finalidade, preco],
  );

  const salvarCaptacao = () => {
    // Salva no storage local das captações
    try {
      const captacoes = JSON.parse(localStorage.getItem("cn-captacoes-recentes") || "[]");
      captacoes.unshift({
        codigo: codigoGerado,
        tipo,
        bairro,
        preco,
        proprietario: proprietarioNome,
        telefone: proprietarioTelefone,
        data: new Date().toISOString(),
        lgpd: autorizacaoLgpd,
      });
      localStorage.setItem("cn-captacoes-recentes", JSON.stringify(captacoes.slice(0, 50)));
    } catch {}
    setEtapa(4);
  };

  return (
    <div
      style={{
        maxWidth: "680px",
        margin: "0 auto",
        minHeight: "100vh",
        background: "#f8fafc",
        padding: "16px 16px 80px 16px",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* CABEÇALHO */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <button
          type="button"
          onClick={() => (etapa > 1 ? setEtapa((e) => (e - 1) as 1 | 2 | 3 | 4) : navigate("/painel/imoveis"))}
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "10px",
            padding: "8px 12px",
            display: "flex",
            alignItems: "center",
            gap: "6px",
            color: "#475569",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          <ArrowLeft size={16} />
          <span>{etapa === 1 ? "Voltar aos Imóveis" : "Etapa anterior"}</span>
        </button>
        <span style={{ fontSize: "12px", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
          Nova Captação Mobile
        </span>
      </div>

      {/* INDICADOR DAS 4 ETAPAS */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: "8px",
          marginBottom: "20px",
        }}
      >
        {[
          { num: 1, rotulo: "Imóvel", icone: Home },
          { num: 2, rotulo: "Proprietário", icone: User },
          { num: 3, rotulo: "Documentos", icone: FileText },
          { num: 4, rotulo: "Placa QR", icone: QrCode },
        ].map((item) => {
          const ativo = etapa === item.num;
          const concluido = etapa > item.num;
          return (
            <div
              key={item.num}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                padding: "8px 4px",
                borderRadius: "8px",
                background: ativo ? "#ecfdf5" : "#ffffff",
                border: `1px solid ${ativo ? "#10b981" : concluido ? "#cbd5e1" : "#e2e8f0"}`,
                boxShadow: ativo ? "0 2px 6px rgba(16, 185, 129, 0.15)" : "none",
              }}
            >
              <div
                style={{
                  width: "24px",
                  height: "24px",
                  borderRadius: "50%",
                  background: ativo ? "#059669" : concluido ? "#10b981" : "#e2e8f0",
                  color: ativo || concluido ? "#ffffff" : "#64748b",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                {concluido ? <Check size={14} /> : item.num}
              </div>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: ativo ? 700 : 500,
                  color: ativo ? "#065f46" : "#64748b",
                }}
              >
                {item.rotulo}
              </span>
            </div>
          );
        })}
      </div>

      {/* CONTEÚDO DA ETAPA 1: IMÓVEL E DICA DE M² */}
      {etapa === 1 && (
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px 0", color: "#0f172a" }}>
              Etapa 1: Dados do Imóvel & Dica de m²
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Preencha os dados básicos levantados na visita em Tangará da Serra.
            </p>
          </div>

          {/* Tipo e Finalidade */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Tipo de Imóvel
              </span>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                }}
              >
                {TIPOS_IMOVEL.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.rotulo}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Finalidade
              </span>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  onClick={() => setFinalidade("venda")}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "8px",
                    border: `1px solid ${finalidade === "venda" ? "#059669" : "#cbd5e1"}`,
                    background: finalidade === "venda" ? "#ecfdf5" : "#ffffff",
                    color: finalidade === "venda" ? "#065f46" : "#475569",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Venda
                </button>
                <button
                  type="button"
                  onClick={() => setFinalidade("aluguel")}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: "8px",
                    border: `1px solid ${finalidade === "aluguel" ? "#059669" : "#cbd5e1"}`,
                    background: finalidade === "aluguel" ? "#ecfdf5" : "#ffffff",
                    color: finalidade === "aluguel" ? "#065f46" : "#475569",
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Locação
                </button>
              </div>
            </div>
          </div>

          {/* Bairro e Endereço */}
          <div>
            <span
              style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Bairro em Tangará da Serra
            </span>
            <select
              value={bairro}
              onChange={(e) => setBairro(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
              }}
            >
              {BAIRROS_TANGARA_DA_SERRA.map((b) => (
                <option key={b.nome} value={b.nome}>
                  {b.nome} ({b.zona})
                </option>
              ))}
            </select>
          </div>
          <div>
            <span
              style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Endereço / Referência
            </span>
            <input
              type="text"
              placeholder="Ex.: Rua 14, próximo ao Parque"
              value={endereco}
              onChange={(e) => setEndereco(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* Áreas e Cômodos */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Área Construída (m²)
              </span>
              <input
                type="number"
                value={areaConstruida}
                onChange={(e) => setAreaConstruida(e.target.value ? Number(e.target.value) : "")}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Área do Terreno (m²)
              </span>
              <input
                type="number"
                value={areaTerreno}
                onChange={(e) => setAreaTerreno(e.target.value ? Number(e.target.value) : "")}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Preço e Dica de m² */}
          <div>
            <span
              style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Preço Pretendido (R$)
            </span>
            <input
              type="number"
              value={preco}
              onChange={(e) => setPreco(e.target.value ? Number(e.target.value) : "")}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "16px",
                fontWeight: 700,
                color: "#059669",
                boxSizing: "border-box",
              }}
            />
          </div>

          {/* CARD DA DICA DE M² DO BAIRRO */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "10px",
              background:
                dicaBairro.status === "alto" ? "#fffbeb" : dicaBairro.status === "oportunidade" ? "#eff6ff" : "#f0fdf4",
              border: `1px solid ${dicaBairro.status === "alto" ? "#fde68a" : dicaBairro.status === "oportunidade" ? "#bfdbfe" : "#bbf7d0"}`,
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
            }}
          >
            <Info
              size={18}
              color={
                dicaBairro.status === "alto" ? "#b45309" : dicaBairro.status === "oportunidade" ? "#1e40af" : "#166534"
              }
              style={{ flexShrink: 0, marginTop: "2px" }}
            />
            <div>
              <strong
                style={{
                  fontSize: "13px",
                  color:
                    dicaBairro.status === "alto"
                      ? "#92400e"
                      : dicaBairro.status === "oportunidade"
                        ? "#1e3a8a"
                        : "#14532d",
                  display: "block",
                }}
              >
                Dica de m² na Região ({bairro})
              </strong>
              <p
                style={{
                  margin: "2px 0 0 0",
                  fontSize: "12px",
                  color:
                    dicaBairro.status === "alto"
                      ? "#78350f"
                      : dicaBairro.status === "oportunidade"
                        ? "#1e40af"
                        : "#166534",
                  lineHeight: 1.4,
                }}
              >
                {dicaBairro.texto}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEtapa(2)}
            style={{
              marginTop: "8px",
              padding: "12px",
              background: "#059669",
              color: "#ffffff",
              border: "none",
              borderRadius: "10px",
              fontWeight: 700,
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <span>Avançar para Proprietário & LGPD</span>
            <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* CONTEÚDO DA ETAPA 2: PROPRIETÁRIO & AUTORIZAÇÃO LGPD */}
      {etapa === 2 && (
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px 0", color: "#0f172a" }}>
              Etapa 2: Proprietário & Autorização LGPD
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Dados de contato e consentimento legal para intermediação e divulgação.
            </p>
          </div>

          <div>
            <span
              style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Nome Completo do Proprietário
            </span>
            <input
              type="text"
              placeholder="Ex.: João da Silva"
              value={proprietarioNome}
              onChange={(e) => setProprietarioNome(e.target.value)}
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "14px",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                WhatsApp / Celular
              </span>
              <input
                type="tel"
                placeholder="(65) 99999-9999"
                value={proprietarioTelefone}
                onChange={(e) => setProprietarioTelefone(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <span
                style={{ fontSize: "12px", fontWeight: 600, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                E-mail (opcional)
              </span>
              <input
                type="email"
                placeholder="proprietario@email.com"
                value={proprietarioEmail}
                onChange={(e) => setProprietarioEmail(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* TERMO DE AUTORIZAÇÃO LGPD */}
          <div
            style={{
              padding: "16px",
              borderRadius: "12px",
              background: "#f8fafc",
              border: `1px solid ${autorizacaoLgpd ? "#059669" : "#cbd5e1"}`,
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={20} color={autorizacaoLgpd ? "#059669" : "#64748b"} />
              <strong style={{ fontSize: "13px", color: "#0f172a" }}>Autorização de Captação & Termo LGPD</strong>
            </div>
            <p style={{ margin: 0, fontSize: "12px", color: "#475569", lineHeight: 1.5 }}>
              O proprietário autoriza a <strong>Casa Nova Imóveis (CRECI J 6949)</strong> a realizar a intermediação,
              tratar os dados de contato estritamente para o processo de negociação e publicar o anúncio do imóvel no
              site e portais parceiros, em total conformidade com a{" "}
              <strong>Lei Geral de Proteção de Dados (Lei nº 13.709/2018)</strong>.
            </p>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                cursor: "pointer",
                padding: "8px",
                borderRadius: "8px",
                background: autorizacaoLgpd ? "#ecfdf5" : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={autorizacaoLgpd}
                onChange={(e) => setAutorizacaoLgpd(e.target.checked)}
                style={{ width: "18px", height: "18px", accentColor: "#059669" }}
              />
              <span style={{ fontSize: "13px", fontWeight: 700, color: autorizacaoLgpd ? "#065f46" : "#334155" }}>
                Proprietário leu e autorizou expressamente (obrigatório)
              </span>
            </label>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setEtapa(1)}
              style={{
                flex: 1,
                padding: "12px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                color: "#475569",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={!autorizacaoLgpd}
              onClick={() => setEtapa(3)}
              style={{
                flex: 2,
                padding: "12px",
                background: autorizacaoLgpd ? "#059669" : "#94a3b8",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: autorizacaoLgpd ? "pointer" : "not-allowed",
              }}
            >
              <span>Avançar para Documentos & Câmera</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ETAPA 3: DOCUMENTOS & FOTO PELA CÂMERA */}
      {etapa === 3 && (
        <div
          style={{
            background: "#ffffff",
            padding: "20px",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px 0", color: "#0f172a" }}>
              Etapa 3: Documentos & Fotos pela Câmera
            </h2>
            <p style={{ fontSize: "13px", color: "#64748b", margin: 0 }}>
              Use a câmera do celular no local para anexar os documentos e fotos iniciais.
            </p>
          </div>

          {/* Checklist de Documentos com Câmera/Upload */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {[
              {
                id: "matricula",
                rotulo: "Matrícula Atualizada do Imóvel",
                status: docMatricula,
                toggle: () => setDocMatricula(!docMatricula),
              },
              {
                id: "iptu",
                rotulo: "Carnê ou Espelho do IPTU",
                status: docIptu,
                toggle: () => setDocIptu(!docIptu),
              },
              {
                id: "rg",
                rotulo: "RG / CNH do Proprietário",
                status: docRgCpf,
                toggle: () => setDocRgCpf(!docRgCpf),
              },
            ].map((doc) => (
              <div
                key={doc.id}
                style={{
                  padding: "12px 14px",
                  borderRadius: "10px",
                  border: `1px solid ${doc.status ? "#bbf7d0" : "#e2e8f0"}`,
                  background: doc.status ? "#f0fdf4" : "#f8fafc",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  {doc.status ? <CheckCircle2 size={18} color="#15803d" /> : <FileText size={18} color="#64748b" />}
                  <div>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "#1e293b", display: "block" }}>
                      {doc.rotulo}
                    </span>
                    <span style={{ fontSize: "11px", color: doc.status ? "#166534" : "#94a3b8" }}>
                      {doc.status ? "Anexado e conferido" : "Pendente (pode completar depois)"}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={doc.toggle}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#334155",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer",
                  }}
                >
                  <Camera size={14} />
                  <span>{doc.status ? "Alterar foto" : "Fotografar"}</span>
                </button>
              </div>
            ))}
          </div>

          {/* Fotos do Imóvel */}
          <div
            style={{
              padding: "14px",
              borderRadius: "10px",
              border: "1px dashed #cbd5e1",
              background: "#f8fafc",
              textAlign: "center",
            }}
          >
            <Camera size={24} color="#059669" style={{ margin: "0 auto 6px auto", display: "block" }} />
            <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>
              Fotos da Fachada e Cômodos ({docFotos} fotos registradas)
            </strong>
            <span style={{ fontSize: "11px", color: "#64748b", display: "block", margin: "2px 0 8px 0" }}>
              Tire fotos nítidas para o Tour Virtual da Placa
            </span>
            <button
              type="button"
              onClick={() => setDocFotos((f) => f + 1)}
              style={{
                padding: "8px 16px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                fontSize: "12px",
                fontWeight: 600,
                color: "#059669",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Camera size={14} />
              <span>Adicionar mais fotos da câmera</span>
            </button>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setEtapa(2)}
              style={{
                flex: 1,
                padding: "12px",
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "10px",
                color: "#475569",
                fontWeight: 600,
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Voltar
            </button>
            <button
              type="button"
              onClick={salvarCaptacao}
              style={{
                flex: 2,
                padding: "12px",
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: "pointer",
              }}
            >
              <FileCheck size={16} />
              <span>Concluir e Gerar Placa com QR</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ETAPA 4: PLACA COM QR CODE E SUCESSO */}
      {etapa === 4 && (
        <div
          style={{
            background: "#ffffff",
            padding: "24px",
            borderRadius: "14px",
            border: "1px solid #e2e8f0",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "50%",
              background: "#ecfdf5",
              color: "#059669",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto",
            }}
          >
            <CheckCircle2 size={32} />
          </div>

          <div>
            <h2 style={{ fontSize: "20px", fontWeight: 800, margin: "0 0 4px 0", color: "#0f172a" }}>
              Captação Concluída com Sucesso!
            </h2>
            <p style={{ fontSize: "14px", color: "#64748b", margin: 0 }}>
              Imóvel cadastrado sob o código <strong>{codigoGerado}</strong> no bairro <strong>{bairro}</strong>.
            </p>
          </div>

          {/* Card Resumo */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "16px",
              textAlign: "left",
              fontSize: "13px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ color: "#64748b" }}>Proprietário:</span>
              <strong style={{ color: "#0f172a" }}>{proprietarioNome || "Não informado"}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ color: "#64748b" }}>Preço de Venda:</span>
              <strong style={{ color: "#059669" }}>
                {Number(preco).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ color: "#64748b" }}>LGPD:</span>
              <span style={{ color: "#166534", fontWeight: 600 }}>Consentimento Registrado</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "#64748b" }}>Tour Virtual:</span>
              <span style={{ color: "#2563eb", fontWeight: 600 }}>/tour/{codigoGerado.toLowerCase()}</span>
            </div>
          </div>

          {/* BOTÕES DE AÇÃO: IMPRIMIR PLACA / VER TOUR */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setModalPlacaAberto(true)}
              style={{
                padding: "14px",
                background: "#080e12",
                color: "#ffffff",
                border: "none",
                borderRadius: "12px",
                fontWeight: 700,
                fontSize: "14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                cursor: "pointer",
                boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              }}
            >
              <Printer size={18} />
              <span>Imprimir Cartaz da Placa com QR Code</span>
            </button>

            <Link
              to={`/tour/${codigoGerado.toLowerCase()}`}
              target="_blank"
              style={{
                padding: "12px",
                background: "#ffffff",
                color: "#059669",
                border: "1px solid #10b981",
                borderRadius: "12px",
                fontWeight: 600,
                fontSize: "13px",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              <QrCode size={16} />
              <span>Testar Tour no Celular (Como o cliente vê)</span>
            </Link>

            <button
              type="button"
              onClick={() => navigate("/painel/imoveis")}
              style={{
                padding: "12px",
                background: "transparent",
                color: "#64748b",
                border: "none",
                fontSize: "13px",
                cursor: "pointer",
              }}
            >
              Voltar para Lista de Imóveis da Equipe
            </button>
          </div>
        </div>
      )}

      {/* MODAL DE IMPRESSÃO DA PLACA */}
      {modalPlacaAberto && <ModalQrCodeTour imovel={imovelParaPlaca} aoFechar={() => setModalPlacaAberto(false)} />}
    </div>
  );
}
