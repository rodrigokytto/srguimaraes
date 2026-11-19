# Loja Resolve — alternativa moderna (resolve2)

## Pedido

Criar uma nova versão da loja pública Resolve em `/loja-resolve2`, no estilo visual moderno com cards de fotos e design clean inspirado em QuintoAndar e Airbnb, complementando tanto a versão clássica (`/loja-resolve`) quanto a versão minimalista (`/loja-resolve1`).

## Comportamento

A alternativa moderna mantém todas as regras comerciais, fontes de dados oficiais (catálogo SINAPI-MT e tabela local), cálculo inteligente de orçamentos e taxa de deslocamento por bairro de Tangará da Serra. A sacola inicia vazia e os itens são adicionados sob demanda pelo visitante. Ao selecionar serviços, uma barra flutuante moderna (floating dock) exibe a contagem de itens, a estimativa prévia e o botão para revisão completa e solicitação de orçamento via WhatsApp.

## Direção visual

Design contemporâneo, acolhedor e visualmente envolvente:
- **Hero Acolhedor:** Headline "Cuidar da sua casa nunca foi tão simples." com subtítulo transparente e sem poluição de alertas de urgência.
- **Barra Flutuante de Pesquisa Segmentada (Airbnb):** Campos para termo de serviço, categoria e seleção de bairro em Tangará da Serra com atualização imediata da taxa de deslocamento.
- **Carrossel de Categorias em Pills:** Navegação deslizável com ícones sutis e contadores de serviços ativos por categoria.
- **Cards com Fotos em Alta Resolução:** Imagens fotográficas curadas com proporção 16:10, cantos arredondados suaves (`18px`), zoom no hover, badges elegantes de categoria e garantia formal de 90 dias.
- **Botão de Adição QuintoAndar:** Estado inicial "+ Adicionar" e estado selecionado "✓ No orçamento", com alternância em tempo real.
- **Floating Dock:** Barra inferior flutuante com total estimado e botão direto para o resumo de orçamento.
- **Seção "Como Funciona":** Três pilares transparentes de atendimento (Catálogo, WhatsApp e Garantia/Nota Fiscal).
- **Rodapé e Cabeçalho:** Links de alternância para a versão clássica (`/loja-resolve`), minimalista (`/loja-resolve1`) e moderna (`/loja-resolve2`).

## Estrutura

- `apps/site-imobiliaria/src/pages/resolve-moderna/LojaResolveModerna.tsx`: Componente de apresentação moderno.
- `apps/site-imobiliaria/src/pages/resolve-moderna/LojaResolveModerna.css`: Estilização e design responsivo QuintoAndar / Airbnb.
- `apps/site-imobiliaria/src/pages/resolve-moderna/fotosServicos.ts`: Mapeamento de fotografias em alta definição por serviço e categoria.
- `apps/site-imobiliaria/src/pages/LojaResolveModernaPage.tsx`: Wrapper com injeção de metadados, título e URL canônica `/loja-resolve2`.
- `apps/site-imobiliaria/loja-resolve2/index.html`: Ponto de entrada estático para carregamento rápido e SSR.
- `apps/api/src/servidor.ts`: Roteamento e entrega do HTML dedicado na rota `/loja-resolve2`.
- `e2e/loja-resolve-moderna.spec.ts`: Suíte de testes de ponta a ponta com Playwright cobrindo desktop e dispositivos móveis.

## Limites

Não altera regras de negócio de pedidos, provedores de pagamento ou cadastros de produção. A rota é marcada com `noindex, follow` para evitar concorrência de SEO com o domínio principal. As versões anteriores (`/loja-resolve` e `/loja-resolve1`) continuam 100% preservadas e operacionais.
