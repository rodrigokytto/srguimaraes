# Central de documentos — primeira versão

Módulo `packages/mod-documentos` (nome `documentos`), tela `/plataforma/documentos` e ligação na API. Atende a linha "Documentos" de `docs/PLANO-PRODUTO-UX.md`: arquivo sem permissão é negado; a leitura preserva fonte e confiança; aprovação humana antes de uso decisivo.

## O que existe

- **Upload privado.** PDF, JPG ou PNG até 8 MB. O tipo é conferido pelo **conteúdo** (assinatura do arquivo), não só pelo que o navegador declara. O arquivo vai para um armazenamento por adaptador (`ArmazenamentoDocumentos`): memória nos testes e no modo de demonstração; **Cloud Storage privado** em produção (`apps/api/src/documentos-gcs.ts`, `DOCUMENTOS_GCS=gs://bucket/prefixo`). O navegador nunca recebe endereço do bucket nem URL assinada: o download passa pela API (`documentos.baixar`), que confere a permissão e grava a trilha; a tela monta um `blob:` local. A gravação no bucket usa `ifGenerationMatch=0` (não sobrescreve) e o token vem da conta de serviço pelo servidor de metadados (sem chave no código).
- **SHA-256 e duplicados.** O hash é calculado no recebimento e indexado por tenant. O mesmo conteúdo enviado de novo devolve o documento existente (`duplicado: true`) sem guardar outra cópia nem publicar evento. Tenants diferentes não se enxergam.
- **Antivírus por adaptador.** `AntivirusClamd` fala com o clamd pelo protocolo INSTREAM (sem biblioteca; `CLAMAV_HOST`, `CLAMAV_PORTA`). Resultado `limpo` → estado `verificado`; `infectado` → documento `rejeitado` e **arquivo não guardado**; falha → `erro`. **Sem antivírus configurado** o arquivo fica `não verificado` e **não pode ser aprovado para uso decisivo** (crédito, contrato, assinatura).
- **Tipos.** RG, CNH, CIN, comprovante de renda/holerite, extrato bancário, comprovante de residência, matrícula de imóvel, certidão, contrato e outros. Cada tipo tem categoria de acesso, prazo de retenção e campos esperados (`src/tipos.ts`). Vínculo com `pessoaId` (cadastro único, sem ler a tabela de pessoas), empresa (opcional) e processo (`credito`, `locacao`, `venda`, `obra` + id).
- **Dado de saúde recusado.** Nome de arquivo ou descrição com receita, laudo, exame, atestado, prontuário etc. é recusado com orientação para a Ótica; se a leitura por IA classificar o conteúdo como saúde, o documento é rejeitado e **o arquivo é apagado**. A migration ainda tem uma constraint que impede `tipo` receita/laudo no registro.
- **Extração com fonte e confiança.** Pipeline por adaptador (`ExtratorDocumentos`). `criarExtratorCerebro(lerTexto, executar)` junta um leitor de texto por página (OCR/Docling, serviço próprio) e o `CerebroIA` na rota `leitura_documentos`; o modelo devolve JSON com valor, página, trecho e confiança de cada campo, e **o trecho precisa existir no texto da página indicada** — senão a confiança vai a zero. Campos com confiança abaixo de 0,8 ficam marcados; CPF/CNPJ têm dígito verificador conferido e datas são validadas (existência, emissão/nascimento não futuras).
- **Revisão humana obrigatória.** Estados: `recebido → verificado → extraído → aprovado | rejeitado` (+ `descartado` pela retenção). Aprovar exige antivírus limpo, a conferência explícita de todo campo marcado e valores válidos; rejeitar exige motivo. Correções guardam o valor extraído e o revisado (`alterado`), com trilha (`campo_corrigido`, `campo_manual`). Concorrência por `versaoRegistro`. Nova versão do arquivo (`substitui`) volta o documento para revisão. Só `aprovado` + antivírus `limpo` é **apto para uso decisivo**.
- **Permissão e trilha de acesso.** `detalhar` e `baixar` não usam o filtro padrão de permissão justamente para **registrar também a negação** (quem, quando, ação, motivo) numa transação própria. Renda e extrato (categoria financeira) exigem, além de `documentos.ler`, `documentos.revisar` ou `credito.analisar`; revisar documento financeiro também.
- **Retenção.** Prazo por tipo contado do recebimento (5 anos para identificação, renda e extrato; 10 para matrícula e contrato; 2 para residência e certidões; 1 para outros — **a validar pelo jurídico/DPO**). `retencao.vencidos` lista os vencidos; `descartar` apaga o arquivo e os valores extraídos e mantém só tipo, datas, hash e trilha; `suspender` registra retenção legal com motivo (ex.: processo judicial). Documento rejeitado pode ser descartado antes do prazo.
- **Assinatura (registro do pedido).** `assinaturas.solicitar` só para documento apto; documento que vai a registro de imóvel exige modalidade `qualificada_icp` (Lei 14.063/2020, art. 5º). O pedido fica `aguardando_provedor`; não há assinatura criptográfica nesta versão.
- **Serviço para outros módulos.** `documentos.situacao` (`daPessoa`) devolve a lista resumida (tipo, estado, apto para uso decisivo), **sem valores de campos**. É o que a mesa de crédito usa no checklist.
- **Eventos.** `documentos.documento.recebido` e `documentos.documento.revisado`, só com `documentoId` e `estado`.

## Permissões e perfis

| Permissão | Uso |
| --- | --- |
| `documentos.ler` | resumo, lista, abrir e baixar documento não financeiro |
| `documentos.enviar` | enviar documento e nova versão |
| `documentos.revisar` | extrair, revisar (aprovar/rejeitar), pedir/cancelar assinatura; abre documento financeiro |
| `documentos.administrar` | trilha de acesso, retenção (vencidos, descartar, suspender) |

Perfis na API: **administrador** recebe as quatro; **analista de crédito** (novo) recebe ler, enviar e revisar; **operação** recebe ler e enviar. Consulta e financeiro não mudaram.

## Persistência e configuração

- Migration `packages/mod-documentos/migrations/0001_documentos.sql`: schema `documentos` com `registro` (`tenant_id`, RLS `isolamento_tenant` com `FORCE`). Tipos de linha: `documento`, `hash` (índice SHA-256 → documento) e `acesso` (trilha). Aplicada com `GRUPO_REPOSITORIO=postgres`; a imagem copia para `/app/migrations/documentos`.
- `DOCUMENTOS_GCS` liga o bucket privado. Com Postgres e sem bucket, a API avisa no log: metadados persistem, arquivos não. Crie o bucket com acesso uniforme e prevenção de acesso público, e dê à conta de serviço do Cloud Run só `roles/storage.objectAdmin` nele.
- Sem banco, roda em memória com três **documentos de exemplo** identificados (pessoa fictícia, "Exemplo fictício"), sem antivírus — situação real desta instalação. `DOCUMENTOS_EXEMPLO=0` desliga.
- O tRPC aceita até 12 MB de corpo, mas só `documentos.enviar` passa de 1 MB (as demais rotas recebem 413).

## Verificação

`packages/mod-documentos/src/*.test.ts` (Vitest; PGlite com papel sem privilégio): duplicado por hash, tipo conferido pelo conteúdo, antivírus ausente bloqueia aprovação, antivírus acusando ameaça não guarda o arquivo, extração com fonte/confiança e revisão obrigatória (campos marcados, valor inválido, concorrência, nova versão), acesso negado e auditado (inclusive financeiro), receita/laudo recusados e arquivo apagado quando a leitura classifica como saúde, retenção (prazo, suspensão, descarte), assinatura ICP para registro, isolamento de tenant, serviço sem valores de campos, extrator do Cérebro zerando confiança de trecho inventado, protocolo INSTREAM contra um clamd falso e RLS no PGlite. `apps/api/src/documentos-gcs.test.ts` cobre o adaptador do bucket com `fetch` simulado.

## Limites desta versão (não feitos)

- **Antivírus real** não está ligado em nenhum ambiente: falta subir o contêiner `clamav/clamav` (GPL-2.0, como serviço separado, sem ligar ao código) e definir `CLAMAV_HOST`. O adaptador foi testado só contra um servidor falso.
- **OCR/Docling** não existe na plataforma ainda: `criarExtratorCerebro` está pronto, mas a API não liga extrator (falta o serviço de leitura de texto; o modelo atual é só texto). Hoje os campos são digitados na revisão.
- **Cloud Storage** não foi testado contra um bucket real (só `fetch` simulado); o bucket não foi criado.
- **Assinatura**: sem pyHanko (PAdES/ICP-Brasil) nem provedor de assinatura avançada; o pedido fica aguardando. Serviço futuro: pyHanko (MIT) num contêiner Python com certificado A1 no Secret Manager para documentos da própria empresa, e Clicksign/ZapSign/e-Notariado para assinatura das partes.
- **PII em texto livre** (Presidio) e validação cruzada com a Receita/Datavalid não foram feitas.
- O processamento roda dentro da requisição (sem fila); arquivos grandes e OCR devem ir para um worker (Cloud Tasks) antes de ligar extração real.
- A trilha de acesso fica no registro genérico (com RLS), sem `REVOKE UPDATE/DELETE` por papel; não é imutável no banco.
- Sem fluxo de direitos do titular (correção/eliminação a pedido) e sem descarte automático agendado: o descarte é manual pela tela.
- Teste com Postgres real (Docker) não executado nesta estação; RLS verificado com PGlite.
