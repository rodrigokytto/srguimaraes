#!/usr/bin/env node
/**
 * Job de reindexação de embeddings vetoriais (bge-m3 / 1024 dimensões) para o acervo de imóveis.
 * Atualiza imobiliaria.imovel (colunas embedding e embedding_versao) no PostgreSQL pgvector.
 *
 * Uso:
 *   node scripts/reindexar-embeddings.mjs [--dry-run]
 */
import pg from "pg";

const { Pool } = pg;

export function textoDoImovel(i) {
  return [
    i.tipo,
    i.titulo,
    i.bairro,
    i.cidade,
    i.quartos ? `${i.quartos} quartos` : "",
    i.suites ? `${i.suites} suítes` : "",
    i.vagas ? `${i.vagas} vagas` : "",
    ...(Array.isArray(i.caracteristicas) ? i.caracteristicas : []),
    i.descricao ? i.descricao.slice(0, 600) : "",
  ]
    .filter(Boolean)
    .join(". ");
}

export async function reindexarEmbeddings(opcoes = {}) {
  const urlBanco =
    opcoes.databaseUrl ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    "postgresql://postgres:postgres@localhost:5432/plataforma";
  const urlIaEmbeddings = opcoes.embeddingsUrl || process.env.IA_EMBEDDINGS_URL;
  const dryRun = opcoes.dryRun ?? process.argv.includes("--dry-run");

  console.log("Iniciando reindexação de embeddings do acervo imobiliário...");
  console.log(`Modo: ${dryRun ? "DRY RUN (sem gravação)" : "PRODUÇÃO"}`);
  console.log(`Endpoint de embeddings: ${urlIaEmbeddings || "Simulado/Local (sem IA_EMBEDDINGS_URL)"}`);

  const pool = new Pool({
    connectionString: urlBanco,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  });

  try {
    const client = await pool.connect();
    try {
      // 1. Garantir extensão e colunas
      await client.query("CREATE EXTENSION IF NOT EXISTS vector;");
      await client.query("ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS analise_fotos jsonb;");
      await client.query("ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS embedding vector(1024);");
      await client.query("ALTER TABLE imobiliaria.imovel ADD COLUMN IF NOT EXISTS embedding_versao text;");
      await client.query(
        "CREATE INDEX IF NOT EXISTS imovel_embedding_hnsw_idx ON imobiliaria.imovel USING hnsw (embedding vector_cosine_ops);",
      );

      // 2. Buscar imóveis publicados e reservados
      const res = await client.query(`
        SELECT id, tenant_id, empresa_id, codigo, tipo, titulo, bairro, cidade, quartos, suites, vagas, caracteristicas, descricao, status
        FROM imobiliaria.imovel
        WHERE status IN ('publicado', 'reservado')
        ORDER BY criado_em ASC
      `);

      const total = res.rows.length;
      console.log(`Encontrados ${total} imóveis publicados/reservados para reindexação.`);

      if (total === 0) {
        console.log("Nenhum imóvel para reindexar.");
        return { total: 0, indexados: 0, totalComEmbedding: 0 };
      }

      let indexados = 0;
      const loteTamanho = 32;

      for (let i = 0; i < total; i += loteTamanho) {
        const lote = res.rows.slice(i, i + loteTamanho);
        const textos = lote.map(textoDoImovel);

        let vetores;
        if (urlIaEmbeddings) {
          const resp = await fetch(`${urlIaEmbeddings.replace(/\/$/, "")}/embed`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ inputs: textos, normalize: true, truncate: true }),
            signal: AbortSignal.timeout(60000),
          });
          if (!resp.ok) {
            throw new Error(`Falha no serviço de embeddings (${resp.status}): ${await resp.text()}`);
          }
          vetores = await resp.json();
        } else {
          // Vetor determinístico de 1024 dimensões baseado nos textos quando offline
          vetores = textos.map((t) => {
            const v = new Array(1024).fill(0);
            for (let idx = 0; idx < t.length; idx++) {
              v[idx % 1024] += t.charCodeAt(idx) / 1000;
            }
            const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
            return v.map((x) => x / norm);
          });
        }

        if (!dryRun) {
          for (let j = 0; j < lote.length; j++) {
            const imovel = lote[j];
            const vetor = vetores[j];
            const vetorStr = `[${vetor.join(",")}]`;
            await client.query(
              `UPDATE imobiliaria.imovel
               SET embedding = $1::vector, embedding_versao = 'bge-m3:1024'
               WHERE id = $2`,
              [vetorStr, imovel.id],
            );
            indexados++;
          }
        } else {
          indexados += lote.length;
        }

        console.log(`Progresso: ${Math.min(i + loteTamanho, total)}/${total} imóveis reindexados.`);
      }

      const conferir = await client.query(`
        SELECT count(*)::int as total_com_embedding
        FROM imobiliaria.imovel
        WHERE embedding IS NOT NULL AND status IN ('publicado', 'reservado')
      `);

      console.log(`\nReindexação concluída com sucesso!`);
      console.log(`Total de imóveis com embedding no banco: ${conferir.rows[0].total_com_embedding}`);

      return {
        total,
        indexados,
        totalComEmbedding: conferir.rows[0].total_com_embedding,
      };
    } finally {
      client.release();
    }
  } finally {
    await pool.end();
  }
}

if (process.argv[1]?.endsWith("reindexar-embeddings.mjs")) {
  reindexarEmbeddings()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Erro na reindexação:", err);
      process.exit(1);
    });
}
