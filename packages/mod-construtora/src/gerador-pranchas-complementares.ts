import { gerarMolduraECarimboSvg } from "./gerador-pranchas-moldura.ts";
import type { ArquivoPdfExecutivoKyttoIa, PranchaVisualKyttoIa } from "./pranchas-chale-manifesto.ts";

export { gerarMolduraECarimboSvg };

import {
  gerarSvgPranchaEletricaUnifilar,
  gerarSvgPranchaEstruturalFerragens,
  gerarSvgPranchaHidraulicaIsometrica,
  gerarSvgPranchaPerspectivas3D,
} from "./gerador-pranchas-detalhes-avancados.ts";

import {
  gerarSvgPranchaArCondicionado,
  gerarSvgPranchaCaixilhos,
  gerarSvgPranchaEletricaInterruptores,
  gerarSvgPranchaEletricaTomadas,
  gerarSvgPranchaForroLuminotecnico,
  gerarSvgPranchaHidraulicaEsgotoDetalhada,
  gerarSvgPranchaPaginacaoPiso,
} from "./gerador-pranchas-especificas-anexos.ts";

export interface ParametrosGeracaoPranchas {
  idProjeto: string;
  nomeProjeto: string;
  areaConstruidaM2: number;
  areaTerrenoM2?: number;
  padraoConstrucao?: string;
  cidadeDestino?: string;
  ufDestino?: string;
  responsavelTecnico?: string;
  artRrtNumero?: string;
  ambientes?: Array<{ nome: string; areaM2: number }>;
  numeroPavimentos?: number;
  marcaAco?: string;
  marcaCimento?: string;
  marcaTubos?: string;
  marcaLoucas?: string;
  marcaPisos?: string;
  marcaTintas?: string;
  marcaEletrica?: string;
}

export interface AmbienteDefinido {
  nome: string;
  areaM2: number;
  tipo: "seco" | "molhado";
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Normaliza e dimensiona os ambientes da planta proporcionalmente à área real da edificação
 */
function calcularMalhaAmbientes(
  areaRealM2: number,
  ambientesParam?: Array<{ nome: string; areaM2: number }>,
): {
  ambientes: AmbienteDefinido[];
  larguraRealM: number;
  comprimentoRealM: number;
} {
  const area = Math.max(25, areaRealM2 || 70);
  // Proporção típica retangular 1:1.35
  const larguraRealM = Math.round(Math.sqrt(area / 1.35) * 10) / 10;
  const comprimentoRealM = Math.round((area / larguraRealM) * 10) / 10;

  // Se o usuário passou ambientes da planta ou da conferência de áreas, calculamos as proporções reais
  if (ambientesParam && ambientesParam.length >= 3) {
    const somaAreas = ambientesParam.reduce((acc, a) => acc + a.areaM2, 0);
    const fator = somaAreas > 0 ? area / somaAreas : 1;

    // Disposição esquemática dos cômodos proporcional à área real
    const ambientes: AmbienteDefinido[] = ambientesParam.map((a, idx) => {
      const areaAjustada = Math.round(a.areaM2 * fator * 100) / 100;
      const ehMolhado = /banh|bwc|lavab|cozinh|servi|lavand/i.test(a.nome);
      // Distribuição em 2 colunas e N linhas no grid
      const col = idx % 2;
      const lin = Math.floor(idx / 2);
      const totalLinhas = Math.ceil(ambientesParam.length / 2);
      const colW = 340;
      const linH = Math.round(620 / Math.max(2, totalLinhas));

      return {
        nome: a.nome,
        areaM2: areaAjustada,
        tipo: ehMolhado ? "molhado" : "seco",
        x: 180 + col * colW,
        y: 160 + lin * linH,
        w: colW,
        h: linH,
      };
    });

    return { ambientes, larguraRealM, comprimentoRealM };
  }

  // Divisão arquitetônica padrão proporcional e rigorosa para residência unifamiliar (sem inventar dados estranhos)
  // Base: Sala/Jantar, Cozinha, BWC Social, Dormitório Casal, Dormitório Solteiro, Área de Serviço, Acesso/Varanda
  const fatorEscala = area / 70.0;
  const aSala = Math.round(18.5 * fatorEscala * 10) / 10;
  const aCozinha = Math.round(9.2 * fatorEscala * 10) / 10;
  const aDorm1 = Math.round(12.4 * fatorEscala * 10) / 10;
  const aDorm2 = Math.round(10.8 * fatorEscala * 10) / 10;
  const aBwc = Math.round(4.2 * fatorEscala * 10) / 10;
  const aLavand = Math.round(4.8 * fatorEscala * 10) / 10;
  const aVaranda = Math.round((area - (aSala + aCozinha + aDorm1 + aDorm2 + aBwc + aLavand)) * 10) / 10;

  const ambientes: AmbienteDefinido[] = [
    { nome: "Sala de Estar / Jantar", areaM2: aSala, tipo: "seco", x: 180, y: 160, w: 340, h: 280 },
    { nome: "Cozinha Integrada", areaM2: aCozinha, tipo: "molhado", x: 180, y: 440, w: 340, h: 200 },
    { nome: "Área de Serviço / Lavanderia", areaM2: aLavand, tipo: "molhado", x: 180, y: 640, w: 340, h: 140 },
    { nome: "Dormitório 1 (Casal)", areaM2: aDorm1, tipo: "seco", x: 520, y: 160, w: 340, h: 260 },
    { nome: "Banheiro Social (BWC)", areaM2: aBwc, tipo: "molhado", x: 520, y: 420, w: 340, h: 140 },
    { nome: "Dormitório 2 (Solteiro)", areaM2: aDorm2, tipo: "seco", x: 520, y: 560, w: 340, h: 220 },
    { nome: "Acesso & Varanda Coberta", areaM2: Math.max(3.5, aVaranda), tipo: "seco", x: 180, y: 780, w: 680, h: 80 },
  ];

  return { ambientes, larguraRealM, comprimentoRealM };
}

/**
/**
 * Prancha 1: Arquitetônica Executiva & Layout Humanizado
 */
export function gerarSvgPranchaArquitetura(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA BAIXA ARQUITETÔNICA EXECUTIVA",
    disciplina: "Arquitetura",
    folha: "01/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 15575 / NBR 16636",
  });

  const { ambientes, larguraRealM, comprimentoRealM } = malha;

  const desenhosAmbientes = ambientes
    .map((amb) => {
      const fillMolhado = amb.tipo === "molhado" ? 'fill="url(#hatchMolhado)"' : 'fill="#FFFFFF"';
      return `
      <!-- Ambiente: ${amb.nome} -->
      <g>
        <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" ${fillMolhado} stroke="#0F172A" stroke-width="6" />
        <rect x="${amb.x + 8}" y="${amb.y + 8}" width="${amb.w - 16}" height="${amb.h - 16}" fill="none" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="4 4" />
        
        <!-- Rótulo do Ambiente -->
        <rect x="${amb.x + amb.w / 2 - 110}" y="${amb.y + amb.h / 2 - 28}" width="220" height="56" rx="4" fill="#FFFFFF" fill-opacity="0.92" stroke="#CBD5E1" stroke-width="1"/>
        <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 8}" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#0F172A" text-anchor="middle">
          ${amb.nome.toUpperCase()}
        </text>
        <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 + 10}" font-family="Arial, Helvetica, sans-serif" font-size="11.5" font-weight="bold" fill="#EA580C" text-anchor="middle">
          Área = ${amb.areaM2.toFixed(2)} m²
        </text>
        <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 + 23}" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#64748B" text-anchor="middle">
          NÍVEL ${amb.tipo === "molhado" ? "+0.03 m" : "+0.05 m"} · PÉ-DIR 2.80 m
        </text>
      </g>
    `;
    })
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <!-- Título de Seção Técnica -->
      <text x="180" y="130" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        PLANTA BAIXA EXECUTIVA — ÁREA COBERTA: ${params.areaConstruidaM2.toFixed(2)} m² (DIMENSÕES EXTERNAS: ${larguraRealM.toFixed(2)}m × ${comprimentoRealM.toFixed(2)}m)
      </text>

      <!-- Desenho dos Ambientes Arquitetônicos -->
      <g>
        ${desenhosAmbientes}
      </g>

      <!-- Detalhamento de Portas com Arco de Abertura -->
      <g stroke="#2563EB" stroke-width="2" fill="none">
        <path d="M 180 320 A 45 45 0 0 1 225 365" stroke-dasharray="3 3" />
        <line x1="180" y1="365" x2="225" y2="365" stroke-width="3" stroke="#0F172A" />
        <text x="195" y="355" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P1 (80×210)</text>

        <path d="M 520 280 A 40 40 0 0 1 560 320" stroke-dasharray="3 3" />
        <line x1="520" y1="320" x2="560" y2="320" stroke-width="3" stroke="#0F172A" />
        <text x="530" y="310" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P2 (70×210)</text>

        <path d="M 520 450 A 40 40 0 0 1 560 490" stroke-dasharray="3 3" />
        <line x1="520" y1="490" x2="560" y2="490" stroke-width="3" stroke="#0F172A" />
        <text x="530" y="480" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P3 (60×210)</text>
      </g>

      <!-- Detalhamento de Janelas em Alumínio / Vidro -->
      <g stroke="#0284C7" stroke-width="4">
        <!-- Janela Sala -->
        <line x1="180" y1="200" x2="180" y2="280" />
        <line x1="184" y1="200" x2="184" y2="280" stroke="#FFFFFF" stroke-width="2" />
        <text x="140" y="245" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">J1 150×120/100</text>

        <!-- Janela Dormitório 1 -->
        <line x1="860" y1="200" x2="860" y2="280" />
        <line x1="856" y1="200" x2="856" y2="280" stroke="#FFFFFF" stroke-width="2" />
        <text x="870" y="245" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">J2 150×120/100</text>

        <!-- Janela Banheiro Basculante -->
        <line x1="860" y1="450" x2="860" y2="500" />
        <text x="870" y="480" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">J3 60×60/150</text>
      </g>

      <!-- Cotas Externas Gerais (NBR 10126) -->
      <g stroke="#64748B" stroke-width="1.2" fill="#0F172A">
        <!-- Cota Superior Total -->
        <line x1="180" y1="140" x2="860" y2="140" />
        <line x1="180" y1="135" x2="180" y2="145" />
        <line x1="860" y1="135" x2="860" y2="145" />
        <text x="520" y="132" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" text-anchor="middle">
          LARGURA TOTAL = ${larguraRealM.toFixed(2)} m
        </text>

        <!-- Cota Lateral Esquerda Total -->
        <line x1="150" y1="160" x2="150" y2="860" />
        <line x1="145" y1="160" x2="155" y2="160" />
        <line x1="145" y1="860" x2="155" y2="860" />
        <text x="140" y="510" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" text-anchor="middle" transform="rotate(-90 140 510)">
          COMPRIMENTO TOTAL = ${comprimentoRealM.toFixed(2)} m
        </text>
      </g>

      <!-- Quadro Técnico de Esquadrias e Especificações -->
      <g transform="translate(920, 160)">
        <rect x="0" y="0" width="360" height="260" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="360" height="30" fill="#0F172A" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          QUADRO DE ESQUADRIAS &amp; VÃOS (NBR 10821)
        </text>
        
        <text x="14" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Código</text>
        <text x="80" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Larg. × Alt. (cm)</text>
        <text x="190" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Peit. (cm)</text>
        <text x="270" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Material</text>
        <line x1="10" y1="62" x2="350" y2="62" stroke="#CBD5E1" stroke-width="1" />

        <text x="14" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">P1 (Entrada)</text>
        <text x="80" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">80 × 210 cm</text>
        <text x="190" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">—</text>
        <text x="270" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Madeira Maciça</text>

        <text x="14" y="106" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">P2 (Quartos)</text>
        <text x="80" y="106" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">70 × 210 cm</text>
        <text x="190" y="106" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">—</text>
        <text x="270" y="106" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Madeira Semi-oca</text>

        <text x="14" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">P3 (BWC)</text>
        <text x="80" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">60 × 210 cm</text>
        <text x="190" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">—</text>
        <text x="270" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Madeira Semi-oca</text>

        <text x="14" y="154" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">J1 (Sala)</text>
        <text x="80" y="154" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">150 × 120 cm</text>
        <text x="190" y="154" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">100 cm</text>
        <text x="270" y="154" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Alumínio / Vidro</text>

        <text x="14" y="178" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">J2 (Quartos)</text>
        <text x="80" y="178" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">120 × 120 cm</text>
        <text x="190" y="178" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">100 cm</text>
        <text x="270" y="178" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Alumínio / Vidro</text>

        <text x="14" y="202" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">J3 (BWC)</text>
        <text x="80" y="202" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">60 × 60 cm</text>
        <text x="190" y="202" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">150 cm</text>
        <text x="270" y="202" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Maxi-Ar Alumínio</text>

        <!-- Notas Gerais -->
        <rect x="0" y="280" width="360" height="180" fill="#FFFBEB" stroke="#F59E0B" stroke-width="1.2" rx="4"/>
        <text x="14" y="302" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#92400E">
          NOTAS TÉCNICAS DE ARQUITETURA
        </text>
        <text x="14" y="324" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#78350F">
          1. Cotas em metros; níveis em metros; vãos em centímetros.
        </text>
        <text x="14" y="342" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#78350F">
          2. Alvenaria em tijolos cerâmicos 8 furos (espessura acabada 15cm).
        </text>
        <text x="14" y="360" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#78350F">
          3. Pisos das áreas molhadas com caimento de 1,0% em direção aos ralos.
        </text>
        <text x="14" y="378" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#78350F">
          4. Em caso de divergência entre escala e cotas, prevalecem as cotas.
        </text>
        <text x="14" y="396" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#78350F">
          5. Compatibilização executiva conforme NBR 15575 para Zona 7 (MT).
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 2: Estrutural & Fundações (Locação de Sapatas, Baldrames e Pilares)
 */
export function gerarSvgPranchaEstrutural(
  params: ParametrosGeracaoPranchas,
  _malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "LOCAÇÃO DE FUNDAÇÕES, BALDRAMES & PILARES",
    disciplina: "Estrutura & Fundações",
    folha: "02/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 6118 / NBR 6122",
  });

  // Coordenadas dos pilares e sapatas
  const pilares = [
    { id: "P1", x: 180, y: 160 },
    { id: "P2", x: 520, y: 160 },
    { id: "P3", x: 860, y: 160 },
    { id: "P4", x: 180, y: 440 },
    { id: "P5", x: 520, y: 420 },
    { id: "P6", x: 860, y: 420 },
    { id: "P7", x: 180, y: 640 },
    { id: "P8", x: 520, y: 560 },
    { id: "P9", x: 860, y: 560 },
    { id: "P10", x: 180, y: 780 },
    { id: "P11", x: 520, y: 780 },
    { id: "P12", x: 860, y: 780 },
  ];

  const svgPilares = pilares
    .map(
      (p) => `
    <!-- Pilar ${p.id} e Sapata Isolada -->
    <g>
      <!-- Sapata de Fundação 80x80cm -->
      <rect x="${p.x - 30}" y="${p.y - 30}" width="60" height="60" fill="none" stroke="#D97706" stroke-width="2" stroke-dasharray="4 3" />
      <!-- Pilar 15x30cm preenchido -->
      <rect x="${p.x - 10}" y="${p.y - 15}" width="20" height="30" fill="url(#pilarHatch)" stroke="#0F172A" stroke-width="2.5" />
      <text x="${p.x + 18}" y="${p.y + 6}" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">
        ${p.id} (15×30)
      </text>
    </g>
  `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        PLANTA DE LOCAÇÃO E CARGAS ESTRUTURAIS — CONCRETO fck = 25 MPa · AÇO GERDAU CA-50
      </text>

      <!-- Eixos Estruturais Alfanuméricos -->
      <g stroke="#DC2626" stroke-width="1.2" stroke-dasharray="6 4">
        <!-- Eixos Verticais: A, B, C -->
        <line x1="180" y1="120" x2="180" y2="840" />
        <line x1="520" y1="120" x2="520" y2="840" />
        <line x1="860" y1="120" x2="860" y2="840" />

        <!-- Eixos Horizontais: 1, 2, 3, 4 -->
        <line x1="130" y1="160" x2="900" y2="160" />
        <line x1="130" y1="440" x2="900" y2="440" />
        <line x1="130" y1="640" x2="900" y2="640" />
        <line x1="130" y1="780" x2="900" y2="780" />
      </g>

      <!-- Balões de Eixo -->
      <g font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#DC2626" text-anchor="middle">
        <circle cx="180" cy="100" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="180" y="104">A</text>
        <circle cx="520" cy="100" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="520" y="104">B</text>
        <circle cx="860" cy="100" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="860" y="104">C</text>

        <circle cx="110" cy="160" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="110" y="164">1</text>
        <circle cx="110" cy="440" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="110" y="444">2</text>
        <circle cx="110" cy="640" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="110" y="644">3</text>
        <circle cx="110" cy="780" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <text x="110" y="784">4</text>
      </g>

      <!-- Vigas Baldrame Contínuas (VB-01 a VB-08) -->
      <g stroke="#475569" stroke-width="8" stroke-linecap="round">
        <line x1="180" y1="160" x2="860" y2="160" />
        <line x1="180" y1="440" x2="860" y2="440" />
        <line x1="180" y1="640" x2="860" y2="640" />
        <line x1="180" y1="780" x2="860" y2="780" />
        <line x1="180" y1="160" x2="180" y2="780" />
        <line x1="520" y1="160" x2="520" y2="780" />
        <line x1="860" y1="160" x2="860" y2="780" />
      </g>
      <g font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">
        <text x="330" y="152">VB-01 (15×30)</text>
        <text x="680" y="152">VB-02 (15×30)</text>
        <text x="330" y="432">VB-03 (15×30)</text>
        <text x="680" y="412">VB-04 (15×30)</text>
        <text x="330" y="772">VB-05 (15×30)</text>
        <text x="680" y="772">VB-06 (15×30)</text>
      </g>

      <!-- Pilares e Sapatas -->
      ${svgPilares}

      <!-- Painel Lateral de Especificações Estruturais -->
      <g transform="translate(940, 160)">
        <rect x="0" y="0" width="340" height="320" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="340" height="32" fill="#0F172A" />
        <text x="14" y="21" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          ESPECIFICAÇÕES DE MATERIAIS &amp; CARGAS (NBR 6118)
        </text>

        <text x="14" y="58" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Concreto Usinado:</text>
        <text x="150" y="58" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">fck ≥ 25 MPa (Slump 10 ± 2cm)</text>

        <text x="14" y="86" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Aço Estrutural:</text>
        <text x="150" y="86" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Gerdau CA-50 soldável e CA-60</text>

        <text x="14" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Cobrimento Mínimo:</text>
        <text x="150" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">3,0 cm (Classe II de agressividade)</text>

        <text x="14" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Fundações:</text>
        <text x="150" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Sapatas isoladas h = 30cm, assentes a -1.50m</text>

        <text x="14" y="170" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Baldrames:</text>
        <text x="150" y="170" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Seção 15×30cm, 4 barras Ø 10.0mm</text>

        <text x="14" y="198" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Estribos:</text>
        <text x="150" y="198" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Ø 5.0mm a cada 15 cm</text>

        <text x="14" y="226" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Impermeabilização:</text>
        <text x="150" y="226" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Tinta asfáltica 2 demãos sobre baldrame</text>

        <rect x="10" y="250" width="320" height="56" rx="4" fill="#FEF2F2" stroke="#EF4444" stroke-width="1"/>
        <text x="20" y="272" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#991B1B">
          AVISO DE SEGURANÇA ESTRUTURAL
        </text>
        <text x="20" y="292" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#7F1D1D">
          Nenhuma barra de aço poderá ser cortada ou embutida sem anuência do engenheiro calculista.
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 3: Instalações Hidrossanitárias (Água Fria, Esgoto & Caixas Sifonadas)
 */
export function gerarSvgPranchaHidraulica(
  params: ParametrosGeracaoPranchas,
  _malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "INSTALAÇÕES HIDROSSANITÁRIAS & BARRILETE",
    disciplina: "Instalações Hidrossanitárias",
    folha: "03/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Hidráulica · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 5626 / NBR 8160",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        REDE DE ÁGUA FRIA (PVC TIGRE SOLDÁVEL) &amp; ESGOTO SANITÁRIO (DECLIVIDADE i = 2%)
      </text>

      <!-- Paredes de Fundo Claras -->
      <g stroke="#CBD5E1" stroke-width="3" fill="none">
        <rect x="180" y="160" width="340" height="280" />
        <rect x="180" y="440" width="340" height="200" fill="#F8FAFC" />
        <rect x="180" y="640" width="340" height="140" fill="#F8FAFC" />
        <rect x="520" y="160" width="340" height="260" />
        <rect x="520" y="420" width="340" height="140" fill="#F8FAFC" />
        <rect x="520" y="560" width="340" height="220" />
      </g>

      <!-- Reservatório Superior de Água Potável 1000L -->
      <g transform="translate(680, 240)">
        <circle cx="0" cy="0" r="45" fill="#E0F2FE" stroke="#0284C7" stroke-width="3" />
        <text x="0" y="-8" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0369A1" text-anchor="middle">
          RESERVATÓRIO
        </text>
        <text x="0" y="10" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="bold" fill="#0284C7" text-anchor="middle">
          1.000 L
        </text>
        <text x="0" y="24" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#075985" text-anchor="middle">
          POLIETILENO TIGRE
        </text>
      </g>

      <!-- Tubulação de Água Fria (Linhas Azuis Contínuas) -->
      <g stroke="#0284C7" stroke-width="4" fill="none">
        <!-- Coluna de descida AF-01 para Banheiro -->
        <path d="M 680 285 L 680 430 L 580 430 L 580 500" />
        <!-- Ponto do Chuveiro e Lavatório -->
        <circle cx="580" cy="500" r="6" fill="#0284C7" />
        <text x="592" y="504" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0284C7">Ponto Chuveiro AF Ø 25mm</text>

        <!-- Coluna de descida AF-02 para Cozinha e Lavanderia -->
        <path d="M 635 240 L 400 240 L 400 480 L 260 480 L 260 660" />
        <circle cx="260" cy="480" r="6" fill="#0284C7" />
        <text x="272" y="484" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0284C7">Pia Cozinha AF Ø 20mm</text>
        
        <circle cx="260" cy="660" r="6" fill="#0284C7" />
        <text x="272" y="664" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0284C7">Tanque &amp; Máquina AF Ø 25mm</text>
      </g>

      <!-- Tubulação de Esgoto Sanitário (Linhas Laranjas Grossas com Caimento) -->
      <g stroke="#EA580C" stroke-width="5" stroke-linecap="round" fill="none">
        <!-- Bacia Sanitária Banheiro DN 100mm -->
        <circle cx="540" cy="440" r="10" fill="#EA580C" />
        <text x="555" y="444" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#EA580C">Bacia Sanitária (DN 100mm)</text>
        
        <!-- Caixa Sifonada Banheiro CS 100x100x50 -->
        <rect x="620" y="480" width="22" height="22" fill="#FED7AA" stroke="#EA580C" stroke-width="2"/>
        <text x="648" y="496" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#C2410C">CS 100×100×50mm</text>

        <!-- Traçado de esgoto do BWC até a Caixa de Passagem Externa -->
        <path d="M 540 440 L 630 490 L 760 490 L 920 490 L 920 700" stroke-dasharray="8 3" />
        
        <!-- Caixa de Gordura da Cozinha CG 18L -->
        <rect x="150" y="520" width="28" height="28" fill="#FED7AA" stroke="#EA580C" stroke-width="2.5" />
        <text x="80" y="538" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#C2410C">CG 18 L</text>
        <path d="M 260 480 L 165 530 L 165 720 L 165 840 L 500 840 L 920 840 L 920 700" stroke-dasharray="8 3" />
      </g>

      <!-- Caixa de Inspeção / Saída Externa -->
      <g transform="translate(920, 700)">
        <rect x="-20" y="-20" width="40" height="40" fill="#FFFFFF" stroke="#0F172A" stroke-width="3" />
        <text x="0" y="32" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A" text-anchor="middle">
          CAIXA DE INSPEÇÃO (CI 60×60)
        </text>
        <path d="M 20 0 L 120 0" stroke="#0F172A" stroke-width="4" stroke-dasharray="6 3"/>
        <polygon points="120,-6 132,0 120,6" fill="#0F172A" />
        <text x="135" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          REDE PÚBLICA / FOSSA SÉPTICA &amp; SUMIDOURO
        </text>
      </g>

      <!-- Quadro Técnico Hidráulico -->
      <g transform="translate(940, 160)">
        <rect x="0" y="0" width="340" height="300" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="340" height="32" fill="#0F172A" />
        <text x="14" y="21" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          DIMENSIONAMENTO HIDROSSANITÁRIO (NBR 5626 / 8160)
        </text>

        <text x="14" y="58" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">População Estimada:</text>
        <text x="170" y="58" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">4 a 5 pessoas (200 L/hab.dia)</text>

        <text x="14" y="86" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Consumo Diário:</text>
        <text x="170" y="86" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">1.000 Litros / dia (autonomia 48h)</text>

        <text x="14" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Ramal de Entrada:</text>
        <text x="170" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Tubo PVC Tigre Soldável DN 25mm</text>

        <text x="14" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Barrilete de Água Fria:</text>
        <text x="170" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">2 Colunas independentes DN 32/25mm</text>

        <text x="14" y="170" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Esgoto Primário:</text>
        <text x="170" y="170" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">PVC Tigre Esgoto Série Normal DN 100</text>

        <text x="14" y="198" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Esgoto Secundário:</text>
        <text x="170" y="198" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">PVC Tigre DN 40mm e 50mm</text>

        <text x="14" y="226" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Declividade Mínima:</text>
        <text x="170" y="226" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">2,0% para ramais até DN 75; 1,5% para DN 100</text>

        <text x="14" y="254" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Ventilação Sanitária:</text>
        <text x="170" y="254" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Coluna de ventilação DN 50mm até platibanda</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 4: Instalações Elétricas & Iluminação (QDC e Circuitos)
 */
export function gerarSvgPranchaEletrica(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PROJETO ELÉTRICO EXECUTIVO & ILUMINAÇÃO (QDC)",
    disciplina: "Instalações Elétricas",
    folha: "04/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Elétrica · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 5410",
  });

  const { ambientes } = malha;

  const pontosIluminacao = ambientes
    .map(
      (amb, idx) => `
    <!-- Ponto de Luz Centro ${amb.nome} -->
    <g transform="translate(${amb.x + amb.w / 2}, ${amb.y + amb.h / 2})">
      <circle cx="0" cy="0" r="16" fill="#FEF08A" stroke="#EAB308" stroke-width="2" />
      <line x1="-16" y1="0" x2="16" y2="0" stroke="#0F172A" stroke-width="1.2" />
      <text x="0" y="-4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
        100W
      </text>
      <text x="0" y="11" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#DC2626" text-anchor="middle">
        C${(idx % 3) + 1}
      </text>
    </g>
  `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        QUADRO DE DISTRIBUIÇÃO QDC, CIRCUITOS TERMINAIS &amp; PONTOS DE FORÇA (NBR 5410)
      </text>

      <!-- Paredes dos Ambientes -->
      <g stroke="#CBD5E1" stroke-width="2.5" fill="none">
        <rect x="180" y="160" width="340" height="280" />
        <rect x="180" y="440" width="340" height="200" />
        <rect x="180" y="640" width="340" height="140" />
        <rect x="520" y="160" width="340" height="260" />
        <rect x="520" y="420" width="340" height="140" />
        <rect x="520" y="560" width="340" height="220" />
      </g>

      <!-- QUADRO DE DISTRIBUIÇÃO DE CIRCUITOS (QDC) -->
      <g transform="translate(505, 360)">
        <rect x="0" y="0" width="30" height="50" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5" />
        <polygon points="0,0 30,0 0,50" fill="#0F172A" />
        <text x="38" y="28" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#DC2626">
          QDC-01 (16 DISJUNTORES SCHNEIDER)
        </text>
      </g>

      <!-- Eletrodutos no Teto (Linhas Curvas Arqueadas) -->
      <g stroke="#2563EB" stroke-width="2" stroke-dasharray="4 2" fill="none">
        <path d="M 520 380 Q 400 320 350 300" />
        <path d="M 520 380 Q 400 460 350 540" />
        <path d="M 520 380 Q 600 320 690 290" />
        <path d="M 520 380 Q 600 440 690 490" />
        <path d="M 520 380 Q 600 600 690 670" />
      </g>

      <!-- Pontos de Iluminação nos Ambientes -->
      ${pontosIluminacao}

      <!-- Tomadas de Uso Geral (TUG) e Específico (TUE) -->
      <g transform="translate(520, 480)">
        <!-- Chuveiro Elétrico 6800W (TUE) -->
        <polygon points="0,0 16,-10 16,10" fill="#DC2626" stroke="#0F172A" stroke-width="1.5" />
        <text x="24" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#DC2626">
          TUE CHUVEIRO 6800W / 220V (Cir. 4 - 6.0mm²)
        </text>
      </g>

      <g transform="translate(860, 240)">
        <!-- Ar Condicionado Suíte (TUE) -->
        <polygon points="0,0 -16,-10 -16,10" fill="#DC2626" stroke="#0F172A" stroke-width="1.5" />
        <text x="-160" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#DC2626">
          TUE AR-COND. 12k BTU (Cir. 5)
        </text>
      </g>

      <!-- Quadro Técnico de Cargas e Disjuntores -->
      <g transform="translate(940, 160)">
        <rect x="0" y="0" width="340" height="340" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="340" height="30" fill="#0F172A" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          QUADRO DE CARGAS &amp; DISJUNTORES (NBR 5410)
        </text>

        <text x="12" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">Cir.</text>
        <text x="44" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">Descrição do Circuito</text>
        <text x="180" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">Potência</text>
        <text x="240" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">Bitola</text>
        <text x="290" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">Disjuntor</text>
        <line x1="10" y1="58" x2="330" y2="58" stroke="#CBD5E1" stroke-width="1" />

        <text x="12" y="76" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C1</text>
        <text x="44" y="76" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">Iluminação Social</text>
        <text x="180" y="76" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">800 VA</text>
        <text x="240" y="76" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">1.5 mm²</text>
        <text x="290" y="76" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">10A DIN</text>

        <text x="12" y="98" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C2</text>
        <text x="44" y="98" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">Iluminação Íntima/Serv.</text>
        <text x="180" y="98" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">600 VA</text>
        <text x="240" y="98" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">1.5 mm²</text>
        <text x="290" y="98" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">10A DIN</text>

        <text x="12" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C3</text>
        <text x="44" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">TUGs Sala e Quartos</text>
        <text x="180" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">2200 VA</text>
        <text x="240" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">2.5 mm²</text>
        <text x="290" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">20A DIN</text>

        <text x="12" y="142" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C4</text>
        <text x="44" y="142" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">TUGs Cozinha e Serviço</text>
        <text x="180" y="142" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">3600 VA</text>
        <text x="240" y="142" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">4.0 mm²</text>
        <text x="290" y="142" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">25A DIN</text>

        <text x="12" y="164" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C5</text>
        <text x="44" y="164" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">TUE Chuveiro BWC (220V)</text>
        <text x="180" y="164" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">6800 W</text>
        <text x="240" y="164" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">6.0 mm²</text>
        <text x="290" y="164" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">32A Bip</text>

        <text x="12" y="186" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">C6</text>
        <text x="44" y="186" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">TUE Ar Condicionado</text>
        <text x="180" y="186" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">1800 W</text>
        <text x="240" y="186" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">2.5 mm²</text>
        <text x="290" y="186" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">16A Bip</text>

        <line x1="10" y1="202" x2="330" y2="202" stroke="#0F172A" stroke-width="1.5" />
        <text x="14" y="222" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Potência Total Instalada:</text>
        <text x="210" y="222" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">15.80 kVA</text>
        
        <text x="14" y="244" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Demanda Estimada:</text>
        <text x="210" y="244" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C">9.60 kVA (Bifásico)</text>

        <text x="14" y="266" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Disjuntor Geral:</text>
        <text x="210" y="266" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">50A Bipolar + DR 30mA</text>

        <text x="14" y="288" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Aterramento:</text>
        <text x="210" y="288" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">3 hastes cobreadas 5/8" × 2.40m</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 5: Cobertura, Telhado & Drenagem Pluvial
 */
export function gerarSvgPranchaCobertura(
  params: ParametrosGeracaoPranchas,
  _malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE COBERTURA, TELHADO & ÁGUAS PLUVIAIS",
    disciplina: "Cobertura & Drenagem",
    folha: "05/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Civil · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 10844 / NBR 15575",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        ESTRUTURA DE TELHADO (CAIMENTO i = 30%), CUMEEIRAS, CALHAS E CONDUTORES PLUVIAIS
      </text>

      <!-- Limite da Projeção das Paredes (Linha Tracejada) -->
      <rect x="180" y="160" width="680" height="700" fill="none" stroke="#94A3B8" stroke-width="2" stroke-dasharray="6 4" />
      <text x="190" y="152" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#64748B">
        PROJEÇÃO DA EDIFICAÇÃO (${params.areaConstruidaM2.toFixed(2)} m²)
      </text>

      <!-- Beiral do Telhado (Balanço de 70 cm = +56 px) -->
      <rect x="124" y="104" width="792" height="812" fill="#FEF3C7" fill-opacity="0.25" stroke="#D97706" stroke-width="3" />
      <text x="134" y="96" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#D97706">
        BEIRAL DO TELHADO (BALANÇO 0.70 m EM TODO O PERÍMETRO)
      </text>

      <!-- Linha da Cumeeira Central -->
      <line x1="520" y1="104" x2="520" y2="916" stroke="#9A3412" stroke-width="5" />
      <text x="530" y="200" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#9A3412">
        CUMEEIRA CENTRAL
      </text>

      <!-- Caimentos do Telhado (Água 1 e Água 2) com Setas -->
      <g stroke="#9A3412" stroke-width="2.5" fill="none">
        <!-- Água Esquerda -->
        <line x1="480" y1="480" x2="220" y2="480" />
        <polygon points="220,474 205,480 220,486" fill="#9A3412" />
        <text x="350" y="470" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#9A3412" text-anchor="middle">
          ÁGUA 1 (i = 30%)
        </text>

        <!-- Água Direita -->
        <line x1="560" y1="480" x2="820" y2="480" />
        <polygon points="820,474 835,480 820,486" fill="#9A3412" />
        <text x="690" y="470" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#9A3412" text-anchor="middle">
          ÁGUA 2 (i = 30%)
        </text>
      </g>

      <!-- Calhas em Chapa Galvanizada nos Beirais Laterais -->
      <g stroke="#0284C7" stroke-width="6">
        <line x1="124" y1="104" x2="124" y2="916" />
        <line x1="916" y1="104" x2="916" y2="916" />
      </g>
      <text x="60" y="480" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0284C7" transform="rotate(-90 60 480)">
        CALHA METÁLICA CORTE 33 (CHAPA GALVANIZADA Nº 24)
      </text>

      <!-- Condutores Pluviais Verticais (Tubos de Descida Ø 75mm nos 4 cantos) -->
      <g transform="translate(124, 104)">
        <circle cx="0" cy="0" r="10" fill="#0284C7" />
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">CDP-01 (Ø 75mm)</text>
      </g>
      <g transform="translate(124, 916)">
        <circle cx="0" cy="0" r="10" fill="#0284C7" />
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">CDP-02 (Ø 75mm)</text>
      </g>
      <g transform="translate(916, 104)">
        <circle cx="0" cy="0" r="10" fill="#0284C7" />
        <text x="-90" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">CDP-03 (Ø 75mm)</text>
      </g>
      <g transform="translate(916, 916)">
        <circle cx="0" cy="0" r="10" fill="#0284C7" />
        <text x="-90" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">CDP-04 (Ø 75mm)</text>
      </g>

      <!-- Quadro Técnico de Cobertura -->
      <g transform="translate(960, 160)">
        <rect x="0" y="0" width="340" height="280" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="340" height="30" fill="#0F172A" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          ESPECIFICAÇÕES DE COBERTURA &amp; DRENAGEM
        </text>

        <text x="14" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Tipo de Telha:</text>
        <text x="150" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Cerâmica Esmaltada / Termoacústica</text>

        <text x="14" y="80" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Estrutura de Apoio:</text>
        <text x="150" y="80" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Tesouras e terças de madeira de lei / aço</text>

        <text x="14" y="105" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Inclinação do Telhado:</text>
        <text x="150" y="105" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">30,0% (16,7° de caimento)</text>

        <text x="14" y="130" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Área Real de Telhado:</text>
        <text x="150" y="130" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C">
          ${(params.areaConstruidaM2 * 1.25).toFixed(2)} m² (com beirais)
        </text>

        <text x="14" y="155" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Calhas Perimetrais:</text>
        <text x="150" y="155" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Chapa galvanizada nº 24 corte 33cm</text>

        <text x="14" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Descidas Pluviais:</text>
        <text x="150" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">4 tubos PVC Tigre DN 75mm</text>

        <text x="14" y="205" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Destinação Pluvial:</text>
        <text x="150" y="205" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Caixas de areia → Sarjeta / Cisterna</text>

        <text x="14" y="230" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Isolamento Térmico:</text>
        <text x="150" y="230" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Manta foil dupla face subcobertura</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 6: Acabamentos, Paginação de Pisos e Áreas Molhadas
 */
export function gerarSvgPranchaAcabamentos(
  params: ParametrosGeracaoPranchas,
  _malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PAGINAÇÃO DE PISOS, ÁREAS MOLHADAS & ACABAMENTOS",
    disciplina: "Acabamentos & Revestimentos",
    folha: "06/06",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Arquitetura de Interiores · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 13753 / NBR 13755",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        PONTO DE PARTIDA (0,0), SOLEIRAS EM GRANITO, DESNÍVEIS SANITÁRIOS E ESPECIFICAÇÃO DE PORCELANATOS
      </text>

      <!-- Desenho dos Ambientes com Paginação -->
      <g stroke="#0F172A" stroke-width="4">
        <rect x="180" y="160" width="340" height="280" fill="#FFFFFF" />
        <rect x="180" y="440" width="340" height="200" fill="#F8FAFC" />
        <rect x="180" y="640" width="340" height="140" fill="#F8FAFC" />
        <rect x="520" y="160" width="340" height="260" fill="#FFFFFF" />
        <rect x="520" y="420" width="340" height="140" fill="#F8FAFC" />
        <rect x="520" y="560" width="340" height="220" fill="#FFFFFF" />
      </g>

      <!-- Malha de Paginação Quadriculada de Pisos (60x60cm) -->
      <g stroke="#E2E8F0" stroke-width="1.2">
        <!-- Linhas Horizontais da Paginação -->
        <line x1="180" y1="220" x2="860" y2="220" />
        <line x1="180" y1="280" x2="860" y2="280" />
        <line x1="180" y1="340" x2="860" y2="340" />
        <line x1="180" y1="400" x2="860" y2="400" />
        <line x1="180" y1="460" x2="860" y2="460" />
        <line x1="180" y1="520" x2="860" y2="520" />
        <line x1="180" y1="580" x2="860" y2="580" />
        <line x1="180" y1="640" x2="860" y2="640" />
        <line x1="180" y1="700" x2="860" y2="700" />

        <!-- Linhas Verticais da Paginação -->
        <line x1="240" y1="160" x2="240" y2="780" />
        <line x1="300" y1="160" x2="300" y2="780" />
        <line x1="360" y1="160" x2="360" y2="780" />
        <line x1="420" y1="160" x2="420" y2="780" />
        <line x1="480" y1="160" x2="480" y2="780" />
        <line x1="580" y1="160" x2="580" y2="780" />
        <line x1="640" y1="160" x2="640" y2="780" />
        <line x1="700" y1="160" x2="700" y2="780" />
        <line x1="760" y1="160" x2="760" y2="780" />
        <line x1="820" y1="160" x2="820" y2="780" />
      </g>

      <!-- Ponto de Partida do Assentamento (0,0) -->
      <g transform="translate(180, 160)">
        <circle cx="0" cy="0" r="14" fill="#EA580C" />
        <line x1="-20" y1="0" x2="20" y2="0" stroke="#FFFFFF" stroke-width="2" />
        <line x1="0" y1="-20" x2="0" y2="20" stroke="#FFFFFF" stroke-width="2" />
        <text x="26" y="5" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#EA580C">
          PONTO DE PARTIDA (0,0) — ENTRADA SOCIAL
        </text>
      </g>

      <!-- Soleiras em Granito Cinza Andorinha Polido (Largura 15cm) -->
      <g fill="#475569" stroke="#0F172A" stroke-width="1.5">
        <!-- Soleira Entrada -->
        <rect x="175" y="320" width="10" height="50" />
        <text x="80" y="348" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#334155">
          Soleira Granito 15cm
        </text>

        <!-- Soleira Banheiro (com desnível -1.5cm) -->
        <rect x="515" y="440" width="10" height="40" />
        <text x="400" y="465" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#DC2626">
          Soleira BWC (Desnível -1.5cm)
        </text>

        <!-- Soleira Cozinha / Lavanderia -->
        <rect x="175" y="640" width="10" height="40" />
        <text x="75" y="665" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#DC2626">
          Soleira Lavand. (-1.5cm)
        </text>
      </g>

      <!-- Quadro Técnico de Acabamentos -->
      <g transform="translate(940, 160)">
        <rect x="0" y="0" width="340" height="340" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="340" height="30" fill="#0F172A" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          MEMORIAL DE ACABAMENTOS &amp; REVESTIMENTOS
        </text>

        <text x="14" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Pisos Áreas Secas:</text>
        <text x="150" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Porcelanato 60×60 / 80×80 Acetinado</text>

        <text x="14" y="82" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Pisos Áreas Molhadas:</text>
        <text x="150" y="82" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Porcelanato Antiderrapante R10</text>

        <text x="14" y="109" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Paredes Banheiros:</text>
        <text x="150" y="109" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Cerâmica Retificada até o teto (h=2.80m)</text>

        <text x="14" y="136" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Paredes Cozinha:</text>
        <text x="150" y="136" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Faixa de 60cm sobre pia e bancadas</text>

        <text x="14" y="163" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Soleiras &amp; Pingadeiras:</text>
        <text x="150" y="163" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Granito Cinza Andorinha polido e 15cm</text>

        <text x="14" y="190" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Rodapés:</text>
        <text x="150" y="190" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Rodapé embutido h = 10cm no mesmo piso</text>

        <text x="14" y="217" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Pintura Interna:</text>
        <text x="150" y="217" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Acrílica Fosca Suvinil (2 demãos)</text>

        <text x="14" y="244" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Pintura Externa:</text>
        <text x="150" y="244" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Textura Acrílica Hidrorrepelente</text>

        <text x="14" y="271" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Argamassa &amp; Rejunte:</text>
        <text x="150" y="271" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Argamassa AC-III e Rejunte Epóxi BWC</text>
      </g>
    </svg>
  `;
}

/**
 * Converte string SVG em Data URL compatível com tag <img> e navegação do Lightbox
 */
function svgParaDataUrl(svg: string): string {
  const limpo = svg.trim().replace(/\s+/g, " ");
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(limpo)}`;
}

/**
 * Gera a suíte completa das 6 Pranchas Técnicas Complementares da Edificação
 * baseada nos dados reais da planta importada
 */
export function gerarPranchasComplementaresProjetoIa(params: ParametrosGeracaoPranchas): PranchaVisualKyttoIa[] {
  const malha = calcularMalhaAmbientes(params.areaConstruidaM2, params.ambientes);
  const autorPadrao = params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D / Guimarães Construtora";
  const idPrefix = params.idProjeto || `PROJ-${Date.now().toString().slice(-6)}`;

  const svgArq = gerarSvgPranchaArquitetura(params, malha);
  const svgEst = gerarSvgPranchaEstrutural(params, malha);
  const svgEle = gerarSvgPranchaEletrica(params, malha);
  const svgCob = gerarSvgPranchaCobertura(params, malha);
  const svgAcab = gerarSvgPranchaAcabamentos(params, malha);
  const svgEst02 = gerarSvgPranchaEstruturalFerragens(params, malha);
  const svgHid02 = gerarSvgPranchaHidraulicaIsometrica(params, malha);
  const svgEle02 = gerarSvgPranchaEletricaUnifilar(params, malha);
  const svg3d01 = gerarSvgPranchaPerspectivas3D(params, malha);
  const svgCaixilhos = gerarSvgPranchaCaixilhos(params, malha);
  const svgArCond = gerarSvgPranchaArCondicionado(params, malha);
  const svgTomadas = gerarSvgPranchaEletricaTomadas(params, malha);
  const svgInterruptores = gerarSvgPranchaEletricaInterruptores(params, malha);
  const svgPaginacaoPiso = gerarSvgPranchaPaginacaoPiso(params, malha);
  const svgForroLum = gerarSvgPranchaForroLuminotecnico(params, malha);
  const svgHidDetalhada = gerarSvgPranchaHidraulicaEsgotoDetalhada(params, malha);

  return [
    {
      id: `${idPrefix}-arq-01`,
      fileName: "ARQ-01-Planta-Baixa-Arquitetonica-Executiva.svg",
      title: `ARQ-01 · Planta Baixa Arquitetônica Executiva & Layout (${params.areaConstruidaM2.toFixed(1)} m²)`,
      disciplina: "Arquitetura",
      autor: autorPadrao,
      url: svgParaDataUrl(svgArq),
      sizeBytes: Buffer.byteLength(svgArq, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-01-Planta-Baixa-Executiva.pdf",
      pdfUrl: "/projetos/executivos/ARQ-01-Planta-Baixa-Executiva.pdf",
      descricao: `Planta baixa executiva completa com layout humanizado, compartimentação dos cômodos, cotas parciais e totais, eixos normatizados e quadro geral de esquadrias e áreas conforme NBR 15575.`,
    },
    {
      id: `${idPrefix}-arq-102`,
      fileName: "ARQ-102-Planta-Caixilhos-Esquadrias.svg",
      title: "ARQ-102 · Mapa & Quadro de Caixilhos, Portas e Esquadrias",
      disciplina: "Arquitetura & Esquadrias",
      autor: "Eng. Thiago Guimarães · CREA-MT 120489/D",
      url: svgParaDataUrl(svgCaixilhos),
      sizeBytes: Buffer.byteLength(svgCaixilhos, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-102-Planta-Caixilhos-Esquadrias.pdf",
      pdfUrl: "/projetos/executivos/ARQ-102-Planta-Caixilhos-Esquadrias.pdf",
      descricao: `Planta executiva de caixilharia com localização de portas P1 a P6, janelas J1 a J6, vão osso L×A, peitoris, detalhes de acabamento e quadro oficial de esquadrias NBR 10821.`,
    },
    {
      id: `${idPrefix}-arq-103`,
      fileName: "ARQ-103-Climatizacao-Ar-Condicionado.svg",
      title: "ARQ-103 · Climatização, Prévia de Evaporadoras & Drenos",
      disciplina: "Climatização & HVAC",
      autor: "Engenharia Térmica · Guimarães Construtora",
      url: svgParaDataUrl(svgArCond),
      sizeBytes: Buffer.byteLength(svgArCond, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-103-Climatizacao-Ar-Condicionado.pdf",
      pdfUrl: "/projetos/executivos/ARQ-103-Climatizacao-Ar-Condicionado.pdf",
      descricao: `Locação das evaporadoras split Hi-Wall (9.000 a 18.000 BTUs) sobre vãos, tubulações frigoríficas em cobre isolado, laje técnica para condensadoras e drenos embutidos NBR 16401.`,
    },
    {
      id: `${idPrefix}-arq-104`,
      fileName: "ARQ-104-Eletrica-Tomadas-Cotas-Parede.svg",
      title: "ARQ-104 · Instalações Elétricas — Planta de Tomadas & Detalhe Bacia",
      disciplina: "Instalações Elétricas",
      autor: "Engenharia Elétrica · Guimarães Construtora",
      url: svgParaDataUrl(svgTomadas),
      sizeBytes: Buffer.byteLength(svgTomadas, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-104-Eletrica-Tomadas.pdf",
      pdfUrl: "/projetos/executivos/ARQ-104-Eletrica-Tomadas.pdf",
      descricao: `Planta detalhada de tomadas baixas (0.30m), médias (1.10m) e altas (2.20m) com cotas lineares a partir dos cantos de parede, chamada de espelhos e detalhe ampliado do ponto elétrico da bacia inteligente.`,
    },
    {
      id: `${idPrefix}-arq-105`,
      fileName: "ARQ-105-Eletrica-Interruptores-Comandos.svg",
      title: "ARQ-105 · Instalações Elétricas — Interruptores, Comandos & Paralelos",
      disciplina: "Instalações Elétricas",
      autor: "Engenharia Elétrica · Guimarães Construtora",
      url: svgParaDataUrl(svgInterruptores),
      sizeBytes: Buffer.byteLength(svgInterruptores, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-105-Eletrica-Interruptores.pdf",
      pdfUrl: "/projetos/executivos/ARQ-105-Eletrica-Interruptores.pdf",
      descricao: `Locação de interruptores simples, paralelos (Three-Way) e intermediários com eixo padrão a 1.10m do piso e 0.20m do batente, circuitos independentes e comando de cabeceiras de cama.`,
    },
    {
      id: `${idPrefix}-arq-107`,
      fileName: "ARQ-107-Paginacao-Piso-Soleiras-Filetes.svg",
      title: "ARQ-107 · Paginação de Piso, Ponto de Partida (0,0) & Soleiras",
      disciplina: "Acabamentos & Paginação",
      autor: "Arquitetura & Interiores · Guimarães Construtora",
      url: svgParaDataUrl(svgPaginacaoPiso),
      sizeBytes: Buffer.byteLength(svgPaginacaoPiso, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-107-Paginacao-Piso.pdf",
      pdfUrl: "/projetos/executivos/ARQ-107-Paginacao-Pisos-Deck.pdf",
      descricao: `Planta de paginação com hachuras de deck ripado de madeira cumaru, porcelanato acetinado retificado 120×120cm, ponto de partida (0,0), relação de filetes F1-F4 e soleiras S1-S4 em madeira e ardósia.`,
    },
    {
      id: `${idPrefix}-arq-110`,
      fileName: "ARQ-110-Forro-Gesso-Tabicas-Luminotecnico.svg",
      title: "ARQ-110 · Forro de Gesso Drywall, Tabicas 2cm & Luminotécnico",
      disciplina: "Forro & Luminotécnico",
      autor: "Arquitetura & Interiores · Guimarães Construtora",
      url: svgParaDataUrl(svgForroLum),
      sizeBytes: Buffer.byteLength(svgForroLum, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ARQ-110-Forro-Gesso-Luminotecnico.pdf",
      pdfUrl: "/projetos/executivos/ARQ-110-Forro-Drywall-Luminotecnico.pdf",
      descricao: `Planta de forro rebaixado em drywall com tabica perimetral metálica de 2cm, cortineiros iluminados com fita LED 3000K, luminárias L01 (painéis 24W), spots direcionais e especificações luminotécnicas.`,
    },
    {
      id: `${idPrefix}-est-01`,
      fileName: "EST-01-Locacao-Fundacoes-Baldrames.svg",
      title: "EST-01 · Locação de Fundações, Vigas Baldrame & Pilares",
      disciplina: "Estrutura & Fundações",
      autor: "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D / Guimarães Construtora",
      url: svgParaDataUrl(svgEst),
      sizeBytes: Buffer.byteLength(svgEst, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "EST-01-Locacao-Fundacoes-Baldrames.pdf",
      pdfUrl: "/projetos/executivos/EST-01-Locacao-Fundacoes-Baldrames.pdf",
      descricao: `Projeto executivo estrutural com eixos alfanuméricos A-B-C / 1-2-3-4, locação de sapatas isoladas sob pilares P1 a P12, vigas baldrame 15×30cm, concreto usinado fck 25 MPa e aço Gerdau CA-50.`,
    },
    {
      id: `${idPrefix}-hid-01`,
      fileName: "HID-01-Instalacoes-Hidrossanitarias.svg",
      title: "HID-01 · Esgoto Sanitário, Caixas de Inspeção & Detalhes em Corte",
      disciplina: "Instalações Hidrossanitárias",
      autor: "Engenharia de Instalações · Guimarães Construtora",
      url: svgParaDataUrl(svgHidDetalhada),
      sizeBytes: Buffer.byteLength(svgHidDetalhada, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "HID-01-Instalacoes-Hidrossanitarias.pdf",
      pdfUrl: "/projetos/executivos/HID-01-Instalacoes-Hidrossanitarias.pdf",
      descricao: `Rede de esgoto sanitário DN 100/50 Tigre, caixas de inspeção CI 01/02, caixa de gordura 18L, tabelas normativas e cortes construtivos de bacia, lavatório, pia, tanque e apoios.`,
    },
    {
      id: `${idPrefix}-ele-01`,
      fileName: "ELE-01-Instalacoes-Eletricas-QDC.svg",
      title: "ELE-01 · Projeto Elétrico Executivo, Iluminação & Tomadas (QDC)",
      disciplina: "Instalações Elétricas",
      autor: "Engenharia Elétrica · Guimarães Construtora",
      url: svgParaDataUrl(svgEle),
      sizeBytes: Buffer.byteLength(svgEle, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ELE-01-Instalacoes-Eletricas-QDC.pdf",
      pdfUrl: "/projetos/executivos/ELE-01-Instalacoes-Eletricas-QDC.pdf",
      descricao: `Quadro de distribuição QDC com 16 disjuntores DIN Schneider e proteção DR 30mA, circuitos terminais independentes para chuveiro 6800W e ar condicionado, tomadas TUG/TUE e iluminação LED NBR 5410.`,
    },
    {
      id: `${idPrefix}-cob-01`,
      fileName: "COB-01-Planta-Cobertura-Drenagem.svg",
      title: "COB-01 · Planta de Cobertura, Caimentos de Telhado & Calhas Pluviais",
      disciplina: "Cobertura & Drenagem",
      autor: "Engenharia Civil · Guimarães Construtora",
      url: svgParaDataUrl(svgCob),
      sizeBytes: Buffer.byteLength(svgCob, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "COB-01-Planta-Cobertura-Drenagem.pdf",
      pdfUrl: "/projetos/executivos/COB-01-Planta-Cobertura-Drenagem.pdf",
      descricao: `Estrutura de cobertura com tesouras e caimento de 30%, cumeeira central, beirais em balanço de 70cm, calhas perimetrais em chapa galvanizada nº 24 e descidas pluviais Tigre DN 75mm conforme NBR 10844.`,
    },
    {
      id: `${idPrefix}-acab-01`,
      fileName: "ACAB-01-Paginacao-Pisos-Esquadrias.svg",
      title: "ACAB-01 · Paginação de Pisos, Áreas Molhadas & Esquadrias",
      disciplina: "Acabamentos & Revestimentos",
      autor: "Arquitetura de Interiores · Guimarães Construtora",
      url: svgParaDataUrl(svgAcab),
      sizeBytes: Buffer.byteLength(svgAcab, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ACAB-01-Paginacao-Pisos-Esquadrias.pdf",
      pdfUrl: "/projetos/executivos/ACAB-01-Paginacao-Pisos-Esquadrias.pdf",
      descricao: `Paginação de pisos porcelanatos com demarcação do ponto de saída (0,0), soleiras de granito cinza andorinha 15cm nas transições, desnível sanitário de 1,5cm e acabamento de pintura Suvinil.`,
    },
    {
      id: `${idPrefix}-est-02`,
      fileName: "EST-02-Detalhamento-Ferragens-Sapatas-Baldrames.svg",
      title: "EST-02 · Detalhamento de Ferragens, Armaduras de Sapatas & Pilares",
      disciplina: "Estrutura & Fundações",
      autor: "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D",
      url: svgParaDataUrl(svgEst02),
      sizeBytes: Buffer.byteLength(svgEst02, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "EST-02-Detalhamento-Ferragens.pdf",
      pdfUrl: "/projetos/executivos/EST-02-Detalhamento-Ferragens.pdf",
      descricao: `Armaduras de sapatas isoladas em malha dupla de aço Gerdau CA-50 φ 10.0mm c/ 15cm, estribos fechados CA-60 φ 5.0mm nas vigas baldrame e pilares, concreto fck 25 MPa e tabela de ferros NBR 6118.`,
    },
    {
      id: `${idPrefix}-hid-02`,
      fileName: "HID-02-Esquema-Isometrico-Hidraulico-Barrilete.svg",
      title: "HID-02 · Esquema Isométrico Hidráulico 3D & Detalhes de Barrilete",
      disciplina: "Instalações Hidrossanitárias",
      autor: "Eng. Thiago Guimarães · CREA-MT 120489/D",
      url: svgParaDataUrl(svgHid02),
      sizeBytes: Buffer.byteLength(svgHid02, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "HID-02-Esquema-Isometrico-Hidraulico.pdf",
      pdfUrl: "/projetos/executivos/HID-02-Esquema-Isometrico-Hidraulico.pdf",
      descricao: `Perspectiva isométrica a 30° das instalações do banheiro (chuveiro h=2.10m, lavatório h=0.60m, bacia sanitária) e cozinha gourmet, reservatório 1.000 L com barrilete duplo e alturas de pontos regulamentares.`,
    },
    {
      id: `${idPrefix}-ele-02`,
      fileName: "ELE-02-Diagrama-Unifilar-QDC-Aterramento.svg",
      title: "ELE-02 · Diagrama Unifilar QDC, Quadro de Cargas & Aterramento TN-S",
      disciplina: "Instalações Elétricas",
      autor: "Engenharia Elétrica · Guimarães Construtora",
      url: svgParaDataUrl(svgEle02),
      sizeBytes: Buffer.byteLength(svgEle02, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "ELE-02-Diagrama-Unifilar-QDC.pdf",
      pdfUrl: "/projetos/executivos/ELE-02-Diagrama-Unifilar-QDC.pdf",
      descricao: `Diagrama unifilar de alimentação bifásica/trifásica com disjuntor geral DIN 50A, DPS 45kA, IDR 63A/30mA de proteção humana, barramento tipo pente, circuitos balanceados C1 a C8 e aterramento TN-S.`,
    },
    {
      id: `${idPrefix}-3d-01`,
      fileName: "3D-01-Maquete-Eletronica-Perspectivas-MEP.svg",
      title: "3D-01 · Maquete Eletrônica 3D, Perspectivas Isométricas & Raio-X MEP",
      disciplina: "Modelagem Tridimensional 3D",
      autor: "Arquitetura & BIM · Guimarães Construtora",
      url: svgParaDataUrl(svg3d01),
      sizeBytes: Buffer.byteLength(svg3d01, "utf8"),
      width: 1600,
      height: 1130,
      pdfFileName: "3D-01-Maquete-Eletronica-Perspectivas.pdf",
      pdfUrl: "/projetos/executivos/3D-01-Maquete-Eletronica-Perspectivas.pdf",
      descricao: `Vistas volumétricas 3D, corte isométrico humanizado com interiores mobiliados, visão Raio-X MEP das tubulações hidráulicas e elétricas embutidas na alvenaria e fachada noturna luminotécnica BIM LOD 350.`,
    },
  ];
}

/**
 * Gera a coleção de arquivos executivos em PDF correspondentes
 */
export function gerarArquivosPdfComplementaresProjetoIa(
  _params: ParametrosGeracaoPranchas,
): ArquivoPdfExecutivoKyttoIa[] {
  return [
    {
      originalName: "ARQ-01-Planta-Baixa-Executiva.pdf",
      fileName: "ARQ-01-Planta-Baixa-Executiva.pdf",
      url: "/projetos/executivos/ARQ-01-Planta-Baixa-Executiva.pdf",
      sizeBytes: 1415651,
    },
    {
      originalName: "ARQ-102-Planta-Caixilhos-Esquadrias.pdf",
      fileName: "ARQ-102-Planta-Caixilhos-Esquadrias.pdf",
      url: "/projetos/executivos/ARQ-102-Planta-Caixilhos-Esquadrias.pdf",
      sizeBytes: 168152,
    },
    {
      originalName: "ARQ-103-Climatizacao-Ar-Condicionado.pdf",
      fileName: "ARQ-103-Climatizacao-Ar-Condicionado.pdf",
      url: "/projetos/executivos/ARQ-103-Climatizacao-Ar-Condicionado.pdf",
      sizeBytes: 160046,
    },
    {
      originalName: "ARQ-104-Eletrica-Tomadas.pdf",
      fileName: "ARQ-104-Eletrica-Tomadas.pdf",
      url: "/projetos/executivos/ARQ-104-Eletrica-Tomadas.pdf",
      sizeBytes: 367116,
    },
    {
      originalName: "ARQ-105-Eletrica-Interruptores.pdf",
      fileName: "ARQ-105-Eletrica-Interruptores.pdf",
      url: "/projetos/executivos/ARQ-105-Eletrica-Interruptores.pdf",
      sizeBytes: 181870,
    },
    {
      originalName: "ARQ-107-Paginacao-Pisos-Deck.pdf",
      fileName: "ARQ-107-Paginacao-Pisos-Deck.pdf",
      url: "/projetos/executivos/ARQ-107-Paginacao-Pisos-Deck.pdf",
      sizeBytes: 2189332,
    },
    {
      originalName: "ARQ-110-Forro-Drywall-Luminotecnico.pdf",
      fileName: "ARQ-110-Forro-Drywall-Luminotecnico.pdf",
      url: "/projetos/executivos/ARQ-110-Forro-Drywall-Luminotecnico.pdf",
      sizeBytes: 172454,
    },
    {
      originalName: "EST-01-Locacao-Fundacoes-Baldrames.pdf",
      fileName: "EST-01-Locacao-Fundacoes-Baldrames.pdf",
      url: "/projetos/executivos/EST-01-Locacao-Fundacoes-Baldrames.pdf",
      sizeBytes: 255115,
    },
    {
      originalName: "EST-02-Detalhamento-Ferragens.pdf",
      fileName: "EST-02-Detalhamento-Ferragens.pdf",
      url: "/projetos/executivos/EST-02-Detalhamento-Ferragens.pdf",
      sizeBytes: 255930,
    },
    {
      originalName: "HID-01-Instalacoes-Hidrossanitarias.pdf",
      fileName: "HID-01-Instalacoes-Hidrossanitarias.pdf",
      url: "/projetos/executivos/HID-01-Instalacoes-Hidrossanitarias.pdf",
      sizeBytes: 1252609,
    },
    {
      originalName: "HID-02-Esquema-Isometrico-Hidraulico.pdf",
      fileName: "HID-02-Esquema-Isometrico-Hidraulico.pdf",
      url: "/projetos/executivos/HID-02-Esquema-Isometrico-Hidraulico.pdf",
      sizeBytes: 902702,
    },
    {
      originalName: "ELE-01-Instalacoes-Eletricas-QDC.pdf",
      fileName: "ELE-01-Instalacoes-Eletricas-QDC.pdf",
      url: "/projetos/executivos/ELE-01-Instalacoes-Eletricas-QDC.pdf",
      sizeBytes: 210527,
    },
    {
      originalName: "ELE-02-Diagrama-Unifilar-QDC.pdf",
      fileName: "ELE-02-Diagrama-Unifilar-QDC.pdf",
      url: "/projetos/executivos/ELE-02-Diagrama-Unifilar-QDC.pdf",
      sizeBytes: 210527,
    },
    {
      originalName: "COB-01-Planta-Cobertura-Drenagem.pdf",
      fileName: "COB-01-Planta-Cobertura-Drenagem.pdf",
      url: "/projetos/executivos/COB-01-Planta-Cobertura-Drenagem.pdf",
      sizeBytes: 1253879,
    },
    {
      originalName: "ACAB-01-Paginacao-Pisos-Esquadrias.pdf",
      fileName: "ACAB-01-Paginacao-Pisos-Esquadrias.pdf",
      url: "/projetos/executivos/ACAB-01-Paginacao-Pisos-Esquadrias.pdf",
      sizeBytes: 1137909,
    },
    {
      originalName: "3D-01-Maquete-Eletronica-Perspectivas.pdf",
      fileName: "3D-01-Maquete-Eletronica-Perspectivas.pdf",
      url: "/projetos/executivos/3D-01-Maquete-Eletronica-Perspectivas.pdf",
      sizeBytes: 1302967,
    },
    {
      originalName: "DOSSIE-COMPLETO-ENGENHARIA-GUIMARAES.pdf",
      fileName: "DOSSIE-COMPLETO-ENGENHARIA-GUIMARAES.pdf",
      url: "/projetos/executivos/DOSSIE-COMPLETO-ENGENHARIA-GUIMARAES.pdf",
      sizeBytes: 2450000,
    },
  ];
}
