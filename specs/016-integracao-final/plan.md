# Plano

Migração aditiva numerada para copiar o histórico regional de integracoes.registro a leiloes.registro sem apagar origem. Classes e contratos de mercado ficam em Leilões; Central invoca o serviço e expõe aliases de compatibilidade. Configuração dos coletores continua na Central e é consultada pelo serviço declarado. Propostas têm chave estável por tenant/empresa/origem para sincronizar dossiê; aprovação permanece humana. Validar versões de migrations byte a byte e em Postgres 16 descartável.

A inspeção real encontrou 31 entradas no histórico, incluindo migrations já aplicadas além do documento inicial. Arquivos presentes na linha final conferem com os checksums. O ensaio reproduz 30 arquivos originais e preserva o marcador legado `otica/0001_registros.sql`, cujo checksum é nulo e cujo conteúdo original não pode ser atestado. Aplica só core/0003 (escopo de empresa dos consentimentos) e leiloes/0005 (cópia aditiva do radar). Verifica 29 migrations atuais, preserva as 31 entradas históricas e executa uma segunda vez sem aplicar nada.

Roteiro mantém candidata sem tráfego e exige origem exata/etag na promoção; domínio é atualizado por job explícito e limitado à configuração autorizada. Receita, contatos e dados de saúde não são copiados no ensaio: somente histórico de migrations real, mais uma linha fictícia de contrato de mercado.
