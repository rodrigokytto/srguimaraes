# ==============================================================================
# GUIMARÃES CONSTRUTORA · INFRAESTRUTURA COMO CÓDIGO (IaC) TERRAFORM
# Google Cloud Platform (GCP)
# Projeto: kytto | Responsável: rodrigo.goncalves@uisa.com.br
# ==============================================================================

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.30.0"
    }
  }

  # Backend local ou GCS bucket configurável
  # backend "gcs" {
  #   bucket = "kytto-terraform-state-srguimaraes"
  #   prefix = "producao"
  # }
}

provider "google" {
  project = var.projeto_id
  region  = var.regiao
  zone    = var.zona
}
