import { AlertTriangle, ArrowLeft, Download, GitMerge, ShieldCheck, Undo2, Users } from "lucide-react";
import { type FormEvent, type KeyboardEvent, lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, Navigate, NavLink, useParams, useSearchParams } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import type { DocumentoParaFicha } from "../lib/coleta-documento";
import { useCarregar, useSite } from "../lib/marca";
import { useArquivoPendente } from "../lib/use-arquivo-pendente";
import AtendimentoCrmCliente from "./AtendimentoCrmCliente";
import { Carregando, Erro } from "./comum";
import "./grupo.css";
import "./cliente360.css";
import { BASE, Chip, EMPRESA, FAIXA, Qualidade, SCORE } from "./cliente360-comum";

type Resumo = Awaited<ReturnType<typeof api.pessoas.clientes.resumo.query>>;
type Perfil = Awaited<ReturnType<typeof api.pessoas.clientes.perfil.query>>;
type Conflito = Awaited<ReturnType<typeof api.pessoas.clientes.conflitos.query>>[number];
type Lado = Conflito["a"];
type Campo = Awaited<ReturnType<typeof api.pessoas.clientes.segmentos.campos.query>>[number];
type Segmento = Awaited<ReturnType<typeof api.pessoas.clientes.segmentos.listar.query>>[number];
const FilaCrm360 = lazy(() => import("./FilaCrm360"));
const NovoCliente360 = lazy(() => import("./NovoCliente360"));
const FichaCliente360 = lazy(() => import("./FichaCliente360"));
const CreditoCorbanCliente360 = lazy(() => import("./CreditoCorbanCliente360"));
const DossieDocumentosBancariosCliente = lazy(() => import("./DossieDocumentosBancariosCliente"));
const PainelCliente360 = lazy(() => import("./PainelCliente360"));
const Complementacao360 = lazy(() => import("./Complementacao360"));
const ListaClientes360 = lazy(() => import("./ListaClientes360"));
const PerfilBusca360 = lazy(() => import("./PerfilBusca360"));
const FichaOnpageCliente = lazy(() => import("./FichaOnpageCliente"));
const ConsorciosCliente360 = lazy(() => import("./ConsorciosCliente360"));
const PainelVistoriasCliente = lazy(() => import("../portal/PainelVistoriasCliente"));
const FichaClienteContratos360 = lazy(() => import("./FichaClienteContratos360"));
type Tela = "inicial" | "lista" | "perfil" | "revisao" | "segmentos";

const ehGamaAmbiente = () => {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname.toLowerCase();
  return h.includes("gama") || h.includes("domus");
};

const PAPEL: Record<string, string> = {
  get cliente_otica() {
    return ehGamaAmbiente() ? "Cliente Crédito & Consórcios" : "Cliente da ótica";
  },
  locatario: "Locatário",
  proprietario: "Proprietário",
  fiador: "Fiador",
  comprador: "Comprador",
  get cliente_construtora() {
    return ehGamaAmbiente() ? "Cliente Patrimonial" : "Cliente da construtora";
  },
  cliente: "Cliente",
  fornecedor: "Fornecedor",
};
const EVENTO: Record<string, string> = {
  cadastro: "Cadastro recebido",
  compra: "Compra",
  devolucao: "Devolução",
  pagamento: "Pagamento",
  locacao_inicio: "Início de locação",
  locacao_fim: "Fim de locação",
  visita: "Visita",
  proposta: "Proposta",
  pedido_site: "Pedido pelo site",
  atendimento: "Atendimento",
  contato_ativo: "Contato feito pela empresa",
  contato_recebido: "Contato do cliente",
  os_entregue: "OS entregue",
  obra_entrega: "Entrega de obra",
};
const FINALIDADE: Record<string, string> = {
  atendimento: "Atendimento",
  marketing_proprio: "Ofertas da própria empresa",
  compartilhamento_grupo: "Compartilhamento no grupo",
  analise_credito: "Análise de crédito",
};
const CANAL: Record<string, string> = {
  email: "E-mail",
  whatsapp: "WhatsApp",
  presencial: "Presencial",
  telefone: "Telefone",
  site: "Site",
};
const SITUACAO: Record<string, string> = { concedido: "Concedido", negado: "Negado", revogado: "Revogado" };
const UNIFICACAO: Record<string, string> = {
  unir: "União",
  separar: "Separação",
  reatribuir: "Reatribuição",
  anonimizar: "Anonimização",
  desfazer: "Desfeito",
};

const data = (v: string) => new Date(v).toLocaleDateString("pt-BR");
const dataHora = (v: string) =>
  new Date(v).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Executa uma ação com estado de ocupado, erro e mensagem de sucesso (sem perder o que foi digitado). */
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
        <p role="status" className="c360-ok">
          {mensagem}
        </p>
      )}
    </>
  );
  return { ocupado, executar, avisos };
}

let resumoEmMemoria: Resumo | null = null;

export default function Clientes360({ tela }: { tela: Tela }) {
  const [complementar, setComplementar] = useState(false);
  const [originalPendente, setOriginalPendente] = useState<{ pessoaId: string; documento: DocumentoParaFicha } | null>(
    null,
  );
  useArquivoPendente(!!originalPendente);
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const resumo = useCarregar(async () => {
    const dados = await api.pessoas.clientes.resumo.query();
    resumoEmMemoria = dados;
    return dados;
  }, []);
  const r = resumo.dados ?? resumoEmMemoria;
  if (resumo.erro && !r) return <Erro mensagem={resumo.erro} tentar={resumo.recarregar} />;
  if (!r) return <Carregando texto="Carregando o Cliente 360…" />;
  return (
    <div className="grupo-pagina c360">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">
            {ehGama
              ? "Gama Patrimonial · Gestão de Ativos & Soluções Financeiras"
              : "Imobiliária · Óticas · Construtora"}
          </span>
          <h1>{ehGama ? "Cliente 360 · Gama Patrimonial" : "Cliente 360 do grupo"}</h1>
          <p>
            {ehGama
              ? "Visão unificada de clientes, patrimônio, soluções de crédito, consórcios multissegmentos e vistorias da Gama Patrimonial."
              : "Um cadastro por pessoa, com dados de contato, histórico de relacionamento, consentimentos por empresa e sugestões que respeitam o limite de contato do grupo."}
          </p>
        </div>
      </header>
      {r.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> <strong>Dados de demonstração.</strong>{" "}
          {ehGama
            ? "Ambiente de homologação da Gama Patrimonial com clientes demonstrativos e fichas ativas."
            : "Sem banco configurado, esta tela mostra pessoas fictícias, guardadas só até o servidor reiniciar."}
        </p>
      )}
      <div
        style={{
          background: "#f0fdf4",
          border: "1px solid #bbf7d0",
          borderRadius: 8,
          padding: "10px 14px",
          marginBottom: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#166534" }}>
          <span style={{ fontSize: 16 }}>📄</span>
          <span>
            <strong>Ficha Onpage Executiva (1 Página A4):</strong> Acesse a ficha de decisão rápida e envio via WhatsApp
            clicando no botão azul <strong>📄 Ficha Onpage A4</strong> em qualquer cliente na esteira ou na tabela
            abaixo.
          </span>
        </div>
      </div>
      {!r.dadosCompletos && (
        <p className="c360-nota" role="note">
          <ShieldCheck size={16} aria-hidden="true" /> CPF, telefone, e-mail, nascimento e endereço aparecem mascarados
          para o seu perfil. Cada abertura de perfil fica registrada.
        </p>
      )}
      <nav className="c360-subnav" aria-label="Seções do Cliente 360">
        <NavLink to={`${BASE}/inicial`}>Painel</NavLink>
        <NavLink to={BASE} end>
          Clientes <span className="c360-contagem">{r.pessoas}</span>
        </NavLink>
        <NavLink to={`${BASE}/pre-cadastros`}>Pré-cadastro 360</NavLink>
        <NavLink to={`${BASE}/revisao`}>Fila de revisão</NavLink>
        <NavLink to={`${BASE}/segmentos`}>Segmentos</NavLink>
      </nav>
      <div className="c360-completar-acoes">
        <button type="button" className="plat-botao" disabled={resumo.carregando} onClick={resumo.recarregar}>
          Atualizar indicadores
        </button>
        {r.dadosCompletos && (
          <button
            type="button"
            className="plat-botao"
            aria-expanded={complementar}
            aria-controls="c360-complementacao"
            onClick={() => setComplementar((v) => !v)}
          >
            Completar perfis
          </button>
        )}
      </div>
      {r.dadosCompletos && complementar && (
        <div id="c360-complementacao">
          <Suspense fallback={<Carregando texto="Abrindo diagnóstico…" />}>
            <Complementacao360 />
          </Suspense>
        </div>
      )}
      {tela === "inicial" && (
        <Suspense fallback={<Carregando texto="Abrindo o painel…" />}>
          <PainelCliente360 />
        </Suspense>
      )}
      {(tela === "lista" || tela === "inicial") && (r.dadosCompletos || r.podeCaptar) && (
        <Suspense fallback={<Carregando texto="Abrindo cadastro…" />}>
          <NovoCliente360
            aoClienteCriado={(pessoaId, documento) => setOriginalPendente(documento ? { pessoaId, documento } : null)}
          />
        </Suspense>
      )}
      {(tela === "lista" || tela === "inicial") && (r.dadosCompletos || r.podeCaptar) && (
        <Suspense fallback={<Carregando texto="Abrindo esteira…" />}>
          <FilaCrm360 />
        </Suspense>
      )}
      {tela === "lista" && (
        <Suspense fallback={<Carregando texto="Abrindo a lista…" />}>
          <ListaClientes360 podeExportar={r.dadosCompletos} />
        </Suspense>
      )}
      {tela === "perfil" && (
        <PerfilCliente
          resumo={r}
          originalPendente={originalPendente}
          consumirDocumento={() => setOriginalPendente(null)}
        />
      )}
      {tela === "revisao" && <Revisao resumo={r} />}
      {tela === "segmentos" && <Segmentos resumo={r} />}
    </div>
  );
}

// ---------------------------------------------------------------- lista

// ---------------------------------------------------------------- perfil
type Aba =
  | "onpage"
  | "ficha"
  | "geral"
  | "busca"
  | "credito"
  | "consorcios"
  | "contratos"
  | "vistorias"
  | "documentos"
  | "linha"
  | "scores"
  | "familia"
  | "conflitos"
  | "historico"
  | "anexos"
  | "revisoes";

function PerfilCliente({
  resumo,
  originalPendente,
  consumirDocumento,
}: {
  resumo: Resumo;
  originalPendente: { pessoaId: string; documento: DocumentoParaFicha } | null;
  consumirDocumento: () => void;
}) {
  const { id = "" } = useParams();
  const perfil = useCarregar(async () => api.pessoas.clientes.perfil.query({ pessoaId: id }), [id]);
  const [parametros, setParametros] = useSearchParams();
  const abaEscolhida = parametros.get("aba");
  const faixaAbas = useRef<HTMLDivElement>(null);
  const site = useSite();
  // biome-ignore lint/correctness/useExhaustiveDependencies: aba e perfil determinam quando o controle selecionado está disponível.
  useEffect(() => {
    const faixa = faixaAbas.current;
    const ativa = faixa?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (!faixa || !ativa) return;
    const limite = faixa.getBoundingClientRect();
    const botao = ativa.getBoundingClientRect();
    if (botao.left < limite.left || botao.right > limite.right)
      faixa.scrollLeft += botao.left - limite.left - (faixa.clientWidth - botao.width) / 2;
  }, [abaEscolhida, perfil.dados]);
  const setAba = (proxima: Aba) => {
    setParametros((anteriores) => {
      const novos = new URLSearchParams(anteriores);
      novos.set("aba", proxima);
      return novos;
    });
  };
  if (perfil.erro) return <Erro mensagem={perfil.erro} tentar={perfil.recarregar} />;
  if (!perfil.dados) return <Carregando texto="Abrindo o perfil…" />;
  const p = perfil.dados;
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  // Pessoa unida a outra: o id antigo redireciona para o id que ficou.
  if (p.redirecionadoDe && p.pessoa.id !== id) return <Navigate to={`${BASE}/${p.pessoa.id}`} replace />;
  const empresas = [...new Map(p.cadastros.map((c) => [c.empresaId, c])).values()];
  const abas = (
    [
      ["onpage", "📄 Ficha Onpage (1 Pág)"],
      ["geral", "Visão geral"],
      ["busca", "Perfil de busca"],
      ["ficha", "Ficha e oportunidades"],
      ["credito", "Crédito Imobiliário (Corban)"],
      ["consorcios", "Consórcios & Soluções Financeiras"],
      ["contratos", "📑 Contratos & Assinatura"],
      ["vistorias", "Vistorias do Imóvel"],
      ["documentos", "Documentos & Dossiê Bancário"],
      ["linha", `Linha do tempo (${p.linhaDoTempo.length})`],
      ["scores", "Scores e próximas ações"],
      ["familia", `Família (${p.familia.length})`],
      ["conflitos", `Conflitos (${p.conflitos.length})`],
      ["historico", "Histórico"],
      ["anexos", "Anexos"],
      ["revisoes", "Revisões cadastrais"],
    ] satisfies [Aba, string][]
  ).filter(
    ([v]) =>
      (ehGama || v !== "consorcios") && (resumo.podeConsultarCrm || !["ficha", "historico", "anexos"].includes(v)),
  );
  const aba =
    abas.find(([valor]) => valor === abaEscolhida)?.[0] ??
    (resumo.podeConsultarCrm && empresas.some((e) => ["imobiliaria", "construtora"].includes(e.empresaTipo))
      ? "ficha"
      : "geral");
  const teclado = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const i = abas.findIndex(([v]) => v === aba);
    const proxima =
      abas[
        e.key === "Home"
          ? 0
          : e.key === "End"
            ? abas.length - 1
            : (i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length
      ];
    if (proxima) {
      setAba(proxima[0]);
      document.getElementById(`aba-c360-${proxima[0]}`)?.focus();
    }
  };
  return (
    <>
      <Link to={BASE} className="c360-voltar">
        <ArrowLeft aria-hidden="true" size={16} /> Voltar para a lista
      </Link>
      <section className="grupo-cartao c360-cabecalho" aria-labelledby="c360-nome">
        <div>
          <h2 id="c360-nome">{p.pessoa.nome}</h2>
          <p className="grupo-ajuda">
            {p.pessoa.tipo === "PJ" ? "Pessoa jurídica" : "Pessoa física"} · id estável {p.pessoa.id.slice(0, 8)} ·
            desde {data(p.pessoa.criadoEm)}
            {p.pessoa.status === "anonimizada" && " · anonimizada a pedido do titular"}
          </p>
          {p.segmentos.length > 0 && (
            <div className="c360-chips">
              <span className="so-leitor">Segmentos:</span>
              {p.segmentos.map((s) => (
                <Chip key={s.id} tom="segmento">
                  {s.nome}
                </Chip>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setAba("onpage")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#eff6ff",
              color: "#1d4ed8",
              border: "1px solid #bfdbfe",
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              marginTop: 8,
            }}
          >
            📄 Abrir Ficha Onpage Executiva (1 Página A4)
          </button>
          <button
            type="button"
            onClick={() => setAba("contratos")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "#f0fdf4",
              color: "#166534",
              border: "1px solid #bbf7d0",
              borderRadius: 6,
              padding: "6px 12px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
              marginTop: 8,
              marginLeft: 8,
            }}
          >
            📑 Contratos em Cofre & Assinaturas Digitais (3)
          </button>
        </div>
        <div className="c360-cabecalho-qualidade">
          <span className="grupo-eyebrow">Qualidade do cadastro</span>
          <Qualidade valor={p.pessoa.qualidade} />
          {p.pessoa.pendencias.length > 0 && (
            <ul className="c360-pendencias">
              {p.pessoa.pendencias.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <div
        ref={faixaAbas}
        className="plat-abas c360-abas-perfil"
        role="tablist"
        aria-label="Seções do perfil"
        onKeyDown={teclado}
      >
        {abas.map(([v, nome]) => (
          <button
            key={v}
            id={`aba-c360-${v}`}
            type="button"
            role="tab"
            aria-selected={aba === v}
            aria-controls={`painel-c360-${v}`}
            tabIndex={aba === v ? 0 : -1}
            onClick={() => setAba(v)}
          >
            {nome}
          </button>
        ))}
      </div>
      <section role="tabpanel" id={`painel-c360-${aba}`} aria-labelledby={`aba-c360-${aba}`} className="c360-painel">
        {aba === "onpage" && (
          <Suspense fallback={<Carregando texto="Gerando Ficha Onpage do Cliente…" />}>
            <FichaOnpageCliente perfil={p} resumo={resumo} />
          </Suspense>
        )}
        {aba === "ficha" && (
          <Suspense fallback={<Carregando texto="Abrindo ficha comercial…" />}>
            <FichaCliente360
              pessoaId={p.pessoa.id}
              atualizarCadastro={perfil.recarregar}
              documentoInicial={originalPendente?.pessoaId === p.pessoa.id ? originalPendente.documento : undefined}
              consumirDocumento={consumirDocumento}
              empresas={empresas}
              cadastro={{ nome: p.pessoa.nome, documento: p.pessoa.campos.documento?.valor ?? null }}
            />
          </Suspense>
        )}
        {aba === "credito" && (
          <Suspense fallback={<Carregando texto="Consultando crédito imobiliário e propostas Corban…" />}>
            <CreditoCorbanCliente360
              key={p.pessoa.id}
              clienteId={p.pessoa.id}
              nome={p.pessoa.nome}
              cpf={p.pessoa.campos.documento?.valor ?? null}
              telefone={p.pessoa.campos.telefone?.valor ?? null}
              email={p.pessoa.campos.email?.valor ?? null}
              rendaCentavos={p.pessoa.campos.renda?.valor ? Number(p.pessoa.campos.renda.valor) * 100 : 1200000}
              aoAtualizar={perfil.recarregar}
            />
          </Suspense>
        )}
        {aba === "consorcios" && (
          <Suspense fallback={<Carregando texto="Consultando consórcios e cotas contempladas do cliente…" />}>
            <ConsorciosCliente360
              clienteId={p.pessoa.id}
              nome={p.pessoa.nome}
              cpf={p.pessoa.campos.documento?.valor ?? null}
              telefone={p.pessoa.campos.telefone?.valor ?? null}
              email={p.pessoa.campos.email?.valor ?? null}
              rendaCentavos={p.pessoa.campos.renda?.valor ? Number(p.pessoa.campos.renda.valor) * 100 : 1200000}
            />
          </Suspense>
        )}
        {aba === "contratos" && (
          <Suspense fallback={<Carregando texto="Abrindo contratos assinados e assinaturas eletrônicas do cliente…" />}>
            <FichaClienteContratos360
              clienteId={p.pessoa.id}
              nome={p.pessoa.nome}
              cpf={p.pessoa.campos.documento?.valor ?? null}
              email={p.pessoa.campos.email?.valor ?? null}
              telefone={p.pessoa.campos.telefone?.valor ?? null}
            />
          </Suspense>
        )}
        {aba === "vistorias" && (
          <Suspense fallback={<Carregando texto="Abrindo laudos de vistoria do cliente…" />}>
            <div style={{ background: "#ffffff", borderRadius: "12px", padding: "20px", border: "1px solid #e2e8f0" }}>
              <div style={{ marginBottom: "16px" }}>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    color: "#0284c7",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Vistorias Imobiliárias & Laudos Periciais · Lei do Inquilinato (Art. 23, III)
                </span>
                <h4 style={{ margin: "2px 0 4px", fontSize: "1.2rem", fontWeight: 800, color: "#0f172a" }}>
                  Laudos Fotográficos de Entrada & Devolução com IA
                </h4>
                <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                  Inspeção fotográfica por cômodo, detecção automática de avarias com IA, comparador de desgaste natural
                  e assinaturas Touch no celular e ICP-Brasil PAdES A1.
                </p>
              </div>
              <PainelVistoriasCliente />
            </div>
          </Suspense>
        )}
        {aba === "documentos" && (
          <Suspense fallback={<Carregando texto="Abrindo documentos e dossiê bancário…" />}>
            <DossieDocumentosBancariosCliente
              clienteId={p.pessoa.id}
              nome={p.pessoa.nome}
              cpf={p.pessoa.campos.documento?.valor ?? null}
              rendaCentavos={p.pessoa.campos.renda?.valor ? Number(p.pessoa.campos.renda.valor) * 100 : 1200000}
              cidade={p.pessoa.campos.cidade?.valor ?? "Tangará da Serra"}
              uf={p.pessoa.campos.uf?.valor ?? "MT"}
              aoAtualizar={perfil.recarregar}
            />
          </Suspense>
        )}
        {aba === "geral" && (
          <>
            <VisaoGeral p={p} resumo={resumo} recarregar={perfil.recarregar} />
            {resumo.podeConsultarCrm && (
              <AtendimentoCrmCliente key={p.pessoa.id} pessoa={p.pessoa.id} atualizado={perfil.recarregar} />
            )}
          </>
        )}
        {aba === "linha" && <LinhaDoTempo p={p} />}
        {aba === "busca" && (
          <Suspense fallback={<Carregando texto="Abrindo o perfil de busca…" />}>
            <PerfilBusca360 pessoaId={p.pessoa.id} podeGravar={resumo.podeGravar} />
          </Suspense>
        )}
        {aba === "scores" && <Scores p={p} />}
        {aba === "familia" && <Familia p={p} />}
        {aba === "conflitos" && <ConflitosPerfil p={p} resumo={resumo} recarregar={perfil.recarregar} />}
        {(aba === "historico" || aba === "anexos") && (
          <Suspense fallback={<Carregando />}>
            <FichaCliente360
              key={`${p.pessoa.id}:${aba}`}
              pessoaId={p.pessoa.id}
              atualizarCadastro={perfil.recarregar}
              empresas={empresas}
              cadastro={{ nome: p.pessoa.nome, documento: p.pessoa.campos.documento?.valor ?? null }}
              secao={aba}
            />
          </Suspense>
        )}
        {aba === "historico" && <LinhaDoTempo p={p} />}
        {aba === "revisoes" && <Historico p={p} resumo={resumo} recarregar={perfil.recarregar} />}
      </section>
      {resumo.podeLgpd && <Lgpd p={p} recarregar={perfil.recarregar} />}
    </>
  );
}

function VisaoGeral({ p, resumo, recarregar }: { p: Perfil; resumo: Resumo; recarregar: () => void }) {
  // O perfil já passou pela autorização cadastral do servidor. A consulta comercial não abrange a
  // ótica e não deve esconder seus vínculos ou a possibilidade de revogar consentimentos.
  const nomes = new Map(p.cadastros.filter((c) => c.empresaTipo !== "outra").map((c) => [c.empresaId, c.empresaNome]));
  const vinculos = p.vinculos.filter((v) => nomes.has(v.empresaId));
  const consentimentos = p.consentimentos;
  const [conferirComplemento, setConferirComplemento] = useState(false);
  const acao = useAcao();
  const [separar, setSeparar] = useState<string[]>([]);
  const [motivo, setMotivo] = useState("");
  const revogar = (empresaId: string, finalidade: string) => {
    if (
      !window.confirm(`Revogar "${FINALIDADE[finalidade] ?? finalidade}" nesta empresa? As outras empresas não mudam.`)
    )
      return;
    void acao
      .executar(
        () =>
          api.pessoas.clientes.consentimentos.revogar.mutate({
            pessoaId: p.pessoa.id,
            empresaId,
            finalidade: finalidade as "marketing_proprio",
          }),
        "Consentimento revogado nesta empresa.",
      )
      .then((ok) => ok && recarregar());
  };
  const enviarSeparacao = (e: FormEvent) => {
    e.preventDefault();
    void acao
      .executar(
        () => api.pessoas.clientes.separar.mutate({ pessoaId: p.pessoa.id, registros: separar, motivo }),
        "Cadastros separados. Eles foram para uma pessoa nova com a linha do tempo, os vínculos e os consentimentos deles.",
      )
      .then((ok) => {
        if (ok) {
          setSeparar([]);
          setMotivo("");
          recarregar();
        }
      });
  };
  const campos: [string, string][] = [
    ["documento", p.pessoa.tipo === "PJ" ? "CNPJ" : "CPF"],
    ["nascimento", "Nascimento"],
    ["cidade", "Cidade"],
    ["bairro", "Bairro"],
    ["endereco", "Endereço"],
  ];
  return (
    <div className="c360-grade">
      {acao.avisos}
      {p.dadosCompletos && p.pessoa.status === "ativa" && (
        <article className="grupo-cartao">
          <h3>Complementação cadastral</h3>
          <p>Confira os dados faltantes e complete as informações com o titular.</p>
          <button
            type="button"
            className="plat-botao"
            aria-expanded={conferirComplemento}
            onClick={() => setConferirComplemento((v) => !v)}
          >
            Conferir complemento do perfil
          </button>
          {conferirComplemento && (
            <Suspense fallback={<Carregando texto="Abrindo conferência…" />}>
              <Complementacao360 pessoaId={p.pessoa.id} />
            </Suspense>
          )}
        </article>
      )}
      <article className="grupo-cartao">
        <h3>Dados cadastrais</h3>
        <dl className="c360-campos">
          {campos.map(([k, rotulo]) => {
            const c = p.pessoa.campos[k];
            return (
              <div key={k}>
                <dt>{rotulo}</dt>
                <dd>{c?.valor ?? "—"}</dd>
              </div>
            );
          })}
        </dl>
      </article>
      <article className="grupo-cartao">
        <h3>Identidades</h3>
        {p.identidades.length === 0 ? (
          <p className="c360-vazio">Nenhum CPF, telefone ou e-mail válido nos cadastros.</p>
        ) : (
          <ul className="c360-lista">
            {p.identidades.map((i) => (
              <li key={i.id}>
                <strong>
                  {i.tipo === "cpf" ? "CPF" : i.tipo === "cnpj" ? "CNPJ" : i.tipo === "email" ? "E-mail" : "Telefone"}
                </strong>{" "}
                <span className="num">{i.valor}</span>{" "}
                <Chip tom={i.forca}>
                  {i.forca === "forte" ? "forte" : i.forca === "media" ? "média" : "fraca"}
                  {i.verificada ? " · verificada" : ""}
                  {i.descartavel ? " · descartável" : ""}
                </Chip>
              </li>
            ))}
          </ul>
        )}
      </article>
      <article className="grupo-cartao">
        <h3>Empresas e vínculos</h3>
        {vinculos.length === 0 ? (
          <p className="c360-vazio">Nenhum vínculo de atendimento disponível.</p>
        ) : (
          <ul className="c360-lista">
            {vinculos.map((v) => (
              <li key={v.id}>
                <strong>{PAPEL[v.papel] ?? v.papel}</strong> em {nomes.get(v.empresaId)} · desde {data(v.desde)}
                {v.ate && ` até ${data(v.ate)}`}
              </li>
            ))}
          </ul>
        )}
      </article>
      <article className="grupo-cartao">
        <h3>Consentimentos por empresa</h3>
        <p className="grupo-ajuda">
          Cada empresa vale por si: nada é herdado de outra empresa. Se dois cadastros da mesma empresa discordam, vale
          o mais restritivo.
        </p>
        {consentimentos.length === 0 ? (
          <p className="c360-vazio">Nenhum consentimento registrado. Sem ele, ofertas ficam bloqueadas.</p>
        ) : (
          <div className="c360-rolagem">
            <table className="c360-tabela c360-consentimentos">
              <thead>
                <tr>
                  <th scope="col">Empresa</th>
                  <th scope="col">Finalidade</th>
                  <th scope="col">Situação</th>
                  <th scope="col">
                    <span className="so-leitor">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {consentimentos.map((c) => (
                  <tr key={`${c.empresaId}-${c.finalidade}`}>
                    <td>{nomes.get(c.empresaId) ?? `Cadastro ${c.empresaId.slice(0, 8)}`}</td>
                    <td>{FINALIDADE[c.finalidade] ?? c.finalidade}</td>
                    <td>
                      <Chip tom={c.situacao}>{SITUACAO[c.situacao]}</Chip> {data(c.em)}
                      {c.divergente && <div className="grupo-ajuda">Cadastros discordam: vale o mais restritivo.</div>}
                    </td>
                    <td>
                      {resumo.podeConsentimento && c.situacao === "concedido" && (
                        <button
                          type="button"
                          className="plat-botao sec peq"
                          disabled={acao.ocupado}
                          onClick={() => revogar(c.empresaId, c.finalidade)}
                        >
                          Revogar
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </article>
      <article className="grupo-cartao c360-largo">
        <h3>Registros cadastrais ({p.cadastros.length})</h3>
        <form onSubmit={enviarSeparacao}>
          <ul className="c360-cadastros">
            {p.cadastros.map((c) => (
              <li key={c.id}>
                {resumo.podeRevisar && p.cadastros.length > 1 && (
                  <input
                    type="checkbox"
                    id={`sep-${c.id}`}
                    checked={separar.includes(c.id)}
                    onChange={(e) =>
                      setSeparar(e.target.checked ? [...separar, c.id] : separar.filter((x) => x !== c.id))
                    }
                  />
                )}
                <label htmlFor={`sep-${c.id}`}>
                  <strong>{c.nome}</strong>
                  <span className="grupo-ajuda">
                    {[c.documento, ...c.telefones, ...c.emails, c.endereco].filter(Boolean).join(" · ") ||
                      "sem contatos"}{" "}
                    · recebido em {data(c.recebidoEm)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {resumo.podeRevisar && separar.length > 0 && (
            <div className="c360-separar">
              <label>
                Por que separar? (fica no histórico)
                <input
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  required
                  minLength={3}
                  maxLength={300}
                />
              </label>
              <button
                type="submit"
                className="plat-botao peq"
                disabled={acao.ocupado || separar.length === p.cadastros.length}
              >
                Separar {separar.length} cadastro(s)
              </button>
              {separar.length === p.cadastros.length && (
                <span className="grupo-ajuda">Deixe pelo menos um cadastro nesta pessoa.</span>
              )}
            </div>
          )}
        </form>
      </article>
    </div>
  );
}

function LinhaDoTempo({ p }: { p: Perfil }) {
  if (!p.linhaDoTempo.length) return <p className="c360-vazio">Nenhum evento recebido das empresas.</p>;
  return (
    <ol className="c360-linha">
      {p.linhaDoTempo.map((e) => (
        <li key={e.id} className={e.empresaTipo}>
          <time dateTime={e.ocorridoEm}>{dataHora(e.ocorridoEm)}</time>
          <div>
            <strong>{EVENTO[e.tipo] ?? e.tipo}</strong> · {"Atendimento"}
            {e.valorCentavos !== null && <span className="num"> · {reais(e.valorCentavos)}</span>}
            {e.canal && <span className="grupo-ajuda"> · {CANAL[e.canal] ?? "Atendimento"}</span>}
            {e.resumo && <p>{e.resumo}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Scores({ p }: { p: Perfil }) {
  const nomeEscopo = (e: string) => (e === "grupo" ? "grupo" : (EMPRESA[e] ?? "Atendimento"));
  return (
    <div className="c360-grade">
      <article className="grupo-cartao c360-largo">
        <h3>Próximas ações sugeridas</h3>
        <p className="grupo-ajuda">
          Pontos por regra (0 a 100), não probabilidade. Cada ação já confere o consentimento da empresa que faria o
          contato e o limite do grupo (4 contatos ativos em 30 dias, 48 h entre contatos).
        </p>
        {p.proximasAcoes.length === 0 ? (
          <p className="c360-vazio">Nenhuma ação sugerida agora.</p>
        ) : (
          <ul className="c360-acoes">
            {p.proximasAcoes.map((a) => (
              <li key={a.codigo} className={a.permitida ? "permitida" : "bloqueada"}>
                <div className="grupo-topo">
                  <strong>{a.titulo}</strong>
                  <Chip tom={a.permitida ? "concedido" : "revogado"}>{a.permitida ? "Permitida" : "Bloqueada"}</Chip>
                </div>
                <p className="grupo-ajuda">
                  {"Atendimento"}
                  {a.ofertaCruzada && " · oferta de outra empresa do grupo"} · {a.pontos} pontos
                </p>
                <ol>
                  {a.motivos.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ol>
                {a.bloqueios.length > 0 && (
                  <p className="c360-bloqueio">
                    {a.bloqueios.join(" · ")}
                    {a.liberadaEm && ` · liberada em ${dataHora(a.liberadaEm)}`}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </article>
      {p.scores.map((s) => (
        <article key={`${s.tipo}-${s.escopo}`} className="grupo-cartao">
          <h3>
            {SCORE[s.tipo] ?? s.tipo} <span className="grupo-ajuda">· {nomeEscopo(s.escopo)}</span>
          </h3>
          <p className="c360-score">
            <strong className="num">{Math.round(s.valor)}</strong> <Chip>{FAIXA[s.faixa] ?? s.faixa}</Chip>
          </p>
          <ol className="c360-motivos">
            {s.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ol>
        </article>
      ))}
    </div>
  );
}

/** Desenho próprio em SVG (sem biblioteca): a pessoa no centro e quem divide telefone ou endereço em volta. */
function Familia({ p }: { p: Perfil }) {
  if (!p.familia.length)
    return (
      <p className="c360-vazio">Ninguém mais divide telefone ou endereço com esta pessoa nos cadastros do grupo.</p>
    );
  const largura = 560;
  const altura = 320;
  const cx = largura / 2;
  const cy = altura / 2;
  const raio = 120;
  const nos = p.familia.map((f, i) => {
    const angulo = (2 * Math.PI * i) / p.familia.length - Math.PI / 2;
    return { ...f, x: cx + raio * Math.cos(angulo), y: cy + raio * Math.sin(angulo) };
  });
  return (
    <div className="grupo-cartao">
      <p className="grupo-ajuda">
        Indício pelos cadastros (mesmo telefone ou endereço), não parentesco confirmado. Use no atendimento com cuidado.
      </p>
      <svg
        className="c360-familia"
        viewBox={`0 0 ${largura} ${altura}`}
        role="img"
        aria-label={`${p.pessoa.nome} e ${p.familia.length} pessoa(s) relacionada(s): ${p.familia.map((f) => `${f.nome} (${f.relacoes.join(", ")})`).join("; ")}`}
      >
        {nos.map((n) => (
          <g key={`l-${n.pessoaId}`}>
            <line x1={cx} y1={cy} x2={n.x} y2={n.y} className="c360-familia-linha" />
            <text x={(cx + n.x) / 2} y={(cy + n.y) / 2 - 6} className="c360-familia-rel" textAnchor="middle">
              {n.relacoes.join(" · ")}
            </text>
          </g>
        ))}
        <g>
          <circle cx={cx} cy={cy} r={34} className="c360-familia-centro" />
          <text x={cx} y={cy + 4} textAnchor="middle" className="c360-familia-nome centro">
            {p.pessoa.nome.split(" ")[0]}
          </text>
        </g>
        {nos.map((n) => (
          <g key={`n-${n.pessoaId}`}>
            <circle cx={n.x} cy={n.y} r={28} className="c360-familia-no" />
            <text x={n.x} y={n.y + 4} textAnchor="middle" className="c360-familia-nome">
              {n.nome.length > 14 ? `${n.nome.slice(0, 13)}…` : n.nome}
            </text>
          </g>
        ))}
      </svg>
      <ul className="c360-lista">
        {p.familia.map((f) => (
          <li key={f.pessoaId}>
            <Link to={`${BASE}/${f.pessoaId}`}>{f.nome}</Link> · {f.relacoes.join(", ")}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Cartao({ lado, titulo }: { lado: Lado; titulo: string }) {
  const linhas: [string, string | null][] = [
    ["Documento", lado.documento],
    ["Nascimento", lado.nascimento],
    ["Telefones", lado.telefones.join(", ") || null],
    ["E-mails", lado.emails.join(", ") || null],
    ["Endereço", lado.endereco],
  ];
  return (
    <article className="c360-lado" aria-label={titulo}>
      <span className="grupo-eyebrow">{titulo}</span>
      <h4>{lado.nome}</h4>
      <dl>
        {linhas.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v ?? "—"}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}

/** Par lado a lado com a explicação da pontuação e as decisões "é a mesma / não é / pular". */
function Par(props: {
  a: Lado;
  b: Lado;
  pontuacao: number | null;
  contribuicoes: { campo: string; nivel: string; peso: number; descricao: string }[];
  podeDecidir: boolean;
  aoDecidir: () => void;
  aoPular?: () => void;
}) {
  const acao = useAcao();
  const [motivo, setMotivo] = useState("");
  const decidir = (decisao: "mesma" | "nao_e") => {
    void acao
      .executar(
        () =>
          api.pessoas.clientes.julgar.mutate({
            registroA: props.a.id,
            registroB: props.b.id,
            decisao,
            motivo: motivo.trim() || (decisao === "mesma" ? "Confirmado na revisão" : "Pessoas diferentes na revisão"),
          }),
        decisao === "mesma"
          ? "Cadastros unidos."
          : "Marcados como pessoas diferentes: não serão unidos automaticamente.",
      )
      .then((ok) => ok && props.aoDecidir());
  };
  return (
    <div className="c360-par">
      <div className="c360-par-lados">
        <Cartao lado={props.a} titulo="Cadastro A" />
        <Cartao lado={props.b} titulo="Cadastro B" />
      </div>
      <div className="c360-par-explica">
        <p>
          <GitMerge size={16} aria-hidden="true" /> Chance estimada pelo modelo:{" "}
          <strong>{props.pontuacao === null ? "—" : `${Math.round(props.pontuacao * 100)}%`}</strong> (faixa cinza:
          precisa de uma pessoa)
        </p>
        <ul>
          {props.contribuicoes.map((c) => (
            <li key={`${c.campo}-${c.nivel}`}>
              {c.descricao}{" "}
              <span className={`num ${c.peso >= 0 ? "pos" : "neg"}`}>
                ({c.peso >= 0 ? "+" : ""}
                {c.peso.toLocaleString("pt-BR")})
              </span>
            </li>
          ))}
        </ul>
      </div>
      {acao.avisos}
      {props.podeDecidir ? (
        <div className="c360-decisao">
          <label>
            Motivo (opcional, fica no histórico)
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={300} />
          </label>
          <div className="grupo-acoes">
            <button type="button" className="plat-botao peq" disabled={acao.ocupado} onClick={() => decidir("mesma")}>
              É a mesma pessoa
            </button>
            <button
              type="button"
              className="plat-botao sec peq"
              disabled={acao.ocupado}
              onClick={() => decidir("nao_e")}
            >
              Não é a mesma pessoa
            </button>
            {props.aoPular && (
              <button type="button" className="plat-botao sec peq" disabled={acao.ocupado} onClick={props.aoPular}>
                Pular
              </button>
            )}
          </div>
        </div>
      ) : (
        <p className="grupo-ajuda">Seu perfil pode ver a fila, mas a decisão é de quem tem a permissão de revisão.</p>
      )}
    </div>
  );
}

function ConflitosPerfil({ p, resumo, recarregar }: { p: Perfil; resumo: Resumo; recarregar: () => void }) {
  const [pulados, setPulados] = useState<string[]>([]);
  const visiveis = p.conflitos.filter((c) => !pulados.includes(c.julgamentoId));
  if (!p.conflitos.length) return <p className="c360-vazio">Nenhuma possível duplicidade para revisar.</p>;
  if (!visiveis.length)
    return (
      <p className="c360-vazio">
        Você pulou todos os pares.{" "}
        <button type="button" className="plat-botao sec peq" onClick={() => setPulados([])}>
          Mostrar de novo
        </button>
      </p>
    );
  const c = visiveis[0]!;
  return (
    <div className="grupo-cartao">
      <p className="grupo-ajuda">
        Par {p.conflitos.length - visiveis.length + 1} de {p.conflitos.length}
      </p>
      <Par
        key={c.julgamentoId}
        a={c.deste}
        b={c.outro}
        pontuacao={c.pontuacao}
        contribuicoes={c.contribuicoes}
        podeDecidir={resumo.podeRevisar}
        aoDecidir={recarregar}
        aoPular={() => setPulados([...pulados, c.julgamentoId])}
      />
    </div>
  );
}

function Historico({ p, resumo, recarregar }: { p: Perfil; resumo: Resumo; recarregar: () => void }) {
  const acao = useAcao();
  const desfazer = (id: string) => {
    const motivo = window.prompt("Por que desfazer? (fica no histórico)");
    if (!motivo || motivo.trim().length < 3) return;
    void acao
      .executar(
        () => api.pessoas.clientes.desfazer.mutate({ eventoId: id, motivo: motivo.trim() }),
        "Mudança desfeita.",
      )
      .then((ok) => ok && recarregar());
  };
  if (!p.historico.length) return <p className="c360-vazio">Nenhuma união ou separação nesta pessoa.</p>;
  return (
    <div className="grupo-cartao">
      {acao.avisos}
      <ol className="c360-historico">
        {p.historico.map((h) => (
          <li key={h.id}>
            <div className="grupo-topo">
              <strong>
                {UNIFICACAO[h.tipo] ?? h.tipo}
                {h.desfeito && " (desfeita)"}
              </strong>
              <time dateTime={h.criadoEm}>{dataHora(h.criadoEm)}</time>
            </div>
            <p>
              {h.motivo.startsWith("Cadastro recebido de ") ? "Cadastro recebido" : h.motivo} · por {h.autor} ·{" "}
              {h.registros.length} cadastro(s), {h.contagens.eventos} evento(s), {h.contagens.vinculos} vínculo(s),{" "}
              {h.contagens.consentimentos} consentimento(s)
            </p>
            {resumo.podeRevisar && h.podeDesfazer && (
              <button
                type="button"
                className="plat-botao sec peq"
                disabled={acao.ocupado}
                onClick={() => desfazer(h.id)}
              >
                <Undo2 aria-hidden="true" /> Desfazer
              </button>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Lgpd({ p, recarregar }: { p: Perfil; recarregar: () => void }) {
  const acao = useAcao();
  const [arquivo, setArquivo] = useState<string | null>(null);
  const exportar = () =>
    void acao.executar(async () => {
      const dados = await api.pessoas.clientes.lgpd.exportar.mutate({ pessoaId: p.pessoa.id });
      setArquivo(URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" })));
    }, "Exportação pronta para baixar. O acesso foi registrado.");
  const anonimizar = () => {
    const confirmacao = window.prompt(
      "Anonimizar apaga nome, documento, contatos e endereço. Digite ANONIMIZAR para confirmar.",
    );
    if (confirmacao !== "ANONIMIZAR") return;
    const motivo = window.prompt("Motivo (ex.: pedido do titular, protocolo)") ?? "";
    if (motivo.trim().length < 5) return;
    void acao
      .executar(
        () =>
          api.pessoas.clientes.lgpd.anonimizar.mutate({
            pessoaId: p.pessoa.id,
            confirmacao: "ANONIMIZAR",
            motivo: motivo.trim(),
          }),
        "Titular anonimizado.",
      )
      .then((ok) => ok && recarregar());
  };
  return (
    <section className="grupo-cartao c360-lgpd" aria-labelledby="c360-lgpd">
      <h2 id="c360-lgpd">Direitos do titular (LGPD)</h2>
      <p className="grupo-ajuda">
        A exportação traz tudo o que o Cliente 360 guarda desta pessoa. A receita oftalmológica não está aqui: é
        exportada pela ótica, à parte.
      </p>
      {acao.avisos}
      <div className="grupo-acoes">
        <button type="button" className="plat-botao sec peq" disabled={acao.ocupado} onClick={exportar}>
          <Download aria-hidden="true" /> Exportar dados do titular
        </button>
        {arquivo && (
          <a className="plat-botao peq" href={arquivo} download={`titular-${p.pessoa.id.slice(0, 8)}.json`}>
            Baixar arquivo
          </a>
        )}
        {p.pessoa.status !== "anonimizada" && (
          <button type="button" className="plat-botao sec peq c360-perigo" disabled={acao.ocupado} onClick={anonimizar}>
            Anonimizar
          </button>
        )}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- fila de revisão

function Revisao({ resumo }: { resumo: Resumo }) {
  const fila = useCarregar(async () => api.pessoas.clientes.conflitos.query({ limite: 100 }), []);
  const [pulados, setPulados] = useState<string[]>([]);
  if (fila.erro) return <Erro mensagem={fila.erro} tentar={fila.recarregar} />;
  if (!fila.dados) return <Carregando texto="Carregando a fila de revisão…" />;
  const visiveis = fila.dados.filter((c) => !pulados.includes(c.julgamentoId));
  return (
    <section className="grupo-cartao" aria-labelledby="c360-revisao">
      <div className="grupo-topo">
        <h2 id="c360-revisao">Fila de revisão</h2>
        <p className="grupo-ajuda">
          {fila.dados.length} par(es) na faixa cinza · "não é" impede a união automática daqui em diante
        </p>
      </div>
      {fila.dados.length === 0 && (
        <p className="c360-vazio">
          <Users size={16} aria-hidden="true" /> Nada para revisar. Pares com chance entre 60% e 99% aparecem aqui.
        </p>
      )}
      {fila.dados.length > 0 && visiveis.length === 0 && (
        <p className="c360-vazio">
          Você pulou todos os pares.{" "}
          <button type="button" className="plat-botao sec peq" onClick={() => setPulados([])}>
            Recomeçar
          </button>
        </p>
      )}
      {visiveis[0] && (
        <>
          <p className="grupo-ajuda">
            Par {fila.dados.length - visiveis.length + 1} de {fila.dados.length} ·{" "}
            <Link to={`${BASE}/${visiveis[0].a.pessoaId}`}>abrir perfil A</Link> ·{" "}
            <Link to={`${BASE}/${visiveis[0].b.pessoaId}`}>abrir perfil B</Link>
          </p>
          <Par
            key={visiveis[0].julgamentoId}
            a={visiveis[0].a}
            b={visiveis[0].b}
            pontuacao={visiveis[0].pontuacao}
            contribuicoes={visiveis[0].contribuicoes}
            podeDecidir={resumo.podeRevisar}
            aoDecidir={fila.recarregar}
            aoPular={() => setPulados([...pulados, visiveis[0]!.julgamentoId])}
          />
        </>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- segmentos (editor visual → JsonLogic)

/**
 * Editor próprio e pequeno (decisão registrada em docs/CLIENTE-360.md: o react-querybuilder traria
 * Redux Toolkit e immer só para isto). Cada condição vira um nó JsonLogic; o grupo vira "and"/"or".
 */
interface Condicao {
  campo: string;
  operador: string;
  valor: string;
}
type Combinador = "and" | "or";

const OPERADORES: Record<string, [string, string][]> = {
  numero: [
    [">=", "é pelo menos"],
    ["<=", "é no máximo"],
    [">", "é maior que"],
    ["<", "é menor que"],
    ["==", "é igual a"],
  ],
  texto: [
    ["==", "é igual a"],
    ["!=", "é diferente de"],
  ],
  opcao: [
    ["==", "é"],
    ["!=", "não é"],
  ],
  lista: [
    ["in", "inclui"],
    ["!in", "não inclui"],
  ],
  booleano: [
    ["true", "sim"],
    ["false", "não"],
  ],
};

function condicaoParaJson(c: Condicao, campos: readonly Campo[]): unknown {
  const def = campos.find((x) => x.campo === c.campo);
  const v = { var: c.campo };
  if (!def) return true;
  if (def.tipo === "booleano") return { "==": [v, c.operador === "true"] };
  if (def.tipo === "lista") {
    const regra = { in: [c.valor, v] };
    return c.operador === "!in" ? { "!": regra } : regra;
  }
  const valor = def.tipo === "numero" ? Number(c.valor.replace(",", ".")) : c.valor;
  return { [c.operador]: [v, valor] };
}

function paraJsonLogic(combinador: Combinador, condicoes: Condicao[], campos: readonly Campo[]) {
  return { [combinador]: condicoes.map((c) => condicaoParaJson(c, campos)) };
}

/** Lê de volta uma regra salva por este editor; null quando foi escrita à mão em outro formato. */
function deJsonLogic(regra: unknown): { combinador: Combinador; condicoes: Condicao[] } | null {
  if (!regra || typeof regra !== "object") return null;
  const [op, lista] = Object.entries(regra as Record<string, unknown>)[0] ?? [];
  if ((op !== "and" && op !== "or") || !Array.isArray(lista)) return null;
  const condicoes: Condicao[] = [];
  for (const no of lista) {
    const [o, args] = Object.entries((no ?? {}) as Record<string, unknown>)[0] ?? [];
    if (o === "!" && args && typeof args === "object" && "in" in (args as object)) {
      const [valor, v] = (args as { in: [string, { var: string }] }).in;
      condicoes.push({ campo: v.var, operador: "!in", valor: String(valor) });
    } else if (o === "in" && Array.isArray(args)) {
      const [valor, v] = args as [string, { var: string }];
      condicoes.push({ campo: v.var, operador: "in", valor: String(valor) });
    } else if (o && Array.isArray(args) && args[0] && typeof args[0] === "object" && "var" in args[0]) {
      const campo = (args[0] as { var: string }).var;
      if (typeof args[1] === "boolean") condicoes.push({ campo, operador: String(args[1]), valor: "" });
      else condicoes.push({ campo, operador: o, valor: String(args[1]) });
    } else return null;
  }
  return { combinador: op, condicoes };
}

function Segmentos({ resumo }: { resumo: Resumo }) {
  const campos = useCarregar(async () => api.pessoas.clientes.segmentos.campos.query(), []);
  const lista = useCarregar(async () => api.pessoas.clientes.segmentos.listar.query(), []);
  if (campos.erro || lista.erro)
    return (
      <Erro
        mensagem={campos.erro ?? lista.erro ?? ""}
        tentar={() => {
          campos.recarregar();
          lista.recarregar();
        }}
      />
    );
  if (!campos.dados || !lista.dados) return <Carregando texto="Carregando segmentos…" />;
  return (
    <div className="c360-grade">
      <Editor
        campos={campos.dados}
        podeSalvar={resumo.podeSegmentos}
        aoSalvar={lista.recarregar}
        segmentos={lista.dados}
      />
    </div>
  );
}

function Editor(props: { campos: readonly Campo[]; podeSalvar: boolean; aoSalvar: () => void; segmentos: Segmento[] }) {
  const { campos } = props;
  const novaCondicao = (): Condicao => ({ campo: "empresas", operador: "in", valor: "otica" });
  const [editando, setEditando] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [combinador, setCombinador] = useState<Combinador>("and");
  const [condicoes, setCondicoes] = useState<Condicao[]>([novaCondicao()]);
  const [teste, setTeste] = useState<Awaited<ReturnType<typeof api.pessoas.clientes.segmentos.testar.mutate>> | null>(
    null,
  );
  const acao = useAcao();
  const regra = paraJsonLogic(combinador, condicoes, campos);
  const mudar = (i: number, parte: Partial<Condicao>) =>
    setCondicoes(condicoes.map((c, j) => (j === i ? { ...c, ...parte } : c)));
  const trocarCampo = (i: number, campo: string) => {
    const def = campos.find((c) => c.campo === campo);
    const operador = OPERADORES[def?.tipo ?? "texto"]![0]![0];
    const valor = def && "opcoes" in def ? (def.opcoes[0] ?? "") : "";
    mudar(i, { campo, operador, valor });
  };
  const abrir = (s: Segmento) => {
    const lido = deJsonLogic(s.regra);
    setEditando(s.id);
    setNome(s.nome);
    setDescricao(s.descricao);
    if (lido) {
      setCombinador(lido.combinador);
      setCondicoes(lido.condicoes);
    }
    setTeste(null);
  };
  const limpar = () => {
    setEditando(null);
    setNome("");
    setDescricao("");
    setCombinador("and");
    setCondicoes([novaCondicao()]);
    setTeste(null);
  };
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    void acao
      .executar(
        () => api.pessoas.clientes.segmentos.salvar.mutate({ id: editando ?? undefined, nome, descricao, regra }),
        "Segmento salvo.",
      )
      .then((ok) => {
        if (ok) {
          limpar();
          props.aoSalvar();
        }
      });
  };
  const remover = (s: Segmento) => {
    if (!window.confirm(`Desativar o segmento "${s.nome}"?`)) return;
    void acao
      .executar(() => api.pessoas.clientes.segmentos.remover.mutate({ id: s.id }), "Segmento desativado.")
      .then((ok) => ok && props.aoSalvar());
  };
  const testar = () =>
    void acao.executar(
      async () => setTeste(await api.pessoas.clientes.segmentos.testar.mutate({ regra })),
      "Teste concluído.",
    );
  return (
    <>
      <article className="grupo-cartao">
        <h3>Segmentos ativos</h3>
        {props.segmentos.length === 0 ? (
          <p className="c360-vazio">Nenhum segmento. Monte as condições ao lado e salve.</p>
        ) : (
          <ul className="c360-lista">
            {props.segmentos.map((s) => (
              <li key={s.id}>
                <strong>{s.nome}</strong>
                {s.descricao && <span className="grupo-ajuda"> · {s.descricao}</span>}
                <div className="grupo-acoes">
                  <button type="button" className="plat-botao sec peq" onClick={() => abrir(s)}>
                    Abrir
                  </button>
                  {props.podeSalvar && (
                    <button
                      type="button"
                      className="plat-botao sec peq"
                      disabled={acao.ocupado}
                      onClick={() => remover(s)}
                    >
                      Desativar
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>
      <article className="grupo-cartao c360-largo">
        <h3>{editando ? "Editar segmento" : "Novo segmento"}</h3>
        <form onSubmit={salvar} className="c360-editor">
          <div className="grupo-form">
            <label>
              Nome
              <input value={nome} onChange={(e) => setNome(e.target.value)} required minLength={3} maxLength={80} />
            </label>
            <label>
              Descrição
              <input value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={300} />
            </label>
          </div>
          <fieldset className="c360-condicoes">
            <legend>
              Entram as pessoas que atendem a{" "}
              <select
                aria-label="Combinar condições"
                value={combinador}
                onChange={(e) => setCombinador(e.target.value as Combinador)}
              >
                <option value="and">todas as condições</option>
                <option value="or">qualquer condição</option>
              </select>
            </legend>
            {condicoes.map((c, i) => {
              const def = campos.find((x) => x.campo === c.campo);
              const tipo = def?.tipo ?? "texto";
              return (
                <div className="c360-condicao" key={i}>
                  <select
                    aria-label={`Campo da condição ${i + 1}`}
                    value={c.campo}
                    onChange={(e) => trocarCampo(i, e.target.value)}
                  >
                    {campos.map((x) => (
                      <option key={x.campo} value={x.campo}>
                        {x.rotulo}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Operador da condição ${i + 1}`}
                    value={c.operador}
                    onChange={(e) => mudar(i, { operador: e.target.value })}
                  >
                    {OPERADORES[tipo]!.map(([v, r]) => (
                      <option key={v} value={v}>
                        {r}
                      </option>
                    ))}
                  </select>
                  {tipo !== "booleano" &&
                    (def && "opcoes" in def ? (
                      <select
                        aria-label={`Valor da condição ${i + 1}`}
                        value={c.valor}
                        onChange={(e) => mudar(i, { valor: e.target.value })}
                      >
                        {def.opcoes.map((o) => (
                          <option key={o} value={o}>
                            {EMPRESA[o] ?? PAPEL[o] ?? FAIXA[o] ?? o}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        aria-label={`Valor da condição ${i + 1}`}
                        value={c.valor}
                        inputMode={tipo === "numero" ? "decimal" : undefined}
                        onChange={(e) => mudar(i, { valor: e.target.value })}
                        required
                      />
                    ))}
                  <button
                    type="button"
                    className="plat-botao sec peq"
                    disabled={condicoes.length === 1}
                    onClick={() => setCondicoes(condicoes.filter((_, j) => j !== i))}
                    aria-label={`Remover condição ${i + 1}`}
                  >
                    Remover
                  </button>
                </div>
              );
            })}
            <button
              type="button"
              className="plat-botao sec peq"
              onClick={() => setCondicoes([...condicoes, novaCondicao()])}
            >
              Adicionar condição
            </button>
          </fieldset>
          <details>
            <summary>Ver a regra em JsonLogic</summary>
            <pre className="grupo-json">{JSON.stringify(regra, null, 2)}</pre>
          </details>
          {acao.avisos}
          {teste && (
            <p role="status" className="c360-ok">
              {teste.total} de {teste.avaliadas} pessoa(s) entram neste segmento
              {teste.amostra.length > 0 &&
                `: ${teste.amostra.map((a) => a.nome).join(", ")}${teste.total > teste.amostra.length ? "…" : ""}`}
            </p>
          )}
          <div className="grupo-acoes">
            <button type="button" className="plat-botao sec peq" disabled={acao.ocupado} onClick={testar}>
              Testar agora
            </button>
            {props.podeSalvar ? (
              <button type="submit" className="plat-botao peq" disabled={acao.ocupado}>
                Salvar segmento
              </button>
            ) : (
              <span className="grupo-ajuda">Salvar segmentos exige a permissão de segmentos.</span>
            )}
            {editando && (
              <button type="button" className="plat-botao sec peq" onClick={limpar}>
                Novo
              </button>
            )}
          </div>
        </form>
      </article>
    </>
  );
}
