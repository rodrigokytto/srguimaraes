# Geração e publicação automática do estúdio

O usuário escolheu gerar e publicar ao concluir, segundo regras previamente definidas. Novos projetos usam essa preferência. Após o envio das fotos, páginas PDF ou modelo SKP/GLB, o estúdio monta o filme, aplica áudio e identidade da empresa e guarda o resultado. Fotos e plantas viram cenas; um PDF não é reconstruído automaticamente em 3D. O SKP utiliza geometria e câmeras disponíveis. A aba precisa ficar aberta até o filme ser guardado: o compositor utiliza o navegador.

## Contas e regras

A seção Publicação automática nas redes aparece dentro do estúdio. Um administrador configura o aplicativo Meta/TikTok, conecta a conta pela autorização oficial, seleciona as contas nas regras e salva os limites. Credenciais são cifradas no servidor e nunca retornam à tela. A permissão `imobiliaria.midia.publicar` é separada da edição de imóveis e atribuída ao administrador.

O padrão inicial é publicação automática ligada, nenhuma conta selecionada, máximo de três publicações por conta em 24 horas, intervalo mínimo de 60 minutos e sem republicar novas versões do mesmo projeto. Nenhum envio ocorre sem contas conectadas e selecionadas. Uma exportação reserva uma publicação por conta e versão; repetir a conclusão do upload não duplica o pedido.

Instagram usa conta profissional ligada à Página autorizada. Facebook publica Reels na Página. Os aplicativos precisam dos produtos, permissões e avaliações aplicáveis da Meta. Não foram conectadas contas reais nesta entrega; testes de provedores são simulados, sem publicações externas.

O adaptador TikTok implementado é Content Posting API / Direct Post. A tela exige revisão do vídeo, privacidade escolhida sem valor padrão, permissões de interação e confirmação de música; o aplicativo público precisa de auditoria e domínio de mídia verificado. Esta exigência impede prometer postagem totalmente automática por essa modalidade. A Organic API / Accounts API for Business oferece publicação em conta própria e foi identificada como alternativa apropriada para avaliar com a aprovação empresarial; ainda não é um adaptador implementado. Não tratar a mera existência do endpoint como autorização da conta.

## Execução no servidor

A fila é privada por empresa e sobrevive ao fechamento da aba depois que o filme foi guardado. Um Cloud Scheduler dedicado chama `POST /api/estudio/redes/agendar`, com identidade Google validada pelo servidor. Variáveis: `ESTUDIO_REDES_AGENDADAS=1`, `ESTUDIO_AGENDADOR_CONTA` com e-mail da conta de serviço e `ESTUDIO_URL_PUBLICA` com a origem HTTPS canônica. A audiência OIDC é a URL completa do endpoint. O agendador trata apenas a fila de redes do estúdio.

Estados de publicação: pendente, aguardando usuário (TikTok), enviando, processando, publicado, falhou, incerto ou cancelado. Em resultados incertos após pedidos de publicação, o sistema interrompe a repetição para evitar duplicatas e solicita conferência na rede. Publicações confirmadas guardam o identificador remoto e, quando fornecido, o link.

Somente a rede autorizada recebe uma URL temporária para o filme final reservado. Fontes, plantas e modelo original continuam privados. Revogar a conta também invalida o acesso de mídia vinculado à publicação. O upload final aceita partes de até 8 MiB e compõe o objeto no armazenamento privado; download utiliza fluxo de dados, preservando filmes maiores que o limite de uma resposta não transmitida do Cloud Run.

## Publicação direta com aprovação humana (Instagram e Página)

Além dos vídeos do estúdio, a plataforma publica posts avulsos em `/api/redes/publicacao-direta` (permissão `imobiliaria.midia.publicar`), código em `apps/api/src/redes-publicacao-direta.ts`:

- Token por empresa (conta profissional do Instagram e Página do Facebook) em `PUT /api/redes/publicacao-direta/config`, cifrado com o cofre do painel (`AVISOS_SEGREDO`/`PAINEL_SEGREDO`) e nunca devolvido. Sem token, o pedido responde 503.
- `POST /api/redes/publicacao-direta/publicacoes` não publica: cria um item `publicacao_rede` na caixa de aprovação do Cérebro e IA. Só uma pessoa aprova, edita a legenda ou rejeita; agente não aprova. Antes de chamar a Meta, o processamento confere de novo a decisão na caixa.
- Instagram: contêiner + `media_publish` para imagem, carrossel (itens + `CAROUSEL`) e reels (aguarda `status_code` FINISHED pela fila). Página: `/photos` (imagem), `/feed` (texto ou link) e várias fotos (`published=false` + `attached_media`). Reels da Página seguem pelo estúdio.
- `agendadoPara` define a data; a fila é o próprio registro (estado, próxima tentativa e lease), processada pelo agendador de `/api/estudio/redes/agendar` (site padrão) ou por `POST /api/redes/publicacao-direta/processar`.
- Grava estado, id externo e link. Erro da Meta fica como veio (HTTP, código, subcódigo e mensagem). POST sem resposta vira `incerto` e não é repetido sozinho, para não duplicar post.
- LinkedIn não tem provedor modelado na plataforma e ficou de fora.

## Ferramentas e licenças

Google Auth Library 11.3.2 (Apache-2.0) valida o OIDC oficial. MP4Box.js (BSD-3-Clause), OpenSKP e Three.js (MIT), PDF.js (Apache-2.0) e WebCodecs compõem o fluxo local. Postiz foi pesquisado, mas sua licença AGPL não atende à constituição do projeto; não foi incorporado. Activepieces possui núcleo MIT e áreas comerciais distintas; não foi necessário adicionar outro serviço para a fila já suportada pela plataforma. Higgsfield e Veo permanecem opcionais, sujeitos a configuração e cobrança própria.

## Fontes oficiais

- Meta: https://www.postman.com/meta/facebook/documentation/r56bjfd/facebook-api
- TikTok Direct Post: https://developers.tiktok.com/doc/content-posting-api-reference-direct-post
- TikTok exigências de compartilhamento: https://developers.tiktok.com/doc/content-sharing-guidelines
- TikTok Business: https://business-api.tiktok.com/gateway/docs/index?doc_id=1740304387032066
- Google Auth: https://github.com/googleapis/google-cloud-node/tree/main/core/packages/google-auth-library-nodejs
- Cloud Run: https://docs.cloud.google.com/run/quotas
- Postiz: https://github.com/gitroomhq/postiz-app/blob/main/LICENSE
- Activepieces: https://github.com/activepieces/activepieces/blob/main/LICENSE
