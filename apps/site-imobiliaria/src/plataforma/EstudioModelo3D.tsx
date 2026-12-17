import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { arquivoEstudio, estudio, type Projeto } from "../lib/estudio";
import { selecionarCamerasVisuais } from "../lib/estudio-padrao";

type CameraOrigem = {
  name: string;
  eye: [number, number, number];
  target: [number, number, number];
  up: [number, number, number];
  fov: number;
  parallel: boolean;
};
type Motor = {
  modeloId: string;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  cameras: CameraOrigem[];
  aplicar: (idx: number) => void;
  desenhar: () => void;
  mudarIluminacao: (
    modo: "modulacao-azul" | "glow-ciano" | "sunset-dourado" | "biofilia-verde" | "cinema-hdr" | "desativado",
  ) => void;
  alternarAutoGirar: (ativo: boolean) => void;
  componentes: number;
  materiais: number;
  limites: THREE.Box3;
};
export type ControlesModelo3D = {
  pronto: (id?: string) => boolean;
  criarSequencia: () => Promise<Projeto | undefined>;
  criarPerspectivas: () => Promise<Projeto | undefined>;
};
const EstudioModelo3D = forwardRef<
  ControlesModelo3D,
  { projeto: Projeto; atualizar: (p: Projeto) => void; bloquear: (v: boolean) => void }
>(function EstudioModelo3D(
  {
    projeto,
    atualizar,
    bloquear,
  }: {
    projeto: Projeto;
    atualizar: (p: Projeto) => void;
    bloquear: (v: boolean) => void;
  },
  ref,
) {
  const modelos = projeto.ativos.filter((a) => a.tipo === "modelo");
  const [modeloId, setModeloId] = useState(modelos.at(-1)?.id ?? ""),
    [erro, setErro] = useState(""),
    [estado, setEstado] = useState(""),
    [cameraIdx, setCameraIdx] = useState(0),
    [resumo, setResumo] = useState(""),
    [camerasSequencia, setCamerasSequencia] = useState<number[]>([]),
    [presetVfx, setPresetVfx] = useState<
      "modulacao-azul" | "glow-ciano" | "sunset-dourado" | "biofilia-verde" | "cinema-hdr" | "desativado"
    >("modulacao-azul"),
    [autoGirar, setAutoGirar] = useState(false);
  const ultimoModelo = modelos.at(-1)?.id;
  useEffect(() => {
    if (ultimoModelo) setModeloId(ultimoModelo);
  }, [ultimoModelo]);
  const local = useRef<HTMLDivElement>(null),
    motor = useRef<Motor | null>(null),
    vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);
  useEffect(() => {
    if (!modeloId || !local.current) return;
    let encerrado = false;
    const disposicoes: (() => void)[] = [];
    setEstado("Abrindo geometria e materiais do modelo…");
    setErro("");
    async function abrir() {
      const blob = await arquivoEstudio(projeto.id, `arquivos/${modeloId}`);
      const gltf = await new GLTFLoader().parseAsync(await blob.arrayBuffer(), "");
      if (encerrado || !local.current) return;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#08131e");
      scene.add(gltf.scene);
      const luzHemi = new THREE.HemisphereLight(0xa5f3fc, 0x0f172a, 2.2);
      scene.add(luzHemi);
      const luz = new THREE.DirectionalLight(0xe0f2fe, 2.8);
      luz.position.set(40, 70, 30);
      scene.add(luz);
      const luzAzulVfx = new THREE.PointLight(0x00f0ff, 4, 120);
      luzAzulVfx.position.set(0, 15, 20);
      scene.add(luzAzulVfx);
      luz.castShadow = true;
      luz.shadow.mapSize.set(2048, 2048);
      luz.shadow.camera.left = -65;
      luz.shadow.camera.right = 65;
      luz.shadow.camera.top = 65;
      luz.shadow.camera.bottom = -65;
      luz.shadow.camera.far = 250;
      luz.shadow.bias = -0.0001;
      gltf.scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.01, 10000);
      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(960, 540);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.9;
      // Reflexos procedurais, sem baixar HDR ou mudar os materiais do arquivo.
      const pmrem = new THREE.PMREMGenerator(renderer);
      const ambiente = new RoomEnvironment();
      const reflexos = pmrem.fromScene(ambiente, 0.04);
      scene.environment = reflexos.texture;
      scene.environmentIntensity = 0.55;
      ambiente.dispose();
      pmrem.dispose();
      disposicoes.push(() => reflexos.dispose());
      local.current.replaceChildren(renderer.domElement);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.05;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 1.0;
      const box = new THREE.Box3().setFromObject(gltf.scene),
        centro = box.getCenter(new THREE.Vector3()),
        tamanho = box.getSize(new THREE.Vector3()),
        diagonal = tamanho.length();
      const nivelChao = box.min.y;
      // Chão arquitetônico com sombra de contato realista
      const chaoGeo = new THREE.PlaneGeometry(diagonal * 6, diagonal * 6);
      const chaoMat = new THREE.ShadowMaterial({ opacity: 0.45 });
      const chao = new THREE.Mesh(chaoGeo, chaoMat);
      chao.rotation.x = -Math.PI / 2;
      chao.position.set(centro.x, nivelChao - 0.02, centro.z);
      chao.receiveShadow = true;
      scene.add(chao);
      // Grid arquitetônico tecnológico no solo
      const grid = new THREE.GridHelper(diagonal * 3.5, 40, 0x00f0ff, 0x1e293b);
      grid.position.set(centro.x, nivelChao - 0.03, centro.z);
      (grid.material as THREE.Material).opacity = 0.35;
      (grid.material as THREE.Material).transparent = true;
      scene.add(grid);
      // Partículas atmosféricas de luz flutuante (VFX Sparkles)
      const partCount = 180;
      const partGeo = new THREE.BufferGeometry();
      const partPos = new Float32Array(partCount * 3);
      for (let i = 0; i < partCount * 3; i += 3) {
        partPos[i] = centro.x + (Math.random() - 0.5) * diagonal * 2.5;
        partPos[i + 1] = nivelChao + Math.random() * diagonal * 1.5;
        partPos[i + 2] = centro.z + (Math.random() - 0.5) * diagonal * 2.5;
      }
      partGeo.setAttribute("position", new THREE.BufferAttribute(partPos, 3));
      const partMat = new THREE.PointsMaterial({
        size: Math.max(0.2, diagonal * 0.008),
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
      });
      const particulas = new THREE.Points(partGeo, partMat);
      scene.add(particulas);
      const origem = gltf.scene.userData.origemSketchup as
        | { cameras?: CameraOrigem[]; componentes?: number; materiais?: number }
        | undefined;
      const cameras = (origem?.cameras ?? []).filter(
        (c) => c.eye?.length === 3 && c.target?.length === 3 && [...c.eye, ...c.target, ...c.up].every(Number.isFinite),
      );
      const ponto = (v: [number, number, number]) => new THREE.Vector3(v[0] * 0.0254, v[2] * 0.0254, -v[1] * 0.0254);
      function aplicar(idx: number) {
        const fonte = cameras[idx];
        if (fonte) {
          camera.position.copy(ponto(fonte.eye));
          camera.up.set(fonte.up[0], fonte.up[2], -fonte.up[1]);
          controls.target.copy(ponto(fonte.target));
          camera.fov = Math.max(15, Math.min(100, fonte.fov));
        } else {
          camera.up.set(0, 1, 0);
          camera.position.copy(centro).add(new THREE.Vector3(diagonal * 0.6, diagonal * 0.35, diagonal * 0.6));
          controls.target.copy(centro);
          camera.fov = 45;
        }
        camera.lookAt(controls.target);
        camera.updateProjectionMatrix();
        controls.update();
        renderer.render(scene, camera);
      }
      const desenhar = () => renderer.render(scene, camera);
      controls.addEventListener("change", desenhar);
      aplicar(cameras.length ? 0 : -1);
      function mudarIluminacao(
        modo: "modulacao-azul" | "glow-ciano" | "sunset-dourado" | "biofilia-verde" | "cinema-hdr" | "desativado",
      ) {
        if (modo === "modulacao-azul") {
          scene.background = new THREE.Color("#030b14");
          luzHemi.color.setHex(0x00f0ff);
          luzHemi.groundColor.setHex(0x021d38);
          luzHemi.intensity = 3.2;
          luz.color.setHex(0x38bdf8);
          luz.intensity = 4.0;
          luzAzulVfx.visible = true;
          luzAzulVfx.color.setHex(0x00f0ff);
          partMat.color.setHex(0x00f0ff);
          partMat.size = Math.max(0.35, diagonal * 0.015);
          grid.visible = true;
        } else if (modo === "glow-ciano") {
          scene.background = new THREE.Color("#08131e");
          luzHemi.color.setHex(0xa5f3fc);
          luzHemi.groundColor.setHex(0x0f172a);
          luzHemi.intensity = 2.4;
          luz.color.setHex(0xe0f2fe);
          luz.intensity = 3.0;
          luzAzulVfx.visible = true;
          luzAzulVfx.color.setHex(0x00f0ff);
          partMat.color.setHex(0x38bdf8);
          partMat.size = Math.max(0.25, diagonal * 0.01);
          grid.visible = true;
        } else if (modo === "sunset-dourado") {
          scene.background = new THREE.Color("#1a1008");
          luzHemi.color.setHex(0xfef3c7);
          luzHemi.groundColor.setHex(0x451a03);
          luzHemi.intensity = 2.2;
          luz.color.setHex(0xfbbf24);
          luz.intensity = 3.6;
          luzAzulVfx.visible = true;
          luzAzulVfx.color.setHex(0xf59e0b);
          partMat.color.setHex(0xfcd34d);
          partMat.size = Math.max(0.25, diagonal * 0.01);
          grid.visible = true;
        } else if (modo === "biofilia-verde") {
          scene.background = new THREE.Color("#061713");
          luzHemi.color.setHex(0xa7f3d0);
          luzHemi.groundColor.setHex(0x064e3b);
          luzHemi.intensity = 2.6;
          luz.color.setHex(0x10b981);
          luz.intensity = 3.2;
          luzAzulVfx.visible = true;
          luzAzulVfx.color.setHex(0x34d399);
          partMat.color.setHex(0x6ee7b7);
          partMat.size = Math.max(0.25, diagonal * 0.01);
          grid.visible = true;
        } else if (modo === "cinema-hdr") {
          scene.background = new THREE.Color("#020617");
          luzHemi.color.setHex(0xffffff);
          luzHemi.groundColor.setHex(0x000000);
          luzHemi.intensity = 1.8;
          luz.color.setHex(0xffffff);
          luz.intensity = 4.2;
          luzAzulVfx.visible = true;
          luzAzulVfx.color.setHex(0x38bdf8);
          partMat.color.setHex(0xffffff);
          partMat.size = Math.max(0.2, diagonal * 0.008);
          grid.visible = false;
        } else {
          scene.background = new THREE.Color("#e9eef0");
          luzHemi.color.setHex(0xffffff);
          luzHemi.groundColor.setHex(0xa2a4a0);
          luzHemi.intensity = 2.5;
          luz.color.setHex(0xfff2dc);
          luz.intensity = 3.0;
          luzAzulVfx.visible = false;
          partMat.color.setHex(0x94a3b8);
          grid.visible = true;
        }
        renderer.render(scene, camera);
      }
      function alternarAutoGirar(ativo: boolean) {
        controls.autoRotate = ativo;
      }
      let rafId = 0;
      function animar() {
        if (encerrado) return;
        rafId = requestAnimationFrame(animar);
        controls.update();
        particulas.rotation.y += 0.0006;
        renderer.render(scene, camera);
      }
      animar();
      disposicoes.push(() => cancelAnimationFrame(rafId));
      disposicoes.push(() => {
        chaoGeo.dispose();
        chaoMat.dispose();
        grid.dispose();
        partGeo.dispose();
        partMat.dispose();
      });
      motor.current = {
        modeloId,
        renderer,
        scene,
        camera,
        controls,
        cameras,
        aplicar,
        desenhar,
        mudarIluminacao,
        alternarAutoGirar,
        componentes: origem?.componentes ?? 0,
        materiais: origem?.materiais ?? 0,
        limites: box,
      };
      setResumo(
        `${origem?.componentes ?? gltf.scene.children.length} componentes · ${origem?.materiais ?? 0} materiais · ${cameras.length} câmeras do arquivo`,
      );
      setCameraIdx(0);
      setCamerasSequencia(selecionarCamerasVisuais(cameras));
      setEstado("");
      disposicoes.push(() => {
        controls.dispose();
        renderer.dispose();
        gltf.scene.traverse((o) => {
          if (o instanceof THREE.Mesh) {
            o.geometry.dispose();
            for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
              for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
              m.dispose();
            }
          }
        });
        renderer.domElement.remove();
      });
    }
    abrir().catch((e) => {
      if (!encerrado) {
        setErro(e instanceof Error ? e.message : "Não foi possível abrir o modelo.");
        setEstado("");
      }
    });
    return () => {
      encerrado = true;
      motor.current = null;
      for (const d of disposicoes) d();
    };
  }, [modeloId, projeto.id]);
  async function importar(arquivo: File) {
    const p = await estudio<Projeto>(`/projetos/${projeto.id}/arquivos`, "POST", undefined, { arquivo });
    atualizar(p);
    return p;
  }
  async function capturar() {
    const m = motor.current;
    if (!m) return;
    bloquear(true);
    setEstado("Salvando vista do modelo…");
    setErro("");
    try {
      m.renderer.setSize(1920, 1080, false);
      m.camera.aspect = 16 / 9;
      m.camera.updateProjectionMatrix();
      m.desenhar();
      const b = await new Promise<Blob>((ok, falha) =>
        m.renderer.domElement.toBlob((b) => (b ? ok(b) : falha(Error("Falha ao capturar vista."))), "image/png"),
      );
      await importar(
        new File([b], `Vista 3D · ${m.cameras[cameraIdx]?.name ?? "câmera livre"}.png`, { type: "image/png" }),
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao capturar.");
    } finally {
      m.renderer.setSize(960, 540, false);
      m.desenhar();
      setEstado("");
      bloquear(false);
    }
  }
  async function perspectivas() {
    const m = motor.current;
    if (!m) return;
    bloquear(true);
    m.controls.enabled = false;
    let atual = projeto;
    const ids: string[] = [];
    try {
      const escolhidas = camerasSequencia.length ? camerasSequencia.slice(0, 3) : [-1];
      for (const [i, idx] of escolhidas.entries()) {
        setEstado(`Salvando perspectiva ${i + 1}/${escolhidas.length} para a GPU…`);
        m.aplicar(idx);
        const [w, h] =
          projeto.formato === "vertical" ? [1152, 2048] : projeto.formato === "quadrado" ? [1536, 1536] : [2048, 1152];
        m.renderer.setSize(w!, h!, false);
        m.camera.aspect = w! / h!;
        m.camera.updateProjectionMatrix();
        m.desenhar();
        const blob = await new Promise<Blob>((ok, erro) =>
          m.renderer.domElement.toBlob((b) => (b ? ok(b) : erro(Error("Falha ao capturar perspectiva."))), "image/png"),
        );
        const antes = new Set(atual.ativos.map((a) => a.id));
        atual = await importar(
          new File([blob], `Perspectiva do modelo · ${m.cameras[idx]?.name ?? "vista geral"}.png`, {
            type: "image/png",
          }),
        );
        ids.push(...atual.ativos.filter((a) => !antes.has(a.id) && a.tipo === "imagem").map((a) => a.id));
      }
      const salvo = await estudio<Projeto>(`/projetos/${projeto.id}`, "PUT", {
        ...atual,
        edicao: projeto.edicao,
        cenas: atual.cenas.filter((c) => ids.includes(c.ativoId)),
      });
      atualizar(salvo);
      return salvo;
    } finally {
      m.renderer.setSize(960, 540, false);
      m.camera.aspect = 16 / 9;
      m.aplicar(cameraIdx);
      m.controls.enabled = true;
      setEstado("");
      bloquear(false);
    }
  }
  async function clipe(
    m: Motor,
    indice: number,
    segundos: number,
    progresso: (pct: number) => void,
    construcao = false,
  ) {
    const { VideoEncoder, VideoFrame } = window;
    if (!VideoEncoder)
      throw Error(
        "Este dispositivo não oferece codificação de vídeo. Capture vistas ou utilize Chrome/Edge compatível.",
      );
    const cfg: VideoEncoderConfig = {
      codec: "avc1.640033",
      width: projeto.formato === "vertical" ? 1080 : projeto.formato === "quadrado" ? 1080 : 1920,
      height: projeto.formato === "vertical" ? 1920 : 1080,
      bitrate: Math.min(9000000, Math.floor((38 * 1024 * 1024 * 8) / segundos)),
      framerate: 30,
      avc: { format: "avc" },
    };
    if (!(await VideoEncoder.isConfigSupported(cfg)).supported) throw Error("Codificação H.264 Full HD indisponível.");
    const alvo = new ArrayBufferTarget(),
      mux = new Muxer({
        target: alvo,
        video: { codec: "avc", width: cfg.width, height: cfg.height, frameRate: 30 },
        fastStart: "in-memory",
        firstTimestampBehavior: "offset",
      });
    let erro: Error | undefined;
    const encoder = new VideoEncoder({
      output: (c, meta) => {
        try {
          mux.addVideoChunk(c, meta);
        } catch (e) {
          erro = e as Error;
        }
      },
      error: (e) => {
        erro = e;
      },
    });
    try {
      encoder.configure(cfg);
      m.aplicar(indice);
      const inicio = m.camera.position.clone();
      const alvoCamera = m.controls.target.clone();
      const planoObra = new THREE.Plane(new THREE.Vector3(0, -1, 0), m.limites.min.y);
      const alturaModelo = Math.max(0.01, m.limites.max.y - m.limites.min.y);
      if (indice < -1) {
        const centroModelo = m.limites.getCenter(new THREE.Vector3());
        const angulo =
          ((-indice - 2) * Math.PI * 2) /
          Math.max(3, Math.ceil((projeto.duracao - 4) / 8) - Number(projeto.objetivo !== "imovel"));
        const raio = m.limites.getSize(new THREE.Vector3()).length() * 0.8;
        inicio.copy(centroModelo).add(new THREE.Vector3(Math.cos(angulo) * raio, raio * 0.45, Math.sin(angulo) * raio));
        alvoCamera.copy(centroModelo);
      }
      const lateral = new THREE.Vector3()
        .crossVectors(alvoCamera.clone().sub(inicio).normalize(), m.camera.up)
        .normalize();
      const distancia = inicio.distanceTo(alvoCamera);
      m.renderer.clippingPlanes = construcao ? [planoObra] : [];
      m.renderer.setSize(cfg.width, cfg.height, false);
      m.camera.aspect = cfg.width / cfg.height;
      const frames = Math.round(segundos * 30);
      for (let i = 0; i < frames; i++) {
        if (!vivo.current) throw Error("Composição interrompida.");
        if (erro) throw erro;
        const q = i / Math.max(1, frames - 1);
        const suave = q * q * (3 - 2 * q);
        m.camera.position.copy(inicio).addScaledVector(lateral, construcao ? 0 : distancia * 0.08 * suave);
        m.camera.lookAt(alvoCamera);
        planoObra.constant = m.limites.min.y + alturaModelo * Math.min(1.01, suave * 1.2 + 0.015);
        m.camera.updateProjectionMatrix();
        m.desenhar();
        const frame = new VideoFrame(m.renderer.domElement, {
          timestamp: Math.round((i / 30) * 1000000),
          duration: Math.round(1000000 / 30),
        });
        encoder.encode(frame, { keyFrame: i % 60 === 0 });
        frame.close();
        while (encoder.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
        if (i % 8 === 0) {
          progresso(Math.round((i / frames) * 100));
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      await encoder.flush();
      if (erro) throw erro;
      mux.finalize();
      return new File([alvo.buffer], `Modelo 3D · ${m.cameras[indice]?.name ?? "vista geral"}.mp4`, {
        type: "video/mp4",
      });
    } finally {
      encoder.close();
      m.renderer.clippingPlanes = [];
      m.renderer.setSize(960, 540, false);
      m.camera.aspect = 16 / 9;
      m.aplicar(indice);
    }
  }
  async function sequencia() {
    const m = motor.current;
    if (!m) return;
    setErro("");
    bloquear(true);
    m.controls.enabled = false;
    try {
      const construir = projeto.objetivo !== "imovel";
      const minimoVistas = Math.max(3, Math.ceil((projeto.duracao - 4) / 8) - Number(construir));
      const vistas = camerasSequencia.slice(0, Math.max(5, minimoVistas));
      const faltantes = Math.max(0, minimoVistas - vistas.length);
      vistas.push(...Array.from({ length: faltantes }, (_, i) => -2 - i));
      const escolhidas = construir ? [vistas[0]!, ...vistas] : vistas;
      const quantidade = escolhidas.length,
        ids: string[] = [];
      let atual = projeto;
      for (let i = 0; i < quantidade; i++) {
        const arquivo = await clipe(
          m,
          escolhidas[i]!,
          (projeto.duracao - 4) / quantidade,
          (pct) => setEstado(`Criando clipe 3D ${i + 1}/${quantidade} · ${pct}%`),
          construir && i === 0,
        );
        const antes = new Set(atual.ativos.map((a) => a.id));
        atual = await importar(arquivo);
        ids.push(...atual.ativos.filter((a) => !antes.has(a.id) && a.tipo === "video").map((a) => a.id));
      }
      const cenas = atual.cenas
        .filter((c) => ids.includes(c.ativoId))
        .map((c, i) => ({
          ...c,
          legenda: construir && i === 0 ? "Simulação ilustrativa da construção." : "Explore os espaços do modelo.",
          movimento: "fixo" as const,
          enquadramento: "inteiro" as const,
        }));
      const salvo = await estudio<Projeto>(`/projetos/${projeto.id}`, "PUT", {
        ...atual,
        duracao: projeto.duracao,
        cenas,
        ilustrativo: true,
        narracao: "Conheça este projeto e explore os espaços do modelo. Fale com a nossa equipe para saber mais.",
      });
      atualizar(salvo);
      setEstado("Sequência do documento pronta. Revise e clique em Exportar filme para aplicar marca e áudio.");
      return salvo;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao criar clipes do modelo.");
      setEstado("");
    } finally {
      m.controls.enabled = true;
      bloquear(false);
    }
  }
  useImperativeHandle(ref, () => ({
    pronto: (id?: string) => !!motor.current && motor.current.modeloId === (id ?? modeloId),
    criarSequencia: sequencia,
    criarPerspectivas: perspectivas,
  }));
  const trabalhando = estado.startsWith("Criando") || estado.startsWith("Salvando") || estado.startsWith("Abrindo");
  return (
    <section className="ev-card">
      <h2>Modelo 3D do seu documento</h2>
      <p className="ev-muted">
        Use a geometria, os materiais e as câmeras do documento para criar cenas sem consumir créditos de IA.
      </p>
      <label>
        Modelo convertido
        <select disabled={trabalhando} value={modeloId} onChange={(e) => setModeloId(e.target.value)}>
          {modelos.map((m) => (
            <option value={m.id} key={m.id}>
              {m.nome}
            </option>
          ))}
        </select>
      </label>
      {/* BARRA DE EFEITOS ESPECIAIS & ILUMINAÇÃO REALISTA */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "10px",
          background: "#0b1322",
          padding: "10px 14px",
          borderRadius: "8px",
          border: "1px solid #1e293b",
        }}
      >
        <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", color: "#00f0ff", fontWeight: 800 }}>
            ✨ Efeitos 3D Guimarães Construtora:
          </span>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("modulacao-azul");
              motor.current?.mudarIluminacao("modulacao-azul");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "modulacao-azul" ? "1.5px solid #00f0ff" : "1px solid #334155",
              background: presetVfx === "modulacao-azul" ? "rgba(0, 240, 255, 0.3)" : "#0f172a",
              color: presetVfx === "modulacao-azul" ? "#00f0ff" : "#cbd5e1",
              cursor: "pointer",
            }}
          >
            🏗️ 1. Modulação & Laser Scan Azul
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("glow-ciano");
              motor.current?.mudarIluminacao("glow-ciano");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "glow-ciano" ? "1.5px solid #00f0ff" : "1px solid #334155",
              background: presetVfx === "glow-ciano" ? "rgba(0, 240, 255, 0.25)" : "transparent",
              color: presetVfx === "glow-ciano" ? "#00f0ff" : "#94a3b8",
              cursor: "pointer",
            }}
          >
            💎 2. Glow Ciano & Partículas
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("sunset-dourado");
              motor.current?.mudarIluminacao("sunset-dourado");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "sunset-dourado" ? "1.5px solid #f59e0b" : "1px solid #334155",
              background: presetVfx === "sunset-dourado" ? "rgba(245, 158, 11, 0.25)" : "transparent",
              color: presetVfx === "sunset-dourado" ? "#f59e0b" : "#94a3b8",
              cursor: "pointer",
            }}
          >
            🌅 3. Crepúsculo Dourado & Sunset
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("biofilia-verde");
              motor.current?.mudarIluminacao("biofilia-verde");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "biofilia-verde" ? "1.5px solid #10b981" : "1px solid #334155",
              background: presetVfx === "biofilia-verde" ? "rgba(16, 185, 129, 0.25)" : "transparent",
              color: presetVfx === "biofilia-verde" ? "#34d399" : "#94a3b8",
              cursor: "pointer",
            }}
          >
            🌿 4. Biofilia & Paisagismo
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("cinema-hdr");
              motor.current?.mudarIluminacao("cinema-hdr");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "cinema-hdr" ? "1.5px solid #38bdf8" : "1px solid #334155",
              background: presetVfx === "cinema-hdr" ? "rgba(56, 189, 248, 0.25)" : "transparent",
              color: presetVfx === "cinema-hdr" ? "#38bdf8" : "#94a3b8",
              cursor: "pointer",
            }}
          >
            🎬 5. Cinema Nobre Black Edition
          </button>
          <button
            type="button"
            onClick={() => {
              setPresetVfx("desativado");
              motor.current?.mudarIluminacao("desativado");
            }}
            style={{
              padding: "4px 10px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: presetVfx === "desativado" ? "1.5px solid #94a3b8" : "1px solid #334155",
              background: presetVfx === "desativado" ? "rgba(148, 163, 184, 0.2)" : "transparent",
              color: presetVfx === "desativado" ? "#f1f5f9" : "#64748b",
              cursor: "pointer",
            }}
          >
            ✕ Desativado (Original Natural)
          </button>
        </div>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => {
              const novo = !autoGirar;
              setAutoGirar(novo);
              motor.current?.alternarAutoGirar(novo);
            }}
            style={{
              padding: "4px 12px",
              fontSize: "11px",
              fontWeight: 700,
              borderRadius: "4px",
              border: autoGirar ? "1px solid #00f0ff" : "1px solid #475569",
              background: autoGirar ? "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)" : "transparent",
              color: autoGirar ? "#ffffff" : "#94a3b8",
              cursor: "pointer",
            }}
          >
            {autoGirar ? "⏸ Pausar Tour 360°" : "▶ Tour 360° Contínuo"}
          </button>
        </div>
      </div>
      <div ref={local} className="ev-modelo-canvas" role="img" aria-label="Visualização tridimensional do projeto" />
      <p>{resumo}</p>
      <label>
        Câmera do documento
        <select
          disabled={trabalhando}
          value={cameraIdx}
          onChange={(e) => {
            const i = Number(e.target.value);
            setCameraIdx(i);
            motor.current?.aplicar(i);
          }}
        >
          <option value={-1}>Vista geral</option>
          {motor.current?.cameras.map((c, i) => (
            <option key={`${c.name}-${c.eye.join(",")}`} value={i}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <div className="ev-fields">
        {motor.current?.cameras.map((c, i) => (
          <label className="ev-check" key={`${c.name}-${c.eye.join(",")}`}>
            <input
              type="checkbox"
              disabled={trabalhando || (!camerasSequencia.includes(i) && camerasSequencia.length >= 3)}
              checked={camerasSequencia.includes(i)}
              onChange={(e) => setCamerasSequencia((v) => (e.target.checked ? [...v, i] : v.filter((n) => n !== i)))}
            />
            Incluir {c.name} na sequência
          </label>
        ))}
      </div>
      <p className="ev-muted">
        Arraste para girar; use a roda para aproximar. Materiais e câmeras devem ser conferidos antes da publicação. A
        sequência usa até três câmeras salvas do arquivo.
      </p>
      {erro && (
        <p className="ev-alert ev-error" role="alert">
          {erro}
        </p>
      )}
      {estado && <p role="status">{estado}</p>}
      <button type="button" disabled={trabalhando || !motor.current} onClick={capturar}>
        Salvar vista como cena
      </button>
      <button type="button" disabled={trabalhando || !motor.current} onClick={sequencia}>
        Criar sequência de {projeto.duracao}s só do modelo
      </button>
      <p className="ev-muted">
        Criar sequência substitui as cenas do roteiro atual; as referências importadas continuam disponíveis. Depois,
        exporte o filme para acrescentar trilha, legendas e encerramento.
      </p>
    </section>
  );
});
export default EstudioModelo3D;
