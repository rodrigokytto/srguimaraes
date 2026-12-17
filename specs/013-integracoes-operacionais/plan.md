# Implementação

- Reutilizar repositório do schema integracoes, com chave empresa:conexão e isolamento de tenant; nenhuma migration ou nova permissão de banco.
- Reutilizar integracoes.ler e integracoes.verificar; ferramentas conferem autorização também quando chamadas diretamente.
- Separar comando de verificação da leitura de resultados. Requisições apenas a URLs oficiais fixadas; não aceitar URLs do usuário.
- Dados do diagnóstico derivados dos estados existentes; nenhum LLM necessário para calcular prioridade. O modelo configurado pode interpretar o diagnóstico, sujeito às suas permissões e custos.
- Interface React com formulários por conexão, busca e filtros locais, estados de atividade e feedback acessível; não recarregar a página toda ao salvar.
- Testar contratos e autorizações antes de validar a interface local. Usar CUA no navegador e dados fictícios somente locais.

## Conector regional
- Entrada independente da imagem: fontes-publicas-servidor; nenhuma importação de catálogo, bootstrap ou configuração do banco.
- Serviço privado guimaraes-fontes-publicas em southamerica-east1, min=0/max=1, identidade própria sem acesso ao banco/cofre.
- Somente endpoint oficial fixo IBGE. Não oferecer proxy genérico; validar contrato e tamanho; erros sem detalhes internos.
- API principal configura apenas IBGE_GATEWAY_URL e autentica por OIDC da instância. Prazo externo limitado a 30s para tolerar partida a frio. BCB mantém chamada direta sem token.
- Antes da promoção: CI/imagem, negação sem autenticação, consulta autenticada ao conector, candidata principal sem tráfego e mesmo domínio/base.
