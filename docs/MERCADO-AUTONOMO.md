# Mercado regional autônomo

Complementa o [comparativo de mercado](COMPARATIVO-MERCADO.md). A rotina roda todo dia sem ninguém mexer:
1. coleta cada fonte;
2. confere se alguma falhou;
3. compara as nossas unidades com o mercado;
4. propõe ajustes de preço;
5. avisa a equipe por e-mail e WhatsApp.

O agente só propõe. Quem aprova é a equipe, e o preço muda no cadastro do imóvel.

## Como roda

```
06h20  Cloud Scheduler casanova-leiloes  → POST /leiloes/radar        (leilões da Caixa)
06h40  Cloud Scheduler casanova-mercado  → Cloud Workflows casanova-mercado
         GET  /mercado/fontes
         POST /mercado/coletar/:fonte     (uma por fonte, até 3 por vez, com nova tentativa)
         POST /mercado/rotina             (índice do dia, sentinela, analista, avisos)
```

Sem o Workflows (variável `MERCADO_ETAPAS` vazia), o `/leiloes/radar` coleta as fontes rápidas (acervo, Caixa,
KCF, OLX, Denilson) e roda a rotina. Os sites de concorrentes, mais lentos, entram só pelo Workflows.

## Fontes de concorrentes

Levantamento de 23/10/2026, conferido com coleta real no mesmo dia (8 fontes lendo). Entram só sites com listagem pública estática e robots.txt que permite leitura.
O robô se identifica (`CasaNovaRadar/1.0`), espera entre páginas e lê no máximo 40 anúncios por site por dia.

| Fonte | Empresa | Cidade | Como o preço é lido |
|---|---|---|---|
| `golin` | Golin Imobiliária | Tangará da Serra | JSON-LD `Product.offers` (Imobibrasil) |
| `hc` | HC Negócios Imobiliários | Tangará da Serra | `ItemList` na listagem + `RealEstateListing.offers` |
| `consorte` | Consorte Imobiliária | Tangará da Serra | Mesma plataforma da HC (Apresenta.me) |
| `portal-cerrado` | Portal do Cerrado | Tangará da Serra | Texto "Valor: R$" |
| `kalari` | Kalari Negócios Imobiliários | Sapezal | Texto "Valor de venda: R$" (listagem `?pretensao=comprar`) |
| `casarao` | Imobiliária Casarão, com lançamentos | Sapezal | `ItemList` com preço + `Product.offers` |
| `brolio` | Grupo Brolio | Campo Novo do Parecis | Bloco "Características" |
| `casaecia` | Imóveis Casa E Cia | Diamantino | Descrição "VALOR: R$" |

Ficam de fora e não são lidos:
- sites cujo robots.txt proíbe robôs: Grupo Moradda (incorporadora), Nova Negócios e Bento (plataforma
  Kenlo/InGaia), Andreia Barela (Widesys, `Disallow: /`), Blessed, TGA Imóveis e Contrat;
- sites que exigem JavaScript: Patrícia Negócios;
- sites sem preço público: Construtora Lorenzetti, Loteamento Jardim Itália e Elevare;
- sites fora do ar: Imobiliária TDM.

Por decisão do responsável não há convite de parceria. Se um site mudar a estrutura, a sentinela avisa
("Contrato público alterado") e os dados do dia anterior ficam preservados. Para incluir um site, acrescente
uma entrada em `SITES_CONCORRENTES` (`apps/api/src/fonte-concorrentes.ts`) depois de conferir o robots e uma
página de imóvel.

Nunca entram nome, telefone ou e-mail do anunciante, mesmo quando o JSON-LD do site traz esses dados.

## Regras do analista

- Faixa de mercado: p25 a p75 dos comparáveis do mesmo padrão (comparativo do grafo); com menos de 3, não há faixa.
- **Tarefa de preço:** 7 dias seguidos acima da faixa e ao menos 15% acima da mediana. O preço sugerido é o teto
  da faixa (p75). A tarefa vale 14 dias e não se repete enquanto houver outra pendente para a mesma unidade.
- **Sentinela:** fonte com falha hoje, sem coleta hoje ou com queda de volume acima de 50% contra a mediana dos
  últimos 7 dias, com pelo menos 3 dias de histórico.
- Constantes em `REGRAS_ROTINA` (`packages/mod-leiloes/src/rotina-mercado.ts`).

## Avisos à equipe

- **E-mail:** SMTP com TLS direto (porta 465, por exemplo o Google Workspace com senha de app). Texto e HTML com
  escape.
- **WhatsApp:** pelo servidor WAHA da empresa (`POST /api/sendText`, cabeçalho `X-Api-Key`), só para números da
  equipe. É uma decisão do responsável, registrada no CLAUDE.md. Risco: o WAHA não é a API oficial e o número pode
  ser bloqueado pela Meta. Por isso, use um número dedicado; o e-mail continua como canal paralelo.
- **Frequência:** um resumo por dia e um alerta por combinação de fontes com problema. O envio é idempotente: se a
  rotina rodar de novo no mesmo dia, nada se repete.
- Endereços e números ficam no Secret Manager (`casanova-equipe-emails`, `casanova-equipe-whatsapp`). A resposta
  da API e os registros guardam só a contagem.

## Ligar em produção (responsável, no Mac com gcloud logado)

```bash
bash infra/gcp/producao/mercado-autonomo.sh conferir                 # acha o WAHA que já existe no GCP
bash infra/gcp/producao/mercado-autonomo.sh waha https://<waha> default [projects/<n>/secrets/<chave>]
bash infra/gcp/producao/mercado-autonomo.sh equipe                   # digita e-mails, números e SMTP
bash infra/gcp/producao/mercado-autonomo.sh ligar                    # Workflows, Scheduler, Monitoring
bash infra/gcp/producao/mercado-autonomo.sh testar
```

Antes, publique uma versão do site que tenha estas rotas. Para voltar ao modo anterior, use `desligar`.

## Tela

Em `/plataforma/mercado` (menu "Mercado do dia"):
- números do dia, fontes com problema e o que mudou;
- tarefas de preço com "Aprovar ajuste" e "Manter preço";
- histórico das tarefas decididas;
- nossas unidades contra a faixa, com link para o grafo;
- situação dos avisos.
