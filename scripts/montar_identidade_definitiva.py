import xml.etree.ElementTree as ET
import subprocess
import os

# Extrair caminhos internos de simbolo_clean e texto_clean
def get_inner_svg(path, fill_color):
    tree = ET.parse(path)
    root = tree.getroot()
    # Encontrar o grupo com transform
    for g in root.iter():
        if 'transform' in g.attrib:
            t = g.attrib['transform']
            paths = []
            for p in g.iter():
                if p.tag.endswith('path') and 'd' in p.attrib:
                    paths.append(f'<path d="{p.attrib["d"]}" fill="{fill_color}" />')
            return f'<g transform="{t}">\n    ' + '\n    '.join(paths) + '\n  </g>'
    return ''

sym_orange = get_inner_svg('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/simbolo_clean.svg', '#E0531A')
txt_gray = get_inner_svg('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/texto_clean.svg', '#4A5568')
sym_white = get_inner_svg('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/simbolo_clean.svg', '#FFFFFF')
txt_white = get_inner_svg('/home/ubuntu/srguimaraes/docs/identidade-visual/assets/texto_clean.svg', '#FFFFFF')

out_dir = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'

# ==============================================================================
# 1. LOGO OFICIAL ATUAL - VERTICAL (100% FIEL AO ANEXO)
# Dimensões da tela: 1600 x 1100
# Símbolo oficial: 527 x 568 -> colocado em X=(1600-480)/2 = 560, Y=100, W=480, H=517
# Texto oficial: 1432 x 172 -> colocado em X=(1600-1100)/2 = 250, Y=700, W=1100, H=132
# ==============================================================================
scale_sym_v = 480 / 527.0
scale_txt_v = 1100 / 1432.0

svg_oficial_v = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%">
  <rect width="1600" height="1000" fill="#FFFFFF" rx="16" />
  <!-- Símbolo Oficial (4 Meandros Laranjas) -->
  <g transform="translate({(1600 - 527*scale_sym_v)/2}, 100) scale({scale_sym_v})">
    {sym_orange}
  </g>
  <!-- Texto Oficial Guimarães Construções -->
  <g transform="translate({(1600 - 1432*scale_txt_v)/2}, 720) scale({scale_txt_v})">
    {txt_gray}
  </g>
</svg>'''

with open(f'{out_dir}/logo-guimaraes-oficial-atual.svg', 'w') as f:
    f.write(svg_oficial_v)

# ==============================================================================
# 2. LOGO OFICIAL ATUAL - HORIZONTAL
# Dimensões: 1600 x 480
# Símbolo à esquerda: W=320, H=345 -> X=80, Y=(480-345)/2 = 67.5
# Linha divisória: X=450, Y1=70, Y2=410
# Texto à direita: W=1020, H=122 -> X=510, Y=(480-122)/2 = 179
# ==============================================================================
scale_sym_h = 320 / 527.0
scale_txt_h = 1020 / 1432.0

svg_oficial_h = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 480" width="100%" height="100%">
  <rect width="1600" height="480" fill="#FFFFFF" rx="16" />
  <!-- Símbolo à esquerda -->
  <g transform="translate(80, {(480 - 568*scale_sym_h)/2}) scale({scale_sym_h})">
    {sym_orange}
  </g>
  <!-- Linha divisória -->
  <line x1="450" y1="70" x2="450" y2="410" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round" />
  <!-- Texto Oficial à direita -->
  <g transform="translate(510, {(480 - 172*scale_txt_h)/2}) scale({scale_txt_h})">
    {txt_gray}
  </g>
</svg>'''

with open(f'{out_dir}/logo-guimaraes-oficial-horizontal.svg', 'w') as f:
    f.write(svg_oficial_h)

# ==============================================================================
# 3. LOGO MODERNO (REDESIGN ARQUITETÔNICO) - VERTICAL
# Símbolo oficial perfeitamente posicionado + Tipografia Moderna Plus Jakarta Sans
# ==============================================================================
scale_sym_mod_v = 420 / 527.0

svg_moderno_v = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1150" width="100%" height="100%">
  <defs>
    <filter id="shadow-clean" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#E0531A" flood-opacity="0.15" />
    </filter>
  </defs>
  <rect width="1200" height="1150" fill="#FFFFFF" rx="24" />

  <!-- Símbolo dos 4 Meandros Laranjas -->
  <g transform="translate({(1200 - 527*scale_sym_mod_v)/2}, 110) scale({scale_sym_mod_v})" filter="url(#shadow-clean)">
    {sym_orange}
  </g>

  <!-- Tipografia Moderna de Engenharia & Arquitetura -->
  <text x="600" y="700" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="64" font-weight="900" fill="#0F172A" letter-spacing="4">GUIMARÃES</text>
  
  <!-- Linha de Precisão Terracota Mineral -->
  <line x1="420" y1="745" x2="780" y2="745" stroke="#E0531A" stroke-width="3.5" stroke-linecap="round" />

  <!-- Subtítulo Arquitetônico Caixa Alta Espaçada -->
  <text x="600" y="805" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="26" font-weight="700" fill="#E0531A" letter-spacing="14">CONSTRUTORA</text>
  
  <text x="600" y="865" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="16" font-weight="600" fill="#64748B" letter-spacing="3.5">ENGENHARIA &amp; ARQUITETURA DE ALTO PADRÃO</text>

  <!-- Tagline de Solidez -->
  <rect x="430" y="910" width="340" height="34" rx="17" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5" />
  <text x="600" y="932" text-anchor="middle" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="12" font-weight="700" fill="#0F172A" letter-spacing="2">DESDE A FUNDAÇÃO · PRECISÃO ESTRUTURAL</text>
</svg>'''

with open(f'{out_dir}/logo-guimaraes-moderno.svg', 'w') as f:
    f.write(svg_moderno_v)

# ==============================================================================
# 4. LOGO MODERNO (REDESIGN ARQUITETÔNICO) - HORIZONTAL LIGHT
# ==============================================================================
scale_sym_mod_h = 300 / 527.0

svg_moderno_h = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 480" width="100%" height="100%">
  <defs>
    <filter id="shadow-h" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#E0531A" flood-opacity="0.12" />
    </filter>
  </defs>
  <rect width="1600" height="480" fill="#FFFFFF" rx="20" />

  <!-- Símbolo à esquerda -->
  <g transform="translate(90, {(480 - 568*scale_sym_mod_h)/2}) scale({scale_sym_mod_h})" filter="url(#shadow-h)">
    {sym_orange}
  </g>

  <!-- Linha divisória vertical de engenharia -->
  <line x1="430" y1="70" x2="430" y2="410" stroke="#E2E8F0" stroke-width="2.5" stroke-linecap="round" />

  <!-- Tipografia à direita -->
  <text x="490" y="210" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="68" font-weight="900" fill="#0F172A" letter-spacing="4">GUIMARÃES</text>
  <text x="495" y="275" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="28" font-weight="700" fill="#E0531A" letter-spacing="14">CONSTRUTORA</text>
  <text x="495" y="325" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="16" font-weight="500" fill="#64748B" letter-spacing="3">ENGENHARIA E ARQUITETURA DE ALTO PADRÃO</text>
</svg>'''

with open(f'{out_dir}/logo-guimaraes-moderno-horizontal.svg', 'w') as f:
    f.write(svg_moderno_h)

# ==============================================================================
# 5. LOGO MODERNO (REDESIGN ARQUITETÔNICO) - HORIZONTAL DARK (CORPORATIVO NOBRE)
# ==============================================================================
svg_moderno_dark = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 480" width="100%" height="100%">
  <defs>
    <linearGradient id="bg-navy-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <filter id="glow-orange" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="0" stdDeviation="14" flood-color="#FF6B2C" flood-opacity="0.35" />
    </filter>
  </defs>
  <rect width="1600" height="480" fill="url(#bg-navy-grad)" rx="20" stroke="#1E293B" stroke-width="2" />

  <!-- Símbolo à esquerda -->
  <g transform="translate(90, {(480 - 568*scale_sym_mod_h)/2}) scale({scale_sym_mod_h})" filter="url(#glow-orange)">
    {sym_orange}
  </g>

  <!-- Linha divisória vertical de engenharia -->
  <line x1="430" y1="70" x2="430" y2="410" stroke="#334155" stroke-width="2.5" stroke-linecap="round" />

  <!-- Tipografia à direita -->
  <text x="490" y="210" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="68" font-weight="900" fill="#FFFFFF" letter-spacing="4">GUIMARÃES</text>
  <text x="495" y="275" font-family="'Plus Jakarta Sans', 'Montserrat', 'Inter', -apple-system, sans-serif" font-size="28" font-weight="700" fill="#FF7A45" letter-spacing="14">CONSTRUTORA</text>
  <text x="495" y="325" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="16" font-weight="500" fill="#94A3B8" letter-spacing="3">ENGENHARIA E ARQUITETURA DE ALTO PADRÃO</text>
</svg>'''

with open(f'{out_dir}/logo-guimaraes-moderno-dark.svg', 'w') as f:
    f.write(svg_moderno_dark)

# ==============================================================================
# 6. MONOGRAMA / ÍCONE DE APP (O SÍMBOLO DOS 4 MEANDROS ISOLADO EM BOX NOBRE)
# ==============================================================================
scale_mono = 380 / 527.0
svg_mono_laranja = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="#FFFFFF" rx="110" stroke="#E2E8F0" stroke-width="4" />
  <g transform="translate({(512 - 527*scale_mono)/2}, {(512 - 568*scale_mono)/2}) scale({scale_mono})">
    {sym_orange}
  </g>
</svg>'''

with open(f'{out_dir}/monograma-g-oficial.svg', 'w') as f:
    f.write(svg_mono_laranja)

svg_mono_dark = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="#0F172A" rx="110" stroke="#1E293B" stroke-width="4" />
  <g transform="translate({(512 - 527*scale_mono)/2}, {(512 - 568*scale_mono)/2}) scale({scale_mono})">
    {sym_orange}
  </g>
</svg>'''

with open(f'{out_dir}/monograma-g-oficial-dark.svg', 'w') as f:
    f.write(svg_mono_dark)

print('Todos os SVGs gerados com sucesso!')
