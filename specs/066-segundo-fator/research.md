# Pesquisa de segundo fator

Decisão: TOTP padrão, mecanismo nativo estritamente limitado ao algoritmo e vetores oficiais, sem nova biblioteca. Justificativa: evita nova dependência; o cofre, serialização e sessões já existem. Alternativas: biblioteca pequena auditada posteriormente; passkeys como evolução contra phishing. A correção do algoritmo não certifica inscrição e recuperação.

Fontes primárias: [RFC 6238](https://datatracker.ietf.org/doc/html/rfc6238), [RFC 4226](https://www.rfc-editor.org/info/rfc4226/), [OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html). Consulta 01/11/2026 na pesquisa da etapa de planejamento.

Decisão: conter por conta e IP, consumir código e atualizar tentativas em transação confirmada. Justificativa: Map por processo não contém ataque distribuído nem concorrência entre réplicas; throw que desfaz contador é falha de proteção.

Decisão: segredo cifrado separado e finalidade vinculada ao contexto; recuperação aleatória só em hash. Justificativa: impedir projeção acidental e reutilização de ciphertext entre contas.

Decisão: inscrição opcional inicialmente, sem declarar acesso privilegiado universalmente protegido. Dependências de ativação real: titular inscrever autenticador e guardar códigos; operação ter chave estável, política de rotação e recuperação de identidade. Alertas externos de alteração ficam dependentes de canal homologado, não são prometidos por esta entrega.
