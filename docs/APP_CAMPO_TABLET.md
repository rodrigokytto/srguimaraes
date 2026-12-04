# Apps Android Casa Nova: Campo v5.7.1, Resolve Técnico 3.0.3 e Cliente 4.0.2

Guia de finalidade, instalação e publicação. Atualizado após o relatório consolidado de testes v5.4 Master
(02/12/2026). Os apps 02 Campo Lite, 03 Gestor & Equipe, 04 Resolve 2.6, 05 Cliente 3.5 e "v5.3 Elite" eram
demonstrações sem conexão com a plataforma e foram retirados.

## Finalidade de cada app

| App | Quem usa | O que faz | Conversa com a plataforma? | Sem internet |
| --- | --- | --- | --- | --- |
| Casa Nova Campo (`br.com.kytto.casanova.campo`) | Corretor, gestor e vistoriador, com o usuário da plataforma | Agenda, check-in com GPS, captação, cliente, vistoria com fotos e assinatura, simulador; o gestor vê a equipe pelo próprio login | Sim: login em `/painel/entrar`, envio em `/api/imobiliaria/app-campo/sincronizar` | Funciona, só para quem já entrou naquele tablet e criou um PIN; cada registro guarda o autor |
| Resolve Técnico (`br.com.kytto.resolve.tecnico`) | Técnico do Resolve (manutenção) | Moldura segura da tela real `/resolve/tecnico` (ordens de serviço) | Sim, é a própria página da plataforma | Não funciona: mostra "Sem conexão" e não guarda nada |
| Casa Nova Cliente (`br.com.kytto.casanova.clientes`) | Cliente (locatário, proprietário, comprador) | Moldura segura da Área do Cliente real `/cliente`: contratos, boletos, vistorias e assinatura | Sim, é a própria página da plataforma | Não funciona |

Só existe um app de cada tipo e um Resolve no pacote. O Campo substitui os antigos de corretor e de gestor: o
gestor usa o mesmo app e vê a aba Equipe porque o perfil dele, vindo do login, permite.

## Casa Nova Campo

O app é feito só para o trabalho de campo da imobiliária (corretor, gestor e vistoria), com o mesmo código em
dois lugares:

- no APK `br.com.kytto.casanova.campo`;
- na web, em `https://casanova.kytto.com.br/app-campo/`.

O código fica em `apps/android/campo-tablet/www`.

### Tela (v5.5.0)

Feita primeiro para o celular (o app do corretor no iPhone abre a mesma tela) e vale também para o tablet:

- **Topo de uma linha:** marca, selo do que falta enviar (toque leva para Enviar) e o botão da conta (iniciais).
  "Minha conta" mostra nome, perfil (só quem tem mais de um), conexão, versão e **Sair**.
- **Faixa de conexão:** só aparece quando há problema ("Sem internet" ou "Plataforma fora do ar").
- **Menu inferior fixo, com 5 itens:**
  - **Agenda:** visitas em cartões com Check-in; o check-in sem visita fica recolhido em "Check-in em outro imóvel".
  - **Vistoria:** atalhos + Sala, + Cozinha, + Quarto, + Banheiro, + Área externa, + Outro.
  - **Cadastrar:** Imóvel (captação) ou Cliente, no mesmo lugar.
  - **Simulador.**
  - **Enviar:** contador do que falta enviar; para o gestor, a Equipe dos últimos 7 dias.
- **Formulários curtos:** o opcional fica recolhido ("Mais detalhes", "Quem acompanhou e assinatura").
- **Botão de fotos em português,** com a contagem das fotos escolhidas.
- **Descartar** um registro recusado pede confirmação.
- **Teste de botões:** `apps/android/test/botoes.test.js` falha se algum botão da tela ficar sem ação.

### Dados, fotos e recusas (v5.6.0, avaliação do APK 5.5.0)

| Item | Como funciona | Aceite (e2e `e2e/app-campo`) |
| --- | --- | --- |
| P0 Aparelho compartilhado | Agenda, check-ins, fila, recusados e último envio são guardados por usuário. Quem entra só vê e só descarta o que é seu. Dos outros, aparece só a contagem ("N registros de outra pessoa"). | Conta B, com e sem internet, não vê nem descarta dados da conta A |
| P0 Fotos | As fotos ficam à parte no aparelho (`anexos`, pelo SHA-256) e sobem uma por pedido em `POST /api/imobiliaria/app-campo/anexos`. A ficha leva só `anexo:<sha256>`. Se faltar foto na plataforma, a ficha fica "aguardando fotos" e não é recusada. Depois de confirmada, a foto sai do aparelho. Registros das versões antigas, com a foto dentro, são separados antes do envio. | Vistoria com 10 fotos, queda na 4ª, retomada: 11 pedidos de foto, 1 ficha, 10 fotos na plataforma |
| P0 Recusados | **Corrigir** abre o formulário preenchido, com as fotos e a assinatura guardadas, e salva o mesmo registro (mesmo id). Check-in recusado tem **Enviar de novo**. Quando a internet volta, a fila é enviada sozinha. Falha temporária é tentada de novo a cada 3 min. Enviar mostra a fila, os recusados e os confirmados (data e nº). | Recusa simulada, Corrigir, reenvio com o mesmo id e a foto preservada |
| P1 Respostas | `/saude` só vale com o JSON da plataforma (HTML com 200 = "Plataforma fora do ar"). Só sai da fila o registro confirmado um a um; resposta sem resultados deixa tudo pendente. | HTML no `/saude` e resposta `{ok:true}` sem resultados |
| P1 Captação | Valor, quartos e área: sem negativos, quartos inteiros, texto que não é número dá erro no campo (app e API). Salvar trava o botão contra toque duplo; erro de gravação mantém o formulário. | -100, 2,5 e "abc" recusados; toque duplo grava uma vez |

### Fluxo de campo completo (v5.7.0)

| Recurso | Como funciona |
| --- | --- |
| Busca na base | `GET /api/imobiliaria/app-campo/base` traz os imóveis da empresa (código, título, bairro, cidade). A lista fica guardada no aparelho e a busca funciona sem internet. Na vistoria e no check-in, escolher um imóvel grava o `imovelCodigo`; digitar de novo desfaz o vínculo. |
| Duplicidade | Ao preencher endereço e bairro da captação, ou o telefone do cliente, o app confere a fila do próprio usuário e `POST /api/imobiliaria/app-campo/duplicidade`. A consulta vai no corpo, nunca na URL, e a resposta só traz a contagem e a data. Aparece um aviso antes de salvar outro registro igual, sem bloquear. |
| Fluxo da visita | Cada visita tem **Rota** (mapa pelo título, bairro e cidade do imóvel, nunca pelo cliente), **Check-in**, **Vistoria** (já vinculada ao imóvel e à visita) e **Desfecho**. O desfecho pode ser: realizada, proposta, reagendar (com nova data), cliente faltou ou sem interesse; leva um próximo passo opcional. O cartão mostra as etapas já feitas. |
| Tela larga deitada | Lista de visitas à esquerda e detalhe à direita (ações, próximo passo e o que foi registrado na visita). |
| Rascunho | Captação, cliente e vistoria são guardados por usuário enquanto se digita (sem fotos e sem assinatura). Voltam ao abrir o app, com a opção **Descartar rascunho**. Sair limpa a tela para o próximo usuário do aparelho. |
| Revisão das fotos | As miniaturas aparecem antes de salvar, cada uma com remover; na correção de um recusado, também as fotos guardadas. |
| Documentos | Captação e cliente aceitam até 10 páginas fotografadas (matrícula, IPTU…), enviadas como as fotos. Ainda sem OCR. |
| Ficha em PDF | Em Enviar › Confirmados, **Ficha (PDF)** para vistoria e captação. `POST /ficha/:id` devolve um link que vence em 10 minutos, sem dado pessoal na URL. O PDF parte da versão confirmada: marca e CRECI, data, responsável, ambientes, fotos com SHA-256, assinatura e o SHA-256 da ficha. Telefone mascarado. No app Android, o PDF abre no leitor do aparelho. |
| Painel de aparelhos | O app informa em `POST /aparelho` só as contagens da fila (pendentes, recusados, último envio, versão). Em Enviar › Equipe, o gestor vê os aparelhos com registros parados. |

A v5.7.0 captura documentos em imagem. A leitura local e a validação dos campos são parte da v5.7.1.

### Continuidade da jornada de campo (v5.7.1)

- A agenda destaca a próxima visita e a próxima ação. A agenda vazia oferece atalhos para captação e cadastro de cliente.
- Check-in por visita e check-in livre com sugestão gravam o código no registro enviado à plataforma. A API também aceita registros legados sem esse campo.
- Captação, cliente e vistoria mantêm rascunhos separados por formulário e usuário, incluindo as imagens escolhidas e a assinatura desenhada da vistoria. O rascunho fica no aparelho até o usuário concluir ou descartar a ficha. O salvamento definitivo grava a ficha e as referências aos anexos em uma transação local.
- O topo diferencia itens a enviar e a corrigir. O envio mostra o motivo da recusa. A correção reaproveita os anexos e o mesmo identificador de registro, salvo se o servidor já tiver outro conteúdo com esse identificador.
- As cópias locais da agenda e da lista de imóveis passam a ser por usuário e perfil. Depois da atualização, abra a agenda com internet no perfil utilizado para que ela esteja disponível na próxima saída a campo.

- Captação e cliente leem texto de uma página de cada vez no próprio aparelho, com o mesmo modelo em português do PWA. A primeira leitura requer que a plataforma entregue os arquivos do leitor. O corretor revisa o texto e pode aplicar sugestões aos campos vazios, sem substituir o que já digitou.

- Na fila, abra **Assinatura** de uma captação ou vistoria confirmada. Confira o nome e CPF do signatário e escolha um canal ativo. O app prepara um link individual para compartilhar com a pessoa. Ela abre o PDF da ficha, pede o código no canal escolhido e confirma a assinatura. A localização só entra na evidência se o signatário optar por fornecê-la.
- E-mail usa o SMTP da empresa e WhatsApp usa o Servidor Kytto configurado para a empresa. A página pública usa o estado do servidor, inclusive em caso de falha de rede. O PDF final pode ser aberto da ficha confirmada quando estiver pronto. O contrato de autorização de venda ou locação continua com o fluxo documental próprio do CRM.

**Aceite da versão assinada:** atualizar uma instalação oficial 5.4.0 sem desinstalar, com PIN e registros pendentes. No mesmo tablet, testar dois corretores, reabertura de ficha com anexos, queda de rede durante envio, correção e reenvio sem duplicidade. Comparar número da versão, pacote e certificado com o manifesto. Validar câmera, GPS, teclado e leitor de PDF em tablet ou telefone Android e o fluxo web em iPhone e iPad.

### Regra do modo offline

- Só aparece para quem já entrou com usuário e senha naquele tablet e criou um PIN de 4 a 8 números. O PIN não
  pode ser uma sequência nem ter todos os números iguais. Fica guardado só o hash PBKDF2 do PIN.
- Cinco PINs errados seguidos bloqueiam aquele usuário no tablet por 15 minutos.
- Sem internet, o app abre como a pessoa do PIN, e cada check-in, captação ou vistoria guarda o autor.
- Para enviar, é preciso entrar com usuário e senha. Cada registro vai em nome de quem o fez. Os de outra pessoa
  ficam no tablet até ela entrar. Registros sem autor, das versões anteriores, só vão se quem entrou confirmar
  que são dele.
- Sessão vencida não abre o app sozinha: a pessoa entra de novo ou usa o PIN.

| Função | Como funciona |
| --- | --- |
| Entrar | Usuário e senha da plataforma, com espera de até 30 s e uma nova tentativa automática se a rede falhar. O perfil (corretor, gestor…) vem do cadastro; a troca de perfil passa pelo servidor. |
| Rota e visitas | Visitas com `visita_agendada` do corretor (o gestor vê as da equipe), guardadas para uso offline. |
| Check-in | Lê o GPS do aparelho e grava latitude, longitude, precisão e hora. Sem permissão ou sem sinal, não grava e diz o motivo. |
| Captação, cliente, vistoria | Gravados no tablet (IndexedDB, área privada do app). Fechar o app não perde nada. Captação exige a autorização do proprietário; cliente exige o consentimento de contato. |
| Sincronização | Envia os pendentes para `POST /api/imobiliaria/app-campo/sincronizar`. Cada registro leva SHA-256; reenvio não duplica. O selo de conexão testa a plataforma de verdade. |
| Simulador | SAC e PRICE com a taxa e a entrada digitadas. Entrada zero é zero (com aviso). O app não tem taxa fixa. |
| Equipe | Só para gestor: quantos registros de cada tipo chegaram na semana. |

## Instalar no tablet

1. Desinstale os apps de demonstração: "v5.3 Elite", Campo Lite, Gestor & Equipe, Corretor v3.x/v4.x e
   Resolve 2.x. Eles têm outro pacote e não atualizam para os apps oficiais. Antes, confira o que foi digitado
   neles: nada era enviado à plataforma, então o que importa precisa ser lançado de novo no app oficial.
   O Cliente 4.0 instala por cima do 3.5, porque usa o mesmo pacote e o mesmo certificado.
2. Baixe o APK em `https://casanova.kytto.com.br/aplicativos` (aba de downloads) ou em Painel > Aplicativo.
3. Confira o SHA-256 do arquivo com o que aparece na página (vem de `/downloads/manifesto-apks.json`).
4. Abra o app e aceite as permissões de localização e câmera. Elas podem ser revistas em
   Configurações > Apps > Casa Nova Campo > Permissões.
5. Entre com seu usuário da plataforma.

## Segurança (itens S1 a S8 do relatório)

A casca fica em `apps/android/casca` e é a mesma para os dois apps.

- **Permissões:** o app pede localização e câmera ao Android ao abrir. A página só recebe localização se vier da
  origem do próprio app e se o Android tiver liberado.
- **Tráfego:** só HTTPS (`usesCleartextTraffic=false` e `network_security_config`), apenas com certificados do
  sistema.
- **Navegação:** fica restrita a `https://casanova.kytto.com.br`. Telefone, WhatsApp, mapas e outros sites abrem
  fora do app. O WebView não tem acesso a arquivos.
- **Dados no aparelho:** `allowBackup=false` e regras de extração sem nenhum domínio. Os dados não vão para
  backup na nuvem nem para transferência entre aparelhos.
- **Tela:** nada do que é digitado vira HTML (só `textContent`), e há Content-Security-Policy na página.
- **Permissões de armazenamento:** as obsoletas foram removidas.
- **Versão:** o nome do arquivo, o `versionName` e a versão mostrada no app são a mesma.

## Publicar uma versão (uma assinatura para todos)

1. Suba a versão em `apps/android/<app>/app.conf` (`VERSAO_NOME` e `VERSAO_CODIGO`) e em
   `apps/android/package.json`.
2. A chave de release fica só com a empresa e nos segredos do GitHub; nunca no repositório. Os APKs publicados em
   02/12/2026 foram assinados com o certificado SHA-256 `e7a59e4c…466f7d`. Para atualizar os aparelhos que já
   têm esses apps, use a MESMA chave: quem a guarda cadastra os quatro segredos abaixo, ou roda o
   `construir-apk.sh` com ela. Só crie uma chave nova se essa estiver perdida; nesse caso, todos reinstalam.
   Para criar uma chave nova (uma vez só),
   rode no seu computador, com `gh` logado como admin do repositório:
   `bash apps/android/scripts/criar-chave-release.sh`.
   O script gera a chave e senhas aleatórias em `~/CasaNova-chave-release`, cadastra os quatro segredos
   (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_SENHA`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_SENHA`) e já dispara o
   workflow do passo 3. Guarde essa pasta no cofre: sem ela não é possível atualizar os apps instalados.
3. Rode o workflow **APKs Android** com `publicar = SIM`. Ele assina os três apps com a mesma chave e confere que
   os certificados são iguais. Depois abre um PR com os APKs, os `.sha256` e o `manifesto-apks.json`.
4. Uma pessoa revisa e aceita o PR, e então faz o deploy do site. A página de downloads passa a oferecer os
   arquivos e mostra o SHA-256 e o certificado.

Build local, para conferir:

```bash
ANDROID_HOME=~/Android/Sdk ASSINATURA_TESTE=1 bash apps/android/scripts/construir-apk.sh campo-tablet resolve-tecnico
```

Um APK `_TESTE` não serve para distribuir.

## Testes

- `pnpm --filter @plataforma/apps-android test`: simulador, validações, GPS, fila e SHA-256.
- `pnpm --filter @plataforma/api test -- imobiliaria-app-campo`: rotas de agenda, sincronização e resumo.
- `pnpm exec playwright test --config playwright.app-campo.config.ts`: refaz o roteiro do relatório contra a
  API real (check-in com e sem permissão, captação, simulador, sem internet, sincronização, vistoria com foto e
  assinatura, gestor).

## Conferir o APK de release contra o que foi validado (O6)

A validação vale para o código testado. O APK de release do mesmo código tem outra assinatura, portanto outro
SHA-256 do arquivo, mas o **conteúdo** precisa ser idêntico. O `manifesto-apks.json` traz `conteudoSha256`, que é o
SHA-256 de todos os arquivos do pacote, sem a assinatura. Antes de distribuir:

```bash
python3 apps/android/scripts/conteudo-apk.py CasaNovaCampoTablet_v5.7.0_TESTE.apk CasaNovaCampoTablet_v5.7.0.apk
# IGUAIS: mesmo conteúdo (...); só a assinatura difere.
```

O build é reproduzível: duas compilações do mesmo commit dão o mesmo `conteudoSha256`. Tablets com a versão
`_TESTE` precisam desinstalá-la antes de instalar a de release, porque a assinatura é outra.

Dentro do app instalado, a casca acrescenta `CasaNovaApp/<pacote>/<versão>` ao user agent. A Área do Cliente usa
isso para não mostrar "Baixar APK" e "PWAs" dentro do próprio app.
