# Plano por verticais

1. **Comparador entregue em obra**: motor determinístico, contrato estrito, testes de embalagem/frete/prazo/identidade, endpoint privado e tela para cotações informadas. Não declara fornecedores conectados.
2. **Fontes e importação autorizadas**: homologar códigos CATMAT, SINAPI vigente, catálogo de parceiros e cotações por arquivo/API. Documentar campos, direito, canal, orçamento e confirmação na Central. Não automatizar Nota MT cadastrado sem canal autorizado.
3. **Plano de compras**: demanda por obra/etapa, estoque/lotes, calendário e caixa. Depois, otimizar cesta com mínimos, fretes não lineares, fornecedor e capacidade. Comparar solução com baseline simples antes de adotar OR-Tools.
4. **Sinais territoriais compartilhados**: adaptadores de Diário/SEMA/obras públicas aprovados, extração sanitizada, revisão de entidade/fase e DTO público para construtora/imobiliária. Levar os mesmos controles e interruptores à Central existente.
5. **Aprendizado privado**: receber cotações/notas autorizadas, prazos reais e consumo, com RLS e auditoria; medir economia e OTIF. Nenhum dado próprio no corpus público.

## Guardrails e integração

Preservar módulos e schema da construtora; reutilizar os contratos de compras existentes. Motor de comparação inicialmente sem persistência: cotações são informadas pelo operador e não são enviadas a terceiros. Empresa/tenant vêm do servidor; permissão de orçamento para comparar valores privados. Sem compra, contato externo ou mudança de preço automática.

O PR #36 trata a primeira inteligência territorial. Esta branch parte de main para revisão independente. Ao integrar ambas, preservar as duas rotas, links e imports no App/ConstrutoraGrupo, e os procedimentos de inteligência e de compras no router; não substituir arquivos inteiros. Não alterar migration aplicada. Nova persistência exige migration nova apenas se o repositório atual não suportar o modelo de forma segura.

## Dados iniciais e confirmação de fornecedores

Começar pelos materiais de maior peso do orçamento real (curva ABC), não por centenas de SKUs arbitrários. Selecionar itens críticos e pelo menos três alternativas quando disponíveis: local, regional e nacional. Cadastro de filial verificado não é integração pronta. Cotação válida deve incluir evidência, destino, quantidade, modelo, pagamento, custos e entrega. Um parceiro pode fornecer CSV/API somente leitura; credencial fica no cofre. Não enviar pedidos de orçamento sem instrução expressa.

## Validação e liberação

Teste antes da regra; casos de equivalência, unidades/embalagem, custos desconhecidos, prazo, validade, estoque, destino e isolamento. `pnpm verificar`, ensaio `pnpm test:prd`, CI remoto e conferência visual computador/celular antes de conclusão da implementação. Publicação futura segue roteiro vigente com backup/candidata/revisão exata/rollback, por operador único. Esta pesquisa não publica produção.
