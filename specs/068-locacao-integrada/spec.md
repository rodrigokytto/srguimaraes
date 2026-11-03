# Locação integrada e evolução dos anexos

**Branch**: codex/locacao-integrada-20261102
**Criada**: 02/11/2026
**Estado**: especificada; implementação por parcelas
**Origem**: dois anexos enviados pelo usuário; evoluir todos os itens sem substituir o trabalho fiscal.

## Cenários e testes

### US1 — Cobranças mensais do contrato (P1)
A equipe seleciona contrato de locatário, período e valor, confere uma prévia e gera cobranças internas mensais sem duplicação. O boleto oficial continua uma operação separada.
Aceite: repetir o mesmo lote retorna os mesmos registros; mês já registrado com outro valor bloqueia o lote inteiro; fevereiro e dia 31 usam o último dia válido; contrato de outra empresa é recusado; período fora do contrato é recusado. Testes antes da implementação, incluindo concorrência e ausência de emissão externa.

### US2 — Prestação de contas e repasse (P1)
O proprietário confere recebimentos conciliados, despesas autorizadas, taxa contratada, saldo e sua participação. Aprovação interna não equivale a transferência executada.
Aceite: soma das participações igual a 100%; estorno invalida saldo disponível; transferência só concluída com evidência do parceiro; nenhuma promessa de D0/D1 sem contrato e homologação.

### US3 — Contrato, assinatura e garantia (P2)
A equipe acompanha versão do contrato, participantes, evidências de assinatura e garantia escolhida. Dados ausentes geram pendências.
Aceite: assinatura de versão anterior não confirma versão nova; garantia só ativa com documento e vigência; escolha não contrata produto externo; imóvel e partes pertencem à empresa autorizada.

### US4 — Conta e conciliação (P2)
Exibir conexão, ambiente, última consulta, saldo informado pelo parceiro e operações pendentes. Nenhum saldo interno é apresentado como dinheiro disponível no banco.
Aceite: conexão sem credencial aparece pendente; eventos repetidos não duplicam recebimentos; consulta incerta exige reconciliação; autorização e autenticação adicionais preservadas.

### US5 — DIMOB (P2)
Consolidar operações elegíveis e valores mensais, apontar dados faltantes e preparar arquivo para conferência fiscal.
Aceite: fonte rastreável por valor; exportar não marca transmissão; recibo é necessário para registrar envio; leiaute e obrigação definidos para o exercício com responsável fiscal.

### US6 — Inteligência e condições comerciais (P3)
Conectar carteira de locação ao Cliente360, radar e tarefas; medir conversão e inadimplência com origem e data. Manter propostas de preço e comparação de concorrentes separadas de preços vigentes.
Aceite: dados sem evidência não viram ranking ou promessa; custos de parceiro entram na margem antes da aprovação comercial; relatórios respeitam permissões dos seis módulos.

## Casos extremos
Concorrência, empresa trocada, cliente desativado, contrato alterado entre prévia e confirmação, mês já cancelado, fevereiro bissexto, falha do parceiro após envio, assinatura revogada e fonte indisponível. Não recriar automaticamente uma competência cancelada.

## Requisitos
FR01: isolamento por empresa/tenant e permissões existentes em toda leitura e escrita.
FR02: valores em centavos, revisões explícitas, histórico e operações repetíveis sem duplicação.
FR03: prévia antes de criar cobranças; nenhuma chamada bancária na geração interna.
FR04: preservar documentos arquivados, sessões e controles de autenticação publicados.
FR05: distinguir cálculo, cadastro, configuração, homologação e operação real.
FR06: garantir navegação por teclado, rótulos e mensagens que preservem dados após erro.
FR07: não presumir taxas, prazo de repasse, contrato de parceiro ou habilitação comercial a partir do anexo.

## Entidades
Contrato, competência de cobrança, recebimento conciliado, prestação de contas, instrução de repasse, garantia, evidência de assinatura, conexão de parceiro e apuração fiscal. Reutilizar os registros existentes e evitar duplicar pessoas/imóveis.

## Sucesso mensurável
Repetir lote não cria cobrança adicional; conflitos não deixam lote parcial;100% dos valores de prestação têm origem; todos os estados externos distinguem pendência e confirmação. Medir tempo por cadastro e por fechamento mensal após liberação; não inventar melhoria percentual sem linha de base.

## Premissas e dependências
Primeira parcela é cobrança interna recorrente, sem reajuste automático nem cálculo proporcional. Valores explicitamente conferidos pela equipe. Integração financeira depende de parceiro/contrato e credenciais ainda a confirmar. DIMOB exige análise fiscal própria e não é substituída por SPED. Anexo é referência de escopo, não prova atual de preços/funcionalidades. Publicação coordenada pelo único chat responsável, após revisão e testes.
