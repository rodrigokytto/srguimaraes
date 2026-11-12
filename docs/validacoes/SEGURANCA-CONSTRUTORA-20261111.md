# Correções de segurança da construtora — 11/11/2026

Base examinada: ebf5ea3a. A aprovação facial simulada já estava bloqueada pelo PR #180. Essa proteção é preservada.

WebAuthn: rejeita credencial desconhecida/sem chave, usuário diferente, tenant diferente, origem diferente, rpIdHash incorreto, desafio expirado/reutilizado, ausência de presença/verificação do usuário, contador repetido e assinatura inválida. Registro exige chave ES256 e não sobrescreve credenciais. O cadastro atual ainda recebe chave SPKI sem cerimônia completa de atestação: continua inacessível na operação real. Não habilitar aprovação facial com este helper. Passkey pode usar PIN; não comprova uso de biometria facial. Uma futura aprovação exige prova vinculada à empresa, ao pedido, à sua versão e ao usuário autorizado.

Upload: remove HMAC e chave de fallback. SDK oficial @google-cloud/storage usa credenciais de execução (ADC) e assinatura V4. CONSTRUTORA_UPLOAD_BUCKET é obrigatório; sem bucket ou IAM de assinatura retorna falha. Não gravar credenciais na configuração. Objetos ficam em quarentena por tenant/UUID, URL dura 15 minutos, Content-Type e Content-Length são assinados. O PUT deve levar x-goog-if-generation-match: 0. Não existe URL pública de leitura.

A rota antiga continua exclusiva de demonstração. Antes de habilitar upload direto real, validar assinatura IAM e transferência em candidata, CORS, download privado, inspeção antivírus, confirmação de metadados/tamanho/hash, autorização de projeto e limpeza de uploads abandonados. Não reutilizar uma URL de quarentena como documento aprovado. O fluxo atual de anexos do fornecedor permanece independente.

Fontes técnicas:
- https://www.w3.org/TR/webauthn-3/#sctn-verifying-assertion
- https://docs.cloud.google.com/storage/docs/access-control/signing-urls-with-helpers

Testes novos reproduziram seis falhas antes da alteração; após a correção, os 30 testes direcionados de segurança, suprimentos e permissões passaram. Os resultados completos constam no PR.

## Consolidação com a auditoria #184

Preservados os indicadores GCP observados e as restrições de evidências demonstrativas. O guard genérico `procedimentoDemonstracao` também aceita repositório PostgreSQL; por isso gerar/verificar WebAuthn e gerar URL de upload passam pelo guard estrito `procedimentoEvidenciaDemonstrativa`. Teste com repositório declarado PostgreSQL e exemplo=true reproduziu a liberação indevida antes da correção e passou após o bloqueio. O upload privado existente de fornecedores não foi alterado.

## Consolidação c249bf12

O emissor de timestamp local não comprova cadeia ICP ou ACT. Emissão e verificação experimentais ficam limitadas aos testes; o helper usado pelos serviços sempre retorna sem assinatura/carimbo ICP e sem validação criptográfica oficial. A rota nova de verificação também exige demonstração explícita em memória. O módulo Documentos oficial permanece independente. O painel retorna apenas observações do processo, sem percentuais ou saúde inventados; sondagens experimentais não são usadas pelo resumo operacional.

## Consolidação com o PR #185 e a Onda 17

O PR #185 substitui o emissor local experimental por verificação de token externo com confiança explicitamente configurada no servidor, limites de entrada e timeout. A rota permanece no guard estrito de demonstração; registro interno de horário continua sem selo ICP. Sequências e persistência de compras do #185 preservadas. SDK GCS, tenant e quatro guardas de evidência do #183 preservados. O diagnóstico GCP simplificado não promete sondagem externa.

A Onda 17 mantém tour público e QR, mas sem estimativa de concorrência inventada. Novos dossiês iniciam com campos vazios e documentos pendentes; dados existentes são preservados. Removidos upload apenas de metadados e impressão integral do editor; anexos seguem por Documentos. Checklist não declara aptidão jurídica. Grades adaptativas corrigem interação no celular; o teste do editor cobre ausência de dados fictícios, bloqueio de falsa marcação de anexo e preservação de vídeos.
