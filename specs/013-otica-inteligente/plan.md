# Plano técnico — 011

- `packages/mod-otica/src/optica.ts`: funções puras de óptica oftálmica.
- `packages/mod-otica/src/leitura-receita.ts`: contrato `LeitorReceita` (imagem → JSON), instrução ao modelo,
  normalização e alertas. O leitor real fica em `apps/api` (AI SDK; Vertex AI ou servidor compatível com modelo
  aberto, ex.: Qwen3-VL Apache-2.0 no vLLM), configurado por `OTICA_LEITOR_RECEITA`. Não passa pelo Cérebro para
  que a receita não entre em rastros nem em memória de IA.
- `packages/mod-otica/src/laboratorio.ts`: laboratório, prazo sugerido em dias úteis, SLA por etapa, arquivo OMA.
- `packages/mod-otica/src/inteligencia.ts`: previsão Croston/SBA, cobertura, transferências, score de recompra,
  recomendação e similaridade, simulação de crediário, métricas.
- `dominio.ts`: atributos de armação no produto, laboratório, campos novos da OS (laboratorioId, remontagem,
  osOrigemId), remontagem.
- `mod-core`: finalidade `lembrete_saude_visual` (migration 0002, exige consentimento).
- `mod-canais`: serviço `canais.avisos` para template a quem já tem conversa, respeitando opt-out.
- Telas: Balcão, Laboratório, Estoque, Recompra e Métricas em `OticaGrupo.tsx`; provador em componente à parte,
  carregado sob demanda.
- Sem tabela nova na ótica: registros no schema `otica` (registro genérico); receita segue na tabela isolada.
