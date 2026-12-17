# Plano

Projeção de leitura via serviços públicos de Pessoas e CRM, sem duplicar dados privados ou acessar schema alheio. Paginação explícita, máximo 100 por página. A fila não usa o score de propensão: mede apenas preenchimento e o estado da ficha.

A integração por eventos permanece imediata. A reconciliação diária reutiliza o fluxo já auditado guimaraes-pedidos-recuperacao, sem alterar sua agenda de dez minutos nem criar novas permissões IAM. Novo agendamento específico às 04h30 America/Cuiaba, destino Workflows fixo com OAuth da identidade já utilizada. Consumidores idempotentes impedem duplicações. Não adicionar fontes externas de pessoas.

Testes: fontes permitidas, isolamento, paginação, autorização/revogação, contratos HTTP sem sessão, ausência de campos de patrimônio/saúde, UI computador/celular, verificação geral e produção local com Postgres. Publicação deve preservar a captação móvel e as entregas paralelas; nenhuma alteração de tráfego sem referência atual conciliada.
