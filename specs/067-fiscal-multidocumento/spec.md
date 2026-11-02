# Fiscal da NossaCasa — implantação por etapas

## Consolidação em 02/11/2026

Base publicada `dd3aeb2e07ae6175a701f6a779af5f8335c39386` integrada, preservando a
manutenção do portal, documentos arquivados e controles de acesso. A especificação
passou de 065 para 067 para não colidir com a manutenção do portal. O commit fiscal
`88ee055` permanece ancestral. Esta integração local não equivale a merge do PR ou
publicação. Se a base publicada avançar, reconciliar novamente antes da candidata.

O usuário informou que os acessos fiscais ainda precisam ser providenciados.
Nenhum certificado, CSC, credenciamento ou contrato de provedor foi validado nesta
entrega. Não habilitar emissão real como consequência do cadastro declarativo.

### Próximas parcelas e critérios de aceite

1. Cadastro: histórico consultável, pendências e conferência de município/UF;
   preservar entradas em conflito e testar isolamento e concorrência.
2. NF-e/NFC-e: contrato do provedor escolhido, identificador único por operação,
   consulta após resposta incerta, estados explícitos e eventos suportados;
   comprovar ausência de duplicação e autorização com evidência válida.
3. NFS-e: conferir cobertura do estabelecimento e homologar o adaptador aplicável;
   configuração isolada não comprova conexão nem autorização.
4. Classificação em massa: prévia, divergências, revisão do responsável fiscal,
   aplicação versionada por operação e vigência; sugestões não aprovam tributação.
5. SPED: definir obrigação/período antes do leiaute; conciliar fontes, validar o
   arquivo e manter exportação, validação e transmissão como estados distintos.
6. Dino: replicar somente após validar o núcleo, com estabelecimento e permissões
   próprios. Os sete pedidos relatados precisam ser conferidos na origem.

Cada parcela exige testes, revisão independente, candidata e recibo de publicação.
O horizonte de 60 dias depende também dos acessos e da homologação externa; esta
parcela não implementa nem publica as capacidades descritas como próximas.

Desenvolver primeiro na NossaCasa; replicação para Dino posterior. Os sete pedidos relatados da Dino não são dados verificados da NossaCasa.

Etapa inicial: diagnóstico de prontidão por empresa e documento. Expor somente fatos de configuração e pendências; nenhuma credencial, nenhum indicador de conexão real sem teste, nenhum envio automático. NF-e/NFC-e, classificação em massa e SPED permanecem não implementados até seus respectivos contratos, testes e integrações. NFS-e existente tem ambiente e pendências reais, sem equivaler configuração a autorização fiscal.

Plano: função determinística de prontidão → testes de ausência/ambiente/requisitos → resumo protegido por fiscal.ler e empresa resolvida no servidor → painel acessível → verificar/CI/revisão. Sem migração ou dependência nova. Manter candidata do grafo isolada.

Tarefas: teste primeiro; projeção aditiva; interface; verificação completa; revisão. Próximas etapas: perfil regulatório por estabelecimento, adaptadores NF-e/NFC-e, classificação versionada em lote, NFS-e por autorizador aplicável e escrituração SPED definida com responsável fiscal. Produção fiscal somente após credenciamento, configuração segura e homologação verificável.

Validação da etapa inicial em 01/11/2026: testes de regra 3/3; navegador desktop/celular 2/2; verificar40/40; arquitetura950 módulos/3228 dependências; licenças20 workspaces. Nenhuma emissão, conexão à SEFAZ ou declaração transmitida. Diagnóstico ainda não publicado. Antes de publicar, integrar sobre a versão consolidada do grafo, revisar CI e conferir a candidata.

## Cadastro declarativo de implantação
Base publicada252 integrada localmente, sem alterar a branch de liberação. Novo cadastro por empresa para regime, UF, código municipal e inscrições; situação declarada de certificado/credenciamento/CSC, sem receber segredos. Rotas resolvem empresa no servidor; fiscal.ler para consulta, fiscal.configurar para alteração. Revisão otimista e histórico em transação. Declarações não alteram prontidão técnica, credenciais ou regras de emissão.

Testes: isolamento de tenant/empresa, rejeição de revisão antiga e de campos desconhecidos, permissão de leitura sem escrita, site inválido e ausência de emissão. Navegador testa salvar/recarregar. Validação completa40/40, arquitetura/licenças e Knip obrigatório aprovados. NF-e/NFC-e/SPED e classificação em massa seguem pendentes, sem promessa de conexão real nesta entrega.
Ensaio compilado com PostgreSQL descartável: 13 testes API, 2 CRM e 2 jornadas fiscais desktop/celular aprovados. A verificação aguarda a resposta efetiva de gravação, confere a revisão retornada e recupera os dados após recarga. Primeira tentativa do verificador não reconhecia resposta agrupada tRPC; corrigida no teste, sem mudar regras fiscais.
