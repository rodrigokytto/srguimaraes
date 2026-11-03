# Menu modular da plataforma (Módulo → Domínio → Tela)

O menu lateral da plataforma deixa de ser uma lista plana de 32 itens e passa a mostrar um módulo por vez, escolhido
num seletor no topo da barra (card com ícone, "MÓDULO" em caixa-alta, nome e seta). A classificação foi feita a partir
do roteador, dos componentes, das chamadas de API e das permissões, e aprovada pelo responsável em 29/10/2026, com as
9 incertezas resolvidas pelas recomendações, o módulo inicial (Imobiliária) e as telas iniciais de cada módulo.

Estrutura: 6 módulos (Imobiliária, Relacionamento, Crédito e financeiro, Construtora, Ótica, Administração e TI),
13 domínios e 38 telas, mais o Início (Hoje), que fica fora dos módulos. A fonte única é
`apps/site-imobiliaria/src/plataforma/navigation.config.ts`; as regras ficam em `navegacao.ts`.

Comportamento:

- O módulo ativo vem da URL (tela → domínio → módulo); se a URL não pertence a um módulo (o Hoje), vale a última
  escolha guardada no navegador, depois o módulo inicial e, para quem não o enxerga, a ordem de entrada
  (Imobiliária, Ótica, Construtora, Crédito e financeiro, Relacionamento, Administração e TI).
- Trocar de módulo atualiza o menu sem recarregar e abre a tela inicial do módulo (ou a primeira visível).
- O menu filtra por permissão e por módulo habilitado antes de agrupar; domínio e módulo vazios somem.
- Telas não mapeadas caem no domínio "Outros", que precisa ficar vazio (teste unitário e e2e).
- Domínios recolhíveis, lembrados no navegador; o domínio da tela atual fica sempre aberto.
- Início com Hoje, busca de telas (⌘K / Ctrl+K) e favoritos, que atravessam módulos; Recentes e card do usuário
  (nome, perfil, alterar minha senha, ver o site, recolher menu, sair) no rodapé.
- Quem abre /plataforma sem poder usar o Hoje entra na tela inicial do seu módulo (corrige atendente, analista de
  crédito e gestor de IA, que caíam numa tela sem permissão).
- No celular a barra é a gaveta já existente, com o seletor de módulo no topo.

Fora do escopo: rotas, servidor, permissões, conteúdo das telas e marca. Nenhum caminho mudou, nenhuma permissão foi
criada ou retirada, e telas duplicadas ou legadas (inclusive a moldura /painel) continuam como estão.

Verificação: `navegacao.test.ts` (todas as rotas de App.tsx mapeadas, permissões iguais às do menu antigo, nenhum item
antigo perdido, "Outros" vazio) e `e2e/portal/navegacao-modulos.spec.ts` (44 rotas abertas direto com módulo e item
certos, troca de módulo, domínios, busca e favoritos, entrada e módulos de 11 perfis criados na hora, gaveta no
celular).

## Integração de 30/10/2026

Base consolidada: 4c9a06df125cc2018beb455020703642cd53db69. Preservar GuardiaoEdicoes, confirmação antes de sair, fechamento por chave da navegação, menu sobreposto até 1100px ou em qualquer ponteiro de toque, bloqueio do fundo e áreas seguras do iPad. A busca deve poder fechar por toque sem teclado. Publicar primeiro uma candidata integrada para validação, preservando a configuração ativa e usando controle de concorrência.
