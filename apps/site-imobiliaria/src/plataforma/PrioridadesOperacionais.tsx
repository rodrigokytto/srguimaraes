import "./grupo.css";
import type { api } from "../lib/api";
import type { PainelNegocios } from "./negocios-tipos";
import PainelSaudeFontesTI from "./PainelSaudeFontesTI";
import { conferirFiscal, prioridadeNegocio } from "./prioridades-operacao";

const _quando = (em?: string) =>
  em ? new Date(em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "Sem sucesso registrado";
export function SaudeFontesMercado() {
  return <PainelSaudeFontesTI />;
}
export function PrioridadesNegocios({ painel, abrir }: { painel: PainelNegocios; abrir: (id: string) => void }) {
  const em = new Date().toISOString();
  const prioridades = painel.oportunidades
    .map((n) => ({ n, p: prioridadeNegocio(n, em) }))
    .filter((x) => x.p !== null)
    .sort(
      (a, b) =>
        a.p!.ordem - b.p!.ordem ||
        (a.n.prazo ?? "9999").localeCompare(b.n.prazo ?? "9999") ||
        a.n.id.localeCompare(b.n.id),
    );
  return (
    <section className="grupo-cartao" aria-label="Próximas ações comerciais">
      <h2>Próximas ações comerciais</h2>
      <p>
        Ordem por conferência da fonte, prazo e responsabilidade. Valores anunciados não determinam a prioridade nem
        comprovam receita.
      </p>
      {!prioridades.length ? (
        <p>Nenhuma ação comercial aberta nos registros disponíveis.</p>
      ) : (
        <>
          <p>{prioridades.length} oportunidades com próxima ação. Exibindo até dez.</p>
          <ol>
            {prioridades.slice(0, 10).map(({ n, p }) => (
              <li key={n.id}>
                <strong>{n.titulo}</strong>
                <p>
                  {p!.motivo}. {n.qualificacao?.proximaAcao ?? "Conferir a evidência e definir o próximo passo."}
                </p>
                <button type="button" className="plat-botao sec" onClick={() => abrir(n.id)}>
                  Trabalhar esta oportunidade
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}
export function ConferenciaFiscal({
  dados,
  abrir,
}: {
  dados: Awaited<ReturnType<typeof api.fiscal.resumo.query>>;
  abrir: (aba: "nfse" | "entregas") => void;
}) {
  const c = conferirFiscal(dados);
  return (
    <section className="grupo-cartao" aria-label="Conferência fiscal">
      <h2>Conferência fiscal e de entregas</h2>
      <ul>
        {c.requisitos.map((r) => (
          <li key={r.nome}>
            <strong>{r.nome}:</strong> {r.pronto ? "Configurado" : "Pendente de configuração"}
          </li>
        ))}
      </ul>
      <p>
        NFS-e:{" "}
        {dados.pendenciasNfse.length
          ? `${dados.pendenciasNfse.length} requisitos técnicos pendentes`
          : "nenhuma pendência técnica informada pelo servidor"}
        . Ambiente: <strong>{dados.ambienteFiscal}</strong>. Configuração técnica não comprova homologação municipal.
      </p>
      {dados.pendenciasNfse.length > 0 && (
        <details>
          <summary>Ver requisitos de NFS-e</summary>
          <ul>
            {dados.pendenciasNfse.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </details>
      )}
      <p>
        {c.notasConferir} notas em análise, rejeitadas ou com resultado a conferir. {c.entregasConferir} entregas exigem
        conferência; {c.pendentes} aguardam processamento.
      </p>
      <p>
        {c.aceitas} mensagens aceitas pelo servidor e {c.entregues} entregas confirmadas pelo provedor. Aceite não
        comprova entrega ou leitura pelo destinatário.
      </p>
      <div className="grupo-acoes">
        <button type="button" className="plat-botao sec" onClick={() => abrir("nfse")}>
          Conferir notas
        </button>
        <button type="button" className="plat-botao sec" onClick={() => abrir("entregas")}>
          Conferir entregas
        </button>
      </div>
      <p className="grupo-ajuda">
        Abra o documento para conferir seu resultado antes de reenviar. A abertura deste painel não emite nem envia
        documentos.
      </p>
    </section>
  );
}
