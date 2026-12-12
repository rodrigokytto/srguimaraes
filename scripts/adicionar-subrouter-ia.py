import os

path = "/home/ubuntu/srguimaraes/packages/mod-construtora/src/index.ts"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

target = """      cotarEm34Locais: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto não encontrado." });
          return cotarProjetoEm34LocaisAsync(p);
        }),
    }),
  });"""

subrouter_ia = """      cotarEm34Locais: procedimentoEvidenciaDemonstrativa("construtora.orcar")
        .input(
          z.object({
            projetoId: z.string(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId);
          const p = await obterProjetoDetalhamentoAsync(ctx.tenantId, e.id, input.projetoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Projeto não encontrado." });
          return cotarProjetoEm34LocaisAsync(p);
        }),
    }),
    ia: router({
      modelos: procedimentoComPermissao("construtora.ler").query(() => OrquestradorLlmMultimodal.listarModelos()),
      modelosOpenEFree: procedimentoComPermissao("construtora.ler").query(() =>
        OrquestradorLlmMultimodal.listarModelosOpenEFree(),
      ),
      statusGcp: procedimentoDemonstracao("construtora.ler").query(() => diagnosticarGcp()),
      executar: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            prompt: z.string().min(1).max(50000),
            modeloId: z.string().optional(),
            sistema: z.string().optional(),
            temperatura: z.number().optional(),
            maxTokens: z.number().optional(),
          }),
        )
        .mutation(({ input }) => OrquestradorLlmMultimodal.executar(input)),
      analisarMemorial: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            textoMemorial: z.string().min(10).max(100000),
            modeloId: z.string().default("gemini-2.5-flash"),
          }),
        )
        .mutation(async ({ input }) => {
          const prompt = [
            "Você é o Engenheiro Especialista em Orçamentos e CPUs da Guimarães Construtora em Tangará da Serra - MT.",
            "Analise o Memorial Descritivo de Obra abaixo e forneça um parecer técnico estruturado:",
            "1. TIPOLOGIA E PADRÃO DA EDIFICAÇÃO (econômico, padrão ou alto padrão / corporativo)",
            "2. ETAPAS CONSTRUTIVAS IDENTIFICADAS (Fundações, Estrutura, Alvenaria, Instalações, etc.)",
            "3. COMPOSIÇÕES ANALÍTICAS DE ENGENHARIA (CPUs) RECOMENDADAS da Guimarães Construtora (ex: GUIM-EST-001 Concreto Fck 30 MPa, GUIM-ALV-001 Alvenaria Cerâmica, etc.)",
            "4. INSUMOS CRÍTICOS E LOGÍSTICA (cimento, aço CA-50, areia, brita, frete MT-358)",
            "5. REQUISITOS NORMATIVOS OBRIGATÓRIOS (NBR 6118, NBR 15575 de desempenho acústico/térmico, NR-18 de segurança de canteiro)",
            "6. ESTIMATIVA PRELIMINAR DE CUSTO / M² (com base no CUB-MT e SINAPI-MT).",
            "",
            "Memorial Descritivo:",
            input.textoMemorial,
          ].join("\\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: input.modeloId,
            temperatura: 0.2,
          });
        }),
      auditarTributarioSefazMt: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            insumoNome: z.string().min(1),
            valorCentavos: z.number().positive(),
            ufOrigem: z.string().min(2).max(2),
            tipoCompra: z.enum(["mercado_interno_mt", "interestadual_sul_sudeste", "interestadual_outros"]),
          }),
        )
        .mutation(async ({ input }) => {
          const valorReais = (input.valorCentavos / 100).toFixed(2);
          const prompt = [
            "Você é o Auditor Fiscal Tributário Especialista em Construção Civil da SEFAZ-MT para a Guimarães Construtora (Tangará da Serra - MT).",
            "Equalize a compra do seguinte insumo:",
            `- Insumo: ${input.insumoNome}`,
            `- Valor Base: R$ ${valorReais}`,
            `- Estado de Origem: ${input.ufOrigem}`,
            `- Categoria da Operação: ${input.tipoCompra}`,
            "",
            "Analise detalhadamente:",
            "1. DIFAL (Diferencial de Alíquota) no Estado de Mato Grosso: alíquota interna MT (17% ou 20%) vs alíquota interestadual (7% para Sul/Sudeste ou 12% para outras regiões). Cálculo exato em reais do DIFAL devido à SEFAZ-MT.",
            "2. Contribuição ao FETHAB (Fundo Estadual de Transporte e Habitação) ou outros fundos se cabível.",
            "3. Custo logístico estimado de frete rodoviário via BR-163 / MT-358 até o canteiro em Tangará da Serra.",
            "4. Comparativo final de TCO (Custo Total de Aquisição) e recomendação clara para a Guimarães Construtora: Comprar localmente no comércio de Tangará da Serra/Cuiabá ou importar de outro estado.",
          ].join("\\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: "deepseek-r1-open",
            temperatura: 0.3,
          });
        }),
      gerarRdoIa: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            obraNome: z.string().min(2),
            etapaAtual: z.string().min(2),
            climaManha: z.string().default("Ensolarado"),
            climaTarde: z.string().default("Nublado"),
            efetivoTotal: z.number().int().positive().default(18),
            servicosExecutados: z.string().min(5),
            ocorrenciasGerais: z.string().optional(),
          }),
        )
        .mutation(async ({ input }) => {
          const prompt = [
            "Você é o Engenheiro Residente da Guimarães Construtora & Engenharia.",
            "Elabore o Relatório Diário de Obra (RDO) oficial e formal conforme normas do CREA-MT e NR-18:",
            `- Cabeçalho: Guimarães Construtora & Engenharia (Tangará da Serra - MT)`,
            `- Obra: ${input.obraNome} | Etapa Principal: ${input.etapaAtual}`,
            `- Condições Climáticas: Manhã: ${input.climaManha} | Tarde: ${input.climaTarde}`,
            `- Efetivo de Produção: ${input.efetivoTotal} profissionais em atividade`,
            `- Serviços Concluídos no Dia: ${input.servicosExecutados}`,
            `- Ocorrências / Interferências Técnicas: ${input.ocorrenciasGerais || "Sem registros de impedimentos ou atrasos."}`,
            "- Segurança do Trabalho (NR-18): DDS (Diálogo Diário de Segurança) realizado, EPIs e EPCs inspecionados.",
            "- Planejamento Operacional para o Próximo Dia.",
          ].join("\\n");
          return OrquestradorLlmMultimodal.executar({
            prompt,
            modeloId: "gemma-2-27b-it",
            temperatura: 0.3,
          });
        }),
      gerarRoteiroVideo: procedimentoComPermissao("construtora.orcar")
        .input(
          z.object({
            obraNome: z.string().min(2),
            estagio: z.string().default("Estrutura e Alvenaria"),
            insumosPrincipais: z.array(z.string()).default([]),
            formato: z.enum(["16:9_landscape", "9:16_reels_shorts"]).default("16:9_landscape"),
          }),
        )
        .mutation(({ input }) =>
          OrquestradorLlmMultimodal.gerarRoteiroVideoObra(
            input.obraNome,
            input.estagio,
            input.insumosPrincipais,
            input.formato,
          ),
        ),
    }),
  });"""

if target in content:
    new_content = content.replace(target, subrouter_ia)
    with open(path, "w", encoding="utf-8") as f:
        f.write(new_content)
    print("Sub-router ia inserido com sucesso em index.ts!")
else:
    print("Alvo não encontrado exatamente em index.ts!")
