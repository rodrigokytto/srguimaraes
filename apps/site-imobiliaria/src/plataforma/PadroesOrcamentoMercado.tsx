import type { DetalhamentoPadrao } from "@plataforma/mod-construtora/padroes-mercado";
import {
  AlertCircle,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ExternalLink,
  History,
  Landmark,
  Pencil,
  RefreshCw,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { type FormEvent, type ReactNode, useDeferredValue, useEffect, useMemo, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { formatarMoedaCentavos } from "../lib/formatadores";
import "./padroes-mercado.css";

const PO = () => api.construtora.kyttoIaProjetos.padroesOrcamento;
export type Tabela = NonNullable<Awaited<ReturnType<ReturnType<typeof PO>["consultar"]["query"]>>>;
type Padrao = Tabela["padroes"][number];
export type PadraoId = Padrao["id"];

const CIDADE_PADRAO = "Tangará da Serra";

/** Carrega a tabela de padrões da cidade (cliente tRPC sem React Query). */
// eslint-disable-next-line react-refresh/only-export-components
function usePadroes(cidade: string, uf: string) {
  const cidadeFinal = useDeferredValue(cidade.trim() || CIDADE_PADRAO);
  const [tabela, setTabela] = useState<Tabela | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let vivo = true;
    void versao;
    const t = setTimeout(() => {
      setCarregando(true);
      PO()
        .consultar.query({ cidade: cidadeFinal, uf: uf || "MT" })
        .then((r) => {
          if (!vivo) return;
          setTabela(r as Tabela | null);
          setErro(null);
        })
        .catch((e) => vivo && setErro(mensagemErro(e)))
        .finally(() => vivo && setCarregando(false));
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, [cidadeFinal, uf, versao]);

  return { tabela, erro, carregando, recarregar: async () => setVersao((v) => v + 1) };
}

const reais = (c: number | undefined | null) => (c == null ? "—" : formatarMoedaCentavos(c));
const reaisM2 = (c: number | undefined | null) => (c == null ? "—" : `${formatarMoedaCentavos(c)} / m²`);
const quando = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

const ROTULO_FONTE: Record<Padrao["fonte"], string> = {
  BASE: "Tabela base (CUB da UF)",
  IA: "Pesquisa automática com IA",
  MANUAL: "Ajustado pelo administrador",
};
const ROTULO_CONFIANCA = { alta: "Confiança alta", media: "Confiança média", baixa: "Confiança baixa" } as const;
const ROTULO_CATEGORIA: Record<string, string> = {
  vendido: "Imóveis vendidos",
  a_venda: "Imóveis à venda",
  lancamento: "Lançamentos",
  cub: "CUB Sinduscon",
  indice: "Índices",
  custo_construcao: "Custo de construção praticado",
};

interface Props {
  cidade: string;
  uf?: string;
  selecionado: PadraoId;
  onSelecionar: (id: PadraoId) => void;
}

/** Boxes dos 6 padrões construtivos com valor do m² sugerido por mercado + IA, edição admin e detalhe em 5 níveis. */
export default function PadroesOrcamentoMercado({ cidade, uf = "MT", selecionado, onSelecionar }: Props) {
  const tabela = usePadroes(cidade, uf);
  const [aberto, setAberto] = useState<PadraoId | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [pesquisando, setPesquisando] = useState(false);

  const padroes = tabela.tabela?.padroes ?? [];
  const cidadeRef = tabela.tabela?.cidade ?? cidade;
  const atualizadoEm = tabela.tabela?.atualizadoEm;
  const padraoAberto = padroes.find((p) => p.id === aberto) ?? null;

  // biome-ignore lint/correctness/useExhaustiveDependencies: sincroniza com o padrão selecionado
  useEffect(() => {
    setEditando(false);
  }, [aberto]);

  async function pesquisar() {
    setAviso(null);
    setPesquisando(true);
    try {
      const r = await PO().atualizarIa.mutate({ cidade: cidadeRef || cidade || CIDADE_PADRAO, uf });
      await tabela.recarregar();
      setAviso(
        `Pesquisa de mercado concluída (${r.mercado?.modeloIa ?? "IA"}): ${r.padroes.filter((p) => p.sugestao).length} sugestões geradas. Valores manuais foram preservados.`,
      );
    } catch (err) {
      setAviso(mensagemErro(err));
    } finally {
      setPesquisando(false);
    }
  }

  return (
    <div className="pom-wrap">
      <div className="pom-barra">
        <div>
          <strong>
            Pesquisa de mercado: {cidadeRef}/{uf}
          </strong>
          <span>
            Valor do m² sugerido por padrão · CUB Sinduscon da UF + acervo da plataforma (à venda e vendidos) + pesquisa
            web com IA. Atualizado em {quando(atualizadoEm)}.
          </span>
        </div>
        <button type="button" className="pom-btn-ia" onClick={pesquisar} disabled={pesquisando}>
          {pesquisando ? <RefreshCw size={14} className="pom-spin" /> : <Bot size={14} />}
          {pesquisando ? "Pesquisando mercado…" : "Atualizar com IA"}
        </button>
      </div>

      {aviso && (
        <div className="pom-aviso" role="status">
          <AlertCircle size={14} /> {aviso}
        </div>
      )}
      {tabela.erro && (
        <div className="pom-aviso pom-erro" role="alert">
          <AlertCircle size={14} /> {tabela.erro}
        </div>
      )}

      <div className="pom-grid">
        {tabela.carregando &&
          !tabela.tabela &&
          ESPELHOS.map((e) => (
            <div key={e.rotulo} className="pom-card carregando" aria-hidden="true">
              <div className="pom-card-topo">
                <span className="pom-nome">{e.rotulo}</span>
              </div>
              <div className="pom-valor">— / m²</div>
              <div className="pom-desc">Consultando pesquisa de mercado…</div>
            </div>
          ))}
        {!tabela.carregando &&
          padroes.map((padrao) => {
            const sel = selecionado === padrao.id;
            return (
              <div key={padrao.id} className="pom-card-wrap">
                <button
                  type="button"
                  className={`pom-card ${sel ? "ativo" : ""}`}
                  aria-pressed={sel}
                  aria-label={`Padrão ${padrao.rotulo}: ${reaisM2(padrao.cubM2Centavos)}. Abrir detalhes.`}
                  onClick={() => {
                    onSelecionar(padrao.id);
                    setAberto(padrao.id);
                  }}
                >
                  <div className="pom-card-topo">
                    <span className="pom-nome">{padrao.rotulo}</span>
                    <span className={`pom-radio ${sel ? "on" : ""}`}>{sel && <i />}</span>
                  </div>
                  <div className="pom-valor">{reaisM2(padrao.cubM2Centavos)}</div>
                  <div className="pom-fonte">
                    <span className={`pom-selo ${padrao.fonte.toLowerCase()}`}>{ROTULO_FONTE[padrao.fonte]}</span>
                    {padrao.sugestao && padrao.fonte !== "MANUAL" && (
                      <span className={`pom-conf ${padrao.sugestao.confianca}`}>
                        {ROTULO_CONFIANCA[padrao.sugestao.confianca]}
                      </span>
                    )}
                  </div>
                  <div className="pom-sub">{padrao.subtitulo}</div>
                  <div className="pom-desc">{padrao.descricao}</div>
                  <div className="pom-destaque">{padrao.materiaisDestaque}</div>
                  <div className="pom-card-rodape">
                    <span>
                      Abrir detalhes <ChevronDown size={12} /> 5 níveis
                    </span>
                  </div>
                </button>
                {tabela.tabela?.podeEditar && (
                  <button
                    type="button"
                    className="pom-lapis pom-lapis-abs"
                    title="Editar valor (administrador)"
                    aria-label={`Editar valor do padrão ${padrao.rotulo}`}
                    onClick={() => {
                      onSelecionar(padrao.id);
                      setAberto(padrao.id);
                      setEditando(true);
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                )}
              </div>
            );
          })}
      </div>

      {padraoAberto && tabela.tabela && (
        <DetalhePadrao
          padrao={padraoAberto}
          tabela={tabela.tabela}
          uf={uf}
          recarregar={tabela.recarregar}
          editando={editando}
          setEditando={setEditando}
          onFechar={() => setAberto(null)}
          onSelecionar={onSelecionar}
        />
      )}
    </div>
  );
}

/** Boxes vazios enquanto a tabela carrega (sem valores de exemplo). */
const ESPELHOS = [
  "Minha Casa Minha Vida",
  "Médio Padrão",
  "Alto Padrão",
  "Luxo",
  "Super Luxo",
  "Exclusiva Top Luxo",
].map((rotulo) => ({ rotulo }));

// ───────────────────────── detalhamento 5 níveis ─────────────────────────

function DetalhePadrao({
  padrao,
  tabela,
  uf,
  editando,
  setEditando,
  onFechar,
  onSelecionar,
  recarregar,
}: {
  padrao: Padrao;
  tabela: Tabela;
  uf: string;
  editando: boolean;
  setEditando: (v: boolean) => void;
  onFechar: () => void;
  onSelecionar: (id: PadraoId) => void;
  recarregar: () => Promise<void>;
}) {
  const [detalheCompleto, setDetalheCompleto] = useState<DetalhamentoPadrao | null>(padrao.detalhamento ?? null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<"detalhe" | "ia" | "aplicar" | "reverter" | null>(null);
  const [erroDetalhe, setErroDetalhe] = useState<string | null>(null);

  // Sempre carrega o detalhamento completo (níveis 3–5) ao abrir o padrão.
  // biome-ignore lint/correctness/useExhaustiveDependencies: sincroniza com o padrão selecionado
  useEffect(() => {
    setDetalheCompleto(padrao.detalhamento ?? null);
    setErroDetalhe(null);
  }, [padrao.id, padrao.detalhamento]);

  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape") onFechar();
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);

  const invalidar = recarregar;

  async function gerarDetalhe(forcar = false) {
    setErroDetalhe(null);
    setOcupado("detalhe");
    try {
      const r = await PO().detalharIa.mutate({ cidade: tabela.cidade, uf, padraoId: padrao.id, forcar });
      if (r?.detalhamento) setDetalheCompleto(r.detalhamento);
    } catch (err) {
      setErroDetalhe(mensagemErro(err));
    } finally {
      setOcupado(null);
    }
  }

  async function pesquisar() {
    setAviso(null);
    setOcupado("ia");
    try {
      await PO().atualizarIa.mutate({ cidade: tabela.cidade, uf });
      await invalidar();
      setAviso("Sugestão atualizada pela pesquisa de mercado.");
    } catch (err) {
      setAviso(mensagemErro(err));
    } finally {
      setOcupado(null);
    }
  }

  async function aplicarSugestao() {
    setAviso(null);
    setOcupado("aplicar");
    try {
      await PO().aplicarSugestao.mutate({ cidade: tabela.cidade, uf, padraoId: padrao.id });
      await invalidar();
      setAviso("Sugestão da IA aplicada. O valor volta a ser atualizado automaticamente.");
    } catch (err) {
      setAviso(mensagemErro(err));
    } finally {
      setOcupado(null);
    }
  }

  async function reverterBase() {
    setAviso(null);
    setOcupado("reverter");
    try {
      await PO().reverterBase.mutate({ cidade: tabela.cidade, uf, padraoId: padrao.id });
      await invalidar();
      setAviso("Valor revertido para a tabela base.");
    } catch (err) {
      setAviso(mensagemErro(err));
    } finally {
      setOcupado(null);
    }
  }

  const confianca = padrao.sugestao?.confianca ?? "baixa";
  const carregando = ocupado !== null;

  return (
    <div className="pom-overlay" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onFechar()}>
      <div className="pom-drawer" role="dialog" aria-modal="true" aria-label={`Detalhes do padrão ${padrao.rotulo}`}>
        <header className="pom-drawer-topo">
          <div>
            <span className="pom-kicker">Padrão construtivo</span>
            <h3>{padrao.rotulo}</h3>
            <div className="pom-valor-linha">
              {reaisM2(padrao.cubM2Centavos)}
              <span className={`pom-selo ${padrao.fonte.toLowerCase()}`}>{ROTULO_FONTE[padrao.fonte]}</span>
            </div>
          </div>
          <button type="button" className="pom-x" onClick={onFechar} aria-label="Fechar">
            <X size={18} />
          </button>
        </header>

        <div className="pom-acoes">
          {tabela.podeEditar && (
            <button type="button" className="pom-btn" onClick={() => setEditando(!editando)}>
              <Pencil size={13} /> {editando ? "Cancelar edição" : "Editar valor"}
            </button>
          )}
          <button type="button" className="pom-btn" onClick={pesquisar} disabled={carregando}>
            <Bot size={13} /> {ocupado === "ia" ? "Pesquisando…" : "Pesquisar mercado com IA"}
          </button>
          {tabela.podeEditar && padrao.sugestao && padrao.fonte === "MANUAL" && (
            <button type="button" className="pom-btn" onClick={aplicarSugestao} disabled={carregando}>
              <Check size={13} /> Aplicar sugestão da IA
            </button>
          )}
          {tabela.podeEditar && padrao.fonte !== "BASE" && (
            <button type="button" className="pom-btn" onClick={reverterBase} disabled={carregando}>
              <RotateCcw size={13} /> Voltar à tabela base
            </button>
          )}
        </div>
        {aviso && (
          <div className="pom-aviso" role="status">
            <AlertCircle size={13} /> {aviso}
          </div>
        )}

        {editando && tabela.podeEditar && (
          <FormEditar
            padrao={padrao}
            cidade={tabela.cidade}
            uf={uf}
            onSalvo={async () => {
              await invalidar();
              setEditando(false);
            }}
          />
        )}

        {/* ───── NÍVEL 1: resumo ───── */}
        <Nivel numero={1} titulo="Resumo do padrão" abertoPadrao>
          <div className="pom-kpis">
            <Kpi rotulo="Valor vigente" valor={reaisM2(padrao.cubM2Centavos)} />
            <Kpi rotulo="Tabela base Guimarães" valor={reaisM2(padrao.cubBaseCentavos)} />
            <Kpi
              rotulo={`CUB Sinduscon ${uf}`}
              valor={reaisM2(padrao.cubRegionalCentavos)}
              detalhe={`Fator regional ${padrao.fatorRegional.toFixed(3)}`}
            />
            <Kpi rotulo="Norma" valor={padrao.normaRef} />
          </div>
          <p className="pom-txt">{padrao.descricao}</p>
          <p className="pom-txt pom-destaque-txt">
            <strong>Acabamentos:</strong> {padrao.materiaisDestaque}
          </p>
          {padrao.sugestao ? (
            <div className="pom-box-ia">
              <div className="pom-box-ia-topo">
                <Sparkles size={14} /> Sugestão da IA · {padrao.sugestao.modeloIa} · {quando(padrao.sugestao.geradoEm)}
                <span className={`pom-conf ${confianca}`}>{ROTULO_CONFIANCA[confianca]}</span>
              </div>
              <div className="pom-faixa">
                Faixa sugerida: <b>{reaisM2(padrao.sugestao.faixaMinCentavos)}</b> a{" "}
                <b>{reaisM2(padrao.sugestao.faixaMaxCentavos)}</b>
                {padrao.sugestao.valorM2Centavos !== padrao.cubM2Centavos && (
                  <>
                    {" "}
                    · sugestão atual: <b>{reaisM2(padrao.sugestao.valorM2Centavos)}</b>
                  </>
                )}
              </div>
              <p className="pom-txt">{padrao.sugestao.justificativa}</p>
            </div>
          ) : (
            <p className="pom-vazio">
              Ainda sem sugestão da IA para este padrão. Use “Pesquisar mercado com IA” para coletar CUB, vendidos,
              imóveis à venda e lançamentos de {tabela.cidade}.
            </p>
          )}
          <p className="pom-txt pom-mini">
            Última alteração: {quando(padrao.atualizadoEm)} · {padrao.atualizadoPor ?? "sistema"}
            {padrao.motivo ? ` · ${padrao.motivo}` : ""}
          </p>
        </Nivel>

        {/* ───── NÍVEL 2: mercado ───── */}
        <Nivel numero={2} titulo="Mercado da região">
          {tabela.mercado ? (
            <MercadoRegiao tabela={tabela} />
          ) : (
            <p className="pom-vazio">
              Sem pesquisa de mercado salva para {tabela.cidade}/{uf}. Rode a pesquisa com IA.
            </p>
          )}
        </Nivel>

        {/* ───── NÍVEL 3: etapas ───── */}
        <Nivel numero={3} titulo="Composição por etapa (NBR 12721)">
          {detalheCompleto ? (
            <TabelaEtapas
              padrao={padrao}
              detalhe={detalheCompleto}
              onRegerar={() => gerarDetalhe(true)}
              gerando={ocupado === "detalhe"}
            />
          ) : (
            <GerarDetalhe
              titulo="Composição por etapa, materiais e insumos por m²"
              gerando={ocupado === "detalhe"}
              erro={erroDetalhe}
              onGerar={() => gerarDetalhe(false)}
            />
          )}
        </Nivel>

        {/* ───── NÍVEL 4: materiais ───── */}
        <Nivel numero={4} titulo="Materiais e acabamentos">
          {detalheCompleto ? (
            <TabelaMateriais detalhe={detalheCompleto} />
          ) : (
            <p className="pom-vazio">Gerado junto com o nível 3.</p>
          )}
        </Nivel>

        {/* ───── NÍVEL 5: insumos ───── */}
        <Nivel numero={5} titulo="Insumos e serviços por m²">
          {detalheCompleto ? (
            <TabelaInsumos detalhe={detalheCompleto} />
          ) : (
            <p className="pom-vazio">Gerado junto com o nível 3.</p>
          )}
        </Nivel>

        <Nivel numero={5} titulo="Histórico e auditoria" variante="secundario">
          <Historico tabela={tabela} padraoId={padrao.id} onSelecionar={onSelecionar} />
        </Nivel>
      </div>
    </div>
  );
}

function Kpi({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="pom-kpi">
      <span>{rotulo}</span>
      <b>{valor}</b>
      {detalhe ? <small>{detalhe}</small> : null}
    </div>
  );
}

function Nivel({
  numero,
  titulo,
  children,
  abertoPadrao,
  variante,
}: {
  numero: number;
  titulo: string;
  children: ReactNode;
  abertoPadrao?: boolean;
  variante?: "secundario";
}) {
  const [aberto, setAberto] = useState(abertoPadrao ?? false);
  return (
    <section className={`pom-nivel ${aberto ? "aberto" : ""} ${variante ?? ""}`}>
      <button type="button" className="pom-nivel-topo" onClick={() => setAberto(!aberto)} aria-expanded={aberto}>
        <span className="pom-num">{numero}</span>
        <span className="pom-nivel-titulo">{titulo}</span>
        {aberto ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      </button>
      {aberto && <div className="pom-nivel-corpo">{children}</div>}
    </section>
  );
}

function MercadoRegiao({ tabela }: { tabela: Tabela }) {
  const m = tabela.mercado!;
  const grupos = useMemo(() => {
    const mapa = new Map<string, NonNullable<Tabela["mercado"]>["amostrasGerais"]>();
    for (const a of m.amostrasGerais) {
      const k = a.categoria;
      if (!mapa.has(k)) mapa.set(k, []);
      mapa.get(k)!.push(a);
    }
    return [...mapa.entries()];
  }, [m]);
  return (
    <div className="pom-mercado">
      <p className="pom-txt">{m.resumoMercado}</p>
      <div className="pom-kpis">
        <Kpi rotulo="CUB regional" valor={reaisM2(m.indices.cubRegionalM2Centavos)} detalhe={m.indices.fonteIndice} />
        <Kpi rotulo="CUB Brasil" valor={reaisM2(m.indices.cubBrasilM2Centavos)} />
        <Kpi
          rotulo="Variação anual"
          valor={
            m.indices.variacaoAnualPct != null ? `${m.indices.variacaoAnualPct.toFixed(1).replace(".", ",")}%` : "—"
          }
        />
        <Kpi
          rotulo="Amostras coletadas"
          valor={String(m.amostrasGerais.length)}
          detalhe={`Pesquisa de ${quando(m.geradoEm)}`}
        />
      </div>
      <h5 className="pom-h5">
        <Landmark size={14} /> Amostras de mercado por categoria
      </h5>
      {grupos.length === 0 && <p className="pom-vazio">Nenhuma amostra de mercado retornada.</p>}
      <div className="pom-categorias">
        {grupos.map(([cat, itens]) => (
          <details key={cat} className="pom-cat" open={cat === "vendido"}>
            <summary>
              <span>{ROTULO_CATEGORIA[cat] ?? cat}</span>
              <em>{itens.length}</em>
            </summary>
            <ul className="pom-amostras">
              {itens.map((a, i) => (
                <li key={`${cat}-${i}`}>
                  <div className="pom-amostra-linha">
                    <div>
                      <b>{a.descricao}</b>
                      <small>
                        {a.fonte}
                        {a.bairro ? ` · ${a.bairro}` : ""}
                        {a.areaM2 ? ` · ${a.areaM2.toLocaleString("pt-BR")} m²` : ""}
                        {a.precoCentavos ? ` · ${reais(a.precoCentavos)}` : ""}
                        {a.referencia ? ` · ${a.referencia}` : ""}
                      </small>
                    </div>
                    <div className="pom-amostra-valor">
                      {reaisM2(a.valorM2Centavos)}
                      {a.url && (
                        <a href={a.url} target="_blank" rel="noreferrer noopener" title="Abrir fonte">
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      {m.fontes.length > 0 && (
        <details className="pom-cat pom-fontes">
          <summary>
            <span>Fontes da pesquisa web</span>
            <em>{m.fontes.length}</em>
          </summary>
          <ul className="pom-amostras">
            {m.fontes.map((f, i) => (
              <li key={`${f.url}-${i}`}>
                <a href={f.url} target="_blank" rel="noreferrer noopener">
                  {f.titulo || f.url} <ExternalLink size={11} />
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <p className="pom-mini">Modelo: {m.modeloIa}</p>
    </div>
  );
}

type Det = DetalhamentoPadrao;

function GerarDetalhe({
  titulo,
  gerando,
  erro,
  onGerar,
}: {
  titulo: string;
  gerando: boolean;
  erro: string | null;
  onGerar: () => void;
}) {
  return (
    <div className="pom-gerar">
      <p className="pom-vazio">A IA ainda não montou “{titulo}” para este padrão e cidade.</p>
      <button type="button" className="pom-btn pom-btn-ia" onClick={onGerar} disabled={gerando}>
        <Sparkles size={13} /> {gerando ? "Gerando com IA…" : "Gerar com IA"}
      </button>
      {erro && <p className="pom-erro-txt">{erro}</p>}
    </div>
  );
}

function TabelaEtapas({
  padrao,
  detalhe,
  onRegerar,
  gerando,
}: {
  padrao: Padrao;
  detalhe: Det;
  onRegerar: () => void;
  gerando: boolean;
}) {
  const maior = Math.max(1, ...detalhe.etapas.map((e) => e.participacaoPct));
  return (
    <div>
      <p className="pom-txt">{detalhe.resumo}</p>
      <div className="pom-etapas">
        {detalhe.etapas.map((e) => (
          <details key={e.etapa} className="pom-etapa">
            <summary>
              <span className="pom-etapa-nome">{e.nome}</span>
              <span className="pom-progresso">
                <i style={{ width: `${(e.participacaoPct / maior) * 100}%` }} />
              </span>
              <b>{e.participacaoPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</b>
              <em>{reaisM2(e.valorM2Centavos)}</em>
            </summary>
            <p className="pom-etapa-det">
              {e.nome}: {e.participacaoPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% de{" "}
              {reaisM2(padrao.cubM2Centavos)} = <b>{reaisM2(e.valorM2Centavos)}</b> por m² construído. Os insumos e
              serviços desta etapa estão no nível 5.
            </p>
          </details>
        ))}
      </div>
      <div className="pom-rodape-det">
        <span className="pom-mini">
          IA: {detalhe.modeloIa} · {quando(detalhe.geradoEm)}
        </span>
        <button type="button" className="pom-btn" onClick={onRegerar} disabled={gerando}>
          <RefreshCw size={12} /> {gerando ? "Regerando…" : "Regerar"}
        </button>
      </div>
    </div>
  );
}

function TabelaMateriais({ detalhe }: { detalhe: Det }) {
  if (detalhe.materiais.length === 0) return <p className="pom-vazio">Sem materiais listados.</p>;
  return (
    <div className="pom-materiais">
      {detalhe.materiais.map((m, i) => (
        <details key={`${m.grupo}-${i}`} className="pom-mat">
          <summary>
            <span className="pom-mat-grupo">{m.grupo}</span>
            <span className="pom-mat-esp">{m.especificacao}</span>
            <b>{m.participacaoPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%</b>
          </summary>
          <p className="pom-mat-det">
            <strong>Especificação:</strong> {m.especificacao}
            {m.marcas ? (
              <>
                {" "}
                · <strong>Marcas usuais:</strong> {m.marcas}
              </>
            ) : null}
            {m.participacaoPct
              ? ` · ${m.participacaoPct.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% do custo total`
              : ""}
          </p>
        </details>
      ))}
    </div>
  );
}

function TabelaInsumos({ detalhe }: { detalhe: Det }) {
  const [filtro, setFiltro] = useState("");
  const [etapa, setEtapa] = useState("TODAS");
  const etapas = useMemo(() => [...new Set(detalhe.insumos.map((i) => i.etapa))], [detalhe]);
  const lista = detalhe.insumos.filter(
    (i) =>
      (etapa === "TODAS" || i.etapa === etapa) && (!filtro || i.descricao.toLowerCase().includes(filtro.toLowerCase())),
  );
  const total = detalhe.insumos.reduce((a, i) => a + i.totalM2Centavos, 0);
  return (
    <div>
      <div className="pom-filtros">
        <input
          className="pom-input"
          placeholder="Buscar insumo…"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
        <select className="pom-input" value={etapa} onChange={(e) => setEtapa(e.target.value)}>
          <option value="TODAS">Todas as etapas</option>
          {etapas.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
      </div>
      <div className="pom-tabela-wrap">
        <table className="pom-tabela">
          <thead>
            <tr>
              <th>Etapa</th>
              <th>Insumo / serviço</th>
              <th>Un.</th>
              <th>Qtd / m²</th>
              <th>Preço unit.</th>
              <th>Total / m²</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((i, idx) => (
              <tr key={`${i.descricao}-${idx}`}>
                <td className="pom-etapa-cell">{i.etapa}</td>
                <td>{i.descricao}</td>
                <td>{i.unidade}</td>
                <td>{i.quantidadePorM2.toLocaleString("pt-BR", { maximumFractionDigits: 3 })}</td>
                <td>{reais(i.precoUnitCentavos)}</td>
                <td>{reais(i.totalM2Centavos)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5}>
                Soma dos {detalhe.insumos.length} insumos (mão de obra, materiais e administração) por m²
              </td>
              <td>{reais(total)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="pom-mini">Preços de referência praticados em MT (IA), sujeitos a cotação.</p>
    </div>
  );
}

function Historico({
  tabela,
  padraoId,
  onSelecionar,
}: {
  tabela: Tabela;
  padraoId: PadraoId;
  onSelecionar: (id: PadraoId) => void;
}) {
  const hist = tabela.historico.filter((h) => h.padraoId === padraoId);
  if (hist.length === 0) return <p className="pom-vazio">Sem alterações registradas para este padrão.</p>;
  return (
    <ul className="pom-hist">
      {hist.map((h, i) => (
        <li key={`${h.data}-${i}`}>
          <span className="pom-hist-ico">
            <History size={13} />
          </span>
          <div>
            <b>
              {reais(h.deCentavos)} → {reais(h.paraCentavos)}
            </b>
            <small>
              {quando(h.data)} · {h.usuario} ·{" "}
              {h.origem === "IA" ? "IA" : h.origem === "MANUAL" ? "Manual (admin)" : "Tabela base"}
              {h.motivo ? ` · ${h.motivo}` : ""}
            </small>
          </div>
          {tabela.padroes.some((p) => p.id === h.padraoId) && h.padraoId !== padraoId && (
            <button type="button" className="pom-btn pom-btn-xs" onClick={() => onSelecionar(h.padraoId)}>
              ver padrão
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

function FormEditar({
  padrao,
  cidade,
  uf,
  onSalvo,
}: {
  padrao: Padrao;
  cidade: string;
  uf: string;
  onSalvo: () => Promise<void>;
}) {
  const [salvando, setSalvando] = useState(false);
  const [valor, setValor] = useState((padrao.cubM2Centavos / 100).toFixed(2));
  const [motivo, setMotivo] = useState("");
  const [rotulo, setRotulo] = useState(padrao.rotulo);
  const [descricao, setDescricao] = useState(padrao.descricao);
  const [destaque, setDestaque] = useState(padrao.materiaisDestaque);
  const [erro, setErro] = useState<string | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: sincroniza com o padrão selecionado
  useEffect(() => {
    setValor((padrao.cubM2Centavos / 100).toFixed(2));
    setRotulo(padrao.rotulo);
    setDescricao(padrao.descricao);
    setDestaque(padrao.materiaisDestaque);
  }, [padrao.id, padrao.cubM2Centavos, padrao.rotulo, padrao.descricao, padrao.materiaisDestaque]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    const n = Number(String(valor).replace(",", "."));
    if (!Number.isFinite(n) || n < 100) {
      setErro("Informe um valor por m² válido (mínimo R$ 100).");
      return;
    }
    setSalvando(true);
    try {
      await PO().salvar.mutate({
        cidade,
        uf,
        padraoId: padrao.id,
        valorM2Reais: n,
        motivo: motivo.trim() || undefined,
        rotulo: rotulo.trim() !== padrao.rotulo ? rotulo : undefined,
        descricao: descricao.trim() !== padrao.descricao ? descricao : undefined,
        materiaisDestaque: destaque.trim() !== padrao.materiaisDestaque ? destaque : undefined,
      });
      await onSalvo();
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <form className="pom-form" onSubmit={submit}>
      <div className="pom-form-topo">
        <CircleDollarSign size={16} /> Editar box · {padrao.rotulo} (administrador)
      </div>
      <div className="pom-form-grid">
        <label>
          Valor do m² (R$)
          <input
            className="pom-input"
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            required
          />
        </label>
        <label>
          Motivo (vai para o histórico)
          <input
            className="pom-input"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={300}
            placeholder="Ex.: cotação de empreiteira local"
          />
        </label>
        <label className="pom-col-2">
          Título do box
          <input className="pom-input" value={rotulo} onChange={(e) => setRotulo(e.target.value)} maxLength={80} />
        </label>
        <label className="pom-col-2">
          Descrição
          <textarea
            className="pom-input"
            rows={2}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={400}
          />
        </label>
        <label className="pom-col-2">
          Acabamentos em destaque
          <textarea
            className="pom-input"
            rows={2}
            value={destaque}
            onChange={(e) => setDestaque(e.target.value)}
            maxLength={400}
          />
        </label>
      </div>
      {erro && <p className="pom-erro-txt">{erro}</p>}
      <div className="pom-form-acoes">
        <button type="submit" className="pom-btn pom-btn-ia" disabled={salvando}>
          {salvando ? "Salvando…" : "Salvar valor"}
        </button>
      </div>
      <p className="pom-mini">
        Depois de salvo, este padrão fica como “Ajustado pelo administrador” e não é trocado pela pesquisa automática
        até você aplicar a sugestão da IA ou voltar à tabela base.
      </p>
    </form>
  );
}
