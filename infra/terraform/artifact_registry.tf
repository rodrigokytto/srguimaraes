# Repositório gerenciado de imagens Docker no Google Artifact Registry
resource "google_artifact_registry_repository" "srguimaraes_repo" {
  location      = var.regiao
  repository_id = var.repositorio_artifact_nome
  description   = "Repositório de imagens Docker da Guimarães Construtora (PRD) - Projeto ${var.projeto_id}"
  format        = "DOCKER"

  labels = {
    empresa   = "guimaraes-construtora"
    ambiente  = "producao"
    gestor    = "rodrigo-goncalves"
  }
}
