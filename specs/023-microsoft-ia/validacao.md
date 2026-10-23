# Validação local — 23/10/2026

Implementados workflow real com três papéis do Agent Framework 1.23.0 e indexação/consulta global oficial do GraphRAG 3.3.0. A ponte envia solicitações de modelo ao backend, que usa o Cérebro com tenant, empresa e orçamento. Worker não recebe credenciais. Resultados sem fontes, motor divergente ou artefatos com SHA256 inválido não são publicados.

`pnpm verificar`: 734 testes aprovados, oito de integração/demonstração ignorados pela configuração normal, tipos aprovados, arquitetura sem violações (464 módulos/1582 dependências) e licenças Node conferidas em 20 workspaces. Os testes que precisam de porta local foram executados com essa permissão; não foram desativados. Knip aprovado.

`pnpm test:prd`: sete testes com Postgres real e 38 jornadas de navegador desktop/celular aprovados, incluindo a nova asserção de indisponibilidade/ações desativadas do painel Microsoft. Quatro jornadas exclusivas de demonstração são ignoradas. Nenhuma chamada ao modelo real nestas jornadas.

Onze testes Python aprovados: frameworks oficiais, com resposta de modelo controlada. Testam equipe de três papéis, indexação e consulta, citações, rejeição de dados pessoais, HTTP real, escopo, trabalho concorrente, cancelamento e respostas duplicadas. O gate de distribuição testa auditoria pendente, licença recusada, lock alterado e pacote ausente. Saída local em /tmp/microsoft-python-20261023.log.

Auditoria extraiu 141 distribuições Linux x86_64/Python3.12 em pasta temporária, com hashes exigidos pelo lock. Inventário registra hashes dos arquivos LICENSE/NOTICE e bloqueios comprovados. Azure core/search têm licença MIT no wheel, apesar de metadados antes incompletos. Eigen/MPL no ONNX Runtime, autocommand/LGPL no setuptools e bibliotecas GCC com exceção de runtime no NumPy não estão abrangidos pela exceção anterior. Nenhuma aprovação geral foi inferida. Avisos incorporados remanescentes ainda exigem classificação; não há aprovação final da imagem.

Nenhum build GCP, serviço Python, alteração de secrets, migração ou promoção de tráfego realizado nesta etapa. PR permanece rascunho para revisão humana. Não declarar os motores ativos em produção.

Pesquisa adicional de ERPNext/OCRmyPDF/Marker em docs/pesquisa/documentos-erp-avaliacao-20261022.json. Nenhum desses três projetos instalado. A licença MPL do OCRmyPDF, GPL do ERPNext e os termos dos modelos Marker não foram autorizados pela exceção Microsoft.
