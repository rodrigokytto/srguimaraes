# Compras regionais com evidências

## Problema confirmado em 09/11/2026
A tela publicada apresenta economia fixa de R$ 24.890, três requisições, três propostas e fornecedores pré-carregados. A implementação cria exemplos durante consultas, gera preços/fretes por fórmula e marca RFQ como enviada sem transporte externo. Propostas e RFQs usam memória do processo. Nome de arquivo não é armazenamento de anexo. Esses mecanismos não comprovam uma transação real.

## Entrega inicial em revisão
- Impedir geração automática de exemplos fora dos testes.
- Recusar compras simuladas fora dos testes antes de qualquer pedido/evento.
- RFQ preparada não significa enviada; canais notificados permanecem vazios sem comprovante.
- Remover economia fixa e afirmações de integração, certificação ou frete real da apresentação principal.
- Cadastro regional persistido, isolado por empresa, com CNPJ declarado, contato, município, categorias, versão e auditoria. Cadastro sempre pendente de verificação.

## Jornada e critérios de aceite
1. Selecionar requisição real, obra, especificações, quantidades, destino e prazo de resposta; revisão do texto preparado pela IA.
2. Escolher empresas cadastradas, inclusive pequenas empresas da região. Cadastro não prova regularidade; eventual consulta cadastral deve guardar fonte/data.
3. Gerar convite único por fornecedor e versão da solicitação, com vencimento, revogação e idempotência. Não colocar dados pessoais na URL.
4. Enviar pelo canal empresarial configurado. Guardar identificador do provedor e distinguir preparado, enviado, entregue, falhou e situação incerta; não repetir automaticamente entrega incerta.
5. Portal restrito ao convite: itens, marca/modelo, preço, frete CIF/FOB, descarga, impostos, descontos, prazo, validade, pagamento e observações. Campo não informado não equivale a zero ou conformidade.
6. Anexos em armazenamento privado com limite, tipo validado, antivírus, hash e versão. Download autorizado. Nenhum nome de arquivo deve ser tratado como upload concluído.
7. Comparação somente entre propostas recebidas, mesma especificação e custos completos. IA apresenta sugestões com evidências; não certifica ABNT/CNPJ nem adjudica sozinha.
8. Aprovação humana e pedido idempotente, por fornecedor, sem misturar linhas de fornecedores distintos num pedido único. Preservar histórico e revisões.

## Validação antes de publicação
Testar isolamento de empresas, permissões, reinício sem perda, concorrência, convite expirado/revogado, acesso cruzado, upload inválido/infectado, reenvio incerto, proposta vencida, frete desconhecido, cálculos em centavos e ausência de exemplos no ambiente real. Conferir desktop e celular, teclado, mensagens de falha e comprovante do envio. Publicar somente com evidência da versão e possibilidade de reversão.

## Dependência externa
Canal de envio empresarial ainda a confirmar com o responsável. Não houve contato com fornecedores nem envio real nesta implementação.

## Implementação da rodada de convites
Cadastro e edição regional; solicitações persistidas; convites idempotentes por solicitação/fornecedor; segredo aleatório guardado apenas como hash, carregado pelo fragmento do link e retirado do histórico da página; vencimento e revogação; SMTP com remetente exigido contato@kytto.com.br; envio incerto sem repetição automática. Portal recebe linhas, custos, prazo, validade e condições, calcula totais em centavos e conserva versões. Arquivos PDF/PNG/JPEG de até 5 MB (10 por convite), validados por parser e antivírus, gravados no bucket privado existente e baixados pela equipe com permissão/auditoria. Não há adjudicação automática nem IA certificando fornecedores.

## Limites e habilitação
A aceitação pelo SMTP não prova entrega ou leitura. Falha incerta requer conferência manual; convite revogado não é reenviado automaticamente. Nenhuma credencial é incluída no código. Canal permanece bloqueado sem SMTP configurado com o remetente exigido. Anexos permanecem bloqueados sem bucket privado e antivírus. Cotação não gera pedido: conferência e aprovação comercial continuam necessárias. Cadastro de CNPJ é declarado, não certificado pela Receita. Comparação pela equipe exibe os valores informados sem atribuir notas de reputação.

## Publicação
Depende dos testes completos, revisão da interface, confirmação do SMTP e verificação real do recebimento de mensagem e anexo em ambiente autorizado. Não registrar este desenvolvimento como publicado sem recibo de implantação e teste do ambiente final.
