# Cobertura dos modelos recebidos

| Modelo / seção | Implementação |
| --- | --- |
| Ambos: nome, CPF, RG, profissão, contato, residência | Campos privados do proprietário na ficha; leitura exige vínculo de empresa e dados completos |
| Ambos: cônjuge e qualificação | Seção condicional com nome, CPF, RG, profissão, contato e residência |
| Ambos: foto, chave, data, código, tipo, valor | Campos de captação e fotos privadas por pessoa/empresa/processo |
| Ambos: matrícula, escritura/título e comprovantes | Anexo por tipo, separado entre recebido e aprovado; revisão no módulo Documentos |
| Ambos: terreno e construção, descrição e captador | Campos próprios, com histórico de versões |
| Venda: proposta, pagamento e comissão | Proposta interna, formas de pagamento e percentual negociado; modelo sugere 5% somente mediante aplicação explícita |
| Locação: Energisa/SAMAE e foto do medidor | Campos de UC e tipo de anexo próprio |
| Locação: condomínio, IPTU, pintura e declarações de renda | Valores, responsável, formas de cobrança e respostas explícitas sim/não/a confirmar |
| Locação: banco, agência, conta e Pix | Tipo financeiro `comprovante_bancario`, com campos de revisão próprios; campos estruturados anteriores preservados sob portal.financeiro; valores fora do grafo e do modelo |
| Ambos: autorização | Minuta preenchida da versão salva, comissão/condições, intermediadora e texto de privacidade revisados; impressão / salvar PDF pelo navegador |
| Ambos: assinatura | Autorização anexada é revisada; pedido ao módulo existente fica aguardando provedor. Não há conclusão fictícia de assinatura |

## Automação e limites verificados

Preenchimento assistido usa apenas campos vazios do cadastro atual; a equipe confirma se o cliente é o proprietário. Dados do modelo Guimarães podem ser aplicados explicitamente para revisão, sem presumir comissões da locação nem alterar a política de retenção do sistema. Mudança de versão mantém histórico. O assistente do PR #69 utiliza a contagem das pendências reais da captação, sem receber conteúdo privado.

A minuta não replica a diagramação do PDF original nem funciona como documento já assinado. O texto é apresentado como minuta a conferir, incluindo as condições negociadas. A cláusula de privacidade fornecida precisa ser confirmada para o processo; o prazo de 180 dias do modelo não muda automaticamente a retenção por tipo de documento.

O OCR local já publicado é preservado. A assinatura externa permanece aguardando provedor real. Documentos exige armazenamento privado em produção, conforme o bloqueio existente, que foi preservado. Quando o módulo está desligado, a tela explica a indisponibilidade; não tenta simular upload. A publicação deve preservar o bucket privado já configurado. Documentos nativo só será ativado após a conferência de armazenamento, permissões e candidata. Nenhum provedor de assinatura é simulado.
