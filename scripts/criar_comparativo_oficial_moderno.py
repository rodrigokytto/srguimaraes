import xml.etree.ElementTree as ET
import subprocess

# Carregar caminhos
tree_sym = ET.parse('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/simbolo_clean.svg')
sym_paths = []
transform_sym = ""
for g in tree_sym.getroot().iter():
    if 'transform' in g.attrib:
        transform_sym = g.attrib['transform']
        for p in g.iter():
            if p.tag.endswith('path') and 'd' in p.attrib:
                sym_paths.append(p.attrib['d'])

tree_txt = ET.parse('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/texto_clean.svg')
txt_paths = []
transform_txt = ""
for g in tree_txt.getroot().iter():
    if 'transform' in g.attrib:
        transform_txt = g.attrib['transform']
        for p in g.iter():
            if p.tag.endswith('path') and 'd' in p.attrib:
                txt_paths.append(p.attrib['d'])

sym_orange_paths = '\n        '.join([f'<path d="{d}" fill="#E0531A" />' for d in sym_paths])
txt_gray_paths = '\n        '.join([f'<path d="{d}" fill="#475569" />' for d in txt_paths])

# Dimensões da prancha: 1800 x 1050
svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 1050" width="100%" height="100%">
  <defs>
    <style>
      .title {{ font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: 34px; font-weight: 800; fill: #0F172A; }}
      .sub {{ font-family: 'Inter', sans-serif; font-size: 16px; font-weight: 500; fill: #64748B; letter-spacing: 1.5px; }}
      .col-h {{ font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: 22px; font-weight: 800; }}
      .col-badge {{ font-family: 'Inter', sans-serif; font-size: 13px; font-weight: 700; letter-spacing: 1.5px; }}
      .card-t {{ font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: 15px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; }}
      .card-p {{ font-family: 'Inter', sans-serif; font-size: 14.5px; line-height: 1.6; fill: #334155; }}
    </style>
    <filter id="shadow-box" x="-5%" y="-5%" width="110%" height="110%">
      <feDropShadow dx="0" dy="8" stdDeviation="16" flood-color="#000000" flood-opacity="0.06" />
    </filter>
  </defs>

  <!-- Fundo -->
  <rect width="1800" height="1050" fill="#F8FAFC" rx="24" stroke="#E2E8F0" stroke-width="2" />

  <!-- Cabeçalho -->
  <text x="80" y="70" class="title">GUIMARÃES CONSTRUTORA · COMPARATIVO DE MARCA</text>
  <text x="80" y="105" class="sub">DIAGNÓSTICO TÉCNICO: LOGOTIPO OFICIAL ATUAL (ANEXO) vs. PROPOSTA DE REDESIGN MODERNO</text>
  <line x1="80" y1="128" x2="1720" y2="128" stroke="#CBD5E1" stroke-width="1.5" />

  <!-- ==================== COLUNA ESQUERDA: LOGOTIPO OFICIAL ATUAL ==================== -->
  <g transform="translate(80, 155)">
    <!-- Card Base -->
    <rect width="790" height="840" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="url(#shadow-box)" />
    
    <!-- Topo da Coluna -->
    <rect width="790" height="65" rx="18" fill="#334155" />
    <rect y="40" width="790" height="25" fill="#334155" />
    <text x="35" y="42" class="col-h" fill="#FFFFFF">1. LOGOTIPO OFICIAL ATUAL (DO ANEXO)</text>
    <rect x="580" y="17" width="175" height="30" rx="15" fill="#E0531A" />
    <text x="667" y="37" class="col-badge" fill="#FFFFFF" text-anchor="middle">MARCA REGISTRADA</text>

    <!-- Visual do Logo Oficial -->
    <rect x="35" y="90" width="720" height="240" rx="14" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5" />
    <!-- Render do Logo Oficial em escala compacta -->
    <g transform="translate(110, 105) scale(0.24)">
      <g transform="{transform_sym}">
        {sym_orange_paths}
      </g>
    </g>
    <!-- Divisória -->
    <line x1="320" y1="110" x2="320" y2="310" stroke="#CBD5E1" stroke-width="2" />
    <!-- Texto Oficial em escala compacta -->
    <g transform="translate(350, 185) scale(0.28)">
      <g transform="{transform_txt}">
        {txt_gray_paths}
      </g>
    </g>

    <!-- Diagnóstico Técnico -->
    <g transform="translate(35, 355)">
      <!-- Item 1: Símbolo e Herança -->
      <rect width="720" height="95" rx="10" fill="#F1F5F9" />
      <text x="20" y="32" class="card-t" fill="#E0531A">SÍMBOLO DOS 4 MEANDROS (G CONCÊNTRICO)</text>
      <text x="20" y="60" class="card-p">Símbolo forte com 4 gregas geométricas formando a inicial 'G'. Representa solidez, planta baixa</text>
      <text x="20" y="82" class="card-p">arquitetônica e recall histórico estabelecido no mercado de engenharia e construção civil.</text>
    </g>

    <g transform="translate(35, 465)">
      <!-- Item 2: Tipografia & Limitações Técnicas -->
      <rect width="720" height="115" rx="10" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1" />
      <text x="20" y="30" class="card-t" fill="#DC2626">DESAFIOS TÉCNICOS IDENTIFICADOS NO ORIGINAL</text>
      <text x="20" y="58" class="card-p">• <strong>Letras com contorno duplo vazado:</strong> Perdem legibilidade em reduções (mobile/crachá) e em placas distantes.</text>
      <text x="20" y="80" class="card-p">• <strong>Dificuldade de reprodução técnica:</strong> Traço fino vaza em serigrafia, bordados de uniforme e corte a laser.</text>
      <text x="20" y="102" class="card-p">• <strong>Hierarquia visual:</strong> 'Guimarães' e 'Construções' têm pesos concorrentes sem distinção de escala.</text>
    </g>

    <g transform="translate(35, 595)">
      <!-- Item 3: Aplicação em Campo -->
      <rect width="720" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
      <text x="20" y="30" class="card-t" fill="#475569">CANTEIRO DE OBRAS &amp; SINALIZAÇÃO EXTERNA</text>
      <text x="20" y="58" class="card-p">Funciona bem quando impresso em grandes dimensões sobre lona vinílica branca ou chapas lisas,</text>
      <text x="20" y="80" class="card-p">porém exige fundo estritamente claro para manter o contraste das letras cinzas contornadas.</text>
    </g>

    <g transform="translate(35, 710)">
      <!-- Resumo Estratégico -->
      <rect width="720" height="90" rx="10" fill="#FFF7ED" stroke="#FFEDD5" stroke-width="1" />
      <text x="20" y="32" class="card-t" fill="#C2410C">VEREDITO DA MARCA OFICIAL ATUAL</text>
      <text x="20" y="60" class="card-p">Excelente patrimônio visual no símbolo. A evolução recomendada foca em modernizar o letreiramento</text>
      <text x="20" y="80" class="card-p">para garantir padrão executivo de alta construtora e versatilidade multiplataforma.</text>
    </g>
  </g>

  <!-- ==================== COLUNA DIREITA: PROPOSTA DE REDESIGN MODERNO ==================== -->
  <g transform="translate(930, 155)">
    <!-- Card Base -->
    <rect width="790" height="840" rx="18" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.5" filter="url(#shadow-box)" />
    
    <!-- Topo da Coluna -->
    <rect width="790" height="65" rx="18" fill="#0F172A" />
    <rect y="40" width="790" height="25" fill="#0F172A" />
    <text x="35" y="42" class="col-h" fill="#FFFFFF">2. PROPOSTA DE REDESIGN MODERNO (EVOLUÇÃO)</text>
    <rect x="580" y="17" width="175" height="30" rx="15" fill="#10B981" />
    <text x="667" y="37" class="col-badge" fill="#FFFFFF" text-anchor="middle">EVOLUÇÃO RECOMENDADA</text>

    <!-- Visual do Logo Moderno -->
    <rect x="35" y="90" width="720" height="240" rx="14" fill="#0B1424" stroke="#1E293B" stroke-width="1.5" />
    <!-- Render do Logo Moderno Dark em escala -->
    <g transform="translate(75, 110) scale(0.23)">
      <g transform="{transform_sym}">
        {sym_orange_paths}
      </g>
    </g>
    <!-- Divisória -->
    <line x1="260" y1="110" x2="260" y2="310" stroke="#334155" stroke-width="2" />
    <!-- Tipografia Moderna -->
    <text x="300" y="185" font-family="'Plus Jakarta Sans', sans-serif" font-size="44" font-weight="900" fill="#FFFFFF" letter-spacing="3">GUIMARÃES</text>
    <text x="303" y="235" font-family="'Plus Jakarta Sans', sans-serif" font-size="20" font-weight="700" fill="#FF7A45" letter-spacing="10">CONSTRUTORA</text>
    <text x="303" y="275" font-family="'Plus Jakarta Sans', sans-serif" font-size="12" font-weight="500" fill="#94A3B8" letter-spacing="2">ENGENHARIA &amp; ARQUITETURA DE ALTO PADRÃO</text>

    <!-- Ganhos e Vantagens Técnicas -->
    <g transform="translate(35, 355)">
      <!-- Item 1: DNA Preservado -->
      <rect width="720" height="95" rx="10" fill="#F0FDF4" stroke="#DCFCE7" stroke-width="1" />
      <text x="20" y="32" class="card-t" fill="#15803D">PRESERVAÇÃO DO DNA HISTÓRICO</text>
      <text x="20" y="60" class="card-p">O símbolo icônico dos 4 meandros é 100% mantido e valorizado com alinhamento de precisão.</text>
      <text x="20" y="82" class="card-p">Nenhum cliente antigo deixará de reconhecer a Guimarães; a percepção de prestígio é multiplicada.</text>
    </g>

    <g transform="translate(35, 465)">
      <!-- Item 2: Tipografia Sólida & Legibilidade Máxima -->
      <rect width="720" height="115" rx="10" fill="#EFF6FF" stroke="#DBEAFE" stroke-width="1" />
      <text x="20" y="30" class="card-t" fill="#1D4ED8">TIPOGRAFIA SÓLIDA DE ENGENHARIA DE PRECISÃO</text>
      <text x="20" y="58" class="card-p">• <strong>Substituição de contornos vazados por tipos sólidos:</strong> Plus Jakarta Sans / Inter Bold.</text>
      <text x="20" y="80" class="card-p">• <strong>100% legível em qualquer escala:</strong> Desde um favicon de 16px até um outdoor de 12 metros.</text>
      <text x="20" y="102" class="card-p">• <strong>Perfeita para produção industrial:</strong> Bordado perfeito em EPIs, chapas de ACM e corte em aço inox.</text>
    </g>

    <g transform="translate(35, 595)">
      <!-- Item 3: Versatilidade Multi-suporte -->
      <rect width="720" height="100" rx="10" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
      <text x="20" y="30" class="card-t" fill="#0F172A">VERSATILIDADE LIGHT &amp; DARK MODE</text>
      <text x="20" y="58" class="card-p">Opera perfeitamente sobre branco puro, aço escovado, vidro temperado e fundos escuros de luxo</text>
      <text x="20" y="80" class="card-p">(Azul Noturno e Grafite Mineral), adequando-se ao ecossistema digital do novo ERP Guimarães.</text>
    </g>

    <g transform="translate(35, 710)">
      <!-- Resumo Estratégico -->
      <rect width="720" height="90" rx="10" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1" />
      <text x="20" y="32" class="card-t" fill="#065F46">BENEFÍCIO COMERCIAL DIRETO</text>
      <text x="20" y="60" class="card-p">Posiciona a Guimarães Construtora no mesmo patamar estético de grandes incorporadoras nacionais,</text>
      <text x="20" y="80" class="card-p">viabilizando captação de clientes de maior ticket médio e parcerias com fundos imobiliários.</text>
    </g>
  </g>
</svg>'''

with open('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/comparativo-propostas-logos.svg', 'w') as f:
    f.write(svg_content)

print('comparativo-propostas-logos.svg atualizado com sucesso!')
