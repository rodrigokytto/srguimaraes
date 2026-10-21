import type { ContextoExecucao } from "@plataforma/mod-automacao";
import type { UsuarioPublico } from "./usuarios.ts";

interface Dependencias {
  resolverSite: (site: string) => Promise<{ tenantId: string; empresaId: string; chave: string } | null>;
  listarUsuarios: (tenant: string, site: string) => Promise<UsuarioPublico[]>;
  permissoes: (u: UsuarioPublico) => string[];
  agendadorLiberado: () => boolean;
}
export async function autorizarExecucao(ctx: ContextoExecucao, d: Dependencias) {
  const site = await d.resolverSite(ctx.site);
  if (!site || site.tenantId !== ctx.tenantId || site.empresaId !== ctx.empresaId) return false;
  if (ctx.ator === "agendador")
    return (
      d.agendadorLiberado() &&
      ctx.permissoes.every((p) => ["dados.ler", "dados.importar", "integracoes.verificar", "fiscal.ler"].includes(p))
    );
  const usuario = (await d.listarUsuarios(ctx.tenantId, site.chave)).find((u) => u.id === ctx.ator);
  if (!usuario?.ativo) return false;
  const atuais = d.permissoes(usuario);
  return ctx.permissoes.every((p) => atuais.includes(p));
}
