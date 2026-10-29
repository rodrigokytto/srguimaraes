# Plano

Começar por regressões nos serviços puros, depois contratos tRPC e tela. Armazenar chaveId no JSON do envelope; manter resolução explícita para legados, sem migration. Usar o componente ColetaDocumento e o contrato do SDK no ingresso do dossiê. A ponte CRM usa serviço declarado de Documentos e autorização da mesma empresa/pessoa, sem SQL cruzado. Importações e vinculações são idempotentes. A integração com o modelo permanece explicitamente separada da aprovação e da configuração de orçamento. Documentar bloqueios verificáveis e não promover a candidata anterior se as correções exigirem nova imagem.

## Complemento: certificado enviado pela tela

O commit local 0d1349153a71d50ba53ad8301f6830adccec7d12 foi incorporado preservando a autoria.
Novas gravações do cofre exigem `CERTIFICADO_SEGREDO` com pelo menos 32 caracteres,
independente do painel, e recebem `CERTIFICADO_CHAVE_ID`. Registros antigos sem identificação
continuam legíveis com a chave legada somente para leitura. Na rotação, preservar as chaves
anteriores até a recifragem conferida; não trocar o segredo sem esse procedimento.

A identificação pelo nome do emissor foi substituída pela conferência criptográfica da cadeia,
validade de cada certificado e CA emissora até uma raiz com impressão SHA-256 fixada do ITI.
A lista inicial contempla as raízes documentais v4, v5, v6 e v7 do anexo A do relatório
[WebTrust publicado pelo ITI](https://www.gov.br/iti/pt-br/assuntos/comite-gestor/extratos-de-auditoria/iti-2023-webtrust-for-ca-ar-ma-assinado.pdf).
Raízes novas não cadastradas são recusadas até atualização revisada; raízes SSL/código não entram.
A consulta de revogação não está implementada: a interface informa essa pendência explicitamente.
Nenhum certificado autoassinado ou aceito apenas pelo nome do emissor é confiável em produção.

A situação diferencia metadados registrados de certificado realmente utilizável. Arquivo ou senha
nunca voltam à tela. Não vincular os segredos vazios/de exemplo `casanova-cert-p12` e
`casanova-cert-senha`; conferir referências antes de desativar versões.
