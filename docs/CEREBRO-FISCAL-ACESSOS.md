# Dados, fiscal e usuários — operação e integração

As telas ficam em `/plataforma/dados`, `/plataforma/fiscal`, `/plataforma/integracoes` e `/plataforma/usuarios`. O acesso inicial utiliza usuário `admin` e a senha já configurada em `IMOB_SENHA_PAINEL`; `IMOB_USUARIO_PAINEL` permite mudar o nome inicial. Não há senha de produção neste documento. Depois da primeira inicialização persistente, a senha da conta passa a ser administrada na plataforma; mudar a variável não sobrescreve usuários existentes.

## Persistência

Defina `GRUPO_REPOSITORIO=postgres` com `DATABASE_URL` já disponível no cofre. O servidor aplica migrations de dados, fiscal, integrações e acesso antes de abrir a porta. A imagem inclui as quatro pastas. Em desenvolvimento sem banco, os dados são temporários e as telas avisam. Não liberar confirmação de recibos nem transmissão fiscal em memória na produção.

## Usuários

Administrador gerencia equipe e documentos. Operação altera acervo/atendimento e importa dados, mas não confirma recibos. Financeiro pode gerenciar documentos; consulta apenas lê. Nenhum perfil recebe permissão de transmissão fiscal em produção automaticamente. Troca de senha, bloqueio ou alteração de perfil revoga a versão anterior das sessões. O último administrador ativo não pode ser bloqueado ou rebaixado. Senhas usam scrypt assíncrono, sal aleatório de 16 bytes e comparação em tempo constante; registros de auditoria não recebem senhas. Recuperação por e-mail, MFA, SSO e limitação distribuída de tentativas permanecem pendentes. A limitação atual de tentativas é por IP e por instância.

## NFS-e preparada, sem credenciais configuradas

O usuário confirmou que já possui provedor e A1, mas pediu para configurar depois. Não ler certificados nem inserir tokens nesta etapa. O contrato `ProvedorNfse` permite integrar o provedor efetivamente contratado. O adaptador Focus é uma opção, não uma contratação nem confirmação de que seja o provedor do cliente; ele cobre a API municipal `/v2/nfse`, não todos os padrões nacionais/municipais.

Para ativá-lo no futuro, fornecer pelo cofre `FOCUS_NFSE_TOKEN`, `FOCUS_TENANT_ID`, `FOCUS_EMPRESA_ID`, `FOCUS_CNPJ`; definir `FISCAL_AMBIENTE=homologacao`; validar parâmetros municipais com contador antes de marcar `FISCAL_PADRAO_MUNICIPAL_VALIDADO=1`. Produção requer autorização explícita posterior, `FISCAL_PRODUCAO_LIBERADA=1` e permissão `fiscal.nfse.producao` (não concedida automaticamente). Certificado e habilitação do emitente seguem o provedor contratado. Cancelamento fiscal, substituição, webhooks assinados, DANFSe/XML e homologação municipal real ainda não foram implementados; não confundir com cancelamento interno de recibo.

## Dados e integrações

A identidade do grafo inclui tenant, empresa, tipo, fonte e identificador externo. Não há fusão automática de pessoas entre negócios. A ontologia controla propriedades e relacionamentos; receitas oftalmológicas e propriedades de saúde são rejeitadas. As fontes das óticas/construtora seguem pendentes. Projeção atual usa somente os imóveis disponibilizados pelo módulo imobiliário. O grafo anterior de Claude em `/plataforma/grafo` é mantido; esta etapa acrescenta a camada de procedência/qualidade em `/dados`, sem substituir a visualização existente.

IBGE/BCB são consultas públicas somente leitura e só recebem status validado depois de resposta com estrutura conferida. O feed VRSync gerado não comprova publicação, aprovação pelo portal ou captação externa. WhatsApp, bancos e sistemas dos outros negócios não são apresentados como conectados.

## Verificação

Executar tipos, testes, arquitetura, licenças e builds; testes de RLS e persistência usam PGlite. A suíte existente de integração com Postgres real é separada e depende de infraestrutura Docker. Testes de NFS-e usam provedor simulado; nenhuma nota real foi transmitida. O PDF de rascunho de QA usa dados fictícios e não declara quitação.
