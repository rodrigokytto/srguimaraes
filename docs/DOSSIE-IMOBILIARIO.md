# Dossiê imobiliário com validação em camadas

Parte da central de documentos (`packages/mod-documentos`): reúne a ficha do negócio, os documentos de cada
parte e do imóvel, e calcula um parecer com semáforo. A IA e as regras apontam indícios; aprovar, aprovar com
ressalvas ou reprovar é sempre decisão de uma pessoa.

Tela: **Plataforma → Documentos → aba Dossiês** (`apps/site-imobiliaria/src/plataforma/Dossies.tsx`).

## Jornadas (ordem de entrega combinada)

| # | Jornada | Partes | Base |
|---|---|---|---|
| 1 | Captação de venda | Proprietário, cônjuge, procurador | Ficha de captação de venda da Guimarães |
| 2 | Captação de locação | Proprietário, cônjuge, procurador + UC de energia e água, conta/Pix do repasse | Ficha de captação de locação da Guimarães |
| 3 | Compra | Comprador, cônjuge, vendedor (terceiro ou unidade da construtora), certidões do vendedor | Due diligence de compra |
| 4 | Locação (inquilino) | Inquilino, cônjuge, fiador e cônjuge do fiador conforme a garantia | Cadastro de locatário |

O checklist de cada jornada está em `CHECKLIST` (`dossie.ts`). Itens condicionais: certidão de casamento só
para casado/união estável, renda do comprador só com financiamento ou parcelamento, documentos do fiador só
com garantia por fiador, documentos do vendedor só quando o imóvel é de terceiro.

## Botões da tela

- Lista: **Novo dossiê**, **Atualizar**, **Abrir**, **Mostrar arquivados**.
- Dossiê: **Atualizar**, **Excluir** (arquiva com motivo, nada é apagado), **Reabrir** (arquivados).
- Ficha: **Editar** → **Salvar** / **Cancelar** (no topo e no rodapé fixo), **+ parte** por papel, **Remover parte**.
  Salvar usa controle de versão: se outra pessoa salvou antes, a tela pede para recarregar.
- Documentos: **Escolher arquivos**, **Escolher pasta**, **Enviar** e **Vincular existente** em cada item,
  **Desvincular** (o arquivo continua na central).
- Validação: **Analisar / Analisar de novo** (autenticidade), **Conferido**, **Divergente**, **Dispensar / Desfazer**.
- Parecer: **Copiar lista** (pedidos ao cliente), **Gerar minuta** (captação), **Aprovar**, **Aprovar com ressalvas**, **Reprovar**.

Editar a ficha, vincular documento ou registrar conferência depois da decisão desfaz a decisão (fica no
histórico) e o dossiê volta para análise.

## Camadas de validação

1. **Arquivo** (já existia na central): tipo real pelo conteúdo, tamanho, SHA-256 (duplicado), antivírus
   ClamAV, recusa de dado de saúde.
2. **Dígitos e formato**: CPF, CNPJ, registro da CNH (DV1 pesos 2–10, DV2 pesos 3–11 + 2×DV1), CEP e datas.
3. **Cruzamento entre ficha e documentos** (com página e trecho de origem como evidência):
   CPF e nome do documento × ficha; proprietário e CPF da matrícula × vendedor; número e áreas da matrícula
   (tolerância de 1%); ônus (penhora/indisponibilidade bloqueia; hipoteca, alienação fiduciária e usufruto pedem
   atenção); regime de bens e averbação de divórcio na certidão de casamento; unidade consumidora; inscrição do
   IPTU; titular da conta do repasse; outorgado da procuração; certidão positiva; CNH vencida.
4. **Autenticidade do arquivo** (`autenticidade.ts`, sem biblioteca nem serviço pago): assinatura digital
   presente e se cobre o arquivo inteiro (conteúdo acrescentado depois de assinado bloqueia), edições
   incrementais, programa de edição no Producer/Creator, modificação muito depois da criação, código embutido
   (JavaScript/Launch bloqueia), formulário editável; em imagem, programa de edição e histórico nos metadados.
5. **Prazos e PLD**: certidões e matrícula com validade contada da emissão (30 dias; matrícula na locação 90),
   comprovante de residência e renda em 90 dias; declaração de pessoa politicamente exposta obrigatória
   (Lei 9.613/1998, Res. COFECI 1.336/2014).
6. **Conferência nas fontes oficiais, gratuita e feita por uma pessoa** (decisão de 28/10/2026):
   situação do CPF na Receita, PEP e sanções no Portal da Transparência, assinatura no validador do ITI,
   QR code da CNH no app Vio, código de verificação da matrícula e das certidões no site do emissor.
   O resultado (conferido, divergente com descrição, dispensado com motivo) fica no dossiê; divergência bloqueia.

**Semáforo:** vermelho com qualquer bloqueio; amarelo com item obrigatório pendente, ponto de atenção ou
conferência obrigatória pendente; verde quando tudo está conferido. Verde aprova; amarelo só com ressalvas
justificadas (20+ caracteres); vermelho não aprova.

## Importação em lote

`documentos.dossies.importar`: a tela manda um arquivo por chamada (limite de 20 MB do tRPC, rota liberada em
`apps/api/src/servidor.ts`). Cada arquivo entra na central, é classificado pelo nome (`sugerirClassificacao`)
quando a tela não informou o item, é vinculado, tem a autenticidade analisada e, com extrator ligado, é lido
pela IA. O que não for reconhecido volta como "sem classificação" para a pessoa escolher o item.

## Leitura com IA e preenchimento automático

- `DOCUMENTOS_LEITOR="vertex:<projeto>/<região>:<modelo>"` liga a leitura por modelo de visão (Gemini na Vertex AI
  do próprio GCP, com a conta de serviço do Cloud Run; ou `compativel:https://servidor/v1:<modelo>` para modelo
  aberto nosso). O PDF ou a foto vai direto ao modelo, sem o Cérebro: documento pessoal não entra em rastros de IA.
- O modelo devolve a transcrição de cada página e, para cada campo, valor, página e trecho copiado. Campo cujo
  trecho não aparece na transcrição fica com confiança zero; CPF, CNPJ, CNH e datas passam pelos dígitos.
- Tipo novo `ficha_captacao`: a ficha de captação da Guimarães (venda ou locação), preenchida à mão ou digitada,
  com 43 campos (proprietário, cônjuge, imóvel, unidades consumidoras, valores, percentuais, regras e dados bancários).
- Arquivo sem pista no nome entra como "outros"; a IA diz o tipo real e o arquivo é reclassificado e ligado ao item
  certo do checklist.
- Depois da leitura, os campos **vazios** da ficha do dossiê são preenchidos sozinhos. Valor diferente do que já
  está na ficha vira **conflito**: aparece no painel "Preencher com os documentos lidos" da aba Ficha, com o
  documento e o trecho, e só muda quando a pessoa marca e clica em Aplicar. Certidão de casamento cria o cônjuge.

## Assinatura eletrônica própria (mesmo desenho do NossaGente)

- Aba Parecer → **Enviar para assinatura**: minuta da autorização gerada com a ficha ou um PDF da central;
  signatários vêm das partes; ordem livre ou sequencial; prazo de 1 a 90 dias.
- Cada pessoa recebe um link `/assinar/<token>` e assina com **CPF + código de 6 dígitos** (por e-mail pelo SMTP da
  empresa em Integrações, ou **entregue pelo corretor** que confere o documento com foto). Aceite do termo com
  versão, IP, navegador, data e hora. É aceite eletrônico com trilha; sua classificação e suficiência dependem
  das provas e do caso concreto. Não se presume assinatura avançada nem certificado pessoal ICP-Brasil. Botões no painel: Novo link, Gerar código presencial, Cancelar envio, Baixar
  original e Baixar assinado.
- Trilha de eventos encadeada por hash (qualquer alteração quebra a verificação); CPF guardado só como hash.
- Concluído: rodapé com código e endereço de verificação em todas as páginas, **manifesto de assinaturas** com
  QR code e, havendo certificado, **selo ICP-Brasil** da imobiliária (PAdES, `ETSI.CAdES.detached`, com
  signing-certificate-v2) cobrindo o arquivo inteiro. O ensaio local verifica o CMS/CAdES com OpenSSL e
  detecta adulteração dos bytes. Certificado de laboratório não comprova confiança ICP-Brasil ou aceite pelo ITI.
- Verificação pública em `/verificar-assinatura/<código>`, com conferência do arquivo (igual ao final, ao original
  ou alterado). O selo também pode ser conferido em validar.iti.gov.br.
- **Certificado pela própria plataforma (padrão):** Documentos → aba **Certificado ICP** → Enviar/Trocar certificado
  (.pfx ou .p12 + senha; permissão `documentos.administrar`). O arquivo é conferido (abre, tem chave, está no prazo,
  tem cadeia conferida até raiz fixada em produção) e guardado **cifrado** (AES-256-GCM, chave própria
  derivada de `CERTIFICADO_SEGREDO`, obrigatória para novos envios) no banco do módulo; nunca volta para a tela. A tela mostra titular, CNPJ, emissor,
  validade, aviso 20 dias antes de vencer e histórico de envio, troca e remoção. Renovação anual = enviar o novo.
- Alternativa de servidor: `DOCUMENTOS_CERT_P12_B64` e `DOCUMENTOS_CERT_SENHA`, usados só se a plataforma não tiver
  certificado. Sem nenhum dos dois, o PDF sai com manifesto e trilha, sem selo.
  Novos envelopes exigem `ASSINATURA_PIMENTA` próprio; chaves antigas servem à leitura do legado.
  Identificadores de versão e mapas explícitos de chaves históricas permitem rotação sem invalidar os registros.
- O que **não** é: assinatura qualificada de cada cliente (exige o certificado ICP do próprio cliente). Para
  escritura e registro, segue o cartório (e-Notariado).

## Dados e LGPD

- Mesmo armazenamento da central (registro `dossie`, schema `documentos`, RLS por tenant): sem migração nova.
- O histórico guarda só o caminho dos campos alterados, nunca o valor (CPF, conta e telefone ficam fora).
- Eventos levam só ids e estado (`documentos.dossie.decidido`).
- Parte sem cadastro no Cliente 360 recebe um identificador provisório; a unificação liga depois.
- **Ponto para o jurídico/DPO:** o termo das fichas da Guimarães fala em apagar os dados em 180 dias, mas a
  central guarda matrícula e contrato por 10 anos e cadastro de cliente por 5 (PLD). As duas regras precisam
  ser conciliadas antes de usar o texto do termo na autorização gerada.

## Próximos passos

1. Ligar o extrator (Docling/PaddleOCR + CerebroIA) e o ClamAV no ambiente da Guimarães.
2. Leitura do QR code e da faixa MRZ (zxing-cpp/jsQR, Apache-2.0) e comparação de rosto com prova de vida
   (CompreFace, já em uso no GCP) — com consentimento específico, porque biometria é dado sensível.
3. Validação da cadeia ICP-Brasil no servidor (pyHanko, MIT) além do validador do ITI.
4. Ligar o dossiê ao imóvel do acervo e à oportunidade do CRM (hoje por código) e mostrar na ficha do Cliente 360.
5. Enviar a minuta para assinatura pelo pedido de assinatura que a central já tem.


## Consolidação de segurança e CRM (29/10/2026)

- Importação do dossiê exige GPS recente e integridade de PDF/imagem no servidor. Dados antigos não recebem localização inventada.
- A ficha do CRM pode abrir um único dossiê por empresa/pessoa/ficha. Arquivos classificados são reutilizados por referência, sem reler a IA. Dados bancários não são copiados; alteração posterior no CRM é avisada e não sobrescreve a revisão do dossiê.
- A cadeia usa verificações criptográficas Node/OpenSSL e raízes documentais fixadas do ITI. Nome do emissor e raiz autoassinada dentro do PFX não bastam. Revogação não é consultada automaticamente; conferir o primeiro PDF real no ITI.
- Node-forge e signer-p12 foram removidos após o alerta GHSA-86w9-cpqp-85rv, sem versão corrigida publicada. PKCS#12 e CMS passam pelo OpenSSL do sistema; senha via entrada padrão, temporários privados e exclusão ao encerrar, sem chaves em argumentos ou logs.
- Certificados de teste são vedados quando `NODE_ENV=production`, mesmo se a configuração complementar de ambiente estiver ausente.
- SMTP só aparece como enviado após sucesso. Falha na geração final fica pendente e pode ser retomada, sem entregar o PDF original como final.
- Ver roteiro e pendências em `specs/053-dossie-assinatura-segura/runbook.md`. Nenhuma homologação de laboratório substitui a conferência do certificado real.
