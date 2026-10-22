# Integrações operacionais e diagnóstico para agentes

## Objetivo
A central precisa permitir acompanhar conexões reais: localizar uma conexão, identificar responsável, verificar uma fonte específica, consultar o último resultado e seguir ao módulo correspondente. Agentes devem consultar evidências sem executar rede ou receber dados pessoais.

## Critérios de aceite
- Lista, busca e filtros por situação ou ausência de responsável; estados vazios e falhas recuperáveis.
- Responsável persistente por tenant/empresa/conexão, com autorização e validação; sem alterar credenciais.
- Verificação explícita de IBGE/BCB por fonte, ignorando cache; consulta de resultado estritamente sem rede/escrita.
- Resultado oficial com origem e data, sem inferir ativação externa a partir da instalação de um adaptador.
- Ferramenta de agente somente leitura, com estado, evidências, prioridades e motivos, sem nomes de responsáveis ou clientes.
- Preservar emissão fiscal desativada, senhas, base atual, domínio principal e entregas paralelas.
- CI do Cliente 360 deve testar a última união, com fixture independente e cronologia definida; não selecionar evento arbitrário por UUID empatado.

## Complementos encontrados na validação
- Cliente 360 oferece cadastro de origem guiado por empresa e referência estável. Não unifica no ato de salvar nem concede consentimentos; o operador executa a consolidação separadamente.
- Importação em lote e identify/track/alias recusam empresa fora do catálogo do tenant antes de qualquer gravação.
- A referência diária do BCB recusa datas impossíveis, posteriores à consulta ou com mais de sete dias. Uma resposta HTTP 200 não basta para apresentar o dado como verificado.
- Analista da diretoria v2 consulta o diagnóstico salvo; somente o fluxo explícito de verificação testa a rede.

## Limites
Nenhum novo banco/provedor pago, credencial, certificado, envio, emissão, crédito real ou dado fictício em produção. A credencial inválida do revisor Gemini requer correção segura no GitHub; não desativar o check nem simular aprovação. Esta entrega não encerra os critérios pendentes de laboratório, obras, homologação fiscal ou conexões bancárias.

## Fontes oficiais conferidas
- [IBGE — API de localidades](https://servicodados.ibge.gov.br/api/docs/localidades).
- [Banco Central — SGS 432, meta Selic em percentual ao ano](https://dadosabertos.bcb.gov.br/dataset/432-taxa-de-juros---meta-selic-definida-pelo-copom).
