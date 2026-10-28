# Vídeos e ficha detalhada para a Casa Nova

Pedido: permitir armazenamento de vídeos completos além de fotos, pesquisar sistemas para corretores e melhorar apresentação e dados para decisão.

## Aceite
- Até 20 vídeos por imóvel, cada um com título, descrição, categoria e ordem. Link legado preservado.
- Arquivos até 1 GiB, envio em blocos até 8 MiB com retomada na mesma tela, sem base64 do arquivo inteiro.
- Sessão GCS privada no servidor; permissão de edição, tenant, empresa e autor verificados. Criação limitada a 20 sessões/pessoa/dia.
- Arquivo enviado não publica automaticamente: salvar a ficha vincula a mídia; somente anúncios visíveis com vínculo correto permitem leitura pública. Ao despublicar, novas leituras são bloqueadas.
- Reprodução nativa com Range e sem download antecipado; incorporação YouTube/Vimeo sob ação do visitante.
- Cadastro de condição, conservação, ano, andar, elevador, mobília, acessibilidade, orientação solar e ambientes; desconhecido preservado.
- Cobertura editorial no painel operacional, sem prometer causalidade sobre conversão.
- Migração aditiva, persistência PostgreSQL, compatibilidade com clientes sem campos novos e testes desktop/celular.

## Limites
Sem transcodificação, geração automática de legendas, reconhecimento de ambientes ou ingestão automática de dados pessoais. MOV pode depender do codec. Retomada não persiste ao fechar a aba. Exclusão da ficha revoga o vínculo público; limpeza física de órfãos exige política operacional. Homologação com GCS real e publicação são etapas separadas da validação local.
