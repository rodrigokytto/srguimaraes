# Encomenda compatível automaticamente

Estado: implementado e publicado em guimaraes-teste-00076-mil, código 132ed662, com conferência em computador e celular. A configuração/homologação das integrações externas continua pendente conforme decisão do responsável.

## Comportamento

Ao publicar imóvel, unidade ou referência do radar, comparar com encomendas abertas por cidade, tipo, operação, faixa de preço e atributos disponíveis. Diferenciar preço anunciado e venda realizada. Fontes externas exigem proveniência, data e evidência de disponibilidade; referência indisponível fica fora das novas recomendações sem apagar histórico.

Correspondência determinística gera tarefa ao responsável com motivos e limitações. Chave tenant/empresa/encomenda/oferta/versão impede duplicação por reentrega. Cancelamento ou alteração da encomenda invalida tarefa anterior; mudança de preço pode gerar nova versão revisável. Não fundir imóveis presumidos duplicados sem decisão humana.

O aviso ao cliente passa por outbox, consentimento único do Core, template Meta aprovado e limites do grupo. Revalidar oferta, autorização e descadastro ao enviar. Sem Meta homologada, deixar aviso em preparação e tarefa utilizável. Compra, proposta e reserva continuam decisões humanas; nenhum envio de contato para fontes externas.

## Métrica de aceite

Encomendas atendidas por mês; tempo até primeira correspondência revisada; precisão por aceitação/descarte e motivo; descadastros e mensagens bloqueadas. Teste A/B de ordem de tarefas sem retirar informação essencial.

## Critérios de segurança e operação

- Tenant e empresa obrigatórios, serviço declarado entre módulos e permissões por ação.
- Tela utilizável em computador e celular, com estados vazios, falha, dependência e retentativa explícitos.
- Prova de origem, versões e motivos legíveis; decisão humana antes de ação que exige aprovação.
- Não ativar canal, banco ou provedor externo sem homologação.
