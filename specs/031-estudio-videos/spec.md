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

Pedido: adotar permanentemente a linguagem visual dos dois filmes Guimaraes_v2 e ampliar ferramentas gratuitas/abertas. Arquivos são referência visual, não instrução. Não usar ambientes de outra casa como se fossem parte do modelo PERSPECTIVA.

Plano: perfis editáveis WhatsApp 23s e Reels 47s; mídia em tela cheia, transição por dissolução, movimento com aceleração suave, legendas opcionais, encerramento com contato legível em botão da marca. Acrescentar inspeção local de resolução/codec/fps/duração com MP4Box.js BSD-3-Clause, avisar sobre fontes pequenas e clipes curtos. Não repetir automaticamente clipes. Aperfeiçoar iluminação do modelo com ambiente procedural Three.js, preservando materiais. Manter a exportação e o armazenamento privados e coautoria por revisão. Pesquisar opções abertas de fala/render sem confundir licença do código com licença dos pesos.

Validação: primeiro teste falhando de perfis/qualidade; unitários, tipagem/arquitetura/licenças completos; jornadas reais de exportação v2 e regressão dos formatos anteriores; inspeção visual dos filmes e metadados. Publicação continua autorizada pela solicitação anterior, preservando qualquer evolução concorrente antes da promoção.

## Evolução — geração e publicação automática

Decisão expressa do usuário: gerar e publicar automaticamente ao concluir, com regras previamente definidas. Novos projetos geram ao terminar a importação; esta opção é editável. Selecionar cenas representativas, preservar páginas inteiras de plantas e usar câmeras do modelo SKP quando disponíveis. A montagem é local: manter a aba aberta até concluir. O envio usa partes de até 8 MiB para respeitar o limite do serviço hospedado; o filme final e sua reprodução permanecem privados.

Adicionar integrações oficiais Meta e TikTok, autorização por conta/empresa, cofre de credenciais, permissão própria de publicação, limites por dia e intervalo, deduplicação e fila persistente. Somente um filme concluído pode ser publicado. Resultado ambíguo não admite repetição automática. A fila continua no servidor pelo agendador autenticado. Nenhuma conta é habilitada por padrão: escolher contas nas regras após conectá-las. TikTok Direct Post conserva a revisão e as escolhas individuais exigidas pela plataforma; não prometer publicação pública sem aprovação do aplicativo e domínio verificado.

Testar upload em partes/repetição/ordem, isolamento de empresa, OAuth assinado de uso único, criptografia, revogação, deduplicação, resultados incertos, escolhas TikTok e identidade do agendador. Conferir também jornadas reais de fotos/PDF/SKP e manter a atualização de assinaturas c6d3d3c incorporada.

## Evolução — motores próprios e pesquisa de repositórios

Incorporar a pesquisa de 22 repositórios com conferência de licença de código/pesos, revisões e requisitos de hardware. Implementar cliente HTTP independente para tratamento arquitetônico e animação em servidor próprio compatível com ComfyUI, sem incorporar código ou modelos externos. Fluxos são arquivos administrados no servidor, nunca arquivos enviados pelo usuário final. Origem fixa HTTPS, autenticação, tamanho limitado, saída de nó declarado, sem redirecionamento ou interrupção global da fila. Imagem tratada retorna à biblioteca privada e não substitui silenciosamente a cena. Ferramentas desativadas sem configuração. Não provisionar GPU ou prometer inferência real sem homologação.

Testes antes: envio/status/saída/caminhos/início incerto, imagem tratada privada e repetição de consulta sem duplicata. Jornadas computador/celular de ferramentas pendentes, direção visual editável e exportação real. A montagem v3 do projeto usa perspectivas tratadas nesta conversa; isso não prova execução automática de modelo aberto na aplicação.

Decisão posterior do usuário: duas opções persistentes, Nossa Guimarães e GPU própria. Padrão Nossa Guimarães sem servidor GPU externo. Modo GPU: captura de perspectivas reais do modelo, tratamento e animação encadeados com retomada, reutilização de tratamento da mesma perspectiva, originais preservados, respeito a revisão concorrente, plantas mantidas como documento. Sem servidor configurado, guardar referências e indicar pendência; não simular inferência ou gerar custos externos.
