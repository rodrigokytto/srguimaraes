import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { acervoCasaNova, ofertasMercado, RepositorioPostgres, siteCasaNova } from "@plataforma/mod-imobiliaria";
import { ServicoUsuarios } from "./usuarios.ts";

if (
  process.env.BOOTSTRAP_CONFIRMADO !== "1" ||
  !process.env.MIGRACAO_DATABASE_URL ||
  !process.env.SITE_URL_PUBLICA ||
  !process.env.IMOB_SENHA_PAINEL
)
  throw new Error("Bootstrap exige confirmação explícita e referências de banco, URL e senha inicial.");
if (process.env.IMOB_SENHA_PAINEL.length < 12) throw new Error("Senha inicial precisa de pelo menos 12 caracteres.");
const { banco, pool } = conectar(process.env.MIGRACAO_DATABASE_URL);
try {
  const site = siteCasaNova(process.env.SITE_URL_PUBLICA);
  const preservado = await comTenant(banco, site.tenantId, async (tx) => {
    await tx.execute("select pg_advisory_xact_lock(hashtextextended('plataforma:bootstrap',0))");
    const repo = new RepositorioPostgres(tx);
    const existente = await repo.resolverSite(site.chave);
    if (!existente) {
      await repo.salvarSite(site);
      for (const imovel of acervoCasaNova({ fotosBase: process.env.IMOB_FOTOS_BASE })) await repo.salvarImovel(imovel);
      for (const imovel of ofertasMercado()) await repo.salvarImovel(imovel);
    }
    const alvo = existente ?? site;
    await new ServicoUsuarios(new RegistrosPostgres(tx, "acesso")).inicializar(
      alvo.tenantId,
      alvo.chave,
      process.env.IMOB_USUARIO_PAINEL ?? "admin",
      process.env.IMOB_SENHA_PAINEL!,
    );
    return !!existente;
  });
  console.log(JSON.stringify({ ok: true, siteExistentePreservado: preservado }));
} finally {
  await pool.end();
}
