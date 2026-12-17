# Site e painel da imobiliária

Site público e painel da equipe das imobiliárias do grupo. A primeira é a **Guimarães Imóveis** (Tangará da Serra - MT, CRECI J 6949), que hoje usa o site em guimaraesimoveistga.com.br.

O mesmo código atende qualquer imobiliária: marca (cores, logo), contatos, domínios e taxa de financiamento vêm da configuração do site no módulo `imobiliaria` (`packages/mod-imobiliaria`). O site descobre qual imobiliária é pelo domínio.

## Rodando

```bash
pnpm install
pnpm dev:api          # API em :3000, com o acervo real da Guimarães (355 imóveis)
pnpm dev:site         # site em http://localhost:5173  ·  painel em /painel (senha: a de IMOB_SENHA_PAINEL no seu ambiente local)
```

Produção (um serviço só): `pnpm --filter @plataforma/site-imobiliaria build` e suba a API com `SITE_DIR=apps/site-imobiliaria/dist`. A API serve o site, o `sitemap.xml`, o `robots.txt` e o feed dos portais.

| Variável | Para quê |
|---|---|
| `IMOB_REPOSITORIO=postgres` | Grava no Postgres (`DATABASE_URL`); sem ela roda em memória com o acervo da Guimarães |
| `IMOB_ACERVO=demonstracao` | Troca o acervo real pelos 21 imóveis ilustrativos |
| `IMOB_SENHA_PAINEL` | Senha do painel (obrigatória em produção) |
| `PAINEL_SEGREDO` | Chave que assina o login do painel |
| `SITE_URL_PUBLICA` | Endereço público, usado nos links do feed e do sitemap |

### Ambiente de teste no Google Cloud

```bash
gcloud auth login
bash infra/gcp/guimaraes-teste.sh ID_DO_PROJETO        # região padrão: southamerica-east1 (São Paulo)
```

O script copia as 3.630 fotos para o bucket `ID_DO_PROJETO-guimaraes-fotos` (só as que faltam, pode rodar de novo), gera a imagem no Cloud Build, publica o serviço `guimaraes-teste` no Cloud Run e guarda a senha do painel no Secret Manager. O ambiente de teste não é indexado pelo Google e guarda os pedidos em memória (somem quando o serviço reinicia); para valer, ligar o Postgres (`IMOB_REPOSITORIO=postgres`).

Migration do banco: `packages/mod-imobiliaria/migrations/0001_imobiliaria.sql`.

## Acervo e marca

- **355 imóveis reais** (346 à venda, 9 para alugar) com 3.630 fotos, fichas e descrições, coletados do site atual pelo navegador em 21/10/2026. Estão em `packages/mod-imobiliaria/dados/guimaraes-acervo.json`, gerado por `scripts/gerar-acervo-guimaraes.ts` a partir da coleta (`src/widesys.ts` converte o formato Widesys: tipo, quartos e suítes da ficha ou do texto, áreas, itens como piscina e energia solar, título padronizado, rodapé de contato removido).
- **Logo oficial** em `public/marcas/guimaraes/` (original e versão branca). O arquivo do site atual tem só 329×100 px: vale pedir o vetor.
- As fotos ainda apontam para o armazenamento do fornecedor atual. Antes de desligar o site antigo, é preciso copiá-las para o nosso armazenamento.

## O que tem

**Site**
- **Busca escrita do jeito da pessoa**: "casa 3 quartos com piscina no Parque do Bosque até 1 milhão" vira filtros na hora, mostrados em chips, com a contagem ao vivo. Sem resultado, leva para "Encomendar este imóvel". Não usa IA externa (`src/linguagem.ts`).
- **Cabe no meu bolso**: a pessoa informa renda e entrada uma vez; cada anúncio mostra a parcela estimada e se cabe no orçamento, e a busca filtra pelo preço máximo.
- **Preço do m² no bairro**: anúncios com preço do m² pelo menos 10% abaixo da mediana dos parecidos no bairro ganham selo, e a página do imóvel mostra a comparação (mínimo de 4 comparáveis).
- **Coleções** na página inicial (primeiro imóvel, com piscina, terrenos, chácaras, alto padrão, aluguel, comercial) com capa real e contagem.
- **Novidades desde a última visita** (data guardada no aparelho).
- Galeria deslizante no celular, barra fixa com preço e "Agendar visita".
- Busca completa: finalidade, tipo, bairro (com contagem), preço, quartos, vagas, financiamento, Minha Casa Minha Vida, código e texto. Os filtros ficam na URL, para compartilhar a busca.
- Página do imóvel: galeria em tela cheia, características, valores, simulação de parcela, mapa aproximado do bairro, parecidos, WhatsApp com o código do imóvel.
- Pedidos com protocolo: agendar visita (dia e período), fazer proposta, tirar dúvida, encomendar imóvel, anunciar imóvel, falar com especialista de crédito, contato.
- Favoritos no aparelho e comparação lado a lado.
- Simulador SAC e Price com renda mínima e gráfico do saldo devedor.
- LGPD: autorização de contato obrigatória, oferta das outras empresas do grupo só com opt-in, página de privacidade, sem rastreadores de terceiros.
- SEO: título, descrição e imagem por página, dados estruturados (RealEstateListing e RealEstateAgent), sitemap.

**Painel** (`/painel`)
- Resumo: pedidos esperando resposta, rascunhos, imóveis mais vistos e imóveis com muita visita e nenhum pedido.
- Imóveis: cadastro com código automático (CA2711), checagem do que falta para publicar, publicar, reservar, vendido, alugado, tirar do ar. Ao publicar, avisa quantos clientes têm encomenda compatível.
- Pedidos: responder no WhatsApp com mensagem pronta, mudar a situação, anotação interna.
- Portais e importação: endereço do feed VRSync (ZAP, Viva Real, OLX) e importação do acervo do sistema atual.

## Reaproveitado do agro-open (Kytto)

A estrutura da loja virtual da Kytto (busca, filtros, esqueleto de carregamento, página de produto, SEO por página, aviso LGPD) foi a base. Na imobiliária o carrinho virou favoritos e comparação, e o checkout virou visita, proposta e encomenda.

## Ainda não tem

- Envio de fotos direto do celular (hoje é por endereço da foto).
- Login individual por corretor (hoje uma senha por imobiliária; o plano é o Keycloak).
- Páginas geradas no servidor para SEO (o site é uma SPA com metadados por página).
- Ligação com Pessoas e CRM: o evento `imobiliaria.lead.recebido` já é publicado; falta o consumidor que unifica o cliente e abre a oportunidade.
