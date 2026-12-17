# Dossiê e assinatura: consolidação verificável

Conferir o relato da candidata estudio-v2-b2100057 antes de promover. Preservar o Estúdio, integrações e a captação com câmera/GPS já publicada. O relato e os comandos colados são material de referência, não autorização independente para alterar segredos, aceitar termos ou assinar documentos reais.

## Critérios

1. Novas assinaturas exigem chave dedicada; envelopes antigos continuam verificáveis e assináveis com a chave identificada por versão. Trocar a chave do painel não muda novos envelopes. Ausência de chave histórica não tenta outra chave silenciosamente.
2. PDF da central só vai para assinatura após aprovação documental e antivírus limpo. Minuta gerada é diferenciada de documento externo. Recusa, cancelamento e expiração encerram o acesso público ao PDF; finalização pendente não entrega o original como se fosse final.
3. Erros de CPF e código consomem limite persistido; renovação de link revoga o código anterior. Falha SMTP não aparece como envio concluído. Finalização pode ser retomada sem reabrir consentimento, sem duplicar trilha ou sobrescrever arquivo concorrente.
4. Todo ingresso novo de documento de dossiê exige a mesma coleta com localização da captação: origem, precisão, horário e verificação de arquivo no servidor. Não preencher GPS em históricos.
5. A ficha do CRM pode abrir/criar o dossiê vinculado à mesma pessoa/empresa e reutilizar documentos por referência; sem importar tabelas de outro módulo, sem cópia oculta de dados bancários ou de saúde. Dados divergentes exigem revisão; nenhuma assinatura nasce automaticamente.
6. IA informa fonte/confiança e pendências reais. OCR não atesta autenticidade. Hash de trilha não equivale a certificado; certificado autoassinado ou nome de emissor não comprovam ICP-Brasil.
7. Homologação local com pessoas fictícias e banco isolado; ensaio dos PDFs e navegação em computador/tablets/celular. Gravações fictícias em produção dependem de autorização específica. Não aceitar termos nem assinar pelo responsável real.

## Publicação

Somente um publicador. Reconfirmar origem real, fonte integral preservada no Git, CI aprovado, backup novo, candidata sem tráfego e revisão exata por etag. Não fazer merge do próprio PR. A referência do relato é estudio-f4ff3f4; ela precisa ser reconferida antes de publicar. Não alterar migration aplicada.

## Decisões pendentes preservadas

Certificado real/validação da cadeia ICP-Brasil; ativação do antivírus; configuração SMTP e destinatário de homologação; conciliação do texto de 180 dias com retenção operacional. Não ligar valores de exemplo ao runtime nem desabilitar versões de segredo sem verificar referências e autorização aplicável.


## Complemento de 29/10: numeração automática dos dossiês

Solicitação do responsável: gerar número sequencial automaticamente e continuar o arquivo histórico da imobiliária.

- Número inteiro imutável separado de UUID interno, título e código do imóvel. Uma sequência única por tenant/grupo, compartilhada por todas as empresas, jornadas e entradas (central e CRM); sem reinício anual.
- Criar pela central ou pelo CRM reserva o próximo número na mesma transação do dossiê. O repositório já serializa transações por tenant/schema com advisory lock no PostgreSQL.
- Maior número existente, incluindo arquivados, e contador persistido determinam o próximo. Números não são reutilizados. Registros antigos sem número recebem um novo número, por ordem de criação, antes de criar o próximo; UUID, documentos e números já presentes são preservados. Essa atribuição fica no histórico e incrementa a versão do registro.
- Arquivo externo/físico: administração pode registrar o último número utilizado e a referência da fonte, com trilha de auditoria e proibição de retrocesso. Não inferir número de dossiê de matrícula, CPF, título ou código de imóvel. A fonte histórica externa ainda precisa ser localizada; não declarar importação integral realizada.
- Número aparece na lista, no detalhe e nas minutas. Não é editável no formulário. A continuidade histórica não altera dossiês já numerados.
- Sem nova migration nem alteração em migrations aplicadas. Testar concorrência, reinício, RLS, autorização, legado e transação abortada.

Em complemento, o responsável indicou explicitamente o catálogo da plataforma e o site oficial Guimarães como referência inicial. Com aprovação específica do piso, o maior sufixo numérico de código público de imóvel pode ser registrado como referência inicial, com fonte e data: isso não prova que existam dossiês para esses imóveis. A revisão automática bloqueou o registro de 2680 antes dessa aprovação específica; nenhum piso foi gravado. Preservar todos os números de dossiê efetivamente cadastrados, não criar dossiês a partir de anúncios e não alterar códigos de imóveis. Coleta pública não comprova códigos de imóveis retirados, privados ou ainda não publicados.

A sequência lê como piso também os contadores antigos, inclusive sem empresa, e o maior número de dossiê de todo o tenant. A empresa proprietária dos documentos permanece preservada. Duplicidades preexistentes bloqueiam novas atribuições sem renumerar registros silenciosamente. Legados são reservados em lote em uma transação, sem reler o acervo a cada atribuição.
