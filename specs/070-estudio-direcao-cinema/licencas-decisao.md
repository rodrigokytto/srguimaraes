# Exceção limitada ao motor já existente do Estúdio

Decisão expressa de Rodrigo, recebida em 03/11/2026 neste chat de publicação:
“Autorizar essa exceção limitada ao Estúdio”.

A autorização responde à proposta de exceção à regra VI para continuar usando ComfyUI GPL-3.0 e
FFmpeg/libx264, nos termos aplicáveis, somente no motor de vídeos já existente. Mantém a mesma imagem
GPU, LICENSE/NOTICE e referências de código-fonte, sem novo provedor, dependência ou contratação.
O consumo da infraestrutura GCP existente continua. A decisão não é uma autorização geral para GPL/LGPL
no restante da plataforma e não amplia a exceção anterior de Agent Framework/GraphRAG.

## Artefato abrangido

- Serviço privado: `guimaraes-estudio-gpu`, projeto `avd-uisa-sistema-vision`, região `us-central1`.
- Imagem preservada: `guimaraes-estudio-gpu@sha256:c20d9aa39d5442f63623097a26f4db4f77aebae515c47a654f6901e4f8ca4626`.
- Código próprio atualizado por versão imutável no bucket privado, com hashes e geração dos objetos.
- ComfyUI fixado no Dockerfile em `fd7639f477050e5c25b68fc38a9c2a6b6d988211`.
- O Dockerfile copia o LICENSE para `/app/licencas/ComfyUI-GPL-3.0.txt`; sua presença no artefato deve ser
  conferida na homologação, sem confundir inspeção de fonte com inspeção do runtime.

O LICENSE oficial obtido tem SHA256 `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986`.
[Fonte fixada do ComfyUI](https://github.com/Comfy-Org/ComfyUI/blob/fd7639f477050e5c25b68fc38a9c2a6b6d988211/LICENSE).
FFmpeg informa LGPL por padrão e GPL conforme os componentes de compilação, incluindo libx264:
[documentação oficial](https://ffmpeg.org/legal.html). Registrar a configuração do binário real na
homologação; não atribuir licença de uma compilação diferente ao runtime existente.

## Limites operacionais

Não reconstruir a base GPU nem instalar novos nós, pesos ou pacotes por esta autorização. Manter acesso
privado, identidades, volumes e referências de segredos. Não ativar publicação social ou provedores pagos.
O novo serviço separado `servicos/estudio-cinema`, incorporado pelo PR 115, continua preservado no Git,
mas sua instalação e dependências não ficam automaticamente autorizadas por esta exceção do motor existente.

Conservar avisos, fontes correspondentes e inventário de componentes conforme os termos aplicáveis.
O teste de licenças dos workspaces Node não equivale ao SBOM do runtime GPU. A publicação exige CI,
pausa de admissão, drenagem, teste do contrato Cinema e retorno compatível, sem merge do próprio PR.
