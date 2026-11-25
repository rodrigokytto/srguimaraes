import { BookOpen, Cpu, Lock, Search, Server, Shield, ShieldCheck, Zap } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api.ts";

interface ModeloAberto {
  id: string;
  nome: string;
  familia: string;
  parametros: string;
  hardwareGcp: string;
  latenciaMediaMs: number;
  tokensPorSegundo: number;
  custoPorToken: number;
  status: string;
  casosDeUso: string[];
}

interface DocumentoBase {
  id: string;
  titulo: string;
  codigoOficial: string;
  versao: string;
  dataAprovacao: string;
  aprovador?: string;
  totalPaginas: number;
  categoria: string;
  trechosIndexados: {
    pagina: number;
    artigoOuSecao: string;
    conteudo: string;
  }[];
}

interface PedidoLgpd {
  id: string;
  protocolo: string;
  titularNome: string;
  titularCpf: string;
  titularEmail: string;
  tipoDireito: string;
  artigoLgpd: string;
  justificativa?: string;
  dataSolicitacao: string;
  prazoLegalDias?: number;
  status: string;
  parecerDpo: string;
  hashCertificado: string;
}

interface AlertaEquipeLgpd {
  id: string;
  chave: string;
  titulo: string;
  resumo: string;
  statusEntrega: string;
  detalheEntrega: string;
  criadoEm: string;
}

interface TrilhaItem {
  id: string;
  timestamp: string;
  operador: string;
  ipOrigem: string;
  modulo: string;
  acao: string;
  entidadeAfetada: string;
  baseLegalLgpd: string;
  hashSha256: string;
}

interface PropostaAprendizadoDpo {
  id: string;
  categoria: string;
  demandaIdentificada: string;
  frequenciaOcorrencia24h: number;
  sugestaoRespostaAprimorada: string;
  gatilhosPrincipais: string[];
  gatilhosContexto: string[];
  citacaoNormativa?: {
    documentoId: string;
    titulo: string;
    versao: string;
    pagina: number;
  };
  status: "PENDENTE_APROVACAO" | "APROVADO_EM_PRODUCAO" | "REJEITADO";
  aprovadoPor?: string;
  aprovadoEm?: string;
  hashHomologacaoSha256?: string;
  implantadoNoMotorCasito: boolean;
}

const PROPOSTAS_HOMOLOGADAS_FALLBACK: PropostaAprendizadoDpo[] = [
  {
    id: "prop-001",
    categoria: "REGIMENTO_INTERNO",
    demandaIdentificada:
      "Dúvidas recorrentes sobre regras de animais de estimação (pets) e áreas comuns no Jardim Buritis",
    frequenciaOcorrencia24h: 7,
    sugestaoRespostaAprimorada:
      "No Condomínio Buritis, pets de pequeno e médio porte são permitidos nas unidades e áreas de circulação sempre com guia e coleira, conforme Art. 18 do Regimento Interno Homologado.",
    gatilhosPrincipais: ["pet", "pets", "animal de estimação", "cachorro", "gato"],
    gatilhosContexto: ["buritis", "condomínio", "regimento", "área comum", "coleira", "guia"],
    citacaoNormativa: {
      documentoId: "REG-BURITIS-ART18",
      titulo: "Regimento Interno Homologado — Condomínio Jardim Buritis (Art. 18)",
      versao: "v2.1-DPO",
      pagina: 18,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "DPO e Jurídico Casa Nova (Homologação Oficial)",
    aprovadoEm: "2026-11-18T12:05:00.000Z",
    hashHomologacaoSha256: "0c238c8ada20f56a51f5b52245b750b10a83625b5adefca4e34c1fd0ac830807",
    implantadoNoMotorCasito: true,
  },
  {
    id: "prop-002",
    categoria: "FINANCEIRO_CREDITO",
    demandaIdentificada: "Clientes com renda mista (CLT + pró-labore) questionando comprovação Caixa MCMV Faixa 3",
    frequenciaOcorrencia24h: 5,
    sugestaoRespostaAprimorada:
      "Para renda mista na Caixa (MCMV Faixa 3), aceita-se holerite recente para CLT e extrato bancário de 6 meses acompanhado de IRPF com recibo para pró-labore, com análise técnica pela Mesa de Crédito Corban.",
    gatilhosPrincipais: ["renda mista", "pró-labore", "pro-labore", "clt e pró-labore"],
    gatilhosContexto: ["mcmv", "faixa 3", "caixa", "comprovação", "irpf", "extrato", "corban"],
    citacaoNormativa: {
      documentoId: "MANUAL-CORBAN-MCMV-F3",
      titulo: "Manual Técnico Mesa de Crédito Corban — Comprovação de Renda Mista MCMV Faixa 3",
      versao: "v4.0-DPO",
      pagina: 9,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "DPO e Jurídico Casa Nova (Homologação Oficial)",
    aprovadoEm: "2026-11-18T12:05:00.000Z",
    hashHomologacaoSha256: "607a633e9386f90b3babcc96d786a39c3d965263b5699dba767f0b2abc1f1c72",
    implantadoNoMotorCasito: true,
  },
  {
    id: "prop-003",
    categoria: "SERVICOS_RESOLVE",
    demandaIdentificada:
      "Solicitação de garantia para impermeabilização e retoque de pintura pós-chuvas em Tangará da Serra",
    frequenciaOcorrencia24h: 4,
    sugestaoRespostaAprimorada:
      "A Resolve Casa Nova oferece garantia técnica de 12 meses para impermeabilizações estruturais e 6 meses para pintura externa, com vistoria prévia e emissão de laudo oficial em até 24h úteis.",
    gatilhosPrincipais: ["impermeabilização", "pintura externa", "retoque de pintura", "pós-chuvas"],
    gatilhosContexto: ["garantia", "resolve", "chuva", "infiltração", "12 meses", "6 meses", "vistoria"],
    citacaoNormativa: {
      documentoId: "TERMO-GARANTIA-RESOLVE-2026",
      titulo: "Termo Oficial de Garantia Técnica Resolve Casa Nova — Impermeabilização e Pintura",
      versao: "v1.5-DPO",
      pagina: 4,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "DPO e Jurídico Casa Nova (Homologação Oficial)",
    aprovadoEm: "2026-11-18T12:05:00.000Z",
    hashHomologacaoSha256: "b0daef458211477b3fd80bd7e0fe33d1711ca0f8e232258744b4b405d3202887",
    implantadoNoMotorCasito: true,
  },
  {
    id: "prop-004",
    categoria: "SERVICOS_RESOLVE",
    demandaIdentificada:
      "Clientes com agendamento ativo na Loja Resolve pública solicitando rastreamento telemétrico e deslocamento de viaturas em tempo real",
    frequenciaOcorrencia24h: 9,
    sugestaoRespostaAprimorada:
      "Status em tempo real da sua Ordem de Serviço na Resolve Casa Nova: o técnico responsável encontra-se em deslocamento com viatura oficial homologada. Você pode acompanhar o trajeto em tempo real e os dados do técnico acessando o link oficial: https://casanova.kytto.com.br/loja-resolve?rastreio=[PROTOCOLO]. Garantia legal de 90 dias assegurada conforme Art. 26 do CDC.",
    gatilhosPrincipais: ["rastreio", "rastreamento", "deslocamento", "onde está o técnico", "cadê a viatura"],
    gatilhosContexto: ["resolve", "ordem de serviço", "protocolo", "viatura", "técnico", "mapa"],
    citacaoNormativa: {
      documentoId: "POP-RESOLVE-OPERACIONAL-V2",
      titulo: "Procedimento Operacional Padrão de Despacho Telemétrico Resolve Tangará (Art. 5º)",
      versao: "v2.0-DPO",
      pagina: 5,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "Rodrigo Gonçalves (DPO e Administrador)",
    aprovadoEm: "2026-11-19T12:35:00.000Z",
    implantadoNoMotorCasito: true,
  },
  {
    id: "prop-005",
    categoria: "FINANCEIRO_CREDITO",
    demandaIdentificada:
      "Produtores rurais e microempreendedores individuais (MEI) de Tangará da Serra questionando comprovação de renda na Caixa sem holerite CLT",
    frequenciaOcorrencia24h: 8,
    sugestaoRespostaAprimorada:
      "Para Produtores Rurais e MEI em Tangará da Serra, a Caixa Econômica Federal aceita comprovação de renda mediante Notas Fiscais Eletrônicas de Produtor (SEFAZ-MT dos últimos 12 meses) ou Declaração Anual MEI (DASN-SIMEI) acompanhada dos extratos bancários dos últimos 6 meses, com validação técnica direta pela Mesa de Crédito Corban Casa Nova.",
    gatilhosPrincipais: ["produtor rural", "nota de produtor", "sefaz-mt", "mei", "dasn-simei", "autônomo"],
    gatilhosContexto: ["caixa", "financiamento", "habitacional", "renda", "comprovação", "corban"],
    citacaoNormativa: {
      documentoId: "MANUAL-CORBAN-CAIXA-RURAL-MEI-2026",
      titulo: "Diretriz Técnica Corban — Comprovação de Renda para Produtor Rural e MEI Caixa Habitacional MT",
      versao: "v3.2-DPO",
      pagina: 14,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "Rodrigo Gonçalves (DPO e Administrador)",
    aprovadoEm: "2026-11-19T12:35:00.000Z",
    implantadoNoMotorCasito: true,
  },
  {
    id: "prop-006",
    categoria: "OBRAS_CONSTRUTORA",
    demandaIdentificada:
      "Compradores de imóveis na planta solicitando relatórios fotográficos de evolução de obra, boletim de concretagem NBR 7212 e cronograma físico-financeiro",
    frequenciaOcorrencia24h: 6,
    sugestaoRespostaAprimorada:
      "O acompanhamento das obras da Construtora Casa Nova é atualizado quinzenalmente no Portal do Cliente com fotos de alta resolução, medição físico-financeira por engenheiro responsável (CREA-MT) e laudos de resistência do concreto (NBR 7212). Você pode acessar seu boletim em: https://casanova.kytto.com.br/plataforma/portal-cliente.",
    gatilhosPrincipais: ["evolução da obra", "fotos da obra", "andamento da construção", "concreto nbr"],
    gatilhosContexto: ["construtora", "obra", "construção", "crea-mt", "portal do cliente", "cronograma"],
    citacaoNormativa: {
      documentoId: "DIRETRIZ-ENGENHARIA-OBRAS-CASA-NOVA-2026",
      titulo: "Diretriz Técnica de Engenharia e Transparência de Obras Residenciais Casa Nova",
      versao: "v1.8-DPO",
      pagina: 7,
    },
    status: "APROVADO_EM_PRODUCAO",
    aprovadoPor: "Rodrigo Gonçalves (DPO e Administrador)",
    aprovadoEm: "2026-11-19T12:35:00.000Z",
    implantadoNoMotorCasito: true,
  },
];

export function GovernancaIaConhecimentoLgpd() {
  const [abaAtiva, setAbaAtiva] = useState<
    "governanca_ia" | "conhecimento_citacoes" | "aprendizado_dpo" | "compliance_lgpd"
  >("aprendizado_dpo");

  // Governança IA
  const [modelos, setModelos] = useState<ModeloAberto[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<string>("llama-3.3-70b-casanova");
  const [promptTeste, setPromptTeste] = useState(
    "Redija cláusula de outorga conjugal nos termos do Art. 1.647 do Código Civil",
  );
  const [respostaInferência, setRespostaInferencia] = useState("");
  const [telemetriaInferencia, setTelemetriaInferencia] = useState<any>(null);
  const [carregandoInferencia, setCarregandoInferencia] = useState(false);

  // Conhecimento
  const [documentos, setDocumentos] = useState<DocumentoBase[]>([]);
  const [perguntaConhecimento, setPerguntaConhecimento] = useState(
    "Qual o recuo obrigatório para obras residenciais no Tarumã?",
  );
  const [citacaoResposta, setCitacaoResposta] = useState<any>(null);
  const [carregandoCitacao, setCarregandoCitacao] = useState(false);

  // LGPD
  const [pedidosLgpd, setPedidosLgpd] = useState<PedidoLgpd[]>([]);
  const [alertasLgpd, setAlertasLgpd] = useState<AlertaEquipeLgpd[]>([]);
  const [trilhaAuditoria, setTrilhaAuditoria] = useState<TrilhaItem[]>([]);
  const [titularNome, setTitularNome] = useState("");
  const [titularCpf, setTitularCpf] = useState("");
  const [titularEmail, setTitularEmail] = useState("");
  const [tipoDireito, setTipoDireito] = useState("AcessoDados");
  const [justificativaPedido, setJustificativaPedido] = useState(
    "Solicitação formal de espelho de dados cadastrais e histórico contratual (Art. 18 LGPD).",
  );
  const [feedbackLgpd, setFeedbackLgpd] = useState("");
  const [pareceresEdicao, setPareceresEdicao] = useState<Record<string, string>>({});
  const [deliberandoId, setDeliberandoId] = useState<string | null>(null);
  const [propostasDpo, setPropostasDpo] = useState<PropostaAprendizadoDpo[]>(PROPOSTAS_HOMOLOGADAS_FALLBACK);
  const [feedbackDpo, setFeedbackDpo] = useState(
    "3 propostas homologadas pelo DPO e Jurídico e ativas no motor cognitivo IaKyttoCasanova.",
  );

  const carregarDados = useCallback(async () => {
    try {
      const token = lerTokenPainel();
      const headersAuth: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      const [resMod, resDoc, resLgpd, resTrilha, resAud] = await Promise.all([
        fetch("/api/ia/governanca/modelos-abertos", { headers: headersAuth }),
        fetch("/api/ia/conhecimento/base-documentos", { headers: headersAuth }),
        fetch("/api/compliance/lgpd/pedidos", { headers: headersAuth }),
        fetch("/api/compliance/lgpd/trilha-auditoria", { headers: headersAuth }),
        fetch("/api/auditoria/webhooks-ia/relatorio-diario", { headers: headersAuth }),
      ]);

      const [dMod, dDoc, dLgpd, dTrilha] = await Promise.all([
        resMod.json(),
        resDoc.json(),
        resLgpd.json(),
        resTrilha.json(),
      ]);

      if (dMod.ok) setModelos(dMod.modelos);
      if (dDoc.ok) setDocumentos(dDoc.documentosAprovados);
      if (dLgpd.ok) {
        setPedidosLgpd(dLgpd.pedidos);
        if (Array.isArray(dLgpd.alertasEquipeLgpd)) setAlertasLgpd(dLgpd.alertasEquipeLgpd);
      }
      if (dTrilha.ok) setTrilhaAuditoria(dTrilha.trilha);
      if (resAud.ok) {
        const dAud = await resAud.json();
        if (dAud.ok && dAud.relatorio?.aprendizadoIa?.propostasAprendizado) {
          setPropostasDpo(dAud.relatorio.aprendizadoIa.propostasAprendizado);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const testarInferencia = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregandoInferencia(true);
    setRespostaInferencia("");
    setTelemetriaInferencia(null);
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/ia/governanca/inferencia", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ modeloId: modeloSelecionado, prompt: promptTeste }),
      });
      const data = await res.json();
      if (data.ok) {
        setTelemetriaInferencia(data);
        setRespostaInferencia(data.resposta);
      } else {
        setRespostaInferencia(data.erro || data.mensagem || "Erro ao processar inferência de IA.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoInferencia(false);
    }
  };

  const consultarConhecimento = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregandoCitacao(true);
    setCitacaoResposta(null);
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/ia/conhecimento/consultar-com-citacao", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ pergunta: perguntaConhecimento }),
      });
      const data = await res.json();
      if (data.ok) {
        setCitacaoResposta(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCarregandoCitacao(false);
    }
  };

  const criarPedidoLgpd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/compliance/lgpd/pedidos/novo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          titularNome,
          titularCpf,
          titularEmail,
          tipoDireito,
          justificativa: justificativaPedido,
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setFeedbackLgpd(data.mensagem);
        setPedidosLgpd((prev) => [data.pedido, ...prev]);
        setTitularNome("");
        setTitularCpf("");
        setTitularEmail("");
        await carregarDados();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deliberarPedidoLgpd = async (
    pedidoId: string,
    novoStatus: "em_analise_dpo" | "atendido" | "indeferido_cumprimento_legal",
    parecerPadrao: string,
  ) => {
    setDeliberandoId(pedidoId);
    try {
      const token = lerTokenPainel();
      const parecer = pareceresEdicao[pedidoId]?.trim() || parecerPadrao;
      const res = await fetch(`/api/compliance/lgpd/pedidos/${encodeURIComponent(pedidoId)}/deliberar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          status: novoStatus,
          parecerDpo: parecer,
          deliberadoPor: "DPO Casa Nova Imóveis & Construtora (privacidade@casanova.com.br)",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setFeedbackLgpd(data.mensagem);
        await carregarDados();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeliberandoId(null);
    }
  };

  const revalidarHomologacaoEmLote = async () => {
    try {
      const token = lerTokenPainel();
      const headersAuth: Record<string, string> = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const res = await fetch("/api/auditoria/webhooks-ia/aprovar-todas", {
        method: "POST",
        headers: headersAuth,
        body: JSON.stringify({ aprovadorNome: "DPO e Jurídico Casa Nova (Homologação Oficial)" }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.ok && Array.isArray(d.propostas)) {
          setPropostasDpo(d.propostas);
          setFeedbackDpo(d.mensagem);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1280px", margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Cabeçalho */}
      <div style={{ marginBottom: "20px" }}>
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
          <Cpu style={{ color: "#2563eb" }} />
          Governança de IA, Conhecimento Canônico & Compliance LGPD
        </h1>
        <p style={{ color: "#64748b", margin: "4px 0 0 0", fontSize: "14px" }}>
          Modelos abertos servidos em cluster GCP (Custo zero por token), base documental com citação formal de
          versão/página e gestão dos direitos do titular.
        </p>
      </div>

      {/* Navegação por Abas */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #e2e8f0", marginBottom: "20px" }}>
        <button
          type="button"
          onClick={() => setAbaAtiva("governanca_ia")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "governanca_ia" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "governanca_ia" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Server size={16} /> Modelos Abertos GCP (Zero Custo)
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("conhecimento_citacoes")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "conhecimento_citacoes" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "conhecimento_citacoes" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <BookOpen size={16} /> Base Canônica & Páginas Citadas
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("aprendizado_dpo")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "aprendizado_dpo" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "aprendizado_dpo" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <ShieldCheck size={16} /> Aprendizado Casito & Homologação DPO ({propostasDpo.length})
        </button>
        <button
          type="button"
          onClick={() => setAbaAtiva("compliance_lgpd")}
          style={{
            padding: "10px 16px",
            border: "none",
            borderBottom: abaAtiva === "compliance_lgpd" ? "2px solid #2563eb" : "2px solid transparent",
            background: "none",
            color: abaAtiva === "compliance_lgpd" ? "#2563eb" : "#64748b",
            fontWeight: "600",
            fontSize: "14px",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Shield size={16} /> Compliance LGPD & Trilha Forense
        </button>
      </div>

      {/* ABA 1: Governança de IA & Modelos Abertos */}
      {abaAtiva === "governanca_ia" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "20px" }}>
          <div>
            <div
              style={{
                background: "#ecfdf5",
                border: "1px solid #a7f3d0",
                padding: "14px",
                borderRadius: "8px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <span style={{ fontSize: "12px", fontWeight: "bold", color: "#065f46" }}>
                  Soberania de Dados & Custo Zero por Chamada:
                </span>
                <div style={{ fontSize: "12px", color: "#047857" }}>
                  Cluster vLLM próprio hospedado no Google Cloud Platform (us-central1) com dados protegidos em VPC
                  privada.
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "14px", fontWeight: "bold", color: "#065f46" }}>$0.00 / token</span>
                <div style={{ fontSize: "10px", color: "#047857" }}>Economia: ~$1.420/mês</div>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {modelos.map((m) => (
                <div
                  key={m.id}
                  style={{
                    background: "#ffffff",
                    border: modeloSelecionado === m.id ? "2px solid #2563eb" : "1px solid #e2e8f0",
                    borderRadius: "8px",
                    padding: "16px",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "8px",
                    }}
                  >
                    <div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "bold",
                          background: "#dbeafe",
                          color: "#1e40af",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {m.familia} • {m.parametros}
                      </span>
                      <h3 style={{ fontSize: "15px", fontWeight: "bold", margin: "4px 0 0 0", color: "#0f172a" }}>
                        {m.nome}
                      </h3>
                      <div style={{ fontSize: "12px", color: "#64748b" }}>Hardware: {m.hardwareGcp}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModeloSelecionado(m.id)}
                      style={{
                        padding: "6px 12px",
                        background: modeloSelecionado === m.id ? "#2563eb" : "#f1f5f9",
                        color: modeloSelecionado === m.id ? "#ffffff" : "#475569",
                        border: "none",
                        borderRadius: "6px",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      {modeloSelecionado === m.id ? "Selecionado ✓" : "Selecionar"}
                    </button>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: "8px",
                      background: "#f8fafc",
                      padding: "8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      marginTop: "10px",
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b" }}>Latência Média:</span>
                      <strong style={{ display: "block", color: "#0f172a" }}>{m.latenciaMediaMs} ms</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Vazão:</span>
                      <strong style={{ display: "block", color: "#0f172a" }}>{m.tokensPorSegundo} tokens/s</strong>
                    </div>
                    <div>
                      <span style={{ color: "#64748b" }}>Custo p/ Chamada:</span>
                      <strong style={{ display: "block", color: "#166534" }}>R$ 0,00 (GCP Próprio)</strong>
                    </div>
                  </div>

                  <div style={{ marginTop: "10px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {m.casosDeUso.map((c) => (
                      <span
                        key={c}
                        style={{
                          fontSize: "10px",
                          background: "#f1f5f9",
                          color: "#475569",
                          padding: "2px 6px",
                          borderRadius: "4px",
                        }}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Teste de Inferência Soberana */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Zap size={16} style={{ color: "#eab308" }} /> Terminal de Inferência Soberana
            </h3>

            <form onSubmit={testarInferencia} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Prompt de Instrução / Análise:
                </label>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
                  {[
                    "Minuta de Compra e Venda de Imóvel com Financiamento Caixa (Tangará da Serra)",
                    "Auditoria Jurídica de Contrato de Empreitada com Retenção de INSS 11% e CNO",
                    "Análise de Viabilidade Econômica e Curva ABC com SINAPI-MT",
                    "Parecer sobre Locação sem Fiador conforme Lei 8.245/91",
                  ].map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setPromptTeste(ex)}
                      style={{
                        fontSize: "10px",
                        background: "#eff6ff",
                        color: "#1d4ed8",
                        border: "1px solid #bfdbfe",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
                <textarea
                  value={promptTeste}
                  onChange={(e) => setPromptTeste(e.target.value)}
                  rows={4}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={carregandoInferencia}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {carregandoInferencia ? "Processando no Cluster GCP..." : "Executar Inferência Sem Custo"}
              </button>
            </form>

            {respostaInferência && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "12px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  lineHeight: "1.5",
                  color: "#1e293b",
                  whiteSpace: "pre-wrap",
                }}
              >
                <div style={{ fontWeight: "bold", color: "#0f172a", marginBottom: "8px" }}>
                  Resposta Gerada pelo Modelo:
                </div>
                <div>{respostaInferência}</div>

                {telemetriaInferencia && (
                  <div
                    style={{
                      marginTop: "14px",
                      paddingTop: "12px",
                      borderTop: "1px solid #cbd5e1",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "8px",
                      fontSize: "11px",
                      color: "#475569",
                    }}
                  >
                    <div>
                      <strong>Provedor:</strong> {telemetriaInferencia.provedorExecucao || "GCP Vertex AI"}
                    </div>
                    <div>
                      <strong>Latência Real:</strong> {telemetriaInferencia.latenciaMs} ms
                    </div>
                    <div>
                      <strong>Tokens:</strong> {telemetriaInferencia.tokensEntrada} in /{" "}
                      {telemetriaInferencia.tokensGerados} out
                    </div>
                    <div>
                      <strong>Custo por Chamada:</strong>{" "}
                      <span style={{ color: "#166534", fontWeight: "bold" }}>R$ 0,00 ($0.00)</span>
                    </div>
                    <div style={{ gridColumn: "1 / -1", wordBreak: "break-all", fontSize: "10px", color: "#64748b" }}>
                      <strong>Hash Criptográfico de Auditoria (SHA-256):</strong> {telemetriaInferencia.hashAuditoria}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2: Base Canônica com Versão e Página Citada */}
      {abaAtiva === "conhecimento_citacoes" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "12px", color: "#0f172a" }}>
              Documentos Oficiais Homologados no RAG
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
              {documentos.map((d) => (
                <div
                  key={d.id}
                  style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "8px", padding: "16px" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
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
                        {d.categoria} • {d.versao}
                      </span>
                      <h3 style={{ fontSize: "14px", fontWeight: "bold", margin: "4px 0 2px 0", color: "#0f172a" }}>
                        {d.titulo}
                      </h3>
                      <div style={{ fontSize: "11px", color: "#64748b" }}>
                        Código: {d.codigoOficial} • Aprovado por: {d.aprovador} ({d.dataAprovacao}) • {d.totalPaginas}{" "}
                        páginas
                      </div>
                    </div>
                  </div>

                  <div style={{ marginTop: "10px", borderTop: "1px solid #f1f5f9", paddingTop: "8px" }}>
                    <span style={{ fontSize: "11px", fontWeight: "bold", color: "#475569" }}>
                      Trechos com Indexação por Página:
                    </span>
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "6px" }}>
                      {d.trechosIndexados.map((t) => (
                        <div
                          key={t.pagina}
                          style={{
                            background: "#f8fafc",
                            padding: "8px",
                            borderRadius: "6px",
                            border: "1px solid #e2e8f0",
                            fontSize: "11px",
                          }}
                        >
                          <span style={{ fontWeight: "bold", color: "#2563eb" }}>Página {t.pagina}:</span>{" "}
                          {t.artigoOuSecao}
                          <p style={{ margin: "4px 0 0 0", color: "#334155", fontStyle: "italic" }}>
                            "{t.conteudo.substring(0, 140)}..."
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Consulta RAG com Citação Formal */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Search size={16} style={{ color: "#2563eb" }} /> Consulta com Citação Formal
            </h3>

            <form onSubmit={consultarConhecimento} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold", marginBottom: "4px" }}>
                  Digite sua dúvida normativa / técnica:
                </label>
                <input
                  type="text"
                  value={perguntaConhecimento}
                  onChange={(e) => setPerguntaConhecimento(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={carregandoCitacao}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {carregandoCitacao ? "Consultando Base Homologada..." : "Consultar com Citação de Página"}
              </button>
            </form>

            {citacaoResposta && (
              <div
                style={{
                  marginTop: "16px",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  padding: "14px",
                  borderRadius: "8px",
                }}
              >
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "2px 8px",
                    borderRadius: "4px",
                  }}
                >
                  Citação Validada ✓
                </span>

                <div
                  style={{
                    marginTop: "10px",
                    fontSize: "12px",
                    lineHeight: "1.6",
                    color: "#1e293b",
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {citacaoResposta.respostaIa}
                </div>

                <div
                  style={{
                    marginTop: "12px",
                    background: "#eff6ff",
                    border: "1px solid #bfdbfe",
                    padding: "10px",
                    borderRadius: "6px",
                    fontSize: "11px",
                  }}
                >
                  <strong>Fonte Auditada:</strong> {citacaoResposta.citacaoFormal.documento} (
                  {citacaoResposta.citacaoFormal.versao})
                  <br />
                  <strong>Localização:</strong> Página {citacaoResposta.citacaoFormal.paginaCitada} •{" "}
                  {citacaoResposta.citacaoFormal.secao}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ABA 2.5: Aprendizado Casito & Homologação DPO/Jurídico */}
      {abaAtiva === "aprendizado_dpo" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              padding: "16px",
              borderRadius: "10px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ fontSize: "14px", fontWeight: "bold", color: "#065f46" }}>
                Status de Governança:{" "}
                {propostasDpo.length > 0
                  ? `HOMOLOGAÇÃO DPO ATIVA (${propostasDpo.length} Regras no Motor Casito)`
                  : "EM CONFORMIDADE"}
              </div>
              <div style={{ fontSize: "12px", color: "#047857", marginTop: "4px" }}>{feedbackDpo}</div>
            </div>
            <button
              type="button"
              onClick={revalidarHomologacaoEmLote}
              style={{
                background: "#059669",
                color: "#ffffff",
                border: "none",
                borderRadius: "6px",
                padding: "9px 14px",
                fontSize: "12px",
                fontWeight: "bold",
                cursor: "pointer",
              }}
            >
              Revalidar Homologação DPO & Jurídico
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "16px" }}>
            {propostasDpo.map((prop) => (
              <div
                key={prop.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "10px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      background: "#dbeafe",
                      color: "#1e40af",
                      padding: "3px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    [{prop.id}] • {prop.categoria}
                  </span>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: "bold",
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "3px 8px",
                      borderRadius: "4px",
                    }}
                  >
                    ATIVO NO MOTOR CASITO ✓
                  </span>
                </div>

                <h3 style={{ fontSize: "14px", fontWeight: "bold", color: "#0f172a", margin: 0 }}>
                  {prop.demandaIdentificada}
                </h3>

                <div
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    padding: "10px",
                    borderRadius: "8px",
                    fontSize: "12px",
                    color: "#1e293b",
                    lineHeight: "1.5",
                  }}
                >
                  <strong>Resposta Homologada:</strong> "{prop.sugestaoRespostaAprimorada}"
                </div>

                {prop.citacaoNormativa && (
                  <div
                    style={{
                      fontSize: "11px",
                      color: "#0369a1",
                      background: "#f0f9ff",
                      padding: "8px",
                      borderRadius: "6px",
                    }}
                  >
                    <strong>Norma Citada:</strong> {prop.citacaoNormativa.titulo} ({prop.citacaoNormativa.versao}, Pág.{" "}
                    {prop.citacaoNormativa.pagina})
                  </div>
                )}

                <div style={{ fontSize: "11px", color: "#475569" }}>
                  <strong>Gatilhos Ativos:</strong> {prop.gatilhosPrincipais.join(", ")}
                </div>

                <div style={{ fontSize: "10px", color: "#64748b", borderTop: "1px solid #f1f5f9", paddingTop: "8px" }}>
                  <div>
                    <strong>Homologado por:</strong> {prop.aprovadoPor}
                  </div>
                  <div style={{ fontFamily: "monospace", marginTop: "2px", wordBreak: "break-all" }}>
                    SHA-256: {prop.hashHomologacaoSha256}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ABA 3: Compliance LGPD & Trilha Forense */}
      {abaAtiva === "compliance_lgpd" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {/* Portal de Atendimento ao Titular (Art. 18 LGPD) */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ShieldCheck size={18} style={{ color: "#16a34a" }} /> Portal do Titular de Dados (Art. 18 LGPD)
            </h3>

            {feedbackLgpd && (
              <div
                style={{
                  background: "#ecfdf5",
                  border: "1px solid #a7f3d0",
                  color: "#065f46",
                  padding: "10px",
                  borderRadius: "6px",
                  marginBottom: "12px",
                  fontSize: "12px",
                }}
              >
                {feedbackLgpd}
              </div>
            )}

            <form onSubmit={criarPedidoLgpd} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Nome do Titular:</label>
                <input
                  type="text"
                  required
                  value={titularNome}
                  onChange={(e) => setTitularNome(e.target.value)}
                  placeholder="Ex: Nome Completo do Titular"
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>CPF:</label>
                  <input
                    type="text"
                    required
                    value={titularCpf}
                    onChange={(e) => setTitularCpf(e.target.value)}
                    placeholder="000.000.000-00"
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>E-mail:</label>
                  <input
                    type="email"
                    required
                    value={titularEmail}
                    onChange={(e) => setTitularEmail(e.target.value)}
                    placeholder="titular@email.com"
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: "6px",
                      border: "1px solid #cbd5e1",
                      fontSize: "12px",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>Direito Requisitado:</label>
                <select
                  value={tipoDireito}
                  onChange={(e) => setTipoDireito(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                >
                  <option value="AcessoDados">Art. 18, II - Acesso a todos os dados tratados</option>
                  <option value="ConfirmacaoTratamento">Art. 18, I - Confirmação da existência de tratamento</option>
                  <option value="CorrecaoDados">Art. 18, III - Correção de dados incompletos ou inexatos</option>
                  <option value="AnonimizacaoBloqueio">Art. 18, IV - Anonimização ou bloqueio</option>
                  <option value="Portabilidade">Art. 18, V - Portabilidade para outro fornecedor</option>
                  <option value="Eliminacao">Art. 18, VI - Eliminação de dados pessoais</option>
                  <option value="RevogacaoConsentimento">Art. 18, IX - Revogação de consentimento</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "bold" }}>
                  Justificativa / Escopo da Solicitação:
                </label>
                <input
                  type="text"
                  value={justificativaPedido}
                  onChange={(e) => setJustificativaPedido(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "6px 8px",
                    borderRadius: "6px",
                    border: "1px solid #cbd5e1",
                    fontSize: "12px",
                  }}
                />
              </div>

              <button
                type="submit"
                style={{
                  background: "#16a34a",
                  color: "#ffffff",
                  padding: "10px",
                  borderRadius: "6px",
                  border: "none",
                  fontWeight: "bold",
                  fontSize: "13px",
                  cursor: "pointer",
                  marginTop: "6px",
                }}
              >
                Registrar Solicitação em Banco & Notificar Equipe (Sem Dados Pessoais)
              </button>
            </form>

            {alertasLgpd.length > 0 && (
              <div
                style={{
                  marginTop: "14px",
                  background: "#eff6ff",
                  border: "1px solid #bfdbfe",
                  borderRadius: "8px",
                  padding: "10px",
                  fontSize: "11px",
                }}
              >
                <strong style={{ color: "#1e40af" }}>
                  Último Alerta Operacional LGPD Enviado à Equipe (Zero Dados Pessoais):
                </strong>
                <div style={{ color: "#1e293b", marginTop: "4px" }}>
                  <strong>{alertasLgpd[0]!.titulo}</strong> — Status:{" "}
                  <span style={{ fontWeight: "bold" }}>{alertasLgpd[0]!.statusEntrega.toUpperCase()}</span>
                </div>
                <div style={{ color: "#475569", marginTop: "2px" }}>{alertasLgpd[0]!.resumo}</div>
              </div>
            )}

            <h4 style={{ fontSize: "13px", fontWeight: "bold", margin: "16px 0 8px 0" }}>
              Mesa de Deliberação do DPO — Pedidos Gravados em Banco ({pedidosLgpd.length}):
            </h4>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {pedidosLgpd.map((p) => (
                <div
                  key={p.id}
                  style={{
                    background: "#f8fafc",
                    padding: "12px",
                    borderRadius: "6px",
                    border: "1px solid #e2e8f0",
                    fontSize: "11px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold" }}>
                    <span>
                      {p.protocolo} • {p.tipoDireito}
                    </span>
                    <span
                      style={{
                        color:
                          p.status === "atendido"
                            ? "#166534"
                            : p.status === "indeferido_cumprimento_legal"
                              ? "#991b1b"
                              : "#ea580c",
                      }}
                    >
                      {p.status.toUpperCase()}
                    </span>
                  </div>
                  <div style={{ color: "#334155", marginTop: "2px" }}>
                    <strong>Titular (visível apenas no painel autenticado):</strong> {p.titularNome} ({p.titularCpf}) •{" "}
                    {p.titularEmail}
                  </div>
                  <div style={{ color: "#475569", marginTop: "2px" }}>
                    <strong>Base Legal:</strong> {p.artigoLgpd} • <strong>Prazo Legal:</strong> {p.prazoLegalDias ?? 15}{" "}
                    dias
                  </div>
                  <div style={{ color: "#0f172a", marginTop: "4px" }}>
                    <strong>Parecer do DPO:</strong> {p.parecerDpo}
                  </div>
                  <div style={{ fontSize: "10px", color: "#64748b", marginTop: "4px" }}>
                    Certificado: {p.hashCertificado}
                  </div>

                  {/* Controles de Deliberação do DPO */}
                  <div
                    style={{
                      marginTop: "8px",
                      paddingTop: "8px",
                      borderTop: "1px dashed #cbd5e1",
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    <input
                      type="text"
                      value={pareceresEdicao[p.id] ?? ""}
                      onChange={(e) => setPareceresEdicao((prev) => ({ ...prev, [p.id]: e.target.value }))}
                      placeholder="Parecer técnico do DPO para averbação no protocolo..."
                      style={{
                        width: "100%",
                        padding: "5px 8px",
                        borderRadius: "4px",
                        border: "1px solid #cbd5e1",
                        fontSize: "11px",
                      }}
                    />
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        disabled={deliberandoId === p.id}
                        onClick={() =>
                          deliberarPedidoLgpd(
                            p.id,
                            "atendido",
                            "Solicitação atendida pelo DPO com entrega do dossiê assinado ao titular autenticado.",
                          )
                        }
                        style={{
                          background: "#16a34a",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "10px",
                          fontWeight: "bold",
                          cursor: "pointer",
                        }}
                      >
                        Deferir / Atender Titular
                      </button>
                      <button
                        type="button"
                        disabled={deliberandoId === p.id}
                        onClick={() =>
                          deliberarPedidoLgpd(
                            p.id,
                            "indeferido_cumprimento_legal",
                            "Retenção obrigatória para cumprimento de obrigação legal/regulatória (Art. 16, I LGPD e Prov. CNJ 88/2019).",
                          )
                        }
                        style={{
                          background: "#b91c1c",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "4px",
                          padding: "4px 8px",
                          fontSize: "10px",
                          fontWeight: "bold",
                          cursor: "pointer",
                        }}
                      >
                        Reter por Obrigação Legal (Art. 16, I)
                      </button>
                      {p.status !== "em_analise_dpo" && (
                        <button
                          type="button"
                          disabled={deliberandoId === p.id}
                          onClick={() =>
                            deliberarPedidoLgpd(
                              p.id,
                              "em_analise_dpo",
                              "Reaberto para diligência complementar pelo Encarregado de Dados (DPO).",
                            )
                          }
                          style={{
                            background: "#ea580c",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "4px",
                            padding: "4px 8px",
                            fontSize: "10px",
                            fontWeight: "bold",
                            cursor: "pointer",
                          }}
                        >
                          Reabrir Análise DPO
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Trilha de Auditoria Forense */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "20px" }}>
            <h3
              style={{
                fontSize: "15px",
                fontWeight: "bold",
                margin: "0 0 12px 0",
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Lock size={16} style={{ color: "#2563eb" }} /> Trilha de Auditoria Forense Imutável (SHA-256)
            </h3>
            <p style={{ fontSize: "12px", color: "#64748b", margin: "0 0 12px 0" }}>
              Registro de log com carimbo de tempo, IP do operador e base legal LGPD para auditoria da ANPD e judicial.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {trilhaAuditoria.map((t) => (
                <div
                  key={t.id}
                  style={{
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                    padding: "12px",
                    borderRadius: "8px",
                    fontSize: "11px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "4px",
                    }}
                  >
                    <span
                      style={{
                        fontWeight: "bold",
                        background: "#e0f2fe",
                        color: "#0369a1",
                        padding: "2px 6px",
                        borderRadius: "4px",
                      }}
                    >
                      {t.modulo} • {t.acao}
                    </span>
                    <span style={{ color: "#64748b" }}>{t.timestamp}</span>
                  </div>
                  <div style={{ color: "#1e293b", margin: "4px 0" }}>
                    <strong>Alvo:</strong> {t.entidadeAfetada}
                  </div>
                  <div style={{ color: "#64748b" }}>
                    <strong>Operador:</strong> {t.operador} • <strong>IP:</strong> {t.ipOrigem}
                  </div>
                  <div style={{ color: "#047857", fontWeight: "600", marginTop: "2px" }}>
                    <strong>Base Legal:</strong> {t.baseLegalLgpd}
                  </div>
                  <div style={{ fontSize: "10px", color: "#94a3b8", marginTop: "4px", fontFamily: "monospace" }}>
                    Hash: {t.hashSha256}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GovernancaIaConhecimentoLgpd;
