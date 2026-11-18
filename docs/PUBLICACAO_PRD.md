# Publicação em Produção - Casa Nova Imóveis

**Responsável Técnico:** Rodrigo Gonçalves <rodrigo.goncalves@exemplo.invalid>  
**Projeto GCP:** gcp-projeto-casanova  
**Região Cloud Run:** us-central1  
**Serviço:** casanova-teste  
**Domínio:** https://casanova.kytto.com.br  

## Procedimento de Publicação Oficial (GCP Cloud Build)

1. Certifique-se de que o repositório local está sincronizado:
   ```bash
   git pull origin main
   ```
2. Execute o script de publicação homologado:
   ```bash
   ./scripts/publicar-prd.sh
   ```
3. O script aciona o Cloud Build com `infra/gcp/cloudbuild-deploy.yaml`, compila a imagem Docker, atualiza a revisão do Cloud Run e direciona 100% do tráfego para a nova versão.
4. Validação do endpoint de produção:
   ```bash
   curl -fsS https://casanova.kytto.com.br/saude
   ```
