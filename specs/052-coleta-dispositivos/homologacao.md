# Homologação da coleta em aparelhos — 29/10/2026

## Implementação

Câmera traseira solicitada por controle nativo, importação JPEG/PNG/PDF, localização explícita antes de cada documento e registro privado por versão. São armazenados origem declarada, coordenadas, precisão, horário da posição, autor/recebimento e hash. Localização negada, inválida, futura ou antiga bloqueia a coleta; não há coordenadas substitutas. Originais usados na leitura de cadastro seguem em memória para a ficha e são arquivados ao salvar com a opção de guardar original. Não são copiados para localStorage, URL ou prompts.

Verificações de tipo real, tamanho, integridade, imagem mínima 400 × 600, limite de 36 MP e PDF aberto estruturalmente com até 100 páginas, sem senha. Qualidade de iluminação/contraste é um aviso para revisão. CPF/CNPJ, datas e checklist mantêm seus validadores. GPS não comprova presença, e OCR não comprova autenticidade. Documentos históricos não recebem localização inventada.

## Evidências locais

- `pnpm verificar`: 40 tarefas, arquitetura e licenças aprovadas.
- `pnpm exec knip --include files,dependencies,unlisted,unresolved,binaries`: aprovado; avisos antigos de exports seguem não bloqueantes, como no CI.
- `pnpm e2e:dispositivos`: 18 testes aprovados em Chromium/Android e WebKit/iOS (iPad e tablet Android nas duas orientações, iPhone e Pixel). Foram usados documentos e coordenadas fictícios, em memória.
- `pnpm e2e:negocios`: 18 testes aprovados; OCR real local de imagem/PDF, cadastro, fichas e fluxos existentes.
- A abertura direta da Central de Documentos tem teste próprio para controles de toque e câmera protegida; os estilos pertencem ao componente de coleta, sem depender de visitar o Cliente 360.
- A diferença de timestamp em microssegundos encontrada no WebKit foi normalizada, mantendo verificação de atualidade. O teste de seleção aguarda o resultado do GPS, sem temporizador arbitrário.
- `pnpm test:prd`: 120 jornadas aprovadas e quatro opcionais ignoradas; PostgreSQL real, runtime restrito e configuração de produção.
- Licenças completas das dependências Documentos distribuídas na imagem, com teste obrigatório de presença; CI e candidata final aguardando conclusão.

## Limites de homologação

A emulação verifica o navegador, as dimensões e o fluxo, mas não testa câmera física, lente, GPS real nem permissões específicas do sistema de cada aparelho. É necessário ensaio em campo no iPad/Android da equipe. HEIC não é importado; o formulário solicita JPEG/PNG e orienta exportar HEIC em JPEG/PDF. Não há funcionamento offline garantido: originais pendentes ficam apenas em memória e existe aviso ao recarregar/fechar.

Antivírus ClamAV, extração no servidor e assinatura externa continuam explicitamente pendentes na instalação quando não configurados. Não foi criado serviço pago nem alterada migration aplicada. Não há declaração de autenticidade automática ou aprovação silenciosa.
