import { useCallback, useEffect, useState } from "react";
import "../plataforma/operacao/operacao.css";

/**
 * Vistorias na Área do cliente: o locatário vê as vistorias dos próprios contratos, contesta um cômodo
 * dentro do prazo e assina (assinatura eletrônica simples, Lei 14.063/2020). A sessão é a do Portal.
 */

interface Comodo {
  nome: string;
  estadoGeral: string;
  observacoes: string;
  fotos: { id: string; legenda: string; hashSha256: string }[];
}
interface Vistoria {
  id: string;
  protocolo: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoVistoria: string;
  dataHora: string;
  status: string;
  prazoContestacaoLimite: string | null;
  comodos: Comodo[];
  assinaturas: { papel: string; nome: string; dataHora: string }[];
  contestacoes: { id: string; comodoNome: string; relato: string; status: string; parecerImobiliaria?: string }[];
}

const STATUS: Record<string, string> = {
  em_andamento: "Em andamento",
  concluida: "Pronta para conferência",
  contestada: "Contestação em análise",
  assinada: "Assinada",
};

async function chamarPortal<T>(
  url: string,
  corpo?: unknown,
): Promise<{ ok: true; dados: T } | { ok: false; erro: string }> {
  try {
    const r = await fetch(url, {
      method: corpo === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers: corpo === undefined ? {} : { "Content-Type": "application/json" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    const j = (await r.json().catch(() => ({}))) as { ok?: boolean; erro?: string };
    if (!r.ok || j.ok === false) return { ok: false, erro: j.erro ?? `Falha (${r.status}).` };
    return { ok: true, dados: j as T };
  } catch {
    return { ok: false, erro: "Sem conexão." };
  }
}

export function PainelVistoriasCliente() {
  const [vistorias, setVistorias] = useState<Vistoria[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [contestar, setContestar] = useState<{ vistoriaId: string; comodoNome: string; relato: string } | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamarPortal<{ vistorias: Vistoria[] }>("/api/cliente/vistorias");
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setVistorias(r.dados.vistorias);
  }, []);
  useEffect(() => {
    void carregar();
  }, [carregar]);

  const acao = async (p: Promise<{ ok: boolean; erro?: string }>, msg: string) => {
    const r = await p;
    if (!r.ok) return setErro(r.erro ?? "Falha.");
    setErro(null);
    setAviso(msg);
    setContestar(null);
    await carregar();
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Minhas vistorias</h1>
          <p>
            Confira o laudo do imóvel. Se algo não estiver certo, conteste o cômodo dentro do prazo antes de assinar.
          </p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}
      {vistorias && vistorias.length === 0 && (
        <div className="op-vazio">Nenhuma vistoria dos seus contratos até agora.</div>
      )}
      {vistorias?.map((v) => {
        const prazoAberto = !!v.prazoContestacaoLimite && new Date(v.prazoContestacaoLimite) > new Date();
        const jaAssinei = v.assinaturas.some((a) => a.papel === "locatario");
        return (
          <section key={v.id} className="op-cartao">
            <h2>
              Vistoria de {v.tipoVistoria} · {v.protocolo}
            </h2>
            <div>
              {v.imovelCodigo} — {v.imovelTitulo} · {new Date(v.dataHora).toLocaleString("pt-BR")} ·{" "}
              <span className="op-selo">{STATUS[v.status] ?? v.status}</span>
            </div>
            {prazoAberto && (
              <div className="op-aviso info">
                Prazo para contestar até {new Date(v.prazoContestacaoLimite!).toLocaleString("pt-BR")}.
              </div>
            )}
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Cômodo</th>
                    <th>Estado</th>
                    <th>Observações</th>
                    <th className="op-num">Fotos</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {v.comodos.map((c) => (
                    <tr key={c.nome}>
                      <td>{c.nome}</td>
                      <td>{c.estadoGeral}</td>
                      <td>{c.observacoes || "—"}</td>
                      <td className="op-num">{c.fotos.length}</td>
                      <td>
                        {prazoAberto && v.status !== "assinada" && (
                          <button
                            type="button"
                            className="op-botao sec"
                            onClick={() => setContestar({ vistoriaId: v.id, comodoNome: c.nome, relato: "" })}
                          >
                            Contestar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {contestar?.vistoriaId === v.id && (
              <form
                className="op-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void acao(
                    chamarPortal(`/api/cliente/vistorias/${v.id}/contestar`, {
                      comodoNome: contestar.comodoNome,
                      relato: contestar.relato,
                    }),
                    "Contestação enviada à imobiliária.",
                  );
                }}
              >
                <label className="op-inteiro">
                  O que está diferente em “{contestar.comodoNome}”?
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={contestar.relato}
                    onChange={(e) => setContestar({ ...contestar, relato: e.target.value })}
                  />
                </label>
                <div className="op-acoes">
                  <button type="submit" className="op-botao">
                    Enviar contestação
                  </button>
                  <button type="button" className="op-botao sec" onClick={() => setContestar(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
            {v.contestacoes.length > 0 && (
              <div>
                <strong>Contestações</strong>
                {v.contestacoes.map((c) => (
                  <div key={c.id}>
                    {c.comodoNome}: {c.relato} —{" "}
                    <span className="op-selo">
                      {c.status === "em_analise" ? "Em análise" : c.status === "deferida" ? "Aceita" : "Não aceita"}
                    </span>
                    {c.parecerImobiliaria && <div className="op-vazio">Parecer: {c.parecerImobiliaria}</div>}
                  </div>
                ))}
              </div>
            )}
            <div className="op-acoes">
              {v.status === "concluida" && !jaAssinei && (
                <button
                  type="button"
                  className="op-botao"
                  onClick={() =>
                    void acao(chamarPortal(`/api/cliente/vistorias/${v.id}/assinar`, {}), "Assinatura registrada.")
                  }
                >
                  Li e concordo — assinar
                </button>
              )}
              {jaAssinei && <span className="op-selo bom">Você assinou</span>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export default PainelVistoriasCliente;
