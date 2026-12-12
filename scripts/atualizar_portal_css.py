import re

path = '/home/ubuntu/srguimaraes/apps/site-imobiliaria/src/portal/portal.css'
with open(path, 'r') as f:
    css = f.read()

# Substituições de cores no portal.css
css = re.sub(r'#0080a9\b', '#e0531a', css, flags=re.I)
css = re.sub(r'#005f7e\b', '#0b192c', css, flags=re.I)
css = re.sub(r'#006888\b', '#b83d0d', css, flags=re.I)
css = re.sub(r'rgba\(0,\s*128,\s*169,', 'rgba(224, 83, 26,', css, flags=re.I)
css = re.sub(r'#f0f7f9\b', '#fff7ed', css, flags=re.I)
css = re.sub(r'#f0f9fc\b', '#fff7ed', css, flags=re.I)
css = re.sub(r'#bae6fd\b', '#fed7aa', css, flags=re.I)

with open(path, 'w') as f:
    f.write(css)

print("portal.css atualizado com sucesso!")
