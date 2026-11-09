# Antivírus privado para Documentos

A Central de Documentos deve verificar cada upload por um scanner do próprio projeto antes de permitir aprovação para uso decisivo. A equipe precisa reverificar arquivos pendentes por versão e hash. A aprovação de conteúdo e identidade continua humana.

- O scanner recebe somente os bytes do arquivo, até 8 MiB, pelo Cloud Run com IAM obrigatório. A plataforma envia um ID token para a origem do scanner.
- Cada resultado retorna o SHA-256 dos bytes examinados. A aplicação exige correspondência e valida os campos da resposta antes de aceitar o veredito.
- Uma base com mais de 48 horas, erro, saturação, formato de resposta inválido ou detecção de exame incompleto mantém o arquivo pendente de verificação.
- Arquivo detectado segue o fluxo de recusa. A reverificação do acervo registra a decisão e impede acesso normal ao objeto em quarentena.
- O módulo preserva o adaptador TCP para instalações existentes. CLAMAV_URL seleciona o scanner privado nesta implantação.
- A configuração em produção exige os dois PRs revisados e mesclados. A reverificação de domínio e interface está no PR #134. Convites, SMTP e consulta CNPJ pertencem a outras entregas.

Aceite inclui contêiner real com amostra limpa e EICAR, recusa de chamada anônima, prova de identidade da plataforma, acervo fictício pendente, isolamento, 8 MiB, base vencida, rollback e conferência do domínio principal.
