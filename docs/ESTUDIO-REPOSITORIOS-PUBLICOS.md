# Triagem de repositórios públicos — estúdio Guimarães

Consulta direta ao GitHub em 29/10/2026. Os 22 endereços resolveram; alguns foram redirecionados para nomes canônicos. Foram registrados metadados, revisão corrente e arquivos de documentação/licença obtidos. Isso não é auditoria completa do código ou de todas as dependências. O board citado não apareceu entre as Pages acessíveis; foram usados os links fornecidos na conversa, sem editar o board.

A constituição permite MIT, Apache-2.0, BSD, ISC e PostgreSQL. Código, pesos, modelos auxiliares, nós e binários podem ter licenças distintas. Nenhum repositório listado foi clonado/executado ou acrescentado automaticamente como dependência. O cliente HTTP próprio usa o contrato público do servidor; não contém código copiado do ComfyUI.

| Repositório | Licença observada | Decisão / estado | Revisão consultada |
| --- | --- | --- | --- |
| [iamahsanmehmood/openskp](https://github.com/iamahsanmehmood/openskp) | MIT | Já integrado: geometria e câmeras reais SKP→GLB. Manter. | `c0bbeaa62191` |
| [RedHaloStudio/Sketchup_Importer](https://github.com/RedHaloStudio/Sketchup_Importer) | Não identificada na triagem | Alternativa Blender; não incorporar até conferir licença e compatibilidade de versão. Blender tem licença própria GPL. | `fd9891094932` |
| [MrForExample/ComfyUI-3D-Pack](https://github.com/MrForExample/ComfyUI-3D-Pack) | MIT no pacote | Candidato; avaliar modelos/nós e ComfyUI separadamente. Não instalado. | `9e8096e50c5b` |
| [paulh4x/AIxArchviz_BASIC_ComfyUI](https://github.com/paulh4x/AIxArchviz_BASIC_ComfyUI) | CC BY-SA 4.0 no README | Referência de arquitetura de workflow; não copiado para o produto. | `1698642eea3e` |
| [black-forest-labs/flux](https://github.com/black-forest-labs/flux) | Apache-2.0 no código | Pesos variam por modelo; não presumir mesma licença para Kontext/dev/schnell. | `802fb4713906` |
| [black-forest-labs/flux-3-image-klein](https://github.com/black-forest-labs/flux-3-image-klein) | Apache-2.0 no código; FLUX Kommunity nos pesos | Revisar condições dos pesos antes de produção. Não instalado. | `bfc8889a4497` |
| [QwenLM/Qwen-Image-2.1](https://github.com/QwenLM/Qwen-Image-2.1) | Qwen Research License | Uso comercial exige licença separada. Priorizar avaliação de Image-Edit-2509 Apache-2.0. | `ab96caa94415` |
| [Wan-Video/Wan2.2](https://github.com/Wan-Video/Wan2.2) | Apache-2.0 | Prioridade para animação; pesos TI2V-5B e I2V-A14B confirmados Apache-2.0. Não executado. | `1ea34ff48f87` |
| [kijai/ComfyUI-WanVideoWrapper](https://github.com/kijai/ComfyUI-WanVideoWrapper) | Apache-2.0 no código | Opcional no motor externo; auditar dependências e modelos. Não instalado. | `088128b22424` |
| [Lightricks/LTX-2](https://github.com/Lightricks/LTX-2) | LTX Community License | Possui áudio nativo; licença própria por versão. Não incorporado à base permissiva. | `e98f6d927d83` |
| [Tencent-Hunyuan/HunyuanVideo-1.5](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5) | Tencent Hunyuan Community | Condições próprias, inclusive territoriais. Não incorporado. | `60783e704160` |
| [Tencent-Hunyuan/HunyuanVideo-I2V](https://github.com/Tencent-Hunyuan/HunyuanVideo-I2V) | Tencent Hunyuan Community | Licença própria; não confundir disponibilidade pública com licença permissiva. | `c8bba70b9517` |
| [SkyworkAI/SkyReels-V2](https://github.com/SkyworkAI/SkyReels-V2) | Skywork Community License | Condições próprias; não incorporado. | `9351d1315220` |
| [lllyasviel/FramePack](https://github.com/lllyasviel/FramePack) | Apache-2.0 no código | Documenta mínimo de 6 GB, com download volumoso. Pesos e dependências precisam de auditoria separada. | `97fe5dbe06ac` |
| [zai-org/CogVideo](https://github.com/zai-org/CogVideo) | Apache-2.0 no código | Licença dos pesos depende da variante; não instalado. | `7a1af7154511` |
| [Comfy-Org/ComfyUI](https://github.com/Comfy-Org/ComfyUI) | GPL-3.0 | Cliente HTTP independente implementado; servidor, nós e modelos não incorporados nem instalados. | `fd7639f47705` |
| [Zulko/moviepy](https://github.com/Zulko/moviepy) | MIT | Candidato para renderização de servidor; manter compositor atual e auditar distribuição de FFmpeg antes de adicionar dependência. | `211e4b15f6ce` |
| [remotion-dev/remotion](https://github.com/remotion-dev/remotion) | Remotion License | Gratuidade depende do perfil/porte da organização; não é biblioteca MIT irrestrita. Não adicionado. | `aa3a43f3ec47` |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | AGPL-3.0 | Não incorporado, conforme política atual do repositório. | `195eab24478d` |
| [ShubrotoDas10/TourVision](https://github.com/ShubrotoDas10/TourVision) | Não identificada na triagem | Não incorporar código sem licença confirmada. README não obtido no caminho padrão consultado. | `86325ebe58a2` |
| [cliprise/awesome-ai-real-estate-video-prompts](https://github.com/cliprise/awesome-ai-real-estate-video-prompts) | Sem licença padrão identificada | Referência educativa; prompts da Guimarães escritos de forma independente. | `9c75b525314e` |
| [lhlGitHub/threejs-architecture-effects](https://github.com/lhlGitHub/threejs-architecture-effects) | MIT | Candidato a efeito determinístico sobre o GLB. Ainda não implementado no estúdio. | `693ca2ec1193` |

## Ordem de adoção

1. Manter OpenSKP, Three.js e o compositor já implementados. O modelo real foi extraído; o gargalo é aparência/iluminação e animação.
2. Usar tratamento arquitetônico em motor próprio com referência do projeto e condicionamento por profundidade/arestas. O cliente já recebe imagens tratadas, mas falta instalar e homologar o servidor/modelo/workflow.
3. Testar Wan TI2V-5B em GPU adequada com vistas revisadas. Validar estabilidade geométrica, tempo, memória, resolução e custo antes de automatizar. O cliente de vídeo está implementado e desativado enquanto faltar configuração.
4. Manter logo/áudio/montagem na implementação atual. Migrar renderização ao servidor apenas quando houver ganho medido; não adicionar outro framework para repetir a mesma função.
5. Avaliar revelação determinística de construção a partir do GLB, sem atribuir esse efeito a uma etapa real da obra. Não foi implementado nesta revisão.

“First/last frame” exige duas referências coerentes do mesmo projeto; uma única planta não comprova estágio executado. ControlNet não garante geometria exata. 4K do arquivo não demonstra resolução nativa ou fidelidade. Licença gratuita não elimina custo de GPU, energia, armazenamento e transferência.

Pesos verificados separadamente: [Qwen Image Edit 2509](https://huggingface.co/Qwen/Qwen-Image-Edit-2509), [Wan TI2V-5B](https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B) e [Wan I2V-A14B](https://huggingface.co/Wan-AI/Wan2.2-I2V-A14B), todos com card Apache-2.0 na revisão registrada em `ESTUDIO-MOTORES-ABERTOS.md`. [FLUX Klein](https://huggingface.co/black-forest-labs/flux-3-image-klein/blob/main/LICENSE.md) usa licença própria para os pesos. [Qwen-Image-2.1](https://github.com/QwenLM/Qwen-Image-2.1/blob/main/LICENSE) exige licença separada para uso comercial.

Implementação, limites e configuração: `ESTUDIO-MOTORES-ABERTOS.md`. Evidências da consulta ficam em `entregas/estudio-videos-20261029/melhoria-v3/`, fora do bundle do produto.
