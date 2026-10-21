# Imob_facil — produto, UX e implementação

Data: 21/10/2026. Prioridade confirmada pelo usuário: ambos, começando pela gestão. Reaproveitar repositórios confiáveis para acelerar o desenvolvimento.

## Entrega implementada nesta revisão

- `/painel`: central operacional com fila de primeiro atendimento, próximas visitas, anúncios pendentes e indicadores obtidos da API da imobiliária.
- `/painel/funil`: seis etapas dos pedidos, modos quadro/lista, busca por nome, contato, protocolo e imóvel, alteração persistida pelo endpoint existente e feedback de erro/sucesso.
- `/painel/agenda`: solicitações ativas por data e período, filtros hoje/próximas/todas e confirmação pela equipe. Uma data solicitada não é apresentada como agendamento confirmado.
- `/painel/clientes`: contatos agrupados por telefone e histórico dos pedidos. Isso **não substitui** a unificação cadastral do módulo pessoas nem representa Cliente 360 do grupo.
- `/painel/imoveis`: TanStack Table 8.21.3, ordenação acessível por cabeçalho e paginação 20/50/100. Filtro e busca preservados.
- `/painel/pedidos`: busca, abertura individual por identificador, retorno para a fila, proteção contra envio repetido e mensagens de sucesso/erro.
- Navegação adaptada ao celular, identificação da página ativa, salto para conteúdo, foco na troca de tela, botões com rótulos e sessão encerrada sem apagar outros dados do navegador.
- Menu público com identificação de controle e fechamento por Escape.

Os dados são os fornecidos pelo repositório configurado no servidor. Em memória, perdem-se ao reiniciar. Postgres depende de configuração/migration existentes. Nenhum módulo novo de produção foi anunciado como conectado por causa de uma tela ou biblioteca instalada.

## Integração com o trabalho paralelo do Claude

Base integrada: commit `3b93e9f` (piloto Hoje, Site e portais, Agentes e processos). Os novos fluxos também estão disponíveis em `/plataforma/funil`, `/plataforma/agenda`, `/plataforma/clientes`, `/plataforma/pedidos`, `/plataforma/imoveis` e `/plataforma/importar`, preservando a mesma navegação do piloto. `/painel` segue compatível.

Os indicadores de Site e portais abrem o funil com período e grupo cumulativo correspondentes. Qualidade abre edição; mais vistos abre pedidos por imóvel; feed/importação, detalhes do pedido e edição permanecem dentro da plataforma. Origem e período podem ser filtrados. Ao abrir detalhe pelo funil, o retorno preserva o contexto da lista.

Essa integração não adiciona webhooks de captação dos portais: os pedidos dos canais exibidos são os que já chegaram à API. Cadastro do feed em ZAP/Viva Real/OLX e confirmação de publicação dependem das respectivas contas e respostas externas.

## Direção da experiência

A página inicial responde a três perguntas: o que exige atenção, qual a próxima ação e onde está o processo. Um indicador sempre deve abrir a fila correspondente. Evitar gráficos sem decisão associada e ações globais sem contexto. A operação da imobiliária vem primeiro; a consolidação do grupo será ativada depois da conexão dos respectivos domínios.

Separar operação, empresas e configuração. No desktop, navegação lateral com texto e ícones; no celular, menu explícito e listas utilizáveis sem depender de arrastar. Quadros podem ter rolagem horizontal, mas devem oferecer alternativa em lista. Cores precisam de texto, datas precisam de contexto e estados vazios precisam orientar o próximo passo.

Todos os formulários devem ter rótulos, validação próxima do campo, envio protegido contra repetição, retorno de falha sem perder texto e confirmação inequívoca do que foi salvo. Dados de exemplo e ações indisponíveis precisam ser identificados. Não exibir probabilidades, agentes “trabalhando” ou integrações “ativas” sem telemetria real.

## Escopo das 17 áreas do protótipo

| Área | Situação de partida e entrega necessária | Critério de aceite |
|---|---|---|
| Hoje / central | Central imobiliária implementada; consolidar as demais empresas depois das integrações | Contagens conciliam com suas filas; filtros têm o mesmo escopo; falhas por origem são explícitas |
| Cliente 360 | Há backend de pessoas; conectar identidade, contatos, vínculos, consentimentos, conflitos e linha do tempo | Mesmo CPF válido não duplica cadastro; conflito vai para revisão; usuário vê só o permitido |
| Atendimento WhatsApp | Integrar Cloud API oficial, webhook, fila, atribuição, templates, transferência humana e protocolo | Mensagem repetida não duplica evento; atendimento tem responsável; envio falho pode ser reprocessado com rastreabilidade |
| Dados do grupo | Backend de consolidação parcial; construir ingestão, qualidade, métricas e painel | Métrica aponta origem/período; elimina operações internas; importação pode ser conciliada |
| Cérebro e IA | Backend de provedores e rotas existe; faltam telas, avaliações, limites e operação real | Cada execução mostra tarefa, custo, provedor, erros e decisão; aprendizado depende de aprovação |
| Rede neural / grafo | Contratos e consultas de referência; implantar persistência e inspeção de relações | Arestas têm fonte; nenhuma relação mostra dado restrito; falha do motor não bloqueia operação básica |
| Ótica | Construir catálogo, estoque por loja, venda, OS, laboratório, receita isolada e fiscal | Venda baixa estoque uma vez; devolução reverte; receita acessível só no domínio e perfil autorizado |
| Imobiliária | Site e API existentes; central, funil e agenda adicionados; faltam locação e contratos completos | Cadastro → publicação → pedido → atendimento → visita → proposta → conclusão verificáveis e auditados |
| Site e portais | Acervo e feed existem; completar migração de fotos, qualidade e telemetria de entrega | Foto acessível no armazenamento próprio; anúncio válido no XSD; erros de portal têm tratamento |
| Construtora | Construir obras, orçamento, compras, cronograma, diário, medição e recebíveis | Medição aprovada compõe realizado; custo tem obra/etapa/documento; mudança de prazo tem histórico |
| Empresas do grupo | Backend de empresas; cadastro, unidades e contexto de operação | Troca de contexto não mistura empresa nem tenant; permissões são verificadas na API |
| Administração | Trocar senha compartilhada por identidade individual, papéis, convites e auditoria | Sessão revogável; permissão testada no servidor; trilha identifica autor e tenant |
| Radar de oportunidades | Construir ingestão, normalização, deduplicação e análise humana | Item tem origem/data; reimportação não duplica; desconto não é promessa de retorno |
| Mesa de crédito | Construir dossiês, checklist, consentimentos e adaptadores bancários | Estado reflete resposta do banco; sem credenciais fica desconectado; decisão sensível permanece humana |
| Documentos | Upload privado, antivírus, extração, revisão, versão, retenção e assinatura | Arquivo sem permissão é negado; OCR preserva fonte e confiança; aprovação humana antes de uso decisivo |
| Integrações | Registro de conectores, credenciais protegidas, saúde, logs e reprocessamento | Sem configuração não aparece ativo; segredo nunca chega ao navegador; webhook validado e idempotente |
| Agentes e processos | Backend de ferramentas/rede; construir fila real de execuções e aprovações | Toda ação tem permissão, tenant, chave de idempotência, rastro, custo e tratamento da falha |

## Sequência de desenvolvimento

### 1. Fundação da gestão

Identidade individual, permissões por empresa, migrations dos módulos existentes, dados de teste reproduzíveis, auditoria de mutações e testes de isolamento entre tenants. Definir papéis: administrador do grupo, gestor da empresa, corretor, atendente, financeiro e leitura. Contas da ótica precisam de controles próprios para receita.

Aceite: usuário sem papel recebe negação pela API; troca de tenant não revela resultados; reinício mantém dados quando o banco está configurado. A senha temporária atual não é a solução definitiva para o grupo.

### 2. CRM e operação imobiliária

Conectar pessoas e empresas à UI; transformar pedidos em oportunidades vinculadas ao cadastro; responsáveis, motivos de perda, próxima ação, lembrete e histórico. Validar etapas no servidor e impedir transições incompatíveis. Adicionar reagendamento com horário e conflito; a agenda atual apenas confirma a data/período recebidos.

Aceite: pedido é rastreável até oportunidade e imóvel; transição produz evento e auditoria; contatos respeitam a política do grupo. O agrupamento atual por telefone não autoriza oferta cruzada.

### 3. Site e conversão

Migrar fotos e confirmar disponibilidade do acervo; melhorar estados de erro, acessibilidade dos diálogos, persistência dos filtros e fluxos visita/proposta/encomenda. Instrumentar visualização → favorito → pedido com eventos sem dados pessoais desnecessários. Adicionar comparação só depois de definir atributos e limite de imóveis.

Aceite: links diretos funcionam; favoritos resistem à recarga; formulário retorna protocolo; estados de busca e anúncio indisponível são úteis; navegação por teclado e telas de 390 px verificadas.

### 4. Atendimento e documentos

Ligar Cloud API oficial com fila e transferência humana. Upload privado e processamento separado do servidor HTTP. Usar Docling para extração revisável e pdfme para modelos; assinatura é um fluxo próprio, não uma consequência de gerar PDF.

Aceite: replay de webhook não duplica mensagem; reprocessamento é seguro; documentos respeitam tenant, retenção e permissões; origem do texto extraído é rastreável.

### 5. Ótica e construtora

Construir os domínios específicos sobre SDK/eventos existentes. Frappe Gantt resolve a visualização do cronograma, não orçamento, medições ou compras. Catálogo/estoque de bibliotecas existentes pode acelerar a ótica, mas receita e laboratório continuam próprios.

Aceite: operações conciliadas com estoque/financeiro; dados restritos isolados; medições/aprovações rastreáveis. Homologação fiscal separada por cenário aplicável.

### 6. Crédito, financeiro, radar e inteligência

Ledger, recebíveis/repasses, conciliação, dossiê de crédito, fontes de oportunidades, métricas consolidadas e recomendações explicáveis. Integrar bancos apenas com ambiente, contrato e credenciais disponíveis. Motor de recomendação deve ter avaliação e justificativa, além de regra de contato.

Aceite: nenhuma probabilidade fabricada; totais conciliam; resposta bancária é atribuída à origem; ações críticas exigem revisão humana no fluxo definido.

## Verificação e limites

Os testes automatizados cobrem as regras existentes e acrescentam busca, agrupamento, agenda ativa e virada de data em Cuiabá. A validação visual usa instância local com acervo demonstrativo e um pedido fictício expressamente autorizado pelo usuário; nenhum dado de teste é enviado ao ambiente publicado.

Essa revisão entrega uma primeira fatia funcional da gestão, com roteiro para o restante. Não declara concluídos os 17 módulos, o SSO, as integrações bancárias, a operação WhatsApp, o ERP da ótica ou a gestão de obras.
