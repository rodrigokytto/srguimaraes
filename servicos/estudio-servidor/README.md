# Executor do Estúdio no servidor

Cloud Run Job privado, independente da aba e sem acesso direto ao Postgres ou ao bucket. A API conserva um snapshot por tenant/empresa/projeto e libera apenas as referências e as saídas daquele trabalho. A identidade Google da conta do executor é verificada por audiência, emissor, expiração e e-mail confirmado. Não há senha ou token em URL.

O executor converte SKP com o conversor OpenSKP já usado pelo Estúdio, prepara páginas PDF, renderiza a geometria GLB em Blender/Cycles e monta MP4 H264/AAC com FFmpeg. Blender e FFmpeg são ferramentas externas em processos isolados, como no motor cinema existente. Não inventa cômodos, paisagismo ou atributos. A construção é um corte ilustrativo progressivo da geometria enviada. Fotos e PDFs não se tornam ambientes 3D.

WhatsApp/Reels verticais geram 23s e 47s; outras configurações mantêm a duração e o formato escolhidos. A validação exige 30fps, contagem exata de quadros, dimensões Full HD, áudio AAC e decodificação completa. As saídas são enviadas em partes privadas e conferidas por SHA256 antes da troca do vídeo final. Edição alterada durante a produção impede sobrescrever a versão atual. Não aprova nem publica nas redes em nome do usuário.

A fila usa os registros Postgres com RLS existentes. O agendador autenticado retoma disparos não confirmados; trabalho duplicado não assume uma execução já iniciada. Há limite diário e prazo máximo de execução. Erro preserva as fontes e o vídeo anterior e pode ser retentado explicitamente.

## Publicação

`cloudbuild.yaml` constrói, verifica executáveis, examina vulnerabilidades corrigíveis HIGH/CRITICAL e guarda inventário. Não promove tráfego. A conta da API recebe somente `roles/run.jobsExecutorWithOverrides` no job; a conta do executor não recebe permissões de banco ou bucket.

Configurações da API: `ESTUDIO_SERVIDOR_JOB` (recurso completo), `ESTUDIO_SERVIDOR_CONTA` (identidade do job) e `ESTUDIO_SERVIDOR_ORIGEM` (origem estável do callback). O callback deve permanecer na revisão compatível enquanto há execuções em andamento. O agendador chama `/api/estudio/servidor/agendar` com a audiência exata configurada. Não é necessário desabilitar o login do sistema ou conceder acesso GCP aos corretores.
