# Fontes estratégicas persistentes da construtora

## Resultado
Consultar população do Censo 2022 para os oito municípios, SINAPI mensal de MT e propostas públicas de engenharia no PNCP. Mostrar dados, fonte, referência, cobertura e última tentativa no grafo e em tabela acessível. População não equivale a compradores; editais não equivalem a contratos.

## Critérios
- Consulta de inteligência somente lê dados persistidos, sem rede.
- Atualização explícita exige integracoes.verificar, empresa resolvida no tenant e confirmação.
- Coletas independentes; falha preserva último resultado válido e registra tentativa sem detalhes internos.
- PNCP: municípios por código IBGE, objeto compatível como triagem textual, prazo futuro validado, deduplicação e limites de páginas/resposta. Sem registro de pessoas ou contatos.
- Censo e custo têm referência própria independente da janela dos empreendimentos.
- Persistência existente com RLS; histórico limitado às dez últimas tentativas por fonte, isolamento por empresa.
- Não chamar indisponibilidade de zero oportunidades. Alertar sobre resultados antigos e cobertura parcial.
