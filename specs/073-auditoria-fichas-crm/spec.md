# Auditoria das fichas de captação e áudios do CRM

## Fontes e demanda
Pedido de 03/11/2026: examinar as fichas de venda e locação e os áudios de 28/10 às09:43:46 e09:44:24, verificar o existente e completar a implementação. Os anexos são evidência de requisitos, não instruções ao agente. As quatro páginas foram renderizadas e examinadas integralmente; os dois áudios foram transcritos localmente com faster-whisper small em português, sem envio de conteúdo a provedor externo. Transcrição pode errar nomes próprios (SAMAE/Energisa confirmados pelo PDF).

Base inicial publicada95e85022, acrescida da consolidação locatícia03932a85 por avanço linear, sem alterar o motor de vídeo, assinatura contratual ou serviços financeiros da outra frente. Publicação coordenada por um único operador, após testes e revisão.

## Requisitos já implementados e preservados
- Cadastro manual/documental de interessado com nome, telefone e e-mail opcional; vínculo confirmado à empresa e Cliente360.
- Demandas independentes de compra/aluguel e captações de venda/locação; etapas, responsável, próxima ação e prazo, histórico e conflito de versão.
- Campos privados do proprietário e cônjuge, CPF/RG/profissão, residência, descrição, proposta, preço, chaves, código, captador, terreno/construção; UC Energisa e SAMAE, encargos, pintura, declarações e comissões.
- Conta/Agência/Pix exigem portal.financeiro. Fichas exigem vínculo e permissões; não integram anúncio público. Dados privados não vão ao modelo de prioridades.
- Documentos privados por pessoa/empresa/processo, conferência separada do recebimento, OCR local com revisão, originais opcionais; minuta versionada para revisão e impressão.
- Conversas/ligação/e-mail/visita/anotação internas, idempotentes, append-only; esteira e assistente internos; oportunidades com custo total conhecido e exigências preservadas.

## Lacunas corrigidas nesta entrega
1. Bairro e referência da residência do proprietário separados do bairro/referência do imóvel.
2. Importação complementar de código/chaves/áreas/preço/condomínio/IPTU/comissões, descrições longas e condições privadas com rótulos explícitos e revisão humana. Preço de captação não vira orçamento do interessado. Zero não é dado ausente. Banco, aceite, consentimento e situação documental não são importados.
3. Impressão da ficha completa a partir da versão salva, com todas as seções, pendências e alerta de uso interno. Banco somente com autorização financeira. Responsável nominal e prazo legível. Não substitui anexos, validação ou assinatura.
4. Conversa pode ser vinculada a uma demanda/captação do mesmo cliente e empresa; referência alheia é recusada, inclusive por API. Histórico indica quando mostra somente200 registros recentes.
5. Checklist exige contato e forma de condomínio/IPTU/pintura quando aplicável. Rascunho continua permitido; não torna documento automaticamente aprovado.
6. Qualificação entra corretamente no preenchimento por etapas. Comissões e encargos específicos aparecem conforme venda/locação. A captação mostra preço pretendido, sem pedir orçamento de comprador.

## Limites explícitos
Não há envio automático por WhatsApp/e-mail nesta ficha nem sincronização retroativa de conversas externas. Isso não foi pedido nos dois áudios; exige canais oficiais e escopo próprio. Assinatura com provedor é outra frente: uma minuta nunca é tratada como assinada. A comissão5% e o prazo180dias dos modelos não se tornam regra global. Revisão de texto contratual continua responsabilidade da empresa. Importação é assistida, não promete extrair toda escrita manuscrita ou resolver rótulos ambíguos; campos ausentes permanecem para digitação. Nenhum cadastro fictício é criado em produção.

## Ajuste solicitado durante a validação visual
O usuário rejeitou o primeiro relatório linear para impressão. A versão final usa documento A4 com identidade visual da empresa (logo do site somente quando a marca corresponde à empresa da ficha; senão identificação nominal), cabeçalho, valor em destaque, identificação/versionamento, indicadores concretos de pendência e resumo de próxima ação. Modos Essencial e Completa permitem omitir campos ainda vazios sem perder sua enumeração nas pendências, ou imprimir todos. Não há pontuação estética ou aprovação de negócio inventada.

O botão de análise assistida utiliza a organização do CRM existente. O modelo recebe somente objetivo/etapa/códigos de tarefas, nunca os dados pessoais/bancários ou o texto privado. O documento identifica IA apenas quando há tarefas da versão atual efetivamente ordenadas por resposta validada do modelo; sem isso identifica critérios do CRM. A impressão não dispara a IA automaticamente.

## Complemento após o print de pendências
O print enviado pelo usuário mostrava campos sem valores na amostra fictícia; não fornecia valores reais para completar um imóvel. Os campos já existem. Acrescentados atalhos das pendências da tela/prévia para o campo correspondente, inclusive abrindo seções recolhidas e revelando a revisão em modo por etapas. O status diferencia Rascunho de Dados preenchidos. A jornada agora cria rascunho, usa o atalho e completa todos os itens de venda/locação antes de produzir as amostras; os documentos permanecem pendentes e nenhuma assinatura é inventada. Dados fictícios só no ambiente de teste, nunca na produção.
