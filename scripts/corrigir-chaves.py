#!/usr/bin/env python3
caminho = '/home/ubuntu/repos/Imob_facil/apps/site-imobiliaria/src/plataforma/PainelServicosPrecosErpKytto.tsx'
with open(caminho, 'r', encoding='utf-8') as f:
    c = f.read()

c = c.replace(
    '                      <div key={}',
    '                      <div key={`${hist.data}-${hist.novoPreco}-${hist.responsavel}`}'
)

c = c.replace(
    '                        key={}',
    '                        key={`${hist.data}-${hist.novoPreco}-${hist.responsavel}`}'
)

c = c.replace(
    '                        key={idx}',
    '                        key={`${hist.data}-${hist.novoPreco}-${hist.responsavel}`}'
)

with open(caminho, 'w', encoding='utf-8') as f:
    f.write(c)

print("Chaves corrigidas com sucesso!")
