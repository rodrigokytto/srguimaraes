# Retorno OAuth do Mercado Livre — 25/10/2026

O responsável recebeu HTTP 400 no retorno da plataforma, após concluir o processo no próprio navegador. A versão anterior devolvia um JSON genérico e suprimia a causa, impedindo distinguir problemas de sessão, recusa do provedor e falha interna.

A consulta operacional usou somente horários, métodos, status e duração dos pedidos, sem URLs nem parâmetros. O início mais recente registrado às 17:51:42 UTC foi seguido de retorno às 17:51:52 UTC. Esses dados não sustentam presumir expiração como causa dessa tentativa. A causa real ainda precisa de uma nova tentativa com diagnóstico seguro.

## Correção

- Categorias controladas: expirada, navegador, substituída, utilizada, permissão, aplicação, código, provedor, rede, resposta incompatível, inválida e interna.
- O retorno de falha redireciona à tela de suprimentos, com orientação específica e referência aleatória de suporte; não mantém código nem state no endereço da tela final.
- O registro operacional inclui somente evento, categoria e referência; nunca erro bruto, código, token, cookie, resposta do provedor ou identidade do usuário.
- A interface aceita apenas mensagens predefinidas e referências no formato UUID v4. Texto arbitrário vindo da URL não é refletido.
- As verificações de assinatura, cookie, uso único, expiração de dez minutos, administrador vigente e isolamento por empresa são preservadas. A coleta permanece desabilitada até a conexão e a homologação reais.

## Configuração já publicada

Revisão `guimaraes-teste-00124-dif`, imagem `sha256:691d06d1e9a9533acdcc2d7947694dee2f975831fdd51bdb663aeb65e40a6a42`, backup `1792946906605` concluído. Somente duas referências de segredo foram acrescentadas, com leitura explicitamente autorizada à identidade de execução, limitada a esses dois recursos. Nenhum valor de credencial integra este documento. Reversão dessa publicação: `guimaraes-teste-00122-dad`.

## Validação necessária da correção

Testes de protocolo, não vazamento de segredos e alertas no computador/celular; verificações completas; CI remoto; candidata sem tráfego; backup; promoção da revisão exata e conferência no domínio principal. O sucesso desses testes não equivale a conexão real homologada. Depois da publicação, uma nova tentativa do titular permitirá correlacionar a referência e identificar a causa específica.

## Checagem privada do provedor

Uma única requisição ao endpoint oficial, executada em job privado com as duas referências de segredo já autorizadas e um código inteiramente fictício, retornou HTTP 400 com `invalid_client`; nenhum token foi recebido. A documentação oficial define essa categoria como Client ID e/ou Client Secret inválidos: https://developers.mercadolivre.com.br/autenticacao-e-autorizacao . O responsável foi solicitado a guardar novamente a chave atual da aplicação no cofre. O valor não foi lido nem exibido pelo agente. Essa evidência confirma recusa das credenciais no diagnóstico, mas a tentativa original ainda precisa de correlação após o novo retorno.
