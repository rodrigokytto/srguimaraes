# Entrega 1 — cadastro locatício e partes

Plano de 02/11/2026, derivado do anexo bancário. Parcela independente: rascunho persistido de contrato, imóvel e referências Cliente360, termos, garantia declarada, taxa e rateio. Não gera cobrança nem assina contrato. Conta de repasse fica pendente até existir cadastro bancário protegido; não receber dados bancários livres nesta parcela.

## Aceite
Salvar rascunho incompleto com checklist; salvar novamente usa revisão otimista. Uma atualização concorrente vence, outra é recusada. Referências preenchidas precisam pertencer à empresa autorizada. Proibir duplicação de pessoa/papel e rateio fora de0–100%; conferir total100% como pendência, não completar automaticamente. Dados faltantes são nulos, não zero. Histórico de alterações e consultas auditado. Lista limitada, sem dados bancários e sem CPF. Não buscar pessoa por identificação fora do escopo.

## Plano técnico
Schema portal: locacao_contrato, locacao_parte e locacao_evento. Migration0002 com RLS e empresa obrigatória. FK composta entre parte e contrato; histórico/auditoria próprio na mesma transação. Drizzle com filtro tenant/empresa e serialização do agregado. Memória somente para teste/desenvolvimento; produção exige PostgreSQL. Reutilizar permissões portal.gerenciar e resolver site no servidor. Rotas tRPC locacao.listar/obter/salvar; UI na aba Contratos. Busca de referências via serviços existentes, sem leitura entre schemas no módulo.

## Tarefas
- [x] Teste de rascunho, checklist, referências, isolamento, revisão e histórico antes do código.
- [x] Migration, schema e repositório com transação e testes PostgreSQL.
- [x] Serviço e rotas protegidas.
- [x] Editor com partes dinâmicas, campos progressivos e mensagens sem perda do formulário.
- [ ] Jornadas desktop/celular; verificar; revisão independente; base MFA antes de candidata.

Riscos: migration aditiva exige aplicação antes do runtime; evitar concorrência de publicação. Rascunho não é contrato ativo e não alimenta mensalidades108 nesta parcela. Ligação operacional e ativação são etapas seguintes com validação do vínculo e versão. Sem alterações nos dados reais, no GCP ou nas integrações legadas.

## Validação realizada
Em 02/11/2026: pnpm verificar 40/40 tarefas; PostgreSQL real 17 testes API e 2 CRM; navegador desktop/celular 2/2 na jornada de rascunho; Knip obrigatório do CI passou; lockfile congelado offline passou. Knip completo ainda aponta exports/tipos preexistentes fora desta parcela. O teste unitário de saúde da parcela anterior foi incluído explicitamente no comando do site (antes só a jornada do navegador cobria essa tela).

Publicação pendente do responsável único: incorporar base MFA vigente, revisar novo prefixo portal.locacao e aplicar migration antes do runtime. Não habilitar emissão, assinatura, repasse ou contrato ativo. A lista mostra no máximo 100 contratos recentes; histórico, 50 eventos recentes.
