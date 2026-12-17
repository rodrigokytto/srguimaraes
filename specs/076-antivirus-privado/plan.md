# Plano de implementação e operação

A proposta apresentada ao Rodrigo reservou 1 vCPU e 4 GiB no Cloud Run us-central1, com uma instância e CPU contínua. Em 09/11/2026, Rodrigo respondeu “ok, vamos ativiar o antivirus completo” à proposta de scanner ClamAV privado. A autorização cobre o scanner isolado com seu motor GPL-2.0, dentro do escopo de antivírus. Este PR registra o uso específico e passa pela revisão humana exigida pela constituição do projeto.

A imagem Linux AMD64 parte de ClamAV 1.4.6 LTS por digest. O wrapper usa a biblioteca padrão do Python e conversa com clamd em um socket Unix. FreshClam atualiza as definições. O processo roda como clamav e a imagem distribui a licença e o aviso do motor.

A janela de 48 horas segue a proposta apresentada. A conferência usa a data da base carregada no clamd. O scanner trata arquivos cifrados e limites de análise como erro quando o motor reporta as heurísticas correspondentes. A conferência de conteúdo detectado é separada da validação cadastral.

O projeto proposto é avd-uisa-sistema-vision. A identidade dedicada guimaraes-antivirus-runtime roda o scanner. O papel Cloud Run Invoker fica limitado ao novo serviço para 108835006988-compute@developer.gserviceaccount.com. O scanner não precisa de banco, cofre, GPU ou bucket de documentos.

Estimativa de computação com uma instância contínua de 730 horas por mês, 1 vCPU e 4 GiB em us-central1, é US$ 68,33 antes de descontos e cobranças adicionais. A estimativa usa a tabela oficial do Cloud Run.

- [Tarifas do Cloud Run](https://cloud.google.com/run/pricing)
- [Identidade entre serviços](https://docs.cloud.google.com/run/docs/authenticating/service-to-service)
- [Suporte do ClamAV](https://docs.clamav.net/faq/faq-eol.html)
- [Memória para o ClamAV em contêiner](https://docs.clamav.net/manual/Installing/Docker.html)
