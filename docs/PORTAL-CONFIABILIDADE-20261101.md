# Portal e primeira parcela de confiabilidade

A consolidação preserva 252c2222, incorpora a manutenção do portal de fbe54590 e a primeira parcela de confiabilidade de 81ce7ea9. Não altera migrations, dependências, identidade, segredos ou configuração de produção.

## Resultado esperado

Clientes: corrigir nome/login com revisão; mudança de login revoga sessões. A reativação de acesso desativado gera novo convite e exige ativação. Papel e vínculo cadastral são preservados.

Contratos: corrigir referência, título, datas e texto antes da conferência. Cada alteração preserva a versão anterior. A conferência exige a revisão atual; contratos conferidos não são sobrescritos. O histórico mostra as dez versões anteriores mais recentes e informa o total.

Documentos: corrigir o nome do PDF, retirar do portal e restaurar. O cliente não lista nem baixa documentos retirados; o arquivo original é preservado. Exclusão definitiva e substituição de conteúdo não pertencem a esta parcela.

Formulários: busca e atualização de lista, preservação de dados após falha, bloqueio de submissão simultânea e confirmação para descartar alterações. A prévia de repasse é apenas função determinística testada, sem tela, pagamento ou ativação financeira.

Confiabilidade: validar pertencimento da empresa antes de criar pessoa ou vínculo legado; limitar consultas de PDF e recusas de assinatura por ação, tenant e IP. Os limites são locais à instância, não globais entre réplicas.

## Aceite da publicação

Executar verificações, PostgreSQL descartável com papel restrito e concorrência real, jornadas do portal e regressões da versão integrada. O CI e a revisão consultiva devem corresponder ao SHA exato. Criar imagem rastreável, backup novo na mesma base e candidata sem tráfego; conferir antes de promover a revisão exata por etag. Preservar a revisão anterior para reversão e conferir o domínio principal.

Testes de escrita usam somente instalação descartável com dados fictícios. Em produção compartilhada, conferir leitura e proteções sem criar clientes, contratos ou eventos fictícios. Emulação de celular/tablet não substitui homologação de aparelho físico.

Esta parcela não conclui toda a onda 0, não inclui MFA nem a nova frente fiscal e não habilita provedores comerciais. O PR integrado fica para revisão humana; o agente não aprova nem mescla o próprio PR. Os recibos externos registram execução, limitações, revisão, digest, backup e resultados efetivos.
