import { useEffect, useId, useRef, useState } from "react";
import { api } from "../lib/api";

type Anexo = { id: string; nome: string };
type Arquivo = Awaited<ReturnType<typeof api.construtora.compras.baixarAnexoFornecedor.mutate>>;

function PdfOriginal({ arquivo }: { arquivo: Arquivo }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [documento, setDocumento] = useState<import("pdfjs-dist").PDFDocumentProxy>();
  const [pagina, setPagina] = useState(1);
  const [erro, setErro] = useState(false);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    let ativo = true;
    let tarefa: import("pdfjs-dist").PDFDocumentLoadingTask | undefined;
    async function carregar() {
      const [pdfjs, worker] = await Promise.all([
        import("pdfjs-dist"),
        import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
      ]);
      if (!ativo) return;
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      tarefa = pdfjs.getDocument({
        data: Uint8Array.from(atob(arquivo.conteudoBase64), (c) => c.charCodeAt(0)),
        isEvalSupported: false,
      });
      const pdf = await tarefa.promise;
      if (ativo) setDocumento(pdf);
    }
    void carregar().catch(() => {
      if (ativo) setErro(true);
    });
    return () => {
      ativo = false;
      void tarefa?.destroy().catch(() => {});
    };
  }, [arquivo]);

  useEffect(() => {
    if (!documento) return;
    let ativo = true;
    let renderizacao: import("pdfjs-dist").RenderTask | undefined;
    async function renderizar(pdf: NonNullable<typeof documento>) {
      const folha = await pdf.getPage(pagina);
      const superficie = canvas.current;
      if (!ativo || !superficie) return;
      const original = folha.getViewport({ scale: 1 });
      const viewport = folha.getViewport({ scale: 1400 / Math.max(original.width, original.height) });
      superficie.width = Math.ceil(viewport.width);
      superficie.height = Math.ceil(viewport.height);
      renderizacao = folha.render({ canvas: superficie, viewport });
      await renderizacao.promise;
      if (ativo) setPronto(true);
    }
    void renderizar(documento).catch(() => {
      if (ativo) setErro(true);
    });
    return () => {
      ativo = false;
      renderizacao?.cancel();
    };
  }, [documento, pagina]);

  function mudarPagina(numero: number) {
    setPronto(false);
    setPagina(numero);
  }

  return (
    <>
      {erro && <p role="alert">Não foi possível visualizar este PDF. Use o download do original.</p>}
      {!pronto && !erro && <p role="status">Preparando página do PDF…</p>}
      {documento && !erro && (
        <div className="cv-paginacao">
          <button type="button" disabled={pagina === 1} onClick={() => mudarPagina(pagina - 1)}>
            Anterior
          </button>
          <span aria-live="polite">
            Página {pagina} de {documento.numPages}
          </span>
          <button type="button" disabled={pagina === documento.numPages} onClick={() => mudarPagina(pagina + 1)}>
            Próxima
          </button>
        </div>
      )}
      <canvas ref={canvas} hidden={!pronto || erro} role="img" aria-label={`${arquivo.nome}, página ${pagina}`} />
    </>
  );
}

function ImagemOriginal({ arquivo }: { arquivo: Arquivo }) {
  const [url, setUrl] = useState("");
  const [erro, setErro] = useState(false);
  useEffect(() => {
    const bytes = Uint8Array.from(atob(arquivo.conteudoBase64), (c) => c.charCodeAt(0));
    const endereco = URL.createObjectURL(new Blob([bytes], { type: arquivo.mime }));
    setUrl(endereco);
    return () => URL.revokeObjectURL(endereco);
  }, [arquivo]);
  if (erro) return <p role="alert">Não foi possível visualizar a imagem. Use o download do original.</p>;
  return url && <img src={url} alt={arquivo.nome} onError={() => setErro(true)} />;
}

function Visualizacao({ conviteId, anexoId }: { conviteId: string; anexoId: string }) {
  const [arquivo, setArquivo] = useState<Arquivo>();
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: uma tentativa manual repete a consulta do mesmo arquivo.
  useEffect(() => {
    let ativo = true;
    void api.construtora.compras.baixarAnexoFornecedor.mutate({ conviteId, anexoId }).then(
      (original) => {
        if (ativo) setArquivo(original);
      },
      () => {
        if (ativo) setErro(true);
      },
    );
    return () => {
      ativo = false;
    };
  }, [conviteId, anexoId, tentativa]);
  if (erro)
    return (
      <>
        <p role="alert">Não foi possível carregar o original.</p>
        <button
          type="button"
          onClick={() => {
            setErro(false);
            setTentativa(tentativa + 1);
          }}
        >
          Tentar novamente
        </button>
      </>
    );
  if (!arquivo) return <p role="status">Carregando original…</p>;
  if (arquivo.mime === "application/pdf") return <PdfOriginal arquivo={arquivo} />;
  if (arquivo.mime === "image/jpeg" || arquivo.mime === "image/png") return <ImagemOriginal arquivo={arquivo} />;
  return <p>Visualização indisponível para este formato. Baixe o original.</p>;
}

function PainelOriginal({
  conviteId,
  versao,
  anexos,
  baixar,
}: {
  conviteId: string;
  versao: number;
  anexos: Anexo[];
  baixar: (id: string) => void;
}) {
  const titulo = useId();
  const [escolhido, setEscolhido] = useState("");
  const id = escolhido || anexos[0]?.id;
  return (
    <section className="cv-original" aria-labelledby={titulo}>
      <h5 id={titulo}>Original V{versao}</h5>
      {id ? (
        <>
          <label>
            Arquivo da V{versao}
            <select value={id} onChange={(e) => setEscolhido(e.currentTarget.value)}>
              {anexos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="ci-btn-secundario" onClick={() => baixar(id)}>
            Baixar original V{versao}
          </button>
          <Visualizacao key={id} conviteId={conviteId} anexoId={id} />
        </>
      ) : (
        <p>Esta versão não tem anexos.</p>
      )}
    </section>
  );
}

export function AnexosOriginaisComparacao({
  conviteId,
  versoes,
  baixar,
}: {
  conviteId: string;
  versoes: { numero: number; anexos: Anexo[] }[];
  baixar: (id: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type="button"
        className="ci-btn-secundario"
        aria-expanded={aberto}
        aria-controls={id}
        onClick={() => setAberto(!aberto)}
      >
        {aberto ? "Fechar visualização dos originais" : "Abrir originais lado a lado"}
      </button>
      <div id={id} className="cv-par cv-originais" hidden={!aberto}>
        {aberto &&
          versoes.map(({ numero, anexos }) => (
            <PainelOriginal key={numero} conviteId={conviteId} versao={numero} anexos={anexos} baixar={baixar} />
          ))}
      </div>
    </>
  );
}
