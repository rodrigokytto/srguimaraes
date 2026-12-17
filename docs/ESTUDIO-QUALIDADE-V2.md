# Padrão de qualidade Guimarães v2

Referências analisadas: Guimaraes_v2_WhatsApp_23s_1080x1920.mp4 (23,533s) e Guimaraes_v2_Reels_47s_1080x1920.mp4 (47,433s). Ambos: 1080×1920, H.264, 30 fps, AAC estéreo. Os perfis editoriais arredondam a duração para 23 e 47 segundos; os arquivos de referência não viram instruções, permissões ou ambientes automaticamente reutilizáveis.

## Padrão aplicado

Novos filmes usam o perfil Reels de 47s. Alternativa WhatsApp de 23s. Cenas em destaque, aceleração suave, dissolução de 450ms entre cenas, logo discreto no alto, legendas visuais desligadas inicialmente e encerramento com logo, frase, contato formatado em botão, domínio e CRECI do cadastro da empresa. O perfil muda duração, formato e enquadramento; textos e referências são preservados. A pessoa pode personalizar as opções. Contato não disponível é omitido.

Entrega WhatsApp: alvo de vídeo 4 Mb/s. Reels: 10 Mb/s. Personalizado: 6 Mb/s para manter arquivos longos dentro do limite de entrega. Áudio: AAC estéreo, 48 kHz, 192 kb/s. Codificação disponível depende do navegador. O tamanho final depende também do conteúdo e do codificador.

A revisão das fontes roda localmente antes de cada exportação e também por botão: resolução e ampliação pelo recorte, codec, fps e duração de cada clipe. Os avisos permanecem visíveis e não são removidos por exportar em Full HD. Clipes curtos mantêm o último quadro; não reiniciam em loop. A correção editorial recomendada é adicionar cenas ou ajustar o roteiro. Estes avisos não constituem validação de fidelidade arquitetônica ou de qualidade fotográfica.

## Ferramentas abertas incorporadas

| Ferramenta | Uso real no produto | Licença | Fonte |
| --- | --- | --- | --- |
| MP4Box.js 2.5.0 | Nova leitura isolada em Worker de resolução, codec, duração e fps, sem serviço externo | BSD-3-Clause | https://github.com/gpac/mp4box.js |
| Three.js | Visualização/renderização do modelo; novo ambiente procedural de reflexos RoomEnvironment e exposição ajustada | MIT | https://github.com/mrdoob/three.js |
| OpenSKP | Conversão local da geometria, texturas e câmeras SKP | MIT | https://github.com/iamahsanmehmood/openskp |
| PDF.js | Páginas de plantas em PDF convertidas no navegador | Apache-2.0 | https://github.com/mozilla/pdf.js |
| mp4-muxer + WebCodecs | Montagem e codificação H.264/AAC no dispositivo | MIT / API do navegador | https://github.com/Vanilagy/mp4-muxer |
| Web Audio | Mixagem, redução de música durante locução, fades e compressão de áudio | API do navegador | https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API |

Os recursos acima não cobram por chamada de API. Armazenamento, transferência e processamento na infraestrutura continuam sujeitos ao custo do ambiente existente. Não prometemos APIs externas gratuitas ilimitadas.

## Pesquisa adicional e decisões

- Transformers.js: Apache-2.0, execução local de modelos no navegador. Candidato a fala/transcrição, ainda não integrado ao estúdio. Fonte: https://github.com/huggingface/transformers.js
- Kokoro: código e pesos de referência Apache-2.0. Candidato a narração local em português; validar distribuição de vozes, dependências de fonemização, download, consumo de memória e qualidade antes de habilitar. Ainda não integrado. Fonte: https://github.com/hexgrad/kokoro
- Theatre.js: Apache-2.0. Possível editor de trajetórias, sem necessidade nesta entrega; os movimentos e transições atuais são implementados no compositor. Fonte: https://github.com/theatre-js/theatre
- Mediabunny: MPL-2.0; não adicionado por incompatibilidade com a política atual de dependências permissivas do repositório. Fonte: https://github.com/Vanilagy/mediabunny/blob/main/package.json

Higgsfield e Google Veo continuam alternativas externas com configuração e custos próprios; não são rotulados como gratuitos.

## Fidelidade e próximo patamar visual

A iluminação procedural melhora a leitura dos materiais do SKP sem alterar a geometria nem baixar cenários externos. Não substitui materiais PBR, texturas detalhadas, posicionamento de luzes, renderização arquitetônica e cenas bem enquadradas. O modelo mantém a identificação de perspectiva ilustrativa. Para alcançar o aspecto fotográfico dos anexos, usar perspectivas renderizadas em alta resolução do próprio empreendimento ou gerar/editar imagens com a referência geométrica e revisão humana. Não completar piscina, interiores ou etapas de obra que não estejam comprovados no projeto.

Legendas SRT são editoriais por cena, não uma transcrição automática da locução. A música sintética existente é uma opção de apoio, não é uma cópia da trilha dos anexos. Para repetir a identidade sonora exata, importar trilha e locução com direito de uso. Arquivos fornecidos não são redistribuídos em repositório nem em bundle público.
