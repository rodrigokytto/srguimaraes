/** Job privado e explícito: corpus público, sem clientes, com modelo e orçamento do Cérebro. */
import { createHash } from "node:crypto";
import { conectar, RegistrosPostgres } from "@plataforma/db";
import { configPorAmbiente, criarModuloIA } from "@plataforma/mod-ia";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { clienteMicrosoft, criarMicrosoftIA, type DocumentoMicrosoft } from "./microsoft-ia.ts";

async function executar() {
  if (process.env.MICROSOFT_HOMOLOGACAO_CONFIRMADA !== "corpus-publico-duas-empresas" || !process.env.DATABASE_URL)
    throw Error("Homologação não confirmada.");
  const tenant = "00000000-0000-4000-8000-000000000001";
  // Escopos de homologação: não criam empresas, contatos ou operações comerciais.
  const empresas: Record<string, string> = {
    "homologacao-publica-a": "00000000-0000-4000-8000-000000000aa1",
    "homologacao-publica-b": "00000000-0000-4000-8000-000000000bb1",
  };
  const a = empresas["homologacao-publica-a"]!,
    b = empresas["homologacao-publica-b"]!;
  const corpus: Record<string, DocumentoMicrosoft[]> = {
    [a]: [
      {
        id: "municipio",
        titulo: "Tangará da Serra",
        fonte: "IBGE Cidades — https://cidades.ibge.gov.br/brasil/mt/tangara-da-serra/panorama",
        texto:
          "Tangará da Serra é um município de Mato Grosso. O IBGE publica estatísticas oficiais de Tangará da Serra. Mato Grosso é uma unidade da federação brasileira. Estatísticas municipais não representam preço de imóveis ou vendas comprovadas.",
      },
      {
        id: "estatistica",
        titulo: "Estatísticas municipais",
        fonte: "IBGE — https://www.ibge.gov.br/",
        texto:
          "O IBGE produz estatísticas e informações geográficas sobre o Brasil. Tangará da Serra pertence ao estado de Mato Grosso. As informações do IBGE podem contextualizar estudos municipais, mas não comprovam negócios imobiliários individuais.",
      },
    ],
    [b]: [
      {
        id: "monetaria",
        titulo: "Política monetária",
        fonte: "Banco Central — https://www.bcb.gov.br/controleinflacao",
        texto:
          "O Banco Central do Brasil conduz a política monetária brasileira. O Copom define a meta da taxa Selic. A Selic é uma referência de juros da economia brasileira, não uma oferta individual de crédito ou aprovação de financiamento.",
      },
      {
        id: "juros",
        titulo: "Taxas de juros",
        fonte: "Banco Central — https://www.bcb.gov.br/estatisticas/txjuros",
        texto:
          "O Banco Central divulga estatísticas agregadas de juros por instituição e modalidade. Essas estatísticas de juros não substituem a proposta contratual do banco nem o CET de um cliente. A política monetária e o Copom integram o contexto econômico brasileiro.",
      },
    ],
  };
  const conexao = conectar(process.env.DATABASE_URL);
  try {
    const repo = new RegistrosPostgres(conexao.banco, "ia");
    const ia = criarModuloIA({ ...configPorAmbiente(), repositorio: repo, exemplo: false });
    const runtime = clienteMicrosoft(process.env.IA_MICROSOFT_URL);
    if (!runtime) throw Error("Worker privado ausente.");
    let chamadas = 0;
    const mod = criarMicrosoftIA({
      repositorio: repo,
      runtime,
      resolverEmpresa: async (_t, site) => (empresas[site] ? { id: empresas[site]!, nome: site } : null),
      fonte: async (_t, empresa) => corpus[empresa] ?? [],
      modelo: async (tenantId, prompt, empresaId) => {
        if (++chamadas > 30) throw Error("Limite total da homologação atingido.");
        return ia.cerebro.executar({ tenantId, empresaId, tarefa: "copiloto", prompt, origem: "avaliacao" });
      },
    });
    const caller = mod.router.createCaller({
      tenantId: tenant,
      usuarioId: "homologacao-corpus-publico",
      permissoes: new Set(["ia.ler", "ia.usar", "ia.configurar", "integracoes.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
    const rodada = process.env.RELEASE_SHA ?? new Date().toISOString().slice(0, 10);
    const operacao = async (site: string, tipo: "equipe" | "indexar" | "consultar", pergunta?: string) => {
      const r = await caller.executar({
        site,
        operacao: tipo,
        pergunta,
        chave: `homologacao-publica-${rodada}-${tipo}-${site}`,
      });
      if (r.estado !== "concluida") throw Error(`${tipo}: ${r.erro ?? r.estado}`);
      console.log(
        JSON.stringify({
          etapa: tipo,
          empresa: site,
          ok: true,
          chamadas: r.chamadas,
          modelos: r.modelos,
          custoCentavos: r.custoCentavos,
          citacoes: r.resultado?.citacoes,
          motor: r.resultado?.motor,
        }),
      );
      return r;
    };
    await caller.verificar({ site: "homologacao-publica-a" });
    await operacao(
      "homologacao-publica-a",
      "equipe",
      "Quais limites devem acompanhar uma análise municipal com estas fontes?",
    );
    await operacao("homologacao-publica-a", "indexar");
    const resumoA = await caller.resumo({ site: "homologacao-publica-a" });
    if (!resumoA.indice) throw Error("Índice A não persistido.");
    const snapshotA = await repo.transacao(tenant, (tx) =>
      tx.obter("microsoft_indice", `${a}:${resumoA.indice!.id}`, a),
    );
    if (!snapshotA) throw Error("Snapshot versionado A ausente.");
    const cruzado = await repo.transacao(tenant, (tx) => tx.obter("microsoft_indice", `${a}:atual`, b));
    if (cruzado !== null) throw Error("Índice A visível à empresa B.");
    // O protocolo deve rejeitar a leitura de um trabalho pertencente a outro escopo antes de retornar artefatos.
    const escopo = (empresa: string) => createHash("sha256").update(`${tenant}:${empresa}`).digest("hex");
    const trabalho = await runtime.iniciar({
      escopo: escopo(a),
      operacao: "equipe",
      documentos: corpus[a],
      pergunta: "Qual é o município destas fontes?",
    });
    let recusou = false;
    try {
      await runtime.estado(trabalho.id, escopo(b));
    } catch {
      recusou = true;
    }
    await runtime.cancelar(trabalho.id, escopo(a));
    for (let n = 0; n < 20; n++) {
      if (((await runtime.estado(trabalho.id, escopo(a))) as { estado: string }).estado !== "executando") break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    if (!recusou) throw Error("Protocolo aceitou escopo cruzado.");
    console.log(
      JSON.stringify({
        etapa: "isolamento",
        postgresEmpresaCruzadaRecusada: true,
        protocoloEscopoCruzadoRecusado: true,
      }),
    );
    await operacao("homologacao-publica-b", "indexar");
    const consultaA = await operacao(
      "homologacao-publica-a",
      "consultar",
      "Qual é a relação entre Tangará da Serra, Mato Grosso e IBGE?",
    );
    const consultaB = await operacao(
      "homologacao-publica-b",
      "consultar",
      "Qual é a relação entre Banco Central, Copom e Selic e quais limites se aplicam?",
    );
    const resumoB = await caller.resumo({ site: "homologacao-publica-b" });
    if (!resumoB.indice || resumoB.indice.id === resumoA.indice.id) throw Error("Índices sem isolamento.");
    if (consultaA.indiceId !== resumoA.indice.id || consultaB.indiceId !== resumoB.indice.id)
      throw Error("Consulta sem versão verificável.");
    console.log(
      JSON.stringify({
        ok: true,
        corpus: "publico",
        empresas: 2,
        dadosClientes: false,
        efeitosComerciais: false,
        chamadasNovas: chamadas,
        indicesPersistidosSeparados: true,
      }),
    );
  } finally {
    await conexao.pool.end();
  }
}
executar().catch(() => {
  console.error(
    JSON.stringify({
      ok: false,
      motivo: "Homologação não concluída; conferir etapas e limites. Nenhum efeito comercial.",
    }),
  );
  process.exitCode = 1;
});
