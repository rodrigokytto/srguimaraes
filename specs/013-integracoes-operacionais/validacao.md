# Validação da onda funcional

## Código e CI
A falha anterior de CI e Qualidade era o mesmo cenário do Cliente 360: UUIDs aleatórios decidiam qual evento empatado no tempo era desfeito, enquanto o teste pressupunha desfazer a última união. Fixture agora independente por teste e relógio progressivo; oito execuções isoladas aprovadas. Não foram removidos asserts nem desativados checks.

No código `292e37cd6d2448d5c40565b725cf886717b7c04f`, o GitHub concluiu com sucesso Qualidade (`39837412245`), Segurança (`39837412785`) e os dois jobs de CI (`39837412517`): testes com PostgreSQL, tipos, estilo, arquitetura, Knip, jornadas de navegador e portal com API real, ensaio local de produção e plano de publicação. O reforço posterior do cache legado deve passar novamente antes de promoção.

`pnpm verificar`, build e Knip locais aprovados. Integrações: testes de leitura sem rede, verificação individual forçada, responsabilidade por tenant/empresa, recusas de autorização e diagnóstico sem dados pessoais. Datas BCB: futuro, data impossível e referência com mais de sete dias recusadas. Cache legado: reavaliado durante a leitura, sem escrita nem consulta externa. Cliente 360: lote com empresa fora do catálogo e evento incompatível recusados antes de gravar qualquer registro. Analista: consome somente diagnóstico salvo, sem iniciar verificações de rede.

O PR-Agent falhou por `API_KEY_INVALID` no segredo Gemini. O usuário decidiu adiar a credencial; nenhum segredo foi lido, substituído ou exposto e nenhum check foi desativado para esconder o problema.

## Navegador local
Instância isolada `http://127.0.0.1:3120`, memória e conta fictícia. Nenhum dado fictício em produção.
- Busca IBGE reduziu a lista de dez para uma conexão.
- Responsável “Equipe Teste UX Local” salvo, contador atualizado e valor preservado ao navegar. Feedback acessível confirmado.
- Consulta de resultado ainda inexistente mostrou estado vazio sem testar rede.
- Verificação explícita IBGE retornou 142 municípios no momento observado. Resultado exibiu origem, data e amostra; não transforma essa quantidade em valor fixo do produto.
- Consulta BCB retornou data posterior à data do ambiente; versão corrigida exibiu falha e descartou o valor. A API responder não bastou para considerar a integração validada.
- Cadastro manual fictício na Guimarães com referência estável; depois de salvar, lista de pessoas continuou vazia. Somente após “Rodar unificação” surgiu um perfil com uma origem `cadastro_manual` e orientação de completar dados. Sem consentimento concedido automaticamente.
- Em 390×844, conteúdo e viewport tinham a mesma largura (390px), busca/filtros e ações permaneceram acessíveis. Override de viewport removido ao terminar.

## Publicação
Imagem da primeira onda 292e37c validada no Cloud Build `757a907e-788e-4808-a2ad-6680f57c7fd6`, zero HIGH/CRITICAL corrigíveis sob a política, 81 componentes no SBOM. Candidata `guimaraes-teste-ux292e37c` criada sem tráfego, banco persistente e 14 ferramentas no catálogo, incluindo diagnóstico seguro. Não foi promovida porque o reforço do cache legado foi identificado antes da promoção. A produção continua na revisão validada anterior até os checks da imagem final.

## O que não está sendo declarado concluído
Esta onda conclui os fluxos descritos na especificação 013; não encerra todos os critérios dos demais módulos. Laboratório/receitas da ótica, documentação/responsáveis de obras, fluxos completos atendimento → fiscal/portal, reprocessamento durável do grafo e medição de desempenho permanecem com os critérios abertos da especificação 012. Homologação de banco, WhatsApp, prefeitura e fontes dos outros negócios depende das configurações que o usuário adiou. A ponte Harvey comercial é uma importação/revisão de dados, sem runtime nem campanhas conectados.

## Publicação final confirmada

Código final `1ed9c469a0dccf4f69411024615ae7d6d198f892`. CI `39838581298`, Qualidade `39838581264` e Segurança `39838581965` concluídos com success. Cloud Build `667459d4-ab7b-4ef3-a297-26069ab50df9` aprovado; digest `sha256:ab0c18c17b42af0fd5566da71134fcd32f9bbfdd9ab2fc02b377666da0768779`, zero HIGH/CRITICAL corrigíveis e 81 componentes. Revisão `guimaraes-teste-ux1ed9c46` validada sem tráfego e depois promovida a 100%. Prontidão persistente, 15 módulos e 14 ferramentas conferidos no domínio principal. Comparação das duas revisões confirmou todas as variáveis e referências de segredos iguais, mesma conta de serviço e agendamentos novos desligados. Nenhuma migration adicional. Reversão de aplicação para `guimaraes-teste-prd87b5f99`.

Sessão de produção existente permaneceu válida. Cliente 360 exibiu cadastro guiado e nenhuma pessoa fictícia. Tags paralelas preservadas, inclusive a nova prévia `credito-inteligente` observada durante a publicação; não foi promovida nem integrada sem revisão. Manifesto final: `infra/gcp/producao/liberacao-20261022-ux.json`.

## Conciliação com a publicação paralela e conector regional

A outra frente publicou `fb98d6b2ea8f22ce22abcc2e73ed45941e2ccb43` enquanto o conector regional era preparado. A promoção da versão antiga foi interrompida para preservar a Mesa de Crédito. Merge sem conflitos resultou em `fed9f9f43dd33cfbbf89b864bda92e738a35ab5a`, incluindo os testes de crédito e todas as melhorias desta onda. CI `39843585476`, Qualidade `39843585477` e Segurança `39843585977` aprovados. Verificação, build e Knip locais também aprovados; seis testes dos planos de publicação passaram.

Cloud Build `d6375587-e864-475c-ac3e-bcc0feb95fba` aprovado, imagem `sha256:10c165db9485f1e4c0f810dff8bf76b854c2649bbf0032d1ab24f5d88936fa08`. Teste da imagem confirmou login equipe/cliente, cookie seguro, negação sem sessão, cálculos de crédito e IA/Cliente 360 com runtime restrito. SBOM: 81 componentes; zero HIGH/CRITICAL com correção disponível.

O IBGE falhava por timeout de conexão na região americana. Consulta da região São Paulo retornou 142 municípios em 225 ms no diagnóstico. O serviço permanente `guimaraes-fontes-publicas` aceita somente identidade autenticada e consulta fixa de municípios de MT, sem banco, segredos ou dados de clientes. Requisição sem identidade recebeu 403; autenticada recebeu 200 com 142 registros. Conta dedicada sem papéis de projeto ou chaves de usuário. Não foi necessário ampliar as permissões existentes do chamador. BCB continua direto e conserva a validação temporal.

A candidata `guimaraes-teste-intfed9f9f` foi preparada sem tráfego. Comparação com `guimaraes-teste-cred-fb98d6b` confirmou mesma conta, Cloud SQL e todas as referências de segredos. Única diferença de ambiente: `IBGE_GATEWAY_URL`. O novo script de promoção envia somente tráfego e etag, recusa serviço em reconciliação ou revisão de origem alterada e não força atualização em conflito. Nenhuma migration nova.

### Confirmação no domínio principal
Revisão conjunta `guimaraes-teste-intfed9f9f` recebeu 100% com promoção protegida por etag; serviço Ready e `/saude/pronto` confirmaram persistência. Sessão existente preservada. Consulta IBGE feita pela própria tela retornou 142 municípios e a recarga preservou o resultado de 22/10/2026 às 15:58:08. Houve uma falha transitória inicial HTTP 429 por falta de instância do conector com escala mínima zero; a nova tentativa iniciou a instância e respondeu 200. Não foi criada instância mínima permanente nem escondido o erro. Os dois jobs temporários de diagnóstico foram removidos; o conector privado permanece ativo. Manifesto: `infra/gcp/producao/liberacao-20261022-integrada.json`.
