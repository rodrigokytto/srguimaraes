#!/usr/bin/env python3
caminho = "/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/pages/LojaResolvePublica.tsx"
with open(caminho, "r", encoding="utf-8") as f:
    c = f.read()

# Substituir map com idx por map sem idx no loop
c = c.replace(
    "{servicosAgendando.map((s, idx) => (",
    "{servicosAgendando.map((s) => ("
)
c = c.replace(
    'key={`${s.id}-${s.titulo}-${idx}`}',
    'key={`${s.id}-${s.categoria}-${s.titulo}`}'
)

with open(caminho, "w", encoding="utf-8") as f:
    f.write(c)

print("LojaResolvePublica.tsx ajustada com sucesso.")
