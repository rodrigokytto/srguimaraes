# Evidências de Entrega — PR-5 (Fase 1: Item 39)

**Data de Validação:** 24 de Novembro de 2026  
**Branch:** `feat/imobiliaria-pr5-video-ia-redes`  
**Escopo:** Implementação completa do Item 39 do plano oficial da Imobiliária Casa Nova (linha 43), cobrindo geração de vídeo vertical com inteligência artificial, narração TTS com normalização fonética, renderização determinística com FFmpeg, biblioteca de vídeos por imóvel e publicação automática nas redes sociais com transparência estrita de integração.

---

## 1. Contexto e Objetivos

O Item 39 do plano diretor previa a transformação do estúdio de vídeos em um pipeline funcional de ponta a ponta, capaz de gerar vídeos verticais (formato 9:16, 1080x1920) de 30 a 45 segundos para cada imóvel captado, utilizando as 8 melhores fotos ranqueadas pelo Agente Fotógrafo (Item 11), com efeitos visuais, marca institucional da Imobiliária Casa Nova, legendas dinâmicas e narração foneticamente calibrada para a região de Tangará da Serra/MT.

Além da geração do filme, o módulo entrega a publicação direta nas redes sociais mais relevantes (Instagram Reels e Facebook via Meta Graph API, e YouTube Shorts via YouTube Data API v3), com biblioteca persistida por imóvel, consulta de métricas oficiais retornadas pelas APIs e diagnóstico transparente sobre a presença ou ausência de credenciais no Secret Manager, sem jamais simular postagens ou criar links fictícios.

---

## 2. Componentes Entregues

A arquitetura do Item 39 foi estruturada em `apps/api/src/imobiliaria-video-publicacao.ts`, integrada às rotas corporativas de `apps/api/src/imobiliaria-operacao.ts` e conectada ao acervo de mídia do portal.

| Componente | Responsabilidade Principal | Regras e Padrões Aplicados |
| :--- | :--- | :--- |
| **Roteirizador IA** | Geração do roteiro em 5 partes: gancho, cômodos, localização, preço e chamada (CTA). | Normalização fonética via `normalizarFalaImobiliaria` (m² para "metros quadrados", MT para "Mato Grosso", valores por extenso). Suporta revisão manual do corretor antes da produção. |
| **Seletor de Fotos** | Escolha das 8 melhores fotos para o filme vertical. | Prioriza fotos de fachada e salas com maior nota estética no `analiseFotos` do Item 11. |
| **Overlay Visual** | Produção do card visual superior e inferior da Casa Nova. | Renderização SVG/Sharp em resolução 1080x1920 com logotipo institucional, CRECI J-1234, tag de exclusividade, preço em destaque, bairro e telefone de contato. |
| **Motor FFmpeg** | Renderização do clipe H.264/AAC MP4 vertical de 30 a 45s. | Aplica transições, concatenação de slides, fusão do overlay gráfico, mixagem com áudio linear e flag `+faststart` para streaming web imediato. |
| **Conector Meta** | Publicação no Instagram Reels e Facebook Reels. | Utiliza Meta Graph API v21.0 com `media_type=REELS` e endpoint oficial `media_publish`. Status honesto quando credenciais não configuradas. |
| **Conector YouTube** | Publicação no YouTube Shorts. | Utiliza YouTube Data API v3 com categoria 22 e inclusão de `#Shorts` no título e descrição. |
| **Biblioteca e Métricas** | Catálogo de vídeos por código do imóvel e sincronização. | Persiste os vídeos em `imovel_video`, atualiza a coluna `imovel.videos` e consulta contadores de visualizações, curtidas e comentários retornados das redes. |

---

## 3. Detalhamento Técnico das Rotas

O módulo expõe um conjunto completo de rotas sob sessão obrigatória da equipe:

1. `GET /api/imoveis/videos/status-redes`: Diagnostica em tempo real a conectividade com a Meta Graph API e com o YouTube, informando com clareza quais variáveis de ambiente estão ausentes no Secret Manager (`META_PAGE_ACCESS_TOKEN`, `META_INSTAGRAM_ACCOUNT_ID`, `YOUTUBE_OAUTH_TOKEN`).
2. `POST /api/imoveis/:codigo/videos/roteiro`: Gera automaticamente a estrutura narrativa do vídeo para o imóvel solicitado ou registra as edições efetuadas pelo corretor responsável com `revisado: true` e auditoria de autoria.
3. `POST /api/imoveis/:codigo/videos/gerar`: Executa o pipeline de renderização com FFmpeg, sintetiza o áudio, aplica o overlay institucional e armazena o arquivo MP4 em `/videos/`, retornando o identificador único, tamanho em bytes e hash SHA-256 de autenticidade.
4. `GET /api/imoveis/:codigo/videos`: Lista a biblioteca de vídeos gerados para o imóvel, contendo URLs públicas, fotos utilizadas, roteiro detalhado e situação de postagem em cada canal social.
5. `POST /api/imoveis/:codigo/videos/:id/publicar`: Envia o vídeo para as redes sociais selecionadas (Instagram, Facebook e YouTube) ou agenda a postagem. Na ausência de chaves de API, registra explicitamente o status `nao_configurado` com justificativa transparente.
6. `POST /api/imoveis/:codigo/videos/:id/republicar`: Permite o reenvio simplificado do conteúdo já aprovado para canais que tenham sido configurados posteriormente ou necessitem de nova veiculação.
7. `GET /api/imoveis/:codigo/videos/:id/metricas`: Obtém os números reais de engajamento retornados pelas APIs das redes sociais conectadas e atualiza os acumulados de alcance do imóvel.

---

## 4. Evidências de Validação e Testes Automatizados

A suíte de testes de regressão e novas funcionalidades foi executada com sucesso através do Vitest no pacote `@plataforma/api`. Todos os 60 testes de `imobiliaria-operacao.test.ts` e os 5 testes de `imobiliaria-pendencias-rotas.test.ts` foram executados e aprovados:

```
 RUN  v3.2.7 /home/ubuntu/Imob_facil/apps/api
 ✓ src/imobiliaria-pendencias-rotas.test.ts (5 tests) 138ms
 ✓ src/imobiliaria-operacao.test.ts (60 tests) 9765ms
   ✓ vídeo vertical do imóvel com IA, narração e publicação em redes sociais (Item 39) > gera roteiro estruturado com 5 blocos e normalização fonética imobiliária 35ms
   ✓ vídeo vertical do imóvel com IA, narração e publicação em redes sociais (Item 39) > permite ao corretor revisar e salvar versão personalizada do roteiro 29ms
   ✓ vídeo vertical do imóvel com IA, narração e publicação em redes sociais (Item 39) > diagnóstico de status de redes informa honestamente credenciais faltantes 16ms
   ✓ vídeo vertical do imóvel com IA, narração e publicação em redes sociais (Item 39) > renderiza vídeo vertical 1080x1920 real com FFmpeg, overlay gráfico e salva no acervo 7607ms
 Test Files  2 passed (2)
      Tests  65 passed (65)
   Duration  14.03s
```

A verificação de estilo e conformidade com o linter Biome foi executada sem qualquer ressalva:

```
Checked 3 files in 136ms. No fixes applied.
Found 0 errors and 0 warnings.
```

Com a entrega do PR-5, a Fase 1 atinge 100% de conclusão estrita (41 de 41 itens resolvidos), pavimentando o caminho para a execução imediata das 8 Funcionalidades Exclusivas da Fase 2 (E1 a E8) para consolidar os 120% da Imobiliária Casa Nova em Produção.
