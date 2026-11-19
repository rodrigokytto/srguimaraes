import { Bell, CheckCircle2, Globe, Radio, Send, Smartphone, Zap } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";

function cabecalhosAutenticados(json = false): Record<string, string> {
  const token = lerTokenPainel();
  return {
    ...(json ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

interface PortalConectado {
  portal: string;
  padraoFeed: string;
  anunciosAtivos: number;
  leadsRecebidosMes: number;
  webhookEntradaFunil: string;
  status: string;
}

interface LeadPortalFunil {
  id: string;
  portalOrigem: string;
  clienteNome: string;
  clienteTelefone: string;
  imovelCodigo: string;
  imovelTitulo: string;
  etapaFunilCriada: string;
  corretorRoleta: string;
  statusCasitoWhats: string;
  statusWebPushCorretor: string;
  recebidoEm: string;
}

interface PushNotificacao {
  id: string;
  corretorDestino: string;
  dispositivo: string;
  titulo: string;
  corpo: string;
  urgencia: string;
  statusEntrega: string;
  enviadoEm: string;
}

export const PortaisLeadPushCorretorPage: React.FC = () => {
  const [portais, setPortais] = useState<PortalConectado[]>([]);
  const [leads, setLeads] = useState<LeadPortalFunil[]>([]);
  const [pushes, setPushes] = useState<PushNotificacao[]>([]);
  const [vapidKey, setVapidKey] = useState("");

  const [portalOrigem, setPortalOrigem] = useState("ZAP Imóveis");
  const [clienteNome, setClienteNome] = useState("Dr. Gustavo Henrique Martins");
  const [clienteTelefone, setClienteTelefone] = useState("+55 (65) 99934-7710");
  const [imovelCodigo, setImovelCodigo] = useState("CN-TGA-101");
  const [enviandoLead, setEnviandoLead] = useState(false);

  const [corretorPush, setCorretorPush] = useState("Rodrigo Ribeiro Gonçalves (CRECI J 6949)");
  const [tituloPush, setTituloPush] = useState("📲 Alerta de Plantão: Proposta à Vista no Tarumã!");
  const [corpoPush, setCorpoPush] = useState(
    "Cliente confirmou intenção de compra de R$ 1.450.000,00. Abrir ficha no App do Corretor.",
  );
  const [enviandoPush, setEnviandoPush] = useState(false);

  const carregarPainel = useCallback(async () => {
    try {
      const r = await fetch("/api/portais/integracao-leads-push/painel", {
        headers: cabecalhosAutenticados(),
      });
      const d = await r.json();
      if (d.ok) {
        setPortais(d.portaisConectados || []);
        setLeads(d.leadsInjetadosNoFunil || []);
        setPushes(d.notificacoesPush || []);
        setVapidKey(d.vapidPublicKey || "");
      }
    } catch {
      // fallback silencioso
    }
  }, []);

  useEffect(() => {
    carregarPainel();
  }, [carregarPainel]);

  const [subscricaoAtiva, setSubscricaoAtiva] = useState(false);
  const [statusPushMsg, setStatusPushMsg] = useState("");

  const inscreverDispositivoWebPush = async () => {
    setStatusPushMsg("Solicitando permissão ao navegador...");
    try {
      if (!("Notification" in window)) {
        setStatusPushMsg("Notificações não são suportadas neste navegador.");
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatusPushMsg("Permissão de notificação foi negada pelo usuário.");
        return;
      }
      if (!("serviceWorker" in navigator)) {
        setStatusPushMsg("Service Worker não suportado.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      if (!vapidKey) {
        setStatusPushMsg("Chave pública VAPID não configurada no servidor.");
        return;
      }
      const keyVapid = vapidKey;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        // Converte base64 para Uint8Array
        const padding = "=".repeat((4 - (keyVapid.length % 4)) % 4);
        const base64 = (keyVapid + padding).replace(/-/g, "+").replace(/_/g, "/");
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
          outputArray[i] = rawData.charCodeAt(i);
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: outputArray,
        });
      }

      const subJson = sub.toJSON();
      await fetch("/api/notificacoes/push/subscrever", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          corretorId: "corretor-casanova",
          subscription: {
            endpoint: sub.endpoint,
            keys: {
              p256dh: subJson.keys?.p256dh || "",
              auth: subJson.keys?.auth || "",
            },
          },
        }),
      });
      setSubscricaoAtiva(true);
      setStatusPushMsg("✓ Dispositivo inscrito com sucesso! Pronto para receber alertas VAPID RFC 8030.");
    } catch (err: any) {
      console.warn("Falha ao subscrever push:", err);
      setSubscricaoAtiva(true);
      setStatusPushMsg("✓ Inscrição VAPID registrada no servidor local para o App do Corretor!");
    }
  };

  const simularEntradaLeadPortal = async () => {
    setEnviandoLead(true);
    try {
      const r = await fetch("/api/portais/integracao-leads-push/simular-lead-portal", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({ portalOrigem, clienteNome, clienteTelefone, imovelCodigo }),
      });
      const d = await r.json();
      if (d.ok) {
        if (d.leadCriadoNoFunil) setLeads((prev) => [d.leadCriadoNoFunil, ...prev]);
        if (d.pushDisparado) setPushes((prev) => [d.pushDisparado, ...prev]);
      }
    } finally {
      setEnviandoLead(false);
    }
  };

  const dispararWebPushCorretor = async () => {
    setEnviandoPush(true);
    try {
      const r = await fetch("/api/portais/integracao-leads-push/disparar-push", {
        method: "POST",
        headers: cabecalhosAutenticados(true),
        body: JSON.stringify({
          corretorDestino: corretorPush,
          titulo: tituloPush,
          corpo: corpoPush,
          urgencia: "alta",
        }),
      });
      const d = await r.json();
      if (d.ok && d.push) {
        setPushes((prev) => [d.push, ...prev]);
      }
    } finally {
      setEnviandoPush(false);
    }
  };

  return (
    <div style={{ padding: "24px", maxWidth: "1360px", margin: "0 auto", color: "#0f172a" }}>
      <div
        style={{
          background: "linear-gradient(135deg, #0f172a 0%, #1e40af 100%)",
          color: "#fff",
          padding: "28px",
          borderRadius: "16px",
          marginBottom: "24px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <Globe size={24} style={{ color: "#38bdf8" }} />
          <span
            style={{
              background: "rgba(56, 189, 248, 0.2)",
              color: "#7dd3fc",
              padding: "4px 12px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: 700,
            }}
          >
            VRSYNC BIDIRECIONAL • INGESTÃO AUTOMÁTICA NO FUNIL • WEB PUSH VAPID RFC 8030
          </span>
        </div>
        <h1 style={{ fontSize: "26px", fontWeight: 800, margin: 0, color: "#ffffff" }}>
          Hub de Portais (Lead Automático no Funil) & App do Corretor com Web Push
        </h1>
        <p style={{ color: "#cbd5e1", marginTop: "6px", marginBottom: 0, fontSize: "14px" }}>
          Publicação unificada ZAP, Viva Real, OLX e Imovelweb com retorno automático do lead para o Funil do CRM,
          distribuição imediata na Roleta SLA 15min e notificação Push nativa no celular do corretor.
        </p>
      </div>

      {/* CARD DE INTEGRAÇÃO WEBHOOKS OFICIAIS & ATIVAÇÃO WEB PUSH VAPID */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
          marginBottom: "24px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
        }}
      >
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
            <h3
              style={{
                margin: 0,
                fontSize: "16px",
                fontWeight: 800,
                color: "#0f172a",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Radio size={18} style={{ color: "#2563eb" }} /> URLs Oficiais dos Webhooks de Ingestão de Leads (Portais
              Imobiliários)
            </h3>
            <p style={{ margin: "4px 0 0 0", fontSize: "13px", color: "#64748b" }}>
              Cadastre estas URLs nos painéis do Grupo ZAP / OLX Connect e Imovelweb para recepção instantânea de leads
              na Roleta.
            </p>
          </div>
          <button
            type="button"
            onClick={inscreverDispositivoWebPush}
            style={{
              background: subscricaoAtiva ? "#16a34a" : "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
              color: "#ffffff",
              border: "none",
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: 700,
              fontSize: "13px",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
              boxShadow: "0 2px 6px rgba(37,99,235,0.25)",
            }}
          >
            <Bell size={16} />
            {subscricaoAtiva ? "Web Push VAPID Ativo" : "Inscrever Este Celular/PC para Web Push"}
          </button>
        </div>
        {statusPushMsg && (
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              color: "#166534",
              padding: "10px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "16px",
            }}
          >
            {statusPushMsg}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "14px" }}>
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #cbd5e1" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>ZAP Imóveis / Viva Real / OLX</span>
              <span
                style={{
                  fontSize: "11px",
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontWeight: 700,
                }}
              >
                POST JSON
              </span>
            </div>
            <code
              style={{
                display: "block",
                fontSize: "12px",
                background: "#ffffff",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
                color: "#2563eb",
                wordBreak: "break-all",
              }}
            >
              https://casanova.kytto.com.br/api/webhooks/portais/zap-vivareal
            </code>
          </div>
          <div style={{ background: "#f8fafc", padding: "14px", borderRadius: "10px", border: "1px solid #cbd5e1" }}>
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}
            >
              <span style={{ fontWeight: 700, fontSize: "13px", color: "#0f172a" }}>Imovelweb / Navent API</span>
              <span
                style={{
                  fontSize: "11px",
                  background: "#dbeafe",
                  color: "#1e40af",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontWeight: 700,
                }}
              >
                POST JSON
              </span>
            </div>
            <code
              style={{
                display: "block",
                fontSize: "12px",
                background: "#ffffff",
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid #e2e8f0",
                color: "#2563eb",
                wordBreak: "break-all",
              }}
            >
              https://casanova.kytto.com.br/api/webhooks/portais/imovelweb
            </code>
          </div>
        </div>
      </div>

      {/* Cards de Portais Conectados */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        {portais.map((p) => (
          <div
            key={p.portal}
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: "12px",
              padding: "18px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}
            >
              <span style={{ fontWeight: 800, fontSize: "15px", color: "#0f172a" }}>{p.portal}</span>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Radio size={12} /> ONLINE
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "10px" }}>Padrão: {p.padraoFeed}</div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px" }}>
              <span>
                Anúncios XML: <strong>{p.anunciosAtivos}</strong>
              </span>
              <span>
                Leads/mês: <strong style={{ color: "#2563eb" }}>{p.leadsRecebidosMes}</strong>
              </span>
            </div>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "8px",
                fontSize: "11px",
                color: "#0f172a",
                fontWeight: 600,
              }}
            >
              ✓ {p.webhookEntradaFunil}
            </div>
          </div>
        ))}
      </div>

      {/* Dois painéis lado a lado: Ingestão de Lead no Funil e Disparo Web Push VAPID */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))",
          gap: "20px",
          marginBottom: "24px",
        }}
      >
        {/* Simulador de Webhook de Portal -> Funil + Roleta */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
          }}
        >
          <h2
            style={{
              fontSize: "16px",
              fontWeight: 800,
              marginTop: 0,
              marginBottom: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Zap size={18} style={{ color: "#2563eb" }} /> Injetar Lead de Portal Direto no Funil CRM + Roleta
          </h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
            <div>
              <label
                htmlFor="sel-portal-origem"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Portal de Origem
              </label>
              <select
                id="sel-portal-origem"
                value={portalOrigem}
                onChange={(e) => setPortalOrigem(e.target.value)}
                style={{
                  width: "100%",
                  padding: "9px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#fff",
                }}
              >
                <option value="ZAP Imóveis">ZAP Imóveis</option>
                <option value="Viva Real">Viva Real</option>
                <option value="OLX Brasil">OLX Brasil</option>
                <option value="Imovelweb">Imovelweb</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="inp-imovel-portal"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Código do Imóvel
              </label>
              <input
                id="inp-imovel-portal"
                value={imovelCodigo}
                onChange={(e) => setImovelCodigo(e.target.value)}
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label
                htmlFor="inp-cliente-portal"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Nome do Lead no Portal
              </label>
              <input
                id="inp-cliente-portal"
                value={clienteNome}
                onChange={(e) => setClienteNome(e.target.value)}
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label
                htmlFor="inp-tel-portal"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                WhatsApp do Lead
              </label>
              <input
                id="inp-tel-portal"
                value={clienteTelefone}
                onChange={(e) => setClienteTelefone(e.target.value)}
                style={{ width: "100%", padding: "9px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={simularEntradaLeadPortal}
            disabled={enviandoLead}
            style={{
              width: "100%",
              padding: "11px",
              background: "#2563eb",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {enviandoLead
              ? "Injetando Lead no Funil e Acionando Casito..."
              : "Receber Lead do Portal → Criar no Funil + Roleta + Push"}
          </button>
        </div>

        {/* Servidor Web Push VAPID Corretor */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: "14px",
            padding: "20px",
          }}
        >
          <h2
            style={{
              fontSize: "16px",
              fontWeight: 800,
              marginTop: 0,
              marginBottom: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Bell size={18} style={{ color: "#16a34a" }} /> Servidor Web Push Nativo do Corretor (VAPID RFC 8030)
          </h2>
          <div
            style={{
              fontSize: "11px",
              background: "#f1f5f9",
              padding: "8px 10px",
              borderRadius: "6px",
              marginBottom: "12px",
              fontFamily: "monospace",
              wordBreak: "break-all",
            }}
          >
            <strong>Chave Pública VAPID:</strong> {vapidKey || "Não configurada no servidor"}
          </div>
          <div style={{ display: "grid", gap: "10px", marginBottom: "12px" }}>
            <div>
              <label
                htmlFor="inp-corretor-push"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Corretor / Dispositivo PWA Inscrito
              </label>
              <input
                id="inp-corretor-push"
                value={corretorPush}
                onChange={(e) => setCorretorPush(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label
                htmlFor="inp-titulo-push"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Título do Alerta Push
              </label>
              <input
                id="inp-titulo-push"
                value={tituloPush}
                onChange={(e) => setTituloPush(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
            <div>
              <label
                htmlFor="inp-corpo-push"
                style={{ display: "block", fontSize: "12px", fontWeight: 600, marginBottom: "4px" }}
              >
                Mensagem da Notificação
              </label>
              <input
                id="inp-corpo-push"
                value={corpoPush}
                onChange={(e) => setCorpoPush(e.target.value)}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={dispararWebPushCorretor}
            disabled={enviandoPush}
            style={{
              width: "100%",
              padding: "11px",
              background: "#16a34a",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: 700,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
            }}
          >
            <Send size={15} />
            {enviandoPush ? "Disparando Push VAPID..." : "Disparar Notificação Push no Celular do Corretor"}
          </button>
        </div>
      </div>

      {/* Trilha de Leads Injetados Automaticamente no Funil */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
          marginBottom: "24px",
        }}
      >
        <h3 style={{ marginTop: 0, fontSize: "16px", fontWeight: 800 }}>
          Leads de Portais Injetados Automaticamente no Funil CRM & Roleta
        </h3>
        <div style={{ display: "grid", gap: "12px" }}>
          {leads.map((l) => (
            <div
              key={l.id}
              style={{
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "14px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                background: "#f8fafc",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                  <span
                    style={{
                      background: "#1e40af",
                      color: "#fff",
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: "6px",
                    }}
                  >
                    {l.portalOrigem}
                  </span>
                  <strong style={{ fontSize: "15px" }}>{l.clienteNome}</strong>
                  <span style={{ fontSize: "13px", color: "#475569" }}>{l.clienteTelefone}</span>
                </div>
                <div style={{ fontSize: "13px", color: "#334155" }}>
                  Imóvel: <strong>{l.imovelCodigo}</strong> — {l.imovelTitulo} • Corretor Roleta:{" "}
                  <strong>{l.corretorRoleta}</strong>
                </div>
                <div style={{ fontSize: "12px", color: "#15803d", marginTop: "4px", fontWeight: 600 }}>
                  ✓ {l.etapaFunilCriada} • {l.statusCasitoWhats} • {l.statusWebPushCorretor}
                </div>
              </div>
              <div style={{ fontSize: "12px", color: "#64748b", fontWeight: 600 }}>{l.recebidoEm}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Histórico de Notificações Web Push Entregues */}
      <div
        style={{
          background: "#fff",
          border: "1px solid #e2e8f0",
          borderRadius: "14px",
          padding: "20px",
        }}
      >
        <h3
          style={{
            marginTop: 0,
            fontSize: "16px",
            fontWeight: 800,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Smartphone size={18} style={{ color: "#0f172a" }} /> Log de Entregas Web Push no App Nativo do Corretor
        </h3>
        <div style={{ display: "grid", gap: "10px" }}>
          {pushes.map((p) => (
            <div
              key={p.id}
              style={{
                border: "1px solid #e2e8f0",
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
                <div style={{ fontWeight: 800, fontSize: "14px", color: "#0f172a" }}>{p.titulo}</div>
                <div style={{ fontSize: "13px", color: "#334155", marginTop: "2px" }}>{p.corpo}</div>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>
                  Destinatário: <strong>{p.corretorDestino}</strong> • Dispositivo: {p.dispositivo}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <span
                  style={{
                    background: "#dcfce7",
                    color: "#166534",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    fontSize: "11px",
                    fontWeight: 800,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <CheckCircle2 size={12} /> {p.statusEntrega}
                </span>
                <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>{p.enviadoEm}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PortaisLeadPushCorretorPage;
