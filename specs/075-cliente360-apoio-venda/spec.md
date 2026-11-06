# Apoio à venda no Cliente 360

## Objetivo
Dar ao atendimento um resumo de relacionamento e preferências declaradas no botão Conferir complemento do perfil. Incorporar o patch fornecido em 5/11/2026 preservando a apresentação sem procedência técnica solicitada pelo responsável.

## Regras e aceite
- Manter histórico, consentimentos por empresa e resumos separados; concessão de outra empresa não substitui recusa. Resumo agregado conservador não concede autorização de envio.
- Gravar/retirar preferências exige pessoas.ler, pessoas.ver_dados_completos e pessoas.gravar. Pessoa e empresa pertencem ao tenant, sem alteração de RLS.
- Registrar declaração do titular, categoria, empresa responsável, autor e data. Até 60 preferências ativas por pessoa; empresa explícita se houver mais de uma. Retirada apaga texto e mantém evento/auditoria sem o texto.
- Recusa de atendimento bloqueia gravação e recomendações de retomada. Não pesquisar nome/CPF, não inferir hobbies nem modificar consentimento.
- Rejeitar documentos/contatos/links e termos sensíveis na entrada; isso é uma barreira de validação e não uma garantia de classificação perfeita de linguagem natural.
- Referência de bairro local, sem envio de pessoa/endereço. Consulta CNPJ somente com CNPJ_PUBLICO=1; sem configuração, nenhuma consulta. Ativação externa e documentação de finalidade são etapas separadas, sem mudança de infraestrutura nesta entrega.
- CNPJ fixo, prazo de consulta, resposta limitada, confirmação do identificador, lista permitida sem sócios, cache 24h e objetos isolados entre respostas.
- Interface mostra dados e datas, sem fornecedores, sistemas de origem, regras de consolidação ou links de procedência. Empresas em consentimentos/atendimento são identificadas para não tornar as ações ambíguas.
- No cenário multiorigem, referências externas usam o mesmo rótulo neutro estável do Cliente 360; destinos internos mantêm seus nomes. Canais técnicos e referências externas permanecem na rastreabilidade, fora da apresentação. Consentimentos, inclusive recusas externas, não são removidos ou transferidos por essa projeção.
- Mais de um registro empresarial não comprova que a pessoa seja cliente de várias empresas do grupo; as orientações não afirmam esse relacionamento sem evidência.
- Validar criação, retirada, permissão de leitura, isolamento, consentimento conflitante, limite e fluxos em computador/celular. CI e revisão humana antes de publicar.

## Limites
Esta entrega não autoriza campanha, contato automático, migração de dados reais ou abertura de saída de rede. Não atesta conformidade jurídica; registrar a avaliação de finalidade antes de ativar consulta externa. Integrar sobre a consolidação do CRM (PR127) para manter os filtros de contexto e áreas autorizadas.
