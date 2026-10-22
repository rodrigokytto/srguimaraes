# Consolidação operacional e situação da implantação

**Atualização:** envio autorizado pelo usuário, PR #9 publicado e imagem construída/testada/varrida com sucesso. Consulte o [registro atual de liberação](LIBERACAO-IMAGEM-20261021.md). Os bloqueios descritos abaixo são o histórico anterior à autorização; já foram resolvidos para GitHub e GCP.

## Desenvolvimento acrescentado

A cópia isolada incorpora a branch do Cérebro `025dd71` (ótica, oportunidades e histórico integrado) e o commit paralelo do Claude `e50cc5f` (agenda, conclusão e controle de versão das próximas ações). Não houve escrita nas pastas de trabalho originais. A branch de integração tem nome próprio; não foi feito merge no main nem alterados serviço/banco/tag de teste.

- Ótica: mantida a versão mais recente da branch do Cérebro, com estoque, vendas, laboratório, receitas isoladas e perfis específicos. Exemplos desabilitados em produção.
- Oportunidades: radar Caixa e análise de dados da fonte, com referência de mercado e due diligence humana. Sem promessa de retorno ou consulta jurídica automática.
- Construtora: recuperado somente o módulo dessa frente do PR 6, preservando a ótica mais recente. Acrescentadas operações de obra, etapa, compras, medição, aprovação e solicitação interna de publicação na tela. Corrigidos acesso entre empresas do mesmo tenant, acumulação dos valores aprovados e evento repetido ao aprovar novamente. Empresa operacional da construtora tem identidade estável própria, distinta da imobiliária. `CONSTRUTORA_EMPRESA_ID`/`CONSTRUTORA_EMPRESA_NOME` permitem vincular cadastro revisado. Publicação interna gera um evento, não um anúncio automático na vitrine; cadastro legal/CNPJ, orçamento de engenharia, fornecedores e integrações externas precisam de dados válidos da operação.
- Cobranças: emissão Asaas por boleto ou Pix com reserva persistida, referência estável, recuperação de timeout sem novo POST e vínculo atômico. Cancelamento/baixa manual não podem ocultar uma emissão incerta. Valor e vencimento vêm da cobrança, a conta é vinculada a tenant/empresa/ambiente e emissão real requer opt-in por conexão. Veja [operação do portal](PORTAL-CLIENTE-E-BANCOS.md).
- Produção: migrations, permissões, compilação e testes incluem portal, ótica, oportunidades e construtora. Readiness e runtime restrito mantidos.

## Verificação local

`pnpm verificar` concluiu tipos, testes, arquitetura e licenças em 17 workspaces. O resultado detalhado e a contagem final estão no manifesto de entrega. `pnpm test:prd` executa cinco testes de PostgreSQL real, incluindo recuperação de emissão incerta após reconectar, e seis jornadas de navegador (cliente, gestão e construtora em computador/celular). O site tem outras seis jornadas aprovadas. O plano de liberação tem dois testes próprios.

Os testes reais usam banco temporário por socket privado e usuário sem SUPERUSER/BYPASSRLS. Nenhum token bancário real foi usado e nenhuma cobrança ou transferência real foi enviada. Quatro testes usuais dependentes de Docker continuam ignorados localmente; não são contados como aprovados. O CI tenta executá-los com Docker no runner.

## Imagem e publicação: situação exata

O arquivo `infra/gcp/producao/cloudbuild-imagem.yaml` está pronto: compila a imagem, salva o artefato para varredura, executa Trivy 0.76.0 contra vulnerabilidades HIGH/CRITICAL corrigíveis, gera SBOM CycloneDX e envia imagem/relatórios somente se os passos anteriores tiverem êxito. A versão do código vai no rótulo OCI. Não contém etapa de deploy, mudança de banco ou promoção de tráfego.

O script `node scripts/construir-imagem-producao.mjs` gera somente o plano. Com `--executar`, após autorização explícita e checkout limpo, exporta do commit revisado apenas Dockerfile, manifests e diretórios apps/packages; não envia .git, .env, node_modules, documentos ou evidências locais. Recusa certificado/chave sensível rastreados. Destino: Cloud Build/GCS do projeto `avd-uisa-sistema-vision`; imagem `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/casanova-producao:portal-<commit>`.

**A tentativa de iniciar essa construção foi rejeitada pela revisão automática antes da execução.** Motivo: envio de código privado para esse projeto/destino não foi considerado explicitamente autorizado. Nenhum build desta entrega foi iniciado, nenhuma imagem foi construída/varrida e nenhum deploy foi realizado. O risco a autorizar é a cópia de código privado e dados versionados necessários à compilação para Cloud Build/GCS/Artifact Registry nesse projeto. Não haverá contorno por outro serviço ou caminho.

Há outro build, de outra frente, `f892ff43-8de0-4c11-b4ed-7f8863ae833a`, que foi consultado somente em metadados e terminou com sucesso. Ele é de outro commit/imagem e **não é evidência da imagem desta entrega**.

Após liberar o envio, acompanhar o build, corrigir qualquer falha da varredura, obter digest imutável, restaurar backup em base isolada e validar migrações/retorno. Em seguida, preencher o [plano de produção](../infra/gcp/producao/configuracao.exemplo.json), publicar candidata sem tráfego em destino próprio e realizar o aceite antes da promoção. O gerador impede reutilizar `casanova-teste`. Não há autorização técnica implícita para alterar recursos de outros sistemas do mesmo projeto.

## Condições para dinheiro real

O código de emissão está testado com respostas controladas e persistência real, não homologado no Asaas do cliente. A habilitação depende de conta contratada, identidade da empresa/pagador, credenciais no cofre e homologação. Os outros onze itens do catálogo bancário continuam como cobertura planejada, sem conectores implementados. Transferência de dinheiro e aprovação bancária de crédito não foram implementadas nem executadas. A simulação de financiamento e o acompanhamento interno não substituem decisão da instituição.

Foi solicitada ao responsável a identificação da empresa titular e das contas/convênios já contratados para orientar as integrações reais. Não enviar segredos pela conversa. O desenvolvimento restante desses conectores e demais lacunas comerciais não deve ser tratado como simples configuração de tokens nem como funcionalidade já concluída.

## Proposta no GitHub

A tentativa de enviar a branch isolada para `https://github.com/rrodrigogon-byte/Imob_facil.git` também foi bloqueada pela revisão automática antes da execução, por ausência de autorização explícita de envio do código privado a esse destino. Não houve push nem criação de PR. O texto pronto está em `docs/PROPOSTA-PORTAL-PRODUCAO.md`. A autorização solicitada permite somente branch própria/proposta; não inclui aprovação ou merge automático no main.

Verificação final local: 303 testes gerais, cinco de PostgreSQL real e doze jornadas de navegador aprovados; dois testes do plano aprovados. Tipos, arquitetura, licenças, estilo e Knip aprovados. O pacote inclui código, histórico de integração e evidências; imagem e homologação continuam pendentes.
