import {
  BANCOS_CORBAN,
  type EtapaCorban,
  NOMES_ETAPAS_CORBAN,
  type PropostaFinanciamentoCorban,
} from "@plataforma/mod-credito/corban";
import { Award, Check, CheckCircle2, FileText, Landmark, MessageCircle, ShieldCheck, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CertificadoCreditoImpresso } from "../components/CertificadoCreditoImpresso";
import { MODO_ESTATICO, SITE } from "../lib/api";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import { type CobrancaExterna, centavos, dia, moeda, nomes, type PainelCliente, requisicao } from "./api";
import { Formulario, Mensagem, Situacao, Vazio } from "./comum";
import { DocumentosCreditoCliente } from "./DocumentosCreditoCliente";
import { ModalBaixaWhatsApp } from "./ModalBaixaWhatsApp";
import { type FaturaBoletoPix, ModalBoletoPix } from "./ModalBoletoPix";
import { ModalLembreteCobranca } from "./ModalLembreteCobranca";
import "./portal.css";

const abas = [
  ["cobrancas", "Boletos e pagamentos"],
  ["extrato", "Extrato"],
  ["contratos", "Contratos"],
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
export default function PortalCliente() {
  useSeo({ titulo: "Portal do cliente" });
  const site = useSite();
  const [painel, setPainel] = useState<PainelCliente | null>(null),
    [carregando, setCarregando] = useState(true),
    [erro, setErro] = useState(""),
    [aba, setAba] = useState<Aba>("cobrancas"),
    [ativar, setAtivar] = useState(false),
    [aviso, setAviso] = useState("");
  const [filtro, setFiltro] = useState("todas"),
    [contrato, setContrato] = useState(""),
    [instrumento, setInstrumento] = useState<(CobrancaExterna & { descricao: string }) | null>(null),
    [acao, setAcao] = useState("");
  const [faturaBoletoModal, setFaturaBoletoModal] = useState<FaturaBoletoPix | null>(null);
  const [faturaBaixaModal, setFaturaBaixaModal] = useState<FaturaBoletoPix | null>(null);
  const [faturaLembreteModal, setFaturaLembreteModal] = useState<FaturaBoletoPix | null>(null);
  const [cenarios, setCenarios] = useState<Cenario[]>([]),
    [base, setBase] = useState<{
      valorImovelCentavos: number;
      entradaCentavos: number;
      prazoMeses: number;
      sistema: "sac" | "price";
    } | null>(null);

  // Estados para Login via WhatsApp OTP
  const [telefoneLogin, setTelefoneLogin] = useState("(65) 99611-2233");
  const [etapaLogin, setEtapaLogin] = useState<"telefone" | "token">("telefone");
  const [tokenOtp, setTokenOtp] = useState("");
  const [telefoneMascarado, setTelefoneMascarado] = useState("");
  const [msgWhatsAppInfo, setMsgWhatsAppInfo] = useState("");
  const [linkWhatsApp, setLinkWhatsApp] = useState("");
  const [_tokenDemonstracao, setTokenDemonstracao] = useState("");
  const [modoTradicional, setModoTradicional] = useState(false);
  const [enviandoOtp, setEnviandoOtp] = useState(false);

  // Estados para Corban & Certificado de Crédito
  const [_propostasCorban, setPropostasCorban] = useState<PropostaFinanciamentoCorban[]>([]);
  const [propostaCorbanAtiva, setPropostaCorbanAtiva] = useState<PropostaFinanciamentoCorban | null>(null);
  const [modalCertificado, setModalCertificado] = useState<PropostaFinanciamentoCorban | null>(null);
  const [_documentoEnviando, setDocumentoEnviando] = useState<string | null>(null);
  const [msgSucessoCorban, setMsgSucessoCorban] = useState("");
  async function solicitarTokenWhatsApp() {
    const limpo = telefoneLogin.replace(/\D/g, "");
    if (!limpo || limpo.length < 10) {
      setErro("Por favor, informe seu celular com DDD (ex: 65996112233).");
      return;
    }
    setEnviandoOtp(true);
    setErro("");
    try {
      const resp = await requisicao<{
        ok: boolean;
        mensagem: string;
        telefoneMascarado: string;
        tokenDemonstracao?: string;
        textoMensagemWhatsApp?: string;
        linkWhatsAppDireto?: string;
      }>("/solicitar-token-whatsapp", {
        site: SITE,
        telefone: telefoneLogin,
      });
      setEtapaLogin("token");
      setTelefoneMascarado(resp.telefoneMascarado);
      setMsgWhatsAppInfo(resp.mensagem);
      setLinkWhatsApp(resp.linkWhatsAppDireto || "");
      if (resp.tokenDemonstracao) {
        setTokenDemonstracao(resp.tokenDemonstracao);
        setTokenOtp(resp.tokenDemonstracao);
      }
      setAviso(resp.mensagem);
    } catch (err: any) {
      setErro(err.message || "Erro ao enviar código para o WhatsApp.");
    } finally {
      setEnviandoOtp(false);
    }
  }

  async function entrarComTokenWhatsApp() {
    if (!tokenOtp || tokenOtp.trim().length < 4) {
      setErro("Por favor, informe o código de verificação recebido no WhatsApp.");
      return;
    }
    setEnviandoOtp(true);
    setErro("");
    try {
      const resp = await requisicao<{
        ok: boolean;
        token: string;
        cliente: any;
        propostas: PropostaFinanciamentoCorban[];
      }>("/entrar-com-token-whatsapp", {
        site: SITE,
        telefone: telefoneLogin,
        token: tokenOtp.trim(),
      });
      if (resp.propostas && resp.propostas.length > 0) {
        setPropostasCorban(resp.propostas);
        setPropostaCorbanAtiva(resp.propostas[0] || null);
      }
      await carregar();
      setAviso(`Bem-vindo(a), ${resp.cliente.nome}! Acesso realizado via WhatsApp.`);
    } catch (err: any) {
      setErro(err.message || "Código inválido ou expirado.");
    } finally {
      setEnviandoOtp(false);
    }
  }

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

  const carregarDemonstracao = () => {
    setPainel({
      cliente: {
        id: "cli-demo-01",
        empresa: "casanova",
        nome: "Carlos Eduardo Silveira",
        login: "carlos.silveira@exemplo.com",
        papel: "locatario",
        ativo: true,
        versao: 1,
        criadoEm: "2026-01-10T08:00:00Z",
      },
      persistente: true,
      contratos: [
        {
          id: "con-loc-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          referencia: "CON-2026-LOC-0142",
          titulo: "Locação Residencial · Casa 3 Quartos no Jardim Tarumã (CA2588)",
          inicio: "2026-01-01",
          fim: "2027-12-31",
          texto: "Contrato padrão de locação residencial na Comarca de Tangará da Serra - MT.",
          criadoEm: "2026-01-01T10:00:00Z",
          confirmacao: { data: "2026-01-02", evidencia: "Assinatura Digital", autor: "equipe" },
        },
      ],
      cobrancas: [
        {
          id: "cob-demo-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Aluguel & Taxa Condominial · Competência 2026-11",
          valorCentavos: 245000,
          liquidadoCentavos: 0,
          saldoCentavos: 245000,
          vencimento: "2026-11-20",
          natureza: "receber",
          situacao: "aberta",
          cancelada: false,
          criadoEm: "2026-11-01T08:00:00Z",
        },
        {
          id: "cob-demo-02",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Parcela IPTU 2026 (08/10) · Tangará da Serra",
          valorCentavos: 18500,
          liquidadoCentavos: 0,
          saldoCentavos: 18500,
          vencimento: "2026-11-10",
          natureza: "receber",
          situacao: "vencida",
          cancelada: false,
          criadoEm: "2026-11-01T08:00:00Z",
        },
        {
          id: "cob-demo-03",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          contratoId: "con-loc-01",
          descricao: "Aluguel & Taxa Condominial · Competência 2026-10",
          valorCentavos: 245000,
          liquidadoCentavos: 245000,
          saldoCentavos: 0,
          vencimento: "2026-10-20",
          natureza: "receber",
          situacao: "paga",
          cancelada: false,
          criadoEm: "2026-10-01T08:00:00Z",
        },
      ],
      movimentos: [
        {
          id: "mov-01",
          empresa: "casanova",
          clienteId: "cli-demo-01",
          cobrancaId: "cob-demo-03",
          tipo: "liquidacao",
          valorCentavos: 245000,
          data: "2026-10-19",
          evidencia: "Compensação via Pix Instantâneo",
          referencia: "AUT-PIX-20261019-9812",
          origem: "provedor",
          criadoEm: "2026-10-19T14:22:00Z",
        },
      ],
      chamados: [],
      propostas: [],
      creditos: [],
      documentos: [],
      totais: {
        aPagarCentavos: 263500,
        repassesPendentesCentavos: 0,
      },
    });

    // Proposta Corban demonstrativa com aprovação formal
    const propDemo: PropostaFinanciamentoCorban = {
      id: "PRP-DEMO-01",
      protocoloCorban: "CORBAN-104-2026-X89K2",
      nomeProponente: "Carlos Eduardo Silveira",
      cpfProponente: "456.789.012-34",
      dataNascimento: "1988-06-15",
      telefoneWhatsApp: "65999887766",
      email: "carlos.silveira@exemplo.com",
      rendaBrutaMensalCentavos: 1450000,
      fgtsDisponivelCentavos: 3500000,
      codigoImovel: "CA2623",
      tituloImovel: "Casa Moderna 3 Suítes Jardim Europa",
      bairroImovel: "Jardim Europa",
      valorImovelCentavos: 62000000,
      valorEntradaCentavos: 12400000,
      valorFinanciadoCentavos: 49600000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
      enquadramento: "SBPE",
      parcelaInicialCentavos: 524000,
      parcelaFinalCentavos: 142000,
      taxaJurosNominalAa: 9.99,
      comprometimentoRendaPct: 29.8,
      etapaAtual: "3_analise_risco_scr",
      comissaoCorbanCentavos: 744000,
      dataCriacao: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      dataUltimaAtualizacao: new Date().toISOString(),
      documentosChecklist: {
        documento_identidade_cnh: true,
        certidao_estado_civil: true,
        comprovante_residencia: true,
        holerites_contracheques: true,
        declaracao_irpf_recibo: true,
        matricula_imovel: true,
      },
      documentosDetalhados: [
        {
          id: "rg_cnh_proponente",
          categoria: "pessoal",
          titulo: "Documento de Identidade (RG/CNH)",
          descricao: "Documento oficial recente com CPF.",
          obrigatorio: true,
          status: "aprovado",
          dataConferencia: new Date().toISOString(),
          parecerAnalista: "Documento oficial homologado e sem divergências.",
        },
        {
          id: "certidao_estado_civil",
          categoria: "pessoal",
          titulo: "Certidão de Estado Civil",
          descricao: "Certidão de casamento com averbações recentes.",
          obrigatorio: true,
          status: "aprovado",
          dataConferencia: new Date().toISOString(),
          parecerAnalista: "Conferido sem restrições.",
        },
        {
          id: "comprovante_residencia",
          categoria: "residencia",
          titulo: "Comprovante de Endereço (< 60 dias)",
          descricao: "Conta de água ou energia elétrica.",
          obrigatorio: true,
          status: "aprovado",
          dataConferencia: new Date().toISOString(),
        },
        {
          id: "holerites_contracheques",
          categoria: "renda",
          titulo: "3 Últimos Holerites",
          descricao: "Comprovação de renda formal.",
          obrigatorio: true,
          status: "aprovado",
          dataConferencia: new Date().toISOString(),
          parecerAnalista: "Margem de 29,8% dentro do limite do Bacen.",
        },
        {
          id: "declaracao_irpf_recibo",
          categoria: "renda",
          titulo: "Declaração de IRPF + Recibo",
          descricao: "Exercício atual com recibo.",
          obrigatorio: true,
          status: "aprovado",
        },
        {
          id: "matricula_imovel",
          categoria: "imovel",
          titulo: "Certidão de Matrícula de Inteiro Teor",
          descricao: "Matrícula recente do 1º Ofício RI.",
          obrigatorio: true,
          status: "em_analise",
        },
        {
          id: "certidao_negativa_iptu",
          categoria: "imovel",
          titulo: "Certidão Negativa de IPTU",
          descricao: "Certidão da Prefeitura de Tangará da Serra.",
          obrigatorio: true,
          status: "exigencia",
          motivoExigencia: "Apresentar certidão de quitação do exercício 2026.",
        },
      ],
      aprovacaoCredito: {
        aprovado: true,
        protocoloCertificado: "CERT-CORBAN-104-DEMO-2026",
        dataAprovacao: new Date().toISOString(),
        validadeDias: 90,
        dataValidade: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        valorAprovadoCentavos: 49600000,
        valorEntradaMinimaCentavos: 12400000,
        bancoAprovador: "Caixa Econômica Federal",
        canalBancario: "Correspondente Caixa Aqui / SIOPI",
        prazoMeses: 360,
        taxaJurosNominalAa: 9.99,
        taxaJurosEfetivaAa: 10.45,
        sistemaAmortizacao: "SAC",
        parcelaInicialCentavos: 524000,
        comprometimentoRendaPct: 29.8,
        analistaResponsavel: "Rodrigo Gonçalves · Correspondente Oficial",
        registroCorban: "Resoluções CMN 3.954 e 4.935 / BACEN",
        parecerTecnico: "Crédito habitacional aprovado pelo Correspondente Casa Nova com enquadramento no SBPE Caixa.",
        condicoesEspeciais: [
          "Apresentar comprovação de quitação do IPTU 2026 antes da assinatura.",
          "Validade de 90 dias a contar da emissão deste certificado.",
        ],
        hashSha256Certificado: "8f7e6d5c4b3a2190fedcba98765432108f7e6d5c4b3a2190fedcba9876543210",
      },
      historicoEtapas: [
        {
          etapa: "1_simulacao_qualificacao",
          dataHoraUtc: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          responsavel: "Casa Nova Corban",
          observacao: "Simulação inicial realizada e enquadrada no programa habitacional.",
        },
        {
          etapa: "2_cadastro_renda",
          dataHoraUtc: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
          responsavel: "Correspondente Bancário",
          observacao: "Documentos pessoais e holerites recebidos e conferidos.",
        },
        {
          etapa: "3_analise_risco_scr",
          dataHoraUtc: new Date().toISOString(),
          responsavel: "Rodrigo Gonçalves",
          observacao:
            "CRÉDITO HABITACIONAL APROVADO: R$ 496.000,00 em 360 meses (SAC). Certificado de 90 dias emitido.",
        },
      ],
    };

    setPropostasCorban([propDemo]);
    setPropostaCorbanAtiva(propDemo);
    setAba("credito");
    setAviso("Você está navegando na Área do Cliente da Casa Nova Imóveis!");
  };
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
      setPainel(null);
      setInstrumento(null);
      setCenarios([]);
      setAviso("Você saiu do portal.");
    });
  return (
    <div className="portal-cliente">
      <header className="portal-topo">
        <Link to="/" className="portal-marca">
          {site.marca.nome}
          <span>Portal do cliente</span>
        </Link>
        {painel ? (
          <div>
            <span>Olá, {painel.cliente.nome}</span>
            <button type="button" className="portal-link" onClick={sair} disabled={!!acao}>
              Sair
            </button>
          </div>
        ) : (
          <Link to="/">Voltar ao site</Link>
        )}
      </header>
      <main className="portal-conteudo">
        <Mensagem texto={aviso} />
        {erro && (
          <p role="alert" className="portal-erro">
            {erro}
          </p>
        )}
        {carregando ? (
          <p role="status">Abrindo seu portal…</p>
        ) : !painel ? (
          <section className="portal-login">
            <div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  backgroundColor: "#dcfce7",
                  color: "#166534",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  marginBottom: "12px",
                }}
              >
                <ShieldCheck size={14} />
                <span>Correspondente Bancário Oficial · Casa Nova Corban</span>
              </div>
              <span className="portal-sobrancelha">Seu imóvel, sua tranquilidade</span>
              <h1>
                Área Exclusiva do Cliente,
                <br />
                em um só lugar.
              </h1>
              <p>
                Acompanhe sua esteira de financiamento habitacional, consulte certidões e documentos, emita boletos com
                Bolecode Pix e converse diretamente com seu correspondente bancário sem intermediários.
              </p>
              <ul>
                <li>
                  <strong>Acesso simplificado:</strong> seu login é o seu número de WhatsApp com envio de código no ato
                </li>
                <li>
                  <strong>Esteira Corban:</strong> aprovação formal de crédito com certificado válido por 90 dias
                </li>
                <li>
                  <strong>Documentos protegidos:</strong> checklist documental completo sem idas e vindas de despachante
                </li>
                <li>
                  <strong>Financeiro soberano:</strong> boletos Febraban e Pix Copia e Cola instantâneos
                </li>
              </ul>
            </div>
            <div className="portal-card">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                <MessageCircle size={20} color="#065f46" />
                <span style={{ fontSize: "12px", fontWeight: 800, color: "#065f46", textTransform: "uppercase" }}>
                  Acesso Rápido por WhatsApp
                </span>
              </div>
              <h2>{modoTradicional ? (ativar ? "Ative seu acesso" : "Acesse sua conta") : "Entre com seu Celular"}</h2>
              <p>
                {modoTradicional
                  ? ativar
                    ? "Use o código entregue pela equipe."
                    : "Informe o login cadastrado pela equipe."
                  : etapaLogin === "telefone"
                    ? "Informe o número do seu celular com DDD. Você receberá um código de verificação no seu WhatsApp no mesmo instante."
                    : `Informe o código de 6 dígitos enviado para seu WhatsApp (${telefoneMascarado}).`}
              </p>

              {!modoTradicional ? (
                <div style={{ marginTop: "16px" }}>
                  {etapaLogin === "telefone" ? (
                    <div>
                      <span
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#1e293b",
                        }}
                      >
                        Número do Celular / WhatsApp:
                      </span>
                      <div style={{ marginBottom: "14px" }}>
                        <input
                          type="tel"
                          placeholder="(65) 99611-2233"
                          value={telefoneLogin}
                          onChange={(e) => setTelefoneLogin(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "12px 14px",
                            borderRadius: "8px",
                            border: "1px solid #cbd5e1",
                            fontSize: "15px",
                            fontWeight: 600,
                            boxSizing: "border-box",
                            color: "#0f172a",
                          }}
                        />
                        <span style={{ display: "block", fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                          Exemplo: 65996112233 ou (65) 99611-2233
                        </span>
                      </div>
                      <button
                        type="button"
                        className="portal-botao"
                        disabled={enviandoOtp || !telefoneLogin.trim()}
                        onClick={solicitarTokenWhatsApp}
                        style={{
                          width: "100%",
                          padding: "12px",
                          backgroundColor: "#065f46",
                          color: "#ffffff",
                          borderRadius: "8px",
                          fontWeight: 700,
                          fontSize: "14px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          cursor: "pointer",
                        }}
                      >
                        <MessageCircle size={18} />
                        {enviandoOtp ? "Enviando código..." : "Receber Código no WhatsApp"}
                      </button>
                    </div>
                  ) : (
                    <div>
                      <div
                        style={{
                          backgroundColor: "#f0fdf4",
                          border: "1px solid #bbf7d0",
                          borderRadius: "8px",
                          padding: "12px",
                          marginBottom: "16px",
                          fontSize: "12px",
                          color: "#166534",
                        }}
                      >
                        <strong>Código enviado com sucesso!</strong>
                        <p style={{ margin: "4px 0 0 0" }}>{msgWhatsAppInfo}</p>
                        {linkWhatsApp && (
                          <a
                            href={linkWhatsApp}
                            target="_blank"
                            rel="noreferrer"
                            style={{ display: "inline-block", marginTop: "6px", color: "#065f46", fontWeight: 700 }}
                          >
                            Abrir no WhatsApp &rarr;
                          </a>
                        )}
                      </div>

                      <span
                        style={{
                          display: "block",
                          marginBottom: "6px",
                          fontSize: "13px",
                          fontWeight: 700,
                          color: "#1e293b",
                        }}
                      >
                        Código de 6 Dígitos:
                      </span>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="000000"
                        value={tokenOtp}
                        onChange={(e) => setTokenOtp(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "12px",
                          borderRadius: "8px",
                          border: "2px solid #065f46",
                          fontSize: "20px",
                          fontWeight: 800,
                          textAlign: "center",
                          letterSpacing: "6px",
                          boxSizing: "border-box",
                          marginBottom: "14px",
                          color: "#065f46",
                        }}
                      />

                      <button
                        type="button"
                        className="portal-botao"
                        disabled={enviandoOtp || tokenOtp.trim().length < 4}
                        onClick={entrarComTokenWhatsApp}
                        style={{
                          width: "100%",
                          padding: "12px",
                          backgroundColor: "#065f46",
                          color: "#ffffff",
                          borderRadius: "8px",
                          fontWeight: 700,
                          fontSize: "15px",
                          cursor: "pointer",
                        }}
                      >
                        {enviandoOtp ? "Validando..." : "Validar Código & Acessar"}
                      </button>

                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          marginTop: "12px",
                          fontSize: "12px",
                        }}
                      >
                        <button
                          type="button"
                          className="portal-link"
                          onClick={solicitarTokenWhatsApp}
                          disabled={enviandoOtp}
                        >
                          Reenviar código
                        </button>
                        <button type="button" className="portal-link" onClick={() => setEtapaLogin("telefone")}>
                          Alterar número
                        </button>
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: "16px", textAlign: "center" }}>
                    <button
                      type="button"
                      className="portal-link"
                      style={{ fontSize: "12px" }}
                      onClick={() => setModoTradicional(true)}
                    >
                      Acessar com e-mail e senha cadastrados
                    </button>
                  </div>
                </div>
              ) : (
                <div>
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
                          await requisicao("/entrar", { site: SITE, login: f.get("login"), senha: f.get("senha") });
                          await carregar();
                          setAviso("");
                        }
                      }}
                    />
                  )}
                  <button type="button" className="portal-link" onClick={() => setAtivar(!ativar)}>
                    {ativar ? "Já tenho senha" : "Primeiro acesso ou código de recuperação"}
                  </button>
                  <div style={{ marginTop: "10px", textAlign: "center" }}>
                    <button
                      type="button"
                      className="portal-link"
                      style={{ fontSize: "12px", color: "#065f46", fontWeight: 600 }}
                      onClick={() => setModoTradicional(false)}
                    >
                      &larr; Voltar para login rápido por WhatsApp
                    </button>
                  </div>
                </div>
              )}
              <p className="portal-ajuda">
                Esqueceu sua senha? Solicite um novo código à equipe pelo atendimento oficial da imobiliária.
              </p>
              <div
                style={{ marginTop: "16px", paddingTop: "14px", borderTop: "1px dashed #cbd5e1", textAlign: "center" }}
              >
                <button
                  type="button"
                  className="portal-botao"
                  style={{
                    width: "100%",
                    backgroundColor: "#065f46",
                    color: "#ffffff",
                    padding: "10px",
                    fontWeight: 700,
                  }}
                  onClick={carregarDemonstracao}
                >
                  Acessar Demonstração do Portal / Consulta Rápida
                </button>
                <small style={{ display: "block", color: "#64748b", marginTop: "6px", fontSize: "11px" }}>
                  Consulte boletos Febraban, Pix Copia e Cola, lembretes de WhatsApp e baixa instantânea.
                </small>
              </div>
            </div>
          </section>
        ) : (
          <>
            <section className="portal-boas-vindas">
              <div>
                <span className="portal-sobrancelha">Seu relacionamento com a {site.marca.nome}</span>
                <h1>Seu portal</h1>
                <p>Contratos, financeiro e atendimento com clareza.</p>
              </div>
              <button
                type="button"
                className="portal-botao secundario"
                disabled={!!acao}
                onClick={() => agir("atualizar", carregar)}
              >
                Atualizar informações
              </button>
            </section>
            {!painel.persistente && (
              <Mensagem texto="Ambiente temporário de teste: os registros podem ser perdidos ao reiniciar o servidor." />
            )}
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
            <nav className="portal-abas" aria-label="Seções do portal">
              {abas.map(([id, nome]) => (
                <button
                  key={id}
                  type="button"
                  aria-current={aba === id ? "page" : undefined}
                  onClick={() => {
                    setAba(id);
                    setInstrumento(null);
                    setErro("");
                  }}
                >
                  {nome}
                </button>
              ))}
            </nav>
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
                        Abrir boleto no provedor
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
                          <strong>{moeda(c.saldoCentavos || c.valorCentavos)}</strong>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                            <button
                              type="button"
                              className="portal-botao"
                              style={{
                                padding: "6px 10px",
                                fontSize: "12px",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                              onClick={() => {
                                const fatura: FaturaBoletoPix = {
                                  id: c.id,
                                  codigo: `FAT-${c.id.slice(0, 8)}`,
                                  descricao: c.descricao,
                                  competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                  vencimento: c.vencimento,
                                  valorCentavos: c.saldoCentavos || c.valorCentavos,
                                  situacao: c.situacao as FaturaBoletoPix["situacao"],
                                  pagadorNome: painel.cliente.nome,
                                  imovelReferencia:
                                    painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                    "Imóvel Tangará da Serra",
                                  bancoEmissor: "sicredi",
                                };
                                setFaturaBoletoModal(fatura);
                              }}
                            >
                              <FileText size={14} /> Boleto / Pix
                            </button>

                            {c.natureza === "receber" && !["paga", "cancelada"].includes(c.situacao) && (
                              <>
                                <button
                                  type="button"
                                  className="portal-botao secundario"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: "12px",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                    borderColor: "#22c55e",
                                    color: "#15803d",
                                  }}
                                  onClick={() => {
                                    const fatura: FaturaBoletoPix = {
                                      id: c.id,
                                      codigo: `FAT-${c.id.slice(0, 8)}`,
                                      descricao: c.descricao,
                                      competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                      vencimento: c.vencimento,
                                      valorCentavos: c.saldoCentavos || c.valorCentavos,
                                      situacao: c.situacao as FaturaBoletoPix["situacao"],
                                      pagadorNome: painel.cliente.nome,
                                      imovelReferencia:
                                        painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                        "Imóvel Tangará da Serra",
                                      bancoEmissor: "sicredi",
                                    };
                                    setFaturaLembreteModal(fatura);
                                  }}
                                >
                                  <MessageCircle size={14} /> Lembrete Whats
                                </button>

                                <button
                                  type="button"
                                  className="portal-botao"
                                  style={{
                                    padding: "6px 10px",
                                    fontSize: "12px",
                                    backgroundColor: "#059669",
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "4px",
                                  }}
                                  onClick={() => {
                                    const fatura: FaturaBoletoPix = {
                                      id: c.id,
                                      codigo: `FAT-${c.id.slice(0, 8)}`,
                                      descricao: c.descricao,
                                      competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-11",
                                      vencimento: c.vencimento,
                                      valorCentavos: c.saldoCentavos || c.valorCentavos,
                                      situacao: c.situacao as FaturaBoletoPix["situacao"],
                                      pagadorNome: painel.cliente.nome,
                                      imovelReferencia:
                                        painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                        "Imóvel Tangará da Serra",
                                      bancoEmissor: "sicredi",
                                    };
                                    setFaturaBaixaModal(fatura);
                                  }}
                                >
                                  <Check size={14} /> Baixar Whats
                                </button>
                              </>
                            )}

                            {c.situacao === "paga" && (
                              <button
                                type="button"
                                className="portal-botao secundario"
                                style={{
                                  padding: "6px 10px",
                                  fontSize: "12px",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  color: "#059669",
                                  borderColor: "#059669",
                                }}
                                onClick={() => {
                                  const fatura: FaturaBoletoPix = {
                                    id: c.id,
                                    codigo: `FAT-${c.id.slice(0, 8)}`,
                                    descricao: c.descricao,
                                    competencia: c.descricao.match(/\d{4}-\d{2}/)?.[0] || "2026-10",
                                    vencimento: c.vencimento,
                                    valorCentavos: c.valorCentavos,
                                    situacao: "paga",
                                    pagadorNome: painel.cliente.nome,
                                    imovelReferencia:
                                      painel.contratos.find((x) => x.id === c.contratoId)?.titulo ||
                                      "Imóvel Tangará da Serra",
                                  };
                                  setFaturaBaixaModal(fatura);
                                }}
                              >
                                <Check size={14} /> Recibo de Quitação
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
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {!painel.movimentos.length && <Vazio>Seu extrato ainda não possui movimentações.</Vazio>}
              </section>
            )}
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
                    <p>
                      Conteúdo disponibilizado pela equipe. Assinatura eletrônica e anexos serão identificados quando
                      houver integração.
                    </p>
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
                            Correspondente Bancário Oficial · Casa Nova Corban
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
              </section>
            )}
          </>
        )}
      </main>
      <footer className="portal-rodape">
        {site.marca.nome} · <Link to="/privacidade">Privacidade</Link> · <Link to="/">Site da imobiliária</Link>
      </footer>
      {/* Modal Certificado de Crédito Aprovado */}
      {modalCertificado && (
        <CertificadoCreditoImpresso proposta={modalCertificado} aoFechar={() => setModalCertificado(null)} />
      )}

      {/* Modais Integrados de Boleto, Lembrete e Baixa WhatsApp */}
      {faturaBoletoModal && (
        <ModalBoletoPix
          fatura={faturaBoletoModal}
          aoFechar={() => setFaturaBoletoModal(null)}
          aoAbrirBaixa={(fat) => setFaturaBaixaModal(fat)}
        />
      )}
      {faturaLembreteModal && (
        <ModalLembreteCobranca
          fatura={faturaLembreteModal}
          telefoneCliente="65999887766"
          aoFechar={() => setFaturaLembreteModal(null)}
        />
      )}
      {faturaBaixaModal && (
        <ModalBaixaWhatsApp
          fatura={faturaBaixaModal}
          aoFechar={() => setFaturaBaixaModal(null)}
          aoSucessoBaixa={(recibo) => {
            if (painel) {
              setPainel({
                ...painel,
                cobrancas: painel.cobrancas.map((cb) =>
                  cb.id === recibo.cobrancaId ? { ...cb, situacao: "paga" as const, saldoCentavos: 0 } : cb,
                ),
              });
            }
          }}
        />
      )}
    </div>
  );
}
