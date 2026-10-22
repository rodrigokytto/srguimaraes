# Validação
- Banco Central real: pessoal 76 instituições (01–07/10/2026), imobiliário mercado prefixado 4, TR 13, IPCA 3; regulado prefixado 2, TR 14, IPCA 4 (setembro/2026).
- Testes HTTP: sem autenticação 401, sem permissão financeira 403, cache por modalidade, erro externo 503 sem inventar ofertas.
- Testes de domínio: filtro e período compatíveis, datas reais, rejeição de futuras/defasadas, limites de taxas no período comparado, desconsidera anomalias de taxas históricas não usadas.
- Jornadas: 24/24 desktop/celular, 7 verificações PostgreSQL reais, runtime sem bypass de RLS, bootstrap preserva configuração.
- Trabalho paralelo d457bce integrado: controles de coleta, radar e sentinela preservados.
- Fonte oficial: https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/
- Sem home equity específico, envio de proposta, consentimento bancário, assinatura ou concessão. Celcoin/FitBank pesquisados e mantidos fora da execução.
