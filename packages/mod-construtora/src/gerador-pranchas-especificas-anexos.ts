import type { AmbienteDefinido, ParametrosGeracaoPranchas } from "./gerador-pranchas-complementares.ts";
import { gerarMolduraECarimboSvg } from "./gerador-pranchas-moldura.ts";

/**
 * Prancha ARQ-102: Mapa & Quadro de Caixilhos e Esquadrias
 * Inspirada fielmente na folha ARQ 102 (Chalé das Mães - Haras Aroeira)
 */
export function gerarSvgPranchaCaixilhos(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE CAIXILHOS, ESQUADRIAS & VÃOS (ARQ 102)",
    disciplina: "Arquitetura & Esquadrias",
    folha: "ARQ 102",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 10821 / NBR 15575",
  });

  const { ambientes } = malha;

  const desenhosParedes = ambientes
    .map(
      (amb) => `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#FAFAFA" stroke="#0F172A" stroke-width="5" />
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 4}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 + 12}" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#64748B" text-anchor="middle">
        Área: ${amb.areaM2.toFixed(2)} m² · P.D. 2,80m
      </text>
    `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 102 — LOCALIZAÇÃO E RELAÇÃO DE CAIXILHOS, PORTAS E JANELAS (ESCALA 1:50)
      </text>

      <!-- Paredes dos Ambientes -->
      <g>
        ${desenhosParedes}
      </g>

      <!-- Portas Externas e Internas com arcos e tags P1..P6 -->
      <g transform="translate(180, 320)">
        <path d="M 0 0 A 55 55 0 0 1 55 55" fill="none" stroke="#0284C7" stroke-width="2" stroke-dasharray="3 3" />
        <line x1="0" y1="55" x2="55" y2="55" stroke="#0F172A" stroke-width="3" />
        <circle cx="-25" cy="28" r="14" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.8" />
        <text x="-25" y="32" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0284C7" text-anchor="middle">P1</text>
      </g>

      <g transform="translate(520, 780)">
        <line x1="0" y1="0" x2="80" y2="0" stroke="#0284C7" stroke-width="4" />
        <circle cx="40" cy="-20" r="14" fill="#FFFFFF" stroke="#0284C7" stroke-width="1.8" />
        <text x="40" y="-16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0284C7" text-anchor="middle">P2</text>
      </g>

      <g transform="translate(520, 260)">
        <path d="M 0 0 A 45 45 0 0 1 45 45" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-dasharray="3 3" />
        <line x1="0" y1="45" x2="45" y2="45" stroke="#0F172A" stroke-width="2.5" />
        <circle cx="-20" cy="22" r="12" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
        <text x="-20" y="26" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB" text-anchor="middle">P4</text>
      </g>
      <g transform="translate(520, 660)">
        <path d="M 0 0 A 45 45 0 0 1 45 45" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-dasharray="3 3" />
        <line x1="0" y1="45" x2="45" y2="45" stroke="#0F172A" stroke-width="2.5" />
        <circle cx="-20" cy="22" r="12" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
        <text x="-20" y="26" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB" text-anchor="middle">P4</text>
      </g>

      <g transform="translate(520, 440)">
        <path d="M 0 0 A 40 40 0 0 1 40 40" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-dasharray="3 3" />
        <line x1="0" y1="40" x2="40" y2="40" stroke="#0F172A" stroke-width="2.5" />
        <circle cx="-20" cy="20" r="12" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
        <text x="-20" y="24" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB" text-anchor="middle">P5</text>
      </g>

      <!-- Caixilhos / Janelas J1..J6 -->
      <g transform="translate(180, 220)">
        <line x1="0" y1="0" x2="0" y2="70" stroke="#0284C7" stroke-width="6" />
        <circle cx="-24" cy="35" r="14" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.8" />
        <text x="-24" y="39" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C" text-anchor="middle">J1</text>
      </g>

      <g transform="translate(180, 500)">
        <line x1="0" y1="0" x2="0" y2="60" stroke="#0284C7" stroke-width="6" />
        <circle cx="-24" cy="30" r="14" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.8" />
        <text x="-24" y="34" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C" text-anchor="middle">J2</text>
      </g>

      <g transform="translate(860, 220)">
        <line x1="0" y1="0" x2="0" y2="70" stroke="#0284C7" stroke-width="6" />
        <circle cx="24" cy="35" r="14" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.8" />
        <text x="24" y="39" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C" text-anchor="middle">J4</text>
      </g>
      <g transform="translate(860, 620)">
        <line x1="0" y1="0" x2="0" y2="70" stroke="#0284C7" stroke-width="6" />
        <circle cx="24" cy="35" r="14" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.8" />
        <text x="24" y="39" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C" text-anchor="middle">J4</text>
      </g>

      <g transform="translate(860, 460)">
        <line x1="0" y1="0" x2="0" y2="40" stroke="#0284C7" stroke-width="6" />
        <circle cx="24" cy="20" r="14" fill="#FFFFFF" stroke="#EA580C" stroke-width="1.8" />
        <text x="24" y="24" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#EA580C" text-anchor="middle">J5</text>
      </g>

      <!-- QUADROS TÉCNICOS EXECUTIVOS DE ESQUADRIAS -->
      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="360" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="360" height="22" fill="#0F172A" />
        <text x="180" y="15" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          RELAÇÃO DE PORTAS EXTERNAS
        </text>
        
        <text x="10" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">LEGENDA</text>
        <text x="65" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">DESCRIÇÃO</text>
        <text x="260" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">VÃO OSSO</text>
        <text x="330" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">QNT.</text>
        <line x1="0" y1="44" x2="360" y2="44" stroke="#CBD5E1" stroke-width="1" />

        <text x="14" y="62" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">P1</text>
        <text x="65" y="60" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta de abrir madeira maciça c/ puxador</text>
        <text x="65" y="70" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">inox 80cm e fechadura rolete</text>
        <text x="260" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,90 × 2,15m</text>
        <text x="336" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>

        <text x="14" y="96" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">P2</text>
        <text x="65" y="94" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta de correr alumínio preto fosco 3 folhas</text>
        <text x="65" y="104" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">vidro laminado 8mm incolor</text>
        <text x="260" y="98" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">2,40 × 2,15m</text>
        <text x="336" y="98" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>

        <text x="14" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">P3</text>
        <text x="65" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta de serviço alumínio veneziana</text>
        <text x="65" y="138" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">fechadura tetra de segurança</text>
        <text x="260" y="132" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,85 × 2,15m</text>
        <text x="336" y="132" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>
      </g>

      <g transform="translate(560, 890)">
        <rect x="0" y="0" width="340" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="340" height="22" fill="#0F172A" />
        <text x="170" y="15" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          RELAÇÃO DE PORTAS INTERNAS
        </text>

        <text x="10" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">LEGENDA</text>
        <text x="65" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">DESCRIÇÃO</text>
        <text x="240" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">VÃO OSSO</text>
        <text x="310" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">QNT.</text>
        <line x1="0" y1="44" x2="340" y2="44" stroke="#CBD5E1" stroke-width="1" />

        <text x="14" y="62" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P4</text>
        <text x="65" y="60" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta madeira semi-oca acab. branco</text>
        <text x="65" y="70" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">guarnições 7cm e borracha amortecedora</text>
        <text x="240" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,85 × 2,15m</text>
        <text x="316" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">03</text>

        <text x="14" y="96" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P5</text>
        <text x="65" y="94" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta madeira para banheiros/lavabo</text>
        <text x="65" y="104" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">fechadura livre/ocupado</text>
        <text x="240" y="98" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,75 × 2,15m</text>
        <text x="316" y="98" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">02</text>

        <text x="14" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">P6</text>
        <text x="65" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">Porta de correr embutida na marcenaria</text>
        <text x="65" y="138" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">fechamento tipo concha</text>
        <text x="240" y="132" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,80 × 2,15m</text>
        <text x="316" y="132" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>
      </g>

      <g transform="translate(920, 890)">
        <rect x="0" y="0" width="370" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="370" height="22" fill="#0F172A" />
        <text x="185" y="15" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          RELAÇÃO DE CAIXILHOS &amp; JANELAS
        </text>

        <text x="8" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">LEGENDA</text>
        <text x="60" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">DESCRIÇÃO</text>
        <text x="230" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">VÃO OSSO</text>
        <text x="295" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">PEIT.</text>
        <text x="340" y="38" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">QNT.</text>
        <line x1="0" y1="44" x2="370" y2="44" stroke="#CBD5E1" stroke-width="1" />

        <text x="12" y="60" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#EA580C">J1</text>
        <text x="60" y="58" font-family="Arial, Helvetica, sans-serif" font-size="7.8" fill="#334155">Janela 4 folhas vidro temperado 8mm</text>
        <text x="60" y="68" font-family="Arial, Helvetica, sans-serif" font-size="7.2" fill="#64748B">perfil linha Suprema preto</text>
        <text x="230" y="62" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">2,00 × 1,20m</text>
        <text x="295" y="62" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,00m</text>
        <text x="345" y="62" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">01</text>

        <text x="12" y="90" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#EA580C">J2</text>
        <text x="60" y="88" font-family="Arial, Helvetica, sans-serif" font-size="7.8" fill="#334155">Janela 2 folhas de correr cozinha</text>
        <text x="60" y="98" font-family="Arial, Helvetica, sans-serif" font-size="7.2" fill="#64748B">vidro 6mm translúcido</text>
        <text x="230" y="92" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,50 × 1,00m</text>
        <text x="295" y="92" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,20m</text>
        <text x="345" y="92" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">01</text>

        <text x="12" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#EA580C">J4</text>
        <text x="60" y="118" font-family="Arial, Helvetica, sans-serif" font-size="7.8" fill="#334155">Janela quartos c/ persiana integrada</text>
        <text x="60" y="128" font-family="Arial, Helvetica, sans-serif" font-size="7.2" fill="#64748B">motorizada / acionamento remoto</text>
        <text x="230" y="122" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,50 × 1,20m</text>
        <text x="295" y="122" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,00m</text>
        <text x="345" y="122" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">02</text>

        <text x="12" y="150" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#EA580C">J5</text>
        <text x="60" y="148" font-family="Arial, Helvetica, sans-serif" font-size="7.8" fill="#334155">Maxi-ar alumínio e vidro pontilhado</text>
        <text x="60" y="158" font-family="Arial, Helvetica, sans-serif" font-size="7.2" fill="#64748B">fecho de toque</text>
        <text x="230" y="152" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">0,60 × 0,60m</text>
        <text x="295" y="152" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#0F172A">1,60m</text>
        <text x="345" y="152" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">02</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha ARQ-103: Climatização & Ar Condicionado
 * Inspirada na folha ARQ 103 (Chalé das Mães - Haras Aroeira)
 */
export function gerarSvgPranchaArCondicionado(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE CLIMATIZAÇÃO & AR CONDICIONADO (ARQ 103)",
    disciplina: "Climatização & HVAC",
    folha: "ARQ 103",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Térmica · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 16401 / NBR 5410",
  });

  const { ambientes } = malha;

  const desenhosParedes = ambientes
    .map(
      (amb) => `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#FAFAFA" stroke="#0F172A" stroke-width="4" />
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
    `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 103 — PRÉVIA DE LOCAÇÃO DAS EVAPORADORAS, CONDENSADORAS &amp; DRENOS (ESCALA 1:50)
      </text>

      <g>
        ${desenhosParedes}
      </g>

      <g transform="translate(300, 162)">
        <rect x="0" y="0" width="100" height="22" fill="#0284C7" stroke="#0F172A" stroke-width="1.5" />
        <line x1="8" y1="6" x2="92" y2="6" stroke="#FFFFFF" stroke-width="1.5" />
        <line x1="8" y1="12" x2="92" y2="12" stroke="#FFFFFF" stroke-width="1.5" />
        <line x1="8" y1="18" x2="92" y2="18" stroke="#FFFFFF" stroke-width="1.5" />
        <text x="50" y="38" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7" text-anchor="middle">
          SPLIT HI-WALL 18.000 BTU (h = 2,40m)
        </text>
        <line x1="50" y1="22" x2="50" y2="55" stroke="#EA580C" stroke-width="2" stroke-dasharray="3 3" />
        <circle cx="50" cy="55" r="4" fill="#EA580C" />
        <text x="60" y="58" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#EA580C">Dreno Ø 20mm</text>
      </g>

      <g transform="translate(640, 162)">
        <rect x="0" y="0" width="85" height="20" fill="#0284C7" stroke="#0F172A" stroke-width="1.5" />
        <line x1="6" y1="5" x2="79" y2="5" stroke="#FFFFFF" stroke-width="1.2" />
        <line x1="6" y1="10" x2="79" y2="10" stroke="#FFFFFF" stroke-width="1.2" />
        <line x1="6" y1="15" x2="79" y2="15" stroke="#FFFFFF" stroke-width="1.2" />
        <text x="42" y="36" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7" text-anchor="middle">
          SPLIT 12.000 BTU (h = 2,40m)
        </text>
      </g>

      <g transform="translate(640, 562)">
        <rect x="0" y="0" width="80" height="20" fill="#0284C7" stroke="#0F172A" stroke-width="1.5" />
        <line x1="6" y1="5" x2="74" y2="5" stroke="#FFFFFF" stroke-width="1.2" />
        <line x1="6" y1="10" x2="74" y2="10" stroke="#FFFFFF" stroke-width="1.2" />
        <line x1="6" y1="15" x2="74" y2="15" stroke="#FFFFFF" stroke-width="1.2" />
        <text x="40" y="36" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7" text-anchor="middle">
          SPLIT 9.000 BTU (h = 2,40m)
        </text>
      </g>

      <g stroke="#D97706" stroke-width="2.5" fill="none" stroke-dasharray="6 3">
        <path d="M 350 162 L 350 140 L 910 140 L 910 200" />
        <path d="M 682 162 L 682 140" />
        <path d="M 680 562 L 910 562 L 910 200" />
      </g>

      <g transform="translate(930, 180)">
        <rect x="0" y="0" width="140" height="180" fill="#FEF3C7" stroke="#D97706" stroke-width="2" />
        <text x="70" y="24" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#B45309" text-anchor="middle">
          LAJE TÉCNICA
        </text>
        <circle cx="45" cy="70" r="22" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <text x="45" y="74" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A" text-anchor="middle">COND 01</text>
        <circle cx="95" cy="70" r="18" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <text x="95" y="74" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A" text-anchor="middle">COND 02</text>
        <circle cx="70" cy="130" r="18" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <text x="70" y="134" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A" text-anchor="middle">COND 03</text>
      </g>

      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="1120" height="170" fill="#FFFBEB" stroke="#F59E0B" stroke-width="1.5" rx="4" />
        <rect x="0" y="0" width="1120" height="26" fill="#F59E0B" />
        <text x="20" y="18" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          NOTAS TÉCNICAS EXECUTIVAS DE CLIMATIZAÇÃO &amp; CONDICIONAMENTO DE AR (ARQ 103)
        </text>
        <text x="20" y="50" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#78350F">
          1. É IMPORTANTE ALINHAR COM A EMPRESA DE AR CONDICIONADO CONTRATADA SOBRE OS BTUS NECESSÁRIOS PARA CADA AMBIENTE E CONSEQUENTE DIMENSÃO DAS MÁQUINAS.
        </text>
        <text x="20" y="72" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#78350F">
          2. ALTURAS DAS MÁQUINAS FICARÃO SOB RESPONSABILIDADE DA EMPRESA DE AR CONDICIONADO CONTRATADA — ATENTAR-SE AO LAYOUT E MOBILIÁRIOS EXISTENTES.
        </text>
        <text x="20" y="94" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#78350F">
          3. MÁQUINAS LOCADAS NOS DORMITÓRIOS DEVERÃO FICAR PREFERENCIALMENTE CENTRALIZADAS NO VÃO DA PORTA OU EIXO DE CIRCULAÇÃO DE AR.
        </text>
        <text x="20" y="116" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#78350F">
          4. TUBULAÇÃO FRIGORÍFICA DEVE SER EM COBRE RECOZIDO COM ISOLAMENTO TÉRMICO ELASTOMÉRICO INDIVIDUAL (NBR 16401) E DRENO EM PVC SOLDÁVEL DN 20MM.
        </text>
        <text x="20" y="138" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#78350F">
          5. PONTOS DE FORÇA 220V BIFÁSICOS LIGADOS A DISJUNTORES EXCLUSIVOS NO QUADRO GERAL QDC (CIRCUITOS INDEPENDENTES COM CONDUTOR 2.5 MM²).
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha ARQ-104: Elétrica Tomadas com Cotas de Parede & Detalhe de Bacia
 * Idêntica à Folha ARQ 104 (Chalé das Mães - Haras Aroeira)
 */
export function gerarSvgPranchaEletricaTomadas(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE INSTALAÇÕES ELÉTRICAS — TOMADAS (ARQ 104)",
    disciplina: "Instalações Elétricas",
    folha: "ARQ 104",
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

  const paredes = ambientes
    .map(
      (amb) => `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#FAFAFA" stroke="#0F172A" stroke-width="4.5" />
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 8}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 + 8}" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#64748B" text-anchor="middle">
        Área: ${amb.areaM2.toFixed(2)} m² · P.D. 2,80m
      </text>
    `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 104 — LOCAÇÃO DE TOMADAS, ALTURAS (BAIXA, MÉDIA, ALTA) E COTAS DE PAREDE (ESCALA 1:50)
      </text>

      <g>
        ${paredes}
      </g>

      <g transform="translate(180, 200)">
        <circle cx="2" cy="0" r="7" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />
        <line x1="2" y1="-7" x2="2" y2="7" stroke="#2563EB" stroke-width="2" />
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#2563EB">2 TUGs (h=0.30m) / 127V</text>
        <line x1="0" y1="0" x2="-25" y2="0" stroke="#DC2626" stroke-width="1" />
        <text x="-20" y="-4" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">0.20m</text>
      </g>

      <g transform="translate(180, 360)">
        <circle cx="2" cy="0" r="7" fill="#2563EB" fill-opacity="0.5" stroke="#2563EB" stroke-width="2" />
        <path d="M 2 -7 A 7 7 0 0 1 2 7 Z" fill="#2563EB" />
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#2563EB">1 TUG Média (h=1.10m) / 127V</text>
      </g>

      <g transform="translate(240, 440)">
        <circle cx="0" cy="2" r="7" fill="#2563EB" fill-opacity="0.5" stroke="#2563EB" stroke-width="2" />
        <path d="M -7 2 A 7 7 0 0 1 7 2 Z" fill="#2563EB" />
        <text x="-8" y="22" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#2563EB">Bancada: 2 TUEs 20A (h=1.10m)</text>
        <line x1="0" y1="0" x2="0" y2="-20" stroke="#DC2626" stroke-width="1" />
        <text x="4" y="-8" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">0.60m</text>
      </g>

      <g transform="translate(580, 420)">
        <circle cx="0" cy="2" r="7" fill="#2563EB" fill-opacity="0.5" stroke="#2563EB" stroke-width="2" />
        <path d="M -7 2 A 7 7 0 0 1 7 2 Z" fill="#2563EB" />
        <text x="12" y="6" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#2563EB">Tomada Bancada BWC (h=1.10m)</text>

        <circle cx="80" cy="60" r="7" fill="#10B981" stroke="#047857" stroke-width="2" />
        <text x="92" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#047857">Ponto Bacia Deca (h=0.20m)</text>
        <line x1="80" y1="60" x2="80" y2="90" stroke="#DC2626" stroke-width="1" />
        <text x="84" y="78" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">20cm do eixo</text>
      </g>

      <g transform="translate(860, 260)">
        <circle cx="-2" cy="0" r="7" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />
        <line x1="-2" y1="-7" x2="-2" y2="7" stroke="#2563EB" stroke-width="2" />
        <text x="-120" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#2563EB">Cabeceira Esq. (h=0.75m)</text>
      </g>
      <g transform="translate(860, 340)">
        <circle cx="-2" cy="0" r="7" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />
        <line x1="-2" y1="-7" x2="-2" y2="7" stroke="#2563EB" stroke-width="2" />
        <text x="-120" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#2563EB">Cabeceira Dir. (h=0.75m)</text>
      </g>

      <!-- DETALHE AMPLIADO DO PONTO ELÉTRICO PARA BACIA SANITÁRIA -->
      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="480" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="480" height="24" fill="#0F172A" />
        <text x="240" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          DETALHE TÉCNICO: PONTO DE ENERGIA BACIA SANITÁRIA HIGH-TECH (NBR 5410)
        </text>

        <line x1="40" y1="40" x2="40" y2="150" stroke="#0F172A" stroke-width="6" />
        <line x1="37" y1="150" x2="220" y2="150" stroke="#0F172A" stroke-width="4" />
        <path d="M 40 145 L 140 145 C 160 145 170 120 160 95 L 130 95 L 130 55 L 40 55 Z" fill="#F1F5F9" stroke="#334155" stroke-width="2" />
        <circle cx="40" cy="115" r="5" fill="#0284C7" />
        <text x="48" y="118" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#0284C7">Água AF (h=0.25m)</text>
        <circle cx="40" cy="128" r="5" fill="#10B981" stroke="#047857" stroke-width="1.5" />
        <line x1="40" y1="128" x2="80" y2="128" stroke="#047857" stroke-width="1" stroke-dasharray="2 2" />
        <text x="84" y="131" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#047857">Ponto Elétrico 127V (h=0.20m)</text>
        <text x="84" y="141" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#64748B">20cm à esquerda do eixo hidráulico</text>

        <text x="240" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">NOTAS DE INSTALAÇÃO DA BACIA:</text>
        <text x="240" y="70" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">• PONTOS ELÉTRICOS PARA BACIA HIGH-TECH SÃO</text>
        <text x="248" y="82" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">20CM À ESQUERDA DO SEU PONTO HIDRÁULICO E</text>
        <text x="248" y="94" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">20CM DE ALTURA DO PISO ACABADO.</text>
        <text x="240" y="112" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">• CIRCUITO PROTEGIDO POR DISPOSITIVO DR 30mA</text>
        <text x="240" y="126" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">• FIAÇÃO INDEPENDENTE DE COBRE 2.5 MM²</text>
      </g>

      <g transform="translate(680, 890)">
        <rect x="0" y="0" width="610" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="610" height="24" fill="#0F172A" />
        <text x="305" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          LEGENDA CONVENCIONAL DE INSTALAÇÕES ELÉTRICAS (NBR 5410)
        </text>

        <circle cx="30" cy="50" r="8" fill="#FFFFFF" stroke="#2563EB" stroke-width="2" />
        <line x1="30" y1="42" x2="30" y2="58" stroke="#2563EB" stroke-width="2" />
        <text x="50" y="54" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          TOMADA BAIXA (h = 0,30 m do piso acabado) — TUG 10A / 127V
        </text>

        <circle cx="30" cy="80" r="8" fill="#2563EB" fill-opacity="0.5" stroke="#2563EB" stroke-width="2" />
        <path d="M 30 72 A 8 8 0 0 1 30 88 Z" fill="#2563EB" />
        <text x="50" y="84" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          TOMADA MÉDIA (h = 1,10 m do piso acabado) — TUG 10A / 20A BANCADAS
        </text>

        <circle cx="30" cy="110" r="8" fill="#2563EB" stroke="#0F172A" stroke-width="2" />
        <text x="50" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          TOMADA ALTA (h = 2,20 m do piso acabado) — TUE CHUVEIRO / AR CONDICIONADO
        </text>

        <circle cx="30" cy="140" r="8" fill="#10B981" stroke="#047857" stroke-width="2" />
        <text x="50" y="144" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#047857">
          PONTO DE ENERGIA BACIA SANITÁRIA HIGH-TECH (h = 0,20 m / 127V)
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha ARQ-105: Elétrica Interruptores e Comandos
 * Inspirada na folha ARQ 105 (Chalé das Mães - Haras Aroeira)
 */
export function gerarSvgPranchaEletricaInterruptores(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE INTERRUPTORES & COMANDOS (ARQ 105)",
    disciplina: "Instalações Elétricas",
    folha: "ARQ 105",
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

  const paredes = ambientes
    .map(
      (amb) => `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#FAFAFA" stroke="#0F172A" stroke-width="4.5" />
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
    `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 105 — LOCAÇÃO DE INTERRUPTORES (EIXO h=1,10m), COMANDOS E CIRCUITOS (ESCALA 1:50)
      </text>

      <g>
        ${paredes}
      </g>

      <g transform="translate(235, 375)">
        <circle cx="0" cy="0" r="9" fill="#06B6D4" stroke="#0F172A" stroke-width="2" />
        <text x="0" y="3" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#FFFFFF" text-anchor="middle">3</text>
        <line x1="0" y1="0" x2="-20" y2="0" stroke="#DC2626" stroke-width="1" />
        <text x="-18" y="-4" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">0.20m</text>
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0891B2">3 Teclas Simples (h=1.10m)</text>
      </g>

      <g transform="translate(570, 275)">
        <circle cx="0" cy="0" r="9" fill="#06B6D4" stroke="#0F172A" stroke-width="2" />
        <text x="0" y="3" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#FFFFFF" text-anchor="middle">P</text>
        <line x1="0" y1="0" x2="-20" y2="0" stroke="#DC2626" stroke-width="1" />
        <text x="-18" y="-4" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">0.20m</text>
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0891B2">Paralelo Three-Way (h=1.10m)</text>
      </g>

      <g transform="translate(570, 455)">
        <circle cx="0" cy="0" r="9" fill="#06B6D4" stroke="#0F172A" stroke-width="2" />
        <text x="0" y="3" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#FFFFFF" text-anchor="middle">2</text>
        <line x1="0" y1="0" x2="-20" y2="0" stroke="#DC2626" stroke-width="1" />
        <text x="-18" y="-4" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#DC2626">0.20m</text>
        <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0891B2">2 Teclas: Luz + Espelho</text>
      </g>

      <g transform="translate(850, 250)">
        <circle cx="0" cy="0" r="8" fill="#EC4899" stroke="#0F172A" stroke-width="1.8" />
        <text x="-95" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#DB2777">Paralelo Cabeceira</text>
      </g>
      <g transform="translate(850, 330)">
        <circle cx="0" cy="0" r="8" fill="#EC4899" stroke="#0F172A" stroke-width="1.8" />
        <text x="-95" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#DB2777">Paralelo Cabeceira</text>
      </g>

      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="1120" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="1120" height="24" fill="#0F172A" />
        <text x="560" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          LEGENDA E NOTAS TÉCNICAS EXECUTIVAS DE INTERRUPTORES (FOLHA ARQ 105)
        </text>

        <circle cx="30" cy="50" r="9" fill="#06B6D4" stroke="#0F172A" stroke-width="2" />
        <text x="50" y="54" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          INTERRUPTORES LOCADOS COM EIXO A 1,10M DO PISO ACABADO E 0,20M DO BATENTE DA PORTA
        </text>

        <circle cx="30" cy="78" r="8" fill="#EC4899" stroke="#0F172A" stroke-width="1.8" />
        <text x="50" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          INTERRUPTORES LOCADOS COM EIXOS VARIÁVEIS CONFORME SITUAÇÃO / CABECEIRA DE CAMA (h = 0,75m)
        </text>

        <line x1="20" y1="96" x2="1100" y2="96" stroke="#E2E8F0" stroke-width="1" />

        <text x="20" y="114" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
          * INTERRUPTOR NA ENTRADA DO BANHEIRO DEVERÁ SER LOCADO NO MESMO ESPELHO DA TOMADA QUANDO INDICADO.
        </text>
        <text x="20" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
          * EIXOS DE INTERRUPTORES SOBRE MESAS DE CABECEIRAS DEFINIDOS CONFORME PROPOSTA DE PROJETO DE MARCENARIA.
        </text>
        <text x="20" y="142" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
          * CIRCUITOS E FIAÇÃO COM CABOS DE COBRE 1.5 MM² ANTI-CHAMA (NBR 5410) E ELETRODUTOS CORRUGADOS TIGREFLEX DN 25MM.
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha ARQ-107: Paginação de Piso com Ponto de Partida e Relação de Filetes e Soleiras
 * Idêntica à Folha ARQ 107 (Chalé das Mães - Haras Aroeira)
 */
export function gerarSvgPranchaPaginacaoPiso(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE PAGINAÇÃO DE PISO, SOLEIRAS & FILETES (ARQ 107)",
    disciplina: "Acabamentos & Paginação",
    folha: "ARQ 107",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Arquitetura de Interiores · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 13753",
  });

  const { ambientes } = malha;

  const desenhosPisos = ambientes
    .map((amb) => {
      const isMolhado = amb.tipo === "molhado";
      const hatch = isMolhado ? 'fill="url(#hatchDiagonalPiso)"' : 'fill="url(#hatchMadeiraPiso)"';
      return `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" ${hatch} stroke="#0F172A" stroke-width="4.5" />
      <rect x="${amb.x + amb.w / 2 - 90}" y="${amb.y + amb.h / 2 - 20}" width="180" height="40" fill="#FFFFFF" fill-opacity="0.9" rx="3" stroke="#CBD5E1" stroke-width="1"/>
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 2}" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 + 12}" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#EA580C" text-anchor="middle">
        Área: ${amb.areaM2.toFixed(2)} m²
      </text>
    `;
    })
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      <defs>
        <pattern id="hatchMadeiraPiso" width="12" height="12" patternUnits="userSpaceOnUse">
          <line x1="0" y1="0" x2="0" y2="12" stroke="#854D0E" stroke-width="1.2" />
          <line x1="6" y1="0" x2="6" y2="12" stroke="#A16207" stroke-width="0.8" />
        </pattern>
        <pattern id="hatchDiagonalPiso" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 0 20 L 20 0 M 0 0 L 20 20" stroke="#0284C7" stroke-width="0.8" />
        </pattern>
      </defs>

      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 107 — PAGINAÇÃO DE PISO, PONTO DE PARTIDA (0,0) E RELAÇÃO DE SOLEIRAS E FILETES (ESCALA 1:50)
      </text>

      <g>
        ${desenhosPisos}
      </g>

      <g transform="translate(180, 160)">
        <circle cx="0" cy="0" r="14" fill="#FFFFFF" stroke="#DC2626" stroke-width="2" />
        <path d="M 0 0 L 14 0 A 14 14 0 0 1 0 14 Z" fill="#DC2626" />
        <path d="M 0 0 L -14 0 A 14 14 0 0 1 0 -14 Z" fill="#DC2626" />
        <line x1="-20" y1="0" x2="20" y2="0" stroke="#DC2626" stroke-width="1.5" />
        <line x1="0" y1="-20" x2="0" y2="20" stroke="#DC2626" stroke-width="1.5" />
        <text x="24" y="5" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#DC2626">
          PONTO DE PARTIDA (0,0) — ENTRADA
        </text>
      </g>

      <g stroke="#0F172A" stroke-width="1.5">
        <rect x="175" y="320" width="10" height="55" fill="#78350F" />
        <text x="145" y="352" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#78350F">S1</text>
        <rect x="520" y="775" width="80" height="10" fill="#78350F" />
        <text x="555" y="802" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#78350F">S2</text>
        <rect x="515" y="440" width="10" height="40" fill="#334155" />
        <text x="490" y="465" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#334155">F1</text>
        <rect x="515" y="660" width="10" height="40" fill="#334155" />
        <text x="490" y="685" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#334155">F2</text>
      </g>

      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="460" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="460" height="24" fill="#0F172A" />
        <text x="230" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          RELAÇÃO DE FILETES E SOLEIRAS
        </text>

        <text x="12" y="40" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">LEGENDA</text>
        <text x="80" y="40" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">MATERIAL / DESCRIÇÃO</text>
        <text x="310" y="40" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">DIM. (larg × prof)</text>
        <text x="420" y="40" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">QNT.</text>
        <line x1="0" y1="46" x2="460" y2="46" stroke="#CBD5E1" stroke-width="1" />

        <text x="16" y="66" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#334155">F1</text>
        <text x="80" y="66" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">FILETE EM ARDÓSIA / GRANITO POLIDO</text>
        <text x="310" y="66" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,80 × 0,035 m</text>
        <text x="426" y="66" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">02</text>

        <text x="16" y="90" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#334155">F2</text>
        <text x="80" y="90" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">FILETE EM ARDÓSIA ÁREA MOLHADA</text>
        <text x="310" y="90" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,90 × 0,035 m</text>
        <text x="426" y="90" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>

        <text x="16" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#78350F">S1</text>
        <text x="80" y="114" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#78350F">SOLEIRA EM MADEIRA CUMARU / GRANITO</text>
        <text x="310" y="114" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">0,90 × 0,15 m</text>
        <text x="426" y="114" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>

        <text x="16" y="138" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#78350F">S2</text>
        <text x="80" y="138" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#78350F">SOLEIRA EM MADEIRA CUMARU VARANDA</text>
        <text x="310" y="138" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#0F172A">2,40 × 0,15 m</text>
        <text x="426" y="138" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">01</text>
      </g>

      <g transform="translate(660, 890)">
        <rect x="0" y="0" width="630" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="630" height="24" fill="#0F172A" />
        <text x="315" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          LEGENDA DE PISOS &amp; REVESTIMENTOS
        </text>

        <rect x="15" y="40" width="22" height="18" fill="url(#hatchMadeiraPiso)" stroke="#0F172A" stroke-width="1" />
        <text x="48" y="52" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">
          PISO DECK DE MADEIRA CUMARU RIPADO OU PORCELANATO AMADEIRADO
        </text>

        <rect x="15" y="70" width="22" height="18" fill="url(#hatchDiagonalPiso)" stroke="#0F172A" stroke-width="1" />
        <text x="48" y="82" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">
          PISO PORCELANATO RETIFICADO 120×120CM ESMALTADO ACETINADO — JUNTA DE 1MM E ARGAMASSA AC-III
        </text>

        <rect x="15" y="100" width="22" height="18" fill="#F8FAFC" stroke="#0F172A" stroke-width="1" />
        <text x="48" y="112" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">
          PISO CERÂMICA ANTIDERRAPANTE PEI-V EM ÁREAS MOLHADAS / LADRILHO HIDRÁULICO 20×20CM
        </text>

        <line x1="15" y1="126" x2="615" y2="126" stroke="#E2E8F0" stroke-width="1" />
        <text x="15" y="142" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">
          NOTAS: RODAPÉS EMBUTIDOS H=15CM EM POLIESTIRENO BRANCO OU MADEIRA. BASES EM ALVENARIA REVESTIDAS.
        </text>
        <text x="15" y="156" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">
          SEGUIR DETALHAMENTO DAS ÁREAS MOLHADAS PARA PAGINAÇÃO DE REVESTIMENTO DE PAREDE (ARQ 108).
        </text>
      </g>
    </svg>
  `;
}

/**
 * Prancha HID-01 Completa: Planta de Esgoto, Águas Pluviais & Detalhes Construtivos em Corte
 * Idêntica à Folha 01/03 (Hidráulica Alexandre Cândido - Chalé das Mães)
 */
export function gerarSvgPranchaHidraulicaEsgotoDetalhada(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA HIDROSSANITÁRIA, ESGOTO & DETALHES CONSTRUTIVOS (01/03)",
    disciplina: "Instalações Hidrossanitárias",
    folha: "HID 01/03",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Hidráulica · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 5626 / NBR 8160",
  });

  const { ambientes } = malha;

  const paredes = ambientes
    .map(
      (amb) => `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#FAFAFA" stroke="#0F172A" stroke-width="3.5" />
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2}" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
    `,
    )
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA 01/03 — REDE DE ESGOTO SANITÁRIO, ÁGUAS PLUVIAIS, CAIXAS &amp; DETALHES DE LIGAÇÃO (ESCALA 1:50)
      </text>

      <g>
        ${paredes}
      </g>

      <g stroke="#EA580C" stroke-width="4.5" fill="none">
        <circle cx="580" cy="460" r="10" fill="#EA580C" />
        <path d="M 580 460 L 680 460 L 680 520 L 890 520 L 890 680 L 1020 680" stroke-linecap="round" />
        <text x="595" y="455" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#EA580C">Bacia DN 100mm</text>
        
        <circle cx="260" cy="500" r="6" fill="#EA580C" />
        <path d="M 260 500 L 170 500 L 170 680 L 890 680" stroke-dasharray="6 3" stroke-width="3" />
        <text x="272" y="504" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#EA580C">Pia DN 50mm</text>
      </g>

      <g transform="translate(890, 680)">
        <rect x="-14" y="-14" width="28" height="28" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <text x="0" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A" text-anchor="middle">CI 01</text>
        <text x="0" y="24" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#334155" text-anchor="middle">0,40×0,40m</text>
      </g>

      <g transform="translate(1020, 680)">
        <rect x="-14" y="-14" width="28" height="28" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <text x="0" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A" text-anchor="middle">CI 02</text>
        <line x1="14" y1="0" x2="60" y2="0" stroke="#0F172A" stroke-width="3" />
        <polygon points="60,-4 70,0 60,4" fill="#0F172A" />
        <text x="75" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">P/ FOSSA SÉPTICA Ø100</text>
      </g>

      <g transform="translate(170, 520)">
        <rect x="-14" y="-14" width="28" height="28" fill="#FED7AA" stroke="#EA580C" stroke-width="2" />
        <text x="0" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#EA580C" text-anchor="middle">CG 01</text>
        <text x="-38" y="24" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#C2410C">Caixa Gordura 18L</text>
      </g>

      <g transform="translate(980, 160)">
        <rect x="0" y="0" width="310" height="90" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="310" height="20" fill="#0F172A" />
        <text x="155" y="14" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          CAIXA DE INSPEÇÃO
        </text>
        <text x="8" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">No. CAIXA</text>
        <text x="85" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">COMP (m)</text>
        <text x="165" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">LARG (m)</text>
        <text x="245" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">PROF (m)</text>
        <line x1="0" y1="40" x2="310" y2="40" stroke="#CBD5E1" stroke-width="1" />

        <text x="14" y="58" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">C.I 01</text>
        <text x="95" y="58" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
        <text x="175" y="58" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
        <text x="255" y="58" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,30 (1)</text>

        <text x="14" y="78" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">C.I 02</text>
        <text x="95" y="78" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
        <text x="175" y="78" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
        <text x="255" y="78" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,45 (2)</text>

        <g transform="translate(0, 105)">
          <rect x="0" y="0" width="310" height="65" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
          <rect x="0" y="0" width="310" height="20" fill="#0F172A" />
          <text x="155" y="14" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
            CAIXA DE GORDURA
          </text>
          <text x="8" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">No. CAIXA</text>
          <text x="85" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">COMP (m)</text>
          <text x="165" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">LARG (m)</text>
          <text x="245" y="34" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">PROF (m)</text>
          <line x1="0" y1="40" x2="310" y2="40" stroke="#CBD5E1" stroke-width="1" />
          <text x="14" y="56" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">C.G 01</text>
          <text x="95" y="56" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
          <text x="175" y="56" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,40</text>
          <text x="255" y="56" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#334155">0,60 (1)</text>
        </g>

        <g transform="translate(0, 185)">
          <rect x="0" y="0" width="310" height="150" fill="#FFFBEB" stroke="#F59E0B" stroke-width="1.2" />
          <rect x="0" y="0" width="310" height="20" fill="#F59E0B" />
          <text x="155" y="14" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
            NOTAS GERAIS DE INSTALAÇÃO (NBR 5626 / NBR 8160)
          </text>
          <text x="8" y="35" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            01- AS TUBULAÇÕES DE ESGOTO PRIMÁRIO E SECUNDÁRIO SERÃO EXECUTADAS
          </text>
          <text x="8" y="47" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            C/ TUBOS E CONEXÕES DE PVC RÍGIDO SOLDÁVEL TIGRE ESCOTO NBR 5688.
          </text>
          <text x="8" y="63" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            02- AS TUBULAÇÕES DE ÁGUAS PLUVIAIS SERÃO EXECUTADAS C/ TUBOS DE PVC.
          </text>
          <text x="8" y="79" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            03- AS TUBULAÇÕES DE ÁGUA FRIA SERÃO SOLDÁVEIS MARROM TIGRE NBR 5626.
          </text>
          <text x="8" y="95" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            04- TUBULAÇÕES DE ESGOTO C/ DIÂMETRO ATÉ 75MM SERÃO EXECUTADAS C/
          </text>
          <text x="8" y="107" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            DECLIVIDADE MÍNIMA DE 2% (i = 2%). AS DE 100MM C/ CAIMENTO MÍNIMO DE 1%.
          </text>
          <text x="8" y="123" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#78350F">
            05- TODAS AS CAIXAS DE GORDURA SERÃO OBRIGATORIAMENTE SIFONADAS.
          </text>
        </g>
      </g>

      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="780" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="780" height="22" fill="#0F172A" />
        <text x="390" y="15" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          DETALHES CONSTRUTIVOS EM CORTE DAS LIGAÇÕES HIDROSSANITÁRIAS
        </text>

        <g transform="translate(40, 35)">
          <path d="M 0 0 L 20 0 L 20 60 L 40 60" fill="none" stroke="#0284C7" stroke-width="2" />
          <circle cx="20" cy="20" r="4" fill="#0284C7" />
          <text x="28" y="24" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#0284C7">Engate Flexível</text>
          <text x="0" y="80" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">LAVATÓRIO (AF)</text>
        </g>

        <g transform="translate(160, 35)">
          <path d="M 0 40 L 40 40 C 60 40 70 20 60 0 L 20 0" fill="none" stroke="#EA580C" stroke-width="2.5" />
          <path d="M 40 40 L 40 70" stroke="#EA580C" stroke-width="3" />
          <text x="48" y="60" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#EA580C">Curva 90° DN 100</text>
          <text x="0" y="80" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">VASO SANITÁRIO</text>
        </g>

        <g transform="translate(300, 35)">
          <rect x="0" y="0" width="50" height="20" fill="#E2E8F0" stroke="#475569" stroke-width="1.5" />
          <path d="M 25 20 L 25 35 C 25 50 45 50 45 35 L 45 60 L 60 60" fill="none" stroke="#EA580C" stroke-width="2" />
          <text x="32" y="70" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#EA580C">Sifão c/ Adaptador</text>
          <text x="5" y="80" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">PIA COZINHA</text>
        </g>

        <g transform="translate(440, 35)">
          <line x1="20" y1="0" x2="20" y2="70" stroke="#0284C7" stroke-width="2.5" />
          <rect x="14" y="35" width="12" height="12" fill="#D97706" />
          <circle cx="20" cy="5" r="5" fill="#0284C7" />
          <text x="30" y="44" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#D97706">Reg. Pressão h=1.10m</text>
          <text x="5" y="80" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">CHUVEIRO (h=2.10m)</text>
        </g>

        <g transform="translate(580, 26)">
          <rect x="0" y="0" width="180" height="130" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" />
          <text x="90" y="14" font-family="Arial, Helvetica, sans-serif" font-size="7.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
            ESPAÇAMENTO ENTRE APOIOS
          </text>
          <text x="10" y="30" font-family="Arial, Helvetica, sans-serif" font-size="7" font-weight="bold" fill="#0F172A">DIÂMETRO</text>
          <text x="110" y="30" font-family="Arial, Helvetica, sans-serif" font-size="7" font-weight="bold" fill="#0F172A">L (m)</text>
          <line x1="6" y1="34" x2="174" y2="34" stroke="#CBD5E1" stroke-width="1" />
          <text x="10" y="48" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">DN 20 (1/2")</text>
          <text x="120" y="48" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">0,80</text>
          <text x="10" y="64" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">DN 25 (3/4")</text>
          <text x="120" y="64" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">0,90</text>
          <text x="10" y="80" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">DN 32 (1")</text>
          <text x="120" y="80" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">1,10</text>
          <text x="10" y="96" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">DN 50 (1 1/2")</text>
          <text x="120" y="96" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">1,50</text>
          <text x="10" y="112" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">DN 100 (4")</text>
          <text x="120" y="112" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#334155">2,50</text>
        </g>
      </g>

      <g transform="translate(980, 520)">
        <rect x="0" y="0" width="310" height="150" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="310" height="20" fill="#0F172A" />
        <text x="155" y="14" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          DETALHE DE DRENO DE LAJE &amp; CAIXA DE INSPEÇÃO
        </text>

        <rect x="25" y="40" width="80" height="80" fill="#F1F5F9" stroke="#0F172A" stroke-width="2" />
        <rect x="20" y="35" width="90" height="10" fill="#94A3B8" stroke="#0F172A" stroke-width="1" />
        <line x1="5" y1="90" x2="25" y2="90" stroke="#EA580C" stroke-width="3" />
        <line x1="105" y1="95" x2="125" y2="95" stroke="#EA580C" stroke-width="3" />
        <text x="65" y="132" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#0F172A" text-anchor="middle">Corte C.I. (Canaleta em V)</text>

        <g transform="translate(160, 45)">
          <line x1="0" y1="30" x2="120" y2="30" stroke="#0F172A" stroke-width="4" />
          <path d="M 40 30 L 40 70 L 60 70 L 60 30" fill="none" stroke="#0284C7" stroke-width="3" />
          <ellipse cx="50" cy="30" rx="15" ry="10" fill="#38BDF8" stroke="#0284C7" stroke-width="1.5" />
          <text x="60" y="85" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#0284C7">Ralo Esférico / Grelha</text>
          <text x="60" y="95" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#64748B">Camada Impermeabilizante</text>
        </g>
      </g>
    </svg>
  `;
}

/**
 * Prancha ARQ-110: Paginação de Forro, Teto, Tabica & Projeto Luminotécnico
 * Inspirada na folha ARQ 110 e PROJETO HARAS ILUMINAÇÃO
 */
export function gerarSvgPranchaForroLuminotecnico(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "PLANTA DE FORRO, TETO & LUMINOTÉCNICO (ARQ 110)",
    disciplina: "Forro & Luminotécnico",
    folha: "ARQ 110",
    escala: "1:50",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Arquitetura & Interiores · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 15755 / NBR 5410",
  });

  const { ambientes } = malha;

  const forros = ambientes
    .map((amb) => {
      const isBwc = /banh|bwc|lavab/i.test(amb.nome);
      const peDireito = isBwc ? "P.D. 2,60m" : "P.D. 2,80m";
      return `
      <rect x="${amb.x}" y="${amb.y}" width="${amb.w}" height="${amb.h}" fill="#F8FAFC" stroke="#0F172A" stroke-width="4" />
      <rect x="${amb.x + 8}" y="${amb.y + 8}" width="${amb.w - 16}" height="${amb.h - 16}" fill="none" stroke="#94A3B8" stroke-width="1.2" stroke-dasharray="3 3" />
      
      <g transform="translate(${amb.x + amb.w / 2}, ${amb.y + amb.h / 2})">
        <circle cx="0" cy="0" r="14" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
        <circle cx="0" cy="0" r="4" fill="#CA8A04" />
        <text x="0" y="24" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#854D0E" text-anchor="middle">L01 (24W 3000K)</text>
      </g>

      <g transform="translate(${amb.x + 50}, ${amb.y + 50})">
        <circle cx="0" cy="0" r="6" fill="#FDE047" stroke="#A16207" stroke-width="1.5" />
        <text x="12" y="3" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#A16207">Spot 5W</text>
      </g>

      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 28}" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
        ${amb.nome.toUpperCase()}
      </text>
      <text x="${amb.x + amb.w / 2}" y="${amb.y + amb.h / 2 - 14}" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#0284C7" text-anchor="middle">
        FORRO GESSO DRYWALL (${peDireito})
      </text>
    `;
    })
    .join("\n");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="bold" fill="#0F172A">
        FOLHA ARQ 110 — PLANTA DE FORRO DE GESSO, TABICAS PERIMETRAIS &amp; PROJETO LUMINOTÉCNICO (ESCALA 1:50)
      </text>

      <g>
        ${forros}
      </g>

      <g transform="translate(180, 200)">
        <rect x="0" y="0" width="8" height="80" fill="#FDE047" stroke="#EAB308" stroke-width="1.5" />
        <text x="14" y="42" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#A16207">
          Cortineiro Iluminado LED 3000K (15cm)
        </text>
      </g>
      <g transform="translate(852, 200)">
        <rect x="0" y="0" width="8" height="80" fill="#FDE047" stroke="#EAB308" stroke-width="1.5" />
        <text x="-160" y="42" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#A16207">
          Cortineiro Iluminado LED (15cm)
        </text>
      </g>

      <g transform="translate(180, 890)">
        <rect x="0" y="0" width="1120" height="170" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
        <rect x="0" y="0" width="1120" height="24" fill="#0F172A" />
        <text x="560" y="16" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
          LEGENDA TÉCNICA DE FORRO, TABICAS &amp; ESPECIFICAÇÃO LUMINOTÉCNICA (ARQ 110)
        </text>

        <circle cx="35" cy="52" r="11" fill="#FEF08A" stroke="#CA8A04" stroke-width="2" />
        <text x="35" y="56" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#854D0E" text-anchor="middle">L01</text>
        <text x="58" y="52" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          PAINEL LED EMBUTIR QUADRADO 24W (40×40CM) BIVOLT — TEMP. DE COR 3000K (BRANCO QUENTE) 2100 LUMENS
        </text>
        <text x="58" y="64" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">
          Aplicação: Sala de Estar, Jantar, Cozinha, Quartos e Corredor
        </text>

        <circle cx="35" cy="85" r="7" fill="#FDE047" stroke="#A16207" stroke-width="1.5" />
        <text x="58" y="85" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          SPOT RECUADO DIRECIONÁVEL DICROICA LED GU10 5W (3000K) FACHO 36° ANTIOFUSCANTE
        </text>
        <text x="58" y="97" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">
          Aplicação: Destaque de quadros, cabeceiras, bancadas e circulação
        </text>

        <rect x="25" y="112" width="20" height="6" fill="#FDE047" stroke="#EAB308" stroke-width="1.5" />
        <text x="58" y="118" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A">
          FITA LED COB 24V IP20 14W/M (3000K) COM DRIVER SLIM DIMERIZÁVEL EM PERFIL DE ALUMÍNIO EMBUTIDO
        </text>
        <text x="58" y="130" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#64748B">
          Aplicação: Cortineiros iluminados e iluminação indireta sob bancadas e armários
        </text>

        <line x1="20" y1="140" x2="1100" y2="140" stroke="#CBD5E1" stroke-width="1" />
        <text x="20" y="155" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
          NOTAS EXECUTIVAS: FORRO EM PLACAS DE GESSO ACARTONADO ST 12.5MM (RU RESISTENTE À UMIDADE NAS ÁREAS MOLHADAS).
        </text>
        <text x="20" y="165" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
          TABICA METÁLICA PERIMETRAL COM RECUO DE 2CM E DESNÍVEL DE 3CM PINTADA EM PRETO FOSCO OU BRANCO.
        </text>
      </g>
    </svg>
  `;
}
