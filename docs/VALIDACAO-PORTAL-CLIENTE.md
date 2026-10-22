# Validação do portal do cliente — 21/10/2026

## Entregue no código

Portal `/cliente`, gestão `/plataforma/portal-clientes`, autenticação própria com recuperação e revogação, contratos, documentos PDF privados de até 2 MB, cobranças e repasses, liquidação parcial/integral, estorno, extrato CSV, chamados com respostas, comparação de financiamento e acompanhamento da proposta. Contas a pagar têm revisão independente e registro de execução externa.

Schema próprio `portal`, migration incluída na imagem, produção bloqueada sem persistência e permissões separadas para administração e financeiro. O primeiro adaptador consulta cobranças Asaas e reconcilia por consulta/manual ou webhook autenticado; não emite boletos nem inicia transferências. Há catálogo e cadastro de conexões para 12 instituições/provedores, com situação explícita.

## Evidências verificadas

| Verificação | Resultado |
| --- | --- |
| `pnpm verificar` | Aprovado: 230 testes, tipos, arquitetura sem violações, licenças em 14 workspaces. |
| `pnpm build` | API e site compilados. |
| Biome nos 27 arquivos de código/configuração da entrega | Aprovado. |
| Knip (arquivos, dependências, imports e binários) | Aprovado. |
| `pnpm e2e:portal` | Quatro testes com API real: cliente e gestão, desktop e celular. |
| `pnpm e2e` | Seis testes do site público aprovados, desktop e celular. |
| Persistência e RLS com PGlite | Reabertura por outra instância, isolamento entre tenants e bloqueio de escrita/leitura direta sob papel restrito aprovados. |
| Postgres real/testcontainers | Teste implementado, não executado localmente: Docker não disponível. CI o executa com `TESTES_INTEGRACAO=1`. |

Os testes do portal verificam ativação e código de uso único, revogação, separação entre cliente/equipe, empresa/tenant, proteção de origem, limite de tentativas, valor e referência da conciliação, duplicidades, estorno, callback autenticado, ausência de baixa baseada só no payload, PDF autenticado e prevenção de fórmulas em CSV. O navegador executou criação de cliente/contrato/cobrança/conexão, ativação e login, consulta, downloads CSV/PDF, resposta de chamado e solicitação de financiamento.

Capturas com dados fictícios: [computador](telas-portal/cliente-computador.png) e [celular](telas-portal/cliente-celular.png). A conferência visual não mostrou sobreposição ou rolagem horizontal na jornada testada.

## Pesquisa e dependências externas

A pesquisa documenta 20 referências de produto/soluções e a Órulo como complemento de distribuição; inclui fonte oficial por referência e sete repositórios GitHub. Não é exaustiva de todo o mercado. Arquivos de licença MIT de Efí, Mercado Pago, Laravel Boleto e Pagar.me foram lidos; demais casos estão identificados por metadado/pendência.

Nenhuma credencial bancária, certificado, convênio, conta financeira ou infraestrutura de produção foi configurada. As respostas de provedor nos testes são fictícias. Não houve emissão real de boleto, transferência, homologação bancária, envio de financiamento, deploy ou merge. A operação real de todos os bancos ainda precisa dos conectores restantes e de homologação, além dos contratos/credenciais; não é apenas uma configuração pendente.

O financiamento nesta entrega é estimativa e acompanhamento com evidência da equipe. Decisão registrada não é verificação independente de aprovação bancária. Recursos ainda ausentes — reajuste/recorrência, DIMOB/informe anual, assinatura eletrônica, vistorias, avanço de obra e módulos completos de ótica — estão na matriz de lacunas da pesquisa.

## Arquivos de referência

- [Operação e configuração](PORTAL-CLIENTE-E-BANCOS.md)
- [Pesquisa e lacunas](pesquisa/CONCORRENTES-PORTAL-E-BANCOS.md)
- [Especificação e tarefas](../specs/008-portal-cliente-bancos/spec.md)

A branch compartilhada e as alterações anteriores foram preservadas. A implementação foi entregue localmente para revisão, sem alterar recursos de produção.
