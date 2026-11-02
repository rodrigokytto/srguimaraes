# Estúdio — direção Cinema e qualidade de origem

## Problema e referência
Os filmes fornecidos pelo usuário (WhatsApp 23,53s e Reels47s) mostram fachada, transformação ilustrativa, ambientes, câmera estável, materialidade fotográfica e encerramento de marca. O atual motor GPU repete/reordena referências por uma tabela fixa e desacelera cada câmera pela metade; o editor distribui todos os planos igualmente. Aumentar resolução de saída ou taxa de bits não comprova melhora estética.

## Implementação
- Direção Cinema opcional e reversível, preservando textos, mídias e ordem; preparação desativa geração ao importar e simulação de construção, que precisam de decisão explícita.
- Ritmo breve/equilibrado/destaque, com distribuição por quadros. A mesma linha do tempo orienta legendas, prévia, compositor, geração por cena e manifesto GPU.
- Cinema GPU respeita cada cena, inclusive revisitas à mesma imagem com textos distintos. Até30cenas, de1a8segundos, duração coerente e4segundos de marca.
- Fotos são preservadas por padrão; tratamento de perspectiva é escolha por cena. Não há promessa de equivalência geométrica de uma geração: a conferência arquitetônica continua necessária.
- Bloqueio de referências com ampliação superior a1,5vez, clipe curto e baixa fluidez na revisão local. API e worker conferem resolução original antes da inferência no Cinema GPU.
- Sem desaceleração2x ou interpolação óptica artificial no Cinema. Legado preservado.
- Contrato Cinema confirmado pelo motor privado antes de reservar/enviar a produção; um worker antigo não pode ignorar a nova direção silenciosamente. Atualizar o worker de forma imutável e conferir capacidade antes da integração.
- Arquivo final do worker conferido por ffprobe: H264/AAC, dimensões,30fps e duração antes de estado pronto. Teste técnico não é certificado de qualidade estética.
- Caminho próprio continua usando imagens/clipes enviados. GPU gera câmera via motores existentes; Higgsfield/Veo/Comfy permanecem disponíveis por cena. Nenhum provedor, rede ou GPU foi ativado nesta entrega.

## Aceite
Testes de ritmo e SRT sem deriva; manifesto mantém ordem e repetições; fontes pequenas rejeitadas sem chamada GPU; contrato Python19casos; exportação real do compositor em computador/celular com Cinema, persistência de ritmo e rascunho. Nenhuma migration nem nova dependência de produto. Integração apósPR106e sobre MFA/fiscal mais recentes pelo único publicador.

## Validação visual ainda necessária para afirmar superioridade
Gerar os filmes23s e47s a partir do modelo/fotos originais do projeto, sem reutilizar quadros com logo já incorporado dos anexos. Comparar lado a lado: aberturas/telhado/materiais, estabilidade temporal, foco, variedade e progressão dos planos, mixagem audível, enquadramento e marca. Corrigir cenas que não passem. A entrega de código não prova que um novo filme superou os anexos. Geração real de modelos e avaliação desse filme não foram concluídas por esta alteração isolada.
