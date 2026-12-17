# Fábrica de software do NossaGuimaraes

## Objetivo e estado

Conduzir melhorias, novos desenvolvimentos e correções da demanda à entrega verificável. O resultado esperado é o fluxo de negócio completo, incluindo as camadas necessárias de dados, regras, API, interface e operação.

Esta primeira etapa fornece modelos de demanda e entrega, além da validação automática do repositório. Ainda não existe um serviço autônomo recebendo issues, acionando modelos e abrindo alterações. Os agentes de negócio de `mod-ia` continuam com sua finalidade própria; não executam manutenção do código da plataforma.

## Execução de cada demanda

1. Registrar resultado, escopo, dependências e critérios de aceite pelos modelos de issue.
2. Ler `ARQUITETURA.md`, a situação do produto e `COORDENACAO-CODEX-CLAUDE.md`. Verificar alterações em andamento antes de editar arquivos compartilhados.
3. Planejar dados, regras, API, interface, permissões e migrações aplicáveis. Dividir trabalhos grandes em entregas funcionais; identificar o escopo completo ainda pendente.
4. Implementar em branch ou checkout isolado com dados fictícios. Preservar as regras de tenant, contratos entre módulos e as licenças permitidas pelo projeto.
5. Executar `pnpm typecheck`, `pnpm test` e `pnpm build`. Acrescentar testes de comportamento e regressão quando necessários ao risco da mudança.
6. Validar o fluxo afetado. Quando houver persistência, conferir leitura após nova sessão/reinício e isolamento; quando houver interface, conferir uso no navegador e estados de erro. Usar integração real de teste quando a demanda depende de serviço externo.
7. Revisar a alteração e registrar evidências, limitações e instruções operacionais no pull request. Falhas de aceite retornam à implementação.
8. Incorporar e publicar conforme a autorização da demanda e as regras do ambiente. Registrar versão entregue, migrações e como reverter.

## O que significa concluído

| Trabalho | Evidência necessária |
| --- | --- |
| Melhoria | Resultado antes/depois demonstrado e fluxos existentes preservados. |
| Novo desenvolvimento | Jornada implementada nas camadas necessárias, dados persistidos quando aplicável, permissões e erros tratados. |
| Correção | Falha reproduzida, causa registrada, cenário original corrigido e efeitos nos fluxos relacionados verificados. |

Um protótipo, resposta simulada ou serviço sem credenciais de teste deve aparecer como parcial ou bloqueado pela dependência indicada. Uma execução de testes aprovada não comprova, sozinha, integração externa, isolamento do banco ou validação visual.

## Validação automática

`.github/workflows/qualidade.yml` instala o lockfile com pnpm, usa Node 22 (compatibilidade da esteira; Docker passa a Node 26 na consolidação) e executa tipos, testes e compilação em pull requests, pushes para main/master e acionamento manual. Não precisa de credenciais de produção.

O workflow só executará no GitHub após o envio dos arquivos. Para impedir integração com falha, configurar uma regra de proteção na branch exigindo o check `Tipos, testes e compilação`; o arquivo de workflow não cria essa regra. Evidências manuais do formulário de PR precisam ser revisadas por quem aceita a entrega.

## Próxima etapa: executor de IA

Avaliar um executor isolado em três demandas delimitadas: uma melhoria, uma nova funcionalidade e uma correção. A conexão deve receber a demanda, criar um checkout, executar o trabalho, chamar a validação e produzir uma proposta revisável. Registrar modelo e versão, tempo, gasto, tentativas, resultado dos critérios e retrabalho.

Definir antes de ativar: provedor, orçamento por demanda, prazo máximo, número de tentativas, repositórios permitidos e credenciais restritas ao ambiente de teste. Quando o limite for atingido, registrar o trabalho e a pendência para retomada. A integração e publicação devem seguir as autorizações concedidas para a demanda.

A escolha de papéis (planejamento, desenvolvimento, revisão e QA) não exige instalar vários frameworks. Adotar orquestração adicional apenas se o piloto demonstrar ganho verificável.

## Histórico: verificação local da primeira etapa — 21/10/2026

Os três arquivos YAML foram analisados sem erro de sintaxe. A execução local das tarefas de tipos, testes e compilação terminou com 20 de 25 tarefas aprovadas, 116 testes passando e compilação da API e do site aprovada.

Pendências encontradas nos pacotes presentes no diretório de trabalho:

- `mod-dados`: comando de teste falha porque não há arquivos de teste.
- `mod-fiscal` e `mod-integracoes`: verificação de tipos não encontra arquivos em `src`; comando de teste também não encontra testes.

Esses pacotes estavam como alterações novas em andamento antes desta etapa e foram preservados. A validação geral permanece reprovada até sua conclusão; não foram adicionadas exceções para esconder as falhas. O GitHub Actions ainda não foi executado remotamente. A execução local usou Node 26 e pnpm 10.29.1 disponíveis na máquina, com repasse da configuração de ambiente pelo Turbo para evitar instalação fora do workspace; o workflow usa Node 22 e a versão de pnpm declarada no projeto.

## Consolidação atual

As pendências históricas de mod-dados, mod-fiscal e mod-integracoes foram resolvidas. A esteira atual completa está em ESTEIRA.md e .github/workflows/ci.yml; o workflow inicial qualidade.yml e seus acionamentos automáticos foram preservados. Os modelos de issue em .github/ISSUE_TEMPLATE continuam disponíveis. A fundação de IA do Claude e o PR de Node foram incorporados à branch de consolidação, mantendo os commits originais. A configuração de credenciais e a revisão humana continuam necessárias; não se declara executor remoto ativo apenas por existir um workflow. Evidência atual em VALIDACAO-AGENTES.md.
