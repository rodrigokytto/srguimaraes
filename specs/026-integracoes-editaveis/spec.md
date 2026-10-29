# 026 · Integrações editáveis e catálogo público

**Pedido (28/10/2026):** em `/plataforma/integracoes`, todo box deve ser editável; clicar abre a configuração
da integração para ajustar e melhorar; deve ser possível incluir mais integrações, pesquisadas em repositórios
públicos do GitHub.

## O que muda

1. **Todo box abre a configuração.** Clique no cartão (fora de links, botões e campos) ou no botão
   "Configurar". Link direto: `/plataforma/integracoes?configurar=<id>`.
2. **Gaveta de configuração**, por empresa, em cinco partes:
   - **Cartão:** nome, categoria, o que faz, detalhe, como conecta, frequência, base legal e empresas.
     Só o que difere do catálogo é guardado; "Restaurar cartão do catálogo" volta ao padrão.
   - **Conexão:** ligar/desligar, ambiente (teste/produção), endereço HTTPS, conta no fornecedor, nome do
     segredo no cofre e campos próprios de cada integração (ex.: Place ID, Phone number ID, município da NFS-e).
   - **Roteiro:** passos editáveis (um por linha) com marcação de feito, e notas da equipe.
   - **Referências:** documentação oficial e repositórios no GitHub.
   - **Histórico:** quem mudou o quê e quando (nomes dos campos, nunca valores de segredo).
3. **Testar conexão:** IBGE e Banco Central consultam a fonte oficial; integrações do catálogo com consulta
   pública (BrasilAPI) chamam uma URL fixa no código; as demais fazem só a conferência local e **nunca** viram
   "validada" por isso.
4. **Adicionar integração:** catálogo com 20 integrações de repositórios públicos, licença conferida na API do
   GitHub em 28/10/2026 (MIT, Apache-2.0, BSD ou ISC, repositório ativo e não arquivado), ou integração própria
   (repositório precisa ser `https://github.com/dono/projeto`). Integrações da equipe podem ser arquivadas.

## Regras

- Segredo nunca entra na tela nem no banco: o campo recebe só o nome no Secret Manager; o servidor recusa o que
  parece chave (trecho de 20+ letras/dígitos sem separador).
- Edição, teste, inclusão e arquivamento exigem `integracoes.verificar`; quem só tem `integracoes.ler` vê.
- Duas pessoas salvando ao mesmo tempo: a segunda recebe "Outra pessoa salvou" (versão otimista).
- "Configurada" só quando ligada e com os campos obrigatórios; "validada" só com teste real nas últimas 24 h.
- Sem migration: tudo no `integracoes.registro` existente (tipos `config`, `config-historico`, `propria`, `teste`).
- Adicionar não instala dependência: o conector entra depois, por PR com teste e `pnpm licencas`.

## Catálogo (licença conferida em 28/10/2026)

| Integração | Repositório | Licença |
|---|---|---|
| BrasilAPI (CEP, CNPJ, bancos, feriados) | BrasilAPI/BrasilAPI | MIT |
| Validação de documentos brasileiros | brazilian-utils/javascript | MIT |
| Google Agenda | googleapis/google-api-nodejs-client | Apache-2.0 |
| Microsoft 365 (Outlook, Agenda, Teams) | microsoftgraph/msgraph-sdk-javascript | MIT |
| Convite .ics por e-mail | sebbo2002/ical-generator | MIT |
| Mercado Pago (PIX, boleto, cartão) | mercadopago/sdk-nodejs | MIT |
| NFE.io (NFS-e e NF-e) | nfe/client-nodejs | MIT |
| Assinatura digital A1 (ICP-Brasil) | vbuch/node-signpdf | MIT |
| DocuSign | docusign/docusign-esign-node-client | MIT |
| Modelos de contrato em PDF | pdfme/pdfme | MIT |
| OCR de documentos | naptha/tesseract.js | Apache-2.0 |
| Geocodificação própria (OSM) | komoot/photon | Apache-2.0 |
| HubSpot | HubSpot/hubspot-api-nodejs | Apache-2.0 |
| Pipedrive | pipedrive/client-nodejs | MIT |
| Telegram (avisos à equipe) | telegraf/telegraf | MIT |
| Twilio SMS | twilio/twilio-node | MIT |
| Webhooks assinados para parceiros | svix/svix-webhooks | MIT |
| Google Cloud Storage (documentos privados) | googleapis/google-cloud-node | Apache-2.0 |
| Login único SAML | node-saml/passport-saml | MIT |
| Permissões finas (OpenFGA) | openfga/openfga | Apache-2.0 |

Recusados na pesquisa: `cuducos/minha-receita` (arquivado, sem licença declarada), `lealhugui/node-dfe`
(arquivado), `activepieces`, `chatwoot`, `Infisical`, `vault`, `posthog-js`, `web-push`, `maplibre-gl-js`,
`nodemailer` e `pagarme-nodejs-sdk` (licença não declarada como MIT/Apache/BSD/ISC no GitHub),
`facebook-nodejs-business-sdk` (licença própria).

## Validação

- `pnpm verificar`: tipos, testes (mod-integracoes 54/54), arquitetura e licenças sem erro.
- Biome nos arquivos alterados e `knip` sem achados.
- `e2e:portal` 50/50 (desktop e celular), incluindo `integracoes-editaveis.spec.ts`: abre cada box, recusa
  chave no campo de segredo, salva, testa, mostra histórico, adiciona do catálogo e não cria rolagem lateral.
