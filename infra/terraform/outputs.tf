output "cloud_run_url" {
  description = "URL pública segura (HTTPS) do serviço no Google Cloud Run"
  value       = google_cloud_run_v2_service.srguimaraes_service.uri
}

output "artifact_registry_url" {
  description = "Endereço do repositório no Artifact Registry"
  value       = "${var.regiao}-docker.pkg.dev/${var.projeto_id}/${var.repositorio_artifact_nome}"
}

output "service_account_email" {
  description = "E-mail da Service Account de Produção"
  value       = google_service_account.sa_deploy.email
}

output "comando_deploy_manual" {
  description = "Comando direto para atualizar o serviço via gcloud CLI"
  value       = "gcloud run deploy ${var.servico_nome} --image=${var.regiao}-docker.pkg.dev/${var.projeto_id}/${var.repositorio_artifact_nome}/plataforma:${var.imagem_tag} --region=${var.regiao} --project=${var.projeto_id} --allow-unauthenticated"
}
