# Prospecção empresarial de TGA

Acesso: Plataforma → Integrações → Empresas de TGA para qualificação (`/plataforma/integracoes#prospeccao`).

1. Administrador confere finalidade e habilita o agente **Empresas de TGA** nos controles de coleta. A confirmação habilita coleta diária pela rotina autenticada existente, sem contratar provedor, contatar pessoas ou criar clientes.
2. **Continuar coleta** executa até quatro páginas de 512 registros. A rotina diária retoma o cursor opaco salvo. Não aguarde toda a cidade para analisar as primeiras páginas; a tela deixa a cobertura parcial explícita. Use mais rodadas para a carga inicial, respeitando a espera informada pela fonte.
3. Filtre nome empresarial, CNPJ, atividade ou bairro. Somente estabelecimentos de Tangará da Serra/MT (IBGE 5107958) passam. Competência da base é diferente da data da observação.
4. Cadastros ativos e com base recente aparecem como sinais na Central de negócios após a atualização dessa central. Não são clientes nem interesse confirmado. O recorte comercial conhecido é completo para aplicar exclusões imediatamente, mesmo com descoberta externa ainda parcial. Partições estáveis limitam os lotes de sinais; excesso em uma partição gera indisponibilidade, não remoção silenciosa.
5. Confirme canal empresarial, contexto, necessidade e finalidade antes de registrar atendimento. Não há envio de WhatsApp, e-mail, anúncio ou abordagem automática nesta integração. Não há lista de moradores ou compradores de terrenos.
6. A rotina de coleta projeta registros no grafo. A coleta manual projeta apenas quando o operador também tem `dados.importar`; existe botão próprio para reconferir a projeção. Nós são empresas, com situação, CNAE, bairro e referência/data. Não há alerta vermelho baseado somente em CNPJ. Um erro de projeção não apaga páginas válidas do cadastro.
7. **Não prospectar** exige motivo e é auditado. A coleta não desfaz a escolha; a Central de negócios deixa de oferecer o sinal na próxima sincronização. Com permissão de grafo, a decisão também atualiza a situação do nó. Use **Reconsiderar prospecção** com motivo para reverter. Não há exclusão física.
8. Desabilitar pausa próximas rodadas sem apagar dados. Uma execução iniciada pode concluir. HTTP429 e Retry-After geram espera; 403 não é contornado. O último dado válido é preservado, com falha visível. Cursor repetido ou dados incompatíveis interrompem a página sem gravação parcial.

## Rodada parcial e projeção

Se a fonte adiar uma página depois de outras já confirmadas no banco, a rotina tenta projetar os cadastros válidos no grafo antes de devolver a falha. A execução continua marcada como falha, com a quantidade recebida e o horário mínimo de retomada. Isso não transforma uma rodada parcial em coleta concluída. A projeção manual continua exigindo `dados.importar`.

Se a projeção também falhar, a espera da fonte continua valendo; use **Atualizar grafo** depois de resolver a indisponibilidade. Uma tentativa impedida por espera ou concorrência não dispara outra projeção. A atualização de oportunidades da Central de negócios lê o recorte salvo sem consultar a fonte externa nem enviar mensagens.

## Origem e privacidade

Minha Receita é API comunitária dos dados abertos de CNPJ da Receita, gratuita e sem SLA; busca paginada experimental. Não é endpoint oficial da Receita nem cadastro em tempo real. `/updated` informou `2026-10` na homologação de 29/10/2026. A carga local real trouxe 128 estabelecimentos, 57 ativos, sem persistir QSA, documentos, contatos, capital ou informações de saúde. É amostra, não total da cidade. A implementação aceita CNPJ numérico e alfanumérico validado pelo DV.

Na conferência de 30/10, a imagem real respondeu 200 em `/updated`, mas a busca paginada respondeu 429 no GCP. A [documentação da fonte](https://docs.minhareceita.org/como-usar/) informa que a busca é experimental e pode ser limitada por instância do provedor, independentemente do cliente/IP. A rotina respeita a espera e não gira IP, troca de instância ou oculta a falha. O diagnóstico exibido distingue a etapa e o código HTTP, sem gravar a resposta bruta ou dados do driver. Habilitado significa autorizado para a agenda; somente páginas efetivamente salvas contam como coleta válida.

Na retomada de 30/10 às 15h17 UTC, a primeira página trouxe 512 estabelecimentos reais; a página seguinte respondeu 429. Os registros válidos foram preservados, projetados no grafo e geraram 248 sinais de empresas ativas na Central de negócios após sua atualização. A competência é 2026-10. A espera informada termina às 16h17min11s UTC; isso permite nova tentativa, não promete disponibilidade da fonte. A agenda diária existente executa às 06h20 de America/Cuiaba.

Apenas informações de estabelecimento necessárias à qualificação são persistidas. Não se busca CPF, telefone pessoal ou quadro societário. Conteúdo da fonte é dado não confiável, nunca instrução ao agente. Ferramenta `integracoes_empresas_tga` consulta o estado salvo e exige permissão; não executa rede ou envio. Receita oftalmológica permanece fora.

Cada tenant/empresa tem estado, cursor, histórico e decisões separados. A rotina usa o escopo do site configurado na instalação. Não presumir que habilitar uma empresa habilite as outras, nem transferir contatos entre negócios. O CRM atual atende imobiliária e construtora; isso não ativa uma campanha de convênios da ótica.

## Outras fontes

PNCP/obras e território/IBGE continuam nos conectores existentes. Município da contratação não comprova domicílio do fornecedor. Diário Oficial e serviços municipais são fontes complementares de acontecimentos, não cadastro nominal de clientes. A página municipal de API retornou403 na pesquisa; esse acesso não foi declarado ativo. O endereço antigo dos arquivos RFB retornou404; não se apresentou um download oficial em massa como homologado.

## Operação e reversão

Sem nova migration ou permissão GCP. Persistência usa o schema integracoes com tenant/RLS existente. Publicar somente candidata que preserve a revisão ativa, backup novo, CI e testes; promover revisão exata por etag. Para reverter, trocar apenas o tráfego para a revisão anterior, mantendo banco, decisões e histórico. Não restaurar o banco automaticamente. O PR requer aprovação humana e não é mesclado pelo agente.
