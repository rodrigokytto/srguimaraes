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
- Cadastro manual fictício na Casa Nova com referência estável; depois de salvar, lista de pessoas continuou vazia. Somente após “Rodar unificação” surgiu um perfil com uma origem `cadastro_manual` e orientação de completar dados. Sem consentimento concedido automaticamente.
- Em 390×844, conteúdo e viewport tinham a mesma largura (390px), busca/filtros e ações permaneceram acessíveis. Override de viewport removido ao terminar.

## Publicação
Imagem da primeira onda 292e37c validada no Cloud Build `757a907e-788e-4808-a2ad-6680f57c7fd6`, zero HIGH/CRITICAL corrigíveis sob a política, 81 componentes no SBOM. Candidata `casanova-teste-ux292e37c` criada sem tráfego, banco persistente e 14 ferramentas no catálogo, incluindo diagnóstico seguro. Não foi promovida porque o reforço do cache legado foi identificado antes da promoção. A produção continua na revisão validada anterior até os checks da imagem final.

## O que não está sendo declarado concluído
Esta onda conclui os fluxos descritos na especificação 013; não encerra todos os critérios dos demais módulos. Laboratório/receitas da ótica, documentação/responsáveis de obras, fluxos completos atendimento → fiscal/portal, reprocessamento durável do grafo e medição de desempenho permanecem com os critérios abertos da especificação 012. Homologação de banco, WhatsApp, prefeitura e fontes dos outros negócios depende das configurações que o usuário adiou. A ponte Harvey comercial é uma importação/revisão de dados, sem runtime nem campanhas conectados.

## Publicação final confirmada

Código final `1ed9c469a0dccf4f69411024615ae7d6d198f892`. CI `39838581298`, Qualidade `39838581264` e Segurança `39838581965` concluídos com success. Cloud Build `667459d4-ab7b-4ef3-a297-26069ab50df9` aprovado; digest `sha256:ab0c18c17b42af0fd5566da71134fcd32f9bbfdd9ab2fc02b377666da0768779`, zero HIGH/CRITICAL corrigíveis e 81 componentes. Revisão `casanova-teste-ux1ed9c46` validada sem tráfego e depois promovida a 100%. Prontidão persistente, 15 módulos e 14 ferramentas conferidos no domínio principal. Comparação das duas revisões confirmou todas as variáveis e referências de segredos iguais, mesma conta de serviço e agendamentos novos desligados. Nenhuma migration adicional. Reversão de aplicação para `casanova-teste-prd87b5f99`.

Sessão de produção existente permaneceu válida. Cliente 360 exibiu cadastro guiado e nenhuma pessoa fictícia. Tags paralelas preservadas, inclusive a nova prévia `credito-inteligente` observada durante a publicação; não foi promovida nem integrada sem revisão. Manifesto final: `infra/gcp/producao/liberacao-20261022-ux.json`.
