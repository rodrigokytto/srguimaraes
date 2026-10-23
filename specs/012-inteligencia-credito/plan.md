# Plano: inteligência de crédito

## Contexto técnico
TypeScript, React/Vite, Fastify e Zod já usados. Sem dependências novas. Cálculo determinístico no mod-portal; API autenticada exige portal.financeiro; interface importa apenas tipos públicos de apps/api/catalogo. Constituição: preservar fronteiras, RLS, auditoria e decisão humana.

## Projeto
Motor puro em inteligencia-credito.ts: entrada estrita limitada em centavos, SAC/Price, contrafactuais de entrada/renda, cenários de estresse e plano documental derivado de dossiê. Reaproveitar isolamento de MesaCredito.listar para leitura por id; dados cadastrais do dossiê substituem qualquer valor enviado na análise vinculada. Laboratório isolado em componente próprio; nenhuma requisição externa, modelo ou instituição ficticiamente conectada. Não persistir pré-análises livres. Resultado vinculado tem versão do dossiê e se reinicia ao atualizar/selecionar outro.

## Validação
Testar primeiro motor e fronteiras matemáticas; depois autorização/isolamento HTTP e jornadas Playwright computador/celular. pnpm verificar, Biome nos arquivos alterados, arquitetura e verificação de dependências. Sem migração ou edição do checkout do Claude. Usar sempre o link principal da plataforma nas comunicações e acesso pelo menu.

## Pesquisa e escolhas
Blend Autopilot já cobre pré-análise documental e assistência de originação: https://blend.com/platform/autopilot-pre-underwriting/ . Docling (MIT): https://github.com/docling-project/docling e MarkItDown (MIT): https://github.com/microsoft/markitdown são candidatos para extração documental futura, não incorporados como se OCR já estivesse disponível. MortgageUnderwritingSwarm: https://github.com/The-Swarm-Corporation/MortgageUnderwritingSwarm demonstra orquestração; não importar sem análise completa das dependências/licenças e políticas. Optar por cálculos testáveis e explicações reproduzíveis antes de adicionar narrativa generativa. Pesquisa feita em 22/10/2026.

No Brasil, Loft oferece ecossistema de crédito e simulação (https://loft.com.br/para-imobiliarias/); Credihome descreve comparação multibanco (https://www.credihome.com.br/financiamento-imobiliario); CrediPronto oferece operação especializada (https://www2.credipronto.com.br/). Esses produtos reforçam que simular ou organizar documentos, por si só, não é exclusividade. O diferencial proposto é testar ajustes necessários com memória explícita das premissas e ações documentais ligadas ao dossiê; não há prova de ineditismo mundial.
