import { useCallback, useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import { chamar, dataBr } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Eventos do ERP no outbox persistido (/api/admin/erp/eventos): o que a operação gravou e se o barramento já
 * entregou. Nada é "entregue" só na tela; sem barramento configurado, o reprocessamento responde 503 e a tela diz.
 * Os eventos levam identificadores e valores, nunca CPF, telefone ou e-mail.
 */

interface EventoErpGravado {
  id: string;
  tipo: string;
  dados: Record<string, string | number | boolean | null>;
  criadoEm: string;
  encaminhado: boolean;
  erro: string | null;
}

interface RespostaEventos {
  barramentoConfigurado: boolean;
  total: number;
  eventos: EventoErpGravado[];
}

interface PainelBarramentoEventosUltraProps {
  /** Mantido por compatibilidade com telas antigas; dados pessoais não entram em evento. */
  proponente?: unknown;
}

export const PainelBarramentoEventosUltra = (_props: PainelBarramentoEventosUltraProps) => {
  const [estado, setEstado] = useState<RespostaEventos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<EventoErpGravado | null>(null);
  const [reprocessando, setReprocessando] = useState(false);

  const carregar = useCallback(async () => {
    const r = await chamar<RespostaEventos>("/api/admin/erp/eventos");
    if (r.ok) {
      setEstado(r.dados);
      setErro(null);
    } else {
      setEstado(null);
      setErro(r.erro);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const reprocessar = async () => {
    setReprocessando(true);
    const r = await chamar<{ selecionados?: number; entregues?: number; falhas?: number }>(
      "/api/admin/erp/eventos/reprocessar",
      { metodo: "POST", corpo: {} },
    );
    setReprocessando(false);
    if (!r.ok) {
      setErro(r.erro);
      return;
    }
    setAviso(
      `Reprocessamento: ${r.dados.selecionados ?? 0} pendente(s), ${r.dados.entregues ?? 0} entregue(s), ${r.dados.falhas ?? 0} falha(s).`,
    );
    void carregar();
  };

  const pendentes = estado?.eventos.filter((e) => !e.encaminhado).length ?? 0;

  return (
    <section className="op-cartao">
      <h2>Eventos do ERP (outbox)</h2>
      {erro && <p className="op-aviso erro">{erro}</p>}
      {aviso && <p className="op-aviso ok">{aviso}</p>}
      {estado && !estado.barramentoConfigurado && (
        <p className="op-aviso info">
          Barramento de eventos não configurado neste servidor: os eventos ficam gravados como pendentes.
        </p>
      )}
      {estado && (
        <div className="op-grade">
          <div className="op-indicador">
            <strong>{estado.total}</strong>
            <span>eventos gravados</span>
          </div>
          <div className="op-indicador">
            <strong>{pendentes}</strong>
            <span>aguardando entrega</span>
          </div>
        </div>
      )}
      <div className="op-acoes">
        <button type="button" className="op-botao sec" onClick={() => void carregar()}>
          Atualizar
        </button>
        <button
          type="button"
          className="op-botao"
          disabled={reprocessando || !estado || pendentes === 0}
          onClick={() => void reprocessar()}
        >
          {reprocessando ? "Reprocessando…" : "Reprocessar pendentes"}
        </button>
      </div>
      {estado && estado.eventos.length === 0 && <p className="op-vazio">Nenhum evento gravado nesta empresa.</p>}
      {estado && estado.eventos.length > 0 && (
        <div className="op-tabela-rolagem">
          <table className="op-tabela">
            <thead>
              <tr>
                <th>Quando</th>
                <th>Tipo</th>
                <th>Entrega</th>
                <th>Detalhe</th>
              </tr>
            </thead>
            <tbody>
              {estado.eventos.map((e) => (
                <tr key={e.id}>
                  <td>{dataBr(e.criadoEm)}</td>
                  <td>{e.tipo}</td>
                  <td>
                    <span className={e.encaminhado ? "op-selo bom" : e.erro ? "op-selo ruim" : "op-selo alerta"}>
                      {e.encaminhado ? "Entregue" : e.erro ? `Falhou: ${e.erro}` : "Pendente"}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="op-botao sec" onClick={() => setSelecionado(e)}>
                      Ver dados
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selecionado && (
        <div className="op-cartao">
          <h2>
            {selecionado.tipo} · {selecionado.id}
          </h2>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{JSON.stringify(selecionado.dados, null, 2)}</pre>
          <button type="button" className="op-botao sec" onClick={() => setSelecionado(null)}>
            Fechar
          </button>
        </div>
      )}
    </section>
  );
};

export interface RespostaDisparoEventoUltra {
  sucesso: boolean;
  statusSincronizacao: "ENTREGUE" | "PENDENTE" | "FALHA";
  topico: string;
  /** Identificador devolvido pelo servidor; vazio se o servidor não registrou o evento. */
  trackingId: string;
  assinaturaHmac: string;
  timestamp: string;
  erro?: string;
}

/**
 * Campos que podem ir no evento (allowlist): só contagens e metadados sem dado pessoal. Campo novo precisa entrar
 * aqui de propósito; o que não está na lista (CPF, nome, e-mail, telefone...) nunca sai do navegador.
 */
const CAMPOS_EVENTO_ULTRA = ["totalPerfisSociais", "totalNoticiasImprensa", "municipioPolo"] as const;

/**
 * Despacha um evento interno pelo barramento do servidor. Só os campos da allowlist vão no evento (LGPD).
 * Sem resposta do servidor, devolve FALHA com o motivo, sem inventar rastreio nem assinatura.
 */
export async function dispararEventoInternoUltra(payload: {
  topico: string;
  cpf?: string;
  nomeTitular?: string;
  fonteId?: string;
  [key: string]: unknown;
}): Promise<RespostaDisparoEventoUltra> {
  const semDadosPessoais = Object.fromEntries(
    CAMPOS_EVENTO_ULTRA.filter((campo) => payload[campo] !== undefined).map((campo) => [campo, payload[campo]]),
  );
  const falha = (erro: string): RespostaDisparoEventoUltra => ({
    sucesso: false,
    statusSincronizacao: "FALHA",
    topico: payload.topico,
    trackingId: "",
    assinaturaHmac: "",
    timestamp: "",
    erro,
  });
  const token = lerTokenPainel();
  try {
    const resp = await fetch("/api/eda/eventos/despachar", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-portal-request": "1",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        tipo: payload.topico,
        origem: "guimaraes_construtora",
        destino: "ultra_construtora",
        ...(payload.fonteId ? { aggregateId: payload.fonteId } : {}),
        payload: semDadosPessoais,
      }),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      erro?: string;
      evento?: { trackingId?: string; hmacSha256?: string; entregueEm?: string; criadoEm?: string; estado?: string };
    };
    if (!resp.ok || !data.evento?.trackingId)
      return falha(data.erro ?? `O servidor não registrou o evento (${resp.status}).`);
    return {
      sucesso: true,
      statusSincronizacao: data.evento.estado === "entregue" ? "ENTREGUE" : "PENDENTE",
      topico: payload.topico,
      trackingId: data.evento.trackingId,
      assinaturaHmac: data.evento.hmacSha256 ?? "",
      timestamp: data.evento.entregueEm ?? data.evento.criadoEm ?? "",
    };
  } catch {
    return falha("Sem conexão com o servidor.");
  }
}
