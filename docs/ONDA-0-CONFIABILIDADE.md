# Onda 0 de confiabilidade da plataforma

Esta primeira parcela trata duas melhorias preexistentes confirmadas: pertencimento da empresa no cadastro legado usado pelo fiscal e limites por ação em assinatura pública. Ela não conclui toda a onda 0.

## Cadastro de pessoa e vínculo

Antes de criar ou reaproveitar pessoa, contato ou vínculo, `pessoas.criar` consulta o serviço `core.empresas`. A consulta verifica tenant e empresa sob RLS. A composição da API também reconhece a empresa do site operacional padrão, resolvida pelo módulo imobiliária, porque o bootstrap existente não exige uma cópia desse cadastro no Core. Empresa inexistente ou pertencente a outro tenant retorna proibição; serviço indisponível falha fechado. Criar pessoa sem vínculo preserva o contrato anterior.

O serviço operacional não aceita identidade fornecida pelo navegador nem faz inferência por nome. Empresas adicionais podem ser cadastradas no Core; ampliar o adaptador operacional exige um registro de origem confiável e teste de pertencimento.

## Assinatura pública

PDF permite 60 consultas e recusa permite 20 operações por IP e tenant em 15 minutos. As ações têm cotas independentes. O bloqueio retorna 429, `Retry-After` de 900 segundos e mantém `no-store`. Token, tenant e autorização da assinatura continuam sendo validados pelo serviço. A limitação é local à instância, como a proteção já existente nas outras ações; não representa uma cota global entre réplicas nem substitui a proteção de borda.

## Validação

Os novos testes reproduziram falhas antes da correção. Cobrem empresa estrangeira/inexistente, ausência de serviço, criação permitida, empresa operacional sem duplicação no Core, isolamento e janela de bloqueio. O ensaio de produção local acrescenta caso com PostgreSQL real, runtime sem bypass de RLS e ausência de criação parcial.

Comandos de aceite: `pnpm verificar`, `pnpm test:prd`, Biome nos arquivos alterados e `pnpm exec knip --include files,dependencies,unlisted,unresolved,binaries`. O recibo externo identifica os resultados finais e o SHA. Testes usam dados fictícios e banco local descartável.

## Continuidade

Ainda precisam de execução e aceite os demais itens da onda 0: MFA e recuperação, revisão de acesso documental e quotas, restauração operacional, observabilidade por jornada e inventário de integrações. Homologação física de aparelhos, contratação de provedores e cadastro de fatores pessoais não podem ser declarados realizados por testes automatizados.

A publicação é coordenada com a frente que publicou o grafo em 252c2222; nenhuma imagem mais antiga deve substituir essa base. Não altera esquema, segredo, canal externo, regra de envio fiscal nem dado de cliente.
