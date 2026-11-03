# Conferência do parecer automático — 30/10/2026

O parecer consultivo do Vertex sobre `9c073ff` examinou 226 de 638 arquivos e relatou 25 hipóteses. O job aprovado significa execução concluída, não aprovação de segurança. A conferência abaixo distingue os achados verificados das alegações sem contexto; não declara auditoria completa de todos os fluxos.

| Achado | Conferência e decisão |
| --- | --- |
| Conta social com identificador igual em duas empresas | Confirmado por teste: a segunda autorização retirava a primeira conta da visão da empresa anterior. Novos identificadores incluem tenant e empresa. Identificador legado é preservado somente quando a mesma empresa já possui o registro; permissões e credenciais não são ampliadas. Testes cobrem colisão e reautorização legada. O isolamento por tenant já existia no repositório. |
| Anexos de crédito sem conferir tenant | Não confirmado: `escopoCredito` chama `escopo`, que valida sessão, tenant do site e chave do site antes de consultar o dossiê. A rota também confere permissão financeira, documentos, vínculo individual e empresa do anexo. |
| UUID não definido em Documentos | Falso positivo: a constante está declarada no início de `Documentos.tsx`. Tipos e jornadas com a central passaram. |
| Coleta de documentos chama CRM no site público | Falso positivo nesse arquivo: `coleta-documento.ts` usa `import type` e `Parameters` para o contrato. Isso não executa uma mutação; autorização das operações é verificada no servidor. |
| Links de CadastroInicial e DadosGrupo aceitam javascript | As entradas do servidor restringem os protocolos a HTTPS, recusam credenciais e limitam parâmetros. Ver `cadastro-inicial.ts` e `entidadeEntrada` em `grafo.ts`. Não foi reproduzida passagem de javascript por esses contratos. |
| Link de acompanhamento da construtora | A inteligência normaliza a URL por `linkPublico`, que aceita HTTPS sem credenciais. A triagem recebe os sinais normalizados. |
| Links do componente genérico de grafo | Os produtores do grafo usam os contratos de evidência ou rotas internas; o componente não fornece uma API pública de gravação. Endurecimento adicional no cliente pode ser considerado sem substituir a validação do servidor. |
| Rotas ausentes da tabela de menu | O menu possui fallback explícito `imobiliaria.ler`; a tabela controla visibilidade. O servidor continua verificando permissões de cada consulta e mutação. Não comprova acesso a dados sem autorização. |

Os demais apontamentos de desempenho, tratamento de entrada e ergonomia não foram usados para alterar restrições de fonte, permissões ou proteções. Em especial, a validação restritiva de URL de concorrentes é deliberada: parâmetros desconhecidos não são removidos para tentar coletar uma fonte recusada.

## Evidências

- Seis controles técnicos do commit publicado `9c073ff` aprovados, mais o revisor Vertex executado após disponibilizar o PR para revisão.
- `pnpm verificar` e `pnpm test:prd` com PostgreSQL real; jornadas de dossiê em quatro perfis.
- Teste red de conta social: depois da autorização da segunda empresa, a lista da primeira ficava vazia. Após a correção, ambas preservam contas com IDs distintos; a conexão legada mantém sua regra selecionada.
- Sem publicação de teste nas redes, compra ou mensagem real. Os testes usam provedores simulados e credenciais fictícias.

## Complemento da consolidação 6f138fe

O novo parecer examinou 215 de 695 arquivos; seu sucesso registra execução, não aprovação de todas as hipóteses. Dois comportamentos de leitura antecipada foram reproduzidos e corrigidos antes da promoção final:

- O bloco binário de vídeo chegava a `preParsing` sem sessão ou permissão. A rota PUT agora confere sessão, permissão, empresa, autoria e validade do envio em `onRequest`, antes de ler o bloco; mantém a reconferência no handler. O teste falhou antes (duas leituras indevidas) e passou depois, cobrindo também outro usuário e outro tenant. A publicação pública de vídeo continua limitada a anúncio visível.
- A cota compartilhada GET/POST da verificação de assinatura era aplicada ao POST após ler o PDF. O teste consumiu as 60 consultas por GET e comprovou que o POST seguinte ainda chegava à leitura. Agora o POST aplica a mesma cota em `onRequest`, retorna 429 sem ler outro corpo e mantém `no-store`. Não se aumentou o limite nem se exigiu login na conferência pública.

Nove testes direcionados de mídia e assinatura passaram. Isso comprova a ordem das verificações, não um ensaio de ataque de carga.

As alegações de UUID ausente e função `agir` ausente não correspondem ao código: `Documentos.tsx` declara UUID e `ProspeccaoEmpresas.tsx` chama `executar`. As rotas administrativas do App são filhas de `/plataforma`, cuja moldura faz o controle de sessão; dados continuam protegidos no servidor. A ausência de um item na tabela de visibilidade não remove a autorização dos procedimentos. O botão de aplicar o modelo Casa Nova usa dados institucionais públicos do modelo fornecido e exige revisão; não lê cadastro privado de outro tenant. A recomendação de eliminar textos sobre saúde foi rejeitada: esses textos proíbem coleta/inferência de dados de saúde, não autorizam seu uso.

A cota de renderização do Estúdio é aplicada na transação do tenant e limita concorrência e orçamento compartilhado; não retorna projetos de outras empresas. Alterar essa política para multiplicar o orçamento por marca exige decisão própria, não é uma correção de vazamento demonstrado. As demais sugestões consultivas de ergonomia e desempenho não equivalem a falha reproduzida nem substituem testes de autorização. Este complemento não declara auditoria integral de todos os arquivos da plataforma.
