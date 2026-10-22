/** Repositório do Cliente 360 no Postgres (schema `c360`), sempre dentro de `comTenant` (RLS). */
import { type Banco, comTenant } from "@plataforma/db";
import { type SQL, sql } from "drizzle-orm";
import type {
  Consentimento,
  EventoLinhaDoTempo,
  EventoUnificacao,
  Identidade,
  JulgamentoPar,
  Pessoa,
  RegistroFonte,
  Relacionamento,
  Score,
  Segmento,
  Vinculo,
} from "./dominio.ts";
import type { FiltroBusca, RepositorioC360, TransacaoC360 } from "./repositorio.ts";

type Linha = Record<string, unknown>;
const iso = (v: unknown): string => (v instanceof Date ? v : new Date(String(v))).toISOString();
const texto = (v: unknown) => (v === null || v === undefined ? null : String(v));
const lista = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);
/** Arrays passam como JSON: funciona igual no node-postgres e no PGlite. */
const arr = (valores: string[]): SQL => sql`array(select jsonb_array_elements_text(${JSON.stringify(valores)}::jsonb))`;
const json = (v: unknown): SQL => sql`${JSON.stringify(v)}::jsonb`;

const COLUNAS_REGISTRO = sql`id, empresa_id, sistema, id_externo, tipo_fonte, nome, documento, nascimento::text as nascimento,
  emails, telefones, endereco, chaves, pessoa_id, recebido_em, atualizado_em`;

function registro(l: Linha): RegistroFonte {
  return {
    id: String(l.id),
    empresaId: String(l.empresa_id),
    sistema: String(l.sistema),
    idExterno: String(l.id_externo),
    tipoFonte: l.tipo_fonte as RegistroFonte["tipoFonte"],
    nome: String(l.nome),
    documento: texto(l.documento),
    nascimento: texto(l.nascimento),
    emails: lista(l.emails),
    telefones: lista(l.telefones),
    endereco: texto(l.endereco),
    chaves: l.chaves as RegistroFonte["chaves"],
    pessoaId: texto(l.pessoa_id),
    recebidoEm: iso(l.recebido_em),
    atualizadoEm: iso(l.atualizado_em),
  };
}
function pessoa(l: Linha): Pessoa {
  return {
    id: String(l.id),
    status: l.status as Pessoa["status"],
    unificadaEm: texto(l.unificada_em),
    consolidado: l.consolidado as Pessoa["consolidado"],
    qualidade: Number(l.qualidade),
    criadaEm: iso(l.criada_em),
    atualizadaEm: iso(l.atualizada_em),
  };
}
function julgamento(l: Linha): JulgamentoPar {
  return {
    id: String(l.id),
    registroA: String(l.registro_a),
    registroB: String(l.registro_b),
    decisao: l.decisao as JulgamentoPar["decisao"],
    origem: l.origem as JulgamentoPar["origem"],
    probabilidade: l.probabilidade === null ? null : Number(l.probabilidade),
    motivo: String(l.motivo),
    autor: String(l.autor),
    em: iso(l.em),
  };
}
function unificacao(l: Linha): EventoUnificacao {
  return {
    id: String(l.id),
    tipo: l.tipo as EventoUnificacao["tipo"],
    pessoaId: String(l.pessoa_id),
    pessoasAnteriores: lista(l.pessoas_anteriores),
    registros: lista(l.registros),
    julgamentos: lista(l.julgamentos),
    motivo: String(l.motivo),
    autor: String(l.autor),
    em: iso(l.em),
  };
}
function evento(l: Linha): EventoLinhaDoTempo {
  return {
    id: String(l.id),
    registroId: String(l.registro_id),
    empresaId: String(l.empresa_id),
    contrato: l.contrato as EventoLinhaDoTempo["contrato"],
    tipo: String(l.tipo),
    titulo: String(l.titulo),
    propriedades: (l.propriedades ?? {}) as Record<string, unknown>,
    valorCentavos: l.valor_centavos === null ? null : Number(l.valor_centavos),
    em: iso(l.em),
  };
}

export class C360Postgres implements RepositorioC360 {
  readonly modo = "postgres" as const;
  private readonly banco: Banco;
  constructor(banco: Banco) {
    this.banco = banco;
  }

  async transacao<T>(tenantId: string, executar: (tx: TransacaoC360) => Promise<T>): Promise<T> {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tenantId))
      throw new Error("Tenant inválido.");
    return comTenant(this.banco, tenantId, async (b) => {
      // Unificação lê tudo e regrava: serializa por tenant para não haver duas rodadas ao mesmo tempo.
      await b.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`c360:${tenantId}`}, 0))`);
      const t = sql`${tenantId}::uuid`;
      const q = async (consulta: SQL) => (await b.execute(consulta)).rows as Linha[];
      const tx: TransacaoC360 = {
        listarRegistros: async () =>
          (
            await q(
              sql`select ${COLUNAS_REGISTRO} from c360.registro_fonte where tenant_id=${t} order by recebido_em, id`,
            )
          ).map(registro),
        registrosDaPessoa: async (p) =>
          (
            await q(
              sql`select ${COLUNAS_REGISTRO} from c360.registro_fonte where tenant_id=${t} and pessoa_id=${p}::uuid order by recebido_em, id`,
            )
          ).map(registro),
        obterRegistro: async (id) =>
          (
            await q(sql`select ${COLUNAS_REGISTRO} from c360.registro_fonte where tenant_id=${t} and id=${id}::uuid`)
          ).map(registro)[0] ?? null,
        registroPorChaveExterna: async (emp, sis, ext) =>
          (
            await q(
              sql`select ${COLUNAS_REGISTRO} from c360.registro_fonte where tenant_id=${t} and empresa_id=${emp}::uuid and sistema=${sis} and id_externo=${ext}`,
            )
          ).map(registro)[0] ?? null,
        salvarRegistro: async (r, ident) => {
          await b.execute(sql`insert into c360.registro_fonte (tenant_id,id,empresa_id,sistema,id_externo,tipo_fonte,nome,documento,
            nascimento,emails,telefones,endereco,chaves,pessoa_id,recebido_em,atualizado_em)
            values (${t},${r.id}::uuid,${r.empresaId}::uuid,${r.sistema},${r.idExterno},${r.tipoFonte},${r.nome},${r.documento},
            ${r.nascimento}::date,${arr(r.emails)},${arr(r.telefones)},${r.endereco},${json(r.chaves)},${r.pessoaId}::uuid,
            ${r.recebidoEm}::timestamptz,${r.atualizadoEm}::timestamptz)
            on conflict (tenant_id,id) do update set tipo_fonte=excluded.tipo_fonte,nome=excluded.nome,documento=excluded.documento,
            nascimento=excluded.nascimento,emails=excluded.emails,telefones=excluded.telefones,endereco=excluded.endereco,
            chaves=excluded.chaves,pessoa_id=excluded.pessoa_id,atualizado_em=excluded.atualizado_em`);
          await b.execute(sql`delete from c360.identidade where tenant_id=${t} and registro_id=${r.id}::uuid`);
          for (const i of ident)
            await b.execute(sql`insert into c360.identidade (tenant_id,registro_id,tipo,valor,forca,verificada)
              values (${t},${r.id}::uuid,${i.tipo},${i.valor},${i.forca},${i.verificada}) on conflict do nothing`);
        },
        atribuirPessoa: async (rid, pid) => {
          await b.execute(
            sql`update c360.registro_fonte set pessoa_id=${pid}::uuid where tenant_id=${t} and id=${rid}::uuid`,
          );
        },
        buscarRegistros: async (f: FiltroBusca) => {
          const cond: SQL[] = [];
          if (f.documento) cond.push(sql`chave_documento=${f.documento}`);
          if (f.email) cond.push(sql`(chaves->'emails' ? ${f.email} or chaves->'emailsDescartaveis' ? ${f.email})`);
          if (f.telefone) cond.push(sql`chaves->'telefones' ? ${f.telefone}`);
          if (f.fonetica) cond.push(sql`chave_fonetica like ${`${f.fonetica.replace(/[%_]/g, "")}%`}`);
          if (f.nomeContem) cond.push(sql`chaves->>'nome' like ${`%${f.nomeContem.replace(/[%_]/g, "")}%`}`);
          if (!cond.length) return [];
          return (
            await q(
              sql`select ${COLUNAS_REGISTRO} from c360.registro_fonte where tenant_id=${t} and (${sql.join(cond, sql` or `)}) limit ${f.limite}`,
            )
          ).map(registro);
        },
        identidadesDosRegistros: async (ids) =>
          (
            await q(
              sql`select registro_id,tipo,valor,forca,verificada from c360.identidade where tenant_id=${t} and registro_id = any(${arr(ids)}::uuid[])`,
            )
          ).map(
            (l): Identidade => ({
              registroId: String(l.registro_id),
              tipo: l.tipo as Identidade["tipo"],
              valor: String(l.valor),
              forca: l.forca as Identidade["forca"],
              verificada: Boolean(l.verificada),
            }),
          ),
        listarPessoas: async () => (await q(sql`select * from c360.pessoa where tenant_id=${t}`)).map(pessoa),
        obterPessoa: async (id) =>
          (await q(sql`select * from c360.pessoa where tenant_id=${t} and id=${id}::uuid`)).map(pessoa)[0] ?? null,
        salvarPessoa: async (p) => {
          await b.execute(sql`insert into c360.pessoa (tenant_id,id,status,unificada_em,consolidado,qualidade,criada_em,atualizada_em)
            values (${t},${p.id}::uuid,${p.status},${p.unificadaEm}::uuid,${json(p.consolidado)},${p.qualidade},
            ${p.criadaEm}::timestamptz,${p.atualizadaEm}::timestamptz)
            on conflict (tenant_id,id) do update set status=excluded.status,unificada_em=excluded.unificada_em,
            consolidado=excluded.consolidado,qualidade=excluded.qualidade,atualizada_em=excluded.atualizada_em`);
        },
        listarJulgamentos: async () =>
          (await q(sql`select * from c360.julgamento_par where tenant_id=${t} order by em, id`)).map(julgamento),
        adicionarJulgamentos: async (js) => {
          for (const j of js)
            await b.execute(sql`insert into c360.julgamento_par (tenant_id,id,registro_a,registro_b,decisao,origem,probabilidade,motivo,autor,em)
              values (${t},${j.id}::uuid,${j.registroA}::uuid,${j.registroB}::uuid,${j.decisao},${j.origem},${j.probabilidade},
              ${j.motivo},${j.autor},${j.em}::timestamptz)`);
        },
        adicionarEventosUnificacao: async (us) => {
          for (const u of us)
            await b.execute(sql`insert into c360.evento_unificacao (tenant_id,id,tipo,pessoa_id,pessoas_anteriores,registros,julgamentos,motivo,autor,em)
              values (${t},${u.id}::uuid,${u.tipo},${u.pessoaId}::uuid,${arr(u.pessoasAnteriores)}::uuid[],${arr(u.registros)}::uuid[],
              ${arr(u.julgamentos)}::uuid[],${u.motivo},${u.autor},${u.em}::timestamptz)`);
        },
        eventosUnificacaoDaPessoa: async (p) =>
          (
            await q(
              sql`select * from c360.evento_unificacao where tenant_id=${t} and (pessoa_id=${p}::uuid or ${p}::uuid = any(pessoas_anteriores)) order by em desc, id desc`,
            )
          ).map(unificacao),
        obterEventoUnificacao: async (id) =>
          (await q(sql`select * from c360.evento_unificacao where tenant_id=${t} and id=${id}::uuid`)).map(
            unificacao,
          )[0] ?? null,
        adicionarEvento: async (e) => {
          await b.execute(sql`insert into c360.evento (tenant_id,id,registro_id,empresa_id,contrato,tipo,titulo,propriedades,valor_centavos,em)
            values (${t},${e.id}::uuid,${e.registroId}::uuid,${e.empresaId}::uuid,${e.contrato},${e.tipo},${e.titulo},
            ${json(e.propriedades)},${e.valorCentavos},${e.em}::timestamptz)`);
        },
        linhaDoTempo: async (p, antes, limite) =>
          (
            await q(sql`select e.* from c360.evento e join c360.registro_fonte r on r.tenant_id=e.tenant_id and r.id=e.registro_id
              where e.tenant_id=${t} and r.pessoa_id=${p}::uuid ${antes ? sql`and e.em < ${antes}::timestamptz` : sql``}
              order by e.em desc, e.id desc limit ${limite}`)
          ).map(evento),
        salvarVinculo: async (v) => {
          await b.execute(sql`insert into c360.vinculo_empresa (tenant_id,registro_id,empresa_id,papel,desde)
            values (${t},${v.registroId}::uuid,${v.empresaId}::uuid,${v.papel},${v.desde}::timestamptz)
            on conflict (tenant_id,registro_id,papel) do nothing`);
        },
        vinculosDosRegistros: async (ids) =>
          (
            await q(
              sql`select * from c360.vinculo_empresa where tenant_id=${t} and registro_id = any(${arr(ids)}::uuid[]) order by desde`,
            )
          ).map(
            (l): Vinculo => ({
              registroId: String(l.registro_id),
              empresaId: String(l.empresa_id),
              papel: l.papel as Vinculo["papel"],
              desde: iso(l.desde),
            }),
          ),
        adicionarConsentimento: async (c) => {
          await b.execute(sql`insert into c360.consentimento (tenant_id,id,registro_id,empresa_id,finalidade,canal,status,recibo,em)
            values (${t},${c.id}::uuid,${c.registroId}::uuid,${c.empresaId}::uuid,${c.finalidade},${c.canal},${c.status},
            ${json(c.recibo)},${c.em}::timestamptz)`);
        },
        consentimentosDosRegistros: async (ids) =>
          (
            await q(
              sql`select * from c360.consentimento where tenant_id=${t} and registro_id = any(${arr(ids)}::uuid[]) order by em, id`,
            )
          ).map(
            (l): Consentimento => ({
              id: String(l.id),
              registroId: String(l.registro_id),
              empresaId: String(l.empresa_id),
              finalidade: l.finalidade as Consentimento["finalidade"],
              canal: l.canal as Consentimento["canal"],
              status: l.status as Consentimento["status"],
              recibo: l.recibo as Consentimento["recibo"],
              em: iso(l.em),
            }),
          ),
        salvarRelacionamento: async (r) => {
          await b.execute(sql`insert into c360.relacionamento (tenant_id,id,registro_origem,registro_destino,tipo,fonte,em)
            values (${t},${r.id}::uuid,${r.registroOrigem}::uuid,${r.registroDestino}::uuid,${r.tipo},${r.fonte},${r.em}::timestamptz)
            on conflict (tenant_id,id) do update set tipo=excluded.tipo,fonte=excluded.fonte`);
        },
        relacionamentosDosRegistros: async (ids) =>
          (
            await q(sql`select * from c360.relacionamento where tenant_id=${t}
              and (registro_origem = any(${arr(ids)}::uuid[]) or registro_destino = any(${arr(ids)}::uuid[])) order by em`)
          ).map(
            (l): Relacionamento => ({
              id: String(l.id),
              registroOrigem: String(l.registro_origem),
              registroDestino: String(l.registro_destino),
              tipo: l.tipo as Relacionamento["tipo"],
              fonte: String(l.fonte),
              em: iso(l.em),
            }),
          ),
        salvarSegmento: async (s) => {
          await b.execute(sql`insert into c360.segmento (tenant_id,id,nome,descricao,regra,autor,atualizado_em)
            values (${t},${s.id}::uuid,${s.nome},${s.descricao},${json(s.regra)},${s.autor},${s.atualizadoEm}::timestamptz)
            on conflict (tenant_id,id) do update set nome=excluded.nome,descricao=excluded.descricao,regra=excluded.regra,
            autor=excluded.autor,atualizado_em=excluded.atualizado_em`);
        },
        listarSegmentos: async () =>
          (await q(sql`select * from c360.segmento where tenant_id=${t} order by nome`)).map(
            (l): Segmento => ({
              id: String(l.id),
              nome: String(l.nome),
              descricao: String(l.descricao),
              regra: l.regra,
              autor: String(l.autor),
              atualizadoEm: iso(l.atualizado_em),
            }),
          ),
        substituirScores: async (p, scores) => {
          await b.execute(sql`delete from c360.score where tenant_id=${t} and pessoa_id=${p}::uuid`);
          for (const s of scores)
            await b.execute(sql`insert into c360.score (tenant_id,pessoa_id,tipo,valor,rotulo,motivos,calculado_em)
              values (${t},${p}::uuid,${s.tipo},${s.valor},${s.rotulo},${arr(s.motivos)},${s.calculadoEm}::timestamptz)`);
        },
        scoresDaPessoa: async (p) =>
          (await q(sql`select * from c360.score where tenant_id=${t} and pessoa_id=${p}::uuid order by tipo`)).map(
            (l): Score => ({
              pessoaId: String(l.pessoa_id),
              tipo: String(l.tipo),
              valor: Number(l.valor),
              rotulo: String(l.rotulo),
              motivos: lista(l.motivos) as Score["motivos"],
              calculadoEm: iso(l.calculado_em),
            }),
          ),
      };
      return executar(tx);
    });
  }
}
