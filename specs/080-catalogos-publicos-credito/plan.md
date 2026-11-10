# Plano

Adicionar uma consulta autenticada à área de crédito existente. O servidor restringe as saídas a treze endereços confirmados no diretório oficial, lê somente códigos de produtos e metadados de paginação, limita tamanho e duração e reúne chamadas concorrentes para o mesmo banco. Respostas com falha expiram mais cedo no cache.

A interface reutiliza o diagnóstico de conexões da Mesa para selecionar a instituição. A entrega dispensa migração e dependência nova.

A AC Raiz ICP-Brasil v10 SSL do ITI é usada somente nas consultas públicas de Caixa, Sicoob, Inter e Bradesco. O transporte confere o domínio, valida a cadeia e fixa um IPv4 público. BV e Safra usam o mesmo transporte com a confiança TLS padrão. A Mesa identifica recusas da fonte e mostra o endereço oficial. O sistema preserva tipos válidos quando uma única página informa quantidade divergente e exibe os dois números. O Sicoob tem até 40 páginas por família, em lotes de quatro e com prazo total de 18 segundos por família. As demais fontes mantêm os limites anteriores.

## Homologação de concessão

Os oito adaptadores de concessão continuam separados da consulta pública. Para cada instituição, a homologação requer produto, contrato de integração, ambiente de teste e credenciais fornecidas pelo parceiro. O ensaio começa com um dossiê fictício e verifica autorização para encaminhar, idempotência do envio, protocolo, pendências, consulta de decisão e registro da evidência no CRM e Cliente 360. Credenciais e certificados de cliente ficam no cofre da empresa.

| Instituição | Canal confirmado | Próxima evidência necessária |
| --- | --- | --- |
| Caixa | [Correspondente CAIXA Aqui](https://www.caixa.gov.br/atendimento/correspondente-caixa-aqui/Paginas/default.aspx) | Convênio CCA e especificação aplicável à jornada de proposta habitacional. |
| Banco do Brasil | [Portal Developers BB](https://www.bb.com.br/site/developers/) | Produto de originação habilitado para a empresa e contrato técnico de proposta. |
| Sicredi | [Portal do Desenvolvedor](https://developer.sicredi.com.br/pt) | Cooperativa responsável, produto habilitado, API e requisitos de certificado do produto. |
| Sicoob | [Portal para desenvolvedores](https://www.sicoob.com.br/web/sicoobleste/servicos-empresa/-/asset_publisher/lPNqdz0jZZX1/content/id/166036588) | Cooperativa responsável, produto contratado e acesso ao ambiente de homologação. |
| Inter | [Portal Developers](https://ajuda.inter.co/conta-digital-pessoa-juridica/como-acesso-o-portal-developers) | Confirmação do produto de originação, dos escopos e da API contratada. |
| Itaú | [Itaú for Developers](https://devportal.itau.com.br/como-comecar) | Confirmação com o gerente PJ dos produtos e APIs de originação disponíveis para parceria. |
| Bradesco | [Canal imobiliário](https://banco.bradesco/html/classic/produtos-servicos/emprestimo-e-financiamento/encontre-seu-credito/simuladores-imoveis.shtm) | Canal técnico de correspondente ou parceiro, contrato da API e acesso de teste. |
| Santander | [API Corbans](https://developer.santander.com.br/sites/default/files/2024-04/PF_1537_API_Corbans_v4_2_0.pdf) | Código de parceiro, versão vigente do contrato e acesso ao ambiente de teste para financiamento ou crédito com garantia. |

O Santander tem o contrato público mais específico entre os canais conferidos. O piloto depende de confirmar a versão vigente, as modalidades contratadas e a disponibilidade do ambiente de teste para a empresa.
