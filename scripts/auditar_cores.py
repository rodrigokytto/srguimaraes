import os
import re

target_dir = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/src'
patterns = {
    'teal_primary': re.compile(r'#0080a9', re.I),
    'teal_dark': re.compile(r'#005f7e', re.I),
    'emerald_dark': re.compile(r'#065f46', re.I),
    'emerald_med': re.compile(r'#047857', re.I),
    'emerald_light': re.compile(r'#059669', re.I),
    'guimaraes_green': re.compile(r'#0e6b57', re.I),
    'guimaraes_green_dark': re.compile(r'#0a4f40', re.I),
}

counts = {}
files_with_colors = {}

for root, _, files in os.walk(target_dir):
    for f in files:
        if f.endswith(('.ts', '.tsx', '.css', '.html')):
            path = os.path.join(root, f)
            with open(path, 'r', errors='ignore') as fp:
                content = fp.read()
            for key, pat in patterns.items():
                matches = pat.findall(content)
                if matches:
                    counts[key] = counts.get(key, 0) + len(matches)
                    files_with_colors.setdefault(key, []).append((path, len(matches)))

for k, v in counts.items():
    print(f"{k}: {v} ocorrências em {len(files_with_colors.get(k, []))} arquivos")
