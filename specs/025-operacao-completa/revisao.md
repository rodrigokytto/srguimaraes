# Revisão consultiva da consolidação

O diff `f3f99e3..f79dd0e` foi examinado em sete lotes pelo Vertex/Gemini 3.5 Flash no projeto autorizado.
Cada lote respeitou o limite de arquivos e 160 KB do preparador existente; segredos e arquivos sem patch foram omitidos.
O fluxo automático do GitHub recusou o conjunto por exceder 100 arquivos. O limite não foi aumentado.

Dos nove apontamentos, um defeito de desempenho foi confirmado: `identidade` percorria todas as pessoas e
resolvia cada uma individualmente. A correção consulta apenas os vínculos de fusão relevantes, em lotes de
até 500 e no máximo 20 níveis, preservando tenant e anonimização. O teste reproduziu a leitura irrestrita
antes da correção e verifica aliases em cadeia, consulta limitada, outro tenant e pessoa anonimizada.

Os demais apontamentos não comprovaram defeito:

- Contratos e vínculo por IDs: `escopo` valida sessão, site e tenant; o serviço valida empresa e pessoa canônica. Testes recusam outra pessoa/empresa/tenant e acesso sem permissão financeira.
- RLS em consultas SQL: todas passam por `comTenant`; migrations forçam RLS e o runtime recusa SUPERUSER/BYPASSRLS. Não existe operação normal que desative essa proteção.
- RLS de `contato_reserva`: está explicitamente em `crm/0003_operacao_comercial.sql`, examinado em outro lote.
- Aliases vazios: a identidade retorna ao menos a pessoa canônica; além disso, a versão instalada do Drizzle converte `inArray([])` em `false`, sem lançar a exceção alegada.
- Segredo de proprietário: a assinatura tem domínio `proprietario:` e formato próprio, distinto do token da equipe. Nenhuma chave é entregue ao proprietário. Segredo dedicado continua disponível por configuração.
- Identificadores fixos de projeto/conta no roteiro: não são credenciais; restringem a publicação ao destino autorizado e não concedem IAM.

A revisão é consultiva e não substitui testes ou aprovação. Não houve execução de código do diff pelo modelo.
