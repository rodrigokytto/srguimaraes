# Projetos públicos para a mesa de crédito

Pesquisa de 22/10/2026. Não foram enviados dados de clientes, código privado ou documentos aos projetos. Nenhum serviço desses foi instalado ou incorporado como dependência nesta entrega.

| Projeto e fonte primária | Licença observada | Utilidade e decisão |
| --- | --- | --- |
| [Apache Fineract](https://github.com/apache/fineract) · [licença](https://github.com/apache/fineract/blob/develop/APACHE_LICENSETEXT.md) | Apache-2.0 | Core de empréstimos por API; candidato futuro para carteira própria, amortização, contabilização e servicing. Adotar agora exigiria uma nova operação Java, implantação e reconciliação. Nesta entrega: referência arquitetural, sem integração executável. |
| [Apache Fineract Loan Origination](https://github.com/apache/fineract-loan-origination) · [licença](https://github.com/apache/fineract-loan-origination/blob/main/LICENSE.md) | Apache-2.0 | Aplicação, avaliação, fluxo por etapas e revisão. **O README declara prova de conceito GSoC 2026 não pronta para produção.** Referência para máquina de estados; não implantar o código como solução pronta. |
| [Docling](https://github.com/docling-project/docling) · [licença](https://github.com/docling-project/docling/blob/main/LICENSE) | MIT | Candidato para extração de PDF e tabelas no ambiente privado. Código tem licença permissiva; pesos, plugins e respectivas condições devem ser verificados para cada implantação. Extração não autentica o documento nem comprova renda. Não habilitado nesta entrega. |
| [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) · [licença](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE) | Apache-2.0 | OCR candidato para documentos digitalizados; exige avaliação pt-BR, pesos, consumo e revisão humana. Não habilitado nesta entrega. |
| [Form.io renderer](https://github.com/formio/formio.js) · [licença](https://github.com/formio/formio.js/blob/master/LICENSE.txt) | MIT no renderer consultado | Formulários dinâmicos. O licenciamento não se estende automaticamente a outros produtos Form.io. Os formulários existentes já resolvem o fluxo atual; evitar peso e infraestrutura adicional. |

## Reaproveitamento realizado

O maior ganho imediato veio do código da própria plataforma: repositório portal com transação serializada, RLS e separação por empresa, autenticação, PDF privado, formulários acessíveis e simulador SAC/Price existente. A nova mesa implementa um fluxo próprio em TypeScript, com revisão por outra pessoa, versão otimista, histórico de evidências e propostas paralelas por instituição. Não houve cópia de código de terceiros.

## Fronteiras de integração

Não há ligação automática desses projetos com bancos brasileiros, SCR, bureau ou Open Finance. Protocolos, decisões e condições externas são registros manuais identificados na interface. APIs reais exigem contrato, credenciais por empresa, documentação de parceria e homologação posterior. A simulação é estimativa sem seguro, tarifas, indexação ou cálculo de CET; o CET externo é informado pela instituição e registrado como tal.

Não usar repositórios sem licença nem componentes AGPL/GPL/MPL/SSPL/BSL contrários à constituição do projeto. A presença no GitHub e a licença permissiva não comprovam segurança, suporte nem adequação regulatória.
