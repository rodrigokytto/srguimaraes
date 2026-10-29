# Validação local — 29/10/2026

- `pnpm verificar`: tipos, testes, arquitetura e licenças aprovados.
- 20 testes de domínio/router do CRM nos três arquivos envolvidos; cobertura nova de minuta incompleta, versão antiga, permissão, vínculo, schema de campos e bloqueio de dados bancários no CRM.
- Teste adicional de Documentos verifica acesso financeiro para comprovante bancário e ausência de valores no resumo.
- E2E com módulo Documentos habilitado em memória: venda e locação na mesma pessoa, isolamento dos anexos por ficha, preenchimento assistido, aplicação do modelo para revisão, geração das minutas e ausência de assinatura presumida. Computador e Pixel 7 aprovados; imagens das minutas conferidas.
- `pnpm test:prd --grep 'fichas de venda|assistente organiza'`: 4 jornadas aprovadas em imagem compilada, PostgreSQL local real, runtime restrito, migrations/bootstrap preservados. Neste ambiente, Documentos fica desligado como previsto no runner; a indisponibilidade é validada. Este resultado não comprova ativação de bucket/provedor real.
- Regressão anterior do assistente com navegador: 4 jornadas aprovadas junto com fichas.
- Sem migration, dependência ou mudança de GCP.

A primeira execução compilada identificou que o módulo Documentos estava indisponível; a tela foi corrigida para consultar os módulos ativos e orientar a equipe em vez de exibir erro técnico. As verificações finais foram repetidas após a correção.
