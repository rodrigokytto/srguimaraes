# Fase 2 — comparação e retorno ao atendimento

Base: a90df8a. Preparação em branch própria enquanto a fase 1 termina a publicação. Publicar somente após seu aceite em produção.

## Contrato e implementação
- Reaproveitar seleção privada, validade, revogação, empresa, versão e respostas existentes.
- Ampliar a projeção explícita de imóveis com cidade, finalidades, áreas separadas, condomínio, IPTU e data do cadastro. Nunca incluir endereço privado, proprietário ou arquivos internos.
- Comparar até três itens escolhidos, mantendo acesso à seleção completa. Custos calculados por `resumoComparacao`; preço pedido e atualização cadastral não confirmam disponibilidade.
- Exibir documentação como não disponibilizada nesta seleção quando não houver projeção autorizada. Não inferir irregularidade ou inexistência de documentos.
- Motivo opcional de recusa (até 500 caracteres), com data da resposta. Retorno disponível à equipe no pedido; nenhuma mensagem automática.
- Armazenar detalhes opcionais para manter seleções antigas compatíveis. Repetição exata é idempotente; motivo diferente exige versão atual. Mudar para outra preferência limpa o motivo atual, sem registrar texto livre na auditoria operacional.
- Tratar conflito com recarregamento explícito, preservando texto digitado para revisão.

## Aceite
- Cliente compara áreas/custos, informa recusa e equipe vê resposta e motivo após atualização.
- Ausência não vira zero, custo incompleto não vira total; base de preço/m² explícita.
- Seleção expirada, revogada, de outra empresa ou com segredo errado não permite leitura/escrita; imóvel removido não recebe nova resposta.
- Concorrência não sobrescreve resposta; motivo longo rejeitado; HTML mostrado como texto.
- Teclado, foco visível, controles com espaço e comparação sem exigir arrastar, em quatro formatos.
- Testes unitários antes da implementação, jornada local e PostgreSQL, verificar, CI exato, candidata e QA somente leitura em produção.

## Tarefas
- [x] F2-01 Testar motivo, compatibilidade, idempotência e concorrência.
- [x] F2-02 Ampliar contratos e projeção de atributos públicos.
- [x] F2-03 Comparação acessível na seleção privada e retorno no pedido.
- [x] F2-04 Jornada cliente → preferência → equipe, quatro formatos e persistência.
- [x] F2-05 Verificações, PR, publicação e recibo da fase.

## Validação local e limites
- Testes falharam antes da implementação por ausência de motivo e da comparação. Teste adicional reproduziu perda de compatibilidade com cliente antigo; omissão do campo motivo agora preserva o existente, enquanto texto vazio explicitamente enviado o limpa.
- 4 jornadas em computador, Android, tablet Android e iPad/WebKit; comparação, custo zero versus desconhecido, preço/m², foco da tabela, motivo persistido e retorno à equipe.
- PostgreSQL descartável: 12 testes da API e 2 do CRM (incluindo duas conexões concorrentes e isolamento), mais 2 jornadas da aplicação compilada.
- Verificação completa: 40 tarefas, arquitetura de 948 módulos/3226 dependências e licenças de 20 workspaces.
- Nenhuma dependência ou migração nova. Projeção documental compartilhável ainda não existe: a comparação informa que documentos não foram disponibilizados no link; não expõe arquivos nem conclui irregularidade.
- Publicação pendente do aceite da fase 1, revisão do PR, CI e candidata próprios. Nenhum feedback fictício será criado em produção.

## Regressão encontrada pelo CI
O ensaio completo com PostgreSQL expôs que a projeção pública seguia a ordem de retorno do catálogo, que pode variar por atualização. A comparação agora conserva a ordem dos IDs gravados na seleção e omite imóveis indisponíveis. Um teste de rota reproduziu a inversão antes da correção e passou depois. Repetição: verificar 40/40; arquitetura 948 módulos/3226 dependências; 20 workspaces com licenças conferidas; 12 testes de integração da API, 2 de concorrência CRM e 2 jornadas desktop/celular compiladas com PostgreSQL passaram. CI precisa repetir sobre o novo commit antes de publicar.

## Aceite técnico de produção — 01/11/2026
Fonte e51c4cca7002940fdc11ba6c2ca54986a816f4b4, revisão guimaraes-teste-comp-e51c4cca em 100%. Backup 1793557879811 concluído; retorno guimaraes-teste-hoje-a90df8a6. Interface aprovada em quatro formatos, Hoje com dados reais e comparação com fixture exclusivamente no navegador. Persistência positiva e concorrência comprovadas no PostgreSQL local/CI; nenhuma resposta fictícia gravada em produção. Quinze módulos e contagens preservados. Recibo no workspace: entregas/jornadas-conectadas-20261101/fase2-publicacao-codex/relatorio-publicacao.txt. PR96 aberto para revisão humana, sem merge pelo agente. Fases seguintes não publicadas.
