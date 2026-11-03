# Pesquisa e paginação do cadastro locatício

A lista não pode ocultar definitivamente contratos mais antigos após os primeiros100 registros. A equipe pesquisa a referência literal, sem diferenciar maiúsculas/minúsculas, e percorre páginas de até50 itens. Resposta contém total no escopo, página, tamanho e resumos; obter e histórico continuam operações separadas. A rota legada listar permanece compatível.

Pesquisa, total e página são calculados pelo repositório dentro da transação com tenant/empresa. PostgreSQL filtra antes de limitar; memória tem os mesmos critérios. Ordem determinística por atualização decrescente e id decrescente. Mudança de registros entre consultas pode mover páginas; não é um snapshot imutável da carteira. Caracteres% e_ são literais, sem expansão de curingas. Não pesquisar CPF, telefone ou e-mail nem registrar o termo na auditoria.

Aceite: localizar referência anterior ao registro100; páginas sem repetição para base estável; total restrito à empresa/tenant; página vazia sem erro; entradas inválidas e permissão ausente recusadas; estado vazio/carregamento/falha explícitos, botão para tentar novamente, navegação por teclado e proteção contra perda de edições nas partes. Sem migrations ou dependências novas; testes unitários, PostgreSQL e computador/celular antes de concluir.
