# Liberação da construtora — 24/10/2026

## Escopo consolidado

Grafo territorial da construtora, painel regional, comparador de cotações pelo custo entregue e dois coletores públicos de materiais. Preservado integralmente o commit f961c493022a da revisão guimaraes-teste-00109-vij. Sem migrations novas, mudanças de IAM, conexão de fornecedor ou envio comercial.

## Verificações

- pnpm verificar aprovado: tipos, testes, arquitetura e licenças.
- pnpm test:prd: 52 jornadas aprovadas e quatro cenários preexistentes desativados; PostgreSQL temporário real, runtime restrito e configuração preservada.
- Histórico atual da produção: 38 migrations, nenhuma pendente nesta entrega, checksums preservados; RLS forçado e isolamento testados no ensaio.
- Teste reproduzido para capacidade de embalagem zerada. Novas referências ambíguas são rejeitadas e os retratos anteriores são filtrados na leitura, mantendo a origem armazenada.
- Regressão de largura com nome extenso reproduzida no celular e corrigida pelo posicionamento dos rótulos acessíveis dentro da tabela rolável; computador e celular aprovados.
- Primeira candidata sem tráfego: guimaraes-teste-00111-cet, jamais promovida. Coleta pela Central retornou 2.771 materiais (cobertura parcial) e 59 referências contratuais antes do novo filtro de unidade. A interface final deve exibir somente referências elegíveis e a quantidade ocultada.
- Grafo conferido com 22 empreendimentos observados na região; zero obras próprias cadastradas no recorte. Não representa todas as obras, vendas ou entregas da região.

## Operação

Agenda existente guimaraes-leiloes: 06h20, America/Cuiaba. Agentes CATMAT e contratos públicos habilitados por padrão e controláveis pela Central com confirmação. Seis fontes adicionais seguem aguardando conexão/homologação e não podem ser habilitadas. Comprar materiais ou enviar mensagens a fornecedores não faz parte da automação.

A revisão consultiva por IA não concluiu devido ao diff de aproximadamente 423KB, acima do limite de 160KB. Nenhuma trava da ferramenta foi removida. Imagem final aprovada pelo Cloud Build 5b850a47-ce88-40d2-9856-0ed62978adff, digest sha256:f34f5bf347a433fbbeb87be56d22b194abcb8d22fd9424c8adc2088d82cd7918. CI técnico final será registrado no manifesto após a promoção.


## Candidata final conferida

guimaraes-teste-00112-gap, imagem do commit 6f1f4c307afab6236ab9bc7ec31de41d41ab335a. Saúde pronta e persistente, 14 módulos preservados; rotas privadas e agendador negam acesso sem sessão/token. Sessão da equipe usada para conferir Central, grafo e suprimentos. No celular, largura 390px e conteúdo 390px, sem vazamento lateral. Nenhum erro de console registrado.

Consulta final: 2.771 materiais técnicos (cobertura parcial); 41 referências contratuais exibíveis, com 18 anteriores ocultadas por embalagem inválida; amostra visual limitada a 30. A coleta de origem e seu histórico permanecem preservados. Fontes de fornecedores e dados municipais não homologados continuam identificadas como pendentes.


## Conferência final no domínio principal

Login da equipe confirmado em nossaguimaraes.kytto.com.br. A própria interface identifica Versão 6f1f4c30 / guimaraes-teste-00112-gap. Grafo, suprimentos e Central conferidos em computador e celular; largura do celular 390px/conteúdo 390px, sem erro de console. Central mostra os dois coletores habilitados, com última execução concluída. A consulta de compras mostra 2.771 materiais e 41 referências utilizáveis, com as 18 ambíguas explicitamente ocultadas. Nenhuma compra ou mensagem comercial foi executada.

Publicação concluída; revisão de reversão guimaraes-teste-00109-vij. As 14 áreas anteriores permanecem habilitadas. Dados próprios de obras e conexões ainda pendentes não foram inventados. Aprovação/merge do PR37 no GitHub continuam com a equipe; os commits posteriores à imagem são somente documentação.
