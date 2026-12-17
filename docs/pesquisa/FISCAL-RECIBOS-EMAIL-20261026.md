# Recibos, NFS-e e envio automático por e-mail

Pesquisa e escopo de desenvolvimento — 26/10/2026.

## Conclusão

O caminho mais curto é ampliar o módulo fiscal existente: cadastro único → documento → confirmação/autorização → PDF/XML → fila persistente → e-mail → acompanhamento. Não há necessidade de adotar outro ERP.

Recomendação: conservar PDFKit e o adaptador Focus existentes, acrescentar Nodemailer e uma caixa de saída transacional no PostgreSQL; avaliar pg-boss para processamento. A integração direta com a NFS-e Nacional fica atrás da interface de provedor, após uma prova de homologação. Esta entrega é diagnóstico e especificação; não implementa nem ativa o fluxo.

## Evidências locais e limite da verificação

A URL https://nossaguimaraes.kytto.com.br/plataforma/fiscal apresentou login. Não foi possível verificar a operação autenticada nem confirmar se a versão publicada corresponde ao checkout local.

Arquivos examinados, relativos à raiz do projeto:

| Arquivo | Situação observada |
|---|---|
| `packages/mod-fiscal/src/documentos.ts` | Recibos com rascunho, confirmação, cancelamento, numeração e chave idempotente; NFS-e com estados e interface de provedor. Recibo não possui pessoaId nem e-mail. |
| `packages/mod-fiscal/src/pdf.ts` | PDFKit já gera PDF de recibo, inclusive identificação explícita de rascunho e cancelamento. |
| `packages/mod-fiscal/src/focus.ts` | Envio e consulta Focus por referência. Inclui e-mail opcional do tomador no payload, mas não comprova envio de mensagem. Não retorna arquivos PDF/XML. |
| `packages/mod-fiscal/src/index.ts` | Rotas de criação, confirmação e PDF; nenhuma rota de entrega por e-mail. |
| `apps/site-imobiliaria/src/plataforma/FiscalGrupo.tsx` | Formulário exige digitação de nome e documento. E-mail da NFS-e é manual. Não há seletor de cadastro nem acompanhamento de entrega. |
| `packages/mod-pessoas/src/index.ts` e `schema.ts` | Pessoas, contatos e vínculos de cliente, fornecedor, proprietário, inquilino, fiador e outros papéis; busca e perfil disponíveis. |
| `infra/docker-compose.yml` | PostgreSQL, Redis e NATS previstos no desenvolvimento; isso não comprova disponibilidade em produção. |

Não foi encontrada implementação de SMTP/Nodemailer ou envio fiscal por e-mail na busca dos módulos e aplicações. Há alterações locais anteriores em vários arquivos compartilhados; foram preservadas. O registro de coordenação também prevê manter a transmissão fiscal real desativada até configuração e homologação.

## Repositórios públicos selecionados

Fontes consultadas em 26/10/2026. As funcionalidades abaixo são declaradas pelos mantenedores; não equivalem a uma auditoria ou homologação no município da empresa. Nenhum candidato foi instalado, executado ou incorporado nesta pesquisa. Antes da adoção, fixar versão/commit, revisar dependências e guardar a licença correspondente.

| Projeto e fonte | Uso | Licença observada | Recomendação |
|---|---|---|---|
| [foliojs/pdfkit](https://github.com/foliojs/pdfkit) | Geração de recibos em PDF no servidor | MIT | Manter: já usado no módulo fiscal. |
| [nodemailer/nodemailer](https://github.com/nodemailer/nodemailer), [licença oficial](https://nodemailer.com/license) | SMTP e anexos | MIT-0 | Prioridade para transporte de e-mail. Não fornece sozinho fila ou confirmação de entrega. |
| [timgit/pg-boss](https://github.com/timgit/pg-boss), [semântica de processamento](https://pgboss.io/introduction) | Trabalhos persistentes e novas tentativas no PostgreSQL | MIT | Primeiro candidato para fila: aproveita o banco. Validar integração transacional com o repositório/RLS. |
| [taskforcesh/bullmq](https://github.com/taskforcesh/bullmq) | Fila distribuída | MIT, núcleo aberto | Alternativa se houver Redis operacional e equipe para mantê-lo. Não adotar duas filas para a mesma função. |
| [useinvio/nfse-sdk](https://github.com/useinvio/nfse-sdk) | TypeScript, DPS, assinatura XML, certificado A1 e comunicação SEFIN | MIT | Candidato à prova de integração direta nacional. Conferir eventos, arquivos e tratamento de rejeições necessários ao produto. |
| [Fm-s/open-nfse](https://github.com/Fm-s/open-nfse), [README](https://github.com/Fm-s/open-nfse/blob/main/README.md) | Cliente nacional com contador de DPS e armazenamento de novas tentativas | MIT | Segundo candidato para comparação em homologação. Documenta estabilização antes de 1.0; persistência de produção precisa ser integrada. |
| [brasil-fiscal/nfse](https://github.com/brasil-fiscal/nfse) | Biblioteca nacional em TypeScript | MIT indicada no repositório | Reserva: o mantenedor declara beta e validações de leiaute ainda necessárias. |

Focus é um serviço externo, não um substituto aberto gratuito. Já existe adaptador local, o que reduz o trabalho inicial, mas exige contratação/configuração e compatibilidade fiscal verificadas. [Documentação do provedor](https://doc.focusnfe.com.br/reference/introducao).

Para leiautes, XSDs e regras de integração, consultar a [documentação oficial vigente da NFS-e](https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/documentacao-atual). Não assumir cobertura de todos os municípios a partir da descrição de um GitHub.

## Comportamento esperado

1. Selecionar a empresa e procurar a pessoa por nome ou CPF/CNPJ. A consulta deve respeitar tenant, empresa, vínculo e permissões.
2. Preencher nome, documento e e-mail a partir do cadastro. Configurar um contato fiscal principal; vários contatos exigem escolha explícita, sem disparar para todos.
3. Carregar os dados do emitente e o perfil de serviço da empresa. Valores e referência vêm do evento financeiro/contrato, quando disponível; não inferir pagamento pela simples criação de um cadastro.
4. Criar automaticamente o recibo após pagamento confirmado por fonte confiável ou declaração autorizada da equipe. Antes disso, manter rascunho sem quitação. Recorrência gera previsão; só confirma quitação após pagamento.
5. Na NFS-e, emitir conforme o evento de prestação configurado e perfil tributário homologado. A emissão fiscal e o recebimento financeiro são eventos distintos.
6. Após confirmação do recibo ou autorização da NFS-e, gravar o trabalho de envio na mesma transação que registra esse estado. Processar fora da requisição do usuário.
7. Enviar ao e-mail fiscal selecionado do destinatário: recibo PDF ou DANFSe e XML autorizado, conforme disponibilidade. Nunca apresentar PDF local de rascunho como nota autorizada.
8. Mostrar situação do documento e da entrega separadamente, com consulta e reenvio autorizado. Uma falha no e-mail não pode gerar uma nova nota ou um novo recibo.

Cliente/fornecedor é papel cadastral; pagador, beneficiário, prestador e tomador são papéis do documento. Para pagamento a fornecedor, a empresa pode ser pagadora e o fornecedor beneficiário. O modelo atual de recibo é orientado a recebimento pela empresa e precisa ser ampliado para essa direção; não basta trocar o nome do pagador. Nota recebida de fornecedor deve entrar no fluxo de documentos recebidos, sem emitir em nome dele.

## Escopo técnico proposto

### Cadastros e documentos

- Acrescentar contato fiscal principal por pessoa/empresa, com histórico de alterações.
- Resolver o destinatário no servidor, sem confiar no e-mail enviado pelo navegador como prova do vínculo.
- Guardar pessoaId, vínculo, evento de origem e uma cópia dos dados usados na emissão. Alteração cadastral posterior não muda o documento emitido.
- Incluir direção do recibo, pagador e beneficiário explícitos. Preservar compatibilidade com recibos antigos.
- Cadastrar perfil fiscal por empresa e serviço: inscrição municipal, município, regime, códigos e parâmetros vigentes. A contabilidade valida esses perfis.
- Modelar pagamentos parciais e estornos: cada baixa pode gerar recibo próprio; desfazimento precisa de histórico, não exclusão da evidência anterior.

### Entregas e processamento

- Criar registro persistente de entrega contendo tenantId, empresaId, tipo/id/versão do documento, contato e endereço utilizados, hash do anexo, estado, tentativas e identificador do provedor.
- Estados sugeridos: pendente, processando, aceito pelo provedor, entregue, devolvido, falhou e resultado incerto. Entregue exige evidência do provedor; resposta SMTP de aceitação não comprova chegada à caixa.
- Impor chave única por empresa, documento, versão e finalidade. Reenvio explícito cria nova tentativa auditada, sem nova emissão.
- Processar com bloqueio/lease, limite de tentativas, espera progressiva e tratamento de tarefas sem conclusão. A fila pode repetir execução; o manipulador precisa ser idempotente.
- Em timeout depois de possível aceitação SMTP, registrar incerteza. SMTP não garante envio exatamente uma vez; não prometer ausência absoluta de mensagens duplicadas. Preferir provedor com idempotência e consulta por identificador quando necessário.
- Manter dados fiscais e credenciais fora do payload público da fila. Trabalhador revalida tenant/empresa e estado atual antes de acessar documento e enviar.
- Guardar anexos em armazenamento privado e permitir consulta autenticada pelo portal. Endereços de arquivos retornados pelo provedor exigem domínio permitido e validação antes de download.

### Provedor fiscal e interface

- Ampliar `ProvedorNfse` para recuperar XML/DANFSe e eventos necessários. O contrato atual cobre apenas enviar/consultar estados.
- Conciliar retorno pela mesma referência; timeout não autoriza emitir novamente com outra referência.
- Separar município da prestação e do emitente quando exigido. Não transportar o payload municipal Focus diretamente para uma biblioteca nacional sem mapeamento próprio.
- Interface: busca de pessoa, pré-preenchimento, e-mail fiscal, pendências, origem do documento, prévia, situação fiscal, situação de entrega, histórico e reenvio.
- Permissões específicas para configurar automação, confirmar pagamento, emitir em produção e reenviar. Webhooks de pagamento/fiscal/e-mail devem ter autenticidade e repetição verificadas.
- Destinatário sem e-mail válido gera pendência visível. O requisito de envio automático permanece ativo; não se inventa endereço nem se envia para um contato alternativo sem escolha registrada.

## Ordem de desenvolvimento e aceite

| Etapa | Entrega | Evidência necessária |
|---|---|---|
| 1 | Seleção de cadastro e perfis de empresa/serviço | Cliente, fornecedor e outros vínculos preenchidos sem acesso entre empresas não autorizadas; contato ausente e ambíguo tratados. |
| 2 | Recibo integrado ao pagamento | Evento repetido e concorrente produz um recibo/numeração; pagamento parcial e direção de fornecedor corretos. |
| 3 | Caixa de saída, trabalhador e SMTP | Documento confirmado e trabalho persistem juntos; reinício retoma pendência; falha não muda o estado fiscal; anexos correspondem à versão emitida. |
| 4 | Arquivos e conciliação NFS-e | Homologação com autorização, rejeição, timeout, consulta, cancelamento e arquivos; nenhuma reemissão indevida. |
| 5 | Operação completa | Tela e portal mostram estados independentes; reenvio auditado; e-mail inválido/devolvido gera pendência; testes de ponta a ponta usam destinatários de teste. |

Não há estimativa confiável de prazo antes de validar persistência publicada, provedor de e-mail e configuração fiscal. A ativação depende de remetente/domínio de e-mail, infraestrutura do trabalhador, banco persistente, dados do emitente e homologação do provedor por município. A pesquisa não confirmou essas configurações em produção.

## Validação desta entrega

Foram lidos o código fiscal, cadastro de pessoas, formulário e configuração de infraestrutura, além das fontes públicas acima. A página publicada foi verificada até a tela de login. Os 17 testes existentes do módulo fiscal passaram (12 de documentos e 5 de persistência); eles verificam a base atual, não o fluxo proposto ainda não implementado. Não houve envio de e-mail, transmissão de nota, alteração de credenciais ou publicação.
