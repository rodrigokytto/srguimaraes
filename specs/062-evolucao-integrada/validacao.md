# Validação — evolução integrada

## Ensaios locais

- `pnpm verificar`: execução de referência 4 aprovada (40 tarefas, arquitetura 931 módulos/3.184 dependências, licenças em 20 workspaces). Conferências finais após correções e integração PR90 também aprovadas.
- PWA completo: **175 aprovados**, cinco formatos Android/iOS/iPad, 4,8 minutos. O ensaio anterior revelou nome acessível variável do módulo por causa do contador de avisos; teste corrigido sem retirar validações de navegação e saída protegida.
- Seleção privada/origem: **10 aprovados** após acrescentar ensaio negativo de troca de segredo na mesma aba. Antes da correção, a seleção anterior permanecia renderizada; agora é limpa antes da nova consulta. Validade, revogação, preferência e ausência de informações pessoais conferidas.
- PostgreSQL real local: **142 aprovados, 8 não aplicáveis**, runtime restrito sem DDL, imagem estruturada como produção, bootstrap idempotente. Dados exclusivamente sintéticos.
- Carregamento nativo: incompatibilidade de propriedade no parâmetro do construtor reproduzida e corrigida; importação com `node --experimental-strip-types` aprovada.
- Tipo público de seleção necessário para declaração do módulo restaurado; avisos de exports do Knip não representam permissão para retirar contratos públicos necessários.
- Knip obrigatório na cópia limpa: aprovado. Arquivos duplicados não versionados de outra entrega preservados no checkout de trabalho.
- Diagnóstico: **35 aprovados, 1 não aplicável**. Busca/ficha pública após PR90: **39 aprovados, 1 não aplicável**. Mapas/seleção/origem após PR90: **20 aprovados**.
- Origem PR90 `791a29f` integrada com ancestralidade; preserva PR89 e consolidação anterior, separação de ofertas externas, disponibilidade e medidas vazias.
- Cenários: teste negativo reproduziu resultado antigo após mudar premissa. A tela agora limpa o resultado e ignora respostas atrasadas. Jornada adicional nos cinco formatos registrada na pasta da entrega.
- CI da fonte final e candidata: pendentes; não considerados aprovados antecipadamente.

## Publicação

PR incremental: https://github.com/rrodrigogon-byte/Imob_facil/pull/92. Sem aprovação ou merge pelo agente.

A promoção desta entrega ainda não foi realizada neste registro. Exige encerramento da publicação PR89, conferência da revisão ativa, CI aprovado, backup, candidata sem tráfego, leitura autenticada e validação visual. Nenhum cliente/documento/contrato fictício será criado no banco real.

A matriz `cobertura.md` mantém explícitas dependências físicas, externas e funcionalidades ainda pendentes. Simulação automatizada não certifica câmera/GPS de aparelho físico e preferência por novidades não ativa envio externo.

## Consolidação da publicação paralela de 31/10/2026

A conferência final bloqueou a promoção ao detectar `guimaraes-teste-confiabilidade-5256eaf` no lugar da origem esperada. Nenhum tráfego foi sobrescrito. O histórico completo `5256eafed489fcf5e642c2ca837bf5dae70f6fc1` foi recuperado de bundle verificado e unido à evolução `a3312e0`, preservando ambos os pais.

A união incorpora a conciliação de estoque em Hoje/Site, períodos explícitos, distinção de preço pedido e venda concluída, base de área e tratamento de ausências. Nenhuma migração ou dependência nova. Exige nova imagem, backup, candidata, CI e conferência no domínio principal; as evidências anteriores permanecem em `entregas/liberacao-evolucao-20261031`, com a promoção registrada como bloqueada. O recibo consolidado fica em `entregas/liberacao-evolucao-consolidada-20261031`.

Uma segunda publicação paralela foi identificada como `guimaraes-teste-dados-bbad7be`, fonte `bbad7be8abdaf8d81cb357086d85fd4be68da665`. Seu bundle completo também foi verificado e o histórico unido sem conflitos à consolidação. Preservam-se as referências SINAPI MT e o histórico comercial observado/contextualizado; não representam preço efetivo de compra nem confirmação automática de oportunidade. A coordenação da terceira frente é necessária antes de qualquer promoção. Evidências finais em `entregas/liberacao-final-20261031`; as rodadas anteriores continuam preservadas.

## Estabilidade sob abertura paralela de consultas

A candidata real exibiu timeout de aquisição de conexão em uma abertura do Mercado no Android. O teto de conexões foi preservado; o tempo de espera operacional passou de 5 para 15 segundos, com limites explícitos entre 1 e 30 segundos no conector. Um ensaio PostgreSQL isolado retém a única conexão por 5,5 segundos: falha antes da correção e deve passar após ela sem criar uma segunda conexão. A liberação exige repetição integral e conferência real da tela, sem mascarar a falha com simples recarga no teste. Os cinco erros HTTP500 do primeiro pico de inicialização foram preservados para diagnóstico; exige-se janela limpa após a nova candidata.

A espera de 15 segundos sozinha não aprovou a tela real. A saúde das fontes abriu transações paralelas por coletor; passou a obter todos os estados em uma única transação e consumir esse lote na leitura do radar, sem alterar a regra de habilitação nem executar coleta. Testes verificam fonte pendente, padrão, configuração explícita, isolamento por empresa/tenant e ausência de chamadas individuais no diagnóstico de 40 fontes. A candidata anterior permanece não promovida; só a repetição real completa valida esta otimização.

O lote real de nove leituras ainda detectou esperas após agrupar estados. Estatísticas agregadas mostraram conexões ociosas dentro de transação enquanto o processo aguardava; a inspeção revelou duas análises quadráticas descartadas na própria abertura: configuração dos coletores e captura recente. Com 2.699 referências, essas leituras passam a usar execuções/metadados e anúncios ativos deduplicados, sem recalcular comparáveis. A análise e os critérios dos alertas não foram alterados. Testes bloqueiam chamadas de análise nesses fluxos e conferem catálogo, histórico e isolamento. A publicação continua bloqueada até o lote e as telas reais passarem.
