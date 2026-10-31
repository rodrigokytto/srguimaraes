# NossaCasa — implantação em fases

Data: 31/10/2026. Responsável pela aprovação de produção: Rodrigo Gonçalves.

## Base e isolamento

A fase 1 parte de `3ffad2e48131c3b41e94ffb90b63e580e0bdf885`, head observado do PR #87, que documenta a publicação de `7f4dfd0b9f2859a8d186e684debe97903608b206`. A branch `codex/nossacasa-fase1-busca-confiavel-20261031` preserva essa ancestralidade. O PR desta fase deve apontar inicialmente para `codex/liberacao-cadastros-mapa-20261031`, para que a revisão contenha apenas o incremento. Antes da integração final, confirmar a resolução do PR #87 e atualizar a base sem sobrescrever entregas paralelas.

O workflow de deploy observado dispara por push em main ou execução manual. Não fazer merge em main como se fosse apenas uma alteração documental: isso pode publicar a aplicação.

## Fases e condições de avanço

| Fase | Escopo | Condição de avanço |
| --- | --- | --- |
| 0 — Fonte | Identificar revisão publicada, recuperar fonte e comparar entregas paralelas. | Base identificada; alterações isoladas; revisão do diff. |
| 1 — Busca | Invalidar interpretação ao editar, distinguir resultado textual e prévia, rotular ação acessível e preservar funcionamento dos filtros. | Regressões, build, tipos, testes, arquitetura, licenças e CI aprovados; revisão humana; autorização específica antes de produção. |
| 2 — Dados | Conciliar área e características, explicitar custos desconhecidos, validar bairro e unidades, priorizar anomalias do catálogo. | Fonte e estado por campo; conflitos preservados para revisão; nenhum ajuste cadastral inferido automaticamente. |
| 3 — Indicadores | Aplicar política versionada de amostra, origem, recorte, data e status; separar usados no cálculo de referências adicionais. | Baixa amostra sem sugestão acionável; vendido fora da oferta ativa; bairro/cidade explícitos; testes nos limiares e isolamento entre empresas. |
| 4 — Jornada e território | Mobile, acessibilidade, mapa com precisão declarada e fallback, integrações autorizadas. | Testes reproduzíveis, dados geográficos e licenças verificados, erro de mapa sem bloquear lista. |

Cada fase é uma candidata independente. Uma fase incompleta não autoriza a seguinte em produção.

## Incremento da fase 1

- A resposta de interpretação fica associada ao texto que a originou.
- Editar limpa imediatamente a prévia; o descarte de respostas atrasadas continua ativo.
- A listagem com parâmetro `texto` identifica sua contagem como busca textual.
- Chips e contagem interpretados são rotulados como prévia. O botão informa a ação “Aplicar filtros”, inclusive em seu nome acessível.
- A interface esclarece que aplicar a interpretação substitui a busca atual.
- O formulário usa o elemento semântico de busca; finalidade usa botões com estado pressionado; fechar o fundo dos filtros também pode ser acionado pelo teclado.
- Filtros derivados da URL são estabilizados para manter o efeito de registro ligado à consulta, sem executar novamente por simples renderização.
- Formatação e imports dos arquivos tocados seguem Biome.

O algoritmo de interpretação, preços, imóveis, autenticação, contratos, banco, integrações e rotinas de coleta não são alterados nesta fase. A prévia e a busca textual continuam sendo consultas diferentes, agora identificadas. A possível duplicidade de eventos entre formulário e página e a preservação seletiva de filtros ao interpretar continuam como itens para uma evolução específica; não estão resolvidas por esta entrega.

## Validação e limites

Dois testes falharam antes da correção: ausência do rótulo textual e permanência da prévia antiga após edição.

A regressão usa a aplicação compilada e a API local com dados de demonstração em memória. As respostas de interpretação são controladas para reproduzir atraso, falha e baixa/nenhuma contagem. Não foram usados dados de produção nem enviados contatos.

- Seis cenários novos: identificação/aplicação/voltar; edição durante espera; resposta fora de ordem; falha do interpretador; zero resultados; finalidade e fechamento de filtros pelo teclado.
- Cinco cenários públicos existentes: home, listagem, detalhe, assistente e favoritos/comparação.
- Execução em desktop, Pixel 7 e viewport de iPhone: 33 casos; estado final do Playwright “passed”, sem falhas.
- Compilação do site e da API aprovada.
- `pnpm verificar` aprovado: 40 tarefas concluídas; arquitetura sem violações em 907 módulos/3.115 dependências; licenças conferidas em 20 workspaces.
- Biome nos três arquivos e `git diff --check` aprovados.
- Inspeção visual em 1280×1000 e 390×844, sem rolagem horizontal. O banner de privacidade continua ocupando espaço relevante no celular; sua revisão pertence à fase 4.

O download do Chromium fixado pelo Playwright falhou neste executor. A execução local utilizou Chromium 133.0.6943.0, obtido separadamente para testes, sem alterar package.json ou lockfile do produto. O viewport de iPhone rodou em Chromium: não comprova Safari/WebKit nem aparelho físico. Repetir no navegador fixado do CI e em Safari antes da liberação móvel.

O executor também exige uma adaptação local para consulta de interfaces de rede pelo logger, mantida fora do repositório e do aplicativo. O modelo de OCR foi recuperado da origem indicada no projeto e conferido pelo SHA-256 exigido. Os arquivos de fonte recuperados foram conferidos contra os hashes Git; a reconstrução local não substitui o histórico remoto.

Os testes condicionados a PostgreSQL real não foram habilitados nesta rodada. Não há mudança de banco ou RLS nesta fase. O resultado final de `pnpm verificar` e os checks remotos devem constar no PR; não substituir pendência por marcação de aprovação.

## Publicação segura e reversão

1. Revisar o diff desta fase e a base vigente. Conferir checks do commit exato e teste no navegador fixado.
2. Registrar revisão/digest atualmente servidos e plano de retorno; manter configuração, segredos e permissões.
3. Apresentar a candidata e as evidências a Rodrigo. Obter autorização específica antes de executar deploy ou merge que acione deploy.
4. Preparar imagem identificada pelo commit; validar a candidata sem tráfego público antes da promoção. A operação no ambiente de produção também depende da autorização do passo anterior.
5. Conferir home, busca textual, interpretação, filtros, ficha e login, sem enviar leads nem alterar registros de negócio.
6. Promover a revisão exata conforme a estratégia aprovada; observar erros de interface, API e comportamento da busca. Qualquer regressão crítica suspende a promoção.
7. Em falha, retornar o tráfego à revisão/digest registrados, validar os mesmos fluxos e registrar o incidente. Não reverter banco: esta fase não possui migração.

Nenhum merge, deploy, alteração de tráfego, importação, aprovação de preço ou envio externo foi realizado por esta entrega.
