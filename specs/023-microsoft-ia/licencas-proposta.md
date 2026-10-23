# Decisão requerida antes da ativação

**Exceção restrita autorizada pelo usuário: “Autorizar a exceção restrita”.** Registro da decisão nesta especificação; não é dispensa geral da constituição ou de auditoria do artefato final.

A constituição VI determina: “Recusados: GPL, LGPL, AGPL, MPL, BUSL, SSPL, Elastic, fair-code/Commons Clause, FSL e repositório sem licença.” Os dois projetos principais são MIT, mas a resolução Linux/Python3.12 em requirements.lock tem 141 distribuições; metadados em evidencias/licencas-metadados.json.

## Exceção restrita proposta
Somente para distribuir/operar os projetos solicitados, sob revisão e com LICENSE/NOTICE preservados:

| Pacote | Versão | Licença | Motivo |
| --- | --- | --- | --- |
| agent-framework-core | 1.23.0 | MIT | núcleo oficial solicitado |
| graphrag | 3.3.0 | MIT | projeto oficial solicitado |
| certifi | 2026.10.19 | MPL-2.0 | bundle CA exigido por HTTP/SDKs |
| tqdm | 4.70.1 | MPL-2.0 AND MIT | dependência obrigatória GraphRAG |
| orjson | 3.13.0 | MPL-2.0 AND (Apache-2.0 OR MIT) | dependência obrigatória graphrag-llm |

PSF-2.0/PSFL e CNRI-Python, MIT-0, MIT-CMU, 0BSD, Zlib e CC0-1.0 constam de dependências permissivas do lock e do runtime Python; a enumeração estrita local precisa reconhecer esses casos para esta integração. Isso não libera GPL/AGPL/LGPL, pacotes sem licença ou dependências futuras não auditadas. python-dateutil declara Dual License e exige conferência BSD/Apache no artefato. Azure-core/search possuem metadados vazios, a resolver pelo LICENSE do wheel. pypdfium2 inclui licenças incorporadas a auditar integralmente; nenhum item desconhecido será tratado como automaticamente autorizado.

## Salvaguardas da proposta
Versões/hashes fixados, licenças e avisos distribuídos, scanner/SBOM da imagem final, nenhuma remoção de dependência/shim para aparentar conformidade, nenhum pacote com licença recusada além da exceção expressa. Exceção é específica para esta integração e precisa registro do responsável antes de implantação. Se não aceita, os motores existentes continuam ativos e os dois novos não serão anunciados como integrados.

A aprovação dessa proposta permite continuar a implementação; não comprova homologação, segurança ou cumprimento integral das licenças do artefato final, que continuam gates obrigatórios. Esta etapa não criou recursos GCP, não instalou pacotes no runtime e não enviou dados de clientes.
