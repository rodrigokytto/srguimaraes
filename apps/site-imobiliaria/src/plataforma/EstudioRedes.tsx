import type { PreferenciasTikTok, RegrasRedes, RevisaoTikTok, VisaoRedes } from "@plataforma/api/estudio-redes";
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel, SITE } from "../lib/api";
import { estudio, type Projeto } from "../lib/estudio";

type Visao = VisaoRedes;
const nomes = {
  pendente: "Na fila",
  aguardando_usuario: "Confirmação exigida pelo TikTok",
  enviando: "Enviando",
  processando: "Processando na rede",
  publicado: "Publicado",
  falhou: "Requer atenção",
  incerto: "Conferir na rede antes de repetir",
  cancelado: "Cancelado",
};
const opcoesVazias: PreferenciasTikTok = {
  privacidade: "",
  comentarios: false,
  dueto: false,
  costura: false,
  marcaPropria: false,
  parceria: false,
  conteudoIA: false,
  aceitouMusica: false,
};
export default function EstudioRedes({ projeto }: { projeto: Projeto }) {
  const [v, setV] = useState<Visao | null>(null),
    [regras, setRegras] = useState<RegrasRedes | null>(null),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [sujo, setSujo] = useState(false);
  const [provedor, setProvedor] = useState<"meta" | "tiktok">("meta"),
    [appid, setAppid] = useState(""),
    [segredo, setSegredo] = useState(""),
    [versao, setVersao] = useState("v25.0"),
    [auditado, setAuditado] = useState(false),
    [dominio, setDominio] = useState(false);
  const [tik, setTik] = useState<RevisaoTikTok | null>(null),
    [op, setOp] = useState(opcoesVazias),
    [legenda, setLegenda] = useState(""),
    [preview, setPreview] = useState("");
  const regrasSujas = useRef(sujo);
  regrasSujas.current = sujo;
  const carregar = useCallback(async () => {
    const d = await estudio<Visao>("/redes");
    setV(d);
    if (!sujo) setRegras(d.regras);
  }, [sujo]);
  useEffect(() => {
    if (!projeto.id || (projeto.render?.id && projeto.render?.estado === "renderizando")) return;
    let vivo = true;
    estudio<Visao>("/redes")
      .then((d) => {
        if (vivo) {
          setV(d);
          if (!regrasSujas.current) setRegras(d.regras);
        }
      })
      .catch((e) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [projeto.id, projeto.render?.id, projeto.render?.estado]);
  useEffect(() => {
    if (!v?.podeGerir || !v.publicacoes.some((p) => ["pendente", "processando"].includes(p.estado))) return;
    const t = setInterval(() => {
      estudio("/redes/processar", "POST", {})
        .then(carregar)
        .catch(() => {});
    }, 30000);
    return () => clearInterval(t);
  }, [v, carregar]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  async function agir(fn: () => Promise<unknown>) {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      await fn();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "A operação não pôde ser concluída.");
    } finally {
      setOcupado(false);
    }
  }
  function alterar(d: Partial<RegrasRedes>) {
    setRegras((r) => (r ? { ...r, ...d } : r));
    setSujo(true);
  }
  async function abrirTikTok(id: string) {
    const d = await estudio<RevisaoTikTok>(`/redes/publicacoes/${id}/tiktok`);
    setTik(d);
    setOp({ ...opcoesVazias });
    setLegenda(d.publicacao.legenda);
    const r = await fetch(`/api/estudio/redes/publicacoes/${id}/video?site=${encodeURIComponent(SITE)}`, {
      headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!r.ok) throw Error("Prévia do filme indisponível.");
    setPreview(URL.createObjectURL(await r.blob()));
  }
  return (
    <section className="ev-card" id="publicacao-redes">
      <h2>Publicação automática nas redes</h2>
      <p className="ev-muted">
        Ao concluir o filme, as regras enviam a versão final às contas selecionadas. Fotos, plantas e documentos
        originais continuam privados. As redes podem levar alguns minutos para processar.
      </p>
      {erro && (
        <p role="alert" className="ev-alert ev-error">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="ev-alert">
          {aviso}
        </p>
      )}
      {!v ? (
        <p>Consultando conexões…</p>
      ) : (
        <>
          {!v.agendador && (
            <p className="ev-muted">A fila automática em segundo plano aguarda ativação do agendador do servidor.</p>
          )}
          {!v.cofre && <p>O armazenamento seguro das credenciais precisa ser configurado antes de conectar contas.</p>}
          <fieldset className="ev-lock" disabled={ocupado || !v.podeGerir}>
            <div className="ev-fields">
              <button
                type="button"
                disabled={!v.cofre || !v.aplicativos.meta.configurado}
                onClick={() =>
                  agir(async () => {
                    const d = await estudio<{ url: string }>("/redes/conectar/meta", "POST", { projeto: projeto.id });
                    window.location.assign(d.url);
                  })
                }
              >
                Conectar Instagram e Facebook
              </button>
              <button
                type="button"
                disabled={!v.cofre || !v.aplicativos.tiktok.configurado}
                onClick={() =>
                  agir(async () => {
                    const d = await estudio<{ url: string }>("/redes/conectar/tiktok", "POST", { projeto: projeto.id });
                    window.location.assign(d.url);
                  })
                }
              >
                Conectar TikTok
              </button>
            </div>
            {!v.contas.length && (
              <p>
                Nenhuma conta conectada. Configure o aplicativo oficial abaixo e autorize as contas nas telas das redes.
              </p>
            )}
            {v.contas.map((a) => (
              <div key={a.id} className="ev-social-account">
                <label className="ev-check">
                  <input
                    type="checkbox"
                    checked={regras?.contas.includes(a.id) ?? false}
                    onChange={(e) =>
                      alterar({
                        contas: e.target.checked
                          ? [...(regras?.contas ?? []), a.id]
                          : (regras?.contas ?? []).filter((i) => i !== a.id),
                      })
                    }
                  />
                  {a.nome} · {a.rede}
                </label>
                <small>Conexão válida até {new Date(a.expiraEm).toLocaleDateString("pt-BR")}</small>
                <button
                  type="button"
                  onClick={() =>
                    agir(async () => {
                      await estudio(`/redes/contas/${a.id}/desconectar`, "POST", {});
                      await carregar();
                    })
                  }
                >
                  Desconectar
                </button>
              </div>
            ))}
            {regras && (
              <>
                <label className="ev-check">
                  <input
                    type="checkbox"
                    checked={regras.automatico}
                    onChange={(e) => alterar({ automatico: e.target.checked })}
                  />
                  Publicar ao concluir, conforme estas regras
                </label>
                <div className="ev-fields">
                  <label>
                    Máximo por dia e por conta
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={regras.maximoPorDia}
                      onChange={(e) => alterar({ maximoPorDia: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Intervalo mínimo em minutos
                    <input
                      type="number"
                      min={10}
                      max={1440}
                      value={regras.intervaloMinutos}
                      onChange={(e) => alterar({ intervaloMinutos: Number(e.target.value) })}
                    />
                  </label>
                </div>
                <label className="ev-check">
                  <input
                    type="checkbox"
                    checked={regras.republicarVersoes}
                    onChange={(e) => alterar({ republicarVersoes: e.target.checked })}
                  />
                  Publicar também novas versões do mesmo projeto
                </label>
                <label>
                  Modelo da legenda
                  <textarea
                    maxLength={1800}
                    value={regras.modeloLegenda}
                    onChange={(e) => alterar({ modeloLegenda: e.target.value })}
                  />
                  <small>
                    Use {"{titulo}"} e {"{chamada}"}. A legenda não inventa informações sobre o imóvel.
                  </small>
                </label>
                <button
                  type="button"
                  disabled={!sujo || !v.cofre}
                  onClick={() =>
                    agir(async () => {
                      await estudio("/redes/regras", "POST", regras);
                      setSujo(false);
                      setAviso("Regras salvas. As próximas exportações seguirão esta configuração.");
                      await carregar();
                    })
                  }
                >
                  Salvar regras de publicação
                </button>
              </>
            )}
            <details className="ev-social-config">
              <summary>Configuração dos aplicativos oficiais</summary>
              <p className="ev-muted">
                Para conectar contas, a empresa precisa dos aplicativos e das permissões das redes. Guarde os dados
                aqui; o segredo é cifrado no servidor e não volta à tela.
              </p>
              <label>
                Aplicativo
                <select
                  value={provedor}
                  onChange={(e) => {
                    setProvedor(e.target.value as "meta" | "tiktok");
                    setSegredo("");
                    setAppid("");
                  }}
                >
                  <option value="meta">Meta · Instagram e Facebook</option>
                  <option value="tiktok">TikTok</option>
                </select>
              </label>
              <label>
                Identificador do aplicativo
                <input value={appid} autoComplete="off" onChange={(e) => setAppid(e.target.value)} />
              </label>
              <label>
                Segredo do aplicativo
                <input
                  type="password"
                  value={segredo}
                  autoComplete="new-password"
                  onChange={(e) => setSegredo(e.target.value)}
                />
              </label>
              {provedor === "meta" ? (
                <label>
                  Versão da API Meta
                  <input value={versao} onChange={(e) => setVersao(e.target.value)} />
                </label>
              ) : (
                <>
                  <label className="ev-check">
                    <input type="checkbox" checked={auditado} onChange={(e) => setAuditado(e.target.checked)} />
                    Aplicativo aprovado na auditoria do TikTok
                  </label>
                  <label className="ev-check">
                    <input type="checkbox" checked={dominio} onChange={(e) => setDominio(e.target.checked)} />
                    Domínio de mídia verificado no TikTok
                  </label>
                  <small>Prefixo de mídia: {v.aplicativos.tiktok.dominioMidia}</small>
                </>
              )}
              <p className="ev-muted">
                Endereço de retorno a cadastrar: <code>{v.aplicativos[provedor].retorno}</code>
              </p>
              <button
                type="button"
                disabled={!v.cofre || !appid || !segredo}
                onClick={() =>
                  agir(async () => {
                    await estudio(`/redes/aplicativos/${provedor}`, "POST", {
                      id: appid,
                      segredo,
                      versao: provedor === "meta" ? versao : undefined,
                      auditado,
                      dominioVerificado: dominio,
                    });
                    setSegredo("");
                    setAppid("");
                    setAviso("Aplicativo salvo. Agora conecte as contas pelas telas oficiais.");
                    await carregar();
                  })
                }
              >
                Salvar aplicativo com segurança
              </button>
              <p>
                <a
                  href={
                    provedor === "meta"
                      ? "https://developers.facebook.com/apps/"
                      : "https://developers.tiktok.com/apps/"
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Abrir painel oficial de aplicativos
                </a>
              </p>
            </details>
          </fieldset>
          <h3>Fila de publicações</h3>
          <p className="ev-muted">
            Instagram exige conta profissional autorizada. O conector de Reels do Facebook aceita esta montagem até 90
            segundos. No TikTok, a privacidade e o consentimento são confirmados em cada envio; publicação pública
            depende da auditoria do aplicativo.
          </p>
          {v.publicacoes.length === 0 ? (
            <p>A fila começa depois de conectar as contas, salvar as regras e concluir um filme.</p>
          ) : (
            v.publicacoes.map((j) => (
              <article key={j.id} className="ev-social-job">
                <strong>
                  {j.rede} · {nomes[j.estado]}
                </strong>
                <p>{j.legenda}</p>
                {j.erro && <p role="status">{j.erro}</p>}
                {j.url && (
                  <a href={j.url} target="_blank" rel="noreferrer">
                    Ver publicação
                  </a>
                )}
                {j.estado === "aguardando_usuario" && (
                  <button
                    type="button"
                    disabled={ocupado || !v.podeGerir}
                    onClick={() => agir(() => abrirTikTok(j.id))}
                  >
                    Revisar envio ao TikTok
                  </button>
                )}
                {["pendente", "aguardando_usuario", "falhou"].includes(j.estado) && (
                  <button
                    type="button"
                    disabled={ocupado || !v.podeGerir}
                    onClick={() =>
                      agir(async () => {
                        await estudio(`/redes/publicacoes/${j.id}/cancelar`, "POST", {});
                        await carregar();
                      })
                    }
                  >
                    Cancelar na fila
                  </button>
                )}
              </article>
            ))
          )}
          {tik && (
            <div className="ev-tiktok-review">
              <h3>Enviar para {tik.criador.creator_nickname}</h3>
              {preview && (
                <video controls src={preview} className="ev-result">
                  <track kind="captions" />
                </video>
              )}
              <label>
                Legenda do TikTok
                <textarea value={legenda} maxLength={2200} onChange={(e) => setLegenda(e.target.value)} />
              </label>
              <label>
                Quem pode ver este vídeo?
                <select value={op.privacidade} onChange={(e) => setOp((o) => ({ ...o, privacidade: e.target.value }))}>
                  <option value="">Escolha a privacidade</option>
                  {tik.criador.privacy_level_options
                    .filter((v) => tik.aplicativo.auditado || v === "SELF_ONLY")
                    .map((v) => (
                      <option key={v} value={v} disabled={v === "SELF_ONLY" && op.parceria}>
                        {v === "SELF_ONLY"
                          ? "Somente eu"
                          : v === "PUBLIC_TO_EVERYONE"
                            ? "Todos"
                            : v === "MUTUAL_FOLLOW_FRIENDS"
                              ? "Amigos"
                              : "Seguidores"}
                      </option>
                    ))}
                </select>
              </label>
              {!tik.aplicativo.auditado && (
                <p>O aplicativo ainda não foi auditado: o TikTok restringe o envio a visualização privada.</p>
              )}
              {(["comentarios", "dueto", "costura"] as const).map((campo, i) => (
                <label className="ev-check" key={campo}>
                  <input
                    type="checkbox"
                    checked={op[campo]}
                    disabled={[tik.criador.comment_disabled, tik.criador.duet_disabled, tik.criador.stitch_disabled][i]}
                    onChange={(e) => setOp((o) => ({ ...o, [campo]: e.target.checked }))}
                  />
                  {["Permitir comentários", "Permitir dueto", "Permitir costura"][i]}
                </label>
              ))}
              <label className="ev-check">
                <input
                  type="checkbox"
                  checked={op.marcaPropria}
                  onChange={(e) => setOp((o) => ({ ...o, marcaPropria: e.target.checked }))}
                />
                Este vídeo divulga minha marca
              </label>
              <label className="ev-check">
                <input
                  type="checkbox"
                  checked={op.parceria}
                  disabled={op.privacidade === "SELF_ONLY"}
                  onChange={(e) => setOp((o) => ({ ...o, parceria: e.target.checked }))}
                />
                Este vídeo contém parceria paga
              </label>
              <label className="ev-check">
                <input
                  type="checkbox"
                  checked={op.conteudoIA}
                  onChange={(e) => setOp((o) => ({ ...o, conteudoIA: e.target.checked }))}
                />
                Conteúdo gerado por inteligência artificial
              </label>
              <label className="ev-check">
                <input
                  type="checkbox"
                  checked={op.aceitouMusica}
                  onChange={(e) => setOp((o) => ({ ...o, aceitouMusica: e.target.checked }))}
                />
                Confirmo o envio e concordo com a confirmação de uso da música do TikTok
              </label>
              <p>
                <a
                  href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                  target="_blank"
                  rel="noreferrer"
                >
                  Confirmação de uso da música
                </a>
                {op.parceria && (
                  <>
                    {" "}
                    ·{" "}
                    <a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noreferrer">
                      Política de conteúdo de marca
                    </a>
                  </>
                )}
              </p>
              <button
                type="button"
                disabled={
                  ocupado ||
                  !op.privacidade ||
                  !op.aceitouMusica ||
                  (!op.marcaPropria && !op.parceria) ||
                  !tik.aplicativo.dominioVerificado
                }
                onClick={() =>
                  agir(async () => {
                    await estudio(`/redes/publicacoes/${tik.publicacao.id}/tiktok`, "POST", { opcoes: op, legenda });
                    setTik(null);
                    setPreview("");
                    await estudio("/redes/processar", "POST", {});
                    await carregar();
                    setAviso("Envio autorizado. O TikTok pode levar alguns minutos para concluir.");
                  })
                }
              >
                Confirmar e enviar este vídeo
              </button>
              <button
                type="button"
                onClick={() => {
                  setTik(null);
                  setPreview("");
                }}
              >
                Fechar revisão
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
