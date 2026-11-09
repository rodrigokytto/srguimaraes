# Comparar propostas registradas no dossiê

A equipe financeira precisa ver as condições que recebeu de cada instituição antes de registrar a escolha do titular. A Mesa já registra o retorno externo e simula cenários com referências públicas. A comparação usa os retornos do próprio dossiê e conserva os controles de acesso, etapa e versão existentes.

1. No registro de aprovação externa, o analista pode informar o sistema de amortização e o indexador da proposta. Registros anteriores continuam legíveis e os campos desconhecidos ficam em branco.
2. O quadro apresenta situação, validade, valor aprovado, diferença para o valor solicitado, parcela informada, prazo, amortização, indexador e CET anual informado. Expiração e encerramento são visíveis. A validade vai até o fim da data no fuso de Tangará da Serra, usado pela Mesa e pela API.
3. Só há destaque de menor CET entre pelo menos duas aprovações vigentes, prefixadas, com o mesmo valor, prazo e sistema SAC ou Price. Propostas incompletas ou indexadas continuam visíveis para leitura. Após contratação ou liberação registrada, a Mesa mostra o acompanhamento das condições sem destacar alternativas.
4. O quadro abre no dossiê existente, em computador e celular. A comparação não cria registros e não muda a etapa.
5. Verificar persistência dos campos após contratação, caso de proposta legada e um fluxo com duas instituições usando dados fictícios.

Implementação: reaproveitar o comando e a persistência do retorno externo, apresentar o quadro junto das evidências da instituição e estender os testes de domínio e da jornada da Mesa. A regra de exibição considera os custos informados pela instituição e evita inferir a variação futura de indexadores.

[Resolução CMN nº 4.881](https://www.bcb.gov.br/estabilidadefinanceira/exibenormativo?numero=4881&tipo=Resolu%C3%A7%C3%A3o+CMN)
