# Tarefas

- [x] T001 Inventário de seleção cadastral e desenho do grafo; pesquisa de fontes públicas.
- [x] T002 Busca mínima por nome com RLS e compatibilidade de cadastros antigos; componente compartilhado.
- [x] T003 Crédito/Portal, análise, documentos/dossiês, ótica, construtora, oportunidades, proprietário e fiscal.
- [x] T004 Confirmação contratual explícita, validação do imóvel por empresa e consulta nominal auditada.
- [x] T005 Grafo imobiliário próprio com proveniência, valores distintos e ausência de nomes no grafo genérico.
- [x] T006 Homologação local, capturas fictícias e documentação; envio por PR sem merge próprio.

## Evidências de 30/10/2026

- `pnpm verificar`: 40/40 tarefas; arquitetura sem violações (886 módulos / 3.055 dependências) e licenças de 20 workspaces.
- `pnpm test:prd`: ensaio completo final, após as correções de segurança: **134 aprovados, quatro opcionais saltados, zero falhas**, com PostgreSQL real local, papel de runtime restrito e aplicação em modo de produção. As falhas intermediárias e suas correções estão documentadas nas saídas da entrega; nenhuma proteção foi desativada.
- Revalidação anterior das quatro jornadas afetadas: oito casos aprovados em computador/celular. `pnpm e2e:portal` com filtro da busca/grafo: seis aprovados no ambiente do Portal usado pelo CI.
- `pnpm e2e:dossie`: quatro casos aprovados novamente após a atualização das bibliotecas — computador, Android, tablet Android e iPad/iOS.
- Biome: 35 arquivos conferidos. Knip obrigatório aprovado; cinco dicas já existentes de configuração.
- Capturas e saídas completas ficam na pasta privada de entrega, fora do Git. Só exemplos fictícios foram usados. Nenhum dado ou tráfego de produção foi alterado.

Nova validação remota é exigida no PR; não tratar a homologação local como autorização de merge ou deploy. As quatro jornadas opcionais permanecem sujeitas às suas configurações próprias.

A revisão final também elimina o reaproveitamento do cliente anterior no controle de lembrete da receita ao limpar a seleção, inclusive quando veio de leitura por IA. Apenas a escolha explícita habilita esse controle; nenhum consentimento é registrado pela seleção.

Integração externa de transações municipais: pendente de fonte homologada. Pedido agregado preparado, não enviado. Não é pendência técnica resolvível com busca de CPF ou contorno de 403.
