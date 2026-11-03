import { useEffect, useRef, useState } from "react";
import type { DadosImovel } from "../lib/api";
import { lerTokenPainel, SITE } from "../lib/api";
import { retomadaVideo } from "../lib/retomada-video";
import { enderecoVideo } from "../lib/videos";

type Video = NonNullable<DadosImovel["videos"]>[number];
type Progresso = {
  id: string;
  recebido: number;
  concluido: boolean;
  tamanho: number;
  bloco: number;
  url: string | null;
};
export function VideosEditor({
  imovelId,
  videos,
  onChange,
  onOcupado,
}: {
  imovelId?: string;
  videos: Video[];
  onChange: (v: Video[]) => void;
  onOcupado: (v: boolean) => void;
}) {
  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [url, setUrl] = useState("");
  const [categoria, setCategoria] = useState<NonNullable<Video["categoria"]>>("visita_completa");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [msg, setMsg] = useState("");
  const [progresso, setProgresso] = useState(0);
  const sessao = useRef<Progresso | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const [previa, setPrevia] = useState<string | null>(null);
  useEffect(() => {
    if (!arquivo) {
      setPrevia(null);
      return;
    }
    const endereco = URL.createObjectURL(arquivo);
    setPrevia(endereco);
    return () => URL.revokeObjectURL(endereco);
  }, [arquivo]);
  async function requisicao(caminho: string, method: string, body?: BodyInit, extras?: Record<string, string>) {
    const token = lerTokenPainel();
    if (!token) throw Error("Entre novamente para enviar vídeos.");
    const r = await fetch(caminho, {
      method,
      headers: { authorization: `Bearer ${token}`, "x-midia-request": "1", ...extras },
      body,
    });
    const d = await r.json();
    if (!r.ok) throw Error(d.erro ?? "Não foi possível enviar o vídeo.");
    return d as Progresso;
  }
  const limpar = () => {
    if (imovelId) retomadaVideo().limpar(`${SITE}:${imovelId}`);
    setTitulo("");
    setDescricao("");
    setUrl("");
    setArquivo(null);
    sessao.current = null;
    setProgresso(0);
    if (input.current) input.current.value = "";
  };
  const incluir = (endereco: string) => {
    onChange([
      ...videos,
      { titulo: titulo.trim(), descricao: descricao.trim(), categoria, url: endereco, ordem: videos.length },
    ]);
    limpar();
    setMsg("Vídeo incluído na edição. Salve o imóvel para confirmar a alteração.");
  };
  async function enviar() {
    if (!arquivo || !imovelId) return;
    if (titulo.trim().length < 2) {
      setMsg("Informe o título do vídeo.");
      return;
    }
    if (videos.length >= 20) {
      setMsg("O imóvel pode ter até 20 vídeos.");
      return;
    }
    setOcupado(true);
    onOcupado(true);
    setMsg("");
    try {
      let e = sessao.current;
      if (!e) {
        const id = retomadaVideo().obter(`${SITE}:${imovelId}`, arquivo);
        if (id) {
          e = await requisicao(`/api/imoveis-midia/envios/${id}?site=${encodeURIComponent(SITE)}`, "GET");
          sessao.current = e;
          setMsg("Envio anterior localizado. Continuando a partir do progresso confirmado pelo servidor.");
        }
      }
      if (!e) {
        e = await requisicao(
          "/api/imoveis-midia/envios",
          "POST",
          JSON.stringify({
            site: SITE,
            imovelId,
            nome: arquivo.name,
            mime:
              arquivo.type ||
              (/\.mov$/i.test(arquivo.name)
                ? "video/quicktime"
                : /\.webm$/i.test(arquivo.name)
                  ? "video/webm"
                  : "video/mp4"),
            tamanho: arquivo.size,
          }),
          { "content-type": "application/json" },
        );
        sessao.current = e;
        retomadaVideo().guardar(`${SITE}:${imovelId}`, arquivo, e.id);
      }
      const caminho = `/api/imoveis-midia/envios/${e.id}?site=${encodeURIComponent(SITE)}`;
      e = await requisicao(caminho, "GET");
      while (!e.concluido) {
        const inicio = e.recebido;
        e = await requisicao(caminho, "PUT", arquivo.slice(inicio, Math.min(inicio + e.bloco, arquivo.size)), {
          "content-type": "application/octet-stream",
          "x-midia-inicio": String(inicio),
        });
        if (!e.concluido && e.recebido <= inicio)
          throw Error("O envio não avançou. Tente continuar após conferir sua conexão.");
        sessao.current = e;
        setProgresso(Math.round((e.recebido / arquivo.size) * 100));
      }
      if (e.url) incluir(e.url);
    } catch (e) {
      if (e instanceof Error && /expirad|não encontrado/i.test(e.message)) {
        sessao.current = null;
        retomadaVideo().limpar(`${SITE}:${imovelId}`);
      }
      setMsg(
        `${e instanceof Error ? e.message : "Envio interrompido."} O arquivo selecionado foi mantido para continuar.`,
      );
    } finally {
      setOcupado(false);
      onOcupado(false);
    }
  }
  const mover = (n: number, d: number) => {
    const lista = [...videos];
    const [v] = lista.splice(n, 1);
    lista.splice(n + d, 0, v!);
    onChange(lista.map((v, ordem) => ({ ...v, ordem })));
  };
  return (
    <section className="painel-bloco videos-editor">
      <h2>Vídeos do imóvel</h2>
      <p className="nota">
        Guarde visitas completas, ambientes, fachada, drone e entorno. Até 20 vídeos por imóvel, com até 1 GB por
        arquivo. MP4 é recomendado; MOV e WebM dependem da compatibilidade do navegador.
      </p>
      <fieldset disabled={ocupado}>
        <div className="campo">
          <label htmlFor="video-titulo">Título do vídeo</label>
          <input
            id="video-titulo"
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Visita completa — casa e área de lazer"
          />
        </div>
        <div className="campo">
          <label htmlFor="video-descricao">O que o vídeo apresenta</label>
          <textarea
            id="video-descricao"
            maxLength={1500}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
          />
        </div>
        <div className="campo">
          <label htmlFor="video-categoria">Tipo de vídeo</label>
          <select
            id="video-categoria"
            value={categoria}
            onChange={(e) => setCategoria(e.target.value as typeof categoria)}
          >
            {Object.entries({
              visita_completa: "Visita completa",
              ambientes: "Ambientes",
              fachada: "Fachada",
              drone: "Drone",
              entorno: "Entorno",
              outro: "Outro",
            }).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="video-arquivo">Enviar arquivo do celular ou computador</label>
          <input
            ref={input}
            id="video-arquivo"
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mov"
            disabled={!imovelId || videos.length >= 20}
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              sessao.current = null;
              setProgresso(0);
              if (f && f.size > 1024 ** 3) {
                setMsg("Selecione um vídeo de até 1 GB.");
                e.target.value = "";
                setArquivo(null);
                return;
              }
              setArquivo(f);
            }}
          />
        </div>
        <p className="nota">
          Se recarregar ou perder a conexão, selecione novamente o mesmo arquivo e informe o título para retomar nesta
          aba por até 24 horas. O servidor confere o progresso; o arquivo não é guardado no navegador para envio
          automático.
        </p>
        {!imovelId && <p className="nota">Salve o cadastro como rascunho para enviar arquivos.</p>}
        <button
          type="button"
          className="botao"
          disabled={!arquivo || !imovelId || videos.length >= 20}
          onClick={enviar}
        >
          {sessao.current ? "Continuar envio" : "Enviar vídeo"}
        </button>
        <div className="campo">
          <label htmlFor="video-url">Ou cadastrar link HTTPS de vídeo</label>
          <input
            id="video-url"
            type="url"
            value={url}
            maxLength={2000}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="YouTube, Vimeo ou arquivo de vídeo"
          />
        </div>
        <button
          type="button"
          className="botao botao-contorno"
          disabled={videos.length >= 20}
          onClick={() => {
            if (titulo.trim().length < 2 || !enderecoVideo(url.trim()) || !url.trim().startsWith("https://")) {
              setMsg("Informe um título e um link HTTPS válido.");
              return;
            }
            incluir(url.trim());
          }}
        >
          Incluir link
        </button>
        {previa && (
          <div className="video-imovel">
            <p>Confira o arquivo selecionado antes de enviar:</p>
            {/* biome-ignore lint/a11y/useMediaCaption: prévia local do arquivo original, sem arquivo de legendas disponível. */}
            <video controls playsInline preload="none" src={previa} aria-label="Prévia do vídeo selecionado" />
          </div>
        )}
      </fieldset>
      {ocupado && (
        <div role="status">
          <progress max={100} value={progresso} aria-label="Progresso do envio" /> {progresso}% enviado. Mantenha esta
          tela aberta.
        </div>
      )}
      {msg && <p role="status">{msg}</p>}
      <p className="nota">
        Os vídeos anexados ficam públicos junto ao anúncio quando o imóvel está publicado ou reservado. Confira o
        conteúdo antes de salvar.
      </p>
      <ol className="videos-lista">
        {videos.map((v, n) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: itens sem estado individual; a posição acompanha a ordem salva.
          <li key={`${v.url}-${n}`}>
            <strong>{v.titulo}</strong>
            {v.descricao && <p>{v.descricao}</p>}
            <div className="linha-acao">
              <button
                type="button"
                disabled={ocupado || n === 0}
                onClick={() => mover(n, -1)}
                aria-label={`Subir vídeo ${v.titulo}`}
              >
                Subir
              </button>
              <button
                type="button"
                disabled={ocupado || n === videos.length - 1}
                onClick={() => mover(n, 1)}
                aria-label={`Descer vídeo ${v.titulo}`}
              >
                Descer
              </button>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => onChange(videos.filter((_, k) => k !== n).map((v, ordem) => ({ ...v, ordem })))}
                aria-label={`Remover vídeo ${v.titulo}`}
              >
                Remover da ficha
              </button>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
