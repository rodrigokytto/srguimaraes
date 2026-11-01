# Fiscal da NossaCasa — implantação por etapas

Desenvolver primeiro na NossaCasa; replicação para Dino posterior. Os sete pedidos relatados da Dino não são dados verificados da NossaCasa.

Etapa inicial: diagnóstico de prontidão por empresa e documento. Expor somente fatos de configuração e pendências; nenhuma credencial, nenhum indicador de conexão real sem teste, nenhum envio automático. NF-e/NFC-e, classificação em massa e SPED permanecem não implementados até seus respectivos contratos, testes e integrações. NFS-e existente tem ambiente e pendências reais, sem equivaler configuração a autorização fiscal.

Plano: função determinística de prontidão → testes de ausência/ambiente/requisitos → resumo protegido por fiscal.ler e empresa resolvida no servidor → painel acessível → verificar/CI/revisão. Sem migração ou dependência nova. Manter candidata do grafo isolada.

Tarefas: teste primeiro; projeção aditiva; interface; verificação completa; revisão. Próximas etapas: perfil regulatório por estabelecimento, adaptadores NF-e/NFC-e, classificação versionada em lote, NFS-e por autorizador aplicável e escrituração SPED definida com responsável fiscal. Produção fiscal somente após credenciamento, configuração segura e homologação verificável.

Validação da etapa inicial em 01/11/2026: testes de regra 3/3; navegador desktop/celular 2/2; verificar40/40; arquitetura950 módulos/3228 dependências; licenças20 workspaces. Nenhuma emissão, conexão à SEFAZ ou declaração transmitida. Diagnóstico ainda não publicado. Antes de publicar, integrar sobre a versão consolidada do grafo, revisar CI e conferir a candidata.

## Cadastro declarativo de implantação
Base publicada252 integrada localmente, sem alterar a branch de liberação. Novo cadastro por empresa para regime, UF, código municipal e inscrições; situação declarada de certificado/credenciamento/CSC, sem receber segredos. Rotas resolvem empresa no servidor; fiscal.ler para consulta, fiscal.configurar para alteração. Revisão otimista e histórico em transação. Declarações não alteram prontidão técnica, credenciais ou regras de emissão.

Testes: isolamento de tenant/empresa, rejeição de revisão antiga e de campos desconhecidos, permissão de leitura sem escrita, site inválido e ausência de emissão. Navegador testa salvar/recarregar. Validação completa40/40, arquitetura/licenças e Knip obrigatório aprovados. NF-e/NFC-e/SPED e classificação em massa seguem pendentes, sem promessa de conexão real nesta entrega.
Ensaio compilado com PostgreSQL descartável: 13 testes API, 2 CRM e 2 jornadas fiscais desktop/celular aprovados. A verificação aguarda a resposta efetiva de gravação, confere a revisão retornada e recupera os dados após recarga. Primeira tentativa do verificador não reconhecia resposta agrupada tRPC; corrigida no teste, sem mudar regras fiscais.
