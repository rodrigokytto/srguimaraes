import { Link, useSearchParams } from "react-router-dom";
import "./grupo.css";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import type { PainelNegocios } from "./negocios-tipos";
import { avaliarFonte, conferirFiscal, prioridadeNegocio } from "./prioridades-operacao";

const quando = (em?: string) =>
  em ? new Date(em).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }) : "Sem sucesso registrado";
export function SaudeFontesMercado() {
  const [parametros] = useSearchParams();
  const fonte = parametros.get("fonte");
  const r = useCarregar(() => api.integracoes.mercado.saude.query({ site: SITE }), []);
  return (
    <section id="saude-fontes" className="grupo-cartao" aria-label="Saúde das fontes">
      <h2>Saúde das fontes</h2>
      <p>
        Última tentativa e último sucesso são evidências diferentes. Dados anteriores preservados não significam coleta
        atual. Uma coleta concluída não comprova cobertura integral.
      </p>
      <button type="button" className="plat-botao sec" disabled={r.carregando} onClick={r.recarregar}>
        Atualizar diagnóstico das fontes
      </button>
      {r.erro ? (
        <p role="alert">
          Não foi possível consultar o diagnóstico.{" "}
          <button type="button" onClick={r.recarregar}>
            Tentar novamente
          </button>
        </p>
      ) : !r.dados ? (
        <p>Consultando estado das fontes…</p>
      ) : (
        <details open={fonte ? true : undefined}>
          <summary>
            {fonte ? "Fonte selecionada e próximos passos" : `Ver ${r.dados.fontes.length} fontes e próximos passos`}
          </summary>
          {fonte && !r.dados.fontes.some((f) => f.id === fonte) && <p>Fonte não encontrada nesta configuração.</p>}
          <ul>
            {r.dados.fontes
              .filter((f) => !fonte || f.id === fonte)
              .map((f) => {
                const a = avaliarFonte(
                  f.modo,
                  [f.ultima, f.sucesso].filter((e) => e !== undefined),
                  r.dados!.consultadoEm,
                );
                return (
                  <li key={f.id}>
                    <strong>{f.nome}</strong>
                    <p>
                      {!f.habilitado ? "Coleta desabilitada na configuração" : a.estado}. Última tentativa:{" "}
                      {f.ultima ? quando(f.ultima.iniciadaEm) : "não registrada"}. Último sucesso:{" "}
                      {quando(f.sucesso?.concluidaEm ?? f.sucesso?.iniciadaEm)}.{" "}
                      {f.sucesso?.recebidos !== undefined
                        ? `${f.sucesso.recebidos} anúncios aceitos nessa coleta.`
                        : ""}
                    </p>
                    {a.ultima?.detalhe && <p>{a.ultima.detalhe}</p>}
                    <Link to="/plataforma/integracoes">Conferir conexão e configuração</Link>
                  </li>
                );
              })}
          </ul>
        </details>
      )}
      {fonte && <Link to="/plataforma/mercado#saude-fontes">Ver todas as fontes</Link>}
      <p className="grupo-ajuda">
        Este diagnóstico não coleta nem envia avisos. Consultas sem sucesso recente precisam de conferência antes de
        decisões comerciais.
      </p>
    </section>
  );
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
