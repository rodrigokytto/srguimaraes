variable "projeto_id" {
  description = "ID do Projeto no Google Cloud Platform"
  type        = string
  default     = "kytto"
}

variable "regiao" {
  description = "Região principal dos recursos GCP"
  type        = string
  default     = "us-central1"
}

variable "zona" {
  description = "Zona padrão da região GCP"
  type        = string
  default     = "us-central1-a"
}

variable "servico_nome" {
  description = "Nome do serviço no Google Cloud Run"
  type        = string
  default     = "srguimaraes-prd"
}

variable "repositorio_artifact_nome" {
  description = "Nome do repositório Docker no Artifact Registry"
  type        = string
  default     = "srguimaraes"
}

variable "usuario_responsavel" {
  description = "E-mail do administrador corporativo responsável"
  type        = string
  default     = "rodrigo.goncalves@uisa.com.br"
}

variable "imagem_tag" {
  description = "Tag da imagem de produção a ser implantada"
  type        = string
  default     = "latest"
}

variable "memoria_limite" {
  description = "Memória alocada para cada instância do Cloud Run"
  type        = string
  default     = "1Gi"
}

variable "cpu_limite" {
  description = "CPUs alocadas para cada instância do Cloud Run"
  type        = string
  default     = "1"
}

variable "min_instancias" {
  description = "Mínimo de instâncias ativas (0 para serverless puro sob demanda)"
  type        = number
  default     = 0
}

variable "max_instancias" {
  description = "Máximo de instâncias em escalonamento automático"
  type        = number
  default     = 10
}

variable "permitir_acesso_publico" {
  description = "Se true, libera tráfego público para allUsers com HTTPS gerenciado"
  type        = bool
  default     = true
}
