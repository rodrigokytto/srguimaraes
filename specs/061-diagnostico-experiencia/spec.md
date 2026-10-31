# Experiência pública com dados verificáveis

Origem: diagnóstico enviado pelo responsável em 31/10/2026. O arquivo é evidência de uma auditoria sem login de uma candidata anterior, não uma ordem para copiar dados de terceiros. Produção de referência: cadastros-7f4dfd0b. Não substituir entregas do Cliente 360, dossiês, menu ou mapa interno.

## Aceite desta implementação

1. Entrada identifica equipe, oferece catálogo público e orientação de recuperação; formulário declara POST. Nenhuma senha em query string, mesmo sem interceptação JavaScript.
2. Resultado textual aplicado e prévia semântica têm nomes distintos. Prévia respeita filtros estruturados ativos, é vinculada ao texto exato e deixa de valer imediatamente quando ele muda. Aplicar/Enter usa somente resposta corrente. Zero resultados permanece no catálogo, com encomenda como escolha explícita.
3. Grade/lista/mapa são modos na URL, preservando filtros, ordem e página. Mapa representa somente os resultados daquela página, com quantidade de pontos/ausências explícitas; coordenadas aproximadas existentes, sem geocodificação inventada. Lista permanece acessível se tiles falharem; componente pesado carregado somente ao abrir o mapa.
4. Cartão/ficha rotulam área construída e terreno, condomínio e IPTU ausentes. Zero informado é diferente de ausência. Divergência entre campo e descrição é sinalizada sem corrigir a origem silenciosamente. Atualização cadastral não prova disponibilidade. Fonte é o acervo próprio e anunciante é a imobiliária configurada.
5. Parcelas são estimativas com juros, entrada, prazo e limitações. Não usar “a partir de” como oferta. Resultado completo exibe cálculo datado e tabela alternativa ao gráfico. Total mensal somente quando os componentes exigidos estiverem presentes, identificando outros custos excluídos.
6. Comparação do acervo exclui vendidos e distingue mediana, base de área, amostra e atualização. Não é indicador de todo o mercado, liquidez ou avaliação oficial. Nenhuma compra nominal é inferida de anúncios.
7. Filtros móveis têm Escape, contenção de foco e retorno ao acionador. Privacidade/assistente não encobrem ações; campos anti-spam não entram na apresentação ou ordem de foco. Formulários usam rótulos, validação e mensagens identificáveis.
8. Testes reproduzíveis locais e em quatro formatos, sem criar negócio em produção. Sem promessa de conformidade WCAG, conversão, disponibilidade ou certificação de dispositivo físico.

## Dados e integração: limites de aceite

O diagnóstico menciona CSV com 14 registros, mas somente o Markdown foi fornecido. Não recriar esse CSV a partir de valores narrados nem apresentar coleta como realizada. O conector IBGE existente (`mod-integracoes/territorio-tga.ts`) já valida município, período, unidade e malha. Reutilizá-lo, sem criar coletor paralelo ou automatismo que confunda data de captura e referência.

Feeds parceiros, cartório/ITBI, Consulta Prévia autenticada, INEP, CNES e risco precisam contrato/escopo/formato/licença verificados. Um catálogo de links não é uma integração ativa. Incremento #86 do mapa permanece independente desta rodada. Integrações não autorizadas ficam desabilitadas. Matriz completa em `matriz.md`.
