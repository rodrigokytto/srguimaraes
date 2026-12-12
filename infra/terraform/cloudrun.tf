# Serviço em Produção no Google Cloud Run v2
resource "google_cloud_run_v2_service" "srguimaraes_service" {
  name     = var.servico_nome
  location = var.regiao
  ingress  = "INGRESS_TRAFFIC_ALL"

  template {
    service_account = google_service_account.sa_deploy.email

    scaling {
      min_instance_count = var.min_instancias
      max_instance_count = var.max_instancias
    }

    containers {
      image = "${var.regiao}-docker.pkg.dev/${var.projeto_id}/${var.repositorio_artifact_nome}/plataforma:${var.imagem_tag}"

      resources {
        limits = {
          cpu    = var.cpu_limite
          memory = var.memoria_limite
        }
        cpu_idle = true
        startup_cpu_boost = true
      }

      ports {
        container_port = 3000
      }

      env {
        name  = "NODE_ENV"
        value = "production"
      }

      env {
        name  = "PORT"
        value = "3000"
      }

      env {
        name  = "NOME_SISTEMA"
        value = "Guimarães Construtora"
      }

      env {
        name  = "SLOGAN_SISTEMA"
        value = "Solidez que constrói. Confiança que realiza."
      }

      env {
        name  = "RESPONSAVEL_TECNICO"
        value = "rodrigo.goncalves@uisa.com.br"
      }

      startup_probe {
        initial_delay_seconds = 5
        timeout_seconds       = 4
        period_seconds        = 10
        failure_threshold     = 3
        tcp_socket {
          port = 3000
        }
      }
    }
  }

  traffic {
    type    = "TRAFFIC_TARGET_ALLOCATION_TYPE_LATEST"
    percent = 100
  }

  labels = {
    sistema  = "srguimaraes"
    ambiente = "producao"
    gestor   = "rodrigo-goncalves"
  }

  depends_on = [
    google_artifact_registry_repository.srguimaraes_repo,
    google_service_account.sa_deploy
  ]
}

# Concessão de acesso público para o serviço Cloud Run
resource "google_cloud_run_service_iam_member" "acesso_publico" {
  count    = var.permitir_acesso_publico ? 1 : 0
  location = google_cloud_run_v2_service.srguimaraes_service.location
  project  = var.projeto_id
  service  = google_cloud_run_v2_service.srguimaraes_service.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
