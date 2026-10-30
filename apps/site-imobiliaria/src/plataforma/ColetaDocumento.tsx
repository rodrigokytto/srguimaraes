import { useEffect, useId, useRef, useState } from "react";
import FotoDocumento from "./FotoDocumento";
import "./ColetaDocumento.css";
import {
  conferirArquivoColeta,
  type ColetaDocumento as DadosColeta,
  obterLocalizacaoDocumento,
} from "../lib/coleta-documento";
export default function ColetaDocumento({
  aoSelecionar,
  rotuloArquivo = "Importar documento",
  rotuloCamera = "Fotografar documento",
  ocupado = false,
  aceitarTexto = false,
  leituraEmLote = false,
}: {
  aoSelecionar: (arquivo: File, coleta: DadosColeta, leitura?: File, adicionar?: boolean) => Promise<void> | void;
  rotuloArquivo?: string;
  rotuloCamera?: string;
  ocupado?: boolean;
  aceitarTexto?: boolean;
  leituraEmLote?: boolean;
}) {
  const id = useId(),
    avisoErro = useRef<HTMLParagraphElement>(null);
  const [localizacao, setLocalizacao] = useState<DadosColeta["localizacao"] | null>(null),
    [buscando, setBuscando] = useState(false),
    [erro, setErro] = useState(""),
    [aviso, setAviso] = useState("");
  const [foto, setFoto] = useState<{ arquivo: File; coleta: DadosColeta } | null>(null),
    [lote, setLote] = useState(false);
  useEffect(() => {
    if (erro) avisoErro.current?.focus();
  }, [erro]);
  async function localizar() {
    setBuscando(true);
    setErro("");
    setLocalizacao(null);
    try {
      setLocalizacao(await obterLocalizacaoDocumento());
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha na localização.");
    } finally {
      setBuscando(false);
    }
  }
  async function selecionar(arquivo: File, origem: DadosColeta["origem"], adicionar = false) {
    setErro("");
    setAviso("");
    try {
      if (!localizacao || Date.now() - Date.parse(localizacao.obtidaEm) > 5 * 60000)
        throw Error("Confirme a localização antes de selecionar o documento.");
      const imagem = await conferirArquivoColeta(arquivo, aceitarTexto);
      if (imagem && (imagem.brilhoMedio < 35 || imagem.brilhoMedio > 245 || imagem.contraste < 12))
        setAviso(
          "A imagem pode estar escura, clara ou sem contraste. Confira a leitura e prefira fotografar novamente; ela não será aprovada automaticamente.",
        );
      const coleta = { origem, localizacao, ...(imagem ? { imagem } : {}) };
      if (leituraEmLote) setFoto(imagem ? { arquivo, coleta } : null);
      await aoSelecionar(arquivo, coleta, undefined, adicionar);
      setLocalizacao(null);
      return true;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível conferir o documento.");
      return false;
    }
  }
  return (
    <section className="coleta-documento" aria-label="Coleta documental com localização" aria-busy={buscando}>
      <p>
        <strong>1. Confirme o local · 2. Fotografe ou importe · 3. Confira o documento</strong>
      </p>
      <p>
        A localização desta coleta ficará no registro privado. Ela é informada pelo aparelho e não comprova presença,
        identidade ou autenticidade. Arquivos da galeria podem ter sido fotografados em outro lugar.
      </p>
      <button type="button" className="plat-botao sec" disabled={ocupado || buscando} onClick={() => void localizar()}>
        {buscando ? "Obtendo localização…" : "Confirmar localização para este documento"}
      </button>
      {localizacao && (
        <p role="status">
          Localização registrada no aparelho · precisão aproximada de {Math.ceil(localizacao.precisaoMetros)} m ·{" "}
          {new Date(localizacao.obtidaEm).toLocaleString("pt-BR")}. Será vinculada ao arquivo quando ele for salvo.
        </p>
      )}
      <div className="coleta-documento-acoes">
        <label>
          {rotuloCamera}
          <input
            type="file"
            name="arquivo_camera"
            aria-describedby={`${id}-orientacao`}
            accept="image/jpeg,image/png"
            capture="environment"
            disabled={ocupado || buscando || lote || !localizacao}
            onChange={(e) => {
              const a = e.target.files?.[0];
              if (a) void selecionar(a, "camera");
              e.target.value = "";
            }}
          />
        </label>
        <label>
          {rotuloArquivo}
          <input
            type="file"
            name="arquivo_importado"
            multiple={leituraEmLote}
            aria-describedby={`${id}-orientacao`}
            accept={aceitarTexto ? ".pdf,.jpg,.jpeg,.png,.txt,.json" : ".pdf,.jpg,.jpeg,.png"}
            disabled={ocupado || buscando || lote || !localizacao}
            onChange={(e) => {
              const arquivos = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (arquivos.length > 1 && arquivos.some((a) => /\.(json|txt)$/i.test(a.name))) {
                setErro(
                  "Importe TXT/JSON separadamente. Para leitura de várias páginas, use imagens ou PDFs do mesmo cliente.",
                );
                return;
              }
              if (arquivos.length > 5 || arquivos.reduce((n, a) => n + a.size, 0) > 24 * 1024 * 1024) {
                setErro("Selecione até cinco páginas/arquivos do mesmo cliente, com no máximo 24 MB no conjunto.");
                return;
              }
              void (async () => {
                setLote(true);
                try {
                  for (let i = 0; i < arquivos.length; i++)
                    if (!(await selecionar(arquivos[i]!, "arquivo", i > 0))) break;
                } finally {
                  setLote(false);
                }
              })();
            }}
          />
        </label>
      </div>
      <p id={`${id}-orientacao`}>
        Use boa luz, mantenha o documento inteiro e evite reflexos. O arquivo e a leitura precisam ser conferidos.
        Nenhum documento é aprovado apenas pela câmera ou pelo GPS.
      </p>
      {leituraEmLote && (
        <p>
          Selecione até cinco arquivos do mesmo cliente (24 MB no conjunto, até 8 MB por arquivo). Confira cada página.
          Para outro cliente, inicie um novo cadastro.
        </p>
      )}
      {foto && leituraEmLote && (
        <FotoDocumento
          key={foto.arquivo.name + foto.arquivo.lastModified}
          original={foto.arquivo}
          ocupado={ocupado || lote}
          aoLer={async (leitura) => {
            try {
              await aoSelecionar(foto.arquivo, foto.coleta, leitura, true);
            } catch (e) {
              setErro(e instanceof Error ? e.message : "Não foi possível repetir a leitura.");
            }
          }}
        />
      )}
      {aviso && <p role="status">{aviso}</p>}
      {erro && (
        <p role="alert" ref={avisoErro} tabIndex={-1}>
          {erro}
        </p>
      )}
    </section>
  );
}
