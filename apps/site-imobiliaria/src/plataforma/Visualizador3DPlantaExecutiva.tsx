import {
  gerarArquivoIfcMultiPavimentos,
  gerarArquivoIfcProjeto,
  processarArquivoIfcTexto,
  type RelatorioQtoBimSinapi,
  TABELA_DEPARA_IFC_SINAPI_MT,
} from "@plataforma/mod-construtora/bim";
import {
  Activity,
  Building2,
  Camera,
  CheckCircle2,
  Download,
  FileCode,
  Grid,
  Layers,
  Scissors,
  Sun,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type ModoVisualizacao3D = "arquitetura" | "raio_x_mep" | "corte_humanizado";
export type HorarioSol = "manha" | "meio_dia" | "tarde" | "poente";

export interface DadosElementoBim3D {
  idBim: string;
  nome: string;
  tipoIfc: string;
  disciplina: "Arquitetura" | "Estrutura" | "Hidráulica" | "Elétrica" | "Cobertura";
  codigoSinapi: string;
  descricaoSinapi: string;
  unidade: string;
  custoUnitarioReais: number;
  custoTotalReais: number;
  dimensoesStr: string;
  detalheTecnico: string;
}

export interface PropsVisualizador3D {
  nomeProjeto: string;
  areaConstruidaM2: number;
  padraoConstrucao?: string;
  cidadeDestino?: string;
  responsavelTecnico?: string;
  artRrtNumero?: string;
  pavimentos?: number;
  ambientes?: Array<{ nome: string; areaM2: number }>;
}

export function Visualizador3DPlantaExecutiva({
  nomeProjeto,
  areaConstruidaM2,
  padraoConstrucao: _padraoConstrucao = "padrao",
  cidadeDestino = "Tangará da Serra",
  responsavelTecnico = "Eng. Thiago Guimarães · CREA-MT 120489/D",
  artRrtNumero = "ART-MT-2026-0849201",
  pavimentos: pavimentosInicial = 1,
}: PropsVisualizador3D) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const clippingPlaneRef = useRef<THREE.Plane | null>(null);

  // Estados principais de visualização e render
  const [modo, setModo] = useState<ModoVisualizacao3D>("arquitetura");
  const [autoGiro, setAutoGiro] = useState(false);
  const [capturando, setCapturando] = useState(false);
  const [cameraPosAtual, setCameraPosAtual] = useState<"isometrica" | "topo" | "fachada" | "lateral" | "interna">(
    "isometrica",
  );
  const [horarioSol, setHorarioSol] = useState<HorarioSol>("meio_dia");
  const [mostrarArestas, setMostrarArestas] = useState(true);

  // Multi-Pavimentos & Isolamento
  const [pavimentosAtual, setPavimentosAtual] = useState<number>(Math.max(1, pavimentosInicial));
  const [pavimentoIsolado, setPavimentoIsolado] = useState<number | "todos">("todos");

  // Nível de Detalhe (LOD) & Telemetria WebGL HUD
  const [lod, setLod] = useState<"lod200" | "lod300" | "lod350">("lod350");
  const [mostrarTelemetria, setMostrarTelemetria] = useState(true);
  const [statsFps, setStatsFps] = useState({
    fps: 120,
    frameMs: 0.12,
    drawCalls: 18,
    triangles: 2450,
    geometries: 24,
  });

  // Filtros de Disciplinas BIM MEP
  const [disciplinas, setDisciplinas] = useState({
    arquitetura: true,
    estrutura: true,
    hidraulica: true,
    eletrica: true,
    cobertura: true,
  });

  // Plano de Corte Interativo
  const [corteAtivo, setCorteAtivo] = useState(false);
  const [alturaCorte, setAlturaCorte] = useState(1.4); // metros

  // Inspeção de Entidade BIM Selecionada
  const [elementoBimSelecionado, setElementoBimSelecionado] = useState<DadosElementoBim3D | null>(null);
  const [copiadoSinapi, setCopiadoSinapi] = useState(false);

  // Modal QTO & IFC
  const [modalQtoAberto, setModalQtoAberto] = useState(false);
  const [relatorioQtoCustom, setRelatorioQtoCustom] = useState<RelatorioQtoBimSinapi | null>(null);
  const [carregandoIfc, setCarregandoIfc] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Grupos da cena 3D para controle de visibilidade
  const grupoParedesRef = useRef<THREE.Group | null>(null);
  const grupoHidraulicoRef = useRef<THREE.Group | null>(null);
  const grupoEletricoRef = useRef<THREE.Group | null>(null);
  const grupoEstruturaRef = useRef<THREE.Group | null>(null);
  const grupoMobiliarioRef = useRef<THREE.Group | null>(null);
  const grupoCoberturaRef = useRef<THREE.Group | null>(null);
  const meshHighlightRef = useRef<THREE.Mesh | null>(null);

  const area = Math.max(35, areaConstruidaM2 || 75);
  const larguraM = Math.max(6, Math.round(Math.sqrt(area / 1.35) * 10) / 10);
  const comprimentoM = Math.max(8, Math.round((area / larguraM) * 10) / 10);
  const alturaPeDireito = 2.9;

  // Sincronizar pavimentos quando a prop mudar
  useEffect(() => {
    if (pavimentosInicial && pavimentosInicial !== pavimentosAtual) {
      setPavimentosAtual(Math.max(1, pavimentosInicial));
      setPavimentoIsolado("todos");
    }
  }, [pavimentosInicial, pavimentosAtual]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = Math.max(500, container.clientHeight || 580);

    // 1. Criar Cena e Configurações Atmosféricas PBR
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070B14");
    scene.fog = new THREE.FogExp2("#070B14", 0.006);
    sceneRef.current = scene;

    const alturaTotalEdificacao = pavimentosAtual * alturaPeDireito;
    const centroY = alturaTotalEdificacao / 2;

    // Câmera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 800);
    camera.position.set(
      larguraM * 1.6,
      Math.max(12, alturaTotalEdificacao * 1.25),
      comprimentoM * 1.8 + alturaTotalEdificacao * 0.45,
    );
    cameraRef.current = camera;

    // Plano de corte Three.js
    const clippingPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), alturaCorte + 0.12);
    clippingPlaneRef.current = clippingPlane;

    // Renderer com ACESFilmicToneMapping e Sombras Suaves PCF
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = corteAtivo;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Controles Orbitais com amortecimento suave
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.01;
    controls.minDistance = 2.5;
    controls.maxDistance = 350;
    controls.target.set(larguraM / 2, centroY, comprimentoM / 2);
    controlsRef.current = controls;

    // 2. Iluminação Realista PBR (Luz Solar + Céu Atmosférico)
    const luzHemisferio = new THREE.HemisphereLight("#94A3B8", "#1E293B", 0.85);
    scene.add(luzHemisferio);

    const luzAmbiente = new THREE.AmbientLight("#FFFFFF", 0.35);
    scene.add(luzAmbiente);

    const luzSol = new THREE.DirectionalLight("#FFF8EE", 2.4);
    if (horarioSol === "manha") {
      luzSol.color.set("#FFE4B5");
      luzSol.intensity = 2.1;
      luzSol.position.set(larguraM * 2.5, Math.max(25, alturaTotalEdificacao * 1.8), comprimentoM * 2.2);
    } else if (horarioSol === "meio_dia") {
      luzSol.color.set("#FFFDF5");
      luzSol.intensity = 2.6;
      luzSol.position.set(larguraM * 0.6, Math.max(45, alturaTotalEdificacao * 3.0), comprimentoM * 0.8);
    } else if (horarioSol === "tarde") {
      luzSol.color.set("#FFF5EB");
      luzSol.intensity = 2.2;
      luzSol.position.set(-larguraM * 2.0, Math.max(30, alturaTotalEdificacao * 2.0), comprimentoM * 2.4);
    } else {
      // poente
      luzSol.color.set("#FDBA74");
      luzSol.intensity = 1.8;
      luzSol.position.set(-larguraM * 2.8, Math.max(15, alturaTotalEdificacao * 0.9), comprimentoM * 1.5);
    }

    luzSol.castShadow = true;
    luzSol.shadow.mapSize.width = 2048;
    luzSol.shadow.mapSize.height = 2048;
    luzSol.shadow.camera.near = 0.5;
    luzSol.shadow.camera.far = 400;
    luzSol.shadow.bias = -0.0002;
    luzSol.shadow.normalBias = 0.02;
    const d = Math.max(larguraM, comprimentoM, alturaTotalEdificacao) * 2.0;
    luzSol.shadow.camera.left = -d;
    luzSol.shadow.camera.right = d;
    luzSol.shadow.camera.top = d;
    luzSol.shadow.camera.bottom = -d;
    scene.add(luzSol);

    // ==========================================
    // 3. CANTEIRO DE OBRAS & TERRENO REALISTA
    // ==========================================
    // Asfalto escuro técnico
    const geoTerreno = new THREE.PlaneGeometry(larguraM * 5.0, comprimentoM * 5.0);
    const matTerreno = new THREE.MeshStandardMaterial({
      color: "#0F172A",
      roughness: 0.95,
      metalness: 0.05,
    });
    const terreno = new THREE.Mesh(geoTerreno, matTerreno);
    terreno.rotation.x = -Math.PI / 2;
    terreno.position.set(larguraM / 2, -0.06, comprimentoM / 2);
    terreno.receiveShadow = true;
    scene.add(terreno);

    // Grid técnico arquitetônico sutil no canteiro
    const gridHelper = new THREE.GridHelper(Math.max(larguraM, comprimentoM) * 3.8, 38, "#334155", "#1E293B");
    gridHelper.position.set(larguraM / 2, -0.05, comprimentoM / 2);
    scene.add(gridHelper);

    // Gramado paisagístico com verde oliva escuro (visual arquitetônico contemporâneo)
    const geoGrama = new THREE.BoxGeometry(larguraM + 6.0, 0.08, comprimentoM + 6.0);
    const matGrama = new THREE.MeshStandardMaterial({
      color: "#1B2A1E",
      roughness: 0.98,
      metalness: 0.0,
    });
    const gramado = new THREE.Mesh(geoGrama, matGrama);
    gramado.position.set(larguraM / 2, -0.02, comprimentoM / 2);
    gramado.receiveShadow = true;
    scene.add(gramado);

    // Calçada em concreto usinado liso com juntas de dilatação
    const geoCalcada = new THREE.BoxGeometry(larguraM + 2.4, 0.12, comprimentoM + 2.4);
    const matCalcada = new THREE.MeshStandardMaterial({
      color: "#475569",
      roughness: 0.8,
      metalness: 0.05,
    });
    const calcada = new THREE.Mesh(geoCalcada, matCalcada);
    calcada.position.set(larguraM / 2, 0.04, comprimentoM / 2);
    calcada.receiveShadow = true;
    scene.add(calcada);

    // Meio-fio e rampa de acesso veicular
    const geoGuia = new THREE.BoxGeometry(larguraM + 2.6, 0.16, 0.15);
    const matGuia = new THREE.MeshStandardMaterial({ color: "#64748B", roughness: 0.7 });
    const guiaFrontal = new THREE.Mesh(geoGuia, matGuia);
    guiaFrontal.position.set(larguraM / 2, 0.06, -0.85);
    scene.add(guiaFrontal);

    // Rosa dos Ventos com Norte Magnético no piso
    const dirNorte = new THREE.Vector3(0, 0, -1);
    const origemNorte = new THREE.Vector3(-larguraM * 0.4, 0.12, -0.4);
    const setaNorte = new THREE.ArrowHelper(dirNorte, origemNorte, 1.8, 0xc5a059, 0.4, 0.25);
    scene.add(setaNorte);

    // Grupos Estruturais e de Disciplinas
    const grupoEstrutura = new THREE.Group();
    grupoEstruturaRef.current = grupoEstrutura;
    scene.add(grupoEstrutura);

    const grupoParedes = new THREE.Group();
    grupoParedesRef.current = grupoParedes;
    scene.add(grupoParedes);

    const grupoHidraulico = new THREE.Group();
    grupoHidraulicoRef.current = grupoHidraulico;
    scene.add(grupoHidraulico);

    const grupoEletrico = new THREE.Group();
    grupoEletricoRef.current = grupoEletrico;
    scene.add(grupoEletrico);

    const grupoMobiliario = new THREE.Group();
    grupoMobiliarioRef.current = grupoMobiliario;
    scene.add(grupoMobiliario);

    const grupoCobertura = new THREE.Group();
    grupoCoberturaRef.current = grupoCobertura;
    scene.add(grupoCobertura);

    // Materiais PBR Arquitetônicos de Alta Definição
    const matConcreto = new THREE.MeshStandardMaterial({
      color: "#94A3B8",
      roughness: 0.75,
      metalness: 0.05,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matPiso = new THREE.MeshStandardMaterial({
      color: "#CBD5E1",
      roughness: 0.25,
      metalness: 0.12,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matParede = new THREE.MeshStandardMaterial({
      color: "#F1F5F9",
      roughness: 0.85,
      metalness: 0.02,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matVidro = new THREE.MeshStandardMaterial({
      color: "#93C5FD",
      transparent: true,
      opacity: 0.45,
      roughness: 0.08,
      metalness: 0.85,
    });

    const matPorta = new THREE.MeshStandardMaterial({ color: "#603813", roughness: 0.5, metalness: 0.1 });
    const matTuboAgua = new THREE.MeshStandardMaterial({ color: "#0284C7", roughness: 0.3, metalness: 0.15 });
    const matBriseMadeira = new THREE.MeshStandardMaterial({ color: "#8B5A2B", roughness: 0.65, metalness: 0.05 });
    const matAluminioPreto = new THREE.MeshStandardMaterial({ color: "#18181B", roughness: 0.35, metalness: 0.8 });

    // Função de criação de arestas técnicas (BIM Wireframe / Edges)
    const matLinhaAresta = new THREE.LineBasicMaterial({ color: "#334155", transparent: true, opacity: 0.65 });
    const anexarArestas = (mesh: THREE.Mesh) => {
      if (mostrarArestas && mesh.geometry) {
        const edgesGeo = new THREE.EdgesGeometry(mesh.geometry);
        const line = new THREE.LineSegments(edgesGeo, matLinhaAresta);
        mesh.add(line);
      }
    };

    // Grelha Estrutural de Pilares
    const posicoesPilares: Array<{ px: number; pz: number; tag: string }> = [
      { px: 0.15, pz: 0.15, tag: "P1" },
      { px: larguraM / 2, pz: 0.15, tag: "P2" },
      { px: larguraM - 0.15, pz: 0.15, tag: "P3" },
      { px: 0.15, pz: comprimentoM / 2, tag: "P4" },
      { px: larguraM - 0.15, pz: comprimentoM / 2, tag: "P5" },
      { px: 0.15, pz: comprimentoM - 0.15, tag: "P6" },
      { px: larguraM / 2, pz: comprimentoM - 0.15, tag: "P7" },
      { px: larguraM - 0.15, pz: comprimentoM - 0.15, tag: "P8" },
    ];

    const espParede = 0.15;

    // ==========================================
    // CASO 1: EDIFICAÇÃO DE 1 PAVIMENTO (TÉRREO)
    // ==========================================
    if (pavimentosAtual === 1) {
      // Radier
      const geoPiso = new THREE.BoxGeometry(larguraM, 0.12, comprimentoM);
      const piso = new THREE.Mesh(geoPiso, matPiso);
      piso.position.set(larguraM / 2, 0.11, comprimentoM / 2);
      piso.receiveShadow = true;
      anexarArestas(piso);
      piso.userData = {
        idBim: "3P3Gs$u5Y8Ag9OPfx4GM0t",
        nome: "Laje de Piso Radier / Contrapiso Concreto FCK 25MPa",
        tipoIfc: "IfcSlab",
        disciplina: "Estrutura",
        codigoSinapi: "94968",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcSlab?.descricao ?? "",
        unidade: "m³",
        custoUnitarioReais: 520.0,
        custoTotalReais: Math.round(area * 0.12 * 520),
        dimensoesStr: `Área: ${area.toFixed(1)} m² · Espessura: 0.12m · Volume: ${(area * 0.12).toFixed(2)} m³`,
        detalheTecnico: "Concreto usinado bombeável FCK 25MPa, cura química e acabamento polido para porcelanato.",
      } as DadosElementoBim3D;
      scene.add(piso);

      // Pilares P1..P8
      const raioPilar = 0.2;
      posicoesPilares.forEach((p, idx) => {
        const geoPilar = new THREE.BoxGeometry(raioPilar, alturaPeDireito, raioPilar);
        const pilar = new THREE.Mesh(geoPilar, matConcreto);
        pilar.position.set(p.px, alturaPeDireito / 2 + 0.12, p.pz);
        pilar.castShadow = true;
        pilar.receiveShadow = true;
        anexarArestas(pilar);
        const volPilar = raioPilar * raioPilar * alturaPeDireito;
        pilar.userData = {
          idBim: `4Q4Ht$v6Z9Bh0PQgy5HN1${idx}`,
          nome: `Pilar ${p.tag} (20x20cm) FCK 25MPa`,
          tipoIfc: "IfcColumn",
          disciplina: "Estrutura",
          codigoSinapi: "103673",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcColumn?.descricao ?? "",
          unidade: "m³",
          custoUnitarioReais: 890.0,
          custoTotalReais: Math.round(volPilar * 890),
          dimensoesStr: `Seção: 20×20cm · Altura: ${alturaPeDireito}m · Volume: ${volPilar.toFixed(3)} m³`,
          detalheTecnico:
            "Armação CA-50 longitudinal 4 barras 10.0mm, estribos CA-60 5.0mm a cada 15cm, cobrimento 3cm.",
        } as DadosElementoBim3D;
        grupoEstrutura.add(pilar);
      });

      // Função de apoio para parede
      const criarParede = (x: number, z: number, w: number, d: number, h: number, nome: string, guidStr: string) => {
        const geo = new THREE.BoxGeometry(w, h, d);
        const mesh = new THREE.Mesh(geo, matParede);
        mesh.position.set(x + w / 2, h / 2 + 0.12, z + d / 2);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        anexarArestas(mesh);
        const areaFace = Math.max(w, d) * h;
        mesh.userData = {
          idBim: guidStr,
          nome,
          tipoIfc: "IfcWallStandardCase",
          disciplina: "Arquitetura",
          codigoSinapi: "87529",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcWallStandardCase?.descricao ?? "",
          unidade: "m²",
          custoUnitarioReais: 78.5,
          custoTotalReais: Math.round(areaFace * 78.5),
          dimensoesStr: `Comp: ${Math.max(w, d).toFixed(2)}m · Esp: ${Math.min(w, d).toFixed(2)}m · Alt: ${h.toFixed(2)}m · Área: ${areaFace.toFixed(2)} m²`,
          detalheTecnico:
            "Blocos cerâmicos furados 9x19x19cm, assentados com argamassa mista traço 1:2:8, juntas de 10mm.",
        } as DadosElementoBim3D;
        grupoParedes.add(mesh);
        return mesh;
      };

      criarParede(
        0,
        comprimentoM - espParede,
        larguraM,
        espParede,
        alturaPeDireito,
        "Parede Traseira",
        "2O2Fr$t4X7Zf8NOew3FL9r_tras",
      );
      criarParede(0, 0, espParede, comprimentoM, alturaPeDireito, "Parede Esquerda", "2O2Fr$t4X7Zf8NOew3FL9r_esq");
      criarParede(
        larguraM - espParede,
        0,
        espParede,
        comprimentoM,
        alturaPeDireito,
        "Parede Direita",
        "2O2Fr$t4X7Zf8NOew3FL9r_dir",
      );
      criarParede(
        0,
        0,
        larguraM * 0.4,
        espParede,
        alturaPeDireito,
        "Parede Frontal Esquerda",
        "2O2Fr$t4X7Zf8NOew3FL9r_front1",
      );
      criarParede(
        larguraM * 0.6,
        0,
        larguraM * 0.4,
        espParede,
        alturaPeDireito,
        "Parede Frontal Direita",
        "2O2Fr$t4X7Zf8NOew3FL9r_front2",
      );

      const verga = criarParede(
        larguraM * 0.4,
        0,
        larguraM * 0.2,
        espParede,
        0.8,
        "Verga Sobre Porta",
        "5R5Iu$w7A0Ci1QRhz6IO2v_verga",
      );
      verga.position.y = alturaPeDireito - 0.4 + 0.12;

      // Divisórias internas
      criarParede(
        larguraM * 0.48,
        0,
        espParede,
        comprimentoM * 0.6,
        alturaPeDireito,
        "Parede Sala / Suíte",
        "2O2Fr$t4X7Zf8NOew3FL9r_div1",
      );
      criarParede(
        0,
        comprimentoM * 0.6,
        larguraM * 0.48,
        espParede,
        alturaPeDireito,
        "Parede Suíte / Banheiro",
        "2O2Fr$t4X7Zf8NOew3FL9r_div2",
      );
      criarParede(
        larguraM * 0.48,
        comprimentoM * 0.45,
        larguraM * 0.52,
        espParede,
        alturaPeDireito,
        "Parede Cozinha Gourmet",
        "2O2Fr$t4X7Zf8NOew3FL9u",
      );

      // Porta Principal Pivotante com Batente
      const geoPorta = new THREE.BoxGeometry(larguraM * 0.2 - 0.04, 2.3, 0.06);
      const porta = new THREE.Mesh(geoPorta, matPorta);
      porta.position.set(larguraM * 0.5, 2.3 / 2 + 0.12, espParede / 2);
      anexarArestas(porta);
      porta.userData = {
        idBim: "6S6Jv$x8B1Dj2RSi07JP3w",
        nome: "Porta P1 Pivotante Madeira Cumaru 1.00×2.40m",
        tipoIfc: "IfcDoor",
        disciplina: "Arquitetura",
        codigoSinapi: "90842",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcDoor?.descricao ?? "",
        unidade: "un",
        custoUnitarioReais: 580.0,
        custoTotalReais: 580.0,
        dimensoesStr: "Largura: 1.00m · Altura: 2.40m · Batente 15cm em madeira maciça Cumaru",
        detalheTecnico:
          "Fechadura digital biométrica com puxador em inox escovado 80cm e pino pivotante reforçado 150kg.",
      } as DadosElementoBim3D;
      grupoParedes.add(porta);

      // Janela Sala com Vidro Duplo e Peitoril
      const geoJanela = new THREE.BoxGeometry(2.0, 1.2, 0.08);
      const janela = new THREE.Mesh(geoJanela, matVidro);
      janela.position.set(larguraM * 0.75, 1.0 + 1.2 / 2 + 0.12, espParede / 2);
      anexarArestas(janela);
      janela.userData = {
        idBim: "7T7Kw$y9C2Ek3STj18KQ4x",
        nome: "Janela J1 Alumínio Preto 2 Folhas 2.00×1.20m",
        tipoIfc: "IfcWindow",
        disciplina: "Arquitetura",
        codigoSinapi: "91341",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcWindow?.descricao ?? "",
        unidade: "m²",
        custoUnitarioReais: 390.0,
        custoTotalReais: Math.round(2.0 * 1.2 * 390),
        dimensoesStr: "Largura: 2.00m · Altura: 1.20m · Peitoril: 1.00m · Área: 2.40 m²",
        detalheTecnico:
          "Perfil alumínio linha Suprema pintura eletrostática preta microtexturizada, vidro laminado incolor 4+4mm.",
      } as DadosElementoBim3D;
      grupoParedes.add(janela);

      // Peitoril em granito preto
      const geoPeitoril = new THREE.BoxGeometry(2.08, 0.03, 0.18);
      const matGranito = new THREE.MeshStandardMaterial({ color: "#1E293B", roughness: 0.2 });
      const peitoril = new THREE.Mesh(geoPeitoril, matGranito);
      peitoril.position.set(larguraM * 0.75, 1.0 + 0.12, espParede / 2);
      grupoParedes.add(peitoril);

      // Hidráulica 1 Pavimento
      const geoCaixa = new THREE.CylinderGeometry(0.7, 0.7, 0.9, 24);
      const matCaixa = new THREE.MeshStandardMaterial({ color: "#0284C7", roughness: 0.3 });
      const caixaAgua = new THREE.Mesh(geoCaixa, matCaixa);
      caixaAgua.position.set(larguraM * 0.3, alturaPeDireito + 0.85, comprimentoM * 0.65);
      caixaAgua.userData = {
        idBim: "8U8Lx$z0D3Fl4TUk29LR5C",
        nome: "Reservatório Superior 1.000 Litros Tigre Polietileno",
        tipoIfc: "IfcFlowFitting",
        disciplina: "Hidráulica",
        codigoSinapi: "89707",
        descricaoSinapi: "Caixa d'água polietileno 1000L com tampa rosca e acessórios barrilete NBR 14800",
        unidade: "un",
        custoUnitarioReais: 680.0,
        custoTotalReais: 680.0,
        dimensoesStr: "Capacidade: 1.000 Litros · Diâmetro: 1.40m · Altura: 0.90m",
        detalheTecnico: "Tratamento antibacteriano interno, adaptador flange 50mm, extravasor e barrilete duplex.",
      } as DadosElementoBim3D;
      grupoHidraulico.add(caixaAgua);

      const geoTuboVertical = new THREE.CylinderGeometry(0.035, 0.035, alturaPeDireito + 0.6, 12);
      const colunaAF01 = new THREE.Mesh(geoTuboVertical, matTuboAgua);
      colunaAF01.position.set(larguraM * 0.25, (alturaPeDireito + 0.6) / 2 + 0.12, comprimentoM * 0.55);
      colunaAF01.userData = {
        idBim: "8U8Lx$z0D3Fl4TUk29LR5y",
        nome: 'Coluna AF-01 Soldável PVC Tigre DN 25mm (3/4")',
        tipoIfc: "IfcPipeSegment",
        disciplina: "Hidráulica",
        codigoSinapi: "89950",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcPipeSegment?.descricao ?? "",
        unidade: "m",
        custoUnitarioReais: 42.0,
        custoTotalReais: Math.round(3.5 * 42.0),
        dimensoesStr: 'Extensão: 3.50m · DN: 25mm (3/4") · PN: 750 kPa',
        detalheTecnico: "Tubo PVC Tigre soldável classe 15 NBR 5648, com conexões e fita veda-rosca teflon.",
      } as DadosElementoBim3D;
      grupoHidraulico.add(colunaAF01);

      // Eletroduto & QDC 1 Pavimento
      const geoQdc = new THREE.BoxGeometry(0.06, 0.4, 0.35);
      const matQdc = new THREE.MeshStandardMaterial({ color: "#CBD5E1", metalness: 0.6 });
      const qdc = new THREE.Mesh(geoQdc, matQdc);
      qdc.position.set(larguraM * 0.48 + 0.04, 1.4, comprimentoM * 0.38);
      qdc.userData = {
        idBim: "9V9My$a1E4Gm5UVl30MS6A",
        nome: "Quadro QDC Embutir 24 Disjuntores DIN NBR 5410",
        tipoIfc: "IfcJunctionBox",
        disciplina: "Elétrica",
        codigoSinapi: "101878",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcJunctionBox?.descricao ?? "",
        unidade: "un",
        custoUnitarioReais: 285.0,
        custoTotalReais: 285.0,
        dimensoesStr: "Capacidade: 24 polos DIN · Dimensões: 35×40×10cm · DPS Classe II + DR 30mA",
        detalheTecnico:
          "Barramento bifásico/trifásico em cobre eletrolítico 100A, barramento de terra e neutro isolados.",
      } as DadosElementoBim3D;
      grupoEletrico.add(qdc);

      // Mobiliário
      const matCama = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.6 });
      const geoCama = new THREE.BoxGeometry(1.6, 0.45, 2.0);
      const cama = new THREE.Mesh(geoCama, matCama);
      cama.position.set(larguraM * 0.22, 0.35, comprimentoM * 0.8);
      cama.castShadow = true;
      anexarArestas(cama);
      grupoMobiliario.add(cama);

      // Cobertura 1 Pavimento
      const geoPlatibanda = new THREE.BoxGeometry(larguraM + 0.3, 0.4, comprimentoM + 0.3);
      const platibanda = new THREE.Mesh(geoPlatibanda, matConcreto);
      platibanda.position.set(larguraM / 2, alturaPeDireito + 0.32, comprimentoM / 2);
      anexarArestas(platibanda);
      grupoCobertura.add(platibanda);

      const geoTelhado = new THREE.BoxGeometry(larguraM * 0.92, 0.08, comprimentoM * 0.92);
      const matTelhado = new THREE.MeshStandardMaterial({ color: "#64748B", roughness: 0.5 });
      const telhado = new THREE.Mesh(geoTelhado, matTelhado);
      telhado.position.set(larguraM / 2, alturaPeDireito + 0.2, comprimentoM / 2);
      anexarArestas(telhado);
      telhado.userData = {
        idBim: "0W0Nz$b2F5Hn6VWm41NT7A",
        nome: "Cobertura Termoacústica Isodeck / Telha Cerâmica",
        tipoIfc: "IfcRoof",
        disciplina: "Cobertura",
        codigoSinapi: "94441",
        descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcRoof?.descricao ?? "",
        unidade: "m²",
        custoUnitarioReais: 115.0,
        custoTotalReais: Math.round(area * 1.15 * 115.0),
        dimensoesStr: `Área de Telhado: ${(area * 1.15).toFixed(1)} m² · Inclinação: 10%`,
        detalheTecnico:
          "Painel termoisolante tipo sanduíche PIR com chapa de aço galvalume pré-pintada e calhas galvanizadas.",
      } as DadosElementoBim3D;
      grupoCobertura.add(telhado);
    } else {
      // ==========================================
      // CASO 2: EDIFÍCIO MULTI-PAVIMENTOS (2 a 32 ANDARES)
      // COM REALISMO ARQUITETÔNICO LOD 350
      // ==========================================
      const pilarL = 0.25;

      for (let k = 0; k < pavimentosAtual; k++) {
        if (pavimentoIsolado !== "todos" && pavimentoIsolado !== k) {
          continue;
        }

        const yBase = k * alturaPeDireito;
        const nomeAndar = k === 0 ? "Térreo" : `Pavimento 0${k + 1}`;

        // 1. Laje de Piso do Pavimento k (IfcSlab)
        const geoLaje = new THREE.BoxGeometry(larguraM, 0.12, comprimentoM);
        const laje = new THREE.Mesh(geoLaje, matPiso);
        laje.position.set(larguraM / 2, yBase + 0.06, comprimentoM / 2);
        laje.receiveShadow = true;
        anexarArestas(laje);
        laje.userData = {
          idBim: `3P3Gs$laje_p${k}_${nomeProjeto.slice(0, 5)}`,
          nome: `Laje Maciça FCK 25MPa - ${nomeAndar}`,
          tipoIfc: "IfcSlab",
          disciplina: "Estrutura",
          codigoSinapi: "94968",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcSlab?.descricao ?? "",
          unidade: "m³",
          custoUnitarioReais: 520.0,
          custoTotalReais: Math.round(area * 0.12 * 520),
          dimensoesStr: `Pavimento: ${nomeAndar} · Área: ${area.toFixed(1)} m² · Espessura: 0.12m · Cota: +${yBase.toFixed(2)}m`,
          detalheTecnico: `Concreto usinado FCK 25MPa NBR 6118, espessura 12cm, malha de aço soldada CA-60 Q-196 no ${nomeAndar}.`,
        } as DadosElementoBim3D;
        grupoEstrutura.add(laje);

        // 2. Pilares P1..P8 do Pavimento k (IfcColumn)
        posicoesPilares.forEach((p) => {
          const geoCol = new THREE.BoxGeometry(pilarL, alturaPeDireito, pilarL);
          const col = new THREE.Mesh(geoCol, matConcreto);
          col.position.set(p.px, yBase + alturaPeDireito / 2 + 0.12, p.pz);
          col.castShadow = true;
          col.receiveShadow = true;
          anexarArestas(col);
          const volCol = pilarL * pilarL * alturaPeDireito;
          col.userData = {
            idBim: `4Q4Ht$col_p${k}_${p.tag}`,
            nome: `Pilar ${p.tag} (25x25cm) - ${nomeAndar}`,
            tipoIfc: "IfcColumn",
            disciplina: "Estrutura",
            codigoSinapi: "103673",
            descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcColumn?.descricao ?? "",
            unidade: "m³",
            custoUnitarioReais: 890.0,
            custoTotalReais: Math.round(volCol * 890),
            dimensoesStr: `Seção: 25×25cm · Altura: ${alturaPeDireito}m · Cota Base: +${yBase.toFixed(2)}m`,
            detalheTecnico: `Pilar em concreto armado FCK 30MPa, 4 barras CA-50 12.5mm com estribos CA-60 5.0mm a cada 15cm no ${nomeAndar}.`,
          } as DadosElementoBim3D;
          grupoEstrutura.add(col);
        });

        // 3. Vigas Perimétricas no Topo do Pavimento k (IfcBeam)
        const vigaH = 0.35;
        const vigaW = 0.15;
        const geoVigaLong = new THREE.BoxGeometry(larguraM, vigaH, vigaW);
        const vigaFrontal = new THREE.Mesh(geoVigaLong, matConcreto);
        vigaFrontal.position.set(larguraM / 2, yBase + alturaPeDireito + 0.05, espParede / 2);
        anexarArestas(vigaFrontal);
        vigaFrontal.userData = {
          idBim: `5R5Iu$viga_f_p${k}`,
          nome: `Viga Perimetral Frontal VF-${k + 1} (15x35cm) - ${nomeAndar}`,
          tipoIfc: "IfcBeam",
          disciplina: "Estrutura",
          codigoSinapi: "103672",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcBeam?.descricao ?? "",
          unidade: "m³",
          custoUnitarioReais: 840.0,
          custoTotalReais: Math.round(larguraM * vigaH * vigaW * 840),
          dimensoesStr: `Seção: 15×35cm · Extensão: ${larguraM}m · Volume: ${(larguraM * vigaH * vigaW).toFixed(2)} m³`,
          detalheTecnico: `Viga em concreto armado FCK 25MPa, armadura positiva e negativa CA-50, estribos anti-cisalhamento no ${nomeAndar}.`,
        } as DadosElementoBim3D;
        grupoEstrutura.add(vigaFrontal);

        const vigaTraseira = new THREE.Mesh(geoVigaLong, matConcreto);
        vigaTraseira.position.set(larguraM / 2, yBase + alturaPeDireito + 0.05, comprimentoM - espParede / 2);
        anexarArestas(vigaTraseira);
        grupoEstrutura.add(vigaTraseira);

        // 4. Paredes Perimétricas do Pavimento k (IfcWallStandardCase)
        const criarParedeAndar = (x: number, z: number, w: number, d: number, h: number, nomeParede: string) => {
          const geo = new THREE.BoxGeometry(w, h, d);
          const mesh = new THREE.Mesh(geo, matParede);
          mesh.position.set(x + w / 2, yBase + h / 2 + 0.12, z + d / 2);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          anexarArestas(mesh);
          const areaFace = Math.max(w, d) * h;
          mesh.userData = {
            idBim: `2O2Fr$par_p${k}_${x.toFixed(0)}_${z.toFixed(0)}`,
            nome: `${nomeParede} - ${nomeAndar}`,
            tipoIfc: "IfcWallStandardCase",
            disciplina: "Arquitetura",
            codigoSinapi: "87529",
            descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcWallStandardCase?.descricao ?? "",
            unidade: "m²",
            custoUnitarioReais: 78.5,
            custoTotalReais: Math.round(areaFace * 78.5),
            dimensoesStr: `Área: ${areaFace.toFixed(2)} m² · Espessura: 0.15m · Altura: ${h}m · ${nomeAndar}`,
            detalheTecnico: `Alvenaria de vedação com bloco cerâmico vazado 9x19x19cm, reboco paulista traço 1:4 e pintura látex acrílica no ${nomeAndar}.`,
          } as DadosElementoBim3D;
          grupoParedes.add(mesh);
        };

        criarParedeAndar(
          0,
          comprimentoM - espParede,
          larguraM,
          espParede,
          alturaPeDireito,
          "Parede Perimetral Traseira",
        );
        criarParedeAndar(0, 0, espParede, comprimentoM, alturaPeDireito, "Parede Lateral Esquerda");
        criarParedeAndar(larguraM - espParede, 0, espParede, comprimentoM, alturaPeDireito, "Parede Lateral Direita");
        criarParedeAndar(0, 0, larguraM * 0.35, espParede, alturaPeDireito, "Parede Fachada Esquerda");
        criarParedeAndar(larguraM * 0.65, 0, larguraM * 0.35, espParede, alturaPeDireito, "Parede Fachada Direita");

        // Núcleo Rígido Central / Caixa de Elevador e Escadas
        const geoCore = new THREE.BoxGeometry(larguraM * 0.28, alturaPeDireito, comprimentoM * 0.25);
        const coreCentral = new THREE.Mesh(geoCore, matConcreto);
        coreCentral.position.set(larguraM * 0.5, yBase + alturaPeDireito / 2 + 0.12, comprimentoM * 0.5);
        anexarArestas(coreCentral);
        grupoEstrutura.add(coreCentral);

        // 5. Esquadrias Panorâmicas do Pavimento k (IfcWindow / IfcDoor)
        const geoJanelaAndar = new THREE.BoxGeometry(larguraM * 0.3, 1.3, 0.08);
        const janelaAndar = new THREE.Mesh(geoJanelaAndar, matVidro);
        janelaAndar.position.set(larguraM * 0.5, yBase + 1.1 + 0.65 + 0.12, espParede / 2);
        anexarArestas(janelaAndar);
        janelaAndar.userData = {
          idBim: `7T7Kw$jan_p${k}`,
          nome: `Janela Panorâmica Alumínio Linha Gold - ${nomeAndar}`,
          tipoIfc: "IfcWindow",
          disciplina: "Arquitetura",
          codigoSinapi: "91341",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcWindow?.descricao ?? "",
          unidade: "m²",
          custoUnitarioReais: 390.0,
          custoTotalReais: Math.round(larguraM * 0.3 * 1.3 * 390),
          dimensoesStr: `Largura: ${(larguraM * 0.3).toFixed(2)}m · Altura: 1.30m · Cota Peitoril: +${(yBase + 1.1).toFixed(2)}m`,
          detalheTecnico: `Esquadria em alumínio anodizado preto microtexturizado, vidro duplo insulado 4+12+4mm com isolamento acústico no ${nomeAndar}.`,
        } as DadosElementoBim3D;
        grupoParedes.add(janelaAndar);

        // 6. Sacada Panorâmica com Guarda-Corpo em Vidro (se k > 0)
        if (k > 0) {
          // Laje avançada da sacada
          const geoSacada = new THREE.BoxGeometry(larguraM * 0.45, 0.1, 0.8);
          const sacada = new THREE.Mesh(geoSacada, matPiso);
          sacada.position.set(larguraM * 0.5, yBase + 0.05, -0.4);
          anexarArestas(sacada);
          grupoEstrutura.add(sacada);

          // Guarda-corpo frontal de vidro laminado
          const geoGcFrontal = new THREE.BoxGeometry(larguraM * 0.45, 1.05, 0.04);
          const gcFrontal = new THREE.Mesh(geoGcFrontal, matVidro);
          gcFrontal.position.set(larguraM * 0.5, yBase + 0.55 + 0.1, -0.8);
          anexarArestas(gcFrontal);
          grupoParedes.add(gcFrontal);

          // Corrimão em alumínio preto
          const geoCorrimao = new THREE.BoxGeometry(larguraM * 0.47, 0.04, 0.06);
          const corrimao = new THREE.Mesh(geoCorrimao, matAluminioPreto);
          corrimao.position.set(larguraM * 0.5, yBase + 1.1 + 0.1, -0.8);
          grupoParedes.add(corrimao);
        }

        // 7. Brises Soleil Verticais de Fachada (Proteção Solar Contemporânea)
        for (let b = 0; b < 3; b++) {
          const geoBrise = new THREE.BoxGeometry(0.06, alturaPeDireito * 0.9, 0.35);
          const brise = new THREE.Mesh(geoBrise, matBriseMadeira);
          brise.position.set(larguraM * 0.18 + b * 0.35, yBase + alturaPeDireito / 2 + 0.12, -0.15);
          brise.castShadow = true;
          anexarArestas(brise);
          grupoParedes.add(brise);
        }

        // 8. Instalações Prediais MEP por Andar (se LOD >= 300)
        if (lod === "lod300" || lod === "lod350") {
          // Shaft Hidráulico e Coluna de Água
          const geoTuboShaft = new THREE.CylinderGeometry(0.04, 0.04, alturaPeDireito, 12);
          const tuboS = new THREE.Mesh(geoTuboShaft, matTuboAgua);
          tuboS.position.set(larguraM * 0.22, yBase + alturaPeDireito / 2 + 0.12, comprimentoM * 0.45);
          tuboS.userData = {
            idBim: `8U8Lx$prumada_af_p${k}`,
            nome: `Prumada Vertical Água Fria Tigre DN 50mm - ${nomeAndar}`,
            tipoIfc: "IfcPipeSegment",
            disciplina: "Hidráulica",
            codigoSinapi: "89950",
            descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcPipeSegment?.descricao ?? "",
            unidade: "m",
            custoUnitarioReais: 42.0,
            custoTotalReais: Math.round(alturaPeDireito * 42.0),
            dimensoesStr: `DN: 50mm (1.1/2") · Extensão: ${alturaPeDireito}m · ${nomeAndar}`,
            detalheTecnico: `Prumada predial em PVC PBA Classe 15 com junta mecânica e registros de gaveta de controle setorial no ${nomeAndar}.`,
          } as DadosElementoBim3D;
          grupoHidraulico.add(tuboS);

          // Eletroduto e QDC por Pavimento
          const geoQdcAndar = new THREE.BoxGeometry(0.06, 0.45, 0.35);
          const matQdcA = new THREE.MeshStandardMaterial({ color: "#CBD5E1", metalness: 0.5 });
          const qdcA = new THREE.Mesh(geoQdcAndar, matQdcA);
          qdcA.position.set(larguraM * 0.48 + 0.04, yBase + 1.5, comprimentoM * 0.35);
          qdcA.userData = {
            idBim: `9V9My$qdc_p${k}`,
            nome: `Quadro Distribuição de Circuitos QDC - ${nomeAndar}`,
            tipoIfc: "IfcJunctionBox",
            disciplina: "Elétrica",
            codigoSinapi: "101878",
            descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcJunctionBox?.descricao ?? "",
            unidade: "un",
            custoUnitarioReais: 285.0,
            custoTotalReais: 285.0,
            dimensoesStr: `24 Disjuntores DIN · DPS Classe II · DR 30mA · ${nomeAndar}`,
            detalheTecnico: `Quadro de distribuição de força e iluminação atendendo NBR 5410 com proteção contra sobretensões transitórias no ${nomeAndar}.`,
          } as DadosElementoBim3D;
          grupoEletrico.add(qdcA);
        }
      }

      // 9. Cobertura Técnica, Platibanda & Barrilete no Topo do Edifício
      if (pavimentoIsolado === "todos" || pavimentoIsolado === pavimentosAtual) {
        const yTopo = pavimentosAtual * alturaPeDireito;

        // Laje de Cobertura Impermeabilizada
        const geoLajeTopo = new THREE.BoxGeometry(larguraM + 0.2, 0.15, comprimentoM + 0.2);
        const lajeTopo = new THREE.Mesh(geoLajeTopo, matConcreto);
        lajeTopo.position.set(larguraM / 2, yTopo + 0.08, comprimentoM / 2);
        anexarArestas(lajeTopo);
        lajeTopo.userData = {
          idBim: "0W0Nz$laje_cobertura_edificio",
          nome: `Laje de Cobertura Impermeabilizada - Nível +${yTopo.toFixed(1)}m`,
          tipoIfc: "IfcRoof",
          disciplina: "Cobertura",
          codigoSinapi: "94441",
          descricaoSinapi: TABELA_DEPARA_IFC_SINAPI_MT.IfcRoof?.descricao ?? "",
          unidade: "m²",
          custoUnitarioReais: 115.0,
          custoTotalReais: Math.round(area * 115.0),
          dimensoesStr: `Área: ${area.toFixed(1)} m² · Manta Asfáltica 4mm Tipo III NBR 9952`,
          detalheTecnico:
            "Impermeabilização com dupla camada de manta asfáltica SBS poliéster 4mm e proteção mecânica com argamassa armada.",
        } as DadosElementoBim3D;
        grupoCobertura.add(lajeTopo);

        // Platibanda Perimetral do Topo com Pingadeira
        const geoPlatibandaTopo = new THREE.BoxGeometry(larguraM + 0.4, 0.9, comprimentoM + 0.4);
        const platibandaTopo = new THREE.Mesh(geoPlatibandaTopo, matConcreto);
        platibandaTopo.position.set(larguraM / 2, yTopo + 0.5, comprimentoM / 2);
        anexarArestas(platibandaTopo);
        grupoCobertura.add(platibandaTopo);

        // Casa de Máquinas / Barrilete
        const geoCasaMaquinas = new THREE.BoxGeometry(larguraM * 0.35, 1.8, comprimentoM * 0.35);
        const casaMaquinas = new THREE.Mesh(geoCasaMaquinas, matConcreto);
        casaMaquinas.position.set(larguraM * 0.5, yTopo + 0.9 + 0.5, comprimentoM * 0.5);
        anexarArestas(casaMaquinas);
        grupoCobertura.add(casaMaquinas);

        // Reservatórios Prediais de Água Potável
        const geoCaixaPredial = new THREE.CylinderGeometry(1.2, 1.2, 1.6, 24);
        const matCaixaPredial = new THREE.MeshStandardMaterial({ color: "#0284C7", roughness: 0.3 });
        const caixaPredial1 = new THREE.Mesh(geoCaixaPredial, matCaixaPredial);
        caixaPredial1.position.set(larguraM * 0.25, yTopo + 1.4, comprimentoM * 0.3);
        caixaPredial1.userData = {
          idBim: "8U8Lx$res_barrilete_01",
          nome: "Reservatório Superior Predial 5.000L Fortlev / Tigre",
          tipoIfc: "IfcFlowFitting",
          disciplina: "Hidráulica",
          codigoSinapi: "89707",
          descricaoSinapi: "Reservatório predial de água potável em polietileno com barrilete duplex",
          unidade: "un",
          custoUnitarioReais: 2450.0,
          custoTotalReais: 2450.0,
          dimensoesStr: "Capacidade: 5.000 Litros · Diâmetro: 2.20m · Altura: 1.60m",
          detalheTecnico:
            "Célula reservatória em polietileno com anel de sustentação em perfil U de aço galvanizado e barrilete equalizado.",
        } as DadosElementoBim3D;
        grupoHidraulico.add(caixaPredial1);

        const caixaPredial2 = new THREE.Mesh(geoCaixaPredial, matCaixaPredial);
        caixaPredial2.position.set(larguraM * 0.75, yTopo + 1.4, comprimentoM * 0.3);
        grupoHidraulico.add(caixaPredial2);
      }
    }

    // ==========================================
    // RAYCASTER PARA INSPEÇÃO INTERATIVA BIM
    // ==========================================
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    function onPointerClick(e: MouseEvent) {
      if (!container || !cameraRef.current) return;
      const rect = container.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, cameraRef.current);
      const intersects = raycaster.intersectObjects(scene.children, true);

      for (const hit of intersects) {
        if (hit.object instanceof THREE.Mesh && hit.object.userData && hit.object.userData.tipoIfc) {
          const dados = hit.object.userData as DadosElementoBim3D;
          setElementoBimSelecionado(dados);

          if (meshHighlightRef.current?.material) {
            (meshHighlightRef.current.material as any).emissive?.setHex(0x000000);
          }
          if (hit.object.material && (hit.object.material as any).emissive) {
            (hit.object.material as any).emissive.setHex(0xc5a059);
            meshHighlightRef.current = hit.object;
          }
          return;
        }
      }
    }

    const domElement = renderer.domElement;
    domElement.addEventListener("click", onPointerClick);

    // ==========================================
    // LOOP DE RENDERIZAÇÃO & TELEMETRIA REAL-TIME
    // ==========================================
    let framesContados = 0;
    let ultimoTempo = performance.now();
    let acumuladoFrameMs = 0;

    function animar() {
      animFrameRef.current = requestAnimationFrame(animar);
      const tInicioFrame = performance.now();

      if (controlsRef.current) {
        if (autoGiro) {
          controlsRef.current.autoRotate = true;
          controlsRef.current.autoRotateSpeed = 1.4;
        } else {
          controlsRef.current.autoRotate = false;
        }
        controlsRef.current.update();
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      const dtFrame = performance.now() - tInicioFrame;
      acumuladoFrameMs += dtFrame;
      framesContados++;

      const agora = performance.now();
      if (agora - ultimoTempo >= 450) {
        const fpsReal = Math.round((framesContados * 1000) / (agora - ultimoTempo));
        const frameMsMedio = Math.round((acumuladoFrameMs / framesContados) * 100) / 100;
        if (rendererRef.current) {
          setStatsFps({
            fps: fpsReal,
            frameMs: frameMsMedio,
            drawCalls: rendererRef.current.info.render.calls,
            triangles: rendererRef.current.info.render.triangles,
            geometries: rendererRef.current.info.memory.geometries,
          });
        }
        framesContados = 0;
        acumuladoFrameMs = 0;
        ultimoTempo = agora;
      }
    }
    animar();

    // Redimensionamento responsivo
    function onResize() {
      if (!container || !cameraRef.current || !rendererRef.current) return;
      const w = container.clientWidth;
      const h = Math.max(500, container.clientHeight || 580);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    }
    window.addEventListener("resize", onResize);

    return () => {
      domElement.removeEventListener("click", onPointerClick);
      window.removeEventListener("resize", onResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [
    larguraM,
    comprimentoM,
    autoGiro,
    corteAtivo,
    alturaCorte,
    area,
    pavimentosAtual,
    pavimentoIsolado,
    lod,
    nomeProjeto,
    horarioSol,
    mostrarArestas,
  ]);

  // Atualizar visibilidade por Modo de Visualização e Disciplinas
  useEffect(() => {
    const grupoParedes = grupoParedesRef.current;
    const grupoHidraulico = grupoHidraulicoRef.current;
    const grupoEletrico = grupoEletricoRef.current;
    const grupoEstrutura = grupoEstruturaRef.current;
    const grupoMobiliario = grupoMobiliarioRef.current;
    const grupoCobertura = grupoCoberturaRef.current;

    if (!grupoParedes) return;

    if (modo === "raio_x_mep") {
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = true;
          obj.material.opacity = 0.18;
          obj.material.needsUpdate = true;
        }
      });
      if (grupoCobertura) grupoCobertura.visible = false;
      if (grupoHidraulico) grupoHidraulico.visible = disciplinas.hidraulica;
      if (grupoEletrico) grupoEletrico.visible = disciplinas.eletrica;
      if (grupoEstrutura) grupoEstrutura.visible = disciplinas.estrutura;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    } else if (modo === "corte_humanizado") {
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = false;
          obj.material.opacity = 1.0;
          obj.material.needsUpdate = true;
        }
      });
      if (grupoCobertura) grupoCobertura.visible = false;
      if (grupoHidraulico) grupoHidraulico.visible = false;
      if (grupoEletrico) grupoEletrico.visible = false;
      if (grupoEstrutura) grupoEstrutura.visible = disciplinas.estrutura;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    } else {
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = false;
          obj.material.opacity = 1.0;
          obj.material.needsUpdate = true;
        }
      });
      if (grupoCobertura) grupoCobertura.visible = disciplinas.cobertura;
      if (grupoHidraulico) grupoHidraulico.visible = false;
      if (grupoEletrico) grupoEletrico.visible = false;
      if (grupoEstrutura) grupoEstrutura.visible = disciplinas.estrutura;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    }
  }, [modo, disciplinas]);

  // Transição de Câmeras Rápidas
  function moverCamera(posicao: "isometrica" | "topo" | "fachada" | "lateral" | "interna") {
    setCameraPosAtual(posicao);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const alturaTotal = pavimentosAtual * alturaPeDireito;
    const centroY = alturaTotal / 2;

    if (posicao === "isometrica") {
      camera.position.set(larguraM * 1.6, Math.max(12, alturaTotal * 1.25), comprimentoM * 1.8 + alturaTotal * 0.45);
      controls.target.set(larguraM / 2, centroY, comprimentoM / 2);
    } else if (posicao === "topo") {
      camera.position.set(larguraM / 2, alturaTotal + Math.max(18, comprimentoM * 1.6), comprimentoM / 2 + 0.1);
      controls.target.set(larguraM / 2, 0, comprimentoM / 2);
    } else if (posicao === "fachada") {
      camera.position.set(larguraM / 2, centroY, -comprimentoM * 1.6);
      controls.target.set(larguraM / 2, centroY, comprimentoM * 0.2);
    } else if (posicao === "lateral") {
      camera.position.set(larguraM * 2.2, centroY, comprimentoM / 2);
      controls.target.set(larguraM / 2, centroY, comprimentoM / 2);
    } else if (posicao === "interna") {
      camera.position.set(larguraM * 0.35, 1.6, comprimentoM * 0.4);
      controls.target.set(larguraM * 0.75, 1.2, comprimentoM * 0.25);
    }
    controls.update();
  }

  // Capturar Render HD da Vista Atual
  function capturarRenderHd() {
    const renderer = rendererRef.current;
    if (!renderer) return;
    setCapturando(true);
    setTimeout(() => {
      try {
        const dataUrl = renderer.domElement.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `RENDER-BIM-3D-${nomeProjeto.replace(/\s+/g, "_")}-${pavimentosAtual}PAV-${modo.toUpperCase()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      } catch (err) {
        console.error("Erro ao capturar render 3D:", err);
      } finally {
        setCapturando(false);
      }
    }, 100);
  }

  // Download do arquivo IFC4 Oficial do Projeto
  function baixarArquivoIfcProjeto() {
    let conteudo = "";
    let nomeArquivo = "";
    if (pavimentosAtual > 1) {
      conteudo = gerarArquivoIfcMultiPavimentos({
        nomeProjeto,
        numeroPavimentos: pavimentosAtual,
        areaPorPavimentoM2: area,
        densidadeElementos: pavimentosAtual >= 16 ? "padrao" : "alta",
        cidadeDestino,
        responsavelTecnico,
        artRrtNumero,
      });
      nomeArquivo = `${nomeProjeto.toLowerCase().replace(/[^a-z0-9_-]/g, "-")}-${pavimentosAtual}pav.ifc`;
    } else {
      conteudo = gerarArquivoIfcProjeto({
        nomeProjeto,
        areaConstruidaM2: area,
        cidadeDestino,
        responsavelTecnico,
        artRrtNumero,
      });
      nomeArquivo = `${nomeProjeto.toLowerCase().replace(/[^a-z0-9_-]/g, "-")}.ifc`;
    }

    const blob = new Blob([conteudo], { type: "application/x-step;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeArquivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Exportar Planilha QTO para CSV Excel
  function exportarQtoCsv() {
    const nomeSeguro = nomeProjeto.replace(/[^a-zA-Z0-9_-]/g, "_");
    const cabecalho =
      "Classe IFC;Código SINAPI;Descrição da Composição Caixa;Unidade;Quantidade Estimada;Custo Unitário R$;Custo Total R$";
    const linhas: string[] = [];

    const entries = Object.entries(TABELA_DEPARA_IFC_SINAPI_MT);
    entries.forEach(([classe, info]) => {
      let qtd = 0;
      if (classe === "IfcWall" || classe === "IfcWallStandardCase") {
        qtd = area * 1.8 * pavimentosAtual;
      } else if (classe === "IfcSlab") {
        qtd = area * 0.12 * pavimentosAtual;
      } else if (classe === "IfcColumn") {
        qtd = 0.25 * 0.25 * alturaPeDireito * 8 * pavimentosAtual;
      } else if (classe === "IfcBeam") {
        qtd = 0.15 * 0.35 * (larguraM * 2 + comprimentoM * 2) * pavimentosAtual;
      } else if (classe === "IfcDoor") {
        qtd = 3 * pavimentosAtual;
      } else if (classe === "IfcWindow") {
        qtd = 4 * pavimentosAtual;
      } else if (classe === "IfcRoof") {
        qtd = area * 1.15;
      } else if (classe === "IfcPipeSegment") {
        qtd = 35 * pavimentosAtual;
      } else if (classe === "IfcCableCarrierSegment") {
        qtd = 48 * pavimentosAtual;
      } else {
        qtd = 1 * pavimentosAtual;
      }

      const valorUnit = info.custoUnitarioReferenciaCentavos / 100;
      const total = qtd * valorUnit;
      linhas.push(
        `"${classe}";"${info.codigoSinapi}";"${info.descricao.replace(/"/g, '""')}";"${info.unidadeMedida}";${qtd.toFixed(2).replace(".", ",")};${valorUnit.toFixed(2).replace(".", ",")};${total.toFixed(2).replace(".", ",")}`,
      );
    });

    const conteudoCsv = `\uFEFF${cabecalho}\n${linhas.join("\n")}`;
    const blob = new Blob([conteudoCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `QTO-SINAPI-${nomeSeguro}-${pavimentosAtual}PAV.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Handler de Upload de Arquivo .ifc Local
  function handleUploadIfc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setCarregandoIfc(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || "");
        const relatorio = processarArquivoIfcTexto({
          nomeArquivo: file.name,
          conteudoIfcTexto: text,
        });
        setRelatorioQtoCustom(relatorio);
        setModalQtoAberto(true);
      } catch (_err) {
        alert("Erro ao processar arquivo IFC STEP: formato inválido.");
      } finally {
        setCarregandoIfc(false);
      }
    };
    reader.readAsText(file);
  }

  // Copiar código SINAPI do elemento
  function copiarCodigoSinapi(codigo: string) {
    navigator.clipboard.writeText(codigo);
    setCopiadoSinapi(true);
    setTimeout(() => setCopiadoSinapi(false), 2000);
  }

  return (
    <div
      className="kytto-3d-wrapper"
      style={{
        backgroundColor: "#070B14",
        border: "1px solid #1E293B",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow: "0 24px 48px rgba(0,0,0,0.6)",
        position: "relative",
        width: "100%",
        fontFamily: "inherit",
      }}
    >
      {/* Barra de Ferramentas Superior do Modelo 3D (Minimalista CAD Studio) */}
      <div
        className="kytto-3d-toolbar-top"
        style={{
          backgroundColor: "#0B1120",
          borderBottom: "1px solid #1E293B",
          padding: "10px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        {/* Seletor de Modos Principais (Segmented Control Neutro) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            backgroundColor: "#060A14",
            padding: "4px",
            borderRadius: "8px",
            border: "1px solid #1E293B",
          }}
        >
          <button
            type="button"
            onClick={() => setModo("arquitetura")}
            style={{
              backgroundColor: modo === "arquitetura" ? "#F8FAFC" : "transparent",
              color: modo === "arquitetura" ? "#070B14" : "#94A3B8",
              fontWeight: modo === "arquitetura" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Maquete 3D
          </button>
          <button
            type="button"
            onClick={() => setModo("raio_x_mep")}
            style={{
              backgroundColor: modo === "raio_x_mep" ? "#F8FAFC" : "transparent",
              color: modo === "raio_x_mep" ? "#070B14" : "#94A3B8",
              fontWeight: modo === "raio_x_mep" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Raio-X MEP
          </button>
          <button
            type="button"
            onClick={() => setModo("corte_humanizado")}
            style={{
              backgroundColor: modo === "corte_humanizado" ? "#F8FAFC" : "transparent",
              color: modo === "corte_humanizado" ? "#070B14" : "#94A3B8",
              fontWeight: modo === "corte_humanizado" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
            }}
          >
            Planta Técnica
          </button>
        </div>

        {/* Disciplinas MEP Toggle (Micro-chips Minimalistas) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: "#060A14",
            padding: "5px 10px",
            borderRadius: "8px",
            border: "1px solid #1E293B",
            fontSize: "10px",
            color: "#94A3B8",
          }}
        >
          <span style={{ fontWeight: "bold", textTransform: "uppercase", marginRight: "2px", color: "#64748B" }}>
            Disciplinas:
          </span>
          {[
            { key: "arquitetura", label: "ARQ" },
            { key: "estrutura", label: "EST" },
            { key: "hidraulica", label: "HID" },
            { key: "eletrica", label: "ELE" },
            { key: "cobertura", label: "COB" },
          ].map((d) => {
            const ativo = (disciplinas as any)[d.key];
            return (
              <button
                key={d.key}
                type="button"
                onClick={() => setDisciplinas({ ...disciplinas, [d.key]: !ativo })}
                style={{
                  backgroundColor: ativo ? "#1E293B" : "transparent",
                  color: ativo ? "#FFFFFF" : "#64748B",
                  border: ativo ? "1px solid #334155" : "1px solid transparent",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  fontSize: "10px",
                  fontWeight: ativo ? "bold" : "normal",
                  cursor: "pointer",
                }}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        {/* Ferramentas de Precisão & Ações (Monocromático Sofisticado) */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          {/* Horário Solar */}
          <button
            type="button"
            onClick={() => {
              const horarios: HorarioSol[] = ["manha", "meio_dia", "tarde", "poente"];
              const proximo = horarios[(horarios.indexOf(horarioSol) + 1) % horarios.length];
              setHorarioSol(proximo ?? "manha");
            }}
            style={{
              backgroundColor: "#0F172A",
              color: "#CBD5E1",
              border: "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
            title="Alternar horário de incidência solar e sombras"
          >
            <Sun size={12} />
            <span style={{ textTransform: "capitalize" }}>{horarioSol.replace("_", "-")}</span>
          </button>

          {/* Arestas BIM Wireframe */}
          <button
            type="button"
            onClick={() => setMostrarArestas(!mostrarArestas)}
            style={{
              backgroundColor: mostrarArestas ? "#1E293B" : "#0F172A",
              color: mostrarArestas ? "#FFFFFF" : "#94A3B8",
              border: mostrarArestas ? "1px solid #334155" : "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
            title="Alternar traçado de arestas técnicas BIM"
          >
            <Grid size={12} /> Arestas
          </button>

          {/* Plano de Corte Toggle */}
          <button
            type="button"
            onClick={() => setCorteAtivo(!corteAtivo)}
            style={{
              backgroundColor: corteAtivo ? "#1E293B" : "#0F172A",
              color: corteAtivo ? "#FFFFFF" : "#94A3B8",
              border: corteAtivo ? "1px solid #334155" : "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
            title="Ativar/Desativar plano de corte horizontal"
          >
            <Scissors size={12} /> {corteAtivo ? "Corte Ativo" : "Fatiar / Corte"}
          </button>

          {/* Auto Giro 360° */}
          <button
            type="button"
            onClick={() => setAutoGiro(!autoGiro)}
            style={{
              backgroundColor: autoGiro ? "#1E293B" : "#0F172A",
              color: autoGiro ? "#FFFFFF" : "#94A3B8",
              border: autoGiro ? "1px solid #334155" : "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
            }}
          >
            {autoGiro ? "⏸️ 360°" : "🔄 360°"}
          </button>

          {/* Upload IFC Local */}
          <input type="file" ref={fileInputRef} accept=".ifc" onChange={handleUploadIfc} style={{ display: "none" }} />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={carregandoIfc}
            style={{
              backgroundColor: "#0F172A",
              color: "#CBD5E1",
              border: "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
            title="Carregar arquivo IFC (STEP ISO 10303-21) do computador"
          >
            <Upload size={12} /> {carregandoIfc ? "Lendo..." : "Ler .IFC"}
          </button>

          {/* Tabela QTO / SINAPI Modal */}
          <button
            type="button"
            onClick={() => setModalQtoAberto(true)}
            style={{
              backgroundColor: "#1E293B",
              color: "#F8FAFC",
              border: "1px solid #334155",
              padding: "5px 12px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <FileCode size={12} color="#C5A059" /> QTO SINAPI
          </button>

          {/* Download IFC4 Oficial */}
          <button
            type="button"
            onClick={baixarArquivoIfcProjeto}
            style={{
              backgroundColor: "#0F172A",
              color: "#F8FAFC",
              border: "1px solid #334155",
              padding: "5px 12px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            title="Baixar modelo BIM em formato padrão IFC4 ISO 10303-21"
          >
            <Download size={12} /> Baixar IFC4 ({pavimentosAtual} Pav)
          </button>

          {/* Captura de Foto HD */}
          <button
            type="button"
            onClick={capturarRenderHd}
            disabled={capturando}
            style={{
              backgroundColor: "#0F172A",
              color: "#94A3B8",
              border: "1px solid #1E293B",
              padding: "5px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "5px",
            }}
            title="Exportar imagem do render 3D em alta resolução"
          >
            <Camera size={12} /> {capturando ? "Exportando..." : "Foto"}
          </button>
        </div>
      </div>

      {/* Sub-Barra de Pavimentos & LOD (Estética Minimalista) */}
      <div
        className="kytto-3d-subbar"
        style={{
          backgroundColor: "#080D1A",
          borderBottom: "1px solid #1E293B",
          padding: "7px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          fontSize: "11px",
        }}
      >
        {/* Seletor Rápido de Pavimentos */}
        <div style={{ display: "flex", alignItems: "center", gap: "5px", flexWrap: "wrap" }}>
          <span
            style={{
              color: "#64748B",
              fontWeight: "bold",
              fontSize: "10px",
              textTransform: "uppercase",
              marginRight: "4px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Building2 size={12} color="#C5A059" /> Gabarito:
          </span>
          {[
            { pav: 1, label: "1 Pav (Térreo)" },
            { pav: 2, label: "2 Pav (Sobrado)" },
            { pav: 4, label: "4 Pav (Comercial)" },
            { pav: 8, label: "8 Pav (Edifício)" },
            { pav: 16, label: "16 Pav (Torre)" },
            { pav: 32, label: "32 Pav (Alta Torre)" },
          ].map((item) => (
            <button
              key={item.pav}
              type="button"
              onClick={() => {
                setPavimentosAtual(item.pav);
                setPavimentoIsolado("todos");
              }}
              style={{
                backgroundColor: pavimentosAtual === item.pav ? "#1E293B" : "transparent",
                color: pavimentosAtual === item.pav ? "#FFFFFF" : "#94A3B8",
                fontWeight: pavimentosAtual === item.pav ? "bold" : "normal",
                border: pavimentosAtual === item.pav ? "1px solid #C5A059" : "1px solid #1E293B",
                padding: "3px 8px",
                borderRadius: "5px",
                fontSize: "10px",
                cursor: "pointer",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Seletor de Isolamento de Pavimento */}
        {pavimentosAtual > 1 && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "#64748B", fontSize: "10px", textTransform: "uppercase" }}>Isolar:</span>
            <select
              value={pavimentoIsolado === "todos" ? "todos" : String(pavimentoIsolado)}
              onChange={(e) => {
                const v = e.target.value;
                setPavimentoIsolado(v === "todos" ? "todos" : parseInt(v, 10));
              }}
              style={{
                backgroundColor: "#060A14",
                color: "#E2E8F0",
                border: "1px solid #334155",
                borderRadius: "5px",
                padding: "3px 6px",
                fontSize: "10px",
                outline: "none",
              }}
            >
              <option value="todos">Visão Global (Todos os {pavimentosAtual} Pavimentos)</option>
              <option value="0">Térreo (Cota 0.00m)</option>
              {Array.from({ length: pavimentosAtual - 1 }, (_, i) => i + 1).map((andar) => (
                <option key={andar} value={andar}>
                  Pavimento Tipo {andar < 9 ? `0${andar}` : andar} (Cota +{(andar * 2.9).toFixed(1)}m)
                </option>
              ))}
              <option value={pavimentosAtual}>Cobertura Técnica / Barrilete</option>
            </select>
          </div>
        )}

        {/* Câmeras Rápidas Doca & LOD */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {/* Câmeras Rápidas */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "2px",
              backgroundColor: "#060A14",
              padding: "2px 4px",
              borderRadius: "6px",
              border: "1px solid #1E293B",
            }}
          >
            {(["isometrica", "topo", "fachada", "lateral"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => moverCamera(pos)}
                style={{
                  backgroundColor: cameraPosAtual === pos ? "#1E293B" : "transparent",
                  color: cameraPosAtual === pos ? "#FFFFFF" : "#64748B",
                  fontWeight: cameraPosAtual === pos ? "bold" : "normal",
                  padding: "3px 6px",
                  borderRadius: "4px",
                  fontSize: "10px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {pos === "isometrica" ? "3D" : pos === "topo" ? "Topo" : pos === "fachada" ? "Frente" : "Lado"}
              </button>
            ))}
          </div>

          {/* LOD Segmented */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "2px",
              backgroundColor: "#060A14",
              padding: "2px 4px",
              borderRadius: "6px",
              border: "1px solid #1E293B",
              fontSize: "10px",
            }}
          >
            {(["lod200", "lod300", "lod350"] as const).map((nivel) => (
              <button
                key={nivel}
                type="button"
                onClick={() => setLod(nivel)}
                style={{
                  backgroundColor: lod === nivel ? "#1E293B" : "transparent",
                  color: lod === nivel ? "#FFFFFF" : "#64748B",
                  fontWeight: lod === nivel ? "bold" : "normal",
                  padding: "2px 5px",
                  borderRadius: "4px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {nivel.toUpperCase()}
              </button>
            ))}
          </div>

          {/* HUD Toggle */}
          <button
            type="button"
            onClick={() => setMostrarTelemetria(!mostrarTelemetria)}
            style={{
              backgroundColor: mostrarTelemetria ? "#1E293B" : "transparent",
              color: mostrarTelemetria ? "#FFFFFF" : "#64748B",
              border: "1px solid #1E293B",
              padding: "3px 8px",
              borderRadius: "5px",
              fontSize: "10px",
              fontWeight: "500",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
            title="Exibir telemetria técnica WebGL2"
          >
            <Activity size={11} /> {mostrarTelemetria ? "HUD Ativo" : "HUD FPS"}
          </button>
        </div>
      </div>

      {/* Barra de Controle de Altura de Corte (quando ativo) */}
      {corteAtivo && (
        <div
          style={{
            backgroundColor: "#111827",
            borderBottom: "1px solid #334155",
            padding: "6px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "#E2E8F0",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Scissors size={13} color="#94A3B8" />
            <span>
              Corte Horizontal: <strong>{alturaCorte.toFixed(2)} m</strong> acima do piso
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "45%", maxWidth: "260px" }}>
            <input
              type="range"
              min="0.3"
              max={Math.max(3.5, pavimentosAtual * 3.0)}
              step="0.05"
              value={alturaCorte}
              onChange={(e) => setAlturaCorte(parseFloat(e.target.value))}
              style={{ width: "100%", accentColor: "#94A3B8", cursor: "pointer" }}
            />
            <button
              type="button"
              onClick={() => setCorteAtivo(false)}
              style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer", fontWeight: "bold" }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Canvas 3D Interativo */}
      <div
        className="kytto-3d-canvas-wrap"
        style={{
          position: "relative",
          width: "100%",
          height: "580px",
          background: "radial-gradient(circle at center, #0B1120 0%, #070B14 100%)",
          cursor: "grab",
        }}
      >
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

        {/* Telemetria WebGL HUD Flutuante (Minimalista Monocromático) */}
        {mostrarTelemetria && (
          <div
            className="kytto-3d-hud-card"
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 20,
              pointerEvents: "none",
              backgroundColor: "rgba(11, 17, 32, 0.92)",
              backdropFilter: "blur(12px)",
              border: "1px solid #1E293B",
              borderRadius: "10px",
              padding: "10px 14px",
              color: "#FFFFFF",
              minWidth: "200px",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                borderBottom: "1px solid #1E293B",
                paddingBottom: "5px",
                marginBottom: "6px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  color: "#E2E8F0",
                  fontWeight: "bold",
                  fontSize: "10px",
                  letterSpacing: "0.5px",
                  textTransform: "uppercase",
                }}
              >
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                Telemetria WebGL2
              </div>
              <span style={{ fontFamily: "monospace", fontSize: "9px", color: "#64748B" }}>Three.js r186</span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "6px",
                fontSize: "10px",
                fontFamily: "monospace",
              }}
            >
              <div>
                <span
                  style={{
                    color: "#64748B",
                    display: "block",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Taxa Quadros:
                </span>
                <span style={{ color: "#FFFFFF", fontWeight: "bold" }}>{statsFps.fps} FPS</span>
              </div>
              <div>
                <span
                  style={{
                    color: "#64748B",
                    display: "block",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Frame Time:
                </span>
                <span style={{ color: "#FFFFFF" }}>{statsFps.frameMs.toFixed(2)} ms</span>
              </div>
              <div>
                <span
                  style={{
                    color: "#64748B",
                    display: "block",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Draw Calls:
                </span>
                <span style={{ color: "#CBD5E1" }}>{statsFps.drawCalls}</span>
              </div>
              <div>
                <span
                  style={{
                    color: "#64748B",
                    display: "block",
                    fontSize: "9px",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Polígonos:
                </span>
                <span style={{ color: "#CBD5E1" }}>{statsFps.triangles.toLocaleString("pt-BR")}</span>
              </div>
            </div>
            <div
              style={{
                marginTop: "6px",
                paddingTop: "5px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "9px",
                color: "#64748B",
              }}
            >
              <span>Gabarito: {pavimentosAtual} pav.</span>
              <span>Sol: {horarioSol.replace("_", "-")}</span>
            </div>
          </div>
        )}

        {/* Legenda Informativa no Canto Inferior Esquerdo */}
        <div
          className="kytto-3d-info-card"
          style={{
            position: "absolute",
            bottom: 14,
            left: 14,
            zIndex: 20,
            pointerEvents: "none",
            backgroundColor: "rgba(11, 17, 32, 0.92)",
            backdropFilter: "blur(12px)",
            border: "1px solid #1E293B",
            borderRadius: "10px",
            padding: "10px 14px",
            maxWidth: "380px",
            color: "#FFFFFF",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.5)",
          }}
        >
          <div
            style={{
              color: "#C5A059",
              fontSize: "10px",
              fontWeight: "bold",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "2px",
            }}
          >
            BIM LOD 350 · Guimarães Construtora
          </div>
          <div
            style={{
              color: "#FFFFFF",
              fontSize: "12px",
              fontWeight: "bold",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nomeProjeto}
          </div>
          <div style={{ color: "#94A3B8", fontSize: "10px", marginTop: "2px" }}>
            Área: <strong style={{ color: "#FFFFFF" }}>{(area * pavimentosAtual).toFixed(1)} m²</strong> · {larguraM}m ×{" "}
            {comprimentoM}m · {pavimentosAtual} Pav. · {cidadeDestino}/MT
          </div>

          {modo === "raio_x_mep" && (
            <div
              style={{
                marginTop: "6px",
                paddingTop: "6px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                flexWrap: "wrap",
                gap: "6px",
                fontSize: "10px",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#38BDF8" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#38BDF8" }} /> Água
                Fria
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#FBBF24" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#FBBF24" }} />{" "}
                Elétrica
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#94A3B8" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#64748B" }} />{" "}
                Estrutura
              </span>
            </div>
          )}
        </div>

        {/* Dica de Inspeção no Canto Inferior Direito */}
        <div
          style={{
            position: "absolute",
            bottom: 14,
            right: 14,
            pointerEvents: "none",
            backgroundColor: "rgba(11, 17, 32, 0.85)",
            backdropFilter: "blur(6px)",
            border: "1px solid #1E293B",
            borderRadius: "6px",
            padding: "5px 10px",
            fontSize: "10px",
            color: "#64748B",
          }}
        >
          💡 Clique em qualquer elemento para inspecionar BIM LOD 350 &amp; SINAPI
        </div>

        {/* Drawer de Inspeção BIM LOD 350 */}
        {elementoBimSelecionado && (
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              zIndex: 30,
              width: "360px",
              maxWidth: "calc(100vw - 32px)",
              backgroundColor: "rgba(11, 17, 32, 0.98)",
              backdropFilter: "blur(16px)",
              border: "1px solid #334155",
              borderRadius: "12px",
              padding: "14px",
              color: "#FFFFFF",
              boxShadow: "0 16px 36px rgba(0,0,0,0.7)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "8px",
                borderBottom: "1px solid #1E293B",
                paddingBottom: "8px",
                marginBottom: "8px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "3px" }}>
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "9px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      backgroundColor: "#1E293B",
                      color: "#C5A059",
                    }}
                  >
                    {elementoBimSelecionado.disciplina}
                  </span>
                  <span
                    style={{
                      padding: "2px 5px",
                      borderRadius: "4px",
                      fontSize: "9px",
                      fontFamily: "monospace",
                      backgroundColor: "#060A14",
                      color: "#94A3B8",
                    }}
                  >
                    {elementoBimSelecionado.tipoIfc}
                  </span>
                </div>
                <h4 style={{ color: "#FFFFFF", fontSize: "13px", fontWeight: "bold", margin: 0, lineHeight: 1.3 }}>
                  {elementoBimSelecionado.nome}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setElementoBimSelecionado(null)}
                style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: "4px" }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "11px" }}>
              <div
                style={{ backgroundColor: "#060A14", borderRadius: "6px", padding: "8px", border: "1px solid #1E293B" }}
              >
                <span style={{ color: "#64748B", display: "block", fontSize: "10px", marginBottom: "2px" }}>
                  Dimensões:
                </span>
                <span style={{ color: "#E2E8F0", fontFamily: "monospace", fontSize: "10px" }}>
                  {elementoBimSelecionado.dimensoesStr}
                </span>
              </div>

              <div
                style={{ backgroundColor: "#060A14", borderRadius: "6px", padding: "8px", border: "1px solid #1E293B" }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "2px",
                  }}
                >
                  <span
                    style={{
                      color: "#C5A059",
                      fontWeight: "bold",
                      fontSize: "10px",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CheckCircle2 size={11} /> SINAPI {elementoBimSelecionado.codigoSinapi}
                  </span>
                  <button
                    type="button"
                    onClick={() => copiarCodigoSinapi(elementoBimSelecionado.codigoSinapi)}
                    style={{
                      fontSize: "9px",
                      color: "#94A3B8",
                      background: "#1E293B",
                      border: "none",
                      borderRadius: "3px",
                      padding: "2px 5px",
                      cursor: "pointer",
                    }}
                  >
                    {copiadoSinapi ? "Copiado" : "Copiar"}
                  </button>
                </div>
                <p style={{ color: "#CBD5E1", fontSize: "10px", lineHeight: 1.3, margin: "2px 0" }}>
                  {elementoBimSelecionado.descricaoSinapi}
                </p>
                <div
                  style={{
                    marginTop: "6px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "10px",
                    paddingTop: "5px",
                    borderTop: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#64748B" }}>Custo Unitário:</span>
                  <strong style={{ color: "#FFFFFF", fontFamily: "monospace" }}>
                    R$ {elementoBimSelecionado.custoUnitarioReais.toFixed(2)}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "10px",
                    marginTop: "2px",
                  }}
                >
                  <span style={{ color: "#64748B" }}>Total Estimado:</span>
                  <strong style={{ color: "#C5A059", fontFamily: "monospace" }}>
                    R$ {elementoBimSelecionado.custoTotalReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              <div
                style={{ backgroundColor: "#060A14", borderRadius: "6px", padding: "8px", border: "1px solid #1E293B" }}
              >
                <span style={{ color: "#64748B", display: "block", fontSize: "9px", textTransform: "uppercase" }}>
                  Especificação Técnica:
                </span>
                <p style={{ color: "#94A3B8", fontSize: "10px", lineHeight: 1.3, margin: 0 }}>
                  {elementoBimSelecionado.detalheTecnico}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODAL ANALÍTICO QTO & PARSER BIM IFC (Minimalista Corporativo) */}
      {modalQtoAberto && (
        <div
          className="kytto-3d-modal-overlay"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            backgroundColor: "rgba(0, 0, 0, 0.85)",
            backdropFilter: "blur(12px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            boxSizing: "border-box",
          }}
        >
          <div
            className="kytto-3d-modal-dialog"
            style={{
              backgroundColor: "#0B1120",
              border: "1px solid #1E293B",
              borderRadius: "14px",
              maxWidth: "920px",
              width: "100%",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 24px 64px rgba(0, 0, 0, 0.8)",
              overflow: "hidden",
              color: "#FFFFFF",
            }}
          >
            {/* Cabeçalho */}
            <div
              style={{
                padding: "14px 20px",
                borderBottom: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#070B14",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "8px",
                    backgroundColor: "#1E293B",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#C5A059",
                  }}
                >
                  <FileCode size={18} />
                </div>
                <div>
                  <h3 style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: "bold", margin: 0 }}>
                    Quantity Takeoff (QTO) &amp; Orçamento Paramétrico SINAPI-MT
                  </h3>
                  <p style={{ color: "#64748B", fontSize: "11px", margin: "2px 0 0 0" }}>
                    Extração automatizada de quantitativos físicos vinculados ao banco SINAPI Caixa Econômica Federal
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalQtoAberto(false)}
                style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: "4px" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Conteúdo */}
            <div
              style={{ padding: "18px 20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}
            >
              {/* Resumo */}
              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}
              >
                <div
                  style={{
                    backgroundColor: "#060A14",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#64748B", fontSize: "10px", display: "block" }}>Esquema BIM:</span>
                  <strong style={{ color: "#FFFFFF", fontSize: "12px" }}>
                    {relatorioQtoCustom?.versaoEsquemaIfc || "IFC4 (ISO 10303-21)"}
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#060A14",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#64748B", fontSize: "10px", display: "block" }}>Área Construída:</span>
                  <strong style={{ color: "#FFFFFF", fontSize: "12px" }}>
                    {(area * pavimentosAtual).toFixed(1)} m² ({pavimentosAtual} Pav.)
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#060A14",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#64748B", fontSize: "10px", display: "block" }}>Motor de Modelagem:</span>
                  <strong
                    style={{
                      color: "#FFFFFF",
                      fontSize: "12px",
                      display: "block",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {relatorioQtoCustom?.autorOuSoftwareModelagem || "Guimarães BIM Engine 2026"}
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#060A14",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#64748B", fontSize: "10px", display: "block" }}>
                    Orçamento Paramétrico QTO:
                  </span>
                  <strong style={{ color: "#C5A059", fontSize: "13px" }}>
                    R${" "}
                    {(
                      (relatorioQtoCustom?.orcamentoParametricoEstimadoSinapiCentavos ||
                        area * pavimentosAtual * 1748.32 * 100) / 100
                    ).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              {/* Tabela De-Para */}
              <div>
                <h4
                  style={{
                    color: "#FFFFFF",
                    fontSize: "12px",
                    fontWeight: "bold",
                    marginBottom: "8px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Layers size={14} color="#C5A059" />
                  Mapeamento Paramétrico De-Para: Classes IFC → Composições Unitárias SINAPI-MT
                </h4>
                <div style={{ overflowX: "auto", borderRadius: "8px", border: "1px solid #1E293B" }}>
                  <table
                    style={{
                      width: "100%",
                      textAlign: "left",
                      fontSize: "10px",
                      color: "#CBD5E1",
                      borderCollapse: "collapse",
                    }}
                  >
                    <thead
                      style={{
                        backgroundColor: "#070B14",
                        color: "#64748B",
                        fontWeight: "600",
                        borderBottom: "1px solid #1E293B",
                      }}
                    >
                      <tr>
                        <th style={{ padding: "8px 10px" }}>Classe IFC</th>
                        <th style={{ padding: "8px 10px" }}>Código SINAPI</th>
                        <th style={{ padding: "8px 10px" }}>Descrição da Composição Caixa</th>
                        <th style={{ padding: "8px 10px" }}>Unidade</th>
                        <th style={{ padding: "8px 10px", textAlign: "right" }}>Custo Unitário Ref.</th>
                      </tr>
                    </thead>
                    <tbody style={{ backgroundColor: "#0B1120", fontFamily: "monospace" }}>
                      {Object.entries(TABELA_DEPARA_IFC_SINAPI_MT).map(([classe, info]) => (
                        <tr key={classe} style={{ borderBottom: "1px solid #1E293B" }}>
                          <td style={{ padding: "7px 10px", fontWeight: "bold", color: "#E2E8F0" }}>{classe}</td>
                          <td style={{ padding: "7px 10px" }}>
                            <span
                              style={{
                                backgroundColor: "#1E293B",
                                color: "#FFFFFF",
                                padding: "1px 5px",
                                borderRadius: "3px",
                              }}
                            >
                              {info.codigoSinapi}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "7px 10px",
                              color: "#94A3B8",
                              fontFamily: "sans-serif",
                              maxWidth: "340px",
                            }}
                          >
                            {info.descricao}
                          </td>
                          <td style={{ padding: "7px 10px", color: "#64748B" }}>{info.unidadeMedida}</td>
                          <td style={{ padding: "7px 10px", textAlign: "right", color: "#FFFFFF", fontWeight: "bold" }}>
                            R$ {(info.custoUnitarioReferenciaCentavos / 100).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Rodapé */}
            <div
              style={{
                padding: "12px 20px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#070B14",
              }}
            >
              <span style={{ color: "#64748B", fontSize: "10px" }}>
                Base: SINAPI Caixa Econômica Federal · Tangará da Serra/MT
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  onClick={exportarQtoCsv}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    fontWeight: "600",
                    backgroundColor: "#1E293B",
                    color: "#FFFFFF",
                    border: "1px solid #334155",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                  title="Exportar planilha analítica de quantitativos em formato CSV Excel"
                >
                  <Download size={12} /> Exportar Planilha QTO (.CSV)
                </button>
                <button
                  type="button"
                  onClick={baixarArquivoIfcProjeto}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    fontWeight: "600",
                    backgroundColor: "#1E293B",
                    color: "#FFFFFF",
                    border: "1px solid #334155",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <Download size={12} /> Baixar Arquivo IFC4 ({pavimentosAtual} Pav)
                </button>
                <button
                  type="button"
                  onClick={() => setModalQtoAberto(false)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    fontSize: "10px",
                    backgroundColor: "transparent",
                    color: "#64748B",
                    border: "1px solid #1E293B",
                    cursor: "pointer",
                  }}
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
