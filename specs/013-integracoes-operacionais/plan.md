# Implementação

- Reutilizar repositório do schema integracoes, com chave empresa:conexão e isolamento de tenant; nenhuma migration ou nova permissão de banco.
- Reutilizar integracoes.ler e integracoes.verificar; ferramentas conferem autorização também quando chamadas diretamente.
- Separar comando de verificação da leitura de resultados. Requisições apenas a URLs oficiais fixadas; não aceitar URLs do usuário.
- Dados do diagnóstico derivados dos estados existentes; nenhum LLM necessário para calcular prioridade. O modelo configurado pode interpretar o diagnóstico, sujeito às suas permissões e custos.
- Interface React com formulários por conexão, busca e filtros locais, estados de atividade e feedback acessível; não recarregar a página toda ao salvar.
- Testar contratos e autorizações antes de validar a interface local. Usar CUA no navegador e dados fictícios somente locais.
