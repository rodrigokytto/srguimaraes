# Cérebro do grupo, documentos e contas individuais

## Pedido e limites confirmados

Integrar os portais à gestão; reaproveitar soluções públicas permissivas; preparar dados dos negócios do cliente com grafo consistente; priorizar NFS-e imobiliária e recibos. As bases das óticas e da construtora serão conectadas depois. O provedor fiscal e o certificado já existem, mas o usuário determinou que não sejam configurados agora. Acrescentar usuário ao login antes baseado só em senha.

## Entrega desta etapa

- Módulo de dados: ontologia grupo-v1; identidade por origem/empresa; importação idempotente; validação de relações, procedência, tempo e confiança; quarentena sem payload privado; consulta limitada e exportação JSON-LD/PROV-O.
- Projeção manual do acervo via serviço da imobiliária. Nenhuma base fictícia de ótica ou construtora.
- Recibos: rascunho, confirmação com declaração de pagamento, sequência anual, PDF, cancelamento sem apagar histórico. Confirmação em produção depende de Postgres. Hash de integridade não equivale a assinatura digital.
- NFS-e: rascunho com parâmetros explícitos do contador; interface de provedor; adaptador municipal opcional Focus; consulta por referência; estado incerto impede reenvio automático. Homologação padrão; sem configuração ou envio real nesta entrega.
- Integrações: situação verificável; IBGE e Banco Central em endpoints públicos fixos; demais conectores mostram requisitos pendentes. Nenhum status de conexão inferido apenas da presença de código.
- Contas: login individual, administrador/operação/financeiro/consulta, hash scrypt com sal, bloqueio, alteração de senha, revogação de sessão por versão, auditoria sem senha, proteção do último administrador. Conta inicial deriva da credencial já configurada no servidor, sem senha de produção no código.

## Critérios de aceite

1. Nenhuma leitura ou edição atravessa tenant/empresa autorizada.
2. Recibos concorrentes não repetem número; documentos cancelados continuam disponíveis.
3. Credencial fiscal de uma empresa não pode transmitir documento de outra.
4. Timeout não é interpretado como emissão autorizada.
5. Usuário bloqueado perde acesso com o token anterior; consulta não grava e operação não confirma recibos.
6. Dados de saúde não entram no grafo.
7. Migrations acompanham o artefato de publicação; banco e memória são identificados nas telas.
8. O site público mantém as rotas e recursos existentes de Claude.

## Fora desta etapa

Importação das bases ainda não fornecidas; configuração do provedor/certificado; emissão fiscal real; conciliação bancária; envio WhatsApp; SSO/MFA/convites por e-mail e recuperação automática de senha. As contas são locais da plataforma e podem ser substituídas por um provedor de identidade posteriormente.
