import { CheckCircle2, Eraser, MessageCircle, Printer, Star } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, type ImovelAdmin, SITE } from "../lib/api";

interface ItemComodoChecklist {
  id: string;
  nome: string;
  status: "impecavel" | "bom" | "detalhes" | "reparos";
  observacao: string;
}

interface RegistroVisitaChecklist {
  id: string;
  dataHora: string;
  imovelCodigo: string;
  imovelTitulo: string;
  imovelBairro: string;
  imovelValor?: number;
  clienteNome: string;
  clienteTelefone: string;
  corretorNome: string;
  preVisita: {
    chavesRetiradas: boolean;
    gavetaClaviculario: string;
    proprietarioNotificado: boolean;
    imovelArejadoLuzes: boolean;
    fichaTecnicaConferida: boolean;
  };
  comodos: ItemComodoChecklist[];
  criteriosEstrelas: {
    localizacao: number;
    plantaEspaco: number;
    acabamento: number;
    custoBeneficio: number;
  };
  termometro: "muito_quente" | "quente" | "morno" | "frio";
  percepcaoPreco: "abaixo" | "justo" | "acima";
  decisaoCliente: "proposta" | "mais_opcoes" | "descartou";
  motivoDescarte?: string;
  parecerCorretor: string;
  proximosPassos: {
    simulacaoCaixa: boolean;
    minutaProposta: boolean;
    segundaVisita: boolean;
    servicoResolve: boolean;
  };
  assinaturaBase64?: string;
}

const COMODOS_PADRAO: ItemComodoChecklist[] = [
  { id: "1", nome: "Fachada & Entrada Principal", status: "bom", observacao: "" },
  { id: "2", nome: "Sala de Estar & Jantar", status: "impecavel", observacao: "" },
  { id: "3", nome: "Cozinha & Área de Serviço", status: "bom", observacao: "" },
  { id: "4", nome: "Suíte Principal & Banheiro", status: "impecavel", observacao: "" },
  { id: "5", nome: "Quartos Secundários", status: "bom", observacao: "" },
  { id: "6", nome: "Banheiro Social", status: "bom", observacao: "" },
  { id: "7", nome: "Garagem, Quintal & Varanda", status: "bom", observacao: "" },
];

export default function PainelChecklistVisita() {
  const [imoveisAcervo, setImoveisAcervo] = useState<ImovelAdmin[]>([]);
  const [buscaImovel, _setBuscaImovel] = useState("");
  const [imovelSelecionado, setImovelSelecionado] = useState<ImovelAdmin | null>(null);

  // Dados da visita
  const [clienteNome, setClienteNome] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [corretorNome, _setCorretorNome] = useState("Corretor Guimarães Construtora");
  const [dataVisita, setDataVisita] = useState<string>(new Date().toISOString().split("T")[0] || "2026-11-19");
  const [horaVisita, setHoraVisita] = useState("10:00");

  // Etapa 1: Pré-visita
  const [chavesRetiradas, setChavesRetiradas] = useState(true);
  const [gavetaClaviculario, setGavetaClaviculario] = useState("Gaveta 04 - B2");
  const [proprietarioNotificado, setProprietarioNotificado] = useState(true);
  const [imovelArejado, setImovelArejado] = useState(true);
  const [fichaTecnicaConferida, setFichaTecnicaConferida] = useState(true);

  // Etapa 2: Cômodos
  const [comodos, setComodos] = useState<ItemComodoChecklist[]>(COMODOS_PADRAO);

  // Etapa 3: Avaliação
  const [estrelaLocalizacao, setEstrelaLocalizacao] = useState(5);
  const [estrelaPlanta, setEstrelaPlanta] = useState(4);
  const [estrelaAcabamento, setEstrelaAcabamento] = useState(4);
  const [estrelaCusto, setEstrelaCusto] = useState(5);
  const [termometro, setTermometro] = useState<"muito_quente" | "quente" | "morno" | "frio">("muito_quente");
  const [percepcaoPreco, _setPercepcaoPreco] = useState<"abaixo" | "justo" | "acima">("justo");
  const [decisaoCliente, setDecisaoCliente] = useState<"proposta" | "mais_opcoes" | "descartou">("proposta");
  const [motivoDescarte, setMotivoDescarte] = useState("");

  // Etapa 4: Corretor & Próximos passos
  const [parecerCorretor, setParecerCorretor] = useState(
    "Cliente demonstrou forte interesse pela suíte e área gourmet. Tem entrada aprovada no FGTS e deseja proposta.",
  );
  const [simulacaoCaixa, setSimulacaoCaixa] = useState(true);
  const [minutaProposta, setMinutaProposta] = useState(true);
  const [segundaVisita, setSegundaVisita] = useState(false);
  const [servicoResolve, setServicoResolve] = useState(false);

  // Assinatura touch
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [temAssinatura, setTemAssinatura] = useState(false);

  // Histórico salvo
  const [historico, setHistorico] = useState<RegistroVisitaChecklist[]>([]);
  const [salvoSucesso, setSalvoSucesso] = useState(false);
  const [checklistAtivoModal, setChecklistAtivoModal] = useState<RegistroVisitaChecklist | null>(null);

  // Carrega imóveis do acervo
  useEffect(() => {
    api.imobiliaria.admin.imoveis.listar
      .query({ site: SITE })
      .then((lista) => {
        setImoveisAcervo(lista);
        if (lista.length > 0 && !imovelSelecionado) {
          setImovelSelecionado(lista[0] ?? null);
          setClienteNome("Marcos Vinicius de Souza");
          setClienteTelefone("(65) 99981-2244");
        }
      })
      .catch(() => {});

    // Carrega histórico do localStorage
    try {
      const h = localStorage.getItem("cn-checklists-visitas");
      if (h) {
        setHistorico(JSON.parse(h));
      } else {
        // Mock inicial realista de Tangará da Serra
        const mock: RegistroVisitaChecklist[] = [
          {
            id: "chk-001",
            dataHora: `${new Date().toISOString().split("T")[0]} 09:30`,
            imovelCodigo: "CA0145",
            imovelTitulo: "Casa 3 Quartos com Varanda Gourmet",
            imovelBairro: "Jardim Europa",
            imovelValor: 480000,
            clienteNome: "Carlos Eduardo Mendes",
            clienteTelefone: "(65) 99912-3344",
            corretorNome: "Roberto Santos (CRECI 11420)",
            preVisita: {
              chavesRetiradas: true,
              gavetaClaviculario: "Gaveta 02",
              proprietarioNotificado: true,
              imovelArejadoLuzes: true,
              fichaTecnicaConferida: true,
            },
            comodos: COMODOS_PADRAO,
            criteriosEstrelas: { localizacao: 5, plantaEspaco: 5, acabamento: 4, custoBeneficio: 5 },
            termometro: "muito_quente",
            percepcaoPreco: "justo",
            decisaoCliente: "proposta",
            parecerCorretor: "Cliente adorou o quintal e espaço para piscina. Proposta em elaboração.",
            proximosPassos: { simulacaoCaixa: true, minutaProposta: true, segundaVisita: false, servicoResolve: false },
          },
          {
            id: "chk-002",
            dataHora: `${new Date().toISOString().split("T")[0]} 14:00`,
            imovelCodigo: "AP0088",
            imovelTitulo: "Apartamento 2 Suítes Mobiliado",
            imovelBairro: "Centro",
            imovelValor: 395000,
            clienteNome: "Dra. Juliana Prado",
            clienteTelefone: "(65) 99654-7788",
            corretorNome: "Ana Paula Silva (CRECI 9821)",
            preVisita: {
              chavesRetiradas: true,
              gavetaClaviculario: "Portaria Condomínio",
              proprietarioNotificado: true,
              imovelArejadoLuzes: true,
              fichaTecnicaConferida: true,
            },
            comodos: COMODOS_PADRAO,
            criteriosEstrelas: { localizacao: 5, plantaEspaco: 4, acabamento: 5, custoBeneficio: 4 },
            termometro: "quente",
            percepcaoPreco: "justo",
            decisaoCliente: "mais_opcoes",
            parecerCorretor: "Gostou muito dos armários planejados. Quer ver mais uma opção no Bosque.",
            proximosPassos: { simulacaoCaixa: true, minutaProposta: false, segundaVisita: true, servicoResolve: false },
          },
        ];
        setHistorico(mock);
      }
    } catch {}
  }, [imovelSelecionado]);

  // Lógica do Canvas de Assinatura
  const iniciarDesenho = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    setDesenhando(true);
    setTemAssinatura(true);

    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0f172a";
  };

  const desenhar = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!desenhando) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const touch = "touches" in e && e.touches.length > 0 ? e.touches[0] : null;
    const clientX = touch ? touch.clientX : (e as React.MouseEvent).clientX;
    const clientY = touch ? touch.clientY : (e as React.MouseEvent).clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const pararDesenho = () => {
    setDesenhando(false);
  };

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setTemAssinatura(false);
  };

  const salvarChecklist = () => {
    if (!imovelSelecionado && !buscaImovel) {
      alert("Por favor, selecione ou informe o código do imóvel.");
      return;
    }
    if (!clienteNome) {
      alert("Por favor, informe o nome do cliente visitante.");
      return;
    }

    const canvas = canvasRef.current;
    const assinaturaBase64 = canvas && temAssinatura ? canvas.toDataURL("image/png") : undefined;

    const novoRegistro: RegistroVisitaChecklist = {
      id: `chk-${Date.now()}`,
      dataHora: `${dataVisita} ${horaVisita}`,
      imovelCodigo: imovelSelecionado ? imovelSelecionado.codigo.toUpperCase() : buscaImovel.toUpperCase(),
      imovelTitulo: imovelSelecionado ? imovelSelecionado.titulo : "Imóvel em Tangará da Serra",
      imovelBairro: imovelSelecionado ? imovelSelecionado.bairro : "Centro",
      imovelValor: imovelSelecionado?.precoVenda,
      clienteNome,
      clienteTelefone,
      corretorNome,
      preVisita: {
        chavesRetiradas,
        gavetaClaviculario,
        proprietarioNotificado,
        imovelArejadoLuzes: imovelArejado,
        fichaTecnicaConferida,
      },
      comodos,
      criteriosEstrelas: {
        localizacao: estrelaLocalizacao,
        plantaEspaco: estrelaPlanta,
        acabamento: estrelaAcabamento,
        custoBeneficio: estrelaCusto,
      },
      termometro,
      percepcaoPreco,
      decisaoCliente,
      motivoDescarte,
      parecerCorretor,
      proximosPassos: {
        simulacaoCaixa,
        minutaProposta,
        segundaVisita,
        servicoResolve,
      },
      assinaturaBase64,
    };

    const atualizado = [novoRegistro, ...historico];
    setHistorico(atualizado);
    try {
      localStorage.setItem("cn-checklists-visitas", JSON.stringify(atualizado));
    } catch {}

    setSalvoSucesso(true);
    setTimeout(() => setSalvoSucesso(false), 4000);
  };

  const gerarLinkWhatsApp = (visita: RegistroVisitaChecklist) => {
    const texto = `Olá *${visita.clienteNome}*! Agradecemos muito a sua visita hoje ao imóvel *${visita.imovelCodigo}* (${visita.imovelTitulo}, no bairro ${visita.imovelBairro}).\n\nRegistramos seu parecer e suas impressões no nosso sistema oficial Guimarães Construtora.\n\nFicamos à disposição para darmos o próximo passo com a minuta da proposta e simulação Caixa Aqui!\n\nAtenciosamente,\n*${visita.corretorNome}* - Guimarães Construtora Tangará da Serra`;
    const foneLimpo = visita.clienteTelefone.replace(/\D/g, "");
    return `https://wa.me/55${foneLimpo}?text=${encodeURIComponent(texto)}`;
  };

  const atualizarComodoStatus = (id: string, status: ItemComodoChecklist["status"]) => {
    setComodos((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
  };

  const atualizarComodoObs = (id: string, observacao: string) => {
    setComodos((prev) => prev.map((c) => (c.id === id ? { ...c, observacao } : c)));
  };

  return (
    <div
      className="painel-pagina gestao-pagina"
      style={{ maxWidth: "1200px", margin: "0 auto", paddingBottom: "80px" }}
    >
      {/* TOPO */}
      <header className="gestao-titulo" style={{ marginBottom: "20px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#2563eb",
                color: "#ffffff",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              Em Campo · Corretor
            </span>
            <span
              style={{
                background: "#dbeafe",
                color: "#1e40af",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Ficha & Percepção do Cliente
            </span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
            Checklist de Visita Presencial ao Imóvel
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "6px 0 0 0" }}>
            Roteiro estruturado de checagem pré-visita, inspeção dos cômodos, termômetro de compra e assinatura digital
            na tela.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={salvarChecklist}
            style={{
              padding: "10px 18px",
              background: "#2563eb",
              color: "#ffffff",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(37, 99, 235, 0.3)",
            }}
          >
            <CheckCircle2 size={16} />
            <span>Salvar Checklist</span>
          </button>

          <Link
            to="/painel"
            style={{
              padding: "10px 16px",
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 600,
              color: "#475569",
              textDecoration: "none",
            }}
          >
            Voltar ao Painel
          </Link>
        </div>
      </header>

      {/* FEEDBACK DE SALVAMENTO */}
      {salvoSucesso && (
        <div
          style={{
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            borderRadius: "12px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            color: "#065f46",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={20} color="#059669" />
            <strong style={{ fontSize: "14px" }}>
              Checklist de visita salvo com sucesso no histórico da Guimarães Construtora!
            </strong>
          </div>
          <span style={{ fontSize: "12px", color: "#047857" }}>Disponível para emissão de proposta e WhatsApp</span>
        </div>
      )}

      {/* BLOCO 1: SELETOR DE IMÓVEL E DADOS DO CLIENTE */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
        }}
      >
        <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
          1. Identificação do Imóvel & Agendamento
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
            >
              Selecionar Imóvel do Acervo
            </label>
            <select
              value={imovelSelecionado?.id || ""}
              onChange={(e) => {
                const im = imoveisAcervo.find((i) => i.id === e.target.value);
                if (im) setImovelSelecionado(im);
              }}
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                background: "#f8fafc",
              }}
            >
              {imoveisAcervo.map((im) => (
                <option key={im.id} value={im.id}>
                  {im.codigo.toUpperCase()} · {im.titulo} ({im.bairro}) -{" "}
                  {im.precoVenda
                    ? im.precoVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                    : "Consulte"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
            >
              Nome Completo do Cliente Visitante
            </label>
            <input
              type="text"
              value={clienteNome}
              onChange={(e) => setClienteNome(e.target.value)}
              placeholder="Ex: Carlos Eduardo Mendes"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
              }}
            />
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
            >
              WhatsApp do Cliente
            </label>
            <input
              type="text"
              value={clienteTelefone}
              onChange={(e) => setClienteTelefone(e.target.value)}
              placeholder="(65) 99999-0000"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
              }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <div>
              <label
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
              >
                Data da Visita
              </label>
              <input
                type="date"
                value={dataVisita}
                onChange={(e) => setDataVisita(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>
            <div>
              <label
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
              >
                Horário
              </label>
              <input
                type="time"
                value={horaVisita}
                onChange={(e) => setHoraVisita(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                }}
              />
            </div>
          </div>
        </div>

        {imovelSelecionado && (
          <div
            style={{
              marginTop: "16px",
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: "10px",
              padding: "12px 16px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <div>
              <strong style={{ fontSize: "13px", color: "#166534" }}>
                CÓD. {imovelSelecionado.codigo.toUpperCase()} · {imovelSelecionado.titulo}
              </strong>
              <span style={{ fontSize: "12px", color: "#15803d", display: "block" }}>
                Bairro {imovelSelecionado.bairro} · {imovelSelecionado.quartos || 3} quartos
              </span>
            </div>
            <div style={{ fontSize: "14px", fontWeight: 800, color: "#166534" }}>
              {imovelSelecionado.precoVenda
                ? imovelSelecionado.precoVenda.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                : "Consulte"}
            </div>
          </div>
        )}
      </section>

      {/* BLOCO 2: CHECAGEM PRÉ-VISITA (CHECK-IN) */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
        }}
      >
        <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
          2. Checagem Pré-Visita (Check-in do Corretor)
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px" }}>
          <label
            style={{
              background: chavesRetiradas ? "#f0fdf4" : "#f8fafc",
              border: `1px solid ${chavesRetiradas ? "#86efac" : "#cbd5e1"}`,
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={chavesRetiradas}
              onChange={(e) => setChavesRetiradas(e.target.checked)}
              style={{ marginTop: "3px" }}
            />
            <div>
              <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>Chaves no Claviculário</strong>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Retiradas da imobiliária / portaria</span>
              <input
                type="text"
                value={gavetaClaviculario}
                onChange={(e) => setGavetaClaviculario(e.target.value)}
                placeholder="Ex: Gaveta 04 - B2"
                style={{
                  marginTop: "6px",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "11px",
                  width: "100%",
                }}
              />
            </div>
          </label>

          <label
            style={{
              background: proprietarioNotificado ? "#f0fdf4" : "#f8fafc",
              border: `1px solid ${proprietarioNotificado ? "#86efac" : "#cbd5e1"}`,
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={proprietarioNotificado}
              onChange={(e) => setProprietarioNotificado(e.target.checked)}
              style={{ marginTop: "3px" }}
            />
            <div>
              <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>Proprietário Notificado</strong>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Avisado sobre a data e horário pelo WhatsApp</span>
            </div>
          </label>

          <label
            style={{
              background: imovelArejado ? "#f0fdf4" : "#f8fafc",
              border: `1px solid ${imovelArejado ? "#86efac" : "#cbd5e1"}`,
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={imovelArejado}
              onChange={(e) => setImovelArejado(e.target.checked)}
              style={{ marginTop: "3px" }}
            />
            <div>
              <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>Imóvel Arejado & Luzes</strong>
              <span style={{ fontSize: "11px", color: "#64748b" }}>
                Chegada antecipada para abrir janelas e ligar luzes
              </span>
            </div>
          </label>

          <label
            style={{
              background: fichaTecnicaConferida ? "#f0fdf4" : "#f8fafc",
              border: `1px solid ${fichaTecnicaConferida ? "#86efac" : "#cbd5e1"}`,
              borderRadius: "10px",
              padding: "12px",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              checked={fichaTecnicaConferida}
              onChange={(e) => setFichaTecnicaConferida(e.target.checked)}
              style={{ marginTop: "3px" }}
            />
            <div>
              <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>Ficha Técnica em Mãos</strong>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Metragens, IPTU, taxa de condomínio conferidas</span>
            </div>
          </label>
        </div>
      </section>

      {/* BLOCO 3: TOUR E INSPEÇÃO DOS CÔMODOS */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              3. Tour e Inspeção dos Cômodos durante a Visita
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Avalie o estado de cada ambiente enquanto apresenta o imóvel ao visitante.
            </p>
          </div>
          <span
            style={{
              fontSize: "11px",
              background: "#f1f5f9",
              padding: "4px 8px",
              borderRadius: "6px",
              color: "#475569",
            }}
          >
            {comodos.length} ambientes avaliados
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {comodos.map((c) => (
            <div
              key={c.id}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "12px 14px",
                display: "grid",
                gridTemplateColumns: "minmax(180px, 1fr) minmax(280px, 1.5fr) minmax(200px, 1fr)",
                gap: "12px",
                alignItems: "center",
              }}
            >
              <div>
                <strong style={{ fontSize: "13px", color: "#0f172a", display: "block" }}>{c.nome}</strong>
              </div>

              {/* BOTOES DE STATUS */}
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {[
                  { id: "impecavel", label: "Impecável", cor: "#059669", bg: "#d1fae5" },
                  { id: "bom", label: "Bom Estado", cor: "#2563eb", bg: "#dbeafe" },
                  { id: "detalhes", label: "Pequenos Detalhes", cor: "#d97706", bg: "#fef3c7" },
                  { id: "reparos", label: "Precisa Reparo", cor: "#dc2626", bg: "#fee2e2" },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => atualizarComodoStatus(c.id, st.id as any)}
                    style={{
                      padding: "4px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      border: c.status === st.id ? `2px solid ${st.cor}` : "1px solid #cbd5e1",
                      background: c.status === st.id ? st.bg : "#ffffff",
                      color: c.status === st.id ? st.cor : "#64748b",
                    }}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <div>
                <input
                  type="text"
                  value={c.observacao}
                  onChange={(e) => atualizarComodoObs(c.id, e.target.value)}
                  placeholder="Observação rápida (ex: luz forte, piso novo)"
                  style={{
                    width: "100%",
                    padding: "6px 10px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "11px",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO 4: AVALIAÇÃO E PERCEPÇÃO DO CLIENTE */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
        }}
      >
        <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
          4. Percepção do Cliente & Termômetro de Compra
        </h2>

        {/* NOTAS ESTRELAS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "16px",
            marginBottom: "20px",
          }}
        >
          {[
            { label: "Localização & Vizinhança", valor: estrelaLocalizacao, set: setEstrelaLocalizacao },
            { label: "Espaço & Planta", valor: estrelaPlanta, set: setEstrelaPlanta },
            { label: "Padrão de Acabamento", valor: estrelaAcabamento, set: setEstrelaAcabamento },
            { label: "Custo-Benefício & Preço", valor: estrelaCusto, set: setEstrelaCusto },
          ].map((item) => (
            <div
              key={item.label}
              style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}
            >
              <span
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
              >
                {item.label}
              </span>
              <div style={{ display: "flex", gap: "4px" }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => item.set(star)}
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      padding: "2px",
                    }}
                  >
                    <Star
                      size={20}
                      fill={star <= item.valor ? "#f59e0b" : "none"}
                      color={star <= item.valor ? "#f59e0b" : "#cbd5e1"}
                    />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* TERMÔMETRO E DECISÃO */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
            >
              Termômetro de Interesse
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              {[
                { id: "muito_quente", label: "🔥 Muito Quente", desc: "Vai fazer proposta" },
                { id: "quente", label: "☀️ Quente", desc: "Gostou bastante" },
                { id: "morno", label: "🌤️ Morno", desc: "Quer ver opções" },
                { id: "frio", label: "❄️ Frio", desc: "Descartado" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTermometro(t.id as any)}
                  style={{
                    padding: "10px",
                    borderRadius: "8px",
                    border: termometro === t.id ? "2px solid #2563eb" : "1px solid #cbd5e1",
                    background: termometro === t.id ? "#eff6ff" : "#ffffff",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <strong style={{ fontSize: "12px", color: "#0f172a", display: "block" }}>{t.label}</strong>
                  <span style={{ fontSize: "11px", color: "#64748b" }}>{t.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}
            >
              Decisão Preliminar do Cliente
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {[
                { id: "proposta", label: "Gostou e deseja formalizar Proposta de Compra/Locação" },
                { id: "mais_opcoes", label: "Gostou do perfil, mas deseja ver mais 1 ou 2 opções" },
                { id: "descartou", label: "Descartou o imóvel (não atende às expectativas)" },
              ].map((d) => (
                <label
                  key={d.id}
                  style={{
                    background: decisaoCliente === d.id ? "#f0fdf4" : "#ffffff",
                    border: `1px solid ${decisaoCliente === d.id ? "#86efac" : "#cbd5e1"}`,
                    borderRadius: "8px",
                    padding: "10px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: decisaoCliente === d.id ? 700 : 500,
                  }}
                >
                  <input
                    type="radio"
                    name="decisao"
                    checked={decisaoCliente === d.id}
                    onChange={() => setDecisaoCliente(d.id as any)}
                  />
                  <span>{d.label}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {decisaoCliente === "descartou" && (
          <div style={{ marginTop: "14px" }}>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#dc2626", display: "block", marginBottom: "4px" }}
            >
              Motivo do Descarte (Feedback para o Proprietário)
            </label>
            <input
              type="text"
              value={motivoDescarte}
              onChange={(e) => setMotivoDescarte(e.target.value)}
              placeholder="Ex: Quartos pequenos, sem espaço para piscina, valor acima do orçamento"
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #fca5a5",
                fontSize: "12px",
              }}
            />
          </div>
        )}
      </section>

      {/* BLOCO 5: PARECER DO CORRETOR E PRÓXIMOS PASSOS */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "20px",
        }}
      >
        <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "0 0 16px 0", color: "#0f172a" }}>
          5. Parecer do Corretor & Próximas Ações
        </h2>

        <div style={{ marginBottom: "14px" }}>
          <label style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "6px" }}>
            Parecer Operacional do Corretor
          </label>
          <textarea
            rows={3}
            value={parecerCorretor}
            onChange={(e) => setParecerCorretor(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px",
              borderRadius: "8px",
              border: "1px solid #cbd5e1",
              fontSize: "13px",
              lineHeight: 1.4,
            }}
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px" }}>
          <label
            style={{
              background: simulacaoCaixa ? "#eff6ff" : "#ffffff",
              border: `1px solid ${simulacaoCaixa ? "#93c5fd" : "#cbd5e1"}`,
              borderRadius: "8px",
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            <input type="checkbox" checked={simulacaoCaixa} onChange={(e) => setSimulacaoCaixa(e.target.checked)} />
            <span>Enviar Simulação Caixa Aqui (Correspondente)</span>
          </label>

          <label
            style={{
              background: minutaProposta ? "#eff6ff" : "#ffffff",
              border: `1px solid ${minutaProposta ? "#93c5fd" : "#cbd5e1"}`,
              borderRadius: "8px",
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            <input type="checkbox" checked={minutaProposta} onChange={(e) => setMinutaProposta(e.target.checked)} />
            <span>Elaborar Minuta de Proposta de Compra</span>
          </label>

          <label
            style={{
              background: segundaVisita ? "#eff6ff" : "#ffffff",
              border: `1px solid ${segundaVisita ? "#93c5fd" : "#cbd5e1"}`,
              borderRadius: "8px",
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            <input type="checkbox" checked={segundaVisita} onChange={(e) => setSegundaVisita(e.target.checked)} />
            <span>Agendar 2ª Visita com Cônjuge / Sócio</span>
          </label>

          <label
            style={{
              background: servicoResolve ? "#eff6ff" : "#ffffff",
              border: `1px solid ${servicoResolve ? "#93c5fd" : "#cbd5e1"}`,
              borderRadius: "8px",
              padding: "10px 12px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            <input type="checkbox" checked={servicoResolve} onChange={(e) => setServicoResolve(e.target.checked)} />
            <span>Acionar Loja Resolve para Pequenos Ajustes</span>
          </label>
        </div>
      </section>

      {/* BLOCO 6: ASSINATURA TOUCH DO CLIENTE / CORRETOR */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          marginBottom: "28px",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              6. Confirmação & Rubrica Touch do Visitante
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Assine com o dedo ou caneta touch S-Pen do Samsung Galaxy Tab para formalizar a realização da visita.
            </p>
          </div>

          <button
            type="button"
            onClick={limparAssinatura}
            style={{
              padding: "6px 12px",
              background: "#f1f5f9",
              border: "1px solid #cbd5e1",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 600,
              color: "#475569",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              cursor: "pointer",
            }}
          >
            <Eraser size={13} />
            <span>Limpar Assinatura</span>
          </button>
        </div>

        <div
          style={{
            border: "2px dashed #cbd5e1",
            borderRadius: "12px",
            background: "#f8fafc",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "10px",
          }}
        >
          <canvas
            ref={canvasRef}
            width={500}
            height={160}
            onMouseDown={iniciarDesenho}
            onMouseMove={desenhar}
            onMouseUp={pararDesenho}
            onMouseLeave={pararDesenho}
            onTouchStart={iniciarDesenho}
            onTouchMove={desenhar}
            onTouchEnd={pararDesenho}
            style={{
              width: "100%",
              maxWidth: "500px",
              height: "160px",
              background: "#ffffff",
              borderRadius: "8px",
              touchAction: "none",
              cursor: "crosshair",
            }}
          />
          <span style={{ fontSize: "11px", color: "#94a3b8", marginTop: "6px" }}>
            {temAssinatura ? "✓ Rubrica registrada" : "Assine acima com o dedo ou caneta touch"}
          </span>
        </div>
      </section>

      {/* BOTÕES DE AÇÃO PRINCIPAL */}
      <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginBottom: "40px" }}>
        <button
          type="button"
          onClick={salvarChecklist}
          style={{
            padding: "14px 28px",
            background: "#2563eb",
            color: "#ffffff",
            borderRadius: "12px",
            fontSize: "15px",
            fontWeight: 800,
            border: "none",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(37, 99, 235, 0.3)",
          }}
        >
          <CheckCircle2 size={18} />
          <span>Salvar Checklist & Concluir Visita</span>
        </button>
      </div>

      {/* HISTÓRICO DE VISITAS REALIZADAS */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
              Histórico de Visitas Registradas ({historico.length})
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Checklists concluídos em Tangará da Serra com termômetro e comprovante para WhatsApp.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {historico.map((v) => {
            const whatsUrl = gerarLinkWhatsApp(v);
            return (
              <div
                key={v.id}
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "14px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <span
                      style={{
                        background: "#dbeafe",
                        color: "#1e40af",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      CÓD. {v.imovelCodigo}
                    </span>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>{v.dataHora}</span>
                    <span
                      style={{
                        background: v.termometro === "muito_quente" ? "#fee2e2" : "#fef3c7",
                        color: v.termometro === "muito_quente" ? "#b91c1c" : "#b45309",
                        padding: "2px 6px",
                        borderRadius: "4px",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {v.termometro === "muito_quente"
                        ? "🔥 Muito Quente"
                        : v.termometro === "quente"
                          ? "☀️ Quente"
                          : "🌤️ Morno"}
                    </span>
                  </div>

                  <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                    {v.imovelTitulo} ({v.imovelBairro})
                  </strong>
                  <span style={{ fontSize: "12px", color: "#475569" }}>
                    Visitante: <strong>{v.clienteNome}</strong> · {v.clienteTelefone} · Corretor: {v.corretorNome}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <a
                    href={whatsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: "8px 14px",
                      background: "#25d366",
                      color: "#ffffff",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: 700,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>Enviar WhatsApp</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setChecklistAtivoModal(v)}
                    style={{
                      padding: "8px 14px",
                      background: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      fontSize: "12px",
                      fontWeight: 600,
                      color: "#334155",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Printer size={14} />
                    <span>Ver Ficha</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* MODAL DE VISUALIZAÇÃO / IMPRESSÃO DA FICHA */}
      {checklistAtivoModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: "16px",
              padding: "28px",
              maxWidth: "650px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                marginBottom: "16px",
              }}
            >
              <div>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#2563eb", textTransform: "uppercase" }}>
                  Comprovante Oficial de Visita
                </span>
                <h3 style={{ fontSize: "18px", fontWeight: 800, margin: "2px 0 0 0", color: "#0f172a" }}>
                  Ficha da Visita · Cód. {checklistAtivoModal.imovelCodigo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setChecklistAtivoModal(null)}
                style={{
                  background: "#f1f5f9",
                  border: "none",
                  borderRadius: "8px",
                  padding: "6px 12px",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ✕ Fechar
              </button>
            </div>

            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "14px", fontSize: "13px", lineHeight: 1.6 }}>
              <p>
                <strong>Imóvel:</strong> {checklistAtivoModal.imovelTitulo} ({checklistAtivoModal.imovelBairro})
              </p>
              <p>
                <strong>Visitante:</strong> {checklistAtivoModal.clienteNome} ({checklistAtivoModal.clienteTelefone})
              </p>
              <p>
                <strong>Corretor:</strong> {checklistAtivoModal.corretorNome}
              </p>
              <p>
                <strong>Data & Hora:</strong> {checklistAtivoModal.dataHora}
              </p>
              <p>
                <strong>Termômetro:</strong> {checklistAtivoModal.termometro.toUpperCase()}
              </p>
              <p>
                <strong>Parecer:</strong> {checklistAtivoModal.parecerCorretor}
              </p>
            </div>

            {checklistAtivoModal.assinaturaBase64 && (
              <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>Rubrica do Visitante:</span>
                <img
                  src={checklistAtivoModal.assinaturaBase64}
                  alt="Rubrica do Visitante"
                  style={{ maxWidth: "200px", display: "block", marginTop: "4px" }}
                />
              </div>
            )}

            <div style={{ marginTop: "20px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: "8px 16px",
                  background: "#0f172a",
                  color: "#ffffff",
                  borderRadius: "8px",
                  fontWeight: 700,
                  fontSize: "12px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Imprimir Ficha A4
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
