import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

export type ModoVisualizacao3D = "arquitetura" | "raio_x_mep" | "corte_humanizado";

export interface PropsVisualizador3D {
  nomeProjeto: string;
  areaConstruidaM2: number;
  padraoConstrucao?: string;
  cidadeDestino?: string;
  responsavelTecnico?: string;
  ambientes?: Array<{ nome: string; areaM2: number }>;
}

export function Visualizador3DPlantaExecutiva({
  nomeProjeto,
  areaConstruidaM2,
  padraoConstrucao = "padrao",
  cidadeDestino = "Tangará da Serra",
  responsavelTecnico = "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D",
}: PropsVisualizador3D) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const [modo, setModo] = useState<ModoVisualizacao3D>("arquitetura");
  const [autoGiro, setAutoGiro] = useState(false);
  const [capturando, setCapturando] = useState(false);
  const [cameraPosAtual, setCameraPosAtual] = useState<"isometrica" | "topo" | "fachada" | "interna">("isometrica");

  // Grupos da cena 3D para controle de visibilidade por modo
  const grupoParedesRef = useRef<THREE.Group | null>(null);
  const grupoHidraulicoRef = useRef<THREE.Group | null>(null);
  const grupoEletricoRef = useRef<THREE.Group | null>(null);
  const grupoEstruturaRef = useRef<THREE.Group | null>(null);
  const grupoMobiliarioRef = useRef<THREE.Group | null>(null);
  const grupoCoberturaRef = useRef<THREE.Group | null>(null);

  const area = Math.max(35, areaConstruidaM2 || 75);
  const larguraM = Math.max(6, Math.round(Math.sqrt(area / 1.35) * 10) / 10);
  const comprimentoM = Math.max(8, Math.round((area / larguraM) * 10) / 10);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = Math.max(500, container.clientHeight || 560);

    // 1. Criar Cena e Iluminação
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0B132B");
    scene.fog = new THREE.FogExp2("#0B132B", 0.015);
    sceneRef.current = scene;

    // Câmera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 500);
    camera.position.set(larguraM * 1.5, Math.max(12, larguraM * 1.3), comprimentoM * 1.8);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    // Controles Orbitais
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.02; // Não passa do chão
    controls.minDistance = 4;
    controls.maxDistance = 80;
    controls.target.set(larguraM / 2, 1.5, comprimentoM / 2);
    controlsRef.current = controls;

    // Luzes
    const luzAmbiente = new THREE.AmbientLight("#E2E8F0", 0.85);
    scene.add(luzAmbiente);

    const luzSol = new THREE.DirectionalLight("#FFFBEB", 1.8);
    luzSol.position.set(larguraM * 2, 25, comprimentoM * 2.5);
    luzSol.castShadow = true;
    luzSol.shadow.mapSize.width = 2048;
    luzSol.shadow.mapSize.height = 2048;
    luzSol.shadow.camera.near = 0.5;
    luzSol.shadow.camera.far = 100;
    const d = Math.max(larguraM, comprimentoM) * 1.5;
    luzSol.shadow.camera.left = -d;
    luzSol.shadow.camera.right = d;
    luzSol.shadow.camera.top = d;
    luzSol.shadow.camera.bottom = -d;
    scene.add(luzSol);

    // Luz de preenchimento azulada suave
    const luzPreenchimento = new THREE.DirectionalLight("#38BDF8", 0.4);
    luzPreenchimento.position.set(-larguraM, 15, -comprimentoM);
    scene.add(luzPreenchimento);

    // ==========================================
    // CONSTRUÇÃO PROCEDURAL DA EDIFICAÇÃO 3D
    // ==========================================

    // 1. TERRENO E CALÇADAS
    const matGrama = new THREE.MeshStandardMaterial({ color: "#14532D", roughness: 0.9 });
    const geoTerreno = new THREE.PlaneGeometry(larguraM * 3.5, comprimentoM * 3.5);
    const terreno = new THREE.Mesh(geoTerreno, matGrama);
    terreno.rotation.x = -Math.PI / 2;
    terreno.position.set(larguraM / 2, -0.05, comprimentoM / 2);
    terreno.receiveShadow = true;
    scene.add(terreno);

    // Calçada / Piso Externo Intertravado
    const matCalcada = new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.7 });
    const geoCalcada = new THREE.BoxGeometry(larguraM + 2.5, 0.1, comprimentoM + 2.5);
    const calcada = new THREE.Mesh(geoCalcada, matCalcada);
    calcada.position.set(larguraM / 2, 0.05, comprimentoM / 2);
    calcada.receiveShadow = true;
    scene.add(calcada);

    // Piso Interno Porcelanato Retificado
    const matPiso = new THREE.MeshStandardMaterial({
      color: "#F8FAFC",
      roughness: 0.25,
      metalness: 0.1,
    });
    const geoPiso = new THREE.BoxGeometry(larguraM, 0.12, comprimentoM);
    const piso = new THREE.Mesh(geoPiso, matPiso);
    piso.position.set(larguraM / 2, 0.11, comprimentoM / 2);
    piso.receiveShadow = true;
    scene.add(piso);

    // Grade de Paginação do Piso 60x60cm
    const gridPiso = new THREE.GridHelper(
      Math.max(larguraM, comprimentoM),
      Math.round(Math.max(larguraM, comprimentoM) / 0.6),
      "#CBD5E1",
      "#E2E8F0",
    );
    gridPiso.position.set(larguraM / 2, 0.171, comprimentoM / 2);
    scene.add(gridPiso);

    // 2. GRUPO ESTRUTURAL (Pilares P1..P12 e Vigas Baldrame)
    const grupoEstrutura = new THREE.Group();
    grupoEstruturaRef.current = grupoEstrutura;
    scene.add(grupoEstrutura);

    const matConcreto = new THREE.MeshStandardMaterial({ color: "#64748B", roughness: 0.7 });
    const raioPilar = 0.18;
    const alturaParedes = 2.9;

    // Locação dos Pilares nos Cantos e Vãos
    const posicoesPilares: [number, number][] = [
      [0.1, 0.1],
      [larguraM / 2, 0.1],
      [larguraM - 0.1, 0.1],
      [0.1, comprimentoM / 2],
      [larguraM - 0.1, comprimentoM / 2],
      [0.1, comprimentoM - 0.1],
      [larguraM / 2, comprimentoM - 0.1],
      [larguraM - 0.1, comprimentoM - 0.1],
    ];

    posicoesPilares.forEach(([px, pz]) => {
      const geoPilar = new THREE.BoxGeometry(raioPilar, alturaParedes, raioPilar);
      const pilar = new THREE.Mesh(geoPilar, matConcreto);
      pilar.position.set(px, alturaParedes / 2 + 0.12, pz);
      pilar.castShadow = true;
      pilar.receiveShadow = true;
      grupoEstrutura.add(pilar);
    });

    // 3. GRUPO DE PAREDES
    const grupoParedes = new THREE.Group();
    grupoParedesRef.current = grupoParedes;
    scene.add(grupoParedes);

    const esp = 0.15; // 15cm de espessura

    // Paredes Perimetrais
    // Parede Frontal (com vão de porta e janela)
    const matParede = new THREE.MeshStandardMaterial({
      color: "#FFFFFF",
      roughness: 0.8,
      transparent: false,
      opacity: 1.0,
    });

    // Função auxiliar para criar paredes
    function criarParede(x: number, z: number, w: number, d: number, h: number = alturaParedes) {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, matParede);
      mesh.position.set(x + w / 2, h / 2 + 0.12, z + d / 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      grupoParedes.add(mesh);
      return mesh;
    }

    // Parede Traseira
    criarParede(0, comprimentoM - esp, larguraM, esp);
    // Parede Esquerda
    criarParede(0, 0, esp, comprimentoM);
    // Parede Direita
    criarParede(larguraM - esp, 0, esp, comprimentoM);
    // Parede Frontal com porta
    criarParede(0, 0, larguraM * 0.4, esp);
    criarParede(larguraM * 0.6, 0, larguraM * 0.4, esp);
    // Verga sobre a porta
    const vergaPorta = criarParede(larguraM * 0.4, 0, larguraM * 0.2, esp, 0.8);
    vergaPorta.position.y = alturaParedes - 0.4 + 0.12;

    // Divisórias Internas (Quartos, Sala, Banheiro e Cozinha)
    // Parede Divisória Longitudinal Central
    criarParede(larguraM * 0.48, comprimentoM * 0.35, esp, comprimentoM * 0.65);
    // Parede Divisória Banheiro
    criarParede(0, comprimentoM * 0.55, larguraM * 0.48, esp);
    // Parede Divisória Cozinha / Sala
    criarParede(larguraM * 0.48, comprimentoM * 0.45, larguraM * 0.52, esp);

    // 4. GRUPO HIDRÁULICO 3D (Tubos Azuis de Água Fria, Reservatório 1.000L e Esgoto Marrom)
    const grupoHidraulico = new THREE.Group();
    grupoHidraulicoRef.current = grupoHidraulico;
    scene.add(grupoHidraulico);

    const matTuboAgua = new THREE.MeshStandardMaterial({
      color: "#2563EB",
      roughness: 0.2,
      metalness: 0.4,
    });
    const matTuboEsgoto = new THREE.MeshStandardMaterial({
      color: "#78350F",
      roughness: 0.5,
    });

    // Reservatório Superior 1.000 Litros Tigre (Cilindro Azul no topo)
    const geoCaixa = new THREE.CylinderGeometry(0.7, 0.7, 0.9, 24);
    const matCaixa = new THREE.MeshStandardMaterial({ color: "#0284C7", roughness: 0.3 });
    const caixaAgua = new THREE.Mesh(geoCaixa, matCaixa);
    caixaAgua.position.set(larguraM * 0.3, alturaParedes + 0.85, comprimentoM * 0.65);
    caixaAgua.castShadow = true;
    grupoHidraulico.add(caixaAgua);

    // Tampa da Caixa d'água
    const geoTampa = new THREE.CylinderGeometry(0.75, 0.75, 0.1, 24);
    const tampa = new THREE.Mesh(geoTampa, new THREE.MeshStandardMaterial({ color: "#38BDF8" }));
    tampa.position.set(larguraM * 0.3, alturaParedes + 1.35, comprimentoM * 0.65);
    grupoHidraulico.add(tampa);

    // Coluna de Água Fria AF-01 descendo da caixa até o contrapiso do BWC
    const geoTuboVertical = new THREE.CylinderGeometry(0.035, 0.035, alturaParedes + 0.6, 12);
    const colunaAF01 = new THREE.Mesh(geoTuboVertical, matTuboAgua);
    colunaAF01.position.set(larguraM * 0.25, (alturaParedes + 0.6) / 2 + 0.12, comprimentoM * 0.55);
    grupoHidraulico.add(colunaAF01);

    // Ramal Horizontal BWC alimentando chuveiro, pia e vaso
    const geoRamalBwc = new THREE.CylinderGeometry(0.025, 0.025, 2.5, 12);
    const ramalBwc = new THREE.Mesh(geoRamalBwc, matTuboAgua);
    ramalBwc.rotation.z = Math.PI / 2;
    ramalBwc.position.set(larguraM * 0.25 - 1.25, 1.1, comprimentoM * 0.55);
    grupoHidraulico.add(ramalBwc);

    // Ponto Chuveiro Ducha Dourada 3D
    const geoChuveiro = new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16);
    const matDucha = new THREE.MeshStandardMaterial({ color: "#E0F2FE", metalness: 0.8, roughness: 0.1 });
    const chuveiro3d = new THREE.Mesh(geoChuveiro, matDucha);
    chuveiro3d.position.set(larguraM * 0.1, 2.2, comprimentoM * 0.55);
    grupoHidraulico.add(chuveiro3d);

    // Tubulação de Esgoto Sanitário Primário DN 100mm sob o piso com inclinação
    const geoEsgoto = new THREE.CylinderGeometry(0.06, 0.06, 4.0, 12);
    const tuboEsgoto = new THREE.Mesh(geoEsgoto, matTuboEsgoto);
    tuboEsgoto.rotation.z = Math.PI / 2 - 0.03; // Declividade 2%
    tuboEsgoto.position.set(larguraM * 0.25, 0.04, comprimentoM * 0.65);
    grupoHidraulico.add(tuboEsgoto);

    // Caixa Sifonada 100x100x50mm no BWC
    const geoCs = new THREE.BoxGeometry(0.15, 0.1, 0.15);
    const cs = new THREE.Mesh(geoCs, new THREE.MeshStandardMaterial({ color: "#CBD5E1", metalness: 0.6 }));
    cs.position.set(larguraM * 0.18, 0.16, comprimentoM * 0.65);
    grupoHidraulico.add(cs);

    // Caixa de Gordura Tigre 18L na área externa da Cozinha
    const geoCg = new THREE.BoxGeometry(0.35, 0.4, 0.35);
    const cg = new THREE.Mesh(geoCg, new THREE.MeshStandardMaterial({ color: "#D97706", roughness: 0.6 }));
    cg.position.set(larguraM + 0.35, 0.2, comprimentoM * 0.2);
    grupoHidraulico.add(cg);

    // 5. GRUPO ELÉTRICO 3D (QDC, Eletrodutos Amarelos TigreFlex e Pontos de Luz)
    const grupoEletrico = new THREE.Group();
    grupoEletricoRef.current = grupoEletrico;
    scene.add(grupoEletrico);

    const matEletroduto = new THREE.MeshStandardMaterial({
      color: "#FACC15",
      roughness: 0.4,
    });

    // Quadro de Distribuição QDC embutido na parede da Sala
    const geoQdc = new THREE.BoxGeometry(0.06, 0.4, 0.35);
    const matQdc = new THREE.MeshStandardMaterial({ color: "#E2E8F0", metalness: 0.5 });
    const qdc = new THREE.Mesh(geoQdc, matQdc);
    qdc.position.set(larguraM * 0.48 + 0.04, 1.4, comprimentoM * 0.38);
    grupoEletrico.add(qdc);

    // Eletroduto Principal subindo do QDC para a laje
    const geoEletroVertical = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 12);
    const eletroVertical = new THREE.Mesh(geoEletroVertical, matEletroduto);
    eletroVertical.position.set(larguraM * 0.48 + 0.04, 2.15, comprimentoM * 0.38);
    grupoEletrico.add(eletroVertical);

    // Eletrodutos ramificados na laje (amarelos)
    const geoEletroTeto = new THREE.CylinderGeometry(0.018, 0.018, 3.8, 12);
    const eletroTeto1 = new THREE.Mesh(geoEletroTeto, matEletroduto);
    eletroTeto1.rotation.z = Math.PI / 2;
    eletroTeto1.position.set(larguraM * 0.25, alturaParedes + 0.12, comprimentoM * 0.38);
    grupoEletrico.add(eletroTeto1);

    // Pontos de Iluminação LED Spot no Teto
    const geoSpot = new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16);
    const matSpot = new THREE.MeshStandardMaterial({ color: "#FEF08A", emissive: "#FEF08A", emissiveIntensity: 0.6 });

    // Spot Sala
    const spotSala = new THREE.Mesh(geoSpot, matSpot);
    spotSala.position.set(larguraM * 0.25, alturaParedes + 0.11, comprimentoM * 0.25);
    grupoEletrico.add(spotSala);

    // Spot Quarto
    const spotQuarto = new THREE.Mesh(geoSpot, matSpot);
    spotQuarto.position.set(larguraM * 0.25, alturaParedes + 0.11, comprimentoM * 0.75);
    grupoEletrico.add(spotQuarto);

    // Spot Cozinha
    const spotCozinha = new THREE.Mesh(geoSpot, matSpot);
    spotCozinha.position.set(larguraM * 0.75, alturaParedes + 0.11, comprimentoM * 0.25);
    grupoEletrico.add(spotCozinha);

    // 6. GRUPO MOBILIÁRIO E AMBIENTES (Camas, Sofá, Ilha Gourmet)
    const grupoMobiliario = new THREE.Group();
    grupoMobiliarioRef.current = grupoMobiliario;
    scene.add(grupoMobiliario);

    // Cama de Casal na Suíte Master
    const matCama = new THREE.MeshStandardMaterial({ color: "#3B82F6", roughness: 0.6 });
    const geoCama = new THREE.BoxGeometry(1.6, 0.45, 2.0);
    const cama = new THREE.Mesh(geoCama, matCama);
    cama.position.set(larguraM * 0.22, 0.35, comprimentoM * 0.8);
    cama.castShadow = true;
    grupoMobiliario.add(cama);

    // Travesseiros
    const matTravesseiro = new THREE.MeshStandardMaterial({ color: "#FFFFFF" });
    const geoTrav = new THREE.BoxGeometry(0.65, 0.1, 0.4);
    const trav1 = new THREE.Mesh(geoTrav, matTravesseiro);
    trav1.position.set(larguraM * 0.15, 0.62, comprimentoM * 0.9);
    const trav2 = new THREE.Mesh(geoTrav, matTravesseiro);
    trav2.position.set(larguraM * 0.28, 0.62, comprimentoM * 0.9);
    grupoMobiliario.add(trav1, trav2);

    // Sofá 3 Lugares no Living
    const matSofa = new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.8 });
    const geoSofa = new THREE.BoxGeometry(2.2, 0.45, 0.9);
    const sofa = new THREE.Mesh(geoSofa, matSofa);
    sofa.position.set(larguraM * 0.25, 0.35, comprimentoM * 0.2);
    sofa.castShadow = true;
    grupoMobiliario.add(sofa);

    // Bancada Ilha da Cozinha Gourmet em Quartzo Branco
    const matBancada = new THREE.MeshStandardMaterial({ color: "#F8FAFC", roughness: 0.15, metalness: 0.2 });
    const geoBancada = new THREE.BoxGeometry(1.8, 0.9, 0.8);
    const bancada = new THREE.Mesh(geoBancada, matBancada);
    bancada.position.set(larguraM * 0.75, 0.57, comprimentoM * 0.25);
    bancada.castShadow = true;
    grupoMobiliario.add(bancada);

    // Banquetas de Madeira da Ilha
    const matMadeira = new THREE.MeshStandardMaterial({ color: "#D97706", roughness: 0.5 });
    const geoBanqueta = new THREE.CylinderGeometry(0.18, 0.18, 0.65, 16);
    const banq1 = new THREE.Mesh(geoBanqueta, matMadeira);
    banq1.position.set(larguraM * 0.75 - 0.5, 0.45, comprimentoM * 0.25 + 0.65);
    const banq2 = new THREE.Mesh(geoBanqueta, matMadeira);
    banq2.position.set(larguraM * 0.75 + 0.5, 0.45, comprimentoM * 0.25 + 0.65);
    grupoMobiliario.add(banq1, banq2);

    // Bacia Sanitária com Caixa Acoplada
    const matLouca = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.1 });
    const geoBacia = new THREE.BoxGeometry(0.4, 0.42, 0.6);
    const bacia = new THREE.Mesh(geoBacia, matLouca);
    bacia.position.set(larguraM * 0.38, 0.33, comprimentoM * 0.7);
    grupoMobiliario.add(bacia);

    // 7. GRUPO COBERTURA (Platibandas e Telhado Contemporâneo)
    const grupoCobertura = new THREE.Group();
    grupoCoberturaRef.current = grupoCobertura;
    scene.add(grupoCobertura);

    const matPlatibanda = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.7 });
    // Platibanda embutida no topo
    const geoPlatibanda = new THREE.BoxGeometry(larguraM + 0.3, 0.4, comprimentoM + 0.3);
    const platibanda = new THREE.Mesh(geoPlatibanda, matPlatibanda);
    platibanda.position.set(larguraM / 2, alturaParedes + 0.32, comprimentoM / 2);
    grupoCobertura.add(platibanda);

    // Telhado Termoacústico embutido
    const matTelhado = new THREE.MeshStandardMaterial({ color: "#94A3B8", roughness: 0.5 });
    const geoTelhado = new THREE.BoxGeometry(larguraM * 0.9, 0.08, comprimentoM * 0.9);
    const telhado = new THREE.Mesh(geoTelhado, matTelhado);
    telhado.rotation.x = 0.05; // Caimento suave para a calha
    telhado.position.set(larguraM / 2, alturaParedes + 0.2, comprimentoM / 2);
    grupoCobertura.add(telhado);

    // Loop de Renderização / Animação
    function animar() {
      animFrameRef.current = requestAnimationFrame(animar);

      if (controlsRef.current) {
        if (autoGiro) {
          controlsRef.current.autoRotate = true;
          controlsRef.current.autoRotateSpeed = 1.8;
        } else {
          controlsRef.current.autoRotate = false;
        }
        controlsRef.current.update();
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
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
      window.removeEventListener("resize", onResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [larguraM, comprimentoM, autoGiro]);

  // Atualizar visibilidade e transparência conforme o Modo selecionado
  useEffect(() => {
    const grupoParedes = grupoParedesRef.current;
    const grupoHidraulico = grupoHidraulicoRef.current;
    const grupoEletrico = grupoEletricoRef.current;
    const grupoEstrutura = grupoEstruturaRef.current;
    const grupoMobiliario = grupoMobiliarioRef.current;
    const grupoCobertura = grupoCoberturaRef.current;

    if (!grupoParedes) return;

    if (modo === "raio_x_mep") {
      // No modo Raio-X MEP:
      // Paredes ficam translúcidas (opacidade 0.2)
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = true;
          obj.material.opacity = 0.22;
          obj.material.wireframe = false;
          obj.material.needsUpdate = true;
        }
      });
      // Esconde telhado para ver instalações
      if (grupoCobertura) grupoCobertura.visible = false;
      // Exibe com destaque hidráulico, elétrico e estrutural
      if (grupoHidraulico) grupoHidraulico.visible = true;
      if (grupoEletrico) grupoEletrico.visible = true;
      if (grupoEstrutura) grupoEstrutura.visible = true;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    } else if (modo === "corte_humanizado") {
      // No modo Corte Humanizado:
      // Paredes ficam na altura total ou com topo aberto sem telhado
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = false;
          obj.material.opacity = 1.0;
          obj.material.wireframe = false;
          obj.material.needsUpdate = true;
        }
      });
      if (grupoCobertura) grupoCobertura.visible = false;
      if (grupoHidraulico) grupoHidraulico.visible = false;
      if (grupoEletrico) grupoEletrico.visible = false;
      if (grupoEstrutura) grupoEstrutura.visible = true;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    } else {
      // Modo Arquitetura Completo
      grupoParedes.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.material.transparent = false;
          obj.material.opacity = 1.0;
          obj.material.wireframe = false;
          obj.material.needsUpdate = true;
        }
      });
      if (grupoCobertura) grupoCobertura.visible = true;
      if (grupoHidraulico) grupoHidraulico.visible = false;
      if (grupoEletrico) grupoEletrico.visible = false;
      if (grupoEstrutura) grupoEstrutura.visible = true;
      if (grupoMobiliario) grupoMobiliario.visible = true;
    }
  }, [modo]);

  // Transição de Câmeras Rápidas
  function moverCamera(posicao: "isometrica" | "topo" | "fachada" | "interna") {
    setCameraPosAtual(posicao);
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    if (posicao === "isometrica") {
      camera.position.set(larguraM * 1.5, Math.max(12, larguraM * 1.3), comprimentoM * 1.8);
      controls.target.set(larguraM / 2, 1.5, comprimentoM / 2);
    } else if (posicao === "topo") {
      camera.position.set(larguraM / 2, Math.max(20, comprimentoM * 2.0), comprimentoM / 2 + 0.1);
      controls.target.set(larguraM / 2, 0, comprimentoM / 2);
    } else if (posicao === "fachada") {
      camera.position.set(larguraM / 2, 2.5, -comprimentoM * 1.2);
      controls.target.set(larguraM / 2, 1.5, comprimentoM * 0.2);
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
        a.download = `RENDER-3D-${nomeProjeto.replace(/\s+/g, "_")}-${modo.toUpperCase()}.png`;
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

  return (
    <div className="bg-slate-900 border border-slate-700/80 rounded-2xl overflow-hidden shadow-2xl">
      {/* Barra de Ferramentas Superior do Modelo 3D */}
      <div className="bg-slate-950/90 border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        {/* Seletor de Modos */}
        <div className="flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => setModo("arquitetura")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              modo === "arquitetura"
                ? "bg-amber-500 text-slate-950 shadow-md font-bold"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            }`}
          >
            🏛️ Maquete 3D
          </button>
          <button
            type="button"
            onClick={() => setModo("raio_x_mep")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              modo === "raio_x_mep"
                ? "bg-sky-500 text-white shadow-md font-bold"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            }`}
          >
            🔬 Raio-X MEP (Hidráulica + Elétrica)
          </button>
          <button
            type="button"
            onClick={() => setModo("corte_humanizado")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              modo === "corte_humanizado"
                ? "bg-emerald-500 text-slate-950 shadow-md font-bold"
                : "text-slate-300 hover:text-white hover:bg-slate-800"
            }`}
          >
            📐 Planta Isométrica Humanizada
          </button>
        </div>

        {/* Câmeras Rápidas e Ações */}
        <div className="flex items-center gap-2">
          {/* Câmeras */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              title="Vista Isométrica 3D"
              onClick={() => moverCamera("isometrica")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                cameraPosAtual === "isometrica" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              📐 3D
            </button>
            <button
              type="button"
              title="Vista Superior (Planta 3D)"
              onClick={() => moverCamera("topo")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                cameraPosAtual === "topo" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              🔝 Topo
            </button>
            <button
              type="button"
              title="Fachada Frontal"
              onClick={() => moverCamera("fachada")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                cameraPosAtual === "fachada" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              🏠 Fachada
            </button>
            <button
              type="button"
              title="Visão Interna Living & Gourmet"
              onClick={() => moverCamera("interna")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                cameraPosAtual === "interna" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              🚪 Interna
            </button>
          </div>

          {/* Auto Giro */}
          <button
            type="button"
            onClick={() => setAutoGiro(!autoGiro)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
              autoGiro
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : "bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700"
            }`}
          >
            {autoGiro ? "⏸️ Pausar 360°" : "🔄 Girar 360°"}
          </button>

          {/* Captura de Foto HD */}
          <button
            type="button"
            onClick={capturarRenderHd}
            disabled={capturando}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-md transition-all flex items-center gap-1.5"
          >
            📸 {capturando ? "Renderizando..." : "Exportar Render HD"}
          </button>
        </div>
      </div>

      {/* Canvas 3D Interativo */}
      <div className="relative w-full h-[540px] bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 cursor-grab active:cursor-grabbing">
        <div ref={containerRef} className="w-full h-full" />

        {/* Legenda Informativa Flutuante no Canto Inferior Esquerdo */}
        <div className="absolute bottom-4 left-4 pointer-events-none bg-slate-950/85 backdrop-blur-md border border-slate-800/80 p-3.5 rounded-xl shadow-xl max-w-sm">
          <div className="text-amber-400 text-xs font-bold uppercase tracking-wider mb-1 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Modelagem BIM LOD 350 em Tempo Real
          </div>
          <div className="text-white text-sm font-semibold truncate">{nomeProjeto}</div>
          <div className="text-slate-400 text-xs mt-1">
            Área: <strong className="text-slate-200">{area.toFixed(1)} m²</strong> · {larguraM}m × {comprimentoM}m ·{" "}
            {cidadeDestino}/MT
          </div>

          {/* Legenda de Cores MEP no modo Raio-X */}
          {modo === "raio_x_mep" && (
            <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap gap-2 text-[11px]">
              <span className="flex items-center gap-1 text-sky-400 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Água Fria DN 25
              </span>
              <span className="flex items-center gap-1 text-amber-500 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" /> Elétrica QDC
              </span>
              <span className="flex items-center gap-1 text-amber-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-800" /> Esgoto DN 100
              </span>
              <span className="flex items-center gap-1 text-slate-300 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500" /> Pilares &amp; Baldrames
              </span>
            </div>
          )}
        </div>

        {/* Instruções de Navegação no Canto Inferior Direito */}
        <div className="absolute bottom-4 right-4 pointer-events-none bg-slate-950/70 backdrop-blur-sm border border-slate-800/60 px-3 py-1.5 rounded-lg text-[11px] text-slate-400">
          🖱️ Clique e arraste para orbitar · Role para dar zoom
        </div>
      </div>
    </div>
  );
}
