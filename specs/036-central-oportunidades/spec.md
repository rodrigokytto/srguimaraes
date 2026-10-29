# Central integrada de oportunidades de negócios

## Objetivo
Converter carteira, estoque, sinais regionais e operação em oportunidades acompanhadas para imobiliária e construtora, com fonte, responsável, prazo, qualificação, proposta, contrato e resultado. Preservar os módulos atuais e o limite de acesso por tenant, empresa e perfil.

## Frentes
Recuperação da carteira; captação por demanda identificada; retomada de propostas; venda de unidades; administração de locações; atendimento empresarial; obras privadas; licitações; planejamento público; serviços complementares; terrenos e permutas; proteção de margem.

## Critérios de aceite
- Central própria em /plataforma/negocios, seleção de empresa autorizada e filtros de frente/etapa/responsável.
- Fontes internas automáticas para carteira/estoque; construtora expõe publicamente diagnóstico comercial e operação. Integrações não consultam schemas alheios.
- Sinais públicos viram candidatos para análise, nunca contratos disponíveis presumidos. Falhas de fonte preservam o último sucesso e bloqueiam avanço de candidatos não conferidos.
- Captação usa pessoas canônicas distintas; pedidos sem identidade não são contados como compradores distintos. Não expõe dados de clientes entre empresas.
- Cada oportunidade tem origem estável, validade, histórico, responsável e prazo. Repetição ou concorrência não duplica; atualização de evidência exige nova revisão; retirada da fonte preserva histórico.
- Qualificação exige critérios próprios de cada frente, evidência e responsável ativo. Terrenos exigem titularidade, urbanismo, ambiente, demanda e orçamento conferidos; nenhum parecer é fabricado.
- Proposta registra receita esperada e custos estimados separadamente do preço de referência. Não calcula probabilidade de fechamento.
- Contrato exige confirmação documentada, referência e valor da receita própria. Recebimento/custo manual exige evidência, data, chave única e permissão financeira; estorno é rastreável, não apaga movimento. Liquidação bancária não é presumida. Contrato do portal pode ser consultado por serviço autorizado, sem duplicar sua receita no livro manual.
- Indicadores separam sinais, propostas, contratos, estimativas, recebimentos e custos; nenhuma soma de VGV ou investimento público vira faturamento. Margem manual é identificada como resultado declarado pela equipe.
- Nenhum contato, coleta externa, pagamento, emissão fiscal ou publicação de oferta é executado por leitura da central. Ferramenta de agente somente de leitura com as mesmas permissões.
- Testes unitários e de rotas, PostgreSQL real com papel restrito e RLS, jornadas desktop/celular e verificação completa antes da publicação.
