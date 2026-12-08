import { useEffect, useId, useRef, useState } from "react";

export type VideoVistoriaResumo = {
  id: string;
  modo: string;
  comodoNome?: string;
  item: string;
  titulo: string;
  observacoes: string;
  tamanho: number;
  duracaoSegundos: number;
  hashSha256: string;
  dataHora: string;
  enviadoPor: string;
};
const itens = {
  geral: "Visão geral",
  paredes: "Paredes e pintura",
  piso: "Piso e rodapé",
  teto: "Teto e forro",
  portas_janelas: "Portas, janelas e fechaduras",
  eletrica: "Elétrica",
  hidraulica: "Hidráulica",
  medidores: "Medidores e chaves",
  avaria: "Avaria / detalhe",
};
const base64 = (b: Blob) =>
  new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.onerror = () => reject(new Error("Não foi possível ler o vídeo."));
    leitor.readAsDataURL(b);
  });
function duracao(arquivo: File) {
  return new Promise<number>((resolve, reject) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(arquivo);
    const limpar = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      video.removeAttribute("src");
      video.load();
    };
    const timer = setTimeout(() => {
      limpar();
      reject(new Error("Não foi possível ler a duração. Escolha um vídeo MP4, MOV ou WebM compatível."));
    }, 15000);
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      const valor = video.duration;
      limpar();
      Number.isFinite(valor) && valor > 0 ? resolve(valor) : reject(new Error("Duração do vídeo indisponível."));
    };
    video.onerror = () => {
      limpar();
      reject(new Error("Este vídeo não pôde ser aberto no aparelho."));
    };
    video.src = url;
  });
}
export function VideosVistoria({
  vistoriaId,
  comodos,
  cliente = false,
  token,
  aoSalvar,
}: {
  vistoriaId: string;
  comodos: string[];
  cliente?: boolean;
  token: () => string | null;
  aoSalvar?: () => Promise<void>;
}) {
  const prefixo = useId();
  const base = `/api/${cliente ? "cliente" : "locacao"}/vistorias/${vistoriaId}/videos`;
  const [videos, setVideos] = useState<VideoVistoriaResumo[]>([]);
  const [editavel, setEditavel] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [modo, setModo] = useState("completa");
  const [ocupado, setOcupado] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [revisao, setRevisao] = useState(0);
  const [reproduzir, setReproduzir] = useState<{ id: string; url: string } | null>(null);
  const envio = useRef<{ id: string; bloco: number; arquivo: File; dados: string } | null>(null);
  const ativo = useRef(true);
  useEffect(() => {
    if (!ocupado) return;
    const impedir = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", impedir);
    return () => window.removeEventListener("beforeunload", impedir);
  }, [ocupado]);
  useEffect(() => {
    ativo.current = true;
    return () => {
      ativo.current = false;
    };
  }, []);
  useEffect(
    () => () => {
      if (reproduzir) URL.revokeObjectURL(reproduzir.url);
    },
    [reproduzir],
  );
  useEffect(() => {
    const controle = new AbortController();
    const bearer = token();
    fetch(`${base}?revisao=${revisao}`, {
      credentials: "same-origin",
      headers: { ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}) },
      signal: controle.signal,
    })
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.erro ?? "Não foi possível carregar os vídeos.");
        return j;
      })
      .then((j) => {
        setVideos(j.videos);
        setEditavel(j.editavel);
      })
      .catch((e) => {
        if (!controle.signal.aborted) setErro(e.message);
      });
    return () => controle.abort();
  }, [base, token, revisao]);
  async function pedir(caminho: string, corpo: unknown) {
    const bearer = token();
    const r = await fetch(base + caminho, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "x-portal-request": "1",
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: JSON.stringify(corpo),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.erro ?? "Falha no envio. Tente novamente.");
    return j;
  }
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ocupado || !arquivo) return;
    const form = new FormData(e.currentTarget);
    setOcupado(true);
    setErro("");
    setAviso("");
    try {
      if (arquivo.size > 100 * 1024 * 1024)
        throw new Error("O limite é 100 MB por vídeo. Grave em resolução menor ou envie por partes.");
      const mime =
        arquivo.type ||
        (/\.mov$/i.test(arquivo.name) ? "video/quicktime" : /\.mp4$/i.test(arquivo.name) ? "video/mp4" : "");
      const dados = JSON.stringify({
        modo,
        comodoNome: modo === "parte" ? form.get("comodo") : undefined,
        item: form.get("item"),
        titulo: form.get("titulo"),
        observacoes: form.get("observacoes"),
        mime,
        tamanho: arquivo.size,
      });
      if (!envio.current || envio.current.arquivo !== arquivo || envio.current.dados !== dados) {
        const r = await pedir("", { ...JSON.parse(dados), duracaoSegundos: await duracao(arquivo) });
        envio.current = { id: r.id, bloco: r.blocoBytes, arquivo, dados };
      }
      const atual = envio.current;
      for (let pos = 0; pos < arquivo.size; pos += atual.bloco) {
        if (!ativo.current) return;
        await pedir(`/${atual.id}/partes/${Math.floor(pos / atual.bloco)}`, {
          base64: await base64(arquivo.slice(pos, pos + atual.bloco)),
        });
        setProgresso(Math.round((100 * Math.min(arquivo.size, pos + atual.bloco)) / arquivo.size));
      }
      await pedir(`/${atual.id}/concluir`, {});
      envio.current = null;
      await aoSalvar?.();
      setArquivo(null);
      setProgresso(0);
      setRevisao((n) => n + 1);
      setAviso("Vídeo salvo na vistoria. Você pode adicionar outro ambiente ou detalhe.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha no envio. Mantenha esta tela aberta e tente novamente.");
    } finally {
      setOcupado(false);
    }
  }
  async function abrir(v: VideoVistoriaResumo) {
    setErro("");
    try {
      const bearer = token();
      const r = await fetch(`${base}/${v.id}/arquivo`, {
        credentials: "same-origin",
        headers: bearer ? { Authorization: `Bearer ${bearer}` } : {},
      });
      if (!r.ok) throw new Error("Não foi possível carregar o vídeo.");
      const blob = await r.blob();
      if (ativo.current) setReproduzir({ id: v.id, url: URL.createObjectURL(blob) });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao carregar vídeo.");
    }
  }
  return (
    <section
      className="op-cartao"
      aria-label="Vídeos da vistoria"
      data-vistoria-id={vistoriaId}
      style={{ marginBlock: 16, overflowWrap: "anywhere" }}
    >
      <h3>Vistoria em vídeo</h3>
      <p>
        Registre um percurso completo ou adicione vídeos por ambiente e item. Narre o que está verificando e aproxime a
        câmera dos detalhes e avarias.
      </p>
      <details>
        <summary>Roteiro para uma vistoria detalhada</summary>
        <ol>
          <li>Identifique o ambiente e mostre uma visão geral, incluindo teto, paredes e piso.</li>
          <li>Mostre portas, janelas, fechaduras e revestimentos; registre riscos, manchas e trincas.</li>
          <li>Demonstre o funcionamento habitual de iluminação, torneiras e descargas, sem desmontar instalações.</li>
          <li>Registre medidores, chaves, acessórios e os detalhes de cada avaria, com descrição.</li>
          <li>Confira os vídeos antes de concluir e assinar a vistoria.</li>
        </ol>
      </details>
      {erro && <p role="alert">{erro}</p>}
      {aviso && <p role="status">{aviso}</p>}
      <button
        type="button"
        onClick={() => {
          setErro("");
          setRevisao((n) => n + 1);
        }}
      >
        Atualizar vídeos
      </button>
      {editavel && (
        <form onSubmit={enviar}>
          <fieldset disabled={ocupado} style={{ border: 0, padding: 0, display: "grid", gap: 12 }}>
            <label htmlFor={`${prefixo}-modo`}>Tipo de registro</label>
            <select id={`${prefixo}-modo`} value={modo} onChange={(e) => setModo(e.target.value)}>
              <option value="completa">Vistoria completa</option>
              <option value="parte">Por ambiente / parte</option>
            </select>
            {modo === "parte" && (
              <>
                <label htmlFor={`${prefixo}-comodo`}>Ambiente</label>
                <select id={`${prefixo}-comodo`} name="comodo" required>
                  <option value="">Selecione o ambiente</option>
                  {comodos.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </>
            )}
            <label htmlFor={`${prefixo}-item`}>Item inspecionado</label>
            <select id={`${prefixo}-item`} name="item">
              {Object.entries(itens).map(([valor, rotulo]) => (
                <option value={valor} key={valor}>
                  {rotulo}
                </option>
              ))}
            </select>
            <label htmlFor={`${prefixo}-titulo`}>Título do vídeo</label>
            <input id={`${prefixo}-titulo`} name="titulo" minLength={3} maxLength={120} required />
            <label htmlFor={`${prefixo}-obs`}>Observações detalhadas</label>
            <textarea id={`${prefixo}-obs`} name="observacoes" minLength={3} maxLength={4000} rows={4} required />
            <label htmlFor={`${prefixo}-camera`}>Gravar vídeo com a câmera</label>
            <input
              id={`${prefixo}-camera`}
              type="file"
              accept="video/mp4,video/quicktime,video/webm"
              capture="environment"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            />
            <label htmlFor={`${prefixo}-arquivo`}>Ou escolher vídeo da galeria</label>
            <input
              id={`${prefixo}-arquivo`}
              type="file"
              accept="video/mp4,video/quicktime,video/webm,.mov"
              onChange={(e) => setArquivo(e.target.files?.[0] ?? null)}
            />
            <p>
              MP4, MOV ou WebM, até 100 MB por vídeo. Envie quantas partes precisar, até 100 vídeos por vistoria.
              Mantenha esta tela aberta durante o envio. Os vídeos não são analisados automaticamente.
            </p>
            {arquivo && (
              <p>
                Selecionado: {arquivo.name} ({(arquivo.size / 1048576).toFixed(1)} MB)
              </p>
            )}
            <button type="submit" disabled={!arquivo}>
              {ocupado ? `Enviando: ${progresso}%` : "Salvar vídeo na vistoria"}
            </button>
          </fieldset>
        </form>
      )}
      {!editavel && <p>O envio fica disponível nas vistorias abertas e sem assinaturas.</p>}
      {videos.length === 0 && <p>Nenhum vídeo salvo nesta vistoria.</p>}
      {videos.map((v) => (
        <article key={v.id} style={{ marginBlock: 16 }}>
          <h4>{v.titulo}</h4>
          <p>
            {v.modo === "completa" ? "Vistoria completa" : v.comodoNome} ·{" "}
            {itens[v.item as keyof typeof itens] ?? v.item}
          </p>
          <p style={{ whiteSpace: "pre-wrap" }}>{v.observacoes}</p>
          <p>
            {Math.ceil(v.duracaoSegundos)} segundos · {(v.tamanho / 1048576).toFixed(1)} MB ·{" "}
            {v.enviadoPor === "cliente" ? "Cliente" : "Corretor / equipe"} ·{" "}
            {new Date(v.dataHora).toLocaleString("pt-BR")}
          </p>
          <details>
            <summary>Integridade do arquivo</summary>
            <code>{v.hashSha256}</code>
          </details>
          <button type="button" onClick={() => void abrir(v)}>
            Reproduzir: {v.titulo}
          </button>
          {reproduzir?.id === v.id && (
            <video controls playsInline src={reproduzir.url} style={{ width: "100%", maxHeight: 420 }}>
              <track kind="captions" />
            </video>
          )}
        </article>
      ))}
    </section>
  );
}
