/**
 * Módulo de Integração WhatsApp Monitorado da Guimarães Construtora & Kytto.
 * Centraliza o direcionamento de todas as ações de WhatsApp da plataforma para a
 * tela interna de atendimento e conversas monitoradas (/plataforma/atendimento),
 * assegurando compliance, gravação automática no CRM, rastreamento LGPD,
 * monitoramento por IA (Guimaraes Super-Humano) e conexão com o Servidor Kytto / Meta API.
 */

export interface OpcoesConversaMonitorada {
  telefone?: string | null;
  nome?: string | null;
  mensagem?: string | null;
  pedidoId?: string | null;
  imovelCodigo?: string | null;
  origem?: string | null;
  novo?: boolean;
  autoIniciar?: boolean;
}

/**
 * Gera a rota interna para a tela de conversas monitoradas do WhatsApp (/plataforma/atendimento).
 */
export function gerarRotaConversaMonitorada(opcoes: OpcoesConversaMonitorada): string {
  const params = new URLSearchParams();
  params.set("aba", "caixa");

  const telLimpo = (opcoes.telefone || "").replace(/\D/g, "");
  if (telLimpo) {
    params.set("telefone", telLimpo);
  }
  if (opcoes.nome) {
    params.set("nome", opcoes.nome.trim());
  }
  if (opcoes.mensagem) {
    params.set("mensagem", opcoes.mensagem);
  }
  if (opcoes.pedidoId) {
    params.set("pedidoId", opcoes.pedidoId);
  }
  if (opcoes.imovelCodigo) {
    params.set("imovelCodigo", opcoes.imovelCodigo);
  }
  if (opcoes.origem) {
    params.set("origem", opcoes.origem);
  }
  if (opcoes.novo !== false) {
    params.set("novo", "true");
  }

  return `/plataforma/atendimento?${params.toString()}`;
}

/**
 * Abre a tela de conversas monitoradas do WhatsApp no navegador.
 * Pode ser usada tanto com navegação SPA (useNavigate) quanto via window.location / window.open
 * quando chamada em handlers de eventos.
 */
export function abrirConversaMonitorada(opcoes: OpcoesConversaMonitorada, navigate?: (rota: string) => void) {
  const rota = gerarRotaConversaMonitorada(opcoes);
  if (navigate) {
    navigate(rota);
  } else if (typeof window !== "undefined") {
    window.location.href = rota;
  }
}
