# Estúdio de vídeos de projetos e obras

Rota da equipe: `/plataforma/estudio-videos`, acessível na Operação imobiliária e no menu. O estúdio usa a autenticação da plataforma e exige `imobiliaria.imovel.gravar`; projetos, comentários, referências e filmes são privados, limitados ao tenant e à empresa do site.

## O que está implementado

- Projetos compartilhados pela equipe, comentários persistidos e gravação com revisão otimista. Uma edição antiga recebe conflito; o sistema preserva a versão salva por outra pessoa.
- Importação em lote de JPG, PNG, WebP, MP4, MOV, MP3, WAV, M4A, PDF, SKP (SketchUp), DWG, DXF, IFC, RVT, GLB, OBJ, FBX e ZIP. Até 500 MB por arquivo, 200 ativos e 2 GB por projeto; até 200 projetos por empresa.
- PDF original preservado e primeiras 12 páginas preparadas pelo PDF.js no navegador, sem serviço externo. SKP original preservado e miniatura PNG extraída do contêiner. Fotos são normalizadas para PNG com lado máximo de 2560 pixels.
- Até 30 cenas, ordem, mídia, texto, enquadramento e movimentos editáveis. Sugestões de roteiro são modelos editoriais, não inferências sobre metragem, ambientes ou características do imóvel.
- Duração de 20 a 120 segundos, incluindo quatro segundos de encerramento. Formatos 1080×1920, 1080×1080 e 1920×1080, H.264/AAC, 30 fps, metadados no início do MP4.
- Marca, logo, cores, contato e CRECI vêm do cadastro do site. Logo e textos são sobrepostos na composição, não gerados pelo modelo de imagem.
- Música instrumental sintetizada pelo próprio compositor ou trilha importada; locução importada com ajuste de nível e redução da música. O texto da narração pode ser preparado e baixado, mas não vira fala automaticamente. Áudio original de clipes é descartado para evitar mistura acidental.
- Filme, legendas SRT e texto da narração disponíveis para download. Prévia de composição e revisão do filme final na tela. A publicação orgânica pode entrar automaticamente na fila das redes conectadas, conforme regras salvas e permissão de publicação; não cria anúncios.
- Higgsfield REST: referência privada transferida apenas após autorização explícita na tela; Kling 4.0 image-to-video, 1080p, 3–30 segundos por geração; consultar/importar e solicitar cancelamento no provedor. O resultado entra como novo ativo, preservando a referência e exigindo seleção editorial na cena.

## Configuração da plataforma

O cadastro usa o repositório genérico já existente no schema `integracoes`, sem nova migration. Produção deve conservar `GRUPO_REPOSITORIO=postgres` e o banco existente. Não configure memória para produção.

Configure o armazenamento privado por `ESTUDIO_GCS=gs://BUCKET/estudio`. Reutilize um bucket privado adequado e a conta de serviço já aprovada. O servidor usa o serviço de metadados do GCP; não armazene chaves JSON no projeto. A conta precisa ler e criar objetos nesse destino; não torne o bucket público. Nenhuma configuração de produção é aplicada por esta entrega.

Desenvolvimento: `ESTUDIO_DIR=/caminho/privado` habilita arquivos locais apenas fora de `NODE_ENV=production`. Esse caminho não deve ficar dentro dos arquivos públicos do site.

Para geração dentro do produto, configure `HF_API_KEY` somente no servidor, com a credencial completa copiada do console oficial. Não use variável `VITE_*`, armazenamento do navegador ou parâmetro de URL. A tela informa que a chave está configurada; isso não prova saldo, validade ou acesso ao modelo. A conexão só é homologada após uma geração real autorizada.

O build da API copia o pacote nativo Canvas e somente os binários instalados para a arquitetura do build para `dist/node_modules`. O Docker existente já copia `dist` inteiro. Compile no mesmo sistema/arquitetura da imagem de destino. Não há FFmpeg ou Poppler como dependência do produto.

## Higgsfield MCP e API são conexões distintas

O MCP solicitado é `https://mcp.higgsfield.ai/mcp`, com autenticação OAuth da conta. No assistente, adicione/conecte o plugin oficial Higgsfield. A conexão MCP foi confirmada e uma geração real de 6 segundos em 1080×1920 foi concluída em 29/10/2026, pelo Seedance 2.5. Esta entrega não registra tokens OAuth. A autenticação do plugin não configura automaticamente a credencial da plataforma.

O produto utiliza REST no servidor porque é o caminho documentado para incorporar geração a um aplicativo próprio. A interface `ProvedorCinema` permite outros adaptadores sem alterar o roteiro ou a identidade visual. Não há modelo alternativo substituído silenciosamente.

Geração usa créditos do provedor. O pedido é reservado no banco antes do envio externo. Resposta ambígua fica em `incerto`, sem repetição automática, para evitar cobrança duplicada. Consulte a conta Higgsfield antes de repetir. Limite de 30 gerações por projeto. Consultas e cancelamentos são limitados aos identificadores associados ao projeto autorizado. URLs de mídia devem ser HTTPS de origens homologadas; não se seguem redirecionamentos nem se repassa a chave para o armazenamento de referência.

Fontes oficiais consultadas em 29/10/2026:

- [Higgsfield: MCP e integrações](https://higgsfield.ai/enterprise-help-center/platform/integrations).
- [Higgsfield: integração de aplicativos e autenticação REST](https://open.higgsfield.ai/quick-start).
- [Kling 4.0: contrato image-to-video](https://open.higgsfield.ai/models/kling-video/v4.0/image-to-video/api-reference).
- [mp4-muxer: código e licença MIT](https://github.com/Vanilagy/mp4-muxer).
- [Canvas: código e licença MIT](https://github.com/Brooooooklyn/canvas).
- [PDF.js: código e licença Apache-2.0](https://github.com/mozilla/pdf.js).

## Como usar

1. Abra o estúdio e crie um filme. Defina objetivo, duração e formato.
2. Importe referências. Revise avisos de resolução, as páginas do PDF e as miniaturas do SKP.
3. Reordene as cenas e edite as legendas. Marque perspectivas ilustrativas quando aplicável. Escolha mostrar a imagem inteira ou preencher com recorte.
4. Prepare o texto da narração. Importe uma locução e, opcionalmente, música com os direitos necessários. Selecione os arquivos no painel de áudio.
5. Salve a versão. A equipe pode abrir o mesmo projeto, comentar e reabrir a versão atual. Edite novamente após um conflito de versão.
6. Opcionalmente, abra Higgsfield na cena, ajuste a direção de câmera e confirme envio e consumo de créditos. Consulte o resultado e selecione o novo clipe na cena após conferir a fidelidade.
7. Exporte em dispositivo com H.264/AAC por WebCodecs. Mantenha a página aberta. Revise o filme, baixe o MP4 e publique no canal escolhido. Troque o formato e exporte outra versão quando necessário.

## Limites verificados e pendências reais

- A renderização acontece no dispositivo da pessoa, com as referências autenticadas. Exige navegador, codecs e memória compatíveis. A capacidade é conferida antes de reservar a exportação; não se entrega WebM como se fosse MP4. A emulação móvel não certifica Safari ou hardware físico.
- Cada exportação aceita até 160 MB. Há uma composição ativa por tenant e limite de 30 reservas por 24 horas. Reserva interrompida pode ser substituída após 20 minutos. Se o armazenamento falhar após compor, a tela tenta baixar uma cópia de recuperação.
- As imagens são decodificadas uma cena por vez; o compositor libera recursos entre as cenas. Não há renderização em segundo plano depois de fechar a página.
- O SKP fornecido possui miniatura 256×256 e geometria real; esta versão já converte geometria, texturas e câmeras para GLB no navegador. Recursos especiais podem diferir. Para aparência fotográfica, use também perspectivas renderizadas em alta resolução. PDF não se transforma automaticamente em geometria 3D fiel.
- GLB autocontido é aceito; GLTF com arquivos externos, RVT e DWG não são aceitos. A tela não promete importação universal.
- O componente `mp4-muxer` 5.2.2 é MIT, mas foi descontinuado em favor do Mediabunny. O Mediabunny consultado declara MPL-2.0, recusada pela constituição do repositório. A versão MIT está fixada; uma substituição futura exige preservar a política de licenças e repetir os testes de codecs e duração.
- Armazenamento GCS e chamadas Higgsfield reais dependem de configuração e homologação com a conta responsável. Os testes de integração do adaptador REST do produto usam respostas simuladas; a geração real homologada ocorreu pelo MCP do assistente, não pela credencial do servidor da plataforma.
- Instagram e Facebook possuem fila de publicação oficial, condicionada à configuração dos aplicativos e autorização das contas. TikTok Direct Post possui revisão por vídeo exigida pelo serviço e aprovação do aplicativo para alcance público. WhatsApp continua por exportação do arquivo; não há envio automático a clientes. Geração automática de fala e edição colaborativa em tempo real ainda não estão implementadas. A cocriação é por versões e comentários.


## Atualização autorizada — geometria real e múltiplas ferramentas

O fluxo agora converte SKP em GLB no dispositivo por OpenSKP 1.4.0 (MIT), com texturas incorporadas, componentes e câmeras salvas. O documento PERSPECTIVA fornecido foi lido como SketchUp 22.0.316, com 524 definições de componentes, 176 materiais e cinco câmeras; o GLB tem aproximadamente 16 MB. Não é mais necessário depender da miniatura para criar o filme desse arquivo.

A visualização Three.js (MIT) permite escolher câmeras, girar/aproximar, salvar uma vista e escolher até três câmeras para gerar uma sequência na duração escolhida a partir da geometria. A renderização é local, com sombras e texturas, sem consumo de créditos de IA. O botão substitui a sequência de cenas do roteiro, preservando os ativos importados. Formatos da sequência acompanham vertical, quadrado ou horizontal; o encerramento recebe a marca do cadastro do site.

O resultado deve ser conferido: recursos do SketchUp que o importador não compreende, linhas soltas, materiais especiais e visibilidades por cena podem diferir. Não usar o filme como levantamento técnico ou validação de medidas. O GLB é autocontido; URIs externas de imagens/buffers são recusadas antes de abrir o modelo.

As ferramentas de IA disponíveis na interface são Higgsfield/Kling 4.0, Google Veo 3.1 e Veo 3.1 Fast. Uma ferramenta não configurada permanece identificada como pendente e não recebe pedidos. O provedor escolhido é persistido em cada geração; consultas e importação de resultados continuam vinculadas ao tenant/empresa/projeto. O fluxo nativo 3D, PDF.js, câmera, áudio importado e compositor MP4 não depende desses provedores.

Veo usa a conta de serviço existente do GCP, com `ESTUDIO_VERTEX_VEO=1`, `GOOGLE_CLOUD_PROJECT` e `ESTUDIO_GCS`. Cada pedido produz um clipe de 8 segundos em 1080p; a montagem ajusta a duração final de 20 a 120 segundos. A referência é enviada somente após consentimento na tela; há custo do Google por geração. O sistema não promete cancelamento do processamento Veo. A leitura do resultado só aceita objetos dentro do prefixo privado configurado. Não há ampliação automática de permissões IAM.

Contratos oficiais: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/video/generate-videos-from-an-image . Leitor aberto: https://github.com/iamahsanmehmood/openskp . A opção de Veo está implementada e testada com respostas controladas; habilitação da configuração não comprova geração real ou cota no provedor.

A autorização de publicação foi recebida em 29/10/2026. A fonte preserva as atualizações de captação/coleta presentes na candidata 8a63013. A publicação usa imagem imutável, candidata antes do tráfego e comparação de revisão/etag antes da promoção; nenhuma migração de negócio nova foi criada pelo estúdio.


## Padrão v2

Novos filmes começam no padrão Reels de 47 segundos. Há também WhatsApp de 23 segundos, baseados na linguagem visual dos novos anexos. Inspeção de resolução, codec, fps e clipes curtos acontece localmente; os avisos ficam visíveis antes e após exportar. A edição e as ferramentas abertas utilizadas estão descritas em [ESTUDIO-QUALIDADE-V2.md](ESTUDIO-QUALIDADE-V2.md).
