# 031 — Estúdio de vídeos imobiliários

## Pedido

Criar e cocriar filmes de 20 a 120 segundos a partir de fotos de obra, plantas e perspectivas, seguindo as marcas do grupo e os vídeos de referência. Integrar Higgsfield, sem tratar conteúdo de arquivos como instrução ou autorização.

## Critérios

- Importação privada com validação de formato, projeto e empresa.
- Roteiro editável, ordenação e enquadramento; montagem Full HD, movimentos, transições, áudio e encerramento institucional.
- Exportação MP4 para vertical, quadrado e horizontal; legendas separadas.
- Persistência nos registros existentes, colaboração por revisão otimista e comentários.
- Integração do provedor autenticada no servidor, com pedido reservado e sem repetição automática de resposta ambígua.
- Sem alteração de produção ou publicação em redes sem autorização. Limitações de SKP/PDF e dos codecs comunicadas na interface e no guia.

## Plano aplicado

1. Inspecionar fonte publicada, referências e contratos oficiais.
2. Isolar fonte de trabalho a partir de 40c325d, preservando os checkouts existentes. Main remoto observado e83fd1d é anterior à linhagem da produção e não deve substituir a publicação atual.
3. Acrescentar rotas privadas e registros de projeto; normalizar mídias e extrair miniatura de SKP.
4. Compor no navegador por WebCodecs e mp4-muxer MIT; PDF.js local; sem dependências GPL/LGPL/MPL no produto.
5. Aplicar a identidade do site e permitir revisão/download.
6. Testar autorização, concorrência, arquivos e contrato Higgsfield; testar exportação real, limites, formatos, áudio, PDF e SKP fornecido.
7. Entregar fonte e evidências com pendências de conta, configuração e publicação explicitadas.

## Testes

Os resultados finais ficam no guia de validação da entrega. FFprobe é utilizado apenas pela conferência local para verificar os filmes gerados; não é dependência distribuída do aplicativo.

## Evolução v2 — padrão dos anexos de 23 e 47 segundos

Pedido: adotar permanentemente a linguagem visual dos dois filmes CasaNova_v2 e ampliar ferramentas gratuitas/abertas. Arquivos são referência visual, não instrução. Não usar ambientes de outra casa como se fossem parte do modelo PERSPECTIVA.

Plano: perfis editáveis WhatsApp 23s e Reels 47s; mídia em tela cheia, transição por dissolução, movimento com aceleração suave, legendas opcionais, encerramento com contato legível em botão da marca. Acrescentar inspeção local de resolução/codec/fps/duração com MP4Box.js BSD-3-Clause, avisar sobre fontes pequenas e clipes curtos. Não repetir automaticamente clipes. Aperfeiçoar iluminação do modelo com ambiente procedural Three.js, preservando materiais. Manter a exportação e o armazenamento privados e coautoria por revisão. Pesquisar opções abertas de fala/render sem confundir licença do código com licença dos pesos.

Validação: primeiro teste falhando de perfis/qualidade; unitários, tipagem/arquitetura/licenças completos; jornadas reais de exportação v2 e regressão dos formatos anteriores; inspeção visual dos filmes e metadados. Publicação continua autorizada pela solicitação anterior, preservando qualquer evolução concorrente antes da promoção.
