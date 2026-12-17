# Conclusão técnica e preparação de produção

Pedido: concluir desenvolvimento e preparar deploy de produção sem prejudicar o trabalho do Claude. Esta entrega usa checkout independente; a origem compartilhada não é alterada.

## Critérios de aceite

1. Código existente do Claude e portal preservados na base identificada; alterações de produção são revisáveis e não sobrescrevem a origem.
2. Perfil explícito de produção recusa banco temporário, segredo instável, URL insegura e permissões bancárias incompletas. Ambiente de teste mantém comportamento anterior.
3. Migrations são serializadas, conferem checksum e podem ser executadas separadamente do servidor. Inicialização de produção apenas verifica migrations e dados iniciais existentes, sem regravar marca/acervo do Claude.
4. Saúde distingue processo vivo de dependências prontas. Encerramento fecha servidor e pools preservando o mecanismo de estado do piloto.
5. Testes com Postgres real e papel sem bypass demonstram persistência, isolamento e rollback. CI valida a imagem final e o portal em modo de produção, sem dinheiro real.
6. Deploy de produção tem plano revisável, imagem imutável, candidato sem tráfego, verificação, promoção explícita e reversão para revisão anterior. Preparação não promove tráfego nem cria infraestrutura remota.
7. Recursos sem conector/credencial/homologação não são anunciados como operacionais. Contratos bancários e decisões de crédito pertencem às instituições.

## Limites

Não publicar produção nesta solicitação de preparação. Não alterar o serviço guimaraes-teste nem suas fotos, segredos, banco ou agenda. Sem merge automático. Desenvolvimento dos demais módulos e integrações externas permanece identificado por capacidade real no produto; nenhuma simulação de banco é apresentada como homologação.
