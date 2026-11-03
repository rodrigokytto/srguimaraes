# Conferência da experiência

## Catálogo e ficha

1. Abrir `/imoveis?texto=casa+com+3+quartos&finalidade=venda&precoMax=800000`. A contagem aplicada é textual; a prévia diz quantos resultados terá ao aplicar a interpretação. Aplicar preserva o teto e a finalidade.
2. Digitar outro texto e pressionar Enter imediatamente: não aplicar os filtros da resposta anterior.
3. Alternar Grade → Lista → Mapa, mudar filtro/ordem/página, recarregar e compartilhar a URL. O modo deve permanecer. O mapa informa cobertura daquela página e nunca substitui a lista. Sem coordenadas, não cria ponto.
4. Bloquear tiles OSM: lista e filtros continuam utilizáveis, com mensagem e nova tentativa. O limite técnico também protege falha do carregamento do componente.
5. Abrir uma ficha: comparar área construída e terreno, condomínio/IPTU, anunciante, data cadastral e custos não informados. Divergência entre descrição e cadastro aparece para conferência; não é corrigida por suposição.
6. Conferir o simulador: sistema, entrada, taxa, prazo, data de cálculo e exclusões; tabela alternativa ao gráfico na versão completa. Zero juros continua válido. Renda vai em POST, nunca na URL.

## Entrada e telas pequenas

- Sem autenticação, `/plataforma/mercado` identifica área restrita, oferece Ver imóveis e orientação de acesso. O formulário usa POST, não GET; nenhuma recuperação fictícia por e-mail.
- Em 360 px, aviso de privacidade e botões flutuantes não se sobrepõem. Ao abrir o assistente, o aviso fica temporariamente oculto, sem registrar aceite; volta ao fechar.
- Filtros móveis: foco inicial no botão de fechar, Tab/Shift+Tab contidos, Escape fecha e devolve foco. Painel fechado fica fora da navegação.
- Campos pessoais de formulário possuem IDs únicos; o anti-spam fica oculto. Erro nativo leva ao campo, erro retornado pela API recebe foco. Autorização de contato e compartilhamento continuam distintos.

## Reproduzir localmente

`pnpm verificar`, `pnpm e2e`, `pnpm e2e:diagnostico` e `pnpm test:prd`.

O diagnóstico roda em `localhost:4263`, com API/acervo fictícios em memória, nos formatos computador, Pixel 7, Galaxy Tab S4 e iPad/WebKit. A suíte de produção usa PostgreSQL real local e papel restrito. O teste do painel compacto usa o limite de 900 px já existente no CSS: roda no tablet Android de 712 px e no iPad de 834 px; somente o computador não tem esse painel na largura original. Não são falhas ocultadas. As capturas ficam em `test-results-diagnostico/`, fora do Git.

Os ensaios automatizados não substituem leitor de tela, inspeção física de câmera/GPS ou auditoria WCAG formal. Não medem conversão, desempenho de produção ou liquidez.

## Fontes territoriais

O conector existente fica em Integrações → Território de Tangará da Serra. Abrir consulta o último resultado salvo; Atualizar executa as rotas oficiais com permissão e confirmação. Exibe período do indicador separado da coleta e preserva o último resultado válido em falha.

Nesta rodada, as cinco rotas foram validadas por leitura pública local. Foram exportados quatro indicadores com lineage. O CSV de 14 registros citado no relatório não foi fornecido e não foi reconstruído da narrativa. Fonte municipal, mapa de bairro, zoneamento e lote têm granularidades diferentes. APIs autenticadas, feeds parceiros e dados de negócios fechados continuam dependendo das habilitações descritas em `matriz.md`.
