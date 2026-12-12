import os
import shutil
import xml.etree.ElementTree as ET
import subprocess

dest_dir = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/marcas/guimaraes'
os.makedirs(dest_dir, exist_ok=True)
src_assets = '/home/ubuntu/srguimaraes/docs/identidade-visual/assets'

# Carregar paths do símbolo clean
tree_sym = ET.parse(f'{src_assets}/simbolo_clean.svg')
sym_paths = []
transform_sym = ''
for g in tree_sym.getroot().iter():
    if 'transform' in g.attrib:
        transform_sym = g.attrib['transform']
        for p in g.iter():
            if p.tag.endswith('path') and 'd' in p.attrib:
                sym_paths.append(p.attrib['d'])

sym_orange_paths = '\n    '.join([f'<path d="{d}" fill="#E0531A" />' for d in sym_paths])

# 1.1 SÍMBOLO ISOLADO COM FUNDO TRANSPARENTE (simbolo.svg e icone.svg)
svg_simbolo = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 527 568" width="100%" height="100%">
  <g transform="{transform_sym}">
    {sym_orange_paths}
  </g>
</svg>'''

with open(f'{dest_dir}/simbolo.svg', 'w') as f:
    f.write(svg_simbolo)
with open(f'{dest_dir}/icone.svg', 'w') as f:
    f.write(svg_simbolo)

# 1.2 LOGO HORIZONTAL LIGHT COM FUNDO TRANSPARENTE (logo.svg)
scale_sym = 280 / 527.0
svg_logo_light = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 420" width="100%" height="100%">
  <g transform="translate(50, {(420 - 568*scale_sym)/2}) scale({scale_sym})">
    <g transform="{transform_sym}">
      {sym_orange_paths}
    </g>
  </g>
  <line x1="380" y1="60" x2="380" y2="360" stroke="#CBD5E1" stroke-width="2.5" stroke-linecap="round" />
  <text x="430" y="185" font-family="'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif" font-size="64" font-weight="900" fill="#0F172A" letter-spacing="3.5">GUIMARÃES</text>
  <text x="435" y="245" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="26" font-weight="700" fill="#E0531A" letter-spacing="12">CONSTRUTORA</text>
  <text x="435" y="295" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="15" font-weight="500" fill="#64748B" letter-spacing="2.5">ENGENHARIA E ARQUITETURA DE ALTO PADRÃO</text>
</svg>'''

with open(f'{dest_dir}/logo.svg', 'w') as f:
    f.write(svg_logo_light)

# 1.3 LOGO HORIZONTAL BRANCO PARA FUNDO ESCURO (logo-branco.svg)
svg_logo_dark = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1500 420" width="100%" height="100%">
  <g transform="translate(50, {(420 - 568*scale_sym)/2}) scale({scale_sym})">
    <g transform="{transform_sym}">
      {sym_orange_paths}
    </g>
  </g>
  <line x1="380" y1="60" x2="380" y2="360" stroke="#334155" stroke-width="2.5" stroke-linecap="round" />
  <text x="430" y="185" font-family="'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif" font-size="64" font-weight="900" fill="#FFFFFF" letter-spacing="3.5">GUIMARÃES</text>
  <text x="435" y="245" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="26" font-weight="700" fill="#FF7A45" letter-spacing="12">CONSTRUTORA</text>
  <text x="435" y="295" font-family="'Plus Jakarta Sans', 'Inter', sans-serif" font-size="15" font-weight="500" fill="#94A3B8" letter-spacing="2.5">ENGENHARIA E ARQUITETURA DE ALTO PADRÃO</text>
</svg>'''

with open(f'{dest_dir}/logo-branco.svg', 'w') as f:
    f.write(svg_logo_dark)

# 1.4 FAVICON SVG (64x64 com fundo navy suave e símbolo laranja)
svg_fav = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="#0B192C" />
  <g transform="translate(10, 8) scale(0.084)">
    <g transform="{transform_sym}">
      {sym_orange_paths}
    </g>
  </g>
</svg>'''

with open(f'{dest_dir}/favicon.svg', 'w') as f:
    f.write(svg_fav)

# Atualizar o favicon.svg principal da aplicação
with open('/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/favicon.svg', 'w') as f:
    f.write(svg_fav)

# Copiar também para marcas/construtora-logo.svg e construtora-icone.svg
shutil.copyfile(f'{dest_dir}/logo.svg', '/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/marcas/construtora-logo.svg')
shutil.copyfile(f'{dest_dir}/simbolo.svg', '/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/marcas/construtora-icone.svg')

# 1.5 Gerar PNGs de alta qualidade para apple-touch-icon e PWAs
pub_dir = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/public'
subprocess.run(['rsvg-convert', '-w', '180', '-h', '180', f'{dest_dir}/favicon.svg', '-o', f'{pub_dir}/apple-touch-icon.png'], check=True)
subprocess.run(['rsvg-convert', '-w', '180', '-h', '180', f'{dest_dir}/favicon.svg', '-o', f'{dest_dir}/apple-touch-icon.png'], check=True)
subprocess.run(['rsvg-convert', '-w', '192', '-h', '192', f'{dest_dir}/favicon.svg', '-o', f'{pub_dir}/pwa-192.png'], check=True)
subprocess.run(['rsvg-convert', '-w', '512', '-h', '512', f'{dest_dir}/favicon.svg', '-o', f'{pub_dir}/pwa-512.png'], check=True)
subprocess.run(['rsvg-convert', '-w', '512', '-h', '512', f'{dest_dir}/favicon.svg', '-o', f'{pub_dir}/pwa-maskable-512.png'], check=True)
subprocess.run(['rsvg-convert', '-w', '512', '-h', '512', f'{dest_dir}/simbolo.svg', '-o', f'{dest_dir}/icone.png'], check=True)

# Copiar o logotipo oficial do anexo para marcas/guimaraes/
shutil.copyfile(f'{src_assets}/logo-guimaraes-oficial-atual.svg', f'{dest_dir}/logo-oficial-atual.svg')
shutil.copyfile(f'{src_assets}/logo-guimaraes-oficial-atual.png', f'{dest_dir}/logo-oficial-atual.png')

print("Todos os ativos do frontend gerados e copiados com perfeição!")
