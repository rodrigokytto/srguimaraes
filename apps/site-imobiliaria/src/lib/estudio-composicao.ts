import { cronogramaCenas } from "@plataforma/api/estudio-tempos";
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import type { SitePublico } from "./api";
import { arquivoEstudio, type Projeto } from "./estudio";
import { formatarContato, type PadraoFilme, parametrosEntrega } from "./estudio-padrao";

const dimensoes = { vertical: [1080, 1920], quadrado: [1080, 1080], horizontal: [1920, 1080] } as const;
const configAudio: AudioEncoderConfig = { codec: "mp4a.40.2", sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
export async function verificarExportacao(formato: Projeto["formato"], padrao: PadraoFilme = "livre") {
  if (typeof VideoEncoder === "undefined" || typeof AudioEncoder === "undefined")
    throw Error(
      "Este navegador não oferece exportação Full HD com áudio. Abra o estúdio no Chrome ou Edge atualizado em um computador compatível.",
    );
  const [width, height] = dimensoes[formato];
  const video: VideoEncoderConfig = {
    codec: "avc1.640033",
    width,
    height,
    bitrate: parametrosEntrega(padrao).bitrate,
    framerate: 30,
    avc: { format: "avc" },
  };
  const [v, a] = await Promise.all([
    VideoEncoder.isConfigSupported(video),
    AudioEncoder.isConfigSupported(configAudio),
  ]);
  if (!v.supported || !a.supported)
    throw Error(
      "A exportação MP4 com H.264 e AAC não está disponível neste dispositivo. Use Chrome ou Edge em um computador com estes codecs habilitados.",
    );
  return video;
}
async function prepararAudio(p: Projeto) {
  const hz = 48000,
    contexto = new OfflineAudioContext(2, p.duracao * hz, hz);
  const compressor = contexto.createDynamicsCompressor();
  compressor.threshold.value = -5;
  compressor.knee.value = 6;
  compressor.ratio.value = 12;
  compressor.connect(contexto.destination);
  const musica = contexto.createGain();
  musica.gain.value = p.volumeMusica;
  musica.gain.setValueAtTime(0, 0);
  musica.gain.linearRampToValueAtTime(p.volumeMusica, 1);
  musica.gain.setValueAtTime(p.volumeMusica, Math.max(1, p.duracao - 2));
  musica.gain.linearRampToValueAtTime(0, p.duracao);
  musica.connect(compressor);
  if (p.trilha === "original") {
    const b = contexto.createBuffer(2, p.duracao * hz, hz),
      acordes = [
        [130.813, 164.814, 195.998],
        [110, 130.813, 164.814],
        [87.307, 110, 130.813],
        [97.999, 123.471, 146.832],
      ];
    for (let canal = 0; canal < 2; canal++) {
      const d = b.getChannelData(canal);
      for (let i = 0; i < d.length; i++) {
        const t = i / hz,
          a = acordes[Math.floor(t / 4) % 4]!,
          fase = t % 4;
        const envelope = Math.min(1, fase / 0.35, (4 - fase) / 0.5);
        const pad =
          a.reduce(
            (v, f) => v + Math.sin(2 * Math.PI * f * t + canal * 0.1) + 0.15 * Math.sin(4 * Math.PI * f * t),
            0,
          ) / 4;
        const toque = Math.exp(-(t % 0.75) * 12) * Math.sin(2 * Math.PI * a[2]! * 4 * t) * 0.15;
        d[i] = (pad * 0.5 + toque) * envelope;
      }
    }
    const fonte = contexto.createBufferSource();
    fonte.buffer = b;
    fonte.connect(musica);
    fonte.start();
  }
  if (p.trilha === "arquivo" && p.musicaId) {
    const b = await contexto.decodeAudioData(
      await (await arquivoEstudio(p.id, `arquivos/${p.musicaId}`)).arrayBuffer(),
    );
    const fonte = contexto.createBufferSource();
    fonte.buffer = b;
    fonte.loop = true;
    fonte.connect(musica);
    fonte.start();
  }
  if (p.vozId) {
    const b = await contexto.decodeAudioData(await (await arquivoEstudio(p.id, `arquivos/${p.vozId}`)).arrayBuffer());
    if (b.duration > p.duracao)
      throw Error(
        `A narração tem ${Math.ceil(b.duration)}s e excede a duração do filme. Aumente a duração ou envie uma locução mais curta.`,
      );
    const fonte = contexto.createBufferSource(),
      ganho = contexto.createGain();
    fonte.buffer = b;
    let pico = 0;
    for (let c = 0; c < b.numberOfChannels; c++)
      for (const n of b.getChannelData(c)) pico = Math.max(pico, Math.abs(n));
    ganho.gain.value = Math.min(4, 0.85 / Math.max(0.05, pico));
    fonte.connect(ganho);
    ganho.connect(compressor);
    fonte.start(0);
    musica.gain.cancelScheduledValues(0);
    musica.gain.setValueAtTime(p.volumeMusica * 0.4, 0);
    musica.gain.setValueAtTime(p.volumeMusica * 0.4, Math.min(b.duration, p.duracao - 2));
    musica.gain.linearRampToValueAtTime(p.volumeMusica, Math.min(b.duration + 0.5, p.duracao - 1));
    musica.gain.linearRampToValueAtTime(0, p.duracao);
  }
  return contexto.startRendering();
}
function esperarEvento(alvo: HTMLVideoElement, nome: "loadeddata" | "seeked") {
  return new Promise<void>((ok, erro) => {
    const limpar = () => {
      clearTimeout(timer);
      alvo.removeEventListener(nome, pronto);
      alvo.removeEventListener("error", falha);
    };
    const pronto = () => {
        limpar();
        ok();
      },
      falha = () => {
        limpar();
        erro(Error("Não foi possível decodificar um dos clipes. Converta-o para MP4 H.264 antes de importar."));
      };
    const timer = setTimeout(falha, 15000);
    alvo.addEventListener(nome, pronto, { once: true });
    alvo.addEventListener("error", falha, { once: true });
  });
}

export function extrairBadgeFidedigna(
  cenaItem: Projeto["cenas"][number],
  indiceCena: number,
  projeto: Projeto,
  siteObj: SitePublico,
): string {
  if (cenaItem.legenda && cenaItem.legenda.trim().length > 0 && cenaItem.legenda.trim().length <= 42) {
    return cenaItem.legenda.trim().toUpperCase();
  }
  const ativoCena = projeto.ativos.find((a) => a.id === cenaItem.ativoId);
  if (ativoCena?.nome) {
    const n = ativoCena.nome.toLowerCase();
    if (n.includes("fachada") || n.includes("frontal")) return "FACHADA PRINCIPAL";
    if (n.includes("living") || n.includes("sala")) return "LIVING & ÁREA SOCIAL";
    if (n.includes("gourmet") || n.includes("churrasqueira")) return "ESPAÇO GOURMET";
    if (n.includes("piscina") || n.includes("deck") || n.includes("lazer")) return "PISCINA & LAZER PRIVATIVO";
    if (n.includes("suite") || n.includes("quarto") || n.includes("dormitorio")) return "SUÍTE & ÁREA ÍNTIMA";
    if (n.includes("cozinha") || n.includes("bancada")) return "COZINHA PLANEJADA";
    if (n.includes("banheiro") || n.includes("lavabo")) return "BANHEIRO & ACABAMENTOS";
    if (n.includes("obra") || n.includes("fundacao") || n.includes("canteiro")) return "CANTEIRO DE OBRAS & FUNDAÇÃO";
    if (n.includes("laje") || n.includes("armacao") || n.includes("concreto") || n.includes("estrutura"))
      return "ESTRUTURA & CONCRETAGEM";
    if (n.includes("alvenaria") || n.includes("parede")) return "ALVENARIA & INSTALAÇÕES";
    if (n.includes("planta") || n.includes("cad") || n.includes("bim") || n.includes("ifc"))
      return "PROJETO EXECUTIVO BIM";
    if (n.includes("noite") || n.includes("noturn") || n.includes("sunset") || n.includes("entardecer"))
      return "ILUMINAÇÃO CÊNICA NOTURNA";
  }
  const confirmadosValidos = (projeto.confirmados ?? []).filter(Boolean);
  if (confirmadosValidos.length > indiceCena && confirmadosValidos[indiceCena]) {
    return confirmadosValidos[indiceCena]!.toUpperCase();
  }
  if (projeto.objetivo === "obra") {
    const badgesObra = [
      "ENGENHARIA & CANTEIRO DE OBRAS",
      "ESTRUTURA & CONTROLE TECNOLÓGICO",
      "INSTALAÇÕES & ALVENARIA",
      "ACABAMENTOS & CONFORMIDADE NBR",
      "CONTROLE DE QUALIDADE GUIMARÃES",
    ];
    return badgesObra[indiceCena % badgesObra.length]!;
  }
  const cidade = siteObj.contatos.cidade || "Tangará da Serra";
  const uf = siteObj.contatos.uf || "MT";
  const badgesGerais = [
    `• ${cidade.toUpperCase()} - ${uf.toUpperCase()}`,
    "PROJETO ARQUITETÔNICO & ENGENHARIA",
    "INTEGRAÇÃO ESPACIAL & CONFORTO",
    "PADRÃO CONSTRUTIVO EXECUTIVO",
    "SOLIDEZ QUE CONSTRÓI · GUIMARÃES",
  ];
  return badgesGerais[indiceCena % badgesGerais.length]!;
}

export async function comporFilme(
  p: Projeto,
  site: SitePublico,
  progresso: (pct: number) => void,
  signal?: AbortSignal,
) {
  const configuracao = await verificarExportacao(p.formato, p.edicao?.padrao),
    [w, h] = dimensoes[p.formato];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { alpha: false })!;
  const alvo = new ArrayBufferTarget(),
    muxer = new Muxer({
      target: alvo,
      video: { codec: "avc", width: w, height: h, frameRate: 30 },
      audio: { codec: "aac", sampleRate: 48000, numberOfChannels: 2 },
      fastStart: "in-memory",
      firstTimestampBehavior: "offset",
    });
  let falha: Error | undefined;
  const video = new VideoEncoder({
    output: (chunk, meta) => {
      try {
        muxer.addVideoChunk(chunk, meta);
      } catch (e) {
        falha = e instanceof Error ? e : Error("Falha ao montar quadros.");
      }
    },
    error: (e) => {
      falha = e;
    },
  });
  let metadadosAudio: EncodedAudioChunkMetadata | undefined;
  const audio = new AudioEncoder({
    output: (chunk, meta) => {
      if (meta?.decoderConfig) metadadosAudio = meta;
      if (chunk.timestamp < 0 || chunk.timestamp >= p.duracao * 1000000) return;
      const bytes = new Uint8Array(chunk.byteLength);
      chunk.copyTo(bytes);
      try {
        muxer.addAudioChunkRaw(
          bytes,
          chunk.type,
          chunk.timestamp,
          Math.min(chunk.duration ?? 21333, p.duracao * 1000000 - chunk.timestamp),
          metadadosAudio,
        );
      } catch (e) {
        falha = e instanceof Error ? e : Error("Falha ao montar áudio.");
      }
    },
    error: (e) => {
      falha = e;
    },
  });
  const recursos: { fechar(): void }[] = [],
    imagens = new Map<string, ImageBitmap>(),
    videos = new Map<string, HTMLVideoElement>();
  const verificar = () => {
    if (signal?.aborted) throw Error("Exportação cancelada. Seu roteiro foi preservado.");
    if (falha) throw falha;
  };
  let vigilia: WakeLockSentinel | undefined;
  let logoFinal: ImageBitmap | undefined;
  let transicaoAnterior: ImageBitmap | undefined;
  try {
    if ("wakeLock" in navigator) vigilia = await navigator.wakeLock.request("screen").catch(() => undefined);
    video.configure(configuracao);
    audio.configure(configAudio);
    async function carregarMidia(id: string) {
      if (imagens.has(id) || videos.has(id)) return;
      if (imagens.size + videos.size >= 2) {
        for (const r of recursos.splice(0)) r.fechar();
        imagens.clear();
        videos.clear();
      }
      verificar();
      const a = p.ativos.find((a) => a.id === id)!;
      const blob = await arquivoEstudio(p.id, `arquivos/${id}`);
      if (a.tipo === "imagem") {
        const img = await createImageBitmap(blob);
        imagens.set(id, img);
        recursos.push({ fechar: () => img.close() });
      } else {
        const v = document.createElement("video"),
          url = URL.createObjectURL(blob);
        v.muted = true;
        v.preload = "auto";
        v.playsInline = true;
        const pronto = esperarEvento(v, "loadeddata");
        v.src = url;
        v.load();
        await pronto;
        if (!Number.isFinite(v.duration) || v.duration <= 0) throw Error("Clipe com duração inválida.");
        videos.set(id, v);
        recursos.push({
          fechar: () => {
            v.removeAttribute("src");
            v.load();
            URL.revokeObjectURL(url);
          },
        });
      }
    }
    let logo: ImageBitmap | undefined;
    const logoUrl = site.marca.logoClaroUrl ?? site.marca.logoUrl;
    if (logoUrl) {
      const r = await fetch(logoUrl);
      if (!r.ok) throw Error("A marca não pôde ser carregada. Confira o cadastro antes de exportar.");
      const rawLogo = await createImageBitmap(await r.blob());
      const lcv = document.createElement("canvas");
      lcv.width = rawLogo.width;
      lcv.height = rawLogo.height;
      const lctx = lcv.getContext("2d");
      if (lctx) {
        lctx.drawImage(rawLogo, 0, 0);
        const imgData = lctx.getImageData(0, 0, lcv.width, lcv.height);
        const d = imgData.data;
        for (let pIdx = 0; pIdx < d.length; pIdx += 4) {
          if (d[pIdx + 3]! > 20 && d[pIdx]! + d[pIdx + 1]! + d[pIdx + 2]! < 380) {
            d[pIdx] = 255;
            d[pIdx + 1] = 255;
            d[pIdx + 2] = 255;
          }
        }
        lctx.putImageData(imgData, 0, 0);
        rawLogo.close();
        logo = await createImageBitmap(lcv);
      } else {
        logo = rawLogo;
      }
      logoFinal = logo;
    }
    await document.fonts.ready;
    const faixa = await prepararAudio(p);
    verificar();
    for (let i = 0; i < faixa.length; i += 1024) {
      verificar();
      const n = Math.min(1024, faixa.length - i),
        dados = new Float32Array(n * 2);
      dados.set(faixa.getChannelData(0).subarray(i, i + n), 0);
      dados.set(faixa.getChannelData(1).subarray(i, i + n), n);
      const frame = new AudioData({
        format: "f32-planar",
        sampleRate: 48000,
        numberOfFrames: n,
        numberOfChannels: 2,
        timestamp: Math.round((i / 48000) * 1000000),
        data: dados,
      });
      audio.encode(frame);
      frame.close();
      while (audio.encodeQueueSize > 24) {
        verificar();
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await audio.flush();
    audio.close();
    progresso(10);
    const tempos = cronogramaCenas(p);
    const isHorizontal = p.formato === "horizontal";
    const isQuadrado = p.formato === "quadrado";
    const isVertical = p.formato === "vertical";

    function texto(s: string, tamanho: number, y: number, cor = "#ffffff", largura = w * 0.84) {
      c.fillStyle = cor;
      c.textAlign = "center";
      c.font = `700 ${tamanho}px "Public Sans Variable", sans-serif`;
      const linhas: string[] = [];
      let linha = "";
      for (const palavra of s.split(/\s+/)) {
        const nova = `${linha} ${palavra}`.trim();
        if (c.measureText(nova).width > largura && linha) {
          linhas.push(linha);
          linha = palavra;
        } else linha = nova;
      }
      if (linha) linhas.push(linha);
      for (const [i, l] of linhas.slice(0, 5).entries()) c.fillText(l, w / 2, y + i * tamanho * 1.27, largura);
    }
    function textoLegenda(s: string, tamanho: number, y: number, progressoCena = 0, estilo = "padrao") {
      c.textAlign = "center";
      c.font = `800 ${tamanho}px "Public Sans Variable", sans-serif`;
      const palavras = s.split(/\s+/).filter(Boolean);
      if (!palavras.length) return;
      if (estilo === "karaoke") {
        const indicePalavraAtiva = Math.min(palavras.length - 1, Math.floor(progressoCena * palavras.length));
        const maxLarguraLinha = isHorizontal ? w * 0.62 : isQuadrado ? w * 0.8 : w * 0.82;
        const linhasPalavras: { palavra: string; idxGlobal: number }[][] = [];
        let linhaAtual: { palavra: string; idxGlobal: number }[] = [];
        for (let i = 0; i < palavras.length; i++) {
          const cand = [...linhaAtual.map((x) => x.palavra), palavras[i]!].join(" ");
          if (c.measureText(cand).width > maxLarguraLinha && linhaAtual.length > 0) {
            linhasPalavras.push(linhaAtual);
            linhaAtual = [{ palavra: palavras[i]!, idxGlobal: i }];
          } else {
            linhaAtual.push({ palavra: palavras[i]!, idxGlobal: i });
          }
        }
        if (linhaAtual.length > 0) linhasPalavras.push(linhaAtual);
        const linhasExibidas = linhasPalavras.slice(0, 3);
        const alturaLinha = tamanho * 1.32;
        const boxLargura = isHorizontal ? w * 0.66 : isQuadrado ? w * 0.84 : w * 0.88;
        const boxAltura = linhasExibidas.length * alturaLinha + tamanho * 0.75;
        const boxX = (w - boxLargura) / 2;
        const boxY = y - tamanho * 1.05;
        c.fillStyle = "rgba(10, 18, 32, 0.88)";
        c.beginPath();
        c.roundRect(boxX, boxY, boxLargura, boxAltura, w * 0.02);
        c.fill();
        c.strokeStyle = "rgba(0, 240, 255, 0.75)";
        c.lineWidth = 2;
        c.stroke();
        c.textAlign = "left";
        for (let lIdx = 0; lIdx < linhasExibidas.length; lIdx++) {
          const linha = linhasExibidas[lIdx]!;
          const textoLinha = linha.map((x) => x.palavra).join(" ");
          let posX = (w - c.measureText(textoLinha).width) / 2;
          const posY = y + lIdx * alturaLinha;
          for (const item of linha) {
            const palLargura = c.measureText(`${item.palavra} `).width;
            if (item.idxGlobal === indicePalavraAtiva) {
              c.fillStyle = "#facc15";
              c.shadowColor = "rgba(250, 204, 21, 0.65)";
              c.shadowBlur = 8;
            } else if (item.idxGlobal < indicePalavraAtiva) {
              c.fillStyle = "#ffffff";
              c.shadowBlur = 0;
            } else {
              c.fillStyle = "#cbd5e1";
              c.shadowBlur = 0;
            }
            c.fillText(item.palavra, posX, posY);
            posX += palLargura;
          }
        }
        c.shadowBlur = 0;
      } else {
        texto(s, tamanho, y, "#ffffff");
      }
    }
    for (let f = 0; f < p.duracao * 30; f++) {
      verificar();
      const t = f / 30,
        final = t >= p.duracao - 4;
      c.globalAlpha = 1;
      c.fillStyle = final ? site.marca.cores.primaria : "#15232d";
      c.fillRect(0, 0, w, h);
      if (!final) {
        const indice = Math.max(
            0,
            tempos.findIndex((v) => t >= v.inicio && t < v.fim),
          ),
          cena = p.cenas[indice]!,
          fracao = (t - tempos[indice]!.inicio) / tempos[indice]!.duracao;
        await carregarMidia(cena.ativoId);
        const img = imagens.get(cena.ativoId),
          clip = videos.get(cena.ativoId);
        if (clip) {
          const tempo = Math.max(0, Math.min(t - tempos[indice]!.inicio, clip.duration - 1 / 30));
          if (Math.abs(clip.currentTime - tempo) > 0.005) {
            const pronto = esperarEvento(clip, "seeked");
            clip.currentTime = tempo;
            await pronto;
          }
        }
        const fonte = img ?? clip!,
          iw = img?.width ?? clip!.videoWidth,
          ih = img?.height ?? clip!.videoHeight;
        const enqPreencher = cena.enquadramento === "preencher";
        const escala = enqPreencher ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
        const suave = fracao * fracao * (3 - 2 * fracao);

        let zoom = 1;
        let dx = (w - iw * escala) / 2;
        let dy = (h - ih * escala) / 2;

        if (cena.movimento === "aproximar") {
          zoom = 1 + suave * 0.085;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          dx = (w - dw) / 2;
          dy = (h - dh) / 2;
        } else if (cena.movimento === "afastar") {
          zoom = 1.085 - suave * 0.085;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          dx = (w - dw) / 2;
          dy = (h - dh) / 2;
        } else if (cena.movimento === "panorama" || cena.movimento === "panorama-direita") {
          zoom = enqPreencher ? 1.04 : 1.0;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          const alcanceX = isHorizontal ? w * 0.065 : w * 0.04;
          dx = dw > w ? (w - dw) * (1 - suave) : (w - dw) / 2 + (suave - 0.5) * alcanceX;
          dy = (h - dh) / 2;
        } else if (cena.movimento === "panorama-esquerda") {
          zoom = enqPreencher ? 1.04 : 1.0;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          const alcanceX = isHorizontal ? w * 0.065 : w * 0.04;
          dx = dw > w ? (w - dw) * suave : (w - dw) / 2 + (0.5 - suave) * alcanceX;
          dy = (h - dh) / 2;
        } else if (cena.movimento === "subir") {
          zoom = enqPreencher ? 1.04 : 1.0;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          const alcanceY = isVertical ? h * 0.055 : h * 0.04;
          dx = (w - dw) / 2;
          dy = dh > h ? (h - dh) * (1 - suave) : (h - dh) / 2 + (0.5 - suave) * alcanceY;
        } else if (cena.movimento === "descer") {
          zoom = enqPreencher ? 1.04 : 1.0;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          const alcanceY = isVertical ? h * 0.055 : h * 0.04;
          dx = (w - dw) / 2;
          dy = dh > h ? (h - dh) * suave : (h - dh) / 2 + (suave - 0.5) * alcanceY;
        } else if (cena.movimento === "paralaxe") {
          zoom = 1 + suave * 0.065;
          const dw = iw * escala * zoom;
          const dh = ih * escala * zoom;
          dx = (w - dw) / 2 + Math.sin(suave * Math.PI) * (w * (isHorizontal ? 0.016 : 0.022));
          dy = (h - dh) / 2 + Math.cos(suave * Math.PI) * (h * (isVertical ? 0.018 : 0.014));
        } else {
          zoom = 1;
          const dw = iw * escala;
          const dh = ih * escala;
          dx = (w - dw) / 2;
          dy = (h - dh) / 2;
        }

        const dw = iw * escala * zoom;
        const dh = ih * escala * zoom;

        // Fundo ambiente desfocado (Glassmorphic Ambient Background) quando não cobre 100%
        if (!enqPreencher || dw < w - 2 || dh < h - 2) {
          const escFundo = Math.max(w / iw, h / ih) * 1.15;
          const dwFundo = iw * escFundo;
          const dhFundo = ih * escFundo;
          c.save();
          c.filter = "blur(26px) brightness(0.62) saturate(1.25)";
          c.drawImage(fonte, (w - dwFundo) / 2, (h - dhFundo) / 2, dwFundo, dhFundo);
          c.restore();

          const vinhetaFundo = c.createRadialGradient(
            w / 2,
            h / 2,
            Math.min(w, h) * 0.35,
            w / 2,
            h / 2,
            Math.max(w, h) * 0.85,
          );
          vinhetaFundo.addColorStop(0, "rgba(0, 0, 0, 0.12)");
          vinhetaFundo.addColorStop(1, "rgba(0, 0, 0, 0.65)");
          c.fillStyle = vinhetaFundo;
          c.fillRect(0, 0, w, h);

          c.save();
          c.shadowColor = "rgba(0, 0, 0, 0.65)";
          c.shadowBlur = Math.round(w * 0.035);
          c.shadowOffsetY = Math.round(w * 0.015);
          c.drawImage(fonte, dx, dy, dw, dh);
          c.restore();
        } else {
          c.drawImage(fonte, dx, dy, dw, dh);
        }
        const inicioCena = t - tempos[indice]!.inicio;
        if (transicaoAnterior && inicioCena < parametrosEntrega().transicao) {
          c.globalAlpha = 1 - inicioCena / parametrosEntrega().transicao;
          c.drawImage(transicaoAnterior, 0, 0, w, h);
          const leakAlpha = Math.sin((inicioCena / parametrosEntrega().transicao) * Math.PI) * 0.28;
          const leakGrad = c.createRadialGradient(w * 0.82, h * 0.18, w * 0.05, w * 0.82, h * 0.18, w * 0.85);
          leakGrad.addColorStop(0, `rgba(255, 195, 110, ${leakAlpha})`);
          leakGrad.addColorStop(1, "rgba(255, 140, 40, 0)");
          c.globalAlpha = 1;
          c.fillStyle = leakGrad;
          c.fillRect(0, 0, w, h);
          c.globalAlpha = 1;
        }
        if ((f + 1) / 30 >= tempos[indice]!.fim) {
          transicaoAnterior?.close();
          transicaoAnterior = await createImageBitmap(canvas);
        }
        if (p.edicao?.efeitoVisual === "laser-scan" || (p.edicao?.acabamento === "cinema" && indice === 0)) {
          if (indice === 0) {
            const proxCena = p.cenas[1];
            const proxAtivo = proxCena ? p.ativos.find((a) => a.id === proxCena.ativoId) : undefined;
            if (proxCena && proxAtivo?.tipo === "imagem") {
              await carregarMidia(proxCena.ativoId);
            }
            const imgRevelada = proxCena ? imagens.get(proxCena.ativoId) : undefined;
            const progScan = Math.min(1, Math.max(0, fracao * 1.12));
            const scanY = progScan * h;
            if (imgRevelada && scanY > 2) {
              c.save();
              c.beginPath();
              c.rect(0, 0, w, scanY);
              c.clip();
              const escRev =
                cena.enquadramento === "preencher"
                  ? Math.max(w / imgRevelada.width, h / imgRevelada.height)
                  : Math.min(w / imgRevelada.width, h / imgRevelada.height);
              const dwRev = imgRevelada.width * escRev * zoom;
              const dhRev = imgRevelada.height * escRev * zoom;
              c.drawImage(imgRevelada, (w - dwRev) / 2, (h - dhRev) / 2, dwRev, dhRev);
              c.restore();
            }
            const glowAlt = h * 0.04;
            const gradScan = c.createLinearGradient(0, scanY - glowAlt, 0, scanY + glowAlt);
            gradScan.addColorStop(0, "rgba(0, 240, 255, 0)");
            gradScan.addColorStop(0.5, "rgba(0, 240, 255, 0.55)");
            gradScan.addColorStop(1, "rgba(0, 240, 255, 0)");
            c.fillStyle = gradScan;
            c.fillRect(0, scanY - glowAlt, w, glowAlt * 2);
            c.strokeStyle = "rgba(0, 240, 255, 0.95)";
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(0, scanY);
            c.lineTo(w, scanY);
            c.stroke();
            c.strokeStyle = "rgba(255, 255, 255, 0.95)";
            c.lineWidth = 2;
            c.beginPath();
            c.moveTo(0, scanY);
            c.lineTo(w, scanY);
            c.stroke();
            if (scanY > 60 && scanY < h - 120) {
              const scanTxt = `SCAN 3D BIM · ${Math.min(100, Math.round(progScan * 100))}%`;
              const scanBoxW = isHorizontal ? w * 0.18 : isQuadrado ? w * 0.24 : w * 0.28;
              const scanBoxH = isHorizontal ? 26 : 32;
              c.fillStyle = "rgba(10, 18, 32, 0.86)";
              c.beginPath();
              c.roundRect(w * 0.04, scanY - (isHorizontal ? 32 : 40), scanBoxW, scanBoxH, 8);
              c.fill();
              c.strokeStyle = "rgba(0, 240, 255, 0.85)";
              c.lineWidth = 1.5;
              c.stroke();
              c.fillStyle = "#ffffff";
              c.font = `700 ${Math.round(isHorizontal ? h * 0.022 : w * 0.018)}px "Public Sans Variable", sans-serif`;
              c.textAlign = "left";
              c.fillText(scanTxt, w * 0.055, scanY - (isHorizontal ? 14 : 18));
            }
            for (let sp = 0; sp < 14; sp++) {
              const sx = ((sp * 97 + f * 13) % (w - 40)) + 20;
              const sy = scanY - ((sp * 19 + f * 7) % 36);
              if (sy > 0 && sy < h) {
                c.fillStyle = sp % 2 === 0 ? "#ffffff" : "#00f0ff";
                c.beginPath();
                c.arc(sx, sy, sp % 3 === 0 ? 3 : 2, 0, Math.PI * 2);
                c.fill();
              }
            }
          }
        }
        if (p.edicao?.selosInfo !== false && !final) {
          const textoBadge = extrairBadgeFidedigna(cena, indice, p, site);
          const corPrimaria = site.marca.cores.primaria || "#E0531A";
          const corDestaque = site.marca.cores.destaque || "#C5A059";

          const bh = isHorizontal ? Math.round(h * 0.048) : isQuadrado ? Math.round(h * 0.05) : Math.round(w * 0.054);
          const tamFonteBadge = isHorizontal
            ? Math.round(h * 0.023)
            : isQuadrado
              ? Math.round(h * 0.023)
              : Math.round(w * 0.023);
          c.font = `700 ${tamFonteBadge}px "Public Sans Variable", sans-serif`;
          const textoMedido = c.measureText(textoBadge).width;
          const bw = Math.min(
            isHorizontal ? w * 0.46 : isQuadrado ? w * 0.7 : w * 0.84,
            Math.max(isHorizontal ? w * 0.22 : isQuadrado ? w * 0.36 : w * 0.44, textoMedido + bh * 1.5),
          );
          const bx = isHorizontal ? Math.round(w * 0.035) : Math.round(w * 0.05);
          const by = isHorizontal ? Math.round(h * 0.055) : Math.round(h * 0.06);

          c.fillStyle = "rgba(11, 25, 44, 0.88)";
          c.beginPath();
          c.roundRect(bx, by, bw, bh, bh * 0.35);
          c.fill();
          c.strokeStyle = corDestaque;
          c.lineWidth = 1.8;
          c.stroke();

          c.fillStyle = corPrimaria;
          c.beginPath();
          c.arc(bx + bh * 0.45, by + bh * 0.5, bh * 0.18, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = "#ffffff";
          c.textAlign = "left";
          c.fillText(textoBadge, bx + bh * 0.8, by + bh * 0.68, bw - bh);

          const statusTexto = site.marca.slogan || "Solidez que constrói. Confiança que realiza.";
          const sh = isHorizontal ? Math.round(h * 0.046) : isQuadrado ? Math.round(h * 0.048) : Math.round(w * 0.052);
          const tamFonteStatus = isHorizontal
            ? Math.round(h * 0.022)
            : isQuadrado
              ? Math.round(h * 0.023)
              : Math.round(w * 0.023);
          c.font = `700 ${tamFonteStatus}px "Public Sans Variable", sans-serif`;
          const statusMedido = c.measureText(statusTexto).width;
          const sw = Math.min(
            isHorizontal ? w * 0.58 : isQuadrado ? w * 0.8 : w * 0.9,
            Math.max(isHorizontal ? w * 0.32 : isQuadrado ? w * 0.5 : w * 0.65, statusMedido + sh * 2.2),
          );
          const sx = (w - sw) / 2;
          const sy = isHorizontal ? Math.round(h * 0.895) : Math.round(h * 0.885);

          c.fillStyle = "rgba(11, 25, 44, 0.90)";
          c.beginPath();
          c.roundRect(sx, sy, sw, sh, sh * 0.5);
          c.fill();
          c.strokeStyle = corPrimaria;
          c.lineWidth = 1.6;
          c.stroke();

          c.fillStyle = "#22c55e";
          c.beginPath();
          c.arc(sx + sh * 0.55, sy + sh * 0.5, sh * 0.16, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = "#f8fafc";
          c.textAlign = "center";
          c.fillText(statusTexto, w / 2 + sh * 0.25, sy + sh * 0.68, sw - sh * 1.5);
        }
        if (p.edicao?.acabamento === "cinema") {
          const vinheta = c.createRadialGradient(w / 2, h / 2, w * 0.35, w / 2, h / 2, w * 0.75);
          vinheta.addColorStop(0, "rgba(0,0,0,0)");
          vinheta.addColorStop(1, "rgba(0,0,0,0.32)");
          c.fillStyle = vinheta;
          c.fillRect(0, 0, w, h);
        }
        if (p.edicao?.legendas !== false && cena.legenda.trim()) {
          const g = c.createLinearGradient(0, isHorizontal ? h * 0.64 : h * 0.58, 0, isHorizontal ? h * 0.94 : h * 0.9);
          g.addColorStop(0, "#00000000");
          g.addColorStop(1, "#000000bb");
          c.fillStyle = g;
          c.fillRect(0, isHorizontal ? h * 0.64 : h * 0.58, w, isHorizontal ? h * 0.3 : h * 0.32);
          const duracaoCena = Math.max(0.1, tempos[indice]!.duracao);
          const progressoCena = Math.min(1, Math.max(0, (t - tempos[indice]!.inicio) / duracaoCena));
          const estilo = p.edicao?.estiloLegenda ?? (p.edicao?.padrao === "tiktok" ? "karaoke" : "padrao");
          const tamLegenda = isHorizontal
            ? Math.round(h * 0.038)
            : isQuadrado
              ? Math.round(h * 0.036)
              : Math.round(w * 0.038);
          const posLegendaY = isHorizontal ? h * 0.76 : isQuadrado ? h * 0.74 : h * 0.72;
          textoLegenda(cena.legenda, tamLegenda, posLegendaY, progressoCena, estilo);
        }
        if (p.ilustrativo) {
          const aviso = "Imagens ilustrativas do projeto";
          const tamAviso = isHorizontal ? Math.round(h * 0.022) : Math.round(w * 0.024);
          c.font = `700 ${tamAviso}px sans-serif`;
          const lw = c.measureText(aviso).width + (isHorizontal ? w * 0.03 : w * 0.04);
          const altAviso = isHorizontal ? Math.round(h * 0.038) : Math.round(w * 0.042);
          const posAvisoY = isHorizontal ? h * 0.835 : isQuadrado ? h * 0.8 : h * 0.775;
          c.fillStyle = "#00000080";
          c.beginPath();
          c.roundRect((w - lw) / 2, posAvisoY - altAviso * 0.7, lw, altAviso, altAviso * 0.28);
          c.fill();
          c.fillStyle = "#ffffff";
          c.textAlign = "center";
          c.fillText(aviso, w / 2, posAvisoY);
        }
      } else {
        // Encerramento segue as referências: marca, frase, chamada, botão e rodapé com layout adaptado por proporção
        const corPrimaria = site.marca.cores.primaria || "#E0531A";
        const corDestaque = site.marca.cores.destaque || "#C5A059";
        const telOficial = site.contatos.whatsappVendas || site.contatos.telefoneFixo || "(65) 99902-5800";
        const contato = formatarContato(telOficial);

        let hostSite = "guimaraes.kytto.com.br";
        try {
          hostSite = new URL(site.urlPublica).hostname;
        } catch {
          hostSite = site.urlPublica || "guimaraes.kytto.com.br";
        }

        if (isHorizontal) {
          // Layout Widescreen 16:9 para TV, YouTube e Telão
          texto(
            p.chamada || "Solidez que constrói. Confiança que realiza.",
            Math.round(h * 0.052),
            Math.round(h * 0.38),
            "#ffffff",
            w * 0.72,
          );
          if (contato) {
            texto(
              `Fale com a ${site.marca.nomeCurto}${site.contatos.whatsappVendas ? " no WhatsApp" : ""}`,
              Math.round(h * 0.028),
              Math.round(h * 0.52),
            );
            const btnW = Math.round(w * 0.36);
            const btnH = Math.round(h * 0.088);
            const btnX = (w - btnW) / 2;
            const btnY = Math.round(h * 0.57);
            c.fillStyle = corDestaque;
            c.beginPath();
            c.roundRect(btnX, btnY, btnW, btnH, btnH * 0.5);
            c.fill();
            texto(contato, Math.round(h * 0.048), Math.round(btnY + btnH * 0.68), corPrimaria, btnW * 0.85);
          }
          c.font = `600 ${Math.round(h * 0.024)}px "Public Sans Variable", sans-serif`;
          c.fillStyle = "#ffffff";
          c.textAlign = "center";
          c.fillText(
            `${hostSite} · Tangará da Serra - MT · ${site.marca.creci || "CREA-MT / CAU"}`,
            w / 2,
            Math.round(h * 0.82),
          );
        } else if (isQuadrado) {
          // Layout Quadrado 1:1 para Feed do Instagram e LinkedIn
          texto(
            p.chamada || "Solidez que constrói. Confiança que realiza.",
            Math.round(w * 0.044),
            Math.round(h * 0.4),
            "#ffffff",
            w * 0.8,
          );
          if (contato) {
            texto(
              `Fale com a ${site.marca.nomeCurto}${site.contatos.whatsappVendas ? " no WhatsApp" : ""}`,
              Math.round(w * 0.026),
              Math.round(h * 0.53),
            );
            const btnW = Math.round(w * 0.58);
            const btnH = Math.round(h * 0.076);
            const btnX = (w - btnW) / 2;
            const btnY = Math.round(h * 0.58);
            c.fillStyle = corDestaque;
            c.beginPath();
            c.roundRect(btnX, btnY, btnW, btnH, btnH * 0.5);
            c.fill();
            texto(contato, Math.round(w * 0.042), Math.round(btnY + btnH * 0.68), corPrimaria, btnW * 0.85);
          }
          c.font = `600 ${Math.round(w * 0.022)}px "Public Sans Variable", sans-serif`;
          c.fillStyle = "#ffffff";
          c.textAlign = "center";
          c.fillText(hostSite, w / 2, Math.round(h * 0.78));
          c.fillText(`Tangará da Serra - MT · ${site.marca.creci || "CREA-MT / CAU"}`, w / 2, Math.round(h * 0.83));
        } else {
          // Layout Vertical 9:16 para Reels, Stories e Shorts
          texto(
            p.chamada || "Solidez que constrói. Confiança que realiza.",
            Math.round(w * 0.052),
            Math.round(h * 0.45),
            "#ffffff",
            w * 0.82,
          );
          if (contato) {
            texto(
              `Fale com a ${site.marca.nomeCurto}${site.contatos.whatsappVendas ? " no WhatsApp" : ""}`,
              Math.round(w * 0.027),
              Math.round(h * 0.59),
            );
            c.fillStyle = corDestaque;
            c.beginPath();
            c.roundRect(w * 0.16, h * 0.62, w * 0.68, h * 0.062, h * 0.031);
            c.fill();
            texto(contato, Math.round(w * 0.046), Math.round(h * 0.665), corPrimaria, w * 0.6);
          }
          c.font = `600 ${Math.round(w * 0.022)}px "Public Sans Variable", sans-serif`;
          c.fillStyle = "#ffffff";
          c.textAlign = "center";
          c.fillText(hostSite, w / 2, h * 0.81);
          c.fillText("Tangará da Serra - MT", w / 2, h * 0.85);
          c.fillText(site.marca.creci || "CREA-MT / CAU", w / 2, h * 0.89);
        }

        const q = Math.min(1, (t - p.duracao + 4) / parametrosEntrega().transicao);
        if (transicaoAnterior && q < 1) {
          c.globalAlpha = 1 - q;
          c.drawImage(transicaoAnterior, 0, 0, w, h);
          c.globalAlpha = 1;
        }
      }
      if (!final) {
        const topo = c.createLinearGradient(0, 0, 0, h * 0.18);
        topo.addColorStop(0, "#00000070");
        topo.addColorStop(1, "#00000000");
        c.fillStyle = topo;
        c.fillRect(0, 0, w, h * 0.18);
      }
      if (logo) {
        if (isHorizontal) {
          const lw = final ? Math.round(w * 0.28) : Math.round(w * 0.14);
          const lh = (logo.height / logo.width) * lw;
          c.drawImage(
            logo,
            final ? (w - lw) / 2 : Math.round(w * 0.965 - lw),
            final ? Math.round(h * 0.16) : Math.round(h * 0.055),
            lw,
            lh,
          );
        } else if (isQuadrado) {
          const lw = final ? Math.round(w * 0.46) : Math.round(w * 0.2);
          const lh = (logo.height / logo.width) * lw;
          c.drawImage(
            logo,
            final ? (w - lw) / 2 : Math.round(w * 0.95 - lw),
            final ? Math.round(h * 0.2) : Math.round(h * 0.055),
            lw,
            lh,
          );
        } else {
          const lw = w * (final ? 0.65 : 0.26);
          const lh = (logo.height / logo.width) * lw;
          c.drawImage(logo, final ? (w - lw) / 2 : w * 0.935 - lw, final ? h * 0.26 : h * 0.055, lw, lh);
        }
      } else if (!final) {
        const badgeLogoW = Math.max(
          isHorizontal ? w * 0.18 : isQuadrado ? w * 0.28 : w * 0.38,
          c.measureText(site.marca.nomeCurto).width + (isHorizontal ? h * 0.08 : w * 0.08),
        );
        const badgeLogoH = isHorizontal
          ? Math.round(h * 0.048)
          : isQuadrado
            ? Math.round(h * 0.05)
            : Math.round(w * 0.054);
        const badgeLogoX = (isHorizontal ? w * 0.965 : w * 0.95) - badgeLogoW;
        const badgeLogoY = isHorizontal ? Math.round(h * 0.055) : Math.round(h * 0.058);
        c.fillStyle = "rgba(11, 25, 44, 0.86)";
        c.beginPath();
        c.roundRect(badgeLogoX, badgeLogoY, badgeLogoW, badgeLogoH, 6);
        c.fill();
        c.strokeStyle = site.marca.cores.destaque || "rgba(197, 160, 89, 0.85)";
        c.lineWidth = 1.4;
        c.stroke();
        c.fillStyle = site.marca.cores.primaria || "#E0531A";
        c.beginPath();
        c.arc(badgeLogoX + badgeLogoH * 0.45, badgeLogoY + badgeLogoH * 0.5, badgeLogoH * 0.18, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.font = `800 ${Math.round(isHorizontal ? h * 0.022 : isQuadrado ? h * 0.022 : w * 0.021)}px "Public Sans Variable", sans-serif`;
        c.textAlign = "left";
        c.fillText(site.marca.nomeCurto.toUpperCase(), badgeLogoX + badgeLogoH * 0.8, badgeLogoY + badgeLogoH * 0.68);
      } else {
        texto(
          site.marca.nomeCurto,
          isHorizontal ? Math.round(h * 0.042) : Math.round(w * 0.04),
          isHorizontal ? Math.round(h * 0.24) : Math.round(h * 0.3),
        );
      }

      // Barra de progresso contínua (estilo Reels / Stories / TikTok)
      const progressoTotal = Math.min(1, Math.max(0, t / p.duracao));
      const barHeight = Math.max(3, Math.round(h * 0.005));
      c.fillStyle = "rgba(255, 255, 255, 0.22)";
      c.fillRect(0, h - barHeight, w, barHeight);
      const corBarra = site.marca.cores.destaque || "#C5A059";
      c.fillStyle = corBarra;
      c.fillRect(0, h - barHeight, w * progressoTotal, barHeight);

      if (t > p.duracao - 0.5) {
        c.fillStyle = `rgba(0,0,0,${(t - p.duracao + 0.5) * 2})`;
        c.fillRect(0, 0, w, h);
      }
      const frame = new VideoFrame(canvas, { timestamp: Math.round(t * 1000000), duration: Math.round(1000000 / 30) });
      video.encode(frame, { keyFrame: f % 60 === 0 });
      frame.close();
      while (video.encodeQueueSize > 12) {
        verificar();
        await new Promise((r) => setTimeout(r, 0));
      }
      if (f % 15 === 0) {
        progresso(10 + Math.round((f / (p.duracao * 30)) * 85));
        await new Promise((r) => setTimeout(r, 0));
      }
    }
    await video.flush();
    verificar();
    video.close();
    muxer.finalize();
    progresso(100);
    return new File([alvo.buffer], "filme.mp4", { type: "video/mp4" });
  } finally {
    if (video.state !== "closed") video.close();
    if (audio.state !== "closed") audio.close();
    for (const r of recursos) r.fechar();
    logoFinal?.close();
    transicaoAnterior?.close();
    await vigilia?.release().catch(() => {});
  }
}

export async function paginasDoProjeto(arquivo: File): Promise<File[]> {
  const pdfjs = await import("pdfjs-dist"),
    worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false });
  try {
    const doc = await tarefa.promise,
      paginas: File[] = [];
    for (let i = 1; i <= Math.min(12, doc.numPages); i++) {
      const pagina = await doc.getPage(i),
        inicial = pagina.getViewport({ scale: 1 }),
        viewport = pagina.getViewport({ scale: Math.min(2, 1800 / Math.max(inicial.width, inicial.height)) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await pagina.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
      const blob = await new Promise<Blob>((ok, erro) =>
        canvas.toBlob((b) => (b ? ok(b) : erro(Error("Falha ao preparar página do PDF."))), "image/png"),
      );
      paginas.push(new File([blob], `${arquivo.name} · página ${i}.png`, { type: "image/png" }));
      pagina.cleanup();
      canvas.width = canvas.height = 1;
    }
    return paginas;
  } finally {
    await tarefa.destroy();
  }
}
