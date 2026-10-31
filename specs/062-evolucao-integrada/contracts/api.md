# Contratos da evolução integrada

- `imobiliaria.publico.registrarBusca`: `eventoId` UUID opcional; reenvio do mesmo identificador é idempotente na persistência, com escopo tenant/empresa. Eventos distintos contam separadamente.
- `imobiliaria.publico.avaliar`: usa cidade/UF do site, apenas anúncios visíveis e recentes (180 dias). Expõe método e limite de idade; amostra insuficiente não produz valor inventado.
- `imobiliaria.publico.mapaResultados`: mesmos filtros da lista, sem paginação, área opcional validada e até 1.000 pontos. Retorna somente referência pública, bairro, coordenadas aproximadas e preços anunciados, com contagens de cobertura.
- `imobiliaria.admin.plataforma.mapaSite`: histórico próprio confirmado por adaptador; exige `dados.ler` para contratos e `portal.financeiro` para valores. Ausência de dependência/permissão/falha difere de zero. Comparação não disponível além da retenção é explícita. Não expõe comprador.
- `crm.selecoes`: criação/listagem/revogação exigem permissões existentes e empresa autorizada; pedido deve estar ativo e imóveis devem pertencer ao catálogo público da empresa. Segredo de 256 bits enviado por corpo, armazenado só como hash; link usa fragmento. Abertura, resposta e preferência pública exigem segredo válido, não revogado e no prazo. Resposta usa versão e valida imóvel selecionado; preferências e revogação são auditadas.
- Atribuição de ações comerciais: permissão `crm.comercial.configurar`, usuário disponível na empresa, versão e chave de idempotência. Distribuição fica desligada até configuração explícita do gestor; usa apenas membros disponíveis, prazo e menor carga na reavaliação.
- `construtora.vendas`: nova proposta aceita reserva de 1 a 168 horas, padrão 24. Aprovação bloqueia vencimento. Liberação explícita de reservas vencidas é transacional e auditada. Legado sem prazo é preservado.
- `construtora.viabilidade.simular`: exige `construtora.orcar` e acesso à empresa; recebe premissas estritas em centavos e prazos limitados. Retorna hipóteses e fluxo sem gravar ou aprovar operação.

Sem tabelas, migrações ou permissões globais novas. Nenhum contrato habilita mensagens externas ou localização individual de visitantes.
