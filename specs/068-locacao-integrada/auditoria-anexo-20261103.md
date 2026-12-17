# Análise do anexo — evolução e escopo técnico

Conferência de código em 03/11/2026, base publicada informada 95e85022, proposta locatícia PR111. Esta análise não mede novamente produção. Os números de pessoas, anúncios, sugestões, consumo de IA, uso e pontuação competitiva são afirmações do anexo, não resultados desta auditoria. O anexo não inclui a lista das301funções nem critérios de pontuação; não é possível reproduzir aquele placar com os dados fornecidos.

## Matriz dos 14 itens prioritários

| Item | Evidência atual | Trabalho restante e aceite |
|---|---|---|
| 1. Antivírus | catalogo.ts instancia AntivirusClamd; mod-documentos/servico.ts verifica e exige limpo para aprovação | Conferir ativação no recibo operacional e percurso real. Configuração ausente deve bloquear aprovação; não simular verificação. |
| 2. NFS-e | mod-fiscal/index.ts possui fluxo de homologação; focus.ts é adaptador legado | Implementação direta conforme emissor/município habilitado, certificado e credenciais; primeira autorização real depende destes acessos. Não apresentar Focus como solução direta. |
| 3. Sugestões/disponibilidade | mod-automacao/motor.ts aprova com auditoria; CRM contém reconferência | Fila por risco e evidência individual; reconferência de disponibilidade exige fonte/responsável. Não zerar fila por aprovação indiscriminada nem marcar anúncios confirmados por calendário. |
| 4. Sicredi/Sicoob | bancos.ts contém catálogo; emissão existente é Asaas | BancoProvider direto, segredos por empresa, eventos, consultas e CNAB conforme leiaute contratado. Sem convênio/API declarado; sem homologação ou custo comprovado. |
| 5. Contrato/PDF | PR111: contrato normalizado, partes, taxa, garantia declarada, revisão, checklist e histórico | Ativação/versionamento, PDF revisado, conexão às cobranças e migração assistida da carteira. Não chamar rascunho de contrato ativo. |
| 6. Repasse | mod-imobiliaria/repasse.ts já preserva centavos; nova parcela conecta simulação à versão salva | Fechamento com recebimentos conciliados, despesas autorizadas, reversões, conta validada, Pix com resposta incerta e comprovante. Simulação não satisfaz este aceite. |
| 7. Portais | portal e extrato já existem | Autorizar por parte/contrato; segunda via oficial, comprovantes e informe; testar acesso cruzado e revogação. |
| 8. Assinatura/vistoria | envelopes e assinatura-servico.ts existentes | Conectar versão contratual e evidências; vistoria offline com fila, hashes, conflitos, revisão e entrada/saída. Qualificação jurídica não decorre apenas de hash/código. |
| 9. Ciclo | mod-imobiliaria/locacao.ts contém fator, reajuste, multa e coleta SGS | Fonte persistida/versionada, premissas, competência, aviso, execução idempotente, rescisão e acordos. |
| 10. DIMOB/informe/IRRF | Não há jornada locatícia integrada comprovada | Livro de fatos conciliados, tabelas versionadas, exercício/leiaute, rastreabilidade e validação oficial com responsável fiscal. |
| 11. Portais/rodízio | saída VRSync; acoes-comerciais.ts contém rodízio com testes | Entrada ZAP/OLX/Imovelweb com autenticação, origem e idempotência, SLA e reatribuição conforme contrato. Não recriar rodízio existente. |
| 12. Construtora | SinapiPostgres e registros persistidos de INCC existem; exemplos desligados em produção | Evidência/origem/versionamento INCC; bloqueio de compra por orçamento; diário offline e vínculo de recebíveis ao banco. Obra real depende dados da empresa. |
| 13. Ótica | OS, etapas e laboratório; exportação OMA/DCS existentes | Homologar formato/status por laboratório, NFC-e e operação real da loja. Receita permanece isolada da visão do grupo. |
| 14. CRM/crédito/LGPD | scores comerciais, envio de dossiê, consentimentos e retenção existentes | Hierarquia matriz/filial; distinguir propensão de risco de crédito; base legal e fonte por finalidade, protocolo bancário real e RIPD revisado. |

## Correções de interpretação
O prefixo guimaraes-teste da revisão não prova execução em modo teste. Conferir modo, fonte, imagem, banco e recibo antes de qualquer alteração; não renomear serviço ou trocar dados por inferência. SINAPI/INCC não são universalmente voláteis: há repositórios persistentes. Catálogo de bancos não comprova emissor implementado. EnviarAoBanco não comprova protocolo externo. Simulação de repasse não comprova liquidação.

## Plano técnico e dependências
1. Preservar segurança da base vigente e concluir revisão/publicação dos PRs108/109/111. Não operar GCP nesta frente.
2. Cadastro/versionamento → cobrança interna vinculada → BancoProvider direto e conciliação. O acesso bancário é dependência externa confirmada ausente.
3. Conferência de taxas/rateio (parcela atual) → fechamento por competência/recebimentos → autorização e Pix → extrato e NFS-e direta.
4. Dossiê/envelope por versão → vistoria offline e comparação → ciclo/reajuste/acordos.
5. Fatos conciliados → IRRF/informe/DIMOB → arquivo aprovado no validador oficial.
6. Desenvolver operação imobiliária, construtora, ótica e CRM reaproveitando os serviços identificados; cada percurso exige teste integrado e prova operacional.

A previsão de9/10semanas do anexo é hipótese de planejamento, não compromisso de entrega bancária ou fiscal sem credenciais. Fora do escopo conforme anexo: conta própria, repasse garantido, fiança própria e temporada.

## Acessos e dados que continuam faltando
Convênio/API e ambiente do banco; município/padrão/autorização do emissor fiscal; contratos reais e autorizações dos titulares; dados reais de obra/loja; acesso contratado aos portais/laboratórios/birôs. Não solicitar senhas pelo chat. Armazenar segredos em mecanismo próprio por empresa quando houver acesso.

## Fontes bancárias conferidas
Documentação oficial Sicredi: https://developers.sicredi.com.br/public/docs/como-obter-acesso-%C3%A0-api-de-cobran%C3%A7a — exige contratação e liberação técnica. O guia informa diferenças de disponibilidade de sandbox entre operações; não prometer homologação de webhook por teste local.
Manual oficial: https://www.sicredi.com.br/media/produtos/filer_public/2026/04/20/manual_da_api_da_cobranca_-_391.pdf — guardar versão aprovada pelo banco na implementação. CNAB também exige leiaute e convênio; não é atalho para ausência de contratação.

## Evidências desta parcela
Testes de cálculo nascem antes do código. Prévia reaproveita motor público de rateio, usa revisão salva e escopo da empresa, audita consulta, separa taxa e despesas e não gera lançamento. Validação final e PR são registrados após execução; nenhum aceite real é substituído por fixture.
