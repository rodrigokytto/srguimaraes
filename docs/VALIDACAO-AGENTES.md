# Validação da etapa de agentes e acesso — 21/10/2026

## Evidência executada

- `pnpm verificar`: passou; 203 testes, tipos de todos os pacotes, arquitetura sem violações e licenças em 13 workspaces.
- Compilação de site e API: passou.
- Motor: idempotência, isolamento de empresa, dois executores concorrentes, retomada de checkpoint, expiração de reserva, descarte de conclusão antiga, permissão revogada, aprovação, tentativas limitadas, resultado incerto e pausa/cancelamento.
- Persistência/RLS: teste PGlite com duas instâncias do motor sobre o mesmo banco; a segunda retoma no passo seguinte. Papel SQL restrito não lê nem insere registros de outro tenant.
- Login no artefato compilado: conta de consulta recebe 403 na gestão de usuários; após bloqueio, a sessão anterior recebe 401. Resolução do domínio para a conta canônica testada.
- Interface local: login com usuário; gestão de contas; consulta às fontes oficiais; fiscal sem credenciais; execução da sentinela dos dados concluída em três etapas.
- Resultado observado da sentinela no acervo de demonstração: 0 → 22 entidades, 0 → 21 relações, zero relações órfãs e procedência completa. Essa evidência usa dados demonstrativos e não representa métricas dos clientes.
- PDF de rascunho: gerado pelo módulo final com PDFKit, extraído e renderizado para inspeção. Multipágina também coberta por teste.

## Limites da evidência

Não foram emitidas notas, enviados WhatsApps, realizadas cobranças, configurados certificados ou importadas bases das outras empresas. Não houve teste do novo módulo com Postgres externo/Docker nesta estação; PGlite cobre transações/RLS e retomada. A integração de infraestrutura com Cloud SQL deve ser validada quando o provisionamento da frente paralela concluir.

A revisão Cloud Run de teste usa a tag `cerebro` sem receber o tráfego principal. Saúde e login individual foram conferidos na primeira publicação desta etapa. O ambiente principal permaneceu com 100% de tráfego na revisão anterior. A revisão de teste ainda sinaliza memória temporária; ativação persistente/agendada não é declarada concluída.

## Complemento da consolidação

main 0808cad (inclui o PR #3 de IA) e o commit 025e2a5 do PR #2 foram incorporados na branch sem reescrever commits. O teste de busca/detalhe que falhava no PR #2 dependia de acervo exportado não versionado. A configuração E2E agora prepara uma cópia temporária com 21 imóveis demonstrativos, sem alterar assets reais. Busca e navegação ao detalhe foram conferidas no navegador; a suíte automatizada remota será acompanhada no PR de consolidação.

O analista da diretoria tem testes de remoção de dados pessoais do contexto agregado, uma única chamada ao modelo, fonte identificada e ausência de efeitos executados. Sem modelo, o plano é recusado explicitamente. A IA real não foi acionada por esses testes; usam resposta de modelo simulada.
