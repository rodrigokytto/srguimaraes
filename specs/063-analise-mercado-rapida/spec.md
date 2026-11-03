# Análise completa do mercado sem recálculo por par

## Problema e resultado

A revisão publicada `048146b383c6b7f108a27813f0b4dc809dc9ab64` retirou análises descartadas dos caminhos de metadados. A análise completa, usada pelo diagnóstico regional, grafo e automações, ainda repetia normalização de cidade/bairro, datas e varreduras de todo o acervo para cada anúncio. Uma consulta real de leitura levou 23,244 segundos. Não houve alteração de produção nesta medição.

Esta entrega prepara chaves, município/bairro normalizados e recência uma vez por anúncio único, organiza candidatos por recorte e duplicidades por assinatura e mantém o mesmo resultado. A consulta usa índice local para a primeira ocorrência do histórico, preservando a semântica anterior de `find`.

## Contrato de preservação

- Mesmos anúncios, ordem, desempates por observação/URL, deduplicação por preço/área e escolha da última referência.
- Mesmos comparáveis, mediana, arredondamento, versões/hash, duplicidades, motivos, oportunidades e validade dos alertas.
- Mesmas fronteiras de idade (30 dias), amostra e consistência do alerta vermelho; nenhum preço ou dado novo é inferido.
- Índices existem somente durante a chamada, sem cache global, tabela, migração, coleta, mensagem ou escrita comercial.
- Preservar identidade dos nós/tarefas: o hash dos comparáveis não muda por otimização do código.
- Preservar todos os 15 módulos e as entregas ancestrais da revisão anterior. Não alterar os PRs já publicados nem fazer merge do próprio PR.

## Validação

O oráculo `src/fixtures/analise-referencia-v1.ts` congela a regra publicada e só é importado por testes. O runtime empacotado não importa essa referência. Testes diferenciais cobrem os limites reais de preço (incluindo arredondamento que não pode criar alerta), tempo, área, recortes, URLs repetidas, empates, normalização e históricos. Não alterar o oráculo para fazer passar divergências; mudança de regra exige outra especificação.

Ensaios locais exclusivamente fictícios: 2.700 anúncios em 30 bairros, 17.835 ms na referência e 29 ms na nova análise, com equivalência integral. Uma saída volumosa de 600 anúncios no mesmo recorte levou 1.604 ms e 182 ms, respectivamente. A enumeração de muitos comparáveis/duplicados ainda pode produzir saída quadrática; esta entrega não promete complexidade linear para qualquer recorte.

Conferência autorizada de leitura com os anúncios existentes, mantidos somente em memória: 2.699 salvos, 2.694 ativos; referência local 6.386 ms, nova análise 19 ms, resultado integral idêntico. Foram guardados apenas contagens, tempos e hash. Essas medições locais não são latências de produção nem SLA.

## Liberação

Exigir tipos/testes/arquitetura/licenças, Knip obrigatório, PostgreSQL real isolado, sete controles remotos na fonte exata, imagem com smoke/Trivy/SBOM, backup novo, candidata sem tráfego, leitura real e conferência de interfaces antes da promoção. Um publicador no GCP; conferir origem e etag. Após promover, repetir no domínio principal e registrar digest, backup, revisão de reversão, limites e recibo no PR.

Evidências desta rodada: `entregas/analise-mercado-rapida-20261031` no workspace operacional. A produção permanece na referência anterior até esses controles aprovarem. O recibo de liberação registra o estado final sem modificar a fonte já aprovada.

## Consolidação da frente paralela

O histórico `ba64dc9d2d065e9adfca132ffbac62468cb60bf5`, também baseado em `048146b3`, foi incorporado com ambos os pais preservados. As duas frentes implementaram índices equivalentes para o mesmo cálculo. No conflito de `mercado.ts`, conserva-se a preparação por anúncio e filtragem prévia desta branch; não há duas implementações em runtime.

São incorporados integralmente os testes e a amostra sintética da outra frente, incluindo quatro hashes integrais congelados da regra publicada e uma amostra de 139 alertas vermelhos e 41 amarelos. Esses números pertencem exclusivamente ao corpus fictício e não representam oportunidades existentes na cidade. A resolução só pode ser publicada após os oráculos de ambas as frentes passarem. As imagens anteriores não serão promovidas; a imagem final e o CI devem usar a mesma fonte consolidada.
