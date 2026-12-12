import os
import re

src_dir = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/src'

replacements = [
    # 1. Teals principais Casa Nova
    (re.compile(r'#0080a9\b', re.I), '#E0531A'),
    (re.compile(r'#005f7e\b', re.I), '#0B192C'),
    (re.compile(r'#005f7d\b', re.I), '#0B192C'),
    (re.compile(r'#183e4c\b', re.I), '#0B192C'),
    (re.compile(r'#183e44\b', re.I), '#0B192C'),
    (re.compile(r'#006888\b', re.I), '#B83D0D'),
    (re.compile(r'#005a77\b', re.I), '#B83D0D'),
    (re.compile(r'#004b63\b', re.I), '#0B192C'),
    
    # 2. Verdes legados de protótipo (.plat e botões esmeralda)
    (re.compile(r'#0e6b57\b', re.I), '#E0531A'),
    (re.compile(r'#0a4f40\b', re.I), '#B83D0D'),
    (re.compile(r'#e3f1ec\b', re.I), '#FFF7ED'),
    (re.compile(r'#5cc39e\b', re.I), '#C5A059'),
    (re.compile(r'#ca8b48\b', re.I), '#C5A059'),
    
    # 3. Tons suaves e fundos azuis/verdes
    (re.compile(r'#e6f4f8\b', re.I), '#FFF7ED'),
    (re.compile(r'#bce1ec\b', re.I), '#FED7AA'),
    (re.compile(r'#e0f2fe\b', re.I), '#FFF7ED'),
    (re.compile(r'#bae6fd\b', re.I), '#FED7AA'),
    (re.compile(r'#f0fdfa\b', re.I), '#FFF7ED'),
    (re.compile(r'#f0f7f9\b', re.I), '#FFF7ED'),
    (re.compile(r'#f0f9fc\b', re.I), '#FFF7ED'),
    
    # 4. RGBA legados
    (re.compile(r'rgba\(0,\s*128,\s*169,', re.I), 'rgba(224, 83, 26,'),
    (re.compile(r'rgba\(14,\s*107,\s*87,', re.I), 'rgba(224, 83, 26,'),
    (re.compile(r'rgba\(24,\s*62,\s*76,', re.I), 'rgba(11, 25, 44,'),
    (re.compile(r'rgba\(5,\s*150,\s*105,', re.I), 'rgba(224, 83, 26,'),
]

# Arquivos que não devem ter substituição cega (ex: marca.tsx tem a definição explícita de Casa Nova e Gama)
ignored_files = {'marca.tsx'}

altered_files = []

for root, _, files in os.walk(src_dir):
    for f in files:
        if f in ignored_files:
            continue
        if f.endswith(('.ts', '.tsx', '.css', '.html')):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8', errors='ignore') as fp:
                original = fp.read()
            
            content = original
            for pat, repl in replacements:
                content = pat.sub(repl, content)
            
            if content != original:
                with open(path, 'w', encoding='utf-8') as fp:
                    fp.write(content)
                altered_files.append(path)

print(f"Total de arquivos atualizados: {len(altered_files)}")
for p in altered_files[:20]:
    print(" -", p)
