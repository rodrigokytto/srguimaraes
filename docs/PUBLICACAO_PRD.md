# Procedimento de Publicação em Produção (PRD)

**Responsável Técnico:** Rodrigo Gonçalves <rodrigo.goncalves@kytto.com.br>  
**Projeto GCP Padrão:** `avd-uisa-sistema-vision`  
**Região Cloud Run:** `us-central1`  
**Serviços Ativos em Produção:**
- **Gama Patrimonial / Domus:** Serviço `domus-site` → [https://gamapatrimonial.com.br](https://gamapatrimonial.com.br)
- **Guimarães Imóveis:** Serviço `guimaraes-teste` → [https://guimaraes.kytto.com.br](https://guimaraes.kytto.com.br)

---

## 1. Publicação do Gama Patrimonial / Domus (`gamapatrimonial.com.br`)

Para publicar o commit mais recente com o ecossistema completo de consórcios, simuladores, cotas contempladas, comparador de economia e vistorias no serviço `domus-site`:

1. No terminal autenticado na conta GCP (`gcloud auth login` com `rodrigo.goncalves@kytto.com.br`):
   ```bash
   cd ~/dev/Imob_facil # ou diretório local do repositório
   git pull origin main
   ./scripts/publicar-domus-prd.sh
   ```

2. O Cloud Build executará as seguintes etapas automatizadas:
   - Compilação da imagem Docker única com o target `@plataforma/site-imobiliaria` e `@plataforma/api`.
   - Tag da imagem no Artifact Registry: `us-central1-docker.pkg.dev/avd-uisa-sistema-vision/imob-facil/domus-site:<COMMIT_SHA>`.
   - Implantação da nova revisão no Google Cloud Run mantendo integridade e variáveis de ambiente ativas.
   - Migração de tráfego 100% para a nova revisão.

3. Validação pós-deploy:
   ```bash
   curl -fsS https://gamapatrimonial.com.br/saude | jq .
   node scripts/conferir-producao.mjs https://gamapatrimonial.com.br
   ```

---

## 2. Publicação da Guimarães (`guimaraes.kytto.com.br`)

Para publicar o serviço `guimaraes-teste`:

1. Executar o script oficial:
   ```bash
   ./scripts/publicar-prd.sh
   ```

2. Validação pós-deploy:
   ```bash
   curl -fsS https://guimaraes.kytto.com.br/saude | jq .
   ```

---

## 3. Validação Automatizada via Playwright

Para rodar a verificação com navegador Chromium headless e captura de telas comprobatórias:

```bash
python3 scripts/validar-prd-gama.py
```

Os resultados visuais são armazenados em `docs/manual/imagens/prd-validado/` com verificação de zero erros de console.
