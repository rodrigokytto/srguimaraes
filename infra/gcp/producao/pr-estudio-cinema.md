## O que muda

Este PR faz o Estúdio de vídeos gerar filmes **fiéis ao projeto enviado**. Ele também traz o render "estudio-cinema", que produz os vídeos no padrão visual da Guimarães a partir do próprio SketchUp.

### Plataforma (API e site)

- **Trava de fidelidade.**
  - Legenda, chamada, narração ou prompt que cite ambiente ou atributo não confirmado (cozinha, suíte, m², piscina…) é recusado com HTTP 422.
  - O projeto ganha `confirmados` (itens comprovados pelo modelo ou pela ficha) e `imovelId` (vínculo com a ficha).
  - Em projeto, o aviso de perspectiva ilustrativa é obrigatório (CDC art. 37).
- **Sem frase pronta.** A legenda padrão nasce de um item confirmado, e a sugestão de roteiro usa os itens confirmados.
- **Veo.** Não gera mais áudio próprio (o som vem da trilha da marca) e recorta a imagem em vez de colocar barras pretas. O prompt reforça que nada fora da referência pode ser criado.
- **Montagem no navegador.**
  - Cartão final de 2,5 s.
  - Aviso "Imagens ilustrativas do projeto" legível (28 px em 1080).
  - Textos dentro da zona segura do Reels.
- **Tela.** Novo campo "Itens confirmados no projeto".

### Render `servicos/estudio-cinema` (Cloud Run Job)

O fluxo vai do SKP até os vídeos aprovados:

1. Converte o SKP em GLB fiel, mantendo camadas, materiais e cenas.
2. Gera o manifesto de fidelidade.
3. Renderiza no Blender Cycles: obra em tijolo e reboco, luz dourada e hora azul.
4. Monta o filme no padrão da marca: câmera frontal, traço ciano da obra, logo branco no canto e cartão final do modelo.
5. Mixa o áudio em 48 kHz e −14 LUFS.
6. Faz a conferência automática. Reprova abaixo de 80/100 na nota técnica ou de 13/15 na fidelidade.

Voz pt-BR com uso comercial liberado: Kokoro-82M (Apache-2.0). Efeitos 2.5D a partir da profundidade do render. Sem banco de sons de terceiros.

## Como publicar

`bash infra/gcp/producao/publicar-estudio-cinema.sh tudo`

O script roda as etapas `integrar`, `enviar`, `imagem`, `candidata`, `promover` e `cinema`. A candidata sobe sem tráfego e é testada antes. Antes de promover, faz backup do guimaraes-pg. Para voltar: `voltar <revisão>`.

**Sem migration:** o projeto do Estúdio é JSON em registros. Projetos antigos recebem `confirmados: []` ao salvar.

## Testes

- `vitest` do estúdio: 21 testes passam, incluindo a trava de fidelidade.
- `tsc` da API e do site passam.
- Biome sem erros.
- Os três vídeos do exemplo PERSPECTIVA passam na conferência com 100/100 e 15/15.

## Pendências fora deste PR

- Logo vetorial.
- Licença da trilha de referência, ou trilha original gerada com ACE-Step.
- Fotorrealismo em GPU.
- Botão na tela para disparar o job. Hoje a operação é pelo script `renderizar`.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_013LpN9ZBLCTJZkotSYeBewv
