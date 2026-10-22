# 011 — Ótica inteligente

Origem: documento "Plano da Ótica com IA" (22/10/2026), aprovado pelo responsável ("vamos em frente com tudo").

## Problema

A ótica registra venda, estoque e OS, mas não ajuda a vender nem a fidelizar: a receita é digitada à mão, a OS
não avisa ninguém, o estoque não conversa entre as quatro lojas, a recompra é só uma lista por data e o crédito
do grupo não aparece no balcão.

## O que entregar

1. **Leitura de receita por IA (P1).** Foto ou PDF da receita vira rascunho com OD/OE (esférico, cilíndrico, eixo,
   adição, DNP, altura), data e profissional. O atendente confere e grava. A imagem não é guardada; nada é gravado
   sem confirmação humana. Alertas: grau fora de passo de 0,25, eixo fora de 0–180, adição diferente entre olhos,
   cilíndrico positivo (mostra a transposição), DNP total fora de 50–80 mm, receita vencida.
2. **Cálculos ópticos (P1).** Transposição, equivalente esférico, prisma por descentração (Prentice), espessura
   estimada de borda/centro por índice, tipo de lente pela adição.
3. **Laboratórios e OS inteligente (P1).** Cadastro de laboratório com prazos por tipo de lente e aceite de arquivo
   OMA; prazo sugerido na abertura; tempo em cada etapa com alerta de parada; checklist obrigatório para multifocal
   (receita com adição e altura nos dois olhos); remontagem com motivo estruturado; arquivo de pedido no padrão OMA;
   evento `otica.os.pronta` e aviso ao cliente pelo WhatsApp com template aprovado, sem grau nem receita.
4. **Crédito no balcão (P1).** Simulação de crediário com preço à vista, juros mensais, custo efetivo anual,
   parcelas e total financiado (CDC art. 52). Receita e saúde nunca entram no cálculo.
5. **Estoque inteligente (P2).** Demanda por produto e loja (Croston/SBA, própria para venda intermitente),
   cobertura em dias, ponto de pedido, itens parados há mais de 180 dias e transferências sugeridas entre lojas.
6. **Recompra preditiva (P2).** Probabilidade de recompra pelo intervalo típico do cliente e tempo desde a última
   compra; lembrete por receita só com consentimento específico (`lembrete_saude_visual`); sem consentimento de
   marketing, a pessoa não entra.
7. **Recomendação explicável e parecidas (P2).** Atributos da armação (formato, largura, material, cor, estilo);
   sugestão por formato do rosto, estilo e faixa de preço com o motivo escrito; "parecidas com esta" por
   similaridade de atributos. Nunca indica grau ou tipo de lente corretiva.
8. **Provador virtual (P2).** No navegador, com o rosto processado no aparelho (MediaPipe Face Landmarker,
   Apache-2.0): a armação aparece alinhada aos olhos. Nada do rosto é enviado ou guardado.
9. **Métricas (P1).** Receita que vira venda, OS no prazo, remontagem, giro de armações, parados >180 dias,
   ticket médio, recompra em 24 meses.

## Fora de escopo (não fazer)

Exame, acuidade ou estimativa de grau por IA; indicar lente de grau; receita no WhatsApp; receita no crédito ou na
venda cruzada; guardar rosto. Medição de DNP pelo celular fica para a Fase 3, após validação contra pupilômetro.

## Critérios de aceite

- Nenhum valor de receita em evento, ferramenta de agente, log ou Cliente 360.
- Leitura de receita sem leitor configurado avisa e deixa a digitação manual.
- Toda regra nova com teste; `pnpm verificar` e o ensaio de produção local aprovados.
