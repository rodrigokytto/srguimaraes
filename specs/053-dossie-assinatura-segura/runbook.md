# Runbook revisado: dossiê, assinatura e certificado

## Fonte e preservação

Trabalhar na branch `codex/dossie-assinatura-validacao-20261029`, da cópia isolada
`/private/tmp/imob-meta-prd-20261028`. A base b21000576a6907aabc90fa837263d0fab2ebf607
preserva Estúdio, dossiê e a entrega anterior de câmera/GPS. O complemento 0d13491 foi
incorporado com autoria preservada. Não copiar alterações não commitadas de outras frentes.
O arquivo original `prompt-codex-dossie-assinatura.md` não foi localizado nas pastas consultadas;
este roteiro registra o pedido apresentado pelo responsável e as correções verificadas.

## Antes da publicação

1. Conferir novamente o tráfego e confirmar que continua existindo um único publicador.
2. Registrar revisão anterior e digest. A referência inicial é
   `guimaraes-teste-estudio-f4ff3f4`; não presumir que continua atual sem consultar.
3. Executar `pnpm verificar`, `pnpm test:prd`, CI remoto, jornadas autenticadas e dispositivos.
4. Criar e conferir backup novo da mesma instância `guimaraes-pg`. Não alterar migrations aplicadas.
5. Criar segredos independentes para assinatura e certificado, aleatórios, com 32 bytes ou mais.
   Nenhuma senha, chave ou arquivo privado deve entrar em Git, terminal com eco ou relatórios.
6. Vincular referências versionadas aos nomes `ASSINATURA_PIMENTA`, `ASSINATURA_CHAVE_ID`,
   `CERTIFICADO_SEGREDO` e `CERTIFICADO_CHAVE_ID`, preservando a leitura do legado.
   O segredo do painel continua servindo apenas para verificar dados antigos, não para novas gravações.
7. Não vincular `guimaraes-cert-p12` e `guimaraes-cert-senha`: foram relatados como vazio/exemplo.
   Antes de desativar qualquer versão, conferir suas referências e registrar a ação.
8. Criar imagem imutável e candidata sem tráfego. Não promover a antiga b2100057:
   ela antecede as correções de segurança desta branch.

## Homologação

- Login normal da equipe na candidata; conferir computador, celular, tablet iOS e Android.
  Emulação não comprova funcionamento da câmera/GPS em hardware real: registrar essa limitação.
- Somente com autorização para registros fictícios: criar dossiê de teste, importar PDF/imagem
  fictícios com GPS, confirmar trecho/página e sugestões sem sobrescrever campos preenchidos.
- GPS negado/antigo, PDF danificado, senha errada do PFX e usuário sem administração devem falhar.
- Certificado autoassinado com nome “ICP-Brasil” deve ser recusado em produção.
- Não enviar e-CNPJ real ao ambiente de teste. O titular envia na tela após configuração do cofre.
- Arquivo externo para assinatura exige revisão aprovada e antivírus limpo. Sem ClamAV real,
  não anunciar essa parte como operacional; não simular aprovação em produção.
- Envio de código só aparece como concluído após confirmação do SMTP. Falha não pode deixar código ativo.
- CPF errado limita tentativas; renovar link invalida código anterior; cancelamento/expiração bloqueiam PDF.
- Falha ao gerar PDF mantém finalização pendente; a retomada não duplica consentimento nem evento final.
- Arquivar/cancelar os registros fictícios e registrar somente identificadores e resultados sem dados pessoais.

## Certificado e uso real

Documentos → Certificado ICP. Administrador envia PFX/P12 e senha pela tela HTTPS; leitores veem apenas
metadados. O cofre recusa escrita sem chave própria. A situação distingue registro de disponibilidade real.
A cadeia é conferida criptograficamente contra raízes documentais fixadas do ITI; raízes novas exigem
atualização revisada. Consulta de revogação e conferência externa no ITI continuam necessárias.
O certificado da empresa não equivale a certificado pessoal de cada participante do aceite.
Conferir o primeiro PDF real em https://validar.iti.gov.br/ e guardar o relatório da validação.
Não declarar aprovação pelo ITI sem o resultado efetivo.

## Promoção e reversão

Após todas as verificações, promover o digest exato da candidata mediante controle de concorrência por etag,
preservando as demais configurações e tags. Conferir o domínio principal autenticado e rotas públicas.
Registrar revisão, digest, commit, backup, relatório e revisão de reversão no manifesto. A reversão muda
somente o tráfego para a revisão registrada, sem restaurar banco automaticamente e sem remover chaves
necessárias aos dados já cifrados. Abrir PR completo para revisão; não aprovar nem mesclar o próprio PR.

## Pendências que não podem ser declaradas concluídas

Certificado real e validação externa, SMTP real, antivírus real, decisão de retenção de 180 dias,
homologação com hardware e publicação final dependem de evidência própria. A ponte CRM/dossiê está implementada e homologada localmente.


## Atualização de coordenação e evidências

Em 29/10/2026 às 14h31 foi criada, por outra frente, a candidata sem tráfego
`guimaraes-teste-estudio-auto-60197d33`, digest `sha256:4016b44c17a1cfaf0b4810c3f7c95695239fa3f4b56b6d3a8cd5089015758e29`.
Seu commit 60197d33708f589fba910ea17758051793ed64c0 foi unido nesta branch, sem alterar a cópia de origem.
O tráfego continuava 100% em `guimaraes-teste-estudio-f4ff3f4`. Reconfirmar o único publicador
antes de criar/promover outra revisão. Não ativar contas ou publicações comerciais nesta homologação.

A imagem agora instala OpenSSL e preserva sua licença. Node-forge, signer-p12 e seus tipos saíram do lockfile.
O teste criptográfico confere CMS/CAdES detached, signingCertificateV2, cobertura e falha após adulteração.
As raízes públicas atuais vêm do repositório oficial do ITI; o upload não precisa trazer a raiz já distribuída.
A alternativa de certificado do servidor passa o tenant à função de resolução; não usar o certificado de um
site para outro tenant. Metadados antigos não significam que o certificado esteja utilizável.

A rotação futura configura `ASSINATURA_CHAVES_ANTERIORES` / `CERTIFICADO_CHAVES_ANTERIORES` por segredo JSON
versionado; valores são chaves privadas do cofre e não entram no Git. Para dados sem identificador antigo,
`ASSINATURA_SEGREDO_LEGADO` e `CERTIFICADO_SEGREDO_LEGADO` preservam a referência histórica do painel.
Não remover essas referências antes de revalidar os dados legados. Mapas inválidos falham sem expor valores.

No Cérebro, conferir a rota `leitura_documentos`, o mesmo modelo/destino do leitor e a tabela de preços.
Conteúdo e extração não entram nos rastros: somente metadados de uso/custo. Conferir uma chamada fictícia
autorizada e confirmar seu custo e escopo por empresa antes de declarar IA operacional em produção.
