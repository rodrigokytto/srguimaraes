# Plano de evolução integrada
## Contexto
TypeScript estrito, React/Vite, Fastify/tRPC, Drizzle/Postgres. Reaproveitar módulos imobiliária/CRM/portal/dados/construtora. Nenhuma dependência nova prevista. Persistência idempotente de busca usa PK existente, sem migration. Histórico de contratos por função injetada no catálogo, com autorização e valores limitados.
## Constituição
Aprovado: módulos se comunicam por adaptadores; tenant/empresa obrigatórios; sem PII no mapa, URLs ou fixtures reais; sem contatos externos; novas regras com testes; sem alteração de migrations históricas. Publicação via imagem imutável e revisão exata após coordenação.
## Pesquisa
Pesquisa delegada apenas de contratos e lacunas, conforme speckit-plan. Reaproveitar jornada e OCR existentes; seleção revogável e expiração de reserva requerem verificação de persistência e escopo. Não substituir APIs estáveis por simulações.
## Design
Fase1: eventos idempotentes, estimativa delimitada por cidade/UF/idade, origem de campanha com controle explícito e mapa ampliado.
Fase2: histórico confirmado agregado ao mapa, permissão dados.ler e portal.financeiro para valores; fontes indisponíveis permanecem diferentes de zero.
Fase3: integrar filas e jornadas existentes, completar lacunas independentes, suíte sintética, manter matriz EV01–24 com pendências externas/físicas reais.
Fase4: tipos/testes/arquitetura/licenças/CI e ensaio local de produção, backup, candidata0%, leitura autenticada e UI, promoção por revisão exata, validação domínio e recibo.
