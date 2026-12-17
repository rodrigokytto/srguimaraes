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
06h20  Cloud Scheduler guimaraes-leiloes  → POST /leiloes/radar        (leilões da Caixa)
06h40  Cloud Scheduler guimaraes-mercado  → Cloud Workflows guimaraes-mercado
         GET  /mercado/fontes
         POST /mercado/coletar/:fonte     (uma por fonte, até 3 por vez, com nova tentativa)
         POST /mercado/rotina             (índice do dia, sentinela, analista, avisos)
```

Sem o Workflows (variável `MERCADO_ETAPAS` vazia), o `/leiloes/radar` coleta as fontes rápidas (acervo, Caixa,
KCF, OLX, Denilson) e roda a rotina. Os sites de concorrentes, mais lentos, entram só pelo Workflows.

## Fontes de concorrentes

Levantamento de 23/10/2026, conferido com coleta real no mesmo dia (8 fontes lendo). Entram só sites com listagem pública estática e robots.txt que permite leitura.
O robô se identifica (`GuimaraesRadar/1.0`), espera entre páginas e lê no máximo 40 anúncios por site por dia.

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

## Concorrentes que não entram por robô: captura do corretor

Pesquisa de 23/10/2026 sobre os sites bloqueados:
- **Kenlo/InGaia** (Moradda, Nova Negócios, Bento): o robots.txt libera só buscadores (Google, Bing etc.) e
  assistentes de IA acionados por uma pessoa. Qualquer outro robô fica com `Disallow: /`.
- **Andreia Barela** (Widesys): `Disallow: /` para todos, exceto o Google.
- **Blessed, TGA e Contrat**: recusam leitura automática.

Contornar com outro user-agent, proxy ou navegador automatizado está fora de cogitação.

Os portais também não servem como fonte:
- ZAP, VivaReal e Imovelweb respondem 403 a robôs.
- O Chaves na Mão tem um servidor MCP público, mas os termos de uso proíbem coleta automatizada.
- O Grounding do Google (Gemini) proíbe guardar os resultados em banco.

O caminho é a **captura assistida**, em `/plataforma/mercado`:
1. O corretor abre o anúncio, copia o texto da página e cola com o link.
2. O servidor não busca nada. Antes de qualquer leitura, tira telefone, e-mail, CPF, CRECI e links de WhatsApp.
3. A plataforma sugere tipo, operação, preço, área, cidade, bairro, quartos, suítes, banheiros, vagas e
   condomínio.
4. O corretor confere e salva. O texto colado nunca é guardado.
5. O anúncio entra no radar como fonte `captura`, com o nome comercial do concorrente, e aparece no comparativo
   do grafo com esse nome. Vale 30 dias sem nova captura.
6. Permissão: `imobiliaria.imovel.gravar`.

## Construtoras e lançamentos

Construtoras quase não publicam preço. A fonte é a dos **dados abertos do Minha Casa Minha Vida** (Ministério
das Cidades, publicação no mínimo trimestral, página "Bases de dados do Programa Minha Casa, Minha Vida"):
- **Empreendimentos subsidiados** (`mcmv_subsidiado_*.zip`): construtora, unidades, situação, modalidade e valor
  contratado. Daí sai o valor por unidade. Exemplo: Lorenzetti, Edifício Residencial Solaris I e II, Tangará,
  2024, 192 + 192 unidades, cerca de R$ 163 mil por unidade.
- **Financiamentos FGTS** (`mcmv_financ_sintetico_*.zip`): unidades, valor financiado e subsídio por município,
  mês e faixa de renda. A tela mostra os últimos 12 meses publicados e os últimos anos. O valor financiado não é o
  preço de tabela, mas é a melhor referência pública do imóvel novo.
- **Catálogo dos sites** que permitem robôs (hoje a Lorenzetti): status (pronto, em obras, loteamento), quartos e
  metragem, sem preço. A Elevare faz obra sob encomenda e não tem estoque; para ela a referência é o custo do m²
  (SINAPI).

Como funciona:
- A coleta (`leiloes_construtoras`) roda com o radar diário. Os ZIPs são lidos em fluxo, e só ficam as cidades do
  radar.
- O CNPJ não é guardado.
- Aparece na tela `/plataforma/mercado`, nos insights da região do comparativo e na ferramenta de agente
  `mercado_construtoras` (só leitura).
- A base analítica por contrato fica em `cidades.gov.br`. Ela não entra por enquanto, porque a sintética já
  responde por cidade.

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
- Endereços e números ficam no Secret Manager (`guimaraes-equipe-emails`, `guimaraes-equipe-whatsapp`). A resposta
  da API e os registros guardam só a contagem.

## Configurar e ativar pela plataforma (sem Terminal)

Em **Integrações** (`/plataforma/integracoes`), seção **WhatsApp interno (WAHA) e e-mail da equipe** (permissão
`integracoes.verificar`). A tela Mercado do dia mostra o estado dos avisos e um atalho para lá.
A tela segue quatro passos, todos visíveis:
1. **Quem recebe:** WhatsApps e e-mails da equipe.
2. **WhatsApp que envia:** o servidor WAHA da Guimarães já vem configurado pelo serviço (endereço em `WAHA_URL`,
   chave no Secret Manager `guimaraes-waha-chave`); a tela mostra "Servidor WAHA da empresa já configurado" e não
   pede nada. Sem servidor no serviço, a tela pede endereço HTTPS, sessão e chave (cifrada, só "guardada" depois).
   E-mail por SMTP é opcional, no mesmo formulário.
3. **Conectar o aparelho e testar:** "Gerar QR code" cria ou inicia a sessão e mostra o QR (renovado a cada 20 s);
   sem câmera, "Gerar código de pareamento" com o número que envia. "Enviar teste" manda uma mensagem aos canais
   prontos, mesmo com os avisos desligados. Use um número dedicado.
4. **Ligar avisos**, com confirmação: o resumo das 6h20 e os alertas das fontes passam a sair todo dia.
   "Desligar avisos" para tudo na hora.

**Servidor WAHA da Guimarães** (`infra/gcp/producao/waha-guimaraes.sh`): VM `guimaraes-waha` (e2-small, COS) com
WAHA em Docker e sessão em disco persistente, numa rede própria (`guimaraes-waha-rede`, sem ligação com a uisa-vpc) e
sem entrada pela internet. O endereço HTTPS é o Cloud Run `guimaraes-waha-proxy` (certificado do Google), que fala
com a VM pela rede privada. A chave é gerada por `openssl` direto no Secret Manager (`guimaraes-waha-chave`);
ninguém a digita ou vê. É separado do WAHA do Kytto.

Regras:
- Sem configuração na tela, valem as variáveis do serviço (`EQUIPE_*`, `SMTP_*`, `WAHA_*`, `MERCADO_AVISOS`).
- O WAHA só aceita endereço HTTPS público. Localhost, IPs de rede interna e metadados da nuvem são recusados.

**Coleta sem infraestrutura nova:**
- A rodada horária que já existe (`guimaraes-agentes` → `/agentes/rodar`) coleta, a cada hora, a fonte de
  concorrente mais atrasada (sem sucesso há mais de 20 h). Os oito sites cabem numa madrugada.
- O radar das 6h20 (`guimaraes-leiloes`) coleta as fontes rápidas e roda a rotina. Para os concorrentes, a
  sentinela aceita a coleta de ontem.
- O Cloud Workflows (`mercado-autonomo.sh ligar`) continua opcional.

## Publicar e ligar (responsável, no Mac com git e gcloud logados)

Autorizado pelo responsável em 23/10/2026. A publicação e a ligação dos avisos são etapas separadas.

```bash
git -C ~/dev/Imob_facil worktree add ~/dev/Imob_facil-mercado mercado-autonomo
cd ~/dev/Imob_facil-mercado && bash infra/gcp/producao/publicar-mercado-autonomo.sh tudo
```

1. **enviar:** push e PR para o `main`. O merge é da equipe.
2. **imagem:**
   - confere se o commit em produção está contido na branch, o que preserva as publicações do Codex;
   - confere se não há migration nova;
   - constrói a imagem numa cópia limpa.
3. **candidata:**
   - só troca a imagem, sem tráfego: módulos, variáveis e segredos continuam os da produção;
   - testa saúde, tela, agendador, fontes e uma coleta.
4. **promover:** pede `PROMOVER` e troca com etag, detectando publicação paralela. **O `tudo` termina aqui.**

Depois, quando a equipe decidir:
- `publicar-mercado-autonomo.sh ligar`: configura WAHA, equipe e SMTP, depois Workflows, Scheduler e
  Monitoring, e roda um teste. **Nenhuma mensagem sai**, porque os avisos ficam desligados até
  `MERCADO_AVISOS=ligado`.
- `mercado-autonomo.sh avisos-ligar`: pede `LIGAR`. Só a partir daí o resumo e os alertas vão para a equipe.
  `avisos-desligar` para os envios.

Para voltar o site: `publicar-mercado-autonomo.sh voltar <revisão anterior>`.

## Tela

Em `/plataforma/mercado` (menu "Mercado do dia"):
- números do dia, fontes com problema e o que mudou;
- tarefas de preço com "Aprovar ajuste" e "Manter preço";
- histórico das tarefas decididas;
- nossas unidades contra a faixa, com link para o grafo;
- situação dos avisos.
