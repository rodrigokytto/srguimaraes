/**
 * Link de autorização de Open Finance que a pessoa abre no próprio celular.
 *
 * - O analista gera o link no dossiê (exige consentimento `analise_credito`; conectar o banco exige também
 *   `open_finance`) e manda
 *   pelo canal de atendimento. O link vale 72 horas e serve uma vez.
 * - O link carrega `tenant.convite.expira.assinatura` (HMAC-SHA256). Não leva CPF, nome nem id da pessoa; vai no
 *   fragmento (#) da URL, que o navegador não envia ao servidor nem a logs de proxy.
 * - Na página pública a pessoa abre o widget da receptora (Pluggy Connect) e autoriza no app do banco. Ao concluir,
 *   o servidor confere na receptora que a conexão foi criada com este convite (clientUserId) antes de vincular.
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { ErroOpenFinance, type ServicoConexoesOpenFinance } from "./open-finance.ts";

const TIPO = "open_finance_convite";
const HORAS = 72;

interface Convite {
  pessoaId: string;
  dossieId: string | null;
  criadoPor: string;
  criadoEm: string;
  expiraEm: string;
  concluidoEm: string | null;
  itemId: string | null;
}

export class ServicoConvitesOpenFinance {
  constructor(
    private readonly c: {
      repo: RepositorioRegistros;
      conexoes: ServicoConexoesOpenFinance;
      chave: string;
      /** Token curto do widget da receptora, com clientUserId = id do convite. Sem receptora: só extrato OFX. */
      tokenConexao?: (clientUserId: string) => Promise<{ token: string; expiraEm: string | null }>;
      /** clientUserId com que a conexão foi criada na receptora (null se não existir). */
      donoDoItem?: (itemId: string) => Promise<string | null>;
      agora?: () => Date;
    },
  ) {
    if (c.chave.length < 32) throw new Error("Chave do convite de Open Finance curta demais.");
  }
  private agora() {
    return (this.c.agora ?? (() => new Date()))();
  }
  private assinatura(corpo: string) {
    return createHmac("sha256", this.c.chave).update(`open-finance-convite:${corpo}`).digest("base64url");
  }

  async criar(tenant: string, autor: string, e: { pessoaId: string; dossieId?: string | null }) {
    const id = randomUUID();
    const agora = this.agora();
    const expira = new Date(agora.getTime() + HORAS * 36e5);
    const convite: Convite = {
      pessoaId: e.pessoaId,
      dossieId: e.dossieId ?? null,
      criadoPor: autor,
      criadoEm: agora.toISOString(),
      expiraEm: expira.toISOString(),
      concluidoEm: null,
      itemId: null,
    };
    await this.c.repo.transacao(tenant, (tx) => tx.salvar(TIPO, id, null, convite));
    const corpo = `${tenant}.${id}.${Math.floor(expira.getTime() / 1000)}`;
    return { codigo: `${corpo}.${this.assinatura(corpo)}`, expiraEm: convite.expiraEm };
  }

  /** Valida o código e devolve o convite ainda aberto; qualquer falha vira a mesma mensagem. */
  private async abrirConvite(codigo: string) {
    const invalido = new ErroOpenFinance("Link inválido ou vencido. Peça um novo à imobiliária.");
    const partes = codigo.split(".");
    if (partes.length !== 4) throw invalido;
    const [tenant = "", id = "", exp = "", sig = ""] = partes;
    const esperado = Buffer.from(this.assinatura(`${tenant}.${id}.${exp}`));
    const recebido = Buffer.from(sig);
    if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) throw invalido;
    if (Number(exp) * 1000 < this.agora().getTime()) throw invalido;
    const convite = await this.c.repo.transacao(tenant, (tx) => tx.obter<Convite>(TIPO, id));
    if (!convite) throw invalido;
    return { tenant, id, convite };
  }

  /** Convite ainda válido, para registrar o extrato que a pessoa enviou pela página pública. */
  async destinoDoExtrato(codigo: string) {
    const { tenant, id, convite } = await this.abrirConvite(codigo);
    if (!convite.dossieId) throw new ErroOpenFinance("Este link não está ligado a um dossiê. Peça um novo.");
    return { tenant, conviteId: id, pessoaId: convite.pessoaId, dossieId: convite.dossieId };
  }

  /** O que a página pública mostra: nada da pessoa além de "já conectado". */
  async situacao(codigo: string) {
    const { convite } = await this.abrirConvite(codigo);
    return { expiraEm: convite.expiraEm, concluido: !!convite.concluidoEm, conectarBanco: !!this.c.tokenConexao };
  }

  /** Tenant e pessoa do convite, para conferir consentimento antes de abrir o banco. */
  async pessoaDoConvite(codigo: string) {
    const { tenant, convite } = await this.abrirConvite(codigo);
    return { tenant, pessoaId: convite.pessoaId };
  }

  async token(codigo: string) {
    const { id, convite } = await this.abrirConvite(codigo);
    if (convite.concluidoEm) throw new ErroOpenFinance("Este link já foi usado: o banco já está conectado.");
    if (!this.c.tokenConexao)
      throw new ErroOpenFinance("Conexão direta com o banco indisponível: envie o extrato em OFX.");
    return this.c.tokenConexao(id);
  }

  async concluir(codigo: string, itemId: string) {
    const { tenant, id, convite } = await this.abrirConvite(codigo);
    if (convite.concluidoEm) return { conexoes: (await this.c.conexoes.ativos(tenant, convite.pessoaId)).length };
    if (!this.c.donoDoItem) throw new ErroOpenFinance("Conexão direta com o banco indisponível.");
    const dono = await this.c.donoDoItem(itemId);
    if (dono !== id) throw new ErroOpenFinance("Não reconhecemos esta conexão. Tente de novo pelo link.");
    const r = await this.c.conexoes.vincular(tenant, `pessoa:convite:${id}`, { pessoaId: convite.pessoaId, itemId });
    await this.c.repo.transacao(tenant, (tx) =>
      tx.salvar(TIPO, id, null, { ...convite, concluidoEm: this.agora().toISOString(), itemId }),
    );
    return r;
  }
}
