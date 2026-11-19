import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Portais e notificações do corretor: endereços do webhook assinado (o lead entra sozinho no funil e na
 * roleta), situação da configuração e os últimos pedidos que chegaram dos portais. Nada é simulado aqui.
 */

interface Status {
  webhookConfigurado: boolean;
  notificacoesConfiguradas: boolean;
  assinatura: string;
  endpoints: { portal: string; caminho: string }[];
  recentes: { leadId: string; origem: string; recebidoEm: string; atribuido: boolean; status: string }[];
}

function urlBase64ParaBytes(base64: string) {
  const preenchido = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(preenchido), (c) => c.charCodeAt(0));
}

export const PortaisLeadPushCorretorPage: React.FC = () => {
  const [status, setStatus] = useState<Status | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<Status>("/api/crm/portais/status");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setStatus(r.dados);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const ativar = async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window))
      return setErro("Este navegador não aceita notificações.");
    const chave = await chamar<{ publicKey: string; serviceWorkerPath: string }>(
      "/api/notificacoes/push/vapid-public-key",
    );
    if (!chave.ok) return setErro(chave.erro);
    if ((await Notification.requestPermission()) !== "granted") return setErro("Permissão de notificação negada.");
    const reg = await navigator.serviceWorker.register(chave.dados.serviceWorkerPath);
    const sub = (
      await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ParaBytes(chave.dados.publicKey),
      })
    ).toJSON() as {
      endpoint: string;
      keys: { p256dh: string; auth: string };
    };
    const r = await chamar("/api/notificacoes/push/subscrever", {
      corpo: { endpoint: sub.endpoint, keys: sub.keys, aparelho: navigator.userAgent.slice(0, 120) },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso("Notificações ativadas neste aparelho.");
  };

  const testar = async () => {
    const r = await chamar<{ mensagem: string }>("/api/notificacoes/push/disparar", {
      corpo: {
        titulo: "Teste de notificação",
        corpo: "Se você recebeu, o aparelho está pronto.",
        urlDestino: "/plataforma/roleta-leads",
      },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(r.dados.mensagem);
  };

  const origem = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Portais e notificações do corretor</h1>
          <p>
            Leads dos portais entram no funil e na roleta pelo webhook assinado; o corretor escolhido é avisado no
            aparelho.
          </p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}
      {status && (
        <>
          <section className="op-cartao">
            <h2>Configuração</h2>
            <div className="op-grade">
              <div className="op-indicador">
                <strong>{status.webhookConfigurado ? "Ativo" : "Não configurado"}</strong>
                <span>Webhook dos portais {status.webhookConfigurado ? "" : "(falta PORTAIS_WEBHOOK_SEGREDO)"}</span>
              </div>
              <div className="op-indicador">
                <strong>{status.notificacoesConfiguradas ? "Ativas" : "Não configuradas"}</strong>
                <span>
                  Notificações no aparelho {status.notificacoesConfiguradas ? "" : "(faltam as chaves VAPID)"}
                </span>
              </div>
            </div>
            <div className="op-vazio">{status.assinatura}</div>
            <table className="op-tabela">
              <tbody>
                {status.endpoints.map((e) => (
                  <tr key={e.caminho}>
                    <td>{e.portal}</td>
                    <td>
                      <code>
                        {origem}
                        {e.caminho}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="op-acoes">
              <button
                type="button"
                className="op-botao"
                disabled={!status.notificacoesConfiguradas}
                onClick={() => void ativar()}
              >
                Ativar notificações neste aparelho
              </button>
              <button
                type="button"
                className="op-botao sec"
                disabled={!status.notificacoesConfiguradas}
                onClick={() => void testar()}
              >
                Enviar teste para mim
              </button>
            </div>
          </section>
          <section className="op-cartao">
            <h2>Últimos pedidos dos portais</h2>
            {status.recentes.length === 0 ? (
              <div className="op-vazio">Nenhum pedido recebido dos portais ainda.</div>
            ) : (
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Recebido</th>
                    <th>Portal</th>
                    <th>Distribuído</th>
                    <th>Situação</th>
                  </tr>
                </thead>
                <tbody>
                  {status.recentes.map((r) => (
                    <tr key={r.leadId}>
                      <td>{dataBr(r.recebidoEm)}</td>
                      <td>{r.origem}</td>
                      <td>{r.atribuido ? "Sim" : "Aguardando corretor"}</td>
                      <td>{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default PortaisLeadPushCorretorPage;
