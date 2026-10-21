# Site e painel da imobiliária

Site público e painel da equipe das imobiliárias do grupo. A primeira é a **Casa Nova Imóveis** (Tangará da Serra - MT, CRECI J 6949), que hoje usa o site em casanovaimoveistga.com.br.

O mesmo código atende qualquer imobiliária: marca (cores, logo), contatos, domínios e taxa de financiamento vêm da configuração do site no módulo `imobiliaria` (`packages/mod-imobiliaria`). O site descobre qual imobiliária é pelo domínio.

## Rodando

```bash
pnpm install
pnpm dev:api          # API em :3000, com o acervo de demonstração da Casa Nova
pnpm dev:site         # site em http://localhost:5173  ·  painel em /painel (senha: casanova2026)
```

Produção (um serviço só): `pnpm --filter @plataforma/site-imobiliaria build` e suba a API com `SITE_DIR=apps/site-imobiliaria/dist`. A API serve o site, o `sitemap.xml`, o `robots.txt` e o feed dos portais.

| Variável | Para quê |
|---|---|
| `IMOB_REPOSITORIO=postgres` | Grava no Postgres (`DATABASE_URL`); sem ela roda em memória com a demonstração |
| `IMOB_SENHA_PAINEL` | Senha do painel (obrigatória em produção) |
| `PAINEL_SEGREDO` | Chave que assina o login do painel |
| `SITE_URL_PUBLICA` | Endereço público, usado nos links do feed e do sitemap |

Migration do banco: `packages/mod-imobiliaria/migrations/0001_imobiliaria.sql`.

## O que tem

**Site**
- Busca em forma de frase na página inicial ("Quero comprar uma casa no Parque do Bosque até R$ 800 mil"), com a contagem ao vivo. Quando não há resultado, o botão vira "Encomendar este imóvel".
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
