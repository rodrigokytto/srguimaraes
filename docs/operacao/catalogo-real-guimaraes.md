# Catálogo real da Guimarães — conferência de 09/11/2026

A leitura pública encontrou 385 códigos únicos na fonte oficial: 352 anúncios de venda e
35 de locação, com dois imóveis em ambas as finalidades. O site novo retornou 355 códigos.
Há 36 códigos ausentes, seis fora da listagem atual e três preços de venda divergentes.
Os seis anúncios têm origem anterior documentada, mas seus endereços retornaram HTTP 404.
Isso não comprova que sejam fictícios; exige revisão de disponibilidade e retirada de exposição.

A paginação da fonte repete itens e seu link final retorna a penúltima página. Foi necessário
conferir a página 17, os códigos únicos e todas as 385 fichas com dados estruturados.
Contadores isolados e uma resposta HTTP 200 não comprovam cobertura completa.

## Proteções desta correção

- A configuração de imóveis ilustrativos é recusada em produção.
- O assistente conserva os fatos, códigos, valores e ações montados a partir do catálogo.
  A IA pode escolher uma abertura aprovada, mas seu texto livre não vira uma afirmação factual.
- Falha, resposta inválida ou moderação pendente mantêm o atendimento determinístico.
- A interface informa consulta ao catálogo e necessidade de confirmar disponibilidade e valores.
  Não afirma que o estoque foi confirmado hoje nem que nenhum texto de busca é registrado.

## Reconciliação operacional pendente

1. Conferir novamente cada origem e comparar com a versão atual do registro antes da escrita.
2. Criar somente os 36 ausentes, com origem, fotos, finalidades e campos comprovados.
   Ausência de dado não autoriza inferir documentação, financiamento, disponibilidade ou área.
3. Atualizar os três preços confirmados, conservando IDs, slugs e histórico.
4. Revisar os seis registros cuja origem retorna 404; retirar da exposição sem apagar histórico.
5. Preservar cadastros posteriores, favoritos, visitas, leads e vínculos com Cliente360.
6. Registrar backup, valores anteriores, resultado por registro e recibo; reconsultar todas
   as páginas públicas e provar igualdade dos conjuntos antes de declarar cobertura integral.

Não aplicar um novo arquivo de carga inicial sobre o banco existente. A coleta não é um
contrato de sincronização nem uma confirmação de disponibilidade pelo proprietário.
A correção de código não executa importação, exclusão ou alteração de registros em produção.

## Validação

Teste reproduz a aceitação indevida de características inventadas mesmo quando a IA conserva
os códigos. A correção rejeita essa saída e aceita somente uma escolha estruturada aprovada.
Testes cobrem também isolamento por empresa, moderação e bloqueio de demonstração em produção.
A navegação pública do assistente é exercitada em desktop e celular com dados fictícios.
