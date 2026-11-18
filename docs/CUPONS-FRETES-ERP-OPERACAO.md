# Cupons e fretes de Tangará da Serra no ERP

As subabas `promocoes_cupons` e `entregas_fulfillment` passam a consultar e gravar registros no servidor, usando a mesma infraestrutura do catálogo do PR #252. No ambiente persistente configurado, os dados ficam no PostgreSQL por empresa e tenant. O modo em memória é identificado como demonstração e não substitui persistência de produção.

## Cupons e promoções

Use **Novo cupom** para informar código único, título, descrição, tipo e valor de desconto. O formulário reúne pedido mínimo, teto opcional, início e fim da validade, limites globais e por CPF, primeira compra, bairros, categorias e canais de divulgação. Percentuais são percentuais; descontos fixos, pedido mínimo e teto são apresentados em reais e armazenados em centavos. Campo opcional vazio é diferente de zero. Datas são apresentadas no horário de Cuiabá e persistidas em ISO UTC.

**Salvar** só informa sucesso depois da resposta do servidor. **Editar** permite modificar o cadastro existente com controle de versão. **Cancelar** não grava e pede confirmação se houver alterações. **Duplicar** abre uma nova ficha editável, sem código e em rascunho; a origem só é registrada quando a cópia é salva. **Ativar/Pausar** modifica o status e **Excluir** exige confirmação, mantendo exclusão lógica e auditoria. Usos e métricas são somente leitura, não números promocionais fabricados.

Bairros e categorias vazios significam ausência dessas restrições. Se houver restrição de categoria, ao menos uma categoria da cesta deve ser elegível; atendida essa condição, o desconto incide na cesta inteira, respeitando mínimo e teto cadastrados. Sem categoria elegível ou sem informação de categorias, o cupom restrito é recusado. Regras de primeira compra e limite por CPF exigem uma identidade autoritativa e histórico de pedidos; a simulação pública não aceita uma declaração do navegador como prova e recusa esses cupons. Os limites estão cadastrados, mas a integração de consumo com um pedido transacional real não é entregue por esta alteração. Nenhuma simulação consome usos.

Os canais e o texto para WhatsApp são dados cadastrais. Copiar código/link usa a área de transferência; não dispara mensagens, anúncios ou campanhas. As simulações consultam os cupons reais, vigência, status, mínimo, teto, canal e cobertura. Frete grátis desconta somente o frete informado na simulação, nunca o subtotal de produtos. Brinde/serviço é uma condição cadastrável, sem execução automática ou promessa de entrega de brinde.

## Cobertura regional e tabela de frete

A tabela permite **Nova faixa de frete**, **Ver**, **Editar**, **Salvar**, **Cancelar**, **Duplicar**, **Ativar/Pausar** e **Excluir** com confirmação. Cada faixa contém identificação, município/UF/código IBGE, região operacional, bairros e localidades, faixas de CEP opcionais, descrição da cobertura e modalidade de material, deslocamento técnico ou ambos.

O cálculo pode ser fixo, por quilômetro, fixo mais quilômetro ou sob consulta. É possível informar tarifa fixa e por km, distância mínima/máxima, km inclusos, retorno, pedido mínimo, gratuidade acima de valor configurado, peso máximo, prazo mínimo/máximo, dias e janela de atendimento, veículo, prioridade, vigência, fonte e observações. As tarifas são dinheiro em centavos. **Vazio significa a configurar; zero significa gratuidade explicitamente cadastrada.** Ativação exige cobertura conferida, cobertura preenchida, dias de atendimento e os valores necessários ao modo escolhido. Sob consulta permanece sem cotação automática.

**Carregar regiões de Tangará** mostra a referência inicial e só adiciona rascunhos após confirmação. São 28 faixas por bairro e quatro por distrito exterior à sede. Não cria tarifas, prazos, CEPs nem dias de atendimento; todos devem ser definidos pela operação. Códigos existentes são ignorados para evitar duplicação. Falhas e conflitos são mostrados em relatório, sem afirmar que toda a importação foi salva quando houve erro.

O Centro inicia como central; os demais bairros começam como região personalizada, a classificar. A operação pode editar as faixas e agrupar a cobertura em Norte, Sul, Leste, Oeste, Rural ou região personalizada. Os agrupamentos são logísticos, não divisão legal/geocerca. A fonte municipal distingue bairros de loteamentos: um loteamento não deve ser arbitrariamente declarado como bairro ou atribuído a uma direção. Novos loteamentos, chácaras, estradas e aliases devem ser incluídos depois da conferência local.

A base tem Centro, Jardim Goiás, Jardim Shangri-lá, Jardim dos Ipês, Jardim Alto da Boa Vista, Jardim Aeroporto, Jardim Nazaré, Jardim Parque Universitário, Jardim Rio Preto, Jardim Cidade Alta, Jardim Parque Figueira, Jardim Esmeralda, Jardim Monte Líbano, Jardim Acácia, Jardim Parque Tangará, Jardim Santa Lúcia, Jardim Morada do Sol, Jardim Parque da Serra, Jardim Buritis, Jardim Dona Júlia, Parque das Mansões, Jardim Tarumã, Jardim Tanaka, Jardim Horizonte, Jardim São Paulo, Jardim Mituo, Jardim Europa e Jardim Floriza. Os distritos são Progresso, São Joaquim, São Jorge e Tapirapuã. A lista de bairros é referência do abairramento publicado em 2016; o histórico distrital do IBGE refere-se à divisão de 2014. Não se afirma cobertura integral e atualizada de todos os endereços de 2026.

## Consulta comercial da loja e segurança

A loja recebe somente dados comerciais das faixas ativas e consulta a simulação de frete no servidor. A cobertura é normalizada e comparada de forma exata; faixas sobrepostas de mesma prioridade não são escolhidas arbitrariamente. Bairro, localidade e faixa de CEP são alternativas de cobertura verificadas pelo backend: basta uma correspondência explícita, sem exigir CEP quando o bairro já está coberto. CEP informado é enviado com oito dígitos. Distância ou peso ausentes quando necessários impedem cotação; não há GPS, rota ou quilometragem inventada. Dias, janelas e prazos são configuração operacional, não disponibilidade em tempo real.

Na loja, um código em link só preenche o campo: não aplica desconto sem consultar a cesta atual. Mudanças de itens, categorias, endereço ou cotação invalidam a consulta anterior. Valor de frete ainda desconhecido é exibido como **sob consulta**, não grátis; o subtotal estimado não inclui frete pendente. A confirmação legada de agendamento não usa cupom simulado como desconto contratado; orienta conferir com a equipe quando há cupom ou frete não cotado. A alteração não realiza cobrança, despacho, emissão fiscal, autenticação de cliente ou baixa de limite de cupom.

A solicitação sob medida, fora do catálogo, preserva descrição, contato, urgência e bairro para revisão no agendamento. O orçamento pretendido pelo cliente não é uma cotação. Serviços sem preço/prazo conferidos ficam **sob consulta** e não podem ser contratados pelo fluxo de confirmação legado antes da conferência com a equipe.

As rotas de cadastro exigem sessão e permissão. As duas telas usam a empresa operacional do site autenticado, exibindo nome e identificador retornados pelo servidor; não prometem um consolidado das empresas listadas em outras telas legadas. Todas as gravações enviam esse identificador na URL, e a API recusa empresa fora da sessão. Payloads estritos rejeitam campos de identidade, versões indevidas e métricas editáveis. A auditoria e a gravação ficam na mesma transação do repositório existente; exclusão é lógica e atualizações concorrentes retornam conflito. Consultas públicas não expõem tenant, empresa privada, auditoria, fiscal ou custo.

## Contrato operacional das APIs

Cupons usam `/api/erp/loja/cupons` e fretes usam `/api/erp/loja/fretes`. `GET` consulta a empresa autenticada; slug/host informado deve resolver para esse mesmo tenant e empresa. Não há leitura consolidada pelo alias `todas`. `POST`, `PUT /:id` e `DELETE /:id` exigem `?empresa=<id retornado pelo GET>`; omissão ou seleção de outra empresa é recusada. Criação envia `{dados, duplicadoDe?}`, edição `{dados, versao}` e exclusão `{versao}`. A duplicação sempre começa como rascunho; fretes duplicados exigem nova conferência de cobertura.

Nos campos monetários de frete, `12,34` e `12.34` representam R$ 12,34; `1.234,56` representa R$ 1.234,56. O texto em digitação é preservado, valores inválidos impedem o envio e a apresentação é normalizada ao sair do campo. Vazio permanece `null` e zero permanece uma gratuidade explícita. Datas de início/fim de vigência do frete correspondem ao início/fim do dia em Cuiabá (UTC-4), não a uma data sem fuso horário.

Consulta pública: `GET /api/loja-resolve/fretes?site=<site>` e `POST /api/loja-resolve/fretes/simular?site=<site>`; cupons usam `POST /api/loja-resolve/cupons/simular?site=<site>`. Esses endpoints são apenas consulta/simulação comercial, sem contratação, consumo ou alteração de registros.

## Fontes da cobertura

A [página municipal de CEPs, mapas e bairros](https://tangaradaserra.mt.gov.br/cep-tangara-da-serra/) vincula o [mapa oficial de abairramento](https://tangaradaserra.mt.gov.br/wp-content/uploads/2020/10/mapa-de-tangara-da-serra-com-abairramento.pdf). A [publicação da lista numerada de 2016](https://www.conhecatangaradaserra.com.br/2016/02/tangara-com-abairramento-concluido-novo.html) relaciona os bairros e memoriais descritivos municipais. O [histórico do município no IBGE](https://cidades.ibge.gov.br/brasil/mt/tangara-da-serra/historico) fundamenta os nomes dos distritos. Esses documentos não fornecem preços ou quilometragem de entrega.

Entrega no PR #252 para CI e revisão humana, sem merge automático ou deploy.
