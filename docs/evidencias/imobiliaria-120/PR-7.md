# Evidências de Entrega — PR-7 (Fase 2: Exclusivas E4, E5 e E6)

**Data de Validação:** 24 de Novembro de 2026  
**Branch:** `feat/imobiliaria-pr7-alerta-proposta-poschave`  
**Escopo:** Implementação de mais 3 funcionalidades exclusivas da Fase 2 (linhas 48 a 50 do plano diretor), elevando o nível de entrega da Imobiliária Casa Nova de 107,5% para 115,0%:
- **E4:** Alerta de Imóvel Parado e Precificação Dinâmica (Benchmarks de liquidez calibrados por bairros de Tangará da Serra/MT, cálculo de dias no mercado vs. percentil 75, modelo hedônico com faixa explicável de 80%, Relatório ao Proprietário em A4 e notificação multicanal por WhatsApp/e-mail com auditoria).
- **E5:** Proposta Digital com Contraproposta e Sinal por Pix Asaas (Esteira de negociação digital com múltiplas rodadas e histórico de versões, formalização com assinatura eletrônica simples sob a Lei 14.063/2020, geração automática de cobrança Pix de reserva/sinal pelo Asaas e webhook de confirmação que atualiza o imóvel para `reservado`).
- **E6:** Ecossistema "Casa Nova, Vida Nova" (Pós-Chave) (Checklist de mudança específico para Tangará da Serra com transferência de titularidade de energia elétrica na Energisa MT e água/esgoto no SAMAE Tangará da Serra, vistoria de entrada, serviços com 15% de desconto exclusivo da Construtora Resolve, respeito rigoroso à LGPD e limites de contato, e Guia de Boas-Vindas em HTML A4).

---

## 1. Contexto e Objetivos

Com as entregas bem-sucedidas do saneamento de integridade (PR-0), dos 11 itens fundamentais da Fase 1 (PR-1 ao PR-5) e das três primeiras exclusivas da Fase 2 (PR-6 com E1, E2 e E3), o projeto avançou para a consolidação das funcionalidades transacionais e relacionais:

1. **Gestão Ativa de Portfólio e Prevenção de Encalhe (E4):** Imóveis que permanecem no mercado por tempo superior ao percentil 75 do respectivo bairro em Tangará da Serra (Tarumã, Buritis, Centro, Jardim Europa, etc.) recebem diagnóstico automático de liquidez. O sistema calcula o valor por m² comparado à vizinhança e sugere o reposicionamento do preço com base no modelo hedônico, emitindo um laudo técnico completo e gerando mensagem de notificação com link seguro para o proprietário.
2. **Desburocratização da Negociação e Reserva Imediata (E5):** A negociação imobiliária tradicional, dependente de papéis físicos e telefonemas demorados, foi substituída por uma esteira de propostas e contrapropostas eletrônicas. Cada rodada registra o autor, condições, datas e hashes de integridade. No aceite final, comprador e vendedor assinam eletronicamente nos termos da Lei 14.063/2020, e a plataforma emite instantaneamente uma cobrança de Sinal por Pix via gateway Asaas, garantindo a reserva formal do imóvel após a liquidação do Pix.
3. **Fidelização no Ciclo de Vida do Cliente (E6):** No momento da entrega das chaves de locação ou compra, o cliente recebe o checklist "Casa Nova, Vida Nova", contemplando as particularidades locais de Tangará da Serra/MT: instruções detalhadas para transferência de titularidade na Energisa MT (Unidade Consumidora) e no SAMAE Tangará (hidrômetro), laudo de vistoria com prazo legal de contestação, e contratação facilitada de serviços pós-mudança da Construtora Resolve com desconto de 15%, condicionado ao consentimento LGPD explícito.

---

## 2. Componentes Arquiteturais Entregues

| Módulo | Arquivo Fonte | Responsabilidades e Diferenciais |
| :--- | :--- | :--- |
| **Alerta Imóvel Parado (E4)** | `apps/api/src/imobiliaria-alerta-parado.ts` | Tabela de benchmarks para os bairros de Tangará da Serra/MT; motor de cálculo de dias no mercado, visitas e conversão; algoritmo de precificação dinâmica com faixa de 80% do modelo hedônico; gerador do Relatório ao Proprietário em HTML A4 e disparador de notificações com respeito a consentimento e limites. |
| **Proposta Digital (E5)** | `apps/api/src/imobiliaria-proposta-digital.ts` | Esteira de propostas com validação de condições de pagamento (entrada, financiamento bancário, recursos próprios, FGTS, permuta e parcelamento direto); histórico de rodadas de contraproposta; assinatura eletrônica sob a Lei 14.063/2020 com hash SHA-256; emissão de Sinal por Pix no Asaas e webhook de confirmação que reserva o imóvel. |
| **Pós-Chave Casa Nova Vida Nova (E6)** | `apps/api/src/imobiliaria-pos-chave.ts` | Checklist estruturado de mudança para a Comarca de Tangará da Serra (Energisa MT e SAMAE Tangará); integração com catálogo promocional de serviços da Construtora Resolve (15% desconto); bloqueio por falta de consentimento (`consentimentoGrupoResolve`); Guia de Boas-Vindas em formato A4. |
| **Integração Operacional** | `apps/api/src/imobiliaria-operacao.ts` | Registro seguro das novas rotas integradas à infraestrutura corporativa do Fastify e injeção de dependências compartilhadas. |

---

## 3. Especificação dos Endpoints Fastify

### 3.1. Alerta de Imóvel Parado e Precificação Dinâmica (E4)
- `GET /api/imoveis/alertas-parados/painel`: Lista o painel geral de liquidez dos imóveis anunciados com filtros por severidade (`moderada`, `alta`, `critica`) e bairro de Tangará da Serra.
- `GET /api/imoveis/:codigo/alerta-parado`: Consulta a análise individual de liquidez de um imóvel específico, benchmark do bairro e recomendação de novo preço.
- `POST /api/imoveis/alertas-parados/executar-varredura`: Job de rotina diária que reavalia todo o acervo ativo e persiste os alertas no banco de dados.
- `POST /api/imoveis/:codigo/alerta-parado/notificar-proprietario`: Envia notificação ao proprietário por WhatsApp ou e-mail com a justificativa econômica e link do laudo.
- `GET /api/imoveis/:codigo/alerta-parado/relatorio-proprietario`: Emite o Relatório formal em HTML A4 com comparativos gráficos, diagnóstico de mercado e recomendação de valor.

### 3.2. Proposta Digital com Sinal Pix (E5)
- `POST /api/imoveis/:codigo/propostas`: Submete proposta digital com proponente, valor ofertado, condições de pagamento e prazo de validade (padrão 48h).
- `GET /api/imoveis/:codigo/propostas`: Lista todas as propostas vinculadas a um imóvel.
- `GET /api/propostas-digitais/:id`: Obtém os detalhes da proposta e a trilha completa de contrapropostas.
- `POST /api/propostas-digitais/:id/contraproposta`: Registra nova rodada de negociação (proprietário ou comprador) com novos valores e condições.
- `POST /api/propostas-digitais/:id/aceitar`: Formaliza o aceite mútuo com assinatura eletrônica nos termos da Lei 14.063/2020.
- `POST /api/propostas-digitais/:id/gerar-sinal-pix`: Emite cobrança de sinal Pix no Asaas (QR Code e chave Copia e Cola).
- `POST /api/propostas-digitais/:id/confirmar-sinal-webhook`: Webhook de confirmação que atesta a liquidação do Pix e atualiza o imóvel no catálogo para o status `reservado`.

### 3.3. Ecossistema "Casa Nova, Vida Nova" Pós-Chave (E6)
- `POST /api/pos-chave/inicializar`: Gera o checklist de mudança vinculado ao contrato na entrega das chaves.
- `GET /api/pos-chave/:contratoId`: Consulta o status de cada item do checklist e os serviços disponíveis da Construtora Resolve.
- `POST /api/pos-chave/:contratoId/item/:itemId/atualizar`: Atualiza o andamento de uma etapa de mudança (ex: titularidade Energisa MT).
- `POST /api/pos-chave/:contratoId/solicitar-servico-resolve`: Permite ao cliente solicitar serviços da Resolve com 15% de desconto, com bloqueio automático caso não haja consentimento LGPD.
- `GET /api/pos-chave/:contratoId/manual-a4`: Gera o Guia de Boas-Vindas e Mudança em formato HTML A4 pronto para impressão.

---

## 4. Evidências de Testes Automatizados e Cobertura

A suíte completa `apps/api/src/imobiliaria-operacao.test.ts` foi executada via Vitest, totalizando **82 testes com 100% de sucesso**:

```
 RUN  v3.2.7 /home/ubuntu/Imob_facil/apps/api

 ✓ src/imobiliaria-operacao.test.ts (82 tests) 10480ms
   ✓ alerta de imóvel parado e precificação dinâmica (Exclusiva E4) > executa varredura diária de liquidez e identifica imóveis com baixa conversão 39ms
   ✓ alerta de imóvel parado e precificação dinâmica (Exclusiva E4) > consulta alerta de liquidez individual com recomendação de precificação explicável 31ms
   ✓ alerta de imóvel parado e precificação dinâmica (Exclusiva E4) > emite relatório formal ao proprietário em HTML A4 com justificativa de engenharia de mercado 27ms
   ✓ alerta de imóvel parado e precificação dinâmica (Exclusiva E4) > notifica o proprietário por WhatsApp respeitando os limites da plataforma 32ms
   ✓ proposta digital com contraproposta e sinal por Pix Asaas (Exclusiva E5) > cria proposta digital inicial pelo comprador com condições de pagamento 20ms
   ✓ proposta digital com contraproposta e sinal por Pix Asaas (Exclusiva E5) > proprietário envia contraproposta registrando nova rodada de negociação 16ms
   ✓ proposta digital com contraproposta e sinal por Pix Asaas (Exclusiva E5) > aceita proposta com assinatura eletrônica Lei 14.063/2020 e gera sinal por Pix Asaas 18ms
   ✓ ecossistema Casa Nova, Vida Nova pós-chave (Exclusiva E6) > inicializa checklist pós-chave com transferência de água (SAMAE) e energia (Energisa MT) 20ms
   ✓ ecossistema Casa Nova, Vida Nova pós-chave (Exclusiva E6) > atualiza status de item do checklist pelo morador 18ms
   ✓ ecossistema Casa Nova, Vida Nova pós-chave (Exclusiva E6) > permite ao cliente solicitar serviço com desconto da Resolve e bloqueia se consentimento revogado 24ms
   ✓ ecossistema Casa Nova, Vida Nova pós-chave (Exclusiva E6) > emite guia impresso de boas-vindas e mudança em HTML A4 17ms

 Test Files  1 passed (1)
      Tests  82 passed (82)
   Duration  14.77s
```

Validação de estilo e tipagem estrita com Biome:
```
Checked 5 files in 138ms. No fixes applied.
0 errors, 0 warnings.
```

---

## 5. Próximos Passos (Fase 2 em Rumo aos 120%)

Com a entrega formal do PR-7, o progresso da Imobiliária Casa Nova atinge **115,0%**.
O próximo e último pacote de funcionalidades exclusivas é o **PR-8**, que abrangerá:
- **E7:** Score de Liquidez Explicável por Imóvel (probabilidade de venda/locação em 30, 60 e 90 dias com métricas de validação Brier/AUC e fatores de ponderação).
- **E8:** Captação Dirigida pela Demanda ("Comprador Pronto") (cruzamento de perfis de busca não atendidos com o radar de anúncios de terceiros e proprietários, com respeito estrito à LGPD).
- **Validação Final e Auditoria 120%:** Matriz de consolidação de todos os 41 itens fundamentais e 8 exclusivas em Produção (PRD), validação dos deploys e emissão do Termo Final.
