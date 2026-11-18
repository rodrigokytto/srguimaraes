# Loja Resolve — alternativa minimalista

## Pedido

Criar uma réplica da loja pública Resolve em `/loja-resolve1`, mais minimalista e menos chamativa, sem substituir `/loja-resolve`. A imagem enviada pelo cliente mostra o excesso de faixas, cores, textos, badges e mascote no primeiro contato com a página.

## Comportamento

A alternativa mantém o catálogo, a busca, as categorias, a seleção de serviços e o fluxo de orçamento da loja existente. Preços e cálculos vêm das mesmas fontes; não criar uma segunda regra comercial. A sacola da alternativa começa vazia e só contém itens selecionados pelo visitante. Dados fiscais e informações secundárias são apresentados sob demanda. A versão original conserva sua apresentação, seus links e seus aliases.

## Direção visual

Minimalismo funcional: fundo branco ou off-white, texto grafite, verde escuro discreto, bordas finas e espaços generosos. Cabeçalho único com marca existente, serviços e contato. Hero textual curto, sem mascote dominante, gradientes, pulsação, urgência vermelha ou promessas de disponibilidade não verificadas. Busca e catálogo aparecem cedo. O layout e o orçamento devem funcionar em desktop e celular.

## Estrutura

`pages/LojaResolvePublica.tsx` mantém estados e regras compartilhados. Componentes em `pages/resolve-minimalista/` cuidam apenas da apresentação da variante. `pages/LojaResolveAlternativa.tsx` registra a entrada React e os metadados durante navegação. `loja-resolve1/index.html` fornece HTML inicial e metadados próprios; o build e o fallback do servidor preservam essa entrada no acesso direto. O manifesto inclui a rota alternativa.

## Limites

Não altera backend comercial, envio WhatsApp, pagamento, integração, tenant, cadastro de produção ou a correção anterior do PR #253. Não troca automaticamente os links da loja principal. A alternativa é de avaliação, marcada sem indexação para não competir com a página principal. Publicação e merge dependem do fluxo de revisão humana do repositório.
