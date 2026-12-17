import {
  ArrowDown,
  ArrowUp,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  MessageCircle,
  QrCode,
  Sparkles,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { Foto } from "../components/Foto";
import { ModalQrCodeTour } from "../components/ModalQrCodeTour";
import { api, type DadosImovel, mensagemErro, SITE } from "../lib/api";
import { dataCurta, TIPOS } from "../lib/formato";
import { ehGamaPatrimonial, useSite } from "../lib/marca";
import { AbaProprietariosDocumentos } from "./AbaProprietariosDocumentos";
import { FichaDetalhadaEditor } from "./FichaDetalhadaEditor";
import { useRaizGestao } from "./gestao/rotas";
import { STATUS } from "./Imoveis";
import { CartaoLiquidezImovel } from "./LiquidezImovel";
import { VideosEditor } from "./VideosEditor";

type Formulario = DadosImovel &
  Required<
    Pick<
      DadosImovel,
      "descricao" | "caracteristicas" | "fotos" | "destaque" | "aceitaFinanciamento" | "aceitaPermuta" | "mcmv"
    >
  >;

const VAZIO: Formulario = {
  tipo: "casa",
  finalidades: ["venda"],
  titulo: "",
  descricao: "",
  bairro: "",
  cidade: "",
  uf: "MT",
  quartos: undefined,
  suites: undefined,
  banheiros: undefined,
  vagas: undefined,
  caracteristicas: [],
  fotos: [],
  videos: [],
  destaque: false,
  aceitaFinanciamento: false,
  aceitaPermuta: false,
  mcmv: false,
};

const CAMPOS_DADOS = Object.keys({
  ...VAZIO,
  precoVenda: 0,
  precoAluguel: 0,
  valorCondominio: 0,
  iptuAnual: 0,
  areaConstruida: 0,
  areaTerreno: 0,
  nomeCondominio: "",
  enderecoPrivado: "",
  latitude: 0,
  longitude: 0,
  videoUrl: "",
  fichaDetalhada: {},
  tourUrl: "",
  corretorId: "",
  proprietarioPessoaId: "",
  dataCaptacaoOriginal: "",
  dossieProprietarios: {},
});

type Estado = {
  status: string;
  codigo: string;
  slug: string;
  validacao: { ok: boolean; erros: string[]; avisos: string[] };
} | null;

export function EditarImovel() {
  const raiz = useRaizGestao();
  const { id } = useParams();
  const novo = !id || id === "novo";
  const site = useSite();
  const ehGama = ehGamaPatrimonial(site);
  const navegar = useNavigate();
  const [dados, setDados] = useState<Formulario>({ ...VAZIO, cidade: site.contatos.cidade, uf: site.contatos.uf });
  const [estado, setEstado] = useState<Estado>(null);
  const [pedidos, setPedidos] = useState<{ id: string; tipo: string; nome: string; criadoEm: string }[]>([]);
  const [carregando, setCarregando] = useState(!novo);
  const [salvando, setSalvando] = useState(false);
  const [enviandoVideo, setEnviandoVideo] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [novaFoto, setNovaFoto] = useState("");
  const [_novaCarac, _setNovaCarac] = useState("");
  const [abaAtiva, setAbaAtiva] = useState<"anuncio" | "proprietarios" | "fotos_videos" | "ficha">("anuncio");
  const [mostrarQr, setMostrarQr] = useState(false);

  useEffect(() => {
    if (novo || !id) return;
    api.imobiliaria.admin.imoveis.obter
      .query({ site: SITE, id })
      .then((r) => {
        const limpo = Object.fromEntries(
          Object.entries(r.imovel).filter(([k, v]) => CAMPOS_DADOS.includes(k) && v !== null),
        ) as Formulario;
        setDados({ ...VAZIO, ...limpo });
        setEstado({ status: r.imovel.status, codigo: r.imovel.codigo, slug: r.imovel.slug, validacao: r.validacao });
        setPedidos(r.pedidos);
      })
      .catch((e) => setMsg({ tipo: "erro", texto: mensagemErro(e) }))
      .finally(() => setCarregando(false));
  }, [id, novo]);

  const mudar = <K extends keyof Formulario>(k: K, v: Formulario[K]) => setDados((d) => ({ ...d, [k]: v }));
  const numero = (k: keyof Formulario) => (e: React.ChangeEvent<HTMLInputElement>) =>
    mudar(k, (e.target.value === "" ? undefined : Number(e.target.value)) as never);
  const inteiro = (k: "quartos" | "suites" | "banheiros" | "vagas") => (e: React.ChangeEvent<HTMLInputElement>) =>
    mudar(k, e.target.value === "" ? undefined : Math.max(0, Math.round(Number(e.target.value) || 0)));

  const salvar = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (enviandoVideo) return;
    setSalvando(true);
    setMsg(null);
    try {
      const r = await api.imobiliaria.admin.imoveis.salvar.mutate({ site: SITE, id: novo ? undefined : id, dados });
      setEstado({ status: r.imovel.status, codigo: r.imovel.codigo, slug: r.imovel.slug, validacao: r.validacao });
      setMsg({
        tipo: "ok",
        texto: novo ? `Imóvel ${r.imovel.codigo} cadastrado como rascunho.` : "Alterações salvas.",
      });
      if (novo) navegar(`${raiz}/imoveis/${r.imovel.id}`, { replace: true });
    } catch (err) {
      setMsg({ tipo: "erro", texto: mensagemErro(err) });
    } finally {
      setSalvando(false);
    }
  };

  const mudarStatus = async (status: string) => {
    if (!id || novo || enviandoVideo) return;
    setSalvando(true);
    setMsg(null);
    try {
      await api.imobiliaria.admin.imoveis.salvar.mutate({ site: SITE, id, dados });
      const r = await api.imobiliaria.admin.imoveis.alterarStatus.mutate({ site: SITE, id, status: status as never });
      setEstado((s) => (s ? { ...s, status: r.imovel.status } : s));
      const extra = r.encomendasCompativeis
        ? ` ${r.encomendasCompativeis} cliente(s) com encomenda parecida serão avisados.`
        : "";
      setMsg({ tipo: "ok", texto: `Situação: ${STATUS[r.imovel.status]}.${extra}` });
    } catch (err) {
      setMsg({ tipo: "erro", texto: mensagemErro(err) });
    } finally {
      setSalvando(false);
    }
  };

  const fotos = [...dados.fotos].sort((a, b) => a.ordem - b.ordem);
  const reordenar = (lista: typeof fotos) =>
    mudar(
      "fotos",
      lista.map((f, ordem) => ({ ...f, ordem })),
    );
  const moverFoto = (n: number, d: number) => {
    const l = [...fotos];
    const [f] = l.splice(n, 1);
    l.splice(n + d, 0, f!);
    reordenar(l);
  };

  const diasCarteira = useMemo(() => {
    const anyDados = dados as unknown as { dataCaptacaoOriginal?: string };
    const anyEstado = estado as unknown as { criadoEm?: string };
    const dataRef = anyDados.dataCaptacaoOriginal
      ? new Date(anyDados.dataCaptacaoOriginal)
      : anyEstado?.criadoEm
        ? new Date(anyEstado.criadoEm)
        : new Date();
    const diff = Date.now() - new Date(dataRef).getTime();
    return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  }, [dados, estado]);

  if (carregando) return <span className="girando" aria-busy="true" />;

  return (
    <form className="painel-pagina editor" onSubmit={salvar}>
      {/* Topo do Editor com Ações e Atalhos */}
      <div className="secao-topo">
        <div>
          <Link to={`${raiz}/imoveis`} className="nota">
            ← Voltar para Imóveis
          </Link>
          <h1 style={{ margin: "4px 0" }}>{novo ? "Cadastrar imóvel" : `${estado?.codigo} · ${dados.titulo}`}</h1>
          {estado && <span className={`status status-${estado.status}`}>{STATUS[estado.status]}</span>}
        </div>
        <div className="editor-acoes" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Botão de QR Code do Tour (Áudio 04) */}
          {estado && (
            <button
              type="button"
              className="botao botao-contorno"
              onClick={() => setMostrarQr(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#ecfdf5",
                color: "#065f46",
                borderColor: "#a7f3d0",
              }}
            >
              <QrCode size={16} /> QR Code Tour
            </button>
          )}

          {estado?.codigo && (
            <a
              className="botao botao-contorno"
              href={`/tour/${estado.codigo.toLowerCase()}`}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#080e12",
                color: "#ffffff",
                borderColor: "#334155",
              }}
            >
              <ExternalLink size={16} /> Ver Tour do QR Code
            </a>
          )}
          {/* Botão de Estúdio de Vídeos IA (Áudio 05) */}
          {!novo && id && !ehGama && (
            <Link
              to={`/plataforma/estudio-videos?imovel=${id}`}
              className="botao botao-contorno"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "#eff6ff",
                color: "#1e40af",
                borderColor: "#bfdbfe",
              }}
            >
              <Video size={16} /> Vídeo IA das Fotos
            </Link>
          )}

          {estado && ["publicado", "reservado"].includes(estado.status) && (
            <a className="botao botao-contorno" href={`/imovel/${estado.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" /> Ver no site
            </a>
          )}
          {estado && id && <LinkProprietario id={id} />}
          <button className="botao" type="submit" disabled={salvando || enviandoVideo}>
            {salvando ? "Salvando…" : "Salvar Alterações"}
          </button>
        </div>
      </div>

      {msg && (
        <p className={msg.tipo === "ok" ? "sucesso" : "erro"} role="status">
          {msg.texto}
        </p>
      )}

      {/* ALERTA DE MAIS DE 6 MESES NA CARTEIRA (ÁUDIO 02 · HORA DE CONVERSAR COM O PROPRIETÁRIO) */}
      {!novo && diasCarteira > 180 && (
        <div
          id="reavaliar"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 22px",
            borderRadius: "12px",
            background: "#fff6ee",
            border: "1px solid #f5d9bf",
            margin: "12px 0 16px 0",
          }}
        >
          <div style={{ flex: "1 1 360px" }}>
            <h3 style={{ margin: "0 0 4px 0", fontSize: "16px", color: "#7a3e0c", fontWeight: 800 }}>
              ⏰ Hora de conversar com o proprietário · Mais de 6 meses na carteira
            </h3>
            <p style={{ margin: 0, fontSize: "13px", color: "#5c3a1e", lineHeight: 1.5 }}>
              Este imóvel está na carteira há{" "}
              <strong>
                {Math.floor(diasCarteira / 30)} meses ({diasCarteira} dias)
              </strong>
              . É o momento ideal para procurar o proprietário e propor uma nova análise comparativa de mercado no{" "}
              {dados.bairro || "bairro"} para adequar o valor e acelerar a negociação.
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <a
              className="botao"
              style={{
                background: "#25d366",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
              href={`https://wa.me/?text=${encodeURIComponent(
                `Olá! Sou da Guimarães Construtora. O seu imóvel ${dados.titulo || ""} (cód. ${estado?.codigo || ""}) completou mais de 6 meses na nossa carteira. Gostaríamos de apresentar uma nova análise comparativa do mercado no ${dados.bairro || ""} para ajustarmos a estratégia e acelerarmos o fechamento.`,
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={15} /> Mensagem ao proprietário
            </a>
            <Link
              to={`/plataforma/mercado-regiao?bairro=${encodeURIComponent(dados.bairro || "")}`}
              className="botao botao-contorno"
              style={{ fontSize: "13px", background: "#ffffff" }}
            >
              Ver mercado do bairro
            </Link>
          </div>
        </div>
      )}

      {/* Seletor de Abas Principais do Editor */}
      <div
        className="pilulas"
        style={{
          display: "flex",
          gap: "8px",
          margin: "12px 0 16px 0",
          borderBottom: "2px solid #e2e8f0",
          paddingBottom: "8px",
          overflowX: "auto",
        }}
      >
        <button
          type="button"
          onClick={() => setAbaAtiva("anuncio")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            background: abaAtiva === "anuncio" ? "#062b19" : "#f1f5f9",
            color: abaAtiva === "anuncio" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <FileText size={16} /> 1. Anúncio & Dados Gerais
        </button>

        {/* NOVA ABA UNIFICADA DE PROPRIETÁRIOS E DOCUMENTOS (ÁUDIO 01) */}
        <button
          type="button"
          onClick={() => setAbaAtiva("proprietarios")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            background: abaAtiva === "proprietarios" ? "#062b19" : "#ecfdf5",
            color: abaAtiva === "proprietarios" ? "#ffffff" : "#047857",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Users size={16} /> 2. Proprietários, Documentos & Arquivos (Aba Única)
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("fotos_videos")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            background: abaAtiva === "fotos_videos" ? "#062b19" : "#f1f5f9",
            color: abaAtiva === "fotos_videos" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Sparkles size={16} /> 3. Fotos & Vídeos ({dados.fotos.length})
        </button>

        <button
          type="button"
          onClick={() => setAbaAtiva("ficha")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            border: "none",
            background: abaAtiva === "ficha" ? "#062b19" : "#f1f5f9",
            color: abaAtiva === "ficha" ? "#ffffff" : "#334155",
            fontWeight: 700,
            fontSize: "13px",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <Layers size={16} /> 4. Ficha Técnica por Ambientes
        </button>
      </div>

      {estado && (
        <section className="painel-bloco editor-status">
          <h2>Situação do anúncio</h2>
          {estado.validacao.erros.map((e) => (
            <p key={e} className="erro-texto">
              {e}
            </p>
          ))}
          {estado.validacao.avisos.map((a) => (
            <p key={a} className="nota">
              {a}
            </p>
          ))}
          <div className="pilulas">
            {estado.status !== "publicado" && (
              <button
                type="button"
                onClick={() => mudarStatus("publicado")}
                disabled={salvando || enviandoVideo || !estado.validacao.ok}
              >
                Publicar no site e portais
              </button>
            )}
            {estado.status === "publicado" && (
              <button type="button" onClick={() => mudarStatus("reservado")} disabled={salvando || enviandoVideo}>
                Marcar reservado
              </button>
            )}
            {["publicado", "reservado"].includes(estado.status) && dados.finalidades.includes("venda") && (
              <button type="button" onClick={() => mudarStatus("vendido")} disabled={salvando || enviandoVideo}>
                Vendido
              </button>
            )}
            {["publicado", "reservado"].includes(estado.status) && dados.finalidades.includes("aluguel") && (
              <button type="button" onClick={() => mudarStatus("alugado")} disabled={salvando || enviandoVideo}>
                Alugado
              </button>
            )}
            {estado.status !== "inativo" && estado.status !== "rascunho" && (
              <button type="button" onClick={() => mudarStatus("inativo")} disabled={salvando || enviandoVideo}>
                Tirar do ar
              </button>
            )}
          </div>
        </section>
      )}

      {estado && id && !novo && <CartaoLiquidezImovel id={id} publicado={estado.status === "publicado"} />}

      {/* CONTEÚDO DA ABA 2: PROPRIETÁRIOS, DOCUMENTOS E ARQUIVOS (ÁUDIO 01) */}
      {abaAtiva === "proprietarios" && (
        <AbaProprietariosDocumentos
          imovelId={novo ? undefined : id}
          codigoImovel={estado?.codigo ?? "NOVO"}
          dados={dados}
          aoMudar={(campo, valor) => mudar(campo as keyof Formulario, valor as never)}
        />
      )}

      {/* CONTEÚDO DA ABA 1: ANÚNCIO E DADOS GERAIS */}
      {abaAtiva === "anuncio" && (
        <div className="editor-grade">
          <section className="painel-bloco">
            <h2>Proprietário Vinculado</h2>
            <BuscaPessoa
              nome="proprietarioPessoaId"
              rotulo="Proprietário (opcional)"
              valor={dados.proprietarioPessoaId ?? ""}
              aoMudar={(id) => mudar("proprietarioPessoaId", id || undefined)}
            />
            <p className="nota">
              Vínculo cadastral interno. Para ver toda a documentação, certidões da matrícula e arquivos, acesse a aba{" "}
              <button
                type="button"
                onClick={() => setAbaAtiva("proprietarios")}
                style={{
                  color: "#059669",
                  fontWeight: 700,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  textDecoration: "underline",
                }}
              >
                Proprietários, Documentos & Arquivos
              </button>
              .
            </p>
          </section>

          <section className="painel-bloco">
            <h2>Dados da Captação & Tempo de Carteira</h2>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-data-captacao" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <Clock size={14} /> Data de Captação Original
                </label>
                <input
                  id="ed-data-captacao"
                  type="date"
                  value={dados.dataCaptacaoOriginal ?? ""}
                  onChange={(e) => mudar("dataCaptacaoOriginal", e.target.value || undefined)}
                />
                <small className="nota">
                  Data histórica de entrada do imóvel na carteira (importante para acervo importado da Widesys).
                </small>
              </div>
              <div className="campo">
                <label htmlFor="ed-corretor">Corretor Responsável</label>
                <input
                  id="ed-corretor"
                  value={dados.corretorId ?? ""}
                  onChange={(e) => mudar("corretorId", e.target.value || undefined)}
                  placeholder="Nome ou código do corretor"
                />
              </div>
            </div>
          </section>

          <section className="painel-bloco">
            <h2>Anúncio</h2>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-tipo">Tipo</label>
                <select
                  id="ed-tipo"
                  value={dados.tipo}
                  onChange={(e) => mudar("tipo", e.target.value as DadosImovel["tipo"])}
                >
                  {Object.entries(TIPOS).map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <fieldset className="campo">
                <legend>Finalidade</legend>
                <div className="pilulas">
                  {(["venda", "aluguel"] as const).map((f) => (
                    <label key={f} className="marcar">
                      <input
                        type="checkbox"
                        checked={dados.finalidades.includes(f)}
                        onChange={(e) => {
                          const lista = e.target.checked
                            ? [...dados.finalidades, f]
                            : dados.finalidades.filter((x) => x !== f);
                          if (lista.length) mudar("finalidades", lista);
                        }}
                      />
                      <span>{f === "venda" ? "Venda" : "Aluguel"}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            <div className="campo">
              <label htmlFor="ed-titulo">Título do anúncio</label>
              <input
                id="ed-titulo"
                required
                minLength={5}
                maxLength={120}
                value={dados.titulo}
                onChange={(e) => mudar("titulo", e.target.value)}
                placeholder="Casa térrea com 3 quartos e espaço gourmet"
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-desc">Descrição completa</label>
              <textarea
                id="ed-desc"
                rows={6}
                maxLength={6000}
                value={dados.descricao}
                onChange={(e) => mudar("descricao", e.target.value)}
                placeholder="Detalhes sobre o imóvel, acabamentos, localização..."
              />
            </div>
          </section>

          <section className="painel-bloco">
            <h2>Valores</h2>
            <div className="campos-dupla">
              {dados.finalidades.includes("venda") && (
                <div className="campo">
                  <label htmlFor="ed-venda">Preço de venda (R$)</label>
                  <input
                    id="ed-venda"
                    type="number"
                    min="0"
                    step="1000"
                    value={dados.precoVenda ?? ""}
                    onChange={numero("precoVenda")}
                  />
                </div>
              )}
              {dados.finalidades.includes("aluguel") && (
                <div className="campo">
                  <label htmlFor="ed-aluguel">Aluguel mensal (R$)</label>
                  <input
                    id="ed-aluguel"
                    type="number"
                    min="0"
                    step="50"
                    value={dados.precoAluguel ?? ""}
                    onChange={numero("precoAluguel")}
                  />
                </div>
              )}
            </div>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-cond">Condomínio mensal (R$)</label>
                <input
                  id="ed-cond"
                  type="number"
                  min="0"
                  step="10"
                  value={dados.valorCondominio ?? ""}
                  onChange={numero("valorCondominio")}
                />
              </div>
              <div className="campo">
                <label htmlFor="ed-iptu">IPTU anual (R$)</label>
                <input
                  id="ed-iptu"
                  type="number"
                  min="0"
                  step="10"
                  value={dados.iptuAnual ?? ""}
                  onChange={numero("iptuAnual")}
                />
              </div>
            </div>
            <div className="pilulas">
              <label className="marcar">
                <input
                  type="checkbox"
                  checked={dados.aceitaFinanciamento}
                  onChange={(e) => mudar("aceitaFinanciamento", e.target.checked)}
                />
                <span>Aceita financiamento</span>
              </label>
              <label className="marcar">
                <input
                  type="checkbox"
                  checked={dados.aceitaPermuta}
                  onChange={(e) => mudar("aceitaPermuta", e.target.checked)}
                />
                <span>Aceita permuta</span>
              </label>
              <label className="marcar">
                <input type="checkbox" checked={dados.mcmv} onChange={(e) => mudar("mcmv", e.target.checked)} />
                <span>Minha Casa Minha Vida</span>
              </label>
              <label className="marcar">
                <input type="checkbox" checked={dados.destaque} onChange={(e) => mudar("destaque", e.target.checked)} />
                <span>Destaque no site</span>
              </label>
            </div>
          </section>

          <section className="painel-bloco">
            <h2>Cômodos e dimensões</h2>
            <div className="campos-quatro">
              <div className="campo">
                <label htmlFor="ed-quartos">Quartos</label>
                <input
                  id="ed-quartos"
                  type="number"
                  min="0"
                  value={dados.quartos ?? ""}
                  onChange={inteiro("quartos")}
                />
              </div>
              <div className="campo">
                <label htmlFor="ed-suites">Suítes</label>
                <input id="ed-suites" type="number" min="0" value={dados.suites ?? ""} onChange={inteiro("suites")} />
              </div>
              <div className="campo">
                <label htmlFor="ed-banheiros">Banheiros</label>
                <input
                  id="ed-banheiros"
                  type="number"
                  min="0"
                  value={dados.banheiros ?? ""}
                  onChange={inteiro("banheiros")}
                />
              </div>
              <div className="campo">
                <label htmlFor="ed-vagas">Vagas de garagem</label>
                <input id="ed-vagas" type="number" min="0" value={dados.vagas ?? ""} onChange={inteiro("vagas")} />
              </div>
            </div>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-area-c">Área construída / privativa (m²)</label>
                <input
                  id="ed-area-c"
                  type="number"
                  min="0"
                  step="0.1"
                  value={dados.areaConstruida ?? ""}
                  onChange={numero("areaConstruida")}
                />
              </div>
              <div className="campo">
                <label htmlFor="ed-area-t">Área total / terreno (m²)</label>
                <input
                  id="ed-area-t"
                  type="number"
                  min="0"
                  step="0.1"
                  value={dados.areaTerreno ?? ""}
                  onChange={numero("areaTerreno")}
                />
              </div>
            </div>
          </section>

          <section className="painel-bloco">
            <h2>Localização</h2>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-bairro">Bairro</label>
                <input id="ed-bairro" required value={dados.bairro} onChange={(e) => mudar("bairro", e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor="ed-condominio">Nome do condomínio (se houver)</label>
                <input
                  id="ed-condominio"
                  value={dados.nomeCondominio ?? ""}
                  onChange={(e) => mudar("nomeCondominio", e.target.value || undefined)}
                />
              </div>
            </div>
            <div className="campos-dupla">
              <div className="campo">
                <label htmlFor="ed-cidade">Cidade</label>
                <input id="ed-cidade" required value={dados.cidade} onChange={(e) => mudar("cidade", e.target.value)} />
              </div>
              <div className="campo">
                <label htmlFor="ed-uf">UF</label>
                <input
                  id="ed-uf"
                  required
                  maxLength={2}
                  value={dados.uf}
                  onChange={(e) => mudar("uf", e.target.value.toUpperCase())}
                />
              </div>
            </div>
            <div className="campo">
              <label htmlFor="ed-end">
                Endereço completo <small>(só para a equipe, nunca aparece no site)</small>
              </label>
              <input
                id="ed-end"
                value={dados.enderecoPrivado ?? ""}
                onChange={(e) => mudar("enderecoPrivado", e.target.value || undefined)}
              />
            </div>
          </section>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: FOTOS E VÍDEOS */}
      {abaAtiva === "fotos_videos" && (
        <div className="editor-grade">
          <section className="painel-bloco">
            <h2>Fotos ({fotos.length})</h2>
            <p className="nota">A primeira foto é a capa do anúncio. Use os botões para reordenar.</p>
            <div className="linha-acao">
              <label htmlFor="ed-foto" className="so-leitor">
                Endereço da foto
              </label>
              <input
                id="ed-foto"
                type="url"
                placeholder="https://…"
                value={novaFoto}
                onChange={(e) => setNovaFoto(e.target.value)}
              />
              <button
                type="button"
                className="botao botao-contorno"
                onClick={() => {
                  try {
                    new URL(novaFoto);
                    reordenar([...fotos, { url: novaFoto.trim(), ordem: fotos.length }]);
                    setNovaFoto("");
                  } catch {
                    setMsg({ tipo: "erro", texto: "Endereço de foto inválido." });
                  }
                }}
              >
                Incluir
              </button>
            </div>
            <ol className="fotos-editor">
              {fotos.map((f, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a mesma foto pode aparecer duas vezes
                <li key={f.url + n}>
                  <Foto src={f.url} alt={`Foto ${n + 1}`} />
                  <div>
                    <button
                      type="button"
                      className="icone-botao"
                      onClick={() => moverFoto(n, -1)}
                      disabled={n === 0}
                      aria-label="Subir"
                    >
                      <ArrowUp aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icone-botao"
                      onClick={() => moverFoto(n, 1)}
                      disabled={n === fotos.length - 1}
                      aria-label="Descer"
                    >
                      <ArrowDown aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icone-botao"
                      onClick={() => reordenar(fotos.filter((_, i) => i !== n))}
                      aria-label="Remover foto"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <VideosEditor
            key={id}
            imovelId={novo ? undefined : id}
            videos={dados.videos ?? []}
            onChange={(v) => mudar("videos", v)}
            onOcupado={setEnviandoVideo}
          />
        </div>
      )}

      {/* CONTEÚDO DA ABA 4: FICHA TÉCNICA POR AMBIENTES */}
      {abaAtiva === "ficha" && (
        <div className="editor-grade">
          <FichaDetalhadaEditor valor={dados.fichaDetalhada} onChange={(v) => mudar("fichaDetalhada", v)} />
        </div>
      )}

      {pedidos.length > 0 && (
        <section className="painel-bloco">
          <h2>Pedidos deste imóvel</h2>
          <ul className="lista-painel">
            {pedidos.map((p) => (
              <li key={p.id}>
                <Link to={`${raiz}/pedidos?id=${p.id}`}>{p.nome}</Link>
                <small>
                  {p.tipo} · {dataCurta(p.criadoEm)}
                </small>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Modal de QR Code do Tour (Áudio 04) */}
      {mostrarQr && estado && (
        <ModalQrCodeTour
          imovel={{
            codigo: estado.codigo,
            titulo: dados.titulo,
            slug: estado.slug,
            bairro: dados.bairro,
            cidade: dados.cidade,
            precoVenda: dados.precoVenda,
            precoAluguel: dados.precoAluguel,
            tourUrl: dados.tourUrl,
            fotoCapa: fotos[0]?.url,
          }}
          aoFechar={() => setMostrarQr(false)}
        />
      )}
    </form>
  );
}

/** Gera o link privado do proprietário e copia para mandar pelo WhatsApp ou e-mail. */
function LinkProprietario({ id }: { id: string }) {
  const [estado, setEstado] = useState<"livre" | "gerando" | "copiado" | "erro">("livre");
  const [url, setUrl] = useState<string | null>(null);
  const gerar = async () => {
    setEstado("gerando");
    try {
      const r = await api.imobiliaria.admin.imoveis.linkProprietario.mutate({ site: SITE, id });
      setUrl(r.url);
      try {
        await navigator.clipboard.writeText(r.url);
        setEstado("copiado");
      } catch {
        setEstado("livre");
      }
    } catch {
      setEstado("erro");
    }
  };
  return (
    <>
      <button
        type="button"
        className="botao botao-contorno"
        onClick={gerar}
        disabled={estado === "gerando"}
        title="Link privado para o proprietário acompanhar o anúncio"
      >
        {estado === "copiado" ? "Link copiado" : estado === "erro" ? "Não deu para gerar" : "Link do proprietário"}
      </button>
      {url && estado !== "copiado" && (
        <input
          className="link-proprietario"
          readOnly
          value={url}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Link do proprietário"
        />
      )}
    </>
  );
}
