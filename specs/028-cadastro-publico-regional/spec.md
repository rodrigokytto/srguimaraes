# Cadastro inicial regional e grafo da construtora

Pedido: pesquisar fontes abertas de Tangará da Serra e região nos últimos 60 meses, preparar cadastro inicial com qualidade e usar o padrão do grafo operacional existente.

## Regras
- Cadastros pesquisados ficam na área de cadastro inicial, com origem, evidência, data e pendências. Não se tornam clientes por terem sido encontrados na internet.
- Papéis de comprador, locador e obra concluída exigem evidência específica; publicação/assinatura não comprovam entrega.
- Leitura e importação exigem permissões, tenant e empresa válidos. Lotes idempotentes por identificador de origem, com autor e data; sem envio comercial.
- Filtro de 60 meses aplica critério explícito de data. Registros sem data não entram no recorte datado, mas podem ser consultados no histórico.
- Grafo reutiliza Sigma/Graphology e controles existentes: busca, seleção, vizinhos, zoom, tela cheia e alternativa acessível.

## Plano e tarefas
1. Extrair renderizador comum e adaptar construtora sem conciliar empresas apenas por nome.
2. Incluir janela e cobertura temporal no servidor e na tela, preservando histórico completo.
3. Criar cadastro inicial rastreável no repositório de inteligência de mercado existente, acessível no Cliente 360; sem novas permissões ou migrations.
4. Preparar lote inicial pesquisado e registrar lacunas de cobertura.
5. Testar isolamento, idempotência, datas, referências do grafo, tipos e jornadas de computador/celular; conferir candidato local antes de qualquer publicação.
