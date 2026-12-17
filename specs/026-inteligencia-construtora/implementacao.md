# Primeira vertical funcional — 24/10/2026

## O que entrou

- Rota privada `/plataforma/construtora/inteligencia`, acessível a partir da tela da construtora.
- Uma consulta autenticada e filtro por cidade para oito municípios de MT.
- Portfólio próprio projetado por lista branca: código, município/bairro, status, área e datas; sem comprador, cliente, responsável ou endereço exato.
- Serviço declarado `leiloes.inteligenciaConstrutora`, resolvendo empresa do site no servidor, sem ler tabelas de outro módulo. Consome a última coleta regional já disponível e SINAPI do cache local, sem buscar a internet na abertura da tela.
- Segundo grafo territorial em SVG, carregado sob demanda, com cidades, obras e empreendimentos/nomes empresariais atribuídos pelas fontes. Identidade empresarial não é conciliada por nome; nós ficam ligados ao registro de origem.
- Grafo limitado a 200 nós e tabela de empreendimentos paginada em 25 linhas; filtro territorial em todas as projeções.
- Histórico anual somente de conclusões e entregas próprias com datas válidas não futuras. Não produz série de entregas da cidade a partir de contratos MCMV.
- Referências MCMV e custo SINAPI disponíveis, com natureza, origem, período e limites explícitos. Falha regional é distinguida de ausência de coleta.
- Fila de estudos com regras determinísticas e próximos passos internos. Uma relação na mesma cidade não é alegação de concorrência direta.
- Ferramenta `construtora_inteligencia_territorial` com permissão `construtora.ler`, somente leitura e sem execução comercial.

## Limites da versão

Sem mapa geográfico, novos coletores, armazenamento de afirmações, consulta documental GraphRAG nova, alertas externos ou cenários financeiros novos. Sem histórico municipal de alvarás/habite-se e sem transações verificadas por bairro. Sem estimativa de vendas, liquidez ou participação municipal. Portfólio usa o cadastro existente; importação externa completa continua uma tarefa futura. Não há banco, IAM ou migration alterados.

A API compõe a consulta regional pelo serviço registrado. Instalação que usar a configuração `mercado` declara a dependência de `leiloes`; instalações modulares sem essa configuração conservam o funcionamento da construtora e mostram cobertura ausente.

## Homologação

Os testes usam dados fictícios e ambiente local; não coletam dados de clientes nem apontam para produção.

| Verificação | Resultado final |
|---|---|
| `pnpm verificar` | Aprovado: 40 tarefas; 872 testes aprovados nas saídas da suíte; oito testes de integração desativados sem sua configuração explícita |
| Arquitetura | Sem violações: 519 módulos e 1.786 dependências analisadas |
| Licenças | Conferidas em 20 workspaces; nenhuma dependência adicionada |
| Biome nos 13 arquivos de código/teste alterados | Aprovado, sem correções pendentes |
| Playwright dedicado da nova tela | 2 aprovados: computador e celular |
| `pnpm test:prd` | Aprovado: 48 jornadas de navegador e quatro cenários preexistentes desativados |
| Simulação de produção | PostgreSQL real temporário, papel runtime restrito, estrutura da imagem e bootstrap preservados |
| Revisão visual | Capturas computador/celular conferidas, sem alargamento da página ou erros de execução no teste dedicado |

Falhas intermediárias corrigidas: fixture de tenant usava texto em vez de UUID; parâmetro adicional precisava ser rejeitado por schema estrito; rótulo do seletor de cidade incluía texto das opções e foi separado do campo. A primeira execução geral sob sandbox falhou por bloqueio de porta localhost no teste ClamAV; a execução local autorizada posterior passou integralmente.

Novos testes de domínio/contrato: oito projeções/semânticas, três de permissão/isolamento/ferramenta e um da ponte regional, incluindo isolamento entre sites/empresas no mesmo tenant e leitura sem coleta.

Saída final da simulação:

```json
{"ok":true,"postgresReal":true,"runtimeRestrito":true,"imagemEstruturaValidada":true,"bootstrapPreservaConfiguracao":true,"modo":"production","portalDesktopCelular":true,"em":"2026-10-24T18:17:29.706Z"}
```

Os quatro skips de navegador são os cenários existentes de dossiê de crédito e Cliente 360 em cada tamanho; não foram criados nem ampliados por esta mudança. Aprovação remota deve ser conferida no PR após o push; não é presumida a partir do resultado local. Não houve merge ou deploy.


## Publicação da primeira vertical — 24/10/2026

Esta vertical foi integrada ao PR37 com suprimentos e o commit já em produção f961c493022a. Revisão guimaraes-teste-00112-gap, 100% do tráfego; backup e digest no manifesto infra/gcp/producao/liberacao-construtora-20261024.json. Grafo com 22 empreendimentos observados na conferência; nenhum portfólio próprio foi inventado. Nomes extensos e rótulos acessíveis mantidos dentro da tabela rolável no celular. O escopo completo futuro e as lacunas de fontes permanecem explícitos em tasks.md. Conferência visual privada do principal concluída com a sessão da equipe, sem erros.
