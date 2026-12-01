# App de campo do tablet (Casa Nova Campo v5.4) e Resolve Técnico v3.0

Guia de instalação e de publicação. Substitui o manual V4 e o pacote "v5.3 Elite", reprovados no relatório de
testes de 01/12/2026.

## O que é

Um app só para o trabalho de campo da imobiliária (corretor, gestor e vistoria), com o mesmo código em dois
lugares:

- no APK `br.com.kytto.casanova.campo`, que funciona sem internet;
- na web, em `https://casanova.kytto.com.br/app-campo/`, para quem ainda não instalou o APK.

O código fica em `apps/android/campo-tablet/www`. O Resolve Técnico (`br.com.kytto.resolve.tecnico`) é a mesma
casca Android abrindo a tela real `/resolve/tecnico`, que precisa de internet.

| Função | Como funciona |
| --- | --- |
| Entrar | Usuário e senha da plataforma. O perfil (corretor, gestor…) vem do cadastro; a troca de perfil passa pelo servidor. |
| Rota e visitas | Visitas com `visita_agendada` do corretor (o gestor vê as da equipe), guardadas para uso offline. |
| Check-in | Lê o GPS do aparelho e grava latitude, longitude, precisão e hora. Sem permissão ou sem sinal, não grava e diz o motivo. |
| Captação, cliente, vistoria | Gravados no tablet (IndexedDB, área privada do app). Fechar o app não perde nada. Captação exige a autorização do proprietário; cliente exige o consentimento de contato. |
| Sincronização | Envia os pendentes para `POST /api/imobiliaria/app-campo/sincronizar`. Cada registro leva SHA-256; reenvio não duplica. O selo de conexão testa a plataforma de verdade. |
| Simulador | SAC e PRICE com a taxa e a entrada digitadas. Entrada zero é zero (com aviso). O app não tem taxa fixa. |
| Equipe | Só para gestor: quantos registros de cada tipo chegaram na semana. |

## Instalar no tablet

1. Desinstale os apps antigos: Casa Nova Campo Tablet, Corretor & Gestor v4.0, Corretor v3.2, a versão
   "v5.3 Elite" e o Resolve Técnico 2.5. Eles usam outra assinatura e não atualizam para a versão nova.
   Antes, sincronize o que houver: os apps antigos não enviavam nada, então confira se algo precisa ser redigitado.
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
2. A chave de release fica só com a empresa e nos segredos do GitHub; nunca no repositório. Para criar (uma vez só),
   rode no seu computador, com `gh` logado como admin do repositório:
   `bash apps/android/scripts/criar-chave-release.sh`.
   O script gera a chave e senhas aleatórias em `~/CasaNova-chave-release`, cadastra os quatro segredos
   (`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_SENHA`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_SENHA`) e já dispara o
   workflow do passo 3. Guarde essa pasta no cofre: sem ela não é possível atualizar os apps instalados.
3. Rode o workflow **APKs Android** com `publicar = SIM`. Ele assina os dois apps com a mesma chave e confere que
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
