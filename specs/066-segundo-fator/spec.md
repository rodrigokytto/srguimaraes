# Autenticação em duas etapas e recuperação de acesso

Branch: codex/onda-0-segundo-fator-20261101. Criado em 01/11/2026. Estado: especificado para implementação. Solicitação: executar a onda 0 de confiabilidade, preservando as jornadas publicadas e sem bloquear contas existentes.

## Cenários de usuário e testes

### US1 Proteger a própria conta com confirmação P1

A pessoa conectada confirma sua senha atual, registra uma chave no autenticador e informa o código apresentado. Só após confirmação a proteção fica ativa. Ela recebe códigos de recuperação uma única vez e sabe que deve guardá-los fora do aplicativo.

Teste independente: ativar em uma conta de teste, sair e conferir que senha sozinha não permite entrar, enquanto senha e segundo fator válido permitem. Conta ainda não ativada mantém acesso anterior.

Cenários: senha incorreta não inicia registro; registro expirado não ativa; código incorreto não ativa; ativação confirmada invalida sessões anteriores; chave de preparação não retorna em consultas posteriores.

### US2 Entrar com proteção e conter tentativas P1

A pessoa informa usuário, senha e código do autenticador ou de recuperação. Código temporal já utilizado e código de recuperação consumido não podem ser reutilizados. O erro de acesso não revela se o usuário existe ou tem proteção.

Teste independente: código correto funciona uma vez; tentativa simultânea com o mesmo fator concede no máximo um acesso. Repetições inválidas são limitadas também por conta, não apenas pela rede.

### US3 Recuperar e trocar a proteção P1

Quem perdeu o autenticador entra com um código de recuperação, pode revisar a situação e desativar a proteção com senha e um segundo fator válido. Pode então registrar outro dispositivo. Um gestor não recebe acesso aos segredos de outra conta.

Teste independente: código de recuperação antigo deixa de funcionar após uso/desativação; usuário de outro site, tenant ou conta não consulta nem altera o fator. Troca de senha ou desativação de conta mantém a revogação das sessões existentes.

### Casos de borda

Relógio ligeiramente adiantado/atrasado; código vencido; solicitações concorrentes; cadastro interrompido; chave de proteção do serviço indisponível; usuário desativado durante configuração; versões antigas do aplicativo; perda de todos os fatores; troca da chave do serviço. Não haverá desbloqueio automático sem comprovação de identidade.

## Requisitos

- FR01 Preservar entrada de contas sem proteção; ativação individual explícita nesta entrega, sem imposição global automática.
- FR02 Exigir senha atual ao preparar e ao desativar proteção; confirmação de código antes de ativar.
- FR03 Aceitar códigos temporais de seis dígitos, com tolerância restrita de relógio e bloqueio de reutilização.
- FR04 Oferecer dez códigos de recuperação aleatórios, de uso único, mostrados apenas na confirmação.
- FR05 Guardar segredo protegido e códigos de recuperação irreversíveis; não expor em listagem, log, URL de navegação, auditoria ou mensagens de erro.
- FR06 Isolar por tenant, site e usuário, com verificação no servidor, inclusive em concorrência.
- FR07 Revogar sessões anteriores ao ativar/desativar; renovar apenas a sessão que concluiu a confirmação autorizada.
- FR08 Limitar tentativas por conta e rede; registrar eventos sem senha, chave, código ou conteúdo pessoal.
- FR09 Permitir digitação/cópia da chave de preparação, sem depender de QR externo; interface acessível e sem carregar terceiro.
- FR10 Falhar fechado quando a proteção estiver ativa e o cofre indisponível; não bloquear contas sem fator já cadastrado por indisponibilidade do recurso de cadastro.
- FR11 Informar quantos códigos de recuperação restam, sem devolvê-los novamente.
- FR12 Não declarar recuperação administrativa sem um procedimento de identidade e autorização próprio.

### Entidades

Conta individual existente; preparação de fator com validade; fator confirmado; códigos de recuperação consumíveis; tentativas e período de bloqueio; versão da sessão e evento de auditoria.

## Critérios de sucesso

- SC01 Todos os casos de entrada da conta não ativada continuam funcionando nos testes de regressão.
- SC02 Nenhum acesso é concedido com senha sozinha quando o fator está ativo nos cenários homologados.
- SC03 Duas solicitações concorrentes com o mesmo código concedem no máximo um acesso.
- SC04 Nenhum segredo aparece em consultas de estado, listagens ou eventos auditados nos testes.
- SC05 Configuração, entrada, recuperação e desativação funcionam em computador e formatos móveis com teclado e foco visível.

## Premissas

Registro é voluntário e individual inicialmente. O usuário usa aplicativo autenticador compatível e guarda os códigos. Produção requer chave estável no cofre e persistência; não haverá provedor externo pago ou alteração de dados de contas reais durante testes. Cadastro em dispositivo pessoal e custódia dos códigos são ações do titular; a disponibilidade do recurso não comprova que todas as contas ativaram MFA.
