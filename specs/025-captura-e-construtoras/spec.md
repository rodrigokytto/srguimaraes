# Concorrentes sem leitura automática e construtoras

Pedido (23/10/2026): antes de ligar o mercado autônomo, pesquisar como obter os dados dos sites que proíbem
robôs (Kenlo, Andreia Barela, Blessed, TGA, Contrat) e das construtoras que não publicam preço (Lorenzetti,
Elevare), e "conectar a tudo completo".

## Decisão
- Sem contorno de robots.txt, user-agent, proxy ou automação de navegador.
- Portais com anti-robô (ZAP, VivaReal, Imovelweb) ficam de fora. Também ficam de fora os serviços cujos termos
  proíbem coleta para banco: os termos de uso do Chaves na Mão e o Grounding do Google.

## Aceite
- **Captura assistida** (`leiloes.mercado.capturar.{analisar,salvar,recentes}`):
  - o corretor cola o texto e o link; o servidor não faz requisição externa;
  - contatos e documentos saem antes da leitura, e o texto não é persistido;
  - os campos sugeridos são editáveis;
  - salvar exige `imobiliaria.imovel.gravar`;
  - fonte `captura`, com `concorrente` (nome comercial), validade de 30 dias e entrada no comparativo.
- **Construtoras** (`leiloes.mercado.construtoras.{consultar,atualizar}`, coletor `leiloes_construtoras`):
  - empreendimentos MCMV da região com construtora, unidades e valor por unidade;
  - financiamentos FGTS por cidade, mês e faixa;
  - catálogo do site da Lorenzetti, só com robots liberado;
  - referência e data de cada arquivo;
  - sem CNPJ.
- **Integração:**
  - tela `/plataforma/mercado` (seções de captura e construtoras);
  - insights da região no comparativo;
  - ferramenta de agente `mercado_construtoras` (só leitura);
  - nome do concorrente no comparativo.
