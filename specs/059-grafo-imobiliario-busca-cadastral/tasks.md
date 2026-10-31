# Tarefas

- [x] T001 Inventário de seleção cadastral e desenho do grafo; pesquisa de fontes públicas.
- [x] T002 Busca mínima por nome com RLS e compatibilidade de cadastros antigos; componente compartilhado.
- [x] T003 Crédito/Portal, análise, documentos/dossiês, ótica, construtora, oportunidades, proprietário e fiscal.
- [x] T004 Confirmação contratual explícita, validação do imóvel por empresa e consulta nominal auditada.
- [x] T005 Grafo imobiliário próprio com proveniência, valores distintos e ausência de nomes no grafo genérico.
- [x] T006 Homologação local, capturas fictícias e documentação; envio por PR sem merge próprio.

## Evidências de 30/10/2026

- `pnpm verificar`: 40/40 tarefas; arquitetura sem violações (886 módulos / 3.055 dependências) e licenças de 20 workspaces.
- `pnpm test:prd`: 138 casos executados no ensaio completo: 130 aprovados, quatro opcionais saltados e quatro falhas investigadas. Correção na troca do vínculo fiscal e no cenário de teste da resposta atrasada (a análise de crédito está desativada nesse runner; a busca foi exercitada no Portal, sem alterar a proteção).
- Revalidação das quatro jornadas afetadas: oito casos aprovados em computador/celular, com PostgreSQL real local, papel de runtime restrito e aplicação em modo de produção. Inclui também o grafo após a conferência de preço ausente.
- `pnpm e2e:dossie`: quatro casos aprovados — computador, Android, tablet Android e iPad/iOS.
- Biome: 35 arquivos conferidos. Knip obrigatório aprovado; cinco dicas já existentes de configuração.
- Capturas e saídas completas ficam na pasta privada de entrega, fora do Git. Só exemplos fictícios foram usados. Nenhum dado ou tráfego de produção foi alterado.

Nova validação remota é exigida no PR; não tratar a homologação local como autorização de merge ou deploy. As quatro jornadas opcionais permanecem sujeitas às suas configurações próprias.

Integração externa de transações municipais: pendente de fonte homologada. Pedido agregado preparado, não enviado. Não é pendência técnica resolvível com busca de CPF ou contorno de 403.
