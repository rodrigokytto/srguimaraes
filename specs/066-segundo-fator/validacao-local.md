# Validação local de segundo fator

Base publicada DD3 do portal/confiabilidade preservada por ancestralidade. A implementação inicial foi validada sobre81ce7ea9 e incorporada sem conflitos ao DD3. Os resultados do SHA integrado são registrados no recibo externo da entrega antes da publicação.

- Vetores RFC6238 e HOTP, replay, janela temporal, senha e fator, recuperação concorrente e bloqueio entre instâncias passaram nos testes de serviço.
- PostgreSQL temporário: 15 testes API e 2 CRM; caso MFA usa duas conexões runtime restritas. Consumo de TOTP e recuperação aceita no máximo uma requisição; bloqueio de senha primária é persistente por conta.
- Jornada compilada ampla: 154 passaram, 10 não aplicáveis no runner; houve reexecução das 6 jornadas MFA/fiscal afetadas após as correções finais de autenticação.
- Computador, Android, tablet Android, iPad/WebKit e iPhone/WebKit: cinco jornadas completas passaram, incluindo configuração, revogação, acesso com recuperação, recusa do código reutilizado e desativação. Não certifica aparelhos físicos.
- Revisão identificou parameter property incompatível com strip-types; reprodução falhou antes e importação nativa passou depois da correção.
- Falha de campo de recuperação foi reproduzida; rótulo explícito corrigido. Em memória, conta e fator agora compartilham o mesmo repositório; o cenário antes falhou no login e passou após a composição correta.
- Qualidade: verificar completo, arquitetura e licenças passaram; nova verificação será registrada no SHA integrado. Knip obrigatório foi aprovado, com avisos antigos de configuração preservados.
- Cofre indisponível: alteração pessoal retorna indisponibilidade sem consumir código ou contar falha de credencial. Login protegido falha fechado.

Pendentes: aceite final integrado, CI/revisão e candidata da fonte exata, retorno compatível com MFA e arquivamento, conferência em produção e inscrição pessoal dos titulares. Nenhum fator de conta real foi criado por esta entrega. MFA voluntário disponível não equivale a todos os administradores já protegidos.
