# Plano

TypeScript, tRPC, React e RepositorioRegistros no schema integracoes existente; sem nova dependência ou migration. Constituição: tenant/RLS, sem acesso cruzado, sem dados sensíveis, ferramenta de agente somente leitura, pontuação determinística. Gates atendidos.

1. Escrever testes antes do coletor e da qualificação.
2. Serviço de empresas públicas com entrada minimizada, CNPJ validado, geografia exata e datas verificadas; páginas de 512, até quatro por execução, limite de corpo e timeout. Cursor opaco apenas na origem fixa, sem redirects. Snapshot da RFB por data separada da observação.
3. Integrar router e ControleColetas já autenticado. Cada empresa acessa seus próprios registros; coleta inicialmente ligada para a empresa pelo operador após conferir finalidade.
4. Serviço comercial publicado pelo SDK; CRM consome sinais qualificados, não tabelas. Projeção de empresas no grafo via callback de composição.
5. Tela em Integrações, filtros/pendências/retomada e supressão. Testes de API e E2E. pnpm verificar e test:prd, CI, candidata sem tráfego, homologação e publicação por revisão exata com backup.
