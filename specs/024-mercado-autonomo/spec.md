# Mercado regional autônomo (onda A)

Pedido (23/10/2026): seguir a implantação em ondas recomendada no levantamento de agentes do GCP e repositórios
abertos, com as decisões do responsável:
1. avisos por e-mail e WhatsApp, com template próprio; WhatsApp pelo servidor WAHA que a empresa já tem no GCP;
2. Gemini/Vertex como reserva e análise conversacional no BigQuery (onda B);
3. usar Google Maps Platform, pago dentro do GCP (onda C);
4. não convidar concorrentes para parceria; ganhar vantagem lendo o que é público, de imobiliárias e também de
   construtoras;
5. (sem pedido de LAI);
6. o agente só propõe mudança de preço; quem aprova é a equipe.

## Aceite
- **Coleta por etapas:** um fluxo diário (Cloud Workflows, 6h40 Cuiabá) chama `/mercado/coletar/:fonte` para cada
  fonte, até 3 em paralelo, com nova tentativa; a falha de uma fonte não para as outras e preserva os dados
  anteriores. Depois chama `/mercado/rotina`. Rotas protegidas pelo token do agendador.
- **Concorrentes:** imobiliárias e construtoras da região com site próprio e listagem pública: Golin, HC,
  Consorte, Portal do Cerrado (Tangará); Kalari e Casarão, que inclui lançamentos (Sapezal); Brolio
  (Campo Novo do Parecis); Casa E Cia (Diamantino).
  - robots.txt é respeitado em cada caminho; sem login, cookie ou JavaScript.
  - Pausa entre páginas; até 40 anúncios por site por dia.
  - Só entram campos do imóvel. Nome, telefone e e-mail do anunciante nunca são lidos.
  - Sites que proíbem robôs (Kenlo/InGaia: Moradda, Nova Negócios, Bento; Andreia Barela; Blessed, TGA Imóveis, Contrat) ficam de
    fora.
- **Sentinela:** alerta quando uma fonte falha, não coleta no dia ou cai mais de 50% contra a mediana dos últimos 7
  dias (com pelo menos 3 dias de histórico).
- **Analista:**
  - fotografia diária das nossas unidades contra a faixa do mercado (p25–p75);
  - o que mudou desde ontem (saiu da faixa, voltou, novos anúncios, quedas de preço);
  - tarefa de preço quando a unidade está há 7 dias seguidos acima da faixa e ao menos 15% acima da mediana. A
    tarefa sugere o teto da faixa (p75), lista os comparáveis, vale 14 dias e não duplica.
- **Decisão humana:** a tarefa só é aprovada ou recusada por quem tem `imobiliaria.imovel.gravar`, uma única vez,
  com observação. Aprovar não muda o preço: a mudança é feita no cadastro do imóvel.
- **Avisos à equipe:**
  - resumo diário e alerta de fonte com template próprio: WhatsApp curto com link para `/plataforma/mercado`, e
    e-mail HTML com escape;
  - envio por SMTP (TLS 465) e pelo WAHA (`/api/sendText`), uma vez por dia e por chave (idempotente);
  - destinatários só da equipe, vindos do Secret Manager; endereços e números não aparecem em log nem em resposta.
- **Tela `/plataforma/mercado`:** números do dia, fontes com problema, mudanças, tarefas pendentes com aprovar ou
  manter, histórico das decididas, tabela das nossas unidades e situação dos avisos. Leitura exige
  `integracoes.ler`.
- **Infra:** script `infra/gcp/producao/mercado-autonomo.sh`, rodado pelo responsável no próprio Mac. Etapas:
  - `conferir`: acha o WAHA existente;
  - `waha`;
  - `equipe`: segredos digitados, nunca em argumento;
  - `ligar`: Workflows, Scheduler, Monitoring e `MERCADO_ETAPAS=workflows`;
  - `testar`;
  - `desligar`.
- Sem o Workflows, o `/leiloes/radar` (6h20) coleta as fontes rápidas e roda a rotina sozinho.

## Fora do escopo desta onda
- Mudar o preço automaticamente, contatar cliente pelo WAHA e convidar concorrentes.
- BigQuery, Looker Studio, Pub/Sub, MCP de leitura e Vertex (onda B).
- Maps Platform, Overture, deduplicação e previsões (onda C).
