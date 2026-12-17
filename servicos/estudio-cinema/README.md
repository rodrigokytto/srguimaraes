# Estúdio cinema: vídeo fiel a partir do projeto SketchUp

Este serviço gera vídeos de divulgação a partir do **próprio modelo 3D enviado** (`.skp`). Nenhum quadro é inventado por IA: toda imagem é um render do modelo, com materiais e luz física.

Fluxo (`pipeline.sh`):

| Etapa | Script | O que faz |
|---|---|---|
| 1. Modelo | `skp_para_glb.mjs` | Converte o SKP em GLB preservando nomes de materiais, camadas (tags) e as cenas/câmeras do SketchUp. Usa `frontSideOnly` para eliminar faces de verso coincidentes, que escurecem as paredes. |
| 2. Fidelidade | `inventario.mjs`, `manifesto.py` | Gera o inventário (tags, materiais, cenas) e o **manifesto**: só os elementos que o arquivo comprova podem virar texto, locução ou selo. Lista termos proibidos sem ficha (cômodos, m², suíte…). |
| 3. Render | `render_blender.py` | Usa Blender 4.2 LTS com Cycles. Atribui material físico por classe (vidro, água, madeira, pedra, grama, metal…), aplica céu Nishita com sol e hora do dia por plano, e usa câmeras 9:16. Também monta as **etapas de obra** (terreno → estrutura → revestimento → esquadrias → paisagismo) separando a malha por material. |
| 4. Locução | `locucao.py` | Gera uma frase por vez já posicionada no tempo e exporta as legendas sincronizadas. Padrão: **Kokoro-82M** (Apache-2.0, vozes pt-BR `pf_dora`, `pm_alex`, `pm_santa`), mais rápido que o tempo real em CPU e com uso comercial liberado. O Piper fica só como rascunho (a voz pt_BR-faber deriva da lessac, sem uso comercial). |
| 5. Montagem | `compor.py` | Aplica movimento de câmera suave, dissolve e textos da marca dentro da zona segura. Mantém o aviso "Imagens ilustrativas" sempre visível e fecha com cartão final de 2,5 s. O áudio sai em 48 kHz a −14 LUFS, com a trilha abaixando sob a fala. |
| 5b. Efeitos | `efeitos.py` | **Movimento 2.5D** pela profundidade real do render (parallax: o que está perto anda mais; dolly: o que está perto cresce mais), cor em curva S com saturação leve, brilho difuso só no que estoura, grão fino, clarão âmbar nas transições, **cortes na batida** da trilha (librosa) e **efeitos sonoros sintetizados** (whoosh nos cortes, subida e impacto no cartão final) — sem banco de sons de terceiros. Ligado por `"efeitos"` e `"sincronizar_batida"` no roteiro. |
| 6. Conferência | `qualidade.py` | Dá duas notas: técnica (0–100, aprova com ≥ 80) e fidelidade (0–15, aprova com ≥ 13). Sai com código 1 quando reprova. |

## Uso

```bash
docker build -t estudio-cinema servicos/estudio-cinema
docker run --rm -v $PWD/trabalho:/trabalho estudio-cinema \
  /trabalho/PERSPECTIVA.skp /trabalho/planos.json /trabalho/roteiros 20
```

`exemplos/perspectiva/` contém o exemplo completo do projeto PERSPECTIVA:

- `planos.json`: 11 planos de câmera medidos no modelo.
- `manifesto.json`: o manifesto de fidelidade.
- `roteiros.py`: gera os roteiros de WhatsApp, Reels e Feed 4:5.

## Planos (`planos.json`)

Cada plano tem estes campos:

- obrigatórios: `id`, `eye` e `alvo` (em metros, Z para cima)
- opcionais:
  - `lente_mm` ou `fov`, e `shift_y`
  - `hora`: `manha`, `tarde`, `fim_de_tarde` ou `anoitecer`
  - `sol_azimute` e `sol_elevacao`
  - `etapa`: `terreno`, `estrutura`, `alvenaria`, `revestimento`, `esquadrias` ou `paisagismo`
  - `exposicao`
  - para o modo animação: `eye_fim` e `alvo_fim`

## Movimento por plano (roteiro)

`"movimento": {"zoom": [1.0, 1.08], "x": [0, 0], "y": [0, 0], "parallax": [0.02, -0.02], "parallax_y": [0, 0], "dolly": [0, 0.08]}`

Os valores são de início e fim do plano. `parallax` está em fração da largura e se aplica ao que está mais perto. `dolly` é o crescimento extra do primeiro plano. Os dois exigem o passe `_profundidade_` do render.

## Padrão da marca (estilo "exemplo")

Reproduz a linguagem do vídeo de referência da Guimarães com o modelo enviado:

- Câmera frontal ao nível da rua. A obra sobe etapa por etapa: tijolo, reboco, revestimento, esquadrias e pronto.
- Cada etapa traz o próximo elemento desenhado em traço ciano antes de aparecer.
- Luz dourada, piscina e hora azul com janelas acesas. A luz atrás do vidro não desenha nenhum ambiente.
- Só o logo branco no canto superior direito e o aviso legal discreto no rodapé.
- Cartão final medido no vídeo de referência e somente música.

Para ativar, use `"estilo": "exemplo"` no roteiro. O exemplo completo está em `exemplos/perspectiva/roteiros_padrao_marca.py` e `planos_padrao_marca.json`.

Parâmetros novos dos planos:

- `luz_interna`: força da luz quente atrás do vidro.
- `hora`: `dourado` ou `hora_azul`.
- etapa `reboco`.

Parâmetros novos do roteiro:

- `contorno: true`, no plano, liga o traço ciano da próxima etapa.
- `aviso`: aviso próprio do plano.

## Regras de conteúdo (trava de fidelidade)

- Mostre só renders do modelo. Interiores que não foram modelados não aparecem e não são citados.
- Selos e locução usam apenas as frases do manifesto. Quartos, área, preço e bairro só entram depois de confirmados na ficha do imóvel (`imovelId`/`confirmados` no projeto do Estúdio). A API recusa salvar textos com termos não confirmados (HTTP 422).
- Mostre "Imagens ilustrativas do projeto" o tempo todo e "Simulação ilustrativa da obra" nas etapas de obra (CDC art. 37).

## Desempenho

| Ambiente | Tempo por quadro 1080×1920 | Modo recomendado |
|---|---|---|
| CPU com 2 núcleos | ≈ 4 min (20 amostras, denoise OIDN) | `quadros`: still com movimento 2D |
| GPU NVIDIA | segundos | `animacao`: câmera real em 3D, 30 fps |
