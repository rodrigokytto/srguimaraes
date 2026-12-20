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
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode,
  Layers,
  Scissors,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type ModoVisualizacao3D = "arquitetura" | "raio_x_mep" | "corte_humanizado";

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

  // Estados principais
  const [modo, setModo] = useState<ModoVisualizacao3D>("arquitetura");
  const [autoGiro, setAutoGiro] = useState(false);
  const [capturando, setCapturando] = useState(false);
  const [cameraPosAtual, setCameraPosAtual] = useState<"isometrica" | "topo" | "fachada" | "interna">("isometrica");

  // Multi-Pavimentos & Isolamento
  const [pavimentosAtual, setPavimentosAtual] = useState<number>(Math.max(1, pavimentosInicial));
  const [pavimentoIsolado, setPavimentoIsolado] = useState<number | "todos">("todos");

  // Nível de Detalhe (LOD) & Telemetria WebGL HUD
  const [lod, setLod] = useState<"lod200" | "lod300" | "lod350">("lod350");
  const [mostrarTelemetria, setMostrarTelemetria] = useState(true);
  const [statsFps, setStatsFps] = useState({
    fps: 120,
    frameMs: 0.08,
    drawCalls: 14,
    triangles: 1200,
    geometries: 18,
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
  const [alturaCorte, setAlturaCorte] = useState(1.4); // metros a partir da base

  // Inspeção de Entidade BIM Selecionada
  const [elementoBimSelecionado, setElementoBimSelecionado] = useState<DadosElementoBim3D | null>(null);
  const [copiadoSinapi, setCopiadoSinapi] = useState(false);

  // Modal / Drawer de Relatório QTO / IFC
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
    const height = Math.max(500, container.clientHeight || 560);

    // 1. Criar Cena e Iluminação
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#080D1A");
    scene.fog = new THREE.FogExp2("#080D1A", 0.008);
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

    // Renderer com suporte a Local Clipping
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = corteAtivo;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Controles Orbitais
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // Não passa do chão
    controls.minDistance = 3;
    controls.maxDistance = 250;
    controls.target.set(larguraM / 2, centroY, comprimentoM / 2);
    controlsRef.current = controls;

    // Luzes
    const luzAmbiente = new THREE.AmbientLight("#F1F5F9", 0.9);
    scene.add(luzAmbiente);

    const luzSol = new THREE.DirectionalLight("#FFFBEB", 1.8);
    luzSol.position.set(larguraM * 2.2, Math.max(30, alturaTotalEdificacao * 2.5), comprimentoM * 2.5);
    luzSol.castShadow = true;
    luzSol.shadow.mapSize.width = 2048;
    luzSol.shadow.mapSize.height = 2048;
    luzSol.shadow.camera.near = 0.5;
    luzSol.shadow.camera.far = 250;
    const d = Math.max(larguraM, comprimentoM, alturaTotalEdificacao) * 1.8;
    luzSol.shadow.camera.left = -d;
    luzSol.shadow.camera.right = d;
    luzSol.shadow.camera.top = d;
    luzSol.shadow.camera.bottom = -d;
    scene.add(luzSol);

    // Luz de preenchimento suave azulada
    const luzPreenchimento = new THREE.DirectionalLight("#38BDF8", 0.45);
    luzPreenchimento.position.set(-larguraM, Math.max(20, alturaTotalEdificacao * 1.5), -comprimentoM);
    scene.add(luzPreenchimento);

    // ==========================================
    // CONSTRUÇÃO PROCEDURAL BIM DA EDIFICAÇÃO
    // ==========================================

    // 1. TERRENO E CALÇADAS
    const matGrama = new THREE.MeshStandardMaterial({ color: "#166534", roughness: 0.95 });
    const geoTerreno = new THREE.PlaneGeometry(larguraM * 4.0, comprimentoM * 4.0);
    const terreno = new THREE.Mesh(geoTerreno, matGrama);
    terreno.rotation.x = -Math.PI / 2;
    terreno.position.set(larguraM / 2, -0.05, comprimentoM / 2);
    terreno.receiveShadow = true;
    scene.add(terreno);

    // Calçada / Piso Externo Intertravado
    const matCalcada = new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.75 });
    const geoCalcada = new THREE.BoxGeometry(larguraM + 3.0, 0.1, comprimentoM + 3.0);
    const calcada = new THREE.Mesh(geoCalcada, matCalcada);
    calcada.position.set(larguraM / 2, 0.05, comprimentoM / 2);
    calcada.receiveShadow = true;
    scene.add(calcada);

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

    // Materiais compartilhados
    const matConcreto = new THREE.MeshStandardMaterial({
      color: "#64748B",
      roughness: 0.7,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matPiso = new THREE.MeshStandardMaterial({
      color: "#F8FAFC",
      roughness: 0.25,
      metalness: 0.1,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matParede = new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      roughness: 0.85,
      clippingPlanes: corteAtivo ? [clippingPlane] : [],
    });

    const matVidro = new THREE.MeshStandardMaterial({
      color: "#93C5FD",
      transparent: true,
      opacity: 0.5,
      roughness: 0.1,
    });

    const matPorta = new THREE.MeshStandardMaterial({ color: "#78350F", roughness: 0.4 });
    const matTuboAgua = new THREE.MeshStandardMaterial({ color: "#2563EB", roughness: 0.25, metalness: 0.3 });

    // Posições Padrão de Pilares na Grelha Estrutural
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

    const espParede = 0.15; // 15cm

    // ==========================================
    // MODO CASO 1: EDIFICAÇÃO DE 1 PAVIMENTO
    // ==========================================
    if (pavimentosAtual === 1) {
      // Radier
      const geoPiso = new THREE.BoxGeometry(larguraM, 0.12, comprimentoM);
      const piso = new THREE.Mesh(geoPiso, matPiso);
      piso.position.set(larguraM / 2, 0.11, comprimentoM / 2);
      piso.receiveShadow = true;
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

      // Paredes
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

      // Porta Principal Pivotante
      const geoPorta = new THREE.BoxGeometry(larguraM * 0.2 - 0.04, 2.3, 0.06);
      const porta = new THREE.Mesh(geoPorta, matPorta);
      porta.position.set(larguraM * 0.5, 2.3 / 2 + 0.12, espParede / 2);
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

      // Janela Sala
      const geoJanela = new THREE.BoxGeometry(2.0, 1.2, 0.08);
      const janela = new THREE.Mesh(geoJanela, matVidro);
      janela.position.set(larguraM * 0.75, 1.0 + 1.2 / 2 + 0.12, espParede / 2);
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
      const matQdc = new THREE.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.6 });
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
      const matCama = new THREE.MeshStandardMaterial({ color: "#2563EB", roughness: 0.6 });
      const geoCama = new THREE.BoxGeometry(1.6, 0.45, 2.0);
      const cama = new THREE.Mesh(geoCama, matCama);
      cama.position.set(larguraM * 0.22, 0.35, comprimentoM * 0.8);
      cama.castShadow = true;
      grupoMobiliario.add(cama);

      // Cobertura 1 Pavimento
      const geoPlatibanda = new THREE.BoxGeometry(larguraM + 0.3, 0.4, comprimentoM + 0.3);
      const platibanda = new THREE.Mesh(geoPlatibanda, matConcreto);
      platibanda.position.set(larguraM / 2, alturaPeDireito + 0.32, comprimentoM / 2);
      grupoCobertura.add(platibanda);

      const geoTelhado = new THREE.BoxGeometry(larguraM * 0.92, 0.08, comprimentoM * 0.92);
      const matTelhado = new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.5 });
      const telhado = new THREE.Mesh(geoTelhado, matTelhado);
      telhado.position.set(larguraM / 2, alturaPeDireito + 0.2, comprimentoM / 2);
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
      // MODO CASO 2: EDIFÍCIO MULTI-PAVIMENTOS
      // (Sobrado, Comercial, Edifício 8..32 Andares)
      // ==========================================
      const pilarL = 0.25;

      for (let k = 0; k < pavimentosAtual; k++) {
        // Se houver pavimento isolado, pula renderização dos outros andares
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
        posicoesPilares.forEach((p, _idxP) => {
          const geoCol = new THREE.BoxGeometry(pilarL, alturaPeDireito, pilarL);
          const col = new THREE.Mesh(geoCol, matConcreto);
          col.position.set(p.px, yBase + alturaPeDireito / 2 + 0.12, p.pz);
          col.castShadow = true;
          col.receiveShadow = true;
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
        // Viga Frontal e Traseira
        const geoVigaLong = new THREE.BoxGeometry(larguraM, vigaH, vigaW);
        const vigaFrontal = new THREE.Mesh(geoVigaLong, matConcreto);
        vigaFrontal.position.set(larguraM / 2, yBase + alturaPeDireito + 0.05, espParede / 2);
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
        grupoEstrutura.add(vigaTraseira);

        // 4. Paredes Perimétricas do Pavimento k (IfcWallStandardCase)
        const criarParedeAndar = (x: number, z: number, w: number, d: number, h: number, nomeParede: string) => {
          const geo = new THREE.BoxGeometry(w, h, d);
          const mesh = new THREE.Mesh(geo, matParede);
          mesh.position.set(x + w / 2, yBase + h / 2 + 0.12, z + d / 2);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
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

        // Paredes Perimétricas do Andar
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
        // Fachada com abertura de esquadrias
        criarParedeAndar(0, 0, larguraM * 0.35, espParede, alturaPeDireito, "Parede Fachada Esquerda");
        criarParedeAndar(larguraM * 0.65, 0, larguraM * 0.35, espParede, alturaPeDireito, "Parede Fachada Direita");

        // Parede interna divisória de circulação
        criarParedeAndar(
          larguraM * 0.48,
          0,
          espParede,
          comprimentoM * 0.7,
          alturaPeDireito,
          "Parede Circulação / Hall",
        );

        // 5. Esquadrias do Pavimento k (IfcWindow / IfcDoor)
        const geoJanelaAndar = new THREE.BoxGeometry(larguraM * 0.3, 1.3, 0.08);
        const janelaAndar = new THREE.Mesh(geoJanelaAndar, matVidro);
        janelaAndar.position.set(larguraM * 0.5, yBase + 1.1 + 0.65 + 0.12, espParede / 2);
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

        // 6. Instalações Prediais MEP por Andar (se LOD >= 300)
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

      // 7. Cobertura Técnica, Platibanda & Barrilete no Topo do Edifício
      if (pavimentoIsolado === "todos" || pavimentoIsolado === pavimentosAtual) {
        const yTopo = pavimentosAtual * alturaPeDireito;

        // Laje de Cobertura Impermeabilizada
        const geoLajeTopo = new THREE.BoxGeometry(larguraM + 0.2, 0.15, comprimentoM + 0.2);
        const lajeTopo = new THREE.Mesh(geoLajeTopo, matConcreto);
        lajeTopo.position.set(larguraM / 2, yTopo + 0.08, comprimentoM / 2);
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

        // Platibanda Perimetral do Topo
        const geoPlatibandaTopo = new THREE.BoxGeometry(larguraM + 0.4, 0.9, comprimentoM + 0.4);
        const platibandaTopo = new THREE.Mesh(geoPlatibandaTopo, matConcreto);
        platibandaTopo.position.set(larguraM / 2, yTopo + 0.5, comprimentoM / 2);
        grupoCobertura.add(platibandaTopo);

        // Casa de Máquinas / Barrilete / Caixas d'água de grande porte
        const geoCaixaPredial = new THREE.CylinderGeometry(1.2, 1.2, 1.6, 24);
        const matCaixaPredial = new THREE.MeshStandardMaterial({ color: "#0284C7", roughness: 0.3 });
        const caixaPredial1 = new THREE.Mesh(geoCaixaPredial, matCaixaPredial);
        caixaPredial1.position.set(larguraM * 0.35, yTopo + 1.4, comprimentoM * 0.4);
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
        caixaPredial2.position.set(larguraM * 0.65, yTopo + 1.4, comprimentoM * 0.4);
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

      // Encontra o primeiro objeto que contenha dados BIM
      for (const hit of intersects) {
        if (hit.object instanceof THREE.Mesh && hit.object.userData && hit.object.userData.tipoIfc) {
          const dados = hit.object.userData as DadosElementoBim3D;
          setElementoBimSelecionado(dados);

          // Efeito de destaque no elemento clicado
          if (meshHighlightRef.current?.material) {
            (meshHighlightRef.current.material as any).emissive?.setHex(0x000000);
          }
          if (hit.object.material && (hit.object.material as any).emissive) {
            (hit.object.material as any).emissive.setHex(0x38bdf8);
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
          controlsRef.current.autoRotateSpeed = 1.6;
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
      const h = Math.max(500, container.clientHeight || 560);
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
          obj.material.opacity = 0.2;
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
  function moverCamera(posicao: "isometrica" | "topo" | "fachada" | "interna") {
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

  // Download do arquivo IFC4 Oficial do Projeto (Single ou Multi-Pavimentos)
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
        backgroundColor: "#080D1A",
        border: "1px solid #1E293B",
        borderRadius: "16px",
        overflow: "hidden",
        boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
        position: "relative",
        width: "100%",
        fontFamily: "inherit",
      }}
    >
      {/* Barra de Ferramentas Superior do Modelo 3D */}
      <div
        className="kytto-3d-toolbar-top"
        style={{
          backgroundColor: "#0B132B",
          borderBottom: "1px solid #1E293B",
          padding: "12px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
        }}
      >
        {/* Seletor de Modos Principais */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: "#080D1A",
            padding: "5px 8px",
            borderRadius: "10px",
            border: "1px solid #1E293B",
          }}
        >
          <button
            type="button"
            onClick={() => setModo("arquitetura")}
            style={{
              background: modo === "arquitetura" ? "linear-gradient(135deg, #C5A059 0%, #D4AF37 100%)" : "transparent",
              color: modo === "arquitetura" ? "#080D1A" : "#94A3B8",
              fontWeight: modo === "arquitetura" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "7px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            🏛️ Maquete 3D
          </button>
          <button
            type="button"
            onClick={() => setModo("raio_x_mep")}
            style={{
              background: modo === "raio_x_mep" ? "linear-gradient(135deg, #0284C7 0%, #38BDF8 100%)" : "transparent",
              color: modo === "raio_x_mep" ? "#FFFFFF" : "#94A3B8",
              fontWeight: modo === "raio_x_mep" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "7px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            🔬 Raio-X MEP (MEP Completo)
          </button>
          <button
            type="button"
            onClick={() => setModo("corte_humanizado")}
            style={{
              background:
                modo === "corte_humanizado" ? "linear-gradient(135deg, #059669 0%, #10B981 100%)" : "transparent",
              color: modo === "corte_humanizado" ? "#FFFFFF" : "#94A3B8",
              fontWeight: modo === "corte_humanizado" ? "bold" : "500",
              padding: "6px 12px",
              borderRadius: "7px",
              fontSize: "11px",
              border: "none",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            📐 Planta Humanizada
          </button>
        </div>

        {/* Disciplinas MEP Toggle */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            backgroundColor: "#080D1A",
            padding: "6px 12px",
            borderRadius: "10px",
            border: "1px solid #1E293B",
            fontSize: "11px",
            color: "#CBD5E1",
          }}
        >
          <span
            style={{
              fontSize: "10px",
              fontWeight: "bold",
              color: "#94A3B8",
              textTransform: "uppercase",
              marginRight: "4px",
            }}
          >
            Disciplinas:
          </span>
          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={disciplinas.arquitetura}
              onChange={(e) => setDisciplinas({ ...disciplinas, arquitetura: e.target.checked })}
            />
            ARQ
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", marginLeft: "6px" }}>
            <input
              type="checkbox"
              checked={disciplinas.estrutura}
              onChange={(e) => setDisciplinas({ ...disciplinas, estrutura: e.target.checked })}
            />
            EST
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", marginLeft: "6px" }}>
            <input
              type="checkbox"
              checked={disciplinas.hidraulica}
              onChange={(e) => setDisciplinas({ ...disciplinas, hidraulica: e.target.checked })}
            />
            HID
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", marginLeft: "6px" }}>
            <input
              type="checkbox"
              checked={disciplinas.eletrica}
              onChange={(e) => setDisciplinas({ ...disciplinas, eletrica: e.target.checked })}
            />
            ELE
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "4px", cursor: "pointer", marginLeft: "6px" }}>
            <input
              type="checkbox"
              checked={disciplinas.cobertura}
              onChange={(e) => setDisciplinas({ ...disciplinas, cobertura: e.target.checked })}
            />
            COB
          </label>
        </div>

        {/* Ferramentas de Câmera, Corte, BIM e Download */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Plano de Corte Toggle */}
          <button
            type="button"
            onClick={() => setCorteAtivo(!corteAtivo)}
            style={{
              backgroundColor: corteAtivo ? "rgba(244,63,94,0.2)" : "#0F172A",
              color: corteAtivo ? "#FDA4AF" : "#CBD5E1",
              border: corteAtivo ? "1px solid #F43F5E" : "1px solid #1E293B",
              padding: "6px 12px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            title="Ativar/Desativar plano de corte horizontal"
          >
            <Scissors size={13} /> {corteAtivo ? "Corte Ativo" : "Fatiar / Corte"}
          </button>

          {/* Câmeras Rápidas */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              backgroundColor: "#080D1A",
              padding: "4px 6px",
              borderRadius: "8px",
              border: "1px solid #1E293B",
            }}
          >
            {(["isometrica", "topo", "fachada"] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                title={pos === "isometrica" ? "Vista 3D" : pos === "topo" ? "Planta Topo" : "Fachada"}
                onClick={() => moverCamera(pos)}
                style={{
                  backgroundColor: cameraPosAtual === pos ? "#1E293B" : "transparent",
                  color: cameraPosAtual === pos ? "#FFFFFF" : "#94A3B8",
                  fontWeight: cameraPosAtual === pos ? "bold" : "500",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  fontSize: "11px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {pos === "isometrica" ? "3D" : pos === "topo" ? "Topo" : "Fachada"}
              </button>
            ))}
          </div>

          {/* Auto Giro 360° */}
          <button
            type="button"
            onClick={() => setAutoGiro(!autoGiro)}
            style={{
              backgroundColor: autoGiro ? "rgba(197,160,89,0.2)" : "#0F172A",
              color: autoGiro ? "#FDE047" : "#CBD5E1",
              border: autoGiro ? "1px solid #C5A059" : "1px solid #1E293B",
              padding: "6px 12px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "600",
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
              padding: "6px 12px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            title="Carregar arquivo IFC (STEP ISO 10303-21) do computador"
          >
            <Upload size={13} /> {carregandoIfc ? "Lendo..." : "Ler .IFC"}
          </button>

          {/* Tabela QTO / SINAPI Modal */}
          <button
            type="button"
            onClick={() => setModalQtoAberto(true)}
            style={{
              background: "linear-gradient(135deg, #4338CA 0%, #6366F1 100%)",
              color: "#FFFFFF",
              border: "none",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "bold",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 8px rgba(99,102,241,0.3)",
            }}
          >
            <FileCode size={13} /> QTO SINAPI
          </button>

          {/* Download IFC4 Oficial */}
          <button
            type="button"
            onClick={baixarArquivoIfcProjeto}
            style={{
              background: "linear-gradient(135deg, #B85828 0%, #E0531A 100%)",
              color: "#FFFFFF",
              border: "none",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "bold",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 8px rgba(224,83,26,0.3)",
            }}
            title="Baixar modelo BIM em formato padrão IFC4 ISO 10303-21"
          >
            <Download size={13} /> Baixar IFC4 ({pavimentosAtual} Pav)
          </button>

          {/* Captura de Foto HD */}
          <button
            type="button"
            onClick={capturarRenderHd}
            disabled={capturando}
            style={{
              background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
              color: "#FFFFFF",
              border: "none",
              padding: "6px 12px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "bold",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
            title="Exportar imagem do render 3D em alta resolução"
          >
            <Camera size={13} /> {capturando ? "Exportando..." : "Foto"}
          </button>
        </div>
      </div>

      {/* Sub-Barra de Pavimentos & LOD */}
      <div
        className="kytto-3d-subbar"
        style={{
          backgroundColor: "#060A14",
          borderBottom: "1px solid #1E293B",
          padding: "8px 16px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          fontSize: "11px",
        }}
      >
        {/* Seletor Rápido de Pavimentos */}
        <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <span
            style={{
              color: "#94A3B8",
              fontWeight: "bold",
              fontSize: "10px",
              textTransform: "uppercase",
              marginRight: "4px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Building2 size={13} color="#C5A059" /> Gabarito:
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
                backgroundColor: pavimentosAtual === item.pav ? "#C5A059" : "#0F172A",
                color: pavimentosAtual === item.pav ? "#080D1A" : "#94A3B8",
                fontWeight: pavimentosAtual === item.pav ? "800" : "500",
                border: pavimentosAtual === item.pav ? "1px solid #C5A059" : "1px solid #1E293B",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "11px",
                cursor: "pointer",
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Seletor de Isolamento de Pavimento (se pavimentosAtual > 1) */}
        {pavimentosAtual > 1 && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ color: "#94A3B8", fontSize: "11px" }}>Isolar Pavimento:</span>
            <select
              value={pavimentoIsolado === "todos" ? "todos" : String(pavimentoIsolado)}
              onChange={(e) => {
                const v = e.target.value;
                setPavimentoIsolado(v === "todos" ? "todos" : parseInt(v, 10));
              }}
              style={{
                backgroundColor: "#0F172A",
                color: "#E2E8F0",
                border: "1px solid #334155",
                borderRadius: "6px",
                padding: "4px 8px",
                fontSize: "11px",
                outline: "none",
              }}
            >
              <option value="todos">🌐 Visão Global (Todos os {pavimentosAtual} Pavimentos)</option>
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

        {/* Controles de LOD & Telemetria Toggle */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              backgroundColor: "#080D1A",
              padding: "3px 6px",
              borderRadius: "6px",
              border: "1px solid #1E293B",
              fontSize: "10px",
            }}
          >
            <span style={{ color: "#94A3B8", fontWeight: "bold" }}>LOD:</span>
            {(["lod200", "lod300", "lod350"] as const).map((nivel) => (
              <button
                key={nivel}
                type="button"
                onClick={() => setLod(nivel)}
                style={{
                  backgroundColor: lod === nivel ? "#C5A059" : "transparent",
                  color: lod === nivel ? "#080D1A" : "#94A3B8",
                  fontWeight: lod === nivel ? "bold" : "normal",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                {nivel.toUpperCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMostrarTelemetria(!mostrarTelemetria)}
            style={{
              backgroundColor: mostrarTelemetria ? "rgba(56,189,248,0.2)" : "#0F172A",
              color: mostrarTelemetria ? "#38BDF8" : "#94A3B8",
              border: mostrarTelemetria ? "1px solid #38BDF8" : "1px solid #1E293B",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: "600",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
            title="Exibir HUD de telemetria WebGL, Draw Calls e FPS em tempo real"
          >
            <Activity size={12} /> {mostrarTelemetria ? "HUD Ativo" : "HUD FPS"}
          </button>
        </div>
      </div>

      {/* Barra de Controle de Altura de Corte (quando ativo) */}
      {corteAtivo && (
        <div
          style={{
            backgroundColor: "rgba(76, 5, 25, 0.9)",
            borderBottom: "1px solid #E11D48",
            padding: "8px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "11px",
            color: "#FFE4E6",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "bold" }}>
            <Scissors size={14} color="#FDA4AF" />
            <span>
              Plano de Corte Horizontal: <strong>{alturaCorte.toFixed(2)} m</strong> acima do piso
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", width: "50%", maxWidth: "300px" }}>
            <input
              type="range"
              min="0.3"
              max={Math.max(3.5, pavimentosAtual * 3.0)}
              step="0.05"
              value={alturaCorte}
              onChange={(e) => setAlturaCorte(parseFloat(e.target.value))}
              style={{ width: "100%", cursor: "pointer" }}
            />
            <button
              type="button"
              onClick={() => setCorteAtivo(false)}
              style={{
                background: "none",
                border: "none",
                color: "#FDA4AF",
                cursor: "pointer",
                fontWeight: "bold",
                fontSize: "13px",
              }}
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
          background: "radial-gradient(circle at center, #0F172A 0%, #080D1A 100%)",
          cursor: "grab",
        }}
      >
        <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

        {/* Telemetria WebGL HUD Flutuante */}
        {mostrarTelemetria && (
          <div
            className="kytto-3d-hud-card"
            style={{
              position: "absolute",
              top: 14,
              left: 14,
              zIndex: 20,
              pointerEvents: "none",
              backgroundColor: "rgba(8, 13, 26, 0.94)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(56, 189, 248, 0.4)",
              borderRadius: 12,
              padding: "10px 14px",
              boxShadow: "0 12px 28px rgba(0, 0, 0, 0.5)",
              color: "#FFFFFF",
              minWidth: 220,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                borderBottom: "1px solid #1E293B",
                paddingBottom: "6px",
                marginBottom: "8px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  color: "#38BDF8",
                  fontWeight: "bold",
                  letterSpacing: "0.5px",
                  textTransform: "uppercase",
                  fontSize: "10px",
                }}
              >
                <Activity size={12} color="#38BDF8" /> Telemetria WebGL2
              </div>
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: "9px",
                  padding: "2px 6px",
                  borderRadius: "4px",
                  backgroundColor: "rgba(2, 132, 199, 0.2)",
                  color: "#38BDF8",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                }}
              >
                Three.js r186
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                fontSize: "11px",
                fontFamily: "monospace",
              }}
            >
              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    fontSize: "9px",
                    display: "block",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Taxa Quadros:
                </span>
                <span
                  style={{
                    fontWeight: "bold",
                    color: statsFps.fps >= 60 ? "#34D399" : statsFps.fps >= 30 ? "#FBBF24" : "#F87171",
                  }}
                >
                  {statsFps.fps} FPS
                </span>
              </div>
              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    fontSize: "9px",
                    display: "block",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Frame Time:
                </span>
                <span style={{ color: "#F8FAFC", fontWeight: "bold" }}>{statsFps.frameMs.toFixed(2)} ms</span>
              </div>
              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    fontSize: "9px",
                    display: "block",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Draw Calls:
                </span>
                <span style={{ color: "#FBBF24", fontWeight: "bold" }}>{statsFps.drawCalls}</span>
              </div>
              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    fontSize: "9px",
                    display: "block",
                    textTransform: "uppercase",
                    fontFamily: "sans-serif",
                  }}
                >
                  Polígonos:
                </span>
                <span style={{ color: "#F8FAFC", fontWeight: "bold" }}>
                  {statsFps.triangles.toLocaleString("pt-BR")}
                </span>
              </div>
            </div>
            <div
              style={{
                marginTop: "8px",
                paddingTop: "6px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontSize: "10px",
                color: "#94A3B8",
              }}
            >
              <span>
                Gabarito: <strong style={{ color: "#FFFFFF" }}>{pavimentosAtual} pav.</strong>
              </span>
              <span style={{ color: "#34D399", fontWeight: "500" }}>GPU Acelerada</span>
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
            backgroundColor: "rgba(8, 13, 26, 0.94)",
            backdropFilter: "blur(8px)",
            border: "1px solid #1E293B",
            borderRadius: 12,
            padding: "12px 16px",
            maxWidth: 420,
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.5)",
            color: "#FFFFFF",
          }}
        >
          <div
            style={{
              color: "#C5A059",
              fontSize: "11px",
              fontWeight: "bold",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "4px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: "#10B981",
                display: "inline-block",
              }}
            />
            BIM LOD 350 · Raycaster Interativo Ativo
          </div>
          <div
            style={{
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: "bold",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {nomeProjeto}
          </div>
          <div style={{ color: "#94A3B8", fontSize: "11px", marginTop: "4px" }}>
            Área: <strong style={{ color: "#F8FAFC" }}>{(area * pavimentosAtual).toFixed(1)} m²</strong> · {larguraM}m ×{" "}
            {comprimentoM}m · {pavimentosAtual} Pav. · {cidadeDestino}/MT
          </div>
          <div style={{ color: "#94A3B8", fontSize: "10px", marginTop: "2px" }}>
            Responsável: {responsavelTecnico} · {artRrtNumero}
          </div>

          {/* Legenda MEP no modo Raio-X */}
          {modo === "raio_x_mep" && (
            <div
              style={{
                marginTop: "8px",
                paddingTop: "8px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                fontSize: "11px",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#38BDF8", fontWeight: "500" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#38BDF8" }} /> Água
                Fria DN 25/50
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#FBBF24", fontWeight: "500" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#FBBF24" }} />{" "}
                Elétrica QDC
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#F97316", fontWeight: "500" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#F97316" }} />{" "}
                Esgoto DN 100
              </span>
              <span style={{ display: "flex", alignItems: "center", gap: "4px", color: "#94A3B8", fontWeight: "500" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: "#64748B" }} />{" "}
                Concreto Estrutural
              </span>
            </div>
          )}
        </div>

        {/* Instrução no Canto Inferior Direito */}
        <div
          style={{
            position: "absolute",
            bottom: 14,
            right: 14,
            pointerEvents: "none",
            backgroundColor: "rgba(8, 13, 26, 0.88)",
            backdropFilter: "blur(6px)",
            border: "1px solid #1E293B",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: "11px",
            color: "#94A3B8",
            display: "flex",
            alignItems: "center",
            gap: "6px",
          }}
        >
          <span>
            💡 <strong>Clique em qualquer elemento</strong> para inspecionar BIM LOD 350 &amp; SINAPI
          </span>
        </div>

        {/* ======================================================== */}
        {/* DRAWER / CARD FLUTUANTE DE INSPEÇÃO BIM LOD 350          */}
        {/* ======================================================== */}
        {elementoBimSelecionado && (
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              zIndex: 30,
              width: 380,
              maxWidth: "calc(100vw - 32px)",
              backgroundColor: "rgba(11, 19, 43, 0.97)",
              backdropFilter: "blur(16px)",
              border: "1px solid #E0531A",
              borderRadius: 16,
              padding: "16px",
              color: "#FFFFFF",
              boxShadow: "0 20px 40px rgba(0,0,0,0.7)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "8px",
                borderBottom: "1px solid #1E293B",
                paddingBottom: "10px",
                marginBottom: "10px",
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                  <span
                    style={{
                      padding: "2px 8px",
                      borderRadius: "4px",
                      fontSize: "10px",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      backgroundColor: "rgba(224,83,26,0.2)",
                      color: "#F97316",
                      border: "1px solid rgba(224,83,26,0.3)",
                    }}
                  >
                    {elementoBimSelecionado.disciplina}
                  </span>
                  <span
                    style={{
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "10px",
                      fontFamily: "monospace",
                      fontWeight: "bold",
                      backgroundColor: "#0F172A",
                      color: "#94A3B8",
                    }}
                  >
                    {elementoBimSelecionado.tipoIfc}
                  </span>
                </div>
                <h4 style={{ color: "#FFFFFF", fontSize: "14px", fontWeight: "bold", margin: 0, lineHeight: 1.3 }}>
                  {elementoBimSelecionado.nome}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setElementoBimSelecionado(null)}
                style={{ background: "none", border: "none", color: "#94A3B8", cursor: "pointer", padding: "4px" }}
                title="Fechar"
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.8)",
                  borderRadius: "8px",
                  padding: "10px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    display: "block",
                    fontSize: "11px",
                    fontWeight: "500",
                    marginBottom: "2px",
                  }}
                >
                  Dimensões &amp; Quantitativo:
                </span>
                <span style={{ color: "#F8FAFC", fontFamily: "monospace", fontSize: "11px" }}>
                  {elementoBimSelecionado.dimensoesStr}
                </span>
              </div>

              {/* Vínculo SINAPI-MT Oficial */}
              <div
                style={{
                  backgroundColor: "rgba(197, 160, 89, 0.08)",
                  borderRadius: "8px",
                  padding: "10px",
                  border: "1px solid rgba(197, 160, 89, 0.3)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: "4px",
                  }}
                >
                  <span
                    style={{
                      color: "#C5A059",
                      fontWeight: "bold",
                      fontSize: "11px",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    <CheckCircle2 size={12} /> Composição SINAPI-MT Vinculada
                  </span>
                  <button
                    type="button"
                    onClick={() => copiarCodigoSinapi(elementoBimSelecionado.codigoSinapi)}
                    style={{
                      fontSize: "10px",
                      color: "#FDE047",
                      background: "rgba(197,160,89,0.2)",
                      border: "none",
                      borderRadius: "4px",
                      padding: "2px 6px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                    }}
                  >
                    {copiadoSinapi ? <Check size={10} /> : <Copy size={10} />}
                    {copiadoSinapi ? "Copiado!" : `SINAPI ${elementoBimSelecionado.codigoSinapi}`}
                  </button>
                </div>
                <p style={{ color: "#E2E8F0", fontSize: "11px", lineHeight: 1.4, margin: "4px 0" }}>
                  {elementoBimSelecionado.descricaoSinapi}
                </p>
                <div
                  style={{
                    marginTop: "8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "11px",
                    paddingTop: "6px",
                    borderTop: "1px solid rgba(197,160,89,0.2)",
                  }}
                >
                  <span style={{ color: "#94A3B8" }}>Custo Unitário Referencial:</span>
                  <strong style={{ color: "#34D399", fontFamily: "monospace", fontWeight: "bold" }}>
                    R$ {elementoBimSelecionado.custoUnitarioReais.toFixed(2)} / {elementoBimSelecionado.unidade}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: "11px",
                    marginTop: "4px",
                  }}
                >
                  <span style={{ color: "#94A3B8" }}>Subtotal Estimado:</span>
                  <strong style={{ color: "#C5A059", fontFamily: "monospace", fontWeight: "bold" }}>
                    R$ {elementoBimSelecionado.custoTotalReais.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              <div
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.6)",
                  borderRadius: "8px",
                  padding: "10px",
                  border: "1px solid #1E293B",
                }}
              >
                <span
                  style={{
                    color: "#94A3B8",
                    display: "block",
                    fontSize: "10px",
                    fontWeight: "500",
                    marginBottom: "2px",
                    textTransform: "uppercase",
                    letterSpacing: "0.5px",
                  }}
                >
                  Especificação Guimarães Construtora:
                </span>
                <p style={{ color: "#CBD5E1", fontSize: "11px", lineHeight: 1.4, margin: 0 }}>
                  {elementoBimSelecionado.detalheTecnico}
                </p>
                <div style={{ marginTop: "6px", fontSize: "10px", color: "#64748B", fontFamily: "monospace" }}>
                  GUID IFC: {elementoBimSelecionado.idBim}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* MODAL ANALÍTICO QTO & PARSER BIM IFC                      */}
      {/* ======================================================== */}
      {modalQtoAberto && (
        <div
          className="kytto-3d-modal-overlay"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            backgroundColor: "rgba(0, 0, 0, 0.88)",
            backdropFilter: "blur(10px)",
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
              backgroundColor: "#0B132B",
              border: "1px solid #334155",
              borderRadius: "18px",
              maxWidth: "920px",
              width: "100%",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 30px 60px rgba(0, 0, 0, 0.7)",
              overflow: "hidden",
              color: "#FFFFFF",
            }}
          >
            {/* Cabeçalho do Modal */}
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#080D1A",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "12px",
                    backgroundColor: "rgba(197, 160, 89, 0.15)",
                    border: "1px solid rgba(197, 160, 89, 0.4)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#C5A059",
                  }}
                >
                  <FileCode size={22} />
                </div>
                <div>
                  <h3 style={{ color: "#FFFFFF", fontSize: "16px", fontWeight: "bold", margin: 0 }}>
                    Quantity Takeoff (QTO) &amp; Orçamento Paramétrico SINAPI-MT
                  </h3>
                  <p style={{ color: "#94A3B8", fontSize: "11px", margin: "2px 0 0 0" }}>
                    Extração automatizada de quantitativos físicos vinculados ao banco SINAPI Caixa Econômica Federal
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalQtoAberto(false)}
                style={{
                  background: "none",
                  border: "none",
                  color: "#94A3B8",
                  cursor: "pointer",
                  padding: "6px",
                  borderRadius: "6px",
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Conteúdo do Modal */}
            <div style={{ padding: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "20px" }}>
              {/* Resumo do Arquivo / Modelo */}
              <div
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}
              >
                <div
                  style={{
                    backgroundColor: "#080D1A",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#94A3B8", fontSize: "11px", display: "block", marginBottom: "4px" }}>
                    Esquema BIM:
                  </span>
                  <strong style={{ color: "#FFFFFF", fontSize: "13px" }}>
                    {relatorioQtoCustom?.versaoEsquemaIfc || "IFC4 (ISO 10303-21)"}
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#080D1A",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#94A3B8", fontSize: "11px", display: "block", marginBottom: "4px" }}>
                    Área Total Construída:
                  </span>
                  <strong style={{ color: "#C5A059", fontSize: "13px" }}>
                    {(area * pavimentosAtual).toFixed(1)} m² ({pavimentosAtual} Pav.)
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#080D1A",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#94A3B8", fontSize: "11px", display: "block", marginBottom: "4px" }}>
                    Software de Modelagem:
                  </span>
                  <strong
                    style={{
                      color: "#FFFFFF",
                      fontSize: "13px",
                      display: "block",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {relatorioQtoCustom?.autorOuSoftwareModelagem || "Guimarães BIM IFC Engine 2026"}
                  </strong>
                </div>
                <div
                  style={{
                    backgroundColor: "#080D1A",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    border: "1px solid #1E293B",
                  }}
                >
                  <span style={{ color: "#94A3B8", fontSize: "11px", display: "block", marginBottom: "4px" }}>
                    Orçamento Paramétrico QTO:
                  </span>
                  <strong style={{ color: "#34D399", fontSize: "13px" }}>
                    R${" "}
                    {(
                      (relatorioQtoCustom?.orcamentoParametricoEstimadoSinapiCentavos ||
                        area * pavimentosAtual * 1748.32 * 100) / 100
                    ).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>
                </div>
              </div>

              {/* Tabela De-Para IFC -> SINAPI-MT */}
              <div>
                <h4
                  style={{
                    color: "#FFFFFF",
                    fontSize: "13px",
                    fontWeight: "bold",
                    marginBottom: "12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <Layers size={16} color="#C5A059" />
                  Mapeamento Paramétrico De-Para: Classes IFC → Composições Unitárias SINAPI-MT
                </h4>
                <div style={{ overflowX: "auto", borderRadius: "10px", border: "1px solid #1E293B" }}>
                  <table
                    style={{
                      width: "100%",
                      textAlign: "left",
                      fontSize: "11px",
                      color: "#CBD5E1",
                      borderCollapse: "collapse",
                    }}
                  >
                    <thead
                      style={{
                        backgroundColor: "#080D1A",
                        color: "#94A3B8",
                        fontWeight: "600",
                        borderBottom: "1px solid #1E293B",
                      }}
                    >
                      <tr>
                        <th style={{ padding: "10px 12px" }}>Classe IFC</th>
                        <th style={{ padding: "10px 12px" }}>Código SINAPI</th>
                        <th style={{ padding: "10px 12px" }}>Descrição da Composição Caixa</th>
                        <th style={{ padding: "10px 12px" }}>Unidade</th>
                        <th style={{ padding: "10px 12px", textAlign: "right" }}>Custo Unitário Ref.</th>
                      </tr>
                    </thead>
                    <tbody style={{ backgroundColor: "rgba(8,13,26,0.6)", fontFamily: "monospace" }}>
                      {Object.entries(TABELA_DEPARA_IFC_SINAPI_MT).map(([classe, info]) => (
                        <tr key={classe} style={{ borderBottom: "1px solid #1E293B" }}>
                          <td style={{ padding: "8px 12px", fontWeight: "bold", color: "#C5A059" }}>{classe}</td>
                          <td style={{ padding: "8px 12px" }}>
                            <span
                              style={{
                                backgroundColor: "#0F172A",
                                color: "#E2E8F0",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontWeight: "bold",
                              }}
                            >
                              {info.codigoSinapi}
                            </span>
                          </td>
                          <td
                            style={{
                              padding: "8px 12px",
                              color: "#CBD5E1",
                              fontFamily: "sans-serif",
                              maxWidth: "360px",
                            }}
                          >
                            {info.descricao}
                          </td>
                          <td style={{ padding: "8px 12px", color: "#94A3B8" }}>{info.unidadeMedida}</td>
                          <td style={{ padding: "8px 12px", textAlign: "right", color: "#34D399", fontWeight: "bold" }}>
                            R$ {(info.custoUnitarioReferenciaCentavos / 100).toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Rodapé do Modal */}
            <div
              style={{
                padding: "14px 20px",
                borderTop: "1px solid #1E293B",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                backgroundColor: "#080D1A",
              }}
            >
              <span style={{ color: "#94A3B8", fontSize: "11px" }}>
                Base oficial: SINAPI Caixa Econômica Federal · Padrão R1-N Tangará da Serra/MT
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  onClick={exportarQtoCsv}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "linear-gradient(135deg, #059669 0%, #10B981 100%)",
                    color: "#FFFFFF",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                  title="Exportar planilha analítica de quantitativos em formato CSV Excel"
                >
                  <Download size={14} /> Exportar Planilha QTO (.CSV)
                </button>
                <button
                  type="button"
                  onClick={baixarArquivoIfcProjeto}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: "bold",
                    background: "linear-gradient(135deg, #B85828 0%, #E0531A 100%)",
                    color: "#FFFFFF",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Download size={14} /> Baixar Arquivo IFC4 ({pavimentosAtual} Pav)
                </button>
                <button
                  type="button"
                  onClick={() => setModalQtoAberto(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "11px",
                    fontWeight: "500",
                    backgroundColor: "#1E293B",
                    color: "#FFFFFF",
                    border: "none",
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
