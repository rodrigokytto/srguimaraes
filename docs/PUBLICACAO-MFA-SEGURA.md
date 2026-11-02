# Publicação do segundo fator sem caminhos antigos

O teste local com usuários fictícios confirmou que DD3 permite autenticação por senha de uma conta que já ativou MFA na implementação nova. Um token atual emitido por esse leitor antigo também é aceito pelo serviço novo. Portanto, o corte precisa abranger todos os endereços públicos do mesmo serviço/banco.

## Sequência obrigatória

1. Conferir fonte, CI, imagem imutável, SBOM, varredura e backup novo. Inventariar todas as tags/revisões, seus timeouts e consumidores Scheduler/Workflows, sem iniciar os contêineres antigos.
2. Preparar a contingência com proteção `segundo-fator-falha-fechada-v1`, tag `retorno-mfa`, sem tráfego. Preservar identidade, configuração, segredos, banco e dados. Conferir candidata.
3. Usar `scripts/rotear-revisoes-compativeis.mjs` com inventário exato. Primeiro simular, depois validar na API, então executar. O PATCH muda somente `traffic`, exige etag e não força atualização concorrente. Todos os nomes de tags continuam existindo, mas deixam de representar código histórico: passam a apontar para a contingência protegida. Nenhuma imagem/revisão é apagada.
4. Aguardar a reconciliação e o maior timeout das revisões retiradas. Neste inventário o máximo é 900 segundos. Requisições já iniciadas podem continuar após o corte. Só depois dessa drenagem é permitido expor a candidata com configuração de MFA.
5. Preparar a candidata completa `acesso-mfa` a 0%. Validar leitura autenticada e telas em computador, celular e tablets. Ativação e recuperação positivas são testadas com repositório fictício local/CI; não cadastrar MFA em conta real do operador.
6. Promover a revisão exata, redirecionando todos os aliases para ela, incluindo `retorno-mfa`. A imagem de contingência continua preservada, mas sem nenhuma rota pública: ela não implementa o novo bloqueio persistente de tentativas das contas sem MFA. Conferir domínio principal, aliases, dados, agendamentos e erros; registrar revisão, digest, backup e resultado dos testes.
7. Em reversão, conferir a imagem imutável e a condição Ready da contingência isolada e usar o mesmo script para direcionar **todos** os aliases à contingência, incluindo `acesso-mfa`. Não devolver tráfego à DD3 ou anterior: elas não interpretam a proteção. Contas protegidas não fazem novo login nessa contingência; sessões ainda válidas seguem sujeitas à versão do usuário.

O arquivo de plano contém somente nomes de revisão, digest, marcadores e mapa de tags; não contém tokens, senhas ou valores de segredos. O comando lê a credencial temporária em memória. O modo padrão não grava; `--validar-api` envia `validateOnly=true`; `--executar` solicita a alteração. Conferir o término real da operação antes de registrar publicação concluída.

Referências: [migração de tráfego e requisições em andamento](https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration), [PATCH com updateMask e validateOnly](https://docs.cloud.google.com/run/docs/reference/rest/v2/projects.locations.services/patch).

A aplicação é publicada pelo digest e pelo commit de código validado. Esta correção é do operador de roteamento e não altera os arquivos incluídos na imagem. O recibo deve identificar separadamente fonte da aplicação e fonte do roteiro operacional, seus testes e validação da API. Não contar CI pendente do roteiro como aprovação.

Nas parcelas seguintes, `tagRetorno` e `protecaoRetorno` permitem indicar uma revisão completa compatível com os controles novos (por exemplo MFA mais validação de empresa). O retorno deve preservar todos os controles da primária; não reutilizar uma contingência que os ignore. A aplicação primária e a opção de retorno são validadas separadamente. Todos os aliases continuam na primária durante funcionamento normal.
