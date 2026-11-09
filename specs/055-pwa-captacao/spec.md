# PWA de captação

Aplicativo instalável para iPad/iPhone e Android com ícones, início em captação, orientação de instalação por plataforma, indicação de rede e atualização sem recarregamento forçado de formulários.

Offline: página própria, pré-carregada, permite desbloquear e editar rascunhos preparados online. Rascunhos de cadastro/ficha cifrados por senha independente (PBKDF2/AES-GCM), limitados a 10 e 24 horas, sem documentos, banco, consentimentos ou token. Vinculados ao usuário e contexto da ficha; recuperação exige mesmo usuário e versão. Sem gravação automática no servidor, sincronização oculta ou aprovação documental. Usuário pode apagar todos os rascunhos. Caches contêm exclusivamente arquivos estáticos conhecidos da construção, nunca API/CRM/anexos.

Aceite: Chromium Android e WebKit iPhone/iPad retrato/paisagem; manifesto e ícones reais; offline/reabertura/edição/recuperação, senha incorreta, expiração, cache privado ausente; câmera/GPS e OCR preservados. Aparelhos físicos exigem validação em campo, sem alegar certificação.

## Extensão de digitalização em campo

Consulte [Digitalização e conferência no PWA](digitalizacao-campo.md) para a cobertura das fichas, a preparação do leitor offline e a conferência seletiva. A cópia protegida guarda os campos aplicados. Os originais e o texto bruto da leitura permanecem na memória da tela até sair ou descartar a leitura.
