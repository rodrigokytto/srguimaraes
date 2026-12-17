# Validação — Microsoft IA, 23/10/2026

**Estado atual:** T005–T014 concluídos; revisão guimaraes-teste-00085-gux publicada com 100% do tráfego, validada no link principal, PR24 aberto para aprovação humana. A homologação real do GCP e a auditoria final constam na seção mais recente ao final. Os números e bloqueios das seções anteriores são histórico, não o estado vigente.

## Histórico de preparação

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

## Homologação real e auditoria final — 23/10/2026

Decisão de Rodrigo registrada em licencas-proposta.md, sem componentes pagos ou sem licença. A imagem Python do código ceb3120fcba6d3418ee7d700abdcd67cdffa0300 foi construída por d7330b71-0c03-4c9d-9903-373bb16e9f18, SUCCESS, digest sha256:0fbd530237fa89d99c2f151dfcd9ca3dd88233b3d8ba1ecda2de7afed62bf6e9. Gate repetido sobre 141 distribuições efetivamente instaladas; NOTICE com 239 avisos e hash c448067c76e9cda072ed7e7cb3133d359f15fad6b7c75a9b3c531cb6437b1ad0, idêntico à auditoria Linux. Avisos originais e complementares permanecem distribuídos. SBOM com 242 componentes, zero HIGH/CRITICAL corrigíveis. Runtime não privilegiado e sem rede testado com os frameworks oficiais.

Worker guimaraes-microsoft-ia-00005-9f2 privado, sem allUsers/allAuthenticatedUsers; somente a conta existente da aplicação possui run.invoker. Acesso anônimo retorna 403. Sem credenciais de modelo ou banco no worker. CPU de fundo habilitada, máximo de uma instância e um trabalho simultâneo, 2 CPU/2 GiB e prazo de 360 s preservados. A aplicação mantém autorização, empresa, orçamento e auditoria no Cérebro.

O job privado guimaraes-microsoft-homologacao-lmgg6 terminou com sucesso. Corpus público, minimizado, com dois escopos de empresa de homologação no mesmo tenant, sem criar empresas, contatos ou operações comerciais. Uma equipe Agent Framework, duas indexações e duas consultas GraphRAG reais, 21 chamadas novas a vertex/gemini-3.5-flash, R$ 0,62 registrados pelo Cérebro (não é aferição da fatura GCP). A e B recebem fontes diferentes e citações verificadas. A leitura do índice A sob empresa B retornou nulo; o worker recusou leitura de trabalho com escopo B e cancelou o trabalho A. Índices persistidos separados e consulta de cada base concluída. Evidências em evidencias/homologacao-real.json.

Rodada final local: pnpm verificar aprovado, 755 testes, tipos, 471 módulos/1610 dependências sem violação, licenças Node em 20 workspaces; knip aprovado após declarar o job executável como entrada, sem ignore de código. pnpm test:prd: oito testes API/Postgres real e 40 jornadas aprovadas, quatro exclusivas de exemplos ignoradas. Python:21 testes aprovados. CI 40000102179, Qualidade 40000102251, Segurança 40000102744 e Motores Microsoft 40000102141 aprovados em 9ba2a61b20f2fe2df579b0d12c27d552f3cabb14.

Produção foi encontrada em guimaraes-teste-msa243356, anterior a esta rodada, com14 módulos e onda A preservados. Não atribuir essa promoção anterior a esta execução. A candidata00083-vop foi criada com0% e configuração/segredos/conta/Cloud SQL/recursos/tags iguais à produção encontrada. Uma nova imagem Node está sendo alinhada ao commit exato dos checks aprovados. Backup novo 1792779472442 SUCCESSFUL. Nenhuma migration nova ou arquivo aplicado alterado. Revisão de volta solicitada: guimaraes-teste-00076-mil; origem imediata para eventual promoção por etag: guimaraes-teste-msa243356, sujeita a reconferência.

T014 ainda depende de login da equipe em https://microsoft---guimaraes-teste-nedqnqyahq-uc.a.run.app/plataforma/automacoes para conferência visual no computador e celular. Nenhuma promoção final desta rodada foi executada neste registro. Link principal permanece https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR . PR #24 para aprovação humana; sem merge pelo agente.

## Correção final de rastreabilidade — código 5bee07c

O teste de regressão falhou primeiro ao constatar que o snapshot anterior não era retido e que a consulta não registrava sua versão. A correção preserva o snapshot anterior, inclusive legado, e o novo na mesma transação do apontador atual; indexações e consultas registram indiceId. O histórico da interface apresenta a versão, com quebra de linha para caber no celular. Oito testes do adaptador passaram após a correção; total Node: 756, Python: 21, Postgres/API: 8 e 40 jornadas de produção, quatro exclusivas de exemplos ignoradas. Tipos, arquitetura e knip aprovados, sem alteração de migrations.

Imagem Node final do commit 5bee07c454386eb569b227a6245fa026bbdda1b8: build 61256149-e563-4788-acbe-a686ce32e287 SUCCESS, digest sha256:4b43e880266638572207729296d2b7f711fefe857940ad787d434d53a61effd3; smoke aprovado, SBOM com 81 componentes, zero HIGH/CRITICAL corrigíveis. CI 40003696893, Qualidade 40003696842, Segurança 40003697597 e Motores Microsoft 40003697055 aprovados nesse commit. O serviço Python conserva o código ceb3120 e seu digest auditado; arquivos Python idênticos ao commit final Node.

Homologação real repetida no job guimaraes-microsoft-homologacao-p42xj, concluído: equipe, duas indexações e duas consultas, snapshots persistidos e consultas vinculadas às versões usadas; isolamento de empresa e protocolo recusado. 15 chamadas novas,54 centavos registrados pelo Cérebro, sem aferir a fatura GCP. A rodada anterior registrou 62 centavos. Nenhum dado de cliente, cadastro comercial, emissão, envio de mensagem ou efeito comercial.

Candidata final guimaraes-teste-00085-gux, 0%, configuração/conta/Cloud SQL/recursos iguais, 15 tags e 14 módulos preservados. Produção encontrada permanece guimaraes-teste-msa243356; esta rodada não promoveu a aplicação. Worker atualizado privado em guimaraes-microsoft-ia-00005-9f2. Acesso sem identidade segue 403. NOTICE integral, manifesto de avisos e SBOM Python disponíveis em evidencias/.

T014 aguarda login na candidata, conforme passo 5 do pedido do responsável. Backup de preparação 1792779472442 SUCCESSFUL; gerar backup novo após a conferência visual e antes da promoção. Reversão solicitada guimaraes-teste-00076-mil. Manifesto de liberação preparado, sem afirmar promoção: infra/gcp/producao/liberacao-microsoft-20261023.json. PR #24, sem merge próprio.

## Publicação final — 23/10/2026, 15:18:47 (Cuiabá)

Após o login confirmado pelo responsável, candidata00085-gux conferida sem tráfego em computador1440x900 e formato de celular390x844: Hoje/onda A, Cliente360, Cérebro, Construtora, Atendimento, Radar, Ótica, Portal, Mesa, Grafo, Integrações e Microsoft. Sem transbordamento horizontal nos escopos conferidos; sem erros no console. Conferência responsiva por viewport, sem afirmar teste em aparelho físico. Capturas e JSON em evidencias/qa-candidata.json e capturas.json.

A verificação autenticada de saúde alcançou o worker privado. Pela tela da candidata, análise real iniciada15:17:28 concluiu com três chamadas a vertex/gemini-3.5-flash e R$0,16 registrados pelo Cérebro, citando economia/mercado/qualidade. Sem clientes ou efeitos comerciais. Essa rodada é adicional ao job real com dois escopos, quinze chamadas e R$0,54. Valores registrados não equivalem à fatura GCP.

Backup novo1792782929396 SUCCESSFUL, início19:15:29Z e conclusão19:17:31Z, descrição microsoft-final-00085-gux. Origem100%msa243356 reconferida; candidataReady e digest exato4b43e880266638572207729296d2b7f711fefe857940ad787d434d53a61effd3. Promoção por origem/etag, operação fb58c95d-2a69-47e4-991a-2d4aba15445e, concluída19:18:47.942146Z. Resultado100%guimaraes-teste-00085-gux, todas as15tags preservadas, Ready/RoutesReady. Não se atribui a esta rodada a publicação anterior msa243356.

Conferência posterior autenticada no domínio nossaguimaraes.kytto.com.br em ambos os tamanhos: módulos carregados, versão5bee07c4/00085-gux, saúde privada15:20:35. /saude200 com14módulos/22ferramentas, /saude/pronto200 persistente; worker anônimo403. Zero erros no console coletado. Mesma base guimaraes-pg, nenhuma migration nova/alterada, nenhum DDL. Reversão solicitada00076-mil preservada; worker anterior00004-26v.

Os quatro checks técnicos também passaram no commit documental f84ab59: CI40005973005, Qualidade40005972969, Segurança40005973465, Motores Microsoft40005973078. Revisão por IA40006064706 falhou: API_KEY_INVALID, chave Gemini inválida confirmada nos logs. Configuração adiada pelo responsável; nenhuma proteção foi desativada, falha não declarada como sucesso. PR24 continua aberto, sem merge pelo agente. Código das imagens permanece5bee07c (aplicação) e ceb3120 (Python, arquivos idênticos ao código final).

Manifesto completo: infra/gcp/producao/liberacao-microsoft-20261023.json. Evidências adicionais: backup-promocao.json, promocao-exata.json, trafego-promovido.json, saude-principal.json, qa-principal.json e analise-interface.json. Saídas dos testes em saidas-verificacoes.txt.
