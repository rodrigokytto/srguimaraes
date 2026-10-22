# Portal do cliente e operação financeira multibanco

Pedido em 21/10/2026: evoluir a plataforma com melhorias, novos desenvolvimentos e correções completas, pesquisa de concorrentes e GitHub, portal do cliente (boletos, pagamentos, extratos), múltiplos bancos e jornada de financiamento.

## Cenários e aceite

1. Cliente recebe código de ativação privado, define senha e entra em área própria. Acesso da equipe é separado. Convite vence, é de uso único; recuperação revoga sessões. Outro cliente, empresa ou tenant não vê seus dados.
2. Cliente acompanha contratos, cobranças em aberto, pagamentos confirmados, extrato exportável e solicitações de suporte. Abrir boleto ou enviar mensagem não confirma pagamento.
3. Equipe provisiona clientes, publica contratos/documentos e cobranças, atende chamados e concilia movimentações com referência externa. Ação financeira é auditada; recebimento duplicado não duplica saldo; cancelamento e estorno têm histórico.
4. Banco/provedor é identificado por conexão vinculada à empresa. Cadastro de conexão sem adaptador e credencial não aparece como serviço funcionando. Cobranças oficiais são disponibilizadas pelo provedor; plataforma não inventa linha digitável.
5. Financiamento permite comparar cenários com taxas informadas e acompanhar proposta. Simulação não representa oferta nem aprovação bancária. Resposta da instituição exige protocolo e evidência; nenhuma decisão é atribuída ao banco por uma pontuação da IA.
6. Pagamentos a terceiros têm solicitação e revisão independente; só são marcados executados com confirmação externa. Instrução incompleta permanece pendente.

## Casos de borda

Convites vencidos/reutilizados, login incorreto, senha trocada, usuário desativado, sessão revogada, acesso cruzado, valor inválido, duplicidade/conflito em confirmação, callback repetido, erro do provedor, documento indisponível, ausência de credenciais e banco temporário em produção.

## Requisitos

- Valores financeiros em centavos inteiros; datas civis no Brasil; totais separados por empresa e contrato.
- Persistência transacional por tenant e auditoria no schema próprio.
- Interface responsiva, estados de carregamento/erro/vazio, acesso por teclado.
- Credenciais somente no ambiente, fora das respostas, logs, documentos e repositório.
- Fontes públicas oficiais e licenças de código conferidas antes de incorporar dependências.

## Critérios de sucesso

Clientes de teste completam ativação, login, consulta, exportação e chamado. Testes demonstram bloqueio de acesso cruzado e confirmação idempotente. Recursos bancários não configurados exibem sua situação real. Nenhum mock é contado como homologação de banco.

## Dependências e limites externos

Ativar operações reais requer conta/convenio, credenciais e homologação por instituição. Aprovação e desembolso de financiamento dependem do banco/correspondente. Pesquisa cobre amostra explícita e expansível de mercado; não prova exaustividade de todos os concorrentes existentes.
