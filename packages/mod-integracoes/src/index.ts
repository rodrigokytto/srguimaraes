import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export interface Integracao {
  id: string;
  nome: string;
  categoria: string;
  estado: "pendente" | "configurada" | "validada" | "falha";
  capacidade: string;
  pendencias: string[];
  verificadaEm: string | null;
  detalhe: string;
}
export const FONTES_PUBLICAS = {
  ibge: {
    nome: "IBGE · municípios de Mato Grosso",
    url: "https://servicodados.ibge.gov.br/api/v1/localidades/estados/MT/municipios",
  },
  bcb: {
    nome: "Banco Central · meta Selic",
    url: "https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json",
  },
} as const;
const municipios = z
  .array(z.object({ id: z.number(), nome: z.string() }))
  .min(1)
  .max(1000);
const taxas = z
  .array(z.object({ data: z.string(), valor: z.string().regex(/^\d+(\.\d+)?$/) }))
  .min(1)
  .max(10);
type Verificacao = {
  id: keyof typeof FONTES_PUBLICAS;
  verificadaEm: string;
  estado: "validada" | "falha";
  dados: unknown;
  detalhe: string;
};
interface Config {
  repositorio: RepositorioRegistros;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  pendenciasFiscal: (tenant: string, empresa: string) => string[];
  feedValido: (tenant: string, site: string) => Promise<boolean>;
  iaConfigurada: boolean;
  requisitar?: typeof fetch;
  agora?: () => Date;
}
export function criarModuloIntegracoes(config: Config) {
  const agora = config.agora ?? (() => new Date());
  const fetcher = config.requisitar ?? fetch;
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  async function verificarPublica(
    tenant: string,
    empresaId: string,
    id: keyof typeof FONTES_PUBLICAS,
    forcar = false,
  ): Promise<Verificacao> {
    const chave = `${empresaId}:${id}`;
    const cache = await config.repositorio.transacao(tenant, (tx) => tx.obter<Verificacao>("verificacao", chave));
    if (!forcar && cache && Date.parse(cache.verificadaEm) > agora().getTime() - 15 * 60_000) return cache;
    let resultado: Verificacao;
    try {
      const r = await fetcher(FONTES_PUBLICAS[id].url, {
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
        headers: { accept: "application/json" },
      });
      if (!r.ok) throw new Error("Fonte indisponível.");
      const texto = await r.text();
      if (texto.length > 1_000_000) throw new Error("Resposta fora do limite.");
      const dados = id === "ibge" ? municipios.parse(JSON.parse(texto)) : taxas.parse(JSON.parse(texto));
      resultado = {
        id,
        verificadaEm: agora().toISOString(),
        estado: "validada",
        dados,
        detalhe: "Consulta de leitura validada com a fonte oficial.",
      };
    } catch {
      resultado = {
        id,
        verificadaEm: agora().toISOString(),
        estado: "falha",
        dados: null,
        detalhe: "A fonte não respondeu com o contrato esperado. Nenhum dado foi inventado.",
      };
    }
    await config.repositorio.transacao(tenant, (tx) => tx.salvar("verificacao", chave, empresaId, resultado));
    return resultado;
  }
  async function listar(tenant: string, site: string): Promise<Integracao[]> {
    const e = await empresa(tenant, site);
    const checks = await config.repositorio.transacao(tenant, (tx) => tx.listar<Verificacao>("verificacao", e.id));
    const lista: Integracao[] = (Object.keys(FONTES_PUBLICAS) as Array<keyof typeof FONTES_PUBLICAS>).map((id) => {
      const check = checks.find((c) => c.id === id);
      const recente = check && Date.parse(check.verificadaEm) > agora().getTime() - 15 * 60_000;
      return {
        id,
        nome: FONTES_PUBLICAS[id].nome,
        categoria: "Dados públicos",
        estado: recente ? check.estado : "configurada",
        capacidade: "Consulta autenticada no sistema a dados públicos oficiais",
        pendencias: [],
        verificadaEm: check?.verificadaEm ?? null,
        detalhe: recente ? check.detalhe : "Adaptador instalado; execute a verificação para confirmar a conexão.",
      };
    });
    const fiscal = config.pendenciasFiscal(tenant, e.id);
    lista.push({
      id: "nfse",
      nome: "NFS-e · provedor fiscal",
      categoria: "Fiscal",
      estado: fiscal.length ? "pendente" : "configurada",
      capacidade: "Envio e consulta por referência; autorização depende da prefeitura",
      pendencias: fiscal,
      verificadaEm: null,
      detalhe: "Adaptador Focus municipal implementado. Não indica emissão homologada ou contratação do serviço.",
    });
    const feed = await config.feedValido(tenant, site).catch(() => false);
    lista.push({
      id: "vrsync",
      nome: "VRSync · ZAP, Viva Real e OLX",
      categoria: "Imobiliária",
      estado: feed ? "validada" : "falha",
      capacidade: "Geração local de XML para portais",
      pendencias: ["Contratar/cadastrar os portais e conciliar retorno de publicação e recebimento de leads."],
      verificadaEm: agora().toISOString(),
      detalhe: feed
        ? "Feed gerado localmente. Validação XSD, publicação e captação externa não foram verificadas."
        : "O feed local não passou na verificação.",
    });
    lista.push({
      id: "persistencia",
      nome: "Banco dos módulos do grupo",
      categoria: "Fundação",
      estado: config.repositorio.modo === "postgres" ? "validada" : "pendente",
      capacidade: "Grafo, histórico e documentos persistentes",
      pendencias:
        config.repositorio.modo === "postgres"
          ? []
          : ["Configurar DATABASE_URL, GRUPO_REPOSITORIO=postgres e executar as migrations."],
      verificadaEm: config.repositorio.modo === "postgres" ? agora().toISOString() : null,
      detalhe:
        config.repositorio.modo === "postgres"
          ? "Consulta ao repositório persistente concluída."
          : "Memória temporária; não habilita transmissão fiscal nem quitação definitiva no ambiente publicado.",
    });
    lista.push({
      id: "ia",
      nome: "Cérebro · provedores de IA",
      categoria: "Inteligência",
      estado: config.iaConfigurada ? "configurada" : "pendente",
      capacidade: "Provedores configurados no módulo IA",
      pendencias: config.iaConfigurada ? [] : ["Configurar provedor/modelo e chave no cofre."],
      verificadaEm: null,
      detalhe: "Configuração não comprova uma execução bem-sucedida. Custos e avaliações são tratados pelo módulo IA.",
    });
    for (const [id, nome, capacidade, pendencias] of [
      [
        "whatsapp",
        "WhatsApp · Cloud API oficial",
        "Atendimento e eventos de entrega",
        ["Configurar aplicação Meta, número, token no cofre, validação do webhook e fila idempotente."],
      ],
      [
        "otica",
        "Óticas · bases de dados",
        "Importação de vendas, produtos e cadastros permitidos",
        [
          "Aguardando os sistemas e fontes, conforme orientação do usuário. Receita permanece no domínio restrito da ótica.",
        ],
      ],
      [
        "construtora",
        "Construtora · bases de dados",
        "Importação de obras, contratos e medições",
        ["Aguardando os sistemas e fontes, conforme orientação do usuário."],
      ],
      [
        "nfe",
        "NF-e / NFC-e",
        "Emissão de documentos de mercadorias",
        ["Implementar adaptador, configurar emitente/certificado e homologar antes de ativar."],
      ],
    ] as const)
      lista.push({
        id,
        nome,
        categoria: "Próximas conexões",
        estado: "pendente",
        capacidade,
        pendencias: [...pendencias],
        verificadaEm: null,
        detalhe: "Não conectado.",
      });
    return lista;
  }
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const integracoesRouter = router({
    listar: procedimentoComPermissao("integracoes.ler")
      .input(entrada)
      .query(({ ctx, input }) => listar(ctx.tenantId, input.site)),
    verificar: procedimentoComPermissao("integracoes.verificar")
      .input(entrada)
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        await Promise.all([verificarPublica(ctx.tenantId, e.id, "ibge"), verificarPublica(ctx.tenantId, e.id, "bcb")]);
        return listar(ctx.tenantId, input.site);
      }),
    fonte: procedimentoComPermissao("integracoes.ler")
      .input(entrada.extend({ id: z.enum(["ibge", "bcb"]) }))
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return verificarPublica(ctx.tenantId, e.id, input.id);
      }),
  });
  return {
    modulo: definirModulo({
      nome: "integracoes",
      versao: "0.1.0",
      descricao: "Catálogo de capacidades e verificação real de fontes e conectores",
      dependeDe: ["core", "imobiliaria", "fiscal"],
      permissoes: ["integracoes.ler", "integracoes.verificar"],
      eventosPublicados: [],
      router: integracoesRouter,
    }),
    router: integracoesRouter,
    verificarPublica,
    listar,
  };
}
