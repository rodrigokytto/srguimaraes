import type { RepositorioRegistros } from "@plataforma/db";
import {
  NOME_SERVICO_CONSENTIMENTOS,
  NOME_SERVICO_IDENTIDADE,
  type ServicoConsentimentos,
  type ServicoIdentidade,
} from "@plataforma/mod-core";
import {
  type ColetaDocumento,
  type ContextoPlataforma,
  coletaDocumentoSchema,
  type FerramentaAgente,
  NOME_SERVICO_ASSINATURA_CAPTACAO,
  NOME_SERVICO_DOSSIE_CAPTACAO,
  podeVerAgendaEquipe,
  procedimentoComPermissao,
  router,
  type ServicoAssinaturaCaptacao,
  type ServicoDossieCaptacao,
  validarColetaDocumento,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { AssistenteFicha, planejarFicha } from "./assistente-ficha.ts";
import { checklistCaptacao, prepararAutorizacaoAssinavel, prepararFichaCaptacao, prepararMinuta } from "./captacao.ts";
import { NOME_SERVICO_CONTATOS, type ServicoContatos } from "./contatos.ts";
import {
  analisarFicha,
  type FichaCliente,
  FichasCliente,
  fichaClienteSchema,
  interacaoFichaSchema,
  type OfertaFicha,
} from "./ficha-cliente.ts";
import type { ConfigNegocios } from "./negocios-router.ts";

type Ctx = ContextoPlataforma & { tenantId: string };
export interface AnexoFicha {
  coletaRegistrada?: boolean;
  id: string;
  nomeArquivo: string;
  tipo: string;
  estado: string;
  tamanhoBytes: number;
  antivirus: string;
  criadoEm: string;
}
export interface ConfigFichaCliente {
  arquivos?: {
    disponivel: () => boolean;
    listar: (ctx: Ctx, e: string, pessoas: string[], fichaId: string) => Promise<AnexoFicha[]>;
    enviar: (
      ctx: Ctx,
      e: string,
      p: string,
      fichaId: string,
      objetivo: string,
      dados: {
        coleta: ColetaDocumento;
        nomeArquivo: string;
        mime: "application/pdf" | "image/jpeg" | "image/png";
        tipo: "rg" | "cnh" | "cin" | "comprovante_residencia" | "matricula_imovel" | "contrato" | "outros";
        conteudoBase64: string;
      },
    ) => Promise<AnexoFicha>;
    baixar: (ctx: Ctx, id: string) => Promise<{ nomeArquivo: string; mime: string; conteudoBase64: string }>;
  };
  acesso: ConfigNegocios;
  ordenar?: (ctx: Ctx, empresaId: string, prompt: string) => Promise<{ texto: string; bloqueado?: boolean }>;
  ofertas: (ctx: Ctx, empresaId: string) => Promise<OfertaFicha[]>;
}
export function criarRotasFichaCliente(
  repo: RepositorioRegistros,
  config: ConfigFichaCliente | undefined,
  agora = () => new Date(),
) {
  const assistente = new AssistenteFicha(repo, agora);
  const fichas = new FichasCliente(repo, agora),
    base = z.object({ empresaId: z.string().uuid(), pessoaId: z.string().uuid() });
  const tem = (ctx: Ctx, p: string) => ctx.permissoes.has("*") || ctx.permissoes.has(p);
  async function acesso(ctx: Ctx, input: z.infer<typeof base>, gravar = false) {
    if (!tem(ctx, "pessoas.ler") || !(tem(ctx, "pessoas.ver_dados_completos") || tem(ctx, "crm.ficha.captar")))
      throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para o Cliente 360." });
    if (!config) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Ficha comercial não configurada." });
    const empresa = (await config.acesso.empresas(ctx)).find((e) => e.id === input.empresaId);
    const identidade = ctx.servicos.existe(NOME_SERVICO_IDENTIDADE)
      ? await ctx.servicos.obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE).resolver(ctx.tenantId, input.pessoaId)
      : null;
    const pessoaId = identidade?.pessoaId ?? input.pessoaId;
    if (!empresa || !(await config.acesso.pessoaValida?.(ctx, empresa, pessoaId)))
      throw new TRPCError({ code: "NOT_FOUND", message: "Cliente não disponível nesta empresa." });
    if (gravar && !(tem(ctx, "pessoas.ver_dados_completos") || tem(ctx, "crm.ficha.captar")))
      throw new TRPCError({ code: "FORBIDDEN", message: "A edição exige acesso aos dados completos do cliente." });
    return { empresa, pessoaId, aliases: identidade?.aliases ?? [pessoaId] };
  }
  const ordenar = (ctx: Ctx, empresaId: string) =>
    config?.ordenar && tem(ctx, "ia.usar") ? (prompt: string) => config!.ordenar!(ctx, empresaId, prompt) : undefined;
  const entradaEmpresaAssistente = base.extend({ habilitado: z.boolean() });
  const financeiro = (ctx: Ctx, f: FichaCliente): FichaCliente =>
    tem(ctx, "portal.financeiro")
      ? f
      : {
          ...f,
          dados: {
            ...f.dados,
            captacao: f.dados.captacao ? { ...f.dados.captacao, financeiro: undefined } : undefined,
          },
        };
  return router({
    empresasAtendimento: procedimentoComPermissao("crm.comercial.ler")
      .input(z.strictObject({ pessoaId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        if (!tem(ctx, "pessoas.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso ao cadastro." });
        if (!config) return [];
        return Promise.all(
          (await config.acesso.empresas(ctx)).map(async (empresa) => ({
            ...empresa,
            vinculada: !!(await config.acesso.pessoaValida?.(ctx, empresa, input.pessoaId)),
            podeIncluir:
              tem(ctx, "crm.comercial.gravar") &&
              tem(ctx, "pessoas.gravar") &&
              tem(ctx, "pessoas.ver_dados_completos") &&
              !!config.acesso.iniciarAtendimento,
          })),
        );
      }),
    iniciarAtendimento: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        base.extend({ motivo: z.string().trim().min(10).max(300), solicitadoPeloCliente: z.literal(true) }).strict(),
      )
      .mutation(async ({ ctx, input }) => {
        if (!tem(ctx, "pessoas.ler") || !tem(ctx, "pessoas.gravar") || !tem(ctx, "pessoas.ver_dados_completos"))
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "A inclusão exige permissão para cadastrar e consultar dados completos.",
          });
        const empresa = (await config?.acesso.empresas(ctx))?.find((e) => e.id === input.empresaId);
        if (!empresa || !config?.acesso.iniciarAtendimento)
          throw new TRPCError({ code: "FORBIDDEN", message: "Atendimento não disponível para este perfil." });
        return config.acesso.iniciarAtendimento(ctx, empresa, input.pessoaId, input.motivo);
      }),
    prepararFichaCaptacao: procedimentoComPermissao("crm.comercial.ler")
      .input(base.extend({ id: z.string().uuid(), versao: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input);
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        const f = lista.find((f) => f.id === input.id && f.versao === input.versao);
        if (!f)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ficha alterada ou indisponível. Atualize antes de imprimir.",
          });
        if (!["vender", "locar"].includes(f.dados.objetivo))
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Esta ficha não é uma captação." });
        const responsavel =
          (await config!.acesso.responsaveis(ctx, a.empresa)).find((r) => r.id === f.dados.responsavelId)?.nome ??
          "Responsável a conferir";
        const resultado = prepararFichaCaptacao(
          financeiro(ctx, f).dados,
          a.empresa.nome,
          f.versao,
          tem(ctx, "portal.financeiro"),
          responsavel,
        );
        await ctx.eventos.publicar("crm.ficha.copia_preparada", ctx.tenantId, {
          empresaId: a.empresa.id,
          fichaId: f.id,
          versao: f.versao,
        });
        const tarefas = (await assistente.tarefas(ctx.tenantId, a.empresa.id, f.pessoaId)).filter(
          (t) => t.fichaId === f.id && t.versaoFicha === f.versao && t.estado === "pendente",
        );
        return {
          ...resultado,
          referencia: f.id.slice(0, 8),
          analise: {
            origem: tarefas.some((t) => t.origem === "ia") ? ("ia" as const) : ("regras" as const),
            prioridades: (tarefas.length ? tarefas : planejarFicha(f.dados, [], agora())).slice(0, 3).map((t) => ({
              titulo: t.codigo === "qualificar" ? "Completar informações da captação" : t.titulo,
              motivo: t.motivo,
            })),
            proximaAcao: f.dados.proximaAcao,
            encerrada: ["concluido", "suspenso"].includes(f.dados.etapa),
          },
        };
      }),
    abrirDossie: procedimentoComPermissao("crm.comercial.gravar")
      .input(base.extend({ id: z.string().uuid(), versao: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        if (!["documentos.enviar", "documentos.ler"].every((p) => tem(ctx, p)))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão da central de documentos." });
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        const f = lista.find((f) => f.id === input.id && f.versao === input.versao);
        if (!f)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ficha alterada ou indisponível. Atualize antes de continuar.",
          });
        if (
          f.autor !== ctx.usuarioId &&
          f.dados.responsavelId !== ctx.usuarioId &&
          !tem(ctx, "crm.comercial.configurar")
        )
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Somente responsável ou gestor pode abrir o dossiê desta ficha.",
          });
        const c = f.dados.captacao;
        if (!c || !["vender", "locar"].includes(f.dados.objetivo))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Abra uma ficha de captação de venda ou locação.",
          });
        if (!ctx.servicos.existe(NOME_SERVICO_DOSSIE_CAPTACAO))
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Central de dossiês não está disponível." });
        return ctx.servicos.obter<ServicoDossieCaptacao>(NOME_SERVICO_DOSSIE_CAPTACAO).abrir(ctx, {
          fichaId: f.id,
          versao: f.versao,
          empresaId: a.empresa.id,
          pessoaId: a.pessoaId,
          jornada: f.dados.objetivo === "vender" ? "captacao_venda" : "captacao_locacao",
          titulo: `Captação CRM · ${c.codigoImovel || f.id.slice(0, 8)}`,
          proprietario: {
            nome: c.proprietarioNome,
            cpf: c.cpf,
            rg: c.rg,
            profissao: c.profissao,
            telefone: c.proprietarioTelefone,
            endereco: c.enderecoProprietario,
          },
          imovel: {
            codigoImovel: c.codigoImovel,
            endereco: c.enderecoPrivado,
            areaTerreno: c.areaTerreno,
            areaConstruida: c.areaConstruida,
            descricao: c.descricaoImovel,
            ucEnergia: c.energiaUc,
            ucAgua: c.samaeUc,
          },
          valorPretendido: c.valorPretendido,
          comissaoPct: c.comissaoVendaPct,
          administracaoPct: c.administracaoPct,
          primeiroAluguelPct: c.primeiroAluguelPct,
          renovacaoPct: c.renovacaoPct,
        });
      }),
    assinaturasCaptacao: procedimentoComPermissao("crm.comercial.ler")
      .input(base.extend({ id: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const a = await acesso(ctx, input);
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        if (!lista.some((f) => f.id === input.id))
          throw new TRPCError({ code: "NOT_FOUND", message: "Ficha indisponível." });
        if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CAPTACAO)) return [];
        return ctx.servicos
          .obter<ServicoAssinaturaCaptacao>(NOME_SERVICO_ASSINATURA_CAPTACAO)
          .listar(ctx, { fichaId: input.id, empresaId: a.empresa.id, pessoaId: a.pessoaId, aliasesPessoa: a.aliases });
      }),
    assinarAutorizacao: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        base
          .extend({
            id: z.string().uuid(),
            versao: z.number().int().positive(),
            revisada: z.literal(true),
            canais: z
              .array(
                z
                  .object({
                    papel: z.enum(["proprietario", "conjuge"]),
                    canal: z.enum(["email", "presencial"]),
                    email: z.string().trim().max(200).optional(),
                  })
                  .strict(),
              )
              .min(1)
              .max(2),
          })
          .strict(),
      )
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        if (!["documentos.ler", "documentos.enviar"].every((p) => tem(ctx, p)))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para assinatura documental." });
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        const f = lista.find((f) => f.id === input.id && f.versao === input.versao);
        if (!f)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ficha alterada. Atualize e confira a autorização novamente.",
          });
        if (
          f.autor !== ctx.usuarioId &&
          f.dados.responsavelId !== ctx.usuarioId &&
          !tem(ctx, "crm.comercial.configurar")
        )
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Somente responsável ou gestor pode preparar a assinatura.",
          });
        if (
          !input.canais.some((c) => c.papel === "proprietario") ||
          new Set(input.canais.map((c) => c.papel)).size !== input.canais.length
        )
          throw new TRPCError({ code: "BAD_REQUEST", message: "Inclua o proprietário uma única vez." });
        const c = f.dados.captacao;
        if (input.canais.some((s) => s.papel === "conjuge") && c?.possuiConjuge !== "sim")
          throw new TRPCError({ code: "BAD_REQUEST", message: "Confira o cônjuge na ficha antes de incluí-lo." });
        let autorizacao: ReturnType<typeof prepararAutorizacaoAssinavel>;
        try {
          autorizacao = prepararAutorizacaoAssinavel(f.dados, a.empresa.nome, f.versao);
        } catch {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Complete e revise a autorização antes da assinatura.",
          });
        }
        if (!ctx.servicos.existe(NOME_SERVICO_ASSINATURA_CAPTACAO))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Assinatura própria indisponível nesta instalação.",
          });
        return ctx.servicos.obter<ServicoAssinaturaCaptacao>(NOME_SERVICO_ASSINATURA_CAPTACAO).criar(ctx, {
          origem: { fichaId: f.id, versao: f.versao, empresaId: a.empresa.id, pessoaId: a.pessoaId },
          ...autorizacao,
          empresaNome: a.empresa.nome,
          signatarios: input.canais.map((s) => ({
            ...s,
            nome: s.papel === "proprietario" ? c!.proprietarioNome : c!.conjugeNome,
            cpf: s.papel === "proprietario" ? c!.cpf : c!.conjugeCpf,
          })),
        });
      }),
    prepararAutorizacao: procedimentoComPermissao("crm.comercial.gravar")
      .input(base.extend({ id: z.string().uuid(), versao: z.number().int().positive() }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        const f = lista.find((f) => f.id === input.id && f.versao === input.versao);
        if (!f)
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ficha alterada ou indisponível. Atualize antes de gerar.",
          });
        let minuta: ReturnType<typeof prepararMinuta>;
        try {
          minuta = prepararMinuta(f.dados, a.empresa.nome, f.versao);
        } catch {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Complete os campos essenciais indicados no checklist antes de gerar a minuta.",
          });
        }
        await ctx.eventos.publicar("crm.ficha.autorizacao_preparada", ctx.tenantId, {
          empresaId: a.empresa.id,
          fichaId: f.id,
          versao: f.versao,
        });
        return { ...minuta, assinatura: prepararAutorizacaoAssinavel(f.dados, a.empresa.nome, f.versao) };
      }),

    configurarAssistente: procedimentoComPermissao("crm.comercial.configurar")
      .input(entradaEmpresaAssistente)
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        return assistente.configurar(ctx.tenantId, a.empresa.id, ctx.usuarioId ?? "equipe", input.habilitado);
      }),
    organizar: procedimentoComPermissao("crm.comercial.gravar")
      .input(base)
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        const ofertas = await config!.ofertas(ctx, a.empresa.id);
        const resultados = [];
        for (const f of lista.slice(0, 20)) {
          resultados.push(
            await assistente.organizar(
              ctx.tenantId,
              a.empresa.id,
              f.pessoaId,
              ctx.usuarioId ?? "equipe",
              f,
              ofertas,
              ordenar(ctx, a.empresa.id),
            ),
          );
          await repo.transacao(ctx.tenantId, (tx) =>
            tx.salvar("assistente_ficha_execucao", f.id, a.empresa.id, {
              pessoaId: f.pessoaId,
              estado: "concluida",
              em: agora().toISOString(),
              versao: f.versao,
            }),
          );
        }
        await ctx.eventos.publicar("crm.ficha.organizada", ctx.tenantId, {
          empresaId: a.empresa.id,
          pessoaId: a.pessoaId,
          fichas: resultados.length,
        });
        return { resultados, parcial: lista.length > 20, enviosExecutados: false as const };
      }),
    concluirTarefa: procedimentoComPermissao("crm.comercial.gravar")
      .input(base.extend({ id: z.string().min(1).max(150) }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        const tarefas = (
          await Promise.all(a.aliases.map((p) => assistente.tarefas(ctx.tenantId, a.empresa.id, p)))
        ).flat();
        const tarefa = tarefas.find((t) => t.id === input.id);
        if (!tarefa) throw new TRPCError({ code: "NOT_FOUND", message: "Tarefa indisponível." });
        return assistente.concluir(
          ctx.tenantId,
          a.empresa.id,
          tarefa.pessoaId,
          ctx.usuarioId ?? "equipe",
          tarefa.id,
          tem(ctx, "crm.comercial.configurar"),
        );
      }),
    fila: procedimentoComPermissao("crm.comercial.ler")
      .input(
        z.object({
          empresaId: z.string().uuid(),
          limite: z.number().int().min(1).max(500).default(500),
          incluirAnalise: z.boolean().default(false),
          somenteMinhas: z.boolean().default(false),
        }),
      )
      .query(async ({ ctx, input }) => {
        const acessoFicha = tem(ctx, "pessoas.ver_dados_completos") || tem(ctx, "crm.ficha.captar");
        const equipe = podeVerAgendaEquipe(ctx.permissoes) && !input.somenteMinhas;
        if (!config || !tem(ctx, "pessoas.ler") || (!acessoFicha && !tem(ctx, "agenda.equipe.ler")))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso à fila de clientes." });
        const empresa = (await config.acesso.empresas(ctx)).find((e) => e.id === input.empresaId);
        if (!empresa) throw new TRPCError({ code: "FORBIDDEN", message: "Empresa indisponível." });
        const incluirAnalise = input.incluirAnalise && acessoFicha;
        const ofertas = incluirAnalise ? await config.ofertas(ctx, empresa.id) : [];
        const lista = (await fichas.listarEmpresa(ctx.tenantId, empresa.id)).filter(
            (ficha) => equipe || (!!ctx.usuarioId && ficha.dados.responsavelId === ctx.usuarioId),
          ),
          retorno: {
            id: string;
            pessoaId: string;
            objetivo: string;
            etapa: string;
            proximaAcao: string;
            prazo: string;
            vencida: boolean;
            responsavelId: string;
            analise?: Pick<
              ReturnType<typeof analisarFicha>,
              "perguntas" | "totalCompativeis" | "pendentes" | "opcoes" | "proximaAcao" | "captacao"
            >;
          }[] = [];
        lista.sort(
          (a, b) =>
            Number(
              !["concluido", "suspenso"].includes(b.dados.etapa) && Date.parse(b.dados.prazoAcao) < agora().getTime(),
            ) -
              Number(
                !["concluido", "suspenso"].includes(a.dados.etapa) && Date.parse(a.dados.prazoAcao) < agora().getTime(),
              ) || a.dados.prazoAcao.localeCompare(b.dados.prazoAcao),
        );
        for (const f of lista.slice(0, input.limite)) {
          let pessoa = f.pessoaId;
          if (ctx.servicos.existe(NOME_SERVICO_IDENTIDADE)) {
            const r = await ctx.servicos
              .obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE)
              .resolver(ctx.tenantId, pessoa);
            if (!r) continue;
            pessoa = r.pessoaId;
          }
          if (!(await config.acesso.pessoaValida?.(ctx, empresa, pessoa))) continue;
          const analise = incluirAnalise ? analisarFicha(f.dados, ofertas, agora()) : undefined;
          retorno.push({
            id: f.id,
            pessoaId: pessoa,
            responsavelId: f.dados.responsavelId,
            ...(analise
              ? {
                  analise: {
                    perguntas: analise.perguntas,
                    totalCompativeis: analise.totalCompativeis,
                    pendentes: analise.pendentes,
                    opcoes: analise.opcoes.slice(0, 3),
                    proximaAcao: analise.proximaAcao,
                    captacao: analise.captacao,
                  },
                }
              : {}),
            objetivo: f.dados.objetivo,
            etapa: f.dados.etapa,
            proximaAcao: f.dados.proximaAcao,
            prazo: f.dados.prazoAcao,
            vencida:
              !["suspenso", "concluido"].includes(f.dados.etapa) && Date.parse(f.dados.prazoAcao) < agora().getTime(),
          });
        }
        retorno.sort((a, b) => Number(b.vencida) - Number(a.vencida) || a.prazo.localeCompare(b.prazo));
        return {
          itens: retorno,
          parcial: lista.length > input.limite,
          limite: input.limite,
          usuarioId: ctx.usuarioId,
          calculadoEm: agora().toISOString(),
        };
      }),
    painel: procedimentoComPermissao("crm.comercial.ler")
      .input(base)
      .query(async ({ ctx, input }) => {
        const a = await acesso(ctx, input),
          ofertas = await config!.ofertas(ctx, a.empresa.id);
        const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
        let contato: { permitido: boolean; motivo?: string; liberadoEm?: string } = {
          permitido: false,
          motivo: "Limite de contato indisponível; conferir antes de abordar.",
        };
        if (ctx.servicos.existe(NOME_SERVICO_CONTATOS)) {
          try {
            const r = await ctx.servicos
              .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
              .consultar(ctx.tenantId, a.pessoaId);
            contato = { permitido: r.permitido, motivo: r.motivo, liberadoEm: r.liberadoEm?.toISOString() };
          } catch {
            /* Mantém bloqueio se o diário do grupo estiver indisponível. */
          }
        }
        const baseContato = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
          ? await ctx.servicos
              .obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
              .possuiBase(ctx.tenantId, a.pessoaId, "atendimento", a.empresa.id)
              .catch(() => false)
          : false;
        if (!baseContato)
          contato = { permitido: false, motivo: "Confirmar a base de atendimento no Cliente 360 antes de abordar." };
        const interacoes = (await Promise.all(a.aliases.map((p) => fichas.interacoes(ctx.tenantId, a.empresa.id, p))))
          .flat()
          .sort((a, b) => b.ocorridoEm.localeCompare(a.ocorridoEm));
        return {
          assistente: {
            ...(await assistente.configuracao(ctx.tenantId, a.empresa.id)),
            iaDisponivel: !!ordenar(ctx, a.empresa.id),
            podeConfigurar: tem(ctx, "crm.comercial.configurar"),
            tarefas: (
              await Promise.all(a.aliases.map((p) => assistente.tarefas(ctx.tenantId, a.empresa.id, p)))
            ).flat(),
            execucoes: (
              await repo.transacao(ctx.tenantId, (tx) =>
                tx.listar<{ pessoaId: string; estado: string; em: string; versao: number }>(
                  "assistente_ficha_execucao",
                  a.empresa.id,
                ),
              )
            ).filter((x) => a.aliases.includes(x.pessoaId)),
          },
          interacoes: interacoes.slice(0, 200),
          totalInteracoes: interacoes.length,
          interacoesParciais: interacoes.length > 200,
          empresa: a.empresa,
          pessoaId: a.pessoaId,
          usuarioId: ctx.usuarioId,
          podeAbrirDossie:
            ctx.servicos.existe(NOME_SERVICO_DOSSIE_CAPTACAO) &&
            tem(ctx, "documentos.enviar") &&
            tem(ctx, "documentos.ler"),
          podeAnexar: !!config?.arquivos?.disponivel() && tem(ctx, "documentos.enviar"),
          podeFinanceiro: tem(ctx, "portal.financeiro"),
          podeGravar:
            tem(ctx, "crm.comercial.gravar") &&
            (tem(ctx, "pessoas.ver_dados_completos") || tem(ctx, "crm.ficha.captar")),
          responsaveis: await config!.acesso.responsaveis(ctx, a.empresa),
          sugestoesTerritorio: [...new Set(ofertas.map((o) => o.cidade.trim()).filter(Boolean))]
            .sort((a, b) => a.localeCompare(b, "pt-BR"))
            .map((cidade) => ({
              cidade,
              bairros: [
                ...new Set(
                  ofertas
                    .filter((o) => o.cidade.trim() === cidade)
                    .map((o) => o.bairro.trim())
                    .filter(Boolean),
                ),
              ].sort((a, b) => a.localeCompare(b, "pt-BR")),
            })),
          fichas: lista.map((f) => {
            const analise = analisarFicha(f.dados, ofertas, agora());
            const agendado = f.dados.naoContatarAntes && Date.parse(f.dados.naoContatarAntes) > agora().getTime();
            const momento = agendado
              ? `Aguardar o momento combinado: ${new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" }).format(new Date(f.dados.naoContatarAntes!))} (Cuiabá).`
              : analise.encerrada
                ? "Acompanhamento suspenso ou concluído."
                : !f.dados.consentimentoContato
                  ? "Confirmar autorização de contato com o cliente."
                  : !contato.permitido
                    ? (contato.motivo ?? "Aguardar limite de contato do grupo.")
                    : `Pode preparar abordagem pelo canal e horário combinados (${f.dados.horarioContato || "horário a confirmar"}); confira disponibilidade antes do envio.`;
            return {
              ...financeiro(ctx, f),
              checklistCaptacao: checklistCaptacao(f.dados),
              analise,
              momentoContato: momento,
              podePrepararContato: !agendado && !analise.encerrada && f.dados.consentimentoContato && contato.permitido,
            };
          }),
          contato,
          enviosExecutados: false,
        };
      }),
    salvar: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        base.extend({ chave: z.string().uuid(), versao: z.number().int().nonnegative(), dados: fichaClienteSchema }),
      )
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        const responsaveis = await config!.acesso.responsaveis(ctx, a.empresa);
        if (!responsaveis.some((r) => r.id === input.dados.responsavelId))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Escolha um responsável ativo da empresa." });
        const anteriores = (
          await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))
        ).flat();
        const anterior = anteriores.find((f) => f.id === input.chave);
        if (
          anterior &&
          anterior.autor !== ctx.usuarioId &&
          anterior.dados.responsavelId !== ctx.usuarioId &&
          !tem(ctx, "crm.comercial.configurar")
        )
          throw new TRPCError({ code: "FORBIDDEN", message: "Somente responsável ou gestor pode alterar esta ficha." });
        if (input.dados.captacao?.financeiro !== undefined && !tem(ctx, "portal.financeiro"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Dados bancários exigem acesso financeiro." });
        if (!tem(ctx, "portal.financeiro") && anterior?.dados.captacao?.financeiro) {
          input.dados.captacao = { ...input.dados.captacao!, financeiro: anterior.dados.captacao.financeiro };
        }
        let f: FichaCliente;
        try {
          f = await fichas.salvar(
            ctx.tenantId,
            a.empresa.id,
            anterior?.pessoaId ?? a.pessoaId,
            ctx.usuarioId ?? "equipe",
            input,
          );
        } catch (e) {
          if (e instanceof z.ZodError)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Confira os campos da ficha." });
          throw new TRPCError({
            code: "CONFLICT",
            message: "Ficha indisponível ou alterada. Atualize antes de salvar.",
          });
        }
        await ctx.eventos.publicar("crm.ficha.atualizada", ctx.tenantId, {
          fichaId: f.id,
          pessoaId: a.pessoaId,
          empresaId: a.empresa.id,
          versao: f.versao,
        });
        let automacao: "desativada" | "concluida" | "aguarda_retentativa" = "desativada";
        if ((await assistente.configuracao(ctx.tenantId, a.empresa.id)).habilitado) {
          try {
            await assistente.organizar(
              ctx.tenantId,
              a.empresa.id,
              f.pessoaId,
              ctx.usuarioId ?? "equipe",
              f,
              await config!.ofertas(ctx, a.empresa.id),
              ordenar(ctx, a.empresa.id),
            );
            automacao = "concluida";
          } catch {
            automacao = "aguarda_retentativa";
          }
          await repo.transacao(ctx.tenantId, (tx) =>
            tx.salvar("assistente_ficha_execucao", f.id, a.empresa.id, {
              pessoaId: f.pessoaId,
              estado: automacao,
              em: agora().toISOString(),
              versao: f.versao,
            }),
          );
        }
        return { ...financeiro(ctx, f), automacao };
      }),
    anexos: procedimentoComPermissao("crm.comercial.ler")
      .input(base.extend({ fichaId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const a = await acesso(ctx, input);
        const f = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p))))
          .flat()
          .find((f) => f.id === input.fichaId);
        if (!f) throw new TRPCError({ code: "NOT_FOUND", message: "Ficha não encontrada." });
        const disponivel = !!config?.arquivos?.disponivel();
        if (!tem(ctx, "documentos.ler"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso aos documentos." });
        return {
          disponivel,
          podeEnviar: disponivel && tem(ctx, "documentos.enviar"),
          itens: disponivel ? await config!.arquivos!.listar(ctx, a.empresa.id, a.aliases, f.id) : [],
        };
      }),
    anexarDocumento: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        base.extend({
          fichaId: z.string().uuid(),
          coleta: coletaDocumentoSchema,
          nomeArquivo: z.string().trim().min(1).max(160),
          mime: z.enum(["application/pdf", "image/jpeg", "image/png"]),
          tipo: z.enum(["rg", "cnh", "cin", "comprovante_residencia", "matricula_imovel", "contrato", "outros"]),
          conteudoBase64: z
            .string()
            .max(11184812)
            .regex(/^[A-Za-z0-9+/]+={0,2}$/),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        try {
          validarColetaDocumento(input.coleta, agora());
        } catch {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Localização da coleta inválida ou antiga. Confirme a localização e selecione o arquivo novamente.",
          });
        }
        if (!tem(ctx, "documentos.enviar"))
          throw new TRPCError({ code: "FORBIDDEN", message: "Sem permissão para anexar documentos." });
        if (!config?.arquivos?.disponivel())
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Armazenamento privado não configurado." });
        const f = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p))))
          .flat()
          .find((f) => f.id === input.fichaId);
        if (!f) throw new TRPCError({ code: "NOT_FOUND", message: "Salve a ficha antes de anexar documentos." });
        try {
          return await config.arquivos.enviar(ctx, a.empresa.id, a.pessoaId, f.id, f.dados.objetivo, input);
        } catch {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message:
              "Não foi possível anexar. Confira tamanho (até 8 MB), tipo e associação do arquivo; não reenvie conteúdo de outra ficha.",
          });
        }
      }),
    baixarDocumento: procedimentoComPermissao("crm.comercial.ler")
      .input(base.extend({ fichaId: z.string().uuid(), documentoId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input);
        if (!tem(ctx, "documentos.ler") || !config?.arquivos?.disponivel())
          throw new TRPCError({ code: "FORBIDDEN", message: "Documento indisponível." });
        const f = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p))))
          .flat()
          .find((f) => f.id === input.fichaId);
        if (!f) throw new TRPCError({ code: "NOT_FOUND", message: "Ficha não encontrada." });
        if (!(await config.arquivos.listar(ctx, a.empresa.id, a.aliases, f.id)).some((d) => d.id === input.documentoId))
          throw new TRPCError({ code: "NOT_FOUND", message: "Documento não pertence a esta ficha." });
        return config.arquivos.baixar(ctx, input.documentoId);
      }),
    registrarInteracao: procedimentoComPermissao("crm.comercial.gravar")
      .input(base.extend({ dados: interacaoFichaSchema }))
      .mutation(async ({ ctx, input }) => {
        const a = await acesso(ctx, input, true);
        if (input.dados.fichaId) {
          const lista = (await Promise.all(a.aliases.map((p) => fichas.listar(ctx.tenantId, a.empresa.id, p)))).flat();
          if (!lista.some((f) => f.id === input.dados.fichaId))
            throw new TRPCError({ code: "NOT_FOUND", message: "Ficha indisponível neste atendimento." });
        }
        let interacao: Awaited<ReturnType<typeof fichas.registrarInteracao>>;
        try {
          interacao = await fichas.registrarInteracao(
            ctx.tenantId,
            a.empresa.id,
            a.pessoaId,
            ctx.usuarioId ?? "equipe",
            input.dados,
          );
        } catch {
          throw new TRPCError({ code: "CONFLICT", message: "Confira a data e a chave desta interação." });
        }
        await ctx.eventos.publicar("crm.ficha.interacao", ctx.tenantId, {
          pessoaId: a.pessoaId,
          empresaId: a.empresa.id,
          interacaoId: interacao.chave,
        });
        return interacao;
      }),
    historico: procedimentoComPermissao("crm.comercial.ler")
      .input(base.extend({ id: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const a = await acesso(ctx, input);
        return (await Promise.all(a.aliases.map((p) => fichas.historico(ctx.tenantId, a.empresa.id, p, input.id))))
          .flat()
          .map((f) => financeiro(ctx, f));
      }),
  });
}

export function criarFerramentaAssistenteFicha(
  repo: RepositorioRegistros,
  config: ConfigFichaCliente | undefined,
  agora?: () => Date,
): FerramentaAgente {
  const entrada = z.object({ empresaId: z.string().uuid(), pessoaId: z.string().uuid() });
  return {
    nome: "crm_organizar_atendimento",
    descricao:
      "Organiza fichas autorizadas e cria tarefas internas versionadas. Não altera cadastro, funil ou responsável, não envia mensagens e não decide crédito.",
    entrada,
    permissao: "crm.comercial.gravar",
    efeitoColateral: true,
    executar: (ctx, input) =>
      criarRotasFichaCliente(repo, config, agora).createCaller(ctx).organizar(entrada.parse(input)),
  };
}
