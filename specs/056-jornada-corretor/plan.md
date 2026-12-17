# Plano

Implementar na ordem solicitada, com testes antes das regras. Reutilizar Web Crypto, IndexedDB nativo, React e contratos tRPC, sem dependências novas. Migrar roteamento real para data router para proteção de navegação, mantendo protótipo estático. Cofre usa filas de gravação, revisões e migração idempotente; nunca persiste senha/chave/documentos. Documento ajustado serve apenas à leitura, preservando original para arquivo privado. Central usa fila autorizada do CRM e rotas já publicadas, com métricas limitadas aos registros carregados.

## Publicação comprovada em 30/10/2026

Fonte be971d8bdb35ac868172644c9393a20c1b0ed09e, integrando a base ativa de pré-cadastro 6b5dd25827692b2d2b3e46d2d091d75a9db1c630. Cloud Build 63bd918f-c375-441e-bb6f-badd45922f5a aprovado com análise de vulnerabilidades e inventário. Revisão guimaraes-teste-jornada-be971d8b atendendo 100% do tráfego, mantendo configuração e integrações da revisão anterior.

Verificações: 40 tarefas gerais, arquitetura e licenças; 90 jornadas PWA nos cinco formatos; 18 testes gerais de navegação; dois testes de pré-cadastro. A candidata e o domínio principal passaram nos cinco formatos com OCR fictício, cofre cifrado, recuperação offline e proteção de saída. Nenhum cliente ou documento foi gravado na validação de produção. A regressão anterior em PostgreSQL real passou em 122 jornadas, com quatro casos opcionais ignorados. Câmera, GPS e teclado em aparelhos físicos permanecem sujeitos à validação da equipe.
