# Revisão do escopo pelo anexo — 02/11/2026

## Estado verificável
Fonte de locação: eba2da23, PR108; implementada e testada localmente, publicação ainda sem recibo neste chat. Fiscal180/PR99 permanece separado. Não declarar qualquer dessas parcelas em produção sem recibo. Domínio em uso: nossaguimaraes.kytto.com.br; anexo cita guimaraes.kytto.com.br, sem autorizar mudança de domínio.

## Decisões novas
Banco é o único parceiro financeiro desta jornada: Sicredi/Sicoob primeiro, BB/Inter depois; CNAB por leiaute/versionamento homologado de cada banco. Não reutilizar gateways legados como solução para o novo requisito. Não desligar serviços legados sem plano de transição. Assinatura própria, sem contratação de plataforma externa. IA fora do caminho financeiro e apenas GCP, com custo registrado e revisão das extrações.
Preço R$1,90 e custo máximo R$1,20 são metas, não tarifa contratada ou medida. Não prometer que arquitetura garante tarifa bancária. Tarifas efetivas, custo operacional variável e volume precisam de evidência antes da aprovação comercial.

## Mapa curto de telas e módulos
| Rota | Base | Reaproveitamento / falta |
| --- | --- | --- |
| /plataforma/cliente-360 e /:id | mod-pessoas, mod-crm | pessoas, ficha, histórico, documentos; falta ligar todas as partes ao contrato locatício |
| /plataforma/documentos | mod-documentos; Dossies | condições, garantia declarada, inquilino/fiador, checklist; conectar ao contrato operacional |
| /plataforma/captacao | CaptacaoCorretor, ColetaDocumento, PWA | coleta e rascunhos; vistoria offline entrada/saída não comprovada |
| /plataforma/portal-clientes | mod-portal | contratos versionados, cobranças, conciliação, chamados; mensalidades no PR108 |
| /cliente | PortalCliente | acesso individual e documentos; falta prestação específica por proprietário |
| /plataforma/fiscal | mod-fiscal/FiscalGrupo | NFS-e e recibos; falta evento de taxa de administração e autorizador direto aplicável |
| /plataforma/credito | Mesa de Crédito | análise/simulação; vínculo inquilino/fiador e finalidade a completar |
| /plataforma/construtora/inteligencia | mod-construtora | PostgreSQL SINAPI quando há banco; alegação de dados fictícios produtivos não confirmada |

## Persistência atual
imobiliaria.imovel: packages/mod-imobiliaria/src/schema.ts e migrations. Pessoas/Cliente360: packages/mod-pessoas/src/schema.ts e migrations0001/0002; CRM em schema próprio. Portal e fiscal usam schema por módulo e tabela registro com tenant_id, empresa_id, tipo e payload. Documentos têm migrations próprias. Repositório aplica RLS por tenant e filtro de empresa nos serviços; isso não equivale às tabelas normalizadas propostas no anexo. Novas tabelas locacao_contrato/parte/lancamento/cobranca/repasse/indice/vistoria/dimob exigem migrations versionadas, escopo empresarial obrigatório e testes reais. Não duplicar cobrança antiga sem migração/vínculo definido.

## Matriz de lacunas
| Exigência | Estado observado | Entrega |
| --- | --- | --- |
| Contrato, partes, imóvel e contas | contrato genérico e dossiê separados; modelo completo pendente | 1 |
| Modelos contratuais | geração documental parcial; falta versão integrada e revisão | 1 |
| Boleto/Pix banco direto | não implementado; APIs gateways não satisfazem | 1 |
| Baixa automática | conciliação existente; eventos bancários diretos pendentes | 1 |
| Régua D-3 a D+10 | canais existentes; agenda/consentimento/limites/retentativa específicos pendentes | 1 |
| Área inquilino / segunda via | área existente; segunda via depende da cobrança bancária | 1 |
| Taxa/rateio/repasse | cálculo determinístico existente; fechamento e execução pendentes | 2 |
| Extrato/OFX e conciliação | financeiro interno existe; extrato direto e importação OFX pendentes | 2 |
| NFS-e da taxa | módulo fiscal existe; integração direta e fato gerador pendentes | 2 |
| Assinatura contrato/laudo | envelope e verificação próprios existem; ligação da versão e sequência completa a conferir | 3 |
| Vistoria offline e comparativo | coleta móvel existe; jornada de vistoria não implementada | 3 |
| Seguro incêndio | sem contratação/serviço comprovado | 3 |
| Reajuste/rescisão | funções de cálculo existentes; índices persistidos e ciclo operacional pendentes | 4 |
| Juros/multa/acordos | operação integrada pendente | 4 |
| IRRF/informe/DIMOB | apuração/leiaute/validação oficial pendentes | 4 |
| Saúde da locação | nova parcela: indicadores internos; banco, webhook e repasse explícitos como não monitorados |
| IA migração/comparativo | assistentes existem; extração específica, avaliação e custo pendentes | apoio |

Chamados de manutenção e esteira documental já têm base; integrar locação e canais. Conta digital própria, repasse garantido, fiança própria e temporada ficam no backlog proposto, sem implementação até confirmação da separação ambígua do anexo.

## Plano das quatro entregas
1. Contrato/cobrança: schema locatício e partes com vínculo Cliente360/imóvel; rotas tRPC protegidas; editor progressivo, checklist e saúde; contrato de BancoProvider e Sicredi/Sicoob; armazenamento Secret Manager por empresa; sandbox; eventos, tarefas idempotentes e segunda via. Riscos: convênio, tarifa, leiaute, migração e autorização bancária. Não habilitar geração real sem esses requisitos.
2. Repasse: fechamento por competência e recebimentos; rateio conservando centavos; despesas/autorização; Pix com consulta após resposta incerta; extrato e área do proprietário; taxa/NFS-e direta. Riscos: saldo disponível, estornos, titularidade e conta destinatária.
3. Assinatura/vistoria: envelope ligado à versão; identidade/evidência; laudo com mídia/hashes offline; comparação e revisão; seguro apenas com evidência contratual. Riscos: sincronização, privacidade e comprovação da modalidade de assinatura.
4. Ciclo/fiscal: fonte oficial persistida de índices, reajuste, rescisão/acordo; IRRF versionado; DIMOB/informe rastreáveis; validação no programa oficial. Riscos: obrigação/exercício e tabelas fiscais.
Semanas do anexo são planejamento condicionado a acessos e validações, não compromisso automático.

## Aceite final ainda NÃO alcançado
Contrato real autorizado, assinatura, vistoria, dois pagamentos reais, repasse líquido, NFS-e e reajuste simulado; DIMOB aceito pelo programa oficial; acesso móvel das partes; custo efetivamente medido; isolamento e auditoria. Nenhum dado fictício em produção. Pagamentos não serão efetuados apenas para marcar teste como concluído.

## Segurança e pendências transversais
Revisar auditoria de todas as leituras financeiras/documentais (trilha atual não cobre automaticamente esse requisito inteiro). Confirmar criptografia e política de chaves/armazenamento, acesso por finalidade e retenção. Não levar fiador/locatário a outro tenant ou empresa por padrão. Certificação jurídica de assinatura e base legal devem ser conferidas com os responsáveis, não inferidas de testes de código.

## Fontes oficiais consultadas
- Sicredi acesso comercial+técnico: https://developers.sicredi.com.br/public/docs/como-obter-acesso-%C3%A0-api-de-cobran%C3%A7a
- Sicredi produtos/homologação: https://developers.sicredi.com.br/public/docs/general-information
- Sicoob integração: https://www.sicoob.com.br/web/sicoob/servicos-empresa/-/asset_publisher/lPNqdz0jZZX1/content/id/166036588
- Sicoob CNAB240: https://www.sicoob.com.br/web/sicoob/recebimentos-empresa/-/asset_publisher/aa9Fy29OPZ92/content/id/263102658
- DIMOB: https://www.gov.br/pt-br/servicos/declarar-atividades-imobiliarias

## Dependência confirmada pelo usuário
Em02/11/2026 o usuário confirmou que ainda não possui convênio/API Sicredi/Sicoob. Não há habilitação bancária nem homologação real nesta etapa. Saúde da locação é uma projeção das mensalidades internas autorizadas, sem nova persistência; por isso esta parcela não exige migration nem cria tabela paralela. As migrations locatícias normalizadas continuam pendentes na Entrega1.
