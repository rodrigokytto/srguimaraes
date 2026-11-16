/**
 * Diagnóstico do Google Cloud: o servidor consulta agora as APIs dos 7 serviços com a própria identidade.
 * Estado, tempo de resposta e números vêm da resposta de cada API; o que não pôde ser consultado aparece com o motivo.
 */
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { api, mensagemErro } from "../lib/api";

type Diagnostico = Awaited<ReturnType<typeof api.construtora.compras.obterStatusInfraestruturaGcp.query>>;

const cor: Record<string, string> = {
  OPERACIONAL: "#15803d",
  ATENÇÃO: "#b45309",
  FALHA: "#b91c1c",
  "SEM PERMISSÃO": "#b91c1c",
  "NÃO CONFIGURADO": "#475569",
  "NÃO VERIFICADO": "#475569",
};

export function PainelGcpReal() {
  const [consultando, setConsultando] = useState(false);
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(null);
  const [erro, setErro] = useState("");

  const consultar = async () => {
    setConsultando(true);
    setErro("");
    try {
      setDiagnostico(await api.construtora.compras.obterStatusInfraestruturaGcp.query());
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setConsultando(false);
    }
  };

  return (
    <section className="ci-gcp-architecture-panel ci-painel-bloco" aria-label="Diagnóstico de infraestrutura">
      <h3>Diagnóstico do Google Cloud</h3>
      <p>
        Consulta agora as APIs dos 7 serviços com a identidade do servidor. Estado, tempo de resposta e números vêm da
        resposta de cada API; o que não pôde ser consultado aparece com o motivo.
      </p>
      <button type="button" className="ci-btn-secundario" disabled={consultando} onClick={() => void consultar()}>
        <RefreshCw size={14} />
        {consultando ? "Consultando…" : "Consultar o Google Cloud agora"}
      </button>
      {erro && <p role="alert">Não foi possível consultar o diagnóstico: {erro}</p>}
      {diagnostico && (
        <>
          <p>
            Projeto {diagnostico.projetoId} · {diagnostico.ambiente} · região {diagnostico.regiaoPadrao}
            {diagnostico.latenciaMediaRedeMs !== null &&
              ` · resposta média das APIs ${diagnostico.latenciaMediaRedeMs} ms`}{" "}
            · {diagnostico.resumo.OPERACIONAL} de {diagnostico.pilares.length} operacionais · consultado em{" "}
            {new Date(diagnostico.geradoEm).toLocaleString("pt-BR")}
          </p>
          <ul aria-label="Resultado do diagnóstico">
            {diagnostico.pilares.map((pilar) => (
              <li key={pilar.id}>
                <strong>
                  {pilar.nome} · <span style={{ color: cor[pilar.status] }}>{pilar.status}</span>
                  {pilar.latenciaMs !== null && ` · ${pilar.latenciaMs} ms`}
                </strong>
                <p>{pilar.detalheTecnico}</p>
                {Object.keys(pilar.metricasChave).length > 0 && (
                  <p>
                    {Object.entries(pilar.metricasChave)
                      .map(([k, v]) => `${k}: ${typeof v === "boolean" ? (v ? "sim" : "não") : v}`)
                      .join(" · ")}
                  </p>
                )}
                <small>Fonte: {pilar.fonte}</small>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
