# Validação local — 23/10/2026

Implementados workflow real com três papéis do Agent Framework 1.23.0 e indexação/consulta global oficial do GraphRAG 3.3.0. A ponte envia solicitações de modelo ao backend, que usa o Cérebro com tenant, empresa e orçamento. Worker não recebe credenciais. Resultados sem fontes, motor divergente ou artefatos com SHA256 inválido não são publicados.

`pnpm verificar`: 734 testes aprovados, oito de integração/demonstração ignorados pela configuração normal, tipos aprovados, arquitetura sem violações (464 módulos/1582 dependências) e licenças Node conferidas em 20 workspaces. Os testes que precisam de porta local foram executados com essa permissão; não foram desativados. Knip aprovado.

`pnpm test:prd`: sete testes com Postgres real e 38 jornadas de navegador desktop/celular aprovados, incluindo a nova asserção de indisponibilidade/ações desativadas do painel Microsoft. Quatro jornadas exclusivas de demonstração são ignoradas. Nenhuma chamada ao modelo real nestas jornadas.

Onze testes Python aprovados: frameworks oficiais, com resposta de modelo controlada. Testam equipe de três papéis, indexação e consulta, citações, rejeição de dados pessoais, HTTP real, escopo, trabalho concorrente, cancelamento e respostas duplicadas. O gate de distribuição testa auditoria pendente, licença recusada, lock alterado e pacote ausente. Saída local em /tmp/microsoft-python-20261023.log.

Auditoria extraiu 141 distribuições Linux x86_64/Python3.12 em pasta temporária, com hashes exigidos pelo lock. Inventário registra hashes dos arquivos LICENSE/NOTICE e bloqueios comprovados. Azure core/search têm licença MIT no wheel, apesar de metadados antes incompletos. Eigen/MPL no ONNX Runtime, autocommand/LGPL no setuptools e bibliotecas GCC com exceção de runtime no NumPy não estão abrangidos pela exceção anterior. Nenhuma aprovação geral foi inferida. Avisos incorporados remanescentes ainda exigem classificação; não há aprovação final da imagem.

Nenhum build GCP, serviço Python, alteração de secrets, migração ou promoção de tráfego realizado nesta etapa. PR permanece rascunho para revisão humana. Não declarar os motores ativos em produção.

Pesquisa adicional de ERPNext/OCRmyPDF/Marker em docs/pesquisa/documentos-erp-avaliacao-20261022.json. Nenhum desses três projetos instalado. A licença MPL do OCRmyPDF, GPL do ERPNext e os termos dos modelos Marker não foram autorizados pela exceção Microsoft.

## Integração preservando a Onda A

Incorporada na branch isolada a entrega paralela d089329 (código publicado 132ed66), sem conflitos e sem alterar a branch do Claude. Validação da integração: 754 testes Node aprovados, tipos, arquitetura sem violações (470 módulos/1604 dependências), 20 workspaces de licenças Node, 13 testes Python, sete testes com Postgres real e 40 jornadas de navegador (quatro exclusivas de demonstração ignoradas). O último ajuste de URL Cloud Run tem teste de regressão cobrindo os formatos antigo e regional, com bloqueio de destinos arbitrários.

Preparados Dockerfile separado, pipeline Cloud Build com testes, saúde, Trivy e SBOM, script de exportação por allowlist e CI Python. O build de distribuição continua recusado sem auditoria final. Complementos de licença de sete wheels foram recuperados de tags oficiais imutáveis ou fonte PyPI com SHA256, com avisos preservados no serviço.

A autorização adicional recebida cobre Eigen, autocommand e libgfortran. Corrigida a informação da libquadmath para LGPL-2.1-or-later; decisão específica solicitada. Também confirmado validate-pyproject/MPL incorporado em setuptools; autorização específica solicitada, sem inferir aprovação pelo nome do pacote. Nenhuma aprovação final do inventário foi marcada.

A consulta de estado do GCP falhou por reautenticação expirada. O login pediu senha no terminal e foi interrompido; usuário orientado a renovar a sessão diretamente com Google. Nenhuma senha foi solicitada no chat. Produção não foi alterada; os registros da entrega paralela são evidências de referência, não uma nova conferência ao vivo.

Validação final após acrescentar a regressão para índice incompleto com hash válido: 755 testes Node aprovados, arquitetura sem violações (470 módulos/1605 dependências) e licenças dos 20 workspaces conferidas. A validação de schema já recusava o índice incompleto; o novo teste preserva esse comportamento. Treze testes Python aprovados; 40 jornadas de navegador e sete testes com Postgres real permanecem a última rodada de preservação após a integração. Workflow remoto Motores Microsoft aprovado no commit 8a4f0ef; novo commit requer checks próprios.

## Primeiro build e correção do inventário

Imagem Node do commit 5ba3b8b construída com sucesso (eac0dbe1-bd3d-43a4-837b-52bc39a2ba2b, digest 96257c87c71aa900ef459f89caf938e2bbf7da95674c8cc8e4f67404a6e01281). Build Python 9b185128-f9e3-452d-873e-3161d5baf8d2 parou no gate de avisos: a classificação ampla incluía bytecode que o pip cria em packaging/licenses, além de módulos/dados com license no caminho. Teste reproduziu a falha antes da correção. O classificador passou a identificar avisos legais (231 arquivos), preservando todos os arquivos dos pacotes e os hashes do lock. Gate sobre os 141 pacotes Linux e 14 testes Python aprovados; CI de estilo YAML corrigido, sem redução de gates. Rebuild necessário no novo commit. Nenhuma promoção realizada.
