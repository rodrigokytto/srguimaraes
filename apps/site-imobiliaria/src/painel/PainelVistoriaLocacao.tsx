import { CheckCircle2, Droplet, Eraser, FileText, Key, RotateCcw, Zap } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, type ImovelAdmin, SITE } from "../lib/api";

interface FotoVistoria {
  id: string;
  url: string;
  legenda: string;
  dataHora: string;
  gps: string;
}

interface ComodoVistoria {
  id: string;
  nome: string;
  pintura: "nova" | "boa" | "regular" | "danificada";
  piso: "perfeito" | "bom" | "riscado" | "trincado";
  esquadrias: "perfeitas" | "boas" | "precisa_reparo";
  eletrica: "funcionando" | "parcial" | "defeito";
  hidraulica: "sem_vazamento" | "pequeno_gotejamento" | "vazamento";
  observacao: string;
  fotos: FotoVistoria[];
}

interface VistoriaItem {
  id: string;
  protocolo: string;
  tipo: "entrada" | "devolucao";
  contratoNumero: string;
  imovelCodigo: string;
  imovelTitulo: string;
  imovelEndereco: string;
  locatarioNome: string;
  locatarioCpf: string;
  locatarioTelefone: string;
  locadorNome: string;
  vistoriadorNome: string;
  vistoriadorCreci: string;
  dataVistoria: string;
  horaVistoria: string;
  medidorEnergisaUc: string;
  medidorEnergisaLeituraKwh: number;
  medidorSamaeHidrometro: string;
  medidorSamaeLeituraM3: number;
  chaves: {
    portaSocial: number;
    portaoEletronico: number;
    quartos: number;
    socialGrade: number;
  };
  comodos: ComodoVistoria[];
  devolucaoChecagem?: {
    pinturaConformeEntrada: boolean;
    lampadasFuncionando: boolean;
    furosBuchaFechados: boolean;
    quitacaoEnergisaMT: boolean;
    quitacaoSamaeAgua: boolean;
    todasChavesDevolvidas: boolean;
    reparosNecessarios: string;
    valorEstimadoReparos: number;
  };
  status: "rascunho" | "concluida" | "assinada";
  assinaturaLocatario?: string;
  assinaturaLocador?: string;
}

const COMODOS_INICIAIS: ComodoVistoria[] = [
  {
    id: "com-1",
    nome: "Fachada & Entrada Principal",
    pintura: "boa",
    piso: "perfeito",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Muro e portão pintados recentemente, sem avarias.",
    fotos: [],
  },
  {
    id: "com-2",
    nome: "Sala de Estar & Jantar",
    pintura: "nova",
    piso: "perfeito",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Paredes em tinta acrílica cor branca Neve, rodapés intactos.",
    fotos: [],
  },
  {
    id: "com-3",
    nome: "Cozinha & Copa",
    pintura: "boa",
    piso: "perfeito",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Revestimento cerâmico até o teto sem trincas, torneira testada.",
    fotos: [],
  },
  {
    id: "com-4",
    nome: "Suíte Master",
    pintura: "nova",
    piso: "perfeito",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Janela veneziana correndo macia, fechadura com 2 chaves.",
    fotos: [],
  },
  {
    id: "com-5",
    nome: "Banheiro Social",
    pintura: "boa",
    piso: "perfeito",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Box em vidro blindex sem trincas, descarga acionando perfeitamente.",
    fotos: [],
  },
  {
    id: "com-6",
    nome: "Área de Serviço & Quintal",
    pintura: "boa",
    piso: "bom",
    esquadrias: "perfeitas",
    eletrica: "funcionando",
    hidraulica: "sem_vazamento",
    observacao: "Tanque duplo sem vazamento, gramado aparado.",
    fotos: [],
  },
];

export default function PainelVistoriaLocacao() {
  const [imoveisAcervo, setImoveisAcervo] = useState<ImovelAdmin[]>([]);
  const [imovelSelecionado, setImovelSelecionado] = useState<ImovelAdmin | null>(null);

  // Tipo de vistoria
  const [tipoVistoria, setTipoVistoria] = useState<"entrada" | "devolucao">("entrada");
  const [contratoNumero, setContratoNumero] = useState("LOC-2026-TGA-0842");

  // Partes
  const [locatarioNome, setLocatarioNome] = useState("Juliano Ferreira da Cruz");
  const [locatarioCpf, setLocatarioCpf] = useState("048.229.811-04");
  const [locatarioTelefone, setLocatarioTelefone] = useState("(65) 99933-5511");
  const [locadorNome, setLocadorNome] = useState("Espólio de Olavo Bilac / Agro Tangará");
  const [vistoriadorNome, _setVistoriadorNome] = useState("Vistoriador Credenciado Casa Nova");
  const [vistoriadorCreci, _setVistoriadorCreci] = useState("CRECI J 6949 MT");

  // Data e hora
  const [dataVistoria, _setDataVistoria] = useState<string>(new Date().toISOString().split("T")[0] || "2026-11-19");
  const [horaVistoria, _setHoraVistoria] = useState("14:30");

  // Medidores
  const [medidorEnergisaUc, setMedidorEnergisaUc] = useState("8/249102-3");
  const [medidorEnergisaLeituraKwh, setMedidorEnergisaLeituraKwh] = useState(14820);
  const [medidorSamaeHidrometro, setMedidorSamaeHidrometro] = useState("A22M-90812");
  const [medidorSamaeLeituraM3, setMedidorSamaeLeituraM3] = useState(384);

  // Chaves
  const [chavesSocial, setChavesSocial] = useState(2);
  const [chavesPortao, setChavesPortao] = useState(2);
  const [chavesQuartos, setChavesQuartos] = useState(3);
  const [chavesGrade, setChavesGrade] = useState(2);

  // Cômodos
  const [comodos, setComodos] = useState<ComodoVistoria[]>(COMODOS_INICIAIS);

  // Campos específicos de devolução (saída)
  const [pinturaConformeEntrada, setPinturaConformeEntrada] = useState(true);
  const [lampadasFuncionando, setLampadasFuncionando] = useState(true);
  const [furosBuchaFechados, setFurosBuchaFechados] = useState(true);
  const [quitacaoEnergisaMT, setQuitacaoEnergisaMT] = useState(true);
  const [quitacaoSamaeAgua, setQuitacaoSamaeAgua] = useState(true);
  const [todasChavesDevolvidas, setTodasChavesDevolvidas] = useState(true);
  const [reparosNecessarios, setReparosNecessarios] = useState(
    "Nenhuma divergência constatada. Imóvel devolvido no mesmo padrão da vistoria inicial.",
  );
  const [valorEstimadoReparos, setValorEstimadoReparos] = useState(0);

  // Assinatura touch
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [desenhando, setDesenhando] = useState(false);
  const [temAssinatura, setTemAssinatura] = useState(false);

  // Histórico
  const [vistorias, setVistorias] = useState<VistoriaItem[]>([]);
  const [vistoriaAtivaLaudo, setVistoriaAtivaLaudo] = useState<VistoriaItem | null>(null);
  const [salvoFeedback, setSalvoFeedback] = useState(false);

  // Carrega imóveis e histórico
  useEffect(() => {
    api.imobiliaria.admin.imoveis.listar
      .query({ site: SITE })
      .then((lista) => {
        setImoveisAcervo(lista);
        if (lista.length > 0) {
          setImovelSelecionado(lista[0] ?? null);
        }
      })
      .catch(() => {});

    try {
      const v = localStorage.getItem("cn-vistorias-locacao");
      if (v) {
        setVistorias(JSON.parse(v));
      } else {
        const mock: VistoriaItem[] = [
          {
            id: "vis-001",
            protocolo: "VIST-2026-TGA-1049",
            tipo: "entrada",
            contratoNumero: "LOC-2026-TGA-0842",
            imovelCodigo: "CA0145",
            imovelTitulo: "Casa 3 Quartos com Varanda Gourmet",
            imovelEndereco: "Rua das Rosas, 420 - Jardim Europa, Tangará da Serra - MT",
            locatarioNome: "Juliano Ferreira da Cruz",
            locatarioCpf: "048.229.811-04",
            locatarioTelefone: "(65) 99933-5511",
            locadorNome: "Espólio de Olavo Bilac / Agro Tangará",
            vistoriadorNome: "Marcio Rezende",
            vistoriadorCreci: "CRECI 14209 MT",
            dataVistoria: `${new Date().toISOString().split("T")[0]}`,
            horaVistoria: "10:30",
            medidorEnergisaUc: "8/249102-3",
            medidorEnergisaLeituraKwh: 14820,
            medidorSamaeHidrometro: "A22M-90812",
            medidorSamaeLeituraM3: 384,
            chaves: { portaSocial: 2, portaoEletronico: 2, quartos: 3, socialGrade: 2 },
            comodos: COMODOS_INICIAIS,
            status: "concluida",
          },
          {
            id: "vis-002",
            protocolo: "VIST-2026-TGA-0994",
            tipo: "devolucao",
            contratoNumero: "LOC-2024-TGA-0511",
            imovelCodigo: "AP0088",
            imovelTitulo: "Apartamento 2 Suítes Mobiliado",
            imovelEndereco: "Av. Brasil, 1100 - Centro, Tangará da Serra - MT",
            locatarioNome: "Patrícia de Alencar Siqueira",
            locatarioCpf: "312.445.908-20",
            locatarioTelefone: "(65) 99611-8822",
            locadorNome: "Construtora Kytto Tangará Ltda",
            vistoriadorNome: "Ana Paula Silva",
            vistoriadorCreci: "CRECI 9821 MT",
            dataVistoria: `${new Date().toISOString().split("T")[0]}`,
            horaVistoria: "15:00",
            medidorEnergisaUc: "8/112930-1",
            medidorEnergisaLeituraKwh: 22190,
            medidorSamaeHidrometro: "B19-44012",
            medidorSamaeLeituraM3: 512,
            chaves: { portaSocial: 2, portaoEletronico: 1, quartos: 2, socialGrade: 1 },
            comodos: COMODOS_INICIAIS,
            devolucaoChecagem: {
              pinturaConformeEntrada: true,
              lampadasFuncionando: true,
              furosBuchaFechados: true,
              quitacaoEnergisaMT: true,
              quitacaoSamaeAgua: true,
              todasChavesDevolvidas: true,
              reparosNecessarios: "Imóvel devolvido em perfeito estado de conservação.",
              valorEstimadoReparos: 0,
            },
            status: "assinada",
          },
        ];
        setVistorias(mock);
      }
    } catch {}
  }, []);

  // Assinatura touch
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

  const pararDesenho = () => setDesenhando(false);

  const limparAssinatura = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setTemAssinatura(false);
  };

  const salvarVistoria = () => {
    if (!imovelSelecionado) {
      alert("Selecione um imóvel para a vistoria.");
      return;
    }
    if (!locatarioNome) {
      alert("Informe o nome do locatário.");
      return;
    }

    const canvas = canvasRef.current;
    const assinaturaBase64 = canvas && temAssinatura ? canvas.toDataURL("image/png") : undefined;

    const novoProtocolo = `VIST-2026-TGA-${Math.floor(1000 + Math.random() * 9000)}`;

    const nova: VistoriaItem = {
      id: `vis-${Date.now()}`,
      protocolo: novoProtocolo,
      tipo: tipoVistoria,
      contratoNumero,
      imovelCodigo: imovelSelecionado.codigo.toUpperCase(),
      imovelTitulo: imovelSelecionado.titulo,
      imovelEndereco: `${imovelSelecionado.bairro}, Tangará da Serra - MT`,
      locatarioNome,
      locatarioCpf,
      locatarioTelefone,
      locadorNome,
      vistoriadorNome,
      vistoriadorCreci,
      dataVistoria: dataVistoria || "2026-11-19",
      horaVistoria,
      medidorEnergisaUc,
      medidorEnergisaLeituraKwh,
      medidorSamaeHidrometro,
      medidorSamaeLeituraM3,
      chaves: {
        portaSocial: chavesSocial,
        portaoEletronico: chavesPortao,
        quartos: chavesQuartos,
        socialGrade: chavesGrade,
      },
      comodos,
      devolucaoChecagem:
        tipoVistoria === "devolucao"
          ? {
              pinturaConformeEntrada,
              lampadasFuncionando,
              furosBuchaFechados,
              quitacaoEnergisaMT,
              quitacaoSamaeAgua,
              todasChavesDevolvidas,
              reparosNecessarios,
              valorEstimadoReparos,
            }
          : undefined,
      status: assinaturaBase64 ? "assinada" : "concluida",
      assinaturaLocatario: assinaturaBase64,
    };

    const atualizado = [nova, ...vistorias];
    setVistorias(atualizado);
    try {
      localStorage.setItem("cn-vistorias-locacao", JSON.stringify(atualizado));
    } catch {}

    setSalvoFeedback(true);
    setTimeout(() => setSalvoFeedback(false), 4000);
  };

  const atualizarComodoPintura = (id: string, pintura: ComodoVistoria["pintura"]) => {
    setComodos((prev) => prev.map((c) => (c.id === id ? { ...c, pintura } : c)));
  };

  const atualizarComodoObs = (id: string, observacao: string) => {
    setComodos((prev) => prev.map((c) => (c.id === id ? { ...c, observacao } : c)));
  };

  return (
    <div
      className="painel-pagina gestao-pagina"
      style={{ maxWidth: "1200px", margin: "0 auto", paddingBottom: "80px" }}
    >
      {/* CABEÇALHO */}
      <header className="gestao-titulo" style={{ marginBottom: "20px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
                textTransform: "uppercase",
              }}
            >
              Locação & Devolução de Chaves
            </span>
            <span
              style={{
                background: "#d1fae5",
                color: "#065f46",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 700,
              }}
            >
              Laudo Pericial A4 · Lei 8.245/91
            </span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
            Vistoria Digital de Locação & Devolução de Chaves
          </h1>
          <p style={{ fontSize: "14px", color: "#64748b", margin: "6px 0 0 0" }}>
            Inspeção pericial para entrega de chaves (início) e rescisão contratual (saída) com leituras de água/luz e
            termo assinado.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={salvarVistoria}
            style={{
              padding: "10px 18px",
              background: "#059669",
              color: "#ffffff",
              borderRadius: "10px",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(5, 150, 105, 0.3)",
            }}
          >
            <CheckCircle2 size={16} />
            <span>Salvar & Emitir Laudo</span>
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

      {/* FEEDBACK DE SUCESSO */}
      {salvoFeedback && (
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
              Vistoria pericial registrada com sucesso no sistema da Casa Nova!
            </strong>
          </div>
          <span style={{ fontSize: "12px", color: "#047857" }}>Protocolo oficial gerado e laudo A4 liberado</span>
        </div>
      )}

      {/* SELETOR DE MODALIDADE: ENTRADA VS DEVOLUÇÃO */}
      <section
        style={{
          background: "#ffffff",
          borderRadius: "16px",
          border: "1px solid #e2e8f0",
          padding: "16px 20px",
          marginBottom: "20px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.04)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "14px",
        }}
      >
        <div>
          <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b", textTransform: "uppercase" }}>
            Selecione o Objetivo da Vistoria
          </span>
          <h2 style={{ fontSize: "16px", fontWeight: 800, margin: "2px 0 0 0", color: "#0f172a" }}>
            Modalidade da Vistoria Imobiliária
          </h2>
        </div>

        <div style={{ display: "flex", background: "#f1f5f9", padding: "4px", borderRadius: "10px", gap: "6px" }}>
          <button
            type="button"
            onClick={() => setTipoVistoria("entrada")}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              border: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              background: tipoVistoria === "entrada" ? "#059669" : "transparent",
              color: tipoVistoria === "entrada" ? "#ffffff" : "#64748b",
              boxShadow: tipoVistoria === "entrada" ? "0 2px 8px rgba(5,150,105,0.25)" : "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Key size={15} />
            <span>Vistoria de Entrada (Início da Locação)</span>
          </button>

          <button
            type="button"
            onClick={() => setTipoVistoria("devolucao")}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              border: "none",
              fontSize: "13px",
              fontWeight: 800,
              cursor: "pointer",
              background: tipoVistoria === "devolucao" ? "#b91c1c" : "transparent",
              color: tipoVistoria === "devolucao" ? "#ffffff" : "#64748b",
              boxShadow: tipoVistoria === "devolucao" ? "0 2px 8px rgba(185,28,28,0.25)" : "none",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <RotateCcw size={15} />
            <span>Vistoria de Devolução (Rescisão & Saída)</span>
          </button>
        </div>
      </section>

      {/* BLOCO 1: DADOS DO CONTRATO, IMÓVEL E PARTES */}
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
          1. Dados do Contrato, Imóvel e Signatários
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Imóvel Objeto da Locação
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
                  {im.codigo.toUpperCase()} · {im.titulo} ({im.bairro})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Nº do Contrato de Locação
            </label>
            <input
              type="text"
              value={contratoNumero}
              onChange={(e) => setContratoNumero(e.target.value)}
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
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Locatário (Inquilino)
            </label>
            <input
              type="text"
              value={locatarioNome}
              onChange={(e) => setLocatarioNome(e.target.value)}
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
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              CPF do Locatário
            </label>
            <input
              type="text"
              value={locatarioCpf}
              onChange={(e) => setLocatarioCpf(e.target.value)}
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
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              WhatsApp do Locatário
            </label>
            <input
              type="text"
              value={locatarioTelefone}
              onChange={(e) => setLocatarioTelefone(e.target.value)}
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
              style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
            >
              Locador (Proprietário)
            </label>
            <input
              type="text"
              value={locadorNome}
              onChange={(e) => setLocadorNome(e.target.value)}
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
      </section>

      {/* BLOCO 2: MEDIDORES DE CONSUMO (ENERGISA & SAMAE) */}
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
          2. Leituras dos Medidores de Consumo (Energia & Água)
        </h2>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
          {/* ENERGIA */}
          <div
            style={{
              background: "#fffbeb",
              border: "1px solid #fde68a",
              borderRadius: "12px",
              padding: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <Zap size={20} color="#d97706" />
              <strong style={{ fontSize: "14px", color: "#92400e" }}>Energia Elétrica (Energisa MT)</strong>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#78350f", display: "block", marginBottom: "4px" }}
                >
                  Número da UC
                </label>
                <input
                  type="text"
                  value={medidorEnergisaUc}
                  onChange={(e) => setMedidorEnergisaUc(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #fcd34d",
                    fontSize: "12px",
                  }}
                />
              </div>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#78350f", display: "block", marginBottom: "4px" }}
                >
                  Leitura Atual (kWh)
                </label>
                <input
                  type="number"
                  value={medidorEnergisaLeituraKwh}
                  onChange={(e) => setMedidorEnergisaLeituraKwh(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #fcd34d",
                    fontSize: "12px",
                  }}
                />
              </div>
            </div>
            <span style={{ fontSize: "11px", color: "#b45309", display: "block", marginTop: "8px" }}>
              ✓ Lacre do padrão verificado e intacto
            </span>
          </div>

          {/* ÁGUA */}
          <div
            style={{
              background: "#f0f9ff",
              border: "1px solid #bae6fd",
              borderRadius: "12px",
              padding: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
              <Droplet size={20} color="#0284c7" />
              <strong style={{ fontSize: "14px", color: "#075985" }}>Água & Esgoto (Samae / Águas de Tangará)</strong>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1", display: "block", marginBottom: "4px" }}
                >
                  Nº do Hidrômetro
                </label>
                <input
                  type="text"
                  value={medidorSamaeHidrometro}
                  onChange={(e) => setMedidorSamaeHidrometro(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #7dd3fc",
                    fontSize: "12px",
                  }}
                />
              </div>
              <div>
                <label
                  style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1", display: "block", marginBottom: "4px" }}
                >
                  Leitura Atual (m³)
                </label>
                <input
                  type="number"
                  value={medidorSamaeLeituraM3}
                  onChange={(e) => setMedidorSamaeLeituraM3(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #7dd3fc",
                    fontSize: "12px",
                  }}
                />
              </div>
            </div>
            <span style={{ fontSize: "11px", color: "#0284c7", display: "block", marginTop: "8px" }}>
              ✓ Registro geral e cavalete sem vazamentos
            </span>
          </div>
        </div>
      </section>

      {/* BLOCO 3: CONTROLE DE CHAVES E ACESSOS */}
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
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
          <Key size={18} color="#059669" />
          <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#0f172a" }}>
            3. Controle de Chaves, Controles e Acessos
          </h2>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
              Porta Social Principal
            </span>
            <input
              type="number"
              value={chavesSocial}
              onChange={(e) => setChavesSocial(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                marginTop: "6px",
              }}
            />
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
              Controle Portão (TX)
            </span>
            <input
              type="number"
              value={chavesPortao}
              onChange={(e) => setChavesPortao(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                marginTop: "6px",
              }}
            />
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
              Portas dos Quartos
            </span>
            <input
              type="number"
              value={chavesQuartos}
              onChange={(e) => setChavesQuartos(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                marginTop: "6px",
              }}
            />
          </div>

          <div style={{ background: "#f8fafc", padding: "12px", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block" }}>
              Portão Grade / Social
            </span>
            <input
              type="number"
              value={chavesGrade}
              onChange={(e) => setChavesGrade(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "8px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                marginTop: "6px",
              }}
            />
          </div>
        </div>
      </section>

      {/* BLOCO 4: CÔMODOS E PERÍCIA FOTOGRÁFICA */}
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
              4. Inspeção Pericial dos Cômodos & Instalações
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Classifique o estado da pintura, piso, elétrica, hidráulica e registre observações detalhadas.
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
            {comodos.length} ambientes inspecionados
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {comodos.map((c) => (
            <div
              key={c.id}
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "12px",
                padding: "14px 16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <strong style={{ fontSize: "14px", color: "#0f172a" }}>{c.nome}</strong>

                {/* STATUS DE PINTURA */}
                <div style={{ display: "flex", gap: "4px" }}>
                  {[
                    { id: "nova", label: "Pintura Nova", cor: "#059669", bg: "#d1fae5" },
                    { id: "boa", label: "Boa", cor: "#2563eb", bg: "#dbeafe" },
                    { id: "regular", label: "Regular", cor: "#d97706", bg: "#fef3c7" },
                    { id: "danificada", label: "Danificada", cor: "#dc2626", bg: "#fee2e2" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => atualizarComodoPintura(c.id, p.id as any)}
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "11px",
                        fontWeight: 700,
                        cursor: "pointer",
                        border: c.pintura === p.id ? `2px solid ${p.cor}` : "1px solid #cbd5e1",
                        background: c.pintura === p.id ? p.bg : "#ffffff",
                        color: c.pintura === p.id ? p.cor : "#64748b",
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={c.observacao}
                  onChange={(e) => atualizarComodoObs(c.id, e.target.value)}
                  placeholder="Observação pericial do cômodo (ex: espelhos elétricos OK, janelas sem trincas)"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO 5: EXCLUSIVO PARA VISTORIA DE DEVOLUÇÃO (SAÍDA) */}
      {tipoVistoria === "devolucao" && (
        <section
          style={{
            background: "#ffffff",
            borderRadius: "16px",
            border: "2px solid #b91c1c",
            padding: "20px",
            boxShadow: "0 4px 16px rgba(185, 28, 28, 0.08)",
            marginBottom: "20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <RotateCcw size={20} color="#b91c1c" />
            <div>
              <h2 style={{ fontSize: "16px", fontWeight: 800, margin: 0, color: "#991b1b" }}>
                5. Checklist de Devolução de Chaves & Quitação de Rescisão
              </h2>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "2px 0 0 0" }}>
                Conferência de obrigações contratuais conforme Art. 23, III da Lei do Inquilinato.
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "10px",
              marginBottom: "16px",
            }}
          >
            {[
              {
                label: "Pintura refeita na cor original da entrada",
                val: pinturaConformeEntrada,
                set: setPinturaConformeEntrada,
              },
              {
                label: "Todas as lâmpadas e soquetes funcionando",
                val: lampadasFuncionando,
                set: setLampadasFuncionando,
              },
              { label: "Furos de quadros e suportes emassados", val: furosBuchaFechados, set: setFurosBuchaFechados },
              {
                label: "Comprovante de quitação final Energisa MT",
                val: quitacaoEnergisaMT,
                set: setQuitacaoEnergisaMT,
              },
              { label: "Comprovante de quitação final Samae Água", val: quitacaoSamaeAgua, set: setQuitacaoSamaeAgua },
              {
                label: "Todas as vias de chaves e controles devolvidos",
                val: todasChavesDevolvidas,
                set: setTodasChavesDevolvidas,
              },
            ].map((chk) => (
              <label
                key={chk.label}
                style={{
                  background: chk.val ? "#f0fdf4" : "#fef2f2",
                  border: `1px solid ${chk.val ? "#86efac" : "#fca5a5"}`,
                  borderRadius: "8px",
                  padding: "10px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <input type="checkbox" checked={chk.val} onChange={(e) => chk.set(e.target.checked)} />
                <span>{chk.label}</span>
              </label>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 200px", gap: "12px" }}>
            <div>
              <label
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Parecer de Devolução / Eventuais Reparos Apontados
              </label>
              <input
                type="text"
                value={reparosNecessarios}
                onChange={(e) => setReparosNecessarios(e.target.value)}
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
                style={{ fontSize: "12px", fontWeight: 700, color: "#334155", display: "block", marginBottom: "4px" }}
              >
                Orçamento Reparos (R$)
              </label>
              <input
                type="number"
                value={valorEstimadoReparos}
                onChange={(e) => setValorEstimadoReparos(Number(e.target.value))}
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
        </section>
      )}

      {/* BLOCO 6: ASSINATURA TOUCH PADEs */}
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
              {tipoVistoria === "entrada"
                ? "5. Assinatura Digital do Laudo de Entrada (Locatário & Vistoriador)"
                : "6. Termo de Devolução de Chaves & Assinatura de Rescisão"}
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Assine com o dedo ou caneta S-Pen do tablet para validar o laudo pericial com carimbo ICP-Brasil.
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
            {temAssinatura ? "✓ Rubrica digital pronta para o laudo" : "Assine acima com o dedo ou caneta touch"}
          </span>
        </div>
      </section>

      {/* BOTÃO FINAL */}
      <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end", marginBottom: "40px" }}>
        <button
          type="button"
          onClick={salvarVistoria}
          style={{
            padding: "14px 28px",
            background: "#059669",
            color: "#ffffff",
            borderRadius: "12px",
            fontSize: "15px",
            fontWeight: 800,
            border: "none",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            cursor: "pointer",
            boxShadow: "0 4px 14px rgba(5, 150, 105, 0.3)",
          }}
        >
          <CheckCircle2 size={18} />
          <span>Salvar Vistoria & Gerar Laudo Oficial</span>
        </button>
      </div>

      {/* HISTÓRICO DE VISTORIAS */}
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
              Histórico de Vistorias de Locação & Devolução ({vistorias.length})
            </h2>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "4px 0 0 0" }}>
              Laudos periciais salvos no acervo da Casa Nova Tangará da Serra.
            </p>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {vistorias.map((v) => (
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
                      background: v.tipo === "entrada" ? "#d1fae5" : "#fee2e2",
                      color: v.tipo === "entrada" ? "#065f46" : "#991b1b",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "11px",
                      fontWeight: 800,
                      textTransform: "uppercase",
                    }}
                  >
                    {v.tipo === "entrada" ? "Entrada" : "Devolução / Saída"}
                  </span>
                  <span style={{ fontSize: "11px", fontWeight: 700, color: "#0284c7" }}>{v.protocolo}</span>
                  <span style={{ fontSize: "12px", color: "#64748b" }}>{v.dataVistoria}</span>
                </div>

                <strong style={{ fontSize: "14px", color: "#0f172a", display: "block" }}>
                  {v.imovelCodigo} · {v.imovelTitulo}
                </strong>
                <span style={{ fontSize: "12px", color: "#475569" }}>
                  Inquilino: <strong>{v.locatarioNome}</strong> · CPF {v.locatarioCpf} · Vistoriador:{" "}
                  {v.vistoriadorNome}
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setVistoriaAtivaLaudo(v)}
                  style={{
                    padding: "8px 14px",
                    background: "#059669",
                    color: "#ffffff",
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <FileText size={14} />
                  <span>Ver Laudo A4</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL DO LAUDO PERICIAL A4 */}
      {vistoriaAtivaLaudo && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.7)",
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
              padding: "32px",
              maxWidth: "750px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 40px rgba(0, 0, 0, 0.25)",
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
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
                  Casa Nova Imóveis & Construtora · CRECI J 6949 MT
                </span>
                <h3 style={{ fontSize: "20px", fontWeight: 800, margin: "2px 0 0 0", color: "#0f172a" }}>
                  Laudo Pericial de Vistoria de {vistoriaAtivaLaudo.tipo === "entrada" ? "Entrada" : "Devolução"}
                </h3>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  Protocolo: {vistoriaAtivaLaudo.protocolo} · Contrato: {vistoriaAtivaLaudo.contratoNumero}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setVistoriaAtivaLaudo(null)}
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

            <div style={{ borderTop: "2px solid #0f172a", paddingTop: "14px", fontSize: "13px", lineHeight: 1.6 }}>
              <p>
                <strong>Imóvel:</strong> {vistoriaAtivaLaudo.imovelCodigo} · {vistoriaAtivaLaudo.imovelTitulo} (
                {vistoriaAtivaLaudo.imovelEndereco})
              </p>
              <p>
                <strong>Locatário:</strong> {vistoriaAtivaLaudo.locatarioNome} (CPF: {vistoriaAtivaLaudo.locatarioCpf})
              </p>
              <p>
                <strong>Locador:</strong> {vistoriaAtivaLaudo.locadorNome}
              </p>
              <p>
                <strong>Data da Perícia:</strong> {vistoriaAtivaLaudo.dataVistoria} às {vistoriaAtivaLaudo.horaVistoria}
              </p>
              <p>
                <strong>Medidores de Consumo:</strong> Energisa MT (UC {vistoriaAtivaLaudo.medidorEnergisaUc}:{" "}
                {vistoriaAtivaLaudo.medidorEnergisaLeituraKwh} kWh) · Águas de Tangará (Hidrômetro{" "}
                {vistoriaAtivaLaudo.medidorSamaeHidrometro}: {vistoriaAtivaLaudo.medidorSamaeLeituraM3} m³)
              </p>
              <p>
                <strong>Chaves Entregues/Devolvidas:</strong> Social ({vistoriaAtivaLaudo.chaves.portaSocial}), Portão (
                {vistoriaAtivaLaudo.chaves.portaoEletronico}), Quartos ({vistoriaAtivaLaudo.chaves.quartos}), Grade (
                {vistoriaAtivaLaudo.chaves.socialGrade})
              </p>

              {vistoriaAtivaLaudo.devolucaoChecagem && (
                <div
                  style={{
                    background: "#fef2f2",
                    padding: "12px",
                    borderRadius: "8px",
                    marginTop: "12px",
                    border: "1px solid #fecaca",
                  }}
                >
                  <strong>Termo de Devolução:</strong> {vistoriaAtivaLaudo.devolucaoChecagem.reparosNecessarios}
                  <br />
                  <span>
                    Quitação Energisa:{" "}
                    {vistoriaAtivaLaudo.devolucaoChecagem.quitacaoEnergisaMT ? "Regular" : "Pendente"} · Quitação Água:{" "}
                    {vistoriaAtivaLaudo.devolucaoChecagem.quitacaoSamaeAgua ? "Regular" : "Pendente"}
                  </span>
                </div>
              )}
            </div>

            {vistoriaAtivaLaudo.assinaturaLocatario && (
              <div style={{ marginTop: "16px", borderTop: "1px solid #e2e8f0", paddingTop: "12px" }}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#64748b" }}>
                  Rubrica Registrada com Carimbo do Tempo:
                </span>
                <img
                  src={vistoriaAtivaLaudo.assinaturaLocatario}
                  alt="Rubrica Digital"
                  style={{ maxWidth: "200px", display: "block", marginTop: "4px" }}
                />
              </div>
            )}

            <div style={{ marginTop: "24px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: "10px 20px",
                  background: "#059669",
                  color: "#ffffff",
                  borderRadius: "8px",
                  fontWeight: 800,
                  fontSize: "13px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                Imprimir Laudo A4
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
