# Plano
1. Conector próprio na composição da API; contratos estritos, segredo por referência e host Graph fixo. Nenhuma dependência nova.
2. Reutilizar RepositorioRegistros de integrações, com tenant/empresa e chave determinística; sem migration.
3. Publicar somente evento de vínculo com IDs para CRM. Preservar o handler imobiliário legado; funil do lead social deve usar o negócio configurado.
4. Configuração inicial restrita ao operador da instalação, sem credenciais em arquivo. Desabilitado quando ausente.
5. Testes adversariais e de repetição antes do código. Verificações completas antes do PR. Não publicar sem consolidar o que estiver em produção.
