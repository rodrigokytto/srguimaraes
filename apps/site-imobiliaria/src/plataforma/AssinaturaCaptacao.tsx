import { type FormEvent, useEffect, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

type Ficha = Awaited<ReturnType<typeof api.crm.fichas.painel.query>>["fichas"][number];
type Minuta = Awaited<ReturnType<typeof api.crm.fichas.prepararAutorizacao.mutate>>;
const estados: Record<string, string> = {
  enviado: "Aguardando assinatura",
  concluido: "Assinado por todos",
  cancelado: "Cancelado",
  recusado: "Recusado",
  expirado: "Prazo vencido",
};
export default function AssinaturaCaptacao({
  ficha: f,
  empresaId,
  pessoaId,
  podeGravar,
}: {
  ficha: Ficha;
  empresaId: string;
  pessoaId: string;
  podeGravar: boolean;
}) {
  const [online, setOnline] = useState(navigator.onLine);
  const [minuta, setMinuta] = useState<Minuta | null>(null);
  const [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  const [links, setLinks] = useState<{ nome: string; link: string }[]>([]);
  const [codigo, setCodigo] = useState("");
  const [canal, setCanal] = useState<"email" | "presencial">("presencial");
  const [email, setEmail] = useState("");
  const [conjuge, setConjuge] = useState(false),
    [emailConjuge, setEmailConjuge] = useState("");
  const [revisada, setRevisada] = useState(false),
    [motivo, setMotivo] = useState("");
  const base = { empresaId, pessoaId, id: f.id };
  const dados = useCarregar(async () => {
    const [situacao, resumo, envelopes] = await Promise.all([
      api.documentos.envelopes.situacao.query(),
      api.documentos.resumo.query(),
      api.crm.fichas.assinaturasCaptacao.query(base),
    ]);
    return { situacao, resumo, envelopes };
  }, [empresaId, pessoaId, f.id, f.versao]);
  const atualizar = dados.recarregar;
  useEffect(() => {
    const mudar = () => setOnline(navigator.onLine);
    window.addEventListener("online", mudar);
    window.addEventListener("offline", mudar);
    return () => {
      window.removeEventListener("online", mudar);
      window.removeEventListener("offline", mudar);
    };
  }, []);
  const pendente = dados.dados?.envelopes.some((e) => e.estado === "enviado" || e.finalizacaoPendente);
  useEffect(() => {
    if (!pendente || !online) return;
    const t = setInterval(() => {
      if (!document.hidden) atualizar();
    }, 15000);
    return () => clearInterval(t);
  }, [pendente, online, atualizar]);
  async function executar(acao: () => Promise<void>) {
    if (ocupado) return;
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      if (!navigator.onLine) throw Error("Conecte-se para criar, consultar ou concluir assinaturas.");
      await acao();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function baixar(id: string, qual: "original" | "final") {
    const a = await api.documentos.envelopes.baixar.mutate({ id, qual });
    const bytes = Uint8Array.from(atob(a.conteudoBase64), (c) => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: a.mime }));
    const link = document.createElement("a");
    link.href = url;
    link.download = a.nomeArquivo;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  async function criar(e: FormEvent) {
    e.preventDefault();
    await executar(async () => {
      if (!revisada || minuta?.versao !== f.versao)
        throw Error("Revise a autorização desta versão antes de continuar.");
      const canais: { papel: "proprietario" | "conjuge"; canal: "presencial" | "email"; email?: string }[] = [
        { papel: "proprietario", canal, ...(canal === "email" ? { email } : {}) },
      ];
      if (conjuge) canais.push({ papel: "conjuge", canal, ...(canal === "email" ? { email: emailConjuge } : {}) });
      const r = await api.crm.fichas.assinarAutorizacao.mutate({ ...base, versao: f.versao, revisada: true, canais });
      setLinks(r.links);
      setMinuta(null);
      setRevisada(false);
      setCodigo("");
      setAviso("Solicitação criada. Cada pessoa deve abrir seu próprio link e concluir a assinatura.");
      atualizar();
    });
  }
  if (dados.erro) return <Erro mensagem={dados.erro} tentar={atualizar} />;
  if (!dados.dados) return <Carregando texto="Conferindo assinatura da captação…" />;
  const { situacao, resumo, envelopes } = dados.dados;
  const podeEnviar = podeGravar && resumo.permissoes.enviar;
  return (
    <section className="captacao-assinatura" aria-label="Assinatura própria da autorização">
      <h4>Assinatura da autorização</h4>
      <p>
        Revise a autorização preenchida e compartilhe um link individual. A pessoa confirma seus dados, recebe um código
        e assina na plataforma. Funciona no navegador e no PWA conectado.
      </p>
      {!online && <p role="status">Sem conexão. A criação e a conclusão de assinaturas exigem internet.</p>}
      {!situacao.ligada || !situacao.novosEnvelopesHabilitados ? (
        <p role="status">
          A assinatura própria precisa ser habilitada pela administração em Integrações. Os registros existentes
          continuam disponíveis.
        </p>
      ) : (
        podeEnviar && (
          <button
            type="button"
            className="plat-botao"
            disabled={ocupado || !online || !!f.checklistCaptacao.minutaFaltantes.length}
            onClick={() =>
              void executar(async () => {
                setMinuta(await api.crm.fichas.prepararAutorizacao.mutate({ ...base, versao: f.versao }));
                setRevisada(false);
              })
            }
          >
            Revisar autorização para assinatura
          </button>
        )
      )}
      {minuta && (
        <form onSubmit={(e) => void criar(e)}>
          <h5>
            {minuta.assinatura.titulo} · versão {minuta.versao}
          </h5>
          <section className="captacao-texto-assinatura" aria-label="Texto que será assinado">
            {minuta.assinatura.texto.split("\n\n").map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
          <p>
            Proprietário: {f.dados.captacao?.proprietarioNome}. O CPF e o nome usados vêm da ficha salva; corrija a
            ficha se necessário.
          </p>
          <label>
            Entrega do código
            <select
              aria-label="Entrega do código"
              value={canal}
              onChange={(e) => setCanal(e.target.value as typeof canal)}
            >
              <option value="presencial">Presencial, entregue pela equipe</option>
              {situacao.envioPorEmail && <option value="email">E-mail do signatário</option>}
            </select>
          </label>
          {canal === "email" && (
            <label>
              E-mail do proprietário para o código
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} />
            </label>
          )}
          {f.dados.captacao?.possuiConjuge === "sim" && (
            <label>
              <input type="checkbox" checked={conjuge} onChange={(e) => setConjuge(e.target.checked)} />
              Incluir cônjuge identificado na ficha
            </label>
          )}
          {conjuge && canal === "email" && (
            <label>
              E-mail do cônjuge para o código
              <input
                type="email"
                required
                value={emailConjuge}
                onChange={(e) => setEmailConjuge(e.target.value)}
                maxLength={200}
              />
            </label>
          )}
          <label>
            <input type="checkbox" required checked={revisada} onChange={(e) => setRevisada(e.target.checked)} />
            Conferi o texto e os signatários desta versão. Esta revisão prepara o envio e não assina pela pessoa.
          </label>
          <button type="submit" className="plat-botao" disabled={ocupado || !online || !revisada}>
            Criar solicitação de assinatura
          </button>
          <button type="button" disabled={ocupado} onClick={() => setMinuta(null)}>
            Fechar revisão da autorização
          </button>
        </form>
      )}
      {!!links.length && (
        <ul>
          {links.map((l) => (
            <li key={l.link}>
              {l.nome}:{" "}
              <a href={l.link} target="_blank" rel="noreferrer">
                Abrir link individual de assinatura
              </a>
              <p>
                <code className="captacao-link-assinatura">{l.link}</code>
              </p>
            </li>
          ))}
        </ul>
      )}
      {codigo && (
        <p role="status">
          Código presencial: <strong>{codigo}</strong>. Entregue somente à pessoa identificada. Ela deve concluir o
          aceite no próprio link.
        </p>
      )}
      <button type="button" disabled={ocupado || !online} onClick={atualizar}>
        Atualizar assinaturas da ficha
      </button>
      {!envelopes.length && <p>Nenhuma assinatura solicitada para esta ficha.</p>}
      {envelopes.map((e) => (
        <article key={e.id} aria-label={`Assinatura versão ${e.versao}`}>
          <strong>
            {estados[e.estado] ?? e.estado} · versão {e.versao} · {e.codigo}
          </strong>
          {e.versao !== f.versao && (
            <p>Documento de versão anterior. A ficha atual não altera o conteúdo já emitido.</p>
          )}
          <button
            type="button"
            disabled={ocupado || !online}
            onClick={() => void executar(() => baixar(e.id, "original"))}
          >
            Baixar autorização para conferência
          </button>
          {e.pdfPronto && (
            <button
              type="button"
              disabled={ocupado || !online}
              onClick={() => void executar(() => baixar(e.id, "final"))}
            >
              Baixar PDF assinado e evidências
            </button>
          )}
          {e.finalizacaoPendente && podeEnviar && (
            <button
              type="button"
              disabled={ocupado || !online}
              onClick={() =>
                void executar(async () => {
                  await api.documentos.envelopes.finalizar.mutate({ id: e.id });
                  atualizar();
                })
              }
            >
              Concluir preparação do PDF assinado
            </button>
          )}
          <ul>
            {e.signatarios.map((s) => (
              <li key={s.id}>
                {s.nome} · {s.estado === "assinado" ? "Assinado" : s.estado}
                {e.estado === "enviado" && ["pendente", "visualizado"].includes(s.estado) && podeEnviar && (
                  <>
                    <button
                      type="button"
                      disabled={ocupado || !online}
                      onClick={() =>
                        void executar(async () => {
                          const r = await api.documentos.envelopes.novoLink.mutate({ id: e.id, signatarioId: s.id });
                          setLinks([{ nome: s.nome, link: r.link }]);
                          setCodigo("");
                        })
                      }
                    >
                      Renovar link individual
                    </button>
                    {s.canal === "presencial" && (
                      <button
                        type="button"
                        disabled={ocupado || !online}
                        onClick={() =>
                          void executar(async () => {
                            const r = await api.documentos.envelopes.codigoPresencial.mutate({
                              id: e.id,
                              signatarioId: s.id,
                            });
                            setCodigo(r.codigo);
                          })
                        }
                      >
                        Gerar código presencial
                      </button>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
          {e.estado === "enviado" && podeEnviar && (
            <details>
              <summary>Cancelar solicitação</summary>
              <label>
                Motivo do cancelamento
                <input value={motivo} maxLength={300} onChange={(ev) => setMotivo(ev.target.value)} />
              </label>
              <button
                type="button"
                disabled={ocupado || !online || !motivo.trim()}
                onClick={() =>
                  void executar(async () => {
                    await api.documentos.envelopes.cancelar.mutate({ id: e.id, motivo });
                    setLinks([]);
                    setCodigo("");
                    setMotivo("");
                    atualizar();
                  })
                }
              >
                Confirmar cancelamento da solicitação
              </button>
            </details>
          )}
        </article>
      ))}
      <p>
        Assinatura eletrônica com evidências. Certificado pessoal do signatário não é presumido. Documentos,
        titularidade e condições da captação exigem conferência própria.
      </p>
      {aviso && <p role="status">{aviso}</p>}
      {erro && <p role="alert">{erro}</p>}
    </section>
  );
}
