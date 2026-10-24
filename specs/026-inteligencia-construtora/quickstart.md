# Como iniciar a implementação

1. Ler `spec.md`, `research.md`, `data-model.md`, `metricas.md` e contratos; conferir main e a frente paralela antes de editar código.
2. Executar F0: validar amostras reais, termos, códigos IBGE e campos. Acesso documentado não é adaptador pronto; não habilitar fontes do catálogo automaticamente.
3. Escrever testes de domínio e isolamento antes das projeções. Implementar uma vertical pequena: fonte autorizada → evidência → projeção → comparação → tela.
4. Criar apenas migrations novas; ensaiar com histórico real de migrations em cópia/local isolado, sem copiar clientes para corpus.
5. Reutilizar serviços existentes, conferir eventos e invalidar projeções por empresa. Rodar testes das bordas e fontes usando fixtures mínimas autorizadas/sintéticas.
6. Validar `pnpm verificar`, `pnpm test:prd` e CI remoto quando houver código; ensaiar idempotência e recuperação, corpus público de duas empresas, desktop/celular, cobertura e acessibilidade.
7. Publicação futura segue roteiro de produção vigente: backup novo conferido, imagem imutável/digest, candidata sem tráfego, testes privados, revisão exata promovida, rollback anotado e conferência no domínio principal. Este desenho não executa esses passos.

## Matriz mínima de homologação

- Mesmo alvará repetido, renovado, revogado e retificado: contagem coerente.
- Habite-se parcial e entrega posterior: séries distintas, sem duplicação de unidades.
- Duas empresas com mesma localização: zero vazamento e zero fusão por endereço.
- Oferta retirada/republicada: não vira venda e não duplica comparável.
- Área desconhecida e terreno vs área privativa: exclusão explicada de R$/m².
- Fonte 403/429/500, schema alterado e arquivo excessivo: pausa/recuo/limite corretos.
- Prompt malicioso no PDF: nenhuma ferramenta externa ou ação comercial executada.
- Ano parcial, bairro renomeado, amostra pequena: cobertura e comparação válidas.
- Desabilitar durante paginação e reexecutar após falha: controle e idempotência.
- Consulta/exportação/corpus/cache da empresa errada: acesso negado.

## Evidência desta entrega

Desenho mais primeira vertical de leitura. A validação documental original está em `validacao.md`; a implementação e verificações posteriores estão em `implementacao.md`. Não há migração, coleta nova, mudança de IAM, compra ou deploy. Uma ferramenta declarada de consulta foi adicionada aos agentes, sem ações comerciais.
