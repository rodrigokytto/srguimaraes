# Uso e homologação

## Buscar um cadastro

Digite parte do nome na caixa de pesquisa, confira nome/tipo/cidade e selecione na lista. O campo obrigatório não aceita apenas texto digitado. “Conferir cadastro selecionado” abre a ficha quando a busca usa o Cliente 360. Trocar o texto limpa a seleção anterior; não há criação ou autorização comercial automática.

No Crédito (`/plataforma/credito`), a lista contém clientes ativos do Portal. Para pessoa existente apenas no Cliente 360, abra Portal dos clientes → Clientes → “Aproveitar pessoa do Cliente 360”. Confira o nome, informe login e relacionamento e gere o convite explicitamente. Não são enviados e-mails/WhatsApp automaticamente. Depois, volte ao Crédito e atualize a página para usar o cliente.

Também disponível nos titulares/coobrigados da análise, vinculação de proposta, envio de documentos, partes do dossiê em edição, vendas/receitas da Ótica, clientes/fornecedores/compradores da Construtora, pessoa da oportunidade, proprietário no editor de imóvel e seletores de clientes do Fiscal. Cadastros de pessoas novas continuam possíveis pelos formulários próprios. Selecionar não preenche renda, não decide crédito e não certifica documentos.

No dossiê, escolher outra pessoa em uma parte já preenchida pede confirmação para reiniciar somente o rascunho daquela parte, evitando misturar documentos. Cancelar a edição recupera a ficha salva. O nome do cadastro é aproveitado; documentos e dados restantes precisam de conferência.

## Grafo imobiliário

1. Cadastre/confira o imóvel da própria empresa, com município, UF, bairro, área e preço anunciado.
2. Em Portal dos clientes → Contratos, selecione um participante com relacionamento “Comprador”. Preencha os campos contratuais. Em “Compra e venda de imóvel”, busque o imóvel de TGA pelo nome/código e informe o valor total do negócio, diferente de comissão ou receita.
3. Publicar o contrato não gera compra confirmada no grafo. A equipe registra a confirmação com data e evidência no fluxo já existente. Isso não equivale a escritura/registro, não executa assinatura e não muda a titularidade do imóvel.
4. Em `/plataforma/dados`, abra “Explorar imóveis e contratos confirmados”. Busque por código, título ou bairro. O desenho é resumido; a lista mostra até 50 imóveis do recorte com fonte e data. Refine quando houver mais resultados.
5. O valor anunciado e o valor contratual ficam separados. O último exige permissão financeira. Status “vendido”, anúncio removido ou contrato genérico não permitem deduzir comprador.
6. “Consultar comprador deste contrato” exige `dados.ler`, `portal.gerenciar`, `pessoas.ler` e `pessoas.ver_dados_completos` (ou administração). Registra auditoria no Portal, retornando somente nome, referência e vínculo cadastral quando existente. Nenhum CPF/contato é copiado ao grafo ou exportação.

O histórico municipal externo e a titularidade registral continuam desconhecidos sem fonte adequada. A tela não representa todas as transações de Tangará da Serra. Contratos sem vínculo explícito e imóveis fora do recorte são informados separadamente. A retirada/desativação de um cadastro não deve ser interpretada como transferência de propriedade.

## Verificações

`pnpm verificar`, `pnpm exec knip --include files,dependencies,unlisted,unresolved,binaries`, `pnpm test:prd` e `pnpm e2e:dossie`. Os dois runners apontam apenas para serviços locais e usam dados fictícios; nunca adaptar esses testes para produção com clientes reais. Não alterar migrations aplicadas nem ampliar permissões para fazer uma jornada passar.
