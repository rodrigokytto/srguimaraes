# Acompanhamento

Marcações indicam correção e validação locais; não significam publicação em produção.
- [x] Base consolidada sem perder Portal, Construtora e Harvey
- [x] A01 registro honesto de envio
- [x] A02 leitura sem execução
- [x] A03 contato fora das URLs e logs
- [x] A04 aprovação e desfazer atômicos
- [ ] A05 versão publicada rastreável
- [x] A06 menu móvel acessível
- [ ] A07 armazenamento real
- [x] A08 cadastro manual de demanda
- [ ] A09 grafos e projeção explicados
- [x] A10 métricas comparáveis
- [ ] A11 bairros ausentes fora da vitrine
- [ ] A12 central com prioridades operacionais
- [ ] A13 fila e revisão de sugestões
- [ ] A14 central de conexões distinta das referências
- [ ] A15 estado de execução verificável
- [ ] A16 texto operacional sem arquitetura no fluxo
- [ ] A17 validar interface de Ótica consolidada
- [ ] A18 validar interface de Construtora consolidada
- [ ] A19 fiscal conectado ao atendimento sem ativação real
- [x] A20 agenda com responsável e acompanhamento
- [x] A21 cartões móveis de imóveis
- [ ] A22 navegação por trabalho/permissão
- [x] A23 hipóteses não apresentadas como fatos
- [ ] A24 transferência com origem e contexto
- [x] A25 identidade revisável por empresa
- [ ] A26 prévia de importação e estados de feed
- [ ] A27 desempenho medido e regressões
- [ ] Verificação consolidada e Git/PR

## Evidências desta rodada
- A01–A04: regressões de leitura, envio, privacidade e decisão transacional; 100 testes imobiliários, incluindo Postgres embutido com migrations reais.
- A06: navegador a 390×844, foco inicial em Fechar menu, Tab do último item volta ao primeiro, Escape devolve foco a Menu; conteúdo coberto sai da árvore acessível.
- A08/A20: cadastro fictício pela interface com próxima ação e reserva 23/10/2026 10h–11h; sem contato externo. Conflito, horário adjacente, isolamento e preservação de anotação testados no repositório Postgres.
- A13: comparação do texto de origem, filtros de origem/idade e carregamento progressivo; aprovação ainda confere assinatura no servidor.
- A19: referência de atendimento validada por tenant/empresa nos rascunhos, preservada na idempotência; provedor continua sem ativação.
- A21: cartões móveis conferidos visualmente; evidência em auditoria-2026-10-22/correcao-imoveis-mobile.jpg no diretório de trabalho.
- A25: C360 integrado com candidatos fracos sujeitos a revisão; 39 testes do módulo. Cérebro integrado com 60 testes, sem ativar provedor novo.
- A26: prévia sem gravação, códigos repetidos/erros e assinatura do arquivo; confirmação exige nova prévia se o conteúdo mudou.

## Validações que ainda impedem declarar os 27 itens encerrados
- A05/A07: publicar identificação da imagem, testar restauração/reinício em ambiente persistente isolado; a instalação publicada não foi substituída.
- A09: implementar/validar atualização por eventos com reprocessamento durável; a sincronização comandada e a explicação das duas visões estão disponíveis.
- A11: conferir a fila e revisar os registros reais sem normalização automática de bairros.
- A13/A14/A15: atribuição de revisores, responsável de conexão e evidência do agendador externo ainda não concluídos; os estados atuais não simulam essas capacidades.
- A17/A18: venda/baixa de estoque e obra/compra/medição/aprovação validadas pela interface. Ainda faltam laboratório, documentos, responsável e demais critérios; ver validacao-otica-construtora.md.
- A19/A24: validar a jornada completa atendimento → documento e portal → pedido na interface atualizada.
- A26: aceite de portal externo depende de contratação/configuração e retorno verificável; não é inferido do XML local.
- A27: medir Web Vitals em dispositivo/conexão definidos; o build fornece pesos dos arquivos, sem nota de desempenho inventada.

## Complemento após o primeiro envio ao Git
- Filtros públicos e revisão de qualidade usam a mesma regra de bairro ausente; dados originais são preservados.
- As contagens do painel não exibem percentuais entre eventos sem jornada/coorte comum.
- Grafo distingue consulta de atualização efetiva; conferência mostra imóveis novos, versões diferentes e registros da projeção ausentes na fonte.
- Entrada dos perfis especializados segue para seu módulo, evitando consultas imobiliárias desnecessárias.
- Nova regressão fiscal verifica vínculo de outra empresa antes de gravar. Fixture fiscal explicitamente bloqueia produção/homologação municipal não validada.
- Autorização específica recebida e cenários fictícios executados na interface local. Venda de R$ 320: estoque 7 → 6, pagamento pendente, sem nova baixa ao recarregar. Obra de R$ 100 mil: compra solicitada de R$ 5 mil e medição aprovada de R$ 20 mil; realizado permaneceu R$ 20 mil após recarregar. Relatório: validacao-otica-construtora.md.
