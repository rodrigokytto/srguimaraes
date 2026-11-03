# Plano

1. Modelo de vídeos e ficha opcional, migração aditiva e leitura/gravação no repositório.
2. Rotas autenticadas de sessão e blocos, GCS privado com credencial da conta de serviço; leitura em streaming vinculada ao anúncio.
3. Editor, galeria pública, detalhes e diagnóstico de preenchimento.
4. Testes de autorização, publicação, retomada, contêiner, persistência, compatibilidade e navegador; verificação geral.
5. Comparação de referências oficiais e plano incremental de dados e decisões, sem incorporar dependências novas.

Arquitetura: composição na API usa entradas públicas dos módulos e registros RLS de integrações; modelo do imóvel permanece no schema imobiliaria. Não há alteração de permissões existentes nem novo serviço pago externo ao GCP.
