# Jornada completa do corretor em três etapas

## 1 Confiabilidade

Armazenamento estruturado assíncrono com cifragem AES-GCM/PBKDF2, senha apenas na memória, migração dos rascunhos anteriores sem decifrar. Múltiplos rascunhos por contexto, revisão local otimista para conflitos entre abas, exclusão confirmada, proteção de formulários alterados e salvamento automático ativado explicitamente. A recuperação mantém vínculo de usuário/contexto/versão e exige conferência de consentimentos. Nenhum documento ou dado bancário estruturado entra no cofre. Estado local não deve ser apresentado como gravação no CRM.

## 2 Agilidade de campo

Preenchimento orientado por etapas como opção persistente do aparelho, revisão completa antes de gravar. Ferramentas locais para girar/recortar fotos preservando o original e a localização real registrada; suporte a conjunto limitado de páginas na leitura sem misturar clientes. Câmera/importação continuam exigindo localização conforme contrato existente. Testes Chromium e WebKit; validação física permanece requisito de operação.

## 3 Resultado comercial

Central de campo com ações e prazos, filtros de agenda, oportunidades com motivos já calculados pelo CRM e indicadores com escopo explícito. Reutilizar regras e permissões existentes, sem envio de mensagens ou ativação fictícia de integrações. Não extrapolar uma lista parcial para o total do negócio, nem tratar tarefas agendadas como visitas confirmadas.

## Aceite

Troca de aba, desconexão, recuperação após reabertura, conflitos e rascunhos simultâneos não sobrescrevem silenciosamente dados. Atendimentos não gravados permanecem localmente cifrados. Campos pendentes e erros continuam revisáveis. Testes de formulários, OCR real, câmera/GPS e agenda cobrem iPad/iPhone e Android. Publicação com verificação da base ativa, sem perder entregas concorrentes.
