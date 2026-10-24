# Eventos confiáveis e fechamento comercial

Data: 23/10/2026. Solicitação: próxima frente e entrega de pacote completo com documento de pendências.

## Histórias e aceite
### US1 — Pedido confirmado não some da integração (P1)
Pedido e intenção de publicação devem ser persistidos juntos. Se consumidor falha, o cliente ainda recebe protocolo do pedido persistido. Reprocessar deve recuperar a integração sem duplicar origem. Falha antes de concluir a gravação não deixa pedido sem evento. Isolamento de tenant em leitura/replay.
### US2 — Recuperação por consumidor (P1)
Identidade estável do consumidor permite reprocessar somente os que não confirmaram. Dois consumidores, primeiro aprovado e segundo falho: replay após reinício chama somente o segundo. Consumidor ausente não é confirmação. Reinício entre efeito e confirmação continua exigindo idempotência do consumidor.
### US3 — Oportunidade vinculada a contrato e receita (P1)
Operador vincula oportunidade ao contrato da mesma empresa e pessoa canônica. Contrato publicado não é confirmação de assinatura. Confirmação exige evidência, autor e data. Receitas são somente comissões/taxas explicitamente classificadas e liquidadas; cobrança aberta, valor do imóvel e repasse não são receita. Estorno reduz receita. Outro tenant/empresa/pessoa é recusado. Repetir vínculo não duplica.
### US4 — Entrega reproduzível (P1)
Pacote contém fonte atual, migrations, lockfile, especificações, testes, instruções e pendências. Exclui .env, credenciais, caches, dependências, dados operacionais e .git. Manifesto SHA-256 verifica conteúdo; arquivo é reaberto e conferido após geração. Documento distingue implementado, homologação e backlog.

## Requisitos
RF01: outbox de origem no mesmo schema e transação do pedido PostgreSQL.
RF02: memória/arquivo preservam compatibilidade sem alegar durabilidade PostgreSQL.
RF03: replay operacional autenticado drena origem antes do barramento durável.
RF04: nomes de consumidores estáveis, sem posição variável no array para consumidores de módulos.
RF05: persistir destinatários e confirmações; não reenviar confirmação concluída.
RF06: contratos/financeiro acessados por serviço, jamais leitura de tabela de outro módulo.
RF07: receita líquida por centavos, classificação explícita e origem rastreável.
RF08: permissões no servidor para vincular/consultar e confirmar contrato.
RF09: sem deploy, contato real, leitura/escrita .env ou migração em banco real.

## Sucesso e limites
Rollback de intenção reverte pedido no ensaio SQL; replay recupera falha; consumidor concluído não repete após reinício. Vínculo isolado e receita desconta estorno sem duplicação. Gates aprovados e pacote íntegro. PostgreSQL entre processos e homologação bancária dependem de infraestrutura externa; não prometer exactly-once. UI nova de fechamento/assinatura digital não integra esta frente: serão APIs com pendência explícita de tela.
