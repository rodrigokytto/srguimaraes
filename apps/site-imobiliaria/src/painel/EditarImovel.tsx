import { ArrowDown, ArrowUp, ExternalLink, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import BuscaPessoa from "../componentes/BuscaPessoa";
import { Foto } from "../components/Foto";
import { api, type DadosImovel, mensagemErro, SITE } from "../lib/api";
import { dataCurta, TIPOS } from "../lib/formato";
import { useSite } from "../lib/marca";
import { FichaDetalhadaEditor } from "./FichaDetalhadaEditor";
import { useRaizGestao } from "./gestao/rotas";
import { STATUS } from "./Imoveis";
import { VideosEditor } from "./VideosEditor";

type Formulario = DadosImovel &
  Required<
    Pick<
      DadosImovel,
      | "descricao"
      | "caracteristicas"
      | "fotos"
      | "quartos"
      | "suites"
      | "banheiros"
      | "vagas"
      | "destaque"
      | "aceitaFinanciamento"
      | "aceitaPermuta"
      | "mcmv"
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
  quartos: null as never,
  suites: null as never,
  banheiros: null as never,
  vagas: null as never,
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
  const novo = id === "novo";
  const site = useSite();
  const navegar = useNavigate();
  const [dados, setDados] = useState<Formulario>({ ...VAZIO, cidade: site.contatos.cidade, uf: site.contatos.uf });
  const [estado, setEstado] = useState<Estado>(null);
  const [pedidos, setPedidos] = useState<{ id: string; tipo: string; nome: string; criadoEm: string }[]>([]);
  const [carregando, setCarregando] = useState(!novo);
  const [salvando, setSalvando] = useState(false);
  const [enviandoVideo, setEnviandoVideo] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [novaFoto, setNovaFoto] = useState("");
  const [novaCarac, setNovaCarac] = useState("");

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
    mudar(k, (e.target.value === "" ? null : Math.max(0, Math.round(Number(e.target.value) || 0))) as never);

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

  if (carregando) return <span className="girando" aria-busy="true" />;

  return (
    <form className="painel-pagina editor" onSubmit={salvar}>
      <div className="secao-topo">
        <div>
          <Link to={`${raiz}/imoveis`} className="nota">
            Imóveis
          </Link>
          <h1>{novo ? "Cadastrar imóvel" : `${estado?.codigo} · ${dados.titulo}`}</h1>
          {estado && <span className={`status status-${estado.status}`}>{STATUS[estado.status]}</span>}
        </div>
        <div className="editor-acoes">
          {estado && ["publicado", "reservado"].includes(estado.status) && (
            <a className="botao botao-contorno" href={`/imovel/${estado.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" /> Ver no site
            </a>
          )}
          {estado && id && <LinkProprietario id={id} />}
          <button className="botao" type="submit" disabled={salvando || enviandoVideo}>
            {salvando ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </div>

      {msg && (
        <p className={msg.tipo === "ok" ? "sucesso" : "erro"} role="status">
          {msg.texto}
        </p>
      )}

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

      <div className="editor-grade">
        <section className="painel-bloco">
          <h2>Proprietário cadastrado</h2>
          <BuscaPessoa
            nome="proprietarioPessoaId"
            rotulo="Proprietário (opcional)"
            valor={dados.proprietarioPessoaId ?? ""}
            aoMudar={(id) => mudar("proprietarioPessoaId", id || undefined)}
          />
          <p className="nota">
            Vínculo interno informado pela equipe. Não comprova titularidade registral e não é publicado no anúncio.
          </p>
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
            <label htmlFor="ed-desc">
              Descrição <small>({dados.descricao.length} caracteres)</small>
            </label>
            <textarea
              id="ed-desc"
              rows={7}
              value={dados.descricao}
              onChange={(e) => mudar("descricao", e.target.value)}
            />
          </div>
          <div className="campos-tripla">
            <div className="campo">
              <label htmlFor="ed-venda">Preço de venda (R$)</label>
              <input
                id="ed-venda"
                type="number"
                min={0}
                value={dados.precoVenda ?? ""}
                onChange={numero("precoVenda")}
                disabled={!dados.finalidades.includes("venda")}
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-aluguel">Aluguel por mês (R$)</label>
              <input
                id="ed-aluguel"
                type="number"
                min={0}
                value={dados.precoAluguel ?? ""}
                onChange={numero("precoAluguel")}
                disabled={!dados.finalidades.includes("aluguel")}
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-cond">Condomínio (R$/mês)</label>
              <input
                id="ed-cond"
                type="number"
                min={0}
                value={dados.valorCondominio ?? ""}
                onChange={numero("valorCondominio")}
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-iptu">IPTU (R$/ano)</label>
              <input id="ed-iptu" type="number" min={0} value={dados.iptuAnual ?? ""} onChange={numero("iptuAnual")} />
            </div>
          </div>
          <div className="pilulas">
            {(
              [
                ["aceitaFinanciamento", "Aceita financiamento"],
                ["aceitaPermuta", "Aceita permuta"],
                ["mcmv", "Minha Casa, Minha Vida"],
                ["destaque", "Destaque no site"],
              ] as const
            ).map(([k, t]) => (
              <label key={k} className="marcar">
                <input type="checkbox" checked={dados[k]} onChange={(e) => mudar(k, e.target.checked)} />
                <span>{t}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="painel-bloco">
          <h2>Características</h2>
          <div className="campos-tripla">
            {(["quartos", "suites", "banheiros", "vagas"] as const).map((k) => (
              <div className="campo" key={k}>
                <label htmlFor={`ed-${k}`}>
                  {{ quartos: "Quartos", suites: "Suítes", banheiros: "Banheiros", vagas: "Vagas" }[k]}
                </label>
                <input id={`ed-${k}`} type="number" min={0} value={dados[k] ?? ""} onChange={inteiro(k)} />
              </div>
            ))}
            <div className="campo">
              <label htmlFor="ed-ac">Área construída (m²)</label>
              <input
                id="ed-ac"
                type="number"
                min={0}
                value={dados.areaConstruida ?? ""}
                onChange={numero("areaConstruida")}
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-at">Área do terreno (m²)</label>
              <input
                id="ed-at"
                type="number"
                min={0}
                value={dados.areaTerreno ?? ""}
                onChange={numero("areaTerreno")}
              />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="ed-carac">Itens do imóvel</label>
            <div className="linha-acao">
              <input
                id="ed-carac"
                value={novaCarac}
                onChange={(e) => setNovaCarac(e.target.value)}
                placeholder="Piscina, energia solar, portão eletrônico…"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const v = novaCarac.trim();
                    if (v.length >= 2 && !dados.caracteristicas.includes(v))
                      mudar("caracteristicas", [...dados.caracteristicas, v]);
                    setNovaCarac("");
                  }
                }}
              />
            </div>
            <ul className="chips-ativos">
              {dados.caracteristicas.map((c) => (
                <li key={c}>
                  <button
                    type="button"
                    onClick={() =>
                      mudar(
                        "caracteristicas",
                        dados.caracteristicas.filter((x) => x !== c),
                      )
                    }
                    aria-label={`Remover ${c}`}
                  >
                    {c} ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="painel-bloco">
          <h2>Localização</h2>
          <div className="campos-tripla">
            <div className="campo">
              <label htmlFor="ed-bairro">Bairro</label>
              <input id="ed-bairro" required value={dados.bairro} onChange={(e) => mudar("bairro", e.target.value)} />
            </div>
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
            <label htmlFor="ed-cond-nome">Nome do condomínio</label>
            <input
              id="ed-cond-nome"
              value={dados.nomeCondominio ?? ""}
              onChange={(e) => mudar("nomeCondominio", e.target.value || undefined)}
            />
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
          <div className="campos-dupla">
            <div className="campo">
              <label htmlFor="ed-lat">Latitude aproximada</label>
              <input
                id="ed-lat"
                type="number"
                step="0.0001"
                value={dados.latitude ?? ""}
                onChange={numero("latitude")}
              />
            </div>
            <div className="campo">
              <label htmlFor="ed-lng">Longitude aproximada</label>
              <input
                id="ed-lng"
                type="number"
                step="0.0001"
                value={dados.longitude ?? ""}
                onChange={numero("longitude")}
              />
            </div>
          </div>
        </section>

        <section className="painel-bloco">
          <h2>Fotos</h2>
          <p className="nota">
            A primeira é a capa. Cole o endereço da foto (o envio direto do celular entra na próxima etapa).
          </p>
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
              // biome-ignore lint/suspicious/noArrayIndexKey: a mesma foto pode aparecer duas vezes; a posição faz parte da chave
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
        {dados.videoUrl && (
          <section className="painel-bloco">
            <h2>Link de vídeo anterior</h2>
            <p className="nota">Este link também aparece na ficha pública enquanto estiver cadastrado.</p>
            <div className="campo">
              <label htmlFor="ed-video-legado">Vídeo anterior</label>
              <input
                id="ed-video-legado"
                type="url"
                value={dados.videoUrl}
                onChange={(e) => mudar("videoUrl", e.target.value || undefined)}
              />
            </div>
          </section>
        )}
        <FichaDetalhadaEditor valor={dados.fichaDetalhada} onChange={(v) => mudar("fichaDetalhada", v)} />
      </div>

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
