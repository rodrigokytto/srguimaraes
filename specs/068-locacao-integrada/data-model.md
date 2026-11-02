# Modelo

Entrada: contratoId UUID; revisaoContrato inteiro positivo; competenciaInicial AAAA-MM entre 2000 e 2099; quantidade 1–24; diaVencimento 1–31; valorCentavos inteiro positivo até1trilhão. Payload estrito.
Parcela: competencia, vencimento ajustado ao último dia do mês, valorCentavos, chave locacao:contratoId:competencia. Contrato deve estar conferido, ser de cliente ativo locatário e revisão igual à solicitada. Vencimentos dentro do intervalo contratual. Primeira versão sem proporcionalidade.
Persistir Cobranca existente com classificacao terceiros e natureza receber; descricão Aluguel · competência. Mesma chave com diferença ou cancelada bloqueia lote. Auditoria registra geração com contratoId. Prévia só lê.
