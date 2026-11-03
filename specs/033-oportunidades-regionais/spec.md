# Radar regional e alertas de prioridade

Solicitação de 27/10/2026: integrar oportunidades de Tangará da Serra e região aos negócios e destacar sinais fortes no grafo.

## Entrega incremental
- Classificação determinística e explicável do radar imobiliário existente; vermelho significa revisão prioritária, não compra recomendada nem preço de transação comprovado.
- Vermelho: anúncio externo de venda, sinal existente, diferença entre -25% e -60% da mediana anunciada do acervo; cinco comparáveis distintos; todos observados há no máximo sete dias, sem data futura; razão entre maior e menor m² até 1,5; sem possível duplicidade. Validade máxima de 24 horas, limitada pela data mais antiga + sete dias.
- Amarelo: sinal existente que não atende aos critérios adicionais. Sem alerta: demais. Preço extremo exige verificação, não intensifica urgência.
- Persistir nível, motivo, avaliação e validade na análise, sem migration e sem propriedades livres. Exibir vermelho com rótulo textual, evidências e validade; alerta vencido não aparece como ativo.
- Informações de mercado ficam no escopo da empresa. Contato, dado de saúde e consentimento não são inferidos a partir de anúncio.

## Canais externos
- Facebook autenticado; app existente RR Social Publisher 1111696947748598, caso de uso Instagram, sem alteração.
- Página encontrada: Rodrigo Ribeiro Gonçalves. Vínculo com negócios ainda não confirmado.
- Não anunciar coleta automática de grupos/Marketplace sem recurso e autorização verificáveis. O conector Lead Ads recebe apenas formulários de ativos autorizados; não lê grupos.
- Coleta assistida de ofertas deve passar pelo importador existente do radar, com origem, URL, preço, área/base, bairro e data. Não exportar membros nem gravar contatos em massa.
- Ativação Meta real exige confirmar app e páginas, permissões, segredos e ensaio de isolamento por empresa. Não há ativação real nesta etapa.

## Aceite
Testes de fronteira, dados vencidos/futuros, duplicidade, amostra e separação venda/locação/leilão; projeção estruturada e isolamento; teste de tela com alerta e validade. Sem merge próprio nem publicação automática.

## Reforço de evidência real — 27/10
- Comparáveis exigem páginas distintas; republicações da mesma URL não aumentam a amostra. Se a mesma página tiver registros diferentes, fica a observação mais recente antes de deduplicar preço/área.
- Bairro vazio ou composto só de espaços não forma grupo comparável. A página da própria oferta também é excluída quando reaparece sob outra referência.
- Limites de diferença usam o cálculo sem arredondar. Arredondamento serve apenas à exibição, nunca para alcançar 15%, 25% ou 60%.
- Os imóveis projetados preservam fonte, referência completa, data e URL pública sem credenciais/rastreamento. A análise mostra links das evidências presentes na vizinhança; não inventa referências ausentes.
- Um alerta vermelho continua sendo triagem baseada em preços anunciados do acervo, não certificação de valor de mercado ou compra imperdível. O ensaio real de 23 anúncios permaneceu sem alerta certificado por ausência de acervo próprio recente.
