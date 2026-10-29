# Casa Nova: ficha do cliente, captação e atendimento

Data: 28/10/2026. Escopo: análise dos modelos enviados e do código existente. Este documento é uma proposta operacional; não comprova implantação de novos campos nem contém clientes reais.

## Diagnóstico das fichas recebidas

Foram recebidos três PDFs; os dois de venda têm conteúdo binário idêntico. Há dois modelos distintos, ambos com duas páginas e campos em branco. São fichas de captação de imóvel e autorização do proprietário, não fichas de demanda de comprador ou locatário.

| Modelo | Conteúdo identificado | Complemento necessário |
| --- | --- | --- |
| Venda | Identificação do vendedor e cônjuge, documentos, contato, residência, matrícula, terreno e construção, proposta, descrição, captador, chaves, fotos, código e autorização | Descrição estruturada, disponibilidade, situação documental conferida, negociação e histórico da autorização |
| Locação | Locador e cônjuge, documentos, energia e água, condomínio, repasse bancário, aluguel, matrícula, IPTU, pintura, declarações, áreas, captador e autorização | Responsabilidade por encargos, custo total mensal, conferência das informações, disponibilidade, regras de uso e controle de acesso a dados financeiros |

O modelo de venda menciona comissão de 5%; o de locação deixa percentuais em branco. Ambos mencionam armazenamento por 180 dias. São conteúdos dos modelos fornecidos: não converter em comissão fixa global, descarte automático, autorização assinada ou regra jurídica validada. Preservar versão, vigência, preenchimento e evidência de aceite; encaminhar os termos para revisão responsável antes de substituir o contrato.

## O que já existe no código

- Cliente 360: registros de origem, pessoas, contatos, vínculos, consentimentos, histórico e decisões de união/separação. Telefone igual não comprova identidade.
- Pedidos: interesse, visita, proposta, encomenda, anúncio, contato e simulação; responsável, situação, observações e próxima ação.
- Encomenda: finalidade, tipos, bairros, cidade, faixa de preço, quartos, suítes, vagas, área, financiamento, características e texto.
- Atendimento contextual: cruza encomenda com imóveis publicados da mesma empresa; até três opções com motivos e rascunho revisável. Os critérios existentes são obrigatórios. Não há envio nessa tela.
- Radar de demanda: procura agregada, encomendas abertas e lacunas de oferta; eventos de busca não equivalem a pessoas únicas.
- Imóvel: vínculo de proprietário, localização, preços, características, fotos, vídeos e ficha detalhada. Isso não comprova um processo completo de captação documental.

Lacuna concreta: a atualização comum de pedido altera situação, responsável e observações, mas não oferece uma ficha completa de qualificação revisável. O cruzamento atual não diferencia preferências negociáveis de exigências nem resolve automaticamente o custo mensal total. Documentação e dados bancários não devem ser colocados em observação livre ou em informação pública do imóvel.

## Ficha proposta: identificação e relacionamento

| Campo | Regra de uso |
| --- | --- |
| Pessoa vinculada e protocolo | Vincular cadastro confirmado, mantendo uma pessoa com várias demandas e imóveis |
| Nome e contato preferido | Coletar o mínimo necessário; confirmar canal, melhor horário e autorização de contato |
| Papel | Comprador, locatário, vendedor, locador, investidor; permitir múltiplos papéis |
| Origem | Balcão, indicação, site, portal ou WhatsApp; manter referência sem expor dados em URL |
| Responsável | Corretor ativo da empresa e substituto quando necessário |
| Situação | A qualificar, em busca, opções apresentadas, visita, proposta, concluído ou suspenso |
| Próxima ação | Ação, responsável, prazo, conclusão e resultado |
| Qualidade | Informação declarada, confirmada, desatualizada ou ausente; origem e data |

CPF, RG, comprovantes e dados bancários entram apenas na etapa em que forem necessários, em área restrita. Não são requisito inicial para entender a procura. Cônjuge ou coproprietário exige vínculo próprio confirmado, sem união automática por sobrenome ou telefone.

## Ficha proposta: demanda de compra ou locação

Preenchimento utilizável pela equipe:

- Protocolo: ______  Cliente vinculado: ______  Corretor: ______  Atualização: ______
- Objetivo: [ ] comprar [ ] alugar [ ] investir. Uso: [ ] residencial [ ] comercial [ ] rural.
- Tipo(s) de imóvel: ______. Cidade/UF: ______. Bairros aceitos: ______. Regiões excluídas: ______.
- Valor desejado: ______. Limite máximo confirmado: ______. Valor inclui encargos? ______.
- Locação: teto mensal total ______; aluguel ______; condomínio ______; IPTU mensal equivalente ______; outros encargos ______; valores pendentes de confirmação ______.
- Compra: recursos próprios declarados ______; precisa de financiamento? ______; entrada disponível ______; parcela confortável declarada ______; permuta? ______. Pré-análise e aprovação são etapas distintas.
- Prazo pretendido de mudança/compra: ______. Motivo informado voluntariamente: ______.
- Quartos mínimos ______; suítes ______; vagas ______; área mínima ______; tipo de área: [ ] construída [ ] terreno [ ] útil.
- Exigências: ______. Preferências negociáveis: ______. Itens que impedem a escolha: ______.
- Uso pretendido: ______. Necessidades funcionais do imóvel: ______. Registrar necessidades de acesso sem exigir diagnóstico de saúde.
- Locação: animais ______; mobiliado ______; garantia a avaliar ______; quantidade de ocupantes quando relevante ______.
- Disponibilidade para visitas: ______. Participantes da decisão informados pelo cliente: ______.
- O que já foi apresentado: ______. Por que não atendeu: ______. O que mudou na procura: ______.
- Próxima ação: ______. Responsável: ______. Prazo: ______. Resultado esperado: ______.

Não preencher ausências com zero, não interpretar texto livre como fato confirmado e não inferir renda, crédito ou urgência a partir de profissão, bairro ou aparência. Orçamento e necessidades servem para adequação do imóvel, não para aumentar artificialmente o preço.

## Ficha proposta: captação do proprietário e do imóvel

Manter identificação e vínculo com a pessoa; comprovação de legitimidade para negociar; coproprietários quando aplicável; endereço privado separado do endereço divulgado; matrícula e situação de conferência; finalidade; valor e condições negociáveis; data de disponibilidade; ocupação; chaves e regras de visita; captador e responsável; áreas com unidade e natureza; ambientes; fotos, vídeos e permissão de divulgação.

Locação: cadastros de água/energia, encargos e responsáveis, forma de repasse em cadastro financeiro restrito, condições da administração, vistoria e pintura. Venda: formas de pagamento aceitas, permuta, financiamento a verificar, proposta, comissão acordada e autorização versionada. Campos fiscais dos modelos devem ser revisados pelo responsável antes de virar regra de produto.

Checklist por documento: não solicitado / solicitado / recebido / em conferência / validado / pendente / não aplicável; autor e data da conferência. Recebimento de arquivo não significa validação nem assinatura. Não publicar CPF, RG, conta, Pix, assinatura ou documento de propriedade no anúncio.

## Como atender cada demanda

1. Vincular pessoa e abrir demanda sem duplicar automaticamente cadastros.
2. Confirmar finalidade, localização, limite de preço, exigências e prazo. Se faltar requisito básico, mostrar perguntas pendentes em vez de afirmar compatibilidade completa.
3. Comparar primeiro o acervo próprio publicado e atualizado. Exigência não pode ser relaxada; preferência pode ordenar opções, com explicação.
4. Separar resultado em compatível para conferência, informação insuficiente e incompatível. Ausência de dados não equivale a atendimento do requisito.
5. Na locação, calcular custo total apenas com encargos conhecidos e periodicidade clara. Se faltar IPTU/condomínio, sinalizar total incompleto. Não apresentar aluguel como custo final.
6. Apresentar poucas opções com motivos, ressalvas e data. Para opção aproximada, explicar a diferença e pedir ao cliente se aceita revisar o requisito; não alterar sua ficha silenciosamente.
7. Sem opção própria, gerar tarefa de captação pelo perfil. Consultar referências públicas externas em fluxo separado, identificando origem, data e necessidade de conferir disponibilidade e possibilidade de parceria. Anúncio de terceiro não é estoque da Casa Nova.
8. Preparar rascunho para revisão, registrar retorno e agendar visita. Integração de envio exige canal configurado e autorização correspondente; rascunho não comprova mensagem enviada.
9. Registrar proposta, negociação e resultado. Ao recusar, guardar motivo estruturado: preço, região, características, documentação, prazo, indisponibilidade ou outro informado.
10. Reavaliar demandas ativas quando entrar imóvel, mudar preço, houver retorno ou vencer próxima ação. Evitar notificações duplicadas e encerrar acompanhamento quando suspenso/concluído.

## Exemplo ilustrativo, sem dados reais

Demanda de locação com teto total de R$ 2.200, dois quartos e uma vaga. Imóvel A: aluguel R$ 1.800 + condomínio R$ 250 + IPTU mensal R$ 100 = R$ 2.150, sujeito à conferência de outros encargos e disponibilidade. Imóvel B: aluguel R$ 2.000 e condomínio desconhecido: custo incompleto; não declarar dentro do teto. Imóvel C: uma vaga não informada: requisito pendente, não compatível confirmado. Sem opção: captar unidade com esses limites, sem aumentar orçamento automaticamente.

## Indicadores para decidir

- Demandas ativas com perfil mínimo confirmado e data da última revisão.
- Demandas sem opção própria; distribuição por finalidade, bairro, tipo e faixa de orçamento.
- Pendências documentais por etapa e tempo aguardando conferência.
- Tempo até primeiro atendimento, próximas ações vencidas e tempo por etapa.
- Opções apresentadas, respostas, visitas, propostas e conversão com denominadores definidos.
- Motivos de descarte e diferença entre preço solicitado e orçamento confirmado.
- Cobertura e atualização dos imóveis comparados; ausência de encargos ou características.

Não somar buscas anônimas, pedidos e pessoas como se fossem a mesma medida. Definir período e estados incluídos em cada indicador. Não usar raça, religião, saúde, estado civil ou outras características pessoais como critério automático para ordenar interessados.

## Entrega em etapas e aceite

1. Ficha de qualificação ligada ao pedido e ao Cliente 360: edição com revisão, confirmação de dados e próxima ação. Aceite: mesma pessoa pode ter duas demandas independentes; alterações não apagam histórico.
2. Captação digital de venda/locação: checklist derivado dos PDFs, vínculo proprietário/imóvel, autorizações e arquivos privados. Aceite: anúncio público não expõe dados pessoais e arquivos recebidos não aparecem como validados.
3. Análise de adequação: exigências, preferências, informações ausentes e custo total. Aceite: imóvel acima do teto ou com exigência não atendida não é classificado como compatível; encargos desconhecidos não viram zero.
4. Atendimento e retorno: opções, agendamento, motivos de descarte e tarefas de captação. Aceite: toda próxima ação tem responsável e prazo; envio só registra sucesso após confirmação do provedor.
5. Automação e indicadores: recalcular por evento, limitar duplicidade, respeitar empresa e permissões. Aceite: alterações de outra empresa não aparecem; demanda encerrada não recebe novas ofertas automáticas.

Esta entrega analítica não modifica contratos assinados, não cadastra pessoas fictícias em produção e não declara novas integrações ativas. Implementação, migrações, testes e publicação devem ter evidências próprias.

## Evidências do código inspecionado

- packages/mod-pessoas/src/cliente360.ts
- packages/mod-imobiliaria/src/tipos.ts
- packages/mod-imobiliaria/src/index.ts, pedidos.atualizar
- packages/mod-imobiliaria/src/atendimento-contextual.ts e respectivos testes
- packages/mod-imobiliaria/src/radar-demanda.ts
- apps/site-imobiliaria/src/plataforma/ContextoAtendimento.tsx
- apps/site-imobiliaria/src/painel/Pedidos.tsx

## Áudios

Transcrição local concluída com faster-whisper (modelo small, português); nomes e termos comerciais podem exigir revisão humana. Não foi enviado conteúdo dos áudios a provedor externo.

Áudio das 08h43 (62 segundos): pede digitalização das fichas de venda e locação e acesso interno pela equipe. Cita expressamente nome e telefone do proprietário, endereço, notas sobre imóvel/negociação e números de UC SAMAE e Energisa. Exige que essas informações não apareçam para visitantes/clientes.

Áudio das 08h44 (26 segundos): pede CRM para interessados, nome, telefone e e-mail quando disponível, alimentação contínua a cada ligação/conversa, anotações e esteira de atendimento.

Complemento escrito do solicitante: digitação ou importação documental; ficha por cliente no 360; mapear oportunidades, adequação da oferta e momento de abordagem. A implementação da especificação 047 incorpora esses requisitos; seu estado de verificação consta nas tarefas e evidências, sem confundir proposta com publicação.


## Implementação verificada em 28/10/2026

Implementados no projeto: cadastro manual de interessado no Cliente 360; aba Ficha e oportunidades; múltiplas demandas/captações; etapas da esteira; responsável, próxima ação, prazo e bloqueio de abordagem até data combinada; histórico de revisões com conflito de versão; registro append-only de ligações/conversas; campos privados de proprietário, endereço, UC Energisa/SAMAE e negociação; importação assistida de PDF textual, TXT e JSON; cruzamento com acervo próprio publicado e atualizado há até 30 dias.

A consulta de abordagem considera autorização declarada na demanda, base de atendimento atual no cadastro e diário de contatos do grupo. Contatos realizados pela equipe registrados nesta ficha passam a integrar esse diário. Registro de conversa não envia mensagem. Critérios incertos geram perguntas e dados imobiliários incompletos ficam pendentes. Encargos desconhecidos não são tratados como zero.

Evidências locais: pnpm verificar passou nas 40 tarefas; arquitetura sem violações; licenças conferidas em 20 workspaces; 11 testes com PostgreSQL real, incluindo persistência, isolamento e concorrência da ficha; regressão completa com 96 jornadas aprovadas e quatro opcionais sem dados de exemplo ignoradas; jornada de CRM repetida em computador/celular confirmando a conversa após recarregamento.

Limites desta entrega: importação por campos/rotulagem conhecida, com revisão humana, sem OCR de imagem/escaneamento; arquivo lido localmente não é arquivado por essa importação; comprovantes completos continuam sujeitos ao módulo Documentos e sua configuração; comparação nova usa acervo próprio, sem assumir disponibilidade de anúncios de terceiros; não há novo disparo automático de mensagens nem sincronização de conversas externas nesta aba; a fila exibe até 500 fichas e indica quando parcial; dados de captação não substituem contrato ou assinatura. Preferências livres são registradas para a equipe, não reinterpretadas como exigências confirmadas.

A entrada de uma nova oportunidade recalcula a análise quando a ficha é consultada; esta entrega não instala um agendador de envio por cliente. As sugestões gerais e oportunidades das outras empresas continuam nas áreas já existentes do Cliente 360 e da Central de negócios, sujeitas às permissões e bases de compartilhamento.
