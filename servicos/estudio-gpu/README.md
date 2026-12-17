# Motor privado de produção Nossa Guimarães

Serviço separado do aplicativo: ComfyUI em loopback, sem nós externos; proxy e produtor próprios, modelos oficiais Qwen Image Edit 2509 e Wan2.2 I2V com adaptação Lightning de quatro passos. Instalação por manifesto com revisões e SHA256 em `modelos.json`.

`gerar_fluxos.py` gera os grafos originais da aplicação. O cliente do site conversa por HTTP autenticado; não distribui código ComfyUI no navegador ou nas dependências do aplicativo. Licença ComfyUI preservada no contêiner; modelos Apache2 com referências no manifesto. FFmpeg é executado somente neste serviço externo.

## Operação

- Cloud Run privado, identidade Google e segredo no Secret Manager. Uma instância máxima; mínimo zero.
- Buckets separados: pesos somente leitura; trabalhos privados com expiração em sete dias.
- Somente cópias dos arquivos escolhidos são enviadas para trabalhos. A conta GPU não lê o bucket principal.
- `/producoes` recebe manifesto idempotente com UUID. `/producoes/:id` acompanha etapas; `/view` retorna mídia privada.
- Fila e tarefas persistem no bucket; pedido de inferência ambíguo exige conferência e não é reenviado automaticamente. Reinício durante inferência pode interromper uma cena; o erro fica visível.
- Agendador oficial do aplicativo consulta o serviço a cada minuto e conclui a gravação e o envio às regras sociais, mesmo sem a aba aberta.
- As imagens de referência são tratadas em até1152×2048; a animação base é720×1280/24fps. O filme final é1080×1920/30fps. A entrega em1080 não significa geração nativa em1080.
- Transformação de construção usa primeiro e último quadros e é identificada como simulação.

## Código do serviço

A imagem contém as dependências verificadas e uma cópia funcional do serviço. No GCP, o código próprio é publicado com `python3 infra/gcp/estudio/publicar-codigo.py`: arquivos identificados pelo SHA256 conjunto e gravados com precondição de não substituição. A GPU lê essa versão no bucket de modelos, somente leitura, e inicia `/modelos/servico/<versao>/servidor.py`. Assim, ajustes de roteiro e montagem não exigem reconstruir o ambiente inteiro. A rota privada de saúde informa a versão efetivamente executada. Workflows e configuração acompanham o mesmo conjunto imutável.

## Verificação

`python3 -m unittest discover -s servicos/estudio-gpu -p 'test_*.py'`.
`cloudbuild.yaml` testa a política e verifica vulnerabilidades corrigíveis altas/críticas antes de publicar a imagem. `cloudbuild-modelos.yaml` prepara pesos sem usar GPU. Não habilitar a opção do aplicativo até validar CUDA, contratos dos nós e um filme completo real.
