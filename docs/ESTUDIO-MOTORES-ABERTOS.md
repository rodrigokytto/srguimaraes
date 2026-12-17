# Motores próprios de imagem e vídeo

## O que foi implementado

Cliente HTTP independente para um servidor compatível com a API do ComfyUI. Não há ComfyUI, nós, modelos ou pesos incorporados ao produto. São duas ferramentas na seleção de geração do estúdio:

- `comfyui_archviz`: recebe uma perspectiva e devolve uma imagem tratada à biblioteca privada.
- `comfyui_wan`: recebe uma perspectiva e devolve um clipe à biblioteca privada.

O botão **Usar direção visual Guimarães** preenche uma orientação editorial sobre materiais, luz, estabilidade e preservação do projeto. O texto continua editável. Na geração individual, a pessoa revisa a mídia recebida e seleciona a imagem tratada ou o clipe para o filme. No modo GPU solicitado, o encadeamento substitui somente as cenas que está processando e preserva os originais na biblioteca; versões concorrentes continuam protegidas pelo servidor. Condicionamento por profundidade/arestas depende dos nós do workflow do servidor; não equivale a garantia de geometria exata.

Não foi instalado servidor GPU nem executado Wan/Qwen nesta entrega. As ferramentas aparecem com configuração pendente sem servidor, autenticação e fluxo. Os testes usam somente dados fictícios e respostas simuladas. O modo GPU encadeia tratamento → animação e reutiliza tratamentos já concluídos da mesma perspectiva. Não há suporte de referência final nesta conexão. A captura do modelo, acompanhamento do encadeamento e composição final continuam no navegador; manter a aba aberta. Os pedidos de inferência já enviados continuam no motor quando a aba fecha e podem ser retomados pelo botão Gerar com GPU, sem repetir respostas incertas.

## Configuração no servidor

- `ESTUDIO_GPU_URL`: origem HTTPS do motor, sem usuário/senha na URL, query ou caminho. Um proxy autenticado deve proteger a API.
- `ESTUDIO_GPU_TOKEN`: segredo Bearer desse proxy, somente no servidor.
- `ESTUDIO_GPU_ARCHVIZ_FLUXO`: caminho de arquivo JSON administrado com workflow de imagem.
- `ESTUDIO_GPU_WAN_FLUXO`: caminho de arquivo JSON administrado com workflow de vídeo.

Sem URL/token não há conexão. Pode configurar apenas uma das saídas. Não colocar segredos em repositório, workflow, navegador ou prompt. Cada cliente deve ser isolado no servidor GPU; não expor a API original sem autenticação. O fluxo deve manter as imagens privadas e definir retenção e limpeza das entradas/saídas no motor. Esta conexão não configura limpeza remota automaticamente.

O JSON contém `prompt` (workflow em formato de API exportado pelo administrador), `vinculos`, `saida`, `fps` e `maxSegundos`. Vinculações são objetos `{ "no": "identificador do nó", "entrada": "nome do campo" }`: `imagem` e `texto` obrigatórios; `quadros` obrigatório para vídeo; `largura` e `altura` opcionais. `saida` identifica o único nó de saída autorizado. Não aceitar workflows de uploads ou usuários finais. Limites: 256 mil caracteres e 200 nós.

O administrador exporta seu próprio workflow compatível com os nós/modelos instalados e mapeia os campos existentes. Não foi distribuído um workflow copiado de AIxArchviz/ComfyUI. Os nomes de nós dos testes são fictícios e não são um workflow executável de produção.

Arquivos: upload `/upload/image`, execução `/prompt`, consulta `/history/{id}` e `/queue`, download `/view`. Toda operação usa a origem fixa e o segredo; redirecionamentos são recusados. Referências de até 20 MiB, resultado de imagem até 20 MiB e MP4 até 100 MiB. Para vídeo, o nó de saída precisa disponibilizar MP4 em `videos` ou `gifs`; WebP animado não é tratado como MP4. Imagem aceita PNG/JPEG/WebP e é normalizada para PNG antes do armazenamento.

Imagens solicitam 1152×2048, 2048×1152 ou 1152×1152 quando o workflow permite trocar tamanho. Vídeos solicitam 720×1280, 1280×720 ou 720×720. Estes valores não aumentam a resolução nativa de um modelo. `fps` aceita 16–30; `maxSegundos` aceita 2–8 e começa em seis. Quadros são arredondados para o padrão 4n+1. Validar a duração real retornada e o orçamento de VRAM; não converter estes limites em promessa de desempenho.

Não existe repetição automática de POST. Resposta sem identificador fica incerta no registro da geração. Consulta de status não expõe mensagens internas do motor. Caminhos externos/travessia são recusados. O conector não usa `/interrupt`, pois essa rota poderia parar tarefas de outras pessoas; cancelamento remoto não é oferecido.

## Seleção inicial de modelos

Antes de instalar, confirmar a licença dos pesos, todos os nós e dependências do workflow, revisão fixa e capacidade de hardware. Primeiros candidatos com pesos Apache-2.0 confirmados:

| Modelo | Revisão dos pesos | Papel |
| --- | --- | --- |
| Qwen/Qwen-Image-Edit-2509 | d3968ef930e841f4c73640fb8afa3b306a78167e | Tratamento de imagem; alternativa à versão 2.1 de pesquisa |
| Wan-AI/Wan2.2-TI2V-5B | 921dbaf3f1674a56f47e83fb80a34bac8a8f203e | Primeiro teste I2V com requisitos mais modestos |
| Wan-AI/Wan2.2-I2V-A14B | 206a9ee1b7bfaaf8f7e4d81335650533490646a3 | Avaliação posterior, com GPU maior |

A documentação oficial do Wan descreve 24 GB para TI2V-5B com offload e 80 GB para os comandos I2V-A14B apresentados. Otimizações podem mudar requisitos; precisam de benchmark próprio. Não prometer a mesma qualidade/tempo/resolução com 6–8 GB. GPUs e armazenamento continuam tendo custo mesmo com licença de modelo gratuita. Nenhuma GPU nova foi provisionada.

Fontes oficiais: [rotas do ComfyUI](https://docs.comfy.org/development/comfyui-server/comms_routes), [Wan 2.2](https://github.com/Wan-Video/Wan2.2), [Qwen Image Edit 2509](https://huggingface.co/Qwen/Qwen-Image-Edit-2509), [Wan TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B).

## Dois modos permanentes

Decisão do usuário em 29/10/2026: manter Nossa Guimarães e GPU própria. A seleção fica salva no projeto em `edicao.motor`; registros anteriores e novos projetos começam no modo Nossa Guimarães.

**Nossa Guimarães** usa o navegador para renderizar o GLB, montar fotos/plantas, áudio e marca. Não exige servidor GPU nem créditos externos. A qualidade de iluminação e materiais depende das fontes; o tratamento fotorrealista realizado nesta conversa não foi incluído como modelo local sem GPU.

**GPU própria** fica disponível como opção, mas não executa inferência sem os dois fluxos configurados. Importações são preservadas mesmo sem motor pronto. Com motor pronto, o SKP gera perspectivas estáticas da geometria real antes do tratamento; imagens viram perspectivas tratadas e depois clipes. Páginas PDF são preservadas. Cenas com vídeo já pronto não são reenviadas ao tratamento de imagem. O compositor Nossa Guimarães finaliza marca, áudio e exportação.

Quando há poucas perspectivas estáticas, o modo GPU distribui os cortes para aproximadamente seis segundos por plano e reutiliza o tratamento da perspectiva entre cortes. A duração real do motor deve ser conferida antes da publicação; a revisão de fontes continua avisando clipes curtos. O limite existente de gerações por projeto permanece em vigor. Nenhum fluxo aciona todos os 22 projetos indiscriminadamente: há ferramentas redundantes, licenças diferentes e modelos alternativos.
