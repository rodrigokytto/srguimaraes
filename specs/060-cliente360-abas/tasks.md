# Tarefas
- [x] Teste de sugestões territoriais e acesso.
- [x] Sugestões e digitação nos campos descritivos; estados vazios.
- [x] Abas de histórico e anexos com dados reais das rotas existentes.
- [x] Testar navegação, persistência e celular.
- [x] Verificação completa e revisão visual.
- [ ] Publicação coordenada e conferência autenticada.

- [x] Verificar persistência das abas, teclado, perfil importado e regressões do portal.

Verificação após correções transitivas: 40 tarefas aprovadas, arquitetura sem violações (875 módulos / 2992 dependências), licenças em 20 workspaces e build de API/site aprovado. Sem alteração de dados reais, merge ou publicação.

Navegação final: quatro cenários aprovados (computador/celular); regressões do portal: oito aprovados e quatro saltados por configuração de dispositivo. Capturas revisadas: histórico no computador e anexos no celular, com aba selecionada visível após recarga.

## Correção do ensaio de produção — 31/10/2026
- [x] Diagnosticar as quatro falhas do CI: Crédito desabilitado no runner e expectativa incorreta de bucket privado.
- [x] Afirmar a indisponibilidade de Documentos/Crédito e anexos no ensaio sem bucket; manter os testes completos no runner dedicado. A configuração restritiva de produção foi preservada.
- [x] Repetir ensaio com PostgreSQL e verificações finais: 134 aprovados, 8 saltados, nenhuma falha; 40 tarefas de verificação; 4 testes de Cliente 360 e 4 de menu aprovados no ambiente com módulos habilitados.
- [ ] Consolidar e publicar com o único publicador, preservando outras entregas.
