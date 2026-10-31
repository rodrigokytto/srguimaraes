# Especificação: experiência da plataforma no tablet e celular

**Branch**: `codex/menu-modular-tablet-20261030`
**Criada**: 30/10/2026
**Situação**: pronta para implementação
**Pedido**: melhorar a experiência de toda a solução, principalmente no aplicativo para iPad, iOS, Android e celular.

## Cenários de uso e testes

### História 1 — navegar sem voltar ao topo (P1)

O corretor ou operador precisa identificar sua tela e abrir o menu ou a busca mesmo após rolar uma página longa.

**Valor**: reduzir deslocamento e desorientação entre módulos.
**Teste independente**: abrir Crédito, rolar até a fila e usar a busca para localizar outra tela.

1. Dada uma página longa, ao rolar, os comandos de menu e busca permanecem visíveis e acionáveis.
2. Dado um atendimento não salvo, ao tentar trocar de tela, o usuário pode cancelar e manter sua edição.
3. Dado o menu aberto, ao fechar ou escolher uma tela, o conteúdo volta a responder ao toque.

### História 2 — preencher com conforto e previsibilidade (P2)

O operador precisa tocar em campos e seletores sem sobreposição ou ampliação inesperada do texto.

**Teste independente**: abrir um novo dossiê e conferir campos, datas e escolhas em retrato e paisagem.

1. Campos e escolhas ficam dentro de sua coluna e têm área confortável para toque.
2. Os principais módulos não alargam a página para os lados em uma tela de celular.
3. A instalação e o estado da conexão podem ser consultados fora da captação; o alcance limitado do trabalho sem internet permanece claro.

### História 3 — usar uma análise por vez (P3)

Na mesa de crédito, o operador precisa acessar a fila e o cadastro antes de examinar ferramentas auxiliares.

**Teste independente**: abrir a análise imobiliária, preencher um valor, recolher e reabrir a ferramenta.

1. As ferramentas auxiliares são apresentadas com nomes claros e abertas sob demanda.
2. Recolher uma ferramenta mantém seus valores digitados enquanto a página permanece aberta.
3. Cálculos, ressalvas e decisões humanas existentes são preservados.

### Casos de borda

- iPad largo, paisagem, ponteiro de toque e uso com teclado.
- Campos longos, datas nativas, página extensa e tabelas maiores que a área disponível.
- Falta de conexão, servidor indisponível e permissão para módulos diferentes.
- Edição pendente durante busca ou troca de módulo; nenhuma atualização forçada da página.

## Requisitos

### Requisitos funcionais

- **RF-001**: manter acesso à navegação e à busca ao rolar páginas da plataforma.
- **RF-002**: identificar o módulo e a tela atual sem ocupar espaço desproporcional no celular.
- **RF-003**: disponibilizar comandos de toque com pelo menos 44 pixels de altura e texto de campos com pelo menos 16 pixels em telas móveis.
- **RF-004**: manter formulários dentro da área útil e isolar rolagens de conteúdos maiores.
- **RF-005**: oferecer informações de instalação e conexão também nos demais módulos, respeitando o acesso à captação.
- **RF-006**: abrir análises de crédito sob demanda sem apagar suas entradas ao recolher.
- **RF-008**: se uma tela falhar ao carregar, mostrar recuperação clara e manter a navegação disponível, sem recarregar automaticamente.
- **RF-007**: preservar permissões, valores, consentimentos, histórico e proteções de edição.

## Critérios de sucesso

- **CS-001**: menu e busca permanecem acessíveis após rolar até o fim de uma página longa.
- **CS-002**: todas as 39 entradas do menu são utilizáveis sem rolagem horizontal da página nos cinco formatos móveis previstos.
- **CS-003**: campos visíveis no novo dossiê atendem às medidas de RF-003 e não ultrapassam suas colunas.
- **CS-004**: a ferramenta recolhida e reaberta mantém exatamente o valor digitado.
- **CS-005**: o usuário consulta instalação e conexão a partir da mesa de crédito sem entrar na captação.

## Premissas

Esta rodada abrange a navegação comum e os controles móveis da plataforma, com revisão mais profunda da entrada da mesa de crédito. As funções existentes e a árvore do menu continuam disponíveis. As gravações e consultas do sistema continuam exigindo conexão; o trabalho sem internet permanece limitado aos rascunhos preparados. A confirmação em aparelhos físicos será feita pela equipe a partir da candidata publicada.
