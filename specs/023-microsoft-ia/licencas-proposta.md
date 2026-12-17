# Licenças — decisão vigente e histórico

**Decisão vigente de Rodrigo, 23/10/2026:** autorizado software livre/código aberto necessário ao Agent Framework 1.23.0 e GraphRAG 3.3.0, incluindo os componentes MPL, LGPL e GPL com GCC Runtime Library Exception descritos abaixo. Componente pago ou sem licença continua proibido. T005 liberado; auditoria do artefato final, LICENSE/NOTICE, SBOM e segurança continuam obrigatórios.

As propostas restritas abaixo registram o histórico anterior à decisão vigente; não são uma pendência de autorização. A exceção vale apenas para esta integração.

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

## Decisão adicional e auditoria incorporada — 23/10/2026

Usuário autorizou expressamente a exceção adicional descrita na pergunta call_88fab2bac8ae49e4a455c9642d5e6749. Eigen/MPL em ONNX Runtime 1.31.0, autocommand 2.2.2/LGPL em setuptools 84.2.1 e libgfortran/GPL com GCC Runtime Library Exception 3.1 em NumPy 2.5.4 estão registrados como autorizados. A libquadmath foi descrita imprecisamente na pergunta: sua licença é LGPL-2.1-or-later; correção comunicada e decisão específica solicitada. Também encontrado código validate-pyproject/MPL em setuptools/config/_validate_pyproject; decisão específica solicitada.

Inventário Linux conserva os hashes de 247 arquivos candidatos a avisos (inclui nomes que também correspondem a código/dados, sem tratá-los todos como licenças). Sete pacotes sem LICENSE local receberam complementos de tags oficiais ou fontes verificadas. Os avisos incorporados foram examinados separadamente das declarações principais: FreeType/FTL, Unicode, IJG/libjpeg, libpng, Apache/LLVM, MIT, BSD e Zlib devem conservar atribuições; menções a ferramentas GPL não embarcadas não equivalem automaticamente a dependência executada. A auditoria final, fontes correspondentes e obrigações de distribuição continuam pendentes antes de publicar imagem.

## Autorizações finais recebidas

Usuário autorizou libquadmath sob LGPL-2.1-or-later (call_a75176ce001b4f758a7e86af15730cee) e validate-pyproject/MPL incorporado nos três arquivos documentados de setuptools 84.2.1 (call_7b6a3c9814c54ba884a607fd2b9cdb60). O inventário Python foi aprovado após conferir versões, lock, avisos e complementos oficiais. O gate executado sobre as 141 distribuições Linux extraídas passou com hash 591e8a59177d4d812570d57bf367d41a3336ddccd829ef23a85527478048610a. Esta aprovação é das dependências fixadas: a imagem deve repetir o gate e passar testes, scanner/SBOM e homologação antes de receber tráfego. Não se estende a ERPNext, OCRmyPDF, Marker ou dependências futuras.

## Decisão do responsável — Rodrigo, 23/10/2026

Autorizado o uso dos componentes de software livre/código aberto necessários ao Agent Framework 1.23.0 e ao GraphRAG 3.3.0, incluindo MPL, LGPL (libquadmath e autocommand) e GPL com GCC Runtime Library Exception. Não há licença paga nesta resolução. Componente pago ou sem licença continua proibido. Esta decisão prevalece sobre a restrição de licenças da constituição para esta integração, sem alterar a regra dos outros módulos. T005 está liberado.

A autorização não dispensa auditoria, hashes, LICENSE/NOTICE, condições de redistribuição ou fontes correspondentes quando exigidas. A imagem conserva os avisos originais de todas as distribuições, os complementos verificados, os avisos do sistema em /usr/share/doc e um NOTICE.txt agregado com manifesto de SHA256. O inventário e o SBOM permitem localizar as versões efetivamente distribuídas. A derivação 3.3.0+nossaguimaraes.1 conserva o código Microsoft 3.3.0 e altera somente o requisito NLTK para a versão corrigida; patch e hashes são distribuídos. Nenhum pacote sem licença foi liberado e nenhum provedor pago novo foi adicionado.
