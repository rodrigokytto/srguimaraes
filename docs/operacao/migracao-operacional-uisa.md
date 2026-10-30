# Migração operacional da Gestão de Terceiros

Esta carga recebe a exportação Excel autorizada da Gestão de Terceiros e preserva cada ID de colaborador e vínculo de origem. Não transforma funcionários em leads, não atribui papel de comprador, não inventa contatos e não concede consentimento comercial.

## Preparação

1. Exportar todas as colunas pelo próprio sistema de origem. Preservar o Excel original em armazenamento privado, com hash e permissões restritas. Não incluir arquivos ou linhas pessoais em Git, logs ou prompts.
2. Ler as células sem executar fórmulas, macros ou links externos. Conferir quantidade de linhas, IDs distintos e CPF com dígitos verificadores válidos. CPF deve permanecer texto, inclusive com zero inicial.
3. Preservar os cabeçalhos por posição: há dois campos chamados Empresa na exportação. Não converter cabeçalhos repetidos para um objeto que perca uma das colunas.
4. Usar `prepararColaboradorUisa` para criar a entrada 360 e manter todos os valores originais separados. Datas impossíveis, documento inválido, ID ausente e nome formado somente por código recusam a preparação.

## Persistência

- O cadastro 360 recebe nome, CPF, nascimento e endereço disponíveis, com `sistema=uisa_gt`, empresa operacional explícita e ID da origem. A conciliação desta carga usa somente documento válido; o fluxo normal do CRM continua com suas regras existentes.
- O original de cada linha, incluindo RG, matrícula, empregador, contrato, função e referências de documentos, permanece no armazenamento operacional privado de Integrações, tipo `uisa_cadastro_operacional_v1`, vinculado à pessoa, registro de origem, empresa, linha e hash do arquivo. Não há endpoint genérico para expor esses registros.
- Referências de foto são preservadas como vieram; a carga não baixa imagens nem executa reconhecimento facial. Dados médicos não fazem parte do cadastro 360 ou do grafo.
- Um número de endereço que contenha observação maior que o limite do campo é mantido integralmente no complemento e sinalizado como pendência. O valor original também permanece intacto.
- Repetir a carga atualiza os mesmos IDs de origem e registros operacionais. Não aumenta a quantidade de pessoas ou contratos por simples repetição.

## Simulação e confirmação

`importar-uisa-operacional.ts` aceita `UISA_INPUT`, `UISA_INPUT_SHA256`, `UISA_TENANT`, `UISA_EMPRESA`, `UISA_MODO` e uma referência segura de conexão em `IMPORTACAO_DATABASE_URL`. O padrão é simular, mas a simulação integral exige `UISA_SIMULACAO_LOCAL` e recusa a conexão CloudSQL de produção. A gravação exige confirmação de cobertura e identificador de backup em `UISA_CONFIRMADA` e `UISA_BACKUP`.

Antes de iniciar, confira a origem e o destino no manifesto da operação. O programa valida todo o arquivo antes da gravação, concilia pelo serviço do módulo Pessoas e preserva as linhas pelo repositório de Integrações. Cada cadastro e sua cópia de origem confirmam numa transação curta, com conferência do documento antes do commit. Uma interrupção mantém os registros anteriores e permite retomada idempotente. O lote não retém o lock da aplicação durante toda a execução. Há limites de espera e conferência final: todos os registros devem estar vinculados a pessoas ativas com o mesmo documento, e nenhum consentimento pode ter sido criado por esta origem.

A simulação executa o mesmo caminho numa cópia local privada, com o estado real e o histórico do banco, e desfaz tudo. Os totais antes e depois precisam ser iguais. Na cópia, conferir também uma carga confirmada, a repetição sem duplicidade e a preservação exata dos perfis não relacionados. Para gravar em produção, obtenha backup novo concluído, use o mesmo programa e o mesmo hash de entrada da simulação aprovada e registre a execução. O procedimento privado não exige trocar a revisão ou o tráfego do site.

Ao terminar, confira cobertura, documentos distintos, metadados operacionais, preservação das autorizações existentes e ausência de registros previamente excluídos. Os logs mostram somente contagens e estado. O manifesto do lote fica em `uisa_lote_operacional_v1`.

Os campos básicos aparecem no Cliente360. A cópia operacional integral fica preservada no servidor; esta entrega não adiciona uma tela de RH nem disponibiliza esses campos aos agentes comerciais.
