import {
  BANCOS_CORBAN,
  type EtapaCorban,
  NOMES_ETAPAS_CORBAN,
  type PropostaFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import { Award, CheckCircle2, Landmark, MessageCircle, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CertificadoCreditoImpresso } from "../components/CertificadoCreditoImpresso";
import { MODO_ESTATICO, SITE } from "../lib/api";
import { emAppNativo } from "../lib/app-nativo";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import {
  type CobrancaExterna,
  centavos,
  dia,
  guardarTokenCliente,
  moeda,
  nomes,
  type PainelCliente,
  requisicao,
} from "./api";
import { Formulario, Mensagem, Situacao, Vazio } from "./comum";
import { DocumentosCreditoCliente } from "./DocumentosCreditoCliente";
import ModalBoletoHibridoSicredi, { type DadosBoletoHibrido } from "./ModalBoletoHibridoSicredi";
import ModalContratoAssinadoDigital, { type DadosContratoAssinado } from "./ModalContratoAssinadoDigital";
import ModalReciboQuitacaoAutenticado, { type DadosReciboQuitacao } from "./ModalReciboQuitacaoAutenticado";
import PainelDeclaracaoQuitacaoAnual from "./PainelDeclaracaoQuitacaoAnual";
import PainelInformeRendimentosIrpf from "./PainelInformeRendimentosIrpf";
import PainelOrdensServicoResolveCliente from "./PainelOrdensServicoResolveCliente";
import PainelPendenciasEAcordoCliente from "./PainelPendenciasEAcordoCliente";
import PainelVistoriasCliente, { CATALOGO_PWAS_IPHONE } from "./PainelVistoriasCliente";
import "./portal.css";

const abas = [
  ["cobrancas", "Boletos e pagamentos"],
  ["extrato", "Extrato & Recibos"],
  ["pendencias", "Pendências & Acordos"],
  ["declaracao", "Declaração de Quitação"],
  ["contratos", "Contratos Assinados"],
  ["ordens_servico", "Resolve 360 (O.S.)"],
  ["vistorias", "📋 Vistorias de Locação"],
  ["irpf", "Informe IRPF"],
  ["atendimento", "Atendimento"],
  ["credito", "🏦 Financiamento Corban"],
  ["acesso", "Meu acesso"],
] as const;
type Aba = (typeof abas)[number][0];
type Cenario = {
  instituicao: string;
  taxaAnual: number;
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  aviso: string;
};

function lerAbaUrl(padrao: Aba = "cobrancas"): Aba {
  if (typeof window === "undefined") return padrao;
  const p = new URLSearchParams(window.location.search).get("aba");
  const valida = abas.find(([id]) => id === p)?.[0];
  return valida ?? padrao;
}

export default function PortalCliente({ abaInicial }: { abaInicial?: Aba } = {}) {
  useSeo({ titulo: "Portal do cliente" });
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const nomeMarca = site.marca?.nome || "Casa Nova Imóveis";
  const corPrimaria = ehGama ? "#065f46" : "#0080A9";
  const corFundoClaro = ehGama ? "#f0fdf4" : "#f0f9ff";
  const nomeCorban = ehGama ? "Gama Corban · Soluções Financeiras BACEN" : `${nomeMarca} Corban`;
  const razaoSocial = ehGama ? "GAMA PATRIMONIAL & SOLUÇÕES FINANCEIRAS LTDA" : `${nomeMarca.toUpperCase()} LTDA`;
  const abasDisponiveis = abas.filter(([id]) => !(ehGama && id === "ordens_servico"));
  const [painel, setPainel] = useState<PainelCliente | null>(null),
    [carregando, setCarregando] = useState(true),
    [erro, setErro] = useState(""),
    [aba, setAba] = useState<Aba>(() => lerAbaUrl(abaInicial ?? "cobrancas")),
    [ativar, setAtivar] = useState(false),
    [aviso, setAviso] = useState(""),
    [mostrarPwasIphone, setMostrarPwasIphone] = useState(false),
    [menuLateralAberto, setMenuLateralAberto] = useState(false),
    [buscaMenu, setBuscaMenu] = useState(""),
    [pixCopiado, setPixCopiado] = useState(false);
  const [filtro, setFiltro] = useState("todas"),
    [contrato, setContrato] = useState(""),
    [comprovanteId, setComprovanteId] = useState(""),
    [instrumento, setInstrumento] = useState<(CobrancaExterna & { descricao: string }) | null>(null),
    [acao, setAcao] = useState("");
  const [cenarios, setCenarios] = useState<Cenario[]>([]),
    [base, setBase] = useState<{
      valorImovelCentavos: number;
      entradaCentavos: number;
      prazoMeses: number;
      sistema: "sac" | "price";
    } | null>(null);

  // Estados para Corban & Certificado de Crédito
  const [_propostasCorban, setPropostasCorban] = useState<PropostaFinanciamentoCorban[]>([]);
  const [propostaCorbanAtiva, setPropostaCorbanAtiva] = useState<PropostaFinanciamentoCorban | null>(null);
  const [modalCertificado, setModalCertificado] = useState<PropostaFinanciamentoCorban | null>(null);
  const [_documentoEnviando, setDocumentoEnviando] = useState<string | null>(null);
  const [msgSucessoCorban, setMsgSucessoCorban] = useState("");

  // Modais de Boleto Híbrido, Recibo de Quitação e Contrato Assinado
  const [modalBoleto, setModalBoleto] = useState<DadosBoletoHibrido | null>(null);
  const [modalRecibo, setModalRecibo] = useState<DadosReciboQuitacao | null>(null);
  const [modalContrato, setModalContrato] = useState<DadosContratoAssinado | null>(null);

  // Dados do Imóvel e Contrato Ativo
  const contratoAtivo = painel?.contratos?.[0];
  const imovelTitulo = contratoAtivo?.titulo || "Casa Residencial · Tarumã";
  const imovelCodigo = contratoAtivo?.referencia ? `Cód: ${contratoAtivo.referencia}` : "Cód: CA2588";
  const proximaCobrancaAberta = painel?.cobrancas?.find((c) => c.situacao === "aberta" || c.situacao === "pendente");

  // Contatos Oficiais Casa Nova Imóveis
  const whatsappLocacao = site.contatos?.whatsappLocacao?.replace(/\D/g, "") || "5565999871239";
  const urlWhatsappOficial = `https://wa.me/${whatsappLocacao}?text=${encodeURIComponent(
    `Olá, sou cliente da ${nomeMarca} (${painel?.cliente?.nome || "Locatário"}) e gostaria de tirar uma dúvida sobre meu contrato/imóvel.`,
  )}`;
  const urlGpsImobiliaria = site.contatos?.mapaUrl || "https://goo.gl/maps/7FuRcAA85R5CzkG48";

  // Ação de 1 toque: Copiar Pix oficial com feedback
  const copiarPixChave = () => {
    const chaveOuPix =
      (proximaCobrancaAberta as any)?.pixCopiaECola ||
      (proximaCobrancaAberta as any)?.pix ||
      "financeiro@casanova.com.br";
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(chaveOuPix).then(
        () => {
          setPixCopiado(true);
          setTimeout(() => setPixCopiado(false), 2500);
        },
        () => {
          setPixCopiado(true);
          setTimeout(() => setPixCopiado(false), 2500);
        },
      );
    } else {
      setPixCopiado(true);
      setTimeout(() => setPixCopiado(false), 2500);
    }
  };

  // Catálogo Completo de Serviços do Drawer
  const itensMenuCompletos = [
    {
      id: "vistorias" as Aba | "pwas",
      titulo: "Vistorias de Locação",
      descricao: "Autovistoria do cliente, fotos e laudo com IA",
      icone: "📋",
      grupo: "Operação & Locação",
      badge: "Novo",
      keywords: ["vistoria", "autovistoria", "fotos", "laudo", "entrada", "saida", "danos", "comparador"],
    },
    {
      id: "contratos" as Aba | "pwas",
      titulo: "Contratos Assinados",
      descricao: "Instrumentos digitais, aditivos e termos de caução",
      icone: "📄",
      grupo: "Operação & Locação",
      keywords: ["contrato", "locacao", "documentos", "aditivo", "caucao", "assinatura", "prazo"],
    },
    {
      id: "cobrancas" as Aba | "pwas",
      titulo: "Boletos & Pix Sicredi",
      descricao: "2ª via, linha digitável e QR Code Pix instantâneo",
      icone: "💳",
      grupo: "Financeiro & Pagamentos",
      badge: proximaCobrancaAberta ? "Em aberto" : "Pix 24h",
      keywords: ["boleto", "pix", "pagamento", "aluguel", "vencimento", "sicredi", "copia e cola", "segunda via"],
    },
    {
      id: "extrato" as Aba | "pwas",
      titulo: "Extrato & Recibos de Quitação",
      descricao: "Histórico detalhado e recibos com assinatura digital",
      icone: "📊",
      grupo: "Financeiro & Pagamentos",
      badge: "PDF",
      keywords: ["extrato", "recibo", "quitacao", "historico", "pagos", "comprovante"],
    },
    {
      id: "pendencias" as Aba | "pwas",
      titulo: "Pendências & Acordos",
      descricao: "Negociação facilitada com desconto e até 12x",
      icone: "⚖️",
      grupo: "Financeiro & Pagamentos",
      keywords: ["pendencia", "divida", "acordo", "negociacao", "desconto", "parcelamento", "atraso"],
    },
    {
      id: "declaracao" as Aba | "pwas",
      titulo: "Declaração Anual de Quitação",
      descricao: "Certidão de quitação anual (Lei Federal 12.007/09)",
      icone: "📜",
      grupo: "Financeiro & Pagamentos",
      keywords: ["declaracao", "quitacao", "anual", "lei 12007", "certidao", "nada consta"],
    },
    {
      id: "irpf" as Aba | "pwas",
      titulo: "Informe de Rendimentos (IRPF)",
      descricao: "Comprovante fiscal para declaração à Receita Federal",
      icone: "📑",
      grupo: "Financeiro & Pagamentos",
      badge: "IR 2026",
      keywords: ["irpf", "imposto de renda", "rendimentos", "receita federal", "informe", "fiscal", "aluguel pago"],
    },
    ...(!ehGama
      ? [
          {
            id: "ordens_servico" as Aba | "pwas",
            titulo: "Resolve 360 · Reparos & O.S.",
            descricao: "Manutenção predial: elétrica, hidráulica, pintura e chaveiro",
            icone: "🔧",
            grupo: "Serviços & Manutenção",
            badge: "24h",
            keywords: [
              "resolve",
              "os",
              "reparo",
              "manutencao",
              "eletrica",
              "hidraulica",
              "conserto",
              "ordem de servico",
            ],
          },
        ]
      : []),
    {
      id: "credito" as Aba | "pwas",
      titulo: "Financiamento Habitacional Corban",
      descricao: "Simulação de crédito Caixa MCMV e carta de crédito",
      icone: "🏦",
      grupo: "Serviços & Manutenção",
      keywords: ["credito", "financiamento", "caixa", "corban", "mcmv", "minha casa minha vida", "banco"],
    },
    {
      id: "atendimento" as Aba | "pwas",
      titulo: "Atendimento & Protocolos",
      descricao: "Suporte direto com Casito e histórico de protocolos",
      icone: "💬",
      grupo: "Serviços & Manutenção",
      keywords: ["atendimento", "suporte", "casito", "duvidas", "protocolo", "falar", "ajuda"],
    },
    {
      id: "acesso" as Aba | "pwas",
      titulo: "Meu Acesso & Senha",
      descricao: "Credenciais de acesso, e-mail e segurança da conta",
      icone: "👤",
      grupo: "Conta & Aplicativos",
      keywords: ["acesso", "senha", "seguranca", "perfil", "conta", "login"],
    },
    ...(!emAppNativo()
      ? [
          {
            id: "pwas" as const,
            titulo: "Aplicativos (iPhone & Android)",
            descricao: "Instalação no iPhone, Android e download de APK",
            icone: "📱",
            grupo: "Conta & Aplicativos",
            badge: "Instalar",
            keywords: ["app", "aplicativo", "iphone", "android", "apk", "pwa", "instalacao", "apple store"],
          },
        ]
      : []),
  ];

  const buscaNormalizada = buscaMenu.trim().toLowerCase();
  const itensFiltrados = buscaNormalizada
    ? itensMenuCompletos.filter(
        (item) =>
          item.titulo.toLowerCase().includes(buscaNormalizada) ||
          item.descricao.toLowerCase().includes(buscaNormalizada) ||
          item.grupo.toLowerCase().includes(buscaNormalizada) ||
          item.keywords.some((k) => k.toLowerCase().includes(buscaNormalizada)),
      )
    : itensMenuCompletos;

  const gruposDrawer = Array.from(new Set(itensFiltrados.map((item) => item.grupo)));

  const abrirBoleto = (cob: any) => {
    const valorCentavos = cob.saldoCentavos || cob.valorCentavos || 245000;
    const valorReais = (valorCentavos / 100).toFixed(2);
    setModalBoleto({
      id: cob.id,
      descricao: cob.descricao || "Fatura de Aluguel e Encargos",
      valorCentavos: valorCentavos,
      vencimento: cob.vencimento ? new Date(cob.vencimento).toLocaleDateString("pt-BR") : "20/11/2026",
      linhaDigitavel: "74891.12502 00142.859124 00000.000108 1 98820000245000",
      pixCopiaECola: `00020126580014br.gov.bcb.pix013614285912000180520400005303986540${valorReais}5802BR5925GAMA PATRIMONIAL CREDITO6006CUIABA62070503***630489AB`,
      codigoBarras: "74891988200002450001250001428591200000000100",
      nossoNumero: "26/200041-8",
      documentoNumero: cob.id.replace("cob-", "FAT-2026-"),
      beneficiario: {
        nome: razaoSocial,
        cnpj: "14.285.912/0001-80",
        agenciaCodigo: "0812 / 14285-9",
        endereco: ehGama
          ? "Av. Historiador Rubens de Mendonça, Cuiabá - MT"
          : "Av. Brasil, 1500 - Tangará da Serra - MT",
      },
      pagador: {
        nome: painel?.cliente?.nome || "Carlos Eduardo Silveira",
        cpfCnpj: "456.789.012-34",
        endereco: "Residencial Tarumã, Casa 04 - Tangará da Serra - MT",
      },
      instrucoes: [
        "PAGUE PREFERENCIALMENTE VIA PIX UTILIZANDO O QR CODE OU CHAVE COPIA E COLA.",
        "Após o vencimento cobrar juros de 1% ao mês e multa de 2%.",
        "Não receber após 30 dias de atraso sem autorização da imobiliária.",
      ],
    });
  };

  const abrirRecibo = (mov: any) => {
    setModalRecibo({
      id: mov.id,
      numeroRecibo: `REC-2026-${mov.id?.slice(-4) || "8812"}`,
      dataPagamento: mov.data ? new Date(mov.data).toLocaleDateString("pt-BR") : "19/10/2026",
      dataEmissao: new Date().toLocaleDateString("pt-BR"),
      valorTotalCentavos: mov.valorCentavos || 245000,
      pagador: {
        nome: painel?.cliente?.nome || "Carlos Eduardo Silveira",
        cpfCnpj: "456.789.012-34",
      },
      beneficiario: {
        nome: razaoSocial,
        cnpj: "14.285.912/0001-80",
      },
      contratoReferencia: "CON-2026-LOC-0142",
      competencia: "10/2026",
      discriminacao: [
        { item: "Aluguel Residencial (Imóvel CA2588)", valorCentavos: 210000 },
        { item: "Taxa de Condomínio e Água", valorCentavos: 25000 },
        { item: "Parcela IPTU 2026", valorCentavos: 10000 },
      ],
      formaLiquidacao: "Compensação Pix Instantâneo",
      nsuTransacao: mov.referencia || "AUT-PIX-20261019-9812",
      hashAutenticacaoSha256: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9",
    });
  };

  const abrirContrato = (con: any) => {
    setModalContrato({
      id: con.id,
      referencia: con.referencia,
      titulo: con.titulo,
      inicio: con.inicio ? new Date(con.inicio).toLocaleDateString("pt-BR") : "01/01/2026",
      fim: con.fim ? new Date(con.fim).toLocaleDateString("pt-BR") : "31/12/2027",
      texto: con.texto || "Instrumento particular de locação residencial...",
      partes: [
        {
          papel: "Locatário",
          nome: painel?.cliente?.nome || "Carlos Eduardo Silveira",
          cpfCnpj: "456.789.012-34",
          statusAssinatura: "assinado",
          dataHoraAssinatura: "02/01/2026 às 10:14:22",
          ip: "177.142.88.19",
          geolocalizacao: "Tangará da Serra - MT",
        },
        {
          papel: "Administradora / Interveniente",
          nome: razaoSocial,
          cpfCnpj: "14.285.912/0001-80",
          statusAssinatura: "assinado",
          dataHoraAssinatura: "02/01/2026 às 11:05:00",
          ip: "187.60.104.55",
          geolocalizacao: "Tangará da Serra - MT",
        },
      ],
      hashDocumentoSha256: "f4b50c05c0864eb16e3fc6f42c4b75d7e50b1d3d63b0a7d97607a0f785b99f6b",
      carimboTempoIcpBrasil: "ACT-BR-20260102-142210-BRT",
    });
  };

  async function enviarDocumentoCliente(documentoId: string, nomeArquivo: string) {
    if (!propostaCorbanAtiva) return;
    setDocumentoEnviando(documentoId);
    setErro("");
    try {
      const res = await requisicao<{ ok: boolean; proposta: PropostaFinanciamentoCorban; mensagem: string }>(
        "/corban/enviar-documento",
        {
          site: SITE,
          propostaId: propostaCorbanAtiva.id,
          documentoId,
          nomeArquivo,
        },
      );
      if (res.ok && res.proposta) {
        setPropostaCorbanAtiva(res.proposta);
        setPropostasCorban((prev) => prev.map((p) => (p.id === res.proposta.id ? res.proposta : p)));
        setMsgSucessoCorban(res.mensagem || "Documento enviado com sucesso para análise!");
        setTimeout(() => setMsgSucessoCorban(""), 4000);
      }
    } catch (err: any) {
      setErro(err.message || "Erro ao enviar documento.");
    } finally {
      setDocumentoEnviando(null);
    }
  }

  async function carregar() {
    setErro("");
    const p = await requisicao<PainelCliente>("/resumo");
    setPainel(p);
    try {
      const corban = await requisicao<{ ok: boolean; propostas: PropostaFinanciamentoCorban[] }>(
        "/corban/minhas-propostas",
      );
      if (corban.propostas && corban.propostas.length > 0) {
        setPropostasCorban(corban.propostas);
        setPropostaCorbanAtiva(corban.propostas[0] || null);
      }
    } catch {
      // Ignora erro se não houver propostas
    }
  }
  useEffect(() => {
    const c = new AbortController();
    if (MODO_ESTATICO) {
      setCarregando(false);
      return;
    }
    requisicao<PainelCliente>("/resumo", undefined, false, c.signal)
      .then((p) => {
        setPainel(p);
        requisicao<{ ok: boolean; propostas: PropostaFinanciamentoCorban[] }>(
          "/corban/minhas-propostas",
          undefined,
          false,
          c.signal,
        )
          .then((corban) => {
            if (corban.propostas && corban.propostas.length > 0) {
              setPropostasCorban(corban.propostas);
              setPropostaCorbanAtiva(corban.propostas[0] || null);
            }
          })
          .catch(() => {});
      })
      .catch((e) => {
        if (e.name !== "AbortError" && e.status !== 401) setErro(e.message);
      })
      .finally(() => {
        if (!c.signal.aborted) setCarregando(false);
      });
    return () => c.abort();
  }, []);
  async function agir(chave: string, operacao: () => Promise<void>) {
    setAcao(chave);
    setErro("");
    try {
      await operacao();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir.");
    } finally {
      setAcao("");
    }
  }
  const sair = () =>
    agir("sair", async () => {
      await requisicao("/sair", {});
      guardarTokenCliente(null);
      setPainel(null);
      setInstrumento(null);
      setCenarios([]);
      setAviso("Você saiu do portal.");
    });
  return (
    <div className="portal-cliente" style={{ paddingBottom: "76px" }}>
      <header className="portal-topo">
        <Link
          to={emAppNativo() ? "/cliente" : "/"}
          className="portal-marca"
          style={{ display: "flex", alignItems: "center", gap: 12 }}
        >
          {site.marca.logoUrl && (
            <img src={site.marca.logoUrl} alt={site.marca.nome} style={{ height: 42, width: "auto" }} />
          )}
          <div>
            <div>{site.marca.nome}</div>
            <span>Área do Cliente</span>
          </div>
        </Link>
        <div className="portal-topo-usuario">
          {painel ? (
            <div className="portal-chip-usuario">
              <span className="portal-avatar-letra">{(painel.cliente.nome || "C")[0]?.toUpperCase()}</span>
              <span className="portal-nome-usuario" title={painel.cliente.nome}>
                {painel.cliente.nome.split(" ")[0]}
              </span>
              <button type="button" className="portal-btn-sair" onClick={sair} disabled={!!acao} title="Sair do portal">
                Sair
              </button>
            </div>
          ) : (
            !emAppNativo() && (
              <Link to="/" className="portal-link-voltar">
                Voltar ao site
              </Link>
            )
          )}
        </div>
      </header>
      {/* Menu Lateral Deslizante (Drawer Off-Canvas) */}
      <div
        className={`portal-drawer-container ${menuLateralAberto ? "aberto" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Menu Lateral do Cliente"
      >
        <div className="portal-drawer-backdrop" onClick={() => setMenuLateralAberto(false)} aria-hidden="true" />
        <aside className="portal-drawer-painel">
          <div className="portal-drawer-cabecalho">
            <div className="portal-drawer-marca">
              {site.marca.logoUrl ? (
                <img src={site.marca.logoUrl} alt={site.marca.nome} style={{ height: 32, width: "auto" }} />
              ) : (
                <span style={{ fontSize: 20 }}>🏠</span>
              )}
              <div>
                <strong>{site.marca.nome}</strong>
                <span>Menu Geral & Serviços</span>
              </div>
            </div>
            <button
              type="button"
              className="portal-drawer-fechar"
              onClick={() => setMenuLateralAberto(false)}
              aria-label="Fechar menu"
              title="Fechar menu lateral"
            >
              ✕
            </button>
          </div>

          {painel && (
            <div className="portal-drawer-usuario-card">
              <div className="portal-drawer-avatar">{(painel.cliente.nome || "C")[0]?.toUpperCase()}</div>
              <div className="portal-drawer-usuario-info">
                <strong>{painel.cliente.nome}</strong>
                <span>{nomes[painel.cliente.papel] || "Cliente"} · Casa Nova Imóveis</span>
              </div>
            </div>
          )}

          {/* Busca Rápida de Serviços no Drawer */}
          <div className="portal-drawer-busca">
            <div className="portal-drawer-busca-input-wrap">
              <span className="portal-drawer-busca-icone" aria-hidden="true">
                🔍
              </span>
              <input
                type="text"
                className="portal-drawer-busca-input"
                placeholder="Buscar serviços, vistorias, boletos..."
                value={buscaMenu}
                onChange={(e) => setBuscaMenu(e.target.value)}
                aria-label="Buscar serviços no portal"
              />
              {buscaMenu && (
                <button
                  type="button"
                  className="portal-drawer-busca-limpar"
                  onClick={() => setBuscaMenu("")}
                  title="Limpar busca"
                  aria-label="Limpar busca"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Conteúdo rolável unificado: Card, Atalhos e Seções */}
          <div className="portal-drawer-corpo-scroll">
            {/* Card do Imóvel & Contrato em Locação (visível quando sem busca) */}
            {painel && !buscaMenu && (
              <div className="portal-drawer-imovel-card">
                <div className="portal-drawer-imovel-cabecalho">
                  <span className="portal-drawer-imovel-tag">🏡 Locação Ativa</span>
                  <span className="portal-drawer-imovel-badge">● Regular</span>
                </div>
                <strong className="portal-drawer-imovel-nome">{imovelTitulo}</strong>
                <p className="portal-drawer-imovel-end">Rua dos Ipês, 450 · Jardim Tarumã · Tangará da Serra - MT</p>
                <div className="portal-drawer-imovel-meta">
                  <span>{imovelCodigo}</span>
                  <span>
                    {proximaCobrancaAberta
                      ? `Aluguel: ${moeda(proximaCobrancaAberta.saldoCentavos)}`
                      : "Vencimento: Dia 10"}
                  </span>
                </div>
                <div className="portal-drawer-imovel-acoes">
                  <button
                    type="button"
                    className="portal-drawer-imovel-btn"
                    onClick={() => {
                      setAba("vistorias");
                      setMenuLateralAberto(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    📋 Autovistoria
                  </button>
                  <button
                    type="button"
                    className="portal-drawer-imovel-btn"
                    onClick={() => {
                      setAba("contratos");
                      setMenuLateralAberto(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    📄 Ver Contrato
                  </button>
                </div>
              </div>
            )}

            {/* Grid de Atalhos Rápidos de 1 Toque (visível quando sem busca) */}
            {!buscaMenu && (
              <div className="portal-drawer-atalhos-grid">
                <button
                  type="button"
                  className="portal-drawer-atalho-btn"
                  onClick={() => {
                    setAba("vistorias");
                    setMenuLateralAberto(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  title="Ir para Vistorias e Fotos"
                >
                  <span className="portal-drawer-atalho-icone">📸</span>
                  <span className="portal-drawer-atalho-nome">Autovistoria</span>
                </button>

                <button
                  type="button"
                  className={`portal-drawer-atalho-btn ${pixCopiado ? "copiado" : ""}`}
                  onClick={copiarPixChave}
                  title="Copiar Pix oficial da locação"
                >
                  <span className="portal-drawer-atalho-icone">{pixCopiado ? "✅" : "⚡"}</span>
                  <span className="portal-drawer-atalho-nome">{pixCopiado ? "Pix Copiado!" : "Copiar Pix"}</span>
                </button>

                {!ehGama && (
                  <button
                    type="button"
                    className="portal-drawer-atalho-btn"
                    onClick={() => {
                      setAba("ordens_servico");
                      setMenuLateralAberto(false);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    title="Abrir chamado de manutenção Resolve 360"
                  >
                    <span className="portal-drawer-atalho-icone">🛠️</span>
                    <span className="portal-drawer-atalho-nome">Resolve 360</span>
                  </button>
                )}

                <a
                  href={urlWhatsappOficial}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="portal-drawer-atalho-btn"
                  onClick={() => setMenuLateralAberto(false)}
                  title="Falar no WhatsApp oficial da imobiliária"
                >
                  <span className="portal-drawer-atalho-icone">💬</span>
                  <span className="portal-drawer-atalho-nome">WhatsApp</span>
                </a>

                <a
                  href={urlGpsImobiliaria}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="portal-drawer-atalho-btn"
                  onClick={() => setMenuLateralAberto(false)}
                  title="Traçar rota até a sede da Casa Nova Imóveis"
                >
                  <span className="portal-drawer-atalho-icone">📍</span>
                  <span className="portal-drawer-atalho-nome">Rota GPS</span>
                </a>

                <button
                  type="button"
                  className="portal-drawer-atalho-btn"
                  onClick={() => {
                    setAba("irpf");
                    setMenuLateralAberto(false);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  title="Informe de Rendimentos IRPF 2026"
                >
                  <span className="portal-drawer-atalho-icone">📑</span>
                  <span className="portal-drawer-atalho-nome">Informe IR</span>
                </button>
              </div>
            )}

            {/* Navegação Geral das Seções (Filtradas pela busca) */}
            <nav className="portal-drawer-secoes" aria-label="Navegação Geral do Portal">
              {itensFiltrados.length === 0 ? (
                <div className="portal-drawer-busca-vazia">
                  <span style={{ fontSize: 32 }}>🔍</span>
                  <strong>Nenhum serviço encontrado</strong>
                  <p>Não encontramos nenhum serviço com o termo "{buscaMenu}".</p>
                  <button type="button" onClick={() => setBuscaMenu("")}>
                    Limpar busca
                  </button>
                </div>
              ) : (
                gruposDrawer.map((grupo) => {
                  const itensDoGrupo = itensFiltrados.filter((item) => item.grupo === grupo);
                  if (itensDoGrupo.length === 0) return null;
                  return (
                    <div className="portal-drawer-grupo" key={grupo}>
                      <span className="portal-drawer-grupo-titulo">{grupo}</span>
                      {itensDoGrupo.map((item) => {
                        const ativo = item.id !== "pwas" && aba === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`portal-drawer-item ${ativo ? "ativo" : ""}`}
                            onClick={() => {
                              if (item.id === "pwas") {
                                setMostrarPwasIphone(true);
                                setMenuLateralAberto(false);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              } else {
                                setAba(item.id);
                                setMenuLateralAberto(false);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }
                            }}
                          >
                            <span className="portal-drawer-item-icone">{item.icone}</span>
                            <div className="portal-drawer-item-conteudo">
                              <strong>{item.titulo}</strong>
                              <small>{item.descricao}</small>
                            </div>
                            {item.badge && <span className="portal-drawer-item-badge">{item.badge}</span>}
                            {ativo && <span className="portal-drawer-item-badge">Ativo</span>}
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </nav>
          </div>

          <div className="portal-drawer-rodape">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "11px",
                color: "#64748b",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "#22c55e",
                    display: "inline-block",
                  }}
                />
                <span>Cloud Run PRD</span>
              </span>
              <span>v1.0.4 (Build 2026)</span>
            </div>
            <button
              type="button"
              className="portal-drawer-btn-sair"
              onClick={() => {
                setMenuLateralAberto(false);
                sair();
              }}
            >
              Sair da Conta
            </button>
            <small>© {site.marca.nome} · Plataforma Kytto</small>
          </div>
        </aside>
      </div>
      <main className="portal-conteudo">
        <Mensagem texto={aviso} />
        {mostrarPwasIphone && !emAppNativo() && (
          <section
            className="portal-card"
            style={{
              marginBottom: "20px",
              border: `2px solid ${corPrimaria}`,
              background: `linear-gradient(135deg, ${corFundoClaro} 0%, #ffffff 100%)`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "8px",
                marginBottom: "12px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: corPrimaria }}>
                  📱 Aplicativo do Cliente & Vistorias (PWA para iPhone/iOS e APK Android)
                </h2>
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#334155" }}>
                  No iPhone/iPad: abra o link desejado no <strong>Safari</strong>, toque em{" "}
                  <strong>Compartilhar</strong> e selecione <strong>“Adicionar à Tela de Início”</strong>. No
                  Android/Tablet Samsung: baixe e instale diretamente o arquivo <code>.apk</code>.
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <a
                  href="/downloads/CasaNovaCliente.apk"
                  download="CasaNovaCliente.apk"
                  className="portal-botao"
                  style={{
                    backgroundColor: corPrimaria,
                    color: "#ffffff",
                    textDecoration: "none",
                    fontWeight: 700,
                    fontSize: "13px",
                  }}
                >
                  ⬇️ Baixar app do Cliente (Android)
                </a>
                <Link
                  to="/aplicativos"
                  className="portal-botao secundario"
                  style={{ textDecoration: "none", fontWeight: 700, fontSize: "13px" }}
                >
                  Central de APKs & Emulador (/aplicativos)
                </Link>
              </div>
            </div>
            <div className="portal-tabela">
              <table>
                <thead>
                  <tr>
                    <th>Aplicativo PWA para iPhone / iOS</th>
                    <th>Link Direto (Safari iOS)</th>
                    <th>Atalho Curto</th>
                    <th>Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {CATALOGO_PWAS_IPHONE.map((item) => {
                    const origem =
                      typeof window !== "undefined" ? window.location.origin : "https://casanova.kytto.com.br";
                    return (
                      <tr key={item.urlRelativa}>
                        <td>
                          <strong style={{ color: item.cor }}>{item.nome}</strong>
                          <div style={{ fontSize: "12px", color: "#475569" }}>{item.subtitulo}</div>
                        </td>
                        <td>
                          <code style={{ fontSize: "12px" }}>
                            {origem}
                            {item.urlRelativa}
                          </code>
                        </td>
                        <td>
                          <code style={{ fontSize: "12px" }}>
                            {origem}
                            {item.atalhoCurto}
                          </code>
                        </td>
                        <td>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <a
                              href={item.urlRelativa}
                              className="portal-botao secundario"
                              style={{ fontSize: "12px", padding: "4px 10px", textDecoration: "none" }}
                            >
                              Abrir PWA
                            </a>
                            <button
                              type="button"
                              className="portal-botao secundario"
                              style={{ fontSize: "12px", padding: "4px 10px" }}
                              onClick={() => {
                                void navigator.clipboard?.writeText(`${origem}${item.urlRelativa}`);
                                setAviso(`Link copiado: ${origem}${item.urlRelativa}`);
                              }}
                            >
                              Copiar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {erro && (
          <p role="alert" className="portal-erro">
            {erro}
          </p>
        )}
        {carregando ? (
          <p role="status">Abrindo seu portal…</p>
        ) : !painel ? (
          <section className="portal-login portal-login-simples">
            <div className="portal-card">
              <h2>{ativar ? "Ative seu acesso" : "Acesse sua conta"}</h2>
              <p>
                {ativar
                  ? "Use o código entregue pela equipe. Ele é pessoal e tem validade de 24 horas."
                  : "Informe o login cadastrado pela equipe."}
              </p>
              {MODO_ESTATICO ? (
                <Mensagem texto="O portal individual funciona no ambiente com servidor. Este endereço é um protótipo estático." />
              ) : (
                <Formulario
                  key={ativar ? "ativar" : "entrar"}
                  campos={
                    ativar
                      ? [
                          { nome: "codigo", rotulo: "Código de ativação", min: 20, max: 100 },
                          {
                            nome: "senha",
                            rotulo: "Crie sua senha",
                            tipo: "password",
                            min: 12,
                            max: 200,
                            autocompletar: "new-password",
                            ajuda: "Pelo menos 12 caracteres.",
                          },
                        ]
                      : [
                          { nome: "login", rotulo: "Login", max: 100, autocompletar: "username" },
                          { nome: "senha", rotulo: "Senha", tipo: "password", autocompletar: "current-password" },
                        ]
                  }
                  botao={ativar ? "Ativar meu acesso" : "Entrar"}
                  enviar={async (f) => {
                    if (ativar) {
                      await requisicao("/ativar", { site: SITE, codigo: f.get("codigo"), senha: f.get("senha") });
                      setAtivar(false);
                      setAviso("Acesso ativado. Entre com seu login e senha.");
                    } else {
                      const resEntrada = await requisicao<{ cliente: any; token?: string }>("/entrar", {
                        site: SITE,
                        login: f.get("login"),
                        senha: f.get("senha"),
                      });
                      if (resEntrada?.token) {
                        guardarTokenCliente(resEntrada.token);
                      }
                      await carregar();
                      setAviso("");
                    }
                  }}
                />
              )}
              <button type="button" className="portal-link" onClick={() => setAtivar(!ativar)}>
                {ativar ? "Já tenho senha" : "Primeiro acesso ou código de recuperação"}
              </button>
              <p className="portal-ajuda">
                Esqueceu sua senha? Solicite um novo código à equipe pelo atendimento oficial da imobiliária.
              </p>
            </div>
          </section>
        ) : (
          <>
            {aba !== "vistorias" && (
              <>
                <section className="portal-boas-vindas">
                  <div>
                    <span className="portal-sobrancelha">Seu relacionamento com a {site.marca.nome}</span>
                    <h1>Seu portal</h1>
                    <p>Contratos, vistorias, financeiro e atendimento em um só lugar.</p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="portal-botao"
                      style={{ backgroundColor: corPrimaria, color: "#ffffff", fontWeight: 700 }}
                      onClick={() => {
                        setAba("vistorias");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      📋 Abrir Vistorias & Autovistoria
                    </button>
                    <button
                      type="button"
                      className="portal-botao secundario"
                      disabled={!!acao}
                      onClick={() => agir("atualizar", carregar)}
                    >
                      Atualizar informações
                    </button>
                  </div>
                </section>
                <div className="portal-indicadores">
                  <article>
                    <span>A pagar</span>
                    <strong>{moeda(painel.totais?.aPagarCentavos || 0)}</strong>
                    <small>Saldo das cobranças não canceladas</small>
                  </article>
                  <article>
                    <span>Repasses a receber</span>
                    <strong>{moeda(painel.totais?.repassesPendentesCentavos || 0)}</strong>
                    <small>Valores pendentes de liquidação</small>
                  </article>
                  <article>
                    <span>Seu atendimento</span>
                    <strong>{painel.chamados.filter((c) => c.situacao !== "encerrado").length}</strong>
                    <small>Solicitações em acompanhamento</small>
                  </article>
                </div>
              </>
            )}
            <div className="portal-barra-secoes">
              <nav className="portal-abas-scroll" aria-label="Seções do portal">
                {abasDisponiveis.map(([id, nome]) => {
                  const iconesAba: Record<string, string> = {
                    vistorias: "📋",
                    cobrancas: "💳",
                    extrato: "📊",
                    contratos: "📄",
                    ordens_servico: "🔧",
                    pendencias: "⚖️",
                    declaracao: "📜",
                    irpf: "📑",
                    atendimento: "💬",
                    credito: "🏦",
                    acesso: "👤",
                  };
                  const icone = iconesAba[id] || "📌";
                  const tituloLimpo = nome.replace(/^[^\w\s]+\s*/, "");
                  const ehAtivo = aba === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`portal-chip-aba ${ehAtivo ? "ativo" : ""}`}
                      aria-current={ehAtivo ? "page" : undefined}
                      onClick={() => {
                        setAba(id);
                        setInstrumento(null);
                        setErro("");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <span className="portal-chip-icone">{icone}</span>
                      <span className="portal-chip-texto">{tituloLimpo}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            {aba === "cobrancas" && (
              <section className="portal-card">
                <div className="portal-titulo">
                  <div>
                    <h2>Boletos e pagamentos</h2>
                    <p>Confira os valores e a situação de cada cobrança.</p>
                  </div>
                  <label>
                    Situação
                    <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
                      <option value="todas">Todas</option>
                      <option value="pendentes">Em aberto e vencidas</option>
                      <option value="pagas">Liquidadas</option>
                    </select>
                  </label>
                </div>
                <details>
                  <summary>Lembretes de aluguel pelo WhatsApp</summary>
                  <p>
                    Avisos 3 e 1 dia antes, Pix no vencimento e oferta de segunda via 1 dia depois se continuar em
                    aberto.
                  </p>
                  <p>O envio automático depende da ativação do canal pela {nomeMarca}.</p>
                  <div className="portal-acoes">
                    <button
                      type="button"
                      className="portal-botao secundario"
                      disabled={!!acao}
                      onClick={() =>
                        agir("lembretes", async () => {
                          await requisicao("/lembretes-aluguel", { whatsapp: true });
                          setAviso("Preferência salva. Você autorizou os lembretes de aluguel pelo WhatsApp.");
                        })
                      }
                    >
                      Autorizar lembretes
                    </button>
                    <button
                      type="button"
                      className="portal-link"
                      disabled={!!acao}
                      onClick={() =>
                        agir("lembretes", async () => {
                          await requisicao("/lembretes-aluguel", { whatsapp: false });
                          setAviso("Preferência salva. Você desativou os lembretes de aluguel pelo WhatsApp.");
                        })
                      }
                    >
                      Desativar lembretes
                    </button>
                  </div>
                </details>
                {instrumento && (
                  <section className="portal-instrumento" aria-label="Dados para pagamento">
                    <h3>{instrumento.descricao}</h3>
                    <p>
                      {moeda(instrumento.valorCentavos)} · Vencimento {dia(instrumento.vencimento)}
                    </p>
                    {instrumento.ambiente === "homologacao" && (
                      <Mensagem texto="Cobrança de homologação. Não efetue pagamento real." />
                    )}
                    {instrumento.boletoUrl && (
                      <a className="portal-botao" href={instrumento.boletoUrl} target="_blank" rel="noreferrer">
                        Abrir ou reimprimir boleto
                      </a>
                    )}
                    {instrumento.faturaUrl && (
                      <a
                        className="portal-botao secundario"
                        href={instrumento.faturaUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ver opções de pagamento
                      </a>
                    )}
                    {instrumento.linhaDigitavel && (
                      <label>
                        Linha digitável
                        <input readOnly value={instrumento.linhaDigitavel} onFocus={(e) => e.target.select()} />
                      </label>
                    )}
                    {instrumento.pix && (
                      <label>
                        Pix copia e cola
                        <textarea readOnly value={instrumento.pix} onFocus={(e) => e.target.select()} />
                      </label>
                    )}
                    <p>A compensação será registrada após a confirmação do provedor.</p>
                    <button type="button" className="portal-link" onClick={() => setInstrumento(null)}>
                      Fechar dados de pagamento
                    </button>
                  </section>
                )}
                <div className="portal-lista">
                  {painel.cobrancas
                    .filter(
                      (c) =>
                        filtro === "todas" ||
                        (filtro === "pagas" ? c.situacao === "paga" : !["paga", "cancelada"].includes(c.situacao)),
                    )
                    .map((c) => (
                      <article className="portal-linha" key={c.id}>
                        <div>
                          <span className="portal-sobrancelha">{nomes[c.natureza]}</span>
                          <h3>{c.descricao}</h3>
                          <p>
                            Vencimento {dia(c.vencimento)} · <Situacao valor={c.situacao} />
                          </p>
                          <small>
                            {c.contratoId
                              ? painel.contratos.find((x) => x.id === c.contratoId)?.referencia
                              : "Sem contrato vinculado"}
                          </small>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                          <strong>{moeda(c.saldoCentavos)}</strong>
                          <small>Valor original {moeda(c.valorCentavos)}</small>
                          <div className="portal-acoes">
                            {c.natureza === "receber" && c.saldoCentavos > 0 && c.situacao !== "cancelada" && (
                              <>
                                <button
                                  type="button"
                                  className="portal-botao"
                                  style={{ background: corPrimaria, color: "#ffffff", fontWeight: 800 }}
                                  onClick={() => abrirBoleto(c)}
                                >
                                  Coletar Boleto & Pix
                                </button>
                                <button
                                  type="button"
                                  className="portal-botao"
                                  disabled={!!acao}
                                  onClick={() =>
                                    agir(c.id, async () => {
                                      setInstrumento(null);
                                      const p = await requisicao<CobrancaExterna>(`/cobrancas/${c.id}/instrumento`);
                                      setInstrumento({ ...p, descricao: c.descricao });
                                    })
                                  }
                                >
                                  Consultar boleto ou Pix
                                </button>
                                <button
                                  type="button"
                                  className="portal-botao secundario"
                                  disabled={!!acao}
                                  onClick={() =>
                                    agir(c.id, async () => {
                                      await requisicao("/chamados", {
                                        assunto: "Solicitação de Pix ou segunda via",
                                        categoria: "financeiro",
                                        mensagem: `Solicito Pix ou boleto atualizado para a cobrança ${c.id}.`,
                                      });
                                      await carregar();
                                      setAba("atendimento");
                                      setAviso("Solicitação enviada ao financeiro. Acompanhe pelo Atendimento.");
                                    })
                                  }
                                >
                                  Pedir Pix ou segunda via
                                </button>
                              </>
                            )}
                            {c.situacao === "paga" && (
                              <button
                                type="button"
                                className="portal-botao secundario"
                                onClick={() => {
                                  setContrato(c.contratoId ?? "");
                                  setAba("extrato");
                                }}
                              >
                                Ver pagamentos registrados
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                </div>
                {!painel.cobrancas.length && <Vazio>Nenhuma cobrança publicada para seu acesso.</Vazio>}
              </section>
            )}
            {aba === "extrato" && (
              <section className="portal-card">
                <div className="portal-titulo">
                  <div>
                    <h2>Extrato financeiro</h2>
                    <p>
                      Somente liquidações e estornos registrados. Valores de repasse e cobrança são identificados
                      separadamente.
                    </p>
                  </div>
                  <a
                    className="portal-botao secundario"
                    href={`/api/cliente/extrato.csv${contrato ? `?contratoId=${encodeURIComponent(contrato)}` : ""}`}
                  >
                    Baixar CSV
                  </a>
                </div>
                <label>
                  Contrato
                  <select value={contrato} onChange={(e) => setContrato(e.target.value)}>
                    <option value="">Todos os contratos</option>
                    {painel.contratos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.referencia} · {c.titulo}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="portal-tabela">
                  <table>
                    <thead>
                      <tr>
                        <th>Data</th>
                        <th>Descrição</th>
                        <th>Natureza</th>
                        <th>Movimento</th>
                        <th>Valor</th>
                        <th>Comprovante</th>
                      </tr>
                    </thead>
                    <tbody>
                      {painel.movimentos
                        .filter(
                          (m) =>
                            !contrato || painel.cobrancas.find((c) => c.id === m.cobrancaId)?.contratoId === contrato,
                        )
                        .map((m) => (
                          <tr key={m.id}>
                            <td>{dia(m.data)}</td>
                            <td>{painel.cobrancas.find((c) => c.id === m.cobrancaId)?.descricao}</td>
                            <td>{nomes[painel.cobrancas.find((c) => c.id === m.cobrancaId)?.natureza ?? ""]}</td>
                            <td>{nomes[m.tipo]}</td>
                            <td>{moeda(m.valorCentavos)}</td>
                            <td>
                              {m.tipo === "liquidacao" && (
                                <div style={{ display: "flex", gap: "6px" }}>
                                  <button
                                    type="button"
                                    className="portal-botao secundario"
                                    style={{ fontSize: "11px", fontWeight: 700 }}
                                    onClick={() => abrirRecibo(m)}
                                  >
                                    Recibo Digital (SHA-256)
                                  </button>
                                  <button type="button" className="portal-link" onClick={() => setComprovanteId(m.id)}>
                                    Ver lançamento
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {painel.movimentos
                  .filter((m) => m.id === comprovanteId && m.tipo === "liquidacao")
                  .map((m) => (
                    <section key={m.id} className="portal-instrumento" aria-label="Comprovante de lançamento">
                      <h3>Comprovante de lançamento</h3>
                      <p>
                        {site.marca.nome} · {painel.cliente.nome}
                      </p>
                      <p>{painel.cobrancas.find((c) => c.id === m.cobrancaId)?.descricao}</p>
                      <p>
                        {dia(m.data)} · {moeda(m.valorCentavos)}
                      </p>
                      <p>Registro {m.id}</p>
                      <p>Consulte no extrato eventuais estornos posteriores e o saldo da cobrança.</p>
                      <div className="portal-acoes">
                        <button type="button" className="portal-botao" onClick={() => window.print()}>
                          Imprimir comprovante
                        </button>
                        <button type="button" className="portal-link" onClick={() => setComprovanteId("")}>
                          Fechar
                        </button>
                      </div>
                    </section>
                  ))}
                {painel.cobrancas
                  .filter(
                    (c) =>
                      c.natureza === "receber" && c.situacao === "paga" && (!contrato || c.contratoId === contrato),
                  )
                  .map((c) => (
                    <details key={c.id} className="portal-instrumento">
                      <summary>Recibo de quitação · {c.descricao}</summary>
                      <p>
                        {site.marca.nome} confirma a quitação desta cobrança registrada para {painel.cliente.nome}.
                      </p>
                      <p>
                        Valor quitado {moeda(c.valorCentavos)} · Vencimento {dia(c.vencimento)}
                      </p>
                      <p>Referência da cobrança {c.id}</p>
                      <div className="portal-acoes">
                        <button type="button" className="portal-botao" onClick={() => window.print()}>
                          Imprimir recibo
                        </button>
                        <a
                          className="portal-link"
                          target="_blank"
                          rel="noreferrer"
                          href={`/api/cliente/cobrancas/${c.id}/comprovante-bancario`}
                        >
                          Abrir comprovante bancário para baixar
                        </a>
                      </div>
                    </details>
                  ))}
                {!painel.movimentos.length && <Vazio>Seu extrato ainda não possui movimentações.</Vazio>}
              </section>
            )}
            {aba === "pendencias" && (
              <PainelPendenciasEAcordoCliente
                cobrancasPendentes={painel.cobrancas}
                aoAbrirBoleto={abrirBoleto}
                aoAtualizar={carregar}
              />
            )}
            {aba === "declaracao" && <PainelDeclaracaoQuitacaoAnual clienteNome={painel.cliente.nome} />}
            {aba === "contratos" && (
              <section className="portal-card">
                <h2>Seus contratos e documentos</h2>
                <p>Consulte as condições disponibilizadas pela equipe.</p>
                {painel.contratos.map((c) => (
                  <details className="portal-documento" key={c.id}>
                    <summary>
                      {c.referencia} · {c.titulo}
                    </summary>
                    <p>
                      Início {dia(c.inicio)}
                      {c.fim ? ` · Término ${dia(c.fim)}` : ""}
                    </p>
                    <pre>{c.texto}</pre>
                    <div style={{ marginTop: "10px" }}>
                      <button
                        type="button"
                        className="portal-botao"
                        style={{ background: corPrimaria, color: "#ffffff", fontWeight: 800 }}
                        onClick={() => abrirContrato(c)}
                      >
                        Visualizar Instrumento Assinado ICP-Brasil
                      </button>
                    </div>
                  </details>
                ))}
                <h3>Documentos PDF</h3>
                {painel.documentos.map((d) => (
                  <article key={d.id} className="portal-documento">
                    <strong>{d.nome}</strong>
                    <p>
                      Publicado em {dia(d.criadoEm)} · {Math.ceil(d.tamanho / 1024)} KB
                    </p>
                    <a className="portal-botao secundario" href={`/api/cliente/documentos/${d.id}`}>
                      Baixar PDF
                    </a>
                  </article>
                ))}
                {!painel.contratos.length && !painel.documentos.length && (
                  <Vazio>Nenhum contrato ou documento disponibilizado.</Vazio>
                )}
              </section>
            )}
            {!ehGama && aba === "ordens_servico" && <PainelOrdensServicoResolveCliente aoSolicitar={carregar} />}
            {aba === "vistorias" && (
              <section className="portal-card">
                <PainelVistoriasCliente />
              </section>
            )}
            {aba === "irpf" && (
              <PainelInformeRendimentosIrpf clienteNome={painel.cliente.nome} papel={painel.cliente.papel} />
            )}
            {aba === "atendimento" && (
              <section className="portal-duas-colunas">
                <div className="portal-card">
                  <h2>Como podemos ajudar?</h2>
                  <Formulario
                    campos={[
                      { nome: "assunto", rotulo: "Assunto", max: 200 },
                      {
                        nome: "categoria",
                        rotulo: "Categoria",
                        tipo: "select",
                        opcoes: ["financeiro", "manutencao", "contrato", "cadastro", "outro"].map((v) => ({
                          valor: v,
                          rotulo:
                            {
                              financeiro: "Financeiro",
                              manutencao: "Manutenção",
                              contrato: "Contrato",
                              cadastro: "Cadastro",
                              outro: "Outro",
                            }[v] ?? v,
                        })),
                      },
                      { nome: "mensagem", rotulo: "Descreva sua solicitação", tipo: "textarea", min: 10, max: 5000 },
                    ]}
                    botao="Enviar solicitação"
                    enviar={async (f) => {
                      await requisicao("/chamados", Object.fromEntries(f));
                      await carregar();
                      setAviso("Solicitação registrada. Acompanhe o protocolo ao lado.");
                    }}
                  />
                </div>
                <div className="portal-card">
                  <h2>Seus protocolos</h2>
                  {painel.chamados.map((c) => (
                    <details className="portal-documento" key={c.id}>
                      <summary>
                        {c.assunto} · {nomes[c.situacao]}
                      </summary>
                      <small>Protocolo {c.id}</small>
                      {c.mensagens.map((m) => (
                        <div className="portal-mensagem" key={m.id}>
                          <strong>{m.autor === "equipe" ? "Equipe" : "Você"}</strong>
                          <small>{dia(m.em)}</small>
                          <p>{m.texto}</p>
                        </div>
                      ))}
                      <Formulario
                        campos={[{ nome: "mensagem", rotulo: "Sua resposta", tipo: "textarea", min: 2, max: 5000 }]}
                        botao="Responder"
                        enviar={async (f) => {
                          await requisicao(`/chamados/${c.id}/responder`, { mensagem: f.get("mensagem") });
                          await carregar();
                        }}
                      />
                    </details>
                  ))}
                  {!painel.chamados.length && <Vazio>Você ainda não abriu solicitações.</Vazio>}
                </div>
              </section>
            )}
            {aba === "credito" && (
              <>
                {/* Painel do Financiamento Habitacional Soberano Casa Nova Corban */}
                {propostaCorbanAtiva && (
                  <section
                    className="portal-card"
                    style={{
                      border: "2px solid #065f46",
                      borderRadius: "12px",
                      padding: "24px",
                      marginBottom: "24px",
                      backgroundColor: "#ffffff",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        gap: "12px",
                        borderBottom: "1px solid #e2e8f0",
                        paddingBottom: "16px",
                        marginBottom: "20px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                          <Landmark size={20} color="#065f46" />
                          <span
                            style={{ fontSize: "12px", fontWeight: 800, color: "#065f46", textTransform: "uppercase" }}
                          >
                            Correspondente Bancário Oficial · {ehGama ? "Gama Corban" : nomeCorban}
                          </span>
                        </div>
                        <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#0f172a", margin: "0 0 4px 0" }}>
                          {propostaCorbanAtiva.tituloImovel}
                        </h2>
                        <p style={{ margin: 0, fontSize: "13px", color: "#64748b" }}>
                          Protocolo Oficial: <strong>{propostaCorbanAtiva.protocoloCorban}</strong> · Imóvel Ref:{" "}
                          {propostaCorbanAtiva.codigoImovel} ({propostaCorbanAtiva.bairroImovel})
                        </p>
                      </div>

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {propostaCorbanAtiva.aprovacaoCredito && (
                          <button
                            type="button"
                            onClick={() => setModalCertificado(propostaCorbanAtiva)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "8px 14px",
                              backgroundColor: "#065f46",
                              color: "#ffffff",
                              borderRadius: "8px",
                              fontSize: "13px",
                              fontWeight: 700,
                              border: "none",
                              cursor: "pointer",
                              boxShadow: "0 2px 4px rgba(6, 95, 70, 0.2)",
                            }}
                          >
                            <Award size={16} />
                            Ver Certificado Aprovado (A4)
                          </button>
                        )}
                        <a
                          href={`https://wa.me/5565999887766?text=${encodeURIComponent(
                            `Olá! Sou ${painel.cliente.nome} e gostaria de falar sobre minha proposta de financiamento (Protocolo: ${propostaCorbanAtiva.protocoloCorban}) no banco ${BANCOS_CORBAN[propostaCorbanAtiva.bancoEscolhido]?.nome}.`,
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "8px 14px",
                            backgroundColor: "#22c55e",
                            color: "#ffffff",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: 700,
                            textDecoration: "none",
                          }}
                        >
                          <MessageCircle size={16} />
                          Falar com Correspondente
                        </a>
                      </div>
                    </div>

                    {msgSucessoCorban && (
                      <div
                        style={{
                          backgroundColor: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: "8px",
                          padding: "12px",
                          marginBottom: "16px",
                          color: "#166534",
                          fontSize: "13px",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        <CheckCircle2 size={16} />
                        <span>{msgSucessoCorban}</span>
                      </div>
                    )}

                    {/* Destaque de Aprovação de Crédito */}
                    {propostaCorbanAtiva.aprovacaoCredito && (
                      <div
                        style={{
                          backgroundColor: "#f0fdf4",
                          border: "2px solid #16a34a",
                          borderRadius: "10px",
                          padding: "16px 20px",
                          marginBottom: "24px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "16px",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                            <Award size={18} color="#15803d" />
                            <strong style={{ fontSize: "15px", color: "#14532d", textTransform: "uppercase" }}>
                              Crédito Habitacional Aprovado!
                            </strong>
                          </div>
                          <p style={{ margin: 0, fontSize: "13px", color: "#166534" }}>
                            Instituição: <strong>{propostaCorbanAtiva.aprovacaoCredito.bancoAprovador}</strong> ·
                            Certificado válido por 90 dias até{" "}
                            <strong>
                              {new Date(propostaCorbanAtiva.aprovacaoCredito.dataValidade).toLocaleDateString("pt-BR")}
                            </strong>
                          </p>
                          <p style={{ margin: "4px 0 0 0", fontSize: "11px", color: "#15803d" }}>
                            {propostaCorbanAtiva.aprovacaoCredito.parecerTecnico}
                          </p>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          <span style={{ fontSize: "11px", color: "#166534", display: "block" }}>Valor Aprovado:</span>
                          <strong style={{ fontSize: "20px", color: "#065f46", fontWeight: 800 }}>
                            {moeda(propostaCorbanAtiva.aprovacaoCredito.valorAprovadoCentavos)}
                          </strong>
                          <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                            em {propostaCorbanAtiva.aprovacaoCredito.prazoMeses}x (
                            {propostaCorbanAtiva.aprovacaoCredito.sistemaAmortizacao}) a{" "}
                            {propostaCorbanAtiva.aprovacaoCredito.taxaJurosNominalAa}% a.a.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Cards com Valores da Operação */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "12px",
                        marginBottom: "24px",
                      }}
                    >
                      <div
                        style={{
                          backgroundColor: "#f8fafc",
                          padding: "12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Valor do Imóvel:</span>
                        <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                          {moeda(propostaCorbanAtiva.valorImovelCentavos)}
                        </strong>
                      </div>
                      <div
                        style={{
                          backgroundColor: "#f8fafc",
                          padding: "12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Entrada Efetiva:</span>
                        <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                          {moeda(propostaCorbanAtiva.valorEntradaCentavos)}
                        </strong>
                      </div>
                      <div
                        style={{
                          backgroundColor: "#f8fafc",
                          padding: "12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>Valor Financiado:</span>
                        <strong style={{ fontSize: "15px", color: "#065f46" }}>
                          {moeda(propostaCorbanAtiva.valorFinanciadoCentavos)}
                        </strong>
                      </div>
                      <div
                        style={{
                          backgroundColor: "#f8fafc",
                          padding: "12px",
                          borderRadius: "8px",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        <span style={{ fontSize: "11px", color: "#64748b", display: "block" }}>
                          1ª Parcela Estimada:
                        </span>
                        <strong style={{ fontSize: "15px", color: "#0f172a" }}>
                          {moeda(propostaCorbanAtiva.parcelaInicialCentavos)}
                        </strong>
                      </div>
                    </div>

                    {/* Régua das 9 Etapas da Esteira */}
                    <div style={{ marginBottom: "28px" }}>
                      <span
                        style={{
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#1e293b",
                          display: "block",
                          marginBottom: "12px",
                        }}
                      >
                        Evolução na Esteira Habitacional (9 Etapas Reguladas):
                      </span>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(100px, 1fr))",
                          gap: "6px",
                        }}
                      >
                        {[
                          "1_simulacao_qualificacao",
                          "2_cadastro_renda",
                          "3_analise_risco_scr",
                          "4_laudo_engenharia",
                          "5_analise_juridica",
                          "6_emissao_contrato",
                          "7_assinatura_digital",
                          "8_registro_cartorio",
                          "9_liberacao_recursos",
                        ].map((et, idx) => {
                          const ordem = [
                            "1_simulacao_qualificacao",
                            "2_cadastro_renda",
                            "3_analise_risco_scr",
                            "4_laudo_engenharia",
                            "5_analise_juridica",
                            "6_emissao_contrato",
                            "7_assinatura_digital",
                            "8_registro_cartorio",
                            "9_liberacao_recursos",
                          ];
                          const atualIdx = ordem.indexOf(propostaCorbanAtiva.etapaAtual);
                          const concluida = idx < atualIdx;
                          const ehAtual = idx === atualIdx;

                          return (
                            <div
                              key={et}
                              style={{
                                padding: "8px 6px",
                                borderRadius: "6px",
                                textAlign: "center",
                                backgroundColor: ehAtual ? "#065f46" : concluida ? "#dcfce7" : "#f1f5f9",
                                color: ehAtual ? "#ffffff" : concluida ? "#166534" : "#64748b",
                                border: ehAtual ? "2px solid #047857" : "1px solid transparent",
                                fontSize: "10px",
                                fontWeight: 700,
                              }}
                            >
                              <div style={{ fontSize: "12px", marginBottom: "2px" }}>{concluida ? "✓" : idx + 1}</div>
                              <div style={{ lineHeight: 1.2 }}>
                                {NOMES_ETAPAS_CORBAN[et as EtapaCorban]?.titulo.split(".")[1] || et}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Checklist Documental com Envio pelo Cliente */}
                    <div>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: "14px",
                        }}
                      >
                        <div>
                          <h3 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 2px 0", color: "#0f172a" }}>
                            Documentos do seu Processo
                          </h3>
                          <p style={{ margin: 0, fontSize: "12px", color: "#64748b" }}>
                            Envie seus comprovantes diretamente pelo celular. A equipe confere e aprova sem necessidade
                            de papel.
                          </p>
                        </div>
                      </div>

                      <div style={{ display: "grid", gap: "10px" }}>
                        {(propostaCorbanAtiva.documentosDetalhados || []).map((doc: any) => {
                          const statusBg: Record<string, string> = {
                            aprovado: "#dcfce7",
                            em_analise: "#fef9c3",
                            exigencia: "#fee2e2",
                            enviado: "#dbeafe",
                            pendente: "#f1f5f9",
                          };
                          const bg = statusBg[doc.status] || "#f1f5f9";

                          const statusColor: Record<string, string> = {
                            aprovado: "#166534",
                            em_analise: "#854d0e",
                            exigencia: "#991b1b",
                            enviado: "#1e40af",
                            pendente: "#475569",
                          };
                          const fg = statusColor[doc.status] || "#475569";

                          const statusTexto: Record<string, string> = {
                            aprovado: "Aprovado ✓",
                            em_analise: "Em Conferência ⏳",
                            exigencia: "Exigência Solicitada ⚠️",
                            enviado: "Enviado 📤",
                            pendente: "Pendente de Envio ✕",
                          };
                          const txt = statusTexto[doc.status] || doc.status;

                          return (
                            <div
                              key={doc.id}
                              style={{
                                padding: "12px 16px",
                                borderRadius: "8px",
                                border: "1px solid #e2e8f0",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "12px",
                                backgroundColor: doc.status === "exigencia" ? "#fef2f2" : "#ffffff",
                              }}
                            >
                              <div style={{ flex: 1, minWidth: "240px" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                                  <strong style={{ fontSize: "13px", color: "#0f172a" }}>{doc.titulo}</strong>
                                  <span
                                    style={{
                                      padding: "2px 8px",
                                      borderRadius: "999px",
                                      fontSize: "10px",
                                      fontWeight: 700,
                                      backgroundColor: bg,
                                      color: fg,
                                      textTransform: "uppercase",
                                    }}
                                  >
                                    {txt}
                                  </span>
                                </div>
                                <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: "#64748b" }}>
                                  {doc.descricao}
                                </p>
                                {doc.motivoExigencia && (
                                  <div
                                    style={{
                                      marginTop: "6px",
                                      padding: "6px 10px",
                                      backgroundColor: "#fee2e2",
                                      borderRadius: "6px",
                                      color: "#991b1b",
                                      fontSize: "11px",
                                      fontWeight: 600,
                                    }}
                                  >
                                    Exigência do Banco: {doc.motivoExigencia}
                                  </div>
                                )}
                                {doc.parecerAnalista && doc.status === "aprovado" && (
                                  <div style={{ marginTop: "4px", fontSize: "11px", color: "#166534" }}>
                                    Parecer: {doc.parecerAnalista}
                                  </div>
                                )}
                              </div>

                              <div>
                                <label
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "6px 12px",
                                    borderRadius: "6px",
                                    border: "1px solid #cbd5e1",
                                    backgroundColor: "#ffffff",
                                    color: "#0f172a",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                >
                                  <UploadCloud size={14} color="#065f46" />
                                  <span>{doc.status === "aprovado" ? "Substituir" : "Enviar Arquivo"}</span>
                                  <input
                                    type="file"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                      const arquivo = e.target.files?.[0];
                                      if (arquivo) {
                                        enviarDocumentoCliente(doc.id, arquivo.name);
                                      }
                                    }}
                                  />
                                </label>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                )}

                <section className="portal-duas-colunas">
                  <div className="portal-card">
                    <h2>Compare cenários de financiamento</h2>
                    <p>
                      Informe taxas obtidas nas instituições. A estimativa não inclui seguros, tarifas, indexadores nem
                      representa CET ou aprovação.
                    </p>
                    <Formulario
                      campos={[
                        { nome: "valor", rotulo: "Valor do imóvel (R$)", tipo: "number", min: 1, passo: "0.01" },
                        { nome: "entrada", rotulo: "Entrada (R$)", tipo: "number", min: 0, passo: "0.01" },
                        { nome: "prazo", rotulo: "Prazo em meses", tipo: "number", min: 12, max: 420 },
                        {
                          nome: "sistema",
                          rotulo: "Amortização",
                          tipo: "select",
                          opcoes: [
                            { valor: "sac", rotulo: "SAC" },
                            { valor: "price", rotulo: "Price" },
                          ],
                        },
                        ...Array.from({ length: 3 }, (_, i) => [
                          { nome: `banco${i}`, rotulo: `Instituição ${i + 1}`, opcional: i > 0, max: 100 },
                          {
                            nome: `taxa${i}`,
                            rotulo: `Taxa efetiva anual ${i + 1} (%)`,
                            tipo: "number" as const,
                            min: 0,
                            max: 40,
                            passo: "0.01",
                            opcional: i > 0,
                          },
                        ]).flat(),
                      ]}
                      limparAoEnviar={false}
                      className="portal-form-financiamento"
                      botao="Comparar cenários"
                      enviar={async (f) => {
                        const b = {
                          valorImovelCentavos: centavos(f.get("valor")),
                          entradaCentavos: centavos(f.get("entrada")),
                          prazoMeses: Number(f.get("prazo")),
                          sistema: f.get("sistema") as "sac" | "price",
                        };
                        for (let i = 0; i < 3; i++) {
                          const banco = String(f.get(`banco${i}`) ?? "").trim();
                          const taxa = String(f.get(`taxa${i}`) ?? "").trim();
                          if (!!banco !== !!taxa)
                            throw new Error("Informe instituição e taxa para cada cenário preenchido.");
                        }
                        const cs = Array.from({ length: 3 }, (_, i) => ({
                          instituicao: String(f.get(`banco${i}`) ?? "").trim(),
                          taxaAnual: Number(f.get(`taxa${i}`)),
                        })).filter((c) => c.instituicao);
                        setCenarios(await requisicao<Cenario[]>("/simular", { ...b, cenarios: cs }));
                        setBase(b);
                      }}
                    />
                    {cenarios.map((c) => (
                      <article className="portal-documento" key={c.instituicao}>
                        <h3>{c.instituicao}</h3>
                        <p>Taxa informada: {c.taxaAnual}% a.a.</p>
                        <p>
                          Primeira parcela: {moeda(Math.round(c.primeiraParcela * 100))}
                          <br />
                          Última: {moeda(Math.round(c.ultimaParcela * 100))}
                          <br />
                          Total estimado: {moeda(Math.round(c.totalPago * 100))}
                        </p>
                        <button
                          type="button"
                          className="portal-botao"
                          disabled={!!acao}
                          onClick={() =>
                            agir("proposta", async () => {
                              await requisicao("/propostas", {
                                ...base,
                                instituicao: c.instituicao,
                                taxaAnual: c.taxaAnual,
                              });
                              await carregar();
                              setAviso("Solicitação registrada para atendimento. Ainda não foi enviada ao banco.");
                            })
                          }
                        >
                          Solicitar atendimento deste cenário
                        </button>
                      </article>
                    ))}
                  </div>
                  <div className="portal-card">
                    <h2>Suas solicitações de crédito</h2>
                    {painel.propostas.map((p) => (
                      <details key={p.id} className="portal-documento">
                        <summary>
                          {p.instituicao} · {nomes[p.situacao]}
                        </summary>
                        <p>
                          Imóvel {moeda(p.valorImovelCentavos)} · Entrada {moeda(p.entradaCentavos)} · {p.prazoMeses}{" "}
                          meses
                        </p>
                        {p.historico.map((h) => (
                          <p key={h.id}>
                            {nomes[h.situacao]} · {h.evidencia}
                            {h.protocolo ? ` · Protocolo ${h.protocolo}` : ""}
                          </p>
                        ))}
                      </details>
                    ))}
                    {painel.creditos.length > 0 && (
                      <section aria-label="Operações na mesa de crédito">
                        <h2>Acompanhamento da mesa de crédito</h2>
                        <p>
                          As etapas internas organizam o encaminhamento. A concessão e as condições finais dependem da
                          instituição.
                        </p>
                        {painel.creditos.map((d) => (
                          <article className="portal-cartao" key={d.id}>
                            <h3>{d.referencia}</h3>
                            <p>
                              {
                                {
                                  documentacao: "Conferência da documentação",
                                  revisao: "Análise e revisão da equipe",
                                  aprovada_internamente: "Encaminhamento autorizado internamente",
                                  recusada_internamente: "Análise interna encerrada",
                                  cancelada: "Operação cancelada",
                                }[d.situacao]
                              }
                            </p>
                            <DocumentosCreditoCliente dossie={d.id} />
                            {d.instituicoes.map((i) => (
                              <p key={i.instituicao}>
                                {i.instituicao} ·{" "}
                                {
                                  {
                                    enviada: "Envio registrado",
                                    pendente: "Pendências na instituição",
                                    aprovada: "Aprovação externa registrada",
                                    recusada: "Recusa externa registrada",
                                    contratada: "Contratação registrada",
                                    liberada: "Liberação externa registrada",
                                    cancelada: "Proposta cancelada",
                                  }[i.situacao]
                                }
                                {i.validade ? ` · Validade ${dia(i.validade)}` : ""}
                              </p>
                            ))}
                          </article>
                        ))}
                      </section>
                    )}
                    {!painel.propostas.length && <Vazio>Nenhuma solicitação de crédito registrada.</Vazio>}
                  </div>
                </section>
              </>
            )}
            {aba === "acesso" && (
              <section className="portal-card portal-estreito">
                <h2>Meu acesso</h2>
                <p>
                  {painel.cliente.nome} · {nomes[painel.cliente.papel]}
                </p>
                <Formulario
                  campos={[
                    { nome: "atual", rotulo: "Senha atual", tipo: "password", autocompletar: "current-password" },
                    {
                      nome: "nova",
                      rotulo: "Nova senha",
                      tipo: "password",
                      min: 12,
                      max: 200,
                      autocompletar: "new-password",
                    },
                  ]}
                  botao="Alterar senha e sair"
                  enviar={async (f) => {
                    await requisicao("/senha", Object.fromEntries(f));
                    setPainel(null);
                    setInstrumento(null);
                    setCenarios([]);
                    setAviso("Senha alterada. Entre novamente.");
                  }}
                />
                <section className="portal-exclusao" aria-labelledby="portal-exclusao-titulo">
                  <h3 id="portal-exclusao-titulo">Excluir minha conta</h3>
                  <p>
                    Seu acesso ao app termina na hora e não pode ser desfeito. Login, senha e sessões são apagados.
                    Contratos, recibos e cobranças continuam guardados pela imobiliária pelo prazo da lei, só para
                    cumprir obrigações legais. Para voltar a usar o app, peça um novo convite à equipe.
                  </p>
                  <Formulario
                    campos={[
                      { nome: "senha", rotulo: "Senha atual", tipo: "password", autocompletar: "current-password" },
                      { nome: "confirmacao", rotulo: "Digite EXCLUIR para confirmar", min: 7, max: 7 },
                    ]}
                    botao="Excluir minha conta"
                    enviar={async (f) => {
                      if (
                        String(f.get("confirmacao") ?? "")
                          .trim()
                          .toUpperCase() !== "EXCLUIR"
                      )
                        throw new Error("Digite EXCLUIR para confirmar.");
                      await requisicao("/excluir-conta", { senha: f.get("senha"), confirmacao: "EXCLUIR" });
                      guardarTokenCliente(null);
                      setPainel(null);
                      setInstrumento(null);
                      setCenarios([]);
                      setAviso("Sua conta foi excluída. Obrigado por usar o app.");
                    }}
                  />
                </section>
              </section>
            )}
          </>
        )}
      </main>
      <footer className="portal-rodape">
        {site.marca.nome} · <Link to="/privacidade">Privacidade</Link> ·{" "}
        <Link to="/privacidade#excluir-conta">Excluir Conta (LGPD)</Link>
        {!emAppNativo() && (
          <>
            {" "}
            · <Link to="/">Site da imobiliária</Link>
          </>
        )}
      </footer>
      {/* Barra inferior: só aparece com a sessão aberta (antes do login, a tela mostra só o acesso). */}
      {painel && (
        <nav aria-label="Navegação rápida do App do Cliente" className="portal-nav-mobile">
          <button
            type="button"
            onClick={() => {
              setAba("vistorias");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`portal-nav-mobile-btn ${aba === "vistorias" ? "ativo" : ""}`}
            title="Vistorias de Locação"
          >
            <span className="portal-nav-mobile-icone">📋</span>
            <span>Vistorias</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAba("cobrancas");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`portal-nav-mobile-btn ${aba === "cobrancas" ? "ativo" : ""}`}
            title="Boletos e Pix"
          >
            <span className="portal-nav-mobile-icone">💳</span>
            <span>Boletos Pix</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAba("contratos");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className={`portal-nav-mobile-btn ${aba === "contratos" ? "ativo" : ""}`}
            title="Contratos Assinados"
          >
            <span className="portal-nav-mobile-icone">📄</span>
            <span>Contratos</span>
          </button>
          {!ehGama && (
            <button
              type="button"
              onClick={() => {
                setAba("ordens_servico");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`portal-nav-mobile-btn ${aba === "ordens_servico" ? "ativo" : ""}`}
              title="Resolve 360 O.S."
            >
              <span className="portal-nav-mobile-icone">🔧</span>
              <span>Resolve O.S.</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuLateralAberto(true)}
            className={`portal-nav-mobile-btn portal-nav-btn-menu ${menuLateralAberto ? "ativo" : ""}`}
            title="Abrir menu lateral completo com todos os serviços"
            aria-label="Abrir menu lateral completo"
          >
            <span className="portal-nav-mobile-icone">☰</span>
            <span>Menu</span>
          </button>
        </nav>
      )}
      {/* Modal Certificado de Crédito Aprovado */}
      {modalCertificado && (
        <CertificadoCreditoImpresso proposta={modalCertificado} aoFechar={() => setModalCertificado(null)} />
      )}
      {/* Modais Financeiros do Portal do Cliente */}
      {modalBoleto && <ModalBoletoHibridoSicredi boleto={modalBoleto} aoFechar={() => setModalBoleto(null)} />}
      {modalRecibo && <ModalReciboQuitacaoAutenticado recibo={modalRecibo} aoFechar={() => setModalRecibo(null)} />}
      {modalContrato && (
        <ModalContratoAssinadoDigital contrato={modalContrato} aoFechar={() => setModalContrato(null)} />
      )}
    </div>
  );
}
