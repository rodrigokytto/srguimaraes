# Consulta 360 — fontes abertas e contratação de bureaus

## Implementado nesta alteração

- Rotas tRPC reais `consulta360.integracoesBureaus` (administrar) e `consulta360.consultarFonteAberta` (consultar), ligadas ao appRouter.
- Painel na Central de Integrações e tela principal `/plataforma/consulta-cpf` para consulta pontual de CNPJ e CEP. A tela padrão deixa de carregar o componente legado que sintetizava informações pessoais e financeiras.
- Relatório cadastral com identidade, situação, CNAEs, capital social, endereço, contatos e QSA conforme retorno da fonte, inclusive campos ausentes. Não se deduz faturamento, participação societária ou ausência de vínculos a partir de listas vazias. Exportação JSON contém fonte e data.
- BrasilAPI/Minha Receita: identificação empresarial e situação cadastral, conforme resposta recebida. Não consulta CPF, score ou dívidas.
- ViaCEP: endereço postal. Não comprova residência nem titularidade do endereço.
- Validação de entrada, timeout de dez segundos, falhas explícitas e nenhum retorno financeiro sintetizado.
- Cache em memória por organização, fonte e identificador, com validade de uma hora. No máximo 1.000 registros em cache e 20 requisições concorrentes por instância. Consultas simultâneas iguais compartilham a requisição.
- Limite local de dez chamadas por minuto por organização. Em múltiplas instâncias esse limite é independente; não equivale a uma quota global ou a uma garantia do fornecedor.
- Remoção dos scores e relatórios fictícios do conector legado de bureaus. O relatório fica ausente até existir conector homologado. Outros módulos legados de estimativa não foram homologados por esta alteração.

## Referências dos provedores

| Fonte | Uso | Acesso e restrições |
| --- | --- | --- |
| [BrasilAPI](https://brasilapi.com.br/) | CNPJ público | Consulta pontual sem chave; proíbe crawling/full scan; projeto experimental sem garantia de disponibilidade |
| [ViaCEP](https://viacep.com.br/) | CEP e código IBGE | Gratuito; uso massivo pode bloquear acesso |
| [Serasa](https://www.serasaexperian.com.br/portal-integracao/) | Relatórios PF/PJ conforme produto | Layout, logon, contratação e homologação específicos |
| [Equifax Boa Vista API Reports](https://developer.equifax.com/node/127747) | Acerta/Define, conforme contrato | Cadastro e documentação restrita; SCPC de inclusão de registros não é o produto de consulta Reports |
| [SPC Brasil](https://www.spcbrasil.org.br/) | Crédito conforme produto | Confirmar canal comercial, documentação e credenciais antes de desenvolver transporte |
| [Quod](https://cloud.inteligencia.quod.com.br/quod-studio) | Crédito/antifraude por API conforme contrato | Contratação e homologação; plano de consultas no portal não comprova direito de uso de API |

## Pendências para integração comercial completa

1. Concluir cadastro empresarial e confirmar responsável autorizado. O Serasa solicita nome, CPF e data de nascimento do responsável, depois senha e validação de acesso. O responsável deve concluir a criação de senha; não registrar senhas em código, documentos ou chat.
2. Definir produtos PF/PJ, campos permitidos, finalidade, preço por consulta e teto de gastos. Volume informado pelo solicitante: cerca de 100 consultas mensais; não constitui autorização de compra ou assinatura.
3. Obter contrato, documentação versionada e casos de teste do produto. Não configurar endpoints presumidos ou gateways não verificados.
4. Guardar credenciais no mecanismo de segredos do servidor, com escopo por organização e ambiente; nunca no navegador ou nos logs.
5. Implementar autenticação, transporte e normalização de cada produto contratado, com autorização por consulta, auditoria sem dados brutos em logs e tratamento de duplicidade/cobrança. Retentativas automáticas de consultas cobradas precisam de garantia contratual de idempotência.
6. Validar casos de dado ausente, restrição encontrada, sem ocorrência, erro do fornecedor, quota, timeout e credencial inválida. Ausência de resposta nunca significa ausência de restrição.
7. Homologar em sandbox e realizar consulta de produção autorizada para cada produto. Só então mostrar conexão ativa.
8. Executar typecheck e testes integrados do monorepo, corrigir conflitos com main e validar a tela autenticada antes de publicar.

## Validação executada

`node --test scripts/verificar-fontes-abertas.mjs`: sete testes de entrada, ausência de inferências financeiras, deduplicação, cache, isolamento, limites, erros e preservação de QSA/CNAEs/capital. Também validado o chamador tRPC real com o middleware oficial: tenant obrigatório, RBAC, erro de entrada sem rede e consulta pelo transporte injetado. Casos equivalentes incluídos em `router-integracoes-reais.test.ts`.

Typecheck estrito isolado do conector e transformação sintática do painel/rotas executados. Isso não substitui o typecheck do monorepo. A API de CNPJ respondeu por HTTP neste ambiente, mas o transporte Node também apresentou indisponibilidade; não se afirma disponibilidade contínua. ViaCEP respondeu pelo conector com um CEP de exemplo documentado.

Esta alteração não cria contrato comercial, não libera score gratuito e não comprova implantação em produção.
