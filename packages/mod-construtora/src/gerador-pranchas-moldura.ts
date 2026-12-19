export interface DadosMolduraCarimbo {
  tituloPrancha: string;
  disciplina: string;
  folha: string;
  escala: string;
  nomeProjeto: string;
  areaConstruidaM2: number;
  cidade: string;
  uf: string;
  responsavelTecnico: string;
  artRrtNumero: string;
  normaReferencia: string;
}

/**
 * Gera a moldura, carimbo e cabeçalho oficial ABNT da prancha técnica
 */
export function gerarMolduraECarimboSvg(params: DadosMolduraCarimbo): string {
  const dataHoje = "19/12/2026";
  const {
    tituloPrancha,
    disciplina,
    folha,
    escala,
    nomeProjeto,
    areaConstruidaM2,
    cidade,
    uf,
    responsavelTecnico,
    artRrtNumero,
    normaReferencia,
  } = params;

  return `
    <!-- Grade Milimétrica de Engenharia -->
    <defs>
      <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
        <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#F1F5F9" stroke-width="1"/>
      </pattern>
      <pattern id="hatchMolhado" width="16" height="16" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="16" stroke="#E2E8F0" stroke-width="1.5" />
      </pattern>
      <pattern id="pilarHatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#1E293B" stroke-width="2" />
      </pattern>
    </defs>
    <rect width="1600" height="1130" fill="#FFFFFF" />
    <rect width="1600" height="1130" fill="url(#grid)" />

    <!-- Margens Normatizadas ABNT NBR 16636 (25mm esquerda, 10mm demais) -->
    <rect x="35" y="25" width="1530" height="1080" fill="none" stroke="#0F172A" stroke-width="3" />
    <rect x="40" y="30" width="1520" height="1070" fill="none" stroke="#94A3B8" stroke-width="1" />

    <!-- Cabeçalho Superior Esquerdo -->
    <g transform="translate(60, 55)">
      <rect x="0" y="0" width="420" height="48" rx="6" fill="#0F172A" />
      <text x="16" y="30" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#F8FAFC">
        GUIMARÃES CONSTRUTORA &amp; ENGENHARIA
      </text>
      <text x="16" y="44" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#94A3B8">
        DEPARTAMENTO DE PROJETOS &amp; SUPRIMENTOS TÉCNICOS
      </text>
      <rect x="430" y="0" width="170" height="48" rx="6" fill="#EA580C" />
      <text x="445" y="25" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
        DISCIPLINA
      </text>
      <text x="445" y="40" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">
        ${disciplina.toUpperCase()}
      </text>
    </g>

    <!-- Rosa dos Ventos / Indicador do Norte Técnico -->
    <g transform="translate(1490, 75)">
      <circle cx="0" cy="0" r="28" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5" />
      <polygon points="0,-24 -6,0 0,-4" fill="#0F172A" />
      <polygon points="0,-24 6,0 0,-4" fill="#94A3B8" />
      <polygon points="0,24 -6,0 0,4" fill="#E2E8F0" />
      <polygon points="0,24 6,0 0,4" fill="#94A3B8" />
      <polygon points="-24,0 0,-6 -4,0" fill="#E2E8F0" />
      <polygon points="24,0 0,-6 4,0" fill="#E2E8F0" />
      <text x="-4" y="-28" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A">N</text>
    </g>

    <!-- CARIMBO OFICIAL DE ENGENHARIA (Selo ABNT) -->
    <g transform="translate(1040, 850)">
      <!-- Fundo do Carimbo -->
      <rect x="0" y="0" width="510" height="240" fill="#F8FAFC" stroke="#0F172A" stroke-width="2.5" />
      
      <!-- Linhas Divisórias -->
      <line x1="0" y1="50" x2="510" y2="50" stroke="#0F172A" stroke-width="1.5" />
      <line x1="0" y1="100" x2="510" y2="100" stroke="#0F172A" stroke-width="1" />
      <line x1="0" y1="150" x2="510" y2="150" stroke="#0F172A" stroke-width="1" />
      <line x1="0" y1="195" x2="510" y2="195" stroke="#0F172A" stroke-width="1" />
      <line x1="330" y1="50" x2="330" y2="150" stroke="#0F172A" stroke-width="1" />
      <line x1="170" y1="195" x2="170" y2="240" stroke="#0F172A" stroke-width="1" />
      <line x1="340" y1="195" x2="340" y2="240" stroke="#0F172A" stroke-width="1" />

      <!-- Cabeçalho do Carimbo -->
      <text x="14" y="24" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="bold" fill="#0F172A">
        GUIMARÃES CONSTRUTORA &amp; ENGENHARIA
      </text>
      <text x="14" y="40" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#475569">
        Projetos, Construções, Orçamentos &amp; Suprimentos · Tangará da Serra/MT
      </text>

      <!-- Empreendimento & Localização -->
      <text x="12" y="65" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">EMPREENDIMENTO / OBRA</text>
      <text x="12" y="84" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#0F172A">
        ${nomeProjeto.slice(0, 36)}
      </text>
      <text x="340" y="65" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">LOCALIDADE</text>
      <text x="340" y="84" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A">
        ${cidade} / ${uf}
      </text>

      <!-- Conteúdo da Folha & Área -->
      <text x="12" y="115" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">CONTEÚDO DA PRANCHA</text>
      <text x="12" y="136" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="bold" fill="#B45309">
        ${tituloPrancha.slice(0, 36)}
      </text>
      <text x="340" y="115" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">ÁREA CONSTRUÍDA</text>
      <text x="340" y="138" font-family="Arial, Helvetica, sans-serif" font-size="13" font-weight="bold" fill="#0F172A">
        ${areaConstruidaM2.toFixed(2)} m²
      </text>

      <!-- Responsável Técnico e ART -->
      <text x="12" y="165" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">RESPONSÁVEL TÉCNICO &amp; REGISTRO PROFISSIONAL</text>
      <text x="12" y="182" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">
        ${responsavelTecnico} · ${artRrtNumero}
      </text>

      <!-- Escala, Data e Folha -->
      <text x="12" y="210" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">ESCALA / NORMAS</text>
      <text x="12" y="228" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">
        ${escala} · ${normaReferencia}
      </text>
      <text x="180" y="210" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">DATA DE EMISSÃO</text>
      <text x="180" y="228" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">
        ${dataHoje} · R01
      </text>
      <text x="350" y="210" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">PRANCHA / FOLHA</text>
      <text x="350" y="232" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="bold" fill="#EA580C">
        ${folha}
      </text>
    </g>
  `;
}
