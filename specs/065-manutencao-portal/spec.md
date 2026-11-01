# Manutenção do portal e validação de ações

Origem: E51 / PR96. A entrega foi consolidada com a base publicada 252c2222 (grafo e vínculo terreno/projeto) e com a primeira parcela de confiabilidade 81ce7ea9. O PR integrado deve ter destino `main`; os PRs anteriores permanecem preservados até o aceite da consolidação.

## Problema e comportamento
O portal permite incluir clientes, contratos e PDFs, mas não permite corrigir dados simples ou recuperar documentos retirados. A equipe precisa editar e salvar com controle de revisão, cancelar a edição e restaurar registros sem apagar evidências financeiras ou contratuais.

## Entrega
- Cliente: editar nome/login; manter papel e pessoa vinculada. Login único por empresa. Alterar login revoga sessões. Desativar preserva histórico; reativar exige novo convite/ativação.
- Contrato: editar referência, título, datas e texto antes da conferência; preservar versão anterior e consultar as dez últimas. Participante e imóvel não mudam. Conferência exige revisão atual; contrato conferido não é sobrescrito.
- PDF: editar nome, excluir do portal de forma recuperável e restaurar. Cliente não lista nem baixa PDF retirado; equipe conserva arquivo e metadados.
- Formulários compartilhados do portal: impedir submissão simultânea, preservar dados em falha, proteger saída com alterações pendentes e oferecer cancelar nos editores.
- Busca por cliente, contrato/documento; atualização da lista; filtros com estados vazios; botões acessíveis em celular e tablet.

## Segurança e compatibilidade
Toda operação exige tenant, empresa e permissão de gestão já existente. Rotas mutáveis exigem a proteção de origem do portal. Revisão ausente em registros anteriores equivale a 1. Não há nova migration, dependência, habilitação de integração ou pagamento real. Exclusão definitiva, troca de papel e modificação de contrato conferido ficam fora desta entrega.

## Critérios de aceite
1. Testes de serviço e HTTP: autenticação, permissão, origem, isolamento, conflito, retenção do PDF e histórico.
2. PostgreSQL real: duas conexões concorrentes; exatamente uma gravação por revisão; histórico e restauração persistem.
3. Tipos, testes, arquitetura, licenças e compilação aprovados.
4. Conferência visual da jornada em computador, largura de celular e tablet, sem gravar dados fictícios em produção.
5. CI da versão integrada e publicação pelo único responsável, com backup, retorno e verificação posterior.

## Limite do inventário global
O inventário de 71 rotas/115 componentes é estático. Não comprova que todas as páginas têm cadastro, edição, exclusão ou operação completa. Locação recorrente, prestação de contas e DIMOB continuam frentes separadas. Gráficos, consultas e fontes externas não devem ganhar exclusão de dados originais apenas para uniformizar botões.
