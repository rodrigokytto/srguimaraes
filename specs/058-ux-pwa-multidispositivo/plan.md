# Plano — experiência móvel consistente

## Contexto técnico

Aplicação React/Vite existente, navegação modular, proteção de saída e PWA com cofre local. Sem dependências novas, banco ou mudança de contratos. Código comum em Plataforma.tsx e folha de estilo móvel própria; componentes de crédito permanecem montados dentro de seções recolhíveis.

## Verificação da constituição

Permissões e regras continuam no servidor; nenhuma leitura de tabelas entre módulos, dados pessoais em logs ou novo provedor. Cálculos e aprovação de crédito não mudam. Testes antes da correção e conferência em Chromium/WebKit.

## Decisões

1. Barra de navegação comum com contexto e busca, fixa somente por aderência à rolagem; sem rodapé sobreposto a formulários.
2. Medidas de toque e contenção aplicadas somente à plataforma e ao modo móvel/toque.
3. Instalação/conexão disponíveis globalmente, evitando duplicação na captação; campo offline condicionado à permissão.
4. Ferramentas de crédito auxiliares recolhíveis; componentes mantidos montados para conservar entradas.
5. Candidata com zero tráfego, comparada à configuração de produção antes de oferecer o link.

## Validação

Testes específicos de rolagem, conexão, formulários e ferramentas; regressão PWA e navegação/perfis; pnpm verificar e conferência da imagem. Inspeção visual em iPad/celular com dados fictícios e na candidata sem gravações de cadastros.

6. Contenção de falha de carregamento: a moldura permanece disponível e mostra ações de recuperação. Trocas de query não remontam o atendimento; apenas uma mudança de caminho limpa a falha da tela. Nenhuma informação de erro ou formulário é enviada para telemetria.
