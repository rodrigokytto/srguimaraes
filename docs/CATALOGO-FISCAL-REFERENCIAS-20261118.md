# Catálogo fiscal ERP — contrato sugerido

**Data da pesquisa:** 18/11/2026
**Escopo:** cadastro de produtos, materiais e serviços preparado para futura emissão de NF-e, NFC-e e NFS-e. **Nenhum documento foi emitido ou transmitido.** As recomendações abaixo são referência para o emissor; o escopo implementado e seus limites constam em `CATALOGO-ERP-OPERACAO.md`.

## Regra de desenho

O cadastro deve separar identidade comercial de regra fiscal. Um mesmo item pode ter CFOP, CST/CSOSN, tratamento de ICMS, PIS/COFINS, IPI e IBS/CBS diferente conforme estabelecimento, UF de origem/destino, tipo de operação, regime tributário, consumidor final, período e documento. Portanto, manter `contextoFiscal`, `vigenciaInicio`, `vigenciaFim`, `fonteTabela`, `versaoRegra` e `statusRevisao` nas parametrizações; não gravar uma alíquota “universal” no item.

O item deve ter `tipo = PRODUTO | SERVICO`, sem ambiguidade. O cadastro pode bloquear uma emissão quando faltar classificação fiscal, mas não deve preencher código ou alíquota por aproximação da descrição.

## Contrato mínimo para produto/material — NF-e/NFC-e

Campos do item:

- `codigoInterno` único, `descricao`, `ativo`, `unidadeComercial` (`uCom`), e identificação de controle/estoque;
- `ncm`, validado na tabela oficial. O leiaute admite NCM com 8 dígitos ou, em hipóteses previstas, apenas o capítulo com 2 dígitos; para mercadoria real, preferir o NCM completo e exigir revisão quando houver somente capítulo [1];
- `gtinComercial`/`cEAN` e `gtinTributavel`/`cEANTrib`, quando existirem. Aceitar somente GTIN-8, 12, 13 ou 14; ausência deve ser representada como ausência, nunca como GTIN inventado [1];
- `unidadeTributavel` (`uTrib`) e fator de conversão comercial→tributável. Na emissão, preservar também quantidade e valor unitário comercial e tributável (`qCom`, `vUnCom`, `qTrib`, `vUnTrib`) e valor bruto (`vProd`) [1];
- `cest`, quando a mercadoria estiver sujeita; `cProdANP`, medicamento, combustível ou outros grupos específicos somente quando aplicáveis e respaldados pela respectiva tabela;
- perfis por contexto para `CFOP`, origem da mercadoria, `CST`/`CSOSN` de ICMS, CST de IPI, PIS e COFINS. Esses códigos são regras da operação, não devem ser tratados como atributo imutável do produto;
- perfil IBS/CBS descrito na seção abaixo.

Na linha do documento, controlar ainda desconto, frete, seguro, outras despesas e `indTot`. O catálogo não deve confundir preço comercial com base tributável: bases, reduções e valores devem ser calculados pela regra da operação e pela versão vigente.

## Contrato mínimo para serviço — NFS-e

Campos do serviço:

- `codigoInterno`, `descricao`, unidade de cobrança e preço/forma de medição;
- código de tributação nacional do serviço (`cTribNac`) e, quando exigido pelo município, código de tributação municipal (`cTribMun`);
- `cNBS`/NBS quando aplicável, sem usar NBS como substituto do código municipal ou nacional de tributação;
- município do prestador e local da prestação/incidência, com códigos IBGE conforme o leiaute aplicável; tomador, destinatário e endereços devem ser dados da operação, não apenas do cadastro do serviço;
- perfil de ISSQN: exigência de ISS, retenção, regime e demais opções condicionais. Não preencher alíquota de ISS por padrão;
- perfil IBS/CBS com `cIndOp`, `CST` e `cClassTrib`, versionado por operação e data. A NT de NFS-e define `cIndOp` com 6 posições e os códigos de situação/classificação no grupo de tributos [4]; `vServ`, descontos e bases ficam na emissão.

Para os cenários imobiliários do ERP, deixar grupo condicional para imóvel/locação/condomínio: município do imóvel, endereço, inscrição imobiliária quando houver, CIB, percentual de copropriedade, valor total da operação e descontos. A NT009 traz esses campos e regras específicas para locação, condomínio e unidades imobiliárias [4].

Não automatizar a classificação pela correlação publicada no Anexo VIII do portal NFS-e: o próprio portal informa que ela é trabalho inicial, ainda em desenvolvimento, e que não há regras de negócio baseadas nela em piloto ou produção [3]. Usá-la, no máximo, como sugestão pendente de revisão fiscal.

## IBS/CBS e classificação tributária em 2026

Para NF-e/NFC-e, a NT 2025.002 coloca no nível do item o grupo IBS/CBS, com `CST` de 3 dígitos e `cClassTrib` de 6 dígitos, além dos grupos de base, alíquota e valores quando exigidos. A validação depende dos indicadores da tabela oficial; não basta armazenar apenas uma descrição textual [2].

Para NFS-e, manter o equivalente no contexto da DPS: `cIndOp`, `CST`, `cClassTrib` e, somente quando o CST/classificação exigir, os grupos detalhados de IBS/CBS [4]. O cadastro deve guardar a versão da tabela, início/fim de vigência e se o código é permitido para NF-e, NFC-e ou NFS-e.

O Informe Técnico 2025.002 v1.60, publicado em junho de 2026, informa as tabelas oficiais de `cClassTrib`, CST, crédito presumido e alíquotas padrão. Para 2026, registra como referência padrão 0,1% de IBS estadual, 0% de IBS municipal e 0,9% de CBS; isso **não é autorização para copiar essas taxas para todos os itens**. A incidência efetiva depende da classificação, operação, regime, redução, diferimento e legislação aplicável. Consumir as tabelas oficiais atualizadas ou um motor fiscal; nunca inferir a alíquota da descrição, NCM ou NBS [2].

Na NT 2025.002 v1.50 consultada, a regra de validação em produção do grupo IBS/CBS está prevista para NF-e de emitente no regime normal (`CRT=3`) a partir de 03/08/2026; para Simples Nacional/MEI, a implantação indicada é a partir de 04/01/2027, com exceções por operação. Isso exige que o ERP trate regime e data, em vez de assumir que todos os emitentes têm o mesmo bloqueio [2].

## Validações estruturais obrigatórias

1. `tipo` é exclusivo; bloquear NCM como classificação de serviço e não usar NBS para classificar mercadoria.
2. Validar formato, existência, vigência e documento permitido de NCM, GTIN, CEST, CFOP, CST/CSOSN, cTribNac, cTribMun, NBS, CST-IBS/CBS e `cClassTrib` contra tabelas versionadas. Para IBS/CBS, verificar também que o par CST–`cClassTrib` é compatível e que os indicadores permitem/exigem/vedam os grupos detalhados.
3. Exigir descrição e unidade; exigir quantidade positiva na linha; aceitar valores monetários não negativos; preservar precisão decimal, conversões e arredondamento conforme o leiaute.
4. Não aceitar GTIN com tamanho inválido, NCM fora do domínio, código municipal inexistente ou `cClassTrib` fora da vigência. Itens pendentes podem ficar em rascunho, mas devem ser bloqueados para emissão.
5. Toda regra tributária deve ter origem, versão, vigência e revisão responsável. Alíquota ausente é estado pendente, não `0`.
6. A emissão deve revalidar o cadastro no contexto real: emitente, estabelecimento, destinatário/tomador, UF/município, operação, regime, data e modelo do documento.

## Limites e aceite

Esse cadastro melhora consistência e prepara o XML, mas **não garante autorização**. Autorização também depende de credenciamento, certificado, CNPJ/IE/IM, habilitação do emitente e destinatário, ambiente, schema, regras da SEFAZ ou município e consistência da operação. Qualquer classificação tributária ambígua deve ser encaminhada para validação contábil/fiscal. Esta nota não substitui legislação, tabela oficial ou homologação e não executa emissão.

## Fontes oficiais consultadas

As fontes foram limitadas ao Portal Nacional da NF-e e ao portal oficial da NFS-e; os links abaixo são os documentos técnicos usados para o contrato.

[1]: https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=sddBHHvutwY= "Portal NF-e — Nota Técnica 2013.005, leiaute e preenchimento de produtos/serviços"

[2]: https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=pD4YrecPV6s= "Portal NF-e — Nota Técnica 2025.002 v.1.50, adequações NF-e/NFC-e para a RTC"

[3]: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc "gov.br NFS-e — RTC, documentação técnica, anexos e status de implantação"

[4]: https://www.gov.br/nfse/pt-br/biblioteca/documentacao-tecnica/rtc/nota-tecnica-009-se-cgnfs-e-v-1-01.pdf "gov.br NFS-e — Nota Técnica SE/CGNFS-e nº 009 v.1.01, leiaute NFS-e e IBS/CBS"

**Link oficial complementar indicado pelo Portal NF-e para as tabelas 2026:** [Informe Técnico 2025.002 v.1.60 — CST, cClassTrib e alíquotas](https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=jxTMMQeEVM8=).
