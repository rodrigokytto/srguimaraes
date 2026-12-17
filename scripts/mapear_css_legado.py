import os
import re

css_dir = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/src'
hex_pat = re.compile(r'#([0-9a-fA-F]{3,8})\b')

# Cores legadas Guimarães / verdes / teals conhecidas:
legacy_colors = {
    '0080a9', '005f7e', '006888', '004b63', '0284c7', '0369a1',
    '0e6b57', '0a4f40', 'e3f1ec', '5cc39e', '17201b', '2a3630', '222d27', '202a25', '33403a',
    'f4f5f2', 'dde1da', 'e9ece6', '3b4540', '56605a', '8b968f', 'a9b3ac', 'e8ece7',
    '173e45', '234e46', '365952', 'ca8b48', '51796b', '50675e', '526d60', '3b5c50', 'cedbce',
    '546f60', '315a4f', '64776c', '637c6b', '5f7467', 'dce5d8', 'fafbf7', '254d42', '56816b',
    '697f6f', '526b5d', 'f2f3ec', '285a50', '809c87', 'ca8b4818', 'ca8b48'
}

matches_by_file = {}

for root, _, files in os.walk(css_dir):
    for f in files:
        if f.endswith('.css'):
            p = os.path.join(root, f)
            with open(p, errors='ignore') as fp:
                content = fp.read()
            found = []
            for h in hex_pat.findall(content):
                if h.lower() in legacy_colors:
                    found.append(h.lower())
            if found:
                matches_by_file[p] = found

print(f"Total de arquivos CSS com cores legadas: {len(matches_by_file)}")
for p, colors in sorted(matches_by_file.items(), key=lambda x: len(x[1]), reverse=True):
    print(f"{len(colors):3d} : {p}")
