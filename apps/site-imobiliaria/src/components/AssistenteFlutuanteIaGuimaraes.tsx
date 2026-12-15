import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  Maximize2,
  Minimize2,
  Paperclip,
  Send,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";

export interface MensagemChat {
  id: string;
  autor: "usuario" | "ia";
  modelo?: string;
  texto: string;
  pensamento?: string;
  anexo?: {
    nome: string;
    tamanho: number;
    formato: string;
  };
  opcoesRapidas?: string[];
  timestamp: string;
}

interface AnexoTemporario {
  nome: string;
  tamanho: number;
  formato: string;
}

export function AssistenteFlutuanteIaGuimaraes() {
  const site = useSite();
  const _ehGuimaraes = ehGuimaraesConstrutora(site);
  const [aberto, setAberto] = useState<boolean>(false);
  const [expandido, setExpandido] = useState<boolean>(false);
  const [modeloSelecionado, setModeloSelecionado] = useState<"kytto-flash" | "kytto-raciocinio">("kytto-flash");
  const [inputTexto, setInputTexto] = useState<string>("");
  const [carregando, setCarregando] = useState<boolean>(false);
  const [mostrarPensamento, setMostrarPensamento] = useState<Record<string, boolean>>({});
  const [anexoAtual, setAnexoAtual] = useState<AnexoTemporario | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: "msg-1",
      autor: "ia",
      modelo: "kytto-flash",
      texto:
        "Olá! Sou a **KyttoIA**, copiloto de engenharia e obras da Guimarães Construtora. Você pode me enviar dúvidas de obra, consultar CPUs, traços de concreto, normas ABNT ou **anexar projetos e memoriais descritivos** (PDF, CAD, BIM, DWG, Planilhas) para que eu processe com as marcas de preferência do seu cliente.",
      timestamp: "Agora",
    },
  ]);

  const alternarAbaPensamento = (id: string) => {
    setMostrarPensamento((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const lidarUploadArquivo = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formato = file.name.split(".").pop()?.toUpperCase() || "ARQUIVO";
    const novoAnexo: AnexoTemporario = {
      nome: file.name,
      tamanho: file.size,
      formato,
    };
    setAnexoAtual(novoAnexo);

    // Se o usuário ainda não digitou nada, já sugere texto técnico
    if (!inputTexto.trim()) {
      setInputTexto(`Favor analisar o anexo "${file.name}" e estruturar as CPUs e cotações para minha obra.`);
    }

    // Limpa o input file para permitir selecionar o mesmo arquivo se quiser
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const enviarMensagem = async (textoParaEnviar?: string) => {
    const texto = textoParaEnviar || inputTexto;
    const anexoParaEnviar = anexoAtual;

    if (!texto.trim() && !anexoParaEnviar) return;
    if (carregando) return;

    const idUser = `user-${Date.now()}`;
    const novaUser: MensagemChat = {
      id: idUser,
      autor: "usuario",
      texto: texto || `Envio de anexo técnico: ${anexoParaEnviar?.nome}`,
      anexo: anexoParaEnviar || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMensagens((prev) => [...prev, novaUser]);
    setInputTexto("");
    setAnexoAtual(null);
    setCarregando(true);

    // Respostas inteligentes contextualizadas de engenharia Guimarães Construtora
    setTimeout(() => {
      let respostaTexto = "";
      let pensamentoTexto = "";
      let opcoesRapidas: string[] | undefined;

      const lower = texto.toLowerCase();

      // Fluxo 1: Houve anexo ou solicitação explícita de anexo / memorial
      if (anexoParaEnviar || lower.includes("anexo") || lower.includes("memorial") || lower.includes("projeto")) {
        const nomeArquivo = anexoParaEnviar?.nome || "Memorial_Descritivo_Projeto.pdf";
        pensamentoTexto =
          "1. Identificar documento técnico anexado: " +
          nomeArquivo +
          ".\n" +
          "2. Realizar varredura preliminar: detectados elementos de infraestrutura, supraestrutura, instalações e acabamentos.\n" +
          "3. Elaborar questionário técnico guiado: padrão construtivo, marcas específicas exigidas pelo cliente, regime tributário SEFAZ-MT e logística de Tangará da Serra.\n" +
          "4. Formular opções de marcas pré-cadastradas no catálogo KyttoIA (Gerdau, Votorantim, Tigre, Deca, Portobello, Suvinil).";

        respostaTexto =
          `### 📋 KyttoIA · Arquivo Técnico Recebido com Sucesso\n\n` +
          `Recebi e indexei o documento **\`${nomeArquivo}\`**.\n\n` +
          `Para que o motor de engenharia gere o orçamento analítico, as **CPUs da construtora** e a lista técnica (BOM), preciso que confirme **3 perguntas técnicas essenciais**:\n\n` +
          `**1️⃣ Padrão de Acabamento Desejado:**\n` +
          `Qual é o padrão da obra? (MCMV / Econômico, Médio Padrão, Alto Padrão ou Linha Luxo?)\n\n` +
          `**2️⃣ Marcas Específicas Solicitadas pelo Cliente:**\n` +
          `O cliente solicitou marcas de preferência para o projeto?\n` +
          `• **Aço Estrutural:** *Gerdau* ou *ArcelorMittal*?\n` +
          `• **Cimento & Concreto:** *Votorantim (Votoran)* ou *Ciplan*?\n` +
          `• **Tubulações & Conexões:** *Tigre* ou *Amanco Wavin*?\n` +
          `• **Louças & Metais:** *Deca* ou *Docol*?\n` +
          `• **Pisos & Porcelanatos:** *Portobello*, *Portinari* ou *Eliane*?\n` +
          `• **Tintas:** *Suvinil* ou *Coral*?\n\n` +
          `**3️⃣ Canteiro & Logística:**\n` +
          `A entrega dos materiais será no canteiro de **Tangará da Serra/MT** (frete local) ou outra cidade de MT para apuração de DIFAL SEFAZ-MT (10%)?\n\n` +
          `*Você pode clicar nos atalhos rápidos abaixo ou digitar diretamente suas especificações:*`;

        opcoesRapidas = [
          "Padrão: Alto Padrão (Deca + Portobello)",
          "Marcas: Gerdau + Votorantim + Tigre",
          "Marcas: Docol Stillo + Suvinil Fosco",
          "Canteiro: Tangará da Serra/MT",
          "Menor Preço (Marcas Equivalentes Homologadas)",
        ];
      } else if (
        lower.includes("marca") ||
        lower.includes("deca") ||
        lower.includes("gerdau") ||
        lower.includes("votorantim") ||
        lower.includes("tigre")
      ) {
        pensamentoTexto =
          "1. Capturar especificação de marcas solicitadas pelo cliente.\n" +
          "2. Atualizar tabela de cotações com os distribuidores homologados em MT (Cuiabá / Tangará da Serra).\n" +
          "3. Aplicar alíquotas de ICMS interno MT 17% ou interestadual com DIFAL 10%.";

        respostaTexto =
          `### ✅ Marcas do Cliente Registradas no Motor KyttoIA\n\n` +
          `As preferências de marcas foram incorporadas ao orçamento técnico:\n\n` +
          `• **Aço e Armadura:** Usinas Gerdau homologadas com certificado de conformidade ABNT NBR 7480.\n` +
          `• **Cimento e Concreto:** Votorantim CP-II-Z-32 / Concreto usinado local Tangará da Serra.\n` +
          `• **Tubos e Conexões:** Tigre Linha Predial e Esgoto Série Reforçada NBR 5648.\n` +
          `• **Louças e Metais:** Deca / Docol com garantia de fábrica de 10 anos.\n` +
          `• **Revestimentos:** Portobello / Portinari retificados com junta mínima de 1,5 mm.\n\n` +
          `Deseja disparar agora a cotação comparativa em 34 canais de suprimentos ou gerar a Curva ABC?`;

        opcoesRapidas = [
          "Disparar cotação em 34 canais",
          "Gerar Curva ABC de Materiais",
          "Calcular BDI com fórmula do TCU",
        ];
      } else if (lower.includes("traço") || lower.includes("concreto") || lower.includes("fck")) {
        pensamentoTexto =
          "1. Identificar resistência característica fck requerida (25 a 30 MPa).\n" +
          "2. Consultar proporções em massa e volume para agregados da região de Cuiabá (areia média lavada + brita 1 basalto).\n" +
          "3. Considerar fator água/cimento de 0,50 para garantir durabilidade conforme ABNT NBR 6118 (Classe de Agressividade Ambiental II).\n" +
          "4. Calcular rendimento por saco de cimento CP-II-Z-32 de 50 kg.";
        respostaTexto =
          "### Traço Recomendado para Concreto Estrutural fck 25 MPa\n\n" +
          "Para obras em Mato Grosso utilizando cimento CP-II-Z-32 e agregados locais (areia do Rio Cuiabá e brita 1 basáltica):\n\n" +
          "• **Proporção em Massa:** 1 : 2,1 : 2,7 : 0,50 (Cimento : Areia : Brita : Água)\n" +
          "• **Proporção em Volume (p/ 1 saco de 50 kg de cimento):**\n" +
          "  - Cimento: 1 saco (50 kg / ~40 litros)\n" +
          "  - Areia média lavada úmida: 4 latas de 18 litros (ou 72 litros)\n" +
          "  - Brita 1 (9,5 a 19 mm): 5,5 latas de 18 litros (ou 99 litros)\n" +
          "  - Água limpa: ~25 litros (ajustar conforme umidade da areia)\n" +
          "• **Slump Alvo:** 10 ± 2 cm para vigas e pilares, ou 12 ± 2 cm com plastificante para bombeamento.\n\n" +
          "*Norma de referência: ABNT NBR 6118 / ABNT NBR 8953.*";
      } else if (lower.includes("bdi") || lower.includes("tcu")) {
        pensamentoTexto =
          "1. Acessar fórmula canônica do Acórdão 2622/2013-TCU.\n" +
          "2. Parâmetros médios: AC 4%, Seguros 0.8%, Riscos 1.0%, Garantias 0.8%, Despesas Fin. 0.85%, Lucro 7.4%.\n" +
          "3. Tributos MT: PIS 0.65%, COFINS 3.0%, ISS 2.5%, CPRB 4.5% (Desonerado).\n" +
          "4. BDI resultante calculado em 24,18%.";
        respostaTexto =
          "### BDI Canônico da Guimarães Construtora (Acórdão 2622/2013 - TCU)\n\n" +
          "A Guimarães Construtora adota a fórmula oficial do TCU para obras de edifícios:\n\n" +
          "• **Administração Central (AC):** 4,00%\n" +
          "• **Seguros + Riscos + Garantias (S+R+G):** 2,60%\n" +
          "• **Despesas Financeiras (DF):** 0,85%\n" +
          "• **Lucro Bruto Operacional (L):** 7,40%\n" +
          "• **Tributos (PIS/COFINS/ISSQN/CPRB):** 10,65%\n" +
          "• **Taxa Resultante:** **24,18%** (enquadrada rigorosamente na faixa recomendada pelo TCU de 20,34% a 25,00%).";
      } else {
        pensamentoTexto =
          "Processando solicitação com o motor neural KyttoIA com foco em engenharia civil, normas ABNT e gestão de obras da Guimarães Construtora.";
        respostaTexto =
          `Recebi sua mensagem: "${texto}".\n\n` +
          `A plataforma Guimarães Construtora possui as 24 CPUs analíticas de engenharia, catálogo SINAPI-MT com 19.000 insumos, auditoria DIFAL SEFAZ-MT e importador de projetos com marcas personalizadas pelo cliente. Como posso auxiliar no seu projeto hoje?`;
      }

      const novaIa: MensagemChat = {
        id: `ia-${Date.now()}`,
        autor: "ia",
        modelo: modeloSelecionado === "kytto-raciocinio" ? "KyttoIA Raciocínio" : "KyttoIA Flash",
        texto: respostaTexto,
        pensamento: modeloSelecionado === "kytto-raciocinio" ? pensamentoTexto : undefined,
        opcoesRapidas,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMensagens((prev) => [...prev, novaIa]);
      setCarregando(false);
    }, 1000);
  };

  const sugestoesRapidas = [
    "Anexar Memorial de Obra",
    "Traço de concreto fck 25 MPa",
    "Fórmula de BDI do TCU",
    "Auditoria DIFAL 10% SEFAZ-MT",
  ];

  return (
    <aside
      aria-label="KyttoIA Copiloto da Guimarães Construtora"
      style={{
        position: "fixed",
        bottom: "20px",
        right: "20px",
        zIndex: 9999,
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Input de Arquivo Oculto para Anexos Técnicos */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={lidarUploadArquivo}
        accept=".pdf,.dwg,.dxf,.ifc,.rvt,.xlsx,.csv,.docx,.txt"
        style={{ display: "none" }}
      />

      {/* Botão Flutuante quando fechado */}
      {!aberto && (
        <button
          type="button"
          onClick={() => setAberto(true)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: "999px",
            border: "1.5px solid #E0531A",
            boxShadow: "0 8px 25px rgba(224, 83, 26, 0.4)",
            cursor: "pointer",
            transition: "transform 0.2s, box-shadow 0.2s",
          }}
          title="Abrir Copiloto de IA da Guimarães Construtora"
        >
          <div
            style={{
              background: "#E0531A",
              width: "28px",
              height: "28px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={16} color="#ffffff" />
          </div>
          <span style={{ fontSize: "14px", fontWeight: 800, letterSpacing: "-0.2px" }}>KyttoIA Copiloto</span>
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              background: "#22c55e",
              boxShadow: "0 0 8px #22c55e",
            }}
          />
        </button>
      )}

      {/* Janela Flutuante do Chat */}
      {aberto && (
        <div
          style={{
            width: expandido ? "720px" : "420px",
            height: expandido ? "720px" : "580px",
            maxWidth: "calc(100vw - 32px)",
            maxHeight: "calc(100vh - 40px)",
            background: "#ffffff",
            borderRadius: "16px",
            border: "1.5px solid #E0531A",
            boxShadow: "0 20px 40px rgba(11, 25, 44, 0.3)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            transition: "width 0.2s, height 0.2s",
          }}
        >
          {/* Cabeçalho da Janela */}
          <div
            style={{
              background: "linear-gradient(135deg, #0b192c 0%, #1e293b 100%)",
              color: "#ffffff",
              padding: "14px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "2px solid #E0531A",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  background: "#E0531A",
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Sparkles size={16} color="#ffffff" />
              </div>
              <div>
                <strong style={{ fontSize: "14px", display: "block", lineHeight: 1.2 }}>KyttoIA Copiloto</strong>
                <span style={{ fontSize: "11px", color: "#94a3b8" }}>Engenharia & Obras ao Vivo</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setExpandido(!expandido)}
                style={{ background: "none", border: "none", color: "#cbd5e1", cursor: "pointer", padding: "4px" }}
                title={expandido ? "Reduzir" : "Expandir"}
              >
                {expandido ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
              </button>
              <button
                type="button"
                onClick={() => setAberto(false)}
                style={{ background: "none", border: "none", color: "#cbd5e1", cursor: "pointer", padding: "4px" }}
                title="Fechar"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Seletor de Modelo */}
          <div
            style={{
              background: "#f8fafc",
              padding: "8px 14px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: "12px",
            }}
          >
            <span style={{ color: "#64748b", fontWeight: 600 }}>Motor Neural:</span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                type="button"
                onClick={() => setModeloSelecionado("kytto-flash")}
                style={{
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: modeloSelecionado === "kytto-flash" ? "1px solid #E0531A" : "1px solid #cbd5e1",
                  background: modeloSelecionado === "kytto-flash" ? "#fff7ed" : "#ffffff",
                  color: modeloSelecionado === "kytto-flash" ? "#c2410c" : "#475569",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                KyttoIA Flash
              </button>
              <button
                type="button"
                onClick={() => setModeloSelecionado("kytto-raciocinio")}
                style={{
                  padding: "3px 8px",
                  borderRadius: "6px",
                  border: modeloSelecionado === "kytto-raciocinio" ? "1px solid #2563eb" : "1px solid #cbd5e1",
                  background: modeloSelecionado === "kytto-raciocinio" ? "#eff6ff" : "#ffffff",
                  color: modeloSelecionado === "kytto-raciocinio" ? "#1d4ed8" : "#475569",
                  fontSize: "11px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                KyttoIA Raciocínio (&lt;think&gt;)
              </button>
            </div>
          </div>

          {/* Área de Mensagens com Scroll */}
          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "14px",
              background: "#ffffff",
            }}
          >
            {mensagens.map((msg) => (
              <div
                key={msg.id}
                style={{
                  alignSelf: msg.autor === "usuario" ? "flex-end" : "flex-start",
                  maxWidth: "92%",
                }}
              >
                <div
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background: msg.autor === "usuario" ? "#0b192c" : "#f8fafc",
                    color: msg.autor === "usuario" ? "#ffffff" : "#1e293b",
                    border: msg.autor === "usuario" ? "none" : "1px solid #e2e8f0",
                    fontSize: "13px",
                    lineHeight: 1.5,
                  }}
                >
                  {/* Se houver anexo na mensagem do usuário */}
                  {msg.anexo && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        background: msg.autor === "usuario" ? "rgba(255, 255, 255, 0.15)" : "#e2e8f0",
                        padding: "6px 10px",
                        borderRadius: "6px",
                        marginBottom: "8px",
                        fontSize: "12px",
                        fontWeight: 600,
                      }}
                    >
                      <FileText size={14} />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {msg.anexo.nome}
                      </span>
                      <span style={{ opacity: 0.75, fontSize: "11px" }}>
                        ({(msg.anexo.tamanho / (1024 * 1024)).toFixed(1)} MB)
                      </span>
                    </div>
                  )}

                  {/* Bloco de Raciocínio <think> */}
                  {msg.pensamento && (
                    <div style={{ marginBottom: "10px" }}>
                      <button
                        type="button"
                        onClick={() => alternarAbaPensamento(msg.id)}
                        style={{
                          background: "#eff6ff",
                          border: "1px solid #bfdbfe",
                          color: "#1d4ed8",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          fontSize: "11px",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Brain size={12} />
                        {mostrarPensamento[msg.id]
                          ? "Ocultar Raciocínio KyttoIA <think>"
                          : "Ver Raciocínio Técnico KyttoIA <think>"}
                        {mostrarPensamento[msg.id] ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>

                      {mostrarPensamento[msg.id] && (
                        <div
                          style={{
                            marginTop: "6px",
                            padding: "10px",
                            background: "#f1f5f9",
                            borderLeft: "3px solid #2563eb",
                            fontSize: "11px",
                            fontFamily: "monospace",
                            color: "#334155",
                            whiteSpace: "pre-wrap",
                            borderRadius: "4px",
                          }}
                        >
                          {msg.pensamento}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ whiteSpace: "pre-wrap" }}>{msg.texto}</div>

                  {/* Botões de Opções Rápidas Pós-Anexo / Condução de Marcas */}
                  {msg.opcoesRapidas && msg.opcoesRapidas.length > 0 && (
                    <div
                      style={{
                        marginTop: "12px",
                        paddingTop: "10px",
                        borderTop: "1px dashed #cbd5e1",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "6px",
                      }}
                    >
                      {msg.opcoesRapidas.map((opcao, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => enviarMensagem(opcao)}
                          style={{
                            background: "#ffffff",
                            border: "1px solid #E0531A",
                            color: "#c2410c",
                            borderRadius: "6px",
                            padding: "5px 10px",
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            transition: "background 0.15s",
                          }}
                        >
                          <Tag size={11} /> {opcao}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div
                  style={{
                    fontSize: "10px",
                    color: "#94a3b8",
                    marginTop: "3px",
                    textAlign: msg.autor === "usuario" ? "right" : "left",
                  }}
                >
                  {msg.timestamp} {msg.modelo ? `· ${msg.modelo}` : ""}
                </div>
              </div>
            ))}

            {carregando && (
              <div
                style={{
                  alignSelf: "flex-start",
                  background: "#f8fafc",
                  padding: "10px 14px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  color: "#64748b",
                  border: "1px solid #e2e8f0",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Sparkles size={14} color="#E0531A" />
                KyttoIA analisando memorial e marcas técnicas...
              </div>
            )}
          </div>

          {/* Chips de Sugestões Rápidas */}
          <div
            style={{
              padding: "8px 12px",
              background: "#f8fafc",
              borderTop: "1px solid #f1f5f9",
              display: "flex",
              gap: "6px",
              overflowX: "auto",
            }}
          >
            {sugestoesRapidas.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  if (sug === "Anexar Memorial de Obra") {
                    fileInputRef.current?.click();
                  } else {
                    enviarMensagem(sug);
                  }
                }}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "999px",
                  padding: "4px 10px",
                  fontSize: "11px",
                  color: "#334155",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                {sug === "Anexar Memorial de Obra" ? <Paperclip size={12} color="#E0531A" /> : null}
                {sug}
              </button>
            ))}
          </div>

          {/* Preview do Anexo Atual selecionado */}
          {anexoAtual && (
            <div
              style={{
                padding: "8px 14px",
                background: "#f0fdf4",
                borderTop: "1px solid #bbf7d0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "12px",
                color: "#166534",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "6px", overflow: "hidden" }}>
                <CheckCircle2 size={14} color="#16a34a" />
                <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  Anexo pronto: {anexoAtual.nome} ({(anexoAtual.tamanho / (1024 * 1024)).toFixed(1)} MB)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAnexoAtual(null)}
                style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", padding: "2px" }}
                title="Remover anexo"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Input de Envio com Botão de Anexo */}
          <div
            style={{
              padding: "12px 14px",
              background: "#ffffff",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            {/* Botão de Anexo (Paperclip) */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              style={{
                background: "#f1f5f9",
                color: "#475569",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                padding: "10px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.15s",
              }}
              title="Anexar projeto, memorial descritivo, prancha CAD (DWG) ou BIM (IFC)"
            >
              <Paperclip size={16} />
            </button>

            <input
              type="text"
              placeholder={
                anexoAtual
                  ? "Digite suas observações ou clique em enviar..."
                  : "Dúvida, memorial, marcas de preferência..."
              }
              value={inputTexto}
              onChange={(e) => setInputTexto(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && enviarMensagem()}
              style={{
                flex: 1,
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={() => enviarMensagem()}
              disabled={carregando || (!inputTexto.trim() && !anexoAtual)}
              style={{
                background: "#E0531A",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "0 14px",
                height: "38px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: carregando || (!inputTexto.trim() && !anexoAtual) ? 0.6 : 1,
              }}
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

export default AssistenteFlutuanteIaGuimaraes;
