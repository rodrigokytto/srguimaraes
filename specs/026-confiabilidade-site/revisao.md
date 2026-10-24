# Revisão da versão integrada

Base de produção: 4deeb8d, revisão 00097-top, integralmente preservada. Integração 5883354.

O revisor Vertex atingia MAX_TOKENS com o limite de 4096. Ensaio ampliado com 16384 terminou STOP; o validador recusou caracteres não permitidos nas descrições. Nenhum filtro foi removido e nenhum resultado inválido foi publicado.

Achados examinados:
- siteEventos existe no escopo do agendador (servidor.ts, declaração anterior ao uso): falso positivo.
- Falha de robots interromper a coleta: comportamento conservador intencional. Bases oficiais preservadas; ausência não equivale a autorização de acesso.
- SSRF por DNS no WAHA: confirmado. Corrigido nos comandos de pareamento/status e nos envios internos, resolvendo somente IPv4 público e fixando o IP na própria conexão HTTPS, mantendo hostname/SNI e validação TLS. Sem redirecionamento, agente de conexão reutilizável, acesso privado ou metadados. IPv6 não é aceito.
- IPv6 mapeado já era recusado; ampliados os testes de IPs alternativos, reservados, DNS misturado e credenciais em URL.

A correção não ativa canais nem envia mensagens reais. Testes usam apenas destinatários e credenciais fictícios.
