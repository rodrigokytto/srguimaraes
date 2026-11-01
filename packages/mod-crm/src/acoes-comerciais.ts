import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const origemSchema = z.enum(["imobiliaria", "construtora", "leiloes", "otica"]);
const classeSchema = z.enum([
  "primeiro_contato",
  "confirmar_visita",
  "revisar_proposta",
  "encomenda",
  "recompra",
  "revisar_cadastro",
]);
const instante = z
  .string()
  .refine((s) => /^\d{4}-\d\d-\d\dT/.test(s) && Number.isFinite(Date.parse(s)), "Instante inválido.");
const identificador = z
  .string()
  .min(1)
  .max(200)
  .regex(/^[A-Za-z0-9_:.-]+$/);
/** Contrato deliberadamente fechado: sem nomes, contatos, receita, datas clínicas ou prompts. */
const entradaAcao = z.strictObject({
  origem: origemSchema,
  referenciaId: identificador,
  classe: classeSchema,
  responsavelId: z.string().uuid().nullable(),
  pessoaId: z.string().uuid().nullable(),
  criadaEm: instante,
  versaoOrigem: identificador,
  itemId: identificador.optional(),
  evidencia: z
    .strictObject({
      precoCentavos: z.number().int().positive().max(1000000000000),
      natureza: z.enum(["anunciado", "tabela"]),
      observadoEm: instante,
      link: z
        .string()
        .max(1000)
        .refine((s) => {
          if (/^\/imovel\/[a-z0-9-]+$/.test(s) || /^\/plataforma\/construtora\?unidade=[a-f0-9-]{36}$/i.test(s))
            return true;
          try {
            const u = new URL(s);
            return u.protocol === "https:" && !u.username && !u.password && !u.search && !u.hash;
          } catch {
            return false;
          }
        }),
    })
    .optional(),
});
type Origem = z.infer<typeof origemSchema>;
export type EntradaAcaoComercial = z.infer<typeof entradaAcao>;
export interface AcaoComercial extends EntradaAcaoComercial {
  id: string;
  empresaId: string;
  versao: number;
  elegivel: boolean;
  estado: "aberta" | "adiada" | "concluida" | "descartada";
  adiadaAte: string | null;
  registradaEm: string;
  atualizadaEm: string;
  atribuicao?: { origemResponsavelId: string | null; em: string };
  historico: { ator: string; acao: string; em: string; motivo?: string }[];
}
export const motivoAcaoComercial = z.enum([
  "acao_realizada",
  "retomar_depois",
  "sem_interesse",
  "dados_incorretos",
  "duplicada",
  "fora_do_perfil",
]);
const comando = z.strictObject({
  id: identificador,
  versao: z.number().int().positive(),
  chave: identificador,
  acao: z.enum(["concluir", "adiar", "descartar"]),
  motivo: motivoAcaoComercial.optional(),
  ate: instante.optional(),
});
const rotulos = {
  primeiro_contato: "Responder ao novo interesse",
  confirmar_visita: "Confirmar a visita",
  revisar_proposta: "Retomar a proposta",
  encomenda: "Revisar oferta compatível",
  recompra: "Preparar retorno à ótica",
  revisar_cadastro: "Conferir qualidade do imóvel",
};
const peso = {
  primeiro_contato: 90,
  confirmar_visita: 75,
  revisar_proposta: 80,
  encomenda: 65,
  recompra: 55,
  revisar_cadastro: 60,
};
const prazoMinutos = {
  primeiro_contato: 5,
  confirmar_visita: 1440,
  revisar_proposta: 2880,
  encomenda: 1440,
  recompra: 1440,
  revisar_cadastro: 1440,
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex");

/** Fila operacional idempotente; uma transação por tenant serializa atualizações e ações humanas. */
export class AcoesComerciais {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  obter(tenant: string, empresa: string, id: string) {
    z.string().uuid().parse(empresa);
    identificador.parse(id);
    return this.repo.transacao(tenant, (tx) => tx.obter<AcaoComercial>("acao_comercial", id, empresa));
  }
  async configurar(tenant: string, empresa: string, ator: string, ativa: boolean) {
    z.string().uuid().parse(empresa);
    z.string().uuid().parse(ator);
    z.boolean().parse(ativa);
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<{ ativa: boolean; historico: { ator: string; em: string; ativa: boolean }[] }>(
        "config_acoes",
        empresa,
        empresa,
      );
      if (anterior?.ativa === ativa) return anterior;
      const config = {
        ativa,
        historico: [...(anterior?.historico ?? []), { ator, ativa, em: this.agora().toISOString() }],
      };
      await tx.salvar("config_acoes", empresa, empresa, config);
      return config;
    });
  }
  async sincronizar(tenant: string, empresa: string, origem: Origem, entradas: EntradaAcaoComercial[]) {
    z.string().uuid().parse(empresa);
    origemSchema.parse(origem);
    const validadas = entradas.map((e) => entradaAcao.parse(e));
    if (
      validadas.some(
        (e) =>
          e.origem !== origem ||
          (origem === "otica" && e.classe !== "recompra") ||
          (["leiloes", "construtora"].includes(origem) && e.classe !== "encomenda"),
      )
    )
      throw Error("Origem comercial incompatível.");
    if (validadas.some((e) => Date.parse(e.criadaEm) > this.agora().getTime())) throw Error("Origem com data futura.");
    return this.repo.transacao(tenant, async (tx) => {
      const config = await tx.obter<{ ativa: boolean }>("config_acoes", empresa, empresa);
      if (config?.ativa === false) return { novas: 0, recebidas: 0, desativada: true };
      const ids = new Set<string>();
      let novas = 0;
      for (const entrada of validadas) {
        const id = hash([empresa, origem, entrada.classe, entrada.referenciaId, entrada.itemId ?? ""].join(":"));
        ids.add(id);
        const anterior = await tx.obter<AcaoComercial>("acao_comercial", id, empresa);
        const em = this.agora().toISOString();
        if (
          anterior &&
          JSON.stringify(entrada) ===
            JSON.stringify({
              ...entradaAcao.strip().parse(anterior),
              responsavelId: anterior.atribuicao ? anterior.atribuicao.origemResponsavelId : anterior.responsavelId,
            }) &&
          anterior.elegivel
        )
          continue;
        const registro: AcaoComercial = anterior
          ? {
              ...anterior,
              ...entrada,
              ...(anterior.atribuicao && anterior.atribuicao.origemResponsavelId === entrada.responsavelId
                ? { responsavelId: anterior.responsavelId }
                : { atribuicao: undefined }),
              elegivel: true,
              ...(entrada.classe === "encomenda" && anterior.versaoOrigem !== entrada.versaoOrigem
                ? { estado: "aberta" as const, adiadaAte: null }
                : {}),
              versao: anterior.versao + 1,
              atualizadaEm: em,
            }
          : {
              ...entrada,
              id,
              empresaId: empresa,
              versao: 1,
              elegivel: true,
              estado: "aberta",
              adiadaAte: null,
              registradaEm: em,
              atualizadaEm: em,
              historico: [],
            };
        await tx.salvar("acao_comercial", id, empresa, registro);
        if (!anterior) novas++;
      }
      for (const a of await tx.listar<AcaoComercial>("acao_comercial", empresa))
        if (a.origem === origem && !ids.has(a.id) && a.elegivel)
          await tx.salvar("acao_comercial", a.id, empresa, {
            ...a,
            elegivel: false,
            versao: a.versao + 1,
            atualizadaEm: this.agora().toISOString(),
          });
      return { novas, recebidas: validadas.length };
    });
  }
  async painel(
    tenant: string,
    empresa: string,
    filtro: { responsavelId?: string; semResponsavel?: boolean; origens?: Origem[] } = {},
  ) {
    z.string().uuid().parse(empresa);
    if (filtro.responsavelId) z.string().uuid().parse(filtro.responsavelId);
    return this.repo.transacao(tenant, async (tx) => {
      const registradas = (await tx.listar<AcaoComercial>("acao_comercial", empresa)).filter(
        (a) => !filtro.origens || filtro.origens.includes(a.origem),
      );
      const todas = registradas.filter(
        (a) =>
          (!filtro.responsavelId || a.responsavelId === filtro.responsavelId) &&
          (!filtro.semResponsavel || !a.responsavelId),
      );
      const ativa = (await tx.obter<{ ativa: boolean }>("config_acoes", empresa, empresa))?.ativa !== false;
      const agora = this.agora().getTime();
      const elegiveis = todas
        .filter(
          (a) =>
            ativa &&
            a.elegivel &&
            (a.estado === "aberta" || (a.estado === "adiada" && Date.parse(a.adiadaAte!) <= agora)),
        )
        .map((a) => {
          const idadeMinutos = Math.max(0, Math.floor((agora - Date.parse(a.criadaEm)) / 60000));
          const atrasada = idadeMinutos >= prazoMinutos[a.classe];
          return {
            ...a,
            titulo: rotulos[a.classe],
            idadeMinutos,
            atrasada,
            score: peso[a.classe] + (atrasada ? 10 : 0),
            motivos:
              a.classe === "encomenda"
                ? [
                    "Operação, cidade, faixa de preço e exigências conferidas com a encomenda.",
                    "A correspondência usa somente atributos declarados; informação ausente não satisfaz uma exigência.",
                    "Preço de referência: confirme disponibilidade e condições com a origem antes de oferecer ao cliente.",
                  ]
                : [
                    `Regra: ${rotulos[a.classe].toLowerCase()}.`,
                    `Registro elegível há ${idadeMinutos} minuto(s); prazo operacional de ${prazoMinutos[a.classe]} minuto(s).`,
                    a.responsavelId
                      ? "Ação atribuída a um responsável da equipe."
                      : "Sem responsável: definir quem dará continuidade.",
                  ],
          };
        })
        .sort((a, b) => b.score - a.score || a.criadaEm.localeCompare(b.criadaEm) || a.id.localeCompare(b.id));
      return {
        ativa,
        responsaveis: [...new Set(registradas.flatMap((a) => (a.responsavelId ? [a.responsavelId] : [])))].sort(),
        modelo: "regras-comerciais-v1",
        calculadoEm: this.agora().toISOString(),
        enviosAutomaticos: false,
        totalElegiveis: elegiveis.length,
        acoes: elegiveis.slice(0, 10),
        varianteAB:
          Number.parseInt(hash(`${tenant}:${empresa}:${filtro.responsavelId ?? "equipe"}`).slice(0, 2), 16) % 2
            ? "B"
            : "A",
        metricas: {
          concluidas: todas.filter((a) => a.estado === "concluida").length,
          descartadas: todas.filter((a) => a.estado === "descartada").length,
          adiadas: todas.filter((a) => a.elegivel && a.estado === "adiada" && Date.parse(a.adiadaAte!) > agora).length,
          total: todas.length,
        },
        aviso:
          "Pontuação operacional por regras, sem estimar probabilidade de venda. Concluir uma ação não comprova contato ou envio de mensagem.",
      };
    });
  }
  async atribuir(
    tenant: string,
    empresa: string,
    ator: string,
    id: string,
    versao: number,
    responsavelId: string,
    chave: string,
  ) {
    z.string().uuid().parse(responsavelId);
    z.string().uuid().parse(chave);
    return this.repo.transacao(tenant, async (tx) => {
      const repetido = await tx.obter<{ id: string; versao: number; responsavelId: string; resultado: AcaoComercial }>(
        "atribuicao_comercial",
        chave,
        empresa,
      );
      if (repetido) {
        if (repetido.id !== id || repetido.versao !== versao || repetido.responsavelId !== responsavelId)
          throw Error("Chave já usada em outra atribuição.");
        return repetido.resultado;
      }
      const a = await tx.obter<AcaoComercial>("acao_comercial", id, empresa);
      if (!a?.elegivel || a.estado !== "aberta" || a.versao !== versao) throw Error("Ação indisponível ou atualizada.");
      const em = this.agora().toISOString();
      a.atribuicao = { origemResponsavelId: a.atribuicao ? a.atribuicao.origemResponsavelId : a.responsavelId, em };
      a.responsavelId = responsavelId;
      a.versao++;
      a.atualizadaEm = em;
      a.historico.push({ ator, acao: "atribuir", em, motivo: "Atribuição explícita pelo gestor." });
      await tx.salvar("acao_comercial", id, empresa, a);
      await tx.salvar("atribuicao_comercial", chave, empresa, { id, versao, responsavelId, resultado: a });
      return a;
    });
  }
  async configurarDistribuicao(
    tenant: string,
    empresa: string,
    ator: string,
    entrada: { ativa: boolean; participantes: string[]; minutos: number },
  ) {
    const dados = z
      .object({
        ativa: z.boolean(),
        participantes: z.array(z.string().uuid()).max(50),
        minutos: z.number().int().min(5).max(1440),
      })
      .parse(entrada);
    if (dados.ativa && !dados.participantes.length) throw Error("Selecione ao menos um responsável disponível.");
    return this.repo.transacao(tenant, async (tx) => {
      const d = { ...dados, participantes: [...new Set(dados.participantes)], ator, em: this.agora().toISOString() };
      await tx.salvar("distribuicao_comercial", empresa, empresa, d);
      await tx.salvar("auditoria_distribuicao", randomUUID(), empresa, d);
      return d;
    });
  }
  async distribuicao(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) =>
      tx.obter<{ ativa: boolean; participantes: string[]; minutos: number }>(
        "distribuicao_comercial",
        empresa,
        empresa,
      ),
    );
  }
  async distribuir(tenant: string, empresa: string, disponiveis: string[], origens: Origem[]) {
    return this.repo.transacao(tenant, async (tx) => {
      const d = await tx.obter<{ ativa: boolean; participantes: string[]; minutos: number }>(
        "distribuicao_comercial",
        empresa,
        empresa,
      );
      if (!d?.ativa || (await tx.obter<{ ativa: boolean }>("config_acoes", empresa, empresa))?.ativa === false)
        return { atribuidas: 0 };
      const pool = d.participantes.filter((id) => disponiveis.includes(id));
      if (!pool.length) return { atribuidas: 0 };
      const todas = (await tx.listar<AcaoComercial>("acao_comercial", empresa)).filter(
        (a) => a.elegivel && a.estado === "aberta" && origens.includes(a.origem),
      );
      const carga = new Map(pool.map((id) => [id, todas.filter((a) => a.responsavelId === id).length]));
      let atribuidas = 0;
      const agora = this.agora(),
        em = agora.toISOString();
      for (const a of todas.sort((a, b) => a.criadaEm.localeCompare(b.criadaEm))) {
        if (
          a.classe !== "primeiro_contato" ||
          agora.getTime() - Date.parse(a.atribuicao?.em ?? a.criadaEm) < d.minutos * 60000
        )
          continue;
        const candidatos = [...pool]
          .filter((id) => id !== a.responsavelId)
          .sort((a, b) => (carga.get(a) ?? 0) - (carga.get(b) ?? 0) || a.localeCompare(b));
        const escolhido = candidatos[0];
        if (!escolhido) continue;
        const antes = a.responsavelId;
        a.atribuicao = { origemResponsavelId: a.atribuicao ? a.atribuicao.origemResponsavelId : antes, em };
        a.responsavelId = escolhido;
        a.versao++;
        a.atualizadaEm = em;
        a.historico.push({
          ator: "distribuicao_configurada",
          acao: "atribuir",
          em,
          motivo: "Prazo de primeiro contato; menor carga entre participantes disponíveis.",
        });
        await tx.salvar("acao_comercial", a.id, empresa, a);
        carga.set(escolhido, (carga.get(escolhido) ?? 0) + 1);
        if (antes) carga.set(antes, Math.max(0, (carga.get(antes) ?? 0) - 1));
        atribuidas++;
      }
      return { atribuidas };
    });
  }
  async comandar(
    tenant: string,
    empresa: string,
    ator: string,
    entrada: z.infer<typeof comando>,
    autoridade: { gerenciarEquipe: boolean; origens?: Origem[] } = { gerenciarEquipe: false },
  ) {
    z.string().uuid().parse(empresa);
    z.string().uuid().parse(ator);
    const c = comando.parse(entrada);
    if (
      c.acao === "adiar" &&
      (!c.ate ||
        Date.parse(c.ate) <= this.agora().getTime() ||
        Date.parse(c.ate) > this.agora().getTime() + 90 * 86400000)
    )
      throw Error("Informe adiamento futuro de até 90 dias.");
    return this.repo.transacao(tenant, async (tx) => {
      const chave = `${empresa}:${c.chave}`;
      const repetido = await tx.obter<{ hash: string; resultado: AcaoComercial }>("comando_comercial", chave, empresa);
      const assinatura = hash(JSON.stringify({ ...c, ator }));
      if (repetido) {
        if (repetido.hash !== assinatura) throw Error("Chave já usada em outro comando.");
        if (autoridade.origens && !autoridade.origens.includes(repetido.resultado.origem))
          throw Error("Origem não disponível para este perfil.");
        return repetido.resultado;
      }
      if ((await tx.obter<{ ativa: boolean }>("config_acoes", empresa, empresa))?.ativa === false)
        throw Error("Automação comercial pausada para esta empresa.");
      const atual = await tx.obter<AcaoComercial>("acao_comercial", c.id, empresa);
      if (!atual?.elegivel) throw Error("Ação indisponível; atualize a fila.");
      if (autoridade.origens && !autoridade.origens.includes(atual.origem))
        throw Error("Origem não disponível para este perfil.");
      if (atual.responsavelId && atual.responsavelId !== ator && !autoridade.gerenciarEquipe)
        throw Error("A ação pertence a outro responsável.");
      if (atual.versao !== c.versao) throw Error("Ação atualizada; recarregue antes de decidir.");
      if (["concluida", "descartada"].includes(atual.estado)) throw Error("Ação já encerrada.");
      const em = this.agora().toISOString();
      const estado = c.acao === "concluir" ? "concluida" : c.acao === "adiar" ? "adiada" : "descartada";
      const resultado: AcaoComercial = {
        ...atual,
        estado,
        adiadaAte: c.acao === "adiar" ? c.ate! : null,
        versao: atual.versao + 1,
        atualizadaEm: em,
        historico: [
          ...atual.historico,
          {
            ator,
            acao: c.acao,
            em,
            motivo:
              c.motivo ??
              (c.acao === "concluir" ? "acao_realizada" : c.acao === "adiar" ? "retomar_depois" : "nao_informado"),
          },
        ],
      };
      await tx.salvar("acao_comercial", atual.id, empresa, resultado);
      await tx.salvar("comando_comercial", chave, empresa, { hash: assinatura, resultado });
      return resultado;
    });
  }
}
