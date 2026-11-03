import type { FonteNegocios } from "@plataforma/mod-crm";
import type { EmpresasTga } from "@plataforma/mod-integracoes";
import type { ContextoPlataforma } from "@plataforma/modulo-sdk";
/** Recorte comercial completo dos registros conhecidos, não da cidade: supressões saem imediatamente do CRM. */
export async function fonteEmpresasTga(
  ctx: Pick<ContextoPlataforma, "servicos" | "permissoes"> & { tenantId: string },
  empresa: string,
): Promise<FonteNegocios[]> {
  const vazias: FonteNegocios[] = Array.from({ length: 100 }, (_, i) => ({
    id: `empresas_tga_${String(i).padStart(2, "0")}`,
    disponivel: false,
    sinais: [],
  }));
  if (
    (!ctx.permissoes.has("integracoes.ler") && !ctx.permissoes.has("*")) ||
    !ctx.servicos.existe("integracoes.empresasTga")
  )
    return vazias;
  try {
    const d = await ctx.servicos
      .obter<Pick<EmpresasTga, "comercial">>("integracoes.empresasTga")
      .comercial(ctx.tenantId, empresa);
    // Particionamento estável por hash; não pressupõe que CNPJ seja exclusivamente numérico.
    const fontes = vazias.map((f) => ({ ...f, disponivel: true, parcial: false }));
    for (const c of d.candidatos) {
      let hash = 0;
      for (const letra of c.cnpj) hash = (hash * 31 + letra.charCodeAt(0)) % 100;
      fontes[hash]!.sinais.push({
        chave: c.cnpj,
        frente: "atender_empresa",
        titulo: `Avaliar parceria: ${c.nome}`.slice(0, 180),
        descricao: `${c.atividade}. ${c.motivo} Bairro: ${c.bairro}. Cadastro público não comprova interesse comercial. Cobertura externa ${d.parcial ? "parcial" : "com paginação concluída"}.`,
        cidade: "Tangará da Serra",
        referencia: `Estabelecimento ${c.cnpj}`,
        url: c.url,
        observadoEm: c.observadoEm,
        versao: c.versao,
        natureza: "referencia_publica",
        pendencias: c.pendencias,
      });
    }
    // Excesso em uma partição fica indisponível, nunca vira retirada silenciosa.
    return fontes.map((f) => (f.sinais.length > 1000 ? { id: f.id, disponivel: false, sinais: [] } : f));
  } catch {
    return vazias;
  }
}
