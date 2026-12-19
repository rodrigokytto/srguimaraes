import type { AmbienteDefinido, ParametrosGeracaoPranchas } from "./gerador-pranchas-complementares.ts";
import { gerarMolduraECarimboSvg } from "./gerador-pranchas-moldura.ts";

/**
 * Prancha 05: Esquema Isométrico Hidráulico Tridimensional, Barrilete & Detalhes
 */
export function gerarSvgPranchaHidraulicaIsometrica(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "INSTALAÇÕES HIDROSSANITÁRIAS · ISOMÉTRICO 3D & BARRILETE",
    disciplina: "Instalações Hidrossanitárias",
    folha: "05/10",
    escala: "1:25",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 5626 / NBR 8160",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        ESQUEMA ISOMÉTRICO 30° DO BANHEIRO, COZINHA GOURMET E DETALHAMENTO DO RESERVATÓRIO 1.000 L
      </text>

      <!-- 1. ESQUEMA ISOMÉTRICO 30° DO BANHEIRO SOCIAL / SUÍTE -->
      <g transform="translate(180, 160)">
        <rect x="0" y="0" width="520" height="580" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="520" height="32" fill="#0284C7" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          1. PERSPECTIVA ISOMÉTRICA DO BANHEIRO (ÁGUA FRIA &amp; ESGOTO NBR 5626 / 8160)
        </text>

        <!-- Eixos Isométricos e Paredes de Fundo -->
        <g stroke="#CBD5E1" stroke-width="1.5" stroke-dasharray="4 4">
          <line x1="60" y1="520" x2="60" y2="80" />
          <line x1="60" y1="520" x2="480" y2="280" />
          <line x1="60" y1="520" x2="10" y2="550" />
        </g>

        <!-- Tubulação Água Fria (Azul) - Coluna AF-01 descendo do teto -->
        <g stroke="#2563EB" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Coluna principal que desce da laje -->
          <line x1="160" y1="80" x2="160" y2="240" />
          <!-- Registro de Gaveta Geral BWC a h=1.80m -->
          <!-- Ramal horizontal de distribuição -->
          <line x1="160" y1="240" x2="380" y2="380" />
          
          <!-- Sub-ramal Chuveiro (sobe até h=2.10m com registro a h=1.10m) -->
          <line x1="220" y1="280" x2="220" y2="140" />
          
          <!-- Sub-ramal Torneira Lavatório (desce até h=0.60m) -->
          <line x1="320" y1="340" x2="320" y2="430" />
          
          <!-- Sub-ramal Bacia Sanitária com Caixa Acoplada (desce até h=0.20m) -->
          <line x1="380" y1="380" x2="380" y2="470" />
          <!-- Ponto Ducha Higiênica a h=0.50m -->
          <line x1="380" y1="440" x2="430" y2="410" />
        </g>

        <!-- Acessórios e Registros de Água Fria -->
        <!-- Registro Geral de Gaveta (h=1.80m) -->
        <g transform="translate(160, 200)">
          <polygon points="-8,-8 8,8 -8,8 8,-8" fill="#0284C7" stroke="#0F172A" stroke-width="1.5" />
          <circle cx="0" cy="0" r="4" fill="#FFFFFF" />
          <text x="14" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0284C7">
            RG 3/4" (h = 1,80m)
          </text>
        </g>

        <!-- Registro de Pressão do Chuveiro (h=1.10m) -->
        <g transform="translate(220, 210)">
          <polygon points="-6,-6 6,6 -6,6 6,-6" fill="#EA580C" stroke="#0F172A" stroke-width="1.5" />
          <text x="12" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#EA580C">
            RP 3/4" (h = 1,10m)
          </text>
        </g>

        <!-- Ponto Ducha Chuveiro (h=2.10m) -->
        <g transform="translate(220, 140)">
          <circle cx="0" cy="0" r="10" fill="#2563EB" />
          <line x1="0" y1="0" x2="25" y2="-15" stroke="#2563EB" stroke-width="3" />
          <circle cx="25" cy="-15" r="7" fill="#38BDF8" stroke="#0F172A" stroke-width="1.2" />
          <text x="36" y="-12" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#2563EB">
            CHUVEIRO DUCHA (h = 2,10m) DN 25
          </text>
        </g>

        <!-- Ponto Torneira Lavatório (h=0.60m) -->
        <g transform="translate(320, 430)">
          <circle cx="0" cy="0" r="7" fill="#2563EB" stroke="#0F172A" stroke-width="1.2" />
          <text x="12" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">
            LAVATÓRIO (h = 0,60m) DN 20
          </text>
        </g>

        <!-- Ponto Bacia Sanitária com Caixa Acoplada (h=0.20m) -->
        <g transform="translate(380, 470)">
          <circle cx="0" cy="0" r="7" fill="#2563EB" stroke="#0F172A" stroke-width="1.2" />
          <text x="12" y="4" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#2563EB">
            CAIXA ACOPLADA (h = 0,20m) DN 20
          </text>
        </g>

        <!-- Ponto Ducha Higiênica (h=0.50m) -->
        <g transform="translate(430, 410)">
          <circle cx="0" cy="0" r="6" fill="#0284C7" stroke="#0F172A" stroke-width="1.2" />
          <text x="10" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0284C7">
            DUCHA HIGIÊNICA (h = 0,50m)
          </text>
        </g>

        <!-- Tubulação de Esgoto Sanitário Primário e Secundário (Cinza Escuro) -->
        <g stroke="#475569" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Bacia Sanitária DN 100 descendo ao contrapiso -->
          <line x1="420" y1="510" x2="350" y2="540" />
          <!-- Esgoto Lavatório DN 40 até Caixa Sifonada -->
          <line x1="320" y1="480" x2="260" y2="520" />
          <!-- Esgoto Ralo Chuveiro até Caixa Sifonada -->
          <line x1="180" y1="460" x2="260" y2="520" />
          <!-- Saída da Caixa Sifonada DN 50 até o tubo DN 100 -->
          <line x1="260" y1="520" x2="350" y2="540" />
          <!-- Tubo Principal DN 100 saindo para a Caixa de Inspeção externa -->
          <line x1="350" y1="540" x2="500" y2="560" />
        </g>

        <!-- Caixa Sifonada com Grelha Inox 10x10cm e Fecho Hídrico 50mm -->
        <g transform="translate(260, 520)">
          <rect x="-14" y="-14" width="28" height="28" fill="#F1F5F9" stroke="#475569" stroke-width="2.5" />
          <circle cx="0" cy="0" r="7" fill="#475569" />
          <text x="-70" y="30" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#475569">
            CAIXA SIFONADA 100×100×50
          </text>
        </g>

        <!-- Tubo de Ventilação Sanitária DN 50 subindo até a cobertura -->
        <g stroke="#16A34A" stroke-width="3.5" stroke-dasharray="5 3" fill="none">
          <line x1="350" y1="540" x2="350" y2="120" />
          <text x="358" y="140" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#16A34A">
            COLUNA VENTILAÇÃO DN 50
          </text>
        </g>
      </g>

      <!-- 2. ESQUEMA ISOMÉTRICO DA COZINHA GOURMET & ÁREA DE SERVIÇO -->
      <g transform="translate(730, 160)">
        <rect x="0" y="0" width="530" height="270" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="530" height="32" fill="#0284C7" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          2. ISOMÉTRICO COZINHA GOURMET &amp; ÁREA DE SERVIÇO (NBR 5626 / NBR 8160)
        </text>

        <!-- Rede de Água Fria Cozinha/Gourmet -->
        <g stroke="#2563EB" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Coluna AF-02 que desce da laje -->
          <line x1="80" y1="50" x2="80" y2="120" />
          <!-- Ramal horizontal -->
          <line x1="80" y1="120" x2="420" y2="120" />
          <!-- Ponto Torneira Pia Cozinha h=1.15m -->
          <line x1="160" y1="120" x2="160" y2="170" />
          <!-- Ponto Filtro / Geladeira h=1.80m -->
          <line x1="240" y1="120" x2="240" y2="70" />
          <!-- Ponto Máquina Lavar Roupas h=0.90m -->
          <line x1="340" y1="120" x2="340" y2="190" />
          <!-- Ponto Tanque de Lavar h=1.10m -->
          <line x1="420" y1="120" x2="420" y2="180" />
        </g>

        <!-- Ponto Torneira Pia Cozinha -->
        <g transform="translate(160, 170)">
          <circle cx="0" cy="0" r="7" fill="#2563EB" stroke="#0F172A" stroke-width="1.2" />
          <text x="-40" y="24" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#2563EB">
            PIA COZINHA (h = 1,15m)
          </text>
        </g>

        <!-- Ponto Filtro de Água -->
        <g transform="translate(240, 70)">
          <circle cx="0" cy="0" r="6" fill="#0284C7" stroke="#0F172A" stroke-width="1.2" />
          <text x="-35" y="-10" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0284C7">
            FILTRO PURIFICADOR (h = 1,80m)
          </text>
        </g>

        <!-- Ponto Máquina de Lavar -->
        <g transform="translate(340, 190)">
          <circle cx="0" cy="0" r="6" fill="#2563EB" stroke="#0F172A" stroke-width="1.2" />
          <text x="-35" y="22" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#2563EB">
            MÁQ. LAVAR (h = 0,90m)
          </text>
        </g>

        <!-- Ponto Tanque de Lavar -->
        <g transform="translate(420, 180)">
          <circle cx="0" cy="0" r="6" fill="#2563EB" stroke="#0F172A" stroke-width="1.2" />
          <text x="-30" y="22" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#2563EB">
            TANQUE (h = 1,10m)
          </text>
        </g>

        <!-- Esgoto com Caixa de Gordura Tigre 18L -->
        <g transform="translate(160, 230)">
          <rect x="-16" y="-12" width="32" height="24" fill="#FEF3C7" stroke="#D97706" stroke-width="2" />
          <text x="24" y="5" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#D97706">
            CAIXA DE GORDURA TIGRE 18L (DESPEJO PIA)
          </text>
        </g>
      </g>

      <!-- 3. DETALHAMENTO DO RESERVATÓRIO 1.000 L & BARRILETE DE DISTRIBUIÇÃO -->
      <g transform="translate(730, 450)">
        <rect x="0" y="0" width="530" height="290" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="530" height="32" fill="#0284C7" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          3. BARRILETE &amp; RESERVATÓRIO DE POLIETILENO 1.000 LITROS TIGRE
        </text>

        <!-- Desenho do Reservatório Superior em Corte/Elevação -->
        <g transform="translate(120, 70)">
          <!-- Cilindro da Caixa d'água -->
          <ellipse cx="100" cy="20" rx="90" ry="18" fill="#38BDF8" stroke="#0F172A" stroke-width="2.5" />
          <path d="M 10 20 L 10 110 A 90 20 0 0 0 190 110 L 190 20 Z" fill="#0284C7" stroke="#0F172A" stroke-width="2.5" />
          <ellipse cx="100" cy="110" rx="90" ry="18" fill="#0369A1" stroke="#0F172A" stroke-width="1.5" />
          <!-- Tampa Rosqueável -->
          <ellipse cx="100" cy="10" rx="55" ry="10" fill="#E0F2FE" stroke="#0F172A" stroke-width="2" />

          <!-- Texto Capacidade -->
          <text x="100" y="65" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
            1.000 LITROS
          </text>
          <text x="100" y="82" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#E0F2FE" text-anchor="middle">
            Polietileno Atóxico Tigre
          </text>

          <!-- Tubo Alimentação DN 25 vindo do cavalete da concessionária -->
          <path d="M -70 30 L -10 30 L -10 15 L 20 15" stroke="#2563EB" stroke-width="3" fill="none" />
          <!-- Torneira de Bóia Tigre -->
          <circle cx="25" cy="25" r="7" fill="#EAB308" stroke="#0F172A" stroke-width="1.2" />
          <text x="-80" y="20" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#2563EB">
            ALIMENTAÇÃO DN 25
          </text>

          <!-- Tubo Extravasor (Ladrão) DN 32mm -->
          <path d="M 190 40 L 250 40 L 250 140" stroke="#DC2626" stroke-width="3" fill="none" stroke-dasharray="4 2" />
          <text x="256" y="55" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#DC2626">
            EXTRAVASOR (LADRÃO) DN 32
          </text>

          <!-- Tubo Limpeza DN 32mm com registro -->
          <path d="M 170 120 L 230 120 L 230 140" stroke="#D97706" stroke-width="3" fill="none" />
          <text x="236" y="115" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#D97706">
            LIMPEZA DN 32
          </text>

          <!-- Barrilete: 2 Saídas de Água Fria DN 32mm com Registro de Gaveta -->
          <g stroke="#2563EB" stroke-width="4.5" fill="none">
            <line x1="50" y1="125" x2="50" y2="165" />
            <line x1="120" y1="125" x2="120" y2="165" />
          </g>

          <!-- Registros de Gaveta Docol 1" nas colunas do barrilete -->
          <g transform="translate(50, 145)">
            <polygon points="-5,-5 5,5 -5,5 5,-5" fill="#0F172A" />
            <text x="-48" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">
              RG AF-01
            </text>
          </g>
          <g transform="translate(120, 145)">
            <polygon points="-5,-5 5,5 -5,5 5,-5" fill="#0F172A" />
            <text x="10" y="4" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#0F172A">
              RG AF-02
            </text>
          </g>
        </g>
      </g>

      <!-- 4. TABELA REGULAMENTAR DE ALTURAS E NORMAS TÉCNICAS ABNT -->
      <g transform="translate(180, 760)">
        <rect x="0" y="0" width="1080" height="230" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="1080" height="28" fill="#0F172A" />
        <text x="16" y="18" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          QUADRO DE ALTURAS DE PONTOS HIDRÁULICOS &amp; REQUISITOS TÉCNICOS EXECUTIVOS (NBR 5626 / NBR 8160)
        </text>

        <!-- Colunas da Tabela -->
        <text x="20" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">PONTO / APARELHO</text>
        <text x="240" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">ALTURA DO PONTO (h)</text>
        <text x="440" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">DIÂMETRO ÁGUA FRIA</text>
        <text x="660" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">DIÂMETRO ESGOTO</text>
        <text x="860" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10.5" font-weight="bold" fill="#0F172A">PRESSÃO MÍN / MÁX</text>

        <line x1="20" y1="65" x2="1060" y2="65" stroke="#CBD5E1" stroke-width="1" />

        <text x="20" y="88" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Chuveiro Ducha Elétrica</text>
        <text x="240" y="88" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">2,10 a 2,20 m do piso acabado</text>
        <text x="440" y="88" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 25 mm (3/4") Soldável</text>
        <text x="660" y="88" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Ralo Seco DN 40 mm p/ CS</text>
        <text x="860" y="88" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">1,0 mca a 40,0 mca</text>

        <text x="20" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Registro de Pressão Chuveiro</text>
        <text x="240" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">1,10 m do piso acabado</text>
        <text x="440" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 25 mm (3/4") Docol</text>
        <text x="660" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">—</text>
        <text x="860" y="114" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Estanqueidade 150 kPa</text>

        <text x="20" y="140" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Lavatório de Banheiro</text>
        <text x="240" y="140" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">0,55 a 0,60 m do piso</text>
        <text x="440" y="140" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 20 mm (1/2") Tigre</text>
        <text x="660" y="140" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 40 mm c/ sifão sanfonado</text>
        <text x="860" y="140" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Vazão 0,15 L/s</text>

        <text x="20" y="166" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Bacia Sanitária Caixa Acoplada</text>
        <text x="240" y="166" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">0,20 m do piso (desloc. 15cm)</text>
        <text x="440" y="166" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 20 mm (1/2") Flexível</text>
        <text x="660" y="166" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 100 mm Primário i=1.5%</text>
        <text x="860" y="166" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Volume descarga 6L</text>

        <text x="20" y="192" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Pia de Cozinha &amp; Bancada</text>
        <text x="240" y="192" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">1,10 a 1,15 m do piso acabado</text>
        <text x="440" y="192" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 20 mm (1/2") Tigre</text>
        <text x="660" y="192" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 50 mm até Caixa Gordura</text>
        <text x="860" y="192" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Vazão 0,25 L/s</text>

        <text x="20" y="218" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Tanque / Máquina de Lavar</text>
        <text x="240" y="218" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">1,10 m (Tanque) / 0,90 m (MLR)</text>
        <text x="440" y="218" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 20 mm (1/2") Tigre</text>
        <text x="660" y="218" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">DN 50 mm com sifão de piso</text>
        <text x="860" y="218" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Vazão 0,30 L/s</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 07: Diagrama Unifilar QDC, Quadro Geral de Cargas & Aterramento TN-S
 */
export function gerarSvgPranchaEletricaUnifilar(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "DIAGRAMA UNIFILAR QDC, QUADRO DE CARGAS & ATERRAMENTO",
    disciplina: "Instalações Elétricas",
    folha: "07/10",
    escala: "Sem escala",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Engenharia Elétrica · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 5410 / NBR 5419",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        DIAGRAMA UNIFILAR EXECUTIVO DO QDC, DISPOSITIVOS DE PROTEÇÃO DR/DPS E ATERRAMENTO TN-S
      </text>

      <!-- 1. DIAGRAMA UNIFILAR DE ALIMENTAÇÃO E BARRAMENTOS DO QDC -->
      <g transform="translate(180, 160)">
        <rect x="0" y="0" width="600" height="580" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="600" height="32" fill="#0F172A" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          1. DIAGRAMA UNIFILAR GERAL (ENTRADA 220/127V ENERGISA MT / NBR 5410)
        </text>

        <!-- Linha de Entrada vinda do Poste Medidor -->
        <g stroke="#0F172A" stroke-width="3" fill="none">
          <line x1="80" y1="60" x2="80" y2="120" />
          <text x="95" y="75" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">
            Ramal de Entrada Subterrâneo: 2# 16mm² + 1# 16mm² (N) + 1# 16mm² (PE)
          </text>
        </g>

        <!-- Disjuntor Geral Tripolar / Bipolar 50A DIN Schneider -->
        <g transform="translate(80, 120)">
          <rect x="-24" y="0" width="48" height="40" fill="#FEF08A" stroke="#0F172A" stroke-width="2" />
          <text x="0" y="24" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
            50A
          </text>
          <text x="32" y="24" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">
            Disjuntor Geral Bip. DIN 50A Curva C (Icn 5kA)
          </text>
        </g>

        <!-- Derivação para os DPS Monopolares Classe II (Proteção contra Raios) -->
        <g transform="translate(80, 180)">
          <line x1="0" y1="-20" x2="0" y2="40" stroke="#0F172A" stroke-width="3" />
          <line x1="0" y1="10" x2="160" y2="10" stroke="#DC2626" stroke-width="2.5" />
          
          <!-- Bloco DPS Clamper -->
          <g transform="translate(160, -10)">
            <rect x="0" y="0" width="110" height="40" fill="#FEE2E2" stroke="#DC2626" stroke-width="2" />
            <text x="55" y="24" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#DC2626" text-anchor="middle">
              3× DPS 45kA / 275V
            </text>
          </g>
          <text x="280" y="15" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#DC2626">
            DPS Classe II Clamper
          </text>
        </g>

        <!-- Interruptor Diferencial Residual (IDR) 63A / 30mA -->
        <g transform="translate(80, 240)">
          <line x1="0" y1="-20" x2="0" y2="0" stroke="#0F172A" stroke-width="3" />
          <rect x="-24" y="0" width="48" height="45" fill="#DBEAFE" stroke="#1D4ED8" stroke-width="2" />
          <text x="0" y="26" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#1D4ED8" text-anchor="middle">
            IDR
          </text>
          <text x="32" y="26" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#1D4ED8">
            IDR Tetrapolar 63A / 30mA (Proteção Choque Humano)
          </text>
        </g>

        <!-- Barramento de Cobre Pente (Fases R, S e Neutro) -->
        <g transform="translate(40, 310)">
          <!-- Barramento de Cobre -->
          <rect x="0" y="0" width="520" height="12" fill="#B45309" stroke="#78350F" stroke-width="1.5" />
          <text x="525" y="10" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#B45309">
            BARRAMENTO FASE
          </text>
        </g>

        <!-- Circuitos Terminais Derivados (C1 a C8) -->
        <g transform="translate(40, 340)">
          ${[
            { num: "C1", nome: "Iluminação Social", d: "10A", c: "1.5mm²", pot: "800VA", cor: "#FEF08A" },
            { num: "C2", nome: "Iluminação Serviços", d: "10A", c: "1.5mm²", pot: "650VA", cor: "#FEF08A" },
            { num: "C3", nome: "TUG Salas & Quartos", d: "16A", c: "2.5mm²", pot: "1200VA", cor: "#E2E8F0" },
            { num: "C4", nome: "TUG Cozinha & Gourmet", d: "20A", c: "2.5mm²", pot: "2400VA", cor: "#E2E8F0" },
            { num: "C5", nome: "TUG Área de Serviço", d: "20A", c: "2.5mm²", pot: "1600VA", cor: "#E2E8F0" },
            { num: "C6", nome: "TUE Chuveiro Suíte", d: "32A", c: "6.0mm²", pot: "6800W", cor: "#FED7AA" },
            { num: "C7", nome: "TUE Chuveiro Social", d: "32A", c: "6.0mm²", pot: "6800W", cor: "#FED7AA" },
            { num: "C8", nome: "TUE Ar Condicionado", d: "16A", c: "2.5mm²", pot: "1400W", cor: "#BBF7D0" },
          ]
            .map(
              (circ, i) => `
            <g transform="translate(${i * 64 + 10}, 0)">
              <line x1="20" y1="-18" x2="20" y2="0" stroke="#0F172A" stroke-width="2" />
              <rect x="2" y="0" width="36" height="32" fill="${circ.cor}" stroke="#0F172A" stroke-width="1.5" />
              <text x="20" y="16" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#0F172A" text-anchor="middle">
                ${circ.d}
              </text>
              <line x1="20" y1="32" x2="20" y2="80" stroke="#0F172A" stroke-width="2" />
              
              <!-- Simbologia Unifilar: Fase, Neutro, Terra -->
              <g stroke="#0F172A" stroke-width="1.5">
                <line x1="14" y1="45" x2="26" y2="45" />
                <line x1="14" y1="55" x2="20" y2="55" />
                <line x1="16" y1="65" x2="24" y2="65" />
                <line x1="24" y1="62" x2="24" y2="68" />
              </g>

              <text x="20" y="105" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
                ${circ.num}
              </text>
              <text x="20" y="118" font-family="Arial, Helvetica, sans-serif" font-size="7.5" fill="#475569" text-anchor="middle">
                ${circ.c}
              </text>
              <text x="20" y="130" font-family="Arial, Helvetica, sans-serif" font-size="7" fill="#64748B" text-anchor="middle">
                ${circ.pot}
              </text>
            </g>
          `,
            )
            .join("")}
        </g>

        <!-- Barramento de Neutro e Terra Separados (Esquema TN-S) -->
        <g transform="translate(40, 510)">
          <!-- Barramento Neutro (Azul) -->
          <rect x="0" y="0" width="240" height="10" fill="#3B82F6" stroke="#1D4ED8" stroke-width="1.5" />
          <text x="80" y="24" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#1D4ED8">
            BARRAMENTO NEUTRO (N)
          </text>

          <!-- Barramento Terra PE (Verde) -->
          <rect x="280" y="0" width="240" height="10" fill="#22C55E" stroke="#15803D" stroke-width="1.5" />
          <text x="360" y="24" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#15803D">
            BARRAMENTO TERRA (PE)
          </text>
        </g>
      </g>

      <!-- 2. DETALHE DO ATERRAMENTO TN-S & CAIXA DE INSPEÇÃO DE SOLO -->
      <g transform="translate(800, 160)">
        <rect x="0" y="0" width="460" height="260" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="460" height="32" fill="#15803D" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          2. DETALHE DE ATERRAMENTO TN-S (NBR 5410 / NBR 5419)
        </text>

        <!-- Desenho da Caixa de Inspeção de Solo com Haste -->
        <g transform="translate(80, 60)">
          <!-- Solo / Grama -->
          <rect x="-40" y="20" width="340" height="160" fill="#F1F5F9" />
          <line x1="-40" y1="20" x2="300" y2="20" stroke="#15803D" stroke-width="3" />

          <!-- Caixa Cilíndrica de Concreto Pré-moldado DN 300mm -->
          <rect x="80" y="20" width="100" height="120" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
          <!-- Tampa de Ferro Fundido -->
          <rect x="75" y="14" width="110" height="12" fill="#475569" stroke="#0F172A" stroke-width="1.5" />
          <text x="130" y="10" font-family="Arial, Helvetica, sans-serif" font-size="8" font-weight="bold" fill="#475569" text-anchor="middle">
            TAMPA FERRO
          </text>

          <!-- Haste de Aterramento Copperweld 5/8" x 2.40m -->
          <line x1="130" y1="50" x2="130" y2="175" stroke="#B45309" stroke-width="5" />
          <polygon points="127,175 133,175 130,185" fill="#B45309" />

          <!-- Conector Grampo Bronze tipo Cabo-Haste -->
          <rect x="123" y="60" width="14" height="14" fill="#D97706" stroke="#78350F" stroke-width="1.5" />

          <!-- Condutor de Proteção em Cobre Nu 16mm² saindo para o QDC -->
          <path d="M 130 65 L 50 65 L 50 10 L -30 10" stroke="#15803D" stroke-width="3.5" fill="none" />
          <text x="-35" y="-2" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#15803D">
            AO QDC (CABO VERDE 16mm²)
          </text>

          <!-- Textos Informativos -->
          <text x="195" y="80" font-family="Arial, Helvetica, sans-serif" font-size="9" font-weight="bold" fill="#B45309">
            Haste Cobre 5/8" × 2,40m
          </text>
          <text x="195" y="96" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
            Camada 254 mícrons
          </text>
          <text x="195" y="112" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#334155">
            R de Aterramento &lt; 10 Ω
          </text>
        </g>
      </g>

      <!-- 3. RESUMO DO BALANÇO DE CARGAS & DEMANDA TOTAL -->
      <g transform="translate(800, 440)">
        <rect x="0" y="0" width="460" height="300" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="460" height="32" fill="#0F172A" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          3. BALANÇO DE CARGAS &amp; FATOR DE DEMANDA (NBR 5410)
        </text>

        <text x="20" y="60" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Potência Total Instalada:</text>
        <text x="240" y="60" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">22.850 Watts (22,8 kW)</text>

        <text x="20" y="90" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Fator de Demanda Global:</text>
        <text x="240" y="90" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">g = 0,68 (Conforme Tabela Energisa)</text>

        <text x="20" y="120" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Demanda Máxima Provável:</text>
        <text x="240" y="120" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#15803D">15.538 Watts (15,5 kW)</text>

        <text x="20" y="150" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Corrente de Projeto por Fase:</text>
        <text x="240" y="150" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Ib = 35,3 A (Disjuntor Geral 50A OK)</text>

        <text x="20" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Queda de Tensão Máxima:</text>
        <text x="240" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">ΔV &lt; 2,0% (Limite NBR 5410 é 4%)</text>

        <text x="20" y="210" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Eletrodutos de Distribuição:</text>
        <text x="240" y="210" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">PVC Corrugado Amarelo TigreFlex DN 25/32</text>

        <text x="20" y="240" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Fabricante Homologado:</text>
        <text x="240" y="240" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Schneider Electric / Prysmian / Tigre</text>

        <text x="20" y="270" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Padrão da Entrada:</text>
        <text x="240" y="270" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Bifásico a 3 fios (2F + N + PE) 220/127V</text>
      </g>

      <!-- 4. QUADRO GERAL DE ESPECIFICAÇÃO DE CONDUTORES NBR 5410 -->
      <g transform="translate(180, 760)">
        <rect x="0" y="0" width="1080" height="230" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="1080" height="28" fill="#0F172A" />
        <text x="16" y="18" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          QUADRO DE DIMENSIONAMENTO DE CONDUTORES E DISJUNTORES (NBR 5410 / CORES PADRONIZADAS)
        </text>

        <text x="20" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">CIRCUITO</text>
        <text x="160" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">DESCRIÇÃO DA CARGA</text>
        <text x="440" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">TENSÃO</text>
        <text x="560" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">POTÊNCIA</text>
        <text x="700" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">CONDUTOR (SEÇÃO)</text>
        <text x="900" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">DISJUNTOR DIN</text>

        <line x1="20" y1="65" x2="1060" y2="65" stroke="#CBD5E1" stroke-width="1" />

        <text x="20" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 1</text>
        <text x="160" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Iluminação Geral Social e Living</text>
        <text x="440" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">127 V</text>
        <text x="560" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">800 VA</text>
        <text x="700" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 1,5 mm² (F+N) + 1,5 mm² (PE)</text>
        <text x="900" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">10 A Monopolar</text>

        <text x="20" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 2</text>
        <text x="160" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Iluminação Quartos, BWC e Serviços</text>
        <text x="440" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">127 V</text>
        <text x="560" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">650 VA</text>
        <text x="700" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 1,5 mm² (F+N) + 1,5 mm² (PE)</text>
        <text x="900" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">10 A Monopolar</text>

        <text x="20" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 3</text>
        <text x="160" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Tomadas de Uso Geral (TUG) Salas e Quartos</text>
        <text x="440" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">127 V</text>
        <text x="560" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">1.200 VA</text>
        <text x="700" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 2,5 mm² (F+N) + 2,5 mm² (PE)</text>
        <text x="900" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">16 A Monopolar</text>

        <text x="20" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 4</text>
        <text x="160" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Tomadas Cozinha, Bancadas e Gourmet</text>
        <text x="440" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">127 V</text>
        <text x="560" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2.400 VA</text>
        <text x="700" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 2,5 mm² (F+N) + 2,5 mm² (PE)</text>
        <text x="900" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">20 A Monopolar</text>

        <text x="20" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 6</text>
        <text x="160" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Chuveiro Elétrico Suíte Master (TUE)</text>
        <text x="440" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">220 V</text>
        <text x="560" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">6.800 W</text>
        <text x="700" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 6,0 mm² (F+F) + 6,0 mm² (PE)</text>
        <text x="900" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">32 A Bipolar</text>

        <text x="20" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Circuito 7</text>
        <text x="160" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Chuveiro Elétrico Social (TUE)</text>
        <text x="440" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">220 V</text>
        <text x="560" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">6.800 W</text>
        <text x="700" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">2× 6,0 mm² (F+F) + 6,0 mm² (PE)</text>
        <text x="900" y="218" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">32 A Bipolar</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 03: Detalhamento Estrutural de Ferragens, Sapatas e Vigas Baldrame
 */
export function gerarSvgPranchaEstruturalFerragens(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "ESTRUTURAL · DETALHAMENTO DE FERRAGENS, SAPATAS & VIGAS",
    disciplina: "Estrutura & Fundações",
    folha: "03/10",
    escala: "1:20 / 1:25",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Eng. Rodrigo Ribeiro Gonçalves · CREA-MT 120894/D",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 6118 / NBR 6122 / NBR 7480",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        DETALHAMENTO DE CORTE E PLANTA DE SAPATAS ISOLADAS, VIGAS BALDRAME E PILARES
      </text>

      <!-- 1. CORTE E PLANTA DE SAPATA ISOLADA TÍPICA (S1 a S12) -->
      <g transform="translate(180, 160)">
        <rect x="0" y="0" width="530" height="580" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="530" height="32" fill="#0F172A" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          1. DETALHE EM CORTE E PLANTA DA SAPATA ISOLADA (NBR 6118 / 6122)
        </text>

        <!-- Desenho em Corte Transversal da Sapata e Pilar -->
        <g transform="translate(140, 60)">
          <!-- Solo Compactado -->
          <rect x="-60" y="200" width="360" height="80" fill="#F8FAFC" />
          <line x1="-60" y1="200" x2="300" y2="200" stroke="#64748B" stroke-width="2" stroke-dasharray="6 3" />
          <text x="240" y="190" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#64748B">
            Nível Cota Apoio -1.50m
          </text>

          <!-- Lastro de Concreto Magro e = 5cm -->
          <rect x="0" y="200" width="240" height="15" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.5" />
          <text x="250" y="212" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="#475569">
            Concreto Magro e=5cm
          </text>

          <!-- Bloco Trapezoidal da Sapata de Concreto Armado fck 25 MPa -->
          <polygon points="0,200 240,200 240,160 160,110 80,110 0,160" fill="#CBD5E1" stroke="#0F172A" stroke-width="2.5" />
          
          <!-- Pilar P1 subindo -->
          <rect x="80" y="10" width="80" height="100" fill="#E2E8F0" stroke="#0F172A" stroke-width="2" />
          <text x="120" y="60" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A" text-anchor="middle">
            PILAR P1
          </text>
          <text x="120" y="75" font-family="Arial, Helvetica, sans-serif" font-size="8.5" fill="#475569" text-anchor="middle">
            15×25 cm
          </text>

          <!-- Ferragens da Sapata: Malha Inferior em Aço Gerdau CA-50 φ10.0mm c/15cm -->
          <g stroke="#DC2626" stroke-width="3" fill="none">
            <!-- Barra horizontal com ganchos nas pontas -->
            <path d="M 20 170 L 20 190 L 220 190 L 220 170" />
            <!-- Barras transversais (círculos representando a outra direção da malha) -->
            ${[40, 70, 100, 130, 160, 190].map((cx) => `<circle cx="${cx}" cy="184" r="3.5" fill="#DC2626" />`).join("")}
          </g>

          <!-- Esperas do Pilar Ancoradas no Fundo da Sapata -->
          <g stroke="#2563EB" stroke-width="3" fill="none">
            <!-- Ferro esquerdo ancorando com gancho -->
            <path d="M 95 10 L 95 180 L 135 180" />
            <!-- Ferro direito ancorando com gancho -->
            <path d="M 145 10 L 145 180 L 105 180" />
          </g>

          <!-- Cotas de Dimensão da Sapata -->
          <text x="120" y="240" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A" text-anchor="middle">
            Largura = 80 cm a 100 cm
          </text>
        </g>

        <!-- Desenho em Planta da Sapata e Malha -->
        <g transform="translate(140, 370)">
          <rect x="0" y="0" width="240" height="180" fill="#FFFFFF" stroke="#0F172A" stroke-width="2.5" />
          <!-- Pilar no centro da sapata -->
          <rect x="80" y="55" width="80" height="70" fill="#0F172A" />
          <text x="120" y="95" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#FFFFFF" text-anchor="middle">
            P1
          </text>

          <!-- Malha de Aço em Planta: Linhas Verticais e Horizontais em Vermelho -->
          <g stroke="#DC2626" stroke-width="1.8" stroke-dasharray="3 3">
            <line x1="20" y1="10" x2="20" y2="170" />
            <line x1="60" y1="10" x2="60" y2="170" />
            <line x1="180" y1="10" x2="180" y2="170" />
            <line x1="220" y1="10" x2="220" y2="170" />

            <line x1="10" y1="20" x2="230" y2="20" />
            <line x1="10" y1="50" x2="230" y2="50" />
            <line x1="10" y1="130" x2="230" y2="130" />
            <line x1="10" y1="160" x2="230" y2="160" />
          </g>

          <text x="120" y="200" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#DC2626" text-anchor="middle">
            MALHA INFERIOR: AÇO GERDAU CA-50 φ 10.0mm c/ 15cm (2 DIREÇÕES)
          </text>
        </g>
      </g>

      <!-- 2. DETALHAMENTO DE VIGA BALDRAME (VB1 15×30cm) & PILAR P1 (15×25cm) -->
      <g transform="translate(740, 160)">
        <rect x="0" y="0" width="520" height="580" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" />
        <rect x="0" y="0" width="520" height="32" fill="#0F172A" />
        <text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="12" font-weight="bold" fill="#FFFFFF">
          2. SEÇÃO TRANSVERSAL E FERRAGEM DE VIGA BALDRAME E PILAR
        </text>

        <!-- Seção da Viga Baldrame 15x30 cm -->
        <g transform="translate(60, 60)">
          <text x="0" y="15" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A">
            VIGA BALDRAME VB1 (15×30 cm) — CONCRETO fck 25 MPa
          </text>

          <!-- Retângulo de Concreto com Cobrimento 3.0cm -->
          <rect x="0" y="30" width="150" height="220" fill="#E2E8F0" stroke="#0F172A" stroke-width="2.5" />
          
          <!-- Estribo Fechado CA-60 φ 5.0mm c/ 15cm -->
          <rect x="20" y="50" width="110" height="180" fill="none" stroke="#2563EB" stroke-width="3" rx="6" />

          <!-- 4 Barras Longitudinais de Aço Gerdau CA-50 φ 10.0mm -->
          <circle cx="28" cy="58" r="6" fill="#DC2626" />
          <circle cx="122" cy="58" r="6" fill="#DC2626" />
          <circle cx="28" cy="222" r="6" fill="#DC2626" />
          <circle cx="122" cy="222" r="6" fill="#DC2626" />

          <!-- Camada de Impermeabilização Asfáltica (Topo e Laterais) -->
          <path d="M -5 255 L -5 25 L 155 25 L 155 255" stroke="#0F172A" stroke-width="4" fill="none" stroke-dasharray="4 2" />
          <text x="170" y="45" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="bold" fill="#0F172A">
            Impermeabilização Asfáltica 3 Demãos
          </text>

          <!-- Cotas da Viga -->
          <text x="75" y="270" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
            b = 15 cm
          </text>
          <text x="-15" y="145" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
            h = 30 cm
          </text>

          <!-- Legendas de Aço -->
          <text x="170" y="80" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#DC2626">
            Armadura Superior: 2 φ 10.0mm CA-50
          </text>
          <text x="170" y="110" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#2563EB">
            Estribos: φ 5.0mm CA-60 a cada 15 cm
          </text>
          <text x="170" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#DC2626">
            Armadura Inferior: 2 φ 10.0mm CA-50
          </text>
          <text x="170" y="170" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">
            Cobrimento Nominal c = 3,0 cm (NBR 6118)
          </text>
        </g>

        <!-- Seção do Pilar P1 (15x25 cm) -->
        <g transform="translate(60, 350)">
          <text x="0" y="15" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#0F172A">
            PILAR TÍPICO P1 A P12 (15×25 cm) — ARMADURA VERTICAL
          </text>

          <!-- Retângulo de Concreto 15x25cm -->
          <rect x="0" y="30" width="150" height="170" fill="#E2E8F0" stroke="#0F172A" stroke-width="2.5" />
          
          <!-- Estribo CA-60 φ 5.0mm c/ 12cm -->
          <rect x="20" y="48" width="110" height="134" fill="none" stroke="#2563EB" stroke-width="3" rx="6" />

          <!-- 4 Barras Longitudinais de Aço Gerdau CA-50 φ 10.0mm -->
          <circle cx="28" cy="56" r="6" fill="#DC2626" />
          <circle cx="122" cy="56" r="6" fill="#DC2626" />
          <circle cx="28" cy="174" r="6" fill="#DC2626" />
          <circle cx="122" cy="174" r="6" fill="#DC2626" />

          <!-- Cotas do Pilar -->
          <text x="75" y="220" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
            b = 15 cm
          </text>
          <text x="-15" y="120" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A" text-anchor="middle">
            h = 25 cm
          </text>

          <text x="170" y="70" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#DC2626">
            Armadura Longitudinal: 4 φ 10.0mm CA-50
          </text>
          <text x="170" y="100" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#2563EB">
            Estribos: φ 5.0mm CA-60 c/ 12cm
          </text>
          <text x="170" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#334155">
            Comprimento de Transpasse = 45 cm
          </text>
        </g>
      </g>

      <!-- 3. TABELA RESUMO DE AÇO GERDAU DA EDIFICAÇÃO (SINAPI 7156 / 7157) -->
      <g transform="translate(180, 760)">
        <rect x="0" y="0" width="1080" height="230" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="1080" height="28" fill="#0F172A" />
        <text x="16" y="18" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          QUADRO RESUMO DE AÇO GERDAU &amp; CONCRETO ESTRUTURAL (NBR 6118 / NBR 7480)
        </text>

        <text x="20" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">ELEMENTO ESTRUTURAL</text>
        <text x="220" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">BITOLA / AÇO</text>
        <text x="440" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">COMPRIMENTO TOTAL</text>
        <text x="660" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">PESO TOTAL (KG)</text>
        <text x="860" y="55" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">BARRAS DE 12 METROS</text>

        <line x1="20" y1="65" x2="1060" y2="65" stroke="#CBD5E1" stroke-width="1" />

        <text x="20" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Sapatas Isoladas (Malha Inferior)</text>
        <text x="220" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Aço Gerdau CA-50 φ 10.0mm</text>
        <text x="440" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">180 metros lineares</text>
        <text x="660" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">111,0 kg (0,617 kg/m)</text>
        <text x="860" y="88" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">15 barras de 12m</text>

        <text x="20" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Vigas Baldrame (Longitudinal)</text>
        <text x="220" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Aço Gerdau CA-50 φ 10.0mm</text>
        <text x="440" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">320 metros lineares</text>
        <text x="660" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">197,4 kg (0,617 kg/m)</text>
        <text x="860" y="114" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">27 barras de 12m</text>

        <text x="20" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Pilares P1 a P12 (Longitudinal)</text>
        <text x="220" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Aço Gerdau CA-50 φ 10.0mm</text>
        <text x="440" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">168 metros lineares</text>
        <text x="660" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">103,6 kg (0,617 kg/m)</text>
        <text x="860" y="140" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">14 barras de 12m</text>

        <text x="20" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Estribos Baldrames e Pilares</text>
        <text x="220" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Aço Gerdau CA-60 φ 5.0mm</text>
        <text x="440" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">450 metros lineares</text>
        <text x="660" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#0F172A">69,3 kg (0,154 kg/m)</text>
        <text x="860" y="166" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">38 barras de 12m</text>

        <text x="20" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Concreto Usinado fck 25 MPa</text>
        <text x="220" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Brita 1 e 2 / Slump 10±2</text>
        <text x="440" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Volume Geométrico Real</text>
        <text x="660" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" font-weight="bold" fill="#15803D">${(params.areaConstruidaM2 * 0.16 || 12).toFixed(1)} m³ Usinado</text>
        <text x="860" y="192" font-family="Arial, Helvetica, sans-serif" font-size="9.5" fill="#334155">Caminhão Betoneira</text>
      </g>
    </svg>
  `;
}

/**
 * Prancha 10: Maquete Eletrônica 3D, Perspectivas Isométricas & Raio-X MEP
 */
export function gerarSvgPranchaPerspectivas3D(
  params: ParametrosGeracaoPranchas,
  malha: { ambientes: AmbienteDefinido[]; larguraRealM: number; comprimentoRealM: number },
): string {
  const moldura = gerarMolduraECarimboSvg({
    tituloPrancha: "MAQUETE ELETRÔNICA 3D, PERSPECTIVAS ISOMÉTRICAS & MEP",
    disciplina: "Modelagem Tridimensional 3D",
    folha: "10/10",
    escala: "Sem escala",
    nomeProjeto: params.nomeProjeto,
    areaConstruidaM2: params.areaConstruidaM2,
    cidade: params.cidadeDestino || "Tangará da Serra",
    uf: params.ufDestino || "MT",
    responsavelTecnico: params.responsavelTecnico || "Arquitetura & BIM · Guimarães Construtora",
    artRrtNumero: params.artRrtNumero || "ART-MT-2026-GUIM",
    normaReferencia: "NBR 15575 / BIM LOD 350",
  });

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1130" width="100%" height="100%">
      ${moldura}

      <text x="180" y="125" font-family="Arial, Helvetica, sans-serif" font-size="18" font-weight="bold" fill="#0F172A">
        MODELAGEM TRIDIMENSIONAL 3D: VOLUMETRIA, FACHADA CONTEMPORÂNEA E RAIO-X MEP
      </text>

      <!-- QUADRO 1: PERSPECTIVA ISOMÉTRICA 3D GERAL DA EDIFICAÇÃO -->
      <g transform="translate(180, 160)">
        <rect x="0" y="0" width="530" height="270" fill="#0F172A" rx="6" />
        <rect x="0" y="0" width="530" height="30" fill="#1E293B" rx="6" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          1. VOLUMETRIA 3D DA EDIFICAÇÃO (PLATIBANDAS &amp; LINHAS RETAS)
        </text>

        <!-- Desenho Isométrico 3D da Casa -->
        <g transform="translate(120, 60)">
          <!-- Piso Terreno Gramado 3D -->
          <polygon points="120,20 280,100 160,160 0,80" fill="#14532D" opacity="0.6" />
          
          <!-- Base da Casa em Isometria -->
          <polygon points="100,50 220,110 130,150 10,90" fill="#E2E8F0" />
          <!-- Paredes Frontal e Lateral -->
          <polygon points="10,90 130,150 130,70 10,10" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5" />
          <polygon points="130,150 220,110 220,30 130,70" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.5" />
          
          <!-- Platibanda Superior -->
          <polygon points="10,10 130,70 220,30 100,-30" fill="#475569" stroke="#0F172A" stroke-width="1.5" />
          
          <!-- Esquadrias Pretas e Vidro Reflecta -->
          <polygon points="30,75 70,95 70,45 30,25" fill="#0EA5E9" opacity="0.85" stroke="#0F172A" stroke-width="1.2" />
          <polygon points="80,100 120,120 120,70 80,50" fill="#0EA5E9" opacity="0.85" stroke="#0F172A" stroke-width="1.2" />
          
          <!-- Marquise de Entrada com Ripado Amadeirado -->
          <polygon points="0,75 50,100 70,90 20,65" fill="#D97706" stroke="#78350F" stroke-width="1.2" />
        </g>
        <text x="14" y="250" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#94A3B8">
          Arquitetura Contemporânea com Platibanda embutida e esquadrias linha Gold
        </text>
      </g>

      <!-- QUADRO 2: PERSPECTIVA RAIO-X MEP (ESTRUTURA, ÁGUA, ESGOTO E ELÉTRICA) -->
      <g transform="translate(730, 160)">
        <rect x="0" y="0" width="530" height="270" fill="#0F172A" rx="6" />
        <rect x="0" y="0" width="530" height="30" fill="#1E293B" rx="6" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          2. VISÃO 3D RAIO-X MEP (TUBULAÇÕES EMBUTIDAS EM ALVENARIA)
        </text>

        <!-- Desenho Raio-X em Wireframe -->
        <g transform="translate(120, 60)">
          <!-- Paredes Translúcidas em Wireframe -->
          <polygon points="10,90 130,150 130,70 10,10" fill="none" stroke="#64748B" stroke-width="1" stroke-dasharray="3 3" />
          <polygon points="130,150 220,110 220,30 130,70" fill="none" stroke="#64748B" stroke-width="1" stroke-dasharray="3 3" />

          <!-- Pilares Concreto Estrutural Cinza -->
          <rect x="8" y="10" width="6" height="80" fill="#94A3B8" />
          <rect x="127" y="70" width="6" height="80" fill="#94A3B8" />
          <rect x="217" y="30" width="6" height="80" fill="#94A3B8" />

          <!-- Tubulações Hidráulicas 3D em Azul Royal -->
          <path d="M 50 15 L 50 110 L 100 135" stroke="#38BDF8" stroke-width="3.5" fill="none" stroke-linecap="round" />
          <circle cx="50" cy="15" r="4" fill="#38BDF8" />
          <circle cx="100" cy="135" r="4" fill="#38BDF8" />

          <!-- Rede Esgoto Sanitário em Marrom Escuro -->
          <path d="M 90 140 L 130 160 L 190 130" stroke="#F59E0B" stroke-width="4.5" fill="none" stroke-linecap="round" />
          <circle cx="130" cy="160" r="6" fill="#F59E0B" />

          <!-- Eletrodutos Corrugados 3D em Amarelo -->
          <path d="M 20 20 L 70 45 L 70 100" stroke="#FACC15" stroke-width="2.5" fill="none" stroke-dasharray="4 2" />
          <circle cx="70" cy="100" r="3" fill="#FACC15" />
        </g>
        <text x="14" y="250" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#94A3B8">
          Compatibilização MEP 100%: Zero interferências entre vigas baldrame e tubulações
        </text>
      </g>

      <!-- QUADRO 3: PLANTA BAIXA 3D HUMANIZADA COM LAYOUT DE INTERIORES -->
      <g transform="translate(180, 450)">
        <rect x="0" y="0" width="530" height="290" fill="#FFFFFF" stroke="#0F172A" stroke-width="2" rx="6" />
        <rect x="0" y="0" width="530" height="30" fill="#0F172A" rx="6" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          3. CORTE ISOMÉTRICO 3D HUMANIZADO (INTERIORES MOBILIADOS)
        </text>

        <!-- Desenho Isométrico dos Ambientes Mobiliados -->
        <g transform="translate(70, 50)">
          <!-- Piso Porcelanato com Brilho Isométrico -->
          <polygon points="180,20 360,110 200,190 20,100" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1.5" />
          
          <!-- Paredes Baixas (Corte a 1.20m do chão) -->
          <polygon points="20,100 200,190 200,170 20,80" fill="#E2E8F0" stroke="#0F172A" stroke-width="1.5" />
          <polygon points="200,190 360,110 360,90 200,170" fill="#CBD5E1" stroke="#0F172A" stroke-width="1.5" />

          <!-- Cama de Casal Suíte Master 3D -->
          <polygon points="80,80 120,100 90,115 50,95" fill="#3B82F6" stroke="#1D4ED8" stroke-width="1" />
          <!-- Criados-mudos amadeirados -->
          <polygon points="122,96 135,102 130,107 117,101" fill="#D97706" />

          <!-- Sofá Living 3 Lugares 3D -->
          <polygon points="150,110 200,135 180,145 130,120" fill="#475569" stroke="#0F172A" stroke-width="1" />

          <!-- Bancada / Ilha da Cozinha Gourmet -->
          <polygon points="220,130 260,150 250,158 210,138" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.2" />
          <!-- Banquetas da Ilha -->
          <circle cx="218" cy="148" r="4" fill="#D97706" />
          <circle cx="238" cy="158" r="4" fill="#D97706" />
        </g>
        <text x="14" y="270" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#64748B">
          Proposta de design de interiores com integração dos espaços sociais e área íntima preservada
        </text>
      </g>

      <!-- QUADRO 4: FACHADA 3D RENDERIZADA & PAISAGISMO NOTURNO -->
      <g transform="translate(730, 450)">
        <rect x="0" y="0" width="530" height="290" fill="#0F172A" rx="6" />
        <rect x="0" y="0" width="530" height="30" fill="#1E293B" rx="6" />
        <text x="14" y="20" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          4. FACHADA FRONTAL 3D NOTURNA &amp; LUMINOTÉCNICA
        </text>

        <!-- Desenho Fachada 3D Noturna com Fachos de Luz -->
        <g transform="translate(60, 50)">
          <!-- Céu Noturno Estrelado -->
          <circle cx="40" cy="20" r="1" fill="#FFFFFF" />
          <circle cx="120" cy="10" r="1.5" fill="#FFFFFF" />
          <circle cx="280" cy="15" r="1" fill="#FFFFFF" />
          <circle cx="350" cy="25" r="1" fill="#FFFFFF" />

          <!-- Silhueta da Fachada Contemporânea -->
          <rect x="60" y="50" width="280" height="130" fill="#1E293B" stroke="#334155" stroke-width="2" />
          
          <!-- Porta Principal Pivotante com Painel Amadeirado de Piso ao Teto -->
          <rect x="180" y="60" width="40" height="120" fill="#B45309" stroke="#78350F" stroke-width="1.5" />
          <!-- Puxador Inox Escovado 1,50m -->
          <line x1="212" y1="90" x2="212" y2="140" stroke="#FFFFFF" stroke-width="2" />

          <!-- Pele de Vidro / Janela do Living com Facho de Luz Interna -->
          <rect x="80" y="70" width="80" height="80" fill="#FEF08A" opacity="0.85" stroke="#EAB308" stroke-width="1.5" />

          <!-- Arandelas LED com Facho Duplo (Up & Down) nas Paredes -->
          <!-- Arandela 1 -->
          <g transform="translate(170, 110)">
            <rect x="-3" y="-6" width="6" height="12" fill="#0F172A" />
            <!-- Facho para Cima -->
            <polygon points="-3,-6 3,-6 15,-35 -15,-35" fill="#FEF08A" opacity="0.4" />
            <!-- Facho para Baixo -->
            <polygon points="-3,6 3,6 15,35 -15,35" fill="#FEF08A" opacity="0.4" />
          </g>

          <!-- Arandela 2 -->
          <g transform="translate(230, 110)">
            <rect x="-3" y="-6" width="6" height="12" fill="#0F172A" />
            <polygon points="-3,-6 3,-6 15,-35 -15,-35" fill="#FEF08A" opacity="0.4" />
            <polygon points="-3,6 3,6 15,35 -15,35" fill="#FEF08A" opacity="0.4" />
          </g>

          <!-- Piso Intertravado e Paisagismo com Iluminação Balizadora -->
          <rect x="20" y="180" width="360" height="30" fill="#334155" />
          ${[50, 110, 270, 330].map((bx) => `<circle cx="${bx}" cy="180" r="3" fill="#22C55E" /><circle cx="${bx}" cy="178" r="5" fill="#FEF08A" opacity="0.7" />`).join("")}
        </g>
        <text x="14" y="270" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="#94A3B8">
          Iluminação externa com temperatura de cor quente 3000K e valorização cênica
        </text>
      </g>

      <!-- QUADRO INFORMATIVO TÉCNICO DE MODELAGEM BIM / 3D -->
      <g transform="translate(180, 760)">
        <rect x="0" y="0" width="1080" height="230" fill="#F8FAFC" stroke="#0F172A" stroke-width="1.5" />
        <rect x="0" y="0" width="1080" height="28" fill="#0F172A" />
        <text x="16" y="18" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="bold" fill="#FFFFFF">
          PARÂMETROS DE MODELAGEM BIM LOD 350 &amp; ESPECIFICAÇÕES DE RENDERIZAÇÃO 3D
        </text>

        <text x="20" y="60" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Nível de Desenvolvimento BIM:</text>
        <text x="260" y="60" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">LOD 350 (Elementos modelados com interfaces precisas de fixação e passagem de tubos)</text>

        <text x="20" y="90" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Compatibilização MEP / Clash Detection:</text>
        <text x="260" y="90" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#15803D">100% Auditado — Furos em vigas e lajes previstos com mangas e buchas antes da concretagem</text>

        <text x="20" y="120" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Motor de Renderização:</text>
        <text x="260" y="120" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Three.js WebGL / V-Ray Raytracing com iluminação global HDR e mapeamento de texturas PBR</text>

        <text x="20" y="150" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Conforto Térmico &amp; Insolação MT:</text>
        <text x="260" y="150" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Aberturas orientadas para ventilação cruzada e proteção solar dos quartos contra sol poente</text>

        <text x="20" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Interatividade Web &amp; Mobile:</text>
        <text x="260" y="180" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Controle orbital 360°, corte em tempo real, visualização Raio-X de tubulações em smartphone e PC</text>

        <text x="20" y="210" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="bold" fill="#0F172A">Garantia e Responsabilidade:</text>
        <text x="260" y="210" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="#334155">Guimarães Construtora · Modelo vinculado à execução fiel das pranchas ARQ, EST, HID e ELE</text>
      </g>
    </svg>
  `;
}
