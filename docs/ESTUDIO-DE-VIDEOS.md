# Estúdio de vídeos de projetos e obras

Rota da equipe: `/plataforma/estudio-videos`, acessível na Operação imobiliária e no menu. O estúdio usa a autenticação da plataforma e exige `imobiliaria.imovel.gravar`; projetos, comentários, referências e filmes são privados, limitados ao tenant e à empresa do site.

## O que está implementado

- Projetos compartilhados pela equipe, comentários persistidos e gravação com revisão otimista. Uma edição antiga recebe conflito; o sistema preserva a versão salva por outra pessoa.
- Importação em lote de JPG, PNG, WebP, MP4, MP3, WAV, M4A, PDF e SKP reconhecidos por assinatura. Até 40 MB por arquivo, 80 ativos e 400 MB por projeto; até 200 projetos por empresa.
- PDF original preservado e primeiras 12 páginas preparadas pelo PDF.js no navegador, sem serviço externo. SKP original preservado e miniatura PNG extraída do contêiner. Fotos são normalizadas para PNG com lado máximo de 2560 pixels.
- Até 30 cenas, ordem, mídia, texto, enquadramento e movimentos editáveis. Sugestões de roteiro são modelos editoriais, não inferências sobre metragem, ambientes ou características do imóvel.
- Duração de 20 a 120 segundos, incluindo quatro segundos de encerramento. Formatos 1080×1920, 1080×1080 e 1920×1080, H.264/AAC, 30 fps, metadados no início do MP4.
- Marca, logo, cores, contato e CRECI vêm do cadastro do site. Logo e textos são sobrepostos na composição, não gerados pelo modelo de imagem.
- Música instrumental sintetizada pelo próprio compositor ou trilha importada; locução importada com ajuste de nível e redução da música. O texto da narração pode ser preparado e baixado, mas não vira fala automaticamente. Áudio original de clipes é descartado para evitar mistura acidental.
- Filme, legendas SRT e texto da narração disponíveis para download. Prévia de composição e revisão do filme final na tela. Não publica anúncios nem envia mensagens automaticamente.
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
- O SKP fornecido contém uma perspectiva de 256×256 pixels. O exemplo é um estudo da montagem. A miniatura não permite detalhe Full HD nem navegação tridimensional. Para o filme final de alta qualidade, envie perspectivas/renderizações maiores, cenas exportadas do SketchUp ou um conversor 3D licenciado e homologado. PDF não se transforma automaticamente em geometria 3D fiel.
- GLB/GLTF, RVT, DWG e outros formatos não estão implementados nesta versão. A tela não promete importação universal.
- O componente `mp4-muxer` 5.2.2 é MIT, mas foi descontinuado em favor do Mediabunny. O Mediabunny consultado declara MPL-2.0, recusada pela constituição do repositório. A versão MIT está fixada; uma substituição futura exige preservar a política de licenças e repetir os testes de codecs e duração.
- Armazenamento GCS e chamadas Higgsfield reais dependem de configuração e homologação com a conta responsável. Os testes de integração do adaptador REST do produto usam respostas simuladas; a geração real homologada ocorreu pelo MCP do assistente, não pela credencial do servidor da plataforma.
- Não há publicação em Instagram/Facebook/WhatsApp, geração automática de fala, conversão completa de SKP ou edição colaborativa em tempo real. A cocriação implementada é por versões e comentários.
