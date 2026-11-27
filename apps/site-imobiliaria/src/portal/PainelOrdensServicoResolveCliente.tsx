import { Plus, Wrench } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { requisicao } from "./api";

/** Ordem da Resolve vinculada ao cliente logado (mesmo formato de `OrdemServicoClientePortal` da API). */
export interface OrdemServicoCliente {
  id: string;
  protocolo: string;
  servicos: { nome: string; quantidade: number }[];
  status: string;
  statusDescricao: string | null;
  dataAbertura: string;
  atualizadaEm: string;
  agendamento: { data: string; faixa: string; tecnico: string } | null;
  valorCentavos: number;
  valorConfirmado: boolean;
}

interface Props {
  /** Chamado depois de registrar uma solicitação, para o painel recarregar a lista de chamados. */
  aoSolicitar?: () => void | Promise<void>;
}

const dia = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("pt-BR");
};
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Lista pura das ordens (para teste): vazia diz que não há ordem, com o motivo do servidor quando houver. */
export function ListaOrdensServico({ ordens, motivo }: { ordens: OrdemServicoCliente[]; motivo: string | null }) {
  if (!ordens.length)
    return (
      <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
        Nenhuma ordem de serviço da Resolve vinculada ao seu cadastro.{motivo ? ` ${motivo}` : ""}
      </p>
    );
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>
      {ordens.map((os) => (
        <li key={os.id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 14, background: "#fff" }}>
          <strong>Protocolo {os.protocolo}</strong> · {os.statusDescricao ?? os.status}
          <div style={{ fontSize: 13, color: "#334155", marginTop: 4 }}>
            {os.servicos.map((s) => `${s.quantidade}× ${s.nome}`).join(", ") || "Serviço não detalhado"}
          </div>
          <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
            Aberta em {dia(os.dataAbertura)} · atualizada em {dia(os.atualizadaEm)}
            {os.agendamento
              ? ` · agendada para ${dia(os.agendamento.data)} (${os.agendamento.faixa}), técnico ${os.agendamento.tecnico}`
              : " · sem agendamento"}
            {" · "}
            {os.valorConfirmado ? reais(os.valorCentavos) : "valor a confirmar"}
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Ordens de serviço da Resolve do cliente logado, lidas de `GET /api/cliente/ordens-servico`.
 * Não existe rota de cliente que abra ordem direto na Resolve: o pedido de reparo vira um chamado de
 * manutenção para a imobiliária (`POST /api/cliente/chamados`), que abre a ordem na Resolve.
 */
export default function PainelOrdensServicoResolveCliente({ aoSolicitar }: Props) {
  const [ordens, setOrdens] = useState<OrdemServicoCliente[] | null>(null);
  const [motivo, setMotivo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [aberto, setAberto] = useState(false);
  const [assunto, setAssunto] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);

  const carregar = useCallback(async () => {
    setErro(null);
    try {
      const r = await requisicao<{ ordensServico: OrdemServicoCliente[]; motivo?: string }>("/ordens-servico");
      setOrdens(r.ordensServico);
      setMotivo(r.motivo ?? null);
    } catch (e) {
      setOrdens(null);
      setErro((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const solicitar = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await requisicao("/chamados", { assunto, categoria: "manutencao", mensagem });
      setAviso(
        "Solicitação de reparo registrada como chamado de manutenção. A imobiliária abre a ordem na Resolve e ela aparece aqui.",
      );
      setAssunto("");
      setMensagem("");
      setAberto(false);
      await aoSolicitar?.();
    } catch (er) {
      setErro((er as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div
        style={{
          background: "#ffffff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          padding: "20px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 800, color: "#0f172a" }}>
            <Wrench size={16} aria-hidden="true" /> Ordens de serviço da Resolve
          </h2>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
            Reparos e serviços do seu imóvel registrados na Resolve.
          </p>
        </div>
        <button
          type="button"
          className="portal-botao"
          onClick={() => setAberto((v) => !v)}
          style={{ display: "flex", alignItems: "center", gap: 6 }}
        >
          <Plus size={16} aria-hidden="true" /> Solicitar reparo
        </button>
      </div>

      {aviso && (
        <p role="status" style={{ margin: 0, color: "#065f46", fontWeight: 700, fontSize: 13 }}>
          {aviso}
        </p>
      )}
      {erro && (
        <p role="alert" style={{ margin: 0, color: "#b91c1c", fontWeight: 700, fontSize: 13 }}>
          {erro}
        </p>
      )}

      {aberto && (
        <form
          onSubmit={solicitar}
          style={{
            display: "grid",
            gap: 8,
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: 16,
          }}
        >
          <label>
            Assunto
            <input
              required
              minLength={3}
              maxLength={200}
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
            />
          </label>
          <label>
            Descreva o problema
            <textarea
              required
              minLength={10}
              maxLength={5000}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
            />
          </label>
          <button type="submit" className="portal-botao" disabled={enviando}>
            {enviando ? "Enviando…" : "Enviar solicitação"}
          </button>
        </form>
      )}

      {ordens === null ? (
        !erro && <p role="status">Carregando ordens…</p>
      ) : (
        <ListaOrdensServico ordens={ordens} motivo={motivo} />
      )}
    </div>
  );
}
