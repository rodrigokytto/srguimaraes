# Consolidação para main — 01/11/2026

## Problema e resultado

O PR #92 foi incorporado em outra branch de funcionalidade. A revisão em produção é `9a353b2a8bf1229f7bbf74a5700ad4eb8cdc7b33`, enquanto main está em `8a909462a239490527b5929244d9f77685b4d1ae`. Esta consolidação mantém os dois históricos e entrega um único PR para revisão humana contra main. O agente não aprova nem faz merge do próprio PR.

## Preservação da produção

Nos conflitos, prevalecem as correções verificadas da 9a: anúncio atualizado não comprova disponibilidade, números sem preenchimento permanecem vazios e ofertas externas não se tornam imóveis próprios. `bootstrap.ts`, `demo.ts`, `Detalhe.tsx` e `EditarImovel.tsx` mantêm o conteúdo exato da 9a. Nenhuma migration aplicada, dependência ou configuração de execução da aplicação é alterada.

A consolidação não requer nova revisão Cloud Run se o código executado pela aplicação permanecer idêntico. A revisão `guimaraes-teste-analise-9a353b2a` permanece servindo o domínio principal. Qualquer mudança posterior na aplicação exige novamente o roteiro de backup, candidata, validação e promoção exata. O workflow legado de deploy fica protegido por adesão explícita adicional e não deve ser habilitado para o serviço principal: ainda descreve região e promoção antigas. Nenhuma variável de habilitação foi criada nesta entrega.

## Coleta de mercado

A agenda diária já gerenciada pelo GCP continua sendo a principal. O script Python herdado de main deixa de usar um intermediário pago, dependências avulsas e gravação direta no acervo em Git. Agora ele valida um plano por padrão, sem rede e sem gravar arquivos. Com `--executar`, credencial do agendador e fonte cadastrada, solicita a coleta ao servidor existente. Habilitação de fontes, limites, bloqueios e idempotência continuam na Central de Integrações.

O cliente só aceita os domínios HTTPS próprios; recusa redirecionamentos para não repassar credenciais. Falhas HTTP não viram coleta vazia nem expõem o corpo da resposta. A saída informa o estado recebido e a última contagem, sem afirmar que uma execução nova aconteceu.

O workflow opcional do GitHub tem somente leitura do repositório e fica desligado sem `MERCADO_COLETA_GITHUB_HABILITADA=true`. Exige fonte, endereço próprio e credencial específica do agendador. Não configura esses valores, não transfere segredos e não escreve commits em main. Antes de habilitar, o responsável deve avaliar duplicidade com a agenda do GCP. Testes desta entrega usam transporte simulado; nenhuma coleta real é disparada.

## Importação de histórico cadastral

A CLI do importador CSV fornece somente uma prévia sem gravação. Para persistir, o sistema chamador precisa injetar um `ServicoCliente360` já autorizado para o tenant e a empresa; UUID válido não substitui autorização. Esta entrega não cria um novo endpoint de carga ou uma conexão direta com o banco.

O parser trata UTF-8/BOM, vírgula ou ponto e vírgula, aspas escapadas e células multilinha. Rejeita colunas desconhecidas, contexto no CSV, identidade ausente, nome apenas numérico, documentos e contatos inválidos, datas impossíveis e IDs repetidos. Limites: arquivo de 10 MB e até 10.000 registros. O lote inteiro é validado antes da primeira gravação.

Um ID externo informado é preservado; na ausência dele, um documento válido produz um identificador estável. Esse hash técnico não significa anonimização ou consentimento. Repetir uma carga mantém contatos e histórico existentes por padrão. A opção explícita `atualizarExistentes` permite substituir o registro da mesma fonte; exige revisão prévia do operador. Não são criados automaticamente consentimentos, vínculos de comprador, leads ou contatos verificados.

Erros informam linha e código, sem nomes, documentos ou mensagens internas. Falhas durante gravação podem resultar em carga parcial, identificada como tal; o procedimento é corrigir a causa e repetir usando os mesmos IDs. Não se promete uma transação atômica de todo o lote. Os testes usam somente pessoas fictícias em memória e não importam arquivos de clientes.

## Critérios de aceite

- Históricos de main e da produção preservados, com comparação explícita do código executado.
- Testes CSV de aspas/multilinha, repetição, isolamento e erros sem dados pessoais.
- Testes do cliente de coleta sem rede, sem gravação e sem vazamento de credenciais.
- Tipos, testes da plataforma, arquitetura, licenças, código morto e CI remoto mantidos.
- Produção conferida somente por leitura; nenhuma alteração de banco, tráfego, IAM ou agendador nesta consolidação.
- PR único para main com evidências e revisão humana antes do merge.
