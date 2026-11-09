import { useEffect, useRef, useState } from "react";
import {
  type CamposImportados,
  extrairPreviaCadastro,
  extrairPreviaFicha,
  lerArquivoFicha,
} from "../lib/importar-ficha";
import RevisaoImportacao from "./RevisaoImportacao";

async function consultarKit(preparar = false): Promise<boolean> {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return false;
  return new Promise((resolve, reject) => {
    const canal = new MessageChannel();
    const finalizar = () => {
      clearTimeout(prazo);
      canal.port1.close();
    };
    const prazo = setTimeout(
      () => {
        finalizar();
        reject(Error("O preparo excedeu o prazo. Confira a conexão e tente novamente."));
      },
      preparar ? 45000 : 3000,
    );
    canal.port1.onmessage = ({ data }) => {
      finalizar();
      if (data?.erro) reject(Error("Não foi possível guardar os arquivos da leitura. Confira conexão e espaço."));
      else resolve(data?.pronto === true);
    };
    worker.postMessage(preparar ? "preparar-kit-leitura" : "consultar-kit-leitura", [canal.port2]);
  });
}

export default function DigitalizacaoOffline({
  dados,
  aplicar,
  bloqueado,
}: {
  dados: CamposImportados | null;
  aplicar: (c: CamposImportados) => void;
  bloqueado: boolean;
}) {
  const extrair = dados?.objetivo ? extrairPreviaFicha : extrairPreviaCadastro;
  const [kit, setKit] = useState(false);
  const [preparando, setPreparando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [texto, setTexto] = useState<string | null>(null);
  const [previa, setPrevia] = useState<ReturnType<typeof extrairPreviaFicha> | null>(null);
  const [lendo, setLendo] = useState(false);
  const leitura = useRef<AbortController | null>(null);

  useEffect(() => {
    let ativo = true;
    const conferir = () => {
      void consultarKit()
        .then((pronto) => {
          if (ativo) setKit(pronto);
        })
        .catch(() => {});
    };
    conferir();
    navigator.serviceWorker?.addEventListener("controllerchange", conferir);
    return () => {
      ativo = false;
      navigator.serviceWorker?.removeEventListener("controllerchange", conferir);
      leitura.current?.abort();
    };
  }, []);

  async function preparar() {
    if (!navigator.onLine) {
      setAviso("Reconecte o aparelho à internet para preparar a leitura.");
      return;
    }
    setPreparando(true);
    setAviso("Baixando os recursos de leitura para este aparelho…");
    try {
      const pronto = await consultarKit(true);
      setKit(pronto);
      setAviso(
        pronto ? "Leitura de fotos e PDFs preparada." : "Abra a área de campo com internet para preparar a leitura.",
      );
    } catch (erro) {
      setAviso(erro instanceof Error ? erro.message : "Falha ao preparar leitura.");
    } finally {
      setPreparando(false);
    }
  }

  async function ler(arquivo: File) {
    if (leitura.current || bloqueado) return;
    const controle = new AbortController();
    leitura.current = controle;
    setPrevia(null);
    setTexto(null);
    setLendo(true);
    setAviso("Preparando documento…");
    try {
      const lido = await lerArquivoFicha(arquivo, setAviso, controle.signal);
      if (controle.signal.aborted) return;
      setPrevia(extrair(lido));
      setTexto(lido);
      setAviso("Leitura concluída. Confira as sugestões antes de aplicar.");
    } catch (erro) {
      setAviso(
        controle.signal.aborted ? "Leitura cancelada." : erro instanceof Error ? erro.message : "Falha na leitura.",
      );
    } finally {
      leitura.current = null;
      setLendo(false);
    }
  }

  return (
    <section className="pwa-painel" aria-label="Digitalização sem internet">
      <h2>Digitalização no aparelho</h2>
      <p>
        Prepare uma vez com internet. Depois, fotografe ou escolha o arquivo e confira as sugestões no rascunho. O
        original e o texto bruto ficam nesta tela durante a leitura. Só os campos aplicados podem ser guardados no
        cofre.
      </p>
      {!kit && (
        <button type="button" onClick={() => void preparar()} disabled={preparando || bloqueado}>
          Preparar leitura para usar sem internet
        </button>
      )}
      {kit && <p>Recursos de leitura disponíveis neste aparelho.</p>}
      {kit && !dados && <p>Abra um rascunho ou inicie um cadastro protegido para digitalizar.</p>}
      {kit && dados && (
        <>
          <fieldset disabled={lendo || bloqueado}>
            <legend>Câmera ou arquivo</legend>
            <div className="pwa-grade-campos">
              <label className="pwa-capturar">
                Fotografar para ler no aparelho
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  capture="environment"
                  onChange={(e) => {
                    const arquivo = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (arquivo) void ler(arquivo);
                  }}
                />
              </label>
              <label className="pwa-capturar">
                Importar para leitura local
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.txt,.json,application/pdf,image/jpeg,image/png"
                  onChange={(e) => {
                    const arquivo = e.currentTarget.files?.[0];
                    e.currentTarget.value = "";
                    if (arquivo) void ler(arquivo);
                  }}
                />
              </label>
            </div>
          </fieldset>
          {lendo && (
            <button type="button" onClick={() => leitura.current?.abort()}>
              Cancelar leitura local
            </button>
          )}
          {texto !== null && (
            <details>
              <summary>Conferir e corrigir o texto reconhecido</summary>
              <label>
                Texto da leitura local
                <textarea
                  value={texto}
                  maxLength={100000}
                  onChange={(e) => {
                    setTexto(e.target.value);
                    setPrevia(null);
                    setAviso("Texto alterado. Recalcule as sugestões para conferir.");
                  }}
                  disabled={lendo || bloqueado}
                />
              </label>
              <button
                type="button"
                disabled={lendo || bloqueado || !texto.trim()}
                onClick={() => {
                  try {
                    setPrevia(extrair(texto));
                    setAviso("Sugestões atualizadas. Confira antes de aplicar.");
                  } catch (erro) {
                    setAviso(erro instanceof Error ? erro.message : "Confira o texto reconhecido.");
                  }
                }}
              >
                Recalcular sugestões
              </button>
            </details>
          )}
          {previa && !lendo && !bloqueado && (
            <RevisaoImportacao
              previa={previa}
              atual={dados}
              aplicar={(campos) => {
                aplicar(campos);
                setPrevia(null);
                setTexto(null);
                setAviso("Sugestões aplicadas ao rascunho. Guarde as alterações protegidas.");
              }}
              descartar={() => {
                setPrevia(null);
                setTexto(null);
              }}
            />
          )}
        </>
      )}
      <p aria-live="polite">{aviso}</p>
    </section>
  );
}
