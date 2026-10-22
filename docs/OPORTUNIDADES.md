# Radar de oportunidades

Módulo `oportunidades` (`packages/mod-oportunidades`), tela `/plataforma/oportunidades`.
Junta imóveis retomados e de leilão numa fila de análise, com origem e data de cada item, histórico de
preço, análise explicada e checklist de due diligence. **A decisão é sempre humana.**

> Desconto sobre a avaliação da fonte **não é promessa de retorno**. A avaliação é do vendedor, e o imóvel
> pode ter ocupação, débitos, reforma ou restrições na matrícula. A nota só ordena a fila de quem analisa.

## Fontes

| Fonte | Situação | Como entra |
|---|---|---|
| Caixa — `Lista_imoveis_<UF>.csv` | **Implementada** | Upload manual do CSV pelo painel |
| Leiloeiros (Zuk, Mega, Resale...) | Não implementada | — |
| Diários oficiais / editais judiciais | Não implementada | — |
| SPU (`imoveis.economia.gov.br/api/editais`) | Não implementada | — |

Toda fonte implementa o contrato `FonteOportunidade` (`src/tipos.ts`): recebe o arquivo, devolve itens
normalizados (`ItemFonte`, com chave natural da fonte), erros por linha, as UFs que o arquivo cobre e a data
de geração. A fonte não acessa rede nem banco. Para incluir uma fonte nova: implementar o contrato, testar o
parser com um arquivo sintético e passar a fonte em `criarModuloOportunidades({ fontes: [...] })`.

### Lista da Caixa

- Endereço oficial: `https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_<UF>.csv` (gerado de madrugada;
  detalhes em `docs/pesquisa/leiloes_oportunidades.md`).
- O leitor (`src/caixa.ts`) aceita Windows-1252/Latin-1 e UTF-8 (com ou sem BOM), procura o cabeçalho depois
  das linhas de título, mapeia as colunas **pelo nome** (com ou sem a coluna Financiamento, `N°` ou `Nº`), lê
  números no formato brasileiro (`233.554,23`) e o desconto com ponto (`48.10`), respeita aspas e junta linha
  quebrada no meio da descrição.
- Tipo, áreas (privativa, total, terreno), quartos e vagas saem da coluna Descrição. Campo que não vier fica
  vazio: nada é estimado.
- Linha inválida (preço ilegível, UF errada, número ausente, linha incompleta, imóvel repetido no arquivo) vira
  erro com o número da linha e **não derruba o lote**.
- Arquivo que não é a lista da Caixa (sem a coluna "N° do imóvel") falha inteiro e não altera nada.

## Como importar

1. Baixe o CSV da UF no site da Caixa.
2. Em **Plataforma → Radar de oportunidades → Importar lista**, escolha a fonte e o arquivo.
3. O relatório mostra novas, com mudança, sem mudança, saíram, voltaram e as linhas recusadas.

Limite do painel: ~700 KB por arquivo (a lista de MT tem ~40 KB). A lista nacional (`Lista_imoveis_geral.csv`,
~4 MB) deve ser importada por UF.

### O que acontece numa importação

- **Lote registrado** com fonte, arquivo, SHA-256, data de geração, UFs, quem importou, contagens e até 200
  erros por linha (com o total). Arquivo repetido aparece como "arquivo repetido".
- **Deduplicação** pela chave natural `(fonte, nº do imóvel)` — no Postgres é `UNIQUE (tenant, empresa, fonte,
  chave)`. Reimportar o mesmo arquivo não duplica nem gera histórico.
- **Histórico**: mudança de preço, avaliação, modalidade ou financiamento grava valor anterior, novo, data e lote.
- **Saiu da lista**: item da mesma fonte e de uma UF coberta pelo arquivo que não veio na lista nova fica como
  "saiu da lista" com a data. Itens de outras UFs não são tocados. Se voltar numa lista seguinte, volta para
  "na lista" e o histórico registra.
- A análise humana (status, checklist, anotações) nunca é apagada por uma importação.

## Análise automática

Função pura `analisarOportunidade` (`src/analise.ts`), recalculada a cada leitura:

- **Desconto** = (avaliação − preço) / avaliação. Sem avaliação, usa o desconto informado pela fonte e diz isso;
  divergência acima de 1 ponto entre os dois vira motivo.
- **R$/m²** com a área privativa (ou total); terreno usa a área do terreno.
- **Comparação com o bairro**: a API liga o serviço `referenciaMercado` ao acervo da imobiliária usando a função
  pura `indicadoresMercado` de `mod-imobiliaria/mercado.ts` sobre `imobiliaria.repositorio.listarImoveis`
  (mesmo UF, cidade, bairro e grupo casas/apartamentos/terrenos; mínimo de 5 imóveis). O módulo não lê
  tabelas de outro módulo. Sem amostra, o motivo diz isso.
- **Nota 0–100 e prioridade** (alta ≥ 60, média ≥ 35): soma de pontos, cada um com o motivo escrito na tela
  (faixa de desconto, posição contra a mediana do bairro, financiamento, modalidade). Item que saiu da lista
  fica com nota 0.

## Filtros, critérios e alertas

- Lista com busca, UF, cidade, tipo, modalidade, preço máximo, desconto mínimo, status, situação na fonte e
  ordenação (nota, desconto, preço, R$/m², entrada mais recente).
- **Critérios salvos por usuário** (cada pessoa vê só os próprios): UFs, cidades, tipos, modalidades, faixa de
  preço e desconto mínimo.
- **Alerta** = item na lista, ainda "nova", que entrou depois da última vez que a pessoa marcou os alertas do
  critério como vistos.

## Análise humana e due diligence

Status: `nova → em_analise → proposta → arrematada`, com `descartada` (exige motivo) e reabertura. Proposta exige
matrícula e edital conferidos; arrematada exige o checklist sem pendências. O checklist padrão tem matrícula,
débitos de condomínio, IPTU/tributos, ocupação, edital e visita, cada item com situação, responsável e anotação;
dá para incluir itens. Toda ação vai para a trilha de auditoria (`oportunidades.auditoria`, só inclusão).

## Permissões, API e agentes

- `oportunidades.ler` (lista, detalhe, critérios próprios), `oportunidades.importar` (upload),
  `oportunidades.analisar` (status, checklist, responsável, anotações). Administrador e equipe recebem as três;
  consulta e financeiro, só leitura.
- Router tRPC `oportunidades.*`: `resumo`, `listar`, `obter`, `lotes`, `importar`, `alterarStatus`,
  `definirResponsavel`, `anotar`, `atualizarChecklist`, `adicionarItemChecklist`,
  `criterios.{listar,salvar,remover,marcarVistos}`.
- Ferramentas de agente (só leitura, permissão `oportunidades.ler`):
  - `oportunidades_listar_novas` — novas que batem com um critério salvo do usuário ou com filtros;
  - `oportunidades_resumir` — resumo com dados da fonte e cálculos; campo ausente aparece como
    "não informado pela fonte".

## Persistência

`GRUPO_REPOSITORIO=postgres` + `DATABASE_URL`: schema `oportunidades` (migration
`packages/mod-oportunidades/migrations/0001_oportunidades.sql`, aplicada pela API na subida, com RLS por tenant).
Sem isso, roda em memória e a tela avisa que os dados somem ao reiniciar.

## Limites desta versão

- **Sem download automático** da Caixa e **sem automação diária ligada**.
- Sem leiloeiros, diários oficiais, SPU nem DataJud.
- Sem leitura da página de detalhe da Caixa (FGTS, regras de despesas, matrícula, edital, datas do leilão): a
  equipe abre o link "Ver na fonte".
- Sem matrícula online/Monitor Registral da ONR (exige convênio) e sem certidões automáticas.
- Ocupação não vem estruturada no CSV: é item do checklist.
- A trilha mostra o identificador do usuário (não o nome).
- Testes de persistência/RLS rodam em PGlite; o Postgres real (testcontainers) não foi executado nesta entrega.

## Como agendar depois (mod-automacao)

Quando houver banco persistente e o agendador (`AUTOMACAO_AGENDADA=1`):

1. Em `apps/api/src/automacao.ts`, criar uma `FerramentaOperacional` `importar_lista_caixa` (risco `externa`,
   idempotente, permissão `oportunidades.importar`) que baixa
   `https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_MT.csv` com timeout e chama
   `oportunidades.servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", bytes)` com ator `agendador`.
2. Criar o fluxo `radar_caixa_diario` com esse passo e enfileirar uma vez por dia (chave de idempotência
   `caixa-MT-<AAAA-MM-DD>`), depois das 02h (a lista é regerada de madrugada).
3. Validar o hash: arquivo repetido não gera mudança; registrar falhas de download no lote.
