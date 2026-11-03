# Complementação cadastral com evidências

Pedido: melhorar os perfis importados, identificar lacunas e pesquisar fontes adicionais.

## Escopo implementável

- Diagnosticar todos os perfis ativos do tenant sem exportar pessoas a buscadores.
- Distinguir dado ausente, dado presente e conflito entre cadastros da mesma pessoa.
- Confrontar cidade/UF de Mato Grosso com o catálogo público do IBGE, obtido uma vez por janela de cache, sem enviar parâmetros pessoais.
- Exibir sugestões e a origem de cada uma no perfil, sem modificar o cadastro ou certificar residência.
- Mostrar cobertura, dependências e limites das fontes. Telefone, e-mail, nascimento e documentos faltantes dependem de fonte operacional autorizada ou confirmação do titular.
- Atualizar indicadores ao trocar de seção e oferecer atualização explícita, evitando resumo anterior à importação.

## Critérios de aceite

1. Nenhuma consulta externa usa nome, CPF, telefone, e-mail ou endereço de uma pessoa. Catálogo IBGE tem URL fixa.
2. Sugestão geográfica exige cidade exata após normalização e UF MT explícita; sem UF, cidade homônima ou fora de MT não gera inferência.
3. Perfil anonimizado/fundido e cadastro anonimizado não entram no diagnóstico. Inconsistências não são resolvidas por maioria automática.
4. Diagnóstico não grava dados, consentimentos, papéis ou verificações. Consulta individual respeita permissão de dados completos e auditoria de acesso.
5. Fonte indisponível não apaga dados nem mostra sucesso. Cache tem validade, limite, deduplicação e intervalo de nova tentativa.
6. Dados operacionais UISA continuam sem autorização comercial implícita; nada de prospecção automática com essa base.
7. Testes de isolamento, permissões, conflitos, indisponibilidade, não alteração e visualização responsiva aprovados.

## Fora desta entrega

Busca em massa de pessoas por CPF, coleta de documentos/contatos privados na internet, inferência de renda, saúde, crédito ou família; ativação comercial da base de RH; contratação de APIs; alteração de produção ou merge do próprio PR.
