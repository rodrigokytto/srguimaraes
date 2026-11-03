# Pesquisa e decisões
Evento de busca: substituir janela global por ID de evento, usando chave única existente no Postgres e teste de concorrência. Sem identidade de visitante e sem redistribuir buscas de pessoas diferentes.
Origem: apenas parâmetros permitidos; retenção em sessão opcional controlada pelo visitante, sem URL completa/referrer bruto. Cancelamento limpa armazenamento. Publicação não habilita tracker externo.
Preço: estimador exige município/UF em produção, filtra ofertas atuais e idade máxima explícita; preservar chamada legada de função pura apenas para fixtures locais, sem misturar cidades no endpoint.
Histórico: módulo portal fornece contratos; não ler suas tabelas no módulo imobiliária. Ausência de fonte ou permissão é null, não zero. Não expor comprador.
Publicação: outro chat publica PR89; nenhuma operação concorrente de GCP até confirmação.
