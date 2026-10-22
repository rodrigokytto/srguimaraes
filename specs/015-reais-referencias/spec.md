# Reais e referências financeiras
Data: 22/10/2026. Prioridades: imobiliário, garantia de imóvel e empréstimo pessoal.

## Jornadas
1. P1: todos os campos monetários do portal e mesa apresentam R$ com milhar e centavos; editar/colar valores brasileiros preserva o valor enviado, sem multiplicar ou dividir indevidamente. Taxas e prazos continuam numéricos.
2. P1: comparação de empréstimo pessoal consulta referência oficial mensal compatível, com período e data da consulta; não apresenta média como oferta ou aprovação.
3. P2: indisponibilidade, valor inválido, período futuro ou defasado impedem comparação. Imobiliário e home equity não recebem taxa de outra modalidade como substituição.

## Requisitos
Parser estrito aceita R$ 300.000,00, 300000, 300000.00 legado e zero. Rejeita texto, notação científica, negativo e mais de dois decimais. Limites de valor continuam validados. Comparação somente entre taxas mensais de empréstimo pessoal não consignado, em pontos percentuais; CET e seguros não são comparáveis diretamente. Nenhuma integração de concessão fictícia. Nenhum dado pessoal enviado à fonte pública.

## Sucesso e limites
E2E verifica R$ 300.000,00 no campo e cálculo correto após editar/colar. Fonte indisponível não oferece taxa inventada. Integração de consulta ao Banco Central é real; ofertas bancárias seguem pendentes de conectores/convênio/homologação.
