# Reaproveitamento público: dados e documentos

Pesquisa conferida em 21/10/2026. Repositório público não equivale a integração ativa. Licença do projeto e dependências precisam passar pela esteira do monorepo.

| Solução | Licença | Decisão |
|---|---|---|
| [Graphology](https://github.com/graphology/graphology) | MIT | 0.26.0 incorporado ao grafo; armazenamento continua em Postgres com RLS. |
| [PDFKit](https://github.com/foliojs/pdfkit/tree/v0.20.2) | MIT | 0.20.2 incorporado para recibos multipágina. |
| [Apache AGE](https://github.com/apache/age) | Apache-2.0 | Avaliado; extensão não instalada nem habilitada no Cloud SQL. |
| [akretion/nfelib](https://github.com/akretion/nfelib) | MIT | Candidato a serviço fiscal Python nacional; não equivale a emissor configurado. |
| [pdfme](https://github.com/pdfme/pdfme) | MIT | Avaliado para editor de modelos futuro; não incorporado. |
| [Efí SDK Node](https://github.com/efipay/sdk-node-apis-efi) | MIT | Candidato a bancos/Pix; depende de conta e credenciais futuras. |
| [PoC NFS-e nacional](https://github.com/nfe/poc-nfse-nacional) | Sem licença identificada | Não incorporado. |

A seleção final de PDF considera dependências transitivas; versões que adicionavam licenças fora da política do monorepo foram descartadas. Não foram adicionadas exceções à política.

## Padrões e contratos consultados

- [JSON-LD 1.1](https://www.w3.org/TR/json-ld11/) e [PROV-O](https://www.w3.org/TR/prov-o/): exportação com entidades e procedência.
- [Documentação oficial NFS-e](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/apis-prod-restrita-e-producao/apis-prod-restrita-e-producao): ambientes e documentação nacional; validação operacional permanece futura.
- [Focus NFe — emissão municipal](https://doc.focusnfe.com.br/reference/emitir_nfse), [consulta](https://doc.focusnfe.com.br/reference/consultar_nfse), [ambientes](https://doc.focusnfe.com.br/reference/ambiente) e [autenticação](https://doc.focusnfe.com.br/reference/autenticacao): adaptador opcional com referência estável, sem contratação/configuração.
- [Node Crypto](https://nodejs.org/api/crypto.html#cryptoscryptpassword-salt-keylen-options-callback): armazenamento de senhas com scrypt e sal aleatório.
