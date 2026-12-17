# Provedores de IA: Vertex, Gemini, Claude, ChatGPT e gratuitos

A plataforma fala com qualquer modelo pela mesma interface (AI SDK). Há dois jeitos de ligar um provedor:

1. **No servidor** (variáveis de ambiente): vale para todas as empresas. É o caminho do modelo próprio e da Vertex AI.
2. **Na tela** `Cérebro e IA › Provedores de IA` (`/plataforma/cerebro?aba=provedores`): vale só para a empresa de quem
   cadastrou. Exige a permissão `ia.configurar`. A chave fica cifrada no banco e nunca volta para a tela.

Depois de ligar, escolha o modelo da tarefa em `Cérebro e IA › Rotas e modelos` (principal e reserva).

## Ordem de preferência do grupo

| Ordem | Provedor | Onde fica o dado | Custo |
|---|---|---|---|
| 1 | Modelo próprio (Qwen, Gemma, Llama em llama.cpp, vLLM ou Ollama) | GCP do grupo ou servidor da empresa | Sem custo por chamada |
| 2 | Gemini pela Vertex AI | GCP do grupo | Conta do GCP |
| 3 | Claude, ChatGPT, Gemini API paga, Mistral, DeepSeek | Fornecedor (não treina com o dado no plano pago) | Por uso, na conta do fornecedor |
| 4 | Gemini API gratuita, Groq, OpenRouter (gratuitos) | Fornecedor, que pode usar o conteúdo | Gratuito com limite |

## Regras de dados (decisão do responsável em 24/11/2026)

- Provedor fora do GCP só entra com **autorização registrada**: o cadastro pede o motivo, e quem autorizou, quando e
  por quê ficam na auditoria do módulo de IA.
- **Plano gratuito** só pode ser escolhido para tarefas **sem dado pessoal**: `redacao_anuncio` e
  `ordenacao_catalogo`. A tela recusa nas demais. Motivo: nos termos da Gemini API, o uso sem cobrança autoriza o
  Google a usar o conteúdo para melhorar produtos, com possível revisão humana; tratamos todo plano gratuito assim.
- Receita oftalmológica continua isolada: o leitor de receita chama o modelo direto, sem o Cérebro e sem rastro.
  Use a Vertex (`OTICA_LEITOR_RECEITA=vertex:...`), nunca um provedor gratuito.
- DeepSeek e outros fora do Brasil: avalie a transferência internacional (LGPD, art. 33) antes de autorizar.
- Teto de gasto por provedor: o Cérebro para de chamar quando o gasto do mês chega no teto e passa para a reserva.

## Instalar a Vertex AI e o cofre de chaves

Para o serviço que já está no ar (não gera imagem):

```bash
bash infra/gcp/ia-provedores.sh <projeto> us-central1 guimaraes-teste            # mostra os comandos
bash infra/gcp/ia-provedores.sh <projeto> us-central1 guimaraes-teste --aplicar  # aplica
```

O script habilita a Vertex AI e o Secret Manager, dá `roles/aiplatform.user` à conta do Cloud Run e cria o segredo
`guimaraes-ia-segredo-chaves`, ligado como `IA_SEGREDO_CHAVES`. Nunca troca variável que já está no serviço. Só com
`--vertex-servidor` acrescenta `IA_VERTEX_*` (muda a fila de modelos de todas as tarefas) e só com `--leitores-vertex`
passa a leitura de fotos, documentos e receita para a Vertex. Numa instalação nova, `infra/gcp/guimaraes-teste.sh` já
faz o mesmo.

**Não troque o `guimaraes-ia-segredo-chaves` depois de criado:** as chaves gravadas deixariam de abrir e precisariam
ser cadastradas de novo.

## Modelos abertos gratuitos no GCP

```bash
bash infra/gcp/ia-servicos.sh <projeto>   # LLM, moderação, embeddings, reranker e transcrição no Cloud Run
```

Exporte as URLs que ele imprime (`IA_COMPATIVEL_URL`, `IA_EMBEDDINGS_URL`, `IA_RERANK_URL`, `IA_GUARDA_URL`) e rode
`infra/gcp/ia-provedores.sh` de novo para ligá-las no serviço. Detalhes em `docs/IA-LOCAL.md`.

## Ligar Claude, ChatGPT ou outro na tela

1. `Cérebro e IA › Provedores de IA › Ligar um provedor`, escolha no catálogo.
2. Cole a chave de API (Anthropic, OpenAI, Google AI Studio, Groq, OpenRouter...), confira os modelos e, se o
   provedor for externo, escreva o motivo da autorização.
3. **Listar modelos** mostra o que a conta enxerga; **Testar** faz uma chamada curta e mostra o tempo ou o erro.
4. Em `Rotas e modelos`, escolha o provedor como principal ou reserva da tarefa.

Os nomes de modelo mudam com frequência; o catálogo traz sugestões, e a tela aceita qualquer nome que a conta tenha.
