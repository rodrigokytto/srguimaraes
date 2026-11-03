# Plano
1. Testar e implementar caixa de saída no repositório fiscal existente, com reserva, preparação imutável e resultado incerto.
2. Expor serviço cadastral de pessoas por empresa; acrescentar migration idempotente e inicialização no catálogo.
3. Ampliar recibos/NFS-e com destinatário e enfileiramento transacional; obter arquivos oficiais via Focus com hosts restritos.
4. Ligar perfil e movimentos do portal por adaptadores públicos. Reconciliar periodicamente para recuperação após falhas entre módulos.
5. SMTP com emailjs (MIT), integração ao agendador autenticado e permissões.
6. Tela fiscal com cadastro, configurações, automação, PDFs adicionais e entregas.
7. Executar testes, tipos, arquitetura, licenças, build e fluxo local.

Sem nova fila externa: a serialização e transações do repositório fiscal já fornecem a base necessária. Evitar duplicar Redis/pg-boss neste primeiro fluxo. O transporte emailjs substitui a sugestão inicial Nodemailer porque a licença MIT está na lista explícita do projeto.
