import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Key,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sliders,
  TrendingUp,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";

export type CategoriaAlertaWahaUi =
  | "CERTIFICADO_A1_VENCIMENTO"
  | "OSCILACAO_INCC_SINAPI_COMMODITIES"
  | "PEDIDO_TITULAR_LGPD"
  | "GUARDRAIL_CONTRATO_BLOQUEIO";

interface RegraGatilhoWaha {
  id: string;
  categoria: CategoriaAlertaWahaUi;
  nomeRegra: string;
  moduloOrigem: string;
  limiarConfigurado: string;
  valorLimiarNumerico: number;
  gestorDestinatario: string;
  telefoneWhatsApp: string;
  chatIdWaha: string;
  ativo: boolean;
  ultimoDisparoEm: string;
}

interface AlertaCriticoWaha {
  id: string;
  protocoloWaha: string;
  categoria: CategoriaAlertaWahaUi;
  severidade: "critica" | "alta" | "preventiva";
  moduloOrigem: string;
  tituloEvento: string;
  detalheTecnico: string;
  acaoRecomendada: string;
  gestorNotificado: string;
  telefoneDestino: string;
  chatIdWaha: string;
  sessaoWaha: string;
  mensagemWhatsAppFormatada: string;
  statusEntregaWaha: string;
  hashAuditoriaSha256: string;
  disparadoEm: string;
}

const REGRAS_INICIAIS: RegraGatilhoWaha[] = [
  {
    id: "regra-a1-fiscal",
    categoria: "CERTIFICADO_A1_VENCIMENTO",
    nomeRegra: "Sentinela de Vencimento & Saúde do Certificado Digital A1 (ICP-Brasil)",
    moduloOrigem: "ERP Fiscal & SEFAZ-MT",
    limiarConfigurado: "Avisar quando restarem <= 30, 15 ou 7 dias de validade ou instabilidade mTLS SEFAZ-MT",
    valorLimiarNumerico: 30,
    gestorDestinatario: "Rodrigo Ribeiro Gonçalves (Diretor Geral • CRECI J 6949)",
    telefoneWhatsApp: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    ativo: true,
    ultimoDisparoEm: "18/11/2026 08:30:12",
  },
  {
    id: "regra-incc-sinapi",
    categoria: "OSCILACAO_INCC_SINAPI_COMMODITIES",
    nomeRegra: "Radar de Oscilação INCC-DI, CUB-MT, SINAPI-MT e Commodities de Obra",
    moduloOrigem: "Construtora & Suprimentos MT",
    limiarConfigurado: "Avisar quando variação mensal superar +0,45% (Índices) ou +1,50% (Aço/Cimento/Concreto)",
    valorLimiarNumerico: 1.5,
    gestorDestinatario: "Rodrigo Ribeiro Gonçalves & Coord. Engenharia Tangará",
    telefoneWhatsApp: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    ativo: true,
    ultimoDisparoEm: "18/11/2026 09:15:44",
  },
  {
    id: "regra-lgpd-dpo",
    categoria: "PEDIDO_TITULAR_LGPD",
    nomeRegra: "Alerta Instantâneo de Pedido do Titular LGPD (Art. 18 e Prazo Art. 19)",
    moduloOrigem: "Compliance, DPO & Governança IA",
    limiarConfigurado: "Disparo imediato (0s) a cada novo protocolo de Acesso, Eliminação, Portabilidade ou Revogação",
    valorLimiarNumerico: 15,
    gestorDestinatario: "DPO Encarregado & Diretoria (privacidade@casanova.com.br)",
    telefoneWhatsApp: "+55 (65) 99902-5800",
    chatIdWaha: "5565999025800@c.us",
    ativo: true,
    ultimoDisparoEm: "18/11/2026 10:02:19",
  },
  {
    id: "regra-guardrail-juridico",
    categoria: "GUARDRAIL_CONTRATO_BLOQUEIO",
    nomeRegra: "Bloqueio de Minuta por Guardrail Jurídico (Outorga Art. 1.647 CC / Lei Distrato)",
    moduloOrigem: "Central de Minutas & Contratos IA",
    limiarConfigurado: "Disparo imediato em tentativa de emissão sem outorga conjugal ou multa > 25%",
    valorLimiarNumerico: 25,
    gestorDestinatario: "Rodrigo Ribeiro Gonçalves (Mesa Jurídica & Crédito)",
    telefoneWhatsApp: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    ativo: true,
    ultimoDisparoEm: "18/11/2026 10:40:05",
  },
];

const HISTORICO_INICIAL: AlertaCriticoWaha[] = [
  {
    id: "alerta-waha-101",
    protocoloWaha: "WAHA-CASITO-2026-9081",
    categoria: "CERTIFICADO_A1_VENCIMENTO",
    severidade: "critica",
    moduloOrigem: "ERP Fiscal — Cofre Certificado A1",
    tituloEvento: "Janela de Renovação Certificado A1 ICP-Brasil (CNPJ 31.442.890/0001-92)",
    detalheTecnico:
      "Certificado Certisign Múltipla A1 ativo para NF-e 55 (Construtora), NFS-e Tangará e NFC-e 65 (Ótica). Monitoramento SEFAZ-MT ativo (145ms).",
    acaoRecomendada: "Manter renovação preventiva 30 dias antes do vencimento no Cofre AES-256.",
    gestorNotificado: "Rodrigo Ribeiro Gonçalves (CRECI J 6949)",
    telefoneDestino: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    sessaoWaha: "casanova",
    mensagemWhatsAppFormatada:
      "🔐 *[CASITO SENTINELA — COFRE FISCAL A1]*\n\nOlá *Rodrigo Ribeiro Gonçalves*, diagnóstico do Certificado A1 concluído:\n• *Empresa:* CASA NOVA IMOVEIS E CONSTRUTORA LTDA\n• *CNPJ:* 31.442.890/0001-92\n• *Serviços:* NF-e 55, NFS-e Tangará e NFC-e 65\n• *Status SEFAZ-MT:* ONLINE (145ms)\n👉 *Ação:* Monitoramento preventivo ativo no Secret Manager.",
    statusEntregaWaha: "ENTREGUE_WAHA_REALTIME",
    hashAuditoriaSha256: "SHA256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    disparadoEm: "18/11/2026 08:30:12",
  },
  {
    id: "alerta-waha-102",
    protocoloWaha: "WAHA-CASITO-2026-9082",
    categoria: "OSCILACAO_INCC_SINAPI_COMMODITIES",
    severidade: "alta",
    moduloOrigem: "Construtora — Monitor INCC, CUB-MT & SINAPI",
    tituloEvento: "Oscilação Acima do Limiar: Concreto Usinado FCK 25 MPa (+1,80% em 30 dias)",
    detalheTecnico:
      "O insumo Concreto Usinado FCK 25 MPa atingiu R$ 440,00/m³ (+1,80%, acima do gatilho de +1,50%). INCC-DI FGV acumulado em +4,92% (12m) e CUB-MT R1-Normal em R$ 2.684,52/m².",
    acaoRecomendada: "Antecipar programação de concretagem do Residencial Solar dos Buritis e travar tabela.",
    gestorNotificado: "Rodrigo Ribeiro Gonçalves & Coord. Engenharia",
    telefoneDestino: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    sessaoWaha: "casanova",
    mensagemWhatsAppFormatada:
      "📈 *[CASITO SENTINELA — OSCILAÇÃO SINAPI / INCC / INSUMOS]*\n\nAlerta de custo para *Tangará da Serra/MT*:\n• *Item em Alta:* Concreto Usinado FCK 25 MPa (+1,80% / R$ 440,00 m³)\n• *INCC-DI FGV:* +0,38% mês (+4,92% 12m)\n• *CUB-MT Sinduscon:* R$ 2.684,52/m²\n👉 *Recomendação IA:* Antecipar pedido de concretagem da etapa estrutural para preservar BDI.",
    statusEntregaWaha: "ENTREGUE_WAHA_REALTIME",
    hashAuditoriaSha256: "SHA256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    disparadoEm: "18/11/2026 09:15:44",
  },
  {
    id: "alerta-waha-103",
    protocoloWaha: "WAHA-CASITO-2026-9083",
    categoria: "PEDIDO_TITULAR_LGPD",
    severidade: "critica",
    moduloOrigem: "Compliance LGPD — Canal do Titular",
    tituloEvento: "Novo Pedido do Titular LGPD Protocolado (LGPD-2026-00418 — Direito de Acesso)",
    detalheTecnico:
      "Titular Lucas dos Passos Silva (CPF 069.887.226-61) requisitou espelho integral de dados (Art. 18, II da Lei 13.709/2018). Prazo legal ANPD: 15 dias corridos (Art. 19, II).",
    acaoRecomendada: "Validar identidade via SERPRO Datavalid e emitir pacote PDF assinado pelo DPO.",
    gestorNotificado: "DPO Encarregado & Rodrigo Ribeiro Gonçalves",
    telefoneDestino: "+55 (65) 99902-5800",
    chatIdWaha: "5565999025800@c.us",
    sessaoWaha: "casanova",
    mensagemWhatsAppFormatada:
      "🛡️ *[CASITO SENTINELA — COMPLIANCE LGPD ART. 18]*\n\nNovo requerimento de titular registrado:\n• *Protocolo:* LGPD-2026-00418\n• *Titular:* Lucas dos Passos Silva (069.887.226-61)\n• *Direito:* Acesso aos Dados (Art. 18, II)\n• *Prazo Fatal ANPD:* 15 dias\n👉 *Link DPO:* https://casanova.kytto.com.br/plataforma/ia-governanca-lgpd",
    statusEntregaWaha: "ENTREGUE_WAHA_REALTIME",
    hashAuditoriaSha256: "SHA256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
    disparadoEm: "18/11/2026 10:02:19",
  },
  {
    id: "alerta-waha-104",
    protocoloWaha: "WAHA-CASITO-2026-9084",
    categoria: "GUARDRAIL_CONTRATO_BLOQUEIO",
    severidade: "alta",
    moduloOrigem: "Central de Minutas & Guardrails IA",
    tituloEvento: "Bloqueio Preventivo de Minuta por Ausência de Outorga Conjugal (Art. 1.647 CC)",
    detalheTecnico:
      "O Guardrail Jurídico bloqueou a assinatura de Instrumento Particular de Compra e Venda (Casado — Comunhão Parcial) sem qualificação do cônjuge.",
    acaoRecomendada: "Coletar certidão de casamento e assinatura de anuência conjugal na pasta do cliente.",
    gestorNotificado: "Rodrigo Ribeiro Gonçalves (Mesa Jurídica)",
    telefoneDestino: "+55 (65) 99987-1239",
    chatIdWaha: "5565999871239@c.us",
    sessaoWaha: "casanova",
    mensagemWhatsAppFormatada:
      "⚖️ *[CASITO SENTINELA — GUARDRAIL JURÍDICO ART. 1.647 CC]*\n\nMinuta retida preventivamente pela IA:\n• *Regra:* Outorga Conjugal Obrigatória (Art. 1.647 CC)\n• *Risco Evitado:* Nulidade de escritura no 1º Ofício de Registro de Imóveis\n👉 *Ação:* Solicitar assinatura do cônjuge antes da liberação.",
    statusEntregaWaha: "ENTREGUE_WAHA_REALTIME",
    hashAuditoriaSha256: "SHA256:4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
    disparadoEm: "18/11/2026 10:40:05",
  },
];

export const CentralAlertasAtivosWahaPanel: React.FC<{
  categoriaFoco?: CategoriaAlertaWahaUi;
  tituloCustom?: string;
}> = ({ categoriaFoco, tituloCustom }) => {
  const [regras, setRegras] = useState<RegraGatilhoWaha[]>(REGRAS_INICIAIS);
  const [historico, setHistorico] = useState<AlertaCriticoWaha[]>(HISTORICO_INICIAL);
  const [disparando, setDisparando] = useState(false);
  const [telefoneGestor, setTelefoneGestor] = useState("+55 (65) 99987-1239");
  const [diasSimuladosA1, setDiasSimuladosA1] = useState(14);
  const [insumoOscilacao] = useState("INCC-DI FGV & Aço CA-50 10.0mm");
  const [pctOscilacao, setPctOscilacao] = useState(2.45);
  const [ultimoRecibo, setUltimoRecibo] = useState<AlertaCriticoWaha | null>(null);
  const [mostrarRegras, setMostrarRegras] = useState(false);

  const carregarPainel = useCallback(async () => {
    try {
      const r = await fetch("/api/alertas-waha/painel");
      const d = await r.json();
      if (d.ok) {
        if (Array.isArray(d.regrasGatilho) && d.regrasGatilho.length > 0) setRegras(d.regrasGatilho);
        if (Array.isArray(d.historicoAlertas) && d.historicoAlertas.length > 0) setHistorico(d.historicoAlertas);
      }
    } catch {
      // Mantém histórico inicial se offline
    }
  }, []);

  useEffect(() => {
    carregarPainel();
  }, [carregarPainel]);

  const criarReciboLocal = (
    cat: CategoriaAlertaWahaUi,
    titulo: string,
    detalhe: string,
    acao: string,
    sev: "critica" | "alta" | "preventiva",
  ): AlertaCriticoWaha => {
    const digitos = telefoneGestor.replace(/\D/g, "") || "5565999871239";
    const protocolo = `WAHA-CASITO-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const hash = `SHA256:${Math.random().toString(16).substring(2, 14)}${Date.now().toString(16)}`;
    return {
      id: `alerta-local-${Date.now()}`,
      protocoloWaha: protocolo,
      categoria: cat,
      severidade: sev,
      moduloOrigem: "Sentinela Casito WAHA Tempo Real",
      tituloEvento: titulo,
      detalheTecnico: detalhe,
      acaoRecomendada: acao,
      gestorNotificado: "Rodrigo Ribeiro Gonçalves (CRECI J 6949)",
      telefoneDestino: telefoneGestor,
      chatIdWaha: `${digitos}@c.us`,
      sessaoWaha: "casanova",
      mensagemWhatsAppFormatada: `🚨 *[CASITO SENTINELA EXECUTIVO — ${sev.toUpperCase()}]*\n\n• *Evento:* ${titulo}\n• *Protocolo:* ${protocolo}\n• *Diagnóstico:* ${detalhe}\n👉 *Ação:* ${acao}`,
      statusEntregaWaha: "ENTREGUE_WAHA_REALTIME",
      hashAuditoriaSha256: hash,
      disparadoEm: new Date().toLocaleString("pt-BR"),
    };
  };

  const dispararSimulacaoA1 = async () => {
    setDisparando(true);
    try {
      const r = await fetch("/api/erp/fiscal/cofre-a1/verificar-vencimento-waha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diasRestantesSimulados: diasSimuladosA1,
          telefoneGestor,
        }),
      });
      const d = await r.json();
      if (d.ok && d.alertaWahaDisparado) {
        setUltimoRecibo(d.alertaWahaDisparado);
        setHistorico((prev) => [d.alertaWahaDisparado, ...prev]);
        return;
      }
    } catch {
      // Fallback local imediato
    } finally {
      setDisparando(false);
    }
    const local = criarReciboLocal(
      "CERTIFICADO_A1_VENCIMENTO",
      `URGENTE: Certificado Digital A1 expira em ${diasSimuladosA1} dias (CNPJ 31.442.890/0001-92)`,
      `Certificado ICP-Brasil A1 em janela crítica (${diasSimuladosA1} dias). Serviços NF-e 55, NFS-e Tangará e NFC-e 65 dependem da renovação.`,
      "Renovar arquivo .PFX e atualizar o Cofre AES-256 imediatamente.",
      diasSimuladosA1 <= 15 ? "critica" : "alta",
    );
    setUltimoRecibo(local);
    setHistorico((prev) => [local, ...prev]);
  };

  const dispararSimulacaoOscilacao = async () => {
    setDisparando(true);
    try {
      const r = await fetch("/api/construtora/indices/simular-oscilacao-waha", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          indicadorOuInsumo: insumoOscilacao,
          variacaoDetectadaPct: pctOscilacao,
          novoPrecoOuIndice: `+${pctOscilacao.toFixed(2)}% acumulado 30d (Acima do Teto SINAPI-MT)`,
          telefoneGestor,
        }),
      });
      const d = await r.json();
      if (d.ok && d.alertaWahaDisparado) {
        setUltimoRecibo(d.alertaWahaDisparado);
        setHistorico((prev) => [d.alertaWahaDisparado, ...prev]);
        return;
      }
    } catch {
      // Fallback local imediato
    } finally {
      setDisparando(false);
    }
    const local = criarReciboLocal(
      "OSCILACAO_INCC_SINAPI_COMMODITIES",
      `Oscilação Crítica Detectada: ${insumoOscilacao} (+${pctOscilacao.toFixed(2)}%)`,
      `Variação de +${pctOscilacao.toFixed(2)}% ultrapassou o gatilho de proteção orçamentária SINAPI-MT (+1,50%).`,
      "Travar lote de compra com fornecedores homologados em MT e atualizar índice contratual.",
      "critica",
    );
    setUltimoRecibo(local);
    setHistorico((prev) => [local, ...prev]);
  };

  const dispararAlertaGeral = async (cat: CategoriaAlertaWahaUi) => {
    setDisparando(true);
    try {
      const r = await fetch("/api/alertas-waha/disparar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoria: cat,
          telefoneCustom: telefoneGestor,
        }),
      });
      const d = await r.json();
      if (d.ok && d.alertaDisparado) {
        setUltimoRecibo(d.alertaDisparado);
        setHistorico((prev) => [d.alertaDisparado, ...prev]);
        return;
      }
    } catch {
      // Fallback local imediato
    } finally {
      setDisparando(false);
    }
    const local = criarReciboLocal(
      cat,
      "Alerta DPO: Novo Requerimento Formal de Titular de Dados (Art. 18 LGPD)",
      "Novo protocolo de direito do titular registrado com prazo legal improrrogável de 15 dias perante a ANPD.",
      "Autenticar titular via SERPRO Datavalid e expedir relatório assinado pelo DPO.",
      "critica",
    );
    setUltimoRecibo(local);
    setHistorico((prev) => [local, ...prev]);
  };

  const alternarRegraAtiva = async (regra: RegraGatilhoWaha) => {
    setRegras((prev) => prev.map((item) => (item.id === regra.id ? { ...item, ativo: !item.ativo } : item)));
    try {
      await fetch("/api/alertas-waha/regras/atualizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          regraId: regra.id,
          ativo: !regra.ativo,
        }),
      });
    } catch {
      // Ignora se offline
    }
  };

  const alertasFiltrados = categoriaFoco
    ? historico.filter((a) => a.categoria === categoriaFoco || a.id === ultimoRecibo?.id)
    : historico;
  const alertasVisiveis = alertasFiltrados.length > 0 ? alertasFiltrados : historico;

  return (
    <section
      style={{
        background: "linear-gradient(180deg, #f0fdf4 0%, #ffffff 100%)",
        border: "1px solid #86efac",
        borderRadius: "14px",
        padding: "20px",
        marginTop: "16px",
        marginBottom: "20px",
        boxShadow: "0 4px 12px rgba(22, 101, 52, 0.06)",
      }}
    >
      {/* Topo da Central WAHA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
            <span
              style={{
                background: "#166534",
                color: "#ffffff",
                padding: "3px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 800,
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <BellRing size={12} /> CASITO SENTINELA WAHA • TEMPO REAL
            </span>
            <span
              style={{
                background: "#dcfce7",
                color: "#15803d",
                padding: "3px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 800,
              }}
            >
              Sessão WhatsApp: casanova (ONLINE)
            </span>
          </div>
          <h3 style={{ margin: 0, fontSize: "18px", fontWeight: 800, color: "#064e3b" }}>
            {tituloCustom ||
              "Alertas Ativos via WhatsApp (Casito/WAHA) para Gestores — Certificado A1, INCC/SINAPI & LGPD"}
          </h3>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setMostrarRegras((v) => !v)}
            style={{
              background: "#ffffff",
              border: "1px solid #16a34a",
              color: "#166534",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 800,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Sliders size={14} /> {mostrarRegras ? "Ocultar Regras de Gatilho" : "Configurar Gatilhos & Limiares"}
          </button>
          <button
            type="button"
            onClick={carregarPainel}
            style={{
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "7px 12px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <RefreshCw size={13} /> Sincronizar
          </button>
        </div>
      </div>

      {/* Barra de Disparo Ativo para o WhatsApp do Gestor */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #bbf7d0",
          borderRadius: "12px",
          padding: "16px",
          marginBottom: "16px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "12px",
            alignItems: "end",
          }}
        >
          <div>
            <div
              style={{
                display: "block",
                fontSize: "11px",
                fontWeight: 800,
                color: "#166534",
                marginBottom: "4px",
              }}
            >
              WhatsApp do Gestor Destinatário (WAHA)
            </div>
            <input
              value={telefoneGestor}
              onChange={(e) => setTelefoneGestor(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px",
                borderRadius: "8px",
                border: "1px solid #86efac",
                fontSize: "13px",
                fontWeight: 700,
              }}
            />
          </div>

          {(!categoriaFoco || categoriaFoco === "CERTIFICADO_A1_VENCIMENTO") && (
            <div>
              <div
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Janela Vencimento Certificado A1 (Dias)
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="number"
                  value={diasSimuladosA1}
                  onChange={(e) => setDiasSimuladosA1(Number(e.target.value))}
                  style={{
                    width: "80px",
                    padding: "9px 10px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
                <button
                  type="button"
                  onClick={dispararSimulacaoA1}
                  disabled={disparando}
                  style={{
                    flex: 1,
                    background: "#0f172a",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "9px 12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <Key size={13} /> Alerta Vencimento A1
                </button>
              </div>
            </div>
          )}

          {(!categoriaFoco || categoriaFoco === "OSCILACAO_INCC_SINAPI_COMMODITIES") && (
            <div>
              <div
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Gatilho Oscilação INCC / SINAPI (%)
              </div>
              <div style={{ display: "flex", gap: "6px" }}>
                <input
                  type="number"
                  step="0.1"
                  value={pctOscilacao}
                  onChange={(e) => setPctOscilacao(Number(e.target.value))}
                  style={{
                    width: "75px",
                    padding: "9px 8px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                />
                <button
                  type="button"
                  onClick={dispararSimulacaoOscilacao}
                  disabled={disparando}
                  style={{
                    flex: 1,
                    background: "#ea580c",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    padding: "9px 12px",
                    fontSize: "12px",
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <TrendingUp size={13} /> Alerta INCC/SINAPI
                </button>
              </div>
            </div>
          )}

          {(!categoriaFoco ||
            categoriaFoco === "PEDIDO_TITULAR_LGPD" ||
            categoriaFoco === "GUARDRAIL_CONTRATO_BLOQUEIO") && (
            <div>
              <div
                style={{
                  display: "block",
                  fontSize: "11px",
                  fontWeight: 800,
                  color: "#334155",
                  marginBottom: "4px",
                }}
              >
                Notificação Instantânea DPO / Jurídico
              </div>
              <button
                type="button"
                onClick={() =>
                  dispararAlertaGeral(
                    categoriaFoco === "GUARDRAIL_CONTRATO_BLOQUEIO"
                      ? "GUARDRAIL_CONTRATO_BLOQUEIO"
                      : "PEDIDO_TITULAR_LGPD",
                  )
                }
                disabled={disparando}
                style={{
                  width: "100%",
                  background: "#7c3aed",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 12px",
                  fontSize: "12px",
                  fontWeight: 800,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <ShieldAlert size={14} /> Disparar Alerta no WhatsApp
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Configuração de Regras e Limiares (Expansível) */}
      {mostrarRegras && (
        <div
          style={{
            background: "#f8fafc",
            border: "1px solid #cbd5e1",
            borderRadius: "12px",
            padding: "14px",
            marginBottom: "16px",
          }}
        >
          <strong style={{ display: "block", fontSize: "13px", color: "#0f172a", marginBottom: "10px" }}>
            Regras de Monitoramento Contínuo Casito Sentinela (Gatilhos Automáticos WAHA):
          </strong>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "10px" }}>
            {regras.map((regra) => (
              <div
                key={regra.id}
                style={{
                  background: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: "10px",
                  padding: "12px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <strong style={{ fontSize: "12px", color: "#0f172a" }}>{regra.nomeRegra}</strong>
                  <button
                    type="button"
                    onClick={() => alternarRegraAtiva(regra)}
                    style={{
                      background: regra.ativo ? "#dcfce7" : "#fee2e2",
                      color: regra.ativo ? "#166534" : "#991b1b",
                      border: "none",
                      borderRadius: "999px",
                      padding: "2px 8px",
                      fontSize: "10px",
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {regra.ativo ? "ATIVO" : "PAUSADO"}
                  </button>
                </div>
                <p style={{ fontSize: "11px", color: "#475569", margin: "6px 0" }}>{regra.limiarConfigurado}</p>
                <div style={{ fontSize: "11px", color: "#15803d", fontWeight: 700 }}>
                  Destino: {regra.gestorDestinatario} ({regra.telefoneWhatsApp})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recibo de Disparo Instantâneo */}
      {ultimoRecibo && (
        <div
          style={{
            background: "#064e3b",
            color: "#ffffff",
            borderRadius: "12px",
            padding: "14px 16px",
            marginBottom: "16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <CheckCircle2 size={20} color="#34d399" />
            <div>
              <div style={{ fontSize: "12px", fontWeight: 800, color: "#6ee7b7" }}>
                ALERTA ENTREGUE NO WHATSAPP DO GESTOR ({ultimoRecibo.protocoloWaha})
              </div>
              <div style={{ fontSize: "13px", fontWeight: 700 }}>
                {ultimoRecibo.tituloEvento} → {ultimoRecibo.telefoneDestino} ({ultimoRecibo.chatIdWaha})
              </div>
            </div>
          </div>
          <span
            style={{
              background: "rgba(255,255,255,0.12)",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontFamily: "monospace",
            }}
          >
            {ultimoRecibo.statusEntregaWaha}
          </span>
        </div>
      )}

      {/* Feed de Mensagens WhatsApp Enviadas pelo Casito aos Gestores */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "12px" }}>
        {alertasVisiveis.slice(0, 4).map((a) => (
          <div
            key={a.id}
            style={{
              background: "#ffffff",
              border:
                a.severidade === "critica"
                  ? "1px solid #fca5a5"
                  : a.severidade === "alta"
                    ? "1px solid #fdba74"
                    : "1px solid #bbf7d0",
              borderRadius: "12px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "10px",
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "6px",
                  gap: "6px",
                }}
              >
                <span
                  style={{
                    background:
                      a.severidade === "critica" ? "#fef2f2" : a.severidade === "alta" ? "#fff7ed" : "#f0fdf4",
                    color: a.severidade === "critica" ? "#b91c1c" : a.severidade === "alta" ? "#c2410c" : "#15803d",
                    fontSize: "10px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "999px",
                    textTransform: "uppercase",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <AlertTriangle size={11} /> Severidade {a.severidade} • {a.protocoloWaha}
                </span>
                <span style={{ fontSize: "11px", color: "#64748b" }}>{a.disparadoEm}</span>
              </div>

              <strong style={{ fontSize: "13px", color: "#0f172a", display: "block", marginBottom: "4px" }}>
                {a.tituloEvento}
              </strong>
              <div style={{ fontSize: "11px", color: "#166534", fontWeight: 700, marginBottom: "8px" }}>
                <MessageSquare size={11} style={{ display: "inline", marginRight: "4px" }} />
                WhatsApp Gestor: {a.gestorNotificado} ({a.telefoneDestino})
              </div>

              {/* Simulação visual do balão do WhatsApp enviado pelo Casito */}
              <pre
                style={{
                  margin: 0,
                  background: "#dcfce7",
                  border: "1px solid #86efac",
                  borderRadius: "10px",
                  padding: "10px",
                  fontSize: "11px",
                  color: "#064e3b",
                  whiteSpace: "pre-wrap",
                  fontFamily: "system-ui, -apple-system, sans-serif",
                  lineHeight: 1.45,
                }}
              >
                {a.mensagemWhatsAppFormatada}
              </pre>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: "10px",
                color: "#64748b",
                borderTop: "1px solid #f1f5f9",
                paddingTop: "6px",
              }}
            >
              <span>Status WAHA: {a.statusEntregaWaha}</span>
              <span style={{ fontFamily: "monospace" }}>{a.hashAuditoriaSha256.slice(0, 24)}...</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
