# Validação — evolução integrada

## Ensaios locais

- `pnpm verificar`: execução de referência 4 aprovada (40 tarefas, arquitetura 931 módulos/3.184 dependências, licenças em 20 workspaces). Nova conferência final após correções em andamento.
- PWA completo: **175 aprovados**, cinco formatos Android/iOS/iPad, 4,8 minutos. O ensaio anterior revelou nome acessível variável do módulo por causa do contador de avisos; teste corrigido sem retirar validações de navegação e saída protegida.
- Seleção privada/origem: **10 aprovados** após acrescentar ensaio negativo de troca de segredo na mesma aba. Antes da correção, a seleção anterior permanecia renderizada; agora é limpa antes da nova consulta. Validade, revogação, preferência e ausência de informações pessoais conferidas.
- PostgreSQL real local: **142 aprovados, 8 não aplicáveis**, runtime restrito sem DDL, imagem estruturada como produção, bootstrap idempotente. Dados exclusivamente sintéticos.
- Carregamento nativo: incompatibilidade de propriedade no parâmetro do construtor reproduzida e corrigida; importação com `node --experimental-strip-types` aprovada.
- Tipo público de seleção necessário para declaração do módulo restaurado; avisos de exports do Knip não representam permissão para retirar contratos públicos necessários.
- Knip obrigatório na cópia limpa: aprovado. Arquivos duplicados não versionados de outra entrega preservados no checkout de trabalho.
- Diagnóstico de experiência e CI da fonte final: em andamento; não considerados aprovados antecipadamente.

## Publicação

PR incremental: https://github.com/rrodrigogon-byte/Imob_facil/pull/92. Sem aprovação ou merge pelo agente.

A promoção desta entrega ainda não foi realizada neste registro. Exige encerramento da publicação PR89, conferência da revisão ativa, CI aprovado, backup, candidata sem tráfego, leitura autenticada e validação visual. Nenhum cliente/documento/contrato fictício será criado no banco real.

A matriz `cobertura.md` mantém explícitas dependências físicas, externas e funcionalidades ainda pendentes. Simulação automatizada não certifica câmera/GPS de aparelho físico e preferência por novidades não ativa envio externo.
