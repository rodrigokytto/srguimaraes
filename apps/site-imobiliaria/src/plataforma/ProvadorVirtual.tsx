import { FaceLandmarker, type NormalizedLandmark } from "@mediapipe/tasks-vision";
import wasmLoaderPath from "@mediapipe/tasks-vision/vision_wasm_internal.js?url";
import wasmBinaryPath from "@mediapipe/tasks-vision/vision_wasm_internal.wasm?url";
import { Camera, CameraOff, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/*
 * Provador virtual: a câmera e o rosto ficam no aparelho. O MediaPipe Face Landmarker (Apache-2.0, código e
 * pesos) roda no navegador; nenhuma imagem, ponto do rosto ou medida é enviada ou guardada.
 * O motor (wasm) vem do próprio site; o modelo (~3,7 MB) é baixado uma vez do repositório oficial do MediaPipe.
 */

const MODELO =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const CORES: Record<string, string> = {
  preto: "#141414",
  dourado: "#c9a227",
  prata: "#b9bec4",
  tartaruga: "#7a4a26",
  azul: "#2457a6",
  vinho: "#6d1b2c",
  grafite: "#4a4f55",
  marrom: "#5b3a1e",
  transparente: "#9aa5b1",
  vermelho: "#b3261e",
  verde: "#2e6b3f",
  rosa: "#c4587a",
};

interface ArmacaoProva {
  produtoId: string;
  descricao: string;
  imagemUrl: string | null;
  formato?: string;
  cor?: string;
}

/** Desenha uma lente no formato da armação, centrada em (0,0), com largura w. */
function lente(ctx: CanvasRenderingContext2D, formato: string, w: number) {
  const h = w * 0.78;
  ctx.beginPath();
  switch (formato) {
    case "redondo":
      ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
      break;
    case "oval":
      ctx.ellipse(0, 0, w / 2, h / 2.3, 0, 0, Math.PI * 2);
      break;
    case "quadrado":
      ctx.roundRect(-w / 2, -h / 2, w, h * 0.95, w * 0.08);
      break;
    case "gatinho":
      ctx.moveTo(-w / 2, -h * 0.25);
      ctx.quadraticCurveTo(-w * 0.1, -h * 0.55, w / 2, -h * 0.5);
      ctx.quadraticCurveTo(w * 0.55, h * 0.1, w * 0.25, h * 0.4);
      ctx.quadraticCurveTo(-w * 0.2, h * 0.5, -w * 0.45, h * 0.2);
      ctx.closePath();
      break;
    case "aviador":
      ctx.moveTo(-w / 2, -h * 0.38);
      ctx.lineTo(w / 2, -h * 0.38);
      ctx.quadraticCurveTo(w * 0.5, h * 0.55, 0, h * 0.5);
      ctx.quadraticCurveTo(-w * 0.55, h * 0.45, -w / 2, -h * 0.38);
      break;
    case "hexagonal":
    case "geometrico": {
      const lados = formato === "hexagonal" ? 6 : 8;
      for (let i = 0; i < lados; i++) {
        const a = (Math.PI * 2 * i) / lados + Math.PI / lados;
        const x = (Math.cos(a) * w) / 2;
        const y = (Math.sin(a) * h) / 2;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      break;
    }
    default:
      ctx.roundRect(-w / 2, -h * 0.4, w, h * 0.8, w * 0.12);
  }
}

function desenharArmacao(
  ctx: CanvasRenderingContext2D,
  pontos: NormalizedLandmark[],
  larguraTela: number,
  alturaTela: number,
  a: ArmacaoProva,
  imagem: HTMLImageElement | null,
) {
  const p = (i: number) => ({ x: (pontos[i]?.x ?? 0) * larguraTela, y: (pontos[i]?.y ?? 0) * alturaTela });
  // 468 e 473: centro das íris; 234 e 454: laterais do rosto (têmporas).
  const olhoA = p(468);
  const olhoB = p(473);
  const ladoA = p(234);
  const ladoB = p(454);
  const largura = Math.hypot(ladoB.x - ladoA.x, ladoB.y - ladoA.y) * 1.02;
  const angulo = Math.atan2(olhoB.y - olhoA.y, olhoB.x - olhoA.x);
  const centro = { x: (olhoA.x + olhoB.x) / 2, y: (olhoA.y + olhoB.y) / 2 };
  ctx.save();
  ctx.translate(centro.x, centro.y);
  ctx.rotate(angulo);
  if (imagem?.complete && imagem.naturalWidth) {
    const alt = (largura * imagem.naturalHeight) / imagem.naturalWidth;
    ctx.drawImage(imagem, -largura / 2, -alt * 0.45, largura, alt);
    ctx.restore();
    return;
  }
  const cor = CORES[(a.cor ?? "").toLowerCase()] ?? "#1f2328";
  const distOlhos = Math.hypot(olhoB.x - olhoA.x, olhoB.y - olhoA.y);
  const wLente = largura * 0.4;
  ctx.lineWidth = Math.max(3, largura * 0.018);
  ctx.strokeStyle = cor;
  ctx.fillStyle = "rgba(180, 210, 230, 0.12)";
  for (const lado of [-1, 1]) {
    ctx.save();
    ctx.translate((lado * distOlhos) / 2, 0);
    if (a.formato === "gatinho" && lado === -1) ctx.scale(-1, 1);
    lente(ctx, a.formato ?? "retangular", wLente);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Ponte e hastes.
  ctx.beginPath();
  ctx.moveTo(-distOlhos / 2 + wLente / 2, -wLente * 0.12);
  ctx.quadraticCurveTo(0, -wLente * 0.28, distOlhos / 2 - wLente / 2, -wLente * 0.12);
  ctx.moveTo(-largura / 2, -wLente * 0.22);
  ctx.lineTo(-distOlhos / 2 - wLente / 2, -wLente * 0.2);
  ctx.moveTo(largura / 2, -wLente * 0.22);
  ctx.lineTo(distOlhos / 2 + wLente / 2, -wLente * 0.2);
  ctx.stroke();
  ctx.restore();
}

export default function ProvadorVirtual({ armacoes }: { armacoes: ArmacaoProva[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [ligado, setLigado] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [erro, setErro] = useState("");
  const [indice, setIndice] = useState(0);
  const [rosto, setRosto] = useState(false);
  const atual = armacoes[indice];
  const atualRef = useRef(atual);
  atualRef.current = atual;
  const imagens = useRef(new Map<string, HTMLImageElement>());

  useEffect(() => {
    if (!ligado) return;
    let parar = false;
    let fluxo: MediaStream | null = null;
    let marcador: FaceLandmarker | null = null;
    let quadro = 0;
    (async () => {
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: 640, height: 480 },
          audio: false,
        });
        if (parar || !video.current) return;
        video.current.srcObject = fluxo;
        await video.current.play();
        marcador = await FaceLandmarker.createFromOptions(
          { wasmLoaderPath, wasmBinaryPath },
          { baseOptions: { modelAssetPath: MODELO, delegate: "GPU" }, runningMode: "VIDEO", numFaces: 1 },
        );
        const passo = () => {
          if (parar || !video.current || !tela.current || !marcador) return;
          const v = video.current;
          const c = tela.current;
          const ctx = c.getContext("2d");
          if (ctx && v.videoWidth) {
            c.width = v.videoWidth;
            c.height = v.videoHeight;
            ctx.save();
            ctx.translate(c.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(v, 0, 0, c.width, c.height);
            const r = marcador.detectForVideo(v, performance.now());
            const pontos = r.faceLandmarks[0];
            setRosto(!!pontos);
            const a = atualRef.current;
            if (pontos && a) {
              let img: HTMLImageElement | null = null;
              if (a.imagemUrl) {
                img = imagens.current.get(a.imagemUrl) ?? null;
                if (!img) {
                  img = new Image();
                  img.crossOrigin = "anonymous";
                  img.src = a.imagemUrl;
                  imagens.current.set(a.imagemUrl, img);
                }
              }
              desenharArmacao(ctx, pontos, c.width, c.height, a, img);
            }
            ctx.restore();
          }
          quadro = requestAnimationFrame(passo);
        };
        passo();
      } catch (e) {
        setErro(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "A câmera não foi liberada. Libere nas permissões do navegador para usar o provador."
            : "Não consegui abrir o provador neste aparelho. Tente outro navegador ou aparelho.",
        );
        setLigado(false);
      }
    })();
    return () => {
      parar = true;
      cancelAnimationFrame(quadro);
      for (const t of fluxo?.getTracks() ?? []) t.stop();
      marcador?.close();
    };
  }, [ligado]);

  return (
    <div className="otica-provador">
      <p className="grupo-aviso otica-saude" role="note">
        <ShieldCheck size={16} aria-hidden="true" /> O provador usa a câmera só neste aparelho: nenhuma imagem ou medida
        do rosto é enviada ou guardada. É uma prévia de estilo; tamanho e medidas são conferidos na loja.
      </p>
      {!ligado ? (
        <div className="grupo-acoes">
          <label className="otica-marcar">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} /> O cliente concorda
            em usar a câmera para experimentar as armações
          </label>
          <button
            type="button"
            className="plat-botao"
            disabled={!aceite || armacoes.length === 0}
            onClick={() => setLigado(true)}
          >
            <Camera aria-hidden="true" /> Ligar câmera
          </button>
        </div>
      ) : (
        <button type="button" className="plat-botao sec" onClick={() => setLigado(false)}>
          <CameraOff aria-hidden="true" /> Desligar câmera
        </button>
      )}
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      {ligado && (
        <>
          <div className="otica-provador-tela">
            <video ref={video} playsInline muted className="so-leitor" />
            <canvas ref={tela} aria-label={`Prévia com a armação ${atual?.descricao ?? ""}`} role="img" />
            {!rosto && <span className="otica-provador-dica">Posicione o rosto de frente, com boa luz.</span>}
          </div>
          <div className="otica-provador-lista" role="listbox" aria-label="Armações para experimentar">
            {armacoes.map((a, i) => (
              <button
                key={a.produtoId}
                type="button"
                role="option"
                aria-selected={i === indice}
                onClick={() => setIndice(i)}
              >
                {a.descricao}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
