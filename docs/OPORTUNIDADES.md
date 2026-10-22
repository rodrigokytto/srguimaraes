# Radar de oportunidades

Módulo `leiloes` (`packages/mod-leiloes`), tela `/plataforma/oportunidades` (o endereço antigo
`/plataforma/leiloes` abre a mesma tela). Em outubro de 2026 o antigo `mod-oportunidades` foi **unido** a este
módulo: um radar só, com todas as fontes, e a fila de análise humana com as regras que existiam lá.

> Desconto sobre a avaliação da fonte **não é promessa de retorno**. A avaliação é do vendedor, e o imóvel
> pode ter ocupação, débitos, reforma ou restrições na matrícula. A nota só ordena a fila de quem analisa.
> **A decisão é sempre humana.**

## Fontes

| Fonte | Como entra | Observação |
|---|---|---|
| Caixa — `Lista_imoveis_geral.csv` / `_<UF>.csv` | Radar diário (`/leiloes/radar`, Cloud Scheduler) ou upload | Latin-1/UTF-8, colunas pelo nome |
| Caixa — página do imóvel (`detalhe-imovel.asp`) | Sob demanda, na tela do imóvel | Matrícula, comarca, despesas; não grava se vier vazia |
| União / SPU (`imoveis.economia.gov.br/api/public/imoveis`) | Radar diário | Salas venda, leilão e concorrência; **nunca** copia dados de comprador |
| Parceiros (leiloeiros autorizados) | Feed CSV/XLSX/JSON por URL ou upload | Só com autorização do parceiro; sem raspagem |
| Banco Central — SGS 20772/20773 | Radar diário | Taxa média do financiamento imobiliário (mercado e reguladas) |
| Banco Central — Olinda `taxaJuros` | Cache de 12 h e radar | Taxa por banco e modalidade, com a da Caixa |
| IBGE — localidades e população | Snapshot no pacote | Filtro por região, população mínima |

Cada lote importado guarda o SHA-256 do arquivo: o mesmo arquivo de novo gera o aviso "Arquivo idêntico ao da
importação anterior." e o lote conta quantos imóveis **voltaram** à lista.

## Busca

Filtros por região, UF, cidade, bairro, tipo, modalidade, preço, desconto, nota mínima, financiamento, FGTS,
leilão marcado, população, preço que baixou, novidades, palavra, **situação na fonte** (ainda na lista, saiu,
todas) e **situação na análise** (fora da fila ou cada situação). Buscas salvas podem ser da equipe ou
**pessoais** (até 50 por pessoa); o radar avisa quando entra imóvel novo ou baixa o preço.

## Análise

- **Nota de 0 a 100** com o motivo de cada ponto ("Por que a nota é N"), ordenada pela margem sobre a referência
  de mercado (mediana do m² no bairro, ou na cidade com 5 imóveis ou mais).
- **Conta da arrematação**: preço, ITBI, registro, leiloeiro, débitos, reforma, desocupação, ajustáveis.
- **Riscos**, inclusive desconto informado diferente do calculado.
- **Financiamento**: simulação SAC/Price na taxa média, na taxa da Caixa e tabela por banco (BCB).

## Fila de análise da equipe

Situações e transições permitidas:

| De | Para |
|---|---|
| Acompanhando | Em análise, Descartado |
| Em análise | Acompanhando, Oferecido, Proposta, Descartado |
| Oferecido a cliente | Em análise, Proposta, Descartado |
| Proposta / lance | Em análise, Descartado, Arrematado |
| Descartado | Acompanhando, Em análise |
| Arrematado | — |

Regras: descartar exige motivo; proposta exige matrícula e edital conferidos; arrematar exige nenhum item
pendente. O checklist de due diligence tem itens com situação (pendente, conferido, atenção, não se aplica),
responsável e anotação; dá para incluir itens (até 30). Cada mudança entra na **trilha de auditoria**
(`leiloes.auditoria`, só inclusão), com quem fez e quando.

## Agentes

Ferramentas declaradas (permissão `leiloes.ler`): `leiloes_buscar_oportunidades`, `oportunidades_listar_novas` e
`oportunidades_resumir`. O bot de atendimento (`mod-canais`) usa as duas últimas. Nenhuma ferramenta muda a
análise: isso é da equipe.

## Dados e banco

Schema `leiloes` (migrations `0001`–`0004`), no mesmo pool da imobiliária; toda tabela com `tenant_id` + RLS.
O schema `oportunidades` antigo não é mais migrado nem recebe permissões; não há dado de produção nele (a
versão publicada guardava em memória).
