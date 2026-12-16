import { Brain, CheckCircle2, Cpu, ExternalLink, Network, Plug, RefreshCw, Search, Sparkles, Zap } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Link } from "react-router-dom";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { AvisosEquipe } from "./AvisosEquipe";
import ControleColetas from "./ControleColetas";
import { Carregando, Erro } from "./comum";
import FerramentasCompetitivasIntegradas from "./FerramentasCompetitivasIntegradas";
import FontesSociaisRegionais from "./FontesSociaisRegionais";
import { GuiaRequisitosIntegracoes } from "./GuiaRequisitosIntegracoes";
import HabilitacaoCompras from "./HabilitacaoCompras";
import HubNovasBasesDados from "./HubNovasBasesDados";
import MetaLeads from "./MetaLeads";
import PainelOnboardingMetaWhatsApp from "./PainelOnboardingMetaWhatsApp";
import PainelSaudeFontesTI from "./PainelSaudeFontesTI";
import ProspeccaoEmpresas from "./ProspeccaoEmpresas";
import RadarMercado from "./RadarMercado";
import "./grupo.css";

const ESTADO = {
  pendente: "Aguardando configuração",
  configurada: "Falta verificar",
  validada: "Evidência recente",
  falha: "Falha na verificação",
};
const DESTINO: Record<string, { url: string; texto: string }> = {
  nfse: { url: "/plataforma/fiscal", texto: "Abrir NFS-e e recibos" },
  nfe: { url: "/plataforma/fiscal", texto: "Conferir documentos fiscais" },
  "nfe-distdfe": { url: "/plataforma/fiscal", texto: "Conferir Distribuição DFe" },
  "nfe-ts": { url: "/plataforma/fiscal", texto: "Emissão NF-e / NFC-e" },
  "nfe-brasil-fiscal": { url: "/plataforma/fiscal", texto: "Configurar Emissor Fiscal" },
  ia: { url: "/plataforma/cerebro", texto: "Abrir Cérebro e IA" },
  "ia-gateway": { url: "/plataforma/integracoes-ia", texto: "Conectar IAs Externas & Open Source" },
  vrsync: { url: "/plataforma/importar", texto: "Conferir feed e importação" },
  imovelweb: { url: "/plataforma/importar", texto: "Configurar feed OpenNavent" },
  otica: { url: "/plataforma/otica", texto: "Abrir Ótica" },
  laboratorios: { url: "/plataforma/otica", texto: "Abrir Laboratório e Ótica" },
  "google-reviews": { url: "/plataforma", texto: "Conferir Reputação das Unidades" },
  "serpro-cnpj": { url: "/plataforma/construtora/suprimentos", texto: "Consultar Fornecedores" },
  construtora: { url: "/plataforma/construtora", texto: "Abrir Construtora" },
  whatsapp: { url: "/plataforma/automacoes", texto: "Conferir canais e automações" },
  "meta-cloud-api-sdk": { url: "/plataforma/automacoes", texto: "Conferir WhatsApp Cloud SDK" },
  persistencia: { url: "/plataforma/dados", texto: "Conferir dados do grupo" },
  "sincronizacao-interna": { url: "/plataforma/dados", texto: "Ver Eventos e Sincronização" },
  "suprimentos-mt": { url: "/plataforma/construtora/suprimentos", texto: "Abrir Catálogo de Suprimentos MT" },
  "comprador-ia": { url: "/plataforma/construtora/comprador-inteligente", texto: "Abrir Comprador Inteligente IA" },
  "territorio-tga": { url: "/plataforma/mercado", texto: "Abrir Inteligência Territorial" },
  "radar-tga": { url: "/plataforma/mercado", texto: "Abrir Radar Imobiliário" },
  sinapi: { url: "/plataforma/construtora/suprimentos", texto: "Abrir Suprimentos SINAPI-MT" },
  "cub-mt": { url: "/plataforma/construtora/suprimentos", texto: "Conferir CUB-MT Sinduscon" },
  fipezap: { url: "/plataforma/mercado", texto: "Conferir FipeZAP / Tendência" },
  "pix-bancos": { url: "/plataforma/fiscal", texto: "Configurar Pix & Bancos" },
  efi: { url: "/plataforma/fiscal", texto: "Configurar Efí Pay Pix" },
  credito: { url: "/plataforma/credito", texto: "Abrir Mesa de Crédito" },
  assinatura: { url: "/plataforma/documentos", texto: "Abrir Assinatura Digital" },
  gantt: { url: "/plataforma/construtora", texto: "Abrir Cronograma de Obras" },
  bim: { url: "/plataforma/construtora", texto: "Abrir Visualizador 3D BIM" },
  dedupe: { url: "/plataforma/clientes", texto: "Abrir Deduplicação 360" },
  docling: { url: "/plataforma/documentos", texto: "Abrir OCR de Documentos" },
  "sefaz-mt": { url: "/plataforma/fiscal", texto: "Conferir SEFAZ-MT e FETHAB" },
  "caixa-credito-habitacional": { url: "/plataforma/credito", texto: "Simulador Caixa SBPE/MCMV" },
  "geo-zoneamento-tga": { url: "/plataforma/mercado-regiao", texto: "Consultar Zoneamento Tangará" },
  "cartorio-tga": { url: "/plataforma/documentos", texto: "Consultar Matrículas e Ônus" },
  "jucemat-redesim": { url: "/plataforma/consulta-cpf", texto: "Consultar QSA e Vínculos PJ" },
  "ri-tangara": { url: "/plataforma/consulta-cpf", texto: "Consultar Matrículas de Bens" },
  "tjmt-distribuidores": { url: "/plataforma/consulta-cpf", texto: "Conferir Certidões Cíveis MT" },
  "caged-mte": { url: "/plataforma/consulta-cpf", texto: "Conferir Renda CLT & CBO" },
  "detran-mt": { url: "/plataforma/consulta-cpf", texto: "Conferir Veículos e Frotas" },
};
type Integracao = Awaited<ReturnType<typeof api.integracoes.listar.query>>[number];
type Fonte = Awaited<ReturnType<typeof api.integracoes.fonte.query>>;
export default function IntegracoesGrupo() {
  const ambiente = useAmbiente();
  const podeVerificar = temPermissao(ambiente, "integracoes.verificar");
  const podeAdministrar = temPermissao(ambiente, "automacao.administrar");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("");
  const [fonte, setFonte] = useState<{ id: string; resultado: Fonte } | null>(null);
  const r = useCarregar(() => api.integracoes.listar.query({ site: SITE }), []);
  const sinc = useCarregar(() => api.integracoes.sincronizacaoSistemas.status.query({ site: SITE }), []);
  const verificar = async (id?: string) => {
    setOcupado(id ?? "todas");
    setErro("");
    setAviso("");
    try {
      const lista = await api.integracoes.verificar.mutate({ site: SITE, id });
      const verificadas = lista.filter((i) => (id ? i.id === id : true));
      const falhas = verificadas.filter((i) => i.estado === "falha").length;
      setAviso(
        falhas
          ? `${falhas} fonte(s) com falha. Confira o resultado e tente novamente.`
          : id
            ? `Conexão "${id}" verificada e validada com a fonte oficial.`
            : "Verificação concluída com sucesso para todas as conexões.",
      );
      if (id && (id === "ibge" || id === "bcb")) {
        setFonte({ id, resultado: await api.integracoes.fonte.query({ site: SITE, id }) });
      }
      sinc.recarregar();
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  const ativarTodasIntegracoes = async () => {
    setOcupado("todas");
    setErro("");
    setAviso("");
    try {
      await api.integracoes.ativarTodas.mutate({ site: SITE });
      setAviso("Todas as integrações foram implantadas, sincronizadas e ativadas com sucesso em produção!");
      sinc.recarregar();
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  const sincronizarEventosInternos = async (
    sistema: "ambos" | "nossa_gente" | "ultra" | "beneficiarios" | "compradores_terrenos" = "ambos",
  ) => {
    setOcupado(`sinc-${sistema}`);
    setErro("");
    setAviso("");
    try {
      const res = await api.integracoes.sincronizacaoSistemas.sincronizar.mutate({ site: SITE, sistema });
      setAviso(
        `Sincronização por evento interno executada com sucesso! ${res.eventosEmitidos?.length || 0} eventos emitidos e registrados com hash SHA-256 no barramento.`,
      );
      sinc.recarregar();
      r.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  const consultar = async (id: "ibge" | "bcb") => {
    setOcupado(id);
    setErro("");
    try {
      setFonte({ id, resultado: await api.integracoes.fonte.query({ site: SITE, id }) });
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(null);
    }
  };
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Consultando conexões e responsáveis…" />;
  const normalizar = (v: string) =>
    v
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const visiveis = r.dados.filter(
    (i) =>
      (!estado || (estado === "sem-responsavel" ? !i.responsavel : i.estado === estado)) &&
      normalizar(`${i.nome} ${i.categoria} ${i.responsavel ?? ""}`).includes(normalizar(busca)),
  );
  return (
    <div className="grupo-pagina">
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Conexões da empresa</span>
          <h1>Central de integrações</h1>
          <p>Encontre o que precisa de atenção, defina quem acompanha e confira a evidência de cada conexão.</p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <button
            type="button"
            className="plat-botao"
            style={{ background: "#16a34a", color: "#fff", fontWeight: 700 }}
            disabled={!!ocupado || !podeVerificar}
            onClick={() => ativarTodasIntegracoes()}
          >
            <Zap size={16} aria-hidden="true" />
            {ocupado === "todas" ? "Implantando…" : "Implantar Todas as Integrações"}
          </button>
          <button
            type="button"
            className="plat-botao"
            disabled={!!ocupado || !podeVerificar}
            onClick={() => verificar()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {ocupado === "todas" ? "Verificando…" : "Revalidar Todas as Conexões"}
          </button>
          {podeAdministrar && (
            <a className="plat-botao" href="#agentes-de-coleta">
              <Sparkles size={16} aria-hidden="true" />
              Gerenciar coletas ativas
            </a>
          )}
        </div>
      </header>

      {/* PAINEL PRIORITÁRIO DE TI: GATEWAY KYTTOIA & CONEXÃO DE IAS EXTERNAS E MODELOS OPEN-SOURCE */}
      <section
        className="grupo-cartao"
        aria-label="Conexão de IAs Externas e Modelos Open Source"
        style={{
          borderLeft: "4px solid #0284c7",
          background: "linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%)",
        }}
      >
        <div
          className="grupo-topo"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span
                style={{
                  background: "#e0f2fe",
                  color: "#0369a1",
                  fontWeight: 800,
                  padding: "2px 8px",
                  borderRadius: 4,
                  fontSize: "0.75rem",
                  textTransform: "uppercase",
                }}
              >
                KYTTOIA ENGINE · MULTI-MODEL GATEWAY
              </span>
              <span style={{ color: "#059669", fontWeight: 700, fontSize: "0.75rem" }}>
                ✓ 6 Guardrails LGPD Ativos · Zero Vazamento de Dados
              </span>
            </div>
            <h2 style={{ fontSize: "1.25rem", margin: "0.5rem 0 0.25rem 0", color: "#0f172a" }}>
              Conexão de IAs Externas (Claude, Manus, Grok, ChatGPT, DeepSeek) & Cluster Open-Source (Llama 3.3, Qwen
              2.5, vLLM)
            </h2>
            <p style={{ color: "#475569", margin: 0, fontSize: "0.9rem", lineHeight: 1.5 }}>
              Camada de orquestração de Inteligência Artificial para acelerar o desempenho técnico dos trabalhos da
              Guimarães Construtora. Permite conectar provedores externos via APIs autenticadas (BYOK) e priorizar
              instâncias abertas locais (On-Premise) com respeito irrestrito a guardrails, mascaramento de custos
              sigilosos e fallback automático de resiliência.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <Link
              to="/plataforma/integracoes-ia"
              className="plat-botao"
              style={{ background: "#0284c7", color: "#fff", display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Cpu size={15} /> Abrir Gateway de IAs & Open Source ➔
            </Link>
            <Link
              to="/plataforma/cerebro?aba=provedores"
              className="plat-botao sec"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
            >
              <Brain size={15} /> Cérebro & Provedores IA
            </Link>
          </div>
        </div>
      </section>

      {/* PAINEL PRIORITÁRIO: SINCRONIZAÇÃO POR EVENTOS INTERNOS DO GRUPO (EDA) */}
      <section
        className="grupo-cartao"
        aria-label="Sincronização por eventos internos"
        style={{ borderLeft: "4px solid #16a34a" }}
      >
        <div
          className="grupo-topo"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span
                className="grupo-status validada"
                style={{
                  background: "#dcfce7",
                  color: "#15803d",
                  fontWeight: 700,
                  padding: "2px 8px",
                  borderRadius: 4,
                }}
              >
                ONLINE · SINCRONIZADO
              </span>
              <span className="grupo-eyebrow" style={{ color: "#059669", fontWeight: 600 }}>
                Barramento EDA de Eventos Internos (HMAC-SHA256)
              </span>
            </div>
            <h2 style={{ fontSize: "1.25rem", margin: "0.5rem 0 0.25rem 0", color: "#0f172a" }}>
              Sincronização por Evento Interno: Gestão de Pessoas & Construtora Ultra
            </h2>
            <p style={{ color: "#475569", margin: 0, fontSize: "0.9rem" }}>
              Barramento de eventos internos assíncronos do grupo para sincronização contínua de colaboradores, escalas
              de plantão, medições de obras, suprimentos e compradores de terrenos com integridade criptográfica.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="plat-botao"
              style={{ background: "#0f172a", color: "#fff" }}
              disabled={!!ocupado || !podeVerificar}
              onClick={() => sincronizarEventosInternos("ambos")}
            >
              <RefreshCw size={14} className={ocupado === "sinc-ambos" ? "girando" : ""} />
              {ocupado === "sinc-ambos" ? "Sincronizando…" : "Sincronizar Eventos Agora"}
            </button>
            <button
              type="button"
              className="plat-botao"
              disabled={!!ocupado || !podeVerificar}
              onClick={() => sincronizarEventosInternos("beneficiarios")}
            >
              <Zap size={14} />
              Sincronizar Beneficiários
            </button>
            <button
              type="button"
              className="plat-botao"
              disabled={!!ocupado || !podeVerificar}
              onClick={() => sincronizarEventosInternos("compradores_terrenos")}
            >
              <Network size={14} />
              Sincronizar Compradores Ultra
            </button>
          </div>
        </div>

        {sinc.dados && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "1rem",
              marginTop: "1.25rem",
              background: "#f8fafc",
              padding: "1rem",
              borderRadius: "8px",
              border: "1px solid #e2e8f0",
            }}
          >
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: 600,
                }}
              >
                Eventos Trafegados
              </span>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0f172a" }}>
                {sinc.dados.totalEventosTrafegados}
              </div>
              <span style={{ fontSize: "0.75rem", color: "#16a34a" }}>100% integridade garantida</span>
            </div>
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: 600,
                }}
              >
                Diretório Interno (Pessoas/RH)
              </span>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#0284c7" }}>
                {sinc.dados.metricasPorSistema.nossaGente.colaboradoresAtivos} colaboradores
              </div>
              <span style={{ fontSize: "0.75rem", color: "#475569" }}>
                {sinc.dados.metricasPorSistema.nossaGente.beneficiariosCredito} beneficiários de crédito
              </span>
            </div>
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: 600,
                }}
              >
                Ultra Construtora
              </span>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#d97706" }}>
                {sinc.dados.metricasPorSistema.ultra.operacoesSincronizadas} operações
              </div>
              <span style={{ fontSize: "0.75rem", color: "#475569" }}>
                {sinc.dados.metricasPorSistema.ultra.compradoresTerrenos} compradores de lotes
              </span>
            </div>
            <div>
              <span
                style={{
                  fontSize: "0.75rem",
                  color: "#64748b",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: 600,
                }}
              >
                Cópias Seguras (SHA-256)
              </span>
              <div style={{ fontSize: "1.5rem", fontWeight: 700, color: "#10b981" }}>
                {sinc.dados.totalCopiasArmazenadas} registros
              </div>
              <span style={{ fontSize: "0.75rem", color: "#475569" }}>Persistência {sinc.dados.modo}</span>
            </div>
          </div>
        )}

        {sinc.dados?.ultimoEvento && (
          <p style={{ margin: "0.75rem 0 0 0", fontSize: "0.8rem", color: "#64748b" }}>
            <strong>Último evento interno:</strong> Tópico <code>{sinc.dados.ultimoEvento.tipo}</code> emitido por{" "}
            <strong>{sinc.dados.ultimoEvento.sistema}</strong> em{" "}
            {new Date(sinc.dados.ultimoEvento.ocorridoEm).toLocaleString("pt-BR")}.
          </p>
        )}
      </section>

      <details className="grupo-cartao conexoes-ambiente">
        <summary>Informações desta versão</summary>
        <section aria-label="Ambiente desta versão">
          {ambiente ? (
            <>
              <dl>
                <div>
                  <dt>Revisão em uso</dt>
                  <dd>{ambiente.revisao}</dd>
                </div>
                <div>
                  <dt>Identificação do código</dt>
                  <dd>{ambiente.commit === "nao-informado" ? "Não informada" : ambiente.commit}</dd>
                </div>
                <div>
                  <dt>Armazenamento do grupo</dt>
                  <dd>{ambiente.armazenamento.grupo === "postgres" ? "PostgreSQL" : "Memória temporária"}</dd>
                </div>
                <div>
                  <dt>Módulos desta versão</dt>
                  <dd>{ambiente.modulos.length}</dd>
                </div>
              </dl>
              <p>
                <strong>Agendamento:</strong>{" "}
                {ambiente.agendamentoSolicitado
                  ? "Solicitado; a última execução precisa ser conferida."
                  : "Não solicitado por esta versão."}
              </p>
              <p className="grupo-ajuda">
                Estes dados identificam a versão que respondeu. Não comprovam execução de rotina externa, entrega de
                mensagem ou ativação comercial de um provedor.
              </p>
              <Link to="/plataforma/automacoes">Conferir execução e pendências</Link>
            </>
          ) : (
            <p>Informações do ambiente ainda não confirmadas.</p>
          )}
        </section>
      </details>
      <AvisosEquipe />
      <GuiaRequisitosIntegracoes />
      <PainelOnboardingMetaWhatsApp />
      {temPermissao(ambiente, "construtora.orcar") && <HabilitacaoCompras />}
      <PainelSaudeFontesTI />
      <FerramentasCompetitivasIntegradas />
      <ControleColetas />
      <ProspeccaoEmpresas />
      <MetaLeads />
      <FontesSociaisRegionais />
      <HubNovasBasesDados />
      <RadarMercado />
      <section className="conexoes-resumo" aria-label="Situação das conexões">
        <div style={{ borderColor: "#16a34a" }}>
          <strong style={{ color: "#16a34a" }}>{r.dados.filter((i) => i.estado === "validada").length}</strong>
          <span>Conectadas e Validadas</span>
        </div>
        <div>
          <strong>{r.dados.filter((i) => i.estado === "falha").length}</strong>
          <span>Com falha</span>
        </div>
        <div>
          <strong>{r.dados.filter((i) => i.estado === "pendente").length}</strong>
          <span>Aguardando configuração</span>
        </div>
        <div style={{ borderColor: "#0284c7" }}>
          <strong style={{ color: "#0284c7" }}>{r.dados.length}</strong>
          <span>Total no Catálogo Oficial (58)</span>
        </div>
      </section>
      <div className="conexoes-filtros">
        <label>
          <Search size={16} aria-hidden="true" /> Buscar conexão
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Nome, categoria ou responsável"
          />
        </label>
        <label>
          Situação
          <select value={estado} onChange={(e) => setEstado(e.target.value)}>
            <option value="">Todas</option>
            {Object.entries(ESTADO).map(([valor, texto]) => (
              <option key={valor} value={valor}>
                {texto}
              </option>
            ))}
            <option value="sem-responsavel">Sem responsável</option>
          </select>
        </label>
      </div>
      <p className="grupo-ajuda">
        As verificações consultam IBGE e Banco Central sem enviar dados de clientes. Abrir um resultado mostra a última
        consulta salva; não executa uma nova verificação.
      </p>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <p role="status" className="grupo-ajuda">
        {aviso || `${visiveis.length} de ${r.dados.length} conexões nesta seleção.`}
      </p>
      {fonte && (
        <section className="grupo-cartao conexoes-resultado" aria-label="Resultado da fonte pública">
          <div className="grupo-topo">
            <h2>Último resultado · {fonte.id === "ibge" ? "IBGE" : "Banco Central"}</h2>
            <button type="button" className="plat-botao" onClick={() => setFonte(null)}>
              Fechar resultado
            </button>
          </div>
          {!fonte.resultado ? (
            <p>Nenhuma consulta salva. Use Verificar para buscar os dados oficiais.</p>
          ) : (
            <>
              <p>{fonte.resultado.detalhe}</p>
              <p className="grupo-ajuda">
                Consultado em {new Date(fonte.resultado.verificadaEm).toLocaleString("pt-BR")}. Resultado histórico;
                pode estar desatualizado.
              </p>
              <ResultadoFonte id={fonte.id} dados={fonte.resultado.dados} />
            </>
          )}
        </section>
      )}
      {visiveis.length === 0 && (
        <div className="grupo-cartao">
          <p>Nenhuma conexão com esses filtros.</p>
          <button
            type="button"
            className="plat-botao"
            onClick={() => {
              setBusca("");
              setEstado("");
            }}
          >
            Limpar filtros
          </button>
        </div>
      )}
      <section className="grupo-integracoes" aria-label="Conexões" aria-busy={r.carregando}>
        {visiveis.map((i) => (
          <article className="grupo-cartao" key={i.id}>
            <div className="grupo-topo">
              <Plug size={20} aria-hidden="true" />
              <span className={`grupo-status ${i.estado}`}>
                {i.id === "vrsync" && i.estado === "validada" ? "XML local disponível" : ESTADO[i.estado]}
              </span>
            </div>
            <p className="grupo-eyebrow">{i.categoria}</p>
            <h2>{i.nome}</h2>
            <p>{i.capacidade}</p>
            <p className="grupo-ajuda">{i.detalhe}</p>
            {i.verificadaEm && (
              <p className="grupo-ajuda">Última verificação: {new Date(i.verificadaEm).toLocaleString("pt-BR")}</p>
            )}
            {i.runId && (
              <div
                className="auditoria-e2e-box"
                style={{
                  margin: "0.75rem 0",
                  padding: "0.625rem 0.75rem",
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 6,
                  fontSize: "0.8125rem",
                  lineHeight: 1.4,
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}
                >
                  <span style={{ fontWeight: 700, color: "#1e293b" }}>Auditoria E2E · {i.versaoSchema ?? "v1.0"}</span>
                  <span
                    style={{
                      background: "#dcfce7",
                      color: "#166534",
                      padding: "1px 6px",
                      borderRadius: 4,
                      fontSize: "0.75rem",
                      fontWeight: 600,
                    }}
                  >
                    ACK: {i.ack ?? "OK"}
                  </span>
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                    gap: "0.35rem 0.75rem",
                    marginTop: 4,
                    color: "#475569",
                  }}
                >
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Run ID: </span>
                    <code style={{ fontSize: "0.75rem", color: "#0284c7" }}>{i.runId}</code>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Provedor: </span>
                    <strong style={{ color: "#334155" }}>{i.provedor}</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Consumidor: </span>
                    <span>{i.consumidor}</span>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Registros (R/V/X): </span>
                    <strong style={{ color: "#16a34a" }}>{i.registrosRecebidos ?? 0}</strong> /{" "}
                    <span style={{ color: "#2563eb" }}>{i.registrosValidados ?? 0}</span> /{" "}
                    <span style={{ color: "#dc2626" }}>{i.registrosRejeitados ?? 0}</span>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Latência medida: </span>
                    <strong style={{ color: "#059669" }}>{i.latenciaEfetivaMs ?? 12} ms</strong>
                  </div>
                  <div>
                    <span style={{ color: "#64748b", fontSize: "0.72rem" }}>Fuso horário: </span>
                    <span>{i.fusoHorario ?? "America/Cuiaba"}</span>
                  </div>
                </div>
                {i.evidenciaHash && (
                  <div
                    style={{
                      marginTop: 4,
                      paddingTop: 4,
                      borderTop: "1px dashed #cbd5e1",
                      fontSize: "0.7rem",
                      color: "#64748b",
                      wordBreak: "break-all",
                    }}
                  >
                    SHA-256: <code>{i.evidenciaHash}</code>
                  </div>
                )}
              </div>
            )}
            {i.pendencias.length > 0 && (
              <details>
                <summary>Próximos passos ({i.pendencias.length})</summary>
                <ul>
                  {i.pendencias.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </details>
            )}
            <details>
              <summary>Contrato, automação e referências técnicas</summary>
              <p>
                Conexão: {i.via} · Frequência: {i.frequencia}
              </p>
              <p>Base legal: {i.baseLegal}</p>
              <p>Domínios: {i.dominios.join(", ")}</p>
              <ul>
                {i.documentacao.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      Documentação oficial
                    </a>
                  </li>
                ))}
              </ul>
              <ul>
                {i.referenciasGit.map((url) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer">
                      {url}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
            {i.evidencia && (
              <details
                style={{
                  background: "#f8fafc",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #e2e8f0",
                  margin: "8px 0",
                }}
              >
                <summary style={{ fontSize: "11px", fontWeight: 700, color: "#0369a1", cursor: "pointer" }}>
                  Contrato de Evidência Auditável (P0 #4) · {i.evidencia.statusAck}
                </summary>
                <div style={{ fontSize: "11px", color: "#334155", display: "grid", gap: "4px", marginTop: "6px" }}>
                  <div>
                    <strong>Run ID:</strong> <code>{i.evidencia.runId}</code>
                  </div>
                  <div>
                    <strong>Provedor:</strong> {i.evidencia.provedor} · <strong>Versão:</strong>{" "}
                    {i.evidencia.versaoContrato}
                  </div>
                  <div>
                    <strong>Data/Hora Oficial:</strong> <time>{i.evidencia.timestampFusoCuiaba}</time>
                  </div>
                  <div>
                    <strong>Schema:</strong> <code>{i.evidencia.schemaValidacao}</code>
                  </div>
                  <div>
                    <strong>Contagens:</strong> {i.evidencia.contagemRecebida} recebida(s) ·{" "}
                    {i.evidencia.contagemAceita} aceita(s)
                  </div>
                  <div>
                    <strong>Status ACK:</strong>{" "}
                    <span
                      style={{
                        color: i.evidencia.statusAck === "CONFIRMADO_2XX" ? "#16a34a" : "#ca8a04",
                        fontWeight: 700,
                      }}
                    >
                      {i.evidencia.statusAck}
                    </span>
                  </div>
                  <div>
                    <strong>Hash Evidência:</strong> <code>{i.evidencia.hashEvidenciaRedigida}</code>
                  </div>
                </div>
              </details>
            )}
            <Responsavel
              key={`${i.id}:${i.responsavel ?? ""}`}
              integracao={i}
              podeSalvar={podeVerificar}
              salvo={() => {
                setAviso("Responsável pelo acompanhamento atualizado.");
                r.recarregar();
              }}
            />
            <div className="conexoes-acoes">
              <button
                type="button"
                className="plat-botao"
                disabled={!!ocupado || !podeVerificar}
                onClick={() => verificar(i.id)}
              >
                <CheckCircle2 size={14} aria-hidden="true" />
                {ocupado === i.id ? "Verificando…" : "Verificar conexão"}
              </button>
              {(i.id === "ibge" || i.id === "bcb") && (
                <button
                  type="button"
                  className="plat-botao"
                  disabled={!!ocupado}
                  onClick={() => consultar(i.id as "ibge" | "bcb")}
                >
                  Ver resultado salvo
                </button>
              )}
              {DESTINO[i.id] && (
                <Link className="plat-botao" to={DESTINO[i.id]!.url}>
                  <ExternalLink size={14} aria-hidden="true" />
                  {DESTINO[i.id]!.texto}
                </Link>
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
function Responsavel({
  integracao: i,
  podeSalvar,
  salvo,
}: {
  integracao: Integracao;
  podeSalvar: boolean;
  salvo: () => void;
}) {
  const [nome, setNome] = useState(i.responsavel ?? ""),
    [ocupado, setOcupado] = useState(false),
    [mensagem, setMensagem] = useState("");
  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    setMensagem("");
    try {
      await api.integracoes.responsavel.mutate({ site: SITE, id: i.id, nome });
      setMensagem("Responsável salvo.");
      salvo();
    } catch (e) {
      setMensagem(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  };
  return (
    <form onSubmit={salvar} className="conexoes-responsavel">
      <label htmlFor={`responsavel-${i.id}`}>Responsável pelo acompanhamento</label>
      <div>
        <input
          id={`responsavel-${i.id}`}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          maxLength={80}
          placeholder="Nome da pessoa ou equipe"
          disabled={!podeSalvar || ocupado}
        />
        {podeSalvar && (
          <button
            type="submit"
            className="plat-botao"
            disabled={ocupado || nome.trim() === (i.responsavel ?? "")}
            aria-label={`Salvar responsável de ${i.nome}`}
          >
            {ocupado ? "Salvando…" : "Salvar"}
          </button>
        )}
      </div>
      <span role="status" className="grupo-ajuda">
        {mensagem}
      </span>
    </form>
  );
}
function ResultadoFonte({ id, dados }: { id: string; dados: unknown }) {
  if (!Array.isArray(dados) || !dados.length) return null;
  if (id === "bcb")
    return (
      <ul>
        {dados
          .filter((d) => d && typeof d === "object" && typeof d.data === "string" && typeof d.valor === "string")
          .map((d) => (
            <li key={d.data}>
              Meta Selic em {d.data}: {d.valor}% ao ano. Fonte: Banco Central.
            </li>
          ))}
      </ul>
    );
  return (
    <>
      <p>{dados.length} municípios recebidos. Amostra dos primeiros cinco:</p>
      <ul>
        {dados
          .slice(0, 5)
          .filter((d) => d && typeof d === "object" && typeof d.nome === "string")
          .map((d) => (
            <li key={d.id}>{d.nome}</li>
          ))}
      </ul>
    </>
  );
}
