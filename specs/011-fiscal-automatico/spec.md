# Fiscal automático integrado

## Objetivo
Reaproveitar mod-fiscal, cadastro único de pessoas, portal financeiro, PDFKit e adaptador Focus. Completar seleção cadastral, perfil fiscal, geração a partir de liquidações, caixa de saída persistente, SMTP, arquivos fiscais, documentos PDF adicionais e acompanhamento na tela fiscal.

## Critérios de aceite
- Resolver pessoa/contato no servidor e exigir vínculo com a empresa; não aceitar endereço adulterado do navegador.
- Preservar documentos antigos e armazenar cópia dos dados da emissão.
- Confirmar recibo e criar pendência de e-mail na mesma transação, sem envio externo dentro dela.
- Não enviar rascunho/cancelado. NFS-e exige autorização e arquivos oficiais. Homologação fica identificada no assunto.
- Repetição de liquidação do portal não duplica documento. Vínculo explícito entre cliente do portal e pessoa do cadastro único.
- Automatização de NFS-e é configurável por empresa e exige perfil fiscal e permissão de produção, além dos bloqueios existentes.
- Trabalhadores concorrentes não enviam a mesma tarefa. Abandono durante envio SMTP fica incerto; não repetir silenciosamente.
- Reenvio explícito exige motivo e registra autor; não reemite documento fiscal.
- SMTP exige TLS e credenciais vinculadas à empresa/tenant. Sem infraestrutura, mostrar pendências sem simular sucesso.
- Documentos adicionais são PDFs privados, limitados e verificados; usam o mesmo destinatário e caixa de saída.
- RLS, permissões, testes de domínio/persistência/rotas e verificação visual local.

## Limites
Não configurar credenciais reais, emitir notas reais, enviar e-mails reais, publicar ou alterar infraestrutura nesta etapa. NFS-e municipal Focus continua sendo o provedor; integração direta nacional exige homologação específica e não é presumida. Recibo de saída representa comprovante da empresa pagadora, sem fingir assinatura/quitação dada pelo fornecedor.
