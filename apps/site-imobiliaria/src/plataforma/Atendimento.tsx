import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Lock,
  MessageSquare,
  RotateCcw,
  Send,
  UserCheck,
  XCircle,
} from "lucide-react";
import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./atendimento.css";
import PainelOnboardingMetaWhatsApp from "./PainelOnboardingMetaWhatsApp";

type Resumo = Awaited<ReturnType<typeof api.canais.resumo.query>>;
type ItemConversa = Awaited<ReturnType<typeof api.canais.conversas.listar.query>>[number];
type Aberta = Awaited<ReturnType<typeof api.canais.conversas.abrir.mutate>>;
type Envio = Awaited<ReturnType<typeof api.canais.envios.listar.query>>[number];
type Estado = Resumo["estados"][number];
type Aba = "caixa" | "falhos" | "configuracao";

const ESTADO: Record<Estado, string> = {
  bot: "Com o bot",
  na_fila: "Na fila",
  em_atendimento: "Em atendimento",
  aguardando_cliente: "Aguardando cliente",
  encerrada: "Encerrada",
};
const SLA: Record<ItemConversa["sla"], string> = {
  cumprido: "SLA cumprido",
  dentro: "No prazo",
  vencendo: "SLA vencendo",
  estourado: "SLA estourado",
  nao_se_aplica: "—",
};
const ENVIO: Record<Envio["estado"], string> = {
  pendente: "Pendente",
  enviando: "Enviando",
  enviado: "Enviado",
  entregue: "Entregue",
  lido: "Lido",
  falhou: "Falhou",
};
const hora = (d: string | null | undefined) =>
  d
    ? new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "—";
const novaChave = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

function useAcao() {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const executar = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await fazer();
      setMensagem(sucesso);
      return true;
    } catch (e) {
      setErro(e instanceof Error && e.name === "Error" ? e.message : mensagemErro(e));
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const avisos = (
    <>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {mensagem && (
        <p role="status" className="atd-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

function Vazio({ children }: { children: ReactNode }) {
  return <p className="atd-vazio">{children}</p>;
}

export default function Atendimento() {
  const r = useCarregar(async () => api.canais.resumo.query(), []);
  const [params, _setParams] = useSearchParams();
  const abaParam = params.get("aba") as Aba | null;
  const rotaAtual = typeof window !== "undefined" ? window.location.pathname : "";
  const focoConfiguracao =
    rotaAtual.includes("canais") || rotaAtual.includes("whatsapp") || abaParam === "configuracao";
  const [aba, setAba] = useState<Aba>(focoConfiguracao ? "configuracao" : abaParam || "caixa");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Carregando o atendimento…" />;
  const resumo = r.dados;
  const abas: [Aba, string][] = [
    ["caixa", "Caixa de entrada"],
    ["falhos", "Envios com falha"],
    ["configuracao", "Configuração & Onboarding Meta WhatsApp"],
  ];
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const i = abas.findIndex(([v]) => v === aba);
    const proxima = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
    if (proxima) {
      setAba(proxima[0]);
      document.getElementById(`aba-atd-${proxima[0]}`)?.focus();
    }
  };
  const naoConfigurados = resumo.canais.filter((c) => !c.configurado && !c.exemplo).length;
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">WhatsApp oficial (Cloud API da Meta)</span>
          <h1>Atendimento</h1>
          <p>Conversas da imobiliária, das óticas e da construtora, com fila, responsável, protocolo e SLA.</p>
        </div>
      </header>
      {resumo.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de exemplo.</strong> Sem banco configurado, esta
          tela mostra números e conversas fictícios, guardados só até o servidor reiniciar. Os números de exemplo nunca
          enviam mensagens.
        </p>
      )}
      {(naoConfigurados > 0 || !resumo.webhook.appSecret) && (
        <p className="grupo-aviso" role="note">
          <Lock size={16} aria-hidden="true" />{" "}
          {!resumo.webhook.appSecret
            ? "Webhook sem app secret configurado no servidor: a Meta não consegue entregar mensagens. "
            : ""}
          {naoConfigurados > 0
            ? `${naoConfigurados} número(s) sem token no ambiente: aparecem como "não configurado" e nada é enviado por eles.`
            : ""}{" "}
          Veja docs/ATENDIMENTO-WHATSAPP.md.
        </p>
      )}
      {!resumo.iaConfigurada && (
        <p className="grupo-ajuda">Sem IA configurada: toda mensagem vai direto para a fila humana.</p>
      )}
      <div className="plat-abas" role="tablist" aria-label="Seções do atendimento" onKeyDown={teclado}>
        {abas.map(([v, nome]) => (
          <button
            key={v}
            id={`aba-atd-${v}`}
            type="button"
            role="tab"
            aria-selected={aba === v}
            aria-controls={`painel-atd-${v}`}
            tabIndex={aba === v ? 0 : -1}
            onClick={() => setAba(v)}
          >
            {nome}
          </button>
        ))}
      </div>
      <section role="tabpanel" id={`painel-atd-${aba}`} aria-labelledby={`aba-atd-${aba}`} className="atd-painel">
        {aba === "caixa" && <Caixa resumo={resumo} />}
        {aba === "falhos" && <Falhos resumo={resumo} />}
        {aba === "configuracao" && <Configuracao resumo={resumo} aoSalvar={r.recarregar} />}
      </section>
    </div>
  );
}

function empresasDe(resumo: Resumo) {
  const mapa = new Map<string, string>();
  for (const c of resumo.canais) mapa.set(c.empresaId, c.empresaNome);
  return [...mapa.entries()].map(([id, nome]) => ({ id, nome }));
}
const nomeAtendente = (resumo: Resumo, id: string | null) =>
  !id ? "Sem responsável" : id === resumo.usuarioId ? "Você" : (resumo.atendentes.find((a) => a.id === id)?.nome ?? id);

// ---------- Caixa de entrada ----------

function Caixa({ resumo }: { resumo: Resumo }) {
  const [parametros] = useSearchParams();
  const [empresaId, setEmpresa] = useState("");
  const [estado, setEstado] = useState<Estado | "abertas" | "">("abertas");
  const [responsavel, setResponsavel] = useState("");
  const [sla, setSla] = useState<ItemConversa["sla"] | "">("");
  const [aberta, setAberta] = useState<string | null>(() => {
    const id = parametros.get("conversa");
    return id && /^[a-f0-9-]{36}$/i.test(id) ? id : null;
  });
  const lista = useCarregar(
    async () =>
      api.canais.conversas.listar.query({
        empresaId: empresaId || undefined,
        estado: estado || undefined,
        responsavel: responsavel || undefined,
        sla: sla || undefined,
      }),
    [empresaId, estado, responsavel, sla],
  );
  const empresas = empresasDe(resumo);
  const empresaNome = (id: string) => empresas.find((e) => e.id === id)?.nome ?? "—";
  return (
    <div className="atd-caixa">
      <div className="grupo-cartao atd-lista">
        <div className="grupo-acoes atd-filtros">
          <label>
            Empresa
            <select value={empresaId} onChange={(e) => setEmpresa(e.target.value)}>
              <option value="">Todas</option>
              {empresas.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value as Estado | "abertas" | "")}>
              <option value="abertas">Abertas</option>
              <option value="">Todas</option>
              {resumo.estados.map((s) => (
                <option key={s} value={s}>
                  {ESTADO[s]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Responsável
            <select value={responsavel} onChange={(e) => setResponsavel(e.target.value)}>
              <option value="">Todos</option>
              <option value="meus">Comigo</option>
              <option value="sem">Sem responsável</option>
              {resumo.atendentes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            SLA
            <select value={sla} onChange={(e) => setSla(e.target.value as ItemConversa["sla"] | "")}>
              <option value="">Todos</option>
              <option value="estourado">Estourado</option>
              <option value="vencendo">Vencendo</option>
              <option value="dentro">No prazo</option>
              <option value="cumprido">Cumprido</option>
            </select>
          </label>
        </div>
        {lista.erro ? (
          <Erro mensagem={lista.erro} tentar={lista.recarregar} />
        ) : !lista.dados ? (
          <Carregando texto="Carregando conversas…" />
        ) : lista.dados.length === 0 ? (
          <Vazio>Nenhuma conversa com estes filtros.</Vazio>
        ) : (
          <ul className="atd-conversas" aria-label="Conversas">
            {lista.dados.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={aberta === c.id ? "ativa" : ""}
                  aria-current={aberta === c.id ? "true" : undefined}
                  onClick={() => setAberta(c.id)}
                >
                  <span className="atd-linha">
                    <strong>{c.nome ?? `Final ${c.telefoneFinal}`}</strong>
                    {c.naoLidas > 0 && (
                      <span className="atd-contador">
                        {c.naoLidas}
                        <span className="so-leitor"> não lidas</span>
                      </span>
                    )}
                  </span>
                  <span className="atd-linha atd-meta">
                    <span>{c.protocolo}</span>
                    <span>{empresaNome(c.empresaId)}</span>
                  </span>
                  <span className="atd-linha">
                    <span className={`atd-estado ${c.estado}`}>{ESTADO[c.estado]}</span>
                    <span className={`atd-sla ${c.sla}`}>{SLA[c.sla]}</span>
                  </span>
                  <span className="atd-linha atd-meta">
                    <span>{nomeAtendente(resumo, c.responsavelId)}</span>
                    <span>{hora(c.ultimaMensagemEm)}</span>
                  </span>
                  {c.exemplo && <span className="atd-meta">Exemplo</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="grupo-cartao atd-detalhe">
        {aberta ? (
          <Conversa key={aberta} id={aberta} resumo={resumo} aoMudar={lista.recarregar} />
        ) : (
          <Vazio>Escolha uma conversa para ver o histórico. Abrir uma conversa registra a sua leitura (LGPD).</Vazio>
        )}
      </div>
    </div>
  );
}

function Conversa({ id, resumo, aoMudar }: { id: string; resumo: Resumo; aoMudar: () => void }) {
  const [dados, setDados] = useState<Aberta | null>(null);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: "versao" força nova leitura (e nova trilha de leitura) após cada ação
  useEffect(() => {
    let vivo = true;
    setErro("");
    api.canais.conversas.abrir
      .mutate({ id })
      .then((d) => vivo && setDados(d))
      .catch((e) => vivo && setErro(mensagemErro(e)));
    return () => {
      vivo = false;
    };
  }, [id, versao]);
  const recarregar = () => {
    setVersao((v) => v + 1);
    aoMudar();
  };
  const acao = useAcao();
  if (erro) return <Erro mensagem={erro} tentar={() => setVersao((v) => v + 1)} />;
  if (!dados) return <Carregando texto="Abrindo conversa…" />;
  const c = dados.conversa;
  const canal = resumo.canais.find((x) => x.id === c.canalId);
  const estadoEnvio = new Map(dados.envios.map((e) => [e.id, e]));
  const p = resumo.permissoes;
  const meu = c.responsavelId === resumo.usuarioId;
  const podeAgir = p.atender && c.estado !== "encerrada" && (!c.responsavelId || meu || p.supervisionar);
  const sugestao = [...dados.mensagens].reverse().find((m) => m.direcao === "sugestao")?.texto ?? null;
  return (
    <div className="atd-conversa">
      <div className="grupo-topo">
        <div>
          <h2>
            {c.nomePerfil ?? "Cliente"} · {c.protocolo}
          </h2>
          <p className="grupo-ajuda">
            {canal ? `${canal.empresaNome} · ${canal.nome}` : "Número removido"} · {ESTADO[c.estado]} ·{" "}
            {nomeAtendente(resumo, c.responsavelId)}
            {c.pessoaId ? " · vinculado ao Cliente 360" : " · sem cadastro no Cliente 360"}
          </p>
          {c.motivoFila && <p className="grupo-ajuda">Motivo da fila: {c.motivoFila}</p>}
        </div>
        <div className="atd-indicadores">
          <span className={`atd-janela ${dados.janela.aberta ? "aberta" : "fechada"}`}>
            <Clock aria-hidden="true" />
            {dados.janela.aberta
              ? `Janela de 24 h aberta até ${hora(dados.janela.fechaEm)}`
              : "Janela de 24 h fechada: só template"}
          </span>
          <span className={`atd-sla ${dados.sla}`}>{SLA[dados.sla]}</span>
        </div>
      </div>
      {acao.avisos}
      <ol className="atd-mensagens" aria-label="Histórico da conversa">
        {dados.mensagens.map((m) => {
          const envio = m.envioId ? estadoEnvio.get(m.envioId) : null;
          return (
            <li key={m.id} className={`atd-msg ${m.direcao}`}>
              <div className="atd-msg-topo">
                <span>
                  {m.direcao === "entrada"
                    ? "Cliente"
                    : m.direcao === "nota"
                      ? `Nota interna · ${m.autor}`
                      : m.direcao === "sugestao"
                        ? "Sugestão do bot (não enviada)"
                        : m.autor === "bot"
                          ? "Bot"
                          : m.autor}
                </span>
                <time dateTime={m.em}>{hora(m.em)}</time>
              </div>
              {m.sensivel && (
                <p className="atd-sensivel">
                  <Lock aria-hidden="true" /> Possível dado de saúde (receita): fica só nesta conversa. Não copie para
                  outros sistemas nem para agentes.
                </p>
              )}
              {m.expurgada ? (
                <p className="grupo-ajuda">Conteúdo expurgado pela retenção.</p>
              ) : m.tipo === "imagem" || m.tipo === "documento" ? (
                <p>
                  [{m.tipo === "imagem" ? "Imagem" : "Documento"} recebido — guardamos só a referência da mídia]
                  {m.texto ? ` ${m.texto}` : ""}
                </p>
              ) : m.tipo === "audio" && !m.texto ? (
                <p>[Áudio recebido — transcrição indisponível]</p>
              ) : (
                <p className="atd-texto">{m.texto ?? "[mensagem sem texto]"}</p>
              )}
              {m.transcrita && <p className="grupo-ajuda">Transcrição automática do áudio.</p>}
              {envio && (
                <p className={`atd-envio ${envio.estado}`}>
                  {ENVIO[envio.estado]}
                  {envio.ultimoErro ? ` · ${envio.ultimoErro}` : ""}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {p.atender && c.estado !== "encerrada" && (
        <div className="grupo-acoes">
          {!meu && (!c.responsavelId || p.supervisionar) && (
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() =>
                void acao
                  .executar(() => api.canais.conversas.assumir.mutate({ id }), "Conversa assumida.")
                  .then((ok) => ok && recarregar())
              }
            >
              <UserCheck aria-hidden="true" /> Assumir
            </button>
          )}
          {podeAgir && (
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() => {
                if (!window.confirm(`Encerrar o atendimento ${c.protocolo}?`)) return;
                void acao
                  .executar(() => api.canais.conversas.encerrar.mutate({ id }), "Atendimento encerrado.")
                  .then((ok) => ok && recarregar());
              }}
            >
              <XCircle aria-hidden="true" /> Encerrar
            </button>
          )}
        </div>
      )}
      {podeAgir && (
        <>
          <Resposta
            id={id}
            resumo={resumo}
            canalId={c.canalId}
            janelaAberta={dados.janela.aberta}
            sugestao={sugestao}
            aoEnviar={recarregar}
          />
          <Transferir id={id} resumo={resumo} empresaAtual={c.empresaId} aoTransferir={recarregar} />
        </>
      )}
      {p.atender && c.estado !== "encerrada" && <Nota id={id} aoSalvar={recarregar} />}
      {!podeAgir && c.estado !== "encerrada" && p.atender && (
        <p className="grupo-ajuda">Esta conversa está com outra pessoa. Só a supervisão pode agir nela.</p>
      )}
      <details className="atd-historico">
        <summary>Histórico do atendimento</summary>
        <ul>
          {c.historico.map((h, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: o histórico só cresce no fim, a posição é estável
            <li key={`${h.em}-${i}`}>
              {hora(h.em)} · {h.acao} · {h.autor}
              {h.detalhe ? ` · ${h.detalhe}` : ""}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function Resposta(props: {
  id: string;
  resumo: Resumo;
  canalId: string;
  janelaAberta: boolean;
  sugestao: string | null;
  aoEnviar: () => void;
}) {
  const [modo, setModo] = useState<"texto" | "template">(props.janelaAberta ? "texto" : "template");
  const [texto, setTexto] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [variaveis, setVariaveis] = useState<string[]>([]);
  const [chave, setChave] = useState(novaChave);
  const acao = useAcao();
  const templates = useMemo(
    () =>
      props.resumo.templates.filter((t) => t.situacao === "aprovado" && (!t.canalId || t.canalId === props.canalId)),
    [props.resumo.templates, props.canalId],
  );
  const tpl = templates.find((t) => t.id === templateId);
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const conteudo =
      modo === "texto"
        ? { tipo: "texto" as const, texto }
        : { tipo: "template" as const, templateId, variaveis: variaveis.slice(0, tpl?.variaveis ?? 0) };
    const ok = await acao.executar(
      () => api.canais.conversas.responder.mutate({ id: props.id, chave, conteudo }),
      "Mensagem na fila de saída.",
    );
    if (ok) {
      setTexto("");
      setVariaveis([]);
      setChave(novaChave());
      props.aoEnviar();
    }
  };
  return (
    <form className="grupo-form atd-resposta" onSubmit={enviar} aria-label="Responder ao cliente">
      <fieldset>
        <legend>Responder</legend>
        <fieldset className="inteiro grupo-modo">
          <legend className="so-leitor">Tipo de mensagem</legend>
          <button
            type="button"
            className="plat-botao sec peq"
            aria-pressed={modo === "texto"}
            disabled={!props.janelaAberta}
            onClick={() => setModo("texto")}
          >
            Texto livre
          </button>
          <button
            type="button"
            className="plat-botao sec peq"
            aria-pressed={modo === "template"}
            onClick={() => setModo("template")}
          >
            Template aprovado
          </button>
        </fieldset>
        {!props.janelaAberta && (
          <p className="inteiro grupo-ajuda">
            Fora da janela de 24 h a Meta só aceita template aprovado. Texto livre volta quando o cliente escrever.
          </p>
        )}
        {modo === "texto" ? (
          <label className="inteiro">
            Mensagem
            <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={3} maxLength={4096} required />
            {props.sugestao && (
              <button type="button" className="plat-botao sec peq" onClick={() => setTexto(props.sugestao ?? "")}>
                Usar a sugestão do bot (revise antes de enviar)
              </button>
            )}
          </label>
        ) : (
          <>
            <label className="inteiro">
              Template
              <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} required>
                <option value="">Escolha…</option>
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome} ({t.idioma}) · {t.categoria === "marketing" ? "marketing — mensagem ativa" : t.categoria}
                  </option>
                ))}
              </select>
            </label>
            {tpl && (
              <>
                <p className="inteiro grupo-ajuda">{tpl.corpo}</p>
                {tpl.categoria === "marketing" && (
                  <p className="inteiro grupo-ajuda">
                    Mensagem ativa: o envio confere consentimento, descadastro e o limite de contato do grupo (4 em 30
                    dias, 48 h entre contatos).
                  </p>
                )}
                {Array.from({ length: tpl.variaveis }, (_, i) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: as variáveis do template são posicionais ({{1}}, {{2}}…)
                  <label key={i}>
                    Variável {`{{${i + 1}}}`}
                    <input
                      value={variaveis[i] ?? ""}
                      required
                      maxLength={500}
                      onChange={(e) => {
                        const v = [...variaveis];
                        v[i] = e.target.value;
                        setVariaveis(v);
                      }}
                    />
                  </label>
                ))}
              </>
            )}
            {templates.length === 0 && (
              <p className="inteiro grupo-ajuda">Nenhum template aprovado para este número.</p>
            )}
          </>
        )}
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao" disabled={acao.ocupado}>
            <Send aria-hidden="true" /> Enviar
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </fieldset>
    </form>
  );
}

function Transferir(props: { id: string; resumo: Resumo; empresaAtual: string; aoTransferir: () => void }) {
  const [para, setPara] = useState("");
  const [empresa, setEmpresa] = useState(props.empresaAtual);
  const [motivo, setMotivo] = useState("");
  const acao = useAcao();
  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await acao.executar(
      () =>
        api.canais.conversas.transferir.mutate({
          id: props.id,
          paraUsuarioId: para || null,
          paraEmpresaId: empresa,
          motivo,
        }),
      "Conversa transferida.",
    );
    if (ok) {
      setMotivo("");
      props.aoTransferir();
    }
  };
  return (
    <details className="atd-bloco">
      <summary>
        <ArrowRightLeft aria-hidden="true" /> Transferir
      </summary>
      <form className="grupo-form" onSubmit={enviar}>
        <label>
          Para
          <select value={para} onChange={(e) => setPara(e.target.value)}>
            <option value="">Fila (sem responsável)</option>
            {props.resumo.atendentes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nome}
              </option>
            ))}
          </select>
        </label>
        <label>
          Empresa
          <select value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
            {empresasDe(props.resumo).map((x) => (
              <option key={x.id} value={x.id}>
                {x.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="inteiro">
          Motivo
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} minLength={3} maxLength={300} required />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
            Transferir
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </form>
    </details>
  );
}

function Nota({ id, aoSalvar }: { id: string; aoSalvar: () => void }) {
  const [texto, setTexto] = useState("");
  const acao = useAcao();
  return (
    <details className="atd-bloco">
      <summary>
        <MessageSquare aria-hidden="true" /> Nota interna
      </summary>
      <form
        className="grupo-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await acao.executar(() => api.canais.conversas.nota.mutate({ id, texto }), "Nota registrada.")) {
            setTexto("");
            aoSalvar();
          }
        }}
      >
        <label className="inteiro">
          Nota (não vai para o cliente)
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={2000} required />
        </label>
        <div className="inteiro grupo-acoes">
          <button type="submit" className="plat-botao sec" disabled={acao.ocupado}>
            Salvar nota
          </button>
        </div>
        <div className="inteiro">{acao.avisos}</div>
      </form>
    </details>
  );
}

// ---------- Envios com falha ----------

function Falhos({ resumo }: { resumo: Resumo }) {
  const envios = useCarregar(async () => api.canais.envios.listar.query({ estado: "falhou" }), []);
  const acao = useAcao();
  const canal = (id: string) => resumo.canais.find((c) => c.id === id)?.nome ?? "—";
  return (
    <div className="grupo-cartao">
      <div className="grupo-topo">
        <h2>Envios com falha</h2>
        <button type="button" className="plat-botao sec peq" onClick={envios.recarregar}>
          Atualizar
        </button>
      </div>
      <p className="grupo-ajuda">
        Falhas temporárias são tentadas de novo sozinhas (até 5 vezes). O reprocesso manual registra quem pediu e quando
        {resumo.permissoes.supervisionar ? "." : " e é feito pela supervisão."}
      </p>
      {acao.avisos}
      {envios.erro ? (
        <Erro mensagem={envios.erro} tentar={envios.recarregar} />
      ) : !envios.dados ? (
        <Carregando texto="Carregando envios…" />
      ) : envios.dados.length === 0 ? (
        <Vazio>Nenhum envio com falha.</Vazio>
      ) : (
        <div className="atd-tabela-rolagem">
          <table className="atd-tabela">
            <caption className="so-leitor">Envios com falha</caption>
            <thead>
              <tr>
                <th scope="col">Protocolo</th>
                <th scope="col">Número</th>
                <th scope="col">Tipo</th>
                <th scope="col">Erro</th>
                <th scope="col">Tentativas</th>
                <th scope="col">Reprocessos</th>
                {resumo.permissoes.supervisionar && <th scope="col">Ação</th>}
              </tr>
            </thead>
            <tbody>
              {envios.dados.map((e) => (
                <tr key={e.id}>
                  <td>{e.protocolo}</td>
                  <td>{canal(e.canalId)}</td>
                  <td>{e.tipo === "template" ? `Template ${e.template?.nome ?? ""}` : "Texto"}</td>
                  <td>{e.ultimoErro ?? "—"}</td>
                  <td className="num">{e.tentativas}</td>
                  <td>
                    {e.reprocessos.length === 0
                      ? "—"
                      : e.reprocessos.map((r) => (
                          <div key={r.em}>
                            {nomeAtendente(resumo, r.por)} · {hora(r.em)}
                          </div>
                        ))}
                  </td>
                  {resumo.permissoes.supervisionar && (
                    <td>
                      <button
                        type="button"
                        className="plat-botao sec peq"
                        disabled={acao.ocupado}
                        onClick={() =>
                          void acao
                            .executar(
                              () => api.canais.envios.reprocessar.mutate({ id: e.id }),
                              `Envio do protocolo ${e.protocolo} reprocessado.`,
                            )
                            .then((ok) => ok && envios.recarregar())
                        }
                      >
                        <RotateCcw aria-hidden="true" /> Reprocessar
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------- Configuração ----------

function Configuracao({ resumo, aoSalvar }: { resumo: Resumo; aoSalvar: () => void }) {
  const acao = useAcao();
  const texto = (f: FormData, n: string) => String(f.get(n) ?? "").trim();
  const salvarCanal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      () =>
        api.canais.configuracao.salvarCanal.mutate({
          empresaId: texto(f, "empresaId"),
          empresaTipo: texto(f, "empresaTipo") as "imobiliaria" | "otica" | "construtora" | "outra",
          empresaNome: texto(f, "empresaNome"),
          nome: texto(f, "nome"),
          phoneNumberId: texto(f, "phoneNumberId"),
          numeroExibicao: texto(f, "numeroExibicao"),
          tokenRef: texto(f, "tokenRef").toUpperCase(),
          botAtivo: f.get("botAtivo") === "on",
          ativo: true,
          siteChave: texto(f, "siteChave") || null,
        }),
      "Número salvo. O token continua só no ambiente do servidor.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  const salvarTemplate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const ok = await acao.executar(
      () =>
        api.canais.configuracao.salvarTemplate.mutate({
          canalId: texto(f, "canalId") || null,
          nome: texto(f, "nome"),
          idioma: texto(f, "idioma") || "pt_BR",
          categoria: texto(f, "categoria") as "marketing" | "utilidade" | "autenticacao",
          situacao: texto(f, "situacao") as "aprovado" | "pendente" | "rejeitado",
          corpo: texto(f, "corpo"),
        }),
      "Template salvo.",
    );
    if (ok) {
      form.reset();
      aoSalvar();
    }
  };
  const salvarGeral = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (
      await acao.executar(
        () =>
          api.canais.configuracao.salvar.mutate({
            retencaoDias: Number(texto(f, "retencaoDias")),
            slaPrimeiraRespostaMin: Number(texto(f, "slaPrimeiraRespostaMin")),
          }),
        "Configuração salva.",
      )
    )
      aoSalvar();
  };
  return (
    <div className="atd-config">
      {acao.avisos}
      <PainelOnboardingMetaWhatsApp />
      <div className="grupo-cartao">
        <h2>Números de WhatsApp</h2>
        <p className="grupo-ajuda">
          Webhook: {resumo.webhook.appSecret ? "app secret configurado" : "app secret ausente"} ·{" "}
          {resumo.webhook.tokenVerificacao ? "token de verificação configurado" : "token de verificação ausente"} ·
          endereço <code>/canais/whatsapp/webhook</code>. Segredos nunca aparecem nesta tela.
        </p>
        {resumo.canais.length === 0 ? (
          <Vazio>Nenhum número cadastrado.</Vazio>
        ) : (
          <div className="atd-tabela-rolagem">
            <table className="atd-tabela">
              <caption className="so-leitor">Números cadastrados</caption>
              <thead>
                <tr>
                  <th scope="col">Número</th>
                  <th scope="col">Empresa</th>
                  <th scope="col">phone_number_id</th>
                  <th scope="col">Referência do token</th>
                  <th scope="col">Bot</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {resumo.canais.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.nome}
                      <div className="grupo-ajuda">{c.numeroExibicao}</div>
                    </td>
                    <td>{c.empresaNome}</td>
                    <td className="num">{c.phoneNumberId}</td>
                    <td>
                      <code>{c.tokenRef}</code>
                    </td>
                    <td>{c.botAtivo ? "Ligado" : "Desligado"}</td>
                    <td>
                      {c.exemplo ? (
                        <span className="grupo-status rascunho">Exemplo</span>
                      ) : c.configurado ? (
                        <span className="grupo-status validada">
                          <CheckCircle2 size={14} aria-hidden="true" /> Configurado
                        </span>
                      ) : (
                        <span className="grupo-status falha">Não configurado</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <form className="grupo-form" onSubmit={salvarCanal} aria-label="Cadastrar número">
          <fieldset>
            <legend>Cadastrar número</legend>
            <label>
              Nome do número
              <input name="nome" required minLength={2} maxLength={120} placeholder="Loja Centro" />
            </label>
            <label>
              Número exibido
              <input name="numeroExibicao" required minLength={8} maxLength={30} placeholder="+55 65 …" />
            </label>
            <label>
              Empresa (nome)
              <input name="empresaNome" required minLength={2} maxLength={120} />
            </label>
            <label>
              Tipo de empresa
              <select name="empresaTipo" required>
                <option value="imobiliaria">Imobiliária</option>
                <option value="otica">Ótica</option>
                <option value="construtora">Construtora</option>
                <option value="outra">Outra</option>
              </select>
            </label>
            <label>
              Id da empresa no grupo
              <input
                name="empresaId"
                required
                pattern="[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}"
                placeholder="uuid da empresa"
              />
            </label>
            <label>
              phone_number_id (painel da Meta)
              <input name="phoneNumberId" required pattern="\d{6,30}" inputMode="numeric" />
            </label>
            <label>
              Nome da variável do token
              <input
                name="tokenRef"
                required
                pattern="WHATSAPP_TOKEN_[A-Za-z0-9_]{1,60}"
                placeholder="WHATSAPP_TOKEN_OTICA_CENTRO"
              />
              <span className="grupo-ajuda">Só o nome. O token vai no Secret Manager, nunca aqui.</span>
            </label>
            <label>
              Chave do site (imobiliária, opcional)
              <input name="siteChave" maxLength={120} />
            </label>
            <label className="atd-check">
              <input type="checkbox" name="botAtivo" /> Bot com IA responde primeiro
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                Salvar número
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="grupo-cartao">
        <h2>Templates</h2>
        <p className="grupo-ajuda">
          Cadastre aqui o template exatamente como foi aprovado no WhatsApp Manager (nome, idioma, corpo com {"{{1}}"}
          …). Marketing é mensagem ativa: exige consentimento e respeita o limite de contato do grupo.
        </p>
        {resumo.templates.length === 0 ? (
          <Vazio>Nenhum template cadastrado.</Vazio>
        ) : (
          <ul className="atd-templates">
            {resumo.templates.map((t) => (
              <li key={t.id}>
                <strong>{t.nome}</strong> · {t.idioma} · {t.categoria} ·{" "}
                <span
                  className={`grupo-status ${t.situacao === "aprovado" ? "validada" : t.situacao === "pendente" ? "pendente" : "falha"}`}
                >
                  {t.situacao}
                </span>
                <div className="grupo-ajuda">{t.corpo}</div>
              </li>
            ))}
          </ul>
        )}
        <form className="grupo-form" onSubmit={salvarTemplate} aria-label="Cadastrar template">
          <fieldset>
            <legend>Cadastrar template</legend>
            <label>
              Nome na Meta
              <input name="nome" required pattern="[a-z0-9_]{1,512}" placeholder="oculos_pronto" />
            </label>
            <label>
              Idioma
              <input name="idioma" defaultValue="pt_BR" pattern="[a-z]{2,3}(_[A-Z]{2})?" />
            </label>
            <label>
              Categoria
              <select name="categoria" required>
                <option value="utilidade">Utilidade</option>
                <option value="marketing">Marketing</option>
                <option value="autenticacao">Autenticação</option>
              </select>
            </label>
            <label>
              Situação na Meta
              <select name="situacao" required>
                <option value="aprovado">Aprovado</option>
                <option value="pendente">Pendente</option>
                <option value="rejeitado">Rejeitado</option>
              </select>
            </label>
            <label>
              Número
              <select name="canalId">
                <option value="">Todos os números</option>
                {resumo.canais.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </label>
            <label className="inteiro">
              Corpo
              <textarea name="corpo" required minLength={2} maxLength={1024} rows={3} />
            </label>
            <div className="inteiro grupo-acoes">
              <button type="submit" className="plat-botao" disabled={acao.ocupado}>
                Salvar template
              </button>
            </div>
          </fieldset>
        </form>
      </div>

      <div className="grupo-cartao">
        <h2>Retenção e SLA</h2>
        <form className="grupo-form" onSubmit={salvarGeral} aria-label="Retenção e SLA">
          <label>
            Retenção das mensagens de conversas encerradas (dias)
            <input
              name="retencaoDias"
              type="number"
              min={30}
              max={3650}
              defaultValue={resumo.configuracao.retencaoDias}
              required
            />
          </label>
          <label>
            SLA de primeira resposta (minutos)
            <input
              name="slaPrimeiraRespostaMin"
              type="number"
              min={1}
              max={1440}
              defaultValue={resumo.configuracao.slaPrimeiraRespostaMin}
              required
            />
          </label>
          <div className="inteiro grupo-acoes">
            <button type="submit" className="plat-botao" disabled={acao.ocupado}>
              Salvar
            </button>
            <button
              type="button"
              className="plat-botao sec"
              disabled={acao.ocupado}
              onClick={() => {
                if (!window.confirm("Apagar o conteúdo das conversas encerradas fora do prazo de retenção?")) return;
                void acao.executar(() => api.canais.configuracao.expurgar.mutate(), "Expurgo concluído.");
              }}
            >
              Aplicar retenção agora
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
