import { useEffect, useRef, useState } from "react";
import "./pwa.css";

type Pedido = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
export default function InstalacaoPwa({
  compacto = false,
  campoDisponivel = true,
}: {
  compacto?: boolean;
  campoDisponivel?: boolean;
} = {}) {
  const [pedido, setPedido] = useState<Pedido | null>(null),
    [online, setOnline] = useState(navigator.onLine),
    [aviso, setAviso] = useState(""),
    [pronto, setPronto] = useState(false),
    [instalando, setInstalando] = useState(false),
    [servidor, setServidor] = useState<"conferindo" | "disponivel" | "indisponivel">("conferindo");
  const instalacaoEmCurso = useRef(false);
  const conferirConexao = useRef<() => void>(() => {});
  const [instalado, setInstalado] = useState(
    () =>
      matchMedia("(display-mode: standalone)").matches ||
      !!(navigator as Navigator & { standalone?: boolean }).standalone,
  );
  useEffect(() => {
    const instalar = (e: Event) => {
      e.preventDefault();
      setPedido(e as Pedido);
    };
    const rede = () => setOnline(navigator.onLine);
    const concluiu = () => {
      setPedido(null);
      setInstalado(true);
      setAviso("Aplicativo instalado. Abra pelo ícone na tela inicial.");
    };
    window.addEventListener("beforeinstallprompt", instalar);
    window.addEventListener("appinstalled", concluiu);
    window.addEventListener("online", rede);
    window.addEventListener("offline", rede);
    let vivo = true;
    if ("serviceWorker" in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then(async (r) => {
          await navigator.serviceWorker.ready;
          if (vivo) {
            setPronto(true);
            if (r.waiting)
              setAviso(
                "Uma atualização estará disponível ao fechar todas as janelas do aplicativo e abrir novamente. Guarde seu rascunho antes.",
              );
          }
          r.addEventListener("updatefound", () => {
            const w = r.installing;
            w?.addEventListener("statechange", () => {
              if (vivo && w.state === "installed" && navigator.serviceWorker.controller)
                setAviso(
                  "Nova versão pronta. Guarde o rascunho e feche todas as janelas do aplicativo para atualizar.",
                );
            });
          });
          void r.update().catch(() => {});
        })
        .catch(() => {
          if (vivo)
            setAviso("Não foi possível preparar o acesso sem internet. Confira a conexão e recarregue esta página.");
        });
    }
    return () => {
      vivo = false;
      window.removeEventListener("beforeinstallprompt", instalar);
      window.removeEventListener("appinstalled", concluiu);
      window.removeEventListener("online", rede);
      window.removeEventListener("offline", rede);
    };
  }, []);
  useEffect(() => {
    let vivo = true;
    let controle: AbortController | null = null;
    const conferir = async () => {
      if (!navigator.onLine || document.visibilityState === "hidden") return;
      controle?.abort();
      controle = new AbortController();
      const atual = controle;
      setServidor((prev) => (prev === "disponivel" ? "disponivel" : "conferindo"));
      const timer = setTimeout(() => atual.abort(), 15000);
      try {
        const r = await fetch("/saude", { cache: "no-store", signal: atual.signal });
        if (vivo && controle === atual) setServidor(r.ok ? "disponivel" : "indisponivel");
      } catch {
        try {
          const r2 = await fetch("/saude", { cache: "no-store" });
          if (vivo && controle === atual) setServidor(r2.ok ? "disponivel" : "indisponivel");
        } catch {
          if (vivo && controle === atual) setServidor("indisponivel");
        }
      } finally {
        clearTimeout(timer);
      }
    };
    const interromper = () => {
      controle?.abort();
      controle = null;
      setServidor("conferindo");
    };
    conferirConexao.current = () => void conferir();
    void conferir();
    const timer = setInterval(() => void conferir(), 30000);
    window.addEventListener("online", conferir);
    window.addEventListener("offline", interromper);
    document.addEventListener("visibilitychange", conferir);
    return () => {
      vivo = false;
      controle?.abort();
      conferirConexao.current = () => {};
      clearInterval(timer);
      window.removeEventListener("online", conferir);
      window.removeEventListener("offline", interromper);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, []);
  // Quando em modo compacto e com servidor/conexão normais, não exibe o lembrete anexo
  if (compacto && online && servidor === "disponivel" && !aviso && !pedido) {
    return null;
  }

  const Estrutura = compacto ? "details" : "aside";
  return (
    <Estrutura
      className={compacto ? "pwa-painel pwa-compacto" : "pwa-painel"}
      aria-label="Aplicativo no celular e tablet"
    >
      {compacto && (
        <summary>
          {!online
            ? "Sem internet"
            : servidor === "disponivel"
              ? "Sistema disponível"
              : servidor === "indisponivel"
                ? "Sistema indisponível"
                : "Conferindo conexão"}
          {pronto ? " · campo offline pronto" : ""}
        </summary>
      )}
      {!compacto && <h2>Casa Nova no seu aparelho</h2>}
      <p role="status">
        {online
          ? servidor === "disponivel"
            ? "Servidor disponível. As gravações no CRM exigem conexão."
            : servidor === "indisponivel"
              ? "Servidor indisponível, mesmo com conexão no aparelho. Guarde o rascunho e tente novamente depois."
              : "Conferindo o acesso ao servidor…"
          : "Sem conexão. Guarde o rascunho protegido; não tente salvar no CRM até a conexão voltar."}{" "}
        {pronto ? "Área offline preparada neste navegador." : "Abra conectado para preparar a área offline."}
      </p>
      <button type="button" disabled={!online || servidor === "conferindo"} onClick={() => conferirConexao.current()}>
        {online && servidor === "conferindo" ? "Verificando conexão…" : "Verificar conexão novamente"}
      </button>
      {!instalado && (
        <>
          {pedido && (
            <button
              type="button"
              disabled={instalando}
              onClick={async () => {
                if (instalacaoEmCurso.current) return;
                instalacaoEmCurso.current = true;
                setInstalando(true);
                try {
                  await pedido.prompt();
                  const escolha = await pedido.userChoice;
                  setAviso(
                    escolha.outcome === "accepted"
                      ? "Instalação solicitada."
                      : "Você pode instalar depois pelo menu do navegador.",
                  );
                } catch {
                  setAviso(
                    "Não foi possível iniciar a instalação. Abra as instruções de instalação para continuar pelo menu do navegador.",
                  );
                } finally {
                  setPedido(null);
                  setInstalando(false);
                  instalacaoEmCurso.current = false;
                }
              }}
            >
              {instalando ? "Aguardando instalação…" : "Instalar aplicativo Casa Nova"}
            </button>
          )}
          <details>
            <summary>Como instalar no iPad, iPhone e Android</summary>
            <p>
              No iPad/iPhone, abra este endereço no Safari, toque em Compartilhar e em Adicionar à Tela de Início;
              mantenha Abrir como App quando disponível. No Android, abra no Chrome e use Instalar aplicativo ou
              Adicionar à tela inicial no menu. Se estiver dentro do WhatsApp, abra primeiro no navegador.
            </p>
            <p>
              Depois de instalar, entre novamente pelo ícone. A sessão do navegador pode ser separada da sessão do
              aplicativo.
            </p>
          </details>
        </>
      )}
      {aviso && <p role="status">{aviso}</p>}
      {campoDisponivel && <a href="/campo-offline.html">Área de campo sem internet</a>}
      <p className="pwa-limite">
        Na área de campo, prepare a leitura local e edite rascunhos protegidos por senha. Conecte-se para revisar no
        CRM, enviar os originais e conferir documentos.
      </p>
    </Estrutura>
  );
}
