# GUIA DE DEPLOY EM PRODUÇÃO NO GOOGLE CLOUD PLATFORM (GCP)
## Guimarães Construtora · Projeto `kytto`

**Slogan Institucional:** *"Solidez que constrói. Confiança que realiza."*  
**Gestor Corporativo:** `rodrigo.goncalves@uisa.com.br`  
**Projeto GCP:** `kytto`  
**Região Oficial:** `us-central1` (ou `southamerica-east1`)  
**Serviço Cloud Run:** `srguimaraes-prd`  
**Repositório de Containers:** `srguimaraes` no Artifact Registry  

---

### 1. Visão Geral da Arquitetura de Produção

A plataforma corporativa da **Guimarães Construtora** foi desenhada para operar na nuvem sob uma arquitetura conteinerizada, moderna, escalável e de alta disponibilidade no Google Cloud Platform:

```
[ Usuários / Engenheiros / Clientes ]
                 │
                 ▼ (HTTPS / TLS 1.3 Gerenciado pela Google)
      [ Google Cloud Run v2 ]
  (Serviço: srguimaraes-prd | Porta 3000)
  (Escalonamento: 0 a 10 instâncias automáticas)
  (Recursos: 1 vCPU / 1 GiB RAM por réplica)
                 │
                 ├── Backend API Fastify + tRPC
                 └── Frontend Web / PWA Vite React
```

---

### 2. Método 1: Deploy Automatizado com 1 Comando (Recomendado)

Se você estiver conectado no terminal local ou no **Google Cloud Shell** com a conta `rodrigo.goncalves@uisa.com.br`:

```bash
# 1. Clonar ou atualizar o repositório
git clone https://github.com/rodrigokytto/srguimaraes.git
cd srguimaraes

# 2. Executar o script de provisionamento e publicação
./infra/gcp/provisionar-infra-kytto.sh
```

**O que o script executa automaticamente:**
1. Conecta e valida o projeto GCP `kytto`.
2. Habilita as APIs: `run.googleapis.com`, `artifactregistry.googleapis.com`, `cloudbuild.googleapis.com` e `iam.googleapis.com`.
3. Cria o repositório Docker `srguimaraes` no Artifact Registry da região `us-central1`.
4. Cria a Service Account `sa-guimaraes-prd` com as permissões restritas e seguras de execução.
5. Constrói a imagem de produção multi-stage via Cloud Build (`Dockerfile` otimizado).
6. Implanta a versão no Cloud Run com tráfego público HTTPS seguro (`allow-unauthenticated`).
7. Retorna a URL pública em produção do sistema pronto para acesso.

---

### 3. Método 2: Automação Contínua (CI/CD) no GitHub Actions

O repositório já possui o workflow corporativo configurado em `.github/workflows/deploy-guimaraes-prd.yml`.

Para que cada `git push` na branch `main` realize o deploy automático sem intervenção manual:

1. **Gerar a chave JSON da Service Account no GCP:**
   ```bash
   gcloud iam service-accounts keys create sa-key.json \
     --iam-account="sa-guimaraes-prd@kytto.iam.gserviceaccount.com" \
     --project=kytto
   ```
2. **Cadastrar o Segredo no GitHub:**
   - Acesse o repositório no GitHub: `https://github.com/rodrigokytto/srguimaraes/settings/secrets/actions`
   - Clique no botão **New repository secret**.
   - **Name:** `GCP_SA_KEY`
   - **Value:** Cole todo o conteúdo do arquivo `sa-key.json`.
3. **Pronto!**
   - O pipeline do GitHub Actions validará os 21 pacotes com `pnpm typecheck`, compilará o frontend e backend, enviará a imagem para o Artifact Registry e atualizará o Cloud Run automaticamente a cada entrega.

---

### 4. Método 3: Infraestrutura como Código (Terraform)

Para equipes que utilizam governança estrita de recursos via IaC:

```bash
cd infra/terraform
terraform init
terraform plan
terraform apply
```

Os arquivos de Terraform (`provider.tf`, `variables.tf`, `cloudrun.tf`, `artifact_registry.tf`, `iam.tf` e `outputs.tf`) provisionam exatamente os mesmos recursos de forma reproduzível e auditada.

---

### 5. Monitoramento e Diagnóstico em Produção

- **Painel Cloud Run:**  
  `https://console.cloud.google.com/run/detail/us-central1/srguimaraes-prd?project=kytto`
- **Logs em Tempo Real (Cloud Logging):**  
  `gcloud logging read "resource.type=cloud_run_revision AND resource.labels.service_name=srguimaraes-prd" --limit 50 --project=kytto`
- **Verificação de Saúde do Serviço:**  
  O container expõe verificação de TCP e HTTP na porta 3000 com reinicialização automática em caso de anomalia.
