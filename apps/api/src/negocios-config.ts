import type { criarModuloConstrutora } from "@plataforma/mod-construtora";
import { NOME_SERVICO_IDENTIDADE, type ServicoIdentidade } from "@plataforma/mod-core";
import type { ConfigNegocios, EmpresaNegocios, FonteNegocios } from "@plataforma/mod-crm";
import type { criarModuloImobiliaria } from "@plataforma/mod-imobiliaria";
import type { criarModuloPessoas } from "@plataforma/mod-pessoas";
import type { ServicoPortal } from "@plataforma/mod-portal";
import { sinaisCarteira, sinaisConstrutora } from "./negocios-fontes.ts";
import { fonteRegionalNegocios } from "./negocios-regional.ts";
import { fonteEmpresasTga } from "./prospeccao-negocios.ts";
import type { ServicoUsuarios } from "./usuarios.ts";

export function configurarNegocios(d: {
  imobiliaria: ReturnType<typeof criarModuloImobiliaria>;
  construtora: ReturnType<typeof criarModuloConstrutora>;
  pessoas: () => ReturnType<typeof criarModuloPessoas>;
  usuarios: ServicoUsuarios;
  portal: ServicoPortal;
  site: string;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
}): ConfigNegocios {
  const pessoas = d.pessoas;
  return {
    async empresas(ctx) {
      const tem = (p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
      const lista: EmpresaNegocios[] = [];
      if (tem("imobiliaria.lead.ler")) {
        const e = await d.resolverEmpresa(ctx.tenantId, d.site);
        if (e) lista.push({ ...e, origem: "imobiliaria" });
      }
      if (tem("construtora.ler")) {
        const e = await d.construtora.comercial.empresa(ctx.tenantId);
        lista.push({ ...e, origem: "construtora" });
      }
      return lista;
    },
    async responsaveis(ctx, e) {
      const lista = await d.usuarios.listar(ctx.tenantId, d.site);
      const perfis =
        e.origem === "imobiliaria"
          ? ["administrador", "operacao"]
          : ["administrador", "operacao", "construtora_comercial", "construtora_engenheiro"];
      return lista.filter((u) => u.ativo && perfis.includes(u.perfil)).map((u) => ({ id: u.id, nome: u.nome }));
    },
    async iniciarAtendimento(ctx, e, pessoaId, motivo) {
      const r = await pessoas().servico.iniciarAtendimento(
        ctx.tenantId,
        {
          pessoaId,
          empresaId: e.id,
          empresaNome: e.nome,
          empresaTipo: e.origem,
          motivo,
        },
        ctx.usuarioId!,
      );
      for (const evento of r.eventos) await ctx.eventos.publicar(evento.tipo, ctx.tenantId, evento.dados);
      return { pessoaId: r.pessoaId };
    },
    async pessoaValida(ctx, e, id) {
      return (await pessoas().servico.empresasDaPessoa(ctx.tenantId, id)).includes(e.id);
    },
    async contratoPortal(ctx, e, id) {
      const c = await d.portal.fechamento(ctx.tenantId, e.id, id);
      if (!c) return null;
      if (c.pessoaId && ctx.servicos.existe(NOME_SERVICO_IDENTIDADE)) {
        const identidade = ctx.servicos.obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE);
        c.pessoaId = (await identidade.resolver(ctx.tenantId, c.pessoaId))?.pessoaId ?? null;
      }
      return c;
    },
    async fontes(ctx, e) {
      if (e.origem === "construtora") {
        try {
          return [
            ...sinaisConstrutora(await d.construtora.comercial.diagnosticoNegocios(ctx, d.site)),
            ...(await fonteEmpresasTga(ctx, e.id)),
          ];
        } catch {
          return [
            "estoque",
            "operacao",
            "projetos_privados",
            "pncp",
            "obrasgov",
            "contratos",
            "pca",
            "transferegov",
          ].map((id) => ({
            id: `construtora_${id}`,
            disponivel: false,
            sinais: [],
          }));
        }
      }
      const ids = ["imobiliaria_carteira", "imobiliaria_captacao", "imobiliaria_locacao", "imobiliaria_terrenos"];
      let carteira: Awaited<ReturnType<typeof d.imobiliaria.comercial.diagnosticoNegocios>>;
      try {
        carteira = await d.imobiliaria.comercial.diagnosticoNegocios(ctx.tenantId, e.id);
      } catch {
        return [...ids, "ofertas_construtora"].map((id) => ({ id, disponivel: false, sinais: [] }));
      }
      const mapa = new Map<string, string>();
      let identidadesDisponiveis = true;
      try {
        for (const p of carteira.pedidos) {
          const pessoa = await pessoas().servico.pessoaDaFonte(ctx.tenantId, e.id, "imobiliaria", p.id);
          if (pessoa) {
            const canonica = ctx.servicos.existe(NOME_SERVICO_IDENTIDADE)
              ? await ctx.servicos.obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE).resolver(ctx.tenantId, pessoa)
              : null;
            if (canonica) mapa.set(p.id, canonica.pessoaId);
          }
        }
      } catch {
        identidadesDisponiveis = false;
      }
      const fontes = sinaisCarteira(carteira, mapa, new Date().toISOString());
      if (!identidadesDisponiveis) {
        const f = fontes.find((f) => f.id === "imobiliaria_captacao")!;
        f.disponivel = false;
        f.sinais = [];
      }
      const ofertas: FonteNegocios = { id: "ofertas_construtora", disponivel: false, sinais: [] };
      if (ctx.permissoes.has("construtora.ler") || ctx.permissoes.has("*"))
        try {
          const unidades = await d.construtora.comercial.ofertas(ctx.tenantId);
          const acoes = await d.imobiliaria.comercial.acoesExternas(ctx.tenantId, e.id, unidades);
          ofertas.disponivel = true;
          ofertas.sinais = acoes
            .filter((a) => a.evidencia)
            .map((a) => ({
              chave: `${a.referenciaId}:${a.itemId}`,
              frente: "vender_unidade",
              titulo: "Unidade do grupo compatível com procura própria",
              descricao:
                "Correspondência verificável entre procura e oferta da construtora. Confirmar interesse, disponibilidade e regras de compartilhamento antes de transferir o atendimento entre empresas.",
              cidade: carteira.pedidos.find((p) => p.id === a.referenciaId)?.procura?.cidade ?? "Cidade a confirmar",
              referencia: `Correspondência de atendimento ${carteira.pedidos.find((p) => p.id === a.referenciaId)?.protocolo ?? a.referenciaId}`,
              url: a.evidencia!.link,
              observadoEm: a.evidencia!.observadoEm,
              versao: a.versaoOrigem,
              natureza: "oferta_propria",
              pendencias: ["Nenhum dado do cliente foi transferido à construtora por esta correspondência."],
              ...(mapa.get(a.referenciaId) ? { pessoaId: mapa.get(a.referenciaId) } : {}),
              valorReferenciaCentavos: a.evidencia!.precoCentavos,
              naturezaValor: "preco_tabela",
            }));
        } catch {
          ofertas.disponivel = false;
        }
      return [...fontes, ofertas, await fonteRegionalNegocios(ctx, e), ...(await fonteEmpresasTga(ctx, e.id))];
    },
  };
}
