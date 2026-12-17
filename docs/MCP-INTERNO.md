# Servidor MCP interno

A API expõe as ferramentas de agente declaradas pelos módulos (as mesmas de `GET /agentes/ferramentas`) por um
endpoint MCP, para a equipe usar no Claude Desktop ou no Claude Code com o próprio login. Código:
`apps/api/src/mcp-interno.ts`; testes: `apps/api/src/mcp-interno.test.ts`.

## Como funciona

- **Endpoint:** `POST /mcp`, transporte Streamable HTTP sem sessão de transporte (cada pedido é independente e a
  resposta vem em JSON). `GET` e `DELETE` respondem 405.
- **Login:** o mesmo token da plataforma (`Authorization: Bearer <token>`), validado como no painel (usuário ativo,
  versão do usuário). Sem token ou token vencido: **401**.
- **Permissão:** a lista (`tools/list`) só traz as ferramentas cuja permissão o seu perfil tem. Chamar uma ferramenta
  sem a permissão dela: **403**, e nada é executado.
- **Empresa:** a ferramenta roda com o tenant do seu login. Argumento `site` ou `empresaId` de outra empresa é recusado.
- **Fonte paga fica fora.** Ferramenta marcada `fontePaga` (birô, SERPRO, Direct Data etc.) não aparece nem executa.
  A Consulta CPF paga continua só na tela, por pessoa, com consentimento. A ferramenta `credito_diligencia_dossie` só
  mostra o que já foi consultado e o que falta, sem consultar nada.
- **Somente leitura por padrão.** Ferramenta com efeito colateral (enviar WhatsApp, registrar interesse, propor
  aprendizado…) só aparece com `MCP_INTERNO_ESCRITA=ligado`.
- **Moderação:** com a guarda configurada (`IA_GUARDA_URL`, a mesma das rotas moderadas do copiloto), o texto dos
  argumentos (entrada) e o resultado (saída) passam por ela. Qualquer decisão diferente de "seguir" barra a chamada.
  Sem guarda, segue sem moderação, como o cérebro já faz.
- **Trilha:** cada chamada vira linha em `core.auditoria` (evento `agente.acao.executada`) com ator
  `mcp:<usuário>`, ferramenta, empresa e resultado (`ok`, `erro`, `entrada_invalida`, `negado_permissao`,
  `negado_empresa`, `barrado_moderacao`). Os argumentos **não** vão para a trilha nem para o log.
- Tempo limite de 25 s por ferramenta; resultado cortado em 20 mil caracteres.

## Ligar na API

| Variável | Valor | Efeito |
| --- | --- | --- |
| `MCP_INTERNO` | `ligado` | registra `POST /mcp` (sem ela, a rota não existe: 404) |
| `MCP_INTERNO_ESCRITA` | `ligado` | inclui ferramentas com efeito colateral (padrão: fora) |

## Ligar um cliente MCP

1. **Pegue o seu token** (vale 30 dias; trocar a senha ou bloquear o usuário invalida):

   ```bash
   curl -s https://<endereço-da-api>/painel/entrar \
     -H 'content-type: application/json' \
     -d '{"site":"guimaraes","usuario":"<seu-usuario>","senha":"<sua-senha>","codigo":"<código-2FA-se-tiver>"}' \
     | jq -r .token
   ```

   Guarde o token como segredo (gerenciador de senhas ou variável de ambiente). Não cole em chat, issue nem commit.

2. **Claude Code:**

   ```bash
   claude mcp add --transport http plataforma https://<endereço-da-api>/mcp \
     --header "Authorization: Bearer $PLATAFORMA_TOKEN"
   ```

3. **Claude Desktop** (servidor remoto com cabeçalho, pela ponte `mcp-remote`), em `claude_desktop_config.json`:

   ```json
   {
     "mcpServers": {
       "plataforma": {
         "command": "npx",
         "args": ["mcp-remote", "https://<endereço-da-api>/mcp", "--header", "Authorization:${PLATAFORMA_AUTH}"],
         "env": { "PLATAFORMA_AUTH": "Bearer <seu-token>" }
       }
     }
   }
   ```

4. Peça ao cliente para listar as ferramentas: aparecem só as do seu perfil.

## Limites

- O token é o do painel (30 dias). Não há token exclusivo do MCP nem escopo reduzido; quem precisa de menos acesso usa
  um usuário com perfil menor.
- Sem fluxo OAuth do MCP: o cliente precisa do cabeçalho `Authorization`.
- Sem notificações nem streaming (servidor sem sessão de transporte).
