# Service Account de Produção para Execução e CI/CD
resource "google_service_account" "sa_deploy" {
  account_id   = "sa-guimaraes-prd"
  display_name = "Service Account de Produção da Guimarães Construtora"
  description  = "Utilizada para execução segura do Cloud Run e pipeline CI/CD no projeto ${var.projeto_id}"
}

# Permissão para o usuário responsável administrar o serviço
resource "google_project_iam_member" "gestor_run_admin" {
  project = var.projeto_id
  role    = "roles/run.admin"
  member  = "user:${var.usuario_responsavel}"
}

resource "google_project_iam_member" "gestor_artifact_admin" {
  project = var.projeto_id
  role    = "roles/artifactregistry.admin"
  member  = "user:${var.usuario_responsavel}"
}

# Permissões da Service Account
resource "google_project_iam_member" "sa_run_developer" {
  project = var.projeto_id
  role    = "roles/run.developer"
  member  = "serviceAccount:${google_service_account.sa_deploy.email}"
}

resource "google_project_iam_member" "sa_artifact_reader" {
  project = var.projeto_id
  role    = "roles/artifactregistry.reader"
  member  = "serviceAccount:${google_service_account.sa_deploy.email}"
}

resource "google_project_iam_member" "sa_log_writer" {
  project = var.projeto_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.sa_deploy.email}"
}
