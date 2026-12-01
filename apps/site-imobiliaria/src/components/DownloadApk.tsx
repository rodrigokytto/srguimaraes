import { Download, Globe } from "lucide-react";
import { useEffect, useState } from "react";
import { type ApkPublicado, type AppAndroid, carregarApksPublicados, DESCRICAO_APP } from "../lib/apps-android";
import "./download-apk.css";

/**
 * Link de download de um APK oficial, com versão, pacote e SHA-256 lidos do manifesto publicado.
 * Sem APK assinado publicado, mostra o acesso pela web em vez de um arquivo antigo.
 */
export function DownloadApk({ app, className }: { app: AppAndroid; className?: string }) {
  const [apk, setApk] = useState<ApkPublicado | null | undefined>(undefined);
  useEffect(() => {
    let vivo = true;
    carregarApksPublicados().then((lista) => {
      if (vivo) setApk(lista.find((a) => a.app === app) ?? null);
    });
    return () => {
      vivo = false;
    };
  }, [app]);
  const info = DESCRICAO_APP[app];

  if (apk === undefined) return <p className="download-apk-carregando">Conferindo a versão publicada…</p>;
  if (!apk)
    return (
      <div className="download-apk-pendente">
        <p>
          A versão assinada de <strong>{info.nome}</strong> ainda não foi publicada aqui. Enquanto isso, use pelo
          navegador do tablet:
        </p>
        <a href={info.web} className={className}>
          <Globe size={16} /> Abrir {info.nome} na web
        </a>
      </div>
    );
  return (
    <div className="download-apk">
      <a href={`/downloads/${apk.arquivo}`} download={apk.arquivo} className={className}>
        <Download size={16} /> Baixar {info.nome} v{apk.versao} (.apk)
      </a>
      <dl className="download-apk-dados">
        <dt>Pacote</dt>
        <dd>
          <code>{apk.pacote}</code>
        </dd>
        <dt>SHA-256 do arquivo</dt>
        <dd>
          <code>{apk.sha256}</code>
        </dd>
        <dt>Certificado (SHA-256)</dt>
        <dd>
          <code>{apk.certificadoSha256}</code>
        </dd>
      </dl>
    </div>
  );
}
