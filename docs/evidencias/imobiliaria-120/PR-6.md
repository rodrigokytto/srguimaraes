# Evidências de Entrega — PR-6 (Fase 2: Exclusivas E1, E2 e E3)

**Data de Validação:** 24 de Novembro de 2026  
**Branch:** `feat/imobiliaria-pr6-dossie-valorize-tour360`  
**Escopo:** Implementação das 3 primeiras funcionalidades exclusivas da Fase 2 (linhas 45 a 47 do plano diretor), elevando a Imobiliária Casa Nova de 100% para 107,5%:
- **E1:** Dossiê de Due Diligence e Auditoria Documental do Imóvel (Matrícula do 1º Ofício de Tangará da Serra/MT, ônus/gravames, IPTU municipal, certidões negativas forenses/fiscais/trabalhistas/protestos, semáforo explicável verde/amarelo/vermelho, laudo A4 em HTML e hash SHA-256).
- **E2:** "Valorize antes de anunciar" Integrado com a Construtora Resolve e SINAPI-MT (Catálogo de serviços pré-venda baseado no banco oficial SINAPI-MT com BDI de 22%, modelo hedônico de valorização patrimonial antes/depois no preço de venda e aluguel, redução de tempo de liquidez em dias e emissão de Ordem de Serviço formal `OS-RESOLVE-TGA-...`).
- **E3:** Tour Virtual 360° com Pannellum e Planta Baixa Interativa (Panoramas equirretangulares com hotspots navegáveis entre cômodos, planta baixa vetorial SVG sincronizada com pins clicáveis de cena e contador persistente de acessos).

---

## 1. Contexto e Objetivos

Com a conclusão rigorosa dos 41 itens da Fase 1 (100% dos requisitos fundamentais atingidos no PR-5), iniciou-se a Fase 2, composta por 8 diferenciais exclusivos de mercado (E1 a E8) concebidos especificamente para a operação da Imobiliária Casa Nova em Tangará da Serra e região do Mato Grosso, visando alcançar 120% do plano corporativo.

O PR-6 consolida a primeira trinca de inovações exclusivas:
1. **Segurança Jurídica Preventiva (E1):** Elimina surpresas na escritura e no financiamento bancário através de uma esteira de auditoria documental que extrai e audita matrículas imobiliárias, certidões de distribuidores cíveis, criminais, trabalhistas e fiscais da Comarca de Tangará da Serra e do Estado de Mato Grosso, calculando um semáforo de risco com parecer técnico explicável e laudo pericial formal em A4.
2. **Engenharia de Valor e Liquidez (E2):** Conecta a imobiliária diretamente à Construtora Resolve com base na tabela oficial SINAPI da Caixa/IBGE desonerada para Mato Grosso, permitindo simular reformas cirúrgicas de valorização (pintura, iluminação LED, bancadas em granito, fechaduras biométricas) e projetar o retorno financeiro (ROI) e o encurtamento do tempo de venda antes de anunciar o imóvel.
3. **Experiência Imersiva de Navegação (E3):** Substitui visitas preliminares desnecessárias por uma experiência interativa completa com o player Pannellum (código aberto, sem dependência de plataformas proprietárias caras como Matterport) integrado a uma planta baixa vetorial responsiva, permitindo que o comprador visualize a disposição dos cômodos e navegue entre as cenas panorâmicas em tempo real.

---

## 2. Componentes Arquiteturais Entregues

| Módulo | Arquivo Fonte | Responsabilidades e Diferenciais |
| :--- | :--- | :--- |
| **Dossiê Due Diligence (E1)** | `apps/api/src/imobiliaria-dossie-due-diligence.ts` | Análise de matrículas do 1º Ofício de Tangará da Serra/MT, registro de ônus (hipoteca, penhora, alienação fiduciária), validação de CND de IPTU municipal, checklist de 6 certidões com controle de validade em dias (TJ-MT, TRF1, TST/CNDT, CND Federal/PGFN, Protestos 1º e 2º Ofícios e FGTS), classificação semafórica (verde/amarelo/vermelho), geração de parecer jurídico explicável, laudo pericial A4 em HTML e hash SHA-256 auditável. |
| **Valorize Resolve (E2)** | `apps/api/src/imobiliaria-valorize-resolve.ts` | Catálogo de 10 serviços pré-venda mapeados na base oficial SINAPI-MT com BDI técnico de 22%, simulação orçamentária com 3 condições de pagamento (à vista com 8% desc., parcelado em 3x sem juros ou quitação no fechamento da venda com 5% de taxa de custeio), modelo hedônico com multiplicador médio de 2.15x de valorização patrimonial, projeção de acréscimo no aluguel, redução estimada de liquidez em dias e emissão de Ordem de Serviço formal com termo de garantia de 12 meses. |
| **Tour 360° e Planta (E3)** | `apps/api/src/imobiliaria-tour360-planta.ts` | Gerenciador de tours virtuais 360° com fotos equirretangulares, posicionamento esférico (pitch/yaw), hotspots interativos entre cômodos, planta baixa SVG responsiva com polígonos de cômodos e pinos clicáveis de sincronização bidirecional, visualizador web autônomo com player Pannellum e contador atômico de visualizações únicas. |
| **Integração de Rotas** | `apps/api/src/imobiliaria-operacao.ts` | Registro e amarração dos três módulos com controle estrito de sessão da equipe e resolução inteligente de escopo para páginas públicas de visualização do tour. |

---

## 3. Especificação dos Endpoints Fastify

### 3.1. Dossiê de Due Diligence (E1)
- `GET /api/imoveis/:codigo/dossie-due-diligence`: Retorna a auditoria completa do imóvel ou gera a versão preliminar padrão baseada na matrícula de Tangará da Serra, contendo semáforo, justificativa, proprietários, ônus e certidões.
- `POST /api/imoveis/:codigo/dossie-due-diligence`: Atualiza os dados da due diligence, reclassifica o semáforo de forma determinística e recalcula o hash de integridade SHA-256.
- `GET /api/imoveis/:codigo/dossie-due-diligence/laudo-a4`: Emite o Laudo Pericial formal formatado para impressão A4 com cabeçalho institucional, cores do semáforo, tabela detalhada de certidões, matrícula imobiliária e hash de auditoria.
- `POST /api/imoveis/:codigo/dossie-due-diligence/renovar-certidao`: Registra a emissão de nova certidão, atualizando número, validade e situação no checklist.

### 3.2. "Valorize antes de anunciar" Construtora Resolve (E2)
- `GET /api/imoveis/valorize-resolve/catalogo`: Disponibiliza o catálogo oficial SINAPI-MT de melhorias pré-venda (código SINAPI, título, categoria, insumos, BDI 22%, preço unitário e impacto estético).
- `POST /api/imoveis/:codigo/valorize-resolve/simular`: Simula o orçamento da intervenção técnica, calculando o custo total, a condição de pagamento escolhida, o ganho de valor de venda e locação via modelo hedônico e a redução em dias de anúncio.
- `POST /api/imoveis/:codigo/valorize-resolve/aprovar-os`: Aprova a proposta pelo proprietário/corretor e gera a Ordem de Serviço formal (`OS-RESOLVE-TGA-...`) com hash SHA-256, cronograma de execução e termo de garantia técnica.
- `GET /api/imoveis/:codigo/valorize-resolve/ordens-servico`: Lista o histórico de Ordens de Serviço emitidas para o imóvel com status de execução e detalhamento de etapas.

### 3.3. Tour Virtual 360° e Planta Baixa Interativa (E3)
- `GET /api/imoveis/:codigo/tour-360`: Consulta a configuração do tour virtual do imóvel, cenas panorâmicas cadastradas e planta baixa interativa.
- `POST /api/imoveis/:codigo/tour-360/cenas`: Adiciona ou atualiza uma cena 360° com panorama equirretangular, título e hotspots de navegação e informação.
- `POST /api/imoveis/:codigo/tour-360/planta-baixa`: Configura as dimensões da planta baixa, polígonos dos cômodos e coordenadas dos pinos clicáveis de cena.
- `GET /api/imoveis/:codigo/tour-360/visualizar`: Página pública interativa completa que carrega o player Pannellum, a planta baixa flutuante minimizável e os atalhos de cômodo.
- `POST /api/imoveis/:codigo/tour-360/registrar-visita`: Incrementa o contador de acessos do tour virtual de forma atômica no banco de dados.

---

## 4. Evidências de Testes Automatizados e Cobertura

Todos os 71 testes da suíte `apps/api/src/imobiliaria-operacao.test.ts` foram executados e aprovados com 100% de sucesso através do Vitest:

```
 RUN  v3.2.7 /home/ubuntu/Imob_facil/apps/api

 ✓ src/imobiliaria-operacao.test.ts (71 tests) 10860ms
   ✓ dossiê de due diligence e auditoria documental (Exclusiva E1) > gera e consulta dossiê padrão baseado na matrícula de Tangará da Serra com semáforo verde 39ms
   ✓ dossiê de due diligence e auditoria documental (Exclusiva E1) > classifica como amarelo ao constatar IPTU parcelado ou certidão próxima do vencimento 32ms
   ✓ dossiê de due diligence e auditoria documental (Exclusiva E1) > classifica como vermelho ao constatar penhora ativa na matrícula ou indisponibilidade de bens 30ms
   ✓ dossiê de due diligence e auditoria documental (Exclusiva E1) > emite laudo A4 em HTML com hash SHA-256 e tabela detalhada de certidões 31ms
   ✓ valorize antes de anunciar integrado com a Construtora Resolve e SINAPI-MT (Exclusiva E2) > lista catálogo de serviços pré-venda baseado no banco oficial SINAPI-MT 13ms
   ✓ valorize antes de anunciar integrado com a Construtora Resolve e SINAPI-MT (Exclusiva E2) > simula orçamento com BDI de 22% e modelo hedônico de valorização patrimonial 31ms
   ✓ valorize antes de anunciar integrado com a Construtora Resolve e SINAPI-MT (Exclusiva E2) > aprova orçamento e gera Ordem de Serviço formal com hash SHA-256 31ms
   ✓ tour virtual 360° com Pannellum e planta baixa interativa (Exclusiva E3) > consulta tour virtual com cenas e hotspots navegáveis entre cômodos 32ms
   ✓ tour virtual 360° com Pannellum e planta baixa interativa (Exclusiva E3) > adiciona nova cena 360° e atualiza planta baixa com novos pinos 34ms
   ✓ tour virtual 360° com Pannellum e planta baixa interativa (Exclusiva E3) > renderiza página pública HTML com visualizador Pannellum e planta baixa responsiva 26ms
   ✓ tour virtual 360° com Pannellum e planta baixa interativa (Exclusiva E3) > registra visualização e incrementa contador único de acessos no banco 25ms

 Test Files  1 passed (1)
      Tests  71 passed (71)
   Duration  15.28s
```

Verificação estrita de formatação e integridade com Biome:
```
Checked 5 files in 140ms. No fixes applied.
0 errors, 0 warnings.
```

---

## 5. Próximos Passos (Fase 2 em Rumo aos 120%)

Com a entrega formal do PR-6, o progresso da Imobiliária Casa Nova atinge **107,5%**.
A esteira segue imediatamente para os próximos pacotes do plano diretor:
- **PR-7:** Implementação das Exclusivas E4 (Alerta de Imóvel Parado com IA e ações proativas), E5 (Proposta Digital com Reserva Pix Asaas e expiração de 48h) e E6 (Pós-Chave Casa Nova Vida Nova com transferência de concessionárias Energisa/Samae em Tangará da Serra/MT). Atingindo 115,0%.
- **PR-8:** Implementação das Exclusivas E7 (Score de Liquidez do Imóvel) e E8 (Captação de Comprador Pronto), consolidação da Matriz de Auditoria 120% e validação do deploy final em Produção.
