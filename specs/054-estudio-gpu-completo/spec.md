# Produção completa de vídeos imobiliários com GPU

Autorização: responsável pediu produção integral no módulo Nossa Casa, semelhante aos anexos, e autorizou ativar GPU no GCP. Preservar modo sem GPU e a produção existente.

## Aceite

- Fotos e perspectivas reais de SKP/GLB/PDF entram pelo estúdio privado existente.
- Um comando inicia tratamento, animação e montagem com identidade da imobiliária e áudio, por 20–120 segundos.
- Produção persistente no servidor; fechar a aba não perde o trabalho. Não repetir pedidos ambíguos com outro identificador.
- Transformação de construção é opção identificada como simulação; não altera evidências reais da obra.
- Não enviar ao processador o acervo inteiro: copiar somente os arquivos selecionados.
- Filme pronto fica privado e entra nas regras sociais previamente autorizadas; contas oficiais ainda precisam estar conectadas.
- Uma instância GPU máxima e mínimo zero. Registrar tempos reais, resolução de origem, custo e inspeção visual; não prometer qualidade sem filme completo validado.

## Plano

Cliente HTTP independente → serviço privado GPU com identidade GCP e segredo → Qwen Image Edit e Wan 2.2 com pesos públicos verificados por SHA256 → montagem e áudio no servidor → armazenamento privado → fila social oficial existente.

ComfyUI e FFmpeg são ferramentas externas do serviço GPU solicitado pelo usuário; não são incorporadas às dependências do aplicativo. Pesos e bibliotecas do produto conservam licenças permissivas e suas atribuições.

## Validação

Testes de isolamento, caminhos e limites, dois quadros, idempotência, alteração de revisão, conclusão privada e publicação; tipos, verificações do repositório e regressão real. Instalação e GPU devem passar por inspeção de vulnerabilidades. Validar filme de23s do modelo fornecido pelo usuário no módulo antes de afirmar conclusão.
