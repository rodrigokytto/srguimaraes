# Cotações automáticas de materiais em marketplaces

## Objetivo

Monitorar produtos específicos para as compras da construtora por empresa, identificando preço, marca/modelo/variação, condição, embalagem, disponibilidade observada e estimativa de frete para o CEP da obra. A compra permanece humana. Referência pública, estimativa e cotação confirmada são naturezas distintas.

## Escopo desta vertical

- Lista de produtos monitorados com origem oficial, identificação técnica e destino; até dez monitoramentos ativos por empresa, confirmação e auditoria.
- Leitura automática diária reutilizando a Central e o radar existentes. Desabilitar impede próximas rodadas; erros preservam o último resultado e não viram sucesso vazio.
- Mercado Livre: leitura por item identificado na API oficial; autorização exigida. Busca ampla só se o acesso da aplicação estiver homologado. 401/403 interrompem, 429 respeitado, nenhuma evasão.
- Magalu: distinguir API seller de produtos próprios e canal Magalu Empresas para catálogo/preço/disponibilidade/estimativa de frete, que exige parceria/campanha. Sem contrato de API homologado e credenciais, não habilitar.
- Outros: fornecedores com API/feed ou página pública permitida, homologados individualmente. Nada de reutilizar senha de consumidor ou criar pedido/carrinho para coletar preço.
- Tela mostra configuração pendente, origem, última consulta, preço com unidade, destino e limitações. Não inferir estoque exato de quantidade aproximada do marketplace, prazo garantido de estimativa ou frete zero de selo de frete grátis.

## Aceite

Dados pessoais de vendedor/comprador, tokens e conteúdo bruto não persistidos/logados. Credenciais só no servidor, por referência de segredo, sem formulário de chave no cliente. Separação por empresa/tenant e permissões de orçamento/administração testadas. Comparador existente só aceita proposta comercial confirmada; observações automáticas não se tornam compra elegível sozinhas. Sem dependências pagas, compra ou envio de mensagem.

## Dependências externas

Nenhuma referência Mercado Livre/Magalu encontrada no Secret Manager na consulta de 24/10/2026. Magalu Empresas exige onboarding de negócio e campanha conforme documentação institucional. Acesso real só será declarado homologado após resposta válida da conta autorizada.

## Inteligência de compras — solicitação adicional
Expor alertas calculados de queda da mesma identidade de anúncio, ausência de frete e observações acima de 48h. Oferecer análise real pelo Cérebro existente, com `construtora.orcar` e `ia.usar`, orçamento e moderação existentes, empresa derivada do servidor, contexto público limitado a 15 evidências e sem instruções arbitrárias do cliente. Separar hipótese de fato, citar fontes/datas, não prometer economia nem fazer compras ou contatos. IA indisponível deve falhar claramente, sem simular resposta.
