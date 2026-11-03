import { AlertTriangle, CheckCircle2, ExternalLink, Info, Lightbulb, RefreshCw, XCircle } from "lucide-react";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { ResumoAvisos } from "./AvisosEquipe";
import { Carregando, Erro } from "./comum";
import { CapturaConcorrente, ConstrutorasRegiao } from "./MercadoConcorrentes";
import "./mercado-diario.css";
import { OfertasImobiliarias } from "./OfertasImobiliarias";
import { SaudeFontesMercado } from "./PrioridadesOperacionais";
import { TerritorioTga } from "./TerritorioTga";

/*
 * Mercado do dia: o que a rotina diária (6h40, Cuiabá) viu no radar regional, o estado de cada fonte e as
 * tarefas de preço que o analista propôs. O agente só propõe: quem aprova é a equipe, e o preço muda no
 * cadastro do imóvel (decisão 6 de 23/10/2026).
 */

type Ultima = NonNullable<Awaited<ReturnType<typeof api.leiloes.mercado.rotina.ultima.query>>>;
type Tarefa = Awaited<ReturnType<typeof api.leiloes.mercado.tarefas.listar.query>>[number];

const reais = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(v);
const pct = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : `${v > 0 ? "+" : ""}${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
const diaBr = (iso: string) => iso.split("-").reverse().join("/");
const quando = (s: string | undefined) =>
  s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" }) : "—";
const POSICAO: Record<string, string> = { acima: "Acima da faixa", dentro: "Na faixa", abaixo: "Abaixo da faixa" };
const ALERTA: Record<string, string> = { falha: "Falhou", sem_coleta: "Não coletou", queda_volume: "Queda de volume" };

function Icone({ nivel }: { nivel: string }) {
  return nivel === "atencao" ? (
    <AlertTriangle aria-hidden="true" />
  ) : nivel === "oportunidade" ? (
    <Lightbulb aria-hidden="true" />
  ) : (
    <Info aria-hidden="true" />
  );
}

function CartaoTarefa({ t, pode, aoDecidir }: { t: Tarefa; pode: boolean; aoDecidir: () => void }) {
  const [motivo, setMotivo] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [erro, setErro] = useState("");
  const decidir = async (decisao: "aprovada" | "recusada") => {
    setOcupado(true);
    setErro("");
    try {
      await api.leiloes.mercado.tarefas.decidir.mutate({ site: SITE, id: t.id, decisao, motivo: motivo || undefined });
      aoDecidir();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <article className={`mdi-tarefa ${t.estado}`}>
      <header>
        <h3>
          <a href={t.url} target="_blank" rel="noreferrer">
            {t.titulo} <ExternalLink aria-hidden="true" />
          </a>
        </h3>
        <span className="mdi-selo">{t.estado === "pendente" ? `${t.diasAcima} dias acima` : t.estado}</span>
      </header>
      <dl className="mdi-numeros">
        <div>
          <dt>Preço atual</dt>
          <dd>{reais(t.precoAtual)}</dd>
        </div>
        <div>
          <dt>Sugerido (teto da faixa)</dt>
          <dd>{reais(t.precoSugerido)}</dd>
        </div>
        <div>
          <dt>Faixa do mercado</dt>
          <dd>
            {reais(t.faixa.p25)} a {reais(t.faixa.p75)}
          </dd>
        </div>
        <div>
          <dt>Contra a mediana</dt>
          <dd>{pct(t.diferencaMedianaPct)}</dd>
        </div>
      </dl>
      <p>{t.justificativa}</p>
      {t.comparaveis.length > 0 && (
        <details>
          <summary>{t.comparaveis.length} anúncios comparáveis</summary>
          <ul className="mdi-comparaveis">
            {t.comparaveis.map((c) => (
              <li key={c.url}>
                <a href={c.url} target="_blank" rel="noreferrer">
                  {c.fonte}
                </a>{" "}
                · {reais(c.preco)}
                {c.area ? ` · ${c.area.toLocaleString("pt-BR")} m²` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
      {t.estado === "pendente" ? (
        pode ? (
          <div className="mdi-decisao">
            <label>
              Observação (opcional)
              <input value={motivo} maxLength={300} onChange={(e) => setMotivo(e.target.value)} />
            </label>
            <div className="mdi-botoes">
              <button type="button" disabled={ocupado} onClick={() => decidir("aprovada")}>
                <CheckCircle2 aria-hidden="true" /> Aprovar ajuste
              </button>
              <button type="button" className="secundario" disabled={ocupado} onClick={() => decidir("recusada")}>
                <XCircle aria-hidden="true" /> Manter preço
              </button>
            </div>
            <small>
              Aprovar só registra a decisão. O preço muda no{" "}
              <Link to={`/painel/imoveis/${t.imovelId}`}>cadastro do imóvel</Link>.
            </small>
            {erro && <p className="mdi-erro">{erro}</p>}
          </div>
        ) : (
          <small>Quem aprova é o corretor ou o gestor com permissão de editar imóveis.</small>
        )
      ) : (
        <small>
          {t.estado === "expirada" ? "Expirou sem decisão" : `Decidida por ${t.decididaPor ?? "equipe"}`} ·{" "}
          {quando(t.decididaEm ?? t.validaAte)}
          {t.motivo ? ` · ${t.motivo}` : ""}
        </small>
      )}
    </article>
  );
}

export function MercadoDiario() {
  const [parametros] = useSearchParams();
  const fonteDireta = parametros.get("fonte");
  const ambiente = useAmbiente(),
    podeRodar = temPermissao(ambiente, "integracoes.verificar"),
    podeDecidir = temPermissao(ambiente, "imobiliaria.imovel.gravar");
  const r = useCarregar<[Ultima | null, Tarefa[]]>(
    () =>
      fonteDireta
        ? Promise.resolve([null, []])
        : Promise.all([
            api.leiloes.mercado.rotina.ultima.query({ site: SITE }),
            api.leiloes.mercado.tarefas.listar.query({ site: SITE }),
          ]),
    [fonteDireta],
  );
  const [ocupado, setOcupado] = useState(false),
    [aviso, setAviso] = useState(""),
    [erro, setErro] = useState(""),
    [verDecididas, setVerDecididas] = useState(false);
  const rodar = async () => {
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      const x = await api.leiloes.mercado.rotina.executar.mutate({ site: SITE, confirmado: true });
      setAviso(
        `Rotina de ${diaBr(x.dia)} concluída: ${x.novasTarefas} tarefa(s) nova(s), ${x.alertas.length} alerta(s).`,
      );
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  if (fonteDireta)
    return (
      <section className="mercado-diario">
        <h1>Conferir fonte do mercado</h1>
        <Link className="plat-botao sec" to="/plataforma">
          Voltar às decisões de hoje
        </Link>
        {temPermissao(ambiente, "integracoes.ler") ? (
          <SaudeFontesMercado />
        ) : (
          <p>Acesso ao diagnóstico exige leitura de integrações.</p>
        )}
      </section>
    );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Lendo a rotina do mercado…" />;
  const [ultima, tarefas] = r.dados as [Ultima | null, Tarefa[]];
  const pendentes = tarefas.filter((t) => t.estado === "pendente");
  const decididas = tarefas.filter((t) => t.estado !== "pendente");
  const unidades = ultima
    ? [...ultima.snapshot.unidades].sort((a, b) => (b.diferencaMedianaPct ?? -999) - (a.diferencaMedianaPct ?? -999))
    : [];
  return (
    <section className="mercado-diario">
      <header className="mdi-topo">
        <div>
          <p className="mdi-sobre">Radar regional · coleta e análise do mercado</p>
          <h1>Mercado do dia{ultima ? ` · ${diaBr(ultima.dia)}` : ""}</h1>
          <p>
            Nossas unidades contra imobiliárias, construtoras e portais da região, no mesmo padrão. Detalhe por imóvel e
            bairro no <Link to="/plataforma/grafo">grafo</Link>; fontes em{" "}
            <Link to="/plataforma/integracoes">Integrações</Link>.
          </p>
        </div>
        {podeRodar && (
          <button type="button" onClick={rodar} disabled={ocupado}>
            <RefreshCw aria-hidden="true" /> {ocupado ? "Rodando…" : "Rodar a rotina agora"}
          </button>
        )}
      </header>
      <p className="mdi-vazio">
        O horário automático depende do executor configurado. Esta tela mostra análises registradas; não confirma a
        ativação da agenda externa. Ao executar a rotina, avisos internos só são enviados se os canais da equipe
        estiverem configurados.
      </p>
      {aviso && <p className="mdi-aviso">{aviso}</p>}
      {erro && <p className="mdi-erro">{erro}</p>}
      <ResumoAvisos />
      <SaudeFontesMercado />
      <TerritorioTga />
      <OfertasImobiliarias />
      {!ultima ? (
        <p className="mdi-vazio">
          Ainda não há uma análise registrada. Confira a coleta e o agendamento em Integrações ou execute a rotina
          agora.
        </p>
      ) : (
        <>
          <dl className="mdi-resumo">
            <div>
              <dt>Referências externas</dt>
              <dd>{ultima.snapshot.mercado.anuncios.toLocaleString("pt-BR")}</dd>
            </div>
            <div>
              <dt>Novos hoje</dt>
              <dd>{ultima.snapshot.mercado.novosHoje.toLocaleString("pt-BR")}</dd>
            </div>
            <div>
              <dt>Baixaram de preço</dt>
              <dd>{ultima.snapshot.mercado.quedasHoje.toLocaleString("pt-BR")}</dd>
            </div>
            <div>
              <dt>Nossas acima da faixa</dt>
              <dd>{unidades.filter((u) => u.posicao === "acima").length}</dd>
            </div>
            <div>
              <dt>Tarefas pendentes</dt>
              <dd>{pendentes.length}</dd>
            </div>
          </dl>
          {(ultima.alertas.length > 0 || ultima.mudancas.length > 0) && (
            <div className="mdi-colunas">
              {ultima.alertas.length > 0 && (
                <div>
                  <h2>Fontes com problema</h2>
                  <ul className="mdi-lista">
                    {ultima.alertas.map((a) => (
                      <li key={`${a.fonte}-${a.tipo}`} className="atencao">
                        <AlertTriangle aria-hidden="true" />
                        <span>
                          <strong>{ALERTA[a.tipo] ?? a.tipo}</strong> · {a.texto}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {ultima.mudancas.length > 0 && (
                <div>
                  <h2>O que mudou desde ontem</h2>
                  <ul className="mdi-lista">
                    {ultima.mudancas.map((m) => (
                      <li key={m.texto} className={m.nivel}>
                        <Icone nivel={m.nivel} />
                        <span>{m.texto}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          <h2>Tarefas de preço</h2>
          {pendentes.length === 0 ? (
            <p className="mdi-vazio">
              Nenhuma tarefa pendente. O analista só propõe ajuste depois de 7 dias seguidos acima da faixa e pelo menos
              15% acima da mediana.
            </p>
          ) : (
            <div className="mdi-tarefas">
              {pendentes.map((t) => (
                <CartaoTarefa key={t.id} t={t} pode={podeDecidir} aoDecidir={r.recarregar} />
              ))}
            </div>
          )}
          {decididas.length > 0 && (
            <button type="button" className="mdi-link" onClick={() => setVerDecididas((v) => !v)}>
              {verDecididas ? "Esconder" : "Ver"} {decididas.length} tarefa(s) decididas ou expiradas
            </button>
          )}
          {verDecididas && (
            <div className="mdi-tarefas">
              {decididas.map((t) => (
                <CartaoTarefa key={t.id} t={t} pode={false} aoDecidir={r.recarregar} />
              ))}
            </div>
          )}
          <h2>Nossas unidades no mercado</h2>
          <div className="mdi-tabela">
            <table>
              <thead>
                <tr>
                  <th>Imóvel</th>
                  <th>Bairro</th>
                  <th>Preço</th>
                  <th>Faixa (p25–p75)</th>
                  <th>Posição</th>
                  <th>Contra mediana</th>
                  <th>Amostra</th>
                </tr>
              </thead>
              <tbody>
                {unidades.map((u) => (
                  <tr key={u.chave} className={u.posicao ?? "sem"}>
                    <td>
                      <Link to={`/plataforma/grafo?no=imovel:${u.imovelId}`}>{u.titulo}</Link>
                    </td>
                    <td>{u.bairro || "—"}</td>
                    <td>
                      {reais(u.preco)}
                      {u.operacao === "locacao" ? "/mês" : ""}
                    </td>
                    <td>{u.faixa ? `${reais(u.faixa.p25)} – ${reais(u.faixa.p75)}` : "—"}</td>
                    <td>
                      {u.posicao ? POSICAO[u.posicao] : "Amostra insuficiente"}
                      {u.diasAcima > 1 ? ` · ${u.diasAcima} dias` : ""}
                    </td>
                    <td>{pct(u.diferencaMedianaPct)}</td>
                    <td>{u.amostra}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mdi-rodape">
            Avisos de hoje:{" "}
            {ultima.envios.length
              ? ultima.envios
                  .flatMap((e) =>
                    e.resultados.map(
                      (x) => `${x.canal === "email" ? "e-mail" : "WhatsApp"} ${x.ok ? "enviado" : "com falha"}`,
                    ),
                  )
                  .join(" · ")
              : "nenhum canal configurado (e-mail SMTP e WhatsApp pelo WAHA, só para a equipe)."}
          </p>
        </>
      )}
      <CapturaConcorrente />
      <ConstrutorasRegiao />
    </section>
  );
}
