# Guia de validação proposto
1. Conferir licencas-proposta.md e o inventário de 141 versões com hashes. A exceção inicial foi aprovada; novos componentes incorporados exigiram decisões adicionais, registradas no inventário Linux. Enquanto a auditoria final permanecer falsa, não distribuir imagem nem ativar serviço.
2. Após decisão expressa, auditar wheels Linux incluindo licenças incorporadas, gerar NOTICE/SBOM e só então construir imagem Python3.12 separada.
3. Executar testes de contrato/isolamento com callbacks locais, mas workflows MAF e index/query GraphRAG reais; nunca mockar o framework inteiro para declarar integração funcional.
4. Testar corpus público pequeno e minimizado de duas empresas/tenants: consulta cruzada precisa falhar antes de abrir artefatos. Limitar chamadas/custo e rejeitar IDs de citação inexistentes.
5. Rodar pnpm verificar e pnpm test:prd; testes novos de banco/RLS com Postgres real. Confirmar áreas existentes preservadas.
6. Criar candidata sem tráfego, validar login normal e execução real com modelo próprio/GCP, fontes e orçamento; não cadastrar dados comerciais fictícios.
7. Conferir checks do commit exato, backup e produção paralela; promover por origem exata/etag e registrar reversão. Manter link principal https://nossacasa.kytto.com.br/plataforma?locale=pt-BR .

## Preparação verificada
`pnpm verificar` executado sobre a preparação: tipos, 729 testes unitários, arquitetura (461 módulos/1570 dependências) e licenças dos 20 workspaces Node aprovados. Isso comprova preservação do código existente; **não** é aprovação das licenças Python nem teste funcional dos novos frameworks. Nenhuma dependência foi instalada ou ativada no runtime.
