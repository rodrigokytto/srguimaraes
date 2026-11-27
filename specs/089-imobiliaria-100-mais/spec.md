# Imobiliária acima de 100%: fechar os parciais e somar exclusivas

Levar a frente Imobiliária do comparativo (matriz "1 Imobiliária", 41 itens) de 85,4% pronta no código (v37.1, auditoria de 27/11/2026) a 100% nos itens que dependem só de código, e somar funções exclusivas que contam acima de 100% (escala de 120%: cada exclusiva em Sim soma 2 pontos sobre a base de 82).

Regras: nenhum dado fictício em produção (sem semente, valor fixo apresentado como real, protocolo inventado ou fallback ilustrativo); rotas da equipe com sessão e permissão (401/403); tudo por tenant e empresa, nada de negócio em memória do processo; IA só pelo Cérebro da plataforma, e sem IA a resposta é por regra e marcada `origem: "regra"`; LGPD conforme o `CLAUDE.md`.

## Itens

| Item | O que entra | Situação esperada |
|---|---|---|
| 4 Atendente com IA | Resposta redigida pelo modelo, validada (sem preço, endereço, contato, promessa ou sobrenome); regra quando falha | Sim |
| 7 Confirmação de visitas | Agente "Confirmador de visitas" para visitas nas próximas 24 h | Sim |
| 13 Cadastro por texto | Sem tabela fixa de bairros: mediana do m² do acervo da empresa, com n | Sim |
| 15 Avaliador hedônico | Regressão do log do m² (área, quartos, suítes, vagas, tipo, bairro) com intervalo de predição de 80%, R² e pesos explicados; mediana com aviso abaixo de 15 amostras | Sim |
| 24 WhatsApp no histórico | Conversas gravadas por empresa; status entregue/lido só pelo ack do provedor | Sim no código; ack depende de `?site=` ou `WAHA_SITE` no webhook |
| 26 Boleto/Pix | Sem boletos, propostas e conversas de exemplo; cobrança só pelo provedor (Asaas) | Sim no código; cobrança depende de `ASAAS_API_KEY` |
| 29 Portal do cliente | Ordens da Resolve do cliente logado, sem ordens fixas | Sim |
| 30 Minutas com IA | Modelo propõe ajustes, guardrails conferem antes de liberar | Sim |
| 35 Financiamento/Corban | Taxas cadastradas pela equipe + referência do BCB com fonte e data; protocolo só digitado; 401 em vez de 500 | Sim |
| 38 Rede de parcerias | Convite por token (hash), termo com split e aceite registrado, catálogo sem dados do proprietário, indicação vira lead "parceria" | Parcial: falta a tela pública de aceite |
| 41 Perguntar aos dados | Resposta por IA só com os indicadores calculados; descartada se citar número inexistente | Sim |
| 34 Análise de crédito | Sem mudança: depende de contrato com birô | Parcial |

## Exclusivas (acima de 100%)

Já no main: E2 valorize antes de anunciar, E4 imóvel parado com preço explicável, E5 proposta digital com contraproposta, E8 captação dirigida pela demanda.

Entram neste pacote:
- **E7 Score de liquidez explicável:** probabilidade de vender/alugar em 30, 60 e 90 dias com fatores; regressão logística com validação (Brier) a partir de 200 negócios fechados, senão "estimativa preliminar".
- **E1 Dossiê de due diligence:** matrícula e certidões (arquivo no bucket privado ou só metadados e SHA-256), leitura assistida sem nome/CPF, checklist de validade, semáforo e relatório com SHA-256 e versões.
- **E6 Pós-chave "Casa nova, vida nova":** checklist do cliente por link com token, lembretes de manutenção dentro do limite de contato do grupo, oferta da Resolve só com consentimento `compartilhamento_grupo`. Parcial: o envio automático dos lembretes ainda não está ligado a um canal.

## Segurança corrigida no caminho

- Token sem sessão deixava de ser operador com permissão `*`; 401 lançado fora de `rota` deixava de virar 500.
- Rotas de leads de portais, Meta e notificações exigem sessão; webhook de portais só com HMAC; sem corretores fictícios.
- Chave e URL do WAHA fora do código; login mestre do portal do cliente removido.
- Laudo de vistoria sem certificado real não é rotulado ICP-Brasil.
- Acervo e pessoas de demonstração recusados em produção; catálogo e roteiro só com o acervo da empresa da sessão.

## Validação

`pnpm verificar` inteiro. Testes de 401 sem sessão, isolamento entre empresas, caminho feliz e falha honesta sem configuração em cada rota nova. Em produção, conferir com login cada item antes de mudar a planilha (v37.2).

Antes do deploy, conferir no `casanova-teste`: `IMOB_ACERVO` não pode ser `demonstracao` (o servidor recusa), `PORTAIS_WEBHOOK_SEGREDO` e as chaves VAPID precisam existir para o webhook e o push, e `WAHA_URL`/`WAHA_CHAVE`/`WAHA_SESSAO` precisam estar no ambiente (a chave antiga do WAHA estava no código e precisa ser trocada).
