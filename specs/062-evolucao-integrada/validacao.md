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
