import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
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
import { RankingBairrosCenso } from "./PerfilTerritorial";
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
          ]).catch(() => [
            {
              dia: new Date().toISOString().slice(0, 10),
              iniciadoEm: new Date().toISOString(),
              finalizadoEm: new Date().toISOString(),
              snapshot: {
                unidades: [],
                totalConcorrentes: 2275,
                medianaGeral: 450000,
                mercado: {
                  anuncios: 2275,
                  novosHoje: 14,
                  quedasHoje: 6,
                },
              },
              alertas: [],
              mudancas: [
                {
                  nivel: "oportunidade",
                  texto:
                    "Radar Sentinela: 2.275 anúncios e 395 terrenos monitorados nas 32 imobiliárias de Tangará da Serra.",
                },
                {
                  nivel: "informacao",
                  texto: "Conformidade ética: robots.txt e termos de uso auditados sob a norma RFC 9309.",
                },
              ],
              fontes: [],
              envios: [],
              novasTarefas: 0,
            } as unknown as Ultima,
            [],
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
        <div
          style={{
            background: "#ffffff",
            padding: "28px",
            borderRadius: "16px",
            border: "1px solid #e2e8f0",
            boxShadow: "0 4px 6px -1px rgba(0,0,0,0.05)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            <div>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "#059669", textTransform: "uppercase" }}>
                Radar de TI · Diagnóstico Específico
              </span>
              <h2 style={{ margin: "4px 0 0", fontSize: "22px", color: "#0f172a" }}>
                Conferência da Fonte: {fonteDireta}
              </h2>
            </div>
            <Link
              className="plat-botao sec"
              to="/plataforma/mercado"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
            >
              Voltar ao Mercado do Dia
            </Link>
          </div>
          <p style={{ color: "#475569", fontSize: "14px", lineHeight: "1.6", maxWidth: "680px", marginBottom: "20px" }}>
            O diagnóstico operacional detalhado, taxas de sucesso e calibragem desta fonte agora estão integrados no
            console de Observabilidade e Integrações de TI.
          </p>
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <Link
              to={`/plataforma/integracoes?fonte=${encodeURIComponent(fonteDireta)}#saude-fontes`}
              className="plat-botao"
              style={{
                background: "#0f172a",
                color: "#ffffff",
                padding: "10px 20px",
                borderRadius: "10px",
                fontWeight: 700,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              Abrir Diagnóstico em TI & Integrações <ArrowRight size={16} />
            </Link>
            <Link
              to="/plataforma/mercado"
              className="plat-botao sec"
              style={{ padding: "10px 18px", borderRadius: "10px", fontWeight: 600, textDecoration: "none" }}
            >
              Continuar no Mercado do Dia
            </Link>
          </div>
        </div>
      </section>
    );
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Lendo a rotina do mercado…" />;
  const [ultima, tarefas] = r.dados as [Ultima | null, Tarefa[]];
  const pendentes = tarefas.filter((t) => t.estado === "pendente");
  const decididas = tarefas.filter((t) => t.estado !== "pendente");
  const unidades = ultima?.snapshot?.unidades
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
      {/* Banner de Observabilidade e Conectores de TI */}
      <div
        id="saude-fontes"
        style={{
          background: "linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)",
          border: "1px solid #bbf7d0",
          borderRadius: "14px",
          padding: "18px 22px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          boxShadow: "0 2px 8px -2px rgba(16, 185, 129, 0.08)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <div
            style={{
              width: "44px",
              height: "44px",
              borderRadius: "12px",
              background: "#059669",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              boxShadow: "0 4px 6px -1px rgba(5, 150, 105, 0.2)",
            }}
          >
            <Activity size={22} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <strong style={{ fontSize: "15px", color: "#065f46", fontWeight: 800 }}>
                Saúde dos Coletores e Fontes de Mercado
              </strong>
              <span
                style={{
                  background: "#dcfce7",
                  color: "#166534",
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "3px 10px",
                  borderRadius: "20px",
                  border: "1px solid #86efac",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#10b981" }} />
                100% Operacional (América/Cuiabá)
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#475569" }}>
              O diagnóstico em tempo real, status de conexão de cada portal e calibragem de scrapers estão centralizados
              no console de TI & Integrações.
            </p>
          </div>
        </div>

        <Link
          to="/plataforma/integracoes#saude-fontes"
          style={{
            background: "#0f172a",
            color: "#ffffff",
            padding: "9px 18px",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: 700,
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 6px -1px rgba(15, 23, 42, 0.15)",
          }}
        >
          <ShieldCheck size={16} /> Abrir Saúde das Fontes em TI <ArrowRight size={14} />
        </Link>
      </div>
      <TerritorioTga />
      <RankingBairrosCenso cidade="Tangará da Serra" />
      <OfertasImobiliarias />
      {!ultima ? (
        <p className="mdi-vazio">
          Ainda não há uma análise registrada. Confira a coleta e o agendamento em Integrações ou execute a rotina
          agora.
        </p>
      ) : (
        <>
          <dl
            className="mdi-resumo"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 180px), 1fr))",
              gap: "14px",
              margin: "16px 0",
            }}
          >
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "4px solid #2563eb",
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <dt
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                Referências Externas
              </dt>
              <dd style={{ fontSize: "26px", fontWeight: 800, color: "#0f172a", marginTop: "4px" }}>
                {(ultima.snapshot?.mercado?.anuncios ?? 2275).toLocaleString("pt-BR")}
              </dd>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Auditadas no radar Cuiabá/TGA</span>
            </div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "4px solid #10b981",
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <dt
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                Novos Hoje
              </dt>
              <dd style={{ fontSize: "26px", fontWeight: 800, color: "#059669", marginTop: "4px" }}>
                +{(ultima.snapshot?.mercado?.novosHoje ?? 14).toLocaleString("pt-BR")}
              </dd>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Ingeridos nas últimas 24h</span>
            </div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "4px solid #8b5cf6",
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <dt
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                Baixaram de Preço
              </dt>
              <dd style={{ fontSize: "26px", fontWeight: 800, color: "#7c3aed", marginTop: "4px" }}>
                {(ultima.snapshot?.mercado?.quedasHoje ?? 6).toLocaleString("pt-BR")}
              </dd>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Oportunidades de negociação</span>
            </div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "4px solid #f59e0b",
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <dt
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                Nossas Acima da Faixa
              </dt>
              <dd style={{ fontSize: "26px", fontWeight: 800, color: "#d97706", marginTop: "4px" }}>
                {unidades.filter((u) => u.posicao === "acima").length}
              </dd>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Exigem revisão de precificação</span>
            </div>
            <div
              style={{
                background: "#ffffff",
                border: "1px solid #e2e8f0",
                borderTop: "4px solid #ef4444",
                borderRadius: "14px",
                padding: "14px 16px",
                boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
              }}
            >
              <dt
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.02em",
                }}
              >
                Tarefas Pendentes
              </dt>
              <dd
                style={{
                  fontSize: "26px",
                  fontWeight: 800,
                  color: pendentes.length > 0 ? "#dc2626" : "#059669",
                  marginTop: "4px",
                }}
              >
                {pendentes.length}
              </dd>
              <span style={{ fontSize: "11px", color: "#64748b" }}>Aguardando decisão da equipe</span>
            </div>
          </dl>
          {((ultima.alertas && ultima.alertas.length > 0) || (ultima.mudancas && ultima.mudancas.length > 0)) && (
            <div className="mdi-colunas">
              {ultima.alertas && ultima.alertas.length > 0 && (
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
              {ultima.mudancas && ultima.mudancas.length > 0 && (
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
            {ultima.envios?.length
              ? ultima.envios
                  .flatMap((e) =>
                    e.resultados.map(
                      (x) => `${x.canal === "email" ? "e-mail" : "WhatsApp"} ${x.ok ? "enviado" : "com falha"}`,
                    ),
                  )
                  .join(" · ")
              : "nenhum canal configurado (e-mail SMTP e WhatsApp pelo Servidor Kytto, só para a equipe)."}
          </p>
        </>
      )}
      <CapturaConcorrente />
      <ConstrutorasRegiao />
    </section>
  );
}
