# Catálogo ERP: operação e limites

Implementação da especificação [087](../specs/087-catalogo-itens-fiscal/spec.md), para a subaba `/plataforma/erp?area=loja_online&tab=catalogo_produtos`.

## Cadastro

**Novo Item** abre um formulário em abas. Produto, material e serviço têm identificação, SKU, marca, fabricante, modelo, referência, descrição, categoria, características, unidade, preço, custo, fornecedor, logística e parâmetros fiscais. Serviços usam NFS-e, não controlam estoque nem ficam disponíveis no PDV NFC-e. Os campos de mercadorias e serviços são apresentados conforme o tipo selecionado.

Salvar cria ou atualiza somente após confirmação da API. Cancelar não grava; ao descartar alterações há confirmação. Consultar é permitido aos perfis com leitura. Editar, duplicar, inativar e excluir exigem `erp.catalogo.gravar` ou administração. Uma resposta de requisição anterior não é aplicada ao contexto de empresa que a substituiu.

O catálogo novo começa sem itens inventados. A base referencial SINAPI/Resolve já existente na loja não é migrada silenciosamente nem tratada como novo cadastro persistente. Falhas de acesso não são substituídas por itens mockados.

## Duplicação e exclusão

Duplicar abre uma cópia ainda não persistida. Marca, características e demais campos podem ser alterados antes de salvar. A cópia não reutiliza identidade, SKU, GTIN comercial/tributável, saldo, histórico, revisão do contador nem publicação na loja/PDV. O servidor verifica a origem e impõe novamente o estado de rascunho e a retirada da revisão/publicação quando `duplicadoDe` é informado.

Excluir requer confirmação e faz exclusão lógica, preservando identidade e auditoria. O servidor rejeita exclusão de item com saldo positivo. Inativar retira o item dos consumidores operacionais sem apagar seu histórico. Saldo atual é somente leitura: não é um campo aceito em POST/PUT e não é alterado pelo formulário.

## Empresa e persistência

A empresa operacional e o tenant são resolvidos a partir da sessão vigente e do site autenticado, nunca de um tenant enviado pelo formulário. O alias `todas` apenas identifica o contexto da sessão na consulta; não grava um cadastro consolidado. Uma seleção de empresa não autorizada retorna erro explícito.

O servidor usa `RepositorioRegistros` existente, no schema `construtora`, com transação tenant, escopo de empresa e trilha de auditoria. Não há nova migration. Em instalações com repositório PostgreSQL, o item persiste no banco. O modo memória é para desenvolvimento/demonstração e é informado pela API e pelo painel; não constitui garantia de persistência entre reinicializações do processo.

SKU não vazio é único na empresa, ignorando caixa e espaços nas extremidades. PUT e DELETE exigem a versão vigente: conflito retorna HTTP 409, sem sobrescrever alterações de outra pessoa. Identificadores, saldo, versões e timestamps são controlados pelo servidor.

## Fiscal e tributário

O formulário captura parâmetros de NF-e/NFC-e e NFS-e, unidades tributáveis/conversão, NCM, CEST, origem, CFOP, CST/CSOSN, ICMS/ST/MVA, PIS/Cofins/IPI, LC 116, códigos de serviço, NBS, município, ISS/retenções e IBS/CBS/classificação tributária. Valores opcionais de alíquota ausentes permanecem `null`, não zero. CST ICMS tem dois dígitos e origem separada; CSOSN e CST IBS/CBS têm três. MVA é margem, não alíquota, e admite valor acima de 100%.

As validações são estruturais, de domínio e coerência do cadastro. Elas **não certificam existência/vigência nas tabelas oficiais, incidência em uma operação ou autorização de emissão**. A lista de pendências e a marcação de revisão contábil não substituem o motor fiscal. O endpoint fiscal sempre informa `emissaoAutorizada: false` e `autorizacaoSefaz: false`; retorna 422 quando houver pendências.

Antes de faturar, é necessário revalidar tabela, regime, estabelecimento, operação, destino, município, data e provedor homologado. Perfis tributários por operação/vigência, credenciamento e autorização são etapas do emissor, não efeitos deste cadastro. Consulte as [referências oficiais](CATALOGO-FISCAL-REFERENCIAS-20261118.md).

## Loja e PDV

A API pública entrega somente itens ativos explicitamente publicados e campos comerciais. Não inclui custo, parâmetros fiscais, tenant, empresa ou auditoria. Alterações são carregadas na abertura da loja, ao recuperar foco ou receber o evento local de atualização; não há polling nem fallback de mock para itens ERP. A resposta pública não é armazenada em cache, para evitar manter um item retirado ou excluído após nova consulta.

O PDV consulta o catálogo autenticado da empresa, filtra mercadorias ativas disponibilizadas e bloqueia seleção com pendências fiscais. Selecionar itens não cobra, movimenta estoque ou emite nota. A antiga simulação de autorização SEFAZ/cupom foi removida; finalizar informa a indisponibilidade de emissão e mantém o histórico vazio, sem documentos fictícios.

## APIs

- `GET /api/erp/loja/catalogo?empresa=<alias>`: contexto e itens autenticados.
- `POST /api/erp/loja/catalogo`: criação com `{dados, duplicadoDe?}`.
- `PUT /api/erp/loja/catalogo/:id`: edição com `{dados, versao}`.
- `DELETE /api/erp/loja/catalogo/:id`: exclusão lógica com `{versao}`.
- `POST /api/erp/loja/catalogo/:id/duplicar`: cópia de rascunho sem persistir.
- `GET /api/erp/loja/catalogo/:id/fiscal`: parâmetros e pendências internas, sem autorização.
- `GET /api/erp/loja/catalogo/pdv`: mercadorias autenticadas disponíveis no PDV.
- `GET /api/loja-resolve/catalogo?site=<site>`: projeção comercial pública.

A entrega depende de PR, checks de CI e aprovação humana. Nenhuma emissão ou publicação de produção é parte dos testes locais. Evidências da execução ficam em [087/evidencias.md](../specs/087-catalogo-itens-fiscal/evidencias.md).
