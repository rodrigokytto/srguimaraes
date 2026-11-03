# Proteção em duas etapas da conta individual

Em Usuários e permissões, abra Proteção em duas etapas. Confirme sua senha atual, adicione a chave no aplicativo autenticador compatível e informe os seis dígitos apresentados. A proteção só fica ativa após a confirmação.

Guarde os dez códigos de recuperação em local seguro, separado do aparelho. Eles aparecem apenas na confirmação e funcionam uma vez, junto com a senha. Não envie chave, senha ou códigos ao atendimento. A tela não os grava no armazenamento do navegador.

Nos próximos acessos, abra Usar proteção em duas etapas na tela de entrada. Use o código do autenticador ou um código de recuperação ainda não utilizado. Se acabou de confirmar a inscrição e encerrou a sessão, aguarde o próximo código temporal: um código já aceito não é aceito novamente.

## Perda de aparelho e troca de autenticador

Entre com senha e um código de recuperação. Para trocar o autenticador, desative a proteção com senha e outro fator válido e faça nova configuração. Sem aparelho e sem códigos, será necessária conferência de identidade e atuação autorizada de suporte; esta entrega não cria desbloqueio administrativo automático.

Ativar ou desativar encerra sessões anteriores por versão. Trocar a senha não remove o segundo fator. Administradores não recebem acesso aos segredos dos demais usuários. Nesta parcela, inscrição é individual e voluntária; a disponibilidade da tela não significa que todos os acessos privilegiados estejam protegidos.

## Contenção e indisponibilidade

Oito senhas erradas bloqueiam temporariamente a conta por quinze minutos. Cinco fatores inválidos ou provas de senha inválidas na configuração também geram bloqueio temporário. As contagens persistem e não são reiniciadas por troca de IP ou processo. A proteção por rede continua como camada adicional.

Sem cofre ou persistência apropriada, o serviço não permite configurar a proteção. Contas com fator ativo falham fechado se o cofre estiver indisponível. TOTP não é resistente a phishing em tempo real; não transfira códigos a terceiros.

## Operação e reversão

PAINEL_SEGREDO precisa permanecer estável no cofre do serviço. O fator é cifrado com finalidade vinculada ao tenant, site e usuário. Rotacionar esse segredo com fatores ativos exige plano de recifragem/recuperação e backup compatível; não é uma operação automática desta entrega. Nunca apagar fatores para contornar erro de configuração.

Depois da primeira inscrição, a reversão deve usar imagem com suporte completo ao MFA ou bloqueio conservador de contas protegidas. A revisão de retorno precisa conservar também o arquivamento de documentos do portal entregue em DD3. Consulte RETORNO-SEGURO-MFA.md na revisão de contingência e os recibos de publicação antes de alterar tráfego.

Isso também vale para os endereços de revisões antigas: uma tag pública que aponte para código sem MFA pode continuar autenticando apenas por senha no mesmo banco. Antes de oferecer inscrição, o operador precisa preparar e validar a contingência, retirar roteamentos incompatíveis e conferir as dependências dos agendadores. Conservar imagens e histórico não exige manter esses endereços públicos. Não restaurar tags legadas depois que houver fatores ativos. A condição precisa ser conferida novamente em cada publicação; promover apenas o domínio principal não elimina esse caminho.

/saude.protecoesLogin informa compatibilidade do código com esse estado persistido, sem expor inscrições ou códigos. Estado pessoal retorna apenas disponibilidade, ativação e quantidade de recuperações restantes. Auditoria registra ação e ator, sem chave, senha, código ou conteúdo documental.

## Homologação

Testes usam contas e chaves fictícias em banco temporário. A jornada cobre configuração, acesso, recuperação descartável, concorrência e desativação, incluindo cinco formatos de navegador. Inscrição real é feita pelo titular. Teste de câmera, suspensão e armazenamento em aparelho físico pertence à homologação do PWA e não é certificado pela simulação de formato.
