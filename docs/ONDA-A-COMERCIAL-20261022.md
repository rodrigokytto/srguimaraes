# Onda A comercial — 22/10/2026

Estado: publicado e conferido no domínio principal em 22/10/2026, 21:45 de Cuiabá. PR único #21, branch integracao-final-20261022 → main. Entrada principal: https://nossaguimaraes.kytto.com.br/plataforma?locale=pt-BR .

## O que foi implementado

1. **Próximas ações do grupo:** até dez ações por seleção de empresa/vendedor, três motivos verificáveis, prioridade operacional versionada, filtros, conclusão, adiamento e descarte com motivo. Histórico e idempotência persistem em crm.registro. Administrador pode pausar/retomar por empresa sem apagar histórico. A fila anterior da imobiliária e o painel de prioridades das quatro áreas foram preservados.
2. **Cabe no meu bolso:** SAC/Price no site usa POST para manter renda fora da URL, invalida cenário ao editar e oferece referências do Banco Central com instituição, modalidade, período, consulta e origem. Taxa de configuração é identificada como exemplo; falha da fonte permite informar uma taxa sem alegar oferta vigente. O envio intencional da simulação guarda faixa de compra de R$ 50 mil e qualifica a oportunidade no CRM; renda exata não é guardada no lead ou no evento. Simulação da construtora e crediário próprio da Ótica permanecem preservados, sem trocar silenciosamente suas modalidades.
3. **Encomenda compatível:** acervo publicado, unidades disponíveis da Construtora e referências ativas do radar participam por serviços declarados. Cidade, operação, tipo, preço e atributos exigidos são conferidos; ausência de dado não satisfaz exigência. Leilão não vira venda convencional. Referência externa vencida ou removida sai das novas correspondências. A tarefa preserva referência, preço anunciado/de tabela, data e link de origem quando disponíveis. Mudança de versão pode reabrir revisão; histórico permanece.
4. **Recompra da Ótica:** régua comercial de 12/18/24 meses por ciclo de compra, consentimento de marketing da própria empresa, invalidação por nova compra ou revogação. O lembrete clínico permanece separado dentro da Ótica, com finalidade própria. A ferramenta comercial não consulta receitas nem retorna datas/motivos clínicos, mesmo quando existe consentimento de saúde.

## Atualização e mensagens

Eventos de lead, imóvel, unidade, compra e consentimento atualizam a fila. A rotina horária reconcilia os registros. Falha de uma fonte conserva o snapshot anterior e impede decidir ou preparar contato com informação que não foi revalidada. O painel oferece reavaliação manual e atualização periódica.

**Preparar WhatsApp** confere vínculo do pedido com Pessoas, canal da empresa, conversa disponível, template de marketing aprovado, consentimento e limites do grupo. Leva ao atendimento para revisão; não significa mensagem enviada. Antes da entrega, o canal verifica novamente consentimento, descadastro e aprovação do template. A reserva de contatos do canal é serializada por tenant e respeita quatro contatos em 30 dias e intervalo de 48 horas.

Envio automático externo não foi ativado nesta entrega. Meta/feeds, fiscal e bancos continuam sujeitos à configuração e homologação que o responsável adiou. Não foram inseridas credenciais, emitidas notas, concedido crédito ou enviadas mensagens para testar a publicação. Lembrete de saúde não autoriza promoção comercial.

As permissões da fila são crm.comercial.ler, crm.comercial.gravar e crm.comercial.configurar; elas não liberam os endpoints gerais anteriores do CRM. As empresas e origens disponíveis são filtradas no servidor.

## Preservação da entrega paralela

A produção foi encontrada em guimaraes-teste-espdd27db6, código dd27db64, após a consolidação anterior. Foi conciliada integralmente a branch codex/especialistas-dados-20261022 até 3a60290, incluindo quatro especialistas, prioridades gerais e indicadores Selic/IPCA. O manifesto liberacao-especialistas-20261022.json foi preservado. Não houve merge do próprio PR.

## Verificações locais

- Tipos e testes: 748 aprovados; arquitetura sem violações em 467 módulos/1592 dependências; licenças em 20 workspaces.
- Site: oito jornadas aprovadas, incluindo POST sem renda na URL e invalidação do simulador.
- Portal: 44 jornadas em computador/celular; a nova jornada valida chegada do lead, conclusão auditada e pausa/retomada.
- Produção local: Postgres real, papel sem DDL/bypass, 14 módulos, oito testes de API e 40 jornadas aprovados; quatro testes exclusivos de exemplos não executados.
- Histórico real lido sem escrita: 34 entradas. Ensaio em Postgres 16.15 reproduziu 33 arquivos com checksum e preservou o marcador legado otica/0001_registros.sql sem checksum. Aplicou apenas crm/0002_acoes_comerciais.sql, verificou 31 arquivos atuais e reaplicou zero. O conteúdo original do marcador nulo não foi atestado. O ensaio não substitui restauração de backup nem copia dados de clientes.

Evidências agregadas em specs/019-proxima-melhor-acao/evidencias/. Os registros fictícios foram criados apenas nas instâncias locais isoladas. Publicação, revisão, digest, backup e conferência visual constam abaixo e no manifesto de liberação.

Referência pública: [taxas de juros do Banco Central](https://www.bcb.gov.br/estatisticas/txjuros). Taxas agregadas variam conforme instituição, modalidade, período e cliente; não representam aprovação ou CET contratual individual.

## Conferência da primeira candidata

A imagem 5ce8d42 passou por CI, Qualidade, Segurança, testes internos e scanner (zero HIGH/CRITICAL corrigíveis). Backup anterior à migração: 1792717731260, SUCCESSFUL. Execução guimaraes-unificada-migrar-fcv95 aplicou somente crm/0002; permissões concluídas em guimaraes-unificada-permissoes-nmk6h. A candidata guimaraes-teste-00075-har permaneceu sem tráfego. A conferência encontrou aviso que citava a taxa inicial após trocar a taxa do cenário; o aviso foi corrigido para acompanhar o valor efetivamente calculado. Regressão primeiro falhou com taxa zero/aviso 11,5%, depois oito jornadas passaram em computador/celular. Não houve alteração de migration aplicada ou de cálculo financeiro nesta correção. A revisão anterior em produção foi preservada.

## Publicação final

Código 132ed662900af382858a7403809dee8c9949698d, Cloud Build d996464d-cf76-4bf7-8171-efd2aeb14c59 SUCCESS. Imagem pelo digest sha256:0a550fecde2c8fe82d59122a6cc863a54cbd57b43daa049a4ec2ac1676d04c16; smoke aprovado e zero HIGH/CRITICAL corrigíveis. CI 39885015391, Qualidade 39885015455 e Segurança 39885015668 concluídos com sucesso no commit exato.

Backup final 1792719552110 SUCCESSFUL, além do backup 1792717731260 anterior à única migration desta onda. Conferência final guimaraes-unificada-migrar-tf7j8: ok=true, migrationsAplicadas=0, sem diferença de checksum. As permissões já foram aplicadas em guimaraes-unificada-permissoes-nmk6h. Nenhuma migration aplicada foi alterada.

A revisão guimaraes-teste-00076-mil foi conferida autenticada em 11 áreas e no simulador público, em 1440 e 390 px (24 conferências, sem transbordamento horizontal ou erro de console). Portal financeiro terminou o carregamento; integrações e radar preservados. O aviso acompanha a seleção CAIXA 12,05%. A primeira candidata 00075-har não foi promovida. Após conferência, a revisão 00076-mil recebeu 100% às 21:45:38, por promoção da revisão exata com etag, preservando 14 tags e configuração/segredos/conta/Cloud SQL/recursos. Reversão: guimaraes-teste-espdd27db6, somente tráfego; não desfazer a migration.

No domínio principal, prontidão persistente e saúde HTTP200 com 14 módulos. Sitemap: 362 URLs, todas no domínio nossaguimaraes.kytto.com.br; robots permite páginas comerciais e bloqueia áreas privadas. Fila autenticada carregada no domínio principal, revisão exata confirmada pela interface. Sem inserir dados fictícios, enviar mensagens, emitir notas ou movimentar valores em produção. PR #21 permanece aberto para revisão humana, sem merge próprio. Manifesto: infra/gcp/producao/liberacao-onda-a-20261022.json.
