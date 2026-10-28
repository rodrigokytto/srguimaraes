# Transações agregadas de terrenos em Tangará da Serra

Pesquisa inicial: 28/10/2026. Estado: descoberta de fontes, sem integração ativada e sem histórico de transações confirmado.

## Resultado pretendido
Comparar o mercado anunciado com transações efetivas agregadas por mês, bairro e categoria, sem identificar compradores ou vendedores. Janela móvel solicitada: 28/10/2021 a 28/10/2026; datas inicial/final e meses parciais devem aparecer no painel. Nunca preencher lacunas com anúncios ou estimativas apresentadas como registros reais.

## Contrato mínimo
Município IBGE 5107958, competência, bairro normalizado, categoria de terreno, quantidade de operações e unidade/definição de cada medida. Área e valores agregados somente quando publicados e com qualidade verificável. Distinguir valor declarado, base de cálculo e arrecadação de ITBI: não são intercambiáveis. Arrecadação não permite inferir quantidade ou preço médio sem dados adicionais. Diferenciar escritura, registro, guia e pagamento para não contar a mesma operação repetidamente.

Não aceitar nome de pessoa, CPF, telefone, e-mail, endereço residencial preciso, matrícula identificável ou lista de compradores. Não cruzar agregados com pessoas do CRM. Suprimir grupos pequenos e combinações que permitam reidentificação; só publicar células com pelo menos dez operações, agregando bairros/períodos quando necessário. Consultas ou exportações não podem reconstruir células suprimidas por diferença.

## Fontes verificadas e limites
- Prefeitura: https://tangaradaserra.mt.gov.br/mapa-do-site/ aponta acesso automatizado em https://acessoainformacao.tangaradaserra.mt.gov.br/cidadao/outras_informacoes/acesso_automatizado . Consulta de pesquisa retornou 403; não contornar. Não foi confirmado endpoint de transações ou série de 60 meses.
- Receita/DOI: https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/convenios-e-transferencias/compartilhamento-de-bases-de-dados-2013-decreto-no-8-789-2016/leiaute-das-bases/declaracao-de-operacoes-imobiliarias-doi . Publicação de leiaute não equivale a base aberta nem autorização de acesso. Não conectar DOI-Web com credencial de terceiro.
- Cadastro Base do Cidadão: https://www.gov.br/conecta/catalogo/apis/cadastro-base-do-cidadao-cbc-cpf é integração governamental; não é catálogo público de moradores para prospecção.
- Cadastro individual: dados fornecidos pelo cliente e validação pontual autorizada, com finalidade, minimização, empresa, auditoria e retenção. Nenhuma busca em massa de perfis pessoais. Provedor contratado não ativado nesta etapa, sem contratação ou despesa nova.

## Obtenção de dados
Solicitação técnica a preparar para o SIC/SEFAZ: série agregada mensal das transmissões onerosas de terrenos de 28/10/2021 a 28/10/2026, por bairro e categoria, com contagem, área e medidas de valor disponíveis; dicionário, critérios de cobertura/cancelamento, periodicidade, licença de reutilização e formato CSV/JSON. Solicitar supressão de células pequenas e exclusão de dados pessoais desde a origem. Rascunho para revisão; nenhum envio autorizado ou efetuado.

## Critérios de aceite
1. Fonte, licença, contrato, intervalo e cobertura comprovados; 401/403 interrompem coleta.
2. Campos pessoais ou identificadores inesperados rejeitam o lote antes da persistência, sem log do conteúdo.
3. Zero não substitui ausência; mês corrente fica parcial; correções/cancelamentos têm versão e procedência.
4. Testar duplicidade, unidades, datas inválidas, isolamento por empresa e supressão de células pequenas.
5. Grafo contém região, competência, indicador e fonte; nunca vínculo nominativo entre comprador e patrimônio.
6. Central mostra preparado/bloqueado/ativo conforme evidência; agenda só habilitada após homologação de fonte real.
