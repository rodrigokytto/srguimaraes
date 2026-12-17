# Autoridade de Carimbo do Tempo própria da Guimarães

A Guimarães deve solicitar, armazenar e verificar carimbos emitidos por uma ACT própria. O credenciamento é da pessoa jurídica operadora. Guimarães é a marca do produto. A titular indicada é a Vision 360 Innovations LTDA, representada por Rodrigo Ribeiro Gonçalves.

## Escopo e estado

| Etapa | Entrega | Critério de aceite |
| --- | --- | --- |
| Laboratório local | Geração de uma raiz de testes e um certificado exclusivo para carimbo, emissão e validação RFC 3161 por OpenSSL | A consulta e o arquivo originais conferem. Arquivo alterado, resposta de outra consulta, política recusada e cadeia diferente falham |
| Preparação institucional | Requerimento, identificação da pessoa jurídica, documentação do Anexo IV, relatório de auditoria pré-operacional, comprovante da tarifa, Declaração de Práticas de Carimbo do Tempo (DPCT) e Política de Carimbo do Tempo (PCT) | Documentos revisados e assinados pelo representante legal. Protocolo recebido pelo ITI |
| Infraestrutura de emissão | Servidor de Carimbo do Tempo (SCT) com requisitos de homologação aplicáveis, chave em módulo de segurança criptográfico, rede e operação segregadas, trilha de auditoria e recuperação | Cadeia e equipamento aceitos, testes de interoperabilidade e recuperação executados. A emissão é interrompida quando o alvará de sincronismo perde validade |
| Credenciamento e operação | Auditoria pré-operacional, decisão do ITI, vínculo à Rede de Carimbo do Tempo e procedimentos operacionais | Credenciamento publicado e SCT com certificado, política e alvará válidos. Auditoria periódica incorporada à operação |
| Integração com a Guimarães | Cliente RFC 3161 compartilhado por Compras e Documentos. Token separado para o PDF final, com download no verificador público | Um pedido e um envelope fictícios são finalizados e carimbados. Evidência persistida e recuperada após reinício. Verificador independente confirma os bytes, a política e a cadeia |
| Produção | Ativação gradual, métricas de disponibilidade e latência, alertas sobre certificado e alvará, procedimento de suspensão e rotação | Primeira emissão oficial comprovada com evidência verificável e estado fiel na interface |

O laboratório e a integração da aplicação foram implementados. A verificação avulsa em Compras exige o OID da política configurada. Documentos exige armazenamento persistente do PDF e ação de operador com permissão de envio, depois da finalização. O protocolo no ITI e o ambiente de emissão oficial estão pendentes.

## Fluxo proposto

1. Compras envia o SHA-256 da versão persistida. Documentos envia o resumo calculado sobre os bytes exatos da evidência a proteger. A solicitação RFC 3161 leva o resumo, a política e um nonce. O arquivo original fica na Guimarães.
2. O SCT recebe a consulta, aplica a política, confere o estado de sincronismo e emite um token com número de série único. A operação mantém evidência auditável, inclusive em failover e após restauração.
3. A Guimarães verifica assinatura, cadeia, política, integridade e nonce antes de confirmar a emissão. Preserva a consulta original, a resposta, a versão protegida e os dados necessários à verificação histórica. A reemissão deve recuperar o token já persistido quando a versão é a mesma.
4. O verificador distingue horário interno, carimbo pendente e carimbo oficial verificado. Testes cobrem alterações nos bytes, troca do token entre envelopes, certificados revogados conforme a política, política diferente e falha de sincronismo.
5. Em Documentos, o token separado usa o hash do PDF final, sem reescrever o arquivo ou o selo de assinatura. O verificador público disponibiliza o token e a política. A validação independente usa o PDF final, o token e a cadeia de confiança da ACT.

O cliente de Compras já usa `NOSSA_GUIMARAES_ACT_ENDPOINT`, `NOSSA_GUIMARAES_ACT_POLITICA_OID`, `NOSSA_GUIMARAES_ACT_CONFIANCA_PEM` e, se exigido, `NOSSA_GUIMARAES_ACT_AUTORIZACAO`. Na ativação oficial, o serviço web recebe apenas as configurações de consumo e confiança. A chave de emissão permanece no ambiente do SCT. Definir com a AC e o ITI o perfil, a cadeia, os requisitos de equipamento e a conectividade do SCT antes de provisionar a infraestrutura do emissor. As instalações operacionais da ACT devem estar no Brasil.

## Ensaio local

Pré-requisito: Bash e OpenSSL 3 ou superior.

```bash
bash scripts/laboratorio-carimbo-tempo.sh /tmp/guimaraes-act-evidencias
openssl ts -verify \
  -in /tmp/guimaraes-act-evidencias/resposta.tsr \
  -queryfile /tmp/guimaraes-act-evidencias/consulta.tsq \
  -CAfile /tmp/guimaraes-act-evidencias/raiz.pem
```

Escolha um diretório de saída novo a cada execução. O script usa documento fictício, cadeia efêmera e OID reservado para exemplos. As chaves são removidas ao final e o diretório de evidências contém apenas material de teste verificável. A raiz efêmera deve permanecer fora da configuração de produção.

## Documentação do ITI

- [Fila de credenciamento de ACTs](https://fila.iti.gov.br/ajuda/outras)
- [Formulário de solicitação de credenciamento de ACT](https://www.gov.br/iti/pt-br/central-de-conteudo/ade-icp-03-g-v-1-0-form-de-sol-de-credenciamento-para-desenvolver-atividades-de-ac-do-tempo-pdf)
- [DOC-ICP-03 consolidado e série DOC-ICP-11 a 14](https://www.gov.br/iti/pt-br/assuntos/legislacao/documentos-principais/)
