# Plano de implementação

1. Componente compartilhado `BuscaCadastro`: pesquisa textual e seleção nativa acessível. Cliente 360 usa consultas pelo corpo e referência mínima por ID; Portal usa somente opções vinculadas à operação.
2. `BuscaPessoa` conserva o ID canônico, contexto de nome/tipo/cidade e acesso à ficha. Query nova invalida resultados anteriores, limpa a seleção e respeita reset e campos obrigatórios. Cadastros originais sem nome normalizado continuam encontráveis, sem alterar os dados.
3. Substituir os campos de pessoa por código nas páginas mapeadas. Preservar os formulários de cadastro novo e as buscas fiscais/captação já adequadas. Ao trocar pessoa de receita/documento, não reaproveitar resposta ou documento da anterior.
4. Vínculo opcional de compra e venda no contrato do Portal, validando imóvel da empresa no servidor e papel de comprador. Somente confirmação operacional habilita o histórico. Formulários genéricos antigos continuam compatíveis.
5. Grafo imobiliário montado na consulta por adaptadores públicos entre módulos. Município/bairro/imóvel/contrato sem pessoa, CPF, contato ou endereço privado. Detalhe nominal separado com permissões do Portal e cadastro completo, além de auditoria.
6. Nenhuma migration, dependência ou configuração de produção nova. Não modificar o grafo genérico ou colocar nomes no JSON-LD/corpus. Não coletar compradores de terceiros.

Testes: reprodução da falta da busca no Crédito; domínio/permissões/RLS em memória e PGlite; runner local de produção com banco restrito e regressão computador/celular; dossiês também em Android/tablet/iPad. Prévia somente fictícia. PR encadeado ao #82; sem merge próprio ou deploy automático.
