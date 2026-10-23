# Plano — Microsoft Agent Framework e GraphRAG

Branch codex/microsoft-ia-20261022 · especificação spec.md. **Status: desenho proposto; gate de licença bloqueia implementação/ativação.**

## Resumo e contexto técnico
Aplicativo TypeScript/Fastify/tRPC/React existente permanece autoridade de usuário, tenant, empresa, permissões, ferramentas, orçamento e auditoria. Serviço Python3.12 isolado usa os dois pacotes oficiais fixados; não adicionar dependências pesadas ao processo Node. Nomes e telas em português. Execuções de equipe são workflows reais do MAF; indexação e consulta usam API real GraphRAG.

Corpus inicial limitado a dados públicos e agregados autorizados, com manifesto de fontes e sem cadastro pessoal/saúde. Nada de importar automaticamente todo banco. Armazenamento de índice/cache/vetores/Parquet separado por tenant/empresa/snapshot, selecionado por identificadores gerados no backend, nunca por caminho enviado pelo navegador. Não compartilhar índice para filtrar só depois da consulta.

Modelo continua próprio/GCP; preferir ponte autenticada ao Cérebro para reter moderação, orçamento e rastros por empresa. Serviço Python sem ferramentas de shell, URLs arbitrárias, acesso a segredos de bancos ou autorização para efeitos comerciais. IAM privado com identidade do serviço atual, sem exposição pública de execução. Armazenamento e recursos medidos em pequena candidata antes de fixar dimensionamento; nenhuma estimativa de memória apresentada como medida.

## Constituição — gates
- Módulos e eventos/serviços: projeto preserva fronteiras; adaptadores em apps/api, não leitura de tabelas cruzadas.
- Tenant/RLS e minimização: obrigatórios em jobs/manifesta/caches/consultas.
- Ferramentas e aprovação: nenhuma ação financeira/comercial nova; executor respeita permissão e auditoria.
- Testes antes: testes de contrato, isolamento, limites e erros antes da implementação; execução com pacotes reais antes de alegar ativação.
- **Licença: FAIL comprovado. ConstituiçãoVI recusa MPL; três dependências obrigatórias contêm MPL. Outras permissivas não constam da enumeração estrita. Exceção proposta em licencas-proposta.md, não aplicada. Não seguir à implantação enquanto não resolvida expressamente.**
- StackPython foi pedido indiretamente pelos projetos; isolamento evita reescrever o SaaS e prejudicar entrega paralela.

## Estrutura proposta
apps/microsoft-ia: runtime Python e testes reais MAF/GraphRAG; lock e notices auditados.
apps/api/src/microsoft-ia: adaptadores, escopo, limite, orçamento, registro e rotas protegidas.
apps/site-imobiliaria/src/plataforma: painel de motores/equipes/conhecimento integrado ao Cérebro e às automações.
infra/gcp: imagens separadas, IAM privado, indexação como job, candidata sem tráfego, reversão independente.

## Fluxo
1. Backend autoriza fontes/escopo e cria snapshot minimizado e manifesto.
2. MAF coordena coleta autorizada, analista, revisor e síntese; cada chamada do modelo respeita orçamento/limites e cada efeito comercial permanece proibido.
3. GraphRAG indexa snapshot; só publica versão se todas as etapas terminam sem erro e citações se resolvem.
4. Consulta referencia versão exata; resposta usa contexto retornado pelo GraphRAG e cita documentos reais. Falha ou base insuficiente fica explícita.
5. UI mostra execução, fontes, estado, limites e custo em R$; configuração sem execução não vira selo de ativo.

## Validação e entrega
Testes Python com frameworks reais e callback local substituto, contratos tRPC, RLS/Postgres real se schema mudar, regressões pnpm verificar/test:prd, auditoria integral do artefato Linux e scanner/SBOM. Depois imagem candidata, teste autenticado e corpus público pequeno, seis checks técnicos no código exato e promoção por origem/etag. Nenhum deploy/serviço novo foi executado nesta etapa.
