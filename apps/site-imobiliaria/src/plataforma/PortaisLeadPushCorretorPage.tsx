import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { chamar, dataBr } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Portais e notificações do corretor: endereços do webhook assinado (o lead entra sozinho no funil e na
 * roleta), feeds XML para ZAP/Viva Real/OLX e Imovelweb, situação da configuração, preferências de push
 * e os últimos pedidos que chegaram dos portais. Nada é simulado aqui.
 */

interface Status {
  webhookConfigurado: boolean;
  notificacoesConfiguradas: boolean;
  assinatura: string;
  endpoints: { portal: string; caminho: string }[];
  feeds?: { portal: string; caminho: string }[];
  recentes: { leadId: string; origem: string; recebidoEm: string; atribuido: boolean; status: string }[];
}

interface PreferenciasPush {
  leadNovo: boolean;
  visitaAtualizada: boolean;
  propostaRecebida: boolean;
  mensagemSemResposta: boolean;
}

function urlBase64ParaBytes(base64: string) {
  const preenchido = (base64 + "=".repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(preenchido), (c) => c.charCodeAt(0));
}

export const PortaisLeadPushCorretorPage: React.FC = () => {
  const [status, setStatus] = useState<Status | null>(null);
  const [preferencias, setPreferencias] = useState<PreferenciasPush>({
    leadNovo: true,
    visitaAtualizada: true,
    propostaRecebida: true,
    mensagemSemResposta: true,
  });
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar<Status>("/api/crm/portais/status");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setStatus(r.dados);
  }, []);

  const carregarPreferencias = useCallback(async () => {
    const r = await chamar<{ preferencias: PreferenciasPush }>("/api/notificacoes/push/preferencias");
    if (r.ok && r.dados?.preferencias) {
      setPreferencias(r.dados.preferencias);
    }
  }, []);

  useEffect(() => {
    void carregar();
    void carregarPreferencias();
  }, [carregar, carregarPreferencias]);

  const alternarPreferencia = async (chave: keyof PreferenciasPush) => {
    const novas = { ...preferencias, [chave]: !preferencias[chave] };
    setPreferencias(novas);
    const r = await chamar("/api/notificacoes/push/preferencias", { metodo: "PUT", corpo: novas });
    if (r.ok) {
      setAviso("Preferências de notificação atualizadas.");
    } else {
      setErro("Falha ao atualizar preferência.");
    }
  };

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

  const copiar = (texto: string) => {
    navigator.clipboard.writeText(texto);
    setAviso("URL copiada para a área de transferência.");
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
            <h2>Configuração Geral</h2>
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

            <h3>Webhooks de Recepção de Leads (Leads de Volta)</h3>
            <table className="op-tabela">
              <thead>
                <tr>
                  <th>Portal</th>
                  <th>URL de Webhook</th>
                  <th>Ação</th>
                </tr>
              </thead>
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
                    <td>
                      <button
                        type="button"
                        className="op-botao sec"
                        style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                        onClick={() => copiar(`${origem}${e.caminho}`)}
                      >
                        Copiar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {status.feeds && status.feeds.length > 0 && (
              <>
                <h3 style={{ marginTop: "1.5rem" }}>Feeds XML de Anúncios (Carga e Sincronização)</h3>
                <p style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.75rem" }}>
                  Cadastre essas URLs nos painéis dos portais. Os feeds possuem cache HTTP de 15 minutos e geram os
                  imóveis com status publicado, sem expor endereços privados.
                </p>
                <table className="op-tabela">
                  <thead>
                    <tr>
                      <th>Padrão / Portais</th>
                      <th>URL do Feed XML</th>
                      <th>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {status.feeds.map((f) => (
                      <tr key={f.caminho}>
                        <td>{f.portal}</td>
                        <td>
                          <code>
                            {origem}
                            {f.caminho}
                          </code>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="op-botao sec"
                            style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                            onClick={() => copiar(`${origem}${f.caminho}`)}
                          >
                            Copiar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            <div className="op-acoes" style={{ marginTop: "1.5rem" }}>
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
            <h2>Preferências de Notificações do Corretor</h2>
            <p style={{ fontSize: "0.85rem", color: "#666", marginBottom: "1rem" }}>
              Ligue ou desligue cada evento individualmente. Suas preferências são salvas no banco de dados e aplicadas
              imediatamente.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={preferencias.leadNovo}
                  onChange={() => void alternarPreferencia("leadNovo")}
                />
                <span>
                  <strong>Novo lead na roleta</strong> (novo cliente distribuído pelo rodízio)
                </span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={preferencias.visitaAtualizada}
                  onChange={() => void alternarPreferencia("visitaAtualizada")}
                />
                <span>
                  <strong>Visita confirmada ou cancelada</strong> (atualização de agendamento)
                </span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={preferencias.propostaRecebida}
                  onChange={() => void alternarPreferencia("propostaRecebida")}
                />
                <span>
                  <strong>Proposta recebida</strong> (nova proposta comercial para análise)
                </span>
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={preferencias.mensagemSemResposta}
                  onChange={() => void alternarPreferencia("mensagemSemResposta")}
                />
                <span>
                  <strong>Mensagem do cliente sem resposta</strong> (alerta quando o cliente aguarda há mais de 15 min)
                </span>
              </label>
            </div>
          </section>

          <section className="op-cartao">
            <h2>Instalação como Aplicativo Nativo (PWA)</h2>
            <div style={{ background: "#f8f9fa", padding: "1rem", borderRadius: "6px", fontSize: "0.9rem" }}>
              <p style={{ marginTop: 0 }}>
                A plataforma opera como <strong>Progressive Web App (PWA)</strong> instalável diretamente no seu
                smartphone ou tablet:
              </p>
              <ul style={{ paddingLeft: "1.2rem", margin: "0.5rem 0" }}>
                <li>
                  <strong>No Android:</strong> Toque no menu do navegador (três pontinhos) e selecione{" "}
                  <em>"Instalar aplicativo"</em> ou <em>"Adicionar à tela inicial"</em>.
                </li>
                <li>
                  <strong>No iOS / iPhone (iOS 16.4+):</strong> Abra no Safari, toque no ícone de{" "}
                  <strong>Compartilhar</strong> (quadrado com seta para cima) e escolha{" "}
                  <strong>"Adicionar à Tela de Início"</strong>. Isso é necessário para habilitar o recebimento de
                  notificações push com a tela bloqueada.
                </li>
              </ul>
              <p style={{ margin: 0, color: "#555" }}>
                Após instalado na tela inicial, clique em <em>"Ativar notificações neste aparelho"</em> acima para
                vincular o dispositivo.
              </p>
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
